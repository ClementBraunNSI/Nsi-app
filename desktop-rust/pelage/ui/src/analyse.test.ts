import { describe, expect, it } from 'vitest';
import { analyserCss, analyserHtml, analyserPage, type Probleme } from './analyse';
import { MODELES, PAGE_DE_DEPART } from './content';

const PAGE = (corps: string, tete = '<meta charset="utf-8">\n<title>Essai</title>') =>
  `<!DOCTYPE html>\n<html lang="fr">\n<head>\n${tete}\n</head>\n<body>\n${corps}\n</body>\n</html>\n`;

const messages = (problemes: Probleme[], gravite?: Probleme['gravite']) =>
  problemes.filter((p) => !gravite || p.gravite === gravite).map((p) => p.message);

/** Texte désigné par le problème dans la source. */
const souligne = (source: string, probleme: Probleme) => source.slice(probleme.debut, probleme.fin);

describe('analyse du HTML', () => {
  it('ne signale rien sur une page correcte', () => {
    const source = PAGE(
      '<header><h1 class="titre">Mon site</h1></header>\n<p>Du <strong>texte</strong> et un <a href="https://example.org">lien</a>.<br>Suite.</p>\n<img src="images/renard.png" alt="Un renard">\n<ul>\n  <li>un</li>\n  <li>deux</li>\n</ul>',
    );
    expect(analyserHtml(source, 'index.html').problemes).toEqual([]);
  });

  it('signale une balise jamais fermée, à l’endroit de son ouverture', () => {
    const source = PAGE('<div>\n<p>Texte</p>');
    const [probleme] = analyserHtml(source, 'index.html').problemes;
    expect(probleme.gravite).toBe('erreur');
    expect(probleme.message).toMatch(/<div> \(ligne 8\) n’est jamais fermée/);
    expect(souligne(source, probleme)).toBe('<div');
  });

  it('explique les balises fermées dans le désordre', () => {
    const { problemes } = analyserHtml(PAGE('<p><strong>gras</p></strong>'), 'index.html');
    expect(messages(problemes)).toEqual([
      expect.stringMatching(/<strong> \(ligne 8\) doit être fermée avant <\/p>/),
      expect.stringMatching(/<\/strong> ne ferme aucune balise ouverte/),
    ]);
  });

  it('reconnaît un titre fermé au mauvais niveau', () => {
    const { problemes } = analyserHtml(PAGE('<h1>Titre</h2>\n<p>Suite</p>'), 'index.html');
    expect(messages(problemes)).toEqual([expect.stringMatching(/<h1> \(ligne 8\) se ferme avec <\/h1>, pas <\/h2>/)]);
  });

  it('propose la bonne balise pour une faute de frappe ou un nom français', () => {
    expect(messages(analyserHtml('<parahraphe>x</parahraphe>', 'a.html').problemes)[0]).toMatch(/n’existe pas en HTML/);
    expect(messages(analyserHtml('<strnog>x</strnog>', 'a.html').problemes)[0]).toMatch(/Peut-être <strong>/);
    expect(messages(analyserHtml('<titre>x</titre>', 'a.html').problemes)[0]).toMatch(/en anglais : <h1> \(titre affiché\) ou <title>/);
    expect(messages(analyserHtml('<image src="a.png">', 'a.html').problemes)[0]).toMatch(/en anglais : <img>/);
  });

  it('repère le guillemet fermant oublié', () => {
    const source = '<a href="page.html>Accueil</a>\n<p class="note">Texte</p>';
    expect(messages(analyserHtml(source, 'a.html').problemes)[0]).toMatch(/guillemet fermant après href="page\.html/);
  });

  it('repère le « > » oublié', () => {
    expect(messages(analyserHtml('<p class="a"\n<em>x</em></p>', 'a.html').problemes)).toContainEqual(expect.stringMatching(/Il manque « > » pour fermer la balise <p>/));
  });

  it('explique qu’un paragraphe ne contient pas de bloc', () => {
    const { problemes } = analyserHtml('<p>Intro\n<div>bloc</div>\n</p>', 'a.html');
    expect(messages(problemes)).toEqual([expect.stringMatching(/<p> \(ligne 1\) ne peut pas contenir <div>/)]);
  });

  it('conseille de fermer les éléments de liste, sans en faire une erreur', () => {
    const { problemes } = analyserHtml('<ul>\n<li>un\n<li>deux\n</ul>', 'a.html');
    expect(problemes.map((p) => p.gravite)).toEqual(['conseil', 'conseil']);
  });

  it('signale les balises vides fermées et les « /> » trompeurs', () => {
    expect(messages(analyserHtml('<p>a<br></br>b</p>', 'a.html').problemes)).toEqual([expect.stringMatching(/<br> n’a pas de balise fermante/)]);
    expect(messages(analyserHtml('<div/>\n<p>x</p>', 'a.html').problemes)[0]).toMatch(/« \/> » ne ferme pas <div>/);
    expect(analyserHtml('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>', 'a.html').problemes).toEqual([]);
  });

  it('vérifie les images, les identifiants et les classes', () => {
    const { problemes } = analyserHtml('<img src="a.png">\n<img alt="x">\n<p id="a">1</p><p id="a">2</p>\n<p class=".note">3</p>\n<p class="a, b">4</p>', 'a.html');
    expect(messages(problemes)).toEqual([
      expect.stringMatching(/Il manque l’attribut alt/),
      expect.stringMatching(/Il manque l’attribut src/),
      expect.stringMatching(/« a » est déjà utilisé ligne 3/),
      expect.stringMatching(/sans point : class="note"/),
      expect.stringMatching(/sans virgule : class="a b"/),
    ]);
  });

  it('signale les chemins qui ne marcheront qu’ici, et les adresses sans https', () => {
    const { problemes } = analyserHtml('<img src="C:\\Users\\eleve\\photo.png" alt="x">\n<a href="www.example.org">lien</a>', 'a.html');
    expect(messages(problemes)).toEqual([expect.stringMatching(/fichier de cet ordinateur seulement/), expect.stringMatching(/commence par https:\/\//)]);
  });

  it('donne les conseils d’une page complète', () => {
    const { problemes } = analyserHtml('<html>\n<head></head>\n<body><p>x</p></body>\n</html>', 'a.html');
    expect(problemes.every((p) => p.gravite === 'conseil')).toBe(true);
    expect(messages(problemes).join(' ')).toMatch(/DOCTYPE.*lang="fr".*charset.*<title>/s);
    expect(analyserHtml('<p>Un extrait</p>', 'a.html').problemes).toEqual([]);
  });

  it('prévient une seule fois que le JavaScript ne tourne pas', () => {
    const { problemes } = analyserHtml('<button onclick="go()">a</button>\n<script>alert(1)</script>', 'a.html');
    expect(messages(problemes)).toEqual([expect.stringMatching(/n’exécute pas le JavaScript/)]);
  });

  it('analyse le CSS des balises <style> et des attributs style', () => {
    const source = '<style>\nh1 { colr: red; }\n</style>\n<p style="color: rouge">x</p>';
    const { problemes } = analyserHtml(source, 'a.html');
    expect(problemes.map((p) => souligne(source, p))).toEqual(['colr', 'rouge']);
  });

  it('ne lit pas le contenu des scripts et des commentaires comme du HTML', () => {
    expect(analyserHtml('<!-- <div> --><p>a</p><textarea><b></textarea>', 'a.html').problemes).toEqual([]);
  });
});

describe('analyse du CSS', () => {
  const css = (texte: string, classes: string[] = [], ids: string[] = []) =>
    analyserCss(texte, 'style.css', { classes: new Set(classes), ids: new Set(ids) });

  it('ne signale rien sur une feuille correcte', () => {
    const texte = `/* Couleurs { } */
@media (max-width: 600px) {
  .carte { padding: 8px 12px; }
}
body { font-family: "Luciole", sans-serif; background: #fffcf8 url("fond.png") no-repeat; margin: 0 auto; }
h1, h2 > a:hover, .carte::before { color: rgb(234, 88, 12); font-weight: 700; text-align: center !important; }
#haut { display: flex; gap: 1.5rem; border: 1px solid #ccc; line-height: 1.6; transition: color 0.2s; }
@keyframes saut { from { top: 0; } 50% { top: -10px; } }`;
    expect(css(texte, ['carte'], ['haut'])).toEqual([]);
  });

  it('repère le « ; » oublié en fin de ligne', () => {
    const texte = 'h1 {\n  color: red\n  font-size: 20px;\n}';
    const [probleme, ...reste] = css(texte);
    expect(reste).toEqual([]);
    expect(probleme.message).toMatch(/Il manque « ; » .*« color » et « font-size »/);
    expect(texte.slice(0, probleme.fin).split('\n').length).toBe(2);
  });

  it('repère l’accolade oubliée entre deux règles', () => {
    const texte = 'h1 {\n  color: red;\n\np {\n  color: blue;\n}';
    expect(messages(css(texte))).toEqual([expect.stringMatching(/Il manque « } » pour fermer la règle « h1 » avant « p »/)]);
    expect(messages(css('h1 { color: red;'))).toEqual([expect.stringMatching(/« h1 » n’est jamais fermée/)]);
    expect(messages(css('h1 { color: red; }}'))).toEqual([expect.stringMatching(/« } » en trop/)]);
  });

  it('corrige les propriétés et les valeurs écrites en français', () => {
    expect(messages(css('p { couleur: red; }'))[0]).toMatch(/s’écrivent en anglais \(« color »\)/);
    expect(messages(css('p { color: rouge; }'))[0]).toMatch(/en anglais \(« red »\)/);
    expect(messages(css('p { text-align: centre; }'))[0]).toMatch(/« center »/);
  });

  it('propose la propriété ou la couleur la plus proche', () => {
    expect(messages(css('p { backgroud-color: red; }'))[0]).toMatch(/Peut-être « background-color »/);
    expect(messages(css('p { color: orang; }'))[0]).toMatch(/Peut-être « orange »/);
    expect(messages(css('p { colour: red; }'))[0]).toMatch(/« color »/);
  });

  it('vérifie les unités et les nombres', () => {
    expect(messages(css('p { font-size: 20; }'))[0]).toMatch(/il manque l’unité, par exemple « 20px »/);
    expect(messages(css('p { width: 20 px; }'))[0]).toMatch(/Pas d’espace .*« 20px »/);
    expect(messages(css('p { margin: 10pxx; }'))[0]).toMatch(/« pxx » n’est pas une unité/);
    expect(messages(css('p { font-size: 1,5em; }'))[0]).toMatch(/avec un point : « 1\.5em »/);
    expect(css('p { margin: 0; line-height: 1.5; font-weight: 600; opacity: 0.5; z-index: 2; }')).toEqual([]);
  });

  it('vérifie les codes couleur', () => {
    expect(messages(css('p { color: #ff000; }'))[0]).toMatch(/« #ff000 » n’est pas un code couleur/);
    expect(messages(css('p { border: 2px solid #12345g; }'))[0]).toMatch(/« #12345g »/);
  });

  it('explique les déclarations mal formées', () => {
    expect(messages(css('p { color = red; }'))[0]).toMatch(/« : » et non « = »/);
    expect(messages(css('p { color red; }'))[0]).toMatch(/Il manque « : » .*« color: red »/);
    expect(messages(css('p { color: ; }'))[0]).toMatch(/n’a pas de valeur/);
    expect(messages(css('color: red;\np { margin: 0; }'))[0]).toMatch(/en dehors de toute règle/);
    expect(messages(css('font size: 12px'.replace(/^/, 'p { ') + ' }'))[0]).toMatch(/sans espace : « font-size »/);
  });

  it('relie les sélecteurs à la page', () => {
    expect(messages(css('.carte { margin: 0; }', ['carte'])).length).toBe(0);
    expect(messages(css('.crate { margin: 0; }', ['carte']))[0]).toMatch(/classe « crate ».*Peut-être « \.carte »/);
    expect(messages(css('carte { margin: 0; }', ['carte']))[0]).toMatch(/écrire « \.carte », avec un point/);
    expect(messages(css('#menu { margin: 0; }', [], ['haut']))[0]).toMatch(/l’identifiant « menu »/);
    expect(messages(css('titre { margin: 0; }'))[0]).toMatch(/« titre » n’est pas une balise HTML/);
    expect(messages(css('<h1> { margin: 0; }'))[0]).toMatch(/sans chevrons : « h1 »/);
    expect(messages(css('a:hoover { margin: 0; }'))[0]).toMatch(/« :hover »/);
  });

  it('signale une propriété donnée deux fois', () => {
    expect(css('p { color: red; color: blue; }').map((p) => p.gravite)).toEqual(['conseil']);
  });

  it('ne se trompe pas sur les chaînes et les commentaires', () => {
    expect(css('p::before { content: "{ ; }"; } /* a { b */')).toEqual([]);
    expect(messages(css('p { margin: 0; } /* fin'))[0]).toMatch(/jamais fermé/);
  });
});

describe('analyse de la page entière', () => {
  it('ne signale rien sur la page de départ et les modèles', () => {
    for (const projet of [PAGE_DE_DEPART, ...MODELES.map((modele) => modele.projet)]) {
      const feuilles = Object.entries(projet.feuilles).map(([rel, css]) => ({ rel, css }));
      expect(analyserPage(projet.nom, projet.html, feuilles)).toEqual([]);
    }
  });
});
