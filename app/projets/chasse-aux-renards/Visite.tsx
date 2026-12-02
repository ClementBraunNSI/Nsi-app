"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import Image from 'next/image';
import { Brush, ChevronLeft, ChevronRight, ExternalLink, Pause, Play, Search, X } from 'lucide-react';
import styles from './chasse.module.css';
import type { Piece } from './pieces';

/** Durée d'un tableau pendant la visite guidée. */
const TOUR_MS = 9000;

type VisiteProps = {
  pieces: Piece[];
  roomLabel: string;
  index: number;
  onIndexChange: (index: number) => void;
  guided: boolean;
  onClose: () => void;
  onOpenSite: (piece: Piece) => void;
  /** Le mini-site est ouvert par-dessus : la visite ne réagit plus au clavier. */
  paused: boolean;
};

export function Visite({ pieces, roomLabel, index, onIndexChange, guided, onClose, onOpenSite, paused }: VisiteProps) {
  const [playing, setPlaying] = useState(guided);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  const total = pieces.length;
  const piece = pieces[index];
  const next = pieces[(index + 1) % total];

  const go = useCallback(
    (step: number) => {
      setZoomed(false);
      onIndexChange((index + step + total) % total);
    },
    [index, total, onIndexChange]
  );

  // Visite guidée : un tableau toutes les TOUR_MS, en boucle sur la salle.
  useEffect(() => {
    if (!playing || paused) return;
    const timer = window.setTimeout(() => go(1), TOUR_MS);
    return () => window.clearTimeout(timer);
  }, [playing, paused, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused) return;
      if (e.key === 'Escape') {
        if (zoomed) setZoomed(false);
        else onClose();
      } else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose, paused, zoomed]);

  // La page derrière ne défile plus pendant la visite.
  useEffect(() => {
    const previous = document.body.style.overflow;
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      opener?.focus?.();
    };
  }, []);

  // La vignette du tableau affiché reste visible dans la frise.
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.querySelector<HTMLElement>(`[data-thumb="${index}"]`);
    if (!strip || !thumb) return;
    const left = thumb.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
    strip.scrollTo({ left: left - strip.clientWidth / 2 + thumb.offsetWidth / 2, behavior: 'smooth' });
  }, [index]);

  const moveOrigin = (e: PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setOrigin(`${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%`);
  };

  // Un appui court agrandit (loupe) ; un glissement horizontal change de tableau.
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
    if (zoomed) e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!zoomed && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
      return;
    }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      moveOrigin(e);
      setZoomed((z) => !z);
      setPlaying(false);
    }
  };

  if (!piece) return null;

  return (
    <div className={styles.visit} role="dialog" aria-modal="true" aria-label={`Visite : ${roomLabel}`}>
      <div className={styles.visitBar}>
        <div className={styles.visitRoom}>
          <small>Visite</small>
          <b>{roomLabel}</b>
        </div>
        <div className={styles.visitTools}>
          <button
            type="button"
            className={styles.ghost}
            aria-pressed={playing}
            onClick={() => setPlaying((p) => !p)}
            title="Espace"
          >
            {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            <span className={styles.ghostText}>{playing ? 'Pause' : 'Visite guidée'}</span>
          </button>
          <button ref={closeRef} type="button" className={`${styles.ghost} ${styles.isIcon}`} onClick={onClose} aria-label="Quitter la visite">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className={styles.visitMain}>
        <div className={styles.stage}>
          <button type="button" className={`${styles.navSide} ${styles.isPrev}`} onClick={() => go(-1)} aria-label="Tableau précédent">
            <ChevronLeft size={22} />
          </button>

          <figure key={piece.id} className={styles.visitPiece} data-frame={piece.frame}>
            <span className={styles.visitFrame}>
              <span
                className={`${styles.zoomBox} ${zoomed ? styles.isZoomed : ''}`}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerMove={zoomed ? moveOrigin : undefined}
                role="button"
                tabIndex={0}
                aria-label={zoomed ? 'Réduire le tableau' : 'Agrandir le tableau à la loupe'}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setZoomed((z) => !z);
                }}
              >
                <Image
                  src={piece.src}
                  alt={piece.title}
                  width={1600}
                  height={Math.round(1600 / piece.ratio)}
                  sizes="(min-width: 1024px) 70vw, 100vw"
                  priority
                  unoptimized={piece.src.endsWith('.svg')}
                  draggable={false}
                  style={{ transformOrigin: origin } as CSSProperties}
                />
              </span>
            </span>
            <figcaption className={styles.zoomHint}>
              <Search size={13} aria-hidden /> {zoomed ? 'Déplacer pour explorer, toucher pour réduire' : 'Toucher le tableau pour la loupe'}
            </figcaption>
          </figure>

          <button type="button" className={`${styles.navSide} ${styles.isNext}`} onClick={() => go(1)} aria-label="Tableau suivant">
            <ChevronRight size={22} />
          </button>

          {/* Le tableau suivant se charge pendant qu'on regarde celui-ci. */}
          {next && next.id !== piece.id && (
            <Image
              src={next.src}
              alt=""
              width={1600}
              height={Math.round(1600 / next.ratio)}
              sizes="(min-width: 1024px) 70vw, 100vw"
              loading="eager"
              unoptimized={next.src.endsWith('.svg')}
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
              aria-hidden
            />
          )}
        </div>

        <div className={styles.visitLabel} aria-live="polite">
          <p className={styles.visitEyebrow}>
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </p>
          <h2 className={styles.visitTitle}>{piece.title}</h2>
          <div className={styles.visitMeta}>
            <span className={`${styles.visitPill} ${styles.isArtist}`}>
              <Brush size={13} aria-hidden /> {piece.artist}
            </span>
            {piece.level && <span className={styles.visitPill}>{piece.level}</span>}
            <span className={styles.visitPill}>Édition {piece.edition}</span>
          </div>
          <p className={styles.visitOriginal}>{piece.original}</p>
          {piece.story && <p className={styles.visitStory}>{piece.story}</p>}
          {piece.siteUrl && (
            <button
              type="button"
              className={styles.visitSite}
              onClick={() => {
                setPlaying(false);
                onOpenSite(piece);
              }}
            >
              <ExternalLink size={15} aria-hidden /> Ouvrir le mini-site
            </button>
          )}
        </div>
      </div>

      <div ref={stripRef} className={styles.visitStrip} role="list" aria-label="Tableaux de la salle">
        {playing && !paused && (
          <span key={`${piece.id}-tour`} className={styles.progress} style={{ '--tour': `${TOUR_MS}ms` } as CSSProperties} />
        )}
        {pieces.map((p, i) => (
          <button
            key={p.id}
            type="button"
            role="listitem"
            data-thumb={i}
            className={styles.stripThumb}
            aria-current={i === index}
            aria-label={`${p.title}, ${p.artist}`}
            onClick={() => {
              setZoomed(false);
              onIndexChange(i);
            }}
          >
            <Image src={p.src} alt="" fill sizes="58px" unoptimized={p.src.endsWith('.svg')} />
          </button>
        ))}
      </div>
    </div>
  );
}
