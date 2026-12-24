import { redirect } from "next/navigation";
import { getVueEleve } from "@/app/actions/vueEleve";
import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { VueEleve } from "@/components/admin/VueEleve";
import { CLASSE_ESSAI } from "@/lib/vue-eleve";

export const dynamic = "force-dynamic";
export const metadata = { title: "Vue élève", robots: { index: false } };

/** Élèves › Vue élève : ouvrir le site avec la session d'un élève fictif. */
export default async function AdminStudentViewPage() {
  const page = await getVueEleve();
  if (!page) redirect("/espace");
  return (
    <div className="admin-page">
      <AdminPageHead title="Vue élève" description={`Le site tel que le voit un élève, avec les comptes fictifs de la classe ${CLASSE_ESSAI}. Une barre en bas de l'écran ramène à l'admin.`} />
      <VueEleve page={page} />
    </div>
  );
}
