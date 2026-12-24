import React from "react";
import { BookOpen, Bookmark, History, Info, ListChecks, Scale, TriangleAlert } from "lucide-react";
import type { EncadreType } from "@/lib/course-parts";

/**
 * Encadré d'un cours découpé en parties (lib/course-parts.ts) : `> **Définition : réseau**` devient
 * <Encadre type="definition" etiquette="Définition" titre="réseau">. Chaque genre a sa couleur et son pictogramme.
 */

const ICONES: Partial<Record<EncadreType, React.ElementType>> = {
  definition: BookOpen,
  methode: ListChecks,
  remarque: Info,
  attention: TriangleAlert,
  retenir: Bookmark,
  histoire: History,
  regle: Scale,
};

export function Encadre({ type, etiquette, titre, children }: { type: EncadreType; etiquette: string; titre?: string; children: React.ReactNode }) {
  const Icone = ICONES[type] ?? Info;
  return (
    <aside className={`encadre encadre-${type}`}>
      <div className="encadre-tete">
        <span className="encadre-etiquette">
          <Icone size={14} aria-hidden />
          {etiquette}
        </span>
        {titre ? <span className="encadre-titre">{titre}</span> : null}
      </div>
      <div className="encadre-corps">{children}</div>
    </aside>
  );
}
