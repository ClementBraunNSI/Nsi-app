// Document de Parchemin ↔ fichiers : .goupil (images rangées dans images/), .docx, Markdown, texte brut, page web,
// et page à imprimer.

import { Editor, generateHTML, type JSONContent } from '@tiptap/core';
import { marked } from 'marked';
import type { TypeFichier } from '../commun/api';
import { ecrireGoupil, extension, lireGoupil } from '../commun/fichier';
import { mimeDe, Rangement, versDataUrl } from '../commun/images';
import { docVide, extensionsRiches, noeuds, texteBrut } from '../commun/riche';
import { texteDe } from '../tableur/document';
import { ecrireDocx, lireDocx } from './docx';

export type ContenuTexte = { doc: JSONContent };
export type OuvertureTexte = { doc: JSONContent; type: TypeFichier; avertissements: string[] };

/** HTML (Markdown converti, texte) lu par un éditeur sans fenêtre : le document a la forme de Parchemin. */
export function depuisHtml(html: string): JSONContent {
  const editeur = new Editor({ extensions: extensionsRiches('document'), content: html });
  const doc = editeur.getJSON();
  editeur.destroy();
  return doc;
}

const echapperHtml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Contenu d'un .goupil de texte, contrôlé, avec ses images remises en place. */
export function docDepuisGoupil(contenu: unknown, images: Record<string, Uint8Array>): JSONContent {
  const brut = contenu as Partial<ContenuTexte> | null;
  if (!brut?.doc || brut.doc.type !== 'doc') throw new Error('Ce document est vide ou abîmé.');
  const doc = structuredClone(brut.doc);
  for (const n of noeuds(doc)) {
    const src = n.type === 'image' ? n.attrs?.src : undefined;
    if (typeof src === 'string' && src.startsWith('images/')) {
      const octets = images[src.slice(7)];
      n.attrs = { ...n.attrs, src: octets ? versDataUrl(octets, mimeDe(src)) : '' };
    }
  }
  return doc;
}

export function ouvrirTexte(nom: string, octets: Uint8Array): OuvertureTexte {
  const ext = extension(nom);
  if (ext === 'goupil') {
    const lu = lireGoupil(octets);
    if (lu.module !== 'texte') throw new Error('Ce document n’est pas un texte.');
    return { doc: docDepuisGoupil(lu.contenu, lu.images), type: 'goupil', avertissements: [] };
  }
  if (ext === 'docx') {
    const { doc, avertissements } = lireDocx(octets);
    return { doc, type: 'docx', avertissements };
  }
  const texte = texteDe(octets).replace(/^﻿/, '');
  if (ext === 'md') return { doc: depuisHtml(marked.parse(texte, { async: false, gfm: true })), type: 'md', avertissements: [] };
  if (ext === 'txt') {
    const html = texte
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map((bloc) => `<p>${echapperHtml(bloc).replace(/\n/g, '<br>')}</p>`)
      .join('');
    return { doc: depuisHtml(html || '<p></p>'), type: 'goupil', avertissements: ['Texte brut ouvert : « Enregistrer » le garde au format Goupil, avec sa mise en forme.'] };
  }
  throw new Error(`${nom} : Parchemin ouvre les documents .goupil, .docx, .md et .txt.`);
}

/** Markdown du document (titres, listes, liens, mise en forme simple ; tableaux en Markdown GFM). */
export function versMarkdown(doc: JSONContent): { texte: string; avertissements: string[] } {
  const avertissements = new Set<string>();
  const enLigne = (contenu: JSONContent[] | undefined): string =>
    (contenu ?? [])
      .map((n) => {
        if (n.type === 'hardBreak') return '  \n';
        if (n.type !== 'text') return '';
        let t = (n.text ?? '').replace(/([*_`[\]\\])/g, '\\$1');
        const m = new Set((n.marks ?? []).map((x) => x.type));
        if (m.has('code')) t = `\`${n.text}\``;
        if (m.has('bold')) t = `**${t}**`;
        if (m.has('italic')) t = `*${t}*`;
        if (m.has('strike')) t = `~~${t}~~`;
        const lien = n.marks?.find((x) => x.type === 'link')?.attrs?.href;
        if (lien) t = `[${t}](${lien})`;
        if (m.has('underline') || m.has('textStyle') || m.has('highlight')) avertissements.add('Le Markdown ne garde ni le souligné, ni les couleurs, ni les tailles.');
        return t;
      })
      .join('');
  const blocs = (contenu: JSONContent[] | undefined, retrait = ''): string[] => {
    const sortie: string[] = [];
    for (const n of contenu ?? []) {
      switch (n.type) {
        case 'paragraph':
          sortie.push(retrait + enLigne(n.content));
          break;
        case 'heading':
          sortie.push(`${'#'.repeat(n.attrs?.level ?? 1)} ${enLigne(n.content)}`);
          break;
        case 'blockquote':
          sortie.push(blocs(n.content).map((l) => `> ${l}`).join('\n'));
          break;
        case 'codeBlock':
          sortie.push(`\`\`\`\n${(n.content ?? []).map((t) => t.text).join('')}\n\`\`\``);
          break;
        case 'bulletList':
        case 'orderedList':
          sortie.push(
            (n.content ?? [])
              .map((item, i) => {
                const [premier, ...reste] = blocs(item.content, '');
                const puce = n.type === 'bulletList' ? '- ' : `${i + 1}. `;
                return [retrait + puce + (premier ?? ''), ...reste.map((l) => l.replace(/^/gm, `${retrait}   `))].join('\n');
              })
              .join('\n'),
          );
          break;
        case 'table': {
          const lignes = (n.content ?? []).map((r) => (r.content ?? []).map((c) => texteBrut(c).replace(/\|/g, '\\|').replace(/\n/g, ' ')));
          if (!lignes.length) break;
          const largeur = Math.max(...lignes.map((l) => l.length));
          const ligne = (l: string[]) => `| ${Array.from({ length: largeur }, (_, i) => l[i] ?? '').join(' | ')} |`;
          sortie.push([ligne(lignes[0]), `|${' --- |'.repeat(largeur)}`, ...lignes.slice(1).map(ligne)].join('\n'));
          break;
        }
        case 'image':
          avertissements.add('Les images ne sont pas recopiées dans le fichier Markdown.');
          sortie.push(`![${n.attrs?.alt ?? 'image'}]()`);
          break;
        case 'horizontalRule':
        case 'sautDePage':
          sortie.push('---');
          break;
        case 'sommaire':
          break;
      }
    }
    return sortie;
  };
  return { texte: `${blocs(doc.content).join('\n\n').replace(/\n{3,}/g, '\n\n').trim()}\n`, avertissements: [...avertissements] };
}

const STYLE_PAGE = `
body { font: 12pt/1.55 Calibri, 'Segoe UI', system-ui, -apple-system, sans-serif; color: #14110e; max-width: 46em; margin: 2em auto; padding: 0 1em; }
h1 { font-size: 20pt; color: #c2410c; margin: 1.2em 0 .4em; } h2 { font-size: 16pt; margin: 1.1em 0 .35em; } h3 { font-size: 13pt; color: #5c564e; margin: 1em 0 .3em; }
p { margin: 0 0 .6em; } blockquote { margin: 0 0 .8em; padding: .1em 1em; border-left: 4px solid #ea580c; color: #5c564e; font-style: italic; }
pre { background: #f1ece4; padding: .6em .8em; border-radius: 6px; font: 10pt Consolas, monospace; white-space: pre-wrap; }
code { font-family: Consolas, monospace; background: #f1ece4; padding: 0 .2em; border-radius: 3px; }
table { border-collapse: collapse; width: 100%; margin: 0 0 .8em; } td, th { border: 1px solid #8a8378; padding: .3em .5em; vertical-align: top; } th { background: #f1ece4; text-align: left; }
th p, td p { margin: 0; } img { max-width: 100%; height: auto; } a { color: #1d4ed8; }
mark { padding: 0 .1em; } hr { border: 0; border-top: 1px solid #8a8378; }
.saut-de-page { break-after: page; height: 0; }
nav.sommaire { border: 1px solid #d6d0c6; border-radius: 8px; padding: .6em 1em; margin: 0 0 1em; } .sommaire-titre { font-weight: 700; }
.sommaire ol { margin: .3em 0 0; padding-left: 1.4em; } .sommaire .niveau-2 { margin-left: 1.2em; } .sommaire .niveau-3 { margin-left: 2.4em; }
@media print { body { margin: 0; max-width: none; } }
`;

/** Sommaire rempli avec les titres du moment (le HTML ne recalcule rien). */
function htmlComplet(doc: JSONContent): string {
  let html = generateHTML(doc, extensionsRiches('document'));
  const titres = (doc.content ?? []).filter((n) => n.type === 'heading').map((n) => ({ niveau: n.attrs?.level ?? 1, texte: texteBrut(n) }));
  const liste = `<ol>${titres.map((t) => `<li class="niveau-${t.niveau}">${echapperHtml(t.texte)}</li>`).join('')}</ol>`;
  html = html.replace(/(<nav[^>]*data-sommaire[^>]*>[\s\S]*?)<\/nav>/g, `$1${liste}</nav>`);
  return html;
}

export function pageWeb(doc: JSONContent, titre: string, imprimer = false): string {
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${echapperHtml(titre)}</title>
<style>${STYLE_PAGE}</style></head><body>
${htmlComplet(doc)}
${imprimer ? "<script>addEventListener('load', () => setTimeout(() => print(), 300));</script>" : ''}
</body></html>`;
}

export function octetsTexte(doc: JSONContent, type: TypeFichier, titre: string): { octets: Uint8Array; avertissements: string[] } {
  if (type === 'docx') return ecrireDocx(doc, titre);
  if (type === 'md') {
    const { texte, avertissements } = versMarkdown(doc);
    return { octets: new TextEncoder().encode(texte), avertissements };
  }
  if (type === 'html') return { octets: new TextEncoder().encode(pageWeb(doc, titre)), avertissements: [] };
  // .goupil : les images partent dans images/.
  const rangement = new Rangement();
  const copieDoc = structuredClone(doc);
  for (const n of noeuds(copieDoc)) if (n.type === 'image' && typeof n.attrs?.src === 'string' && n.attrs.src.startsWith('data:')) n.attrs = { ...n.attrs, src: `images/${rangement.ranger(n.attrs.src)}` };
  return { octets: ecrireGoupil('texte', { doc: copieDoc } satisfies ContenuTexte, rangement.fichiers), avertissements: [] };
}

export { docVide };
