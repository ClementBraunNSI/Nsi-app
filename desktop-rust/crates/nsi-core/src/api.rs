//! Connexion au site et à Supabase.
//!
//! L'application ne contient aucune clé : elle lit l'adresse de Supabase et la clé publique sur le site
//! (`/api/desktop/config`), connecte l'élève à Supabase avec son identifiant et son mot de passe, puis appelle
//! les routes `/api/desktop/*` du site avec le jeton de session. Le jeton reste dans ce processus : l'interface
//! (la page web de l'application) ne le voit jamais.
//!
//! HTTPS avec les seules autorités de certification de Mozilla (webpki-roots) : un certificat ajouté à
//! l'ordinateur pour intercepter le trafic n'est pas accepté.

use std::time::Duration;

use serde::{Deserialize, Serialize};
use serde_json::Value;
use url::Url;
use zeroize::Zeroize;

use crate::sandbox::CompiledTests;
use crate::seal::{ClientKey, Envelope};

pub const API_VERSION: u32 = 1;

/// Les en-têtes HTTP n'acceptent que l'ASCII (le « è » de « tanière » faisait échouer la connexion d'Electron).
pub const USER_AGENT: &str = concat!("TaniereDuCode/", env!("CARGO_PKG_VERSION"));

#[derive(Debug, thiserror::Error, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "code", content = "message", rename_all = "camelCase")]
pub enum ApiError {
    #[error("Pas de connexion au site.")]
    Network,
    #[error("Identifiant ou mot de passe incorrect.")]
    InvalidCredentials,
    #[error("La session a expiré : se reconnecter.")]
    SessionExpired,
    #[error("Mot de passe provisoire : se reconnecter pour en choisir un nouveau.")]
    MustChangePassword,
    #[error("Ce compte n'a pas accès aux exercices.")]
    Forbidden,
    #[error("Exercice introuvable.")]
    NotFound,
    #[error("Cette version de l'application est trop ancienne : installer la nouvelle version.")]
    Incompatible,
    #[error("Le site {0} n'est pas encore prêt pour l'application de bureau : les routes /api/desktop doivent y être mises en ligne.")]
    SiteNotReady(String),
    /// Envoi refusé par le site (message vide, trop long…) : le texte est déjà rédigé pour l'élève.
    #[error("{0}")]
    Refused(String),
    #[error("Le site ne répond pas comme prévu : {0}")]
    Server(String),
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicConfig {
    pub api_version: u32,
    pub supabase_url: String,
    pub supabase_anon_key: String,
}

/// Session Supabase de l'élève, gardée en mémoire seulement (comme les cookies de session du site).
#[derive(Clone)]
pub struct Session {
    pub access_token: String,
    pub refresh_token: String,
    pub user_id: String,
    pub email: String,
}

impl Drop for Session {
    fn drop(&mut self) {
        self.access_token.zeroize();
        self.refresh_token.zeroize();
    }
}

impl std::fmt::Debug for Session {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Session").field("user_id", &self.user_id).finish_non_exhaustive()
    }
}

fn http_client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent(USER_AGENT)
        .use_rustls_tls()
        .https_only(false)
        .timeout(Duration::from_secs(45))
        .connect_timeout(Duration::from_secs(10))
        .build()
        .expect("client HTTP")
}

/// Adresse du site : HTTPS obligatoire, sauf `localhost` pour le développement.
pub fn parse_site_url(raw: &str) -> Result<Url, String> {
    let url = Url::parse(raw.trim()).map_err(|_| format!("adresse invalide : {raw}"))?;
    match url.scheme() {
        "https" => Ok(url),
        "http" if is_local(&url) => Ok(url),
        _ => Err(format!("adresse refusée (HTTPS obligatoire) : {raw}")),
    }
}

fn is_local(url: &Url) -> bool {
    matches!(url.host_str(), Some("localhost") | Some("127.0.0.1") | Some("[::1]"))
}

/// Site auquel l'application parle.
/// - Développement : `chosen` (variable TANIERE_SITE), sinon le site local sur le port 3000.
/// - Version installée : le site officiel. `chosen` ne compte que s'il désigne l'ordinateur lui-même
///   (essai de l'application avec le site lancé en local, avant sa mise en ligne).
pub fn choose_site(official: &str, chosen: Option<&str>, development: bool) -> Result<Url, String> {
    if development {
        return parse_site_url(chosen.unwrap_or("http://localhost:3000/"));
    }
    match chosen.map(parse_site_url) {
        Some(Ok(url)) if is_local(&url) => Ok(url),
        _ => parse_site_url(official),
    }
}

#[derive(Clone)]
pub struct SiteClient {
    http: reqwest::Client,
    base: Url,
}

impl SiteClient {
    pub fn new(base: Url) -> Self {
        Self { http: http_client(), base }
    }

    pub fn base(&self) -> &Url {
        &self.base
    }

    fn endpoint(&self, path: &str) -> Url {
        self.base.join(path).expect("route du site")
    }

    pub async fn config(&self) -> Result<PublicConfig, ApiError> {
        let response = self.http.get(self.endpoint("/api/desktop/config")).send().await.map_err(|_| ApiError::Network)?;
        if response.status() == reqwest::StatusCode::NOT_FOUND {
            return Err(ApiError::SiteNotReady(self.base.host_str().unwrap_or_default().to_string()));
        }
        let config: PublicConfig = read_json(response).await?;
        if config.api_version != API_VERSION {
            return Err(ApiError::Incompatible);
        }
        Ok(config)
    }

    async fn get(&self, token: &str, path: &str, query: &[(&str, &str)]) -> Result<Value, ApiError> {
        let response = self.http.get(self.endpoint(path)).query(query).bearer_auth(token).send().await.map_err(|_| ApiError::Network)?;
        read_json(response).await
    }

    async fn post(&self, token: &str, path: &str, body: &Value) -> Result<reqwest::Response, ApiError> {
        self.http.post(self.endpoint(path)).bearer_auth(token).json(body).send().await.map_err(|_| ApiError::Network)
    }

    /// `reponses=1` : l'application sait afficher les exercices à réponse écrite (le site ne les envoie qu'à elle).
    pub async fn catalogue(&self, token: &str) -> Result<Value, ApiError> {
        self.get(token, "/api/desktop/catalogue", &[("reponses", "1")]).await
    }

    pub async fn exercise(&self, token: &str, id: &str) -> Result<Value, ApiError> {
        self.get(token, "/api/desktop/exercice", &[("id", id), ("reponses", "1")]).await
    }

    /// Dernière réponse écrite rendue à un exercice, avec le retour de l'enseignant.
    pub async fn answer(&self, token: &str, id: &str) -> Result<Value, ApiError> {
        self.get(token, "/api/desktop/reponse", &[("id", id)]).await
    }

    /// Réponse écrite rendue, en attente de correction ; un refus revient dans `ok: false` avec son message.
    pub async fn send_answer(&self, token: &str, exercise_id: &str, content: &str) -> Result<Value, ApiError> {
        let body = serde_json::json!({ "exerciseId": exercise_id, "content": content });
        read_json(self.post(token, "/api/desktop/reponse", &body).await?).await
    }

    /// New Year Advent of Code : jours ouverts de la version (« premiere » ou « terminale ») et avancement.
    pub async fn nyaoc(&self, token: &str, niveau: &str) -> Result<Value, ApiError> {
        self.get(token, "/api/desktop/nouvel-an", &[("niveau", niveau)]).await
    }

    /// Code à mettre dans l'éditeur pour un jour : le dernier vérifié, sinon celui de départ.
    pub async fn nyaoc_code(&self, token: &str, niveau: &str, jour: u32) -> Result<Value, ApiError> {
        let jour = jour.to_string();
        self.get(token, "/api/desktop/nouvel-an", &[("niveau", niveau), ("jour", &jour)]).await
    }

    /// Vérification d'un jour : faite sur le serveur, avec les données personnelles de l'élève.
    pub async fn nyaoc_check(&self, token: &str, niveau: &str, jour: u32, code: &str) -> Result<Value, ApiError> {
        let body = serde_json::json!({ "niveau": niveau, "jour": jour, "code": code });
        read_json(self.post(token, "/api/desktop/nouvel-an", &body).await?).await
    }

    /// Conversation avec l'enseignant (50 derniers messages) ; les messages reçus sont marqués lus.
    pub async fn messages(&self, token: &str) -> Result<Value, ApiError> {
        self.get(token, "/api/desktop/messages", &[]).await
    }

    /// Envoi d'un texte, d'un code, ou d'une image déjà déposée (`path`).
    pub async fn send_message(&self, token: &str, body: &Value) -> Result<Value, ApiError> {
        read_json(self.post(token, "/api/desktop/messages", body).await?).await
    }

    /// Compte enseignant : une conversation par élève, les non lues d'abord.
    pub async fn teacher_inbox(&self, token: &str) -> Result<Value, ApiError> {
        self.get(token, "/api/desktop/enseignant/messages", &[]).await
    }

    /// Compte enseignant : le fil avec un élève (80 derniers messages) ; les messages reçus sont marqués lus.
    pub async fn teacher_thread(&self, token: &str, student_id: &str) -> Result<Value, ApiError> {
        self.get(token, "/api/desktop/enseignant/messages", &[("eleve", student_id)]).await
    }

    /// Compte enseignant : réponse à un élève (`studentId`), en texte, en code, ou avec une image déjà déposée.
    pub async fn teacher_send(&self, token: &str, body: &Value) -> Result<Value, ApiError> {
        read_json(self.post(token, "/api/desktop/enseignant/messages", body).await?).await
    }

    /// Tous les exercices d'une fiche que l'élève peut ouvrir, en un seul aller-retour.
    pub async fn sheet(&self, token: &str, course_id: &str) -> Result<Vec<Value>, ApiError> {
        let value = self.get(token, "/api/desktop/exercice", &[("fiche", course_id), ("reponses", "1")]).await?;
        match value.get("exercises") {
            Some(Value::Array(list)) => Ok(list.clone()),
            _ => Err(ApiError::Server("fiche illisible".into())),
        }
    }

    /// Jeu de tests compilé, ouvert avec une clé créée pour cette seule demande.
    pub async fn tests(&self, token: &str, user_id: &str, exercise_id: &str) -> Result<CompiledTests, ApiError> {
        let key = ClientKey::generate();
        let body = serde_json::json!({ "exerciseId": exercise_id, "clientKey": key.public_base64() });
        let envelope: Envelope = read_json(self.post(token, "/api/desktop/tests", &body).await?).await?;
        let plain = key
            .open(&format!("{exercise_id}|{user_id}"), &envelope)
            .map_err(|error| ApiError::Server(error.to_string()))?;

        #[derive(Deserialize)]
        #[serde(rename_all = "camelCase")]
        struct Payload {
            exercise_id: String,
            code: Option<String>,
            planned: Option<Vec<String>>,
            broken: Option<String>,
            version: [u32; 2],
        }
        let payload: Payload = serde_json::from_slice(&plain).map_err(|_| ApiError::Server("jeu de tests illisible".into()))?;
        if payload.exercise_id != exercise_id {
            return Err(ApiError::Server("jeu de tests d'un autre exercice".into()));
        }
        if payload.version != [3, 12] {
            return Err(ApiError::Server(format!("tests compilés pour Python {}.{}", payload.version[0], payload.version[1])));
        }
        Ok(CompiledTests { code: payload.code, planned: payload.planned, broken: payload.broken })
    }

    /// Vérification qui compte : le serveur relance les tests et enregistre l'essai.
    pub async fn verify(&self, token: &str, exercise_id: &str, code: &str) -> Result<Value, ApiError> {
        let body = serde_json::json!({ "exerciseId": exercise_id, "code": code, "typingTrace": Value::Null });
        read_json(self.post(token, "/api/desktop/verifier", &body).await?).await
    }

    /// Première connexion : le mot de passe provisoire est remplacé (règles du site, vérifiées par le site).
    /// Réussit aussi quand il l'a déjà été, sur le site par exemple.
    pub async fn change_temporary_password(&self, token: &str, password: &str, confirm: &str) -> Result<(), ApiError> {
        let mut body = serde_json::json!({ "password": password, "confirm": confirm });
        let sent = self.post(token, "/api/desktop/mot-de-passe", &body).await;
        for field in ["password", "confirm"] {
            if let Some(Value::String(secret)) = body.get_mut(field) {
                secret.zeroize();
            }
        }
        let response = sent?;
        if response.status() == reqwest::StatusCode::CONFLICT {
            let code = response.json::<Value>().await.ok().and_then(|v| v.get("error").and_then(Value::as_str).map(str::to_string));
            return match code.as_deref() {
                Some("not_needed") => Ok(()),
                other => Err(ApiError::Server(format!("HTTP 409{}", other.map(|c| format!(" ({c})")).unwrap_or_default()))),
            };
        }
        read_json::<Value>(response).await.map(|_| ())
    }
}

/// Refus du site (messagerie, mot de passe), avec le message affiché à l'élève.
fn refusal(code: &str) -> Option<&'static str> {
    Some(match code {
        "empty" => "Message vide.",
        "too_long" => "Message trop long.",
        "invalid" => "Message refusé.",
        "missing_file" => "L'image n'a pas été reçue : la renvoyer.",
        "no_teacher" => "Aucun enseignant à qui écrire pour l'instant.",
        "weak_password" => "Mot de passe trop faible : au moins 8 caractères, et pas un mot de passe courant.",
        "mismatch" => "Les deux saisies ne correspondent pas.",
        "same_password" => "Le nouveau mot de passe doit être différent du mot de passe provisoire.",
        "save_failed" => "L'enregistrement a échoué sur le site : réessayer dans un instant.",
        _ => return None,
    })
}

async fn read_json<T: for<'de> Deserialize<'de>>(response: reqwest::Response) -> Result<T, ApiError> {
    let status = response.status();
    if !status.is_success() {
        let code = response.json::<Value>().await.ok().and_then(|v| v.get("error").and_then(|e| e.as_str()).map(str::to_string));
        return Err(match (status.as_u16(), code.as_deref()) {
            (401, _) => ApiError::SessionExpired,
            (403, Some("must_change_password")) => ApiError::MustChangePassword,
            (403, _) => ApiError::Forbidden,
            (404, _) => ApiError::NotFound,
            (400 | 409, Some(code)) if refusal(code).is_some() => ApiError::Refused(refusal(code).unwrap_or_default().into()),
            (500 | 503, Some("save_failed")) => ApiError::Refused(refusal("save_failed").unwrap_or_default().into()),
            (_, code) => ApiError::Server(format!("HTTP {}{}", status.as_u16(), code.map(|c| format!(" ({c})")).unwrap_or_default())),
        });
    }
    response.json::<T>().await.map_err(|_| ApiError::Server("réponse illisible".into()))
}

/// Connexion à Supabase avec la clé publique du projet.
#[derive(Clone)]
pub struct SupabaseAuth {
    http: reqwest::Client,
    url: Url,
    anon_key: String,
}

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    refresh_token: String,
    user: TokenUser,
}

#[derive(Deserialize)]
struct TokenUser {
    id: String,
    #[serde(default)]
    email: Option<String>,
}

impl SupabaseAuth {
    pub fn new(config: &PublicConfig) -> Result<Self, ApiError> {
        let url = Url::parse(&config.supabase_url).map_err(|_| ApiError::Server("adresse Supabase invalide".into()))?;
        if url.scheme() != "https" && !matches!(url.host_str(), Some("localhost") | Some("127.0.0.1")) {
            return Err(ApiError::Server("Supabase sans HTTPS".into()));
        }
        Ok(Self { http: http_client(), url, anon_key: config.supabase_anon_key.clone() })
    }

    /// Dépôt d'une image de la messagerie dans le bucket privé, avec le jeton de l'élève (règles du bucket).
    pub async fn upload_message_image(&self, access_token: &str, path: &str, bytes: Vec<u8>, mime: &str) -> Result<(), ApiError> {
        let endpoint = self
            .url
            .join(&format!("/storage/v1/object/message-images/{path}"))
            .map_err(|_| ApiError::Server("chemin d'image invalide".into()))?;
        let response = self
            .http
            .post(endpoint)
            .header("apikey", &self.anon_key)
            .bearer_auth(access_token)
            .header("content-type", mime)
            .header("x-upsert", "false")
            .header("cache-control", "3600")
            .body(bytes)
            .send()
            .await
            .map_err(|_| ApiError::Network)?;
        match response.status().as_u16() {
            200 | 201 => Ok(()),
            401 => Err(ApiError::SessionExpired),
            400 | 403 => Err(ApiError::Refused("Image refusée par le stockage du site.".into())),
            413 => Err(ApiError::Refused("L'image dépasse 5 Mo.".into())),
            status => Err(ApiError::Server(format!("dépôt de l'image : HTTP {status}"))),
        }
    }

    async fn token(&self, grant: &str, body: Value) -> Result<Session, ApiError> {
        let mut endpoint = self.url.join("/auth/v1/token").expect("route Supabase");
        endpoint.query_pairs_mut().append_pair("grant_type", grant);
        let response = self
            .http
            .post(endpoint)
            .header("apikey", &self.anon_key)
            .json(&body)
            .send()
            .await
            .map_err(|_| ApiError::Network)?;
        let status = response.status().as_u16();
        if status == 400 || status == 401 {
            return Err(if grant == "password" { ApiError::InvalidCredentials } else { ApiError::SessionExpired });
        }
        if !(200..300).contains(&status) {
            return Err(ApiError::Server(format!("connexion : HTTP {status}")));
        }
        let token: TokenResponse = response.json().await.map_err(|_| ApiError::Server("réponse de connexion illisible".into()))?;
        Ok(Session {
            access_token: token.access_token,
            refresh_token: token.refresh_token,
            user_id: token.user.id,
            email: token.user.email.unwrap_or_default(),
        })
    }

    pub async fn sign_in(&self, email: &str, password: &str) -> Result<Session, ApiError> {
        let mut body = serde_json::json!({ "email": email.trim(), "password": password });
        let result = self.token("password", body.clone()).await;
        if let Some(Value::String(secret)) = body.get_mut("password") {
            secret.zeroize();
        }
        result
    }

    pub async fn refresh(&self, session: &Session) -> Result<Session, ApiError> {
        self.token("refresh_token", serde_json::json!({ "refresh_token": session.refresh_token })).await
    }

    pub async fn sign_out(&self, session: &Session) {
        let endpoint = self.url.join("/auth/v1/logout").expect("route Supabase");
        let _ = self
            .http
            .post(endpoint)
            .header("apikey", &self.anon_key)
            .bearer_auth(&session.access_token)
            .send()
            .await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exige_https_sauf_en_local() {
        assert!(parse_site_url("https://www.clementbraun.info").is_ok());
        assert!(parse_site_url("http://localhost:3000").is_ok());
        assert!(parse_site_url("http://127.0.0.1:3000").is_ok());
        assert!(parse_site_url("http://www.clementbraun.info").is_err());
        assert!(parse_site_url("file:///C:/tests").is_err());
    }

    #[test]
    fn version_installee_site_officiel_ou_site_local() {
        let official = "https://www.clementbraun.info/";
        let pick = |chosen: Option<&str>, development: bool| choose_site(official, chosen, development).unwrap().to_string();
        assert_eq!(pick(None, false), official);
        assert_eq!(pick(Some("http://localhost:3000/"), false), "http://localhost:3000/");
        assert_eq!(pick(Some("http://127.0.0.1:3000"), false), "http://127.0.0.1:3000/");
        // Un autre site en ligne est ignoré par la version installée.
        assert_eq!(pick(Some("https://exemple.org/"), false), official);
        assert_eq!(pick(Some("pas une adresse"), false), official);
        assert_eq!(pick(None, true), "http://localhost:3000/");
        assert_eq!(pick(Some("https://exemple.org/"), true), "https://exemple.org/");
    }

    #[test]
    fn identifiant_du_navigateur_en_ascii() {
        assert!(USER_AGENT.is_ascii());
        assert!(USER_AGENT.starts_with("TaniereDuCode/"));
    }

    #[test]
    fn la_session_ne_s_affiche_pas() {
        let session = Session { access_token: "secret.jeton.ici".into(), refresh_token: "r".into(), user_id: "u1".into(), email: String::new() };
        assert!(!format!("{session:?}").contains("secret"));
    }

    /// Site factice sur l'ordinateur : une seule réponse, puis la requête reçue est rendue au test.
    fn site_factice(status: u16, body: &'static str) -> (Url, std::thread::JoinHandle<String>) {
        use std::io::{Read, Write};
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let url = Url::parse(&format!("http://{}/", listener.local_addr().unwrap())).unwrap();
        let server = std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut request = Vec::new();
            let mut buffer = [0u8; 4096];
            loop {
                let read = stream.read(&mut buffer).unwrap();
                if read == 0 {
                    break;
                }
                request.extend_from_slice(&buffer[..read]);
                let text = String::from_utf8_lossy(&request).to_string();
                if let Some(end) = text.find("\r\n\r\n") {
                    let length = text[..end]
                        .lines()
                        .find_map(|line| line.to_ascii_lowercase().strip_prefix("content-length:").map(|v| v.trim().parse::<usize>().unwrap_or(0)))
                        .unwrap_or(0);
                    if request.len() >= end + 4 + length {
                        break;
                    }
                }
            }
            let response = format!(
                "HTTP/1.1 {status} R\r\ncontent-type: application/json\r\ncontent-length: {}\r\nconnection: close\r\n\r\n{body}",
                body.len()
            );
            stream.write_all(response.as_bytes()).unwrap();
            String::from_utf8_lossy(&request).to_string()
        });
        (url, server)
    }

    #[tokio::test]
    async fn mot_de_passe_provisoire_envoye_au_site_avec_le_jeton() {
        let (url, server) = site_factice(200, r#"{"ok":true}"#);
        SiteClient::new(url).change_temporary_password("aaa.bbb.ccc", "renard-roux-42", "renard-roux-42").await.unwrap();
        let request = server.join().unwrap();
        assert!(request.starts_with("POST /api/desktop/mot-de-passe "), "{request}");
        assert!(request.to_ascii_lowercase().contains("authorization: bearer aaa.bbb.ccc"), "{request}");
        assert!(request.contains(r#""password":"renard-roux-42""#) && request.contains(r#""confirm":"renard-roux-42""#), "{request}");
    }

    #[tokio::test]
    async fn mot_de_passe_provisoire_refus_du_site() {
        let cases: [(u16, &'static str, Result<(), ApiError>); 6] = [
            (409, r#"{"error":"not_needed"}"#, Ok(())),
            (400, r#"{"error":"weak_password"}"#, Err(ApiError::Refused(refusal("weak_password").unwrap().into()))),
            (400, r#"{"error":"mismatch"}"#, Err(ApiError::Refused("Les deux saisies ne correspondent pas.".into()))),
            (400, r#"{"error":"same_password"}"#, Err(ApiError::Refused(refusal("same_password").unwrap().into()))),
            (503, r#"{"error":"save_failed"}"#, Err(ApiError::Refused(refusal("save_failed").unwrap().into()))),
            (401, r#"{"error":"invalid_token"}"#, Err(ApiError::SessionExpired)),
        ];
        for (status, body, expected) in cases {
            let (url, server) = site_factice(status, body);
            let result = SiteClient::new(url).change_temporary_password("aaa.bbb.ccc", "x", "y").await;
            server.join().unwrap();
            assert_eq!(result, expected, "HTTP {status} {body}");
        }
    }
}
