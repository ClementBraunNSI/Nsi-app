import Image from "next/image";
import Link from "@/components/Lien";
import { ArrowRight, Check } from "lucide-react";
import type { EspaceProgress } from "@/app/actions/espace";
import { dansLePaysage } from "@/lib/chapter-utils";
import { isComplete, type SheetProgress } from "@/lib/espace";
import { chapterHref } from "@/lib/level-chapters";
import { Steps } from "./Steps";
import eleve from "./Eleve.module.css";
import styles from "./Espace.module.css";

function SheetRow({ sheet }: { sheet: SheetProgress }) {
  if (sheet.total === 0) {
    return (
      <div className={styles.sheet}>
        <span>{sheet.name}</span>
        <small>Exercices bientôt en ligne</small>
      </div>
    );
  }
  return (
    <Link href={sheet.href} className={styles.sheet}>
      <span>{sheet.name}</span>
      <Steps steps={sheet.steps} />
      <small>
        {isComplete(sheet) ? <Check size={13} className="mr-1 inline text-[var(--accent)]" aria-hidden /> : null}
        {sheet.done}
        <span aria-hidden="true">/</span>
        <span className="sr-only"> exercices validés sur </span>
        {sheet.total}
      </small>
    </Link>
  );
}

/** Fiches données à l'élève, puis l'avancement de chaque chapitre de son niveau, qui mène à ses fiches. */
export function ChapterList({ progress }: { progress: EspaceProgress }) {
  const { level, chapters, given } = progress;
  const done = chapters.reduce((sum, chapter) => sum + chapter.done, 0);
  const total = chapters.reduce((sum, chapter) => sum + chapter.total, 0);
  return (
    <>
      {given.length > 0 ? (
        <section className={styles.donnees} aria-labelledby="espace-fiches">
          <h2 id="espace-fiches">Fiches données</h2>
          <div className={styles.given}>
            {given.map((group) => (
              <div key={group.chapter}>
                <h3>{group.chapter}</h3>
                {group.sheets.map((sheet, index) => (
                  <SheetRow key={`${sheet.href}-${index}`} sheet={sheet} />
                ))}
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <section aria-labelledby="espace-chapitres">
        <h2 id="espace-chapitres">{level ? `Progression en ${level.label}` : "Progression"}</h2>
        {level && chapters.length > 0 ? (
          <>
            <p className={eleve.aide}>
              {done} exercice{done > 1 ? "s" : ""} validé{done > 1 ? "s" : ""} sur {total}.
            </p>
            <ul className={eleve.chapitres}>
              {chapters.map((chapter) => (
                <li key={chapter.id}>
                  <Link href={chapterHref(level.folder, chapter.name)} className={eleve.chapitre}>
                    {chapter.image ? <Image src={dansLePaysage(chapter.image)} alt="" width={224} height={164} sizes="96px" /> : null}
                    <b>{chapter.name}</b>
                    <span className={eleve.jauge} aria-hidden="true">
                      <i style={{ width: `${chapter.total ? (chapter.done / chapter.total) * 100 : 0}%` }} />
                    </span>
                    <small>
                      <span className="sr-only">Exercices validés : </span>
                      {chapter.done} sur {chapter.total}
                    </small>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className={eleve.aide}>Aucune fiche commencée. Les cours sont rangés par niveau sur la page d&apos;accueil.</p>
            <Link href={level?.href ?? "/"} className={eleve.lien}>
              Choisir un cours <ArrowRight size={15} aria-hidden />
            </Link>
          </>
        )}
      </section>
    </>
  );
}
