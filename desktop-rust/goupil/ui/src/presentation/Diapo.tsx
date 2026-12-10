// Dessin d'une diapositive : à sa taille réelle (1280 × 720), réduite ou agrandie par une transformation. Le même
// dessin sert à l'édition, aux miniatures, au diaporama et à l'impression.

import { generateHTML, type JSONContent } from '@tiptap/core';
import type { CSSProperties, ReactNode } from 'react';
import { extensionsRiches } from '../commun/riche';
import { AIDES, couleurTexte, fondDiapo, HAUTEUR, LARGEUR, type Diapo as TDiapo, type Element, type ElementTexte, type Theme } from './modele';

const EXTENSIONS = extensionsRiches('diapo');
const caches = new WeakMap<JSONContent, string>();

/** HTML d'un texte de diapositive (gardé tant que le contenu ne change pas). */
export function htmlTexte(contenu: JSONContent): string {
  let html = caches.get(contenu);
  if (html === undefined) {
    try {
      html = generateHTML(contenu, EXTENSIONS);
    } catch {
      html = '';
    }
    caches.set(contenu, html);
  }
  return html;
}

const estVide = (e: ElementTexte) => !(e.contenu.content ?? []).some((b) => JSON.stringify(b).includes('"text"'));

export const ALIGN: Record<string, CSSProperties['textAlign']> = { gauche: 'left', centre: 'center', droite: 'right' };
export const VERTICAL: Record<string, CSSProperties['justifyContent']> = { haut: 'flex-start', milieu: 'center', bas: 'flex-end' };

/** Style d'une zone de texte : position, police et couleurs du thème. */
export function styleTexte(e: ElementTexte, theme: Theme): CSSProperties {
  return {
    left: e.x,
    top: e.y,
    width: e.l,
    height: e.h,
    fontSize: e.taille,
    color: couleurTexte(e, theme),
    background: e.fond,
    fontFamily: e.role === 'titre' ? theme.policeTitre : theme.police,
    fontWeight: e.role === 'titre' ? 700 : undefined,
    textAlign: ALIGN[e.align ?? 'gauche'],
    justifyContent: VERTICAL[e.vertical ?? 'haut'],
    ['--puce' as string]: theme.accent,
  };
}

export function ElementDessine({ e, theme, aide, enfant }: { e: Element; theme: Theme; aide: boolean; enfant?: ReactNode }) {
  if (e.type === 'image')
    return (
      <div className="element image" style={{ left: e.x, top: e.y, width: e.l, height: e.h }}>
        {e.src ? <img src={e.src} alt="" draggable={false} /> : <div className="image-absente">Image</div>}
      </div>
    );
  if (e.type === 'forme') {
    const style: CSSProperties = { left: e.x, top: e.y, width: e.l, height: e.h };
    return (
      <div className="element forme" style={style}>
        <svg width="100%" height="100%" viewBox={`0 0 ${e.l} ${e.h}`} preserveAspectRatio="none" aria-hidden="true">
          {e.forme === 'ellipse' ? (
            <ellipse cx={e.l / 2} cy={e.h / 2} rx={e.l / 2} ry={e.h / 2} fill={e.couleur} />
          ) : e.forme === 'fleche' ? (
            <path d={`M0 ${e.h * 0.3}H${e.l * 0.65}V0L${e.l} ${e.h / 2}L${e.l * 0.65} ${e.h}V${e.h * 0.7}H0Z`} fill={e.couleur} />
          ) : (
            <rect width={e.l} height={e.h} rx={e.forme === 'arrondi' ? Math.min(e.l, e.h) * 0.18 : 0} fill={e.couleur} />
          )}
        </svg>
      </div>
    );
  }
  const vide = estVide(e);
  return (
    <div className={`element texte role-${e.role}`} style={styleTexte(e, theme)}>
      {enfant ?? (vide ? aide ? <div className="aide-zone">{AIDES[e.role]}</div> : null : <div className="contenu-texte" dangerouslySetInnerHTML={{ __html: htmlTexte(e.contenu) }} />)}
    </div>
  );
}

/** La diapositive entière, à l'échelle `echelle` (1 = 1280 pixels de large). */
export function DiapoDessinee({
  diapo,
  theme,
  echelle,
  aide = false,
  enfants,
  classe = '',
  remplacer,
}: {
  diapo: TDiapo;
  theme: Theme;
  echelle: number;
  aide?: boolean;
  enfants?: ReactNode;
  classe?: string;
  /** Élément dessiné autrement (zone de texte en cours d'écriture). */
  remplacer?: { id: string; contenu: ReactNode };
}) {
  return (
    <div className={`cadre-diapo ${classe}`} style={{ width: LARGEUR * echelle, height: HAUTEUR * echelle }}>
      <div className={`diapo theme-${theme.id}`} style={{ width: LARGEUR, height: HAUTEUR, transform: `scale(${echelle})`, background: fondDiapo(diapo, theme), color: theme.texte, fontFamily: theme.police }}>
        {theme.bandeau && !diapo.fond ? <div className="bandeau-theme" style={{ background: theme.bandeau }} /> : null}
        {diapo.elements.map((e) => (
          <ElementDessine key={e.id} e={e} theme={theme} aide={aide} enfant={remplacer?.id === e.id ? remplacer.contenu : undefined} />
        ))}
        {enfants}
      </div>
    </div>
  );
}
