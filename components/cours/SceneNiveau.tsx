"use client";

import { useSearchParams } from "next/navigation";
import { POSES, type Pose } from "@/components/home/renard/poses";
import { RenardNiveau } from "@/components/home/renard/RenardNiveau";
import { chapterObject } from "@/lib/chapter-utils";

/** Le renard de chaque niveau ; celui de la Première, assis, sert aussi aux autres. */
const NIVEAUX: Record<string, Pose> = { "0": 0, "1": 1, iai: 1, "3": 3, "4": 4 };

/**
 * Le renard du niveau dans le paysage de l'en-tête, avec l'objet du chapitre choisi à côté de lui.
 * Changer de chapitre ne change que l'objet : le renard, lui, continue de vivre.
 */
export default function SceneNiveau({ niveau, chapitres }: { niveau: string; chapitres: { id: string; name: string }[] }) {
  const voulu = useSearchParams().get("chapitre");
  const chapitre = chapitres.find(({ id }) => id === voulu) ?? chapitres[0];
  const objet = chapterObject(niveau, chapitre.name);
  const pose = NIVEAUX[niveau] ?? 2;
  const taille = POSES[pose];
  const forme = taille[0] / taille[1];
  const part = (v: number) => `${Math.round((v / forme) * 1e4) / 100}%`;

  const image = objet ? (
    // eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille
    <img
      key={objet.image}
      className="lvl-objet"
      src={objet.image}
      alt=""
      style={{ left: part(objet.x), width: part(objet.l), bottom: `${objet.y * 100}%`, height: `${objet.h * 100}%` }}
    />
  ) : null;

  return (
    <div className="lvl-scene" data-pose={pose} style={{ aspectRatio: `${taille[0]} / ${taille[1]}` }} aria-hidden="true">
      {objet?.devant ? null : image}
      <RenardNiveau pose={pose} className="lvl-renard" />
      {objet?.devant ? image : null}
    </div>
  );
}
