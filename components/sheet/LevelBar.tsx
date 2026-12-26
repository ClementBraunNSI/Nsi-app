'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Check, Info, Lock } from 'lucide-react';
import { isDifficulty, levelTint, type SheetGroup } from '@/lib/exercise-sheet';
import { glide } from './motion';

/** Ce que la dernière vérification vient de changer : la barre l'anime une fois. */
export type Progress = {
  id: string;
  /** L'exercice était le dernier à faire de son niveau. */
  levelDone: boolean;
  /** Niveaux que cette réussite vient d'ouvrir. */
  opened: string[];
};

type LevelBarProps = {
  groups: SheetGroup[];
  currentId: string | null;
  done: Set<string>;
  /** Vrai quand l'avancement de l'élève est chargé. */
  ready: boolean;
  isLocked: (id: string) => boolean;
  /** Niveau à réussir d'abord, tant qu'il verrouille les autres. */
  gate: { name: string; total: number } | null;
  progress: Progress | null;
  onChoose: (id: string) => void;
  /** Aperçu de l'enseignant : ouvre tous les niveaux. */
  onOpenAll?: () => void;
  /** Nom de la barre ; par défaut, « Niveaux de la fiche » ou « Thèmes de la fiche ». */
  label?: string;
  /** Phrase en haut d'une liste qui contient un élément verrouillé, à la place de celle de `gate`. */
  lockedNote?: string;
  /** Un bouton par exercice (évaluation, défi) : celui qui n'a qu'un niveau s'ouvre au clic, sans liste. */
  direct?: boolean;
  /** Mot lu par les lecteurs d'écran pour un exercice fait ; « validé » par défaut. */
  doneWord?: string;
};

const OPEN_DELAY = 90;
const CLOSE_DELAY = 250;
const EMPTY = 'color-mix(in srgb, var(--fg) 17%, transparent)';

/**
 * Niveaux de la fiche, en barre : un segment par exercice, et la liste d'un niveau au survol, au toucher ou au clavier.
 * Même lecture que dans l'application de bureau : segment plein validé, gris à faire, vide verrouillé, noir en cours.
 */
export function LevelBar({ groups, currentId, done, ready, isLocked, gate, progress, onChoose, onOpenAll, label, lockedNote, direct = false, doneWord = 'validé' }: LevelBarProps) {
  const listId = useId();
  const barRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const haloRef = useRef<HTMLSpanElement>(null);
  const levels = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef(0);
  const touch = useRef(false);
  /** Position de la liste avant qu'elle change de niveau : elle glisse de là. */
  const listFrom = useRef<DOMRect | null>(null);
  const focusList = useRef(false);
  const marks = useRef<{ left: number; width: number; background: string; shadow: string; segment: number | null } | null>(null);

  const [open, setOpen] = useState<number | null>(null);
  // La liste garde son contenu pendant qu'elle se ferme.
  const [shown, setShown] = useState(0);

  const currentLevel = Math.max(0, groups.findIndex((group) => group.items.some((item) => item.id === currentId)));
  const tints = groups.map((_, index) => levelTint(index, groups.length) as CSSProperties);
  const listed = groups[Math.min(shown, groups.length - 1)];

  const focusFirst = () => {
    const list = listRef.current;
    (list?.querySelector<HTMLElement>('[aria-current]') ?? list?.querySelector<HTMLElement>('button:not(:disabled)'))?.focus();
  };

  const moveHalo = (button: HTMLElement | null) => {
    const halo = haloRef.current;
    if (!halo) return;
    if (!button) {
      halo.classList.remove('is-la');
      return;
    }
    const there = halo.classList.contains('is-la');
    if (!there) halo.style.transition = 'none';
    halo.style.setProperty('--nc', button.style.getPropertyValue('--nc'));
    halo.style.width = `${button.offsetWidth}px`;
    halo.style.transform = `translateX(${button.offsetLeft}px)`;
    if (!there) {
      halo.getBoundingClientRect();
      halo.style.transition = '';
    }
    halo.classList.add('is-la');
  };

  const close = () => {
    window.clearTimeout(timer.current);
    moveHalo(null);
    setOpen(null);
  };

  /** Bouton qui mène tout droit à son seul exercice. */
  const only = (index: number) => (direct && groups[index].items.length === 1 ? groups[index].items[0] : null);

  const openLevel = (index: number, focus = false) => {
    window.clearTimeout(timer.current);
    if (only(index)) {
      close();
      moveHalo(levels.current[index]);
      return;
    }
    moveHalo(levels.current[index]);
    if (open === index) {
      if (focus) focusFirst();
      return;
    }
    listFrom.current = open !== null && listRef.current ? listRef.current.getBoundingClientRect() : null;
    focusList.current = focus;
    setShown(index);
    setOpen(index);
  };


  // La liste s'ouvre sous son niveau, sans dépasser de la barre.
  useLayoutEffect(() => {
    const list = listRef.current;
    const bar = barRef.current;
    const button = open === null ? null : levels.current[open];
    if (!list || !bar || !button) return;
    const from = listFrom.current;
    listFrom.current = null;
    const host = list.parentElement!.getBoundingClientRect();
    const frame = bar.getBoundingClientRect();
    const at = button.getBoundingClientRect();
    const middle = at.left + at.width / 2;
    list.scrollTop = 0;
    list.style.setProperty('--place', `${Math.max(180, Math.round(window.innerHeight - frame.bottom - 20))}px`);
    const left = window.innerWidth < 768
      ? 0
      : Math.max(frame.left, Math.min(middle - list.offsetWidth / 2, frame.right - list.offsetWidth)) - host.left;
    list.style.left = window.innerWidth < 768 ? '' : `${left}px`;
    list.style.transformOrigin = `${middle - host.left - left}px 0`;
    const shift = from ? from.left - host.left - left : 0;
    list.style.setProperty('--dx', from ? `${Math.sign(-shift) * 18}px` : '0px');
    list.style.setProperty('--dy', from ? '0px' : '6px');
    if (from) {
      list.getAnimations().forEach((animation) => animation.cancel());
      glide(list, [
        { transform: `translateX(${shift}px)`, height: `${from.height}px`, opacity: 1 },
        { transform: 'none', height: `${list.offsetHeight}px`, opacity: 1 },
      ], 420);
    }
    if (focusList.current) focusFirst();
    focusList.current = false;
  }, [open]);

  // Repères du niveau et de l'exercice en cours : ils glissent d'un choix à l'autre.
  const placeMarks = (animate: boolean) => {
    const bar = barRef.current;
    const pill = pillRef.current;
    const level = levels.current[currentLevel];
    if (!bar || !pill || !level || !level.offsetWidth) return;
    const segment = bar.querySelector<HTMLElement>('.is-ici');
    const before = marks.current;
    const place = `translateX(${level.offsetLeft}px)`;
    pill.style.width = `${level.offsetWidth}px`;
    pill.style.transform = place;
    const look = getComputedStyle(pill);
    const segmentLeft = segment ? segment.offsetLeft + (segment.offsetParent as HTMLElement).offsetLeft : null;
    const now = { left: level.offsetLeft, width: level.offsetWidth, background: look.backgroundColor, shadow: look.boxShadow, segment: segmentLeft };
    if (animate && before) {
      if (before.left !== now.left) {
        glide(pill, [
          { transform: `translateX(${before.left}px)`, width: `${before.width}px`, backgroundColor: before.background, boxShadow: before.shadow },
          { transform: place, width: `${now.width}px`, backgroundColor: now.background, boxShadow: now.shadow },
        ], 520);
      }
      if (before.segment !== null && now.segment !== null && Math.abs(before.segment - now.segment) > 1) {
        glide(segment, [{ transform: `translateX(${before.segment - now.segment}px) skewX(-14deg)` }, { transform: 'skewX(-14deg)' }], 520);
      }
    }
    marks.current = now;
    if (bar.scrollWidth > bar.clientWidth) {
      bar.scrollTo({ left: level.offsetLeft - (bar.clientWidth - level.offsetWidth) / 2, behavior: animate && before ? 'smooth' : 'auto' });
    }
  };
  const placeRef = useRef(placeMarks);
  useLayoutEffect(() => { placeRef.current = placeMarks; });
  useLayoutEffect(() => { placeRef.current(true); }, [currentId, groups]);

  // La barre change de largeur : fenêtre, police chargée, étape de projet affichée.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const observer = new ResizeObserver(() => placeRef.current(false));
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  // Arrivée sur la fiche : l'avancement de l'élève se remplit.
  useLayoutEffect(() => {
    if (!ready) return;
    levels.current.forEach((level, index) => {
      level?.querySelectorAll('.is-fait:not(.is-ici)').forEach((segment, rank) => {
        glide(segment, [{ background: EMPTY, transform: 'skewX(-14deg) scaleY(0.4)' }, { transform: 'skewX(-14deg)' }], 420, 120 + index * 50 + rank * 20);
      });
    });
  }, [ready]);

  useEffect(() => {
    if (open === null) return;
    const outside = (event: globalThis.PointerEvent) => {
      const target = event.target as Node;
      if (!barRef.current?.contains(target) && !listRef.current?.contains(target)) close();
    };
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const hover = (event: PointerEvent, index: number) => {
    if (event.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    moveHalo(levels.current[index]);
    timer.current = window.setTimeout(() => openLevel(index), OPEN_DELAY);
  };

  const leave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(close, CLOSE_DELAY);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = listRef.current;
    const level = levels.current.indexOf(event.target as HTMLButtonElement);
    if (open === null) {
      if (event.key === 'ArrowDown' && level >= 0) {
        event.preventDefault();
        event.stopPropagation();
        openLevel(level, true);
      }
      return;
    }
    if (event.key === 'Escape') {
      event.stopPropagation();
      if (list?.contains(document.activeElement)) levels.current[open]?.focus();
      close();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const choices = [...(list?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    if (!choices.length) return;
    event.preventDefault();
    event.stopPropagation();
    const at = choices.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === 'ArrowDown' ? 1 : choices.length - (at < 0 ? 0 : 1);
    choices[(at + step) % choices.length].focus();
  };

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node) && listRef.current?.contains(event.target)) close();
  };

  const note = !listed?.items.some((item) => isLocked(item.id))
    ? null
    : lockedNote ?? (!gate
      ? null
      : listed.name === gate.name
        ? "Les exercices s'ouvrent un par un."
        : `S'ouvre quand les ${gate.total} exercices « ${gate.name} » sont validés.`);

  return (
    <div className={`fiche-barre${groups.length === 1 ? ' is-seule' : ''}${direct ? ' is-directe' : ''}`} onPointerLeave={leave} onKeyDown={onKeyDown} onBlur={onBlur}>
      <nav ref={barRef} className="fiche-niveaux" aria-label={label ?? (isDifficulty(groups[0].name) || groups.length === 1 ? 'Niveaux de la fiche' : 'Thèmes de la fiche')}>
        <span ref={haloRef} className="fiche-halo" />
        <span ref={pillRef} className="fiche-pilule" style={tints[currentLevel]} />
        {groups.map((group, index) => {
          const exercises = group.items.filter((item) => !item.reading);
          const count = exercises.filter((item) => done.has(item.id)).length;
          const closed = group.items.every((item) => isLocked(item.id));
          const opening = progress ? progress.opened.indexOf(group.name) : -1;
          return (
            <button
              key={group.name}
              ref={(element) => { levels.current[index] = element; }}
              type="button"
              className={`fiche-niveau${index === currentLevel ? ' is-ouvert' : ''}${closed ? ' is-ferme' : ''}${opening >= 0 ? ' is-ouverture' : ''}${progress?.levelDone && index === currentLevel ? ' is-termine' : ''}`}
              style={opening >= 0 ? { ...tints[index], '--d': `${780 + opening * 80}ms` } as CSSProperties : tints[index]}
              aria-current={index === currentLevel ? 'true' : undefined}
              aria-expanded={only(index) ? undefined : open === index}
              aria-controls={only(index) ? undefined : listId}
              aria-label={only(index)
                ? `${group.name}${count ? `, ${doneWord}` : ''}`
                : exercises.length ? `${group.name}, ${count} validé${count > 1 ? 's' : ''} sur ${exercises.length}${closed ? ', verrouillé' : ''}` : group.name}
              title={direct ? group.name : undefined}
              onPointerDown={(event) => { touch.current = event.pointerType !== 'mouse'; }}
              onPointerEnter={(event) => hover(event, index)}
              onClick={(event) => {
                const keyboard = event.detail === 0;
                const alone = only(index);
                if (alone) {
                  close();
                  onChoose(alone.id);
                  return;
                }
                if (!keyboard && touch.current && open === index) close();
                else openLevel(index, keyboard);
              }}
            >
              <b>
                {opening >= 0 && <Lock className="fiche-cadenas" size={13} aria-hidden="true" />}
                {closed && <Lock size={13} aria-hidden="true" />}
                {group.name}
              </b>
              <span className="fiche-segments" aria-hidden="true">
                {exercises.map((item, rank) => (
                  <i
                    key={item.id}
                    className={`${done.has(item.id) ? 'is-fait' : isLocked(item.id) ? 'is-verrou' : ''}${item.id === currentId ? ' is-ici' : ''}${progress?.id === item.id ? ' is-valide' : ''}`}
                    style={{ '--i': rank } as CSSProperties}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </nav>

      <div
        ref={listRef}
        id={listId}
        className="fiche-liste"
        style={tints[Math.min(shown, groups.length - 1)]}
        hidden={open === null}
        onPointerEnter={() => window.clearTimeout(timer.current)}
      >
        {note && (
          <div className="fiche-liste-note">
            {note}
            {onOpenAll && <button type="button" onClick={onOpenAll}>Tout ouvrir (aperçu enseignant)</button>}
          </div>
        )}
        {listed?.items.map((item, rank) => {
          const isDone = done.has(item.id);
          const locked = isLocked(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`fiche-rangee${isDone ? ' is-fait' : ''}`}
              style={{ '--i': rank } as CSSProperties}
              aria-current={item.id === currentId ? 'true' : undefined}
              disabled={locked}
              onClick={(event) => {
                if (event.detail === 0) levels.current[shown]?.focus();
                close();
                onChoose(item.id);
              }}
            >
              <small>
                {isDone ? <Check size={13} aria-hidden="true" /> : locked ? <Lock size={12} aria-hidden="true" /> : item.reading ? <Info size={14} aria-hidden="true" /> : null}
                {item.number || (!isDone && !locked && !item.reading ? '•' : null)}
              </small>
              <span>
                {item.title}
                {isDone && <span className="sr-only"> : validé</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
