// Barre de mise en forme : chaque bouton écrit la syntaxe Markdown dans le texte (rien n'est caché),
// et son info-bulle la rappelle.
import type { ReactNode } from 'react';
import type { EditorHandle } from './editor';
import {
  IconeBarre,
  IconeBlocCode,
  IconeCases,
  IconeCitation,
  IconeCode,
  IconeFormule,
  IconeGras,
  IconeImage,
  IconeItalique,
  IconeLien,
  IconeNumeros,
  IconePuces,
  IconeSchema,
  IconeSeparateur,
  IconeTableau,
} from './icons';

export type Action = { id: string; label: string; syntaxe: string; icone: ReactNode; lancer: (editeur: EditorHandle) => void };

const sansTitre = (ligne: string) => ligne.replace(/^\s*#{1,6}\s*/, '');
const sansListe = (ligne: string) => ligne.replace(/^(\s*)([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, '$1');

const titre = (niveau: number): Action => ({
  id: `titre${niveau}`,
  label: `Titre de niveau ${niveau}`,
  syntaxe: `${'#'.repeat(niveau)} Titre`,
  icone: <span className="icone-texte">T{niveau}</span>,
  lancer: (editeur) => editeur.prefixLines((_, ligne) => `${'#'.repeat(niveau)} ${sansTitre(ligne)}`),
});

export const ACTIONS: Action[][] = [
  [titre(1), titre(2), titre(3)],
  [
    { id: 'gras', label: 'Gras', syntaxe: '**texte**', icone: <IconeGras />, lancer: (e) => e.wrap('**', '**', 'texte en gras') },
    { id: 'italique', label: 'Italique', syntaxe: '*texte*', icone: <IconeItalique />, lancer: (e) => e.wrap('*', '*', 'texte en italique') },
    { id: 'barre', label: 'Barré', syntaxe: '~~texte~~', icone: <IconeBarre />, lancer: (e) => e.wrap('~~', '~~', 'texte barré') },
  ],
  [
    { id: 'puces', label: 'Liste à puces', syntaxe: '- élément', icone: <IconePuces />, lancer: (e) => e.prefixLines((_, l) => `- ${sansListe(l)}`) },
    { id: 'numeros', label: 'Liste numérotée', syntaxe: '1. élément', icone: <IconeNumeros />, lancer: (e) => e.prefixLines((i, l) => `${i + 1}. ${sansListe(l)}`) },
    { id: 'cases', label: 'Cases à cocher', syntaxe: '- [ ] tâche', icone: <IconeCases />, lancer: (e) => e.prefixLines((_, l) => `- [ ] ${sansListe(l)}`) },
    { id: 'citation', label: 'Citation', syntaxe: '> texte', icone: <IconeCitation />, lancer: (e) => e.prefixLines((_, l) => `> ${l.replace(/^>\s?/, '')}`) },
  ],
  [
    { id: 'lien', label: 'Lien', syntaxe: '[texte](https://adresse)', icone: <IconeLien />, lancer: (e) => e.wrap('[', '](https://adresse)', 'texte du lien') },
    {
      id: 'image',
      label: 'Image',
      syntaxe: '![description](chemin/image.png)',
      icone: <IconeImage />,
      lancer: (e) => e.insert('![description de l’image](images/image.png)\n', 'images/image.png'),
    },
    { id: 'code', label: 'Code dans le texte', syntaxe: '`code`', icone: <IconeCode />, lancer: (e) => e.wrap('`', '`', 'code') },
    {
      id: 'bloc',
      label: 'Bloc de code',
      syntaxe: '```python … ```',
      icone: <IconeBlocCode />,
      lancer: (e) => e.insert('```python\n# programme\n```\n', '# programme'),
    },
    {
      id: 'tableau',
      label: 'Tableau',
      syntaxe: '| a | b |',
      icone: <IconeTableau />,
      lancer: (e) => e.insert('| Colonne 1 | Colonne 2 |\n| --- | --- |\n| case | case |\n', 'Colonne 1'),
    },
    { id: 'separateur', label: 'Séparateur', syntaxe: '---', icone: <IconeSeparateur />, lancer: (e) => e.insert('---\n') },
  ],
  [
    { id: 'formule', label: 'Formule', syntaxe: '$x^2$', icone: <IconeFormule />, lancer: (e) => e.wrap('$', '$', 'x^2') },
    {
      id: 'schema',
      label: 'Schéma',
      syntaxe: '```mermaid … ```',
      icone: <IconeSchema />,
      lancer: (e) => e.insert('```mermaid\ngraph LR\n  A --- B\n  B --> C\n```\n', 'A --- B\n  B --> C'),
    },
  ],
];

/** Raccourcis clavier de la barre : Ctrl+B, Ctrl+I, Ctrl+K. */
export const RACCOURCIS = {
  gras: ACTIONS[1][0],
  italique: ACTIONS[1][1],
  lien: ACTIONS[3][0],
};
