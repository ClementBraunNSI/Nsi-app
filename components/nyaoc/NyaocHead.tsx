import type { ReactNode } from "react";
import Link from "@/components/Lien";
import { ArrowLeft } from "lucide-react";
import { NYAOC_LABELS, nyaocHref, type NyaocNiveau } from "@/lib/nyaoc";
import styles from "./NyaocSheet.module.css";

type NyaocHeadProps = {
  title: string;
  year: number;
  niveau: NyaocNiveau;
  niveaux: NyaocNiveau[];
  /** Jour affiché : il reste le même d'une version à l'autre. */
  day?: number;
  tools?: ReactNode;
  children?: ReactNode;
};

/** Haut d'une édition : retour au choix de l'édition, titre, barre des jours, version Première ou Terminale. */
export default function NyaocHead({ title, year, niveau, niveaux, day, tools, children }: NyaocHeadProps) {
  return (
    <div className="fiche-haut">
      <div className="fiche-titre">
        <Link href="/nouvel-an" className="fiche-retour">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>New Year Advent of Code</span>
        </Link>
        <h1>{title}</h1>
      </div>
      {children}
      {(niveaux.length > 1 || tools) && (
        <div className="fiche-outils">
          {niveaux.length > 1 && (
            <nav className={styles.versions} aria-label="Version">
              {niveaux.map((item) => (
                <Link key={item} href={nyaocHref(year, item, day)} replace scroll={false} aria-current={item === niveau ? "page" : undefined}>
                  {NYAOC_LABELS[item]}
                </Link>
              ))}
            </nav>
          )}
          {tools}
        </div>
      )}
    </div>
  );
}
