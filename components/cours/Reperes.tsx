"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Liste des repères d'une partie ouverte (« Dans cette partie ») ou d'un cours d'un seul tenant (« Sommaire ») : titres,
 * notions et activités, relevés dans la page affichée. Un clic y mène, et le repère en cours de lecture est mis en avant.
 */

type Repere = { element: HTMLElement; label: string; kind: string };

const kindOf = (element: HTMLElement) => {
  if (/^H[1-4]$/.test(element.tagName)) return element.tagName.toLowerCase();
  if (element.tagName === "FIGURE") return "image";
  return element.className.match(/\bnotion-(\w+)/)?.[1] ?? "activite";
};

function labelOf(element: HTMLElement) {
  const text = element.dataset.repere ?? element.textContent ?? "";
  return text.replace(/\s+/g, " ").replace(/^\d+\s*[.)]\s+/, "").trim();
}

export default function Reperes({ title, selector, within, watch, className }: {
  title: string;
  /** Éléments à lister, cherchés dans `within` (sélecteur CSS du bloc affiché). */
  selector: string;
  within: string;
  /** Change quand une autre partie s'ouvre : la liste est relue. */
  watch?: number;
  className: string;
}) {
  const root = useRef<HTMLElement>(null);
  const [items, setItems] = useState<Repere[]>([]);
  const [current, setCurrent] = useState(-1);

  useEffect(() => {
    const scope = root.current?.closest(".course-content")?.querySelector(within);
    const found = [...(scope?.querySelectorAll<HTMLElement>(selector) ?? [])]
      // Les titres écrits dans une activité ou un encadré ne sont pas ceux du cours.
      .filter((element) => !element.parentElement?.closest("[data-repere]"))
      .map((element) => ({ element, label: labelOf(element), kind: kindOf(element) }))
      .filter((item) => item.label);
    setItems(found);
    setCurrent(-1);
    if (found.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.38;
      let index = -1;
      found.forEach((item, position) => {
        if (item.element.getBoundingClientRect().top <= line) index = position;
      });
      setCurrent(index);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, [selector, within, watch]);

  const goTo = (item: Repere) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    item.element.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    item.element.tabIndex = -1;
    item.element.focus({ preventScroll: true });
  };

  return (
    <nav ref={root} className={`cours-reperes not-prose ${className}`} aria-label={title}>
      {items.length > 1 || (items.length === 1 && className === "is-partie") ? (
        <div className="cours-reperes-liste">
          <p>{title}</p>
          <ol>
            {items.map((item, index) => (
              <li key={index}>
                <button type="button" data-genre={item.kind} aria-current={index === current ? "location" : undefined} onClick={() => goTo(item)}>
                  {item.label}
                </button>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </nav>
  );
}
