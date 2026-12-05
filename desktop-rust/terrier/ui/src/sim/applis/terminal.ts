// Ligne de commande : les commandes de Filius, avec leurs sorties (en français, comme Filius en français).

import { IP_DIFFUSION, ipValide, MAC_DIFFUSION } from '../adresses';
import * as fs from '../fichiers';
import { horodatage, requeteDns, type Hote } from '../hote';
import { lignes } from '../paquets';
import type { Simulation } from '../simulation';

export const AIDE = `Liste des commandes disponibles:
 arp           affiche la table (ARP) de résolution d’adresses
 arpsend       envoyer une réponse de l'ARP
 cd            change le dossier courant
 cls           réinitialiser l'affichage
 copy / cp     copie un fichier
 cat / type    affiche le contenu d’un fichier
 del / rm      supprime une fichier ou un dossier
 dir / ls      liste le contenu du dossier courant
 exit          quitte la ligne de commande
 help          affiche la liste des commandes disponibles
 host          résout un nom d’hôte en adresse IP
 ipconfig      affiche les paramètres du réseau
 mkdir         crée un dossier
 move / mv     déplace/renomme un fichier
 netstat       affiche la liste des connexions en cours
 nslookup      résout un nom d’hôte en adresse IP
 ping          teste la connexion avec un autre ordinateur
 pwd           affiche le chemin du dossier courant
 route         affiche la table de routage
 tcpdump       affiche Échanges de données
 touch         crée un fichier vide
 traceroute    analyse les sauts nécessaires pour atteindre une destination
`;

const USAGES: Record<string, string> = {
  arp: 'arp - affiche ou modifie la table ARP\nUsage: arp [-d [<adresse IP>]] [-a <adresse IP>]\n -d \t efface l’entrée de l’adresse IP, ou toute la table\n -a \t affiche l’entrée de l’adresse IP',
  arpsend: 'arpsend - envoie une réponse ARP\nUsage: arpsend <adresse IP annoncée> <adresse IP destinataire>\n <adresse IP annoncée> adresse à associer à sa propre adresse MAC\n <adresse IP destinataire> machine à qui envoyer la réponse',
  cat: 'cat / type - affiche le contenu d’un fichier\nUsage: cat <nom du fichier>',
  cd: 'cd - change le dossier courant\nUsage: cd <chemin du dossier>',
  copy: 'copy / cp - copie un fichier\nUsage: copy <fichier d’origine> <nouveau nom>',
  del: 'del / rm - supprime un fichier ou un dossier\nUsage: del <fichier | dossier>',
  dir: 'dir / ls - liste le contenu du dossier courant\nUsage: dir [<dossier>]',
  exit: 'exit - quitte la ligne de commande\nUsage: exit',
  help: 'help - affiche la liste des commandes, ou l’aide d’une commande\nUsage: help [<commande>]',
  host: 'host - résout un nom d’hôte en adresse IP\nUsage: host <domaine>\n <domaine> le domaine dont on cherche les enregistrements A et MX',
  ipconfig: 'ipconfig - affiche les paramètres du réseau\nUsage: ipconfig',
  mkdir: 'mkdir - crée un dossier\nUsage: mkdir <nom du dossier>',
  move: 'move / mv - déplace ou renomme un fichier\nUsage: move <fichier> <nouveau nom>',
  netstat: 'netstat - affiche la liste des connexions\nUsage: netstat',
  nslookup: 'nslookup - résout un nom d’hôte en adresse IP\nUsage: nslookup <domaine>',
  ping: 'ping - teste la connexion avec un autre ordinateur\nUsage: ping <adresse IP | nom>',
  pwd: 'pwd - affiche le chemin du dossier courant\nUsage: pwd',
  route: 'route - affiche la table de routage\nUsage: route',
  tcpdump: 'tcpdump - affiche les échanges de données au fil de l’eau (Ctrl+C pour arrêter)\nUsage: tcpdump',
  touch: 'touch - crée un fichier vide\nUsage: touch <nom du fichier>',
  traceroute: 'traceroute - analyse les sauts nécessaires pour atteindre une destination\nUsage: traceroute <adresse IP | nom>',
};
const ALIAS: Record<string, string> = { ls: 'dir', type: 'cat', rm: 'del', cp: 'copy', mv: 'move', cls: 'cls', reset: 'cls' };

const gauche = (texte: string, n: number) => texte.padEnd(n).slice(0, Math.max(n, texte.length));
const droite = (texte: string, n: number) => texte.padStart(n);

export class Terminal {
  dossier = '/';
  enCours = false;
  private interrompu = false;
  historique: string[] = [];

  constructor(
    readonly hote: Hote,
    readonly sim: Simulation,
  ) {}

  get invite() {
    return `${this.dossier}> `;
  }

  interrompre() {
    this.interrompu = true;
  }

  /** Exécute une ligne ; `ecrire` reçoit la sortie au fur et à mesure. Renvoie 'cls' ou 'exit' pour la fenêtre. */
  async executer(ligne: string, ecrire: (texte: string) => void): Promise<'cls' | 'exit' | null> {
    const texte = ligne.trim();
    if (!texte) return null;
    this.historique.push(texte);
    const [brut, ...args] = texte.split(/\s+/);
    const commande = ALIAS[brut.toLowerCase()] ?? brut.toLowerCase();
    this.interrompu = false;
    this.enCours = true;
    try {
      switch (commande) {
        case 'cls':
          return 'cls';
        case 'exit':
          return 'exit';
        case 'help':
          ecrire(args[0] ? (USAGES[ALIAS[args[0]] ?? args[0]] ?? `Commande inconnue : ${args[0]}\n`) + '\n' : AIDE);
          break;
        case 'ipconfig':
          ecrire(this.ipconfig());
          break;
        case 'route':
          ecrire(this.route());
          break;
        case 'arp':
          ecrire(this.arp(args));
          break;
        case 'arpsend':
          ecrire(this.arpsend(args));
          break;
        case 'netstat':
          ecrire(this.netstat());
          break;
        case 'ping':
          await this.ping(args, ecrire);
          break;
        case 'traceroute':
        case 'tracert':
          await this.traceroute(args, ecrire);
          break;
        case 'host':
          await this.host(args, ecrire);
          break;
        case 'nslookup':
          await this.nslookup(args, ecrire);
          break;
        case 'tcpdump':
          await this.tcpdump(ecrire);
          break;
        case 'pwd':
          ecrire(`${this.dossier}\n`);
          break;
        case 'dir':
          ecrire(this.dir(args));
          break;
        case 'cd':
          ecrire(this.cd(args));
          break;
        case 'mkdir':
          ecrire(this.mkdir(args));
          break;
        case 'touch':
          ecrire(this.touch(args));
          break;
        case 'del':
          ecrire(this.del(args));
          break;
        case 'cat':
          ecrire(this.cat(args));
          break;
        case 'copy':
          ecrire(this.copier(args, false));
          break;
        case 'move':
          ecrire(this.copier(args, true));
          break;
        default:
          ecrire(`Commande inconnue : ${brut}\nUtilise la commande 'help' pour afficher la liste des commandes disponibles\n ou utilise 'help <commande>' pour plus d'information a la commande.\n`);
      }
    } catch (erreur) {
      ecrire(`${(erreur as Error).message}\n`);
    } finally {
      this.enCours = false;
    }
    return null;
  }

  // --- Réseau -----------------------------------------------------------------------------------------------

  private ipconfig(): string {
    const h = this.hote;
    const blocs = h.interfaces.map((c) =>
      [`Adresse IP . . .: ${c.ip}`, `Masque . . . . .: ${c.masque}`, `Adresse MAC. . .: ${c.mac}`, `Passerelle . . .: ${h.passerelle}`, `Serveur DNS. . .: ${h.dns}`].join('\n'),
    );
    return `${blocs.join('\n\n')}\n`;
  }

  private route(): string {
    const lignesTable = this.hote
      .tableRoutage()
      .map((r) => `| ${gauche(r.destination, 15)} | ${gauche(r.masque, 15)} | ${gauche(r.passerelle, 15)} | ${gauche(r.interface, 15)} |`);
    return `|   Destination   |     Masque      |    Passerelle   |    Interface    |\n -------------------------------------------------------------------------\n${lignesTable.join('\n')}\n`;
  }

  private arp(args: string[]): string {
    if (args[0] === '-d') {
      if (args[1]) this.hote.arp.delete(args[1]);
      else this.hote.arp.clear();
      this.hote.notifier();
      return '';
    }
    const filtre = args[0] === '-a' ? args[1] : undefined;
    const entrees = [
      ...this.hote.tableArp().map((e) => [e.ip, e.mac] as const),
      ...this.hote.interfaces.map((c) => [c.ip, c.mac] as const),
      [IP_DIFFUSION, MAC_DIFFUSION] as const,
    ].filter(([ip]) => !filtre || ip === filtre);
    const corps = entrees.map(([ip, mac]) => `| ${gauche(ip, 15)}  | ${gauche(mac, 17)} |`).join('\n');
    return `|    Adresse IP    |    Adresse MAC    |\n----------------------------------------\n${corps}\n----------------------------------------\n`;
  }

  /** Réponse ARP forgée (démonstration de l'usurpation ARP, comme Filius). */
  private arpsend(args: string[]): string {
    if (args.length !== 2 || !ipValide(args[0]) || !ipValide(args[1])) return `${USAGES.arpsend}\n`;
    const carte = this.hote.interfaces.find((c) => this.hote.interfaceValide(c)) ?? this.hote.interfaces[0];
    if (!carte) return 'Aucune carte réseau.\n';
    this.sim.journaliser(this.hote.noeud.id, carte.id, {
      macSource: carte.mac,
      macDestination: MAC_DIFFUSION,
      type: 'ARP',
      contenu: { op: 'reponse', macSource: carte.mac, ipSource: args[0], macCible: MAC_DIFFUSION, ipCible: args[1] },
    }, 'emis');
    this.sim.emettre(this.hote.noeud.id, carte.id, {
      macSource: carte.mac,
      macDestination: MAC_DIFFUSION,
      type: 'ARP',
      contenu: { op: 'reponse', macSource: carte.mac, ipSource: args[0], macCible: MAC_DIFFUSION, ipCible: args[1] },
    });
    return `Réponse ARP envoyée : ${args[0]} est à ${carte.mac}\n`;
  }

  private netstat(): string {
    const ligne = (proto: string, local: string, portLocal: string, distant: string, portDistant: string, etat: string) =>
      `| ${gauche(proto, 7)} | ${droite(local, 15)}:${gauche(portLocal, 5)} | ${droite(distant, 15)}:${gauche(portDistant, 5)} | ${gauche(etat, 12)} |`;
    const etats: Record<string, string> = { 'syn-envoye': 'SYN_SENT', 'syn-recu': 'SYN_RCVD', etablie: 'ESTABLISHED', 'fin-envoye': 'FIN_WAIT', fermee: 'CLOSED' };
    const sorties: string[] = [];
    for (const serveur of this.hote.tcp.serveurs.values()) sorties.push(ligne('TCP', '0.0.0.0', String(serveur.port), '-', '-', 'LISTEN'));
    for (const c of this.hote.tcp.connexions.values()) sorties.push(ligne('TCP', c.ipLocale, String(c.portLocal), c.ipDistante, String(c.portDistant), etats[c.etat]));
    for (const socket of this.hote.udp.values()) sorties.push(ligne('UDP', '0.0.0.0', String(socket.port), '-', '-', ''));
    return `| Proto   | Adresse locale        | Adresse distante      | État         |\n--------------------------------------------------------------------------\n${sorties.join('\n')}${sorties.length ? '\n' : ''}`;
  }

  private async resoudreCible(cible: string, ecrire: (t: string) => void): Promise<string | null> {
    if (ipValide(cible)) return cible;
    try {
      return await this.hote.resoudre(cible);
    } catch {
      ecrire('Nom d’hôte non résolu.\nIl se peut qu’aucun serveur DNS ne soit disponible.\n');
      return null;
    }
  }

  private async ping(args: string[], ecrire: (t: string) => void) {
    if (!args[0]) {
      ecrire(`${USAGES.ping}\n`);
      return;
    }
    const cible = args[args.length - 1];
    const ip = await this.resoudreCible(cible, ecrire);
    if (!ip) return;
    if (ip === IP_DIFFUSION && args[0] !== '-b') {
      ecrire('Ping non supporté sur les adresses de diffusion.\n');
      return;
    }
    if (!this.hote.ipVers(ip) && ip !== IP_DIFFUSION) {
      ecrire('Destination inaccessible\n');
      return;
    }
    const id = Math.floor(Math.random() * 60000) + 1;
    ecrire(`PING ${cible} (${ip})`);
    let recus = 0;
    let envoyes = 0;
    for (let seq = 1; seq <= 4 && !this.interrompu; seq += 1) {
      envoyes = seq;
      const debut = this.hote.maintenant();
      const reponse = await new Promise<{ source: string; ttl: number } | null>((resolve) => {
        const arret = this.hote.ecouterIcmp((source, icmp, ttl) => {
          if (icmp.type === 0 && icmp.id === id && icmp.seq === seq) {
            arret();
            minuterie.annuler();
            resolve({ source, ttl });
          }
        });
        const minuterie = this.hote.planifier(2000, () => {
          arret();
          resolve(null);
        }, true);
        this.hote.envoyerICMP(ip, { type: 8, code: 0, id, seq });
      });
      const duree = Math.round(this.hote.maintenant() - debut);
      if (reponse) {
        recus += 1;
        ecrire(`\nFrom ${reponse.source}: icmp_seq=${seq} ttl=${reponse.ttl} time=${duree}ms`);
      } else ecrire(`\nFrom ${cible} (${ip}): icmp_seq=${seq}   -- Timeout!`);
      if (seq < 4 && duree < 1000 && !this.interrompu) await this.hote.attendre(1000 - duree, true);
    }
    const perte = envoyes ? Math.round((1 - recus / envoyes) * 100) : 0;
    ecrire(`\n--- ${cible} Statistiques des paquets ---\n${envoyes} paquets transmis, ${recus} paquets reçus, ${perte}% paquets perdus\n`);
  }

  private async traceroute(args: string[], ecrire: (t: string) => void) {
    if (!args[0]) {
      ecrire(`${USAGES.traceroute}\n`);
      return;
    }
    const cible = args[0];
    let ip: string;
    if (ipValide(cible)) ip = cible;
    else {
      try {
        ip = await this.hote.resoudre(cible);
      } catch {
        ecrire('Erreur: le nom de domaine n’a pas pu être résolu.\n');
        return;
      }
    }
    const sautsMax = 20;
    ecrire(ip === cible ? `Établissement de la connexion avec ${cible} (en ${sautsMax} sauts max.).\n` : `Établissement de la connexion avec ${cible} (${ip}) (en ${sautsMax} sauts max.).\n`);
    const id = Math.floor(Math.random() * 60000) + 1;
    let seq = 42 * 23;
    let echecs = 0;
    let derniere: { source: string; type: number; code: number } | null = null;
    let ttl: number;
    for (ttl = 1; ttl <= sautsMax && !this.interrompu; ttl += 1) {
      ecrire(` ${ttl}    `);
      let trouve = false;
      for (let essai = 0; essai < 3 && !this.interrompu; essai += 1) {
        seq += 1;
        const numero = seq;
        const reponse = await new Promise<{ source: string; type: number; code: number } | null>((resolve) => {
          const arret = this.hote.ecouterIcmp((source, icmp) => {
            const pourMoi = (icmp.type === 0 && icmp.id === id && icmp.seq === numero) || ((icmp.type === 11 || icmp.type === 3) && icmp.seq === numero);
            if (pourMoi) {
              arret();
              minuterie.annuler();
              resolve({ source, type: icmp.type, code: icmp.code });
            }
          });
          const minuterie = this.hote.planifier(2000, () => {
            arret();
            resolve(null);
          }, true);
          const source = this.hote.ipVers(ip);
          if (!source) {
            arret();
            minuterie.annuler();
            resolve({ source: '', type: 3, code: 0 });
            return;
          }
          this.hote.envoyerICMP(ip, { type: 8, code: 0, id, seq: numero }, ttl);
        });
        if (reponse) {
          derniere = reponse;
          echecs = 0;
          trouve = true;
          break;
        }
        echecs += 1;
        ecrire('* ');
      }
      if (trouve && derniere) {
        ecrire(derniere.source);
        if (derniere.type !== 11) break;
      } else if (echecs > 5) break;
      ecrire('\n');
    }
    if (this.interrompu) ecrire('\n\nAnalyse interrompue!\n');
    else if (ttl > sautsMax) ecrire(`\n\n${cible} n’a pas pu être atteint en ${sautsMax} sauts.\n`);
    else if (derniere && derniere.type === 3) {
      const quoi = derniere.code === 0 ? 'Réseau ICMP inaccessible' : derniere.code === 1 ? 'Hôte ICMP inaccessible' : 'Destination ICMP inaccessible';
      ecrire(`\n\nErreur: réponse de ${derniere.source || this.hote.nom}: "${quoi}"\n`);
    } else if (echecs === 0 && derniere) ecrire(ttl === 1 ? `\n\n${cible} a été atteint en un saut.\n` : `\n\n${cible} a été atteint en ${ttl} sauts.\n`);
    else ecrire('\n\nErreur: le saut suivant n’a pas pu être effectué malgré plusieurs tentatives.\n');
  }

  private async host(args: string[], ecrire: (t: string) => void) {
    if (args.length !== 1) {
      ecrire(`${USAGES.host}\n`);
      return;
    }
    let trouves = 0;
    try {
      const a = await this.hote.resoudre(args[0]);
      ecrire(`${args[0]} a pour adresse IP ${a}\n`);
      trouves += 1;
    } catch {
      // Pas d'enregistrement A : on cherche quand même un MX.
    }
    try {
      const mx = await this.hote.resoudre(args[0], 'MX');
      ecrire(`${args[0]} le courrier est traité par ${mx}\n`);
      trouves += 1;
    } catch {
      // Pas d'enregistrement MX.
    }
    if (!trouves) ecrire('Nom d’hôte non résolu.\nIl se peut qu’aucun serveur DNS ne soit disponible.\n');
  }

  private async nslookup(args: string[], ecrire: (t: string) => void) {
    if (args.length !== 1) {
      ecrire(`${USAGES.nslookup}\n`);
      return;
    }
    const serveur = this.hote.dns;
    ecrire(`Server:\t\t${serveur}\nAddress:\t${serveur}#53\n\n`);
    if (!ipValide(serveur)) {
      ecrire('Nom d’hôte non résolu.\nIl se peut qu’aucun serveur DNS ne soit disponible.\n');
      return;
    }
    const premiere = await requeteDns(this.hote, serveur, args[0], 'A');
    try {
      const ip = premiere.reponse ?? (await this.hote.resoudre(args[0]));
      ecrire(`Non-authoritative Answer:\nName:\t${args[0]}\nAddress: ${ip}\n`);
    } catch {
      ecrire(`** server can't find ${args[0]}: NXDOMAIN\n`);
    }
  }

  /** Échanges de cette machine affichés au fil de l'eau, jusqu'à Ctrl+C. */
  private async tcpdump(ecrire: (t: string) => void) {
    ecrire('Avorter avec Ctrl+C\n');
    const journal = () => this.sim.journaux.get(this.hote.noeud.id) ?? [];
    let vus = journal().length ? journal()[journal().length - 1].n : 0;
    while (!this.interrompu && this.sim.demarree) {
      await new Promise<void>((resolve) => {
        const arret = this.sim.abonner(() => {
          arret();
          resolve();
        });
        const minuterie = setTimeout(() => {
          arret();
          resolve();
        }, 200);
        void minuterie;
      });
      for (const entree of journal()) {
        if (entree.n <= vus) continue;
        vus = entree.n;
        const haut = lignes(entree.trame).at(-1)!;
        ecrire(`${entree.n} ${horodatage(entree.temps)} ${haut.source} > ${haut.destination} ${haut.protocole} ${haut.commentaire}\n`);
      }
    }
  }

  // --- Fichiers ---------------------------------------------------------------------------------------------

  private get racine() {
    return this.hote.noeud.fichiers;
  }

  private dir(args: string[]): string {
    const chemin = fs.normaliserChemin(args[0] ?? '.', this.dossier);
    const dossier = fs.dossier(this.racine, chemin);
    if (!dossier) return 'Dossier inexistant\n';
    if (!dossier.enfants.length) return 'Dossier vide\n';
    const lignesDir = fs.trier(dossier.enfants).map((e) => {
      const fin = e.type === 'dossier' ? '[dir]' : String(fs.tailleDe(e));
      return `${e.nom}${'.'.repeat(Math.max(1, 40 - e.nom.length))}${fin}`;
    });
    const dossiers = dossier.enfants.filter((e) => e.type === 'dossier').length;
    return `Dossier ${chemin}:\n${lignesDir.join('\n')}\n\nNombre de dossiers:${dossiers}\nNombre de fichiers:${dossier.enfants.length - dossiers}\n`;
  }

  private cd(args: string[]): string {
    if (!args[0]) return `${this.dossier}\n`;
    const chemin = fs.normaliserChemin(args.join(' '), this.dossier);
    if (!fs.dossier(this.racine, chemin)) return 'Dossier inexistant\n';
    this.dossier = chemin;
    return '';
  }

  private mkdir(args: string[]): string {
    if (!args[0]) return 'Saisir un nom de dossier\n';
    const chemin = fs.normaliserChemin(args.join(' '), this.dossier);
    if (fs.trouver(this.racine, chemin)) return 'Dossier déjà existant\n';
    try {
      fs.creerDossier(this.racine, chemin);
      this.hote.notifier();
      return 'Dossier créé\n';
    } catch {
      return 'Erreur de création du dossier\n';
    }
  }

  private touch(args: string[]): string {
    if (!args[0]) return 'Saisir un nom de fichier\n';
    const chemin = fs.normaliserChemin(args.join(' '), this.dossier);
    if (fs.trouver(this.racine, chemin)) return 'Fichier déjà existant\n';
    try {
      fs.ecrire(this.racine, chemin, '');
      this.hote.notifier();
      return 'Fichier créé\n';
    } catch {
      return 'Erreur de Touch\n';
    }
  }

  private del(args: string[]): string {
    if (!args[0]) return `${USAGES.del}\n`;
    const ok = fs.supprimer(this.racine, fs.normaliserChemin(args.join(' '), this.dossier));
    this.hote.notifier();
    return ok ? 'Fichier supprimé avec succès.\n' : 'Fichier inexistant ou n’ayant pas pu être supprimé.\n';
  }

  private cat(args: string[]): string {
    if (!args[0]) return `${USAGES.cat}\n`;
    const fichier = fs.fichier(this.racine, fs.normaliserChemin(args.join(' '), this.dossier));
    if (!fichier) return "Fichier n'existe pas\n";
    if (fichier.binaire) return `(fichier binaire, ${fs.tailleDe(fichier)} octets)\n`;
    return fichier.contenu.endsWith('\n') ? fichier.contenu : `${fichier.contenu}\n`;
  }

  private copier(args: string[], deplacer: boolean): string {
    if (args.length !== 2) return `${USAGES[deplacer ? 'move' : 'copy']}\n`;
    const source = fs.fichier(this.racine, fs.normaliserChemin(args[0], this.dossier));
    if (!source) return deplacer ? 'Le fichier n’a pas pu être déplacé/renommé.\n' : 'Le fichier n’a pas pu être copié.\n';
    let cible = fs.normaliserChemin(args[1], this.dossier);
    if (fs.dossier(this.racine, cible)) cible = `${cible.replace(/\/$/, '')}/${source.nom}`;
    try {
      fs.ecrire(this.racine, cible, source.contenu, source.binaire);
      if (deplacer && fs.normaliserChemin(args[0], this.dossier).toLowerCase() !== cible.toLowerCase()) fs.supprimer(this.racine, fs.normaliserChemin(args[0], this.dossier));
      this.hote.notifier();
      return deplacer ? 'Fichier déplacé/renommé avec succès.\n' : 'Fichier copié avec succès.\n';
    } catch {
      return deplacer ? 'Le fichier n’a pas pu être déplacé/renommé.\n' : 'Le fichier n’a pas pu être copié.\n';
    }
  }
}
