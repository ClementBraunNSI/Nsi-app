"use client";

import { useEffect, useRef, useState } from "react";
import { MARGE, animerMarionnette, type Marionnette } from "./marionnette";

type Props = {
  /** Dossier public de la marionnette : <nom>.json et sa texture. */
  dossier: string;
  nom: string;
  /** Dessin fixe, dans le même dossier. */
  image: string;
  /** Taille du dessin en pixels : elle réserve sa place avant qu'il soit chargé. */
  taille: readonly [number, number];
  /** Rien ne bouge : le dessin fixe reste. */
  calme: boolean;
  className?: string;
  /** La boucle part de sa première image, au lieu de suivre l'horloge commune. */
  duDebut?: boolean;
  /** Rien n'est encore chargé : seule sa place est réservée. */
  attente?: boolean;
};

/** Un personnage : son dessin fixe, remplacé par la marionnette animée dès qu'elle est prête. */
export function Personnage({ dossier, nom, image, taille: [largeur, hauteur], calme, className, duDebut = false, attente = false }: Props) {
  const placeRef = useRef<HTMLSpanElement>(null);
  const [anime, setAnime] = useState(false);
  const [margeX, margeY] = [MARGE * 100, (MARGE * 100 * largeur) / hauteur];

  useEffect(() => {
    if (attente || calme || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let parti = false;
    let lecteur: ReturnType<typeof animerMarionnette> = null;
    // Une surface neuve à chaque montage : une surface libérée ne peut pas resservir.
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, { left: `${-margeX}%`, top: `${-margeY}%`, width: `${100 + 2 * margeX}%`, height: `${100 + 2 * margeY}%` });
    canvas.addEventListener("webglcontextlost", () => setAnime(false));
    (async () => {
      const m: Marionnette = await fetch(`${dossier}${nom}.json`).then((reponse) => reponse.json());
      const texture = new Image();
      texture.src = dossier + m.texture;
      await texture.decode();
      if (parti || !placeRef.current) return;
      placeRef.current.append(canvas);
      lecteur = animerMarionnette(canvas, texture, m, duDebut ? performance.now() / 1000 : 0);
      setAnime(lecteur !== null);
    })().catch(() => undefined);
    return () => {
      parti = true;
      lecteur?.detruire();
      canvas.remove();
      setAnime(false);
    };
  }, [dossier, nom, calme, margeX, margeY, duDebut, attente]);

  return (
    <span ref={placeRef} className={className} style={{ aspectRatio: `${largeur} / ${hauteur}` }} data-anime={anime || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille */}
      <img src={attente ? undefined : dossier + image} alt="" width={largeur} height={hauteur} />
    </span>
  );
}
