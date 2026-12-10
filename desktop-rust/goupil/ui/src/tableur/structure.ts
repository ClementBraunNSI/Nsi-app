// Insérer ou supprimer des lignes et des colonnes. Les cellules se déplacent, et tout ce qui les désigne suit : les
// formules de toutes les feuilles (une plage qui contient l'endroit inséré s'agrandit, une cellule supprimée devient
// #REF!), les règles de mise en forme conditionnelle, le filtre, les graphiques et la largeur des colonnes.

import { adresse, colonne, COLONNES_MAX, lettres, LIGNES_MAX, lirePlage, textePlage } from './adresses';
import type { Classeur, Feuille } from './classeur';
import { jetons, type Jeton } from './formules';

export type Axe = 'ligne' | 'col';
/** `n` > 0 : n lignes (ou colonnes) insérées avant `debut` ; `n` < 0 : −n supprimées à partir de `debut`. */
export type Changement = { axe: Axe; debut: number; n: number };

const MAX = { ligne: LIGNES_MAX, col: COLONNES_MAX };

function index(i: number, c: Changement): number | null {
  if (c.n > 0) return i >= c.debut ? i + c.n : i;
  const fin = c.debut - c.n - 1;
  if (i < c.debut) return i;
  return i > fin ? i + c.n : null;
}

function bornes(i1: number, i2: number, c: Changement): [number, number] | null {
  if (c.n > 0) return [i1 >= c.debut ? i1 + c.n : i1, i2 >= c.debut ? i2 + c.n : i2];
  const fin = c.debut - c.n - 1;
  const a = i1 < c.debut ? i1 : i1 > fin ? i1 + c.n : c.debut;
  const b = i2 < c.debut ? i2 : i2 > fin ? i2 + c.n : c.debut - 1;
  return b < a ? null : [a, b];
}

const citer = (nom: string) => (/^[A-Za-zÀ-ÖØ-öø-ÿ_][\wÀ-ÖØ-öø-ÿ.]*$/.test(nom) ? nom : `'${nom.replace(/'/g, "''")}'`);
type RefJ = Extract<Jeton, { t: 'ref' }>;
const ecrireRef = (j: RefJ, col: number, ligne: number) => `${j.colAbs ? '$' : ''}${lettres(col)}${j.ligneAbs ? '$' : ''}${ligne + 1}`;

/**
 * Formule réécrite après le changement. `ici` : feuille de la formule ; `cible` : feuille où les lignes ou colonnes
 * changent. Seules les références vers la feuille cible bougent.
 */
export function reecrire(saisie: string, ici: string, cible: string, c: Changement): string {
  if (!saisie.startsWith('=')) return saisie;
  let liste: Jeton[];
  try {
    liste = jetons(saisie.slice(1));
  } catch {
    return saisie;
  }
  const vise = (feuille: string | null) => (feuille ?? ici).toLowerCase() === cible.toLowerCase();
  let resultat = '';
  let curseur = 0;
  const remplacer = (debut: number, fin: number, texte: string) => {
    resultat += saisie.slice(curseur, debut) + texte;
    curseur = fin;
  };
  for (let i = 0; i < liste.length; i++) {
    const j = liste[i];
    const deux = liste[i + 1];
    const k = liste[i + 2];
    const prefixe = (feuille: string | null) => (feuille !== null ? `${citer(feuille)}!` : '');
    if (j.t === 'ref' && deux?.t === 'op' && deux.v === ':' && k?.t === 'ref') {
      i += 2;
      if (!vise(j.feuille)) continue;
      const [a1, a2] = c.axe === 'ligne' ? [j.ligne, k.ligne] : [j.col, k.col];
      const inverse = a1 > a2;
      const b = bornes(Math.min(a1, a2), Math.max(a1, a2), c);
      if (!b || b[1] >= MAX[c.axe]) {
        remplacer(j.debut, k.fin, '#REF!');
        continue;
      }
      const [n1, n2] = inverse ? [b[1], b[0]] : b;
      const texte =
        c.axe === 'ligne'
          ? `${prefixe(j.feuille)}${ecrireRef(j, j.col, n1)}:${ecrireRef(k, k.col, n2)}`
          : `${prefixe(j.feuille)}${ecrireRef(j, n1, j.ligne)}:${ecrireRef(k, n2, k.ligne)}`;
      remplacer(j.debut, k.fin, texte);
      continue;
    }
    if (j.t === 'ref') {
      if (!vise(j.feuille)) continue;
      const n = index(c.axe === 'ligne' ? j.ligne : j.col, c);
      if (n === null || n >= MAX[c.axe]) remplacer(j.debut, j.fin, '#REF!');
      else remplacer(j.debut, j.fin, prefixe(j.feuille) + (c.axe === 'ligne' ? ecrireRef(j, j.col, n) : ecrireRef(j, n, j.ligne)));
      continue;
    }
    // Colonnes entières « B:D » : la seconde colonne est lue comme un nom par le découpage.
    if (j.t === 'colonnes' && deux?.t === 'op' && deux.v === ':' && k && (k.t === 'colonnes' || (k.t === 'nom' && /^\$?[A-Za-z]{1,2}$/.test(k.v)))) {
      i += 2;
      if (c.axe !== 'col' || !vise(j.feuille)) continue;
      const col2 = k.t === 'colonnes' ? k.col : colonne(k.v.replace('$', ''));
      const abs2 = k.t === 'colonnes' ? k.colAbs : k.v.startsWith('$');
      const b = bornes(Math.min(j.col, col2), Math.max(j.col, col2), c);
      if (!b || b[1] >= COLONNES_MAX) remplacer(j.debut, k.fin, '#REF!');
      else remplacer(j.debut, k.fin, `${prefixe(j.feuille)}${j.colAbs ? '$' : ''}${lettres(b[0])}:${abs2 ? '$' : ''}${lettres(b[1])}`);
    }
  }
  return resultat + saisie.slice(curseur);
}

/** Plage écrite (règle, filtre, graphique) après le changement ; null si elle a disparu. */
function plageApres(texte: string, c: Changement): string | null {
  const r = lirePlage(texte);
  if (!r) return texte;
  const b = c.axe === 'ligne' ? bornes(r.ligne1, r.ligne2, c) : bornes(r.col1, r.col2, c);
  if (!b || b[1] >= MAX[c.axe]) return null;
  return textePlage(c.axe === 'ligne' ? { ...r, ligne1: b[0], ligne2: b[1] } : { ...r, col1: b[0], col2: b[1] });
}

/** Applique le changement à la feuille `f` du classeur (modifié sur place : à appeler sur une copie). */
export function changerStructure(classeur: Classeur, f: number, c: Changement) {
  const feuille = classeur.feuilles[f];
  // Formules de toutes les feuilles.
  for (const fe of classeur.feuilles) for (const cellule of Object.values(fe.cellules)) cellule.s = reecrire(cellule.s, fe.nom, feuille.nom, c);
  // Cellules déplacées.
  const cellules: Feuille['cellules'] = {};
  for (const [cle, cellule] of Object.entries(feuille.cellules)) {
    const m = /^([A-Z]+)(\d+)$/.exec(cle)!;
    const col = colonne(m[1]);
    const ligne = Number(m[2]) - 1;
    const n = index(c.axe === 'ligne' ? ligne : col, c);
    if (n === null || n >= MAX[c.axe]) continue;
    cellules[c.axe === 'ligne' ? adresse(col, n) : adresse(n, ligne)] = cellule;
  }
  feuille.cellules = cellules;
  if (c.axe === 'col') {
    const largeurs: Record<number, number> = {};
    for (const [col, l] of Object.entries(feuille.largeurs)) {
      const n = index(Number(col), c);
      if (n !== null && n < COLONNES_MAX) largeurs[n] = l;
    }
    feuille.largeurs = largeurs;
  }
  feuille.regles = feuille.regles.flatMap((r) => {
    const plage = plageApres(r.plage, c);
    return plage ? [{ ...r, plage }] : [];
  });
  if (feuille.filtre) {
    const plage = plageApres(feuille.filtre.plage, c);
    const avant = lirePlage(feuille.filtre.plage);
    if (!plage || !avant) feuille.filtre = null;
    else if (c.axe === 'col') {
      // Les colonnes filtrées sont repérées par leur numéro : elles suivent aussi.
      const masques: Record<number, string[]> = {};
      for (const [col, valeurs] of Object.entries(feuille.filtre.masques)) {
        const n = index(Number(col), c);
        if (n !== null) masques[n] = valeurs;
      }
      feuille.filtre = { plage, masques };
    } else feuille.filtre = { ...feuille.filtre, plage };
  }
  feuille.graphiques = feuille.graphiques.map((g) => ({ ...g, plage: plageApres(g.plage, c) ?? g.plage }));
}
