// Routes de l'application de bureau (app/api/desktop) : enveloppe des tests, jeton, catalogue, compilation.
import { generateKeyPairSync } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { desktopBearer } from '../lib/desktop-auth';
import { desktopExercise, desktopWrittenExercise, localCheckPossible, shapeCatalogue, sheetMembers } from '../lib/desktop-catalogue';
import { checkOutgoing, shapeStudentCard, shapeTeacherThread } from '../lib/desktop-messages';
import { buildTeacherThreads } from '../lib/teacher-inbox';
import { checkNewPassword, passwordUpdateError, updatePasswordWithToken } from '../lib/temporary-password';
import { openSealed, parseClientKey, rawPublicKey, sealContext, sealFor } from '../lib/desktop-seal';
import type { CatalogExercise, WrittenExercise } from '../lib/exercise-catalog';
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

describe('réponses écrites et énoncés dans l\'application', () => {
  const base = { courseTitle: 'TP', chapter: 'Intelligence artificielle', level: 'SNT', fileName: 'tp.md', content: 'Énoncé', pagePath: '/cours/snt/tp', audience: 'public' };
  const editor = [
    { ...base, id: 'e-1', label: '1. Coder', courseId: 'mixte', type: 'python', verificationCode: 'assert True', position: 0 },
    { ...base, id: 'e-2', label: '3. Coder encore', courseId: 'mixte', type: 'python', verificationCode: 'assert True', position: 2 },
  ] as unknown as CatalogExercise[];
  const written = [
    { ...base, id: 'w-1', label: '2. Expliquer', courseId: 'mixte', position: 1 },
    { ...base, id: 'w-2', label: 'Rendre la fiche', courseId: 'tp-ecrit', position: 3 },
  ] as unknown as WrittenExercise[];
  const viewer = { isElevated: false, isAuthenticated: true };

  it('ne les envoie qu\'aux applications qui les demandent, à leur place dans la fiche', () => {
    expect(shapeCatalogue(editor, viewer).map((sheet) => sheet.courseId)).toEqual(['mixte']);
    const sheets = shapeCatalogue(editor, viewer, written);
    expect(sheets.map((sheet) => sheet.courseId)).toEqual(['mixte', 'tp-ecrit']);
    expect(sheets[0].exercises.map((item) => `${item.id}:${item.type}`)).toEqual(['e-1:python', 'w-1:reponse', 'e-2:python']);
    expect(sheets[1].exercises).toEqual([{ id: 'w-2', label: 'Rendre la fiche', type: 'reponse', hasVerification: false, localCheck: false }]);
  });

  it('trouve l\'illustration du chapitre à partir du dossier de la page', () => {
    const [sheet] = shapeCatalogue(editor, viewer);
    expect(sheet.art).toBe('/images/chapitres/1/chap_intelligence-artificielle.png');
  });

  it('découpe l\'énoncé comme le site : pense-bête et indices à part', () => {
    const content = 'Écrire `f`.\n\n<PostIt>\n`def f():`\n</PostIt>\n\n<Indices>\n  <Indice>Premier</Indice>\n  <Indice>Second</Indice>\n</Indices>';
    const exercise = { ...editor[0], content } as CatalogExercise;
    const shaped = desktopExercise(exercise, exercise);
    expect(shaped.statement.enonce).toBe('Écrire `f`.');
    expect(shaped.statement.postIts).toEqual(['`def f():`']);
    expect(shaped.statement.hints).toEqual(['Premier', 'Second']);
    expect(desktopWrittenExercise({ ...written[1], content: 'Coller la fiche.' }).statement.enonce).toBe('Coller la fiche.');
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

describe('boîte de l\'enseignant', () => {
  const teacher = 'tttttttt-0000-4000-8000-000000000000';
  const people = [
    { id: 'a', full_name: 'Alix', email: 'a@exemple.fr', classe: '1G2', has_private_lessons: false },
    { id: 'b', full_name: 'Bao', email: null, classe: null, has_private_lessons: true },
    { id: 'c', full_name: 'Cyan', email: null, classe: 'TG1', has_private_lessons: null },
  ];
  // Du plus récent au plus ancien, comme la requête.
  const messages = [
    { sender_id: teacher, recipient_id: 'c', body: 'Bien vu', created_at: '2026-11-29T10:00:00Z', read_at: null, kind: 'text' },
    { sender_id: 'b', recipient_id: teacher, body: 'capture', created_at: '2026-11-29T09:00:00Z', read_at: null, kind: 'image' },
    { sender_id: 'b', recipient_id: teacher, body: 'def f(): pass', created_at: '2026-11-29T08:00:00Z', read_at: null, kind: 'code' },
    { sender_id: 'c', recipient_id: teacher, body: 'Question', created_at: '2026-11-28T08:00:00Z', read_at: '2026-11-28T09:00:00Z', kind: 'text' },
  ];

  it('compte les messages reçus non lus et met ces conversations en tête', () => {
    const threads = buildTeacherThreads(people, messages, teacher);
    expect(threads.map((thread) => [thread.id, thread.unread])).toEqual([['b', 2], ['c', 0], ['a', 0]]);
    expect(threads[0]).toMatchObject({ lastBody: 'Image : capture', lastAt: '2026-11-29T09:00:00Z', has_private_lessons: true });
    // Un message envoyé par l'enseignant n'est jamais « non lu » pour lui.
    expect(threads[1]).toMatchObject({ lastBody: 'Bien vu', unread: 0, has_private_lessons: false });
    expect(threads[2]).toMatchObject({ lastBody: null, lastAt: null });
  });

  it('envoie à l\'application les champs utiles, sans l\'adresse dans la liste', () => {
    const [first] = buildTeacherThreads(people, messages, teacher);
    expect(shapeTeacherThread(first)).toEqual({
      studentId: 'b', fullName: 'Bao', classe: null, privateLessons: true, lastBody: 'Image : capture', lastAt: '2026-11-29T09:00:00Z', unread: 2,
    });
    expect(shapeStudentCard(people[0])).toEqual({ id: 'a', fullName: 'Alix', classe: '1G2', email: 'a@exemple.fr', privateLessons: false });
  });

  it('range les images de l\'enseignant dans le dossier de l\'élève de la conversation', () => {
    const student = '11111111-2222-4333-8444-555555555555';
    const inStudentFolder = `${student}/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.webp`;
    const inTeacherFolder = `${teacher}/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.webp`;
    expect(checkOutgoing({ kind: 'image', body: '', path: inStudentFolder }, student).ok).toBe(true);
    expect(checkOutgoing({ kind: 'image', body: '', path: inTeacherFolder }, student)).toEqual({ ok: false, error: 'invalid' });
  });
});

describe('mot de passe provisoire', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('suit les règles de la page /mot-de-passe : 8 à 72 caractères, deux saisies identiques', () => {
    expect(checkNewPassword('court', 'court')).toEqual({ error: 'weak_password' });
    expect(checkNewPassword('x'.repeat(73), 'x'.repeat(73))).toEqual({ error: 'weak_password' });
    expect(checkNewPassword('renard-roux', 'renard-brun')).toEqual({ error: 'mismatch' });
    expect(checkNewPassword(12345678, 12345678)).toEqual({ error: 'weak_password' });
    expect(checkNewPassword('renard-roux', 'renard-roux')).toEqual({ password: 'renard-roux' });
  });

  it('reconnaît les refus de Supabase, anciens et nouveaux formats', () => {
    expect(passwordUpdateError({ code: 'weak_password', message: 'Password should contain…' })).toBe('weak_password');
    expect(passwordUpdateError({ message: 'Password is known to be weak and easy to guess' })).toBe('weak_password');
    expect(passwordUpdateError({ code: 'same_password', message: 'x' })).toBe('same_password');
    expect(passwordUpdateError({ message: 'New password should be different from the old password.' })).toBe('same_password');
    expect(passwordUpdateError({ code: 'unexpected_failure', message: 'Database error' })).toBe('save_failed');
    expect(passwordUpdateError(null)).toBe('save_failed');
  });

  it('enregistre le mot de passe avec le jeton de l\'élève, comme updateUser', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://projet.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'cle-publique');
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    expect(await updatePasswordWithToken('aaa.bbb.ccc', 'renard-roux-42')).toBeNull();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe('https://projet.supabase.co/auth/v1/user');
    expect(init.method).toBe('PUT');
    expect(init.headers).toMatchObject({ apikey: 'cle-publique', Authorization: 'Bearer aaa.bbb.ccc' });
    expect(JSON.parse(String(init.body))).toEqual({ password: 'renard-roux-42' });
  });

  it('traduit la réponse de refus de Supabase', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://projet.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'cle-publique');
    const reply = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

    vi.stubGlobal('fetch', reply(422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 8 characters.' }));
    expect(await updatePasswordWithToken('aaa.bbb.ccc', 'x')).toBe('weak_password');
    vi.stubGlobal('fetch', reply(422, { code: 'same_password', message: 'New password should be different from the old password.' }));
    expect(await updatePasswordWithToken('aaa.bbb.ccc', 'x')).toBe('same_password');
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('réseau'); }));
    expect(await updatePasswordWithToken('aaa.bbb.ccc', 'x')).toBe('save_failed');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    expect(await updatePasswordWithToken('aaa.bbb.ccc', 'x')).toBe('save_failed');
  });
});
