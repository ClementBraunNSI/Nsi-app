import { MousePointerClick } from "lucide-react";
import type { ReactNode } from "react";
import Apparition from "@/components/cours/Apparition";
import styles from "./InteractiveShell.module.css";

type Props = {
  title: string;
  description?: string;
  /** L'activité n'a pas de marge intérieure à elle : le cadre lui en donne une. */
  marge?: boolean;
  children: ReactNode;
};

/** Cadre commun des activités d'un cours : titre, consigne, puis la zone de travail (textes : lib/course-widgets.ts). */
export default function InteractiveShell({ title, description, marge = false, children }: Props) {
  return (
    <Apparition as="section" mouvement="montee" className={`${styles.shell} atelier not-prose`} repere={title} aria-label={`Activité : ${title}`}>
      <header className={styles.header}>
        <span className={styles.picto}>
          <MousePointerClick size={18} aria-hidden />
        </span>
        <div>
          <p className={styles.title}>{title}</p>
          {description ? <p className={styles.description}>{description}</p> : null}
        </div>
      </header>
      <div className={`${styles.content}${marge ? ` ${styles.marge}` : ""}`}>{children}</div>
    </Apparition>
  );
}
