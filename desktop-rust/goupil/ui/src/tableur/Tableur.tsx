<<<<<<< HEAD
// Boulier : la grille du tableur, sa barre de formule, ses outils et les onglets des feuilles. Le classeur appartient
// à l'application (enregistrement, missions, annulation) : chaque changement passe par `modifier`.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
=======
// Éditeur de classeur de Boulier : barre d'outils, barre de formule, grille, onglets des feuilles, barre d'état. Sert
// au document ouvert comme aux défis (chacun avec son historique, voir historique.ts).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
import {
  IconeAligner,
  IconeAnnuler,
  IconeBordure,
  IconeFermer,
  IconeFiltre,
  IconeGraphique,
  IconeMfc,
  IconePlus,
  IconeRetablir,
  IconeSomme,
  IconeTriCroissant,
  IconeTriDecroissant,
} from '../commun/icons';
<<<<<<< HEAD
import { adresse, COLONNES_MAX, dansRectangle, lettres, LIGNES_MAX, lirePlage, ordonner, textePlage, type Position, type Rectangle } from './adresses';
import { arbreDe, Calcul } from './calcul';
import {
=======
import { api } from '../commun/api';
import { adresse, cellulesDe, COLONNES_MAX, lirePlage, LIGNES_MAX, textePlage, type Position, type Rectangle } from './adresses';
import { Calcul } from './calcul';
import {
  CONDITIONS,
  copie,
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
  ecrire,
  etendue,
  feuilleVide,
  HAUTEUR_LIGNE,
  identifiant,
  LARGEUR_COLONNE,
  recopier,
  styler,
<<<<<<< HEAD
  type Classeur,
=======
  TYPES_GRAPHIQUE,
  type Cellule,
  type Classeur,
  type Condition,
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
  type Feuille,
  type Format,
  type Graphique,
  type Style,
<<<<<<< HEAD
} from './classeur';
import { DialogueGraphique, DialogueMfc, DialogueTri, MenuFiltre, Palette } from './dialogues';
import { afficher, estErreur, interpreter, nombreStandard, type Valeur } from './format';
import { basculerDollar, decaler, ErreurEcriture, jetons, normaliser, renommerFeuille } from './formules';
import { GraphiqueSvg } from './Graphique';
import { donneesGraphique, lignesMasquees, stylesConditionnels, trier, zoneAutour } from './operations';

const LARGEUR_NUMEROS = 46;
const HAUTEUR_ENTETE = 24;
const H = HAUTEUR_LIGNE;

type Selection = { ancre: Position; fin: Position };
type Edition = { texte: string; depuis: 'cellule' | 'barre'; pointage?: { debut: number; fin: number; ancre: Position } };
type Dialogue = { type: 'mfc' } | { type: 'graphique'; id?: string } | { type: 'tri' } | null;
type Glisse =
  | { type: 'selection' }
  | { type: 'poignee'; cible: Position }
  | { type: 'largeur'; col: number; x0: number; l0: number; l: number }
  | { type: 'graphique'; id: string; x0: number; y0: number; gx: number; gy: number; redim: boolean; l0: number; h0: number; dx: number; dy: number }
  | { type: 'pointage' }
  | null;

export type Props = {
  classeur: Classeur;
  modifier: (action: (c: Classeur) => void) => void;
  annuler: () => void;
  retablir: () => void;
  peutAnnuler: boolean;
  peutRetablir: boolean;
  montrer: (texte: string, erreur?: boolean) => void;
};

const FORMATS: Array<[Format, string]> = [
  ['standard', 'Standard'],
  ['nombre', 'Nombre'],
  ['pourcent', 'Pourcentage'],
  ['euro', 'Euros'],
  ['date', 'Date'],
  ['texte', 'Texte'],
];

const COULEURS_REFERENCES = ['#2563eb', '#dc2626', '#7c3aed', '#059669', '#db2777', '#ca8a04'];

/** Le caractère avant le curseur permet-il d'insérer une cellule en cliquant (« =B2* » → oui) ? */
function insertionPossible(texte: string, curseur: number): boolean {
  if (!texte.startsWith('=')) return false;
  const avant = texte.slice(0, curseur).trimEnd();
  return /[=(;+\-*/^&<>:]$/.test(avant);
}

const estTexteSaisie = (s: string) => s !== '' && !s.startsWith('=') && typeof interpreter(s).valeur === 'string';

export function Tableur({ classeur, modifier, annuler, retablir, peutAnnuler, peutRetablir, montrer }: Props) {
  const f = classeur.active;
  const feuille = classeur.feuilles[f];
  const calcul = useMemo(() => new Calcul(classeur), [classeur]);
  const [selection, setSelection] = useState<Selection>({ ancre: { col: 0, ligne: 0 }, fin: { col: 0, ligne: 0 } });
  const [edition, setEdition] = useState<Edition | null>(null);
  const [erreurSaisie, setErreurSaisie] = useState<string | null>(null);
  const [glisse, setGlisse] = useState<Glisse>(null);
  const [defilement, setDefilement] = useState({ haut: 0, gauche: 0, hauteur: 600, largeur: 1000 });
  const [dialogue, setDialogue] = useState<Dialogue>(null);
  const [graphiqueActif, setGraphiqueActif] = useState<string | null>(null);
  const [filtreOuvert, setFiltreOuvert] = useState<number | null>(null);
  const [palette, setPalette] = useState<'couleur' | 'fond' | null>(null);
  const [menuSomme, setMenuSomme] = useState(false);
  const [renommage, setRenommage] = useState<{ index: number; nom: string } | null>(null);
  const zone = useRef<HTMLDivElement>(null);
  const contenu = useRef<HTMLDivElement>(null);
  const saisieCellule = useRef<HTMLInputElement>(null);
  const saisieBarre = useRef<HTMLInputElement>(null);
  const pressePapiers = useRef<{ texte: string; feuille: number; source: Rectangle; cellules: Feuille['cellules'] } | null>(null);

  const rect = ordonner({ col1: selection.ancre.col, ligne1: selection.ancre.ligne, col2: selection.fin.col, ligne2: selection.fin.ligne });
  const actif = selection.ancre;
  const cleActive = adresse(actif.col, actif.ligne);
  const celluleActive = feuille.cellules[cleActive];

  // Changement de feuille : retour en A1, sans édition.
  useEffect(() => {
    setSelection({ ancre: { col: 0, ligne: 0 }, fin: { col: 0, ligne: 0 } });
    setEdition(null);
    setGraphiqueActif(null);
    setFiltreOuvert(null);
  }, [f, feuille.id]);

  // --- Dimensions ----------------------------------------------------------------------------------------------------
  const ext = useMemo(() => etendue(feuille), [feuille]);
  const nbCols = Math.min(COLONNES_MAX, Math.max(26, ext.col + 4, rect.col2 + 2));
  const nbLignes = Math.min(LIGNES_MAX, Math.max(100, ext.ligne + 40, rect.ligne2 + 30));
  const largeurs = useMemo(() => {
    const liste: number[] = [];
    for (let c = 0; c < nbCols; c++) liste.push(glisse?.type === 'largeur' && glisse.col === c ? glisse.l : feuille.largeurs[c] ?? LARGEUR_COLONNE);
    return liste;
  }, [nbCols, feuille.largeurs, glisse]);
  const positions = useMemo(() => {
    const liste = [0];
    for (const l of largeurs) liste.push(liste[liste.length - 1] + l);
    return liste;
  }, [largeurs]);
  const masquees = useMemo(() => lignesMasquees(feuille, f, calcul), [feuille, f, calcul]);
  const lignes = useMemo(() => {
    const liste: number[] = [];
    for (let l = 0; l < nbLignes; l++) if (!masquees.has(l)) liste.push(l);
    return liste;
  }, [nbLignes, masquees]);
  const rangDeLigne = useMemo(() => new Map(lignes.map((l, i) => [l, i])), [lignes]);
  const largeurTotale = LARGEUR_NUMEROS + positions[nbCols];
  const hauteurTotale = HAUTEUR_ENTETE + lignes.length * H;
  const yLigne = (l: number) => HAUTEUR_ENTETE + (rangDeLigne.get(l) ?? (lignes.findIndex((x) => x > l) < 0 ? lignes.length : lignes.findIndex((x) => x > l))) * H;
  const xCol = (c: number) => LARGEUR_NUMEROS + positions[c];

  const mfc = useMemo(() => stylesConditionnels(feuille, f, calcul), [feuille, f, calcul]);

  useLayoutEffect(() => {
    const el = zone.current;
    if (!el) return;
    const mesure = () => setDefilement({ haut: el.scrollTop, gauche: el.scrollLeft, hauteur: el.clientHeight, largeur: el.clientWidth });
    mesure();
    const observateur = new ResizeObserver(mesure);
    observateur.observe(el);
    return () => observateur.disconnect();
  }, []);

  // --- Cellule visible et curseur ------------------------------------------------------------------------------------
  const rendreVisible = useCallback(
    (p: Position) => {
      const el = zone.current;
      if (!el) return;
      const x = LARGEUR_NUMEROS + positions[p.col];
      const l = largeurs[p.col] ?? LARGEUR_COLONNE;
      const y = HAUTEUR_ENTETE + (rangDeLigne.get(p.ligne) ?? 0) * H;
      if (x - LARGEUR_NUMEROS < el.scrollLeft) el.scrollLeft = x - LARGEUR_NUMEROS;
      else if (x + l > el.scrollLeft + el.clientWidth) el.scrollLeft = x + l - el.clientWidth + 4;
      if (y - HAUTEUR_ENTETE < el.scrollTop) el.scrollTop = y - HAUTEUR_ENTETE;
      else if (y + H > el.scrollTop + el.clientHeight) el.scrollTop = y + H - el.clientHeight + 4;
    },
    [positions, largeurs, rangDeLigne],
  );

  const focaliser = () => requestAnimationFrame(() => saisieCellule.current?.focus({ preventScroll: true }));
  useEffect(() => {
    focaliser();
  }, []);

  // --- Saisie ------------------------------------------------------------------------------------------------------
  const commencer = (texte: string, depuis: Edition['depuis'] = 'cellule') => {
    setErreurSaisie(null);
    setEdition({ texte, depuis });
  };

  /** Valide la saisie en cours. Une formule mal écrite n'est pas validée : l'explication s'affiche. */
  const valider = (deplacement: [number, number] | null = [0, 1], rendreFocus = true): boolean => {
    if (!edition) return true;
    let texte = edition.texte;
    if (texte.startsWith('=') && texte.length > 1) {
      const arbre = arbreDe(texte);
      if (arbre instanceof ErreurEcriture) {
        setErreurSaisie(arbre.message);
        return false;
      }
      texte = normaliser(texte);
    }
    const suggere = texte.startsWith('=') ? undefined : interpreter(texte).format;
    modifier((c) => {
      const fe = c.feuilles[f];
      ecrire(fe, cleActive, texte);
      const cellule = fe.cellules[cleActive];
      if (suggere && cellule && !cellule.st?.format) cellule.st = { ...cellule.st, format: suggere };
    });
    setEdition(null);
    setErreurSaisie(null);
    if (deplacement) deplacer(deplacement[0], deplacement[1], false);
    if (rendreFocus) focaliser();
    return true;
  };

  const abandonner = () => {
    setEdition(null);
    setErreurSaisie(null);
    focaliser();
  };

  // --- Déplacements --------------------------------------------------------------------------------------------------
  const borner = (p: Position): Position => ({ col: Math.max(0, Math.min(COLONNES_MAX - 1, p.col)), ligne: Math.max(0, Math.min(LIGNES_MAX - 1, p.ligne)) });

  /** Ligne suivante visible (le filtre masque des lignes). */
  const ligneVoisine = (l: number, d: number) => {
    let x = l + d;
    while (masquees.has(x) && x > 0 && x < LIGNES_MAX - 1) x += Math.sign(d);
    return x;
  };

  const deplacer = (dCol: number, dLigne: number, etendre: boolean) => {
    setSelection((s) => {
      const depart = etendre ? s.fin : s.ancre;
      const p = borner({ col: depart.col + dCol, ligne: dLigne ? ligneVoisine(depart.ligne, dLigne) : depart.ligne });
      rendreVisible(p);
      return etendre ? { ancre: s.ancre, fin: p } : { ancre: p, fin: p };
    });
    setGraphiqueActif(null);
  };

  /** Ctrl + flèche : jusqu'au bord du bloc de cellules remplies. */
  const sauter = (dCol: number, dLigne: number, etendre: boolean) => {
    const rempli = (p: Position) => (feuille.cellules[adresse(p.col, p.ligne)]?.s ?? '') !== '';
    let p = etendre ? selection.fin : selection.ancre;
    const suivant = (q: Position) => borner({ col: q.col + dCol, ligne: q.ligne + dLigne });
    const n = suivant(p);
    if (rempli(p) && rempli(n)) {
      while (rempli(suivant(p)) && (suivant(p).col !== p.col || suivant(p).ligne !== p.ligne)) p = suivant(p);
    } else {
      p = n;
      while (!rempli(p) && (suivant(p).col !== p.col || suivant(p).ligne !== p.ligne)) p = suivant(p);
    }
    rendreVisible(p);
    setSelection((s) => (etendre ? { ancre: s.ancre, fin: p } : { ancre: p, fin: p }));
  };

  // --- Mise en forme -----------------------------------------------------------------------------------------------
  const mettreEnForme = (modif: (st: Style) => Style) => {
    modifier((c) => styler(c.feuilles[f], rect, modif));
    focaliser();
  };
  const tousOnt = (test: (st: Style) => boolean) => {
    for (let l = rect.ligne1; l <= rect.ligne2; l++)
      for (let c = rect.col1; c <= rect.col2; c++) if (!test(feuille.cellules[adresse(c, l)]?.st ?? {})) return false;
    return true;
  };
  const basculer = (cle: 'gras' | 'italique' | 'souligne' | 'bordure') => {
    const tout = tousOnt((st) => Boolean(st[cle]));
    mettreEnForme((st) => ({ ...st, [cle]: !tout }));
  };
  const styleActif = celluleActive?.st ?? {};

  const changerDecimales = (d: number) => {
    const v = calcul.valeur(f, actif.col, actif.ligne);
    const actuelles =
      styleActif.decimales ?? (styleActif.format === 'nombre' || styleActif.format === 'euro' ? 2 : styleActif.format === 'pourcent' ? 0 : typeof v === 'number' ? (nombreStandard(v).split(',')[1]?.length ?? 0) : 0);
    mettreEnForme((st) => ({ ...st, decimales: Math.max(0, Math.min(10, actuelles + d)) }));
  };

  // --- Tri, filtre, somme ------------------------------------------------------------------------------------------
  const zoneDeTravail = (): Rectangle => (rect.col1 === rect.col2 && rect.ligne1 === rect.ligne2 ? zoneAutour(feuille, actif.col, actif.ligne) : rect);
  const aUnEnTete = (r: Rectangle) => {
    const premiere = [...Array(r.col2 - r.col1 + 1).keys()].map((i) => feuille.cellules[adresse(r.col1 + i, r.ligne1)]);
    return premiere.every((c) => !c || estTexteSaisie(c.s) || c.s === '') && premiere.some((c) => c && estTexteSaisie(c.s)) && r.ligne2 > r.ligne1;
  };
  const trierRapide = (croissant: boolean) => {
    const r = zoneDeTravail();
    if (r.ligne2 === r.ligne1) return montrer('Sélectionner le tableau à trier, ou une de ses cellules.', true);
    const enTete = aUnEnTete(r);
    const col = Math.min(Math.max(actif.col, r.col1), r.col2);
    modifier((c) => trier(c.feuilles[f], f, new Calcul(c), r, [{ col, croissant }], enTete));
    montrer(`Tableau ${textePlage(r)} trié selon la colonne ${lettres(col)}, ${croissant ? 'du plus petit au plus grand' : 'du plus grand au plus petit'}${enTete ? ' (ligne d’en-tête gardée en haut)' : ''}.`);
    focaliser();
  };
  const basculerFiltre = () => {
    if (feuille.filtre) {
      modifier((c) => {
        c.feuilles[f].filtre = null;
      });
      montrer('Filtre retiré : toutes les lignes sont visibles.');
    } else {
      const r = zoneDeTravail();
      if (r.ligne2 === r.ligne1) return montrer('Sélectionner le tableau à filtrer, ou une de ses cellules.', true);
      modifier((c) => {
        c.feuilles[f].filtre = { plage: textePlage(r), masques: {} };
      });
      montrer(`Filtre posé sur ${textePlage(r)} : les flèches de la ligne d’en-tête choisissent les lignes à afficher.`);
    }
    focaliser();
  };
  const inserer = (fonction: string) => {
    setMenuSomme(false);
    if (['SOMME', 'MOYENNE', 'MIN', 'MAX', 'NB'].includes(fonction)) {
      // Comme la somme automatique : les nombres juste au-dessus, sinon juste à gauche.
      const nombre = (c: number, l: number) => typeof calcul.valeur(f, c, l) === 'number' && !(feuille.cellules[adresse(c, l)]?.s ?? '').startsWith('=');
      let plage = '';
      let l = actif.ligne - 1;
      while (l >= 0 && nombre(actif.col, l)) l--;
      if (l < actif.ligne - 1) plage = `${adresse(actif.col, l + 1)}:${adresse(actif.col, actif.ligne - 1)}`;
      else {
        let c = actif.col - 1;
        while (c >= 0 && nombre(c, actif.ligne)) c--;
        if (c < actif.col - 1) plage = `${adresse(c + 1, actif.ligne)}:${adresse(actif.col - 1, actif.ligne)}`;
      }
      commencer(`=${fonction}(${plage}${plage ? ')' : ''}`);
    } else commencer(`=${fonction}(`);
    focaliser();
  };

  // --- Presse-papiers ----------------------------------------------------------------------------------------------
  const texteSelection = () => {
    const lignesTexte: string[] = [];
    for (let l = rect.ligne1; l <= rect.ligne2; l++) {
      if (masquees.has(l)) continue;
      const champs: string[] = [];
      for (let c = rect.col1; c <= rect.col2; c++) champs.push(afficher(calcul.valeur(f, c, l), feuille.cellules[adresse(c, l)]?.st).replace(/[ ]/g, ''));
      lignesTexte.push(champs.join('\t'));
    }
    return lignesTexte.join('\r\n');
  };
  const copier = (event: React.ClipboardEvent, couper: boolean) => {
    if (edition) return;
    event.preventDefault();
    const texte = texteSelection();
    event.clipboardData.setData('text/plain', texte);
    const cellules: Feuille['cellules'] = {};
    for (let l = rect.ligne1; l <= rect.ligne2; l++)
      for (let c = rect.col1; c <= rect.col2; c++) {
        const cle = adresse(c, l);
        if (feuille.cellules[cle]) cellules[cle] = structuredClone(feuille.cellules[cle]);
      }
    pressePapiers.current = { texte, feuille: f, source: rect, cellules };
    if (couper)
      modifier((c) => {
        for (let l = rect.ligne1; l <= rect.ligne2; l++) for (let col = rect.col1; col <= rect.col2; col++) delete c.feuilles[f].cellules[adresse(col, l)];
      });
  };
  const coller = (event: React.ClipboardEvent) => {
    if (edition) return;
    event.preventDefault();
    const texte = event.clipboardData.getData('text/plain');
    const interne = pressePapiers.current;
    if (interne && interne.texte === texte) {
      // Copie depuis Boulier : les formules se décalent, la mise en forme suit.
      const h = interne.source.ligne2 - interne.source.ligne1 + 1;
      const l = interne.source.col2 - interne.source.col1 + 1;
      // Une sélection plus grande, multiple de la copie, reçoit la copie plusieurs fois.
      const fois = (rect.ligne2 - rect.ligne1 + 1) % h === 0 && (rect.col2 - rect.col1 + 1) % l === 0 ? rect : { col1: actif.col, ligne1: actif.ligne, col2: actif.col + l - 1, ligne2: actif.ligne + h - 1 };
      modifier((c) => {
        const fe = c.feuilles[f];
        for (let ligne = fois.ligne1; ligne <= fois.ligne2; ligne++)
          for (let col = fois.col1; col <= fois.col2; col++) {
            const sl = interne.source.ligne1 + ((ligne - fois.ligne1) % h);
            const sc = interne.source.col1 + ((col - fois.col1) % l);
            const origine = interne.cellules[adresse(sc, sl)];
            const cle = adresse(col, ligne);
            if (!origine) delete fe.cellules[cle];
            else fe.cellules[cle] = { ...structuredClone(origine), s: decaler(origine.s, ligne - sl, col - sc) };
          }
      });
      setSelection({ ancre: { col: fois.col1, ligne: fois.ligne1 }, fin: { col: fois.col2, ligne: fois.ligne2 } });
      return;
    }
    const lignesCollees = texte.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n').map((x) => x.split('\t'));
    modifier((c) => {
      const fe = c.feuilles[f];
      lignesCollees.forEach((champs, i) =>
        champs.forEach((valeur, j) => {
          const p = borner({ col: actif.col + j, ligne: actif.ligne + i });
          const net = valeur.trim();
          // Un texte collé qui commence par « = » reste un texte.
          ecrire(fe, adresse(p.col, p.ligne), net.startsWith('=') ? `'${net}` : net);
        }),
      );
    });
    const fin = borner({ col: actif.col + Math.max(...lignesCollees.map((x) => x.length)) - 1, ligne: actif.ligne + lignesCollees.length - 1 });
    setSelection({ ancre: actif, fin });
  };

  // --- Clavier -----------------------------------------------------------------------------------------------------
  const toucheCellule = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const ctrl = event.ctrlKey || event.metaKey;
    const k = event.key;
    if (edition) {
      if (k === 'Enter') {
        event.preventDefault();
        valider(event.shiftKey ? [0, -1] : [0, 1]);
      } else if (k === 'Tab') {
        event.preventDefault();
        valider(event.shiftKey ? [-1, 0] : [1, 0]);
      } else if (k === 'Escape') {
        event.preventDefault();
        abandonner();
      } else if (k === 'F4') {
        event.preventDefault();
        const el = event.currentTarget;
        const r = basculerDollar(edition.texte, el.selectionStart ?? edition.texte.length);
        setEdition({ ...edition, texte: r.saisie, pointage: undefined });
        requestAnimationFrame(() => el.setSelectionRange(r.curseur, r.curseur));
      } else if (edition.depuis === 'cellule' && !edition.texte.startsWith('=') && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
        // Comme dans un tableur : les flèches valident une saisie simple et passent à la cellule voisine.
        event.preventDefault();
        valider(k === 'ArrowUp' ? [0, -1] : k === 'ArrowDown' ? [0, 1] : k === 'ArrowLeft' ? [-1, 0] : [1, 0]);
      }
      return;
    }
    if (graphiqueActif && (k === 'Delete' || k === 'Backspace')) {
      event.preventDefault();
      const id = graphiqueActif;
      modifier((c) => {
        c.feuilles[f].graphiques = c.feuilles[f].graphiques.filter((g) => g.id !== id);
      });
      setGraphiqueActif(null);
      return;
    }
    const fleches: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (fleches[k]) {
      event.preventDefault();
      if (ctrl) sauter(fleches[k][0], fleches[k][1], event.shiftKey);
      else deplacer(fleches[k][0], fleches[k][1], event.shiftKey);
    } else if (k === 'Enter') {
      event.preventDefault();
      deplacer(0, event.shiftKey ? -1 : 1, false);
    } else if (k === 'Tab') {
      event.preventDefault();
      deplacer(event.shiftKey ? -1 : 1, 0, false);
    } else if (k === 'F2') {
      event.preventDefault();
      commencer(celluleActive?.s ?? '');
    } else if (k === 'Delete' || k === 'Backspace') {
      event.preventDefault();
      modifier((c) => {
        for (let l = rect.ligne1; l <= rect.ligne2; l++) for (let col = rect.col1; col <= rect.col2; col++) ecrire(c.feuilles[f], adresse(col, l), '');
      });
      if (k === 'Backspace') commencer('');
    } else if (ctrl && k.toLowerCase() === 'a') {
      event.preventDefault();
      setSelection({ ancre: { col: 0, ligne: 0 }, fin: { col: Math.max(0, ext.col), ligne: Math.max(0, ext.ligne) } });
    } else if (ctrl && k === 'Home') {
      event.preventDefault();
      setSelection({ ancre: { col: 0, ligne: 0 }, fin: { col: 0, ligne: 0 } });
      rendreVisible({ col: 0, ligne: 0 });
    } else if (ctrl && k.toLowerCase() === 'b') {
      event.preventDefault();
      basculer('gras');
    } else if (ctrl && k.toLowerCase() === 'i') {
      event.preventDefault();
      basculer('italique');
    } else if (ctrl && k.toLowerCase() === 'u') {
      event.preventDefault();
      basculer('souligne');
    } else if (ctrl && k.toLowerCase() === 'z') {
      event.preventDefault();
      annuler();
    } else if (ctrl && k.toLowerCase() === 'y') {
      event.preventDefault();
      retablir();
    } else if (ctrl && k.toLowerCase() === 'd') {
      // Recopier vers le bas (Ctrl+D), comme dans Excel.
      event.preventDefault();
      if (rect.ligne2 > rect.ligne1) modifier((c) => recopier(c.feuilles[f], { ...rect, ligne2: rect.ligne1 }, rect));
    }
  };

  const toucheBarre = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!edition) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      valider([0, 1]);
    } else if (event.key === 'Tab') {
      event.preventDefault();
      valider([1, 0]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      abandonner();
    } else if (event.key === 'F4') {
      event.preventDefault();
      const el = event.currentTarget;
      const r = basculerDollar(edition.texte, el.selectionStart ?? edition.texte.length);
      setEdition({ ...edition, texte: r.saisie });
      requestAnimationFrame(() => el.setSelectionRange(r.curseur, r.curseur));
    }
  };

  // --- Souris ------------------------------------------------------------------------------------------------------
  const celluleSous = (clientX: number, clientY: number): Position | null => {
    const el = contenu.current;
    if (!el) return null;
    const boite = el.getBoundingClientRect();
    const x = clientX - boite.left - LARGEUR_NUMEROS;
    const y = clientY - boite.top - HAUTEUR_ENTETE;
    let col = positions.findIndex((p, i) => i < nbCols && x >= p && x < positions[i + 1]);
    if (x < 0) col = 0;
    if (col < 0) col = nbCols - 1;
    const rang = Math.max(0, Math.min(lignes.length - 1, Math.floor(y / H)));
    return { col, ligne: lignes[rang] };
  };

  const champEnCours = () => (edition?.depuis === 'barre' ? saisieBarre.current : saisieCellule.current);

  const pointer = (p: Position, etendre: boolean) => {
    if (!edition) return false;
    const champ = champEnCours();
    const curseur = edition.pointage?.fin ?? champ?.selectionStart ?? edition.texte.length;
    if (!edition.pointage && !insertionPossible(edition.texte, curseur)) return false;
    const ancre = etendre && edition.pointage ? edition.pointage.ancre : p;
    const debut = edition.pointage?.debut ?? curseur;
    const texteRef = ancre.col === p.col && ancre.ligne === p.ligne ? adresse(p.col, p.ligne) : textePlage(ordonner({ col1: ancre.col, ligne1: ancre.ligne, col2: p.col, ligne2: p.ligne }));
    const fin = edition.pointage?.fin ?? curseur;
    const texte = edition.texte.slice(0, debut) + texteRef + edition.texte.slice(fin);
    setEdition({ ...edition, texte, pointage: { debut, fin: debut + texteRef.length, ancre } });
    requestAnimationFrame(() => {
      champ?.focus({ preventScroll: true });
      champ?.setSelectionRange(debut + texteRef.length, debut + texteRef.length);
    });
    return true;
  };

  const appuiGrille = (event: React.MouseEvent) => {
    if (event.button !== 0) return;
    const p = celluleSous(event.clientX, event.clientY);
    if (!p) return;
    event.preventDefault();
    setGraphiqueActif(null);
    setFiltreOuvert(null);
    if (edition) {
      if (pointer(p, event.shiftKey)) {
        setGlisse({ type: 'pointage' });
        return;
      }
      if (!valider(null)) return;
    }
    if (event.shiftKey) setSelection((s) => ({ ancre: s.ancre, fin: p }));
    else setSelection({ ancre: p, fin: p });
    setGlisse({ type: 'selection' });
    focaliser();
  };

  const doubleClicGrille = (event: React.MouseEvent) => {
    const p = celluleSous(event.clientX, event.clientY);
    if (!p || edition) return;
    commencer(feuille.cellules[adresse(p.col, p.ligne)]?.s ?? '');
    focaliser();
  };

  useEffect(() => {
    if (!glisse) return;
    const bouge = (event: MouseEvent) => {
      if (glisse.type === 'largeur') {
        setGlisse({ ...glisse, l: Math.max(24, Math.round(glisse.l0 + event.clientX - glisse.x0)) });
        return;
      }
      if (glisse.type === 'graphique') {
        setGlisse({ ...glisse, dx: event.clientX - glisse.x0, dy: event.clientY - glisse.y0 });
        return;
      }
      const p = celluleSous(event.clientX, event.clientY);
      if (!p) return;
      if (glisse.type === 'selection') setSelection((s) => (s.fin.col === p.col && s.fin.ligne === p.ligne ? s : { ancre: s.ancre, fin: p }));
      else if (glisse.type === 'poignee') setGlisse({ type: 'poignee', cible: p });
      else if (glisse.type === 'pointage' && edition?.pointage) pointer(p, true);
    };
    const leve = () => {
      if (glisse.type === 'largeur') {
        const { col, l } = glisse;
        modifier((c) => {
          c.feuilles[f].largeurs[col] = l;
        });
      } else if (glisse.type === 'poignee') {
        const cible = cibleRecopie(glisse.cible);
        if (cible) {
          modifier((c) => recopier(c.feuilles[f], rect, cible));
          setSelection({ ancre: { col: cible.col1, ligne: cible.ligne1 }, fin: { col: cible.col2, ligne: cible.ligne2 } });
        }
      } else if (glisse.type === 'graphique' && (glisse.dx || glisse.dy)) {
        const { id, redim, gx, gy, l0, h0, dx, dy } = glisse;
        modifier((c) => {
          const g = c.feuilles[f].graphiques.find((x) => x.id === id);
          if (!g) return;
          if (redim) {
            g.largeur = Math.max(220, l0 + dx);
            g.hauteur = Math.max(160, h0 + dy);
          } else {
            g.x = Math.max(0, gx + dx);
            g.y = Math.max(0, gy + dy);
          }
        });
      }
      setGlisse(null);
      if (glisse.type !== 'pointage') focaliser();
    };
    window.addEventListener('mousemove', bouge);
    window.addEventListener('mouseup', leve);
    return () => {
      window.removeEventListener('mousemove', bouge);
      window.removeEventListener('mouseup', leve);
    };
  });

  /** Zone de la recopie par la poignée : la sélection prolongée vers la cellule visée, en ligne ou en colonne. */
  const cibleRecopie = (p: Position): Rectangle | null => {
    const bas = p.ligne - rect.ligne2;
    const haut = rect.ligne1 - p.ligne;
    const droite = p.col - rect.col2;
    const gauche = rect.col1 - p.col;
    const vertical = Math.max(bas, haut) >= Math.max(droite, gauche);
    if (vertical && bas > 0) return { ...rect, ligne2: p.ligne };
    if (vertical && haut > 0) return { ...rect, ligne1: p.ligne };
    if (!vertical && droite > 0) return { ...rect, col2: p.col };
    if (!vertical && gauche > 0) return { ...rect, col1: p.col };
    return null;
  };

  const selectionnerColonne = (col: number, etendre: boolean) => {
    if (edition && !valider(null)) return;
    setSelection((s) => ({ ancre: etendre ? s.ancre : { col, ligne: 0 }, fin: { col, ligne: Math.max(nbLignes - 1, ext.ligne) } }));
    focaliser();
  };
  const selectionnerLigne = (ligne: number, etendre: boolean) => {
    if (edition && !valider(null)) return;
    setSelection((s) => ({ ancre: etendre ? s.ancre : { col: 0, ligne }, fin: { col: nbCols - 1, ligne } }));
    focaliser();
  };
  const ajusterLargeur = (col: number) => {
    let max = 40;
    for (const [cle, cellule] of Object.entries(feuille.cellules)) {
      const m = /^([A-Z]+)(\d+)$/.exec(cle)!;
      if (m[1] !== lettres(col)) continue;
      const texte = afficher(calcul.valeur(f, col, Number(m[2]) - 1), cellule.st);
      max = Math.max(max, texte.length * (cellule.st?.gras ? 8 : 7.4) + 16);
    }
    modifier((c) => {
      c.feuilles[f].largeurs[col] = Math.min(400, Math.round(max));
    });
  };

  // --- Feuilles ----------------------------------------------------------------------------------------------------
=======
  type StyleRegle,
  type TypeGraphique,
} from './classeur';
import { afficher, estErreur, interpreter } from './format';
import { basculerDollar, decaler, normaliser, renommerFeuille } from './formules';
import { Grille, plagesCitees, rectangleDe, type Edition, type Selection } from './Grille';
import { attendUneReference, contexteFrappe, propositions } from './guide';
import type { Historique } from './historique';
import { lignesMasquees, stylesConditionnels, trier, valeursColonne, zoneAutour } from './operations';
import { changerStructure, type Axe } from './structure';

const FORMATS: Array<{ id: Format; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'nombre', label: 'Nombre (12,50)' },
  { id: 'pourcent', label: 'Pourcentage (15 %)' },
  { id: 'euro', label: 'Monétaire (12,50 €)' },
  { id: 'date', label: 'Date (09/12/2026)' },
  { id: 'texte', label: 'Texte' },
];

const COULEURS_TEXTE = ['#14110e', '#5c564e', '#b91c1c', '#c2410c', '#a16207', '#15803d', '#0f766e', '#1d4ed8', '#6d28d9', '#be185d'];
const COULEURS_FOND = ['#fde7d4', '#fee2e2', '#fef3c7', '#fef9c3', '#dcfce7', '#ccfbf1', '#dbeafe', '#ede9fe', '#fce7f3', '#e7e5e4'];

/** Styles proposés pour la mise en forme conditionnelle. */
const STYLES_REGLE: Array<{ label: string; style: StyleRegle }> = [
  { label: 'Fond rouge clair, texte rouge foncé', style: { fond: '#fecaca', couleur: '#991b1b' } },
  { label: 'Fond vert clair, texte vert foncé', style: { fond: '#bbf7d0', couleur: '#166534' } },
  { label: 'Fond jaune', style: { fond: '#fef08a' } },
  { label: 'Fond bleu clair', style: { fond: '#bfdbfe', couleur: '#1e3a8a' } },
  { label: 'Fond orange', style: { fond: '#fed7aa', couleur: '#9a3412' } },
  { label: 'Texte rouge, en gras', style: { couleur: '#b91c1c', gras: true } },
];

/** Copie interne : les formules se recollent décalées, comme dans les tableurs habituels. */
type PressePapiers = { texte: string; largeur: number; hauteur: number; cellules: Array<Cellule | undefined>; origine: Position; couper: { f: number; r: Rectangle } | null };

type Props = {
  historique: Historique;
  montrer: (texte: string, erreur?: boolean) => void;
  /** Défi en cours : pas d'ajout ni de suppression de feuilles. */
  feuillesFixes?: boolean;
};

const unique = (p: Position): Selection => ({ ancre: p, fin: p });
const borne = (p: Position): Position => ({ col: Math.max(0, Math.min(COLONNES_MAX - 1, p.col)), ligne: Math.max(0, Math.min(LIGNES_MAX - 1, p.ligne)) });

/** Parenthèses non fermées à la fin d'une formule : fermées à la validation. */
function fermerParentheses(texte: string): string {
  if (!texte.startsWith('=')) return texte;
  let ouvertes = 0;
  let dansTexte = false;
  for (const c of texte) {
    if (c === '"') dansTexte = !dansTexte;
    else if (!dansTexte && c === '(') ouvertes++;
    else if (!dansTexte && c === ')') ouvertes--;
  }
  return ouvertes > 0 && !dansTexte ? texte + ')'.repeat(ouvertes) : texte;
}

export function Tableur({ historique, montrer, feuillesFixes = false }: Props) {
  const { etat, modifier, annuler, retablir, choisirFeuille } = historique;
  const classeur = etat.present;
  const f = etat.f;
  const feuille = classeur.feuilles[f];
  const calcul = useMemo(() => new Calcul(classeur), [classeur]);
  const masquees = useMemo(() => lignesMasquees(feuille, f, calcul), [feuille, f, calcul]);
  const styles = useMemo(() => stylesConditionnels(feuille, f, calcul), [feuille, f, calcul]);

  const [selection, setSelection] = useState<Selection>(unique({ col: 0, ligne: 0 }));
  const [edition, setEdition] = useState<(Edition & { fleches: boolean }) | null>(null);
  // Écriture en cours, lue par valider : deux validations rapprochées (touche puis perte du clavier) n'en font qu'une.
  const editionRef = useRef(edition);
  editionRef.current = edition;
  /** Référence ajoutée à la souris dans la formule en cours : un nouveau clic la remplace. */
  const [pointage, setPointage] = useState<{ debut: number; fin: number } | null>(null);
  const [curseur, setCurseur] = useState(0);
  const [graphiqueChoisi, setGraphiqueChoisi] = useState<string | null>(null);
  const [dialogue, setDialogue] = useState<'mfc' | null>(null);
  const [filtreOuvert, setFiltreOuvert] = useState<{ col: number; x: number; y: number } | null>(null);
  const [palette, setPalette] = useState<'texte' | 'fond' | null>(null);
  const [renommage, setRenommage] = useState<{ f: number; nom: string } | null>(null);
  const [focusGrille, setFocusGrille] = useState(false);
  const [adresseSaisie, setAdresseSaisie] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const saisieCachee = useRef<HTMLTextAreaElement>(null);
  const champCellule = useRef<HTMLInputElement>(null);
  const champBarre = useRef<HTMLInputElement>(null);
  const pressePapiers = useRef<PressePapiers | null>(null);

  const rect = rectangleDe(selection);
  const active = selection.ancre;
  const cleActive = adresse(active.col, active.ligne);
  const celluleActive = feuille.cellules[cleActive];
  const valeurActive = calcul.valeur(f, active.col, active.ligne);
  const styleActif: Style = celluleActive?.st ?? {};

  // Feuille changée (onglet, annulation) : la sélection et l'écriture repartent de zéro.
  useEffect(() => {
    setEdition(null);
    setPointage(null);
    setGraphiqueChoisi(null);
    setFiltreOuvert(null);
  }, [f]);

  /** Le clavier revient à la grille tout de suite : une touche tapée juste après n'est pas perdue. */
  const rendreClavier = useCallback(() => {
    saisieCachee.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => rendreClavier(), [rendreClavier]);

  const champ = () => (edition?.ou === 'barre' ? champBarre.current : champCellule.current);

  // Le champ de la cellule prend le clavier dès qu'une écriture commence dans la cellule.
  useLayoutEffect(() => {
    if (edition?.ou !== 'cellule') return;
    const element = champCellule.current;
    if (element && document.activeElement !== element) {
      element.focus({ preventScroll: true });
      const fin = element.value.length;
      element.setSelectionRange(fin, fin);
    }
  }, [edition?.ou, edition?.position.col, edition?.position.ligne]);

  // Curseur à replacer après une modification faite par le programme (pointage, F4, proposition).
  const curseurVoulu = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (curseurVoulu.current === null) return;
    const element = champ();
    if (element) {
      element.setSelectionRange(curseurVoulu.current, curseurVoulu.current);
      setCurseur(curseurVoulu.current);
    }
    curseurVoulu.current = null;
  });

  const commencer = useCallback(
    (texte: string, ou: Edition['ou'], fleches: boolean, position = selection.ancre) => {
      setGraphiqueChoisi(null);
      setPointage(null);
      setEdition({ position, texte, ou, fleches });
      setCurseur(texte.length);
    },
    [selection.ancre],
  );

  const deplacer = useCallback((dl: number, dc: number, depuis: Position) => {
    setSelection(unique(borne({ col: depuis.col + dc, ligne: depuis.ligne + dl })));
  }, []);

  /** Écriture validée : la saisie entre dans la cellule, puis la sélection se déplace. */
  const valider = useCallback(
    (dl = 0, dc = 0) => {
      const edition = editionRef.current;
      if (!edition) return;
      editionRef.current = null;
      const { position } = edition;
      const cle = adresse(position.col, position.ligne);
      let texte = normaliser(fermerParentheses(edition.texte));
      const fe = classeur.feuilles[f];
      const avant = fe.cellules[cle];
      // Format « Texte » : la saisie reste telle quelle (pas de nombre, pas de formule).
      if (avant?.st?.format === 'texte' && texte && !texte.startsWith("'")) texte = `'${texte}`;
      if (texte !== (avant?.s ?? '')) {
        modifier((c) => {
          const cible = c.feuilles[f];
          ecrire(cible, cle, texte);
          // « 15 % », « 12 € », « 09/12/2026 » : le format suit la saisie.
          const suggestion = texte.startsWith('=') ? undefined : interpreter(texte).format;
          if (suggestion && !cible.cellules[cle]?.st?.format)
            styler(cible, { col1: position.col, ligne1: position.ligne, col2: position.col, ligne2: position.ligne }, (st) => ({ ...st, format: suggestion }));
        });
      }
      setEdition(null);
      setPointage(null);
      if (dl || dc) deplacer(dl, dc, position);
      else setSelection(unique(position));
      rendreClavier();
    },
    [classeur, f, modifier, deplacer, rendreClavier],
  );

  const abandonner = useCallback(() => {
    editionRef.current = null;
    setEdition(null);
    setPointage(null);
    rendreClavier();
  }, [rendreClavier]);

  const changerTexte = (texte: string, position: number) => {
    setEdition((e) => (e ? { ...e, texte } : e));
    setPointage(null);
    setCurseur(position);
  };

  /** Un clic sur la grille pendant l'écriture d'une formule : la cellule ou la plage entre dans la formule. */
  const pointer = (r: Rectangle, debut: boolean): boolean => {
    if (!edition || !edition.texte.startsWith('=')) return false;
    const element = champ();
    const position = element?.selectionStart ?? edition.texte.length;
    const ref = textePlage(r);
    let zone = pointage;
    if (debut) {
      if (zone && position === zone.fin) {
        // Nouveau clic juste après la référence ajoutée : elle est remplacée.
      } else if (attendUneReference(edition.texte, position)) zone = { debut: position, fin: position };
      else return false;
    }
    if (!zone) return false;
    const texte = edition.texte.slice(0, zone.debut) + ref + edition.texte.slice(zone.fin);
    const fin = zone.debut + ref.length;
    setEdition({ ...edition, texte });
    setPointage({ debut: zone.debut, fin });
    curseurVoulu.current = fin;
    return true;
  };

  const touchesEcriture = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!edition) return;
    const { motEnCours } = contexteFrappe(edition.texte, event.currentTarget.selectionStart ?? edition.texte.length);
    const choix = motEnCours ? propositions(motEnCours) : [];
    switch (event.key) {
      case 'Enter':
        event.preventDefault();
        valider(event.shiftKey ? -1 : 1, 0);
        return;
      case 'Tab':
        event.preventDefault();
        if (choix.length && !event.shiftKey) completer(choix[0].nom);
        else valider(0, event.shiftKey ? -1 : 1);
        return;
      case 'Escape':
        event.preventDefault();
        abandonner();
        return;
      case 'F4': {
        event.preventDefault();
        const r = basculerDollar(edition.texte, event.currentTarget.selectionStart ?? 0);
        setEdition({ ...edition, texte: r.saisie });
        curseurVoulu.current = r.curseur;
        return;
      }
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
        if (edition.fleches && edition.ou === 'cellule') {
          event.preventDefault();
          const [dl, dc] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
          valider(dl, dc);
        }
        return;
    }
  };

  /** Proposition choisie : le nom de la fonction remplace le début tapé, suivi de « ( ». */
  const completer = (nom: string) => {
    if (!edition) return;
    const element = champ();
    const position = element?.selectionStart ?? edition.texte.length;
    const { motEnCours } = contexteFrappe(edition.texte, position);
    const debut = position - (motEnCours?.length ?? 0);
    const texte = `${edition.texte.slice(0, debut)}${nom}(${edition.texte.slice(position)}`;
    setEdition({ ...edition, texte });
    curseurVoulu.current = debut + nom.length + 1;
    element?.focus();
  };

  // --- Modifications de la feuille ------------------------------------------------------------------------------

  const modifierFeuille = useCallback(
    (changer: (fe: Feuille, c: Classeur) => boolean | void) => modifier((c, fi) => changer(c.feuilles[fi], c)),
    [modifier],
  );

  const appliquerStyle = (changer: (st: Style) => Style) => modifierFeuille((fe) => styler(fe, rect, changer));

  const basculer = (cle: 'gras' | 'italique' | 'souligne' | 'bordure') => {
    const valeur = !styleActif[cle];
    appliquerStyle((st) => ({ ...st, [cle]: valeur }));
  };

  const effacer = () => {
    modifierFeuille((fe) => {
      let change = false;
      for (const { col, ligne } of cellulesDe(limiter(rect, fe))) {
        const cle = adresse(col, ligne);
        if (fe.cellules[cle]?.s) {
          ecrire(fe, cle, '');
          change = true;
        }
      }
      return change;
    });
  };

  /** Rectangle borné à la partie remplie (une colonne entière ne parcourt pas 1 000 lignes vides). */
  function limiter(r: Rectangle, fe: Feuille): Rectangle {
    const { col, ligne } = etendue(fe);
    return { col1: r.col1, ligne1: r.ligne1, col2: Math.min(r.col2, Math.max(r.col1, col)), ligne2: Math.min(r.ligne2, Math.max(r.ligne1, ligne)) };
  }

  const decimales = (pas: number) => {
    const v = valeurActive;
    const actuelles =
      styleActif.decimales ??
      (styleActif.format === 'nombre' || styleActif.format === 'euro' ? 2 : typeof v === 'number' && !Number.isInteger(v) ? Math.min(9, (afficher(v).split(',')[1] ?? '').length) : 0);
    const n = Math.max(0, Math.min(10, actuelles + pas));
    appliquerStyle((st) => ({ ...st, decimales: n }));
  };

  /** Somme automatique : sous une colonne de nombres, ou dans la cellule choisie (nombres au-dessus). */
  const sommeAuto = () => {
    const estNombre = (c: number, l: number) => typeof calcul.valeur(f, c, l) === 'number';
    if (rect.ligne1 === rect.ligne2 && rect.col1 === rect.col2) {
      const { col, ligne } = active;
      let haut = ligne - 1;
      while (haut >= 0 && estNombre(col, haut)) haut--;
      if (haut === ligne - 1) {
        commencer('=SOMME()', 'cellule', false);
        curseurVoulu.current = 7;
        montrer('Choisir les cellules à additionner, puis Entrée.');
        return;
      }
      const formule = `=SOMME(${textePlage({ col1: col, ligne1: haut + 1, col2: col, ligne2: ligne - 1 })})`;
      modifierFeuille((fe) => ecrire(fe, cleActive, formule));
      montrer(`${cleActive} : ${formule}`);
      return;
    }
    const ligneTotal = Math.min(LIGNES_MAX - 1, rect.ligne2 + 1);
    modifierFeuille((fe) => {
      for (let c = rect.col1; c <= rect.col2; c++) ecrire(fe, adresse(c, ligneTotal), `=SOMME(${textePlage({ col1: c, ligne1: rect.ligne1, col2: c, ligne2: rect.ligne2 })})`);
    });
    setSelection({ ancre: { col: rect.col1, ligne: ligneTotal }, fin: { col: rect.col2, ligne: ligneTotal } });
  };

  /** Tableau visé par le tri et le filtre : la plage choisie, ou les cellules remplies autour de la cellule active. */
  const tableauVise = (): Rectangle => {
    if (rect.col1 !== rect.col2 || rect.ligne1 !== rect.ligne2) return limiter(rect, feuille);
    return zoneAutour(feuille, active.col, active.ligne);
  };

  /** La première ligne est-elle une ligne d'en-têtes ? (des textes au-dessus d'au moins une colonne de nombres) */
  const aDesEntetes = (r: Rectangle) => {
    if (r.ligne2 === r.ligne1) return false;
    let textes = 0;
    let differents = 0;
    for (let c = r.col1; c <= r.col2; c++) {
      const haut = calcul.valeur(f, c, r.ligne1);
      const dessous = calcul.valeur(f, c, r.ligne1 + 1);
      if (haut === null) continue;
      if (typeof haut !== 'string') return false;
      textes++;
      if (typeof dessous !== 'string' || feuille.cellules[adresse(c, r.ligne1)]?.st?.gras) differents++;
    }
    return textes > 0 && differents > 0;
  };

  const trierTableau = (croissant: boolean, col = active.col, plage?: Rectangle) => {
    const r = plage ?? tableauVise();
    if (r.ligne2 <= r.ligne1 && !plage) {
      montrer('Rien à trier : choisir une cellule d’un tableau.');
      return;
    }
    const enTete = plage ? true : aDesEntetes(r);
    modifierFeuille((fe, c) => trier(fe, f, new Calcul(c), r, [{ col, croissant }], enTete));
    montrer(`Tableau ${textePlage(r)} trié ${croissant ? 'du plus petit au plus grand' : 'du plus grand au plus petit'}${enTete ? ' (ligne d’en-têtes gardée en haut)' : ''}.`);
  };

  const basculerFiltre = () => {
    if (feuille.filtre) {
      modifierFeuille((fe) => {
        fe.filtre = null;
      });
      setFiltreOuvert(null);
      montrer('Filtre retiré : toutes les lignes sont visibles.');
      return;
    }
    const r = tableauVise();
    if (r.ligne2 <= r.ligne1) {
      montrer('Rien à filtrer : choisir une cellule d’un tableau, dont la première ligne porte les titres des colonnes.');
      return;
    }
    modifierFeuille((fe) => {
      fe.filtre = { plage: textePlage(r), masques: {} };
    });
    montrer('Filtre en place : les flèches de la ligne d’en-têtes choisissent les valeurs affichées.');
  };

  const nouveauGraphique = () => {
    const r = tableauVise();
    if (r.col1 === r.col2 && r.ligne1 === r.ligne2) {
      montrer('Choisir d’abord les données du graphique : les étiquettes dans la première colonne, les nombres à côté.');
      return;
    }
    const nomSerie = r.col2 > r.col1 ? calcul.valeur(f, r.col1 + 1, r.ligne1) : calcul.valeur(f, r.col1, r.ligne1);
    let x = 0;
    for (let c = 0; c <= r.col2; c++) x += feuille.largeurs[c] ?? LARGEUR_COLONNE;
    const g: Graphique = {
      id: identifiant('g'),
      type: 'colonnes',
      plage: textePlage(r),
      titre: typeof nomSerie === 'string' ? nomSerie : '',
      legende: r.col2 - r.col1 > 1,
      x: x + 24,
      y: r.ligne1 * HAUTEUR_LIGNE,
      largeur: 440,
      hauteur: 280,
    };
    modifierFeuille((fe) => {
      fe.graphiques.push(g);
    });
    setGraphiqueChoisi(g.id);
  };

  const changerGraphique = (id: string, changement: Partial<Graphique>) =>
    modifierFeuille((fe) => {
      const g = fe.graphiques.find((x) => x.id === id);
      if (!g) return false;
      Object.assign(g, changement);
    });

  // Geste à la souris (graphique déplacé, colonne élargie) : une seule étape d'historique pour tout le geste.
  const geste = useRef<string | null>(null);
  const pendantGeste = (cle: string, changer: (fe: Feuille) => boolean | void) => {
    if (geste.current === cle) {
      historique.prolonger((c, fi) => changer(c.feuilles[fi]));
      return;
    }
    geste.current = cle;
    modifierFeuille(changer);
    const fin = () => {
      geste.current = null;
      window.removeEventListener('mouseup', fin);
    };
    window.addEventListener('mouseup', fin);
  };

  const deplacerGraphique = (id: string, changement: Partial<Graphique>) =>
    pendantGeste(`g${id}`, (fe) => {
      const g = fe.graphiques.find((x) => x.id === id);
      if (!g) return false;
      Object.assign(g, changement);
    });

  const supprimerGraphique = (id: string) => {
    modifierFeuille((fe) => {
      fe.graphiques = fe.graphiques.filter((g) => g.id !== id);
    });
    setGraphiqueChoisi(null);
    rendreClavier();
  };

  const changerLargeur = (col: number, largeur: number | null) => {
    if (largeur === null) {
      // Double clic sur le bord : la colonne s'ajuste à son contenu.
      let plus = 4;
      const { ligne } = etendue(feuille);
      for (let l = 0; l <= ligne; l++) plus = Math.max(plus, afficher(calcul.valeur(f, col, l), feuille.cellules[adresse(col, l)]?.st).length);
      largeur = Math.min(480, Math.max(40, Math.round(plus * 7.4 + 14)));
    }
    const l = largeur;
    pendantGeste(`col${col}`, (fe) => {
      fe.largeurs[col] = l;
    });
  };

  /** Lignes (ou colonnes) de la sélection insérées avant elle, ou supprimées. */
  const structure = (axe: Axe, inserer: boolean) => {
    const debut = axe === 'ligne' ? rect.ligne1 : rect.col1;
    const nombre = axe === 'ligne' ? rect.ligne2 - rect.ligne1 + 1 : rect.col2 - rect.col1 + 1;
    const max = axe === 'ligne' ? LIGNES_MAX : COLONNES_MAX;
    const nom = axe === 'ligne' ? ['ligne', 'lignes'] : ['colonne', 'colonnes'];
    if (nombre >= max) {
      montrer(`Impossible de ${inserer ? 'insérer' : 'supprimer'} toutes les ${nom[1]} de la feuille.`, true);
      return;
    }
    if (inserer) {
      const { col, ligne } = etendue(feuille);
      if ((axe === 'ligne' ? ligne : col) + nombre >= max) {
        montrer(`Pas de place : la feuille compte ${max} ${nom[1]}, et les dernières sont remplies.`, true);
        return;
      }
    }
    modifier((c, fi) => changerStructure(c, fi, { axe, debut, n: inserer ? nombre : -nombre }));
    const texte = `${nombre} ${nom[nombre > 1 ? 1 : 0]}`;
    montrer(inserer ? `${texte} ${nombre > 1 ? 'insérées' : 'insérée'} : les formules suivent.` : `${texte} ${nombre > 1 ? 'supprimées' : 'supprimée'}. Annuler (Ctrl+Z) les fait revenir.`);
    rendreClavier();
  };

  const effacerMiseEnForme = () =>
    modifierFeuille((fe) => {
      for (const { col, ligne } of cellulesDe(limiter(rect, fe))) {
        const cle = adresse(col, ligne);
        const cellule = fe.cellules[cle];
        if (!cellule?.st) continue;
        if (cellule.s) fe.cellules[cle] = { s: cellule.s };
        else delete fe.cellules[cle];
      }
    });

  // --- Presse-papiers ----------------------------------------------------------------------------------------------

  const texteSelection = () => {
    const r = limiter(rect, feuille);
    const lignes: string[] = [];
    for (let l = r.ligne1; l <= r.ligne2; l++) {
      if (masquees.has(l)) continue;
      const cases: string[] = [];
      for (let c = r.col1; c <= r.col2; c++) cases.push(afficher(calcul.valeur(f, c, l), feuille.cellules[adresse(c, l)]?.st).replace(/[\t\n]/g, ' '));
      lignes.push(cases.join('\t'));
    }
    return lignes.join('\n');
  };

  /** Ctrl+C ou Ctrl+X : le texte des cellules part dans le presse-papiers du système, les formules restent ici. */
  const preparerCopie = (couper: boolean) => {
    const r = limiter(rect, feuille);
    const texte = texteSelection();
    const cellules: Array<Cellule | undefined> = [];
    for (const { col, ligne } of cellulesDe(r)) {
      const cellule = feuille.cellules[adresse(col, ligne)];
      cellules.push(cellule ? copie(cellule) : undefined);
    }
    pressePapiers.current = {
      texte,
      largeur: r.col2 - r.col1 + 1,
      hauteur: r.ligne2 - r.ligne1 + 1,
      cellules,
      origine: { col: r.col1, ligne: r.ligne1 },
      couper: couper ? { f, r } : null,
    };
    const zone = saisieCachee.current;
    if (zone) {
      zone.value = texte || ' ';
      zone.select();
    }
    if (couper) montrer('Cellules coupées : les coller à leur nouvelle place (Ctrl+V).');
  };

  const coller = (texte: string) => {
    const interne = pressePapiers.current;
    const memeTexte = interne && texte.replace(/\r\n/g, '\n').replace(/\n$/, '') === interne.texte;
    if (interne && (memeTexte || !texte)) {
      const { largeur, hauteur, cellules, origine, couper } = interne;
      modifier((c, fi) => {
        const fe = c.feuilles[fi];
        if (couper) {
          const source = c.feuilles[couper.f];
          for (const { col, ligne } of cellulesDe(couper.r)) delete source.cellules[adresse(col, ligne)];
        }
        // La plage choisie, si elle est un multiple de la copie ; sinon une seule fois la copie.
        const fois = (n: number, taille: number) => (n % taille === 0 ? n / taille : 1);
        const repL = fois(rect.ligne2 - rect.ligne1 + 1, hauteur);
        const repC = fois(rect.col2 - rect.col1 + 1, largeur);
        for (let i = 0; i < hauteur * repL; i++)
          for (let j = 0; j < largeur * repC; j++) {
            const col = rect.col1 + j;
            const ligne = rect.ligne1 + i;
            if (col >= COLONNES_MAX || ligne >= LIGNES_MAX) continue;
            const cellule = cellules[(i % hauteur) * largeur + (j % largeur)];
            const cle = adresse(col, ligne);
            if (!cellule) delete fe.cellules[cle];
            else fe.cellules[cle] = { ...copie(cellule), s: couper ? cellule.s : decaler(cellule.s, ligne - (origine.ligne + (i % hauteur)), col - (origine.col + (j % largeur))) };
          }
      });
      if (couper) pressePapiers.current = null;
      return;
    }
    // Texte venu d'ailleurs : une ligne par ligne, des tabulations entre les cellules.
    const lignes = texte.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
    modifierFeuille((fe) => {
      lignes.forEach((ligne, i) =>
        ligne.split('\t').forEach((brut, j) => {
          const col = rect.col1 + j;
          const l = rect.ligne1 + i;
          if (col < COLONNES_MAX && l < LIGNES_MAX) ecrire(fe, adresse(col, l), brut.trim());
        }),
      );
    });
  };

  // --- Clavier de la grille ------------------------------------------------------------------------------------------

  /** Ctrl+flèche : jusqu'au bord du bloc de cellules remplies. */
  const saut = (p: Position, dl: number, dc: number): Position => {
    const rempli = (q: Position) => (feuille.cellules[adresse(q.col, q.ligne)]?.s ?? '') !== '';
    const dedans = (q: Position) => q.col >= 0 && q.ligne >= 0 && q.col < COLONNES_MAX && q.ligne < LIGNES_MAX;
    let q = p;
    const suivant = (x: Position) => ({ col: x.col + dc, ligne: x.ligne + dl });
    if (rempli(q) && dedans(suivant(q)) && rempli(suivant(q))) {
      while (dedans(suivant(q)) && rempli(suivant(q))) q = suivant(q);
      return q;
    }
    q = suivant(q);
    while (dedans(q) && !rempli(q)) q = suivant(q);
    return dedans(q) ? q : borne({ col: dc > 0 ? COLONNES_MAX - 1 : dc < 0 ? 0 : p.col, ligne: dl > 0 ? LIGNES_MAX - 1 : dl < 0 ? 0 : p.ligne });
  };

  const touchesGrille = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    const mod = event.ctrlKey || event.metaKey;
    const fleches: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (event.key in fleches) {
      event.preventDefault();
      const [dl, dc] = fleches[event.key];
      const depart = event.shiftKey ? selection.fin : selection.ancre;
      let cible = mod ? saut(depart, dl, dc) : borne({ col: depart.col + dc, ligne: depart.ligne + dl });
      // Les lignes masquées par le filtre sont sautées.
      while (dl && masquees.has(cible.ligne) && cible.ligne > 0 && cible.ligne < LIGNES_MAX - 1) cible = { ...cible, ligne: cible.ligne + dl };
      setSelection(event.shiftKey ? { ancre: selection.ancre, fin: cible } : unique(cible));
      return;
    }
    if (mod) {
      const cle = event.key.toLowerCase();
      if (cle === 'z' && !event.shiftKey) (event.preventDefault(), annuler());
      else if (cle === 'y' || (cle === 'z' && event.shiftKey)) (event.preventDefault(), retablir());
      else if (cle === 'b') (event.preventDefault(), basculer('gras'));
      else if (cle === 'i') (event.preventDefault(), basculer('italique'));
      else if (cle === 'u') (event.preventDefault(), basculer('souligne'));
      else if (cle === 'a') (event.preventDefault(), setSelection({ ancre: { col: 0, ligne: 0 }, fin: { col: COLONNES_MAX - 1, ligne: LIGNES_MAX - 1 } }));
      else if (cle === 'c') preparerCopie(false);
      else if (cle === 'x') preparerCopie(true);
      else if (cle === 'v' && saisieCachee.current) saisieCachee.current.value = '';
      else if (event.key === 'Home') (event.preventDefault(), setSelection(unique({ col: 0, ligne: 0 })));
      return;
    }
    switch (event.key) {
      case 'Enter':
      case 'Tab': {
        event.preventDefault();
        const recul = event.shiftKey ? -1 : 1;
        const [dl, dc] = event.key === 'Enter' ? [recul, 0] : [0, recul];
        deplacer(dl, dc, selection.ancre);
        return;
      }
      case 'F2':
        event.preventDefault();
        commencer(celluleActive?.s ?? '', 'cellule', false);
        return;
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        if (graphiqueChoisi) supprimerGraphique(graphiqueChoisi);
        else effacer();
        return;
      case 'Escape':
        setGraphiqueChoisi(null);
        return;
      case 'Home':
        event.preventDefault();
        setSelection(unique({ col: 0, ligne: selection.ancre.ligne }));
        return;
      case 'PageDown':
      case 'PageUp': {
        event.preventDefault();
        const pas = event.key === 'PageDown' ? 20 : -20;
        setSelection(unique(borne({ col: selection.ancre.col, ligne: selection.ancre.ligne + pas })));
        return;
      }
    }
  };

  /** Ce qui est tapé dans la grille (lettre, accent, chiffre, « = ») commence l'écriture de la cellule. */
  const frappeGrille = (event: React.FormEvent<HTMLTextAreaElement>) => {
    const zone = event.currentTarget;
    const texte = zone.value;
    if ((event.nativeEvent as InputEvent).isComposing) return;
    zone.value = '';
    if (!texte || texte === pressePapiers.current?.texte) return;
    if (edition) setEdition({ ...edition, texte: edition.texte + texte });
    else commencer(texte, 'cellule', true);
  };

  // --- Rendu ---------------------------------------------------------------------------------------------------------

  const citees = useMemo(() => (edition ? plagesCitees(edition.texte, feuille.nom) : []), [edition, feuille.nom]);
  const contexte = edition ? contexteFrappe(edition.texte, curseur) : null;
  const choix = contexte?.motEnCours ? propositions(contexte.motEnCours) : [];
  const graphique = feuille.graphiques.find((g) => g.id === graphiqueChoisi) ?? null;

  const aide = edition && (choix.length || contexte?.fonction) ? (
    <div className="aide-frappe" onMouseDown={(event) => event.preventDefault()}>
      {choix.length ? (
        <ul>
          {choix.map((x, i) => (
            <li key={x.nom}>
              <button type="button" onClick={() => completer(x.nom)}>
                <strong>{x.nom}</strong>
                <span>{x.role}</span>
                {i === 0 ? <kbd>Tab</kbd> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : contexte?.fonction ? (
        <div className="syntaxe">
          <code>{surligner(contexte.fonction.syntaxe, contexte.argument)}</code>
          <span>{contexte.fonction.role}</span>
        </div>
      ) : null}
    </div>
  ) : null;

  const statistiques = useMemo(() => {
    if (rect.col1 === rect.col2 && rect.ligne1 === rect.ligne2) return null;
    const r = limiter(rect, feuille);
    let somme = 0;
    let nombres = 0;
    let remplies = 0;
    for (const { col, ligne } of cellulesDe(r)) {
      if (masquees.has(ligne)) continue;
      const v = calcul.valeur(f, col, ligne);
      if (v !== null && v !== '') remplies++;
      if (typeof v === 'number') {
        somme += v;
        nombres++;
      }
    }
    return { somme, nombres, remplies };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rect.col1, rect.col2, rect.ligne1, rect.ligne2, feuille, calcul, masquees, f]);

>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
  const ajouterFeuille = () => {
    modifier((c) => {
      let n = c.feuilles.length + 1;
      while (c.feuilles.some((x) => x.nom.toLowerCase() === `feuille${n}`)) n++;
      c.feuilles.push(feuilleVide(`Feuille${n}`));
<<<<<<< HEAD
      c.active = c.feuilles.length - 1;
    });
  };
  const renommer = (index: number, nom: string) => {
    const propre = nom.trim().replace(/[\\/?*[\]:]/g, '').slice(0, 31);
    setRenommage(null);
    const ancien = classeur.feuilles[index].nom;
    if (!propre || propre === ancien) return focaliser();
    if (classeur.feuilles.some((x, i) => i !== index && x.nom.toLowerCase() === propre.toLowerCase())) return montrer(`Une feuille s’appelle déjà « ${propre} ».`, true);
=======
    });
    choisirFeuille(classeur.feuilles.length);
  };

  const renommer = (index: number, nom: string) => {
    const propre = nom.trim().slice(0, 31);
    setRenommage(null);
    rendreClavier();
    const ancien = classeur.feuilles[index].nom;
    if (!propre || propre === ancien) return;
    if (/[!:'\\/?*[\]]/.test(propre)) {
      montrer('Un nom de feuille ne peut pas contenir ! : \' \\ / ? * [ ].', true);
      return;
    }
    if (classeur.feuilles.some((x, i) => i !== index && x.nom.toLowerCase() === propre.toLowerCase())) {
      montrer(`Une feuille s’appelle déjà « ${propre} ».`, true);
      return;
    }
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
    modifier((c) => {
      c.feuilles[index].nom = propre;
      for (const fe of c.feuilles) for (const cellule of Object.values(fe.cellules)) cellule.s = renommerFeuille(cellule.s, ancien, propre);
    });
<<<<<<< HEAD
    focaliser();
  };
  const supprimerFeuille = (index: number) => {
    if (classeur.feuilles.length < 2) return;
    modifier((c) => {
      c.feuilles.splice(index, 1);
      c.active = Math.max(0, Math.min(c.active, c.feuilles.length - 1));
    });
    montrer('Feuille supprimée (Ctrl+Z pour la retrouver).');
  };

  // --- Rendu -------------------------------------------------------------------------------------------------------
  const premierRang = Math.max(0, Math.floor((defilement.haut - HAUTEUR_ENTETE) / H) - 4);
  const dernierRang = Math.min(lignes.length - 1, Math.ceil((defilement.haut + defilement.hauteur) / H) + 4);
  const premiereCol = Math.max(0, positions.findIndex((p) => p + LARGEUR_NUMEROS >= defilement.gauche) - 2);
  let derniereCol = positions.findIndex((p) => p > defilement.gauche + defilement.largeur);
  derniereCol = derniereCol < 0 ? nbCols - 1 : Math.min(nbCols - 1, derniereCol + 1);

  const plageFiltre = feuille.filtre ? lirePlage(feuille.filtre.plage) : null;
  const referencesEdition = useMemo(() => {
    if (!edition?.texte.startsWith('=')) return [];
    try {
      const liste: Array<{ r: Rectangle; couleur: string }> = [];
      const toks = jetons(edition.texte.slice(1));
      toks.forEach((j, i) => {
        if (j.t !== 'ref' || (j.feuille !== null && j.feuille.toLowerCase() !== feuille.nom.toLowerCase())) return;
        const precedent = toks[i - 1];
        if (precedent?.t === 'op' && precedent.v === ':') return;
        const suivant = toks[i + 1];
        const fin = suivant?.t === 'op' && suivant.v === ':' && toks[i + 2]?.t === 'ref' ? toks[i + 2] : null;
        const r = fin && fin.t === 'ref' ? ordonner({ col1: j.col, ligne1: j.ligne, col2: fin.col, ligne2: fin.ligne }) : { col1: j.col, ligne1: j.ligne, col2: j.col, ligne2: j.ligne };
        liste.push({ r, couleur: COULEURS_REFERENCES[liste.length % COULEURS_REFERENCES.length] });
      });
      return liste;
    } catch {
      return [];
    }
  }, [edition?.texte, feuille.nom]);

  const cadre = (r: Rectangle): CSSProperties => {
    const y1 = yLigne(r.ligne1);
    let y2 = yLigne(r.ligne2) + (masquees.has(r.ligne2) ? 0 : H);
    if (y2 < y1) y2 = y1;
    return { left: xCol(r.col1), top: y1, width: xCol(r.col2 + 1) - xCol(r.col1), height: y2 - y1 };
  };

  const valeurActive: Valeur = calcul.valeur(f, actif.col, actif.ligne);
  const cibleGlisse = glisse?.type === 'poignee' ? cibleRecopie(glisse.cible) : null;

  const cellulesRendues = [];
  for (let rang = premierRang; rang <= dernierRang; rang++) {
    const l = lignes[rang];
    const y = HAUTEUR_ENTETE + rang * H;
    const enLigne = l >= rect.ligne1 && l <= rect.ligne2;
    cellulesRendues.push(
      <div
        key={`n${l}`}
        className={`numero${enLigne ? ' actif' : ''}`}
        style={{ top: y, left: defilement.gauche }}
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          selectionnerLigne(l, e.shiftKey);
        }}
      >
        {l + 1}
      </div>,
    );
    for (let c = premiereCol; c <= derniereCol; c++) {
      const cle = adresse(c, l);
      const cellule = feuille.cellules[cle];
      const v = cellule ? calcul.valeur(f, c, l) : null;
      const st = cellule?.st;
      const cond = mfc.get(cle);
      if (!cellule && !cond) continue;
      const texte = afficher(v, st);
      const alignement = st?.align ?? (typeof v === 'number' ? 'droite' : typeof v === 'boolean' || estErreur(v) ? 'centre' : 'gauche');
      const voisineVide = !feuille.cellules[adresse(c + 1, l)]?.s;
      const deborde = typeof v === 'string' && alignement === 'gauche' && voisineVide && texte.length * 7 > largeurs[c];
      const style: CSSProperties = {
        left: xCol(c),
        top: y,
        width: largeurs[c],
        fontWeight: st?.gras || cond?.gras ? 700 : undefined,
        fontStyle: st?.italique ? 'italic' : undefined,
        textDecoration: st?.souligne ? 'underline' : undefined,
        color: cond?.couleur ?? st?.couleur,
        background: cond?.fond ?? st?.fond,
        textAlign: alignement === 'gauche' ? 'left' : alignement === 'centre' ? 'center' : 'right',
      };
      cellulesRendues.push(
        <div key={cle} className={`cellule${deborde ? ' deborde' : ''}${st?.bordure ? ' bordee' : ''}${estErreur(v) ? ' erreur' : ''}`} style={style} title={estErreur(v) ? v.explication : undefined}>
          {texte}
        </div>,
      );
    }
  }

  // Quadrillage : les lignes viennent du fond de la grille (hauteur fixe), les colonnes de traits fins (largeurs variables).
  const traits = [];
  const entetes = [];
  for (let c = premiereCol; c <= derniereCol; c++) {
    const enCol = c >= rect.col1 && c <= rect.col2;
    traits.push(<div key={`t${c}`} className="trait-col" style={{ left: xCol(c + 1) - 1 }} />);
    entetes.push(
      <div
        key={c}
        className={`entete-col${enCol ? ' actif' : ''}`}
        style={{ left: xCol(c), width: largeurs[c], top: defilement.haut }}
        onMouseDown={(e) => {
          e.preventDefault();
          selectionnerColonne(c, e.shiftKey);
        }}
      >
        {lettres(c)}
        <span
          className="poignee-largeur"
          title="Glisser pour changer la largeur, double-clic pour l’ajuster au contenu"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setGlisse({ type: 'largeur', col: c, x0: e.clientX, l0: largeurs[c], l: largeurs[c] });
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            ajusterLargeur(c);
          }}
        />
      </div>,
    );
  }

  // Positions de la cellule active (saisie dans la cellule).
  const xActif = xCol(actif.col);
  const yActif = yLigne(actif.ligne);
  const largeurSaisie = edition ? Math.max(largeurs[actif.col] ?? LARGEUR_COLONNE, Math.min(520, (edition.texte.length + 2) * 7.6)) : largeurs[actif.col] ?? LARGEUR_COLONNE;

  const stats = useMemo(() => {
    if (rect.col1 === rect.col2 && rect.ligne1 === rect.ligne2) return null;
    let n = 0;
    let somme = 0;
    let nonVides = 0;
    for (let l = rect.ligne1; l <= Math.min(rect.ligne2, ext.ligne); l++) {
      if (masquees.has(l)) continue;
      for (let c = rect.col1; c <= Math.min(rect.col2, ext.col); c++) {
        const v = calcul.valeur(f, c, l);
        if (v !== null && v !== '') nonVides++;
        if (typeof v === 'number') {
          n++;
          somme += v;
        }
      }
    }
    return { n, somme, nonVides };
  }, [rect.col1, rect.col2, rect.ligne1, rect.ligne2, calcul, f, masquees, ext]);

  const ouvrirGraphique = () => {
    setDialogue({ type: 'graphique' });
  };

  return (
    <div
      className="tableur"
      onBlur={(e) => {
        // La main passe hors du tableur (bouton « Vérifier », menu, autre fenêtre) : la saisie en cours est validée.
        if (edition && !e.currentTarget.contains(e.relatedTarget as Node | null)) valider(null, false);
      }}
    >
      <div className="outils" role="toolbar" aria-label="Outils du tableur">
        <div className="outils-groupe">
          <button type="button" onClick={annuler} disabled={!peutAnnuler} title="Annuler (Ctrl+Z)">
            <IconeAnnuler />
          </button>
          <button type="button" onClick={retablir} disabled={!peutRetablir} title="Rétablir (Ctrl+Y)">
=======
  };

  const supprimerFeuille = async (index: number) => {
    if (classeur.feuilles.length < 2) return;
    const nom = classeur.feuilles[index].nom;
    if (!(await api.confirmer(`Supprimer la feuille « ${nom} » et tout son contenu ? (Annuler, Ctrl+Z, la fait revenir.)`, 'Supprimer'))) return;
    modifier((c) => {
      c.feuilles.splice(index, 1);
    });
    choisirFeuille(Math.max(0, Math.min(index, classeur.feuilles.length - 2)));
  };

  const erreurActive = estErreur(valeurActive) ? valeurActive : null;
  const texteBarre = edition ? edition.texte : (celluleActive?.s ?? '');

  return (
    <div className="tableur">
      <div className="outils" role="toolbar" aria-label="Mise en forme et données">
        <div className="outils-groupe">
          <button type="button" onClick={annuler} disabled={!etat.passe.length} title="Annuler (Ctrl+Z)" aria-label="Annuler">
            <IconeAnnuler />
          </button>
          <button type="button" onClick={retablir} disabled={!etat.futur.length} title="Rétablir (Ctrl+Y)" aria-label="Rétablir">
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
            <IconeRetablir />
          </button>
        </div>
        <div className="outils-groupe">
<<<<<<< HEAD
          <button type="button" className={styleActif.gras ? 'actif' : undefined} onClick={() => basculer('gras')} title="Gras (Ctrl+B)">
            <span className="icone-texte">G</span>
          </button>
          <button type="button" className={styleActif.italique ? 'actif' : undefined} onClick={() => basculer('italique')} title="Italique (Ctrl+I)">
            <span className="icone-texte italique">I</span>
          </button>
          <button type="button" className={styleActif.souligne ? 'actif' : undefined} onClick={() => basculer('souligne')} title="Souligné (Ctrl+U)">
            <span className="icone-texte souligne">S</span>
          </button>
          <span className="ancre-menu">
            <button type="button" onClick={() => setPalette(palette === 'couleur' ? null : 'couleur')} title="Couleur du texte">
              <span className="icone-texte">A</span>
              <span className="trait-couleur" style={{ background: styleActif.couleur ?? 'currentColor' }} />
            </button>
            {palette === 'couleur' ? (
              <Palette
                titre="Couleur du texte"
                choisir={(couleur) => {
                  setPalette(null);
                  mettreEnForme((st) => ({ ...st, couleur }));
=======
          <button type="button" className={styleActif.gras ? 'actif' : undefined} onClick={() => basculer('gras')} title="Gras (Ctrl+B)" aria-label="Gras">
            <span className="icone-texte">G</span>
          </button>
          <button type="button" className={styleActif.italique ? 'actif' : undefined} onClick={() => basculer('italique')} title="Italique (Ctrl+I)" aria-label="Italique">
            <span className="icone-texte" style={{ fontStyle: 'italic' }}>
              I
            </span>
          </button>
          <button type="button" className={styleActif.souligne ? 'actif' : undefined} onClick={() => basculer('souligne')} title="Souligné (Ctrl+U)" aria-label="Souligné">
            <span className="icone-texte" style={{ textDecoration: 'underline' }}>
              S
            </span>
          </button>
          <div className="ancre-palette">
            <button type="button" onClick={() => setPalette(palette === 'texte' ? null : 'texte')} title="Couleur du texte" aria-label="Couleur du texte">
              <span className="icone-texte" style={{ borderBottom: `3px solid ${styleActif.couleur ?? 'currentColor'}` }}>
                A
              </span>
            </button>
            {palette === 'texte' ? (
              <Palette
                couleurs={COULEURS_TEXTE}
                choisir={(couleur) => {
                  appliquerStyle((st) => ({ ...st, couleur }));
                  setPalette(null);
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
                }}
                fermer={() => setPalette(null)}
              />
            ) : null}
<<<<<<< HEAD
          </span>
          <span className="ancre-menu">
            <button type="button" onClick={() => setPalette(palette === 'fond' ? null : 'fond')} title="Couleur de fond">
=======
          </div>
          <div className="ancre-palette">
            <button type="button" onClick={() => setPalette(palette === 'fond' ? null : 'fond')} title="Couleur de fond" aria-label="Couleur de fond">
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
              <span className="pot" style={{ background: styleActif.fond ?? 'transparent' }} />
            </button>
            {palette === 'fond' ? (
              <Palette
<<<<<<< HEAD
                titre="Couleur de fond"
                claires
                choisir={(fond) => {
                  setPalette(null);
                  mettreEnForme((st) => ({ ...st, fond }));
=======
                couleurs={COULEURS_FOND}
                choisir={(fond) => {
                  appliquerStyle((st) => ({ ...st, fond }));
                  setPalette(null);
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
                }}
                fermer={() => setPalette(null)}
              />
            ) : null}
<<<<<<< HEAD
          </span>
          <button type="button" className={styleActif.bordure ? 'actif' : undefined} onClick={() => basculer('bordure')} title="Bordures autour des cellules">
=======
          </div>
          <button type="button" className={styleActif.bordure ? 'actif' : undefined} onClick={() => basculer('bordure')} title="Bordures autour des cellules" aria-label="Bordures">
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
            <IconeBordure />
          </button>
        </div>
        <div className="outils-groupe">
          {(['gauche', 'centre', 'droite'] as const).map((cote) => (
            <button
<<<<<<< HEAD
              key={cote}
              type="button"
              className={styleActif.align === cote ? 'actif' : undefined}
              onClick={() => mettreEnForme((st) => ({ ...st, align: st.align === cote ? undefined : cote }))}
              title={{ gauche: 'Aligner à gauche', centre: 'Centrer', droite: 'Aligner à droite' }[cote]}
=======
              type="button"
              key={cote}
              className={styleActif.align === cote ? 'actif' : undefined}
              onClick={() => appliquerStyle((st) => ({ ...st, align: st.align === cote ? undefined : cote }))}
              title={`Aligner ${cote === 'gauche' ? 'à gauche' : cote === 'centre' ? 'au centre' : 'à droite'}`}
              aria-label={`Aligner ${cote}`}
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
            >
              <IconeAligner cote={cote} />
            </button>
          ))}
        </div>
        <div className="outils-groupe">
          <select
            value={styleActif.format ?? 'standard'}
<<<<<<< HEAD
            onChange={(e) => {
              const format = e.target.value as Format;
              mettreEnForme((st) => ({ ...st, format: format === 'standard' ? undefined : format, decimales: undefined }));
            }}
            title="Format des nombres"
          >
            {FORMATS.map(([valeur, nom]) => (
              <option key={valeur} value={valeur}>
                {nom}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => changerDecimales(-1)} title="Une décimale de moins">
            <span className="icone-texte petit">,0←</span>
          </button>
          <button type="button" onClick={() => changerDecimales(1)} title="Une décimale de plus">
            <span className="icone-texte petit">,00→</span>
          </button>
        </div>
        <div className="outils-groupe">
          <span className="ancre-menu">
            <button type="button" onClick={() => setMenuSomme(!menuSomme)} title="Insérer une fonction">
              <IconeSomme /> Fonction
            </button>
            {menuSomme ? (
              <div className="menu" onMouseLeave={() => setMenuSomme(false)}>
                {[
                  ['SOMME', 'Somme'],
                  ['MOYENNE', 'Moyenne'],
                  ['MIN', 'Minimum'],
                  ['MAX', 'Maximum'],
                  ['NB', 'Nombre de valeurs'],
                  ['NB.SI', 'Compter si… (NB.SI)'],
                  ['SI', 'Condition (SI)'],
                  ['ARRONDI', 'Arrondi'],
                ].map(([nom, libelle]) => (
                  <button key={nom} type="button" onClick={() => inserer(nom)}>
                    <code>{nom}</code> {libelle}
                  </button>
                ))}
              </div>
            ) : null}
          </span>
        </div>
        <div className="outils-groupe">
          <button type="button" onClick={() => trierRapide(true)} title="Trier du plus petit au plus grand (A → Z) selon la colonne de la cellule active">
            <IconeTriCroissant />
          </button>
          <button type="button" onClick={() => trierRapide(false)} title="Trier du plus grand au plus petit (Z → A)">
            <IconeTriDecroissant />
          </button>
          <button type="button" onClick={() => setDialogue({ type: 'tri' })} title="Tri sur plusieurs colonnes">
            Trier…
          </button>
          <button type="button" className={feuille.filtre ? 'actif' : undefined} onClick={basculerFiltre} title="Filtrer le tableau (flèches dans la ligne d’en-tête)">
            <IconeFiltre /> Filtre
          </button>
        </div>
        <div className="outils-groupe">
          <button type="button" className={feuille.regles.length ? 'actif' : undefined} onClick={() => setDialogue({ type: 'mfc' })} title="Mise en forme conditionnelle">
            <IconeMfc /> Mise en forme
          </button>
          <button type="button" onClick={ouvrirGraphique} title="Insérer un graphique à partir des cellules sélectionnées">
=======
            onChange={(event) => {
              const format = event.target.value as Format;
              appliquerStyle((st) => ({ ...st, format: format === 'standard' ? undefined : format, decimales: undefined }));
              rendreClavier();
            }}
            title="Format des nombres"
            aria-label="Format des nombres"
          >
            {FORMATS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => decimales(-1)} title="Une décimale de moins" aria-label="Moins de décimales">
            <span className="icone-texte petite">,0←</span>
          </button>
          <button type="button" onClick={() => decimales(1)} title="Une décimale de plus" aria-label="Plus de décimales">
            <span className="icone-texte petite">,00→</span>
          </button>
        </div>
        <div className="outils-groupe">
          <button type="button" onClick={sommeAuto} title="Somme automatique : sous une colonne de nombres" aria-label="Somme automatique">
            <IconeSomme />
          </button>
          <button type="button" onClick={() => trierTableau(true)} title="Trier du plus petit au plus grand (A → Z), selon la colonne de la cellule choisie" aria-label="Trier par ordre croissant">
            <IconeTriCroissant />
          </button>
          <button type="button" onClick={() => trierTableau(false)} title="Trier du plus grand au plus petit (Z → A), selon la colonne de la cellule choisie" aria-label="Trier par ordre décroissant">
            <IconeTriDecroissant />
          </button>
          <button type="button" className={feuille.filtre ? 'actif' : undefined} onClick={basculerFiltre} title={feuille.filtre ? 'Retirer le filtre' : 'Filtrer le tableau'} aria-label="Filtrer">
            <IconeFiltre />
          </button>
          <button type="button" className={dialogue === 'mfc' ? 'actif' : undefined} onClick={() => setDialogue(dialogue === 'mfc' ? null : 'mfc')} title="Mise en forme conditionnelle : colorer selon la valeur" aria-label="Mise en forme conditionnelle">
            <IconeMfc />
          </button>
          <button type="button" onClick={nouveauGraphique} title="Graphique à partir des cellules choisies" aria-label="Graphique">
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
            <IconeGraphique /> Graphique
          </button>
        </div>
      </div>

      <div className="barre-formule">
<<<<<<< HEAD
        <div className="nom-cellule" title="Cellule active">
          {rect.col1 === rect.col2 && rect.ligne1 === rect.ligne2 ? cleActive : `${rect.ligne2 - rect.ligne1 + 1} L × ${rect.col2 - rect.col1 + 1} C`}
        </div>
        <span className="fx" aria-hidden="true">
          fx
        </span>
        <input
          ref={saisieBarre}
          className="champ-formule"
          spellCheck={false}
          value={edition ? edition.texte : celluleActive?.s ?? ''}
          onFocus={() => {
            if (!edition) commencer(celluleActive?.s ?? '', 'barre');
            else if (edition.depuis !== 'barre') setEdition({ ...edition, depuis: 'barre' });
          }}
          onChange={(e) => setEdition({ texte: e.target.value, depuis: 'barre' })}
          onKeyDown={toucheBarre}
          onClick={() => edition?.pointage && setEdition({ ...edition, pointage: undefined })}
          aria-label="Contenu de la cellule"
        />
      </div>
      {erreurSaisie ? (
        <div className="explication refus" role="alert">
          <strong>Formule non validée.</strong> {erreurSaisie} <span className="discret">(Échap pour annuler la saisie)</span>
        </div>
      ) : estErreur(valeurActive) && !edition ? (
        <div className="explication" role="status">
          <strong>{valeurActive.erreur}</strong>
          {valeurActive.origine && valeurActive.origine !== cleActive ? ` vient de ${valeurActive.origine} : ` : ' '}
          {valeurActive.explication}
        </div>
      ) : null}

      <div
        className="grille"
        ref={zone}
        onScroll={(e) => {
          const el = e.currentTarget;
          setDefilement({ haut: el.scrollTop, gauche: el.scrollLeft, hauteur: el.clientHeight, largeur: el.clientWidth });
        }}
      >
        <div className="grille-contenu" ref={contenu} style={{ width: largeurTotale, height: hauteurTotale }} onMouseDown={appuiGrille} onDoubleClick={doubleClicGrille}>
          {traits}
          {cellulesRendues}
          {referencesEdition.map((x, i) => (
            <div key={`r${i}`} className="reference" style={{ ...cadre(x.r), borderColor: x.couleur, background: `${x.couleur}14` }} />
          ))}
          <div className={`selection${rect.col1 !== rect.col2 || rect.ligne1 !== rect.ligne2 ? ' plusieurs' : ''}`} style={cadre(rect)}>
            {!edition ? (
              <span
                className="poignee"
                title="Glisser pour recopier"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setGlisse({ type: 'poignee', cible: selection.fin });
                }}
                onDoubleClick={(e) => {
                  // Double-clic sur la poignée : recopie vers le bas jusqu'à la fin du tableau voisin.
                  e.stopPropagation();
                  let l = rect.ligne2;
                  const voisine = rect.col1 > 0 ? rect.col1 - 1 : rect.col2 + 1;
                  while ((feuille.cellules[adresse(voisine, l + 1)]?.s ?? '') !== '') l++;
                  if (l > rect.ligne2) {
                    const cible = { ...rect, ligne2: l };
                    modifier((c) => recopier(c.feuilles[f], rect, cible));
                    setSelection({ ancre: { col: cible.col1, ligne: cible.ligne1 }, fin: { col: cible.col2, ligne: cible.ligne2 } });
                  }
                }}
              />
            ) : null}
          </div>
          <div className="active" style={{ left: xActif, top: yActif, width: largeurs[actif.col], height: H }} />
          {cibleGlisse ? <div className="recopie" style={cadre(cibleGlisse)} /> : null}
          {plageFiltre && rangDeLigne.has(plageFiltre.ligne1)
            ? [...Array(plageFiltre.col2 - plageFiltre.col1 + 1).keys()].map((i) => {
                const col = plageFiltre.col1 + i;
                const actifFiltre = (feuille.filtre?.masques[col]?.length ?? 0) > 0;
                return (
                  <button
                    key={`f${col}`}
                    type="button"
                    className={`bouton-filtre${actifFiltre ? ' actif' : ''}`}
                    style={{ left: xCol(col + 1) - 20, top: yLigne(plageFiltre.ligne1) + 3 }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={() => setFiltreOuvert(filtreOuvert === col ? null : col)}
                    title={actifFiltre ? 'Filtre actif sur cette colonne' : 'Filtrer cette colonne'}
                  >
                    {actifFiltre ? <IconeFiltre /> : '▾'}
                  </button>
                );
              })
            : null}
          {filtreOuvert !== null && plageFiltre ? (
            <MenuFiltre
              feuille={feuille}
              f={f}
              calcul={calcul}
              plage={plageFiltre}
              col={filtreOuvert}
              position={{ left: Math.max(LARGEUR_NUMEROS, xCol(filtreOuvert + 1) - 240), top: yLigne(plageFiltre.ligne1) + H }}
              appliquer={(masques, tri) => {
                const col = filtreOuvert;
                setFiltreOuvert(null);
                modifier((c) => {
                  const fe = c.feuilles[f];
                  if (fe.filtre) fe.filtre.masques[col] = masques;
                  if (tri !== null) trier(fe, f, new Calcul(c), plageFiltre, [{ col, croissant: tri }], true);
                });
                focaliser();
              }}
              fermer={() => setFiltreOuvert(null)}
            />
          ) : null}
          {feuille.graphiques.map((g) => (
            <CadreGraphique
              key={g.id}
              graphique={g}
              feuille={feuille}
              f={f}
              calcul={calcul}
              actif={graphiqueActif === g.id}
              glisse={glisse?.type === 'graphique' && glisse.id === g.id ? glisse : null}
              x={LARGEUR_NUMEROS + g.x}
              y={HAUTEUR_ENTETE + g.y}
              choisir={(e, redim) => {
                e.preventDefault();
                e.stopPropagation();
                if (edition && !valider(null)) return;
                setGraphiqueActif(g.id);
                setGlisse({ type: 'graphique', id: g.id, x0: e.clientX, y0: e.clientY, gx: g.x, gy: g.y, redim, l0: g.largeur, h0: g.hauteur, dx: 0, dy: 0 });
                focaliser();
              }}
              modifier={() => setDialogue({ type: 'graphique', id: g.id })}
            />
          ))}
          <input
            ref={saisieCellule}
            className={`saisie-cellule${edition?.depuis === 'cellule' ? ' visible' : ''}`}
            style={{
              left: xActif,
              top: yActif,
              width: largeurSaisie,
              height: H,
              fontWeight: styleActif.gras ? 700 : undefined,
              fontStyle: styleActif.italique ? 'italic' : undefined,
            }}
            spellCheck={false}
            autoComplete="off"
            value={edition?.depuis === 'cellule' ? edition.texte : ''}
            onChange={(e) => {
              if (edition?.depuis === 'barre') return;
              setEdition({ texte: e.target.value, depuis: 'cellule' });
              setErreurSaisie(null);
            }}
            onKeyDown={toucheCellule}
            onCopy={(e) => copier(e, false)}
            onCut={(e) => copier(e, true)}
            onPaste={coller}
            onClick={() => edition?.pointage && setEdition({ ...edition, pointage: undefined })}
            aria-label={`Cellule ${cleActive}`}
          />
          <div className="coin" style={{ top: defilement.haut, left: defilement.gauche }} />
          {entetes}
        </div>
      </div>

      <div className="pied-tableur">
        <div className="onglets-feuilles">
          {classeur.feuilles.map((fe, i) =>
            renommage?.index === i ? (
              <input
                key={fe.id}
                className="renommage"
                autoFocus
                value={renommage.nom}
                onChange={(e) => setRenommage({ index: i, nom: e.target.value })}
                onBlur={() => renommer(i, renommage.nom)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') renommer(i, renommage.nom);
                  if (e.key === 'Escape') setRenommage(null);
                }}
              />
            ) : (
              <span key={fe.id} className={`onglet-feuille${i === f ? ' actif' : ''}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (edition && !valider(null)) return;
                    if (i !== f)
                      modifier((c) => {
                        c.active = i;
                      });
                  }}
                  onDoubleClick={() => setRenommage({ index: i, nom: fe.nom })}
                  title="Double-clic pour renommer"
                >
                  {fe.nom}
                </button>
                {i === f && classeur.feuilles.length > 1 ? (
                  <button type="button" className="supprimer" onClick={() => supprimerFeuille(i)} title="Supprimer cette feuille">
                    <IconeFermer />
                  </button>
                ) : null}
              </span>
            ),
          )}
          <button type="button" className="discret" onClick={ajouterFeuille} title="Nouvelle feuille">
            <IconePlus />
          </button>
        </div>
        <div className="stats">
          {stats && stats.nonVides ? (
            <>
              {stats.n ? (
                <>
                  Somme : <strong>{nombreStandard(Math.round(stats.somme * 1e9) / 1e9)}</strong> · Moyenne : <strong>{nombreStandard(Math.round((stats.somme / stats.n) * 1e9) / 1e9)}</strong> ·{' '}
                </>
              ) : null}
              Nombres : <strong>{stats.n}</strong> · Cellules remplies : <strong>{stats.nonVides}</strong>
            </>
          ) : edition?.texte.startsWith('=') ? (
            'Cliquer sur une cellule l’ajoute à la formule · F4 : $ · Entrée : valider · Échap : annuler'
          ) : (
            'Double-clic ou F2 : modifier · Ctrl+C / Ctrl+V : copier, coller · poignée : recopier'
          )}
        </div>
      </div>

      {dialogue?.type === 'mfc' ? <DialogueMfc feuille={feuille} selection={rect} modifier={(action) => modifier((c) => action(c.feuilles[f]))} fermer={() => (setDialogue(null), focaliser())} /> : null}
      {dialogue?.type === 'tri' ? (
        <DialogueTri
          feuille={feuille}
          plage={zoneDeTravail()}
          enTete={aUnEnTete(zoneDeTravail())}
          appliquer={(plage, cles, enTete) => {
            modifier((c) => trier(c.feuilles[f], f, new Calcul(c), plage, cles, enTete));
            setDialogue(null);
            focaliser();
          }}
          fermer={() => (setDialogue(null), focaliser())}
        />
      ) : null}
      {dialogue?.type === 'graphique' ? (
        <DialogueGraphique
          feuille={feuille}
          f={f}
          calcul={calcul}
          existant={dialogue.id ? feuille.graphiques.find((g) => g.id === dialogue.id) ?? null : null}
          plageProposee={textePlage(zoneDeTravail())}
          valider={(g) => {
            modifier((c) => {
              const fe = c.feuilles[f];
              const i = fe.graphiques.findIndex((x) => x.id === g.id);
              if (i >= 0) fe.graphiques[i] = g;
              else fe.graphiques.push(g);
            });
            setGraphiqueActif(g.id);
            setDialogue(null);
            focaliser();
          }}
          supprimer={(id) => {
            modifier((c) => {
              c.feuilles[f].graphiques = c.feuilles[f].graphiques.filter((g) => g.id !== id);
            });
            setDialogue(null);
            focaliser();
          }}
          fermer={() => (setDialogue(null), focaliser())}
          position={() => {
            // Nouveau graphique : à droite du tableau, en haut de la zone visible.
            const r = zoneDeTravail();
            return { x: positions[Math.min(nbCols, r.col2 + 2)] ?? 40, y: Math.max(0, (rangDeLigne.get(r.ligne1) ?? 0) * H) };
          }}
          nouvelId={() => identifiant('g')}
        />
      ) : null}
=======
        <input
          className="nom-cellule"
          value={adresseSaisie ?? textePlage(rect)}
          onFocus={(event) => {
            setAdresseSaisie(textePlage(rect));
            event.currentTarget.select();
          }}
          onChange={(event) => setAdresseSaisie(event.target.value)}
          onBlur={() => setAdresseSaisie(null)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setAdresseSaisie(null);
              rendreClavier();
            }
            if (event.key !== 'Enter') return;
            const r = lirePlage((adresseSaisie ?? '').trim());
            if (r) setSelection({ ancre: { col: r.col1, ligne: r.ligne1 }, fin: { col: r.col2, ligne: r.ligne2 } });
            else montrer(`« ${adresseSaisie} » n’est pas une adresse : écrire par exemple B12 ou A1:C10.`, true);
            setAdresseSaisie(null);
            rendreClavier();
          }}
          aria-label="Adresse de la cellule choisie"
          title="Adresse : taper B12 puis Entrée pour y aller"
        />
        <span className="fx" aria-hidden="true">
          fx
        </span>
        <div className="champ-formule">
          <input
            ref={champBarre}
            value={texteBarre}
            onFocus={() => {
              if (!edition) commencer(celluleActive?.s ?? '', 'barre', false);
              else if (edition.ou === 'cellule') setEdition({ ...edition, ou: 'barre', fleches: false });
            }}
            onChange={(event) => changerTexte(event.target.value, event.target.selectionStart ?? event.target.value.length)}
            onSelect={(event) => setCurseur(event.currentTarget.selectionStart ?? 0)}
            onKeyDown={touchesEcriture}
            spellCheck={false}
            aria-label="Contenu de la cellule"
            placeholder={edition ? '' : 'Texte, nombre, ou formule qui commence par ='}
          />
          {edition?.ou === 'barre' ? aide : null}
        </div>
      </div>
      {erreurActive && !edition ? (
        <div className="explication-erreur" role="note">
          <strong>{erreurActive.erreur}</strong>
          <span>{erreurActive.explication}</span>
          {erreurActive.origine && erreurActive.origine !== cleActive ? (
            <button
              type="button"
              className="discret lien"
              onClick={() => {
                const [nomFeuille, cle] = erreurActive.origine!.includes('!') ? erreurActive.origine!.split('!') : [null, erreurActive.origine!];
                const index = nomFeuille ? classeur.feuilles.findIndex((x) => x.nom === nomFeuille) : f;
                const r = lirePlage(cle);
                if (index >= 0 && r) {
                  choisirFeuille(index);
                  setSelection(unique({ col: r.col1, ligne: r.ligne1 }));
                  rendreClavier();
                }
              }}
            >
              Aller à {erreurActive.origine}, où l’erreur est née
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="zone-grille">
        <Grille
          feuille={feuille}
          f={f}
          calcul={calcul}
          masquees={masquees}
          styles={styles}
          selection={selection}
          edition={edition}
          citees={citees}
          graphiqueChoisi={graphiqueChoisi}
          focus={focusGrille}
          onSelection={(s) => {
            setSelection(s);
            if (!edition) rendreClavier();
          }}
          onPointage={pointer}
          onEditer={(p) => {
            setSelection(unique(p));
            commencer(feuille.cellules[adresse(p.col, p.ligne)]?.s ?? '', 'cellule', false, p);
          }}
          onValider={() => valider()}
          onRecopie={(source, cible) => {
            modifierFeuille((fe) => recopier(fe, source, cible));
            setSelection({ ancre: { col: cible.col1, ligne: cible.ligne1 }, fin: { col: cible.col2, ligne: cible.ligne2 } });
          }}
          onLargeur={changerLargeur}
          onGraphique={(id) => {
            setGraphiqueChoisi(id);
            if (id) rendreClavier();
          }}
          onDeplacerGraphique={deplacerGraphique}
          onFiltre={(col, x, y) => setFiltreOuvert({ col, x, y })}
          onMenu={(x, y, p) => {
            if (edition) valider();
            if (p && !(p.col >= rect.col1 && p.col <= rect.col2 && p.ligne >= rect.ligne1 && p.ligne <= rect.ligne2)) setSelection(unique(p));
            setMenu({ x, y });
          }}
          saisieCachee={
            <textarea
              ref={saisieCachee}
              className="saisie-cachee"
              aria-label="Feuille de calcul : taper pour écrire dans la cellule choisie"
              onKeyDown={touchesGrille}
              onInput={frappeGrille}
              onCompositionEnd={(event) => {
                const texte = event.currentTarget.value;
                event.currentTarget.value = '';
                if (texte) commencer(texte, 'cellule', true);
              }}
              onPaste={(event) => {
                event.preventDefault();
                coller(event.clipboardData.getData('text/plain'));
              }}
              onFocus={() => setFocusGrille(true)}
              onBlur={() => setFocusGrille(false)}
            />
          }
          editeurCellule={
            edition?.ou === 'cellule' ? (
              <>
                <input
                  ref={champCellule}
                  className="editeur-cellule"
                  value={edition.texte}
                  size={Math.max(4, edition.texte.length + 2)}
                  onChange={(event) => changerTexte(event.target.value, event.target.selectionStart ?? event.target.value.length)}
                  onSelect={(event) => setCurseur(event.currentTarget.selectionStart ?? 0)}
                  onKeyDown={touchesEcriture}
                  onBlur={(event) => {
                    // Clic ailleurs que dans la grille ou la barre de formule : l'écriture est validée.
                    const vers = event.relatedTarget as HTMLElement | null;
                    if (!vers || vers === saisieCachee.current || vers === champBarre.current || vers.closest('.aide-frappe')) return;
                    valider();
                  }}
                  spellCheck={false}
                  aria-label={`Écriture dans ${adresse(edition.position.col, edition.position.ligne)}`}
                />
                {aide}
              </>
            ) : null
          }
        />
        {graphique ? (
          <ReglagesGraphique
            graphique={graphique}
            changer={(changement) => changerGraphique(graphique.id, changement)}
            supprimer={() => supprimerGraphique(graphique.id)}
            fermer={() => setGraphiqueChoisi(null)}
          />
        ) : dialogue === 'mfc' ? (
          <PanneauMfc
            feuille={feuille}
            plage={textePlage(limiter(rect, feuille))}
            ajouter={(regle) =>
              modifierFeuille((fe) => {
                fe.regles.push({ ...regle, id: identifiant('r') });
              })
            }
            supprimer={(id) =>
              modifierFeuille((fe) => {
                fe.regles = fe.regles.filter((r) => r.id !== id);
              })
            }
            fermer={() => {
              setDialogue(null);
              rendreClavier();
            }}
          />
        ) : null}
      </div>

      {filtreOuvert && feuille.filtre ? (
        <MenuFiltre
          valeurs={valeursColonne(feuille, f, calcul, lirePlage(feuille.filtre.plage)!, filtreOuvert.col)}
          masquees={feuille.filtre.masques[filtreOuvert.col] ?? []}
          x={filtreOuvert.x}
          y={filtreOuvert.y}
          appliquer={(masques) => {
            const col = filtreOuvert.col;
            modifierFeuille((fe) => {
              if (!fe.filtre) return false;
              fe.filtre.masques = { ...fe.filtre.masques, [col]: masques };
            });
            setFiltreOuvert(null);
            rendreClavier();
          }}
          trier={(croissant) => {
            trierTableau(croissant, filtreOuvert.col, lirePlage(feuille.filtre!.plage)!);
            setFiltreOuvert(null);
            rendreClavier();
          }}
          fermer={() => {
            setFiltreOuvert(null);
            rendreClavier();
          }}
        />
      ) : null}

      {menu ? (
        <MenuContextuel x={menu.x} y={menu.y} fermer={() => (setMenu(null), rendreClavier())}>
          <button type="button" onClick={() => preparerCopie(true)}>
            Couper <kbd>Ctrl+X</kbd>
          </button>
          <button type="button" onClick={() => preparerCopie(false)}>
            Copier <kbd>Ctrl+C</kbd>
          </button>
          <button type="button" onClick={() => coller('')} disabled={!pressePapiers.current}>
            Coller <kbd>Ctrl+V</kbd>
          </button>
          <hr />
          <button type="button" onClick={() => structure('ligne', true)}>
            {rect.ligne2 > rect.ligne1 ? `Insérer ${Math.min(rect.ligne2 - rect.ligne1 + 1, 999)} lignes au-dessus` : 'Insérer une ligne au-dessus'}
          </button>
          <button type="button" onClick={() => structure('col', true)}>
            {rect.col2 > rect.col1 ? `Insérer ${rect.col2 - rect.col1 + 1} colonnes à gauche` : 'Insérer une colonne à gauche'}
          </button>
          <button type="button" onClick={() => structure('ligne', false)}>
            {rect.ligne2 > rect.ligne1 ? `Supprimer les lignes ${rect.ligne1 + 1} à ${rect.ligne2 + 1}` : `Supprimer la ligne ${rect.ligne1 + 1}`}
          </button>
          <button type="button" onClick={() => structure('col', false)}>
            {rect.col2 > rect.col1 ? `Supprimer les colonnes ${textePlage(rect).replace(/\d+/g, '')}` : `Supprimer la colonne ${textePlage({ ...rect, ligne1: 0, ligne2: 0 }).replace(/\d+/g, '')}`}
          </button>
          <hr />
          <button type="button" onClick={effacer}>
            Effacer le contenu <kbd>Suppr</kbd>
          </button>
          <button type="button" onClick={effacerMiseEnForme}>
            Effacer la mise en forme
          </button>
        </MenuContextuel>
      ) : null}

      <footer className="pied-tableur">
        <div className="onglets-feuilles" role="tablist" aria-label="Feuilles du classeur">
          {classeur.feuilles.map((x, i) =>
            renommage?.f === i ? (
              <input
                key={x.id}
                className="renommage"
                autoFocus
                value={renommage.nom}
                onChange={(event) => setRenommage({ f: i, nom: event.target.value })}
                onBlur={() => renommer(i, renommage.nom)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') renommer(i, renommage.nom);
                  if (event.key === 'Escape') {
                    setRenommage(null);
                    rendreClavier();
                  }
                }}
                aria-label="Nouveau nom de la feuille"
              />
            ) : (
              <button
                type="button"
                role="tab"
                key={x.id}
                aria-selected={i === f}
                className={`onglet-feuille${i === f ? ' actif' : ''}`}
                onClick={() => {
                  if (edition) valider();
                  choisirFeuille(i);
                  rendreClavier();
                }}
                onDoubleClick={() => setRenommage({ f: i, nom: x.nom })}
                title="Double clic : renommer"
              >
                {x.nom}
                {i === f && classeur.feuilles.length > 1 && !feuillesFixes ? (
                  <span
                    className="fermer-feuille"
                    role="button"
                    aria-label={`Supprimer la feuille ${x.nom}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      void supprimerFeuille(i);
                    }}
                  >
                    ×
                  </span>
                ) : null}
              </button>
            ),
          )}
          {feuillesFixes ? null : (
            <button type="button" className="ajout-feuille" onClick={ajouterFeuille} title="Nouvelle feuille" aria-label="Nouvelle feuille">
              <IconePlus />
            </button>
          )}
        </div>
        <div className="statistiques">
          {statistiques ? (
            statistiques.nombres ? (
              <>
                <span>Somme : {afficher(Math.round(statistiques.somme * 1e9) / 1e9)}</span>
                <span>Moyenne : {afficher(Math.round((statistiques.somme / statistiques.nombres) * 1e6) / 1e6)}</span>
                <span>Nombres : {statistiques.nombres}</span>
              </>
            ) : (
              <span>Cellules remplies : {statistiques.remplies}</span>
            )
          ) : celluleActive?.s.startsWith('=') ? (
            <span>
              {cleActive} = {afficher(valeurActive, styleActif)}
            </span>
          ) : null}
        </div>
      </footer>
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
    </div>
  );
}

<<<<<<< HEAD
function CadreGraphique({
  graphique,
  feuille,
  f,
  calcul,
  actif,
  glisse,
  x,
  y,
  choisir,
  modifier,
}: {
  graphique: Graphique;
  feuille: Feuille;
  f: number;
  calcul: Calcul;
  actif: boolean;
  glisse: Extract<Glisse, { type: 'graphique' }> | null;
  x: number;
  y: number;
  choisir: (e: React.MouseEvent, redim: boolean) => void;
  modifier: () => void;
}) {
  const donnees = useMemo(() => donneesGraphique(feuille, f, calcul, graphique), [feuille, f, calcul, graphique]);
  const dx = glisse && !glisse.redim ? glisse.dx : 0;
  const dy = glisse && !glisse.redim ? glisse.dy : 0;
  const largeur = glisse?.redim ? Math.max(220, graphique.largeur + glisse.dx) : graphique.largeur;
  const hauteur = glisse?.redim ? Math.max(160, graphique.hauteur + glisse.dy) : graphique.hauteur;
  return (
    <div
      className={`cadre-graphique${actif ? ' actif' : ''}`}
      style={{ left: Math.max(46, x + dx), top: Math.max(24, y + dy), width: largeur, height: hauteur }}
      onMouseDown={(e) => choisir(e, false)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        modifier();
      }}
      title="Glisser pour déplacer · double-clic pour modifier · Suppr pour supprimer"
    >
      {donnees ? <GraphiqueSvg donnees={donnees} type={graphique.type} titre={graphique.titre} legende={graphique.legende} largeur={largeur} hauteur={hauteur} /> : null}
      {actif ? <span className="poignee-graphique" onMouseDown={(e) => choisir(e, true)} /> : null}
      {actif ? (
        <button
          type="button"
          className="modifier-graphique"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            modifier();
          }}
        >
          Modifier
        </button>
      ) : null}
=======
/** Syntaxe d'une fonction, l'argument en cours d'écriture en gras. */
function surligner(syntaxe: string, argument: number): ReactNode {
  const ouverture = syntaxe.indexOf('(');
  if (ouverture < 0) return syntaxe;
  const args = syntaxe.slice(ouverture + 1, -1).split(' ; ');
  return (
    <>
      {syntaxe.slice(0, ouverture + 1)}
      {args.map((a, i) => (
        <span key={i}>
          {i ? ' ; ' : ''}
          {i === Math.min(argument, args.length - 1) ? <b>{a}</b> : a}
        </span>
      ))}
      )
    </>
  );
}

/** Menu du clic droit : se ferme après un choix, un clic ailleurs ou Échap. */
function MenuContextuel({ x, y, children, fermer }: { x: number; y: number; children: ReactNode; fermer: () => void }) {
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dehors = (event: MouseEvent) => {
      if (boite.current && !boite.current.contains(event.target as Node)) fermer();
    };
    const touche = (event: KeyboardEvent) => event.key === 'Escape' && fermer();
    window.addEventListener('mousedown', dehors);
    window.addEventListener('keydown', touche);
    return () => {
      window.removeEventListener('mousedown', dehors);
      window.removeEventListener('keydown', touche);
    };
  }, [fermer]);
  return (
    <div
      className="menu-contextuel"
      ref={boite}
      role="menu"
      style={{ left: Math.min(x, window.innerWidth - 280), top: Math.min(y, window.innerHeight - 360) }}
      onClick={(event) => (event.target as HTMLElement).closest('button') && fermer()}
    >
      {children}
    </div>
  );
}

function Palette({ couleurs, choisir, fermer }: { couleurs: string[]; choisir: (c: string | undefined) => void; fermer: () => void }) {
  useEffect(() => {
    const touche = (event: KeyboardEvent) => event.key === 'Escape' && fermer();
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [fermer]);
  return (
    <div className="palette" role="dialog" aria-label="Couleurs">
      {couleurs.map((c) => (
        <button type="button" key={c} className="pastille-couleur" style={{ background: c }} onClick={() => choisir(c)} aria-label={c} />
      ))}
      <button type="button" className="discret aucune" onClick={() => choisir(undefined)}>
        Aucune
      </button>
    </div>
  );
}

function ReglagesGraphique({
  graphique,
  changer,
  supprimer,
  fermer,
}: {
  graphique: Graphique;
  changer: (changement: Partial<Graphique>) => void;
  supprimer: () => void;
  fermer: () => void;
}) {
  const [plage, setPlage] = useState(graphique.plage);
  useEffect(() => setPlage(graphique.plage), [graphique.plage]);
  const plageValide = Boolean(lirePlage(plage.trim()));
  return (
    <aside className="panneau" aria-label="Réglages du graphique">
      <div className="panneau-tete">
        <h2>Graphique</h2>
        <button type="button" className="icone" onClick={fermer} aria-label="Fermer">
          <IconeFermer />
        </button>
      </div>
      <label>
        Type
        <select value={graphique.type} onChange={(event) => changer({ type: event.target.value as TypeGraphique })}>
          {Object.entries(TYPES_GRAPHIQUE).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Titre
        <input value={graphique.titre} onChange={(event) => changer({ titre: event.target.value })} placeholder="Titre du graphique" />
      </label>
      <label>
        Données
        <input
          value={plage}
          onChange={(event) => setPlage(event.target.value.toUpperCase())}
          onBlur={() => plageValide && changer({ plage: plage.trim() })}
          onKeyDown={(event) => event.key === 'Enter' && plageValide && changer({ plage: plage.trim() })}
          aria-invalid={!plageValide}
        />
      </label>
      <p className="discret petit">Première colonne : les étiquettes. Colonnes suivantes : une série chacune, son nom en première ligne.</p>
      <label className="case">
        <input type="checkbox" checked={graphique.legende} onChange={(event) => changer({ legende: event.target.checked })} /> Légende
      </label>
      <p className="discret petit">Glisser le graphique pour le déplacer, son coin pour l’agrandir.</p>
      <button type="button" className="danger" onClick={supprimer}>
        Supprimer le graphique
      </button>
    </aside>
  );
}

function PanneauMfc({
  feuille,
  plage,
  ajouter,
  supprimer,
  fermer,
}: {
  feuille: Feuille;
  plage: string;
  ajouter: (regle: { plage: string; condition: Condition; valeur: string; valeur2?: string; style: StyleRegle }) => void;
  supprimer: (id: string) => void;
  fermer: () => void;
}) {
  const [zone, setZone] = useState(plage);
  const [condition, setCondition] = useState<Condition>('sup');
  const [valeur, setValeur] = useState('');
  const [valeur2, setValeur2] = useState('');
  const [style, setStyle] = useState(0);
  useEffect(() => setZone(plage), [plage]);
  const plageValide = Boolean(lirePlage(zone.trim()));
  const pret = plageValide && valeur.trim() !== '' && (condition !== 'entre' || valeur2.trim() !== '');
  return (
    <aside className="panneau" aria-label="Mise en forme conditionnelle">
      <div className="panneau-tete">
        <h2>Mise en forme conditionnelle</h2>
        <button type="button" className="icone" onClick={fermer} aria-label="Fermer">
          <IconeFermer />
        </button>
      </div>
      <p className="discret petit">La couleur suit la valeur : si la valeur change, la couleur change aussi.</p>
      <label>
        Cellules
        <input value={zone} onChange={(event) => setZone(event.target.value.toUpperCase())} aria-invalid={!plageValide} />
      </label>
      <label>
        Si la valeur est
        <select value={condition} onChange={(event) => setCondition(event.target.value as Condition)}>
          {Object.entries(CONDITIONS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="valeurs-regle">
        <input value={valeur} onChange={(event) => setValeur(event.target.value)} placeholder={condition === 'contient' ? 'texte' : 'valeur'} aria-label="Valeur" />
        {condition === 'entre' ? (
          <>
            <span>et</span>
            <input value={valeur2} onChange={(event) => setValeur2(event.target.value)} placeholder="valeur" aria-label="Seconde valeur" />
          </>
        ) : null}
      </div>
      <label>
        Alors
        <select value={style} onChange={(event) => setStyle(Number(event.target.value))}>
          {STYLES_REGLE.map((x, i) => (
            <option key={x.label} value={i}>
              {x.label}
            </option>
          ))}
        </select>
      </label>
      <div className="apercu-regle" style={{ background: STYLES_REGLE[style].style.fond, color: STYLES_REGLE[style].style.couleur, fontWeight: STYLES_REGLE[style].style.gras ? 700 : undefined }}>
        Exemple 12,5
      </div>
      <button
        type="button"
        className="primaire"
        disabled={!pret}
        onClick={() => {
          ajouter({ plage: zone.trim(), condition, valeur: valeur.trim(), ...(condition === 'entre' ? { valeur2: valeur2.trim() } : {}), style: STYLES_REGLE[style].style });
          setValeur('');
          setValeur2('');
        }}
      >
        Ajouter la règle
      </button>
      {feuille.regles.length ? (
        <>
          <h3>Règles de la feuille</h3>
          <ul className="regles">
            {feuille.regles.map((r) => (
              <li key={r.id}>
                <span className="apercu-regle mini" style={{ background: r.style.fond, color: r.style.couleur, fontWeight: r.style.gras ? 700 : undefined }}>
                  Abc
                </span>
                <span>
                  {r.plage} : {CONDITIONS[r.condition]} {r.valeur}
                  {r.condition === 'entre' ? ` et ${r.valeur2}` : ''}
                </span>
                <button type="button" className="icone discret" onClick={() => supprimer(r.id)} aria-label="Supprimer la règle">
                  <IconeFermer />
                </button>
              </li>
            ))}
          </ul>
          <p className="discret petit">Quand plusieurs règles concernent une cellule, la première de la liste l’emporte.</p>
        </>
      ) : null}
    </aside>
  );
}

function MenuFiltre({
  valeurs,
  masquees,
  x,
  y,
  appliquer,
  trier,
  fermer,
}: {
  valeurs: string[];
  masquees: string[];
  x: number;
  y: number;
  appliquer: (masques: string[]) => void;
  trier: (croissant: boolean) => void;
  fermer: () => void;
}) {
  const [cachees, setCachees] = useState(() => new Set(masquees));
  const [recherche, setRecherche] = useState('');
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dehors = (event: MouseEvent) => {
      if (boite.current && !boite.current.contains(event.target as Node)) fermer();
    };
    const touche = (event: KeyboardEvent) => event.key === 'Escape' && fermer();
    window.addEventListener('mousedown', dehors);
    window.addEventListener('keydown', touche);
    return () => {
      window.removeEventListener('mousedown', dehors);
      window.removeEventListener('keydown', touche);
    };
  }, [fermer]);
  const visibles = valeurs.filter((v) => v.toLowerCase().includes(recherche.toLowerCase()));
  const toutes = visibles.every((v) => !cachees.has(v));
  return (
    <div className="menu-filtre" ref={boite} style={{ left: Math.min(x, window.innerWidth - 260), top: Math.min(y, window.innerHeight - 380) }} role="dialog" aria-label="Filtre de la colonne">
      <div className="tri-filtre">
        <button type="button" onClick={() => trier(true)}>
          <IconeTriCroissant /> Trier A → Z
        </button>
        <button type="button" onClick={() => trier(false)}>
          <IconeTriDecroissant /> Trier Z → A
        </button>
      </div>
      {valeurs.length > 8 ? <input placeholder="Rechercher…" value={recherche} onChange={(event) => setRecherche(event.target.value)} autoFocus aria-label="Rechercher une valeur" /> : null}
      <label className="case tout">
        <input
          type="checkbox"
          checked={toutes}
          onChange={() =>
            setCachees((avant) => {
              const suite = new Set(avant);
              for (const v of visibles) {
                if (toutes) suite.add(v);
                else suite.delete(v);
              }
              return suite;
            })
          }
        />
        (Tout)
      </label>
      <div className="valeurs-filtre">
        {visibles.map((v) => (
          <label className="case" key={v}>
            <input
              type="checkbox"
              checked={!cachees.has(v)}
              onChange={() =>
                setCachees((avant) => {
                  const suite = new Set(avant);
                  if (suite.has(v)) suite.delete(v);
                  else suite.add(v);
                  return suite;
                })
              }
            />
            {v}
          </label>
        ))}
      </div>
      <div className="actions-filtre">
        <button type="button" className="discret" onClick={fermer}>
          Annuler
        </button>
        <button type="button" className="primaire" disabled={cachees.size === valeurs.length} onClick={() => appliquer([...cachees])}>
          Appliquer
        </button>
      </div>
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
    </div>
  );
}

<<<<<<< HEAD
export { dansRectangle };
=======
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
