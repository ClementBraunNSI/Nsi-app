// Calcul des cellules d'un classeur. Chaque valeur est calculée à la demande puis gardée jusqu'à la modification
// suivante (un nouveau `Calcul` par état du classeur). Les erreurs portent une explication en français et la cellule
// où elles sont nées, pour l'afficher dans la barre de formule.

import { adresse, lettres } from './adresses';
import { etendue, type Classeur, type Feuille } from './classeur';
import { enTexte, estErreur, interpreter, versSerie, type CodeErreur, type Erreur, type Valeur } from './format';
import { analyser, ErreurEcriture, type Noeud, type Ref } from './formules';

type Arbre = Noeud | ErreurEcriture;
const arbres = new Map<string, Arbre>();

/** Arbre d'une formule (gardé en mémoire), ou l'erreur d'écriture. */
export function arbreDe(saisie: string): Arbre {
  let arbre = arbres.get(saisie);
  if (!arbre) {
    try {
      arbre = analyser(saisie.slice(1));
    } catch (erreur) {
      arbre = erreur instanceof ErreurEcriture ? erreur : new ErreurEcriture(String(erreur), 1);
    }
    if (arbres.size > 5000) arbres.clear();
    arbres.set(saisie, arbre);
  }
  return arbre;
}

const erreur = (code: CodeErreur, explication: string): Erreur => ({ erreur: code, explication });

class Arret {
  constructor(readonly valeur: Erreur) {}
}
/** Une erreur dans un argument arrête le calcul de la fonction : elle devient le résultat. */
const stop = (e: Erreur): never => {
  throw new Arret(e);
};

type Tableau2D = { valeurs: Valeur[][]; adresses: string[][] };

export class Calcul {
  private valeurs = new Map<string, Valeur>();
  private enCours: string[] = [];

  constructor(readonly classeur: Classeur) {}

  private feuilleNommee(nom: string | null, courante: number): number {
    if (nom === null) return courante;
    const cible = nom.toLowerCase();
    return this.classeur.feuilles.findIndex((f) => f.nom.toLowerCase() === cible);
  }

  /** Valeur d'une cellule (index de feuille, colonne et ligne à partir de 0). */
  valeur(f: number, col: number, ligne: number): Valeur {
    const cle = `${f}!${col}!${ligne}`;
    if (this.valeurs.has(cle)) return this.valeurs.get(cle)!;
    const feuille = this.classeur.feuilles[f];
    const nom = adresse(col, ligne);
    const s = feuille?.cellules[nom]?.s ?? '';
    if (!s.startsWith('=') || s.length === 1) {
      const v = interpreter(s).valeur;
      this.valeurs.set(cle, v);
      return v;
    }
    const ici = this.etiquette(f, nom);
    if (this.enCours.includes(cle)) {
      const debut = this.enCours.indexOf(cle);
      const chemin = [...this.enCours.slice(debut), cle].map((c) => {
        const [ff, cc, ll] = c.split('!').map(Number);
        return this.etiquette(ff, adresse(cc, ll));
      });
      return { erreur: '#CIRC!', explication: `Référence circulaire : la formule utilise sa propre valeur (${chemin.join(' → ')}).`, origine: ici };
    }
    this.enCours.push(cle);
    let resultat: Valeur;
    try {
      const arbre = arbreDe(s);
      if (arbre instanceof ErreurEcriture) resultat = erreur('#NOM?', `Formule mal écrite : ${arbre.message}`);
      else resultat = this.evaluerScalaire(arbre, f);
    } catch (e) {
      if (e instanceof Arret) resultat = e.valeur;
      else throw e;
    } finally {
      this.enCours.pop();
    }
    if (typeof resultat === 'number' && !Number.isFinite(resultat)) resultat = erreur('#NOMBRE!', 'Le résultat est trop grand pour être calculé.');
    if (estErreur(resultat) && !resultat.origine) resultat = { ...resultat, origine: ici };
    this.valeurs.set(cle, resultat);
    return resultat;
  }

  /** « B3 », ou « Feuille2!B3 » quand plusieurs feuilles existent. */
  private etiquette(f: number, nom: string) {
    return this.classeur.feuilles.length > 1 ? `${this.classeur.feuilles[f].nom}!${nom}` : nom;
  }

  valeurA(feuille: Feuille | number, nom: string): Valeur {
    const f = typeof feuille === 'number' ? feuille : this.classeur.feuilles.indexOf(feuille);
    const m = /^([A-Z]+)(\d+)$/.exec(nom.toUpperCase().replace(/\$/g, ''))!;
    const col = m[1].split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
    return this.valeur(f, col, Number(m[2]) - 1);
  }

  private ref(r: Ref, f: number): Valeur {
    const cible = this.feuilleNommee(r.feuille, f);
    if (cible < 0) stop(erreur('#REF!', `La feuille « ${r.feuille} » n’existe pas.`));
    const v = this.valeur(cible, r.col, r.ligne);
    if (estErreur(v)) stop(v);
    return v;
  }

  private plage(noeud: Noeud, f: number): Tableau2D {
    let cible: number;
    let col1: number;
    let col2: number;
    let ligne1: number;
    let ligne2: number;
    if (noeud.t === 'plage') {
      cible = this.feuilleNommee(noeud.debut.feuille, f);
      col1 = Math.min(noeud.debut.col, noeud.fin.col);
      col2 = Math.max(noeud.debut.col, noeud.fin.col);
      ligne1 = Math.min(noeud.debut.ligne, noeud.fin.ligne);
      ligne2 = Math.max(noeud.debut.ligne, noeud.fin.ligne);
    } else if (noeud.t === 'colonnes') {
      cible = this.feuilleNommee(noeud.feuille, f);
      col1 = noeud.col1;
      col2 = noeud.col2;
      ligne1 = 0;
      ligne2 = cible >= 0 ? etendue(this.classeur.feuilles[cible]).ligne : -1;
    } else if (noeud.t === 'ref') {
      cible = this.feuilleNommee(noeud.ref.feuille, f);
      col1 = col2 = noeud.ref.col;
      ligne1 = ligne2 = noeud.ref.ligne;
    } else {
      const v = this.evaluerScalaire(noeud, f);
      return { valeurs: [[v]], adresses: [['']] };
    }
    if (cible < 0) stop(erreur('#REF!', 'La plage désigne une feuille qui n’existe pas.'));
    const valeurs: Valeur[][] = [];
    const adresses: string[][] = [];
    for (let l = ligne1; l <= ligne2; l++) {
      const ligne: Valeur[] = [];
      const noms: string[] = [];
      for (let c = col1; c <= col2; c++) {
        ligne.push(this.valeur(cible, c, l));
        noms.push(this.etiquette(cible, adresse(c, l)));
      }
      valeurs.push(ligne);
      adresses.push(noms);
    }
    return { valeurs, adresses };
  }

  private estPlage = (n: Noeud) => n.t === 'plage' || n.t === 'colonnes';

  /** Valeur simple d'une expression. Une plage à la place d'une valeur : erreur #VALEUR!. */
  private evaluerScalaire(n: Noeud, f: number): Valeur {
    switch (n.t) {
      case 'nombre':
        return n.v;
      case 'texte':
        return n.v;
      case 'bool':
        return n.v;
      case 'refPerdue':
        return stop(erreur('#REF!', 'La formule désigne une cellule qui n’existe plus : supprimée avec sa ligne ou sa colonne, ou sortie de la feuille pendant une recopie.'));
      case 'ref':
        return this.ref(n.ref, f);
      case 'plage':
      case 'colonnes':
        return stop(
          erreur('#VALEUR!', 'Une plage de cellules (B2:B9) s’utilise dans une fonction, par exemple SOMME(B2:B9), pas seule dans un calcul.'),
        );
      case 'unaire': {
        const x = this.nombre(n.x, f);
        return n.op === '-' ? -x : x;
      }
      case 'pourcent':
        return this.nombre(n.x, f) / 100;
      case 'binaire':
        return this.binaire(n, f);
      case 'fonction':
        return this.fonction(n.nom, n.args, f);
    }
  }

  private source(n: Noeud): string {
    if (n.t === 'ref') return `la cellule ${n.ref.feuille ? `${n.ref.feuille}!` : ''}${lettres(n.ref.col)}${n.ref.ligne + 1}`;
    return 'une valeur';
  }

  /** Conversion en nombre pour un calcul : vide = 0, VRAI = 1, texte de chiffres accepté, autre texte refusé. */
  private enNombre(v: Valeur, origine: string): number {
    if (v === null) return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (estErreur(v)) return stop(v);
    const lu = interpreter(v.trim()).valeur;
    if (typeof lu === 'number') return lu;
    return stop(erreur('#VALEUR!', `${origine[0].toUpperCase()}${origine.slice(1)} contient le texte « ${v} » : un calcul a besoin d’un nombre.`));
  }

  private nombre(n: Noeud, f: number): number {
    return this.enNombre(this.evaluerScalaire(n, f), this.source(n));
  }

  private binaire(n: Extract<Noeud, { t: 'binaire' }>, f: number): Valeur {
    if (n.op === '&') return enTexte(this.evaluerScalaire(n.a, f)) + enTexte(this.evaluerScalaire(n.b, f));
    if (['=', '<>', '<', '>', '<=', '>='].includes(n.op)) {
      const c = comparer(this.evaluerScalaire(n.a, f), this.evaluerScalaire(n.b, f));
      switch (n.op) {
        case '=':
          return c === 0;
        case '<>':
          return c !== 0;
        case '<':
          return c < 0;
        case '>':
          return c > 0;
        case '<=':
          return c <= 0;
        default:
          return c >= 0;
      }
    }
    const a = this.nombre(n.a, f);
    const b = this.nombre(n.b, f);
    switch (n.op) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '*':
        return a * b;
      case '/':
        if (b === 0) {
          const qui = n.b.t === 'ref' ? `${this.source(n.b)} est vide ou vaut 0` : 'le diviseur vaut 0';
          return stop(erreur('#DIV/0!', `Division par zéro : ${qui}.`));
        }
        return a / b;
      default: {
        const r = a ** b;
        if (Number.isNaN(r)) return stop(erreur('#NOMBRE!', 'Puissance impossible (racine d’un nombre négatif).'));
        return r;
      }
    }
  }

  /** Nombres des arguments, à la manière de SOMME : dans une plage, textes et cases vides sont ignorés. */
  private nombres(args: Noeud[], f: number, nom: string): number[] {
    const liste: number[] = [];
    for (const a of args) {
      if (this.estPlage(a)) {
        for (const ligne of this.plage(a, f).valeurs)
          for (const v of ligne) {
            if (estErreur(v)) stop(v);
            if (typeof v === 'number') liste.push(v);
          }
      } else if (a.t === 'ref') {
        const v = this.ref(a.ref, f);
        if (typeof v === 'number') liste.push(v);
        else if (typeof v === 'boolean') liste.push(v ? 1 : 0);
      } else {
        const v = this.evaluerScalaire(a, f);
        if (typeof v === 'string' && typeof interpreter(v).valeur !== 'number')
          stop(erreur('#VALEUR!', `${nom} attend des nombres ; « ${v} » est un texte.`));
        liste.push(this.enNombre(v, 'un argument'));
      }
    }
    return liste;
  }

  private toutes(args: Noeud[], f: number): Valeur[] {
    const liste: Valeur[] = [];
    for (const a of args) {
      if (this.estPlage(a)) for (const ligne of this.plage(a, f).valeurs) liste.push(...ligne);
      else liste.push(this.evaluerScalaire(a, f));
    }
    return liste;
  }

  private nbArgs(nom: string, args: Noeud[], min: number, max: number, forme: string) {
    if (args.length < min || args.length > max)
      stop(erreur('#VALEUR!', `${nom} s’écrit ${forme} (${args.length} argument${args.length > 1 ? 's' : ''} donné${args.length > 1 ? 's' : ''}).`));
  }

  private fonction(nom: string, args: Noeud[], f: number): Valeur {
    switch (nom) {
      case 'SOMME':
        return this.nombres(args, f, nom).reduce((s, x) => s + x, 0);
      case 'MOYENNE': {
        const xs = this.nombres(args, f, nom);
        if (!xs.length) return stop(erreur('#DIV/0!', 'MOYENNE d’une plage sans aucun nombre : la plage est vide ou ne contient que du texte.'));
        return xs.reduce((s, x) => s + x, 0) / xs.length;
      }
      case 'MEDIANE': {
        const xs = this.nombres(args, f, nom).sort((a, b) => a - b);
        if (!xs.length) return stop(erreur('#NOMBRE!', 'MEDIANE d’une plage sans aucun nombre.'));
        const m = Math.floor(xs.length / 2);
        return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
      }
      case 'MIN': {
        const xs = this.nombres(args, f, nom);
        return xs.length ? Math.min(...xs) : 0;
      }
      case 'MAX': {
        const xs = this.nombres(args, f, nom);
        return xs.length ? Math.max(...xs) : 0;
      }
      case 'NB':
        return this.toutes(args, f).filter((v) => typeof v === 'number').length;
      case 'NB.VAL':
        return this.toutes(args, f).filter((v) => v !== null && v !== '').length;
      case 'NB.VIDE':
        return this.toutes(args, f).filter((v) => v === null || v === '').length;
      case 'NB.SI': {
        this.nbArgs(nom, args, 2, 2, 'NB.SI(plage ; critère), par exemple NB.SI(B2:B30 ; "Basket")');
        const test = critere(this.evaluerScalaire(args[1], f));
        return this.plat(args[0], f, nom).filter(test).length;
      }
      case 'NB.SI.ENS': {
        if (args.length < 2 || args.length % 2) this.nbArgs(nom, args, 2, 2, 'NB.SI.ENS(plage1 ; critère1 ; plage2 ; critère2…)');
        const plages = [];
        for (let i = 0; i < args.length; i += 2) plages.push({ valeurs: this.plat(args[i], f, nom), test: critere(this.evaluerScalaire(args[i + 1], f)) });
        const n = plages[0].valeurs.length;
        if (plages.some((p) => p.valeurs.length !== n)) return stop(erreur('#VALEUR!', 'NB.SI.ENS : les plages doivent avoir la même taille.'));
        let total = 0;
        for (let i = 0; i < n; i++) if (plages.every((p) => p.test(p.valeurs[i]))) total++;
        return total;
      }
      case 'SOMME.SI':
      case 'MOYENNE.SI': {
        this.nbArgs(nom, args, 2, 3, `${nom}(plage ; critère ; [plage à ${nom === 'SOMME.SI' ? 'additionner' : 'moyenner'}])`);
        const test = critere(this.evaluerScalaire(args[1], f));
        const criteres = this.plat(args[0], f, nom);
        const cibles = args[2] ? this.plat(args[2], f, nom) : criteres;
        const xs: number[] = [];
        criteres.forEach((v, i) => {
          const x = cibles[i];
          if (test(v) && typeof x === 'number') xs.push(x);
        });
        if (nom === 'SOMME.SI') return xs.reduce((s, x) => s + x, 0);
        if (!xs.length) return stop(erreur('#DIV/0!', 'MOYENNE.SI : aucune cellule ne remplit le critère.'));
        return xs.reduce((s, x) => s + x, 0) / xs.length;
      }
      case 'SI': {
        this.nbArgs(nom, args, 2, 3, 'SI(test ; valeur si vrai ; valeur si faux)');
        const test = this.logique(args[0], f, nom);
        if (test) return this.evaluerScalaire(args[1], f);
        return args[2] ? this.evaluerScalaire(args[2], f) : false;
      }
      case 'SIERREUR': {
        this.nbArgs(nom, args, 2, 2, 'SIERREUR(valeur ; valeur si erreur)');
        try {
          const v = this.evaluerScalaire(args[0], f);
          return estErreur(v) ? this.evaluerScalaire(args[1], f) : v;
        } catch (e) {
          if (e instanceof Arret) return this.evaluerScalaire(args[1], f);
          throw e;
        }
      }
      case 'ET':
      case 'OU': {
        if (!args.length) this.nbArgs(nom, args, 1, 99, `${nom}(test1 ; test2…)`);
        const tests = args.flatMap((a) => (this.estPlage(a) ? this.plat(a, f, nom).filter((v) => v !== null).map((v) => this.versLogique(v, nom)) : [this.logique(a, f, nom)]));
        return nom === 'ET' ? tests.every(Boolean) : tests.some(Boolean);
      }
      case 'NON':
        this.nbArgs(nom, args, 1, 1, 'NON(test)');
        return !this.logique(args[0], f, nom);
      case 'ARRONDI':
      case 'ARRONDI.INF':
      case 'ARRONDI.SUP': {
        this.nbArgs(nom, args, 1, 2, `${nom}(nombre ; nombre de décimales)`);
        const x = this.nombre(args[0], f);
        const n = args[1] ? Math.trunc(this.nombre(args[1], f)) : 0;
        const p = 10 ** n;
        const y = Math.abs(x) * p;
        const r = nom === 'ARRONDI' ? Math.round(Number(y.toPrecision(15))) : nom === 'ARRONDI.INF' ? Math.floor(Number(y.toPrecision(15))) : Math.ceil(Number(y.toPrecision(15)));
        return (Math.sign(x) * r) / p;
      }
      case 'ABS':
        this.nbArgs(nom, args, 1, 1, 'ABS(nombre)');
        return Math.abs(this.nombre(args[0], f));
      case 'RACINE': {
        this.nbArgs(nom, args, 1, 1, 'RACINE(nombre)');
        const x = this.nombre(args[0], f);
        if (x < 0) return stop(erreur('#NOMBRE!', 'RACINE d’un nombre négatif.'));
        return Math.sqrt(x);
      }
      case 'ENT':
        this.nbArgs(nom, args, 1, 1, 'ENT(nombre)');
        return Math.floor(this.nombre(args[0], f));
      case 'MOD': {
        this.nbArgs(nom, args, 2, 2, 'MOD(nombre ; diviseur)');
        const a = this.nombre(args[0], f);
        const b = this.nombre(args[1], f);
        if (b === 0) return stop(erreur('#DIV/0!', 'MOD : le diviseur vaut 0.'));
        return a - b * Math.floor(a / b);
      }
      case 'PUISSANCE':
        this.nbArgs(nom, args, 2, 2, 'PUISSANCE(nombre ; exposant)');
        return this.nombre(args[0], f) ** this.nombre(args[1], f);
      case 'CONCATENER':
      case 'CONCAT':
        return this.toutes(args, f)
          .map((v) => {
            if (estErreur(v)) stop(v);
            return enTexte(v);
          })
          .join('');
      case 'MAJUSCULE':
      case 'MINUSCULE': {
        this.nbArgs(nom, args, 1, 1, `${nom}(texte)`);
        const t = enTexte(this.evaluerScalaire(args[0], f));
        return nom === 'MAJUSCULE' ? t.toLocaleUpperCase('fr') : t.toLocaleLowerCase('fr');
      }
      case 'NBCAR':
        this.nbArgs(nom, args, 1, 1, 'NBCAR(texte)');
        return enTexte(this.evaluerScalaire(args[0], f)).length;
      case 'GAUCHE':
      case 'DROITE': {
        this.nbArgs(nom, args, 1, 2, `${nom}(texte ; nombre de caractères)`);
        const t = enTexte(this.evaluerScalaire(args[0], f));
        const n = args[1] ? Math.max(0, Math.trunc(this.nombre(args[1], f))) : 1;
        return nom === 'GAUCHE' ? t.slice(0, n) : n === 0 ? '' : t.slice(-n);
      }
      case 'AUJOURDHUI': {
        const d = new Date();
        return versSerie(d.getFullYear(), d.getMonth() + 1, d.getDate());
      }
      case 'ALEA':
        return Math.random();
      case 'ALEA.ENTRE.BORNES': {
        this.nbArgs(nom, args, 2, 2, 'ALEA.ENTRE.BORNES(minimum ; maximum)');
        const a = Math.ceil(this.nombre(args[0], f));
        const b = Math.floor(this.nombre(args[1], f));
        return a + Math.floor(Math.random() * (b - a + 1));
      }
      case 'RANG': {
        this.nbArgs(nom, args, 2, 3, 'RANG(nombre ; plage ; [ordre])');
        const x = this.nombre(args[0], f);
        const xs = this.plat(args[1], f, nom).filter((v): v is number => typeof v === 'number');
        const croissant = args[2] ? this.nombre(args[2], f) !== 0 : false;
        if (!xs.includes(x)) return stop(erreur('#N/A', `RANG : ${enTexte(x)} ne se trouve pas dans la plage.`));
        return 1 + xs.filter((y) => (croissant ? y < x : y > x)).length;
      }
      case 'RECHERCHEV': {
        this.nbArgs(nom, args, 3, 4, 'RECHERCHEV(valeur cherchée ; tableau ; numéro de colonne ; FAUX)');
        const cherche = this.evaluerScalaire(args[0], f);
        if (!this.estPlage(args[1])) return stop(erreur('#VALEUR!', 'RECHERCHEV : le deuxième argument est un tableau, par exemple A2:C20.'));
        const table = this.plage(args[1], f).valeurs;
        const no = Math.trunc(this.nombre(args[2], f));
        if (no < 1 || no > (table[0]?.length ?? 0)) return stop(erreur('#REF!', `RECHERCHEV : le tableau n’a pas de colonne n° ${no}.`));
        const approche = args[3] ? this.logique(args[3], f, nom) : true;
        if (!approche) {
          const ligne = table.find((l) => comparer(l[0], cherche) === 0);
          if (!ligne) return stop(erreur('#N/A', `RECHERCHEV : « ${enTexte(cherche)} » ne se trouve pas dans la première colonne du tableau.`));
          return ligne[no - 1];
        }
        let trouvee: Valeur[] | null = null;
        for (const l of table) {
          if (l[0] === null) continue;
          if (comparer(l[0], cherche) <= 0) trouvee = l;
          else break;
        }
        if (!trouvee)
          return stop(erreur('#N/A', `RECHERCHEV : aucune valeur inférieure ou égale à « ${enTexte(cherche)} ». Pour une recherche exacte, ajouter FAUX en dernier argument.`));
        return trouvee[no - 1];
      }
    }
    return stop(erreur('#NOM?', `Fonction inconnue : ${nom}.`));
  }

  /** Valeurs d'un argument qui doit être une plage (NB.SI…), lues ligne par ligne. */
  private plat(n: Noeud, f: number, nom: string): Valeur[] {
    if (!this.estPlage(n) && n.t !== 'ref') stop(erreur('#VALEUR!', `${nom} attend une plage de cellules en premier argument, par exemple B2:B30.`));
    return this.plage(n, f).valeurs.flat();
  }

  private versLogique(v: Valeur, nom: string): boolean {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    if (v === null) return false;
    if (estErreur(v)) return stop(v);
    const t = v.trim().toUpperCase();
    if (t === 'VRAI') return true;
    if (t === 'FAUX') return false;
    return stop(erreur('#VALEUR!', `${nom} attend un test (par exemple B2>=10), pas le texte « ${v} ».`));
  }

  private logique(n: Noeud, f: number, nom: string): boolean {
    return this.versLogique(this.evaluerScalaire(n, f), nom);
  }
}

/** Ordre du tableur : nombres < textes < VRAI/FAUX ; textes sans tenir compte des majuscules. Vide = 0 ou "". */
export function comparer(a: Valeur, b: Valeur): number {
  if (estErreur(a)) stop(a);
  if (estErreur(b)) stop(b);
  if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
  if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
  const rang = (v: Valeur) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
  if (rang(a) !== rang(b)) return rang(a) - rang(b);
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-12 * Math.max(1, Math.abs(a), Math.abs(b)) ? 0 : a - b;
  if (typeof a === 'boolean') return Number(a) - Number(b as boolean);
  return (a as string).localeCompare(b as string, 'fr', { sensitivity: 'base' });
}

/** Critère de NB.SI et SOMME.SI : « >10 », « <>Basket », « B* », 12, "" (cellules vides). */
export function critere(c: Valeur): (v: Valeur) => boolean {
  if (estErreur(c)) return stop(c);
  if (typeof c === 'number' || typeof c === 'boolean') return (v) => v !== null && !estErreur(v) && comparer(v, c) === 0;
  const texte = c === null ? '' : (c as string);
  const m = /^(<=|>=|<>|<|>|=)?(.*)$/s.exec(texte)!;
  const op = m[1] ?? '=';
  const reste = m[2];
  const lu = interpreter(reste.trim()).valeur;
  if (reste === '') {
    if (op === '=') return (v) => v === null || v === '';
    if (op === '<>') return (v) => v !== null && v !== '';
  }
  if (typeof lu === 'number') {
    return (v) => {
      if (typeof v !== 'number') return op === '<>' ? true : false;
      const d = comparer(v, lu);
      return op === '=' ? d === 0 : op === '<>' ? d !== 0 : op === '<' ? d < 0 : op === '>' ? d > 0 : op === '<=' ? d <= 0 : d >= 0;
    };
  }
  if (op === '=' || op === '<>') {
    const motif = new RegExp(
      `^${reste.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/~\*/g, '\u0001').replace(/\*/g, '.*').replace(/\?/g, '.').replace(/\u0001/g, '\\*')}$`,
      'i',
    );
    const egal = (v: Valeur) => typeof v === 'string' && motif.test(v.normalize('NFC'));
    return op === '=' ? egal : (v) => !egal(v);
  }
  return (v) => {
    if (typeof v !== 'string') return false;
    const d = comparer(v, reste);
    return op === '<' ? d < 0 : op === '>' ? d > 0 : op === '<=' ? d <= 0 : d >= 0;
  };
}
