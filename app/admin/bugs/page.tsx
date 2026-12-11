import { listBugReports } from "@/app/actions/bugReports";
import BugReportsAdmin from "@/components/admin/bugs/BugReportsAdmin";
import { AdminPageHead } from "@/components/admin/AdminPageHead";

export const dynamic = "force-dynamic";

/** Plus › Bugs signalés. Sans lien avec une classe : le sélecteur de la barre du haut est grisé. */
export default async function AdminBugsPage() {
  const reports = await listBugReports();
  return (
    <div className="admin-page">
      <AdminPageHead
        title="Bugs signalés"
        description="Signalements envoyés par les élèves depuis l'accueil : page concernée, description, capture d'écran et navigateur. Le statut sert au suivi."
      />
      <BugReportsAdmin reports={reports} />
    </div>
  );
}
