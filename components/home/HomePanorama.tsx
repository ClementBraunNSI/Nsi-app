"use client";

import { useEffect, useRef, useState } from "react";
import { SCENES, SceneClips } from "@/components/home/HomeStageFox";
import { seasonAt, seasonOverride, type SeasonId } from "@/lib/seasons";

type PanoramaId = "noel" | "automne";

/** Scène de chaque période dans le paysage de l'accueil : Noël jusqu'au nouvel an, celle d'automne le reste de l'année. */
const PANORAMA: Partial<Record<SeasonId, PanoramaId>> = { noel: "noel", "nouvel-an": "noel" };

const shown = () => undefined;

/**
 * Paysage de l'en-tête de l'accueil : les clips du renard de la période (générés avec ElevenLabs), posés à droite sur un
 * fond qui prolonge les bords des clips. Le paysage défile un peu moins vite que la page.
 * `?saison=automne` dans l'adresse force une période.
 */
export function HomePanorama() {
  const [state, setState] = useState<{ id: PanoramaId; still: boolean } | null>(null);
  const [clicked, setClicked] = useState(false);
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const forced = seasonOverride(window.location.search);
    const season = forced && forced !== "aucune" ? forced : seasonAt(new Date()).id;
    const id = PANORAMA[season] ?? "automne";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    queueMicrotask(() => setState({ id, still }));
    if (still) return;
    const onScroll = () => {
      if (sceneRef.current) sceneRef.current.style.translate = `0 ${Math.min(window.scrollY, 720) * 0.25}px`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scene = state ? SCENES[state.id] : undefined;
  return (
    <>
      <div ref={sceneRef} className="home-pano" data-scene={state?.id} onClickCapture={() => setClicked(true)}>
        {!scene ? null : state?.still ? (
          // eslint-disable-next-line @next/next/no-img-element -- image fixe à la place de la vidéo, déjà à la bonne taille
          <img className="home-pano-still" src={scene.poster} alt={scene.label} />
        ) : (
          <SceneClips scene={scene} className="home-pano-clips" onShown={shown} />
        )}
      </div>
      {scene && !state?.still && !clicked ? <span className="home-pano-hint">Clique sur le renard</span> : null}
    </>
  );
}
