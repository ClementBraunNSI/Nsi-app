//! Application de bureau « La tanière du code » : commandes appelées par l'interface.
//!
//! L'interface (ui/) n'a accès ni au réseau, ni aux fichiers, ni au jeton de session : elle appelle ces commandes.
//! Le jeton Supabase, les clés de chiffrement et les jeux de tests restent dans ce processus Rust.

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Arc;

use nsi_core::messages;
use nsi_core::api::{choose_site, ApiError, Session, SiteClient, SupabaseAuth};
use nsi_core::sandbox::{CheckOutcome, LiveEvent, LiveSession, PythonSandbox, SandboxPaths, CHECK_TIME, LIVE_TIME};
use serde::Serialize;
use serde_json::Value;
use tauri::ipc::Channel;
use tauri::{Manager, State};
use tokio::sync::{Mutex, OnceCell};

const OFFICIAL_SITE: &str = "https://www.clementbraun.info/";

/// Erreur envoyée à l'interface : un code stable et un message en français.
#[derive(Debug, Serialize)]
struct CommandError {
    code: String,
    message: String,
}

impl From<ApiError> for CommandError {
    fn from(error: ApiError) -> Self {
        let code = serde_json::to_value(&error)
            .ok()
            .and_then(|v| v.get("code").and_then(|c| c.as_str()).map(str::to_string))
            .unwrap_or_else(|| "server".into());
        Self { code, message: error.to_string() }
    }
}

impl CommandError {
    fn new(code: &str, message: impl Into<String>) -> Self {
        Self { code: code.into(), message: message.into() }
    }
}

type CommandResult<T> = Result<T, CommandError>;

struct Connection {
    auth: SupabaseAuth,
    session: Session,
}

struct AppState {
    site: SiteClient,
    connection: Mutex<Option<Connection>>,
    /// Session d'un compte au mot de passe provisoire : elle ne sert qu'à le remplacer (`password_temporary`).
    pending: Mutex<Option<Connection>>,
    sandbox: OnceCell<Result<Arc<PythonSandbox>, String>>,
    python_dir: PathBuf,
    cache_dir: PathBuf,
    runs: std::sync::Mutex<HashMap<u32, Arc<LiveSession>>>,
    next_run: AtomicU32,
    exercises: std::sync::Mutex<ExerciseCache>,
}

/// Énoncés déjà reçus pendant la session (ni tests ni correction : rien de secret), pour ouvrir un exercice sans attendre.
#[derive(Default)]
struct ExerciseCache {
    exercises: HashMap<String, Value>,
    /// Un verrou par fiche : plusieurs demandes de la même fiche n'en font qu'une.
    sheets: HashMap<String, Arc<Mutex<bool>>>,
}

impl AppState {
    fn cached_exercise(&self, id: &str) -> Option<Value> {
        self.exercises.lock().expect("cache").exercises.get(id).cloned()
    }

    fn forget_exercises(&self) {
        *self.exercises.lock().expect("cache") = ExerciseCache::default();
    }

    /// Reçoit tous les exercices d'une fiche en une fois. Une demande en cours pour la même fiche est attendue, pas répétée.
    async fn load_sheet(&self, course_id: &str) -> CommandResult<()> {
        let lock = self.exercises.lock().expect("cache").sheets.entry(course_id.to_string()).or_default().clone();
        let mut loaded = lock.lock().await;
        if *loaded {
            return Ok(());
        }
        let site = self.site.clone();
        let course = course_id.to_string();
        let list = self
            .with_session(|token, _| {
                let site = site.clone();
                let course = course.clone();
                async move { site.sheet(&token, &course).await }
            })
            .await?;
        let mut cache = self.exercises.lock().expect("cache");
        for item in list {
            if let Some(id) = item.get("id").and_then(Value::as_str) {
                cache.exercises.insert(id.to_string(), item.clone());
            }
        }
        *loaded = true;
        Ok(())
    }

    async fn sandbox(&self) -> CommandResult<Arc<PythonSandbox>> {
        let python_dir = self.python_dir.clone();
        let cache_dir = self.cache_dir.clone();
        let loaded = self
            .sandbox
            .get_or_init(|| async move {
                tokio::task::spawn_blocking(move || {
                    PythonSandbox::load(&SandboxPaths::from_dir(&python_dir), Some(&cache_dir)).map(Arc::new).map_err(|e| e.to_string())
                })
                .await
                .unwrap_or_else(|e| Err(e.to_string()))
            })
            .await;
        loaded.clone().map_err(|message| CommandError::new("python", format!("Python n'a pas pu démarrer : {message}")))
    }

    /// Appel avec le jeton de l'élève ; une fois le jeton expiré, il est renouvelé et l'appel recommencé.
    async fn with_session<T, F, Fut>(&self, call: F) -> CommandResult<T>
    where
        F: Fn(String, String) -> Fut,
        Fut: std::future::Future<Output = Result<T, ApiError>>,
    {
        let (token, user_id) = {
            let guard = self.connection.lock().await;
            let connection = guard.as_ref().ok_or_else(|| CommandError::new("sessionExpired", "Se connecter d'abord."))?;
            (connection.session.access_token.clone(), connection.session.user_id.clone())
        };
        match call(token, user_id).await {
            Err(ApiError::SessionExpired) => {
                let mut guard = self.connection.lock().await;
                let connection = guard.as_mut().ok_or_else(|| CommandError::new("sessionExpired", "Se connecter d'abord."))?;
                match connection.auth.refresh(&connection.session).await {
                    Ok(session) => connection.session = session,
                    Err(error) => {
                        *guard = None;
                        return Err(error.into());
                    }
                }
                let (token, user_id) = (connection.session.access_token.clone(), connection.session.user_id.clone());
                drop(guard);
                call(token, user_id).await.map_err(Into::into)
            }
            other => other.map_err(Into::into),
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AppInfo {
    version: &'static str,
    site: String,
    python: &'static str,
}

#[tauri::command]
fn app_info(state: State<'_, AppState>) -> AppInfo {
    AppInfo { version: env!("CARGO_PKG_VERSION"), site: state.site.base().to_string(), python: "CPython 3.12 WebAssembly" }
}

/// Prépare Python (compilation de python.wasm, gardée en cache : quelques secondes la première fois seulement).
#[tauri::command]
async fn prepare_python(state: State<'_, AppState>) -> CommandResult<()> {
    state.sandbox().await.map(|_| ())
}

#[tauri::command]
async fn login(state: State<'_, AppState>, email: String, password: String) -> CommandResult<Value> {
    if email.trim().is_empty() || password.is_empty() {
        return Err(CommandError::new("invalidCredentials", "Saisir l'identifiant et le mot de passe."));
    }
    // Une connexion qui attendait un nouveau mot de passe est abandonnée.
    if let Some(previous) = state.pending.lock().await.take() {
        previous.auth.sign_out(&previous.session).await;
    }
    let config = state.site.config().await?;
    let auth = SupabaseAuth::new(&config)?;
    let session = auth.sign_in(&email, &password).await?;
    drop(password);
    // Le catalogue confirme que le compte a accès aux exercices (élève, invité, enseignant).
    let catalogue = state.site.catalogue(&session.access_token).await;
    match catalogue {
        Ok(catalogue) => {
            state.forget_exercises();
            *state.connection.lock().await = Some(Connection { auth, session });
            Ok(catalogue)
        }
        // Mot de passe provisoire : la session est gardée à part, le temps de le remplacer.
        Err(ApiError::MustChangePassword) => {
            *state.pending.lock().await = Some(Connection { auth, session });
            Err(ApiError::MustChangePassword.into())
        }
        Err(error) => {
            auth.sign_out(&session).await;
            Err(error.into())
        }
    }
}

/// Première connexion : le mot de passe provisoire est remplacé, puis la connexion se termine comme d'habitude.
#[tauri::command]
async fn password_temporary(state: State<'_, AppState>, password: String, confirm: String) -> CommandResult<Value> {
    let mut guard = state.pending.lock().await;
    let pending = guard.as_mut().ok_or_else(|| CommandError::new("sessionExpired", "Se connecter d'abord."))?;
    let mut result = state.site.change_temporary_password(&pending.session.access_token, &password, &confirm).await;
    if result == Err(ApiError::SessionExpired) {
        // Formulaire resté ouvert longtemps : le jeton est renouvelé une fois.
        match pending.auth.refresh(&pending.session).await {
            Ok(session) => {
                pending.session = session;
                result = state.site.change_temporary_password(&pending.session.access_token, &password, &confirm).await;
            }
            Err(error) => {
                *guard = None;
                return Err(error.into());
            }
        }
    }
    drop((password, confirm));
    result?;
    let connection = guard.take().ok_or_else(|| CommandError::new("sessionExpired", "Se connecter d'abord."))?;
    drop(guard);
    match state.site.catalogue(&connection.session.access_token).await {
        Ok(catalogue) => {
            state.forget_exercises();
            *state.connection.lock().await = Some(connection);
            Ok(catalogue)
        }
        Err(error) => {
            connection.auth.sign_out(&connection.session).await;
            Err(error.into())
        }
    }
}

#[tauri::command]
async fn logout(state: State<'_, AppState>) -> CommandResult<()> {
    let ended = [state.connection.lock().await.take(), state.pending.lock().await.take()];
    for connection in ended.into_iter().flatten() {
        connection.auth.sign_out(&connection.session).await;
    }
    state.forget_exercises();
    Ok(())
}

#[tauri::command]
async fn catalogue(state: State<'_, AppState>) -> CommandResult<Value> {
    let site = state.site.clone();
    state.with_session(|token, _| { let site = site.clone(); async move { site.catalogue(&token).await } }).await
}

/// Énoncé d'un exercice. Avec `course_id`, toute la fiche arrive en une fois : la suite de la fiche s'ouvre sans attendre.
#[tauri::command]
async fn exercise(state: State<'_, AppState>, id: String, course_id: Option<String>) -> CommandResult<Value> {
    if let Some(found) = state.cached_exercise(&id) {
        return Ok(found);
    }
    if let Some(course) = course_id.as_deref().filter(|course| !course.is_empty()) {
        // Si la fiche entière ne vient pas (site plus ancien, par exemple), l'exercice seul est demandé.
        if state.load_sheet(course).await.is_ok() {
            if let Some(found) = state.cached_exercise(&id) {
                return Ok(found);
            }
        }
    }
    let site = state.site.clone();
    let value = state
        .with_session(|token, _| { let site = site.clone(); let id = id.clone(); async move { site.exercise(&token, &id).await } })
        .await?;
    state.exercises.lock().expect("cache").exercises.insert(id, value.clone());
    Ok(value)
}

/// Conversation avec l'enseignant (élèves seulement ; le site répond `available: false` aux autres comptes).
#[tauri::command]
async fn message_thread(state: State<'_, AppState>) -> CommandResult<Value> {
    let site = state.site.clone();
    state.with_session(|token, _| { let site = site.clone(); async move { site.messages(&token).await } }).await
}

/// New Year Advent of Code : jours de la version choisie.
#[tauri::command]
async fn nyaoc_days(state: State<'_, AppState>, niveau: String) -> CommandResult<Value> {
    let site = state.site.clone();
    state.with_session(|token, _| { let site = site.clone(); let niveau = niveau.clone(); async move { site.nyaoc(&token, &niveau).await } }).await
}

#[tauri::command]
async fn nyaoc_code(state: State<'_, AppState>, niveau: String, jour: u32) -> CommandResult<Value> {
    let site = state.site.clone();
    state.with_session(|token, _| { let site = site.clone(); let niveau = niveau.clone(); async move { site.nyaoc_code(&token, &niveau, jour).await } }).await
}

/// Vérification d'un jour, sur le serveur (données personnelles de l'élève, réponse jamais envoyée).
#[tauri::command]
async fn nyaoc_check(state: State<'_, AppState>, niveau: String, jour: u32, code: String) -> CommandResult<Value> {
    let site = state.site.clone();
    let report = state
        .with_session(|token, _| {
            let site = site.clone();
            let niveau = niveau.clone();
            let code = code.clone();
            async move { site.nyaoc_check(&token, &niveau, jour, &code).await }
        })
        .await?;
    let mut result = report;
    if let Some(rapport) = result.get_mut("report") {
        *rapport = client_report(rapport.take());
    }
    Ok(result)
}

/// Envoi d'un texte ou d'un code à l'enseignant.
#[tauri::command]
async fn message_send(state: State<'_, AppState>, kind: String, body: String) -> CommandResult<Value> {
    if kind != "text" && kind != "code" {
        return Err(CommandError::new("invalid", "Message refusé."));
    }
    if body.len() > 40_000 {
        return Err(CommandError::new("tooLong", "Message trop long."));
    }
    let site = state.site.clone();
    let payload = serde_json::json!({ "kind": kind, "body": body });
    state
        .with_session(|token, _| {
            let site = site.clone();
            let payload = payload.clone();
            async move { site.send_message(&token, &payload).await }
        })
        .await
}

/// Envoi d'une image à l'enseignant.
#[tauri::command]
async fn message_image(state: State<'_, AppState>, data: String, caption: String) -> CommandResult<Value> {
    send_image(&state, None, data, caption).await
}

/// Image de la messagerie : contrôlée ici, déposée avec le jeton de la session, puis annoncée au site.
/// Le dossier est celui de l'élève de la conversation : l'élève connecté, ou `student` pour un compte enseignant.
async fn send_image(state: &AppState, student: Option<String>, data: String, caption: String) -> CommandResult<Value> {
    let bytes = messages::decode_image(&data).map_err(|message| CommandError::new("invalid", message))?;
    drop(data);
    let kind = messages::check_image(&bytes).map_err(|message| CommandError::new("invalid", message))?;
    if caption.chars().count() > 500 {
        return Err(CommandError::new("tooLong", "Légende trop longue (500 caractères au plus)."));
    }
    let auth = {
        let guard = state.connection.lock().await;
        guard.as_ref().map(|connection| connection.auth.clone()).ok_or_else(|| CommandError::new("sessionExpired", "Se connecter d'abord."))?
    };
    let site = state.site.clone();
    state
        .with_session(|token, user_id| {
            let (site, auth, bytes, caption, student) = (site.clone(), auth.clone(), bytes.clone(), caption.clone(), student.clone());
            async move {
                let folder = student.as_deref().unwrap_or(&user_id);
                let path = messages::image_path(folder, kind);
                auth.upload_message_image(&token, &path, bytes, kind.mime).await?;
                match student {
                    Some(student) => {
                        let payload = serde_json::json!({ "studentId": student, "kind": "image", "body": caption, "path": path });
                        site.teacher_send(&token, &payload).await
                    }
                    None => {
                        let payload = serde_json::json!({ "kind": "image", "body": caption, "path": path });
                        site.send_message(&token, &payload).await
                    }
                }
            }
        })
        .await
}

/// Identifiant d'élève reçu de l'interface : un UUID, sinon refusé (il sert aussi de dossier d'image).
fn checked_student(id: &str) -> CommandResult<String> {
    let id = id.trim().to_lowercase();
    if messages::is_uuid(&id) {
        Ok(id)
    } else {
        Err(CommandError::new("invalid", "Élève inconnu."))
    }
}

/// Compte enseignant : la boîte de l'administration du site, une conversation par élève.
#[tauri::command]
async fn teacher_inbox(state: State<'_, AppState>) -> CommandResult<Value> {
    let site = state.site.clone();
    state.with_session(|token, _| { let site = site.clone(); async move { site.teacher_inbox(&token).await } }).await
}

/// Compte enseignant : le fil avec un élève (les messages reçus sont marqués lus).
#[tauri::command]
async fn teacher_thread(state: State<'_, AppState>, student_id: String) -> CommandResult<Value> {
    let student = checked_student(&student_id)?;
    let site = state.site.clone();
    state
        .with_session(|token, _| { let site = site.clone(); let student = student.clone(); async move { site.teacher_thread(&token, &student).await } })
        .await
}

/// Compte enseignant : réponse en texte ou en code.
#[tauri::command]
async fn teacher_send(state: State<'_, AppState>, student_id: String, kind: String, body: String) -> CommandResult<Value> {
    let student = checked_student(&student_id)?;
    if kind != "text" && kind != "code" {
        return Err(CommandError::new("invalid", "Message refusé."));
    }
    if body.len() > 40_000 {
        return Err(CommandError::new("tooLong", "Message trop long."));
    }
    let site = state.site.clone();
    let payload = serde_json::json!({ "studentId": student, "kind": kind, "body": body });
    state
        .with_session(|token, _| {
            let site = site.clone();
            let payload = payload.clone();
            async move { site.teacher_send(&token, &payload).await }
        })
        .await
}

/// Compte enseignant : image envoyée à un élève, rangée dans le dossier de cet élève comme sur le site.
#[tauri::command]
async fn teacher_image(state: State<'_, AppState>, student_id: String, data: String, caption: String) -> CommandResult<Value> {
    let student = checked_student(&student_id)?;
    send_image(&state, Some(student), data, caption).await
}

/// Prépare en arrière-plan les énoncés d'une fiche (prochaine mission, chapitre ouvert).
#[tauri::command]
async fn prefetch_sheet(state: State<'_, AppState>, course_id: String) -> CommandResult<()> {
    state.load_sheet(&course_id).await
}

/// Exécution libre en direct : l'affichage et les demandes de saisie arrivent par `events`.
#[tauri::command]
async fn run_start(state: State<'_, AppState>, code: String, events: Channel<LiveEvent>) -> CommandResult<u32> {
    if code.len() > 200_000 {
        return Err(CommandError::new("tooLarge", "Programme trop long."));
    }
    let sandbox = state.sandbox().await?;
    let mut session = sandbox.live(code, LIVE_TIME);
    let mut receiver = session.take_events().expect("événements");
    let id = state.next_run.fetch_add(1, Ordering::Relaxed);
    state.runs.lock().unwrap().insert(id, Arc::new(session));
    tokio::spawn(async move {
        while let Some(event) = receiver.recv().await {
            let done = matches!(event, LiveEvent::Done { .. });
            let _ = events.send(event);
            if done {
                break;
            }
        }
    });
    Ok(id)
}

#[tauri::command]
async fn run_input(state: State<'_, AppState>, run: u32, text: String) -> CommandResult<bool> {
    let session = state.runs.lock().unwrap().get(&run).cloned();
    Ok(match session {
        Some(session) => session.send_input(&text).await,
        None => false,
    })
}

#[tauri::command]
async fn run_stop(state: State<'_, AppState>, run: u32) -> CommandResult<()> {
    let session = state.runs.lock().unwrap().remove(&run);
    if let Some(session) = session {
        session.stop().await;
    }
    Ok(())
}

#[tauri::command]
fn run_forget(state: State<'_, AppState>, run: u32) {
    state.runs.lock().unwrap().remove(&run);
}

#[derive(Serialize)]
#[serde(tag = "outcome", rename_all = "camelCase")]
enum LocalCheck {
    Report { report: Value },
    TooLong,
    Overflow,
    Crashed { message: String },
}

/// Ce que l'élève peut voir d'un rapport, comme reportForClient sur le site : sans la ligne source des tests.
fn client_report(mut report: Value) -> Value {
    if let Some(tests) = report.get_mut("tests").and_then(|t| t.as_array_mut()) {
        for test in tests {
            if let Some(object) = test.as_object_mut() {
                object.remove("source");
            }
        }
    }
    if let Some(object) = report.as_object_mut() {
        object.remove("instrumented");
    }
    report
}

/// Premier résultat, calculé sur l'ordinateur avec le jeu de tests chiffré du serveur. N'enregistre rien.
#[tauri::command]
async fn check_local(state: State<'_, AppState>, id: String, code: String) -> CommandResult<LocalCheck> {
    let sandbox = state.sandbox().await?;
    let site = state.site.clone();
    let tests = state
        .with_session(|token, user| { let site = site.clone(); let id = id.clone(); async move { site.tests(&token, &user, &id).await } })
        .await?;
    let outcome = sandbox.check(&code, Some(&tests), CHECK_TIME).await;
    drop(tests);
    Ok(match outcome {
        CheckOutcome::Report(text) => LocalCheck::Report {
            report: client_report(serde_json::from_str(&text).map_err(|_| CommandError::new("python", "Rapport illisible."))?),
        },
        CheckOutcome::TooLong => LocalCheck::TooLong,
        CheckOutcome::Overflow => LocalCheck::Overflow,
        CheckOutcome::Crashed(message) => LocalCheck::Crashed { message },
    })
}

/// Vérification qui compte : le serveur relance les tests et enregistre l'essai, la validation et les badges.
#[tauri::command]
async fn check_server(state: State<'_, AppState>, id: String, code: String) -> CommandResult<Value> {
    let site = state.site.clone();
    state
        .with_session(|token, _| { let site = site.clone(); let id = id.clone(); let code = code.clone(); async move { site.verify(&token, &id, &code).await } })
        .await
}

/// Dernière réponse écrite rendue à un exercice sans éditeur, avec le retour de l'enseignant.
#[tauri::command]
async fn answer_last(state: State<'_, AppState>, id: String) -> CommandResult<Value> {
    let site = state.site.clone();
    state.with_session(|token, _| { let site = site.clone(); let id = id.clone(); async move { site.answer(&token, &id).await } }).await
}

/// Réponse écrite rendue à l'enseignant (même limite que sur le site).
#[tauri::command]
async fn answer_send(state: State<'_, AppState>, id: String, content: String) -> CommandResult<Value> {
    if content.len() > 240_000 {
        return Err(CommandError::new("tooLong", "La réponse est trop longue."));
    }
    let site = state.site.clone();
    state
        .with_session(|token, _| {
            let site = site.clone();
            let id = id.clone();
            let content = content.clone();
            async move { site.send_answer(&token, &id, &content).await }
        })
        .await
}

fn site_url() -> url::Url {
    // Version installée : le site officiel, ou TANIERE_SITE s'il désigne un site lancé sur l'ordinateur.
    // En développement : TANIERE_SITE, ou le site local.
    let chosen = std::env::var("TANIERE_SITE").ok();
    choose_site(OFFICIAL_SITE, chosen.as_deref(), cfg!(debug_assertions)).unwrap_or_else(|error| panic!("{error}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let python_dir = if cfg!(debug_assertions) {
                PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("python")
            } else {
                app.path().resource_dir()?.join("python")
            };
            let cache_dir = app.path().app_cache_dir()?.join("python");
            app.manage(AppState {
                site: SiteClient::new(site_url()),
                connection: Mutex::new(None),
                pending: Mutex::new(None),
                sandbox: OnceCell::new(),
                python_dir,
                cache_dir,
                runs: std::sync::Mutex::new(HashMap::new()),
                next_run: AtomicU32::new(1),
                exercises: std::sync::Mutex::new(ExerciseCache::default()),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            app_info,
            prepare_python,
            login,
            password_temporary,
            logout,
            catalogue,
            exercise,
            prefetch_sheet,
            message_thread,
            nyaoc_days,
            nyaoc_code,
            nyaoc_check,
            message_send,
            message_image,
            teacher_inbox,
            teacher_thread,
            teacher_send,
            teacher_image,
            run_start,
            run_input,
            run_stop,
            run_forget,
            check_local,
            check_server,
            answer_last,
            answer_send
        ])
        .run(tauri::generate_context!())
        .expect("démarrage de l'application");
}
