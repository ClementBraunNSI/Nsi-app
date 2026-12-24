"use client";

import { useEffect, useState } from "react";
import { nyaocGuestKeys, nyaocLabId, type NyaocNiveau } from "@/lib/nyaoc";
import styles from "./NyaocEditions.module.css";

type EditionDaysProps = {
  year: number;
  niveau: NyaocNiveau;
  days: { day: number; open: boolean; solved: boolean }[];
  /** Visiteur sans compte : ses réussites sont gardées par son navigateur. */
  guest: boolean;
};

/** Avancement dans une version : un segment par jour, plein réussi, gris à faire, vide pas encore ouvert. */
export default function EditionDays({ year, niveau, days, guest }: EditionDaysProps) {
  const [kept, setKept] = useState<number[]>([]);
  useEffect(() => {
    if (!guest) return;
    try {
      setKept(days.map(({ day }) => day).filter((day) => localStorage.getItem(nyaocGuestKeys(nyaocLabId(year, niveau, day)).solved) === "1"));
    } catch {
      /* stockage indisponible : aucun jour réussi à montrer */
    }
  }, [guest, days, year, niveau]);

  const solved = days.filter((day) => day.solved || kept.includes(day.day)).length;
  return (
    <span className={styles.days}>
      {days.map(({ day, open, solved: done }) => (
        <i key={day} className={done || kept.includes(day) ? styles.isSolved : open ? undefined : styles.isClosed} />
      ))}
      {solved > 0 && <span className="sr-only">, {solved} jour{solved > 1 ? "s" : ""} réussi{solved > 1 ? "s" : ""} sur {days.length}</span>}
    </span>
  );
}
