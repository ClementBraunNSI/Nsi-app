/**
 * Jeux de données étiquetées de l'atelier « arbre de décision » (chapitre 7 du parcours IA et informatique).
 * Deux classes par jeu ; la première est la classe « positive » du tableau croisé des erreurs.
 */

export type Valeur = number | boolean;

export interface Caracteristique {
  id: string;
  nom: string;
  type: 'nombre' | 'booleen';
  unite?: string;
}

export interface Exemple {
  nom: string;
  valeurs: Record<string, Valeur>;
  classe: string;
}

export interface JeuTest {
  nom: string;
  description?: string;
  exemples: Exemple[];
}

export interface JeuArbre {
  titre: string;
  caracteristiques: Caracteristique[];
  classes: [string, string];
  entrainement: Exemple[];
  tests: JeuTest[];
}

const IND = 'indésirable';
const LEG = 'légitime';

const msg = (nom: string, liens: number, exclamations: number, connu: boolean, classe: string): Exemple => ({
  nom,
  valeurs: { liens, exclamations, connu },
  classe,
});

const CARAC_MESSAGES: Caracteristique[] = [
  { id: 'liens', nom: 'liens', type: 'nombre' },
  { id: 'exclamations', nom: '« ! »', type: 'nombre' },
  { id: 'connu', nom: 'expéditeur connu', type: 'booleen' },
];

/** Vingt messages étiquetés par la classe : une seule lettre d'information automatique parmi eux. */
const ENTRAINEMENT_MESSAGES: Exemple[] = [
  msg('Smartphone offert au gagnant du tirage !!!', 3, 3, false, IND),
  msg('Colis en attente : régler 1,99 € de frais !', 2, 1, false, IND),
  msg('Compte bloqué : confirmer le mot de passe !!', 1, 2, false, IND),
  msg('Promo -70 % aujourd’hui seulement !!', 4, 2, false, IND),
  msg('Crypto : doubler son argent en 24 h !!!!', 2, 4, false, IND),
  msg('Carte cadeau de 500 € à récupérer !', 3, 1, false, IND),
  msg('Lot gagné : répondre avant minuit !!!!', 1, 4, false, IND),
  msg('Livraison impossible, reprogrammer ici', 2, 0, false, IND),
  msg('Vidéo trop drôle, à voir absolument !!', 1, 2, true, IND),
  msg('Abonnement expiré : mettre à jour la carte !', 2, 1, false, IND),
  msg('Entraînement de hand décalé à 18 h', 0, 0, true, LEG),
  msg('Photos de la sortie au lac !', 1, 1, true, LEG),
  msg('Anniversaire de Lila samedi !!', 0, 2, true, LEG),
  msg('Devoir de maths pour jeudi', 0, 0, true, LEG),
  msg('Lien du diaporama pour l’exposé', 1, 0, true, LEG),
  msg('Bravo pour le match !!!', 0, 3, true, LEG),
  msg('Horaires du CDI modifiés', 0, 0, true, LEG),
  msg('Lettre d’information du club de théâtre', 3, 0, false, LEG),
  msg('Rendez-vous chez le dentiste confirmé', 1, 0, false, LEG),
  msg('Recette de la tarte aux pommes', 1, 0, true, LEG),
];

const TEST_MESSAGES: JeuTest = {
  nom: 'Messages mis de côté',
  description: 'Dix messages de la même période, étiquetés en même temps, jamais montrés pendant la construction.',
  exemples: [
    msg('Remboursement d’impôts : cliquer ici !', 1, 1, false, IND),
    msg('Concours : tablette à gagner !!!', 2, 3, false, IND),
    msg('Code de vérification expiré, se reconnecter', 1, 0, false, IND),
    msg('Sortie cinéma vendredi ?', 0, 0, true, LEG),
    msg('Résultats du cross !!', 1, 2, true, LEG),
    msg('Inscription au tournoi : places limitées !', 2, 1, false, LEG),
    msg('Offre spéciale abonnés !!', 3, 2, false, IND),
    msg('Notes du conseil de classe', 0, 0, true, LEG),
    msg('Gain exceptionnel, réclamer le prix !!!!', 2, 4, false, IND),
    msg('Merci pour le gâteau !', 0, 1, true, LEG),
  ],
};

const TEST_NOTIFICATIONS: JeuTest = {
  nom: 'Messages du lycée et des clubs',
  description: 'Messages automatiques (ENT, clubs, cantine, bus) : presque absents des données d’entraînement.',
  exemples: [
    msg('Nouveau devoir publié sur l’ENT', 2, 0, false, LEG),
    msg('Club photo : expo samedi, inscriptions ouvertes !', 3, 1, false, LEG),
    msg('CDI : livre à rendre avant le 12 !', 1, 1, false, LEG),
    msg('Résultats du concours de nouvelles !!', 2, 2, false, LEG),
    msg('Cantine : menu de la semaine', 1, 0, false, LEG),
    msg('Voyage à gagner : un clic suffit !!!', 3, 3, false, IND),
    msg('Réunion parents-professeurs : rappel !', 1, 1, false, LEG),
    msg('Bus scolaire : retard ce matin !', 0, 1, false, LEG),
  ],
};

const TEST_2026: JeuTest = {
  nom: 'Messages reçus deux ans plus tard',
  description: 'Messages collectés après la date de coupure : de nouvelles arnaques passent par des comptes connus piratés.',
  exemples: [
    msg('Petit service : acheter une carte cadeau ?', 0, 0, true, IND),
    msg('Document partagé, accès ici', 1, 0, true, IND),
    msg('QR code de livraison en pièce jointe', 0, 0, false, IND),
    msg('Match reporté à dimanche', 0, 0, true, LEG),
    msg('Lot gagné !!!', 2, 3, false, IND),
    msg('Photos du voyage', 1, 0, true, LEG),
    msg('Vérification d’identité requise', 1, 0, false, IND),
    msg('Soirée pyjama samedi !', 0, 1, true, LEG),
  ],
};

const REN = 'renard';
const CHI = 'chien';

const ani = (nom: string, poids: number, touffue: boolean, collier: boolean, classe: string): Exemple => ({
  nom,
  valeurs: { poids, touffue, collier },
  classe,
});

/** Cartes « renard ou chien ? » : sur les photos d'entraînement, presque tous les chiens portent un collier. */
const ENTRAINEMENT_ANIMAUX: Exemple[] = [
  ani('Renard 1', 6, true, false, REN),
  ani('Renard 2', 7, true, false, REN),
  ani('Renard 3', 5, true, false, REN),
  ani('Renard 4', 8, true, false, REN),
  ani('Renard 5', 6, true, false, REN),
  ani('Renard 6', 9, true, false, REN),
  ani('Renard 7', 4, true, false, REN),
  ani('Renard 8 (queue mouillée)', 7, false, false, REN),
  ani('Renard 9', 6, true, false, REN),
  ani('Renard 10', 5, true, false, REN),
  ani('Labrador', 30, false, true, CHI),
  ani('Berger allemand', 32, false, true, CHI),
  ani('Beagle', 12, false, true, CHI),
  ani('Chihuahua', 2, false, true, CHI),
  ani('Spitz nain', 3, true, true, CHI),
  ani('Husky', 22, true, true, CHI),
  ani('Shiba', 9, true, false, CHI),
  ani('Teckel', 8, false, true, CHI),
  ani('Caniche', 6, false, true, CHI),
  ani('Bouledogue', 11, false, true, CHI),
];

const TEST_ANIMAUX: JeuTest = {
  nom: 'Cartes cachées',
  description: 'Dix cartes gardées par l’enseignant et révélées à la fin du concours.',
  exemples: [
    ani('Golden retriever', 30, false, false, CHI),
    ani('Jack russell', 6, false, false, CHI),
    ani('Spitz', 4, true, false, CHI),
    ani('Berger belge', 28, false, true, CHI),
    ani('Renard A', 6, true, false, REN),
    ani('Renard B', 7, true, false, REN),
    ani('Renard C', 5, true, false, REN),
    ani('Renard D (sous la pluie)', 8, false, false, REN),
    ani('Husky', 23, true, true, CHI),
    ani('Caniche', 5, false, true, CHI),
  ],
};

export const JEUX_ARBRE: Record<string, JeuArbre> = {
  messages: {
    titre: 'Le tri des messages de la tanière',
    caracteristiques: CARAC_MESSAGES,
    classes: [IND, LEG],
    entrainement: ENTRAINEMENT_MESSAGES,
    tests: [TEST_MESSAGES],
  },
  'messages-biais': {
    titre: 'Le tri des messages de la tanière : d’autres messages',
    caracteristiques: CARAC_MESSAGES,
    classes: [IND, LEG],
    entrainement: ENTRAINEMENT_MESSAGES,
    tests: [TEST_MESSAGES, TEST_NOTIFICATIONS, TEST_2026],
  },
  animaux: {
    titre: 'Renard ou chien ?',
    caracteristiques: [
      { id: 'poids', nom: 'poids', type: 'nombre', unite: 'kg' },
      { id: 'touffue', nom: 'queue touffue', type: 'booleen' },
      { id: 'collier', nom: 'collier', type: 'booleen' },
    ],
    classes: [REN, CHI],
    entrainement: ENTRAINEMENT_ANIMAUX,
    tests: [TEST_ANIMAUX],
  },
};
