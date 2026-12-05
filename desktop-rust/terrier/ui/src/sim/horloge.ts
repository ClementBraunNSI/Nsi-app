// Horloge de la simulation : le temps « simulé », en millisecondes, et la file des événements à venir.
//
// Deux façons de la faire avancer :
// - `demarrer()` : en temps réel, ralenti ou non par `vitesse` (millisecondes simulées par milliseconde réelle) ;
// - `avancer(ms)` : d'un coup, sans attendre (tests).
// Un seul événement est traité par tour de la boucle du navigateur : les programmes des ordinateurs (fonctions
// `async`) reprennent leur cours entre deux événements, dans l'ordre où ils les attendaient.
// Une attente « raccourcissable » (la seconde entre deux pings, le délai d'une réponse) ne montre rien : quand aucune
// trame ne circule, l'horloge y saute après une courte pause, quelle que soit la vitesse. Les minuteries de fond
// (RIP, rétention SAT, TCP) gardent leur durée.

type Evenement = { t: number; n: number; fn: () => void; annule: boolean; raccourcissable: boolean };

/** Pause réelle (ms) avant de sauter une attente raccourcissable. */
const PAUSE_ATTENTE = 200;

export type Minuterie = { annuler: () => void };

/** Prochain tour de la boucle, sans le délai minimal de `setTimeout` (MessageChannel). */
const prochainTour: () => Promise<void> = (() => {
  if (typeof MessageChannel === 'undefined') return () => new Promise<void>((r) => setTimeout(r, 0));
  const canal = new MessageChannel();
  const attente: Array<() => void> = [];
  canal.port1.onmessage = () => attente.shift()?.();
  // Node : le port ne doit pas empêcher le processus de se terminer.
  (canal.port1 as unknown as { unref?: () => void }).unref?.();
  return () =>
    new Promise<void>((resolve) => {
      attente.push(resolve);
      canal.port2.postMessage(0);
    });
})();

export class Horloge {
  private file: Evenement[] = [];
  private numero = 0;
  private temps = 0;
  private actif = false;
  private reveil: (() => void) | null = null;
  private ancreReelle = 0;
  private ancreSimulee = 0;
  private _vitesse = 1;
  /** Appelé après chaque événement (rafraîchissement de l'affichage). */
  surEvenement: (() => void) | null = null;
  /** Vrai quand une trame circule : les attentes raccourcissables ne sont alors pas sautées. */
  occupe: (() => boolean) | null = null;

  get maintenant(): number {
    if (!this.actif) return this.temps;
    return Math.max(this.temps, this.tempsReel());
  }

  get vitesse() {
    return this._vitesse;
  }

  set vitesse(valeur: number) {
    this.ancreSimulee = this.maintenant;
    this.ancreReelle = performance.now();
    this._vitesse = valeur;
    this.reveiller();
  }

  private tempsReel() {
    return this.ancreSimulee + (performance.now() - this.ancreReelle) * this._vitesse;
  }

  planifier(delai: number, fn: () => void, raccourcissable = false): Minuterie {
    const evenement: Evenement = { t: this.maintenant + Math.max(0, delai), n: (this.numero += 1), fn, annule: false, raccourcissable };
    // Insertion triée (temps, puis ordre d'arrivée) ; la file reste courte.
    let i = this.file.length;
    while (i > 0 && (this.file[i - 1].t > evenement.t || (this.file[i - 1].t === evenement.t && this.file[i - 1].n > evenement.n))) i -= 1;
    this.file.splice(i, 0, evenement);
    if (i === 0) this.reveiller();
    return { annuler: () => (evenement.annule = true) };
  }

  attendre(delai: number, raccourcissable = false): Promise<void> {
    return new Promise((resolve) => this.planifier(delai, resolve, raccourcissable));
  }

  private reveiller() {
    const reveil = this.reveil;
    this.reveil = null;
    reveil?.();
  }

  private executer(evenement: Evenement) {
    this.temps = Math.max(this.temps, evenement.t);
    try {
      evenement.fn();
    } catch (erreur) {
      console.error(erreur);
    }
  }

  demarrer() {
    if (this.actif) return;
    this.actif = true;
    this.ancreSimulee = this.temps;
    this.ancreReelle = performance.now();
    void this.boucle();
  }

  arreter() {
    if (!this.actif) return;
    this.temps = this.maintenant;
    this.actif = false;
    this.reveiller();
  }

  /** Vide la file : plus rien ne se passera (fin de la simulation). */
  vider() {
    for (const evenement of this.file) evenement.annule = true;
    this.file = [];
  }

  private async boucle() {
    while (this.actif) {
      const suivant = this.file[0];
      if (!suivant) {
        await new Promise<void>((resolve) => (this.reveil = resolve));
        continue;
      }
      if (suivant.annule) {
        this.file.shift();
        continue;
      }
      const ecart = suivant.t - this.tempsReel();
      if (ecart > 0) {
        const sauter = suivant.raccourcissable && !this.occupe?.() && ecart / this._vitesse > PAUSE_ATTENTE;
        let reveille = false;
        await new Promise<void>((resolve) => {
          const minuterie = setTimeout(resolve, sauter ? PAUSE_ATTENTE : Math.min(ecart / this._vitesse, 250));
          this.reveil = () => {
            reveille = true;
            clearTimeout(minuterie);
            resolve();
          };
        });
        this.reveil = null;
        // Rien de nouveau pendant la pause : le temps simulé rejoint directement la fin de l'attente.
        if (sauter && !reveille && this.actif && this.file[0] === suivant) {
          this.ancreSimulee = Math.max(suivant.t, this.tempsReel());
          this.ancreReelle = performance.now();
        }
        continue;
      }
      this.file.shift();
      this.executer(suivant);
      this.surEvenement?.();
      await prochainTour();
    }
  }

  /** Fait avancer le temps de `duree` millisecondes simulées, sans attendre (tests). */
  async avancer(duree: number) {
    const fin = this.temps + duree;
    await prochainTour();
    for (;;) {
      const suivant = this.file[0];
      if (!suivant || suivant.t > fin) break;
      this.file.shift();
      if (suivant.annule) continue;
      this.executer(suivant);
      await prochainTour();
      await prochainTour();
    }
    this.temps = fin;
  }

  /** Avance jusqu'à ce que la promesse soit tenue (au plus `limite` millisecondes simulées). */
  async jusqua<T>(promesse: Promise<T>, limite = 120_000): Promise<T> {
    let fini = false;
    let resultat: T | undefined;
    let echec: unknown;
    promesse.then(
      (valeur) => {
        fini = true;
        resultat = valeur;
      },
      (erreur) => {
        fini = true;
        echec = erreur ?? new Error('échec');
      },
    );
    const fin = this.temps + limite;
    await prochainTour();
    while (!fini && this.temps < fin) {
      const suivant = this.file[0];
      if (!suivant || suivant.t > fin) {
        this.temps = fin;
        break;
      }
      this.file.shift();
      if (suivant.annule) continue;
      this.executer(suivant);
      await prochainTour();
      await prochainTour();
    }
    for (let i = 0; i < 5 && !fini; i += 1) await prochainTour();
    if (!fini) throw new Error(`Rien après ${limite} ms simulées.`);
    if (echec) throw echec;
    return resultat as T;
  }
}
