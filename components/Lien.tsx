"use client";

import NextLink from "next/link";
import { useEffect, useRef, useState, type ComponentProps } from "react";

/** Un survol plus court n'est qu'un passage de la souris. */
const SURVOL = 120;

/**
 * Lien du site, à utiliser partout à la place de next/link.
 * Next précharge tout lien visible : une page affichée demandait une quarantaine de pages au serveur, presque toutes pour rien,
 * et chacune compte dans l'usage de l'hébergeur. Ici, seul le lien sur lequel la souris s'arrête est préchargé.
 */
export default function Lien({ onPointerEnter, onPointerLeave, ...props }: Omit<ComponentProps<typeof NextLink>, "prefetch">) {
  const [vise, setVise] = useState(false);
  const attente = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(attente.current), []);
  return (
    <NextLink
      {...props}
      prefetch={vise ? null : false}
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
