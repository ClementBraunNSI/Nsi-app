import { RENARDS, type Aplat } from "./renards";
import styles from "./connexion.module.css";

/*
 * L'intérieur de la tanière, ouvert sur la forêt, et les deux renards endormis de l'illustrateur posés sur le sol.
 * Le décor existe de jour et de nuit, deux images superposables ; celle de nuit n'est chargée qu'en thème sombre (`lazy` et
 * cachée). Les renards sont des tracés, pour bouger une oreille ou ouvrir un œil : tout le mouvement est dans
 * connexion.module.css et répond à l'attribut `data-etat` de la page.
 */

const LARGEURS = [1024, 1536, 2048, 2700];

// Largeur affichée du décor : voir .decor dans connexion.module.css.
const TAILLES = "(max-width: 1023px) 167vw, max(100vw, 160vh)";

function Decor({ theme, className }: { theme: "jour" | "nuit"; className: string }) {
  const src = `/images/connexion/taniere-${theme}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fichiers déjà préparés en plusieurs largeurs
    <img
      src={`${src}-1536.webp`}
      srcSet={LARGEURS.map((largeur) => `${src}-${largeur}.webp ${largeur}w`).join(", ")}
      sizes={TAILLES}
      width={2700}
      height={1518}
      alt=""
      className={`${styles.image} ${className}`}
      loading={theme === "jour" ? "eager" : "lazy"}
      fetchPriority={theme === "jour" ? "high" : "auto"}
      decoding="async"
    />
  );
}

const COULEURS: Record<Aplat["c"], string> = {
  orange: "#E4752A",
  creme: "#FFEAB6",
  gris: "#D9D5C9",
  clair: "#FAF7E2",
  rouille: "#B24429",
  ambre: "#ED963A",
  nuit: "#271D1D",
  noir: "#1a1010",
};

/** Le trait de la couleur du fond ferme les jointures entre deux morceaux voisins. */
function Aplats({ formes }: { formes: Aplat[] }) {
  return formes.map((forme) => (
    <path key={forme.d} d={forme.d} fill={COULEURS[forme.c]} stroke={COULEURS[forme.c]} strokeWidth={0.5} strokeLinejoin="round" />
  ));
}

/** Œil ouvert, à la place d'un œil fermé : l'amande sombre des autres renards de l'illustrateur, le petit coin vers le museau. */
function Oeil({ x, y, angle, miroir = false }: { x: number; y: number; angle: number; miroir?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})${miroir ? " scale(-1 1)" : ""}`}>
      <path d="M-12.5 -5.5Q-4 -9.5 5 -4.5L14 4Q4 7.5 -4.5 5.5Q-11.5 3.5 -12.5 -5.5Z" fill={COULEURS.noir} />
      <circle cx={miroir ? 1.5 : -3.5} cy={-2.6} r={1.9} fill={COULEURS.clair} />
    </g>
  );
}

function Renards() {
  return (
    <svg className={styles.renards} viewBox="-340 -240 680 270" focusable="false">
      <ellipse className={styles.ombre} cx="0" cy="2" rx="334" ry="17" />
      <g className={styles.secousse}>
        <g className={styles.souffle}>
          <g className={styles.oreilleGauche}>
            <Aplats formes={RENARDS.oreilleGauche} />
          </g>
          <g className={styles.oreilleDroite}>
            <Aplats formes={RENARDS.oreilleDroite} />
          </g>
          <Aplats formes={RENARDS.corps} />
          <g className={styles.ferme}>
            <Aplats formes={RENARDS.yeuxGauche} />
          </g>
          <g className={styles.ouvert}>
            <Oeil x={-92.5} y={-80} angle={26} />
            <Oeil x={-31.3} y={-59} angle={-8} miroir />
          </g>
          <g className={`${styles.ferme} ${styles.second}`}>
            <Aplats formes={RENARDS.yeuxDroite} />
          </g>
          <g className={`${styles.ouvert} ${styles.second}`}>
            <Oeil x={36.1} y={-63} angle={6} />
            <Oeil x={98.2} y={-94} angle={-32} miroir />
          </g>
        </g>
      </g>
    </svg>
  );
}

export function Taniere() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.decor}>
        <Decor theme="jour" className={styles.jour} />
        <Decor theme="nuit" className={styles.nuit} />
        <div className={styles.lumiere} />
        <Renards />
      </div>
    </div>
  );
}
