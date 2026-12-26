import Link from "@/components/Lien";
import { redirect } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/utils/supabase/server";
import type { EvaluationExercise } from "@/lib/evaluation-subject";
import type { IncidentKind } from "@/lib/evaluation-guard";
import EvaluationStart from "@/components/evaluations/EvaluationStart";
import EvaluationRunner from "@/components/evaluations/EvaluationRunner";
import { EnonceTravail } from "@/components/travail/EnonceTravail";
import { EvaluationResultView } from "@/components/evaluations/EvaluationResultView";
import { loadMyEvaluationResult } from "@/lib/evaluation-result-server";
import ResourceNotFound from "@/components/ResourceNotFound";
import { PageEleve } from "@/components/espace/PageEleve";
import { saisonDe } from "@/lib/seasons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Évaluation", robots: { index: false } };

type Payload = {
  evaluation: { id: string; title: string; description: string; durationMinutes: number | null; status: string; kind?: string };
  attempt: null | {
    id: string;
    status: "en_cours" | "rendue";
    locked: boolean;
    lockReason: IncidentKind | null;
    startedAt: string;
    submittedAt: string | null;
    deadline: string | null;
  };
  exercises?: EvaluationExercise[];
  answers?: { exerciseId: string; code: string }[];
};

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });

const NATURES: Record<string, string> = { rattrapage: "Évaluation de révision", travail: "Fiche de travail" };

export default async function EvaluationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saison?: string }> }) {
  const [{ id }, { saison }] = await Promise.all([params, searchParams]);
  const auth = await requireUser(`/evaluations/${id}`);
  if (auth.isElevated) redirect(`/admin/evaluations/${id}`);

  // Seule source du sujet : la fonction de la base renvoie le sujet tiré pour cet élève, sans les tests.
  const supabase = await createClient();
  const { data } = /^[0-9a-f-]{36}$/i.test(id) ? await supabase.rpc("eval_my_attempt", { p_evaluation: id }) : { data: null };
  const payload = data as Payload | null;
  if (!payload) {
    return (
      <ResourceNotFound
        title="Évaluation indisponible"
        description="Cette évaluation n'existe pas, n'est pas ouverte, ou ne concerne pas cette classe."
        actionHref="/evaluations"
        actionLabel="Mes évaluations"
      />
    );
  }

  const { evaluation, attempt } = payload;
  if (!attempt) {
    return (
      <PageEleve titre={evaluation.title} texte={evaluation.description || NATURES[evaluation.kind ?? ""] || "Évaluation pratique"} scene="evaluations" saison={saisonDe(saison, new Date())}>
        <EvaluationStart evaluationId={evaluation.id} durationMinutes={evaluation.durationMinutes} kind={evaluation.kind} />
      </PageEleve>
    );
  }

  if (attempt.status === "rendue") {
    // Évaluation fermée et note validée : la copie corrigée, la place dans la classe et des exercices pour progresser.
    const closed = evaluation.status === "fermee" ? await loadMyEvaluationResult(evaluation.id, auth.user!.id) : null;
    if (closed?.result) {
      return (
        <PageEleve titre={evaluation.title} texte={`Corrigée${attempt.submittedAt ? `. Copie rendue le ${dateFormat.format(new Date(attempt.submittedAt))}.` : "."}`} scene="evaluations" saison={saisonDe(saison, new Date())}>
          <EvaluationResultView
            result={closed.result}
            stats={closed.stats}
            exercises={payload.exercises ?? []}
            answers={payload.answers ?? []}
            suggestions={closed.suggestions}
            corrections={closed.corrections}
          />
        </PageEleve>
      );
    }
    return (
      <PageEleve titre={evaluation.title} texte={evaluation.description || "Évaluation pratique"} scene="evaluations" saison={saisonDe(saison, new Date())}>
        <div className="eval-rendue">
          <h2><Check size={24} aria-hidden /> Copie rendue{attempt.submittedAt ? ` le ${dateFormat.format(new Date(attempt.submittedAt))}` : ""}</h2>
          <p>
            Le code de chaque exercice est enregistré.{" "}
            {evaluation.status === "fermee"
              ? "Copie en cours de correction : la note apparaîtra ici dès qu'elle sera validée."
              : "La note apparaîtra ici après la fermeture de l'évaluation et la correction de la copie."}
          </p>
          <Link href="/evaluations" className="eval-secondary">
            <ArrowLeft size={15} aria-hidden /> Mes évaluations
          </Link>
        </div>
      </PageEleve>
    );
  }

  const answers = Object.fromEntries((payload.answers ?? []).map((answer) => [answer.exerciseId, answer.code]));
  return (
    <EvaluationRunner
      evaluation={{ id: evaluation.id, title: evaluation.title, durationMinutes: evaluation.durationMinutes }}
      guarded={evaluation.kind !== "travail"}
      attempt={{ id: attempt.id, locked: attempt.locked, lockReason: attempt.lockReason, deadline: attempt.deadline }}
      exercises={payload.exercises ?? []}
      statements={Object.fromEntries((payload.exercises ?? []).map((exercise) => [exercise.id, <EnonceTravail key={exercise.id} label={exercise.label} contenu={exercise.statement} />]))}
      answers={answers}
    />
  );
}
