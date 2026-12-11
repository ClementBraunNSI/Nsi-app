// Présentation de Lanterne ↔ fichiers : .goupil (images rangées dans images/), .pptx, et page à imprimer (une
// diapositive par page, en paysage, avec ou sans les notes).

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TypeFichier } from '../commun/api';
import { ecrireGoupil, extension, lireGoupil } from '../commun/fichier';
import { mimeDe, Rangement, versDataUrl } from '../commun/images';
import { DiapoDessinee } from './Diapo';
import { identifiant, presentationVide, themeDe, THEMES, type Diapo, type Presentation } from './modele';
import { ecrirePptx, lirePptx } from './pptx';

export type OuverturePresentation = { presentation: Presentation; type: TypeFichier; avertissements: string[] };

/** Contenu d'un .goupil de présentation, contrôlé, avec ses images remises en place. */
export function presentationDepuis(contenu: unknown, images: Record<string, Uint8Array>): Presentation {
  const brut = contenu as Partial<Presentation> | null;
  if (!brut || !Array.isArray(brut.diapos)) throw new Error('Cette présentation est vide ou abîmée.');
  const diapos: Diapo[] = brut.diapos.map((d) => ({
    id: typeof d?.id === 'string' ? d.id : identifiant('d'),
    disposition: d?.disposition ?? 'vide',
    notes: typeof d?.notes === 'string' ? d.notes : '',
    transition: d?.transition === 'fondu' || d?.transition === 'glisser' ? d.transition : 'aucune',
    ...(typeof d?.fond === 'string' ? { fond: d.fond } : {}),
    elements: (Array.isArray(d?.elements) ? d.elements : [])
      .filter((e) => e && ['texte', 'image', 'forme'].includes(e.type) && [e.x, e.y, e.l, e.h].every(Number.isFinite))
      .map((e) => {
        if (e.type !== 'image' || !e.src.startsWith('images/')) return { ...e };
        const octets = images[e.src.slice(7)];
        return { ...e, src: octets ? versDataUrl(octets, mimeDe(e.src)) : '' };
      }),
  }));
  return { theme: THEMES.some((t) => t.id === brut.theme) ? brut.theme! : 'renard', diapos: diapos.length ? diapos : presentationVide().diapos };
}

export function ouvrirPresentation(nom: string, octets: Uint8Array): OuverturePresentation {
  const ext = extension(nom);
  if (ext === 'goupil') {
    const lu = lireGoupil(octets);
    if (lu.module !== 'presentation') throw new Error('Ce document n’est pas une présentation.');
    return { presentation: presentationDepuis(lu.contenu, lu.images), type: 'goupil', avertissements: [] };
  }
  if (ext === 'pptx') {
    const { presentation, avertissements } = lirePptx(octets);
    return { presentation, type: 'pptx', avertissements };
  }
  throw new Error(`${nom} : Lanterne ouvre les présentations .goupil et .pptx.`);
}

export function octetsPresentation(pres: Presentation, type: TypeFichier, titre: string): { octets: Uint8Array; avertissements: string[] } {
  if (type === 'pptx') return ecrirePptx(pres, titre);
  const rangement = new Rangement();
  const copie: Presentation = {
    ...pres,
    diapos: pres.diapos.map((d) => ({ ...d, elements: d.elements.map((e) => (e.type === 'image' && e.src.startsWith('data:') ? { ...e, src: `images/${rangement.ranger(e.src)}` } : e)) })),
  };
  return { octets: ecrireGoupil('presentation', copie, rangement.fichiers), avertissements: [] };
}

const echapper = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Règles du dessin des diapositives, recopiées dans la page à imprimer. */
const STYLE_DIAPOS = `
.cadre-diapo { position: relative; overflow: hidden; }
.diapo { position: absolute; left: 0; top: 0; transform-origin: 0 0; overflow: hidden; }
.bandeau-theme { position: absolute; left: 0; top: 0; right: 0; height: 12px; }
.element { position: absolute; box-sizing: border-box; }
.element.texte { display: flex; flex-direction: column; padding: 8px 12px; line-height: 1.2; overflow: hidden; overflow-wrap: anywhere; }
.element.texte p { margin: 0 0 .25em; } .element.texte ul, .element.texte ol { margin: 0; padding-left: 1.2em; }
.element.texte li { margin: 0 0 .35em; } .element.texte li::marker { color: var(--puce); }
.element.texte a { color: inherit; }
.element.image img { width: 100%; height: 100%; object-fit: contain; display: block; }
.element.forme svg { display: block; }
.aide-zone, .image-absente { display: none; }
`;

export function pageImpression(pres: Presentation, titre: string, notes: boolean): string {
  const theme = themeDe(pres.theme);
  // Page A4 paysage : 277 mm de large utiles ≈ 1047 pixels CSS.
  const echelle = notes ? 0.62 : 0.8;
  const pages = pres.diapos
    .map((d, i) => {
      const dessin = renderToStaticMarkup(createElement(DiapoDessinee, { diapo: d, theme, echelle }));
      return `<section class="page"><div class="diapo-imprimee">${dessin}</div>${notes ? `<div class="notes"><strong>Diapositive ${i + 1}</strong><p>${echapper(d.notes || '—').replace(/\n/g, '<br>')}</p></div>` : ''}</section>`;
    })
    .join('');
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>${echapper(titre)}</title>
<style>
@page { size: A4 landscape; margin: 10mm; }
body { margin: 0; font-family: 'Segoe UI', system-ui, sans-serif; color: #14110e; background: #f1ece4; }
.page { display: flex; gap: 18px; align-items: flex-start; padding: 12px; break-after: page; }
.page:last-child { break-after: auto; }
.diapo-imprimee { box-shadow: 0 0 0 1px #d6d0c6; }
.notes { flex: 1; font-size: 13px; } .notes p { margin: 6px 0 0; line-height: 1.45; }
@media print { body { background: none; } .page { padding: 0; } .diapo-imprimee { box-shadow: 0 0 0 .5px #999; } }
${STYLE_DIAPOS}
</style></head><body>${pages}
<script>addEventListener('load', () => setTimeout(() => print(), 400));</script>
</body></html>`;
}
