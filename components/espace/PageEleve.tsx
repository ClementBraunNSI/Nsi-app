import type { ReactNode } from "react";
import "@/app/cours/paysage.css";
import Lisiere from "@/components/cours/Lisiere";
import { decorDe, type SeasonId } from "@/lib/seasons";
import eleve from "./Eleve.module.css";
import { Entete, type SceneEleve } from "./Entete";
import espace from "./Espace.module.css";

/**
 * Évaluations, Défi du lundi, Ma classe : le titre dans le ciel, une scène posée sur une colline, puis le contenu écrit à même
 * le sol.
 */
export function PageEleve({ titre, texte, scene, saison, children }: { titre: string; texte?: ReactNode; scene: SceneEleve; saison: SeasonId | "aucune"; children: ReactNode }) {
  return (
    <div className={`course-shell lvl-page ${eleve.page}`} data-decor={decorDe(saison)}>
      <Entete titre={titre} texte={texte} scene={scene} />
      <div className={`${eleve.bande} ${eleve.corps} ${espace.page} sur-sol`}>{children}</div>
      <Lisiere />
    </div>
  );
}
