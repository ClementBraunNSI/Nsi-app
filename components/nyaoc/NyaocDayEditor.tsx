"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Eye, PenLine, Save } from "lucide-react";
import { exportNyaocEdition, saveNyaocDay, type NyaocEditorDay } from "@/app/actions/nyaoc";
import { DsMarkdown } from "@/components/ds/DsMarkdown";
import { NYAOC_DAYS, NYAOC_LABELS, NYAOC_NIVEAUX, type NyaocNiveau } from "@/lib/nyaoc";

const FIELD = "rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--fg)]";

/**
 * Ajout d'un jour depuis l'admin : un titre et l'énoncé markdown de chaque version. Choisir un jour déjà publié
 * reprend ses énoncés pour les corriger. Le fichier edition_site.json à jour se télécharge en dessous.
 */
export default function NyaocDayEditor({ days }: { days: NyaocEditorDay[] }) {
  const router = useRouter();
  const published = useMemo(() => new Set(days.map((entry) => entry.day)), [days]);
  const firstFree = Array.from({ length: NYAOC_DAYS }, (_, index) => index + 1).find((day) => !published.has(day)) ?? NYAOC_DAYS;

  const load = (day: number) => {
    const of = (niveau: NyaocNiveau) => days.find((entry) => entry.day === day && entry.niveau === niveau);
    return {
      title: of("premiere")?.title ?? of("terminale")?.title ?? "",
      premiere: of("premiere")?.statement ?? "",
      terminale: of("terminale")?.statement ?? "",
    };
  };

  const [day, setDay] = useState(firstFree);
  const [draft, setDraft] = useState(() => load(firstFree));
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ good: boolean; text: string; warnings?: string[] } | null>(null);

  function chooseDay(next: number) {
    setDay(next);
    setDraft(load(next));
    setMessage(null);
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    const result = await saveNyaocDay({ day, ...draft });
    setBusy(false);
    if (!result.ok) {
      setMessage({ good: false, text: result.error });
      return;
    }
    const versions = result.saved.map((niveau) => NYAOC_LABELS[niveau]).join(" et ");
    setMessage({ good: true, text: `Jour ${day} enregistré (${versions}).`, warnings: result.warnings });
    router.refresh();
  }

  async function download() {
    const result = await exportNyaocEdition();
    if (!result.ok) {
      setMessage({ good: false, text: result.error });
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([result.json], { type: "application/json" }));
    link.download = "edition_site.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs font-semibold text-[var(--muted)]">
          Jour
          <select value={day} onChange={(event) => chooseDay(Number(event.target.value))} className={FIELD}>
            {Array.from({ length: NYAOC_DAYS }, (_, index) => index + 1).map((value) => (
              <option key={value} value={value}>
                {value} décembre{published.has(value) ? " (publié)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-[16rem] flex-1 gap-1 text-xs font-semibold text-[var(--muted)]">
          Titre du jour
          <input
            value={draft.title}
            maxLength={200}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            placeholder="Diagnostic des modules"
            className={FIELD}
          />
        </label>
        <button type="button" className="admin-btn is-quiet" onClick={() => setPreview(!preview)}>
          {preview ? <PenLine size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
          {preview ? "Modifier" : "Aperçu"}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {NYAOC_NIVEAUX.map((niveau) => (
          <div key={niveau} className="grid min-w-0 content-start gap-1">
            <span className="text-xs font-semibold text-[var(--muted)]">Énoncé {NYAOC_LABELS[niveau]} (markdown)</span>
            {preview ? (
              <div className="min-h-[18rem] overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                {draft[niveau].trim() ? <DsMarkdown source={draft[niveau]} /> : <p className="text-sm text-[var(--subtle)]">Pas d&apos;énoncé.</p>}
              </div>
            ) : (
              <textarea
                value={draft[niveau]}
                maxLength={60000}
                rows={18}
                spellCheck
                onChange={(event) => setDraft({ ...draft, [niveau]: event.target.value })}
                placeholder={"Le " + day + " décembre, …\n\n```python\ndef ma_fonction(x): ...\n```"}
                className={`${FIELD} font-mono leading-relaxed`}
              />
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="admin-btn" onClick={() => void save()} disabled={busy}>
          <Save size={16} aria-hidden />
          {busy ? "Enregistrement…" : `Enregistrer le jour ${day}`}
        </button>
        <button type="button" className="admin-btn is-quiet" onClick={() => void download()}>
          <Download size={16} aria-hidden />
          Télécharger edition_site.json
        </button>
      </div>

      {message ? (
        <div role="status" className={`text-sm font-medium ${message.good ? "text-green-700" : "text-red-700"}`}>
          {message.text}
          {message.warnings?.length ? (
            <ul className="mt-1 list-disc pl-5 font-normal text-[var(--admin-warn)]">
              {message.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <p className="text-xs text-[var(--subtle)]">
        Une version laissée vide n&apos;est pas modifiée. Un jour publié s&apos;ouvre aux élèves le jour même à 7 h. Pour que
        « Vérifier » fonctionne, le générateur et les corrections du jour doivent aussi être dans le moteur : télécharge le
        fichier, complète son moteur, puis réimporte-le au-dessus.
      </p>
    </div>
  );
}
