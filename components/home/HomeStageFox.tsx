"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatedFox } from "@/components/home/AnimatedFox";
import { seasonAt, seasonOverride, type SeasonId } from "@/lib/seasons";

/**
 * Clips qui commencent et finissent tous sur la même image : on peut les enchaîner dans n'importe quel ordre sans saut.
 * `idle` est le clip calme, `actions` les gestes du renard ; la première action (il s'ébroue) répond au clic.
 * `surprises` sont des clips plus rares (easter eggs), joués chacun une fois avant de revoir le premier.
 */
export type Scene = { idle: string; actions: string[]; surprises?: string[]; poster: string; label: string };

/**
 * Scènes animées générées avec ElevenLabs (image clé Seedream 4.5, puis clips Kling dont la première et la dernière
 * image sont l'image clé : 2.5 Turbo en automne, 3 Pro à Noël) : pour ces périodes, elles remplacent le renard dessiné
 * dans la carte de l'accueil. À Noël, le clip calme et les gestes ont été refaits avec Higgsfield (image clé agrandie
 * en 2K, clips MiniMax H3 en 1920×1440 réencodés en 1440×1080) ; les surprises sont encore celles de Kling.
 */
export const SCENES: Partial<Record<SeasonId, Scene>> = {
  automne: {
    idle: "/videos/renard-automne.mp4",
    actions: [
      "/videos/renard-automne-ebroue.mp4",
      "/videos/renard-automne-dresse.mp4",
      "/videos/renard-automne-baille.mp4",
      "/videos/renard-automne-queue.mp4",
    ],
    poster: "/videos/renard-automne.jpg",
    label: "Le renard de la tanière, en écharpe, sous les feuilles d'automne",
  },
  noel: {
    idle: "/videos/renard-noel.mp4",
    actions: [
      "/videos/renard-noel-ebroue.mp4",
      "/videos/renard-noel-baille.mp4",
      "/videos/renard-noel-flocon.mp4",
      "/videos/renard-noel-queue.mp4",
    ],
    surprises: [
      "/videos/renard-noel-traineau.mp4",
      "/videos/renard-noel-sapin.mp4",
      "/videos/renard-noel-boule-de-neige.mp4",
      "/videos/renard-noel-cadeau.mp4",
    ],
    poster: "/videos/renard-noel.jpg",
    label: "Le renard de la tanière, en bonnet de Noël, sous la neige, à côté d'un sapin et d'un cadeau",
  },
};

/** Part du clip calme après un clip calme : le reste du temps, le renard fait un geste. */
const IDLE_AGAIN = 0.5;

/** Part des gestes remplacés par une surprise, quand la scène en a. */
const SURPRISE = 0.3;

/**
 * Durée du fondu enchaîné entre deux clips, en secondes. Kling ralentit au début et à la fin de chaque clip et recale
 * d'un coup la dernière image sur l'image clé : le clip suivant démarre avant la fin et apparaît en fondu par-dessus,
 * si bien qu'on ne voit ni l'arrêt ni le saut.
 */
const FADE = 0.2;

/**
 * Lecture des clips sur deux vidéos superposées : pendant que l'une joue, l'autre charge le clip suivant, qui démarre
 * en fondu par-dessus peu avant la fin. Après un geste vient toujours le clip calme, puis un geste différent du dernier
 * ou, parfois, une surprise.
 * Un clic fait s'ébrouer le renard au clip suivant. Tout s'arrête hors de l'écran.
 */
export function SceneClips({ scene, className, onShown }: { scene: Scene; className?: string; onShown: () => void }) {
  const firstRef = useRef<HTMLVideoElement>(null);
  const secondRef = useRef<HTMLVideoElement>(null);
  const shakeNow = useRef<() => void>(() => undefined);

  useEffect(() => {
    const videos = [firstRef.current, secondRef.current];
    if (!videos[0] || !videos[1]) return;
    const [first, second] = videos as HTMLVideoElement[];
    const pair = [first, second];
    let active = 0;
    let lastAction = "";
    let surprises: string[] = [];
    let queued: string | null = null;
    let visible = true;
    let fading = false;
    let frame = 0;
    let timer = 0;

    const pick = (after: string) => {
      if (queued) {
        lastAction = queued;
        queued = null;
        return lastAction;
      }
      if (after !== scene.idle || Math.random() < IDLE_AGAIN) return scene.idle;
      if (scene.surprises?.length && Math.random() < SURPRISE) {
        // Pioche dans un paquet mélangé : toutes les surprises passent avant qu'une revienne.
        if (!surprises.length) surprises = [...scene.surprises].sort(() => Math.random() - 0.5);
        return surprises.pop() as string;
      }
      const choices = scene.actions.filter((clip) => clip !== lastAction);
      lastAction = choices[Math.floor(Math.random() * choices.length)];
      return lastAction;
    };
    const prepare = (video: HTMLVideoElement, src: string) => {
      if (video.getAttribute("src") === src) return;
      video.src = src;
      video.load();
    };
    const play = (video: HTMLVideoElement) => {
      if (visible) video.play().catch(() => undefined);
    };
    /** Vidéo du dessus qui apparaît en fondu, ou vidéo du dessous, visible ou non (sans transition). */
    const place = (video: HTMLVideoElement, shown: boolean, top: boolean) => {
      video.style.zIndex = top ? "2" : "1";
      video.style.transition = shown && top ? `opacity ${FADE}s linear` : "none";
      video.style.opacity = shown ? "1" : "0";
    };

    const crossfade = () => {
      fading = true;
      const current = pair[active];
      const following = pair[1 - active];
      active = 1 - active;
      following.currentTime = 0;
      following.addEventListener(
        "playing",
        () => {
          place(current, true, false);
          place(following, true, true);
          timer = window.setTimeout(() => {
            current.pause();
            place(current, false, false);
            prepare(current, pick(following.getAttribute("src") ?? scene.idle));
            fading = false;
          }, FADE * 1000 + 50);
        },
        { once: true },
      );
      play(following);
    };

    const tick = () => {
      const current = pair[active];
      if (!fading && current.duration && current.currentTime >= current.duration - FADE) crossfade();
      frame = requestAnimationFrame(tick);
    };
    // Filet de sécurité si les images d'animation ont été suspendues (onglet en arrière-plan).
    const onEnded = (event: Event) => {
      if (!fading && event.currentTarget === pair[active]) crossfade();
    };
    pair.forEach((video) => video.addEventListener("ended", onEnded));

    place(first, true, true);
    place(second, false, false);
    first.addEventListener(
      "playing",
      () => {
        onShown();
        prepare(second, pick(scene.idle));
      },
      { once: true },
    );
    prepare(first, scene.idle);
    play(first);

    shakeNow.current = () => {
      if (fading) queued = scene.actions[0];
      else {
        lastAction = scene.actions[0];
        prepare(pair[1 - active], scene.actions[0]);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) {
        play(pair[active]);
        frame = requestAnimationFrame(tick);
      } else pair.forEach((video) => video.pause());
    });
    observer.observe(first);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      pair.forEach((video) => {
        video.removeEventListener("ended", onEnded);
        video.pause();
      });
    };
  }, [scene, onShown]);

  return (
    <div className={className} onClick={() => shakeNow.current()}>
      {[firstRef, secondRef].map((ref, index) => (
        <video
          key={index}
          ref={ref}
          poster={index === 0 ? scene.poster : undefined}
          aria-label={index === 0 ? scene.label : undefined}
          aria-hidden={index === 0 ? undefined : true}
          muted
          playsInline
          preload="auto"
        />
      ))}
    </div>
  );
}

/**
 * Renard de la carte de l'accueil : la scène vidéo de la période s'il y en a une, sinon le renard animé et habillé
 * selon la saison. Le renard reste affiché jusqu'à ce que la vidéo joue, puis elle le recouvre en fondu.
 * `?saison=automne` dans l'adresse force une période, `?saison=aucune` garde le renard sans décor.
 */
export function HomeStageFox({ className, sceneClassName }: { className?: string; sceneClassName?: string }) {
  const [scene, setScene] = useState<{ scene: Scene; still: boolean } | null>(null);
  const [shown, setShown] = useState(false);
  const show = useRef(() => setShown(true)).current;

  useEffect(() => {
    const forced = seasonOverride(window.location.search);
    if (forced === "aucune") return;
    const found = SCENES[forced ?? seasonAt(new Date()).id];
    if (!found) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    queueMicrotask(() => setScene({ scene: found, still }));
  }, []);

  return (
    <>
      {shown ? null : <AnimatedFox className={className} seasonal />}
      {scene?.still ? (
        // eslint-disable-next-line @next/next/no-img-element -- image fixe à la place de la vidéo, déjà à la bonne taille
        <img className={sceneClassName} src={scene.scene.poster} alt={scene.scene.label} onLoad={show} />
      ) : scene ? (
        <SceneClips scene={scene.scene} className={sceneClassName} onShown={show} />
      ) : null}
    </>
  );
}
