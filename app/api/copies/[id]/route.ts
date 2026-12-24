import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { COPY_BUCKET } from "@/lib/student-copies";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

/** Ouvre une copie scannée : l'adresse signée ne dure qu'une minute, et la base vérifie à qui est la copie. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await getAuthContext();
  const refused = new NextResponse("Copie introuvable.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  if (!auth.user || !/^[0-9a-f-]{36}$/i.test(id)) return refused;
  const supabase = await createClient();
  let path: string | null = null;
  if (auth.isElevated) {
    const { data } = await supabase.from("student_copies").select("file_path").eq("id", id).maybeSingle();
    path = data?.file_path ?? null;
  } else {
    const { data } = await supabase.rpc("copies_mine");
    path = ((data ?? []) as { id: string; file_path: string | null }[]).find((copy) => copy.id === id)?.file_path ?? null;
  }
  if (!path) return refused;
  const { data } = await supabase.storage.from(COPY_BUCKET).createSignedUrl(path, 60);
  if (!data?.signedUrl) return refused;
  const response = NextResponse.redirect(data.signedUrl);
  response.headers.set("cache-control", "private, no-store");
  return response;
}
