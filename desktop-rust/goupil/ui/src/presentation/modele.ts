// Présentation de Lanterne : des diapositives de 1280 × 720 (16:9), chacune avec ses éléments posés (zones de texte,
// images, formes), ses notes pour l'orateur et sa transition. Le thème donne les couleurs et les polices.

import type { JSONContent } from '@tiptap/core';
import { liste, paragraphe, texteBrut } from '../commun/riche';

export const LARGEUR = 1280;
export const HAUTEUR = 720;

export type Theme = { id: string; nom: string; fond: string; texte: string; titre: string; accent: string; police: string; policeTitre: string; bandeau?: string };

export const THEMES: Theme[] = [
  { id: 'renard', nom: 'Renard', fond: '#fffcf8', texte: '#2b2622', titre: '#c2410c', accent: '#ea580c', police: "'Segoe UI', system-ui, sans-serif", policeTitre: "'Segoe UI', system-ui, sans-serif", bandeau: '#ea580c' },
  { id: 'nuit', nom: 'Nuit', fond: '#111827', texte: '#e5e7eb', titre: '#fbbf24', accent: '#60a5fa', police: "'Segoe UI', system-ui, sans-serif", policeTitre: "'Segoe UI', system-ui, sans-serif" },
  { id: 'foret', nom: 'Forêt', fond: '#f0f5ee', texte: '#1f2d1f', titre: '#2f6b3a', accent: '#5a9e4b', police: 'Verdana, sans-serif', policeTitre: 'Georgia, serif', bandeau: '#2f6b3a' },
  { id: 'craie', nom: 'Tableau noir', fond: '#22332b', texte: '#f1f5f0', titre: '#fde68a', accent: '#a7f3d0', police: "'Segoe Print', 'Comic Sans MS', 'Chalkboard SE', sans-serif", policeTitre: "'Segoe Print', 'Comic Sans MS', 'Chalkboard SE', sans-serif" },
  { id: 'ocean', nom: 'Océan', fond: '#ffffff', texte: '#0f2a3d', titre: '#0369a1', accent: '#0ea5e9', police: "'Segoe UI', system-ui, sans-serif", policeTitre: "'Segoe UI', system-ui, sans-serif", bandeau: '#0369a1' },
  { id: 'papier', nom: 'Papier', fond: '#f7f1e3', texte: '#3b3024', titre: '#3b3024', accent: '#b45309', police: 'Georgia, serif', policeTitre: 'Georgia, serif' },
];

export const themeDe = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];

type Base = { id: string; x: number; y: number; l: number; h: number };
export type Role = 'titre' | 'sous-titre' | 'corps' | 'libre';
export type ElementTexte = Base & {
  type: 'texte';
  role: Role;
  contenu: JSONContent;
  /** Taille du texte, en pixels de la diapositive. */
  taille: number;
  couleur?: string;
  fond?: string;
  align?: 'gauche' | 'centre' | 'droite';
  vertical?: 'haut' | 'milieu' | 'bas';
};
export type ElementImage = Base & { type: 'image'; src: string };
export type Forme = 'rectangle' | 'arrondi' | 'ellipse' | 'fleche';
export type ElementForme = Base & { type: 'forme'; forme: Forme; couleur: string };
export type Element = ElementTexte | ElementImage | ElementForme;

export type Disposition = 'titre' | 'titre-contenu' | 'deux-colonnes' | 'section' | 'titre-seul' | 'image' | 'vide';
export const DISPOSITIONS: Array<{ id: Disposition; nom: string; role: string }> = [
  { id: 'titre', nom: 'Titre', role: 'Première diapositive : titre et auteurs' },
  { id: 'titre-contenu', nom: 'Titre et contenu', role: 'Un titre et une liste à puces' },
  { id: 'deux-colonnes', nom: 'Deux colonnes', role: 'Comparer deux choses' },
  { id: 'image', nom: 'Titre et image', role: 'Une image avec sa légende' },
  { id: 'section', nom: 'Section', role: 'Annoncer une nouvelle partie' },
  { id: 'titre-seul', nom: 'Titre seul', role: 'Un titre, le reste libre' },
  { id: 'vide', nom: 'Vide', role: 'Aucun élément' },
];

export type Transition = 'aucune' | 'fondu' | 'glisser';
export const TRANSITIONS: Record<Transition, string> = { aucune: 'Aucune', fondu: 'Fondu', glisser: 'Glissement' };

export type Diapo = { id: string; disposition: Disposition; elements: Element[]; notes: string; fond?: string; transition: Transition };
export type Presentation = { theme: string; diapos: Diapo[] };

let compteur = 0;
export const identifiant = (prefixe: string) => `${prefixe}${Date.now().toString(36)}${(compteur++).toString(36)}`;

export const texte = (role: Role, x: number, y: number, l: number, h: number, contenu: JSONContent, taille: number, plus: Partial<ElementTexte> = {}): ElementTexte => ({
  id: identifiant('t'),
  type: 'texte',
  role,
  x,
  y,
  l,
  h,
  contenu,
  taille,
  ...plus,
});

export const doc = (...blocs: JSONContent[]): JSONContent => ({ type: 'doc', content: blocs.length ? blocs : [{ type: 'paragraph' }] });

/** Nouvelle diapositive : les zones de la disposition, vides (le texte d'aide s'affiche dedans). */
export function nouvelleDiapo(disposition: Disposition, contenu: { titre?: string; sousTitre?: string; points?: string[]; gauche?: string[]; droite?: string[] } = {}): Diapo {
  const t = (s?: string) => doc(paragraphe(s ?? ''));
  const points = (p?: string[]) => (p?.length ? doc(liste('bulletList', p)) : doc(liste('bulletList', [''])));
  const elements: Element[] = [];
  switch (disposition) {
    case 'titre':
      elements.push(texte('titre', 120, 220, 1040, 170, t(contenu.titre), 72, { align: 'centre', vertical: 'bas' }));
      elements.push(texte('sous-titre', 160, 410, 960, 110, t(contenu.sousTitre), 32, { align: 'centre', vertical: 'haut' }));
      break;
    case 'titre-contenu':
      elements.push(texte('titre', 80, 50, 1120, 110, t(contenu.titre), 52, { vertical: 'milieu' }));
      elements.push(texte('corps', 80, 190, 1120, 470, points(contenu.points), 32));
      break;
    case 'deux-colonnes':
      elements.push(texte('titre', 80, 50, 1120, 110, t(contenu.titre), 52, { vertical: 'milieu' }));
      elements.push(texte('corps', 80, 190, 540, 470, points(contenu.gauche), 30));
      elements.push(texte('corps', 660, 190, 540, 470, points(contenu.droite), 30));
      break;
    case 'image':
      elements.push(texte('titre', 80, 50, 1120, 110, t(contenu.titre), 52, { vertical: 'milieu' }));
      break;
    case 'section':
      elements.push(texte('titre', 120, 250, 1040, 150, t(contenu.titre), 64, { vertical: 'bas' }));
      elements.push(texte('sous-titre', 120, 420, 1040, 90, t(contenu.sousTitre), 30));
      break;
    case 'titre-seul':
      elements.push(texte('titre', 80, 50, 1120, 110, t(contenu.titre), 52, { vertical: 'milieu' }));
      break;
    case 'vide':
      break;
  }
  return { id: identifiant('d'), disposition, elements, notes: '', transition: 'aucune' };
}

export function presentationVide(): Presentation {
  return { theme: 'renard', diapos: [nouvelleDiapo('titre')] };
}

/** Texte d'aide montré dans une zone vide, selon son rôle. */
export const AIDES: Record<Role, string> = {
  titre: 'Cliquer deux fois pour écrire le titre',
  'sous-titre': 'Sous-titre, auteurs, date',
  corps: 'Cliquer deux fois pour écrire le contenu',
  libre: 'Texte',
};

/** Diapositive dupliquée : nouveaux identifiants, même contenu. */
export function dupliquer(d: Diapo): Diapo {
  const copie = structuredClone(d);
  copie.id = identifiant('d');
  for (const e of copie.elements) e.id = identifiant(e.type[0]);
  return copie;
}

export const texteElement = (e: Element) => (e.type === 'texte' ? texteBrut(e.contenu).trim() : '');
export const titreDiapo = (d: Diapo) => texteElement(d.elements.find((e) => e.type === 'texte' && e.role === 'titre') ?? d.elements.find((e) => e.type === 'texte') ?? ({ type: 'forme' } as Element));

/** Nombre de mots d'une diapositive (hors notes). */
export const motsDiapo = (d: Diapo) =>
  d.elements
    .map(texteElement)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;

// --- Contraste (règles d'accessibilité du web : WCAG) ------------------------------------------------------------

function luminance(couleur: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(couleur.trim());
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rapport de contraste entre deux couleurs (1 : aucun, 21 : noir sur blanc). */
export function contraste(a: string, b: string): number | null {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Couleur du texte d'un élément (la sienne, ou celle du thème selon son rôle). */
export const couleurTexte = (e: ElementTexte, theme: Theme) => e.couleur ?? (e.role === 'titre' ? theme.titre : theme.texte);
export const fondDiapo = (d: Diapo, theme: Theme) => d.fond ?? theme.fond;
