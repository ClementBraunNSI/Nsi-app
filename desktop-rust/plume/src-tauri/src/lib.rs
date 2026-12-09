//! Plume : écrire en Markdown, le texte à gauche, le rendu à droite.
//!
//! L'interface (plume/ui) n'a accès ni aux fichiers ni au réseau : elle passe par ces commandes, qui ouvrent les
//! boîtes de dialogue du système et ne lisent ou n'écrivent que le fichier choisi. L'aperçu peut afficher les images
//! du dossier du document ouvert (protocole « asset », autorisé dossier par dossier), et aucun autre fichier.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use serde::Serialize;
use tauri::{AppHandle, Manager, State, WindowEvent};
#[cfg(target_os = "macos")]
use tauri::{Emitter, RunEvent};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_opener::OpenerExt;

/// Taille maximale d'un document ouvert : largement assez pour du texte.
const TAILLE_MAX: u64 = 5 * 1024 * 1024;
const EXTENSIONS: [&str; 3] = ["md", "markdown", "txt"];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Document {
    path: String,
    name: String,
    folder: String,
    content: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Enregistrement {
    path: String,
    name: String,
    folder: String,
}

#[derive(Default)]
struct Etat {
    /// Modifications pas encore enregistrées : la fermeture demande alors une confirmation.
    modifie: Mutex<bool>,
    /// Fichier reçu au lancement (« Ouvrir avec Plume », double clic sur un .md).
    fichier_initial: Mutex<Option<PathBuf>>,
}

fn nom(path: &Path) -> String {
    path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| "document.md".into())
}

fn dossier(path: &Path) -> String {
    path.parent().map(|d| d.to_string_lossy().into_owned()).unwrap_or_default()
}

/// Le dossier du document devient lisible par l'aperçu, pour ses images (chemins relatifs).
fn autoriser_dossier(app: &AppHandle, path: &Path) {
    if let Some(folder) = path.parent() {
        let _ = app.asset_protocol_scope().allow_directory(folder, true);
    }
}

fn lire_document(app: &AppHandle, path: &Path) -> Result<Document, String> {
    let extension = path.extension().and_then(|e| e.to_str()).map(str::to_ascii_lowercase).unwrap_or_default();
    if !EXTENSIONS.contains(&extension.as_str()) {
        return Err("Plume ouvre les fichiers .md, .markdown et .txt.".into());
    }
    let infos = std::fs::metadata(path).map_err(|_| "Fichier introuvable.".to_string())?;
    if infos.len() > TAILLE_MAX {
        return Err("Fichier trop volumineux (plus de 5 Mo).".into());
    }
    let octets = std::fs::read(path).map_err(|erreur| format!("Lecture impossible : {erreur}"))?;
    let texte = String::from_utf8_lossy(&octets);
    let content = texte.trim_start_matches('\u{feff}').replace("\r\n", "\n");
    autoriser_dossier(app, path);
    Ok(Document { path: path.to_string_lossy().into_owned(), name: nom(path), folder: dossier(path), content })
}

#[tauri::command]
async fn open_document(app: AppHandle) -> Result<Option<Document>, String> {
    let choix = app
        .dialog()
        .file()
        .set_title("Ouvrir un document")
        .add_filter("Markdown", &EXTENSIONS)
        .blocking_pick_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    lire_document(&app, &path).map(Some)
}

/// Fichier glissé sur la fenêtre.
#[tauri::command]
async fn open_path(app: AppHandle, path: String) -> Result<Document, String> {
    lire_document(&app, Path::new(&path))
}

#[tauri::command]
fn initial_document(app: AppHandle, state: State<'_, Etat>) -> Option<Document> {
    let path = state.fichier_initial.lock().expect("état").take()?;
    lire_document(&app, &path).ok()
}

#[tauri::command]
async fn save_document(
    app: AppHandle,
    state: State<'_, Etat>,
    path: Option<String>,
    suggested: String,
    content: String,
) -> Result<Option<Enregistrement>, String> {
    let cible = match path {
        Some(path) => PathBuf::from(path),
        None => {
            let choix = app
                .dialog()
                .file()
                .set_title("Enregistrer le document")
                .set_file_name(&suggested)
                .add_filter("Markdown", &["md"])
                .blocking_save_file();
            let Some(fichier) = choix else { return Ok(None) };
            let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
            if path.extension().is_none() { path.with_extension("md") } else { path }
        }
    };
    std::fs::write(&cible, content.as_bytes()).map_err(|erreur| format!("Enregistrement impossible : {erreur}"))?;
    autoriser_dossier(&app, &cible);
    *state.modifie.lock().expect("état") = false;
    Ok(Some(Enregistrement { path: cible.to_string_lossy().into_owned(), name: nom(&cible), folder: dossier(&cible) }))
}

/// Page HTML autonome (styles compris), à ouvrir dans un navigateur ou à rendre.
#[tauri::command]
async fn export_html(app: AppHandle, suggested: String, html: String) -> Result<Option<String>, String> {
    let choix = app
        .dialog()
        .file()
        .set_title("Exporter en page web")
        .set_file_name(&suggested)
        .add_filter("Page web", &["html"])
        .blocking_save_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    let path = if path.extension().is_none() { path.with_extension("html") } else { path };
    std::fs::write(&path, html.as_bytes()).map_err(|erreur| format!("Export impossible : {erreur}"))?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

/// Page à imprimer (formules et schémas dessinés) : écrite dans le dossier temporaire de l'ordinateur, puis ouverte
/// dans le navigateur, dont la boîte d'impression propose aussi l'enregistrement en PDF, sur tous les systèmes.
#[tauri::command]
async fn print_html(app: AppHandle, name: String, html: String) -> Result<(), String> {
    let dossier = std::env::temp_dir().join("plume-impression");
    std::fs::create_dir_all(&dossier).map_err(|erreur| format!("Impression impossible : {erreur}"))?;
    // Nom de fichier simple, sans séparateur de dossier : la page reste dans le dossier d'impression.
    let nom: String = name.chars().map(|c| if c.is_alphanumeric() || "-_. ".contains(c) { c } else { '_' }).collect();
    let nom = if nom.to_lowercase().ends_with(".html") { nom } else { format!("{nom}.html") };
    let chemin = dossier.join(nom);
    std::fs::write(&chemin, html.as_bytes()).map_err(|erreur| format!("Impression impossible : {erreur}"))?;
    app.opener()
        .open_path(chemin.to_string_lossy(), None::<&str>)
        .map_err(|erreur| format!("Navigateur introuvable : {erreur}"))
}

/// Question oui / non, dans une boîte de dialogue du système. `window.confirm` ne convient pas : le module de
/// dialogue de Tauri le remplace par une version asynchrone, dont la réponse arrive trop tard.
#[tauri::command]
async fn confirm(app: AppHandle, message: String, ok: String) -> bool {
    app.dialog()
        .message(message)
        .title("Plume")
        .kind(MessageDialogKind::Warning)
        .buttons(MessageDialogButtons::OkCancelCustom(ok, "Annuler".into()))
        .blocking_show()
}

/// Titre de la fenêtre et présence de modifications non enregistrées.
#[tauri::command]
fn set_document_state(window: tauri::Window, state: State<'_, Etat>, title: String, modified: bool) {
    *state.modifie.lock().expect("état") = modified;
    let _ = window.set_title(&title);
}

/// Liens de l'aperçu : ouverts dans le navigateur de l'ordinateur, jamais dans la fenêtre de Plume.
#[tauri::command]
fn open_link(app: AppHandle, url: String) -> Result<(), String> {
    let autorise = ["https://", "http://", "mailto:"].iter().any(|debut| url.starts_with(debut));
    if !autorise {
        return Err("Lien non pris en charge.".into());
    }
    app.opener().open_url(url, None::<&str>).map_err(|erreur| erreur.to_string())
}

fn confirmer_fermeture(window: &tauri::Window) {
    let fenetre = window.clone();
    window
        .app_handle()
        .dialog()
        .message("Les dernières modifications ne sont pas enregistrées.")
        .title("Fermer Plume")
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

/// Linux : réglages de WebKitGTK selon l'ordinateur, avant l'ouverture de la fenêtre. Un réglage déjà présent dans
/// l'environnement est respecté.
#[cfg(unix)]
fn regler_webkit() {
    if !cfg!(target_os = "linux") {
        return;
    }
    let libre = |variable: &str| std::env::var_os(variable).is_none();
    // Pilote NVIDIA propriétaire : le rendu DMA-BUF y laisse souvent la fenêtre vide.
    if libre("WEBKIT_DISABLE_DMABUF_RENDERER") && Path::new("/proc/driver/nvidia/version").exists() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }
    // WebKitGTK dessine avec OpenGL ES, que certains bureaux légers (Xfce, LXDE) n'installent pas. Le premier appel
    // à OpenGL ES arrête alors tout le programme (libepoxy ne trouve pas libGLESv2.so.2). Sans cette bibliothèque,
    // tout se dessine sans accélération graphique : pas de composition, pas de rendu DMA-BUF (dont le test, au
    // lancement, ouvre un contexte OpenGL ES dans la fenêtre même), et pages dessinées par le processeur (Skia).
    if !bibliotheque_presente(c"libGLESv2.so.2") {
        for variable in ["WEBKIT_DISABLE_COMPOSITING_MODE", "WEBKIT_DISABLE_DMABUF_RENDERER", "WEBKIT_SKIA_ENABLE_CPU_RENDERING"] {
            if libre(variable) {
                std::env::set_var(variable, "1");
            }
        }
    }
}

/// Presse-papiers du système, pour « Couper », « Copier » et « Coller » de l'éditeur : la page de l'application n'y a
/// pas accès d'elle-même (le menu « Coller » de l'éditeur restait sans effet).
#[tauri::command]
fn clipboard_read(app: AppHandle) -> Result<String, String> {
    app.clipboard().read_text().map_err(|_| "Le presse-papiers ne contient pas de texte.".to_string())
}

#[tauri::command]
fn clipboard_write(app: AppHandle, text: String) -> Result<(), String> {
    app.clipboard().write_text(text).map_err(|erreur| format!("Copie impossible : {erreur}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(unix)]
    regler_webkit();

    let etat = Etat::default();
    // Windows et Linux : fichier passé en argument par « Ouvrir avec ».
    *etat.fichier_initial.lock().expect("état") =
        std::env::args_os().skip(1).map(PathBuf::from).find(|path| path.is_file());

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(etat)
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if *window.state::<Etat>().modifie.lock().expect("état") {
                    api.prevent_close();
                    confirmer_fermeture(window);
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            open_document,
            open_path,
            initial_document,
            save_document,
            export_html,
            print_html,
            confirm,
            set_document_state,
            open_link,
            clipboard_read,
            clipboard_write,
        ])
        .build(tauri::generate_context!())
        .expect("démarrage de Plume")
        .run(|app, event| {
            // macOS : un document ouvert depuis le Finder arrive par cet événement.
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
