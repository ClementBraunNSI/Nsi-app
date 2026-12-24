"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CodeArea } from "@/components/lab/CodeArea";
import Workshop from "@/components/enquetes/Workshop";
import { runPython, runSql, type RunOutcome } from "@/lib/enquetes/engines";
import { clearOutcome, readOutcome, saveOutcome } from "@/lib/enquetes/progress";
import type { PublicEnquete as Enquete } from "@/lib/enquetes/types";

const STARTERS = {
  sql: "-- Commencer par lire les rapports de la forêt.\nSELECT * FROM rapports;\n",
  python: [
    "import csv",
    "",
    "# Chaque registre est un fichier CSV : rapports.csv, temoignages.csv, animaux.csv, etc.",
    'with open("rapports.csv", encoding="utf-8") as fichier:',
    "    for ligne in csv.DictReader(fichier):",
    '        print(ligne["date"], "|", ligne["lieu"], "|", ligne["description"])',
    "",
  ].join("\n"),
};

function storageKey(enquete: Enquete, language: string) {
  return `enquete-${enquete.slug}-${language}`;
}

/** Enquête en SQL ou en Python : un éditeur, un bouton, le résultat (tableau ou affichage). */
export default function CodeMode({ enquete, language }: { enquete: Enquete; language: "sql" | "python" }) {
  const [code, setCode] = useState(STARTERS[language]);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [running, setRunning] = useState(false);
  /** Python est chargé à la première recherche de la visite. */
  const [loaded, setLoaded] = useState(language === "sql");
  const codeRef = useRef(code);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey(enquete, language));
      if (saved) {
        setCode(saved);
        codeRef.current = saved;
      }
    } catch {
      /* stockage indisponible */
    }
    setOutcome(readOutcome(enquete.slug, language));
  }, [enquete, language]);

  const update = (value: string) => {
    codeRef.current = value;
    setCode(value);
    try {
      localStorage.setItem(storageKey(enquete, language), value);
    } catch {
      /* stockage indisponible */
    }
  };

  const run = async () => {
    setRunning(true);
    try {
      const next = language === "sql" ? await runSql(enquete, codeRef.current) : await runPython(enquete, codeRef.current);
      setOutcome(next);
      saveOutcome(enquete.slug, language, next);
      setLoaded(true);
    } catch (error) {
      setOutcome({ results: [], error: error instanceof Error ? error.message : String(error) });
    } finally {
      setRunning(false);
    }
  };

  return (
    <Workshop
      look="code"
      lead={<span className="fiche-fichier">{language === "sql" ? "requete.sql" : "enquete.py"}</span>}
      resetLabel="Revenir au code de départ"
      onReset={() => update(STARTERS[language])}
      runLabel="Lancer"
      running={running}
      onRun={run}
      waiting={running && !loaded ? "Chargement de Python, quelques secondes la première fois…" : null}
      outcome={outcome}
      nothing={language === "sql" ? "La requête n'a renvoyé aucune ligne." : "Le programme s'est terminé sans rien afficher : print() montre un résultat."}
      onClose={() => {
        setOutcome(null);
        clearOutcome(enquete.slug, language);
      }}
      style={{ "--lignes": code.split("\n").length } as CSSProperties}
    >
      <CodeArea
        value={code}
        onChange={update}
        language={language}
        errorLine={outcome?.errorLine}
        ariaLabel={language === "sql" ? "Requête SQL" : "Programme Python"}
        placeholder={language === "sql" ? "-- Écrire la requête ici" : "# Écrire le programme ici"}
      />
    </Workshop>
  );
}
