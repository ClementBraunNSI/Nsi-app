// Éditeur de classeur de Boulier : barre d'outils, barre de formule, grille, onglets des feuilles, barre d'état. Sert
// au document ouvert comme aux défis (chacun avec son historique, voir historique.ts).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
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
import { api } from '../commun/api';
import { adresse, cellulesDe, COLONNES_MAX, lirePlage, LIGNES_MAX, textePlage, type Position, type Rectangle } from './adresses';
import { Calcul } from './calcul';
import {
  CONDITIONS,
  copie,
  ecrire,
  etendue,
  feuilleVide,
  HAUTEUR_LIGNE,
  identifiant,
  LARGEUR_COLONNE,
  recopier,
  styler,
  TYPES_GRAPHIQUE,
  type Cellule,
  type Classeur,
  type Condition,
  type Feuille,
  type Format,
  type Graphique,
  type Style,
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

  const ajouterFeuille = () => {
    modifier((c) => {
      let n = c.feuilles.length + 1;
      while (c.feuilles.some((x) => x.nom.toLowerCase() === `feuille${n}`)) n++;
      c.feuilles.push(feuilleVide(`Feuille${n}`));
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
    modifier((c) => {
      c.feuilles[index].nom = propre;
      for (const fe of c.feuilles) for (const cellule of Object.values(fe.cellules)) cellule.s = renommerFeuille(cellule.s, ancien, propre);
    });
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
            <IconeRetablir />
          </button>
        </div>
        <div className="outils-groupe">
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
                }}
                fermer={() => setPalette(null)}
              />
            ) : null}
          </div>
          <div className="ancre-palette">
            <button type="button" onClick={() => setPalette(palette === 'fond' ? null : 'fond')} title="Couleur de fond" aria-label="Couleur de fond">
              <span className="pot" style={{ background: styleActif.fond ?? 'transparent' }} />
            </button>
            {palette === 'fond' ? (
              <Palette
                couleurs={COULEURS_FOND}
                choisir={(fond) => {
                  appliquerStyle((st) => ({ ...st, fond }));
                  setPalette(null);
                }}
                fermer={() => setPalette(null)}
              />
            ) : null}
          </div>
          <button type="button" className={styleActif.bordure ? 'actif' : undefined} onClick={() => basculer('bordure')} title="Bordures autour des cellules" aria-label="Bordures">
            <IconeBordure />
          </button>
        </div>
        <div className="outils-groupe">
          {(['gauche', 'centre', 'droite'] as const).map((cote) => (
            <button
              type="button"
              key={cote}
              className={styleActif.align === cote ? 'actif' : undefined}
              onClick={() => appliquerStyle((st) => ({ ...st, align: st.align === cote ? undefined : cote }))}
              title={`Aligner ${cote === 'gauche' ? 'à gauche' : cote === 'centre' ? 'au centre' : 'à droite'}`}
              aria-label={`Aligner ${cote}`}
            >
              <IconeAligner cote={cote} />
            </button>
          ))}
        </div>
        <div className="outils-groupe">
          <select
            value={styleActif.format ?? 'standard'}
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
            <IconeGraphique /> Graphique
          </button>
        </div>
      </div>

      <div className="barre-formule">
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
    </div>
  );
}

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
    </div>
  );
}

