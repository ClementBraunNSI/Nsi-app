// Scénarios de bout en bout : de vrais petits réseaux, simulés sans attendre (horloge avancée par les tests).

import { describe, expect, it } from 'vitest';
import { lireUrl, releverCourriels, envoyerCourriel, requeteHttp, analyser } from './applis/clients';
import { PairAPair, ServeurDns, ServeurEcho, ServeurMail, ServeurWeb, installerServeurWeb, service } from './applis/serveurs';
import { Terminal } from './applis/terminal';
import * as fs from './fichiers';
import { lignes } from './paquets';
import { carteLibre, nouveauNoeud, projetVide, type Noeud, type Projet, type TypeNoeud } from './projet';
import { Simulation } from './simulation';

type Options = { ip?: string; masque?: string; passerelle?: string; dns?: string; interfaces?: number };

function machine(projet: Projet, type: TypeNoeud, nom: string, options: Options = {}): Noeud {
  const noeud = nouveauNoeud(projet, type, 0, 0, options.interfaces);
  noeud.nom = nom;
  if (options.ip) noeud.cartes[0].ip = options.ip;
  if (options.masque) noeud.cartes[0].masque = options.masque;
  noeud.passerelle = options.passerelle ?? '';
  noeud.dns = options.dns ?? '';
  projet.noeuds.push(noeud);
  return noeud;
}

function relier(projet: Projet, a: Noeud, b: Noeud, carteA?: number, carteB?: number) {
  const ca = carteA === undefined ? carteLibre(projet, a)! : a.cartes[carteA];
  const cb = carteB === undefined ? carteLibre(projet, b)! : b.cartes[carteB];
  projet.cables.push({ id: `k${projet.cables.length}`, a: { noeud: a.id, carte: ca.id }, b: { noeud: b.id, carte: cb.id } });
}

function demarrer(projet: Projet) {
  const sim = new Simulation(projet);
  sim.demarrer(false);
  return sim;
}

async function commande(sim: Simulation, noeud: Noeud, ligne: string): Promise<string> {
  const terminal = new Terminal(sim.hotes.get(noeud.id)!, sim);
  let sortie = '';
  await sim.horloge.jusqua(terminal.executer(ligne, (t) => (sortie += t)));
  return sortie;
}

/** Deux réseaux 192.168.0.0/24 et 192.168.1.0/24 reliés par un routeur. */
function deuxReseaux() {
  const p = projetVide();
  const s0 = machine(p, 'switch', 'S0');
  const s1 = machine(p, 'switch', 'S1');
  const a = machine(p, 'ordinateur', 'A', { ip: '192.168.0.10', passerelle: '192.168.0.1' });
  const b = machine(p, 'ordinateur', 'B', { ip: '192.168.0.11', passerelle: '192.168.0.1' });
  const c = machine(p, 'ordinateur', 'C', { ip: '192.168.1.10', passerelle: '192.168.1.1' });
  const r = machine(p, 'routeur', 'R');
  r.cartes[0].ip = '192.168.0.1';
  r.cartes[1].ip = '192.168.1.1';
  relier(p, a, s0);
  relier(p, b, s0);
  relier(p, r, s0, 0);
  relier(p, c, s1);
  relier(p, r, s1, 1);
  return { p, a, b, c, r, s0, s1 };
}

describe('réseau local', () => {
  it('ping entre deux ordinateurs reliés par un switch, avec ARP et table SAT', async () => {
    const { p, a, b, s0 } = deuxReseaux();
    const sim = demarrer(p);
    const sortie = await commande(sim, a, 'ping 192.168.0.11');
    expect(sortie).toContain('PING 192.168.0.11 (192.168.0.11)');
    expect(sortie).toContain('From 192.168.0.11: icmp_seq=1 ttl=64');
    expect(sortie).toContain('4 paquets transmis, 4 paquets reçus, 0% paquets perdus');
    expect(sim.hotes.get(a.id)!.arp.get('192.168.0.11')?.mac).toBe(b.cartes[0].mac);
    const sat = sim.switches.get(s0.id)!.tableSat().map((e) => e.mac);
    expect(sat).toEqual(expect.arrayContaining([a.cartes[0].mac, b.cartes[0].mac]));
    // L'échange de données de A : requête ARP, réponse, puis ICMP.
    const journal = sim.journaux.get(a.id)!.map((e) => lignes(e.trame).at(-1)!.protocole);
    expect(journal.slice(0, 3)).toEqual(['ARP', 'ARP', 'ICMP']);
  });

  it('ping vers une adresse absente : délai dépassé', async () => {
    const { p, a } = deuxReseaux();
    const sim = demarrer(p);
    const sortie = await commande(sim, a, 'ping 192.168.0.99');
    expect(sortie).toContain('-- Timeout!');
    expect(sortie).toContain('4 paquets transmis, 0 paquets reçus, 100% paquets perdus');
  });

  it('ipconfig, route et arp affichent les tables comme Filius', async () => {
    const { p, a } = deuxReseaux();
    const sim = demarrer(p);
    expect(await commande(sim, a, 'ipconfig')).toContain('Adresse IP . . .: 192.168.0.10\nMasque . . . . .: 255.255.255.0');
    const route = await commande(sim, a, 'route');
    expect(route).toContain('| 0.0.0.0         | 0.0.0.0         | 192.168.0.1     | 192.168.0.10    |');
    expect(route).toContain('| 192.168.0.0     | 255.255.255.0   | 192.168.0.10    | 192.168.0.10    |');
    expect(await commande(sim, a, 'arp')).toContain('| 255.255.255.255  | FF:FF:FF:FF:FF:FF |');
  });

  it('les fichiers : mkdir, touch, dir, cd, cat', async () => {
    const { p, a } = deuxReseaux();
    const sim = demarrer(p);
    expect(await commande(sim, a, 'mkdir docs')).toBe('Dossier créé\n');
    expect(await commande(sim, a, 'touch docs/note.txt')).toBe('Fichier créé\n');
    expect(await commande(sim, a, 'dir docs')).toContain('note.txt');
    expect(await commande(sim, a, 'cat docs/absent.txt')).toBe("Fichier n'existe pas\n");
  });
});

describe('routage', () => {
  it("ping et traceroute à travers un routeur ; la durée de vie diminue d'un saut", async () => {
    const { p, a, c } = deuxReseaux();
    const sim = demarrer(p);
    const ping = await commande(sim, a, 'ping 192.168.1.10');
    expect(ping).toContain('From 192.168.1.10: icmp_seq=2 ttl=63');
    const trace = await commande(sim, a, 'traceroute 192.168.1.10');
    expect(trace).toContain(' 1    192.168.0.1');
    expect(trace).toContain(' 2    192.168.1.10');
    expect(trace).toContain('192.168.1.10 a été atteint en 2 sauts.');
    expect(sim.hotes.get(c.id)!.arp.has('192.168.1.1')).toBe(true);
  });

  it('sans passerelle, la destination est inaccessible', async () => {
    const { p, a } = deuxReseaux();
    a.passerelle = '';
    const sim = demarrer(p);
    expect(await commande(sim, a, 'ping 192.168.1.10')).toBe('Destination inaccessible\n');
  });

  it('routage automatique (RIP) entre trois routeurs en ligne', async () => {
    const p = projetVide();
    const routeurs = [0, 1, 2].map((i) => machine(p, 'routeur', `R${i}`));
    // R0 : 10.0.0.1 (réseau de A) et 10.0.1.1 ; R1 : 10.0.1.2 et 10.0.2.1 ; R2 : 10.0.2.2 et 10.0.3.1 (réseau de B).
    routeurs.forEach((r, i) => {
      r.cartes[0].ip = i === 0 ? '10.0.0.1' : `10.0.${i}.2`;
      r.cartes[1].ip = `10.0.${i + 1}.1`;
      r.routage.auto = true;
    });
    routeurs[0].cartes[0].ip = '10.0.0.1';
    const a = machine(p, 'ordinateur', 'A', { ip: '10.0.0.10', passerelle: '10.0.0.1' });
    const b = machine(p, 'ordinateur', 'B', { ip: '10.0.3.10', passerelle: '10.0.3.1' });
    relier(p, a, routeurs[0], 0, 0);
    relier(p, routeurs[0], routeurs[1], 1, 0);
    relier(p, routeurs[1], routeurs[2], 1, 0);
    relier(p, routeurs[2], b, 1, 0);
    const sim = demarrer(p);
    await sim.horloge.avancer(15_000);
    const appris = sim.hotes.get(routeurs[0].id)!.routesRip.map((r) => r.destination);
    expect(appris).toEqual(expect.arrayContaining(['10.0.2.0', '10.0.3.0']));
    expect(await commande(sim, a, 'ping 10.0.3.10')).toContain('4 paquets reçus');
  });
});

describe('services', () => {
  it('DHCP : le client obtient une adresse, la passerelle et le DNS du serveur', async () => {
    const { p, a, b } = deuxReseaux();
    a.serveurDhcp = { actif: true, debut: '192.168.0.100', fin: '192.168.0.110', manuel: true, passerelle: '192.168.0.1', dns: '192.168.0.10', statiques: [] };
    b.dhcp = true;
    const sim = demarrer(p);
    const hote = sim.hotes.get(b.id)!;
    await sim.horloge.avancer(15_000);
    expect(hote.interfaces[0].ip).toBe('192.168.0.100');
    expect(hote.passerelle).toBe('192.168.0.1');
    expect(hote.dns).toBe('192.168.0.10');
  });

  it("DHCP sans serveur : adresse de secours 169.254.x.y", async () => {
    const { p, b } = deuxReseaux();
    b.dhcp = true;
    const sim = demarrer(p);
    const hote = sim.hotes.get(b.id)!;
    await sim.horloge.avancer(15_000);
    expect(hote.interfaces[0].ip).toMatch(/^169\.254\./);
  });

  it('DNS et web : le navigateur demande www.terrier.fr, le serveur répond la page', async () => {
    const { p, a, b, c } = deuxReseaux();
    // B : serveur DNS ; C (autre réseau) : serveur web.
    b.logiciels.serveurDns = { demarre: true, recursif: false, enregistrements: [{ nom: 'www.terrier.fr', type: 'A', valeur: '192.168.1.10' }] };
    c.logiciels.serveurWeb = { demarre: true, port: 80, hotesVirtuels: [] };
    installerServeurWeb({ noeud: c });
    fs.ecrire(c.fichiers, '/webserver/page.html', '<h1>Bonjour</h1>');
    a.dns = '192.168.0.11';
    const sim = demarrer(p);
    const hote = sim.hotes.get(a.id)!;
    const reponse = await sim.horloge.jusqua(requeteHttp(hote, lireUrl('www.terrier.fr/page.html')!));
    expect(reponse.statut).toBe(200);
    expect(reponse.corps).toBe('<h1>Bonjour</h1>');
    const absente = await sim.horloge.jusqua(requeteHttp(hote, lireUrl('http://192.168.1.10/rien.html')!));
    expect(absente.statut).toBe(404);
    expect(await commande(sim, a, 'host www.terrier.fr')).toContain('www.terrier.fr a pour adresse IP 192.168.1.10');
    // L'échange de données montre la poignée de main TCP et la requête HTTP.
    const commentaires = sim.journaux.get(a.id)!.flatMap((e) => lignes(e.trame).map((l) => `${l.protocole} ${l.commentaire}`));
    expect(commentaires.some((l) => l.startsWith('TCP SYN,'))).toBe(true);
    expect(commentaires.some((l) => l.startsWith('HTTP GET /page.html HTTP/1.1'))).toBe(true);
    expect(commentaires.some((l) => l.startsWith('DNS QUERY'))).toBe(true);
    expect(sim.hotes.get(c.id)!.services.get('serveurWeb')).toBeInstanceOf(ServeurWeb);
  });

  it('DNS : renvoi vers le serveur du domaine, suivi par le client ou par le serveur (récursif)', async () => {
    const { p, a, b, c } = deuxReseaux();
    b.logiciels.serveurDns = { demarre: true, recursif: false, enregistrements: [{ nom: 'fr', type: 'NS', valeur: 'ns.fr' }, { nom: 'ns.fr', type: 'A', valeur: '192.168.1.10' }] };
    c.logiciels.serveurDns = { demarre: true, recursif: false, enregistrements: [{ nom: 'www.lycee.fr', type: 'A', valeur: '192.168.1.99' }] };
    a.dns = '192.168.0.11';
    const sim = demarrer(p);
    const hote = sim.hotes.get(a.id)!;
    expect(await sim.horloge.jusqua(hote.resoudre('www.lycee.fr'))).toBe('192.168.1.99');
    (b.logiciels.serveurDns as { recursif: boolean }).recursif = true;
    expect(await sim.horloge.jusqua(hote.resoudre('www.lycee.fr'))).toBe('192.168.1.99');
    expect(service(sim.hotes.get(b.id)!, 'serveurDns', (h) => new ServeurDns(h)).journal.at(-1)).toContain('demandé à 192.168.1.10');
    await expect(sim.horloge.jusqua(hote.resoudre('www.inconnu.de'))).rejects.toThrow();
  });

  it('messagerie : envoi SMTP vers un autre domaine (relais par MX), relève POP3', async () => {
    const { p, a, b, c } = deuxReseaux();
    // B : DNS et serveur de messagerie « ecole.fr » ; C : serveur « maison.fr ».
    b.logiciels.serveurDns = {
      demarre: true,
      recursif: false,
      enregistrements: [
        { nom: 'ecole.fr', type: 'MX', valeur: 'mail.ecole.fr' },
        { nom: 'mail.ecole.fr', type: 'A', valeur: '192.168.0.11' },
        { nom: 'maison.fr', type: 'MX', valeur: 'mail.maison.fr' },
        { nom: 'mail.maison.fr', type: 'A', valeur: '192.168.1.10' },
      ],
    };
    b.logiciels.serveurMail = { demarre: true, domaine: 'ecole.fr', comptes: [{ utilisateur: 'alice', motDePasse: 'a', boite: [] }] };
    b.dns = '192.168.0.11';
    c.logiciels.serveurMail = { demarre: true, domaine: 'maison.fr', comptes: [{ utilisateur: 'bob', motDePasse: 'b', boite: [] }] };
    a.dns = '192.168.0.11';
    const sim = demarrer(p);
    const hote = sim.hotes.get(a.id)!;
    const compte = { nom: 'Alice', adresse: 'alice@ecole.fr', serveurPop3: 'mail.ecole.fr', portPop3: 110, serveurSmtp: 'mail.ecole.fr', portSmtp: 25, utilisateur: 'alice', motDePasse: 'a' };
    await sim.horloge.jusqua(envoyerCourriel(hote, compte, { de: 'alice@ecole.fr', pour: 'bob@maison.fr', copie: 'alice@ecole.fr', objet: 'Salut', date: 'aujourd’hui', corps: 'Bonjour Bob.\n.Point en début de ligne.' }, ''));
    await sim.horloge.avancer(20_000);
    const boiteBob = (c.logiciels.serveurMail as { comptes: Array<{ boite: string[] }> }).comptes[0].boite;
    expect(boiteBob).toHaveLength(1);
    expect(analyser(boiteBob[0]).corps).toBe('Bonjour Bob.\n.Point en début de ligne.');
    const recus = await sim.horloge.jusqua(releverCourriels(hote, compte));
    expect(recus.map((m) => analyser(m).objet)).toEqual(['Salut']);
    expect((b.logiciels.serveurMail as { comptes: Array<{ boite: string[] }> }).comptes[0].boite).toHaveLength(0);
    await expect(sim.horloge.jusqua(releverCourriels(hote, { ...compte, motDePasse: 'faux' }))).rejects.toThrow(/incorrect/);
    expect(service(sim.hotes.get(b.id)!, 'serveurMail', (h) => new ServeurMail(h)).journal.some((l) => l.includes('relayé vers mail.maison.fr'))).toBe(true);
  });

  it('serveur echo et connexion refusée sur un port fermé', async () => {
    const { p, a, b } = deuxReseaux();
    b.logiciels.serveurEcho = { demarre: true, port: 55555 };
    const sim = demarrer(p);
    const hote = sim.hotes.get(a.id)!;
    const connexion = await sim.horloge.jusqua(hote.tcp.connecter('192.168.0.11', 55555));
    await sim.horloge.jusqua(connexion.envoyer('coucou\n'));
    expect(await sim.horloge.jusqua(connexion.recevoir(5000))).toBe('coucou\n');
    await sim.horloge.jusqua(connexion.fermer());
    expect(service(sim.hotes.get(b.id)!, 'serveurEcho', (h) => new ServeurEcho(h)).journal.some((l) => l.includes('« coucou »'))).toBe(true);
    await expect(sim.horloge.jusqua(hote.tcp.connecter('192.168.0.11', 80))).rejects.toThrow('Connexion refusée');
  });

  it('pair à pair : rejoindre, rechercher, télécharger', async () => {
    const { p, a, b, c } = deuxReseaux();
    for (const n of [a, b, c]) n.logiciels.pairAPair = {};
    fs.ecrire(c.fichiers, '/peer2peer/cours-reseau.txt', 'Le modèle TCP/IP');
    const sim = demarrer(p);
    const pa = service(sim.hotes.get(a.id)!, 'pairAPair', (h) => new PairAPair(h));
    const pb = service(sim.hotes.get(b.id)!, 'pairAPair', (h) => new PairAPair(h));
    await sim.horloge.jusqua(pa.rejoindre('192.168.0.11'));
    await sim.horloge.jusqua(pb.rejoindre('192.168.1.10'));
    await sim.horloge.jusqua(pa.rechercher('reseau'));
    await sim.horloge.avancer(10_000);
    expect(pa.resultats).toEqual([{ ip: '192.168.1.10', fichier: 'cours-reseau.txt', taille: 16 }]);
    await sim.horloge.jusqua(pa.telecharger(pa.resultats[0]));
    expect(fs.fichier(a.fichiers, '/peer2peer/cours-reseau.txt')?.contenu).toBe('Le modèle TCP/IP');
  });
});

describe('pare-feu, NAT, sans fil', () => {
  it('pare-feu : le web est refusé, le ping passe ; une règle ouvre le port 80', async () => {
    const { p, a, b } = deuxReseaux();
    b.logiciels.serveurWeb = { demarre: true, port: 80, hotesVirtuels: [] };
    installerServeurWeb({ noeud: b });
    b.logiciels.parefeu = { actif: true, politique: 'refuser', seulementConnexions: true, filtrerUdp: true, bloquerIcmp: false, regles: [], interfaces: [] };
    const sim = demarrer(p);
    const hote = sim.hotes.get(a.id)!;
    await expect(sim.horloge.jusqua(requeteHttp(hote, lireUrl('192.168.0.11')!))).rejects.toThrow(/délai/);
    expect(await commande(sim, a, 'ping 192.168.0.11')).toContain('4 paquets reçus');
    (b.logiciels.parefeu as { regles: unknown[] }).regles.push({ id: 'r', source: '', masqueSource: '', destination: '', masqueDestination: '', protocole: 'TCP', port: '80', action: 'accepter' });
    expect((await sim.horloge.jusqua(requeteHttp(hote, lireUrl('192.168.0.11')!))).statut).toBe(200);
    expect(sim.hotes.get(b.id)!.journalParefeu.some((l) => l.includes('rejeter'))).toBe(true);
  });

  it('routeur domestique : le réseau local sort par NAT ; une redirection de port ouvre un serveur local', async () => {
    const p = projetVide();
    const box = machine(p, 'domestique', 'Box');
    box.cartes[0].ip = '42.0.0.10';
    box.passerelle = '';
    const local = machine(p, 'ordinateur', 'PC', { ip: '192.168.0.10', passerelle: '192.168.0.1' });
    const dehors = machine(p, 'ordinateur', 'Serveur', { ip: '42.0.0.20', masque: '255.0.0.0' });
    dehors.logiciels.serveurWeb = { demarre: true, port: 80, hotesVirtuels: [] };
    installerServeurWeb({ noeud: dehors });
    local.logiciels.serveurWeb = { demarre: true, port: 80, hotesVirtuels: [] };
    installerServeurWeb({ noeud: local });
    relier(p, box, dehors, 0, 0);
    relier(p, box, local, 1, 0);
    const sim = demarrer(p);
    const reponse = await sim.horloge.jusqua(requeteHttp(sim.hotes.get(local.id)!, lireUrl('42.0.0.20')!));
    expect(reponse.statut).toBe(200);
    // Le serveur extérieur n'a vu que l'adresse de la box.
    const vues = sim.journaux.get(dehors.id)!.filter((e) => e.sens === 'recu' && e.trame.type === 'IP').map((e) => (e.trame.contenu as { source: string }).source);
    expect(new Set(vues)).toEqual(new Set(['42.0.0.10']));
    expect(await commande(sim, local, 'ping 42.0.0.20')).toContain('4 paquets reçus');
    const hoteDehors = sim.hotes.get(dehors.id)!;
    await expect(sim.horloge.jusqua(requeteHttp(hoteDehors, lireUrl('42.0.0.10')!))).rejects.toThrow();
    box.redirections = [{ protocole: 'TCP', portExterne: '8080', ipLocale: '192.168.0.10', portLocal: '80' }];
    expect((await sim.horloge.jusqua(requeteHttp(hoteDehors, lireUrl('42.0.0.10:8080')!))).statut).toBe(200);
  });

  it('un portable sans fil rejoint le switch qui porte son SSID', async () => {
    const { p, a, s0 } = deuxReseaux();
    const portable = machine(p, 'portable', 'Portable', { ip: '192.168.0.50' });
    portable.sansFil = true;
    portable.ssid = s0.ssid;
    const sim = demarrer(p);
    expect(await commande(sim, a, 'ping 192.168.0.50')).toContain('4 paquets reçus');
  });
});
