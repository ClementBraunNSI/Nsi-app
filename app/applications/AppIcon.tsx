import styles from './applications.module.css';

/*
 * Icône d'application nette sur tous les écrans : le navigateur choisit le fichier WebP selon la taille affichée et la
 * densité de l'écran (zoom compris). Fichiers de 96 à 384 px produits par scripts/icones-applications.mjs depuis les
 * sources 1024 px des applications de bureau ; le PNG de 256 px sert aux navigateurs sans WebP.
 */

const WIDTHS = [96, 128, 192, 256, 384];

// Largeur affichée, en accord avec .icon (applications.module.css) : téléphone sous 640 px, puis la police racine
// d'app/ecrans-larges.css, 17 px dès 1920 px (120em) et 18 px dès 2400 px (150em).
const SIZES = '(max-width: 39.9375em) 52px, (min-width: 150em) 108px, (min-width: 120em) 102px, 96px';

/** `icon` : chemin commun des fichiers, sans la largeur ni l'extension (/images/applications/terrier). */
export function AppIcon({ icon }: { icon: string }) {
  return (
    <picture className={styles.picture}>
      <source type="image/webp" srcSet={WIDTHS.map((w) => `${icon}-${w}.webp ${w}w`).join(', ')} sizes={SIZES} />
      {/* eslint-disable-next-line @next/next/no-img-element -- fichiers déjà préparés en plusieurs tailles */}
      <img src={`${icon}.png`} alt="" width={96} height={96} className={styles.icon} decoding="async" />
    </picture>
  );
}
