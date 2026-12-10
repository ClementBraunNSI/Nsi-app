// Diaporama : les diapositives en plein écran, une à la fois, avec leur transition. En mode présentateur : la
// diapositive, la suivante, les notes et le temps écoulé. Flèches, espace, Page suivante/précédente ; B : écran noir ;
// Échap : fin.

import { getCurrentWindow } from '@tauri-apps/api/window';
import { useEffect, useRef, useState } from 'react';
import { api, IN_APP } from '../commun/api';
import { DiapoDessinee } from './Diapo';
import { HAUTEUR, LARGEUR, themeDe, type Presentation } from './modele';

async function pleinEcran(actif: boolean) {
  try {
    if (IN_APP) await getCurrentWindow().setFullscreen(actif);
    else if (actif) await document.documentElement.requestFullscreen?.();
    else if (document.fullscreenElement) await document.exitFullscreen();
  } catch {
    // Plein écran refusé : le diaporama occupe quand même toute la fenêtre.
  }
}

const duree = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function Diaporama({ pres, depart, presentateur, fin }: { pres: Presentation; depart: number; presentateur: boolean; fin: (derniere: number) => void }) {
  const theme = themeDe(pres.theme);
  const [i, setI] = useState(depart);
  const [noir, setNoir] = useState(false);
  const [taille, setTaille] = useState({ l: window.innerWidth, h: window.innerHeight });
  const [debut] = useState(() => Date.now());
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const n = pres.diapos.length;
  const termine = i >= n;

  useEffect(() => {
    void pleinEcran(true);
    const redim = () => setTaille({ l: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', redim);
    const minuterie = window.setInterval(() => setMaintenant(Date.now()), 1000);
    return () => {
      window.removeEventListener('resize', redim);
      window.clearInterval(minuterie);
      void pleinEcran(false);
    };
  }, []);

  // Plein écran quitté autrement (Échap gardé par le navigateur, bouton de la fenêtre) : le diaporama se termine.
  const iRef = useRef(i);
  iRef.current = i;
  useEffect(() => {
    if (IN_APP) return;
    const sortie = () => !document.fullscreenElement && fin(Math.min(iRef.current, n - 1));
    document.addEventListener('fullscreenchange', sortie);
    return () => document.removeEventListener('fullscreenchange', sortie);
  }, [fin, n]);

  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      const suivant = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n'].includes(event.key);
      const precedent = ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p'].includes(event.key);
      if (suivant) setI((x) => Math.min(n, x + 1));
      else if (precedent) setI((x) => Math.max(0, x - 1));
      else if (event.key === 'Home') setI(0);
      else if (event.key === 'End') setI(n - 1);
      else if (event.key.toLowerCase() === 'b' || event.key === '.') setNoir((x) => !x);
      else if (event.key === 'Escape') fin(Math.min(i, n - 1));
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [n, i, fin]);

  const clic = (event: React.MouseEvent) => {
    const lien = (event.target as HTMLElement).closest('a');
    if (lien) {
      event.preventDefault();
      api.lien(lien.href);
      return;
    }
    setI((x) => Math.min(n, x + 1));
  };

  const diapo = pres.diapos[Math.min(i, n - 1)];
  const scene = (largeur: number, hauteur: number, index: number, anime: boolean) => {
    if (index >= n) return <div className="fin-diaporama">Fin du diaporama. Échap pour revenir.</div>;
    const d = pres.diapos[index];
    const echelle = Math.min(largeur / LARGEUR, hauteur / HAUTEUR);
    return (
      <div key={anime ? `${index}` : undefined} className={anime ? `transition-${d.transition}` : undefined}>
        <DiapoDessinee diapo={d} theme={theme} echelle={echelle} />
      </div>
    );
  };

  if (!presentateur)
    return (
      <div className="diaporama" onClick={clic} onContextMenu={(event) => (event.preventDefault(), setI((x) => Math.max(0, x - 1)))}>
        {noir ? null : scene(taille.l, taille.h, i, true)}
      </div>
    );

  return (
    <div className="diaporama presentateur">
      <div className="pres-courante" onClick={clic}>
        {noir ? <div className="ecran-noir">Écran noir (B pour revenir)</div> : scene(taille.l * 0.62, taille.h * 0.72, i, true)}
      </div>
      <div className="pres-cote">
        <div className="pres-infos">
          <strong>{termine ? 'Fin' : `Diapositive ${i + 1} sur ${n}`}</strong>
          <span className="chrono">{duree(maintenant - debut)}</span>
        </div>
        <div className="pres-suivante">
          <span>Ensuite</span>
          {i + 1 < n ? scene(taille.l * 0.3, taille.h * 0.3, i + 1, false) : <div className="fin-diaporama petit">Fin</div>}
        </div>
        <div className="pres-notes">
          <span>Notes</span>
          <p>{termine ? '' : diapo?.notes || 'Pas de note pour cette diapositive.'}</p>
        </div>
        <div className="pres-boutons">
          <button type="button" onClick={() => setI((x) => Math.max(0, x - 1))}>
            ← Précédente
          </button>
          <button type="button" className="primaire" onClick={() => setI((x) => Math.min(n, x + 1))}>
            Suivante →
          </button>
          <button type="button" onClick={() => setNoir((x) => !x)}>
            Écran noir
          </button>
          <button type="button" className="discret" onClick={() => fin(Math.min(i, n - 1))}>
            Terminer (Échap)
          </button>
        </div>
      </div>
    </div>
  );
}
