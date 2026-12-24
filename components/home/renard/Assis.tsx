"use client";

import { useEffect, useRef, useState } from "react";
import { composer, creerHasard, dureeDe, eclairer, peindre, poser, type Donnees, type EnCours } from "./pantin";

/** Place du dessin dans le repère du modèle (scripts/blender/textures_niveaux.py l'affiche), et la même agrandie : les gestes en sortent. */
const DESSIN = { x: 337.5, y: 295.3, l: 1027.9, h: 1259.8 };
const VUE = { x: 40, y: 20, l: 1640, h: 1600 };

function animerAssis(canvas: HTMLCanvasElement, renard: Donnees) {
  const ctx = canvas.getContext("2d")!;
  const jeu = creerHasard(renard);
  const lumiere = eclairer(renard);
  const souffle: EnCours = { geste: renard.gestes.find((g) => g.voie === "fond")!, t: 0, vitesse: 1, ampleur: 1, sens: 1 };
  let [image, avant, visible] = [0, 0, false];

  const dessiner = (gestes: EnCours[]) => {
    const e = canvas.width / VUE.l;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(e, 0, 0, e, -VUE.x * e, -VUE.y * e);
    peindre(ctx, composer(renard, poser(renard, [souffle, ...gestes]), "", lumiere), 1 / e);
  };
  const tour = (t: number) => {
    image = 0;
    if (!visible) return;
    const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 0;
    avant = t;
    souffle.t = (souffle.t + dt) % dureeDe(renard, souffle.geste);
    dessiner(jeu.avancer(dt));
    image = requestAnimationFrame(tour);
  };
  const taille = new ResizeObserver(() => {
    const finesse = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvas.offsetWidth * finesse));
    canvas.height = Math.max(1, Math.round(canvas.offsetHeight * finesse));
    dessiner([]);
  });
  const ecran = new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting;
    avant = 0;
    if (visible && !image) image = requestAnimationFrame(tour);
  });
  taille.observe(canvas);
  ecran.observe(canvas);
  return () => {
    visible = false;
    cancelAnimationFrame(image);
    taille.disconnect();
    ecran.disconnect();
  };
}

/** Le renard assis de l'accueil (scripts/blender/renard_accueil.py), seul : mêmes gestes, tirés au hasard. */
export function Assis({ image, calme, className }: { image: string; calme: boolean; className?: string }) {
  const surface = useRef<HTMLCanvasElement>(null);
  const [anime, setAnime] = useState(false);

  useEffect(() => {
    if (calme || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let arreter = () => {};
    let parti = false;
    fetch("/images/accueil/renard-anime.json")
      .then((reponse) => reponse.json())
      .then((renard: Donnees) => {
        if (parti || !surface.current) return;
        arreter = animerAssis(surface.current, renard);
        setAnime(true);
      })
      .catch(() => undefined);
    return () => {
      parti = true;
      arreter();
      setAnime(false);
    };
  }, [calme]);

  const part = (v: number, sur: number) => `${(v / sur) * 100}%`;
  return (
    <span className={className} style={{ aspectRatio: `${DESSIN.l} / ${DESSIN.h}` }} data-anime={anime || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille */}
      <img src={image} alt="" width={900} height={1103} />
      <canvas
        ref={surface}
        aria-hidden="true"
        style={{ left: part(VUE.x - DESSIN.x, DESSIN.l), top: part(VUE.y - DESSIN.y, DESSIN.h), width: part(VUE.l, DESSIN.l), height: part(VUE.h, DESSIN.h) }}
      />
    </span>
  );
}
