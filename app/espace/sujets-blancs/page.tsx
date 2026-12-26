import Link from "@/components/Lien";
import { ArrowLeft, ChevronRight, FileText } from "lucide-react";
import { listMyMockSubjects } from "@/app/actions/mockSubjects";
import { correctionLabel } from "@/components/espace/Evaluations";
import { ASSESSMENT_LABELS, formatAssessmentDate } from "@/lib/class-info";
import { daysUntil } from "@/lib/espace";
import type { MyMockSubject } from "@/lib/mock-subjects";
import styles from "./Sujet.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sujets blancs", robots: { index: false } };

/** Sujets blancs de l'année, rangés par évaluation : les dates à venir d'abord, puis les évaluations passées. */
export default async function MockSubjectsPage() {
  const now = new Date();
  const groups = new Map<string, MyMockSubject[]>();
  for (const subject of await listMyMockSubjects()) groups.set(subject.assessmentId, [...(groups.get(subject.assessmentId) ?? []), subject]);
  const all = [...groups.values()];
  const past = (group: MyMockSubject[]) => daysUntil(group[0].day, now) < 0;
  const ordered = [...all.filter((group) => !past(group)), ...all.filter(past).reverse()];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-3 sm:px-6">
      <Link href="/espace" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
        <ArrowLeft size={16} aria-hidden /> Retour à l&apos;espace élève
      </Link>
      <div className={styles.head}>
        <h1>Sujets blancs</h1>
        <p>Des sujets complets pour s&apos;entraîner avant une interro ou un DS. La correction s&apos;ouvre à la date indiquée.</p>
      </div>
      {ordered.length === 0 ? <p className="mt-6 text-[var(--muted)]">Aucun sujet blanc pour le moment.</p> : null}
      {ordered.map((group) => (
        <section key={group[0].assessmentId} className={styles.group}>
          <h2>
            {ASSESSMENT_LABELS[group[0].kind]} du {formatAssessmentDate(group[0].day, null)}
            {group[0].assessmentTitle ? ` : ${group[0].assessmentTitle}` : ""}
          </h2>
          <ul className="ds-list">
            {group.map((subject) => (
              <li key={subject.subjectId}>
                <Link href={`/espace/sujets-blancs/${subject.subjectId}`} className="ds-list-row">
                  <FileText size={20} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <b>{subject.title}</b>
                    <small>{[subject.origin, correctionLabel(subject, now)].filter(Boolean).join(". ")}</small>
                  </span>
                  <ChevronRight size={18} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
