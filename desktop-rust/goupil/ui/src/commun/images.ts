// Images des documents : dans l'éditeur, une adresse data: (l'image voyage avec le document) ; dans le fichier
// .goupil, un fichier de images/ ; dans un .docx ou un .pptx, un fichier de media/. Taille lue dans l'en-tête de
// l'image (PNG, JPEG, GIF, WebP), pour que Word et PowerPoint la placent à la bonne échelle.

const MIMES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };

export const mimeDe = (nom: string) => MIMES[nom.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';

export function extensionDe(mime: string): string {
  const trouve = Object.entries(MIMES).find(([, m]) => m === mime);
  return trouve ? trouve[0] : 'png';
}

export function base64(octets: Uint8Array): string {
  let binaire = '';
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(binaire);
}

export function depuisBase64(texte: string): Uint8Array {
  const binaire = atob(texte);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return octets;
}

export const versDataUrl = (octets: Uint8Array, mime: string) => `data:${mime};base64,${base64(octets)}`;

/** Octets et type d'une adresse data: ; null pour une autre adresse. */
export function depuisDataUrl(url: string): { octets: Uint8Array; mime: string } | null {
  const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(url);
  if (!m) return null;
  return { mime: m[1], octets: m[2] ? depuisBase64(m[3]) : new TextEncoder().encode(decodeURIComponent(m[3])) };
}

/** Largeur et hauteur en pixels lues dans l'en-tête, ou null. */
export function tailleImage(o: Uint8Array): { l: number; h: number } | null {
  const vue = new DataView(o.buffer, o.byteOffset, o.byteLength);
  if (o.length > 24 && o[0] === 0x89 && o[1] === 0x50) return { l: vue.getUint32(16), h: vue.getUint32(20) };
  if (o.length > 10 && o[0] === 0x47 && o[1] === 0x49) return { l: vue.getUint16(6, true), h: vue.getUint16(8, true) };
  if (o.length > 30 && o[0] === 0x52 && o[8] === 0x57) {
    const type = String.fromCharCode(o[12], o[13], o[14], o[15]);
    if (type === 'VP8X') return { l: 1 + (o[24] | (o[25] << 8) | (o[26] << 16)), h: 1 + (o[27] | (o[28] << 8) | (o[29] << 16)) };
    if (type === 'VP8 ') return { l: vue.getUint16(26, true) & 0x3fff, h: vue.getUint16(28, true) & 0x3fff };
    if (type === 'VP8L') {
      const b = vue.getUint32(21, true);
      return { l: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
    }
  }
  if (o.length > 4 && o[0] === 0xff && o[1] === 0xd8) {
    let i = 2;
    while (i + 9 < o.length) {
      if (o[i] !== 0xff) {
        i++;
        continue;
      }
      const marque = o[i + 1];
      const longueur = vue.getUint16(i + 2);
      if (marque >= 0xc0 && marque <= 0xcf && marque !== 0xc4 && marque !== 0xc8 && marque !== 0xcc) return { l: vue.getUint16(i + 7), h: vue.getUint16(i + 5) };
      i += 2 + longueur;
    }
  }
  return null;
}

/**
 * Remplace les adresses data: par des fichiers d'images (à l'enregistrement) : `remplacer` reçoit chaque adresse et
 * renvoie le nom à mettre à la place. Une même image n'est rangée qu'une fois.
 */
export class Rangement {
  readonly fichiers: Record<string, Uint8Array> = {};
  private noms = new Map<string, string>();

  ranger(url: string): string {
    const deja = this.noms.get(url);
    if (deja) return deja;
    const lu = depuisDataUrl(url);
    if (!lu) return url;
    const nom = `image${this.noms.size + 1}.${extensionDe(lu.mime)}`;
    this.fichiers[nom] = lu.octets;
    this.noms.set(url, nom);
    return nom;
  }
}

/** Lit une image choisie par la personne : adresse data: et taille, ou une erreur explicite. */
export async function lireImage(fichier: File): Promise<{ src: string; l: number; h: number }> {
  if (!fichier.type.startsWith('image/')) throw new Error(`${fichier.name} n’est pas une image.`);
  if (fichier.size > 15 * 1024 * 1024) throw new Error(`${fichier.name} est trop lourde (plus de 15 Mo) : la réduire avant de l’insérer.`);
  const octets = new Uint8Array(await fichier.arrayBuffer());
  const taille = tailleImage(octets) ?? { l: 640, h: 480 };
  return { src: versDataUrl(octets, fichier.type), ...taille };
}

/** Boîte de choix d'une image (champ de fichier du système). */
export function choisirImage(): Promise<File | null> {
  return new Promise((resolve) => {
    const champ = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml' });
    champ.onchange = () => resolve(champ.files?.[0] ?? null);
    champ.click();
  });
}
