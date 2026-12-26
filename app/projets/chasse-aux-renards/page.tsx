"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from '@/components/Lien';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import { Box, ChevronLeft, ExternalLink, Globe, LayoutGrid, Palette, Play, X } from 'lucide-react';
import styles from './chasse.module.css';
// Les styles du musée 3D sont chargés avec la page : laissés au seul composant chargé à la demande,
// le serveur de dev les perdait au rechargement à chaud et les commandes s'affichaient sans mise en page.
import './musee3d.module.css';
import { ROOMS, type Piece } from './pieces';
import { Visite } from './Visite';

// three.js n'est chargé qu'au navigateur, avec la salle 3D.
const Musee3D = dynamic(() => import('./Musee3D'), {
  ssr: false,
  loading: () => <div className={styles.museeLoading}>Ouverture du musée…</div>,
});

const TOTAL_PIECES = ROOMS.reduce((sum, room) => sum + room.pieces.length, 0);
const TOTAL_SITES = ROOMS.reduce((sum, room) => sum + room.pieces.filter((p) => p.siteUrl).length, 0);

function roomLabel(room: (typeof ROOMS)[number]) {
  return `Salle ${room.number} · ${room.name}, édition ${room.edition}`;
}

export default function ChasseAuxRenards() {
  const [roomId, setRoomId] = useState(ROOMS[0].id);
  const [visit, setVisit] = useState<{ index: number; guided: boolean } | null>(null);
  const [site, setSite] = useState<Piece | null>(null);
  const [mounted, setMounted] = useState(false);

  const room = useMemo(() => ROOMS.find((r) => r.id === roomId) ?? ROOMS[0], [roomId]);

  // Lien direct vers une œuvre : /projets/chasse-aux-renards#2025-3 ouvre la visite sur ce tableau.
  useEffect(() => {
    setMounted(true);
    const openFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      for (const r of ROOMS) {
        const index = r.pieces.findIndex((p) => p.id === id);
        if (index >= 0) {
          setRoomId(r.id);
          setVisit({ index, guided: false });
          return;
        }
      }
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const piece = visit ? room.pieces[visit.index] : null;
    const url = `${window.location.pathname}${window.location.search}${piece ? `#${piece.id}` : ''}`;
    window.history.replaceState(window.history.state, '', url);
  }, [visit, room, mounted]);

  useEffect(() => {
    if (!site) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSite(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [site]);

  const openVisit = (index: number, guided = false) => setVisit({ index, guided });
  const closeVisit = useCallback(() => setVisit(null), []);
  const changeIndex = useCallback((index: number) => setVisit((v) => (v ? { ...v, index } : v)), []);

  const enterMuseum = () => {
    const museum = document.getElementById('musee');
    museum?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    museum?.querySelector<HTMLElement>('[role="application"]')?.focus({ preventScroll: true });
  };

  const scrollToWall = () => {
    document.getElementById('salle')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={`${styles.page} font-sans selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]`}>
      <div className={styles.wrap}>
        {/* Pas de <header> : en thème sombre, globals.css donne un fond à tous les header. */}
        <div className={styles.hero}>
          <div>
            <Link href="/projets" className={styles.back}>
              <ChevronLeft size={16} aria-hidden /> Projets
            </Link>
            <div>
              <span className={styles.chip}>
                <Palette size={14} aria-hidden /> Le musée des élèves
              </span>
            </div>
            <h1 className={styles.title}>
              Chasse aux <em>Ren&apos;Arts</em>
            </h1>
            <p className={styles.lead}>
              Les grands classiques de l&apos;art revisités par les élèves : un renard s&apos;est glissé dans chaque
              tableau, et chaque tableau a sa légende.
            </p>
            <div className={styles.ctas}>
              <button type="button" className={styles.primary} onClick={enterMuseum}>
                <Box size={17} aria-hidden /> Entrer dans le musée
              </button>
              <button type="button" className={styles.secondary} onClick={scrollToWall}>
                <LayoutGrid size={17} aria-hidden /> Voir tous les tableaux
              </button>
            </div>
            <div className={styles.stats}>
              <div>
                <b>{TOTAL_PIECES}</b>
                <span>tableaux exposés</span>
              </div>
              <div>
                <b>{ROOMS.length}</b>
                <span>salles</span>
              </div>
              <div>
                <b>{TOTAL_SITES}</b>
                <span>mini-sites d&apos;élèves</span>
              </div>
            </div>
          </div>
        </div>

        <div id="musee" className={styles.musee}>
          <Musee3D room={room} rooms={ROOMS} onRoomChange={setRoomId} onOpenSite={setSite} />
        </div>

        <h2 className={styles.sectionTitle}>Tous les tableaux</h2>
        <div id="salle" className={styles.rooms} role="group" aria-label="Salles du musée" style={{ scrollMarginTop: 'calc(var(--sticky-top, 0px) + 1rem)' }}>
          {ROOMS.map((r) => (
            <button key={r.id} type="button" className={styles.room} aria-pressed={r.id === room.id} onClick={() => setRoomId(r.id)}>
              <span className={styles.roomNumber}>{r.number}</span>
              <span className={styles.roomText}>
                <small>Édition {r.edition}</small>
                <b>{r.name}</b>
              </span>
              <span className={styles.roomCount}>{r.pieces.length}</span>
            </button>
          ))}
        </div>

        <div className={styles.roomHead}>
          <div>
            <h2>
              Salle {room.number} · {room.name}
            </h2>
            <p>{room.intro}</p>
          </div>
          {room.pieces.length > 0 && (
            <button type="button" className={styles.secondary} onClick={() => openVisit(0, true)}>
              <Play size={16} aria-hidden /> Visite guidée de la salle
            </button>
          )}
        </div>
      </div>

      <section className={styles.wall} aria-label={roomLabel(room)}>
        {room.pieces.length === 0 ? (
          <div className={styles.empty}>
            <Image src="/images/accueil/lieux/icone-renarts.webp" alt="" width={256} height={256} />
            <b>Cette salle ouvre bientôt</b>
            <p>Les tableaux seront accrochés dès qu&apos;ils seront prêts.</p>
          </div>
        ) : (
          <ul key={room.id} className={styles.hangs}>
            {room.pieces.map((piece, i) => (
              <li
                key={piece.id}
                className={styles.hang}
                data-frame={piece.frame}
                style={{ '--r': piece.ratio, '--i': i } as CSSProperties}
              >
                <button
                  type="button"
                  className={styles.hangButton}
                  onClick={() => openVisit(i)}
                  aria-label={`${piece.title}, ${piece.artist}. Ouvrir dans la visite`}
                >
                  <span className={styles.frame}>
                    <span className={styles.matte}>
                      <span className={styles.canvas}>
                        <Image
                          src={piece.src}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 28vw, (min-width: 640px) 40vw, 50vw"
                          unoptimized={piece.src.endsWith('.svg')}
                        />
                      </span>
                    </span>
                  </span>
                  <span className={styles.cartel}>
                    <b>{piece.title}</b>
                    <span>
                      {piece.artist}
                      {piece.siteUrl && <Globe size={12} aria-label="avec mini-site" />}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {mounted &&
        visit &&
        createPortal(
          <Visite
            pieces={room.pieces}
            roomLabel={roomLabel(room)}
            index={visit.index}
            onIndexChange={changeIndex}
            guided={visit.guided}
            onClose={closeVisit}
            onOpenSite={setSite}
            paused={site !== null}
          />,
          document.body
        )}

      {mounted &&
        site?.siteUrl &&
        createPortal(
          <div className={styles.site} role="dialog" aria-modal="true" aria-label={`Mini-site : ${site.title}`}>
            <div className={styles.visitBar}>
              <div className={styles.visitRoom}>
                <small>Mini-site de {site.artist}</small>
                <b>{site.title}</b>
              </div>
              <div className={styles.visitTools}>
                <a href={site.siteUrl} target="_blank" rel="noopener noreferrer" className={styles.ghost}>
                  <ExternalLink size={15} aria-hidden />
                  <span className={styles.ghostText}>Nouvel onglet</span>
                </a>
                <button type="button" className={`${styles.ghost} ${styles.isIcon}`} onClick={() => setSite(null)} aria-label="Fermer le mini-site">
                  <X size={20} />
                </button>
              </div>
            </div>
            <iframe title={`Mini-site de ${site.artist}`} src={site.siteUrl} />
          </div>,
          document.body
        )}
    </div>
  );
}
