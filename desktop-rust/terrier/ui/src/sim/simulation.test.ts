// Scénarios de bout en bout : de vrais petits réseaux, simulés sans attendre (horloge avancée par les tests).

import { describe, expect, it } from 'vitest';
import { Montage } from '../apprendre/montage';
import { lireUrl, releverCourriels, envoyerCourriel, requeteHttp, analyser } from './applis/clients';
import { PairAPair, ServeurDns, ServeurEcho, ServeurMail, ServeurWeb, installerServeurWeb, service } from './applis/serveurs';
import { Terminal } from './applis/terminal';
import * as fs from './fichiers';
import { lignes } from './paquets';
import { cableDe, carteLibre, changerCarte, nomAffiche, nouveauNoeud, projetVide, type Noeud, type Projet, type TypeNoeud } from './projet';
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

  it("en temps réel, les attentes du ping sont sautées : les trames gardent leur vitesse, pas les temps morts", async () => {
    const { p, a } = deuxReseaux();
    const sim = new Simulation(p);
    sim.demarrer(true);
    // Vitesse lente : 80 ms simulées d'aller-retour deviennent 0,8 s réelles ; les 3 s d'attente en feraient 30.
    sim.horloge.vitesse = 0.1;
    const terminal = new Terminal(sim.hotes.get(a.id)!, sim);
    const debut = performance.now();
    let sortie = '';
    await terminal.executer('ping 192.168.1.10', (t) => (sortie += t));
    const duree = performance.now() - debut;
    sim.arreter();
    expect(sortie).toContain('4 paquets reçus');
    expect(sortie).toMatch(/icmp_seq=2 ttl=63 time=\d+ms/);
    expect(duree).toBeLessThan(12_000);
    // Le temps simulé, lui, compte bien les trois secondes d'attente.
    expect(sim.horloge.maintenant).toBeGreaterThan(3000);
  }, 20_000);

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

  it('DHCP sans configuration manuelle : le serveur donne sa propre passerelle, le client sort du réseau', async () => {
    const { p, a, b, c } = deuxReseaux();
    a.serveurDhcp = { actif: true, debut: '192.168.0.100', fin: '192.168.0.110', manuel: false, passerelle: '', dns: '', statiques: [] };
    b.dhcp = true;
    b.passerelle = '';
    const sim = demarrer(p);
    await sim.horloge.avancer(15_000);
    expect(sim.hotes.get(b.id)!.passerelle).toBe('192.168.0.1');
    expect(await commande(sim, b, `ping ${c.cartes[0].ip}`)).toContain('4 paquets reçus');
  });

  it('DHCP : un serveur sans passerelle le signale, le client garde celle tapée dans ses réglages', async () => {
    const { p, a, b, c } = deuxReseaux();
    a.passerelle = '';
    a.serveurDhcp = { actif: true, debut: '192.168.0.100', fin: '192.168.0.110', manuel: false, passerelle: '', dns: '', statiques: [] };
    b.dhcp = true;
    b.passerelle = '192.168.0.1';
    const sim = demarrer(p);
    const messages: string[] = [];
    sim.surMessage((m) => messages.push(m));
    await sim.horloge.avancer(15_000);
    expect(messages.join('\n')).toContain("A : le serveur DHCP n'a pas de passerelle");
    const hote = sim.hotes.get(b.id)!;
    expect(hote.interfaces[0].ip).toBe('192.168.0.100');
    expect(hote.passerelle).toBe('192.168.0.1');
    expect(await commande(sim, b, `ping ${c.cartes[0].ip}`)).toContain('4 paquets reçus');
  });

  it("DHCP : le nom affiché d'un client « adresse IP comme nom » est l'adresse obtenue", async () => {
    const { p, a, b } = deuxReseaux();
    a.serveurDhcp = { actif: true, debut: '192.168.0.100', fin: '192.168.0.110', manuel: false, passerelle: '', dns: '', statiques: [] };
    b.dhcp = true;
    b.ipCommeNom = true;
    expect(nomAffiche(b)).toBe('DHCP');
    const sim = demarrer(p);
    await sim.horloge.avancer(15_000);
    expect(nomAffiche(b, sim.ipAffichee(b))).toBe('192.168.0.100');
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

  it('page web : les deux machines ferment en même temps, sans attente ni FIN renvoyé', async () => {
    const m = new Montage();
    const a = m.poste('a', 'A', 100, 100, '192.168.1.1');
    const w = m.poste('w', 'W', 300, 100, '192.168.1.2', { logiciels: { serveurWeb: { demarre: true, port: 80, hotesVirtuels: [] } } });
    installerServeurWeb({ noeud: w });
    m.relier(a, w);
    const sim = new Simulation(m.projet);
    sim.demarrer(false);
    const page = await sim.horloge.jusqua(requeteHttp(sim.hotes.get('a')!, lireUrl('http://192.168.1.2/')!));
    expect(page.statut).toBe(200);
    // Quelques allers et retours de 20 ms : le navigateur affiche la page aussitôt.
    expect(sim.maintenant()).toBeLessThan(1000);
    await sim.horloge.avancer(60_000);
    const segments = sim.journaux.get('a')!.flatMap((e) => (e.trame.type === 'IP' && e.trame.contenu.protocole === 'TCP' ? [{ sens: e.sens, ...e.trame.contenu.contenu.drapeaux }] : []));
    expect(segments.filter((t) => t.fin && t.sens === 'emis')).toHaveLength(1);
    expect(segments.filter((t) => t.fin && t.sens === 'recu')).toHaveLength(1);
    expect(segments.some((t) => t.rst)).toBe(false);
    for (const id of ['a', 'w']) expect(sim.hotes.get(id)!.tcp.connexions.size).toBe(0);
    sim.arreter();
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

/**
 * Triangle de routeurs : A derrière R1 (10.0.1.0/24), B derrière R2 (10.0.2.0/24). R1–R2 directement à 10 Mbit/s
 * (coût OSPF 10), ou par R3 à 1 Gbit/s sur chaque liaison (coût 0,1 + 0,1).
 */
function triangle(protocole: 'rip' | 'ospf') {
  const p = projetVide();
  const [r1, r2, r3] = [1, 2, 3].map((i) => machine(p, 'routeur', `R${i}`, { interfaces: 3 }));
  const ips: Record<string, string[]> = { R1: ['10.0.1.1', '10.1.2.1', '10.1.3.1'], R2: ['10.0.2.1', '10.1.2.2', '10.2.3.2'], R3: ['10.3.3.1', '10.1.3.3', '10.2.3.3'] };
  for (const r of [r1, r2, r3]) {
    ips[r.nom].forEach((ip, i) => (r.cartes[i].ip = ip));
    r.routage = { auto: true, routes: [], protocole };
  }
  const a = machine(p, 'ordinateur', 'A', { ip: '10.0.1.10', passerelle: '10.0.1.1' });
  const b = machine(p, 'ordinateur', 'B', { ip: '10.0.2.10', passerelle: '10.0.2.1' });
  relier(p, a, r1, 0, 0);
  relier(p, b, r2, 0, 0);
  relier(p, r1, r2, 1, 1);
  relier(p, r1, r3, 2, 1);
  relier(p, r2, r3, 2, 2);
  const [direct, versR3, depuisR3] = p.cables.slice(2);
  direct.debit = 10e6;
  versR3.debit = 1e9;
  depuisR3.debit = 1e9;
  return { p, a, b, r1, r2, r3, direct, versR3, depuisR3 };
}

describe('OSPF et pannes', () => {
  it('OSPF passe par le chemin le moins coûteux, RIP par le moins de routeurs', async () => {
    const ospf = triangle('ospf');
    let sim = demarrer(ospf.p);
    await sim.horloge.avancer(3000);
    const route = sim.hotes.get(ospf.r1.id)!.routesOspf.find((r) => r.destination === '10.0.2.0')!;
    expect(route.passerelle).toBe('10.1.3.3');
    // 0,1 (R1–R3) + 0,1 (R3–R2) + 1 (réseau de B, 100 Mbit/s).
    expect(route.metrique).toBeCloseTo(1.2);
    expect(sim.hotes.get(ospf.r1.id)!.ospf!.voisins.map((v) => v.routeur).sort()).toEqual(['10.2.3.2', '10.3.3.1']);
    let trace = await commande(sim, ospf.a, 'traceroute 10.0.2.10');
    expect(trace).toContain(' 2    10.1.3.3');
    expect(trace).toContain('a été atteint en 4 sauts');
    sim.arreter();

    const rip = triangle('rip');
    sim = demarrer(rip.p);
    await sim.horloge.avancer(15_000);
    trace = await commande(sim, rip.a, 'traceroute 10.0.2.10');
    expect(trace).toContain(' 2    10.1.2.2');
    expect(trace).toContain('a été atteint en 3 sauts');
  });

  it('OSPF : une liaison coupée, le chemin change aussitôt ; rebranchée, il revient', async () => {
    const { p, a, r1, versR3 } = triangle('ospf');
    const sim = demarrer(p);
    await sim.horloge.avancer(3000);
    sim.couper(versR3.id, true);
    await sim.horloge.avancer(1000);
    expect(sim.hotes.get(r1.id)!.routesOspf.find((r) => r.destination === '10.0.2.0')!.passerelle).toBe('10.1.2.2');
    expect(await commande(sim, a, 'ping 10.0.2.10')).toContain('4 paquets reçus');
    sim.couper(versR3.id, false);
    await sim.horloge.avancer(3000);
    expect(sim.hotes.get(r1.id)!.routesOspf.find((r) => r.destination === '10.0.2.0')!.passerelle).toBe('10.1.3.3');
  });

  it('RIP : une liaison coupée est annoncée aussitôt (métrique 16), le détour est trouvé', async () => {
    const { p, a, r1, direct } = triangle('rip');
    const sim = demarrer(p);
    await sim.horloge.avancer(15_000);
    sim.couper(direct.id, true);
    await sim.horloge.avancer(12_000);
    expect(sim.hotes.get(r1.id)!.routesRip.find((r) => r.destination === '10.0.2.0')!.passerelle).toBe('10.1.3.3');
    const trace = await commande(sim, a, 'traceroute 10.0.2.10');
    expect(trace).toContain(' 2    10.1.3.3');
  });

  it('un routeur éteint : ses voisins OSPF le voient sur leur câble ; rallumé, il réapprend les routes', async () => {
    const { p, a, r1, r3 } = triangle('ospf');
    const sim = demarrer(p);
    await sim.horloge.avancer(3000);
    sim.eteindre(r3.id, true);
    await sim.horloge.avancer(1000);
    expect(sim.hotes.get(r1.id)!.routesOspf.find((r) => r.destination === '10.0.2.0')!.passerelle).toBe('10.1.2.2');
    expect(await commande(sim, a, 'ping 10.0.2.10')).toContain('4 paquets reçus');
    sim.eteindre(r3.id, false);
    await sim.horloge.avancer(3000);
    expect(sim.hotes.get(r3.id)!.routesOspf.map((r) => r.destination)).toEqual(expect.arrayContaining(['10.0.1.0', '10.0.2.0']));
    expect(sim.hotes.get(r1.id)!.routesOspf.find((r) => r.destination === '10.0.2.0')!.passerelle).toBe('10.1.3.3');
  });

  it('un câble qui perd des trames : le ping en perd, TCP renvoie ce qui manque', async () => {
    const { p, a, b, c } = deuxReseaux();
    p.cables[0].perte = 100;
    let sim = demarrer(p);
    expect(await commande(sim, a, 'ping 192.168.0.11')).toContain('100% paquets perdus');
    sim.arreter();
    p.cables[0].perte = 30;
    c.logiciels.serveurWeb = { demarre: true, port: 80, hotesVirtuels: [] };
    installerServeurWeb({ noeud: c });
    fs.ecrire(c.fichiers, '/webserver/page.html', '<h1>Bonjour</h1>');
    sim = demarrer(p);
    // Une trame sur trois perdue, toujours la même suite.
    let n = 0;
    sim.hasard = () => ((n += 1) % 3 === 0 ? 0 : 0.99);
    const reponse = await sim.horloge.jusqua(requeteHttp(sim.hotes.get(a.id)!, lireUrl('http://192.168.1.10/page.html')!));
    expect(reponse.statut).toBe(200);
    expect(reponse.corps).toBe('<h1>Bonjour</h1>');
    void b;
  });
});

describe('branchement des câbles', () => {
  it('routeur domestique : LAN vers un poste ou un switch, WAN vers un routeur ; entre deux box, LAN du premier vers WAN du second', () => {
    const p = projetVide();
    const box = machine(p, 'domestique', 'Box');
    const box2 = machine(p, 'domestique', 'Box 2');
    const pc = machine(p, 'ordinateur', 'PC');
    const r = machine(p, 'routeur', 'R');
    expect(carteLibre(p, box, pc)).toBe(box.cartes[1]);
    expect(carteLibre(p, box, r)).toBe(box.cartes[0]);
    const ca = carteLibre(p, box, box2)!;
    expect(ca).toBe(box.cartes[1]);
    expect(carteLibre(p, box2, box, ca)).toBe(box2.cartes[0]);
    // Côté préféré déjà pris : l'autre carte libre.
    relier(p, box, pc, 1);
    expect(carteLibre(p, box, machine(p, 'ordinateur', 'PC 2'))).toBe(box.cartes[0]);
  });

  it('changer la carte d’un câble échange avec le câble déjà branché dessus', () => {
    const p = projetVide();
    const box = machine(p, 'domestique', 'Box');
    const pc = machine(p, 'ordinateur', 'PC');
    const r = machine(p, 'routeur', 'R');
    relier(p, box, pc, 0);
    relier(p, box, r, 1);
    const versPc = cableDe(p, box.id, box.cartes[0].id)!;
    changerCarte(p, versPc, 'a', box.cartes[1].id);
    expect(cableDe(p, box.id, box.cartes[1].id)).toBe(versPc);
    expect(cableDe(p, box.id, box.cartes[0].id)!.b.noeud).toBe(r.id);
  });
});
