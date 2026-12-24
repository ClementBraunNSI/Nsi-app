/**
 * Progression de l'élève sur son niveau, lue dans les fichiers de cours. Module serveur ordinaire, sans 'use server'.
 * Les chapitres, leurs noms et leur ordre sont ceux de la page du niveau (lib/chapter-rows.ts) ; les exercices de
 * chaque fiche viennent du catalogue, dans l'ordre de la fiche.
 */
import type { AuthContext } from '@/lib/auth';
import { viewerFromAuth } from '@/lib/auth';
import { buildChapters, notionName } from '@/lib/chapter-rows';
import { chapterImageFromData } from '@/lib/chapter-utils';
import { canAccessCourse } from '@/lib/course-access';
import { sheetProgress, type ChapterProgress, type SheetProgress } from '@/lib/espace';
import { buildExerciseCatalog } from '@/lib/exercise-catalog';
import { readLevelResources } from '@/lib/level-chapters';
import { getNsiLevel, profileCodeToLevelId } from '@/lib/nsi-levels';

export type CatalogPage = {
  href: string;
  title: string;
  chapter: string;
  level: string;
  courseIds: string[];
  entries: { id: string; label: string; type?: string }[];
  unlockAfter?: string;
};

/** Pages d'exercices ouvertes à ce compte : exercices de l'éditeur et réponses écrites, dans l'ordre de la fiche. */
export function accessiblePages(auth: AuthContext): Map<string, CatalogPage> {
  const viewer = viewerFromAuth(auth);
  const { exercises, written } = buildExerciseCatalog();
  const pages = new Map<string, CatalogPage>();
  const items = [
    ...exercises.map((item) => ({ ...item, type: item.type as string | undefined, unlockAfter: item.unlockAfter })),
    ...written.map((item) => ({ ...item, type: 'lecture' as string | undefined, unlockAfter: undefined })),
  ].sort((a, b) => a.position - b.position);
  for (const item of items) {
    if (!item.pagePath || !canAccessCourse(item, viewer)) continue;
    const page = pages.get(item.pagePath) ?? {
      href: item.pagePath,
      title: item.courseTitle,
      chapter: item.chapter,
      level: item.level,
      courseIds: [],
      entries: [],
    };
    if (!page.courseIds.includes(item.courseId)) page.courseIds.push(item.courseId);
    page.unlockAfter ??= item.unlockAfter;
    page.entries.push({ id: item.id, label: item.label, type: item.type });
    pages.set(item.pagePath, page);
  }
  return pages;
}

/** Niveau du profil ; à défaut, celui où l'élève a validé le plus d'exercices. */
export function levelFolderOf(profileLevel: string | null, pages: Map<string, CatalogPage>, completed: ReadonlySet<string>): string | null {
  const known = (code: string | null) => {
    const folder = code ? profileCodeToLevelId(code) : null;
    return folder && /^[0-4]$/.test(folder) ? folder : null;
  };
  const own = known(profileLevel);
  if (own) return own;
  const counts = new Map<string, number>();
  for (const page of pages.values()) {
    const done = page.entries.filter((entry) => completed.has(entry.id)).length;
    if (done) counts.set(page.level, (counts.get(page.level) ?? 0) + done);
  }
  return known([...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null);
}

/** Chapitres du niveau qui ont des exercices, dans l'ordre de la page du niveau, fiches réservées à l'élève comprises. */
export function levelProgress(folder: string, auth: AuthContext, pages: Map<string, CatalogPage>, completed: ReadonlySet<string>): ChapterProgress[] {
  const viewer = viewerFromAuth(auth);
  const code = getNsiLevel(folder).profileCode;
  const personal = readLevelResources('particuliers', viewer)
    .filter((sheet) => sheet.access === 'accounts' && pages.get(sheet.href)?.level === code)
    .map((sheet) => ({ ...sheet, chapter: auth.hasPrivateLessons ? 'Cours particuliers' : 'Fiches particulières' }));
  return buildChapters([...readLevelResources(folder, viewer), ...personal]).flatMap((chapter) => {
    const sheets = chapter.rows
      .flatMap((row) => [...row.items, ...row.annexes].map((item) => ({ row, item })))
      .flatMap(({ row, item }): SheetProgress[] => {
        const page = pages.get(item.href);
        if (!page) return [];
        // Deux fiches sur la même ligne : leur propre titre les distingue, sinon leur type (« TP »).
        const several = [...row.items, ...row.annexes].filter((other) => pages.has(other.href)).length > 1;
        const own = notionName(item.title);
        const name = !several ? row.name : own === row.name ? `${row.name} (${item.label})` : own;
        return [sheetProgress({ href: item.href, name, ids: page.entries.map((entry) => entry.id) }, completed)];
      });
    if (sheets.length === 0) return [];
    const sum = (key: 'done' | 'total') => sheets.reduce((total, sheet) => total + sheet[key], 0);
    return [{ id: chapter.id, name: chapter.name, image: chapterImageFromData(folder, chapter.name) || null, sheets, done: sum('done'), total: sum('total') }];
  });
}
