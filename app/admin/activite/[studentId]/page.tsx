import { redirect } from "next/navigation";

/** L'activité d'un élève est l'onglet « Activité » de sa fiche : l'ancienne adresse y mène. */
export default async function StudentActivityDetailPage({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  redirect(`/admin/eleves/${encodeURIComponent(studentId)}?onglet=activite`);
}
