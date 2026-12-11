// Défis de Boulier : un classeur de départ, une consigne, et une vérification qui explique ce qui manque. Pour qu'un
// nombre tapé à la main ne passe pas pour un calcul, la vérification change les données et regarde si le résultat
// suit (comme un professeur qui modifierait une note pour voir si la moyenne bouge).

import { adresse, lirePlage } from './adresses';
import { arbreDe, Calcul } from './calcul';
import { copie, feuilleDepuis, type Classeur, type Feuille } from './classeur';
import { afficher, estErreur, type Valeur } from './format';
import { ErreurEcriture, fonctions } from './formules';
import { lignesMasquees, stylesConditionnels } from './operations';

export type Defi = {
  id: string;
  titre: string;
  /** Notion travaillée, affichée dans la liste. */
  notion: string;
  consigne: string;
  indice: string;
  depart: () => Classeur;
  /** null : défi réussi ; sinon, ce qui ne va pas encore. */
  verifier: (classeur: Classeur) => string | null;
};

const un = (feuille: Feuille): Classeur => ({ feuilles: [feuille], active: 0 });

/** Feuille à partir d'un tableau : première ligne = en-têtes (en gras), à partir de A1. */
function tableau(nom: string, lignes: Array<Array<string | number | null>>, largeurs: Record<number, number> = {}): Feuille {
  const contenu: Record<string, string | number> = {};
  lignes.forEach((ligne, l) =>
    ligne.forEach((valeur, c) => {
      if (valeur !== null) contenu[adresse(c, l)] = valeur;
    }),
  );
  const feuille = feuilleDepuis(nom, contenu, largeurs);
  lignes[0].forEach((valeur, c) => {
    if (valeur !== null) feuille.cellules[adresse(c, 0)].st = { gras: true, fond: '#fde7d4' };
  });
  return feuille;
}

const saisieDe = (c: Classeur, cle: string) => c.feuilles[0]?.cellules[cle]?.s ?? '';
const estFormule = (s: string) => s.startsWith('=') && s.length > 1;
const valeurDe = (calcul: Calcul, cle: string): Valeur => calcul.valeurA(0, cle);

function fonctionsDe(saisie: string): string[] {
  if (!estFormule(saisie)) return [];
  const arbre = arbreDe(saisie);
  return arbre instanceof ErreurEcriture ? [] : fonctions(arbre);
}

const proche = (a: Valeur, b: number) => typeof a === 'number' && Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const montrer = (v: Valeur) => (v === null || v === '' ? 'vide' : estErreur(v) ? v.erreur : `« ${afficher(v)} »`);
const nombre = (texte: string) => String(texte).replace('.', ',');

/** Classeur dont certaines données ont changé : les formules doivent suivre. */
function avec(c: Classeur, changements: Record<string, string | number>): Calcul {
  const autre = copie(c);
  const feuille = autre.feuilles[0];
  for (const [cle, valeur] of Object.entries(changements)) feuille.cellules[cle] = { ...feuille.cellules[cle], s: typeof valeur === 'number' ? nombre(String(valeur)) : valeur };
  return new Calcul(autre);
}

/** Vérifie une cellule : formule, fonction attendue, bonne valeur avec les données d'origine puis modifiées. */
function cellule(
  c: Classeur,
  cle: string,
  attendu: (lire: (cle: string) => number) => number | string,
  options: { fonction?: string; donnees: string[]; essai: Record<string, number | string> },
): string | null {
  const s = saisieDe(c, cle);
  if (!s) return `La cellule ${cle} est vide.`;
  if (!estFormule(s)) return `${cle} contient « ${s} », écrit à la main : il faut une formule, qui commence par « = ».`;
  if (options.fonction && !fonctionsDe(s).includes(options.fonction)) return `La formule de ${cle} doit utiliser la fonction ${options.fonction}.`;
  const essais = [
    { calcul: new Calcul(c), change: false },
    { calcul: avec(c, options.essai), change: true },
  ];
  for (const { calcul, change } of essais) {
    const lire = (k: string) => {
      const v = valeurDe(calcul, k);
      return typeof v === 'number' ? v : Number.NaN;
    };
    const voulu = attendu(lire);
    const obtenu = valeurDe(calcul, cle);
    if (estErreur(obtenu)) return `${cle} affiche l’erreur ${obtenu.erreur} : ${obtenu.explication}`;
    const bon = typeof voulu === 'number' ? proche(obtenu, voulu) : typeof obtenu === 'string' && obtenu.trim().toLowerCase() === voulu.toLowerCase();
    if (bon) continue;
    if (!change) return `${cle} vaut ${montrer(obtenu)} : ce n’est pas le résultat attendu. Vérifier les cellules utilisées par la formule.`;
    return `Si les données changent (${Object.keys(options.essai).join(', ')}), ${cle} ne donne plus le bon résultat : la formule doit utiliser ${options.donnees.join(' et ')}.`;
  }
  return null;
}

const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin'];

export const DEFIS: Defi[] = [
  {
    id: 'somme',
    titre: 'Le total des dons',
    notion: 'SOMME',
    consigne: 'Le refuge des renards compte ses dons. En B8, calculer le total des dons de janvier à juin avec la fonction SOMME.',
    indice: 'Écrire =SOMME( puis faire glisser la souris de B2 à B7, fermer la parenthèse et valider avec Entrée.',
    depart: () => {
      const f = tableau('Dons', [['Mois', 'Dons (€)'], ...MOIS.map((m, i) => [m, [120, 85, 240, 60, 175, 310][i]]), ['Total', null]], { 0: 120, 1: 110 });
      f.cellules.A8.st = { gras: true };
      return un(f);
    },
    verifier: (c) =>
      cellule(c, 'B8', (v) => [2, 3, 4, 5, 6, 7].reduce((s, l) => s + v(`B${l}`), 0), { fonction: 'SOMME', donnees: ['B2 à B7'], essai: { B2: 1000, B7: 7 } }),
  },
  {
    id: 'statistiques',
    titre: 'Le bulletin de Roux',
    notion: 'MOYENNE, MAX, MIN',
    consigne: 'En B10, calculer la moyenne des notes de Roux ; en B11, sa meilleure note ; en B12, sa note la plus basse.',
    indice: 'Trois fonctions : MOYENNE, MAX et MIN, chacune sur la plage B2:B9.',
    depart: () => {
      const notes = [14, 9.5, 17, 12, 8, 15.5, 11, 16];
      const matieres = ['Français', 'Maths', 'NSI', 'Histoire', 'Anglais', 'SVT', 'Physique', 'EPS'];
      const f = tableau('Bulletin', [['Matière', 'Note'], ...matieres.map((m, i) => [m, notes[i]]), ['Moyenne', null], ['Meilleure note', null], ['Note la plus basse', null]], { 0: 150 });
      return un(f);
    },
    verifier: (c) => {
      const plage = (v: (k: string) => number) => [2, 3, 4, 5, 6, 7, 8, 9].map((l) => v(`B${l}`));
      const essai = { B3: 20, B6: 2 };
      const opts = (fonction: string) => ({ fonction, donnees: ['B2 à B9'], essai });
      return (
        cellule(c, 'B10', (v) => plage(v).reduce((s, x) => s + x, 0) / 8, opts('MOYENNE')) ??
        cellule(c, 'B11', (v) => Math.max(...plage(v)), opts('MAX')) ??
        cellule(c, 'B12', (v) => Math.min(...plage(v)), opts('MIN'))
      );
    },
  },
  {
    id: 'recopie',
    titre: 'Le bon de commande',
    notion: 'Recopier une formule',
    consigne: 'En D2, calculer le prix total de la première ligne (quantité × prix unitaire). Recopier ensuite la formule jusqu’à D7 avec la poignée, le petit carré en bas à droite de la cellule.',
    indice: 'En D2 : =B2*C2. Puis tirer la poignée de D2 jusqu’à D7 : la formule devient =B3*C3, =B4*C4…',
    depart: () => {
      const articles: Array<[string, number, number]> = [
        ['Croquettes (sac)', 4, 18.9],
        ['Couverture', 6, 7.5],
        ['Gamelle', 10, 3.2],
        ['Jouet à mâcher', 12, 2.75],
        ['Brosse', 3, 6.4],
        ['Litière (sac)', 5, 9.9],
      ];
      const f = tableau('Commande', [['Article', 'Quantité', 'Prix unitaire', 'Prix total'], ...articles.map(([a, q, p]) => [a, q, p, null])], { 0: 160, 2: 110, 3: 110 });
      for (let l = 2; l <= 7; l++) {
        f.cellules[`C${l}`].st = { format: 'euro' };
        f.cellules[`D${l}`] = { s: '', st: { format: 'euro' } };
      }
      return un(f);
    },
    verifier: (c) => {
      for (let l = 2; l <= 7; l++) {
        const r = cellule(c, `D${l}`, (v) => v(`B${l}`) * v(`C${l}`), { donnees: [`B${l}`, `C${l}`], essai: { [`B${l}`]: 7, [`C${l}`]: 11 } });
        if (r) return l > 2 && !saisieDe(c, `D${l}`) ? `D${l} est vide : recopier la formule de D2 jusqu’à D7 avec la poignée.` : r;
      }
      return null;
    },
  },
  {
    id: 'absolue',
    titre: 'Le budget de la sortie',
    notion: 'Référence absolue $',
    consigne:
      'En C2, calculer la part de chaque poste dans le total (montant ÷ total), recopier jusqu’à C5, puis afficher la colonne C en pourcentage. Le total, en B6, ne doit pas se décaler pendant la recopie.',
    indice: 'En C2 : =B2/$B$6. Les « $ » bloquent B6 (touche F4 pendant l’écriture). Puis le format « Pourcentage » dans la barre d’outils.',
    depart: () => {
      const f = tableau('Budget', [['Poste', 'Montant', 'Part'], ['Car', 450], ['Entrées', 312.5], ['Repas', 186], ['Assurance', 51.5], ['Total', '=SOMME(B2:B5)']], { 0: 120 });
      for (let l = 2; l <= 6; l++) f.cellules[`B${l}`].st = { format: 'euro', ...(l === 6 ? { gras: true } : {}) };
      f.cellules.A6.st = { gras: true };
      return un(f);
    },
    verifier: (c) => {
      for (let l = 2; l <= 5; l++) {
        const r = cellule(c, `C${l}`, (v) => v(`B${l}`) / v('B6'), { donnees: [`B${l}`, 'B6'], essai: { [`B${l}`]: 900 } });
        if (r) return l > 2 && !saisieDe(c, `C${l}`) ? `C${l} est vide : recopier la formule de C2 jusqu’à C5.` : r;
      }
      for (let l = 2; l <= 5; l++)
        if (c.feuilles[0].cellules[`C${l}`]?.st?.format !== 'pourcent') return `C${l} n’est pas au format pourcentage : choisir les cellules C2 à C5, puis « Pourcentage » dans la liste des formats.`;
      return null;
    },
  },
  {
    id: 'si',
    titre: 'Les résultats du concours',
    notion: 'SI',
    consigne: 'En C2, afficher « Admis » si la note est supérieure ou égale à 10, et « Ajourné » sinon. Recopier jusqu’à C9.',
    indice: 'En C2 : =SI(B2>=10;"Admis";"Ajourné"). Les textes s’écrivent entre guillemets.',
    depart: () => {
      const candidats: Array<[string, number]> = [['Ambre', 12.5], ['Basile', 9], ['Capucine', 10], ['Dorian', 7.5], ['Elsa', 15], ['Félix', 9.9], ['Gaïa', 18], ['Hugo', 11]];
      return un(tableau('Concours', [['Candidat', 'Note', 'Résultat'], ...candidats.map(([n, x]) => [n, x])], { 0: 120, 2: 110 }));
    },
    verifier: (c) => {
      for (let l = 2; l <= 9; l++) {
        const s = saisieDe(c, `C${l}`);
        if (!s && l > 2) return `C${l} est vide : recopier la formule de C2 jusqu’à C9.`;
        const r = cellule(c, `C${l}`, (v) => (v(`B${l}`) >= 10 ? 'Admis' : 'Ajourné'), {
          fonction: 'SI',
          donnees: [`B${l}`],
          essai: { [`B${l}`]: saisieDe(c, `B${l}`) && Number(saisieDe(c, `B${l}`).replace(',', '.')) >= 10 ? 4 : 16 },
        });
        if (r) return r;
      }
      return null;
    },
  },
  {
    id: 'nbsi',
    titre: 'Le recensement des renards',
    notion: 'NB.SI',
    consigne: 'Des observateurs ont noté l’espèce de chaque renard aperçu. En F2, compter les renards roux ; en F3, les renards polaires ; en F4, les fennecs.',
    indice: '=NB.SI(B2:B16;"Roux") compte les cellules de B2 à B16 qui contiennent « Roux ». On peut aussi écrire le critère dans une cellule : =NB.SI($B$2:$B$16;E2).',
    depart: () => {
      const especes = ['Roux', 'Polaire', 'Roux', 'Fennec', 'Roux', 'Roux', 'Polaire', 'Fennec', 'Roux', 'Polaire', 'Roux', 'Fennec', 'Roux', 'Polaire', 'Roux'];
      const lieux = ['Forêt', 'Toundra', 'Prairie', 'Désert', 'Forêt', 'Ville', 'Toundra', 'Désert', 'Forêt', 'Toundra', 'Ville', 'Désert', 'Prairie', 'Toundra', 'Forêt'];
      const lignes: Array<Array<string | number | null>> = [['N°', 'Espèce', 'Lieu', null, 'Espèce', 'Nombre']];
      especes.forEach((e, i) => lignes.push([i + 1, e, lieux[i]]));
      const f = tableau('Recensement', lignes, { 3: 30 });
      f.cellules.E2 = { s: 'Roux' };
      f.cellules.E3 = { s: 'Polaire' };
      f.cellules.E4 = { s: 'Fennec' };
      return un(f);
    },
    verifier: (c) => {
      const compter = (espece: string) => (calcul: Calcul) => {
        let n = 0;
        for (let l = 2; l <= 16; l++) if (String(valeurDe(calcul, `B${l}`)).toLowerCase() === espece.toLowerCase()) n++;
        return n;
      };
      const essai = { B2: 'Fennec', B3: 'Roux', B4: 'Polaire' };
      for (const [cle, espece] of [['F2', 'Roux'], ['F3', 'Polaire'], ['F4', 'Fennec']] as const) {
        const s = saisieDe(c, cle);
        if (!s) return `La cellule ${cle} est vide.`;
        if (!estFormule(s) || !fonctionsDe(s).includes('NB.SI')) return `${cle} doit contenir une formule avec NB.SI.`;
        for (const calcul of [new Calcul(c), avec(c, essai)]) {
          const obtenu = valeurDe(calcul, cle);
          if (estErreur(obtenu)) return `${cle} affiche l’erreur ${obtenu.erreur} : ${obtenu.explication}`;
          if (!proche(obtenu, compter(espece)(calcul)))
            return calcul.classeur === c ? `${cle} vaut ${montrer(obtenu)} : ce n’est pas le nombre de renards « ${espece} ».` : `Si la colonne B change, ${cle} ne suit pas : compter dans toute la plage B2:B16.`;
        }
      }
      return null;
    },
  },
  {
    id: 'tri',
    titre: 'Le classement de la course',
    notion: 'Trier',
    consigne: 'Trier le tableau pour que le meilleur score soit en haut (ordre décroissant). Chaque renard doit garder son score.',
    indice: 'Choisir une cellule de la colonne Score, puis le bouton « Trier du plus grand au plus petit ». Toutes les colonnes du tableau suivent.',
    depart: () =>
      un(
        tableau('Course', [
          ['Renard', 'Score'],
          ['Flamme', 312],
          ['Brindille', 458],
          ['Mousse', 127],
          ['Noisette', 389],
          ['Pistache', 501],
          ['Sorbier', 276],
          ['Tison', 444],
        ], { 0: 120 }),
      ),
    verifier: (c) => {
      const scores: Record<string, number> = { Flamme: 312, Brindille: 458, Mousse: 127, Noisette: 389, Pistache: 501, Sorbier: 276, Tison: 444 };
      const calcul = new Calcul(c);
      let avant = Number.POSITIVE_INFINITY;
      for (let l = 2; l <= 8; l++) {
        const nom = String(valeurDe(calcul, `A${l}`));
        const score = valeurDe(calcul, `B${l}`);
        if (!(nom in scores)) return `La ligne ${l} ne contient plus un renard du tableau de départ : « Recommencer » pour retrouver les données.`;
        if (score !== scores[nom]) return `${nom} n’a plus son score (${scores[nom]}) : trier tout le tableau, pas une seule colonne.`;
        if (score > avant) return `Le tableau n’est pas trié du plus grand au plus petit score (ligne ${l}).`;
        avant = score;
      }
      return null;
    },
  },
  {
    id: 'mfc',
    titre: 'Les nuits de gel',
    notion: 'Mise en forme conditionnelle',
    consigne: 'Faire apparaître automatiquement en couleur les températures négatives de la colonne B. Si une température change, la couleur doit suivre.',
    indice: 'Choisir B2:B15, puis « Mise en forme conditionnelle » : valeur inférieure à 0, avec un fond coloré.',
    depart: () => {
      const temperatures = [3.5, -1.2, -4, 0, 2.1, 5.6, -0.5, -2.8, 1, 4.2, -6.1, 0.4, 3, -1];
      return un(tableau('Gel', [['Nuit', 'Température (°C)'], ...temperatures.map((t, i) => [`${i + 1} janvier`, t])], { 0: 110, 1: 140 }));
    },
    verifier: (c) => {
      const essai = (changements: Record<string, number>) => {
        const calcul = avec(c, changements);
        const styles = stylesConditionnels(calcul.classeur.feuilles[0], 0, calcul);
        for (let l = 2; l <= 15; l++) {
          const t = valeurDe(calcul, `B${l}`) as number;
          const style = styles.get(`B${l}`);
          const colore = Boolean(style && (style.fond || style.couleur));
          if (t < 0 && !colore) return `B${l} (${afficher(t)} °C) est négative mais n’est pas colorée.`;
          if (t >= 0 && colore) return `B${l} (${afficher(t)} °C) n’est pas négative, mais elle est colorée.`;
        }
        return null;
      };
      return essai({}) ?? (essai({ B2: -3, B3: 8 }) ? 'Les couleurs ne suivent pas les températures : utiliser une règle « inférieure à 0 » plutôt que colorer les cellules à la main.' : null);
    },
  },
  {
    id: 'graphique',
    titre: 'Le retour du renard polaire',
    notion: 'Graphique',
    consigne: 'Montrer l’évolution du nombre de renards polaires de 2015 à 2024 par un graphique en courbe, avec un titre.',
    indice: 'Choisir A1:B11 (années et nombres), puis « Graphique », type « Courbe ». Le titre se règle à droite.',
    depart: () => {
      const nombres = [62, 58, 71, 80, 77, 93, 104, 98, 117, 129];
      return un(tableau('Polaires', [['Année', 'Renards polaires'], ...nombres.map((n, i) => [2015 + i, n])], { 1: 140 }));
    },
    verifier: (c) => {
      const graphiques = c.feuilles[0].graphiques;
      if (!graphiques.length) return 'Aucun graphique sur la feuille.';
      const g = graphiques.find((x) => x.type === 'courbe');
      if (!g) return 'Le graphique doit être une courbe (type « Courbe »).';
      const r = lirePlage(g.plage);
      if (!r || r.col1 !== 0 || r.col2 !== 1 || r.ligne1 > 1 || r.ligne2 < 10) return `La plage du graphique (${g.plage}) doit couvrir les années et les nombres : A1:B11.`;
      if (!g.titre.trim()) return 'Le graphique n’a pas de titre.';
      return null;
    },
  },
  {
    id: 'recherchev',
    titre: 'Les tarifs de la cantine',
    notion: 'RECHERCHEV',
    consigne: 'En E3, afficher le prix du repas pour la catégorie écrite en E2, en cherchant dans le tableau A2:B6. Essayer ensuite une autre catégorie en E2.',
    indice: '=RECHERCHEV(E2;A2:B6;2;FAUX) : chercher E2 dans la première colonne de A2:B6, renvoyer la 2e colonne, recherche exacte.',
    depart: () => {
      const f = tableau('Cantine', [['Catégorie', 'Prix', null, 'Recherche'], ['Élève', 3.3], ['Élève boursier', 1], ['Professeur', 5.9], ['Personnel', 4.6], ['Invité', 7.2]], { 0: 140, 2: 30, 3: 110, 4: 140 });
      for (let l = 2; l <= 6; l++) f.cellules[`B${l}`].st = { format: 'euro' };
      f.cellules.D2 = { s: 'Catégorie', st: { gras: true } };
      f.cellules.E2 = { s: 'Professeur' };
      f.cellules.D3 = { s: 'Prix', st: { gras: true } };
      f.cellules.E3 = { s: '', st: { format: 'euro' } };
      return un(f);
    },
    verifier: (c) => {
      const prix: Record<string, number> = { 'élève': 3.3, 'élève boursier': 1, professeur: 5.9, personnel: 4.6, 'invité': 7.2 };
      const s = saisieDe(c, 'E3');
      if (!s) return 'La cellule E3 est vide.';
      if (!estFormule(s) || !fonctionsDe(s).includes('RECHERCHEV')) return 'E3 doit contenir une formule avec RECHERCHEV.';
      for (const categorie of ['Professeur', 'Élève', 'Invité', 'Élève boursier']) {
        const calcul = avec(c, { E2: categorie });
        const obtenu = valeurDe(calcul, 'E3');
        if (estErreur(obtenu)) return `Avec « ${categorie} » en E2, E3 affiche ${obtenu.erreur} : ${obtenu.explication}`;
        if (!proche(obtenu, prix[categorie.toLowerCase()])) return `Avec « ${categorie} » en E2, E3 vaut ${montrer(obtenu)} au lieu de ${afficher(prix[categorie.toLowerCase()], { format: 'euro' })}. Penser à FAUX en dernier argument (recherche exacte).`;
      }
      return null;
    },
  },
  {
    id: 'filtre',
    titre: 'Les observations à Lille',
    notion: 'Filtrer',
    consigne: 'Filtrer le tableau pour n’afficher que les observations faites à Lille. Les autres lignes sont masquées, pas effacées.',
    indice: 'Choisir une cellule du tableau, puis « Filtrer ». Dans le menu de la colonne Ville, ne garder que Lille.',
    depart: () => {
      const villes = ['Lille', 'Arras', 'Lille', 'Douai', 'Lens', 'Lille', 'Arras', 'Valenciennes', 'Lille', 'Lens', 'Douai', 'Lille'];
      const nombres = [3, 1, 2, 4, 1, 5, 2, 3, 1, 2, 1, 4];
      const f = tableau('Observations', [['Date', 'Ville', 'Renards vus'], ...villes.map((v, i) => [`${String(i + 1).padStart(2, '0')}/03/2026`, v, nombres[i]])], { 0: 110, 1: 120, 2: 110 });
      for (let l = 2; l <= 13; l++) f.cellules[`A${l}`].st = { format: 'date' };
      return un(f);
    },
    verifier: (c) => {
      const feuille = c.feuilles[0];
      if (!feuille.filtre) return 'Aucun filtre sur le tableau : choisir une cellule du tableau puis « Filtrer ».';
      const calcul = new Calcul(c);
      const masquees = lignesMasquees(feuille, 0, calcul);
      for (let l = 1; l <= 12; l++) {
        const ville = String(valeurDe(calcul, `B${l + 1}`));
        if (ville === 'Lille' && masquees.has(l)) return `La ligne ${l + 1} (Lille) est masquée : elle doit rester visible.`;
        if (ville !== 'Lille' && !masquees.has(l)) return `La ligne ${l + 1} (${ville}) est encore visible.`;
      }
      return null;
    },
  },
];
