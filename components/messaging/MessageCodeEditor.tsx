"use client";

import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import "@/lib/monaco-loader";
import { CodeArea } from "@/components/lab/CodeArea";

/** Même thème que l'éditeur des exercices. */
function defineTheme(monaco: any) {
  monaco.editor.defineTheme("orange-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "F97316", fontStyle: "bold" },
      { token: "string", foreground: "FDBA74" },
      { token: "number", foreground: "F97316" },
      { token: "comment", foreground: "737373" },
    ],
    colors: {
      "editor.background": "#1e1e1e",
      "editor.foreground": "#ffffff",
      "editorCursor.foreground": "#F97316",
      "editor.lineHighlightBackground": "#2a2a2a",
    },
  });
}

/** Comme dans le Lab : Monaco à la souris, CodeArea sur écran tactile (Monaco n'y accepte pas la saisie). */
function useTouchEditor() {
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

/** Éditeur Python de la messagerie : coloration et numéros de ligne, sans exécution. */
export function MessageCodeEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const touch = useTouchEditor();

  return (
    <div className="rounded-xl overflow-hidden border border-[var(--border)] bg-[#1e1e1e]">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#252526] text-xs text-slate-400 font-mono">
        <span>main.py</span>
        <span>{value.split("\n").length} lignes</span>
      </div>
      <div className="h-[min(22rem,55vh)]">
        {touch === null ? null : touch ? (
          <CodeArea value={value} onChange={onChange} language="python" ariaLabel="Code à envoyer" placeholder="# Code Python à envoyer" />
        ) : (
          <Editor
            height="100%"
            language="python"
            theme="orange-dark"
            beforeMount={defineTheme}
            onMount={(editor) => editor.focus()}
            value={value}
            onChange={(next) => onChange(next || "")}
            loading={<span className="text-xs text-slate-400 p-3 block">Chargement de l'éditeur</span>}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              scrollBeyondLastLine: false,
              automaticLayout: true,
              padding: { top: 12, bottom: 12 },
              overviewRulerLanes: 0,
              lineNumbersMinChars: 3,
              tabSize: 4,
              insertSpaces: true,
              ariaLabel: "Code à envoyer",
            }}
          />
        )}
      </div>
    </div>
  );
}
