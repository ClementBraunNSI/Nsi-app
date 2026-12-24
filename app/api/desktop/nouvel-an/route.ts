import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { serializeAchievement } from '@/lib/desktop-catalogue';
import { CHECK_CODE_LIMIT } from '@/lib/exercise-catalog';
import { nyaocBannerVisible, nyaocDayArt, parseDay, parseNiveau } from '@/lib/nyaoc';
import { nyaocCheck, nyaocCode, nyaocView } from '@/lib/nyaoc-server';

/*
 * Application de bureau : onglet du New Year Advent of Code, ouvert pendant la période du bandeau du site
 * (fin novembre à mi-janvier). Mêmes règles que la page /nouvel-an, par lib/nyaoc-server.ts : jours ouverts à
 * l'heure prévue, données personnelles tirées sur le serveur, réponse attendue jamais envoyée.
 *
 * GET ?niveau=premiere|terminale            → jours ouverts, avancement, illustration de chaque jour
 * GET ?niveau=…&jour=N                      → code à mettre dans l'éditeur
 * POST { niveau, jour, code }               → vérification (exemples de l'énoncé, puis données personnelles)
 */

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const params = new URL(request.url).searchParams;
  const niveau = parseNiveau(params.get('niveau'));
  if (!niveau) return desktopError('bad_request');
  if (!nyaocBannerVisible() && !session.auth.isElevated) return Response.json({ edition: null }, { headers: DESKTOP_HEADERS });

  if (params.has('jour')) {
    const jour = parseDay(params.get('jour'));
    if (!jour) return desktopError('bad_request');
    return Response.json(await nyaocCode(session.auth, niveau, jour), { headers: DESKTOP_HEADERS });
  }

  const edition = await nyaocView(session.auth, session.supabase, niveau);
  if (!edition) return Response.json({ edition: null }, { headers: DESKTOP_HEADERS });
  return Response.json(
    {
      edition: {
        ...edition,
        days: edition.days.map((day) => {
          const art = nyaocDayArt(day.day, edition.year);
          return { ...day, art: art.scene ? { src: art.src, alt: art.alt } : null };
        }),
      },
    },
    { headers: DESKTOP_HEADERS },
  );
}

export async function POST(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const body = (await request.json().catch(() => null)) as { niveau?: unknown; jour?: unknown; code?: unknown } | null;
  const niveau = parseNiveau(body?.niveau);
  const jour = parseDay(body?.jour);
  const code = typeof body?.code === 'string' ? body.code : null;
  if (!niveau || !jour || code === null || code.length > CHECK_CODE_LIMIT) return desktopError('bad_request');

  const { guestToken: _ignore, ...result } = await nyaocCheck(session.auth, niveau, jour, code);
  return Response.json({ ...result, newAchievements: result.newAchievements.map(serializeAchievement) }, { headers: DESKTOP_HEADERS });
}
