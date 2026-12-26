'use client';

import { useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type Ref } from 'react';
import Editor from '@monaco-editor/react';
import '@/lib/monaco-loader';
import { Check, ChevronRight, FileText, Play, RotateCcw, X } from 'lucide-react';
import { CodeArea } from '@/components/lab/CodeArea';
import type { SheetRun } from '@/components/lab/ExerciseWorkspace';
import { useTouchEditor } from '@/components/lab/LabEditor';
import { useProjectionScale } from '@/components/projection/ProjectionShell';
import { prepareMonaco, providedBlocks, providedHead, sheetTheme, SHEET_PYTHON } from './code-theme';
import { calm, glide } from './motion';
import { faultyLine, shortAnswer } from './SheetResult';

/** Durée de la réponse affichée dans « Vérifier ». */
const ANSWER_TIME = 1900;
/** Hauteur d'une ligne de l'éditeur tactile et marge au-dessus de la première (CodeArea). */
const TOUCH_LINE = 22;
const TOUCH_PAD = 14;

function watchTheme(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

function useDarkTheme() {
  return useSyncExternalStore(watchTheme, () => document.documentElement.classList.contains('dark'), () => false);
}

/** Exécuter et Vérifier : à droite dans la barre du code, ou en bas de l'écran sur téléphone. */
export function SheetActions({ run, paused, resting }: { run: SheetRun; paused: boolean; resting: boolean }) {
  const [answer, setAnswer] = useState<{ ok: boolean; text: string } | null>(null);
  const blocked = paused || run.running !== null;
  const sql = run.exercise.type === 'sql';

  // Le bouton répond à l'endroit du clic, puis redevient « Vérifier ».
  useEffect(() => {
    const next = run.view === 'tests' && run.report && !run.running ? shortAnswer(run.report) : null;
    setAnswer(next);
    if (!next) return;
    const timer = window.setTimeout(() => setAnswer(null), ANSWER_TIME);
    return () => window.clearTimeout(timer);
  }, [run.report, run.view, run.running]);

  return (
    <div className="fiche-actions">
      <button
        type="button"
        className="fiche-executer"
        onClick={run.execute}
        aria-disabled={blocked}
        aria-keyshortcuts="Control+Enter"
        title={sql ? 'Exécuter la requête (Ctrl + Entrée)' : 'Exécuter le programme (Ctrl + Entrée)'}
      >
        {run.running === 'execute' ? <span className="fiche-tour" aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        Exécuter
      </button>
      {run.exercise.hasVerification && (
        <button
          type="button"
          className={`fiche-verifier${answer ? (answer.ok ? ' is-oui' : ' is-non') : resting ? ' is-repos' : ''}`}
          onClick={run.test}
          aria-label="Vérifier"
          aria-disabled={blocked}
          aria-keyshortcuts="Control+Shift+Enter"
          title="Vérifier avec les tests (Ctrl + Maj + Entrée)"
        >
          <span key={answer?.text ?? 'verifier'}>
            {run.running === 'test'
              ? <span className="fiche-tour" aria-hidden="true" />
              : answer && !answer.ok ? <X size={14} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
            {answer?.text ?? 'Vérifier'}
          </span>
        </button>
      )}
    </div>
  );
}

export type SheetCodeHandle = {
  /** Montre une ligne du code, citée dans le résultat. */
  showLine: (line: number) => void;
};

type SheetCodeProps = {
  run: SheetRun;
  /** L'exercice choisi se charge encore : le code du précédent reste caché. */
  paused: boolean;
  /** Côté d'où entre le code : 1 vers un exercice suivant, -1 vers un précédent. */
  direction: number;
  handle: Ref<SheetCodeHandle>;
  /** Pas de menu contextuel (« Coller ») ni de dépôt de fichier ou de texte extérieur. */
  lockdown?: boolean;
};

export function SheetCode({ run, paused, direction, handle, lockdown = false }: SheetCodeProps) {
  const { exercise, code, codeOf } = run;
  const sql = exercise.type === 'sql';
  const starter = exercise.starterCode ?? '';
  const files = exercise.files ?? [];
  const mainFile = sql ? 'main.sql' : 'main.py';

  const touch = useTouchEditor();
  const dark = useDarkTheme();
  // En projection, le code suit la taille du texte choisie par l'enseignant.
  const scale = useProjectionScale();

  const frame = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const opened = useRef(new Set<string>());
  const shownCode = useRef<string | null>(null);
  const [mounted, setMounted] = useState(false);
  /** Exercice dont le code est affiché : il n'apparaît qu'une fois ses classes fournies repliées. */
  const [visible, setVisible] = useState<string | null>(null);
  const [marked, setMarked] = useState<{ line: number; sweep: number } | null>(null);
  const [file, setFile] = useState<{ exercise: string; name: string } | null>(null);
  const shownFile = file?.exercise === exercise.id ? files.find((entry) => entry.name === file.name) ?? null : null;

  // Écran tactile : les classes fournies tiennent en une ligne chacune, au-dessus de la partie à écrire.
  const [unfolded, setUnfolded] = useState<string | null>(null);
  const head = touch && unfolded !== codeOf ? providedHead(starter, code) : null;
  const skipped = head?.lines ?? 0;
  const codeLines = code.split('\n');

  const source = run.view === 'tests' ? run.report : run.runReport;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fault = useMemo(() => faultyLine(run), [source, run.running]);
  useEffect(() => {
    setMarked(fault === null ? null : { line: fault, sweep: 0 });
    if (fault !== null) setFile(null);
  }, [source, run.running, fault]);

  const edit = (value: string) => {
    setMarked(null);
    run.setCode(value);
  };

  // Un exercice s'ouvre sur la partie à écrire : les classes fournies, laissées telles quelles, sont repliées.
  // L'éditeur reçoit le nouveau code dans son propre effet, qui passe avant celui-ci.
  useEffect(() => {
    if (paused || touch === null || (!touch && !mounted)) return;
    const reveal = () => {
      if (shownCode.current !== null && shownCode.current !== codeOf) {
        glide(frame.current, [{ opacity: 0, transform: `translateX(${direction * 20}px)` }, { opacity: 1, transform: 'none' }], 380, 40);
      }
      shownCode.current = codeOf;
      setVisible(codeOf);
    };
    const blocks = touch || opened.current.has(codeOf) ? [] : providedBlocks(starter, code);
    opened.current.add(codeOf);
    const fold = blocks.length ? editorRef.current?.getAction('editor.fold') : null;
    if (!fold) {
      reveal();
      return;
    }
    let waiting = true;
    const finish = () => { if (waiting) { waiting = false; reveal(); } };
    fold.run({ selectionLines: blocks.map((block) => block.start - 1) }).then(finish, finish);
    const limit = window.setTimeout(finish, 600);
    return () => {
      waiting = false;
      window.clearTimeout(limit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeOf, paused, touch, mounted]);

  // La ligne fautive reste marquée jusqu'à la prochaine modification du code.
  useEffect(() => {
    const editor = editorRef.current;
    const lines = editor?.getModel()?.getLineCount();
    if (!marked || !lines || touch) return;
    const line = Math.min(marked.line, lines);
    const mark = (sweep: boolean) => [{
      range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 },
      options: { isWholeLine: true, className: `fiche-fautive${sweep ? ' is-balayage' : ''}`, lineNumberClassName: 'fiche-fautive-n' },
    }];
    // Monaco recrée la ligne quand elle revient à l'écran : le balayage ne doit pas recommencer.
    const marks = editor.createDecorationsCollection(mark(true));
    const timer = window.setTimeout(() => marks.set(mark(false)), 800);
    let live = true;
    const reveal = () => { if (live) editor.revealLineInCenterIfOutsideViewport(line, calm() ? 1 : 0); };
    // L'erreur peut venir d'une classe fournie, mal utilisée : elle se déplie pour montrer la ligne citée.
    const unfold = editor.getAction('editor.unfold')?.run({ selectionLines: [line - 1], levels: 9, direction: 'up' });
    if (unfold) unfold.then(reveal, reveal);
    else reveal();
    return () => {
      live = false;
      window.clearTimeout(timer);
      marks.clear();
    };
  }, [marked, touch]);

  useImperativeHandle(handle, () => ({
    showLine: (line) => {
      setFile(null);
      setMarked((before) => ({ line, sweep: (before?.sweep ?? 0) + 1 }));
      const editor = editorRef.current;
      if (touch || !editor) {
        const hiddenLine = line <= skipped;
        if (hiddenLine) setUnfolded(codeOf);
        requestAnimationFrame(() => {
          const area = frame.current?.querySelector('.code-area');
          if (!area) return;
          const top = area.getBoundingClientRect().top + TOUCH_PAD + (line - 1 - (hiddenLine ? 0 : skipped)) * TOUCH_LINE;
          window.scrollBy({ top: top - window.innerHeight / 3, behavior: calm() ? 'auto' : 'smooth' });
        });
        return;
      }
      const model = editor.getModel();
      const target = Math.min(line, model.getLineCount());
      // Placer le curseur déplie aussi la classe fournie qui contient la ligne.
      editor.setPosition({ lineNumber: target, column: model.getLineFirstNonWhitespaceColumn(target) || 1 });
      editor.revealLineInCenterIfOutsideViewport(target, calm() ? 1 : 0);
      editor.focus();
    },
  }));

  const path = (id: string) => `fiche-${encodeURIComponent(id)}.${sql ? 'sql' : 'py'}`;

  const onMount = (editor: any, monaco: any) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    if (editor.getValue() !== code) editor.setValue(code);
    // Monaco mesure les caractères dès sa création : il recommence quand la police du code est chargée.
    const family = getComputedStyle(document.body).getPropertyValue('--font-geist-mono');
    if (family) void document.fonts?.load(`14px ${family}`).then(() => monaco.editor.remeasureFonts(), () => {});
    setMounted(true);
  };

  // Un modèle par exercice : annuler (Ctrl + Z) ne ramène jamais le code d'un autre exercice.
  useEffect(() => () => {
    monacoRef.current?.editor.getModels()
      .filter((model: any) => /^\/?fiche-/.test(model.uri.path) && !model.isAttachedToEditor())
      .forEach((model: any) => model.dispose());
  }, []);

  const hidden = paused || visible !== codeOf;
  const hint = sql ? '-- Écrire la requête ici' : '# Écrire le code ici';

  return (
    <div
      ref={run.workRef}
      className={`fiche-code${run.running ? ' is-occupe' : ''}`}
      role="group"
      aria-label="Code"
      style={{ '--lignes': codeLines.length - skipped } as CSSProperties}
    >
      <div className="fiche-code-barre">
        {files.length > 0 ? (
          <div className="exercise-file-tabs" role="tablist" aria-label="Fichiers de l'exercice">
            <button type="button" role="tab" className="exercise-file-tab" aria-selected={!shownFile} onClick={() => setFile(null)}>{mainFile}</button>
            {files.map(({ name }) => (
              <button
                key={name}
                type="button"
                role="tab"
                className="exercise-file-tab"
                aria-selected={shownFile?.name === name}
                onClick={() => setFile({ exercise: exercise.id, name })}
                title={`Fichier fourni : ${name}`}
              >
                <FileText size={12} aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>
        ) : (
          <span className="fiche-fichier">{mainFile}</span>
        )}
        <button
          type="button"
          className="fiche-depart"
          onClick={() => { setMarked(null); run.resetCode(); }}
          disabled={paused || run.running !== null || code === starter}
          title={starter ? 'Revenir au code de départ' : 'Effacer le code'}
          aria-label={starter ? 'Revenir au code de départ' : 'Effacer le code'}
        >
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="exercise-editor-frame">
        <div ref={frame} className={`fiche-code-cadre${hidden ? ' is-cache' : ''}`} inert={hidden}>
          {touch === null ? null : touch ? (
            <>
              {head && (
                <button type="button" className="fiche-repli" aria-expanded="false" aria-label="Afficher le code fourni" onClick={() => setUnfolded(codeOf)}>
                  {head.titles.map(({ line, text }) => {
                    const [word, ...rest] = text.split(' ');
                    return <span key={line}><small>{line}</small><ChevronRight size={14} aria-hidden="true" /><b>{word}</b> {rest.join(' ')} …</span>;
                  })}
                </button>
              )}
              <CodeArea
                value={head ? codeLines.slice(skipped).join('\n') : code}
                onChange={(value) => edit(head ? [...codeLines.slice(0, skipped), value].join('\n') : value)}
                language={sql ? 'sql' : 'python'}
                errorLine={marked?.line}
                firstLine={skipped + 1}
                placeholder={hint}
              />
            </>
          ) : (
            <Editor
              height="100%"
              path={path(codeOf)}
              language={sql ? 'sql' : SHEET_PYTHON}
              theme={sheetTheme(dark)}
              beforeMount={prepareMonaco}
              onMount={onMount}
              value={code}
              onChange={(value) => edit(value ?? '')}
              loading={null}
              options={{
                ariaLabel: sql ? 'Éditeur SQL' : 'Éditeur Python',
                placeholder: hint,
                fontFamily: 'var(--font-geist-mono), ui-monospace, monospace',
                fontSize: Math.round(14 * scale),
                lineHeight: Math.round(22 * scale),
                minimap: { enabled: false },
                stickyScroll: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                automaticLayout: true,
                fixedOverflowWidgets: true,
                padding: { top: 6, bottom: 20 },
                overviewRulerLanes: 0,
                hideCursorInOverviewRuler: true,
                renderLineHighlight: 'line',
                lineNumbersMinChars: 3,
                bracketPairColorization: { enabled: false },
                // Les mots proposés viennent du programme ouvert, pas de celui d'un autre exercice.
                wordBasedSuggestions: 'currentDocument',
                contextmenu: !lockdown,
                dropIntoEditor: { enabled: !lockdown },
                scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, useShadows: false, alwaysConsumeMouseWheel: false },
              }}
            />
          )}
        </div>
        {hidden && <span className="fiche-code-attente">Chargement de l'éditeur…</span>}
        {shownFile && (
          <div className="exercise-datafile" role="tabpanel" aria-label={shownFile.name}>
            <p className="exercise-datafile-note">
              Fichier fourni, en lecture seule. Le programme l&apos;ouvre avec <code>open(&quot;{shownFile.name}&quot;)</code> : il est
              recréé tel quel à chaque exécution et à chaque vérification.
            </p>
            <pre>{shownFile.content}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
