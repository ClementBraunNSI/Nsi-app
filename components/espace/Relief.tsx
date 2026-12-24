import type { CSSProperties } from "react";
import { RenardNiveau } from "@/components/home/renard/RenardNiveau";
import type { Term } from "@/lib/progression";
import { showGrade } from "@/lib/student-copies";
import { Colline } from "./Entete";
import styles from "./Eleve.module.css";

export const arrondi = (mean: number) => showGrade(Math.round(mean * 10) / 10);

/** Ce qui est dit d'un trimestre sans note : il est passé, en cours ou à venir. */
const attente = (index: number, current: number) => (index < current ? "sans note, " : index === current ? "en cours, " : "à venir, ");

/**
 * Moyennes des trois trimestres : une colline par trimestre, haute comme sa moyenne sur 20. Le renard est sur celle du
 * trimestre en cours, ou à son pied tant qu'aucune note n'est publiée. Une colline mène aux notes du trimestre.
 */
export function Relief({ terms, current }: { terms: Term[]; current: number }) {
  return (
    <figure className={styles.relief} aria-label="Moyenne de chaque trimestre, sur 20">
      {[0, 5, 10, 15, 20].map((tick) => (
        <span key={tick} className={styles.repere} style={{ bottom: `${tick * 5}%` }} aria-hidden="true">
          <i>{tick}</i>
        </span>
      ))}
      {terms.map(({ index, name, months, mean }) => {
        // Sous 4, la colline est trop basse pour porter le nombre : il passe au-dessus, à côté du renard.
        const place = mean === null ? "vide" : mean < 4 ? "basse" : undefined;
        const contenu = (
          <>
            {mean === null ? null : (
              <>
                <Colline />
                <b className={styles.moyenne}>{arrondi(mean)}</b>
              </>
            )}
            {index === current ? <RenardNiveau pose={3} className={styles.renard} /> : null}
            <span className={styles.trimestre}>
              <b>{name}</b>
              <small>
                {mean === null ? attente(index, current) : ""}
                {months}
              </small>
            </span>
          </>
        );
        const style = { "--rang": index, "--h": `${(mean ?? 0) * 5}%` } as CSSProperties;
        return mean === null ? (
          <div key={index} className={styles.terre} data-place={place} style={style}>
            {contenu}
          </div>
        ) : (
          <a key={index} href={`#trimestre-${index + 1}`} className={styles.terre} data-place={place} style={style}>
            {contenu}
          </a>
        );
      })}
    </figure>
  );
}
