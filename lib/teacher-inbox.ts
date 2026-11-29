// Boîte de l'enseignant : une conversation par élève. Logique pure, partagée par l'administration du site
// (app/actions/followup.ts) et l'application de bureau (app/api/desktop/enseignant/messages).
import { messageKind, messagePreview } from './message-attachments';

export type InboxStudent = {
  id: string;
  full_name: string | null;
  email: string | null;
  classe: string | null;
  has_private_lessons: boolean | null;
};

/** Messages de l'enseignant, du plus récent au plus ancien. */
export type InboxMessage = {
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
  kind?: string | null;
};

export type TeacherThread = {
  id: string;
  full_name: string | null;
  email: string | null;
  classe: string | null;
  has_private_lessons: boolean;
  lastBody: string | null;
  lastAt: string | null;
  unread: number;
};

/** Aperçu du dernier message et messages reçus non lus ; les conversations non lues d'abord, puis les plus récentes. */
export function buildTeacherThreads(students: InboxStudent[], messages: InboxMessage[], teacherId: string): TeacherThread[] {
  const threads = students.map((student) => {
    const related = messages.filter((message) => message.sender_id === student.id || message.recipient_id === student.id);
    const latest = related[0];
    const unread = related.filter(
      (message) => message.recipient_id === teacherId && message.sender_id === student.id && !message.read_at,
    ).length;
    return {
      id: student.id,
      full_name: student.full_name,
      email: student.email,
      classe: student.classe,
      has_private_lessons: Boolean(student.has_private_lessons),
      lastBody: latest ? messagePreview(messageKind(latest.kind), latest.body) : null,
      lastAt: latest?.created_at || null,
      unread,
    };
  });

  threads.sort((a, b) => {
    if (a.unread !== b.unread) return b.unread - a.unread;
    return (b.lastAt || '').localeCompare(a.lastAt || '');
  });
  return threads;
}
