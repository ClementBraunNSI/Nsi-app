'use client';

import { Fragment, useId, useRef, type ReactNode, type RefObject } from 'react';
import { BookOpen, X } from 'lucide-react';

type SheetPanelProps = {
  label: string;
  title: string;
  children: ReactNode;
  /** Pour ouvrir le panneau d'ailleurs que par son bouton. */
  panel?: RefObject<HTMLDialogElement | null>;
};

/** Rappels, présentation ou règles, dans un panneau à droite : `label` sur le bouton, `title` en haut du panneau. */
export function SheetPanel({ label, title, children, panel }: SheetPanelProps) {
  const own = useRef<HTMLDialogElement>(null);
  const dialog = panel ?? own;
  const titleId = useId();
  return (
    <>
      <button type="button" className="fiche-outil" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <BookOpen size={16} aria-hidden="true" />
        {label}
      </button>
      <dialog
        ref={dialog}
        className="fiche-rappels"
        aria-labelledby={titleId}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      >
        <div className="fiche-rappels-haut">
          <h2 id={titleId}>{title}</h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Fermer"><X size={18} aria-hidden="true" /></button>
        </div>
        <div className="fiche-rappels-texte prose prose-slate max-w-none course-prose"><Fragment key="texte">{children}</Fragment></div>
      </dialog>
    </>
  );
}
