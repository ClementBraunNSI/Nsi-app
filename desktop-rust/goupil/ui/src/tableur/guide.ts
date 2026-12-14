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
  },
];
