"use client";

import { useSyncExternalStore } from "react";

/** Réglages de lecture gardés sur l'appareil : une classe sur <html> par réglage, `""` pour le réglage de départ. */
export const CONFORT = {
  taille: { cle: "tailleTexte", classes: ["texte-grand", "texte-tres-grand"] },
  fond: { cle: "fondPage", classes: ["fond-jaune", "fond-bleu", "fond-vert"] },
  calme: { cle: "modeCalme", classes: ["calme"] },
} as const;

export type Confort = keyof typeof CONFORT;

function poser(confort: Confort, classe: string) {
  const { classes } = CONFORT[confort];
  document.documentElement.classList.remove(...classes);
  if ((classes as readonly string[]).includes(classe)) document.documentElement.classList.add(classe);
}

export function choisirConfort(confort: Confort, classe: string) {
  poser(confort, classe);
  localStorage.setItem(CONFORT[confort].cle, classe);
}

/** Au chargement de la page : remet les réglages choisis la dernière fois. */
export function reprendreConfort() {
  for (const confort of Object.keys(CONFORT) as Confort[]) poser(confort, localStorage.getItem(CONFORT[confort].cle) ?? "");
}

function suivreRacine(prevenir: () => void) {
  const observateur = new MutationObserver(prevenir);
  observateur.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observateur.disconnect();
}

/** Présence d'une classe sur <html> (thème sombre, mode calme…), suivie en direct. */
export function useClasseRacine(classe: string) {
  return useSyncExternalStore(suivreRacine, () => document.documentElement.classList.contains(classe), () => false);
}

/** Classe retenue pour un réglage, `""` au départ. */
export function useConfort(confort: Confort) {
  return useSyncExternalStore(
    suivreRacine,
    () => CONFORT[confort].classes.find((classe) => document.documentElement.classList.contains(classe)) ?? "",
    () => "",
  );
}
