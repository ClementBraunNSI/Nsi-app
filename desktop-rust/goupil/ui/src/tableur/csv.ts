// Fichiers CSV : les données ouvertes (data.gouv.fr, INSEE…) et l'échange avec tout logiciel. À l'ouverture, le
// séparateur (« ; », « , » ou tabulation) est reconnu et les nombres écrits à l'anglaise (« 12.5 ») deviennent des
// nombres. À l'enregistrement : « ; » et virgule décimale, comme Excel en français, encodage UTF-8.

import { adresse, COLONNES_MAX, LIGNES_MAX } from './adresses';
import { Calcul } from './calcul';
import { etendue, feuilleVide, type Classeur, type Feuille } from './classeur';
import { afficher, interpreter } from './format';

function separateur(texte: string): string {
  const lignes = texte.split(/\r?\n/).slice(0, 20);
  const compte = (sep: string) =>
    lignes.map((l) => {
      let n = 0;
      let guillemets = false;
      for (const c of l) {
        if (c === '"') guillemets = !guillemets;
        else if (c === sep && !guillemets) n++;
      }
      return n;
    });
  let meilleur = ';';
  let score = -1;
  for (const sep of [';', '\t', ',']) {
    const n = compte(sep).filter((x, i, t) => x > 0 && x === t[0]).length;
    if (n > score) {
      score = n;
      meilleur = sep;
    }
  }
  return meilleur;
}

export function lignesCsv(texte: string, sep = separateur(texte)): string[][] {
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let champ = '';
  let guillemets = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (guillemets) {
      if (c === '"' && texte[i + 1] === '"') {
        champ += '"';
        i++;
      } else if (c === '"') guillemets = false;
      else champ += c;
    } else if (c === '"' && champ === '') guillemets = true;
    else if (c === sep) {
      ligne.push(champ);
      champ = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texte[i + 1] === '\n') i++;
      ligne.push(champ);
      lignes.push(ligne);
      ligne = [];
      champ = '';
    } else champ += c;
  }
  if (champ !== '' || ligne.length) {
    ligne.push(champ);
    lignes.push(ligne);
  }
  return lignes;
}

export function lireCsv(texte: string, nom: string): { classeur: Classeur; avertissements: string[] } {
  const propre = texte.replace(/^﻿/, '');
  const sep = separateur(propre);
  const lignes = lignesCsv(propre, sep);
  const feuille: Feuille = feuilleVide(nom.slice(0, 31) || 'Données');
  const avertissements: string[] = [];
  if (lignes.length > LIGNES_MAX) avertissements.push(`Le fichier compte ${lignes.length} lignes : seules les ${LIGNES_MAX} premières sont ouvertes.`);
  if (lignes.some((l) => l.length > COLONNES_MAX)) avertissements.push(`Seules les ${COLONNES_MAX} premières colonnes sont ouvertes.`);
  lignes.slice(0, LIGNES_MAX).forEach((ligne, l) =>
    ligne.slice(0, COLONNES_MAX).forEach((brut, c) => {
      let s = brut.trim();
      if (s === '') return;
      // Nombre à l'anglaise dans un fichier séparé par des virgules ou des tabulations.
      if (sep !== ';' && /^-?\d+\.\d+$/.test(s)) s = s.replace('.', ',');
      // Un texte qui commence par « = » reste un texte (pas de formule cachée dans des données).
      if (s.startsWith('=') || (typeof interpreter(s).valeur !== 'string' && /^0\d/.test(s))) s = `'${s}`;
      feuille.cellules[adresse(c, l)] = { s };
    }),
  );
  // Première ligne en gras : ce sont les en-têtes (descripteurs) dans un fichier de données.
  const premiere = lignes[0] ?? [];
  if (lignes.length > 1 && premiere.every((x) => typeof interpreter(x.trim()).valeur === 'string' || x.trim() === ''))
    premiere.forEach((_, c) => {
      const cellule = feuille.cellules[adresse(c, 0)];
      if (cellule) cellule.st = { gras: true };
    });
  for (let c = 0; c < Math.min(COLONNES_MAX, Math.max(0, ...lignes.slice(0, 200).map((l) => l.length))); c++) {
    const plusLong = Math.max(...lignes.slice(0, 200).map((l) => (l[c] ?? '').trim().length));
    feuille.largeurs[c] = Math.min(320, Math.max(72, plusLong * 8 + 18));
  }
  return { classeur: { feuilles: [feuille], active: 0 }, avertissements };
}

/** Feuille active en CSV : les valeurs affichées (pas les formules), séparées par « ; ». */
export function ecrireCsv(classeur: Classeur): string {
  const calcul = new Calcul(classeur);
  const f = classeur.active;
  const feuille = classeur.feuilles[f];
  const { col, ligne } = etendue(feuille);
  const lignes: string[] = [];
  for (let l = 0; l <= ligne; l++) {
    const champs: string[] = [];
    for (let c = 0; c <= col; c++) {
      const t = afficher(calcul.valeur(f, c, l), feuille.cellules[adresse(c, l)]?.st).replace(/[  ]/g, (x) => (x === ' ' ? '' : ' '));
      champs.push(/[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
    }
    lignes.push(champs.join(';'));
  }
  return '﻿' + lignes.join('\r\n') + '\r\n';
}
