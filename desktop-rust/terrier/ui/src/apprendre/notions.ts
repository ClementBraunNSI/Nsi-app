// Notions de réseau, du SNT à la Terminale : un court texte, ce qu'il faut retenir, et ce qu'il faut observer dans
// Terrier. Les activités de chaque notion se lancent depuis le guide.

import type { Niveau } from './activites';

export type Notion = { id: string; titre: string; niveau: Niveau; texte: string[]; retenir: string[]; observer: string };

export const NOTIONS: Notion[] = [
  {
    id: 'adresse-ip',
    titre: 'Adresse IP et masque',
    niveau: 'SNT',
    texte: [
      'Chaque carte réseau d’une machine a une adresse IP (version 4) : quatre nombres de 0 à 255, par exemple 192.168.1.10.',
      'Le masque indique quelle partie de l’adresse désigne le réseau. Avec 255.255.255.0 (noté /24), les trois premiers nombres désignent le réseau, le dernier la machine : 192.168.1.10 est la machine 10 du réseau 192.168.1.0.',
      'Deux machines du même réseau communiquent directement. Pour un autre réseau, il faut passer par un routeur.',
    ],
    retenir: [
      'Même réseau : mêmes nombres là où le masque vaut 255.',
      'Dans un réseau /24, le dernier nombre 0 désigne le réseau et 255 la diffusion (toutes les machines) : ni l’un ni l’autre ne sert pour une machine.',
      'Deux machines ne doivent jamais avoir la même adresse.',
    ],
    observer: 'Cliquer sur une machine en mode conception : son adresse et son masque. Une valeur incorrecte s’affiche en rouge.',
  },
  {
    id: 'switch',
    titre: 'Le switch et les adresses MAC',
    niveau: 'SNT',
    texte: [
      'Un switch relie les machines d’un même réseau local. Chaque carte réseau a une adresse MAC, fixée à sa fabrication (six nombres hexadécimaux).',
      'Le switch apprend sur quel port se trouve chaque adresse MAC, en regardant l’adresse source des trames qui arrivent : c’est sa table SAT. Il envoie ensuite chaque trame seulement sur le bon port.',
      'Une trame dont il ne connaît pas encore la destination, ou une diffusion, part sur tous les ports.',
    ],
    retenir: ['Le switch travaille avec les adresses MAC, pas les adresses IP.', 'La table SAT se remplit toute seule, au fil des trames.'],
    observer: 'En simulation, cliquer sur un switch : sa table SAT, qui se remplit au premier ping.',
  },
  {
    id: 'arp',
    titre: 'ARP : de l’adresse IP à l’adresse MAC',
    niveau: 'Première',
    texte: [
      'Pour envoyer un paquet à une adresse IP de son réseau, une machine doit connaître l’adresse MAC de la carte qui la porte.',
      'Elle diffuse une requête ARP à tout le réseau (« qui a 192.168.1.2 ? ») ; la machine concernée répond avec son adresse MAC. La réponse est gardée dans la table ARP.',
      'Pour une machine d’un autre réseau, c’est l’adresse MAC de la passerelle qui est demandée : le paquet lui est confié.',
    ],
    retenir: ['Requête ARP : diffusée à tout le réseau ; réponse : envoyée au seul demandeur.', 'La commande « arp » affiche la table ARP.'],
    observer: 'Dans les échanges de données, avant le premier ping : une requête ARP, puis sa réponse.',
  },
  {
    id: 'routeur',
    titre: 'Le routeur et la passerelle',
    niveau: 'SNT',
    texte: [
      'Un routeur relie plusieurs réseaux : il a une carte réseau (une adresse IP) dans chacun d’eux.',
      'Une machine envoie à sa passerelle tout paquet destiné à un autre réseau. La passerelle est l’adresse de la carte du routeur dans le réseau de la machine.',
      'À chaque routeur traversé, la durée de vie (TTL) du paquet diminue de 1 : la commande « traceroute » s’en sert pour lister les routeurs du chemin.',
    ],
    retenir: ['La passerelle est toujours dans le réseau de la machine.', 'Sans passerelle, une machine ne joint que son propre réseau.'],
    observer: '« traceroute » depuis une machine : chaque ligne est un routeur traversé, la dernière est la destination.',
  },
  {
    id: 'paquet',
    titre: 'Le paquet, d’un réseau à l’autre',
    niveau: 'SNT',
    texte: [
      'Un paquet IP porte l’adresse IP de la machine qui l’envoie (source) et celle de la machine à atteindre (destination). Ces deux adresses restent les mêmes pendant tout le trajet.',
      'Sur chaque liaison, le paquet voyage dans une trame. Elle porte les adresses MAC des deux machines voisines : celle qui envoie, et la suivante sur le chemin. Le routeur retire la trame et en fabrique une nouvelle pour la liaison d’après.',
      'La durée de vie (TTL) évite qu’un paquet perdu tourne sans fin : elle diminue de 1 à chaque routeur, et le paquet est supprimé quand elle arrive à 0.',
    ],
    retenir: ['Les adresses IP disent d’où vient le paquet et où il va ; les adresses MAC, à quelle machine voisine le confier.', 'Dans Terrier, le TTL part de 64 : 62 à l’arrivée veut dire deux routeurs traversés.'],
    observer: 'Les échanges de données de la machine de départ et de la machine d’arrivée, pour le même ping : l’adresse MAC et le TTL ont changé, pas les adresses IP.',
  },
  {
    id: 'ping',
    titre: 'Le ping et ses messages',
    niveau: 'SNT',
    texte: [
      'La commande « ping » envoie quatre petits paquets (ICMP) à une machine, qui doit répondre à chacun. Elle affiche le temps d’aller et retour, ou un message d’erreur.',
      '« Destination inaccessible » s’affiche aussitôt : la machine ne sait pas à qui confier le paquet, il ne part pas. Le plus souvent, il manque la passerelle.',
      '« Timeout! » s’affiche après une attente : le paquet est parti, mais aucune réponse n’est revenue. L’adresse n’existe pas, un câble est coupé, ou la machine visée ne sait pas répondre.',
      '« Nom d’hôte non résolu » : le nom n’a pas pu être traduit en adresse IP. Il faut regarder le serveur DNS.',
    ],
    retenir: ['Faire le ping par adresse IP, puis par nom : si le premier marche seul, le problème vient du DNS.', 'Le retour compte autant que l’aller : la machine visée a besoin, elle aussi, d’une passerelle.'],
    observer: 'Ligne de commande : « ping » vers une adresse du réseau, vers un autre réseau sans passerelle, vers une adresse que personne ne porte.',
  },
  {
    id: 'table-routage',
    titre: 'La table de routage',
    niveau: 'Première',
    texte: [
      'Chaque routeur décide où envoyer un paquet d’après sa table de routage. Une ligne donne un réseau de destination (adresse et masque), la passerelle suivante (le routeur voisin à qui confier le paquet) et la carte par laquelle le faire sortir.',
      'Les réseaux des cartes du routeur y figurent d’office. Les autres s’ajoutent à la main (routage statique), ou sont appris des routeurs voisins (routage automatique : RIP, OSPF).',
      'Quand plusieurs lignes conviennent, la plus précise (masque le plus long) l’emporte. La route par défaut, 0.0.0.0/0, convient pour toute adresse.',
    ],
    retenir: [
      'Une communication fait l’aller et le retour : chaque routeur du chemin doit aussi connaître le réseau de départ.',
      'La passerelle d’une route est dans un réseau commun avec le routeur.',
    ],
    observer: 'Mode conception, routeur, onglet « Table de routage », « Afficher toutes les lignes ». En simulation, la commande « route ».',
  },
  {
    id: 'dhcp',
    titre: 'DHCP : des adresses automatiques',
    niveau: 'Première',
    texte: [
      'Plutôt que de régler chaque machine à la main, un serveur DHCP distribue les adresses IP, ainsi que le masque, la passerelle et le serveur DNS.',
      'Le client, encore sans adresse, diffuse une demande (DISCOVER) ; le serveur propose une adresse de sa plage (OFFER) ; le client la demande (REQUEST) et le serveur confirme (ACK).',
      'Sans réponse, le client prend une adresse de secours, en 169.254.x.y.',
    ],
    retenir: ['Le serveur DHCP a une adresse fixe.', 'Sa plage d’adresses est dans son réseau, sans recouvrir les adresses fixes.'],
    observer: 'Les échanges de données d’un client au lancement de la simulation : les quatre messages DHCP (UDP, ports 67 et 68).',
  },
  {
    id: 'web',
    titre: 'Le web : un client et un serveur',
    niveau: 'SNT',
    texte: [
      'Un serveur web est un logiciel qui attend des demandes sur le port 80. Le navigateur, le client, lui demande une page ; le serveur répond avec le contenu du fichier.',
      'La demande s’écrit GET suivi du chemin de la page, par exemple « GET /renard.html ». La réponse commence par un code : 200 quand la page est trouvée, 404 quand elle n’existe pas.',
      'Une page peut contenir des liens vers d’autres pages. Suivre un lien envoie une nouvelle demande au serveur.',
    ],
    retenir: ['Toute machine peut devenir un serveur : il suffit d’y faire tourner le logiciel.', 'Internet transporte les données ; le web est un des services qui l’utilisent.'],
    observer: 'Échanges de données du client pendant l’affichage d’une page, filtre « HTTP » : la ligne GET, puis la réponse « HTTP/1.1 200 OK ».',
  },
  {
    id: 'dns',
    titre: 'DNS : des noms aux adresses',
    niveau: 'SNT',
    texte: [
      'Les machines communiquent avec des adresses IP, les personnes retiennent des noms (www.terrier.fr). Un serveur DNS traduit un nom en adresse IP.',
      'Le navigateur demande d’abord l’adresse du nom au serveur DNS, puis se connecte au serveur web à cette adresse (HTTP, port 80).',
      'Un serveur DNS ne connaît pas tous les noms : il peut renvoyer vers le serveur du domaine concerné (enregistrement NS).',
    ],
    retenir: ['Chaque machine doit connaître l’adresse de son serveur DNS.', 'Enregistrement A : nom → adresse IP.'],
    observer: 'Commande « host www.terrier.fr » ; dans les échanges de données, la question DNS (UDP, port 53) avant la requête HTTP.',
  },
  {
    id: 'tcp',
    titre: 'TCP : des données qui arrivent toutes',
    niveau: 'SNT',
    texte: [
      'Les données sont découpées en paquets. TCP établit d’abord une connexion (poignée de main : SYN, SYN-ACK, ACK), puis numérote les segments envoyés.',
      'Le destinataire acquitte (ACK) ce qu’il reçoit. Un segment non acquitté à temps est renvoyé : rien ne se perd, même si le réseau perd des paquets.',
      'Chaque application est désignée par un numéro de port : 80 pour le web, 53 pour le DNS, 25 pour l’envoi de courriels.',
    ],
    retenir: ['IP achemine les paquets ; TCP vérifie qu’ils arrivent tous, dans l’ordre.', 'Un ping (ICMP) n’est pas renvoyé quand il se perd.'],
    observer: 'Régler « Trames perdues » sur un câble (mode conception) : le ping affiche des pertes, la page web arrive quand même, après des renvois visibles dans les échanges de données.',
  },
  {
    id: 'parefeu',
    titre: 'Le pare-feu et les ports',
    niveau: 'Première',
    texte: [
      'Une machine peut proposer plusieurs services à la fois. Chacun écoute sur son port : 80 pour le web, 25 pour l’envoi de courriels, 53 pour le DNS.',
      'Un pare-feu examine les paquets qui arrivent et n’en laisse passer qu’une partie, selon des règles : adresse source, adresse de destination, protocole, port.',
      'Les règles se lisent de haut en bas. La première qui correspond décide ; si aucune ne correspond, la règle par défaut s’applique.',
    ],
    retenir: ['Tout rejeter par défaut, puis ouvrir seulement les ports utiles, est le réglage le plus sûr.', 'Un pare-feu placé sur un routeur ne voit que ce qui passe d’un réseau à l’autre.'],
    observer: 'Routeur en simulation, onglet « Journal du pare-feu » : chaque connexion acceptée ou rejetée, et la règle appliquée.',
  },
  {
    id: 'rip',
    titre: 'RIP : le moins de routeurs',
    niveau: 'Terminale',
    texte: [
      'Avec RIP, chaque routeur annonce régulièrement (toutes les 10 s dans Terrier, 30 s en général) à ses voisins les réseaux qu’il sait joindre et leur distance en nombre de sauts.',
      'Un routeur garde, pour chaque réseau, la route annoncée avec la plus petite distance, augmentée de 1. La métrique est le nombre de routeurs à traverser ; 16 veut dire « inaccessible ».',
      'Quand une liaison tombe, le routeur l’annonce avec la métrique 16 et les autres cherchent un autre chemin.',
    ],
    retenir: ['RIP choisit le chemin qui traverse le moins de routeurs, quel que soit le débit des liaisons.', 'C’est un protocole à vecteur de distance : chaque routeur ne connaît que ce que lui disent ses voisins.'],
    observer: 'Table de routage d’un routeur en simulation : les routes « RIP » et leur métrique, qui apparaissent au fil des annonces.',
  },
  {
    id: 'ospf',
    titre: 'OSPF : le chemin le moins coûteux',
    niveau: 'Terminale',
    texte: [
      'Avec OSPF, chaque routeur découvre ses voisins (messages HELLO), puis décrit à tous les routeurs ses liaisons et leur coût. Chaque routeur connaît ainsi toute la carte du réseau.',
      'Le coût d’une liaison dépend de son débit : coût = 10⁸ / débit (en bit/s). 10 Mbit/s coûte 10, 100 Mbit/s coûte 1, 1 Gbit/s coûte 0,1.',
      'Chaque routeur calcule, avec l’algorithme de Dijkstra, le chemin de plus petit coût total vers chaque réseau.',
    ],
    retenir: ['OSPF peut préférer un chemin plus long mais plus rapide.', 'C’est un protocole à état de liens : chaque routeur a la carte complète.', 'Dans Terrier, le débit se règle sur chaque câble.'],
    observer: 'Routeur en simulation, onglet « OSPF » : voisins et annonces de chaque routeur. Le coût de chaque liaison s’affiche sur le plan.',
  },
  {
    id: 'pannes',
    titre: 'Pannes : le réseau se reconfigure',
    niveau: 'Terminale',
    texte: [
      'Une liaison peut être coupée, un routeur tomber en panne. Avec des routes ajoutées à la main, les paquets continuent d’aller vers la liaison coupée : ils sont perdus.',
      'Avec le routage automatique, un routeur voit aussitôt qu’une de ses liaisons est coupée : il retire les routes qui passaient par elle et prévient les autres, qui cherchent un autre chemin s’il en existe un.',
      'Un réseau sans chemin de secours (une seule liaison entre deux parties) ne résiste pas à une panne de cette liaison.',
    ],
    retenir: ['La redondance (plusieurs chemins) et le routage automatique rendent un réseau tolérant aux pannes.', 'Une route ajoutée à la main reste prioritaire sur une route apprise.'],
    observer: 'En simulation, clic droit sur un câble : « Couper le câble » ; sur une machine : « Éteindre ». Le traceroute change de chemin.',
  },
  {
    id: 'nat',
    titre: 'Le routeur domestique (box) et la NAT',
    niveau: 'SNT',
    texte: [
      'À la maison, une box relie le réseau local (adresses privées, comme 192.168.0.x) à Internet, où elle n’a qu’une seule adresse publique.',
      'Elle traduit les adresses (NAT) : un paquet qui sort prend l’adresse publique de la box, et la réponse est renvoyée à la bonne machine grâce à la table NAT.',
      'Depuis Internet, une machine du réseau local n’est joignable que si la box le prévoit (redirection de port).',
    ],
    retenir: ['Les adresses privées (192.168.x.y, 10.x.y.z…) ne circulent pas sur Internet.', 'La table NAT associe chaque connexion sortante à une machine locale.'],
    observer: 'Routeur domestique en simulation : sa table NAT se remplit quand une machine locale joint Internet.',
  },
];
