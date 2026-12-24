"use client";

import type { ReactNode } from "react";
import { Printer } from "lucide-react";
import styles from "../Sujet.module.css";

/** Imprime une seule partie de la page : le sujet sans la correction, ou la correction seule. */
export function PrintButton({ part, children }: { part: "sujet" | "correction"; children: ReactNode }) {
  const print = () => {
    const sheet = document.getElementById(styles.feuille);
    if (!sheet) return;
    sheet.dataset.imprimer = part;
    window.addEventListener("afterprint", () => delete sheet.dataset.imprimer, { once: true });
    window.print();
  };
  return (
    <button type="button" className={styles.print} onClick={print}>
      <Printer size={16} aria-hidden /> {children}
    </button>
  );
}
