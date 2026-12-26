"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Link from "@/components/Lien";
import { ArrowLeft } from "lucide-react";
import { checkAccusation, resumeEnquete } from "@/app/actions/enquetes";
import { insecable } from "@/app/applications/insecable";
import { AccusationForm, Verdict } from "@/components/enquetes/Accusation";
import { Aids, Registers } from "@/components/enquetes/Dossier";
import RewardsDialog from "@/components/enquetes/RewardsDialog";
import { LevelBar, type Progress } from "@/components/sheet/LevelBar";
import { useSheetMove } from "@/components/sheet/SheetMove";
import { SheetPanel } from "@/components/sheet/SheetPanel";
import { clearCase, clearOutcome, markSolved, readProgress, readSolutions, readSolved, saveProgress, type Mode, type Solution } from "@/lib/enquetes/progress";
import type { EnqueteReward } from "@/lib/enquetes/rewards";
import type { PublicEnquete } from "@/lib/enquetes/types";
import { levelTint } from "@/lib/exercise-sheet";
import styles from "./Enquete.module.css";

/** Atelier vide, le temps de retrouver l'avancement et de charger les blocs ou l'éditeur. */
const loading = () => (
  <div className={styles.travail}>
    <div className={`fiche-code ${styles.atelier} ${styles.blocs}`} />
  </div>
);
const BlocklyMode = dynamic(() => import("@/components/enquetes/BlocklyMode"), { ssr: false, loading });
const CodeMode = dynamic(() => import("@/components/enquetes/CodeMode"), { ssr: false, loading });

const MODES: { id: Mode; label: string; detail: string }[] = [
  { id: "blockly", label: "Blocs", detail: "Assembler des blocs" },
  { id: "python", label: "Python", detail: "Lire des fichiers CSV" },
  { id: "sql", label: "SQL", detail: "Écrire des requêtes" },
];

const stageId = (index: number) => `etape-${index + 1}`;
const notions = (skills: string[]) => skills.map((skill) => skill.charAt(0).toLowerCase() + skill.slice(1)).join(", ");

type Props = { enquete: PublicEnquete; next: { slug: string; title: string } | null };

/** Coupable trouvé avant la dernière étape : le rebondissement, et l'étape qu'il ouvre. */
type Twist = Solution & { twist: string; next: PublicEnquete };

/**
 * Une enquête, sur le modèle des fiches d'exercices : le dossier et l'accusation à gauche, l'atelier à droite. Une
 * enquête en plusieurs étapes les montre en barre ; chaque étape s'ouvre quand le coupable de la précédente est trouvé.
 */
export default function InvestigationView({ enquete: firstStage, next }: Props) {
  const [enquete, setEnquete] = useState(firstStage);
  const [found, setFound] = useState<string[]>([]);
  const [twist, setTwist] = useState<Twist | null>(null);
  const [mode, setMode] = useState<Mode>("blockly");
  const [hintCount, setHintCount] = useState(0);
  const [notes, setNotes] = useState("");
  const [answer, setAnswer] = useState("");
  /** lost : le serveur n'a pas répondu, l'accusation ne compte pas. */
  const [verdict, setVerdict] = useState<"none" | "wrong" | "lost" | "right">("none");
  const [attempts, setAttempts] = useState(0);
  const [solution, setSolution] = useState<Solution | null>(null);
  const [checking, setChecking] = useState(false);
  const [openTable, setOpenTable] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const [rewards, setRewards] = useState<EnqueteReward[]>([]);
  /** Étape qui vient d'être élucidée : la barre l'anime une fois. */
  const [progress, setProgress] = useState<Progress | null>(null);
  const recap = useRef<HTMLDialogElement>(null);
  const [aidSlot, setAidSlot] = useState<HTMLElement | null>(null);
  const { card, statement, ghost, move, start } = useSheetMove();

  // Reprend l'enquête là où l'élève l'avait laissée sur cet appareil, à la bonne étape.
  useEffect(() => {
    let cancelled = false;
    const slug = firstStage.slug;
    setRestored(false);
    setTwist(null);
    setProgress(null);
    try {
      const savedMode = localStorage.getItem("enquetes-mode") as Mode | null;
      if (savedMode && MODES.some((item) => item.id === savedMode)) setMode(savedMode);
      setNotes(localStorage.getItem(`enquete-${slug}-notes`) || "");
    } catch {
      /* stockage indisponible */
    }
    const saved = readProgress(slug);
    const restore = (view: PublicEnquete, solved: string[]) => {
      if (cancelled) return;
      setEnquete(view);
      setFound(solved);
      setHintCount(Math.min(saved.hints, view.hints.length));
      setAttempts(saved.attempts);
      setAnswer(saved.answer);
      setOpenTable(saved.openTable);
      const known = readSolutions()[slug];
      if (known && readSolved().includes(slug)) {
        setSolution(known);
        setVerdict("right");
      } else {
        setSolution(null);
        setVerdict("none");
      }
      setRestored(true);
    };
    if (firstStage.stage && saved.found.length) {
      resumeEnquete(slug, saved.found)
        .then((result) => restore(result?.view ?? firstStage, saved.found.slice(0, result?.solved ?? 0)))
        .catch(() => restore(firstStage, []));
    } else restore(firstStage, []);
    return () => {
      cancelled = true;
    };
  }, [firstStage, resetCount]);

  const countHints = (count: number) => {
    setHintCount(count);
    saveProgress(enquete.slug, { hints: count });
  };

  const showTable = (name: string | null) => {
    setOpenTable(name);
    saveProgress(enquete.slug, { openTable: name });
  };

  const restart = () => {
    if (!window.confirm("Effacer toute l'avancée de cette enquête (code, blocs, carnet, indices) ?")) return;
    clearCase(enquete.slug);
    setResetCount((value) => value + 1);
  };

  const chooseMode = (next: Mode) => {
    setMode(next);
    try {
      localStorage.setItem("enquetes-mode", next);
    } catch {
      /* stockage indisponible */
    }
  };

  const saveNotes = (value: string) => {
    setNotes(value);
    try {
      localStorage.setItem(`enquete-${enquete.slug}-notes`, value);
    } catch {
      /* stockage indisponible */
    }
  };

  const typeAnswer = (value: string) => {
    setAnswer(value);
    saveProgress(enquete.slug, { answer: value });
    if (verdict !== "right") setVerdict("none");
  };

  const accuse = async () => {
    setChecking(true);
    const result = await checkAccusation(enquete.slug, answer, found, { hints: hintCount, attempts }).catch(() => null);
    setChecking(false);
    if (!result) {
      setVerdict("lost");
      return;
    }
    if (result.correct && result.rewards?.length) setRewards(result.rewards);
    if (result.correct && enquete.stage) {
      const { index } = enquete.stage;
      setProgress({ id: stageId(index), levelDone: true, opened: result.next ? [`Étape ${index + 2}`] : [] });
    }
    if (result.correct && result.next) {
      // Un coupable de trouvé, mais l'enquête continue : l'étape suivante est déjà enregistrée.
      const solved = [...found, result.culprit];
      setFound(solved);
      setTwist({ culprit: result.culprit, explanation: result.explanation, twist: result.twist ?? "", next: result.next });
      saveProgress(enquete.slug, { found: solved, hints: 0, attempts: 0, answer: "" });
    } else if (result.correct) {
      const final: Solution = { culprit: result.culprit, explanation: result.explanation };
      setSolution(final);
      setVerdict("right");
      markSolved(enquete.slug, final);
      saveProgress(enquete.slug, { answer: "" });
      void import("canvas-confetti").then(({ default: confetti }) =>
        confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 }, colors: ["#ea580c", "#fdba74", "#fef3c7", "#16a34a"], disableForReducedMotion: true }),
      );
    } else {
      setVerdict("wrong");
      setAttempts(attempts + 1);
      saveProgress(enquete.slug, { attempts: attempts + 1 });
    }
  };

  const openNextStage = () => {
    if (!twist) return;
    start(1);
    // Les registres changent : le résultat de l'étape quittée se ferme, le code et les blocs restent.
    MODES.forEach(({ id }) => clearOutcome(enquete.slug, id));
    setEnquete(twist.next);
    setTwist(null);
    setProgress(null);
    setHintCount(0);
    setAttempts(0);
    setAnswer("");
    setVerdict("none");
  };

  const { stage, solvedStages = [] } = enquete;
  const solved = verdict === "right" && solution !== null;
  const lastDone = twist !== null || solved;
  const stages = Array.from({ length: stage?.total ?? 0 }, (_, index) => {
    const name = `Étape ${index + 1}`;
    const title = index < solvedStages.length ? solvedStages[index].title : index === stage?.index ? stage.title : "À découvrir";
    return { name, items: [{ id: stageId(index), label: title, title, number: String(index + 1), difficulty: name, reading: false }] };
  });
  const isOpen = (index: number) => index <= (stage?.index ?? 0) + (twist ? 1 : 0);
  const chooseStage = (id: string) => {
    const index = stages.findIndex((item) => item.items[0].id === id);
    if (index < (stage?.index ?? 0)) recap.current?.showModal();
    else if (twist && index === (stage?.index ?? 0) + 1) openNextStage();
  };

  return (
    <section className={`fiche is-page ${styles.enquete}`}>
      {rewards.length > 0 ? <RewardsDialog rewards={rewards} onClose={() => setRewards([])} /> : null}
      <div className="fiche-haut">
        <div className="fiche-titre">
          <Link href="/enquetes" className="fiche-retour">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Enquêtes de la forêt</span>
          </Link>
          <h1>{insecable(enquete.title)}</h1>
        </div>
        {stage && (
          <LevelBar
            groups={stages}
            currentId={stageId(stage.index)}
            done={new Set(stages.slice(0, stage.index + (lastDone ? 1 : 0)).map((item) => item.items[0].id))}
            ready={restored}
            isLocked={(id) => !isOpen(stages.findIndex((item) => item.items[0].id === id))}
            gate={null}
            progress={progress}
            onChoose={chooseStage}
            label="Étapes de l'enquête"
            lockedNote="S'ouvre quand le coupable de l'étape précédente est trouvé."
          />
        )}
        <div className="fiche-outils">
          {solvedStages.length > 0 && (
            <SheetPanel label="Déjà établi" title="Ce qui est déjà établi" panel={recap}>
              <div className={styles.recit}>
                {solvedStages.map((done, index) => (
                  <section key={done.title}>
                    <h3>{insecable(`Étape ${index + 1} : ${done.title}`)}</h3>
                    <p>
                      Coupable désigné&nbsp;: <strong>{done.culprit}</strong>. {insecable(done.explanation)}
                    </p>
                    <p>{insecable(done.twist)}</p>
                  </section>
                ))}
              </div>
            </SheetPanel>
          )}
          <div className={styles.modes} role="group" aria-label="Façon de mener l'enquête">
            {MODES.map(({ id, label, detail }) => (
              <button key={id} type="button" aria-pressed={mode === id} title={detail} onClick={() => chooseMode(id)}>{label}</button>
            ))}
          </div>
        </div>
      </div>

      <div
        ref={card}
        className={`fiche-carte${move.count > 0 ? " is-change" : ""}`}
        style={{ ...levelTint(stage?.index ?? 0, stage?.total ?? 1), "--sens": move.direction } as CSSProperties}
      >
        <div className="fiche-gauche">
          <article key={stage?.index ?? 0} ref={statement} className="fiche-sujet" tabIndex={-1} aria-label="Dossier">
            {stage && (
              <div className="fiche-tete">
                <span className={`fiche-tuile${lastDone ? " is-fait" : ""}`}>Étape {stage.index + 1}</span>
                <h2>{insecable(stage.title)}</h2>
              </div>
            )}
            <div className="fiche-corps">
              {enquete.story.map((paragraph) => (
                <p key={paragraph}>{insecable(paragraph)}</p>
              ))}
              <p className={styles.objectif}>{insecable(enquete.objective)}</p>
            </div>
            <Registers tables={enquete.tables} asFiles={mode === "python"} open={openTable} onOpen={showTable} />
            {restored && (
              <Aids key={`${stage?.index ?? 0}-${resetCount}`} hints={enquete.hints} used={hintCount} onUse={countHints} notes={notes} onNotes={saveNotes} slot={aidSlot} />
            )}
            <div className={styles.fin}>
              <p>{insecable(`Notions : ${notions(enquete.skills)}.`)}</p>
              <p>
                L&apos;avancée est gardée sur cet appareil. <button type="button" onClick={restart}>Recommencer l&apos;enquête</button>
              </p>
            </div>
          </article>
          {!lastDone && <div ref={setAidSlot} className={styles.outils} />}

          {twist && stage ? (
            <Verdict slug={enquete.slug} twist title="Pas si vite…" action={{ label: `Passer à l'étape ${stage.index + 2}`, go: openNextStage }}>
              <p>
                Coupable désigné&nbsp;: <strong>{twist.culprit}</strong>. {insecable(twist.explanation)}
              </p>
              <p>{insecable(twist.twist)}</p>
            </Verdict>
          ) : solved ? (
            <Verdict
              slug={enquete.slug}
              title={`Le coupable est ${solution.culprit}`}
              action={next ? { label: "Enquête suivante", title: next.title, href: `/enquetes/${next.slug}` } : { label: "Toutes les enquêtes", href: "/enquetes" }}
            >
              <p>{insecable(solution.explanation)}</p>
            </Verdict>
          ) : (
            <AccusationForm
              answer={answer}
              onAnswer={typeAnswer}
              onAccuse={accuse}
              checking={checking}
              wrong={verdict === "lost"
                ? "Pas de réponse du site. Vérifier la connexion, puis réessayer."
                : verdict !== "wrong"
                  ? null
                  : attempts >= 2 && hintCount < enquete.hints.length
                    ? "Ce n'est pas le bon suspect. Un indice peut aider."
                    : "Ce n'est pas le bon suspect. Relire les témoignages et vérifier chaque condition."}
            />
          )}
          <div ref={ghost} className="fiche-ombre" aria-hidden="true" />
        </div>

        {!restored ? loading() : mode === "blockly" ? (
          <BlocklyMode key={`blocs-${resetCount}`} enquete={enquete} />
        ) : (
          <CodeMode key={`${mode}-${resetCount}`} enquete={enquete} language={mode} />
        )}
      </div>
    </section>
  );
}
