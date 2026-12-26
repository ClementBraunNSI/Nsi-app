import Link from "@/components/Lien";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { listEvaluations } from "@/app/actions/evaluations";
import { listChallenges } from "@/app/actions/challenges";
import { listAssessments } from "@/app/actions/classInfo";
import { listAnnouncements } from "@/app/actions/announcements";
import { listVisios } from "@/app/actions/visio";
import { getClassHomeworkBoard } from "@/app/actions/followup";
import { readAdminClass } from "@/lib/admin-class-server";
import { buildWeek, mondayOf, shiftWeek, weekTitle } from "@/lib/admin-week";
import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { WeekGrid } from "@/components/admin/WeekGrid";

export const dynamic = "force-dynamic";

/**
 * Préparer › Semaine : tout ce qui est programmé, jour par jour, pour la classe de la barre du haut.
 * Les listes et la création sont dans les onglets voisins (évaluations, défis, interros et DS, devoirs).
 */
export default async function AdminPlanPage({ searchParams }: { searchParams: Promise<{ semaine?: string }> }) {
  const [{ semaine }, { selection }, evaluations, challenges, assessments, announcements, visios, homework] = await Promise.all([
    searchParams,
    readAdminClass(),
    listEvaluations(),
    listChallenges(),
    listAssessments(),
    listAnnouncements(),
    listVisios(),
    getClassHomeworkBoard(),
  ]);
  const now = new Date();
  const monday = mondayOf(semaine, now);
  const thisMonday = mondayOf(undefined, now);
  const days = buildWeek(
    {
      evaluations: evaluations.filter((item) => item.kind === "evaluation"),
      challenges,
      assessments: assessments.map((item) => ({ ...item, classes: item.classes ?? [] })),
      homework: homework?.homework ?? [],
      announcements,
      visios,
    },
    monday,
    selection,
    now,
  );
  const total = days.reduce((sum, day) => sum + day.items.length, 0);

  return (
    <div className="admin-page">
      <AdminPageHead
        title={weekTitle(monday)}
        description={total ? `${total} élément${total > 1 ? "s" : ""} : évaluations, interros, défis, devoirs, annonces et visios.` : "Rien de programmé cette semaine."}
        actions={
          <>
            <Link href={`/admin/preparer?semaine=${shiftWeek(monday, -1)}`} className="admin-btn is-quiet" aria-label="Semaine précédente">
              <ChevronLeft size={15} aria-hidden />
            </Link>
            {monday !== thisMonday ? (
              <Link href="/admin/preparer" className="admin-btn is-quiet">
                Cette semaine
              </Link>
            ) : null}
            <Link href={`/admin/preparer?semaine=${shiftWeek(monday, 1)}`} className="admin-btn is-quiet">
              Semaine suivante <ChevronRight size={15} aria-hidden />
            </Link>
          </>
        }
      />
      <WeekGrid days={days} showWho={!selection} />
    </div>
  );
}
