// Messagerie, côté serveur : lecture des messages avec leur type et URL signées des images.
import type { createClient } from "@/utils/supabase/server";
import { MESSAGE_IMAGE_BUCKET, messageKind, type MessageKind } from "@/lib/message-attachments";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const MESSAGE_COLUMNS = "id, sender_id, recipient_id, body, created_at, read_at, kind, attachment_path";
const LEGACY_COLUMNS = "id, sender_id, recipient_id, body, created_at, read_at";

/** Durée de validité des liens d'image (secondes). */
export const IMAGE_URL_TTL = 60 * 60;

export type MessageRow = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
  kind: MessageKind;
  attachment_path: string | null;
  image_url: string | null;
};

type RawRow = Omit<MessageRow, "kind" | "attachment_path" | "image_url"> & {
  kind?: string | null;
  attachment_path?: string | null;
};

type Result = PromiseLike<{ data: unknown; error: { code?: string } | null }>;

/**
 * Lit les messages avec kind et attachment_path. Tant que la migration 20261129 n'est pas appliquée,
 * la colonne manque (42703) : on relit alors sans, et tout reste du texte.
 */
export async function selectMessages(supabase: Supabase, build: (columns: string) => Result): Promise<MessageRow[]> {
  let { data, error } = await build(MESSAGE_COLUMNS);
  if (error?.code === "42703") ({ data, error } = await build(LEGACY_COLUMNS));
  if (error || !Array.isArray(data)) return [];
  return withImageUrls(supabase, data as RawRow[]);
}

export async function withImageUrls(supabase: Supabase, rows: RawRow[]): Promise<MessageRow[]> {
  const paths = rows
    .filter((row) => messageKind(row.kind) === "image" && row.attachment_path)
    .map((row) => row.attachment_path as string);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from(MESSAGE_IMAGE_BUCKET).createSignedUrls(paths, IMAGE_URL_TTL);
    for (const item of data || []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return rows.map((row) => {
    const kind = messageKind(row.kind);
    const path = kind === "image" ? row.attachment_path || null : null;
    return {
      ...row,
      read_at: row.read_at ?? null,
      kind,
      attachment_path: path,
      image_url: path ? urls.get(path) || null : null,
    };
  });
}

/** Lien signé d'une image tout juste déposée ; null si l'objet n'existe pas ou n'est pas lisible. */
export async function signedImageUrl(supabase: Supabase, path: string) {
  const { data, error } = await supabase.storage.from(MESSAGE_IMAGE_BUCKET).createSignedUrl(path, IMAGE_URL_TTL);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
