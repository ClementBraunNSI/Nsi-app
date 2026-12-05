// Vérification des défis : la structure du Markdown écrit est comparée à celle du document attendu (titres, listes,
// mises en forme, liens…), sans exiger les mêmes caractères (« * » ou « _ », « - » ou « * », espaces en trop).
// Le premier écart trouvé est expliqué avec la syntaxe à utiliser. Les formules se comparent sans leurs espaces, les
// schémas ligne par ligne.
import { marked, type Token, type Tokens } from 'marked';
import './extensions';
import type { JetonFormule } from './extensions';

type Inline =
  | { t: 'text'; v: string }
  | { t: 'strong' | 'em' | 'del'; c: Inline[] }
  | { t: 'code'; v: string }
  | { t: 'link'; href: string; c: Inline[] }
  | { t: 'image'; src: string; alt: string }
  | { t: 'math'; v: string; centree: boolean }
  | { t: 'br' };

type Item = { task: boolean; checked: boolean; b: Block[] };

type Block =
  | { t: 'heading'; depth: number; c: Inline[] }
  | { t: 'paragraph'; c: Inline[] }
  | { t: 'list'; ordered: boolean; items: Item[] }
  | { t: 'code'; lang: string; v: string }
  | { t: 'quote'; b: Block[] }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { t: 'hr' }
  | { t: 'math'; v: string }
  | { t: 'html'; v: string };

export type Verdict = { ok: true } | { ok: false; message: string };

/** Espaces, apostrophes typographiques et espaces insécables ne comptent pas. */
function propre(texte: string): string {
  return texte.replace(/[  ]/g, ' ').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
}

/** Une formule sans ses espaces ni accolades autour d'un seul caractère : « x^{2} + 1 » et « x^2+1 » se valent. */
const formuleNormalisee = (tex: string) => tex.replace(/\s+/g, '').replace(/([\^_])\{([^{}\\])\}/g, '$1$2');

function enLigne(tokens: Token[] | undefined, brut = ''): Inline[] {
  if (!tokens) return brut ? [{ t: 'text', v: brut }] : [];
  const sortie: Inline[] = [];
  const ajouterTexte = (v: string) => {
    const dernier = sortie[sortie.length - 1];
    if (dernier && dernier.t === 'text') dernier.v += v;
    else sortie.push({ t: 'text', v });
  };
  for (const token of tokens) {
    switch (token.type) {
      case 'strong':
      case 'em':
      case 'del':
        sortie.push({ t: token.type, c: enLigne((token as Tokens.Strong).tokens) });
        break;
      case 'codespan':
        sortie.push({ t: 'code', v: (token as Tokens.Codespan).text });
        break;
      case 'link': {
        const lien = token as Tokens.Link;
        sortie.push({ t: 'link', href: lien.href, c: enLigne(lien.tokens) });
        break;
      }
      case 'image': {
        const image = token as Tokens.Image;
        sortie.push({ t: 'image', src: image.href, alt: image.text });
        break;
      }
      case 'br':
        sortie.push({ t: 'br' });
        break;
      case 'formule': {
        const formule = token as unknown as JetonFormule;
        sortie.push({ t: 'math', v: formuleNormalisee(formule.tex), centree: formule.centree });
        break;
      }
      case 'checkbox':
        break;
      case 'text': {
        const texte = token as Tokens.Text;
        if (texte.tokens && texte.tokens.length) for (const morceau of enLigne(texte.tokens)) morceau.t === 'text' ? ajouterTexte(morceau.v) : sortie.push(morceau);
        else ajouterTexte(texte.text);
        break;
      }
      default:
        ajouterTexte('text' in token && typeof token.text === 'string' ? token.text : token.raw);
    }
  }
  return sortie.map((morceau) => (morceau.t === 'text' ? { ...morceau, v: morceau.v.replace(/\s+/g, ' ') } : morceau));
}

function blocs(tokens: Token[]): Block[] {
  const sortie: Block[] = [];
  for (const token of tokens) {
    switch (token.type) {
      case 'space':
      case 'def':
      case 'checkbox':
        break;
      case 'heading': {
        const titre = token as Tokens.Heading;
        sortie.push({ t: 'heading', depth: titre.depth, c: enLigne(titre.tokens) });
        break;
      }
      case 'paragraph':
      case 'text': {
        const texte = token as Tokens.Paragraph;
        sortie.push({ t: 'paragraph', c: enLigne(texte.tokens, texte.text) });
        break;
      }
      case 'list': {
        const liste = token as Tokens.List;
        sortie.push({
          t: 'list',
          ordered: liste.ordered,
          items: liste.items.map((item) => ({ task: Boolean(item.task), checked: Boolean(item.checked), b: blocs(item.tokens) })),
        });
        break;
      }
      case 'code': {
        const code = token as Tokens.Code;
        sortie.push({ t: 'code', lang: (code.lang ?? '').trim().toLowerCase(), v: code.text.replace(/[ \t]+$/gm, '').trimEnd() });
        break;
      }
      case 'blockquote':
        sortie.push({ t: 'quote', b: blocs((token as Tokens.Blockquote).tokens) });
        break;
      case 'table': {
        const tableau = token as Tokens.Table;
        sortie.push({
          t: 'table',
          head: tableau.header.map((cellule) => enLigne(cellule.tokens, cellule.text)),
          rows: tableau.rows.map((ligne) => ligne.map((cellule) => enLigne(cellule.tokens, cellule.text))),
        });
        break;
      }
      case 'hr':
        sortie.push({ t: 'hr' });
        break;
      case 'formuleCentree':
        sortie.push({ t: 'math', v: formuleNormalisee((token as unknown as { tex: string }).tex) });
        break;
      case 'html':
        sortie.push({ t: 'html', v: propre((token as Tokens.HTML).text) });
        break;
      default:
        if ('text' in token && typeof token.text === 'string') sortie.push({ t: 'paragraph', c: [{ t: 'text', v: token.text }] });
    }
  }
  return sortie;
}

export function structure(markdown: string): Block[] {
  return blocs(marked.lexer(markdown.replace(/\r\n/g, '\n'), { ...marked.defaults, gfm: true }));
}

// ---------------------------------------------------------------------------------------------------------------
// Texte et mises en forme

function texteSeul(inline: Inline[]): string {
  return propre(
    inline
      .map((morceau) => {
        switch (morceau.t) {
          case 'text':
          case 'code':
            return morceau.v;
          case 'image':
            return morceau.alt;
          case 'math':
            return '[formule]';
          case 'br':
            return ' ';
          default:
            return texteSeul(morceau.c);
        }
      })
      .join(''),
  );
}

type Forme = { genre: 'strong' | 'em' | 'del' | 'code' | 'link' | 'image' | 'math'; texte: string; cible?: string };

function formes(inline: Inline[], sortie: Forme[] = []): Forme[] {
  for (const morceau of inline) {
    if (morceau.t === 'strong' || morceau.t === 'em' || morceau.t === 'del') {
      sortie.push({ genre: morceau.t, texte: texteSeul(morceau.c) });
      formes(morceau.c, sortie);
    } else if (morceau.t === 'code') sortie.push({ genre: 'code', texte: propre(morceau.v) });
    else if (morceau.t === 'link') {
      sortie.push({ genre: 'link', texte: texteSeul(morceau.c), cible: morceau.href });
      formes(morceau.c, sortie);
    } else if (morceau.t === 'image') sortie.push({ genre: 'image', texte: propre(morceau.alt), cible: morceau.src });
    else if (morceau.t === 'math') sortie.push({ genre: 'math', texte: morceau.v, cible: morceau.centree ? 'centree' : '' });
  }
  return sortie;
}

const memeForme = (a: Forme, b: Forme) => a.genre === b.genre && a.texte === b.texte && (a.cible ?? '') === (b.cible ?? '');

function formeAttendue(forme: Forme): string {
  switch (forme.genre) {
    case 'strong':
      return `« ${forme.texte} » doit être en gras : « **${forme.texte}** ».`;
    case 'em':
      return `« ${forme.texte} » doit être en italique : « *${forme.texte}* ».`;
    case 'del':
      return `« ${forme.texte} » doit être barré : « ~~${forme.texte}~~ ».`;
    case 'code':
      return `« ${forme.texte} » doit être écrit comme du code : « \`${forme.texte}\` ».`;
    case 'link':
      return `« ${forme.texte} » doit être un lien vers ${forme.cible} : « [${forme.texte}](${forme.cible}) ».`;
    case 'image':
      return `Il manque l'image « ${forme.texte} » : « ![${forme.texte}](${forme.cible}) ».`;
    case 'math':
      return 'Une formule du texte ne correspond pas au rendu attendu : comparer les exposants (^), les indices (_), les fractions (\\frac{…}{…}) et les symboles.';
  }
}

function formeEnTrop(forme: Forme): string {
  if (forme.genre === 'math') return 'Une formule du texte n’est pas attendue, ou ne correspond pas au rendu attendu.';
  const nom = { strong: 'en gras', em: 'en italique', del: 'barré', code: 'écrit comme du code', link: 'un lien', image: 'une image' }[forme.genre];
  return forme.genre === 'image' ? `L'image « ${forme.texte} » n'est pas attendue.` : `« ${forme.texte} » ne doit pas être ${nom}.`;
}

function comparerEnLigne(attendu: Inline[], ecrit: Inline[], lieu: string): string | null {
  const texteAttendu = texteSeul(attendu);
  const texteEcrit = texteSeul(ecrit);
  if (texteAttendu !== texteEcrit) {
    return texteEcrit
      ? `${lieu} : le texte attendu est « ${texteAttendu} », le texte écrit est « ${texteEcrit} ».`
      : `${lieu} : le texte « ${texteAttendu} » manque.`;
  }
  const a = formes(attendu);
  const e = formes(ecrit);
  for (const forme of a) {
    const pareille = e.find((autre) => memeForme(autre, forme));
    if (pareille) continue;
    const presque = e.find((autre) => autre.genre === forme.genre && autre.texte === forme.texte);
    if (presque && forme.genre === 'link') return `Le lien « ${forme.texte} » doit mener à ${forme.cible}.`;
    if (presque && forme.genre === 'image') return `L'image « ${forme.texte} » doit avoir pour chemin ${forme.cible}.`;
    if (presque && forme.genre === 'math') {
      return forme.cible ? 'Cette formule doit être centrée sur sa ligne : l’entourer de « $$ ».' : 'Cette formule doit rester dans la phrase : l’entourer d’un seul « $ » de chaque côté.';
    }
    const memeCible = e.find((autre) => autre.genre === forme.genre && forme.genre === 'image' && autre.cible === forme.cible);
    if (memeCible) return `Le texte alternatif de l'image doit être « ${forme.texte} » (entre les crochets).`;
    return formeAttendue(forme);
  }
  for (const forme of e) if (!a.some((autre) => memeForme(autre, forme))) return formeEnTrop(forme);
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Blocs

function extrait(inline: Inline[]): string {
  const texte = texteSeul(inline);
  return texte.length > 42 ? `${texte.slice(0, 40)}…` : texte;
}

function decrire(bloc: Block): { nom: string; feminin: boolean } {
  switch (bloc.t) {
    case 'heading':
      return { nom: `un titre de niveau ${bloc.depth} (« ${extrait(bloc.c)} »)`, feminin: false };
    case 'paragraph':
      return { nom: `un paragraphe (« ${extrait(bloc.c)} »)`, feminin: false };
    case 'list':
      return { nom: bloc.ordered ? 'une liste numérotée' : 'une liste à puces', feminin: true };
    case 'code':
      return { nom: 'un bloc de code', feminin: false };
    case 'quote':
      return { nom: 'une citation', feminin: true };
    case 'table':
      return { nom: 'un tableau', feminin: false };
    case 'hr':
      return { nom: 'un séparateur (« --- »)', feminin: false };
    case 'math':
      return { nom: 'une formule centrée (« $$ … $$ »)', feminin: true };
    case 'html':
      return { nom: 'du HTML', feminin: false };
  }
}

const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

/** Erreurs de syntaxe fréquentes : le bloc écrit est un paragraphe alors qu'un autre bloc était attendu. */
function conseilParagraphe(attendu: Block, ecrit: Extract<Block, { t: 'paragraph' }>): string | null {
  const brut = texteSeul(ecrit.c);
  if (attendu.t === 'heading') {
    if (/^#{1,6}\S/.test(brut)) {
      return `Pour un titre, mettre une espace après les « # » : « ${'#'.repeat(attendu.depth)} ${brut.replace(/^#+/, '').trim()} ».`;
    }
    return `« ${extrait(ecrit.c)} » doit être un titre de niveau ${attendu.depth} : commencer la ligne par « ${'#'.repeat(attendu.depth)} ».`;
  }
  if (attendu.t === 'list') {
    if (/^([-*+]|\d+[.)])\S/.test(brut)) return `Pour une liste, mettre une espace après « ${attendu.ordered ? '1.' : '-'} ».`;
    return attendu.ordered
      ? 'Ce passage doit être une liste numérotée : une ligne par élément, commençant par « 1. », « 2. »…'
      : 'Ce passage doit être une liste à puces : une ligne par élément, commençant par « - ».';
  }
  if (attendu.t === 'code') return 'Ce passage doit être un bloc de code, entre deux lignes « ``` ».';
  if (attendu.t === 'quote') return 'Ce passage doit être une citation : commencer la ligne par « > ».';
  if (attendu.t === 'table') return 'Ce passage doit être un tableau : colonnes séparées par « | », et une ligne « | --- | --- | » sous la ligne d\'en-tête.';
  if (attendu.t === 'hr') return 'Il manque un séparateur : une ligne « --- », précédée d\'une ligne vide.';
  if (attendu.t === 'math') {
    return ecrit.c.some((morceau) => morceau.t === 'math')
      ? 'Cette formule doit être centrée sur sa ligne : l’entourer de « $$ » (seule sur sa ligne).'
      : 'Ce passage doit être une formule centrée : l’écrire entre deux « $$ ».';
  }
  return null;
}

function comparerItems(attendu: Item[], ecrit: Item[], ordonnee: boolean): string | null {
  const avecSousListe = attendu.some((item) => item.b.some((bloc) => bloc.t === 'list'));
  if (ecrit.length > attendu.length && avecSousListe) {
    return 'Certains éléments doivent former une sous-liste : décaler leurs lignes de deux espaces vers la droite, sous l’élément parent.';
  }
  if (attendu.length !== ecrit.length) {
    return `La liste doit contenir ${attendu.length} élément${attendu.length > 1 ? 's' : ''} (${ecrit.length} écrit${ecrit.length > 1 ? 's' : ''}). Chaque élément commence une nouvelle ligne par « ${ordonnee ? '1.' : '-'} ».`;
  }
  for (let i = 0; i < attendu.length; i += 1) {
    const a = attendu[i];
    const e = ecrit[i];
    const premier = a.b[0];
    const nom = premier && (premier.t === 'paragraph' || premier.t === 'heading') ? `« ${extrait(premier.c)} »` : `n° ${i + 1}`;
    if (a.task && !e.task) return `L'élément ${nom} doit être une case à cocher : « - [ ] ${nom.replace(/[«»]/g, '').trim()} ».`;
    if (!a.task && e.task) return `L'élément ${nom} ne doit pas être une case à cocher.`;
    if (a.task && a.checked !== e.checked) {
      return a.checked ? `La case ${nom} doit être cochée : « - [x] ».` : `La case ${nom} ne doit pas être cochée : « - [ ] ».`;
    }
    const sousListeAttendue = a.b.some((bloc) => bloc.t === 'list');
    const sousListeEcrite = e.b.some((bloc) => bloc.t === 'list');
    if (sousListeAttendue && !sousListeEcrite) {
      return `Il manque une sous-liste sous ${nom} : décaler ses éléments de deux espaces vers la droite.`;
    }
    if (!sousListeAttendue && sousListeEcrite) return `L'élément ${nom} ne doit pas contenir de sous-liste : retirer le décalage des lignes suivantes.`;
    const ecart = comparerBlocs(a.b, e.b, `Dans l'élément ${nom}`);
    if (ecart) return ecart;
  }
  return null;
}

function comparerBloc(attendu: Block, ecrit: Block, position: string): string | null {
  if (attendu.t !== ecrit.t) {
    if (ecrit.t === 'paragraph') {
      const conseil = conseilParagraphe(attendu, ecrit);
      if (conseil) return conseil;
    }
    const a = decrire(attendu);
    return `${majuscule(a.nom)} est attendu${a.feminin ? 'e' : ''} ${position}, mais le texte donne ${decrire(ecrit).nom}.`;
  }
  switch (attendu.t) {
    case 'heading': {
      const e = ecrit as typeof attendu;
      if (attendu.depth !== e.depth) {
        return `« ${extrait(e.c)} » est un titre de niveau ${e.depth} : il en faut un de niveau ${attendu.depth}, avec « ${'#'.repeat(attendu.depth)} ».`;
      }
      return comparerEnLigne(attendu.c, e.c, `Titre « ${extrait(attendu.c)} »`);
    }
    case 'paragraph':
      return comparerEnLigne(attendu.c, (ecrit as typeof attendu).c, 'Paragraphe');
    case 'list': {
      const e = ecrit as typeof attendu;
      if (attendu.ordered !== e.ordered) {
        return attendu.ordered
          ? 'Cette liste doit être numérotée : « 1. », « 2. »… au début des lignes.'
          : 'Cette liste doit être à puces : « - » au début des lignes, sans numéros.';
      }
      return comparerItems(attendu.items, e.items, attendu.ordered);
    }
    case 'code': {
      const e = ecrit as typeof attendu;
      if (attendu.lang && attendu.lang !== e.lang) {
        return e.lang
          ? `Le bloc de code doit être en ${attendu.lang}, pas en ${e.lang} : « \`\`\`${attendu.lang} ».`
          : `Le bloc de code doit indiquer son langage, juste après les accents graves : « \`\`\`${attendu.lang} ».`;
      }
      if (attendu.lang === 'mermaid') return comparerSchemas(attendu.v, e.v);
      if (attendu.v !== e.v) return 'Le contenu du bloc de code ne correspond pas à celui attendu.';
      return null;
    }
    case 'quote':
      return comparerBlocs(attendu.b, (ecrit as typeof attendu).b, 'Dans la citation');
    case 'table': {
      const e = ecrit as typeof attendu;
      if (attendu.head.length !== e.head.length) {
        return `Le tableau doit avoir ${attendu.head.length} colonnes (${e.head.length} écrites).`;
      }
      for (let i = 0; i < attendu.head.length; i += 1) {
        const ecart = comparerEnLigne(attendu.head[i], e.head[i], `En-tête de la colonne ${i + 1}`);
        if (ecart) return ecart;
      }
      if (attendu.rows.length !== e.rows.length) {
        return `Le tableau doit avoir ${attendu.rows.length} lignes sous l'en-tête (${e.rows.length} écrites).`;
      }
      for (let r = 0; r < attendu.rows.length; r += 1) {
        for (let c = 0; c < attendu.head.length; c += 1) {
          const ecart = comparerEnLigne(attendu.rows[r][c] ?? [], e.rows[r][c] ?? [], `Ligne ${r + 1}, colonne ${c + 1}`);
          if (ecart) return ecart;
        }
      }
      return null;
    }
    case 'hr':
      return null;
    case 'math':
      return attendu.v === (ecrit as typeof attendu).v
        ? null
        : 'La formule centrée ne correspond pas au rendu attendu : comparer les exposants (^), les indices (_), les fractions (\\frac{…}{…}) et les symboles.';
    case 'html':
      return attendu.v === (ecrit as typeof attendu).v ? null : 'Le HTML écrit ne correspond pas à celui attendu.';
  }
}

/** Lignes d'un schéma : `texte` pour les messages, `cle` (sans aucune espace) pour comparer. Lignes vides sautées. */
const lignesSchema = (code: string) =>
  code
    .split('\n')
    .map((ligne) => ligne.trim().replace(/\s+/g, ' ').replace(/;$/, ''))
    .filter(Boolean)
    .map((texte) => ({ texte, cle: texte.replace(/\s+/g, '') }));

/** Schémas Mermaid : même type de schéma, puis mêmes lignes (dans n'importe quel ordre, sauf la première). */
function comparerSchemas(attendu: string, ecrit: string): string | null {
  const a = lignesSchema(attendu);
  const e = lignesSchema(ecrit);
  if (!e.length) return 'Le schéma est vide.';
  if (a[0].cle !== e[0].cle) return `La première ligne du schéma doit donner son type : « ${a[0].texte} ».`;
  const manquante = a.slice(1).find((ligne) => !e.some((autre) => autre.cle === ligne.cle));
  if (manquante) return `Il manque une ligne au schéma : « ${manquante.texte} ».`;
  const enTrop = e.slice(1).find((ligne) => !a.some((autre) => autre.cle === ligne.cle));
  if (enTrop) return `La ligne « ${enTrop.texte} » du schéma n’est pas attendue.`;
  return null;
}

function comparerBlocs(attendu: Block[], ecrit: Block[], cadre: string | null): string | null {
  const prefixe = cadre ? `${cadre}, ` : '';
  for (let i = 0; i < attendu.length; i += 1) {
    const a = attendu[i];
    const e = ecrit[i];
    const position = i === 0 ? 'au début' : `après ${decrire(attendu[i - 1]).nom}`;
    if (!e) {
      const d = decrire(a);
      return majuscule(`${prefixe}il manque ${d.nom} ${position}.`);
    }
    const ecart = comparerBloc(a, e, position);
    if (ecart) return cadre ? `${cadre} : ${ecart.charAt(0).toLowerCase()}${ecart.slice(1)}` : ecart;
  }
  if (ecrit.length > attendu.length) {
    return majuscule(`${prefixe}${decrire(ecrit[attendu.length]).nom} est en trop à la fin.`);
  }
  return null;
}

export function verifier(attendu: string, ecrit: string): Verdict {
  const ecart = comparerBlocs(structure(attendu), structure(ecrit), null);
  return ecart ? { ok: false, message: ecart } : { ok: true };
}
