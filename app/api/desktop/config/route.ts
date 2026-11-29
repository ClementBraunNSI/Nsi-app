import { DESKTOP_API_VERSION, DESKTOP_HEADERS } from '@/lib/desktop-auth';

/*
 * Application de bureau : adresse du projet Supabase et clé publique (la même que celle du site dans le navigateur).
 * L'application ne contient aucune clé : elle lit celles-ci au démarrage. La clé de service ne sort jamais du serveur.
 */

export const dynamic = 'force-dynamic';

export function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return Response.json({ error: 'unavailable' }, { status: 503, headers: DESKTOP_HEADERS });
  return Response.json({ apiVersion: DESKTOP_API_VERSION, supabaseUrl, supabaseAnonKey }, { headers: DESKTOP_HEADERS });
}
