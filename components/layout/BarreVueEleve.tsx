"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, ChevronUp, Eye } from "lucide-react";
import { ouvrirVueEleve, quitterVueEleve } from "@/app/actions/vueEleve";
import { readBrowserCookies } from "@/lib/auth-cookies";
import { COOKIE_VUE, lireVue } from "@/lib/vue-eleve";
import styles from "./BarreVueEleve.module.css";

const RETOUR = "/admin/vue-eleve";
const jamais = () => () => {};
const cookieVue = () => readBrowserCookies().find(({ name }) => name === COOKIE_VUE)?.value ?? "";

/**
 * Pendant une vue élève : qui est affiché, passer à un autre élève fictif, revenir à l'admin. Repliée dans un coin, elle ne
 * change rien à la page que l'enseignant est venu regarder.
 */
export default function BarreVueEleve({ compte }: { compte: string | null }) {
  const vue = lireVue(useSyncExternalStore(jamais, cookieVue, () => ""));
  const boite = useRef<HTMLDivElement>(null);
  const [ouverte, setOuverte] = useState(false);
  const [attente, setAttente] = useState(false);

  useEffect(() => {
    if (!ouverte) return;
    const fermer = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !boite.current?.contains(event.target as Node)) setOuverte(false);
    };
    document.addEventListener("pointerdown", fermer);
    document.addEventListener("keydown", fermer);
    return () => {
      document.removeEventListener("pointerdown", fermer);
      document.removeEventListener("keydown", fermer);
    };
  }, [ouverte]);

  // Un cookie oublié ne montre rien : la barre suit le compte réellement connecté.
  if (!vue || vue.ici !== compte) return null;
  const changer = async (id: string) => {
    setAttente(true);
    const { error } = await ouvrirVueEleve(id).catch(() => ({ error: "failed" as const }));
    window.location.assign(error ? RETOUR : "/espace");
  };
  const revenir = async () => {
    setAttente(true);
    const reprise = await quitterVueEleve().catch(() => false);
    window.location.assign(reprise ? RETOUR : `/connexion?next=${encodeURIComponent(RETOUR)}`);
  };

  return (
    <div ref={boite} className={styles.barre} data-dev={process.env.NODE_ENV === "development" || undefined}>
      {ouverte ? (
        <div className={styles.menu} role="group" aria-label="Vue élève">
          {vue.eleves.map(({ id, prenom }) => (
            <button key={id} type="button" disabled={attente || id === vue.ici} aria-current={id === vue.ici ? "true" : undefined} onClick={() => changer(id)}>
              {prenom}
              {id === vue.ici ? <Check size={16} aria-hidden /> : null}
            </button>
          ))}
          <button type="button" className={styles.retour} disabled={attente} onClick={revenir}>
            <ArrowLeft size={16} aria-hidden /> Revenir à l&apos;admin
          </button>
        </div>
      ) : null}
      <button type="button" className={styles.bouton} aria-expanded={ouverte} disabled={attente} onClick={() => setOuverte((v) => !v)}>
        <Eye size={16} aria-hidden />
        {attente ? "Changement…" : `Vue élève : ${vue.eleves.find(({ id }) => id === vue.ici)!.prenom}`}
        <ChevronUp size={16} aria-hidden />
      </button>
    </div>
  );
}
