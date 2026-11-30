// Barre d'outils : chaque bouton écrit le code dans l'éditeur (rien n'est caché), et son info-bulle le rappelle.
// Une barre pour la page (balises HTML), une autre pour les feuilles de style (propriétés CSS).
import type { ReactNode } from 'react';
import type { EditorHandle } from './editor';
import { IconeCommentaire, IconeImage, IconeLien, IconeNumeros, IconePuces, IconeTableau } from './icons';

export type Action = { id: string; label: string; syntaxe: string; icone: ReactNode; lancer: (editeur: EditorHandle) => void };

const texte = (contenu: string) => <span className="icone-texte">{contenu}</span>;

/** Entoure la sélection d'une balise. */
const balise = (nom: string, label: string, exemple: string, attributs = ''): Action => ({
  id: nom,
  label,
  syntaxe: `<${nom}${attributs}>…</${nom}>`,
  icone: texte(nom),
  lancer: (e) => e.wrap(`<${nom}${attributs}>`, `</${nom}>`, exemple),
});

export const ACTIONS_HTML: Action[][] = [
  [balise('h1', 'Titre principal', 'Titre'), balise('h2', 'Titre de partie', 'Partie'), balise('h3', 'Titre de sous-partie', 'Sous-partie')],
  [
    balise('p', 'Paragraphe', 'Texte du paragraphe'),
    balise('strong', 'Texte important (gras)', 'texte important'),
    balise('em', 'Texte mis en relief (italique)', 'texte en relief'),
    { id: 'br', label: 'Retour à la ligne', syntaxe: '<br>', icone: texte('br'), lancer: (e) => e.insertInline('<br>') },
  ],
  [
    {
      id: 'ul',
      label: 'Liste à puces',
      syntaxe: '<ul> <li>…</li> </ul>',
      icone: <IconePuces />,
      lancer: (e) => e.insert('<ul>\n  <li>premier élément</li>\n  <li>deuxième élément</li>\n</ul>', 'premier élément'),
    },
    {
      id: 'ol',
      label: 'Liste numérotée',
      syntaxe: '<ol> <li>…</li> </ol>',
      icone: <IconeNumeros />,
      lancer: (e) => e.insert('<ol>\n  <li>première étape</li>\n  <li>deuxième étape</li>\n</ol>', 'première étape'),
    },
    {
      id: 'table',
      label: 'Tableau',
      syntaxe: '<table> <tr> <td>…</td> </tr> </table>',
      icone: <IconeTableau />,
      lancer: (e) =>
        e.insert('<table>\n  <tr>\n    <th>Colonne 1</th>\n    <th>Colonne 2</th>\n  </tr>\n  <tr>\n    <td>case</td>\n    <td>case</td>\n  </tr>\n</table>', 'Colonne 1'),
    },
  ],
  [
    {
      id: 'a',
      label: 'Lien',
      syntaxe: '<a href="adresse">…</a>',
      icone: <IconeLien />,
      lancer: (e) => e.wrap('<a href="https://">', '</a>', 'texte du lien'),
    },
    {
      id: 'img',
      label: 'Image',
      syntaxe: '<img src="chemin" alt="description">',
      icone: <IconeImage />,
      lancer: (e) => e.insertInline('<img src="images/image.png" alt="description de l’image">', 'images/image.png'),
    },
  ],
  [
    {
      id: 'div',
      label: 'Bloc avec une classe',
      syntaxe: '<div class="nom">…</div>',
      icone: texte('div'),
      lancer: (e) => e.insert('<div class="nom">\n  \n</div>', 'nom'),
    },
    balise('span', 'Morceau de texte avec une classe', 'texte', ' class="nom"'),
    {
      id: 'commentaire',
      label: 'Commentaire',
      syntaxe: '<!-- … -->',
      icone: <IconeCommentaire />,
      lancer: (e) => e.wrap('<!-- ', ' -->', 'commentaire'),
    },
  ],
];

/** Déclaration CSS sur sa propre ligne ; la valeur est sélectionnée, prête à changer. */
const propriete = (id: string, label: string, declaration: string, icone: ReactNode): Action => ({
  id,
  label,
  syntaxe: declaration,
  icone,
  lancer: (e) => e.insert(declaration, declaration.slice(declaration.indexOf(':') + 2, declaration.indexOf(';'))),
});

export const ACTIONS_CSS: Action[][] = [
  [
    {
      id: 'regle',
      label: 'Nouvelle règle',
      syntaxe: 'sélecteur { propriété: valeur; }',
      icone: texte('{ }'),
      lancer: (e) => e.insert('sélecteur {\n  \n}\n', 'sélecteur'),
    },
  ],
  [
    propriete('color', 'Couleur du texte', 'color: #ea580c;', <span className="icone-couleur" />),
    propriete('background-color', 'Couleur du fond', 'background-color: #fff7ed;', <span className="icone-couleur fond" />),
  ],
  [
    propriete('font-size', 'Taille du texte', 'font-size: 18px;', texte('Aa')),
    propriete('font-weight', 'Gras', 'font-weight: bold;', texte('G')),
    propriete('font-style', 'Italique', 'font-style: italic;', <span className="icone-texte italique">I</span>),
    propriete('text-align', 'Alignement du texte', 'text-align: center;', texte('≡')),
    propriete('font-family', 'Police', 'font-family: Arial, sans-serif;', texte('Ff')),
  ],
  [
    propriete('margin', 'Marge extérieure', 'margin: 16px;', texte('m')),
    propriete('padding', 'Marge intérieure', 'padding: 16px;', texte('p')),
    propriete('border', 'Bordure', 'border: 2px solid #ea580c;', <span className="icone-bordure" />),
    propriete('border-radius', 'Coins arrondis', 'border-radius: 8px;', <span className="icone-bordure arrondie" />),
    propriete('width', 'Largeur', 'width: 300px;', texte('↔')),
  ],
  [
    {
      id: 'flex',
      label: 'Enfants côte à côte',
      syntaxe: 'display: flex; gap: 16px;',
      icone: texte('flex'),
      lancer: (e) => e.insert('display: flex;\ngap: 16px;', '16px'),
    },
    {
      id: 'commentaire',
      label: 'Commentaire',
      syntaxe: '/* … */',
      icone: <IconeCommentaire />,
      lancer: (e) => e.wrap('/* ', ' */', 'commentaire'),
    },
  ],
];

/** Raccourcis clavier dans la page : Ctrl+B et Ctrl+I. */
export const RACCOURCIS = {
  gras: ACTIONS_HTML[1][1],
  italique: ACTIONS_HTML[1][2],
};
