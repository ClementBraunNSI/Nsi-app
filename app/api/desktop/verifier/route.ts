import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { serializeAchievement, viewerOf } from '@/lib/desktop-catalogue';
import { buildExerciseCatalog, CHECK_CODE_LIMIT, gradeExercise } from '@/lib/exercise-catalog';
import { canAccessCourse } from '@/lib/course-access';
import { canOpenExerciseIde } from '@/lib/exercise-type';

/*
 * Application de bureau : la vérification qui compte. Les tests tournent ici, comme pour le bouton « Vérifier » du
 * site, et l'essai est enregistré de la même façon (carnet d'erreurs, suivi de frappe, validation, badges, succès).
 */

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth } = session;
  if (!canOpenExerciseIde(auth.role)) return desktopError('forbidden');

  const body = await request.json().catch(() => null) as { exerciseId?: unknown; code?: unknown; typingTrace?: unknown } | null;
  const id = typeof body?.exerciseId === 'string' ? body.exerciseId.trim() : '';
  const code = typeof body?.code === 'string' ? body.code : null;
  if (!id || id.length > 200 || code === null || code.length > CHECK_CODE_LIMIT) return desktopError('bad_request');

  const exercise = buildExerciseCatalog().exercises.find((item) => item.id === id);
  if (!exercise?.verificationCode?.trim() || !canAccessCourse(exercise, viewerOf(auth))) return desktopError('not_found');

  const result = await gradeExercise(exercise, auth, code, body?.typingTrace);
  return Response.json({
    ...result,
    newAchievements: result.newAchievements.map(serializeAchievement),
  }, { headers: DESKTOP_HEADERS });
}
