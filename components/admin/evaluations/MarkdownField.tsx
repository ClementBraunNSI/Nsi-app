"use client";

import { useRef, useState } from "react";
import { Eye, FileUp } from "lucide-react";
import { DsMarkdown } from "@/components/ds/DsMarkdown";
import { DS_MAX_MARKDOWN as MAX_MARKDOWN } from "@/lib/ds-corrections";

/** Texte Markdown : import d'un fichier .md ou collage, avec un aperçu au rendu des cours. */
export function MarkdownField({
  label,
  value,
  onChange,
  onFile,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Dernière retouche du texte importé, avant qu'il remplisse le champ. */
  onFile?: (text: string) => string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    if (file.size > MAX_MARKDOWN * 4) {
      setFileError("Fichier trop lourd.");
      return;
    }
    const text = (await file.text()).replace(/\r\n?/g, "\n");
    if (text.length > MAX_MARKDOWN) {
      setFileError("Le fichier dépasse 200 000 caractères.");
      return;
    }
    if (value.trim() && !window.confirm(`Remplacer le texte actuel (${label.toLowerCase()}) par le contenu de « ${file.name} » ?`)) return;
    onChange(onFile ? onFile(text) : text);
    setFileName(file.name);
  };

  return (
    <fieldset className="ds-md-field">
      <legend>{label} (Markdown)</legend>
      <div className="ds-md-tools">
        <button type="button" className="adm-eval-secondary" onClick={() => fileRef.current?.click()}>
          <FileUp size={15} aria-hidden /> Importer un fichier .md
        </button>
        <button type="button" className="adm-eval-secondary" aria-pressed={preview} onClick={() => setPreview((on) => !on)} disabled={!value.trim()}>
          <Eye size={15} aria-hidden /> {preview ? "Revenir au texte" : "Aperçu"}
        </button>
        <span className="admin-subtle">
          {fileName ? `${fileName} · ` : ""}
          {value.length.toLocaleString("fr-FR")} caractère{value.length > 1 ? "s" : ""}
        </span>
        <input
          ref={fileRef}
          type="file"
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          hidden
          onChange={(event) => {
            void importFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {preview && value.trim() ? (
        <div className="ds-md-preview">
          <DsMarkdown source={value} />
        </div>
      ) : (
        <textarea
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setFileName(null);
          }}
          rows={12}
          maxLength={MAX_MARKDOWN}
          spellCheck={false}
          className="ds-md-input"
          aria-label={`${label} en Markdown`}
          placeholder={`${label} : coller le Markdown ici ou importer un fichier .md.`}
        />
      )}
      {fileError ? <p className="adm-eval-error">{fileError}</p> : null}
    </fieldset>
  );
}
