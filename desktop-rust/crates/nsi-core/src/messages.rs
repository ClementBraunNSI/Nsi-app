//! Images de la messagerie : mêmes contrôles que le site (lib/message-attachments.ts).
//! L'image est déposée par l'application dans le dossier de l'élève du bucket privé `message-images`,
//! avec le jeton de l'élève ; les règles du bucket refusent tout autre dossier ou tout autre nom.

/// 5 Mo, comme sur le site et dans la configuration du bucket.
pub const MAX_IMAGE_BYTES: usize = 5 * 1024 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ImageKind {
    pub mime: &'static str,
    pub ext: &'static str,
}

const PNG: ImageKind = ImageKind { mime: "image/png", ext: "png" };
const JPEG: ImageKind = ImageKind { mime: "image/jpeg", ext: "jpg" };
const WEBP: ImageKind = ImageKind { mime: "image/webp", ext: "webp" };

/// Type réel d'après les premiers octets : un fichier renommé en .png ne passe pas.
pub fn sniff_image(bytes: &[u8]) -> Option<ImageKind> {
    if bytes.starts_with(&[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) {
        Some(PNG)
    } else if bytes.starts_with(&[0xff, 0xd8, 0xff]) {
        Some(JPEG)
    } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some(WEBP)
    } else {
        None
    }
}

/// Contrôle complet avant l'envoi ; le message d'erreur est celui du site.
pub fn check_image(bytes: &[u8]) -> Result<ImageKind, &'static str> {
    if bytes.is_empty() {
        return Err("Le fichier est vide.");
    }
    if bytes.len() > MAX_IMAGE_BYTES {
        return Err("L'image dépasse 5 Mo.");
    }
    sniff_image(bytes).ok_or("Seules les images PNG, JPEG ou WebP sont acceptées.")
}

/// Image envoyée par l'interface en base64 (sans le préfixe `data:`).
pub fn decode_image(data: &str) -> Result<Vec<u8>, &'static str> {
    use base64::Engine;
    // 5 Mo en base64 : un peu moins de 7 millions de caractères.
    if data.len() > MAX_IMAGE_BYTES / 3 * 4 + 8 {
        return Err("L'image dépasse 5 Mo.");
    }
    base64::engine::general_purpose::STANDARD.decode(data.trim()).map_err(|_| "Image illisible.")
}

/// Identifiant d'élève bien formé (UUID en minuscules) : sert de dossier dans le bucket.
pub fn is_uuid(value: &str) -> bool {
    value.len() == 36
        && value.char_indices().all(|(index, c)| match index {
            8 | 13 | 18 | 23 => c == '-',
            _ => c.is_ascii_digit() || ('a'..='f').contains(&c),
        })
}

/// Chemin dans le bucket : `<id de l'élève>/<identifiant aléatoire>.<extension>`.
pub fn image_path(user_id: &str, kind: ImageKind) -> String {
    format!("{}/{}.{}", user_id.to_lowercase(), uuid_v4(), kind.ext)
}

fn uuid_v4() -> String {
    let mut bytes: [u8; 16] = rand::random();
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    let hex: String = bytes.iter().map(|b| format!("{b:02x}")).collect();
    format!("{}-{}-{}-{}-{}", &hex[0..8], &hex[8..12], &hex[12..16], &hex[16..20], &hex[20..32])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reconnait_les_images_par_leur_contenu() {
        assert_eq!(sniff_image(&[0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a, 0]), Some(PNG));
        assert_eq!(sniff_image(&[0xff, 0xd8, 0xff, 0xe0]), Some(JPEG));
        assert_eq!(sniff_image(b"RIFF\0\0\0\0WEBPVP8 "), Some(WEBP));
        assert_eq!(check_image(b"<svg onload=alert(1)>"), Err("Seules les images PNG, JPEG ou WebP sont acceptées."));
        assert_eq!(check_image(&[]), Err("Le fichier est vide."));
        assert!(check_image(&vec![0xff; MAX_IMAGE_BYTES + 1]).is_err());
    }

    #[test]
    fn range_l_image_dans_le_dossier_de_l_eleve() {
        let path = image_path("11111111-2222-4333-8444-555555555555", PNG);
        let (folder, name) = path.split_once('/').unwrap();
        assert_eq!(folder, "11111111-2222-4333-8444-555555555555");
        assert!(name.ends_with(".png"));
        let id = name.trim_end_matches(".png");
        assert_eq!(id.len(), 36);
        assert!(id.chars().all(|c| c.is_ascii_hexdigit() || c == '-'));
        assert_eq!(&id[14..15], "4");
        assert_ne!(image_path("a", PNG), image_path("a", PNG));
    }

    #[test]
    fn dossier_d_eleve_bien_forme() {
        assert!(is_uuid("11111111-2222-4333-8444-555555555555"));
        assert!(is_uuid(&image_path("a", PNG)[2..38]));
        assert!(!is_uuid("11111111-2222-4333-8444-55555555555"));
        assert!(!is_uuid("11111111-2222-4333-8444-5555555555555"));
        assert!(!is_uuid("11111111-2222-4333-8444-55555555555G"));
        assert!(!is_uuid("ABCDEF11-2222-4333-8444-555555555555"));
        assert!(!is_uuid("../../../2222-4333-8444-555555555555"));
        assert!(!is_uuid("11111111/2222-4333-8444-555555555555"));
    }
}
