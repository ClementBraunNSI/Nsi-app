import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatAssessmentDate } from "@/lib/class-info";
import type { Grade } from "@/lib/progression";
import { showGrade } from "@/lib/student-copies";
import styles from "./Espace.module.css";

/** Colonne de droite : les notes les plus récentes, et l'accès à la page qui les rassemble toutes. */
export function LatestGrades({ grades }: { grades: Grade[] }) {
  if (grades.length === 0) return null;
  return (
    <section aria-labelledby="espace-notes">
      <h2 id="espace-notes">Dernières notes</h2>
      <ul className={styles.tasks}>
        {grades.map((grade) => (
          <li key={grade.key} className={styles.date}>
            <b>{grade.title}</b>
            <span className={styles.left}>
              {showGrade(grade.points!)} / {showGrade(grade.max)}
            </span>
            <small className="first-letter:uppercase">{formatAssessmentDate(grade.day, null)}</small>
          </li>
        ))}
      </ul>
      <Link href="/espace/progression" className={styles.link}>
        Notes, copies et corrections <ArrowRight size={15} aria-hidden />
      </Link>
    </section>
  );
}
