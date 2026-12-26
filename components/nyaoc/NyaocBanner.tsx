import Image from "next/image";
import Link from "@/components/Lien";
import { ArrowRight } from "lucide-react";
import { currentYear, nyaocHref } from "@/lib/nyaoc";
import styles from "./Nyaoc.module.css";

/**
 * Bandeau du New Year Advent of Code sur l'accueil (de fin novembre à mi-janvier).
 * Les énoncés sont lisibles sans compte ; l'éditeur est réservé aux élèves connectés.
 * Les deux versions sont ouvertes à tous : un élève de Première peut tenter la Terminale, et inversement.
 */
export default function NyaocBanner({ className = "" }: { className?: string }) {
  return (
    <section className={`${styles.banner} ${className}`} aria-labelledby="nyaoc-banner-title">
      <Image src="/images/nyaoc_icone.png" alt="" width={72} height={69} className={styles.bannerIcon} />
      <span>
        <span className={styles.bannerEyebrow}>Du 1er au 31 décembre</span>
        <span id="nyaoc-banner-title" className={styles.bannerTitle}>
          New Year Advent of Code : retour sur Terre
        </span>
        <span className={styles.bannerText}>
          Six astronautes doivent quitter la station Aurore et se poser avant minuit. Un problème Python par jour, à
          résoudre dans l&apos;éditeur, avec ou sans compte. Chaque version est ouverte à tous.
        </span>
      </span>
      <span className={styles.bannerButtons}>
        <Link href={nyaocHref(currentYear(), "premiere")} className={styles.bannerButton}>
          Première <ArrowRight size={14} aria-hidden />
        </Link>
        <Link href={nyaocHref(currentYear(), "terminale")} className={`${styles.bannerButton} ${styles.isAlt}`}>
          Terminale <ArrowRight size={14} aria-hidden />
        </Link>
      </span>
    </section>
  );
}
