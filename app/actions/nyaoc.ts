'use server';

import { revalidatePath } from 'next/cache';
import { randomInt } from 'node:crypto';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthContext } from '@/lib/auth';
import {
  answersMatch,
  dataFileName,
  dayOpensAt,
  parseDay,
  parseNiveau,
  parseNyaocImport,
  secondsBeforeRetry,
  type NyaocEditionView,
  type NyaocNiveau,
} from '@/lib/nyaoc';
import { generateNyaocInput, type NyaocEngine } from '@/lib/nyaoc-engine';

/*
 * New Year Advent of Code. L'élève lit les jours ouverts par nyaoc_mine (énoncés seulement) ; ses données et la
 * vérification de sa réponse passent par la clé de service : la réponse attendue ne quitte jamais le serveur.
 * Un compte enseignant voit tout avec la graine d'exemple 2027, sans rien enregistrer.
 */

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });
const UNAVAILABLE = 'Données indisponibles pour le moment : réessayer dans un instant.';
const TEACHER_SEED = 2027;
const ANSWER_LIMIT = 200;

/** Année de l'édition en cours : décembre de l'année, encore visible jusqu'à la mi-janvier. */
function currentYear(now = Date.now()) {
  return new Date(now - 20 * 86_400_000).getUTCFullYear();
}

type EditionRow = { id: string; year: number; opens_hour: number; engine: NyaocEngine };

async function loadEdition(admin: NonNullable<ReturnType<typeof createAdminClient>>): Promise<EditionRow | null> {
  const { data } = await admin
    .from('nyaoc_editions')
    .select('id, year, opens_hour, engine')
    .eq('year', currentYear())
    .maybeSingle();
  return (data as EditionRow | null) ?? null;
}

function isOpen(edition: EditionRow, day: number) {
  return dayOpensAt(edition.year, day, edition.opens_hour).getTime() <= Date.now();
}

/** Graine de l'élève, tirée à sa première demande (la même pour les deux versions). */
async function playerSeed(admin: NonNullable<ReturnType<typeof createAdminClient>>, editionId: string, userId: string) {
  await admin
    .from('nyaoc_players')
    .upsert({ edition_id: editionId, user_id: userId, seed: randomInt(100000, 1000000) }, { onConflict: 'edition_id,user_id', ignoreDuplicates: true });
  const { data } = await admin.from('nyaoc_players').select('seed').eq('edition_id', editionId).eq('user_id', userId).maybeSingle();
  return typeof data?.seed === 'number' ? data.seed : null;
}

type InputRow = { data: string; expected: string; attempts: number; last_wrong_at: string | null; solved_at: string | null };

/** Données de l'élève pour un jour : lues en base, ou générées une fois puis enregistrées. */
async function studentInput(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  edition: EditionRow,
  userId: string,
  niveau: NyaocNiveau,
  day: number,
): Promise<InputRow | null> {
  const select = () =>
    admin
      .from('nyaoc_inputs')
      .select('data, expected, attempts, last_wrong_at, solved_at')
      .eq('edition_id', edition.id)
      .eq('user_id', userId)
      .eq('niveau', niveau)
      .eq('day', day)
      .maybeSingle();
  const { data: existing } = await select();
  if (existing) return existing as InputRow;

  const seed = await playerSeed(admin, edition.id, userId);
  if (seed === null) return null;
  const generated = await generateNyaocInput(edition.engine, niveau, day, seed);
  if (!generated) return null;
  await admin
    .from('nyaoc_inputs')
    .upsert(
      { edition_id: edition.id, user_id: userId, niveau, day, data: generated.data, expected: generated.answer },
      { onConflict: 'edition_id,user_id,niveau,day', ignoreDuplicates: true },
    );
  const { data: stored } = await select();
  return (stored as InputRow | null) ?? null;
}

/** Jours ouverts d'une version, avec l'avancement de l'élève. */
export async function getMyNyaoc(niveauValue: string): Promise<NyaocEditionView | null> {
  const niveau = parseNiveau(niveauValue);
  if (!niveau) return null;
  const auth = await getAuthContext();
  if (!auth.user) return null;

  if (auth.isElevated) {
    // L'enseignant voit tous les jours, ouverts ou non, pour préparer et vérifier.
    const supabase = await createClient();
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

  const supabase = await createClient();
  const { data } = await supabase.rpc('nyaoc_mine', { p_niveau: niveau });
  return (data as NyaocEditionView | null) ?? null;
}

/** Fichier de données de l'élève pour un jour ouvert. */
export async function getNyaocData(niveauValue: string, dayValue: number): Promise<Result<{ data: string; fileName: string; teacherPreview: boolean }>> {
  const niveau = parseNiveau(niveauValue);
  const day = parseDay(dayValue);
  if (!niveau || !day) return fail('Jour inconnu.');
  const auth = await getAuthContext();
  if (!auth.user) return fail('Se connecter pour obtenir ses données.');
  const admin = createAdminClient();
  if (!admin) return fail(UNAVAILABLE);
  const edition = await loadEdition(admin);
  if (!edition) return fail("Aucune édition n'est en cours.");

  if (auth.isElevated) {
    const preview = await generateNyaocInput(edition.engine, niveau, day, TEACHER_SEED);
    if (!preview) return fail('Le générateur a échoué pour ce jour : vérifier le fichier importé.');
    return { ok: true, data: preview.data, fileName: dataFileName(day, niveau), teacherPreview: true };
  }
  if (!isOpen(edition, day)) return fail("Ce jour n'est pas encore ouvert.");

  const input = await studentInput(admin, edition, auth.user.id, niveau, day);
  if (!input) return fail(UNAVAILABLE);
  return { ok: true, data: input.data, fileName: dataFileName(day, niveau), teacherPreview: false };
}

export type NyaocAnswerResult = Result<{
  correct: boolean;
  /** Secondes à attendre avant une nouvelle réponse (après une réponse fausse). */
  waitSeconds: number;
  alreadySolved: boolean;
  /** Compte enseignant : la réponse attendue pour la graine d'exemple. */
  expected?: string;
}>;

/** Vérifie la réponse du jour. La réponse attendue n'est jamais renvoyée à un élève. */
export async function submitNyaocAnswer(niveauValue: string, dayValue: number, answerValue: string): Promise<NyaocAnswerResult> {
  const niveau = parseNiveau(niveauValue);
  const day = parseDay(dayValue);
  const answer = String(answerValue ?? '').slice(0, ANSWER_LIMIT);
  if (!niveau || !day) return fail('Jour inconnu.');
  if (!answer.trim()) return fail('Écrire une réponse.');
  const auth = await getAuthContext();
  if (!auth.user) return fail('Se connecter pour répondre.');
  const admin = createAdminClient();
  if (!admin) return fail(UNAVAILABLE);
  const edition = await loadEdition(admin);
  if (!edition) return fail("Aucune édition n'est en cours.");

  if (auth.isElevated) {
    const preview = await generateNyaocInput(edition.engine, niveau, day, TEACHER_SEED);
    if (!preview) return fail('Le générateur a échoué pour ce jour.');
    return { ok: true, correct: answersMatch(answer, preview.answer), waitSeconds: 0, alreadySolved: false, expected: preview.answer };
  }
  if (!isOpen(edition, day)) return fail("Ce jour n'est pas encore ouvert.");

  const input = await studentInput(admin, edition, auth.user.id, niveau, day);
  if (!input) return fail(UNAVAILABLE);
  if (input.solved_at) return { ok: true, correct: true, waitSeconds: 0, alreadySolved: true };
  const wait = secondsBeforeRetry(input.last_wrong_at);
  if (wait > 0) return { ok: true, correct: false, waitSeconds: wait, alreadySolved: false };

  const correct = answersMatch(answer, input.expected);
  const now = new Date().toISOString();
  await admin
    .from('nyaoc_inputs')
    .update(correct ? { attempts: input.attempts + 1, solved_at: now } : { attempts: input.attempts + 1, last_wrong_at: now })
    .eq('edition_id', edition.id)
    .eq('user_id', auth.user.id)
    .eq('niveau', niveau)
    .eq('day', day)
    .is('solved_at', null);
  if (correct) revalidatePath('/nouvel-an');
  return { ok: true, correct, waitSeconds: correct ? 0 : secondsBeforeRetry(now), alreadySolved: false };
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
  const { data: saved, error } = await supabase
    .from('nyaoc_editions')
    .upsert(
      { year: edition.year, title: edition.title, intro: edition.intro, engine: edition.engine, created_by: auth.user?.id ?? null, updated_at: new Date().toISOString() },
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
