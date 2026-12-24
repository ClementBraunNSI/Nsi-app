import type { CSSProperties, ReactNode } from "react";
import { POSES, type Pose } from "@/components/home/renard/poses";
import { RenardNiveau } from "@/components/home/renard/RenardNiveau";
import styles from "./Eleve.module.css";

/** Un renard et l'objet posé à côté de lui : gauche et hauteur de l'objet, en hauteurs de renard, puis largeur de l'objet sur sa hauteur. */
type Scene = { pose: Pose; objet: string; gauche: number; haut: number; forme: number };

/** Dessins existants (public/images/chapitres/objets). */
const SCENES = {
  eleve: { pose: 2, objet: "4/ressources-necessaires", gauche: 0.86, haut: 0.62, forme: 1.318 },
  evaluations: { pose: 1, objet: "0/donnees-structurees", gauche: 1.14, haut: 1.2, forme: 0.6 },
  defi: { pose: 4, objet: "4/bts-sio-1-slam-ap", gauche: 1.5, haut: 1.15, forme: 0.886 },
  classe: { pose: 0, objet: "4/ressources-necessaires", gauche: 2.75, haut: 1.35, forme: 1.318 },
} satisfies Record<string, Scene>;
export type SceneEleve = keyof typeof SCENES;

export const Sentier = ({ className = styles.sentier }: { className?: string }) => (
  <svg className={className} viewBox="0 0 1600 60" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 14 160 4 380 16 610 6 850 18 1090 5 1330 15 1600 3V60H0Z" />
    <path d="M0 40 210 32 440 44 700 33 960 45 1220 34 1430 43 1600 35V60H0Z" />
  </svg>
);

/** Facettes d'une colline : le bord droit de la base dépasse, les voisines se recouvrent. */
export const Colline = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <polygon points="-14,100 7,16 12,0 88,0 94,20 114,100" />
    <polygon className={styles.clair} points="-14,100 7,16 12,0 37,0 30,42 12,100" />
    <polygon className={styles.reflet} points="37,0 61,0 52,55 30,42" />
    <polygon className={styles.ombre} points="88,0 94,20 114,100 74,100 80,46 71,0" />
  </svg>
);

/**
 * Haut des pages de l'élève : le titre dans le ciel, le paysage de la période, et une scène posée sur une colline.
 * `sobre` : un exercice est ouvert dans la page. Le titre reste, sans paysage ni animation.
 */
export function Entete({ titre, texte, scene, sobre = false, children }: { titre: string; texte?: ReactNode; scene: SceneEleve; sobre?: boolean; children?: ReactNode }) {
  const { pose, objet, gauche, haut, forme } = SCENES[scene] as Scene;
  const renard = POSES[pose][0] / POSES[pose][1];
  return (
    <header className={styles.entete} data-scene={scene} data-sobre={sobre || undefined}>
      {sobre ? null : <div className={styles.fond} aria-hidden="true" />}
      <div className={styles.bande}>
        <div className={styles.mots}>
          <h1>{titre}</h1>
          {texte ? <p>{texte}</p> : null}
          {children}
        </div>
      </div>
      {sobre ? null : (
        <>
          <div className={styles.scene} style={{ aspectRatio: `${POSES[pose][0]} / ${POSES[pose][1]}`, "--deborde": Math.max(0, gauche + forme * haut - renard).toFixed(3) } as CSSProperties} aria-hidden="true">
            <Colline className={styles.butte} />
            <RenardNiveau pose={pose} className={styles.renard} />
            {/* eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille */}
            <img className={styles.objet} src={`/images/chapitres/objets/${objet}.webp`} alt="" style={{ left: `${(gauche / renard) * 100}%`, height: `${haut * 100}%` }} />
          </div>
          <Sentier />
        </>
      )}
    </header>
  );
}
