import Image from "next/image";
import type { FoxMood, SheetProgress } from "@/lib/espace";
import styles from "./Espace.module.css";

const FOXES: Record<FoxMood, string> = {
  repos: "/images/fox_0.png",
  assis: "/images/fox_2.png",
  marche: "/images/fox_3.png",
  bond: "/images/fox_4.png",
};

function status(resume: SheetProgress | null, tasks: number) {
  if (!resume) return tasks === 0 ? "Aucun travail en attente." : "Le travail à faire est rangé par date.";
  const left = resume.total - resume.done;
  if (resume.done === 0) return `Prochaine fiche : «\u00a0${resume.name}\u00a0», ${resume.total} exercice${resume.total > 1 ? "s" : ""}.`;
  return `Encore ${left} exercice${left > 1 ? "s" : ""} pour terminer «\u00a0${resume.name}\u00a0».`;
}

/** Prénom, niveau et classe, et une phrase qui dit où en est l'élève. La pose du renard suit la même information. */
export function EspaceHead({ name, place, mood, resume, tasks }: { name: string; place: string; mood: FoxMood; resume: SheetProgress | null; tasks: number }) {
  return (
    <div className={styles.head}>
      {place ? <span className={styles.place}>{place}</span> : null}
      <h1>Bonjour{name ? ` ${name}` : ""}</h1>
      <p>{status(resume, tasks)}</p>
      <Image src={FOXES[mood]} alt="" width={448} height={448} sizes="224px" className={`${styles.fox} ${styles[mood]}`} priority />
    </div>
  );
}
