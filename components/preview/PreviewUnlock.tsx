"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { KeyRound, Loader2 } from "lucide-react";
import { unlockPreview } from "@/app/actions/preview";

/** Formulaire du code d'aperçu : la vérification a lieu sur le serveur, rien n'est comparé dans le navigateur. */
export default function PreviewUnlock() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!code.trim() || pending) return;
    setError(false);
    startTransition(async () => {
      const { ok } = await unlockPreview(code);
      if (ok) {
        setCode("");
        router.refresh();
      } else {
        setError(true);
      }
    });
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <div className="relative mb-6 h-32 w-32">
        <Image src="/images/fox_1.png" alt="" fill className="object-contain" sizes="128px" priority />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Espace réservé</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--fg)]">Parcours en préparation</h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
        Cet espace est réservé à l&apos;équipe enseignante. Saisir le code d&apos;accès pour l&apos;ouvrir dans ce navigateur.
      </p>
      <form onSubmit={submit} className="mt-6 flex w-full flex-col gap-3">
        <label className="sr-only" htmlFor="code-apercu">Code d&apos;accès</label>
        <input
          id="code-apercu"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={code}
          onChange={(event) => { setCode(event.target.value); setError(false); }}
          placeholder="Code d'accès"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-center text-[var(--fg)] outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={pending || !code.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-50"
        >
          {pending ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
          Ouvrir
        </button>
        <p role="status" className="min-h-5 text-sm text-red-600">{error ? "Code incorrect." : ""}</p>
      </form>
    </div>
  );
}
