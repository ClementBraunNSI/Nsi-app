import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { checkNewPassword, clearTemporaryPasswordFlag, updatePasswordWithToken } from '@/lib/temporary-password';

/*
 * Application de bureau, première connexion : le mot de passe provisoire est remplacé, avec les règles de la page
 * /mot-de-passe du site. Supabase enregistre le nouveau mot de passe (jeton de l'élève), puis l'obligation est levée.
 * Réponses : 200 { ok }, 400 weak_password | mismatch | same_password, 403, 409 not_needed, 503 save_failed.
 */

export const dynamic = 'force-dynamic';

function refuse(error: string, status: number) {
  return Response.json({ error }, { status, headers: DESKTOP_HEADERS });
}

export async function POST(request: Request) {
  const session = await desktopAuth(request, { temporaryPassword: true });
  if (typeof session === 'string') return desktopError(session);
  const { auth, token } = session;
  // Déjà remplacé (sur le site, ou par un premier envoi) : l'application termine simplement la connexion.
  if (!auth.mustChangePassword) return refuse('not_needed', 409);
  if (auth.role !== 'student' || auth.hasPrivateLessons) return desktopError('forbidden');

  const body = await request.json().catch(() => null);
  const checked = checkNewPassword(body?.password, body?.confirm);
  if ('error' in checked) return refuse(checked.error, 400);

  const failure = await updatePasswordWithToken(token, checked.password);
  if (failure) return refuse(failure, failure === 'save_failed' ? 503 : 400);
  if (!(await clearTemporaryPasswordFlag(auth.user.id))) return refuse('save_failed', 503);
  return Response.json({ ok: true }, { headers: DESKTOP_HEADERS });
}
