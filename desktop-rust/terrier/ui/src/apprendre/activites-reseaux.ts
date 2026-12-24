// Activités sur les adresses, les réseaux et le chemin des paquets (SNT et Première). Voir activites.ts pour la liste.

import { ipValide, masqueValide, memeReseau } from '../sim/adresses';
import { liaisonsSansFil, estPoste, type Noeud, type Projet } from '../sim/projet';
import type { Activite } from './activites';
import { diagnostiquer, segment } from './diagnostic';
import { essayer } from './essai';
import { Montage } from './montage';
import { ecart, estVerdict, ip, joint, lireReponse, machines, reponseManquante, reussi, type Question } from './outils';

const MASQUE = '255.255.255.0';
const noeud = (projet: Projet, id: string) => projet.noeuds.find((n) => n.id === id)!;
const enumerer = (noms: string[]) => (noms.length < 2 ? noms.join('') : `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}`);

/** Pourquoi `adresse` ne convient pas à une machine du réseau `reseau` (/24), ou null. */
function horsReseau(adresse: string, reseau: string): string | null {
  const prefixe = reseau.split('.').slice(0, 3).join('.');
  if (!ipValide(adresse)) return `« ${adresse} » n’est pas une adresse IP : quatre nombres de 0 à 255 séparés par des points.`;
  if (!memeReseau(adresse, reseau, MASQUE)) return `${adresse} n’est pas une adresse du réseau ${reseau}/24 : les trois premiers nombres doivent être ${prefixe}.`;
  const dernier = Number(adresse.split('.')[3]);
  if (dernier === 0) return `${adresse} désigne le réseau lui-même : choisir un dernier nombre entre 1 et 254.`;
  if (dernier === 255) return `${adresse} est l’adresse de diffusion (toutes les machines) : choisir un dernier nombre entre 1 et 254.`;
  return null;
}

// --- Construire un réseau -------------------------------------------------------------------------------------------

export const construireReseau: Activite = {
  id: 'construire-reseau',
  titre: 'Un réseau à partir de rien',
  niveau: 'SNT',
  theme: 'Le réseau local',
  notion: 'adresse-ip',
  objectif: 'Le plan est vide. Construire le réseau 192.168.5.0/24 avec trois machines : au moins une par câble et une en Wi-Fi.',
  etapes: [
    'Depuis la palette de gauche, glisser sur le plan un switch, deux ordinateurs et un portable.',
    'Avec l’outil « Câble », relier chaque ordinateur au switch.',
    'Cliquer sur le portable et choisir « Sans fil (Wi-Fi) » : une liaison en pointillés le relie au switch, sans câble.',
    'Cliquer sur chaque machine et changer son adresse IP : 192.168.5.10, 192.168.5.11 et 192.168.5.12. Le masque reste 255.255.255.0.',
    'En simulation, cliquer sur un ordinateur : « Installation de logiciels », double-clic sur « Ligne de commande », puis « Appliquer les modifications ». Ouvrir la ligne de commande et faire un « ping » vers les deux autres machines.',
  ],
  indice: 'Terrier donne à chaque nouvelle machine une adresse en 192.168.0.x : ce n’est pas le réseau demandé. Les trois premiers nombres doivent être 192.168.5, et le dernier différent d’une machine à l’autre.',
  depart: () => {
    const m = new Montage();
    m.zone(140, 90, 640, 420, 'Réseau 192.168.5.0/24');
    return m.projet;
  },
  async verifier(projet) {
    const postes = projet.noeuds.filter((n) => estPoste(n.type));
    if (!projet.noeuds.length) return ecart('Le plan est encore vide : glisser un switch et trois machines depuis la palette de gauche.');
    if (postes.length < 3) return ecart(`Il faut au moins trois machines (ordinateurs ou portables), et le plan en compte ${postes.length}.`);
    if (!projet.noeuds.some((n) => n.type === 'switch')) return ecart('Il manque un switch : un ordinateur n’a qu’une carte réseau, donc un seul câble. Le switch relie toutes les machines du réseau.');

    // Liaisons : chaque machine reliée, au moins une par câble et une sans fil.
    const cablees = new Set(projet.cables.flatMap((c) => [c.a.carte, c.b.carte]));
    const sansFil = new Set(liaisonsSansFil(projet).filter((l) => !cablees.has(l.carte)).map((l) => l.poste));
    for (const poste of postes) {
      if (cablees.has(poste.cartes[0].id) || sansFil.has(poste.id)) continue;
      return ecart(
        poste.sansFil
          ? `${poste.nom} est réglé sur « Sans fil », mais n’a pas trouvé son réseau : choisir le réseau sans fil (SSID) du switch.`
          : `${poste.nom} n’est relié à rien : ajouter un câble jusqu’au switch, ou choisir « Sans fil (Wi-Fi) » dans ses réglages.`,
      );
    }
    if (!sansFil.size) return ecart('Toutes les machines sont reliées par câble : pour l’une d’elles, supprimer le câble et choisir « Sans fil (Wi-Fi) » dans ses réglages.');
    if (sansFil.size === postes.length) return ecart('Toutes les machines sont en Wi-Fi : en relier au moins une au switch par un câble.');
    const premier = postes[0];
    const joints = segment(projet, premier.id, premier.cartes[0].id);
    const isole = postes.slice(1).find((p) => !joints.has(`${p.id}/${p.cartes[0].id}`));
    if (isole) return ecart(`${premier.nom} et ${isole.nom} ne sont pas reliés au même switch : aucun chemin de câbles ne mène de l’un à l’autre.`);

    // Adresses réglées à la main ; celles d’un serveur DHCP se lisent pendant la simulation.
    for (const poste of postes.filter((p) => !p.dhcp)) {
      const probleme = horsReseau(ip(poste), '192.168.5.0');
      if (probleme) return ecart(`${poste.nom} : ${probleme}`);
      if (poste.cartes[0].masque.trim() !== MASQUE) {
        return ecart(`Le masque de ${poste.nom} (« ${poste.cartes[0].masque} ») n’est pas celui du réseau 192.168.5.0/24 : « /24 » veut dire 255.255.255.0.`);
      }
      const double = postes.find((p) => p !== poste && !p.dhcp && ip(p) === ip(poste));
      if (double) return ecart(`${poste.nom} et ${double.nom} ont la même adresse, ${ip(poste)} : chaque machine doit avoir la sienne.`);
    }
    return essayer(projet, async (essai) => {
      if (postes.some((p) => p.dhcp)) await essai.attendre(20_000);
      const adresse = (p: Noeud) => essai.sim.hotes.get(p.id)!.interfaces[0].ip;
      for (const poste of postes.filter((p) => p.dhcp)) {
        const probleme = horsReseau(adresse(poste), '192.168.5.0');
        if (probleme) return ecart(`${poste.nom} (adressage automatique) : ${probleme}`);
      }
      for (const autre of postes.slice(1)) {
        if (!(await essai.ping(premier, adresse(autre)))) return ecart(`Le ping de ${premier.nom} vers ${autre.nom} (${adresse(autre)}) n’aboutit pas.`);
      }
      const radio = postes.filter((p) => sansFil.has(p.id)).map((p) => p.nom);
      return reussi(`Les ${postes.length} machines communiquent. ${enumerer(radio)} passe${radio.length > 1 ? 'nt' : ''} par le Wi-Fi, les autres par câble : les paquets IP sont les mêmes, quel que soit le support.`);
    });
  },
  corriger(projet) {
    const m = Object.assign(new Montage(), { projet });
    const s = m.switch('s', 'Switch 1', 460, 190);
    m.relier(m.poste('o1', 'Ordinateur 1', 260, 390, '192.168.5.10'), s);
    m.relier(m.poste('o2', 'Ordinateur 2', 460, 420, '192.168.5.11'), s);
    Object.assign(m.poste('p1', 'Portable 1', 660, 390, '192.168.5.12', { type: 'portable' }), { sansFil: true, ssid: s.ssid });
  },
};

// --- Relier deux réseaux --------------------------------------------------------------------------------------------

const COTES = [
  { reseau: '192.168.10.0', switch: 's1', postes: ['a', 'b'] },
  { reseau: '192.168.20.0', switch: 's2', postes: ['c', 'd'] },
];

export const relierReseaux: Activite = {
  id: 'relier-reseaux',
  titre: 'Relier deux réseaux',
  niveau: 'SNT',
  theme: 'D’un réseau à l’autre',
  notion: 'routeur',
  objectif: 'La salle A et la salle B ont chacune leur réseau, sans lien entre elles. Ajouter ce qui manque pour qu’elles communiquent.',
  etapes: [
    'Glisser un routeur entre les deux switchs, avec 2 interfaces : une carte réseau par réseau à relier.',
    'Avec l’outil « Câble », relier le routeur au switch de la salle A, puis à celui de la salle B.',
    'Cliquer sur le routeur : la liste des cartes réseau indique à quel switch chacune est connectée. Dans les onglets « Carte réseau 1 » et « Carte réseau 2 », donner à chaque carte une adresse du réseau qu’elle touche : 192.168.10.1 d’un côté, 192.168.20.1 de l’autre.',
    'Régler la passerelle des quatre ordinateurs : l’adresse du routeur dans leur réseau.',
    'En simulation, depuis A1 : « ping 192.168.20.10 ».',
  ],
  indice: 'Un switch ne relie que les machines d’un même réseau. Le routeur, lui, a une adresse dans chaque réseau ; ces deux adresses sont les passerelles des ordinateurs. Un câble direct entre les deux switchs ne suffit pas.',
  depart: () => {
    const m = new Montage();
    m.zone(50, 90, 370, 420, 'Salle A : réseau 192.168.10.0/24', '#dbeafe');
    m.zone(620, 90, 370, 420, 'Salle B : réseau 192.168.20.0/24', '#dcfce7');
    const s1 = m.switch('s1', 'Switch A', 300, 210);
    const s2 = m.switch('s2', 'Switch B', 740, 210);
    m.relier(m.poste('a', 'A1', 140, 390, '192.168.10.10'), s1);
    m.relier(m.poste('b', 'A2', 320, 420, '192.168.10.11'), s1);
    m.relier(m.poste('c', 'B1', 720, 420, '192.168.20.10'), s2);
    m.relier(m.poste('d', 'B2', 900, 390, '192.168.20.11'), s2);
    return m.projet;
  },
  async verifier(projet) {
    const n = machines(projet, { a: 'a', b: 'b', c: 'c', d: 'd', s1: 's1', s2: 's2' });
    if (estVerdict(n)) return n;
    for (const cote of COTES) {
      for (const poste of cote.postes.map((id) => noeud(projet, id))) {
        const probleme = poste.dhcp ? null : horsReseau(ip(poste), cote.reseau);
        if (probleme) return ecart(`${poste.nom} doit rester dans le réseau de sa salle. ${probleme}`);
      }
    }
    const routeurs = projet.noeuds.filter((x) => x.type === 'routeur' || (estPoste(x.type) && x.routageActif && x.cartes.length > 1));
    if (!routeurs.length) {
      if (projet.noeuds.some((x) => x.type === 'domestique')) {
        return ecart('Le routeur domestique cache le réseau local derrière son adresse (NAT) : l’autre salle ne pourrait pas joindre ces machines. Utiliser le composant « Routeur ».');
      }
      return ecart(
        segment(projet, 'a', n.a.cartes[0].id).has(`c/${n.c.cartes[0].id}`)
          ? 'Les deux switchs sont reliés, mais A1 (192.168.10.10) et B1 (192.168.20.10) sont dans deux réseaux différents : il faut un routeur entre les deux.'
          : 'Rien ne relie les deux salles : ajouter un routeur, l’appareil qui fait passer les paquets d’un réseau à l’autre.',
      );
    }
    for (const cote of COTES) {
      const depart = noeud(projet, cote.postes[0]);
      const joints = segment(projet, depart.id, depart.cartes[0].id);
      const branchees = routeurs.flatMap((r) => r.cartes.map((carte, i) => ({ r, carte, i }))).filter(({ r, carte }) => joints.has(`${r.id}/${carte.id}`));
      if (!branchees.length) return ecart(`${enumerer(routeurs.map((r) => r.nom))} n’est pas relié à ${noeud(projet, cote.switch).nom} : ajouter un câble.`);
      if (branchees.some(({ carte }) => !horsReseau(carte.ip.trim(), cote.reseau) && !projet.noeuds.some((x) => x.cartes.some((c) => c !== carte && c.ip.trim() === carte.ip.trim())))) continue;
      const { r, carte, i } = branchees[0];
      const probleme = horsReseau(carte.ip.trim(), cote.reseau);
      if (probleme) return ecart(`La carte réseau ${i + 1} de ${r.nom} est branchée sur ${noeud(projet, cote.switch).nom}. ${probleme}`);
      return ecart(`L’adresse de la carte réseau ${i + 1} de ${r.nom} (${carte.ip}) est déjà celle d’une autre machine : en choisir une libre.`);
    }
    for (const [x, y] of [[n.a, n.c], [n.b, n.d], [n.c, n.b], [n.d, n.a]]) {
      const probleme = await joint(projet, x, ip(y));
      if (probleme) return ecart(probleme);
    }
    return reussi('Les deux salles communiquent. Le routeur a une adresse dans chaque réseau et fait passer les paquets de l’un à l’autre : Internet est fait ainsi, de réseaux reliés par des routeurs.');
  },
  corriger(projet) {
    const m = Object.assign(new Montage(), { projet });
    const r = m.routeur('r', 'Routeur 1', 520, 210, ['192.168.10.1', '192.168.20.1']);
    m.relier(r, noeud(projet, 's1'), { carteA: 0 });
    m.relier(r, noeud(projet, 's2'), { carteA: 1 });
    for (const id of ['a', 'b']) noeud(projet, id).passerelle = '192.168.10.1';
    for (const id of ['c', 'd']) noeud(projet, id).passerelle = '192.168.20.1';
  },
};

// --- Suivre un paquet -----------------------------------------------------------------------------------------------

const QUESTIONS_PAQUET: Question[] = [
  { id: 'mac', texte: 'Départ de A : à quelle machine appartient l’adresse MAC de destination ?', type: 'choix', choix: ['A', 'Switch', 'R1', 'R2', 'B'] },
  { id: 'source', texte: 'Arrivée sur B : quelle est l’adresse IP source du paquet ?', type: 'ip' },
  { id: 'ttl', texte: 'Arrivée sur B : quelle est la durée de vie (TTL) du paquet ?', type: 'nombre' },
];

/** Ce que l'élève doit relever : le premier ping de A vers B, à son départ et à son arrivée. */
async function releverPaquet(projet: Projet, a: Noeud, b: Noeud) {
  return essayer(projet, async (essai) => {
    if (!(await essai.ping(a, ip(b)))) return null;
    const demande = (id: string, sens: 'emis' | 'recu') => {
      const entree = (essai.sim.journaux.get(id) ?? []).find((e) => e.sens === sens && e.trame.type === 'IP' && e.trame.contenu.protocole === 'ICMP' && e.trame.contenu.contenu.type === 8);
      return entree?.trame.type === 'IP' ? entree.trame : null;
    };
    const depart = demande(a.id, 'emis');
    const arrivee = demande(b.id, 'recu');
    const proprietaire = projet.noeuds.find((n) => n.cartes.some((c) => c.mac === depart?.macDestination));
    if (!depart || !arrivee || !proprietaire) return null;
    return { mac: proprietaire, source: arrivee.contenu.source, ttl: arrivee.contenu.ttl, ttlDepart: depart.contenu.ttl };
  });
}

export const suivrePaquet: Activite = {
  id: 'suivre-paquet',
  titre: 'Suivre un paquet',
  niveau: 'SNT',
  theme: 'D’un réseau à l’autre',
  notion: 'paquet',
  objectif: 'Un ping va de A à B en traversant deux routeurs. Relever ses adresses au départ et à l’arrivée : qu’est-ce qui change en route ?',
  etapes: [
    'En simulation, clic droit sur A : « Afficher les échanges de données ». Faire de même sur B : la fenêtre a maintenant un onglet par machine.',
    'Ouvrir la ligne de commande de A et taper « ping 192.168.3.10 ». Sur le plan, chaque pastille est une trame.',
    'Onglet A : cliquer sur la première ligne « ICMP Echo Request ». En bas, la partie Ethernet donne l’adresse MAC de destination. Cliquer ensuite sur le switch : sa table SAT donne le nom de la machine de chaque adresse MAC.',
    'Onglet B : cliquer sur la première ligne « ICMP Echo Request » et lire, dans la partie IPv4, l’adresse IP source et la durée de vie (TTL).',
  ],
  indice: 'A et B ne sont pas dans le même réseau : A confie sa trame à sa passerelle. L’adresse MAC change à chaque routeur, les adresses IP restent les mêmes du départ à l’arrivée. Le TTL part de 64 et perd 1 à chaque routeur traversé.',
  questions: QUESTIONS_PAQUET,
  depart: () => {
    const m = new Montage();
    m.zone(40, 110, 350, 330, 'Réseau 192.168.1.0/24', '#dbeafe');
    m.zone(790, 110, 220, 330, 'Réseau 192.168.3.0/24', '#dcfce7');
    const s = m.switch('s', 'Switch', 290, 230);
    const a = m.poste('a', 'A', 120, 340, '192.168.1.10', { passerelle: '192.168.1.1' });
    const r1 = m.routeur('r1', 'R1', 470, 230, ['192.168.1.1', '10.0.12.1']);
    const r2 = m.routeur('r2', 'R2', 700, 230, ['10.0.12.2', '192.168.3.1']);
    const b = m.poste('b', 'B', 900, 340, '192.168.3.10', { passerelle: '192.168.3.1' });
    m.relier(a, s);
    m.relier(r1, s, { carteA: 0 });
    m.relier(r1, r2, { carteA: 1, carteB: 0 });
    m.relier(r2, b, { carteA: 1 });
    r1.routage.routes.push({ destination: '192.168.3.0', masque: MASQUE, passerelle: '10.0.12.2', interface: '10.0.12.1' });
    r2.routage.routes.push({ destination: '192.168.1.0', masque: MASQUE, passerelle: '10.0.12.1', interface: '10.0.12.2' });
    return m.projet;
  },
  async verifier(projet, reponses = {}) {
    const n = machines(projet, { a: 'a', b: 'b', s: 's', r1: 'r1', r2: 'r2' });
    if (estVerdict(n)) return n;
    const probleme = await joint(projet, n.a, ip(n.b));
    if (probleme) return ecart(`${probleme} « Recommencer » remet le réseau de départ, qui fonctionne.`);
    const vide = reponseManquante(QUESTIONS_PAQUET, reponses);
    if (vide) return vide;
    const releve = await releverPaquet(projet, n.a, n.b);
    if (!releve) return ecart('Le ping de A vers B n’a pas pu être suivi : « Recommencer » remet le réseau de départ.');
    const [mac, source, ttl] = QUESTIONS_PAQUET.map((q) => lireReponse(q, reponses));
    const attendue = { a: 'A', s: 'Switch', r1: 'R1', r2: 'R2', b: 'B' }[releve.mac.id];
    if (mac !== attendue) {
      if (mac === 'B') return ecart('Question 1 : B est dans un autre réseau, A ne peut pas lui envoyer de trame directement. Comparer l’adresse MAC de destination avec la table SAT du switch.');
      if (mac === 'Switch') return ecart('Question 1 : le switch fait passer la trame sans la modifier, son nom n’y apparaît pas. L’adresse MAC est celle de la machine à qui A confie le paquet.');
      if (mac === 'A') return ecart('Question 1 : c’est l’adresse MAC source, celle de la machine qui envoie. Lire la ligne « MAC destination ».');
      return ecart('Question 1 : R2 n’est pas dans le réseau de A. Comparer l’adresse MAC de destination avec la table SAT du switch.');
    }
    if (source !== releve.source) {
      const autre = projet.noeuds.find((x) => x.cartes.some((c) => c.ip.trim() === source));
      if (autre?.type === 'routeur') return ecart(`Question 2 : ${source} est une adresse de ${autre.nom}. Un routeur transmet le paquet sans changer ses adresses IP : lire « IP source » dans la partie IPv4, sur B.`);
      if (source === ip(n.b)) return ecart(`Question 2 : ${source} est l’adresse de B, donc la destination. La question porte sur l’adresse source d’une ligne « Echo Request » (demande), pas « Echo Reply » (réponse).`);
      return ecart(`Question 2 : aucune machine n’a envoyé ce ping avec l’adresse ${source}. Dans l’onglet B, cliquer sur une ligne « ICMP Echo Request » et lire « IP source ».`);
    }
    if (Number(ttl) !== releve.ttl) {
      if (Number(ttl) === releve.ttlDepart) return ecart(`Question 3 : ${ttl} est la durée de vie au départ de A. La lire à l’arrivée, dans l’onglet B.`);
      return ecart('Question 3 : lire la valeur « Durée de vie (TTL) » de la partie IPv4, dans l’onglet B, sur une ligne « ICMP Echo Request ».');
    }
    return reussi(`L’adresse MAC de destination est celle de R1, la passerelle : elle change à chaque réseau traversé. L’adresse IP source reste ${releve.source} jusqu’au bout, et le TTL passe de ${releve.ttlDepart} à ${releve.ttl}, un de moins par routeur.`);
  },
  corriger: (projet) => ({ mac: 'R1', source: ip(noeud(projet, 'a')), ttl: '62' }),
};

// --- Compter les routeurs -------------------------------------------------------------------------------------------

const QUESTIONS_ROUTEURS: Question[] = [
  { id: 'nombre', texte: 'De A à la médiathèque : combien de routeurs sont traversés ?', type: 'nombre' },
  { id: 'dernier', texte: 'De A à l’observatoire : quelle est l’adresse du dernier routeur traversé ?', type: 'ip' },
  { id: 'inutile', texte: 'Quel routeur ne sert à aucun de ces deux trajets ?', type: 'choix', choix: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'] },
];

export const compterRouteurs: Activite = {
  id: 'compter-routeurs',
  titre: 'Compter les routeurs',
  niveau: 'SNT',
  theme: 'D’un réseau à l’autre',
  notion: 'routeur',
  objectif: 'Six routeurs relient A à une médiathèque et à un observatoire. Trouver le chemin que prennent vraiment les paquets, avec la commande « traceroute ».',
  etapes: [
    'Sur le plan, imaginer un chemin de A à la médiathèque : plusieurs sont possibles.',
    'En simulation, ouvrir la ligne de commande de A et taper « traceroute 192.168.5.10 » (la médiathèque). Chaque ligne est une étape ; la dernière est la destination.',
    'Taper « traceroute 192.168.6.10 » (l’observatoire) et noter les adresses des routeurs.',
    'Pour savoir quel routeur porte une adresse, cliquer dessus : sa table de routage montre ses adresses. Les adresses 10.0.x.y aident aussi : le dernier nombre est le numéro du routeur.',
  ],
  indice: 'La dernière ligne de « traceroute » est la machine de destination : elle n’est pas à compter parmi les routeurs. L’adresse 10.0.13.3 est celle de R3 sur la liaison entre R1 et R3.',
  questions: QUESTIONS_ROUTEURS,
  depart: () => {
    const m = new Montage();
    const a = m.poste('a', 'A', 80, 330, '192.168.1.10', { passerelle: '192.168.1.1' });
    const r1 = m.routeur('r1', 'R1', 230, 330, ['192.168.1.1', '10.0.12.1', '10.0.13.1']);
    const r2 = m.routeur('r2', 'R2', 420, 170, ['10.0.12.2', '10.0.25.2', '10.0.24.2']);
    const r3 = m.routeur('r3', 'R3', 420, 480, ['10.0.13.3', '10.0.34.3']);
    const r4 = m.routeur('r4', 'R4', 600, 330, ['10.0.34.4', '10.0.24.4', '10.0.45.4', '10.0.46.4']);
    const r5 = m.routeur('r5', 'R5', 780, 170, ['10.0.45.5', '10.0.25.5', '192.168.5.1']);
    const r6 = m.routeur('r6', 'R6', 780, 480, ['10.0.46.6', '192.168.6.1']);
    const media = m.poste('m', 'Médiathèque', 960, 170, '192.168.5.10', { passerelle: '192.168.5.1' });
    const obs = m.poste('o', 'Observatoire', 960, 480, '192.168.6.10', { passerelle: '192.168.6.1' });
    m.relier(a, r1, { carteB: 0 });
    m.relier(r1, r2, { carteA: 1, carteB: 0 });
    m.relier(r1, r3, { carteA: 2, carteB: 0 });
    m.relier(r2, r5, { carteA: 1, carteB: 1 });
    m.relier(r2, r4, { carteA: 2, carteB: 1 });
    m.relier(r3, r4, { carteA: 1, carteB: 0 });
    m.relier(r4, r5, { carteA: 2, carteB: 0 });
    m.relier(r4, r6, { carteA: 3, carteB: 0 });
    m.relier(r5, media, { carteA: 2 });
    m.relier(r6, obs, { carteA: 1 });
    // Routes vers 192.168.1.0 (A), 192.168.5.0 (médiathèque) et 192.168.6.0 (observatoire) : tout passe par R3 et R4.
    const vers: Record<string, Array<[string, string, string]>> = {
      r1: [['5', '10.0.13.3', '10.0.13.1'], ['6', '10.0.13.3', '10.0.13.1']],
      r2: [['1', '10.0.12.1', '10.0.12.2'], ['5', '10.0.24.4', '10.0.24.2'], ['6', '10.0.24.4', '10.0.24.2']],
      r3: [['1', '10.0.13.1', '10.0.13.3'], ['5', '10.0.34.4', '10.0.34.3'], ['6', '10.0.34.4', '10.0.34.3']],
      r4: [['1', '10.0.34.3', '10.0.34.4'], ['5', '10.0.45.5', '10.0.45.4'], ['6', '10.0.46.6', '10.0.46.4']],
      r5: [['1', '10.0.45.4', '10.0.45.5'], ['6', '10.0.45.4', '10.0.45.5']],
      r6: [['1', '10.0.46.4', '10.0.46.6'], ['5', '10.0.46.4', '10.0.46.6']],
    };
    for (const [id, routes] of Object.entries(vers)) {
      for (const [reseau, passerelle, carte] of routes) noeud(m.projet, id).routage.routes.push({ destination: `192.168.${reseau}.0`, masque: MASQUE, passerelle, interface: carte });
    }
    return m.projet;
  },
  async verifier(projet, reponses = {}) {
    const n = machines(projet, { a: 'a', m: 'm', o: 'o' });
    if (estVerdict(n)) return n;
    for (const cible of [n.m, n.o]) {
      const probleme = await joint(projet, n.a, ip(cible));
      if (probleme) return ecart(`${probleme} « Recommencer » remet le réseau de départ, qui fonctionne.`);
    }
    const vide = reponseManquante(QUESTIONS_ROUTEURS, reponses);
    if (vide) return vide;
    const [versM, versO] = await essayer(projet, async (essai) => [await essai.traceroute(n.a, ip(n.m)), await essai.traceroute(n.a, ip(n.o))]);
    const nomDe = (adresse: string) => projet.noeuds.find((x) => x.cartes.some((c) => c.ip.trim() === adresse))?.nom ?? adresse;
    const routeursM = versM.slice(0, -1);
    const routeursO = versO.slice(0, -1);
    const [nombre, dernier, inutile] = QUESTIONS_ROUTEURS.map((q) => lireReponse(q, reponses));
    if (Number(nombre) !== routeursM.length) {
      if (Number(nombre) === versM.length) return ecart(`Question 1 : « traceroute » affiche bien ${versM.length} lignes, mais la dernière (${versM.at(-1)}) est la médiathèque elle-même, pas un routeur.`);
      if (Number(nombre) < routeursM.length) return ecart('Question 1 : le plan montre un chemin plus court, mais les paquets ne le prennent pas. Compter les routeurs affichés par « traceroute 192.168.5.10 ».');
      return ecart('Question 1 : compter les lignes affichées par « traceroute 192.168.5.10 », sauf la dernière, qui est la destination.');
    }
    const attendu = routeursO.at(-1)!;
    if (dernier !== attendu) {
      if (dernier === versO.at(-1)) return ecart(`Question 2 : ${dernier} est l’observatoire lui-même. Le dernier routeur est sur la ligne juste au-dessus.`);
      const rang = routeursO.indexOf(dernier);
      if (rang >= 0) return ecart(`Question 2 : ${dernier} est l’étape n° ${rang + 1} du trajet (${nomDe(dernier)}), et d’autres routeurs suivent. Lire l’avant-dernière ligne.`);
      if (dernier === routeursM.at(-1)) return ecart(`Question 2 : ${dernier} est le dernier routeur vers la médiathèque. Taper « traceroute 192.168.6.10 » pour l’observatoire.`);
      if (nomDe(dernier) === nomDe(attendu)) return ecart(`Question 2 : c’est bien ${nomDe(dernier)}, mais l’adresse d’une autre de ses cartes. « traceroute » affiche celle de la carte par où le paquet arrive.`);
      return ecart(`Question 2 : ${dernier} n’apparaît pas dans « traceroute 192.168.6.10 ». Lire l’avant-dernière ligne.`);
    }
    const servent = new Set([...routeursM, ...routeursO].map(nomDe));
    if (servent.has(inutile)) return ecart(`Question 3 : les paquets passent par ${inutile} (${[...routeursM, ...routeursO].find((x) => nomDe(x) === inutile)}). Chercher le routeur qui n’apparaît dans aucun des deux « traceroute ».`);
    return reussi(`Vers la médiathèque : ${routeursM.map(nomDe).join(', ')}. Vers l’observatoire : ${routeursO.map(nomDe).join(', ')}. ${inutile} n’est pas utilisé : chaque routeur suit sa table de routage, pas le chemin qui paraît le plus court sur le plan.`);
  },
  corriger: () => ({ nombre: '4', dernier: '10.0.46.6', inutile: 'R2' }),
};

// --- Un autre chemin (Première) -------------------------------------------------------------------------------------

/** Le réseau tel que les autres machines le voient quand `id` est éteint : sans lui, ni les routes par ses liaisons. */
function sansMachine(projet: Projet, id: string): Projet {
  const reste = JSON.parse(JSON.stringify(projet)) as Projet;
  const perdues = new Set(reste.cables.filter((c) => c.a.noeud === id || c.b.noeud === id).flatMap((c) => [c.a.carte, c.b.carte]));
  reste.cables = reste.cables.filter((c) => c.a.noeud !== id && c.b.noeud !== id);
  reste.noeuds = reste.noeuds.filter((n) => n.id !== id);
  for (const n of reste.noeuds) {
    const coupees = new Set(n.cartes.filter((c) => perdues.has(c.id)).map((c) => c.ip.trim()));
    n.routage.routes = n.routage.routes.filter((r) => !coupees.has(r.interface));
  }
  return reste;
}

export const autreChemin: Activite = {
  id: 'autre-chemin',
  titre: 'Un autre chemin',
  niveau: 'Première',
  theme: 'Le routage à la main',
  notion: 'table-routage',
  objectif: 'R2 va être éteint pour une réparation. Modifier les tables de routage, à la main, pour que A et B continuent de communiquer par R4.',
  etapes: [
    'En simulation, depuis A : « traceroute 192.168.3.10 » montre le chemin actuel, par R2. Clic droit sur R2, « Éteindre (panne) », puis « ping 192.168.3.10 » : plus de réponse.',
    'En mode conception, table de routage de R1 : la route vers 192.168.3.0 doit passer par R4 (10.0.14.4), donc sortir par la carte 10.0.14.1.',
    'R4 ne connaît que ses voisins : lui ajouter une route vers 192.168.3.0 par R3 (10.0.34.3) et une route vers 192.168.1.0 par R1 (10.0.14.1).',
    'Penser au retour : corriger aussi la route de R3 vers 192.168.1.0.',
    'En simulation, éteindre de nouveau R2 : le ping et le traceroute depuis A passent par R4.',
  ],
  indice: 'Pour chaque routeur du nouveau chemin (R1, R4, R3), se poser deux questions : à qui confier un paquet pour 192.168.3.0 ? et pour 192.168.1.0 ? La passerelle est l’adresse du routeur suivant, « Via l’interface » est sa propre carte sur la même liaison.',
  depart: () => {
    const m = new Montage();
    m.zone(30, 90, 200, 210, '192.168.1.0/24', '#dbeafe');
    m.zone(770, 330, 200, 210, '192.168.3.0/24', '#dcfce7');
    const r1 = m.routeur('r1', 'R1', 320, 200, ['192.168.1.1', '10.0.12.1', '10.0.14.1']);
    const r2 = m.routeur('r2', 'R2', 660, 200, ['10.0.12.2', '10.0.23.2']);
    const r3 = m.routeur('r3', 'R3', 660, 440, ['192.168.3.1', '10.0.23.3', '10.0.34.3']);
    const r4 = m.routeur('r4', 'R4', 320, 440, ['10.0.34.4', '10.0.14.4']);
    const a = m.poste('a', 'A', 130, 200, '192.168.1.10', { passerelle: '192.168.1.1' });
    const b = m.poste('b', 'B', 870, 440, '192.168.3.10', { passerelle: '192.168.3.1' });
    m.relier(a, r1, { carteB: 0 });
    m.relier(r1, r2, { carteA: 1, carteB: 0 });
    m.relier(r2, r3, { carteA: 1, carteB: 1 });
    m.relier(r3, r4, { carteA: 2, carteB: 0 });
    m.relier(r4, r1, { carteA: 1, carteB: 2 });
    m.relier(r3, b, { carteA: 0 });
    const route = (r: Noeud, destination: string, passerelle: string, carte: string) => r.routage.routes.push({ destination, masque: MASQUE, passerelle, interface: carte });
    route(r1, '192.168.3.0', '10.0.12.2', '10.0.12.1');
    route(r2, '192.168.3.0', '10.0.23.3', '10.0.23.2');
    route(r2, '192.168.1.0', '10.0.12.1', '10.0.12.2');
    route(r3, '192.168.1.0', '10.0.23.2', '10.0.23.3');
    return m.projet;
  },
  async verifier(projet) {
    const n = machines(projet, { a: 'a', b: 'b', r1: 'r1', r2: 'r2', r3: 'r3', r4: 'r4' });
    if (estVerdict(n)) return n;
    const auto = projet.noeuds.find((x) => x.type === 'routeur' && x.routage.auto);
    if (auto) return ecart(`${auto.nom} a le routage automatique : cette activité se fait avec des routes ajoutées à la main (« Routage automatique : aucun »).`);
    for (const r of [n.r1, n.r3, n.r4]) {
      for (const route of r.routage.routes) {
        if (!ipValide(route.destination) || !masqueValide(route.masque) || !ipValide(route.passerelle)) {
          return ecart(`Une ligne de la table de routage de ${r.nom} est incomplète ou contient une adresse incorrecte, affichée en rouge.`);
        }
        // Passerelle changée, mais pas la carte de sortie : le paquet partirait par la mauvaise liaison.
        const carte = r.cartes.find((c) => c.ip.trim() === route.interface);
        if (carte && !memeReseau(carte.ip.trim(), route.passerelle, carte.masque)) {
          return ecart(`${r.nom} : la route vers ${route.destination} passe par ${route.passerelle}, mais sort par la carte ${route.interface}, qui n’est pas sur cette liaison. Choisir la bonne carte dans « Via l’interface ».`);
        }
      }
    }
    const reste = sansMachine(projet, 'r2');
    const probleme = diagnostiquer(reste, noeud(reste, 'a'), ip(n.b));
    if (probleme) return ecart(`Avec R2 éteint : ${probleme}`);
    return essayer(projet, async (essai) => {
      essai.sim.eteindre('r2', true);
      if (!(await essai.ping(n.a, ip(n.b)))) return ecart('Avec R2 éteint, le ping de A vers B n’aboutit pas.');
      const sauts = await essai.traceroute(n.a, ip(n.b));
      return reussi(`R2 peut être éteint : les paquets passent par ${sauts.slice(0, -1).join(', ')}. Il a fallu modifier trois routeurs à la main ; avec le routage automatique, ils trouveraient seuls ce chemin.`);
    });
  },
  corriger(projet) {
    const mettre = (id: string, routes: Array<[string, string, string]>) => {
      noeud(projet, id).routage.routes = routes.map(([destination, passerelle, carte]) => ({ destination, masque: MASQUE, passerelle, interface: carte }));
    };
    mettre('r1', [['192.168.3.0', '10.0.14.4', '10.0.14.1']]);
    mettre('r4', [['192.168.3.0', '10.0.34.3', '10.0.34.4'], ['192.168.1.0', '10.0.14.1', '10.0.14.4']]);
    mettre('r3', [['192.168.1.0', '10.0.34.4', '10.0.34.3']]);
  },
};
