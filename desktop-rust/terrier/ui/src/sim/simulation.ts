// La simulation : les machines du projet mises en route, les câbles qui transportent les trames, les switchs qui
// apprennent où se trouvent les adresses MAC (table SAT), les modems qui relient deux Terrier par Internet.
// Chaque trame vue par une carte réseau d'ordinateur ou de routeur est notée dans son échange de données.
// Pannes : un câble peut être coupé, une machine éteinte, pendant la simulation ; un câble peut perdre une part des
// trames (réglage du câble). Les routeurs voient aussitôt une liaison coupée sur leurs propres cartes.

import { MAC_DIFFUSION } from './adresses';
import { Horloge } from './horloge';
import { demarrerServices } from './applis/serveurs';
import { Hote, horodatage, type Reseau } from './hote';
import type { Trame } from './paquets';
import { coutOspf, estHote, liaisonsSansFil, type Cable, type Noeud, type Projet } from './projet';

/** Durée de passage d'une trame dans un câble, en millisecondes simulées. */
export const LATENCE = 10;

export type EntreeJournal = { n: number; temps: number; carte: string; sens: 'emis' | 'recu'; trame: Trame };

/** Trame sur un câble ; `perdue` : elle n'arrivera pas (perte de paquets réglée sur le câble). */
export type Passage = { cable: string; depuis: string; trame: Trame; debut: number; duree: number; perdue?: boolean };

/** Débit d'une liaison sans fil (Wi-Fi), pour le coût OSPF. */
const DEBIT_SANS_FIL = 54e6;

export class Commutateur {
  /** Table SAT : adresse MAC → carte (port) du switch et heure de la dernière trame vue. */
  sat = new Map<string, { carte: string; maj: number }>();
  /** Postes reliés sans fil : port virtuel → poste. */
  sansFil: string[] = [];

  constructor(
    readonly id: string,
    private readonly sim: Simulation,
  ) {}

  private ports(): string[] {
    const noeud = this.sim.projet.noeuds.find((n) => n.id === this.id);
    return [...(noeud?.cartes.map((c) => c.id) ?? []), ...this.sansFil];
  }

  /** Entrées encore valables (durée de rétention réglée sur le switch, 300 s par défaut). */
  tableSat(): Array<{ mac: string; carte: string; maj: number }> {
    const noeud = this.sim.projet.noeuds.find((n) => n.id === this.id);
    const retention = (noeud?.retention ?? 300) * 1000;
    const maintenant = this.sim.maintenant();
    for (const [mac, entree] of this.sat) if (maintenant - entree.maj > retention) this.sat.delete(mac);
    return [...this.sat.entries()].map(([mac, entree]) => ({ mac, ...entree }));
  }

  vider() {
    this.sat.clear();
    this.sim.notifier();
  }

  recevoir(carte: string, trame: Trame) {
    if (trame.macSource !== MAC_DIFFUSION) {
      const avant = this.sat.get(trame.macSource);
      this.sat.set(trame.macSource, { carte, maj: this.sim.maintenant() });
      if (avant?.carte !== carte) this.sim.notifier();
    }
    const connue = trame.macDestination === MAC_DIFFUSION ? undefined : this.tableSat().find((e) => e.mac === trame.macDestination);
    if (connue) {
      if (connue.carte !== carte) this.sim.emettre(this.id, connue.carte, trame);
      return;
    }
    for (const autre of this.ports()) if (autre !== carte) this.sim.emettre(this.id, autre, trame);
  }
}

/** Liaison d'un modem avec un autre modem (autre Terrier) : fournie par l'interface (cœur Rust, TCP). */
export interface LiaisonModem {
  envoyer(trame: Trame): void;
  fermer(): void;
}

export class Modem {
  liaison: LiaisonModem | null = null;
  etat: 'deconnecte' | 'attente' | 'connecte' = 'deconnecte';
  message = '';

  constructor(
    readonly id: string,
    private readonly sim: Simulation,
  ) {}

  /** Trame venue du réseau local : envoyée à l'autre modem. */
  recevoir(_carte: string, trame: Trame) {
    this.liaison?.envoyer(trame);
  }

  /** Trame venue de l'autre modem : envoyée sur le réseau local. */
  arrivee(trame: Trame) {
    const noeud = this.sim.projet.noeuds.find((n) => n.id === this.id);
    const carte = noeud?.cartes[0];
    if (carte) this.sim.emettre(this.id, carte.id, trame);
  }
}

export class Simulation implements Reseau {
  horloge = new Horloge();
  hotes = new Map<string, Hote>();
  switches = new Map<string, Commutateur>();
  modems = new Map<string, Modem>();
  journaux = new Map<string, EntreeJournal[]>();
  passages: Passage[] = [];
  private numeros = new Map<string, number>();
  private abonnes = new Set<() => void>();
  private messages = new Set<(message: string) => void>();
  version = 0;
  demarree = false;

  /** Câbles du projet, plus les liaisons sans fil (poste ↔ switch au même SSID), figées au démarrage. */
  liens: Cable[] = [];
  /** Câbles coupés et machines éteintes pendant la simulation. */
  coupes = new Set<string>();
  eteints = new Set<string>();
  /** Tirage des trames perdues (remplacé dans les tests). */
  hasard: () => number = Math.random;

  constructor(readonly projet: Projet) {
    this.horloge.occupe = () => this.passages.length > 0;
    for (const noeud of projet.noeuds) {
      if (estHote(noeud.type)) this.hotes.set(noeud.id, new Hote(noeud, this));
      else if (noeud.type === 'switch') this.switches.set(noeud.id, new Commutateur(noeud.id, this));
      else if (noeud.type === 'modem') this.modems.set(noeud.id, new Modem(noeud.id, this));
    }
    const cables = new Set(projet.cables.flatMap((c) => [`${c.a.noeud}/${c.a.carte}`, `${c.b.noeud}/${c.b.carte}`]));
    this.liens = [...projet.cables];
    for (const liaison of liaisonsSansFil(projet)) {
      // Un poste sans fil n'a qu'une carte : si elle est déjà câblée, le câble l'emporte.
      if (cables.has(`${liaison.poste}/${liaison.carte}`)) continue;
      const port = `wifi-${liaison.poste}`;
      this.switches.get(liaison.switch)?.sansFil.push(port);
      this.liens.push({ id: `wifi-${liaison.poste}`, a: { noeud: liaison.poste, carte: liaison.carte }, b: { noeud: liaison.switch, carte: port } });
    }
  }

  // --- Interface Reseau -------------------------------------------------------------------------------------

  maintenant() {
    return this.horloge.maintenant;
  }

  attendre(ms: number, raccourcissable = false) {
    return this.horloge.attendre(ms, raccourcissable);
  }

  planifier(ms: number, fn: () => void, raccourcissable = false) {
    return this.horloge.planifier(ms, fn, raccourcissable);
  }

  notifier() {
    this.version += 1;
    for (const abonne of this.abonnes) abonne();
  }

  abonner(fn: () => void): () => void {
    this.abonnes.add(fn);
    return () => this.abonnes.delete(fn);
  }

  signaler(message: string) {
    for (const fn of this.messages) fn(message);
  }

  private lienDe(noeud: string, carte: string): Cable | undefined {
    return this.liens.find((c) => (c.a.noeud === noeud && c.a.carte === carte) || (c.b.noeud === noeud && c.b.carte === carte));
  }

  cout(noeud: string, carte: string): number {
    const lien = this.lienDe(noeud, carte);
    if (!lien) return 1;
    return coutOspf(lien.id.startsWith('wifi-') ? DEBIT_SANS_FIL : lien.debit);
  }

  /** La liaison transporte-t-elle les trames : câble intact, machines des deux bouts allumées ? */
  /** Adresse affichée sous une machine : celle qu'elle a vraiment (obtenue par DHCP…), « DHCP… » pendant la demande. */
  ipAffichee(noeud: Noeud): string | undefined {
    const hote = this.hotes.get(noeud.id);
    if (!hote) return undefined;
    if (hote.dhcpEtat === 'en-cours') return 'DHCP…';
    return (noeud.type === 'domestique' ? hote.interfaces[1] : hote.interfaces[0])?.ip;
  }

  lienActif(cable: Cable): boolean {
    return !this.coupes.has(cable.id) && !this.eteints.has(cable.a.noeud) && !this.eteints.has(cable.b.noeud);
  }

  /** Prévient les machines des deux bouts que la liaison marche, ou plus (leur carte le voit). */
  private signalerLien(cable: Cable) {
    const actif = this.lienActif(cable);
    for (const bout of [cable.a, cable.b]) this.hotes.get(bout.noeud)?.lienChange(bout.carte, actif);
  }

  /** Coupe (ou rebranche) un câble pendant la simulation. */
  couper(id: string, coupe: boolean) {
    const cable = this.liens.find((c) => c.id === id);
    if (!cable || this.coupes.has(id) === coupe) return;
    if (coupe) this.coupes.add(id);
    else this.coupes.delete(id);
    this.signalerLien(cable);
    this.notifier();
  }

  /** Éteint (ou rallume) une machine : éteinte, elle ne reçoit ni n'envoie plus rien ; rallumée, elle repart de zéro. */
  eteindre(id: string, eteint: boolean) {
    if (this.eteints.has(id) === eteint || !this.projet.noeuds.some((n) => n.id === id)) return;
    const hote = this.hotes.get(id);
    if (eteint) {
      this.eteints.add(id);
      hote?.arreter();
      this.switches.get(id)?.sat.clear();
    } else {
      this.eteints.delete(id);
      if (hote && this.demarree) {
        hote.rallumer();
        demarrerServices(hote);
      }
    }
    for (const cable of this.liens) if (cable.a.noeud === id || cable.b.noeud === id) this.signalerLien(cable);
    this.notifier();
  }

  surMessage(fn: (message: string) => void): () => void {
    this.messages.add(fn);
    return () => this.messages.delete(fn);
  }

  journaliser(noeud: string, carte: string, trame: Trame, sens: 'emis' | 'recu') {
    let journal = this.journaux.get(noeud);
    if (!journal) {
      journal = [];
      this.journaux.set(noeud, journal);
    }
    // Numérotation propre à chaque machine, comme dans l'échange de données de Filius.
    const n = (this.numeros.get(noeud) ?? 0) + 1;
    this.numeros.set(noeud, n);
    journal.push({ n, temps: this.horloge.maintenant, carte, sens, trame });
    if (journal.length > 5000) journal.splice(0, journal.length - 5000);
    this.notifier();
  }

  viderJournal(noeud: string) {
    this.journaux.set(noeud, []);
    this.notifier();
  }

  /** Trame posée sur le câble branché à cette carte ; elle arrive à l'autre bout après `LATENCE`. */
  emettre(noeud: string, carte: string, trame: Trame) {
    if (!this.demarree) return;
    const cable = this.lienDe(noeud, carte);
    if (!cable || !this.lienActif(cable)) return;
    const arrivee = cable.a.noeud === noeud && cable.a.carte === carte ? cable.b : cable.a;
    const perdue = (cable.perte ?? 0) > 0 && this.hasard() * 100 < cable.perte!;
    const passage: Passage = { cable: cable.id, depuis: noeud, trame, debut: this.horloge.maintenant, duree: LATENCE, perdue };
    this.passages.push(passage);
    this.horloge.planifier(LATENCE, () => {
      this.passages = this.passages.filter((p) => p !== passage);
      // Trame perdue en route, ou câble coupé pendant le trajet.
      if (perdue || !this.lienActif(cable)) return;
      this.livrer(arrivee.noeud, arrivee.carte, trame);
    });
  }

  private livrer(noeud: string, carte: string, trame: Trame) {
    const hote = this.hotes.get(noeud);
    if (hote) return hote.recevoirTrame(carte, trame);
    const commutateur = this.switches.get(noeud);
    if (commutateur) return commutateur.recevoir(carte, trame);
    this.modems.get(noeud)?.recevoir(carte, trame);
  }

  // --- Marche et arrêt --------------------------------------------------------------------------------------

  /** `tempsReel` : l'horloge suit la montre (application) ; sinon, les tests la font avancer eux-mêmes. */
  demarrer(tempsReel = true) {
    if (this.demarree) return;
    this.demarree = true;
    if (tempsReel) this.horloge.demarrer();
    for (const hote of this.hotes.values()) {
      hote.demarrer();
      demarrerServices(hote);
    }
    this.notifier();
  }

  arreter() {
    if (!this.demarree) return;
    for (const hote of this.hotes.values()) hote.arreter();
    for (const modem of this.modems.values()) modem.liaison?.fermer();
    this.horloge.arreter();
    this.horloge.vider();
    this.passages = [];
    this.coupes.clear();
    this.eteints.clear();
    this.demarree = false;
    this.notifier();
  }

  heure(): string {
    return horodatage(this.horloge.maintenant);
  }
}
