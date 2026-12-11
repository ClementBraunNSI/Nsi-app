import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { SolvedCodePanel } from "@/components/admin/SolvedCodePanel";

/** Élèves › Codes réussis. */
export default function AdminSolvedCodePage() {
  return (
    <div className="admin-page">
      <AdminPageHead title="Codes réussis" description="Dernière version réussie de chaque exercice, par fiche ou par élève, avec export." />
      <SolvedCodePanel />
    </div>
  );
}
