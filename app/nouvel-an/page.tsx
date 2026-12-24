import { redirect } from "next/navigation";
import NyaocEditions from "@/components/nyaoc/NyaocEditions";
import { currentYear, nyaocHref, parseDay, parseNiveau } from "@/lib/nyaoc";

export const dynamic = "force-dynamic";
export const metadata = { title: "New Year Advent of Code", robots: { index: false } };

/** Choix de l'édition et de la version. */
export default async function NyaocPage({ searchParams }: { searchParams: Promise<{ niveau?: string; jour?: string }> }) {
  // Anciennes adresses : /nouvel-an?niveau=…&jour=… ouvrait directement l'édition de l'année.
  const params = await searchParams;
  const niveau = parseNiveau(params.niveau);
  const day = parseDay(params.jour);
  if (niveau || day) redirect(nyaocHref(currentYear(), niveau ?? undefined, day));
  return <NyaocEditions />;
}
