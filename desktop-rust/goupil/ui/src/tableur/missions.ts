// Missions de Boulier : un contexte concret, un classeur de départ, des étapes et des critères vérifiés
// automatiquement. Chaque critère explique ce qui manque encore. Pour les formules, la vérification change des données
// en coulisses et recalcule : une formule juste par hasard (nombre recopié, « $ » oublié) est repérée.
// `corriger` applique une solution au classeur de départ : les tests vérifient qu'elle remplit tous les critères.
// Textes impersonnels (infinitif), comme sur le site.

import { lirePlage, textePlage } from './adresses';
import { arbreDe, Calcul } from './calcul';
import { ecrire, feuilleDepuis, identifiant, poserTableau, recopier, styler, type Classeur, type Feuille, type Format } from './classeur';
import { estErreur, type Valeur } from './format';
import { ErreurEcriture, fonctions, references, type Noeud } from './formules';
import { lignesMasquees, stylesConditionnels, trier } from './operations';

export type Niveau = 'Découverte' | 'Seconde' | 'PIX';
export type Critere = { texte: string; verifier: (c: Classeur, calcul: Calcul) => string | null };
export type Mission = {
  id: string;
  titre: string;
  niveau: Niveau;
  contexte: string;
  etapes: string[];
  indice: string;
  depart: () => Classeur;
  criteres: Critere[];
  corriger: (c: Classeur) => void;
};
export type Resultat = { texte: string; ok: boolean; message: string | null };

// --- Outils de vérification ------------------------------------------------------------------------------------------

const feuille = (c: Classeur): Feuille => c.feuilles[0];
const saisie = (c: Classeur, cle: string) => feuille(c).cellules[cle]?.s ?? '';
const val = (calcul: Calcul, cle: string): Valeur => calcul.valeurA(0, cle);
const proche = (v: Valeur, x: number) => typeof v === 'number' && Math.abs(v - x) < 1e-6 * Math.max(1, Math.abs(x));
const texte = (v: Valeur) => (typeof v === 'string' ? v.trim() : '');

function arbre(c: Classeur, cle: string): Noeud | null {
  const s = saisie(c, cle);
  if (!s.startsWith('=') || s.length < 2) return null;
  const a = arbreDe(s);
  return a instanceof ErreurEcriture ? null : a;
}

/** Calcul du classeur après quelques changements de saisies : le classeur de l'élève n'est pas touché. */
function avec(c: Classeur, changements: Record<string, string | number>): Calcul {
  const copie = structuredClone(c);
  for (const [cle, x] of Object.entries(changements)) ecrire(copie.feuilles[0], cle, typeof x === 'number' ? String(x).replace('.', ',') : x);
  return new Calcul(copie);
}

/** Plages citées par la formule, sans les « $ » : ['B2:B7', 'C1']. */
function plagesCitees(a: Noeud): string[] {
  return references(a).map((r) =>
    r.t === 'ref' ? textePlage({ col1: r.ref.col, ligne1: r.ref.ligne, col2: r.ref.col, ligne2: r.ref.ligne }) : textePlage({ col1: r.debut.col, ligne1: r.debut.ligne, col2: r.fin.col, ligne2: r.fin.ligne }),
  );
}

const cles = (plage: string) => {
  const r = lirePlage(plage)!;
  const liste: string[] = [];
  for (let l = r.ligne1; l <= r.ligne2; l++) for (let col = r.col1; col <= r.col2; col++) liste.push(textePlage({ col1: col, ligne1: l, col2: col, ligne2: l }));
  return liste;
};

/** Première cellule de la liste qui n'a pas de formule. */
const sansFormule = (c: Classeur, liste: string[]) => liste.find((cle) => !arbre(c, cle));

/** Première cellule dont la formule n'utilise pas la fonction. */
const sansFonction = (c: Classeur, liste: string[], nom: string) => liste.find((cle) => !fonctions(arbre(c, cle) ?? { t: 'nombre', v: 0 }).includes(nom));

const erreurDe = (v: Valeur, cle: string) => (estErreur(v) ? `${cle} affiche ${v.erreur} : ${v.explication}` : null);

const formatDe = (c: Classeur, cle: string): Format | undefined => feuille(c).cellules[cle]?.st?.format;

function classeurDe(nom: string, contenu: Record<string, string | number>, largeurs: Record<number, number> = {}): Classeur {
  return { feuilles: [feuilleDepuis(nom, contenu, largeurs)], active: 0 };
}

function grasLigne(f: Feuille, plage: string) {
  styler(f, lirePlage(plage)!, (st) => ({ ...st, gras: true }));
}

// --- Données des missions ----------------------------------------------------------------------------------------

const ARTICLES: Array<[string, number]> = [
  ['Pain de campagne', 3.2],
  ['Fromage', 5.8],
  ['Tomates', 2.45],
  ['Jus de pomme', 2.9],
  ['Chips', 1.75],
  ['Fraises', 4.5],
];

const ELEVES = ['Inès', 'Hugo', 'Lina', 'Noah', 'Jade', 'Malo'];
const NOTES = [
  [12, 14.5, 11],
  [8, 9.5, 13],
  [16, 15, 17.5],
  [10.5, 7, 9],
  [14, 12, 15.5],
  [9, 11.5, 10],
];

const MATERIEL: Array<[string, number, number]> = [
  ['Carte mémoire 64 Go', 12.9, 4],
  ['Batterie de rechange', 24.5, 2],
  ['Trépied', 31, 1],
  ['Chiffon microfibre', 2.4, 6],
  ['Sac de transport', 18.75, 2],
  ['Télécommande', 9.9, 1],
  ['Réflecteur pliable', 15, 1],
  ['Tirages photo (lot)', 0.18, 120],
];

const DEPENSES: Array<[string, number]> = [
  ['Car', 650],
  ['Entrées du musée', 420],
  ['Repas', 336],
  ['Guide', 120],
  ['Assurance', 56],
];

const ROBOTIQUE: Array<[string, number]> = [
  ['Équipe Ada', 62],
  ['Équipe Babbage', 48],
  ['Équipe Curie', 50],
  ['Équipe Dijkstra', 35],
  ['Équipe Euler', 71],
  ['Équipe Fibonacci', 49],
  ['Équipe Gauss', 55],
  ['Équipe Hopper', 18],
];

const SPORTS = ['Basket', 'Badminton', 'Escalade', 'Volley'];
const INSCRITS: Array<[string, string, string]> = [
  ['Adam', '2nde 1', 'Basket'],
  ['Alice', '2nde 3', 'Escalade'],
  ['Bilal', '2nde 2', 'Badminton'],
  ['Chloé', '2nde 1', 'Volley'],
  ['Camille', '2nde 4', 'Basket'],
  ['Diego', '2nde 2', 'Escalade'],
  ['Emma', '2nde 3', 'Badminton'],
  ['Farah', '2nde 1', 'Basket'],
  ['Gabriel', '2nde 4', 'Volley'],
  ['Hana', '2nde 2', 'Escalade'],
  ['Ilyes', '2nde 3', 'Basket'],
  ['Jeanne', '2nde 1', 'Badminton'],
  ['Kenzo', '2nde 4', 'Escalade'],
  ['Léa', '2nde 2', 'Basket'],
  ['Mathis', '2nde 3', 'Volley'],
  ['Nina', '2nde 4', 'Escalade'],
  ['Oscar', '2nde 1', 'Badminton'],
  ['Romane', '2nde 2', 'Basket'],
  ['Sacha', '2nde 3', 'Escalade'],
  ['Yasmine', '2nde 4', 'Volley'],
];

const TEMPERATURES = [4.5, 7, 12.5, 18, 26.5, 28, 21, 15.5, 3, -1.5, 9, 27.5, 30, 13];

const EQUIPES: Array<[string, string, number, number]> = [
  ['Les Renards', 'Mixte', 4, 13],
  ['Les Hiboux', 'Filles', 5, 16],
  ['Les Loutres', 'Garçons', 3, 10],
  ['Les Lynx', 'Mixte', 5, 15],
  ['Les Castors', 'Garçons', 4, 13],
  ['Les Belettes', 'Filles', 2, 7],
  ['Les Blaireaux', 'Mixte', 3, 11],
  ['Les Martres', 'Garçons', 5, 16],
  ['Les Hérissons', 'Mixte', 4, 14],
  ['Les Fouines', 'Filles', 3, 10],
];

const TRANSPORTS: Array<[string, number]> = [
  ['À pied', 7],
  ['Vélo', 4],
  ['Bus', 11],
  ['Voiture', 5],
  ['Train', 3],
];

/** Extrait fictif, construit comme les inventaires d'arbres publiés en données ouvertes par les villes. */
const ESPECES = ['Platane', 'Tilleul', 'Marronnier', 'Érable', 'Chêne', 'Bouleau', 'Cerisier du Japon'];
const QUARTIERS = ['Nord', 'Centre', 'Gare', 'Lac'];
export const ARBRES: Array<[string, string, number, number, string, number]> = (() => {
  let graine = 7;
  const hasard = () => {
    graine = (graine * 1103515245 + 12345) % 2147483648;
    return graine / 2147483648;
  };
  const liste: Array<[string, string, number, number, string, number]> = [];
  for (let i = 0; i < 30; i++) {
    const espece = ESPECES[Math.floor(hasard() * ESPECES.length)];
    const hauteur = Math.round((4 + hasard() * 24) * 2) / 2;
    const circonference = Math.round(30 + hauteur * 9 + hasard() * 60);
    liste.push([`A${String(101 + i)}`, espece, hauteur, circonference, QUARTIERS[Math.floor(hasard() * QUARTIERS.length)], 1950 + Math.floor(hasard() * 70)]);
  }
  return liste;
})();

const VOYAGE: Array<[string, number]> = [
  ['Transport (Eurostar)', 3360],
  ['Hébergement', 2240],
  ['Visites', 896],
  ['Repas', 1120],
  ['Assurance', 224],
];

// --- Les missions ------------------------------------------------------------------------------------------------

export const MISSIONS: Mission[] = [
  {
    id: 'pique-nique',
    titre: 'La liste du pique-nique',
    niveau: 'Découverte',
    contexte: 'Le club nature organise un pique-nique. Avant les courses, la liste des articles et de leur prix est à mettre au propre dans un tableau.',
    etapes: [
      'Écrire « Article » en A1 et « Prix » en B1.',
      'Remplir au moins cinq articles en dessous, de A2 à A6, avec leur prix en B2 à B6 (un nombre, par exemple 3,20).',
      'Mettre les deux en-têtes en gras.',
      'Élargir la colonne A (glisser le bord droit de son en-tête) pour lire les articles en entier.',
    ],
    indice: 'Un prix s’écrit avec une virgule : 3,20. Écrit « 3.20 € » ou « trois euros », ce n’est plus un nombre que le tableur peut additionner.',
    depart: () => classeurDe('Courses', {}),
    criteres: [
      {
        texte: 'En-têtes « Article » en A1 et « Prix » en B1',
        verifier: (c, k) =>
          texte(val(k, 'A1')).toLowerCase() !== 'article' ? 'A1 doit contenir « Article ».' : texte(val(k, 'B1')).toLowerCase() !== 'prix' ? 'B1 doit contenir « Prix ».' : null,
      },
      {
        texte: 'Cinq articles avec leur prix (A2 à B6)',
        verifier: (c, k) => {
          for (let l = 2; l <= 6; l++) {
            if (!texte(val(k, `A${l}`))) return `A${l} est vide : écrire le nom d’un article.`;
            if (typeof val(k, `B${l}`) !== 'number') return `B${l} ne contient pas un nombre : écrire le prix sans « € », avec une virgule (3,20).`;
          }
          return null;
        },
      },
      {
        texte: 'En-têtes en gras',
        verifier: (c) => (['A1', 'B1'].find((cle) => !feuille(c).cellules[cle]?.st?.gras) ? `${['A1', 'B1'].find((cle) => !feuille(c).cellules[cle]?.st?.gras)} n’est pas en gras (bouton G ou Ctrl+B).` : null),
      },
      {
        texte: 'Colonne A assez large',
        verifier: (c, k) => {
          const largeur = feuille(c).largeurs[0] ?? 96;
          const plusLong = Math.max(...[2, 3, 4, 5, 6].map((l) => texte(val(k, `A${l}`)).length));
          return largeur < Math.max(110, plusLong * 7.2) ? 'Certains articles sont coupés : élargir la colonne A en glissant le bord droit de son en-tête.' : null;
        },
      },
    ],
    corriger: (c) => {
      const f = feuille(c);
      poserTableau(f, 'A1', [['Article', 'Prix'], ...ARTICLES.slice(0, 5)]);
      grasLigne(f, 'A1:B1');
      f.largeurs[0] = 150;
    },
  },
  {
    id: 'total-courses',
    titre: 'Le total des courses',
    niveau: 'Découverte',
    contexte: 'La liste est prête. Le trésorier du club veut connaître le total, et le voir mis à jour si un prix change.',
    etapes: [
      'En B8, calculer le total avec la fonction SOMME, sur les prix de B2 à B7.',
      'Vérifier : changer un prix, le total doit changer tout seul.',
      'Afficher les prix et le total au format Euros (liste « Format » de la barre d’outils).',
    ],
    indice: 'Une formule commence par « = ». Taper =SOMME( puis sélectionner les prix à la souris, fermer la parenthèse et valider avec Entrée.',
    depart: () => {
      const c = classeurDe('Courses', { A1: 'Article', B1: 'Prix', A8: 'Total' }, { 0: 150 });
      poserTableau(feuille(c), 'A2', ARTICLES);
      grasLigne(feuille(c), 'A1:B1');
      grasLigne(feuille(c), 'A8');
      return c;
    },
    criteres: [
      { texte: 'Une formule en B8', verifier: (c) => (arbre(c, 'B8') ? null : saisie(c, 'B8') ? 'B8 contient une valeur tapée, pas une formule : une formule commence par « = ».' : 'B8 est vide.') },
      { texte: 'La fonction SOMME', verifier: (c) => (sansFonction(c, ['B8'], 'SOMME') ? 'La formule de B8 n’utilise pas SOMME : =SOMME(B2:B7).' : null) },
      {
        texte: 'Tous les prix, de B2 à B7',
        verifier: (c, k) => {
          if (!proche(val(k, 'B8'), ARTICLES.reduce((s, [, p]) => s + p, 0))) return erreurDe(val(k, 'B8'), 'B8') ?? 'Le total ne compte pas tous les prix : la plage va de B2 à B7.';
          const apres = avec(c, { B4: 100 });
          return proche(val(apres, 'B8'), ARTICLES.reduce((s, [, p], i) => s + (i === 2 ? 100 : p), 0)) ? null : 'Le total ne suit pas les prix : il doit être calculé à partir des cellules.';
        },
      },
      {
        texte: 'Prix et total en euros',
        verifier: (c) => {
          const cle = ['B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'].find((x) => formatDe(c, x) !== 'euro');
          return cle ? `${cle} n’est pas au format Euros : sélectionner B2:B8, puis Format → Euros.` : null;
        },
      },
    ],
    corriger: (c) => {
      ecrire(feuille(c), 'B8', '=SOMME(B2:B7)');
      styler(feuille(c), lirePlage('B2:B8')!, (st) => ({ ...st, format: 'euro' }));
    },
  },
  {
    id: 'notes-trimestre',
    titre: 'Les notes du trimestre',
    niveau: 'Découverte',
    contexte: 'Le délégué de classe prépare le bilan d’un groupe de travail : la moyenne de chacun, puis la meilleure et la plus basse.',
    etapes: [
      'En E2, calculer la moyenne d’Inès avec MOYENNE, sur ses trois notes.',
      'Recopier la formule jusqu’à E7 avec la poignée (le petit carré en bas à droite de la cellule).',
      'Afficher les moyennes avec une seule décimale (boutons des décimales).',
      'En E9, la meilleure moyenne (MAX) ; en E10, la plus basse (MIN).',
    ],
    indice: 'Après recopie, la formule de E3 doit porter sur la ligne 3 : =MOYENNE(B3:D3). C’est le rôle des références relatives.',
    depart: () => {
      const c = classeurDe('Notes', { A1: 'Élève', B1: 'Contrôle 1', C1: 'Contrôle 2', D1: 'Contrôle 3', E1: 'Moyenne', D9: 'Meilleure', D10: 'Plus basse' });
      poserTableau(feuille(c), 'A2', ELEVES.map((nom, i) => [nom, ...NOTES[i]]));
      grasLigne(feuille(c), 'A1:E1');
      return c;
    },
    criteres: [
      {
        texte: 'Une moyenne par élève, de E2 à E7',
        verifier: (c, k) => {
          const liste = cles('E2:E7');
          const manque = sansFormule(c, liste);
          if (manque) return `${manque} n’a pas de formule : recopier E2 jusqu’à E7.`;
          const sans = sansFonction(c, liste, 'MOYENNE');
          if (sans) return `La formule de ${sans} n’utilise pas MOYENNE.`;
          for (let i = 0; i < 6; i++) {
            const attendu = NOTES[i].reduce((s, x) => s + x, 0) / 3;
            if (!proche(val(k, `E${i + 2}`), attendu)) return erreurDe(val(k, `E${i + 2}`), `E${i + 2}`) ?? `E${i + 2} ne donne pas la moyenne de ${ELEVES[i]} : la formule doit porter sur B${i + 2}:D${i + 2}.`;
          }
          return null;
        },
      },
      {
        texte: 'Une seule décimale',
        verifier: (c) => {
          const cle = cles('E2:E7').find((x) => feuille(c).cellules[x]?.st?.decimales !== 1);
          return cle ? `${cle} n’est pas affichée avec une décimale : sélectionner E2:E7 et utiliser les boutons des décimales.` : null;
        },
      },
      {
        texte: 'Meilleure moyenne en E9 (MAX)',
        verifier: (c, k) => {
          if (sansFonction(c, ['E9'], 'MAX')) return 'E9 doit utiliser MAX sur les moyennes : =MAX(E2:E7).';
          const apres = avec(c, { B3: 20, C3: 20, D3: 20 });
          return proche(val(apres, 'E9'), 20) ? null : erreurDe(val(k, 'E9'), 'E9') ?? 'E9 doit porter sur les moyennes de E2 à E7.';
        },
      },
      {
        texte: 'Plus basse moyenne en E10 (MIN)',
        verifier: (c, k) => {
          if (sansFonction(c, ['E10'], 'MIN')) return 'E10 doit utiliser MIN sur les moyennes : =MIN(E2:E7).';
          const apres = avec(c, { B7: 0, C7: 0, D7: 0 });
          return proche(val(apres, 'E10'), 0) ? null : erreurDe(val(k, 'E10'), 'E10') ?? 'E10 doit porter sur les moyennes de E2 à E7.';
        },
      },
    ],
    corriger: (c) => {
      const f = feuille(c);
      ecrire(f, 'E2', '=MOYENNE(B2:D2)');
      recopier(f, lirePlage('E2')!, lirePlage('E2:E7')!);
      styler(f, lirePlage('E2:E7')!, (st) => ({ ...st, decimales: 1 }));
      ecrire(f, 'E9', '=MAX(E2:E7)');
      ecrire(f, 'E10', '=MIN(E2:E7)');
    },
  },
  {
    id: 'devis-photo',
    titre: 'Le devis du club photo',
    niveau: 'Seconde',
    contexte: 'Le club photo commande du matériel. Le devis calcule le prix de chaque ligne (prix unitaire × quantité), puis le total de la commande.',
    etapes: [
      'En D2, multiplier le prix unitaire par la quantité : =B2*C2.',
      'Recopier D2 jusqu’à D9 avec la poignée, ou par un double-clic sur la poignée.',
      'En D10, le total de la commande avec SOMME.',
      'Afficher les colonnes B et D au format Euros.',
    ],
    indice: 'En cliquant sur une cellule pendant l’écriture d’une formule, son adresse s’ajoute à la formule : taper =, cliquer sur B2, taper *, cliquer sur C2.',
    depart: () => {
      const c = classeurDe('Devis', { A1: 'Article', B1: 'Prix unitaire', C1: 'Quantité', D1: 'Prix total', A10: 'Total de la commande' }, { 0: 180, 1: 110 });
      poserTableau(feuille(c), 'A2', MATERIEL);
      grasLigne(feuille(c), 'A1:D1');
      grasLigne(feuille(c), 'A10');
      return c;
    },
    criteres: [
      {
        texte: 'Un prix total par ligne, de D2 à D9',
        verifier: (c, k) => {
          const liste = cles('D2:D9');
          const manque = sansFormule(c, liste);
          if (manque) return `${manque} n’a pas de formule.`;
          for (let i = 0; i < MATERIEL.length; i++) {
            const cle = `D${i + 2}`;
            if (!proche(val(k, cle), MATERIEL[i][1] * MATERIEL[i][2])) return erreurDe(val(k, cle), cle) ?? `${cle} ne vaut pas B${i + 2} × C${i + 2}.`;
          }
          const apres = avec(c, { C5: 10 });
          return proche(val(apres, 'D5'), MATERIEL[3][1] * 10) ? null : 'D5 ne suit pas la quantité de C5 : la formule doit utiliser les cellules de sa ligne.';
        },
      },
      {
        texte: 'Total de la commande en D10 (SOMME)',
        verifier: (c, k) => {
          if (sansFonction(c, ['D10'], 'SOMME')) return 'D10 doit utiliser SOMME : =SOMME(D2:D9).';
          const total = MATERIEL.reduce((s, [, p, q]) => s + p * q, 0);
          if (!proche(val(k, 'D10'), total)) return erreurDe(val(k, 'D10'), 'D10') ?? 'Le total doit compter toutes les lignes, de D2 à D9.';
          return null;
        },
      },
      {
        texte: 'Prix en euros (colonnes B et D)',
        verifier: (c) => {
          const cle = [...cles('B2:B9'), ...cles('D2:D10')].find((x) => formatDe(c, x) !== 'euro');
          return cle ? `${cle} n’est pas au format Euros.` : null;
        },
      },
    ],
    corriger: (c) => {
      const f = feuille(c);
      ecrire(f, 'D2', '=B2*C2');
      recopier(f, lirePlage('D2')!, lirePlage('D2:D9')!);
      ecrire(f, 'D10', '=SOMME(D2:D9)');
      for (const p of ['B2:B9', 'D2:D10']) styler(f, lirePlage(p)!, (st) => ({ ...st, format: 'euro' }));
    },
  },
  {
    id: 'budget-sortie',
    titre: 'Le budget de la sortie',
    niveau: 'Seconde',
    contexte: 'Une sortie au musée se prépare. Chaque dépense est partagée entre les élèves, dont le nombre est en B1 et peut encore changer.',
    etapes: [
      'En C4, diviser le montant du car par le nombre d’élèves : =B4/$B$1.',
      'Recopier C4 jusqu’à C8. Grâce aux « $ », toutes les formules gardent B1.',
      'En B9, le total des dépenses ; en C9, la part totale de chaque élève.',
      'Afficher la colonne C au format Euros.',
      'Essayer : changer le nombre d’élèves en B1, toute la colonne C doit suivre.',
    ],
    indice: 'Sans « $ », la recopie décale aussi B1 : C5 diviserait par B2, une cellule vide (#DIV/0!). Pendant l’écriture, la touche F4 ajoute les « $ » à la référence.',
    depart: () => {
      const c = classeurDe('Sortie', { A1: 'Nombre d’élèves', B1: 28, A3: 'Dépense', B3: 'Montant', C3: 'Par élève', A9: 'Total' }, { 0: 150 });
      poserTableau(feuille(c), 'A4', DEPENSES);
      grasLigne(feuille(c), 'A3:C3');
      grasLigne(feuille(c), 'A9');
      styler(feuille(c), lirePlage('B4:B9')!, (st) => ({ ...st, format: 'euro' }));
      return c;
    },
    criteres: [
      {
        texte: 'Part de chaque dépense par élève, de C4 à C8',
        verifier: (c, k) => {
          const liste = cles('C4:C8');
          const manque = sansFormule(c, liste);
          if (manque) return `${manque} n’a pas de formule.`;
          for (let i = 0; i < DEPENSES.length; i++) {
            const cle = `C${i + 4}`;
            if (!proche(val(k, cle), DEPENSES[i][1] / 28)) return erreurDe(val(k, cle), cle) ?? `${cle} doit diviser B${i + 4} par le nombre d’élèves (B1).`;
          }
          return null;
        },
      },
      {
        texte: 'Le nombre d’élèves en référence absolue ($B$1)',
        verifier: (c) => {
          const apres = avec(c, { B1: 32 });
          for (let i = 0; i < DEPENSES.length; i++) {
            const cle = `C${i + 4}`;
            if (!proche(val(apres, cle), DEPENSES[i][1] / 32)) return `Avec 32 élèves en B1, ${cle} ne change pas comme il faut : la formule doit utiliser $B$1.`;
          }
          return null;
        },
      },
      {
        texte: 'Totaux en B9 et C9',
        verifier: (c, k) => {
          const total = DEPENSES.reduce((s, [, m]) => s + m, 0);
          if (!arbre(c, 'B9') || !proche(val(k, 'B9'), total)) return erreurDe(val(k, 'B9'), 'B9') ?? 'B9 doit calculer le total des dépenses : =SOMME(B4:B8).';
          if (!arbre(c, 'C9') || !proche(val(k, 'C9'), total / 28)) return erreurDe(val(k, 'C9'), 'C9') ?? 'C9 doit donner la part totale d’un élève (somme de la colonne C).';
          const apres = avec(c, { B5: 0 });
          return proche(val(apres, 'B9'), total - 420) ? null : 'Le total B9 ne suit pas les montants.';
        },
      },
      {
        texte: 'Parts en euros',
        verifier: (c) => {
          const cle = cles('C4:C9').find((x) => formatDe(c, x) !== 'euro');
          return cle ? `${cle} n’est pas au format Euros.` : null;
        },
      },
    ],
    corriger: (c) => {
      const f = feuille(c);
      ecrire(f, 'C4', '=B4/$B$1');
      recopier(f, lirePlage('C4')!, lirePlage('C4:C8')!);
      ecrire(f, 'B9', '=SOMME(B4:B8)');
      ecrire(f, 'C9', '=SOMME(C4:C8)');
      styler(f, lirePlage('C4:C9')!, (st) => ({ ...st, format: 'euro' }));
    },
  },
  {
    id: 'badges-robotique',
    titre: 'Les badges du club robotique',
    niveau: 'Seconde',
    contexte: 'À la fin du défi, une équipe obtient le badge si elle a au moins 50 points. Le tableau doit l’afficher tout seul.',
    etapes: [
      'En C2, écrire une formule avec SI : « Badge obtenu » si B2 vaut au moins 50, sinon « Encore un effort ».',
      'Recopier la formule jusqu’à C9.',
      'Vérifier l’équipe Curie (50 points pile) : elle a le badge.',
    ],
    indice: '=SI(B2>=50;"Badge obtenu";"Encore un effort"). Les textes s’écrivent entre guillemets, les trois parties sont séparées par « ; ».',
    depart: () => {
      const c = classeurDe('Badges', { A1: 'Équipe', B1: 'Points', C1: 'Résultat' }, { 0: 150, 2: 150 });
      poserTableau(feuille(c), 'A2', ROBOTIQUE);
      grasLigne(feuille(c), 'A1:C1');
      return c;
    },
    criteres: [
      {
        texte: 'Une formule SI de C2 à C9',
        verifier: (c) => {
          const liste = cles('C2:C9');
          const manque = sansFormule(c, liste);
          if (manque) return `${manque} n’a pas de formule.`;
          const sans = sansFonction(c, liste, 'SI');
          return sans ? `La formule de ${sans} n’utilise pas SI.` : null;
        },
      },
      {
        texte: 'Les bons textes pour chaque équipe',
        verifier: (c, k) => {
          for (let i = 0; i < ROBOTIQUE.length; i++) {
            const attendu = ROBOTIQUE[i][1] >= 50 ? 'Badge obtenu' : 'Encore un effort';
            const v = val(k, `C${i + 2}`);
            if (texte(v) !== attendu) return erreurDe(v, `C${i + 2}`) ?? `C${i + 2} affiche « ${texte(v) || String(v ?? '')} » au lieu de « ${attendu} » (${ROBOTIQUE[i][1]} points).`;
          }
          return null;
        },
      },
      {
        texte: 'Exactement 50 points suffisent',
        verifier: (c) => {
          const a = avec(c, { B5: 50, B6: 49.5 });
          if (texte(val(a, 'C5')) !== 'Badge obtenu') return 'Avec 50 points, le badge doit être obtenu : utiliser >= (supérieur ou égal) et non >.';
          if (texte(val(a, 'C6')) !== 'Encore un effort') return 'Avec 49,5 points, pas de badge.';
          return null;
        },
      },
    ],
    corriger: (c) => {
      ecrire(feuille(c), 'C2', '=SI(B2>=50;"Badge obtenu";"Encore un effort")');
      recopier(feuille(c), lirePlage('C2')!, lirePlage('C2:C9')!);
    },
  },
  {
    id: 'inscriptions-as',
    titre: 'Les inscriptions à l’AS',
    niveau: 'Seconde',
    contexte: 'L’association sportive a reçu vingt inscriptions. Le professeur d’EPS demande combien d’élèves ont choisi chaque sport.',
    etapes: [
      'En F2, compter les inscrits au basket avec NB.SI : =NB.SI($C$2:$C$21;E2).',
      'Recopier la formule jusqu’à F5 pour les autres sports.',
      'En F6, le total des inscrits avec SOMME : il doit valoir 20.',
    ],
    indice: 'NB.SI(plage ; critère) compte les cellules de la plage égales au critère. La plage reste la même pour chaque sport : elle s’écrit avec des « $ ».',
    depart: () => {
      const c = classeurDe('Inscriptions', { A1: 'Nom', B1: 'Classe', C1: 'Sport', E1: 'Sport', F1: 'Inscrits', E6: 'Total' });
      poserTableau(feuille(c), 'A2', INSCRITS);
      poserTableau(feuille(c), 'E2', SPORTS.map((s) => [s]));
      grasLigne(feuille(c), 'A1:F1');
      grasLigne(feuille(c), 'E6');
      return c;
    },
    criteres: [
      {
        texte: 'NB.SI pour chaque sport, de F2 à F5',
        verifier: (c, k) => {
          const liste = cles('F2:F5');
          const sans = sansFonction(c, liste, 'NB.SI');
          if (sans) return `La formule de ${sans} doit utiliser NB.SI.`;
          for (let i = 0; i < SPORTS.length; i++) {
            const attendu = INSCRITS.filter((x) => x[2] === SPORTS[i]).length;
            if (!proche(val(k, `F${i + 2}`), attendu)) return erreurDe(val(k, `F${i + 2}`), `F${i + 2}`) ?? `F${i + 2} doit compter les inscrits en ${SPORTS[i]} (la plage va de C2 à C21).`;
          }
          return null;
        },
      },
      {
        texte: 'Les comptes suivent la liste',
        verifier: (c) => {
          const a = avec(c, { C2: 'Volley', E3: 'Escalade', E4: 'Badminton' });
          const compte = (sport: string) => INSCRITS.filter((x, i) => (i === 0 ? 'Volley' : x[2]) === sport).length;
          if (!proche(val(a, 'F2'), compte('Basket')) || !proche(val(a, 'F5'), compte('Volley'))) return 'Les comptes ne suivent pas les inscriptions : le critère doit être la cellule du sport (E2), pas un nombre tapé.';
          if (!proche(val(a, 'F3'), compte('Escalade'))) return 'Les comptes doivent utiliser le nom du sport écrit en colonne E.';
          return null;
        },
      },
      {
        texte: 'Total de 20 inscrits en F6',
        verifier: (c, k) => (arbre(c, 'F6') && proche(val(k, 'F6'), 20) ? null : erreurDe(val(k, 'F6'), 'F6') ?? 'F6 doit additionner F2 à F5 et donner 20.'),
      },
    ],
    corriger: (c) => {
      ecrire(feuille(c), 'F2', '=NB.SI($C$2:$C$21;E2)');
      recopier(feuille(c), lirePlage('F2')!, lirePlage('F2:F5')!);
      ecrire(feuille(c), 'F6', '=SOMME(F2:F5)');
    },
  },
  {
    id: 'station-meteo',
    titre: 'La station météo du lycée',
    niveau: 'Seconde',
    contexte: 'La station météo du lycée relève la température chaque jour à midi. Les fortes chaleurs et le froid doivent sauter aux yeux, même quand de nouvelles mesures arrivent.',
    etapes: [
      'Sélectionner les températures (B2:B15), puis ouvrir « Mise en forme ».',
      'Ajouter une règle : valeur supérieure à 25, en rouge clair.',
      'Ajouter une seconde règle : valeur inférieure à 5, en bleu clair.',
      'Changer une température pour voir la couleur suivre.',
    ],
    indice: 'Une mise en forme conditionnelle s’applique à une plage ; la couleur dépend de la valeur et change avec elle, contrairement à une couleur de fond posée à la main.',
    depart: () => {
      const c = classeurDe('Relevés', { A1: 'Jour', B1: 'Température (°C)' }, { 1: 140 });
      poserTableau(feuille(c), 'A2', TEMPERATURES.map((t, i) => [`Jour ${i + 1}`, t]));
      grasLigne(feuille(c), 'A1:B1');
      return c;
    },
    criteres: [
      {
        texte: 'Plus de 25 °C mis en évidence',
        verifier: (c) => {
          const k = avec(c, { B2: 31, B9: 26 });
          const styles = stylesConditionnels(feuille(c), 0, k);
          if (!feuille(c).regles.length) return 'Aucune règle de mise en forme conditionnelle : bouton « Mise en forme ».';
          if (!styles.get('B2')?.fond || !styles.get('B9')?.fond) return 'Les températures au-dessus de 25 °C (sur toute la plage B2:B15) doivent prendre une couleur de fond.';
          return null;
        },
      },
      {
        texte: 'Moins de 5 °C mis en évidence, d’une autre couleur',
        verifier: (c) => {
          const k = avec(c, { B2: 31, B3: 2, B14: -3 });
          const styles = stylesConditionnels(feuille(c), 0, k);
          const froid = styles.get('B3');
          if (!froid?.fond || !styles.get('B14')?.fond) return 'Les températures sous 5 °C (sur toute la plage B2:B15) doivent aussi prendre une couleur de fond.';
          if (froid.fond === styles.get('B2')?.fond) return 'Le froid et la chaleur ont la même couleur : choisir une couleur différente pour chaque règle.';
          return null;
        },
      },
      {
        texte: 'Les températures douces restent sans couleur',
        verifier: (c) => {
          const k = avec(c, { B4: 15, B5: 5, B6: 25 });
          const styles = stylesConditionnels(feuille(c), 0, k);
          const colore = ['B4', 'B5', 'B6'].find((x) => styles.get(x)?.fond);
          return colore ? `${colore} (${colore === 'B4' ? 15 : colore === 'B5' ? 5 : 25} °C) ne devrait pas être colorée : vérifier les seuils des règles.` : null;
        },
      },
    ],
    corriger: (c) => {
      feuille(c).regles.push(
        { id: 'r1', plage: 'B2:B15', condition: 'sup', valeur: '25', style: { fond: '#fee2e2', couleur: '#991b1b' } },
        { id: 'r2', plage: 'B2:B15', condition: 'inf', valeur: '5', style: { fond: '#dbeafe', couleur: '#1e40af' } },
      );
    },
  },
  {
    id: 'tournoi',
    titre: 'Le classement du tournoi',
    niveau: 'Seconde',
    contexte: 'Le tournoi de futsal est fini. Le classement doit aller du premier au dernier, puis seules les équipes mixtes sont affichées pour la remise de leur coupe.',
    etapes: [
      'Trier le tableau par points, du plus grand au plus petit ; en cas d’égalité, par victoires (bouton « Trier… »).',
      'Poser un filtre sur le tableau (bouton « Filtre »).',
      'Avec la flèche de la colonne Catégorie, n’afficher que les équipes « Mixte ».',
    ],
    indice: 'Trier une seule colonne mélangerait les équipes et leurs points : toujours trier le tableau entier. Le filtre masque des lignes sans les supprimer.',
    depart: () => {
      const c = classeurDe('Tournoi', { A1: 'Équipe', B1: 'Catégorie', C1: 'Victoires', D1: 'Points' }, { 0: 140 });
      poserTableau(feuille(c), 'A2', EQUIPES);
      grasLigne(feuille(c), 'A1:D1');
      return c;
    },
    criteres: [
      {
        texte: 'Chaque équipe garde ses résultats',
        verifier: (c, k) => {
          const vues = new Set<string>();
          for (let l = 2; l <= 11; l++) vues.add([val(k, `A${l}`), val(k, `B${l}`), val(k, `C${l}`), val(k, `D${l}`)].join('|'));
          const ok = EQUIPES.every((e) => vues.has(e.join('|')));
          return ok ? null : 'Des équipes ont perdu leurs résultats : une seule colonne a été triée. Ctrl+Z, puis trier le tableau entier (A1:D11).';
        },
      },
      {
        texte: 'Tri par points décroissants, puis par victoires',
        verifier: (c, k) => {
          for (let l = 2; l < 11; l++) {
            const p1 = val(k, `D${l}`) as number;
            const p2 = val(k, `D${l + 1}`) as number;
            if (p1 < p2) return `Ligne ${l + 1} : ${String(val(k, `A${l + 1}`))} a plus de points que l’équipe au-dessus. Trier par points, du plus grand au plus petit.`;
            if (p1 === p2 && (val(k, `C${l}`) as number) < (val(k, `C${l + 1}`) as number)) return `${String(val(k, `A${l}`))} et ${String(val(k, `A${l + 1}`))} ont autant de points : ajouter un second critère de tri, les victoires.`;
          }
          return null;
        },
      },
      {
        texte: 'Seules les équipes mixtes sont affichées',
        verifier: (c, k) => {
          if (!feuille(c).filtre) return 'Aucun filtre sur la feuille : bouton « Filtre ».';
          const masquees = lignesMasquees(feuille(c), 0, k);
          for (let l = 1; l <= 10; l++) {
            const mixte = texte(val(k, `B${l + 1}`)) === 'Mixte';
            if (mixte === masquees.has(l)) return mixte ? `${String(val(k, `A${l + 1}`))} (mixte) est masquée.` : `${String(val(k, `A${l + 1}`))} (${texte(val(k, `B${l + 1}`))}) est encore affichée : décocher les autres catégories.`;
          }
          return null;
        },
      },
    ],
    corriger: (c) => {
      const f = feuille(c);
      trier(f, 0, new Calcul(c), lirePlage('A1:D11')!, [{ col: 3, croissant: false }, { col: 2, croissant: false }], true);
      f.filtre = { plage: 'A1:D11', masques: { 1: ['Filles', 'Garçons'] } };
    },
  },
  {
    id: 'sondage-transport',
    titre: 'Le sondage de la classe',
    niveau: 'Seconde',
    contexte: 'Pour un exposé sur la mobilité, la classe a été interrogée sur son moyen de transport. Un graphique en secteurs montre la part de chaque réponse.',
    etapes: [
      'En B7, le nombre total de réponses avec SOMME.',
      'Sélectionner A1:B6 (moyens de transport et nombres, sans le total).',
      'Insérer un graphique en secteurs (bouton « Graphique »), avec le titre « Moyens de transport de la classe ».',
    ],
    indice: 'Le total ne doit pas faire partie des données du graphique : il deviendrait un secteur à lui seul, la moitié du disque.',
    depart: () => {
      const c = classeurDe('Sondage', { A1: 'Transport', B1: 'Élèves', A7: 'Total' }, { 0: 120 });
      poserTableau(feuille(c), 'A2', TRANSPORTS);
      grasLigne(feuille(c), 'A1:B1');
      grasLigne(feuille(c), 'A7');
      return c;
    },
    criteres: [
      { texte: 'Total des réponses en B7', verifier: (c, k) => (arbre(c, 'B7') && proche(val(k, 'B7'), 30) ? null : erreurDe(val(k, 'B7'), 'B7') ?? 'B7 doit calculer la somme des réponses (B2:B6).') },
      {
        texte: 'Un graphique en secteurs',
        verifier: (c) => {
          const g = feuille(c).graphiques;
          if (!g.length) return 'Aucun graphique : sélectionner A1:B6, puis bouton « Graphique ».';
          return g.some((x) => x.type === 'secteurs') ? null : 'Le graphique n’est pas en secteurs : le modifier (double-clic) et choisir « Secteurs ».';
        },
      },
      {
        texte: 'Les cinq réponses, sans le total',
        verifier: (c) => {
          const g = feuille(c).graphiques.find((x) => x.type === 'secteurs');
          const r = g && lirePlage(g.plage);
          if (!r) return 'Pas encore de graphique en secteurs.';
          if (r.ligne2 >= 6) return 'Le total (ligne 7) fait partie des données : choisir A1:B6.';
          if (r.ligne1 > 1 || r.ligne2 < 5 || r.col1 > 0 || r.col2 < 1) return 'Les données doivent couvrir les cinq transports et leurs nombres : A1:B6.';
          return null;
        },
      },
      {
        texte: 'Un titre',
        verifier: (c) => {
          const g = feuille(c).graphiques.find((x) => x.type === 'secteurs');
          return g && g.titre.trim().length >= 5 ? null : 'Donner un titre au graphique, par exemple « Moyens de transport de la classe ».';
        },
      },
    ],
    corriger: (c) => {
      ecrire(feuille(c), 'B7', '=SOMME(B2:B6)');
      feuille(c).graphiques.push({ id: identifiant('g'), type: 'secteurs', plage: 'A1:B6', titre: 'Moyens de transport de la classe', legende: true, x: 300, y: 0, largeur: 420, hauteur: 280 });
    },
  },
  {
    id: 'arbres-parc',
    titre: 'Données ouvertes : les arbres du parc',
    niveau: 'Seconde',
    contexte:
      'Les villes publient l’inventaire de leurs arbres en données ouvertes, souvent au format CSV. Voici un extrait fictif construit de la même façon : chaque ligne est un enregistrement (un arbre), chaque colonne un descripteur.',
    etapes: [
      'En I2, le nombre d’arbres de l’inventaire (NB.VAL sur les identifiants).',
      'En I3, la hauteur du plus grand arbre (MAX).',
      'En I4, le nombre de platanes (NB.SI sur l’espèce).',
      'En I5, la hauteur moyenne, arrondie à 0,1 m avec ARRONDI.',
      'Trier enfin le tableau par hauteur, du plus grand au plus petit.',
    ],
    indice: 'Les formules des questions portent sur les lignes 2 à 31. ARRONDI(MOYENNE(C2:C31);1) arrondit la moyenne à une décimale.',
    depart: () => {
      const c = classeurDe(
        'Arbres',
        { A1: 'identifiant', B1: 'espece', C1: 'hauteur_m', D1: 'circonference_cm', E1: 'quartier', F1: 'annee_plantation', H2: 'Nombre d’arbres', H3: 'Hauteur maximale (m)', H4: 'Nombre de platanes', H5: 'Hauteur moyenne (m)' },
        { 1: 130, 2: 90, 3: 130, 5: 130, 7: 170 },
      );
      poserTableau(feuille(c), 'A2', ARBRES);
      grasLigne(feuille(c), 'A1:F1');
      return c;
    },
    criteres: [
      {
        texte: 'Nombre d’arbres en I2',
        verifier: (c, k) => {
          if (!arbre(c, 'I2')) return 'I2 doit contenir une formule (NB.VAL ou NB) qui compte les arbres.';
          if (!proche(val(k, 'I2'), 30)) return erreurDe(val(k, 'I2'), 'I2') ?? 'I2 doit compter les 30 arbres (lignes 2 à 31, sans l’en-tête).';
          return null;
        },
      },
      {
        texte: 'Hauteur maximale en I3',
        verifier: (c, k) => {
          if (sansFonction(c, ['I3'], 'MAX')) return 'I3 doit utiliser MAX sur la colonne des hauteurs.';
          const max = Math.max(...ARBRES.map((a) => a[2]));
          return proche(val(k, 'I3'), max) ? null : erreurDe(val(k, 'I3'), 'I3') ?? 'I3 doit porter sur toutes les hauteurs (C2:C31).';
        },
      },
      {
        texte: 'Nombre de platanes en I4',
        verifier: (c, k) => {
          if (sansFonction(c, ['I4'], 'NB.SI')) return 'I4 doit utiliser NB.SI sur la colonne des espèces.';
          const n = ARBRES.filter((a) => a[1] === 'Platane').length;
          return proche(val(k, 'I4'), n) ? null : erreurDe(val(k, 'I4'), 'I4') ?? 'I4 doit compter les « Platane » de la colonne B (B2:B31).';
        },
      },
      {
        texte: 'Hauteur moyenne arrondie en I5',
        verifier: (c, k) => {
          const a = arbre(c, 'I5');
          if (!a || !fonctions(a).includes('MOYENNE') || !fonctions(a).includes('ARRONDI')) return 'I5 doit utiliser MOYENNE et ARRONDI : =ARRONDI(MOYENNE(C2:C31);1).';
          const moyenne = Math.round((ARBRES.reduce((s, x) => s + x[2], 0) / 30) * 10) / 10;
          return proche(val(k, 'I5'), moyenne) ? null : erreurDe(val(k, 'I5'), 'I5') ?? 'I5 doit donner la moyenne de toutes les hauteurs, arrondie à une décimale.';
        },
      },
      {
        texte: 'Tableau trié par hauteur décroissante',
        verifier: (c, k) => {
          const vues = new Set<string>();
          for (let l = 2; l <= 31; l++) {
            vues.add(`${String(val(k, `A${l}`))}|${String(val(k, `C${l}`))}`);
            if (l < 31 && (val(k, `C${l}`) as number) < (val(k, `C${l + 1}`) as number)) return `Ligne ${l + 1} : un arbre plus grand que celui du dessus. Trier tout le tableau (A1:F31) par hauteur, décroissant.`;
          }
          return ARBRES.every((a) => vues.has(`${a[0]}|${a[2]}`)) ? null : 'Des arbres ont perdu leur hauteur : trier le tableau entier, pas une colonne seule.';
        },
      },
    ],
    corriger: (c) => {
      const f = feuille(c);
      ecrire(f, 'I2', '=NB.VAL(A2:A31)');
      ecrire(f, 'I3', '=MAX(C2:C31)');
      ecrire(f, 'I4', '=NB.SI(B2:B31;"Platane")');
      ecrire(f, 'I5', '=ARRONDI(MOYENNE(C2:C31);1)');
      trier(f, 0, new Calcul(c), lirePlage('A1:F31')!, [{ col: 2, croissant: false }], true);
    },
  },
  {
    id: 'voyage-londres',
    titre: 'Bilan : le budget du voyage à Londres',
    niveau: 'PIX',
    contexte:
      'Pour le voyage de la section européenne, le budget doit montrer le total, la part de chaque poste en pourcentage, le coût par participant, les postes trop lourds, et un graphique pour la réunion des parents.',
    etapes: [
      'En B10, le total des postes (SOMME).',
      'En C5, la part du transport dans le total : =B5/$B$10, recopiée jusqu’à C9, au format Pourcentage.',
      'En D5, le coût par participant : le montant divisé par le nombre de participants (B2), recopié jusqu’à D9, au format Euros.',
      'Mettre en évidence les parts supérieures à 30 % (mise en forme conditionnelle sur C5:C9).',
      'Insérer un graphique en secteurs des montants (A4:B9), avec un titre.',
    ],
    indice: 'Deux références absolues : le total ($B$10) pour les pourcentages, le nombre de participants ($B$2) pour le coût par personne. Une part de 30 % s’écrit 30% ou 0,3 dans la règle.',
    depart: () => {
      const c = classeurDe('Voyage', { A1: 'Voyage à Londres', A2: 'Participants', B2: 32, A4: 'Poste', B4: 'Montant', C4: 'Part', D4: 'Par participant', A10: 'Total' }, { 0: 170, 1: 110, 3: 130 });
      poserTableau(feuille(c), 'A5', VOYAGE);
      grasLigne(feuille(c), 'A1');
      grasLigne(feuille(c), 'A4:D4');
      grasLigne(feuille(c), 'A10');
      styler(feuille(c), lirePlage('B5:B10')!, (st) => ({ ...st, format: 'euro' }));
      return c;
    },
    criteres: [
      {
        texte: 'Total en B10',
        verifier: (c, k) => {
          const total = VOYAGE.reduce((s, [, m]) => s + m, 0);
          if (sansFonction(c, ['B10'], 'SOMME')) return 'B10 doit utiliser SOMME sur les montants.';
          return proche(val(k, 'B10'), total) ? null : erreurDe(val(k, 'B10'), 'B10') ?? 'B10 doit additionner B5 à B9.';
        },
      },
      {
        texte: 'Part de chaque poste (C5:C9), en pourcentage',
        verifier: (c, k) => {
          const liste = cles('C5:C9');
          const manque = sansFormule(c, liste);
          if (manque) return `${manque} n’a pas de formule.`;
          const total = VOYAGE.reduce((s, [, m]) => s + m, 0);
          for (let i = 0; i < VOYAGE.length; i++) if (!proche(val(k, `C${i + 5}`), VOYAGE[i][1] / total)) return erreurDe(val(k, `C${i + 5}`), `C${i + 5}`) ?? `C${i + 5} doit diviser le montant par le total ($B$10).`;
          const apres = avec(c, { B9: 1224 });
          if (!proche(val(apres, 'C5'), VOYAGE[0][1] / (total + 1000))) return 'Les parts ne suivent pas le total : utiliser $B$10.';
          const cle = liste.find((x) => formatDe(c, x) !== 'pourcent');
          return cle ? `${cle} n’est pas au format Pourcentage.` : null;
        },
      },
      {
        texte: 'Coût par participant (D5:D9), en euros',
        verifier: (c, k) => {
          const liste = cles('D5:D9');
          const manque = sansFormule(c, liste);
          if (manque) return `${manque} n’a pas de formule.`;
          for (let i = 0; i < VOYAGE.length; i++) if (!proche(val(k, `D${i + 5}`), VOYAGE[i][1] / 32)) return erreurDe(val(k, `D${i + 5}`), `D${i + 5}`) ?? `D${i + 5} doit diviser le montant par le nombre de participants ($B$2).`;
          const apres = avec(c, { B2: 40 });
          if (!proche(val(apres, 'D9'), VOYAGE[4][1] / 40)) return 'Avec 40 participants, D9 ne change pas comme il faut : utiliser $B$2.';
          const cle = liste.find((x) => formatDe(c, x) !== 'euro');
          return cle ? `${cle} n’est pas au format Euros.` : null;
        },
      },
      {
        texte: 'Parts de plus de 30 % mises en évidence',
        verifier: (c) => {
          const k = avec(c, {});
          const styles = stylesConditionnels(feuille(c), 0, k);
          const total = VOYAGE.reduce((s, [, m]) => s + m, 0);
          for (let i = 0; i < VOYAGE.length; i++) {
            const lourd = VOYAGE[i][1] / total > 0.3;
            const colore = Boolean(styles.get(`C${i + 5}`));
            if (lourd && !colore) return `C${i + 5} (${Math.round((VOYAGE[i][1] / total) * 100)} %) dépasse 30 % : une règle de mise en forme conditionnelle doit la signaler.`;
            if (!lourd && colore) return `C${i + 5} (${Math.round((VOYAGE[i][1] / total) * 100)} %) ne dépasse pas 30 % : vérifier le seuil de la règle (30% ou 0,3).`;
          }
          return null;
        },
      },
      {
        texte: 'Graphique en secteurs des montants, avec un titre',
        verifier: (c) => {
          const g = feuille(c).graphiques.find((x) => x.type === 'secteurs');
          if (!g) return 'Aucun graphique en secteurs.';
          const r = lirePlage(g.plage);
          if (!r || r.ligne2 >= 9 || r.ligne2 < 8 || r.col2 !== 1) return 'Les données du graphique doivent être les postes et leurs montants, sans le total : A4:B9.';
          return g.titre.trim().length >= 5 ? null : 'Donner un titre au graphique.';
        },
      },
    ],
    corriger: (c) => {
      const f = feuille(c);
      ecrire(f, 'B10', '=SOMME(B5:B9)');
      ecrire(f, 'C5', '=B5/$B$10');
      recopier(f, lirePlage('C5')!, lirePlage('C5:C9')!);
      ecrire(f, 'D5', '=B5/$B$2');
      recopier(f, lirePlage('D5')!, lirePlage('D5:D9')!);
      styler(f, lirePlage('C5:C9')!, (st) => ({ ...st, format: 'pourcent' }));
      styler(f, lirePlage('D5:D9')!, (st) => ({ ...st, format: 'euro' }));
      f.regles.push({ id: 'r1', plage: 'C5:C9', condition: 'sup', valeur: '30%', style: { fond: '#fee2e2', couleur: '#991b1b' } });
      f.graphiques.push({ id: identifiant('g'), type: 'secteurs', plage: 'A4:B9', titre: 'Répartition du budget', legende: true, x: 520, y: 0, largeur: 420, hauteur: 280 });
    },
  },
];

/** Résultat de chaque critère pour le classeur de l'élève. */
export function evaluer(mission: Mission, classeur: Classeur): Resultat[] {
  const calcul = new Calcul(classeur);
  return mission.criteres.map((critere) => {
    let message: string | null;
    try {
      message = critere.verifier(classeur, calcul);
    } catch {
      message = 'Vérification impossible sur ce classeur : revenir au départ avec « Recommencer » si la feuille a été supprimée.';
    }
    return { texte: critere.texte, ok: message === null, message };
  });
}

export const plagesDe = plagesCitees;
