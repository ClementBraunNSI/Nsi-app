//! Pelage : écrire une page web en HTML et CSS, le code à gauche, la page à droite.
//!
//! Une page, c'est un fichier HTML et les feuilles de style qu'il relie (`<link rel="stylesheet" href="style.css">`),
//! rangées dans son dossier. L'interface (pelage/ui) n'a accès ni aux fichiers ni au réseau : elle passe par ces
//! commandes, qui ouvrent les boîtes de dialogue du système et ne lisent ou n'écrivent que la page choisie et les
//! fichiers de son dossier (feuilles de style, autres pages du site). L'aperçu peut afficher les images de ce
//! dossier (protocole « asset », autorisé dossier par dossier), et aucun autre fichier. Les liens vers Internet
//! s'ouvrent dans le navigateur de l'ordinateur.

use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, State, WindowEvent};
#[cfg(target_os = "macos")]
use tauri::{Emitter, RunEvent};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_opener::OpenerExt;

/// Taille maximale d'un fichier ouvert : largement assez pour du code écrit à la main.
const TAILLE_MAX: u64 = 5 * 1024 * 1024;
const PAGES: [&str; 2] = ["html", "htm"];
const FEUILLES: [&str; 1] = ["css"];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Page {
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

/// Feuille de style à enregistrer : chemin relatif au dossier de la page, tel qu'écrit dans `href`.
#[derive(Deserialize)]
struct Feuille {
    rel: String,
    content: String,
}

#[derive(Default)]
struct Etat {
    /// Modifications pas encore enregistrées : la fermeture demande alors une confirmation.
    modifie: Mutex<bool>,
    /// Fichier reçu au lancement (« Ouvrir avec Pelage »).
    fichier_initial: Mutex<Option<PathBuf>>,
    /// Page ouverte : son dossier est le seul où lire les feuilles de style et les autres pages.
    page: Mutex<Option<PathBuf>>,
}

fn nom(path: &Path) -> String {
    path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| "index.html".into())
}

fn dossier(path: &Path) -> String {
    path.parent().map(|d| d.to_string_lossy().into_owned()).unwrap_or_default()
}

fn extension(path: &Path) -> String {
    path.extension().and_then(|e| e.to_str()).map(str::to_ascii_lowercase).unwrap_or_default()
}

/// Chemin relatif écrit dans la page (`style.css`, `css/style.css`) : il doit rester dans le dossier de la page.
fn chemin_relatif(rel: &str, extensions: &[&str]) -> Result<PathBuf, String> {
    let refuse = || format!("« {rel} » : seuls les fichiers du dossier de la page (ou de ses sous-dossiers) sont pris en charge.");
    if rel.is_empty() || rel.contains(':') || rel.starts_with(['/', '\\']) {
        return Err(refuse());
    }
    let mut chemin = PathBuf::new();
    for morceau in rel.split(['/', '\\']) {
        match Path::new(morceau).components().next() {
            None => {}
            Some(Component::CurDir) => {}
            Some(Component::Normal(partie)) if Path::new(morceau).components().count() == 1 => chemin.push(partie),
            _ => return Err(refuse()),
        }
    }
    if !extensions.contains(&extension(&chemin).as_str()) {
        return Err(format!("« {rel} » : extension non prise en charge ({}).", extensions.join(", ")));
    }
    Ok(chemin)
}

/// Le dossier de la page devient lisible par l'aperçu, pour ses images (chemins relatifs).
fn autoriser_dossier(app: &AppHandle, path: &Path) {
    if let Some(folder) = path.parent() {
        let _ = app.asset_protocol_scope().allow_directory(folder, true);
    }
}

fn lire_texte(path: &Path) -> Result<String, String> {
    let infos = std::fs::metadata(path).map_err(|_| format!("Fichier introuvable : {}.", nom(path)))?;
    if infos.len() > TAILLE_MAX {
        return Err(format!("{} est trop volumineux (plus de 5 Mo).", nom(path)));
    }
    let octets = std::fs::read(path).map_err(|erreur| format!("Lecture impossible : {erreur}"))?;
    Ok(String::from_utf8_lossy(&octets).trim_start_matches('\u{feff}').replace("\r\n", "\n"))
}

fn lire_page(app: &AppHandle, state: &Etat, path: &Path) -> Result<Page, String> {
    if !PAGES.contains(&extension(path).as_str()) {
        return Err("Pelage ouvre les pages web : fichiers .html et .htm.".into());
    }
    let content = lire_texte(path)?;
    autoriser_dossier(app, path);
    *state.page.lock().expect("état") = Some(path.to_path_buf());
    Ok(Page { path: path.to_string_lossy().into_owned(), name: nom(path), folder: dossier(path), content })
}

/// Fichier du dossier de la page ouverte.
fn dans_le_dossier(state: &Etat, rel: &str, extensions: &[&str]) -> Result<PathBuf, String> {
    let relatif = chemin_relatif(rel, extensions)?;
    let page = state.page.lock().expect("état").clone();
    let folder = page.as_deref().and_then(Path::parent).ok_or_else(|| "La page n'est pas encore enregistrée.".to_string())?;
    Ok(folder.join(relatif))
}

#[tauri::command]
async fn open_page(app: AppHandle, state: State<'_, Etat>) -> Result<Option<Page>, String> {
    let choix = app
        .dialog()
        .file()
        .set_title("Ouvrir une page web")
        .add_filter("Page web", &PAGES)
        .blocking_pick_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    lire_page(&app, &state, &path).map(Some)
}

/// Fichier glissé sur la fenêtre.
#[tauri::command]
async fn open_path(app: AppHandle, state: State<'_, Etat>, path: String) -> Result<Page, String> {
    lire_page(&app, &state, Path::new(&path))
}

/// Autre page du site, suivie depuis un lien de l'aperçu (`<a href="contact.html">`).
#[tauri::command]
async fn open_linked_page(app: AppHandle, state: State<'_, Etat>, rel: String) -> Result<Page, String> {
    let path = dans_le_dossier(&state, &rel, &PAGES)?;
    lire_page(&app, &state, &path)
}

#[tauri::command]
fn initial_page(app: AppHandle, state: State<'_, Etat>) -> Option<Page> {
    let path = state.fichier_initial.lock().expect("état").take()?;
    lire_page(&app, &state, &path).ok()
}

/// Brouillon repris au lancement : la page enregistrée retrouve son dossier (feuilles de style, images).
#[tauri::command]
fn resume_page(app: AppHandle, state: State<'_, Etat>, path: String) -> bool {
    let path = PathBuf::from(path);
    if !path.is_file() || !PAGES.contains(&extension(&path).as_str()) {
        return false;
    }
    autoriser_dossier(&app, &path);
    *state.page.lock().expect("état") = Some(path);
    true
}

/// Feuille de style reliée par la page ouverte ; `None` si le fichier n'existe pas (encore).
#[tauri::command]
async fn read_stylesheet(state: State<'_, Etat>, rel: String) -> Result<Option<String>, String> {
    let path = dans_le_dossier(&state, &rel, &FEUILLES)?;
    if !path.is_file() {
        return Ok(None);
    }
    lire_texte(&path).map(Some)
}

/// Enregistre la page et ses feuilles de style. Sans chemin (nouvelle page, « Enregistrer sous »), le système
/// demande où ; une feuille de style déjà présente dans le dossier choisi n'est remplacée qu'après confirmation.
#[tauri::command]
async fn save_page(
    app: AppHandle,
    state: State<'_, Etat>,
    path: Option<String>,
    suggested: String,
    html: String,
    styles: Vec<Feuille>,
) -> Result<Option<Enregistrement>, String> {
    let relatifs = styles.iter().map(|feuille| chemin_relatif(&feuille.rel, &FEUILLES)).collect::<Result<Vec<_>, _>>()?;
    let cible = match path {
        Some(path) => PathBuf::from(path),
        None => {
            let choix = app
                .dialog()
                .file()
                .set_title("Enregistrer la page")
                .set_file_name(&suggested)
                .add_filter("Page web", &["html"])
                .blocking_save_file();
            let Some(fichier) = choix else { return Ok(None) };
            let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
            let path = if path.extension().is_none() { path.with_extension("html") } else { path };
            let folder = path.parent().map(Path::to_path_buf).unwrap_or_default();
            let deja: Vec<String> = styles
                .iter()
                .zip(&relatifs)
                .filter(|(_, relatif)| folder.join(relatif).exists())
                .map(|(feuille, _)| feuille.rel.clone())
                .collect();
            if !deja.is_empty() {
                let message = if deja.len() == 1 {
                    format!("Le dossier contient déjà « {} ». Le remplacer par la feuille de style de cette page ?", deja[0])
                } else {
                    format!("Le dossier contient déjà {}. Les remplacer par les feuilles de style de cette page ?", deja.join(", "))
                };
                let remplacer = app
                    .dialog()
                    .message(message)
                    .title("Enregistrer la page")
                    .kind(MessageDialogKind::Warning)
                    .buttons(MessageDialogButtons::OkCancelCustom("Remplacer".into(), "Annuler".into()))
                    .blocking_show();
                if !remplacer {
                    return Ok(None);
                }
            }
            path
        }
    };
    let folder = cible.parent().map(Path::to_path_buf).unwrap_or_default();
    std::fs::write(&cible, html.as_bytes()).map_err(|erreur| format!("Enregistrement impossible : {erreur}"))?;
    for (feuille, relatif) in styles.iter().zip(&relatifs) {
        let chemin = folder.join(relatif);
        if let Some(parent) = chemin.parent() {
            std::fs::create_dir_all(parent).map_err(|erreur| format!("Dossier de {} impossible à créer : {erreur}", feuille.rel))?;
        }
        std::fs::write(&chemin, feuille.content.as_bytes())
            .map_err(|erreur| format!("Enregistrement de {} impossible : {erreur}", feuille.rel))?;
    }
    autoriser_dossier(&app, &cible);
    *state.page.lock().expect("état") = Some(cible.clone());
    *state.modifie.lock().expect("état") = false;
    Ok(Some(Enregistrement { path: cible.to_string_lossy().into_owned(), name: nom(&cible), folder: dossier(&cible) }))
}

/// Page en un seul fichier (feuilles de style recopiées dedans), à envoyer ou à rendre.
#[tauri::command]
async fn export_page(app: AppHandle, suggested: String, html: String) -> Result<Option<String>, String> {
    let choix = app
        .dialog()
        .file()
        .set_title("Exporter en un seul fichier")
        .set_file_name(&suggested)
        .add_filter("Page web", &["html"])
        .blocking_save_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    let path = if path.extension().is_none() { path.with_extension("html") } else { path };
    std::fs::write(&path, html.as_bytes()).map_err(|erreur| format!("Export impossible : {erreur}"))?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

/// La page enregistrée, ouverte dans le navigateur de l'ordinateur.
#[tauri::command]
fn open_in_browser(app: AppHandle, state: State<'_, Etat>) -> Result<(), String> {
    let page = state.page.lock().expect("état").clone().ok_or_else(|| "Enregistrer d'abord la page.".to_string())?;
    app.opener().open_path(page.to_string_lossy(), None::<&str>).map_err(|erreur| erreur.to_string())
}

/// Question oui / non, dans une boîte de dialogue du système. `window.confirm` ne convient pas : le module de
/// dialogue de Tauri le remplace par une version asynchrone, dont la réponse arrive trop tard.
#[tauri::command]
async fn confirm(app: AppHandle, message: String, ok: String) -> bool {
    app.dialog()
        .message(message)
        .title("Pelage")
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

/// Liens de l'aperçu vers Internet : ouverts dans le navigateur de l'ordinateur, jamais dans la fenêtre de Pelage.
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
        .title("Fermer Pelage")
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
            open_page,
            open_path,
            open_linked_page,
            initial_page,
            resume_page,
            read_stylesheet,
            save_page,
            export_page,
            open_in_browser,
            confirm,
            set_document_state,
            open_link,
        ])
        .build(tauri::generate_context!())
        .expect("démarrage de Pelage")
        .run(|app, event| {
            // macOS : une page ouverte depuis le Finder (« Ouvrir avec ») arrive par cet événement.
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
    fn chemins_relatifs() {
        assert_eq!(chemin_relatif("style.css", &FEUILLES).unwrap(), PathBuf::from("style.css"));
        assert_eq!(chemin_relatif("./css/style.css", &FEUILLES).unwrap(), PathBuf::from("css").join("style.css"));
        assert_eq!(chemin_relatif("css\\theme.CSS", &FEUILLES).unwrap(), PathBuf::from("css").join("theme.CSS"));
        assert_eq!(chemin_relatif("contact.html", &PAGES).unwrap(), PathBuf::from("contact.html"));
        for refuse in ["../style.css", "css/../../style.css", "/etc/style.css", "\\style.css", "C:/style.css", "", "style.txt", "page.html"] {
            assert!(chemin_relatif(refuse, &FEUILLES).is_err(), "{refuse} devrait être refusé");
        }
    }
}
