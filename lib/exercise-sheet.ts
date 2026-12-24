/**
 * Fiche d'exercices (<ExerciseTabs>) : ce que la page prépare avant l'affichage, sans toucher aux fichiers de cours.
 * - readEntries, groupEntries : numéro, titre et niveau de chaque exercice, puis les niveaux de la barre ;
 * - splitSheetPage : la fiche occupe-t-elle toute la page ? Sa présentation s'ouvre alors dans un panneau ;
 * - prepareStatements : titre répété retiré de l'énoncé, exemples encadrés ;
 * - levelTint : couleur d'un niveau, de plus en plus foncée du premier au dernier.
 */
import { insecable } from '../app/applications/insecable';
import { DIFFICULTY_LEVELS, getExerciseGroup } from './exercise-groups';
import { acceptsWrittenAnswer, isEditorExercise } from './exercise-type';

export type SheetEntry = {
  id: string;
  label: string;
  type?: string;
  /** « 2.3 », ou le rang de l'exercice quand la fiche ne numérote aucun exercice ; vide sinon. */
  number: string;
  title: string;
  /** Niveau de difficulté, ou thème d'une fiche de révision. */
  difficulty: string;
  /** Onglet de consignes ou de cours : rien à rendre, donc pas de segment dans la barre. */
  reading: boolean;
};

export type SheetGroup<T extends SheetEntry = SheetEntry> = { name: string; items: T[] };

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function cleanExerciseLabel(label: string): string {
  const text = label
    .replace(/^(\s*\d+(?:\.\d+)*\s*)\[[^\]]+\]/, '$1')
    .replace(/\[(Pas à pas|Premiers pas|Introduction|Facile|Moyen|Avancé|Difficile|Expert|Mini-projet)\]/gi, '')
    .replace(/\((Introduction|Facile|Moyen|Avancé|Difficile|Expert|Intermédiaire|Intermediaire)\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  // « Facile - Somme » devient « Somme », mais « Introduction & rappels » reste entier.
  const bare = text.replace(/^(Mini-projet|Introduction|Facile|Moyen|Avancé|Difficile|Expert|Easy|Medium|Med|Hard)\s*[-–]?\s*/i, '');
  return /^[\p{L}\p{N}"'«(`]/u.test(bare) ? bare : text;
}

/** « 1.2 [Facile] - Nombre positif » devient { number: "1.2", title: "Nombre positif" }. */
export function splitExerciseLabel(label: string): { number: string; title: string } {
  const clean = cleanExerciseLabel(label);
  const match = clean.match(/^(\d+(?:\.\d+)*)\s*[-–:.]?\s+(.+)$/);
  return match ? { number: match[1], title: match[2] } : { number: '', title: clean || label };
}

export function readEntries(raw: { id: string; label: string; type?: string }[]): SheetEntry[] {
  const numbered = raw.some(({ label }) => splitExerciseLabel(label).number !== '');
  let rank = 0;
  return raw.map(({ id, label, type }) => {
    const { number, title } = splitExerciseLabel(label);
    const reading = !isEditorExercise(type) && !acceptsWrittenAnswer(type, label);
    if (!reading) rank += 1;
    return { id, label, type, number: number || (numbered || reading ? '' : String(rank)), title, difficulty: getExerciseGroup(label, id), reading };
  });
}

/** Les niveaux dans leur ordre, puis les thèmes dans l'ordre de la fiche. Un seul niveau deviné : « Exercices ». */
export function groupEntries<T extends SheetEntry>(entries: T[]): SheetGroup<T>[] {
  const levels: string[] = [...DIFFICULTY_LEVELS];
  const themes = [...new Set(entries.map((entry) => entry.difficulty).filter((name) => !levels.includes(name)))];
  const groups = [...levels, ...themes]
    .map((name) => ({ name, items: entries.filter((entry) => entry.difficulty === name) }))
    .filter((group) => group.items.length > 0);
  if (groups.length === 1 && !groups[0].items.some((entry) => fold(entry.label).includes(fold(groups[0].name)))) groups[0].name = 'Exercices';
  return groups;
}

/** Vrai pour un niveau de difficulté, faux pour un thème de révision (« Variables »). */
export function isDifficulty(name: string) {
  return (DIFFICULTY_LEVELS as readonly string[]).includes(name);
}

/** Premier exercice à faire sur le site : un onglet de consignes ne doit pas cacher les exercices. */
export function firstPractice(entries: SheetEntry[], done: Set<string>, isLocked: (id: string) => boolean = () => false): string | null {
  const practice = entries.filter((entry) => !entry.reading && !isLocked(entry.id));
  return (practice.find((entry) => !done.has(entry.id)) ?? practice[0] ?? entries[0])?.id ?? null;
}

/**
 * Couleur d'un niveau, prise sur l'échelle d'orange des classes du site (--lvl-0 à --lvl-4) :
 * --nc pour les fonds et les segments, --nt pour le texte posé dessus.
 */
export function levelTint(index: number, count: number): Record<'--nc' | '--nt', string> {
  const x = 0.7 + (count < 2 ? 0 : Math.max(0, index) / (count - 1)) * 3.3;
  const from = Math.min(3, Math.floor(x));
  return {
    '--nc': `color-mix(in oklab, var(--lvl-${from}), var(--lvl-${from + 1}) ${Math.round((x - from) * 100)}%)`,
    '--nt': `var(--lvl-${Math.round(x)}-on)`,
  };
}

/** Mots qui n'apprennent rien de plus que le numéro et le niveau, déjà affichés à côté du titre. */
const NEUTRAL_WORDS = new Set(
  ('exercice exercices tp activite introduction facile moyen intermediaire avance difficile expert mini projet niveau partie etape '
    + 'important enonce le la les l un une des du de d et a au aux en').split(' '),
);

const wordsOf = (text: string) => fold(text.replace(/<[^>]*>/g, ' ')).split(/[^a-z0-9]+/).filter(Boolean);

/** Vrai si le titre écrit dans l'énoncé répète celui de l'exercice : « Exercice 1.1 [Facile] : Calcul de la moyenne ». */
export function repeatsTitle(heading: string, title: string): boolean {
  const known = new Set(wordsOf(title));
  const words = wordsOf(heading);
  return words.length > 0 && words.every((word) => known.has(word) || NEUTRAL_WORDS.has(word) || /^\d+$/.test(word));
}

function dropRepeatedTitle(statement: string, title: string): string {
  const lines = statement.split('\n');
  const first = lines.findIndex((line) => line.trim() !== '');
  const heading = first < 0 ? null : lines[first].match(/^\s*#{1,6}\s+(.*?)\s*#*\s*$/);
  if (!heading || !repeatsTitle(heading[1], title)) return statement;
  return [...lines.slice(0, first), ...lines.slice(first + 1)].join('\n');
}

const FENCE = /^\s*(`{3,}|~{3,})/;
const EXAMPLE = /^\s*(?:\*\*|__|\*|_)?Exemples?(?![\wÀ-ÿ])/;

/** Ligne qui suit un bloc de code ouvert à `start`. */
function afterFence(lines: string[], start: number): number {
  const mark = lines[start].match(FENCE)![1];
  for (let k = start + 1; k < lines.length; k += 1) if (lines[k].trim().startsWith(mark[0].repeat(3)) && lines[k].trim().replace(/[`~]/g, '') === '') return k + 1;
  return lines.length;
}

/** Ligne qui suit le bloc (paragraphe, liste, tableau) commencé à `start`. */
function afterBlock(lines: string[], start: number): number {
  let k = start;
  while (k < lines.length && lines[k].trim() !== '' && (k === start || !FENCE.test(lines[k]))) k += 1;
  return k;
}

/** Composants ouverts moins composants fermés sur cette ligne, sans compter le code (`List<Monstre>`). */
function depthChange(line: string): number {
  const text = line.replace(/`[^`]*`/g, '');
  const opened = (text.match(/<[A-Z][A-Za-z0-9]*\b[^<>]*>/g) ?? []).filter((tag) => !tag.endsWith('/>')).length;
  return opened - (text.match(/<\/[A-Z][A-Za-z0-9]*>/g) ?? []).length;
}

/**
 * Le paragraphe « Exemple… » d'un énoncé, avec le code, le tableau ou la liste qu'il annonce, dans un <Exemple>.
 * Le texte des aides et des autres composants reste intact.
 */
export function frameExamples(statement: string): string {
  const lines = statement.split('\n');
  const texts = lines.filter((line) => line.trim() !== '');
  const base = texts.length ? Math.min(...texts.map((line) => line.search(/\S/))) : 0;
  const out: string[] = [];
  let depth = 0;
  let k = 0;
  while (k < lines.length) {
    if (FENCE.test(lines[k])) {
      const end = afterFence(lines, k);
      out.push(...lines.slice(k, end));
      k = end;
      continue;
    }
    const starts = depth === 0 && lines[k].search(/\S/) === base && EXAMPLE.test(lines[k]) && (k === 0 || lines[k - 1].trim() === '');
    if (!starts) {
      depth = Math.max(0, depth + depthChange(lines[k]));
      out.push(lines[k]);
      k += 1;
      continue;
    }
    let end = afterBlock(lines, k);
    const announces = /[:：]\s*(?:\*\*|__|\*|_)?\s*$/.test(lines[end - 1]);
    for (;;) {
      let next = end;
      while (next < lines.length && lines[next].trim() === '') next += 1;
      if (next >= lines.length || lines[next].search(/\S/) !== base) break;
      const listed = announces && end === afterBlock(lines, k) && /^\s*(?:[-*+]|\d+[.)])\s/.test(lines[next]);
      if (FENCE.test(lines[next])) end = afterFence(lines, next);
      else if (/^\s*\|/.test(lines[next]) || listed) end = afterBlock(lines, next);
      else break;
    }
    const indent = ' '.repeat(base);
    out.push(`${indent}<Exemple>`, '', ...lines.slice(k, end), '', `${indent}</Exemple>`, '');
    k = end;
  }
  return out.join('\n');
}

/** Énoncés d'une fiche prêts à afficher : le titre de l'exercice est déjà au-dessus, l'exemple se détache du texte. */
export function prepareStatements(markdown: string): string {
  return markdown.replace(/(<ExerciseSection\b[^>]*>)([\s\S]*?)(<\/ExerciseSection>)/g, (_, open: string, body: string, close: string) => {
    const label = open.match(/\blabel="([^"]*)"/)?.[1] ?? '';
    const type = open.match(/\btype="([^"]*)"/)?.[1];
    const [entry] = readEntries([{ id: '', label, type }]);
    const statements = body.replace(/(<Enonce>)([\s\S]*?)(<\/Enonce>)/g, (__, start: string, text: string, end: string) => {
      const untitled = dropRepeatedTitle(text, entry.title);
      return start + (entry.reading ? untitled : frameExamples(untitled)) + end;
    });
    return open + statements + close;
  });
}

type CodeNode = { type: string; name?: string | null; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: CodeNode[] };

/** Une ligne plus courte tient dans la colonne de l'énoncé, même sur un petit téléphone. */
const CODE_LINE_FITS = 30;

/**
 * Où reprend une ligne de code trop longue : sous le texte de son commentaire quand elle en a un, après l'invite d'une
 * console (`>>> `), sinon deux caractères après son début. Deux, et non quatre : la suite ne se confond pas avec une
 * instruction du bloc qui s'ouvre.
 */
export function codeHang(line: string): { start: number; comment: number } {
  const comment = line.match(/^(?:[^"'#/]|\/(?!\/)|"[^"]*"|'[^']*')*(?:#+|\/\/+)\s+(?=\S)/);
  return { start: line.search(/\S|$/) + (/^\s*>>> /.test(line) ? 4 : 2), comment: comment?.[0].length ?? 0 };
}

const codeText = (node: CodeNode): string => node.value ?? (node.children ?? []).map(codeText).join('');

/** Contenu d'un bloc de code, ligne par ligne : une couleur qui court sur plusieurs lignes reprend sur chacune. */
function codeLines(nodes: CodeNode[]): CodeNode[][] {
  const lines: CodeNode[][] = [[]];
  for (const node of nodes) {
    const parts = node.value !== undefined
      ? node.value.split('\n').map((value) => (value ? [{ ...node, value }] : []))
      : codeLines(node.children ?? []).map((children) => (children.length ? [{ ...node, children }] : []));
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      lines[lines.length - 1].push(...part);
    });
  }
  return lines;
}

/**
 * Greffon rehype : dans un énoncé, chaque ligne de code reçoit son retrait de reprise. La colonne est étroite, et une
 * ligne qui passe à la ligne se lit mieux qu'un bloc à faire défiler. Le texte du code ne change pas.
 * `whole` : tout le texte est un énoncé, sans <Enonce> autour. À placer après la coloration du code.
 */
export function wrapStatementCode({ whole = false } = {}) {
  const visit = (node: CodeNode, inStatement: boolean) => {
    const inside = inStatement || node.name === 'Enonce';
    const code = inside && node.tagName === 'pre' ? node.children?.[0] : undefined;
    if (code?.children?.length) {
      const lines = codeLines(code.children);
      if (lines.length > 1 && lines[lines.length - 1].length === 0) lines.pop();
      const texts = lines.map((line) => line.map(codeText).join(''));
      if (texts.every((text) => text.length <= CODE_LINE_FITS)) return;
      code.properties = { ...code.properties, className: [...((code.properties?.className as string[] | undefined) ?? []), 'fiche-lignes'] };
      code.children = lines.flatMap((children, k): CodeNode[] => {
        const { start, comment } = codeHang(texts[k]);
        const style = `--debut:${start}${comment ? `;--sous:${comment}` : ''}`;
        const span = { type: 'element', tagName: 'span', properties: { style }, children };
        return k > 0 ? [{ type: 'text', value: '\n' }, span] : [span];
      });
      return;
    }
    node.children?.forEach((child) => visit(child, inside));
  };
  return (tree: CodeNode) => visit(tree, whole);
}

/**
 * Greffon rehype : dans un énoncé, « : », « ; », « ? », « ! » et les guillemets ne passent jamais seuls à la ligne.
 * Le code et les formules ne changent pas. `whole` : comme pour wrapStatementCode.
 */
export function keepPunctuation({ whole = false } = {}) {
  const visit = (node: CodeNode, inStatement: boolean) => {
    if (node.tagName === 'code' || node.tagName === 'pre' || String(node.properties?.className ?? '').includes('katex')) return;
    const inside = inStatement || node.name === 'Enonce';
    if (inside && node.type === 'text' && node.value) node.value = insecable(node.value);
    node.children?.forEach((child) => visit(child, inside));
  };
  return (tree: CodeNode) => visit(tree, whole);
}

export type SheetPage = {
  /** Texte placé avant les exercices : rappels ou mode d'emploi de la fiche. */
  intro: string;
  tabs: string;
  after: string;
};

const INTRO_MAX = 4000;
const COURSE_INTRO_MAX = 700;
const INTRO_COMPONENTS = new Set(['Icone', 'Renard', 'Renards', 'Admonition', 'Encadre']);

/**
 * La page se réduit à la fiche quand le reste tient dans un panneau : une seule fiche, au moins quatre exercices, et
 * avant elle un texte court, sans widget. Un cours ou un projet garde sa page : son texte se lit avant les exercices.
 */
export function splitSheetPage(markdown: string, options: { kind: string; stepped?: boolean }): SheetPage | null {
  if (options.stepped || options.kind === 'projet') return null;
  const start = markdown.search(/<ExerciseTabs\b/);
  const close = '</ExerciseTabs>';
  const end = markdown.indexOf(close, start);
  if (start < 0 || end < 0 || (markdown.match(/<ExerciseTabs\b/g) ?? []).length !== 1) return null;
  if ((markdown.match(/<ExerciseSection\b/g) ?? []).length < 4) return null;

  // Le titre « # … » du fichier est déjà celui de la page.
  const intro = markdown.slice(0, start).replace(/^\s*#\s+[^\n]*\n/, '').trim();
  if (intro.length > INTRO_MAX || /^\s*```mermaid/m.test(intro)) return null;
  if (options.kind === 'cours' && (intro.length > COURSE_INTRO_MAX || /^##\s/m.test(intro))) return null;
  const text = intro.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  if ([...text.matchAll(/<([A-Z][A-Za-z0-9]*)/g)].some((tag) => !INTRO_COMPONENTS.has(tag[1]))) return null;

  return { intro, tabs: markdown.slice(start, end + close.length), after: markdown.slice(end + close.length).trim() };
}

/** Bouton qui ouvre la présentation : « Rappels » quand elle a des parties titrées, « Présentation » sinon. */
export function introLabel(intro: string, kind: string): string {
  return kind !== 'tp' && /^#{2,3}\s/m.test(intro) ? 'Rappels' : 'Présentation';
}
