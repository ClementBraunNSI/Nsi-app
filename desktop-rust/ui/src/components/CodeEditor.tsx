// Éditeur Monaco embarqué dans l'application (aucun chargement depuis Internet), coloration Python.
import { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor/editor/editor.api';
import 'monaco-editor/languages/definitions/python/register';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';

declare global {
  interface Window {
    MonacoEnvironment?: { getWorker: () => Worker };
  }
}

window.MonacoEnvironment = { getWorker: () => new EditorWorker() };

monaco.editor.defineTheme('taniere-sombre', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: 'FB923C', fontStyle: 'bold' },
    { token: 'string', foreground: 'FDBA74' },
    { token: 'number', foreground: 'F97316' },
    { token: 'comment', foreground: '6B665E', fontStyle: 'italic' },
  ],
  colors: {
    'editor.background': '#0B0E14',
    'editor.foreground': '#F3EEE6',
    'editorCursor.foreground': '#FB923C',
    'editor.lineHighlightBackground': '#141A24',
    'editorLineNumber.foreground': '#3E4656',
    'editorLineNumber.activeForeground': '#FB923C',
    'editor.selectionBackground': '#EA580C55',
  },
});

type Props = {
  value: string;
  onChange: (value: string) => void;
  fontSize: number;
};

export function CodeEditor({ value, onChange, fontSize }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  useEffect(() => {
    if (!host.current) return;
    const instance = monaco.editor.create(host.current, {
      value,
      language: 'python',
      theme: 'taniere-sombre',
      fontSize,
      fontFamily: "'Cascadia Code', Consolas, 'SF Mono', Menlo, monospace",
      minimap: { enabled: false },
      automaticLayout: true,
      scrollBeyondLastLine: false,
      tabSize: 4,
      insertSpaces: true,
      renderWhitespace: 'boundary',
      padding: { top: 14 },
      smoothScrolling: true,
      cursorBlinking: 'phase',
      fixedOverflowWidgets: true,
    });
    instance.onDidChangeModelContent(() => changeRef.current(instance.getValue()));
    editor.current = instance;
    instance.focus();
    return () => {
      instance.dispose();
      editor.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const instance = editor.current;
    if (instance && instance.getValue() !== value) instance.setValue(value);
  }, [value]);

  useEffect(() => {
    editor.current?.updateOptions({ fontSize });
  }, [fontSize]);

  return <div className="editor-host" ref={host} />;
}
