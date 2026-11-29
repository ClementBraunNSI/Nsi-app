"use client";

import { useEffect, useRef, useState } from "react";
import { Code2, ImageIcon, Loader2, Paperclip } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  IMAGE_ACCEPT,
  IMAGE_ERRORS,
  MAX_CAPTION_LENGTH,
  MAX_CODE_LENGTH,
  MESSAGE_IMAGE_BUCKET,
  buildImagePath,
  normalizeCode,
  validateImageFile,
} from "@/lib/message-attachments";
import type { SendResult, SentMessage } from "@/app/actions/messaging";
import { MessageDialog } from "@/components/messaging/MessageDialog";
import { MessageCodeEditor } from "@/components/messaging/MessageCodeEditor";

const SEND_ERRORS: Record<string, string> = {
  empty: "Le code est vide.",
  too_long: `Le texte dépasse la longueur autorisée (code : ${MAX_CODE_LENGTH} caractères, légende : ${MAX_CAPTION_LENGTH}).`,
  missing_file: "L'image n'a pas été retrouvée après l'envoi.",
  forbidden: "Envoi non autorisé.",
  no_teacher: "Aucun enseignant à qui écrire.",
};

type Props = {
  /** Élève de la conversation : les images sont rangées dans son dossier. */
  studentId: string;
  disabled?: boolean;
  sendCode: (code: string) => Promise<SendResult>;
  sendImage: (path: string, caption: string) => Promise<SendResult>;
  onSent: (message: SentMessage) => void;
};

type Step = "choice" | "code" | "image";

/** Trombone de la barre de saisie : envoyer du code (mini-éditeur) ou une image. */
export function AttachmentButton({ studentId, disabled = false, sendCode, sendImage, onSent }: Props) {
  const [step, setStep] = useState<Step | null>(null);
  const [code, setCode] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const close = () => {
    if (busy) return;
    setStep(null);
    setError(null);
    setFile(null);
    setCaption("");
  };

  const pickImage = () => {
    setError(null);
    input.current?.click();
  };

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0];
    event.target.value = "";
    if (!next) return;
    const check = await validateImageFile(next);
    if (!check.ok) {
      // L'image déjà choisie (s'il y en a une) reste affichée avec le message d'erreur.
      setError(IMAGE_ERRORS[check.error]);
      return;
    }
    setError(null);
    setFile(next);
    setStep("image");
  };

  const submitCode = async () => {
    const check = normalizeCode(code);
    if (!check.ok) {
      setError(SEND_ERRORS[check.error]);
      return;
    }
    setBusy(true);
    setError(null);
    const result = await sendCode(check.code);
    setBusy(false);
    if (result.error || !result.message) {
      setError(SEND_ERRORS[result.error || ""] || "Le code n'a pas pu être envoyé.");
      return;
    }
    onSent(result.message);
    setCode("");
    setStep(null);
  };

  const submitImage = async () => {
    if (!file) return;
    const check = await validateImageFile(file);
    if (!check.ok) {
      setError(IMAGE_ERRORS[check.error]);
      return;
    }
    setBusy(true);
    setError(null);
    const path = buildImagePath(studentId, crypto.randomUUID(), check.ext);
    const bucket = supabase.storage.from(MESSAGE_IMAGE_BUCKET);
    const upload = await bucket.upload(path, file, { contentType: check.mime, upsert: false, cacheControl: "3600" });
    if (upload.error) {
      setBusy(false);
      setError("L'image n'a pas pu être envoyée.");
      return;
    }
    const result = await sendImage(path, caption.trim());
    setBusy(false);
    if (result.error || !result.message) {
      await bucket.remove([path]);
      setError(SEND_ERRORS[result.error || ""] || "L'image n'a pas pu être envoyée.");
      return;
    }
    onSent(result.message);
    setFile(null);
    setCaption("");
    setStep(null);
  };

  const choiceClass =
    "flex w-full items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-left hover:border-orange-400 hover:bg-orange-50/60 dark:hover:bg-orange-500/10 focus:outline-none focus:ring-2 focus:ring-[var(--ring)]";
  const primary =
    "inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50";
  const secondary = "rounded-xl px-4 py-2 text-sm font-semibold text-[var(--muted)] hover:bg-[var(--surface-2)]";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setStep("choice");
        }}
        disabled={disabled}
        className="self-center shrink-0 rounded-xl p-2 text-[var(--muted)] hover:text-orange-500 hover:bg-[var(--surface-2)] disabled:opacity-50"
        aria-label="Joindre du code ou une image"
        title="Joindre du code ou une image"
        aria-haspopup="dialog"
      >
        <Paperclip size={18} />
      </button>
      <input ref={input} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={onFile} tabIndex={-1} aria-hidden />

      {step === "choice" && (
        <MessageDialog title="Joindre au message" onClose={close} width="max-w-sm">
          <div className="space-y-2">
            <button type="button" className={choiceClass} onClick={pickImage} data-autofocus>
              <ImageIcon size={20} className="text-orange-500 shrink-0" />
              <span>
                <span className="block font-semibold text-sm">Envoyer une image</span>
                <span className="block text-xs text-[var(--muted)]">Capture d&apos;écran ou photo, PNG, JPEG ou WebP, 5 Mo au plus</span>
              </span>
            </button>
            <button type="button" className={choiceClass} onClick={() => setStep("code")}>
              <Code2 size={20} className="text-orange-500 shrink-0" />
              <span>
                <span className="block font-semibold text-sm">Envoyer du code</span>
                <span className="block text-xs text-[var(--muted)]">Éditeur Python, sans exécution</span>
              </span>
            </button>
          </div>
          {error && (
            <p className="text-xs text-red-600 mt-3" role="alert">
              {error}
            </p>
          )}
        </MessageDialog>
      )}

      {step === "code" && (
        <MessageDialog title="Envoyer du code" onClose={close} width="max-w-3xl">
          <MessageCodeEditor value={code} onChange={setCode} />
          <p className="text-xs text-[var(--muted)] mt-2">
            {code.length} / {MAX_CODE_LENGTH} caractères. Le code n&apos;est pas exécuté.
          </p>
          {error && (
            <p className="text-xs text-red-600 mt-2" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" className={secondary} onClick={() => setStep("choice")} disabled={busy}>
              Retour
            </button>
            <button type="button" className={primary} onClick={submitCode} disabled={busy || code.trim().length === 0}>
              {busy && <Loader2 size={14} className="animate-spin" />}
              Envoyer le code
            </button>
          </div>
        </MessageDialog>
      )}

      {step === "image" && file && (
        <MessageDialog title="Envoyer une image" onClose={close} width="max-w-lg">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Aperçu de l'image à envoyer" className="block mx-auto max-h-72 max-w-full rounded-lg border border-[var(--border)] object-contain" />
          )}
          <p className="text-xs text-[var(--muted)] mt-2 truncate">
            {file.name}, {formatSize(file.size)}
          </p>
          <label className="block text-xs font-semibold mt-3 mb-1" htmlFor="message-image-caption">
            Légende (facultative)
          </label>
          <input
            id="message-image-caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                submitImage();
              }
            }}
            maxLength={MAX_CAPTION_LENGTH}
            placeholder="Par exemple : erreur à la ligne 12"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
          {error && (
            <p className="text-xs text-red-600 mt-2" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" className={secondary} onClick={pickImage} disabled={busy}>
              Changer d&apos;image
            </button>
            <button type="button" className={primary} onClick={submitImage} disabled={busy} data-autofocus>
              {busy && <Loader2 size={14} className="animate-spin" />}
              Envoyer l&apos;image
            </button>
          </div>
        </MessageDialog>
      )}
    </>
  );
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}
