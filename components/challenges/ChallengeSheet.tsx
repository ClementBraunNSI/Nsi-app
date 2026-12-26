"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, TimerReset } from "lucide-react";
import Link from "@/components/Lien";
import { FeuilleTravail } from "@/components/travail/FeuilleTravail";
import type { MyChallenge } from "@/lib/challenges";
import { formatRemaining } from "@/lib/evaluation-guard";
import { useDefi } from "./useDefi";

/** Défi sans surveillance, sur toute la page (/defi?ouvert=1). À la fin du temps, retour à la page du défi. */
export default function ChallengeSheet({ challenge, enonces }: { challenge: MyChallenge; enonces: Record<string, ReactNode> }) {
  const router = useRouter();
  const { sheet, savedCodes, remaining, expired, passedCount, count, checker, onPassed } = useDefi(challenge, enonces, true);
  // Le code tapé reste d'un exercice à l'autre ; le brouillon du navigateur prend le relais au rechargement.
  const codes = useRef(savedCodes);

  useEffect(() => {
    if (expired) router.replace("/defi");
  }, [expired, router]);

  return (
    <FeuilleTravail
      titre={challenge.title}
      surtitre={<Link href="/defi" className="fiche-retour"><ArrowLeft size={16} aria-hidden="true" /><span>Défi du lundi</span></Link>}
      exercices={sheet}
      motFait="réussi"
      codeDe={(id) => codes.current[id]}
      onCode={(id, code) => { codes.current = { ...codes.current, [id]: code }; }}
      verifier={checker}
      onReussi={onPassed}
      outils={
        <>
          <span className="eval-save">{passedCount} / {count} réussi{passedCount > 1 ? "s" : ""}</span>
          {/* Le serveur et le navigateur ne lisent pas la même seconde. */}
          {challenge.timeLimitMinutes ? (
            <span className={`eval-timer ${remaining !== null && remaining < 120_000 ? "is-short" : ""}`} role="timer" aria-live="off" suppressHydrationWarning>
              <TimerReset size={15} aria-hidden="true" /> {remaining === null ? "Démarrage…" : formatRemaining(Math.max(0, remaining))}
            </span>
          ) : null}
        </>
      }
    />
  );
}
