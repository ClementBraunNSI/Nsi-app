// Exécution en direct et console, partagées par l'arène et le bac à sable.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage, type LiveEvent, type RunReport } from './api';

export const TOO_LONG =
  "Le programme ne s'est pas arrêté à temps : une boucle ne finit sans doute jamais. Vérifier la condition de chaque boucle while, et que les méthodes appelées dans la boucle ont bien leurs parenthèses.";
export const OVERFLOW = 'Le programme affiche trop de texte : son exécution a été arrêtée.';
export const CRASHED = 'Python s’est arrêté avant la fin du programme.';

export type Line = { kind: 'out' | 'err' | 'typed' | 'sys'; text: string };

export const IDLE: Line[] = [{ kind: 'sys', text: 'En attente d’exécution' }];

export function appendLine(lines: Line[], kind: Line['kind'], text: string): Line[] {
  if (!text) return lines;
  const last = lines[lines.length - 1];
  if (last && last.kind === kind && kind !== 'sys') return [...lines.slice(0, -1), { kind, text: last.text + text }];
  return [...lines, { kind, text }];
}

export function linesFromReport(report: RunReport): Line[] {
  const lines: Line[] = [];
  const prints = (report.stdout ?? report.prints ?? '').replace(/\s+$/, '');
  const testPrints = (report.testStdout ?? report.testPrints ?? '').replace(/\s+$/, '');
  const stderr = (report.stderr ?? '').replace(/\s+$/, '');
  if (prints) lines.push({ kind: 'out', text: `${prints}\n` });
  if (testPrints && testPrints !== prints) lines.push({ kind: 'out', text: `${testPrints}\n` });
  if (stderr) lines.push({ kind: 'err', text: `${stderr}\n` });
  if (report.error) lines.push({ kind: 'err', text: `${report.error}\n` });
  return lines;
}

export function useLiveRun() {
  const [lines, setLines] = useState<Line[]>(IDLE);
  const [running, setRunning] = useState(false);
  const [waiting, setWaiting] = useState<string | null>(null);
  const runRef = useRef<number | null>(null);

  const onEvent = useCallback((event: LiveEvent) => {
    if (event.kind === 'stdout') setLines((current) => appendLine(current, 'out', event.text));
    else if (event.kind === 'stderr') setLines((current) => appendLine(current, 'err', event.text));
    else if (event.kind === 'input') setWaiting(event.prompt);
    else {
      const end = event.end;
      setWaiting(null);
      setLines((current) => {
        switch (end.status) {
          case 'finished':
            return end.error ? appendLine(current, 'err', `${end.error}\n`) : [...current, { kind: 'sys', text: '>>> Programme terminé.' }];
          case 'tooLong':
            return appendLine(current, 'err', `${TOO_LONG}\n`);
          case 'overflow':
            return appendLine(current, 'err', `${OVERFLOW}\n`);
          case 'stopped':
            return [...current, { kind: 'sys', text: '>>> Programme arrêté.' }];
          default:
            return appendLine(current, 'err', `${end.message || CRASHED}\n`);
        }
      });
      if (runRef.current !== null) void api.runForget(runRef.current);
      runRef.current = null;
      setRunning(false);
    }
  }, []);

  const start = useCallback(async (code: string) => {
    if (runRef.current !== null) return;
    setLines([]);
    setWaiting(null);
    setRunning(true);
    try {
      runRef.current = await api.runStart(code, onEvent);
    } catch (error) {
      setRunning(false);
      setLines([{ kind: 'err', text: `${errorMessage(error)}\n` }]);
    }
  }, [onEvent]);

  const stop = useCallback(() => {
    if (runRef.current !== null) void api.runStop(runRef.current);
  }, []);

  const answer = useCallback((text: string) => {
    if (runRef.current === null) return;
    setLines((current) => appendLine(current, 'typed', `${text}\n`));
    setWaiting(null);
    void api.runInput(runRef.current, text);
  }, []);

  useEffect(() => () => {
    if (runRef.current !== null) void api.runStop(runRef.current);
  }, []);

  return { lines, setLines, running, waiting, start, stop, answer };
}

export function ConsolePanel({ lines, running, waiting, onAnswer }: { lines: Line[]; running: boolean; waiting: string | null; onAnswer: (text: string) => void }) {
  const [value, setValue] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [lines, waiting]);
  useEffect(() => {
    if (waiting !== null) setValue('');
  }, [waiting]);
  return (
    <div className="console">
      <div className="panel-title">
        <span>Console</span>
        <span>{running ? (waiting !== null ? 'Saisie attendue' : 'En cours') : 'Python 3.12'}</span>
      </div>
      <div className="console-body" onClick={() => document.getElementById('console-answer')?.focus()}>
        {lines.map((line, index) => (
          <span key={index} className={line.kind === 'out' ? undefined : line.kind}>
            {line.text}
            {line.kind === 'sys' ? '\n' : ''}
          </span>
        ))}
        {waiting !== null ? (
          <form
            className="console-input"
            onSubmit={(event) => {
              event.preventDefault();
              onAnswer(value);
            }}
          >
            <input
              id="console-answer"
              autoFocus
              value={value}
              onChange={(event) => setValue(event.target.value)}
              aria-label={waiting || 'Saisie demandée par le programme'}
              placeholder="réponse, puis Entrée"
              spellCheck={false}
              autoComplete="off"
            />
          </form>
        ) : null}
        <div ref={end} />
      </div>
    </div>
  );
}
