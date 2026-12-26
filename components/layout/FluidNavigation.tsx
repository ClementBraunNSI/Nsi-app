"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

function destinationFromAnchor(anchor: HTMLAnchorElement, currentPath: string) {
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;

  const hrefAttr = anchor.getAttribute("href");
  if (!hrefAttr || hrefAttr.startsWith("#") || hrefAttr.startsWith("mailto:") || hrefAttr.startsWith("tel:")) {
    return null;
  }

  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === currentPath && url.search === window.location.search) return null;
  return url;
}

/** Pages de la barre du site, de gauche à droite : on y passe comme on suit un sentier, vers la droite ou vers la gauche. */
const SENTIER = ["/", "/applications", "/a-propos", "/evaluations", "/defi", "/espace/classe", "/espace", "/connexion"];

/** Sens du passage : le long du sentier entre deux pages de la barre, sinon en avant ou en arrière dans le site. */
export function sensDe(depuis: string, vers: string) {
  const [ici, la] = [SENTIER.indexOf(depuis), SENTIER.indexOf(vers)];
  if (ici >= 0 && la >= 0) return la > ici ? "droite" : "gauche";
  const niveau = (chemin: string) => chemin.split("/").filter(Boolean).length;
  return niveau(vers) < niveau(depuis) ? "retour" : "avant";
}

/**
 * Prépare le passage à chaque clic sur un lien interne. React l'anime au moment où la nouvelle page est prête (<ViewTransition>
 * dans ClientLayoutShell) : l'ancienne reste utilisable jusque-là. Le sens est dans l'attribut `data-passage` de la page, les mouvements dans app/globals.css.
 */
export default function FluidNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor) return;

      const url = destinationFromAnchor(anchor, pathnameRef.current);
      if (!url) return;

      event.preventDefault();
      if (typeof document.startViewTransition === "function") {
        const racine = document.documentElement;
        racine.dataset.passage = sensDe(pathnameRef.current, url.pathname);
        // La nouvelle page s'ouvre en haut ; l'ancienne doit partir de l'endroit où elle était lue.
        racine.style.setProperty("--defile", `${Math.round(window.scrollY)}px`);
      }
      router.push(`${url.pathname}${url.search}${url.hash}`);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
