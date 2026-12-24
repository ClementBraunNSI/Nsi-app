// Diagnostic d'un réseau, d'après sa configuration (sans le simuler) : pourquoi un paquet n'arrive pas d'une machine
// à une adresse. Le premier problème trouvé est expliqué, comme le ferait l'enseignant : machines non reliées,
// passerelle absente ou hors du réseau, route manquante sur un routeur, boucle, puis la même chose pour le retour.

import { ipValide, longueurMasque, masqueValide, memeReseau, reseau } from '../sim/adresses';
import { Hote, type Reseau } from '../sim/hote';
import { estPoste, estRouteur, liaisonsSansFil, type Carte, type Noeud, type Projet } from '../sim/projet';

/** Réseau factice : seule la table de routage de la machine sert ici. */
const MUET: Reseau = {
  emettre() {},
  journaliser() {},
  maintenant: () => 0,
  attendre: () => Promise.resolve(),
  planifier: () => ({ annuler() {} }),
  notifier() {},
  signaler() {},
};

export const notation = (ip: string, masque: string) => `${reseau(ip, masque)}/${longueurMasque(masque)}`;

/** Machine (et carte) qui porte cette adresse IP ; plusieurs si l'adresse est en double. */
export function proprietaires(projet: Projet, ip: string): Array<{ noeud: Noeud; carte: Carte }> {
  return projet.noeuds.flatMap((noeud) => (noeud.type === 'switch' || noeud.type === 'modem' ? [] : noeud.cartes.filter((c) => c.ip.trim() === ip).map((carte) => ({ noeud, carte }))));
}

/**
 * Cartes des machines jointes depuis cette carte sans passer par un routeur : câbles, switchs, Wi-Fi.
 * Clés « noeud/carte ».
 */
export function segment(projet: Projet, noeud: string, carte: string): Set<string> {
  const types = new Map(projet.noeuds.map((n) => [n.id, n.type]));
  const point = (n: string, c: string) => (types.get(n) === 'switch' ? `switch:${n}` : `${n}/${c}`);
  const voisins = new Map<string, string[]>();
  const lier = (a: string, b: string) => {
    voisins.set(a, [...(voisins.get(a) ?? []), b]);
    voisins.set(b, [...(voisins.get(b) ?? []), a]);
  };
  for (const cable of projet.cables) lier(point(cable.a.noeud, cable.a.carte), point(cable.b.noeud, cable.b.carte));
  const cablees = new Set(projet.cables.flatMap((c) => [c.a.carte, c.b.carte]));
  for (const l of liaisonsSansFil(projet)) if (!cablees.has(l.carte)) lier(`${l.poste}/${l.carte}`, `switch:${l.switch}`);
  const depart = point(noeud, carte);
  const vus = new Set([depart]);
  const file = [depart];
  while (file.length) {
    for (const suivant of voisins.get(file.shift()!) ?? []) {
      if (vus.has(suivant)) continue;
      vus.add(suivant);
      if (suivant.startsWith('switch:')) file.push(suivant);
    }
  }
  return new Set([...vus].filter((cle) => !cle.startsWith('switch:') && cle !== depart));
}

/** Premier problème sur le chemin de `depart` vers l'adresse `ip`, ou null si la configuration le permet. */
function chemin(projet: Projet, depart: Noeud, ip: string): string | null {
  const cibles = proprietaires(projet, ip);
  if (!cibles.length) return `Aucune machine n'a l'adresse ${ip}.`;
  if (cibles.length > 1) return `Deux machines ont la même adresse ${ip} (${cibles[0].noeud.nom} et ${cibles[1].noeud.nom}) : chaque adresse doit être unique.`;
  const cible = cibles[0];
  const vus = new Set<string>([depart.id]);
  let courant = depart;
  for (let saut = 0; saut < 16; saut += 1) {
    // Routes apprises (RIP, OSPF) : connues seulement pendant la simulation.
    if (estRouteur(courant.type) && courant.routage.auto) return null;
    const nom = courant.nom;
    if (estPoste(courant.type) && !memeReseau(courant.cartes[0].ip, ip, courant.cartes[0].masque)) {
      const carte = courant.cartes[0];
      const ici = notation(carte.ip, carte.masque);
      const passerelle = courant.passerelle.trim();
      if (!passerelle) {
        return `${nom} (réseau ${ici}) et ${cible.noeud.nom} (${ip}) ne sont pas dans le même réseau : ${nom} a besoin d'une passerelle, l'adresse du routeur de son réseau.`;
      }
      if (!ipValide(passerelle)) return `La passerelle de ${nom} (« ${passerelle} ») n'est pas une adresse IP valide.`;
      if (!memeReseau(carte.ip, passerelle, carte.masque)) {
        return `La passerelle de ${nom} (${passerelle}) n'est pas dans son réseau (${ici}) : c'est l'adresse de la carte du routeur reliée à ce réseau.`;
      }
    }
    const route = new Hote(courant, MUET).chercherRoute(ip);
    if (!route) {
      const loin = notation(ip, cible.carte.masque);
      return `${nom} ne connaît aucune route vers le réseau ${loin} : ajouter une ligne à sa table de routage (destination ${reseau(ip, cible.carte.masque)}, masque ${cible.carte.masque}, passerelle : l'adresse du routeur suivant).`;
    }
    const joints = segment(projet, courant.id, route.carte.id);
    if (route.prochain === ip) {
      if (joints.has(`${cible.noeud.id}/${cible.carte.id}`)) return null;
      if (estPoste(courant.type)) {
        return `${nom} et ${cible.noeud.nom} sont dans le même réseau (${notation(route.carte.ip, route.carte.masque)}) mais ne sont pas reliés : il manque un câble ou un switch entre eux.`;
      }
      return `${nom} envoie directement à ${ip} par sa carte ${route.carte.ip}, mais ${cible.noeud.nom} n'est pas relié à cette carte : vérifier les câbles et les adresses des cartes de ${nom}.`;
    }
    const suivant = proprietaires(projet, route.prochain).find((p) => joints.has(`${p.noeud.id}/${p.carte.id}`));
    if (!suivant) {
      return estPoste(courant.type)
        ? `Aucune machine reliée à ${nom} n'a l'adresse de sa passerelle (${route.prochain}) : vérifier la passerelle, ou l'adresse de la carte du routeur de ce côté.`
        : `${nom} envoie les paquets pour ${ip} à ${route.prochain}, mais aucune machine reliée à sa carte ${route.carte.ip} n'a cette adresse.`;
    }
    if (!estRouteur(suivant.noeud.type) && !suivant.noeud.routageActif) {
      return `${route.prochain} est l'adresse de ${suivant.noeud.nom}, qui ne relaie pas les paquets des autres machines : une passerelle doit être un routeur.`;
    }
    if (vus.has(suivant.noeud.id)) return `Boucle de routage : les paquets pour ${ip} reviennent à ${suivant.noeud.nom}. Vérifier les tables de routage.`;
    vus.add(suivant.noeud.id);
    courant = suivant.noeud;
  }
  return `Trop de routeurs à traverser pour joindre ${ip}.`;
}

/** Adresse et masque d'un ordinateur : lisibles avant tout le reste. */
function adressePoste(noeud: Noeud): string | null {
  if (!estPoste(noeud.type) || noeud.dhcp) return null;
  const carte = noeud.cartes[0];
  if (!carte || !ipValide(carte.ip)) return `L'adresse IP de ${noeud.nom} (« ${carte?.ip ?? ''} ») n'est pas valide : quatre nombres de 0 à 255 séparés par des points.`;
  if (!masqueValide(carte.masque)) return `Le masque de ${noeud.nom} (« ${carte.masque} ») n'est pas valide, par exemple 255.255.255.0.`;
  return null;
}

/**
 * Pourquoi `depuis` ne joint pas l'adresse `ip` (aller, puis retour), ou null si la configuration le permet.
 * Machines en DHCP et routeurs en routage automatique : seule la simulation le dit (null).
 */
export function diagnostiquer(projet: Projet, depuis: Noeud, ip: string): string | null {
  const adresse = adressePoste(depuis);
  if (adresse) return adresse;
  if (depuis.dhcp) return null;
  const aller = chemin(projet, depuis, ip);
  if (aller) return aller;
  const cible = proprietaires(projet, ip)[0];
  const source = depuis.cartes[0]?.ip;
  if (!cible || !source) return null;
  const adresseCible = adressePoste(cible.noeud);
  if (adresseCible) return adresseCible;
  if (cible.noeud.dhcp) return null;
  // La cible répond à l'adresse de la carte de départ.
  if (memeReseau(source, ip, cible.carte.masque) && !memeReseau(source, ip, depuis.cartes[0].masque)) return null;
  const retour = chemin(projet, cible.noeud, source);
  if (!retour) return null;
  // Minuscule après les deux-points, sauf si la phrase commence par le nom d'une machine (« R3 ne connaît… »).
  const suite = /^(Aucune|Boucle|Deux|L'|La |Le |Trop)/.test(retour) ? `${retour.charAt(0).toLowerCase()}${retour.slice(1)}` : retour;
  return `L'aller est bon, mais pas le retour : ${suite}`;
}

/** Routage automatique : tous les routeurs l'activent, avec le même protocole. */
export function diagnosticRoutageAuto(projet: Projet, protocole?: 'rip' | 'ospf'): string | null {
  const routeurs = projet.noeuds.filter((n) => n.type === 'routeur');
  const nom = (p: 'rip' | 'ospf') => (p === 'ospf' ? 'OSPF' : 'RIP');
  const sans = routeurs.find((r) => !r.routage.auto);
  if (sans) return `${sans.nom} n'a pas le routage automatique : sans lui, il ne connaît que ses propres réseaux (réglages du routeur, « Routage automatique »).`;
  const voulu = protocole ?? routeurs[0]?.routage.protocole ?? 'rip';
  const autre = routeurs.find((r) => (r.routage.protocole ?? 'rip') !== voulu);
  if (autre) {
    return protocole
      ? `${autre.nom} utilise ${nom(autre.routage.protocole ?? 'rip')} : il faut ${nom(voulu)} sur tous les routeurs.`
      : `${autre.nom} utilise ${nom(autre.routage.protocole ?? 'rip')} et ${routeurs[0].nom} ${nom(voulu)} : des routeurs qui n'ont pas le même protocole ne s'échangent pas leurs routes.`;
  }
  return null;
}
