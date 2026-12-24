"use client";

import { useEffect, useRef } from "react";

/** Trait sous la barre de la fiche : part du cours, ou de la partie ouverte, déjà passée à l'écran. */
export default function ProgressionLecture() {
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const content = document.querySelector(".course-shell .course-content");
      if (!content || !bar.current) return;
      const { top, height } = content.getBoundingClientRect();
      const start = top + window.scrollY;
      const distance = start + height - window.innerHeight;
      // Une partie qui tient dans l'écran n'a rien à faire défiler : pas de trait.
      const ratio = distance <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / distance));
      bar.current.style.transform = `scaleX(${ratio})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(schedule);
    const content = document.querySelector(".course-shell .course-content");
    if (content) resize.observe(content);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return <span ref={bar} className="cours-progression" aria-hidden />;
}
