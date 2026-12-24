'use client';

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Image from 'next/image';
import { Check, RotateCw, X } from 'lucide-react';
import type { SheetRun } from '@/components/lab/ExerciseWorkspace';
import { CHECK_UNAVAILABLE, everyTestPassed, type RunReport, type RunTest } from '@/lib/python-check';
import { explainFailedTest, explainPythonError, type ErrorHelp } from '@/lib/python-error-help';
import { calm, unfold } from './motion';

/** Au-delà, la rangée de tests ne tient plus sur deux lignes : seul le premier test raté est détaillé. */
const MAX_TILES = 14;

/** Le serveur n'a pas pu lancer la vérification : le code de l'élève n'est pas en cause. */
function checkUnavailable(report: RunReport) {
  return report.error === CHECK_UNAVAILABLE || Boolean(report.testsSkipped && !report.error && report.tests.every((test) => !test.ok && test.expected === undefined));
}

/** « Erreur de type (ligne 5) : … » en trois morceaux ; « Division par zéro (ligne 5). » n'a pas de texte. */
function splitError(message: string) {
  const match = message.match(/^([^\n]*?) \(ligne (\d+)\)(?: : ([\s\S]*)|\.?)$/);
  return match ? { name: match[1], line: Number(match[2]), text: match[3] ?? '' } : { name: '', line: null, text: message };
}

/** Réponse de « Vérifier », affichée un instant à la place du bouton. */
export function shortAnswer(report: RunReport): { ok: boolean; text: string } | null {
  if (checkUnavailable(report)) return null;
  const total = report.tests.length;
  const passed = report.tests.filter((test) => test.ok).length;
  if (everyTestPassed(report)) return { ok: true, text: report.saveWarning || report.validationNote ? `${passed} sur ${total}` : 'Validé' };
  return { ok: false, text: total ? `${passed} sur ${total}` : 'Erreur' };
}

/** Explication de chaque test raté, et celui qui est détaillé d'abord : le premier qui apprend quelque chose. */
function readFailures(tests: RunTest[], code: string | null) {
  const helps = tests.map((test) => (test.ok || code === null ? null : explainFailedTest(test, code)));
  const failed = tests.map((_, index) => index).filter((index) => !tests[index].ok);
  return { helps, first: failed.find((index) => helps[index] || tests[index].expected !== undefined) ?? failed[0] };
}

/** Ligne de l'erreur Python du résultat affiché ; `null` sans erreur ou sans numéro de ligne. */
export function faultyLine(run: SheetRun): number | null {
  if (run.running || run.exercise.type === 'sql') return null;
  const report = run.view === 'tests' ? run.report : run.runReport;
  if (!report) return null;
  if (report.error || run.view !== 'tests') return report.error ? splitError(report.error).line : null;
  const { first } = readFailures(report.tests, run.code);
  return splitError(report.tests[first]?.detail ?? '').line;
}

const plural = (count: number) => (count > 1 ? 's' : '');

function countSentence(report: RunReport) {
  const passed = report.tests.filter((test) => test.ok).length;
  return `${passed} test${plural(passed)} réussi${plural(passed)} sur ${report.tests.length}`;
}

function testLabel(test: RunTest) {
  if (!test.ok) return test.label;
  return test.label.replace(/n['’]est pas définie/gi, 'est définie').replace(/n['’]est pas défini/gi, 'est défini');
}

function Help({ help }: { help: ErrorHelp | null }) {
  if (!help) return null;
  return <p className="fiche-explication"><b>{help.title}</b> {help.text}{help.hint ? ` ${help.hint}` : ''}</p>;
}

type LineProps = { onLine: (line: number) => void };

function LineLink({ line, onLine }: LineProps & { line: number }) {
  return <button type="button" onClick={() => onLine(line)}>ligne {line}</button>;
}

function Fault({ report, code, onLine }: LineProps & { report: RunReport; code: string | null }) {
  const error = splitError(report.error ?? '');
  return (
    <>
      <p className="fiche-bilan is-non">
        {error.name || 'Erreur'}
        {error.line ? <>, <LineLink line={error.line} onLine={onLine} /></> : null}
      </p>
      {!error.text ? null : error.name || code === null ? <pre>{error.text}</pre> : <p>{error.text}</p>}
      {code === null ? null : <Help help={explainPythonError(report.error ?? '', report.errorDetail, code)} />}
      {report.errorDetail ? (
        <details>
          <summary>Détail technique</summary>
          <pre>{report.errorDetail}</pre>
        </details>
      ) : null}
    </>
  );
}

function Values({ test }: { test: RunTest }) {
  const usable = (value: string | undefined) => value !== undefined && value.length > 0 && value.length <= 180;
  if (!usable(test.expected) || !usable(test.actual) || (test.actual === test.expected && !test.printCompare)) return null;
  const expected = !test.printCompare ? 'Attendu' : test.op === 'in' || test.op === 'not in' ? 'Texte attendu' : 'Affichage attendu';
  return (
    <dl>
      <dt>{expected}</dt>
      <dd>{test.expected}</dd>
      <dt>{test.printCompare ? 'Affichage obtenu' : 'Obtenu'}</dt>
      <dd>{test.actual}</dd>
    </dl>
  );
}

function TestDetail({ test, help, onLine }: LineProps & { test: RunTest; help: ErrorHelp | null }) {
  const detail = test.detail && test.detail.trim() !== test.label.trim() ? test.detail : null;
  const error = splitError(detail ?? '');
  return (
    <>
      <p>{testLabel(test)}</p>
      {detail && (
        <p className="fiche-discret">
          {error.line ? <>{error.name}, <LineLink line={error.line} onLine={onLine} />{error.text ? ` : ${error.text}` : '.'}</> : detail}
        </p>
      )}
      <Values test={test} />
      <Help help={help} />
      {test.ok ? <p className="fiche-discret">Ce test passe.</p> : detail || help || test.expected !== undefined ? null : <p className="fiche-discret">Ce test ne passe pas.</p>}
    </>
  );
}

/** Tests ratés : une case par test, et le détail de celle qui est choisie. */
function FailedTests({ report, code, onLine }: LineProps & { report: RunReport; code: string | null }) {
  const { tests } = report;
  const { helps, first } = useMemo(() => readFailures(tests, code), [tests, code]);
  const [chosen, setChosen] = useState(first);
  const [asked, setAsked] = useState(false);

  if (tests.length > 1 && tests.length <= MAX_TILES) {
    return (
      <>
        <p className="fiche-bilan is-non">{countSentence(report)}</p>
        <div className="fiche-tests" role="group" aria-label="Résultat de chaque test" style={{ '--pas-t': `${Math.min(50, Math.round(420 / tests.length))}ms` } as CSSProperties}>
          {tests.map((test, index) => (
            <button
              key={index}
              type="button"
              className={test.ok ? 'is-oui' : 'is-non'}
              style={{ '--i': index } as CSSProperties}
              aria-pressed={index === chosen}
              title={testLabel(test)}
              aria-label={`Test ${index + 1}, ${test.ok ? 'réussi' : 'raté'} : ${testLabel(test)}`}
              onClick={() => { setChosen(index); setAsked(true); }}
            >
              {test.ok ? <Check size={12} aria-hidden="true" /> : <X size={12} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <div key={chosen} className={`fiche-detail${asked ? ' is-choisi' : ''}`}>
          <TestDetail test={tests[chosen]} help={helps[chosen]} onLine={onLine} />
        </div>
      </>
    );
  }

  const others = tests.map((_, index) => index).filter((index) => index !== chosen).sort((a, b) => Number(tests[a].ok) - Number(tests[b].ok));
  return (
    <>
      <p className="fiche-bilan is-non">{countSentence(report)}</p>
      <div className="fiche-detail"><TestDetail test={tests[chosen]} help={helps[chosen]} onLine={onLine} /></div>
      {others.length > 0 && (
        <details>
          <summary>{others.length > 1 ? `Les ${others.length} autres tests` : "L'autre test"}</summary>
          <ul>
            {others.map((index) => (
              <li key={index} className={tests[index].ok ? 'is-oui' : 'is-non'}>
                {tests[index].ok ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                <div>{testLabel(tests[index])}<Values test={tests[index]} /></div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function SqlTable({ table }: { table: NonNullable<SheetRun['sqlResults']> }) {
  return (
    <div className="fiche-table">
      <table>
        <thead>
          <tr>{table.columns.map((column, index) => <th key={index}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {table.values.map((row, index) => (
            <tr key={index}>{row.map((cell, k) => <td key={k}>{cell === null ? 'NULL' : String(cell)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InputForm({ run }: { run: SheetRun }) {
  const question = run.pendingInput?.prompt.trim() || 'Saisie';
  return (
    <form className="fiche-saisie" onSubmit={(event) => { event.preventDefault(); run.submitInput(); }}>
      <label>
        <span>{question}</span>
        <input
          autoFocus
          value={run.inputValue}
          onChange={(event) => run.setInputValue(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); run.stopInput(); } }}
          placeholder="réponse, puis Entrée"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label={`${question} : réponse au programme`}
        />
      </label>
      <button type="button" onClick={run.stopInput}>Arrêter</button>
    </form>
  );
}

/** Texte affiché par les tests ou par le programme pendant la vérification. */
function printsOf(report: RunReport) {
  const prints = report.prints.trimEnd();
  const testPrints = report.testPrints.trimEnd();
  return [prints, testPrints !== prints ? testPrints : ''].filter(Boolean).join('\n\n');
}

export type Success = {
  /** « Exercice validé » ou « Niveau « Facile » terminé ». */
  title: string;
  note?: string;
  onNext?: () => void;
  nextTitle?: string;
  /** Texte du bouton ; « Exercice suivant » par défaut. */
  nextLabel?: string;
};

type Kept = {
  view: SheetRun['view'];
  report: RunReport;
  code: string;
  /** Rang du résultat : chacun rejoue son apparition. */
  rank: number;
  /** Suite d'un programme qui attendait une réponse : le texte déjà affiché reste en place. */
  follows: boolean;
};

type SheetResultProps = {
  run: SheetRun;
  /** Phrase et suite proposée quand tous les tests passent. */
  success: Success;
  fox: string;
  /** Montre une ligne du code. */
  onLine: (line: number) => void;
};

/**
 * Résultat d'une exécution ou d'une vérification. Il n'existe que s'il y a quelque chose à montrer, et le résultat
 * précédent reste visible, atténué, pendant qu'un nouveau se calcule.
 */
export function SheetResult({ run, success, fox, onLine }: SheetResultProps) {
  const box = useRef<HTMLElement>(null);
  const height = useRef(0);
  const python = run.exercise.type !== 'sql';
  // Les explications portent sur le code qui a donné ce résultat, pas sur ce que l'élève tape ensuite.
  const source = run.view === 'tests' ? run.report : run.runReport;
  const [kept, setKept] = useState<Kept | null>(null);
  if (!run.running && (source !== (kept?.report ?? null) || (source && kept?.view !== run.view))) {
    setKept((before) => (source ? {
      view: run.view,
      report: source,
      code: run.code,
      rank: (before?.rank ?? 0) + 1,
      follows: run.view === 'console' && before?.view === 'console' && before.report.needsInput === true,
    } : null));
  }
  const report = kept?.report ?? null;

  // Le bloc grandit ou rétrécit jusqu'à sa nouvelle hauteur ; sur téléphone, la page va jusqu'à lui.
  useLayoutEffect(() => {
    const element = box.current;
    if (element && report) {
      if (window.innerWidth >= 768) unfold(element, height.current);
      else element.scrollIntoView({ block: element.offsetHeight > window.innerHeight * 0.6 ? 'start' : 'end', behavior: calm() ? 'auto' : 'smooth' });
      element.scrollTop = 0;
    }
    height.current = element?.offsetHeight ?? 0;
  }, [report]);

  if (!kept || !report) {
    return (
      <>
        <p className="sr-only" role="status">{run.running ? `${run.statusLine ?? ''}…` : ''}</p>
        {run.running && (
          <section className="fiche-resultat is-attente" aria-hidden="true">
            <p className="fiche-discret">{run.running === 'test' ? 'Vérification…' : run.statusLine?.startsWith('Chargement') ? `${run.statusLine}…` : 'Exécution…'}</p>
          </section>
        )}
      </>
    );
  }

  const checked = kept.view === 'tests';
  const unavailable = checked && checkUnavailable(report);
  const passed = checked && !unavailable && everyTestPassed(report);
  const failed = !passed && !unavailable && Boolean(report.error || (checked && report.tests.some((test) => !test.ok)));
  const code = python ? kept.code : null;
  const prints = checked ? printsOf(report) : [report.prints.trimEnd(), report.stderr.trimEnd()].filter(Boolean).join('\n\n');

  let status = '';
  let content: ReactNode;
  if (unavailable) {
    status = "La vérification n'a pas pu se lancer.";
    content = (
      <>
        <p className="fiche-bilan">La vérification n'a pas pu se lancer.</p>
        <p>Le code n'est pas en cause : réessayer dans un instant.</p>
        <button type="button" className="fiche-bouton" onClick={run.test}><RotateCw size={14} aria-hidden="true" />Réessayer</button>
      </>
    );
  } else if (passed) {
    // Compte enseignant, ou validation qui n'a pas pu être enregistrée : les tests passent, rien n'est validé.
    const note = report.validationNote ? `Aperçu enseignant : ${report.validationNote.charAt(0).toLowerCase()}${report.validationNote.slice(1)}` : report.saveWarning;
    const title = note ? 'Tous les tests passent' : success.title;
    status = title;
    content = (
      <>
        <p className="fiche-bilan is-oui">
          <svg className="fiche-coche" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" pathLength="1" /><path d="m7.5 12.4 3 3 6-6.4" pathLength="1" /></svg>
          {title}
        </p>
        {(note ?? success.note) && <p className="fiche-suite">{note ?? success.note}</p>}
        {success.onNext && <button type="button" className="fiche-bouton is-fort" onClick={success.onNext} title={success.nextTitle}>{success.nextLabel ?? 'Exercice suivant'}</button>}
        <Image className="fiche-renard" src={fox} alt="" width={276} height={276} />
      </>
    );
  } else if (checked) {
    status = report.tests.length ? countSentence(report) : 'Le programme ne va pas au bout.';
    content = report.tests.length ? <FailedTests report={report} code={code} onLine={onLine} /> : <Fault report={report} code={code} onLine={onLine} />;
  } else {
    const stopped = report.needsInput === true && !run.pendingInput;
    const quiet = !prints && !report.error && !run.pendingInput && !run.sqlResults && !stopped;
    status = report.error ? splitError(report.error).name || 'Erreur' : run.pendingInput ? '' : stopped ? 'Programme arrêté.' : 'Programme terminé.';
    content = (
      <>
        {prints && <pre>{prints}</pre>}
        {report.error && <Fault report={report} code={code} onLine={onLine} />}
        {run.pendingInput && <InputForm run={run} />}
        {stopped && <p className="fiche-discret">Programme arrêté.</p>}
        {quiet && <p className="fiche-discret">{python ? 'Le programme se termine sans rien afficher.' : 'La requête ne renvoie aucune ligne.'}</p>}
      </>
    );
  }

  return (
    <>
      <p className="sr-only" role="status">{run.running ? `${run.statusLine ?? ''}…` : status}</p>
      <section
        ref={box}
        className={`fiche-resultat${passed ? ' is-oui' : failed ? ' is-non' : ''}${run.running ? ' is-attente' : ''}`}
        aria-label={checked ? 'Vérification' : python ? 'Affichage du programme' : 'Résultat de la requête'}
        aria-busy={run.running !== null}
      >
        <div key={kept.rank} className={`fiche-resultat-corps${kept.follows ? ' is-suite' : ''}`}>
          {content}
          {checked && report.tests.length > 0 && report.error && !passed && <p className="fiche-discret">{report.error}</p>}
          {run.sqlResults && !report.error && <SqlTable table={run.sqlResults} />}
          {checked && prints && !unavailable && (!passed || report.validationNote) && (
            <details>
              <summary>Affichage du programme</summary>
              <pre>{prints}</pre>
            </details>
          )}
        </div>
      </section>
    </>
  );
}
