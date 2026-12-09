// Saisie et affichage des valeurs, à la française : « 12,5 », « 1 250 », « 15 % », « 12,00 € », « 09/12/2026 ».

import type { Style } from './classeur';

export type CodeErreur = '#DIV/0!' | '#VALEUR!' | '#REF!' | '#NOM?' | '#N/A' | '#NOMBRE!' | '#CIRC!';
export type Erreur = { erreur: CodeErreur; explication: string; origine?: string };
export type Valeur = number | string | boolean | Erreur | null;

export const estErreur = (v: unknown): v is Erreur => typeof v === 'object' && v !== null && 'erreur' in v;

/** Ce qu'une saisie sans « = » représente, et le format qu'elle suggère (« 15 % » → pourcentage). */
export function interpreter(texte: string): { valeur: Valeur; format?: Style['format'] } {
  if (texte === '') return { valeur: null };
  if (texte.startsWith("'")) return { valeur: texte.slice(1) };
  const net = texte.trim().replace(/[   ]/g, '');
  if (/^[+-]?(\d+([,.]\d+)?|[,.]\d+)([eE][+-]?\d+)?$/.test(net)) return { valeur: Number(net.replace(',', '.')) };
  // Nombre avec séparateur de milliers « 1 250,5 » : les espaces ont été retirées ci-dessus.
  const pourcent = /^([+-]?\d+([,.]\d+)?)%$/.exec(net);
  if (pourcent) return { valeur: Number(pourcent[1].replace(',', '.')) / 100, format: 'pourcent' };
  const euro = /^([+-]?\d+([,.]\d+)?)€$/.exec(net) ?? /^€([+-]?\d+([,.]\d+)?)$/.exec(net);
  if (euro) return { valeur: Number(euro[1].replace(',', '.')), format: 'euro' };
  const date = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(net);
  if (date) {
    const jour = Number(date[1]);
    const mois = Number(date[2]);
    const annee = date[3].length === 2 ? 2000 + Number(date[3]) : Number(date[3]);
    if (mois >= 1 && mois <= 12 && jour >= 1 && jour <= 31) return { valeur: versSerie(annee, mois, jour), format: 'date' };
  }
  const majuscules = texte.trim().toUpperCase();
  if (majuscules === 'VRAI') return { valeur: true };
  if (majuscules === 'FAUX') return { valeur: false };
  return { valeur: texte };
}

const ORIGINE = Date.UTC(1899, 11, 30);
export const versSerie = (annee: number, mois: number, jour: number) => (Date.UTC(annee, mois - 1, jour) - ORIGINE) / 86_400_000;
export function depuisSerie(serie: number): Date {
  return new Date(ORIGINE + Math.floor(serie) * 86_400_000);
}

const deuxChiffres = (n: number) => String(n).padStart(2, '0');

function grouper(entier: string): string {
  return entier.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** Nombre écrit à la française avec un nombre fixe de décimales et les milliers séparés. */
export function nombreFixe(n: number, decimales: number, milliers = true): string {
  const signe = n < 0 ? '-' : '';
  const [entier, fraction] = Math.abs(n).toFixed(decimales).split('.');
  const partieEntiere = milliers ? grouper(entier) : entier;
  return signe + partieEntiere + (fraction ? `,${fraction}` : '');
}

/** Nombre en format « standard » : jusqu'à 10 chiffres significatifs, sans zéros inutiles. */
export function nombreStandard(n: number): string {
  if (!Number.isFinite(n)) return '#NOMBRE!';
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n);
  const abs = Math.abs(n);
  if (abs !== 0 && (abs >= 1e11 || abs < 1e-9)) return n.toExponential(4).replace('.', ',').replace(/0+e/, 'e').replace(',e', 'e').toUpperCase();
  const texte = Number(n.toPrecision(10)).toString();
  return texte.replace('.', ',');
}

export function afficher(valeur: Valeur, style?: Style): string {
  if (valeur === null) return '';
  if (estErreur(valeur)) return valeur.erreur;
  if (typeof valeur === 'boolean') return valeur ? 'VRAI' : 'FAUX';
  if (typeof valeur === 'string') return valeur;
  const format = style?.format ?? 'standard';
  const decimales = style?.decimales;
  switch (format) {
    case 'nombre':
      return nombreFixe(valeur, decimales ?? 2);
    case 'pourcent':
      return `${nombreFixe(valeur * 100, decimales ?? 0)} %`;
    case 'euro':
      return `${nombreFixe(valeur, decimales ?? 2)} €`;
    case 'date': {
      const d = depuisSerie(valeur);
      return `${deuxChiffres(d.getUTCDate())}/${deuxChiffres(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
    }
    default:
      return decimales === undefined ? nombreStandard(valeur) : nombreFixe(valeur, decimales, false);
  }
}

/** Valeur d'une cellule telle qu'elle s'écrit dans une autre formule ou après « & ». */
export function enTexte(valeur: Valeur): string {
  if (valeur === null) return '';
  if (typeof valeur === 'number') return nombreStandard(valeur);
  if (typeof valeur === 'boolean') return valeur ? 'VRAI' : 'FAUX';
  if (estErreur(valeur)) return valeur.erreur;
  return valeur;
}
