"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Medal, NotebookPen } from "lucide-react";
import type { HomeDashboard } from "@/app/actions/home";
import styles from "@/app/accueil.module.css";

/** Élève connecté : la fiche à reprendre, le prochain devoir et les derniers badges. */
export function CarteEleve({ dashboard }: { dashboard: HomeDashboard }) {
  const { firstName, level, resume, homework, badges, badgeCount, badgeTotal } = dashboard;
  const heure = new Date().getHours();
  const part = resume && resume.total ? Math.round((resume.done / resume.total) * 100) : 0;
  const echeance = homework?.dueAt
    ? new Date(homework.dueAt).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    : null;
  return (
    <section className={styles.carte} aria-labelledby="accueil-eleve">
      <h2 id="accueil-eleve">
        {heure < 5 || heure >= 18 ? "Bonsoir" : "Bonjour"}
        {firstName ? ` ${firstName}` : ""}
      </h2>
      {level ? (
        <p>
          {level.label} : {level.percent} % du parcours terminé
        </p>
      ) : null}
      {resume ? (
        <div className={styles.reprise}>
          <span>
            {resume.done > 0 ? "À reprendre" : "Prochaine étape"} : {resume.chapter}
          </span>
          <b>{resume.title}</b>
          <span className={styles.jauge} aria-hidden="true">
            <i style={{ width: `${part}%` }} />
          </span>
          <span>
            {resume.done} exercice{resume.done > 1 ? "s" : ""} sur {resume.total}
          </span>
        </div>
      ) : (
        <div className={styles.reprise}>
          <b>Toutes les fiches du niveau sont terminées</b>
        </div>
      )}
      <Link href={resume?.href || level?.href || "/espace"} className={styles.bouton}>
        {resume ? (resume.done > 0 ? "Continuer" : "Commencer") : "Revoir le niveau"} <ArrowRight size={20} aria-hidden />
      </Link>
      <div className={styles.taches}>
        <Link href={homework?.href || "/espace"}>
          <NotebookPen size={20} aria-hidden />
          <span>
            <b>{homework ? (echeance ? `Devoir pour ${echeance}` : "Devoir") : "Devoirs"}</b>
            {homework ? homework.title : "Aucun devoir à rendre"}
          </span>
        </Link>
        <Link href="/espace">
          <Medal size={20} aria-hidden />
          <span>
            <b>
              Badges : {badgeCount}
              {badgeTotal ? ` sur ${badgeTotal}` : ""}
            </b>
            {badges.length ? (
              <span className={styles.badges}>
                {badges.slice(0, 5).map((badge) => (
                  <Image key={badge.courseId} src={badge.src} alt={badge.name} width={32} height={32} />
                ))}
              </span>
            ) : (
              "Une fiche validée donne un premier badge"
            )}
          </span>
        </Link>
      </div>
    </section>
  );
}

/** Compte connecté sans parcours d'élève (enseignant, invité), ou parcours qui n'a pas pu être lu. */
export function CarteCompte({ enseignant }: { enseignant: boolean }) {
  return (
    <section className={styles.carte} aria-labelledby="accueil-compte">
      <h2 id="accueil-compte">Connexion active</h2>
      <p>{enseignant ? "Classes, exercices et évaluations sont dans l'administration." : "Les cours et les exercices ouverts à ce compte sont dans son espace."}</p>
      <Link href={enseignant ? "/admin" : "/espace"} className={styles.bouton}>
        {enseignant ? "Ouvrir l'administration" : "Ouvrir l'espace"} <ArrowRight size={20} aria-hidden />
      </Link>
    </section>
  );
}
