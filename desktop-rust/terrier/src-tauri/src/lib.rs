//! Terrier : simulateur de réseau informatique pour la classe, dans la lignée de Filius.
//!
//! Toute la simulation (machines, câbles, protocoles, logiciels) tourne dans l'interface (terrier/ui). Le cœur
//! Rust ne fait que ce qu'elle n'a pas le droit de faire : ouvrir les boîtes de dialogue du système, lire le projet
//! choisi (.terrier, ou .fls de Filius à importer), écrire les fichiers que l'élève enregistre ou exporte, ouvrir
//! un lien dans le navigateur, et relier deux Terrier par leurs modems (TCP, une trame JSON par ligne). L'interface
//! n'a accès ni aux fichiers ni au réseau.

use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use base64::Engine;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};
#[cfg(target_os = "macos")]
use tauri::RunEvent;
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_opener::OpenerExt;

/// Taille maximale d'un projet ouvert (les images des machines simulées y sont incluses).
const TAILLE_MAX: u64 = 50 * 1024 * 1024;
/// Taille maximale d'une trame reçue d'un autre Terrier.
const TRAME_MAX: usize = 4 * 1024 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Projet {
    path: Option<String>,
    name: String,
    kind: &'static str,
    text: Option<String>,
    base64: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Enregistrement {
    path: String,
    name: String,
}

#[derive(Clone, Serialize)]
struct TrameModem {
    id: String,
    frame: String,
}

#[derive(Clone, Serialize)]
struct EtatModem {
    id: String,
    state: &'static str,
    message: String,
}

/// Liaison d'un modem : la connexion vers l'autre Terrier (une fois établie) et le signal d'arrêt.
struct Liaison {
    flux: Arc<Mutex<Option<TcpStream>>>,
    arret: Arc<AtomicBool>,
}

#[derive(Default)]
struct Etat {
    /// Modifications pas encore enregistrées : la fermeture demande alors une confirmation.
    modifie: Mutex<bool>,
    /// Fichier reçu au lancement (« Ouvrir avec Terrier »).
    fichier_initial: Mutex<Option<PathBuf>>,
    modems: Mutex<HashMap<String, Liaison>>,
}

fn nom(path: &Path) -> String {
    path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| "reseau.terrier".into())
}

fn extension(path: &Path) -> String {
    path.extension().and_then(|e| e.to_str()).map(str::to_ascii_lowercase).unwrap_or_default()
}

fn lire_projet(path: &Path) -> Result<Projet, String> {
    let ext = extension(path);
    if ext != "terrier" && ext != "fls" {
        return Err("Terrier ouvre ses projets (.terrier) et importe ceux de Filius (.fls).".into());
    }
    let infos = std::fs::metadata(path).map_err(|_| format!("Fichier introuvable : {}.", nom(path)))?;
    if infos.len() > TAILLE_MAX {
        return Err(format!("{} est trop volumineux (plus de 50 Mo).", nom(path)));
    }
    let octets = std::fs::read(path).map_err(|erreur| format!("Lecture impossible : {erreur}"))?;
    if ext == "fls" {
        // Projet Filius : une archive ZIP, décodée par l'interface.
        return Ok(Projet {
            path: None,
            name: nom(path),
            kind: "fls",
            text: None,
            base64: Some(base64::engine::general_purpose::STANDARD.encode(octets)),
        });
    }
    let texte = String::from_utf8_lossy(&octets).trim_start_matches('\u{feff}').to_string();
    Ok(Projet { path: Some(path.to_string_lossy().into_owned()), name: nom(path), kind: "terrier", text: Some(texte), base64: None })
}

#[tauri::command]
async fn open_project(app: AppHandle) -> Result<Option<Projet>, String> {
    let choix = app
        .dialog()
        .file()
        .set_title("Ouvrir un projet")
        .add_filter("Projet Terrier ou Filius", &["terrier", "fls"])
        .add_filter("Projet Terrier", &["terrier"])
        .add_filter("Projet Filius", &["fls"])
        .blocking_pick_file();
    let Some(fichier) = choix else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    lire_projet(&path).map(Some)
}

/// Fichier glissé sur la fenêtre, ou ouvert depuis le Finder pendant que Terrier tourne.
#[tauri::command]
async fn open_path(path: String) -> Result<Projet, String> {
    lire_projet(Path::new(&path))
}

#[tauri::command]
fn initial_project(state: State<'_, Etat>) -> Option<Projet> {
    let path = state.fichier_initial.lock().expect("état").take()?;
    lire_projet(&path).ok()
}

/// Enregistre le projet. Sans chemin (nouveau projet, projet Filius importé, « Enregistrer sous »), le système
/// demande où.
#[tauri::command]
async fn save_project(app: AppHandle, state: State<'_, Etat>, path: Option<String>, suggested: String, contents: String) -> Result<Option<Enregistrement>, String> {
    let cible = match path.filter(|p| extension(Path::new(p)) == "terrier") {
        Some(path) => PathBuf::from(path),
        None => {
            let choix = app
                .dialog()
                .file()
                .set_title("Enregistrer le projet")
                .set_file_name(&suggested)
                .add_filter("Projet Terrier", &["terrier"])
                .blocking_save_file();
            let Some(fichier) = choix else { return Ok(None) };
            let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
            if extension(&path) == "terrier" { path } else { path.with_extension("terrier") }
        }
    };
    std::fs::write(&cible, contents.as_bytes()).map_err(|erreur| format!("Enregistrement impossible : {erreur}"))?;
    *state.modifie.lock().expect("état") = false;
    Ok(Some(Enregistrement { path: cible.to_string_lossy().into_owned(), name: nom(&cible) }))
}

/// Fichier à garder sur l'ordinateur : fichier d'une machine simulée, image du plan, rapport, échanges de données.
#[tauri::command]
async fn export_file(app: AppHandle, suggested: String, base64: String, filter: String, extensions: Vec<String>) -> Result<Option<String>, String> {
    let octets = base64::engine::general_purpose::STANDARD.decode(base64.as_bytes()).map_err(|_| "Contenu illisible.".to_string())?;
    let extensions: Vec<&str> = extensions.iter().map(String::as_str).filter(|e| !e.is_empty()).collect();
    let mut dialogue = app.dialog().file().set_title("Exporter").set_file_name(&suggested);
    if !extensions.is_empty() {
        dialogue = dialogue.add_filter(&filter, &extensions);
    }
    let Some(fichier) = dialogue.blocking_save_file() else { return Ok(None) };
    let path = fichier.into_path().map_err(|_| "Chemin du fichier illisible.".to_string())?;
    let path = match (path.extension(), extensions.first()) {
        (None, Some(ext)) => path.with_extension(ext),
        _ => path,
    };
    std::fs::write(&path, octets).map_err(|erreur| format!("Export impossible : {erreur}"))?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

/// Question oui / non, dans une boîte de dialogue du système. `window.confirm` ne convient pas : le module de
/// dialogue de Tauri le remplace par une version asynchrone, dont la réponse arrive trop tard.
#[tauri::command]
async fn confirm(app: AppHandle, message: String, ok: String) -> bool {
    app.dialog()
        .message(message)
        .title("Terrier")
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

#[tauri::command]
fn open_link(app: AppHandle, url: String) -> Result<(), String> {
    if !["https://", "http://"].iter().any(|debut| url.starts_with(debut)) {
        return Err("Lien non pris en charge.".into());
    }
    app.opener().open_url(url, None::<&str>).map_err(|erreur| erreur.to_string())
}

// --- Modems : deux Terrier reliés par TCP ---------------------------------------------------------------------------

fn signaler(app: &AppHandle, id: &str, state: &'static str, message: impl Into<String>) {
    let _ = app.emit("modem-etat", EtatModem { id: id.to_string(), state, message: message.into() });
}

/// Lit les trames de l'autre Terrier (une par ligne) et les transmet à l'interface, jusqu'à la fermeture.
fn recevoir(app: AppHandle, id: String, flux: TcpStream, arret: Arc<AtomicBool>) {
    let mut lecteur = BufReader::new(flux);
    let mut ligne = String::new();
    loop {
        ligne.clear();
        match lecteur.by_ref().take(TRAME_MAX as u64).read_line(&mut ligne) {
            Ok(0) => break,
            Ok(_) if !ligne.ends_with('\n') => break,
            Ok(_) => {
                let trame = ligne.trim_end();
                if !trame.is_empty() {
                    let _ = app.emit("modem-trame", TrameModem { id: id.clone(), frame: trame.to_string() });
                }
            }
            Err(_) => break,
        }
        if arret.load(Ordering::Relaxed) {
            return;
        }
    }
    if !arret.load(Ordering::Relaxed) {
        signaler(&app, &id, "deconnecte", "L'autre modem s'est déconnecté.");
    }
}

fn fermer_liaison(etat: &Etat, id: &str) {
    if let Some(liaison) = etat.modems.lock().expect("état").remove(id) {
        liaison.arret.store(true, Ordering::Relaxed);
        if let Some(flux) = liaison.flux.lock().expect("flux").take() {
            let _ = flux.shutdown(Shutdown::Both);
        }
    }
}

/// Modem « serveur » : attend la connexion d'un autre Terrier sur ce port (une seule à la fois).
#[tauri::command]
fn modem_listen(app: AppHandle, state: State<'_, Etat>, id: String, port: u16) -> Result<(), String> {
    fermer_liaison(&state, &id);
    let ecoute = TcpListener::bind(("0.0.0.0", port)).map_err(|erreur| format!("Le port {port} n'est pas disponible : {erreur}"))?;
    ecoute.set_nonblocking(true).map_err(|erreur| erreur.to_string())?;
    let flux = Arc::new(Mutex::new(None));
    let arret = Arc::new(AtomicBool::new(false));
    state.modems.lock().expect("état").insert(id.clone(), Liaison { flux: flux.clone(), arret: arret.clone() });
    signaler(&app, &id, "attente", format!("En attente d'une connexion sur le port {port}."));
    std::thread::spawn(move || {
        while !arret.load(Ordering::Relaxed) {
            match ecoute.accept() {
                Ok((connexion, adresse)) => {
                    let _ = connexion.set_nonblocking(false);
                    let _ = connexion.set_nodelay(true);
                    let Ok(lecture) = connexion.try_clone() else { continue };
                    *flux.lock().expect("flux") = Some(connexion);
                    signaler(&app, &id, "connecte", format!("Connecté à {}.", adresse.ip()));
                    recevoir(app.clone(), id.clone(), lecture, arret.clone());
                    *flux.lock().expect("flux") = None;
                    if !arret.load(Ordering::Relaxed) {
                        signaler(&app, &id, "attente", format!("En attente d'une connexion sur le port {port}."));
                    }
                }
                Err(erreur) if erreur.kind() == std::io::ErrorKind::WouldBlock => std::thread::sleep(Duration::from_millis(150)),
                Err(_) => std::thread::sleep(Duration::from_millis(500)),
            }
        }
    });
    Ok(())
}

/// Modem « client » : se connecte au modem d'un autre Terrier.
#[tauri::command]
async fn modem_connect(app: AppHandle, state: State<'_, Etat>, id: String, address: String, port: u16) -> Result<(), String> {
    fermer_liaison(&state, &id);
    let adresse: std::net::IpAddr = address.trim().parse().map_err(|_| format!("Adresse IP incorrecte : {address}"))?;
    let connexion = TcpStream::connect_timeout(&(adresse, port).into(), Duration::from_secs(5))
        .map_err(|erreur| format!("Connexion à {adresse}:{port} impossible : {erreur}"))?;
    let _ = connexion.set_nodelay(true);
    let lecture = connexion.try_clone().map_err(|erreur| erreur.to_string())?;
    let arret = Arc::new(AtomicBool::new(false));
    state.modems.lock().expect("état").insert(id.clone(), Liaison { flux: Arc::new(Mutex::new(Some(connexion))), arret: arret.clone() });
    signaler(&app, &id, "connecte", format!("Connecté à {adresse}:{port}."));
    std::thread::spawn(move || recevoir(app, id, lecture, arret));
    Ok(())
}

/// Trame à envoyer à l'autre Terrier (JSON sur une ligne).
#[tauri::command]
fn modem_send(state: State<'_, Etat>, id: String, frame: String) -> Result<(), String> {
    if frame.len() > TRAME_MAX || frame.contains('\n') {
        return Err("Trame refusée.".into());
    }
    let modems = state.modems.lock().expect("état");
    let Some(liaison) = modems.get(&id) else { return Ok(()) };
    let mut flux = liaison.flux.lock().expect("flux");
    if let Some(connexion) = flux.as_mut() {
        if connexion.write_all(frame.as_bytes()).and_then(|_| connexion.write_all(b"\n")).is_err() {
            *flux = None;
        }
    }
    Ok(())
}

#[tauri::command]
fn modem_close(app: AppHandle, state: State<'_, Etat>, id: String) {
    fermer_liaison(&state, &id);
    signaler(&app, &id, "deconnecte", "");
}

fn confirmer_fermeture(window: &tauri::Window) {
    let fenetre = window.clone();
    window
        .app_handle()
        .dialog()
        .message("Les dernières modifications ne sont pas enregistrées.")
        .title("Fermer Terrier")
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

/// Linux : réglages de WebKitGTK selon l'ordinateur, avant l'ouverture de la fenêtre (comme Plume et Pelage).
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
    // Windows et Linux : fichier passé en argument par « Ouvrir avec ».
    *etat.fichier_initial.lock().expect("état") = std::env::args_os().skip(1).map(PathBuf::from).find(|path| path.is_file());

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
            open_project,
            open_path,
            initial_project,
            save_project,
            export_file,
            confirm,
            set_document_state,
            open_link,
            modem_listen,
            modem_connect,
            modem_send,
            modem_close,
        ])
        .build(tauri::generate_context!())
        .expect("démarrage de Terrier")
        .run(|app, event| {
            // macOS : un projet ouvert depuis le Finder (« Ouvrir avec ») arrive par cet événement.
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
    fn extensions_acceptees() {
        let dossier = std::env::temp_dir().join(format!("terrier-test-{}", std::process::id()));
        std::fs::create_dir_all(&dossier).unwrap();
        let projet = dossier.join("reseau.terrier");
        std::fs::write(&projet, "\u{feff}{\"format\":\"terrier\"}").unwrap();
        let lu = lire_projet(&projet).unwrap();
        assert_eq!(lu.kind, "terrier");
        assert_eq!(lu.text.as_deref(), Some("{\"format\":\"terrier\"}"));
        let fls = dossier.join("ancien.FLS");
        std::fs::write(&fls, [0x50, 0x4b, 3, 4]).unwrap();
        let lu = lire_projet(&fls).unwrap();
        assert_eq!(lu.kind, "fls");
        assert_eq!(lu.base64.as_deref(), Some("UEsDBA=="));
        assert!(lire_projet(&dossier.join("page.html")).is_err());
        std::fs::remove_dir_all(dossier).unwrap();
    }

    #[test]
    fn liaison_entre_deux_modems() {
        // Les deux bouts d'une liaison, sans interface : une trame écrite d'un côté arrive entière de l'autre.
        let ecoute = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = ecoute.local_addr().unwrap().port();
        let client = std::thread::spawn(move || {
            let mut flux = TcpStream::connect(("127.0.0.1", port)).unwrap();
            flux.write_all(b"{\"type\":\"ARP\"}\n").unwrap();
        });
        let (serveur, _) = ecoute.accept().unwrap();
        let mut ligne = String::new();
        BufReader::new(serveur).read_line(&mut ligne).unwrap();
        client.join().unwrap();
        assert_eq!(ligne, "{\"type\":\"ARP\"}\n");
    }
}
