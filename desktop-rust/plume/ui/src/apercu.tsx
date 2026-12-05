// Rendu affiché, mis à jour partie par partie : seules les parties du texte modifiées depuis le dernier rendu sont
// remplacées dans la page. Le reste du document (images, blocs de code colorés, formules et schémas dessinés) ne
// bouge pas, et la frappe reste fluide dans un long document.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { renderParts, type CacheRendu, type Partie } from './render';

type Theme = 'clair' | 'sombre';
type Affichee = { cle: string; noeuds: ChildNode[] };

// Monaco colore les blocs de code. Il se charge à part (voir App) : les couleurs arrivent quand il est prêt.
const editeur = () => import('./editor');

// Formules (KaTeX) et schémas (Mermaid) : dessinés à part, chargés seulement si le texte en contient.
const schemas = () => import('./schemas');

function colorer(racine: HTMLElement, theme: Theme, tout: boolean) {
  const blocs = racine.querySelectorAll<HTMLElement>(`pre > code[class*="language-"]:not(.language-mermaid)${tout ? '' : ':not(.colore)'}`);
  if (blocs.length) void editeur().then((module) => module.colorCodeBlocks(blocs, theme));
  if (racine.querySelector('.formule:not(.rendue), .schema')) void schemas().then((module) => module.dessinerTout(racine, theme));
}

/** Remplace dans `racine` les parties qui ont changé, en gardant les nœuds des parties identiques au début et à la fin. */
function remplacer(racine: HTMLElement, avant: Affichee[], parties: Partie[]): Affichee[] {
  let debut = 0;
  while (debut < avant.length && debut < parties.length && avant[debut].cle === parties[debut].cle) debut += 1;
  let fin = 0;
  while (
    fin < avant.length - debut &&
    fin < parties.length - debut &&
    avant[avant.length - 1 - fin].cle === parties[parties.length - 1 - fin].cle
  ) {
    fin += 1;
  }
  for (const partie of avant.slice(debut, avant.length - fin)) for (const noeud of partie.noeuds) noeud.remove();
  const repere = avant.slice(avant.length - fin).find((partie) => partie.noeuds.length)?.noeuds[0] ?? null;
  const modele = document.createElement('template');
  const nouvelles = parties.slice(debut, parties.length - fin).map((partie) => {
    modele.innerHTML = partie.html;
    const noeuds = Array.from(modele.content.childNodes);
    racine.insertBefore(modele.content, repere);
    return { cle: partie.cle, noeuds };
  });
  return [...avant.slice(0, debut), ...nouvelles, ...avant.slice(avant.length - fin)];
}

type Props = {
  source: string;
  /** Adresse d'une image du texte ; une autre fonction relance le rendu de tout le document. */
  image: (src: string) => string;
  theme: Theme;
  className?: string;
  onClick?: (event: React.MouseEvent) => void;
};

export function Apercu({ source, image, theme, className = 'apercu', onClick }: Props) {
  const racine = useRef<HTMLElement>(null);
  const affichees = useRef<Affichee[]>([]);
  const cache = useRef<{ image: Props['image']; contenu: CacheRendu } | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const themeColore = useRef(theme);

  useLayoutEffect(() => {
    const zone = racine.current;
    if (!zone) return;
    const rendre = () => {
      // Autre dossier d'images (document enregistré ailleurs) : tout le rendu est refait.
      if (cache.current && cache.current.image !== image) {
        zone.replaceChildren();
        affichees.current = [];
        cache.current = null;
      }
      const rendu = renderParts(source, image, cache.current?.contenu);
      cache.current = { image, contenu: rendu.cache };
      affichees.current = remplacer(zone, affichees.current, rendu.parties);
      colorer(zone, themeRef.current, false);
    };
    // Premier rendu avant l'affichage de la page, les suivants peu après la frappe.
    if (!affichees.current.length) {
      rendre();
      return;
    }
    const minuterie = window.setTimeout(rendre, 70);
    return () => window.clearTimeout(minuterie);
  }, [source, image]);

  // Les couleurs des blocs de code (thème de Monaco) et des schémas dépendent du thème : tout est recoloré quand il change.
  useEffect(() => {
    if (!racine.current || themeColore.current === theme) return;
    themeColore.current = theme;
    colorer(racine.current, theme, true);
  }, [theme]);

  return <article className={className} ref={racine} onClick={onClick} />;
}
