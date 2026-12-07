'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Projet découpé en étapes (lib/course-steps.ts) : une mini-barre collante choisit l'étape affichée.
 * Les étapes masquées restent dans la page (display: none) : un exercice commencé garde son état.
 * L'étape choisie est dans l'adresse (#etape-3), pour la retrouver après un rechargement.
 */

type StepsState = { active: number; count: number; titles: string[]; go: (index: number) => void };

const StepsContext = createContext<StepsState | null>(null);

function stepFromHash(count: number) {
  const match = window.location.hash.match(/^#etape-(\d+)$/);
  const index = match ? Number(match[1]) - 1 : 0;
  return index >= 0 && index < count ? index : 0;
}

export function Etapes({ titres, children }: { titres: string; children: React.ReactNode }) {
  const titles = titres.split('|');
  const [active, setActive] = useState(0);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActive(stepFromHash(titles.length));
    const onHash = () => setActive(stepFromHash(titles.length));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [titles.length]);

  const go = useCallback((index: number) => {
    setActive(index);
    window.history.replaceState(null, '', `#etape-${index + 1}`);
    const box = top.current;
    if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <StepsContext.Provider value={{ active, count: titles.length, titles, go }}>
      <div ref={top} className="course-steps">
        <nav className="course-steps-nav" aria-label="Étapes du projet">
          {titles.map((title, index) => (
            <button
              key={title + index}
              type="button"
              className={`course-steps-tab${index === active ? ' is-active' : ''}`}
              aria-current={index === active ? 'step' : undefined}
              onClick={() => go(index)}
            >
              {title}
            </button>
          ))}
        </nav>
        {children}
      </div>
    </StepsContext.Provider>
  );
}

export function Etape({ numero, children }: { numero: string; children: React.ReactNode }) {
  const steps = useContext(StepsContext);
  const index = Number(numero);
  if (!steps) return <>{children}</>;
  const shown = steps.active === index;
  return (
    <section className="course-step" style={shown ? undefined : { display: 'none' }} aria-hidden={!shown}>
      {children}
      <div className="course-steps-footer">
        {index > 0 ? (
          <button type="button" className="course-steps-move" onClick={() => steps.go(index - 1)}>
            <ChevronLeft size={16} aria-hidden /> {steps.titles[index - 1]}
          </button>
        ) : <span />}
        {index + 1 < steps.count ? (
          <button type="button" className="course-steps-move is-next" onClick={() => steps.go(index + 1)}>
            {steps.titles[index + 1]} <ChevronRight size={16} aria-hidden />
          </button>
        ) : <span />}
      </div>
    </section>
  );
}
