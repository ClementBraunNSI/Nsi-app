// Fenêtre flottante dans l'espace de travail : déplacée par sa barre de titre, redimensionnée par son coin,
// mise au premier plan au clic. Les bureaux des machines, les logiciels et les échanges de données s'y ouvrent.

import { useRef, type ReactNode } from 'react';
import { IconeFermer } from '../icons';

export type Cadre = { x: number; y: number; l: number; h: number };

type Props = {
  titre: string;
  icone?: string;
  cadre: Cadre;
  z: number;
  premierPlan: boolean;
  rembourre?: boolean;
  onCadre: (cadre: Cadre) => void;
  onFocus: () => void;
  onFermer: () => void;
  children: ReactNode;
};

export function Fenetre({ titre, icone, cadre, z, premierPlan, rembourre, onCadre, onFocus, onFermer, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const glisser = (event: React.PointerEvent, mode: 'deplacer' | 'redimensionner') => {
    if (event.button !== 0) return;
    if (mode === 'deplacer' && (event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    onFocus();
    const depart = { x: event.clientX, y: event.clientY, cadre };
    const parent = ref.current?.parentElement?.getBoundingClientRect();
    const bouger = (e: PointerEvent) => {
      const dx = e.clientX - depart.x;
      const dy = e.clientY - depart.y;
      if (mode === 'deplacer') {
        const maxX = (parent?.width ?? 2000) - 80;
        const maxY = (parent?.height ?? 2000) - 30;
        onCadre({ ...depart.cadre, x: Math.min(maxX, Math.max(-depart.cadre.l + 80, depart.cadre.x + dx)), y: Math.min(maxY, Math.max(0, depart.cadre.y + dy)) });
      } else {
        onCadre({ ...depart.cadre, l: Math.max(300, depart.cadre.l + dx), h: Math.max(160, depart.cadre.h + dy) });
      }
    };
    const finir = () => {
      window.removeEventListener('pointermove', bouger);
      window.removeEventListener('pointerup', finir);
    };
    window.addEventListener('pointermove', bouger);
    window.addEventListener('pointerup', finir);
  };

  return (
    <div
      ref={ref}
      className={`fenetre${premierPlan ? ' au-premier-plan' : ''}`}
      style={{ left: cadre.x, top: cadre.y, width: cadre.l, height: cadre.h, zIndex: z }}
      onPointerDown={onFocus}
      role="dialog"
      aria-label={titre}
    >
      <div className="fenetre-titre" onPointerDown={(e) => glisser(e, 'deplacer')}>
        {icone && <img src={icone} alt="" />}
        <span>{titre}</span>
        <button className="discret icone" onClick={onFermer} title="Fermer" aria-label="Fermer">
          <IconeFermer />
        </button>
      </div>
      <div className={`fenetre-corps${rembourre ? ' rembourre' : ''}`}>{children}</div>
      <div className="redimension" onPointerDown={(e) => glisser(e, 'redimensionner')} />
    </div>
  );
}

/** Boîte de dialogue modale (réglages DHCP, nombre d'interfaces…). */
export function Dialogue({
  titre,
  largeur,
  onFermer,
  pied,
  children,
}: {
  titre: string;
  largeur?: 'etroit' | 'large';
  onFermer: () => void;
  pied?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="voile" onPointerDown={(e) => e.target === e.currentTarget && onFermer()}>
      <div className={`dialogue${largeur ? ` ${largeur}` : ''}`} role="dialog" aria-label={titre} onKeyDown={(e) => e.key === 'Escape' && onFermer()}>
        <div className="dialogue-tete">
          <h2>{titre}</h2>
          <button className="discret icone" onClick={onFermer} aria-label="Fermer">
            <IconeFermer />
          </button>
        </div>
        <div className="dialogue-corps">{children}</div>
        {pied && <div className="dialogue-pied">{pied}</div>}
      </div>
    </div>
  );
}
