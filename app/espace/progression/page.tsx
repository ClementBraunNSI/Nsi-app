import { redirect } from "next/navigation";

/** Les notes et la progression sont sur la page de l'élève ; l'ancienne adresse y mène. */
export default function ProgressionPage() {
  redirect("/espace");
}
