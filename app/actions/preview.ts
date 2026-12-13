"use server";

import { cookies } from "next/headers";
import { PREVIEW_COOKIE, PREVIEW_DAYS, isPreviewCode, signPreviewToken } from "@/lib/preview-access";

/**
 * Déverrouille le parcours d'aperçu dans ce navigateur. Le code est comparé côté serveur à son empreinte ;
 * en cas d'échec, une pause ralentit les essais en série.
 */
export async function unlockPreview(code: string): Promise<{ ok: boolean }> {
  if (!isPreviewCode(code)) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { ok: false };
  }
  const token = signPreviewToken();
  if (!token) return { ok: false };
  const store = await cookies();
  store.set(PREVIEW_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PREVIEW_DAYS * 24 * 60 * 60,
  });
  return { ok: true };
}

/** Referme l'aperçu dans ce navigateur. */
export async function lockPreview(): Promise<void> {
  const store = await cookies();
  store.delete(PREVIEW_COOKIE);
}
