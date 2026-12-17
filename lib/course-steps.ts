/**
 * Projets découpés en étapes : chaque titre `## …` du cours devient une <Etape>, et la mini-barre
 * <Etapes> n'en affiche qu'une à la fois. Le texte avant le premier `##` reste toujours visible.
 *
 * Un titre n'ouvre une étape que s'il est au premier niveau : ni dans un bloc de code, ni dans un
 * composant (<ExerciseTabs>, <div>…), sinon le MDX produit ne serait plus bien imbriqué.
 */

const VOID_TAGS = new Set(["br", "hr", "img", "input", "source", "wbr"]);
const OPEN_TAG = /<([A-Za-z][\w.]*)(?:\s[^<>]*?)?(\/?)>/g;
const CLOSE_TAG = /<\/([A-Za-z][\w.]*)\s*>/g;

/** Variation d'imbrication des balises sur une ligne (le code entre accents graves est ignoré). */
function depthChange(line: string) {
  const text = line.replace(/`[^`]*`/g, "");
  let delta = 0;
  for (const [, tag, selfClosing] of text.matchAll(OPEN_TAG)) {
    if (!selfClosing && !VOID_TAGS.has(tag.toLowerCase())) delta += 1;
  }
  for (const _ of text.matchAll(CLOSE_TAG)) delta -= 1;
  return delta;
}

/** Titre lisible dans la barre : sans composants, sans balisage Markdown. */
export function stepTitle(heading: string) {
  return heading
    .replace(/^##\s+/, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[`*_]/g, "")
    .replace(/["|]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Cours à découper : un projet avec au moins deux titres `##`, sauf `etapes: false` dans l'en-tête. */
export function wantsSteps(data: { chapter?: unknown; etapes?: unknown }) {
  if (data.etapes === false) return false;
  return data.etapes === true || String(data.chapter || "") === "Projets";
}

/** Lignes des titres `## …` de premier niveau : hors bloc de code et hors composant. */
export function topLevelHeadings(lines: string[]): number[] {
  const starts: number[] = [];
  let fence: string | null = null;
  let depth = 0;
  lines.forEach((line, index) => {
    const marker = line.match(/^\s*(```+|~~~+)/);
    if (marker) {
      if (fence === null) fence = marker[1][0];
      else if (marker[1][0] === fence) fence = null;
      return;
    }
    if (fence !== null) return;
    if (depth === 0 && /^##\s+\S/.test(line)) starts.push(index);
    depth = Math.max(0, depth + depthChange(line));
  });
  return starts;
}

export function splitIntoSteps(markdown: string): { markdown: string; steps: string[] } {
  const lines = markdown.split("\n");
  const starts = topLevelHeadings(lines);
  if (starts.length < 2) return { markdown, steps: [] };

  const steps = starts.map((start) => stepTitle(lines[start]));
  const out = [...lines.slice(0, starts[0]), "", `<Etapes titres="${steps.join("|")}">`, ""];
  starts.forEach((start, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : lines.length;
    out.push(`<Etape numero="${k}">`, "", ...lines.slice(start, end), "", "</Etape>", "");
  });
  out.push("</Etapes>", "");
  return { markdown: out.join("\n"), steps };
}
