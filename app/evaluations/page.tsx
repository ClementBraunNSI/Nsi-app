import Link from "@/components/Lien";
import { redirect } from "next/navigation";
import { ArrowRight, Lock, Play } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listMyEvaluations, type MyEvaluation } from "@/app/actions/evaluations";
import { getMyClassInfo } from "@/app/actions/classInfo";
import { getStudentEspaceData } from "@/app/actions/espace";
import { listMyMockSubjects } from "@/app/actions/mockSubjects";
import { getRevisionPlans } from "@/app/actions/revisions";
import { EvaluationDates, EvaluationPlans } from "@/components/espace/Evaluations";
import eleve from "@/components/espace/Eleve.module.css";
import { PageEleve } from "@/components/espace/PageEleve";
import { upcomingEvaluations } from "@/lib/espace";
import { GRADE_KINDS } from "@/lib/progression";
import { saisonDe } from "@/lib/seasons";
import { showGrade } from "@/lib/student-copies";

export const dynamic = "force-dynamic";
export const metadata = { title: "Évaluations", robots: { index: false } };

const dayFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
/** Copies rendues affichées ici ; toutes les autres sont sur la page de l'élève. */
const DONE_SHOWN = 4;

const RULES: Record<MyEvaluation["kind"], string> = {
  evaluation: "Elle se fait une seule fois, sans changer de fenêtre, en partageant l'écran.",
  rattrapage: "Fiche de rattrapage, avec un pense-bête par exercice. Elle se fait comme une évaluation, sans changer de fenêtre.",
  travail: "Fiche préparée par l'enseignant.",
};

function ToDo({ evaluation }: { evaluation: MyEvaluation }) {
  const started = evaluation.attemptStatus === "en_cours";
  return (
    <div className={eleve.vedette}>
      <div>
        <h3>{evaluation.title}</h3>
        {evaluation.description ? <p>{evaluation.description}</p> : null}
        <p>
          {evaluation.durationMinutes ? `${evaluation.durationMinutes} minutes. ` : ""}
          {evaluation.locked ? "Page verrouillée : elle se débloque avec le code de l'enseignant." : RULES[evaluation.kind]}
        </p>
      </div>
      <Link href={`/evaluations/${evaluation.id}`} className={eleve.bouton}>
        {evaluation.locked ? <Lock size={18} aria-hidden /> : <Play size={18} aria-hidden />} {started ? "Reprendre" : "Commencer"}
      </Link>
    </div>
  );
}

export default async function EvaluationsPage({ searchParams }: { searchParams: Promise<{ saison?: string }> }) {
  const auth = await requireUser("/evaluations");
  if (auth.isElevated) redirect("/admin/evaluations");
  const [{ saison }, evaluations, info, plans, subjects, data] = await Promise.all([
    searchParams,
    listMyEvaluations(),
    getMyClassInfo().catch(() => null),
    // Fiches à réviser de toutes les dates des deux prochains mois ; les exercices à refaire viennent 14 jours avant.
    getRevisionPlans(60).catch(() => []),
    listMyMockSubjects().catch(() => []),
    getStudentEspaceData(),
  ]);
  const now = new Date();
  const upcoming = upcomingEvaluations(info?.assessments ?? [], plans, subjects, new Map(Object.entries(data?.sheetsByCourse ?? {})), now);
  const open = evaluations.filter((item) => item.evaluationStatus === "ouverte" && item.attemptStatus !== "rendue");
  const done = evaluations.filter((item) => item.attemptStatus === "rendue").sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));

  return (
    <PageEleve titre="Évaluations" texte="Celles à faire, et les dates qui approchent." scene="evaluations" saison={saisonDe(saison, now)}>
      <section aria-labelledby="evaluations-a-faire">
        <h2 id="evaluations-a-faire">À faire</h2>
        {open.length > 0 ? open.map((item) => <ToDo key={item.id} evaluation={item} />) : <p className={eleve.aide}>{auth.classe ? "Aucune évaluation n'est ouverte pour le moment." : "Les évaluations sont réservées aux élèves inscrits dans une classe."}</p>}
      </section>

      <div className={eleve.deux}>
        <EvaluationDates evaluations={upcoming} />
        <section aria-labelledby="evaluations-terminees">
          <h2 id="evaluations-terminees">Terminées</h2>
          {done.length === 0 ? <p className={eleve.aide}>Les copies rendues apparaîtront ici.</p> : null}
          <ul className={eleve.rangs}>
            {done.slice(0, DONE_SHOWN).map((item) => (
              <li key={item.id}>
                <Link href={`/evaluations/${item.id}`}>
                  <b>{item.title}</b>
                  <small>
                    {GRADE_KINDS[item.kind]}
                    {item.submittedAt ? `, rendue le ${dayFormat.format(new Date(item.submittedAt))}` : ""}
                  </small>
                </Link>
                <span className={eleve.note}>{item.grade !== null ? <><b>{showGrade(item.grade)}</b> / 20</> : "En correction"}</span>
              </li>
            ))}
          </ul>
          {done.length > 0 ? (
            <Link href="/espace" className={eleve.lien}>
              Toutes les notes et les copies <ArrowRight size={16} aria-hidden />
            </Link>
          ) : null}
        </section>
      </div>

      <EvaluationPlans evaluations={upcoming} now={now} archive={subjects.length > 0} />
    </PageEleve>
  );
}
