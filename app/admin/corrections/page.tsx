import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { SubmissionsReview } from "@/components/admin/SubmissionsReview";

/** À corriger › Réponses écrites. */
export default function AdminCorrectionsPage() {
  return (
    <div className="admin-page">
      <AdminPageHead
        title="Réponses écrites"
        description="Réponses aux exercices sans éditeur, de la plus ancienne à la plus récente. « Valider l'exercice » le compte comme fait ; « Renvoyer à l'élève » lui rend la réponse avec le commentaire."
      />
      <SubmissionsReview />
    </div>
  );
}
