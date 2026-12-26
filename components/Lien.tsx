"use client";

import NextLink from "next/link";
import { useEffect, useRef, useState, type ComponentProps } from "react";

/** Un survol plus court n'est qu'un passage de la souris. */
const SURVOL = 60;

type Props = Omit<ComponentProps<typeof NextLink>, "prefetch"> & {
  /** Lien principal d'une page affichée : sa cible se prépare d'avance, dès que le navigateur n'a plus rien à faire. */
  avance?: boolean;
};

/**
 * Lien du site, à utiliser partout à la place de next/link.
 * Next précharge tout lien visible, une quarantaine de pages par page affichée, mais seulement leur squelette : pour une page
 * calculée par le serveur, presque rien. Ici, la page entière est préparée, et seulement là où elle sert : un lien survolé, ou
 * un lien principal. Le clic l'affiche alors sans attendre le serveur.
 */
export default function Lien({ avance = false, onPointerEnter, onPointerLeave, ...props }: Props) {
  const [vise, setVise] = useState(false);
  const attente = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(attente.current), []);
  useEffect(() => {
    if (!avance) return;
    const partir = () => setVise(true);
    if (typeof window.requestIdleCallback !== "function") {
      const minuteur = window.setTimeout(partir, 1500);
      return () => window.clearTimeout(minuteur);
    }
    const repos = window.requestIdleCallback(partir, { timeout: 4000 });
    return () => window.cancelIdleCallback(repos);
  }, [avance]);
  return (
    <NextLink
      {...props}
      prefetch={vise}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.pointerType === "mouse" && !vise) attente.current = window.setTimeout(() => setVise(true), SURVOL);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        window.clearTimeout(attente.current);
      }}
    />
  );
}
