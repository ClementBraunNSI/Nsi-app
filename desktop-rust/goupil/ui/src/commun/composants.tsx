// Petits composants partagés par Parchemin et Lanterne : palette de couleurs, menu déroulant, fenêtre de saisie.

import { useEffect, useRef, useState, type ReactNode } from 'react';

export const COULEURS_TEXTE = ['#14110e', '#5c564e', '#b91c1c', '#c2410c', '#a16207', '#15803d', '#0f766e', '#1d4ed8', '#6d28d9', '#be185d'];
export const COULEURS_FOND = ['#fef08a', '#fed7aa', '#fecaca', '#fbcfe8', '#ddd6fe', '#bfdbfe', '#a5f3fc', '#bbf7d0', '#e7e5e4', '#fde7d4'];

/** Ferme au clic en dehors de `boite` (et de son bouton, le parent) ou à la touche Échap. */
export function useFermeture(boite: React.RefObject<HTMLElement | null>, fermer: () => void, parent = true) {
  useEffect(() => {
    const dehors = (event: MouseEvent) => {
      const zone = parent ? boite.current?.parentElement : boite.current;
      if (zone && !zone.contains(event.target as Node)) fermer();
    };
    const touche = (event: KeyboardEvent) => event.key === 'Escape' && fermer();
    window.addEventListener('mousedown', dehors);
    window.addEventListener('keydown', touche);
    return () => {
      window.removeEventListener('mousedown', dehors);
      window.removeEventListener('keydown', touche);
    };
  }, [boite, fermer, parent]);
}

export function Palette({ couleurs, choisir, fermer, aucune = 'Aucune' }: { couleurs: string[]; choisir: (c: string | null) => void; fermer: () => void; aucune?: string }) {
  const boite = useRef<HTMLDivElement>(null);
  useFermeture(boite, fermer);
  return (
    <div className="palette" role="dialog" aria-label="Couleurs" ref={boite} onMouseDown={(event) => event.preventDefault()}>
      {couleurs.map((c) => (
        <button type="button" key={c} className="pastille-couleur" style={{ background: c }} onClick={() => choisir(c)} aria-label={c} />
      ))}
      <button type="button" className="discret aucune" onClick={() => choisir(null)}>
        {aucune}
      </button>
    </div>
  );
}

export function MenuSimple({ children, fermer, gauche = false }: { children: ReactNode; fermer: () => void; gauche?: boolean }) {
  const boite = useRef<HTMLDivElement>(null);
  useFermeture(boite, fermer);
  return (
    <div className={`menu${gauche ? ' a-gauche' : ''}`} ref={boite} role="menu" onClick={(event) => (event.target as HTMLElement).closest('button') && fermer()}>
      {children}
    </div>
  );
}

/** Petite fenêtre de saisie (adresse d'un lien…) : `window.prompt` n'existe pas dans la fenêtre de l'application. */
export function Saisie({
  titre,
  valeur,
  aide,
  valider,
  retirer,
  fermer,
}: {
  titre: string;
  valeur: string;
  aide?: string;
  valider: (texte: string) => void;
  retirer?: () => void;
  fermer: () => void;
}) {
  const [texte, setTexte] = useState(valeur);
  const boite = useRef<HTMLFormElement>(null);
  useFermeture(boite, fermer);
  return (
    <form
      className="saisie-flottante"
      ref={boite}
      onSubmit={(event) => {
        event.preventDefault();
        valider(texte.trim());
      }}
    >
      <label>
        {titre}
        <input autoFocus value={texte} onChange={(event) => setTexte(event.target.value)} placeholder="https://…" />
      </label>
      {aide ? <p className="discret petit">{aide}</p> : null}
      <div className="actions-saisie">
        {retirer ? (
          <button type="button" className="discret" onClick={retirer}>
            Retirer le lien
          </button>
        ) : null}
        <button type="submit" className="primaire">
          Valider
        </button>
      </div>
    </form>
  );
}
