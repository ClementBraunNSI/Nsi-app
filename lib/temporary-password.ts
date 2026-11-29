/**
 * Mot de passe provisoire (donné en classe, ou réinitialisé par l'enseignant) remplacé à la première connexion.
 * Mêmes règles pour la page /mot-de-passe du site (app/actions/password.ts) et pour l'application de bureau
 * (app/api/desktop/mot-de-passe).
 */
import { createAdminClient } from '../utils/supabase/admin';

export const PASSWORD_MIN_LENGTH = 8;
/** Limite de Supabase (bcrypt). */
export const PASSWORD_MAX_LENGTH = 72;

export type PasswordInputError = 'weak_password' | 'mismatch';
export type PasswordSaveError = 'weak_password' | 'same_password' | 'save_failed';

/** Saisie du nouveau mot de passe : longueur, puis confirmation identique. */
export function checkNewPassword(password: unknown, confirm: unknown): { password: string } | { error: PasswordInputError } {
  const next = typeof password === 'string' ? password : '';
  const again = typeof confirm === 'string' ? confirm : '';
  if (next.length < PASSWORD_MIN_LENGTH || next.length > PASSWORD_MAX_LENGTH) return { error: 'weak_password' };
  if (next !== again) return { error: 'mismatch' };
  return { password: next };
}

/** Refus de Supabase Auth : mot de passe trop faible ou déjà divulgué, identique à l'actuel, ou autre échec. */
export function passwordUpdateError(error: { code?: unknown; message?: unknown } | null | undefined): PasswordSaveError {
  const code = typeof error?.code === 'string' ? error.code.toLowerCase() : '';
  const message = typeof error?.message === 'string' ? error.message.toLowerCase() : '';
  if (code === 'same_password' || message.includes('different from the old')) return 'same_password';
  if (code === 'weak_password' || ['weak', 'pwned', 'leaked', 'known'].some((word) => message.includes(word))) return 'weak_password';
  return 'save_failed';
}

/**
 * Nouveau mot de passe enregistré avec le jeton de l'élève, comme `updateUser` sur le site : les règles de Supabase
 * (longueur, mots de passe divulgués) s'appliquent. Appel direct, car `updateUser` exige une session stockée dans le client.
 */
export async function updatePasswordWithToken(token: string, password: string): Promise<PasswordSaveError | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return 'save_failed';
  try {
    const response = await fetch(new URL('/auth/v1/user', url), {
      method: 'PUT',
      headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return null;
    const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    // Supabase renvoie le motif dans `code` (versions récentes de l'API) ou dans `error_code`.
    return passwordUpdateError({
      code: typeof data?.code === 'string' ? data.code : data?.error_code,
      message: data?.msg ?? data?.message ?? data?.error_description,
    });
  } catch {
    return 'save_failed';
  }
}

/** L'obligation de changer de mot de passe est levée. Clé de service : un élève ne modifie pas son propre profil. */
export async function clearTemporaryPasswordFlag(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin) return false;
  const { error } = await admin.from('profiles').update({ must_change_password: false }).eq('id', userId).eq('role', 'student');
  return !error;
}
