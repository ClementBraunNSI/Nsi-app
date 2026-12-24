/**
 * Cours affiché une partie à la fois : chaque titre `## …` de premier niveau ouvre une <Partie>, et
 * <CoursParties> (components/mdx/CourseParts.tsx) n'en montre qu'une, avec un sommaire collant à côté.
 * Le texte avant le premier `##` ouvre la première partie ; le titre `# …` du fichier est retiré, l'en-tête
 * de la page l'affiche déjà. La dernière partie se termine par <FinCours />, la navigation entre chapitres.
 *
 * Les encadrés écrits en citation (`> **Définition : …**`, `> **Méthode**`…) deviennent des <Encadre>.
 *
 * `lecture` : présentation des cours dans la grille de lecture (tous les niveaux sauf le parcours caché IAI, qui garde la
 * sienne). Le rang (« Partie 2 sur 8 ») se place juste au-dessus du titre, après l'introduction, le titre perd son
 * numéro, déjà donné par le rang, et d'autres étiquettes de citation sont reconnues.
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

type ReadingOptions = { lecture?: boolean };

export function splitIntoParts(markdown: string, { lecture = false }: ReadingOptions = {}): { markdown: string; parts: string[] } {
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
    const body = lecture
      ? [...lines.slice(from, start), `<RangPartie numero="${k}" />`, "", lines[start].replace(/^##\s+\d+\s*[.)]\s+/, "## "), ...lines.slice(start + 1, end)]
      : lines.slice(from, end);
    out.push(`<Partie numero="${k}">`, "", ...body, "", ...(last ? ["<FinCours />", ""] : []), "</Partie>", "");
  });
  out.push("</CoursParties>", "");
  return { markdown: out.join("\n"), parts };
}

export type EncadreType =
  | "definition" | "methode" | "remarque" | "attention" | "retenir" | "histoire" | "regle"
  // Grille de lecture seulement :
  | "objectif" | "exemple" | "exercice" | "note";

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

/** Étiquettes de plus dans la grille de lecture (« Objectif de l'activité », « Prérequis », « Exercice », « Conseil Pro »…). */
export function readingEncadreType(label: string): EncadreType | null {
  const known = encadreType(label);
  if (known) return known;
  const name = plain(label);
  if (/^(objectif|prerequis|preparation|mission|resultat attendu)/.test(name)) return "objectif";
  if (/^(exercice|a faire|a realiser|a rendre)\b/.test(name)) return "exercice";
  if (/^exemples?\b/.test(name)) return "exemple";
  if (/^(rappels?|conseils?|astuce|pour aller plus loin)\b/.test(name)) return "remarque";
  if (/^(bilan|en resume)\b/.test(name)) return "retenir";
  return null;
}

/** « > **Adresse MAC** » seul sur sa ligne, puis « > L'adresse **MAC** est… » : la phrase définit le terme. */
const definesTerm = (body: string[]) => /^[^*]{0,30}\*\*[^*]+\*\*[^.]{0,80}\s(est|sont|désigne|consiste)\s/.test(body.find((line) => line.trim()) ?? "");

const attribute = (text: string) => text.replace(/[`*_]/g, "").replace(/"/g, "'").replace(/[{}<>]/g, "").trim();
const listItem = (line: string) => /^\s*([-*+]|\d+[.)])\s/.test(line);

export function transformEncadres(markdown: string, { lecture = false }: ReadingOptions = {}): string {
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
    let type = head ? (lecture ? readingEncadreType(label) : encadreType(label)) : null;
    // Grille de lecture : une citation titrée par un terme (« > **RGPD** », puis son texte) devient aussi un encadré.
    const titled = lecture && head && !type && !head[2].trim() && !/[:.?!]$/.test(head[1]) && /^>/.test(lines[i + 1] ?? "");
    if (!head || (!type && !titled)) {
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
    if (titled) {
      type = definesTerm(body) ? "definition" : "note";
      out.push(`<Encadre type="${type}"${type === "definition" ? ' etiquette="Définition"' : ""} titre="${attribute(head[1])}">`, "", ...paragraphs, "", "</Encadre>");
      continue;
    }
    const title = split ? ` titre="${attribute(split[2])}"` : "";
    out.push(`<Encadre type="${type}" etiquette="${attribute(label)}"${title}>`, "", ...paragraphs, "", "</Encadre>");
  }
  return out.join("\n");
}
