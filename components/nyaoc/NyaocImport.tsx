"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { importNyaocEdition } from "@/app/actions/nyaoc";

/** Envoi du fichier d'édition (edition_site.json), préparé hors du dépôt avec exporter_site.py. */
export default function NyaocImport() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ good: boolean; text: string; errors?: string[] } | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setMessage(null);
    const result = await importNyaocEdition(await file.text());
    setBusy(false);
    if (result.ok) {
      setMessage({ good: true, text: `Édition ${result.year} enregistrée : ${result.days} énoncés.` });
      router.refresh();
    } else {
      setMessage({ good: false, text: result.error, errors: "errors" in result ? result.errors : undefined });
    }
  }

  return (
    <div className="grid gap-3">
      <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-90">
        <Upload size={16} aria-hidden />
        {busy ? "Envoi…" : "Importer edition_site.json"}
        <input type="file" accept="application/json,.json" className="sr-only" onChange={onFile} disabled={busy} />
      </label>
      {message ? (
        <div role="status" className={`text-sm font-medium ${message.good ? "text-green-700" : "text-red-700"}`}>
          {message.text}
          {message.errors?.length ? (
            <ul className="mt-1 list-disc pl-5 font-normal">
              {message.errors.slice(0, 12).map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
