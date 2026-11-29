"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { getAuthContext } from "@/lib/auth";
import {
  MAX_CAPTION_LENGTH,
  isImagePathFor,
  isUuid,
  normalizeCode,
  type MessageKind,
} from "@/lib/message-attachments";
import { signedImageUrl } from "@/lib/messaging-server";

export type SentMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  kind: MessageKind;
  image_url: string | null;
};

export type SendResult = { error: string | null; message?: SentMessage };

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function findTeacherId(supabase: Supabase) {
  const { data } = await supabase.from("profiles").select("id, role").in("role", ["admin", "enseignant"]);
  if (!data?.length) return null;
  return (data.find((row) => row.role === "admin") || data[0]).id as string;
}

async function studentSender() {
  const auth = await getAuthContext();
  if (!auth.user) return { ok: false as const, error: "unauthenticated" };
  if (auth.role === "invite" || auth.isElevated) return { ok: false as const, error: "forbidden" };
  const supabase = await createClient();
  const teacherId = await findTeacherId(supabase);
  if (!teacherId) return { ok: false as const, error: "no_teacher" };
  return { ok: true as const, supabase, senderId: auth.user.id, recipientId: teacherId, studentId: auth.user.id };
}

async function teacherSender(studentId: string) {
  const auth = await getAuthContext();
  if (!auth.user || !auth.isElevated) return { ok: false as const, error: "forbidden" };
  const to = String(studentId || "").trim().toLowerCase();
  if (!isUuid(to)) return { ok: false as const, error: "invalid" };
  const supabase = await createClient();
  const { data: student } = await supabase.from("profiles").select("id, role").eq("id", to).maybeSingle();
  if (!student || student.role !== "student") return { ok: false as const, error: "invalid" };
  return { ok: true as const, supabase, senderId: auth.user.id, recipientId: to, studentId: to };
}

type Sender = Extract<Awaited<ReturnType<typeof studentSender>>, { ok: true }>;

async function insertMessage(
  sender: Sender,
  row: { kind: MessageKind; body: string; attachment_path: string | null },
  imageUrl: string | null,
): Promise<SendResult> {
  const { data, error } = await sender.supabase
    .from("messages")
    .insert({ sender_id: sender.senderId, recipient_id: sender.recipientId, ...row })
    .select("id, sender_id, body, created_at")
    .single();
  if (error || !data) return { error: "save_failed" };
  revalidatePath("/espace");
  revalidatePath("/admin");
  revalidatePath("/admin/messages");
  return { error: null, message: { ...data, kind: row.kind, image_url: imageUrl } };
}

async function sendCode(sender: Sender, code: string) {
  const check = normalizeCode(code);
  if (!check.ok) return { error: check.error };
  return insertMessage(sender, { kind: "code", body: check.code, attachment_path: null }, null);
}

async function sendImage(sender: Sender, path: string, caption: string) {
  const cleanPath = String(path || "").trim();
  if (!isImagePathFor(cleanPath, sender.studentId)) return { error: "invalid" };
  const body = String(caption || "").trim();
  if (body.length > MAX_CAPTION_LENGTH) return { error: "too_long" };
  // L'objet doit exister et être lisible par l'expéditeur (RLS du bucket).
  const url = await signedImageUrl(sender.supabase, cleanPath);
  if (!url) return { error: "missing_file" };
  return insertMessage(sender, { kind: "image", body, attachment_path: cleanPath }, url);
}

export async function sendStudentCodeMessage(code: string): Promise<SendResult> {
  const sender = await studentSender();
  if (!sender.ok) return { error: sender.error };
  return sendCode(sender, code);
}

export async function sendStudentImageMessage(path: string, caption = ""): Promise<SendResult> {
  const sender = await studentSender();
  if (!sender.ok) return { error: sender.error };
  return sendImage(sender, path, caption);
}

export async function sendTeacherCodeMessage(studentId: string, code: string): Promise<SendResult> {
  const sender = await teacherSender(studentId);
  if (!sender.ok) return { error: sender.error };
  return sendCode(sender, code);
}

export async function sendTeacherImageMessage(studentId: string, path: string, caption = ""): Promise<SendResult> {
  const sender = await teacherSender(studentId);
  if (!sender.ok) return { error: sender.error };
  return sendImage(sender, path, caption);
}
