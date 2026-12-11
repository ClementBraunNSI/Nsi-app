// Logiciels serveurs : serveur web (HTTP), serveur DNS, serveur DHCP, serveur de messagerie (SMTP et POP3),
// serveur echo, pair à pair. Leurs réglages et leurs données (boîtes aux lettres…) vivent dans le projet ; ce qui
// tourne (sockets, connexions) vit dans la simulation.

import { IP_DIFFUSION, comparerIp, dansReseau, ipSuivante, ipValide, lireIp, memeReseau } from '../adresses';
import * as fs from '../fichiers';
import { horodatage, PORT_DHCP_CLIENT, PORT_DHCP_SERVEUR, PORT_DNS, requeteDns, type Hote, type Service, type SocketUDP } from '../hote';
import type { ConfigDhcp, IdLogiciel } from '../projet';
import { ErreurTCP, type ConnexionTCP, type ServeurTCP } from '../tcp';

export abstract class Serveur implements Service {
  journal: string[] = [];
  enMarche = false;

  constructor(readonly hote: Hote) {}

  noter(message: string) {
    this.journal.push(`${horodatage(this.hote.reseau.maintenant())}  ${message}`);
    if (this.journal.length > 500) this.journal.shift();
    this.hote.notifier();
  }

  abstract demarrer(): void;
  abstract arreter(): void;
}

/** Instance du logiciel sur cette machine pendant la simulation (créée au premier appel). */
export function service<T extends Service>(hote: Hote, id: IdLogiciel | 'dhcp', fabrique: (hote: Hote) => T): T {
  let existant = hote.services.get(id) as T | undefined;
  if (!existant) {
    existant = fabrique(hote);
    hote.services.set(id, existant);
  }
  return existant;
}

function config<T extends object>(hote: Hote, id: IdLogiciel, defaut: T): T {
  const logiciels = hote.noeud.logiciels;
  const actuel = (logiciels[id] ?? {}) as Partial<T>;
  const complet = { ...defaut, ...actuel } as T;
  logiciels[id] = complet as Record<string, unknown>;
  return complet;
}

/** Boucle d'acceptation d'un serveur TCP : chaque connexion est traitée à part. */
async function accepterTout(serveur: ServeurTCP, traiter: (connexion: ConnexionTCP) => Promise<void>) {
  for (;;) {
    const connexion = await serveur.accepter();
    if (!connexion) return;
    void traiter(connexion)
      .catch(() => {})
      .finally(() => {
        if (connexion.etat === 'etablie') void connexion.fermer();
      });
  }
}

// --- Serveur web ----------------------------------------------------------------------------------------------

export type HoteVirtuel = { nom: string; dossier: string };
export type ConfigWeb = { demarre: boolean; port: number; hotesVirtuels: HoteVirtuel[] };

export const PAGE_ACCUEIL_WEB = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Bienvenue</title>
  <style>
    body { font-family: sans-serif; background: #f7f4ef; color: #14110e; margin: 40px; }
    h1 { color: #ea580c; }
    code { background: #efe9e0; padding: 2px 5px; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>Le serveur web fonctionne !</h1>
  <p>Cette page est le fichier <code>/webserver/index.html</code> de cette machine.</p>
  <p>Modifiez-la avec l'éditeur de texte, ou ajoutez d'autres pages dans le dossier <code>webserver</code>.</p>
</body>
</html>
`;

export function installerServeurWeb(hote: { noeud: { fichiers: fs.Element & { type: 'dossier' } } }) {
  const racine = hote.noeud.fichiers;
  if (!fs.dossier(racine, '/webserver')) fs.creerDossier(racine, '/webserver');
  if (!fs.fichier(racine, '/webserver/index.html')) fs.ecrire(racine, '/webserver/index.html', PAGE_ACCUEIL_WEB);
}

const pageErreur = (code: number, texte: string, detail: string) =>
  `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${code} ${texte}</title></head><body><h1>${code} ${texte}</h1><p>${detail}</p></body></html>`;

export class ServeurWeb extends Serveur {
  private ecoute: ServeurTCP | null = null;

  get config(): ConfigWeb {
    return config<ConfigWeb>(this.hote, 'serveurWeb', { demarre: false, port: 80, hotesVirtuels: [] });
  }

  demarrer() {
    if (this.enMarche) return;
    try {
      this.ecoute = this.hote.tcp.ecouter(Number(this.config.port) || 80);
    } catch (erreur) {
      this.noter(String((erreur as Error).message));
      return;
    }
    this.enMarche = true;
    this.config.demarre = true;
    this.noter(`Serveur web démarré (port ${this.config.port || 80}).`);
    void accepterTout(this.ecoute, (connexion) => this.traiter(connexion));
  }

  arreter() {
    this.ecoute?.fermer();
    this.ecoute = null;
    if (this.enMarche) this.noter('Serveur web arrêté.');
    this.enMarche = false;
  }

  /** Dossier servi pour ce nom de site (hôtes virtuels), `/webserver` sinon. */
  private dossierPour(hoteDemande: string): string {
    const nom = hoteDemande.split(':')[0].toLowerCase();
    const virtuel = this.config.hotesVirtuels.find((h) => h.nom.trim().toLowerCase() === nom);
    return virtuel ? fs.normaliserChemin(virtuel.dossier) : '/webserver';
  }

  private async traiter(connexion: ConnexionTCP) {
    const requete = await connexion.lireLigne(30_000);
    if (!requete) return;
    const entetes: Record<string, string> = {};
    for (;;) {
      const ligne = await connexion.lireLigne(30_000);
      if (ligne === null || ligne === '') break;
      const deuxPoints = ligne.indexOf(':');
      if (deuxPoints > 0) entetes[ligne.slice(0, deuxPoints).trim().toLowerCase()] = ligne.slice(deuxPoints + 1).trim();
    }
    const [methode, cible = '/'] = requete.split(' ');
    let corpsRequete = '';
    if (entetes['content-length']) corpsRequete = await connexion.lireOctets(Number(entetes['content-length']) || 0, 30_000);
    const chemin = decodeURIComponent(cible.split('?')[0].split('#')[0]);
    const dossierSite = this.dossierPour(entetes.host ?? '');
    let complet = fs.normaliserChemin(`${dossierSite}/${chemin}`);
    if (!complet.toLowerCase().startsWith(dossierSite.toLowerCase())) complet = dossierSite;
    let element = fs.trouver(this.hote.noeud.fichiers, complet);
    if (element?.type === 'dossier') {
      element = fs.trouver(this.hote.noeud.fichiers, `${complet}/index.html`) ?? fs.trouver(this.hote.noeud.fichiers, `${complet}/index.htm`);
    }
    let statut = '200 OK';
    let type = 'text/html; charset=utf-8';
    let corps: string;
    let binaire = false;
    if (methode !== 'GET' && methode !== 'POST' && methode !== 'HEAD') {
      statut = '501 Not Implemented';
      corps = pageErreur(501, 'Not Implemented', `Méthode ${methode} non prise en charge.`);
    } else if (!element || element.type !== 'fichier') {
      statut = '404 Not Found';
      corps = pageErreur(404, 'Not Found', `La page ${chemin} n'existe pas sur ce serveur.`);
    } else {
      corps = element.contenu;
      binaire = Boolean(element.binaire);
      const mime = fs.typeMime(element.nom);
      type = mime.startsWith('text/') ? `${mime}; charset=utf-8` : mime;
    }
    if (methode === 'POST' && corpsRequete) this.noter(`${connexion.ipDistante} : données envoyées « ${corpsRequete.slice(0, 80)} »`);
    const entetesReponse = [`HTTP/1.1 ${statut}`, 'Server: Terrier', `Content-Type: ${type}`, `Content-Length: ${corps.length}`];
    if (binaire) entetesReponse.push('Content-Transfer-Encoding: base64');
    entetesReponse.push('Connection: close');
    await connexion.envoyer(`${entetesReponse.join('\r\n')}\r\n\r\n${methode === 'HEAD' ? '' : corps}`);
    this.noter(`${connexion.ipDistante} : ${methode} ${cible} → ${statut.split(' ')[0]}`);
  }
}

// --- Serveur DNS ----------------------------------------------------------------------------------------------

export type EnregistrementDns = { nom: string; type: 'A' | 'MX' | 'NS'; valeur: string };
export type ConfigDns = { demarre: boolean; recursif: boolean; enregistrements: EnregistrementDns[] };

const nomDns = (nom: string) => nom.trim().toLowerCase().replace(/\.$/, '') || '.';

/** `nom` appartient au domaine `domaine` (« . » : tous les noms). */
function dansDomaine(nom: string, domaine: string) {
  const d = nomDns(domaine);
  return d === '.' || nom === d || nom.endsWith(`.${d}`);
}

export class ServeurDns extends Serveur {
  private socket: SocketUDP | null = null;

  get config(): ConfigDns {
    return config<ConfigDns>(this.hote, 'serveurDns', { demarre: false, recursif: false, enregistrements: [] });
  }

  demarrer() {
    if (this.enMarche) return;
    try {
      this.socket = this.hote.ouvrirUDP(PORT_DNS);
    } catch (erreur) {
      this.noter(String((erreur as Error).message));
      return;
    }
    this.enMarche = true;
    this.config.demarre = true;
    this.noter('Serveur DNS démarré (port 53).');
    void this.boucle(this.socket);
  }

  arreter() {
    this.socket?.fermer();
    this.socket = null;
    if (this.enMarche) this.noter('Serveur DNS arrêté.');
    this.enMarche = false;
  }

  /** Réponse à une question, d'après les enregistrements de ce serveur. */
  repondre(nom: string, type: string): { reponse?: string; renvoi?: { domaine: string; serveur: string; ip: string } } {
    const n = nomDns(nom);
    const enregistrements = this.config.enregistrements;
    const exact = enregistrements.find((e) => nomDns(e.nom) === n && e.type === type);
    if (exact) return { reponse: exact.valeur.trim() };
    // Délégation : enregistrement NS du domaine le plus précis qui contient le nom.
    let meilleure: EnregistrementDns | null = null;
    for (const e of enregistrements) {
      if (e.type !== 'NS' || !dansDomaine(n, e.nom)) continue;
      if (!meilleure || nomDns(e.nom).length > nomDns(meilleure.nom).length || nomDns(meilleure.nom) === '.') meilleure = e;
    }
    if (meilleure) {
      const serveur = nomDns(meilleure.valeur);
      const glue = ipValide(serveur) ? serveur : enregistrements.find((e) => e.type === 'A' && nomDns(e.nom) === serveur)?.valeur.trim();
      if (glue && !this.hote.estMonAdresse(glue)) return { renvoi: { domaine: nomDns(meilleure.nom), serveur, ip: glue } };
    }
    return {};
  }

  private async boucle(socket: SocketUDP) {
    for (;;) {
      const message = await socket.recevoir(Infinity);
      if (!message) return;
      const [mot, id, nom, type = 'A'] = message.donnees.split('\n')[0].split(' ');
      if (mot !== 'QUERY' || !nom) continue;
      const resultat = this.repondre(nom, type);
      let texte: string;
      if (resultat.reponse) {
        texte = `ANSWER ${id}\n${nom} ${type} ${resultat.reponse}`;
        this.noter(`${message.ip} : ${nom} (${type}) → ${resultat.reponse}`);
      } else if (resultat.renvoi && this.config.recursif) {
        try {
          const valeur = await this.hote.resoudre(nom, type as 'A' | 'MX', resultat.renvoi.ip);
          texte = `ANSWER ${id}\n${nom} ${type} ${valeur}`;
          this.noter(`${message.ip} : ${nom} (${type}) → ${valeur}, demandé à ${resultat.renvoi.ip}`);
        } catch {
          texte = `NXDOMAIN ${id}\n${nom}`;
          this.noter(`${message.ip} : ${nom} (${type}) → inconnu, même pour ${resultat.renvoi.ip}`);
        }
      } else if (resultat.renvoi) {
        const r = resultat.renvoi;
        texte = `REFERRAL ${id}\n${r.domaine} NS ${r.serveur}\n${r.serveur} A ${r.ip}`;
        this.noter(`${message.ip} : ${nom} (${type}) → renvoi vers ${r.serveur} (${r.ip})`);
      } else {
        texte = `NXDOMAIN ${id}\n${nom}`;
        this.noter(`${message.ip} : ${nom} (${type}) → nom inconnu`);
      }
      socket.envoyer(message.ip, message.port, texte);
    }
  }
}

// --- Serveur DHCP ---------------------------------------------------------------------------------------------

export class ServeurDhcp extends Serveur {
  private socket: SocketUDP | null = null;
  baux = new Map<string, string>();
  private sansPasserelleSignale = false;

  get config(): ConfigDhcp | null {
    return this.hote.noeud.serveurDhcp;
  }

  demarrer() {
    const config = this.config;
    if (this.enMarche || !config?.actif) return;
    try {
      this.socket = this.hote.ouvrirUDP(PORT_DHCP_SERVEUR);
    } catch (erreur) {
      this.noter(String((erreur as Error).message));
      return;
    }
    this.enMarche = true;
    this.noter(`Serveur DHCP démarré : adresses de ${config.debut} à ${config.fin}.`);
    void this.boucle(this.socket);
  }

  arreter() {
    this.socket?.fermer();
    this.socket = null;
    this.enMarche = false;
  }

  /** Carte du serveur dans le réseau des adresses distribuées. */
  private carte(config: ConfigDhcp) {
    return this.hote.interfaces.find((c) => this.hote.interfaceValide(c) && memeReseau(c.ip, config.debut, c.masque)) ?? this.hote.interfaces[0];
  }

  private choisir(config: ConfigDhcp, mac: string): string | null {
    const statique = config.statiques.find((s) => s.mac.toUpperCase() === mac.toUpperCase() && ipValide(s.ip));
    if (statique) return statique.ip;
    const bail = this.baux.get(mac);
    if (bail) return bail;
    if (!ipValide(config.debut) || !ipValide(config.fin) || comparerIp(config.debut, config.fin) > 0) return null;
    const prises = new Set([...this.baux.values(), ...config.statiques.map((s) => s.ip), ...this.hote.interfaces.map((c) => c.ip)]);
    for (let ip = config.debut; comparerIp(ip, config.fin) <= 0; ip = ipSuivante(ip)) {
      if (!prises.has(ip)) return ip;
      if ((lireIp(ip) ?? 0) >= 0xffffffff) break;
    }
    return null;
  }

  private async boucle(socket: SocketUDP) {
    for (;;) {
      const message = await socket.recevoir(Infinity);
      if (!message) return;
      const config = this.config;
      if (!config) continue;
      const [type, ...lignes] = message.donnees.split('\n');
      const champs = Object.fromEntries(lignes.map((l) => l.split(': ')).filter((p) => p.length === 2)) as Record<string, string>;
      const carte = this.carte(config);
      if (!carte || !champs.mac) continue;
      // Sans « configuration manuelle », la passerelle et le DNS distribués sont ceux de la machine ; un routeur (ou une
      // box) se donne lui-même comme passerelle : c'est par lui que le réseau local sort.
      const passerelle = config.manuel ? config.passerelle : this.hote.estRouteur ? carte.ip : this.hote.passerelle;
      const dns = config.manuel ? config.dns : this.hote.dns;
      const reponse = (entete: string, ip: string) =>
        [entete, `mac: ${champs.mac}`, `ip: ${ip}`, `masque: ${carte.masque}`, `passerelle: ${passerelle}`, `dns: ${dns}`, `serveur: ${carte.ip}`].join('\n');
      if (type === 'DHCPDISCOVER') {
        const ip = this.choisir(config, champs.mac);
        if (!ip) {
          this.noter(`Plus d'adresse libre pour ${champs.mac}.`);
          continue;
        }
        socket.envoyer(IP_DIFFUSION, PORT_DHCP_CLIENT, reponse('DHCPOFFER', ip), { source: carte.ip, carte: carte.id });
        this.noter(`Proposition de ${ip} à ${champs.mac}.`);
        if (!passerelle && !this.sansPasserelleSignale) {
          this.sansPasserelleSignale = true;
          this.hote.reseau.signaler(`${this.hote.nom} : le serveur DHCP n'a pas de passerelle à donner, ses clients ne joindront que leur propre réseau (réglez-la dans « Configuration du service DHCP »).`);
        }
      } else if (type === 'DHCPREQUEST' && champs.serveur === carte.ip) {
        const ip = this.choisir(config, champs.mac);
        if (ip && ip === champs.ip) {
          this.baux.set(champs.mac, ip);
          socket.envoyer(IP_DIFFUSION, PORT_DHCP_CLIENT, reponse('DHCPACK', ip), { source: carte.ip, carte: carte.id });
          this.noter(`${ip} attribuée à ${champs.mac}.`);
        } else {
          socket.envoyer(IP_DIFFUSION, PORT_DHCP_CLIENT, `DHCPNAK\nmac: ${champs.mac}`, { source: carte.ip, carte: carte.id });
        }
      }
    }
  }
}

// --- Messagerie ----------------------------------------------------------------------------------------------

export type CompteMail = { utilisateur: string; motDePasse: string; nomComplet?: string; boite: string[] };
export type ConfigMail = { demarre: boolean; domaine: string; comptes: CompteMail[] };

/** Ligne d'un message, avec le point doublé en début de ligne (fin de message = une ligne avec un seul point). */
export const empiler = (brut: string) =>
  brut
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => (l.startsWith('.') ? `.${l}` : l))
    .join('\r\n');

/** Lit les lignes jusqu'à la ligne « . » et retire le point doublé. */
export async function lireJusquAuPoint(connexion: ConnexionTCP, delai = 30_000): Promise<string> {
  const lignes: string[] = [];
  for (;;) {
    const ligne = await connexion.lireLigne(delai);
    if (ligne === null || ligne === '.') break;
    lignes.push(ligne.startsWith('..') ? ligne.slice(1) : ligne);
  }
  return lignes.join('\n');
}

const adresseEntre = (texte: string) => (/<([^>]*)>/.exec(texte)?.[1] ?? texte.split(':').slice(1).join(':')).trim();

/** Envoi d'un message à un serveur SMTP (client de messagerie ou relais entre serveurs). */
export async function envoyerSmtp(hote: Hote, serveur: string, de: string, destinataires: string[], brut: string, nomClient = hote.nom) {
  const ip = await hote.resoudre(serveur);
  const connexion = await hote.tcp.connecter(ip, 25);
  const attendre = async (code: string) => {
    const ligne = await connexion.lireLigne(15_000);
    if (!ligne?.startsWith(code)) throw new Error(`Le serveur de messagerie a répondu : ${ligne ?? 'rien'}`);
  };
  try {
    await attendre('220');
    await connexion.envoyer(`HELO ${nomClient.replace(/\s+/g, '-')}\r\n`);
    await attendre('250');
    await connexion.envoyer(`MAIL FROM:<${de}>\r\n`);
    await attendre('250');
    for (const destinataire of destinataires) {
      await connexion.envoyer(`RCPT TO:<${destinataire}>\r\n`);
      await attendre('250');
    }
    await connexion.envoyer('DATA\r\n');
    await attendre('354');
    await connexion.envoyer(`${empiler(brut)}\r\n.\r\n`);
    await attendre('250');
    await connexion.envoyer('QUIT\r\n');
    await connexion.lireLigne(5000).catch(() => null);
  } finally {
    await connexion.fermer();
  }
}

export class ServeurMail extends Serveur {
  private smtp: ServeurTCP | null = null;
  private pop3: ServeurTCP | null = null;

  get config(): ConfigMail {
    return config<ConfigMail>(this.hote, 'serveurMail', { demarre: false, domaine: '', comptes: [] });
  }

  demarrer() {
    if (this.enMarche) return;
    try {
      this.smtp = this.hote.tcp.ecouter(25);
      this.pop3 = this.hote.tcp.ecouter(110);
    } catch (erreur) {
      this.smtp?.fermer();
      this.noter(String((erreur as Error).message));
      return;
    }
    this.enMarche = true;
    this.config.demarre = true;
    this.noter(`Serveur de messagerie démarré pour le domaine « ${this.config.domaine || '(aucun)'} » (SMTP 25, POP3 110).`);
    void accepterTout(this.smtp, (c) => this.sessionSmtp(c));
    void accepterTout(this.pop3, (c) => this.sessionPop3(c));
  }

  arreter() {
    this.smtp?.fermer();
    this.pop3?.fermer();
    this.smtp = this.pop3 = null;
    if (this.enMarche) this.noter('Serveur de messagerie arrêté.');
    this.enMarche = false;
  }

  private compte(adresse: string): CompteMail | undefined {
    const [utilisateur, domaine = ''] = adresse.toLowerCase().split('@');
    if (domaine && domaine !== this.config.domaine.toLowerCase()) return undefined;
    return this.config.comptes.find((c) => c.utilisateur.toLowerCase() === utilisateur);
  }

  private estLocal(adresse: string) {
    const domaine = adresse.split('@')[1]?.toLowerCase();
    return !domaine || domaine === this.config.domaine.toLowerCase();
  }

  private async sessionSmtp(connexion: ConnexionTCP) {
    const domaine = this.config.domaine || this.hote.nom;
    await connexion.envoyer(`220 ${domaine} Terrier SMTP prêt\r\n`);
    let de = '';
    let destinataires: string[] = [];
    for (;;) {
      const ligne = await connexion.lireLigne(60_000);
      if (ligne === null) return;
      const commande = ligne.slice(0, 4).toUpperCase();
      if (commande === 'HELO' || commande === 'EHLO') await connexion.envoyer(`250 ${domaine}\r\n`);
      else if (commande === 'MAIL') {
        de = adresseEntre(ligne);
        destinataires = [];
        await connexion.envoyer('250 OK\r\n');
      } else if (commande === 'RCPT') {
        const adresse = adresseEntre(ligne);
        if (this.estLocal(adresse) && !this.compte(adresse)) await connexion.envoyer(`550 Destinataire inconnu : ${adresse}\r\n`);
        else {
          destinataires.push(adresse);
          await connexion.envoyer('250 OK\r\n');
        }
      } else if (commande === 'DATA') {
        await connexion.envoyer('354 Envoyez le message, terminé par une ligne avec un seul point\r\n');
        const brut = await lireJusquAuPoint(connexion);
        await connexion.envoyer('250 Message accepté\r\n');
        void this.distribuer(de, destinataires, brut);
      } else if (commande === 'QUIT') {
        await connexion.envoyer('221 Au revoir\r\n');
        return;
      } else if (commande === 'RSET') {
        de = '';
        destinataires = [];
        await connexion.envoyer('250 OK\r\n');
      } else if (commande === 'NOOP') await connexion.envoyer('250 OK\r\n');
      else await connexion.envoyer('502 Commande inconnue\r\n');
    }
  }

  /** Messages pour ce domaine dans les boîtes ; les autres, relayés au serveur du domaine (enregistrement MX). */
  private async distribuer(de: string, destinataires: string[], brut: string) {
    const ailleurs = new Map<string, string[]>();
    for (const destinataire of destinataires) {
      if (this.estLocal(destinataire)) {
        const compte = this.compte(destinataire);
        if (compte) {
          compte.boite.push(brut);
          this.noter(`Message de ${de} déposé dans la boîte de ${compte.utilisateur}.`);
        }
      } else {
        const domaine = destinataire.split('@')[1].toLowerCase();
        ailleurs.set(domaine, [...(ailleurs.get(domaine) ?? []), destinataire]);
      }
    }
    for (const [domaine, liste] of ailleurs) {
      try {
        const serveur = await this.hote.resoudre(domaine, 'MX');
        await envoyerSmtp(this.hote, serveur, de, liste, brut, this.config.domaine || this.hote.nom);
        this.noter(`Message de ${de} relayé vers ${serveur} (${domaine}).`);
      } catch (erreur) {
        this.noter(`Relais vers ${domaine} impossible : ${(erreur as Error).message}`);
      }
    }
  }

  private async sessionPop3(connexion: ConnexionTCP) {
    await connexion.envoyer('+OK Terrier POP3 prêt\r\n');
    let utilisateur = '';
    let compte: CompteMail | undefined;
    const supprimes = new Set<number>();
    for (;;) {
      const ligne = await connexion.lireLigne(60_000);
      if (ligne === null) return;
      const [commande, ...reste] = ligne.split(' ');
      const argument = reste.join(' ');
      switch (commande.toUpperCase()) {
        case 'USER':
          utilisateur = argument;
          await connexion.envoyer('+OK\r\n');
          break;
        case 'PASS': {
          const trouve = this.config.comptes.find((c) => c.utilisateur.toLowerCase() === utilisateur.toLowerCase());
          if (trouve && trouve.motDePasse === argument) {
            compte = trouve;
            await connexion.envoyer(`+OK ${trouve.boite.length} message(s)\r\n`);
            this.noter(`${trouve.utilisateur} relève sa boîte (${trouve.boite.length} message(s)).`);
          } else {
            await connexion.envoyer('-ERR Identifiant ou mot de passe incorrect\r\n');
            this.noter(`Connexion refusée pour « ${utilisateur} ».`);
          }
          break;
        }
        case 'STAT':
          if (!compte) await connexion.envoyer('-ERR Non connecté\r\n');
          else await connexion.envoyer(`+OK ${compte.boite.length} ${compte.boite.reduce((t, m) => t + m.length, 0)}\r\n`);
          break;
        case 'LIST':
          if (!compte) await connexion.envoyer('-ERR Non connecté\r\n');
          else await connexion.envoyer(`+OK\r\n${compte.boite.map((m, i) => `${i + 1} ${m.length}\r\n`).join('')}.\r\n`);
          break;
        case 'RETR': {
          const message = compte?.boite[Number(argument) - 1];
          if (message === undefined) await connexion.envoyer('-ERR Message inconnu\r\n');
          else await connexion.envoyer(`+OK ${message.length} octets\r\n${empiler(message)}\r\n.\r\n`);
          break;
        }
        case 'DELE':
          if (compte && compte.boite[Number(argument) - 1] !== undefined) {
            supprimes.add(Number(argument) - 1);
            await connexion.envoyer('+OK\r\n');
          } else await connexion.envoyer('-ERR Message inconnu\r\n');
          break;
        case 'QUIT':
          if (compte && supprimes.size) {
            compte.boite = compte.boite.filter((_, i) => !supprimes.has(i));
            this.hote.notifier();
          }
          await connexion.envoyer('+OK Au revoir\r\n');
          return;
        default:
          await connexion.envoyer('-ERR Commande inconnue\r\n');
      }
    }
  }
}

// --- Serveur echo ---------------------------------------------------------------------------------------------

export type ConfigEcho = { demarre: boolean; port: number };

export class ServeurEcho extends Serveur {
  private ecoute: ServeurTCP | null = null;

  get config(): ConfigEcho {
    return config<ConfigEcho>(this.hote, 'serveurEcho', { demarre: false, port: 55555 });
  }

  demarrer() {
    if (this.enMarche) return;
    const port = Number(this.config.port) || 55555;
    try {
      this.ecoute = this.hote.tcp.ecouter(port);
    } catch (erreur) {
      this.noter(String((erreur as Error).message));
      return;
    }
    this.enMarche = true;
    this.config.demarre = true;
    this.noter(`Serveur echo démarré (port ${port}).`);
    void accepterTout(this.ecoute, async (connexion) => {
      this.noter(`Connexion de ${connexion.ipDistante}:${connexion.portDistant}.`);
      for (;;) {
        const donnees = await connexion.recevoir(300_000).catch(() => null);
        if (donnees === null) break;
        this.noter(`${connexion.ipDistante} : « ${donnees.replace(/\r?\n$/, '')} »`);
        await connexion.envoyer(donnees);
      }
      this.noter(`Fin de la connexion de ${connexion.ipDistante}.`);
    });
  }

  arreter() {
    this.ecoute?.fermer();
    this.ecoute = null;
    if (this.enMarche) this.noter('Serveur echo arrêté.');
    this.enMarche = false;
  }
}

// --- Pair à pair ----------------------------------------------------------------------------------------------

export const PORT_P2P = 6346;
export const DOSSIER_P2P = '/peer2peer';

export type ResultatP2P = { ip: string; fichier: string; taille: number };

/** Réseau pair à pair à la Gnutella : voisins, recherche par inondation (avec durée de vie), téléchargement. */
export class PairAPair extends Serveur {
  private ecoute: ServeurTCP | null = null;
  voisins: string[] = [];
  resultats: ResultatP2P[] = [];
  private vues = new Set<string>();
  private numero = 0;

  demarrer() {
    if (this.enMarche) return;
    fs.creerDossier(this.hote.noeud.fichiers, DOSSIER_P2P);
    try {
      this.ecoute = this.hote.tcp.ecouter(PORT_P2P);
    } catch (erreur) {
      this.noter(String((erreur as Error).message));
      return;
    }
    this.enMarche = true;
    void accepterTout(this.ecoute, (c) => this.traiter(c));
  }

  arreter() {
    this.ecoute?.fermer();
    this.ecoute = null;
    this.enMarche = false;
  }

  partages(): fs.Element[] {
    return fs.dossier(this.hote.noeud.fichiers, DOSSIER_P2P)?.enfants.filter((e) => e.type === 'fichier') ?? [];
  }

  private async echange(ip: string, message: string): Promise<string | null> {
    const connexion = await this.hote.tcp.connecter(ip, PORT_P2P);
    try {
      await connexion.envoyer(`${message}\n`);
      const reponse = await connexion.lireLigne(15_000);
      return reponse;
    } finally {
      await connexion.fermer();
    }
  }

  async rejoindre(ip: string) {
    this.demarrer();
    const adresse = await this.hote.resoudre(ip);
    const reponse = await this.echange(adresse, 'GNUTELLA CONNECT/0.4');
    if (reponse !== 'GNUTELLA OK') throw new Error(`${adresse} ne fait pas partie d'un réseau pair à pair.`);
    if (!this.voisins.includes(adresse)) this.voisins.push(adresse);
    this.noter(`Voisin ajouté : ${adresse}.`);
  }

  async rechercher(motif: string) {
    this.demarrer();
    this.resultats = [];
    this.numero += 1;
    const id = `${this.hote.interfaces[0]?.ip ?? 'x'}-${this.numero}`;
    this.vues.add(id);
    const origine = this.hote.interfaces.find((c) => this.hote.interfaceValide(c))?.ip ?? '';
    this.noter(`Recherche de « ${motif} » auprès de ${this.voisins.length} voisin(s).`);
    await Promise.all(this.voisins.map((v) => this.echange(v, `QUERY ${id} 3 ${origine} ${motif}`).catch(() => null)));
  }

  async telecharger(resultat: ResultatP2P) {
    const connexion = await this.hote.tcp.connecter(resultat.ip, PORT_P2P);
    try {
      await connexion.envoyer(`GET ${resultat.fichier}\n`);
      const entete = await connexion.lireLigne(15_000);
      const [ok, tailleTexte, mode] = (entete ?? '').split(' ');
      if (ok !== 'OK') throw new Error(`Fichier indisponible chez ${resultat.ip}.`);
      const contenu = await connexion.lireOctets(Number(tailleTexte) || 0, 60_000);
      fs.ecrire(this.hote.noeud.fichiers, `${DOSSIER_P2P}/${resultat.fichier}`, contenu, mode === 'base64');
      this.noter(`« ${resultat.fichier} » téléchargé depuis ${resultat.ip}.`);
    } finally {
      await connexion.fermer();
    }
  }

  private async traiter(connexion: ConnexionTCP) {
    const ligne = await connexion.lireLigne(15_000);
    if (!ligne) return;
    const [commande, ...reste] = ligne.split(' ');
    if (commande === 'GNUTELLA') {
      if (!this.voisins.includes(connexion.ipDistante)) this.voisins.push(connexion.ipDistante);
      this.noter(`${connexion.ipDistante} a rejoint le réseau par cette machine.`);
      await connexion.envoyer('GNUTELLA OK\n');
    } else if (commande === 'QUERY') {
      await connexion.envoyer('OK\n');
      const [id, ttlTexte, origine, ...motifs] = reste;
      if (this.vues.has(id)) return;
      this.vues.add(id);
      const motif = motifs.join(' ').toLowerCase();
      const trouves = this.partages().filter((f) => f.nom.toLowerCase().includes(motif));
      if (trouves.length) {
        const liste = trouves.map((f) => `${f.nom}/${fs.tailleDe(f)}`).join('|');
        const ip = this.hote.ipVers(origine) ?? '';
        void this.echange(origine, `QUERYHIT ${id} ${ip} ${liste}`).catch(() => null);
      }
      const ttl = Number(ttlTexte) - 1;
      if (ttl > 0) {
        for (const voisin of this.voisins) {
          if (voisin !== connexion.ipDistante) void this.echange(voisin, `QUERY ${id} ${ttl} ${origine} ${motifs.join(' ')}`).catch(() => null);
        }
      }
    } else if (commande === 'QUERYHIT') {
      await connexion.envoyer('OK\n');
      const [, ip, ...liste] = reste;
      for (const element of liste.join(' ').split('|')) {
        const coupure = element.lastIndexOf('/');
        const fichier = element.slice(0, coupure);
        if (!fichier) continue;
        if (!this.resultats.some((r) => r.ip === ip && r.fichier === fichier)) this.resultats.push({ ip, fichier, taille: Number(element.slice(coupure + 1)) || 0 });
      }
      this.hote.notifier();
    } else if (commande === 'GET') {
      const nom = reste.join(' ');
      const element = fs.fichier(this.hote.noeud.fichiers, `${DOSSIER_P2P}/${nom}`);
      if (!element) await connexion.envoyer('ERREUR\n');
      else await connexion.envoyer(`OK ${element.contenu.length} ${element.binaire ? 'base64' : 'texte'}\n${element.contenu}`);
    } else {
      await connexion.envoyer('ERREUR\n');
    }
  }
}

/** Démarre, au lancement de la simulation, les serveurs laissés en marche dans le projet. */
export function demarrerServices(hote: Hote) {
  const logiciels = hote.noeud.logiciels;
  const enMarche = (id: IdLogiciel) => Boolean((logiciels[id] as { demarre?: boolean } | undefined)?.demarre);
  if (hote.noeud.serveurDhcp?.actif && !hote.noeud.dhcp) service(hote, 'dhcp', (h) => new ServeurDhcp(h)).demarrer();
  if (logiciels.serveurWeb && enMarche('serveurWeb')) service(hote, 'serveurWeb', (h) => new ServeurWeb(h)).demarrer();
  if (logiciels.serveurDns && enMarche('serveurDns')) service(hote, 'serveurDns', (h) => new ServeurDns(h)).demarrer();
  if (logiciels.serveurMail && enMarche('serveurMail')) service(hote, 'serveurMail', (h) => new ServeurMail(h)).demarrer();
  if (logiciels.serveurEcho && enMarche('serveurEcho')) service(hote, 'serveurEcho', (h) => new ServeurEcho(h)).demarrer();
  if (logiciels.pairAPair) service(hote, 'pairAPair', (h) => new PairAPair(h)).demarrer();
}

export { ErreurTCP, dansReseau };
