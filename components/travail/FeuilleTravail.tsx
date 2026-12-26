"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Check, Info } from "lucide-react";
import { insecable } from "@/app/applications/insecable";
import type { ExerciseCheckResult, LabExercise } from "@/lib/exercise-catalog";
import { LevelBar, type Progress } from "@/components/sheet/LevelBar";
import { SheetIde } from "@/components/sheet/SheetIde";
import { SheetArrows, useSheetMove } from "@/components/sheet/SheetMove";
import type { Success } from "@/components/sheet/SheetResult";
import { levelTint } from "@/lib/exercise-sheet";
import "@/app/cours/fiche-large.css";

export type NiveauTravail = {
  id: string;
  enonce: ReactNode;
  fait: boolean;
  ouvert: boolean;
  /** Ligne sous le titre : règle du niveau, mots interdits. */
  precision?: ReactNode;
};

export type ExerciceTravail = {
  id: string;
  titre: string;
  /** À droite du titre : barème, difficulté. */
  detail?: string;
  /** Un seul éditeur pour tous les niveaux : le code reste, la consigne et les tests changent. */
  lab: LabExercise;
  /** Le premier compte ; les suivants sont des bonus. */
  niveaux: NiveauTravail[];
};

type Props = {
  titre: string;
  /** Au-dessus du titre : retour, ou nature de la page. */
  surtitre: ReactNode;
  exercices: ExerciceTravail[];
  /** À droite de la barre : temps restant, enregistrement, fin. */
  outils: ReactNode;
  /** « enregistré » en évaluation, « réussi » ailleurs. */
  motFait: string;
  codeDe: (exerciceId: string) => string | undefined;
  onCode?: (exerciceId: string, code: string) => void;
  /** L'élève passe à un autre exercice. */
  onChange?: () => void;
  /** Vérification d'un niveau ; sans elle, le code s'exécute seulement. */
  verifier?: (niveauId: string, code: string, frappe: unknown) => Promise<ExerciseCheckResult>;
  onReussi?: (niveauId: string) => void;
  verrouille?: boolean;
};

const nomNiveau = (rang: number) => (rang === 0 ? "Niveau 1" : `Niveau ${rang + 1}, bonus`);

/**
 * Évaluation, défi du lundi, entraînement chronométré : la même page qu'une fiche d'exercices. Un bouton par exercice en
 * haut, l'énoncé à gauche, le code à droite jusqu'aux bords de la fenêtre, et le résultat sous l'énoncé quand il existe.
 */
export function FeuilleTravail({ titre, surtitre, exercices, outils, motFait, codeDe, onCode, onChange, verifier, onReussi, verrouille = false }: Props) {
  const suite = exercices.flatMap((exercice, rang) => exercice.niveaux.map((niveau, etage) => ({ exercice, rang, niveau, etage })));
  const premier = () => (verifier ? suite.find(({ niveau, etage }) => etage === 0 && !niveau.fait) : undefined) ?? suite[0];
  const [choisi, setChoisi] = useState(() => premier()?.niveau.id ?? "");
  const [progres, setProgres] = useState<Progress | null>(null);
  const [place, setPlace] = useState<HTMLElement | null>(null);
  const { card, statement, ghost, arrow, move, start } = useSheetMove();

  const position = Math.max(0, suite.findIndex(({ niveau }) => niveau.id === choisi));
  const ici = suite[position];
  const groupes = exercices.map((exercice, rang) => ({
    name: `${rang + 1}. ${exercice.titre}`,
    items: exercice.niveaux.map((niveau, etage) => ({
      id: niveau.id,
      label: exercice.titre,
      number: String(etage + 1),
      title: nomNiveau(etage),
      difficulty: exercice.titre,
      reading: false,
    })),
  }));
  const faits = useMemo(() => new Set(exercices.flatMap(({ niveaux }) => niveaux.filter(({ fait }) => fait).map(({ id }) => id))), [exercices]);
  if (!ici) return null;

  const { exercice, rang, niveau, etage } = ici;
  const aNiveaux = exercice.niveaux.length > 1;
  const suivantExercice = exercices[rang + 1] ?? null;

  const aller = (id: string) => {
    const cible = suite.findIndex((etape) => etape.niveau.id === id);
    if (cible < 0 || cible === position || !suite[cible].niveau.ouvert) return;
    start(cible < position ? -1 : 1);
    onChange?.();
    setProgres(null);
    setChoisi(id);
  };
  const pas = (sens: 1 | -1) => {
    for (let k = position + sens; suite[k]; k += sens) {
      const etape = suite[k];
      if (etape.niveau.ouvert) return { name: `${etape.exercice.titre}${etape.exercice.niveaux.length > 1 ? `, ${nomNiveau(etape.etage).toLowerCase()}` : ""}`, go: () => aller(etape.niveau.id) };
    }
    return null;
  };

  // Un niveau réussi ouvre le suivant ; sans niveau suivant, l'exercice d'après.
  const bonus = exercice.niveaux[etage + 1] ?? null;
  const reussite: Success = {
    title: !aNiveaux ? "Exercice réussi" : etage === 0 ? "Niveau 1 réussi : l'exercice est validé" : `Niveau ${etage + 1} réussi : bonus gagné`,
    note: bonus ? `Le niveau ${etage + 2} est ouvert. Il est facultatif : la consigne et les tests changent, le code reste.` : undefined,
    onNext: bonus ? () => aller(bonus.id) : suivantExercice ? () => aller(suivantExercice.niveaux[0].id) : undefined,
    nextLabel: bonus ? `Niveau ${etage + 2}` : "Exercice suivant",
    nextTitle: bonus ? nomNiveau(etage + 1) : suivantExercice?.titre,
  };

  return (
    <section className="fiche is-page is-travail">
      <div className="fiche-haut">
        <div className="fiche-titre">
          <div className="fiche-surtitre">{surtitre}</div>
          <h1 className={titre.length > 26 ? "is-long" : undefined}>{insecable(titre)}</h1>
        </div>
        {suite.length > 1 ? (
          <LevelBar
            groups={groupes}
            currentId={niveau.id}
            done={faits}
            ready
            isLocked={(id) => !suite.find((etape) => etape.niveau.id === id)?.niveau.ouvert}
            gate={null}
            progress={progres}
            onChoose={aller}
            label="Exercices"
            lockedNote="Un niveau s'ouvre quand le précédent est réussi."
            direct
            doneWord={motFait}
          />
        ) : null}
        <div className="fiche-outils">{outils}</div>
      </div>

      <div
        ref={card}
        className={`fiche-carte${move.count > 0 ? " is-change" : ""}`}
        style={{ ...levelTint(rang, exercices.length), "--sens": move.direction } as CSSProperties}
      >
        <div className="fiche-gauche">
          {/* La clé remet les aides et le défilement à zéro d'un énoncé à l'autre. */}
          <article key={niveau.id} ref={statement} className="fiche-sujet" tabIndex={-1} aria-label={`Exercice ${rang + 1} : ${exercice.titre}`}>
            <div className="fiche-tete">
              <span className={`fiche-tuile${niveau.fait ? " is-fait" : ""}${progres?.id === niveau.id ? " is-nouveau" : ""}`}>
                <span className="sr-only">Exercice </span>
                {niveau.fait && <Check size={13} aria-hidden="true" />}
                {aNiveaux ? `${rang + 1}.${etage + 1}` : rang + 1}
                {niveau.fait && <span className="sr-only">, {motFait}</span>}
              </span>
              <h2>{exercice.titre}</h2>
              {exercice.detail ? <span className="fiche-bareme">{exercice.detail}</span> : null}
              {suite.length > 1 && <SheetArrows previous={pas(-1)} next={pas(1)} arrow={arrow} />}
            </div>
            {aNiveaux && etage === 0 && !niveau.fait ? (
              <p className="fiche-precision"><Info size={15} aria-hidden="true" /> Seul ce niveau compte pour valider l&apos;exercice. Le suivant s&apos;ouvre ensuite : il est facultatif et rapporte un bonus.</p>
            ) : null}
            {niveau.precision ? <p className="fiche-precision is-regle">{niveau.precision}</p> : null}
            <div className="fiche-corps course-prose ds-prose">{niveau.enonce}</div>
          </article>
          <div ref={setPlace} className="fiche-place" />
          <div ref={ghost} className="fiche-ombre" aria-hidden="true" />
        </div>

        <SheetIde
          exerciseId={exercice.lab.id}
          nextId={suivantExercice?.lab.id ?? null}
          load={async (id) => exercices.find(({ lab }) => lab.id === id)?.lab ?? null}
          unavailable={<p>Éditeur indisponible : recharger la page.</p>}
          slot={place}
          direction={move.direction}
          success={reussite}
          fox="/images/fox_2.png"
          onCompleted={() => {
            if (!niveau.fait) setProgres({ id: niveau.id, levelDone: exercice.niveaux.every((autre) => autre.fait || autre.id === niveau.id), opened: [] });
            onReussi?.(niveau.id);
          }}
          checker={verifier && ((code, frappe) => verifier(niveau.id, code, frappe))}
          codeFor={(id) => codeDe(exercices.find(({ lab }) => lab.id === id)?.id ?? "")}
          onCodeChange={onCode && ((id, code) => onCode(exercices.find(({ lab }) => lab.id === id)?.id ?? "", code))}
          lockdown={verrouille}
          resultsKey={niveau.id}
        />
      </div>
    </section>
  );
}
