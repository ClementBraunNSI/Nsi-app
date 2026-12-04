import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { desktopExercise, desktopWrittenExercise, sheetMembers, viewerOf, wantsWrittenAnswers } from '@/lib/desktop-catalogue';
import { buildExerciseCatalog, toPublicExercise } from '@/lib/exercise-catalog';
import { canAccessCourse } from '@/lib/course-access';
import { canOpenExerciseIde } from '@/lib/exercise-type';

/*
 * Application de bureau : énoncé, code de départ et réglages d'un exercice (`?id=`), ou de tous les exercices
 * d'une fiche (`?fiche=`), pour que la suite de la fiche s'ouvre sans attendre. Jamais les tests ni la correction.
 * Avec `reponses=1`, les exercices à réponse écrite viennent aussi, à leur place dans la fiche.
 */

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth } = session;
  if (!canOpenExerciseIde(auth.role)) return desktopError('forbidden');

  const params = new URL(request.url).searchParams;
  const withWritten = wantsWrittenAnswers(request);
  const catalog = buildExerciseCatalog();
  const viewer = viewerOf(auth);
  const sheet = params.get('fiche')?.trim() ?? '';
  if (sheet) {
    if (sheet.length > 200) return desktopError('bad_request');
    const editor = sheetMembers(catalog.exercises, sheet, viewer)
      .map((exercise) => ({ position: exercise.position, value: desktopExercise(toPublicExercise(exercise), exercise) as object }));
    const written = withWritten
      ? catalog.written
        .filter((exercise) => exercise.courseId === sheet && canAccessCourse(exercise, viewer))
        .map((exercise) => ({ position: exercise.position, value: desktopWrittenExercise(exercise) as object }))
      : [];
    const members = [...editor, ...written].sort((a, b) => a.position - b.position);
    if (members.length === 0) return desktopError('not_found');
    return Response.json({ exercises: members.map((member) => member.value) }, { headers: DESKTOP_HEADERS });
  }

  const id = params.get('id')?.trim() ?? '';
  if (!id || id.length > 200) return desktopError('bad_request');
  const exercise = catalog.exercises.find((item) => item.id === id);
  if (exercise && canAccessCourse(exercise, viewer)) {
    return Response.json(desktopExercise(toPublicExercise(exercise), exercise), { headers: DESKTOP_HEADERS });
  }
  const written = withWritten ? catalog.written.find((item) => item.id === id) : undefined;
  if (written && canAccessCourse(written, viewer)) {
    return Response.json(desktopWrittenExercise(written), { headers: DESKTOP_HEADERS });
  }
  return desktopError('not_found');
}
