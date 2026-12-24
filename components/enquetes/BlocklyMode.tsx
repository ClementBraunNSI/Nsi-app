"use client";

import { useEffect, useRef, useState } from "react";
import * as Blockly from "blockly/core";
import * as Fr from "blockly/msg/fr";
import { Database } from "lucide-react";
import Workshop from "@/components/enquetes/Workshop";
import { TOOLBOX, defineEnqueteBlocks, setBlocklySchema, starterState, workspaceToSql } from "@/lib/enquetes/blockly";
import { runSql, type RunOutcome } from "@/lib/enquetes/engines";
import { clearOutcome, readOutcome, saveOutcome } from "@/lib/enquetes/progress";
import type { PublicEnquete as Enquete } from "@/lib/enquetes/types";
import { BLOCKLY_MEDIA_URL } from "@/lib/vendor-assets";
import styles from "./Enquete.module.css";

/** Couleurs du site, par leurs variables : l'atelier suit le thème clair ou sombre de lui-même. */
const THEME = {
  name: "enquete",
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "var(--bg)",
    toolboxBackgroundColour: "var(--bg)",
    toolboxForegroundColour: "var(--fg)",
    flyoutBackgroundColour: "var(--surface-2)",
    flyoutForegroundColour: "var(--fg)",
    flyoutOpacity: 0.97,
    scrollbarColour: "var(--subtle)",
    scrollbarOpacity: 0.35,
    insertionMarkerColour: "#ea580c",
  },
  fontStyle: { family: "var(--font-geist-sans), system-ui, sans-serif", weight: "600", size: 11 },
};

function storageKey(enquete: Enquete) {
  return `enquete-${enquete.slug}-blockly`;
}

const SQL_KEY = "enquetes-voir-sql";
// Écran de salle de classe (1500 px et plus) : blocs en taille réelle, ils se lisent de plus loin. Téléphone : plus petits.
const startScale = () => (window.innerWidth >= 1500 ? 1 : window.innerWidth >= 768 ? 0.85 : 0.72);

/** Enquête avec des blocs : la recherche s'assemble, et la requête SQL correspondante se montre à la demande. */
export default function BlocklyMode({ enquete }: { enquete: Enquete }) {
  const host = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const [sql, setSql] = useState<string | null>(null);
  const [showSql, setShowSql] = useState(false);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!host.current) return;
    Blockly.setLocale(Fr as unknown as Record<string, string>);
    Blockly.Scrollbar.scrollbarThickness = 10;
    defineEnqueteBlocks();
    setBlocklySchema(enquete);

    const workspace = Blockly.inject(host.current, {
      toolbox: TOOLBOX,
      renderer: "zelos",
      theme: Blockly.Theme.defineTheme(THEME.name, THEME),
      trashcan: true,
      sounds: false,
      media: BLOCKLY_MEDIA_URL,
      zoom: { controls: true, wheel: false, startScale: startScale(), maxScale: 1.6, minScale: 0.5, scaleSpeed: 1.15 },
      move: { scrollbars: true, drag: true, wheel: true },
    });
    workspaceRef.current = workspace;

    let state: object = starterState();
    try {
      setShowSql(localStorage.getItem(SQL_KEY) === "1");
      const saved = localStorage.getItem(storageKey(enquete));
      if (saved) state = JSON.parse(saved);
    } catch {
      /* stockage indisponible ou sauvegarde illisible */
    }
    try {
      Blockly.serialization.workspaces.load(state, workspace);
    } catch {
      Blockly.serialization.workspaces.load(starterState(), workspace);
    }
    setSql(workspaceToSql(workspace));
    setOutcome(readOutcome(enquete.slug, "blockly"));

    // L'espace de départ n'est pas sauvegardé : l'enquête ne compte comme commencée qu'au premier vrai changement.
    const initial = JSON.stringify(Blockly.serialization.workspaces.save(workspace));
    const onChange = (event: Blockly.Events.Abstract) => {
      if (event.isUiEvent) return;
      setSql(workspaceToSql(workspace));
      const current = JSON.stringify(Blockly.serialization.workspaces.save(workspace));
      try {
        if (current !== initial || localStorage.getItem(storageKey(enquete))) localStorage.setItem(storageKey(enquete), current);
      } catch {
        /* stockage indisponible */
      }
    };
    workspace.addChangeListener(onChange);

    const resize = new ResizeObserver(() => Blockly.svgResize(workspace));
    resize.observe(host.current);

    return () => {
      resize.disconnect();
      workspace.dispose();
      workspaceRef.current = null;
    };
  }, [enquete]);

  const run = async () => {
    if (!sql) return;
    setRunning(true);
    try {
      const next = await runSql(enquete, sql);
      setOutcome(next);
      saveOutcome(enquete.slug, "blockly", next);
    } finally {
      setRunning(false);
    }
  };

  const reset = () => {
    const workspace = workspaceRef.current;
    if (!workspace) return;
    workspace.clear();
    Blockly.serialization.workspaces.load(starterState(), workspace);
  };

  const toggleSql = () => {
    setShowSql(!showSql);
    try {
      localStorage.setItem(SQL_KEY, showSql ? "0" : "1");
    } catch {
      /* stockage indisponible */
    }
  };

  return (
    <Workshop
      look="blocs"
      lead={
        <button type="button" className={styles.voirSql} aria-pressed={showSql} onClick={toggleSql} title="La même recherche, écrite en SQL">
          <Database size={15} aria-hidden="true" />
          Voir en SQL
        </button>
      }
      resetLabel="Remettre les blocs de départ"
      onReset={reset}
      runLabel="Lancer"
      disabled={!sql}
      running={running}
      onRun={run}
      outcome={outcome}
      nothing="Aucune ligne ne correspond."
      onClose={() => {
        setOutcome(null);
        clearOutcome(enquete.slug, "blockly");
      }}
    >
      <div ref={host} className={styles.canevas} />
      {showSql && (
        <pre className={styles.sql} aria-label="Requête SQL fabriquée par les blocs">
          {sql ?? "-- Ajouter le bloc « Chercher dans la table »."}
        </pre>
      )}
    </Workshop>
  );
}
