"use client";

import { useId, type FormEvent, type ReactNode } from "react";
import Link from "@/components/Lien";
import Renard from "./Renard";
import styles from "./Enquete.module.css";

type AccusationFormProps = {
  answer: string;
  onAnswer: (value: string) => void;
  onAccuse: () => void;
  checking: boolean;
  /** Phrase affichée après une accusation à tort. */
  wrong: string | null;
};

/** Nom du coupable, toujours visible sous le dossier. */
export function AccusationForm({ answer, onAnswer, onAccuse, checking, wrong }: AccusationFormProps) {
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (answer.trim() && !checking) onAccuse();
  };
  return (
    <form className={styles.accusation} onSubmit={submit}>
      <label htmlFor={id}>Nom du coupable</label>
      <div>
        <input id={id} value={answer} onChange={(event) => onAnswer(event.target.value)} autoComplete="off" aria-invalid={wrong !== null} aria-describedby={wrong ? `${id}-non` : undefined} />
        <button type="submit" className={answer.trim() ? styles.pret : undefined} aria-disabled={checking || !answer.trim()}>
          {checking ? "Vérification…" : "Accuser"}
        </button>
      </div>
      {wrong && <p id={`${id}-non`} role="alert">{wrong}</p>}
    </form>
  );
}

type VerdictProps = {
  slug: string;
  /** Le coupable est trouvé, mais l'enquête continue. */
  twist?: boolean;
  title: string;
  children: ReactNode;
  action: { label: string; title?: string; href?: string; go?: () => void };
};

/** Coupable démasqué : le renard de l'enquête et l'explication, qui défile si elle est longue, puis la suite, toujours visible. */
export function Verdict({ slug, twist, title, children, action }: VerdictProps) {
  return (
    <div className={`${styles.verdict}${twist ? ` ${styles.rebond}` : ""}`} role="status">
      <div>
        <Renard slug={slug} pose={twist ? "pensif" : "joyeux"} className={styles.renard} />
        <h2>{title}</h2>
        {children}
      </div>
      {action.href ? (
        <Link href={action.href} className="fiche-bouton is-fort" title={action.title}>{action.label}</Link>
      ) : (
        <button type="button" className="fiche-bouton is-fort" onClick={action.go}>{action.label}</button>
      )}
    </div>
  );
}
