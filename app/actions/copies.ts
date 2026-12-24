'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { getAuthContext } from '@/lib/auth';
import { COPY_BUCKET, COPY_PATH, MAX_COMMENT } from '@/lib/student-copies';

/*
 * Notes et copies des interros et DS papier, côté enseignant (À corriger › Notes et copies papier).
 * Une copie est rattachée à une date annoncée (class_assessments). Les élèves ne voient rien avant la publication
 * de la date ; leur lecture passe par copies_mine(), jamais par la table.
 */

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });
const NOT_ALLOWED = 'Réservé aux comptes enseignant et admin.';
const UUID = /^[0-9a-f-]{36}$/i;

async function teacher() {
  const auth = await getAuthContext();
  if (!auth.user || !auth.isElevated) return null;
  return { auth, supabase: await createClient() };
}

function refresh() {
  revalidatePath('/admin/notes');
  revalidatePath('/espace');
  revalidatePath('/espace/progression');
}

export type CopyDate = {
  id: string;
  kind: 'interro' | 'ds';
  title: string;
  day: string;
  classes: string[];
  maxPoints: number;
  /** Notes visibles par les élèves. */
  published: boolean;
  correctionId: string | null;
  graded: number;
  files: number;
};

export type CopyRow = { studentId: string; name: string; classe: string; points: number | null; absent: boolean; comment: string; filePath: string | null };

/** Dates passées de l'année, de la plus récente à la plus ancienne ; null tant que les tables n'existent pas. */
export async function listCopyDates(): Promise<CopyDate[] | null> {
  const ctx = await teacher();
  if (!ctx) return [];
  const today = new Date().toISOString().slice(0, 10);
  const [dates, copies] = await Promise.all([
    ctx.supabase
      .from('class_assessments')
      .select('id, kind, title, chapters, day, classes, max_points, grades_at, correction_id')
      .lte('day', today)
      .gte('day', new Date(Date.now() - 370 * 86_400_000).toISOString().slice(0, 10))
      .order('day', { ascending: false })
      .limit(200),
    ctx.supabase.from('student_copies').select('assessment_id, points, absent, file_path').limit(10000),
  ]);
  if (dates.error || copies.error) return null;
  const counts = new Map<string, { graded: number; files: number }>();
  for (const copy of copies.data ?? []) {
    const count = counts.get(copy.assessment_id) ?? { graded: 0, files: 0 };
    if (copy.points !== null || copy.absent) count.graded += 1;
    if (copy.file_path) count.files += 1;
    counts.set(copy.assessment_id, count);
  }
  return (dates.data ?? []).map((row) => ({
    id: row.id,
    kind: row.kind === 'ds' ? 'ds' : 'interro',
    title: row.title || row.chapters || '',
    day: row.day,
    classes: row.classes ?? [],
    maxPoints: Number(row.max_points),
    published: Boolean(row.grades_at && Date.parse(row.grades_at) <= Date.now()),
    correctionId: row.correction_id,
    graded: counts.get(row.id)?.graded ?? 0,
    files: counts.get(row.id)?.files ?? 0,
  }));
}

/** Élèves des classes de la date, avec leur note et leur copie. */
export async function listCopies(dateId: string, classes: string[]): Promise<CopyRow[]> {
  const ctx = await teacher();
  if (!ctx || !UUID.test(dateId) || classes.length === 0) return [];
  const [students, copies] = await Promise.all([
    ctx.supabase.from('profiles').select('id, full_name, classe').eq('role', 'student').in('classe', classes),
    ctx.supabase.from('student_copies').select('student_id, points, absent, comment, file_path').eq('assessment_id', dateId),
  ]);
  const byStudent = new Map((copies.data ?? []).map((copy) => [copy.student_id, copy]));
  return (students.data ?? [])
    .map((student) => {
      const copy = byStudent.get(student.id);
      return {
        studentId: student.id,
        name: student.full_name || 'Sans nom',
        classe: student.classe ?? '',
        points: copy?.points != null ? Number(copy.points) : null,
        absent: Boolean(copy?.absent),
        comment: copy?.comment ?? '',
        filePath: copy?.file_path ?? null,
      };
    })
    .sort((a, b) => a.classe.localeCompare(b.classe, 'fr', { numeric: true }) || a.name.localeCompare(b.name, 'fr'));
}

export type CopyGrade = { studentId: string; points: number | null; absent: boolean; comment?: string };

/** Enregistre une ou plusieurs notes. Le commentaire absent de l'appel garde sa valeur. */
export async function saveCopyGrades(dateId: string, grades: CopyGrade[]): Promise<Result> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!UUID.test(dateId) || grades.length === 0 || grades.length > 400) return fail('Rien à enregistrer.');
  const { data: date } = await ctx.supabase.from('class_assessments').select('max_points').eq('id', dateId).maybeSingle();
  if (!date) return fail('Date inconnue.');
  const max = Number(date.max_points);
  const now = new Date().toISOString();
  for (const grade of grades) {
    if (!UUID.test(grade.studentId)) return fail('Élève inconnu.');
    if (grade.points !== null && !(Number.isFinite(grade.points) && grade.points >= 0 && grade.points <= max)) return fail(`Une note est comprise entre 0 et ${max}.`);
    if ((grade.comment ?? '').length > MAX_COMMENT) return fail('Commentaire trop long.');
  }
  const row = (grade: CopyGrade) => ({
    assessment_id: dateId,
    student_id: grade.studentId,
    points: grade.absent ? null : grade.points,
    absent: grade.absent,
    ...(grade.comment === undefined ? {} : { comment: grade.comment.trim() }),
    updated_at: now,
  });
  // Deux envois : les colonnes d'un même envoi doivent être les mêmes pour toutes les lignes.
  for (const group of [grades.filter((grade) => grade.comment === undefined), grades.filter((grade) => grade.comment !== undefined)]) {
    if (group.length === 0) continue;
    const { error } = await ctx.supabase.from('student_copies').upsert(group.map(row), { onConflict: 'assessment_id,student_id' });
    if (error) return fail("Les notes n'ont pas pu être enregistrées.");
  }
  refresh();
  return { ok: true };
}

/** Rattache un fichier déjà déposé dans le dossier de l'élève ; l'ancien fichier est effacé. */
export async function attachCopyFile(dateId: string, studentId: string, path: string | null): Promise<Result> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!UUID.test(dateId) || !UUID.test(studentId)) return fail('Copie inconnue.');
  if (path !== null && (!COPY_PATH.test(path) || path.split('/')[0] !== studentId)) return fail('Fichier refusé.');
  const { data: before } = await ctx.supabase.from('student_copies').select('file_path').eq('assessment_id', dateId).eq('student_id', studentId).maybeSingle();
  const { error } = await ctx.supabase
    .from('student_copies')
    .upsert({ assessment_id: dateId, student_id: studentId, file_path: path, updated_at: new Date().toISOString() }, { onConflict: 'assessment_id,student_id' });
  if (error) return fail("La copie n'a pas pu être rattachée.");
  if (before?.file_path && before.file_path !== path) await ctx.supabase.storage.from(COPY_BUCKET).remove([before.file_path]);
  refresh();
  return { ok: true };
}

export type CopyDateSettings = { maxPoints?: number; published?: boolean; correctionId?: string | null };

export async function saveCopyDate(dateId: string, settings: CopyDateSettings): Promise<Result> {
  const ctx = await teacher();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!UUID.test(dateId)) return fail('Date inconnue.');
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (settings.maxPoints !== undefined) {
    if (!Number.isFinite(settings.maxPoints) || settings.maxPoints < 1 || settings.maxPoints > 100) return fail('Le barème est compris entre 1 et 100.');
    const { data: above } = await ctx.supabase.from('student_copies').select('id').eq('assessment_id', dateId).gt('points', settings.maxPoints).limit(1);
    if (above?.length) return fail('Une note dépasse déjà ce barème.');
    row.max_points = settings.maxPoints;
  }
  if (settings.published !== undefined) row.grades_at = settings.published ? new Date().toISOString() : null;
  if (settings.correctionId !== undefined) {
    if (settings.correctionId !== null && !UUID.test(settings.correctionId)) return fail('Correction inconnue.');
    row.correction_id = settings.correctionId;
  }
  const { error } = await ctx.supabase.from('class_assessments').update(row).eq('id', dateId);
  if (error) return fail("Le réglage n'a pas pu être enregistré.");
  refresh();
  return { ok: true };
}
