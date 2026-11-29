//! Ouverture des jeux de tests chiffrés par le serveur (voir `lib/desktop-seal.ts` sur le site).
//!
//! Pour chaque demande, l'application crée une clé X25519 qui ne quitte jamais la mémoire et envoie sa partie
//! publique. Le serveur répond avec sa propre clé éphémère ; le secret partagé passe par HKDF-SHA256 (sel du
//! serveur, contexte « exercice|élève ») et donne la clé AES-256-GCM. Les clés et le texte clair sont effacés
//! de la mémoire dès qu'ils ne servent plus.

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine as _;
use hkdf::Hkdf;
use serde::Deserialize;
use sha2::Sha256;
use x25519_dalek::{PublicKey, StaticSecret};
use zeroize::{Zeroize, Zeroizing};

pub const SEAL_INFO: &str = "taniere-desktop-tests-v1";

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Envelope {
    pub server_key: String,
    pub salt: String,
    pub nonce: String,
    pub sealed: String,
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum SealError {
    #[error("enveloppe mal formée")]
    Malformed,
    #[error("enveloppe illisible : clé, exercice ou contenu différent")]
    Rejected,
}

/// Clé de l'application pour une seule demande.
pub struct ClientKey {
    secret: StaticSecret,
}

impl ClientKey {
    pub fn generate() -> Self {
        Self { secret: StaticSecret::random_from_rng(rand::rngs::OsRng) }
    }

    /// Pour les tests : une clé connue.
    pub fn from_bytes(bytes: [u8; 32]) -> Self {
        Self { secret: StaticSecret::from(bytes) }
    }

    pub fn public_base64(&self) -> String {
        B64.encode(PublicKey::from(&self.secret).as_bytes())
    }

    /// Ouvre l'enveloppe ; le texte clair est effacé de la mémoire quand il n'est plus utilisé.
    pub fn open(&self, context: &str, envelope: &Envelope) -> Result<Zeroizing<Vec<u8>>, SealError> {
        let server: [u8; 32] = decode_exact(&envelope.server_key)?;
        let salt: [u8; 32] = decode_exact(&envelope.salt)?;
        let nonce: [u8; 12] = decode_exact(&envelope.nonce)?;
        let sealed = B64.decode(&envelope.sealed).map_err(|_| SealError::Malformed)?;
        if sealed.len() < 16 {
            return Err(SealError::Malformed);
        }

        let shared = self.secret.diffie_hellman(&PublicKey::from(server));
        if !shared.was_contributory() {
            return Err(SealError::Rejected);
        }
        let mut key = Zeroizing::new([0u8; 32]);
        Hkdf::<Sha256>::new(Some(&salt), shared.as_bytes())
            .expand(format!("{SEAL_INFO}|{context}").as_bytes(), key.as_mut())
            .map_err(|_| SealError::Malformed)?;
        let cipher = Aes256Gcm::new_from_slice(key.as_ref()).map_err(|_| SealError::Malformed)?;
        let plain = cipher
            .decrypt(Nonce::from_slice(&nonce), Payload { msg: &sealed, aad: context.as_bytes() })
            .map_err(|_| SealError::Rejected)?;
        Ok(Zeroizing::new(plain))
    }
}

fn decode_exact<const N: usize>(value: &str) -> Result<[u8; N], SealError> {
    let mut bytes = B64.decode(value).map_err(|_| SealError::Malformed)?;
    let result: Result<[u8; N], _> = bytes.as_slice().try_into();
    bytes.zeroize();
    result.map_err(|_| SealError::Malformed)
}

#[cfg(test)]
mod tests {
    use super::*;

    // Enveloppe produite par lib/desktop-seal.ts (sealFor) avec la clé client 0x07 répétée.
    const VECTOR_ENVELOPE: &str = r#"{"serverKey":"cB3V1hJhGVZn8PT4utNZOeu45H6MS+p4GC5mE9Ha7Co=","salt":"G8t9UAowd/Q7aWHiBHN82du2pkBQ1IMgUhHF0uq69ug=","nonce":"u12Ukwf/y43qKHFR","sealed":"+82CbR7NH+Ml7OSy9MniQiH+ZcTBr1SSjBToXfctkpZw2d9t9LF8+cqbbh6MCDCZ4C+9rEZGsTsTF6CrZvbn4RqBToBx7sryBywebi2CptM8a6eBRJvOIvEqGwgBozpd8ggFOrduN7k4zQ=="}"#;
    const VECTOR_CONTEXT: &str = "listes-1|00000000-0000-0000-0000-000000000001";

    #[test]
    fn ouvre_une_enveloppe_du_serveur() {
        let key = ClientKey::from_bytes([7u8; 32]);
        assert_eq!(key.public_base64(), "E75P6uryBMf9M1j8nAByGIHRdCeBKCJ+xnTzf3/pe20=");
        let envelope: Envelope = serde_json::from_str(VECTOR_ENVELOPE).unwrap();
        let plain = key.open(VECTOR_CONTEXT, &envelope).unwrap();
        let text = std::str::from_utf8(&plain).unwrap();
        assert!(text.contains(r#""planned":["4"]"#), "{text}");
        assert!(text.contains(r#""exerciseId":"listes-1""#));
    }

    #[test]
    fn refuse_un_autre_contexte_une_autre_cle_ou_une_modification() {
        let envelope: Envelope = serde_json::from_str(VECTOR_ENVELOPE).unwrap();
        let key = ClientKey::from_bytes([7u8; 32]);
        assert_eq!(key.open("listes-2|00000000-0000-0000-0000-000000000001", &envelope).unwrap_err(), SealError::Rejected);
        assert_eq!(ClientKey::from_bytes([8u8; 32]).open(VECTOR_CONTEXT, &envelope).unwrap_err(), SealError::Rejected);
        let mut sealed = B64.decode(&envelope.sealed).unwrap();
        sealed[3] ^= 1;
        let tampered = Envelope { sealed: B64.encode(sealed), ..envelope.clone() };
        assert_eq!(key.open(VECTOR_CONTEXT, &tampered).unwrap_err(), SealError::Rejected);
        let short = Envelope { nonce: "AAAA".into(), ..envelope };
        assert_eq!(key.open(VECTOR_CONTEXT, &short).unwrap_err(), SealError::Malformed);
    }

    #[test]
    fn chaque_demande_a_sa_cle() {
        assert_ne!(ClientKey::generate().public_base64(), ClientKey::generate().public_base64());
    }
}
