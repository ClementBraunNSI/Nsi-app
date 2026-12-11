// Page à imprimer, ou à enregistrer en PDF : la feuille active (lignes filtrées masquées), sa mise en forme, ses
// règles de couleur et ses graphiques. Page autonome, sans script.

import { renderToStaticMarkup } from 'react-dom/server';
import { adresse } from './adresses';
import { Calcul } from './calcul';
import { etendue, LARGEUR_COLONNE, type Classeur } from './classeur';
import { afficher, estErreur } from './format';
import { GraphiqueSvg, STYLE_GRAPHIQUES_IMPRESSION } from './Graphique';
import { donneesGraphique, lignesMasquees, stylesConditionnels } from './operations';
import { echapper } from '../commun/xml';

export function pageImprimable(classeur: Classeur, titre: string): string {
  const calcul = new Calcul(classeur);
  const f = classeur.active;
  const feuille = classeur.feuilles[f];
  const { col, ligne } = etendue(feuille);
  const masquees = lignesMasquees(feuille, f, calcul);
  const mfc = stylesConditionnels(feuille, f, calcul);
  const largeurs = [...Array(col + 1).keys()].map((c) => feuille.largeurs[c] ?? LARGEUR_COLONNE);
  const largeurTotale = largeurs.reduce((s, x) => s + x, 0);
  let lignes = '';
  for (let l = 0; l <= ligne; l++) {
    if (masquees.has(l)) continue;
    let cellules = '';
    for (let c = 0; c <= col; c++) {
      const cle = adresse(c, l);
      const cellule = feuille.cellules[cle];
      const v = cellule ? calcul.valeur(f, c, l) : null;
      const st = cellule?.st;
      const cond = mfc.get(cle);
      const align = st?.align ?? (typeof v === 'number' ? 'droite' : typeof v === 'boolean' || estErreur(v) ? 'centre' : 'gauche');
      const styles = [
        `text-align:${align === 'gauche' ? 'left' : align === 'centre' ? 'center' : 'right'}`,
        st?.gras || cond?.gras ? 'font-weight:700' : '',
        st?.italique ? 'font-style:italic' : '',
        st?.souligne ? 'text-decoration:underline' : '',
        cond?.couleur ?? st?.couleur ? `color:${cond?.couleur ?? st?.couleur}` : '',
        cond?.fond ?? st?.fond ? `background:${cond?.fond ?? st?.fond}` : '',
        st?.bordure ? 'border:1px solid #444' : '',
      ]
        .filter(Boolean)
        .join(';');
      cellules += `<td style="${styles}">${echapper(afficher(v, st))}</td>`;
    }
    lignes += `<tr>${cellules}</tr>`;
  }
  const graphiques = feuille.graphiques
    .map((g) => {
      const donnees = donneesGraphique(feuille, f, calcul, g);
      return donnees ? `<figure>${renderToStaticMarkup(<GraphiqueSvg donnees={donnees} type={g.type} titre={g.titre} legende={g.legende} largeur={g.largeur} hauteur={g.hauteur} />)}</figure>` : '';
    })
    .join('');
  const paysage = largeurTotale > 700;
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>${echapper(titre)}</title>
<style>
@page { size: A4 ${paysage ? 'landscape' : 'portrait'}; margin: 14mm; @bottom-center { content: counter(page) " / " counter(pages); font: 9pt 'Segoe UI', sans-serif; color: #666; } }
body { font: 10pt 'Segoe UI', system-ui, sans-serif; color: #14110e; margin: 0; }
h1 { font-size: 13pt; margin: 0 0 8px; }
table { border-collapse: collapse; table-layout: fixed; width: ${largeurTotale}px; max-width: 100%; }
td { border: 1px solid #d9d4cc; padding: 2px 5px; height: 20px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
tr { break-inside: avoid; }
figure { margin: 14px 0 0; break-inside: avoid; }
${STYLE_GRAPHIQUES_IMPRESSION}
</style></head><body>
<h1>${echapper(titre)}${classeur.feuilles.length > 1 ? ` · ${echapper(feuille.nom)}` : ''}</h1>
<table><colgroup>${largeurs.map((l) => `<col style="width:${l}px">`).join('')}</colgroup><tbody>${lignes}</tbody></table>
${graphiques}
</body></html>`;
}
