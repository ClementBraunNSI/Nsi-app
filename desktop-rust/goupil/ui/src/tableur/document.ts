// Classeur ↔ fichiers : ouverture (.goupil, .xlsx, .csv), enregistrement dans chaque format, page à imprimer.

import { lireGoupil, ecrireGoupil, extension } from '../commun/fichier';
import type { TypeFichier } from '../commun/api';
import { adresse, lettres } from './adresses';
import { Calcul } from './calcul';
import { etendue, feuilleVide, HAUTEUR_LIGNE, LARGEUR_COLONNE, type Classeur, type Feuille } from './classeur';
import { lireCsv, ecrireCsv } from './csv';
import { afficher, estErreur } from './format';
import { STYLE_GRAPHIQUES_IMPRESSION } from './Graphique';
import { lignesMasquees, stylesConditionnels } from './operations';
import { lireXlsx, ecrireXlsx } from './xlsx';

export type Ouverture = { classeur: Classeur; type: TypeFichier; avertissements: string[] };

/** Texte d'un fichier CSV : UTF-8, ou l'encodage des anciens logiciels de Windows. */
export function texteDe(octets: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(octets);
  } catch {
    return new TextDecoder('windows-1252').decode(octets);
  }
}

/** Contenu d'un .goupil de tableur, contrôlé : un fichier abîmé ne doit pas casser l'application. */
export function classeurDepuis(contenu: unknown): Classeur {
  const brut = contenu as Partial<Classeur> | null;
  if (!brut || !Array.isArray(brut.feuilles) || !brut.feuilles.length) throw new Error('Ce classeur est vide ou abîmé.');
  const feuilles: Feuille[] = brut.feuilles.map((f, i) => {
    const vide = feuilleVide(typeof f?.nom === 'string' && f.nom ? f.nom : `Feuille${i + 1}`);
    const cellules: Feuille['cellules'] = {};
    for (const [cle, cellule] of Object.entries(f?.cellules ?? {})) {
      if (!/^[A-Z]{1,2}\d{1,4}$/.test(cle) || typeof cellule?.s !== 'string') continue;
      cellules[cle] = cellule.st && typeof cellule.st === 'object' ? { s: cellule.s, st: cellule.st } : { s: cellule.s };
    }
    return {
      ...vide,
      id: typeof f?.id === 'string' ? f.id : vide.id,
      cellules,
      largeurs: f?.largeurs && typeof f.largeurs === 'object' ? f.largeurs : {},
      regles: Array.isArray(f?.regles) ? f.regles : [],
      filtre: f?.filtre && typeof f.filtre.plage === 'string' ? f.filtre : null,
      graphiques: Array.isArray(f?.graphiques) ? f.graphiques : [],
    };
  });
  const active = Number.isInteger(brut.active) && brut.active! >= 0 && brut.active! < feuilles.length ? brut.active! : 0;
  return { feuilles, active };
}

/** Ouvre un fichier de tableur. Les autres modules de Goupil lèvent une erreur explicite (voir App). */
export function ouvrirClasseur(nom: string, octets: Uint8Array): Ouverture {
  const ext = extension(nom);
  if (ext === 'goupil') {
    const lu = lireGoupil(octets);
    if (lu.module !== 'tableur') throw new Error('Ce document n’est pas un classeur.');
    return { classeur: classeurDepuis(lu.contenu), type: 'goupil', avertissements: [] };
  }
  if (ext === 'xlsx') {
    const { classeur, avertissements } = lireXlsx(octets);
    return { classeur, type: 'xlsx', avertissements };
  }
  if (ext === 'csv' || ext === 'txt') {
    const { classeur, avertissements } = lireCsv(texteDe(octets), nom.replace(/\.[^.]+$/, ''));
    return { classeur, type: 'csv', avertissements };
  }
  throw new Error(`${nom} : Boulier ouvre les classeurs .goupil et .xlsx, et les données .csv.`);
}

export function octetsClasseur(classeur: Classeur, type: TypeFichier): { octets: Uint8Array; avertissements: string[] } {
  if (type === 'xlsx') return ecrireXlsx(classeur);
  if (type === 'csv') {
    const avertissements = classeur.feuilles.length > 1 ? [`Seule la feuille « ${classeur.feuilles[classeur.active].nom} » est enregistrée : un fichier CSV n’a qu’une feuille.`] : [];
    avertissements.push('Le fichier CSV garde les valeurs affichées, sans les formules ni la mise en forme.');
    return { octets: new TextEncoder().encode(ecrireCsv(classeur)), avertissements };
  }
  return { octets: ecrireGoupil('tableur', classeur), avertissements: [] };
}

const echapperHtml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Page à imprimer : la partie remplie de la feuille (lignes filtrées exclues), avec sa mise en forme, puis ses
 * graphiques. `svgs` : le dessin de chaque graphique, repris de l'écran.
 */
export function pageImpression(classeur: Classeur, f: number, svgs: string[], quadrillage: boolean): string {
  const feuille = classeur.feuilles[f];
  const calcul = new Calcul(classeur);
  const masquees = lignesMasquees(feuille, f, calcul);
  const conditionnels = stylesConditionnels(feuille, f, calcul);
  const { col, ligne } = etendue(feuille);
  const lignes: string[] = [];
  for (let l = 0; l <= ligne; l++) {
    if (masquees.has(l)) continue;
    const cases: string[] = [];
    for (let c = 0; c <= col; c++) {
      const cle = adresse(c, l);
      const cellule = feuille.cellules[cle];
      const st = cellule?.st ?? {};
      const regle = conditionnels.get(cle);
      const v = calcul.valeur(f, c, l);
      const align = st.align ?? (typeof v === 'number' ? 'droite' : estErreur(v) || typeof v === 'boolean' ? 'centre' : 'gauche');
      const css = [
        `text-align:${align === 'droite' ? 'right' : align === 'centre' ? 'center' : 'left'}`,
        st.gras || regle?.gras ? 'font-weight:700' : '',
        st.italique ? 'font-style:italic' : '',
        st.souligne ? 'text-decoration:underline' : '',
        regle?.couleur ?? st.couleur ? `color:${regle?.couleur ?? st.couleur}` : '',
        regle?.fond ?? st.fond ? `background:${regle?.fond ?? st.fond}` : '',
        st.bordure ? 'border:1px solid #14110e' : '',
      ].filter(Boolean);
      cases.push(`<td style="${css.join(';')}">${echapperHtml(afficher(v, st))}</td>`);
    }
    lignes.push(`<tr>${quadrillage ? `<th>${l + 1}</th>` : ''}${cases.join('')}</tr>`);
  }
  const colonnes = Array.from({ length: col + 1 }, (_, c) => `<col style="width:${feuille.largeurs[c] ?? LARGEUR_COLONNE}px">`).join('');
  const entete = quadrillage ? `<tr><th></th>${Array.from({ length: col + 1 }, (_, c) => `<th>${lettres(c)}</th>`).join('')}</tr>` : '';
  const tableau =
    col < 0
      ? '<p>La feuille est vide.</p>'
      : `<table class="${quadrillage ? 'quadrillage' : ''}"><colgroup>${quadrillage ? '<col style="width:36px">' : ''}${colonnes}</colgroup>${entete}${lignes.join('')}</table>`;
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>${echapperHtml(feuille.nom)}</title>
<style>
body { font: 12px/1.35 'Segoe UI', system-ui, -apple-system, sans-serif; color: #14110e; margin: 16px; }
h1 { font-size: 15px; margin: 0 0 10px; }
table { border-collapse: collapse; table-layout: fixed; }
td { height: ${HAUTEUR_LIGNE - 6}px; padding: 2px 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
table.quadrillage td { border: 1px solid #d6d0c6; }
th { background: #f1ece4; color: #5c564e; font-weight: 600; border: 1px solid #d6d0c6; padding: 2px 4px; }
.graphiques { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 18px; }
.graphiques svg { break-inside: avoid; }
@media print { body { margin: 0; } tr { break-inside: avoid; } }
${STYLE_GRAPHIQUES_IMPRESSION}
</style></head><body>
<h1>${echapperHtml(feuille.nom)}</h1>
${tableau}
${svgs.length ? `<div class="graphiques">${svgs.join('')}</div>` : ''}
<script>window.addEventListener('load', () => setTimeout(() => window.print(), 300));</script>
</body></html>`;
}
