// Bac à sable : écrire et exécuter n'importe quel programme Python, sans exercice ni connexion.
import { useEffect, useRef, useState } from 'react';
import { IconBack, IconPlay, IconShield, IconStop } from '../icons';
import { ConsolePanel, useLiveRun } from '../liveRun';
import { CodeEditor } from './CodeEditor';

const KEY = 'bac-a-sable';
const STARTER = `# Bac à sable : le programme tourne dans le Python de l'application.
prenom = input("Prénom ? ")
for i in range(3):
    print("Bonjour", prenom, "!" * (i + 1))
`;

export function Sandbox({ fontSize, onBack }: { fontSize: number; onBack?: () => void }) {
  const [code, setCode] = useState(() => localStorage.getItem(KEY) ?? STARTER);
  const codeRef = useRef(code);
  const live = useLiveRun();

  const change = (value: string) => {
    codeRef.current = value;
    setCode(value);
    localStorage.setItem(KEY, value);
  };

  const run = useRef(() => {});
  run.current = () => {
    if (!live.running) void live.start(codeRef.current);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        run.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return (
    <div className="arena">
      <header className="arena-head">
        {onBack ? (
          <button type="button" className="btn btn-ghost btn-small" onClick={onBack}>
            <IconBack size={16} /> Connexion
          </button>
        ) : null}
        <div className="title">
          <span className="kicker">Bac à sable</span>
          <strong>Python libre</strong>
        </div>
        <span className="pill" title="Ni fichiers, ni réseau, ni réglages du système">
          <IconShield size={14} /> Isolé de l’ordinateur
        </span>
      </header>
      <div className="workbench" style={{ gridTemplateRows: '1fr auto minmax(200px, 38%)' }}>
        <CodeEditor value={code} onChange={change} fontSize={fontSize} />
        <div className="actionbar">
          {live.running ? (
            <button type="button" className="btn btn-ghost" onClick={live.stop}>
              <IconStop size={14} /> Arrêter
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => run.current()}>
              <IconPlay size={14} /> Exécuter
            </button>
          )}
          <span className="grow" />
          <span className="muted" style={{ fontSize: 12 }}><kbd>Ctrl</kbd> + <kbd>Entrée</kbd> exécute</span>
        </div>
        <div className="lower" style={{ gridTemplateColumns: '1fr' }}>
          <ConsolePanel lines={live.lines} running={live.running} waiting={live.waiting} onAnswer={live.answer} />
        </div>
      </div>
    </div>
  );
}
