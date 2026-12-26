"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { decorDe, seasonAt, seasonOverride, type Decor, type SeasonId } from "@/lib/seasons";
import { habiller, type Donnees, type Forme } from "./pantin";
import { animer, OBJETS, tenueDe } from "./scene";
import styles from "@/app/accueil.module.css";

const AnimatedFox = dynamic(() => import("@/components/home/AnimatedFox").then((module) => module.AnimatedFox), { ssr: false });

const SANS_TENUE = new Set<SeasonId>(["printemps"]);

const demandes = new Map<string, Promise<unknown>>();
function charger<T>(fichier: string): Promise<T> {
  const chemin = `/images/accueil/${fichier}.json`;
  let demande = demandes.get(chemin);
  if (!demande) {
    demande = fetch(chemin).then((reponse) => {
      if (!reponse.ok) throw new Error(`${chemin} : ${reponse.status}`);
      return reponse.json();
    });
    demande.catch(() => demandes.delete(chemin));
    demandes.set(chemin, demande);
  }
  return demande as Promise<T>;
}

/** Tout ce que la scène d'une période demande. */
const donnees = (moment: SeasonId | "") =>
  Promise.all([
    charger<Donnees>("renard-anime"),
    moment && !SANS_TENUE.has(moment) ? charger<Forme[]>(`tenues/${tenueDe(moment)}`) : Promise.resolve([]),
    Promise.all((moment ? OBJETS[moment] : []).map(async (nom) => [nom, await charger<Donnees>(`decors/${nom}`)] as const)),
  ]);

const paysage = (decor: Decor, nuit: boolean) => {
  const image = (largeur: number) => `/images/${decor === "lisiere" ? "a-propos" : "accueil/paysages"}/${decor}-${nuit ? "nuit" : "jour"}-${largeur}.webp`;
  return { sizes: "(max-width: 800px) 720px, 125vw", srcSet: `${image(1536)} 1536w, ${image(3061)} 3061w`, src: image(1536) };
};

/** `?saison=hiver` dans l'adresse force une période. */
export const suivreSaison = (prevenir: () => void) => {
  window.addEventListener("saison", prevenir);
  return () => window.removeEventListener("saison", prevenir);
};
export const saisonDuJour = () => seasonOverride(window.location.search) ?? seasonAt(new Date()).id;

/** Charge d'avance le paysage du moment et tout ce que sa scène demande. */
export async function preparerScene() {
  const saison = saisonDuJour();
  const { sizes, srcSet, src } = paysage(decorDe(saison), localStorage.getItem("darkMode") === "true");
  // Les attributs d'une image s'écrivent `srcset` hors de React : sans lui, une petite version se chargeait en plus de la bonne.
  const image = Object.assign(new Image(), { sizes, srcset: srcSet, src });
  await Promise.all([donnees(saison === "aucune" ? "" : saison), image.decode()]);
}

// Arrivée directe sur une page qui montre le paysage : le chargement part avec le script, sans attendre que la page soit montée.
if (typeof window !== "undefined" && ["/", "/applications"].includes(window.location.pathname)) preparerScene().catch(() => undefined);

type Lecteur = ReturnType<typeof animer>;
type Props = { saison: SeasonId | "aucune" | null; nuit: boolean; calme: boolean; onClic?: () => void; onPret: () => void; arrivee: boolean; children?: ReactNode };

/**
 * Paysage de l'accueil et renard animé (dessiné dans Blender, voir scripts/blender). Le canvas couvre tout le paysage :
 * les animations de la période le traversent sans être coupées. Rien n'est chargé avant de connaître la période.
 */
export function SceneAccueil({ saison, nuit, calme, onClic, onPret, arrivee, children }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const placeRef = useRef<HTMLButtonElement>(null);
  const paysageRef = useRef<HTMLImageElement>(null);
  const lecteur = useRef<Lecteur | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [etat, setEtat] = useState<"attente" | "pret" | "echec">("attente");
  const [charge, setCharge] = useState(false);
  const moment = saison === "aucune" ? "" : saison;
  const reglages = useRef({ nuit, calme });

  useEffect(() => {
    reglages.current = { nuit, calme };
    lecteur.current?.regler({ saison: moment ?? "", nuit });
    lecteur.current?.pause(calme);
  }, [moment, nuit, calme]);

  // Le paysage défile un peu moins vite que la page.
  useEffect(() => {
    if (calme || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const scene = sceneRef.current;
    const suivre = () => {
      if (scene) scene.style.translate = `0 ${Math.min(window.scrollY, 900) * 0.1}px`;
    };
    window.addEventListener("scroll", suivre, { passive: true });
    return () => {
      window.removeEventListener("scroll", suivre);
      if (scene) scene.style.translate = "";
    };
  }, [calme]);

  useEffect(() => {
    if (moment === null) return;
    let abandon = false;
    (async () => {
      const [renard, tenue, objets] = await donnees(moment);
      if (abandon || !canvasRef.current || !placeRef.current || !paysageRef.current) return;
      lecteur.current = animer(
        canvasRef.current,
        { renard: habiller(renard, tenue), objets: Object.fromEntries(objets) },
        placeRef.current,
        paysageRef.current,
        { saison: moment, nuit: reglages.current.nuit },
      );
      lecteur.current.pause(reglages.current.calme);
      setEtat("pret");
    })().catch((erreur) => {
      console.error(erreur);
      if (!abandon) setEtat("echec");
    });
    return () => {
      abandon = true;
      lecteur.current?.detruire();
      lecteur.current = null;
    };
  }, [moment]);

  // Le paysage et le renard sont là : l'accueil peut s'afficher.
  useEffect(() => {
    if (charge && etat !== "attente") onPret();
  }, [charge, etat, onPret]);

  // Une fois la page affichée, il lève la patte pour dire bonjour.
  useEffect(() => {
    if (!arrivee) return;
    const bonjour = setTimeout(() => lecteur.current?.jouer("leve_la_patte"), 1300);
    return () => clearTimeout(bonjour);
  }, [arrivee]);

  return (
    <div ref={sceneRef} className={styles.scene} data-charge={charge || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- deux tailles déjà préparées, choisies par le navigateur */}
      <img
        ref={paysageRef}
        className={styles.paysage}
        {...(saison ? paysage(decorDe(saison), nuit) : null)}
        alt=""
        onLoad={() => setCharge(true)}
      />
      {/* Entre le paysage et le renard */}
      {children}
      <canvas ref={canvasRef} className={styles.canvas} data-pret={etat === "pret" || undefined} aria-hidden="true" />
      <button
        ref={placeRef}
        type="button"
        className={styles.renard}
        aria-label="Le renard de la tanière. Un clic le fait bouger."
        onClick={() => {
          lecteur.current?.jouer();
          onClic?.();
        }}
      >
        {etat === "echec" ? <AnimatedFox className={styles.secours} seasonal /> : null}
      </button>
    </div>
  );
}
