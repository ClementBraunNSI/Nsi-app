// Montage des réseaux de départ des activités : machines aux identifiants fixes (la vérification les retrouve même
// renommées), câbles, zones de couleur et textes du mode documentation.

import { carteLibre, nouveauNoeud, nouvelId, projetVide, type Cable, type Noeud, type Projet, type TypeNoeud } from '../sim/projet';

type OptionsPoste = { masque?: string; passerelle?: string; dns?: string; type?: TypeNoeud; logiciels?: Noeud['logiciels'] };

export class Montage {
  projet: Projet = projetVide();

  private ajouter(noeud: Noeud, id: string, nom: string) {
    noeud.id = id;
    noeud.nom = nom;
    this.projet.noeuds.push(noeud);
    return noeud;
  }

  /** Ordinateur (ou portable), avec la ligne de commande déjà installée. */
  poste(id: string, nom: string, x: number, y: number, ip: string, options: OptionsPoste = {}): Noeud {
    const noeud = nouveauNoeud(this.projet, options.type ?? 'ordinateur', x, y);
    noeud.cartes[0].ip = ip;
    noeud.cartes[0].masque = options.masque ?? '255.255.255.0';
    noeud.passerelle = options.passerelle ?? '';
    noeud.dns = options.dns ?? '';
    noeud.logiciels = { terminal: {}, ...options.logiciels };
    return this.ajouter(noeud, id, nom);
  }

  switch(id: string, nom: string, x: number, y: number): Noeud {
    return this.ajouter(nouveauNoeud(this.projet, 'switch', x, y), id, nom);
  }

  /** Routeur : une carte par adresse donnée (masque /24 sauf indication « adresse/masque »). */
  routeur(id: string, nom: string, x: number, y: number, adresses: string[]): Noeud {
    const noeud = nouveauNoeud(this.projet, 'routeur', x, y, adresses.length);
    adresses.forEach((adresse, i) => {
      const [ip, masque] = adresse.split('/');
      noeud.cartes[i].ip = ip;
      noeud.cartes[i].masque = masque ?? '255.255.255.0';
    });
    return this.ajouter(noeud, id, nom);
  }

  /**
   * Câble entre deux machines : `carteA` / `carteB` désignent la carte (numéro) d'un routeur ; un switch prend son
   * prochain port. L'identifiant du câble est fixe : « a-b ».
   */
  relier(a: Noeud, b: Noeud, options: { carteA?: number; carteB?: number; debit?: number } = {}): Cable {
    const carte = (noeud: Noeud, numero?: number) => {
      if (numero !== undefined) return noeud.cartes[numero];
      return noeud.type === 'switch' ? carteLibre(this.projet, noeud)! : noeud.cartes[0];
    };
    const cable: Cable = { id: `${a.id}-${b.id}`, a: { noeud: a.id, carte: carte(a, options.carteA).id }, b: { noeud: b.id, carte: carte(b, options.carteB).id } };
    if (options.debit) cable.debit = options.debit;
    this.projet.cables.push(cable);
    return cable;
  }

  /** Routeur domestique : carte 0 côté Internet (WAN), carte 1 côté réseau local (LAN). */
  domestique(id: string, nom: string, x: number, y: number, wan: string, lan: string): Noeud {
    const noeud = nouveauNoeud(this.projet, 'domestique', x, y);
    [noeud.cartes[0].ip, noeud.cartes[0].masque] = wan.split('/');
    [noeud.cartes[1].ip, noeud.cartes[1].masque] = lan.split('/');
    return this.ajouter(noeud, id, nom);
  }

  /** Zone de couleur avec son titre (mode documentation), sous les machines d'un réseau. */
  zone(x: number, y: number, l: number, h: number, texte: string, couleur = '#dbeafe') {
    this.projet.annotations.push({ id: nouvelId('z'), type: 'cadre', x, y, l, h, couleur, texte: '' });
    this.projet.annotations.push({ id: nouvelId('t'), type: 'texte', x: x + 10, y: y + 6, l: Math.min(l - 20, 260), h: 22, texte, couleur: '#5c564e', taille: 13, gras: true });
  }
}
