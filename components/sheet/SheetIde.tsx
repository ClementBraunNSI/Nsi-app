'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { ExerciseCheckResult, LabExercise } from '@/lib/exercise-catalog';
import { ExerciseWorkspace } from '@/components/lab/ExerciseWorkspace';
import { everyTestPassed } from '@/lib/python-check';
import { SheetActions, SheetCode, type SheetCodeHandle } from './SheetCode';
import { SheetResult, type Success } from './SheetResult';

/** Place du code pendant son chargement, ou message quand il n'y en a pas. */
export function CodePlaceholder({ children }: { children?: ReactNode }) {
  return <div className="fiche-code is-vide">{children ?? <span className="fiche-code-attente">Chargement de l'éditeur…</span>}</div>;
}

type SheetIdeProps = {
  exerciseId: string;
  /** Exercice suivant : chargé d'avance, pour passer de l'un à l'autre sans attendre. */
  nextId: string | null;
  load: (id: string) => Promise<LabExercise | null>;
  /** Message affiché quand l'exercice ne peut pas être chargé. */
  unavailable: ReactNode;
  /** Emplacement du résultat, sous l'énoncé. */
  slot: HTMLElement | null;
  direction: number;
  success: Success;
  fox: string;
  onCompleted: (id: string) => void;
  /** Vérification propre à la page ; par défaut, celle des exercices des fiches. */
  checker?: (code: string, typingTrace: unknown) => Promise<ExerciseCheckResult>;
  /** Code qui passe avant le brouillon du navigateur, pour l'exercice donné. */
  codeFor?: (id: string) => string | undefined;
  onCodeChange?: (id: string, code: string) => void;
  /** Change quand les codes de départ déjà chargés ne sont plus à jour : seul l'exercice affiché garde le sien. */
  revision?: number;
  /** Évaluation, défi surveillé : ni menu contextuel ni dépôt de texte venu d'ailleurs dans l'éditeur. */
  lockdown?: boolean;
  /** Exercice à niveaux : en changer efface le résultat affiché, le code reste. */
  resultsKey?: string;
};

/** Code et résultat de l'exercice affiché. L'éditeur et Python restent en place d'un exercice à l'autre. */
export function SheetIde({ exerciseId, nextId, load, unavailable, slot, direction, success, fox, onCompleted, checker, codeFor, onCodeChange, revision = 0, lockdown = false, resultsKey }: SheetIdeProps) {
  const [cache, setCache] = useState<Record<string, LabExercise | null>>({});
  const [failed, setFailed] = useState<string | null>(null);
  const [last, setLast] = useState<LabExercise | null>(null);
  const asked = useRef(new Set<string>());
  const known = useRef(revision);
  const code = useRef<SheetCodeHandle>(null);
  const wanted = cache[exerciseId];
  if (wanted && wanted !== last) setLast(wanted);

  useEffect(() => {
    if (known.current !== revision) {
      known.current = revision;
      asked.current = new Set(wanted ? [exerciseId] : []);
      setCache(wanted ? { [exerciseId]: wanted } : {});
    }
    const requests = asked.current;
    const fetchOnce = (id: string) => {
      if (requests.has(id)) return;
      requests.add(id);
      setFailed((before) => (before === id ? null : before));
      load(id).then(
        (loaded) => { if (requests === asked.current) setCache((before) => ({ ...before, [id]: loaded })); },
        () => {
          requests.delete(id);
          if (requests === asked.current) setFailed(id);
        },
      );
    };
    fetchOnce(exerciseId);
    if (nextId) fetchOnce(nextId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId, nextId, revision]);

  if (wanted === null || (wanted === undefined && failed === exerciseId)) return <CodePlaceholder>{unavailable}</CodePlaceholder>;
  const exercise = wanted ?? last;
  if (!exercise) return <CodePlaceholder />;

  return (
    <ExerciseWorkspace
      exercise={exercise}
      nav={null}
      paused={!wanted}
      onCompleted={onCompleted}
      checker={checker}
      lockdown={lockdown}
      resultsKey={resultsKey}
      initialCode={codeFor?.(exercise.id)}
      onCodeChange={onCodeChange && ((value) => onCodeChange(exercise.id, value))}
      renderSheet={(run) => (
        <>
          {slot && wanted && createPortal(
            <SheetResult key={exercise.id} run={run} success={success} fox={fox} onLine={(line) => code.current?.showLine(line)} />,
            slot,
          )}
          <SheetActions
            run={run}
            paused={!wanted}
            resting={Boolean(success.onNext && run.view === 'tests' && !run.running && run.report && everyTestPassed(run.report))}
          />
          <SheetCode run={run} paused={!wanted} direction={direction} handle={code} lockdown={lockdown} />
        </>
      )}
    />
  );
}
