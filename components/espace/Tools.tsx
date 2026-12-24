import type { CSSProperties } from "react";
import Link from "next/link";
import type { Pose } from "@/components/home/renard/poses";
import { RenardNiveau } from "@/components/home/renard/RenardNiveau";
import { decorDuLieu, type SeasonId } from "@/lib/seasons";
import { Sentier } from "./Entete";
import styles from "./Eleve.module.css";

/** `decor` : un lieu du sous-bois de l'accueil ; sans lui, le paysage de la page. `place` et `large` : le renard, en part de la vue. */
type Outil = { href: string; label: string; text: string; decor?: string; pose: Pose; place: number; large: number };

/** Le reste de l'espace élève : cinq lieux du sous-bois, comme les activités de l'accueil. Le défi et les DS sont réservés aux classes. */
export function Tools({ classe, unread, challenge, saison }: { classe: string | null; unread: number; challenge: boolean; saison: SeasonId | "aucune" }) {
  const annonces = unread > 0 ? `${unread} annonce${unread > 1 ? "s" : ""} non lue${unread > 1 ? "s" : ""}` : "Annonces, dates et messages";
  const items: Outil[] = [
    { href: "/espace/classe", label: classe ? "Ma classe" : "Travail et messages", text: classe ? annonces : "Devoirs, séances et messages", decor: "calendrier", pose: 0, place: 45, large: 72 },
    ...(classe
      ? [
          { href: "/defi", label: "Défi du lundi", text: challenge ? "Un défi ouvert en ce moment" : "Un exercice inédit chaque semaine", decor: "sentier", pose: 4, place: 52, large: 62 } as Outil,
          { href: "/espace/ds", label: "Corrections des DS", text: "Sujet et corrigé, après l'épreuve", decor: "renarts", pose: 1, place: 58, large: 56 } as Outil,
        ]
      : []),
    { href: "/espace/entrainement", label: "Entraînement chronométré", text: "Quelques exercices en temps limité", pose: 3, place: 50, large: 72 },
    { href: "/espace/carnet", label: "Carnet d'erreurs", text: "Les erreurs Python passées, expliquées", decor: "enquetes", pose: 2, place: 44, large: 36 },
  ];
  return (
    <section aria-labelledby="espace-outils" className={styles.ailleurs}>
      <h2 id="espace-outils">Aussi dans l&apos;espace</h2>
      <ul className={styles.lieux} style={{ "--colonnes": items.length } as CSSProperties}>
        {items.map(({ href, label, text, decor, pose, place, large }) => (
          <li key={href}>
            <Link href={href} className={styles.lieu}>
              <span className={styles.vue}>
                <span
                  className={styles.decor}
                  data-paysage={!decor || undefined}
                  style={decor ? ({ "--jour": `url("${decorDuLieu(decor, saison, false)}")`, "--nuit": `url("${decorDuLieu(decor, saison, true)}")` } as CSSProperties) : undefined}
                />
                <span className={styles.place} style={{ left: `${place}%`, width: `${large}%` }}>
                  <RenardNiveau pose={pose} className={styles.renard} />
                </span>
              </span>
              <Sentier className={styles.passage} />
              <span className={styles.nom}>
                <b>{label}</b>
                {text}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
