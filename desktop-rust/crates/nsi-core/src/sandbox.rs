//! Python de l'application : CPython 3.12 compilé pour WebAssembly (WASI), exécuté par wasmtime.
//!
//! Chaque exécution a son propre interpréteur, jeté ensuite. Le programme ne voit :
//! - aucun fichier, sauf la bibliothèque standard en lecture seule (`/lib`) ;
//! - aucune variable d'environnement, aucun accès réseau ;
//! - qu'une entrée et deux sorties gérées ici.
//! Le temps de calcul (hors attente d'une saisie) et la mémoire sont limités ; un dépassement arrête l'interpréteur.
//!
//! Le programme exécuté est celui du site (`python-runner/runner.py`, copié de `lib/python-check-runner.ts`),
//! suivi de `python-runner/sandbox_entry.py` : même rapport JSON que Pyodide et le serveur.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicU8, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tokio::io::{AsyncReadExt, AsyncWriteExt, DuplexStream};
use tokio::sync::mpsc;
use wasmtime::{Config, Engine, Linker, Module, Store, StoreLimits, StoreLimitsBuilder, UpdateDeadline};
use wasmtime_wasi::cli::{AsyncStdinStream, AsyncStdoutStream};
use wasmtime_wasi::p1::{self, WasiP1Ctx};
use wasmtime_wasi::{FsPerms, I32Exit, WasiCtxBuilder};
use zeroize::Zeroize;

/// Programme du site, puis la suite propre à l'application.
const RUNNER: &str = include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../../python-runner/runner.py"));
const ENTRY: &str = include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../../python-runner/sandbox_entry.py"));

/// Amorce passée en argument : lit le programme sur la première ligne de l'entrée et l'exécute sous un nom unique.
const BOOT: &str = "import sys, json\n__nsi_boot = json.loads(sys.stdin.buffer.readline())\nexec(compile(__nsi_boot[\"program\"], __nsi_boot[\"filename\"], \"exec\"))\n";

const TICK: Duration = Duration::from_millis(10);
const MEMORY_LIMIT: usize = 512 << 20;
pub const MAX_OUTPUT: usize = 2_000_000;
pub const CHECK_TIME: Duration = Duration::from_secs(20);
pub const LIVE_TIME: Duration = Duration::from_secs(10);

/// Où trouver l'interpréteur : `python.wasm`, et le dossier `lib` (python312.zip) montré au programme sous `/lib`.
#[derive(Clone, Debug)]
pub struct SandboxPaths {
    pub python_wasm: PathBuf,
    pub lib_dir: PathBuf,
}

impl SandboxPaths {
    pub fn from_dir(dir: impl AsRef<Path>) -> Self {
        let dir = dir.as_ref();
        Self { python_wasm: dir.join("python.wasm"), lib_dir: dir.join("lib") }
    }
}

/// Jeu de tests compilé reçu du serveur (bytecode Python 3.12 en base64). Effacé de la mémoire après usage.
#[derive(Clone, Debug, Default, Deserialize, Serialize)]
pub struct CompiledTests {
    pub code: Option<String>,
    pub planned: Option<Vec<String>>,
    pub broken: Option<String>,
}

impl Drop for CompiledTests {
    fn drop(&mut self) {
        if let Some(code) = self.code.as_mut() {
            code.zeroize();
        }
    }
}

/// Fin d'une vérification.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CheckOutcome {
    /// Rapport JSON du runner, à lire comme celui de Pyodide.
    Report(String),
    /// Délai dépassé : le plus souvent une boucle sans fin.
    TooLong,
    /// Trop de texte affiché.
    Overflow,
    /// L'interpréteur s'est arrêté sans rapport (mémoire, pile, arrêt brutal).
    Crashed(String),
}

/// Fin d'un programme lancé par `script`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ScriptOutcome {
    /// Programme terminé (normalement ou par une exception : voir `stderr`).
    Finished { stdout: Vec<u8>, stderr: String },
    TooLong,
    Overflow,
    Stopped,
    Crashed(String),
}

/// Ce qu'une exécution en direct envoie à l'interface.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum LiveEvent {
    Stdout { text: String },
    Stderr { text: String },
    /// Le programme attend une saisie (input), avec sa question.
    Input { prompt: String },
    Done { end: LiveEnd },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum LiveEnd {
    /// Programme terminé ; `error` et `detail` en cas d'erreur de l'élève (messages en français du runner).
    Finished { error: Option<String>, detail: Option<String> },
    TooLong,
    Overflow,
    Stopped,
    Crashed { message: String },
}

/// Raison d'un arrêt décidé par l'hôte, lue dans le rappel d'époque.
const STOP_NONE: u8 = 0;
const STOP_USER: u8 = 1;
const STOP_OVERFLOW: u8 = 2;

#[derive(Debug)]
struct TimeExceeded;
impl std::fmt::Display for TimeExceeded {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("délai dépassé")
    }
}
impl std::error::Error for TimeExceeded {}

#[derive(Debug)]
struct HostStop;
impl std::fmt::Display for HostStop {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("arrêt demandé")
    }
}
impl std::error::Error for HostStop {}

struct State {
    wasi: WasiP1Ctx,
    limits: StoreLimits,
}

/// Comptes partagés entre l'hôte et le rappel d'époque.
struct Budget {
    limit: Duration,
    /// Temps passé à attendre une saisie, exclu du temps de calcul (nanosecondes).
    waited: AtomicU64,
    waiting_since: Mutex<Option<Instant>>,
    stop: AtomicU8,
}

impl Budget {
    fn new(limit: Duration) -> Arc<Self> {
        Arc::new(Self { limit, waited: AtomicU64::new(0), waiting_since: Mutex::new(None), stop: AtomicU8::new(STOP_NONE) })
    }

    fn begin_wait(&self) {
        *self.waiting_since.lock().unwrap() = Some(Instant::now());
    }

    fn end_wait(&self) {
        if let Some(since) = self.waiting_since.lock().unwrap().take() {
            self.waited.fetch_add(since.elapsed().as_nanos() as u64, Ordering::Relaxed);
        }
    }

    fn request_stop(&self, reason: u8) {
        let _ = self.stop.compare_exchange(STOP_NONE, reason, Ordering::Relaxed, Ordering::Relaxed);
    }
}

enum RunEnd {
    Exited,
    TimeExceeded,
    Stopped(u8),
    Trapped(String),
}

pub struct PythonSandbox {
    engine: Engine,
    module: Module,
    linker: Linker<State>,
    lib_dir: PathBuf,
    ticker_stop: Arc<AtomicBool>,
}

impl Drop for PythonSandbox {
    fn drop(&mut self) {
        self.ticker_stop.store(true, Ordering::Relaxed);
    }
}

impl PythonSandbox {
    /// Charge l'interpréteur. La compilation de python.wasm (quelques secondes) est gardée dans `cache_dir`.
    pub fn load(paths: &SandboxPaths, cache_dir: Option<&Path>) -> anyhow::Result<Self> {
        let mut config = Config::new();
        config.epoch_interruption(true);
        config.async_stack_size(16 << 20);
        config.max_wasm_stack(8 << 20);
        let engine = Engine::new(&config).map_err(|e| anyhow::anyhow!("{e:?}"))?;
        let module = load_module(&engine, &paths.python_wasm, cache_dir)?;

        let mut linker: Linker<State> = Linker::new(&engine);
        p1::add_to_linker_async(&mut linker, |state: &mut State| &mut state.wasi).map_err(|e| anyhow::anyhow!("{e:?}"))?;

        // Horloge des limites de temps : une « époque » toutes les 10 ms.
        let ticker_stop = Arc::new(AtomicBool::new(false));
        {
            let engine = engine.clone();
            let stop = ticker_stop.clone();
            std::thread::Builder::new().name("python-epoch".into()).spawn(move || {
                while !stop.load(Ordering::Relaxed) {
                    std::thread::sleep(TICK);
                    engine.increment_epoch();
                }
            })?;
        }

        if !paths.lib_dir.join("python312.zip").is_file() {
            anyhow::bail!("bibliothèque standard introuvable : {}", paths.lib_dir.display());
        }
        Ok(Self { engine, module, linker, lib_dir: paths.lib_dir.clone(), ticker_stop })
    }

    fn program_line() -> (String, String) {
        let filename = format!("<nsi-runner-{:032x}>", rand::random::<u128>());
        let line = serde_json::json!({ "program": format!("{RUNNER}\n{ENTRY}"), "filename": filename }).to_string();
        (line, filename)
    }

    async fn run(
        &self,
        stdin: DuplexStream,
        stdout: DuplexStream,
        stderr: DuplexStream,
        budget: Arc<Budget>,
    ) -> RunEnd {
        let mut builder = WasiCtxBuilder::new();
        builder
            .args(&["python", "-I", "-B", "-X", "utf8", "-c", BOOT])
            .stdin(AsyncStdinStream::new(stdin))
            .stdout(AsyncStdoutStream::new(64 * 1024, stdout))
            .stderr(AsyncStdoutStream::new(64 * 1024, stderr));
        if let Err(error) = builder.preopened_dir(&self.lib_dir, "/lib", FsPerms::ReadOnly) {
            return RunEnd::Trapped(format!("{error:?}"));
        }
        let state = State {
            wasi: builder.build_p1(),
            limits: StoreLimitsBuilder::new().memory_size(MEMORY_LIMIT).instances(4).build(),
        };
        let mut store = Store::new(&self.engine, state);
        store.limiter(|state| &mut state.limits);
        let started = Instant::now();
        let callback_budget = budget.clone();
        store.set_epoch_deadline(1);
        store.epoch_deadline_callback(move |_| {
            let reason = callback_budget.stop.load(Ordering::Relaxed);
            if reason != STOP_NONE {
                return Err(wasmtime::Error::new(HostStop));
            }
            let waited = Duration::from_nanos(callback_budget.waited.load(Ordering::Relaxed));
            if started.elapsed().saturating_sub(waited) > callback_budget.limit {
                return Err(wasmtime::Error::new(TimeExceeded));
            }
            // Rend la main au moteur à chaque époque : l'application reste réactive pendant un long calcul.
            Ok(UpdateDeadline::Yield(1))
        });

        let instance = match self.linker.instantiate_async(&mut store, &self.module).await {
            Ok(instance) => instance,
            Err(error) => return RunEnd::Trapped(format!("{error:?}")),
        };
        let start = match instance.get_typed_func::<(), ()>(&mut store, "_start") {
            Ok(start) => start,
            Err(error) => return RunEnd::Trapped(format!("{error:?}")),
        };
        match start.call_async(&mut store, ()).await {
            Ok(()) => RunEnd::Exited,
            Err(error) => {
                if error.downcast_ref::<I32Exit>().is_some() {
                    RunEnd::Exited
                } else if error.downcast_ref::<TimeExceeded>().is_some() {
                    RunEnd::TimeExceeded
                } else if error.downcast_ref::<HostStop>().is_some() {
                    RunEnd::Stopped(budget.stop.load(Ordering::Relaxed))
                } else {
                    RunEnd::Trapped(format!("{error:?}"))
                }
            }
        }
    }

    /// Vérification : le code de l'élève, puis le jeu de tests compilé, avec le verrouillage de sandbox_entry.py.
    /// Sans `tests`, simple exécution (même rapport que l'exécution libre du site, sans saisie possible).
    pub async fn check(&self, user: &str, tests: Option<&CompiledTests>, limit: Duration) -> CheckOutcome {
        let (program, _filename) = Self::program_line();
        let marker = format!("NSI_REPORT_{:032x}", rand::random::<u128>());
        let mut request = serde_json::json!({ "mode": "check", "user": user, "marker": marker, "hasTests": tests.is_some() });
        if let Some(tests) = tests {
            request["testsCode"] = serde_json::json!(tests.code);
            request["planned"] = serde_json::json!(tests.planned);
            request["broken"] = serde_json::json!(tests.broken);
        }
        let mut input = format!("{program}\n{request}\n").into_bytes();
        if let serde_json::Value::Object(map) = &mut request {
            if let Some(serde_json::Value::String(code)) = map.get_mut("testsCode") {
                code.zeroize();
            }
        }

        let (stdin_host, stdin_guest) = tokio::io::duplex(64 * 1024);
        let (stdout_guest, stdout_host) = tokio::io::duplex(64 * 1024);
        let (stderr_guest, stderr_host) = tokio::io::duplex(64 * 1024);
        let budget = Budget::new(limit);

        let writer = tokio::spawn(async move {
            let mut stdin_host = stdin_host;
            let _ = stdin_host.write_all(&input).await;
            input.zeroize();
            let _ = stdin_host.shutdown().await;
        });
        let out_budget = budget.clone();
        let stdout_task = tokio::spawn(read_limited(stdout_host, MAX_OUTPUT + 64 * 1024, move || out_budget.request_stop(STOP_OVERFLOW)));
        let stderr_task = tokio::spawn(read_tail(stderr_host, 4000));

        // Filet de sécurité : si l'interpréteur ne rend plus la main (sortie bloquée), il est abandonné.
        let end = match tokio::time::timeout(limit + Duration::from_secs(10), self.run(stdin_guest, stdout_guest, stderr_guest, budget.clone())).await {
            Ok(end) => end,
            Err(_) => RunEnd::TimeExceeded,
        };
        let _ = writer.await;
        let (stdout, overflowed) = stdout_task.await.unwrap_or_default();
        let stderr = stderr_task.await.unwrap_or_default();

        match end {
            RunEnd::TimeExceeded => CheckOutcome::TooLong,
            RunEnd::Stopped(STOP_OVERFLOW) => CheckOutcome::Overflow,
            _ if overflowed => CheckOutcome::Overflow,
            RunEnd::Stopped(_) => CheckOutcome::Crashed("arrêt demandé".into()),
            RunEnd::Exited | RunEnd::Trapped(_) => {
                let text = String::from_utf8_lossy(&stdout);
                match text.rfind(&marker) {
                    Some(at) => CheckOutcome::Report(text[at + marker.len()..].trim().to_string()),
                    None => {
                        let detail = match end {
                            RunEnd::Trapped(trap) => trap,
                            _ => String::new(),
                        };
                        CheckOutcome::Crashed(format!("{}\n{}", stderr.trim(), detail).trim().to_string())
                    }
                }
            }
        }
    }

    /// Programme fourni par l'application elle-même (et non le runner du site), avec des octets en entrée : par
    /// exemple le filtre d'image en Python de Pupille. Le programme lit `sys.stdin.buffer` après la ligne d'amorce
    /// et écrit son résultat sur `sys.stdout.buffer`. `stop` (mis à vrai par l'application) arrête l'interpréteur.
    pub async fn script(&self, program: &str, input: Vec<u8>, limit: Duration, max_output: usize, stop: Arc<AtomicBool>) -> ScriptOutcome {
        let filename = format!("<script-{:032x}>", rand::random::<u128>());
        let boot = serde_json::json!({ "program": program, "filename": filename }).to_string();
        let (stdin_host, stdin_guest) = tokio::io::duplex(256 * 1024);
        let (stdout_guest, stdout_host) = tokio::io::duplex(256 * 1024);
        let (stderr_guest, stderr_host) = tokio::io::duplex(64 * 1024);
        let budget = Budget::new(limit);

        let writer = tokio::spawn(async move {
            let mut stdin_host = stdin_host;
            if stdin_host.write_all(boot.as_bytes()).await.is_ok() && stdin_host.write_all(b"\n").await.is_ok() {
                let _ = stdin_host.write_all(&input).await;
            }
            let _ = stdin_host.shutdown().await;
        });
        let out_budget = budget.clone();
        let stdout_task = tokio::spawn(read_limited(stdout_host, max_output, move || out_budget.request_stop(STOP_OVERFLOW)));
        let stderr_task = tokio::spawn(read_tail(stderr_host, 8000));
        // Arrêt demandé par l'application : relayé au rappel d'époque de l'interpréteur.
        let stop_budget = budget.clone();
        let watcher = tokio::spawn(async move {
            loop {
                if stop.load(Ordering::Relaxed) {
                    stop_budget.request_stop(STOP_USER);
                    return;
                }
                tokio::time::sleep(Duration::from_millis(50)).await;
            }
        });

        let end = match tokio::time::timeout(limit + Duration::from_secs(10), self.run(stdin_guest, stdout_guest, stderr_guest, budget.clone())).await {
            Ok(end) => end,
            Err(_) => RunEnd::TimeExceeded,
        };
        watcher.abort();
        writer.abort();
        let (stdout, overflowed) = stdout_task.await.unwrap_or_default();
        let stderr = stderr_task.await.unwrap_or_default();
        match end {
            RunEnd::TimeExceeded => ScriptOutcome::TooLong,
            RunEnd::Stopped(STOP_OVERFLOW) => ScriptOutcome::Overflow,
            _ if overflowed => ScriptOutcome::Overflow,
            RunEnd::Stopped(_) => ScriptOutcome::Stopped,
            RunEnd::Exited => ScriptOutcome::Finished { stdout, stderr },
            RunEnd::Trapped(trap) => ScriptOutcome::Crashed(format!("{}\n{}", stderr.trim(), trap).trim().to_string()),
        }
    }

    /// Exécution libre, en direct : l'affichage arrive au fil de l'eau, input() attend une réponse de l'interface.
    pub fn live(self: &Arc<Self>, user: String, limit: Duration) -> LiveSession {
        let (events_tx, events_rx) = mpsc::unbounded_channel();
        let (stdin_host, stdin_guest) = tokio::io::duplex(64 * 1024);
        let (stdout_guest, stdout_host) = tokio::io::duplex(64 * 1024);
        let (stderr_guest, stderr_host) = tokio::io::duplex(64 * 1024);
        let budget = Budget::new(limit);
        let input = Arc::new(tokio::sync::Mutex::new(Some(stdin_host)));

        let sandbox = self.clone();
        let task_budget = budget.clone();
        let task_input = input.clone();
        tokio::spawn(async move {
            let (program, _filename) = Self::program_line();
            let request = serde_json::json!({ "mode": "live", "user": user });
            if let Some(stdin) = task_input.lock().await.as_mut() {
                let _ = stdin.write_all(format!("{program}\n{request}\n").as_bytes()).await;
            }

            let printed = Arc::new(AtomicU64::new(0));
            let out_events = events_tx.clone();
            let out_budget = task_budget.clone();
            let out_printed = printed.clone();
            let stdout_task = tokio::spawn(async move {
                let mut host = stdout_host;
                let mut chunker = Utf8Chunker::default();
                let mut buffer = vec![0u8; 8192];
                loop {
                    let read = match host.read(&mut buffer).await {
                        Ok(0) | Err(_) => break,
                        Ok(read) => read,
                    };
                    let total = out_printed.fetch_add(read as u64, Ordering::Relaxed) + read as u64;
                    if total > MAX_OUTPUT as u64 {
                        out_budget.request_stop(STOP_OVERFLOW);
                        continue;
                    }
                    let text = chunker.push(&buffer[..read]);
                    if !text.is_empty() {
                        let _ = out_events.send(LiveEvent::Stdout { text });
                    }
                }
            });

            let err_events = events_tx.clone();
            let err_budget = task_budget.clone();
            let stderr_task = tokio::spawn(async move {
                let mut host = stderr_host;
                let mut chunker = Utf8Chunker::default();
                let mut frames = FrameParser::default();
                let mut finished: Option<LiveEnd> = None;
                let mut buffer = vec![0u8; 8192];
                loop {
                    let read = match host.read(&mut buffer).await {
                        Ok(0) | Err(_) => break,
                        Ok(read) => read,
                    };
                    let text = chunker.push(&buffer[..read]);
                    for item in frames.push(&text) {
                        match item {
                            Frame::Text(text) => {
                                let _ = err_events.send(LiveEvent::Stderr { text });
                            }
                            Frame::Control(kind, data) => match kind.as_str() {
                                "err" => {
                                    if let Some(text) = data.as_str() {
                                        let _ = err_events.send(LiveEvent::Stderr { text: text.to_string() });
                                    }
                                }
                                "input" => {
                                    err_budget.begin_wait();
                                    let prompt = data.get("prompt").and_then(|p| p.as_str()).unwrap_or("").to_string();
                                    let _ = err_events.send(LiveEvent::Input { prompt });
                                }
                                "done" => {
                                    let error = data.get("error").and_then(|v| v.as_str()).filter(|s| !s.is_empty()).map(str::to_string);
                                    let detail = data.get("errorDetail").and_then(|v| v.as_str()).filter(|s| !s.is_empty()).map(str::to_string);
                                    finished = Some(LiveEnd::Finished { error, detail });
                                }
                                _ => {}
                            },
                        }
                    }
                }
                finished
            });

            let end = sandbox.run(stdin_guest, stdout_guest, stderr_guest, task_budget.clone()).await;
            // Plus de saisie possible : l'interface ferme sa zone de réponse.
            task_input.lock().await.take();
            let _ = stdout_task.await;
            let finished = stderr_task.await.unwrap_or(None);
            let stopped_by_user = task_budget.stop.load(Ordering::Relaxed) == STOP_USER;
            let end = match end {
                // Arrêt demandé pendant une saisie : Python finit sur une fin d'entrée, c'est bien un arrêt.
                _ if stopped_by_user => LiveEnd::Stopped,
                RunEnd::TimeExceeded => LiveEnd::TooLong,
                RunEnd::Stopped(STOP_OVERFLOW) => LiveEnd::Overflow,
                RunEnd::Stopped(_) => LiveEnd::Stopped,
                _ if printed.load(Ordering::Relaxed) > MAX_OUTPUT as u64 => LiveEnd::Overflow,
                RunEnd::Exited => finished.unwrap_or(LiveEnd::Crashed { message: "Python s'est arrêté avant la fin du programme.".into() }),
                RunEnd::Trapped(trap) => finished.unwrap_or(LiveEnd::Crashed { message: crash_message(&trap) }),
            };
            let _ = events_tx.send(LiveEvent::Done { end });
        });

        LiveSession { input, budget, events: Some(events_rx) }
    }
}

/// Une exécution en direct : envoyer une réponse à input(), l'arrêter, lire ses événements.
pub struct LiveSession {
    input: Arc<tokio::sync::Mutex<Option<DuplexStream>>>,
    budget: Arc<Budget>,
    events: Option<mpsc::UnboundedReceiver<LiveEvent>>,
}

impl LiveSession {
    pub async fn send_input(&self, line: &str) -> bool {
        let clean: String = line.chars().filter(|c| *c != '\n' && *c != '\r').take(10_000).collect();
        let mut guard = self.input.lock().await;
        let Some(stdin) = guard.as_mut() else { return false };
        self.budget.end_wait();
        stdin.write_all(format!("{clean}\n").as_bytes()).await.is_ok()
    }

    /// Arrête le programme : en plein calcul, à la prochaine époque ; en attente d'une saisie, par fin de l'entrée.
    pub async fn stop(&self) {
        self.budget.request_stop(STOP_USER);
        self.budget.end_wait();
        self.input.lock().await.take();
    }

    pub fn take_events(&mut self) -> Option<mpsc::UnboundedReceiver<LiveEvent>> {
        self.events.take()
    }
}

fn crash_message(trap: &str) -> String {
    if trap.contains("stack overflow") || trap.contains("call stack exhausted") {
        "La pile d'appels est pleine : une fonction récursive ne s'arrête sans doute jamais.".into()
    } else if trap.contains("memory") {
        "Le programme utilise trop de mémoire.".into()
    } else {
        "Python s'est arrêté avant la fin du programme.".into()
    }
}

fn load_module(engine: &Engine, wasm: &Path, cache_dir: Option<&Path>) -> anyhow::Result<Module> {
    use sha2::{Digest, Sha256};
    let bytes = std::fs::read(wasm).map_err(|e| anyhow::anyhow!("{} : {e}", wasm.display()))?;
    let digest = format!("{:x}", Sha256::digest(&bytes));
    let name = format!("python-{}.cwasm", &digest[..16]);
    if let Some(dir) = cache_dir {
        let cached = dir.join(&name);
        if cached.is_file() {
            // Fichier produit par cette application (Module::serialize) ; wasmtime refuse une autre version.
            if let Ok(module) = unsafe { Module::deserialize_file(engine, &cached) } {
                return Ok(module);
            }
        }
    }
    let module = Module::from_binary(engine, &bytes).map_err(|e| anyhow::anyhow!("{e:?}"))?;
    if let Some(dir) = cache_dir {
        if std::fs::create_dir_all(dir).is_ok() {
            if let Ok(serialized) = module.serialize() {
                let temporary = dir.join(format!("{name}.tmp"));
                if std::fs::write(&temporary, serialized).is_ok() {
                    let _ = std::fs::rename(&temporary, dir.join(&name));
                }
            }
        }
    }
    Ok(module)
}

/// Lit tout, en gardant au plus `limit` octets ; prévient une fois quand la limite est dépassée.
async fn read_limited(mut reader: DuplexStream, limit: usize, on_overflow: impl FnOnce()) -> (Vec<u8>, bool) {
    let mut kept = Vec::new();
    let mut buffer = vec![0u8; 16 * 1024];
    let mut overflow = Some(on_overflow);
    let mut overflowed = false;
    loop {
        match reader.read(&mut buffer).await {
            Ok(0) | Err(_) => break,
            Ok(read) => {
                if kept.len() + read > limit {
                    overflowed = true;
                    if let Some(notify) = overflow.take() {
                        notify();
                    }
                    continue;
                }
                kept.extend_from_slice(&buffer[..read]);
            }
        }
    }
    (kept, overflowed)
}

/// Lit tout et garde la fin (messages d'erreur de l'interpréteur).
async fn read_tail(mut reader: DuplexStream, keep: usize) -> String {
    let mut tail: Vec<u8> = Vec::new();
    let mut buffer = vec![0u8; 8192];
    loop {
        match reader.read(&mut buffer).await {
            Ok(0) | Err(_) => break,
            Ok(read) => {
                tail.extend_from_slice(&buffer[..read]);
                if tail.len() > keep * 2 {
                    tail.drain(..tail.len() - keep);
                }
            }
        }
    }
    let start = tail.len().saturating_sub(keep);
    String::from_utf8_lossy(&tail[start..]).into_owned()
}

/// Découpe un flux d'octets en texte UTF-8 sans couper un caractère.
#[derive(Default)]
pub struct Utf8Chunker {
    pending: Vec<u8>,
}

impl Utf8Chunker {
    pub fn push(&mut self, bytes: &[u8]) -> String {
        self.pending.extend_from_slice(bytes);
        let valid = match std::str::from_utf8(&self.pending) {
            Ok(_) => self.pending.len(),
            Err(error) => match error.error_len() {
                // Caractère incomplet à la fin : il attend la suite.
                None => error.valid_up_to(),
                // Octets invalides : remplacés, comme le ferait Python.
                Some(_) => self.pending.len(),
            },
        };
        let text = String::from_utf8_lossy(&self.pending[..valid]).into_owned();
        self.pending.drain(..valid);
        text
    }
}

#[derive(Debug, PartialEq)]
pub enum Frame {
    Text(String),
    Control(String, serde_json::Value),
}

/// Messages de contrôle de sandbox_entry.py sur la sortie d'erreur : \x1e NSI <type> <json> \x1f.
#[derive(Default)]
pub struct FrameParser {
    buffer: String,
}

impl FrameParser {
    pub fn push(&mut self, text: &str) -> Vec<Frame> {
        self.buffer.push_str(text);
        let mut out = Vec::new();
        loop {
            match self.buffer.find('\u{1e}') {
                None => {
                    if !self.buffer.is_empty() {
                        out.push(Frame::Text(std::mem::take(&mut self.buffer)));
                    }
                    break;
                }
                Some(start) => {
                    if start > 0 {
                        out.push(Frame::Text(self.buffer[..start].to_string()));
                        self.buffer.drain(..start);
                        continue;
                    }
                    let Some(end) = self.buffer.find('\u{1f}') else { break };
                    let body = self.buffer[1..end].to_string();
                    self.buffer.drain(..=end);
                    if let Some(rest) = body.strip_prefix("NSI ") {
                        let (kind, data) = rest.split_once(' ').unwrap_or((rest, "null"));
                        out.push(Frame::Control(kind.to_string(), serde_json::from_str(data).unwrap_or(serde_json::Value::Null)));
                    } else {
                        out.push(Frame::Text(body));
                    }
                }
            }
        }
        out
    }
}
