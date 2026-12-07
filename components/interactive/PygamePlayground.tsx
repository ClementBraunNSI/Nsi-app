"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Gamepad2, Library, Loader2, Play, RotateCcw, Square } from 'lucide-react';
import { PYODIDE_SCRIPT_URL, pyodideIndexURL } from '@/lib/vendor-assets';
import SimpleCodeEditor from './SimpleCodeEditor';
import { getMyProjectLibrary } from '@/app/actions/getExercises';

/**
 * Programme pygame lancé dans la page : Pyodide + pygame-ce dessinent dans un canvas.
 *
 * `kit` est un dossier publié avec un manifest.json : les fichiers à copier à côté du programme
 * (données, images, carte) et les fichiers modifiables par l'élève (jeu.py, foxmon_regles.py…),
 * dont le contenu de départ est lu dans le kit. Le travail de l'élève reste dans ce navigateur.
 *
 * La boucle de jeu doit rendre la main au navigateur à chaque image (`await asyncio.sleep(…)`) :
 * une boucle `while` sans pause bloquerait la page. `asyncio.run(main())` est accepté tel quel.
 * `demo` (facultatif) : le jeu complet, compilé (marshal, Python 3.12), sans son code source.
 * `bibliotheque` (facultatif) : module de la bibliothèque du projet (lib/project-library.mjs) ; le bouton
 * « Mes fonctions réussies » remplit ce fichier avec les fonctions que l'élève a réussies dans les exercices.
 */

type Manifest = { files: string[]; editables: string[]; main: string };

const RUN_DIR = '/home/pyodide/pygame';
// Une seule instance de Pyodide par page, partagée par les lancements successifs.
let runtime: Promise<any> | null = null;

function loadRuntime(): Promise<any> {
  if (runtime) return runtime;
  runtime = new Promise<void>((resolve, reject) => {
    if (window.loadPyodide) return resolve();
    const script = document.createElement('script');
    script.src = PYODIDE_SCRIPT_URL;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Pyodide ne se charge pas.'));
    document.head.appendChild(script);
  }).then(async () => {
    const py = await window.loadPyodide!({ indexURL: pyodideIndexURL() });
    await py.loadPackage('pygame-ce');
    return py;
  });
  runtime.catch(() => { runtime = null; });
  return runtime;
}

const PREPARE = `
import asyncio, os, sys, warnings
warnings.filterwarnings("ignore")
os.environ["SDL_EMSCRIPTEN_KEYBOARD_ELEMENT"] = "#canvas"
os.chdir(${JSON.stringify(RUN_DIR)})
if ${JSON.stringify(RUN_DIR)} not in sys.path:
    sys.path.insert(0, ${JSON.stringify(RUN_DIR)})
for _nom in list(sys.modules):
    if _nom in __nsi_modules__:
        del sys.modules[_nom]
__nsi_taches__ = []
def __nsi_run__(coro):
    tache = asyncio.ensure_future(coro)
    __nsi_taches__.append(tache)
    return tache
asyncio.run = __nsi_run__
`;

const FINISH = `
import asyncio, pygame
try:
    for _t in list(__nsi_taches__):
        await _t
finally:
    pygame.quit()
`;

const STOP = `
for _t in list(globals().get("__nsi_taches__", [])):
    _t.cancel()
`;

function storageKey(kit: string, name: string) {
  return `pygame-playground:${kit}:${name}`;
}

export default function PygamePlayground({ kit, demo, bibliotheque, titre = 'Jeu' }: { kit: string; demo?: string; bibliotheque?: string; titre?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [starters, setStarters] = useState<Record<string, string>>({});
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [tab, setTab] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'running'>('idle');
  const [output, setOutput] = useState('');
  const kitReady = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const m: Manifest = await (await fetch(`${kit}/manifest.json`)).json();
      const texts: Record<string, string> = {};
      for (const name of m.editables) texts[name] = await (await fetch(`${kit}/${name}`)).text();
      if (cancelled) return;
      const saved: Record<string, string> = {};
      for (const name of m.editables) {
        let value: string | null = null;
        try { value = window.localStorage.getItem(storageKey(kit, name)); } catch { /* stockage indisponible */ }
        saved[name] = value ?? texts[name];
      }
      setManifest(m);
      setStarters(texts);
      setCodes(saved);
      setTab(m.main);
    })().catch(() => setOutput('Le kit du jeu ne se charge pas.'));
    return () => { cancelled = true; };
  }, [kit]);

  const edit = (name: string, value: string) => {
    setCodes((previous) => ({ ...previous, [name]: value }));
    try { window.localStorage.setItem(storageKey(kit, name), value); } catch { /* stockage indisponible */ }
  };

  const stop = useCallback(async () => {
    if (!runtime) return;
    const py = await runtime;
    py.runPython(STOP);
  }, []);

  useEffect(() => () => { stop(); }, [stop]);

  const prepare = async () => {
    setStatus('loading');
    setOutput('');
    const py = await loadRuntime();
    py.setStdout({ batched: (line: string) => setOutput((text) => (text + line + '\n').slice(-6000)) });
    py.setStderr({ batched: (line: string) => setOutput((text) => (text + line + '\n').slice(-6000)) });
    py.canvas.setCanvas2D(canvasRef.current);
    if (!kitReady.current && manifest) {
      for (const file of manifest.files) {
        const parts = `${RUN_DIR}/${file}`.split('/');
        for (let k = 2; k < parts.length; k += 1) {
          const dir = parts.slice(0, k).join('/');
          if (!py.FS.analyzePath(dir).exists) py.FS.mkdir(dir);
        }
        const bytes = new Uint8Array(await (await fetch(`${kit}/${file}`)).arrayBuffer());
        py.FS.writeFile(`${RUN_DIR}/${file}`, bytes);
      }
      kitReady.current = true;
    }
    return py;
  };

  const runPython = async (py: any, source: string) => {
    setStatus('running');
    canvasRef.current?.focus();
    try {
      await py.runPythonAsync(source);
      setOutput((text) => text + '— Fin du programme.\n');
    } catch (error) {
      const message = String((error as Error)?.message || error);
      if (/CancelledError/.test(message)) setOutput((text) => text + '— Programme arrêté.\n');
      else setOutput((text) => text + message.split('\n').filter((l) => !l.includes('/lib/python3')).slice(-12).join('\n') + '\n');
    } finally {
      setStatus('idle');
    }
  };

  const run = async () => {
    if (!manifest || status !== 'idle') return;
    const main = codes[manifest.main] || '';
    if (!/await\s+asyncio\.sleep\s*\(/.test(main)) {
      setOutput('La boucle de jeu doit contenir await asyncio.sleep(1 / 30) : sans cette pause, la page se bloquerait.\n'
        + 'Mettre la boucle dans async def main(), et lancer le jeu avec asyncio.run(main()).\n');
      return;
    }
    try {
      const py = await prepare();
      for (const name of manifest.editables) py.FS.writeFile(`${RUN_DIR}/${name}`, codes[name] ?? '');
      const modules = manifest.editables.map((name) => name.replace(/\.py$/, ''));
      const source = `__nsi_modules__ = ${JSON.stringify(modules)}\n${PREPARE}\n`
        + `__nsi_code__ = compile(open(${JSON.stringify(manifest.main)}, encoding="utf-8").read(), ${JSON.stringify(manifest.main)}, "exec")\n`
        + `exec(__nsi_code__, {"__name__": "__main__"})\n${FINISH}`;
      await runPython(py, source);
    } catch (error) {
      setStatus('idle');
      setOutput(String((error as Error)?.message || error));
    }
  };

  const runDemo = async () => {
    if (!demo || status !== 'idle') return;
    try {
      const py = await prepare();
      const payload = await (await fetch(demo)).json();
      py.globals.set('__nsi_demo__', py.toPy(payload));
      const modules = Object.keys(payload.modules);
      const source = `__nsi_modules__ = ${JSON.stringify([...modules, 'jeu'])}\n${PREPARE}\n`
        + `import base64, marshal, types\n`
        + `for _nom, _code in __nsi_demo__["modules"].items():\n`
        + `    _m = types.ModuleType(_nom)\n`
        + `    exec(marshal.loads(base64.b64decode(_code)), _m.__dict__)\n`
        + `    sys.modules[_nom] = _m\n`
        + `exec(marshal.loads(base64.b64decode(__nsi_demo__["main"])), {"__name__": "__main__"})\n${FINISH}`;
      await runPython(py, source);
    } catch (error) {
      setStatus('idle');
      setOutput(String((error as Error)?.message || error));
    }
  };

  const reset = () => {
    if (!tab || !window.confirm(`Remettre ${tab} comme au départ ? Les modifications de ce fichier seront perdues.`)) return;
    edit(tab, starters[tab] ?? '');
  };

  const importLibrary = async () => {
    if (!bibliotheque) return;
    const name = `${bibliotheque}.py`;
    if (!window.confirm(`Remplacer ${name} par les fonctions que tu as réussies dans les exercices du projet ?`)) return;
    const text = await getMyProjectLibrary(bibliotheque).catch(() => null);
    if (!text) {
      setOutput('Les fonctions réussies ne sont disponibles qu\'avec un compte connecté.\n');
      return;
    }
    edit(name, text);
    setTab(name);
    setOutput(`${name} contient maintenant tes fonctions réussies. Une fonction pas encore réussie y renvoie vers son exercice.\n`);
  };

  const download = () => {
    const blob = new Blob([codes[tab] ?? ''], { type: 'text/x-python' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = tab;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const busy = status !== 'idle';

  return (
    <div className="pygame-playground not-prose">
      <div className="pygame-playground-bar">
        <span className="pygame-playground-title"><Gamepad2 size={18} aria-hidden /> {titre}</span>
        <div className="pygame-playground-actions">
          {busy ? (
            <button type="button" className="pygame-btn" onClick={stop} disabled={status === 'loading'}>
              {status === 'loading' ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Square size={16} aria-hidden />}
              {status === 'loading' ? 'Chargement…' : 'Arrêter'}
            </button>
          ) : (
            <>
              <button type="button" className="pygame-btn is-primary" onClick={run} disabled={!manifest}>
                <Play size={16} aria-hidden /> Lancer mon code
              </button>
              {demo && (
                <button type="button" className="pygame-btn" onClick={runDemo} disabled={!manifest}>
                  <Gamepad2 size={16} aria-hidden /> Jouer à la démo
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="pygame-playground-screen">
        <canvas
          id="canvas"
          ref={canvasRef}
          width={960}
          height={660}
          tabIndex={0}
          aria-label="Écran du jeu : cliquer dessus puis jouer au clavier"
          onClick={() => canvasRef.current?.focus()}
        />
        {!busy && <p className="pygame-playground-hint">Cliquer sur « Lancer », puis jouer au clavier : flèches, Entrée, Espace, Échap.</p>}
      </div>
      {output && <pre className="pygame-playground-output">{output}</pre>}
      {manifest && (
        <div className="pygame-playground-editor">
          <div className="pygame-playground-tabs" role="tablist">
            {manifest.editables.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                className={`pygame-tab${tab === name ? ' is-active' : ''}`}
                onClick={() => setTab(name)}
              >
                {name}
              </button>
            ))}
            <span className="pygame-playground-tools">
              {bibliotheque && manifest.editables.includes(`${bibliotheque}.py`) && (
                <button type="button" className="pygame-btn is-small" onClick={importLibrary} title="Reprendre les fonctions réussies dans les exercices">
                  <Library size={14} aria-hidden /> Mes fonctions réussies
                </button>
              )}
              <button type="button" className="pygame-btn is-small" onClick={download} title="Télécharger ce fichier">
                <Download size={14} aria-hidden /> Télécharger
              </button>
              <button type="button" className="pygame-btn is-small" onClick={reset} title="Revenir au fichier de départ">
                <RotateCcw size={14} aria-hidden /> Départ
              </button>
            </span>
          </div>
          <SimpleCodeEditor
            value={codes[tab] ?? ''}
            onChange={(value) => edit(tab, value)}
            language="python"
            height="420px"
            ariaLabel={`Code de ${tab}`}
          />
        </div>
      )}
    </div>
  );
}
