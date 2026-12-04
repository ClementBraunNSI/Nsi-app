// Ce qui circule sur les câbles : trames Ethernet, qui portent un paquet ARP ou un paquet IP, qui porte lui-même
// un message ICMP, un datagramme UDP ou un segment TCP, qui portent les données des applications (du texte).
// Et la façon de les présenter dans l'échange de données, couche par couche, comme Filius.

export type ARP = { op: 'requete' | 'reponse'; macSource: string; ipSource: string; macCible: string; ipCible: string };

export type ICMP = {
  /** 8 : demande d'écho (ping), 0 : réponse d'écho, 11 : durée de vie écoulée, 3 : destination inaccessible. */
  type: 0 | 3 | 8 | 11;
  code: number;
  id: number;
  seq: number;
  /** Erreur : adresse de destination du paquet qui l'a provoquée. */
  origine?: string;
};

export type UDP = { portSource: number; portDestination: number; donnees: string };

export type DrapeauxTCP = { syn?: boolean; ack?: boolean; fin?: boolean; rst?: boolean; psh?: boolean };
export type TCP = { portSource: number; portDestination: number; seq: number; ack: number; drapeaux: DrapeauxTCP; donnees: string };

export type IP =
  | { source: string; destination: string; ttl: number; id: number; protocole: 'ICMP'; contenu: ICMP }
  | { source: string; destination: string; ttl: number; id: number; protocole: 'UDP'; contenu: UDP }
  | { source: string; destination: string; ttl: number; id: number; protocole: 'TCP'; contenu: TCP };

export type Trame =
  | { macSource: string; macDestination: string; type: 'ARP'; contenu: ARP }
  | { macSource: string; macDestination: string; type: 'IP'; contenu: IP };

export type Couche = 'reseau' | 'internet' | 'transport' | 'application';

export const NOMS_COUCHES: Record<Couche, string> = {
  reseau: 'Accès réseau',
  internet: 'Internet',
  transport: 'Transport',
  application: 'Application',
};

/** Une ligne de l'échange de données : une couche d'une trame. */
export type Ligne = { couche: Couche; source: string; destination: string; protocole: string; commentaire: string };

/** Protocole d'application d'après le port (côté serveur), pour l'affichage. */
const PORTS_CONNUS: Record<number, string> = {
  25: 'SMTP',
  53: 'DNS',
  67: 'DHCP',
  68: 'DHCP',
  80: 'HTTP',
  110: 'POP3',
  520: 'RIP',
  6346: 'Gnutella',
};

export function protocoleApplication(portSource: number, portDestination: number): string {
  return PORTS_CONNUS[portDestination] ?? PORTS_CONNUS[portSource] ?? 'Données';
}

function drapeaux(d: DrapeauxTCP): string {
  return [d.syn && 'SYN', d.fin && 'FIN', d.rst && 'RST', d.psh && 'PSH', d.ack && 'ACK'].filter(Boolean).join(', ');
}

const premiereLigne = (texte: string) => {
  const ligne = texte.split(/\r?\n/).find((l) => l.trim() !== '') ?? '';
  return ligne.length > 90 ? `${ligne.slice(0, 88)}…` : ligne;
};

function texteIcmp(icmp: ICMP, ttl: number): string {
  switch (icmp.type) {
    case 8:
      return `ICMP Echo Request (ping), TTL : ${ttl}, n° : ${icmp.seq}`;
    case 0:
      return `ICMP Echo Reply (pong), TTL : ${ttl}, n° : ${icmp.seq}`;
    case 11:
      return `ICMP Time Exceeded : durée de vie (TTL) écoulée pour ${icmp.origine ?? '?'}`;
    default:
      return `ICMP Destination Unreachable : ${icmp.code === 3 ? 'port' : icmp.code === 1 ? 'hôte' : 'réseau'} inaccessible (${icmp.origine ?? '?'})`;
  }
}

/** Les lignes d'une trame dans l'échange de données, de la couche Internet à la couche Application. */
export function lignes(trame: Trame): Ligne[] {
  if (trame.type === 'ARP') {
    const arp = trame.contenu;
    const commentaire =
      arp.op === 'requete'
        ? `Recherche de l'adresse MAC de ${arp.ipCible}, ${arp.ipSource} : ${arp.macSource}`
        : `${arp.ipSource} : ${arp.macSource}`;
    return [{ couche: 'internet', source: arp.ipSource, destination: arp.ipCible, protocole: 'ARP', commentaire }];
  }
  const ip = trame.contenu;
  const resultat: Ligne[] = [];
  if (ip.protocole === 'ICMP') {
    resultat.push({ couche: 'internet', source: ip.source, destination: ip.destination, protocole: 'ICMP', commentaire: texteIcmp(ip.contenu, ip.ttl) });
    return resultat;
  }
  resultat.push({ couche: 'internet', source: ip.source, destination: ip.destination, protocole: 'IP', commentaire: `Protocole : ${ip.protocole}, TTL : ${ip.ttl}` });
  const t = ip.contenu;
  const source = `${ip.source}:${t.portSource}`;
  const destination = `${ip.destination}:${t.portDestination}`;
  if (ip.protocole === 'TCP') {
    const tcp = ip.contenu;
    const parties = [drapeaux(tcp.drapeaux), `SEQ : ${tcp.seq}`];
    if (tcp.drapeaux.ack) parties.push(`ACK : ${tcp.ack}`);
    if (tcp.donnees) parties.push(`${tcp.donnees.length} octets`);
    resultat.push({ couche: 'transport', source, destination, protocole: 'TCP', commentaire: parties.filter(Boolean).join(', ') });
  } else {
    resultat.push({ couche: 'transport', source, destination, protocole: 'UDP', commentaire: `Port source : ${t.portSource}, port destination : ${t.portDestination}` });
  }
  if (t.donnees) {
    resultat.push({
      couche: 'application',
      source,
      destination,
      protocole: protocoleApplication(t.portSource, t.portDestination),
      commentaire: premiereLigne(t.donnees),
    });
  }
  return resultat;
}

/** Détail complet d'une trame, couche par couche (volet du bas de l'échange de données). */
export function details(trame: Trame): Array<{ couche: Couche; titre: string; champs: Array<[string, string]> }> {
  const resultat: Array<{ couche: Couche; titre: string; champs: Array<[string, string]> }> = [
    {
      couche: 'reseau',
      titre: 'Ethernet',
      champs: [
        ['MAC source', trame.macSource],
        ['MAC destination', trame.macDestination],
        ['Type', trame.type === 'ARP' ? 'ARP (0x0806)' : 'IPv4 (0x0800)'],
      ],
    },
  ];
  if (trame.type === 'ARP') {
    const a = trame.contenu;
    resultat.push({
      couche: 'internet',
      titre: 'ARP',
      champs: [
        ['Opération', a.op === 'requete' ? 'Requête (1)' : 'Réponse (2)'],
        ['MAC source', a.macSource],
        ['IP source', a.ipSource],
        ['MAC cible', a.macCible],
        ['IP cible', a.ipCible],
      ],
    });
    return resultat;
  }
  const ip = trame.contenu;
  resultat.push({
    couche: 'internet',
    titre: 'IPv4',
    champs: [
      ['IP source', ip.source],
      ['IP destination', ip.destination],
      ['Durée de vie (TTL)', String(ip.ttl)],
      ['Protocole', ip.protocole],
      ['Identifiant', String(ip.id)],
    ],
  });
  if (ip.protocole === 'ICMP') {
    const c = ip.contenu;
    resultat.push({
      couche: 'internet',
      titre: 'ICMP',
      champs: [
        ['Type', `${c.type} (${({ 0: 'réponse d’écho', 3: 'destination inaccessible', 8: 'demande d’écho', 11: 'durée de vie écoulée' } as const)[c.type]})`],
        ['Code', String(c.code)],
        ['Numéro de séquence', String(c.seq)],
      ],
    });
    return resultat;
  }
  if (ip.protocole === 'TCP') {
    const t = ip.contenu;
    resultat.push({
      couche: 'transport',
      titre: 'TCP',
      champs: [
        ['Port source', String(t.portSource)],
        ['Port destination', String(t.portDestination)],
        ['Numéro de séquence', String(t.seq)],
        ['Numéro d’acquittement', t.drapeaux.ack ? String(t.ack) : '—'],
        ['Drapeaux', drapeaux(t.drapeaux) || '—'],
      ],
    });
  } else {
    const u = ip.contenu;
    resultat.push({
      couche: 'transport',
      titre: 'UDP',
      champs: [
        ['Port source', String(u.portSource)],
        ['Port destination', String(u.portDestination)],
      ],
    });
  }
  const donnees = ip.contenu.donnees;
  if (donnees) {
    const affiche = donnees.length > 4000 ? `${donnees.slice(0, 4000)}\n… (${donnees.length} octets en tout)` : donnees;
    resultat.push({
      couche: 'application',
      titre: protocoleApplication(ip.contenu.portSource, ip.contenu.portDestination),
      champs: [['Données', affiche]],
    });
  }
  return resultat;
}

/** Couleur de la pastille qui suit le câble pendant l'animation. */
export function familleTrame(trame: Trame): Couche {
  if (trame.type === 'ARP') return 'internet';
  const ip = trame.contenu;
  if (ip.protocole === 'ICMP') return 'internet';
  return ip.contenu.donnees ? 'application' : 'transport';
}
