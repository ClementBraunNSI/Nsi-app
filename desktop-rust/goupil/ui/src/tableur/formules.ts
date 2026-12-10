// Formules du tableur, en notation française comme dans Excel et LibreOffice en français : « =SOMME(B2:B9) »,
// virgule décimale, « ; » entre les arguments. Découpage en jetons (qui gardent leur place dans le texte, pour
// décaler les références à la recopie sans réécrire la formule), puis arbre de calcul. Les erreurs d'écriture sont
// expliquées en français, avec l'endroit où elles se trouvent.

import { COLONNES_MAX, LIGNES_MAX, colonne, lettres } from './adresses';

export type Jeton =
  | { t: 'nombre'; v: number; debut: number; fin: number }
  | { t: 'texte'; v: string; debut: number; fin: number }
  | { t: 'ref'; feuille: string | null; col: number; ligne: number; colAbs: boolean; ligneAbs: boolean; debut: number; fin: number }
  | { t: 'colonnes'; feuille: string | null; col: number; colAbs: boolean; debut: number; fin: number }
  | { t: 'nom'; v: string; debut: number; fin: number }
  | { t: 'op'; v: string; debut: number; fin: number };

export type Ref = { feuille: string | null; col: number; ligne: number; colAbs: boolean; ligneAbs: boolean };

export type Noeud =
  | { t: 'nombre'; v: number }
  | { t: 'texte'; v: string }
  | { t: 'bool'; v: boolean }
  | { t: 'ref'; ref: Ref }
  | { t: 'plage'; debut: Ref; fin: Ref }
  /** Colonnes entières (« B:B ») : bornées aux lignes remplies au moment du calcul. */
  | { t: 'colonnes'; feuille: string | null; col1: number; col2: number }
  | { t: 'fonction'; nom: string; args: Noeud[] }
  | { t: 'unaire'; op: '-' | '+'; x: Noeud }
  | { t: 'pourcent'; x: Noeud }
  | { t: 'binaire'; op: string; a: Noeud; b: Noeud }
  /** Référence sortie de la feuille lors d'une recopie. */
  | { t: 'refPerdue' };

export class ErreurEcriture extends Error {
  constructor(
    message: string,
    readonly position: number,
  ) {
    super(message);
  }
}

/** Noms anglais (fichiers .xlsx) des fonctions françaises connues. */
export const FONCTIONS_EN: Record<string, string> = {
  SOMME: 'SUM',
  MOYENNE: 'AVERAGE',
  MIN: 'MIN',
  MAX: 'MAX',
  NB: 'COUNT',
  'NB.VAL': 'COUNTA',
  'NB.VIDE': 'COUNTBLANK',
  'NB.SI': 'COUNTIF',
  'NB.SI.ENS': 'COUNTIFS',
  'SOMME.SI': 'SUMIF',
  'MOYENNE.SI': 'AVERAGEIF',
  SI: 'IF',
  ET: 'AND',
  OU: 'OR',
  NON: 'NOT',
  ARRONDI: 'ROUND',
  'ARRONDI.INF': 'ROUNDDOWN',
  'ARRONDI.SUP': 'ROUNDUP',
  ABS: 'ABS',
  RACINE: 'SQRT',
  ENT: 'INT',
  MOD: 'MOD',
  PUISSANCE: 'POWER',
  CONCATENER: 'CONCATENATE',
  CONCAT: 'CONCAT',
  MAJUSCULE: 'UPPER',
  MINUSCULE: 'LOWER',
  NBCAR: 'LEN',
  GAUCHE: 'LEFT',
  DROITE: 'RIGHT',
  AUJOURDHUI: 'TODAY',
  RECHERCHEV: 'VLOOKUP',
  RANG: 'RANK',
  MEDIANE: 'MEDIAN',
  'SIERREUR': 'IFERROR',
  ALEA: 'RAND',
  'ALEA.ENTRE.BORNES': 'RANDBETWEEN',
};

export const FONCTIONS_FR: Record<string, string> = Object.fromEntries(Object.entries(FONCTIONS_EN).map(([fr, en]) => [en, fr]));

const OPERATEURS = ['<=', '>=', '<>', '+', '-', '*', '/', '^', '&', '=', '<', '>', '(', ')', ';', ':', '%', ','];

const estLettre = (c: string) => /[A-Za-zÀ-ÖØ-öø-ÿ_]/.test(c);

/** Découpe le texte qui suit « = ». `decalage` : position du premier caractère dans la saisie (1 après le « = »). */
export function jetons(texte: string, decalage = 1, separateurArgs = ';', decimale = ','): Jeton[] {
  const resultat: Jeton[] = [];
  let i = 0;
  while (i < texte.length) {
    const c = texte[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === ' ') {
      i++;
      continue;
    }
    const debut = i;
    // Nombre : chiffres, puis la virgule décimale (ou un point), puis un exposant éventuel.
    if (/\d/.test(c) || ((c === decimale || c === '.') && /\d/.test(texte[i + 1] ?? ''))) {
      let j = i;
      while (/\d/.test(texte[j] ?? '')) j++;
      // Une référence comme « 1:3 » n'est pas prise en charge : le nombre s'arrête aux chiffres.
      if ((texte[j] === decimale || texte[j] === '.') && /\d/.test(texte[j + 1] ?? '')) {
        j++;
        while (/\d/.test(texte[j] ?? '')) j++;
      }
      if (/[eE]/.test(texte[j] ?? '') && /[+-]?\d/.test(texte.slice(j + 1, j + 3))) {
        j++;
        if (texte[j] === '+' || texte[j] === '-') j++;
        while (/\d/.test(texte[j] ?? '')) j++;
      }
      const brut = texte.slice(i, j).replace(decimale, '.');
      // Lettres collées au nombre : « 3A » n'a pas de sens.
      if (estLettre(texte[j] ?? '')) throw new ErreurEcriture(`« ${texte.slice(i, j + 1)} » n'est ni un nombre ni une cellule.`, decalage + i);
      resultat.push({ t: 'nombre', v: Number(brut), debut: decalage + debut, fin: decalage + j });
      i = j;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let valeur = '';
      for (;;) {
        if (j >= texte.length) throw new ErreurEcriture('Guillemet « " » jamais fermé : un texte s’écrit entre deux guillemets.', decalage + i);
        if (texte[j] === '"') {
          if (texte[j + 1] === '"') {
            valeur += '"';
            j += 2;
            continue;
          }
          break;
        }
        valeur += texte[j];
        j++;
      }
      resultat.push({ t: 'texte', v: valeur, debut: decalage + debut, fin: decalage + j + 1 });
      i = j + 1;
      continue;
    }
    // Feuille citée : 'Ma feuille'!A1
    let feuille: string | null = null;
    let j = i;
    if (c === "'") {
      const fermeture = texte.indexOf("'!", i + 1);
      if (fermeture < 0) throw new ErreurEcriture('Nom de feuille entre apostrophes mal fermé : écrire \'Nom de la feuille\'!A1.', decalage + i);
      feuille = texte.slice(i + 1, fermeture);
      j = fermeture + 2;
    } else if (estLettre(c)) {
      const m = /^([A-Za-zÀ-ÖØ-öø-ÿ_][\wÀ-ÖØ-öø-ÿ.]*)!/.exec(texte.slice(i));
      if (m) {
        feuille = m[1];
        j = i + m[0].length;
      }
    }
    if (c === '$' || estLettre(texte[j] ?? '') || feuille !== null) {
      const reste = texte.slice(j);
      const ref = /^(\$?)([A-Za-z]{1,2})(\$?)(\d{1,7})(?![\w(.])/.exec(reste);
      if (ref) {
        const col = colonne(ref[2]);
        const ligne = Number(ref[4]) - 1;
        if (col >= COLONNES_MAX || ligne >= LIGNES_MAX || ligne < 0) {
          throw new ErreurEcriture(`La cellule ${ref[2].toUpperCase()}${ref[4]} est hors de la feuille (colonnes A à ${lettres(COLONNES_MAX - 1)}, lignes 1 à ${LIGNES_MAX}).`, decalage + j);
        }
        const fin = j + ref[0].length;
        resultat.push({ t: 'ref', feuille, col, ligne, colAbs: ref[1] === '$', ligneAbs: ref[3] === '$', debut: decalage + debut, fin: decalage + fin });
        i = fin;
        continue;
      }
      // Colonnes entières : « B:B », « $B:$D »
      const cols = /^(\$?)([A-Za-z]{1,2})(?=\s*:\s*\$?[A-Za-z]{1,2}(?![\w(]))/.exec(reste);
      if (cols) {
        const fin = j + cols[0].length;
        resultat.push({ t: 'colonnes', feuille, col: colonne(cols[2]), colAbs: cols[1] === '$', debut: decalage + debut, fin: decalage + fin });
        i = fin;
        continue;
      }
      if (feuille !== null) throw new ErreurEcriture(`Après « ${feuille}! », il faut une cellule, par exemple ${feuille}!A1.`, decalage + j);
      if (c === '$') throw new ErreurEcriture('Le « $ » se place devant la lettre ou le numéro d’une cellule : $B$1, $B1 ou B$1.', decalage + i);
      const nom = /^[A-Za-zÀ-ÖØ-öø-ÿ_][\wÀ-ÖØ-öø-ÿ.]*/.exec(reste)!;
      resultat.push({ t: 'nom', v: nom[0], debut: decalage + debut, fin: decalage + j + nom[0].length });
      i = j + nom[0].length;
      continue;
    }
    if (texte.startsWith('#REF!', i)) {
      resultat.push({ t: 'nom', v: '#REF!', debut: decalage + i, fin: decalage + i + 5 });
      i += 5;
      continue;
    }
    const op = OPERATEURS.find((o) => texte.startsWith(o, i));
    if (op) {
      resultat.push({ t: 'op', v: op === separateurArgs ? ';' : op, debut: decalage + debut, fin: decalage + i + op.length });
      i += op.length;
      continue;
    }
    throw new ErreurEcriture(`Caractère « ${c} » inattendu dans la formule.`, decalage + i);
  }
  return resultat;
}

const SANS_ARGUMENT = new Set(['AUJOURDHUI', 'ALEA', 'VRAI', 'FAUX']);

/** Arbre de calcul d'une formule (sans le « = »). */
export function analyser(texte: string, decalage = 1): Noeud {
  const liste = jetons(texte, decalage);
  const finTexte = decalage + texte.length;
  let i = 0;
  const courant = () => liste[i];
  const estOp = (v: string) => {
    const j = liste[i];
    return j?.t === 'op' && j.v === v;
  };
  const position = () => liste[i]?.debut ?? finTexte;

  function attendreValeur(apres: string): never {
    const j = courant();
    if (!j) throw new ErreurEcriture(`La formule s’arrête après « ${apres} » : il manque un nombre, une cellule ou une fonction.`, finTexte);
    if (j.t === 'op' && j.v === ',') throw virgule(j.debut);
    if (j.t === 'op' && j.v === ')') throw new ErreurEcriture(`Il manque quelque chose avant « ) ».`, j.debut);
    if (j.t === 'op' && j.v === ';') throw new ErreurEcriture(`Il manque quelque chose avant « ; ».`, j.debut);
    throw new ErreurEcriture(`« ${j.t === 'op' ? j.v : ''} » ne peut pas se trouver ici.`, j.debut);
  }

  const virgule = (pos: number) =>
    new ErreurEcriture('Les arguments d’une fonction se séparent par « ; » (point-virgule), et la virgule sert aux nombres décimaux : 2,5.', pos);

  function comparaison(): Noeud {
    let a = concatenation();
    while (['=', '<>', '<', '>', '<=', '>='].some(estOp)) {
      const op = (courant() as { v: string }).v;
      i++;
      a = { t: 'binaire', op, a, b: concatenation() };
    }
    return a;
  }
  function concatenation(): Noeud {
    let a = somme();
    while (estOp('&')) {
      i++;
      a = { t: 'binaire', op: '&', a, b: somme() };
    }
    return a;
  }
  function somme(): Noeud {
    let a = produit();
    while (estOp('+') || estOp('-')) {
      const op = (courant() as { v: string }).v;
      i++;
      a = { t: 'binaire', op, a, b: produit() };
    }
    return a;
  }
  function produit(): Noeud {
    let a = puissance();
    while (estOp('*') || estOp('/')) {
      const op = (courant() as { v: string }).v;
      i++;
      a = { t: 'binaire', op, a, b: puissance() };
    }
    return a;
  }
  function puissance(): Noeud {
    let a = unaire();
    while (estOp('^')) {
      i++;
      a = { t: 'binaire', op: '^', a, b: unaire() };
    }
    return a;
  }
  function unaire(): Noeud {
    if (estOp('-') || estOp('+')) {
      const op = (courant() as { v: string }).v as '-' | '+';
      i++;
      if (!courant()) attendreValeur(op);
      return { t: 'unaire', op, x: unaire() };
    }
    return pourcent();
  }
  function pourcent(): Noeud {
    let x = primaire();
    while (estOp('%')) {
      i++;
      x = { t: 'pourcent', x };
    }
    return x;
  }
  function primaire(): Noeud {
    const j = courant();
    if (!j) attendreValeur(liste[i - 1] && liste[i - 1].t === 'op' ? (liste[i - 1] as { v: string }).v : '=');
    if (j.t === 'nombre') {
      i++;
      return { t: 'nombre', v: j.v };
    }
    if (j.t === 'texte') {
      i++;
      return { t: 'texte', v: j.v };
    }
    if (j.t === 'ref') {
      i++;
      const debut: Ref = { feuille: j.feuille, col: j.col, ligne: j.ligne, colAbs: j.colAbs, ligneAbs: j.ligneAbs };
      if (estOp(':')) {
        i++;
        const k = courant();
        if (k?.t !== 'ref') throw new ErreurEcriture('Après « : », il faut la dernière cellule de la plage, par exemple B2:B9.', position());
        i++;
        return { t: 'plage', debut, fin: { feuille: k.feuille ?? j.feuille, col: k.col, ligne: k.ligne, colAbs: k.colAbs, ligneAbs: k.ligneAbs } };
      }
      return { t: 'ref', ref: debut };
    }
    if (j.t === 'colonnes') {
      i++;
      if (!estOp(':')) throw new ErreurEcriture('Une colonne entière s’écrit B:B.', position());
      i++;
      const k = courant();
      if (k?.t !== 'colonnes' && !(k?.t === 'nom' && /^\$?[A-Za-z]{1,2}$/.test(k.v)))
        throw new ErreurEcriture('Une colonne entière s’écrit B:B.', position());
      i++;
      const col2 = k.t === 'colonnes' ? k.col : colonne(k.v.replace('$', ''));
      return { t: 'colonnes', feuille: j.feuille, col1: Math.min(j.col, col2), col2: Math.max(j.col, col2) };
    }
    if (j.t === 'nom') {
      const nom = j.v.toUpperCase();
      i++;
      if (nom === '#REF!') return { t: 'refPerdue' };
      if (!estOp('(')) {
        if (nom === 'VRAI') return { t: 'bool', v: true };
        if (nom === 'FAUX') return { t: 'bool', v: false };
        if (nom === 'TRUE' || nom === 'FALSE') throw new ErreurEcriture(`En français, écrire ${nom === 'TRUE' ? 'VRAI' : 'FAUX'}.`, j.debut);
        if (FONCTIONS_EN[nom] !== undefined || FONCTIONS_FR[nom] !== undefined)
          throw new ErreurEcriture(`Une fonction s’écrit avec ses parenthèses : ${FONCTIONS_FR[nom] ?? nom}(…).`, j.fin);
        throw new ErreurEcriture(
          `« ${j.v} » n’est ni une cellule ni une fonction. Un texte s’écrit entre guillemets : "${j.v}".`,
          j.debut,
        );
      }
      const ouverture = courant()!.debut;
      i++;
      if (FONCTIONS_EN[nom] === undefined) {
        const francais = FONCTIONS_FR[nom];
        if (francais) throw new ErreurEcriture(`${nom} est le nom anglais : en français, écrire ${francais}.`, j.debut);
        throw new ErreurEcriture(`Fonction inconnue : ${j.v}. Le guide liste les fonctions disponibles.`, j.debut);
      }
      const args: Noeud[] = [];
      if (estOp(')')) {
        i++;
        return { t: 'fonction', nom, args };
      }
      for (;;) {
        // Argument laissé vide : SI(A1>2;;"non")
        if (estOp(';')) args.push({ t: 'texte', v: '' });
        else args.push(comparaison());
        if (estOp(';')) {
          i++;
          if (estOp(')')) args.push({ t: 'texte', v: '' });
          continue;
        }
        if (estOp(')')) {
          i++;
          break;
        }
        if (estOp(',')) throw virgule(position());
        if (!courant()) throw new ErreurEcriture(`Parenthèse de ${nom}( jamais fermée : il manque « ) ».`, ouverture);
        throw new ErreurEcriture(`Il manque « ; » entre deux arguments de ${nom}.`, position());
      }
      if (SANS_ARGUMENT.has(nom) && args.length) throw new ErreurEcriture(`${nom}() s’écrit sans rien entre les parenthèses.`, ouverture);
      return { t: 'fonction', nom, args };
    }
    if (j.t === 'op' && j.v === '(') {
      i++;
      const x = comparaison();
      if (!estOp(')')) {
        if (estOp(',')) throw virgule(position());
        throw new ErreurEcriture('Parenthèse jamais fermée : il manque « ) ».', j.debut);
      }
      i++;
      return x;
    }
    if (j.t === 'op' && j.v === ',') throw virgule(j.debut);
    attendreValeur(liste[i - 1] && liste[i - 1].t === 'op' ? (liste[i - 1] as { v: string }).v : '=');
  }

  if (!liste.length) throw new ErreurEcriture('Formule vide : écrire un calcul après « = », par exemple =B2*C2.', decalage);
  const arbre = comparaison();
  if (i < liste.length) {
    const j = liste[i];
    if (j.t === 'op' && j.v === ')') throw new ErreurEcriture('Parenthèse « ) » en trop.', j.debut);
    if (j.t === 'op' && j.v === ',') throw virgule(j.debut);
    if (j.t === 'op' && j.v === ';') throw new ErreurEcriture('« ; » sépare les arguments d’une fonction, entre ses parenthèses.', j.debut);
    throw new ErreurEcriture('Il manque un opérateur (+, -, *, /…) entre deux valeurs.', j.debut);
  }
  return arbre;
}

const textRef = (r: { col: number; ligne: number; colAbs: boolean; ligneAbs: boolean }) =>
  `${r.colAbs ? '$' : ''}${lettres(r.col)}${r.ligneAbs ? '$' : ''}${r.ligne + 1}`;

const citerFeuille = (nom: string) => (/^[A-Za-zÀ-ÖØ-öø-ÿ_][\wÀ-ÖØ-öø-ÿ.]*$/.test(nom) ? nom : `'${nom.replace(/'/g, "''")}'`);

/**
 * Formule recopiée de `dLignes` lignes et `dCols` colonnes : les références relatives se décalent, celles avec « $ »
 * restent. Le reste du texte est gardé tel qu'il a été écrit. Une référence qui sortirait de la feuille devient #REF!.
 */
export function decaler(saisie: string, dLignes: number, dCols: number): string {
  if (!saisie.startsWith('=')) return saisie;
  let liste: Jeton[];
  try {
    liste = jetons(saisie.slice(1));
  } catch {
    return saisie;
  }
  let resultat = '';
  let curseur = 0;
  for (const [i, j] of liste.entries()) {
    // Seconde colonne de « B:D », lue comme un nom par le découpage.
    const finColonnes = j.t === 'nom' && /^\$?[A-Za-z]{1,2}$/.test(j.v) && liste[i - 1]?.t === 'op' && liste[i - 2]?.t === 'colonnes';
    if (finColonnes) {
      const abs = j.v.startsWith('$');
      const col = abs ? colonne(j.v.slice(1)) : colonne(j.v) + dCols;
      resultat += saisie.slice(curseur, j.debut) + (col < 0 || col >= COLONNES_MAX ? '#REF!' : `${abs ? '$' : ''}${lettres(col)}`);
      curseur = j.fin;
      continue;
    }
    if (j.t !== 'ref' && j.t !== 'colonnes') continue;
    resultat += saisie.slice(curseur, j.debut);
    const prefixe = j.feuille !== null ? `${citerFeuille(j.feuille)}!` : '';
    if (j.t === 'ref') {
      const col = j.colAbs ? j.col : j.col + dCols;
      const ligne = j.ligneAbs ? j.ligne : j.ligne + dLignes;
      resultat += col < 0 || ligne < 0 || col >= COLONNES_MAX || ligne >= LIGNES_MAX ? '#REF!' : prefixe + textRef({ ...j, col, ligne });
    } else {
      const col = j.colAbs ? j.col : j.col + dCols;
      resultat += col < 0 || col >= COLONNES_MAX ? '#REF!' : `${prefixe}${j.colAbs ? '$' : ''}${lettres(col)}`;
    }
    curseur = j.fin;
  }
  return resultat + saisie.slice(curseur);
}

/** F4 : la référence sous le curseur passe de B1 à $B$1, B$1, $B1 puis B1. Renvoie la nouvelle saisie et le curseur. */
export function basculerDollar(saisie: string, curseur: number): { saisie: string; curseur: number } {
  if (!saisie.startsWith('=')) return { saisie, curseur };
  let liste: Jeton[];
  try {
    liste = jetons(saisie.slice(1));
  } catch {
    return { saisie, curseur };
  }
  const j = liste.find((x) => x.t === 'ref' && curseur >= x.debut && curseur <= x.fin);
  if (!j || j.t !== 'ref') return { saisie, curseur };
  const etats: Array<[boolean, boolean]> = [
    [false, false],
    [true, true],
    [false, true],
    [true, false],
  ];
  const actuel = etats.findIndex(([c, l]) => c === j.colAbs && l === j.ligneAbs);
  const [colAbs, ligneAbs] = etats[(actuel + 1) % 4];
  const prefixe = j.feuille !== null ? `${citerFeuille(j.feuille)}!` : '';
  const texte = prefixe + textRef({ col: j.col, ligne: j.ligne, colAbs, ligneAbs });
  return { saisie: saisie.slice(0, j.debut) + texte + saisie.slice(j.fin), curseur: j.debut + texte.length };
}

/**
 * Traduction d'une formule pour un fichier .xlsx (noms anglais, « , » entre les arguments, point décimal), ou dans
 * l'autre sens à l'ouverture. Seuls les jetons changent ; les références et les textes restent.
 */
export function traduire(formule: string, sens: 'versAnglais' | 'versFrancais'): string {
  const versAnglais = sens === 'versAnglais';
  const liste = versAnglais ? jetons(formule, 0) : jetons(formule, 0, ',', '.');
  let resultat = '';
  let curseur = 0;
  for (const j of liste) {
    let remplacement: string | null = null;
    if (j.t === 'nombre') remplacement = versAnglais ? String(j.v) : String(j.v).replace('.', ',');
    else if (j.t === 'op' && j.v === ';') remplacement = versAnglais ? ',' : ';';
    else if (j.t === 'nom') {
      const nom = j.v.toUpperCase();
      const table = versAnglais ? FONCTIONS_EN : FONCTIONS_FR;
      const vrai = versAnglais ? ['VRAI', 'FAUX'] : ['TRUE', 'FALSE'];
      const autre = versAnglais ? ['TRUE', 'FALSE'] : ['VRAI', 'FAUX'];
      const nomSansPrefixe = nom.replace(/^_XLFN\./, '');
      if (table[nomSansPrefixe]) remplacement = table[nomSansPrefixe];
      else if (vrai.includes(nom)) remplacement = autre[vrai.indexOf(nom)];
    }
    if (remplacement === null) continue;
    resultat += formule.slice(curseur, j.debut) + remplacement;
    curseur = j.fin;
  }
  return resultat + formule.slice(curseur);
}

/** Toutes les références d'un arbre (cellules seules et plages), pour les vérifications des missions. */
export function references(noeud: Noeud): Array<{ t: 'ref'; ref: Ref } | { t: 'plage'; debut: Ref; fin: Ref }> {
  const liste: Array<{ t: 'ref'; ref: Ref } | { t: 'plage'; debut: Ref; fin: Ref }> = [];
  const visiter = (n: Noeud) => {
    if (n.t === 'ref' || n.t === 'plage') liste.push(n);
    else if (n.t === 'fonction') n.args.forEach(visiter);
    else if (n.t === 'unaire' || n.t === 'pourcent') visiter(n.x);
    else if (n.t === 'binaire') {
      visiter(n.a);
      visiter(n.b);
    }
  };
  visiter(noeud);
  return liste;
}

/** Fonctions utilisées dans un arbre, en majuscules. */
export function fonctions(noeud: Noeud): string[] {
  const liste: string[] = [];
  const visiter = (n: Noeud) => {
    if (n.t === 'fonction') {
      liste.push(n.nom);
      n.args.forEach(visiter);
    } else if (n.t === 'unaire' || n.t === 'pourcent') visiter(n.x);
    else if (n.t === 'binaire') {
      visiter(n.a);
      visiter(n.b);
    }
  };
  visiter(noeud);
  return liste;
}

/** Saisie validée : noms de fonctions et cellules en majuscules (« =somme(b2:b9) » → « =SOMME(B2:B9) »). */
export function normaliser(saisie: string): string {
  if (!saisie.startsWith('=')) return saisie;
  let liste: Jeton[];
  try {
    liste = jetons(saisie.slice(1));
  } catch {
    return saisie;
  }
  let resultat = '';
  let curseur = 0;
  liste.forEach((j, i) => {
    let remplacement: string | null = null;
    if (j.t === 'ref' || j.t === 'colonnes') {
      const texte = saisie.slice(j.debut, j.fin);
      const bang = texte.lastIndexOf('!');
      remplacement = texte.slice(0, bang + 1) + texte.slice(bang + 1).toUpperCase();
    } else if (j.t === 'nom') {
      const suivant = liste[i + 1];
      const nom = j.v.toUpperCase();
      if ((suivant?.t === 'op' && suivant.v === '(') || nom === 'VRAI' || nom === 'FAUX') remplacement = nom;
    }
    if (remplacement === null) return;
    resultat += saisie.slice(curseur, j.debut) + remplacement;
    curseur = j.fin;
  });
  return resultat + saisie.slice(curseur);
}

/** Feuille renommée : les formules qui la citent suivent son nouveau nom. */
export function renommerFeuille(saisie: string, ancien: string, nouveau: string): string {
  if (!saisie.startsWith('=')) return saisie;
  let liste: Jeton[];
  try {
    liste = jetons(saisie.slice(1));
  } catch {
    return saisie;
  }
  let resultat = '';
  let curseur = 0;
  for (const j of liste) {
    if ((j.t !== 'ref' && j.t !== 'colonnes') || j.feuille === null || j.feuille.toLowerCase() !== ancien.toLowerCase()) continue;
    const texte = saisie.slice(j.debut, j.fin);
    const bang = texte.lastIndexOf('!');
    resultat += saisie.slice(curseur, j.debut) + citerFeuille(nouveau) + texte.slice(bang);
    curseur = j.fin;
  }
  return resultat + saisie.slice(curseur);
}
