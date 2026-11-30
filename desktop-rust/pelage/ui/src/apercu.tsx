// Aperçu de la page, dans un cadre. Aucun JavaScript de la page ne peut y tourner : la règle de sécurité
// `script-src 'none'` est placée en tête de la page (projet.ts, `pageApercu`), avant tout ce qu'elle contient, et
// bloque balises <script>, attributs onclick et liens « javascript: ». Le cadre autorise les scripts pour une seule
// raison : WebKit ne transmet pas les clics d'un cadre sans scripts, pas même à l'interface, qui doit pourtant
// intercepter les liens. Sans `allow-forms` ni `allow-popups`, la page ne peut ni envoyer de formulaire ni ouvrir
// de fenêtre ; `allow-same-origin` laisse l'interface lire le défilement et suivre les clics.
//
// Deux cadres se relaient : la nouvelle version se charge dans le cadre caché, qui prend la place de l'autre une
// fois prêt, défilement compris. La page ne clignote pas pendant la frappe.
import { useEffect, useRef } from 'react';

type Props = {
  /** Page complète à afficher (projet.ts, `pageApercu`). */
  page: string;
  /** Lien cliqué (hors ancres « # », suivies dans la page). */
  onLink?: (href: string) => void;
  /** Largeur simulée de l'écran, en pixels ; `null` : toute la place. */
  largeur?: number | null;
  className?: string;
  /** Délai avant d'afficher une nouvelle version, en ms (le temps de finir un mot). */
  delai?: number;
};

const ATTRIBUTS = { sandbox: 'allow-scripts allow-same-origin', referrerPolicy: 'no-referrer' as const };

export function Apercu({ page, onLink, largeur = null, className = '', delai = 140 }: Props) {
  const cadres = [useRef<HTMLIFrameElement>(null), useRef<HTMLIFrameElement>(null)];
  const visible = useRef(0);
  const generation = useRef(0);
  const premier = useRef(true);
  const lienRef = useRef(onLink);
  lienRef.current = onLink;

  useEffect(() => {
    const charger = () => {
      const numero = (generation.current += 1);
      const actuel = cadres[visible.current].current;
      const suivant = cadres[1 - visible.current].current;
      if (!actuel || !suivant) return;
      let x = 0;
      let y = 0;
      try {
        x = actuel.contentWindow?.scrollX ?? 0;
        y = actuel.contentWindow?.scrollY ?? 0;
      } catch {
        // Cadre pas encore chargé.
      }
      suivant.onload = () => {
        // Chargement d'une version dépassée, ou de la page vide du cadre (about:blank) : ignoré.
        if (numero !== generation.current || suivant.contentDocument?.URL !== 'about:srcdoc') return;
        const doc = suivant.contentDocument;
        if (doc) {
          suivant.contentWindow?.scrollTo(x, y);
          doc.addEventListener('click', (event) => suivreLien(event, doc), true);
        }
        suivant.classList.add('visible');
        actuel.classList.remove('visible');
        visible.current = 1 - visible.current;
      };
      suivant.srcdoc = page;
    };
    if (premier.current) {
      premier.current = false;
      charger();
      return;
    }
    const minuterie = window.setTimeout(charger, delai);
    return () => window.clearTimeout(minuterie);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const suivreLien = (event: MouseEvent, doc: Document) => {
    const cible = event.target as Element | null;
    const lien = cible && typeof cible.closest === 'function' ? cible.closest('a[href], area[href]') : null;
    if (!lien) return;
    event.preventDefault();
    const href = (lien.getAttribute('href') ?? '').trim();
    if (href.startsWith('#')) {
      const nom = decodeURIComponent(href.slice(1));
      const vise = nom ? (doc.getElementById(nom) ?? doc.getElementsByName(nom)[0]) : null;
      if (vise) vise.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (!nom || nom === 'top') doc.defaultView?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    lienRef.current?.(href);
  };

  return (
    <div className={`apercu-cadres ${largeur ? 'simule' : ''} ${className}`}>
      <div className="apercu-ecran" style={largeur ? { width: largeur } : undefined}>
        <iframe ref={cadres[0]} className="visible" title="Aperçu de la page" {...ATTRIBUTS} />
        <iframe ref={cadres[1]} title="Aperçu de la page (version suivante)" aria-hidden="true" tabIndex={-1} {...ATTRIBUTS} />
      </div>
    </div>
  );
}
