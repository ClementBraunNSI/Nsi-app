"use client";

import { useEffect, useState, type ReactNode } from "react";
import Editor from "@monaco-editor/react";
import "@/lib/monaco-loader";
import { FileText, RotateCcw } from "lucide-react";
import type { LabExercise } from "@/app/actions/getExercises";
import { CodeArea } from "@/components/lab/CodeArea";
import { useProjectionScale } from "@/components/projection/ProjectionShell";

type Props = {
  exercise: LabExercise;
  code: string;
  busy: boolean;
  onCodeChange: (value: string) => void;
  onReset: () => void;
  beforeMount: (monaco: any) => void;
  /** Boutons Exécuter et Vérifier repris dans la barre de l'éditeur (téléphone en paysage). */
  barActions?: ReactNode;
  /** Évaluation : pas de menu contextuel (« Coller ») ni de dépôt de fichier ou de texte extérieur. */
  lockdown?: boolean;
};

/** Monaco ne gère pas la saisie tactile : sur téléphone et tablette, on bascule sur CodeArea. */
export function useTouchEditor() {
  const [touch, setTouch] = useState<boolean | null>(null);
  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse), (max-width: 767px)");
    const update = () => setTouch(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return touch;
}

export function LabEditor({ exercise, code, busy, onCodeChange, onReset, beforeMount, barActions, lockdown = false }: Props) {
  const touch = useTouchEditor();
  // En projection, le code suit la taille du texte choisie par l'enseignant.
  const scale = useProjectionScale();
  const language = exercise.type === "sql" ? "sql" : "python";
  const mainFile = language === "sql" ? "main.sql" : "main.py";
  const files = exercise.files ?? [];
  // Fichier fourni affiché à la place du code (lecture seule) ; null : le programme.
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => setShown(null), [exercise.id]);
  const shownFile = files.find((file) => file.name === shown) ?? null;

  return (
    <div className="exercise-editor">
      <div className="exercise-editor-bar">
        {files.length > 0 ? (
          <div className="exercise-file-tabs" role="tablist" aria-label="Fichiers de l'exercice">
            <button type="button" role="tab" className="exercise-file-tab" aria-selected={!shownFile} onClick={() => setShown(null)}>
              {mainFile}
            </button>
            {files.map((file) => (
              <button
                key={file.name}
                type="button"
                role="tab"
                className="exercise-file-tab"
                aria-selected={shownFile?.name === file.name}
                onClick={() => setShown(file.name)}
                title={`Fichier fourni : ${file.name}`}
              >
                <FileText size={12} aria-hidden />
                {file.name}
              </button>
            ))}
          </div>
        ) : (
          <span className="exercise-file">{mainFile}</span>
        )}
        {barActions}
        <button
          type="button"
          onClick={onReset}
          className="exercise-icon-button"
          title="Effacer le code"
          aria-label="Effacer le code"
          disabled={busy || code.length === 0}
        >
          <RotateCcw size={14} />
        </button>
      </div>
      <div className="exercise-editor-frame">
        {touch === null ? null : touch ? (
          <CodeArea value={code} onChange={onCodeChange} language={language} />
        ) : (
          <Editor
            height="100%"
            defaultLanguage="python"
            language={language}
            theme="orange-dark"
            beforeMount={beforeMount}
            value={code}
            onChange={(value) => onCodeChange(value || "")}
            loading={<span className="exercise-editor-loading">Chargement de l'éditeur</span>}
            options={{
              minimap: { enabled: false },
              fontSize: Math.round(14 * scale),
              scrollBeyondLastLine: false,
              wordWrap: "on",
              automaticLayout: true,
              padding: { top: 14, bottom: 14 },
              overviewRulerLanes: 0,
              renderLineHighlight: "line",
              lineNumbersMinChars: 3,
              contextmenu: !lockdown,
              dropIntoEditor: { enabled: !lockdown },
            }}
          />
        )}
        {shownFile ? (
          <div className="exercise-datafile" role="tabpanel" aria-label={shownFile.name}>
            <p className="exercise-datafile-note">
              Fichier fourni, en lecture seule. Le programme l&apos;ouvre avec <code>open(&quot;{shownFile.name}&quot;)</code> : il est
              recréé tel quel à chaque exécution et à chaque vérification.
            </p>
            <pre>{shownFile.content}</pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}
