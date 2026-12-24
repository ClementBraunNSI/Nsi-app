'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fadeCopy } from './motion';

/**
 * Passage d'un exercice à l'autre : l'énoncé quitté s'efface, le suivant entre du côté où l'on va, et la lecture reprend
 * en haut, à l'écran comme au clavier. `start` est à appeler juste avant de changer d'exercice.
 */
export function useSheetMove() {
  const card = useRef<HTMLDivElement>(null);
  const statement = useRef<HTMLElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  /** Flèche utilisée au clavier : elle garde le focus sur l'exercice suivant. */
  const arrow = useRef<string | null>(null);
  const [move, setMove] = useState({ count: 0, direction: 1 });

  const start = (direction: number) => {
    fadeCopy(statement.current, ghost.current, direction);
    setMove((before) => ({ count: before.count + 1, direction }));
  };

  useLayoutEffect(() => {
    if (move.count === 0) return;
    if (card.current && card.current.getBoundingClientRect().top < 0) card.current.scrollIntoView({ block: 'start' });
    if (document.activeElement && document.activeElement !== document.body) return;
    const button = arrow.current && statement.current?.querySelector<HTMLElement>(`[data-fleche="${arrow.current}"]:not(:disabled)`);
    (button || statement.current)?.focus({ preventScroll: true });
    arrow.current = null;
  }, [move.count]);

  return { card, statement, ghost, arrow, move, start };
}

export type SheetStep = { name: string; go: () => void };

/** Flèches « Précédent » et « Suivant » ; `null` quand il n'y a rien d'ouvert de ce côté. */
export function SheetArrows({ previous, next, arrow }: { previous: SheetStep | null; next: SheetStep | null; arrow: RefObject<string | null> }) {
  const button = (side: 'precedent' | 'suivant', label: string, step: SheetStep | null) => (
    <button
      type="button"
      data-fleche={side}
      disabled={!step}
      aria-label={step ? `${label} : ${step.name}` : label}
      title={step ? `${label} : ${step.name}` : undefined}
      onClick={() => {
        if (!step) return;
        arrow.current = side;
        step.go();
      }}
    >
      {side === 'suivant' ? <ChevronRight size={17} aria-hidden="true" /> : <ChevronLeft size={17} aria-hidden="true" />}
    </button>
  );
  return <span className="fiche-fleches">{button('precedent', 'Précédent', previous)}{button('suivant', 'Suivant', next)}</span>;
}
