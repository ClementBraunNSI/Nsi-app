"use client";

import type { Accueil } from "@/lib/accueil-server";

declare global {
  interface Window {
    /** Réponse demandée par app/layout.tsx dès la lecture de la page, avant les scripts. */
    __accueil?: Promise<Accueil | null>;
  }
}

let enCours: Promise<Accueil | null> | null = null;

function demander(): Promise<Accueil | null> {
  // Un retour sur l'onglet déclenche deux relectures à la fois : une seule part.
  enCours ??= fetch("/api/accueil", { cache: "no-store" })
    .then((reponse) => {
      if (!reponse.ok) throw new Error(`Accueil : ${reponse.status}`);
      return reponse.json() as Promise<Accueil | null>;
    })
    .finally(() => {
      enCours = null;
    });
  return enCours;
}

/** Ce que l'accueil montre à ce compte. La première lecture prend la réponse demandée d'avance, si elle est bien la sienne. */
export async function lireCompte(userId: string): Promise<Accueil | null> {
  const avance = window.__accueil;
  delete window.__accueil;
  const lue = avance ? await avance : null;
  return lue?.userId === userId ? lue : demander();
}
