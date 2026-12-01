/**
 * Application de bureau (dossier desktop/) : elle affiche le site et lui prête le Python de l'ordinateur.
 * Dans un navigateur, `window.taniereDesktop` n'existe pas et tout passe par Pyodide, comme avant.
 */

import type { ExerciseFile } from './python-check';

export type DesktopRunPayload = {
  mode: 'execute' | 'check';
  user: string;
  tests?: string;
  inputs?: string[];
  seed?: number;
  packages?: string[];
  /** Fichiers de l'exercice : seulement si `LocalPython.files` (application en version 2 au moins). */
  files?: ExerciseFile[];
};

export type DesktopRunResult =
  /** Rapport JSON du runner, en texte, à lire avec parsePythonCheckResult. */
  | { ok: true; report: string }
  | { ok: false; reason: 'too-long' | 'overflow' }
  | { ok: false; reason: 'missing-packages'; missing: string[] }
  | { ok: false; reason: 'crashed' | 'unavailable'; message?: string };

type DesktopBridge = {
  version: number;
  python: {
    info: () => Promise<{ available: boolean; version?: string }>;
    run: (payload: DesktopRunPayload) => Promise<DesktopRunResult>;
  };
};

function bridge(): DesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const value = (window as unknown as { taniereDesktop?: DesktopBridge }).taniereDesktop;
  return value?.python ? value : null;
}

/** Vrai dans l'application de bureau, avant même de savoir si Python est installé. */
export function inDesktopApp(): boolean {
  return bridge() !== null;
}

export type LocalPython = {
  version: string;
  /** L'application écrit les fichiers de l'exercice avant le programme (pont en version 2 et plus). */
  files: boolean;
  run: (payload: DesktopRunPayload) => Promise<DesktopRunResult>;
};

/** Python de l'ordinateur, ou `null` : navigateur, Python absent, ou pont indisponible. */
export async function localPython(): Promise<LocalPython | null> {
  const desktop = bridge();
  if (!desktop) return null;
  try {
    const info = await desktop.python.info();
    if (!info?.available) return null;
    return { version: info.version ?? '', files: desktop.version >= 2, run: (payload) => desktop.python.run(payload) };
  } catch {
    return null;
  }
}
