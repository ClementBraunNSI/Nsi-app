// Éditeur Monaco embarqué (aucun chargement depuis Internet) : un modèle par fichier (la page et chacune de ses
// feuilles de style), avec son propre historique d'annulation. Les services HTML et CSS de Monaco donnent la
// complétion et les pastilles de couleur ; les erreurs viennent de l'analyse en français (analyse.ts), montrées
// en soulignés. Les boutons de la barre d'outils passent par les fonctions exposées (`wrap`, `insert`…), qui
// écrivent le code dans le texte.
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as monaco from 'monaco-editor/editor/editor.api';
import 'monaco-editor/languages/definitions/html/register';
import 'monaco-editor/languages/definitions/css/register';
import { cssDefaults } from 'monaco-editor/languages/features/css/register';
import 'monaco-editor/languages/features/html/register';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import CssWorker from 'monaco-editor/language/css/css.worker?worker';
import HtmlWorker from 'monaco-editor/language/html/html.worker?worker';
import type { Probleme } from './analyse';

declare global {
  interface Window {
    MonacoEnvironment?: { getWorker: (id: string, label: string) => Worker };
  }
}

window.MonacoEnvironment = {
  getWorker: (_id, label) => (label === 'css' ? new CssWorker() : label === 'html' ? new HtmlWorker() : new EditorWorker()),
};

// Diagnostics anglais de Monaco désactivés : l'analyse de Pelage les remplace, en français.
cssDefaults.setOptions({ ...cssDefaults.options, validate: false });

monaco.editor.defineTheme('pelage-clair', {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'tag', foreground: 'C2410C', fontStyle: 'bold' },
    { token: 'delimiter.html', foreground: '9A3412' },
    { token: 'attribute.name', foreground: '7C3AED' },
    { token: 'attribute.value', foreground: '1D4ED8' },
    { token: 'attribute.value.html', foreground: '1D4ED8' },
    { token: 'comment', foreground: '8A8378', fontStyle: 'italic' },
    { token: 'metatag', foreground: '8A8378' },
    { token: 'attribute.name.css', foreground: '1D4ED8' },
    { token: 'attribute.value.css', foreground: '14110E' },
    { token: 'attribute.value.number.css', foreground: 'B45309' },
    { token: 'attribute.value.unit.css', foreground: 'B45309' },
    { token: 'attribute.value.hex.css', foreground: 'B45309' },
    { token: 'tag.css', foreground: 'C2410C', fontStyle: 'bold' },
    { token: 'string', foreground: '15803D' },
    { token: 'keyword', foreground: '7C3AED' },
  ],
  colors: {
    'editor.background': '#FFFCF8',
    'editor.foreground': '#14110E',
    'editorCursor.foreground': '#EA580C',
    'editor.lineHighlightBackground': '#F4EEE6',
    'editorLineNumber.foreground': '#C4BBAE',
    'editorLineNumber.activeForeground': '#EA580C',
    'editor.selectionBackground': '#FDBA7466',
    'editorIndentGuide.background1': '#EDE6DC',
  },
});

monaco.editor.defineTheme('pelage-sombre', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'tag', foreground: 'FB923C', fontStyle: 'bold' },
    { token: 'delimiter.html', foreground: 'FDBA74' },
    { token: 'attribute.name', foreground: 'C4B5FD' },
    { token: 'attribute.value', foreground: '93C5FD' },
    { token: 'attribute.value.html', foreground: '93C5FD' },
    { token: 'comment', foreground: '7C766C', fontStyle: 'italic' },
    { token: 'metatag', foreground: '7C766C' },
    { token: 'attribute.name.css', foreground: '93C5FD' },
    { token: 'attribute.value.css', foreground: 'F6F1EA' },
    { token: 'attribute.value.number.css', foreground: 'FDBA74' },
    { token: 'attribute.value.unit.css', foreground: 'FDBA74' },
    { token: 'attribute.value.hex.css', foreground: 'FDBA74' },
    { token: 'tag.css', foreground: 'FB923C', fontStyle: 'bold' },
    { token: 'string', foreground: '86EFAC' },
    { token: 'keyword', foreground: 'C4B5FD' },
  ],
  colors: {
    'editor.background': '#0D1118',
    'editor.foreground': '#F6F1EA',
    'editorCursor.foreground': '#FB923C',
    'editor.lineHighlightBackground': '#151B26',
    'editorLineNumber.foreground': '#3E4656',
    'editorLineNumber.activeForeground': '#FB923C',
    'editor.selectionBackground': '#EA580C55',
    'editorIndentGuide.background1': '#1C2330',
  },
});

export type Fichier = { id: string; langage: 'html' | 'css'; contenu: string };

export type EditorHandle = {
  focus(): void;
  /** Entoure la sélection (ou un texte d'exemple sélectionné ensuite). */
  wrap(before: string, after: string, placeholder: string): void;
  /** Insère du texte à la place du curseur, dans la ligne. */
  insertInline(text: string, select?: string): void;
  /**
   * Insère un bloc sur ses propres lignes, sous la ligne du curseur, avec son retrait (un cran de plus après une
   * ligne qui ouvre un bloc). `select` désigne la partie à sélectionner ensuite, pour la remplacer en tapant.
   */
  insert(text: string, select?: string): void;
  /** Affiche un fichier dans l'éditeur, curseur et défilement retrouvés. */
  show(id: string): void;
  /** Montre et sélectionne un passage d'un fichier (problème cliqué dans la liste). */
  reveal(id: string, start: number, end: number): void;
};

type Props = {
  /** Change à chaque nouvelle page : les historiques d'annulation repartent de zéro. */
  projectKey: string;
  files: Fichier[];
  active: string;
  onChange: (id: string, value: string) => void;
  problems: Probleme[];
  fontSize: number;
  theme: 'clair' | 'sombre';
  suggestions: boolean;
  shortcuts: Partial<Record<'save' | 'open' | 'new' | 'bold' | 'italic', () => void>>;
};

const GRAVITE = {
  erreur: monaco.MarkerSeverity.Error,
  attention: monaco.MarkerSeverity.Warning,
  conseil: monaco.MarkerSeverity.Info,
};

/** Remplace le texte du modèle en ne touchant que la partie qui change : curseur et annulation restent. */
function remplacerDoucement(model: monaco.editor.ITextModel, valeur: string) {
  const avant = model.getValue();
  if (avant === valeur) return;
  let debut = 0;
  while (debut < avant.length && debut < valeur.length && avant[debut] === valeur[debut]) debut += 1;
  let fin = 0;
  while (fin < avant.length - debut && fin < valeur.length - debut && avant[avant.length - 1 - fin] === valeur[valeur.length - 1 - fin]) fin += 1;
  const a = model.getPositionAt(debut);
  const b = model.getPositionAt(avant.length - fin);
  model.pushEditOperations([], [{ range: new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column), text: valeur.slice(debut, valeur.length - fin) }], () => null);
}

const options = (suggestions: boolean): monaco.editor.IEditorOptions => ({
  quickSuggestions: suggestions ? { other: true, comments: false, strings: false } : false,
  suggestOnTriggerCharacters: suggestions,
});

export const Editor = forwardRef<EditorHandle, Props>(function Editor(
  { projectKey, files, active, onChange, problems, fontSize, theme, suggestions, shortcuts },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const models = useRef(new Map<string, monaco.editor.ITextModel>());
  const viewStates = useRef(new Map<string, monaco.editor.ICodeEditorViewState | null>());
  const shownId = useRef<string | null>(null);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  useEffect(() => {
    if (!host.current) return;
    monaco.editor.setTheme(theme === 'clair' ? 'pelage-clair' : 'pelage-sombre');
    const instance = monaco.editor.create(host.current, {
      model: null,
      fontSize,
      fontFamily: "'Cascadia Code', Consolas, 'SF Mono', Menlo, monospace",
      lineHeight: Math.round(fontSize * 1.6),
      wordWrap: 'on',
      wrappingIndent: 'indent',
      minimap: { enabled: false },
      automaticLayout: true,
      scrollBeyondLastLine: false,
      tabSize: 2,
      insertSpaces: true,
      padding: { top: 14, bottom: 14 },
      smoothScrolling: true,
      cursorBlinking: 'phase',
      fixedOverflowWidgets: true,
      lineNumbersMinChars: 3,
      folding: true,
      showFoldingControls: 'mouseover',
      renderLineHighlight: 'line',
      wordBasedSuggestions: 'off',
      colorDecorators: true,
      linkedEditing: true,
      autoClosingBrackets: 'always',
      unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: false },
      ...options(suggestions),
    });
    const raccourci = (nom: keyof Props['shortcuts']) => () => shortcutsRef.current[nom]?.();
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, raccourci('save'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyO, raccourci('open'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyN, raccourci('new'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyB, raccourci('bold'));
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyI, raccourci('italic'));
    editor.current = instance;
    const modeles = models.current;
    return () => {
      instance.dispose();
      for (const model of modeles.values()) model.dispose();
      modeles.clear();
      editor.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nouvelle page : modèles et historiques repartent de zéro.
  useEffect(() => {
    for (const model of models.current.values()) model.dispose();
    models.current.clear();
    viewStates.current.clear();
    shownId.current = null;
  }, [projectKey]);

  // Un modèle par fichier, tenu à jour quand le texte change hors de l'éditeur (règles ajoutées par le guide…).
  useEffect(() => {
    const ids = new Set(files.map((file) => file.id));
    for (const [id, model] of models.current) {
      if (ids.has(id)) continue;
      model.dispose();
      models.current.delete(id);
    }
    for (const file of files) {
      const model = models.current.get(file.id);
      if (model) {
        remplacerDoucement(model, file.contenu);
        continue;
      }
      const nouveau = monaco.editor.createModel(file.contenu, file.langage, monaco.Uri.from({ scheme: 'pelage', path: `/${projectKey}/${file.id}` }));
      nouveau.onDidChangeContent(() => changeRef.current(file.id, nouveau.getValue()));
      models.current.set(file.id, nouveau);
    }
  }, [files, projectKey]);

  const montrer = (id: string): boolean => {
    const instance = editor.current;
    const model = models.current.get(id);
    if (!instance || !model) return false;
    if (shownId.current === id) return true;
    if (shownId.current) viewStates.current.set(shownId.current, instance.saveViewState());
    instance.setModel(model);
    const vue = viewStates.current.get(id);
    if (vue) instance.restoreViewState(vue);
    shownId.current = id;
    return true;
  };

  // Onglet affiché.
  useEffect(() => {
    if (shownId.current !== active && montrer(active)) editor.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, files, projectKey]);

  useEffect(() => {
    for (const [id, model] of models.current) {
      monaco.editor.setModelMarkers(
        model,
        'pelage',
        problems
          .filter((probleme) => probleme.fichier === id)
          .map((probleme) => {
            const a = model.getPositionAt(probleme.debut);
            const b = model.getPositionAt(probleme.fin);
            return {
              severity: GRAVITE[probleme.gravite],
              message: probleme.message,
              startLineNumber: a.lineNumber,
              startColumn: a.column,
              endLineNumber: b.lineNumber,
              endColumn: b.column,
            };
          }),
      );
    }
  }, [problems, files]);

  useEffect(() => {
    editor.current?.updateOptions({ fontSize, lineHeight: Math.round(fontSize * 1.6) });
  }, [fontSize]);

  useEffect(() => editor.current?.updateOptions(options(suggestions)), [suggestions]);

  useEffect(() => monaco.editor.setTheme(theme === 'clair' ? 'pelage-clair' : 'pelage-sombre'), [theme]);

  useImperativeHandle(ref, () => {
    const courant = () => {
      const instance = editor.current;
      const model = instance?.getModel();
      const selection = instance?.getSelection();
      return instance && model && selection ? { instance, model, selection } : null;
    };
    const selectionner = (instance: monaco.editor.IStandaloneCodeEditor, model: monaco.editor.ITextModel, debut: number, longueur: number) => {
      const a = model.getPositionAt(debut);
      const b = model.getPositionAt(debut + longueur);
      instance.setSelection(new monaco.Selection(a.lineNumber, a.column, b.lineNumber, b.column));
      instance.revealRangeInCenterIfOutsideViewport(new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column));
    };
    return {
      focus: () => editor.current?.focus(),
      wrap(before, after, placeholder) {
        const c = courant();
        if (!c) return;
        const choisi = c.model.getValueInRange(c.selection);
        const texte = choisi || placeholder;
        const depart = c.model.getOffsetAt(c.selection.getStartPosition());
        c.instance.executeEdits('pelage', [{ range: c.selection, text: before + texte + after, forceMoveMarkers: true }]);
        selectionner(c.instance, c.model, depart + before.length, texte.length);
        c.instance.focus();
      },
      insertInline(text, select) {
        const c = courant();
        if (!c) return;
        const depart = c.model.getOffsetAt(c.selection.getStartPosition());
        c.instance.executeEdits('pelage', [{ range: c.selection, text, forceMoveMarkers: true }]);
        const position = select ? text.indexOf(select) : -1;
        if (position >= 0) selectionner(c.instance, c.model, depart + position, select!.length);
        c.instance.focus();
      },
      insert(text, select) {
        const c = courant();
        if (!c) return;
        const numero = c.selection.endLineNumber;
        const ligne = c.model.getLineContent(numero);
        let retrait = /^\s*/.exec(ligne)![0];
        if (/[{]\s*$|<(?!\/)(?!(?:br|img|hr|meta|link|input)\b)[a-zA-Z][^>]*>\s*$/.test(ligne) && !/<\/[a-zA-Z][^>]*>\s*$/.test(ligne)) retrait += '  ';
        const bloc = text.replace(/\n$/, '').split('\n').map((morceau) => (morceau ? retrait + morceau : morceau)).join('\n');
        let insere: string;
        let range: monaco.Range;
        if (ligne.trim() === '') {
          // Ligne vide : le bloc la remplace.
          insere = bloc;
          range = new monaco.Range(numero, 1, numero, ligne.length + 1);
        } else {
          insere = `\n${bloc}`;
          range = new monaco.Range(numero, ligne.length + 1, numero, ligne.length + 1);
        }
        const depart = c.model.getOffsetAt(range.getStartPosition());
        c.instance.executeEdits('pelage', [{ range, text: insere, forceMoveMarkers: true }]);
        const position = select ? insere.indexOf(select) : -1;
        if (position >= 0) selectionner(c.instance, c.model, depart + position, select!.length);
        else {
          const fin = c.model.getPositionAt(depart + insere.length);
          c.instance.setPosition(fin);
          c.instance.revealPositionInCenterIfOutsideViewport(fin);
        }
        c.instance.focus();
      },
      show(id) {
        montrer(id);
      },
      reveal(id, start, end) {
        const instance = editor.current;
        const model = models.current.get(id);
        if (!instance || !model || !montrer(id)) return;
        selectionner(instance, model, start, Math.max(0, end - start));
        instance.focus();
      },
    };
  });

  return <div className="editeur-hote" ref={host} />;
});
