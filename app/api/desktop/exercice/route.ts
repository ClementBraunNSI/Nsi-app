import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { desktopExercise, sheetMembers, viewerOf } from '@/lib/desktop-catalogue';
import { buildExerciseCatalog, toPublicExercise } from '@/lib/exercise-catalog';
import { canAccessCourse } from '@/lib/course-access';
import { canOpenExerciseIde } from '@/lib/exercise-type';

/*
 * Application de bureau : énoncé, code de départ et réglages d'un exercice (`?id=`), ou de tous les exercices
 * d'une fiche (`?fiche=`), pour que la suite de la fiche s'ouvre sans attendre. Jamais les tests ni la correction.
 */

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth } = session;
  if (!canOpenExerciseIde(auth.role)) return desktopError('forbidden');

  const params = new URL(request.url).searchParams;
  const sheet = params.get('fiche')?.trim() ?? '';
  if (sheet) {
    if (sheet.length > 200) return desktopError('bad_request');
    const members = sheetMembers(buildExerciseCatalog().exercises, sheet, viewerOf(auth));
    if (members.length === 0) return desktopError('not_found');
    return Response.json(
      { exercises: members.map((exercise) => desktopExercise(toPublicExercise(exercise), exercise)) },
      { headers: DESKTOP_HEADERS },
    );
  }

  const id = params.get('id')?.trim() ?? '';
  if (!id || id.length > 200) return desktopError('bad_request');
  const exercise = buildExerciseCatalog().exercises.find((item) => item.id === id);
  if (!exercise || !canAccessCourse(exercise, viewerOf(auth))) return desktopError('not_found');
  return Response.json(desktopExercise(toPublicExercise(exercise), exercise), { headers: DESKTOP_HEADERS });
}
