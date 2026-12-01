import type { AuthContext } from './auth';
import { ACHIEVEMENTS, achievementImage, type Achievement } from './achievements';
import { canAccessCourse, type CourseViewer } from './course-access';
import type { CatalogExercise, LabExercise } from './exercise-catalog';
import { sheetBadgeSrc, sheetCourseIdFromAchievement } from './sheet-badge-art';
import { chapterImageFromData } from './chapter-utils';
import { gateIdsOf } from './exercise-gate';
import { getExerciseGroup } from './exercise-groups';

/** Ce que l'application de bureau reçoit d'un exercice dans le catalogue : jamais les tests ni la correction. */
export type DesktopExerciseSummary = {
  id: string;
  label: string;
  type: 'python' | 'sql';
  hasVerification: boolean;
  /** Vérification possible dans le Python de l'application (Python sans module externe ni fichier fourni). */
  localCheck: boolean;
};

export type DesktopSheet = {
  courseId: string;
  courseTitle: string;
  chapter: string;
  level: string;
  pagePath: string | null;
  badge: string | null;
  /** Illustration du chapitre (renard du niveau), chemin sur le site. */
  art: string | null;
  /**
   * Verrou de la fiche (`unlockAfter`), même règle que sur le site (lib/exercise-gate.ts) : les exercices de `ids`
   * s'ouvrent un par un, dans cet ordre, et le reste de la fiche quand ils sont tous validés.
   */
  gate: { level: string; ids: string[] } | null;
  exercises: DesktopExerciseSummary[];
};

export function viewerOf(auth: AuthContext): CourseViewer {
  return {
    isElevated: auth.isElevated,
    isAuthenticated: Boolean(auth.user),
    userId: auth.user?.id ?? null,
    userEmail: auth.email,
    hasPrivateLessons: auth.hasPrivateLessons,
    classe: auth.classe,
  };
}

export function localCheckPossible(exercise: Pick<CatalogExercise, 'type' | 'verificationCode' | 'pythonPackages' | 'files'>): boolean {
  // Le bac à sable de l'application n'a pas de dossier où écrire les <Fichier> : la vérification passe par le site.
  return exercise.type === 'python'
    && Boolean(exercise.verificationCode?.trim())
    && (exercise.pythonPackages?.length ?? 0) === 0
    && (exercise.files?.length ?? 0) === 0;
}

/** Fiches accessibles à l'élève, dans l'ordre du catalogue, avec leurs exercices dans l'ordre de la fiche. */
export function shapeCatalogue(exercises: CatalogExercise[], viewer: CourseViewer): DesktopSheet[] {
  const sheets = new Map<string, DesktopSheet>();
  for (const exercise of exercises) {
    if (!canAccessCourse(exercise, viewer)) continue;
    let sheet = sheets.get(exercise.courseId);
    if (!sheet) {
      sheet = {
        courseId: exercise.courseId,
        courseTitle: exercise.courseTitle,
        chapter: exercise.chapter,
        level: exercise.level,
        pagePath: exercise.pagePath ?? null,
        badge: sheetBadgeSrc(exercise.courseId),
        art: chapterImageFromData(exercise.level, exercise.chapter),
        gate: exercise.unlockAfter ? { level: exercise.unlockAfter, ids: [] } : null,
        exercises: [],
      };
      sheets.set(exercise.courseId, sheet);
    }
    sheet.exercises.push({
      id: exercise.id,
      label: exercise.label,
      type: exercise.type,
      hasVerification: Boolean(exercise.verificationCode?.trim()),
      localCheck: localCheckPossible(exercise),
    });
  }
  for (const sheet of sheets.values()) {
    if (!sheet.gate) continue;
    const items = sheet.exercises.map((item) => ({ id: item.id, difficulty: getExerciseGroup(item.label, item.id) }));
    sheet.gate.ids = gateIdsOf(items, sheet.gate.level);
    if (sheet.gate.ids.length === 0) sheet.gate = null;
  }
  return [...sheets.values()];
}

export type DesktopExercise = LabExercise & { localCheck: boolean };

/** Exercices d'une fiche que l'élève peut ouvrir, dans l'ordre de la fiche (un seul aller-retour pour toute la fiche). */
export function sheetMembers(exercises: CatalogExercise[], courseId: string, viewer: CourseViewer): CatalogExercise[] {
  return exercises.filter((exercise) => exercise.courseId === courseId && canAccessCourse(exercise, viewer));
}

export function desktopExercise(publicExercise: LabExercise, exercise: CatalogExercise): DesktopExercise {
  return { ...publicExercise, localCheck: localCheckPossible(exercise) };
}

/** Succès sans les champs propres à React (icône, condition), avec leur illustration. */
export type DesktopAchievement = { id: string; title: string; description: string; color: string; image: string | null };

export function serializeAchievement(achievement: Achievement): DesktopAchievement {
  const sheet = sheetCourseIdFromAchievement(achievement.id);
  return {
    id: achievement.id,
    title: achievement.title,
    description: achievement.description,
    color: achievement.color,
    image: achievementImage(achievement.id) ?? (sheet ? sheetBadgeSrc(sheet) : null),
  };
}

export function knownAchievement(id: string): DesktopAchievement | null {
  const found = ACHIEVEMENTS.find((item) => item.id === id);
  return found ? serializeAchievement(found) : null;
}
