import type { EspaceLesson } from "@/app/actions/espace";
import { formatAssessmentDate } from "@/lib/class-info";
import { parisDayOf } from "@/lib/espace";
import styles from "./Espace.module.css";

const clock = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" });
const when = (iso: string) => {
  const text = formatAssessmentDate(parisDayOf(iso), clock.format(new Date(iso)));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Séances de cours particuliers ; rien ne s'affiche pour un élève qui n'en a pas. */
export function Lessons({ next, past }: { next: EspaceLesson | null; past: EspaceLesson[] }) {
  if (!next && past.length === 0) return null;
  return (
    <section aria-labelledby="espace-seances">
      <h2 id="espace-seances">Séances</h2>
      {next ? (
        <div className={styles.task}>
          <b>{when(next.starts_at)}</b>
          <span className={`${styles.when} block`}>
            Prochain cours, {next.duration_minutes} min{next.title ? ` : ${next.title}` : ""}
          </span>
        </div>
      ) : (
        <p className={styles.empty}>Aucune séance à venir.</p>
      )}
      {past.length > 0 ? (
        <details className={styles.more}>
          <summary>
            {past.length > 1 ? `${past.length} dernières séances` : "Dernière séance"}
          </summary>
          <ul>
            {past.map((lesson) => (
              <li key={lesson.id}>{when(lesson.starts_at)}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
