import type { CSSProperties } from "react";
import styles from "./Renard.module.css";

const POSES = { calme: 0, pensif: 1, joyeux: 2 } as const;

/** Renard costumé d'une enquête : une planche de poses par enquête et par thème (scripts/enquete-foxes.mjs). */
export default function Renard({ slug, pose = "calme", className = "" }: { slug: string; pose?: keyof typeof POSES; className?: string }) {
  const sheet = (suffix: string) => `url("/images/enquetes/renard-${slug}${suffix}.webp")`;
  return (
    <span
      aria-hidden="true"
      className={`${styles.renard} ${className}`}
      style={{ "--planche": sheet(""), "--planche-sombre": sheet("-sombre"), backgroundPositionX: `${(POSES[pose] * 100) / 3}%` } as CSSProperties}
    />
  );
}
