// Adresses des cellules : « B3 », « $B$3 », plages « A1:C10 ». Colonnes et lignes comptées à partir de 0 dans le
// programme, affichées à partir de A et de 1.

export const COLONNES_MAX = 52; // A à AZ
export const LIGNES_MAX = 1000;

export type Position = { col: number; ligne: number };
export type Rectangle = { col1: number; ligne1: number; col2: number; ligne2: number };

export function lettres(col: number): string {
  let resultat = '';
  let n = col + 1;
  while (n > 0) {
    const reste = (n - 1) % 26;
    resultat = String.fromCharCode(65 + reste) + resultat;
    n = Math.floor((n - 1) / 26);
  }
  return resultat;
}

export function colonne(lettresCol: string): number {
  let n = 0;
  for (const c of lettresCol.toUpperCase()) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
}

export const adresse = (col: number, ligne: number) => `${lettres(col)}${ligne + 1}`;

/** « B3 » (sans $) → position ; null si l'adresse n'est pas valable. */
export function lireAdresse(texte: string): Position | null {
  const m = /^\$?([A-Za-z]{1,2})\$?(\d{1,5})$/.exec(texte.trim());
  if (!m) return null;
  const col = colonne(m[1]);
  const ligne = Number(m[2]) - 1;
  if (col < 0 || col >= COLONNES_MAX || ligne < 0 || ligne >= LIGNES_MAX) return null;
  return { col, ligne };
}

/** « A1:C10 » ou « B4 » → rectangle ordonné. */
export function lirePlage(texte: string): Rectangle | null {
  const [a, b] = texte.split(':');
  const debut = lireAdresse(a);
  const fin = b === undefined ? debut : lireAdresse(b);
  if (!debut || !fin) return null;
  return ordonner({ col1: debut.col, ligne1: debut.ligne, col2: fin.col, ligne2: fin.ligne });
}

export function ordonner(r: Rectangle): Rectangle {
  return {
    col1: Math.min(r.col1, r.col2),
    ligne1: Math.min(r.ligne1, r.ligne2),
    col2: Math.max(r.col1, r.col2),
    ligne2: Math.max(r.ligne1, r.ligne2),
  };
}

export const textePlage = (r: Rectangle) =>
  r.col1 === r.col2 && r.ligne1 === r.ligne2 ? adresse(r.col1, r.ligne1) : `${adresse(r.col1, r.ligne1)}:${adresse(r.col2, r.ligne2)}`;

export const dansRectangle = (r: Rectangle, col: number, ligne: number) =>
  col >= r.col1 && col <= r.col2 && ligne >= r.ligne1 && ligne <= r.ligne2;

export function* cellulesDe(r: Rectangle): Generator<Position> {
  for (let ligne = r.ligne1; ligne <= r.ligne2; ligne++) for (let col = r.col1; col <= r.col2; col++) yield { col, ligne };
}
