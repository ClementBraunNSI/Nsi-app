import Link from "@/components/Lien";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getMyMockSubject } from "@/app/actions/mockSubjects";
import { DsMarkdown } from "@/components/ds/DsMarkdown";
import { correctionLabel } from "@/components/espace/Evaluations";
import { ASSESSMENT_LABELS, formatAssessmentDate } from "@/lib/class-info";
import { PrintButton } from "./PrintButton";
import styles from "../Sujet.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sujet blanc", robots: { index: false } };

/**
 * Un sujet blanc, puis sa correction une fois ouverte. Les deux textes sont lus à travers la RLS : pour une autre
 * classe la page répond 404, et avant l'heure la base ne renvoie pas la correction.
 */
export default async function MockSubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const subject = await getMyMockSubject(id);
  if (!subject) notFound();
  const target = `${subject.kind === "ds" ? "le DS" : "l'interro"} du ${formatAssessmentDate(subject.day, null)}${subject.assessmentTitle ? ` : ${subject.assessmentTitle}` : ""}`;
  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-3 sm:px-6">
      <Link href="/espace/sujets-blancs" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--accent)]">
        <ArrowLeft size={16} aria-hidden /> Tous les sujets blancs
      </Link>
      <div id={styles.feuille}>
        <div className={styles.head}>
          <h1>{subject.title}</h1>
          <p>
            Sujet blanc pour {target}.{subject.origin ? ` ${subject.origin}.` : ""}
          </p>
          <PrintButton part="sujet">Imprimer le sujet</PrintButton>
        </div>

        <section className={`ds-part ${styles.sujet}`} aria-label={`Sujet, ${ASSESSMENT_LABELS[subject.kind]} blanc`}>
          <DsMarkdown source={subject.subject} />
        </section>

        {subject.correction ? (
          <details className={styles.correction}>
            <summary>
              <h2>Correction</h2>
              <span>À ouvrir une fois le sujet terminé.</span>
            </summary>
            <PrintButton part="correction">Imprimer la correction</PrintButton>
            <div className="ds-part">
              <DsMarkdown source={subject.correction} />
            </div>
          </details>
        ) : (
          <p className={styles.closed}>{correctionLabel(subject, new Date())}.</p>
        )}
      </div>
    </div>
  );
}
