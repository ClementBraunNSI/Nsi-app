"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useClasseRacine } from "@/lib/racine";
import { saisonDuJour, suivreSaison } from "./renard/SceneAccueil";

/** Ce qui change le paysage : la période (lue dans le navigateur, la page est préparée à l'avance), la nuit, le mode calme. */
export function usePaysage() {
  const saison = useSyncExternalStore(suivreSaison, saisonDuJour, () => null);
  const nuit = useClasseRacine("dark");
  const calme = useClasseRacine("calme");
  return { saison, nuit, calme };
}

/**
 * Toute la page apparaît d'un coup : elle reste cachée (accueil.module.css) tant que `pret` est faux ou que les images
 * du premier écran ne sont pas là. Quatre secondes au plus, pour ne pas bloquer un poste sans réseau.
 * La page porte `ref={page}` et `data-arrivee={arrivee || undefined}`.
 */
export function useOuverture(pret: boolean) {
  const page = useRef<HTMLDivElement>(null);
  const [arrivee, setArrivee] = useState(false);
  useEffect(() => {
    const limite = setTimeout(() => setArrivee(true), 4000);
    return () => clearTimeout(limite);
  }, []);
  useEffect(() => {
    if (!pret) return;
    let parti = false;
    const images = [...(page.current?.querySelectorAll("img") ?? [])].filter((image) => image.getBoundingClientRect().top < window.innerHeight);
    Promise.all([document.fonts.ready, ...images.map((image) => image.decode().catch(() => undefined))]).then(() => {
      if (!parti) setArrivee(true);
    });
    return () => {
      parti = true;
    };
  }, [pret]);
  // La barre du site, cachée depuis app/layout.tsx, revient à la même image que la page.
  useLayoutEffect(() => {
    if (arrivee) document.documentElement.classList.remove("ouverture");
  }, [arrivee]);
  return { page, arrivee };
}
