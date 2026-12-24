"use client";

import type { CSSProperties } from "react";
import type { ChapterId, Direction, Position, World } from "./types";
import { posKey, samePos } from "./world";
import { Island, IslandFront, noise, PropArt, SeasonArt } from "./Scenery";
import styles from "./academy.module.css";

export type FoxAction = "idle" | "walk" | "turn" | "read" | "bump";

type Props = {
  world: World;
  foxPos: Position;
  foxDir: Direction;
  foxAction: FoxAction;
  signLabel?: string;
  chapter: ChapterId;
  /** Cases déjà parcourues pendant l'exécution : on y laisse des empreintes. */
  trail: Array<Position & { dir: Direction }>;
  /** Durée d'un pas, en millisecondes. */
  stepMs?: number;
};

const directionClass: Record<Direction, string> = {
  N: styles.foxNorth,
  E: styles.foxEast,
  S: styles.foxSouth,
  W: styles.foxWest,
};

const actionClass: Record<FoxAction, string> = {
  idle: styles.foxIdle,
  walk: styles.foxWalk,
  turn: styles.foxTurn,
  read: styles.foxRead,
  bump: styles.foxBump,
};

/** Une saison par chapitre : printemps, été, automne, coucher de soleil, nuit. */
const themeClass: Record<ChapterId, string> = {
  sequence: styles.themeSpring,
  variables: styles.themeSummer,
  conditions: styles.themeAutumn,
  for: styles.themeSunset,
  while: styles.themeNight,
};

const pawRotation: Record<Direction, number> = { N: 0, E: 90, S: 180, W: 270 };

function TileDecor({ x, y, seed, chapter }: { x: number; y: number; seed: number; chapter: ChapterId }) {
  const r = noise(x, y, seed);
  if (r < 0.66) return null;
  const style = { left: `${10 + noise(y, x, seed) * 56}%`, top: r > 0.85 ? "10%" : "60%" };
  if (r > 0.92) {
    return chapter === "conditions" ? (
      <PropArt name="champignon" className={styles.tileDecor} style={style} />
    ) : (
      <SeasonArt name="fleur" chapter={chapter} className={styles.tileFlower} style={style} />
    );
  }
  if (r > 0.86 || r < 0.76) return <SeasonArt name="touffe" chapter={chapter} className={styles.tileDecor} style={style} />;
  return <PropArt name="cailloux" className={styles.tileDecor} style={style} />;
}

/** Plateau de jeu : une île d'herbe dans un paysage de saison, avec la poule, le renard et ses empreintes. */
export default function Board({ world, foxPos, foxDir, foxAction, signLabel, chapter, trail, stepMs = 370 }: Props) {
  const { cols, rows } = world;
  const rocks = new Set(world.rocks.map(posKey));
  const visited = new Map(trail.map((step) => [posKey(step), step.dir]));
  const seed = cols * 13 + rows * 7 + world.goal.x * 3 + world.goal.y;
  const caught = samePos(foxPos, world.goal);

  return (
    <div className={`${styles.meadow} ${themeClass[chapter]} ${foxAction === "bump" ? styles.meadowBump : ""}`}>
      <div className={styles.landscape} aria-hidden>
        <SeasonArt name="nuage-1" chapter={chapter} className={`${styles.cloud} ${styles.cloudOne}`} />
        <SeasonArt name="nuage-2" chapter={chapter} className={`${styles.cloud} ${styles.cloudTwo}`} />
        {chapter === "while"
          ? [12, 28, 46, 63, 81, 90].map((left, index) => (
              <span key={left} className={styles.firefly} style={{ left: `${left}%`, top: `${44 + ((index * 23) % 48)}%`, animationDelay: `${index * 0.7}s` }} />
            ))
          : null}
      </div>

      <div className={styles.island} style={{ "--cols": cols, "--rows": rows, "--step": `${stepMs}ms` } as CSSProperties}>
        <Island cols={cols} rows={rows} seed={seed} chapter={chapter} />

        <div className={styles.board}>
          {Array.from({ length: rows * cols }).map((_, idx) => {
            const x = idx % cols;
            const y = Math.floor(idx / cols);
            const key = `${x},${y}`;
            const isRock = rocks.has(key);
            const isGoal = samePos(world.goal, { x, y });
            const isStart = samePos(world.start, { x, y });
            const isSign = world.sign ? samePos(world.sign, { x, y }) : false;
            const pawDir = visited.get(key);
            const plain = !isRock && !isGoal && !isStart && !isSign;

            return (
              <div
                key={key}
                className={`${styles.tile} ${(x + y) % 2 ? styles.tileAlt : ""}`}
                style={{ left: `calc(var(--cell) * ${x})`, top: `calc(var(--cell) * ${y})` }}
              >
                <span className={styles.ground} style={{ transform: `rotate(${Math.floor(noise(x, y, seed + 1) * 4) * 90}deg)` }} aria-hidden />
                {plain && pawDir === undefined ? <TileDecor x={x} y={y} seed={seed} chapter={chapter} /> : null}
                {pawDir !== undefined && !isGoal && !samePos(foxPos, { x, y }) ? (
                  <span className={styles.paws} style={{ transform: `rotate(${pawRotation[pawDir]}deg)` }} aria-hidden>
                    <i />
                    <i />
                  </span>
                ) : null}
                {isRock ? (
                  <>
                    <span className={styles.shade} />
                    <PropArt name={noise(y, x, seed + 2) > 0.5 ? "rocher-1" : "rocher-2"} className={styles.rock} />
                  </>
                ) : null}
                {isSign && signLabel ? (
                  <div className={`${styles.sign} ${signLabel.length > 2 ? "" : styles.signNumber}`}>
                    <span>{signLabel}</span>
                  </div>
                ) : null}
                {isGoal ? (
                  <>
                    <span className={styles.goalGlow} />
                    <PropArt name="nid" className={styles.nest} />
                    <div className={`${styles.henSheet} ${caught ? styles.henCaught : ""}`} role="img" aria-label="La poule" />
                    <PropArt name="nid-avant" className={styles.nest} />
                  </>
                ) : null}
              </div>
            );
          })}

          <div className={styles.character} style={{ left: `calc(var(--cell) * ${foxPos.x - 0.2})`, top: `calc(var(--cell) * ${foxPos.y - 0.46})` }}>
            <span className={`${styles.characterShadow} ${foxDir === "E" || foxDir === "W" ? styles.shadowWide : styles.shadowNarrow}`} />
            <div
              className={`${styles.foxSheet} ${directionClass[foxDir]} ${actionClass[foxAction]}`}
              role="img"
              aria-label={`Le renard, tourné vers ${{ N: "le haut", E: "la droite", S: "le bas", W: "la gauche" }[foxDir]}`}
            />
            {foxAction === "bump" ? (
              <svg viewBox="0 0 60 30" className={`${styles.bumpStars} ${directionClass[foxDir]}`} aria-hidden>
                <path d="M18 4 21 13 30 16 21 19 18 28 15 19 6 16 15 13Z" />
                <path d="M44 2 46 8 52 10 46 12 44 18 42 12 36 10 42 8Z" />
              </svg>
            ) : null}
          </div>
        </div>

        <IslandFront cols={cols} rows={rows} chapter={chapter} />
      </div>
    </div>
  );
}
