import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { localCheckPossible, viewerOf } from '@/lib/desktop-catalogue';
import { parseClientKey, sealContext, sealFor } from '@/lib/desktop-seal';
import { buildExerciseCatalog } from '@/lib/exercise-catalog';
import { canAccessCourse } from '@/lib/course-access';
import { canOpenExerciseIde } from '@/lib/exercise-type';
import { compilePythonTests } from '@/lib/run-exercise-check';

/*
 * Application de bureau : le jeu de tests d'un exercice, pour un premier résultat calculé sur l'ordinateur de l'élève.
 *
 * - jamais le texte des tests : du bytecode Python 3.12 compilé ici, avec les réponses ENTREES ;
 * - chiffré pour la seule instance de l'application qui l'a demandé (voir lib/desktop-seal.ts) ;
 * - seulement pour un exercice de fiche que l'élève peut ouvrir, en Python sans module externe.
 *
 * Ce résultat local n'enregistre rien : la validation passe toujours par /api/desktop/verifier, qui relance les tests ici.
 */

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth } = session;
  if (!canOpenExerciseIde(auth.role)) return desktopError('forbidden');

  const body = await request.json().catch(() => null) as { exerciseId?: unknown; clientKey?: unknown } | null;
  const id = typeof body?.exerciseId === 'string' ? body.exerciseId.trim() : '';
  const clientKey = parseClientKey(body?.clientKey);
  if (!id || id.length > 200 || !clientKey) return desktopError('bad_request');

  const exercise = buildExerciseCatalog().exercises.find((item) => item.id === id);
  if (!exercise || !canAccessCourse(exercise, viewerOf(auth)) || !localCheckPossible(exercise)) return desktopError('not_found');

  const compiled = await compilePythonTests(exercise.verificationCode!.trim());
  if (!compiled) return desktopError('unavailable');

  const plaintext = Buffer.from(JSON.stringify({ exerciseId: id, ...compiled, issuedAt: Date.now() }), 'utf8');
  return Response.json(sealFor(clientKey, sealContext(id, auth.user.id), plaintext), { headers: DESKTOP_HEADERS });
}
