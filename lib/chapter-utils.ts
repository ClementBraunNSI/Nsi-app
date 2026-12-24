import { contentFolderFromParam, NSI_LEVELS, type NsiLevelId } from "./nsi-levels";
import CHAPTER_IMAGES from "./chapter-images.json";
import CHAPTER_OBJECTS from "./chapter-objects.json";

export type ResourceKind = "cours" | "exercices" | "tp" | "projet";

export function normalizeChapterName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function slugifyChapterName(value: string): string {
  return normalizeChapterName(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Fox of a known level (folder id or public slug). Null when that level has no file of its own. */
export function levelFoxFromNiveau(niveaux: string): string | null {
  const folder = contentFolderFromParam(niveaux.trim());
  if (!folder || !(folder in NSI_LEVELS)) return null;
  if (folder === "particuliers") return null;
  return NSI_LEVELS[folder as NsiLevelId].image;
}

/** Illustration d'un chapitre (renard du niveau dans une scène du thème, voir scripts/chapter-illustrations.mjs). */
export function chapterImageFromData(niveaux: string, chapterName: string): string | null {
  const folder = contentFolderFromParam(niveaux.trim());
  const images = folder ? (CHAPTER_IMAGES as Record<string, Record<string, string>>)[folder] : undefined;
  return images?.[normalizeChapterName(chapterName)] ?? levelFoxFromNiveau(niveaux);
}

/** Objet d'un chapitre, à poser près du renard animé : sa place et sa taille, la hauteur du renard valant 1. */
export type ChapterObject = { image: string; x: number; y: number; l: number; h: number; devant?: boolean };

/** Objet du chapitre, détouré de son illustration (scripts/objets-chapitres.py). Null quand le chapitre n'a pas la sienne. */
export function chapterObject(niveaux: string, chapterName: string): ChapterObject | null {
  const image = chapterImageFromData(niveaux, chapterName);
  return (image && (CHAPTER_OBJECTS as Record<string, ChapterObject>)[image]) || null;
}

/** Dessin à poser dans un paysage : la scène d'un chapitre sans tache ni ovale (scripts/objets-chapitres.py), le renard d'un niveau seul. */
export const dansLePaysage = (image: string) =>
  image
    .replace(/^\/images\/chapitres\/(?!scenes\/)(.+)\.png$/, "/images/chapitres/scenes/$1.webp")
    .replace(/^\/images\/fox_(\d)\.png$/, "/images/cours/renards/niveau-$1.webp");

const RESOURCE_KINDS: ResourceKind[] = ["cours", "exercices", "tp", "projet"];

function guessKind(value: string): ResourceKind | null {
  const text = normalizeChapterName(value).replace(/[^a-z0-9]+/g, " ");
  if (/\b(projet|quete)\b/.test(text)) return "projet";
  if (/\b(tp|atelier|activite|labo|lab)\b/.test(text)) return "tp";
  if (/\b(exercice|exercices|fiche)\b/.test(text)) return "exercices";
  return null;
}

/**
 * Type d'une fiche : `type: cours` (ou exercices, tp, projet) dans son en-tête ; sinon deviné d'après son titre et
 * son nom de fichier, puis d'après sa description. Une description qui parle d'un projet ne suffit pas à en faire un.
 */
export function getResourceKind(course: {
  title: string;
  slug: string;
  description: string;
  type?: unknown;
}): ResourceKind {
  const written = RESOURCE_KINDS.find((kind) => kind === course.type);
  const named = written ?? guessKind(`${course.title} ${course.slug}`);
  if (named) return named;
  const described = guessKind(course.description);
  return described && described !== "projet" ? described : "cours";
}
