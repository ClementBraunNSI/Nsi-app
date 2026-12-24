import { supabase } from "@/lib/supabase";

export const PANNE = "Connexion au serveur impossible. Vérifier l'accès à internet, puis recommencer.";

/** Messages Supabase les plus courants, reformulés. Chaque navigateur a sa phrase pour une panne de réseau : le nom de l'erreur les réunit. */
export function friendlyError({ message, name, status }: { message: string; name?: string; status?: number }) {
  const text = message.toLowerCase();
  if (text.includes("invalid login") || text.includes("invalid credentials")) return "Identifiant ou mot de passe incorrect.";
  if (text.includes("email not confirmed")) return "Ce compte n'est pas encore activé. L'activation se demande en classe.";
  if (status === 429 || text.includes("rate limit") || text.includes("too many")) return "Trop d'essais d'affilée. Attendre une minute avant de recommencer.";
  if (name === "AuthRetryableFetchError" || text.includes("fetch") || text.includes("network")) return PANNE;
  return "La connexion n'a pas abouti. Recommencer dans un instant.";
}

/** Ouvre la session ; renvoie la phrase à afficher en cas de refus, sinon `null`. */
export async function ouvrirSession(email: string, password: string): Promise<string | null> {
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? friendlyError(error) : null;
  } catch {
    return PANNE;
  }
}

/** Le compte connecté est celui d'un enseignant ou d'un administrateur. */
export async function estEnseignant(): Promise<boolean> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return data?.role === "admin" || data?.role === "enseignant";
}
