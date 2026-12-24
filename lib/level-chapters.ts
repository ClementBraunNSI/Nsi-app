import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { getResourceKind } from "./chapter-utils";
import { buildRows, chapterId, chapterPosition, type ChapterPosition, type ChapterResource } from "./chapter-rows";
import { canAccessCourse, parseAudience, type CourseAudience, type CourseViewer } from "./course-access";
import { parseCourseGroup } from "./course-groups";
import { listMarkdownFilesForContentLevel } from "./course-utils";
import { acceptsWrittenAnswer, isEditorExercise, readExerciseType } from "./exercise-type";
import { coursePath } from "./nsi-levels";

/** Ces données vont au navigateur : seulement le genre d'accès, jamais les comptes nommés dans `audience`. */
export type LevelResource = ChapterResource & { chapter: string; access: CourseAudience["kind"] };

/** Exercices à faire d'une fiche : ceux de l'éditeur et ceux à réponse écrite, pas les onglets de consignes. */
function exerciseIds(content: string): string[] {
  return [...content.matchAll(/<ExerciseSection\b([^>]*)>/g)].flatMap(([, attrs]) => {
    const id = attrs.match(/\bid="([^"]*)"/)?.[1];
    const type = readExerciseType(attrs);
    const counts = isEditorExercise(type) || acceptsWrittenAnswer(type, attrs.match(/\blabel="([^"]*)"/)?.[1]);
    return id && counts ? [id] : [];
  });
}

/** Rang de la fiche : `order` de l'en-tête, sinon le numéro qui commence le nom du fichier. */
function readOrder(value: unknown, filePath: string): number {
  const order = Number.parseInt(String(value ?? path.basename(filePath).match(/^(\d+)_/)?.[1] ?? ""), 10);
  return Number.isNaN(order) ? 999 : order;
}

/** Fiches d'un niveau que ce visiteur peut ouvrir. `validated` : exercices déjà validés par l'élève. */
export function readLevelResources(folder: string, viewer: CourseViewer, validated: ReadonlySet<string> = new Set()): LevelResource[] {
  return listMarkdownFilesForContentLevel(folder).flatMap(({ filePath, slug }) => {
    const { data, content } = matter(fs.readFileSync(filePath, "utf-8"));
    if (!canAccessCourse(data, viewer)) return [];
    const title = String(data.title || slug);
    const description = String(data.description || "");
    const ids = exerciseIds(content);
    return [
      {
        slug,
        title,
        description: description || String(data.meta || ""),
        href: coursePath(folder, slug),
        kind: getResourceKind({ title, slug, description, type: data.type }),
        order: readOrder(data.order, filePath),
        exercises: ids.length,
        done: ids.filter((id) => validated.has(id)).length,
        group: parseCourseGroup(data),
        chapter: String(data.chapter || "Général"),
        access: parseAudience(data).kind,
      },
    ];
  });
}

export type SheetChapter = { name: string; href: string; position: ChapterPosition };

/** Adresse d'un chapitre sur la page de son niveau. */
export const chapterHref = (folder: string, chapter: string) => `${coursePath(folder)}?chapitre=${chapterId(chapter)}`;

/** Chapitre d'une fiche ouverte : ses autres fiches, la précédente et la suivante. */
export function readSheetChapter(folder: string, slug: string, viewer: CourseViewer): SheetChapter | null {
  const resources = readLevelResources(folder, viewer);
  const current = resources.find((resource) => resource.slug === decodeURIComponent(slug));
  if (!current) return null;
  const id = chapterId(current.chapter);
  const position = chapterPosition(buildRows(resources.filter((resource) => chapterId(resource.chapter) === id)), current.href);
  return position && { name: current.chapter, href: chapterHref(folder, current.chapter), position };
}
