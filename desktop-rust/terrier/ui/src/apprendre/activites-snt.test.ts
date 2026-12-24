// Activités ajoutées en 0.3.0 : pour chacune, des erreurs d'élève et le message attendu, puis une autre solution juste
// que le corrigé. (Le départ qui échoue et le corrigé qui réussit : activites.test.ts, pour toutes les activités.)

import { describe, expect, it } from 'vitest';
import { installerServeurWeb } from '../sim/applis/serveurs';
import * as fs from '../sim/fichiers';
import { DHCP_DEFAUT, PAREFEU_DEFAUT, type ConfigParefeu, type Projet, type RegleParefeu } from '../sim/projet';
import { ACTIVITES } from './activites';
import { essayer } from './essai';
import { aReprendre } from './ListeActivites';
import { Montage } from './montage';
import { lireReponse, reponseManquante, type Question, type Reponses } from './outils';

const activite = (id: string) => ACTIVITES.find((a) => a.id === id)!;
const noeud = (projet: Projet, id: string) => projet.noeuds.find((n) => n.id === id)!;
const sur = (projet: Projet) => Object.assign(new Montage(), { projet });
/** Le corrigé, prêt à être abîmé par l'erreur d'élève à essayer. */
function corrige(id: string) {
  const projet = activite(id).depart();
  return { projet, reponses: (activite(id).corriger(projet) ?? {}) as Reponses };
}
const message = async (id: string, projet: Projet, reponses: Reponses = {}) => {
  const verdict = await activite(id).verifier(projet, reponses);
  expect(verdict.ok, verdict.message).toBe(false);
  return verdict.message;
};
const accepte = async (id: string, projet: Projet, reponses: Reponses = {}) => {
  const verdict = await activite(id).verifier(projet, reponses);
  expect(verdict.ok, verdict.message).toBe(true);
};

describe('Un réseau à partir de rien', () => {
  const id = 'construire-reseau';

  it('machine isolée, tout par câble, adresse par défaut, adresse en double, adresse réservée, mauvais masque', async () => {
    let { projet } = corrige(id);
    projet.cables.pop();
    expect(await message(id, projet)).toContain('Ordinateur 2 n’est relié à rien');

    ({ projet } = corrige(id));
    noeud(projet, 'p1').sansFil = false;
    sur(projet).relier(noeud(projet, 'p1'), noeud(projet, 's'));
    expect(await message(id, projet)).toContain('Toutes les machines sont reliées par câble');

    ({ projet } = corrige(id));
    noeud(projet, 'p1').ssid = '';
    expect(await message(id, projet)).toContain('choisir le réseau sans fil (SSID)');

    ({ projet } = corrige(id));
    noeud(projet, 'o2').cartes[0].ip = '192.168.0.11';
    expect(await message(id, projet)).toContain('Ordinateur 2 : 192.168.0.11 n’est pas une adresse du réseau 192.168.5.0/24');

    ({ projet } = corrige(id));
    noeud(projet, 'o2').cartes[0].ip = '192.168.5.10';
    expect(await message(id, projet)).toContain('ont la même adresse, 192.168.5.10');

    ({ projet } = corrige(id));
    noeud(projet, 'o2').cartes[0].ip = '192.168.5.255';
    expect(await message(id, projet)).toContain('adresse de diffusion');

    ({ projet } = corrige(id));
    noeud(projet, 'o2').cartes[0].masque = '255.255.0.0';
    expect(await message(id, projet)).toContain('« /24 » veut dire 255.255.255.0');
  });

  it('accepte deux switchs reliés, quatre machines, un ordinateur en Wi-Fi et des adresses distribuées par DHCP', async () => {
    const { projet } = corrige(id);
    const m = sur(projet);
    const s2 = m.switch('s2', 'Switch 2', 700, 200);
    m.relier(noeud(projet, 's'), s2);
    m.relier(m.poste('o3', 'Ordinateur 3', 800, 380, '192.168.5.77'), s2);
    Object.assign(noeud(projet, 'p1'), { ssid: s2.ssid });
    await accepte(id, projet);

    noeud(projet, 'o1').serveurDhcp = { ...DHCP_DEFAUT('192.168.5.10'), actif: true };
    for (const n of ['o2', 'p1']) Object.assign(noeud(projet, n), { dhcp: true });
    await accepte(id, projet);
  });
});

describe('Relier deux réseaux', () => {
  const id = 'relier-reseaux';

  it('câble entre les switchs, routeur domestique, routeur à moitié branché, carte hors du réseau, passerelle oubliée', async () => {
    let projet = activite(id).depart();
    sur(projet).relier(noeud(projet, 's1'), noeud(projet, 's2'));
    expect(await message(id, projet)).toContain('il faut un routeur entre les deux');

    projet = activite(id).depart();
    sur(projet).domestique('box', 'Box', 500, 200, '192.168.10.1/255.255.255.0', '192.168.20.1/255.255.255.0');
    expect(await message(id, projet)).toContain('Utiliser le composant « Routeur »');

    ({ projet } = corrige(id));
    projet.cables.pop();
    expect(await message(id, projet)).toContain('Routeur 1 n’est pas relié à Switch B');

    ({ projet } = corrige(id));
    noeud(projet, 'r').cartes[1].ip = '192.168.1.1';
    expect(await message(id, projet)).toContain('La carte réseau 2 de Routeur 1 est branchée sur Switch B. 192.168.1.1 n’est pas une adresse du réseau 192.168.20.0/24');

    ({ projet } = corrige(id));
    noeud(projet, 'r').cartes[0].ip = '192.168.10.11';
    expect(await message(id, projet)).toContain('est déjà celle d’une autre machine');

    ({ projet } = corrige(id));
    noeud(projet, 'd').passerelle = '';
    expect(await message(id, projet)).toMatch(/B2 .*passerelle/);
  });

  it('les adresses des cartes échangées sont expliquées', async () => {
    const { projet } = corrige(id);
    const cartes = noeud(projet, 'r').cartes;
    [cartes[0].ip, cartes[1].ip] = [cartes[1].ip, cartes[0].ip];
    expect(await message(id, projet)).toContain('192.168.20.1 n’est pas une adresse du réseau 192.168.10.0/24');
  });

  it('accepte d’autres adresses de routeur, et deux routeurs à la suite', async () => {
    let { projet } = corrige(id);
    noeud(projet, 'r').cartes[0].ip = '192.168.10.254';
    for (const n of ['a', 'b']) noeud(projet, n).passerelle = '192.168.10.254';
    await accepte(id, projet);

    projet = activite(id).depart();
    const m = sur(projet);
    const r1 = m.routeur('r1', 'R1', 450, 200, ['192.168.10.1', '10.0.0.1']);
    const r2 = m.routeur('r2', 'R2', 600, 200, ['10.0.0.2', '192.168.20.1']);
    m.relier(r1, noeud(projet, 's1'), { carteA: 0 });
    m.relier(r1, r2, { carteA: 1, carteB: 0 });
    m.relier(r2, noeud(projet, 's2'), { carteA: 1 });
    r1.passerelle = '10.0.0.2';
    r2.passerelle = '10.0.0.1';
    for (const n of ['a', 'b']) noeud(projet, n).passerelle = '192.168.10.1';
    for (const n of ['c', 'd']) noeud(projet, n).passerelle = '192.168.20.1';
    await accepte(id, projet);
  });
});

describe('Suivre un paquet', () => {
  const id = 'suivre-paquet';

  it('chaque erreur de lecture a son message', async () => {
    const { projet, reponses } = corrige(id);
    expect(await message(id, projet, { ...reponses, mac: 'B' })).toContain('B est dans un autre réseau');
    expect(await message(id, projet, { ...reponses, mac: 'Switch' })).toContain('le switch fait passer la trame sans la modifier');
    expect(await message(id, projet, { ...reponses, source: '192.168.3.1' })).toContain('192.168.3.1 est une adresse de R2');
    expect(await message(id, projet, { ...reponses, source: '192.168.3.10' })).toContain('est l’adresse de B, donc la destination');
    expect(await message(id, projet, { ...reponses, ttl: '64' })).toContain('durée de vie au départ de A');
    expect(await message(id, projet, { ...reponses, ttl: 'soixante' })).toContain('un nombre entier, écrit en chiffres');
  });

  it('les réponses suivent le réseau de l’élève : adresse de A changée, espaces et masque tolérés', async () => {
    const { projet, reponses } = corrige(id);
    noeud(projet, 'a').cartes[0].ip = '192.168.1.55';
    expect(await message(id, projet, reponses)).toContain('Question 2');
    await accepte(id, projet, { mac: 'R1', source: ' 192.168.1.55 /24', ttl: ' 62 ' });
  });
});

describe('Compter les routeurs', () => {
  const id = 'compter-routeurs';

  it('la destination comptée, le chemin deviné sur le plan, une autre carte du bon routeur, un routeur utilisé', async () => {
    const { projet, reponses } = corrige(id);
    expect(await message(id, projet, { ...reponses, nombre: '5' })).toContain('est la médiathèque elle-même');
    expect(await message(id, projet, { ...reponses, nombre: '3' })).toContain('le plan montre un chemin plus court');
    expect(await message(id, projet, { ...reponses, dernier: '192.168.6.10' })).toContain('est l’observatoire lui-même');
    expect(await message(id, projet, { ...reponses, dernier: '192.168.6.1' })).toContain('c’est bien R6, mais');
    expect(await message(id, projet, { ...reponses, dernier: '10.0.45.5' })).toContain('dernier routeur vers la médiathèque');
    expect(await message(id, projet, { ...reponses, dernier: '10.0.34.4' })).toContain('d’autres routeurs suivent');
    expect(await message(id, projet, { ...reponses, inutile: 'R4' })).toContain('les paquets passent par R4');
  });

  it('accepte « 4 routeurs », et un réseau dont les routes ont été changées si les réponses suivent', async () => {
    const { projet, reponses } = corrige(id);
    await accepte(id, projet, { ...reponses, nombre: '4 routeurs' });
    // Le chemin court par R2 et la liaison R2–R5 : trois routeurs vers la médiathèque, plus aucun routeur inutile.
    noeud(projet, 'r1').routage.routes[0] = { destination: '192.168.5.0', masque: '255.255.255.0', passerelle: '10.0.12.2', interface: '10.0.12.1' };
    noeud(projet, 'r2').routage.routes[1] = { destination: '192.168.5.0', masque: '255.255.255.0', passerelle: '10.0.25.5', interface: '10.0.25.2' };
    expect(await message(id, projet, reponses)).toContain('Question 1');
  });
});

describe('Publier une page web', () => {
  const id = 'publier-page';

  it('serveur sur A, serveur arrêté, page hors du dossier, page sans lien, lien mal écrit, page vide', async () => {
    let projet = activite(id).depart();
    noeud(projet, 'a').logiciels.serveurWeb = {};
    expect(await message(id, projet)).toContain('c’est W qui doit publier');

    ({ projet } = corrige(id));
    (noeud(projet, 'w').logiciels.serveurWeb as { demarre: boolean }).demarre = false;
    expect(await message(id, projet)).toContain('cliquer sur « Démarrer »');

    projet = activite(id).depart();
    const w = noeud(projet, 'w');
    w.logiciels.serveurWeb = { demarre: true, port: 80, hotesVirtuels: [] };
    installerServeurWeb({ noeud: w });
    expect(await message(id, projet)).toContain('W ne publie que sa page d’accueil');
    fs.ecrire(w.fichiers, '/renard.html', '<h1>Renard</h1>');
    expect(await message(id, projet)).toContain('renard.html n’est pas dans le dossier webserver');
    fs.ecrire(w.fichiers, '/webserver/renard.html', '<h1>Renard</h1>');
    expect(await message(id, projet)).toContain('la page d’accueil n’a pas de lien vers elle');
    const accueil = fs.fichier(w.fichiers, '/webserver/index.html')!;
    accueil.contenu += '<a href="renards.html">Renard</a>';
    expect(await message(id, projet)).toMatch(/« renards\.html » mène à une page que le serveur ne trouve pas.*contient renard\.html/);

    ({ projet } = corrige(id));
    fs.ecrire(noeud(projet, 'w').fichiers, '/webserver/renard.html', '');
    expect(await message(id, projet)).toContain('renard.html est vide');
  });

  it('accepte un autre nom de page, une adresse complète et un sous-dossier', async () => {
    for (const [fichier, lien] of [['mes-pages/fennec.html', 'mes-pages/fennec.html'], ['loup.html', 'http://192.168.0.20/loup.html'], ['blaireau.html', '/blaireau.html']]) {
      const { projet } = corrige(id);
      const w = noeud(projet, 'w');
      fs.supprimer(w.fichiers, '/webserver/renard.html');
      fs.ecrire(w.fichiers, `/webserver/${fichier}`, '<h1>Une autre page</h1>');
      fs.ecrire(w.fichiers, '/webserver/index.html', `<h1>Accueil</h1><p><A HREF='${lien}'>Suite</A></p>`);
      await accepte(id, projet);
    }
  });
});

describe('Le site change de serveur', () => {
  const id = 'site-demenage';
  const lignes = (projet: Projet) => (noeud(projet, 'd').logiciels.serveurDns as { enregistrements: Array<{ nom: string; type: string; valeur: string }>; demarre: boolean });

  it('enregistrement ajouté sous l’ancien, supprimé, DNS arrêté, ordinateur des visiteurs changé, adresses échangées', async () => {
    let projet = activite(id).depart();
    lignes(projet).enregistrements.push({ nom: 'www.terrier.fr', type: 'A', valeur: '192.168.1.40' });
    expect(await message(id, projet)).toContain('deux enregistrements pour www.terrier.fr, et c’est le premier qui répond');
    lignes(projet).enregistrements = [];
    expect(await message(id, projet)).toContain('D ne connaît plus www.terrier.fr');

    ({ projet } = corrige(id));
    lignes(projet).demarre = false;
    expect(await message(id, projet)).toContain('Le serveur DNS de D est arrêté');

    projet = activite(id).depart();
    noeud(projet, 'b').dns = '192.168.1.40';
    expect(await message(id, projet)).toContain('Le serveur DNS de B a été changé');

    projet = activite(id).depart();
    noeud(projet, 'w1').cartes[0].ip = '192.168.1.40';
    noeud(projet, 'w2').cartes[0].ip = '192.168.1.20';
    expect(await message(id, projet)).toContain('Laisser leurs adresses aux deux serveurs');
  });

  it('accepte le nouvel enregistrement placé avant l’ancien, en majuscules, avec un point final', async () => {
    const projet = activite(id).depart();
    lignes(projet).enregistrements.unshift({ nom: 'WWW.Terrier.fr.', type: 'A', valeur: ' 192.168.1.40 ' });
    await accepte(id, projet);
  });
});

describe('Des données en segments', () => {
  const id = 'segments-tcp';

  it('la demande comptée, une taille confondue avec SEQ, aucune perte réglée, trop de pertes, mauvaise conclusion', async () => {
    const { projet, reponses } = corrige(id);
    expect(await message(id, projet, { ...reponses, nombre: '5' })).toContain('est la demande envoyée par A');
    expect(await message(id, projet, { ...reponses, nombre: '3' })).toContain('il manque des segments');
    expect(await message(id, projet, { ...reponses, taille: '91170' })).toContain('SEQ et ACK sont des numéros');
    expect(await message(id, projet, { ...reponses, perte: 'Il en manque des morceaux' })).toContain('la page est complète');
    for (const c of projet.cables) c.perte = 0;
    expect(await message(id, projet, reponses)).toContain('régler « Trames perdues (%) » à 20');
    projet.cables[0].perte = 90;
    expect(await message(id, projet, reponses)).toContain('90 % de trames perdues, c’est trop');
  });

  it('accepte une perte réglée sur l’autre câble', async () => {
    const { projet, reponses } = corrige(id);
    for (const c of projet.cables) c.perte = c.id === 'a-s' ? 10 : 0;
    await accepte(id, projet, reponses);
  });

  it('ce que dit le texte est vrai : avec 20 % de pertes, la page arrive entière, plus tard, après des renvois', async () => {
    const { projet } = corrige(id);
    const a = noeud(projet, 'a');
    let entieres = 0;
    for (let graine = 1; graine <= 12; graine += 1) {
      await essayer(projet, async (essai) => {
        let x = graine * 7919;
        essai.sim.hasard = () => (x = (x * 48271) % 2147483647) / 2147483647;
        if ((await essai.http(a, 'http://192.168.1.20/')).statut !== 200) return;
        entieres += 1;
        const recus = essai.sim.journaux.get('a')!.flatMap((e) => (e.sens === 'recu' && e.trame.type === 'IP' && e.trame.contenu.protocole === 'TCP' ? [e.trame.contenu.contenu] : []));
        const morceaux = new Map(recus.filter((t) => t.donnees).map((t) => [t.seq, t.donnees]));
        expect([...morceaux.keys()].length).toBe(4);
      });
    }
    // Il arrive que la connexion échoue (l'indice le dit : actualiser la page), mais rarement.
    expect(entieres).toBeGreaterThanOrEqual(10);
  }, 60_000);
});

describe('Lire les messages du ping', () => {
  const id = 'messages-ping';

  it('le message cité est celui que le ping affiche, puis le DNS, puis la question', async () => {
    const projet = activite(id).depart();
    expect(await message(id, projet)).toMatch(/« Destination inaccessible ».*A a besoin d'une passerelle/);
    noeud(projet, 'a').passerelle = '192.168.1.1';
    expect(await message(id, projet)).toMatch(/« Timeout! ».*S \(site\) n'a l'adresse de sa passerelle \(192\.168\.2\.100\)/);
    noeud(projet, 's').passerelle = '192.168.2.1';
    expect(await message(id, projet)).toContain('A n’a pas de serveur DNS');
    noeud(projet, 'a').dns = '192.168.1.1';
    expect(await message(id, projet)).toContain('son serveur DNS (192.168.1.1) n’est pas l’annuaire');
    noeud(projet, 'a').dns = '192.168.1.30';
    expect(await message(id, projet)).toContain('Le réseau est réparé. Il reste à répondre');
    expect(await message(id, projet, { timeout: 'Destination inaccessible' })).toContain('le paquet n’est même pas parti');
    await accepte(id, projet, { timeout: 'Timeout!' });
  });

  it('accepte une autre adresse de routeur, si les machines la suivent', async () => {
    const { projet, reponses } = corrige(id);
    noeud(projet, 'r').cartes[1].ip = '192.168.2.100';
    noeud(projet, 's').passerelle = '192.168.2.100';
    await accepte(id, projet, reponses);
  });
});

describe('Filtrer un service', () => {
  const id = 'filtrer-service';
  const regle = (r: Partial<RegleParefeu>): RegleParefeu => ({ id: 'x', source: '', masqueSource: '', destination: '', masqueDestination: '', protocole: 'TCP', port: '', action: 'accepter', ...r });
  const avec = (config: Partial<ConfigParefeu>, machine = 'r') => {
    const projet = activite(id).depart();
    noeud(projet, machine).logiciels.parefeu = { ...PAREFEU_DEFAUT(), ...config };
    return projet;
  };

  it('règles sans pare-feu actif, tout rejeté, règle sans port, mauvais port, tout accepté, réponses filtrées, pare-feu sur S', async () => {
    expect(await message(id, avec({ regles: [regle({ port: '80' })] }))).toContain('le pare-feu n’est pas actif');
    expect(await message(id, avec({ actif: true }))).toContain('Le pare-feu rejette tout, le site aussi');
    expect(await message(id, avec({ actif: true, regles: [regle({})] }))).toContain('Une règle sans numéro de port vaut pour tous les ports');
    expect(await message(id, avec({ actif: true, regles: [regle({ port: '8080' })] }))).toContain('n’affiche plus le site : une règle doit accepter');
    expect(await message(id, avec({ actif: true, politique: 'accepter' }))).toContain('la règle par défaut accepte tout');
    expect(await message(id, avec({ actif: true, seulementConnexions: false, regles: [regle({ port: '80' })] }))).toContain('« Ne filtrer que les paquets SYN » est décoché');
    expect(await message(id, avec({ actif: true, regles: [regle({ port: '80' })] }, 's'))).toContain('P n’accède plus au service de gestion');
  });

  it('accepte : tout laisser passer sauf le port 55555, une règle limitée au réseau de la salle, un pare-feu sur S qui épargne P', async () => {
    await accepte(id, avec({ actif: true, politique: 'accepter', regles: [regle({ port: '55555', action: 'refuser' })] }));
    await accepte(id, avec({ actif: true, regles: [regle({ port: '80', source: '192.168.1.0', masqueSource: '255.255.255.0', destination: '192.168.2.10', masqueDestination: '255.255.255.255' })] }));
    await accepte(id, avec({ actif: true, regles: [regle({ port: '80' }), regle({ id: 'y', source: '192.168.2.0', masqueSource: '255.255.255.0' })] }, 's'));
  });
});

describe('Un autre chemin', () => {
  const id = 'autre-chemin';
  const route = (destination: string, passerelle: string, carte: string) => ({ destination, masque: '255.255.255.0', passerelle, interface: carte });

  it('carte de sortie oubliée, retour oublié, R4 oublié, routage automatique, ligne incomplète', async () => {
    let projet = activite(id).depart();
    noeud(projet, 'r1').routage.routes[0].passerelle = '10.0.14.4';
    expect(await message(id, projet)).toContain('sort par la carte 10.0.12.1, qui n’est pas sur cette liaison');
    noeud(projet, 'r1').routage.routes[0].interface = '10.0.14.1';
    expect(await message(id, projet)).toContain('Avec R2 éteint : R4 ne connaît aucune route vers le réseau 192.168.3.0/24');

    ({ projet } = corrige(id));
    noeud(projet, 'r3').routage.routes = activite(id).depart().noeuds.find((n) => n.id === 'r3')!.routage.routes;
    expect(await message(id, projet)).toContain('mais pas le retour : R3 ne connaît aucune route vers le réseau 192.168.1.0/24');

    projet = activite(id).depart();
    for (const r of ['r1', 'r2', 'r3', 'r4']) noeud(projet, r).routage.auto = true;
    expect(await message(id, projet)).toContain('des routes ajoutées à la main');

    ({ projet } = corrige(id));
    noeud(projet, 'r4').routage.routes.push(route('', '', '10.0.34.4'));
    expect(await message(id, projet)).toContain('Une ligne de la table de routage de R4 est incomplète');
  });

  it('accepte les anciennes routes gardées en plus des nouvelles, et des routes par défaut', async () => {
    const { projet } = corrige(id);
    noeud(projet, 'r1').routage.routes.unshift(route('192.168.3.0', '10.0.12.2', '10.0.12.1'));
    noeud(projet, 'r3').routage.routes.unshift(route('192.168.1.0', '10.0.23.2', '10.0.23.3'));
    await accepte(id, projet);

    const parDefaut = activite(id).depart();
    noeud(parDefaut, 'r1').routage.routes = [];
    noeud(parDefaut, 'r3').routage.routes = [];
    noeud(parDefaut, 'r1').passerelle = '10.0.14.4';
    noeud(parDefaut, 'r3').passerelle = '10.0.34.4';
    noeud(parDefaut, 'r4').routage.routes = [route('192.168.3.0', '10.0.34.3', '10.0.34.4'), route('192.168.1.0', '10.0.14.1', '10.0.14.4')];
    await accepte(id, parDefaut);
  });
});

describe('questions', () => {
  const nombre: Question = { id: 'n', texte: 'Combien ?', type: 'nombre' };
  const adresse: Question = { id: 'a', texte: 'Quelle adresse ?', type: 'ip' };

  it('une réponse est lue sans tenir compte des espaces, de l’unité ni du masque', () => {
    expect(lireReponse(nombre, { n: ' 04 routeurs' })).toBe('4');
    expect(lireReponse(adresse, { a: '192.168.1.10/24 ' })).toBe('192.168.1.10');
  });

  it('une réponse absente ou mal formée est signalée avec son numéro', () => {
    expect(reponseManquante([nombre, adresse], {})?.message).toContain('question 1');
    expect(reponseManquante([nombre, adresse], { n: '4' })?.message).toContain('question 2');
    expect(reponseManquante([nombre, adresse], { n: 'quatre' })?.message).toContain('écrit en chiffres');
    expect(reponseManquante([nombre, adresse], { n: '1,5' })?.message).toContain('écrit en chiffres');
    expect(reponseManquante([nombre, adresse], { n: '4', a: '192.168.1' })?.message).toContain('quatre nombres');
    expect(reponseManquante([nombre, adresse], { n: '4', a: '10.0.0.1' })).toBeNull();
  });
});

describe('reprise', () => {
  const ids = ACTIVITES.map((a) => a.id);
  it('propose l’activité en cours, la dernière commencée, puis la suivante à faire', () => {
    expect(aReprendre([], [], null, null)).toMatchObject({ activite: { id: ids[0] }, etat: 'a-faire' });
    expect(aReprendre([], ['passerelle'], 'dhcp', 'dhcp')).toMatchObject({ activite: { id: 'dhcp' }, etat: 'en-cours' });
    expect(aReprendre([ids[0]], ['passerelle'], null, 'passerelle')).toMatchObject({ activite: { id: 'passerelle' }, etat: 'commencee' });
    expect(aReprendre(['passerelle'], ['passerelle'], null, 'passerelle')).toMatchObject({ activite: { id: ids[ids.indexOf('passerelle') + 1] }, etat: 'a-faire' });
    expect(aReprendre(ids.slice(1), [], null, ids.at(-1)!)).toMatchObject({ activite: { id: ids[0] }, etat: 'a-faire' });
    expect(aReprendre(ids, [], null, null)).toBeNull();
  });
});
