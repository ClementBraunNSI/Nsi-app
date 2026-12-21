import NyaocEditionPage, { type NyaocSearchParams } from "@/components/nyaoc/NyaocEditionPage";

export const dynamic = "force-dynamic";
// Les données de l'élève sont produites par Python dans un processus séparé.
export const maxDuration = 60;
export const metadata = { title: "New Year Advent of Code", robots: { index: false } };

/** Édition de l'année (les éditions passées ont leur page /nouvel-an/<année>). */
export default async function NyaocPage({ searchParams }: { searchParams: Promise<NyaocSearchParams> }) {
  return <NyaocEditionPage params={await searchParams} archiveYear={null} />;
}
