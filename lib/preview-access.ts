// Côté serveur uniquement : importé par lib/auth.ts et app/actions/preview.ts, jamais par un composant client.
import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

/*
 * Code d'aperçu du parcours caché « IA et informatique » (content/iai, `audience: apercu`).
 *
 * Le code n'est écrit nulle part en clair : seule son empreinte scrypt (sel + hachage) est ici, et ce module
 * ne part jamais dans le navigateur. La vérification se fait dans une action serveur ; en cas de succès, le
 * navigateur reçoit un cookie HttpOnly signé (HMAC, clé dérivée de la clé de service, comme lib/nyaoc-guest.ts)
 * qui expire au bout de PREVIEW_DAYS jours. Les comptes admin et enseignant n'en ont pas besoin.
 */

export const PREVIEW_COOKIE = "taniere_apercu";
export const PREVIEW_DAYS = 60;

const CODE_SALT = Buffer.from("801cd183aeb4c7a52cde4eccccb4175e", "hex");
const CODE_HASH = Buffer.from("88d6a59d6a5a1df9f3cd77632705b36e5d2b640b724432b16a9af464bce0b35e", "hex");

/** Comparaison en temps constant ; le code est normalisé (espaces, casse) avant le hachage. */
export function isPreviewCode(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const code = value.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
  if (!code || code.length > 64) return false;
  const hash = scryptSync(code, CODE_SALT, 32, { N: 2 ** 14, r: 8, p: 1 });
  return timingSafeEqual(hash, CODE_HASH);
}

function signingKey(secret = process.env.SUPABASE_SERVICE_ROLE_KEY) {
  return secret ? createHash("sha256").update(`apercu-iai:${secret}`).digest() : null;
}

function signature(payload: string, key: Buffer) {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

/** Jeton du cookie : date d'expiration (ms) signée. Null sans clé de service. */
export function signPreviewToken(now = Date.now(), key = signingKey()): string | null {
  if (!key) return null;
  const payload = String(now + PREVIEW_DAYS * 24 * 60 * 60 * 1000);
  return `${payload}.${signature(payload, key)}`;
}

export function isValidPreviewToken(token: unknown, now = Date.now(), key = signingKey()): boolean {
  if (!key || typeof token !== "string" || token.length > 200) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig || !/^\d{1,15}$/.test(payload)) return false;
  const expected = Buffer.from(signature(payload, key));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  return Number(payload) > now;
}
