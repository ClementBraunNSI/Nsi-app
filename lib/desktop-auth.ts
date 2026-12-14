import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthContext } from './auth';
import { isElevatedUser } from './course-access';

/*
 * Identité pour l'application de bureau (dossier desktop-rust/) : elle se connecte directement à Supabase
 * (clé publique) et envoie le jeton de session de l'élève dans l'en-tête Authorization, sans cookie.
 * Le jeton est vérifié par Supabase ; le profil est lu avec ce même jeton, donc sous les règles RLS de l'élève.
 * Aucune clé de service ici.
 */

const JWT = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function desktopBearer(header: string | null): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(header?.trim() ?? '');
  if (!match || match[1].length > 8192 || !JWT.test(match[1])) return null;
  return match[1];
}

export type DesktopSession = { auth: AuthContext & { user: { id: string } }; supabase: SupabaseClient; token: string };

export type DesktopAuthFailure = 'missing_token' | 'invalid_token' | 'must_change_password' | 'unavailable';

/**
 * `temporaryPassword` : laisse passer un compte qui doit encore remplacer son mot de passe provisoire.
 * Seule la route /api/desktop/mot-de-passe s'en sert, pour faire ce remplacement.
 */
export async function desktopAuth(request: Request, options: { temporaryPassword?: boolean } = {}): Promise<DesktopSession | DesktopAuthFailure> {
  const token = desktopBearer(request.headers.get('authorization'));
  if (!token) return 'missing_token';
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return 'unavailable';

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return 'invalid_token';

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name, has_private_lessons, classe, must_change_password')
    .eq('id', data.user.id)
    .maybeSingle();
  // Mot de passe provisoire : à remplacer d'abord, comme à la première connexion dans le navigateur (page /mot-de-passe).
  const mustChangePassword = Boolean(profile?.must_change_password);
  if (mustChangePassword && !options.temporaryPassword) return 'must_change_password';

  const role = typeof profile?.role === 'string' ? profile.role : null;
  return {
    supabase,
    token,
    auth: {
      user: { id: data.user.id },
      role,
      fullName: profile?.full_name || null,
      email: data.user.email?.trim() || null,
      isElevated: isElevatedUser(role),
      hasPrivateLessons: Boolean(profile?.has_private_lessons),
      classe: typeof profile?.classe === 'string' && profile.classe.trim() ? profile.classe.trim() : null,
      mustChangePassword,
      // Pas de cookie d'aperçu dans l'application de bureau : seuls les comptes admin ou enseignant y ont accès.
      previewUnlocked: isElevatedUser(role),
    },
  };
}

export const DESKTOP_HEADERS = { 'Cache-Control': 'no-store' };

/** Version des routes /api/desktop : l'application refuse de démarrer sur une version qu'elle ne connaît pas. */
export const DESKTOP_API_VERSION = 1;

export function desktopError(code: DesktopAuthFailure | 'not_found' | 'bad_request' | 'forbidden', status?: number) {
  const fallback = code === 'unavailable' ? 503 : code === 'not_found' ? 404 : code === 'bad_request' ? 400 : code === 'forbidden' || code === 'must_change_password' ? 403 : 401;
  return Response.json({ error: code }, { status: status ?? fallback, headers: DESKTOP_HEADERS });
}
