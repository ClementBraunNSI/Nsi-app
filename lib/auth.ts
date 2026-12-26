import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { isElevatedUser, type CourseViewer } from "@/lib/course-access";
import { PREVIEW_COOKIE, isValidPreviewToken } from "@/lib/preview-access";

export type AuthContext = {
  user: { id: string } | null;
  role: string | null;
  fullName: string | null;
  email: string | null;
  isElevated: boolean;
  hasPrivateLessons: boolean;
  classe: string | null;
  mustChangePassword: boolean;
  /** Parcours d'aperçu (content/iai) : compte admin ou enseignant, ou code d'aperçu saisi dans ce navigateur. */
  previewUnlocked: boolean;
};

export function viewerFromAuth(auth: AuthContext): CourseViewer {
  return {
    isElevated: auth.isElevated,
    isAuthenticated: Boolean(auth.user),
    userId: auth.user?.id ?? null,
    userEmail: auth.email,
    hasPrivateLessons: auth.hasPrivateLessons,
    classe: auth.classe,
    previewUnlocked: auth.previewUnlocked,
  };
}

function safeNextPath(next?: string | null): string {
  if (!next || !next.startsWith("/") || /^\/[\\/\s]/.test(next)) return "/espace";
  return next;
}

/**
 * Session et profil de l'utilisateur, lus une seule fois par requête : la page, ses métadonnées
 * et les actions qu'elle appelle partagent le même résultat au lieu de rappeler Supabase.
 */
export const getAuthContext = cache(loadAuthContext);

export async function hasPreviewCookie(): Promise<boolean> {
  try {
    const store = await cookies();
    return isValidPreviewToken(store.get(PREVIEW_COOKIE)?.value);
  } catch {
    return false;
  }
}

type AuthProfile = { role?: unknown; full_name?: string | null; has_private_lessons?: unknown; classe?: unknown; must_change_password?: unknown } | null | undefined;

/** Contexte d'un compte connecté, à partir de son profil déjà lu. */
export function authContextOf(user: { id: string; email?: string | null }, profile: AuthProfile, previewCookie: boolean): AuthContext {
  const role = typeof profile?.role === "string" ? profile.role : null;
  return {
    user: { id: user.id },
    role,
    fullName: profile?.full_name || null,
    email: user.email?.trim() || null,
    isElevated: isElevatedUser(role),
    hasPrivateLessons: Boolean(profile?.has_private_lessons),
    classe: typeof profile?.classe === "string" && profile.classe.trim() ? profile.classe.trim() : null,
    mustChangePassword: Boolean(profile?.must_change_password),
    previewUnlocked: previewCookie || isElevatedUser(role),
  };
}

async function loadAuthContext(): Promise<AuthContext> {
  const previewCookie = await hasPreviewCookie();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return {
      user: null,
      role: null,
      fullName: null,
      email: null,
      isElevated: false,
      hasPrivateLessons: false,
      classe: null,
      mustChangePassword: false,
      previewUnlocked: previewCookie,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, has_private_lessons, classe, must_change_password")
    .eq("id", user.id)
    .single();

  return authContextOf({ id: user.id, email: user.email }, profile, previewCookie);
}

export async function requireUser(nextPath = "/espace"): Promise<AuthContext> {
  const auth = await getAuthContext();
  if (!auth.user) {
    redirect(`/connexion?next=${encodeURIComponent(safeNextPath(nextPath))}`);
  }
  return auth;
}

export async function requireElevated(): Promise<AuthContext> {
  const auth = await requireUser("/admin");
  if (!auth.isElevated) {
    redirect("/espace");
  }
  return auth;
}
