'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { getAuthContext } from '@/lib/auth';
import {
  currentYear,
  NYAOC_LABELS,
  NYAOC_NIVEAUX,
  nyaocArchive,
  parseDay,
  parseNiveau,
  parseNyaocImport,
  type NyaocEditionView,
  type NyaocNiveau,
} from '@/lib/nyaoc';
import { generateNyaocInput, type NyaocEngine } from '@/lib/nyaoc-engine';
import { nyaocCheck, nyaocCode, nyaocView, TEACHER_SEED, type NyaocCheckResult } from '@/lib/nyaoc-server';

/*
 * New Year Advent of Code : actions du site. La logique côté élève est dans lib/nyaoc-server.ts, partagée avec
 * l'application de bureau ; ici, les actions de l'élève lui passent la session du navigateur.
 */

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

export type { NyaocCheckResult };

/**
 * Jours ouverts d'une version : énoncés pour tous, avancement seulement si l'élève est connecté. `year` : une
 * édition passée (page /nouvel-an/<année>), réservée aux comptes autorisés ; par défaut, l'édition de l'année.
 */
export async function getMyNyaoc(niveauValue: string, year?: number | null): Promise<NyaocEditionView | null> {
  return nyaocView(await getAuthContext(), await createClient(), niveauValue, year);
}

/** Code à mettre dans l'éditeur (voir nyaocCode). */
export async function getNyaocCode(niveauValue: string, dayValue: number, year?: number | null): Promise<{ saved: string | null; starter: string }> {
  return nyaocCode(await getAuthContext(), niveauValue, dayValue, year);
}

/** « Vérifier » (voir nyaocCheck). */
export async function checkNyaoc(
  niveauValue: string,
  dayValue: number,
  code: string,
  guestToken?: string | null,
  year?: number | null,
): Promise<NyaocCheckResult> {
  return nyaocCheck(await getAuthContext(), niveauValue, dayValue, code, guestToken, year);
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
  revalidatePath(`/nouvel-an/${currentYear()}`);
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
    /** Cours particuliers : pour le choix de classe de la barre du haut. */
    privateLesson: boolean;
    solved: Record<NyaocNiveau, number[]>;
  }[];
};

/** Avancement des élèves : jours résolus par version, pour l'édition de l'année ou une édition passée (`year`). */
export async function getNyaocProgress(yearValue?: number | null): Promise<NyaocProgress> {
  const auth = await getAuthContext();
  if (!auth.isElevated) return { edition: null, students: [] };
  const year = yearValue && nyaocArchive(yearValue) ? yearValue : currentYear();
  const supabase = await createClient();
  const { data: edition } = await supabase
    .from('nyaoc_editions')
    .select('id, year, title, updated_at')
    .eq('year', year)
    .maybeSingle();
  if (!edition) return { edition: null, students: [] };

  const [{ data: days }, { data: inputs }] = await Promise.all([
    supabase.from('nyaoc_days').select('niveau').eq('edition_id', edition.id),
    supabase.from('nyaoc_inputs').select('user_id, niveau, day, solved_at').eq('edition_id', edition.id),
  ]);
  const userIds = [...new Set((inputs ?? []).map((row) => row.user_id as string))];
  const { data: profiles } = userIds.length
    ? await supabase.from('profiles').select('id, full_name, classe, has_private_lessons').in('id', userIds)
    : { data: [] as { id: string; full_name: string | null; classe: string | null; has_private_lessons: boolean | null }[] };

  const students = (profiles ?? []).map((profile) => {
    const mine = (inputs ?? []).filter((row) => row.user_id === profile.id && row.solved_at);
    const solved = { premiere: [] as number[], terminale: [] as number[] };
    for (const row of mine) {
      const niveau = parseNiveau(row.niveau);
      if (niveau) solved[niveau].push(row.day as number);
    }
    solved.premiere.sort((a, b) => a - b);
    solved.terminale.sort((a, b) => a - b);
    return { id: profile.id, name: profile.full_name || 'Élève', classe: profile.classe, privateLesson: Boolean(profile.has_private_lessons), solved };
  });
  students.sort((a, b) => (a.classe ?? '').localeCompare(b.classe ?? '') || a.name.localeCompare(b.name));

  const count = (niveau: NyaocNiveau) => (days ?? []).filter((row) => row.niveau === niveau).length;
  return {
    edition: { year: edition.year, title: edition.title, days: { premiere: count('premiere'), terminale: count('terminale') }, updatedAt: edition.updated_at },
    students,
  };
}
