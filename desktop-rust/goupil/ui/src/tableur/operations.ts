// Tri, filtre, mise en forme conditionnelle et données des graphiques : tout ce qui lit les valeurs calculées.

import { adresse, cellulesDe, lirePlage, type Rectangle } from './adresses';
import { comparer, Calcul } from './calcul';
import type { Cellule, Feuille, Graphique, RegleMFC, StyleRegle } from './classeur';
import { afficher, estErreur, interpreter, type Valeur } from './format';
import { decaler } from './formules';

export type CleTri = { col: number; croissant: boolean };

/** Ordre de tri : vides toujours en bas, erreurs juste avant. */
function ordre(a: Valeur, b: Valeur, croissant: boolean): number {
  const vide = (v: Valeur) => v === null || v === '';
  if (vide(a) || vide(b)) return vide(a) === vide(b) ? 0 : vide(a) ? 1 : -1;
  if (estErreur(a) || estErreur(b)) return estErreur(a) === estErreur(b) ? 0 : estErreur(a) ? 1 : -1;
  const d = comparer(a, b);
  return croissant ? d : -d;
}

/**
 * Trie les lignes de la plage (sans la ligne d'en-tête si `enTete`). Les lignes se déplacent entières dans la plage ;
 * les formules suivent leur ligne, et leurs références relatives se décalent comme à la recopie.
 */
export function trier(feuille: Feuille, f: number, calcul: Calcul, plage: Rectangle, cles: CleTri[], enTete: boolean) {
  const debut = plage.ligne1 + (enTete ? 1 : 0);
  const lignes: Array<{ origine: number; cellules: Array<Cellule | undefined>; cles: Valeur[] }> = [];
  for (let l = debut; l <= plage.ligne2; l++) {
    const cellules: Array<Cellule | undefined> = [];
    for (let c = plage.col1; c <= plage.col2; c++) cellules.push(feuille.cellules[adresse(c, l)]);
    lignes.push({ origine: l, cellules, cles: cles.map((k) => calcul.valeur(f, k.col, l)) });
  }
  lignes.sort((a, b) => {
    for (let i = 0; i < cles.length; i++) {
      const d = ordre(a.cles[i], b.cles[i], cles[i].croissant);
      if (d) return d;
    }
    return a.origine - b.origine;
  });
  lignes.forEach((ligne, i) => {
    const l = debut + i;
    ligne.cellules.forEach((cellule, j) => {
      const cle = adresse(plage.col1 + j, l);
      if (!cellule) delete feuille.cellules[cle];
      else feuille.cellules[cle] = { ...cellule, s: decaler(cellule.s, l - ligne.origine, 0) };
    });
  });
}

/** Texte d'une cellule tel que le filtre le propose (« (vide) » pour une cellule vide). */
export function texteFiltre(v: Valeur, cellule?: Cellule): string {
  const t = afficher(v, cellule?.st);
  return t === '' ? '(vide)' : t;
}

/** Lignes masquées par le filtre de la feuille. */
export function lignesMasquees(feuille: Feuille, f: number, calcul: Calcul): Set<number> {
  const masquees = new Set<number>();
  const filtre = feuille.filtre;
  if (!filtre) return masquees;
  const plage = lirePlage(filtre.plage);
  if (!plage) return masquees;
  for (let l = plage.ligne1 + 1; l <= plage.ligne2; l++) {
    for (const [col, valeurs] of Object.entries(filtre.masques)) {
      if (!valeurs.length) continue;
      const c = Number(col);
      const texte = texteFiltre(calcul.valeur(f, c, l), feuille.cellules[adresse(c, l)]);
      if (valeurs.includes(texte)) {
        masquees.add(l);
        break;
      }
    }
  }
  return masquees;
}

/** Valeurs différentes d'une colonne de la plage filtrée, dans l'ordre du tri croissant. */
export function valeursColonne(feuille: Feuille, f: number, calcul: Calcul, plage: Rectangle, col: number): string[] {
  const vues = new Map<string, Valeur>();
  for (let l = plage.ligne1 + 1; l <= plage.ligne2; l++) {
    const v = calcul.valeur(f, col, l);
    const t = texteFiltre(v, feuille.cellules[adresse(col, l)]);
    if (!vues.has(t)) vues.set(t, v);
  }
  return [...vues.entries()].sort((a, b) => ordre(a[1], b[1], true)).map(([t]) => t);
}

/**
 * Plage d'un tableau autour d'une cellule : les cellules remplies qui se touchent (comme Ctrl+A dans un tableur).
 * Sert au tri et au filtre quand une seule cellule est sélectionnée.
 */
export function zoneAutour(feuille: Feuille, col: number, ligne: number): Rectangle {
  const rempli = (c: number, l: number) => c >= 0 && l >= 0 && (feuille.cellules[adresse(c, l)]?.s ?? '') !== '';
  const r = { col1: col, ligne1: ligne, col2: col, ligne2: ligne };
  let change = true;
  while (change) {
    change = false;
    const bord = (c: number, l: number) => rempli(c, l);
    if (r.ligne1 > 0 && [...Array(r.col2 - r.col1 + 1).keys()].some((i) => bord(r.col1 + i, r.ligne1 - 1))) (r.ligne1--, (change = true));
    if ([...Array(r.col2 - r.col1 + 1).keys()].some((i) => bord(r.col1 + i, r.ligne2 + 1))) (r.ligne2++, (change = true));
    if (r.col1 > 0 && [...Array(r.ligne2 - r.ligne1 + 1).keys()].some((i) => bord(r.col1 - 1, r.ligne1 + i))) (r.col1--, (change = true));
    if ([...Array(r.ligne2 - r.ligne1 + 1).keys()].some((i) => bord(r.col2 + 1, r.ligne1 + i))) (r.col2++, (change = true));
    if (r.ligne2 - r.ligne1 > 2000 || r.col2 - r.col1 > 60) break;
  }
  return r;
}

function nombreRegle(texte: string): number | string {
  const v = interpreter(texte.trim()).valeur;
  return typeof v === 'number' ? v : texte.trim();
}

/** La valeur remplit-elle la condition de la règle ? */
export function regleVraie(regle: RegleMFC, v: Valeur): boolean {
  if (v === null || v === '' || estErreur(v)) return false;
  if (regle.condition === 'contient') return String(afficher(v)).toLowerCase().includes(regle.valeur.trim().toLowerCase());
  const a = nombreRegle(regle.valeur);
  try {
    if (regle.condition === 'entre') {
      const b = nombreRegle(regle.valeur2 ?? '');
      const [bas, haut] = comparer(a, b) <= 0 ? [a, b] : [b, a];
      return comparer(v, bas) >= 0 && comparer(v, haut) <= 0;
    }
    if (typeof a === 'number' && typeof v !== 'number') return regle.condition === 'diff';
    const d = comparer(v, a);
    switch (regle.condition) {
      case 'sup':
        return d > 0;
      case 'supEgal':
        return d >= 0;
      case 'inf':
        return d < 0;
      case 'infEgal':
        return d <= 0;
      case 'egal':
        return d === 0;
      default:
        return d !== 0;
    }
  } catch {
    return false;
  }
}

/** Mise en forme conditionnelle de chaque cellule concernée (la première règle vraie l'emporte). */
export function stylesConditionnels(feuille: Feuille, f: number, calcul: Calcul): Map<string, StyleRegle> {
  const styles = new Map<string, StyleRegle>();
  for (const regle of feuille.regles) {
    const plage = lirePlage(regle.plage);
    if (!plage) continue;
    for (const { col, ligne } of cellulesDe(plage)) {
      const cle = adresse(col, ligne);
      if (styles.has(cle)) continue;
      if (regleVraie(regle, calcul.valeur(f, col, ligne))) styles.set(cle, regle.style);
    }
  }
  return styles;
}

export type DonneesGraphique = { etiquettes: string[]; series: Array<{ nom: string; valeurs: Array<number | null> }> };

/**
 * Données d'un graphique : la première colonne donne les étiquettes, chaque colonne suivante une série, dont le nom
 * est dans la première ligne si elle contient du texte. Une seule colonne : une série sans étiquettes.
 */
export function donneesGraphique(feuille: Feuille, f: number, calcul: Calcul, graphique: Graphique): DonneesGraphique | null {
  const plage = lirePlage(graphique.plage);
  if (!plage) return null;
  const masquees = lignesMasquees(feuille, f, calcul);
  const v = (c: number, l: number) => calcul.valeur(f, c, l);
  const premiereLigneTexte = [...Array(plage.col2 - plage.col1 + 1).keys()].some((i) => typeof v(plage.col1 + i, plage.ligne1) === 'string') && plage.ligne2 > plage.ligne1;
  const colonneEtiquettes = plage.col2 > plage.col1;
  const ligneDebut = plage.ligne1 + (premiereLigneTexte ? 1 : 0);
  const colDebut = plage.col1 + (colonneEtiquettes ? 1 : 0);
  const etiquettes: string[] = [];
  const lignes: number[] = [];
  for (let l = ligneDebut; l <= plage.ligne2; l++) {
    if (masquees.has(l)) continue;
    lignes.push(l);
    etiquettes.push(colonneEtiquettes ? afficher(v(plage.col1, l), feuille.cellules[adresse(plage.col1, l)]?.st) : String(l - ligneDebut + 1));
  }
  const series = [];
  for (let c = colDebut; c <= plage.col2; c++) {
    const nom = (premiereLigneTexte && afficher(v(c, plage.ligne1))) || `Série ${c - colDebut + 1}`;
    series.push({ nom, valeurs: lignes.map((l) => (typeof v(c, l) === 'number' ? (v(c, l) as number) : null)) });
  }
  return { etiquettes, series };
}
