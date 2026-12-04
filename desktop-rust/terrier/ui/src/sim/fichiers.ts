// Système de fichiers de chaque ordinateur : une arborescence de dossiers et de fichiers, enregistrée dans le
// projet. Chemins absolus « /webserver/index.html » ; « .. » et « . » sont compris.

import type { Dossier, Fichier } from './projet';

export type Element = Fichier | Dossier;

export function morceaux(chemin: string, depuis = '/'): string[] {
  const complet = chemin.startsWith('/') ? chemin : `${depuis.replace(/\/$/, '')}/${chemin}`;
  const pile: string[] = [];
  for (const morceau of complet.split('/')) {
    if (!morceau || morceau === '.') continue;
    if (morceau === '..') pile.pop();
    else pile.push(morceau);
  }
  return pile;
}

export const cheminDe = (parties: string[]) => `/${parties.join('/')}`;

export function normaliserChemin(chemin: string, depuis = '/'): string {
  return cheminDe(morceaux(chemin, depuis));
}

export function trouver(racine: Dossier, chemin: string, depuis = '/'): Element | null {
  let courant: Element = racine;
  for (const nom of morceaux(chemin, depuis)) {
    if (courant.type !== 'dossier') return null;
    const suivant: Element | undefined = courant.enfants.find((enfant) => enfant.nom.toLowerCase() === nom.toLowerCase());
    if (!suivant) return null;
    courant = suivant;
  }
  return courant;
}

export function dossier(racine: Dossier, chemin: string, depuis = '/'): Dossier | null {
  const element = trouver(racine, chemin, depuis);
  return element?.type === 'dossier' ? element : null;
}

export function fichier(racine: Dossier, chemin: string, depuis = '/'): Fichier | null {
  const element = trouver(racine, chemin, depuis);
  return element?.type === 'fichier' ? element : null;
}

const NOM_VALIDE = /^[^/\\:*?"<>|]+$/;
export const nomValide = (nom: string) => NOM_VALIDE.test(nom) && nom !== '.' && nom !== '..';

/** Crée le dossier et ses parents au besoin. */
export function creerDossier(racine: Dossier, chemin: string, depuis = '/'): Dossier {
  let courant = racine;
  for (const nom of morceaux(chemin, depuis)) {
    let suivant = courant.enfants.find((enfant) => enfant.nom.toLowerCase() === nom.toLowerCase());
    if (suivant?.type === 'fichier') throw new Error(`« ${nom} » est un fichier.`);
    if (!suivant) {
      if (!nomValide(nom)) throw new Error(`Nom invalide : « ${nom} ».`);
      suivant = { type: 'dossier', nom, enfants: [] };
      courant.enfants.push(suivant);
    }
    courant = suivant;
  }
  return courant;
}

/** Écrit (ou remplace) un fichier ; ses dossiers sont créés au besoin. */
export function ecrire(racine: Dossier, chemin: string, contenu: string, binaire = false, depuis = '/'): Fichier {
  const parties = morceaux(chemin, depuis);
  const nom = parties.pop();
  if (!nom || !nomValide(nom)) throw new Error('Nom de fichier invalide.');
  const parent = creerDossier(racine, cheminDe(parties));
  const existant = parent.enfants.find((enfant) => enfant.nom.toLowerCase() === nom.toLowerCase());
  if (existant?.type === 'dossier') throw new Error(`« ${nom} » est un dossier.`);
  if (existant) {
    existant.contenu = contenu;
    existant.binaire = binaire || undefined;
    return existant;
  }
  const nouveau: Fichier = { type: 'fichier', nom, contenu, binaire: binaire || undefined };
  parent.enfants.push(nouveau);
  return nouveau;
}

export function supprimer(racine: Dossier, chemin: string, depuis = '/'): boolean {
  const parties = morceaux(chemin, depuis);
  const nom = parties.pop();
  if (!nom) return false;
  const parent = dossier(racine, cheminDe(parties));
  if (!parent) return false;
  const index = parent.enfants.findIndex((enfant) => enfant.nom.toLowerCase() === nom.toLowerCase());
  if (index < 0) return false;
  parent.enfants.splice(index, 1);
  return true;
}

export function renommer(racine: Dossier, chemin: string, nouveauNom: string): void {
  if (!nomValide(nouveauNom)) throw new Error('Nom invalide.');
  const parties = morceaux(chemin);
  parties.pop();
  const parent = dossier(racine, cheminDe(parties));
  const element = trouver(racine, chemin);
  if (!parent || !element) throw new Error('Introuvable.');
  if (parent.enfants.some((enfant) => enfant !== element && enfant.nom.toLowerCase() === nouveauNom.toLowerCase())) {
    throw new Error(`« ${nouveauNom} » existe déjà.`);
  }
  element.nom = nouveauNom;
}

export function tailleDe(element: Element): number {
  if (element.type === 'fichier') return element.binaire ? Math.floor((element.contenu.length * 3) / 4) : element.contenu.length;
  return element.enfants.reduce((total, enfant) => total + tailleDe(enfant), 0);
}

const IMAGES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml' };

export function typeMime(nom: string): string {
  const extension = nom.split('.').pop()?.toLowerCase() ?? '';
  if (extension === 'html' || extension === 'htm') return 'text/html';
  if (extension === 'css') return 'text/css';
  if (extension === 'txt') return 'text/plain';
  return IMAGES[extension] ?? 'application/octet-stream';
}

export const estImage = (nom: string) => typeMime(nom).startsWith('image/');

export function trier(enfants: Element[]): Element[] {
  return [...enfants].sort((a, b) => (a.type === b.type ? a.nom.localeCompare(b.nom, 'fr') : a.type === 'dossier' ? -1 : 1));
}
