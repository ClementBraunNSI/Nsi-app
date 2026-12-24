'use server';

import { getAuthContext } from '@/lib/auth';
import { createClient } from '@/utils/supabase/server';
import { listMyEvaluations } from '@/app/actions/evaluations';
import type { EspaceProgress } from '@/app/actions/espace';
import { accessiblePages, levelFolderOf, levelProgress } from '@/lib/espace-progress';
import { getNsiLevel } from '@/lib/nsi-levels';
import { parisDayOf } from '@/lib/espace';
import type { EvaluationResult } from '@/lib/evaluation-result';
import type { Grade, LostPoints } from '@/lib/progression';

/*
 * Notes, copies, corrections et exercices de l'élève connecté. Les notes papier viennent de copies_mine() et celles du
 * site de eval_list_mine() et eval_my_result() : la base ne renvoie que ses propres lignes, une fois publiées.
 */

export type MyGrades = {
  grades: Grade[];
  /** Copies rendues dont la note n'est pas encore validée. */
  waiting: { key: string; title: string; day: string }[];
  lost: LostPoints[];
};

export type MyProgression = MyGrades & {
  name: string;
  classe: string | null;
  /** Jour de chaque exercice validé. */
  days: string[];
  progress: EspaceProgress;
};

/** `details` : moyenne de la classe, points perdus et correction des évaluations du site, une lecture par évaluation. */
async function readGrades(details = true): Promise<MyGrades> {
  const supabase = await createClient();
  const [paper, online] = await Promise.all([supabase.rpc('copies_mine'), listMyEvaluations().catch(() => [])]);

  const grades: Grade[] = ((paper.error ? [] : paper.data) ?? []).map((row: any) => ({
    key: row.id,
    kind: row.kind === 'ds' ? 'ds' : 'interro',
    title: row.title || row.chapters || (row.kind === 'ds' ? 'Devoir surveillé' : 'Interrogation'),
    day: row.day,
    points: row.points != null ? Number(row.points) : null,
    max: Number(row.max_points),
    absent: Boolean(row.absent),
    mean: row.class_mean != null ? Number(row.class_mean) : null,
    comment: row.comment ?? '',
    chapters: row.title ? (row.chapters ?? '') : '',
    copy: row.file_path ? { href: `/api/copies/${row.id}`, scanned: true } : null,
    correction: row.correction_id ? { href: `/espace/ds/${row.correction_id}` } : null,
  }));

  const returned = online.filter((item) => item.evaluationStatus === 'fermee' && item.attemptStatus === 'rendue');
  const dayOf = (item: (typeof returned)[number]) => parisDayOf(item.submittedAt ?? item.startedAt ?? new Date().toISOString());
  const graded = returned.filter((item) => item.grade !== null);
  const extra = await Promise.all(
    graded.map(async (item) => {
      if (!details) return { result: null, corrected: false };
      const [result, correction] = await Promise.all([
        supabase.rpc('eval_my_result', { p_evaluation: item.id }),
        supabase.rpc('eval_my_correction', { p_evaluation: item.id }),
      ]);
      return { result: result.data as any, corrected: Array.isArray(correction.data) && correction.data.length > 0 };
    }),
  );
  const lost: LostPoints[] = [];
  graded.forEach((item, index) => {
    const { result, corrected } = extra[index];
    const href = `/evaluations/${item.id}`;
    const day = dayOf(item);
    grades.push({
      key: item.id,
      kind: item.kind,
      title: item.title,
      day,
      points: item.grade,
      max: 20,
      absent: false,
      mean: result?.stats?.mean != null ? Number(result.stats.mean) : null,
      comment: '',
      chapters: '',
      copy: { href, scanned: false },
      correction: corrected ? { href: `${href}#correction` } : null,
    });
    const exercises = (result?.result as EvaluationResult | null)?.exercises ?? [];
    lost.push({ evaluation: item.title, href, day, exercises: exercises.map(({ review, points, max }) => ({ review: review ?? [], points, max })) });
  });

  return {
    grades: grades.sort((a, b) => b.day.localeCompare(a.day)),
    waiting: returned.filter((item) => item.grade === null).map((item) => ({ key: item.id, title: item.title, day: dayOf(item) })),
    lost,
  };
}

/** Les notes les plus récentes, pour l'accueil de l'espace élève. */
export async function getLatestGrades(count = 3): Promise<Grade[]> {
  const auth = await getAuthContext();
  if (!auth.user || auth.role !== 'student') return [];
  return (await readGrades(false)).grades.filter((grade) => grade.points !== null).slice(0, count);
}

export async function getMyProgression(): Promise<MyProgression | null> {
  const auth = await getAuthContext();
  if (!auth.user || auth.role !== 'student') return null;
  const supabase = await createClient();
  const [mine, profile, done] = await Promise.all([
    readGrades(),
    supabase.from('profiles').select('full_name, level, classe').eq('id', auth.user.id).maybeSingle(),
    supabase.from('user_progress').select('exercise_id, completed_at').eq('user_id', auth.user.id).limit(3000),
  ]);
  const rows = done.data ?? [];
  const completed = new Set(rows.map((row) => String(row.exercise_id)));
  const pages = accessiblePages(auth);
  const folder = levelFolderOf(profile.data?.level ?? null, pages, completed);
  const level = folder ? getNsiLevel(folder) : null;
  return {
    ...mine,
    name: profile.data?.full_name ?? '',
    classe: profile.data?.classe ?? null,
    days: rows.flatMap((row) => (row.completed_at ? [parisDayOf(row.completed_at)] : [])),
    progress: {
      level: folder && level ? { folder, label: level.label, href: `/cours/${level.urlSlug}` } : null,
      chapters: folder ? levelProgress(folder, auth, pages, completed) : [],
      given: [],
      resume: null,
    },
  };
}
