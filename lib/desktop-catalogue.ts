import type { AuthContext } from './auth';
import { ACHIEVEMENTS, achievementImage, type Achievement } from './achievements';
import { canAccessCourse, type CourseViewer } from './course-access';
import type { CatalogExercise, LabExercise, WrittenExercise } from './exercise-catalog';
import { splitStatement, type StatementParts } from './exercise-statement';
import { sheetBadgeSrc, sheetCourseIdFromAchievement } from './sheet-badge-art';
import { chapterImageFromData } from './chapter-utils';
import { gateIdsOf } from './exercise-gate';
import { getExerciseGroup } from './exercise-groups';

/** Ce que l'application de bureau reçoit d'un exercice dans le catalogue : jamais les tests ni la correction. */
export type DesktopExerciseSummary = {
  id: string;
  label: string;
  /** `reponse` : exercice sans éditeur, rendu par écrit et validé par l'enseignant (applications qui le demandent). */
  type: 'python' | 'sql' | 'reponse';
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

/**
 * Niveau sous la forme que lit lib/chapter-utils.ts : le dossier de la page (« snt », « tnsi »…). Le catalogue donne
 * le code du niveau (« SNT », « TNSI »), que chapterImageFromData ne reconnaît pas.
 */
function artLevel(item: { level: string; pagePath?: string }): string {
  return item.pagePath?.match(/^\/cours\/([^/]+)/)?.[1] ?? item.level;
}

type Member = { kind: 'editor'; item: CatalogExercise } | { kind: 'written'; item: WrittenExercise };

/**
 * Fiches accessibles à l'élève, dans l'ordre du catalogue, avec leurs exercices dans l'ordre de la fiche.
 * Avec `written`, les exercices à réponse écrite prennent leur place dans la fiche, et les fiches qui n'ont qu'eux apparaissent.
 */
export function shapeCatalogue(exercises: CatalogExercise[], viewer: CourseViewer, written?: WrittenExercise[]): DesktopSheet[] {
  const members: Member[] = exercises.map((item) => ({ kind: 'editor' as const, item }));
  if (written) {
    members.push(...written.map((item) => ({ kind: 'written' as const, item })));
    members.sort((a, b) => (a.item.position ?? 0) - (b.item.position ?? 0));
  }
  const sheets = new Map<string, DesktopSheet>();
  for (const member of members) {
    const exercise = member.item;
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
        art: chapterImageFromData(artLevel(exercise), exercise.chapter),
        gate: null,
        exercises: [],
      };
      sheets.set(exercise.courseId, sheet);
    }
    if (member.kind === 'editor') {
      if (!sheet.gate && member.item.unlockAfter) sheet.gate = { level: member.item.unlockAfter, ids: [] };
      sheet.exercises.push({
        id: member.item.id,
        label: member.item.label,
        type: member.item.type,
        hasVerification: Boolean(member.item.verificationCode?.trim()),
        localCheck: localCheckPossible(member.item),
      });
    } else {
      sheet.exercises.push({ id: member.item.id, label: member.item.label, type: 'reponse', hasVerification: false, localCheck: false });
    }
  }
  for (const sheet of sheets.values()) {
    if (!sheet.gate) continue;
    const items = sheet.exercises
      .filter((item) => item.type !== 'reponse')
      .map((item) => ({ id: item.id, difficulty: getExerciseGroup(item.label, item.id) }));
    sheet.gate.ids = gateIdsOf(items, sheet.gate.level);
    if (sheet.gate.ids.length === 0) sheet.gate = null;
  }
  return [...sheets.values()];
}

/** L'application annonce qu'elle sait afficher les réponses écrites (`?reponses=1`) : les versions plus anciennes ne les reçoivent pas. */
export function wantsWrittenAnswers(request: Request): boolean {
  return new URL(request.url).searchParams.get('reponses') === '1';
}

/**
 * Énoncé envoyé à l'application. `statement` est le découpage du site (lib/exercise-statement.ts) : pense-bêtes,
 * consignes, exemples et indices à ouvrir un par un. Les versions plus anciennes de l'application lisent `content`.
 */
export type DesktopExercise = LabExercise & { localCheck: boolean; statement: StatementParts };

/** Exercice à réponse écrite : énoncé seulement, la réponse part par /api/desktop/reponse. */
export type DesktopWrittenExercise = {
  id: string;
  label: string;
  courseId: string;
  courseTitle: string;
  content: string;
  chapter: string;
  level: string;
  pagePath?: string;
  type: 'reponse';
  hasVerification: false;
  localCheck: false;
  statement: StatementParts;
};

/** Exercices d'une fiche que l'élève peut ouvrir, dans l'ordre de la fiche (un seul aller-retour pour toute la fiche). */
export function sheetMembers(exercises: CatalogExercise[], courseId: string, viewer: CourseViewer): CatalogExercise[] {
  return exercises.filter((exercise) => exercise.courseId === courseId && canAccessCourse(exercise, viewer));
}

export function desktopExercise(publicExercise: LabExercise, exercise: CatalogExercise): DesktopExercise {
  return { ...publicExercise, localCheck: localCheckPossible(exercise), statement: splitStatement(publicExercise.content, publicExercise.label) };
}

export function desktopWrittenExercise(exercise: WrittenExercise): DesktopWrittenExercise {
  return {
    id: exercise.id,
    label: exercise.label,
    courseId: exercise.courseId,
    courseTitle: exercise.courseTitle,
    content: exercise.content,
    chapter: exercise.chapter,
    level: exercise.level,
    pagePath: exercise.pagePath,
    type: 'reponse',
    hasVerification: false,
    localCheck: false,
    statement: splitStatement(exercise.content, exercise.label),
  };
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
