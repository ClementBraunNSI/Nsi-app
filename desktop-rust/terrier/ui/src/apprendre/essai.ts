// Vérification d'une activité : une copie du réseau de l'élève est simulée à part, sans attendre (horloge avancée
// d'un coup, comme dans les tests). Le réseau affiché, et sa simulation éventuelle, ne sont pas touchés.

import { lireUrl, requeteHttp } from '../sim/applis/clients';
import { Terminal } from '../sim/applis/terminal';
import { copie, type Noeud, type Projet } from '../sim/projet';
import { Simulation } from '../sim/simulation';

export type Verdict = { ok: boolean; message: string };

export class Essai {
  readonly sim: Simulation;

  constructor(projet: Projet) {
    this.sim = new Simulation(copie(projet));
    this.sim.demarrer(false);
  }

  /** Laisse passer `ms` millisecondes simulées (annonces des routeurs, DHCP…). */
  attendre(ms: number) {
    return this.sim.horloge.avancer(ms);
  }

  async commande(noeud: Noeud, ligne: string): Promise<string> {
    const hote = this.sim.hotes.get(noeud.id);
    if (!hote) return '';
    const terminal = new Terminal(hote, this.sim);
    let sortie = '';
    await this.sim.horloge.jusqua(terminal.executer(ligne, (texte) => (sortie += texte)));
    return sortie;
  }

  /** Vrai si au moins une réponse revient des quatre pings. */
  async ping(noeud: Noeud, ip: string): Promise<boolean> {
    const recus = /(\d+) paquets reçus/.exec(await this.commande(noeud, `ping ${ip}`));
    return Boolean(recus && Number(recus[1]) > 0);
  }

  /** Adresses des routeurs traversés puis de la destination, d'après traceroute. */
  async traceroute(noeud: Noeud, ip: string): Promise<string[]> {
    const sortie = await this.commande(noeud, `traceroute ${ip}`);
    return [...sortie.matchAll(/^\s*\d+\s+(\d+\.\d+\.\d+\.\d+)/gm)].map((ligne) => ligne[1]);
  }

  /** Code de la réponse HTTP (200…), ou le message d'erreur (nom inconnu, connexion refusée…). */
  async http(noeud: Noeud, adresse: string): Promise<{ statut?: number; erreur?: string }> {
    const hote = this.sim.hotes.get(noeud.id);
    const url = lireUrl(adresse);
    if (!hote || !url) return { erreur: 'Adresse illisible.' };
    try {
      return { statut: (await this.sim.horloge.jusqua(requeteHttp(hote, url))).statut };
    } catch (erreur) {
      return { erreur: (erreur as Error).message };
    }
  }

  /** Adresse IP donnée par l'annuaire (DNS) de cette machine, ou le message d'erreur. */
  async resoudre(noeud: Noeud, nom: string): Promise<{ adresse?: string; erreur?: string }> {
    const hote = this.sim.hotes.get(noeud.id);
    if (!hote) return { erreur: 'Machine introuvable.' };
    try {
      return { adresse: await this.sim.horloge.jusqua(hote.resoudre(nom)) };
    } catch (erreur) {
      return { erreur: (erreur as Error).message };
    }
  }

  /** Vrai si une connexion TCP s'établit avec ce port (refermée aussitôt). */
  async tcp(noeud: Noeud, ip: string, port: number): Promise<boolean> {
    const hote = this.sim.hotes.get(noeud.id);
    if (!hote) return false;
    try {
      const connexion = await this.sim.horloge.jusqua(hote.tcp.connecter(ip, port));
      await this.sim.horloge.jusqua(connexion.fermer());
      return true;
    } catch {
      return false;
    }
  }

  arreter() {
    this.sim.arreter();
  }
}

/** Simule une copie du réseau le temps de `fn`. */
export async function essayer<T>(projet: Projet, fn: (essai: Essai) => Promise<T>): Promise<T> {
  const essai = new Essai(projet);
  try {
    return await fn(essai);
  } finally {
    essai.arreter();
  }
}
