"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Copy, Download, FileCode2, Send } from "lucide-react";
import { Button } from "@/components/ui";
import { getNyaocData, submitNyaocAnswer } from "@/app/actions/nyaoc";
import { secondsBeforeRetry, type NyaocNiveau } from "@/lib/nyaoc";
import styles from "./Nyaoc.module.css";

type Props = {
  niveau: NyaocNiveau;
  day: number;
  solved: boolean;
  lastWrongAt: string | null;
  teacher: boolean;
};

/** Données personnelles du jour (à copier en tête du programme) et réponse à saisir. */
export default function NyaocDayWork({ niveau, day, solved: solvedAtStart, lastWrongAt, teacher }: Props) {
  const [data, setData] = useState<{ text: string; fileName: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState(false);
  const [solved, setSolved] = useState(solvedAtStart);
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);
  const [wait, setWait] = useState(() => secondsBeforeRetry(lastWrongAt));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function loadData() {
    setLoading(true);
    setMessage(null);
    const result = await getNyaocData(niveau, day);
    setLoading(false);
    if (!result.ok) {
      setMessage({ good: false, text: result.error });
      return;
    }
    setData({ text: result.data, fileName: result.fileName });
  }

  function download() {
    if (!data) return;
    const url = URL.createObjectURL(new Blob([data.text], { type: "text/x-python;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = data.fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function copy() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage({ good: false, text: "Copie impossible : utiliser le bouton Télécharger." });
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!answer.trim() || sending || wait > 0) return;
    setSending(true);
    const result = await submitNyaocAnswer(niveau, day, answer);
    setSending(false);
    if (!result.ok) {
      setMessage({ good: false, text: result.error });
      return;
    }
    if (result.expected !== undefined) {
      setMessage({
        good: result.correct,
        text: `${result.correct ? "Réponse juste" : "Réponse fausse"} pour la graine d'exemple. Réponse attendue : ${result.expected}`,
      });
      return;
    }
    if (result.correct) {
      setSolved(true);
      setMessage({ good: true, text: result.alreadySolved ? "Ce jour était déjà résolu." : "Réponse juste : une étoile de plus pour l'équipage." });
      return;
    }
    setWait(result.waitSeconds);
    setMessage({ good: false, text: "Ce n'est pas la bonne réponse. Vérifier le programme sur les exemples de l'énoncé, puis réessayer." });
  }

  return (
    <div className={styles.work}>
      {teacher ? (
        <p className={styles.message}>Compte enseignant : données de la graine d'exemple 2027, rien n'est enregistré.</p>
      ) : null}

      {data ? (
        <>
          <textarea className={styles.dataBox} readOnly value={data.text} aria-label="Données du jour" spellCheck={false} />
          <div className={styles.row}>
            <Button type="button" variant="ghost" size="sm" onClick={download}>
              <Download size={15} aria-hidden /> Télécharger {data.fileName}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={copy}>
              <Copy size={15} aria-hidden /> {copied ? "Copié" : "Copier"}
            </Button>
          </div>
        </>
      ) : (
        <div className={styles.row}>
          <Button type="button" variant="secondary" onClick={loadData} disabled={loading}>
            <FileCode2 size={16} aria-hidden /> {loading ? "Préparation des données…" : "Obtenir mes données"}
          </Button>
          <span className={styles.message}>Les données sont propres à chaque élève.</span>
        </div>
      )}

      {solved && !teacher ? (
        <p className={styles.solved}>Jour résolu. Les jours suivants s'ouvrent chaque matin à 7 h.</p>
      ) : (
        <form className={styles.row} onSubmit={send}>
          <label className="sr-only" htmlFor={`reponse-${niveau}-${day}`}>
            Réponse du jour
          </label>
          <input
            id={`reponse-${niveau}-${day}`}
            className={styles.input}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Réponse du jour"
            autoComplete="off"
            maxLength={200}
          />
          <Button type="submit" disabled={sending || wait > 0 || !answer.trim()}>
            <Send size={15} aria-hidden /> {wait > 0 ? `Attendre ${wait} s` : sending ? "Vérification…" : "Valider"}
          </Button>
        </form>
      )}

      {message ? (
        <p className={`${styles.message} ${message.good ? styles.isGood : styles.isBad}`} role="status">
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
