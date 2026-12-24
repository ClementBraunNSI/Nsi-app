"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { X, ZoomIn } from "lucide-react";

/**
 * Image d'un cours : jamais plus grande que sa définition, avec sa place réservée avant le chargement quand sa taille est
 * connue (lib/course-image-sizes.json, écrit par scripts/course-image-sizes.mjs).
 * Quand elle a plus de détails que la page n'en montre, elle s'ouvre en grand : clic, ou Entrée au clavier.
 */

export type ImageSize = { w: number; h: number; transparent?: boolean };

export default function CoursImage({ src = "", alt = "", size }: { src?: string; alt?: string; size?: ImageSize }) {
  const image = useRef<HTMLImageElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [canZoom, setCanZoom] = useState(false);
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const measure = () => {
      if (element.complete && element.naturalWidth === 0) setMissing(true);
      else if (element.clientWidth > 0) setCanZoom(element.naturalWidth > element.clientWidth * 1.12);
    };
    measure();
    element.addEventListener("load", measure);
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    return () => {
      element.removeEventListener("load", measure);
      resize.disconnect();
    };
  }, []);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  if (missing) return null;
  return (
    <>
      <span className={`cours-image${size?.transparent ? " is-transparent" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={image}
          src={src}
          alt={alt}
          width={size?.w}
          height={size?.h}
          style={size ? ({ "--w": size.w, "--h": size.h } as CSSProperties) : undefined}
          loading="lazy"
          decoding="async"
          onError={() => setMissing(true)}
        />
        {canZoom ? (
          <button type="button" className="cours-image-loupe" onClick={() => setOpen(true)} aria-label={alt ? `Agrandir l'image : ${alt}` : "Agrandir l'image"}>
            <span>
              <ZoomIn size={17} aria-hidden />
            </span>
          </button>
        ) : null}
      </span>
      {open ? (
        <dialog ref={dialog} className="cours-zoom not-prose" aria-label={alt || "Image agrandie"} onClose={() => setOpen(false)} onClick={() => dialog.current?.close()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} />
          <button type="button" autoFocus>
            <X size={17} aria-hidden /> Fermer <kbd>Échap</kbd>
          </button>
        </dialog>
      ) : null}
    </>
  );
}
