import type { CSSProperties } from "react";
import { byDay, GRADE_KINDS, on20, type Grade, type Week } from "@/lib/progression";
import { showGrade } from "@/lib/student-copies";
import styles from "./Progression.module.css";

const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const at = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * Notes de l'année sur 20, dans l'ordre des épreuves. Le trait gris sous ou sur chaque point est la moyenne de la classe.
 * La liste des copies, juste dessous, donne les mêmes valeurs en texte.
 */
export function GradesChart({ grades }: { grades: Grade[] }) {
  const items = byDay(grades).map((grade) => ({ grade, value: on20(grade)! }));
  const x = (index: number) => ((index + 0.5) / items.length) * 100;
  // Une date sur deux, ou moins, quand les épreuves sont nombreuses.
  const every = Math.ceil(items.length / 8);
  const compared = items.some(({ grade }) => grade.mean !== null);
  return (
    <figure className={styles.chart}>
      <div className={styles.plot}>
        {[0, 5, 10, 15, 20].map((tick) => (
          <span key={tick} className={styles.grid} style={{ bottom: `${tick * 5}%` }}>
            <i>{tick}</i>
          </span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={items.map(({ value }, index) => `${x(index)},${100 - value * 5}`).join(" ")} />
        </svg>
        {items.map(({ grade, value }, index) => (
          <span key={grade.key} className={styles.mark} style={{ left: `${x(index)}%`, width: `${100 / items.length}%` }} tabIndex={0}>
            {grade.mean !== null ? <i className={styles.class} style={{ bottom: `${grade.mean * 5}%` }} /> : null}
            <i className={styles.dot} style={{ bottom: `${value * 5}%` }} />
            {index === items.length - 1 ? (
              <b className={styles.last} style={{ bottom: `${value * 5}%` }}>
                {showGrade(value)}
              </b>
            ) : null}
            <span className={styles.tip} data-side={index < items.length / 2 ? "right" : "left"} role="tooltip">
              <b>{grade.title}</b>
              <span>
                {GRADE_KINDS[grade.kind]}, {longDay.format(at(grade.day))}
              </span>
              <span>Ma note : {showGrade(value)} sur 20</span>
              {grade.mean !== null ? <span>Moyenne de la classe : {showGrade(grade.mean)}</span> : null}
            </span>
          </span>
        ))}
      </div>
      <div className={styles.axis} aria-hidden="true">
        {items.map(({ grade }, index) => (
          <span key={grade.key} style={{ left: `${x(index)}%` }}>
            {(items.length - 1 - index) % every === 0 ? shortDay.format(at(grade.day)) : null}
          </span>
        ))}
      </div>
      <figcaption className={styles.legend}>
        <span>
          <i className={styles.dot} /> Ma note
        </span>
        {compared ? (
          <span>
            <i className={styles.class} /> Moyenne de la classe
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}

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
