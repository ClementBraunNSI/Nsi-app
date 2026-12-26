"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "@/components/Lien";
import { ArrowLeft, Check } from "lucide-react";
import Renard from "@/components/enquetes/Renard";
import { caseStatus, readProgress } from "@/lib/enquetes/progress";
import type { Enquete } from "@/lib/enquetes/types";
import { levelTint } from "@/lib/exercise-sheet";
import styles from "./Hub.module.css";

/** stages : nombre d'étapes (1 pour une enquête d'un seul tenant). */
type Summary = Pick<Enquete, "slug" | "numero" | "title" | "difficulty"> & { teaser: string; stages: number };

/** Avancement gardé par ce navigateur : étapes élucidées, et étape en cours quand l'enquête est commencée. */
type Advance = { solved: number; current: number | null };
const UNKNOWN: Advance = { solved: 0, current: null };

function readAdvance({ slug, stages }: Summary): Advance {
  const status = caseStatus(slug);
  if (status === "solved") return { solved: stages, current: null };
  const solved = Math.min(readProgress(slug).found.length, stages - 1);
  return { solved, current: status === "started" ? solved : null };
}

function describe({ stages }: Summary, { solved, current }: Advance) {
  if (solved === stages) return "résolue";
  if (current === null) return stages > 1 ? `${stages} étapes` : "à résoudre";
  return stages > 1 ? `étape ${current + 1} sur ${stages} en cours` : "en cours";
}

/** Choix d'une enquête : une carte par enquête, avec son renard, son niveau et un segment par étape. */
export default function HubView({ enquetes }: { enquetes: Summary[] }) {
  const [advance, setAdvance] = useState<Record<string, Advance>>({});
  useEffect(() => setAdvance(Object.fromEntries(enquetes.map((enquete) => [enquete.slug, readAdvance(enquete)]))), [enquetes]);

  return (
    <div className={styles.page}>
      <Link href="/" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> Tous les cours
      </Link>
      <div className={styles.head}>
        <h1>Enquêtes de la forêt</h1>
        <p>Un méfait, des registres à fouiller, un coupable à retrouver : avec des blocs, en Python ou en SQL.</p>
      </div>
      <ol className={styles.cases}>
        {enquetes.map((enquete, index) => {
          const mine = advance[enquete.slug] ?? UNKNOWN;
          const done = mine.solved === enquete.stages;
          return (
            <li key={enquete.slug} style={levelTint(index, enquetes.length) as CSSProperties}>
              <Link href={`/enquetes/${enquete.slug}`} className={styles.case}>
                <span className={styles.scene}>
                  <Renard slug={enquete.slug} pose={done ? "joyeux" : "calme"} className={styles.fox} />
                </span>
                <span className={styles.body}>
                  <span className={styles.line}>
                    <span className={`fiche-tuile${done ? " is-fait" : ""} ${styles.tile}`}>
                      {done && <Check size={13} aria-hidden="true" />}
                      <span className="sr-only">Enquête </span>
                      {enquete.numero}
                    </span>
                    <span>{enquete.difficulty}</span>
                    <span className="sr-only">, {describe(enquete, mine)}</span>
                    <span className={`fiche-segments ${styles.stages}`} aria-hidden="true">
                      {Array.from({ length: enquete.stages }, (_, stage) => (
                        <i key={stage} className={stage < mine.solved ? "is-fait" : stage === mine.current ? "is-ici" : undefined} />
                      ))}
                    </span>
                  </span>
                  <b>{enquete.title}</b>
                  <span className={styles.teaser}>{enquete.teaser}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
