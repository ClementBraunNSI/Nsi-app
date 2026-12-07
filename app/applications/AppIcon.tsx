import styles from './applications.module.css';

/*
 * Icône d'application nette sur tous les écrans : le navigateur choisit le fichier WebP selon la taille affichée et la
 * densité de l'écran (zoom compris). Fichiers de 96 à 384 px produits par scripts/icones-applications.mjs depuis les
 * sources 1024 px des applications de bureau ; le PNG de 256 px sert aux navigateurs sans WebP.
 */

const WIDTHS = [96, 128, 192, 256, 384];

// Largeur affichée, en accord avec .dockIcon et .icon (applications.module.css) : téléphone sous 768 px, puis la
// police racine d'app/ecrans-larges.css, 17 px dès 1920 px (120em) et 18 px dès 2400 px (150em).
const SIZES = {
  dock: '(max-width: 47.9375em) 56px, (min-width: 150em) 86px, (min-width: 120em) 81px, 76px',
  fiche: '(max-width: 47.9375em) 72px, (min-width: 150em) 108px, (min-width: 120em) 102px, 96px',
} as const;

type AppIconProps = {
  /** Chemin commun des fichiers, sans la largeur ni l'extension : /images/applications/terrier. */
  icon: string;
  size: keyof typeof SIZES;
  className: string;
  /** Icônes des fiches cachées : chargées seulement quand la fiche s'ouvre. */
  lazy?: boolean;
};

export function AppIcon({ icon, size, className, lazy = false }: AppIconProps) {
  const box = size === 'dock' ? 76 : 96;
  return (
    <picture className={styles.picture}>
      <source type="image/webp" srcSet={WIDTHS.map((w) => `${icon}-${w}.webp ${w}w`).join(', ')} sizes={SIZES[size]} />
      {/* eslint-disable-next-line @next/next/no-img-element -- fichiers déjà préparés en plusieurs tailles */}
      <img
        src={`${icon}.png`}
        alt=""
        width={box}
        height={box}
        className={className}
        loading={lazy ? 'lazy' : 'eager'}
        decoding="async"
      />
    </picture>
  );
}
