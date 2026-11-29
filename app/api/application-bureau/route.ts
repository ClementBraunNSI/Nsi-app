import { latestDesktopRelease } from '@/lib/desktop-release';

/*
 * Installateurs de l'application de bureau, pour le bandeau de l'accueil. Le serveur interroge GitHub une fois par
 * heure au plus ; le navigateur ne parle qu'au site jusqu'au téléchargement.
 */

export const revalidate = 3600;

export async function GET() {
  const release = await latestDesktopRelease();
  return Response.json({ release }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
