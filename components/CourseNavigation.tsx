import Link from "@/components/Lien";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dansLePaysage } from "@/lib/chapter-utils";
import type { SheetChapter } from "@/lib/level-chapters";

/** Fin d'une fiche : un coin de sol, le renard du niveau, et la fiche précédente, le chapitre ou la fiche suivante. */
export default function CourseNavigation({ chapter, fox }: { chapter: SheetChapter; fox: string }) {
  const { previous, next } = chapter.position;
  return (
    <nav className="sheet-next not-prose" aria-label="Fiches du chapitre">
      {/* eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille */}
      <img src={dansLePaysage(fox)} alt="" loading="lazy" />
      {previous ? (
        <Link href={previous.href} className="is-previous">
          <ChevronLeft size={20} aria-hidden />
          <span>
            <b>{previous.name}</b>
            <small>Précédent : {previous.label}</small>
          </span>
        </Link>
      ) : null}
      <Link href={chapter.href} className="is-all">
        <span>
          <b>{chapter.name}</b>
          <small>Toutes les fiches</small>
        </span>
      </Link>
      {next ? (
        <Link href={next.href} className="is-next">
          <span>
            <b>{next.name}</b>
            <small>Suivant : {next.label}</small>
          </span>
          <ChevronRight size={20} aria-hidden />
        </Link>
      ) : null}
    </nav>
  );
}
