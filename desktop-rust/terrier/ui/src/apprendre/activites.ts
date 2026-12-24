// Activités guidées : un réseau de départ, des étapes, et une vérification qui simule le réseau de l'élève et
// explique le premier écart (diagnostic de la configuration, puis essai : ping, traceroute, page web…).
// Textes impersonnels (infinitif), comme sur le site.

import { dansReseau, ipValide, memeReseau } from '../sim/adresses';
import type { EnregistrementDns } from '../sim/applis/serveurs';
import { installerServeurWeb } from '../sim/applis/serveurs';
import * as fs from '../sim/fichiers';
import { DHCP_DEFAUT, coutLisible, coutOspf, type Projet } from '../sim/projet';
import { autreChemin, compterRouteurs, construireReseau, relierReseaux, suivrePaquet } from './activites-reseaux';
import { filtrerService, messagesPing, publierPage, segmentsTcp, siteDemenage } from './activites-services';
import { diagnosticRoutageAuto } from './diagnostic';
import { essayer, type Verdict } from './essai';
import { Montage } from './montage';
import { ecart, estVerdict, ip, joint, machines, reussi, type Question, type Reponses } from './outils';

export type Niveau = 'SNT' | 'Première' | 'Terminale';

export type Activite = {
  id: string;
  titre: string;
  niveau: Niveau;
  /** Groupe dans la liste du niveau (les activités d'un même thème se suivent). */
  theme: string;
  /** Notion du guide qui l'explique. */
  notion: string;
  objectif: string;
  etapes: string[];
  indice: string;
  /** Valeurs à relever dans la simulation, à écrire dans le bandeau de l'activité. */
  questions?: Question[];
  depart: () => Projet;
  verifier: (projet: Projet, reponses?: Reponses) => Promise<Verdict>;
  /** Une solution, appliquée au réseau de départ (tests) ; renvoie les réponses aux questions, s'il y en a. */
  corriger: (projet: Projet) => Reponses | void;
};

// --- Réseaux de départ communs ------------------------------------------------------------------------------------

/** Quatre routeurs en carré : A derrière R1 (192.168.1.0/24), B derrière R3 (192.168.3.0/24). */
function carre() {
  const m = new Montage();
  const r1 = m.routeur('r1', 'R1', 320, 200, ['192.168.1.1', '10.0.12.1', '10.0.14.1']);
  const r2 = m.routeur('r2', 'R2', 640, 200, ['10.0.12.2', '10.0.23.2']);
  const r3 = m.routeur('r3', 'R3', 640, 440, ['192.168.3.1', '10.0.23.3', '10.0.34.3']);
  const r4 = m.routeur('r4', 'R4', 320, 440, ['10.0.34.4', '10.0.14.4']);
  const a = m.poste('a', 'A', 120, 200, '192.168.1.10', { passerelle: '192.168.1.1' });
  const b = m.poste('b', 'B', 840, 440, '192.168.3.10', { passerelle: '192.168.3.1' });
  m.relier(a, r1, { carteB: 0 });
  m.relier(r1, r2, { carteA: 1, carteB: 0 });
  m.relier(r2, r3, { carteA: 1, carteB: 1 });
  m.relier(r3, r4, { carteA: 2, carteB: 0 });
  m.relier(r4, r1, { carteA: 1, carteB: 2 });
  m.relier(r3, b, { carteA: 0 });
  return m;
}

/** R1 et R2 reliés directement à 10 Mbit/s, et par R3 et R4 à 1 Gbit/s. A derrière R1, B derrière R2. */
function deuxChemins() {
  const m = new Montage();
  const r1 = m.routeur('r1', 'R1', 280, 200, ['192.168.1.1', '10.0.12.1', '10.0.13.1']);
  const r2 = m.routeur('r2', 'R2', 700, 200, ['192.168.2.1', '10.0.12.2', '10.0.24.2']);
  const r3 = m.routeur('r3', 'R3', 360, 430, ['10.0.13.3', '10.0.34.3']);
  const r4 = m.routeur('r4', 'R4', 620, 430, ['10.0.34.4', '10.0.24.4']);
  const a = m.poste('a', 'A', 100, 200, '192.168.1.10', { passerelle: '192.168.1.1' });
  const b = m.poste('b', 'B', 880, 200, '192.168.2.10', { passerelle: '192.168.2.1' });
  m.relier(a, r1, { carteB: 0 });
  m.relier(r2, b, { carteA: 0 });
  m.relier(r1, r2, { carteA: 1, carteB: 1, debit: 10e6 });
  m.relier(r1, r3, { carteA: 2, carteB: 0, debit: 1e9 });
  m.relier(r3, r4, { carteA: 1, carteB: 0, debit: 1e9 });
  m.relier(r4, r2, { carteA: 1, carteB: 2, debit: 1e9 });
  return m;
}

const routeurs = (projet: Projet) => projet.noeuds.filter((n) => n.type === 'routeur');
const automatique = (projet: Projet, protocole: 'rip' | 'ospf') => {
  for (const r of routeurs(projet)) r.routage = { ...r.routage, auto: true, protocole };
};

// --- Activités ------------------------------------------------------------------------------------------------------

const PREMIERES: Activite[] = [
  {
    id: 'premier-reseau',
    titre: 'Relier deux ordinateurs',
    niveau: 'SNT',
    theme: 'Le réseau local',
    notion: 'switch',
    objectif: 'Relier A et B par le switch pour qu’ils puissent communiquer.',
    etapes: [
      'Choisir l’outil « Câble », puis cliquer sur A et sur le switch.',
      'Relier de même B au switch.',
      'Passer en mode simulation, cliquer sur A, ouvrir la ligne de commande et taper « ping 192.168.1.2 ».',
      'Clic droit sur A, « Afficher les échanges de données » : une requête ARP, sa réponse, puis les paquets ICMP du ping.',
    ],
    indice: 'L’outil « Câble » est en haut de la palette, à gauche. Un câble relie deux machines : A et le switch, puis B et le switch.',
    depart: () => {
      const m = new Montage();
      m.zone(130, 100, 580, 380, 'Réseau 192.168.1.0/24');
      m.switch('s', 'Switch', 420, 210);
      m.poste('a', 'A', 240, 390, '192.168.1.1');
      m.poste('b', 'B', 600, 390, '192.168.1.2');
      return m.projet;
    },
    async verifier(projet) {
      const n = machines(projet, { a: 'a', b: 'b' });
      if (estVerdict(n)) return n;
      const probleme = await joint(projet, n.a, ip(n.b));
      return probleme ? ecart(probleme) : reussi('A joint B : les trames passent par le switch, qui apprend où se trouve chaque adresse MAC (table SAT).');
    },
    corriger(projet) {
      const m = Object.assign(new Montage(), { projet });
      const [s, a, b] = ['s', 'a', 'b'].map((id) => projet.noeuds.find((n) => n.id === id)!);
      m.relier(a, s);
      m.relier(b, s);
    },
  },
  {
    id: 'meme-reseau',
    titre: 'Le même réseau',
    niveau: 'SNT',
    theme: 'Le réseau local',
    notion: 'adresse-ip',
    objectif: 'A et B sont reliés au même switch, mais ne communiquent pas : changer l’adresse de B (et seulement elle).',
    etapes: [
      'Comparer les adresses de A et de B (cliquer sur chaque machine) : avec le masque 255.255.255.0, sont-elles du même réseau ?',
      'Donner à B une adresse du réseau de A, différente de celle de A.',
      'Vérifier en simulation : « ping » depuis A vers la nouvelle adresse de B.',
    ],
    indice: 'Avec le masque 255.255.255.0, deux machines sont du même réseau quand les trois premiers nombres de leurs adresses sont égaux. Le dernier nombre change d’une machine à l’autre (ni 0 ni 255).',
    depart: () => {
      const m = new Montage();
      const s = m.switch('s', 'Switch', 420, 210);
      const a = m.poste('a', 'A', 240, 390, '192.168.1.10');
      const b = m.poste('b', 'B', 600, 390, '192.168.10.20');
      m.relier(a, s);
      m.relier(b, s);
      return m.projet;
    },
    async verifier(projet) {
      const n = machines(projet, { a: 'a', b: 'b' });
      if (estVerdict(n)) return n;
      if (ip(n.a) !== '192.168.1.10' || n.a.cartes[0].masque !== '255.255.255.0') return ecart('Laisser A tel qu’il est (192.168.1.10, masque 255.255.255.0) : seule l’adresse de B doit changer.');
      const adresseB = ip(n.b);
      if (!ipValide(adresseB)) return ecart(`L’adresse de B (« ${adresseB} ») n’est pas valide : quatre nombres de 0 à 255 séparés par des points.`);
      if (!memeReseau(adresseB, '192.168.1.10', '255.255.255.0')) {
        return ecart(`B (${adresseB}) n’est toujours pas dans le réseau de A : avec le masque 255.255.255.0, les trois premiers nombres doivent être 192.168.1.`);
      }
      const dernier = Number(adresseB.split('.')[3]);
      if (dernier === 0 || dernier === 255) return ecart(`${adresseB} est réservée (${dernier === 0 ? 'adresse du réseau' : 'adresse de diffusion'}) : choisir un dernier nombre entre 1 et 254.`);
      const probleme = await joint(projet, n.a, adresseB);
      return probleme ? ecart(probleme) : reussi(`A (192.168.1.10) et B (${adresseB}) sont dans le même réseau, 192.168.1.0/24 : ils communiquent sans routeur.`);
    },
    corriger(projet) {
      projet.noeuds.find((n) => n.id === 'b')!.cartes[0].ip = '192.168.1.20';
    },
  },
  {
    id: 'passerelle',
    titre: 'Passer par un routeur',
    niveau: 'SNT',
    theme: 'D’un réseau à l’autre',
    notion: 'routeur',
    objectif: 'Faire communiquer les deux réseaux par le routeur : A et B d’un côté, C de l’autre.',
    etapes: [
      'Cliquer sur le routeur : noter l’adresse de chacune de ses cartes, et le réseau où elle est branchée.',
      'Régler la passerelle de A, de B et de C : l’adresse de la carte du routeur de leur réseau.',
      'En simulation, depuis A : « ping 192.168.2.10 », puis « traceroute 192.168.2.10 » pour voir le routeur traversé.',
    ],
    indice: 'La passerelle d’une machine est dans son propre réseau : 192.168.1.1 pour A et B, 192.168.2.1 pour C.',
    depart: () => {
      const m = new Montage();
      m.zone(60, 90, 400, 420, 'Réseau 192.168.1.0/24', '#dbeafe');
      m.zone(660, 90, 300, 420, 'Réseau 192.168.2.0/24', '#dcfce7');
      const s1 = m.switch('s1', 'Switch 1', 280, 220);
      const s2 = m.switch('s2', 'Switch 2', 800, 220);
      const r = m.routeur('r', 'Routeur', 560, 220, ['192.168.1.1', '192.168.2.1']);
      const a = m.poste('a', 'A', 160, 400, '192.168.1.10');
      const b = m.poste('b', 'B', 380, 420, '192.168.1.11');
      const c = m.poste('c', 'C', 800, 420, '192.168.2.10');
      m.relier(a, s1);
      m.relier(b, s1);
      m.relier(r, s1, { carteA: 0 });
      m.relier(r, s2, { carteA: 1 });
      m.relier(c, s2);
      return m.projet;
    },
    async verifier(projet) {
      const n = machines(projet, { a: 'a', b: 'b', c: 'c' });
      if (estVerdict(n)) return n;
      const aller = await joint(projet, n.a, ip(n.c));
      if (aller) return ecart(aller);
      const retour = await joint(projet, n.c, ip(n.b));
      if (retour) return ecart(retour);
      return reussi('Les deux réseaux communiquent : chaque machine envoie au routeur (sa passerelle) les paquets destinés à un autre réseau.');
    },
    corriger(projet) {
      for (const id of ['a', 'b']) projet.noeuds.find((n) => n.id === id)!.passerelle = '192.168.1.1';
      projet.noeuds.find((n) => n.id === 'c')!.passerelle = '192.168.2.1';
    },
  },
  {
    id: 'table-routage',
    titre: 'Compléter les tables de routage',
    niveau: 'Première',
    theme: 'Le routage à la main',
    notion: 'table-routage',
    objectif: 'A doit joindre B à travers trois routeurs : ajouter à la main les routes qui manquent, à l’aller et au retour.',
    etapes: [
      'Cliquer sur R1, onglet « Table de routage » : la route vers 192.168.3.0 (le réseau de B) passe par R2 (10.0.12.2).',
      'Ajouter à R2 la route vers 192.168.3.0 : passerelle R3 (10.0.23.3).',
      'Ajouter les routes du retour, vers 192.168.1.0 (le réseau de A), sur R3 puis sur R2.',
      'En simulation, depuis A : « ping 192.168.3.10 » et « traceroute 192.168.3.10 ».',
    ],
    indice: 'Une ligne de table de routage : réseau de destination, masque, passerelle (l’adresse du routeur suivant, dans un réseau commun) et carte de sortie. Une réponse fait le chemin inverse : il faut aussi des routes vers le réseau de A.',
    depart: () => {
      const m = new Montage();
      m.zone(40, 300, 200, 220, '192.168.1.0/24', '#dbeafe');
      m.zone(760, 300, 200, 220, '192.168.3.0/24', '#dcfce7');
      const r1 = m.routeur('r1', 'R1', 260, 220, ['192.168.1.1', '10.0.12.1']);
      const r2 = m.routeur('r2', 'R2', 500, 220, ['10.0.12.2', '10.0.23.2']);
      const r3 = m.routeur('r3', 'R3', 740, 220, ['10.0.23.3', '192.168.3.1']);
      const a = m.poste('a', 'A', 140, 420, '192.168.1.10', { passerelle: '192.168.1.1' });
      const b = m.poste('b', 'B', 860, 420, '192.168.3.10', { passerelle: '192.168.3.1' });
      m.relier(a, r1, { carteB: 0 });
      m.relier(r1, r2, { carteA: 1, carteB: 0 });
      m.relier(r2, r3, { carteA: 1, carteB: 0 });
      m.relier(r3, b, { carteA: 1 });
      r1.routage.routes.push({ destination: '192.168.3.0', masque: '255.255.255.0', passerelle: '10.0.12.2', interface: '10.0.12.1' });
      return m.projet;
    },
    async verifier(projet) {
      const n = machines(projet, { a: 'a', b: 'b' });
      if (estVerdict(n)) return n;
      const auto = routeurs(projet).find((r) => r.routage.auto);
      if (auto) return ecart(`${auto.nom} a le routage automatique : cette activité se fait avec des routes ajoutées à la main (« Routage automatique : aucun »).`);
      const probleme = await joint(projet, n.a, ip(n.b));
      return probleme ? ecart(probleme) : reussi('A joint B : chaque routeur connaît le routeur suivant vers le réseau de B, et vers celui de A pour les réponses.');
    },
    corriger(projet) {
      const route = (id: string, destination: string, passerelle: string, carte: string) =>
        projet.noeuds.find((n) => n.id === id)!.routage.routes.push({ destination, masque: '255.255.255.0', passerelle, interface: carte });
      route('r2', '192.168.3.0', '10.0.23.3', '10.0.23.2');
      route('r2', '192.168.1.0', '10.0.12.1', '10.0.12.2');
      route('r3', '192.168.1.0', '10.0.23.2', '10.0.23.3');
    },
  },
  {
    id: 'dhcp',
    titre: 'Des adresses automatiques (DHCP)',
    niveau: 'Première',
    theme: 'Adresses et services',
    notion: 'dhcp',
    objectif: 'Les trois clients n’ont pas d’adresse : le serveur doit la leur donner (DHCP).',
    etapes: [
      'Cliquer sur le serveur, puis « Configuration du service DHCP » : activer le service, adresses de 192.168.1.100 à 192.168.1.150.',
      'Sur chaque client, cocher « Adressage automatique par serveur DHCP ».',
      'En simulation : l’adresse obtenue s’affiche sous chaque client. Dans les échanges de données d’un client : DISCOVER, OFFER, REQUEST, ACK.',
    ],
    indice: 'Le serveur garde son adresse fixe (192.168.1.2) ; la plage d’adresses à distribuer doit être dans le même réseau que lui.',
    depart: () => {
      const m = new Montage();
      m.zone(80, 90, 760, 440, 'Réseau 192.168.1.0/24');
      const s = m.switch('s', 'Switch', 460, 200);
      const serveur = m.poste('srv', 'Serveur', 200, 200, '192.168.1.2');
      m.relier(serveur, s);
      [300, 460, 620].forEach((x, i) => m.relier(m.poste(`c${i + 1}`, `Client ${i + 1}`, x, 410 + (i === 1 ? 20 : 0), ''), s));
      return m.projet;
    },
    async verifier(projet) {
      const n = machines(projet, { serveur: 'srv', c1: 'c1', c2: 'c2', c3: 'c3' });
      if (estVerdict(n)) return n;
      const config = n.serveur.serveurDhcp;
      if (!config?.actif) return ecart('Le service DHCP du serveur n’est pas activé (« Configuration du service DHCP »).');
      const adresse = ip(n.serveur);
      const masque = n.serveur.cartes[0].masque;
      if (!ipValide(config.debut) || !ipValide(config.fin)) return ecart('La plage d’adresses du serveur DHCP n’est pas valide.');
      if (!dansReseau(config.debut, adresse, masque) || !dansReseau(config.fin, adresse, masque)) {
        return ecart(`La plage d’adresses (${config.debut} à ${config.fin}) doit être dans le réseau du serveur (${adresse}).`);
      }
      const clients = [n.c1, n.c2, n.c3];
      const sans = clients.find((c) => !c.dhcp);
      if (sans) return ecart(`${sans.nom} n’utilise pas l’adressage automatique : cocher « Adressage automatique par serveur DHCP ».`);
      return essayer(projet, async (essai) => {
        await essai.attendre(20_000);
        const obtenues = clients.map((c) => essai.sim.hotes.get(c.id)!);
        const rate = obtenues.find((h) => h.dhcpEtat !== 'obtenue');
        if (rate) return ecart(`${rate.nom} n’a pas reçu d’adresse du serveur. Les machines sont-elles toutes reliées au switch ?`);
        if (!(await essai.ping(clients[0], adresse))) return ecart(`${clients[0].nom} a reçu une adresse, mais ne joint pas le serveur.`);
        return reussi(`Adresses reçues : ${obtenues.map((h) => `${h.nom} ${h.interfaces[0].ip}`).join(', ')}. Le serveur les prend dans sa plage, une par client (adresse MAC).`);
      });
    },
    corriger(projet) {
      const serveur = projet.noeuds.find((n) => n.id === 'srv')!;
      serveur.serveurDhcp = { ...DHCP_DEFAUT('192.168.1.2'), actif: true };
      for (const id of ['c1', 'c2', 'c3']) projet.noeuds.find((n) => n.id === id)!.dhcp = true;
    },
  },
  {
    id: 'dns-web',
    titre: 'Un site et son nom (DNS)',
    niveau: 'SNT',
    theme: 'Le web et les noms',
    notion: 'dns',
    objectif: 'Afficher dans le navigateur de A le site www.terrier.fr, hébergé par le serveur web W.',
    etapes: [
      'En simulation, ouvrir le serveur DNS de D : ajouter l’enregistrement www.terrier.fr (type A) → 192.168.1.20, puis démarrer le serveur.',
      'En mode conception, cliquer sur A et régler son serveur DNS : 192.168.1.30 (D).',
      'En simulation, ouvrir le navigateur de A et demander http://www.terrier.fr.',
      'Dans les échanges de données de A : la question DNS, sa réponse, puis la connexion TCP et la requête HTTP.',
    ],
    indice: 'Le navigateur demande d’abord au serveur DNS l’adresse IP du nom, puis se connecte au serveur web à cette adresse. A doit connaître l’adresse de son serveur DNS.',
    depart: () => {
      const m = new Montage();
      m.zone(80, 90, 800, 440, 'Réseau 192.168.1.0/24');
      const s = m.switch('s', 'Switch', 480, 220);
      const a = m.poste('a', 'A', 220, 410, '192.168.1.10', { logiciels: { navigateur: {} } });
      const w = m.poste('w', 'W (web)', 480, 430, '192.168.1.20', { logiciels: { serveurWeb: { demarre: true, port: 80, hotesVirtuels: [] } } });
      const d = m.poste('d', 'D (DNS)', 740, 410, '192.168.1.30', { logiciels: { serveurDns: { demarre: false, recursif: false, enregistrements: [] } } });
      installerServeurWeb({ noeud: w });
      fs.ecrire(w.fichiers, '/webserver/index.html', '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Le terrier</title></head><body><h1>Bienvenue sur www.terrier.fr</h1><p>Cette page vient du serveur web W (192.168.1.20).</p></body></html>');
      for (const machine of [a, w, d]) m.relier(machine, s);
      return m.projet;
    },
    async verifier(projet) {
      const n = machines(projet, { a: 'a', w: 'w', d: 'd' });
      if (estVerdict(n)) return n;
      if (!n.a.dns.trim()) return ecart('A ne connaît pas de serveur DNS : régler « Serveur DNS » sur l’adresse de D (192.168.1.30).');
      const dns = n.d.logiciels.serveurDns as { demarre?: boolean; enregistrements?: EnregistrementDns[] } | undefined;
      const enregistrement = dns?.enregistrements?.find((e) => e.nom.trim().replace(/\.$/, '').toLowerCase() === 'www.terrier.fr' && e.type === 'A');
      if (!enregistrement) return ecart('D ne connaît pas www.terrier.fr : ajouter dans son serveur DNS un enregistrement de type A, nom www.terrier.fr, adresse 192.168.1.20.');
      if (enregistrement.valeur.trim() !== ip(n.w)) return ecart(`Dans le serveur DNS, www.terrier.fr mène à ${enregistrement.valeur} : c’est l’adresse de W (${ip(n.w)}) qu’il faut.`);
      if (!dns?.demarre) return ecart('Le serveur DNS de D n’est pas démarré (bouton « Démarrer » du logiciel).');
      if (n.a.dns.trim() !== ip(n.d)) return ecart(`Le serveur DNS de A est ${n.a.dns} : c’est D (${ip(n.d)}) qui connaît www.terrier.fr.`);
      const reponse = await essayer(projet, (essai) => essai.http(n.a, 'http://www.terrier.fr'));
      if (reponse.statut === 200) return reussi('A affiche www.terrier.fr : D a traduit le nom en adresse IP (192.168.1.20), puis W a envoyé la page (HTTP).');
      return ecart(reponse.erreur ? `Le navigateur de A répond : « ${reponse.erreur} ».` : `Le serveur web répond ${reponse.statut} : la page d’accueil index.html a-t-elle été supprimée ?`);
    },
    corriger(projet) {
      projet.noeuds.find((n) => n.id === 'a')!.dns = '192.168.1.30';
      projet.noeuds.find((n) => n.id === 'd')!.logiciels.serveurDns = { demarre: true, recursif: false, enregistrements: [{ nom: 'www.terrier.fr', type: 'A', valeur: '192.168.1.20' }] };
    },
  },
  {
    id: 'rip',
    titre: 'Le routage automatique (RIP)',
    niveau: 'Terminale',
    theme: 'Le routage automatique',
    notion: 'rip',
    objectif: 'Aucun routeur n’a de route vers les réseaux éloignés : les leur faire apprendre avec RIP.',
    etapes: [
      'Sur chacun des quatre routeurs : « Routage automatique : RIP ».',
      'En simulation, attendre une vingtaine de secondes : les routeurs s’annoncent leurs réseaux toutes les 10 s.',
      'Cliquer sur R1 : sa table de routage montre les routes apprises (RIP) et leur métrique, le nombre de routeurs à traverser.',
      'Depuis A : « traceroute 192.168.3.10 ». Combien de routeurs sont traversés ? Existe-t-il un autre chemin aussi court ?',
    ],
    indice: 'Le routage automatique se règle dans l’onglet « Général » de chaque routeur. Un routeur sans RIP n’annonce rien et n’apprend rien.',
    depart: () => carre().projet,
    async verifier(projet) {
      const n = machines(projet, { a: 'a', b: 'b' });
      if (estVerdict(n)) return n;
      const probleme = diagnosticRoutageAuto(projet, 'rip');
      if (probleme) return ecart(probleme);
      return essayer(projet, async (essai) => {
        await essai.attendre(30_000);
        if (!(await essai.ping(n.a, ip(n.b)))) return ecart('Le ping de A vers B n’aboutit pas, même après 30 secondes d’annonces RIP.');
        const sauts = await essai.traceroute(n.a, ip(n.b));
        return reussi(`A joint B en traversant ${sauts.length - 1} routeurs (${sauts.slice(0, -1).join(', ')}) : RIP choisit le chemin qui traverse le moins de routeurs.`);
      });
    },
    corriger: (projet) => automatique(projet, 'rip'),
  },
  {
    id: 'ospf',
    titre: 'Le chemin le moins coûteux (OSPF)',
    niveau: 'Terminale',
    theme: 'Le routage automatique',
    notion: 'ospf',
    objectif: 'Faire passer les paquets de A vers B par le chemin le plus rapide, grâce à OSPF.',
    etapes: [
      'Calculer le coût des deux chemins de R1 à R2 (coût d’une liaison : 10⁸ / débit) : la liaison directe à 10 Mbit/s, ou R3 et R4 avec trois liaisons à 1 Gbit/s.',
      'Sur chacun des quatre routeurs : « Routage automatique : OSPF ».',
      'En simulation, depuis A : « traceroute 192.168.2.10 ». Les paquets prennent-ils le chemin calculé ?',
      'Cliquer sur R1, onglet « OSPF » : ses voisins et les annonces de chaque routeur, d’où il calcule les chemins (algorithme de Dijkstra).',
    ],
    indice: 'Liaison directe : 10⁸ / 10⁷ = 10. Par R3 et R4 : 3 × 10⁸ / 10⁹ = 0,3. Avec RIP, le chemin direct l’emporterait (un seul routeur entre R1 et R2).',
    depart: () => deuxChemins().projet,
    async verifier(projet) {
      const n = machines(projet, { a: 'a', b: 'b', r3: 'r3' });
      if (estVerdict(n)) return n;
      const probleme = diagnosticRoutageAuto(projet, 'ospf');
      if (probleme) return ecart(probleme);
      return essayer(projet, async (essai) => {
        await essai.attendre(5000);
        const sauts = await essai.traceroute(n.a, ip(n.b));
        if (sauts.at(-1) !== ip(n.b)) return ecart('A ne joint pas B : les routeurs ont-ils bien tous OSPF ?');
        const parR3 = sauts.some((s) => n.r3.cartes.some((c) => c.ip === s));
        if (!parR3) return ecart('Les paquets prennent la liaison directe R1–R2 : vérifier les débits des câbles (cliquer sur un câble en mode conception).');
        return reussi('Les paquets passent par R3 et R4 : coût 0,1 + 0,1 + 0,1 = 0,3, contre 10 pour la liaison directe à 10 Mbit/s.');
      });
    },
    corriger: (projet) => automatique(projet, 'ospf'),
  },
  {
    id: 'ospf-debit',
    titre: 'Une liaison plus rapide',
    niveau: 'Terminale',
    theme: 'Le routage automatique',
    notion: 'ospf',
    objectif: 'La liaison directe R1–R2 passe à la fibre, à 10 Gbit/s : la régler, puis vérifier qu’OSPF change de chemin.',
    etapes: [
      'Calculer le nouveau coût de la liaison directe à 10 Gbit/s, et le comparer à celui du chemin par R3 et R4.',
      'En mode conception, cliquer sur le câble R1–R2 et régler son débit à 10 Gbit/s.',
      'En simulation, depuis A : « traceroute 192.168.2.10 ».',
    ],
    indice: 'À 10 Gbit/s, le coût est 10⁸ / 10¹⁰ = 0,01, moins que 0,3.',
    depart: () => {
      const m = deuxChemins();
      automatique(m.projet, 'ospf');
      return m.projet;
    },
    async verifier(projet) {
      const n = machines(projet, { a: 'a', b: 'b', r3: 'r3' });
      if (estVerdict(n)) return n;
      const probleme = diagnosticRoutageAuto(projet, 'ospf');
      if (probleme) return ecart(probleme);
      const direct = projet.cables.find((c) => c.id === 'r1-r2');
      if (!direct) return ecart('Le câble R1–R2 a été supprimé : « Recommencer » remet le réseau de départ.');
      if ((direct.debit ?? 100e6) <= 1e9) return ecart(`Le câble R1–R2 est encore à ${(direct.debit ?? 100e6) / 1e6} Mbit/s (coût ${coutLisible(coutOspf(direct.debit))}) : régler son débit à 10 Gbit/s.`);
      return essayer(projet, async (essai) => {
        await essai.attendre(5000);
        const sauts = await essai.traceroute(n.a, ip(n.b));
        if (sauts.at(-1) !== ip(n.b)) return ecart('A ne joint pas B.');
        if (sauts.some((s) => n.r3.cartes.some((c) => c.ip === s))) return ecart('Les paquets passent encore par R3 et R4 : le coût du chemin direct est-il bien plus petit que 0,3 ?');
        return reussi(`Les paquets prennent la liaison directe : coût ${coutLisible(coutOspf(direct.debit))}, moins que 0,3 par R3 et R4. OSPF suit le débit des liaisons, pas leur nombre.`);
      });
    },
    corriger(projet) {
      projet.cables.find((c) => c.id === 'r1-r2')!.debit = 10e9;
    },
  },
  {
    id: 'panne',
    titre: 'Une panne, un détour',
    niveau: 'Terminale',
    theme: 'Le routage automatique',
    notion: 'pannes',
    objectif: 'Le réseau doit continuer de fonctionner si la liaison R1–R2 tombe en panne : les routeurs doivent trouver seuls un autre chemin.',
    etapes: [
      'En simulation, depuis A : « ping 192.168.3.10 », puis clic droit sur le câble R1–R2, « Couper le câble », et de nouveau le ping : il échoue.',
      'Observer les tables de routage : les routes ajoutées à la main passent toutes par R2.',
      'En mode conception : supprimer ces routes et activer le routage automatique (RIP ou OSPF) sur les quatre routeurs.',
      'En simulation, couper de nouveau le câble R1–R2 : après quelques secondes, le ping passe par R4.',
    ],
    indice: 'Une route ajoutée à la main ne change jamais, et reste prioritaire sur une route apprise. Le routage automatique, lui, retire une route dès que sa liaison est coupée et en cherche une autre.',
    depart: () => {
      const m = carre();
      const route = (r: string, destination: string, passerelle: string, carte: string) =>
        m.projet.noeuds.find((n) => n.id === r)!.routage.routes.push({ destination, masque: '255.255.255.0', passerelle, interface: carte });
      route('r1', '192.168.3.0', '10.0.12.2', '10.0.12.1');
      route('r2', '192.168.3.0', '10.0.23.3', '10.0.23.2');
      route('r2', '192.168.1.0', '10.0.12.1', '10.0.12.2');
      route('r3', '192.168.1.0', '10.0.23.2', '10.0.23.3');
      return m.projet;
    },
    async verifier(projet) {
      const n = machines(projet, { a: 'a', b: 'b' });
      if (estVerdict(n)) return n;
      if (!projet.cables.some((c) => c.id === 'r1-r2')) return ecart('Le câble R1–R2 a été supprimé : la panne se simule en le coupant pendant la simulation (clic droit), pas en le supprimant.');
      const manuel = routeurs(projet).find((r) => r.routage.routes.length);
      const probleme = diagnosticRoutageAuto(projet);
      if (probleme) return ecart(`${probleme} Sans routage automatique, rien ne remplace les routes qui passent par la liaison coupée.`);
      if (manuel) return ecart(`${manuel.nom} a encore des routes ajoutées à la main : elles restent prioritaires sur les routes apprises, même quand leur liaison est en panne ailleurs. Les supprimer.`);
      return essayer(projet, async (essai) => {
        await essai.attendre(30_000);
        if (!(await essai.ping(n.a, ip(n.b)))) return ecart('Avant même la panne, A ne joint pas B.');
        essai.sim.couper('r1-r2', true);
        await essai.attendre(15_000);
        if (!(await essai.ping(n.a, ip(n.b)))) return ecart('Après la coupure du câble R1–R2, A ne joint plus B.');
        const sauts = await essai.traceroute(n.a, ip(n.b));
        return reussi(`Après la coupure, les paquets passent par ${sauts.slice(0, -1).join(', ')} : les routeurs ont trouvé seuls le détour par R4.`);
      });
    },
    corriger(projet) {
      for (const r of routeurs(projet)) r.routage.routes = [];
      automatique(projet, 'ospf');
    },
  },
];

const parId = (id: string) => PREMIERES.find((a) => a.id === id)!;

/** Toutes les activités, dans l'ordre conseillé : par niveau, puis par thème (« Activité suivante » suit cette liste). */
export const ACTIVITES: Activite[] = [
  parId('premier-reseau'),
  parId('meme-reseau'),
  construireReseau,
  parId('passerelle'),
  relierReseaux,
  suivrePaquet,
  compterRouteurs,
  publierPage,
  parId('dns-web'),
  siteDemenage,
  segmentsTcp,
  messagesPing,
  parId('dhcp'),
  filtrerService,
  parId('table-routage'),
  autreChemin,
  parId('rip'),
  parId('ospf'),
  parId('ospf-debit'),
  parId('panne'),
];

export const NIVEAUX: Niveau[] = ['SNT', 'Première', 'Terminale'];
