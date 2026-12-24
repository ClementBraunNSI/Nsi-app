import type { ElementType, ReactNode } from "react";
import { BookOpen, Bookmark, History, Info, ListChecks, NotebookPen, Scale, ScanSearch, StickyNote, Target, TriangleAlert } from "lucide-react";
import type { EncadreType } from "@/lib/course-parts";
import { admonitionNotion } from "@/lib/course-reading";
import Apparition from "./Apparition";

/**
 * Notion importante d'un cours (définition, méthode, attention, à retenir…) dans la grille de lecture. Chaque genre se
 * reconnaît à son pictogramme, à son nom et à sa couleur. Écrite en citation dans content/ (lib/course-parts.ts).
 */

const PICTOS: Record<EncadreType, ElementType> = {
  definition: BookOpen,
  methode: ListChecks,
  remarque: Info,
  attention: TriangleAlert,
  retenir: Bookmark,
  histoire: History,
  regle: Scale,
  objectif: Target,
  exemple: ScanSearch,
  exercice: NotebookPen,
  note: StickyNote,
};

/** Genres listés dans « Dans cette partie » : ce qui se cherche en révisant. */
const LISTED = new Set<EncadreType>(["definition", "methode", "attention", "retenir", "regle", "note"]);

/** Un titre peut contenir du code entre accents graves (« `print` n'est pas `return` »). */
function withCode(text: string): ReactNode {
  return text.split(/(`[^`]+`)/).map((part, index) => (part.startsWith("`") && part.length > 2 ? <code key={index}>{part.slice(1, -1)}</code> : part));
}

export function Notion({ type, etiquette, titre, children }: { type: EncadreType; etiquette?: string; titre?: string; children: ReactNode }) {
  const Picto = PICTOS[type] ?? Info;
  const name = (titre || etiquette || "").replace(/`/g, "");
  return (
    <Apparition as="aside" mouvement="lavis" className={`notion notion-${type}`} repere={LISTED.has(type) ? name : undefined}>
      <div className="notion-tete">
        <span className="notion-picto">
          <Picto size={18} aria-hidden />
        </span>
        <p>
          {etiquette ? <span className="notion-genre">{withCode(etiquette)}</span> : null}
          {titre ? <span className="notion-titre">{withCode(titre)}</span> : null}
        </p>
      </div>
      <div className="notion-corps">{children}</div>
    </Apparition>
  );
}

export function NotionAdmonition({ type, title, children }: { type: string; title?: string; children: ReactNode }) {
  return <Notion {...admonitionNotion(type, title)}>{children}</Notion>;
}
