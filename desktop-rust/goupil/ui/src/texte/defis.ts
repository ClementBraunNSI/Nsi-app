// Défis de Parchemin : un document de départ (un exposé sur le renard roux), une consigne, et une vérification qui lit
// la structure du document (styles de titres, listes, tableau, liens…) et dit ce qui manque.

import type { JSONContent } from '@tiptap/core';
import { noeuds, paragraphe, texteBrut, titre } from '../commun/riche';

export type DefiTexte = {
  id: string;
  titre: string;
  notion: string;
  consigne: string;
  indice: string;
  depart: () => JSONContent;
  verifier: (doc: JSONContent) => string | null;
};

const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content });
const blocs = (d: JSONContent) => d.content ?? [];
const normal = (t: string) => t.trim().replace(/\s+/g, ' ').toLowerCase();
/** Premier bloc (en surface) dont le texte est celui-ci. */
const bloc = (d: JSONContent, texte: string) => blocs(d).find((b) => normal(texteBrut(b)) === normal(texte));
const decrire = (b: JSONContent | undefined) =>
  !b ? 'introuvable' : b.type === 'heading' ? `en Titre ${b.attrs?.level}` : b.type === 'paragraph' ? 'en paragraphe normal' : b.type === 'bulletList' ? 'dans une liste' : `(${b.type})`;

/** Marques portées par un mot ou une expression, où qu'il soit dans le document. */
function marquesDe(d: JSONContent, expression: string): Set<string> | null {
  for (const n of noeuds(d)) {
    if (n.type !== 'paragraph' && n.type !== 'heading') continue;
    const morceaux = n.content ?? [];
    const texte = morceaux.map((x) => x.text ?? '').join('');
    const debut = texte.indexOf(expression);
    if (debut < 0) continue;
    // Marques communes à tous les morceaux qui couvrent l'expression.
    let position = 0;
    let communes = null as Set<string> | null;
    for (const x of morceaux) {
      const longueur = (x.text ?? '').length;
      if (position + longueur > debut && position < debut + expression.length) {
        const ici = new Set((x.marks ?? []).map((m) => m.type));
        communes = communes ? new Set([...communes].filter((m) => ici.has(m))) : ici;
      }
      position += longueur;
    }
    return communes ?? new Set();
  }
  return null;
}

const EXPOSE = () => [
  paragraphe('Le renard roux'),
  paragraphe('Le renard roux (Vulpes vulpes) est le canidé sauvage le plus répandu au monde. Il vit en Europe, en Asie, en Amérique du Nord et même en Australie.'),
  paragraphe('Habitat'),
  paragraphe('Il s’adapte à tous les milieux : forêts, prairies, montagnes, et de plus en plus souvent les villes.'),
  paragraphe('Alimentation'),
  paragraphe('Le renard est omnivore : il mange des petits rongeurs, des insectes, des fruits et parfois des déchets.'),
];

export const DEFIS_TEXTE: DefiTexte[] = [
  {
    id: 'titres',
    titre: 'Des titres, pas du texte en gras',
    notion: 'Styles de titres',
    consigne: 'Mettre « Le renard roux » en Titre 1, puis « Habitat » et « Alimentation » en Titre 2. Les titres font le plan du document (et le sommaire).',
    indice: 'Placer le curseur dans la ligne, puis choisir « Titre 1 » ou « Titre 2 » dans la liste des styles, à gauche de la barre d’outils.',
    depart: () => doc(...EXPOSE()),
    verifier: (d) => {
      const principal = bloc(d, 'Le renard roux');
      if (principal?.type !== 'heading' || principal.attrs?.level !== 1) return `« Le renard roux » est ${decrire(principal)} : il doit être en Titre 1.`;
      for (const t of ['Habitat', 'Alimentation']) {
        const b = bloc(d, t);
        if (b?.type !== 'heading' || b.attrs?.level !== 2) return `« ${t} » est ${decrire(b)} : il doit être en Titre 2.`;
      }
      if (blocs(d).filter((b) => b.type === 'heading').length > 3) return 'Seules les trois lignes demandées sont des titres : les paragraphes restent en style normal.';
      return null;
    },
  },
  {
    id: 'puces',
    titre: 'La liste du matériel',
    notion: 'Liste à puces',
    consigne: 'Transformer les quatre lignes du matériel (jumelles, carnet, crayon, appareil photo) en une liste à puces.',
    indice: 'Sélectionner les quatre lignes, puis le bouton « Liste à puces ». Taper « - » puis une espace au début d’une ligne crée aussi une liste.',
    depart: () =>
      doc(titre(1, 'Sortie d’observation'), paragraphe('Pour observer les renards à l’aube, il faut :'), paragraphe('des jumelles'), paragraphe('un carnet'), paragraphe('un crayon'), paragraphe('un appareil photo'), paragraphe('Rendez-vous à 6 h devant le collège.')),
    verifier: (d) => {
      const l = blocs(d).find((b) => b.type === 'bulletList');
      if (!l) return blocs(d).some((b) => b.type === 'orderedList') ? 'C’est une liste numérotée : il faut une liste à puces.' : 'Aucune liste à puces dans le document.';
      const elements = (l.content ?? []).map((i) => normal(texteBrut(i)));
      const attendus = ['des jumelles', 'un carnet', 'un crayon', 'un appareil photo'];
      if (attendus.some((a) => !elements.includes(a))) return `La liste doit contenir les quatre éléments du matériel (elle contient : ${elements.join(', ') || 'rien'}).`;
      if (elements.length !== 4) return 'La liste ne contient que le matériel : la phrase d’introduction et le rendez-vous restent des paragraphes.';
      return null;
    },
  },
  {
    id: 'numeros',
    titre: 'La recette des croquettes',
    notion: 'Liste numérotée',
    consigne: 'Les étapes de la recette doivent être numérotées (1, 2, 3…) : en faire une liste numérotée.',
    indice: 'Sélectionner les étapes, puis le bouton « Liste numérotée ». Taper « 1. » au début d’une ligne la crée aussi.',
    depart: () =>
      doc(
        titre(1, 'Croquettes maison pour le refuge'),
        paragraphe('Mélanger la farine et les flocons d’avoine.'),
        paragraphe('Ajouter l’œuf et le bouillon.'),
        paragraphe('Former de petites boules.'),
        paragraphe('Cuire 25 minutes à 180 °C.'),
      ),
    verifier: (d) => {
      const l = blocs(d).find((b) => b.type === 'orderedList');
      if (!l) return 'Aucune liste numérotée dans le document.';
      return (l.content ?? []).length === 4 ? null : `La liste numérotée doit compter les 4 étapes (elle en compte ${(l.content ?? []).length}).`;
    },
  },
  {
    id: 'mise-en-valeur',
    titre: 'Le nom savant',
    notion: 'Gras et italique',
    consigne: 'Dans le premier paragraphe, mettre le nom latin « Vulpes vulpes » en italique, et le mot « omnivore » en gras.',
    indice: 'Sélectionner le mot (double clic), puis Ctrl+I pour l’italique et Ctrl+B pour le gras.',
    depart: () => doc(titre(1, 'Le renard roux'), EXPOSE()[1], titre(2, 'Alimentation'), EXPOSE()[5]),
    verifier: (d) => {
      const latin = marquesDe(d, 'Vulpes vulpes');
      if (!latin) return 'L’expression « Vulpes vulpes » a disparu du texte : « Recommencer » pour la retrouver.';
      if (!latin.has('italic')) return '« Vulpes vulpes » n’est pas (entièrement) en italique.';
      const omni = marquesDe(d, 'omnivore');
      if (!omni) return 'Le mot « omnivore » a disparu du texte.';
      if (!omni.has('bold')) return '« omnivore » n’est pas en gras.';
      for (const n of noeuds(d)) if (n.type === 'text' && n.marks?.some((m) => m.type === 'bold') && !/omnivore/.test(n.text ?? '')) return `Seul « omnivore » est en gras (« ${n.text} » l’est aussi).`;
      return null;
    },
  },
  {
    id: 'tableau',
    titre: 'Les espèces de renards',
    notion: 'Tableau',
    consigne: 'Sous le titre, insérer un tableau de 2 colonnes : « Espèce » et « Poids », avec une ligne par espèce (renard roux : 6 kg, renard polaire : 3,5 kg, fennec : 1,2 kg).',
    indice: 'Bouton « Tableau » : il insère un tableau de 3 × 3. Les boutons qui apparaissent dans le tableau ajoutent ou suppriment des lignes et des colonnes. Tab passe à la case suivante.',
    depart: () => doc(titre(1, 'Les renards du monde'), paragraphe('')),
    verifier: (d) => {
      const t = [...noeuds(d)].find((n) => n.type === 'table');
      if (!t) return 'Aucun tableau dans le document.';
      const lignes = (t.content ?? []).map((r) => (r.content ?? []).map((c) => normal(texteBrut(c))));
      if (lignes.some((l) => l.length !== 2)) return 'Le tableau doit avoir exactement 2 colonnes.';
      if (lignes[0][0] !== 'espèce' || lignes[0][1] !== 'poids') return 'La première ligne porte les titres des colonnes : « Espèce » et « Poids ».';
      for (const [espece, poids] of [['renard roux', '6'], ['renard polaire', '3,5'], ['fennec', '1,2']]) {
        const ligne = lignes.find((l) => l[0] === espece);
        if (!ligne) return `Il manque la ligne du ${espece}.`;
        if (!ligne[1].replace(/\s/g, '').startsWith(poids)) return `Le poids du ${espece} est ${poids} kg.`;
      }
      return lignes.length === 4 ? null : 'Le tableau compte 4 lignes : les titres et les trois espèces (supprimer les lignes vides).';
    },
  },
  {
    id: 'lien',
    titre: 'Pour en savoir plus',
    notion: 'Lien hypertexte',
    consigne: 'Faire du mot « Wikipédia » un lien vers https://fr.wikipedia.org/wiki/Renard_roux.',
    indice: 'Sélectionner « Wikipédia », bouton « Lien », coller l’adresse puis Entrée.',
    depart: () => doc(titre(1, 'Le renard roux'), paragraphe('Pour en savoir plus, lire l’article de Wikipédia sur le renard roux.')),
    verifier: (d) => {
      for (const n of noeuds(d)) {
        const lien = n.marks?.find((m) => m.type === 'link');
        if (n.type !== 'text' || !lien) continue;
        if (!/wikip[ée]dia/i.test(n.text ?? '')) return `Le lien est posé sur « ${n.text} » : il doit être sur le mot « Wikipédia ».`;
        const href = String(lien.attrs?.href ?? '');
        return /^https:\/\/fr\.wikipedia\.org\/wiki\/Renard_roux\/?$/.test(href) ? null : `Le lien mène à « ${href} » au lieu de https://fr.wikipedia.org/wiki/Renard_roux.`;
      }
      return 'Aucun lien dans le document.';
    },
  },
  {
    id: 'alignement',
    titre: 'Une page bien rangée',
    notion: 'Alignement',
    consigne: 'Centrer le titre, et justifier les deux paragraphes (texte aligné à gauche et à droite).',
    indice: 'Curseur dans le titre, bouton « Centrer ». Puis sélectionner les deux paragraphes et « Justifier ».',
    depart: () => doc(titre(1, 'Le renard roux'), EXPOSE()[1], EXPOSE()[3]),
    verifier: (d) => {
      const t = blocs(d).find((b) => b.type === 'heading');
      if (t?.attrs?.textAlign !== 'center') return 'Le titre n’est pas centré.';
      const paragraphes = blocs(d).filter((b) => b.type === 'paragraph' && texteBrut(b).trim());
      if (paragraphes.length < 2) return 'Les deux paragraphes doivent rester dans le document.';
      return paragraphes.every((p) => p.attrs?.textAlign === 'justify') ? null : 'Les deux paragraphes doivent être justifiés.';
    },
  },
  {
    id: 'sommaire',
    titre: 'Le sommaire automatique',
    notion: 'Sommaire',
    consigne: 'Insérer un sommaire automatique juste après le titre principal. Il se remplit tout seul avec les titres du document.',
    indice: 'Placer le curseur au début de la ligne qui suit le titre, puis « Insérer » → « Sommaire ».',
    depart: () => doc(titre(1, 'Le renard roux'), paragraphe('Un exposé de la classe de 2nde 3.'), titre(2, 'Habitat'), EXPOSE()[3], titre(2, 'Alimentation'), EXPOSE()[5], titre(2, 'Reproduction'), paragraphe('La renarde met au monde quatre à six renardeaux au printemps.')),
    verifier: (d) => {
      const b = blocs(d);
      const i = b.findIndex((x) => x.type === 'sommaire');
      if (i < 0) return 'Aucun sommaire dans le document.';
      const premierTitre = b.findIndex((x) => x.type === 'heading');
      if (i < premierTitre) return 'Le sommaire vient après le titre principal.';
      if (b.slice(0, i).some((x) => x.type === 'heading' && x.attrs?.level === 2)) return 'Le sommaire se place avant les parties (avant « Habitat »).';
      return null;
    },
  },
  {
    id: 'saut',
    titre: 'Les annexes sur une nouvelle page',
    notion: 'Saut de page',
    consigne: 'La partie « Annexes » doit commencer en haut d’une nouvelle page à l’impression : insérer un saut de page juste avant son titre.',
    indice: 'Curseur à la fin du paragraphe qui précède « Annexes », puis « Insérer » → « Saut de page » (ou Ctrl+Entrée).',
    depart: () => doc(titre(1, 'Le renard roux'), EXPOSE()[1], titre(2, 'Annexes'), paragraphe('Sources : Office français de la biodiversité.')),
    verifier: (d) => {
      const b = blocs(d);
      const i = b.findIndex((x) => x.type === 'heading' && normal(texteBrut(x)) === 'annexes');
      if (i < 0) return 'Le titre « Annexes » a disparu.';
      let j = i - 1;
      while (j >= 0 && b[j].type === 'paragraph' && !texteBrut(b[j]).trim()) j--;
      return j >= 0 && b[j].type === 'sautDePage' ? null : b.some((x) => x.type === 'sautDePage') ? 'Le saut de page doit se trouver juste avant le titre « Annexes ».' : 'Aucun saut de page dans le document.';
    },
  },
  {
    id: 'citation',
    titre: 'Citer une source',
    notion: 'Citation',
    consigne: 'La phrase de Jean de La Fontaine est une citation : lui donner le style « Citation ».',
    indice: 'Curseur dans la phrase, puis « Citation » dans la liste des styles.',
    depart: () => doc(titre(1, 'Le renard dans les fables'), paragraphe('Dans « Le Corbeau et le Renard », le renard conclut :'), paragraphe('Apprenez que tout flatteur vit aux dépens de celui qui l’écoute.'), paragraphe('Cette morale est restée célèbre.')),
    verifier: (d) => {
      const c = blocs(d).find((b) => b.type === 'blockquote');
      if (!c) return 'Aucune citation dans le document.';
      return /tout flatteur/.test(texteBrut(c)) && !/célèbre|conclut/.test(texteBrut(c)) ? null : 'Seule la phrase de La Fontaine est en style « Citation ».';
    },
  },
];

