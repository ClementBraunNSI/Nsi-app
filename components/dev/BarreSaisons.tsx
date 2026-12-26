"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SEASONS, seasonAt, seasonOverride } from "@/lib/seasons";
import { useClasseRacine } from "@/lib/racine";
import { suivreSaison } from "@/components/home/renard/SceneAccueil";

/*
 * PROVISOIRE, en développement seulement : parcourir les périodes de l'année sur l'accueil, la page Applications et,
 * repliée dans un bouton pour ne pas couvrir le code, sur les cours et les fiches.
 * À retirer avec son import dans components/layout/ClientLayoutShell.tsx.
 */
/** Dans l'ordre de l'année scolaire. */
const rang = (mois: number) => (mois + 4) % 12;
const PERIODES = [...SEASONS].sort((a, b) => rang(a.start[0]) - rang(b.start[0]) || a.start[1] - b.start[1]);

export default function BarreSaisons() {
  const page = usePathname();
  const router = useRouter();
  const [ouverte, setOuverte] = useState(false);
  const nuit = useClasseRacine("dark");
  const choisie = useSyncExternalStore(suivreSaison, () => seasonOverride(window.location.search) ?? "", () => "");
  const cours = page.startsWith("/cours/") || ["/espace", "/espace/classe", "/evaluations", "/defi"].includes(page);
  if (page !== "/" && page !== "/applications" && !cours) return null;

  const choisir = (saison: string) => {
    const adresse = `${window.location.pathname}${saison ? `?saison=${saison}` : ""}`;
    // Un cours est préparé par le serveur : la page est redemandée avec la période choisie.
    if (cours) return router.replace(adresse, { scroll: false });
    window.history.replaceState(null, "", adresse);
    window.dispatchEvent(new Event("saison"));
  };
  const bouton = (actif: boolean) => ({ minHeight: 34, padding: "0 11px", borderRadius: 9, background: actif ? "#ffb066" : "transparent", color: actif ? "#241303" : "#fff", fontWeight: actif ? 650 : 500, cursor: "pointer" });
  if (cours && !ouverte) {
    return (
      <button type="button" onClick={() => setOuverte(true)} style={{ position: "fixed", zIndex: 200, right: 12, bottom: 12, minHeight: 34, padding: "0 13px", borderRadius: 11, background: "rgb(20 17 15 / 0.94)", color: "#fff", fontSize: 13, cursor: "pointer" }}>
        Périodes
      </button>
    );
  }
  return (
    <div
      role="toolbar"
      aria-label="Aperçu des périodes (local)"
      style={{ position: "fixed", zIndex: 200, left: "50%", bottom: 12, transform: "translateX(-50%)", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 3, width: "max-content", maxWidth: "calc(100vw - 110px)", padding: 5, borderRadius: 14, background: "rgb(20 17 15 / 0.94)", boxShadow: "0 12px 34px rgb(0 0 0 / 0.45)", fontSize: 13 }}
    >
      <button type="button" style={bouton(!choisie)} aria-pressed={!choisie} onClick={() => choisir("")}>
        Aujourd&apos;hui ({seasonAt(new Date()).label})
      </button>
      {PERIODES.map(({ id, label }) => (
        <button key={id} type="button" style={bouton(choisie === id)} aria-pressed={choisie === id} onClick={() => choisir(id)}>
          {label}
        </button>
      ))}
      <button type="button" style={{ ...bouton(nuit), marginLeft: 8, border: "1px solid rgb(255 255 255 / 0.35)" }} aria-pressed={nuit} onClick={() => document.documentElement.classList.toggle("dark")}>
        Nuit
      </button>
      {cours ? (
        <button type="button" style={bouton(false)} onClick={() => setOuverte(false)}>
          Replier
        </button>
      ) : null}
    </div>
  );
}
