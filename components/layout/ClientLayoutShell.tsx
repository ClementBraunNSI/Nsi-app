"use client";

/// <reference types="react/canary" />

import { useEffect, useRef, useState, ViewTransition } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import SiteHeader from "./SiteHeader";
import FluidNavigation from "./FluidNavigation";
import { FoxEasterEggProvider } from "./FoxEasterEggProvider";
import { NoQuickFind } from "./NoQuickFind";
import { useAuthSession } from "./useAuthSession";
import { useArretLecture } from "./EcouterPage";
import BarreVueEleve from "./BarreVueEleve";
import { reprendreConfort } from "@/lib/racine";

const CommandPalette = dynamic(() => import("@/components/experimental/CommandPalette"), {
  ssr: false,
  loading: () => null,
});

// PROVISOIRE : aperçu des périodes de l'année, en développement seulement.
const BarreSaisons = process.env.NODE_ENV === "development" ? dynamic(() => import("@/components/dev/BarreSaisons"), { ssr: false }) : null;

export default function ClientLayoutShell({ children }: { children: React.ReactNode }) {
  const [dyslexicMode, setDyslexicMode] = useState(false);
  const [highContrastMode, setHighContrastMode] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const pathname = usePathname();
  // Seul un changement d'adresse est animé : ni un autre chapitre de la même page, ni une page qui se relit toute seule.
  const affichee = useRef(pathname);
  const passage = affichee.current !== pathname;
  useEffect(() => {
    affichee.current = pathname;
  }, [pathname]);
  const { user, role, fullName, classe, signOut } = useAuthSession();

  useEffect(() => {
    const savedDyslexic = localStorage.getItem("dyslexicMode") === "true";
    const savedHighContrast = localStorage.getItem("highContrastMode") === "true";
    const savedDarkMode = localStorage.getItem("darkMode") === "true";
    setDyslexicMode(savedDyslexic);
    setHighContrastMode(savedHighContrast);
    setDarkMode(savedDarkMode);
    if (savedDyslexic) document.documentElement.classList.add("dyslexic");
    if (savedHighContrast) document.documentElement.classList.add("high-contrast");
    if (savedDarkMode) document.documentElement.classList.add("dark");
    reprendreConfort();
  }, []);
  useArretLecture();

  const toggleClass = (className: string, key: string, value: boolean, setter: (v: boolean) => void) => {
    setter(value);
    localStorage.setItem(key, String(value));
    if (value) document.documentElement.classList.add(className);
    else document.documentElement.classList.remove(className);
  };

  return (
    <FoxEasterEggProvider>
      <FluidNavigation />
      <SiteHeader
        pathname={pathname}
        user={user}
        role={role}
        fullName={fullName}
        classe={classe}
        signOut={signOut}
        dyslexicMode={dyslexicMode}
        darkMode={darkMode}
        highContrastMode={highContrastMode}
        toggleClass={toggleClass}
        setDyslexicMode={setDyslexicMode}
        setDarkMode={setDarkMode}
        setHighContrastMode={setHighContrastMode}
      />
      <CommandPalette />
      <NoQuickFind />
      <BarreVueEleve compte={user?.id ?? null} />
      {BarreSaisons ? <BarreSaisons /> : null}
      <ViewTransition name="page-main" default="none" update={passage ? "auto" : "none"}>
        <main id="contenu" className="page-main">{children}</main>
      </ViewTransition>
    </FoxEasterEggProvider>
  );
}

