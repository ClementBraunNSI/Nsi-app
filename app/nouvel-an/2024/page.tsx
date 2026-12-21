import NyaocEditionPage, { type NyaocSearchParams } from "@/components/nyaoc/NyaocEditionPage";

export const dynamic = "force-dynamic";
// Les données de l'élève sont produites par Python dans un processus séparé.
export const maxDuration = 60;
export const metadata = { title: "New Year Advent of Code 2024", robots: { index: false } };

/** Édition 2024 (le réveillon de Jean) : tous les jours ouverts, réservée aux élèves de Première et à l'enseignant. */
export default async function Nyaoc2024Page({ searchParams }: { searchParams: Promise<NyaocSearchParams> }) {
  return <NyaocEditionPage params={await searchParams} archiveYear={2024} />;
}
