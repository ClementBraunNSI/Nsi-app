// Défis de Lanterne : les règles d'une bonne présentation (un titre par diapositive, une idée à la fois, peu de mots,
// un texte lisible sur son fond, des notes pour l'oral), vérifiées sur la présentation.

import { paragraphe } from '../commun/riche';
import { contraste, couleurTexte, doc, fondDiapo, motsDiapo, nouvelleDiapo, texte, texteElement, themeDe, titreDiapo, type Presentation } from './modele';

export type DefiPresentation = {
  id: string;
  titre: string;
  notion: string;
  consigne: string;
  indice: string;
  depart: () => Presentation;
  verifier: (p: Presentation) => string | null;
};

const normal = (t: string) => t.trim().replace(/\s+/g, ' ').toLowerCase();
const pres = (...diapos: Presentation['diapos']): Presentation => ({ theme: 'renard', diapos });
const corps = (d: Presentation['diapos'][number]) => d.elements.filter((e) => e.type === 'texte' && e.role !== 'titre');
const points = (d: Presentation['diapos'][number]) =>
  corps(d).flatMap((e) =>
    e.type === 'texte'
      ? (e.contenu.content ?? []).flatMap((b) => (b.type === 'bulletList' || b.type === 'orderedList' ? (b.content ?? []).map((i) => JSON.stringify(i)) : []))
      : [],
  );
const LONG =
  'Le renard roux vit aujourd’hui dans presque toutes les grandes villes d’Europe. Il trouve de la nourriture dans les poubelles et les jardins, et des abris sous les cabanes ou dans les parcs. Les chercheurs ont observé que les renards des villes sont moins craintifs que ceux des campagnes. Ils sortent surtout la nuit, quand les rues sont calmes, et évitent les humains. Certaines villes comptent plusieurs renards par kilomètre carré.';

export const DEFIS_PRESENTATION: DefiPresentation[] = [
  {
    id: 'titre',
    titre: 'La diapositive de titre',
    notion: 'Diapositive de titre',
    consigne: 'Sur la première diapositive, écrire le titre « Les renards de nos villes », et en dessous son prénom et sa classe.',
    indice: 'Double clic dans la zone du titre pour écrire, puis dans la zone du dessous.',
    depart: () => pres(nouvelleDiapo('titre')),
    verifier: (p) => {
      const d = p.diapos[0];
      if (!d) return 'La présentation n’a plus de diapositive.';
      if (normal(titreDiapo(d)) !== 'les renards de nos villes') return `Le titre de la première diapositive est « ${titreDiapo(d) || 'vide'} » au lieu de « Les renards de nos villes ».`;
      const sous = d.elements.find((e) => e.type === 'texte' && e.role === 'sous-titre');
      return sous && texteElement(sous) ? null : 'La zone sous le titre est vide : y écrire son prénom et sa classe.';
    },
  },
  {
    id: 'plan',
    titre: 'Annoncer le plan',
    notion: 'Nouvelle diapositive',
    consigne: 'Ajouter, juste après la diapositive de titre, une diapositive « Plan » (disposition « Titre et contenu ») avec au moins trois points.',
    indice: 'Bouton « Diapositive » → « Titre et contenu ». Dans la liste, Entrée passe au point suivant.',
    depart: () => pres(nouvelleDiapo('titre', { titre: 'Les renards de nos villes', sousTitre: 'Lina, 2nde 3' })),
    verifier: (p) => {
      const d = p.diapos[1];
      if (!d) return 'Il n’y a qu’une diapositive : en ajouter une après le titre.';
      if (normal(titreDiapo(d)) !== 'plan') return `La deuxième diapositive a pour titre « ${titreDiapo(d) || 'vide'} » au lieu de « Plan ».`;
      const n = points(d).filter((x) => /"text"/.test(x)).length;
      return n >= 3 ? null : `Le plan compte ${n} point${n > 1 ? 's' : ''} : il en faut au moins trois, dans une liste à puces.`;
    },
  },
  {
    id: 'une-idee',
    titre: 'Une idée par diapositive',
    notion: 'Peu de mots',
    consigne: 'La deuxième diapositive est trop chargée : le public lit au lieu d’écouter. Répartir son contenu en mots-clés sur deux diapositives, aucune ne dépassant 40 mots, chacune avec son titre.',
    indice: 'Dupliquer la diapositive (clic droit sur la miniature), puis garder une idée par diapositive, en quelques mots. Le détail se dit à l’oral (ou va dans les notes).',
    depart: () => pres(nouvelleDiapo('titre', { titre: 'Les renards de nos villes', sousTitre: 'Lina, 2nde 3' }), { ...nouvelleDiapo('titre-contenu', { titre: 'Le renard en ville' }), elements: [texte('titre', 80, 50, 1120, 110, doc(paragraphe('Le renard en ville')), 52, { vertical: 'milieu' }), texte('corps', 80, 190, 1120, 470, doc(paragraphe(LONG)), 26)] }),
    verifier: (p) => {
      if (p.diapos.length < 3) return 'Il faut au moins deux diapositives après le titre.';
      for (const [i, d] of p.diapos.entries()) {
        if (!titreDiapo(d)) return `La diapositive ${i + 1} n’a pas de titre.`;
        if (motsDiapo(d) > 40) return `La diapositive ${i + 1} compte ${motsDiapo(d)} mots : 40 au plus.`;
      }
      return null;
    },
  },
  {
    id: 'image',
    titre: 'Montrer plutôt que dire',
    notion: 'Image',
    consigne: 'Ajouter une image sur la diapositive « À quoi ressemble-t-il ? » (une photo de renard, ou un dessin).',
    indice: 'Choisir la diapositive, puis le bouton « Image ». Les poignées changent sa taille.',
    depart: () => pres(nouvelleDiapo('titre', { titre: 'Les renards de nos villes', sousTitre: 'Lina, 2nde 3' }), nouvelleDiapo('image', { titre: 'À quoi ressemble-t-il ?' })),
    verifier: (p) => {
      const d = p.diapos.find((x) => /ressemble/i.test(titreDiapo(x)));
      if (!d) return 'La diapositive « À quoi ressemble-t-il ? » a disparu.';
      return d.elements.some((e) => e.type === 'image' && e.src) ? null : 'Aucune image sur cette diapositive.';
    },
  },
  {
    id: 'notes',
    titre: 'Les notes de l’orateur',
    notion: 'Notes',
    consigne: 'Écrire, sous chaque diapositive, une note pour l’oral (ce qu’on dira). Le public ne la voit pas ; elle s’affiche en mode présentateur.',
    indice: 'La zone « Notes pour l’oral » est sous la diapositive.',
    depart: () =>
      pres(
        nouvelleDiapo('titre', { titre: 'Les renards de nos villes', sousTitre: 'Lina, 2nde 3' }),
        nouvelleDiapo('titre-contenu', { titre: 'Où vivent-ils ?', points: ['Parcs', 'Jardins', 'Voies ferrées'] }),
        nouvelleDiapo('titre-contenu', { titre: 'Que mangent-ils ?', points: ['Rongeurs', 'Fruits', 'Déchets'] }),
      ),
    verifier: (p) => {
      const sans = p.diapos.findIndex((d) => d.notes.trim().split(/\s+/).filter(Boolean).length < 3);
      return sans < 0 ? null : `La diapositive ${sans + 1} n’a pas de note (ou moins de trois mots).`;
    },
  },
  {
    id: 'contraste',
    titre: 'Lisible du fond de la classe',
    notion: 'Contraste',
    consigne: 'Le texte jaune sur fond clair ne se lit pas au vidéoprojecteur. Changer la couleur du texte ou du fond pour que tout le texte de la diapositive soit bien lisible.',
    indice: 'Choisir la zone de texte, puis une couleur foncée dans le panneau de droite (ou un fond foncé pour la diapositive). Le panneau affiche le contraste : il faut au moins 4,5.',
    depart: () => {
      const d = nouvelleDiapo('titre-contenu', { titre: 'Attention aux couleurs', points: ['Texte clair sur fond clair : illisible', 'Préférer un texte foncé sur fond clair'] });
      for (const e of d.elements) if (e.type === 'texte') e.couleur = '#facc15';
      return pres(d);
    },
    verifier: (p) => {
      const d = p.diapos[0];
      const theme = themeDe(p.theme);
      for (const e of d?.elements ?? []) {
        if (e.type !== 'texte' || !texteElement(e)) continue;
        const r = contraste(couleurTexte(e, theme), e.fond ?? fondDiapo(d, theme));
        if (r !== null && r < 4.5) return `« ${texteElement(e).slice(0, 40)} » : contraste de ${r.toFixed(1).replace('.', ',')}, il faut au moins 4,5.`;
      }
      return null;
    },
  },
  {
    id: 'ordre',
    titre: 'Remettre dans l’ordre',
    notion: 'Ordre des diapositives',
    consigne: 'La conclusion s’est glissée au milieu : remettre les diapositives dans l’ordre (Introduction, Partie 1, Partie 2, Conclusion).',
    indice: 'Faire glisser les miniatures à gauche, ou utiliser les flèches sous la liste.',
    depart: () => pres(...['Introduction', 'Conclusion', 'Partie 1', 'Partie 2'].map((t) => nouvelleDiapo('titre-seul', { titre: t }))),
    verifier: (p) => {
      const ordre = p.diapos.map((d) => titreDiapo(d));
      const attendu = ['Introduction', 'Partie 1', 'Partie 2', 'Conclusion'];
      return ordre.join('|') === attendu.join('|') ? null : `L’ordre actuel est : ${ordre.join(', ')}.`;
    },
  },
  {
    id: 'theme',
    titre: 'Habiller la présentation',
    notion: 'Thème et transitions',
    consigne: 'Choisir un autre thème que « Renard », et une transition « Fondu » pour toutes les diapositives.',
    indice: 'Bouton « Thème ». Puis, sans rien choisir sur la diapositive, le panneau de droite règle la transition ; « Pour toutes » l’applique partout.',
    depart: () => pres(nouvelleDiapo('titre', { titre: 'Les renards de nos villes', sousTitre: 'Lina, 2nde 3' }), nouvelleDiapo('titre-contenu', { titre: 'Plan', points: ['Habitat', 'Alimentation', 'Cohabitation'] })),
    verifier: (p) => {
      if (p.theme === 'renard') return 'Le thème est toujours « Renard ».';
      const i = p.diapos.findIndex((d) => d.transition !== 'fondu');
      return i < 0 ? null : `La diapositive ${i + 1} n’a pas la transition « Fondu ».`;
    },
  },
];

