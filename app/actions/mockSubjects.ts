'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { getAuthContext } from '@/lib/auth';
import {
  checkMockSubject,
  isMissingTable,
  isMockId,
  parseMyMockSubjects,
  releaseDate,
  type CorrectionRelease,
  type MockSubjectInput,
  type MyMockSubject,
} from '@/lib/mock-subjects';

/*
 * Sujets blancs (tables mock_subjects, mock_subject_corrections, assessment_mock_subjects). Les textes ne vivent
 * qu'en base. Toutes les lectures passent par la session du compte : la RLS décide de ce qu'un élève peut lire, et la
 * ligne d'une correction reste invisible jusqu'à son ouverture. Tant que la migration n'est pas appliquée, les listes
 * sont vides et l'admin l'indique.
 */

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });
const NOT_ALLOWED = 'Réservé aux comptes enseignant et admin.';
const NOT_READY = "Les sujets blancs ne sont pas encore activés : la migration 20261223_sujets_blancs.sql reste à appliquer.";

async function teacher() {
  const auth = await getAuthContext();
  if (!auth.user || !auth.isElevated) return null;
  return { auth, supabase: await createClient() };
}

function refresh() {
  revalidatePath('/admin/evaluations/ds');
  revalidatePath('/espace');
  revalidatePath('/espace/sujets-blancs', 'layout');
}

// ---------- Enseignant ----------

export type MockSubjectSummary = { id: string; title: string; origin: string; hasCorrection: boolean; updatedAt: string };
export type MockSubjectLink = { assessmentId: string; subjectId: string; position: number; correctionAt: string | null };
export type MockSubject = MockSubjectSummary & { subject: string; correction: string };

export type MockSubjectBoard = {
  /** Faux tant que la migration n'est pas appliquée. */
  ready: boolean;
  subjects: MockSubjectSummary[];
  links: MockSubjectLink[];
};

export async function listMockSubjects(): Promise<MockSubjectBoard> {
  const ctx = await teacher();
  if (!ctx) return { ready: false, subjects: [], links: [] };
  const [subjects, corrections, links] = await Promise.all([
    ctx.supabase.from('mock_subjects').select('id, title, origin, updated_at').order('updated_at', { ascending: false }).limit(500),
    ctx.supabase.from('mock_subject_corrections').select('subject_id').limit(500),
    ctx.supabase.from('assessment_mock_subjects').select('assessment_id, subject_id, position, correction_at').order('position', { ascending: true }).limit(2000),
  ]);
  if (isMissingTable(subjects.error)) return { ready: false, subjects: [], links: [] };
  const corrected = new Set((corrections.data ?? []).map((row) => row.subject_id));
  return {
    ready: true,
    subjects: (subjects.data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      origin: row.origin ?? '',
      hasCorrection: corrected.has(row.id),
      updatedAt: row.updated_at,
    })),
    links: (links.data ?? []).map((row) => ({
      assessmentId: row.assessment_id,
      subjectId: row.subject_id,
      position: row.position ?? 0,
      correctionAt: row.correction_at ?? null,
    })),
  };
}

export async function getMockSubject(id: string): Promise<MockSubject | null> {
  const ctx = await teacher();
  if (!ctx || !isMockId(id)) return null;
  const [{ data: row }, { data: correction }] = await Promise.all([
    ctx.supabase.from('mock_subjects').select('id, title, origin, subject_md, updated_at').eq('id', id).maybeSingle(),
    ctx.supabase.from('mock_subject_corrections').select('correction_md').eq('subject_id', id).maybeSingle(),
  ]);
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    origin: row.origin ?? '',
    hasCorrection: Boolean(correction),
    updatedAt: row.updated_at,
    subject: row.subject_md ?? '',
    correction: correction?.correction_md ?? '',
  };
}

export async function saveMockSubject(id: string | null, input: MockSubjectInput): Promise<Result<{ id: string }>> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (id !== null && !isMockId(id)) return fail('Sujet inconnu.');
  const values = {
    title: String(input?.title ?? ''),
    origin: String(input?.origin ?? ''),
    subject: String(input?.subject ?? ''),
    correction: String(input?.correction ?? ''),
  };
  const problem = checkMockSubject(values);
  if (problem) return fail(problem);

  const now = new Date().toISOString();
  const row = { title: values.title.trim(), origin: values.origin.trim(), subject_md: values.subject, updated_at: now };
  const { data, error } = id
    ? await ctx.supabase.from('mock_subjects').update(row).eq('id', id).select('id').single()
    : await ctx.supabase.from('mock_subjects').insert({ ...row, created_by: ctx.auth.user!.id }).select('id').single();
  if (isMissingTable(error)) return fail(NOT_READY);
  if (error || !data) return fail("Le sujet n'a pas pu être enregistré.");

  const subjectId = String(data.id);
  const corrections = ctx.supabase.from('mock_subject_corrections');
  const second = values.correction.trim()
    ? await corrections.upsert({ subject_id: subjectId, correction_md: values.correction, updated_at: now }, { onConflict: 'subject_id' })
    : await corrections.delete().eq('subject_id', subjectId);
  refresh();
  if (second.error) return fail("Le sujet est enregistré, mais pas sa correction. Le rouvrir pour l'ajouter.");
  return { ok: true, id: subjectId };
}

export async function deleteMockSubject(id: string): Promise<Result> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!isMockId(id)) return fail('Sujet inconnu.');
  const { error } = await ctx.supabase.from('mock_subjects').delete().eq('id', id);
  if (error) return fail("Le sujet n'a pas pu être supprimé.");
  refresh();
  return { ok: true };
}

/** Associe un sujet à une date annoncée, en dernier de la liste, correction fermée. */
export async function linkMockSubject(assessmentId: string, subjectId: string): Promise<Result> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!isMockId(assessmentId) || !isMockId(subjectId)) return fail('Sujet ou date inconnus.');
  const { data } = await ctx.supabase
    .from('assessment_mock_subjects')
    .select('position')
    .eq('assessment_id', assessmentId)
    .order('position', { ascending: false })
    .limit(1);
  const position = (data?.[0]?.position ?? -1) + 1;
  const { error } = await ctx.supabase
    .from('assessment_mock_subjects')
    .upsert({ assessment_id: assessmentId, subject_id: subjectId, position }, { onConflict: 'assessment_id,subject_id', ignoreDuplicates: true });
  if (isMissingTable(error)) return fail(NOT_READY);
  if (error) return fail("Le sujet n'a pas pu être associé à cette date.");
  refresh();
  return { ok: true };
}

export async function unlinkMockSubject(assessmentId: string, subjectId: string): Promise<Result> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!isMockId(assessmentId) || !isMockId(subjectId)) return fail('Sujet ou date inconnus.');
  const { error } = await ctx.supabase.from('assessment_mock_subjects').delete().eq('assessment_id', assessmentId).eq('subject_id', subjectId);
  if (error) return fail("Le sujet n'a pas pu être retiré de cette date.");
  refresh();
  return { ok: true };
}

/** Ouvre, programme ou ferme la correction d'un sujet pour les classes d'une date annoncée. */
export async function setMockCorrection(assessmentId: string, subjectId: string, release: CorrectionRelease, at: string | null = null): Promise<Result> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!isMockId(assessmentId) || !isMockId(subjectId)) return fail('Sujet ou date inconnus.');
  const date = releaseDate(release, at);
  if ('error' in date) return fail(date.error);
  const { data, error } = await ctx.supabase
    .from('assessment_mock_subjects')
    .update({ correction_at: date.value })
    .eq('assessment_id', assessmentId)
    .eq('subject_id', subjectId)
    .select('subject_id');
  if (error || !data?.length) return fail("L'ouverture de la correction n'a pas pu être enregistrée.");
  refresh();
  return { ok: true };
}

/** Ordre des sujets d'une date, donné par la liste complète de leurs identifiants. */
export async function orderMockSubjects(assessmentId: string, subjectIds: string[]): Promise<Result> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!isMockId(assessmentId) || !Array.isArray(subjectIds) || subjectIds.length > 50 || !subjectIds.every(isMockId)) return fail('Sujet ou date inconnus.');
  const results = await Promise.all(
    subjectIds.map((subjectId, position) =>
      ctx.supabase.from('assessment_mock_subjects').update({ position }).eq('assessment_id', assessmentId).eq('subject_id', subjectId),
    ),
  );
  refresh();
  return results.some((result) => result.error) ? fail("L'ordre n'a pas pu être enregistré en entier.") : { ok: true };
}

// ---------- Élève ----------

/** Sujets blancs des dates annoncées à la classe de l'élève, sans leur texte. */
export async function listMyMockSubjects(): Promise<MyMockSubject[]> {
  const auth = await getAuthContext();
  if (!auth.user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('mock_subjects_mine');
  return error ? [] : parseMyMockSubjects(data);
}

export type MyMockSubjectPage = MyMockSubject & {
  subject: string;
  /** Texte de la correction, ou null quand la base ne le donne pas : absente, fermée, ou heure pas encore passée. */
  correction: string | null;
};

/** Un sujet blanc de l'élève, ou null (inexistant ou pas pour sa classe). */
export async function getMyMockSubject(id: string): Promise<MyMockSubjectPage | null> {
  const auth = await getAuthContext();
  if (!auth.user || !isMockId(id)) return null;
  const supabase = await createClient();
  const [rows, { data: subject }, { data: correction }] = await Promise.all([
    listMyMockSubjects(),
    supabase.from('mock_subjects').select('subject_md').eq('id', id).maybeSingle(),
    supabase.from('mock_subject_corrections').select('correction_md').eq('subject_id', id).maybeSingle(),
  ]);
  const row = rows.find((item) => item.subjectId === id);
  if (!row || !subject) return null;
  return { ...row, subject: subject.subject_md ?? '', correction: correction?.correction_md ?? null };
}
