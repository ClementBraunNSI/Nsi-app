import { expectedDesktopRelease, latestDesktopRelease, latestPublishedVersion } from '@/lib/desktop-release';

/*
 * Installateurs de l'application de bureau, pour le bandeau de l'accueil. Le serveur interroge GitHub toutes les dix
 * minutes au plus, et tout de suite après une publication (/api/applications/actualiser) ; le navigateur ne parle qu'au
 * site jusqu'au téléchargement.
 */

export const revalidate = 300;

export async function GET() {
  let release = await latestDesktopRelease();
  if (!release) {
    // API de GitHub indisponible : dernière version publiée d'après le flux des releases (tailles inconnues).
    const version = await latestPublishedVersion('taniere');
    if (version) release = expectedDesktopRelease('taniere', version);
  }
  return Response.json({ release }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=300' } });
}
