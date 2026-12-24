'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { detectSystem } from '@/components/apps/DesktopDownloads';
import type { DesktopRelease, DesktopSystem } from '@/lib/desktop-release';
import { AppIcon } from './AppIcon';
import { DownloadButtons, InstallGuide } from './Downloads';
import { insecable } from './insecable';
import styles from './applications.module.css';

/*
 * La tanière vue en coupe : une pièce par application, et sous elles la fiche de l'application choisie. Les pièces sont
 * des onglets ; celle qui est choisie est éclairée. Toutes les fiches sont dans le HTML (les autres en `hidden`) ;
 * /applications#terrier ouvre directement la fiche de Terrier.
 */

export type DockApplication = {
  id: string;
  name: string;
  kind: string;
  access: string;
  /** Chemin commun des fichiers de l'icône, sans la largeur ni l'extension (voir AppIcon). */
  icon: string;
  description: string;
  points: string[];
  note?: string;
  release: DesktopRelease;
  /** Date de publication déjà mise en forme, null si inconnue. */
  date: string | null;
};

function versionLabel({ release, date }: DockApplication): string {
  const name = release.versionName && !release.versionName.correctif ? ` « ${release.versionName.nom} »` : '';
  return insecable(`Version ${release.version}${name}${date ? `, publiée le ${date}` : ''}`);
}

export function ApplicationsDock({ apps }: { apps: DockApplication[] }) {
  const [selected, setSelected] = useState(apps[0].id);
  const [system, setSystem] = useState<DesktopSystem | null>(null);
  const dock = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSystem(detectSystem());
  }, []);

  // Ancre de l'adresse : choisit l'application et amène la barre à l'écran.
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!apps.some((app) => app.id === id)) return;
      setSelected(id);
      dock.current?.scrollIntoView({ block: 'start' });
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [apps]);

  const choose = (id: string) => {
    setSelected(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  // Flèches, Début et Fin passent d'une icône à l'autre, comme dans tout groupe d'onglets.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: apps.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + apps.length) % apps.length;
    choose(apps[next].id);
    document.getElementById(`${apps[next].id}-onglet`)?.focus();
  };

  return (
    <>
      <div ref={dock} className={styles.pieces} role="tablist" aria-label="Applications">
        {apps.map((app, index) => {
          const on = app.id === selected;
          return (
            <button
              key={app.id}
              id={`${app.id}-onglet`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={app.id}
              tabIndex={on ? 0 : -1}
              className={styles.piece}
              data-piece={app.id}
              onClick={() => choose(app.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <span className={styles.vue}>
                <span className={styles.mur} style={{ backgroundImage: `url("/images/applications/taniere/piece-${app.id}.webp")` }} />
                <span className={styles.lueur} />
              </span>
              <AppIcon icon={app.icon} />
              <span className={styles.enseigne}>
                <b>{app.name}</b>
                <small>{app.kind}</small>
              </span>
            </button>
          );
        })}
      </div>

      {apps.map((app) => (
        <article
          key={app.id}
          id={app.id}
          role="tabpanel"
          aria-labelledby={`${app.id}-onglet`}
          hidden={app.id !== selected}
          className={styles.app}
        >
          <div className={styles.columns}>
            <div className="min-w-0">
              <p className={styles.kind}>{app.kind}</p>
              <h2 className={styles.name}>{app.name}</h2>
              <p className={styles.meta}>
                <span>{versionLabel(app)}</span>
                <span>{app.access}</span>
              </p>
              <p className={styles.text}>{insecable(app.description)}</p>
            </div>

            <aside className={styles.downloads} aria-label={`Télécharger ${app.name}`}>
              <DownloadButtons release={app.release} system={system} name={app.name} />
              <a className={styles.details} href={app.release.pageUrl} target="_blank" rel="noreferrer">
                Détails de la version {app.release.version}
              </a>
            </aside>

            <div className="min-w-0">
              <ul className={styles.points}>
                {app.points.map((point) => (
                  <li key={point}>
                    <Check size={16} aria-hidden />
                    <span>{insecable(point)}</span>
                  </li>
                ))}
              </ul>
              {app.note ? <p className={styles.note}>{app.note}</p> : null}
            </div>
          </div>

          <InstallGuide release={app.release} system={system} />
        </article>
      ))}
    </>
  );
}
