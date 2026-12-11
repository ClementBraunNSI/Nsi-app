// Le projet tel qu'il s'enregistre : machines, câbles, réglages, logiciels installés, fichiers, notes du mode
// documentation. Tout est en données simples (JSON).

import { nouvelleMac } from './adresses';

/** Les composants de Filius : Rechner, Notebook, Switch, Heimrouter (Gateway), Vermittlungsrechner, Modem. */
export type TypeNoeud = 'ordinateur' | 'portable' | 'switch' | 'domestique' | 'routeur' | 'modem';

export const NOMS_TYPES: Record<TypeNoeud, string> = {
  ordinateur: 'Ordinateur',
  portable: 'Portable',
  switch: 'Switch',
  domestique: 'Routeur domestique',
  routeur: 'Routeur',
  modem: 'Modem',
};

export const PORTS_SWITCH = 24;
export const INTERFACES_MAX = 8;

/** Carte réseau (port d'un switch, interface d'un routeur…). Un switch n'a pas d'adresse IP. */
export type Carte = { id: string; mac: string; ip: string; masque: string };

export type Route = { destination: string; masque: string; passerelle: string; interface: string };

export type AttributionStatique = { mac: string; ip: string };

export type ConfigDhcp = {
  actif: boolean;
  debut: string;
  fin: string;
  /** « Configuration manuelle » : passerelle et DNS donnés ici, sinon ceux de la machine. */
  manuel: boolean;
  passerelle: string;
  dns: string;
  statiques: AttributionStatique[];
};

/** Adresse source spéciale de Filius : « même réseau que l'une des interfaces ». */
export const MEME_RESEAU = '999.999.999.999';

export type RegleParefeu = {
  id: string;
  source: string;
  masqueSource: string;
  destination: string;
  masqueDestination: string;
  protocole: 'tous' | 'TCP' | 'UDP';
  port: string;
  action: 'accepter' | 'refuser';
};

export type ConfigParefeu = {
  actif: boolean;
  politique: 'accepter' | 'refuser';
  /** TCP : seules les demandes de connexion (SYN sans ACK) sont filtrées. */
  seulementConnexions: boolean;
  filtrerUdp: boolean;
  bloquerIcmp: boolean;
  regles: RegleParefeu[];
  /** Routeurs : identifiants des interfaces surveillées (toutes si vide). */
  interfaces: string[];
};

/** Redirection de port du routeur domestique (côté Internet → machine du réseau local). */
export type Redirection = { protocole: 'TCP' | 'UDP'; portExterne: string; ipLocale: string; portLocal: string };

export type Fichier = { type: 'fichier'; nom: string; contenu: string; binaire?: boolean };
export type Dossier = { type: 'dossier'; nom: string; enfants: Array<Fichier | Dossier> };

export type IdLogiciel =
  | 'terminal'
  | 'navigateur'
  | 'serveurWeb'
  | 'clientMail'
  | 'serveurMail'
  | 'serveurDns'
  | 'serveurEcho'
  | 'client'
  | 'parefeu'
  | 'explorateur'
  | 'editeur'
  | 'images'
  | 'pairAPair';

/** Réglages enregistrés de chaque logiciel (formes libres, lues par le logiciel). */
export type Logiciels = Partial<Record<IdLogiciel, Record<string, unknown>>>;

export type Noeud = {
  id: string;
  type: TypeNoeud;
  nom: string;
  x: number;
  y: number;
  cartes: Carte[];
  passerelle: string;
  dns: string;
  /** Adresse obtenue par DHCP (routeur domestique : côté Internet). */
  dhcp: boolean;
  ipCommeNom: boolean;
  macCommeNom: boolean;
  /** « Activer routage des paquets » : la machine relaie les paquets comme un routeur. */
  routageActif: boolean;
  /** Ordinateur et portable : relié sans fil au switch dont le SSID est `ssid`. */
  sansFil: boolean;
  ssid: string;
  serveurDhcp: ConfigDhcp | null;
  /** `auto` : routage automatique, par RIP (nombre de sauts) ou OSPF (coût des liaisons) selon `protocole`. */
  routage: { auto: boolean; routes: Route[]; protocole?: ProtocoleRoutage };
  logiciels: Logiciels;
  fichiers: Dossier;
  /** Switch : affiché comme un nuage (Internet), durée de rétention de la table SAT en secondes. */
  nuage?: boolean;
  retention?: number;
  redirections?: Redirection[];
  /** Modem : attend une connexion (serveur) ou se connecte à un autre modem (client). */
  modem?: { mode: 'serveur' | 'client'; adresse: string; port: number };
};

export type ProtocoleRoutage = 'rip' | 'ospf';

export type Extremite = { noeud: string; carte: string };
/** `debit` en bit/s (100 Mbit/s si absent) : coût OSPF = 10⁸ / débit. `perte` : part des trames perdues, en %. */
export type Cable = { id: string; a: Extremite; b: Extremite; debit?: number; perte?: number };

export const DEBIT_DEFAUT = 100e6;
export const DEBITS = [10e6, 100e6, 1e9, 10e9];

/** Débit lisible : « 100 Mbit/s », « 1 Gbit/s ». */
export function debitLisible(debit: number): string {
  if (debit >= 1e9) return `${Number((debit / 1e9).toPrecision(3))} Gbit/s`;
  if (debit >= 1e6) return `${Number((debit / 1e6).toPrecision(3))} Mbit/s`;
  return `${Number((debit / 1e3).toPrecision(3))} kbit/s`;
}

/** Coût OSPF d'une liaison, comme dans le programme de NSI : 10⁸ / débit (en bit/s). */
export const coutOspf = (debit = DEBIT_DEFAUT) => 1e8 / debit;

/** Coût lisible : « 1 », « 10 », « 0,1 ». */
export const coutLisible = (cout: number) => String(Number(cout.toPrecision(4))).replace('.', ',');

export type Annotation =
  | { id: string; type: 'cadre'; x: number; y: number; l: number; h: number; couleur: string; texte: string }
  | { id: string; type: 'texte'; x: number; y: number; l: number; h: number; texte: string; couleur: string; taille: number; gras: boolean };

export type Projet = { format: 'terrier'; version: 1; noeuds: Noeud[]; cables: Cable[]; annotations: Annotation[] };

export const projetVide = (): Projet => ({ format: 'terrier', version: 1, noeuds: [], cables: [], annotations: [] });

let compteur = 0;
export const nouvelId = (prefixe: string) => `${prefixe}${Date.now().toString(36)}${(compteur += 1).toString(36)}`;

/** Machines qui ont une pile IP (adresse, ARP, routage). */
export const estHote = (type: TypeNoeud) => type === 'ordinateur' || type === 'portable' || type === 'routeur' || type === 'domestique';
export const estPoste = (type: TypeNoeud) => type === 'ordinateur' || type === 'portable';
export const estRouteur = (type: TypeNoeud) => type === 'routeur' || type === 'domestique';

export function macsDuProjet(projet: Projet): Set<string> {
  return new Set(projet.noeuds.flatMap((noeud) => noeud.cartes.map((carte) => carte.mac)));
}

export function nouvelleCarte(projet: Projet, ip = '', masque = '255.255.255.0', autres: Carte[] = []): Carte {
  const prises = macsDuProjet(projet);
  for (const carte of autres) prises.add(carte.mac);
  return { id: nouvelId('c'), mac: nouvelleMac(prises), ip, masque };
}

/** Nom libre : « Ordinateur 3 » si « Ordinateur 1 » et « Ordinateur 2 » existent. */
export function nomLibre(projet: Projet, base: string): string {
  const pris = new Set(projet.noeuds.map((noeud) => noeud.nom));
  for (let i = 1; ; i += 1) if (!pris.has(`${base} ${i}`)) return `${base} ${i}`;
}

/** Adresse IP pas encore prise dans 192.168.0.x (Filius propose 192.168.0.10). */
function ipLibre(projet: Projet): string {
  const prises = new Set(projet.noeuds.flatMap((noeud) => noeud.cartes.map((carte) => carte.ip)));
  for (let i = 10; i < 255; i += 1) if (!prises.has(`192.168.0.${i}`)) return `192.168.0.${i}`;
  return '192.168.0.10';
}

const SSID_HASARD = () => Math.random().toString(16).slice(2, 8);

export function nouveauNoeud(projet: Projet, type: TypeNoeud, x: number, y: number, interfaces = 2): Noeud {
  const noeud: Noeud = {
    id: nouvelId('n'),
    type,
    nom: nomLibre(projet, NOMS_TYPES[type]),
    x,
    y,
    cartes: [],
    passerelle: '',
    dns: '',
    dhcp: false,
    ipCommeNom: false,
    macCommeNom: false,
    routageActif: type === 'routeur' || type === 'domestique',
    sansFil: false,
    ssid: '',
    serveurDhcp: null,
    routage: { auto: false, routes: [] },
    logiciels: {},
    fichiers: { type: 'dossier', nom: '', enfants: [] },
  };
  if (estPoste(type)) {
    noeud.cartes = [nouvelleCarte(projet, ipLibre(projet))];
  } else if (type === 'routeur') {
    const nombre = Math.min(INTERFACES_MAX, Math.max(2, interfaces));
    for (let i = 0; i < nombre; i += 1) noeud.cartes.push(nouvelleCarte(projet, `192.168.${i}.1`, '255.255.255.0', noeud.cartes));
    noeud.logiciels = { parefeu: {} };
  } else if (type === 'domestique') {
    noeud.cartes = [nouvelleCarte(projet, '42.0.0.10', '255.0.0.0')];
    noeud.cartes.push(nouvelleCarte(projet, '192.168.0.1', '255.255.255.0', noeud.cartes));
    noeud.redirections = [];
    noeud.logiciels = { parefeu: {} };
  } else if (type === 'switch') {
    noeud.ssid = SSID_HASARD();
    noeud.retention = 300;
  } else if (type === 'modem') {
    noeud.cartes = [nouvelleCarte(projet)];
    noeud.modem = { mode: 'serveur', adresse: '127.0.0.1', port: 12345 };
  }
  return noeud;
}

/** Carte du nœud libre (sans câble) ; un switch en ajoute une au besoin, jusqu'à 24 ports. */
/** Nom d'une carte tel que les réglages l'affichent. */
export const nomCarte = (noeud: Noeud, i: number) =>
  noeud.type === 'domestique' ? (i === 0 ? 'Internet (WAN)' : 'Réseau local (LAN)') : `Carte réseau ${i + 1}`;

/** Côté d'un routeur domestique où brancher un câble vers `autre` : un poste ou un switch rejoint le réseau local,
 * un routeur ou un modem le côté Internet. Entre deux routeurs domestiques, le premier distribue au second : le
 * réseau local de l'un va sur le côté Internet de l'autre (`carteAutre` : carte déjà choisie chez `autre`). */
function cotePrefere(noeud: Noeud, autre: Noeud, carteAutre?: Carte): number {
  if (estPoste(autre.type) || autre.type === 'switch') return 1;
  if (autre.type === 'domestique') return carteAutre && autre.cartes.indexOf(carteAutre) === 1 ? 0 : 1;
  return 0;
}

/** Carte libre de `noeud` pour un nouveau câble vers `autre` (la première libre, sauf préférence d'un routeur domestique). */
export function carteLibre(projet: Projet, noeud: Noeud, autre?: Noeud, carteAutre?: Carte): Carte | null {
  const occupees = new Set(
    projet.cables.flatMap((cable) => [cable.a, cable.b]).filter((bout) => bout.noeud === noeud.id).map((bout) => bout.carte),
  );
  const preferee = noeud.type === 'domestique' && autre ? noeud.cartes[cotePrefere(noeud, autre, carteAutre)] : undefined;
  if (preferee && !occupees.has(preferee.id)) return preferee;
  const libre = noeud.cartes.find((carte) => !occupees.has(carte.id));
  if (libre) return libre;
  if (noeud.type === 'switch' && noeud.cartes.length < PORTS_SWITCH) {
    const carte = nouvelleCarte(projet, '', '');
    noeud.cartes.push(carte);
    return carte;
  }
  return null;
}

export function cableDe(projet: Projet, noeud: string, carte: string): Cable | undefined {
  return projet.cables.find(
    (cable) => (cable.a.noeud === noeud && cable.a.carte === carte) || (cable.b.noeud === noeud && cable.b.carte === carte),
  );
}

/** Branche le bout `bout` de `cable` sur une autre carte de la même machine ; si un câble y était déjà, il prend la
 * carte libérée (échange WAN ↔ LAN d'un routeur domestique, par exemple). */
export function changerCarte(projet: Projet, cable: Cable, bout: 'a' | 'b', carte: string) {
  const { noeud, carte: ancienne } = cable[bout];
  if (ancienne === carte) return;
  const autre = cableDe(projet, noeud, carte);
  if (autre) {
    if (autre.a.noeud === noeud && autre.a.carte === carte) autre.a.carte = ancienne;
    else autre.b.carte = ancienne;
  }
  cable[bout].carte = carte;
}

/** Liaisons sans fil : chaque poste « sans fil » rejoint le premier switch qui porte son SSID. */
export function liaisonsSansFil(projet: Projet): Array<{ poste: string; carte: string; switch: string }> {
  const liaisons: Array<{ poste: string; carte: string; switch: string }> = [];
  for (const poste of projet.noeuds) {
    if (!estPoste(poste.type) || !poste.sansFil || !poste.ssid || !poste.cartes[0]) continue;
    const borne = projet.noeuds.find((n) => n.type === 'switch' && n.ssid === poste.ssid);
    if (borne) liaisons.push({ poste: poste.id, carte: poste.cartes[0].id, switch: borne.id });
  }
  return liaisons;
}

/** Copie profonde (le projet ne contient que des données simples). */
export const copie = <T>(valeur: T): T => JSON.parse(JSON.stringify(valeur)) as T;

/** Projet lu dans un fichier .terrier : complété là où il manque des champs (fichier ancien ou modifié à la main). */
export function normaliser(brut: unknown): Projet {
  const p = brut as Partial<Projet>;
  if (!p || p.format !== 'terrier' || !Array.isArray(p.noeuds)) throw new Error("Ce fichier n'est pas un projet Terrier.");
  const projet: Projet = {
    format: 'terrier',
    version: 1,
    noeuds: [],
    cables: Array.isArray(p.cables) ? p.cables : [],
    annotations: Array.isArray(p.annotations) ? p.annotations : [],
  };
  for (const n of p.noeuds as Partial<Noeud>[]) {
    if (!n || !n.id || !n.type || !(n.type in NOMS_TYPES)) continue;
    projet.noeuds.push({
      id: n.id,
      type: n.type,
      nom: n.nom ?? NOMS_TYPES[n.type],
      x: Number(n.x) || 0,
      y: Number(n.y) || 0,
      cartes: Array.isArray(n.cartes) ? n.cartes : [],
      passerelle: n.passerelle ?? '',
      dns: n.dns ?? '',
      dhcp: Boolean(n.dhcp),
      ipCommeNom: Boolean(n.ipCommeNom),
      macCommeNom: Boolean(n.macCommeNom),
      routageActif: n.routageActif ?? estRouteur(n.type),
      sansFil: Boolean(n.sansFil),
      ssid: n.ssid ?? '',
      serveurDhcp: n.serveurDhcp ? { ...DHCP_DEFAUT('192.168.0.1'), ...n.serveurDhcp } : null,
      routage: {
        auto: Boolean(n.routage?.auto),
        routes: Array.isArray(n.routage?.routes) ? n.routage!.routes : [],
        protocole: n.routage?.protocole === 'ospf' ? 'ospf' : 'rip',
      },
      logiciels: n.logiciels ?? {},
      fichiers: n.fichiers?.type === 'dossier' ? n.fichiers : { type: 'dossier', nom: '', enfants: [] },
      nuage: n.nuage,
      retention: n.retention,
      redirections: n.redirections,
      modem: n.modem,
    });
  }
  const ids = new Set(projet.noeuds.map((n) => n.id));
  projet.cables = projet.cables.filter((c) => c && ids.has(c.a?.noeud) && ids.has(c.b?.noeud));
  return projet;
}

export const DHCP_DEFAUT = (ip: string): ConfigDhcp => {
  const prefixe = ip.split('.').slice(0, 3).join('.');
  return { actif: false, debut: `${prefixe}.100`, fin: `${prefixe}.150`, manuel: false, passerelle: '', dns: '', statiques: [] };
};

export const PAREFEU_DEFAUT = (): ConfigParefeu => ({
  actif: false,
  politique: 'refuser',
  seulementConnexions: true,
  filtrerUdp: true,
  bloquerIcmp: false,
  regles: [],
  interfaces: [],
});

/** Nom affiché sous la machine : son adresse IP et/ou MAC si demandé, son nom sinon. `ipCourante` : l'adresse que la
 * machine a vraiment pendant la simulation (obtenue par DHCP…) ; en conception, un client DHCP n'a pas encore d'adresse. */
export function nomAffiche(noeud: Noeud, ipCourante?: string): string {
  const carte = noeud.type === 'domestique' ? noeud.cartes[1] : noeud.cartes[0];
  const adresse = ipCourante ?? (noeud.dhcp && !estRouteur(noeud.type) ? 'DHCP' : carte?.ip);
  const ip = noeud.ipCommeNom && adresse ? adresse : '';
  const mac = noeud.macCommeNom && carte?.mac ? carte.mac : '';
  if (ip && mac) return `${ip} (${mac})`;
  return ip || mac || noeud.nom;
}
