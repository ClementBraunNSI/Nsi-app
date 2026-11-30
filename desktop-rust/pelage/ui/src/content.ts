// Contenu pédagogique de Pelage : page de départ, leçons du guide, aide-mémoire, défis et modèles.
// Textes impersonnels (infinitif ou passif), comme sur le site.

/** Une page et ses feuilles de style (chemin dans le dossier de la page → contenu). */
export type Projet = { nom: string; html: string; feuilles: Record<string, string> };

export type Lecon = {
  id: string;
  partie: 'HTML' | 'CSS';
  titre: string;
  texte: string;
  /** Extrait de HTML, inséré à la place du curseur par « Essayer ». */
  html: string;
  /** Règles CSS de l'exemple, ajoutées à la fin de la feuille de style. */
  css?: string;
  /** Exemple à lire seulement (page entière) : pas de bouton « Essayer ». */
  lectureSeule?: boolean;
};

export type Defi = {
  id: string;
  titre: string;
  consigne: string;
  indice: string;
  cible: Projet;
  depart: Projet;
  /** Propriétés CSS comparées sur chaque balise ; sans elles, seule la structure de la page compte. */
  proprietes?: string[];
};

export type Modele = { id: string; titre: string; description: string; projet: Projet };

/** Page complète autour d'un contenu de `<body>`, reliée ou non à style.css. */
function page(titre: string, corps: string, avecCss: boolean): string {
  const lien = avecCss ? '\n  <link rel="stylesheet" href="style.css">' : '';
  const indente = corps
    .split('\n')
    .map((ligne) => (ligne ? `  ${ligne}` : ligne))
    .join('\n');
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>${titre}</title>${lien}
</head>
<body>
${indente}
</body>
</html>
`;
}

const projet = (titre: string, corps: string, css?: string): Projet => ({
  nom: 'index.html',
  html: page(titre, corps, css !== undefined),
  feuilles: css === undefined ? {} : { 'style.css': css },
});

/** Page vierge (« Nouveau ») : la structure d'une page, reliée à une feuille de style vide. */
export const NOUVELLE_PAGE: Projet = {
  nom: 'sans titre.html',
  html: page('Ma page', '<h1>Ma page</h1>\n', true),
  feuilles: { 'style.css': '' },
};

export const PAGE_DE_DEPART: Projet = {
  nom: 'sans titre.html',
  html: page(
    'Bienvenue dans Pelage',
    `<header>
  <h1>Bienvenue dans Pelage</h1>
  <p>Le HTML donne la structure de la page, le CSS lui donne son pelage.</p>
</header>

<main>
  <h2>Pour commencer</h2>
  <ul>
    <li>le <strong>Guide</strong> présente chaque balise et chaque propriété avec un exemple ;</li>
    <li>les <strong>Défis</strong> entraînent à reproduire une page donnée ;</li>
    <li>les <strong>Modèles</strong> donnent la base d’une page à compléter.</li>
  </ul>

  <p class="astuce">Modifier ce texte, ou une couleur dans l’onglet <em>style.css</em>, pour voir la page changer.</p>
</main>`,
    true,
  ),
  feuilles: {
    'style.css': `body {
  font-family: system-ui, sans-serif;
  margin: 0;
  background-color: #fffcf8;
  color: #14110e;
}

header {
  padding: 24px 32px;
  background-color: #ea580c;
  color: white;
}

h1 {
  margin: 0 0 8px;
}

main {
  padding: 8px 32px;
}

.astuce {
  padding: 12px 16px;
  border-left: 4px solid #ea580c;
  background-color: #fff1e6;
}
`,
  },
};

export const AIDE_MEMOIRE: { partie: 'HTML' | 'CSS'; syntaxe: string; rendu: string }[] = [
  { partie: 'HTML', syntaxe: '<h1>Titre</h1>', rendu: 'titre principal (jusqu’à <h6>)' },
  { partie: 'HTML', syntaxe: '<p>Texte</p>', rendu: 'paragraphe' },
  { partie: 'HTML', syntaxe: '<strong>…</strong>', rendu: 'texte important (gras)' },
  { partie: 'HTML', syntaxe: '<em>…</em>', rendu: 'texte mis en relief (italique)' },
  { partie: 'HTML', syntaxe: '<br>', rendu: 'retour à la ligne' },
  { partie: 'HTML', syntaxe: '<ul><li>…</li></ul>', rendu: 'liste à puces' },
  { partie: 'HTML', syntaxe: '<ol><li>…</li></ol>', rendu: 'liste numérotée' },
  { partie: 'HTML', syntaxe: '<a href="adresse">…</a>', rendu: 'lien' },
  { partie: 'HTML', syntaxe: '<img src="chemin" alt="…">', rendu: 'image' },
  { partie: 'HTML', syntaxe: '<table><tr><td>…</td></tr></table>', rendu: 'tableau' },
  { partie: 'HTML', syntaxe: '<div>…</div>', rendu: 'bloc sans signification, à mettre en forme' },
  { partie: 'HTML', syntaxe: '<span>…</span>', rendu: 'morceau de texte, à mettre en forme' },
  { partie: 'HTML', syntaxe: 'class="nom"', rendu: 'classe, visée en CSS par .nom' },
  { partie: 'HTML', syntaxe: '<!-- … -->', rendu: 'commentaire' },
  { partie: 'CSS', syntaxe: 'h1 { color: red; }', rendu: 'règle : sélecteur, propriété, valeur' },
  { partie: 'CSS', syntaxe: '.nom { … }', rendu: 'balises de classe « nom »' },
  { partie: 'CSS', syntaxe: '#nom { … }', rendu: 'balise d’identifiant « nom »' },
  { partie: 'CSS', syntaxe: 'nav a { … }', rendu: 'liens placés dans <nav>' },
  { partie: 'CSS', syntaxe: 'a:hover { … }', rendu: 'lien survolé par la souris' },
  { partie: 'CSS', syntaxe: 'color', rendu: 'couleur du texte' },
  { partie: 'CSS', syntaxe: 'background-color', rendu: 'couleur du fond' },
  { partie: 'CSS', syntaxe: 'font-size: 18px;', rendu: 'taille du texte' },
  { partie: 'CSS', syntaxe: 'font-weight: bold;', rendu: 'gras' },
  { partie: 'CSS', syntaxe: 'text-align: center;', rendu: 'texte centré' },
  { partie: 'CSS', syntaxe: 'margin / padding', rendu: 'marge extérieure / intérieure' },
  { partie: 'CSS', syntaxe: 'border: 2px solid black;', rendu: 'bordure' },
  { partie: 'CSS', syntaxe: 'display: flex;', rendu: 'enfants côte à côte' },
];

export const LECONS: Lecon[] = [
  {
    id: 'structure',
    partie: 'HTML',
    titre: 'La structure d’une page',
    texte:
      'Une page commence par <!DOCTYPE html>. Tout le reste est dans <html lang="fr">, en deux parties : <head> donne des informations sur la page (encodage des caractères, titre de l’onglet, feuilles de style), <body> contient ce qui s’affiche.',
    html: page('Mon site', '<h1>Mon site</h1>\n<p>Le contenu de la page.</p>', true).trimEnd(),
    lectureSeule: true,
  },
  {
    id: 'balises',
    partie: 'HTML',
    titre: 'Balises et imbrication',
    texte:
      'Une balise ouvrante <p> et sa balise fermante </p>, avec une barre oblique, entourent un contenu : c’est un élément. Un élément peut en contenir d’autres. La dernière balise ouverte se ferme la première, comme des poupées russes. Quelques balises sont vides et n’ont pas de balise fermante : <br>, <img>, <hr>.',
    html: '<p>Un renard dort <strong>le jour</strong> et chasse <em>la nuit</em>.</p>',
  },
  {
    id: 'titres',
    partie: 'HTML',
    titre: 'Titres et paragraphes',
    texte:
      'Six niveaux de titres, de <h1> (titre principal, un seul par page) à <h6>. Le texte se range dans des paragraphes <p>. Dans le code, les retours à la ligne et les espaces en plus ne comptent pas : pour revenir à la ligne dans un paragraphe, utiliser <br>.',
    html: '<h1>Le renard roux</h1>\n<h2>Où vit-il ?</h2>\n<p>Dans les forêts,\n    les campagnes et même les villes.</p>\n<p>Premier vers,<br>second vers.</p>',
  },
  {
    id: 'relief',
    partie: 'HTML',
    titre: 'Mettre en relief',
    texte:
      '<strong> marque un texte important (affiché en gras), <em> un texte sur lequel insister (en italique). <mark> surligne, <code> montre du code. Ces balises disent le rôle du texte ; son apparence se règle ensuite en CSS.',
    html: '<p>La variable <code>age</code> est <strong>obligatoire</strong>, le nom est <em>facultatif</em>. <mark>À retenir.</mark></p>',
  },
  {
    id: 'listes',
    partie: 'HTML',
    titre: 'Listes',
    texte:
      '<ul> donne une liste à puces, <ol> une liste numérotée. Chaque élément est dans un <li>. Pour une sous-liste, placer un nouveau <ul> dans le <li>, avant sa balise fermante.',
    html: '<ul>\n  <li>Mammifères\n    <ul>\n      <li>Renard</li>\n      <li>Blaireau</li>\n    </ul>\n  </li>\n  <li>Oiseaux</li>\n</ul>\n<ol>\n  <li>Ouvrir l’éditeur</li>\n  <li>Écrire la page</li>\n</ol>',
  },
  {
    id: 'liens',
    partie: 'HTML',
    titre: 'Liens',
    texte:
      'La balise <a> et son attribut href, l’adresse de destination. Vers Internet : l’adresse complète, avec https://. Vers une autre page du site : son nom de fichier, depuis le dossier de la page. Vers une partie de la page : « # » suivi de l’identifiant (id) de la balise visée.',
    html: '<p>Voir <a href="https://fr.wikipedia.org/wiki/Renard_roux">le renard roux sur Wikipédia</a>,\n  la page <a href="contact.html">Contact</a>, ou <a href="#bas">le bas de la page</a>.</p>\n<p id="bas">Bas de la page.</p>',
  },
  {
    id: 'images',
    partie: 'HTML',
    titre: 'Images',
    texte:
      '<img> est une balise vide. src donne le chemin de l’image, compté depuis le dossier de la page : « images/renard.png » désigne le fichier renard.png du sous-dossier images. alt décrit l’image pour les personnes qui ne la voient pas, et s’affiche si elle manque. width fixe la largeur, en pixels.',
    html: '<img src="renards/renard-assis.png" alt="Un renard assis" width="180">',
  },
  {
    id: 'tableaux',
    partie: 'HTML',
    titre: 'Tableaux',
    texte:
      '<table> contient des lignes <tr> (table row). Chaque ligne contient des cases : <th> pour une case d’en-tête, <td> pour une case ordinaire. Sans CSS, le tableau n’a pas de bordures.',
    html: '<table>\n  <tr>\n    <th>Espèce</th>\n    <th>Poids</th>\n  </tr>\n  <tr>\n    <td>Renard roux</td>\n    <td>6 kg</td>\n  </tr>\n  <tr>\n    <td>Fennec</td>\n    <td>1,5 kg</td>\n  </tr>\n</table>',
    css: 'th, td {\n  border: 1px solid #999;\n  padding: 4px 10px;\n}',
  },
  {
    id: 'semantique',
    partie: 'HTML',
    titre: 'Les grandes parties de la page',
    texte:
      '<header> pour l’en-tête, <nav> pour le menu, <main> pour le contenu principal, découpé en <section>, et <footer> pour le pied de page. Elles ne changent rien à l’affichage, mais disent le rôle de chaque partie, ce qui sert aux moteurs de recherche et aux lecteurs d’écran.',
    html: '<header>\n  <h1>Le terrier</h1>\n  <nav><a href="#accueil">Accueil</a> · <a href="#contact">Contact</a></nav>\n</header>\n<main>\n  <section id="accueil">\n    <h2>Accueil</h2>\n    <p>Bienvenue.</p>\n  </section>\n</main>\n<footer>\n  <p>Page écrite avec Pelage.</p>\n</footer>',
  },
  {
    id: 'div-span',
    partie: 'HTML',
    titre: 'div, span, class et id',
    texte:
      '<div> regroupe des éléments en un bloc, <span> entoure un morceau de texte ; ni l’un ni l’autre ne change l’affichage. L’attribut class donne un nom à une ou plusieurs balises, pour les mettre en forme ensemble en CSS. L’attribut id nomme une seule balise de la page.',
    html: '<div class="carte">\n  <h3>Fennec</h3>\n  <p>Le plus petit des renards : <span class="chiffre">1,5 kg</span>.</p>\n</div>',
    css: '.carte {\n  border: 2px solid #ea580c;\n  padding: 0 12px;\n}\n\n.chiffre {\n  color: #ea580c;\n  font-weight: bold;\n}',
  },
  {
    id: 'commentaires',
    partie: 'HTML',
    titre: 'Commentaires',
    texte: 'Ce qui est écrit entre <!-- et --> ne s’affiche pas. En CSS, un commentaire s’écrit entre /* et */. Les commentaires servent à expliquer le code, ou à le désactiver un moment.',
    html: '<!-- Le menu sera ajouté ici -->\n<p>Ce paragraphe s’affiche.</p>',
    css: '/* Couleurs du site */\np {\n  color: #c2410c;\n}',
  },
  {
    id: 'regle',
    partie: 'CSS',
    titre: 'Une règle CSS',
    texte:
      'Le CSS s’écrit dans une feuille de style, un fichier .css relié à la page par <link rel="stylesheet" href="style.css"> dans <head>. Une règle commence par un sélecteur (les balises visées), puis, entre accolades, des déclarations « propriété: valeur; ». Chaque déclaration finit par un point-virgule.',
    html: '<h2>Une règle CSS</h2>\n<p>Le sélecteur « h2 » vise tous les titres de niveau 2.</p>',
    css: 'h2 {\n  color: #1d4ed8;\n  font-size: 28px;\n}',
  },
  {
    id: 'couleurs',
    partie: 'CSS',
    titre: 'Couleurs',
    texte:
      'color change la couleur du texte, background-color celle du fond. Une couleur s’écrit par son nom anglais (red, orange, white), par un code hexadécimal (#ea580c : rouge, vert, bleu, de 00 à ff) ou avec rgb(234, 88, 12), chaque nombre allant de 0 à 255.',
    html: '<p class="nuit">Un renard dans la nuit.</p>',
    css: '.nuit {\n  color: #fdba74;\n  background-color: rgb(20, 17, 14);\n  padding: 12px;\n}',
  },
  {
    id: 'texte',
    partie: 'CSS',
    titre: 'Le texte',
    texte:
      'font-family choisit la police (plusieurs, séparées par des virgules : la suivante sert si la précédente manque), font-size la taille, font-weight la graisse (bold pour gras), font-style l’italique, text-align l’alignement (left, center, right, justify), line-height l’interligne, text-decoration le soulignement.',
    html: '<p class="citation">« Il faut être renard pour connaître les pièges. »</p>',
    css: '.citation {\n  font-family: Georgia, serif;\n  font-size: 22px;\n  font-style: italic;\n  text-align: center;\n  line-height: 1.5;\n}',
  },
  {
    id: 'selecteurs',
    partie: 'CSS',
    titre: 'Sélecteurs',
    texte:
      'p vise toutes les balises <p>, .note celles qui ont class="note", #menu celle qui a id="menu". « h1, h2 » vise les deux, « nav a » les liens placés dans <nav>. « a:hover » s’applique pendant que la souris survole le lien.',
    html: '<nav>\n  <a href="#">Accueil</a>\n  <a href="#">Photos</a>\n</nav>\n<p class="note">Survoler les liens du menu.</p>',
    css: 'nav a {\n  color: #c2410c;\n  font-weight: bold;\n}\n\nnav a:hover {\n  color: white;\n  background-color: #c2410c;\n}\n\n.note {\n  font-style: italic;\n}',
  },
  {
    id: 'boites',
    partie: 'CSS',
    titre: 'Les boîtes : marges, bordure, taille',
    texte:
      'Chaque élément est une boîte. padding est la marge intérieure, entre le contenu et la bordure ; border la bordure (épaisseur, style, couleur) ; margin la marge extérieure, qui écarte la boîte des autres. width fixe la largeur, border-radius arrondit les coins. Avec une valeur, les quatre côtés sont pareils ; avec deux, haut et bas puis gauche et droite.',
    html: '<div class="boite">Une boîte</div>',
    css: '.boite {\n  width: 220px;\n  padding: 16px;\n  border: 3px solid #ea580c;\n  border-radius: 12px;\n  margin: 20px auto;\n}',
  },
  {
    id: 'unites',
    partie: 'CSS',
    titre: 'Les unités',
    texte:
      'px : des pixels, taille fixe. % : une part de la largeur du parent. em et rem : une part de la taille du texte (2em, le double). vw et vh : une part de la largeur ou de la hauteur de la fenêtre. Un nombre sans unité n’est accepté que pour 0, et pour quelques propriétés comme line-height.',
    html: '<div class="moitie">50 % de la largeur</div>\n<p class="grand">Texte à 2em</p>',
    css: '.moitie {\n  width: 50%;\n  background-color: #fde7d3;\n}\n\n.grand {\n  font-size: 2em;\n}',
  },
  {
    id: 'flex',
    partie: 'CSS',
    titre: 'Côte à côte avec flex',
    texte:
      'display: flex range les enfants d’un élément côte à côte. gap fixe l’espace entre eux, justify-content leur place sur la ligne (center, space-between…), align-items leur alignement vertical. flex-wrap: wrap les laisse passer à la ligne quand la place manque.',
    html: '<div class="rangee">\n  <div class="case">Renard</div>\n  <div class="case">Fennec</div>\n  <div class="case">Isatis</div>\n</div>',
    css: '.rangee {\n  display: flex;\n  gap: 12px;\n  justify-content: center;\n}\n\n.case {\n  padding: 12px 18px;\n  background-color: #fde7d3;\n  border-radius: 8px;\n}',
  },
  {
    id: 'cascade',
    partie: 'CSS',
    titre: 'Quelle règle s’applique ?',
    texte:
      'Quand deux règles donnent une valeur à la même propriété, la plus précise gagne : un identifiant (#) l’emporte sur une classe (.), qui l’emporte sur un nom de balise. À précision égale, la dernière écrite gagne. Certaines propriétés, comme color ou font-family, passent aux éléments contenus : elles sont héritées.',
    html: '<p class="note" id="unique">Quelle couleur ?</p>',
    css: '#unique {\n  color: green;\n}\n\n.note {\n  color: blue;\n}\n\np {\n  color: red;\n}',
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Défis : reproduire une page donnée. La vérification compare la structure des deux pages, puis les propriétés
// listées, valeur calculée par le navigateur (check.ts).

const vide = (consigne: string) => `<!-- ${consigne} -->\n`;

export const DEFIS: Defi[] = [
  {
    id: 'titre',
    titre: 'Titre et paragraphe',
    consigne: 'Écrire un titre principal « Le renard roux », suivi d’un paragraphe : « Il vit en Europe, en Asie et en Amérique du Nord. »',
    indice: 'Le titre principal est la balise <h1>, un paragraphe la balise <p>. Ne pas oublier les balises fermantes.',
    cible: projet('Le renard roux', '<h1>Le renard roux</h1>\n<p>Il vit en Europe, en Asie et en Amérique du Nord.</p>'),
    depart: projet('Le renard roux', vide('Écrire ici le titre et le paragraphe')),
  },
  {
    id: 'relief',
    titre: 'Mettre en relief',
    consigne: 'Dans la phrase, mettre « omnivore » en gras (texte important) et « fruits » en italique (texte sur lequel insister).',
    indice: 'Entourer le mot : <strong>omnivore</strong>, et <em>…</em> pour l’italique.',
    cible: projet('Le renard', '<p>Le renard est <strong>omnivore</strong> : il mange aussi des <em>fruits</em>.</p>'),
    depart: projet('Le renard', '<p>Le renard est omnivore : il mange aussi des fruits.</p>'),
  },
  {
    id: 'liste',
    titre: 'Liste à puces',
    consigne: 'Sous le titre, faire une liste à puces de trois éléments : souris, lapins, mûres.',
    indice: 'Une liste à puces est un <ul> qui contient un <li> par élément.',
    cible: projet('Menu', '<h2>Le menu du renard</h2>\n<ul>\n  <li>souris</li>\n  <li>lapins</li>\n  <li>mûres</li>\n</ul>'),
    depart: projet('Menu', '<h2>Le menu du renard</h2>\n' + vide('La liste ici')),
  },
  {
    id: 'etapes',
    titre: 'Liste numérotée',
    consigne: 'Transformer les trois lignes en liste numérotée.',
    indice: 'Une liste numérotée est un <ol>. Chaque étape va dans un <li>, et les <p> disparaissent.',
    cible: projet('Chasse', '<h2>La chasse au mulot</h2>\n<ol>\n  <li>Écouter</li>\n  <li>Bondir</li>\n  <li>Plonger dans la neige</li>\n</ol>'),
    depart: projet('Chasse', '<h2>La chasse au mulot</h2>\n<p>Écouter</p>\n<p>Bondir</p>\n<p>Plonger dans la neige</p>'),
  },
  {
    id: 'lien',
    titre: 'Un lien',
    consigne: 'Faire du texte « le renard roux sur Wikipédia » un lien vers https://fr.wikipedia.org/wiki/Renard_roux',
    indice: '<a href="adresse">texte du lien</a>, à l’intérieur du paragraphe.',
    cible: projet('Lien', '<p>Lire aussi <a href="https://fr.wikipedia.org/wiki/Renard_roux">le renard roux sur Wikipédia</a>.</p>'),
    depart: projet('Lien', '<p>Lire aussi le renard roux sur Wikipédia.</p>'),
  },
  {
    id: 'image',
    titre: 'Une image',
    consigne: 'Sous le titre, afficher l’image renards/renard-assis.png, large de 200 pixels, décrite par « Un renard assis ».',
    indice: '<img src="…" alt="…" width="200">. La balise <img> n’a pas de balise fermante.',
    cible: projet('Image', '<h2>Portrait</h2>\n<img src="renards/renard-assis.png" alt="Un renard assis" width="200">'),
    depart: projet('Image', '<h2>Portrait</h2>\n' + vide('L’image ici')),
    proprietes: ['width'],
  },
  {
    id: 'tableau',
    titre: 'Un tableau',
    consigne: 'Faire un tableau de deux colonnes : une ligne d’en-tête (Espèce, Poids), puis Renard roux 6 kg, Fennec 1,5 kg, Renard polaire 4 kg.',
    indice: 'Un <tr> par ligne. Dans la première ligne, des <th> ; dans les suivantes, des <td>.',
    cible: projet(
      'Tableau',
      '<table>\n  <tr>\n    <th>Espèce</th>\n    <th>Poids</th>\n  </tr>\n  <tr>\n    <td>Renard roux</td>\n    <td>6 kg</td>\n  </tr>\n  <tr>\n    <td>Fennec</td>\n    <td>1,5 kg</td>\n  </tr>\n  <tr>\n    <td>Renard polaire</td>\n    <td>4 kg</td>\n  </tr>\n</table>',
    ),
    depart: projet('Tableau', vide('Le tableau ici')),
  },
  {
    id: 'couleurs',
    titre: 'Couleurs',
    consigne: 'Dans style.css : le titre en orange #ea580c, et le fond de toute la page (body) en #fff7ed.',
    indice: 'Deux règles : h1 { color: … } et body { background-color: … }. Ne pas oublier le « ; » après chaque valeur.',
    cible: projet('Couleurs', '<h1>Le renard roux</h1>\n<p>Son pelage va du roux au brun.</p>', 'h1 {\n  color: #ea580c;\n}\n\nbody {\n  background-color: #fff7ed;\n}\n'),
    depart: projet('Couleurs', '<h1>Le renard roux</h1>\n<p>Son pelage va du roux au brun.</p>', '/* Écrire les règles ici */\n'),
    proprietes: ['color', 'background-color'],
  },
  {
    id: 'texte',
    titre: 'Mise en forme du texte',
    consigne: 'Dans style.css : centrer le titre, et mettre les paragraphes en italique, à la taille 20px.',
    indice: 'text-align: center; pour le titre ; font-style: italic; et font-size: 20px; pour p.',
    cible: projet(
      'Texte',
      '<h1>Le fennec</h1>\n<p>Ses grandes oreilles le gardent au frais.</p>\n<p>Il vit dans le désert.</p>',
      'h1 {\n  text-align: center;\n}\n\np {\n  font-style: italic;\n  font-size: 20px;\n}\n',
    ),
    depart: projet('Texte', '<h1>Le fennec</h1>\n<p>Ses grandes oreilles le gardent au frais.</p>\n<p>Il vit dans le désert.</p>', '\n'),
    proprietes: ['text-align', 'font-style', 'font-size'],
  },
  {
    id: 'classe',
    titre: 'Une classe',
    consigne: 'Donner la classe « alerte » au deuxième paragraphe seulement, puis, dans style.css, mettre cette classe en rouge (red) et en gras.',
    indice: 'Dans le HTML : <p class="alerte">. Dans le CSS : .alerte { color: red; font-weight: bold; }, avec un point devant le nom.',
    cible: projet(
      'Classe',
      '<p>Le renard s’approche des maisons la nuit.</p>\n<p class="alerte">Ne pas le nourrir.</p>\n<p>Il repart avant l’aube.</p>',
      '.alerte {\n  color: red;\n  font-weight: bold;\n}\n',
    ),
    depart: projet('Classe', '<p>Le renard s’approche des maisons la nuit.</p>\n<p>Ne pas le nourrir.</p>\n<p>Il repart avant l’aube.</p>', '\n'),
    proprietes: ['color', 'font-weight'],
  },
  {
    id: 'boite',
    titre: 'Une carte',
    consigne:
      'Mettre en forme la carte (class="carte") : largeur 300px, marge intérieure 16px, bordure de 2px pleine (solid) #ea580c, coins arrondis de 12px, fond #fff7ed.',
    indice: '.carte { width: …; padding: …; border: 2px solid #ea580c; border-radius: …; background-color: …; }',
    cible: projet(
      'Carte',
      '<div class="carte">\n  <h2>Fennec</h2>\n  <p>Le plus petit des renards.</p>\n</div>',
      '.carte {\n  width: 300px;\n  padding: 16px;\n  border: 2px solid #ea580c;\n  border-radius: 12px;\n  background-color: #fff7ed;\n}\n',
    ),
    depart: projet('Carte', '<div class="carte">\n  <h2>Fennec</h2>\n  <p>Le plus petit des renards.</p>\n</div>', '.carte {\n\n}\n'),
    proprietes: ['width', 'padding', 'border', 'border-radius', 'background-color'],
  },
  {
    id: 'menu',
    titre: 'Un menu côte à côte',
    consigne: 'Ranger les liens du menu côte à côte (flex), espacés de 24px et centrés sur la ligne.',
    indice: 'Sur nav : display: flex; gap: 24px; justify-content: center;',
    cible: projet(
      'Menu',
      '<nav>\n  <a href="#accueil">Accueil</a>\n  <a href="#photos">Photos</a>\n  <a href="#contact">Contact</a>\n</nav>',
      'nav {\n  display: flex;\n  gap: 24px;\n  justify-content: center;\n}\n',
    ),
    depart: projet('Menu', '<nav>\n  <a href="#accueil">Accueil</a>\n  <a href="#photos">Photos</a>\n  <a href="#contact">Contact</a>\n</nav>', 'nav {\n\n}\n'),
    proprietes: ['display', 'gap', 'justify-content'],
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Modèles : une page de départ, prête à compléter.

export const MODELES: Modele[] = [
  {
    id: 'presentation',
    titre: 'Page de présentation',
    description: 'En-tête, menu, trois parties et pied de page : se présenter, ou présenter un animal, un club, un jeu.',
    projet: {
      nom: 'presentation.html',
      html: page(
        'Présentation',
        `<header>
  <h1>Titre de la page</h1>
  <p class="accroche">Une phrase pour donner envie de lire la suite.</p>
  <nav>
    <a href="#qui">Qui ?</a>
    <a href="#gouts">Goûts</a>
    <a href="#projets">Projets</a>
  </nav>
</header>

<main>
  <section id="qui">
    <h2>Qui ?</h2>
    <p>Quelques lignes de présentation.</p>
  </section>

  <section id="gouts">
    <h2>Goûts</h2>
    <ul>
      <li>premier centre d’intérêt</li>
      <li>deuxième centre d’intérêt</li>
    </ul>
  </section>

  <section id="projets">
    <h2>Projets</h2>
    <p>Ce qui est prévu pour la suite.</p>
  </section>
</main>

<footer>
  <p>Page écrite en HTML et CSS.</p>
</footer>`,
        true,
      ),
      feuilles: {
        'style.css': `body {
  margin: 0;
  font-family: system-ui, sans-serif;
  line-height: 1.6;
  color: #1f1b16;
  background-color: #faf7f2;
}

header {
  padding: 32px;
  text-align: center;
  color: white;
  background-color: #c2410c;
}

header h1 {
  margin: 0;
}

nav {
  display: flex;
  gap: 16px;
  justify-content: center;
}

nav a {
  color: white;
  font-weight: bold;
}

main {
  max-width: 720px;
  margin: 0 auto;
  padding: 0 16px;
}

footer {
  padding: 16px;
  text-align: center;
  font-size: 14px;
  color: #6b6259;
}
`,
      },
    },
  },
  {
    id: 'expose',
    titre: 'Exposé',
    description: 'Un sujet en plusieurs parties, avec sommaire, encadré, tableau de chiffres et sources.',
    projet: {
      nom: 'expose.html',
      html: page(
        'Exposé',
        `<main>
  <h1>Sujet de l’exposé</h1>
  <p class="auteurs">Par prénom nom, classe, date</p>

  <nav class="sommaire">
    <h2>Sommaire</h2>
    <ol>
      <li><a href="#partie1">Première partie</a></li>
      <li><a href="#partie2">Deuxième partie</a></li>
      <li><a href="#sources">Sources</a></li>
    </ol>
  </nav>

  <section id="partie1">
    <h2>Première partie</h2>
    <p>Le texte de la première partie.</p>
    <p class="encadre"><strong>À retenir :</strong> l’idée principale en une phrase.</p>
  </section>

  <section id="partie2">
    <h2>Deuxième partie</h2>
    <table>
      <tr>
        <th>Année</th>
        <th>Chiffre</th>
      </tr>
      <tr>
        <td>2020</td>
        <td>…</td>
      </tr>
      <tr>
        <td>2025</td>
        <td>…</td>
      </tr>
    </table>
  </section>

  <section id="sources">
    <h2>Sources</h2>
    <ul>
      <li><a href="https://fr.wikipedia.org">Titre de la source</a>, consultée le …</li>
    </ul>
  </section>
</main>`,
        true,
      ),
      feuilles: {
        'style.css': `body {
  font-family: Georgia, serif;
  line-height: 1.7;
  color: #222222;
  background-color: white;
}

main {
  max-width: 760px;
  margin: 0 auto;
  padding: 16px;
}

h1,
h2 {
  font-family: system-ui, sans-serif;
  color: #1d4ed8;
}

.auteurs {
  font-style: italic;
  color: #666666;
}

.sommaire {
  padding: 4px 20px;
  background-color: #eef2ff;
  border-radius: 8px;
}

.encadre {
  padding: 12px 16px;
  border-left: 4px solid #1d4ed8;
  background-color: #f5f7ff;
}

table {
  border-collapse: collapse;
}

th,
td {
  padding: 6px 14px;
  border: 1px solid #bbbbbb;
}

th {
  background-color: #eef2ff;
}
`,
      },
    },
  },
  {
    id: 'cartes',
    titre: 'Galerie de cartes',
    description: 'Des cartes côte à côte (flex), qui passent à la ligne quand la fenêtre rétrécit, avec un effet au survol.',
    projet: {
      nom: 'galerie.html',
      html: page(
        'Galerie',
        `<h1>Les renards du monde</h1>

<div class="galerie">
  <article class="carte">
    <h2>Renard roux</h2>
    <p>Le plus répandu : forêts, campagnes et villes.</p>
  </article>

  <article class="carte">
    <h2>Fennec</h2>
    <p>Le plus petit, aux très grandes oreilles.</p>
  </article>

  <article class="carte">
    <h2>Renard polaire</h2>
    <p>Son pelage devient blanc en hiver.</p>
  </article>
</div>`,
        true,
      ),
      feuilles: {
        'style.css': `body {
  margin: 0;
  padding: 24px;
  font-family: system-ui, sans-serif;
  background-color: #f4f1ec;
}

h1 {
  text-align: center;
}

.galerie {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: center;
}

.carte {
  width: 220px;
  padding: 16px;
  background-color: white;
  border-radius: 12px;
  border: 2px solid transparent;
}

.carte:hover {
  border-color: #ea580c;
}

.carte h2 {
  margin-top: 0;
  color: #c2410c;
}
`,
      },
    },
  },
];
