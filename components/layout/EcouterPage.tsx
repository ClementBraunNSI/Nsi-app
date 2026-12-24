"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Square, Volume2 } from "lucide-react";

const TEXTES = "h1, h2, h3, h4, p, li, figcaption, dt, dd";

/** Voix françaises installées sur l'appareil. Les voix en ligne sont écartées : elles enverraient le texte à un service extérieur. */
const voixLocale = () => speechSynthesis.getVoices().find((voix) => voix.localService && voix.lang.toLowerCase().startsWith("fr"));

/** Lit la page à voix haute, paragraphe par paragraphe. Absent si l'appareil n'a pas de voix française. */
export function EcouterPage({ className }: { className?: string }) {
  const [voix, setVoix] = useState<SpeechSynthesisVoice | undefined>();
  const [lecture, setLecture] = useState(false);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const chercher = () => setVoix(voixLocale());
    chercher();
    setLecture(speechSynthesis.speaking);
    speechSynthesis.addEventListener("voiceschanged", chercher);
    return () => speechSynthesis.removeEventListener("voiceschanged", chercher);
  }, []);

  if (!voix) return null;

  const basculer = () => {
    const enCours = speechSynthesis.speaking;
    speechSynthesis.cancel();
    setLecture(!enCours);
    if (enCours) return;
    const blocs = [...document.querySelectorAll<HTMLElement>(`#contenu :is(${TEXTES})`)].filter(
      (bloc) => bloc.checkVisibility({ visibilityProperty: true }) && !bloc.parentElement?.closest(TEXTES) && !bloc.closest("pre, code, [aria-hidden='true'], dialog"),
    );
    blocs.forEach((bloc, i) => {
      const phrase = new SpeechSynthesisUtterance(bloc.innerText.replace(/\s+/g, " "));
      phrase.voice = voix;
      phrase.lang = voix.lang;
      phrase.rate = 0.92;
      if (i === blocs.length - 1) phrase.onend = () => setLecture(false);
      speechSynthesis.speak(phrase);
    });
  };

  return (
    <button type="button" className={className} onClick={basculer} aria-pressed={lecture}>
      {lecture ? <Square size={18} aria-hidden /> : <Volume2 size={18} aria-hidden />}
      <span>
        <b>{lecture ? "Arrêter la lecture" : "Écouter la page"}</b>
        <small>Avec la voix de l&apos;appareil</small>
      </span>
    </button>
  );
}

/** La lecture s'arrête quand on change de page, même menu fermé. */
export function useArretLecture() {
  const page = usePathname();
  useEffect(() => () => window.speechSynthesis?.cancel(), [page]);
}
