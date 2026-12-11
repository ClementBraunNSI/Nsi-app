"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { legacyDevoirsAnchor } from "@/lib/admin-nav";

/** Anciennes ancres de « Devoirs et dates » (#interros, #visio) : l'ancre n'arrive pas au serveur, on suit ici. */
export function LegacyDevoirsAnchor() {
  const router = useRouter();
  useEffect(() => {
    const target = legacyDevoirsAnchor(window.location.hash);
    if (target) router.replace(target);
  }, [router]);
  return null;
}
