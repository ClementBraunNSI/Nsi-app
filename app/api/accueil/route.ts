import { NextResponse } from "next/server";
import { loadAccueil } from "@/lib/accueil-server";

export const dynamic = "force-dynamic";

/** Accueil d'un compte connecté. Demandé dès la lecture de la page, avant ses scripts (app/layout.tsx). */
export async function GET() {
  const accueil = await loadAccueil();
  return NextResponse.json(accueil, { headers: { "Cache-Control": "private, no-store" } });
}
