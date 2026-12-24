"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Lightbulb, RotateCcw, StickyNote } from "lucide-react";
import { follow, unfold } from "./motion";

/**
 * Aides d'un exercice dans une fiche : le pense-bête et les indices s'ouvrent sous l'énoncé, et leurs boutons
 * tiennent sur une seule rangée. `null` hors d'une fiche : <PostIt> et <Indices> gardent alors leur propre aspect.
 */
export type SheetAids = {
  /** Emplacements des boutons ; `null` avant le premier affichage dans le navigateur. */
  hintSlot: HTMLElement | null;
  noteSlot: HTMLElement | null;
  /** Le pense-bête accompagne chaque énoncé des niveaux « Pas à pas » et « Premiers pas » : il y est ouvert. */
  noteOpen: boolean;
};

export const SheetAidsContext = createContext<SheetAids | null>(null);

export function SheetHints({ items, name }: { items: ReactNode[]; name: (index: number, count: number) => string }) {
  const { hintSlot } = useContext(SheetAidsContext)!;
  const [shown, setShown] = useState(0);
  const last = useRef<HTMLElement>(null);
  const hide = useRef<HTMLButtonElement>(null);
  const before = useRef(0);
  const count = items.length;

  useLayoutEffect(() => {
    if (shown > before.current) {
      unfold(last.current);
      follow(last.current, hintSlot?.parentElement);
      // Le bouton « Pseudo-code » vient de disparaître : le clavier passe au bouton restant.
      if (shown === count) hide.current?.focus({ preventScroll: true });
    }
    before.current = shown;
  }, [shown, count, hintSlot]);

  if (count === 0) return null;
  return (
    <>
      {items.slice(0, shown).map((item, index) => (
        <section key={index} ref={index === shown - 1 ? last : undefined} className="fiche-indice">
          <h4>{name(index, count)}</h4>
          {item}
        </section>
      ))}
      {hintSlot && createPortal(
        <>
          {shown < count && (
            <button type="button" className="fiche-bouton is-indice" onClick={() => setShown(shown + 1)}>
              <Lightbulb size={15} aria-hidden="true" />
              {shown === count - 1 ? "Pseudo-code" : shown ? "Indice suivant" : "Indice"}
            </button>
          )}
          {shown > 0 && (
            <button ref={hide} type="button" className="fiche-bouton" onClick={() => setShown(0)}>
              <RotateCcw size={14} aria-hidden="true" />
              Masquer les indices
            </button>
          )}
        </>,
        hintSlot,
      )}
    </>
  );
}

export function SheetNote({ title = "Pense-bête", children }: { title?: string; children?: ReactNode }) {
  const { noteSlot, noteOpen } = useContext(SheetAidsContext)!;
  const [open, setOpen] = useState(noteOpen);
  const note = useRef<HTMLElement>(null);
  const asked = useRef(false);

  useLayoutEffect(() => {
    if (!asked.current || !open) return;
    unfold(note.current);
    follow(note.current, noteSlot?.parentElement);
  }, [open, noteSlot]);

  return (
    <>
      {open && <aside ref={note} className="fiche-note" aria-label={title}>{children}</aside>}
      {noteSlot && createPortal(
        <button type="button" className="fiche-bouton is-note" aria-expanded={open} onClick={() => { asked.current = true; setOpen(!open); }}>
          <StickyNote size={15} aria-hidden="true" />
          {open ? `Masquer le ${title.toLowerCase()}` : title}
        </button>,
        noteSlot,
      )}
    </>
  );
}
