"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Flame, Play, Sparkles, Users } from "lucide-react";
import Link from "@/components/Lien";
import type { MyChallenge } from "@/lib/challenges";
import { ExerciseStatement } from "@/components/lab/ExerciseStatement";
import { ChallengeStart, ProctoredRunner } from "./ProctoredChallenge";
import { useDefi } from "./useDefi";

const dayFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
const shortFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

export default function ChallengeView({ challenges, streak, enonces }: { challenges: MyChallenge[]; streak: number; enonces: Record<string, ReactNode> }) {
  const current = challenges[0]?.open ? challenges[0] : null;
  const past = current ? challenges.slice(1) : challenges;

  return (
    <div className="challenge-page">
      <div className="challenge-stats">
        <span className="challenge-stat">
          <Flame size={18} aria-hidden />
          <b>{streak}</b> semaine{streak > 1 ? "s" : ""} de suite
        </span>
        {current ? (
          <span className="challenge-stat">
            <Users size={18} aria-hidden />
            <b>{current.classPassed}</b> élève{current.classPassed > 1 ? "s" : ""} de la classe sur {current.classSize} l&apos;{current.classPassed > 1 ? "ont" : "a"} réussi
          </span>
        ) : null}
      </div>

      {current ? (
        <CurrentChallenge key={current.id} challenge={current} enonces={enonces} />
      ) : (
        <p className="challenge-none">Pas de défi ouvert cette semaine. Le prochain arrive lundi.</p>
      )}

      {past.length > 0 ? (
        <section className="space-y-3">
          <h2>Défis précédents</h2>
          <ul className="challenge-history">
            {past.map((challenge) => (
              <PastChallenge key={challenge.id} challenge={challenge} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function CurrentChallenge({ challenge, enonces }: { challenge: MyChallenge; enonces: Record<string, ReactNode> }) {
  const router = useRouter();
  const defi = useDefi(challenge, enonces);
  const { answers, startedAt, count, passedCount, allPassed, hasBonus, bonusPassed, isPassed } = defi;
  const [finished, setFinished] = useState(Boolean(challenge.mine?.finishedAt));
  // Défi surveillé déjà réussi au chargement : la page surveillée ne se rouvre pas.
  const [leftRunner, setLeftRunner] = useState(Boolean(challenge.mine?.passed));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const expired = finished || defi.expired;
  const watched = Boolean(challenge.proctored) && !expired && !(allPassed && leftRunner);

  // L'écran surveillé couvre toute la fenêtre : posé sur la page entière, il garde ses couleurs, sans celles du paysage.
  if (watched && startedAt) {
    if (!mounted) return null;
    return createPortal(
      <ProctoredRunner
        challenge={challenge}
        deadline={defi.deadline}
        remaining={defi.remaining}
        sheet={defi.sheet}
        savedCodes={defi.savedCodes}
        allPassed={allPassed}
        checker={defi.checker}
        onPassed={defi.onPassed}
        onLeave={(reason) => {
          if (reason === "arret") setFinished(true);
          setLeftRunner(true);
          router.refresh();
        }}
      />,
      document.body,
    );
  }

  return (
    <section className="challenge-current">
      <header className="challenge-current-head">
        <div className="min-w-0">
          <p className="challenge-eyebrow">Défi de la semaine</p>
          <h2>{challenge.title}</h2>
          <p className="challenge-meta">
            {count} exercice{count > 1 ? "s" : ""}
            {hasBonus ? " avec niveau bonus" : ""}
            {challenge.timeLimitMinutes
              ? ` · ${challenge.timeLimitMinutes} minutes à partir du début`
              : ` · ouvert jusqu'au ${dayFormat.format(new Date(challenge.closesAt))}`}
            {challenge.proctored ? " · surveillé comme une évaluation" : ""}
          </p>
        </div>
        {allPassed ? (
          <span className="challenge-done"><Check size={16} aria-hidden /> Réussi</span>
        ) : passedCount > 0 && !expired ? (
          <span className="challenge-meta">{passedCount} sur {count} réussi{passedCount > 1 ? "s" : ""}</span>
        ) : null}
        {bonusPassed > 0 ? (
          <span className="challenge-bonus-chip"><Sparkles size={15} aria-hidden /> {bonusPassed} niveau{bonusPassed > 1 ? "x" : ""} bonus</span>
        ) : null}
        {!watched && !expired ? (
          <Link href="/defi?ouvert=1" className="challenge-open">
            <Play size={16} aria-hidden /> {allPassed ? "Revoir le défi" : startedAt || challenge.mine?.attempts ? "Reprendre le défi" : "Commencer le défi"}
          </Link>
        ) : null}
      </header>

      {watched ? (
        <ChallengeStart challenge={challenge} onStarted={defi.setStartedAt} />
      ) : expired ? (
        <div className="challenge-expired">
          <p>
            <b>{finished ? "Défi arrêté." : "Temps écoulé."}</b> {passedCount} exercice{passedCount > 1 ? "s" : ""} réussi{passedCount > 1 ? "s" : ""} sur {count}
            {bonusPassed > 0 ? `, et ${bonusPassed} niveau${bonusPassed > 1 ? "x" : ""} bonus` : ""}.
            La correction apparaîtra le {dayFormat.format(new Date(challenge.closesAt))}.
          </p>
          {challenge.exercises.map((exercise) => (
            <div key={exercise.id} className="challenge-past-body">
              <ExerciseStatement label={exercise.label} title={exercise.parent ? `${exercise.label} (niveau ${exercise.level ?? 2}, bonus)` : exercise.label} content={exercise.statement} />
              <h3>{isPassed(exercise.id) ? "Code réussi" : "Dernier code vérifié"}</h3>
              <pre>{answers[exercise.id]?.code || "Aucun code vérifié."}</pre>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function PastChallenge({ challenge }: { challenge: MyChallenge }) {
  const [open, setOpen] = useState(false);
  const status = challenge.mine?.passed ? "Réussi" : challenge.mine?.attempts ? "Tenté" : "Pas fait";
  const answers = challenge.mine?.answers ?? {};
  return (
    <li className={`challenge-past ${open ? "is-open" : ""}`}>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <span className={`challenge-badge is-${challenge.mine?.passed ? "ok" : challenge.mine?.attempts ? "try" : "none"}`}>{status}</span>
        <span className="min-w-0 flex-1">
          <b>{challenge.title}</b>
          <small>Lundi {shortFormat.format(new Date(challenge.opensAt))} · {challenge.classPassed} / {challenge.classSize} réussi</small>
        </span>
        <ChevronDown size={18} className="challenge-chevron" aria-hidden />
      </button>
      {open ? (
        <div className="challenge-past-body">
          {challenge.exercises.map((exercise) => {
            const correction = challenge.corrections?.find((item) => item.id === exercise.id)?.correction;
            return (
              <div key={exercise.id} className="challenge-past-exercise">
                <ExerciseStatement label={exercise.label} title={exercise.parent ? `${exercise.label} (niveau ${exercise.level ?? 2}, bonus)` : exercise.label} content={exercise.statement} />
                {answers[exercise.id]?.code ? (
                  <>
                    <h3>Mon code {answers[exercise.id].passed ? "(réussi)" : ""}</h3>
                    <pre>{answers[exercise.id].code}</pre>
                  </>
                ) : null}
                {correction ? (
                  <>
                    <h3>Correction</h3>
                    <pre className="is-correction">{correction}</pre>
                  </>
                ) : null}
              </div>
            );
          })}
          {challenge.corrections ? null : <p className="challenge-meta">La correction apparaîtra à la fermeture du défi.</p>}
        </div>
      ) : null}
    </li>
  );
}
