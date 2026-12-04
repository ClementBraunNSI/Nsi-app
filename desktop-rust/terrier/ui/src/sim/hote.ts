// Pile réseau d'un ordinateur, d'un portable ou d'un routeur : cartes réseau, ARP, IP et routage, ICMP, UDP, TCP,
// pare-feu, client DHCP, routage automatique (RIP) pour les routeurs, résolution de noms (DNS).

import {
  IP_DIFFUSION,
  IP_NULLE,
  MAC_DIFFUSION,
  dansReseau,
  diffusionDuReseau,
  ipValide,
  longueurMasque,
  masqueValide,
  memeReseau,
  reseau,
} from './adresses';
import type { ICMP, IP, TCP, Trame, UDP } from './paquets';
import type { ConfigParefeu, IdLogiciel, Noeud, Route } from './projet';
import { MEME_RESEAU, PAREFEU_DEFAUT } from './projet';
import { PileTCP, type MachineTCP } from './tcp';

export interface Reseau {
  emettre(noeud: string, carte: string, trame: Trame): void;
  journaliser(noeud: string, carte: string, trame: Trame, sens: 'emis' | 'recu'): void;
  maintenant(): number;
  attendre(ms: number): Promise<void>;
  planifier(ms: number, fn: () => void): { annuler: () => void };
  notifier(): void;
  /** Message pour l'enseignant ou l'élève (barre d'état). */
  signaler(message: string): void;
}

export type InterfaceActive = { id: string; mac: string; ip: string; masque: string };
export type LigneRoutage = Route & { origine: 'auto' | 'manuelle' | 'rip'; metrique?: number };
export type EntreeArp = { ip: string; mac: string; statique: boolean; temps: number };

type EnAttenteArp = { paquets: Array<{ paquet: IP; carte: InterfaceActive }>; essais: number };
type RouteRip = Route & { metrique: number; expire: number };
export type EntreeNat = { protocole: IP['protocole']; portExterne: number; ipLocale: string; portLocal: number; ipDistante: string; maj: number; statique: boolean };

const TTL = 64;
const DUREE_ARP = 300_000;
export const PORT_DHCP_SERVEUR = 67;
export const PORT_DHCP_CLIENT = 68;
export const PORT_RIP = 520;
export const PORT_DNS = 53;

export class SocketUDP {
  private file: Array<{ ip: string; port: number; donnees: string }> = [];
  private attente: Array<(message: { ip: string; port: number; donnees: string } | null) => void> = [];
  ouvert = true;

  constructor(
    private readonly hote: Hote,
    readonly port: number,
  ) {}

  arrivee(ip: string, port: number, donnees: string) {
    const attente = this.attente.shift();
    if (attente) attente({ ip, port, donnees });
    else this.file.push({ ip, port, donnees });
  }

  envoyer(ip: string, port: number, donnees: string, options: { source?: string; carte?: string } = {}): boolean {
    return this.hote.envoyerUDP(ip, { portSource: this.port, portDestination: port, donnees }, options);
  }

  /** Prochain message ; `null` si rien n'arrive avant le délai. */
  recevoir(delai: number): Promise<{ ip: string; port: number; donnees: string } | null> {
    const message = this.file.shift();
    if (message) return Promise.resolve(message);
    if (!this.ouvert) return Promise.resolve(null);
    return new Promise((resolve) => {
      let fini = false;
      const repondre = (valeur: { ip: string; port: number; donnees: string } | null) => {
        if (fini) return;
        fini = true;
        resolve(valeur);
      };
      this.attente.push(repondre);
      if (delai !== Infinity) {
        this.hote.reseau.planifier(delai, () => {
          this.attente = this.attente.filter((a) => a !== repondre);
          repondre(null);
        });
      }
    });
  }

  fermer() {
    this.ouvert = false;
    this.hote.udp.delete(this.port);
    for (const attente of this.attente.splice(0)) attente(null);
  }
}

/** Ce qu'un logiciel en cours d'exécution doit savoir faire quand la simulation s'arrête. */
export interface Service {
  arreter(): void;
}

export class Hote implements MachineTCP {
  interfaces: InterfaceActive[];
  passerelle: string;
  dns: string;
  arp = new Map<string, EntreeArp>();
  private attenteArp = new Map<string, EnAttenteArp>();
  routesRip: RouteRip[] = [];
  udp = new Map<number, SocketUDP>();
  tcp: PileTCP;
  /** Logiciels qui tournent (serveurs, pare-feu…), par identifiant. */
  services = new Map<IdLogiciel | 'dhcp' | 'rip', Service>();
  private ecouteursIcmp = new Set<(source: string, icmp: ICMP, ttl: number) => void>();
  journalParefeu: string[] = [];
  /** Adresse obtenue par DHCP : null tant qu'il n'y a pas de réponse. */
  dhcpEtat: 'inutile' | 'en-cours' | 'obtenue' | 'echec' = 'inutile';
  private idIp = 0;
  actif = true;

  constructor(
    readonly noeud: Noeud,
    readonly reseau: Reseau,
  ) {
    this.interfaces = noeud.cartes.map((carte) => ({ id: carte.id, mac: carte.mac, ip: carte.ip.trim(), masque: carte.masque.trim() }));
    this.passerelle = noeud.passerelle.trim();
    this.dns = noeud.dns.trim();
    this.tcp = new PileTCP(this);
  }

  /** Relaie les paquets des autres machines (routeur, ou « Activer routage des paquets »). */
  get relaie() {
    return this.noeud.routageActif || this.noeud.type === 'routeur' || this.noeud.type === 'domestique';
  }

  get estRouteur() {
    return this.noeud.type === 'routeur' || this.noeud.type === 'domestique';
  }

  get nom() {
    return this.noeud.nom;
  }

  // --- Ce dont TCP a besoin ---------------------------------------------------------------------------------

  maintenant() {
    return this.reseau.maintenant();
  }
  attendre(ms: number) {
    return this.reseau.attendre(ms);
  }
  planifier(ms: number, fn: () => void) {
    return this.reseau.planifier(ms, fn);
  }
  notifier() {
    this.reseau.notifier();
  }

  envoyerTCP(source: string, destination: string, segment: TCP): boolean {
    return this.envoyerIP({ source, destination, ttl: TTL, id: this.nouvelId(), protocole: 'TCP', contenu: segment });
  }

  // --- Adresses ---------------------------------------------------------------------------------------------

  private nouvelId() {
    this.idIp = (this.idIp + 1) % 65536;
    return this.idIp;
  }

  interfaceValide(carte: InterfaceActive) {
    return ipValide(carte.ip) && carte.ip !== IP_NULLE && masqueValide(carte.masque);
  }

  estMonAdresse(ip: string) {
    return ip.startsWith('127.') || this.interfaces.some((carte) => carte.ip === ip);
  }

  /** Adresse locale utilisée pour joindre `destination`. */
  ipVers(destination: string): string | null {
    if (this.estMonAdresse(destination)) return destination.startsWith('127.') ? '127.0.0.1' : destination;
    const route = this.chercherRoute(destination);
    return route ? route.carte.ip : null;
  }

  // --- Table de routage -------------------------------------------------------------------------------------

  /** Table de routage complète, comme `route` l'affiche : entrées automatiques, manuelles, apprises par RIP. */
  tableRoutage(): LigneRoutage[] {
    const lignes: LigneRoutage[] = [];
    for (const route of this.noeud.routage.routes) {
      if (ipValide(route.destination) && masqueValide(route.masque)) lignes.push({ ...route, origine: 'manuelle' });
    }
    for (const carte of this.interfaces) {
      if (!this.interfaceValide(carte)) continue;
      lignes.push({ destination: reseau(carte.ip, carte.masque), masque: carte.masque, passerelle: carte.ip, interface: carte.ip, origine: 'auto' });
      lignes.push({ destination: carte.ip, masque: '255.255.255.255', passerelle: '127.0.0.1', interface: '127.0.0.1', origine: 'auto' });
    }
    lignes.push({ destination: '127.0.0.0', masque: '255.0.0.0', passerelle: '127.0.0.1', interface: '127.0.0.1', origine: 'auto' });
    for (const route of this.routesRip) lignes.push({ ...route, origine: 'rip' });
    if (ipValide(this.passerelle) && this.passerelle !== IP_NULLE) {
      const carte =
        this.interfaces.find((c) => this.interfaceValide(c) && memeReseau(c.ip, this.passerelle, c.masque)) ??
        this.interfaces.find((c) => this.interfaceValide(c));
      if (carte) lignes.push({ destination: '0.0.0.0', masque: '0.0.0.0', passerelle: this.passerelle, interface: carte.ip, origine: 'auto' });
    }
    return lignes;
  }

  /** Meilleure route vers `destination` : le masque le plus long l'emporte. */
  chercherRoute(destination: string): { carte: InterfaceActive; prochain: string } | null {
    let meilleure: LigneRoutage | null = null;
    for (const ligne of this.tableRoutage()) {
      if (ligne.interface === '127.0.0.1') continue;
      if (!dansReseau(destination, ligne.destination, ligne.masque)) continue;
      if (!meilleure || longueurMasque(ligne.masque) > longueurMasque(meilleure.masque)) meilleure = ligne;
    }
    if (!meilleure) return null;
    const carte = this.interfaces.find((c) => c.ip === meilleure!.interface && this.interfaceValide(c));
    if (!carte) return null;
    const direct = meilleure.passerelle === carte.ip || meilleure.passerelle === '' || meilleure.passerelle === IP_NULLE;
    return { carte, prochain: direct ? destination : meilleure.passerelle };
  }

  // --- Émission ---------------------------------------------------------------------------------------------

  private emettreTrame(carte: InterfaceActive, trame: Trame) {
    this.reseau.journaliser(this.noeud.id, carte.id, trame, 'emis');
    this.reseau.emettre(this.noeud.id, carte.id, trame);
  }

  /** Envoie un paquet IP : livraison locale, diffusion, ou route + ARP. `false` si aucune route. */
  envoyerIP(paquet: IP, carteImposee?: string): boolean {
    if (!this.actif) return false;
    if (this.estMonAdresse(paquet.destination)) {
      this.reseau.planifier(0, () => this.livrer(paquet, null));
      return true;
    }
    if (paquet.destination === IP_DIFFUSION) {
      const cartes = carteImposee ? this.interfaces.filter((c) => c.id === carteImposee) : this.interfaces;
      for (const carte of cartes) {
        const source = paquet.source === IP_NULLE || !paquet.source ? (this.interfaceValide(carte) ? carte.ip : IP_NULLE) : paquet.source;
        this.emettreTrame(carte, { macSource: carte.mac, macDestination: MAC_DIFFUSION, type: 'IP', contenu: { ...paquet, source } });
      }
      return cartes.length > 0;
    }
    const route = this.chercherRoute(paquet.destination);
    if (!route) return false;
    const { carte, prochain } = route;
    if (prochain === diffusionDuReseau(carte.ip, carte.masque) && longueurMasque(carte.masque) < 31) {
      this.emettreTrame(carte, { macSource: carte.mac, macDestination: MAC_DIFFUSION, type: 'IP', contenu: paquet });
      return true;
    }
    const connue = this.arp.get(prochain);
    if (connue) {
      this.emettreTrame(carte, { macSource: carte.mac, macDestination: connue.mac, type: 'IP', contenu: paquet });
      return true;
    }
    this.resoudreArp(prochain, carte, paquet);
    return true;
  }

  private requeteArp(ip: string, carte: InterfaceActive) {
    this.emettreTrame(carte, {
      macSource: carte.mac,
      macDestination: MAC_DIFFUSION,
      type: 'ARP',
      contenu: { op: 'requete', macSource: carte.mac, ipSource: carte.ip, macCible: '00:00:00:00:00:00', ipCible: ip },
    });
  }

  /** Paquet mis de côté le temps de trouver l'adresse MAC du prochain saut (trois requêtes ARP au plus). */
  private resoudreArp(ip: string, carte: InterfaceActive, paquet: IP) {
    const attente = this.attenteArp.get(ip);
    if (attente) {
      attente.paquets.push({ paquet, carte });
      return;
    }
    const nouvelle: EnAttenteArp = { paquets: [{ paquet, carte }], essais: 1 };
    this.attenteArp.set(ip, nouvelle);
    this.requeteArp(ip, carte);
    const relance = () => {
      if (this.attenteArp.get(ip) !== nouvelle) return;
      if (nouvelle.essais >= 3) {
        this.attenteArp.delete(ip);
        return;
      }
      nouvelle.essais += 1;
      this.requeteArp(ip, carte);
      this.reseau.planifier(1000, relance);
    };
    this.reseau.planifier(1000, relance);
  }

  private apprendre(ip: string, mac: string) {
    if (!ipValide(ip) || ip === IP_NULLE) return;
    this.arp.set(ip, { ip, mac, statique: false, temps: this.reseau.maintenant() });
    const attente = this.attenteArp.get(ip);
    if (attente) {
      this.attenteArp.delete(ip);
      for (const { paquet, carte } of attente.paquets) {
        this.emettreTrame(carte, { macSource: carte.mac, macDestination: mac, type: 'IP', contenu: paquet });
      }
    }
    this.reseau.notifier();
  }

  /** Table ARP comme `arp` l'affiche (entrées trop anciennes oubliées). */
  tableArp(): EntreeArp[] {
    const maintenant = this.reseau.maintenant();
    for (const [ip, entree] of this.arp) if (!entree.statique && maintenant - entree.temps > DUREE_ARP) this.arp.delete(ip);
    return [...this.arp.values()];
  }

  envoyerUDP(destination: string, datagramme: UDP, options: { source?: string; carte?: string } = {}): boolean {
    const source = options.source ?? (destination === IP_DIFFUSION ? IP_NULLE : (this.ipVers(destination) ?? IP_NULLE));
    return this.envoyerIP({ source, destination, ttl: TTL, id: this.nouvelId(), protocole: 'UDP', contenu: datagramme }, options.carte);
  }

  envoyerICMP(destination: string, icmp: ICMP, ttl = TTL, source?: string): boolean {
    const ip = source ?? this.ipVers(destination);
    if (!ip) return false;
    return this.envoyerIP({ source: ip, destination, ttl, id: this.nouvelId(), protocole: 'ICMP', contenu: icmp });
  }

  ecouterIcmp(ecouteur: (source: string, icmp: ICMP, ttl: number) => void): () => void {
    this.ecouteursIcmp.add(ecouteur);
    return () => this.ecouteursIcmp.delete(ecouteur);
  }

  ouvrirUDP(port?: number): SocketUDP {
    const numero = port ?? this.portUdpLibre();
    if (this.udp.has(numero)) throw new Error(`Le port UDP ${numero} est déjà utilisé.`);
    const socket = new SocketUDP(this, numero);
    this.udp.set(numero, socket);
    return socket;
  }

  private portUdpLibre() {
    for (;;) {
      const port = 1024 + Math.floor(Math.random() * 64000);
      if (!this.udp.has(port)) return port;
    }
  }

  // --- Réception --------------------------------------------------------------------------------------------

  recevoirTrame(carteId: string, trame: Trame) {
    if (!this.actif) return;
    const carte = this.interfaces.find((c) => c.id === carteId);
    if (!carte) return;
    if (trame.macDestination !== MAC_DIFFUSION && trame.macDestination !== carte.mac) return;
    this.reseau.journaliser(this.noeud.id, carte.id, trame, 'recu');
    if (trame.type === 'ARP') {
      const arp = trame.contenu;
      const pourMoi = this.interfaceValide(carte) && arp.ipCible === carte.ip;
      if (pourMoi || this.arp.has(arp.ipSource) || this.attenteArp.has(arp.ipSource)) this.apprendre(arp.ipSource, arp.macSource);
      if (arp.op === 'requete' && pourMoi) {
        this.emettreTrame(carte, {
          macSource: carte.mac,
          macDestination: arp.macSource,
          type: 'ARP',
          contenu: { op: 'reponse', macSource: carte.mac, ipSource: carte.ip, macCible: arp.macSource, ipCible: arp.ipSource },
        });
      }
      return;
    }
    const paquet = trame.contenu;
    // Routeur domestique : ce qui arrive côté Internet pour son adresse passe d'abord par la traduction (NAT).
    if (this.noeud.type === 'domestique' && carte === this.interfaces[0] && paquet.destination === carte.ip) {
      const traduit = this.natEntrant(paquet);
      if (traduit) {
        if (this.parefeuAccepte(paquet, carte, false)) this.relayer(traduit, carte, true);
        return;
      }
    }
    const pourMoi =
      this.estMonAdresse(paquet.destination) ||
      paquet.destination === IP_DIFFUSION ||
      (this.interfaceValide(carte) && paquet.destination === diffusionDuReseau(carte.ip, carte.masque)) ||
      (!this.interfaceValide(carte) && trame.macDestination === carte.mac);
    if (pourMoi) {
      if (!this.parefeuAccepte(paquet, carte, true)) return;
      this.livrer(paquet, carte);
      return;
    }
    if (this.relaie) this.relayer(paquet, carte);
  }

  /** Paquet pour une autre machine, envoyé vers le saut suivant (TTL diminuée de 1). */
  private relayer(paquet: IP, entree: InterfaceActive, dejaFiltre = false) {
    if (!dejaFiltre && !this.parefeuAccepte(paquet, entree, false)) return;
    if (paquet.ttl <= 1) {
      if (!(paquet.protocole === 'ICMP' && paquet.contenu.type !== 8 && paquet.contenu.type !== 0)) {
        this.envoyerICMP(paquet.source, { type: 11, code: 0, id: 0, seq: paquet.protocole === 'ICMP' ? paquet.contenu.seq : 0, origine: paquet.destination }, TTL, entree.ip);
      }
      return;
    }
    let suivant = { ...paquet, ttl: paquet.ttl - 1 } as IP;
    if (this.noeud.type === 'domestique' && entree === this.interfaces[1]) {
      const route = this.chercherRoute(suivant.destination);
      if (route?.carte === this.interfaces[0]) suivant = this.natSortant(suivant, route.carte.ip);
    }
    if (!this.envoyerIP(suivant)) {
      this.envoyerICMP(paquet.source, { type: 3, code: 0, id: 0, seq: 0, origine: paquet.destination }, TTL, entree.ip);
    }
  }

  /** Paquet arrivé à destination : à ICMP, UDP ou TCP. */
  private livrer(paquet: IP, carte: InterfaceActive | null) {
    if (paquet.protocole === 'ICMP') {
      const icmp = paquet.contenu;
      if (icmp.type === 8) {
        if (paquet.destination === IP_DIFFUSION) return;
        this.envoyerICMP(paquet.source, { type: 0, code: 0, id: icmp.id, seq: icmp.seq }, TTL, paquet.destination);
        return;
      }
      for (const ecouteur of [...this.ecouteursIcmp]) ecouteur(paquet.source, icmp, paquet.ttl);
      return;
    }
    if (paquet.protocole === 'UDP') {
      const udp = paquet.contenu;
      const socket = this.udp.get(udp.portDestination);
      if (socket) socket.arrivee(paquet.source, udp.portSource, udp.donnees);
      else if (paquet.destination !== IP_DIFFUSION && carte && paquet.destination !== diffusionDuReseau(carte.ip, carte.masque)) {
        this.envoyerICMP(paquet.source, { type: 3, code: 3, id: 0, seq: 0, origine: paquet.destination });
      }
      return;
    }
    this.tcp.recevoir(paquet.source, paquet.destination, paquet.contenu);
  }

  // --- Traduction d'adresses (routeur domestique) -----------------------------------------------------------

  /** Table NAT : port côté Internet → machine du réseau local (connexions sortantes et redirections). */
  nat: EntreeNat[] = [];

  private cleNat(paquet: IP): { port: number; portDistant: number } | null {
    if (paquet.protocole === 'ICMP') return paquet.contenu.type === 8 || paquet.contenu.type === 0 ? { port: paquet.contenu.id, portDistant: 0 } : null;
    return { port: paquet.contenu.portSource, portDistant: paquet.contenu.portDestination };
  }

  /** Paquet du réseau local vers Internet : il part avec l'adresse du routeur et un port choisi par lui. */
  private natSortant(paquet: IP, ipWan: string): IP {
    const cle = this.cleNat(paquet);
    if (!cle) return { ...paquet, source: ipWan } as IP;
    let entree = this.nat.find((e) => e.protocole === paquet.protocole && e.ipLocale === paquet.source && e.portLocal === cle.port);
    if (!entree) {
      let port = 0;
      do port = 30000 + Math.floor(Math.random() * 30000);
      while (this.nat.some((e) => e.portExterne === port && e.protocole === paquet.protocole));
      entree = { protocole: paquet.protocole, portExterne: port, ipLocale: paquet.source, portLocal: cle.port, ipDistante: paquet.destination, maj: 0, statique: false };
      this.nat.push(entree);
    }
    entree.maj = this.reseau.maintenant();
    entree.ipDistante = paquet.destination;
    this.reseau.notifier();
    if (paquet.protocole === 'ICMP') return { ...paquet, source: ipWan, contenu: { ...paquet.contenu, id: entree.portExterne } };
    return { ...paquet, source: ipWan, contenu: { ...paquet.contenu, portSource: entree.portExterne } } as IP;
  }

  /** Paquet d'Internet pour l'adresse du routeur : vers la machine locale si la table NAT ou une redirection le dit. */
  private natEntrant(paquet: IP): IP | null {
    const port = paquet.protocole === 'ICMP' ? (paquet.contenu.type === 0 ? paquet.contenu.id : -1) : paquet.contenu.portDestination;
    if (port < 0) return null;
    let entree = this.nat.find((e) => e.protocole === paquet.protocole && e.portExterne === port);
    if (!entree && paquet.protocole !== 'ICMP') {
      const redirection = (this.noeud.redirections ?? []).find((r) => r.protocole === paquet.protocole && Number(r.portExterne) === port && ipValide(r.ipLocale));
      if (redirection) {
        entree = { protocole: paquet.protocole, portExterne: port, ipLocale: redirection.ipLocale, portLocal: Number(redirection.portLocal) || port, ipDistante: paquet.source, maj: 0, statique: true };
        this.nat.push(entree);
      }
    }
    if (!entree) return null;
    entree.maj = this.reseau.maintenant();
    this.reseau.notifier();
    if (paquet.protocole === 'ICMP') return { ...paquet, destination: entree.ipLocale, contenu: { ...paquet.contenu, id: entree.portLocal } };
    return { ...paquet, destination: entree.ipLocale, contenu: { ...paquet.contenu, portDestination: entree.portLocal } } as IP;
  }

  // --- Pare-feu ---------------------------------------------------------------------------------------------

  configParefeu(): ConfigParefeu | null {
    const brut = this.noeud.logiciels.parefeu as Partial<ConfigParefeu> | undefined;
    if (!brut) return null;
    const config = { ...PAREFEU_DEFAUT(), ...brut };
    return config.actif ? config : null;
  }

  private noterParefeu(message: string) {
    this.journalParefeu.push(`${horodatage(this.reseau.maintenant())}  ${message}`);
    if (this.journalParefeu.length > 500) this.journalParefeu.shift();
    this.reseau.notifier();
  }

  private adresseCorrespond(ip: string, regleIp: string, masque: string): boolean {
    if (!regleIp.trim()) return true;
    if (regleIp.trim() === MEME_RESEAU) return this.interfaces.some((c) => this.interfaceValide(c) && memeReseau(ip, c.ip, c.masque));
    return dansReseau(ip, regleIp.trim(), masque.trim() || '255.255.255.255');
  }

  /**
   * Le pare-feu laisse-t-il passer ce paquet (arrivé par `carte`, pour la machine ou à relayer) ? Mêmes règles que
   * Filius : ICMP rejeté seulement si « Filtrer les paquets ICMP » ; TCP filtré sur les seules demandes de
   * connexion (SYN) si « Ne filtrer que les paquets SYN » ; UDP filtré si demandé, une règle avec un port valant
   * aussi pour les réponses ; première règle satisfaite appliquée, sinon la règle par défaut.
   */
  parefeuAccepte(paquet: IP, carte: InterfaceActive, local: boolean): boolean {
    const config = this.configParefeu();
    if (!config) return true;
    if (this.estRouteur && config.interfaces.length > 0 && !config.interfaces.includes(carte.id)) return true;
    if (paquet.protocole === 'ICMP') {
      if (!config.bloquerIcmp) return true;
      this.noterParefeu(`Paquet ICMP rejeté : ${paquet.source} -> ${paquet.destination} (code : ${paquet.contenu.code}, type : ${paquet.contenu.type})`);
      return false;
    }
    const t = paquet.contenu;
    if (paquet.protocole === 'TCP' && config.seulementConnexions && !(paquet.contenu.drapeaux.syn && !paquet.contenu.drapeaux.ack)) return true;
    if (paquet.protocole === 'UDP' && !config.filtrerUdp) return true;
    // Réponses DHCP : nécessaires pour obtenir une adresse.
    if (local && paquet.protocole === 'UDP' && t.portDestination === PORT_DHCP_CLIENT) return true;
    for (const [i, regle] of config.regles.entries()) {
      if (regle.protocole !== 'tous' && regle.protocole !== paquet.protocole) continue;
      const port = regle.port.trim() ? Number(regle.port) : null;
      const requete =
        this.adresseCorrespond(paquet.source, regle.source, regle.masqueSource) &&
        this.adresseCorrespond(paquet.destination, regle.destination, regle.masqueDestination) &&
        (port === null || port === t.portDestination);
      const reponse =
        paquet.protocole === 'UDP' &&
        port !== null &&
        this.adresseCorrespond(paquet.destination, regle.source, regle.masqueSource) &&
        this.adresseCorrespond(paquet.source, regle.destination, regle.masqueDestination) &&
        port === t.portSource;
      if (!requete && !reponse) continue;
      const accepte = regle.action === 'accepter';
      this.noterParefeu(`Une règle s'applique : n° ${i + 1} (${paquet.protocole} ${paquet.source}:${t.portSource} -> ${paquet.destination}:${t.portDestination}) -> ${accepte ? 'accepter' : 'rejeter'}`);
      return accepte;
    }
    const accepte = config.politique === 'accepter';
    if (!accepte || config.regles.length) {
      this.noterParefeu(`Aucune règle n'est satisfaite. Action par défaut appliquée : ${accepte ? 'accepter' : 'rejeter'} (${paquet.protocole} ${paquet.source}:${t.portSource} -> ${paquet.destination}:${t.portDestination})`);
    }
    return accepte;
  }

  // --- Démarrage et arrêt -----------------------------------------------------------------------------------

  demarrer() {
    if (this.noeud.dhcp && (!this.estRouteur || this.noeud.type === 'domestique')) void this.clientDhcp();
    if (this.estRouteur && this.noeud.routage.auto) this.demarrerRip();
  }

  arreter() {
    this.actif = false;
    for (const service of this.services.values()) service.arreter();
    this.services.clear();
    this.tcp.toutFermer();
    for (const socket of [...this.udp.values()]) socket.fermer();
  }

  // --- Client DHCP ------------------------------------------------------------------------------------------

  async clientDhcp(): Promise<boolean> {
    const carte = this.interfaces[0];
    if (!carte) return false;
    this.dhcpEtat = 'en-cours';
    carte.ip = IP_NULLE;
    carte.masque = '0.0.0.0';
    this.passerelle = '';
    this.dns = '';
    this.reseau.notifier();
    this.udp.get(PORT_DHCP_CLIENT)?.fermer();
    const socket = this.ouvrirUDP(PORT_DHCP_CLIENT);
    const lire = (texte: string) => Object.fromEntries(texte.split('\n').map((ligne) => ligne.split(': ').map((s) => s.trim())).filter((p) => p.length === 2)) as Record<string, string>;
    try {
      for (let essai = 0; essai < 3 && this.actif; essai += 1) {
        socket.envoyer(IP_DIFFUSION, PORT_DHCP_SERVEUR, `DHCPDISCOVER\nmac: ${carte.mac}`, { source: IP_NULLE, carte: carte.id });
        const offre = await this.attendreDhcp(socket, 'DHCPOFFER', carte.mac, lire);
        if (!offre) continue;
        socket.envoyer(IP_DIFFUSION, PORT_DHCP_SERVEUR, `DHCPREQUEST\nmac: ${carte.mac}\nip: ${offre.ip}\nserveur: ${offre.serveur}`, { source: IP_NULLE, carte: carte.id });
        const accord = await this.attendreDhcp(socket, 'DHCPACK', carte.mac, lire);
        if (!accord) continue;
        carte.ip = accord.ip;
        carte.masque = accord.masque;
        this.passerelle = accord.passerelle ?? '';
        this.dns = accord.dns ?? '';
        this.dhcpEtat = 'obtenue';
        this.reseau.notifier();
        return true;
      }
      // Comme Filius (depuis 2.11) : adresse locale de secours 169.254.x.y.
      this.dhcpEtat = 'echec';
      const octets = carte.mac.split(':').map((h) => parseInt(h, 16));
      carte.ip = `169.254.${(octets[4] % 254) + 1}.${(octets[5] % 254) + 1}`;
      carte.masque = '255.255.0.0';
      this.reseau.signaler(`${this.nom} : aucun serveur DHCP n'a répondu, adresse de secours ${carte.ip}.`);
      this.reseau.notifier();
      return false;
    } finally {
      socket.fermer();
    }
  }

  private async attendreDhcp(socket: SocketUDP, type: string, mac: string, lire: (t: string) => Record<string, string>) {
    const fin = this.reseau.maintenant() + 3000;
    for (;;) {
      const reste = fin - this.reseau.maintenant();
      if (reste <= 0) return null;
      const message = await socket.recevoir(reste);
      if (!message) return null;
      const [entete] = message.donnees.split('\n');
      const champs = lire(message.donnees);
      if (entete === type && champs.mac === mac) return champs;
      if (entete === 'DHCPNAK' && champs.mac === mac) return null;
    }
  }

  // --- Routage automatique (RIP) ----------------------------------------------------------------------------

  private demarrerRip() {
    let socket: SocketUDP;
    try {
      socket = this.ouvrirUDP(PORT_RIP);
    } catch {
      return;
    }
    let actif = true;
    const annoncer = () => {
      for (const carte of this.interfaces) {
        if (!this.interfaceValide(carte)) continue;
        const routes: string[] = [];
        for (const autre of this.interfaces) {
          if (autre !== carte && this.interfaceValide(autre)) routes.push(`${reseau(autre.ip, autre.masque)} ${autre.masque} 1`);
        }
        // Horizon partagé : une route n'est pas annoncée sur l'interface par laquelle elle a été apprise.
        for (const route of this.routesRip) if (route.interface !== carte.ip) routes.push(`${route.destination} ${route.masque} ${route.metrique + 1}`);
        socket.envoyer(diffusionDuReseau(carte.ip, carte.masque), PORT_RIP, `RIP RESPONSE\n${routes.join('\n')}`, { source: carte.ip });
      }
    };
    const recevoir = async () => {
      while (actif) {
        const message = await socket.recevoir(Infinity);
        if (!message) return;
        const carte = this.interfaces.find((c) => this.interfaceValide(c) && memeReseau(c.ip, message.ip, c.masque));
        if (!carte || this.estMonAdresse(message.ip)) continue;
        const [entete, ...lignes] = message.donnees.split('\n');
        if (entete !== 'RIP RESPONSE') continue;
        let change = false;
        for (const ligne of lignes) {
          const [destination, masque, texteMetrique] = ligne.split(' ');
          const metrique = Number(texteMetrique);
          if (!ipValide(destination) || !masqueValide(masque) || !(metrique < 16)) continue;
          if (this.interfaces.some((c) => this.interfaceValide(c) && reseau(c.ip, c.masque) === destination && c.masque === masque)) continue;
          const existante = this.routesRip.find((r) => r.destination === destination && r.masque === masque);
          const expire = this.reseau.maintenant() + 30_000;
          if (!existante) {
            this.routesRip.push({ destination, masque, passerelle: message.ip, interface: carte.ip, metrique, expire });
            change = true;
          } else if (existante.passerelle === message.ip || metrique < existante.metrique) {
            if (existante.metrique !== metrique || existante.passerelle !== message.ip) change = true;
            Object.assign(existante, { passerelle: message.ip, interface: carte.ip, metrique, expire });
          }
        }
        if (change) {
          this.reseau.notifier();
          annoncer();
        }
      }
    };
    const periodique = () => {
      if (!actif) return;
      const maintenant = this.reseau.maintenant();
      const avant = this.routesRip.length;
      this.routesRip = this.routesRip.filter((r) => r.expire > maintenant);
      if (this.routesRip.length !== avant) this.reseau.notifier();
      annoncer();
      this.reseau.planifier(10_000, periodique);
    };
    void recevoir();
    this.reseau.planifier(50, periodique);
    this.services.set('rip', {
      arreter: () => {
        actif = false;
        socket.fermer();
      },
    });
  }

  // --- Résolution de noms -----------------------------------------------------------------------------------

  /** Adresse IP d'un nom (DNS), ou l'adresse elle-même. Les renvois vers d'autres serveurs sont suivis. */
  async resoudre(nom: string, type: 'A' | 'MX' = 'A', serveur = this.dns): Promise<string> {
    const nettoye = nom.trim().replace(/\.$/, '');
    if (type === 'A' && ipValide(nettoye)) return nettoye;
    if (type === 'A' && nettoye.toLowerCase() === 'localhost') return '127.0.0.1';
    if (!ipValide(serveur)) throw new Error(`Aucun serveur DNS n'est indiqué pour résoudre « ${nettoye} ».`);
    let cible = serveur;
    for (let saut = 0; saut < 8; saut += 1) {
      const reponse = await requeteDns(this, cible, nettoye, type);
      if (reponse.reponse) return reponse.reponse;
      if (reponse.renvoi) {
        cible = reponse.renvoi;
        continue;
      }
      throw new Error(reponse.erreur ?? `Nom inconnu : ${nettoye}`);
    }
    throw new Error(`Trop de renvois pour ${nettoye}`);
  }
}

export type ReponseDns = { reponse?: string; renvoi?: string; erreur?: string };

let numeroDns = 0;

/** Une question à un serveur DNS (UDP 53), en texte : « QUERY id nom type ». */
export async function requeteDns(hote: Hote, serveur: string, nom: string, type: string): Promise<ReponseDns> {
  const socket = hote.ouvrirUDP();
  numeroDns = (numeroDns + 1) % 65536;
  const id = numeroDns;
  try {
    for (let essai = 0; essai < 2; essai += 1) {
      if (!socket.envoyer(serveur, PORT_DNS, `QUERY ${id} ${nom} ${type}`)) return { erreur: `Aucune route vers le serveur DNS ${serveur}` };
      const fin = hote.reseau.maintenant() + 4000;
      for (;;) {
        const reste = fin - hote.reseau.maintenant();
        if (reste <= 0) break;
        const message = await socket.recevoir(reste);
        if (!message) break;
        const lignes = message.donnees.split('\n');
        const [entete, idTexte] = lignes[0].split(' ');
        if (Number(idTexte) !== id) continue;
        if (entete === 'ANSWER') {
          const valeur = lignes.find((l) => l.startsWith(`${nom} `) || l.toLowerCase().startsWith(`${nom.toLowerCase()} `));
          const champ = (valeur ?? lignes[1] ?? '').split(' ');
          return { reponse: champ[champ.length - 1] };
        }
        if (entete === 'REFERRAL') {
          const glue = lignes.find((l) => / A /.test(` ${l} `));
          const ip = glue?.split(' ').pop();
          if (ip && ipValide(ip)) return { renvoi: ip };
          return { erreur: `Renvoi sans adresse pour ${nom}` };
        }
        return { erreur: `Nom inconnu : ${nom}` };
      }
    }
    return { erreur: `Le serveur DNS ${serveur} ne répond pas` };
  } finally {
    socket.fermer();
  }
}

export function horodatage(ms: number): string {
  const total = Math.floor(ms);
  const h = Math.floor(total / 3_600_000);
  const m = Math.floor(total / 60_000) % 60;
  const s = Math.floor(total / 1000) % 60;
  const milli = total % 1000;
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${deux(h)}:${deux(m)}:${deux(s)}.${String(milli).padStart(3, '0')}`;
}
