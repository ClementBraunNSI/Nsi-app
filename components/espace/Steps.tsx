import type { CSSProperties } from "react";
import styles from "./Espace.module.css";

/** Avancement d'une fiche : un segment par exercice, comme dans la barre des fiches. Le nombre est toujours écrit à côté. */
export function Steps({ steps }: { steps: string }) {
  return (
    <span className={styles.steps} style={{ "--n": steps.length } as CSSProperties} aria-hidden="true">
      {[...steps].map((step, index) => (
        <i key={index} data-fait={step === "1" || undefined} style={step === "1" ? ({ "--i": index } as CSSProperties) : undefined} />
      ))}
    </span>
  );
}
