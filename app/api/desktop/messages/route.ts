import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { desktopAuth, desktopError, DESKTOP_HEADERS } from '@/lib/desktop-auth';
import { checkOutgoing, shapeMessage } from '@/lib/desktop-messages';
import { selectMessages, signedImageUrl, withImageUrls } from '@/lib/messaging-server';

/*
 * Application de bureau : messagerie de l'élève avec l'enseignant, comme dans l'espace élève du site.
 * Tout passe par le jeton de l'élève : les règles RLS de Supabase décident de ce qui se lit et s'écrit.
 * GET : les 50 derniers messages (et les messages reçus sont marqués lus). POST : envoi d'un texte, d'un code
 * ou d'une image que l'application a déjà déposée dans le dossier de l'élève du bucket message-images.
 */

export const dynamic = 'force-dynamic';

type Supabase = Parameters<typeof selectMessages>[0];

async function teacherId(supabase: SupabaseClient) {
  const { data } = await supabase.from('profiles').select('id, role').in('role', ['admin', 'enseignant']);
  if (!data?.length) return null;
  return String((data.find((row) => row.role === 'admin') || data[0]).id);
}

export async function GET(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth, supabase } = session;
  if (auth.role !== 'student') {
    return Response.json({ available: false, reason: auth.isElevated ? 'teacher' : 'guest', messages: [] }, { headers: DESKTOP_HEADERS });
  }
  const teacher = await teacherId(supabase);
  if (!teacher) return Response.json({ available: false, reason: 'no_teacher', messages: [] }, { headers: DESKTOP_HEADERS });

  const userId = auth.user.id;
  const client = supabase as unknown as Supabase;
  const rows = await selectMessages(client, (columns) =>
    supabase
      .from('messages')
      .select(columns)
      .or(`and(sender_id.eq.${userId},recipient_id.eq.${teacher}),and(sender_id.eq.${teacher},recipient_id.eq.${userId})`)
      .order('created_at', { ascending: false })
      .limit(50),
  );
  await supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('recipient_id', userId).is('read_at', null);

  return Response.json(
    { available: true, messages: rows.reverse().map((row) => shapeMessage(row, userId)) },
    { headers: DESKTOP_HEADERS },
  );
}

export async function POST(request: Request) {
  const session = await desktopAuth(request);
  if (typeof session === 'string') return desktopError(session);
  const { auth, supabase } = session;
  if (auth.role !== 'student') return desktopError('forbidden');

  const input = await request.json().catch(() => null);
  const check = checkOutgoing(input, auth.user.id);
  if (!check.ok) return Response.json({ error: check.error }, { status: 400, headers: DESKTOP_HEADERS });

  const teacher = await teacherId(supabase);
  if (!teacher) return Response.json({ error: 'no_teacher' }, { status: 409, headers: DESKTOP_HEADERS });

  const client = supabase as unknown as Supabase;
  if (check.row.kind === 'image' && check.row.attachment_path) {
    // L'image doit exister et être lisible par l'élève (règles du bucket), comme sur le site.
    if (!(await signedImageUrl(client, check.row.attachment_path))) {
      return Response.json({ error: 'missing_file' }, { status: 400, headers: DESKTOP_HEADERS });
    }
  }

  const { data, error } = await supabase
    .from('messages')
    .insert({ sender_id: auth.user.id, recipient_id: teacher, ...check.row })
    .select('id, sender_id, recipient_id, body, created_at, read_at, kind, attachment_path')
    .single();
  if (error || !data) return Response.json({ error: 'save_failed' }, { status: 500, headers: DESKTOP_HEADERS });
  // Comme sur le site : l'espace élève et la boîte de l'enseignant affichent le nouveau message.
  revalidatePath('/espace');
  revalidatePath('/admin');
  revalidatePath('/admin/messages');

  const [row] = await withImageUrls(client, [data]);
  return Response.json({ message: shapeMessage(row, auth.user.id) }, { headers: DESKTOP_HEADERS });
}
