/**
 * Greffon rehype des cours (app/cours/[niveaux]/[...slug]/page.tsx, hors fiches d'exercices) : prépare le texte pour la
 * grille de lecture, sans rien demander aux fichiers content/.
 *  - une image seule dans son paragraphe devient une <figure>, avec pour légende l'italique qui la suit ou, à défaut,
 *    son texte alternatif quand il décrit vraiment l'image ;
 *  - un tableau est placé dans un cadre qui défile seul ;
 *  - les mots-clés en gras reçoivent la classe « mot-cle » (surlignage doux), avec mesure : voir markKeyTerms.
 */

import type { EncadreType } from './course-parts';

type Node = {
  type: string;
  tagName?: string;
  name?: string | null;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};

const isTag = (node: Node | undefined, tag: string) => node?.type === 'element' && node.tagName === tag;
const isBlank = (node: Node) => (node.type === 'text' && !node.value?.trim()) || isTag(node, 'br');
const element = (tagName: string, properties: Record<string, unknown>, children: Node[]): Node => ({ type: 'element', tagName, properties, children });

export function nodeText(node: Node): string {
  return node.value ?? (node.children ?? []).map(nodeText).join('');
}

/** Au-delà, un texte alternatif est une description complète (parfois la réponse d'un exercice), pas une légende. */
const CAPTION_MAX = 90;
/** Une image à légende courte est aussi listée dans « Dans cette partie » (components/cours/Reperes.tsx). */
const LANDMARK_MAX = 48;

/** Texte alternatif qui peut servir de légende : au moins deux mots, et pas un nom de fichier (« div_succ », « base »). */
export function isUsefulCaption(alt: string): boolean {
  const text = alt.trim();
  if (text.length > CAPTION_MAX || /_|\.(png|jpe?g|gif|svg|webp)$/i.test(text)) return false;
  return text.split(/\s+/).filter((word) => /[\p{L}\d]/u.test(word)).length >= 2;
}

function figure(image: Node, caption: Node[] | null): Node {
  const alt = String(image.properties?.alt ?? '');
  const picture = { ...image, properties: { ...image.properties, className: ['cours-image'] } };
  if (!caption && !isUsefulCaption(alt)) return element('figure', { className: ['cours-figure'] }, [picture]);
  // Une légende tirée du texte alternatif n'est pas relue par un lecteur d'écran.
  const legend = caption ? element('figcaption', {}, caption) : element('figcaption', { ariaHidden: 'true' }, [{ type: 'text', value: alt.trim() }]);
  const name = nodeText(legend).trim();
  return element('figure', { className: ['cours-figure'], ...(name.length <= LANDMARK_MAX ? { dataRepere: name } : {}) }, [picture, legend]);
}

function transformBlocks(parent: Node) {
  const children = parent.children ?? [];
  const out: Node[] = [];
  for (let i = 0; i < children.length; i += 1) {
    const node = children[i];
    if (isTag(node, 'table')) {
      out.push(element('div', { className: ['cours-tableau'] }, [node]));
      continue;
    }
    const inside = isTag(node, 'p') ? (node.children ?? []).filter((child) => !isBlank(child)) : [];
    if (inside.length === 0 || !inside.every((child) => isTag(child, 'img'))) {
      transformBlocks(node);
      out.push(node);
      continue;
    }

    // Légende : le paragraphe suivant, s'il est tout en italique.
    let next = i + 1;
    while (next < children.length && children[next].type === 'text' && isBlank(children[next])) next += 1;
    const after = isTag(children[next], 'p') ? (children[next].children ?? []).filter((child) => !isBlank(child)) : [];
    const caption = after.length === 1 && isTag(after[0], 'em') ? (after[0].children ?? []) : null;
    if (caption) i = next;

    if (inside.length === 1) out.push(figure(inside[0], caption));
    else out.push(element('div', { className: ['cours-figures'] }, inside.map((image, k) => figure(image, caption && k === inside.length - 1 ? caption : null))));
  }
  if (parent.children) parent.children = out;
}

const TERM_MAX = 48;
/** Au-delà, tout ressort et plus rien ne se voit : le paragraphe garde un gras simple. */
const TERMS_PER_BLOCK = 4;

const termKey = (text: string) => text.trim().toLowerCase().replace(/s\b/g, '');

/** Gras d'insistance (« au moins une », « sans toucher à l'ordinateur ») : il reste gras, sans surlignage. */
const EMPHASIS = /^(tou(s|t|te|tes)|au (moins|plus)|exactement|strictement|jamais|toujours|pas|ne|non|une? seule?|aucune?|avant|après|avec|sans|pour|et|ou|mais|plusieurs|chaque|l[ae] même|deux|trois|quatre|seulement)(?!\p{L})/u;

/** Vrai pour un mot-clé (« protocoles »), faux pour une étiquette (« Exemple : »), une phrase entière ou un nombre. */
export function isKeyTerm(text: string): boolean {
  const term = text.trim();
  return term.length > 0 && term.length <= TERM_MAX && !/[:.!?;,]$/.test(term) && /\p{L}{2}/u.test(term) && !EMPHASIS.test(term);
}

/**
 * Mots-clés d'un bloc de texte. Écartés : le gras qui ouvre une ligne et sert d'étiquette (« **Transport** : … », premier
 * mot d'une puce), le paragraphe tout en gras, et un terme déjà mis en valeur plus haut.
 */
function blockTerms(block: Node, seen: Set<string>): Node[] {
  const children = (block.children ?? []).filter((child) => !isBlank(child));
  if (children.length < 2) return [];
  const found: Node[] = [];
  const collect = (node: Node) => {
    (node.children ?? []).forEach((child) => {
      if (isTag(child, 'strong')) found.push(child);
      else if (!isTag(child, 'code') && !isTag(child, 'ul') && !isTag(child, 'ol')) collect(child);
    });
  };
  collect(block);
  const terms = found.filter((strong) => {
    if (!isKeyTerm(nodeText(strong))) return false;
    if (strong !== children[0]) return true;
    return !isTag(block, 'li') && !/^\s*[:,(]/.test(nodeText(children[1]));
  });
  const fresh = terms.filter((strong) => !seen.has(termKey(nodeText(strong))));
  if (fresh.length > TERMS_PER_BLOCK) return [];
  // Deux fois le même terme dans le bloc : seule la première ressort.
  return fresh.filter((strong) => {
    const key = termKey(nodeText(strong));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function markKeyTerms(tree: Node) {
  const visit = (node: Node, seen: Set<string>) => {
    if (isTag(node, 'table') || isTag(node, 'pre') || isTag(node, 'figure')) return;
    // Un encadré suit son propre compte : la définition d'un terme le met toujours en valeur.
    const scope = node.name === 'Encadre' || node.name === 'Admonition' ? new Set<string>() : seen;
    if (isTag(node, 'p') || isTag(node, 'li')) {
      blockTerms(node, scope).forEach((strong) => {
        strong.properties = { ...strong.properties, className: ['mot-cle'] };
      });
      if (isTag(node, 'p')) return;
    }
    node.children?.forEach((child) => visit(child, scope));
  };
  visit(tree, new Set());
}

export function courseReading() {
  return (tree: Node) => {
    transformBlocks(tree);
    markKeyTerms(tree);
  };
}

const LANGUAGES: Record<string, string> = {
  python: 'Python', py: 'Python', html: 'HTML', xml: 'XML', css: 'CSS', javascript: 'JavaScript', js: 'JavaScript',
  typescript: 'TypeScript', ts: 'TypeScript', sql: 'SQL', csharp: 'C#', cs: 'C#', c: 'C', cpp: 'C++', java: 'Java', php: 'PHP',
  json: 'JSON', csv: 'CSV', bash: 'Terminal', sh: 'Terminal', shell: 'Terminal', powershell: 'PowerShell', http: 'HTTP',
  yaml: 'YAML', markdown: 'Markdown', md: 'Markdown', ini: 'Configuration',
};

/** Nom affiché au-dessus d'un bloc de code, d'après sa classe « language-… » ; vide pour du texte simple. */
export function codeLanguage(className: unknown): string {
  const name = String(className ?? '').match(/\blanguage-([\w#+-]+)/)?.[1]?.toLowerCase();
  return name ? LANGUAGES[name] ?? '' : '';
}

/** Admonition (`!!! warning "Point décimal"`) présentée comme les autres notions du cours. */
export function admonitionNotion(type: string, title = ''): { type: EncadreType; etiquette: string; titre?: string } {
  const [genre, etiquette] = ADMONITIONS[type] ?? ADMONITIONS.info;
  const heading = title.trim();
  if (!heading) return { type: genre, etiquette };
  // Le titre donne déjà le genre (« À réaliser », « Exemple », « Attention avec `rm` ») : il remplace l'étiquette.
  const own = TITLE_GENRES.find(([pattern]) => pattern.test(heading));
  if (own) return { type: own[1], etiquette: heading };
  return { type: genre, etiquette, titre: heading };
}

const ADMONITIONS: Record<string, [EncadreType, string]> = {
  note: ['remarque', 'Remarque'],
  info: ['remarque', 'Remarque'],
  tip: ['remarque', 'Conseil'],
  quote: ['remarque', 'Remarque'],
  abstract: ['retenir', 'À retenir'],
  success: ['retenir', 'À retenir'],
  question: ['exercice', 'Exercice'],
  example: ['exemple', 'Exemple'],
  warning: ['attention', 'Attention'],
  failure: ['attention', 'Attention'],
  danger: ['attention', 'Attention'],
  bug: ['attention', 'Attention'],
};

const TITLE_GENRES: [RegExp, EncadreType][] = [
  [/^attention\b/i, 'attention'],
  [/^(exercice|à faire|à réaliser|pour s'entraîner)/i, 'exercice'],
  [/^(exemple|aperçu)\b/i, 'exemple'],
  [/^(remarque|conseils?|analogie|bonnes pratiques|programme|lien avec le programme)\b/i, 'remarque'],
];
