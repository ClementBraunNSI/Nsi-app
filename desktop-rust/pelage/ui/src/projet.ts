// Une page de Pelage : le fichier HTML et les feuilles de style qu'il relie par `<link rel="stylesheet" href="…">`.
// Les onglets de l'éditeur suivent ces liens : ajouter un `<link>` vers un nouveau fichier .css ouvre son onglet,
// et le fichier est créé à côté de la page à l'enregistrement.
//
// L'aperçu reçoit une copie de la page où chaque `<link>` vers une feuille ouverte est remplacé par son contenu,
// tel qu'il est dans l'éditeur (enregistré ou non). Les images se lisent dans le dossier de la page (`<base>`).

/** Feuille de style reliée : `rel` est le chemin dans le dossier de la page (sans « ./ », décodé). */
export type Lien = { rel: string; debut: number; fin: number };

const BALISE_LINK = /<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const COMMENTAIRE = /<!--[\s\S]*?(?:-->|$)/g;
const ATTRIBUT = /([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;

export function attributs(balise: string): Map<string, string> {
  const sortie = new Map<string, string>();
  const interieur = balise.replace(/^<[a-zA-Z][\w-]*/, '').replace(/\/?>$/, '');
  for (const [, nom, a, b, c] of interieur.matchAll(ATTRIBUT)) {
    const cle = nom.toLowerCase();
    if (!sortie.has(cle)) sortie.set(cle, a ?? b ?? c ?? '');
  }
  return sortie;
}

/** Adresse d'un fichier du dossier de la page (pas d'Internet, pas de chemin absolu), sans « ./ » ni « ?… ». */
export function cheminLocal(href: string): string | null {
  const adresse = href.trim().replace(/[?#].*$/, '');
  if (!adresse || /^[a-z][a-z0-9+.-]*:/i.test(adresse) || adresse.startsWith('/') || adresse.startsWith('\\')) return null;
  let chemin = adresse;
  try {
    chemin = decodeURI(adresse);
  } catch {
    // Adresse mal encodée : gardée telle quelle.
  }
  chemin = chemin.replace(/\\/g, '/').replace(/^(\.\/)+/, '');
  if (chemin.split('/').some((morceau) => morceau === '..')) return null;
  return chemin;
}

/** Les `<link rel="stylesheet">` de la page vers une feuille .css de son dossier, hors commentaires. */
export function feuillesLiees(html: string): Lien[] {
  const masque = html.replace(COMMENTAIRE, (commentaire) => ' '.repeat(commentaire.length));
  const liens: Lien[] = [];
  for (const trouve of masque.matchAll(BALISE_LINK)) {
    const attrs = attributs(trouve[0]);
    if (!(attrs.get('rel') ?? '').toLowerCase().split(/\s+/).includes('stylesheet')) continue;
    const rel = cheminLocal(attrs.get('href') ?? '');
    if (!rel || !/\.css$/i.test(rel)) continue;
    liens.push({ rel, debut: trouve.index!, fin: trouve.index! + trouve[0].length });
  }
  return liens;
}

/** Noms de fichiers distincts, dans l'ordre des liens (une feuille reliée deux fois n'a qu'un onglet). */
export function nomsDesFeuilles(html: string): string[] {
  return [...new Set(feuillesLiees(html).map((lien) => lien.rel))];
}

/** `</style` dans une feuille fermerait la balise `<style>` qui la contient. */
const protegerCss = (css: string) => css.replace(/<\/(style)/gi, '<\\/$1');

/** Remplace chaque lien vers une feuille connue par une balise `<style>` qui contient la feuille. */
function integrer(html: string, feuilles: ReadonlyMap<string, string>, commentaire: boolean): string {
  let sortie = '';
  let position = 0;
  for (const lien of feuillesLiees(html)) {
    const css = feuilles.get(lien.rel);
    if (css === undefined) continue;
    const titre = commentaire ? `/* ${lien.rel.replace(/\*\//g, '')} */\n` : '';
    sortie += html.slice(position, lien.debut) + `<style>\n${titre}${protegerCss(css)}\n</style>`;
    position = lien.fin;
  }
  return sortie + html.slice(position);
}

/**
 * Insère `ajout` tout au début de la page, juste après le doctype : avant tout ce que la page contient, script
 * compris. Le navigateur crée alors l'en-tête et y range `ajout` ; le `<html>` et le `<head>` écrits ensuite
 * complètent cet en-tête (sans doctype, le début de la page sert).
 */
function auDebut(html: string, ajout: string): string {
  const doctype = /^\s*<!doctype[^>]*>/i.exec(html);
  const position = doctype ? doctype[0].length : 0;
  return html.slice(0, position) + ajout + html.slice(position);
}

const echapperAttribut = (texte: string) => texte.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * Page montrée dans l'aperçu : feuilles intégrées, adresse de base pour les images du dossier. La règle de sécurité
 * `script-src 'none'`, placée avant tout le reste, interdit tout JavaScript : balises <script>, attributs onclick,
 * liens « javascript: ».
 */
export function pageApercu(html: string, feuilles: ReadonlyMap<string, string>, base: string | null): string {
  const ajout =
    `<meta http-equiv="Content-Security-Policy" content="script-src 'none'">` +
    (base ? `<base href="${echapperAttribut(base)}">` : '');
  return auDebut(integrer(html, feuilles, false), ajout);
}

/** Page en un seul fichier : les feuilles de style sont recopiées dans la page, avec leur nom en commentaire. */
export function pageUnique(html: string, feuilles: ReadonlyMap<string, string>): string {
  return integrer(html, feuilles, true);
}

/** Titre de la page (`<title>`), s'il y en a un. */
export function titrePage(html: string): string | null {
  const masque = html.replace(COMMENTAIRE, (commentaire) => ' '.repeat(commentaire.length));
  const titre = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(masque);
  if (!titre) return null;
  const texte = html.slice(titre.index, titre.index + titre[0].length).replace(/^<title\b[^>]*>|<\/title\s*>$/gi, '');
  return texte.replace(/\s+/g, ' ').trim() || null;
}

/** Numéro de ligne (à partir de 1) d'une position dans un texte. */
export function ligneDe(texte: string, position: number): number {
  let ligne = 1;
  for (let i = 0; i < position && i < texte.length; i += 1) if (texte.charCodeAt(i) === 10) ligne += 1;
  return ligne;
}
