import { marked } from 'marked';
import { describe, expect, it } from 'vitest';
import { DEFIS, LECONS, MODELES } from './content';
import { remarquesPlan, titres } from './extensions';
import { decouper, htmlParParties as parParties, stats } from './render';

const entier = (source: string) => marked.parse(source, { async: false }) as string;

const RAPPORT = Array.from(
  { length: 30 },
  (_, i) =>
    `## Partie ${i}\n\nUn paragraphe avec du **gras** et un [lien](https://example.org/${i}).\n\n- point\n  - sous-point\n- [x] fait\n\n` +
    '```python\n# commentaire\ndef f(x):\n    return x\n```\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n> Une citation.\n\n---\n',
).join('\n');

const PIEGES: Record<string, string> = {
  'commentaires Python dans un bloc de code': 'Avant\n\n```python\n# pas un titre\n\nx = 1\n\n# toujours du code\n```\n\n# Titre\n\nTexte',
  'bloc de code non fermé': '# Un\n\n```\n# dans le code\n\n## encore du code',
  'barrière plus longue': '````\n```\n\n# code\n```\n````\n\n# Titre',
  'barrière en tildes': '~~~\n\n# code\n~~~\n\n# Titre',
  'accents graves dans la ligne': '``` a`b\n\n# Titre\n\ntexte',
  'titre sans ligne vide avant': 'Paragraphe\n# Titre\n\nSuite',
  'titre dans une liste': '- élément\n\n  # titre dans l’élément\n\n# Titre\n\n- autre',
  'titre cité': '> citation\n\n> # titre cité\n\n# Titre',
  'bloc HTML centré': '<div align="center">\n\n# Titre centré\n\nTexte\n\n</div>\n\n# Suite',
  'détails repliables': '<details>\n<summary>Voir</summary>\n\n## Caché\n\n</details>\n\n## Visible',
  'commentaire HTML': '<!--\n\n# masqué\n\n-->\n\n# Titre',
  'bloc pre': '<pre>\n\n# dans pre\n\n</pre>\n\n# Titre',
  'lien automatique en début de ligne': '<https://example.org>\n\n# Titre\n\n<a@b.fr>\n\n## Autre',
  'définitions de liens à la fin': '# Un\n\nVoir [le site][site] et [python].\n\n# Deux\n\n![logo][img]\n\n[site]: https://example.org "Le site"\n[python]: https://python.org\n[img]: logo.png',
  'définition avec titre à la ligne': '# Un\n\n[lien][x]\n\n# Deux\n\n[x]: https://example.org\n  "Titre"',
  'définition dans un paragraphe': '# Un\n\n[x]\n\n# Deux\n\nTexte\n[x]: https://faux.example',
  'définition en double': '# Un\n\n[x]: https://premier.example\n\n# Deux\n\n[x]\n\n[x]: https://second.example',
  'séparateurs variés': 'a\n\n---\n\nb\n\n***\n\nc\n\n- - -\n\nd\n\n* * *\n\ne\n\n___',
  'titre setext': 'Titre\n===\n\nSous-titre\n---\n\n# Titre\n\nTexte\n---',
  'liste puis séparateur': '- a\n- b\n\n---\n\n* c\n\n* * *\n\n1. d',
  'liste lâche avant un titre': '- a\n\n- b\n\n# Titre\n\n- c\n- d',
  'code indenté': '    # code\n\n# Titre\n\n    ---',
  'tableau': '| a | b |\n| --- | --- |\n| 1 | 2 |\n\n# Titre\n\n| c |\n| - |\n| 3 |',
  'retours chariot': '# Un\r\n\r\nTexte\r\n\r\n# Deux\r\n',
  'titres vides': '#\n\n##\n\n# \n\nTexte',
  'texte vide': '',
  'formule centrée avec un titre dedans': 'Avant\n\n$$\n# pas un titre\n\nx^2\n$$\n\n# Titre',
  'formule centrée non fermée': '# Un\n\n$$\nx\n\n# Deux',
  'formule centrée sur une ligne': '$$x^2$$\n\n# Titre\n\n$$$$\n\n# Deux\n\n$$',
  '$$ au milieu d’une ligne': '$$\na $$ b\n\n# Titre\n$$\n\n# Après',
  'formules dans le texte': '# Prix\n\n5 $ et 6 $, $5 et $6, $x^2$ et $$y$$, `$code$`, \\$échappé$.',
  'schéma': '```mermaid\ngraph LR\n\n# A --- B\n```\n\n# Titre',
};

// Générateur pseudo-aléatoire à graine fixe : mêmes textes à chaque essai.
function aleatoire(graine: number) {
  return () => {
    graine = (graine * 1103515245 + 12345) % 2147483648;
    return graine / 2147483648;
  };
}

// Textes au hasard : surtout des blocs ordinaires, entre lesquels les coupes tombent, et parfois un bloc piégeux
// (code ou HTML resté ouvert, définition mal placée) qui doit empêcher ou faire réunir les coupes suivantes.
const ORDINAIRES = [
  '# Titre', '## Partie', '### Sous-partie', '---', '***', '- - -', '* * *', '___',
  'Un paragraphe **gras** et [lien][ref], [x] et [autre].', 'Ligne un\nligne deux', 'Titre setext\n===', 'Sous-titre\n---',
  '- a\n- b\n  - c', '- a\n\n- b', '1. un\n2. deux', '* x\n* y', '- [ ] t\n- [x] u', '- item\n\n  ```python\n  # c\n\n  # d\n  ```',
  '```python\n# commentaire\n\n# encore\n```', '~~~\n# x\n\n## y\n~~~', '````\n```\n\n# z\n```\n````', '    code indenté\n\n    # suite',
  '> citation\n> # t', '> ```\n> # c', '> a\n\n> b', '| a | b |\n| --- | --- |\n| 1 | 2 |', '<div align="center">\n<img src="logo.png">\n</div>',
  '<!-- court -->', '<br>', '<https://example.org>', 'Texte <span>html</span>.', '[ref]: https://example.org "Titre"',
  '[x]: /chemin\n  "Titre à la ligne"', '[autre]: <https://a.b>', '> [x]: /cite', '- [ref]: /liste', 'Texte\n[x]: /faux', '#Pas un titre', '#',
  'Une formule $x^2$ et $$\\frac{a}{b}$$.', '$$\nx^2\n$$', '$$ y $$', '```mermaid\ngraph LR\n  A --> B\n```', '5 $ et 6 $',
];
const PIEGEUX = [
  '- item\n  ```\n  code\n  ```', '- item\n  ```\n# pas dedans\n  ```', '```\nnon fermé', '``` a`b', '<div align="center">', '</div>',
  '<details>\n<summary>Voir</summary>', '</details>', '<!-- commentaire\n\n# caché', 'fin -->', '<pre>\n\n# p', '</pre>',
  '<img src="x.png">\n```python', '<span>ouvert', '<script>\nalert(1)\n\n# s', '</script>', '<div>\n```\n\n# d', '  ```\n\n# t\n  ```',
  '$$', '$$\n\n# f', 'a $$', '$$$$', '- $$\n  x', '> $$\n> # q',
];

describe('rendu par parties', () => {
  it('donne le même HTML que le texte entier, pour le contenu de Plume', () => {
    const textes = [...LECONS.map((l) => l.exemple), ...MODELES.map((m) => m.contenu), ...DEFIS.flatMap((d) => [d.cible, d.depart])];
    for (const texte of textes) expect(parParties(texte)).toBe(entier(texte));
  });

  it('donne le même HTML que le texte entier, pour les cas délicats', () => {
    for (const [nom, texte] of Object.entries(PIEGES)) expect(parParties(texte), nom).toBe(entier(texte));
  });

  it('donne le même HTML que le texte entier, pour 2000 textes au hasard', () => {
    const tirer = aleatoire(42);
    const choisir = (liste: string[]) => liste[Math.floor(tirer() * liste.length)];
    for (let n = 0; n < 2000; n += 1) {
      const blocs = Array.from({ length: 3 + Math.floor(tirer() * 30) }, () => choisir(tirer() < 0.08 ? PIEGEUX : ORDINAIRES));
      const texte = blocs.map((bloc, i) => (i ? (tirer() < 0.9 ? '\n\n' : '\n') : '') + bloc).join('');
      expect(parParties(texte), texte).toBe(entier(texte));
    }
  });

  it('coupe un long document à chaque partie, et jamais dans le code ni le HTML', () => {
    expect(decouper(RAPPORT)).toHaveLength(60);
    expect(decouper(PIEGES['commentaires Python dans un bloc de code'])).toHaveLength(2);
    expect(decouper(PIEGES['bloc HTML centré'])).toHaveLength(2);
    expect(decouper(PIEGES['détails repliables'])).toHaveLength(2);
    expect(decouper(PIEGES['bloc de code non fermé'])).toHaveLength(1);
  });
});

describe('plan du document', () => {
  it('liste les titres, sans ceux des blocs de code ni des formules', () => {
    const texte = '# Projet\n\nTexte\n\n## Une **partie** [liée](x)\n\n```python\n# commentaire\n```\n\n$$\n# x\n$$\n\nSouligné\n---\n\n#### Trop loin\n\n# Second';
    expect(titres(texte)).toEqual([
      { niveau: 1, texte: 'Projet', ligne: 1 },
      { niveau: 2, texte: 'Une partie liée', ligne: 5 },
      { niveau: 2, texte: 'Souligné', ligne: 15 },
      { niveau: 4, texte: 'Trop loin', ligne: 18 },
      { niveau: 1, texte: 'Second', ligne: 20 },
    ]);
    const remarques = remarquesPlan(titres(texte));
    expect(remarques.get(18)).toContain('Niveau sauté');
    expect(remarques.get(20)).toContain('un seul titre de niveau 1');
  });
});

describe('statistiques', () => {
  it('comptent les mots et les lignes comme un découpage du texte', () => {
    const decoupage = (source: string) => {
      const texte = source.trim();
      return { mots: texte ? texte.split(/\s+/).length : 0, caracteres: source.length, lignes: source ? source.split('\n').length : 1 };
    };
    const textes = ['', ' ', '\n', 'un', ' un  deux\n\ntrois ', 'a\u00a0b\u202fc\u3000d\ufeffe', '\ttab\r\nfin\n', RAPPORT, ...LECONS.map((l) => l.exemple)];
    for (const texte of textes) expect(stats(texte), JSON.stringify(texte)).toEqual(decoupage(texte));
  });
});
