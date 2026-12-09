'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { DesktopDownloads } from '@/components/apps/DesktopDownloads';
import type { DesktopRelease } from '@/lib/desktop-release';
import { AppIcon } from './AppIcon';
import styles from './applications.module.css';

/*
 * Dock des applications : une rangée d'icônes, et sous elle la fiche de l'application choisie. La page garde la même
 * hauteur quel que soit le nombre d'applications. Toutes les fiches sont dans le HTML (les autres en `hidden`) ;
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

export function ApplicationsDock({ apps }: { apps: DockApplication[] }) {
  const [selected, setSelected] = useState(apps[0].id);
  const dock = useRef<HTMLDivElement>(null);

  // Ancre de l'adresse : choisit l'application et amène le dock à l'écran.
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
      <div ref={dock} className={styles.dock} role="tablist" aria-label="Applications">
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
              className={`${styles.dockItem}${on ? ` ${styles.dockOn}` : ''}`}
              onClick={() => choose(app.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <AppIcon icon={app.icon} size="dock" className={styles.dockIcon} />
              <span>{app.name}</span>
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
          <div className="min-w-0">
            <div className={styles.head}>
              <AppIcon icon={app.icon} size="fiche" className={styles.icon} lazy />
              <div className="min-w-0">
                <p className={styles.kind}>{app.kind}</p>
                <h2 className={styles.name}>{app.name}</h2>
                <p className={styles.meta}>
                  <span className={styles.version}>Version {app.release.version}{app.release.versionName && !app.release.versionName.correctif ? ` « ${app.release.versionName.nom} »` : ''}</span>
                  {app.date ? <span>publiée le {app.date}</span> : null}
                  <span className={styles.access}>{app.access}</span>
                </p>
              </div>
            </div>
            <p className={styles.text}>{app.description}</p>
            <ul className={styles.points}>
              {app.points.map((point) => (
                <li key={point}>
                  <Check size={16} aria-hidden />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            {app.note ? <p className={styles.note}>{app.note}</p> : null}
          </div>

          <aside className={styles.downloads} aria-label={`Télécharger ${app.name}`}>
            <p className={styles.kind}>Télécharger</p>
            <DesktopDownloads release={app.release} name={app.name}>
              <a href={app.release.pageUrl} target="_blank" rel="noreferrer">
                Détails de la version {app.release.version}
              </a>
            </DesktopDownloads>
          </aside>
        </article>
      ))}
    </>
  );
}
