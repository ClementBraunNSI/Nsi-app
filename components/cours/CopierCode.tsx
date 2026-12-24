"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copie le code affiché sous ce bouton. */
export default function CopierCode() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (button: HTMLButtonElement) => {
    const code = button.closest(".cours-code")?.querySelector("pre")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code.replace(/\n$/, ""));
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Presse-papiers refusé par le navigateur : le code reste sélectionnable à la souris.
    }
  };

  return (
    <button type="button" onClick={(event) => void copy(event.currentTarget)}>
      {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      <span aria-live="polite">{copied ? "Copié" : "Copier"}</span>
    </button>
  );
}
