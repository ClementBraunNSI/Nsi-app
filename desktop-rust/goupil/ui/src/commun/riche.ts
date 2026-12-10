// Texte enrichi de Goupil (TipTap) : la même configuration pour Parchemin (le document entier) et pour les zones de
// texte de Lanterne, afin que les fichiers, l'export et l'affichage lisent partout les mêmes nœuds et les mêmes marques.

import { Node, mergeAttributes, type AnyExtension, type JSONContent } from '@tiptap/core';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { Color, FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';

/** Saut de page : la suite du document commence sur une nouvelle page à l'impression et dans Word. */
export const SautDePage = Node.create({
  name: 'sautDePage',
  group: 'block',
  atom: true,
  selectable: true,
  parseHTML: () => [{ tag: 'div[data-saut-de-page]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-saut-de-page': '', class: 'saut-de-page' })],
  addKeyboardShortcuts() {
    return { 'Mod-Enter': () => this.editor.commands.insererSautDePage() };
  },
  addCommands() {
    return {
      insererSautDePage:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name }),
    };
  },
});

/** Titres du document, dans l'ordre : de quoi écrire un sommaire. */
export function titresDe(doc: JSONContent): Array<{ niveau: number; texte: string; index: number }> {
  const titres: Array<{ niveau: number; texte: string; index: number }> = [];
  (doc.content ?? []).forEach((n, index) => {
    if (n.type === 'heading') titres.push({ niveau: n.attrs?.level ?? 1, texte: texteBrut(n).trim(), index });
  });
  return titres.filter((t) => t.texte);
}

/**
 * Sommaire automatique : la liste des titres du document, refaite à chaque modification. Dans le fichier, il garde
 * le texte du moment (pour Word, qui ne sait pas le recalculer de la même façon).
 */
export const Sommaire = Node.create({
  name: 'sommaire',
  group: 'block',
  atom: true,
  selectable: true,
  parseHTML: () => [{ tag: 'nav[data-sommaire]' }],
  renderHTML: ({ HTMLAttributes }) => ['nav', mergeAttributes(HTMLAttributes, { 'data-sommaire': '', class: 'sommaire' }), ['p', { class: 'sommaire-titre' }, 'Sommaire']],
  addNodeView() {
    return ({ editor }) => {
      const dom = document.createElement('nav');
      dom.className = 'sommaire';
      dom.contentEditable = 'false';
      const dessiner = () => {
        const titres = titresDe(editor.getJSON());
        dom.replaceChildren();
        const tete = document.createElement('p');
        tete.className = 'sommaire-titre';
        tete.textContent = 'Sommaire';
        dom.append(tete);
        if (!titres.length) {
          const vide = document.createElement('p');
          vide.className = 'sommaire-vide';
          vide.textContent = 'Le sommaire se remplit tout seul avec les titres du document (Titre 1, Titre 2, Titre 3).';
          dom.append(vide);
          return;
        }
        const liste = document.createElement('ol');
        for (const t of titres) {
          const li = document.createElement('li');
          li.className = `niveau-${t.niveau}`;
          li.textContent = t.texte;
          liste.append(li);
        }
        dom.append(liste);
      };
      dessiner();
      editor.on('update', dessiner);
      return { dom, destroy: () => editor.off('update', dessiner) };
    };
  },
  addCommands() {
    return {
      insererSommaire:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name }),
    };
  },
});

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    sautDePage: { insererSautDePage: () => ReturnType };
    sommaire: { insererSommaire: () => ReturnType };
  }
}

/** Liens : seulement vers Internet et les adresses électroniques ; ils s'ouvrent dans le navigateur (Ctrl+clic). */
const PROTOCOLES = ['http', 'https', 'mailto'];

export type Usage = 'document' | 'diapo';

export function extensionsRiches(usage: Usage, aide = ''): AnyExtension[] {
  const document = usage === 'document';
  return [
    StarterKit.configure({
      heading: { levels: document ? [1, 2, 3] : [1, 2] },
      codeBlock: document ? {} : false,
      horizontalRule: document ? {} : false,
      // Dans une zone de diapositive, pas de paragraphe vide ajouté après une liste : le texte tapé irait dessous.
      trailingNode: document ? {} : false,
      link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: PROTOCOLES, isAllowedUri: (url, ctx) => ctx.defaultValidate(url) && /^(https?:|mailto:)/i.test(url) },
    }),
    TextStyle,
    Color,
    FontFamily,
    FontSize,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    ...(document
      ? [
          Image.configure({ allowBase64: true, resize: { enabled: true, alwaysPreserveAspectRatio: true, minWidth: 40, minHeight: 20 } }),
          Table.configure({ resizable: false }),
          TableRow,
          TableHeader,
          TableCell,
          SautDePage,
          Sommaire,
          CharacterCount,
        ]
      : []),
    ...(aide ? [Placeholder.configure({ placeholder: aide })] : []),
  ];
}

/** Texte brut d'un nœud (titres, vérifications des défis, sommaire). */
export function texteBrut(n: JSONContent): string {
  if (n.type === 'text') return n.text ?? '';
  if (n.type === 'hardBreak') return '\n';
  const enfants = (n.content ?? []).map(texteBrut);
  // Dans un paragraphe, les morceaux se suivent ; entre deux blocs (éléments de liste, cases), un saut de ligne.
  return n.type === 'paragraph' || n.type === 'heading' ? enfants.join('') : enfants.join('\n');
}

/** Document vide. */
export const docVide = (): JSONContent => ({ type: 'doc', content: [{ type: 'paragraph' }] });

export const paragraphe = (texte: string, marques?: JSONContent['marks']): JSONContent =>
  texte ? { type: 'paragraph', content: [{ type: 'text', text: texte, ...(marques ? { marks: marques } : {}) }] } : { type: 'paragraph' };
export const titre = (niveau: number, texte: string): JSONContent => ({ type: 'heading', attrs: { level: niveau }, content: [{ type: 'text', text: texte }] });
export const liste = (type: 'bulletList' | 'orderedList', elements: string[]): JSONContent => ({
  type,
  content: elements.map((e) => ({ type: 'listItem', content: [paragraphe(e)] })),
});

/** Tous les nœuds d'un document, en profondeur (vérifications, images, liens). */
export function* noeuds(n: JSONContent): Generator<JSONContent> {
  yield n;
  for (const enfant of n.content ?? []) yield* noeuds(enfant);
}
