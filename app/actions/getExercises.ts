
'use server';

import { getAuthContext, viewerFromAuth } from '@/lib/auth';
import { sendAchievement, type SentAchievement } from '@/lib/achievements';
import { canAccessCourse } from '@/lib/course-access';
import { canOpenExerciseIde } from '@/lib/exercise-type';
import { CHECK_UNAVAILABLE, everyTestPassed, type RunReport } from '@/lib/python-check';
import { parseErrorSummary, summarizeReport, type ErrorSummary } from '@/lib/error-notebook';
import { loadPracticeSession, markPracticeSolved } from '@/lib/practice-server';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { exerciseFilesFor, projectLibraryFor, toPublicExercisesFor } from '@/lib/project-library-server';
import {
  buildExerciseCatalog,
  CHECK_CODE_LIMIT,
  gradeExercise,
  runCatalogCheck,
  unavailableCheck,
  type ExerciseCheckResult,
  type ExternalExercise,
  type LabExercise,
  type WrittenExercise,
  type ExerciseSheet,
} from '@/lib/exercise-catalog';

export type { ExerciseCheckResult, ExternalExercise, LabExercise, WrittenExercise, ExerciseSheet };

/** Résultat d'une vérification, avec des succès que le navigateur peut recevoir. */
export type SentCheckResult = Omit<ExerciseCheckResult, 'newAchievements'> & { newAchievements: SentAchievement[] };

export type SheetSummary = {
  courseId: string;
  courseTitle: string;
  chapter: string;
};

/** Fiches Python/SQL que l’élève peut terminer, une ligne par course id. */
export async function listAccessibleSheetSummaries(): Promise<SheetSummary[]> {
  const auth = await getAuthContext();
  const sheets = new Map<string, SheetSummary>();
  for (const exercise of buildExerciseCatalog().exercises) {
    if (!canAccessCourse(exercise, viewerFromAuth(auth))) continue;
    if (sheets.has(exercise.courseId)) continue;
    sheets.set(exercise.courseId, {
      courseId: exercise.courseId,
      courseTitle: exercise.courseTitle,
      chapter: exercise.chapter,
    });
  }
  return [...sheets.values()];
}

export async function getAllExercises(): Promise<LabExercise[]> {
  const auth = await getAuthContext();
  return toPublicExercisesFor(buildExerciseCatalog().exercises.filter((ex) => canAccessCourse(ex, viewerFromAuth(auth))), auth);
}

export async function getExercisesForCourses(courseIds: string[]): Promise<LabExercise[]> {
  const ids = [...new Set(courseIds.map((id) => String(id || '').trim()).filter(Boolean))];
  if (ids.length === 0) return [];

  const allowed = new Set(ids);
  const auth = await getAuthContext();
  return toPublicExercisesFor(
    buildExerciseCatalog().exercises.filter((ex) => allowed.has(ex.courseId) && canAccessCourse(ex, viewerFromAuth(auth))),
    auth,
  );
}

export type TrackedExercise = {
  id: string;
  label: string;
  courseId: string;
  courseTitle: string;
  chapter: string;
  level: string;
};

/** Exercices Python/SQL suivis. Les points de cours et le BTS (hors éditeur) n'y figurent pas. */
export async function listTrackedExercises(): Promise<TrackedExercise[]> {
  const auth = await getAuthContext();
  if (!auth.user || !auth.isElevated) return [];

  return buildExerciseCatalog().exercises.map((exercise) => ({
    id: exercise.id,
    label: exercise.label,
    courseId: exercise.courseId,
    courseTitle: exercise.courseTitle,
    chapter: exercise.chapter,
    level: exercise.level,
  }));
}

export async function listExerciseSheets(): Promise<ExerciseSheet[]> {
  const auth = await getAuthContext();
  if (!auth.isElevated) return [];

  const sheets = new Map<string, ExerciseSheet>();
  for (const ex of buildExerciseCatalog().exercises) {
    const current = sheets.get(ex.courseId);
    if (current) {
      current.exerciseCount += 1;
      continue;
    }
    sheets.set(ex.courseId, {
      courseId: ex.courseId,
      courseTitle: ex.courseTitle,
      chapter: ex.chapter,
      level: ex.level,
      exerciseCount: 1,
    });
  }

  return [...sheets.values()].sort(
    (a, b) =>
      a.level.localeCompare(b.level, 'fr') ||
      a.chapter.localeCompare(b.chapter, 'fr') ||
      a.courseTitle.localeCompare(b.courseTitle, 'fr'),
  );
}

export type ExerciseSheetNav = {
  index: number;
  total: number;
  marker: string;
  previous: { id: string; label: string } | null;
  next: { id: string; label: string } | null;
};

function sheetMarker(label: string, index: number) {
  const match = label.match(/^(\d+(?:\.\d+)*)\b/);
  return match?.[1] ?? String(index);
}

/** Editor exercises of the same sheet, in fiche order. Course points and non-editor sections are already absent from the catalog. */
export async function getExerciseSheetNav(exerciseId: string): Promise<ExerciseSheetNav | null> {
  const id = String(exerciseId || '').trim();
  if (!id || id.length > 200) return null;

  const auth = await getAuthContext();
  if (!auth.user) return null;

  const { exercises } = buildExerciseCatalog();
  const current = exercises.find((item) => item.id === id);
  if (!current || !canAccessCourse(current, viewerFromAuth(auth))) return null;

  const sheet = exercises.filter((item) => item.courseId === current.courseId && canAccessCourse(item, viewerFromAuth(auth)));
  const position = sheet.findIndex((item) => item.id === current.id);
  if (position < 0 || sheet.length === 0) return null;

  const index = position + 1;
  return {
    index,
    total: sheet.length,
    marker: sheetMarker(current.label, index),
    previous: position > 0 ? { id: sheet[position - 1].id, label: sheet[position - 1].label } : null,
    next: position < sheet.length - 1 ? { id: sheet[position + 1].id, label: sheet[position + 1].label } : null,
  };
}

export async function getExerciseById(exerciseId: string): Promise<LabExercise | null> {
  const id = String(exerciseId || '').trim();
  if (!id || id.length > 200) return null;

  const auth = await getAuthContext();
  if (!auth.user) return null;

  const exercise = buildExerciseCatalog().exercises.find((item) => item.id === id);
  if (!exercise || !canAccessCourse(exercise, viewerFromAuth(auth))) return null;
  return (await toPublicExercisesFor([exercise], auth))[0];
}

/**
 * Bibliothèque d'un projet (`bibliotheque:` dans l'en-tête du cours) faite des exercices réussis de l'élève connecté :
 * le lecteur pygame la reprend dans son fichier foxmon_regles.py.
 */
export async function getMyProjectLibrary(module: string): Promise<string | null> {
  const name = String(module || '').trim();
  if (!/^[A-Za-z_]\w{0,60}$/.test(name)) return null;
  const auth = await getAuthContext();
  if (!auth.user) return null;
  return projectLibraryFor(name, auth);
}

/** Exercice présent sur une fiche, mais pas réalisable dans l'éditeur Python/SQL. */
/** Exercice à réponse écrite que l'utilisateur connecté a le droit de voir. */
export async function findWrittenExercise(exerciseId: string): Promise<Omit<WrittenExercise, 'audience'> | null> {
  const id = String(exerciseId || '').trim();
  if (!id || id.length > 200) return null;

  const auth = await getAuthContext();
  if (!auth.user) return null;

  const exercise = buildExerciseCatalog().written.find((item) => item.id === id);
  if (!exercise || !canAccessCourse(exercise, viewerFromAuth(auth))) return null;
  const { audience: _audience, ...rest } = exercise;
  return rest;
}

/** Niveau, code de départ et correction d'un exercice : référence du suivi de frappe, pour l'enseignant seulement. */
export async function getExerciseReference(exerciseId: string): Promise<{ type: 'python' | 'sql'; level: string; starter: string; correction: string } | null> {
  const auth = await getAuthContext();
  if (!auth.user || !auth.isElevated) return null;
  const exercise = buildExerciseCatalog().exercises.find((item) => item.id === exerciseId);
  if (!exercise) return null;
  return { type: exercise.type, level: exercise.level, starter: exercise.starterCode ?? '', correction: exercise.correctionCode ?? '' };
}

/** Libellés de tous les exercices, éditeur et réponse écrite : pour l'écran de correction. */
export async function listExerciseLabels(): Promise<Record<string, { label: string; courseTitle: string; pagePath?: string; type?: 'python' | 'sql' }>> {
  const auth = await getAuthContext();
  if (!auth.user || !auth.isElevated) return {};
  const { exercises, written } = buildExerciseCatalog();
  const labels: Record<string, { label: string; courseTitle: string; pagePath?: string; type?: 'python' | 'sql' }> = {};
  for (const item of written) {
    labels[item.id] = { label: item.label, courseTitle: item.courseTitle, pagePath: item.pagePath };
  }
  for (const item of exercises) {
    labels[item.id] = { label: item.label, courseTitle: item.courseTitle, pagePath: item.pagePath, type: item.type };
  }
  return labels;
}

export async function getExternalExercise(exerciseId: string): Promise<ExternalExercise | null> {
  const id = String(exerciseId || '').trim();
  if (!id || id.length > 200) return null;

  const auth = await getAuthContext();
  if (!auth.user) return null;

  const exercise = buildExerciseCatalog().external.find((item) => item.id === id);
  if (!exercise || !canAccessCourse(exercise, viewerFromAuth(auth))) {
    return null;
  }
  const { audience: _audience, ...rest } = exercise;
  return rest;
}

/** Grade on the server. The verification source stays here; the browser receives the report only. */
export async function checkExerciseSolution(exerciseId: string, code: string, typingTrace?: unknown): Promise<SentCheckResult> {
  const id = String(exerciseId || '').trim();
  const source = String(code ?? '');
  if (!id || id.length > 200 || source.length > CHECK_CODE_LIMIT) return unavailableCheck();

  const auth = await getAuthContext();
  if (!auth.user || !canOpenExerciseIde(auth.role)) return unavailableCheck();

  const exercise = buildExerciseCatalog().exercises.find((item) => item.id === id);
  if (!exercise?.verificationCode?.trim() || !canAccessCourse(exercise, viewerFromAuth(auth))) return unavailableCheck();
  const result = await gradeExercise(exercise, auth, source, typingTrace);
  return { ...result, newAchievements: result.newAchievements.map(sendAchievement) };
}

// ---------- Entraînement chronométré ----------

export type PracticeCheckResult = ExerciseCheckResult & { expired?: boolean };

/**
 * Vérification d'un exercice du sujet blanc : mêmes tests et même enregistrement qu'un exercice de fiche
 * (l'essai compte pour la progression et le carnet d'erreurs), à condition que l'entraînement soit en cours.
 */
export async function checkPracticeSolution(sessionId: string, exerciseId: string, code: string, typingTrace?: unknown): Promise<PracticeCheckResult> {
  const id = String(exerciseId || '').trim();
  const source = String(code ?? '');
  if (!id || id.length > 200 || source.length > CHECK_CODE_LIMIT || !UUID.test(String(sessionId))) return unavailableCheck();

  const auth = await getAuthContext();
  if (!auth.user || !canOpenExerciseIde(auth.role)) return unavailableCheck();

  const session = await loadPracticeSession(String(sessionId));
  if (!session || !session.exerciseIds.includes(id)) return unavailableCheck();
  if (!session.running) return { report: practiceOverReport(), newBadge: false, newAchievements: [], recorded: false, expired: true };

  const exercise = buildExerciseCatalog().exercises.find((item) => item.id === id);
  if (!exercise?.verificationCode?.trim() || !canAccessCourse(exercise, viewerFromAuth(auth))) return unavailableCheck();
  const result = await gradeExercise(exercise, auth, source, typingTrace, { quiet: true });
  if (everyTestPassed(result.report)) await markPracticeSolved(auth.user.id, session.id, exercise.id);
  return result;
}

function practiceOverReport(): RunReport {
  return {
    status: 'failure',
    validated: false,
    tests: [{ ok: false, label: "L'entraînement est terminé.", detail: "Le temps est écoulé : le code n'est plus vérifié." }],
    prints: '',
    testPrints: '',
    stderr: '',
    testsSkipped: true,
  };
}

// ---------- Carnet d'erreurs ----------

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Essai refusé enregistré avant le carnet d'erreurs (colonne error vide) : le code est relancé une fois
 * avec la vérification actuelle de l'exercice, et le résumé est gardé dans l'essai pour les fois suivantes.
 * Lecture par la session de l'élève (RLS : ses propres essais seulement), écriture avec la clé de service.
 */
export async function analyzeMySubmission(submissionId: string): Promise<ErrorSummary | null> {
  const id = String(submissionId || '').trim();
  if (!UUID.test(id)) return null;
  const auth = await getAuthContext();
  if (!auth.user || auth.isElevated) return null;

  const supabase = await createClient();
  const { data: row } = await supabase
    .from('exercise_submissions')
    .select('id, exercise_id, content, passed, kind, error')
    .eq('id', id)
    .eq('user_id', auth.user.id)
    .maybeSingle();
  if (!row || row.kind !== 'code' || row.passed !== false) return null;
  const stored = parseErrorSummary(row.error);
  if (stored) return stored;

  const exercise = buildExerciseCatalog().exercises.find((item) => item.id === row.exercise_id);
  if (!exercise || exercise.type !== 'python' || !exercise.verificationCode?.trim()) return null;
  const report = await runCatalogCheck(exercise, String(row.content ?? ''), await exerciseFilesFor(exercise, auth));
  // Le serveur n'a pas pu lancer la vérification : rien n'est gardé, un nouvel essai sera fait plus tard.
  if (report.error === CHECK_UNAVAILABLE) return null;
  const summary: ErrorSummary = summarizeReport(report) ?? { kind: 'autre', message: "Ce code passe les tests actuels de l'exercice : ils ont changé depuis l'essai." };
  await createAdminClient()?.from('exercise_submissions').update({ error: summary }).eq('id', id).eq('user_id', auth.user.id);
  return summary;
}
