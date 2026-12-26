"use client";

import { useState, useTransition } from "react";
import Link from "@/components/Lien";
import { markHomeworkDone } from "@/app/actions/espace";
import { formatAssessmentDate } from "@/lib/class-info";
import { daysUntil, inDays, parisDayOf, type Task } from "@/lib/espace";
import styles from "./Espace.module.css";

const SHOWN = 3;
const clock = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" });

const NOTES: Partial<Record<Task["kind"], string>> = {
  evaluation: "Évaluation ouverte en ce moment.",
  rattrapage: "Fiche de rattrapage, avec un pense-bête par exercice. Elle se fait comme une interrogation, sans changer de fenêtre.",
  travail: "Fiche préparée par l'enseignant.",
};

function When({ task, now }: { task: Task; now: Date }) {
  if (!task.dueAt) return <span className={styles.when}>{NOTES[task.kind] ?? "Sans date limite."}</span>;
  const time = clock.format(new Date(task.dueAt));
  // Minuit et 23 h 59 sont des dates sans heure : seul le jour compte.
  const label = formatAssessmentDate(parisDayOf(task.dueAt), time === "00:00" || time === "23:59" ? null : time);
  return (
    <span className={styles.when}>
      Pour le {label}
      {task.late ? <span className={styles.late}>, en retard</span> : `, ${inDays(daysUntil(parisDayOf(task.dueAt), now))}`}
    </span>
  );
}

/** Devoirs, fiches de rattrapage et fiches données : ce qu'il faut faire, dans l'ordre des échéances. */
export function TaskList({ tasks, finished, now }: { tasks: Task[]; finished: { id: string; title: string }[]; now: string }) {
  const [closed, setClosed] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [pending, start] = useTransition();
  const date = new Date(now);

  const open = tasks.filter((task) => !task.homeworkId || !closed.includes(task.homeworkId));
  const done = [...tasks.filter((task) => task.homeworkId && closed.includes(task.homeworkId)).map((task) => ({ id: task.homeworkId!, title: task.title })), ...finished];
  const shown = all ? open : open.slice(0, SHOWN);
  const hidden = open.slice(shown.length);
  const late = hidden.filter((task) => task.late).length;

  const finish = (id: string) =>
    start(async () => {
      const result = await markHomeworkDone(id).catch(() => ({ error: "network" }));
      setError(result.error ? "Le devoir n'a pas pu être marqué comme terminé." : null);
      if (!result.error) setClosed((current) => [...current, id]);
    });

  return (
    <section aria-labelledby="espace-a-faire">
      <h2 id="espace-a-faire">À faire</h2>
      {open.length === 0 ? <p className={styles.empty}>Aucun devoir en attente.</p> : null}
      <ul className={styles.tasks}>
        {shown.map((task) => (
          <li key={task.key} className={styles.task}>
            <div className={styles.taskTop}>
              <b>{task.href ? <Link href={task.href}>{task.title}</Link> : task.title}</b>
              {task.homeworkId ? (
                <button type="button" className={styles.go} disabled={pending} onClick={() => finish(task.homeworkId!)} aria-label={`Marquer fait : ${task.title}`}>
                  Marquer fait
                </button>
              ) : task.href ? (
                <Link href={task.href} className={styles.go} aria-label={`${task.started ? "Reprendre" : "Commencer"} : ${task.title}`}>
                  {task.started ? "Reprendre" : "Commencer"}
                </Link>
              ) : null}
            </div>
            <div className={styles.taskTop}>
              <When task={task} now={date} />
              {task.total > 0 ? (
                <span className={styles.when}>
                  {task.done}
                  <span aria-hidden="true">/</span>
                  <span className="sr-only"> exercices validés sur </span>
                  {task.total}
                </span>
              ) : null}
            </div>
            {task.description && task.description.length > 110 ? (
              <details className={styles.note}>
                <summary>Consigne</summary>
                {task.description}
              </details>
            ) : task.description ? (
              <p className={styles.note}>{task.description}</p>
            ) : null}
          </li>
        ))}
      </ul>
      {error ? (
        <p className={styles.late} role="alert">
          {error}
        </p>
      ) : null}
      {hidden.length > 0 ? (
        <button type="button" className={styles.more} onClick={() => setAll(true)}>
          Afficher {hidden.length > 1 ? `les ${hidden.length} autres` : "le dernier"}
          {late ? `, dont ${late} en retard` : ""}
        </button>
      ) : null}
      {done.length > 0 ? (
        <details className={styles.more}>
          <summary>
            {done.length} devoir{done.length > 1 ? "s" : ""} terminé{done.length > 1 ? "s" : ""}
          </summary>
          <ul>
            {done.map((item) => (
              <li key={item.id}>{item.title}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
