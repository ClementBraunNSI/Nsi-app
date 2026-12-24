"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import type { EspaceResume } from "@/app/actions/espace";
import { LevelBar } from "@/components/sheet/LevelBar";
import { levelGate } from "@/lib/exercise-gate";
import { firstPractice, groupEntries, readEntries } from "@/lib/exercise-sheet";
import styles from "./Espace.module.css";

/** Fiche à reprendre : sa barre de niveaux, la même que sur la fiche, et un seul bouton, vers le bon exercice. */
export function ResumeSheet({ resume }: { resume: EspaceResume }) {
  const router = useRouter();
  const entries = useMemo(() => readEntries(resume.entries), [resume.entries]);
  const groups = useMemo(() => groupEntries(entries), [entries]);
  const done = useMemo(() => new Set(resume.doneIds), [resume.doneIds]);
  const gate = useMemo(() => levelGate(entries, done, "student", resume.unlockAfter), [entries, done, resume.unlockAfter]);
  const nextId = firstPractice(entries, done, gate.isLocked);
  const next = entries.find((entry) => entry.id === nextId);
  const to = (id: string) => `${resume.href}?exercice=${encodeURIComponent(id)}`;

  return (
    <section className={styles.resume} aria-labelledby="espace-reprendre">
      <p className={styles.eyebrow}>
        {resume.done > 0 ? "Reprendre" : "Commencer"} : {resume.chapter}
      </p>
      <div className={styles.resumeHead}>
        <h2 id="espace-reprendre">{resume.name}</h2>
        <span className={styles.count}>
          {resume.done} exercice{resume.done > 1 ? "s" : ""} sur {resume.total}
        </span>
      </div>
      <div className={`fiche ${styles.bar}`}>
        <LevelBar
          groups={groups}
          currentId={nextId}
          done={done}
          ready
          isLocked={gate.isLocked}
          gate={gate.active ? { name: resume.unlockAfter ?? "", total: gate.gateIds.length } : null}
          progress={null}
          onChoose={(id) => router.push(to(id))}
        />
      </div>
      <div className={styles.actions}>
        <Link href={nextId ? to(nextId) : resume.href} className="home-btn">
          {resume.done > 0 ? "Continuer" : "Commencer"}
          {next ? ` : ${next.number ? `${next.number} ` : ""}${next.title}` : ""} <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </section>
  );
}
