// Rendu du Markdown : marked (syntaxe de GitHub : tableaux, cases à cocher, texte barré), puis DOMPurify, qui
// retire scripts, styles et gestionnaires d'événements. Les images relatives sont lues dans le dossier du document.
//
// Le texte se rend par parties, coupées avant les titres et les séparateurs « --- » écrits en début de ligne après
// une ligne vide. Dans WebKit (le moteur de l'application sous Linux et macOS), marked met un temps qui croît comme
// le carré de la longueur du texte : près de 4 s pour 340 Ko, contre 50 ms partie par partie. L'aperçu ne recalcule
// ensuite que les parties modifiées. Le résultat est celui du texte entier : marked vérifie chaque coupe (une partie
// qui finit dans un bloc de code resté ouvert est réunie à la suivante), et les définitions de liens
// (« [nom]: adresse ») valent pour tout le document. Une formule centrée (« $$ » … « $$ ») n'est jamais coupée.
import DOMPurify from 'dompurify';
import { Lexer, marked, Parser, type Links, type Token } from 'marked';
import { DEBUT_FORMULE, FIN_FORMULE } from './extensions';

marked.setOptions({ gfm: true, breaks: false });

const INTERDITS = ['style', 'script', 'iframe', 'object', 'embed', 'form', 'button', 'textarea', 'select', 'link', 'meta', 'base'];

const TITRE = /^#{1,6}(?:[ \t]|$)/;
const SEPARATEUR = /^(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const BARRIERE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const FIN_BARRIERE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const COMMENTAIRE = /^ {0,3}<!--/;
const BLOC_BRUT = /^ {0,3}<(script|pre|style|textarea)(?=[\s>]|$)/i;
const LIGNE_HTML = /^ {0,3}</;
const BALISE = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)(?=[\s/>])[^>]*?(\/?)>/g;
const VIDES = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

/** Balises HTML ouvertes moins balises fermées sur la ligne (les balises vides comme `<br>` ne comptent pas). */
function equilibreHtml(ligne: string): number {
  let ecart = 0;
  for (const [, fermante, nom, autoFermee] of ligne.matchAll(BALISE)) {
    if (autoFermee || VIDES.has(nom.toLowerCase())) continue;
    ecart += fermante ? -1 : 1;
  }
  return ecart;
}

/**
 * Coupes possibles du texte : avant un titre ou un séparateur en début de ligne, précédé d'une ligne vide, hors des
 * blocs de code, des commentaires et des balises HTML encore ouvertes (`<div align="center">` … `</div>`).
 * `texte === parties.join('\n')`, aux fins de ligne près.
 */
export function decouper(source: string): string[] {
  const lignes = source.replace(/\r\n?/g, '\n').split('\n');
  const parties: string[] = [];
  let debut = 0;
  let barriere: string | null = null;
  let finBrut: RegExp | null = null;
  let profondeurHtml = 0;
  let precedenteVide = true;
  for (let i = 0; i < lignes.length; i += 1) {
    const ligne = lignes[i];
    if (barriere) {
      const fin = FIN_BARRIERE.exec(ligne);
      if (fin && fin[1][0] === barriere[0] && fin[1].length >= barriere.length) barriere = null;
    } else if (finBrut) {
      if (finBrut.test(ligne)) finBrut = null;
    } else {
      if (i > debut && precedenteVide && profondeurHtml === 0 && (TITRE.test(ligne) || SEPARATEUR.test(ligne))) {
        parties.push(lignes.slice(debut, i).join('\n'));
        debut = i;
      }
      const ouverture = BARRIERE.exec(ligne);
      const brut = BLOC_BRUT.exec(ligne);
      if (ouverture && !(ouverture[1][0] === '`' && ouverture[2].includes('`'))) barriere = ouverture[1];
      else if (DEBUT_FORMULE.test(ligne)) {
        // Fermée sur la même ligne seulement s'il reste au moins un caractère entre les deux « $$ », comme pour marked.
        if (!/^[\s\S]+\$\$[ \t]*$/.test(ligne.replace(DEBUT_FORMULE, ''))) finBrut = FIN_FORMULE;
      } else if (COMMENTAIRE.test(ligne)) {
        if (!ligne.slice(ligne.indexOf('<!--') + 4).includes('-->')) finBrut = /-->/;
      } else if (brut) {
        const fermeture = new RegExp(`</${brut[1]}>`, 'i');
        if (!fermeture.test(ligne)) finBrut = fermeture;
      } else if (LIGNE_HTML.test(ligne)) profondeurHtml = Math.max(0, profondeurHtml + equilibreHtml(ligne));
    }
    precedenteVide = !ligne.trim();
  }
  parties.push(lignes.slice(debut).join('\n'));
  return parties;
}

/** Bloc de code ou commentaire HTML qui n'est pas refermé à la fin de la partie : il continue dans la suivante. */
function resteOuvert(jeton: Token): boolean {
  if (jeton.type === 'code' && jeton.codeBlockStyle !== 'indented') {
    const lignes = jeton.raw.replace(/\n+$/, '').split('\n');
    const ouverture = BARRIERE.exec(lignes[0]);
    const fin = lignes.length > 1 ? FIN_BARRIERE.exec(lignes[lignes.length - 1]) : null;
    return Boolean(ouverture) && !(fin && fin[1][0] === ouverture![1][0] && fin[1].length >= ouverture![1].length);
  }
  if (jeton.type === 'html') {
    const brut = jeton.raw.trimStart();
    if (brut.startsWith('<!--')) return !brut.slice(4).includes('-->');
    const balise = BLOC_BRUT.exec(brut);
    if (balise) return !new RegExp(`</${balise[1]}>`, 'i').test(brut);
  }
  return false;
}

/** Analyse des blocs d'une partie : ses définitions de liens, et si elle finit dans un bloc resté ouvert. */
type Analyse = { liens: Links; ouverte: boolean };

/**
 * Paragraphe qui contient une ligne « $$ » : marked n'a pas trouvé la fin de cette formule centrée dans la partie.
 * Elle peut se trouver plus loin dans le document (la découpe a pu prendre pour une formule un « $$ » que marked
 * lit autrement, dans un élément de liste par exemple).
 */
const formuleOuverte = (jeton: Token) => jeton.type === 'paragraph' && /^ {0,3}\$\$/m.test(jeton.raw);

function analyser(texte: string): Analyse {
  const lexer = new Lexer();
  const jetons = lexer.blockTokens(texte, lexer.tokens);
  let dernier = jetons.length - 1;
  while (dernier >= 0 && jetons[dernier].type === 'space') dernier -= 1;
  return { liens: lexer.tokens.links, ouverte: (dernier >= 0 && resteOuvert(jetons[dernier])) || jetons.some(formuleOuverte) };
}

/** HTML de marked pour une partie, avec les définitions de liens de tout le document. */
export function htmlPartie(texte: string, liens: Links): string {
  const lexer = new Lexer();
  Object.assign(lexer.tokens.links, liens);
  return Parser.parse(lexer.lex(texte));
}

function nettoyer(html: string, image?: (src: string) => string): string {
  const propre = DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: INTERDITS });
  if (!image) return propre;
  const modele = document.createElement('template');
  modele.innerHTML = propre;
  for (const img of modele.content.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    if (src) img.setAttribute('src', image(src));
    img.setAttribute('loading', 'lazy');
  }
  // Cases à cocher du rendu : affichées, pas cliquables.
  for (const caseACocher of modele.content.querySelectorAll('input')) caseACocher.setAttribute('disabled', '');
  return modele.innerHTML;
}

/** Partie rendue : `cle` change dès que son texte (ou une définition de lien du document) change. */
export type Partie = { cle: string; html: string };

/** Ce que garde un rendu pour le suivant : analyse et HTML de chaque partie. */
export type CacheRendu = { analyses: Map<string, Analyse>; html: Map<string, string> };

/**
 * Parties du texte, prêtes à être rendues séparément : `texte` est donné à marked tel qu'il se trouve dans le
 * document entier, retour à la ligne suivant compris.
 */
function parties(source: string, analyses: Map<string, Analyse>, suivantes: Map<string, Analyse>) {
  const obtenir = (texte: string) => {
    const analyse = suivantes.get(texte) ?? analyses.get(texte) ?? analyser(texte);
    suivantes.set(texte, analyse);
    return { texte, analyse };
  };
  const coupes = decouper(source);
  const resultat: { texte: string; analyse: Analyse }[] = [];
  for (let i = 0; i < coupes.length; i += 1) {
    if (i === coupes.length - 1) {
      resultat.push(obtenir(coupes[i]));
      break;
    }
    const partie = obtenir(`${coupes[i]}\n`);
    // Bloc resté ouvert là où la découpe le croyait fermé (cas rare) : la suite du document forme une seule partie.
    if (partie.analyse.ouverte) {
      resultat.push(obtenir(coupes.slice(i).join('\n')));
      break;
    }
    resultat.push(partie);
  }
  return resultat;
}

/** Parties du texte et définitions de liens du document : la première de chaque nom compte, comme pour le texte entier. */
function preparer(source: string, analyses: Map<string, Analyse>, suivantes: Map<string, Analyse>) {
  const liste = parties(source, analyses, suivantes);
  const liens: Links = {};
  for (const { analyse } of liste) {
    for (const [nom, lien] of Object.entries(analyse.liens)) if (!(nom in liens)) liens[nom] = lien;
  }
  return { liste, liens };
}

/**
 * Rendu partie par partie. `cache` vient du rendu précédent (même fonction `image`) : seules les parties nouvelles
 * passent par marked et DOMPurify. Le cache renvoyé ne garde que les parties actuelles.
 */
export function renderParts(
  source: string,
  image?: (src: string) => string,
  cache: CacheRendu = { analyses: new Map(), html: new Map() },
): { parties: Partie[]; cache: CacheRendu } {
  const suivant: CacheRendu = { analyses: new Map(), html: new Map() };
  const { liste, liens } = preparer(source, cache.analyses, suivant.analyses);
  const signature = Object.keys(liens).length ? JSON.stringify(liens) : '';
  const rendues = liste.map(({ texte }) => {
    const cle = `${signature}\u0000${texte}`;
    const html = suivant.html.get(cle) ?? cache.html.get(cle) ?? nettoyer(htmlPartie(texte, liens), image);
    suivant.html.set(cle, html);
    return { cle, html };
  });
  return { parties: rendues, cache: suivant };
}

/** HTML de marked partie par partie, sans DOMPurify : le même que pour le texte entier (vérifié par les tests). */
export function htmlParParties(source: string): string {
  const { liste, liens } = preparer(source, new Map(), new Map());
  return liste.map(({ texte }) => htmlPartie(texte, liens)).join('');
}

export function renderMarkdown(source: string, image?: (src: string) => string): string {
  return renderParts(source, image)
    .parties.map((partie) => partie.html)
    .join('');
}

/** Espaces au sens de `\s` des expressions régulières. */
function estEspace(code: number): boolean {
  return (
    (code >= 9 && code <= 13) ||
    code === 32 ||
    code === 0xa0 ||
    code === 0x1680 ||
    (code >= 0x2000 && code <= 0x200a) ||
    code === 0x2028 ||
    code === 0x2029 ||
    code === 0x202f ||
    code === 0x205f ||
    code === 0x3000 ||
    code === 0xfeff
  );
}

/** Statistiques du texte, affichées sous l'éditeur : comptées à chaque frappe, sans découper le texte. */
export function stats(source: string) {
  let mots = 0;
  let lignes = 1;
  let dansMot = false;
  for (let i = 0; i < source.length; i += 1) {
    const code = source.charCodeAt(i);
    if (code === 10) lignes += 1;
    const espace = estEspace(code);
    if (!espace && !dansMot) mots += 1;
    dansMot = !espace;
  }
  return { mots, caracteres: source.length, lignes };
}

const STYLE_EXPORT = `
:root { color-scheme: light; }
body { margin: 0; background: #f7f4ef; color: #14110e; font: 16px/1.65 "Segoe UI", system-ui, -apple-system, sans-serif; }
main { max-width: 760px; margin: 0 auto; padding: 48px 28px 80px; background: #fffcf8; min-height: 100vh; box-sizing: border-box; }
h1, h2, h3, h4 { line-height: 1.25; margin: 1.6em 0 0.6em; }
h1 { font-size: 2.1em; margin-top: 0; }
h2 { font-size: 1.5em; padding-bottom: 0.3em; border-bottom: 2px solid rgba(234, 88, 12, 0.35); }
a { color: #c2410c; }
code { font-family: "Cascadia Code", Consolas, Menlo, monospace; font-size: 0.92em; background: #f1ece4; padding: 0.12em 0.35em; border-radius: 6px; }
pre { background: #f1ece4; padding: 14px 16px; border-radius: 10px; overflow-x: auto; }
pre code { background: none; padding: 0; }
blockquote { margin: 1em 0; padding: 0.2em 1em; border-left: 4px solid #ea580c; color: #5c564e; background: rgba(234, 88, 12, 0.06); }
table { border-collapse: collapse; margin: 1em 0; }
th, td { border: 1px solid rgba(20, 17, 14, 0.18); padding: 6px 12px; }
th { background: #f1ece4; }
img { max-width: 100%; }
hr { border: 0; border-top: 1px solid rgba(20, 17, 14, 0.2); margin: 2em 0; }
li input[type="checkbox"] { accent-color: #ea580c; margin-right: 0.4em; }
.formule.centree { display: block; margin: 1em 0; text-align: center; overflow-x: auto; overflow-y: hidden; }
.schema { margin: 1.2em 0; text-align: center; }
.schema svg { max-width: 100%; height: auto; }
@media print {
  body, main { background: #fff; }
  main { max-width: none; min-height: 0; padding: 0; }
  a { color: inherit; }
  pre, blockquote, table, img, .schema, .formule.centree { break-inside: avoid; }
  h1, h2, h3, h4 { break-after: avoid; }
}
`;

function echapper(texte: string): string {
  return texte.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
}

/**
 * Page HTML autonome : `corps` (le rendu, formules et schémas déjà dessinés) et ses styles. `styles` s'ajoute aux
 * styles de la page (formules), `script` sert seulement à la page d'impression.
 */
export function pageHtml(titre: string, corps: string, { styles = '', script = '' }: { styles?: string; script?: string } = {}): string {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Plume">
<title>${echapper(titre)}</title>
<style>${STYLE_EXPORT}${styles}</style>${script ? `\n<script>${script}</script>` : ''}
</head>
<body>
<main>
${corps}
</main>
</body>
</html>
`;
}
