// Classeur de Boulier : feuilles, cellules (ce qui a été saisi et la mise en forme), largeurs des colonnes, règles de
// mise en forme conditionnelle, filtre et graphiques. Les valeurs calculées ne sont pas gardées : calcul.ts les
// recalcule à partir des saisies.

import { adresse, cellulesDe, lirePlage, type Rectangle } from './adresses';
import { decaler } from './formules';

export type Format = 'standard' | 'nombre' | 'pourcent' | 'euro' | 'date' | 'texte';
export type Alignement = 'gauche' | 'centre' | 'droite';

export type Style = {
  gras?: boolean;
  italique?: boolean;
  souligne?: boolean;
  couleur?: string;
  fond?: string;
  align?: Alignement;
  format?: Format;
  decimales?: number;
  bordure?: boolean;
};

export type Cellule = { s: string; st?: Style };

export type Condition = 'sup' | 'supEgal' | 'inf' | 'infEgal' | 'egal' | 'diff' | 'entre' | 'contient';
export const CONDITIONS: Record<Condition, string> = {
  sup: 'supérieure à',
  supEgal: 'supérieure ou égale à',
  inf: 'inférieure à',
  infEgal: 'inférieure ou égale à',
  egal: 'égale à',
  diff: 'différente de',
  entre: 'comprise entre',
  contient: 'contient le texte',
};

export type StyleRegle = { fond?: string; couleur?: string; gras?: boolean };
export type RegleMFC = { id: string; plage: string; condition: Condition; valeur: string; valeur2?: string; style: StyleRegle };

export type TypeGraphique = 'colonnes' | 'barres' | 'courbe' | 'secteurs' | 'nuage';
export const TYPES_GRAPHIQUE: Record<TypeGraphique, string> = {
  colonnes: 'Histogramme (colonnes)',
  barres: 'Barres',
  courbe: 'Courbe',
  secteurs: 'Secteurs',
  nuage: 'Nuage de points',
};
export type Graphique = {
  id: string;
  type: TypeGraphique;
  /** Première colonne : les étiquettes ; première ligne : le nom de chaque série. */
  plage: string;
  titre: string;
  legende: boolean;
  /** Position sur la feuille, en pixels depuis le coin de la cellule A1. */
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
};

/** Filtre sur une plage dont la première ligne porte les en-têtes : valeurs masquées de chaque colonne. */
export type Filtre = { plage: string; masques: Record<number, string[]> };

export type Feuille = {
  id: string;
  nom: string;
  cellules: Record<string, Cellule>;
  largeurs: Record<number, number>;
  regles: RegleMFC[];
  filtre: Filtre | null;
  graphiques: Graphique[];
};

export type Classeur = { feuilles: Feuille[]; active: number };

export const LARGEUR_COLONNE = 96;
export const HAUTEUR_LIGNE = 26;

let compteur = 0;
export const identifiant = (prefixe: string) => `${prefixe}${Date.now().toString(36)}${(compteur++).toString(36)}`;

export function feuilleVide(nom: string): Feuille {
  return { id: identifiant('f'), nom, cellules: {}, largeurs: {}, regles: [], filtre: null, graphiques: [] };
}

export function classeurVide(): Classeur {
  return { feuilles: [feuilleVide('Feuille1')], active: 0 };
}

export const copie = <T>(x: T): T => structuredClone(x);

/**
 * Classeur écrit en quelques lignes, pour les missions et les tests : chaque clé est une adresse, chaque valeur la
 * saisie (texte, nombre ou formule).
 */
export function feuilleDepuis(nom: string, contenu: Record<string, string | number>, largeurs: Record<number, number> = {}): Feuille {
  const feuille = feuilleVide(nom);
  for (const [cle, valeur] of Object.entries(contenu)) {
    feuille.cellules[cle.toUpperCase()] = { s: typeof valeur === 'number' ? String(valeur).replace('.', ',') : valeur };
  }
  feuille.largeurs = { ...largeurs };
  return feuille;
}

/** Tableau à deux dimensions posé à partir d'une cellule : lignes de valeurs. */
export function poserTableau(feuille: Feuille, depart: string, lignes: Array<Array<string | number | null>>) {
  const r = lirePlage(depart)!;
  lignes.forEach((ligne, i) =>
    ligne.forEach((valeur, j) => {
      if (valeur === null) return;
      const cle = adresse(r.col1 + j, r.ligne1 + i);
      feuille.cellules[cle] = { ...feuille.cellules[cle], s: typeof valeur === 'number' ? String(valeur).replace('.', ',') : valeur };
    }),
  );
}

export const saisie = (feuille: Feuille, cle: string) => feuille.cellules[cle]?.s ?? '';

export function ecrire(feuille: Feuille, cle: string, texte: string) {
  const avant = feuille.cellules[cle];
  if (texte === '' && !avant?.st) delete feuille.cellules[cle];
  else feuille.cellules[cle] = { ...avant, s: texte };
}

export function styler(feuille: Feuille, r: Rectangle, modifier: (st: Style) => Style) {
  for (const { col, ligne } of cellulesDe(r)) {
    const cle = adresse(col, ligne);
    const avant = feuille.cellules[cle] ?? { s: '' };
    const st = modifier({ ...avant.st });
    for (const k of Object.keys(st) as Array<keyof Style>) if (st[k] === undefined || st[k] === false) delete st[k];
    const cellule: Cellule = { s: avant.s };
    if (Object.keys(st).length) cellule.st = st;
    if (cellule.s === '' && !cellule.st) delete feuille.cellules[cle];
    else feuille.cellules[cle] = cellule;
  }
}

/** Dernière ligne et dernière colonne remplies (−1 si la feuille est vide). */
export function etendue(feuille: Feuille): { col: number; ligne: number } {
  let col = -1;
  let ligne = -1;
  for (const cle of Object.keys(feuille.cellules)) {
    if (feuille.cellules[cle].s === '') continue;
    const m = /^([A-Z]+)(\d+)$/.exec(cle)!;
    const c = m[1].length === 1 ? m[1].charCodeAt(0) - 65 : (m[1].charCodeAt(0) - 64) * 26 + m[1].charCodeAt(1) - 65;
    col = Math.max(col, c);
    ligne = Math.max(ligne, Number(m[2]) - 1);
  }
  return { col, ligne };
}

/**
 * Recopie de la source vers la cible (poignée, ou coller) : la source se répète, et ses formules se décalent selon
 * la place de chaque copie. Deux nombres ou plus en progression régulière (1, 2 ou 5, 10) continuent la suite.
 */
export function recopier(feuille: Feuille, source: Rectangle, cible: Rectangle) {
  const hauteur = source.ligne2 - source.ligne1 + 1;
  const largeur = source.col2 - source.col1 + 1;
  const cellules = feuille.cellules;
  const lire = (col: number, ligne: number) => cellules[adresse(col, ligne)];
  const suite = (valeurs: Array<Cellule | undefined>): number[] | null => {
    if (valeurs.length < 2) return null;
    const nombres = valeurs.map((c) => (c && /^-?\d+(,\d+)?$/.test(c.s) ? Number(c.s.replace(',', '.')) : NaN));
    if (nombres.some(Number.isNaN)) return null;
    const pas = nombres[1] - nombres[0];
    return nombres.every((n, i) => i === 0 || Math.abs(n - nombres[i - 1] - pas) < 1e-9) ? [nombres[nombres.length - 1], pas] : null;
  };
  const verticale = cible.col1 === source.col1 && cible.col2 === source.col2;
  for (const { col, ligne } of cellulesDe(cible)) {
    if (col >= source.col1 && col <= source.col2 && ligne >= source.ligne1 && ligne <= source.ligne2) continue;
    const decalLignes = ligne - source.ligne1;
    const decalCols = col - source.col1;
    const srcLigne = source.ligne1 + (((decalLignes % hauteur) + hauteur) % hauteur);
    const srcCol = source.col1 + (((decalCols % largeur) + largeur) % largeur);
    const origine = lire(srcCol, srcLigne);
    // Suite de nombres le long de la recopie.
    const serie = verticale
      ? suite(Array.from({ length: hauteur }, (_, i) => lire(col, source.ligne1 + i)))
      : suite(Array.from({ length: largeur }, (_, i) => lire(source.col1 + i, ligne)));
    const cle = adresse(col, ligne);
    if (serie) {
      const [dernier, pas] = serie;
      const rang = verticale ? ligne - source.ligne2 : col - source.col2;
      const valeur = Math.round((dernier + pas * rang) * 1e9) / 1e9;
      cellules[cle] = { ...(origine?.st ? { st: { ...origine.st } } : {}), s: String(valeur).replace('.', ',') };
      continue;
    }
    if (!origine) {
      delete cellules[cle];
      continue;
    }
    const texte = decaler(origine.s, ligne - srcLigne, col - srcCol);
    cellules[cle] = { s: texte, ...(origine.st ? { st: { ...origine.st } } : {}) };
  }
}
