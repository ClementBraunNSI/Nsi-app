/**
 * Cours affiché une partie à la fois : chaque titre `## …` de premier niveau ouvre une <Partie>, et
 * <CoursParties> (components/mdx/CourseParts.tsx) n'en montre qu'une, avec un sommaire collant à côté.
 * Le texte avant le premier `##` ouvre la première partie ; le titre `# …` du fichier est retiré, l'en-tête
 * de la page l'affiche déjà. La dernière partie se termine par <FinCours />, la navigation entre chapitres.
 *
 * Les encadrés écrits en citation (`> **Définition : …**`, `> **Méthode**`…) deviennent des <Encadre>.
 */

import { stepTitle, topLevelHeadings } from "./course-steps";

/** Titres `# …` hors des blocs de code. */
function topTitles(lines: string[]) {
  let fence: string | null = null;
  let count = 0;
  for (const line of lines) {
    const marker = line.match(/^\s*(```+|~~~+)/);
    if (marker) {
      if (fence === null) fence = marker[1][0];
      else if (marker[1][0] === fence) fence = null;
    } else if (fence === null && /^#\s+\S/.test(line)) count += 1;
  }
  return count;
}

/**
 * Tout cours qui a au moins deux titres `##` se lit par parties, sauf une fiche d'exercices (<ExerciseTabs>) et un
 * cours qui découpe déjà ses grandes parties avec plusieurs titres `#` (« # Partie 1 »…). `parties: true` ou
 * `parties: false` dans l'en-tête force le choix. Un projet à étapes (lib/course-steps.ts) garde ses étapes.
 */
export function wantsParts(data: { parties?: unknown }, markdown: string) {
  if (data.parties === false) return false;
  if (data.parties === true) return true;
  if (/<ExerciseTabs\b/.test(markdown)) return false;
  const lines = markdown.split("\n");
  return topTitles(lines) <= 1 && topLevelHeadings(lines).length >= 2;
}

export function splitIntoParts(markdown: string): { markdown: string; parts: string[] } {
  const lines = markdown.split("\n");
  const firstText = lines.findIndex((line) => line.trim() !== "");
  if (firstText !== -1 && /^#\s+\S/.test(lines[firstText])) lines.splice(firstText, 1);

  const starts = topLevelHeadings(lines);
  if (starts.length < 2) return { markdown: lines.join("\n"), parts: [] };

  // Le sommaire numérote déjà les parties : « 1. Information et donnée » y devient « Information et donnée ».
  const parts = starts.map((start) => stepTitle(lines[start]).replace(/^\d+\s*[.)]\s+/, ""));
  const out = [`<CoursParties titres="${parts.join("|")}">`, ""];
  starts.forEach((start, k) => {
    const from = k === 0 ? 0 : start;
    const end = k + 1 < starts.length ? starts[k + 1] : lines.length;
    const last = k + 1 === starts.length;
    out.push(`<Partie numero="${k}">`, "", ...lines.slice(from, end), "", ...(last ? ["<FinCours />", ""] : []), "</Partie>", "");
  });
  out.push("</CoursParties>", "");
  return { markdown: out.join("\n"), parts };
}

export type EncadreType = "definition" | "methode" | "remarque" | "attention" | "retenir" | "histoire" | "regle";

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/** Genre d'encadré d'après son étiquette (« Définition », « Règle 1 »…), ou null pour une citation ordinaire. */
export function encadreType(label: string): EncadreType | null {
  const name = plain(label);
  if (name.startsWith("definition")) return "definition";
  if (name.startsWith("methode")) return "methode";
  if (name === "remarque" || name === "pour information") return "remarque";
  if (name === "attention") return "attention";
  if (name === "a retenir") return "retenir";
  if (name === "reperes historiques") return "histoire";
  if (/^regle\b/.test(name)) return "regle";
  return null;
}

const attribute = (text: string) => text.replace(/[`*_]/g, "").replace(/"/g, "'").replace(/[{}<>]/g, "").trim();
const listItem = (line: string) => /^\s*([-*+]|\d+[.)])\s/.test(line);

export function transformEncadres(markdown: string): string {
  const lines = markdown.split("\n");
  const out: string[] = [];
  let fence: string | null = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const marker = line.match(/^\s*(```+|~~~+)/);
    if (marker) {
      if (fence === null) fence = marker[1][0];
      else if (marker[1][0] === fence) fence = null;
    }
    const head = fence === null && (i === 0 || lines[i - 1].trim() === "") ? line.match(/^>\s*\*\*(.+?)\*\*\s*(.*)$/) : null;
    const split = head ? head[1].match(/^(.*?)\s*:\s*(.+)$/) : null;
    const label = (split ? split[1] : head?.[1] ?? "").replace(/\s*:$/, "");
    const type = head ? encadreType(label) : null;
    if (!head || !type) {
      out.push(line);
      continue;
    }

    const body: string[] = head[2].trim() ? [head[2].trim()] : [];
    while (i + 1 < lines.length && /^>/.test(lines[i + 1])) {
      i += 1;
      body.push(lines[i].replace(/^>\s?/, ""));
    }
    // Chaque ligne de texte de la citation est une phrase à part (« Un bit… », « Un octet… ») : un paragraphe chacune.
    const paragraphs: string[] = [];
    body.forEach((text, k) => {
      if (k > 0 && text.trim() && body[k - 1].trim() && !listItem(text) && !listItem(body[k - 1])) paragraphs.push("");
      paragraphs.push(text);
    });
    const title = split ? ` titre="${attribute(split[2])}"` : "";
    out.push(`<Encadre type="${type}" etiquette="${attribute(label)}"${title}>`, "", ...paragraphs, "", "</Encadre>");
  }
  return out.join("\n");
}
