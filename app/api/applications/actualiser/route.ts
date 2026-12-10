import { revalidatePath, revalidateTag } from 'next/cache';
import { RELEASES_CACHE_TAG } from '@/lib/desktop-release';

/*
 * Appelé par les workflows de publication (application-bureau, plume, pelage, terrier, goupil) juste après la création d'une
 * release : le site oublie la liste des releases qu'il gardait, et la page Applications comme le bandeau de l'accueil
 * proposent aussitôt la nouvelle version. Sans secret : l'appel ne fait que relire la liste publique de GitHub, une
 * fois toutes les 30 secondes au plus.
 */

export const dynamic = 'force-dynamic';

let derniere = 0;

export async function POST() {
  const maintenant = Date.now();
  if (maintenant - derniere < 30_000) return Response.json({ ok: true, deja: true });
  derniere = maintenant;
  revalidateTag(RELEASES_CACHE_TAG, { expire: 0 });
  revalidatePath('/applications');
  revalidatePath('/api/application-bureau');
  revalidatePath('/');
  return Response.json({ ok: true });
}
