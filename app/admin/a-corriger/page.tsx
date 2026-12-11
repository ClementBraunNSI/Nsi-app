import { getReviewQueue } from "@/app/actions/reviewQueue";
import { ReviewQueue } from "@/components/admin/ReviewQueue";

export const dynamic = "force-dynamic";
// La correction automatique d'une copie ouverte lance Python dans un processus séparé.
export const maxDuration = 60;

/** À corriger › Copies d'évaluation : les notes à valider. Les réponses écrites sont dans l'onglet voisin. */
export default async function AdminReviewQueuePage() {
  const queue = await getReviewQueue(["note"]);
  if (!queue) return <p className="admin-muted">Cette page est réservée à l&apos;enseignant.</p>;
  return <ReviewQueue initial={queue} only="note" />;
}
