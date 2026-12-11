// Tutoriel de Terrier : une fiche par composant, par logiciel et par outil. Chaque fiche dit à quoi sert l'élément,
// comment le poser et le régler (mode conception), comment s'en servir (mode simulation), et propose un essai pas à
// pas, souvent avec un petit réseau d'exemple prêt à ouvrir. Textes impersonnels (infinitif), comme les activités.
// Les essais qui ont un réseau d'exemple sont rejoués par les tests (tutoriel.test.ts) : les étapes décrites marchent.

import { envoyerCourriel, releverCourriels, type CompteClient } from '../sim/applis/clients';
import { installerServeurWeb } from '../sim/applis/serveurs';
import * as fs from '../sim/fichiers';
import { DHCP_DEFAUT, PAREFEU_DEFAUT, type Projet } from '../sim/projet';
import { essayer } from './essai';
import { Montage } from './montage';

export type Categorie = 'composant' | 'logiciel' | 'outil';
export const CATEGORIES: Array<{ id: Categorie; titre: string; description: string }> = [
  { id: 'composant', titre: 'Les composants', description: 'Ce qui se pose sur le plan, depuis la palette de gauche (mode conception).' },
  { id: 'logiciel', titre: 'Les logiciels', description: 'Ce qui s’installe sur un ordinateur ou un portable, puis s’utilise en mode simulation.' },
  { id: 'outil', titre: 'Les outils', description: 'Services et fenêtres pour régler le réseau et observer ce qui circule.' },
];

export type Fiche = {
  id: string;
  categorie: Categorie;
  nom: string;
  icone: string;
  /** À quoi sert l'élément, en une ou deux phrases. */
  role: string;
  /** Poser et régler (mode conception). */
  conception?: string[];
  /** S'en servir (mode simulation). */
  utilisation?: string[];
  /** Essai pas à pas, sur le réseau d'exemple s'il y en a un. */
  essai: string[];
  attention?: string[];
  /** Réseau d'exemple, ouvert par « Ouvrir le réseau d'exemple ». */
  exemple?: () => Projet;
  /** Les réglages que l'essai demande (tests). */
  appliquer?: (projet: Projet) => void;
  /** L'essai aboutit sur ce réseau (tests, simulation à part). */
  verifier?: (projet: Projet) => Promise<boolean>;
};

const ICONE = (id: string) => `/icones/${id}.png`;
const noeud = (projet: Projet, id: string) => projet.noeuds.find((n) => n.id === id)!;

// --- Réseaux d'exemple -------------------------------------------------------------------------------------------

/** Deux ordinateurs reliés par un switch (et un troisième pour la table SAT). */
function exempleLocal(trois = false): Projet {
  const m = new Montage();
  const s = m.switch('s', 'Switch', 420, 160);
  const a = m.poste('a', 'A', 200, 340, '192.168.0.10');
  const b = m.poste('b', 'B', 640, 340, '192.168.0.11');
  m.relier(a, s);
  m.relier(b, s);
  if (trois) m.relier(m.poste('c', 'C', 420, 420, '192.168.0.12'), s);
  m.zone(120, 90, 620, 400, 'Réseau 192.168.0.0/24');
  return m.projet;
}

/** Site web : un serveur et un client avec le navigateur ; un serveur DNS ou un pare-feu en plus selon l'essai. */
function exempleWeb(options: { demarre?: boolean; dns?: boolean; parefeu?: boolean } = {}): Projet {
  const m = new Montage();
  const s = m.switch('s', 'Switch', 440, 150);
  const c = m.poste('c', 'Client', 200, 360, '192.168.0.10', { logiciels: { navigateur: {} }, dns: options.dns ? '192.168.0.30' : '' });
  const w = m.poste('w', 'Serveur web', 440, 400, '192.168.0.20', {
    logiciels: {
      serveurWeb: { demarre: Boolean(options.demarre), port: 80, hotesVirtuels: [] },
      explorateur: {},
      editeur: {},
      ...(options.parefeu ? { parefeu: { ...PAREFEU_DEFAUT() } } : {}),
    },
  });
  installerServeurWeb({ noeud: w });
  m.relier(c, s);
  m.relier(w, s);
  if (options.dns) m.relier(m.poste('d', 'Serveur DNS', 680, 360, '192.168.0.30', { logiciels: { serveurDns: { demarre: false, recursif: false, enregistrements: [] } } }), s);
  return m.projet;
}

function exempleRouteur(): Projet {
  const m = new Montage();
  const r = m.routeur('r', 'Routeur', 470, 120, ['192.168.1.1', '192.168.2.1']);
  const s1 = m.switch('s1', 'Switch 1', 250, 230);
  const s2 = m.switch('s2', 'Switch 2', 690, 230);
  const a = m.poste('a', 'A', 250, 400, '192.168.1.10');
  const b = m.poste('b', 'B', 690, 400, '192.168.2.10');
  m.relier(r, s1, { carteA: 0 });
  m.relier(r, s2, { carteA: 1 });
  m.relier(a, s1);
  m.relier(b, s2);
  m.zone(130, 180, 260, 300, 'Réseau 192.168.1.0/24');
  m.zone(570, 180, 260, 300, 'Réseau 192.168.2.0/24', '#dcfce7');
  return m.projet;
}

function exempleDomestique(): Projet {
  const m = new Montage();
  const box = m.domestique('box', 'Box', 470, 260, '42.0.0.10/255.0.0.0', '192.168.0.1/255.255.255.0');
  const maison = m.switch('maison', 'Switch maison', 250, 260);
  const internet = m.switch('internet', 'Internet', 720, 260);
  internet.nuage = true;
  const p1 = m.poste('p1', 'PC 1', 120, 140, '192.168.0.10');
  const p2 = m.poste('p2', 'PC 2', 120, 380, '192.168.0.11');
  const site = m.poste('site', 'Serveur', 880, 260, '42.0.0.20', { masque: '255.0.0.0' });
  m.relier(p1, maison);
  m.relier(p2, maison);
  m.relier(box, maison, { carteA: 1 });
  m.relier(box, internet, { carteA: 0 });
  m.relier(site, internet);
  m.zone(60, 90, 520, 380, 'Maison (réseau local)');
  return m.projet;
}

function exempleDhcp(): Projet {
  const m = new Montage();
  const s = m.switch('s', 'Switch', 440, 150);
  const serveur = m.poste('srv', 'Serveur DHCP', 200, 360, '192.168.0.1');
  serveur.serveurDhcp = DHCP_DEFAUT('192.168.0.1');
  const a = m.poste('a', 'A', 440, 420, '');
  const b = m.poste('b', 'B', 680, 360, '');
  a.cartes[0].masque = '';
  b.cartes[0].masque = '';
  m.relier(serveur, s);
  m.relier(a, s);
  m.relier(b, s);
  return m.projet;
}

function exempleWifi(): Projet {
  const m = new Montage();
  const borne = m.switch('borne', 'Borne Wi-Fi', 440, 180);
  borne.ssid = 'Terrier';
  const a = m.poste('a', 'Ordinateur', 220, 380, '192.168.0.10');
  m.poste('p', 'Portable', 660, 380, '192.168.0.20', { type: 'portable' });
  m.relier(a, borne);
  return m.projet;
}

function exempleMessagerie(): Projet {
  const m = new Montage();
  const s = m.switch('s', 'Switch', 440, 150);
  const serveur = m.poste('m', 'Serveur de messagerie', 440, 420, '192.168.0.40', { logiciels: { serveurMail: { demarre: false, domaine: '', comptes: [] } } });
  const lina = m.poste('l', 'PC de Lina', 200, 360, '192.168.0.10', { logiciels: { clientMail: {} } });
  const hugo = m.poste('h', 'PC de Hugo', 680, 360, '192.168.0.11', { logiciels: { clientMail: {} } });
  for (const n of [serveur, lina, hugo]) m.relier(n, s);
  return m.projet;
}

function exempleEcho(): Projet {
  const m = new Montage();
  const s = m.switch('s', 'Switch', 440, 150);
  m.relier(m.poste('c', 'Client', 220, 380, '192.168.0.10', { logiciels: { client: {} } }), s);
  m.relier(m.poste('e', 'Serveur echo', 660, 380, '192.168.0.50', { logiciels: { serveurEcho: { demarre: false, port: 55555 } } }), s);
  return m.projet;
}

function exemplePairAPair(): Projet {
  const m = new Montage();
  const s = m.switch('s', 'Switch', 440, 150);
  const postes = ['P1', 'P2', 'P3'].map((nom, i) => m.poste(nom.toLowerCase(), nom, 200 + i * 240, 380, `192.168.0.${10 + i}`, { logiciels: { pairAPair: {}, explorateur: {} } }));
  for (const p of postes) m.relier(p, s);
  fs.creerDossier(postes[0].fichiers, '/peer2peer');
  fs.ecrire(postes[0].fichiers, '/peer2peer/renard-roux.txt', 'Le renard roux vit dans les forêts, les champs et les villes.');
  return m.projet;
}

// --- Vérifications des essais (tests) ---------------------------------------------------------------------------

const pingOk = (projet: Projet, de: string, ip: string, attente = 0) =>
  essayer(projet, async (e) => {
    if (attente) await e.attendre(attente);
    return e.ping(noeud(projet, de), ip);
  });

const pageOk = (projet: Projet, de: string, adresse: string) => essayer(projet, async (e) => (await e.http(noeud(projet, de), adresse)).statut === 200);

// --- Fiches ------------------------------------------------------------------------------------------------------

const INSTALLER = 'Si le logiciel n’est pas sur le bureau : « Installation de logiciels », le choisir dans « Disponibles », la flèche vers « Installés », puis « Appliquer les modifications ».';

export const FICHES: Fiche[] = [
  // Composants -----------------------------------------------------------------------------------------------------
  {
    id: 'ordinateur',
    categorie: 'composant',
    nom: 'Ordinateur',
    icone: ICONE('ordinateur'),
    role: 'Une machine du réseau, avec une carte réseau : elle envoie et reçoit des paquets, et fait tourner des logiciels (ligne de commande, navigateur, serveurs…).',
    conception: [
      'Glisser l’ordinateur de la palette sur le plan (un simple clic le pose au centre de la vue).',
      'Le relier avec le câble à un switch, ou directement à un autre ordinateur.',
      'Cliquer dessus : ses réglages s’ouvrent en bas. Régler le nom, l’adresse IP (192.168.0.10), le masque (255.255.255.0), la passerelle (le routeur de son réseau) et le serveur DNS. Une valeur incorrecte s’affiche en rouge.',
      '« Adressage automatique par serveur DHCP » : l’adresse viendra d’un serveur DHCP au lancement de la simulation.',
      '« Configuration du service DHCP » : faire de cet ordinateur un serveur DHCP (voir la fiche « Serveur DHCP »).',
      '« Activer routage des paquets » : l’ordinateur relaie les paquets entre ses réseaux, comme un routeur.',
    ],
    utilisation: [
      'En mode simulation, cliquer sur l’ordinateur : son bureau s’ouvre, avec ses logiciels (double-clic pour en ouvrir un).',
      '« Installation de logiciels » ajoute ou retire des logiciels.',
      'Clic droit : « Afficher les échanges de données » de sa carte réseau, ou « Éteindre (panne) ».',
    ],
    essai: [
      'Ouvrir le réseau d’exemple : A (192.168.0.10) et B (192.168.0.11), reliés par un switch.',
      'Passer en mode simulation (bouton « Simulation » ou Ctrl+R).',
      'Cliquer sur A, puis double-cliquer sur « Ligne de commande ».',
      'Taper ipconfig (Entrée) : l’adresse, le masque et l’adresse MAC de A s’affichent.',
      'Taper ping 192.168.0.11 : quatre réponses de B reviennent.',
    ],
    attention: [
      'Deux machines d’un même réseau ont des adresses différentes, mais le même début (192.168.0.…) et le même masque.',
      'Sans passerelle, un ordinateur ne joint que les machines de son propre réseau.',
    ],
    exemple: () => exempleLocal(),
    verifier: (p) => pingOk(p, 'a', '192.168.0.11'),
  },
  {
    id: 'portable',
    categorie: 'composant',
    nom: 'Portable',
    icone: ICONE('portable'),
    role: 'Un ordinateur portable : les mêmes réglages et les mêmes logiciels que l’ordinateur, avec en plus le Wi-Fi.',
    conception: [
      'Le poser et le régler comme un ordinateur (adresse IP, masque, passerelle, DNS).',
      'Pour le relier sans câble : choisir « Sans fil (Wi-Fi) », puis le réseau sans fil (SSID) d’un switch. La liaison apparaît en pointillés.',
      'Le SSID se règle sur le switch (champ « Nom Wi-Fi (SSID) »).',
    ],
    utilisation: ['Comme un ordinateur : clic pour ouvrir son bureau, clic droit pour les échanges de données.'],
    essai: [
      'Ouvrir le réseau d’exemple : la borne Wi-Fi (un switch dont le SSID est « Terrier »), un ordinateur relié par câble, et un portable isolé.',
      'Cliquer sur le portable, choisir « Sans fil (Wi-Fi) », puis le SSID « Terrier » : une liaison en pointillés apparaît.',
      'Passer en mode simulation, ouvrir la ligne de commande du portable et taper ping 192.168.0.10.',
    ],
    attention: ['Un SSID vide sur le switch désactive son Wi-Fi.'],
    exemple: exempleWifi,
    appliquer: (p) => {
      const portable = noeud(p, 'p');
      portable.sansFil = true;
      portable.ssid = 'Terrier';
    },
    verifier: (p) => pingOk(p, 'p', '192.168.0.10'),
  },
  {
    id: 'switch',
    categorie: 'composant',
    nom: 'Switch',
    icone: ICONE('switch'),
    role: 'Relie les machines d’un même réseau local (24 ports). Il apprend sur quel port se trouve chaque adresse MAC (table SAT) et n’envoie chaque trame que vers le bon port.',
    conception: [
      'Le poser, puis relier chaque machine au switch avec le câble.',
      '« Nom Wi-Fi (SSID) » : les portables et ordinateurs sans fil réglés sur ce nom s’y relient sans câble.',
      '« Afficher comme un nuage » : le switch prend l’apparence d’un nuage, pour représenter Internet.',
      '« Temps de rétention SAT » : durée pendant laquelle une adresse apprise reste dans la table.',
    ],
    utilisation: ['En mode simulation, cliquer sur le switch : sa table SAT montre chaque adresse MAC apprise et son port. « Vider la table » l’efface.'],
    essai: [
      'Ouvrir le réseau d’exemple : A, B et C sur un même switch.',
      'Passer en mode simulation et cliquer sur le switch : la table SAT est vide.',
      'Depuis la ligne de commande de A, taper ping 192.168.0.11.',
      'Cliquer de nouveau sur le switch : les adresses MAC de A et de B apparaissent, chacune avec son port. C n’a encore rien envoyé : il n’y est pas.',
    ],
    attention: ['Un switch n’a pas d’adresse IP : il ne regarde que les adresses MAC. Pour relier deux réseaux différents, il faut un routeur.'],
    exemple: () => exempleLocal(true),
    verifier: (p) => pingOk(p, 'a', '192.168.0.11'),
  },
  {
    id: 'routeur',
    categorie: 'composant',
    nom: 'Routeur',
    icone: ICONE('routeur'),
    role: 'Relie des réseaux différents. Il a une carte réseau (et une adresse IP) dans chaque réseau, et choisit par où envoyer chaque paquet grâce à sa table de routage.',
    conception: [
      'Le poser : Terrier demande son nombre d’interfaces (de 2 à 8), une par réseau à relier.',
      'Relier chaque interface au switch de son réseau. Les câbles prennent la couleur de leur carte quand le routeur est choisi.',
      'Onglets « Carte réseau 1, 2… » : l’adresse IP et le masque de chaque carte, dans le réseau qu’elle touche (192.168.1.1 dans 192.168.1.0/24…).',
      'Onglet « Table de routage » : « Nouvelle ligne » ajoute une route à la main (réseau de destination, masque, passerelle suivante, interface). « Afficher toutes les lignes » montre aussi les routes automatiques.',
      'Onglet « Général », « Routage automatique » : RIP (le moins de routeurs à traverser) ou OSPF (le chemin de plus petit coût) ; les routeurs s’échangent alors leurs routes.',
      '« Configurer le pare-feu » et « Gérer les connexions » (ajouter ou retirer des cartes).',
      'Sur chaque ordinateur, la passerelle est l’adresse du routeur dans son réseau.',
    ],
    utilisation: [
      'En mode simulation, cliquer sur le routeur : table de routage (avec la métrique des routes apprises), voisins et annonces OSPF, journal du pare-feu, et sa propre ligne de commande.',
      'Clic droit sur un câble : « Couper le câble (panne) » ; avec RIP ou OSPF, les routeurs cherchent un autre chemin.',
    ],
    essai: [
      'Ouvrir le réseau d’exemple : A (192.168.1.10) et B (192.168.2.10), dans deux réseaux reliés par un routeur.',
      'Passer en mode simulation et faire ping 192.168.2.10 depuis A : « Destination inaccessible », A n’a pas de passerelle.',
      'Revenir en mode conception (Ctrl+D). Régler la passerelle de A sur 192.168.1.1 et celle de B sur 192.168.2.1.',
      'En mode simulation, recommencer le ping : B répond. Taper traceroute 192.168.2.10 : le routeur est la première étape du chemin.',
    ],
    attention: [
      'Chaque carte du routeur est dans un réseau différent.',
      'Le retour compte autant que l’aller : B doit aussi savoir comment répondre à A.',
    ],
    exemple: exempleRouteur,
    appliquer: (p) => {
      noeud(p, 'a').passerelle = '192.168.1.1';
      noeud(p, 'b').passerelle = '192.168.2.1';
    },
    verifier: (p) => pingOk(p, 'a', '192.168.2.10'),
  },
  {
    id: 'domestique',
    categorie: 'composant',
    nom: 'Routeur domestique',
    icone: ICONE('domestique'),
    role: 'La « box » d’une maison : un côté Internet (WAN) et un côté réseau local (LAN). Les machines de la maison sortent sur Internet avec l’adresse unique de la box (traduction d’adresses, NAT).',
    conception: [
      'Relier le côté LAN au switch de la maison, et le côté WAN à Internet (par exemple un switch affiché comme un nuage).',
      'Onglet « Réseau local (LAN) » : l’adresse de la box dans la maison (192.168.0.1), et « Configuration du service DHCP » pour donner les adresses aux machines de la maison.',
      'Onglet « Internet (WAN) » : l’adresse publique de la box, ou « Adressage automatique » si un serveur DHCP la donne.',
      'Onglet « Général » : la passerelle côté Internet, le pare-feu, et « Redirection de port » pour rendre un serveur de la maison joignable depuis Internet.',
    ],
    utilisation: ['En mode simulation, cliquer sur la box : sa table NAT montre chaque connexion sortante, avec le port de la box qui la remplace.'],
    essai: [
      'Ouvrir le réseau d’exemple : deux PC dans la maison, la box, et un serveur sur Internet (42.0.0.20).',
      'Cliquer sur la box, onglet « Réseau local (LAN) », « Configuration du service DHCP » : cocher « Activer le service DHCP », puis OK.',
      'Sur PC 1 et PC 2, cocher « Adressage automatique par serveur DHCP ».',
      'Passer en mode simulation. Sur PC 1 : ipconfig montre une adresse de la plage (192.168.0.100…). Puis ping 42.0.0.20.',
      'Cliquer sur la box : la table NAT montre l’échange de PC 1, sorti avec l’adresse 42.0.0.10.',
    ],
    attention: ['Depuis Internet, on ne voit que l’adresse de la box : pour joindre un serveur de la maison, il faut une redirection de port.'],
    exemple: exempleDomestique,
    appliquer: (p) => {
      const box = noeud(p, 'box');
      box.serveurDhcp = { ...DHCP_DEFAUT('192.168.0.1'), actif: true };
      for (const id of ['p1', 'p2']) noeud(p, id).dhcp = true;
    },
    verifier: (p) => pingOk(p, 'p1', '42.0.0.20', 5000),
  },
  {
    id: 'modem',
    categorie: 'composant',
    nom: 'Modem',
    icone: ICONE('modem'),
    role: 'Relie le réseau de ce Terrier au réseau d’un autre Terrier, sur un autre ordinateur de la salle : deux groupes construisent chacun une partie, puis les relient.',
    conception: [
      'Poser un modem dans chaque projet et le relier (câble) à un switch ou à un routeur.',
      'Sur l’un des deux : cocher « Attendre les connexions entrantes ». Sur l’autre : écrire l’« Adresse IP de l’autre ordinateur » (celle de l’ordinateur de la salle, pas une adresse du réseau simulé) et le même port.',
    ],
    utilisation: [
      'En mode simulation, cliquer sur le modem qui attend : « Activer ». Puis sur l’autre : « Connecter ».',
      'Les trames passent alors d’un Terrier à l’autre comme sur un câble.',
    ],
    essai: [
      'Sur deux ordinateurs de la salle, construire chacun un petit réseau (adresses différentes, et un routeur si les réseaux diffèrent).',
      'Régler les deux modems comme ci-dessus, passer en mode simulation, activer puis connecter.',
      'Faire un ping d’un réseau vers l’autre.',
    ],
    attention: ['La liaison entre modems n’existe que dans l’application installée (pas dans un navigateur), et le pare-feu de l’ordinateur de la salle doit laisser passer le port choisi.'],
  },
  {
    id: 'cable',
    categorie: 'composant',
    nom: 'Câble',
    icone: '',
    role: 'Relie deux machines. Les trames le parcourent en 10 ms simulées ; son débit compte pour OSPF, et il peut perdre des trames.',
    conception: [
      'Choisir l’outil câble, puis cliquer sur une machine et sur une autre. Échap arrête l’outil.',
      'Cliquer sur un câble : son débit (coût OSPF = 10⁸ / débit) et la part de « Trames perdues (%) ».',
      'Un switch accepte 24 câbles ; un routeur, un par interface.',
    ],
    utilisation: ['En mode simulation, les paquets se déplacent sur les câbles (la vitesse se règle en haut). Clic droit : « Couper le câble (panne) », puis « Rebrancher le câble ».'],
    essai: [
      'Dans le réseau de la fiche « Ordinateur », cliquer sur un câble et régler « Trames perdues » à 50 %.',
      'En mode simulation, ping 192.168.0.11 depuis A : certaines réponses manquent.',
      'Couper le câble (clic droit) : plus aucune réponse. Le rebrancher : les réponses reviennent.',
    ],
  },

  // Logiciels -------------------------------------------------------------------------------------------------------
  {
    id: 'terminal',
    categorie: 'logiciel',
    nom: 'Ligne de commande',
    icone: ICONE('terminal'),
    role: 'Tester et examiner le réseau avec des commandes, comme dans un vrai système.',
    utilisation: [
      INSTALLER,
      'ipconfig : adresse IP, masque, passerelle, DNS et adresse MAC de la machine.',
      'ping <adresse ou nom> : la machine répond-elle ? (quatre essais, avec le temps de réponse).',
      'traceroute <adresse> : les routeurs traversés, un par ligne.',
      'arp : la table ARP (adresses IP et MAC déjà connues) ; arp -d l’efface.',
      'route : la table de routage de la machine. netstat : les connexions en cours.',
      'host <nom> et nslookup <nom> : demander au serveur DNS l’adresse d’un nom.',
      'tcpdump : les échanges de données au fil de l’eau (Ctrl+C pour arrêter).',
      'dir, cd, pwd, mkdir, touch, cat, copy, move, del : les fichiers de la machine. help <commande> explique une commande.',
    ],
    essai: [
      'Ouvrir le réseau d’exemple, passer en mode simulation et ouvrir la ligne de commande de A.',
      'arp : la table est vide. ping 192.168.0.11, puis arp : l’adresse MAC de B y est, apprise avant le ping.',
      'help ping : l’usage de la commande.',
    ],
    exemple: () => exempleLocal(),
    verifier: (p) => pingOk(p, 'a', '192.168.0.11'),
  },
  {
    id: 'serveurWeb',
    categorie: 'logiciel',
    nom: 'Serveur web',
    icone: ICONE('serveurWeb'),
    role: 'Publie des pages web (HTTP, port 80) : les fichiers du dossier /webserver de la machine.',
    utilisation: [
      INSTALLER,
      '« Démarrer » : le serveur attend les demandes. « Arrêter » le coupe.',
      'Les pages sont dans /webserver ; index.html s’affiche quand on demande l’adresse seule. Les modifier avec l’explorateur de fichiers et l’éditeur de textes.',
      '« Activer les hôtes virtuels » : plusieurs sites sur le même serveur, chacun dans son dossier, selon le nom demandé.',
    ],
    essai: [
      'Ouvrir le réseau d’exemple. Passer en mode simulation.',
      'Cliquer sur « Serveur web » (la machine), ouvrir le logiciel « Serveur web » et cliquer sur « Démarrer ».',
      'Cliquer sur « Client », ouvrir le navigateur web, écrire 192.168.0.20 et cliquer sur « Afficher » : la page d’accueil du serveur s’affiche.',
      'Sur le serveur, ouvrir l’explorateur de fichiers, le dossier webserver, puis index.html dans l’éditeur : changer le titre, enregistrer, et actualiser le navigateur.',
    ],
    exemple: () => exempleWeb(),
    appliquer: (p) => void ((noeud(p, 'w').logiciels.serveurWeb as { demarre: boolean }).demarre = true),
    verifier: (p) => pageOk(p, 'c', 'http://192.168.0.20/'),
  },
  {
    id: 'navigateur',
    categorie: 'logiciel',
    nom: 'Navigateur web',
    icone: ICONE('navigateur'),
    role: 'Afficher les pages d’un serveur web, par son adresse IP ou par son nom (avec un serveur DNS).',
    utilisation: [
      INSTALLER,
      'Écrire l’adresse (192.168.0.20, ou http://www.renard.fr/page.html) puis « Afficher ».',
      'Les liens se suivent d’un clic ; « Précédente », « Suivante » et « Actualiser » comme dans un vrai navigateur.',
      'Chaque image et chaque feuille de style est une demande à part : tout se voit dans les échanges de données.',
    ],
    essai: [
      'Ouvrir le réseau d’exemple de la fiche « Serveur web », démarrer le serveur, puis afficher 192.168.0.20 dans le navigateur du client.',
      'Ouvrir les échanges de données du client (clic droit) : la poignée de main TCP, puis GET / HTTP/1.1 et la réponse 200 OK.',
    ],
    attention: ['Pour un nom (www…), la machine doit connaître un serveur DNS (champ « Serveur DNS » de ses réglages).'],
    exemple: () => exempleWeb(),
    appliquer: (p) => void ((noeud(p, 'w').logiciels.serveurWeb as { demarre: boolean }).demarre = true),
    verifier: (p) => pageOk(p, 'c', 'http://192.168.0.20/'),
  },
  {
    id: 'serveurDns',
    categorie: 'logiciel',
    nom: 'Serveur DNS',
    icone: ICONE('serveurDns'),
    role: 'L’annuaire du réseau : il donne l’adresse IP qui correspond à un nom (www.renard.fr → 192.168.0.20).',
    utilisation: [
      INSTALLER,
      'Onglet « Adresse (A) » : un nom de domaine et son adresse IP, puis « Ajouter ».',
      'Onglet « Échange de messages (MX) » : le serveur de messagerie d’un domaine. Onglet « Serveur de noms (NS) » : déléguer un domaine à un autre serveur DNS.',
      '« Activer la résolution récursive de domaine » : le serveur demande lui-même aux autres serveurs les noms qu’il ne connaît pas.',
      '« Démarrer », et l’onglet « Journal » pour suivre les questions reçues.',
      'Sur les machines clientes : le champ « Serveur DNS » de leurs réglages contient l’adresse de ce serveur.',
    ],
    essai: [
      'Ouvrir le réseau d’exemple : le serveur web (déjà démarré), le serveur DNS et le client, dont le serveur DNS est 192.168.0.30.',
      'Passer en mode simulation. Sur « Serveur DNS », ouvrir le logiciel : onglet « Adresse (A) », nom www.renard.fr, adresse 192.168.0.20, « Ajouter », puis « Démarrer ».',
      'Sur le client : host www.renard.fr dans la ligne de commande, puis http://www.renard.fr dans le navigateur.',
    ],
    exemple: () => exempleWeb({ demarre: true, dns: true }),
    appliquer: (p) => void (noeud(p, 'd').logiciels.serveurDns = { demarre: true, recursif: false, enregistrements: [{ nom: 'www.renard.fr', type: 'A', valeur: '192.168.0.20' }] }),
    verifier: (p) => pageOk(p, 'c', 'http://www.renard.fr/'),
  },
  {
    id: 'serveurMail',
    categorie: 'logiciel',
    nom: 'Serveur de messagerie',
    icone: ICONE('serveurMail'),
    role: 'Reçoit les courriels d’un domaine (SMTP, port 25) et les garde dans la boîte de chaque compte jusqu’à leur relève (POP3, port 110).',
    utilisation: [
      INSTALLER,
      '« Domaine de messagerie » : renard.fr (les adresses seront prénom@renard.fr). Il se règle serveur arrêté.',
      'Onglet « Nouveau compte » : identifiant, prénom et nom, mot de passe, puis « Créer le compte ». « Liste des comptes » montre les boîtes.',
      '« Démarrer », et « Journal » pour suivre les commandes SMTP et POP3.',
      'Entre deux domaines, le serveur relaie le courriel grâce à l’enregistrement MX du domaine du destinataire (serveur DNS).',
    ],
    essai: [
      'Ouvrir le réseau d’exemple. Passer en mode simulation et ouvrir le logiciel du serveur de messagerie.',
      'Domaine : renard.fr. Créer les comptes lina et hugo (mot de passe au choix), puis « Démarrer ».',
      'Suite avec la fiche « Client de messagerie ».',
    ],
    exemple: exempleMessagerie,
  },
  {
    id: 'clientMail',
    categorie: 'logiciel',
    nom: 'Client de messagerie',
    icone: ICONE('clientMail'),
    role: 'Écrire et envoyer des courriels (SMTP), relever ceux qui sont arrivés (POP3).',
    utilisation: [
      INSTALLER,
      '« Gérer le compte » : nom, adresse électronique, serveur POP3 et serveur SMTP (nom ou adresse IP du serveur de messagerie), identifiant et mot de passe du compte, puis « Enregistrer ».',
      '« Écrire » : pour, copie, sujet et texte, puis « Envoyer ».',
      '« Relever » : récupère les messages du serveur (ils quittent alors le serveur). « Reçus » et « Envoyés » les rangent ; « Répondre » et « Supprimer ».',
    ],
    essai: [
      'Après la fiche « Serveur de messagerie » : sur le PC de Lina, ouvrir le client, « Gérer le compte » : adresse lina@renard.fr, serveurs POP3 et SMTP 192.168.0.40, identifiant lina et son mot de passe.',
      '« Écrire » à hugo@renard.fr, puis « Envoyer ».',
      'Sur le PC de Hugo, régler son compte de la même façon, puis « Relever » : le message de Lina arrive.',
      'Les échanges de données du serveur montrent les commandes SMTP (MAIL FROM, RCPT TO, DATA) puis POP3 (USER, PASS, RETR).',
    ],
    exemple: exempleMessagerie,
    appliquer: (p) =>
      void (noeud(p, 'm').logiciels.serveurMail = {
        demarre: true,
        domaine: 'renard.fr',
        comptes: [
          { utilisateur: 'lina', motDePasse: 'renard', boite: [] },
          { utilisateur: 'hugo', motDePasse: 'goupil', boite: [] },
        ],
      }),
    verifier: (p) =>
      essayer(p, async (e) => {
        const compte = (utilisateur: string, motDePasse: string): CompteClient => ({
          nom: utilisateur,
          adresse: `${utilisateur}@renard.fr`,
          serveurPop3: '192.168.0.40',
          portPop3: 110,
          serveurSmtp: '192.168.0.40',
          portSmtp: 25,
          utilisateur,
          motDePasse,
        });
        try {
          const lina = e.sim.hotes.get('l')!;
          const hugo = e.sim.hotes.get('h')!;
          await e.sim.horloge.jusqua(envoyerCourriel(lina, compte('lina', 'renard'), { de: 'lina@renard.fr', pour: 'hugo@renard.fr', copie: '', objet: 'Bonjour', date: '', corps: 'Salut Hugo !' }, ''));
          const recus = await e.sim.horloge.jusqua(releverCourriels(hugo, compte('hugo', 'goupil')));
          return recus.length === 1 && recus[0].includes('Salut Hugo');
        } catch {
          // Serveur pas démarré, compte inconnu… : l'essai n'aboutit pas.
          return false;
        }
      }),
  },
  {
    id: 'serveurEcho',
    categorie: 'logiciel',
    nom: 'Serveur générique (echo)',
    icone: ICONE('serveurEcho'),
    role: 'Un serveur TCP qui renvoie tout ce qu’il reçoit : le plus simple pour observer une connexion TCP (ouverture, échanges, fermeture).',
    utilisation: [INSTALLER, 'Choisir le port (55555 par défaut), puis « Démarrer ». Le journal montre les connexions et les messages.'],
    essai: [
      'Ouvrir le réseau d’exemple et passer en mode simulation. Sur « Serveur echo », démarrer le serveur générique.',
      'Suite avec la fiche « Client générique ».',
    ],
    exemple: exempleEcho,
  },
  {
    id: 'client',
    categorie: 'logiciel',
    nom: 'Client générique',
    icone: ICONE('client'),
    role: 'Se connecter à un serveur TCP (adresse et port) et lui envoyer des lignes de texte.',
    utilisation: [INSTALLER, '« Adresse du serveur » et « Port du serveur », puis « Connecter ». Écrire un message et « Envoyer » ; la réponse s’affiche. « Déconnecter » ferme la connexion.'],
    essai: [
      'Après la fiche « Serveur générique » : sur le client, adresse 192.168.0.50, port 55555, « Connecter ».',
      'Envoyer « Bonjour » : le serveur renvoie « Bonjour ».',
      'Dans les échanges de données du client : SYN, SYN-ACK, ACK (ouverture), les données et leurs acquittements, puis FIN de chaque côté à la déconnexion.',
      'Essayer le port 4444 : la connexion est refusée (le serveur répond RST).',
    ],
    exemple: exempleEcho,
  },
  {
    id: 'parefeu',
    categorie: 'logiciel',
    nom: 'Pare-feu',
    icone: ICONE('parefeu'),
    role: 'Filtre les paquets qui arrivent sur la machine : ceux qui correspondent à une règle « accepter » passent, les autres suivent la règle par défaut.',
    utilisation: [
      INSTALLER,
      'Onglet « Général » : « Activer le pare-feu » (sans cela, les règles ne s’appliquent pas), « Filtrer les paquets ICMP » (bloque les ping), « Ne filtrer que les paquets SYN » (seules les demandes de connexion TCP sont contrôlées), « Activer le filtre pour UDP ».',
      'Onglet « Règles du pare-feu » : « Nouvelle règle », puis IP source, IP destination, protocole, port et action (accepter ou rejeter). Les règles se lisent de haut en bas : la première qui correspond décide. « Règle par défaut » : ce qui arrive aux paquets qu’aucune règle ne décrit.',
      'Onglet « Journal » : les paquets rejetés.',
      'Sur un routeur, le pare-feu se règle dans ses réglages (« Configurer le pare-feu »), avec en plus le choix des interfaces filtrées.',
    ],
    essai: [
      'Ouvrir le réseau d’exemple : le serveur web est démarré et a un pare-feu, pas encore actif. En mode simulation, le navigateur du client affiche 192.168.0.20.',
      'Sur le serveur, ouvrir le pare-feu et cocher « Activer le pare-feu » : la règle par défaut rejette, la page ne s’affiche plus.',
      'Onglet « Règles du pare-feu », « Nouvelle règle » : protocole TCP, port 80, action accepter. La page s’affiche de nouveau.',
      'Le journal du pare-feu montre les connexions rejetées avant la règle.',
    ],
    exemple: () => exempleWeb({ demarre: true, parefeu: true }),
    appliquer: (p) =>
      void (noeud(p, 'w').logiciels.parefeu = {
        ...PAREFEU_DEFAUT(),
        actif: true,
        regles: [{ id: 'r1', source: '', masqueSource: '', destination: '', masqueDestination: '', protocole: 'TCP', port: '80', action: 'accepter' }],
      }),
    verifier: (p) => pageOk(p, 'c', 'http://192.168.0.20/'),
  },
  {
    id: 'explorateur',
    categorie: 'logiciel',
    nom: 'Explorateur de fichiers',
    icone: ICONE('explorateur'),
    role: 'Les dossiers et les fichiers de la machine simulée ; échanger des fichiers avec le vrai ordinateur.',
    utilisation: [
      INSTALLER,
      '« Nouveau dossier », « Nouveau fichier », « Renommer », « Supprimer ».',
      '« Importer… » copie un fichier du vrai ordinateur (une image, une page HTML) dans le dossier ouvert ; « Exporter… » fait l’inverse.',
      'Double-clic sur un fichier texte : il s’ouvre dans l’éditeur ; sur une image : dans l’afficheur d’images.',
    ],
    essai: [
      'Sur un serveur web, ouvrir le dossier webserver et « Importer… » une photo de renard.',
      'Dans index.html (éditeur de textes), ajouter <img src="renard.jpg">, enregistrer, puis afficher la page dans un navigateur.',
    ],
  },
  {
    id: 'editeur',
    categorie: 'logiciel',
    nom: 'Éditeur de textes',
    icone: ICONE('editeur'),
    role: 'Écrire et modifier les fichiers texte de la machine : pages HTML du serveur web, fichiers de configuration.',
    utilisation: [INSTALLER, '« Nouveau », « Ouvrir… », « Enregistrer », « Enregistrer sous… ». Un fichier ouvert depuis l’explorateur arrive directement dans l’éditeur.'],
    essai: ['Sur un serveur web, ouvrir /webserver/index.html, changer le texte entre <h1> et </h1>, enregistrer, puis actualiser le navigateur d’un client.'],
  },
  {
    id: 'images',
    categorie: 'logiciel',
    nom: 'Afficheur d’images',
    icone: ICONE('images'),
    role: 'Voir les images de la machine (importées, ou téléchargées avec Gnutella).',
    utilisation: [INSTALLER, '« Ouvrir une image… » et choisir le fichier.'],
    essai: ['Importer une image avec l’explorateur, puis l’ouvrir dans l’afficheur.'],
  },
  {
    id: 'pairAPair',
    categorie: 'logiciel',
    nom: 'Gnutella (pair à pair)',
    icone: ICONE('pairAPair'),
    role: 'Un réseau sans serveur central : chaque machine partage les fichiers de son dossier /peer2peer, et les recherches passent de voisin en voisin.',
    utilisation: [
      INSTALLER,
      'Onglet « Réseau » : l’adresse IP d’une machine qui a aussi Gnutella, puis « Rejoindre le réseau ».',
      'Onglet « Rechercher » : un mot-clé, « Rechercher », puis « Télécharger » un résultat (il arrive dans /peer2peer).',
      'Onglet « Fichiers partagés » : ce que la machine propose aux autres.',
    ],
    essai: [
      'Ouvrir le réseau d’exemple : P1 partage renard-roux.txt. Passer en mode simulation.',
      'Sur P2 : Gnutella, rejoindre le réseau par 192.168.0.10 (P1). Sur P3 : le rejoindre par 192.168.0.11 (P2).',
      'Sur P3, rechercher « renard » : la recherche passe par P2 et trouve le fichier de P1. Le télécharger.',
    ],
    exemple: exemplePairAPair,
  },

  // Outils ----------------------------------------------------------------------------------------------------------
  {
    id: 'dhcp',
    categorie: 'outil',
    nom: 'Serveur DHCP',
    icone: ICONE('dhcp'),
    role: 'Donne automatiquement une adresse IP (et le masque, la passerelle, le DNS) aux machines qui la demandent au démarrage.',
    conception: [
      'Sur une machine à l’adresse fixe : « Configuration du service DHCP ». Début et fin de plage (les adresses à distribuer), « Activer le service DHCP ».',
      'Passerelle et DNS donnés aux clients : ceux de la machine (un routeur se donne lui-même), ou d’autres adresses tapées dans ces champs (« Configuration manuelle »). Sans passerelle, les clients ne joignent que leur propre réseau.',
      'Onglet des adresses fixes : toujours la même adresse pour une adresse MAC donnée (une imprimante, un serveur).',
      'Sur les clients : cocher « Adressage automatique par serveur DHCP ».',
    ],
    utilisation: ['En mode simulation, le bureau d’un client affiche « Demande d’adresse au serveur DHCP… », puis « Adresse obtenue par DHCP ». Sans réponse : une adresse de secours (169.254…).'],
    essai: [
      'Ouvrir le réseau d’exemple : un serveur (192.168.0.1) et deux clients sans adresse.',
      'Sur le serveur : « Configuration du service DHCP », garder la plage 192.168.0.100 à 192.168.0.150, cocher « Activer le service DHCP ».',
      'Sur A et B : cocher « Adressage automatique par serveur DHCP ».',
      'Passer en mode simulation : chaque client obtient une adresse (ipconfig), et ping 192.168.0.1 répond.',
      'Les échanges de données du serveur montrent DISCOVER, OFFER, REQUEST et ACK.',
    ],
    exemple: exempleDhcp,
    appliquer: (p) => {
      noeud(p, 'srv').serveurDhcp = { ...DHCP_DEFAUT('192.168.0.1'), actif: true };
      for (const id of ['a', 'b']) noeud(p, id).dhcp = true;
    },
    verifier: (p) => pingOk(p, 'a', '192.168.0.1', 5000),
  },
  {
    id: 'echanges',
    categorie: 'outil',
    nom: 'Échanges de données',
    icone: ICONE('echanges'),
    role: 'Tout ce qui passe par une carte réseau, trame par trame, couche par couche : le meilleur moyen de comprendre ce que fait le réseau.',
    utilisation: [
      'En mode simulation, clic droit sur une machine : « Afficher les échanges de données » de l’une de ses cartes.',
      'Une ligne par trame, colorée selon la couche (accès réseau, Internet, transport, application). Cliquer sur une ligne : son détail (Ethernet, IP ou ARP, ICMP, TCP ou UDP, application).',
      'Le filtre ne garde que les lignes qui contiennent un mot (ARP, TCP, 192.168.0.11…). « Exporter comme texte » enregistre le tableau.',
      'La vitesse de la simulation se règle en haut : au plus lent, on suit chaque trame sur le plan.',
    ],
    essai: [
      'Dans le réseau de la fiche « Ordinateur », ouvrir les échanges de données de A, puis faire ping 192.168.0.11.',
      'Lire dans l’ordre : la question ARP (qui a 192.168.0.11 ?), la réponse ARP avec l’adresse MAC de B, puis les demandes et réponses ICMP du ping.',
      'Recommencer le ping : il n’y a plus d’ARP, l’adresse MAC est déjà connue.',
    ],
  },
];

export const ficheDe = (id: string) => FICHES.find((f) => f.id === id);
