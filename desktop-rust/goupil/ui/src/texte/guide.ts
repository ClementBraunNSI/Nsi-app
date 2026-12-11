// Guide de Parchemin : les notions d'un traitement de texte, et les raccourcis du clavier.

import type { Notion } from '../tableur/guide';

export const NOTIONS_TEXTE: Notion[] = [
  {
    titre: 'Des styles plutôt que de la mise en forme à la main',
    texte:
      'Un titre se marque avec un style (Titre 1, Titre 2, Titre 3), pas en grossissant le texte et en le mettant en gras. Le style dit ce qu’est le texte : le sommaire, le plan, l’export vers Word et la lecture par un logiciel pour les personnes aveugles s’en servent.',
  },
  {
    titre: 'Hiérarchie des titres',
    texte: 'Titre 1 pour le titre du document, Titre 2 pour chaque partie, Titre 3 pour les sous-parties. On ne saute pas de niveau : pas de Titre 3 directement sous un Titre 1.',
  },
  {
    titre: 'Listes',
    texte: 'Liste à puces pour des éléments sans ordre, liste numérotée pour des étapes. Tab (ou le bouton « Augmenter le retrait ») crée une sous-liste ; Maj+Tab remonte d’un niveau. Taper « - » ou « 1. » puis une espace en début de ligne crée la liste.',
  },
  {
    titre: 'Paragraphe et saut de ligne',
    texte: 'Entrée commence un nouveau paragraphe. Maj+Entrée passe à la ligne sans changer de paragraphe (utile dans une adresse). Ctrl+Entrée insère un saut de page.',
  },
  {
    titre: 'Tableaux',
    texte: 'La première ligne porte les titres des colonnes. Tab passe à la case suivante (et crée une ligne à la fin du tableau). Les boutons qui apparaissent dans le tableau ajoutent ou suppriment lignes et colonnes, et fusionnent des cases.',
  },
  {
    titre: 'Images',
    texte: 'Une image insérée est rangée dans le document : il reste un seul fichier à rendre. Les poignées de l’image changent sa taille sans la déformer.',
  },
  {
    titre: 'Liens',
    texte: 'Sélectionner le texte, puis « Lien ». Ctrl+clic sur un lien l’ouvre dans le navigateur. Un lien doit dire où il mène : « l’article de Wikipédia » plutôt que « cliquer ici ».',
  },
  {
    titre: 'Citer ses sources',
    texte: 'Une phrase reprise d’un auteur se met en style « Citation » et se signale avec son auteur. À la fin d’un exposé, une partie « Sources » liste les documents utilisés.',
  },
  {
    titre: 'Échanger avec d’autres logiciels',
    texte: 'Exporter en Word (.docx) garde titres, listes, tableaux, images et liens. Le Markdown (.md) garde la structure sans les couleurs. « Imprimer ou PDF » donne un fichier PDF à rendre.',
  },
];

export const RACCOURCIS_TEXTE: Array<[string, string]> = [
  ['Ctrl+B / I / U', 'Gras, italique, souligné'],
  ['Ctrl+Alt+1, 2, 3', 'Titre 1, 2, 3'],
  ['Ctrl+Alt+0', 'Paragraphe normal'],
  ['Ctrl+Maj+8 / 7', 'Liste à puces / numérotée'],
  ['Ctrl+Maj+L / E / R / J', 'Aligner à gauche, centrer, à droite, justifier'],
  ['Ctrl+K', 'Lien'],
  ['Ctrl+Entrée', 'Saut de page'],
  ['Ctrl+Z / Y', 'Annuler / rétablir'],
];
