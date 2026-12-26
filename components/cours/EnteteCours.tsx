import Image from "next/image";
import Link from "@/components/Lien";
import { ChevronRight, Presentation } from "lucide-react";
import { dansLePaysage } from "@/lib/chapter-utils";

/**
 * En-tête d'un cours ou d'un projet : le titre dans le ciel du paysage de la période, la scène du chapitre dans le pré.
 * Le paysage est une image fixe, et le seul décor de la page avec le coin de sol de la navigation : rien derrière le
 * texte ni à côté pendant la lecture (app/cours/paysage.css). Le fil d'Ariane s'arrête au chapitre.
 */
export default function EnteteCours({ level, chapter, title, description, meta, image, projectHref, sobre = false, className = "sm:px-8" }: {
  level: { label: string; href: string };
  chapter: { label: string; href?: string } | null;
  title: string;
  description?: string;
  meta?: string;
  image: string | null;
  projectHref?: string;
  /** Sans paysage : au tableau, en projection. */
  sobre?: boolean;
  /** Marges latérales, les mêmes que celles de la page. */
  className?: string;
}) {
  return (
    <header className="cours-entete" data-sobre={sobre || undefined}>
      {sobre ? null : <div className="cours-paysage" aria-hidden="true" />}
      <div className={`cours-entete-dedans course-wrap mx-auto max-w-7xl px-3 ${className}`}>
        <div className="cours-entete-texte">
          <nav aria-label="Fil d'Ariane">
            <Link href={level.href}>{level.label}</Link>
            {chapter ? (
              <>
                <ChevronRight size={14} aria-hidden />
                {chapter.href ? <Link href={chapter.href}>{chapter.label}</Link> : <span>{chapter.label}</span>}
              </>
            ) : null}
          </nav>
          <h1>{title}</h1>
          {description ? <p>{description}</p> : null}
          {meta || projectHref ? (
            <div className="cours-entete-actions">
              {meta ? <span className="course-meta-pill">{meta}</span> : null}
              {projectHref ? (
                <Link href={projectHref} className="course-project-button">
                  <Presentation size={15} aria-hidden /> Projeter
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
        {image ? <Image src={sobre ? image : dansLePaysage(image)} alt="" width={640} height={480} sizes="(min-width: 1920px) 340px, 270px" className="cours-entete-scene" priority /> : null}
      </div>
    </header>
  );
}
