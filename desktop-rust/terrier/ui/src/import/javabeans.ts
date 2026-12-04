// Lecture des fichiers écrits par java.beans.XMLEncoder (format de konfiguration.xml dans un projet Filius .fls).
//
// XMLEncoder n'écrit que ce qui diffère d'un objet tout juste construit, et réutilise les valeurs par identifiant
// (id / idref), y compris des valeurs obtenues par un simple appel d'accesseur (`<void id="Port2" property="port"/>`).
// Le décodage reconstruit donc des objets génériques (`ObjetJava`) : classe, propriétés, éléments de liste,
// entrées de table, arguments du constructeur. L'interprétation (ordinateur, câble…) se fait ensuite (filius.ts).

export type Valeur = string | number | boolean | null | ObjetJava | Valeur[];

export class ObjetJava {
  proprietes: Record<string, Valeur> = {};
  elements: Valeur[] = [];
  table: Array<[Valeur, Valeur]> = [];
  arguments: Valeur[] = [];
  constructor(public classe: string) {}

  get(nom: string): Valeur | undefined {
    return this.proprietes[nom];
  }
}

// --- XML minimal ------------------------------------------------------------------------------------------------

export type NoeudXml = { nom: string; attributs: Record<string, string>; enfants: NoeudXml[]; texte: string };

const ENTITES: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };

function decoderEntites(texte: string): string {
  return texte.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (tout, code: string) => {
    if (code[0] === '#') return String.fromCodePoint(code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : Number(code.slice(1)));
    return ENTITES[code] ?? tout;
  });
}

/** Analyse un document XML simple (sans DTD) ; suffit pour ce que produit XMLEncoder. */
export function lireXml(source: string): NoeudXml {
  const racine: NoeudXml = { nom: '#document', attributs: {}, enfants: [], texte: '' };
  const pile = [racine];
  const balise = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[\w.:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>/g;
  let position = 0;
  let m: RegExpExecArray | null;
  while ((m = balise.exec(source))) {
    const courant = pile[pile.length - 1];
    if (m.index > position) courant.texte += decoderEntites(source.slice(position, m.index));
    position = balise.lastIndex;
    if (m[5] !== undefined) {
      courant.texte += m[5];
      continue;
    }
    if (!m[2]) continue;
    if (m[1]) {
      if (pile.length > 1) pile.pop();
      continue;
    }
    const attributs: Record<string, string> = {};
    for (const a of m[3].matchAll(/([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attributs[a[1]] = decoderEntites(a[2] ?? a[3] ?? '');
    const noeud: NoeudXml = { nom: m[2], attributs, enfants: [], texte: '' };
    courant.enfants.push(noeud);
    if (!m[4]) pile.push(noeud);
  }
  return racine;
}

// --- Décodage XMLEncoder ----------------------------------------------------------------------------------------

const VALEURS = new Set(['string', 'int', 'long', 'short', 'byte', 'double', 'float', 'boolean', 'char', 'null', 'object', 'array', 'class']);

/** Constantes de classes Java que XMLEncoder écrit avec `field=` (seules celles qui servent à Filius). */
const CHAMPS_STATIQUES: Record<string, Valeur> = { CENTER: 0, TOP: 1, LEFT: 2, BOTTOM: 3, RIGHT: 4, TRUE: true, FALSE: false };

/**
 * Valeur rendue par un accesseur sans argument dont XMLEncoder a gardé le résultat sous un identifiant (`Integer0`,
 * `Boolean0`…) pour le réutiliser ailleurs. Le préfixe de l'identifiant donne la classe ; la valeur est celle de
 * l'objet tout juste construit (Swing et Filius), seule possible puisque rien d'autre n'est écrit.
 */
function valeurAccesseur(id: string, nom: string, proprietaire: Valeur): Valeur | undefined {
  if (id.startsWith('Boolean')) return true;
  if (!id.startsWith('Integer')) return undefined;
  const classe = proprietaire instanceof ObjetJava ? proprietaire.classe : '';
  const entiers: Record<string, number> = {
    port: 80,
    verticalTextPosition: 3,
    horizontalTextPosition: 0,
    iconTextGap: 4,
    maxPriority: 10,
    priority: 5,
    displayedMnemonicIndex: -1,
    debugGraphicsOptions: 0,
    maxLayerOfOperation: /Vermittlungsrechner|Gateway/.test(classe) ? 2 : 4,
  };
  return entiers[nom] ?? 0;
}

class Decodeur {
  ids = new Map<string, Valeur>();

  valeur(n: NoeudXml): Valeur {
    if (n.attributs.idref !== undefined) return this.ids.get(n.attributs.idref) ?? null;
    let resultat: Valeur;
    switch (n.nom) {
      case 'string':
        resultat = n.texte;
        break;
      case 'int':
      case 'long':
      case 'short':
      case 'byte':
      case 'double':
      case 'float':
        resultat = Number(n.texte.trim());
        break;
      case 'boolean':
        resultat = n.texte.trim() === 'true';
        break;
      case 'char':
        resultat = n.texte;
        break;
      case 'null':
        resultat = null;
        break;
      case 'class':
        resultat = n.texte.trim();
        break;
      case 'array': {
        const longueur = Number(n.attributs.length ?? 0);
        const tableau: Valeur[] = Array.from({ length: longueur }, () => null);
        if (n.attributs.id) this.ids.set(n.attributs.id, tableau);
        for (const enfant of n.enfants) {
          if (enfant.nom === 'void' && enfant.attributs.index !== undefined) {
            const valeurs = enfant.enfants.filter((e) => VALEURS.has(e.nom));
            if (valeurs[0]) tableau[Number(enfant.attributs.index)] = this.valeur(valeurs[0]);
          } else if (VALEURS.has(enfant.nom)) tableau.push(this.valeur(enfant));
        }
        return tableau;
      }
      default: {
        // <object class="…" [field="…"] [method="…"]>
        if (n.attributs.field !== undefined) {
          resultat = CHAMPS_STATIQUES[n.attributs.field] ?? n.attributs.field;
          break;
        }
        const objet = new ObjetJava(n.attributs.class ?? 'java.lang.Object');
        if (n.attributs.id) this.ids.set(n.attributs.id, objet);
        for (const enfant of n.enfants) {
          if (enfant.nom === 'void') this.instruction(objet, enfant);
          else if (VALEURS.has(enfant.nom)) objet.arguments.push(this.valeur(enfant));
        }
        return objet;
      }
    }
    if (n.attributs.id) this.ids.set(n.attributs.id, resultat);
    return resultat;
  }

  /** `<void …>` appliqué à `cible` : propriété, méthode (add, put, set…), index. */
  instruction(cible: Valeur, n: NoeudXml) {
    const valeurs = n.enfants.filter((e) => VALEURS.has(e.nom));
    const sousInstructions = n.enfants.filter((e) => e.nom === 'void');
    const { property, method, index, id } = n.attributs;
    // Appel statique ou réflexion : <void class="java.awt.Rectangle" method="getField"><string>x</string>…
    if (n.attributs.class && method === 'getField') {
      const champ = valeurs[0] ? this.valeur(valeurs[0]) : null;
      for (const sous of sousInstructions) {
        if (sous.attributs.method !== 'set') continue;
        const args = sous.enfants.filter((e) => VALEURS.has(e.nom)).map((e) => this.valeur(e));
        if (args[0] instanceof ObjetJava && typeof champ === 'string') args[0].proprietes[champ] = args[1] ?? null;
      }
      return;
    }
    if (!(cible instanceof ObjetJava) && !Array.isArray(cible)) return;
    let resultat: Valeur | undefined;
    if (property !== undefined) {
      if (!(cible instanceof ObjetJava)) return;
      if (valeurs.length) {
        cible.proprietes[property] = this.valeur(valeurs[0]);
        resultat = cible.proprietes[property];
      } else {
        // Accesseur : la valeur par défaut, à compléter par les instructions qui suivent.
        const connue = id ? valeurAccesseur(id, property, cible) : undefined;
        if (connue !== undefined && !sousInstructions.length) resultat = connue;
        else resultat = cible.proprietes[property] ??= new ObjetJava(id ? id.replace(/\d+$/, '') : '?');
      }
    } else if (index !== undefined) {
      const liste = cible instanceof ObjetJava ? cible.elements : cible;
      const i = Number(index);
      if (valeurs.length) liste[i] = this.valeur(valeurs[0]);
      else liste[i] ??= new ObjetJava('?');
      resultat = liste[i];
    } else if (method !== undefined && cible instanceof ObjetJava) {
      const args = valeurs.map((v) => this.valeur(v));
      if (method === 'add') {
        if (args.length === 2 && typeof args[0] === 'number') cible.elements.splice(args[0], 0, args[1]);
        else cible.elements.push(args[0] ?? null);
        resultat = args[args.length - 1];
      } else if (method === 'put') {
        cible.table.push([args[0] ?? null, args[1] ?? null]);
        resultat = args[1];
      } else if (method === 'get' && args.length === 1) {
        resultat = typeof args[0] === 'number' ? cible.elements[args[0]] : cible.table.find(([k]) => k === args[0])?.[1];
      } else if (method.startsWith('set') && args.length === 1) {
        cible.proprietes[method[3].toLowerCase() + method.slice(4)] = args[0];
      } else {
        // Autre méthode (isEnabled, getPort…) : valeur connue d'après l'identifiant, sinon objet générique.
        const connue = id ? valeurAccesseur(id, method.replace(/^(is|get)(.)/, (_, _p, c: string) => c.toLowerCase()), cible) : undefined;
        if (connue !== undefined) {
          resultat = connue;
          if (id) this.ids.set(id, resultat);
          return;
        }
        resultat = new ObjetJava('?');
        cible.proprietes[`${method}()`] = resultat;
      }
    }
    if (id && resultat !== undefined) this.ids.set(id, resultat);
    if (resultat !== undefined && resultat !== null) for (const sous of sousInstructions) this.instruction(resultat, sous);
  }
}

/** Les objets de premier niveau du document (`<java>` : version, nœuds, câbles, notes…). */
export function decoderXmlEncoder(source: string): Valeur[] {
  const doc = lireXml(source);
  const java = doc.enfants.find((e) => e.nom === 'java');
  if (!java) throw new Error("Ce fichier n'a pas été écrit par Filius (pas de balise <java>).");
  const decodeur = new Decodeur();
  return java.enfants.filter((e) => VALEURS.has(e.nom)).map((e) => decodeur.valeur(e));
}
