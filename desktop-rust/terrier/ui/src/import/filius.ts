// Import d'un projet Filius (.fls) : machines et leur position, cartes réseau, câbles, Wi-Fi, DHCP, routes,
// redirections de ports, logiciels installés et leurs réglages, fichiers de chaque machine, notes du mode
// documentation. Ce qui n'a pas d'équivalent est signalé dans `avertissements`.

import { strFromU8, unzipSync } from 'fflate';
import { masqueValide } from '../sim/adresses';
import * as fs from '../sim/fichiers';
import {
  DHCP_DEFAUT,
  NOMS_TYPES,
  PAREFEU_DEFAUT,
  nouvelId,
  projetVide,
  type Annotation,
  type Carte,
  type ConfigParefeu,
  type Dossier,
  type IdLogiciel,
  type Noeud,
  type Projet,
  type RegleParefeu,
  type TypeNoeud,
} from '../sim/projet';
import { decoderXmlEncoder, ObjetJava, type Valeur } from './javabeans';

const TYPES: Record<string, TypeNoeud> = {
  Rechner: 'ordinateur',
  Notebook: 'portable',
  Switch: 'switch',
  Vermittlungsrechner: 'routeur',
  Gateway: 'domestique',
  Modem: 'modem',
};

const LOGICIELS: Record<string, IdLogiciel> = {
  'filius.software.lokal.Terminal': 'terminal',
  'filius.software.lokal.FileExplorer': 'explorateur',
  'filius.software.lokal.TextEditor': 'editeur',
  'filius.software.lokal.ImageViewer': 'images',
  'filius.software.firewall.Firewall': 'parefeu',
  'filius.software.dns.DNSServer': 'serveurDns',
  'filius.software.clientserver.ServerBaustein': 'serveurEcho',
  'filius.software.clientserver.EchoServer': 'serveurEcho',
  'filius.software.clientserver.ClientBaustein': 'client',
  'filius.software.www.WebServer': 'serveurWeb',
  'filius.software.www.WebBrowser': 'navigateur',
  'filius.software.email.EmailServer': 'serveurMail',
  'filius.software.email.EmailAnwendung': 'clientMail',
  'filius.software.dateiaustausch.PeerToPeerAnwendung': 'pairAPair',
  'filius.software.dateiaustausch.Gnutella': 'pairAPair',
};

const IMAGES = new Set(['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp']);

export type Import = { projet: Projet; avertissements: string[]; version: string };

const obj = (v: Valeur | undefined): ObjetJava | null => (v instanceof ObjetJava ? v : null);
const txt = (v: Valeur | undefined, defaut = ''): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : defaut);
const num = (v: Valeur | undefined, defaut: number): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() && !Number.isNaN(Number(v)) ? Number(v) : defaut);
/** Booléen écrit : vrai, sauf `false` explicite (XMLEncoder n'écrit pas les valeurs par défaut, donc `false`). */
const vrai = (v: Valeur | undefined): boolean => v === true || v instanceof ObjetJava;
const nomCourt = (classe: string) => classe.split('.').pop() ?? classe;

/** Rectangle (x, y, largeur, hauteur) écrit par argument du constructeur ou champ par champ. */
function rectangle(v: Valeur | undefined): { x: number; y: number; l: number; h: number } | null {
  const r = obj(v);
  if (!r) return null;
  if (r.arguments.length >= 4) return { x: num(r.arguments[0], 0), y: num(r.arguments[1], 0), l: num(r.arguments[2], 0), h: num(r.arguments[3], 0) };
  return { x: num(r.get('x'), 0), y: num(r.get('y'), 0), l: num(r.get('width'), 0), h: num(r.get('height'), 0) };
}

function couleur(v: Valeur | undefined, defaut: string): string {
  const c = obj(v);
  if (!c || c.arguments.length < 3) return defaut;
  const [r, g, b] = c.arguments.map((x) => Math.max(0, Math.min(255, num(x, 0))));
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

/** Arborescence de fichiers (DefaultMutableTreeNode : dossier = texte, fichier = Datei). */
function fichiers(racine: ObjetJava | null): Dossier {
  const dossier: Dossier = { type: 'dossier', nom: '', enfants: [] };
  const parcourir = (noeud: ObjetJava, cible: Dossier) => {
    for (const enfant of noeud.elements) {
      const e = obj(enfant);
      if (!e) continue;
      const contenu = e.get('userObject');
      if (typeof contenu === 'string') {
        const sous: Dossier = { type: 'dossier', nom: contenu, enfants: [] };
        cible.enfants.push(sous);
        parcourir(e, sous);
      } else if (contenu instanceof ObjetJava) {
        const nom = txt(contenu.get('name'), 'fichier');
        const type = txt(contenu.get('dateiTyp')).toLowerCase();
        const extension = nom.split('.').pop()?.toLowerCase() ?? '';
        const binaire = IMAGES.has(type) || IMAGES.has(extension);
        const brut = txt(contenu.get('dateiInhalt'));
        cible.enfants.push({ type: 'fichier', nom, contenu: binaire ? brut.replace(/\s+/g, '') : brut, binaire: binaire || undefined });
      }
    }
  };
  if (racine) parcourir(racine, dossier);
  return dossier;
}

function regleParefeu(r: ObjetJava): RegleParefeu {
  const a = r.arguments;
  const champ = (nom: string, i: number) => r.get(nom) ?? a[i];
  const protocole = num(champ('protocol', 5), 6);
  const port = num(champ('port', 4), -1);
  return {
    id: nouvelId('r'),
    source: txt(champ('srcIP', 0)),
    masqueSource: txt(champ('srcMask', 1)),
    destination: txt(champ('destIP', 2)),
    masqueDestination: txt(champ('destMask', 3)),
    protocole: protocole === 17 ? 'UDP' : protocole === -1 ? 'tous' : 'TCP',
    port: port < 0 ? '' : String(port),
    action: num(champ('action', 6), 0) === 1 ? 'accepter' : 'refuser',
  };
}

function parefeu(app: ObjetJava): ConfigParefeu {
  const config = PAREFEU_DEFAUT();
  config.actif = vrai(app.get('activated'));
  config.politique = num(app.get('defaultPolicy'), 0) === 1 ? 'accepter' : 'refuser';
  config.bloquerIcmp = vrai(app.get('dropICMP'));
  if (app.get('filterSYNSegmentsOnly') === false || app.get('allowRelatedPackets') === false) config.seulementConnexions = false;
  if (app.get('filterUdp') === false) config.filtrerUdp = false;
  const regles = obj(app.get('ruleset'));
  for (const r of regles?.elements ?? []) if (r instanceof ObjetJava) config.regles.push(regleParefeu(r));
  return config;
}

/** Enregistrements DNS du fichier /dns/hosts : « nom TYPE ttl valeur ». */
function enregistrementsDns(racine: Dossier) {
  const fichier = fs.fichier(racine, '/dns/hosts');
  const enregistrements: Array<{ nom: string; type: 'A' | 'MX' | 'NS'; valeur: string }> = [];
  for (const ligne of fichier?.contenu.split('\n') ?? []) {
    const [nom, type, , valeur] = ligne.trim().split(/\s+/);
    if (!nom || !valeur || !['A', 'MX', 'NS'].includes(type)) continue;
    enregistrements.push({ nom: nom.replace(/\.$/, '') || '.', type: type as 'A' | 'MX' | 'NS', valeur: valeur.replace(/\.$/, '') });
  }
  return enregistrements;
}

/** Hôtes virtuels du serveur web : /www.conf/vhosts, une ligne nom, une ligne dossier. */
function hotesVirtuels(racine: Dossier) {
  const lignes = (fs.fichier(racine, '/www.conf/vhosts')?.contenu ?? '').split('\n').map((l) => l.trim());
  const resultat: Array<{ nom: string; dossier: string }> = [];
  for (let i = 0; i + 1 < lignes.length; i += 2) if (lignes[i] && lignes[i + 1]) resultat.push({ nom: lignes[i], dossier: `/webserver/${lignes[i + 1]}` });
  return resultat;
}

export function importerFls(octets: Uint8Array): Import {
  let fichiersZip: Record<string, Uint8Array>;
  try {
    fichiersZip = unzipSync(octets);
  } catch {
    throw new Error("Ce fichier n'est pas un projet Filius (.fls) lisible.");
  }
  const entree = Object.keys(fichiersZip).find((nom) => nom.endsWith('konfiguration.xml'));
  if (!entree) throw new Error('Projet Filius incomplet : konfiguration.xml est absent.');
  return importerXmlFilius(strFromU8(fichiersZip[entree]));
}

export function importerXmlFilius(xml: string): Import {
  const objets = decoderXmlEncoder(xml);
  const avertissements: string[] = [];
  const version = typeof objets[0] === 'string' ? objets[0].replace(/^Filius version:\s*/, '') : 'ancienne';
  const listes = objets.filter((o): o is ObjetJava => o instanceof ObjetJava);
  const [elementsNoeuds, elementsCables, elementsNotes] = listes;
  const projet = projetVide();
  const parPort = new Map<ObjetJava, { noeud: Noeud; carte: Carte }>();
  const parItem = new Map<ObjetJava, Noeud>();
  const portsSwitch = new Map<Noeud, ObjetJava[]>();
  const ssidPostes = new Map<Noeud, string>();
  const sansFil = new Set<string>();
  const macs = new Set<string>();
  const carte = (ip: string, masque: string, mac: string): Carte => {
    let adresse = mac.toUpperCase();
    while (!adresse || macs.has(adresse)) adresse = Array.from({ length: 6 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(':').toUpperCase();
    macs.add(adresse);
    return { id: nouvelId('c'), mac: adresse, ip, masque };
  };

  for (const element of elementsNoeuds?.elements ?? []) {
    const item = obj(element);
    const knoten = obj(item?.get('knoten'));
    if (!item || !knoten) continue;
    const classe = nomCourt(knoten.classe);
    const type = TYPES[classe];
    if (!type) {
      avertissements.push(`Composant inconnu ignoré : ${classe}.`);
      continue;
    }
    const etiquette = obj(item.get('imageLabel'));
    const cadre = rectangle(etiquette?.get('bounds')) ?? { x: 100, y: 100, l: 80, h: 90 };
    const os = obj(knoten.get('systemSoftware'));
    const noeud: Noeud = {
      id: nouvelId('n'),
      type,
      nom: txt(knoten.get('name')) || txt(etiquette?.get('text')) || NOMS_TYPES[type],
      x: Math.round(cadre.x + cadre.l / 2),
      y: Math.round(cadre.y + 34),
      cartes: [],
      passerelle: '',
      dns: '',
      dhcp: vrai(os?.get('DHCPKonfiguration')),
      ipCommeNom: vrai(knoten.get('useIPAsName')),
      macCommeNom: vrai(knoten.get('useMACAsName')),
      routageActif: type === 'routeur' || type === 'domestique' || vrai(os?.get('ipForwardingEnabled')),
      sansFil: false,
      ssid: '',
      serveurDhcp: null,
      routage: { auto: vrai(os?.get('ripEnabled')), routes: [] },
      logiciels: {},
      fichiers: fichiers(obj(obj(os?.get('dateisystem'))?.get('arbeitsVerzeichnis'))),
    };
    // Cartes réseau (ordinateur, portable, routeurs) ; adresses par défaut de Filius quand rien n'est écrit.
    const interfaces = obj(knoten.get('netzwerkInterfaces'))?.elements ?? [];
    interfaces.forEach((v, i) => {
      const nic = obj(v);
      if (!nic) return;
      const wan = type === 'domestique' && i === 0;
      const c = carte(txt(nic.get('ip'), wan ? '42.0.0.10' : '192.168.0.10'), txt(nic.get('subnetzMaske'), wan ? '255.0.0.0' : '255.255.255.0'), txt(nic.get('mac')));
      noeud.cartes.push(c);
      const port = obj(nic.get('port'));
      if (port) parPort.set(port, { noeud, carte: c });
      if (vrai(nic.get('wireless'))) sansFil.add(c.id);
      if (i === 0) {
        noeud.passerelle = txt(nic.get('gateway'));
        noeud.dns = txt(nic.get('dns'));
      }
    });
    if ((type === 'ordinateur' || type === 'portable') && noeud.cartes.length === 0) noeud.cartes.push(carte('192.168.0.10', '255.255.255.0', ''));
    if (type === 'routeur') {
      for (const ligne of obj(obj(os?.get('weiterleitungstabelle'))?.get('manuelleTabelle'))?.elements ?? []) {
        if (Array.isArray(ligne) && ligne.length >= 4) {
          noeud.routage.routes.push({ destination: txt(ligne[0]), masque: txt(ligne[1]), passerelle: txt(ligne[2]), interface: txt(ligne[3]) });
        }
      }
    }
    if (type === 'domestique') {
      noeud.redirections = [];
      for (const ligne of obj(os?.get('staticNAT'))?.elements ?? []) {
        if (Array.isArray(ligne) && ligne.length >= 4) {
          noeud.redirections.push({ protocole: txt(ligne[0]).toUpperCase() === 'UDP' ? 'UDP' : 'TCP', portExterne: txt(ligne[1]), ipLocale: txt(ligne[2]), portLocal: txt(ligne[3]) });
        }
      }
    }
    if (type === 'switch' || type === 'modem') {
      portsSwitch.set(noeud, (obj(knoten.get('anschluesse'))?.elements ?? []).filter((p): p is ObjetJava => p instanceof ObjetJava));
    }
    if (type === 'switch') {
      noeud.nuage = vrai(knoten.get('cloud'));
      const ssid = txt(os?.get('SSID'));
      noeud.ssid = ssid === '[ausgeschaltet]' || ssid === '[désactivé]' ? '' : ssid;
      noeud.retention = Math.round(num(os?.get('retentionTime'), 300_000) / 1000);
    }
    if (type === 'modem') {
      noeud.modem = { mode: num(os?.get('mode'), 0) === 1 ? 'serveur' : 'client', adresse: txt(os?.get('ipAdresse'), '127.0.0.1').replace('localhost', '127.0.0.1'), port: num(os?.get('port'), 12345) };
    }
    const ssidPoste = txt(os?.get('ssid'));
    if (ssidPoste && (type === 'ordinateur' || type === 'portable')) ssidPostes.set(noeud, ssidPoste);
    // Serveur DHCP.
    const dhcp = obj(os?.get('DHCPServer'));
    if (dhcp && (vrai(dhcp.get('aktiv')) || dhcp.get('untergrenze') !== undefined)) {
      const ipServeur = noeud.cartes[type === 'domestique' ? 1 : 0]?.ip ?? '192.168.0.10';
      const defaut = DHCP_DEFAUT(ipServeur);
      noeud.serveurDhcp = {
        actif: vrai(dhcp.get('aktiv')),
        debut: txt(dhcp.get('untergrenze'), '0.0.0.0'),
        fin: txt(dhcp.get('obergrenze'), '0.0.0.0'),
        manuel: vrai(dhcp.get('ownSettings')),
        passerelle: txt(dhcp.get('gatewayip'), defaut.passerelle),
        dns: txt(dhcp.get('dnsserverip'), defaut.dns),
        statiques: (obj(dhcp.get('staticAssignedAddresses'))?.elements ?? [])
          .map((e) => txt(e).trim().split(/\s+/))
          .filter((p) => p.length === 2)
          .map(([mac, ip]) => ({ mac: mac.toUpperCase(), ip })),
      };
    }
    // Logiciels installés.
    for (const [cle, valeur] of obj(os?.get('installierteAnwendungen'))?.table ?? []) {
      const app = obj(valeur);
      const classeApp = typeof cle === 'string' ? cle : (app?.classe ?? '');
      const id = LOGICIELS[classeApp];
      if (!id || !app) {
        avertissements.push(`${noeud.nom} : logiciel non repris (${nomCourt(classeApp)}).`);
        continue;
      }
      const demarre = vrai(app.get('aktiv'));
      switch (id) {
        case 'parefeu':
          noeud.logiciels.parefeu = parefeu(app);
          break;
        case 'serveurDns':
          noeud.logiciels.serveurDns = { demarre, recursif: vrai(app.get('recursiveResolutionEnabled')), enregistrements: enregistrementsDns(noeud.fichiers) };
          break;
        case 'serveurEcho':
          noeud.logiciels.serveurEcho = { demarre, port: num(app.get('port'), 55555) };
          break;
        case 'serveurWeb':
          noeud.logiciels.serveurWeb = { demarre, port: 80, hotesVirtuels: vrai(app.get('useVHost')) ? hotesVirtuels(noeud.fichiers) : [] };
          break;
        case 'serveurMail':
          noeud.logiciels.serveurMail = {
            demarre,
            domaine: txt(app.get('mailDomain'), 'filius.de'),
            comptes: (obj(app.get('listeBenutzerkonten'))?.elements ?? []).filter((k): k is ObjetJava => k instanceof ObjetJava).map((k) => ({
              utilisateur: txt(k.get('benutzername')),
              motDePasse: txt(k.get('passwort')),
              nomComplet: `${txt(k.get('vorname'))} ${txt(k.get('nachname'))}`.trim(),
              boite: [],
            })),
          };
          break;
        case 'clientMail': {
          const comptes = new Map<string, Record<string, unknown>>();
          for (const [, k] of obj(app.get('kontoListe'))?.table ?? []) {
            if (!(k instanceof ObjetJava)) continue;
            const adresse = txt(k.get('emailAdresse'));
            comptes.set(adresse, {
              nom: `${txt(k.get('vorname'))} ${txt(k.get('nachname'))}`.trim(),
              adresse,
              serveurPop3: txt(k.get('pop3server')),
              portPop3: num(k.get('pop3port'), 110),
              serveurSmtp: txt(k.get('smtpserver')),
              portSmtp: num(k.get('smtpport'), 25),
              utilisateur: txt(k.get('benutzername')),
              motDePasse: txt(k.get('passwort')),
            });
          }
          noeud.logiciels.clientMail = { comptes: [...comptes.values()], recus: [], envoyes: [] };
          break;
        }
        default:
          noeud.logiciels[id] = {};
      }
    }
    // Le pare-feu des routeurs est intégré à Filius : toujours présent dans Terrier.
    if ((type === 'routeur' || type === 'domestique') && !noeud.logiciels.parefeu) noeud.logiciels.parefeu = {};
    projet.noeuds.push(noeud);
    parItem.set(item, noeud);
  }

  // Câbles : chaque extrémité est un port, celui d'une carte réseau ou d'un switch (ou d'un modem).
  const portDe = (port: ObjetJava | null, repli: Noeud | undefined): { noeud: Noeud; carte: Carte } | null => {
    if (port && parPort.has(port)) return parPort.get(port)!;
    for (const [noeud, ports] of portsSwitch) {
      if (port && ports.includes(port)) {
        const c = carte('', '', '');
        if (noeud.type === 'modem' && noeud.cartes.length) return { noeud, carte: noeud.cartes[0] };
        noeud.cartes.push(c);
        parPort.set(port, { noeud, carte: c });
        return { noeud, carte: c };
      }
    }
    if (!repli) return null;
    const occupees = new Set(projet.cables.flatMap((k) => [k.a.carte, k.b.carte]));
    const libre = repli.cartes.find((c) => !occupees.has(c.id));
    if (libre) return { noeud: repli, carte: libre };
    if (repli.type === 'switch' || repli.type === 'modem') {
      const c = carte('', '', '');
      repli.cartes.push(c);
      return { noeud: repli, carte: c };
    }
    return null;
  };
  for (const element of elementsCables?.elements ?? []) {
    const item = obj(element);
    const kabel = obj(item?.get('dasKabel'));
    const panneau = obj(item?.get('kabelpanel'));
    if (!kabel) continue;
    const ports = kabel.get('anschluesse');
    const [pa, pb] = Array.isArray(ports) ? ports.map(obj) : [null, null];
    const za = parItem.get(obj(panneau?.get('ziel1')) as ObjetJava);
    const zb = parItem.get(obj(panneau?.get('ziel2')) as ObjetJava);
    const a = portDe(pa, za);
    const b = portDe(pb, zb);
    if (!a || !b || a.noeud === b.noeud) {
      avertissements.push('Un câble dont une extrémité est introuvable a été ignoré.');
      continue;
    }
    // Liaison Wi-Fi : dans Terrier, elle découle du SSID du poste, pas d'un câble.
    if (vrai(kabel.get('wireless')) || sansFil.has(a.carte.id) || sansFil.has(b.carte.id)) {
      const [poste, borne] = a.noeud.type === 'switch' ? [b.noeud, a.noeud] : [a.noeud, b.noeud];
      if ((poste.type === 'ordinateur' || poste.type === 'portable') && borne.type === 'switch') {
        poste.sansFil = true;
        poste.ssid = ssidPostes.get(poste) || borne.ssid;
        if (!borne.ssid) borne.ssid = poste.ssid;
        if (borne.cartes.at(-1) === b.carte || borne.cartes.at(-1) === a.carte) borne.cartes.pop();
        continue;
      }
    }
    projet.cables.push({ id: nouvelId('k'), a: { noeud: a.noeud.id, carte: a.carte.id }, b: { noeud: b.noeud.id, carte: b.carte.id } });
  }
  // Modem sans câble : sa carte existe quand même.
  for (const noeud of projet.noeuds) if (noeud.type === 'modem' && !noeud.cartes.length) noeud.cartes.push(carte('', '', ''));

  // Postes sans fil : un SSID et une carte qu'aucun câble ne relie.
  const cablees = new Set(projet.cables.flatMap((k) => [k.a.carte, k.b.carte]));
  for (const [noeud, ssid] of ssidPostes) {
    if (noeud.cartes[0] && !cablees.has(noeud.cartes[0].id)) {
      noeud.sansFil = true;
      noeud.ssid = ssid;
    }
  }

  // Notes du mode documentation : blocs (type 1) et textes (type 2).
  for (const element of elementsNotes?.elements ?? []) {
    const note = obj(element);
    if (!note) continue;
    const base = { id: nouvelId('d'), x: num(note.get('x'), 0), y: num(note.get('y'), 0), l: Math.max(20, num(note.get('width'), 120)), h: Math.max(16, num(note.get('height'), 40)) };
    const annotation: Annotation =
      num(note.get('type'), 2) === 1
        ? { ...base, type: 'cadre', couleur: couleur(note.get('color'), '#dbeafe'), texte: txt(note.get('text')) }
        : { ...base, type: 'texte', texte: txt(note.get('text')), couleur: couleur(note.get('color'), '#000000'), taille: 13, gras: false };
    projet.annotations.push(annotation);
  }

  for (const noeud of projet.noeuds) {
    for (const c of noeud.cartes) if (c.masque && !masqueValide(c.masque) && noeud.type !== 'switch') avertissements.push(`${noeud.nom} : masque incorrect (${c.masque}).`);
  }
  return { projet, avertissements: [...new Set(avertissements)], version };
}
