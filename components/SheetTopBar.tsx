"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, List } from "lucide-react";
import ResourceKindIcon from "@/components/ResourceKindIcon";
import type { SheetChapter } from "@/lib/level-chapters";

/** Haut d'une fiche : retour au chapitre, liste de ses fiches, fiche précédente et suivante. */
export default function SheetTopBar({ chapter }: { chapter: SheetChapter }) {
  const { steps, index, previous, next } = chapter.position;
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="sheet-top">
      <Link href={chapter.href} className="sheet-top-back" title={`Retour au chapitre ${chapter.name}`}>
        <ChevronLeft size={16} aria-hidden />
        <span>{chapter.name}</span>
      </Link>

      {steps.length > 1 ? (
        <div
          ref={menu}
          className="sheet-menu"
          onBlur={(event) => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
          }}
        >
          <button ref={toggle} type="button" aria-expanded={open} aria-controls="fiches-du-chapitre" onClick={() => setOpen(!open)}>
            <List size={16} aria-hidden />
            Fiche {index + 1} sur {steps.length}
            <ChevronDown size={15} aria-hidden />
          </button>
          <ol id="fiches-du-chapitre" hidden={!open}>
            {steps.map((step, position) => (
              <li key={step.href}>
                <Link href={step.href} aria-current={position === index ? "page" : undefined} onClick={() => setOpen(false)}>
                  <ResourceKindIcon kind={step.kind} />
                  <span>{step.name}</span>
                  <small>{step.label}</small>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <span />
      )}

      <div className="sheet-top-steps">
        {previous ? (
          <Link href={previous.href} title={`${previous.name} : ${previous.label}`}>
            <ChevronLeft size={16} aria-hidden /> Précédente
          </Link>
        ) : null}
        {next ? (
          <Link href={next.href} title={`${next.name} : ${next.label}`}>
            Suivante <ChevronRight size={16} aria-hidden />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
