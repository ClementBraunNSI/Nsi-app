"use client";

import { useClasseRacine, useConfort } from "@/lib/racine";
import { Assis } from "./Assis";
import { Personnage } from "./Personnage";
import { POSES, type Pose } from "./poses";

const DOSSIER = "/images/cours/renards/";

/** Un de ces renards, animé ; il reste immobile en mode « Rester concentré » et en contraste élevé. */
export function RenardNiveau({ pose, className }: { pose: Pose; className?: string }) {
  // Les deux sont lus : l'un ou l'autre suffit à tout figer.
  const [concentre, contraste] = [useConfort("calme") !== "", useClasseRacine("high-contrast")];
  const calme = concentre || contraste;
  return pose === 2 ? (
    <Assis image={`${DOSSIER}niveau-2.webp`} calme={calme} className={className} />
  ) : (
    <Personnage dossier={DOSSIER} nom={`niveau-${pose}`} image={`niveau-${pose}.webp`} taille={POSES[pose]} calme={calme} className={className} duDebut />
  );
}
