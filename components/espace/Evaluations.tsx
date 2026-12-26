import Link from "@/components/Lien";
import { ArrowRight, Timer } from "lucide-react";
import type { RevisionItem } from "@/app/actions/revisions";
import { ASSESSMENT_LABELS, formatAssessmentDate } from "@/lib/class-info";
import { inDays, isComplete, parisDayOf, type UpcomingEvaluation } from "@/lib/espace";
import { splitExerciseLabel } from "@/lib/exercise-sheet";
import { correctionState, type MyMockSubject } from "@/lib/mock-subjects";
import { difficultyLabel, foldText, timeAgo } from "@/lib/revisions";
import { Steps } from "./Steps";
import styles from "./Espace.module.css";

type Evaluation = UpcomingEvaluation<RevisionItem>;

const nameOf = (item: Evaluation) => `${ASSESSMENT_LABELS[item.kind]}${item.title ? ` : ${item.title}` : item.chapters ? ` : ${item.chapters}` : ""}`;
const hasDetails = (item: Evaluation) => item.sheets.length > 0 || item.redo.length > 0 || item.subjects.length > 0;
const plural = (count: number, one: string, many: string) => (count ? [`${count} ${count > 1 ? many : one}`] : []);

const clock = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" });
const exerciseName = (label: string) => {
  const { number, title } = splitExerciseLabel(label);
  return number ? `${number} ${title}` : title;
};

/** « Correction disponible », « Correction disponible le mardi 6 janvier à 12 h »… */
export function correctionLabel(subject: Pick<MyMockSubject, "hasCorrection" | "correctionAt">, now: Date) {
  const state = correctionState(subject, now);
  if (state === "ouverte") return "Correction disponible";
  if (state === "programmee") return `Correction disponible le ${formatAssessmentDate(parisDayOf(subject.correctionAt!), clock.format(new Date(subject.correctionAt!)))}`;
  return state === "fermee" ? "Correction pas encore ouverte" : "Sans correction";
}

/** Colonne de droite : les dates à venir et le nombre de jours restants. */
export function EvaluationDates({ evaluations }: { evaluations: Evaluation[] }) {
  return (
    <section aria-labelledby="espace-evaluations">
      <h2 id="espace-evaluations">Prochaines évaluations</h2>
      {evaluations.length === 0 ? <p className={styles.empty}>Aucune date annoncée.</p> : null}
      <ul className={styles.tasks}>
        {evaluations.map((item) => {
          const material = [...plural(item.subjects.length, "sujet blanc", "sujets blancs"), ...plural(item.sheets.length, "fiche à réviser", "fiches à réviser")].join(", ");
          return (
            <li key={item.id} className={styles.date}>
              {hasDetails(item) ? (
                <a href={`#evaluation-${item.id}`}>
                  <b>{nameOf(item)}</b>
                </a>
              ) : (
                <b>{nameOf(item)}</b>
              )}
              <span className={`${styles.left}${item.days <= 7 ? ` ${styles.soon}` : ""}`}>{inDays(item.days)}</span>
              <div>
                <small className="first-letter:uppercase">{formatAssessmentDate(item.day, item.time)}</small>
                {material ? <small>{material}</small> : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function reason(item: RevisionItem, now: Date) {
  if (item.reason === "rate") return item.when ? `Raté ${timeAgo(item.when, now)}` : "Raté";
  if (item.reason === "non-fait") return "Pas encore fait";
  return item.when ? `Réussi ${timeAgo(item.when, now)}` : "Déjà réussi";
}

export function MockSubjectRow({ subject, now }: { subject: MyMockSubject; now: Date }) {
  return (
    <Link href={`/espace/sujets-blancs/${subject.subjectId}`} className={styles.row}>
      <b>{subject.title}</b>
      <small>{[subject.origin, correctionLabel(subject, now)].filter(Boolean).join(". ")}</small>
    </Link>
  );
}

/** Une évaluation à préparer : ses sujets blancs, ses fiches et les exercices à refaire. */
function EvaluationPlan({ item, now }: { item: Evaluation; now: Date }) {
  return (
    <article id={`evaluation-${item.id}`} className={styles.evaluation} aria-labelledby={`evaluation-${item.id}-titre`}>
      <div className={styles.evaluationHead}>
        <h3 id={`evaluation-${item.id}-titre`}>{nameOf(item)}</h3>
        <p>
          <span className="inline-block first-letter:uppercase">{formatAssessmentDate(item.day, item.time)}</span>,{" "}
          <b className={item.days <= 7 ? styles.soon : undefined}>{inDays(item.days)}</b>
        </p>
      </div>
      {item.title && item.chapters && foldText(item.title) !== foldText(item.chapters) ? <p>Chapitres : {item.chapters}</p> : null}
      <div className={styles.columns}>
        {item.subjects.length > 0 ? (
          <div>
            <h4>Sujets blancs</h4>
            <ul>
              {item.subjects.map((subject) => (
                <li key={subject.subjectId}>
                  <MockSubjectRow subject={subject} now={now} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {item.sheets.length > 0 ? (
          <div>
            <h4>Fiches à réviser</h4>
            <ul>
              {item.sheets.map((sheet) => (
                <li key={sheet.href}>
                  <Link href={sheet.href} className={styles.row}>
                    <b>{sheet.name}</b>
                    <span className={styles.taskSteps}>
                      <Steps steps={sheet.steps} />
                      <small>{isComplete(sheet) ? "Terminée" : `${sheet.done} sur ${sheet.total}`}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/espace/entrainement?choix=${encodeURIComponent(`a:${item.id}`)}`} className={`${styles.link} ${styles.train}`}>
              <Timer size={16} aria-hidden /> Entraînement chronométré sur ces fiches
            </Link>
          </div>
        ) : null}
        {item.redo.length > 0 ? (
          <div className={styles.redo}>
            <h4>Exercices à refaire</h4>
            <ul>
              {item.redo.map((exercise) => (
                <li key={exercise.id}>
                  <Link href={`/exercice/${encodeURIComponent(exercise.id)}`} className={styles.row}>
                    <b>{exerciseName(exercise.label)}</b>
                    <small>
                      <span className={exercise.reason === "rate" ? styles.failed : undefined}>{reason(exercise, now)}</span>, {difficultyLabel(exercise.difficulty).toLowerCase()}
                    </small>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {item.unmatched.length > 0 && item.sheets.length > 0 ? (
        <p className={styles.note}>Sans fiche correspondante : {item.unmatched.map((part) => `« ${part} »`).join(", ")}.</p>
      ) : null}
    </article>
  );
}

/** Préparation des évaluations annoncées, de la plus proche à la plus lointaine. */
export function EvaluationPlans({ evaluations, now, archive }: { evaluations: Evaluation[]; now: Date; archive: boolean }) {
  const planned = evaluations.filter(hasDetails);
  if (planned.length === 0) return null;
  return (
    <section className={styles.block} aria-labelledby="espace-preparer">
      <h2 id="espace-preparer">Préparer {planned.length > 1 ? "les évaluations" : "l'évaluation"}</h2>
      {planned.map((item) => (
        <EvaluationPlan key={item.id} item={item} now={now} />
      ))}
      {archive ? (
        <Link href="/espace/sujets-blancs" className={`${styles.link} ${styles.train}`}>
          Tous les sujets blancs de l&apos;année <ArrowRight size={15} aria-hidden />
        </Link>
      ) : null}
    </section>
  );
}
