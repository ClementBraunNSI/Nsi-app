// Arène : énoncé, éditeur, console en direct et tests. « Exécuter » lance le programme dans le Python de
// l'application ; « Vérifier » donne d'abord le résultat calculé sur l'ordinateur, puis l'enregistre sur le serveur.
// Exercice à réponse écrite : l'énoncé et la réponse à rendre, à la place de l'éditeur.
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, errorMessage, type Catalogue, type Exercise, type LocalCheck, type RunReport, type ServerCheck, type Sheet } from '../api';
import { exerciseMarker, sheetLock, stripMarker } from '../progress';
import { IconBack, IconCheck, IconLock, IconNext, IconPlay, IconShield, IconStop } from '../icons';
import { CRASHED, ConsolePanel, IDLE, OVERFLOW, TOO_LONG, linesFromReport, useLiveRun } from '../liveRun';
import { CodeEditor } from './CodeEditor';
import { lockReason } from './Parcours';
import { Statement } from './Statement';
import { WrittenAnswer } from './WrittenAnswer';

const draftKey = (id: string) => `code-brouillon-${id}`;

function readDraft(id: string): string | null {
  try {
    return localStorage.getItem(draftKey(id));
  } catch {
    return null;
  }
}

function writeDraft(id: string, code: string, starter: string) {
  try {
    if (code && code !== starter) localStorage.setItem(draftKey(id), code);
    else localStorage.removeItem(draftKey(id));
  } catch {
    /* stockage indisponible : le brouillon n'est pas gardé */
  }
}

type Props = {
  exerciseId: string;
  sheet: Sheet | null;
  catalogue: Catalogue;
  site: string;
  fontSize: number;
  onBack: () => void;
  onOpen: (id: string) => void;
  onValidated: (id: string, result: ServerCheck) => void;
};

export function Arena({ exerciseId, sheet, catalogue, site, fontSize, onBack, onOpen, onValidated }: Props) {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const codeRef = useRef('');
  const live = useLiveRun();
  const [phase, setPhase] = useState<'idle' | 'local' | 'server' | 'done'>('idle');
  const [local, setLocal] = useState<LocalCheck | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [server, setServer] = useState<ServerCheck | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const done = useMemo(() => new Set(catalogue.done), [catalogue.done]);
  const lock = useMemo(() => (sheet ? sheetLock(sheet, done) : null), [sheet, done]);
  const preview = catalogue.user.preview;
  const isLocked = (id: string) => !preview && (lock?.locked.has(id) ?? false);
  const [slow, setSlow] = useState(false);
  // Envoi du code à l'enseignant, dans la messagerie (comptes élèves).
  const [shared, setShared] = useState<string | null>(null);
  const canShare = catalogue.user.role === 'student';

  useEffect(() => {
    let cancelled = false;
    // Le site peut être lent (premier appel, site lancé en développement) : un mot l'indique au bout de quelques secondes.
    const slowTimer = window.setTimeout(() => !cancelled && setSlow(true), 6000);
    api
      .exercise(exerciseId, sheet?.courseId)
      .then((loaded) => {
        if (cancelled) return;
        const start = readDraft(loaded.id) ?? loaded.starterCode ?? '';
        codeRef.current = start;
        setCode(start);
        setExercise(loaded);
      })
      .catch((error) => !cancelled && setLoadError(errorMessage(error)))
      .finally(() => window.clearTimeout(slowTimer));
    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
    };
    // La fiche ne change pas pour un même exercice : seul l'identifiant relance le chargement.
  }, [exerciseId]);

  const position = sheet ? sheet.exercises.findIndex((item) => item.id === exerciseId) : -1;
  const nextExercise = sheet && position >= 0 ? sheet.exercises.slice(position + 1).find((item) => item.type === 'python' || item.type === 'reponse') : undefined;
  const missingModules = exercise?.type === 'python' && (exercise.pythonPackages?.length ?? 0) > 0;
  const canRun = exercise?.type === 'python' && !missingModules;
  const busy = live.running || phase === 'local' || phase === 'server';

  const changeCode = (value: string) => {
    codeRef.current = value;
    setCode(value);
    if (exercise) writeDraft(exercise.id, value, exercise.starterCode ?? '');
  };

  const execute = async () => {
    if (!canRun || busy) return;
    await live.start(codeRef.current);
  };

  const check = async () => {
    if (!exercise?.hasVerification || busy) return;
    const submitted = codeRef.current;
    setLocal(null);
    setLocalError(null);
    setServer(null);
    setServerError(null);
    if (exercise.localCheck) {
      setPhase('local');
      try {
        const result = await api.checkLocal(exercise.id, submitted);
        setLocal(result);
        if (result.outcome === 'report') live.setLines(linesFromReport(result.report));
        else if (result.outcome === 'tooLong') live.setLines([{ kind: 'err', text: `${TOO_LONG}\n` }]);
        else if (result.outcome === 'overflow') live.setLines([{ kind: 'err', text: `${OVERFLOW}\n` }]);
        else live.setLines([{ kind: 'err', text: `${result.message || CRASHED}\n` }]);
      } catch (error) {
        setLocalError(errorMessage(error));
      }
    }
    setPhase('server');
    try {
      const result = await api.checkServer(exercise.id, submitted);
      setServer(result);
      const lines = linesFromReport(result.report);
      live.setLines(lines.length > 0 ? lines : IDLE);
      if (result.recorded && result.report.validated) onValidated(exercise.id, result);
    } catch (error) {
      setServerError(errorMessage(error));
    }
    setPhase('done');
  };

  const shareCode = async () => {
    if (!exercise || shared === 'Envoi') return;
    setShared('Envoi');
    try {
      await api.sendMessage('code', `# ${exercise.courseTitle} : ${stripMarker(exercise.label)}\n${codeRef.current}`);
      setShared('Code envoyé à l’enseignant, à retrouver dans Messages.');
    } catch (error) {
      setShared(errorMessage(error));
    }
  };

  const shortcuts = useRef({ execute, check });
  shortcuts.current = { execute, check };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      if (event.shiftKey) void shortcuts.current.check();
      else void shortcuts.current.execute();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const report: RunReport | null = server?.report ?? (local?.outcome === 'report' ? local.report : null);

  if (isLocked(exerciseId)) {
    return (
      <div className="empty fade-in">
        <IconLock size={40} />
        <p>{lockReason(lock?.level ?? '', sheet?.gate?.ids.includes(exerciseId) ?? false)}.</p>
        <button type="button" className="btn btn-ghost" onClick={onBack}>Retour au parcours</button>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="empty fade-in">
        <img src="/site/images/fox_bug.png" alt="" />
        <p>{loadError}</p>
        <button type="button" className="btn btn-ghost" onClick={onBack}>Retour au parcours</button>
      </div>
    );
  }

  return (
    <div className="arena">
      <header className="arena-head">
        <button type="button" className="btn btn-ghost btn-small" onClick={onBack} title="Retour au parcours">
          <IconBack size={16} /> Parcours
        </button>
        <div className="title">
          <span className="kicker">{sheet?.courseTitle ?? exercise?.courseTitle ?? ''}</span>
          <strong>{exercise ? stripMarker(exercise.label) : 'Chargement'}</strong>
        </div>
        {sheet ? (
          <div className="pips" aria-label="Exercices de la fiche">
            {sheet.exercises.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpen(item.id)}
                disabled={isLocked(item.id)}
                title={isLocked(item.id) ? `${item.label} : ${lockReason(lock?.level ?? '', sheet.gate?.ids.includes(item.id) ?? false).toLowerCase()}` : item.label}
                className={item.id === exerciseId ? 'current' : done.has(item.id) ? 'done' : lock?.locked.has(item.id) ? 'locked' : undefined}
                aria-label={`Exercice ${exerciseMarker(item.label, index)}`}
              />
            ))}
          </div>
        ) : null}
        {done.has(exerciseId) ? <span className="pill pill-ok"><IconCheck size={12} /> Validé</span> : null}
        {nextExercise ? (
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => onOpen(nextExercise.id)}
            disabled={isLocked(nextExercise.id)}
            title={isLocked(nextExercise.id) ? lockReason(lock?.level ?? '', sheet?.gate?.ids.includes(nextExercise.id) ?? false) : undefined}
          >
            {isLocked(nextExercise.id) ? <IconLock size={14} /> : null} Suivant <IconNext size={16} />
          </button>
        ) : null}
      </header>

      <div className="arena-body">
        {exercise ? (
          <Statement exercise={exercise} site={site} />
        ) : (
          <article className="statement">
            <div className="loading-statement"><span className="spinner" /> Chargement de l’exercice</div>
            {slow ? <p className="muted" style={{ fontSize: 13 }}>Le site met du temps à répondre. La suite de la fiche s’ouvrira ensuite sans attendre.</p> : null}
          </article>
        )}

        {exercise?.type === 'reponse' ? (
          <WrittenAnswer exerciseId={exercise.id} canAnswer={catalogue.user.role === 'student' || catalogue.user.role === 'invite'} />
        ) : (
        <section className="workbench">
          {exercise ? <CodeEditor value={code} onChange={changeCode} fontSize={fontSize} /> : <div className="editor-host" />}

          <div className="actionbar">
            {live.running ? (
              <button type="button" className="btn btn-ghost" onClick={live.stop}>
                <IconStop size={14} /> Arrêter
              </button>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => void execute()} disabled={!canRun || busy}>
                <IconPlay size={14} /> Exécuter
              </button>
            )}
            {exercise?.hasVerification ? (
              <button type="button" className="btn btn-primary" onClick={() => void check()} disabled={busy}>
                <IconCheck size={16} /> Vérifier
              </button>
            ) : null}
            {canShare && exercise ? (
              <button type="button" className="btn btn-ghost btn-small" onClick={() => void shareCode()} disabled={shared === 'Envoi'} title="Envoyer ce code à l’enseignant, dans la messagerie">
                Envoyer à l’enseignant
              </button>
            ) : null}
            <span className="grow" />
            {shared && shared !== 'Envoi' ? (
              <span className="muted" style={{ fontSize: 13 }} role="status">{shared}</span>
            ) : missingModules ? (
              <span className="muted" style={{ fontSize: 13 }}>
                Modules {exercise?.pythonPackages?.join(', ')} absents du Python de l’application : seule la vérification sur le serveur est possible.
              </span>
            ) : exercise?.type === 'sql' ? (
              <span className="muted" style={{ fontSize: 13 }}>Exercice SQL : vérification sur le serveur.</span>
            ) : (
              <span className="muted" style={{ fontSize: 12 }}>
                <kbd>Ctrl</kbd> + <kbd>Entrée</kbd> exécute · <kbd>Ctrl</kbd> + <kbd>Maj</kbd> + <kbd>Entrée</kbd> vérifie
              </span>
            )}
          </div>

          <div className="lower">
            <ConsolePanel lines={live.lines} running={live.running} waiting={live.waiting} onAnswer={live.answer} />
            <div className="tests">
              <div className="panel-title">
                <span>Tests</span>
                {server ? <span>Résultat du serveur</span> : local ? <span>Calculé sur l’ordinateur</span> : null}
              </div>
              <div className="tests-body">
                <Verdict phase={phase} report={report} server={server} local={local} localError={localError} serverError={serverError} />
                {report?.tests.map((test, index) => (
                  <div key={`${index}-${test.label}`} className={`test-card ${test.ok ? 'ok' : 'ko'}`} style={{ animationDelay: `${index * 40}ms` }}>
                    <span className="icon">{test.ok ? '✓' : '✗'}</span>
                    <div>
                      <div className="label">{test.label}</div>
                      {test.detail ? <div className="muted" style={{ fontSize: 13 }}>{test.detail}</div> : null}
                      {!test.ok && (test.actual !== undefined || test.expected !== undefined) ? (
                        <div className="compare">
                          <span className="muted">Attendu</span>
                          <code>{test.expected}</code>
                          <span className="muted">Obtenu</span>
                          <code>{test.actual}</code>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
                {!report && phase === 'idle' ? (
                  <p className="muted" style={{ fontSize: 13, margin: 4 }}>
                    « Vérifier » lance les tests : d’abord sur l’ordinateur, dans le Python de l’application, puis sur le serveur, qui enregistre le résultat.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </section>
        )}
      </div>
    </div>
  );
}

function Verdict({
  phase,
  report,
  server,
  local,
  localError,
  serverError,
}: {
  phase: string;
  report: RunReport | null;
  server: ServerCheck | null;
  local: LocalCheck | null;
  localError: string | null;
  serverError: string | null;
}) {
  if (phase === 'local') return <div className="verdict"><span className="spinner" /> Tests sur l’ordinateur</div>;
  const failed = report?.tests.filter((test) => !test.ok).length ?? 0;
  return (
    <>
      {phase === 'server' ? <div className="verdict"><span className="spinner" /> Enregistrement sur le serveur</div> : null}
      {localError ? <div className="notice info">Tests sur l’ordinateur indisponibles : {localError}</div> : null}
      {local && local.outcome !== 'report' ? (
        <div className="notice">{local.outcome === 'tooLong' ? TOO_LONG : local.outcome === 'overflow' ? OVERFLOW : local.message || CRASHED}</div>
      ) : null}
      {serverError ? (
        <div className="notice">
          {report ? 'Résultat calculé sur l’ordinateur, pas encore enregistré. ' : ''}
          {serverError}
        </div>
      ) : null}
      {report && phase !== 'server' ? (
        notSaved(server) ? (
          <div className="verdict warn"><IconShield size={18} /> Tests réussis, validation non enregistrée</div>
        ) : report.validated && report.tests.length > 0 ? (
          <div className="verdict ok"><IconShield size={18} /> {server?.report.validationNote ?? (server?.recorded ? 'Exercice validé' : 'Tous les tests passent')}</div>
        ) : report.status === 'error' ? (
          <div className="verdict ko">Erreur dans le programme</div>
        ) : (
          <div className="verdict ko">{failed} test{failed > 1 ? 's ne passent' : ' ne passe'} pas</div>
        )
      ) : null}
      {server?.report.saveWarning ? (
        <div className="notice">
          {server.report.saveWarning} {notSaved(server) ? 'L’exercice ne compte pas encore comme validé : relancer « Vérifier » un peu plus tard.' : ''}
        </div>
      ) : null}
    </>
  );
}

/** Le serveur trouve la solution juste mais n'a pas pu l'enregistrer (compte élève). */
function notSaved(server: ServerCheck | null): boolean {
  return Boolean(server && server.report.validated && !server.recorded && server.report.saveWarning);
}
