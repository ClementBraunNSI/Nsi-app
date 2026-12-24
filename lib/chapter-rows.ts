/**
 * Contenu d'un chapitre, dans l'ordre où il est affiché : une ligne par notion, et dans chaque ligne ses ressources
 * (cours, exercices, TP, projet). La page d'un niveau en fait un tableau ; la page d'une fiche en tire
 * « Précédente » et « Suivante » : les deux suivent donc toujours le même ordre.
 */
import type { CourseGroupRef } from "./course-groups";
import { normalizeChapterName, slugifyChapterName, type ResourceKind } from "./chapter-utils";

export type ChapterResource = {
  slug: string;
  title: string;
  description: string;
  href: string;
  kind: ResourceKind;
  /** `order` de l'en-tête ; 999 quand la fiche n'en a pas. */
  order: number;
  /** Exercices à faire de la fiche. */
  exercises: number;
  /** Exercices déjà validés par l'élève connecté. */
  done: number;
  group: CourseGroupRef | null;
};

export type RowItem = ChapterResource & { label: string };

export type ChapterRow = {
  key: string;
  name: string;
  description: string;
  /** Variantes d'une même activité (langues) : une fenêtre propose le choix. */
  versions: boolean;
  items: RowItem[];
  /** Fiches rattachées (fichiers à télécharger…). */
  annexes: RowItem[];
};

export type Chapter = { id: string; name: string; isPrivate: boolean; total: number; rows: ChapterRow[] };

export const KIND_ORDER: ResourceKind[] = ["cours", "exercices", "tp", "projet"];
export const KIND_LABELS: Record<ResourceKind, string> = { cours: "Cours", exercices: "Exercices", tp: "TP", projet: "Projet" };

/** Le type est déjà écrit sur le bouton : « Exercices : Les listes » devient « Les listes ». */
export function notionName(title: string): string {
  const short = title
    .replace(/^(exercices?|fiche d['’]exercices?|tp python|tp|projet|mini-projet|activité)\s*[:\-–]\s*/i, "")
    .replace(/\s*[-–]\s*exercices?$/i, "")
    .trim();
  return short ? short.charAt(0).toUpperCase() + short.slice(1) : title;
}

function sortResources(resources: ChapterResource[]) {
  return [...resources].sort(
    (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.order - b.order || a.title.localeCompare(b.title, "fr"),
  );
}

/** « Cours », « TP », ou la version (« Anglais », « Atelier »). Deux fiches du même type sont numérotées. */
function withLabels(items: ChapterResource[]): RowItem[] {
  const base = items.map((item) => item.group?.version || KIND_LABELS[item.kind]);
  return items.map((item, index) => {
    const same = base.filter((label) => label === base[index]).length;
    const rank = base.slice(0, index + 1).filter((label) => label === base[index]).length;
    return { ...item, label: same > 1 ? `${base[index]} ${rank}` : base[index] };
  });
}

export function buildRows(resources: ChapterResource[]): ChapterRow[] {
  const sorted = sortResources(resources);
  const rows: { key: string; name: string; versions: boolean; items: ChapterResource[]; annexes: ChapterResource[] }[] = [];

  for (const resource of sorted) {
    const { group } = resource;
    const members = group ? sorted.filter((other) => other.group?.id === group.id && !other.group.annex) : [];

    if (group && members.length > 1) {
      if (group.annex) continue;
      const key = `groupe-${group.id}`;
      if (rows.some((row) => row.key === key)) continue;
      rows.push({
        key,
        name: notionName(group.title),
        versions: members.some((member) => member.group?.code),
        items: members,
        annexes: sorted.filter((other) => other.group?.id === group.id && other.group.annex),
      });
      continue;
    }

    // Un cours et sa fiche d'exercices du même nom partagent leur ligne, même sans `groupe` dans l'en-tête.
    const name = notionName(resource.title);
    const twin = rows.find(
      (row) =>
        !row.key.startsWith("groupe-") &&
        normalizeChapterName(row.name) === normalizeChapterName(name) &&
        row.items.every((item) => item.kind !== resource.kind),
    );
    if (twin) twin.items.push(resource);
    else rows.push({ key: resource.href, name, versions: false, items: [resource], annexes: [] });
  }

  return rows.map((row) => ({
    ...row,
    description: (row.items.find((item) => item.description) ?? row.items[0]).description,
    items: withLabels(row.items),
    annexes: row.annexes.map((item) => ({ ...item, label: item.group?.version || item.title })),
  }));
}

export const chapterId = (name: string) => slugifyChapterName(name) || "general";

const isPrivateChapter = (name: string) => normalizeChapterName(name).includes("particulier");

/**
 * Chapitres dans l'ordre alphabétique, les fiches réservées à la fin. Deux écritures d'un même nom (accents, casse)
 * donnent un seul chapitre.
 */
export function buildChapters(resources: (ChapterResource & { chapter: string })[]): Chapter[] {
  const byId = new Map<string, { name: string; items: ChapterResource[] }>();
  for (const { chapter, ...resource } of resources) {
    const id = chapterId(chapter);
    const entry = byId.get(id) ?? { name: chapter, items: [] };
    entry.items.push(resource);
    byId.set(id, entry);
  }
  return [...byId]
    .map(([id, { name, items }]) => ({ id, name, isPrivate: isPrivateChapter(name), total: items.length, rows: buildRows(items) }))
    .sort((a, b) => Number(a.isPrivate) - Number(b.isPrivate) || a.name.localeCompare(b.name, "fr"));
}

/** Fiche commencée la plus avancée, à reprendre en premier. */
export function sheetToResume(chapters: Chapter[]): { row: ChapterRow; item: RowItem } | null {
  const started = chapters
    .flatMap((chapter) => chapter.rows)
    .flatMap((row) => row.items.map((item) => ({ row, item })))
    .filter(({ item }) => item.done > 0 && item.done < item.exercises);
  return started.sort((a, b) => b.item.done / b.item.exercises - a.item.done / a.item.exercises)[0] ?? null;
}

/** « 3 cours, 9 fiches d'exercices, 1 TP » */
export function chapterSummary(chapter: Chapter): string {
  const items = chapter.rows.flatMap((row) => row.items);
  const count = (kind: ResourceKind, one: string, many: string) => {
    const total = items.filter((item) => item.kind === kind).length;
    return total ? [`${total} ${total > 1 ? many : one}`] : [];
  };
  return [
    ...count("cours", "cours", "cours"),
    ...count("exercices", "fiche d'exercices", "fiches d'exercices"),
    ...count("tp", "TP", "TP"),
    ...count("projet", "projet", "projets"),
  ].join(", ");
}

export type ChapterStep = { href: string; name: string; label: string; kind: ResourceKind };
export type ChapterPosition = { steps: ChapterStep[]; index: number; previous: ChapterStep | null; next: ChapterStep | null };

/**
 * Place d'une fiche dans son chapitre. Les versions d'une même activité comptent pour une seule étape : après la
 * version française, « Suivante » mène à l'activité suivante, pas à la version anglaise.
 */
export function chapterPosition(rows: ChapterRow[], href: string): ChapterPosition | null {
  const flat = rows.flatMap((row) =>
    [...row.items, ...row.annexes].map((item) => ({ row, step: { href: item.href, name: row.name, label: item.label, kind: item.kind } })),
  );
  const index = flat.findIndex((entry) => entry.step.href === href);
  if (index < 0) return null;

  const { row } = flat[index];
  const neighbour = (direction: 1 | -1) => {
    let cursor = index + direction;
    while (row.versions && flat[cursor]?.row === row) cursor += direction;
    const target = flat[cursor];
    if (!target) return null;
    return target.row.versions ? (flat.find((entry) => entry.row === target.row) ?? target).step : target.step;
  };
  return { steps: flat.map((entry) => entry.step), index, previous: neighbour(-1), next: neighbour(1) };
}
