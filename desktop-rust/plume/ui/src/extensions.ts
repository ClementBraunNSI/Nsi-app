// Extensions de marked, partagées par le rendu et la vérification des défis :
// - formules : « $x^2$ » dans le texte, « $$ … $$ » sur leurs propres lignes (formule centrée) ;
// - schémas : bloc de code « ```mermaid ».
// Le rendu ne contient que le texte de la formule ou du schéma (`<span class="formule">`, `<div class="schema">`) :
// KaTeX et Mermaid, chargés à part, le remplacent ensuite dans l'aperçu (voir schemas.ts). Une formule s'écrit sur
// une seule ligne dans le texte ; un « $ » suivi ou précédé d'une espace n'en ouvre ni n'en ferme pas (« 5 $ et 6 $ »).
import { marked, type Tokens } from 'marked';

/** Formule centrée : « $$ » en début de ligne, jusqu'à la première ligne qui finit par « $$ » (la même au besoin). */
export const DEBUT_FORMULE = /^ {0,3}\$\$/;
export const FIN_FORMULE = /\$\$[ \t]*$/;
const BLOC_FORMULE = /^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n+|$)/;
const FORMULE_CENTREE_EN_LIGNE = /^\$\$(?!\$)((?:\\.|[^\\$\n])+?)\$\$/;
const FORMULE_EN_LIGNE = /^\$(?![\s$])((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\d)/;

function echapper(texte: string): string {
  return texte.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
}

export type JetonFormule = { type: 'formule'; raw: string; tex: string; centree: boolean };

marked.use({
  extensions: [
    {
      name: 'formuleCentree',
      level: 'block',
      // Début possible d'une formule centrée, pour couper le paragraphe qui la précède. marked donne le texte privé
      // de son premier caractère : seul un « $$ » après un retour à la ligne compte, jamais un « $$ » en fin de ligne.
      start: (src: string) => {
        const trouve = /\n {0,3}\$\$/.exec(src);
        return trouve ? trouve.index + 1 : undefined;
      },
      tokenizer(src: string) {
        const trouve = BLOC_FORMULE.exec(src);
        if (!trouve || !trouve[1].trim()) return undefined;
        return { type: 'formuleCentree', raw: trouve[0], tex: trouve[1].trim() };
      },
      renderer: (jeton) => `<div class="formule centree">${echapper(jeton.tex as string)}</div>\n`,
    },
    {
      name: 'formule',
      level: 'inline',
      start: (src: string) => {
        const position = src.indexOf('$');
        return position < 0 ? undefined : position;
      },
      tokenizer(src: string) {
        const centree = FORMULE_CENTREE_EN_LIGNE.exec(src);
        if (centree && centree[1].trim()) return { type: 'formule', raw: centree[0], tex: centree[1].trim(), centree: true };
        const trouve = FORMULE_EN_LIGNE.exec(src);
        if (!trouve) return undefined;
        return { type: 'formule', raw: trouve[0], tex: trouve[1], centree: false };
      },
      renderer: (jeton) => `<span class="formule${jeton.centree ? ' centree' : ''}">${echapper(jeton.tex as string)}</span>`,
    },
  ],
  renderer: {
    code(jeton: Tokens.Code) {
      if ((jeton.lang ?? '').trim().toLowerCase() !== 'mermaid') return false;
      return `<div class="schema"><pre><code class="language-mermaid">${echapper(jeton.text)}\n</code></pre></div>\n`;
    },
  },
});

/** Titres du document, pour le plan : niveau, texte sans mise en forme, numéro de ligne (à partir de 1). */
export type Titre = { niveau: number; texte: string; ligne: number };

const BARRIERE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const FIN_BARRIERE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const ATX = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const PAS_UN_PARAGRAPHE = /^ {0,3}([-*+>|#]|\d+[.)]|<|`{3}|~{3}|\$\$)|^( {4}|\t)/;

/** Texte d'un titre sans sa syntaxe : liens, images, gras, italique, code. */
export function texteBrut(titre: string): string {
  return titre
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/!?\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/(\*\*|__|~~)(.+?)\1/g, '$2')
    .replace(/([*_])(.+?)\1/g, '$2')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!|$])/g, '$1')
    .trim();
}

/**
 * Titres du texte, dans l'ordre : « # Titre » et titres soulignés (« === », « --- » sous une ligne de texte). Les
 * blocs de code, formules centrées et commentaires HTML sont sautés. Lecture ligne par ligne, sans marked : rapide
 * même pour un long document.
 */
export function titres(source: string): Titre[] {
  const lignes = source.replace(/\r\n?/g, '\n').split('\n');
  const liste: Titre[] = [];
  let barriere: string | null = null;
  let fin: RegExp | null = null;
  for (let i = 0; i < lignes.length; i += 1) {
    const ligne = lignes[i];
    if (barriere) {
      const f = FIN_BARRIERE.exec(ligne);
      if (f && f[1][0] === barriere[0] && f[1].length >= barriere.length) barriere = null;
      continue;
    }
    if (fin) {
      if (fin.test(ligne)) fin = null;
      continue;
    }
    const ouverture = BARRIERE.exec(ligne);
    if (ouverture && !(ouverture[1][0] === '`' && ouverture[2].includes('`'))) {
      barriere = ouverture[1];
      continue;
    }
    if (DEBUT_FORMULE.test(ligne)) {
      if (!FIN_FORMULE.test(ligne.replace(DEBUT_FORMULE, ''))) fin = FIN_FORMULE;
      continue;
    }
    if (/^ {0,3}<!--/.test(ligne)) {
      if (!ligne.slice(ligne.indexOf('<!--') + 4).includes('-->')) fin = /-->/;
      continue;
    }
    const atx = ATX.exec(ligne);
    if (atx) {
      liste.push({ niveau: atx[1].length, texte: texteBrut(atx[2] ?? ''), ligne: i + 1 });
      continue;
    }
    const souligne = SETEXT.exec(ligne);
    const precedente = lignes[i - 1];
    const avant = lignes[i - 2];
    if (
      souligne &&
      i > 0 &&
      precedente.trim() &&
      !PAS_UN_PARAGRAPHE.test(precedente) &&
      !SETEXT.test(precedente) &&
      (i < 2 || !avant.trim() || ATX.test(avant))
    ) {
      liste.push({ niveau: souligne[1][0] === '=' ? 1 : 2, texte: texteBrut(precedente), ligne: i });
    }
  }
  return liste;
}

/** Remarques sur le plan : plusieurs titres de niveau 1, niveau sauté (« ### » juste après « # »). */
export function remarquesPlan(liste: Titre[]): Map<number, string> {
  const remarques = new Map<number, string>();
  const principaux = liste.filter((titre) => titre.niveau === 1);
  if (principaux.length > 1) {
    for (const titre of principaux.slice(1)) remarques.set(titre.ligne, 'Un document a en général un seul titre de niveau 1 : celui-ci peut passer au niveau 2 (« ## »).');
  }
  let precedent = 0;
  for (const titre of liste) {
    if (precedent && titre.niveau > precedent + 1 && !remarques.has(titre.ligne)) {
      remarques.set(titre.ligne, `Niveau sauté : un titre de niveau ${titre.niveau} juste après un titre de niveau ${precedent}. Utiliser « ${'#'.repeat(precedent + 1)} ».`);
    }
    precedent = titre.niveau;
  }
  return remarques;
}
