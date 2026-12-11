// Guide de Boulier : une notion par fiche, avec un exemple. Aide-mémoire des fonctions et modèles de classeurs.
// Textes impersonnels (infinitif ou passif), comme sur le site.

import { lirePlage } from './adresses';
import { feuilleDepuis, poserTableau, styler, type Classeur } from './classeur';

export type Lecon = { id: string; titre: string; texte: string[]; exemple?: string };

export const LECONS: Lecon[] = [
  {
    id: 'cellules',
    titre: 'Cellules, lignes et colonnes',
    texte: [
      'Une feuille est une grille : les colonnes portent des lettres (A, B, C…), les lignes des numéros. Une cellule se désigne par sa colonne puis sa ligne : B3 est dans la colonne B, ligne 3.',
      'Un groupe de cellules, ou plage, s’écrit avec deux points entre la première et la dernière cellule : B2:B9 va de B2 à B9, A1:C4 forme un rectangle de 3 colonnes sur 4 lignes.',
      'Pour modifier une cellule : double-clic, ou F2. Taper directement remplace son contenu. Entrée valide et descend, Tab valide et passe à droite, Échap annule.',
    ],
    exemple: 'B3      une cellule\nB2:B9   une colonne de 8 cellules\nA1:C4   un rectangle de 12 cellules',
  },
  {
    id: 'saisie',
    titre: 'Nombres, textes et dates',
    texte: [
      'Un nombre s’écrit avec une virgule décimale : 12,5. Il se cale à droite de la cellule. Un texte se cale à gauche : si un « nombre » se cale à gauche, le tableur le prend pour du texte et ne pourra pas le calculer.',
      '« 15 % » devient 0,15 affiché en pourcentage, « 12 € » devient 12 affiché en euros, « 09/12/2026 » devient une date.',
      'Pour garder un numéro comme texte (code postal, numéro de téléphone), le commencer par une apostrophe : \'06 12 34 56 78.',
    ],
  },
  {
    id: 'formules',
    titre: 'Formules',
    texte: [
      'Une formule commence par « = ». Elle calcule à partir de nombres et de cellules, et se recalcule dès qu’une de ces cellules change : c’est tout l’intérêt d’un tableur.',
      'Opérateurs : + - * / pour les quatre opérations, ^ pour la puissance, & pour coller deux textes. Les multiplications et divisions passent avant les additions ; les parenthèses changent l’ordre.',
      'Pendant l’écriture d’une formule, cliquer sur une cellule ajoute son adresse ; glisser ajoute une plage. Les cellules utilisées s’entourent de couleur.',
    ],
    exemple: '=B2*C2           prix × quantité\n=(B2+C2+D2)/3    moyenne de trois notes\n="Total : "&B8   texte et valeur',
  },
  {
    id: 'fonctions',
    titre: 'Fonctions : SOMME, MOYENNE, MIN, MAX',
    texte: [
      'Une fonction a un nom et des arguments entre parenthèses, séparés par « ; ». La virgule est réservée aux nombres décimaux.',
      'SOMME additionne, MOYENNE fait la moyenne, MIN et MAX donnent la plus petite et la plus grande valeur. Dans une plage, les cellules vides et les textes sont ignorés.',
      'Le bouton « Fonction » insère la fonction avec la plage de nombres située juste au-dessus (ou à gauche) : il reste à vérifier la plage et à valider.',
    ],
    exemple: '=SOMME(B2:B9)\n=MOYENNE(B2:D2)\n=MAX(E2:E30)\n=SOMME(B2:B9;D2:D9)   deux plages',
  },
  {
    id: 'recopie',
    titre: 'Recopier une formule',
    texte: [
      'La poignée est le petit carré en bas à droite de la sélection. La glisser vers le bas recopie la formule ligne par ligne ; un double-clic dessus recopie jusqu’au bout du tableau voisin. Ctrl+D recopie vers le bas la première ligne de la sélection.',
      'À la recopie, les références se décalent : =B2*C2 recopiée une ligne plus bas devient =B3*C3. Ce sont des références relatives.',
      'Deux nombres en suite (1 et 2, ou 5 et 10) recopiés ensemble continuent la suite : 3, 4, 5… ou 15, 20, 25…',
    ],
    exemple: 'D2 : =B2*C2\nD3 : =B3*C3   (après recopie)\nD4 : =B4*C4',
  },
  {
    id: 'absolues',
    titre: 'Références absolues avec $',
    texte: [
      'Un « $ » bloque la colonne ou la ligne qui le suit pendant la recopie. $B$1 désigne toujours B1 : c’est une référence absolue, utile pour un taux, un total ou un nombre de participants écrit une seule fois.',
      'Pendant l’écriture d’une formule, F4 fait passer la référence sous le curseur de B1 à $B$1, B$1, $B1 puis B1.',
      'Oublier le « $ » est l’erreur la plus fréquente : recopiée, =B4/B1 devient =B5/B2, une cellule vide, et la division donne #DIV/0!.',
    ],
    exemple: 'C4 : =B4/$B$1\nC5 : =B5/$B$1   (après recopie, B1 ne bouge pas)',
  },
  {
    id: 'si',
    titre: 'Condition : SI',
    texte: [
      'SI(test ; valeur si vrai ; valeur si faux) donne l’une ou l’autre valeur selon le test. Les textes s’écrivent entre guillemets.',
      'Comparaisons : = égal, <> différent, < et > strictement, <= et >= au sens large. « Au moins 50 » s’écrit >=50.',
      'ET(test1 ; test2) est vrai si tous les tests le sont, OU(test1 ; test2) si l’un d’eux l’est.',
    ],
    exemple: '=SI(B2>=10;"Validé";"À revoir")\n=SI(ET(B2>=10;C2="oui");"Admis";"")',
  },
  {
    id: 'nbsi',
    titre: 'Compter et additionner sous condition',
    texte: [
      'NB.SI(plage ; critère) compte les cellules qui remplissent le critère. SOMME.SI(plage ; critère ; plage à additionner) additionne les valeurs des lignes retenues.',
      'Le critère peut être un texte ("Basket"), une cellule (E2) ou une comparaison entre guillemets (">10"). Avec « * », "B*" désigne tout ce qui commence par B.',
      'NB compte les nombres, NB.VAL les cellules non vides.',
    ],
    exemple: '=NB.SI($C$2:$C$21;E2)\n=NB.SI(B2:B30;">=10")\n=SOMME.SI(C2:C30;"Repas";D2:D30)',
  },
  {
    id: 'formats',
    titre: 'Formats des nombres',
    texte: [
      'Le format change l’affichage, pas la valeur : 0,125 au format Pourcentage s’affiche 13 % mais vaut toujours 0,125 dans les calculs.',
      'Les boutons des décimales ajoutent ou retirent une décimale à l’affichage. Pour changer vraiment la valeur, utiliser ARRONDI(nombre ; décimales).',
    ],
    exemple: '=ARRONDI(MOYENNE(B2:B9);1)',
  },
  {
    id: 'mfc',
    titre: 'Mise en forme conditionnelle',
    texte: [
      'Une règle colore les cellules d’une plage selon leur valeur : supérieure à un seuil, comprise entre deux valeurs, contenant un texte… La couleur suit la valeur quand elle change, contrairement à une couleur posée à la main.',
      'Bouton « Mise en forme » : choisir la plage, la condition, la valeur et l’apparence. Plusieurs règles peuvent s’appliquer à la même plage ; la première vraie l’emporte.',
    ],
  },
  {
    id: 'trier',
    titre: 'Trier et filtrer',
    texte: [
      'Trier change l’ordre des lignes d’un tableau. Les lignes se déplacent en entier : chaque élève garde ses notes. Les boutons de tri utilisent la colonne de la cellule active ; « Trier… » permet un second critère pour départager les égalités.',
      'Le filtre ajoute une flèche à chaque en-tête. Décocher des valeurs masque les lignes correspondantes, sans les supprimer. Le bouton « Filtre » à nouveau retire le filtre et réaffiche tout.',
    ],
  },
  {
    id: 'graphiques',
    titre: 'Graphiques',
    texte: [
      'Sélectionner les étiquettes et les valeurs (avec leur ligne d’en-tête), puis « Graphique ». Première colonne : les étiquettes ; chaque colonne suivante devient une série.',
      'Choisir la forme selon le message : histogramme ou barres pour comparer des quantités, courbe pour une évolution dans le temps, secteurs pour les parts d’un tout (peu de parts), nuage de points pour le lien entre deux mesures.',
      'Un graphique se déplace en le glissant, se redimensionne par son coin, se modifie par un double-clic. Il suit les valeurs du tableau.',
    ],
  },
  {
    id: 'donnees',
    titre: 'Données structurées et CSV',
    texte: [
      'Un fichier de données est une table : chaque ligne est un enregistrement (un objet décrit), chaque colonne un descripteur (une caractéristique), dont le nom figure sur la première ligne.',
      'Le format CSV écrit une table en texte, une ligne par enregistrement, les valeurs séparées par « ; » ou « , ». Les données ouvertes (data.gouv.fr, sites des villes) sont souvent publiées ainsi. « Ouvrir » lit un fichier .csv ; « Exporter » en écrit un.',
    ],
    exemple: 'identifiant;espece;hauteur_m\nA101;Platane;18,5\nA102;Tilleul;12',
  },
  {
    id: 'erreurs',
    titre: 'Messages d’erreur',
    texte: [
      'Une cellule en erreur affiche un code ; la sélectionner montre l’explication sous la barre de formule, avec la cellule d’où vient l’erreur.',
      '#DIV/0! : division par zéro ou par une cellule vide. #VALEUR! : un texte là où un nombre est attendu. #NOM? : fonction inconnue ou texte sans guillemets. #REF! : cellule qui n’existe plus. #N/A : valeur introuvable (RECHERCHEV). #CIRC! : la formule utilise sa propre valeur.',
    ],
  },
];

export const AIDE_FONCTIONS: Array<{ syntaxe: string; role: string }> = [
  { syntaxe: 'SOMME(plage)', role: 'somme' },
  { syntaxe: 'MOYENNE(plage)', role: 'moyenne' },
  { syntaxe: 'MIN(plage) · MAX(plage)', role: 'plus petite, plus grande valeur' },
  { syntaxe: 'NB(plage) · NB.VAL(plage)', role: 'nombre de nombres, de cellules remplies' },
  { syntaxe: 'NB.SI(plage ; critère)', role: 'nombre de cellules qui remplissent le critère' },
  { syntaxe: 'SOMME.SI(plage ; critère ; somme)', role: 'somme des lignes retenues' },
  { syntaxe: 'MOYENNE.SI(plage ; critère ; moyenne)', role: 'moyenne des lignes retenues' },
  { syntaxe: 'SI(test ; si vrai ; si faux)', role: 'condition' },
  { syntaxe: 'ET(…) · OU(…) · NON(…)', role: 'combiner des tests' },
  { syntaxe: 'ARRONDI(nombre ; décimales)', role: 'arrondi' },
  { syntaxe: 'RANG(nombre ; plage)', role: 'place dans un classement' },
  { syntaxe: 'RECHERCHEV(valeur ; table ; colonne ; FAUX)', role: 'chercher dans un tableau' },
  { syntaxe: 'MEDIANE · ABS · RACINE · ENT · MOD', role: 'calculs' },
  { syntaxe: 'CONCATENER · MAJUSCULE · NBCAR · GAUCHE · DROITE', role: 'textes' },
  { syntaxe: 'AUJOURDHUI() · ALEA.ENTRE.BORNES(a ; b)', role: 'date du jour, nombre au hasard' },
];

export type Modele = { id: string; titre: string; description: string; nom: string; creer: () => Classeur };

export const MODELES: Modele[] = [
  {
    id: 'budget',
    titre: 'Budget d’un projet',
    description: 'Dépenses, total, part de chaque poste et coût par personne.',
    nom: 'budget.goupil',
    creer: () => {
      const f = feuilleDepuis('Budget', { A1: 'Budget du projet', A2: 'Participants', B2: 25, A4: 'Poste', B4: 'Montant', C4: 'Part', D4: 'Par personne', A10: 'Total', B10: '=SOMME(B5:B9)', C10: '=SOMME(C5:C9)', D10: '=B10/$B$2' }, { 0: 160, 3: 120 });
      poserTableau(f, 'A5', [['Transport', 0], ['Hébergement', 0], ['Activités', 0], ['Repas', 0], ['Divers', 0]]);
      for (let l = 5; l <= 9; l++) {
        f.cellules[`C${l}`] = { s: `=SI($B$10=0;0;B${l}/$B$10)` };
        f.cellules[`D${l}`] = { s: `=B${l}/$B$2` };
      }
      styler(f, lirePlage('A1')!, (st) => ({ ...st, gras: true }));
      styler(f, lirePlage('A4:D4')!, (st) => ({ ...st, gras: true, fond: '#ffedd5', bordure: true }));
      styler(f, lirePlage('A10:D10')!, (st) => ({ ...st, gras: true }));
      styler(f, lirePlage('B5:B10')!, (st) => ({ ...st, format: 'euro' }));
      styler(f, lirePlage('D5:D10')!, (st) => ({ ...st, format: 'euro' }));
      styler(f, lirePlage('C5:C10')!, (st) => ({ ...st, format: 'pourcent' }));
      return { feuilles: [f], active: 0 };
    },
  },
  {
    id: 'notes',
    titre: 'Suivi de notes',
    description: 'Notes par évaluation, moyenne de chacun et statistiques du groupe.',
    nom: 'notes.goupil',
    creer: () => {
      const f = feuilleDepuis('Notes', { A1: 'Nom', B1: 'Éval. 1', C1: 'Éval. 2', D1: 'Éval. 3', E1: 'Moyenne', D13: 'Moyenne du groupe', E13: '=MOYENNE(E2:E11)', D14: 'Meilleure', E14: '=MAX(E2:E11)', D15: 'Plus basse', E15: '=MIN(E2:E11)' }, { 0: 140, 3: 150 });
      for (let l = 2; l <= 11; l++) f.cellules[`E${l}`] = { s: `=SI(NB(B${l}:D${l})=0;"";MOYENNE(B${l}:D${l}))`, st: { decimales: 1 } };
      styler(f, lirePlage('A1:E1')!, (st) => ({ ...st, gras: true, fond: '#dbeafe', bordure: true }));
      styler(f, lirePlage('E13:E15')!, (st) => ({ ...st, decimales: 1 }));
      f.regles.push({ id: 'r1', plage: 'E2:E11', condition: 'inf', valeur: '10', style: { fond: '#fee2e2', couleur: '#991b1b' } });
      return { feuilles: [f], active: 0 };
    },
  },
  {
    id: 'releve',
    titre: 'Relevé de mesures',
    description: 'Date, mesure, minimum, maximum et moyenne, avec une courbe.',
    nom: 'releve.goupil',
    creer: () => {
      const f = feuilleDepuis('Relevé', { A1: 'Date', B1: 'Mesure', D1: 'Minimum', E1: '=MIN(B2:B31)', D2: 'Maximum', E2: '=MAX(B2:B31)', D3: 'Moyenne', E3: '=MOYENNE(B2:B31)' });
      styler(f, lirePlage('A1:B1')!, (st) => ({ ...st, gras: true, fond: '#dcfce7', bordure: true }));
      styler(f, lirePlage('E3')!, (st) => ({ ...st, decimales: 1 }));
      f.graphiques.push({ id: 'g1', type: 'courbe', plage: 'A1:B31', titre: 'Évolution de la mesure', legende: false, x: 460, y: 110, largeur: 440, hauteur: 260 });
      return { feuilles: [f], active: 0 };
    },
  },
];
