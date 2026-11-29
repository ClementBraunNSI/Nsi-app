import { createCipheriv, createDecipheriv, createPrivateKey, createPublicKey, diffieHellman, generateKeyPairSync, hkdfSync, randomBytes, type KeyObject } from 'node:crypto';

/*
 * Enveloppe des jeux de tests envoyés à l'application de bureau.
 *
 * À chaque demande, l'application crée une paire de clés X25519 qu'elle garde en mémoire et envoie la clé publique.
 * Le serveur crée aussi une paire éphémère ; le secret partagé (ECDH) passe par HKDF-SHA256 pour donner une clé
 * AES-256-GCM, liée à l'exercice et à l'élève. Seule l'instance de l'application qui a fait la demande peut ouvrir
 * l'enveloppe : un proxy qui intercepterait HTTPS sur l'ordinateur de l'élève ne lit que du chiffré.
 *
 * Même schéma côté Rust : desktop-rust/crates/nsi-core/src/seal.rs.
 */

const SPKI_X25519 = Buffer.from('302a300506032b656e032100', 'hex');
const PKCS8_X25519 = Buffer.from('302e020100300506032b656e04220420', 'hex');
export const SEAL_INFO = 'taniere-desktop-tests-v1';

export type SealedEnvelope = {
  /** Clé publique X25519 éphémère du serveur (32 octets, base64). */
  serverKey: string;
  /** Sel HKDF (32 octets, base64). */
  salt: string;
  /** Nonce AES-GCM (12 octets, base64). */
  nonce: string;
  /** Texte chiffré suivi de l'étiquette GCM (16 octets), base64. */
  sealed: string;
};

export function publicKeyFromRaw(raw: Buffer): KeyObject {
  if (raw.length !== 32) throw new Error('clé X25519 invalide');
  return createPublicKey({ key: Buffer.concat([SPKI_X25519, raw]), format: 'der', type: 'spki' });
}

export function rawPublicKey(key: KeyObject): Buffer {
  const der = key.export({ format: 'der', type: 'spki' });
  return Buffer.from(der.subarray(der.length - 32));
}

/** Pour les tests : une clé privée X25519 à partir de ses 32 octets. */
export function privateKeyFromRaw(raw: Buffer): KeyObject {
  return createPrivateKey({ key: Buffer.concat([PKCS8_X25519, raw]), format: 'der', type: 'pkcs8' });
}

function deriveKey(shared: Buffer, salt: Buffer, context: string): Buffer {
  return Buffer.from(hkdfSync('sha256', shared, salt, `${SEAL_INFO}|${context}`, 32));
}

/** Décode une clé publique envoyée par l'application ; null si elle n'est pas une clé X25519 de 32 octets. */
export function parseClientKey(value: unknown): KeyObject | null {
  if (typeof value !== 'string' || value.length > 64) return null;
  try {
    const raw = Buffer.from(value, 'base64');
    if (raw.length !== 32 || raw.equals(Buffer.alloc(32))) return null;
    return publicKeyFromRaw(raw);
  } catch {
    return null;
  }
}

/** `context` (exercice et élève) entre dans la dérivation de la clé et dans les données authentifiées. */
export function sealFor(clientKey: KeyObject, context: string, plaintext: Buffer): SealedEnvelope {
  const { publicKey, privateKey } = generateKeyPairSync('x25519');
  const shared = diffieHellman({ privateKey, publicKey: clientKey });
  const salt = randomBytes(32);
  const nonce = randomBytes(12);
  const key = deriveKey(shared, salt, context);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(Buffer.from(context, 'utf8'));
  const body = Buffer.concat([cipher.update(plaintext), cipher.final(), cipher.getAuthTag()]);
  shared.fill(0);
  key.fill(0);
  return {
    serverKey: rawPublicKey(publicKey).toString('base64'),
    salt: salt.toString('base64'),
    nonce: nonce.toString('base64'),
    sealed: body.toString('base64'),
  };
}

/** Ouverture côté application (ici pour les tests ; l'application le fait en Rust). */
export function openSealed(clientPrivate: KeyObject, context: string, envelope: SealedEnvelope): Buffer {
  const shared = diffieHellman({ privateKey: clientPrivate, publicKey: publicKeyFromRaw(Buffer.from(envelope.serverKey, 'base64')) });
  const key = deriveKey(shared, Buffer.from(envelope.salt, 'base64'), context);
  const body = Buffer.from(envelope.sealed, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.nonce, 'base64'));
  decipher.setAAD(Buffer.from(context, 'utf8'));
  decipher.setAuthTag(body.subarray(body.length - 16));
  return Buffer.concat([decipher.update(body.subarray(0, body.length - 16)), decipher.final()]);
}

export function sealContext(exerciseId: string, userId: string) {
  return `${exerciseId}|${userId}`;
}
