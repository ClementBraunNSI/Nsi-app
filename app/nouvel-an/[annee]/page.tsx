import { notFound } from "next/navigation";
import NyaocEditionPage, { type NyaocSearchParams } from "@/components/nyaoc/NyaocEditionPage";
import { parseNyaocYear } from "@/lib/nyaoc";
import "../../cours/fiche-large.css";

export const dynamic = "force-dynamic";
// Les données de l'élève sont produites par Python dans un processus séparé.
export const maxDuration = 60;

type Props = { params: Promise<{ annee: string }>; searchParams: Promise<NyaocSearchParams> };

export async function generateMetadata({ params }: Props) {
  const year = parseNyaocYear((await params).annee);
  return { title: `New Year Advent of Code${year ? ` ${year}` : ""}`, robots: { index: false } };
}

/** Une édition : celle de l'année, ou une édition passée (lib/nyaoc.ts, nyaocArchive). */
export default async function NyaocYearPage({ params, searchParams }: Props) {
  const year = parseNyaocYear((await params).annee);
  if (year === null) notFound();
  return <NyaocEditionPage year={year} params={await searchParams} />;
}
