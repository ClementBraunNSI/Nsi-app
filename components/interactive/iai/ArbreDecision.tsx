'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { RotateCcw, Scissors, Undo2 } from 'lucide-react';
import { JEUX_ARBRE, type Caracteristique, type Exemple, type JeuArbre } from './arbreDonnees';
import TableauCroise from './TableauCroise';

/**
 * Atelier « arbre de décision » (parcours IA et informatique, chapitre 7).
 * L'élève construit un classifieur à partir d'exemples étiquetés : à chaque feuille, le widget liste les tests
 * possibles avec le nombre d'erreurs qu'ils feraient sur les exemples d'entraînement ; on retient celui qui en fait
 * le moins. Une feuille prédit la classe majoritaire de ses exemples. On teste ensuite l'arbre sur des exemples mis
 * de côté, avec le tableau croisé des erreurs. Les tests choisis et les seuils sont les paramètres de l'arbre.
 *
 * Props texte seulement : jeu="messages" (par défaut), "messages-biais" ou "animaux".
 */

type Test = { carac: string; seuil?: number };
type Noeud = { type: 'feuille' } | { type: 'test'; test: Test; oui: Noeud; non: Noeud };

const PROFONDEUR_MAX = 3;
const FEUILLE: Noeud = { type: 'feuille' };

function passe(test: Test, ex: Exemple) {
  const v = ex.valeurs[test.carac];
  return test.seuil === undefined ? v === true : Number(v) >= test.seuil;
}

function texteTest(test: Test, caracs: Caracteristique[]) {
  const c = caracs.find((k) => k.id === test.carac);
  const nom = c?.nom ?? test.carac;
  if (test.seuil === undefined) return `${nom} ?`;
  return `${nom} ≥ ${String(test.seuil).replace('.', ',')}${c?.unite ? ` ${c.unite}` : ''} ?`;
}

function majoritaire(exemples: Exemple[], classes: [string, string]) {
  const n0 = exemples.filter((e) => e.classe === classes[0]).length;
  return n0 >= exemples.length - n0 ? classes[0] : classes[1];
}

function erreursFeuille(exemples: Exemple[], classes: [string, string]) {
  const c = majoritaire(exemples, classes);
  return exemples.filter((e) => e.classe !== c).length;
}

/** Tous les tests utiles : chaque caractéristique booléenne, et chaque seuil entre deux valeurs voisines observées. */
function testsPossibles(exemples: Exemple[], caracs: Caracteristique[]): Test[] {
  const tests: Test[] = [];
  for (const c of caracs) {
    if (c.type === 'booleen') {
      tests.push({ carac: c.id });
      continue;
    }
    const valeurs = [...new Set(exemples.map((e) => Number(e.valeurs[c.id])))].sort((a, b) => a - b);
    for (let i = 1; i < valeurs.length; i += 1) {
      const milieu = (valeurs[i - 1] + valeurs[i]) / 2;
      tests.push({ carac: c.id, seuil: Number.isInteger(valeurs[i]) && valeurs[i] - valeurs[i - 1] === 1 ? valeurs[i] : milieu });
    }
  }
  return tests;
}

function predire(noeud: Noeud, ex: Exemple, exemples: Exemple[], classes: [string, string]): string {
  if (noeud.type === 'feuille') return majoritaire(exemples, classes);
  const ok = passe(noeud.test, ex);
  const branche = exemples.filter((e) => passe(noeud.test, e) === ok);
  return predire(ok ? noeud.oui : noeud.non, ex, branche, classes);
}

function remplacer(noeud: Noeud, chemin: string, nouveau: Noeud): Noeud {
  if (chemin === '') return nouveau;
  if (noeud.type === 'feuille') return noeud;
  const [tete, reste] = [chemin[0], chemin.slice(1)];
  return tete === 'o'
    ? { ...noeud, oui: remplacer(noeud.oui, reste, nouveau) }
    : { ...noeud, non: remplacer(noeud.non, reste, nouveau) };
}

function compter(exemples: Exemple[], predictions: string[], classes: [string, string]): [number, number, number, number] {
  const t: [number, number, number, number] = [0, 0, 0, 0];
  exemples.forEach((e, i) => {
    const reel1 = e.classe === classes[0];
    const pred1 = predictions[i] === classes[0];
    t[reel1 ? (pred1 ? 0 : 1) : pred1 ? 2 : 3] += 1;
  });
  return t;
}

function valeurTexte(v: number | boolean, c: Caracteristique) {
  if (typeof v === 'boolean') return v ? 'oui' : 'non';
  return `${v}${c.unite ? ` ${c.unite}` : ''}`;
}

export default function ArbreDecision({ jeu = 'messages' }: { jeu?: string }) {
  const donnees: JeuArbre = JEUX_ARBRE[jeu] ?? JEUX_ARBRE.messages;
  const { caracteristiques: caracs, classes, entrainement } = donnees;

  const [arbre, setArbre] = useState<Noeud>(FEUILLE);
  const [historique, setHistorique] = useState<Noeud[]>([]);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [testIndex, setTestIndex] = useState<number | null>(null);

  const predEntrainement = useMemo(
    () => entrainement.map((e) => predire(arbre, e, entrainement, classes)),
    [arbre, entrainement, classes],
  );
  const erreursEntrainement = predEntrainement.filter((p, i) => p !== entrainement[i].classe).length;
  const jeuTest = testIndex === null ? null : donnees.tests[testIndex];
  const predTest = jeuTest ? jeuTest.exemples.map((e) => predire(arbre, e, entrainement, classes)) : [];

  function decouper(chemin: string, test: Test) {
    setHistorique((h) => [...h, arbre]);
    setArbre((a) => remplacer(a, chemin, { type: 'test', test, oui: FEUILLE, non: FEUILLE }));
    setOuvert(null);
  }

  function annuler() {
    if (!historique.length) return;
    setArbre(historique[historique.length - 1]);
    setHistorique(historique.slice(0, -1));
    setOuvert(null);
  }

  function recommencer() {
    setArbre(FEUILLE);
    setHistorique([]);
    setOuvert(null);
    setTestIndex(null);
  }

  const pastille = (classe: string) => ({
    background: classe === classes[0] ? 'color-mix(in srgb, #dc2626 14%, transparent)' : 'color-mix(in srgb, #2563eb 14%, transparent)',
  });

  function rendreNoeud(noeud: Noeud, exemples: Exemple[], chemin: string, branche?: string): ReactNode {
    const profondeur = chemin.length;
    if (noeud.type === 'test') {
      const oui = exemples.filter((e) => passe(noeud.test, e));
      const non = exemples.filter((e) => !passe(noeud.test, e));
      return (
        <li key={chemin} className="my-1">
          {branche && <span className="mr-2 text-xs font-semibold text-[var(--muted)]">{branche}</span>}
          <span className="inline-block rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-sm font-semibold">
            {texteTest(noeud.test, caracs)}
          </span>
          <ul className="ml-3 border-l border-dashed border-[var(--border)] pl-4">
            {rendreNoeud(noeud.oui, oui, `${chemin}o`, 'oui →')}
            {rendreNoeud(noeud.non, non, `${chemin}n`, 'non →')}
          </ul>
        </li>
      );
    }
    const classe = majoritaire(exemples, classes);
    const n0 = exemples.filter((e) => e.classe === classes[0]).length;
    const n1 = exemples.length - n0;
    const err = erreursFeuille(exemples, classes);
    const candidats =
      ouvert === chemin
        ? testsPossibles(exemples, caracs)
            .map((t) => {
              const o = exemples.filter((e) => passe(t, e));
              const n = exemples.filter((e) => !passe(t, e));
              return { t, erreurs: erreursFeuille(o, classes) + erreursFeuille(n, classes), vide: !o.length || !n.length };
            })
            .filter((c) => !c.vide)
            .sort((a, b) => a.erreurs - b.erreurs)
        : [];
    const meilleur = candidats.length ? candidats[0].erreurs : 0;
    return (
      <li key={chemin} className="my-1">
        {branche && <span className="mr-2 text-xs font-semibold text-[var(--muted)]">{branche}</span>}
        <span className="inline-flex flex-wrap items-center gap-2 rounded-lg px-2 py-1 text-sm" style={pastille(classe)}>
          <strong>« {classe} »</strong>
          <span className="text-xs text-[var(--muted)]">
            {exemples.length} ex. : {n0} {classes[0]}, {n1} {classes[1]} · {err} erreur{err > 1 ? 's' : ''}
          </span>
          {err > 0 && profondeur < PROFONDEUR_MAX && (
            <button
              type="button"
              onClick={() => setOuvert(ouvert === chemin ? null : chemin)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs font-semibold"
            >
              <Scissors size={12} /> {ouvert === chemin ? 'Fermer' : 'Découper'}
            </button>
          )}
        </span>
        {ouvert === chemin && (
          <div className="my-2 max-w-xl rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2">
            <p className="m-0 mb-2 text-xs text-[var(--muted)]">
              Erreurs sur les {exemples.length} exemples de cette feuille si l&apos;on ajoute le test (chaque côté prédit sa classe
              majoritaire). Retenir celui qui en fait le moins.
            </p>
            <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
              {candidats.map((c) => (
                <button
                  key={`${c.t.carac}-${c.t.seuil ?? ''}`}
                  type="button"
                  onClick={() => decouper(chemin, c.t)}
                  className="flex items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-left text-sm"
                >
                  <span>{texteTest(c.t, caracs)}</span>
                  <span className={c.erreurs === meilleur ? 'font-bold text-[var(--accent)]' : 'text-[var(--muted)]'}>
                    {c.erreurs} erreur{c.erreurs > 1 ? 's' : ''}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </li>
    );
  }

  return (
    <div className="not-prose my-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--fg)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-sm font-semibold">{donnees.titre}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={annuler}
            disabled={!historique.length}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-semibold disabled:opacity-40"
          >
            <Undo2 size={14} /> Annuler
          </button>
          <button
            type="button"
            onClick={recommencer}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-semibold"
          >
            <RotateCcw size={14} /> Recommencer
          </button>
        </div>
      </div>

      <details className="mb-3">
        <summary className="cursor-pointer text-sm font-semibold">
          Les {entrainement.length} exemples d&apos;entraînement
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="border border-[var(--border)] px-2 py-1 text-left">Exemple</th>
                {caracs.map((c) => (
                  <th key={c.id} className="border border-[var(--border)] px-2 py-1">{c.nom}</th>
                ))}
                <th className="border border-[var(--border)] px-2 py-1">Étiquette</th>
                <th className="border border-[var(--border)] px-2 py-1">Arbre</th>
              </tr>
            </thead>
            <tbody>
              {entrainement.map((e, i) => (
                <tr key={e.nom}>
                  <td className="border border-[var(--border)] px-2 py-1">{e.nom}</td>
                  {caracs.map((c) => (
                    <td key={c.id} className="border border-[var(--border)] px-2 py-1 text-center">{valeurTexte(e.valeurs[c.id], c)}</td>
                  ))}
                  <td className="border border-[var(--border)] px-2 py-1 text-center" style={pastille(e.classe)}>{e.classe}</td>
                  <td className="border border-[var(--border)] px-2 py-1 text-center">
                    {predEntrainement[i] === e.classe ? '✓' : <span className="font-bold text-red-600">✗ {predEntrainement[i]}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <ul className="m-0 list-none p-0">{rendreNoeud(arbre, entrainement, '')}</ul>

      <p className="mb-0 mt-3 text-sm text-[var(--muted)]">
        Sur les exemples d&apos;entraînement : <strong className="text-[var(--fg)]">{erreursEntrainement} erreur{erreursEntrainement > 1 ? 's' : ''}</strong>{' '}
        sur {entrainement.length}.
      </p>

      <div className="mt-4 border-t border-[var(--border)] pt-3">
        <p className="m-0 mb-2 text-sm font-semibold">Tester l&apos;arbre sur des exemples nouveaux</p>
        <div className="flex flex-wrap gap-2">
          {donnees.tests.map((t, i) => (
            <button
              key={t.nom}
              type="button"
              onClick={() => setTestIndex(testIndex === i ? null : i)}
              aria-pressed={testIndex === i}
              className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-semibold"
              style={testIndex === i ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : undefined}
            >
              {t.nom}
            </button>
          ))}
        </div>
        {jeuTest && (
          <>
            {jeuTest.description && <p className="mb-2 mt-2 text-xs text-[var(--muted)]">{jeuTest.description}</p>}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="border border-[var(--border)] px-2 py-1 text-left">Exemple</th>
                    {caracs.map((c) => (
                      <th key={c.id} className="border border-[var(--border)] px-2 py-1">{c.nom}</th>
                    ))}
                    <th className="border border-[var(--border)] px-2 py-1">Prédiction</th>
                    <th className="border border-[var(--border)] px-2 py-1">Étiquette</th>
                  </tr>
                </thead>
                <tbody>
                  {jeuTest.exemples.map((e, i) => (
                    <tr key={e.nom}>
                      <td className="border border-[var(--border)] px-2 py-1">{e.nom}</td>
                      {caracs.map((c) => (
                        <td key={c.id} className="border border-[var(--border)] px-2 py-1 text-center">{valeurTexte(e.valeurs[c.id], c)}</td>
                      ))}
                      <td className="border border-[var(--border)] px-2 py-1 text-center" style={pastille(predTest[i])}>{predTest[i]}</td>
                      <td className="border border-[var(--border)] px-2 py-1 text-center">
                        {e.classe} {predTest[i] === e.classe ? '✓' : <span className="font-bold text-red-600">✗</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TableauCroise
              classes={classes}
              effectifs={compter(jeuTest.exemples, predTest, classes)}
              titre={`Tableau croisé des erreurs : ${jeuTest.nom.toLowerCase()}`}
            />
          </>
        )}
      </div>
    </div>
  );
}
