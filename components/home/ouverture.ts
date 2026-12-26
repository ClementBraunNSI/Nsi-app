"use client";

import { use, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useClasseRacine } from "@/lib/racine";
import { preparerScene, saisonDuJour, suivreSaison } from "./renard/SceneAccueil";

/** Ce qui change le paysage : la période (lue dans le navigateur, la page est préparée à l'avance), la nuit, le mode calme. */
export function usePaysage() {
  const saison = useSyncExternalStore(suivreSaison, saisonDuJour, () => null);
  const nuit = useClasseRacine("dark");
  const calme = useClasseRacine("calme");
  return { saison, nuit, calme };
}

/** Une seconde et demie au plus : au-delà, la page vient avec ce qu'elle a. */
const PATIENCE = 1500;
const preparations = new Map<string, Promise<unknown>>();

/**
 * Page à paysage ouverte depuis une autre page du site : elle ne se met en route qu'une fois son décor et ses données prêts.
 * React garde l'ancienne page jusque-là, puis la nouvelle arrive déjà complète (components/layout/FluidNavigation.tsx).
 * Sans effet à la première ouverture du site, où c'est useOuverture qui fait attendre.
 */
export function useArrivee(page: string, preparer: () => Promise<unknown> = async () => undefined) {
  // Décidé au montage : un clic qui quitte la page ne doit pas la remettre en attente.
  const [depuisLeSite] = useState(() => typeof document !== "undefined" && Boolean(document.documentElement.dataset.passage));
  if (depuisLeSite) {
    let prete = preparations.get(page);
    if (!prete) {
      prete = Promise.race([Promise.allSettled([preparerScene(), preparer()]), new Promise((resolve) => setTimeout(resolve, PATIENCE))]);
      preparations.set(page, prete);
    }
    use(prete);
  }
  useEffect(() => {
    // La prochaine arrivée se prépare à neuf : le compte ou la période ont pu changer.
    const attente = setTimeout(() => preparations.delete(page), PATIENCE);
    return () => clearTimeout(attente);
  }, [page]);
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
