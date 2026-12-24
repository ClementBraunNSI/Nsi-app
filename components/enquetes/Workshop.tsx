"use client";

import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Play, RotateCcw, X } from "lucide-react";
import type { RunOutcome } from "@/lib/enquetes/engines";
import { calm } from "@/components/sheet/motion";
import { countRows, ResultTable } from "./ResultTable";
import styles from "./Enquete.module.css";

type WorkshopProps = {
  /** Blocs sur fond clair, ou code dans l'éditeur sombre des fiches. */
  look: "blocs" | "code";
  /** À gauche de la barre : nom du fichier, ou bouton propre à cette façon d'enquêter. */
  lead: ReactNode;
  resetLabel: string;
  onReset: () => void;
  runLabel: string;
  /** Rien à lancer : pas encore de recherche. */
  disabled?: boolean;
  running: boolean;
  onRun: () => void;
  /** Annonce pendant l'attente, à la place du résultat. */
  waiting?: string | null;
  outcome: RunOutcome | null;
  /** Phrase affichée quand la recherche s'est bien passée sans rien donner. */
  nothing: string;
  onClose: () => void;
  style?: CSSProperties;
  children: ReactNode;
};

/**
 * Atelier d'une enquête, commun aux blocs, à Python et à SQL : une barre, l'espace de travail, puis le résultat de la
 * dernière recherche, qui n'apparaît que lorsqu'il existe (dessous, ou à côté sur un écran large).
 */
export default function Workshop({ look, lead, resetLabel, onReset, runLabel, disabled, running, onRun, waiting, outcome, nothing, onClose, style, children }: WorkshopProps) {
  const result = useRef<HTMLElement>(null);
  const asked = useRef(false);
  const runRef = useRef(onRun);
  useEffect(() => {
    runRef.current = () => {
      if (disabled || running) return;
      asked.current = true;
      onRun();
    };
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      runRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Après une recherche, le résultat vient à l'écran ; celui d'une visite précédente ne fait pas défiler la page.
  useEffect(() => {
    if (!outcome || !asked.current) return;
    asked.current = false;
    result.current?.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
  }, [outcome]);

  const tables = outcome?.results ?? [];
  const quiet = outcome && !outcome.error && !outcome.printed && tables.length === 0;

  return (
    <div className={styles.travail}>
      <section className={`fiche-code ${styles.atelier} ${styles[look]}${running ? " is-occupe" : ""}`} style={style} aria-label="Atelier">
        <div className={styles.barre}>
          {lead}
          <button type="button" className="fiche-depart" onClick={onReset} aria-label={resetLabel} title={resetLabel}>
            <RotateCcw size={15} aria-hidden="true" />
          </button>
          <button type="button" className={styles.lancer} onClick={() => runRef.current()} aria-disabled={disabled || running} title={`${runLabel} (Ctrl + Entrée)`}>
            {running ? <i className="fiche-tour" aria-hidden="true" /> : <Play size={14} fill="currentColor" aria-hidden="true" />}
            {runLabel}
          </button>
        </div>
        <div className={styles.espace}>{children}</div>
      </section>

      {(outcome || waiting) && (
        <section ref={result} className={`${styles.resultat}${running && outcome ? ` ${styles.attente}` : ""}`} aria-label="Résultat">
          <div className={styles.resultatHaut}>
            <p role="status">{waiting ?? (outcome?.error ? "Erreur" : tables.length === 1 ? countRows(tables[0]) : "Résultat")}</p>
            {outcome && (
              <button type="button" onClick={onClose} aria-label="Fermer le résultat" title="Fermer le résultat">
                <X size={17} aria-hidden="true" />
              </button>
            )}
          </div>
          {outcome && !waiting && (
            <>
              {outcome.printed && <pre>{outcome.printed}</pre>}
              {outcome.error && (
                <p className={styles.erreur}>
                  {outcome.error}
                  {outcome.errorLine ? ` (ligne ${outcome.errorLine})` : null}
                </p>
              )}
              {tables.map((table, index) => (
                <Fragment key={index}>
                  {tables.length > 1 && <p className={styles.compte}>{countRows(table)}</p>}
                  <ResultTable result={table} />
                </Fragment>
              ))}
              {quiet && <p className={styles.rien}>{nothing}</p>}
            </>
          )}
        </section>
      )}
    </div>
  );
}
