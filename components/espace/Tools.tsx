import type { CSSProperties } from "react";
import Link from "@/components/Lien";
import type { Pose } from "@/components/home/renard/poses";
import { RenardNiveau } from "@/components/home/renard/RenardNiveau";
import { decorDe, type Decor, type SeasonId } from "@/lib/seasons";
import { Sentier } from "./Entete";
import styles from "./Eleve.module.css";

/** Décor du même nom (public/images/espace, scripts/blender/decors_espace.py), puis le renard : sa place et sa largeur, en part de la vue. */
type Outil = { href: string; label: string; text: string; lieu: "classe" | "defi" | "ds" | "entrainement" | "carnet"; pose: Pose; place: number; large: number; tourne?: boolean };

/** Les cinq lieux existent en vert, en automne et sous la neige. */
const MONDES: Record<Decor, string> = { lisiere: "lisiere", automne: "automne", hiver: "neige", noel: "neige" };

/** Le reste de l'espace élève : un lieu du sous-bois par outil, comme les activités de l'accueil. Le défi et les DS sont réservés aux classes. */
export function Tools({ classe, unread, challenge, saison }: { classe: string | null; unread: number; challenge: boolean; saison: SeasonId | "aucune" }) {
  const monde = MONDES[decorDe(saison)];
  const annonces = unread > 0 ? `${unread} annonce${unread > 1 ? "s" : ""} non lue${unread > 1 ? "s" : ""}` : "Annonces, dates et messages";
  const tous: Outil[] = [
    { href: "/espace/classe", label: classe ? "Ma classe" : "Travail et messages", text: classe ? annonces : "Devoirs, séances et messages", lieu: "classe", pose: 0, place: 44, large: 66 },
    { href: "/defi", label: "Défi du lundi", text: challenge ? "Un défi ouvert en ce moment" : "Un exercice inédit chaque semaine", lieu: "defi", pose: 4, place: 40, large: 58 },
    { href: "/espace/ds", label: "Corrections des DS", text: "Sujet et corrigé, après l'épreuve", lieu: "ds", pose: 1, place: 66, large: 50, tourne: true },
    { href: "/espace/entrainement", label: "Entraînement chronométré", text: "Quelques exercices en temps limité", lieu: "entrainement", pose: 3, place: 42, large: 66 },
    { href: "/espace/carnet", label: "Carnet d'erreurs", text: "Les erreurs Python passées, expliquées", lieu: "carnet", pose: 2, place: 69, large: 34 },
  ];
  const items = classe ? tous : tous.filter(({ lieu }) => lieu !== "defi" && lieu !== "ds");
  return (
    <section aria-labelledby="espace-outils" className={styles.ailleurs}>
      <h2 id="espace-outils">Aussi dans l&apos;espace</h2>
      <ul className={styles.lieux} style={{ "--colonnes": items.length } as CSSProperties}>
        {items.map(({ href, label, text, lieu, pose, place, large, tourne }) => (
          <li key={href}>
            <Link href={href} className={styles.lieu}>
              <span className={styles.vue}>
                <span className={styles.decor} style={{ "--jour": `url("/images/espace/${lieu}-${monde}-jour.webp")`, "--nuit": `url("/images/espace/${lieu}-${monde}-nuit.webp")` } as CSSProperties} />
                <span className={styles.place} data-tourne={tourne || undefined} style={{ left: `${place}%`, width: `${large}%` }}>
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
