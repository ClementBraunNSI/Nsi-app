import { Fougere, Herbe, Sapins, type Arbre } from './decor';
import { RenardAssis, RenardsEndormis } from './renards';
import styles from './about.module.css';

/*
 * L'en-tête : la lisière d'une forêt, un grand renard assis devant l'astre. Le paysage est une image, de jour et de nuit
 * (public/images/a-propos), deux dessins superposables ; celui de nuit n'est chargé qu'en thème sombre (`lazy` et caché).
 * Le renard de l'illustrateur est posé par-dessus en vectoriel : il reste net et s'anime. Les deux partagent le même
 * repère, 3000 × 960, calé en bas à droite à la hauteur --scene-h (about.module.css) : l'image y va de 317 à 2768.
 */

const LARGEURS = [1024, 1536, 2048, 3061];

// Largeur affichée : 2,5531 fois --scene-h.
const TAILLES = '(max-width: 767px) 1175px, (max-width: 1023px) 1277px, max(100vw, min(138vw, 2222px))';

function Foret({ theme, className }: { theme: 'jour' | 'nuit'; className: string }) {
  const src = `/images/a-propos/lisiere-${theme}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fichiers déjà préparés en plusieurs largeurs
    <img
      src={`${src}-1536.webp`}
      srcSet={LARGEURS.map((largeur) => `${src}-${largeur}.webp ${largeur}w`).join(', ')}
      sizes={TAILLES}
      width={3061}
      height={1312}
      alt=""
      className={`${styles.foret} ${className}`}
      loading={theme === 'jour' ? 'eager' : 'lazy'}
      fetchPriority={theme === 'jour' ? 'high' : 'auto'}
      decoding="async"
    />
  );
}

export function Lisiere() {
  return (
    <div className={styles.scene} role="img" aria-label="Un renard assis à la lisière d'une forêt">
      <Foret theme="jour" className={styles.jour} />
      <Foret theme="nuit" className={styles.nuit} />
      <svg viewBox="0 0 3000 960" className={styles.lisiere} aria-hidden="true">
        <ellipse cx={2062} cy={812} rx={236} ry={11} fill="var(--ombre)" />
        <g transform="translate(2370 349) scale(-0.89 0.89)">
          <RenardAssis />
        </g>
        {/* Le bas du dessin rejoint la partie suivante, de la même couleur. */}
        <path d="M-3000 938H300L820 944L1240 951L1700 941L2140 949L2560 938L3000 946H6000V962H-3000Z" fill="var(--bois)" />
      </svg>
    </div>
  );
}

/** Le sous-bois de « Pourquoi un renard ? » : deux renards endormis dans un creux de mousse. */
export function SousBois({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1120 470" className={className} role="img" aria-label="Deux renards endormis côte à côte">
      <path
        d="M22 318C2 226 96 186 196 122S386 22 540 44S806 2 930 92S1124 252 1096 362S1010 452 916 452H168C78 452 38 402 22 318Z"
        fill="var(--mousse)"
      />
      <Sapins arbres={[[300, 380, 250], [905, 380, 262], [820, 380, 190], [392, 380, 190]]} clair="var(--mousse-2)" sombre="var(--mousse-3)" />
      <Fougere x={92} y={446} h={210} sens={-1} couleur="var(--fougere)" />
      <Fougere x={1030} y={446} h={230} sens={1} couleur="var(--fougere)" />
      <g transform="translate(74 100) scale(0.97)">
        <RenardsEndormis />
      </g>
      <path d="M40 440C240 426 420 440 600 438S960 428 1086 440C1060 458 1000 470 900 470H210C120 470 66 458 40 440Z" fill="var(--bois-2)" />
      <Fougere x={60} y={452} h={120} sens={1} couleur="var(--fougere-2)" />
      <Fougere x={1072} y={452} h={130} sens={-1} couleur="var(--fougere-2)" />
      {[[210, 446, 34], [548, 444, 26], [574, 444, 36], [884, 446, 32]].map(([x, y, h]) => (
        <Herbe key={x} x={x} y={y} h={h} couleur="var(--bois-2)" />
      ))}
    </svg>
  );
}

/** Hauteurs irrégulières et resserrées : une forêt vue de loin, sans rythme répété. */
const CIMES: Arbre[] = Array.from({ length: 62 }, (_, i) => [
  i * 26.5 - 6 + ((i * 7) % 5) * 2,
  124,
  Math.round(62 + 26 * Math.sin(i * 0.42) + ((i * 29) % 17) * 1.9),
]);

/** Cimes en silhouette, au-dessus de la dernière partie de la page. */
export function Cimes({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1600 120" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <Sapins arbres={CIMES} clair="var(--bois)" sombre="var(--bois)" />
      <path d="M0 100H1600V121H0Z" fill="var(--bois)" />
    </svg>
  );
}
