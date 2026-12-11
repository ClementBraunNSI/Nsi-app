// Boulier : la grille du tableur, sa barre de formule, ses outils et les onglets des feuilles. Le classeur appartient
// à l'application (enregistrement, missions, annulation) : chaque changement passe par `modifier`.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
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
import { adresse, COLONNES_MAX, dansRectangle, lettres, LIGNES_MAX, lirePlage, ordonner, textePlage, type Position, type Rectangle } from './adresses';
import { arbreDe, Calcul } from './calcul';
import {
  ecrire,
  etendue,
  feuilleVide,
  HAUTEUR_LIGNE,
  identifiant,
  LARGEUR_COLONNE,
  recopier,
  styler,
  type Classeur,
  type Feuille,
  type Format,
  type Graphique,
  type Style,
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
  const ajouterFeuille = () => {
    modifier((c) => {
      let n = c.feuilles.length + 1;
      while (c.feuilles.some((x) => x.nom.toLowerCase() === `feuille${n}`)) n++;
      c.feuilles.push(feuilleVide(`Feuille${n}`));
      c.active = c.feuilles.length - 1;
    });
  };
  const renommer = (index: number, nom: string) => {
    const propre = nom.trim().replace(/[\\/?*[\]:]/g, '').slice(0, 31);
    setRenommage(null);
    const ancien = classeur.feuilles[index].nom;
    if (!propre || propre === ancien) return focaliser();
    if (classeur.feuilles.some((x, i) => i !== index && x.nom.toLowerCase() === propre.toLowerCase())) return montrer(`Une feuille s’appelle déjà « ${propre} ».`, true);
    modifier((c) => {
      c.feuilles[index].nom = propre;
      for (const fe of c.feuilles) for (const cellule of Object.values(fe.cellules)) cellule.s = renommerFeuille(cellule.s, ancien, propre);
    });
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
            <IconeRetablir />
          </button>
        </div>
        <div className="outils-groupe">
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
                }}
                fermer={() => setPalette(null)}
              />
            ) : null}
          </span>
          <span className="ancre-menu">
            <button type="button" onClick={() => setPalette(palette === 'fond' ? null : 'fond')} title="Couleur de fond">
              <span className="pot" style={{ background: styleActif.fond ?? 'transparent' }} />
            </button>
            {palette === 'fond' ? (
              <Palette
                titre="Couleur de fond"
                claires
                choisir={(fond) => {
                  setPalette(null);
                  mettreEnForme((st) => ({ ...st, fond }));
                }}
                fermer={() => setPalette(null)}
              />
            ) : null}
          </span>
          <button type="button" className={styleActif.bordure ? 'actif' : undefined} onClick={() => basculer('bordure')} title="Bordures autour des cellules">
            <IconeBordure />
          </button>
        </div>
        <div className="outils-groupe">
          {(['gauche', 'centre', 'droite'] as const).map((cote) => (
            <button
              key={cote}
              type="button"
              className={styleActif.align === cote ? 'actif' : undefined}
              onClick={() => mettreEnForme((st) => ({ ...st, align: st.align === cote ? undefined : cote }))}
              title={{ gauche: 'Aligner à gauche', centre: 'Centrer', droite: 'Aligner à droite' }[cote]}
            >
              <IconeAligner cote={cote} />
            </button>
          ))}
        </div>
        <div className="outils-groupe">
          <select
            value={styleActif.format ?? 'standard'}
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
            <IconeGraphique /> Graphique
          </button>
        </div>
      </div>

      <div className="barre-formule">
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
    </div>
  );
}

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
    </div>
  );
}

export { dansRectangle };
