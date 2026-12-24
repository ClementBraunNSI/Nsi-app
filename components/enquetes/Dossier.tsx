"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, Lightbulb, NotebookPen, RotateCcw } from "lucide-react";
import { insecable } from "@/app/applications/insecable";
import { follow, unfold } from "@/components/sheet/motion";
import type { Table } from "@/lib/enquetes/types";
import styles from "./Enquete.module.css";

/** Registres à fouiller : le nom et la taille de chacun ; ses colonnes se déplient d'un clic, un registre à la fois. */
export function Registers({ tables, asFiles, open, onOpen }: { tables: Table[]; asFiles: boolean; open: string | null; onOpen: (name: string | null) => void }) {
  const titleId = useId();
  const detail = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  useLayoutEffect(() => {
    if (!asked.current || !open) return;
    unfold(detail.current);
    follow(detail.current);
  }, [open]);

  return (
    <section className={styles.registres} aria-labelledby={titleId}>
      <h2 id={titleId}>Registres</h2>
      <ul>
        {tables.map((table) => {
          const shown = open === table.name;
          return (
            <li key={table.name}>
              <button
                type="button"
                aria-expanded={shown}
                onClick={() => {
                  asked.current = true;
                  onOpen(shown ? null : table.name);
                }}
              >
                <ChevronRight size={15} aria-hidden="true" />
                <code>{asFiles ? `${table.name}.csv` : table.name}</code>
                <small>{table.rows.length} ligne{table.rows.length > 1 ? "s" : ""}</small>
              </button>
              {shown && (
                <div ref={detail} className={styles.colonnes}>
                  <p>{table.description}</p>
                  <dl>
                    {table.columns.map((column) => (
                      <div key={column.name}>
                        <dt>{column.name}</dt>
                        <dd>{column.description}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type AidsProps = {
  hints: string[];
  /** Indices déjà ouverts à cette étape : ils comptent pour les succès, même masqués. */
  used: number;
  onUse: (count: number) => void;
  notes: string;
  onNotes: (value: string) => void;
  /** Emplacement des boutons « Indice » et « Carnet », hors de la partie qui défile. */
  slot: HTMLElement | null;
};

/** Indices et carnet, comme les indices et le pense-bête d'une fiche : ils s'ouvrent sous les registres. */
export function Aids({ hints, used, onUse, notes, onNotes, slot }: AidsProps) {
  const [shown, setShown] = useState(used);
  const [open, setOpen] = useState(notes.trim() !== "");
  const lastHint = useRef<HTMLElement>(null);
  const hide = useRef<HTMLButtonElement>(null);
  const note = useRef<HTMLElement>(null);
  const before = useRef({ shown: used, open });

  useLayoutEffect(() => {
    if (shown > before.current.shown) {
      unfold(lastHint.current);
      follow(lastHint.current, hide.current);
      // Le bouton « Indice suivant » vient de disparaître : le clavier passe au bouton restant.
      if (shown === hints.length) hide.current?.focus({ preventScroll: true });
    }
    if (open && !before.current.open) {
      unfold(note.current);
      follow(note.current);
      note.current?.querySelector("textarea")?.focus({ preventScroll: true });
    }
    before.current = { shown, open };
  }, [shown, open, hints.length]);

  const next = () => {
    setShown(shown + 1);
    if (shown + 1 > used) onUse(shown + 1);
  };

  return (
    <div className={`fiche-corps ${styles.aides}`}>
      {hints.slice(0, shown).map((hint, index) => (
        <section key={hint} ref={index === shown - 1 ? lastHint : undefined} className="fiche-indice">
          <h4>Indice {index + 1}</h4>
          <p>{insecable(hint)}</p>
        </section>
      ))}
      {shown > 0 && (
        <button ref={hide} type="button" className="fiche-bouton" onClick={() => setShown(0)}>
          <RotateCcw size={14} aria-hidden="true" />
          Masquer les indices
        </button>
      )}
      {open && (
        <aside ref={note} className={`fiche-note ${styles.carnet}`}>
          <textarea
            value={notes}
            onChange={(event) => onNotes(event.target.value)}
            aria-label="Carnet"
            placeholder="Pistes à garder : numéros de rapport, suspects, alibis…"
            rows={5}
          />
        </aside>
      )}
      {slot && createPortal(
        <>
          {shown < hints.length && (
            <button type="button" className="fiche-bouton is-indice" onClick={next}>
              <Lightbulb size={15} aria-hidden="true" />
              {shown ? "Indice suivant" : "Indice"}
            </button>
          )}
          <button type="button" className="fiche-bouton is-note" aria-expanded={open} onClick={() => setOpen(!open)}>
            <NotebookPen size={15} aria-hidden="true" />
            {open ? "Masquer le carnet" : "Carnet"}
          </button>
        </>,
        slot,
      )}
    </div>
  );
}
