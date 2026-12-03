import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { parseDay, parseNiveau, type NyaocNiveau } from "./nyaoc";

/*
 * New Year Advent of Code sans compte : le visiteur reçoit le jeu de données d'un élève connecté, tiré au hasard.
 * Rien n'est enregistré en base pour lui ; son navigateur garde seulement une référence signée (année, version,
 * jour, graine) pour retrouver le même jeu de données à chaque vérification. Ni la réponse attendue ni les données
 * ne quittent le serveur. Côté serveur uniquement.
 */

export type GuestRef = { year: number; niveau: NyaocNiveau; day: number; seed: number };

/** Clé de signature dérivée de la clé de service : aucune variable d'environnement de plus. */
function signingKey() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return secret ? createHash("sha256").update(`nyaoc-guest:${secret}`).digest() : null;
}

function signature(payload: string, key: Buffer) {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function signGuestRef(ref: GuestRef, key = signingKey()): string | null {
  if (!key) return null;
  const payload = Buffer.from(JSON.stringify([ref.year, ref.niveau, ref.day, ref.seed])).toString("base64url");
  return `${payload}.${signature(payload, key)}`;
}

/** Référence lue dans le navigateur ; null si elle est absente, modifiée ou mal formée. */
export function readGuestRef(token: unknown, key = signingKey()): GuestRef | null {
  if (!key || typeof token !== "string" || token.length > 300) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(signature(payload, key));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const [year, niveauValue, dayValue, seed] = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const niveau = parseNiveau(niveauValue);
    const day = parseDay(dayValue);
    if (!niveau || !day || !Number.isInteger(year) || !Number.isInteger(seed)) return null;
    return { year, niveau, day, seed };
  } catch {
    return null;
  }
}
