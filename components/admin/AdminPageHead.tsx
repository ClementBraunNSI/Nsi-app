import type { ReactNode } from "react";

/**
 * En-tête commun des pages de l'admin : le titre, une phrase, les boutons à droite.
 * La rubrique se lit dans les onglets au-dessus et la classe dans la barre du haut : pas de surtitre.
 */
export function AdminPageHead({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="admin-page-head">
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="admin-head-actions">{actions}</div> : null}
    </header>
  );
}

/** Ce que la classe de la barre du haut cache : « 3 autres pour d'autres classes ». */
export function AdminHiddenNote({ count, what = "autre" }: { count: number; what?: string }) {
  if (count <= 0) return null;
  return (
    <p className="admin-hidden-note">
      {count} {what}
      {count > 1 ? "s" : ""} pour d&apos;autres classes, visible{count > 1 ? "s" : ""} avec « Toutes ».
    </p>
  );
}
