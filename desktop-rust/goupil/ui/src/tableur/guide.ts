<<<<<<< HEAD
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
=======
// Guide de Boulier : les fonctions connues (aide pendant l'écriture d'une formule et tiroir « Guide »), et les notions
// à connaître (références, recopie, erreurs).

export type Categorie = 'Calculs' | 'Statistiques' | 'Conditions' | 'Texte' | 'Recherche' | 'Dates et hasard';

export type InfoFonction = { nom: string; syntaxe: string; role: string; exemple: string; categorie: Categorie };

export const FONCTIONS: InfoFonction[] = [
  { nom: 'SOMME', syntaxe: 'SOMME(plage)', role: 'Additionne les nombres de la plage (textes et cases vides ignorés).', exemple: '=SOMME(B2:B9)', categorie: 'Calculs' },
  { nom: 'ARRONDI', syntaxe: 'ARRONDI(nombre ; décimales)', role: 'Arrondit au nombre de décimales demandé.', exemple: '=ARRONDI(B2/3;2)', categorie: 'Calculs' },
  { nom: 'ARRONDI.INF', syntaxe: 'ARRONDI.INF(nombre ; décimales)', role: 'Arrondit vers zéro.', exemple: '=ARRONDI.INF(12,78;1) donne 12,7', categorie: 'Calculs' },
  { nom: 'ARRONDI.SUP', syntaxe: 'ARRONDI.SUP(nombre ; décimales)', role: 'Arrondit en s’éloignant de zéro.', exemple: '=ARRONDI.SUP(12,71;1) donne 12,8', categorie: 'Calculs' },
  { nom: 'ENT', syntaxe: 'ENT(nombre)', role: 'Partie entière (arrondi vers le bas).', exemple: '=ENT(7,9) donne 7', categorie: 'Calculs' },
  { nom: 'MOD', syntaxe: 'MOD(nombre ; diviseur)', role: 'Reste de la division entière.', exemple: '=MOD(17;5) donne 2', categorie: 'Calculs' },
  { nom: 'ABS', syntaxe: 'ABS(nombre)', role: 'Valeur absolue (le nombre sans son signe).', exemple: '=ABS(B2-C2)', categorie: 'Calculs' },
  { nom: 'RACINE', syntaxe: 'RACINE(nombre)', role: 'Racine carrée.', exemple: '=RACINE(16) donne 4', categorie: 'Calculs' },
  { nom: 'PUISSANCE', syntaxe: 'PUISSANCE(nombre ; exposant)', role: 'Nombre élevé à une puissance (comme 2^10).', exemple: '=PUISSANCE(2;10) donne 1024', categorie: 'Calculs' },
  { nom: 'MOYENNE', syntaxe: 'MOYENNE(plage)', role: 'Moyenne des nombres de la plage.', exemple: '=MOYENNE(C2:C30)', categorie: 'Statistiques' },
  { nom: 'MEDIANE', syntaxe: 'MEDIANE(plage)', role: 'Valeur du milieu, une fois les nombres rangés.', exemple: '=MEDIANE(C2:C30)', categorie: 'Statistiques' },
  { nom: 'MIN', syntaxe: 'MIN(plage)', role: 'Plus petit nombre de la plage.', exemple: '=MIN(C2:C30)', categorie: 'Statistiques' },
  { nom: 'MAX', syntaxe: 'MAX(plage)', role: 'Plus grand nombre de la plage.', exemple: '=MAX(C2:C30)', categorie: 'Statistiques' },
  { nom: 'NB', syntaxe: 'NB(plage)', role: 'Nombre de cellules qui contiennent un nombre.', exemple: '=NB(C2:C30)', categorie: 'Statistiques' },
  { nom: 'NB.VAL', syntaxe: 'NB.VAL(plage)', role: 'Nombre de cellules non vides.', exemple: '=NB.VAL(A2:A30)', categorie: 'Statistiques' },
  { nom: 'NB.VIDE', syntaxe: 'NB.VIDE(plage)', role: 'Nombre de cellules vides.', exemple: '=NB.VIDE(C2:C30)', categorie: 'Statistiques' },
  { nom: 'RANG', syntaxe: 'RANG(nombre ; plage ; [ordre])', role: 'Place du nombre dans la plage (1 = le plus grand ; ordre 1 = le plus petit d’abord).', exemple: '=RANG(C2;$C$2:$C$30)', categorie: 'Statistiques' },
  { nom: 'SI', syntaxe: 'SI(test ; valeur si vrai ; valeur si faux)', role: 'Choisit une valeur selon un test.', exemple: '=SI(C2>=10;"Admis";"Ajourné")', categorie: 'Conditions' },
  { nom: 'ET', syntaxe: 'ET(test1 ; test2…)', role: 'VRAI si tous les tests sont vrais.', exemple: '=ET(C2>=10;D2>=10)', categorie: 'Conditions' },
  { nom: 'OU', syntaxe: 'OU(test1 ; test2…)', role: 'VRAI si au moins un test est vrai.', exemple: '=OU(B2="Lille";B2="Arras")', categorie: 'Conditions' },
  { nom: 'NON', syntaxe: 'NON(test)', role: 'Inverse le test.', exemple: '=NON(C2>=10)', categorie: 'Conditions' },
  { nom: 'NB.SI', syntaxe: 'NB.SI(plage ; critère)', role: 'Compte les cellules qui remplissent le critère.', exemple: '=NB.SI(B2:B30;"Roux") ou =NB.SI(C2:C30;">=10")', categorie: 'Conditions' },
  { nom: 'NB.SI.ENS', syntaxe: 'NB.SI.ENS(plage1 ; critère1 ; plage2 ; critère2…)', role: 'Compte les lignes qui remplissent tous les critères.', exemple: '=NB.SI.ENS(B2:B30;"Roux";C2:C30;">5")', categorie: 'Conditions' },
  { nom: 'SOMME.SI', syntaxe: 'SOMME.SI(plage ; critère ; [plage à additionner])', role: 'Additionne seulement les lignes qui remplissent le critère.', exemple: '=SOMME.SI(A2:A20;"Repas";B2:B20)', categorie: 'Conditions' },
  { nom: 'MOYENNE.SI', syntaxe: 'MOYENNE.SI(plage ; critère ; [plage à moyenner])', role: 'Moyenne des lignes qui remplissent le critère.', exemple: '=MOYENNE.SI(B2:B30;"2nde A";C2:C30)', categorie: 'Conditions' },
  { nom: 'SIERREUR', syntaxe: 'SIERREUR(valeur ; valeur si erreur)', role: 'Remplace une erreur (#DIV/0!…) par une autre valeur.', exemple: '=SIERREUR(B2/C2;"")', categorie: 'Conditions' },
  { nom: 'CONCATENER', syntaxe: 'CONCATENER(texte1 ; texte2…)', role: 'Met des textes bout à bout (comme l’opérateur &).', exemple: '=CONCATENER(A2;" ";B2)', categorie: 'Texte' },
  { nom: 'CONCAT', syntaxe: 'CONCAT(texte1 ; texte2…)', role: 'Comme CONCATENER, accepte aussi des plages.', exemple: '=CONCAT(A2:C2)', categorie: 'Texte' },
  { nom: 'MAJUSCULE', syntaxe: 'MAJUSCULE(texte)', role: 'Texte en majuscules.', exemple: '=MAJUSCULE(A2)', categorie: 'Texte' },
  { nom: 'MINUSCULE', syntaxe: 'MINUSCULE(texte)', role: 'Texte en minuscules.', exemple: '=MINUSCULE(A2)', categorie: 'Texte' },
  { nom: 'NBCAR', syntaxe: 'NBCAR(texte)', role: 'Nombre de caractères du texte.', exemple: '=NBCAR(A2)', categorie: 'Texte' },
  { nom: 'GAUCHE', syntaxe: 'GAUCHE(texte ; nombre de caractères)', role: 'Premiers caractères du texte.', exemple: '=GAUCHE(A2;3)', categorie: 'Texte' },
  { nom: 'DROITE', syntaxe: 'DROITE(texte ; nombre de caractères)', role: 'Derniers caractères du texte.', exemple: '=DROITE(A2;2)', categorie: 'Texte' },
  { nom: 'RECHERCHEV', syntaxe: 'RECHERCHEV(valeur cherchée ; tableau ; numéro de colonne ; FAUX)', role: 'Cherche la valeur dans la première colonne du tableau et renvoie la case de la même ligne dans la colonne demandée.', exemple: '=RECHERCHEV("Pomme";$A$2:$C$20;3;FAUX)', categorie: 'Recherche' },
  { nom: 'AUJOURDHUI', syntaxe: 'AUJOURDHUI()', role: 'Date du jour (se met à jour à chaque calcul).', exemple: '=AUJOURDHUI()', categorie: 'Dates et hasard' },
  { nom: 'ALEA', syntaxe: 'ALEA()', role: 'Nombre au hasard entre 0 et 1, nouveau à chaque calcul.', exemple: '=ALEA()', categorie: 'Dates et hasard' },
  { nom: 'ALEA.ENTRE.BORNES', syntaxe: 'ALEA.ENTRE.BORNES(minimum ; maximum)', role: 'Nombre entier au hasard entre les deux bornes comprises.', exemple: '=ALEA.ENTRE.BORNES(1;6) : un lancer de dé', categorie: 'Dates et hasard' },
];

export const CATEGORIES: Categorie[] = ['Calculs', 'Statistiques', 'Conditions', 'Texte', 'Recherche', 'Dates et hasard'];

export const infoFonction = (nom: string) => FONCTIONS.find((x) => x.nom === nom.toUpperCase());

/** Fonctions dont le nom commence par le début tapé (aide pendant la frappe). */
export function propositions(debut: string): InfoFonction[] {
  const d = debut.toUpperCase();
  if (!d) return [];
  return FONCTIONS.filter((x) => x.nom.startsWith(d) && x.nom !== d).slice(0, 6);
}

/**
 * Où en est la frappe d'une formule, juste avant le curseur : nom de fonction en cours d'écriture (pour proposer la
 * suite), ou fonction dont on écrit les arguments (pour rappeler sa syntaxe).
 */
export function contexteFrappe(texte: string, curseur: number): { motEnCours: string | null; fonction: InfoFonction | null; argument: number } {
  if (!texte.startsWith('=')) return { motEnCours: null, fonction: null, argument: 0 };
  const avant = texte.slice(0, curseur);
  // Les textes entre guillemets ne comptent pas.
  let propre = '';
  let dansTexte = false;
  for (const c of avant) {
    if (c === '"') dansTexte = !dansTexte;
    propre += dansTexte ? ' ' : c;
  }
  const mot = /(?:^=|[(;+\-*/^&=<>:\s])([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ.]*)$/.exec(propre);
  // Une référence comme « B2 » n'est pas un début de nom de fonction.
  const motEnCours = mot && !dansTexte && !/^[A-Za-z]{1,2}\d/.test(mot[1]) ? mot[1] : null;
  // Fonction ouverte la plus proche du curseur.
  let profondeur = 0;
  let argument = 0;
  for (let i = propre.length - 1; i >= 0; i--) {
    const c = propre[i];
    if (c === ')') profondeur++;
    else if (c === ';' && profondeur === 0) argument++;
    else if (c === '(') {
      if (profondeur === 0) {
        const nom = /([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ.]*)$/.exec(propre.slice(0, i));
        return { motEnCours, fonction: nom ? (infoFonction(nom[1]) ?? null) : null, argument };
      }
      profondeur--;
    }
  }
  return { motEnCours, fonction: null, argument: 0 };
}

/** Un clic sur une cellule l'ajoute à la formule : juste après « = », « ( », « ; », un opérateur ou « : ». */
export function attendUneReference(texte: string, curseur: number): boolean {
  if (!texte.startsWith('=')) return false;
  const avant = texte.slice(0, curseur).replace(/\s+$/, '');
  if ((avant.match(/"/g)?.length ?? 0) % 2) return false;
  return /[=(;+\-*/^&<>:]$/.test(avant);
}

export type Notion = { titre: string; texte: string; exemple?: string };

export const NOTIONS: Notion[] = [
  {
    titre: 'Écrire une formule',
    texte:
      'Une formule commence par « = ». Elle peut utiliser des nombres, des cellules (B2), des opérateurs (+ − * / ^) et des fonctions. Entre les arguments d’une fonction, on écrit « ; ». La virgule sert aux nombres décimaux : 12,5.',
    exemple: '=B2*C2   =SOMME(B2:B9)   =ARRONDI(B2/3;2)',
  },
  {
    titre: 'Désigner les cellules à la souris',
    texte:
      'Pendant l’écriture d’une formule, juste après « = », « ( », « ; » ou un opérateur, un clic sur une cellule l’ajoute à la formule ; en faisant glisser, on ajoute une plage. Chaque cellule citée est encadrée d’une couleur.',
  },
  {
    titre: 'Plages de cellules',
    texte: 'B2:B9 désigne les cellules de B2 à B9. A1:C3 est un rectangle de 9 cellules. B:B désigne toute la colonne B.',
    exemple: '=MOYENNE(C2:C30)',
  },
  {
    titre: 'Recopier une formule',
    texte:
      'Le petit carré en bas à droite de la sélection (la poignée) recopie la cellule vers le bas ou vers la droite. Les références se décalent : =B2*C2 recopiée une ligne plus bas devient =B3*C3. Deux nombres qui se suivent (1 et 2) continuent la suite : 3, 4, 5…',
  },
  {
    titre: 'Références absolues : le « $ »',
    texte:
      'Un « $ » bloque la colonne ou la ligne pendant la recopie : =B2/$B$8 garde $B$8 sur chaque ligne. Pendant l’écriture, la touche F4 ajoute ou retire les « $ » de la référence sous le curseur.',
    exemple: '=B2/$B$8',
  },
  {
    titre: 'Autres feuilles',
    texte: 'Une cellule d’une autre feuille s’écrit avec le nom de la feuille et un point d’exclamation. Si le nom contient des espaces, il se met entre apostrophes.',
    exemple: "=Notes!B4   ='Relevé 1'!C2",
  },
  {
    titre: 'Comparer : tests et conditions',
    texte: 'Les tests utilisent = <> < > <= >=. Ils valent VRAI ou FAUX, et servent dans SI, ET, OU, NB.SI. Un texte s’écrit entre guillemets.',
    exemple: '=SI(B2>=10;"Admis";"Ajourné")',
  },
  {
    titre: 'Formats',
    texte:
      'Le format change l’affichage, pas la valeur : 0,15 s’affiche 15 % en pourcentage. Taper « 15 % », « 12 € » ou « 09/12/2026 » choisit le format tout seul. Une apostrophe au début (\'0612) garde le texte tel quel.',
  },
  {
    titre: 'Les erreurs',
    texte:
      '#DIV/0! : division par zéro (souvent une cellule vide). #VALEUR! : un calcul reçoit du texte. #NOM? : fonction inconnue ou formule mal écrite. #REF! : cellule ou feuille qui n’existe pas. #N/A : valeur introuvable (RECHERCHEV). #CIRC! : la formule utilise sa propre valeur. En choisissant la cellule, la barre de formule explique l’erreur et dit où elle est née.',
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
  },
];
