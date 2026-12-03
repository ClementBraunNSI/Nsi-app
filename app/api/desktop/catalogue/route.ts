import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { knownAchievement, shapeCatalogue, viewerOf, wantsWrittenAnswers, type DesktopAchievement } from '@/lib/desktop-catalogue';
import { buildExerciseCatalog } from '@/lib/exercise-catalog';
import { canOpenExerciseIde } from '@/lib/exercise-type';

/*
 * Application de bureau : fiches et exercices accessibles à l'élève (sans tests ni correction), et sa progression.
 * La progression est lue avec le jeton de l'élève : les règles RLS de Supabase s'appliquent.
 */

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth, supabase } = session;
  if (!canOpenExerciseIde(auth.role)) return desktopError('forbidden');

  const catalog = buildExerciseCatalog();
  const sheets = shapeCatalogue(catalog.exercises, viewerOf(auth), wantsWrittenAnswers(request) ? catalog.written : undefined);
  const [progress, badges, achievements, unread] = await Promise.all([
    supabase.from('user_progress').select('exercise_id').eq('user_id', auth.user.id),
    supabase.from('badges').select('course_id').eq('user_id', auth.user.id),
    supabase.from('user_achievements').select('achievement_id').eq('user_id', auth.user.id),
    // Messages de l'enseignant pas encore lus (pastille de la messagerie).
    supabase.from('messages').select('id', { count: 'exact', head: true }).eq('recipient_id', auth.user.id).is('read_at', null),
  ]);

  return Response.json({
    user: { fullName: auth.fullName, role: auth.role, classe: auth.classe, preview: auth.isElevated },
    unreadMessages: unread.count ?? 0,
    sheets,
    done: (progress.data ?? []).map((row) => String(row.exercise_id)),
    badges: (badges.data ?? []).map((row) => String(row.course_id)),
    achievements: (achievements.data ?? [])
      .map((row) => knownAchievement(String(row.achievement_id)))
      .filter((item): item is DesktopAchievement => item !== null),
  }, { headers: DESKTOP_HEADERS });
}
