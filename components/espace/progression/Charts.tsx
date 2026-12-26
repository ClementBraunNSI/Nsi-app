import type { CSSProperties } from "react";
import type { Week } from "@/lib/progression";
import styles from "./Progression.module.css";

const longDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const at = (day: string) => new Date(`${day}T00:00:00Z`);

/** Exercices validés par semaine. Une seule série : le titre de la section dit ce qui est compté. */
export function WeeksChart({ weeks }: { weeks: Week[] }) {
  // Échelle arrondie au multiple de 5 supérieur.
  const top = Math.max(5, Math.ceil(Math.max(...weeks.map((week) => week.count)) / 5) * 5);
  return (
    <figure className={styles.chart}>
      <div className={styles.bars}>
        <span className={styles.grid} style={{ bottom: "100%" }}>
          <i>{top}</i>
        </span>
        {weeks.map((week, index) => (
          <span key={week.monday} className={styles.week} tabIndex={0}>
            <i style={{ "--h": `${(week.count / top) * 100}%` } as CSSProperties} data-now={index === weeks.length - 1 || undefined} />
            <span className={styles.tip} data-side={index < weeks.length / 2 ? "right" : "left"} role="tooltip">
              <b>
                {week.count} exercice{week.count > 1 ? "s" : ""}
              </b>
              <span>Semaine du {longDay.format(at(week.monday))}</span>
            </span>
          </span>
        ))}
      </div>
      <div className={styles.months} aria-hidden="true">
        {weeks.map((week, index) => (
          <span key={week.monday}>{index === 0 || week.monday.slice(0, 7) !== weeks[index - 1].monday.slice(0, 7) ? month.format(at(week.monday)) : null}</span>
        ))}
      </div>
    </figure>
  );
}
