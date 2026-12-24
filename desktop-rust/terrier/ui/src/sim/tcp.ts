// TCP simplifié mais fidèle à ce qu'on observe : poignée de main en trois temps (SYN, SYN-ACK, ACK), chaque
// segment de données acquitté (ACK) et renvoyé s'il ne l'est pas, fermeture par FIN de chaque côté, RST vers un
// port fermé. Un segment à la fois (pas de fenêtre glissante) : les échanges restent lisibles.

import type { DrapeauxTCP, TCP } from './paquets';

/** Ce dont TCP a besoin de la machine. */
export interface MachineTCP {
  envoyerTCP(source: string, destination: string, segment: TCP): boolean;
  maintenant(): number;
  attendre(ms: number): Promise<void>;
  planifier(ms: number, fn: () => void): { annuler: () => void };
  ipVers(destination: string): string | null;
  notifier(): void;
}

const MSS = 1460;
const RTO = 3000;
const ESSAIS = 5;

export class ErreurTCP extends Error {}

type Attente = { resolve: () => void; condition: () => boolean };

export class ConnexionTCP {
  etat: 'syn-envoye' | 'syn-recu' | 'etablie' | 'fin-envoye' | 'fermee' = 'syn-envoye';
  seq: number;
  recuJusqua = 0;
  tampon = '';
  finDistante = false;
  erreur: string | null = null;
  private attentes: Attente[] = [];
  private fileEnvoi: Promise<void> = Promise.resolve();
  private dernierAck: number;
  readonly isn: number;

  constructor(
    private readonly pile: PileTCP,
    readonly ipLocale: string,
    readonly portLocal: number,
    readonly ipDistante: string,
    readonly portDistant: number,
  ) {
    this.isn = Math.floor(Math.random() * 90000) + 1000;
    this.seq = this.isn;
    this.dernierAck = this.isn;
  }

  get cle() {
    return cle(this.ipLocale, this.portLocal, this.ipDistante, this.portDistant);
  }

  get ouverte() {
    return this.etat === 'etablie' && !this.erreur;
  }

  emettre(drapeaux: DrapeauxTCP, donnees = '', seq = this.seq) {
    this.pile.machine.envoyerTCP(this.ipLocale, this.ipDistante, {
      portSource: this.portLocal,
      portDestination: this.portDistant,
      seq,
      ack: drapeaux.ack ? this.recuJusqua : 0,
      drapeaux,
      donnees,
    });
  }

  /** Réveille les attentes dont la condition est remplie (ou toutes, si la connexion a échoué). */
  reveiller() {
    const restantes: Attente[] = [];
    for (const attente of this.attentes) {
      if (this.erreur || attente.condition()) attente.resolve();
      else restantes.push(attente);
    }
    this.attentes = restantes;
  }

  /** Attend que `condition` soit vraie ; `false` si le délai passe avant. */
  attendre(condition: () => boolean, delai: number): Promise<boolean> {
    if (condition() || this.erreur) return Promise.resolve(condition());
    return new Promise((resolve) => {
      let fini = false;
      const minuterie =
        delai === Infinity
          ? null
          : this.pile.machine.planifier(delai, () => {
              if (fini) return;
              fini = true;
              this.attentes = this.attentes.filter((a) => a !== attente);
              resolve(condition());
            });
      const attente: Attente = {
        condition,
        resolve: () => {
          if (fini) return;
          fini = true;
          minuterie?.annuler();
          resolve(condition());
        },
      };
      this.attentes.push(attente);
    });
  }

  /** Segment reçu pour cette connexion. */
  traiterSegment(segment: TCP) {
    const d = segment.drapeaux;
    if (d.rst) {
      this.echouer(this.etat === 'syn-envoye' ? 'Connexion refusée' : 'Connexion interrompue par l’autre machine');
      return;
    }
    if (this.etat === 'syn-envoye') {
      if (d.syn && d.ack && segment.ack === this.isn + 1) {
        this.recuJusqua = segment.seq + 1;
        this.seq = this.isn + 1;
        this.dernierAck = this.seq;
        this.etat = 'etablie';
        this.emettre({ ack: true });
        this.pile.machine.notifier();
      }
      this.reveiller();
      return;
    }
    if (this.etat === 'syn-recu') {
      if (d.syn && !d.ack) {
        // SYN renvoyé : notre SYN-ACK s'est perdu.
        this.emettre({ syn: true, ack: true }, '', this.isn);
        return;
      }
      if (d.ack && segment.ack >= this.isn + 1) {
        this.etat = 'etablie';
        this.pile.accepter(this);
      } else return;
    } else if (d.syn) {
      // SYN-ACK renvoyé : notre ACK s'est perdu.
      this.emettre({ ack: true });
      return;
    }
    if (d.ack && segment.ack > this.dernierAck) this.dernierAck = segment.ack;
    if (segment.donnees) {
      if (segment.seq === this.recuJusqua) {
        this.tampon += segment.donnees;
        this.recuJusqua += segment.donnees.length;
      }
      // Données en double (notre ACK s'est perdu) : acquittées à nouveau.
      this.emettre({ ack: true });
    }
    if (d.fin) {
      if (segment.seq + segment.donnees.length === this.recuJusqua && !this.finDistante) {
        this.recuJusqua += 1;
        this.finDistante = true;
      }
      this.emettre({ ack: true });
      // Les deux FIN se croisent souvent (page web reçue en entier) : la connexion reste ouverte jusqu'à l'ACK du sien,
      // sinon il serait renvoyé pour rien pendant quinze secondes. `fermer` termine à l'arrivée de cet ACK.
      if (this.etat === 'fin-envoye' && this.dernierAck >= this.seq) this.terminer();
    }
    this.reveiller();
  }

  echouer(message: string) {
    if (this.etat === 'fermee') return;
    this.erreur = message;
    this.etat = 'fermee';
    this.pile.retirer(this);
    this.reveiller();
  }

  private terminer() {
    this.etat = 'fermee';
    this.pile.retirer(this);
    this.reveiller();
  }

  /** Envoie un segment jusqu'à ce qu'il soit acquitté (`ackVoulu`), en le renvoyant au besoin. */
  private async transmettre(drapeaux: DrapeauxTCP, donnees: string, seq: number, ackVoulu: number) {
    for (let essai = 0; essai < ESSAIS; essai += 1) {
      if (this.erreur) throw new ErreurTCP(this.erreur);
      this.emettre(drapeaux, donnees, seq);
      if (await this.attendre(() => this.dernierAck >= ackVoulu, RTO)) return;
    }
    this.echouer('Pas de réponse (délai dépassé)');
    throw new ErreurTCP(this.erreur ?? 'Pas de réponse');
  }

  /** Envoie des données (découpées en segments) ; la promesse est tenue quand tout est acquitté. */
  envoyer(donnees: string): Promise<void> {
    const envoi = this.fileEnvoi.then(async () => {
      if (this.etat !== 'etablie') throw new ErreurTCP(this.erreur ?? 'Connexion fermée');
      for (let debut = 0; debut < donnees.length; debut += MSS) {
        const morceau = donnees.slice(debut, debut + MSS);
        const seq = this.seq;
        this.seq += morceau.length;
        await this.transmettre({ psh: true, ack: true }, morceau, seq, this.seq);
      }
    });
    this.fileEnvoi = envoi.catch(() => {});
    return envoi;
  }

  /** Ce qui est arrivé (tout le tampon) ; `null` si l'autre machine a fermé et que tout est lu. */
  async recevoir(delai = Infinity): Promise<string | null> {
    const ok = await this.attendre(() => this.tampon.length > 0 || this.finDistante, delai);
    if (this.tampon) {
      const donnees = this.tampon;
      this.tampon = '';
      return donnees;
    }
    if (this.finDistante || this.erreur) return null;
    if (!ok) throw new ErreurTCP('Délai dépassé');
    return null;
  }

  /** Une ligne (sans le retour à la ligne) ; `null` si la connexion est fermée avant. */
  async lireLigne(delai = Infinity): Promise<string | null> {
    const ok = await this.attendre(() => this.tampon.includes('\n') || this.finDistante, delai);
    const fin = this.tampon.indexOf('\n');
    if (fin >= 0) {
      const ligne = this.tampon.slice(0, fin).replace(/\r$/, '');
      this.tampon = this.tampon.slice(fin + 1);
      return ligne;
    }
    if (this.finDistante || this.erreur) {
      if (!this.tampon) return null;
      const reste = this.tampon;
      this.tampon = '';
      return reste;
    }
    if (!ok) throw new ErreurTCP('Délai dépassé');
    return null;
  }

  /** Exactement `n` caractères (ou moins si la connexion se ferme). */
  async lireOctets(n: number, delai = Infinity): Promise<string> {
    const ok = await this.attendre(() => this.tampon.length >= n || this.finDistante, delai);
    if (!ok && this.tampon.length < n && !this.finDistante && !this.erreur) throw new ErreurTCP('Délai dépassé');
    const donnees = this.tampon.slice(0, n);
    this.tampon = this.tampon.slice(n);
    return donnees;
  }

  /** Fermeture : FIN envoyé (après les données en attente), acquitté par l'autre machine. */
  async fermer(): Promise<void> {
    await this.fileEnvoi;
    if (this.etat !== 'etablie') {
      if (this.etat !== 'fermee') this.echouer('Fermée');
      return;
    }
    const seq = this.seq;
    this.seq += 1;
    this.etat = 'fin-envoye';
    try {
      await this.transmettre({ fin: true, ack: true }, '', seq, this.seq);
    } catch {
      return;
    }
    if (this.finDistante) this.terminer();
    else {
      // L'autre machine n'a pas encore fermé de son côté : elle a un moment pour le faire.
      this.pile.machine.planifier(30_000, () => {
        if (this.etat === 'fin-envoye') this.terminer();
      });
    }
  }
}

export class ServeurTCP {
  private file: ConnexionTCP[] = [];
  private attente: Array<(connexion: ConnexionTCP | null) => void> = [];
  ouvert = true;

  constructor(
    private readonly pile: PileTCP,
    readonly port: number,
  ) {}

  arrivee(connexion: ConnexionTCP) {
    const attente = this.attente.shift();
    if (attente) attente(connexion);
    else this.file.push(connexion);
  }

  /** Prochaine connexion entrante ; `null` quand le serveur est fermé. */
  accepter(): Promise<ConnexionTCP | null> {
    if (!this.ouvert) return Promise.resolve(null);
    const connexion = this.file.shift();
    if (connexion) return Promise.resolve(connexion);
    return new Promise((resolve) => this.attente.push(resolve));
  }

  fermer() {
    this.ouvert = false;
    this.pile.serveurs.delete(this.port);
    for (const attente of this.attente.splice(0)) attente(null);
  }
}

const cle = (ipLocale: string, portLocal: number, ipDistante: string, portDistant: number) =>
  `${ipLocale}:${portLocal}>${ipDistante}:${portDistant}`;

export class PileTCP {
  connexions = new Map<string, ConnexionTCP>();
  serveurs = new Map<number, ServeurTCP>();

  constructor(readonly machine: MachineTCP) {}

  portLibre(): number {
    const pris = new Set([...this.connexions.values()].map((c) => c.portLocal));
    for (;;) {
      const port = 1024 + Math.floor(Math.random() * 64000);
      if (!pris.has(port) && !this.serveurs.has(port)) return port;
    }
  }

  ecouter(port: number): ServeurTCP {
    if (this.serveurs.has(port)) throw new ErreurTCP(`Le port ${port} est déjà utilisé.`);
    const serveur = new ServeurTCP(this, port);
    this.serveurs.set(port, serveur);
    this.machine.notifier();
    return serveur;
  }

  async connecter(ip: string, port: number): Promise<ConnexionTCP> {
    const ipLocale = this.machine.ipVers(ip);
    if (!ipLocale) throw new ErreurTCP(`Aucune route vers ${ip}`);
    const connexion = new ConnexionTCP(this, ipLocale, this.portLibre(), ip, port);
    this.connexions.set(connexion.cle, connexion);
    this.machine.notifier();
    for (let essai = 0; essai < 3; essai += 1) {
      connexion.emettre({ syn: true }, '', connexion.isn);
      await connexion.attendre(() => connexion.etat !== 'syn-envoye', RTO);
      if (connexion.etat === 'etablie') return connexion;
      if (connexion.erreur) throw new ErreurTCP(connexion.erreur);
    }
    connexion.echouer('Pas de réponse (délai dépassé)');
    throw new ErreurTCP(`Pas de réponse de ${ip}:${port} (délai dépassé)`);
  }

  accepter(connexion: ConnexionTCP) {
    this.serveurs.get(connexion.portLocal)?.arrivee(connexion);
    this.machine.notifier();
  }

  retirer(connexion: ConnexionTCP) {
    this.connexions.delete(connexion.cle);
    this.machine.notifier();
  }

  /** Segment arrivé à cette machine (`destination` : son adresse visée). */
  recevoir(source: string, destination: string, segment: TCP) {
    const existante = this.connexions.get(cle(destination, segment.portDestination, source, segment.portSource));
    if (existante) {
      existante.traiterSegment(segment);
      return;
    }
    if (segment.drapeaux.rst) return;
    const serveur = this.serveurs.get(segment.portDestination);
    if (serveur && segment.drapeaux.syn && !segment.drapeaux.ack) {
      const connexion = new ConnexionTCP(this, destination, segment.portDestination, source, segment.portSource);
      connexion.etat = 'syn-recu';
      connexion.recuJusqua = segment.seq + 1;
      connexion.seq = connexion.isn + 1;
      this.connexions.set(connexion.cle, connexion);
      connexion.emettre({ syn: true, ack: true }, '', connexion.isn);
      // SYN-ACK renvoyé tant que l'ACK n'arrive pas, puis abandon.
      let essais = 0;
      const relance = () => {
        if (connexion.etat !== 'syn-recu') return;
        essais += 1;
        if (essais >= 3) {
          connexion.echouer('Pas de réponse');
          return;
        }
        connexion.emettre({ syn: true, ack: true }, '', connexion.isn);
        this.machine.planifier(RTO, relance);
      };
      this.machine.planifier(RTO, relance);
      this.machine.notifier();
      return;
    }
    // Port fermé (ou segment d'une connexion oubliée) : RST.
    this.machine.envoyerTCP(destination, source, {
      portSource: segment.portDestination,
      portDestination: segment.portSource,
      seq: segment.drapeaux.ack ? segment.ack : 0,
      ack: segment.seq + Math.max(1, segment.donnees.length),
      drapeaux: { rst: true, ack: true },
      donnees: '',
    });
  }

  toutFermer() {
    for (const serveur of [...this.serveurs.values()]) serveur.fermer();
    for (const connexion of [...this.connexions.values()]) connexion.echouer('Simulation arrêtée');
  }
}
