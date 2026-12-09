// Fichier .goupil, commun aux trois modules : une archive ZIP qui contient `goupil.json` (le module qui l'ouvre et la
// version du format), `contenu.json` (le document) et, pour le texte et la présentation, les images dans `images/`.
// Un seul fichier à rendre, qui s'ouvre d'un double clic dans le bon module.

import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';

export type Module = 'texte' | 'tableur' | 'presentation';
export const FORMAT = 1;
export const NOMS_MODULES: Record<Module, string> = { texte: 'Parchemin', tableur: 'Boulier', presentation: 'Lanterne' };

export type Entete = { format: 'goupil'; version: number; module: Module; application: string };

export function ecrireGoupil(module: Module, contenu: unknown, images: Record<string, Uint8Array> = {}, application = 'Goupil'): Uint8Array {
  const entete: Entete = { format: 'goupil', version: FORMAT, module, application };
  const fichiers: Zippable = {
    // Premier fichier, non compressé : reconnaître un .goupil sans le décompresser (comme le « mimetype » d'OpenDocument).
    mimetype: [strToU8('application/x-goupil'), { level: 0 }],
    'goupil.json': strToU8(JSON.stringify(entete, null, 2)),
    'contenu.json': strToU8(JSON.stringify(contenu)),
  };
  for (const [nom, octets] of Object.entries(images)) fichiers[`images/${nom}`] = [octets, { level: 0 }];
  return zipSync(fichiers, { level: 6 });
}

export type Lu = { module: Module; contenu: unknown; images: Record<string, Uint8Array> };

export function lireGoupil(octets: Uint8Array): Lu {
  let fichiers: Record<string, Uint8Array>;
  try {
    fichiers = unzipSync(octets);
  } catch {
    throw new Error('Ce fichier n’est pas un document Goupil (archive illisible).');
  }
  if (!fichiers['goupil.json'] || !fichiers['contenu.json']) throw new Error('Ce fichier n’est pas un document Goupil.');
  const entete = JSON.parse(strFromU8(fichiers['goupil.json'])) as Partial<Entete>;
  if (entete.format !== 'goupil' || !entete.module) throw new Error('Ce fichier n’est pas un document Goupil.');
  if ((entete.version ?? 0) > FORMAT) throw new Error('Ce document vient d’une version plus récente de Goupil : mettre Goupil à jour pour l’ouvrir.');
  if (!(entete.module in NOMS_MODULES)) throw new Error('Ce document vient d’une version plus récente de Goupil.');
  const images: Record<string, Uint8Array> = {};
  for (const [nom, contenu] of Object.entries(fichiers)) if (nom.startsWith('images/') && nom.length > 7) images[nom.slice(7)] = contenu;
  return { module: entete.module, contenu: JSON.parse(strFromU8(fichiers['contenu.json'])), images };
}

/** Extension d'un nom de fichier, en minuscules, sans le point. */
export const extension = (nom: string) => /\.([^.\\/]+)$/.exec(nom)?.[1].toLowerCase() ?? '';
export const sansExtension = (nom: string) => nom.replace(/\.[^.\\/]+$/, '');
