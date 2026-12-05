//! Pupille : la photographie numérique pour la classe.
//!
//! L'interface (pupille/ui) décode les images, montre leurs pixels, applique les filtres intégrés, lit et réécrit
//! les métadonnées EXIF. Le cœur Rust fait ce qu'elle n'a pas le droit de faire : boîtes de dialogue du système,
//! lecture et écriture des fichiers choisis par l'élève, bibliothèque de filtres Python (dossier de l'application),
//! et exécution de ces filtres dans le Python de La tanière du code (CPython WebAssembly, sans accès aux fichiers
//! ni au réseau, temps et mémoire limités).

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use nsi_core::sandbox::{PythonSandbox, SandboxPaths, ScriptOutcome};
use serde::Serialize;
use serde_json::Value;
use tauri::ipc::{InvokeBody, Request, Response};
use tauri::{AppHandle, Manager, State, WindowEvent};
#[cfg(target_os = "macos")]
use tauri::{Emitter, RunEvent};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_opener::OpenerExt;
use tokio::sync::OnceCell;

/// Programme Python qui applique un filtre de l'élève à une image (voir ses commentaires).
const HARNAIS: &str = include_str!("../python-pupille/harnais.py");

/// Taille maximale d'une image ouverte.
const IMAGE_MAX: u64 = 200 * 1024 * 1024;
/// Taille maximale d'un filtre Python.
const FILTRE_MAX: u64 = 512 * 1024;
/// Temps de calcul accordé à un filtre Python : de quoi parcourir quelques millions de pixels.
const TEMPS_FILTRE: Duration = Duration::from_secs(120);
const TEMPS_DESCRIPTION: Duration = Duration::from_secs(10);
/// Formats d'image ouverts par Pupille (décodés par la fenêtre).
const EXTENSIONS: [&str; 8] = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "heic", "avif"];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Fichier {
    path: String,
    name: String,
    size: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Filtre {
    fichier: String,
    code: String,
}

struct Etat {
    modifie: Mutex<bool>,
    fichier_initial: Mutex<Option<PathBuf>>,
    python_dir: PathBuf,
    cache_dir: PathBuf,
    filtres_dir: PathBuf,
    python: OnceCell<Result<Arc<PythonSandbox>, String>>,
    /// Arrêt du filtre Python en cours (bouton « Arrêter »).
    arret: Mutex<Arc<AtomicBool>>,
}

impl Etat {
    async fn python(&self) -> Result<Arc<PythonSandbox>, String> {
        let python_dir = self.python_dir.clone();
        let cache_dir = self.cache_dir.clone();
        self.python
            .get_or_init(|| async move {
                tokio::task::spawn_blocking(move || {
                    PythonSandbox::load(&SandboxPaths::from_dir(&python_dir), Some(&cache_dir)).map(Arc::new).map_err(|e| e.to_string())
                })
                .await
                .unwrap_or_else(|e| Err(e.to_string()))
            })
            .await
            .clone()
            .map_err(|message| format!("Python n'a pas pu démarrer : {message}"))
    }
}

fn nom(path: &Path) -> String {
    path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| "image".into())
}

fn extension(path: &Path) -> String {
    path.extension().and_then(|e| e.to_str()).map(str::to_ascii_lowercase).unwrap_or_default()
}

fn decrire(path: &Path) -> Result<Fichier, String> {
    if !EXTENSIONS.contains(&extension(path).as_str()) {
        return Err(format!("{} n'est pas une image que Pupille sait ouvrir (JPEG, PNG, WebP, GIF, BMP).", nom(path)));
    }
    let infos = std::fs::metadata(path).map_err(|_| format!("Fichier introuvable : {}.", nom(path)))?;
    if infos.len() > IMAGE_MAX {
        return Err(format!("{} est trop volumineuse (plus de 200 Mo).", nom(path)));
    }
    Ok(Fichier { path: path.to_string_lossy().into_owned(), name: nom(path), size: infos.len() })
}

// --- Images ----------------------------------------------------------------------------------------------------------

#[tauri::command]
async fn pick_image(app: AppHandle) -> Result<Option<Fichier>, String> {
    let choix = app
        .dialog()
        .file()
        .set_title("Ouvrir une image")
        .add_filter("Image", &EXTENSIONS)
        .blocking_pick_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    decrire(&path).map(Some)
}

/// Image glissée sur la fenêtre, ou ouverte avec Pupille : vérifie que c'est une image.
#[tauri::command]
fn describe_path(path: String) -> Result<Fichier, String> {
    decrire(Path::new(&path))
}

#[tauri::command]
fn initial_image(state: State<'_, Etat>) -> Option<Fichier> {
    let path = state.fichier_initial.lock().expect("état").take()?;
    decrire(&path).ok()
}

/// Contenu d'une image choisie par l'élève, tel quel (octets bruts, sans passer par du texte).
#[tauri::command]
async fn read_image(path: String) -> Result<Response, String> {
    let path = PathBuf::from(path);
    decrire(&path)?;
    let octets = tokio::fs::read(&path).await.map_err(|erreur| format!("Lecture impossible : {erreur}"))?;
    Ok(Response::new(octets))
}

/// Enregistre une image : le corps de la demande est `[taille du JSON sur 4 octets][JSON][octets du fichier]`,
/// le JSON donne le nom proposé et le format. Sans réponse de l'élève dans la boîte de dialogue : `None`.
#[tauri::command]
async fn save_image(app: AppHandle, state: State<'_, Etat>, request: Request<'_>) -> Result<Option<Fichier>, String> {
    let (demande, octets) = decouper(&request)?;
    let suggere = demande.get("nom").and_then(Value::as_str).unwrap_or("image.jpg").to_string();
    let format = demande.get("format").and_then(Value::as_str).unwrap_or("jpg");
    let (libelle, extensions): (&str, &[&str]) = if format == "png" { ("Image PNG", &["png"]) } else { ("Image JPEG", &["jpg", "jpeg"]) };
    let choix = app.dialog().file().set_title("Enregistrer l'image").set_file_name(&suggere).add_filter(libelle, extensions).blocking_save_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    let path = if extensions.contains(&extension(&path).as_str()) { path } else { path.with_extension(extensions[0]) };
    std::fs::write(&path, octets).map_err(|erreur| format!("Enregistrement impossible : {erreur}"))?;
    *state.modifie.lock().expect("état") = false;
    Ok(Some(Fichier { path: path.to_string_lossy().into_owned(), name: nom(&path), size: octets.len() as u64 }))
}

fn decouper<'a>(request: &'a Request<'_>) -> Result<(Value, &'a [u8]), String> {
    let InvokeBody::Raw(corps) = request.body() else { return Err("Demande illisible.".into()) };
    if corps.len() < 4 {
        return Err("Demande illisible.".into());
    }
    let taille = u32::from_le_bytes([corps[0], corps[1], corps[2], corps[3]]) as usize;
    let fin = 4usize.checked_add(taille).filter(|fin| *fin <= corps.len()).ok_or("Demande illisible.")?;
    let demande: Value = serde_json::from_slice(&corps[4..fin]).map_err(|_| "Demande illisible.".to_string())?;
    Ok((demande, &corps[fin..]))
}

// --- Bibliothèque de filtres Python ----------------------------------------------------------------------------------

/// Nom de fichier sûr pour un filtre : lettres, chiffres, espaces, tirets ; toujours en .py.
fn nom_filtre(brut: &str) -> Result<String, String> {
    let base = brut.trim().trim_end_matches(".py").trim();
    let propre: String = base.chars().filter(|c| c.is_alphanumeric() || matches!(c, ' ' | '-' | '_')).collect();
    let propre = propre.trim().to_string();
    if propre.is_empty() || propre.len() > 80 {
        return Err("Nom de filtre incorrect : des lettres, des chiffres, des espaces ou des tirets.".into());
    }
    Ok(format!("{propre}.py"))
}

fn lire_filtre(path: &Path) -> Result<String, String> {
    let infos = std::fs::metadata(path).map_err(|_| format!("Filtre introuvable : {}.", nom(path)))?;
    if infos.len() > FILTRE_MAX {
        return Err(format!("{} est trop long pour un filtre (plus de 512 Ko).", nom(path)));
    }
    let octets = std::fs::read(path).map_err(|erreur| format!("Lecture impossible : {erreur}"))?;
    Ok(String::from_utf8_lossy(&octets).trim_start_matches('\u{feff}').replace("\r\n", "\n"))
}

#[tauri::command]
fn list_filters(state: State<'_, Etat>) -> Result<Vec<Filtre>, String> {
    let Ok(entrees) = std::fs::read_dir(&state.filtres_dir) else { return Ok(Vec::new()) };
    let mut filtres: Vec<Filtre> = entrees
        .flatten()
        .map(|entree| entree.path())
        .filter(|path| extension(path) == "py")
        .filter_map(|path| lire_filtre(&path).ok().map(|code| Filtre { fichier: nom(&path), code }))
        .collect();
    filtres.sort_by_key(|f| f.fichier.to_lowercase());
    Ok(filtres)
}

#[tauri::command]
fn save_filter(state: State<'_, Etat>, fichier: String, code: String, ancien: Option<String>) -> Result<String, String> {
    let fichier = nom_filtre(&fichier)?;
    std::fs::create_dir_all(&state.filtres_dir).map_err(|erreur| erreur.to_string())?;
    std::fs::write(state.filtres_dir.join(&fichier), code.as_bytes()).map_err(|erreur| format!("Enregistrement impossible : {erreur}"))?;
    // Filtre renommé : l'ancien fichier disparaît.
    if let Some(ancien) = ancien.and_then(|a| nom_filtre(&a).ok()).filter(|a| *a != fichier) {
        let _ = std::fs::remove_file(state.filtres_dir.join(ancien));
    }
    Ok(fichier)
}

#[tauri::command]
fn delete_filter(state: State<'_, Etat>, fichier: String) -> Result<(), String> {
    let fichier = nom_filtre(&fichier)?;
    std::fs::remove_file(state.filtres_dir.join(fichier)).map_err(|erreur| format!("Suppression impossible : {erreur}"))
}

/// Filtres choisis sur l'ordinateur (.py), copiés dans la bibliothèque de Pupille sans en écraser un autre.
#[tauri::command]
async fn import_filters(app: AppHandle, state: State<'_, Etat>) -> Result<Vec<String>, String> {
    let choix = app.dialog().file().set_title("Importer des filtres Python").add_filter("Filtre Python", &["py"]).blocking_pick_files();
    let Some(fichiers) = choix else { return Ok(Vec::new()) };
    std::fs::create_dir_all(&state.filtres_dir).map_err(|erreur| erreur.to_string())?;
    let mut importes = Vec::new();
    for fichier in fichiers {
        let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
        let code = lire_filtre(&path)?;
        let base = nom_filtre(&nom(&path)).unwrap_or_else(|_| "filtre.py".into());
        let mut cible = base.clone();
        let mut n = 2;
        while state.filtres_dir.join(&cible).exists() {
            cible = format!("{} ({n}).py", base.trim_end_matches(".py"));
            n += 1;
        }
        std::fs::write(state.filtres_dir.join(&cible), code.as_bytes()).map_err(|erreur| format!("Import impossible : {erreur}"))?;
        importes.push(cible);
    }
    Ok(importes)
}

#[tauri::command]
async fn export_filter(app: AppHandle, fichier: String, code: String) -> Result<Option<String>, String> {
    let suggere = nom_filtre(&fichier).unwrap_or_else(|_| "filtre.py".into());
    let choix = app.dialog().file().set_title("Exporter le filtre").set_file_name(&suggere).add_filter("Filtre Python", &["py"]).blocking_save_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    let path = if extension(&path) == "py" { path } else { path.with_extension("py") };
    std::fs::write(&path, code.as_bytes()).map_err(|erreur| format!("Export impossible : {erreur}"))?;
    Ok(Some(nom(&path)))
}

// --- Exécution des filtres Python -------------------------------------------------------------------------------------

fn fin_python(issue: ScriptOutcome) -> Result<Vec<u8>, String> {
    match issue {
        ScriptOutcome::Finished { stdout, stderr } => {
            if stdout.contains(&b'\n') {
                Ok(stdout)
            } else {
                Err(format!("Python s'est arrêté avant la fin du filtre.\n{}", stderr.trim()).trim().to_string())
            }
        }
        ScriptOutcome::TooLong => Err("Le filtre a mis trop de temps (plus de deux minutes) : une boucle ne finit peut-être jamais, ou l'image est très grande.".into()),
        ScriptOutcome::Overflow => Err("Le filtre a produit une image trop grande.".into()),
        ScriptOutcome::Stopped => Err("Filtre arrêté.".into()),
        ScriptOutcome::Crashed(detail) => Err(format!("Python s'est arrêté avant la fin du filtre (mémoire ?).\n{detail}").trim().to_string()),
    }
}

/// Nom, description et paramètres d'un filtre (ou son erreur), sans image.
#[tauri::command]
async fn python_describe(state: State<'_, Etat>, code: String) -> Result<Value, String> {
    let python = state.python().await?;
    let demande = serde_json::json!({ "mode": "decrire", "code": code }).to_string();
    let entree = format!("{demande}\n").into_bytes();
    let sortie = fin_python(python.script(HARNAIS, entree, TEMPS_DESCRIPTION, 1 << 20, Arc::new(AtomicBool::new(false))).await)?;
    let ligne = sortie.split(|o| *o == b'\n').next().unwrap_or_default();
    serde_json::from_slice(ligne).map_err(|_| "Réponse de Python illisible.".to_string())
}

/// Applique un filtre : la demande est `[taille du JSON][JSON (code, paramètres, largeur, hauteur)][pixels RGBA]`,
/// la réponse est la ligne JSON du programme Python suivie des pixels du résultat.
#[tauri::command]
async fn python_apply(state: State<'_, Etat>, request: Request<'_>) -> Result<Response, String> {
    let (mut demande, pixels) = decouper(&request)?;
    let largeur = demande.get("largeur").and_then(Value::as_u64).unwrap_or(0);
    let hauteur = demande.get("hauteur").and_then(Value::as_u64).unwrap_or(0);
    if largeur == 0 || hauteur == 0 || largeur * hauteur * 4 != pixels.len() as u64 {
        return Err("Image illisible.".into());
    }
    demande["mode"] = Value::from("appliquer");
    let mut entree = format!("{demande}\n").into_bytes();
    entree.extend_from_slice(pixels);
    let python = state.python().await?;
    let arret = Arc::new(AtomicBool::new(false));
    *state.arret.lock().expect("état") = arret.clone();
    // Le résultat peut être plus grand que l'image (filtre qui agrandit) : jusqu'à 16 fois, et au plus 400 Mo.
    let maximum = (pixels.len() * 16).clamp(1 << 20, 400 << 20) + (1 << 20);
    let sortie = fin_python(python.script(HARNAIS, entree, TEMPS_FILTRE, maximum, arret).await)?;
    Ok(Response::new(sortie))
}

#[tauri::command]
fn python_stop(state: State<'_, Etat>) {
    state.arret.lock().expect("état").store(true, Ordering::Relaxed);
}

/// Démarre Python en arrière-plan (compilation de l'interpréteur, quelques secondes la première fois).
#[tauri::command]
async fn prepare_python(state: State<'_, Etat>) -> Result<(), String> {
    state.python().await.map(|_| ())
}

// --- Fenêtre ---------------------------------------------------------------------------------------------------------

#[tauri::command]
async fn confirm(app: AppHandle, message: String, ok: String) -> bool {
    app.dialog()
        .message(message)
        .title("Pupille")
        .kind(MessageDialogKind::Warning)
        .buttons(MessageDialogButtons::OkCancelCustom(ok, "Annuler".into()))
        .blocking_show()
}

#[tauri::command]
fn set_document_state(window: tauri::Window, state: State<'_, Etat>, title: String, modified: bool) {
    *state.modifie.lock().expect("état") = modified;
    let _ = window.set_title(&title);
}

#[tauri::command]
fn open_link(app: AppHandle, url: String) -> Result<(), String> {
    if !url.starts_with("https://") {
        return Err("Lien non pris en charge.".into());
    }
    app.opener().open_url(url, None::<&str>).map_err(|erreur| erreur.to_string())
}

fn confirmer_fermeture(window: &tauri::Window) {
    let fenetre = window.clone();
    window
        .app_handle()
        .dialog()
        .message("L'image modifiée n'est pas enregistrée.")
        .title("Fermer Pupille")
        .kind(MessageDialogKind::Warning)
        .buttons(MessageDialogButtons::OkCancelCustom("Fermer sans enregistrer".into(), "Annuler".into()))
        .show(move |fermer| {
            if fermer {
                *fenetre.state::<Etat>().modifie.lock().expect("état") = false;
                let _ = fenetre.destroy();
            }
        });
}

/// Bibliothèque que l'ordinateur sait charger (chemins habituels du système).
#[cfg(unix)]
fn bibliotheque_presente(nom: &std::ffi::CStr) -> bool {
    // SAFETY : la bibliothèque est seulement chargée puis libérée, aucune de ses fonctions n'est appelée.
    unsafe {
        let poignee = libc::dlopen(nom.as_ptr(), libc::RTLD_LAZY | libc::RTLD_LOCAL);
        if poignee.is_null() {
            return false;
        }
        libc::dlclose(poignee);
    }
    true
}

/// Linux : réglages de WebKitGTK selon l'ordinateur, avant l'ouverture de la fenêtre (comme Plume, Pelage, Terrier).
#[cfg(unix)]
fn regler_webkit() {
    if !cfg!(target_os = "linux") {
        return;
    }
    let libre = |variable: &str| std::env::var_os(variable).is_none();
    if libre("WEBKIT_DISABLE_DMABUF_RENDERER") && Path::new("/proc/driver/nvidia/version").exists() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }
    if !bibliotheque_presente(c"libGLESv2.so.2") {
        for variable in ["WEBKIT_DISABLE_COMPOSITING_MODE", "WEBKIT_DISABLE_DMABUF_RENDERER", "WEBKIT_SKIA_ENABLE_CPU_RENDERING"] {
            if libre(variable) {
                std::env::set_var(variable, "1");
            }
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(unix)]
    regler_webkit();

    // Windows et Linux : image passée en argument par « Ouvrir avec ».
    let fichier_initial = std::env::args_os().skip(1).map(PathBuf::from).find(|path| path.is_file());

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(move |app| {
            // En développement : le Python préparé pour La tanière du code (npm run fetch-python).
            let python_dir = if cfg!(debug_assertions) {
                PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../src-tauri/python")
            } else {
                app.path().resource_dir()?.join("python")
            };
            app.manage(Etat {
                modifie: Mutex::new(false),
                fichier_initial: Mutex::new(fichier_initial),
                python_dir,
                cache_dir: app.path().app_cache_dir()?.join("python"),
                filtres_dir: app.path().app_data_dir()?.join("filtres"),
                python: OnceCell::new(),
                arret: Mutex::new(Arc::new(AtomicBool::new(false))),
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if *window.state::<Etat>().modifie.lock().expect("état") {
                    api.prevent_close();
                    confirmer_fermeture(window);
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            pick_image,
            describe_path,
            initial_image,
            read_image,
            save_image,
            list_filters,
            save_filter,
            delete_filter,
            import_filters,
            export_filter,
            python_describe,
            python_apply,
            python_stop,
            prepare_python,
            confirm,
            set_document_state,
            open_link,
        ])
        .build(tauri::generate_context!())
        .expect("démarrage de Pupille")
        .run(|app, event| {
            // macOS : une image ouverte depuis le Finder (« Ouvrir avec ») arrive par cet événement.
            #[cfg(target_os = "macos")]
            if let RunEvent::Opened { urls } = &event {
                for url in urls {
                    if let Ok(path) = url.to_file_path() {
                        *app.state::<Etat>().fichier_initial.lock().expect("état") = Some(path.clone());
                        let _ = app.emit("ouvrir-fichier", path.to_string_lossy().into_owned());
                    }
                }
            }
            let _ = (app, event);
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn noms_de_filtres_surs() {
        assert_eq!(nom_filtre("Négatif").unwrap(), "Négatif.py");
        assert_eq!(nom_filtre("flou 3x3.py").unwrap(), "flou 3x3.py");
        assert_eq!(nom_filtre("../../etc/passwd").unwrap(), "etcpasswd.py");
        assert!(nom_filtre("  ..  ").is_err());
    }

    /// Python préparé pour La tanière du code (npm run fetch-python) ; sans lui, les essais Python sont sautés.
    fn python() -> Option<PythonSandbox> {
        let racine = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
        let dossier = racine.join("src-tauri/python");
        dossier.join("python.wasm").is_file().then(|| PythonSandbox::load(&SandboxPaths::from_dir(&dossier), Some(&racine.join("target/python-cache"))).unwrap())
    }

    async fn appliquer(python: &PythonSandbox, code: &str, largeur: usize, hauteur: usize, pixels: &[u8]) -> (Value, Vec<u8>) {
        let demande = serde_json::json!({ "mode": "appliquer", "code": code, "largeur": largeur, "hauteur": hauteur, "parametres": { "seuil": 100 } });
        let mut entree = format!("{demande}\n").into_bytes();
        entree.extend_from_slice(pixels);
        let sortie = fin_python(python.script(HARNAIS, entree, TEMPS_FILTRE, 400 << 20, Arc::new(AtomicBool::new(false))).await).unwrap();
        let fin = sortie.iter().position(|o| *o == b'\n').unwrap();
        (serde_json::from_slice(&sortie[..fin]).unwrap(), sortie[fin + 1..].to_vec())
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn filtres_python_dans_le_bac_a_sable() {
        let Some(python) = python() else { return };
        let pixels: Vec<u8> = (0..16u8).collect();
        let (entete, resultat) = appliquer(&python, "def filtre(r, g, b):\n    return (255 - r, 255 - g, 255 - b)\n", 2, 2, &pixels).await;
        assert_eq!(entete["ok"], true);
        assert_eq!(&resultat[..4], &[255, 254, 253, 3]);

        let seuil = "PARAMETRES = {\"seuil\": (0, 255, 128)}\ndef filtre(r, g, b):\n    return 255 if r > seuil else 0\n";
        let (entete, resultat) = appliquer(&python, seuil, 2, 2, &[50, 0, 0, 255, 150, 0, 0, 255, 99, 0, 0, 255, 101, 0, 0, 255]).await;
        assert_eq!(entete["parametres"][0]["nom"], "seuil");
        assert_eq!(resultat.iter().step_by(4).copied().collect::<Vec<_>>(), vec![0, 255, 0, 255]);

        let pil = "from PIL import Image\ndef filtre_image(image):\n    w, h = image.size\n    print('taille', w, h)\n    return image.resize((w * 2, h))\n";
        let (entete, resultat) = appliquer(&python, pil, 2, 2, &pixels).await;
        assert_eq!((entete["largeur"].as_u64(), entete["hauteur"].as_u64()), (Some(4), Some(2)));
        assert_eq!(entete["affichage"], "taille 2 2\n");
        assert_eq!(resultat.len(), 4 * 2 * 4);

        let (entete, _) = appliquer(&python, "def filtre(r, g, b):\n    return r // 0\n", 2, 2, &pixels).await;
        assert_eq!(entete["erreur"]["type"], "ZeroDivisionError");
        assert_eq!(entete["erreur"]["ligne"], 2);

        // Le filtre n'a accès à aucun fichier de l'ordinateur.
        let (entete, _) = appliquer(&python, "open('/etc/passwd')\ndef filtre(r, g, b):\n    return r\n", 2, 2, &pixels).await;
        assert_eq!(entete["ok"], false);
    }

    /// Ordre de grandeur pour une photo réduite : un million de pixels, gris moyen, couleurs toutes différentes.
    #[tokio::test(flavor = "multi_thread")]
    async fn un_million_de_pixels() {
        let Some(python) = python() else { return };
        let pixels: Vec<u8> = (0..1_000_000u32 * 4).map(|i| (i.wrapping_mul(2_654_435_761) >> 13) as u8).collect();
        let debut = std::time::Instant::now();
        let (entete, resultat) = appliquer(&python, "def filtre(r, g, b):\n    m = (r + g + b) // 3\n    return (m, m, m)\n", 1000, 1000, &pixels).await;
        eprintln!("1 Mpx : {:?}", debut.elapsed());
        assert_eq!(entete["ok"], true);
        assert_eq!(resultat.len(), pixels.len());
    }
}
