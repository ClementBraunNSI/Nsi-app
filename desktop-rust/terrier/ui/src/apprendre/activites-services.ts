// Activités sur le web, les noms, le transport des données et les pannes (SNT), et sur le filtrage (Première).
// Voir activites.ts pour la liste.

import { ipValide } from '../sim/adresses';
import { lireUrl, resoudreLien } from '../sim/applis/clients';
import type { EnregistrementDns } from '../sim/applis/serveurs';
import { installerServeurWeb } from '../sim/applis/serveurs';
import * as fs from '../sim/fichiers';
import { PAREFEU_DEFAUT, type ConfigParefeu, type Noeud, type Projet } from '../sim/projet';
import type { Activite } from './activites';
import { segment } from './diagnostic';
import { essayer } from './essai';
import { Montage } from './montage';
import { ecart, estVerdict, ip, joint, lireReponse, machines, reponseManquante, reussi, type Question } from './outils';

const noeud = (projet: Projet, id: string) => projet.noeuds.find((n) => n.id === id)!;
const page = (titre: string, corps: string) =>
  `<!DOCTYPE html>\n<html lang="fr">\n<head>\n  <meta charset="utf-8">\n  <title>${titre}</title>\n</head>\n<body>\n  <h1>${titre}</h1>\n${corps}\n</body>\n</html>\n`;
const serveurWeb = (demarre = true) => ({ serveurWeb: { demarre, port: 80, hotesVirtuels: [] } });
const nomDns = (nom: string) => nom.trim().replace(/\.$/, '').toLowerCase();
const SITE = 'www.terrier.fr';

/** Enregistrements A de ce nom, dans l'ordre où le serveur DNS les lit (le premier l'emporte). */
const adressesDuNom = (serveur: Noeud, nom: string) =>
  ((serveur.logiciels.serveurDns as { enregistrements?: EnregistrementDns[] } | undefined)?.enregistrements ?? []).filter((e) => e.type === 'A' && nomDns(e.nom) === nom);

// --- Publier une page web -------------------------------------------------------------------------------------------

/** Liens de la page d'accueil (`href`), dans l'ordre. */
const liens = (html: string) => [...html.matchAll(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)].map((m) => (m[1] ?? m[2] ?? m[3] ?? '').trim());

export const publierPage: Activite = {
  id: 'publier-page',
  titre: 'Publier une page web',
  niveau: 'SNT',
  theme: 'Le web et les noms',
  notion: 'web',
  objectif: 'W n’est encore qu’un ordinateur. En faire un serveur web qui publie deux pages reliées par un lien, puis les lire depuis A.',
  etapes: [
    'En simulation, cliquer sur W, puis double-clic sur « Installation de logiciels » : installer « Serveur web », « Explorateur de fichiers » et « Éditeur de textes », puis « Appliquer les modifications ».',
    'Ouvrir « Serveur web » et cliquer sur « Démarrer » : le dossier webserver est créé, avec la page d’accueil index.html.',
    'Ouvrir l’explorateur de fichiers, le dossier webserver, puis « Nouveau fichier » : renard.html. Double-clic sur ce fichier pour écrire dedans, par exemple <h1>Le renard roux</h1> et une phrase, puis « Enregistrer ».',
    'De même, ouvrir index.html et ajouter, avant </body>, le lien <a href="renard.html">Le renard roux</a>. Enregistrer.',
    'Sur A, installer « Navigateur web », l’ouvrir, afficher 192.168.0.20 et suivre le lien.',
  ],
  indice: 'Le serveur envoie les fichiers de son dossier webserver, et seulement eux. Le nom écrit dans le lien doit être exactement celui du fichier. Après une modification, bien enregistrer, puis actualiser la page dans le navigateur.',
  depart: () => {
    const m = new Montage();
    m.zone(120, 90, 660, 400, 'Réseau 192.168.0.0/24');
    const s = m.switch('s', 'Switch', 440, 200);
    m.relier(m.poste('a', 'A', 240, 380, '192.168.0.10'), s);
    m.relier(m.poste('w', 'W', 640, 380, '192.168.0.20'), s);
    return m.projet;
  },
  async verifier(projet) {
    const n = machines(projet, { a: 'a', w: 'w' });
    if (estVerdict(n)) return n;
    const probleme = await joint(projet, n.a, ip(n.w));
    if (probleme) return ecart(probleme);
    const web = n.w.logiciels.serveurWeb as { demarre?: boolean } | undefined;
    if (!web) return ecart(n.a.logiciels.serveurWeb ? 'Le serveur web est installé sur A : c’est W qui doit publier les pages.' : 'W n’a pas de serveur web : en simulation, l’installer avec « Installation de logiciels », puis « Appliquer les modifications ».');
    if (!web.demarre) return ecart('Le serveur web de W est installé, mais arrêté : ouvrir le logiciel et cliquer sur « Démarrer ».');
    const accueil = fs.fichier(n.w.fichiers, '/webserver/index.html');
    if (!accueil) return ecart('Le dossier webserver de W n’a pas de page index.html : c’est la page envoyée quand l’adresse ne précise pas de fichier.');
    const dossier = fs.dossier(n.w.fichiers, '/webserver')!;
    const autres = dossier.enfants.filter((e) => e.type === 'fichier' && /\.html?$/i.test(e.nom) && !/^index\.html?$/i.test(e.nom));
    const base = lireUrl(`http://${ip(n.w)}/`)!;
    const cibles = liens(accueil.contenu).map((lien) => ({ lien, url: resoudreLien(base, lien) }));
    const internes = cibles.filter(({ lien, url }) => url && lien && !lien.startsWith('#') && !/^\/(index\.html?)?$/i.test(url.chemin));
    if (!autres.length && !internes.length) {
      const egare = n.w.fichiers.enfants.find((e) => e.type === 'fichier' && /\.html?$/i.test(e.nom));
      if (egare) return ecart(`${egare.nom} n’est pas dans le dossier webserver : le serveur n’envoie que les fichiers de ce dossier.`);
      return ecart('W ne publie que sa page d’accueil : créer une deuxième page, par exemple renard.html, dans le dossier webserver.');
    }
    if (!internes.length) {
      return ecart(`${autres[0].nom} existe, mais la page d’accueil n’a pas de lien vers elle : ajouter <a href="${autres[0].nom}">…</a> dans index.html, puis enregistrer.`);
    }
    return essayer(projet, async (essai) => {
      const reponse = await essai.http(n.a, `http://${ip(n.w)}/`);
      if (reponse.statut !== 200) return ecart(reponse.erreur ? `Depuis A, l’adresse ${ip(n.w)} donne : « ${reponse.erreur} ».` : `Depuis A, le serveur répond ${reponse.statut}.`);
      const essais = [];
      for (const { lien, url } of internes) essais.push({ lien, chemin: url!.chemin, statut: (await essai.http(n.a, `http://${url!.hote}${url!.chemin}`)).statut });
      const bonne = essais.find((e) => e.statut === 200 && fs.fichier(n.w.fichiers, `/webserver${decodeURIComponent(e.chemin)}`)?.contenu.trim());
      if (bonne) return reussi(`A lit les deux pages : l’accueil, puis ${bonne.lien}. Chaque clic est une demande (GET) envoyée au serveur, qui répond avec le contenu du fichier.`);
      const vide = essais.find((e) => e.statut === 200);
      if (vide) return ecart(`${vide.lien} est vide : ouvrir le fichier dans l’éditeur de textes, écrire la page, puis « Enregistrer ».`);
      const proche = autres[0] ? ` Le dossier webserver contient ${autres[0].nom} : le lien doit reprendre exactement ce nom.` : '';
      return ecart(`Le lien « ${essais[0].lien} » mène à une page que le serveur ne trouve pas (erreur 404).${proche}`);
    });
  },
  corriger(projet) {
    const w = noeud(projet, 'w');
    w.logiciels = { ...w.logiciels, ...serveurWeb(), explorateur: {}, editeur: {} };
    installerServeurWeb({ noeud: w });
    const accueil = fs.fichier(w.fichiers, '/webserver/index.html')!;
    accueil.contenu = accueil.contenu.replace('</body>', '  <a href="renard.html">Le renard roux</a>\n</body>');
    fs.ecrire(w.fichiers, '/webserver/renard.html', '<h1>Le renard roux</h1><p>Il vit dans les forêts, les champs et les villes.</p>');
    noeud(projet, 'a').logiciels.navigateur = {};
  },
};

// --- Le site change de serveur --------------------------------------------------------------------------------------

export const siteDemenage: Activite = {
  id: 'site-demenage',
  titre: 'Le site change de serveur',
  niveau: 'SNT',
  theme: 'Le web et les noms',
  notion: 'dns',
  objectif: 'Le site www.terrier.fr a été copié sur un nouveau serveur, mais les visiteurs arrivent encore sur l’ancien. Les envoyer sur le nouveau sans toucher à leurs ordinateurs.',
  etapes: [
    'En simulation, ouvrir la ligne de commande de A et taper « host www.terrier.fr » : noter l’adresse donnée par l’annuaire. À quel serveur appartient-elle ?',
    'Dans le navigateur de A, afficher http://www.terrier.fr : c’est l’ancienne page.',
    'Ouvrir le logiciel « Serveur DNS » de D, onglet « Adresse (A) » : supprimer l’enregistrement de www.terrier.fr, puis en ajouter un vers le nouveau serveur, 192.168.1.40.',
    'Sur A, refaire « host www.terrier.fr », puis actualiser la page. Vérifier aussi depuis B.',
  ],
  indice: 'Les visiteurs ne connaissent que le nom du site : c’est l’annuaire (D) qui donne l’adresse. Une seule ligne est à changer. Si l’ancien enregistrement reste au-dessus du nouveau, c’est encore lui qui répond.',
  depart: () => {
    const m = new Montage();
    m.zone(60, 90, 840, 440, 'Réseau 192.168.1.0/24');
    const s = m.switch('s', 'Switch', 480, 290);
    const visiteur = { dns: '192.168.1.30', logiciels: { navigateur: {} } };
    const a = m.poste('a', 'A', 180, 190, '192.168.1.10', visiteur);
    const b = m.poste('b', 'B', 180, 420, '192.168.1.11', { dns: '192.168.1.30', logiciels: { navigateur: {} } });
    const d = m.poste('d', 'D (DNS)', 480, 440, '192.168.1.30', { logiciels: { serveurDns: { demarre: true, recursif: false, enregistrements: [{ nom: SITE, type: 'A', valeur: '192.168.1.20' }] } } });
    const w1 = m.poste('w1', 'Ancien serveur', 780, 190, '192.168.1.20', { logiciels: serveurWeb() });
    const w2 = m.poste('w2', 'Nouveau serveur', 780, 420, '192.168.1.40', { logiciels: serveurWeb() });
    fs.ecrire(w1.fichiers, '/webserver/index.html', page('Ancien site', '  <p>Cette page vient de l’ancien serveur (192.168.1.20). Elle n’est plus mise à jour.</p>'));
    fs.ecrire(w2.fichiers, '/webserver/index.html', page('Nouveau site', '  <p>Bienvenue sur le nouveau serveur (192.168.1.40).</p>'));
    for (const machine of [a, b, d, w1, w2]) m.relier(machine, s);
    return m.projet;
  },
  async verifier(projet) {
    const n = machines(projet, { a: 'a', b: 'b', d: 'd', w1: 'w1', w2: 'w2' });
    if (estVerdict(n)) return n;
    if (ip(n.w1) !== '192.168.1.20' || ip(n.w2) !== '192.168.1.40') return ecart('Laisser leurs adresses aux deux serveurs (192.168.1.20 et 192.168.1.40) : le changement se fait dans l’annuaire, sur D.');
    const touche = [n.a, n.b].find((v) => v.dns.trim() !== '192.168.1.30');
    if (touche) return ecart(`Le serveur DNS de ${touche.nom} a été changé : les ordinateurs des visiteurs restent tels quels (serveur DNS 192.168.1.30), seul l’annuaire change.`);
    const lignes = adressesDuNom(n.d, SITE);
    const dns = n.d.logiciels.serveurDns as { demarre?: boolean } | undefined;
    if (!dns?.demarre) return ecart('Le serveur DNS de D est arrêté : plus aucun nom n’est traduit. Le redémarrer (bouton « Démarrer »).');
    if (!lignes.length) return ecart('D ne connaît plus www.terrier.fr : ajouter un enregistrement, onglet « Adresse (A) », nom www.terrier.fr, adresse 192.168.1.40.');
    const premiere = lignes[0].valeur.trim();
    if (premiere !== ip(n.w2)) {
      if (lignes.some((e) => e.valeur.trim() === ip(n.w2))) return ecart(`D a deux enregistrements pour www.terrier.fr, et c’est le premier qui répond : supprimer celui qui mène à ${premiere}.`);
      if (premiere === ip(n.w1)) return ecart('Dans l’annuaire, www.terrier.fr mène encore à 192.168.1.20, l’ancien serveur.');
      return ecart(`Dans l’annuaire, www.terrier.fr mène à ${premiere}${ipValide(premiere) ? '' : ', qui n’est pas une adresse IP'} : l’adresse du nouveau serveur est ${ip(n.w2)}.`);
    }
    return essayer(projet, async (essai) => {
      for (const visiteur of [n.a, n.b]) {
        const reponse = await essai.http(visiteur, `http://${SITE}/`);
        if (reponse.statut !== 200) return ecart(`Depuis ${visiteur.nom}, http://www.terrier.fr donne : « ${reponse.erreur ?? `erreur ${reponse.statut}`} ». Le serveur web du nouveau serveur est-il démarré ?`);
      }
      return reussi('A et B arrivent sur le nouveau serveur, sans aucun réglage de leur côté : le nom n’a pas changé, seule l’adresse inscrite dans l’annuaire est différente.');
    });
  },
  corriger(projet) {
    adressesDuNom(noeud(projet, 'd'), SITE)[0].valeur = '192.168.1.40';
  },
};

// --- Des données en segments ----------------------------------------------------------------------------------------

const FICHE_RENARD = [
  'Le renard roux est un mammifère de la famille des canidés, comme le loup et le chien. Il pèse le plus souvent entre quatre et huit kilos et mesure environ soixante-dix centimètres, sans compter la queue. Son pelage va du roux clair au brun, avec le ventre blanc et le bas des pattes noir. La queue, longue et fournie, se termine souvent par une touche blanche. En hiver, le poil devient plus épais et l’animal paraît nettement plus gros qu’en été.',
  'Il vit presque partout dans l’hémisphère nord : en forêt, dans les champs, en montagne, sur le littoral et même en ville. Cette facilité d’adaptation vient de son alimentation très variée. Les petits rongeurs, surtout les campagnols, en forment une grande part ; viennent ensuite les lapins, les oiseaux, les insectes, les vers de terre et les fruits tombés au sol. Quand la nourriture est abondante, il en cache une partie dans la terre pour la retrouver plus tard.',
  'Le terrier sert surtout à élever les petits. Le renard le creuse lui-même ou agrandit celui d’un lapin ou d’un blaireau. Plusieurs galeries relient les chambres et mènent à des sorties différentes : si l’une d’elles est bouchée, une autre reste libre. Les renardeaux naissent au printemps, le plus souvent quatre ou cinq par portée. Aveugles à la naissance, ils restent sous terre pendant leurs premières semaines, puis jouent à l’entrée avant d’apprendre à chasser.',
  'La vue du renard est bien adaptée à la nuit, et son ouïe repère une souris sous l’herbe ou sous la neige. Il s’approche alors lentement, s’immobilise, puis bondit en l’air pour retomber sur sa proie, les pattes avant en premier. Ce saut est appelé le mulotage. L’odorat lui sert à marquer son territoire et à reconnaître les autres renards. Il communique aussi par des cris variés, dont un jappement rauque qui s’entend de loin les nuits d’hiver.',
  'Longtemps chassé, le renard rend pourtant des services : une famille mange plusieurs milliers de campagnols par an, ce qui limite les dégâts dans les prairies. Il disperse aussi des graines en mangeant des fruits. En ville, il sort surtout la nuit, fouille les jardins et les parcs, et évite les passants. Il ne faut ni le nourrir ni chercher à l’approcher : un animal habitué aux humains perd sa prudence, et court alors bien plus de risques sur les routes.',
  'Ses traces ressemblent à celles d’un petit chien, en plus allongé. Dans la neige, elles forment souvent une ligne presque droite, car l’animal pose la patte arrière dans l’empreinte de la patte avant. D’autres indices trahissent son passage : une touffe de poils roux accrochée à une clôture, une coulée dans l’herbe haute, ou l’odeur forte laissée près du terrier. Il est ainsi bien plus facile de repérer les signes de sa présence que de le voir lui-même.',
  'Le renard roux a des cousins. Le renard polaire vit dans le Grand Nord : son pelage devient blanc en hiver et le protège de froids extrêmes. Le fennec, le plus petit de tous, habite le Sahara ; ses très grandes oreilles l’aident à évacuer la chaleur et à entendre ses proies sous le sable. Le renard gris d’Amérique du Nord sait même grimper aux arbres. Malgré leurs différences, ces animaux ont tous un museau fin et une queue touffue.',
  'Le renard est surtout actif au crépuscule et pendant la nuit, mais il sort aussi en plein jour là où il se sent tranquille. Il parcourt chaque nuit plusieurs kilomètres à l’intérieur de son domaine, dont la surface dépend de la nourriture disponible : quelques dizaines d’hectares en ville, plusieurs centaines en montagne. Il suit souvent les mêmes passages, le long des haies, des fossés et des lisières, où il reste à couvert.',
  'Dans la nature, un renard vit rarement plus de quelques années, alors qu’il peut dépasser dix ans en captivité. Les jeunes quittent leurs parents à l’automne et cherchent un territoire libre, parfois à plusieurs dizaines de kilomètres. C’est la période la plus dangereuse de leur vie : ils connaissent mal les lieux et traversent de nombreuses routes. Ceux qui passent l’hiver forment un couple et préparent à leur tour un terrier.',
  'Les contes lui prêtent un caractère rusé. Au Moyen Âge, le Roman de Renart raconte les tours qu’il joue au loup Ysengrin ; au dix-septième siècle, La Fontaine en fait le héros de plusieurs fables, dont « Le Corbeau et le Renard ». Le nom de l’animal vient d’ailleurs de ce roman : avant lui, le mot courant en ancien français était « goupil ». Le personnage est devenu si célèbre que son prénom a remplacé le nom de l’espèce.',
];

const QUESTIONS_SEGMENTS: Question[] = [
  { id: 'nombre', texte: 'Sans perte : en combien de segments de données W envoie-t-il la page ?', type: 'nombre' },
  { id: 'taille', texte: 'Combien d’octets de données transporte le plus grand segment ?', type: 'nombre' },
  { id: 'perte', texte: 'Avec 20 % de trames perdues, que devient la page affichée ?', type: 'choix', choix: ['Il en manque des morceaux', 'Elle arrive entière, mais plus tard', 'Elle ne s’affiche jamais'] },
];

export const segmentsTcp: Activite = {
  id: 'segments-tcp',
  titre: 'Des données en segments',
  niveau: 'SNT',
  theme: 'Fiabilité et dépannage',
  notion: 'tcp',
  objectif: 'W envoie une longue page à A. Observer comment elle est découpée, puis ce qui se passe quand le réseau perd des trames.',
  etapes: [
    'En simulation, clic droit sur A : « Afficher les échanges de données ». Ouvrir le navigateur de A et afficher 192.168.1.20.',
    'Dans les échanges de données, écrire « HTTP » dans le filtre et cocher « Toutes les couches ». Les segments de données envoyés par W ont une ligne TCP qui se termine par un nombre d’octets : les compter.',
    'En mode conception, cliquer sur le câble entre W et le switch, et régler « Trames perdues (%) » à 20.',
    'En simulation, curseur de vitesse au maximum, faire « ping 192.168.1.20 » depuis A : des réponses manquent. Afficher de nouveau la page, puis chercher dans les échanges de données (filtre « TCP ») un segment envoyé deux fois, avec le même numéro SEQ.',
  ],
  indice: 'La première ligne HTTP est la demande de A (GET) : elle ne fait pas partie de la page. TCP attend un accusé de réception (ACK) pour chaque segment ; sans réponse au bout de 3 secondes simulées, il le renvoie. Si la connexion échoue, actualiser la page.',
  questions: QUESTIONS_SEGMENTS,
  depart: () => {
    const m = new Montage();
    m.zone(120, 90, 660, 400, 'Réseau 192.168.1.0/24');
    const s = m.switch('s', 'Switch', 440, 200);
    const a = m.poste('a', 'A', 240, 380, '192.168.1.10', { logiciels: { navigateur: {} } });
    const w = m.poste('w', 'W (web)', 640, 380, '192.168.1.20', { logiciels: serveurWeb() });
    fs.ecrire(w.fichiers, '/webserver/index.html', page('Le renard roux', FICHE_RENARD.map((p) => `  <p>${p}</p>`).join('\n')));
    m.relier(a, s);
    m.relier(w, s);
    return m.projet;
  },
  async verifier(projet, reponses = {}) {
    const n = machines(projet, { a: 'a', w: 'w' });
    if (estVerdict(n)) return n;
    // Mesure sans perte, sur une copie : le découpage ne dépend que de la page.
    const sansPerte = JSON.parse(JSON.stringify(projet)) as Projet;
    for (const c of sansPerte.cables) c.perte = 0;
    const probleme = await joint(sansPerte, n.a, ip(n.w));
    if (probleme) return ecart(probleme);
    const tailles = await essayer(sansPerte, async (essai) => {
      const reponse = await essai.http(n.a, `http://${ip(n.w)}/`);
      if (reponse.statut !== 200) return null;
      return (essai.sim.journaux.get('a') ?? []).flatMap((e) =>
        e.sens === 'recu' && e.trame.type === 'IP' && e.trame.contenu.protocole === 'TCP' && e.trame.contenu.contenu.donnees ? [e.trame.contenu.contenu.donnees.length] : [],
      );
    });
    if (!tailles) return ecart('Le serveur web de W n’envoie plus la page : est-il démarré, et index.html est-il toujours dans son dossier webserver ?');
    const [premiere, deuxieme] = QUESTIONS_SEGMENTS;
    const vide = reponseManquante([premiere, deuxieme], reponses);
    if (vide) return vide;
    const nombre = Number(lireReponse(premiere, reponses));
    if (nombre !== tailles.length) {
      if (nombre === tailles.length + 1) return ecart('Question 1 : la ligne « GET / HTTP/1.1 » est la demande envoyée par A. Ne compter que les segments envoyés par W.');
      if (nombre > tailles.length) return ecart('Question 1 : ne compter que les segments envoyés par W qui portent des données (« … octets »). Les accusés de réception (ACK) n’en portent pas, et un segment renvoyé ne compte qu’une fois.');
      return ecart('Question 1 : il manque des segments. Faire défiler toute la liste, filtre « HTTP » et « Toutes les couches » coché, avec 0 % de trames perdues.');
    }
    const plusGrand = Math.max(...tailles);
    if (Number(lireReponse(deuxieme, reponses)) !== plusGrand) {
      return ecart('Question 2 : lire la fin des lignes TCP envoyées par W (« … octets ») et garder le plus grand nombre. SEQ et ACK sont des numéros, pas des tailles.');
    }
    const abimes = projet.cables.filter((c) => (c.perte ?? 0) > 0);
    if (!abimes.length) return ecart('Le découpage est bon. Reste à dégrader le réseau : en mode conception, cliquer sur le câble entre W et le switch et régler « Trames perdues (%) » à 20.');
    const trop = abimes.find((c) => (c.perte ?? 0) > 50);
    if (trop) return ecart(`${trop.perte} % de trames perdues, c’est trop : après cinq envois sans réponse, TCP abandonne aussi. Régler la perte à 20 %.`);
    const reste = reponseManquante([QUESTIONS_SEGMENTS[2]], reponses);
    if (reste) return ecart(`Il reste à répondre à la question 3 : « ${QUESTIONS_SEGMENTS[2].texte} »`);
    const perte = lireReponse(QUESTIONS_SEGMENTS[2], reponses);
    if (perte === QUESTIONS_SEGMENTS[2].choix![0]) return ecart('Question 3 : la page est complète. Comparer la fin du texte avec et sans perte, et chercher dans les échanges de données les segments renvoyés.');
    if (perte === QUESTIONS_SEGMENTS[2].choix![2]) return ecart('Question 3 : patienter, curseur de vitesse au maximum. Chaque segment perdu est renvoyé au bout de 3 secondes simulées. Si la connexion échoue, actualiser la page.');
    return reussi(`La page voyage en ${tailles.length} segments de ${plusGrand} octets au plus. TCP renvoie ceux qui se perdent : tout arrive, mais rien ne garantit en combien de temps. Le ping, lui, n’est pas renvoyé.`);
  },
  corriger(projet) {
    projet.cables.find((c) => c.id === 'w-s')!.perte = 20;
    return { nombre: '4', taille: '1460', perte: QUESTIONS_SEGMENTS[2].choix![1] };
  },
};

// --- Lire les messages du ping --------------------------------------------------------------------------------------

const QUESTIONS_PING: Question[] = [
  { id: 'timeout', texte: 'Quel message s’affiche quand le paquet est parti, mais qu’aucune réponse ne revient ?', type: 'choix', choix: ['Destination inaccessible', 'Timeout!', 'Nom d’hôte non résolu'] },
];

export const messagesPing: Activite = {
  id: 'messages-ping',
  titre: 'Lire les messages du ping',
  niveau: 'SNT',
  theme: 'Fiabilité et dépannage',
  notion: 'ping',
  objectif: 'A n’arrive pas à joindre le site www.terrier.fr, sur la machine S. Il y a trois erreurs de réglage : les trouver une par une, d’après les messages du ping.',
  etapes: [
    'En simulation, depuis A : « ping 192.168.2.10 » (l’adresse de S). Le message « Destination inaccessible » arrive aussitôt : A ne sait pas à qui confier ce paquet. En mode conception, régler ce qui manque sur A.',
    'Refaire le ping : « Timeout! ». Le paquet part et arrive, mais la réponse ne revient pas. Chercher l’erreur sur S : à qui confie-t-elle sa réponse ?',
    'Quand S répond, faire « ping www.terrier.fr » : « Nom d’hôte non résolu ». A ne connaît pas l’annuaire, D (192.168.1.30). Le régler sur A.',
    'Refaire « ping www.terrier.fr » : quatre réponses.',
  ],
  indice: 'Passerelle de A : l’adresse du routeur dans son réseau, 192.168.1.1. Passerelle de S : 192.168.2.1. Serveur DNS de A : 192.168.1.30. Une seule valeur est à changer à chaque étape.',
  questions: QUESTIONS_PING,
  depart: () => {
    const m = new Montage();
    m.zone(40, 90, 420, 420, 'Réseau 192.168.1.0/24', '#dbeafe');
    m.zone(680, 90, 300, 420, 'Réseau 192.168.2.0/24', '#dcfce7');
    const s1 = m.switch('s1', 'Switch 1', 300, 220);
    const s2 = m.switch('s2', 'Switch 2', 800, 220);
    const r = m.routeur('r', 'Routeur', 570, 220, ['192.168.1.1', '192.168.2.1']);
    const a = m.poste('a', 'A', 140, 400, '192.168.1.10', { logiciels: { navigateur: {} } });
    const d = m.poste('d', 'D (DNS)', 340, 420, '192.168.1.30', {
      passerelle: '192.168.1.1',
      logiciels: { serveurDns: { demarre: true, recursif: false, enregistrements: [{ nom: SITE, type: 'A', valeur: '192.168.2.10' }] } },
    });
    const s = m.poste('s', 'S (site)', 800, 420, '192.168.2.10', { passerelle: '192.168.2.100', logiciels: serveurWeb() });
    fs.ecrire(s.fichiers, '/webserver/index.html', page('Le terrier', '  <p>Le site www.terrier.fr répond.</p>'));
    m.relier(a, s1);
    m.relier(d, s1);
    m.relier(r, s1, { carteA: 0 });
    m.relier(r, s2, { carteA: 1 });
    m.relier(s, s2);
    return m.projet;
  },
  async verifier(projet, reponses = {}) {
    const n = machines(projet, { a: 'a', d: 'd', s: 's', r: 'r' });
    if (estVerdict(n)) return n;
    if (ip(n.s) !== '192.168.2.10' || ip(n.a) !== '192.168.1.10') return ecart('Les adresses de A (192.168.1.10) et de S (192.168.2.10) sont justes : les remettre. Les erreurs sont dans les passerelles et le serveur DNS.');
    const probleme = await joint(projet, n.a, ip(n.s));
    if (probleme) {
      // Le ping de l'élève dit lequel des deux messages il voit ; le diagnostic explique pourquoi.
      const vu = await essayer(projet, (essai) => essai.commande(n.a, `ping ${ip(n.s)}`));
      return ecart(`Le ping de A vers S affiche « ${/inaccessible/.test(vu) ? 'Destination inaccessible' : 'Timeout!'} ». ${probleme}`);
    }
    const dns = n.a.dns.trim();
    const resolution = await essayer(projet, (essai) => essai.resoudre(n.a, SITE));
    if (!resolution.adresse) {
      if (!dns) return ecart('A joint S par son adresse, mais « ping www.terrier.fr » affiche « Nom d’hôte non résolu » : A n’a pas de serveur DNS. L’annuaire est D (192.168.1.30).');
      if (dns !== ip(n.d)) return ecart(`A joint S par son adresse, mais son serveur DNS (${dns}) n’est pas l’annuaire : c’est D, ${ip(n.d)}.`);
      return ecart('A connaît l’annuaire, mais D ne traduit pas www.terrier.fr : son serveur DNS est-il démarré, avec l’enregistrement www.terrier.fr → 192.168.2.10 ?');
    }
    if (resolution.adresse !== ip(n.s)) return ecart(`D traduit www.terrier.fr en ${resolution.adresse}, alors que l’adresse de S est ${ip(n.s)}.`);
    const vide = reponseManquante(QUESTIONS_PING, reponses);
    if (vide) return ecart(`Le réseau est réparé. ${vide.message}`);
    const reponse = lireReponse(QUESTIONS_PING[0], reponses);
    if (reponse === QUESTIONS_PING[0].choix![0]) return ecart('Le réseau est réparé, mais pas la réponse : avec « Destination inaccessible », le paquet n’est même pas parti, faute de passerelle.');
    if (reponse === QUESTIONS_PING[0].choix![2]) return ecart('Le réseau est réparé, mais pas la réponse : « Nom d’hôte non résolu » veut dire que l’adresse IP n’a pas été trouvée. Aucun ping n’est parti.');
    return reussi('Réseau réparé. Chaque message désigne un endroit : « Destination inaccessible », le départ ; « Timeout! », le chemin ou le retour ; « Nom d’hôte non résolu », l’annuaire.');
  },
  corriger(projet) {
    Object.assign(noeud(projet, 'a'), { passerelle: '192.168.1.1', dns: '192.168.1.30' });
    noeud(projet, 's').passerelle = '192.168.2.1';
    return { timeout: 'Timeout!' };
  },
};

// --- Filtrer un service (Première) ----------------------------------------------------------------------------------

const PORT_GESTION = 55555;

export const filtrerService: Activite = {
  id: 'filtrer-service',
  titre: 'Filtrer un service',
  niveau: 'Première',
  theme: 'Adresses et services',
  notion: 'parefeu',
  objectif: 'Le serveur S propose un site web (port 80) et un service de gestion (port 55555). Depuis la salle, seul le site doit rester accessible ; le poste P garde l’accès aux deux.',
  etapes: [
    'En simulation, sur A : le navigateur affiche 192.168.2.10, et le client générique se connecte à 192.168.2.10, port 55555. Rien n’est filtré.',
    'En mode conception, cliquer sur le routeur : « Configurer le pare-feu », cocher « Activer le pare-feu ». Tout ce qui traverse le routeur suit maintenant la règle par défaut : rejeter.',
    'Onglet « Règles du pare-feu » : ajouter une règle qui accepte le protocole TCP vers le port 80.',
    'En simulation, vérifier depuis A : le site s’affiche, la connexion au port 55555 échoue. Depuis P, elle réussit toujours. Le journal du pare-feu (clic sur le routeur) montre les paquets rejetés.',
  ],
  indice: 'Un port désigne un service sur la machine : 80 pour le web, 55555 ici pour la gestion. Les règles se lisent de haut en bas, la première qui convient décide. Une connexion de P à S ne traverse pas le routeur : elle n’est pas filtrée.',
  depart: () => {
    const m = new Montage();
    m.zone(40, 90, 400, 420, 'Salle : réseau 192.168.1.0/24', '#dbeafe');
    m.zone(640, 90, 380, 420, 'Serveurs : réseau 192.168.2.0/24', '#dcfce7');
    const s1 = m.switch('s1', 'Switch 1', 300, 220);
    const s2 = m.switch('s2', 'Switch 2', 760, 220);
    const r = m.routeur('r', 'Routeur', 540, 220, ['192.168.1.1', '192.168.2.1']);
    const client = () => ({ navigateur: {}, client: { adresse: '192.168.2.10', port: PORT_GESTION } });
    const a = m.poste('a', 'A', 140, 400, '192.168.1.10', { passerelle: '192.168.1.1', logiciels: client() });
    const b = m.poste('b', 'B', 330, 420, '192.168.1.11', { passerelle: '192.168.1.1', logiciels: client() });
    const s = m.poste('s', 'S', 740, 420, '192.168.2.10', { passerelle: '192.168.2.1', logiciels: { ...serveurWeb(), serveurEcho: { demarre: true, port: PORT_GESTION } } });
    const p = m.poste('p', 'P', 930, 400, '192.168.2.20', { passerelle: '192.168.2.1', logiciels: client() });
    installerServeurWeb({ noeud: s });
    m.relier(a, s1);
    m.relier(b, s1);
    m.relier(r, s1, { carteA: 0 });
    m.relier(r, s2, { carteA: 1 });
    m.relier(s, s2);
    m.relier(p, s2);
    return m.projet;
  },
  async verifier(projet) {
    const n = machines(projet, { a: 'a', b: 'b', p: 'p', s: 's', r: 'r' });
    if (estVerdict(n)) return n;
    const S = ip(n.s);
    if (!segment(projet, 'p', n.p.cartes[0].id).has(`s/${n.s.cartes[0].id}`)) return ecart('P doit rester relié au même switch que S : « Recommencer » remet le réseau de départ.');
    const pareFeu = (machine: Noeud) => ({ ...PAREFEU_DEFAUT(), ...(machine.logiciels.parefeu as Partial<ConfigParefeu> | undefined) });
    const config = pareFeu(n.r);
    const actif = config.actif || (Boolean(n.s.logiciels.parefeu) && pareFeu(n.s).actif);
    return essayer(projet, async (essai) => {
      const resultats = [];
      for (const poste of [n.a, n.b]) resultats.push({ poste, web: (await essai.http(poste, `http://${S}/`)).statut === 200, gestion: await essai.tcp(poste, S, PORT_GESTION) });
      const depuisP = { web: (await essai.http(n.p, `http://${S}/`)).statut === 200, gestion: await essai.tcp(n.p, S, PORT_GESTION) };
      const ouvert = resultats.find((x) => x.gestion);
      const ferme = resultats.find((x) => !x.web);
      if (!depuisP.gestion || !depuisP.web) {
        return ecart(`P n’accède plus ${depuisP.web ? 'au service de gestion' : 'au site'} de S : le filtrage ne doit concerner que la salle. ${actif && !config.actif ? 'Un pare-feu sur S filtre aussi P : le placer plutôt sur le routeur.' : 'Les services de S sont-ils toujours démarrés ?'}`);
      }
      if (ferme) {
        if (!actif) return ecart(`${ferme.poste.nom} n’affiche plus le site, alors qu’aucun pare-feu n’est actif : vérifier les passerelles et les câbles.`);
        if (config.actif && !config.regles.length && config.politique === 'refuser') return ecart('Le pare-feu rejette tout, le site aussi : ajouter une règle qui accepte le protocole TCP vers le port 80.');
        if (config.actif && !config.seulementConnexions) return ecart(`${ferme.poste.nom} n’affiche plus le site. « Ne filtrer que les paquets SYN » est décoché : les réponses du serveur sont filtrées à leur tour. Le cocher.`);
        return ecart(`${ferme.poste.nom} n’affiche plus le site : une règle doit accepter le protocole TCP vers le port 80, au-dessus de toute règle qui le rejette. Le port, le protocole ou une adresse de la règle ne convient pas.`);
      }
      if (ouvert) {
        if (!actif) return ecart(config.regles.length ? 'Les règles sont écrites, mais le pare-feu n’est pas actif : cocher « Activer le pare-feu » dans l’onglet « Général ».' : `${ouvert.poste.nom} se connecte encore au port ${PORT_GESTION} : le pare-feu du routeur n’est pas activé.`);
        if (config.interfaces.length) return ecart(`${ouvert.poste.nom} se connecte encore au port ${PORT_GESTION} : le pare-feu ne surveille pas la carte du routeur reliée à la salle (onglet « Interfaces réseau »).`);
        if (config.politique === 'accepter') return ecart(`${ouvert.poste.nom} se connecte encore au port ${PORT_GESTION} : la règle par défaut accepte tout. La régler sur « rejeter », ou ajouter une règle qui rejette ce port.`);
        return ecart(`${ouvert.poste.nom} se connecte encore au port ${PORT_GESTION} : une règle l’accepte. Une règle sans numéro de port vaut pour tous les ports : préciser le port 80.`);
      }
      return reussi(`Depuis la salle, le port 80 passe et le port ${PORT_GESTION} est bloqué ; P garde l’accès aux deux, car ses paquets ne traversent pas le routeur.`);
    });
  },
  corriger(projet) {
    noeud(projet, 'r').logiciels.parefeu = {
      ...PAREFEU_DEFAUT(),
      actif: true,
      regles: [{ id: 'web', source: '', masqueSource: '', destination: '', masqueDestination: '', protocole: 'TCP', port: '80', action: 'accepter' }],
    };
  },
};
