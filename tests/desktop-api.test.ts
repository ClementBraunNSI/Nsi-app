// Routes de l'application de bureau (app/api/desktop) : enveloppe des tests, jeton, catalogue, compilation.
import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { desktopBearer } from '../lib/desktop-auth';
import { localCheckPossible, shapeCatalogue, sheetMembers } from '../lib/desktop-catalogue';
import { checkOutgoing } from '../lib/desktop-messages';
import { openSealed, parseClientKey, rawPublicKey, sealContext, sealFor } from '../lib/desktop-seal';
import type { CatalogExercise } from '../lib/exercise-catalog';
import { compilePythonTests } from '../lib/run-exercise-check';

function clientPair() {
  const { publicKey, privateKey } = generateKeyPairSync('x25519');
  return { privateKey, publicB64: rawPublicKey(publicKey).toString('base64') };
}

describe('enveloppe des tests', () => {
  const context = sealContext('listes-1', '00000000-0000-0000-0000-000000000001');

  it('ne s\'ouvre qu\'avec la clé de l\'application qui l\'a demandée', () => {
    const client = clientPair();
    const envelope = sealFor(parseClientKey(client.publicB64)!, context, Buffer.from('{"code":"abc"}'));
    expect(Buffer.from(envelope.sealed, 'base64').toString('utf8')).not.toContain('abc');
    expect(openSealed(client.privateKey, context, envelope).toString('utf8')).toBe('{"code":"abc"}');

    const other = clientPair();
    expect(() => openSealed(other.privateKey, context, envelope)).toThrow();
  });

  it('refuse un autre exercice ou un autre élève, et toute modification', () => {
    const client = clientPair();
    const envelope = sealFor(parseClientKey(client.publicB64)!, context, Buffer.from('secret'));
    expect(() => openSealed(client.privateKey, sealContext('listes-2', '00000000-0000-0000-0000-000000000001'), envelope)).toThrow();
    const body = Buffer.from(envelope.sealed, 'base64');
    body[0] ^= 1;
    expect(() => openSealed(client.privateKey, context, { ...envelope, sealed: body.toString('base64') })).toThrow();
  });

  it('change de clé et de nonce à chaque envoi', () => {
    const client = clientPair();
    const key = parseClientKey(client.publicB64)!;
    const a = sealFor(key, context, Buffer.from('x'));
    const b = sealFor(key, context, Buffer.from('x'));
    expect(a.serverKey).not.toBe(b.serverKey);
    expect(a.nonce).not.toBe(b.nonce);
    expect(a.sealed).not.toBe(b.sealed);
  });

  it('rejette une clé client mal formée', () => {
    expect(parseClientKey('abc')).toBeNull();
    expect(parseClientKey(Buffer.alloc(32).toString('base64'))).toBeNull();
    expect(parseClientKey(Buffer.alloc(31, 7).toString('base64'))).toBeNull();
    expect(parseClientKey(42)).toBeNull();
  });
});

describe('jeton de l\'application', () => {
  it('lit seulement un jeton de session Supabase dans Authorization', () => {
    expect(desktopBearer('Bearer aaa.bbb.ccc')).toBe('aaa.bbb.ccc');
    expect(desktopBearer('bearer  aaa.bbb.ccc ')).toBe('aaa.bbb.ccc');
    expect(desktopBearer('Bearer tdc_123')).toBeNull();
    expect(desktopBearer('Basic aaa.bbb.ccc')).toBeNull();
    expect(desktopBearer(null)).toBeNull();
  });
});

describe('catalogue', () => {
  const base = { courseTitle: 'Listes', chapter: 'Listes', level: '1', fileName: 'listes.mdx', content: 'Énoncé', pagePath: '/cours/1/listes' };
  const exercises = [
    { ...base, id: 'l-1', label: '1. Somme', courseId: 'listes', type: 'python', verificationCode: 'assert somme([1]) == 1', correctionCode: 'def somme(l): return sum(l)' },
    { ...base, id: 'l-2', label: '2. Carte', courseId: 'listes', type: 'python', verificationCode: 'assert True', pythonPackages: ['folium'] },
    { ...base, id: 's-1', label: 'Requête', courseId: 'sql', type: 'sql', verificationCode: 'SELECT 1' },
    { ...base, id: 'p-1', label: 'Privé', courseId: 'prive', type: 'python', verificationCode: 'assert True', audience: { classes: ['TG2'] } },
  ] as unknown as CatalogExercise[];

  it('ne transmet ni les tests ni la correction, et garde l\'ordre des fiches', () => {
    const sheets = shapeCatalogue(exercises, { isElevated: true, isAuthenticated: true });
    expect(sheets.map((sheet) => sheet.courseId)).toEqual(['listes', 'sql', 'prive']);
    const text = JSON.stringify(sheets);
    expect(text).not.toContain('assert');
    expect(text).not.toContain('sum(l)');
    expect(text).not.toContain('SELECT');
  });

  it('propose la vérification locale seulement en Python sans module externe', () => {
    expect(exercises.map(localCheckPossible)).toEqual([true, false, false, true]);
  });

  it('transmet le verrou « Pas à pas » de la fiche, dans l\'ordre de la fiche', () => {
    const gated = [
      { ...base, id: 'g-1', label: '0.1 [Pas à pas] - Créer', courseId: 'piles', type: 'python', verificationCode: 'assert True', unlockAfter: 'Pas à pas' },
      { ...base, id: 'g-2', label: '0.2 [Pas à pas] - Empiler', courseId: 'piles', type: 'python', verificationCode: 'assert True', unlockAfter: 'Pas à pas' },
      { ...base, id: 'g-3', label: '1.1 [Introduction] - Suivre', courseId: 'piles', type: 'python', verificationCode: 'assert True', unlockAfter: 'Pas à pas' },
    ] as unknown as CatalogExercise[];
    const [sheet] = shapeCatalogue(gated.map((item) => ({ ...item, audience: 'public' })), { isElevated: false, isAuthenticated: true });
    expect(sheet.gate).toEqual({ level: 'Pas à pas', ids: ['g-1', 'g-2'] });
    expect(shapeCatalogue(exercises, { isElevated: true, isAuthenticated: true }).every((item) => item.gate === null)).toBe(true);
  });

  it('renvoie une fiche entière, sans les exercices réservés à une autre classe', () => {
    const student = { isElevated: false, isAuthenticated: true, classe: '1G1' };
    const visible = exercises.map((item) => ({ ...item, audience: item.courseId === 'prive' ? { class: 'TG2' } : 'public' }));
    expect(sheetMembers(visible, 'listes', student).map((item) => item.id)).toEqual(['l-1', 'l-2']);
    expect(sheetMembers(visible, 'prive', student)).toEqual([]);
    expect(sheetMembers(visible, 'prive', { ...student, classe: 'TG2' }).map((item) => item.id)).toEqual(['p-1']);
  });
});

describe('compilation des tests pour l\'application', () => {
  it('rend du bytecode Python 3.12 sans les commentaires, et les réponses ENTREES', async () => {
    const compiled = await compilePythonTests('# piège à repérer : liste vide\nENTREES = ["4"]\nassert carre(2) == 4, "carre(2)"');
    expect(compiled?.version).toEqual([3, 12]);
    expect(compiled?.planned).toEqual(['4']);
    expect(compiled?.broken).toBeNull();
    const bytes = Buffer.from(compiled!.code!, 'base64').toString('latin1');
    expect(bytes).not.toContain('piège');
    expect(bytes).not.toContain('liste vide');
  }, 30_000);

  it('signale un jeu de tests illisible sans le faire planter', async () => {
    const compiled = await compilePythonTests('assert (');
    expect(compiled?.code).toBeNull();
    expect(compiled?.broken).toContain('Erreur de syntaxe');
  }, 30_000);
});

describe('messagerie de l\'application', () => {
  const student = '11111111-2222-4333-8444-555555555555';
  const image = `${student}/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.png`;

  it('applique les règles du site au texte, au code et aux images', () => {
    expect(checkOutgoing({ kind: 'text', body: '  Bonjour  ' }, student)).toEqual({ ok: true, row: { kind: 'text', body: 'Bonjour', attachment_path: null } });
    expect(checkOutgoing({ kind: 'text', body: 'a' }, student)).toEqual({ ok: false, error: 'empty' });
    expect(checkOutgoing({ kind: 'text', body: 'x'.repeat(2001) }, student)).toEqual({ ok: false, error: 'too_long' });
    expect(checkOutgoing({ kind: 'code', body: 'print(1)\r\n\r\n' }, student)).toEqual({ ok: true, row: { kind: 'code', body: 'print(1)', attachment_path: null } });
    expect(checkOutgoing({ kind: 'image', body: 'Erreur', path: image }, student)).toEqual({ ok: true, row: { kind: 'image', body: 'Erreur', attachment_path: image } });
  });

  it('refuse une image rangée dans le dossier d\'un autre élève, et tout type inconnu', () => {
    const other = `99999999-2222-4333-8444-555555555555/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.png`;
    expect(checkOutgoing({ kind: 'image', body: '', path: other }, student)).toEqual({ ok: false, error: 'invalid' });
    expect(checkOutgoing({ kind: 'html', body: '<b>x</b>' }, student)).toEqual({ ok: false, error: 'invalid' });
    expect(checkOutgoing(null, student)).toEqual({ ok: false, error: 'invalid' });
  });
});
