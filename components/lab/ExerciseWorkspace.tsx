'use client';

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Check, CheckCircle, ChevronLeft, ChevronRight, CornerDownLeft, Play, Square } from 'lucide-react';
import { checkExerciseSolution, type ExerciseCheckResult, type ExerciseSheetNav, type LabExercise, type SentCheckResult } from '@/app/actions/getExercises';
import { supabase } from '@/lib/supabase';
import { loadPythonPackages } from '@/lib/pyodide-packages';
import { PYODIDE_SCRIPT_URL, pyodideIndexURL } from '@/lib/vendor-assets';
import { inDesktopApp, localPython } from '@/lib/desktop-bridge';
import {
  CHECK_UNAVAILABLE,
  buildPythonCheckSource,
  CHECK_TOO_LONG,
  everyTestPassed,
  parsePythonCheckResult,
  reportFromQuery,
  unexpectedRunReport,
  type RunReport,
} from '@/lib/python-check';
import { receiveAchievement, type Achievement } from '@/lib/achievements';
import AchievementUnlockedModal from '@/components/AchievementUnlockedModal';
import SuccessModal from '@/components/SuccessModal';
import { ExerciseStatement } from '@/components/lab/ExerciseStatement';
import { LabEditor } from '@/components/lab/LabEditor';
import { LabOutput, type ConsoleState } from '@/components/lab/LabOutput';
import { IdeRotatePrompt, usePortraitPhone } from '@/components/lab/IdeRotatePrompt';
import { useTypingTrace } from '@/components/lab/useTypingTrace';

const IDLE_CONSOLE: ConsoleState = { tone: 'idle', text: 'En attente d\'exécution' };
const QUIET_RUN: RunReport = { status: 'success', validated: false, tests: [], prints: '', testPrints: '', stderr: '' };

function cleanStatement(content: string) {
  if (!content) return '';
  const lines = content.split('\n');
  const firstLineIndex = lines.findIndex((line) => line.trim().length > 0);
  if (firstLineIndex === -1) return content;
  if (!lines[firstLineIndex].trim().startsWith('#')) return content;
  return [...lines.slice(0, firstLineIndex), ...lines.slice(firstLineIndex + 1)].join('\n');
}

function consoleFromReport(report: RunReport, emptyLine: string): ConsoleState {
  const prints = report.prints.replace(/\s+$/g, '');
  const testPrints = report.testPrints.replace(/\s+$/g, '');
  const stderr = report.stderr.replace(/\s+$/g, '');
  const parts = [prints];
  if (testPrints && testPrints !== prints) parts.push(testPrints);
  if (stderr) parts.push(stderr);
  const text = parts.filter(Boolean).join('\n\n');
  if (report.error) {
    return {
      tone: 'error',
      text: [report.error, text].filter(Boolean).join('\n\n'),
      detail: report.errorDetail,
    };
  }
  if (!text) return { tone: 'ok', text: emptyLine };
  return { tone: 'ok', text };
}

const draftKey = (exerciseId: string) => `code-brouillon-${exerciseId}`;

function readDraft(exerciseId: string): string | null {
  try {
    return localStorage.getItem(draftKey(exerciseId));
  } catch {
    return null;
  }
}

function writeDraft(exerciseId: string, value: string, starter: string) {
  try {
    if (value && value !== starter) localStorage.setItem(draftKey(exerciseId), value);
    else localStorage.removeItem(draftKey(exerciseId));
  } catch {
    /* stockage indisponible : le brouillon n'est pas gardé */
  }
}

type SqlTable = { columns: string[]; values: any[][] };

/** Ce que l'espace de travail confie à une fiche d'exercices, qui dessine elle-même le code et le résultat. */
export type SheetRun = {
  exercise: LabExercise;
  /** À poser autour de l'éditeur : le suivi de frappe y écoute les collages. */
  workRef: RefObject<HTMLDivElement | null>;
  code: string;
  /** Exercice auquel appartient `code` : il change un instant après `exercise`. */
  codeOf: string;
  setCode: (value: string) => void;
  resetCode: () => void;
  running: 'execute' | 'test' | null;
  statusLine: string | null;
  /** Dernière action : une exécution libre (console) ou une vérification (tests). */
  view: 'console' | 'tests';
  runReport: RunReport | null;
  report: RunReport | null;
  sqlResults: SqlTable | null;
  /** Question posée par input(), en attente de la réponse. */
  pendingInput: { prompt: string } | null;
  inputValue: string;
  setInputValue: (value: string) => void;
  submitInput: () => void;
  stopInput: () => void;
  execute: () => void;
  test: () => void;
};

type WorkspaceProps = {
  exercise: LabExercise;
  nav: ExerciseSheetNav | null;
  /** Dans une fiche : seulement l'éditeur, le résultat et les boutons (l'énoncé est affiché par la fiche). */
  embedded?: boolean;
  onCompleted?: (exerciseId: string) => void;
  /** Évaluation : code enregistré sur le serveur, qui passe avant le brouillon du navigateur. */
  initialCode?: string;
  onCodeChange?: (code: string) => void;
  /** Évaluation : pas de menu contextuel ni de dépôt de texte venu d'ailleurs dans l'éditeur. */
  lockdown?: boolean;
  /** Vérification propre à la page (défi du lundi, entraînement chronométré) ; par défaut, celle des exercices des fiches. */
  checker?: (code: string, typingTrace: unknown) => Promise<ExerciseCheckResult>;
  /** Défi à niveaux : changer de niveau efface les résultats affichés, le code reste dans l'éditeur. */
  resultsKey?: string;
  /**
   * Fiche d'exercices : la fiche dessine le code et le résultat. L'espace de travail reste alors monté d'un exercice
   * à l'autre, sans recharger Python ni sql.js.
   */
  renderSheet?: (run: SheetRun) => ReactNode;
  /** Fiche d'exercices : l'exercice choisi se charge encore, rien ne peut être lancé. */
  paused?: boolean;
};

export function ExerciseWorkspace({ exercise, nav, embedded = false, onCompleted, initialCode, onCodeChange, lockdown = false, checker, resultsKey, renderSheet, paused = false }: WorkspaceProps) {
  const inSheet = renderSheet !== undefined;
  const starter = exercise.starterCode ?? '';
  const [code, setCodeState] = useState(starter);
  const [codeOf, setCodeOf] = useState(exercise.id);
  // Le raccourci clavier peut partir avant le rendu qui suit la frappe : on lit toujours le dernier texte saisi.
  const codeRef = useRef(starter);
  const workRef = useRef<HTMLDivElement>(null);
  // Compte enseignant ou admin : pas de suivi de frappe.
  const [elevated, setElevated] = useState<boolean | null>(null);
  const typing = useTypingTrace({
    exerciseId: exercise.id,
    starter,
    enabled: elevated === false,
    containerRef: workRef,
    getCode: () => codeRef.current,
  });
  const setCode = (value: string) => {
    typing.onEdit(codeRef.current, value);
    codeRef.current = value;
    setCodeState(value);
    writeDraft(exercise.id, value, starter);
    onCodeChange?.(value);
  };
  const [running, setRunning] = useState<'execute' | 'test' | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [unlockedAchievement, setUnlockedAchievement] = useState<Achievement | null>(null);
  const [pendingBadge, setPendingBadge] = useState<{ courseId: string; courseTitle: string } | null>(null);
  const [sqlResults, setSqlResults] = useState<SqlTable | null>(null);
  const [report, setReport] = useState<RunReport | null>(null);
  const [runReport, setRunReport] = useState<RunReport | null>(null);
  // Dans une fiche, un résultat peut arriver après un changement d'exercice : il compte, mais ne s'affiche plus.
  const turnRef = useRef(0);
  const nextTurn = () => {
    const turn = (turnRef.current += 1);
    return () => inSheet && turn !== turnRef.current;
  };
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [consoleState, setConsoleState] = useState<ConsoleState>(IDLE_CONSOLE);
  // Le programme attend une saisie (input) : la zone de saisie s'affiche sous l'éditeur. Pour continuer, il repart du
  // début avec les réponses déjà données et le même hasard (Pyodide ne peut pas attendre la page au milieu d'un calcul).
  const [pendingInput, setPendingInput] = useState<{ prompt: string; answers: string[]; seed: number } | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [tab, setTab] = useState<'console' | 'tests'>('console');
  // Tablette et téléphone en paysage : l'énoncé se replie pour laisser toute la place au code.
  const [statementOpen, setStatementOpen] = useState(true);
  const portraitPhone = usePortraitPhone();
  const [sqlJs, setSqlJs] = useState<any>(null);
  const pyodideRef = useRef<any>(null);
  const pendingQueueRef = useRef<Achievement[]>([]);
  const emptyLine = exercise.type === 'sql' ? 'Requête exécutée.' : '>>> Programme terminé.';

  // Application de bureau : Pyodide ne se charge que si le Python de l'ordinateur ne peut pas servir.
  const pyodideStartedRef = useRef(false);
  const startPyodide = () => {
    pyodideStartedRef.current = true;
    const bootPyodide = async () => {
      try {
        // @ts-ignore
        if (!window.loadPyodide) return;
        // @ts-ignore
        pyodideRef.current = await window.loadPyodide({
          indexURL: pyodideIndexURL(),
        });
      } catch (error) {
        console.error('Failed to load Pyodide', error);
        if (inSheet) pyodideStartedRef.current = false;
      }
    };
    // @ts-ignore
    if (window.loadPyodide) {
      bootPyodide();
    } else {
      const script = document.createElement('script');
      script.src = PYODIDE_SCRIPT_URL;
      script.async = true;
      script.onload = () => { bootPyodide(); };
      script.onerror = () => { if (inSheet) pyodideStartedRef.current = false; };
      document.body.appendChild(script);
    }
  };

  useEffect(() => {
    if (inSheet && (pyodideStartedRef.current || exercise.type === 'sql')) {
      // Python sert déjà à l'exercice précédent de la fiche ; une requête SQL n'en a pas besoin.
    } else if (!inDesktopApp() || lockdown) {
      startPyodide();
    } else {
      void localPython().then((local) => {
        if (!local) startPyodide();
      });
    }

    const loadSql = async () => {
      try {
        // @ts-ignore
        const initSqlJs = (await import('sql.js')).default;
        const SQL = await initSqlJs({ locateFile: (file: string) => `/sql/${file}` });
        setSqlJs(SQL);
      } catch (error) {
        console.error('Erreur lors du chargement de sql.js:', error);
      }
    };
    if (!inSheet || (exercise.type === 'sql' && !sqlJs)) loadSql();

    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setElevated(true);
        return;
      }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle();
      setElevated(profile?.role === 'admin' || profile?.role === 'enseignant');
      const { data } = await supabase
        .from('user_progress')
        .select('exercise_id')
        .eq('user_id', session.user.id)
        .eq('exercise_id', exercise.id);
      setIsCompleted(Boolean(data && data.length > 0));
    };
    if (!inSheet || elevated === null) checkAuth();
  }, [exercise.id]);

  useEffect(() => {
    // Le code en cours reste d'une visite à l'autre (et d'un exercice à l'autre dans une fiche).
    const draft = initialCode ?? readDraft(exercise.id) ?? starter;
    codeRef.current = draft;
    setCodeState(draft);
    setCodeOf(exercise.id);
    typing.begin(draft);
    setSqlResults(null);
    setReport(null);
    setStatusLine(null);
    setConsoleState(IDLE_CONSOLE);
    setTab('console');
    if (inSheet) {
      turnRef.current += 1;
      setRunReport(null);
      setRunning(null);
      setPendingInput(null);
    }
  }, [exercise.id, starter]);

  useEffect(() => {
    if (elevated !== null) typing.begin(codeRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elevated]);

  /** Chaque exécution part d'une copie neuve de la base de départ, comme la vérification. */
  const runSql = () => {
    const db = new sqlJs.Database();
    try {
      if (exercise.sqlSetup) db.exec(exercise.sqlSetup);
      return db.exec(codeRef.current) as { columns: string[]; values: any[][] }[];
    } finally {
      db.close();
    }
  };

  const presentCheck = (outcome: SentCheckResult, late: boolean) => {
    const next = outcome.report;
    if (!late) {
      setConsoleState(consoleFromReport(next, emptyLine));
      setReport(next);
    }
    if (!outcome.recorded || !everyTestPassed(next) || next.saveWarning) return;
    setIsCompleted(true);
    onCompleted?.(exercise.id);
    const unlocked = (outcome.newAchievements ?? []).map(receiveAchievement);
    if (outcome.newBadge) {
      pendingQueueRef.current = unlocked;
      setPendingBadge({ courseId: exercise.courseId, courseTitle: exercise.courseTitle });
      setShowSuccessModal(true);
      return;
    }
    if (unlocked.length > 0) {
      const [first, ...rest] = unlocked;
      pendingQueueRef.current = rest;
      setUnlockedAchievement(first);
    }
  };

  const ensurePython = async () => {
    if (pyodideRef.current) return pyodideRef.current;
    if (!pyodideStartedRef.current) startPyodide();
    setStatusLine('Chargement de Python');
    const started = Date.now();
    while (!pyodideRef.current && Date.now() - started < 20000) {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    if (!pyodideRef.current) {
      throw new Error('Impossible de charger Python. Vérifiez votre connexion.');
    }
    return pyodideRef.current;
  };

  useEffect(() => {
    setPendingInput(null);
  }, [code]);

  /**
   * Application de bureau : le Python de l'ordinateur exécute le même programme que Pyodide et rend le même rapport.
   * `null` quand Pyodide doit prendre le relais (navigateur, épreuve, Python absent, modules manquants).
   */
  const runLocalPython = async (interactive?: { inputs: string[]; seed: number }): Promise<RunReport | null> => {
    if (lockdown) return null;
    const local = await localPython();
    if (!local) return null;
    // Application trop ancienne pour écrire les fichiers de l'exercice : Pyodide prend le relais.
    if (exercise.files?.length && !local.files) return null;
    setStatusLine(`Exécution avec le Python de l’ordinateur (${local.version})`);
    const result = await local.run({
      mode: 'execute',
      user: codeRef.current,
      inputs: interactive?.inputs ?? [],
      seed: interactive?.seed ?? 0,
      packages: exercise.pythonPackages ?? [],
      ...(exercise.files?.length ? { files: exercise.files } : {}),
    });
    if (result.ok) return parsePythonCheckResult(result.report);
    if (result.reason === 'too-long') return unexpectedRunReport(CHECK_TOO_LONG);
    if (result.reason === 'overflow') return unexpectedRunReport('Le programme affiche trop de texte : son exécution a été arrêtée.');
    if (result.reason === 'crashed') {
      return unexpectedRunReport([result.message, 'Python s\'est arrêté avant la fin du programme.'].filter(Boolean).join('\n'));
    }
    return null;
  };

  const runPython = async (interactive?: { inputs: string[]; seed: number }) => {
    const local = await runLocalPython(interactive);
    if (local) return local;
    const pyodide = await ensurePython();
    if (exercise.pythonPackages?.length) {
      setStatusLine(`Chargement des modules : ${exercise.pythonPackages.join(', ')}`);
      await loadPythonPackages(pyodide, exercise.pythonPackages);
    }
    const leaked: string[] = [];
    pyodide.setStdout({ batched: (msg: string) => leaked.push(String(msg)) });
    pyodide.setStderr({ batched: (msg: string) => leaked.push(String(msg)) });
    const raw = await pyodide.runPythonAsync(buildPythonCheckSource(codeRef.current, null, interactive, exercise.files));
    const next = parsePythonCheckResult(raw);
    if (!next.prints.trim() && leaked.length > 0) next.prints = leaked.join('\n');
    return next;
  };

  /** Python ne répond plus après une erreur interne : la prochaine exécution en charge un neuf. */
  const dropBrokenPython = (error: any) => {
    if (!inSheet || !(error?.pyodide_fatal_error || /fatally failed/i.test(String(error?.message)))) return;
    pyodideRef.current = null;
    pyodideStartedRef.current = false;
  };

  const showRun = (next: RunReport) => {
    setRunReport(next);
    setConsoleState(consoleFromReport(next, emptyLine));
  };

  const handleExecute = async () => {
    const late = nextTurn();
    typing.mark('e');
    setRunning('execute');
    setTab('console');
    setStatusLine(exercise.type === 'sql' ? 'Exécution de la requête SQL' : 'Exécution du programme');
    try {
      if (exercise.type === 'sql') {
        if (!sqlJs) {
          showRun(unexpectedRunReport('Base de données non initialisée'));
          return;
        }
        setSqlResults(null);
        try {
          const results = runSql();
          if (results.length > 0) {
            const lastResult = results[results.length - 1];
            setSqlResults({ columns: lastResult.columns, values: lastResult.values });
          }
          setRunReport(QUIET_RUN);
          setConsoleState({ tone: 'ok', text: results.length > 0 ? 'Requête exécutée.' : emptyLine });
        } catch (error: any) {
          showRun(reportFromQuery({ phase: 'student-error', message: error?.message }));
        }
        return;
      }

      await runInteractive([], Math.floor(Math.random() * 2 ** 31), late);
    } catch (error: any) {
      dropBrokenPython(error);
      if (late()) return;
      setPendingInput(null);
      showRun(unexpectedRunReport(error?.message || 'Erreur inattendue.'));
    } finally {
      if (!late()) {
        setStatusLine(null);
        setRunning(null);
      }
    }
  };

  /** Exécution libre avec les réponses déjà données à input() ; s'arrête sur la prochaine question sans réponse. */
  const runInteractive = async (answers: string[], seed: number, late: () => boolean) => {
    const next = await runPython({ inputs: answers, seed });
    if (late()) return;
    setRunReport(next);
    if (next.needsInput) {
      const shown = next.prints.replace(/\s+$/g, '');
      setConsoleState({ tone: 'ok', text: [shown, '>>> Le programme attend une saisie, dans la zone sous l’éditeur.'].filter(Boolean).join('\n') });
      setPendingInput({ prompt: next.inputPrompt ?? '', answers, seed });
      setInputValue('');
      return;
    }
    setPendingInput(null);
    setConsoleState(consoleFromReport(next, emptyLine));
  };

  const submitInput = async () => {
    if (!pendingInput || running !== null) return;
    const late = nextTurn();
    const answers = [...pendingInput.answers, inputValue];
    setRunning('execute');
    setStatusLine('Exécution du programme');
    try {
      await runInteractive(answers, pendingInput.seed, late);
    } catch (error: any) {
      dropBrokenPython(error);
      if (late()) return;
      setPendingInput(null);
      showRun(unexpectedRunReport(error?.message || 'Erreur inattendue.'));
    } finally {
      if (!late()) {
        setStatusLine(null);
        setRunning(null);
      }
    }
  };

  const stopInput = () => {
    setPendingInput(null);
    setConsoleState((state) => ({ ...state, text: `${state.text.replace(/\n>>> Le programme attend une saisie.*$/, '')}\n>>> Programme arrêté.` }));
  };

  const handleTest = async () => {
    const late = nextTurn();
    typing.mark('c');
    setRunning('test');
    setTab('tests');
    setReport(null);
    setStatusLine(exercise.type === 'sql' ? 'Vérification de la requête' : 'Vérification en cours');
    try {
      if (exercise.type === 'sql' && sqlJs) {
        setSqlResults(null);
        try {
          const results = runSql();
          if (results.length > 0) {
            const lastResult = results[results.length - 1];
            setSqlResults({ columns: lastResult.columns, values: lastResult.values });
          }
        } catch {
          setSqlResults(null);
        }
      }
      const outcome = await (checker ? checker(codeRef.current, typing.snapshot()) : checkExerciseSolution(exercise.id, codeRef.current, typing.snapshot()));
      presentCheck(outcome, late());
    } catch (error: any) {
      if (late()) return;
      // La vérification tourne sur le serveur : une panne de connexion n'est pas une erreur du programme de l'élève.
      const next = unexpectedRunReport(inSheet ? CHECK_UNAVAILABLE : error?.message || 'Erreur inattendue.');
      setConsoleState(consoleFromReport(next, emptyLine));
      setReport(next);
    } finally {
      if (!late()) {
        setStatusLine(null);
        setRunning(null);
      }
    }
  };

  const handleClear = () => {
    setConsoleState(IDLE_CONSOLE);
    setSqlResults(null);
    setReport(null);
    setStatusLine(null);
    setTab('console');
  };

  useEffect(() => {
    if (resultsKey === undefined) return;
    handleClear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultsKey]);

  // Ctrl+Entrée exécute, Ctrl+Maj+Entrée vérifie, depuis Monaco comme depuis l'éditeur tactile.
  const busy = running !== null || paused;
  const shortcuts = useRef({ execute: handleExecute, test: handleTest, busy });
  shortcuts.current = { execute: handleExecute, test: handleTest, busy };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
      if (inSheet) {
        // Une page peut contenir plusieurs fiches, ou une fiche dans une étape masquée : seule la bonne répond.
        const sheet = workRef.current?.closest('.fiche');
        const target = event.target instanceof Element ? event.target.closest('.fiche') : null;
        if (!workRef.current?.offsetParent || document.querySelector('dialog[open]') || sheet !== (target ?? document.querySelector('.fiche'))) return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (shortcuts.current.busy) return;
      if (event.shiftKey && exercise.hasVerification) shortcuts.current.test();
      else shortcuts.current.execute();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [exercise.hasVerification]);

  const handleEditorWillMount = (monaco: any) => {
    monaco.editor.defineTheme('orange-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: 'F97316', fontStyle: 'bold' },
        { token: 'string', foreground: 'FDBA74' },
        { token: 'number', foreground: 'F97316' },
        { token: 'comment', foreground: '525252' },
      ],
      colors: {
        'editor.background': '#1e1e1e',
        'editor.foreground': '#ffffff',
        'editorCursor.foreground': '#F97316',
        'editor.lineHighlightBackground': '#2a2a2a',
      },
    });
  };

  const backHref = exercise.pagePath || '/';

  const modals = (
    <>
      {showSuccessModal && pendingBadge && (
        <SuccessModal
          courseTitle={pendingBadge.courseTitle}
          courseId={pendingBadge.courseId}
          onConfirm={() => {
            setShowSuccessModal(false);
            setPendingBadge(null);
            const [first, ...rest] = pendingQueueRef.current;
            pendingQueueRef.current = rest;
            setUnlockedAchievement(first ?? null);
          }}
          onDismiss={() => {
            setShowSuccessModal(false);
            setPendingBadge(null);
            pendingQueueRef.current = [];
          }}
        />
      )}
      {unlockedAchievement && (
        <AchievementUnlockedModal
          achievement={unlockedAchievement}
          onClose={() => {
            const [first, ...rest] = pendingQueueRef.current;
            pendingQueueRef.current = rest;
            setUnlockedAchievement(first ?? null);
          }}
        />
      )}
    </>
  );

  const work = (
    <div className="exercise-work" ref={workRef}>
      <LabEditor
        exercise={exercise}
        code={code}
        busy={running !== null}
        onCodeChange={setCode}
        onReset={() => setCode(starter)}
        beforeMount={handleEditorWillMount}
        lockdown={lockdown}
        barActions={
          <span className="exercise-bar-actions">
            <button type="button" onClick={handleExecute} disabled={running !== null} className="exercise-bar-run">
              <Play size={13} fill="currentColor" aria-hidden />
              {running === 'execute' ? 'En cours' : 'Exécuter'}
            </button>
            {exercise.hasVerification ? (
              <button type="button" onClick={handleTest} disabled={running !== null} className="exercise-bar-test">
                <Check size={13} aria-hidden />
                {running === 'test' ? 'En cours' : 'Vérifier'}
              </button>
            ) : null}
          </span>
        }
      />
      {pendingInput ? (
        <form
          className="exercise-input"
          onSubmit={(event) => {
            event.preventDefault();
            void submitInput();
          }}
        >
          <label>
            <span className="exercise-input-prompt">{pendingInput.prompt.trim() || 'Le programme attend une saisie'}</span>
            <input
              autoFocus
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              placeholder="Taper la réponse, puis Entrée"
              aria-label={pendingInput.prompt.trim() || 'Saisie demandée par le programme'}
              spellCheck={false}
              autoComplete="off"
            />
          </label>
          <button type="submit" className="exercise-input-send" disabled={running !== null}>
            <CornerDownLeft size={14} aria-hidden /> Envoyer
          </button>
          <button type="button" className="exercise-input-stop" onClick={stopInput} disabled={running !== null}>
            <Square size={12} aria-hidden /> Arrêter
          </button>
        </form>
      ) : null}
      <LabOutput
        exercise={exercise}
        tab={tab}
        onTab={setTab}
        onClear={handleClear}
        onRetryTest={handleTest}
        consoleState={consoleState}
        sqlResults={sqlResults}
        report={report}
        statusLine={statusLine}
        code={code}
      />
      <div className="exercise-actions">
        <span className="exercise-shortcut" aria-hidden>
          <kbd>Ctrl</kbd>+<kbd>Entrée</kbd> exécute
        </span>
        <button type="button" onClick={handleExecute} disabled={running !== null} className="exercise-run">
          <Play size={15} fill="currentColor" aria-hidden />
          {running === 'execute' ? 'Exécution en cours' : 'Exécuter'}
        </button>
        {exercise.hasVerification ? (
          <button type="button" onClick={handleTest} disabled={running !== null} className="exercise-test">
            <Check size={15} aria-hidden />
            {running === 'test' ? 'Vérification en cours' : 'Vérifier'}
          </button>
        ) : null}
      </div>
    </div>
  );

  if (renderSheet) {
    // L'exercice vient de changer : les résultats du précédent s'effacent avant même d'être remis à zéro.
    const fresh = codeOf === exercise.id;
    return (
      <>
        {modals}
        {renderSheet({
          exercise,
          workRef,
          code,
          codeOf,
          setCode,
          resetCode: () => setCode(starter),
          running: fresh ? running : null,
          statusLine,
          view: tab,
          runReport: fresh ? runReport : null,
          report: fresh ? report : null,
          sqlResults: fresh ? sqlResults : null,
          pendingInput: fresh ? pendingInput : null,
          inputValue,
          setInputValue,
          submitInput: () => { void submitInput(); },
          stopInput,
          execute: () => { if (!busy) void handleExecute(); },
          test: () => { if (!busy) void handleTest(); },
        })}
      </>
    );
  }

  if (embedded) {
    return (
      <>
        {modals}
        <div className="sheet-ide">{work}</div>
      </>
    );
  }

  return (
    <>
    <IdeRotatePrompt backHref={backHref} label={exercise.label} />
    <div className="exercise-workspace" inert={portraitPhone}>
      {modals}

      <header className="exercise-toolbar">
        <Link href={backHref} className="exercise-back" title="Retour à la fiche">
          <ArrowLeft size={16} aria-hidden />
          <span>Fiche</span>
        </Link>
        <div className="exercise-toolbar-center">
          <h1 title={exercise.label}>{exercise.label}</h1>
          {isCompleted ? (
            <span className="exercise-validated">
              <CheckCircle size={13} aria-hidden />
              Validé
            </span>
          ) : null}
        </div>
        <button
          type="button"
          className="exercise-statement-toggle"
          aria-pressed={statementOpen}
          aria-controls="exercise-statement"
          onClick={() => setStatementOpen((open) => !open)}
          title={statementOpen ? "Masquer l'énoncé" : "Afficher l'énoncé"}
        >
          <BookOpen size={15} aria-hidden />
          <span>Énoncé</span>
        </button>
        {nav && nav.total > 0 ? (
          <div className="exercise-nav">
            {nav.previous ? (
              <Link href={`/exercice/${encodeURIComponent(nav.previous.id)}`} className="exercise-nav-arrow" aria-label={`Exercice précédent : ${nav.previous.label}`}>
                <ChevronLeft size={16} />
              </Link>
            ) : (
              <button type="button" className="exercise-nav-arrow" disabled aria-label="Pas d'exercice précédent">
                <ChevronLeft size={16} />
              </button>
            )}
            <span className="exercise-nav-count">{nav.marker} / {nav.total}</span>
            {nav.next ? (
              <Link href={`/exercice/${encodeURIComponent(nav.next.id)}`} className="exercise-nav-arrow" aria-label={`Exercice suivant : ${nav.next.label}`}>
                <ChevronRight size={16} />
              </Link>
            ) : (
              <button type="button" className="exercise-nav-arrow" disabled aria-label="Pas d'exercice suivant">
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        ) : null}
        {nav && nav.total > 0 ? (
          <span className="exercise-progress" aria-hidden>
            <span style={{ width: `${(nav.index / nav.total) * 100}%` }} />
          </span>
        ) : null}
      </header>

      <div className={statementOpen ? 'exercise-body' : 'exercise-body is-focus'}>
        <ExerciseStatement label={exercise.label} content={cleanStatement(exercise.content)} />
        {work}
      </div>
    </div>
    </>
  );
}
