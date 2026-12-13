"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";

/**
 * Machine à compteurs (parcours IA et informatique, chapitre 4).
 * Deux boîtes de jetons, A et B, et trois instructions élémentaires :
 * ajouter un jeton, retirer un jeton, tester si une boîte est vide.
 * Chaque ligne indique la ligne suivante ; la ligne 0 signifie « s'arrêter ».
 * Exécution pas à pas, avec le tableau d'état (valeurs de A et B après chaque instruction).
 */

type Boite = "A" | "B";

type Instruction =
  | { op: "ajouter"; boite: Boite; suite: number }
  | { op: "retirer"; boite: Boite; suite: number }
  | { op: "tester"; boite: Boite; siVide: number; sinon: number };

type Programme = {
  titre: string;
  entree: string;
  sortie: string;
  lignes: Instruction[];
  bDefaut: number;
  bModifiable: boolean;
};

const PROGRAMMES: Record<"doubler" | "additionner", Programme> = {
  doubler: {
    titre: "Doubler un nombre",
    entree: "n jetons dans A, B vide",
    sortie: "le nombre de jetons de B",
    lignes: [
      { op: "tester", boite: "A", siVide: 0, sinon: 2 },
      { op: "retirer", boite: "A", suite: 3 },
      { op: "ajouter", boite: "B", suite: 4 },
      { op: "ajouter", boite: "B", suite: 1 },
    ],
    bDefaut: 0,
    bModifiable: false,
  },
  additionner: {
    titre: "Additionner deux nombres",
    entree: "a jetons dans A, b jetons dans B",
    sortie: "le nombre de jetons de B",
    lignes: [
      { op: "tester", boite: "A", siVide: 0, sinon: 2 },
      { op: "retirer", boite: "A", suite: 3 },
      { op: "ajouter", boite: "B", suite: 1 },
    ],
    bDefaut: 2,
    bModifiable: true,
  },
};

const MAX_JETONS = 12;

type Ligne = { etape: number; ligne: number | null; action: string; a: number; b: number };

function suiteTexte(suite: number) {
  return suite === 0 ? "s'arrêter" : `aller à la ligne ${suite}`;
}

function texteInstruction(ins: Instruction) {
  if (ins.op === "ajouter") return `Ajouter un jeton dans ${ins.boite}, puis ${suiteTexte(ins.suite)}.`;
  if (ins.op === "retirer") return `Retirer un jeton de ${ins.boite}, puis ${suiteTexte(ins.suite)}.`;
  return `Si ${ins.boite} est vide, ${suiteTexte(ins.siVide)} ; sinon, ${suiteTexte(ins.sinon)}.`;
}

function borne(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(MAX_JETONS, Math.round(n)));
}

interface MachineCompteursProps {
  /** Programme chargé : « doubler » (par défaut) ou « additionner ». */
  programme?: "doubler" | "additionner";
  /** Nombre de jetons de départ dans A (0 à 12, 3 par défaut). */
  a?: number;
  /** Nombre de jetons de départ dans B (programme « additionner » seulement ; 2 par défaut). */
  b?: number;
  /** Tableau d'état replié au départ, pour le remplir d'abord à la main. */
  cacherTableau?: boolean;
}

export default function MachineCompteurs({ programme = "doubler", a = 3, b, cacherTableau = false }: MachineCompteursProps) {
  const prog = PROGRAMMES[programme] ?? PROGRAMMES.doubler;
  const aInitial = borne(a);
  const bInitial = prog.bModifiable ? borne(b ?? prog.bDefaut) : 0;

  const [depA, setDepA] = useState(aInitial);
  const [depB, setDepB] = useState(bInitial);
  const [valA, setValA] = useState(aInitial);
  const [valB, setValB] = useState(bInitial);
  const [ligne, setLigne] = useState(1);
  const [bloquee, setBloquee] = useState(false);
  const [historique, setHistorique] = useState<Ligne[]>([{ etape: 0, ligne: null, action: "Départ", a: aInitial, b: bInitial }]);
  const [auto, setAuto] = useState(false);
  const [tableauVisible, setTableauVisible] = useState(!cacherTableau);
  const zoneTableau = useRef<HTMLDivElement>(null);

  const arretee = ligne === 0 || bloquee;
  const executees = historique.length - 1;

  function reinitialiser(nouveauA = depA, nouveauB = depB) {
    setAuto(false);
    setValA(nouveauA);
    setValB(nouveauB);
    setLigne(1);
    setBloquee(false);
    setHistorique([{ etape: 0, ligne: null, action: "Départ", a: nouveauA, b: nouveauB }]);
  }

  function pas() {
    if (arretee) return;
    const ins = prog.lignes[ligne - 1];
    if (!ins) {
      setLigne(0);
      return;
    }
    let na = valA;
    let nb = valB;
    let suivante: number;
    let action: string;
    const valeur = ins.boite === "A" ? valA : valB;
    if (ins.op === "ajouter") {
      if (ins.boite === "A") na += 1;
      else nb += 1;
      suivante = ins.suite;
      action = `+1 dans ${ins.boite}`;
    } else if (ins.op === "retirer") {
      if (valeur === 0) {
        setBloquee(true);
        setAuto(false);
        return;
      }
      if (ins.boite === "A") na -= 1;
      else nb -= 1;
      suivante = ins.suite;
      action = `−1 dans ${ins.boite}`;
    } else {
      const vide = valeur === 0;
      suivante = vide ? ins.siVide : ins.sinon;
      action = `${ins.boite} vide ? ${vide ? "oui" : "non"}`;
    }
    setValA(na);
    setValB(nb);
    setLigne(suivante);
    setHistorique((h) => [...h, { etape: h.length, ligne, action, a: na, b: nb }]);
    if (suivante === 0) setAuto(false);
  }

  const pasRef = useRef(pas);
  useEffect(() => {
    pasRef.current = pas;
  });

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => pasRef.current(), 650);
    return () => window.clearInterval(id);
  }, [auto]);

  useEffect(() => {
    const boite = zoneTableau.current;
    if (boite) boite.scrollTop = boite.scrollHeight;
  }, [historique.length, tableauVisible]);

  const statut = bloquee
    ? `Machine bloquée à la ligne ${ligne} : impossible de retirer un jeton d'une boîte vide.`
    : ligne === 0
      ? `Arrêt après ${executees} instructions. Sortie : B contient ${valB} jeton${valB > 1 ? "s" : ""}.`
      : executees === 0
        ? "Prête. La machine commence à la ligne 1."
        : `Prochaine instruction : ligne ${ligne}.`;

  const bouton =
    "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--fg)] transition hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40";

  function boiteJetons(nom: Boite, valeur: number) {
    return (
      <div key={nom} className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-sm font-bold text-[var(--fg)]">Boîte {nom}</span>
          <span className="font-mono text-lg font-bold text-[var(--accent)]" aria-label={`${valeur} jetons dans ${nom}`}>
            {valeur}
          </span>
        </div>
        <div className="flex min-h-[3.25rem] flex-wrap content-start gap-1.5" aria-hidden>
          {Array.from({ length: valeur }, (_, i) => (
            <span key={i} className="h-5 w-5 rounded-full border-2 border-[var(--accent)] bg-[var(--accent-soft)]" />
          ))}
        </div>
      </div>
    );
  }

  function reglage(nom: string, valeur: number, onChange: (n: number) => void) {
    return (
      <label key={nom} className="flex items-center gap-2 text-sm text-[var(--muted)]">
        {nom} au départ
        <input
          type="number"
          min={0}
          max={MAX_JETONS}
          value={valeur}
          onChange={(e) => onChange(borne(Number(e.target.value)))}
          className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono text-[var(--fg)]"
        />
      </label>
    );
  }

  return (
    <div className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-4">
        <h3 className="m-0 text-lg font-semibold text-[var(--fg)]">Machine à compteurs : {prog.titre.toLowerCase()}</h3>
        <p className="m-0 mt-1 text-sm text-[var(--muted)]">
          Entrée : {prog.entree}. Sortie : {prog.sortie}.
        </p>
      </div>

      <div className="grid gap-5 p-5 md:grid-cols-2">
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--subtle)]">Programme</div>
          <ol className="m-0 list-none space-y-1.5 p-0">
            {prog.lignes.map((ins, i) => {
              const actif = ligne === i + 1 && !arretee;
              return (
                <li
                  key={i}
                  className={`flex gap-2 rounded-lg border px-3 py-2 text-sm ${
                    actif
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                      : "border-[var(--border)] text-[var(--muted)]"
                  }`}
                >
                  <span className="w-5 shrink-0 font-mono font-bold">{i + 1}</span>
                  <span>{texteInstruction(ins)}</span>
                </li>
              );
            })}
          </ol>
          <div className="mt-4 flex flex-wrap gap-3">
            {reglage("A", depA, (n) => {
              setDepA(n);
              reinitialiser(n, depB);
            })}
            {prog.bModifiable &&
              reglage("B", depB, (n) => {
                setDepB(n);
                reinitialiser(depA, n);
              })}
          </div>
        </div>

        <div>
          <div className="flex gap-3">
            {boiteJetons("A", valA)}
            {boiteJetons("B", valB)}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={bouton} onClick={pas} disabled={arretee || auto}>
              <StepForward size={16} aria-hidden /> Instruction suivante
            </button>
            <button type="button" className={bouton} onClick={() => setAuto((v) => !v)} disabled={arretee}>
              {auto ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />} {auto ? "Pause" : "Exécuter"}
            </button>
            <button type="button" className={bouton} onClick={() => reinitialiser()}>
              <RotateCcw size={16} aria-hidden /> Recommencer
            </button>
          </div>
          <p className="m-0 mt-3 text-sm text-[var(--fg)]" aria-live="polite">
            {statut}
          </p>
          <p className="m-0 mt-1 text-sm text-[var(--muted)]">
            Instructions exécutées : <span className="font-mono font-bold text-[var(--fg)]">{executees}</span>
          </p>
        </div>
      </div>

      <div className="border-t border-[var(--border)] px-5 py-4">
        <button type="button" className={bouton} onClick={() => setTableauVisible((v) => !v)} aria-expanded={tableauVisible}>
          {tableauVisible ? "Masquer le tableau d'état" : "Afficher le tableau d'état"}
        </button>
        {tableauVisible && (
          <div ref={zoneTableau} className="mt-3 max-h-72 overflow-auto rounded-xl border border-[var(--border)]">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 bg-[var(--surface-2)] text-left text-[var(--fg)]">
                <tr>
                  <th className="px-3 py-2 font-semibold">Étape</th>
                  <th className="px-3 py-2 font-semibold">Ligne exécutée</th>
                  <th className="px-3 py-2 font-semibold">Effet</th>
                  <th className="px-3 py-2 font-semibold">A</th>
                  <th className="px-3 py-2 font-semibold">B</th>
                </tr>
              </thead>
              <tbody>
                {historique.map((h) => (
                  <tr
                    key={h.etape}
                    className="border-t border-[var(--border)] text-[var(--muted)]"
                  >
                    <td className="px-3 py-1.5 font-mono">{h.etape}</td>
                    <td className="px-3 py-1.5 font-mono">{h.ligne ?? "–"}</td>
                    <td className="px-3 py-1.5">{h.action}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-[var(--fg)]">{h.a}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-[var(--fg)]">{h.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
