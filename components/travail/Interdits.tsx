import { Ban } from "lucide-react";

/** « Interdit dans ce niveau : for, while » ; rien sans mot interdit. */
export function mentionInterdits(mots: string[] | undefined, aNiveaux: boolean) {
  if (!mots?.length) return undefined;
  return (
    <>
      <Ban size={15} aria-hidden="true" /> Interdit dans {aNiveaux ? "ce niveau" : "cet exercice"} :{" "}
      {mots.map((mot, rang) => <span key={mot}>{rang > 0 ? ", " : ""}<code>{mot}</code></span>)}
    </>
  );
}
