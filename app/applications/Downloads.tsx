import type { ReactNode } from 'react';
import { Download } from 'lucide-react';
import { formatSize, type DesktopRelease, type DesktopSystem } from '@/lib/desktop-release';
import { insecable } from './insecable';
import styles from './applications.module.css';

/*
 * Téléchargements et installation d'une application. Le système de l'ordinateur passe en premier et en grand ; les
 * autres restent à côté. Avant la détection, ou sur un téléphone, Windows garde la première place.
 */

const SYSTEMS: { id: DesktopSystem; label: string }[] = [
  { id: 'windows', label: 'Windows' },
  { id: 'macos', label: 'macOS' },
  { id: 'linux', label: 'Linux' },
];

type Props = { release: DesktopRelease; system: DesktopSystem | null };

export function DownloadButtons({ release, system, name }: Props & { name: string }) {
  const first = system ?? 'windows';
  const ordered = [...SYSTEMS].sort((a, b) => Number(b.id === first) - Number(a.id === first));
  return (
    <div className={styles.buttons}>
      {ordered.map(({ id, label }) => {
        const file = release.downloads.find((item) => item.system === id && item.main);
        const main = id === first;
        const content = (
          <>
            <Download size={main ? 17 : 15} aria-hidden />
            <span>{main ? `Télécharger pour ${label}` : label}</span>
            {file?.size ? <small>{formatSize(file.size)}</small> : null}
          </>
        );
        const className = `${styles.button}${main ? ` home-btn ${styles.main}` : ''}`;
        return file ? (
          <a key={id} className={className} href={file.url} download aria-label={`Télécharger ${name} pour ${label}`}>
            {content}
          </a>
        ) : (
          <span key={id} className={`${styles.button}${main ? ` ${styles.main}` : ''} ${styles.off}`} title="Pas encore publié">
            {content}
          </span>
        );
      })}
    </div>
  );
}

/** Consignes d'installation, une carte par système : le contenu de chaque carte se complète ici. */
export function InstallGuide({ release, system }: Props) {
  const deb = release.downloads.find((item) => item.system === 'linux' && !item.main);
  const steps: Record<DesktopSystem, ReactNode> = {
    windows: insecable(
      "Windows 10 et 11. Si « Windows a protégé votre ordinateur » s'affiche au premier lancement : « Informations complémentaires », puis « Exécuter quand même ».",
    ),
    macos: insecable(
      "macOS 11 ou plus récent, puces Apple et Intel. Glisser l'application dans Applications ; au premier lancement, Réglages Système, Confidentialité et sécurité, « Ouvrir quand même ».",
    ),
    linux: (
      <>
        {insecable("AppImage : la rendre exécutable (Propriétés, Autoriser l'exécution), puis l'ouvrir.")}
        {deb ? (
          <>
            {' '}
            {insecable('Debian, Ubuntu :')} <a href={deb.url} download>paquet .deb</a>.
          </>
        ) : null}
      </>
    ),
  };
  return (
    <section className={styles.install}>
      <h3>Au premier lancement</h3>
      <div>
        {SYSTEMS.map(({ id, label }) => (
          <div key={id} className={id === system ? styles.mine : undefined}>
            <h4>
              {label}
              {id === system ? <small>cet ordinateur</small> : null}
            </h4>
            <p>{steps[id]}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
