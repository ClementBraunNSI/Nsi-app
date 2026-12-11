<<<<<<< HEAD
//! Goupil : la suite bureautique de la tanière. Boulier (tableur) dans cette version ; Parchemin (texte) et Lanterne
//! (présentation) suivront, dans la même application et le même format de fichier (.goupil).
//!
//! L'interface (goupil/ui) n'a accès ni aux fichiers ni au réseau : elle passe par ces commandes. Elles ouvrent les
//! boîtes de dialogue du système, et ne lisent que les fichiers choisis par l'utilisateur (boîte « Ouvrir », fichier
//! glissé sur la fenêtre, double-clic sur un .goupil). Les octets circulent sans conversion (ZIP du .goupil et du
//! .xlsx). Les liens vers Internet s'ouvrent dans le navigateur de l'ordinateur.
=======
//! Goupil : la suite bureautique de la tanière, en une application. Trois modules partagent la fenêtre : Parchemin
//! (traitement de texte), Boulier (tableur) et Lanterne (présentation).
//!
//! Un document, c'est un seul fichier : `.goupil` (archive du module, voir goupil/ui/src/commun/fichier.ts), ou un
//! format d'échange (`.xlsx`, `.csv`…). L'interface (goupil/ui) n'a accès ni aux fichiers ni au réseau : elle passe par
//! ces commandes, qui ouvrent les boîtes de dialogue du système. Seuls les fichiers que la personne a choisis (boîte
//! d'ouverture ou d'enregistrement, fichier glissé, « Ouvrir avec ») peuvent être lus ou réécrits. Les liens vers
//! Internet s'ouvrent dans le navigateur de l'ordinateur.
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use serde::Serialize;
use tauri::ipc::{InvokeBody, Request, Response};
use tauri::{AppHandle, Manager, State, WindowEvent};
#[cfg(target_os = "macos")]
use tauri::{Emitter, RunEvent};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_opener::OpenerExt;

<<<<<<< HEAD
/// Taille maximale d'un fichier ouvert : un classeur d'élève pèse quelques dizaines de kilo-octets.
const TAILLE_MAX: u64 = 50 * 1024 * 1024;
/// Fichiers que Goupil sait ouvrir.
const EXTENSIONS: [&str; 4] = ["goupil", "xlsx", "csv", "txt"];

#[derive(Serialize)]
struct Fichier {
    chemin: String,
=======
/// Taille maximale d'un document : les images d'un texte ou d'une présentation comprises.
const TAILLE_MAX: u64 = 60 * 1024 * 1024;
/// Fichiers que Goupil sait ouvrir.
const OUVRABLES: [&str; 7] = ["goupil", "docx", "xlsx", "pptx", "csv", "md", "txt"];

/// Types d'enregistrement : extension, nom dans la boîte de dialogue.
const TYPES: [(&str, &str); 7] = [
    ("goupil", "Document Goupil"),
    ("docx", "Document Word"),
    ("xlsx", "Classeur Excel"),
    ("pptx", "Présentation PowerPoint"),
    ("csv", "Données CSV"),
    ("md", "Texte Markdown"),
    ("html", "Page web"),
];

#[derive(Serialize)]
struct Fichier {
    chemin: Option<String>,
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
    nom: String,
}

#[derive(Default)]
struct Etat {
    /// Modifications pas encore enregistrées : la fermeture demande alors une confirmation.
    modifie: Mutex<bool>,
<<<<<<< HEAD
    /// Fichier reçu au lancement (« Ouvrir avec Goupil », double-clic sur un .goupil).
    fichier_initial: Mutex<Option<PathBuf>>,
    /// Fichiers choisis par l'utilisateur pendant cette session : les seuls que l'interface peut lire, ou remplacer
    /// sans repasser par la boîte « Enregistrer ».
    autorises: Mutex<HashSet<PathBuf>>,
}

fn nom(path: &Path) -> String {
    path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| "document".into())
=======
    /// Fichier reçu au lancement (« Ouvrir avec Goupil »).
    fichier_initial: Mutex<Option<PathBuf>>,
    /// Fichiers choisis par la personne : les seuls que l'interface peut lire ou réécrire.
    autorises: Mutex<HashSet<PathBuf>>,
}

impl Etat {
    fn autoriser(&self, path: &Path) {
        self.autorises.lock().expect("état").insert(path.to_path_buf());
    }

    fn autorise(&self, path: &Path) -> bool {
        self.autorises.lock().expect("état").contains(path)
    }
}

fn nom(path: &Path) -> String {
    path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| "Sans titre".into())
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
}

fn extension(path: &Path) -> String {
    path.extension().and_then(|e| e.to_str()).map(str::to_ascii_lowercase).unwrap_or_default()
}

<<<<<<< HEAD
/// Fichier choisi par l'utilisateur : vérifié, puis autorisé en lecture pour l'interface.
fn autoriser(state: &Etat, path: &Path) -> Result<Fichier, String> {
    if !EXTENSIONS.contains(&extension(path).as_str()) {
        return Err(format!("{} : Goupil ouvre les fichiers .goupil, .xlsx et .csv.", nom(path)));
    }
    let infos = std::fs::metadata(path).map_err(|_| format!("Fichier introuvable : {}.", nom(path)))?;
    if !infos.is_file() {
        return Err(format!("{} n'est pas un fichier.", nom(path)));
    }
    if infos.len() > TAILLE_MAX {
        return Err(format!("{} est trop volumineux (plus de 50 Mo).", nom(path)));
    }
    state.autorises.lock().expect("état").insert(path.to_path_buf());
    Ok(Fichier { chemin: path.to_string_lossy().into_owned(), nom: nom(path) })
=======
fn fichier(path: &Path) -> Fichier {
    Fichier { chemin: Some(path.to_string_lossy().into_owned()), nom: nom(path) }
}

/// Fichier que Goupil sait ouvrir, désormais lisible par l'interface.
fn accepter(state: &Etat, path: &Path) -> Result<Fichier, String> {
    if !OUVRABLES.contains(&extension(path).as_str()) {
        return Err(format!(
            "{} : Goupil ouvre les documents .goupil, les textes .docx, .md et .txt, les classeurs .xlsx et .csv, et les présentations .pptx.",
            nom(path)
        ));
    }
    if !path.is_file() {
        return Err(format!("Fichier introuvable : {}.", nom(path)));
    }
    state.autoriser(path);
    Ok(fichier(path))
}

/// Texte d'un en-tête écrit avec `encodeURIComponent` (noms de fichiers accentués).
fn decoder_uri(texte: &str) -> String {
    let octets = texte.as_bytes();
    let mut sortie = Vec::with_capacity(octets.len());
    let mut i = 0;
    while i < octets.len() {
        if octets[i] == b'%' && i + 2 < octets.len() && octets[i + 1].is_ascii_hexdigit() && octets[i + 2].is_ascii_hexdigit() {
            let chiffres = std::str::from_utf8(&octets[i + 1..i + 3]).expect("chiffres hexadécimaux");
            sortie.push(u8::from_str_radix(chiffres, 16).expect("chiffres hexadécimaux"));
            i += 3;
            continue;
        }
        sortie.push(octets[i]);
        i += 1;
    }
    String::from_utf8_lossy(&sortie).into_owned()
}

fn entete(request: &Request<'_>, cle: &str) -> Option<String> {
    request.headers().get(cle).and_then(|valeur| valeur.to_str().ok()).map(decoder_uri)
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
}

#[tauri::command]
async fn choisir_fichier(app: AppHandle, state: State<'_, Etat>) -> Result<Option<Fichier>, String> {
    let choix = app
        .dialog()
        .file()
        .set_title("Ouvrir un document")
<<<<<<< HEAD
        .add_filter("Documents Goupil, classeurs Excel, données CSV", &["goupil", "xlsx", "csv"])
        .add_filter("Document Goupil", &["goupil"])
        .add_filter("Classeur Excel", &["xlsx"])
        .add_filter("Données CSV", &["csv", "txt"])
        .blocking_pick_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    autoriser(&state, &path).map(Some)
}

/// Fichier glissé sur la fenêtre, ou ouvert depuis le Finder pendant que Goupil tourne (macOS).
#[tauri::command]
fn ouvrir_chemin(state: State<'_, Etat>, chemin: String) -> Result<Fichier, String> {
    autoriser(&state, Path::new(&chemin))
=======
        .add_filter("Tous les documents", &OUVRABLES)
        .add_filter("Document Goupil", &["goupil"])
        .add_filter("Texte (Word, Markdown)", &["docx", "md", "txt"])
        .add_filter("Classeur (Excel, CSV)", &["xlsx", "csv"])
        .add_filter("Présentation PowerPoint", &["pptx"])
        .blocking_pick_file();
    let Some(choisi) = choix else { return Ok(None) };
    let path = choisi.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    accepter(&state, &path).map(Some)
}

/// Fichier glissé sur la fenêtre, ou ouvert depuis le Finder pendant que Goupil tourne.
#[tauri::command]
fn ouvrir_chemin(state: State<'_, Etat>, chemin: String) -> Result<Fichier, String> {
    accepter(&state, Path::new(&chemin))
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
}

#[tauri::command]
fn fichier_initial(state: State<'_, Etat>) -> Option<Fichier> {
    let path = state.fichier_initial.lock().expect("état").take()?;
<<<<<<< HEAD
    autoriser(&state, &path).ok()
}

/// Contenu brut d'un fichier choisi par l'utilisateur (ArrayBuffer côté interface).
#[tauri::command]
async fn lire_fichier(state: State<'_, Etat>, chemin: String) -> Result<Response, String> {
    let path = PathBuf::from(&chemin);
    if !state.autorises.lock().expect("état").contains(&path) {
        return Err("Ce fichier n'a pas été choisi dans Goupil : l'ouvrir avec le bouton « Ouvrir ».".into());
=======
    accepter(&state, &path).ok()
}

/// Contenu d'un fichier choisi, en octets (pas de conversion en texte : les .goupil et .xlsx sont des archives).
#[tauri::command]
async fn lire_fichier(state: State<'_, Etat>, chemin: String) -> Result<Response, String> {
    let path = PathBuf::from(&chemin);
    if !state.autorise(&path) {
        return Err("Ce fichier n'a pas été choisi : l'ouvrir avec le bouton « Ouvrir ».".into());
    }
    let infos = std::fs::metadata(&path).map_err(|_| format!("Fichier introuvable : {}.", nom(&path)))?;
    if infos.len() > TAILLE_MAX {
        return Err(format!("{} est trop volumineux (plus de 60 Mo).", nom(&path)));
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
    }
    let octets = std::fs::read(&path).map_err(|erreur| format!("Lecture impossible : {erreur}"))?;
    Ok(Response::new(octets))
}

<<<<<<< HEAD
/// Décodage de `encodeURIComponent` (en-têtes de la requête d'enregistrement : noms de fichiers accentués).
fn decoder(texte: &str) -> String {
    let octets = texte.as_bytes();
    let mut sortie = Vec::with_capacity(octets.len());
    let mut i = 0;
    let chiffre = |c: u8| (c as char).to_digit(16).map(|d| d as u8);
    while i < octets.len() {
        if octets[i] == b'%' && i + 2 < octets.len() {
            if let (Some(fort), Some(faible)) = (chiffre(octets[i + 1]), chiffre(octets[i + 2])) {
                sortie.push(fort * 16 + faible);
                i += 3;
                continue;
            }
        }
        sortie.push(octets[i]);
        i += 1;
    }
    String::from_utf8_lossy(&sortie).into_owned()
}

/// Nom de fichier simple, sans séparateur de dossier.
fn nom_simple(nom: &str, defaut: &str) -> String {
    let propre: String = nom.chars().map(|c| if c.is_control() || "/\\:*?\"<>|".contains(c) { '_' } else { c }).collect();
    let propre = propre.trim().trim_matches('.').to_string();
    if propre.is_empty() {
        defaut.into()
    } else {
        propre
    }
}

/// Enregistre les octets envoyés par l'interface. Corps de la requête : le fichier tel quel ; en-têtes : `x-nom`
/// (nom proposé), `x-type` (goupil, xlsx ou csv) et `x-chemin` (fichier déjà ouvert ou enregistré). Sans chemin
/// autorisé, le système demande où enregistrer.
#[tauri::command]
async fn enregistrer(app: AppHandle, state: State<'_, Etat>, request: Request<'_>) -> Result<Option<Fichier>, String> {
    let InvokeBody::Raw(octets) = request.body() else {
        return Err("Contenu à enregistrer manquant.".into());
    };
    let entete = |cle: &str| request.headers().get(cle).and_then(|v| v.to_str().ok()).map(decoder);
    let (extension_type, filtre) = match entete("x-type").as_deref() {
        Some("xlsx") => ("xlsx", "Classeur Excel"),
        Some("csv") => ("csv", "Données CSV"),
        _ => ("goupil", "Document Goupil"),
    };
    let propose = nom_simple(&entete("x-nom").unwrap_or_default(), &format!("sans titre.{extension_type}"));
    let connu = entete("x-chemin")
        .map(PathBuf::from)
        .filter(|path| extension(path) == extension_type && state.autorises.lock().expect("état").contains(path));
    let cible = match connu {
        Some(path) => path,
        None => {
            let mut boite = app.dialog().file().set_title("Enregistrer").set_file_name(&propose).add_filter(filtre, &[extension_type]);
            // Document repris après un redémarrage : la boîte s'ouvre dans son dossier.
            if let Some(dossier) = entete("x-chemin").map(PathBuf::from).as_deref().and_then(Path::parent).filter(|d| d.is_dir()) {
                boite = boite.set_directory(dossier);
            }
            let Some(fichier) = boite.blocking_save_file() else { return Ok(None) };
            let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
            if extension(&path) == extension_type {
                path
            } else {
                let mut nom = path.file_name().map(|n| n.to_os_string()).unwrap_or_default();
                nom.push(format!(".{extension_type}"));
=======
/// Enregistre les octets envoyés tels quels (corps de la requête). En-têtes : `x-nom` (nom proposé), `x-type`
/// (goupil, docx, xlsx, pptx, csv, md, html) et `x-chemin` (fichier déjà ouvert ou enregistré). Sans chemin, le système demande où.
#[tauri::command]
async fn enregistrer(app: AppHandle, state: State<'_, Etat>, request: Request<'_>) -> Result<Option<Fichier>, String> {
    let InvokeBody::Raw(octets) = request.body() else {
        return Err("Enregistrement impossible : contenu illisible.".into());
    };
    let type_fichier = entete(&request, "x-type").unwrap_or_else(|| "goupil".into());
    let (ext, libelle) = TYPES.iter().find(|(ext, _)| *ext == type_fichier).copied().ok_or("Type de fichier inconnu.")?;
    let cible = match entete(&request, "x-chemin") {
        Some(chemin) => {
            let path = PathBuf::from(chemin);
            if !state.autorise(&path) || extension(&path) != ext {
                return Err("Ce fichier n'a pas été choisi : utiliser « Enregistrer sous ».".into());
            }
            path
        }
        None => {
            let propose = entete(&request, "x-nom").unwrap_or_else(|| format!("Sans titre.{ext}"));
            let choix = app
                .dialog()
                .file()
                .set_title("Enregistrer")
                .set_file_name(&propose)
                .add_filter(libelle, &[ext])
                .blocking_save_file();
            let Some(choisi) = choix else { return Ok(None) };
            let path = choisi.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
            if extension(&path) == ext {
                path
            } else {
                let mut nom = path.file_name().map(|n| n.to_os_string()).unwrap_or_default();
                nom.push(format!(".{ext}"));
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
                path.with_file_name(nom)
            }
        }
    };
<<<<<<< HEAD
    std::fs::write(&cible, octets).map_err(|erreur| format!("Enregistrement impossible : {erreur}"))?;
    state.autorises.lock().expect("état").insert(cible.clone());
    Ok(Some(Fichier { chemin: cible.to_string_lossy().into_owned(), nom: nom(&cible) }))
}

/// Page à imprimer (macOS, Linux) : écrite dans le dossier temporaire de l'ordinateur, puis ouverte dans le
/// navigateur, dont la boîte d'impression propose aussi l'enregistrement en PDF. Sous Windows, l'interface imprime
/// elle-même (WebView2 a sa propre boîte d'impression).
=======
    // Fichier temporaire puis renommage : un enregistrement interrompu ne laisse pas un document à moitié écrit.
    let temporaire = cible.with_extension(format!("{ext}.enregistrement"));
    std::fs::write(&temporaire, octets).map_err(|erreur| format!("Enregistrement impossible : {erreur}"))?;
    std::fs::rename(&temporaire, &cible).map_err(|erreur| {
        let _ = std::fs::remove_file(&temporaire);
        format!("Enregistrement impossible : {erreur}")
    })?;
    state.autoriser(&cible);
    Ok(Some(fichier(&cible)))
}

/// Page à imprimer : écrite dans le dossier temporaire de l'ordinateur, puis ouverte dans le navigateur, dont la boîte
/// d'impression propose aussi l'enregistrement en PDF (macOS et Linux ; sous Windows, l'interface imprime elle-même).
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
#[tauri::command]
async fn imprimer(app: AppHandle, nom: String, html: String) -> Result<(), String> {
    let dossier = std::env::temp_dir().join("goupil-impression");
    std::fs::create_dir_all(&dossier).map_err(|erreur| format!("Impression impossible : {erreur}"))?;
<<<<<<< HEAD
=======
    // Nom de fichier simple, sans séparateur de dossier : la page reste dans le dossier d'impression.
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
    let nom: String = nom.chars().map(|c| if c.is_alphanumeric() || "-_. ".contains(c) { c } else { '_' }).collect();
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
async fn confirmer(app: AppHandle, message: String, ok: String) -> bool {
    app.dialog()
        .message(message)
        .title("Goupil")
        .kind(MessageDialogKind::Warning)
        .buttons(MessageDialogButtons::OkCancelCustom(ok, "Annuler".into()))
        .blocking_show()
}

/// Titre de la fenêtre et présence de modifications non enregistrées.
#[tauri::command]
fn etat_document(window: tauri::Window, state: State<'_, Etat>, titre: String, modifie: bool) {
    *state.modifie.lock().expect("état") = modifie;
    let _ = window.set_title(&titre);
}

/// Liens vers Internet : ouverts dans le navigateur de l'ordinateur, jamais dans la fenêtre de Goupil.
#[tauri::command]
fn ouvrir_lien(app: AppHandle, url: String) -> Result<(), String> {
<<<<<<< HEAD
    if !url.starts_with("https://") {
=======
    let autorise = ["https://", "http://", "mailto:"].iter().any(|debut| url.starts_with(debut));
    if !autorise {
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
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
        .title("Fermer Goupil")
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

<<<<<<< HEAD
/// Linux : réglages de WebKitGTK selon l'ordinateur, avant l'ouverture de la fenêtre (voir Pelage). Un réglage déjà
/// présent dans l'environnement est respecté.
=======
/// Linux : réglages de WebKitGTK selon l'ordinateur, avant l'ouverture de la fenêtre (voir Pelage, même réglage).
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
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

    let etat = Etat::default();
<<<<<<< HEAD
    // Windows et Linux : fichier passé en argument par « Ouvrir avec » ou par un double-clic sur un .goupil.
    *etat.fichier_initial.lock().expect("état") = std::env::args_os().skip(1).map(PathBuf::from).find(|path| path.is_file());
=======
    // Windows et Linux : fichier passé en argument par « Ouvrir avec ».
    *etat.fichier_initial.lock().expect("état") =
        std::env::args_os().skip(1).map(PathBuf::from).find(|path| path.is_file());
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b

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
            choisir_fichier,
            ouvrir_chemin,
            fichier_initial,
            lire_fichier,
            enregistrer,
            imprimer,
            confirmer,
            etat_document,
            ouvrir_lien,
        ])
        .build(tauri::generate_context!())
        .expect("démarrage de Goupil")
        .run(|app, event| {
<<<<<<< HEAD
            // macOS : un document ouvert depuis le Finder arrive par cet événement.
=======
            // macOS : un document ouvert depuis le Finder (« Ouvrir avec ») arrive par cet événement.
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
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
<<<<<<< HEAD
    fn decodage_des_entetes() {
        assert_eq!(decoder("Budget%20de%20la%20sortie.goupil"), "Budget de la sortie.goupil");
        assert_eq!(decoder("%C3%A9l%C3%A8ves.csv"), "élèves.csv");
        assert_eq!(decoder("C%3A%5CUsers%5Cdoc.xlsx"), "C:\\Users\\doc.xlsx");
        assert_eq!(decoder("100%"), "100%");
        assert_eq!(decoder("%zz"), "%zz");
    }

    #[test]
    fn noms_de_fichiers() {
        assert_eq!(nom_simple("notes/2nde:1.goupil", "x"), "notes_2nde_1.goupil");
        assert_eq!(nom_simple("  ", "sans titre.goupil"), "sans titre.goupil");
=======
    fn noms_decodes() {
        assert_eq!(decoder_uri("Budget%20sortie%20%C3%A0%20Lille.goupil"), "Budget sortie à Lille.goupil");
        assert_eq!(decoder_uri("100%"), "100%");
        assert_eq!(decoder_uri("%zz%41"), "%zzA");
    }

    #[test]
    fn seuls_les_fichiers_choisis() {
        let etat = Etat::default();
        let dossier = std::env::temp_dir().join(format!("goupil-test-{}", std::process::id()));
        std::fs::create_dir_all(&dossier).unwrap();
        let classeur = dossier.join("notes.xlsx");
        std::fs::write(&classeur, b"PK").unwrap();
        let image = dossier.join("photo.png");
        std::fs::write(&image, b"png").unwrap();
        assert!(!etat.autorise(&classeur));
        assert!(accepter(&etat, &classeur).is_ok());
        assert!(etat.autorise(&classeur));
        assert!(accepter(&etat, &image).is_err());
        assert!(!etat.autorise(&image));
        assert!(accepter(&etat, &dossier.join("absent.csv")).is_err());
        std::fs::remove_dir_all(&dossier).unwrap();
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
    }
}
