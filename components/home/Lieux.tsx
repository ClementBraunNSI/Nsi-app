"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "@/components/Lien";
import { GAME_NAME } from "@/app/foxtest/academy/meta";
import { decorDuLieu, type SeasonId } from "@/lib/seasons";
import { Personnage } from "./renard/Personnage";
import styles from "@/app/lieux.module.css";

/** Taille de chaque dessin, en pixels : elle réserve sa place avant qu'il soit chargé. */
const TAILLES = { affut: [1631, 433], poule: [542, 454], enquetes: [1000, 520], renarts: [829, 726], astronaute: [697, 888], dormeur: [1400, 312] } as const;
type Dessin = keyof typeof TAILLES;

type Lieu = { lieu: "sentier" | "enquetes" | "renarts" | "astronaute" | "calendrier"; dessin: Dessin; href: string; titre: string; texte: string };

const DOSSIER = "/images/accueil/lieux/";

const LIEUX: Lieu[] = [
  { lieu: "sentier", dessin: "affut", href: "/academie", titre: GAME_NAME, texte: "Python en jouant, sans compte" },
  { lieu: "enquetes", dessin: "enquetes", href: "/enquetes", titre: "Enquêtes de la forêt", texte: "Blocs, Python ou SQL" },
  { lieu: "renarts", dessin: "renarts", href: "/projets/chasse-aux-renards", titre: "Chasse aux Ren'Arts", texte: "Les grands classiques revisités par les élèves" },
];
/** De fin novembre à mi-janvier : énoncés lisibles sans compte. */
const NOUVEL_AN: Lieu = { lieu: "astronaute", dessin: "astronaute", href: "/nouvel-an", titre: "New Year Advent of Code", texte: "Un problème Python par jour" };
/** Le reste de l'année : un autre décor et un renard qui attend, sans l'histoire de l'édition en cours. */
const HORS_PERIODE: Lieu = { ...NOUVEL_AN, lieu: "calendrier", dessin: "dormeur", texte: "Les éditions passées, en attendant décembre" };

/** Un personnage du sous-bois ; tous suivent la même horloge. */
const Animal = ({ dessin, calme, attente, className }: { dessin: Dessin; calme: boolean; attente: boolean; className: string }) => (
  <Personnage attente={attente} dossier={DOSSIER} nom={dessin} image={`renard-${dessin}.webp`} taille={TAILLES[dessin]} calme={calme} className={className} />
);

type Props = {
  nouvelAn: boolean;
  calme: boolean;
  saison: SeasonId | "aucune" | null;
  nuit: boolean;
  /** La page est affichée. */
  arrivee: boolean;
  /** La page peut s'afficher : ces images sont prêtes, ou elles sont plus bas que l'écran. */
  onPret: () => void;
};

/**
 * Les activités du site : quatre lieux du sous-bois, le long du même sentier que les niveaux.
 * Leurs images pèsent plus que tout le haut de la page. Plus bas que l'écran, elles attendent que la page soit affichée ; et les
 * quatre lieux se montrent ensemble, une fois tous prêts.
 */
export function Lieux({ nouvelAn, calme, saison, nuit, arrivee, onPret }: Props) {
  const lieux = [...LIEUX, nouvelAn ? NOUVEL_AN : HORS_PERIODE];
  const place = useRef<HTMLElement>(null);
  const [aLEcran, setALEcran] = useState(false);
  const [charges, setCharges] = useState(false);

  useLayoutEffect(() => {
    if (place.current && place.current.getBoundingClientRect().top < window.innerHeight) setALEcran(true);
    else onPret();
  }, [onPret]);

  const partir = (arrivee || aLEcran) && saison !== null;
  useEffect(() => {
    if (!partir || charges) return;
    let parti = false;
    const images = [...lieux.map(({ lieu }) => decorDuLieu(lieu, saison, nuit)), ...lieux.map(({ dessin }) => `${DOSSIER}renard-${dessin}.webp`), `${DOSSIER}renard-poule.webp`];
    Promise.allSettled(images.map((src) => Object.assign(new Image(), { src }).decode())).then(() => {
      if (parti) return;
      setCharges(true);
      onPret();
    });
    return () => {
      parti = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- un premier chargement ; ensuite, un changement de période passe par le rendu
  }, [partir, charges]);

  return (
    <nav ref={place} className={styles.lieux} data-charges={charges || undefined} aria-label="Activités">
      <svg className={styles.feuillage} viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H1440V22L1412 30 1383 19 1290 26 1236 14 1171 17 1112 33 1090 38 1052 21 948 12 902 20 868 15 771 27 742 36 706 22 655 25 571 11 492 16 455 29 388 35 351 20 262 13 214 24 169 18 84 33 41 24 0 31Z" />
      </svg>
      {lieux.map(({ lieu, dessin, href, titre, texte }) => {
        const fond = saison && charges ? { backgroundImage: `url("${decorDuLieu(lieu, saison, nuit)}")` } : undefined;
        return (
        <Link key={lieu} href={href} className={styles.lieu} data-lieu={lieu}>
          <span className={styles.vue}>
            <span className={styles.fond}>
              <span className={styles.decor} style={fond} />
              {/* La poule est assise dans le nid du décor : le bord du nid, redessiné par-dessus, passe devant elle. */}
              {lieu === "sentier" ? (
                <>
                  <Animal dessin="poule" attente={!charges} calme={calme} className={`${styles.personnage} ${styles.poule}`} />
                  <span className={`${styles.decor} ${styles.nid}`} style={fond} />
                </>
              ) : null}
            </span>
            <span className={styles.air} />
          </span>
          <svg className={styles.sentier} viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 10 90 16 190 7 300 15 400 10V60H0Z" />
            <path d="M0 10 90 16 190 7 300 15 400 10V48L310 55 200 46 100 54 0 48Z" />
          </svg>
          <Animal dessin={dessin} attente={!charges} calme={calme} className={`${styles.personnage} ${styles.renard}`} />
          <span className={styles.nom}>
            <b>{titre}</b>
            {texte}
          </span>
        </Link>
        );
      })}
    </nav>
  );
}
