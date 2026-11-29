"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/** Fenêtres ouvertes, la plus récente en dernier : Échap ne ferme que celle du dessus. */
const openDialogs: symbol[] = [];

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Largeur maximale du panneau (classe Tailwind). */
  width?: string;
  /** Visionneuse d'image : fond sombre, panneau sans cadre. */
  bare?: boolean;
};

/**
 * Fenêtre modale de la messagerie : rendue dans body, focus gardé à l'intérieur, Échap et clic à l'extérieur ferment,
 * le focus revient ensuite sur l'élément qui l'a ouverte.
 */
export function MessageDialog({ title, onClose, children, width = "max-w-md", bare = false }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const id = Symbol("dialog");
    openDialogs.push(id);
    // Écouté sur document : le focus peut sortir du panneau (bouton désactivé pendant un envoi).
    // Monaco consomme Échap quand une suggestion est ouverte : l'événement n'arrive alors pas ici.
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || openDialogs[openDialogs.length - 1] !== id) return;
      event.preventDefault();
      close.current();
    };
    document.addEventListener("keydown", onEscape);
    const opener = document.activeElement as HTMLElement | null;
    const first = panel.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel.current)?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onEscape);
      openDialogs.splice(openDialogs.indexOf(id), 1);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Tab" || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (item) => item.offsetParent !== null || item === document.activeElement,
    );
    if (items.length === 0) return;
    const firstItem = items[0];
    const lastItem = items[items.length - 1];
    if (event.shiftKey && document.activeElement === firstItem) {
      event.preventDefault();
      lastItem.focus();
    } else if (!event.shiftKey && document.activeElement === lastItem) {
      event.preventDefault();
      firstItem.focus();
    }
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center p-4 ${bare ? "bg-black/80" : "bg-black/50"}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={onKeyDown}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={
          bare
            ? "relative outline-none max-w-[95vw] max-h-[92vh] flex flex-col items-center"
            : `relative w-full ${width} max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] p-5 shadow-2xl outline-none`
        }
      >
        <div className={`flex items-center justify-between gap-3 ${bare ? "w-full mb-2" : "mb-4"}`}>
          <h2 className={`font-semibold ${bare ? "text-white text-sm" : "text-base"}`}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className={`rounded-lg p-1.5 ${bare ? "text-white/80 hover:bg-white/10" : "text-[var(--muted)] hover:bg-[var(--surface-2)]"}`}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
