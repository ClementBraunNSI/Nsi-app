import { listChallenges } from "@/app/actions/challenges";
import { listClasses } from "@/app/actions/evaluations";
import ChallengesAdmin from "@/components/admin/challenges/ChallengesAdmin";
import { AdminHiddenNote, AdminPageHead } from "@/components/admin/AdminPageHead";
import { MondayGrid } from "@/components/admin/MondayGrid";
import { ADMIN_PRIVATE, touchesAdminClass } from "@/lib/admin-class";
import { readAdminClass } from "@/lib/admin-class-server";

export const dynamic = "force-dynamic";
// « Tester la correction » lance Python dans un processus séparé.
export const maxDuration = 60;

/** Préparer › Défis du lundi : les prochains lundis à remplir, puis tous les défis de la classe choisie. */
export default async function AdminChallengesPage({ searchParams }: { searchParams: Promise<{ nouveau?: string; jour?: string; classe?: string }> }) {
  const [challenges, classes, { nouveau, jour, classe }, chosen] = await Promise.all([listChallenges(), listClasses(), searchParams, readAdminClass()]);
  const { selection } = chosen;
  const shown = challenges.filter((item) => touchesAdminClass(selection, item.classes));
  const gridClasses = selection === ADMIN_PRIVATE ? [] : selection ? [selection] : chosen.classes;
  const openDay = jour && /^\d{4}-\d{2}-\d{2}$/.test(jour) ? jour : undefined;
  return (
    <div className="admin-page">
      <AdminPageHead
        title="Défis du lundi"
        description="Un exercice inédit, ouvert chaque lundi à 7 h 30 aux classes choisies. Énoncé, tests et correction restent en base jusqu'à l'ouverture ; la correction est montrée aux élèves à la fermeture."
      />
      <MondayGrid classes={gridClasses} challenges={challenges} now={new Date()} />
      <ChallengesAdmin
        key={nouveau === "1" ? `nouveau-${openDay ?? ""}-${classe ?? ""}` : "liste"}
        challenges={shown}
        classes={classes}
        startCreating={nouveau === "1"}
        preset={{ openDay, classe: classe ?? (selection && selection !== ADMIN_PRIVATE ? selection : undefined) }}
      />
      <AdminHiddenNote count={challenges.length - shown.length} what="défi" />
    </div>
  );
}
