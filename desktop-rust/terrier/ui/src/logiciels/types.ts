// Ce que reçoit chaque logiciel ouvert sur le bureau d'une machine, et la liste des logiciels installables.

import type { Hote } from '../sim/hote';
import type { IdLogiciel, Noeud } from '../sim/projet';
import type { Simulation } from '../sim/simulation';

export type PropsLogiciel = {
  noeud: Noeud;
  hote: Hote;
  sim: Simulation;
  /** Le projet a changé (réglages, fichiers, messages) : à enregistrer. */
  persister: () => void;
  notice: (texte: string, erreur?: boolean) => void;
  /** Ouvre un autre logiciel de la même machine (l'éditeur depuis l'explorateur, par exemple). */
  ouvrir: (id: IdLogiciel, parametre?: string) => void;
  fermer: () => void;
  parametre?: string;
};

/** Les logiciels de Filius, avec leur nom dans la version française. */
export const CATALOGUE: Array<{ id: IdLogiciel; nom: string; description: string; taille: [number, number] }> = [
  { id: 'terminal', nom: 'Ligne de commande', description: 'ipconfig, ping, traceroute, arp, route, netstat, host…', taille: [680, 430] },
  { id: 'navigateur', nom: 'Navigateur web', description: 'Afficher les pages d’un serveur web', taille: [760, 560] },
  { id: 'serveurWeb', nom: 'Serveur web', description: 'Servir les pages du dossier /webserver (HTTP, port 80)', taille: [560, 440] },
  { id: 'clientMail', nom: 'Client de messagerie', description: 'Écrire, envoyer (SMTP) et relever (POP3) des courriels', taille: [780, 520] },
  { id: 'serveurMail', nom: 'Serveur de messagerie', description: 'Comptes d’un domaine, SMTP (25) et POP3 (110)', taille: [600, 460] },
  { id: 'serveurDns', nom: 'Serveur DNS', description: 'Noms de domaine : enregistrements A, MX et NS', taille: [600, 460] },
  { id: 'serveurEcho', nom: 'Serveur générique', description: 'Serveur echo : renvoie ce qu’il reçoit (TCP)', taille: [520, 400] },
  { id: 'client', nom: 'Client générique', description: 'Se connecter à un serveur (TCP) et lui envoyer du texte', taille: [560, 420] },
  { id: 'parefeu', nom: 'Pare-feu', description: 'Filtrer les paquets qui arrivent', taille: [820, 520] },
  { id: 'explorateur', nom: 'Explorateur de fichiers', description: 'Dossiers et fichiers de la machine ; import depuis l’ordinateur', taille: [680, 440] },
  { id: 'editeur', nom: 'Éditeur de textes', description: 'Écrire et modifier des fichiers texte (pages HTML…)', taille: [640, 460] },
  { id: 'images', nom: 'Afficheur d’images', description: 'Voir les images de la machine', taille: [560, 460] },
  { id: 'pairAPair', nom: 'Gnutella (pair à pair)', description: 'Partager et rechercher des fichiers entre machines', taille: [620, 460] },
];

export const infos = (id: IdLogiciel) => CATALOGUE.find((l) => l.id === id)!;
