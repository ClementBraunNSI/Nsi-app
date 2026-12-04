import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { viewerOf } from '@/lib/desktop-catalogue';
import { buildExerciseCatalog } from '@/lib/exercise-catalog';
import { canAccessCourse } from '@/lib/course-access';
import { canOpenExerciseIde } from '@/lib/exercise-type';
import { saveWrittenAnswer, SUBMISSION_LIMIT } from '@/lib/submissions';

/*
 * Application de bureau : réponse écrite à un exercice sans éditeur, comme components/WrittenAnswer.tsx sur le site.
 * GET `?id=` : dernière réponse rendue et retour de l'enseignant. POST : nouvelle réponse, en attente de correction.
 */

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth, supabase } = session;
  if (!canOpenExerciseIde(auth.role)) return desktopError('forbidden');

  const id = new URL(request.url).searchParams.get('id')?.trim() ?? '';
  if (!id || id.length > 200) return desktopError('bad_request');
  const exercise = buildExerciseCatalog().written.find((item) => item.id === id);
  if (!exercise || !canAccessCourse(exercise, viewerOf(auth))) return desktopError('not_found');

  // Lue avec le jeton de l'élève : les règles RLS de Supabase s'appliquent.
  const { data } = await supabase
    .from('exercise_submissions')
    .select('status, feedback, content, created_at')
    .eq('user_id', auth.user.id)
    .eq('exercise_id', id)
    .eq('kind', 'reponse')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return Response.json({
    last: data
      ? { status: String(data.status), feedback: data.feedback ? String(data.feedback) : null, content: String(data.content ?? ''), createdAt: String(data.created_at) }
      : null,
  }, { headers: DESKTOP_HEADERS });
}

export async function POST(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth } = session;
  if (!canOpenExerciseIde(auth.role)) return desktopError('forbidden');

  const body = await request.json().catch(() => null) as { exerciseId?: unknown; content?: unknown } | null;
  const id = typeof body?.exerciseId === 'string' ? body.exerciseId.trim() : '';
  const content = typeof body?.content === 'string' ? body.content : null;
  if (!id || id.length > 200 || content === null || content.length > SUBMISSION_LIMIT + 1000) return desktopError('bad_request');

  const exercise = buildExerciseCatalog().written.find((item) => item.id === id);
  if (!exercise || !canAccessCourse(exercise, viewerOf(auth))) return desktopError('not_found');

  const result = await saveWrittenAnswer({ userId: auth.user.id, role: auth.role, exercise, content });
  // Refus (réponse vide, compte enseignant…) en 200 avec `ok: false` : l'application affiche le message tel quel.
  return Response.json(result, { headers: DESKTOP_HEADERS });
}
