// Boîte de l'enseignant, côté serveur : lectures avec le jeton de l'enseignant (règles RLS de Supabase).
// Utilisée par l'administration du site (app/actions/followup.ts) et par l'application de bureau.
import type { createClient } from '@/utils/supabase/server';
import { selectMessages } from '@/lib/messaging-server';
import { buildTeacherThreads, type InboxMessage, type InboxStudent, type TeacherThread } from '@/lib/teacher-inbox';

type Supabase = Awaited<ReturnType<typeof createClient>>;

const STUDENT_COLUMNS = 'id, full_name, email, classe, has_private_lessons';

/** Une conversation par élève, d'après les 400 derniers messages de l'enseignant. */
export async function loadTeacherInbox(supabase: Supabase, teacherId: string): Promise<TeacherThread[]> {
  const inboxMessages = (columns: string) =>
    supabase
      .from('messages')
      .select(columns)
      .or(`sender_id.eq.${teacherId},recipient_id.eq.${teacherId}`)
      .order('created_at', { ascending: false })
      .limit(400);
  const [{ data: students }, messages] = await Promise.all([
    supabase.from('profiles').select(STUDENT_COLUMNS).eq('role', 'student').order('full_name', { ascending: true }),
    // Sans URL d'image : la liste n'affiche qu'un aperçu. Repli sans kind tant que la migration 20261129 manque.
    inboxMessages('id, sender_id, recipient_id, body, created_at, read_at, kind').then(async (result) => {
      const first = result.error?.code === '42703' ? await inboxMessages('id, sender_id, recipient_id, body, created_at, read_at') : result;
      return (first.data || []) as unknown as InboxMessage[];
    }),
  ]);
  return buildTeacherThreads((students || []) as InboxStudent[], messages, teacherId);
}

/** Fil avec un élève : les 80 derniers messages, du plus ancien au plus récent. Les messages reçus sont marqués lus. */
export async function loadTeacherThread(supabase: Supabase, teacherId: string, studentId: string) {
  const [{ data: student }, messages] = await Promise.all([
    supabase.from('profiles').select(STUDENT_COLUMNS).eq('id', studentId).eq('role', 'student').maybeSingle(),
    selectMessages(supabase, (columns) =>
      supabase
        .from('messages')
        .select(columns)
        .or(`and(sender_id.eq.${teacherId},recipient_id.eq.${studentId}),and(sender_id.eq.${studentId},recipient_id.eq.${teacherId})`)
        .order('created_at', { ascending: false })
        .limit(80),
    ).then((rows) => rows.reverse()),
  ]);
  if (!student) return null;

  await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', teacherId)
    .eq('sender_id', studentId)
    .is('read_at', null);

  return { student: student as InboxStudent, messages };
}
