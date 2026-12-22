import styles from './applications.module.css';

/*
 * Bannière de la page : le renard devant sa tanière, avec les objets des applications. Deux dessins superposables, de
 * jour et de nuit, posés sur un ciel et un sol unis (.scene) qui prolongent leurs bords ; celui de nuit n'est chargé
 * qu'en thème sombre (`lazy` et caché).
 */

const WIDTHS = [1024, 1536, 2048, 3061];

// Largeur affichée : 7/3 de --scene-h (applications.module.css).
const SIZES = '(max-width: 1023px) min(180vw, 890px), clamp(820px, min(84vw, 131vh), 1780px)';

function Drawing({ theme, className }: { theme: 'jour' | 'nuit'; className: string }) {
  const src = `/images/applications/banniere-${theme}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fichiers déjà préparés en plusieurs largeurs
    <img
      src={`${src}-1536.webp`}
      srcSet={WIDTHS.map((width) => `${src}-${width}.webp ${width}w`).join(', ')}
      sizes={SIZES}
      width={3061}
      height={1312}
      alt=""
      className={`${styles.drawing} ${className}`}
      loading={theme === 'jour' ? 'eager' : 'lazy'}
      fetchPriority={theme === 'jour' ? 'high' : 'auto'}
      decoding="async"
    />
  );
}

export function Banner() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <Drawing theme="jour" className={styles.day} />
      <Drawing theme="nuit" className={styles.night} />
    </div>
  );
}
