"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Bloc du cours (notion, activité) animé une seule fois, quand il arrive à l'écran.
 * Rien n'est jamais caché en attendant : le bloc est visible dès le départ, et l'observateur ne fait que jouer une courte
 * animation par-dessus. Sans JavaScript, à l'impression ou si l'observateur ne se déclenche pas, le bloc est donc là.
 * `mouvement` : « lavis » étale le fond coloré d'une notion de gauche à droite, le texte ne bouge pas ;
 * « montee » fait monter une activité de quelques pixels, seulement si elle arrive en faisant défiler la page.
 */

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

type Watch = { play: () => void; first: boolean; onlyScroll: boolean };
const watched = new Map<Element, Watch>();
let observer: IntersectionObserver | null = null;

function observe(element: Element, watch: Watch) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const item = watched.get(entry.target);
        if (!item) continue;
        // Un bloc d'une partie masquée n'a pas de taille : son premier relevé attend l'ouverture de la partie.
        const measured = entry.boundingClientRect.height > 0;
        if (entry.isIntersecting) {
          watched.delete(entry.target);
          observer?.unobserve(entry.target);
          if (!(item.first && item.onlyScroll)) item.play();
        } else if (measured) item.first = false;
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  watched.set(element, watch);
  observer.observe(element);
}

function play(element: HTMLElement, movement: "lavis" | "montee") {
  if (movement === "montee") {
    element.animate([{ opacity: 0.35, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: EASE });
    return;
  }
  element.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 620, easing: EASE, pseudoElement: "::before" });
  element.querySelector(".notion-picto")?.animate([{ transform: "scale(0.55)" }, { transform: "scale(1.08)", offset: 0.7 }, { transform: "none" }], { duration: 480, easing: "ease-out" });
}

export default function Apparition({ as: Tag = "div", mouvement, className, repere, children, ...rest }: {
  as?: "div" | "aside" | "section";
  mouvement: "lavis" | "montee";
  className?: string;
  /** Nom du bloc dans la liste « Dans cette partie » (components/cours/Reperes.tsx). */
  repere?: string;
  children: ReactNode;
} & { "aria-label"?: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined" || !("animate" in element)) return;
    // Projection : le défilement va de titre en titre, une animation à chaque arrêt gênerait la lecture.
    if (element.closest(".projection-shell") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    observe(element, { play: () => play(element, mouvement), first: true, onlyScroll: mouvement === "montee" });
    return () => {
      watched.delete(element);
      observer?.unobserve(element);
    };
  }, [mouvement]);

  return (
    <Tag ref={ref as React.Ref<never>} className={className} data-repere={repere} {...rest}>
      {children}
    </Tag>
  );
}
