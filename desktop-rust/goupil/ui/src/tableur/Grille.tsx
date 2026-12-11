// Grille de Boulier : seules les cellules visibles sont dessinées (la feuille compte 52 000 cases). En-têtes de
// colonnes et de lignes fixes, sélection, poignée de recopie, cellules désignées à la souris pendant l'écriture d'une
// formule, graphiques posés sur la feuille. La grille ne modifie rien elle-même : elle prévient Boulier.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { adresse, COLONNES_MAX, lettres, LIGNES_MAX, lirePlage, ordonner, type Position, type Rectangle } from './adresses';
import type { Calcul } from './calcul';
import { HAUTEUR_LIGNE, LARGEUR_COLONNE, type Feuille, type Graphique, type StyleRegle } from './classeur';
import { afficher, estErreur, type Valeur } from './format';
import { jetons } from './formules';
import { GraphiqueSvg } from './Graphique';
import { donneesGraphique } from './operations';

export type Selection = { ancre: Position; fin: Position };
export const rectangleDe = (s: Selection): Rectangle => ordonner({ col1: s.ancre.col, ligne1: s.ancre.ligne, col2: s.fin.col, ligne2: s.fin.ligne });

/** Cellule en cours d'écriture : dans la cellule même, ou dans la barre de formule. */
export type Edition = { position: Position; texte: string; ou: 'cellule' | 'barre' };

const LARGEUR_ENTETE = 46;
const MARGE = 3;

/** Couleurs des références d'une formule en cours d'écriture (comme dans les tableurs habituels). */
export const COULEURS_REFS = ['#2563eb', '#dc2626', '#7c3aed', '#059669', '#d97706', '#db2777'];

/** Plages citées par une formule en cours d'écriture, dans l'ordre du texte. Vide si la formule est illisible. */
export function plagesCitees(texte: string, feuille: string): Array<{ r: Rectangle; debut: number; fin: number }> {
  if (!texte.startsWith('=')) return [];
  let liste;
  try {
    liste = jetons(texte.slice(1));
  } catch {
    return [];
  }
  const sortie: Array<{ r: Rectangle; debut: number; fin: number }> = [];
  for (let i = 0; i < liste.length; i++) {
    const j = liste[i];
    if (j.t !== 'ref') continue;
    if (j.feuille !== null && j.feuille.toLowerCase() !== feuille.toLowerCase()) continue;
    const deux = liste[i + 1];
    const k = liste[i + 2];
    if (deux?.t === 'op' && deux.v === ':' && k?.t === 'ref') {
      sortie.push({ r: ordonner({ col1: j.col, ligne1: j.ligne, col2: k.col, ligne2: k.ligne }), debut: j.debut, fin: k.fin });
      i += 2;
    } else sortie.push({ r: { col1: j.col, ligne1: j.ligne, col2: j.col, ligne2: j.ligne }, debut: j.debut, fin: j.fin });
  }
  return sortie;
}

/** Dernier indice i tel que debuts[i] <= x (recherche dichotomique). */
function indice(debuts: number[], x: number): number {
  let bas = 0;
  let haut = debuts.length - 2;
  while (bas < haut) {
    const milieu = (bas + haut + 1) >> 1;
    if (debuts[milieu] <= x) bas = milieu;
    else haut = milieu - 1;
  }
  return bas;
}

type Glisser =
  | { t: 'selection' }
  | { t: 'pointage' }
  | { t: 'recopie'; source: Rectangle }
  | { t: 'colonnes'; depart: number }
  | { t: 'lignes'; depart: number }
  | { t: 'largeur'; col: number; x0: number; l0: number }
  | { t: 'graphique'; id: string; x0: number; y0: number; gx: number; gy: number; redim: boolean; gl: number; gh: number };

export type Props = {
  feuille: Feuille;
  f: number;
  calcul: Calcul;
  masquees: Set<number>;
  styles: Map<string, StyleRegle>;
  selection: Selection;
  edition: Edition | null;
  /** Références de la formule en cours d'écriture, colorées sur la grille. */
  citees: Array<{ r: Rectangle; debut: number; fin: number }>;
  graphiqueChoisi: string | null;
  /** La grille a le clavier (sinon : barre de formule, boîte de dialogue…). */
  focus: boolean;
  saisieCachee: ReactNode;
  editeurCellule: ReactNode;
  onSelection: (s: Selection) => void;
  /** Clic sur une cellule pendant l'écriture d'une formule : la cellule (ou la plage) entre dans la formule. */
  onPointage: (r: Rectangle, debut: boolean) => boolean;
  onEditer: (position: Position) => void;
  onValider: () => void;
  onRecopie: (source: Rectangle, cible: Rectangle) => void;
  onLargeur: (col: number, largeur: number | null) => void;
  onGraphique: (id: string | null) => void;
  onDeplacerGraphique: (id: string, changement: Partial<Graphique>) => void;
  onFiltre: (col: number, x: number, y: number) => void;
  /** Clic droit ; `position` : la cellule visée, si le clic est sur la feuille (pas sur un en-tête). */
  onMenu: (x: number, y: number, position: Position | null) => void;
};

export function Grille(props: Props) {
  const { feuille, f, calcul, masquees, styles, selection, edition, citees, graphiqueChoisi } = props;
  const defil = useRef<HTMLDivElement>(null);
  const [vue, setVue] = useState({ x: 0, y: 0, l: 800, h: 600 });
  const [glisser, setGlisser] = useState<Glisser | null>(null);
  const [cibleRecopie, setCibleRecopie] = useState<Rectangle | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const cibleRecopieRef = useRef(cibleRecopie);
  cibleRecopieRef.current = cibleRecopie;

  // Positions des colonnes et des lignes (lignes masquées par le filtre : hauteur nulle).
  const gauches = useMemo(() => {
    const t = [0];
    for (let c = 0; c < COLONNES_MAX; c++) t.push(t[c] + (feuille.largeurs[c] ?? LARGEUR_COLONNE));
    return t;
  }, [feuille.largeurs]);
  const hauts = useMemo(() => {
    const t = [0];
    for (let l = 0; l < LIGNES_MAX; l++) t.push(t[l] + (masquees.has(l) ? 0 : HAUTEUR_LIGNE));
    return t;
  }, [masquees]);
  const largeurTotale = gauches[COLONNES_MAX];
  const hauteurTotale = hauts[LIGNES_MAX];

  useLayoutEffect(() => {
    const element = defil.current;
    if (!element) return;
    const mesurer = () => setVue((v) => ({ ...v, l: element.clientWidth, h: element.clientHeight }));
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(element);
    return () => observateur.disconnect();
  }, []);

  const image = useRef(0);
  const onScroll = () => {
    cancelAnimationFrame(image.current);
    image.current = requestAnimationFrame(() => {
      const element = defil.current;
      if (element) setVue((v) => ({ ...v, x: element.scrollLeft, y: element.scrollTop }));
    });
  };

  // La cellule active reste visible quand elle bouge au clavier. Une colonne (ou une ligne) entière choisie ne fait
  // pas défiler jusqu'au bout de la feuille.
  const { col: colFin, ligne: ligneFin } = selection.fin;
  const colonneEntiere = Math.min(selection.ancre.ligne, ligneFin) === 0 && Math.max(selection.ancre.ligne, ligneFin) === LIGNES_MAX - 1;
  const ligneEntiere = Math.min(selection.ancre.col, colFin) === 0 && Math.max(selection.ancre.col, colFin) === COLONNES_MAX - 1;
  useEffect(() => {
    const element = defil.current;
    if (!element) return;
    const x1 = gauches[colFin];
    const x2 = gauches[colFin + 1];
    const y1 = hauts[ligneFin];
    const y2 = hauts[ligneFin + 1];
    if (!ligneEntiere) {
      if (x1 < element.scrollLeft) element.scrollLeft = x1;
      else if (x2 > element.scrollLeft + element.clientWidth) element.scrollLeft = x2 - element.clientWidth;
    }
    if (!colonneEntiere) {
      if (y1 < element.scrollTop) element.scrollTop = y1;
      else if (y2 > element.scrollTop + element.clientHeight) element.scrollTop = y2 - element.clientHeight;
    }
  }, [colFin, ligneFin, gauches, hauts, colonneEntiere, ligneEntiere]);

  const c0 = indice(gauches, vue.x);
  const c1 = Math.min(COLONNES_MAX - 1, indice(gauches, vue.x + vue.l) + 1);
  const l0 = indice(hauts, vue.y);
  const l1 = Math.min(LIGNES_MAX - 1, indice(hauts, vue.y + vue.h) + 1);

  /** Cellule sous la souris (coordonnées de la fenêtre), bornée à la feuille. */
  const positionDe = useCallback(
    (clientX: number, clientY: number): Position => {
      const element = defil.current!;
      const boite = element.getBoundingClientRect();
      const x = Math.max(0, Math.min(largeurTotale - 1, clientX - boite.left + element.scrollLeft));
      const y = Math.max(0, Math.min(hauteurTotale - 1, clientY - boite.top + element.scrollTop));
      return { col: indice(gauches, x), ligne: indice(hauts, y) };
    },
    [gauches, hauts, largeurTotale, hauteurTotale],
  );

  // Glisser : la souris est suivie sur toute la fenêtre, et la feuille défile quand elle approche d'un bord.
  useEffect(() => {
    if (!glisser) return;
    const element = defil.current!;
    const bouger = (event: MouseEvent) => {
      const p = propsRef.current;
      const boite = element.getBoundingClientRect();
      if (glisser.t !== 'largeur' && glisser.t !== 'graphique') {
        if (event.clientX > boite.right - 20) element.scrollLeft += 24;
        else if (event.clientX < boite.left + 10) element.scrollLeft -= 24;
        if (event.clientY > boite.bottom - 20) element.scrollTop += HAUTEUR_LIGNE;
        else if (event.clientY < boite.top + 10) element.scrollTop -= HAUTEUR_LIGNE;
      }
      const pos = positionDe(event.clientX, event.clientY);
      switch (glisser.t) {
        case 'selection':
          p.onSelection({ ancre: p.selection.ancre, fin: pos });
          break;
        case 'colonnes':
          p.onSelection({ ancre: { col: glisser.depart, ligne: 0 }, fin: { col: pos.col, ligne: LIGNES_MAX - 1 } });
          break;
        case 'lignes':
          p.onSelection({ ancre: { col: 0, ligne: glisser.depart }, fin: { col: COLONNES_MAX - 1, ligne: pos.ligne } });
          break;
        case 'pointage':
          // Suivi par l'effet du pointage, plus bas.
          break;
        case 'recopie': {
          const s = glisser.source;
          const dLignes = pos.ligne > s.ligne2 ? pos.ligne - s.ligne2 : pos.ligne < s.ligne1 ? s.ligne1 - pos.ligne : 0;
          const dCols = pos.col > s.col2 ? pos.col - s.col2 : pos.col < s.col1 ? s.col1 - pos.col : 0;
          if (!dLignes && !dCols) setCibleRecopie(null);
          else if (dLignes >= dCols) setCibleRecopie({ col1: s.col1, col2: s.col2, ligne1: Math.min(s.ligne1, pos.ligne), ligne2: Math.max(s.ligne2, pos.ligne) });
          else setCibleRecopie({ ligne1: s.ligne1, ligne2: s.ligne2, col1: Math.min(s.col1, pos.col), col2: Math.max(s.col2, pos.col) });
          break;
        }
        case 'largeur':
          p.onLargeur(glisser.col, Math.max(24, Math.min(600, glisser.l0 + event.clientX - glisser.x0)));
          break;
        case 'graphique': {
          const dx = event.clientX - glisser.x0;
          const dy = event.clientY - glisser.y0;
          if (glisser.redim) p.onDeplacerGraphique(glisser.id, { largeur: Math.max(220, glisser.gl + dx), hauteur: Math.max(160, glisser.gh + dy) });
          else p.onDeplacerGraphique(glisser.id, { x: Math.max(0, glisser.gx + dx), y: Math.max(0, glisser.gy + dy) });
          break;
        }
      }
    };
    const lacher = () => {
      if (glisser.t === 'recopie' && cibleRecopieRef.current) propsRef.current.onRecopie(glisser.source, cibleRecopieRef.current);
      setCibleRecopie(null);
      setGlisser(null);
    };
    window.addEventListener('mousemove', bouger);
    window.addEventListener('mouseup', lacher);
    return () => {
      window.removeEventListener('mousemove', bouger);
      window.removeEventListener('mouseup', lacher);
    };
  }, [glisser, positionDe]);
  // Pointage : la plage désignée part de la cellule du premier clic.
  const departPointage = useRef<Position | null>(null);
  useEffect(() => {
    if (glisser?.t !== 'pointage') return;
    const bouger = (event: MouseEvent) => {
      const depart = departPointage.current;
      if (!depart) return;
      const pos = positionDe(event.clientX, event.clientY);
      propsRef.current.onPointage(ordonner({ col1: depart.col, ligne1: depart.ligne, col2: pos.col, ligne2: pos.ligne }), false);
    };
    window.addEventListener('mousemove', bouger);
    return () => window.removeEventListener('mousemove', bouger);
  }, [glisser, positionDe]);

  const surCellules = (event: ReactMouseEvent) => {
    if (event.button !== 0) return;
    const pos = positionDe(event.clientX, event.clientY);
    if (edition && edition.texte.startsWith('=') && props.onPointage({ col1: pos.col, ligne1: pos.ligne, col2: pos.col, ligne2: pos.ligne }, true)) {
      // Le champ de saisie garde le clavier.
      event.preventDefault();
      departPointage.current = pos;
      setGlisser({ t: 'pointage' });
      return;
    }
    // Pas de sélection de texte du navigateur ; le clavier reste à la grille (voir onSelection).
    event.preventDefault();
    if (edition) props.onValider();
    props.onGraphique(null);
    if (event.shiftKey) props.onSelection({ ancre: selection.ancre, fin: pos });
    else props.onSelection({ ancre: pos, fin: pos });
    setGlisser({ t: 'selection' });
  };

  const surEnteteColonne = (event: ReactMouseEvent, col: number) => {
    // Clic droit sur un en-tête : la colonne est choisie, puis le menu s'ouvre (insérer, supprimer).
    if (event.button === 2) {
      const r = rectangleDe(selection);
      if (!(col >= r.col1 && col <= r.col2 && r.ligne1 === 0 && r.ligne2 === LIGNES_MAX - 1))
        props.onSelection({ ancre: { col, ligne: 0 }, fin: { col, ligne: LIGNES_MAX - 1 } });
      return;
    }
    if (event.button !== 0) return;
    event.preventDefault();
    const boite = (event.currentTarget as HTMLElement).getBoundingClientRect();
    // Bord droit de l'en-tête : largeur de la colonne.
    if (boite.right - event.clientX <= 5) {
      setGlisser({ t: 'largeur', col, x0: event.clientX, l0: feuille.largeurs[col] ?? LARGEUR_COLONNE });
      return;
    }
    if (edition) props.onValider();
    const depart = event.shiftKey ? selection.ancre.col : col;
    props.onSelection({ ancre: { col: depart, ligne: 0 }, fin: { col, ligne: LIGNES_MAX - 1 } });
    setGlisser({ t: 'colonnes', depart });
  };

  const surEnteteLigne = (event: ReactMouseEvent, ligne: number) => {
    if (event.button === 2) {
      const r = rectangleDe(selection);
      if (!(ligne >= r.ligne1 && ligne <= r.ligne2 && r.col1 === 0 && r.col2 === COLONNES_MAX - 1))
        props.onSelection({ ancre: { col: 0, ligne }, fin: { col: COLONNES_MAX - 1, ligne } });
      return;
    }
    if (event.button !== 0) return;
    event.preventDefault();
    if (edition) props.onValider();
    const depart = event.shiftKey ? selection.ancre.ligne : ligne;
    props.onSelection({ ancre: { col: 0, ligne: depart }, fin: { col: COLONNES_MAX - 1, ligne } });
    setGlisser({ t: 'lignes', depart });
  };

  const rect = rectangleDe(selection);
  const toutesLignes = rect.ligne1 === 0 && rect.ligne2 === LIGNES_MAX - 1;
  const toutesColonnes = rect.col1 === 0 && rect.col2 === COLONNES_MAX - 1;
  const filtre = feuille.filtre ? lirePlage(feuille.filtre.plage) : null;

  const cadre = (r: Rectangle): CSSProperties => ({
    left: gauches[r.col1],
    top: hauts[r.ligne1],
    width: gauches[r.col2 + 1] - gauches[r.col1],
    height: hauts[r.ligne2 + 1] - hauts[r.ligne1],
  });

  // Cellules visibles.
  const cellules: ReactNode[] = [];
  const v = (c: number, l: number): Valeur => calcul.valeur(f, c, l);
  for (let l = l0; l <= l1; l++) {
    if (masquees.has(l)) continue;
    for (let c = c0; c <= c1; c++) {
      const cle = adresse(c, l);
      const cellule = feuille.cellules[cle];
      const regle = styles.get(cle);
      if (!cellule && !regle) continue;
      const valeur = v(c, l);
      const st = cellule?.st ?? {};
      const texte = afficher(valeur, st);
      const nombre = typeof valeur === 'number';
      const erreur = estErreur(valeur);
      const align = st.align ?? (nombre ? 'droite' : erreur || typeof valeur === 'boolean' ? 'centre' : 'gauche');
      let largeur = gauches[c + 1] - gauches[c];
      // Un texte aligné à gauche déborde sur les cellules vides qui suivent.
      if (typeof valeur === 'string' && align === 'gauche' && !st.fond) {
        let k = c + 1;
        while (k < COLONNES_MAX && k <= c1 + 4 && !(feuille.cellules[adresse(k, l)]?.s ?? '')) k++;
        largeur = gauches[k] - gauches[c];
      }
      const style: CSSProperties = {
        left: gauches[c],
        top: hauts[l],
        width: gauches[c + 1] - gauches[c],
        height: HAUTEUR_LIGNE,
        fontWeight: st.gras || regle?.gras ? 700 : undefined,
        fontStyle: st.italique ? 'italic' : undefined,
        textDecoration: st.souligne ? 'underline' : undefined,
        color: regle?.couleur ?? st.couleur,
        background: regle?.fond ?? st.fond,
        justifyContent: align === 'droite' ? 'flex-end' : align === 'centre' ? 'center' : 'flex-start',
      };
      cellules.push(
        <div key={cle} className={`cellule${st.bordure ? ' bordee' : ''}${erreur ? ' erreur' : ''}`} style={style}>
          <span style={{ maxWidth: largeur - 2 * MARGE }}>{texte}</span>
        </div>,
      );
    }
  }

  const entetesColonnes: ReactNode[] = [];
  for (let c = c0; c <= c1; c++) {
    const choisie = c >= rect.col1 && c <= rect.col2;
    const avecFiltre = filtre && c >= filtre.col1 && c <= filtre.col2;
    entetesColonnes.push(
      <div
        key={c}
        className={`entete-col${choisie ? (toutesLignes ? ' pleine' : ' choisie') : ''}`}
        style={{ left: gauches[c] - vue.x, width: gauches[c + 1] - gauches[c] }}
        onMouseDown={(event) => surEnteteColonne(event, c)}
        onDoubleClick={(event) => {
          const boite = (event.currentTarget as HTMLElement).getBoundingClientRect();
          if (boite.right - event.clientX <= 5) props.onLargeur(c, null);
        }}
      >
        {lettres(c)}
        {avecFiltre ? <span className="marque-filtre" aria-hidden="true" /> : null}
      </div>,
    );
  }
  const entetesLignes: ReactNode[] = [];
  for (let l = l0; l <= l1; l++) {
    if (masquees.has(l)) continue;
    const choisie = l >= rect.ligne1 && l <= rect.ligne2;
    entetesLignes.push(
      <div
        key={l}
        className={`entete-ligne${choisie ? (toutesColonnes ? ' pleine' : ' choisie') : ''}${masquees.has(l + 1) ? ' avant-masquee' : ''}`}
        style={{ top: hauts[l] - vue.y, height: HAUTEUR_LIGNE }}
        onMouseDown={(event) => surEnteteLigne(event, l)}
      >
        {l + 1}
      </div>,
    );
  }

  // Boutons du filtre, dans la ligne d'en-tête du tableau filtré.
  const boutonsFiltre: ReactNode[] = [];
  if (filtre && !masquees.has(filtre.ligne1)) {
    for (let c = Math.max(c0, filtre.col1); c <= Math.min(c1, filtre.col2); c++) {
      const actif = (feuille.filtre?.masques[c]?.length ?? 0) > 0;
      boutonsFiltre.push(
        <button
          type="button"
          key={c}
          className={`bouton-filtre${actif ? ' actif' : ''}`}
          style={{ left: gauches[c + 1] - 22, top: hauts[filtre.ligne1] + 3 }}
          title={actif ? 'Filtre en place : choisir les valeurs affichées' : 'Filtrer cette colonne'}
          aria-label={`Filtrer la colonne ${lettres(c)}`}
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            const boite = (event.currentTarget as HTMLElement).getBoundingClientRect();
            props.onFiltre(c, boite.left, boite.bottom + 4);
          }}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            {actif ? <path d="M1 1.5h8L6 5.5V9L4 8V5.5z" fill="currentColor" /> : <path d="M1.5 3.5L5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />}
          </svg>
        </button>,
      );
    }
  }

  const enEdition = edition && edition.ou === 'cellule' ? edition.position : null;
  const actif = selection.ancre;
  const multiple = rect.col1 !== rect.col2 || rect.ligne1 !== rect.ligne2;

  return (
    <div
      className={`grille${props.focus ? ' active' : ''}`}
      onContextMenu={(event) => {
        event.preventDefault();
        const surFeuille = (event.target as HTMLElement).closest('.feuille') && !(event.target as HTMLElement).closest('.cadre-graphique');
        props.onMenu(event.clientX, event.clientY, surFeuille ? positionDe(event.clientX, event.clientY) : null);
      }}
    >
      <div className="coin" onMouseDown={(event) => {
        event.preventDefault();
        if (edition) props.onValider();
        props.onSelection({ ancre: { col: 0, ligne: 0 }, fin: { col: COLONNES_MAX - 1, ligne: LIGNES_MAX - 1 } });
      }} title="Toute la feuille" />
      <div className="bande-colonnes" style={{ left: LARGEUR_ENTETE }}>
        {entetesColonnes}
      </div>
      <div className="bande-lignes" style={{ top: HAUTEUR_LIGNE }}>
        {entetesLignes}
      </div>
      <div className="defil" ref={defil} onScroll={onScroll} style={{ left: LARGEUR_ENTETE, top: HAUTEUR_LIGNE }}>
        <div
          className="feuille"
          style={{ width: largeurTotale, height: hauteurTotale }}
          onMouseDown={surCellules}
          onDoubleClick={(event) => {
            const pos = positionDe(event.clientX, event.clientY);
            if (!edition) props.onEditer(pos);
          }}
        >
          <Quadrillage gauches={gauches} hauts={hauts} c0={c0} c1={c1} l0={l0} l1={l1} masquees={masquees} />
          {cellules}
          {citees.map((x, i) => (
            <div key={`ref-${i}`} className="ref-citee" style={{ ...cadre(x.r), borderColor: COULEURS_REFS[i % COULEURS_REFS.length], background: `${COULEURS_REFS[i % COULEURS_REFS.length]}14` }} />
          ))}
          {multiple ? <div className="plage-choisie" style={cadre(rect)} /> : null}
          {enEdition ? null : (
            <div className="cellule-active" style={cadre({ col1: actif.col, ligne1: actif.ligne, col2: actif.col, ligne2: actif.ligne })} />
          )}
          {cibleRecopie ? <div className="cible-recopie" style={cadre(cibleRecopie)} /> : null}
          {!edition && !toutesLignes && !toutesColonnes ? (
            <div
              className="poignee"
              style={{ left: gauches[rect.col2 + 1] - 4, top: hauts[rect.ligne2 + 1] - 4 }}
              title="Tirer pour recopier"
              onMouseDown={(event) => {
                event.stopPropagation();
                event.preventDefault();
                setGlisser({ t: 'recopie', source: rect });
              }}
            />
          ) : null}
          {boutonsFiltre}
          {feuille.graphiques.map((g) => (
            <CadreGraphique
              key={g.id}
              graphique={g}
              feuille={feuille}
              f={f}
              calcul={calcul}
              choisi={graphiqueChoisi === g.id}
              onChoisir={() => props.onGraphique(g.id)}
              onGlisser={(event, redim) => {
                event.stopPropagation();
                event.preventDefault();
                if (edition) props.onValider();
                props.onGraphique(g.id);
                setGlisser({ t: 'graphique', id: g.id, x0: event.clientX, y0: event.clientY, gx: g.x, gy: g.y, redim, gl: g.largeur, gh: g.hauteur });
              }}
            />
          ))}
          {enEdition ? (
            <div className="hote-editeur" onMouseDown={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()} style={{ left: gauches[enEdition.col], top: hauts[enEdition.ligne], minWidth: gauches[enEdition.col + 1] - gauches[enEdition.col], height: HAUTEUR_LIGNE }}>
              {props.editeurCellule}
            </div>
          ) : null}
        </div>
      </div>
      {props.saisieCachee}
    </div>
  );
}

/** Traits de la grille, pour la partie visible seulement. */
function Quadrillage({ gauches, hauts, c0, c1, l0, l1, masquees }: { gauches: number[]; hauts: number[]; c0: number; c1: number; l0: number; l1: number; masquees: Set<number> }) {
  const traits: ReactNode[] = [];
  const haut = hauts[l0];
  const bas = hauts[l1 + 1];
  const gauche = gauches[c0];
  const droite = gauches[c1 + 1];
  for (let c = c0; c <= c1; c++) traits.push(<div key={`c${c}`} className="trait-v" style={{ left: gauches[c + 1] - 1, top: haut, height: bas - haut }} />);
  for (let l = l0; l <= l1; l++) {
    if (masquees.has(l)) continue;
    traits.push(<div key={`l${l}`} className="trait-h" style={{ top: hauts[l + 1] - 1, left: gauche, width: droite - gauche }} />);
  }
  return <>{traits}</>;
}

function CadreGraphique({
  graphique,
  feuille,
  f,
  calcul,
  choisi,
  onChoisir,
  onGlisser,
}: {
  graphique: Graphique;
  feuille: Feuille;
  f: number;
  calcul: Calcul;
  choisi: boolean;
  onChoisir: () => void;
  onGlisser: (event: ReactMouseEvent, redim: boolean) => void;
}) {
  const donnees = donneesGraphique(feuille, f, calcul, graphique);
  return (
    <div
      className={`cadre-graphique${choisi ? ' choisi' : ''}`}
      data-graphique={graphique.id}
      style={{ left: graphique.x, top: graphique.y, width: graphique.largeur, height: graphique.hauteur }}
      onMouseDown={(event) => onGlisser(event, false)}
      onClick={onChoisir}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {donnees ? (
        <GraphiqueSvg donnees={donnees} type={graphique.type} titre={graphique.titre} legende={graphique.legende} largeur={graphique.largeur} hauteur={graphique.hauteur} />
      ) : (
        <div className="graphique-vide">Plage « {graphique.plage} » illisible : la corriger dans les réglages du graphique.</div>
      )}
      {choisi ? <div className="redim" onMouseDown={(event) => onGlisser(event, true)} title="Tirer pour agrandir" /> : null}
    </div>
  );
}
