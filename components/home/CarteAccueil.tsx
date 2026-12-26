"use client";

import Link from "@/components/Lien";
import { ArrowRight, Play } from "lucide-react";
import type { HomeDashboard } from "@/lib/accueil-server";
import styles from "@/app/accueil.module.css";

/** Élève connecté : le bouton qui ramène à la fiche en cours, ou à la suivante. `avance` : la page est affichée, sa cible se prépare. */
export function Reprendre({ dashboard: { resume, level }, avance }: { dashboard: HomeDashboard; avance: boolean }) {
  if (!resume) {
    return (
      <Link href={level?.href ?? "#niveaux"} avance={avance && level !== null} className={styles.reprendre}>
        <span className={styles.lecture}>
          <Play size={20} aria-hidden />
        </span>
        <span>
          <small>{level ? "Toutes les fiches du niveau sont terminées" : "Pour commencer"}</small>
          <b>{level ? `Revoir ${level.label}` : "Choisir un niveau"}</b>
        </span>
      </Link>
    );
  }
  return (
    <Link href={resume.href} avance={avance} className={styles.reprendre}>
      <span className={styles.lecture}>
        <Play size={20} aria-hidden />
      </span>
      <span>
        <small>{resume.done > 0 ? "Reprendre la fiche en cours" : "Commencer la fiche suivante"}</small>
        <b>{resume.title}</b>
        <span>{resume.chapter}</span>
        <span className={styles.jauge} aria-hidden="true">
          <i style={{ width: `${resume.total ? Math.round((resume.done / resume.total) * 100) : 0}%` }} />
        </span>
      </span>
      <em>
        <span className="sr-only">Exercices validés : </span>
        {resume.done} sur {resume.total}
      </em>
    </Link>
  );
}

/** Ce qui attend l'élève, en une phrase : prochain devoir, évaluations ouvertes, défi du lundi. Rien s'il n'y a rien. */
export function AFaire({ dashboard: { homework, evaluations, challenge } }: { dashboard: HomeDashboard }) {
  const jour = homework?.dueAt ? new Date(homework.dueAt).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : null;
  const items = [
    ...(homework ? [{ href: homework.href ?? "/espace/classe", texte: `${homework.title}${jour ? `, pour ${jour}` : ""}` }] : []),
    ...(evaluations.length > 2 ? [{ href: "/evaluations", texte: `${evaluations.length} évaluations` }] : evaluations.map(({ id, title }) => ({ href: `/evaluations/${id}`, texte: title }))),
    ...(challenge ? [{ href: "/defi", texte: "défi du lundi" }] : []),
  ];
  if (items.length === 0) return null;
  return (
    <p className={styles.aFaire}>
      À faire :{" "}
      {items.map(({ href, texte }, index) => (
        <span key={href}>
          {index === 0 ? "" : index === items.length - 1 ? " et " : ", "}
          <Link href={href}>{texte}</Link>
        </span>
      ))}
      .
    </p>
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
