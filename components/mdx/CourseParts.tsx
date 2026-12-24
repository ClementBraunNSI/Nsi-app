'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import Reperes from '@/components/cours/Reperes';

/**
 * Cours découpé en parties (lib/course-parts.ts) : un sommaire collant à gauche, une seule partie affichée.
 * Une partie n'est montée qu'une fois ouverte (un widget mesure sa taille à l'affichage), puis reste dans la
 * page masquée : un exercice commencé garde son état. La partie ouverte est dans l'adresse (#partie-3) ; les
 * parties déjà lues sont cochées, retenues dans ce navigateur. Flèches ← et → : partie précédente ou suivante.
 * `lecture` : grille de lecture (tous les niveaux sauf le parcours IAI) ; la partie ouverte glisse dans le sens choisi, et
 * ses repères s'affichent à droite sur un grand écran.
 */

type PartsState = {
  active: number;
  count: number;
  titles: string[];
  mounted: Set<number>;
  go: (index: number) => void;
  lecture: boolean;
  /** Sens du dernier changement de partie ; vide au premier affichage, qui n'est pas animé. */
  sens: '' | 'suite' | 'retour';
};

const PartsContext = createContext<PartsState | null>(null);

function partFromHash(count: number) {
  const match = window.location.hash.match(/^#partie-(\d+)$/);
  const index = match ? Number(match[1]) - 1 : 0;
  return index >= 0 && index < count ? index : 0;
}

const isSummary = (title: string) => /^à retenir/i.test(title);

function readSeen(key: string): number[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.filter((n) => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

function writeSeen(key: string, seen: Set<number>) {
  try {
    localStorage.setItem(key, JSON.stringify([...seen]));
  } catch {
    // Stockage indisponible : les coches ne sont simplement pas gardées.
  }
}

/** Saisie en cours dans un champ ou un éditeur : les flèches lui appartiennent. */
function typing(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el || el === document.body) return false;
  return Boolean(el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], .monaco-editor, .cm-editor, [role="slider"], [role="tablist"]'));
}

export function CoursParties({ titres, lecture = false, children }: { titres: string; lecture?: boolean; children: React.ReactNode }) {
  const titles = titres.split('|');
  const count = titles.length;
  const [active, setActive] = useState(0);
  const [mounted, setMounted] = useState<Set<number>>(() => new Set([0]));
  const [seen, setSeen] = useState<Set<number>>(() => new Set());
  const [menuOpen, setMenuOpen] = useState(false);
  const [sens, setSens] = useState<PartsState['sens']>('');
  const top = useRef<HTMLDivElement>(null);
  const storageKey = useRef('');

  const show = useCallback((index: number) => {
    setActive(index);
    setMounted((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
    setSeen((prev) => {
      if (prev.has(index)) return prev;
      const next = new Set(prev).add(index);
      if (storageKey.current) writeSeen(storageKey.current, next);
      return next;
    });
  }, []);

  useEffect(() => {
    storageKey.current = `parties-lues:${window.location.pathname}`;
    setSeen(new Set(readSeen(storageKey.current).filter((n) => n < count)));
    show(partFromHash(count));
    const onHash = () => show(partFromHash(count));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [count, show]);

  const go = useCallback(
    (index: number) => {
      if (index < 0 || index >= count) return;
      setSens(index < active ? 'retour' : 'suite');
      show(index);
      setMenuOpen(false);
      window.history.replaceState(null, '', `#partie-${index + 1}`);
      const box = top.current;
      if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [active, count, show],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || typing(event.target) || document.querySelector('dialog[open]')) return;
      if (event.key === 'ArrowRight') go(active + 1);
      else if (event.key === 'ArrowLeft') go(active - 1);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, go]);

  // Long cours : la partie ouverte reste visible dans le sommaire, qui défile seul.
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = panel.current;
    const link = lecture ? box?.querySelector<HTMLElement>('.cours-parties-lien.is-active') : null;
    if (!box || !link || box.scrollHeight <= box.clientHeight) return;
    const top = link.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    if (top < box.scrollTop + 40 || top > box.scrollTop + box.clientHeight - 90) box.scrollTo({ top: top - box.clientHeight / 2 });
  }, [active, lecture, menuOpen]);

  const done = Math.min(Math.max(seen.size, 1), count);
  const percent = Math.round((done / count) * 100);

  const list = (
    <ol className="cours-parties-liste">
      {titles.map((title, index) => {
        const state = index === active ? 'is-active' : seen.has(index) ? 'is-seen' : '';
        return (
          <li key={title + index}>
            <button type="button" className={`cours-parties-lien ${state}`} aria-current={index === active ? 'step' : undefined} onClick={() => go(index)}>
              <span className="cours-parties-puce" aria-hidden>
                {isSummary(title) ? <Bookmark size={13} /> : seen.has(index) && index !== active ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              <span className="cours-parties-nom">{title}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  return (
    <PartsContext.Provider value={{ active, count, titles, mounted, go, lecture, sens }}>
      <div ref={top} className="cours-parties">
        <nav className="cours-parties-sommaire not-prose" aria-label="Sommaire du cours">
          <button type="button" className="cours-parties-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            <span className="cours-parties-menu-num">
              {active + 1} / {count}
            </span>
            <span className="cours-parties-menu-titre">{titles[active]}</span>
            <ChevronDown size={16} aria-hidden />
          </button>
          <div ref={panel} className={`cours-parties-panneau${menuOpen ? ' is-open' : ''}`}>
            <p className="cours-parties-entete">Sommaire</p>
            {list}
            <div className="cours-parties-progression" aria-label={`${done} parties lues sur ${count}`}>
              <div className="cours-parties-barre">
                <span style={{ width: `${percent}%` }} />
              </div>
              <span>
                {done} / {count} parties lues
              </span>
            </div>
          </div>
        </nav>
        <div className="cours-parties-contenu">{children}</div>
        {lecture ? (
          <Reperes className="is-partie" title="Dans cette partie" within=".cours-partie:not([aria-hidden='true'])" selector="h3, [data-repere]" watch={active} />
        ) : null}
      </div>
    </PartsContext.Provider>
  );
}

function Rang({ index, count }: { index: number; count: number }) {
  return (
    <p className="cours-partie-rang">
      Partie {index + 1} sur {count}
    </p>
  );
}

/** Grille de lecture : le rang se place entre l'introduction et le titre de la partie (lib/course-parts.ts). */
export function RangPartie({ numero }: { numero: string }) {
  const parts = useContext(PartsContext);
  return parts ? <Rang index={Number(numero)} count={parts.count} /> : null;
}

export function Partie({ numero, children }: { numero: string; children: React.ReactNode }) {
  const parts = useContext(PartsContext);
  const index = Number(numero);
  if (!parts) return <>{children}</>;
  if (!parts.mounted.has(index)) return null;
  const shown = parts.active === index;
  return (
    <section
      className={`cours-partie${parts.lecture && shown && parts.sens ? ` is-${parts.sens}` : ''}`}
      style={shown ? undefined : { display: 'none' }}
      aria-hidden={!shown}
    >
      {parts.lecture ? null : <Rang index={index} count={parts.count} />}
      {children}
      {/* La dernière partie se termine par la navigation entre fiches (<FinCours />) : pas de pied. */}
      {index + 1 < parts.count ? (
        <div className="cours-partie-pied">
          {index > 0 ? (
            <button type="button" className="cours-partie-bouton" onClick={() => parts.go(index - 1)}>
              <ChevronLeft size={18} aria-hidden />
              <span>
                <small>Partie précédente</small>
                {parts.titles[index - 1]}
              </span>
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="cours-partie-bouton is-next" onClick={() => parts.go(index + 1)}>
            <span>
              <small>Partie suivante</small>
              {parts.titles[index + 1]}
            </span>
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      ) : null}
    </section>
  );
}
