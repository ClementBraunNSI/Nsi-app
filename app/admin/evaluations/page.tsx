import Link from "@/components/Lien";
import { listClasses, listEvaluations, type EvaluationSummary } from "@/app/actions/evaluations";
import { listGradableChallenges } from "@/app/actions/challengeGrading";
import EvaluationsAdmin from "@/components/admin/evaluations/EvaluationsAdmin";
import { AdminHiddenNote, AdminPageHead } from "@/components/admin/AdminPageHead";
import { evaluationInAdminClass, touchesAdminClass } from "@/lib/admin-class";
import { readAdminClass } from "@/lib/admin-class-server";

export const dynamic = "force-dynamic";

/** Filtre de statut : « À venir » reprend les brouillons et les évaluations programmées. */
const STATUS_FILTERS: { id: string; label: string; keep: (item: EvaluationSummary) => boolean }[] = [
  { id: "", label: "Toutes", keep: () => true },
  { id: "a-venir", label: "À venir", keep: (item) => item.status === "brouillon" || item.status === "programmee" },
  { id: "ouvertes", label: "Ouvertes", keep: (item) => item.status === "ouverte" },
  { id: "fermees", label: "Fermées", keep: (item) => item.status === "fermee" },
];

/** Préparer › Évaluations : les interrogations pratiques en ligne, les révisions et les fiches particulières. */
export default async function AdminEvaluationsPage({ searchParams }: { searchParams: Promise<{ nouveau?: string; revision?: string; statut?: string }> }) {
  const [evaluations, classes, challenges, { nouveau, revision, statut }, { selection, people }] = await Promise.all([
    listEvaluations(),
    listClasses(),
    listGradableChallenges().catch(() => []),
    searchParams,
    readAdminClass(),
  ]);
  const inClass = evaluations.filter((item) => evaluationInAdminClass(selection, item, people));
  const filter = STATUS_FILTERS.find((item) => item.id === statut) ?? STATUS_FILTERS[0];
  const shown = inClass.filter(filter.keep);
  // À venir : la prochaine en premier ; sinon la plus récente en premier, comme avant.
  if (filter.id === "a-venir") shown.sort((a, b) => (a.scheduledAt ?? "9").localeCompare(b.scheduledAt ?? "9") || b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="admin-page">
      <AdminPageHead
        title="Évaluations"
        description="Interrogations pratiques en ligne : chaque élève reçoit un sujet tiré au hasard, son code est enregistré, et la page se verrouille au moindre changement de fenêtre ou collage venu d'ailleurs."
      />
      <EvaluationsAdmin
        evaluations={shown}
        classes={classes}
        challenges={challenges.filter((item) => touchesAdminClass(selection, item.classes))}
        startCreating={nouveau === "1"}
        startRevision={revision === "1"}
        emptyLabel={filter.id ? "Aucune évaluation dans ce filtre." : "Aucune évaluation pour le moment."}
        filters={
          <nav className="admin-chips is-flush" aria-label="Statut des évaluations">
            {STATUS_FILTERS.map((item) => {
              const count = inClass.filter(item.keep).length;
              return (
                <Link
                  key={item.id}
                  href={item.id ? `/admin/evaluations?statut=${item.id}` : "/admin/evaluations"}
                  className={item.id === filter.id ? "is-on" : ""}
                  aria-current={item.id === filter.id ? "page" : undefined}
                >
                  {item.label} · {count}
                </Link>
              );
            })}
          </nav>
        }
      />
      <AdminHiddenNote count={evaluations.length - inClass.length} what="autre évaluation" />
    </div>
  );
}
