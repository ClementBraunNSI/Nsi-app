/**
 * Messagerie de l'application de bureau : mêmes règles que sur le site (app/actions/messaging.ts et
 * sendStudentMessage dans app/actions/espace.ts). Fonctions pures ; les lectures et écritures sont dans
 * app/api/desktop/messages, avec le jeton de l'élève (règles RLS de Supabase).
 */
import { MAX_CAPTION_LENGTH, MAX_TEXT_LENGTH, isImagePathFor, normalizeCode, type MessageKind } from './message-attachments';
import type { InboxStudent, TeacherThread } from './teacher-inbox';

export type DesktopMessage = {
  id: string;
  mine: boolean;
  body: string;
  createdAt: string;
  kind: MessageKind;
  imageUrl: string | null;
};

export type OutgoingMessage = { kind: MessageKind; body: string; attachment_path: string | null };

export type OutgoingCheck = { ok: true; row: OutgoingMessage } | { ok: false; error: 'empty' | 'too_long' | 'invalid' };

/** Message envoyé par l'application : texte, code ou image déjà déposée dans le dossier de l'élève. */
export function checkOutgoing(input: unknown, studentId: string): OutgoingCheck {
  const value = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const kind = value.kind;
  const body = typeof value.body === 'string' ? value.body : '';
  if (kind === 'text') {
    const text = body.trim();
    if (text.length < 2) return { ok: false, error: 'empty' };
    if (text.length > MAX_TEXT_LENGTH) return { ok: false, error: 'too_long' };
    return { ok: true, row: { kind, body: text, attachment_path: null } };
  }
  if (kind === 'code') {
    const check = normalizeCode(body);
    if (!check.ok) return { ok: false, error: check.error };
    return { ok: true, row: { kind, body: check.code, attachment_path: null } };
  }
  if (kind === 'image') {
    const path = typeof value.path === 'string' ? value.path.trim() : '';
    if (!isImagePathFor(path, studentId)) return { ok: false, error: 'invalid' };
    const caption = body.trim();
    if (caption.length > MAX_CAPTION_LENGTH) return { ok: false, error: 'too_long' };
    return { ok: true, row: { kind, body: caption, attachment_path: path } };
  }
  return { ok: false, error: 'invalid' };
}

export function shapeMessage(
  row: { id: string; sender_id: string; body: string; created_at: string; kind: MessageKind; image_url: string | null },
  userId: string,
): DesktopMessage {
  return { id: row.id, mine: row.sender_id === userId, body: row.body, createdAt: row.created_at, kind: row.kind, imageUrl: row.image_url };
}

/** Conversation de la boîte de l'enseignant (compte enseignant dans l'application). */
export type DesktopTeacherThread = {
  studentId: string;
  fullName: string | null;
  classe: string | null;
  privateLessons: boolean;
  lastBody: string | null;
  lastAt: string | null;
  unread: number;
};

export function shapeTeacherThread(thread: TeacherThread): DesktopTeacherThread {
  return {
    studentId: thread.id,
    fullName: thread.full_name,
    classe: thread.classe,
    privateLessons: thread.has_private_lessons,
    lastBody: thread.lastBody,
    lastAt: thread.lastAt,
    unread: thread.unread,
  };
}

/** En-tête du fil : l'élève, comme dans l'administration du site. */
export type DesktopStudentCard = { id: string; fullName: string | null; classe: string | null; email: string | null; privateLessons: boolean };

export function shapeStudentCard(student: InboxStudent): DesktopStudentCard {
  return {
    id: student.id,
    fullName: student.full_name,
    classe: student.classe,
    email: student.email,
    privateLessons: Boolean(student.has_private_lessons),
  };
}
