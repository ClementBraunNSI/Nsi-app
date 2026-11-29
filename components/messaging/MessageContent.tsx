"use client";

import { useMemo, useState } from "react";
import { Check, Copy, ImageOff } from "lucide-react";
import { tokenizePython, type CodeToken, type MessageKind } from "@/lib/message-attachments";
import { MessageDialog } from "@/components/messaging/MessageDialog";

const TOKEN_CLASS: Record<CodeToken["type"], string> = {
  keyword: "text-orange-400 font-semibold",
  builtin: "text-sky-300",
  string: "text-orange-200",
  comment: "text-neutral-500 italic",
  number: "text-orange-300",
  plain: "",
};

type Props = {
  kind: MessageKind;
  body: string;
  imageUrl?: string | null;
  /** Message envoyé par la personne qui lit : bulle orange, texte blanc. */
  mine?: boolean;
};

/** Contenu d'un message : texte, bloc de code ou vignette d'image. */
export function MessageContent({ kind, body, imageUrl, mine = false }: Props) {
  if (kind === "code") return <CodeMessage code={body} />;
  if (kind === "image") return <ImageMessage url={imageUrl || null} caption={body} mine={mine} />;
  return <p className="whitespace-pre-wrap break-words">{body}</p>;
}

function CodeMessage({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const lines = useMemo(() => splitLines(tokenizePython(code)), [code]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="message-code rounded-xl overflow-hidden bg-[#1e1e1e] text-slate-100 border border-black/20 text-left">
      <div className="flex items-center justify-between gap-2 px-3 py-1 bg-[#252526] text-[11px] text-slate-400 font-mono">
        <span>Python</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
          aria-label={copied ? "Code copié" : "Copier le code"}
        >
          {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          {copied ? "Copié" : "Copier"}
        </button>
      </div>
      <pre className="max-h-80 overflow-auto py-2 text-[12.5px] leading-5 font-mono">
        <code className="grid grid-cols-[auto_1fr]">
          {lines.map((line, index) => (
            <span key={index} className="contents">
              <span className="select-none text-right pr-3 pl-2 text-neutral-600" aria-hidden>
                {index + 1}
              </span>
              <span className="pr-3 whitespace-pre">
                {line.length === 0
                  ? "​"
                  : line.map((token, position) =>
                      token.type === "plain" ? (
                        token.text
                      ) : (
                        <span key={position} className={TOKEN_CLASS[token.type]}>
                          {token.text}
                        </span>
                      ),
                    )}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/** Découpe les jetons ligne par ligne (une chaîne sur plusieurs lignes est coupée en morceaux). */
function splitLines(tokens: CodeToken[]) {
  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    token.text.split("\n").forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ type: token.type, text: part });
    });
  }
  return lines;
}

function ImageMessage({ url, caption, mine }: { url: string | null; caption: string; mine: boolean }) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  const label = caption || "Image envoyée";

  if (!url || broken) {
    return (
      <p className={`flex items-center gap-1.5 text-xs ${mine ? "text-white/80" : "text-[var(--muted)]"}`}>
        <ImageOff size={14} /> Image indisponible{caption ? ` : ${caption}` : ""}
      </p>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block rounded-lg overflow-hidden border border-black/10 bg-black/5 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
        aria-label={`Agrandir l'image${caption ? ` : ${caption}` : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className="block max-h-40 max-w-full object-contain" onError={() => setBroken(true)} />
      </button>
      {caption && <p className="whitespace-pre-wrap break-words">{caption}</p>}
      {open && (
        <MessageDialog title={label} onClose={() => setOpen(false)} bare>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className="max-w-[95vw] max-h-[82vh] object-contain rounded-lg bg-white" />
        </MessageDialog>
      )}
    </div>
  );
}
