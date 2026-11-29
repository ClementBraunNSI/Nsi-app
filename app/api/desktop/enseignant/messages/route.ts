import { revalidatePath } from 'next/cache';
import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { checkOutgoing, shapeMessage, shapeStudentCard, shapeTeacherThread } from '@/lib/desktop-messages';
import { isUuid } from '@/lib/message-attachments';
import { signedImageUrl, withImageUrls } from '@/lib/messaging-server';
import { loadTeacherInbox, loadTeacherThread } from '@/lib/teacher-inbox-server';

/*
 * Application de bureau, compte enseignant : la messagerie de l'administration du site (/admin/messages).
 * GET : une conversation par élève, non lues d'abord. GET ?eleve=<id> : le fil avec cet élève (80 derniers messages),
 * dont les messages reçus sont marqués lus. POST { studentId, kind, body, path? } : réponse en texte, en code, ou avec
 * une image déjà déposée dans le dossier de l'élève. Jeton de l'enseignant : les règles RLS de Supabase s'appliquent.
 */

export const dynamic = 'force-dynamic';

type Supabase = Parameters<typeof loadTeacherInbox>[0];

function refuse(error: string, status: number) {
  return Response.json({ error }, { status, headers: DESKTOP_HEADERS });
}

export async function GET(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth, supabase } = session;
  if (!auth.isElevated) return desktopError('forbidden');
  const client = supabase as unknown as Supabase;

  const requested = new URL(request.url).searchParams.get('eleve');
  if (requested === null) {
    const threads = await loadTeacherInbox(client, auth.user.id);
    return Response.json({ threads: threads.map(shapeTeacherThread) }, { headers: DESKTOP_HEADERS });
  }
  const studentId = requested.trim().toLowerCase();
  if (!isUuid(studentId)) return desktopError('bad_request');
  const thread = await loadTeacherThread(client, auth.user.id, studentId);
  if (!thread) return desktopError('not_found');
  return Response.json(
    { student: shapeStudentCard(thread.student), messages: thread.messages.map((row) => shapeMessage(row, auth.user.id)) },
    { headers: DESKTOP_HEADERS },
  );
}

export async function POST(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth, supabase } = session;
  if (!auth.isElevated) return desktopError('forbidden');

  const input = await request.json().catch(() => null);
  const studentId = typeof input?.studentId === 'string' ? input.studentId.trim().toLowerCase() : '';
  if (!isUuid(studentId)) return refuse('invalid', 400);
  // Une image est rangée dans le dossier de l'élève de la conversation, comme sur le site.
  const check = checkOutgoing(input, studentId);
  if (!check.ok) return refuse(check.error, 400);

  const { data: student } = await supabase.from('profiles').select('id, role').eq('id', studentId).maybeSingle();
  if (!student || student.role !== 'student') return refuse('invalid', 400);

  const client = supabase as unknown as Supabase;
  if (check.row.kind === 'image' && check.row.attachment_path && !(await signedImageUrl(client, check.row.attachment_path))) {
    return refuse('missing_file', 400);
  }

  const { data, error } = await supabase
    .from('messages')
    .insert({ sender_id: auth.user.id, recipient_id: studentId, ...check.row })
    .select('id, sender_id, recipient_id, body, created_at, read_at, kind, attachment_path')
    .single();
  if (error || !data) return refuse('save_failed', 500);
  // Comme sur le site : l'espace de l'élève et la boîte de l'enseignant affichent le nouveau message.
  revalidatePath('/espace');
  revalidatePath('/admin');
  revalidatePath('/admin/messages');

  const [row] = await withImageUrls(client, [data]);
  return Response.json({ message: shapeMessage(row, auth.user.id) }, { headers: DESKTOP_HEADERS });
}
