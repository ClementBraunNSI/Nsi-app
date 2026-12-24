import type { CSSProperties } from "react";
import type { ChapterId } from "./types";
import styles from "./academy.module.css";

/**
 * Décor de la vue 2D du Sentier du Renard. Les dessins sont dans public/images/foxtest/academy/2d :
 * les personnages et les objets à la racine, le paysage et les plantes dans un dossier par saison.
 */
const ART = "/images/foxtest/academy/2d";

/** Une saison par chapitre : printemps, été, automne, coucher de soleil, nuit. */
const SEASON: Record<ChapterId, string> = {
  sequence: "printemps",
  variables: "ete",
  conditions: "automne",
  for: "couchant",
  while: "nuit",
};

type ArtProps = { className?: string; style?: CSSProperties };
type Plant = "arbre" | "sapin" | "buisson" | "fleur" | "touffe" | "nuage-1" | "nuage-2";
type Prop = "rocher-1" | "rocher-2" | "champignon" | "cailloux" | "nid" | "nid-avant";

/** Objet identique toute l'année : rocher, champignon, nid… */
export function PropArt({ name, className, style }: ArtProps & { name: Prop | `${string}/${Plant}` }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${ART}/${name}.webp`} alt="" draggable={false} className={className} style={style} />;
}

/** Plante ou nuage aux couleurs de la saison du chapitre. */
export function SeasonArt({ name, chapter, ...rest }: ArtProps & { name: Plant; chapter: ChapterId }) {
  return <PropArt name={`${SEASON[chapter]}/${name}`} {...rest} />;
}

/** Petit hachage stable : le même niveau garde le même décor d'une partie à l'autre. */
export function noise(x: number, y: number, seed: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Bande d'herbe autour des cases, en largeurs de case. Mêmes valeurs dans academy.module.css (.island). */
const RIM = { side: 0.38, top: 0.32, bottom: 0.18 };

/** Position en largeurs de case, depuis le coin haut gauche de la grille. */
function place(x: number, y: number, width: number, height: number): CSSProperties {
  const size = (n: number) => `calc(var(--cell) * ${n.toFixed(3)})`;
  return { left: size(x + RIM.side), top: size(y + RIM.top), width: size(width), height: size(height) };
}

/** Largeur d'un dessin pour une hauteur de 1. */
const RATIO = { arbre: 0.779, sapin: 0.589, buisson: 1.705, fleur: 0.531, touffe: 1.025 };

/** Plante posée sur l'île : `x` est son milieu, `y` son pied. */
function Planted({ name, x, y, height, chapter, className }: { name: keyof typeof RATIO; x: number; y: number; height: number; chapter: ChapterId; className: string }) {
  const width = height * RATIO[name];
  return <SeasonArt name={name} chapter={chapter} className={className} style={place(x - width / 2, y - height, width, height)} />;
}

type IslandProps = { cols: number; rows: number; seed: number; chapter: ChapterId };

/** Dessus de l'île : l'avant est droit, les autres bords sont taillés à facettes. */
function IslandTop({ cols, rows, seed }: Omit<IslandProps, "chapter">) {
  const width = (cols + 2 * RIM.side) * 100;
  const height = (rows + RIM.top + RIM.bottom) * 100;
  const rough = (k: number) => Math.round(noise(k, 5, seed) * 10);
  const corner = 34;
  const sides = rows + 1;
  const tops = cols + 1;
  const left = Array.from({ length: sides + 1 }, (_, i) => [i ? rough(i) : 0, height - ((height - corner) * i) / sides]);
  const top = Array.from({ length: tops + 1 }, (_, i) => [corner + ((width - 2 * corner) * i) / tops, rough(i + 20)]);
  const right = Array.from({ length: sides + 1 }, (_, i) => [width - (i < sides ? rough(i + 40) : 0), corner + ((height - corner) * i) / sides]);
  const outline = [...left, ...top, ...right];
  // Le même contour, un peu plus à l'intérieur : entre les deux, une facette par segment.
  const inner = outline.map(([x, y], i) => [
    Math.min(width - 26, Math.max(26, x + (noise(i, 9, seed) - 0.5) * 12)),
    Math.max(20, y),
  ]);
  const points = (list: number[][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={styles.islandTop} aria-hidden>
      <polygon points={points(outline)} fill="var(--rim)" />
      {outline.slice(1).map((point, i) => (
        <polygon
          key={i}
          points={points([outline[i], point, inner[i + 1], inner[i]])}
          fill={i < left.length + top.length / 2 ? "#fff" : "#000"}
          opacity={i % 2 ? 0.06 : 0.12}
        />
      ))}
    </svg>
  );
}

/** Île flottante : la terre à facettes dessous, l'herbe dessus, des arbres au fond et des buissons devant. */
export function Island({ cols, rows, seed, chapter }: IslandProps) {
  // Une île longue et basse laisse beaucoup de ciel : les arbres peuvent y être plus grands.
  const tall = rows > 2 ? 0.96 : cols > 5 ? 1.4 : 1.12;
  const back = -0.1;
  const plant = { chapter, className: styles.tree };
  const tuft = { chapter, className: styles.rimPlant };
  return (
    <>
      <div className={styles.earth} style={{ backgroundPositionX: `calc(var(--cell) * ${(-noise(1, 2, seed) * 4).toFixed(2)})` }} aria-hidden />
      <IslandTop cols={cols} rows={rows} seed={seed} />
      {cols >= 5 ? <Planted name="sapin" x={cols * 0.68} y={back - 0.06} height={0.78 * tall} {...plant} /> : null}
      {cols >= 8 ? <Planted name="arbre" x={cols * 0.5} y={back} height={0.86 * tall} {...plant} /> : null}
      <Planted name="arbre" x={0.2} y={back} height={1 * tall} {...plant} />
      <Planted name="sapin" x={cols - 0.16} y={back} height={1.06 * tall} {...plant} />
      <Planted name="touffe" x={0.86} y={back + 0.02} height={0.2} {...tuft} />
      <Planted name="fleur" x={cols - 0.72} y={back + 0.03} height={0.26} {...tuft} />
      <Planted name="touffe" x={-0.2} y={rows * 0.5} height={0.17} {...tuft} />
      <Planted name="fleur" x={cols + 0.2} y={rows * 0.62} height={0.24} {...tuft} />
    </>
  );
}

/** Buissons des deux coins avant : dessinés après les cases, car ils passent devant. */
export function IslandFront({ cols, rows, chapter }: Omit<IslandProps, "seed">) {
  return (
    <>
      <Planted name="buisson" x={-0.2} y={rows + 0.22} height={0.3} chapter={chapter} className={styles.frontPlant} />
      <Planted name="buisson" x={cols + 0.16} y={rows + 0.24} height={0.36} chapter={chapter} className={styles.frontPlant} />
    </>
  );
}
