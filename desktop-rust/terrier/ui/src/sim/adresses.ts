// Adresses IPv4 et MAC : lecture, écriture, réseaux et masques.

export const MAC_DIFFUSION = 'FF:FF:FF:FF:FF:FF';
export const IP_DIFFUSION = '255.255.255.255';
export const IP_NULLE = '0.0.0.0';

/** Adresse IPv4 écrite en quatre nombres de 0 à 255 ; `null` si elle est mal écrite. */
export function lireIp(texte: string): number | null {
  const morceaux = texte.trim().split('.');
  if (morceaux.length !== 4) return null;
  let valeur = 0;
  for (const morceau of morceaux) {
    if (!/^\d{1,3}$/.test(morceau)) return null;
    const nombre = Number(morceau);
    if (nombre > 255) return null;
    valeur = valeur * 256 + nombre;
  }
  return valeur >>> 0;
}

export const ipValide = (texte: string) => lireIp(texte) !== null;

export function ecrireIp(valeur: number): string {
  const v = valeur >>> 0;
  return [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join('.');
}

/** Masque correct : des 1 puis des 0 (255.255.255.0, 255.255.0.0…). */
export function masqueValide(texte: string): boolean {
  const valeur = lireIp(texte);
  if (valeur === null) return false;
  const inverse = ~valeur >>> 0;
  return (inverse & (inverse + 1)) === 0;
}

/** Nombre de bits à 1 du masque (24 pour 255.255.255.0). */
export function longueurMasque(masque: string): number {
  let valeur = lireIp(masque) ?? 0;
  let bits = 0;
  while (valeur) {
    bits += valeur & 1;
    valeur >>>= 1;
  }
  return bits;
}

export function masqueDeLongueur(bits: number): string {
  return ecrireIp(bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0);
}

export function reseau(ip: string, masque: string): string {
  return ecrireIp(((lireIp(ip) ?? 0) & (lireIp(masque) ?? 0)) >>> 0);
}

export function diffusionDuReseau(ip: string, masque: string): string {
  const m = lireIp(masque) ?? 0;
  return ecrireIp((((lireIp(ip) ?? 0) & m) | (~m >>> 0)) >>> 0);
}

export function memeReseau(a: string, b: string, masque: string): boolean {
  const m = lireIp(masque);
  const x = lireIp(a);
  const y = lireIp(b);
  if (m === null || x === null || y === null) return false;
  return ((x & m) >>> 0) === ((y & m) >>> 0);
}

/** `ip` appartient au réseau `destination`/`masque` (ligne d'une table de routage). */
export function dansReseau(ip: string, destination: string, masque: string): boolean {
  return memeReseau(ip, destination, masque);
}

export function estDiffusion(ip: string, masque?: string, ipLocale?: string): boolean {
  if (ip === IP_DIFFUSION) return true;
  if (masque && ipLocale && masqueValide(masque) && longueurMasque(masque) < 31) return ip === diffusionDuReseau(ipLocale, masque);
  return false;
}

export function ipSuivante(ip: string, pas = 1): string {
  return ecrireIp(((lireIp(ip) ?? 0) + pas) >>> 0);
}

export function comparerIp(a: string, b: string): number {
  return (lireIp(a) ?? 0) - (lireIp(b) ?? 0);
}

const HEX = '0123456789ABCDEF';

/** Adresse MAC au hasard, unique dans le projet (premier octet pair : adresse individuelle). */
export function nouvelleMac(dejaPrises: Set<string>, hasard: () => number = Math.random): string {
  for (;;) {
    const octets = Array.from({ length: 6 }, () => Math.floor(hasard() * 256));
    octets[0] &= 0xfe;
    const mac = octets.map((o) => HEX[o >> 4] + HEX[o & 15]).join(':');
    if (!dejaPrises.has(mac) && mac !== MAC_DIFFUSION) return mac;
  }
}

export const macValide = (texte: string) => /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/i.test(texte.trim());
