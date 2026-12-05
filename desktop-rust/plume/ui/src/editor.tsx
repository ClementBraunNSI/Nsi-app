// Éditeur Monaco embarqué (aucun chargement depuis Internet), réglé pour écrire du Markdown : retour à la ligne
// automatique, coloration des titres, du gras, des liens et du code. Les boutons de la barre d'outils passent par
// les fonctions exposées (`wrap`, `prefixLines`, `insert`), qui montrent la syntaxe insérée.
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as monaco from 'monaco-editor/editor/editor.api';
import 'monaco-editor/languages/definitions/markdown/register';
import 'monaco-editor/languages/definitions/python/register';
import 'monaco-editor/languages/definitions/javascript/register';
import 'monaco-editor/languages/definitions/html/register';
import 'monaco-editor/languages/definitions/css/register';
import 'monaco-editor/languages/definitions/sql/register';
import 'monaco-editor/languages/definitions/shell/register';
import 'monaco-editor/languages/definitions/java/register';
import 'monaco-editor/languages/definitions/cpp/register';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';

declare global {
  interface Window {
    MonacoEnvironment?: { getWorker: () => Worker };
  }
}

window.MonacoEnvironment = { getWorker: () => new EditorWorker() };

const commun = [
  { token: 'keyword.md', fontStyle: 'bold' },
  { token: 'strong.md', fontStyle: 'bold' },
  { token: 'emphasis.md', fontStyle: 'italic' },
];

monaco.editor.defineTheme('plume-clair', {
  base: 'vs',
  inherit: true,
  rules: [
    ...commun,
    { token: 'keyword', foreground: 'C2410C', fontStyle: 'bold' },
    { token: 'string', foreground: '1D4ED8' },
    { token: 'string.link', foreground: '1D4ED8' },
    { token: 'variable', foreground: '9A3412' },
    { token: 'variable.source', foreground: '9A3412' },
    { token: 'comment', foreground: '8A8378', fontStyle: 'italic' },
    { token: 'number', foreground: 'B45309' },
  ],
  colors: {
    'editor.background': '#FFFCF8',
    'editor.foreground': '#14110E',
    'editorCursor.foreground': '#EA580C',
    'editor.lineHighlightBackground': '#F4EEE6',
    'editorLineNumber.foreground': '#C4BBAE',
    'editorLineNumber.activeForeground': '#EA580C',
    'editor.selectionBackground': '#FDBA7466',
  },
});

monaco.editor.defineTheme('plume-sombre', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    ...commun,
    { token: 'keyword', foreground: 'FB923C', fontStyle: 'bold' },
    { token: 'string', foreground: '93C5FD' },
    { token: 'string.link', foreground: '93C5FD' },
    { token: 'variable', foreground: 'FDBA74' },
    { token: 'variable.source', foreground: 'FDBA74' },
    { token: 'comment', foreground: '7C766C', fontStyle: 'italic' },
    { token: 'number', foreground: 'F97316' },
  ],
  colors: {
    'editor.background': '#0D1118',
    'editor.foreground': '#F6F1EA',
    'editorCursor.foreground': '#FB923C',
    'editor.lineHighlightBackground': '#151B26',
    'editorLineNumber.foreground': '#3E4656',
    'editorLineNumber.activeForeground': '#FB923C',
    'editor.selectionBackground': '#EA580C55',
  },
});

export function setEditorTheme(theme: 'clair' | 'sombre') {
  monaco.editor.setTheme(theme === 'clair' ? 'plume-clair' : 'plume-sombre');
}

const LANGAGES: Record<string, string> = {
  py: 'python',
  python: 'python',
  js: 'javascript',
  javascript: 'javascript',
  json: 'javascript',
  html: 'html',
  xml: 'html',
  css: 'css',
  sql: 'sql',
  bash: 'shell',
  sh: 'shell',
  shell: 'shell',
  console: 'shell',
  java: 'java',
  c: 'cpp',
  cpp: 'cpp',
  'c++': 'cpp',
  md: 'markdown',
  markdown: 'markdown',
};

/** Coloration des blocs de code du rendu, avec les couleurs de l'éditeur (le thème de Monaco vaut pour toute la page). */
export async function colorCodeBlocks(blocs: Iterable<HTMLElement>, theme: 'clair' | 'sombre') {
  setEditorTheme(theme);
  await Promise.all(
    Array.from(blocs).map(async (code) => {
      const langage = /language-([\w+#-]+)/.exec(code.className)?.[1]?.toLowerCase() ?? '';
      const id = LANGAGES[langage];
      if (!id) return;
      try {
        // Sans le retour à la ligne final (ajouté par marked), qui deviendrait une ligne vide sous le code.
        code.innerHTML = await monaco.editor.colorize((code.textContent ?? '').replace(/\n$/, ''), id, { tabSize: 4 });
        code.classList.add('colore');
      } catch {
        // Coloration impossible : le code reste affiché sans couleurs.
      }
    }),
  );
}

export type EditorHandle = {
  focus(): void;
  /** Entoure la sélection (ou un texte d'exemple sélectionné ensuite). */
  wrap(before: string, after: string, placeholder: string): void;
  /** Remplace le début de chaque ligne sélectionnée (titres, listes, citations). */
  prefixLines(prefix: (index: number, line: string) => string): void;
  /** Insère un bloc ; `select` désigne la partie à sélectionner ensuite, pour la remplacer en tapant. */
  insert(text: string, select?: string): void;
  revealTop(): void;
  /** Place le curseur au début de la ligne (à partir de 1) et la montre en haut de l'éditeur. */
  revealLine(line: number): void;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  onScrollRatio?: (ratio: number) => void;
  fontSize: number;
  theme: 'clair' | 'sombre';
  shortcuts: Partial<Record<'save' | 'open' | 'new' | 'bold' | 'italic' | 'link', () => void>>;
};

export const Editor = forwardRef<EditorHandle, Props>(function Editor({ value, onChange, onScrollRatio, fontSize, theme, shortcuts }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const scrollRef = useRef(onScrollRatio);
  scrollRef.current = onScrollRatio;
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  useEffect(() => {
    if (!host.current) return;
    setEditorTheme(theme);
    const instance = monaco.editor.create(host.current, {
      value,
      language: 'markdown',
      fontSize,
      fontFamily: "'Cascadia Code', Consolas, 'SF Mono', Menlo, monospace",
      lineHeight: Math.round(fontSize * 1.6),
      wordWrap: 'on',
      wrappingIndent: 'same',
      minimap: { enabled: false },
      automaticLayout: true,
      scrollBeyondLastLine: false,
      tabSize: 2,
      insertSpaces: true,
      renderWhitespace: 'boundary',
      padding: { top: 18, bottom: 18 },
      smoothScrolling: true,
      cursorBlinking: 'phase',
      fixedOverflowWidgets: true,
      lineNumbersMinChars: 3,
      folding: false,
      renderLineHighlight: 'line',
      quickSuggestions: false,
      suggestOnTriggerCharacters: false,
      wordBasedSuggestions: 'off',
      unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: false },
    });
    instance.onDidChangeModelContent(() => changeRef.current(instance.getValue()));
    instance.onDidScrollChange((event) => {
      if (!event.scrollTopChanged) return;
      const max = event.scrollHeight - instance.getLayoutInfo().height;
      scrollRef.current?.(max > 0 ? event.scrollTop / max : 0);
    });
    const raccourci = (nom: keyof Props['shortcuts']) => () => shortcutsRef.current[nom]?.();
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, raccourci('save'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyO, raccourci('open'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyN, raccourci('new'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyB, raccourci('bold'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyI, raccourci('italic'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyK, raccourci('link'));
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
    if (instance && instance.getValue() !== value) {
      instance.setValue(value);
      instance.setScrollTop(0);
    }
  }, [value]);

  useEffect(() => {
    editor.current?.updateOptions({ fontSize, lineHeight: Math.round(fontSize * 1.6) });
  }, [fontSize]);

  useEffect(() => setEditorTheme(theme), [theme]);

  useImperativeHandle(ref, () => ({
    focus: () => editor.current?.focus(),
    revealTop: () => editor.current?.setScrollTop(0),
    revealLine(line) {
      const instance = editor.current;
      if (!instance) return;
      instance.setPosition({ lineNumber: line, column: 1 });
      instance.revealLineNearTop(line);
      instance.focus();
    },
    wrap(before, after, placeholder) {
      const instance = editor.current;
      const model = instance?.getModel();
      const selection = instance?.getSelection();
      if (!instance || !model || !selection) return;
      const choisi = model.getValueInRange(selection);
      const texte = choisi || placeholder;
      instance.executeEdits('plume', [{ range: selection, text: before + texte + after, forceMoveMarkers: true }]);
      const debut = model.getPositionAt(model.getOffsetAt(selection.getStartPosition()) + before.length);
      const fin = model.getPositionAt(model.getOffsetAt(debut) + texte.length);
      instance.setSelection(new monaco.Selection(debut.lineNumber, debut.column, fin.lineNumber, fin.column));
      instance.focus();
    },
    prefixLines(prefix) {
      const instance = editor.current;
      const model = instance?.getModel();
      const selection = instance?.getSelection();
      if (!instance || !model || !selection) return;
      const premiere = selection.startLineNumber;
      const derniere = selection.endColumn === 1 && selection.endLineNumber > premiere ? selection.endLineNumber - 1 : selection.endLineNumber;
      const lignes: string[] = [];
      for (let n = premiere; n <= derniere; n += 1) lignes.push(prefix(n - premiere, model.getLineContent(n)));
      const zone = new monaco.Range(premiere, 1, derniere, model.getLineMaxColumn(derniere));
      instance.executeEdits('plume', [{ range: zone, text: lignes.join('\n'), forceMoveMarkers: true }]);
      instance.setSelection(new monaco.Selection(premiere, 1, derniere, model.getLineMaxColumn(derniere)));
      instance.focus();
    },
    insert(text, select) {
      const instance = editor.current;
      const model = instance?.getModel();
      const selection = instance?.getSelection();
      if (!instance || !model || !selection) return;
      // Un bloc commence sur une ligne vide : ligne vide ajoutée avant si le curseur suit du texte.
      const avant = model.getValueInRange(new monaco.Range(1, 1, selection.startLineNumber, selection.startColumn));
      const separation = avant.trim() === '' ? '' : avant.endsWith('\n\n') ? '' : avant.endsWith('\n') ? '\n' : '\n\n';
      const insere = separation + text;
      const depart = model.getOffsetAt(selection.getStartPosition());
      instance.executeEdits('plume', [{ range: selection, text: insere, forceMoveMarkers: true }]);
      const position = select ? insere.indexOf(select) : -1;
      if (position >= 0) {
        const debut = model.getPositionAt(depart + position);
        const fin = model.getPositionAt(depart + position + select!.length);
        instance.setSelection(new monaco.Selection(debut.lineNumber, debut.column, fin.lineNumber, fin.column));
      }
      instance.revealPositionInCenterIfOutsideViewport(instance.getPosition()!);
      instance.focus();
    },
  }));

  return <div className="editeur-hote" ref={host} />;
});
