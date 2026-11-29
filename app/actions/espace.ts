'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthContext } from '@/lib/auth';
import { getExercisesForCourses, listAccessibleSheetSummaries } from '@/app/actions/getExercises';
import { syncMyHomework } from '@/app/actions/homeworkCompletion';
import { exerciseIdsForPage } from '@/lib/page-exercises';
import { ACHIEVEMENTS, completedChapterNames } from '@/lib/achievements';
import { ENQUETE_ACHIEVEMENTS } from '@/lib/enquetes/rewards';
import { selectMessages } from '@/lib/messaging-server';
import type { MessageKind } from '@/lib/message-attachments';

export type EspaceHomework = {
  id: string;
  title: string;
  description: string | null;
  due_at: string | null;
  course_id: string | null;
  page_path: string | null;
  page_title: string | null;
  status: 'assigned' | 'done';
  shared: boolean;
  exerciseDone: number;
  exerciseTotal: number;
};

export type EspaceLesson = {
  id: string;
  starts_at: string;
  duration_minutes: number;
  title: string | null;
};

export type EspaceMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  mine: boolean;
  kind: MessageKind;
  image_url: string | null;
};

export type EspaceExercise = {
  id: string;
  label: string;
  hasVerification: boolean;
  completed: boolean;
};

export type EspaceSheet = {
  courseId: string;
  courseTitle: string;
  chapter: string;
  level: string | null;
  completedCount: number;
  total: number;
  badgeUnlocked: boolean;
  exercises: EspaceExercise[];
};

export type EspaceAchievement = {
  id: string;
  title: string;
  description: string;
  source: 'fiche' | 'global';
  earned: boolean;
};

export type EspaceData = {
  profile: {
    id: string;
    full_name: string;
    level: string | null;
    email: string | null;
    classe: string | null;
  };
  teacher: { id: string; full_name: string } | null;
  homework: EspaceHomework[];
  nextLesson: EspaceLesson | null;
  pastLessons: EspaceLesson[];
  messages: EspaceMessage[];
  work: EspaceSheet[];
  badges: { id: string; course_id: string; badge_name: string; unlocked_at: string }[];
  achievements: EspaceAchievement[];
  exercisesCount: number;
};

async function findTeacher(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<{ id: string; full_name: string } | null> {
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .in('role', ['admin', 'enseignant']);
  if (!data?.length) return null;
  const teacher = data.find((row) => row.role === 'admin') || data[0];
  return { id: teacher.id, full_name: teacher.full_name || 'Enseignant' };
}

export async function getStudentEspaceData(): Promise<EspaceData | null> {
  const auth = await getAuthContext();
  if (!auth.user || auth.role === 'invite') return null;
  if (auth.role === 'student') await syncMyHomework();
  const userId = auth.user.id;

  const supabase = await createClient();
  const now = new Date().toISOString();

  const profileRes = await supabase
    .from('profiles')
    .select('id, full_name, level, email, classe')
    .eq('id', userId)
    .maybeSingle();
  const profile = profileRes.data;
  if (!profile) return null;

  const classHomeworkRes = profile.classe
    ? await supabase
        .from('homework')
        .select('id, title, description, due_at, course_id, status, page_path, page_title, student_id, classe')
        .eq('classe', profile.classe)
        .is('student_id', null)
    : { data: [] as never[] };

  const [
    homeworkRes,
    lessonsRes,
    assignedRes,
    badgesRes,
    achievementsRes,
    progressRes,
    teacher,
    sheets,
  ] = await Promise.all([
    supabase
      .from('homework')
      .select('id, title, description, due_at, course_id, status, page_path, page_title, student_id, classe')
      .eq('student_id', userId)
      .order('due_at', { ascending: true, nullsFirst: false }),
    supabase
      .from('lessons')
      .select('id, starts_at, duration_minutes, title')
      .eq('student_id', userId)
      .order('starts_at', { ascending: true }),
    supabase
      .from('assigned_work')
      .select('course_id, course_title, chapter, level')
      .eq('student_id', userId)
      .order('created_at', { ascending: true }),
    supabase
      .from('badges')
      .select('id, course_id, badge_name, unlocked_at')
      .eq('user_id', userId)
      .order('unlocked_at', { ascending: false }),
    supabase
      .from('user_achievements')
      .select('achievement_id, title, description')
      .eq('user_id', userId)
      .order('unlocked_at', { ascending: false }),
    supabase.from('user_progress').select('exercise_id, course_id').eq('user_id', userId),
    findTeacher(supabase),
    listAccessibleSheetSummaries(),
  ]);

  const completionRes = await supabase
    .from('homework_completions')
    .select('homework_id')
    .eq('user_id', userId);
  const doneShared = new Set((completionRes.data || []).map((row) => row.homework_id));

  const completedExerciseIds = new Set((progressRes.data || []).map((row) => row.exercise_id));
  const withProgress = (row: {
    id: string;
    title: string;
    description: string | null;
    due_at: string | null;
    course_id: string | null;
    page_path: string | null;
    page_title: string | null;
    status: string;
  }, shared: boolean): EspaceHomework => {
    const ids = exerciseIdsForPage(row.page_path);
    const exerciseDone = ids.filter((id) => completedExerciseIds.has(id)).length;
    const finished = ids.length > 0 && exerciseDone === ids.length;
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      due_at: row.due_at,
      course_id: row.course_id,
      page_path: row.page_path,
      page_title: row.page_title,
      status: (finished || row.status === 'done' ? 'done' : 'assigned') as 'assigned' | 'done',
      shared,
      exerciseDone,
      exerciseTotal: ids.length,
    };
  };

  const homework: EspaceHomework[] = [
    ...(homeworkRes.data || []).map((row) => withProgress(row, false)),
    ...(classHomeworkRes.data || []).map((row) =>
      withProgress({ ...row, status: doneShared.has(row.id) ? 'done' : 'assigned' }, true),
    ),
  ].sort((a, b) => (a.due_at || '9999').localeCompare(b.due_at || '9999'));

  let messages: EspaceMessage[] = [];
  if (teacher) {
    // Les 50 derniers messages, du plus ancien au plus récent.
    const thread = await selectMessages(supabase, (columns) =>
      supabase
        .from('messages')
        .select(columns)
        .or(
          `and(sender_id.eq.${userId},recipient_id.eq.${teacher.id}),and(sender_id.eq.${teacher.id},recipient_id.eq.${userId})`,
        )
        .order('created_at', { ascending: false })
        .limit(50),
    );

    messages = thread.reverse().map((row) => ({
      id: row.id,
      sender_id: row.sender_id,
      body: row.body,
      created_at: row.created_at,
      mine: row.sender_id === userId,
      kind: row.kind,
      image_url: row.image_url,
    }));

    await supabase
      .from('messages')
      .update({ read_at: now })
      .eq('recipient_id', userId)
      .is('read_at', null);
  }

  const assigned = assignedRes.data || [];
  const catalog = await getExercisesForCourses(assigned.map((row) => row.course_id));
  const completed = new Set((progressRes.data || []).map((row) => row.exercise_id));
  const badgeIds = new Set((badgesRes.data || []).map((row) => row.course_id));

  const work: EspaceSheet[] = assigned.map((row) => {
    const exercises = catalog
      .filter((exercise) => exercise.courseId === row.course_id)
      .map((exercise) => ({
        id: exercise.id,
        label: exercise.label,
        hasVerification: exercise.hasVerification,
        completed: completed.has(exercise.id),
      }));
    const completedCount = exercises.filter((exercise) => exercise.completed).length;
    return {
      courseId: row.course_id,
      courseTitle: row.course_title,
      chapter: row.chapter || 'Travail en cours',
      level: row.level,
      completedCount,
      total: exercises.length,
      badgeUnlocked: badgeIds.has(row.course_id),
      exercises,
    };
  });

  const lessons = lessonsRes.data || [];
  const upcoming = lessons.filter((lesson) => lesson.starts_at >= now);
  const past = lessons.filter((lesson) => lesson.starts_at < now).reverse();

  const badges = badgesRes.data || [];
  const exercisesCount = progressRes.data?.length || 0;
  const badgeCourseIds = new Set(badges.map((badge) => badge.course_id));
  const storedAchievements = new Map(
    (achievementsRes.data || []).map((row) => [row.achievement_id, row]),
  );
  const stats = {
    badgesCount: badges.length,
    exercisesCount,
    badges,
    completedChapters: completedChapterNames(sheets, badgeCourseIds),
  };

  const achievements: EspaceAchievement[] = [];
  const seen = new Set<string>();
  for (const sheet of sheets) {
    const id = `fiche:${sheet.courseId}`;
    const stored = storedAchievements.get(id);
    seen.add(id);
    achievements.push({
      id,
      title: stored?.title || sheet.courseTitle,
      description: stored?.description || `Tous les exercices de la fiche « ${sheet.courseTitle} » sont validés.`,
      source: 'fiche',
      earned: badgeCourseIds.has(sheet.courseId) || Boolean(stored),
    });
  }
  for (const row of storedAchievements.values()) {
    if (!row.achievement_id.startsWith('fiche:') || seen.has(row.achievement_id)) continue;
    seen.add(row.achievement_id);
    achievements.push({
      id: row.achievement_id,
      title: row.title,
      description: row.description || 'Tous les exercices de cette fiche sont validés.',
      source: 'fiche',
      earned: true,
    });
  }
  for (const achievement of ACHIEVEMENTS) {
    if (seen.has(achievement.id)) continue;
    seen.add(achievement.id);
    achievements.push({
      id: achievement.id,
      title: achievement.title,
      description: achievement.description,
      source: 'global',
      earned: Boolean(storedAchievements.get(achievement.id)) || achievement.condition(stats),
    });
  }
  // Succès des enquêtes : seulement ceux que le serveur a enregistrés.
  for (const achievement of ENQUETE_ACHIEVEMENTS) {
    if (seen.has(achievement.id)) continue;
    seen.add(achievement.id);
    achievements.push({
      id: achievement.id,
      title: achievement.title,
      description: achievement.description,
      source: 'global',
      earned: Boolean(storedAchievements.get(achievement.id)),
    });
  }
  achievements.sort(
    (a, b) => Number(b.earned) - Number(a.earned) || a.title.localeCompare(b.title, 'fr'),
  );

  return {
    profile: {
      id: profile.id,
      full_name: profile.full_name,
      level: profile.level,
      email: profile.email,
      classe: profile.classe,
    },
    teacher,
    homework,
    nextLesson: upcoming[0] || null,
    pastLessons: past.slice(0, 8),
    messages,
    work,
    badges,
    achievements,
    exercisesCount,
  };
}

export async function sendStudentMessage(body: string): Promise<{ error: string | null }> {
  const auth = await getAuthContext();
  if (!auth.user) return { error: 'unauthenticated' };
  if (auth.role === 'invite' || auth.isElevated) return { error: 'forbidden' };

  const text = String(body || '').trim();
  if (text.length < 2) return { error: 'empty' };
  if (text.length > 2000) return { error: 'too_long' };

  const supabase = await createClient();
  const teacher = await findTeacher(supabase);
  if (!teacher) return { error: 'no_teacher' };

  const { error } = await supabase.from('messages').insert({
    sender_id: auth.user.id,
    recipient_id: teacher.id,
    body: text,
  });

  if (error) return { error: 'save_failed' };
  revalidatePath('/espace');
  revalidatePath('/admin');
  return { error: null };
}

export async function markHomeworkDone(homeworkId: string): Promise<{ error: string | null }> {
  const auth = await getAuthContext();
  if (!auth.user) return { error: 'unauthenticated' };
  if (auth.role !== 'student') return { error: 'forbidden' };

  const id = String(homeworkId || '').trim();
  if (!id) return { error: 'invalid' };

  const supabase = await createClient();
  const { data: row } = await supabase
    .from('homework')
    .select('id, student_id, classe, page_path')
    .eq('id', id)
    .maybeSingle();
  if (!row) return { error: 'invalid' };
  if (exerciseIdsForPage(row.page_path).length > 0) return { error: 'has_exercises' };

  const admin = createAdminClient();
  if (!admin) return { error: 'save_failed' };

  if (row.student_id) {
    if (row.student_id !== auth.user.id) return { error: 'forbidden' };
    const { error } = await admin
      .from('homework')
      .update({ status: 'done' })
      .eq('id', id)
      .eq('student_id', auth.user.id);
    if (error) return { error: 'save_failed' };
    revalidatePath('/espace');
    return { error: null };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('classe')
    .eq('id', auth.user.id)
    .maybeSingle();
  if (!row.classe || !profile?.classe || profile.classe !== row.classe) return { error: 'forbidden' };

  const { error } = await admin.from('homework_completions').insert({
    homework_id: id,
    user_id: auth.user.id,
  });
  if (error && !error.message.toLowerCase().includes('duplicate')) return { error: 'save_failed' };
  revalidatePath('/espace');
  return { error: null };
}
