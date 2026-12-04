'use server';

import { revalidatePath } from 'next/cache';
import { randomInt } from 'node:crypto';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthContext } from '@/lib/auth';
import { CHECK_CODE_LIMIT, unavailableCheck, type ExerciseCheckResult } from '@/lib/exercise-catalog';
import { everyTestPassed, unexpectedRunReport } from '@/lib/python-check';
import { runPythonCheck } from '@/lib/run-exercise-check';
import {
  dayOpensAt,
  NYAOC_LABELS,
  NYAOC_NIVEAUX,
  parseDay,
  parseNiveau,
  parseNyaocImport,
  personalCheckSource,
  type NyaocEditionView,
  type NyaocNiveau,
} from '@/lib/nyaoc';
import { generateNyaocInput, type NyaocEngine, type NyaocInput } from '@/lib/nyaoc-engine';
import { readGuestRef, signGuestRef, type GuestRef } from '@/lib/nyaoc-guest';

/*
 * New Year Advent of Code. Les jours ouverts (énoncés seulement) sont lisibles sans compte. L'élève connecté
 * écrit ses fonctions dans l'éditeur. « Vérifier » lance, côté serveur, les exemples de l'énoncé puis ses fonctions
 * sur ses données personnelles, tirées avec sa graine à la première vérification : la réponse attendue ne quitte
 * jamais le serveur. Un compte enseignant voit tous les jours et vérifie avec la graine d'exemple 2027, sans rien
 * enregistrer.
 */

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });
const TEACHER_SEED = 2027;

/** Année de l'édition en cours : décembre de l'année, encore visible jusqu'à la mi-janvier. */
function currentYear(now = Date.now()) {
  return new Date(now - 20 * 86_400_000).getUTCFullYear();
}

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;
type EditionRow = {
  id: string;
  year: number;
  opens_hour: number;
  engine: NyaocEngine;
  starter: Record<string, string> | null;
  updated_at: string;
};

async function loadEdition(admin: Admin): Promise<EditionRow | null> {
  const { data } = await admin
    .from('nyaoc_editions')
    .select('id, year, opens_hour, engine, starter, updated_at')
    .eq('year', currentYear())
    .maybeSingle();
  return (data as EditionRow | null) ?? null;
}

function isOpen(edition: { year: number; opens_hour: number }, day: number) {
  return dayOpensAt(edition.year, day, edition.opens_hour).getTime() <= Date.now();
}

/** Énoncés des jours déjà ouverts, sans avancement : pour un visiteur non connecté. */
async function publicNyaoc(admin: Admin, niveau: NyaocNiveau): Promise<NyaocEditionView | null> {
  const { data: edition } = await admin
    .from('nyaoc_editions')
    .select('id, year, title, intro, opens_hour')
    .eq('year', currentYear())
    .maybeSingle();
  if (!edition) return null;
  const { data: days } = await admin
    .from('nyaoc_days')
    .select('day, title, statement')
    .eq('edition_id', edition.id)
    .eq('niveau', niveau)
    .order('day');
  return {
    year: edition.year,
    title: edition.title,
    intro: (edition.intro as Record<string, string> | null)?.[niveau] ?? null,
    opensHour: edition.opens_hour,
    classe: null,
    days: (days ?? [])
      .filter((day) => isOpen(edition, day.day))
      .map((day) => ({ ...day, mine: null, classSolved: 0 })),
  };
}

/** Graine de l'élève, tirée à sa première vérification (la même pour les deux versions). */
async function playerSeed(admin: Admin, editionId: string, userId: string) {
  await admin
    .from('nyaoc_players')
    .upsert({ edition_id: editionId, user_id: userId, seed: randomInt(100000, 1000000) }, { onConflict: 'edition_id,user_id', ignoreDuplicates: true });
  const { data } = await admin.from('nyaoc_players').select('seed').eq('edition_id', editionId).eq('user_id', userId).maybeSingle();
  return typeof data?.seed === 'number' ? data.seed : null;
}

type InputRow = { data: string; expected: string; check_expr: string | null; attempts: number; solved_at: string | null };

/** Données personnelles d'un élève pour un jour : lues en base, ou tirées une fois puis enregistrées. */
async function studentInput(admin: Admin, edition: EditionRow, userId: string, niveau: NyaocNiveau, day: number): Promise<InputRow | null> {
  const match = (query: any) => query.eq('edition_id', edition.id).eq('user_id', userId).eq('niveau', niveau).eq('day', day);
  const select = () => match(admin.from('nyaoc_inputs').select('data, expected, check_expr, attempts, solved_at')).maybeSingle();
  const { data: existing } = await select();
  if (existing?.check_expr) return existing as InputRow;

  const seed = await playerSeed(admin, edition.id, userId);
  if (seed === null) return null;
  const generated = await generateNyaocInput(edition.engine, niveau, day, seed);
  if (!generated) return null;
  const row = { data: generated.data, expected: generated.answer, check_expr: generated.expr };
  if (existing) {
    // Ligne d'une version précédente (sans contrôle) : complétée, l'avancement est gardé.
    await match(admin.from('nyaoc_inputs').update(row));
  } else {
    await admin
      .from('nyaoc_inputs')
      .upsert({ edition_id: edition.id, user_id: userId, niveau, day, ...row }, { onConflict: 'edition_id,user_id,niveau,day', ignoreDuplicates: true });
  }
  const { data: stored } = await select();
  return (stored as InputRow | null) ?? null;
}

async function dayTests(admin: Admin, editionId: string, niveau: NyaocNiveau, day: number) {
  const { data } = await admin.from('nyaoc_days').select('tests').eq('edition_id', editionId).eq('niveau', niveau).eq('day', day).maybeSingle();
  return typeof data?.tests === 'string' ? data.tests : null;
}

/** Jours ouverts d'une version : énoncés pour tous, avancement seulement si l'élève est connecté. */
export async function getMyNyaoc(niveauValue: string): Promise<NyaocEditionView | null> {
  const niveau = parseNiveau(niveauValue);
  if (!niveau) return null;
  const auth = await getAuthContext();
  if (!auth.user) {
    const admin = createAdminClient();
    return admin ? publicNyaoc(admin, niveau) : null;
  }
  const supabase = await createClient();

  if (auth.isElevated) {
    // L'enseignant voit tous les jours, ouverts ou non, pour préparer et vérifier.
    const { data: edition } = await supabase
      .from('nyaoc_editions')
      .select('id, year, title, intro, opens_hour')
      .eq('year', currentYear())
      .maybeSingle();
    if (!edition) return null;
    const { data: days } = await supabase
      .from('nyaoc_days')
      .select('day, title, statement')
      .eq('edition_id', edition.id)
      .eq('niveau', niveau)
      .order('day');
    return {
      year: edition.year,
      title: edition.title,
      intro: (edition.intro as Record<string, string> | null)?.[niveau] ?? null,
      opensHour: edition.opens_hour,
      classe: null,
      days: (days ?? []).map((day) => ({ ...day, mine: null, classSolved: 0 })),
    };
  }

  const { data } = await supabase.rpc('nyaoc_mine', { p_niveau: niveau });
  return (data as NyaocEditionView | null) ?? null;
}

/**
 * Code à mettre dans l'éditeur : `saved`, le code vérifié de ce jour (il passe avant le brouillon du navigateur) ;
 * `starter`, le dernier code vérifié d'un jour précédent, sinon le code de départ de la version.
 */
export async function getNyaocCode(niveauValue: string, dayValue: number): Promise<{ saved: string | null; starter: string }> {
  const niveau = parseNiveau(niveauValue);
  const day = parseDay(dayValue);
  const empty = { saved: null, starter: '' };
  if (!niveau || !day) return empty;
  const auth = await getAuthContext();
  const admin = createAdminClient();
  if (!admin) return empty;
  const edition = await loadEdition(admin);
  if (!edition) return empty;
  const base = edition.starter?.[niveau] ?? '';
  // Visiteur : code de départ seulement, son code reste dans le brouillon de son navigateur.
  if (!auth.user || auth.isElevated) return { saved: null, starter: base };

  const { data } = await admin
    .from('nyaoc_inputs')
    .select('day, code')
    .eq('edition_id', edition.id)
    .eq('user_id', auth.user.id)
    .eq('niveau', niveau)
    .lte('day', day)
    .not('code', 'is', null)
    .order('day', { ascending: false })
    .limit(2);
  const rows = (data ?? []) as { day: number; code: string }[];
  const today = rows.find((row) => row.day === day)?.code ?? null;
  const before = rows.find((row) => row.day < day)?.code ?? null;
  return { saved: today, starter: before ?? base };
}

/* ---------- Visiteur sans compte ---------- */

// Données déjà tirées pour une graine : évite de relancer le générateur à chaque vérification d'un visiteur.
const guestInputs = new Map<string, NyaocInput>();
const GUEST_CACHE_LIMIT = 300;

/**
 * Jeu de données d'un visiteur : celui que désigne la référence gardée par son navigateur, sinon celui d'un élève
 * connecté tiré au hasard parmi ceux qui ont déjà des données pour ce jour (une graine neuve si personne n'en a).
 */
async function guestReference(admin: Admin, edition: EditionRow, niveau: NyaocNiveau, day: number, token: unknown): Promise<GuestRef> {
  const kept = readGuestRef(token);
  if (kept && kept.year === edition.year && kept.niveau === niveau && kept.day === day) return kept;

  const { data: rows } = await admin
    .from('nyaoc_inputs')
    .select('user_id')
    .eq('edition_id', edition.id)
    .eq('niveau', niveau)
    .eq('day', day)
    .not('check_expr', 'is', null)
    .limit(1000);
  const users = [...new Set((rows ?? []).map((row) => row.user_id as string))];
  let seed: number | null = null;
  if (users.length > 0) {
    const { data: player } = await admin
      .from('nyaoc_players')
      .select('seed')
      .eq('edition_id', edition.id)
      .eq('user_id', users[randomInt(users.length)])
      .maybeSingle();
    if (typeof player?.seed === 'number') seed = player.seed;
  }
  return { year: edition.year, niveau, day, seed: seed ?? randomInt(100000, 1000000) };
}

async function guestInput(edition: EditionRow, ref: GuestRef): Promise<NyaocInput | null> {
  const key = `${edition.id}:${edition.updated_at}:${ref.niveau}:${ref.day}:${ref.seed}`;
  const cached = guestInputs.get(key);
  if (cached) return cached;
  const generated = await generateNyaocInput(edition.engine, ref.niveau, ref.day, ref.seed);
  if (!generated) return null;
  if (guestInputs.size >= GUEST_CACHE_LIMIT) guestInputs.delete(guestInputs.keys().next().value as string);
  guestInputs.set(key, generated);
  return generated;
}

/** Résultat d'une vérification ; `guestToken` : référence du jeu de données, à garder dans le navigateur du visiteur. */
export type NyaocCheckResult = ExerciseCheckResult & { guestToken?: string };

/**
 * « Vérifier » : exemples de l'énoncé, puis fonctions sur des données personnelles. Élève connecté : ses données,
 * tirées avec sa graine et enregistrées. Visiteur : les données d'un élève connecté tirées au hasard, rien en base.
 */
export async function checkNyaoc(niveauValue: string, dayValue: number, code: string, guestToken?: string | null): Promise<NyaocCheckResult> {
  const niveau = parseNiveau(niveauValue);
  const day = parseDay(dayValue);
  const source = String(code ?? '');
  if (!niveau || !day || source.length > CHECK_CODE_LIMIT) return unavailableCheck();
  const auth = await getAuthContext();
  const admin = createAdminClient();
  if (!admin) return unavailableCheck();
  const edition = await loadEdition(admin);
  if (!edition) return unavailableCheck();
  if (!auth.isElevated && !isOpen(edition, day)) {
    return { report: unexpectedRunReport("Ce jour n'est pas encore ouvert."), newBadge: false, newAchievements: [], recorded: false };
  }

  const tests = await dayTests(admin, edition.id, niveau, day);
  if (tests === null) return unavailableCheck();

  if (!auth.user) {
    const ref = await guestReference(admin, edition, niveau, day, guestToken);
    const input = await guestInput(edition, ref);
    const token = signGuestRef(ref);
    if (!input || !token) return unavailableCheck();
    const guestVerification = [tests, personalCheckSource(input.data, input.answer, input.expr)].join('\n');
    const report = await runPythonCheck(source, guestVerification);
    // « Enregistré » côté navigateur seulement : la réussite s'affiche, rien n'est écrit en base.
    return { report, newBadge: false, newAchievements: [], recorded: true, guestToken: token };
  }

  let personal: { data: string; expected: string; expr: string } | null = null;
  let row: InputRow | null = null;
  if (auth.isElevated) {
    const preview = await generateNyaocInput(edition.engine, niveau, day, TEACHER_SEED);
    if (preview) personal = { data: preview.data, expected: preview.answer, expr: preview.expr };
  } else {
    row = await studentInput(admin, edition, auth.user.id, niveau, day);
    if (row?.check_expr) personal = { data: row.data, expected: row.expected, expr: row.check_expr };
  }
  if (!personal) return unavailableCheck();

  const verification = `${tests}\n${personalCheckSource(personal.data, personal.expected, personal.expr)}`;
  const report = await runPythonCheck(source, verification);
  if (auth.isElevated || !row) return { report, newBadge: false, newAchievements: [], recorded: false };

  const passed = everyTestPassed(report);
  const now = new Date().toISOString();
  const update: Record<string, unknown> = { code: source, attempts: row.attempts + 1 };
  if (passed && !row.solved_at) update.solved_at = now;
  if (!passed) update.last_wrong_at = now;
  await admin
    .from('nyaoc_inputs')
    .update(update)
    .eq('edition_id', edition.id)
    .eq('user_id', auth.user.id)
    .eq('niveau', niveau)
    .eq('day', day);
  if (passed && !row.solved_at) revalidatePath('/nouvel-an');
  return { report, newBadge: false, newAchievements: [], recorded: true };
}

/* ---------- Enseignant ---------- */

const NOT_ALLOWED = 'Réservé aux comptes enseignant et admin.';

/** Import (ou remplacement) d'une édition à partir du fichier préparé hors du dépôt. */
export async function importNyaocEdition(json: string): Promise<Result<{ year: number; days: number }> | { ok: false; error: string; errors: string[] }> {
  const auth = await getAuthContext();
  if (!auth.isElevated) return fail(NOT_ALLOWED);
  let raw: unknown;
  try {
    raw = JSON.parse(String(json ?? ''));
  } catch {
    return { ok: false, error: "Le fichier n'est pas du JSON valide.", errors: [] };
  }
  const parsed = parseNyaocImport(raw);
  if (!parsed.ok) return { ok: false, error: 'Fichier refusé.', errors: parsed.errors };
  const { edition } = parsed;

  const supabase = await createClient();
  // Les jours arrivent par vagues : chaque import remplace tous les jours, mais garde l'avancement (nyaoc_inputs).
  // Un jour déjà commencé par un élève doit rester dans le fichier, sinon il disparaîtrait de son écran.
  const { data: previous } = await supabase.from('nyaoc_editions').select('id').eq('year', edition.year).maybeSingle();
  if (previous) {
    const { data: started } = await supabase.from('nyaoc_inputs').select('niveau, day').eq('edition_id', previous.id);
    const kept = new Set(edition.days.map((day) => `${day.niveau}-${day.day}`));
    const missing = [...new Set((started ?? []).map((row) => `${row.niveau}-${row.day}`))]
      .filter((key) => !kept.has(key))
      .sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
    if (missing.length) {
      return {
        ok: false,
        error: 'Fichier refusé : des élèves ont déjà commencé des jours absents du fichier.',
        errors: missing.map((key) => {
          const [niveau, day] = key.split('-');
          return `Jour ${day} (${niveau}) : à garder dans le fichier pour ne pas retirer leur avancement de leur écran.`;
        }),
      };
    }
  }

  const { data: saved, error } = await supabase
    .from('nyaoc_editions')
    .upsert(
      {
        year: edition.year,
        title: edition.title,
        intro: edition.intro,
        starter: edition.starter,
        engine: edition.engine,
        created_by: auth.user?.id ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'year' },
    )
    .select('id')
    .single();
  if (error || !saved) return fail("Enregistrement de l'édition impossible.");

  const { error: deleteError } = await supabase.from('nyaoc_days').delete().eq('edition_id', saved.id);
  if (deleteError) return fail('Remplacement des jours impossible.');
  const { error: insertError } = await supabase
    .from('nyaoc_days')
    .insert(edition.days.map((day) => ({ edition_id: saved.id, ...day })));
  if (insertError) return fail('Enregistrement des jours impossible.');
  revalidatePath('/admin/nouvel-an');
  return { ok: true, year: edition.year, days: edition.days.length };
}

export type NyaocEditorDay = { day: number; niveau: NyaocNiveau; title: string; statement: string };

/** Énoncés de l'édition en cours, pour les modifier depuis l'admin. */
export async function getNyaocEditorDays(): Promise<NyaocEditorDay[]> {
  const auth = await getAuthContext();
  if (!auth.isElevated) return [];
  const supabase = await createClient();
  const { data: edition } = await supabase.from('nyaoc_editions').select('id').eq('year', currentYear()).maybeSingle();
  if (!edition) return [];
  const { data } = await supabase.from('nyaoc_days').select('day, niveau, title, statement').eq('edition_id', edition.id).order('day');
  return (data ?? []).flatMap((row) => {
    const niveau = parseNiveau(row.niveau);
    return niveau ? [{ day: row.day as number, niveau, title: row.title as string, statement: row.statement as string }] : [];
  });
}

/**
 * Ajout ou modification d'un jour depuis l'admin : titre et énoncés markdown. Une version laissée vide n'est pas touchée ;
 * les tests déjà enregistrés pour ce jour sont gardés. Prévient si le générateur ne connaît pas encore ce jour.
 */
export async function saveNyaocDay(input: { day: number; title: string; premiere: string; terminale: string }): Promise<Result<{ saved: NyaocNiveau[]; warnings: string[] }>> {
  const auth = await getAuthContext();
  if (!auth.isElevated) return fail(NOT_ALLOWED);
  const day = parseDay(input?.day);
  const title = String(input?.title ?? '').trim();
  if (!day) return fail('Numéro de jour invalide (1 à 31).');
  if (!title || title.length > 200) return fail('Titre absent ou trop long (200 caractères au plus).');
  const statements: Record<NyaocNiveau, string> = { premiere: String(input?.premiere ?? ''), terminale: String(input?.terminale ?? '') };
  const niveaux = NYAOC_NIVEAUX.filter((niveau) => statements[niveau].trim());
  if (niveaux.length === 0) return fail('Écris au moins un des deux énoncés.');
  if (niveaux.some((niveau) => statements[niveau].length > 60000)) return fail('Énoncé trop long (60 000 caractères au plus).');

  const supabase = await createClient();
  const { data: edition } = await supabase.from('nyaoc_editions').select('id, engine').eq('year', currentYear()).maybeSingle();
  if (!edition) return fail("Aucune édition cette année : importe d'abord un fichier.");
  const { error } = await supabase
    .from('nyaoc_days')
    .upsert(
      niveaux.map((niveau) => ({ edition_id: edition.id, day, niveau, title, statement: statements[niveau] })),
      { onConflict: 'edition_id,day,niveau' },
    );
  if (error) return fail("Enregistrement de l'énoncé impossible.");
  await supabase.from('nyaoc_editions').update({ updated_at: new Date().toISOString() }).eq('id', edition.id);

  const warnings: string[] = [];
  for (const niveau of niveaux) {
    const preview = await generateNyaocInput(edition.engine as NyaocEngine, niveau, day, TEACHER_SEED);
    if (!preview) {
      warnings.push(
        `${NYAOC_LABELS[niveau]} : le générateur ne connaît pas encore le jour ${day}. L'énoncé s'affiche, mais « Vérifier » restera indisponible tant que le moteur (JSON) n'a pas ce jour.`,
      );
    }
  }
  revalidatePath('/admin/nouvel-an');
  revalidatePath('/nouvel-an');
  return { ok: true, saved: niveaux, warnings };
}

/** Édition en cours au format du fichier d'import (edition_site.json), avec les jours ajoutés depuis l'admin. */
export async function exportNyaocEdition(): Promise<Result<{ year: number; json: string }>> {
  const auth = await getAuthContext();
  if (!auth.isElevated) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { data: edition } = await supabase
    .from('nyaoc_editions')
    .select('id, year, title, intro, starter, engine')
    .eq('year', currentYear())
    .maybeSingle();
  if (!edition) return fail('Aucune édition cette année.');
  const { data: days } = await supabase
    .from('nyaoc_days')
    .select('day, niveau, title, statement, tests')
    .eq('edition_id', edition.id)
    .order('niveau')
    .order('day');
  const file = { year: edition.year, title: edition.title, intro: edition.intro, starter: edition.starter, engine: edition.engine, days: days ?? [] };
  return { ok: true, year: edition.year, json: `${JSON.stringify(file, null, 2)}\n` };
}

export type NyaocProgress = {
  edition: { year: number; title: string; days: { premiere: number; terminale: number }; updatedAt: string } | null;
  students: {
    id: string;
    name: string;
    classe: string | null;
    solved: Record<NyaocNiveau, number[]>;
  }[];
};

/** Avancement des élèves : jours résolus par version. */
export async function getNyaocProgress(): Promise<NyaocProgress> {
  const auth = await getAuthContext();
  if (!auth.isElevated) return { edition: null, students: [] };
  const supabase = await createClient();
  const { data: edition } = await supabase
    .from('nyaoc_editions')
    .select('id, year, title, updated_at')
    .eq('year', currentYear())
    .maybeSingle();
  if (!edition) return { edition: null, students: [] };

  const [{ data: days }, { data: inputs }] = await Promise.all([
    supabase.from('nyaoc_days').select('niveau').eq('edition_id', edition.id),
    supabase.from('nyaoc_inputs').select('user_id, niveau, day, solved_at').eq('edition_id', edition.id),
  ]);
  const userIds = [...new Set((inputs ?? []).map((row) => row.user_id as string))];
  const { data: profiles } = userIds.length
    ? await supabase.from('profiles').select('id, full_name, classe').in('id', userIds)
    : { data: [] as { id: string; full_name: string | null; classe: string | null }[] };

  const students = (profiles ?? []).map((profile) => {
    const mine = (inputs ?? []).filter((row) => row.user_id === profile.id && row.solved_at);
    const solved = { premiere: [] as number[], terminale: [] as number[] };
    for (const row of mine) {
      const niveau = parseNiveau(row.niveau);
      if (niveau) solved[niveau].push(row.day as number);
    }
    solved.premiere.sort((a, b) => a - b);
    solved.terminale.sort((a, b) => a - b);
    return { id: profile.id, name: profile.full_name || 'Élève', classe: profile.classe, solved };
  });
  students.sort((a, b) => (a.classe ?? '').localeCompare(b.classe ?? '') || a.name.localeCompare(b.name));

  const count = (niveau: NyaocNiveau) => (days ?? []).filter((row) => row.niveau === niveau).length;
  return {
    edition: { year: edition.year, title: edition.title, days: { premiere: count('premiere'), terminale: count('terminale') }, updatedAt: edition.updated_at },
    students,
  };
}
