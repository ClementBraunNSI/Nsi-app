import { revalidatePath } from 'next/cache';
import { randomInt } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/utils/supabase/admin';
import type { AuthContext } from '@/lib/auth';
import { CHECK_CODE_LIMIT, unavailableCheck, type ExerciseCheckResult } from '@/lib/exercise-catalog';
import { everyTestPassed, unexpectedRunReport } from '@/lib/python-check';
import { runPythonCheck } from '@/lib/run-exercise-check';
import {
  currentYear,
  dayOpensAt,
  NYAOC_DAYS,
  NYAOC_NIVEAUX,
  nyaocArchive,
  nyaocArchiveAllowed,
  parseDay,
  parseNiveau,
  personalCheckSource,
  type NyaocEditionView,
  type NyaocNiveau,
} from '@/lib/nyaoc';
import { generateNyaocInput, type NyaocEngine, type NyaocInput } from '@/lib/nyaoc-engine';
import { readGuestRef, signGuestRef, type GuestRef } from '@/lib/nyaoc-guest';

/*
 * New Year Advent of Code, côté élève : lecture des jours, code de départ, vérification. Fonctions serveur qui
 * reçoivent le compte (et, pour la lecture, son client Supabase) : les actions du site les appellent avec la session
 * du navigateur, l'application de bureau avec son jeton (/api/desktop/nouvel-an). Les jours ouverts (énoncés seulement)
 * sont lisibles sans compte. « Vérifier » lance ici les exemples de l'énoncé puis les fonctions de l'élève sur ses
 * données personnelles, tirées avec sa graine à la première vérification : la réponse attendue ne quitte jamais le
 * serveur. Un compte enseignant voit tous les jours et vérifie avec la graine d'exemple 2027, sans rien enregistrer.
 */

export const TEACHER_SEED = 2027;

export type Admin = NonNullable<ReturnType<typeof createAdminClient>>;
type EditionRow = {
  id: string;
  year: number;
  opens_hour: number;
  engine: NyaocEngine;
  starter: Record<string, string> | null;
  updated_at: string;
};

export async function loadEdition(admin: Admin, year = currentYear()): Promise<EditionRow | null> {
  const { data } = await admin
    .from('nyaoc_editions')
    .select('id, year, opens_hour, engine, starter, updated_at')
    .eq('year', year)
    .maybeSingle();
  return (data as EditionRow | null) ?? null;
}

/**
 * Année de l'édition demandée : celle de l'année en cours par défaut, ou une édition passée (lib/nyaoc.ts,
 * nyaocArchive) que ce compte peut ouvrir, dans une version qu'elle propose. null : refusé.
 */
export function editionYear(auth: AuthContext, yearValue?: unknown, niveau?: NyaocNiveau | null): number | null {
  const current = currentYear();
  if (yearValue === undefined || yearValue === null || Number(yearValue) === current) return current;
  const year = Number(yearValue);
  const archive = nyaocArchive(year);
  if (!archive) return null;
  if (!nyaocArchiveAllowed(year, { signedIn: Boolean(auth.user), isElevated: auth.isElevated, classe: auth.classe })) return null;
  if (niveau && !archive.niveaux.includes(niveau)) return null;
  return year;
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

/**
 * Édition passée : tous les jours ouverts, avec l'avancement de l'élève et le nombre d'élèves de sa classe qui ont
 * résolu chaque jour (l'équivalent de la fonction nyaoc_mine, qui ne sert que l'édition de l'année).
 */
async function archiveView(admin: Admin, auth: AuthContext, year: number, niveau: NyaocNiveau): Promise<NyaocEditionView | null> {
  const { data: edition } = await admin
    .from('nyaoc_editions')
    .select('id, year, title, intro, opens_hour')
    .eq('year', year)
    .maybeSingle();
  if (!edition) return null;
  const { data: days } = await admin
    .from('nyaoc_days')
    .select('day, title, statement')
    .eq('edition_id', edition.id)
    .eq('niveau', niveau)
    .order('day');
  const open = (days ?? []).filter((day) => auth.isElevated || isOpen(edition, day.day));
  const base = {
    year: edition.year,
    title: edition.title,
    intro: (edition.intro as Record<string, string> | null)?.[niveau] ?? null,
    opensHour: edition.opens_hour,
  };
  if (auth.isElevated || !auth.user) return { ...base, classe: null, days: open.map((day) => ({ ...day, mine: null, classSolved: 0 })) };

  const { data: inputs } = await admin
    .from('nyaoc_inputs')
    .select('user_id, day, attempts, solved_at, last_wrong_at')
    .eq('edition_id', edition.id)
    .eq('niveau', niveau);
  const rows = (inputs ?? []) as { user_id: string; day: number; attempts: number; solved_at: string | null; last_wrong_at: string | null }[];
  let classmates = new Set<string>();
  if (auth.classe) {
    const { data: mates } = await admin.from('profiles').select('id').eq('classe', auth.classe);
    classmates = new Set((mates ?? []).map((mate) => mate.id as string));
  }
  const userId = auth.user.id;
  return {
    ...base,
    classe: auth.classe,
    days: open.map((day) => {
      const mine = rows.find((row) => row.user_id === userId && row.day === day.day);
      return {
        ...day,
        mine: mine ? { attempts: mine.attempts, solvedAt: mine.solved_at, lastWrongAt: mine.last_wrong_at } : null,
        classSolved: rows.filter((row) => row.day === day.day && row.solved_at && classmates.has(row.user_id)).length,
      };
    }),
  };
}

/** Jours ouverts d'une version : énoncés pour tous, avancement seulement si l'élève est connecté. */
export async function nyaocView(auth: AuthContext, supabase: SupabaseClient, niveauValue: string, yearValue?: unknown): Promise<NyaocEditionView | null> {
  const niveau = parseNiveau(niveauValue);
  if (!niveau) return null;
  const year = editionYear(auth, yearValue, niveau);
  if (year === null) return null;
  if (year !== currentYear()) {
    const admin = createAdminClient();
    return admin ? archiveView(admin, auth, year, niveau) : null;
  }
  if (!auth.user) {
    const admin = createAdminClient();
    return admin ? publicNyaoc(admin, niveau) : null;
  }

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

export type NyaocOverview = {
  title: string;
  opensHour: number;
  versions: { niveau: NyaocNiveau; days: { day: number; open: boolean; solved: boolean }[] }[];
};

/** Page de choix : jours ouverts et jours réussis de chaque version d'une édition, sans lire les énoncés. */
export async function nyaocOverview(auth: AuthContext, yearValue: number): Promise<NyaocOverview | null> {
  const year = editionYear(auth, yearValue);
  const admin = year === null ? null : createAdminClient();
  if (year === null || !admin) return null;
  const { data: edition } = await admin.from('nyaoc_editions').select('id, year, title, opens_hour').eq('year', year).maybeSingle();
  if (!edition) return null;
  const student = auth.user && !auth.isElevated ? auth.user.id : null;
  const [{ data: days }, { data: solved }] = await Promise.all([
    admin.from('nyaoc_days').select('niveau, day').eq('edition_id', edition.id),
    student
      ? admin.from('nyaoc_inputs').select('niveau, day').eq('edition_id', edition.id).eq('user_id', student).not('solved_at', 'is', null)
      : { data: [] },
  ]);
  const of = (rows: { niveau: unknown; day: unknown }[] | null, niveau: NyaocNiveau) =>
    new Set((rows ?? []).filter((row) => row.niveau === niveau).map((row) => Number(row.day)));
  const archive = nyaocArchive(year);
  return {
    title: edition.title,
    opensHour: edition.opens_hour,
    versions: (archive?.niveaux ?? NYAOC_NIVEAUX).map((niveau) => {
      const written = of(days, niveau);
      const mine = of(solved, niveau);
      const last = archive ? Math.max(0, ...written) : NYAOC_DAYS;
      return {
        niveau,
        days: Array.from({ length: last }, (_, index) => index + 1).map((day) => ({
          day,
          open: written.has(day) && (auth.isElevated || isOpen(edition, day)),
          solved: mine.has(day),
        })),
      };
    }),
  };
}

/**
 * Code à mettre dans l'éditeur : `saved`, le code vérifié de ce jour (il passe avant le brouillon du navigateur) ;
 * `starter`, le dernier code vérifié d'un jour précédent, sinon le code de départ de la version.
 */
export async function nyaocCode(
  auth: AuthContext,
  niveauValue: string,
  dayValue: number,
  yearValue?: unknown,
): Promise<{ saved: string | null; starter: string }> {
  const niveau = parseNiveau(niveauValue);
  const day = parseDay(dayValue);
  const empty = { saved: null, starter: '' };
  if (!niveau || !day) return empty;
  const year = editionYear(auth, yearValue, niveau);
  if (year === null) return empty;
  const admin = createAdminClient();
  if (!admin) return empty;
  const edition = await loadEdition(admin, year);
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
export async function nyaocCheck(
  auth: AuthContext,
  niveauValue: string,
  dayValue: number,
  code: string,
  guestToken?: string | null,
  yearValue?: unknown,
): Promise<NyaocCheckResult> {
  const niveau = parseNiveau(niveauValue);
  const day = parseDay(dayValue);
  const source = String(code ?? '');
  if (!niveau || !day || source.length > CHECK_CODE_LIMIT) return unavailableCheck();
  // Édition passée : réservée aux comptes autorisés (editionYear refuse les visiteurs).
  const year = editionYear(auth, yearValue, niveau);
  if (year === null) return unavailableCheck();
  const admin = createAdminClient();
  if (!admin) return unavailableCheck();
  const edition = await loadEdition(admin, year);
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
  if (passed && !row.solved_at) {
    revalidatePath('/nouvel-an');
    revalidatePath(`/nouvel-an/${edition.year}`);
  }
  return { report, newBadge: false, newAchievements: [], recorded: true };
}

