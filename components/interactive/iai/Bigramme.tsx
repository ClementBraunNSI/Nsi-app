"use client";

import React, { useMemo, useState } from "react";

/**
 * La machine à fables : modèle bigramme construit à partir d'un court corpus.
 * Un jeton est un mot ; le mot suivant est tiré au sort selon les fréquences observées
 * dans le corpus, et ne dépend que du mot précédent. Tout se calcule dans le navigateur.
 *
 * Props (texte seulement : le moteur des cours bloque les expressions {…}) :
 * - corpus : texte du corpus A (par défaut, une fable sur un renard) ;
 * - corpusB : texte du corpus B, pour comparer (par défaut, un bulletin météo de la forêt) ;
 * - titre : titre affiché en tête du widget.
 */

const FABLE = `Le renard roux sort de sa tanière. Le renard a faim. Il voit une poule près de la ferme. La poule voit le renard et court vers la ferme. Le renard court vers la poule. Le chien de la ferme voit le renard. Le chien aboie et le renard retourne dans sa tanière. Le renard a toujours faim. Qui court après la poule réveille le chien.`;

const METEO = `Demain, le ciel sera gris sur la forêt. Le vent soufflera fort sur la colline. La pluie tombera sur la forêt le matin. Le soleil reviendra sur la colline le soir. Le vent sera faible le soir. Le ciel sera clair sur la ferme.`;

const DEBUT = "⟨début⟩";
const FIN = ".";
const MAX_JETONS = 40;

const ELISIONS = new Set(["l'", "d'", "j'", "m'", "n'", "s'", "t'", "c'", "qu'", "jusqu'", "lorsqu'", "puisqu'"]);
const LETTRES = "a-z0-9àâäçéèêëîïôöùûüÿœæ";
const HORS_MOT = new RegExp(`[^${LETTRES}'\\-.]`, "g");

/** Découpe un texte en jetons : des mots en minuscules, et « . » pour chaque fin de phrase. */
function decouper(texte: string): string[] {
  const propre = texte
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\.{2,}|…|[!?]/g, ".")
    .replace(HORS_MOT, " ")
    .replace(/\./g, " . ");
  const jetons: string[] = [];
  for (const brut of propre.split(/\s+/)) {
    let mot = brut.replace(/^[-']+|[-]+$/g, "");
    if (!mot) continue;
    if (mot === FIN) {
      if (jetons.length && jetons[jetons.length - 1] !== FIN) jetons.push(FIN);
      continue;
    }
    // l'oie -> « l' » puis « oie »
    const apostrophe = mot.indexOf("'");
    if (apostrophe > 0 && apostrophe < mot.length - 1 && ELISIONS.has(mot.slice(0, apostrophe + 1))) {
      jetons.push(mot.slice(0, apostrophe + 1));
      mot = mot.slice(apostrophe + 1);
    }
    mot = mot.replace(/'+$/, (fin) => (ELISIONS.has(mot) ? fin : ""));
    if (mot) jetons.push(mot);
  }
  return jetons;
}

type Suivants = Map<string, Map<string, number>>;

type Modele = {
  table: Suivants;
  /** Mots dans l'ordre de leur première apparition (le début de phrase en tête). */
  ordre: string[];
  nbJetons: number;
  nbMots: number;
};

/** Table « mot → mots suivants avec leur nombre d'apparitions ». Un début de phrase est un mot fictif. */
function construire(jetons: string[]): Modele {
  const table: Suivants = new Map();
  const ordre: string[] = [];
  const ajouter = (avant: string, apres: string) => {
    let ligne = table.get(avant);
    if (!ligne) {
      ligne = new Map();
      table.set(avant, ligne);
      ordre.push(avant);
    }
    ligne.set(apres, (ligne.get(apres) ?? 0) + 1);
  };
  let precedent = DEBUT;
  for (const jeton of jetons) {
    ajouter(precedent, jeton);
    precedent = jeton === FIN ? DEBUT : jeton;
  }
  const mots = new Set(jetons.filter((j) => j !== FIN));
  return { table, ordre, nbJetons: jetons.length, nbMots: mots.size };
}

function suivantsTries(modele: Modele, mot: string): Array<[string, number]> {
  const ligne = modele.table.get(mot);
  if (!ligne) return [];
  return Array.from(ligne.entries()).sort((a, b) => b[1] - a[1]);
}

function total(suivants: Array<[string, number]>) {
  return suivants.reduce((somme, [, n]) => somme + n, 0);
}

/** Tirage au sort pondéré par les fréquences ; sans hasard, le plus fréquent (le premier rencontré en cas d'égalité). */
function tirer(suivants: Array<[string, number]>, hasard: boolean): string {
  if (!hasard) return suivants[0][0];
  let reste = Math.random() * total(suivants);
  for (const [mot, n] of suivants) {
    reste -= n;
    if (reste < 0) return mot;
  }
  return suivants[suivants.length - 1][0];
}

/** Recolle les jetons en texte : pas d'espace après « l' », ni avant le point ; majuscule en début de phrase. */
function recoller(jetons: string[]): string {
  let texte = "";
  let majuscule = true;
  for (const jeton of jetons) {
    if (jeton === FIN) {
      texte += ".";
      majuscule = true;
      continue;
    }
    const mot = majuscule ? jeton.charAt(0).toUpperCase() + jeton.slice(1) : jeton;
    majuscule = false;
    texte += texte === "" || texte.endsWith("'") ? mot : " " + mot;
  }
  return texte;
}

function nomMot(mot: string) {
  if (mot === DEBUT) return "(début de phrase)";
  if (mot === FIN) return "« . » (fin)";
  return `« ${mot} »`;
}

type Tirage = { apres: string; suivants: Array<[string, number]>; choisi: string; hasard: boolean };
type Essai = { corpus: "A" | "B"; texte: string; hasard: boolean };
type Cle = "A" | "B";

const bouton =
  "rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--fg)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40";
const boutonPlein =
  "rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40";

export default function Bigramme({
  corpus,
  corpusB,
  titre = "La machine à fables : un modèle bigramme",
}: {
  corpus?: string;
  corpusB?: string;
  titre?: string;
}) {
  const origine: Record<Cle, string> = {
    A: (corpus ?? "").trim() || FABLE,
    B: (corpusB ?? "").trim() || METEO,
  };
  const [textes, setTextes] = useState<Record<Cle, string>>(origine);
  const [actif, setActif] = useState<Cle>("A");
  const [depart, setDepart] = useState<string>(DEBUT);
  const [hasard, setHasard] = useState(true);
  const [jetons, setJetons] = useState<string[]>([]);
  const [tirage, setTirage] = useState<Tirage | null>(null);
  const [bloque, setBloque] = useState<string | null>(null);
  const [essais, setEssais] = useState<Essai[]>([]);
  const [motCompare, setMotCompare] = useState("le");

  const modeles = useMemo(
    () => ({ A: construire(decouper(textes.A)), B: construire(decouper(textes.B)) }),
    [textes],
  );
  const modele = modeles[actif];
  const mots = modele.ordre.filter((m) => m !== DEBUT);
  const departValide = depart === DEBUT || modele.table.has(depart) ? depart : DEBUT;

  const dernier = jetons.length ? jetons[jetons.length - 1] : departValide;
  const termine = jetons.length > 0 && (dernier === FIN || jetons.length >= MAX_JETONS);
  const finie = termine || bloque !== null;

  const effacer = () => {
    setJetons([]);
    setTirage(null);
    setBloque(null);
  };

  const changerCorpus = (cle: Cle) => {
    setActif(cle);
    effacer();
  };

  const changerTexte = (valeur: string) => {
    setTextes((avant) => ({ ...avant, [actif]: valeur }));
    effacer();
  };

  const noter = (suite: string[]) => {
    const texte = recoller(suite);
    if (!texte) return;
    setEssais((avant) => [{ corpus: actif, texte, hasard }, ...avant].slice(0, 8));
  };

  /** Ajoute un jeton ; renvoie la nouvelle suite, ou null si aucun mot ne suit. */
  const avancer = (suite: string[]): { suite: string[]; tir: Tirage | null; arret: string | null } => {
    const avant = suite.length ? suite[suite.length - 1] : departValide;
    const suivants = suivantsTries(modele, avant);
    if (!suivants.length) {
      return { suite, tir: null, arret: `Aucun mot ne suit ${nomMot(avant)} dans le corpus : la génération s'arrête.` };
    }
    const choisi = tirer(suivants, hasard);
    return { suite: [...suite, choisi], tir: { apres: avant, suivants, choisi, hasard }, arret: null };
  };

  const premiereSuite = () => (departValide === DEBUT ? [] : [departValide]);

  const motSuivant = () => {
    if (finie) return;
    const base = jetons.length ? jetons : premiereSuite();
    const { suite, tir, arret } = avancer(base);
    setJetons(suite);
    setTirage(tir);
    setBloque(arret);
    const fini = arret !== null || suite[suite.length - 1] === FIN || suite.length >= MAX_JETONS;
    if (fini) noter(suite);
  };

  const genererTout = () => {
    let suite = jetons.length && !finie ? jetons : premiereSuite();
    let dernierTirage: Tirage | null = null;
    let arret: string | null = null;
    while (suite.length < MAX_JETONS && suite[suite.length - 1] !== FIN) {
      const pas = avancer(suite);
      if (pas.arret) {
        arret = pas.arret;
        break;
      }
      suite = pas.suite;
      dernierTirage = pas.tir;
    }
    setJetons(suite);
    setTirage(dernierTirage);
    setBloque(arret);
    noter(suite);
  };

  const affiche = jetons.length ? recoller(jetons) : departValide === DEBUT ? "" : recoller([departValide]);
  const compareA = suivantsTries(modeles.A, motCompare.trim().toLowerCase());
  const compareB = suivantsTries(modeles.B, motCompare.trim().toLowerCase());

  return (
    <div className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-4">
        <h3 className="m-0 text-lg font-semibold tracking-tight">{titre}</h3>
        <p className="m-0 mt-1 text-sm text-[var(--muted)]">
          Chaque mot est un jeton. Le mot suivant est tiré au sort parmi ceux qui suivent le mot précédent dans le corpus, en
          proportion de leurs fréquences.
        </p>
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-2">
        {/* Corpus */}
        <section>
          <div className="mb-2 flex flex-wrap items-center gap-2" role="tablist" aria-label="Corpus">
            {(["A", "B"] as Cle[]).map((cle) => (
              <button
                key={cle}
                type="button"
                role="tab"
                aria-selected={actif === cle}
                onClick={() => changerCorpus(cle)}
                className={actif === cle ? boutonPlein : bouton}
              >
                Corpus {cle}
              </button>
            ))}
            <button
              type="button"
              className={`${bouton} ml-auto`}
              onClick={() => changerTexte(origine[actif])}
              disabled={textes[actif] === origine[actif]}
            >
              Rétablir le texte d&apos;origine
            </button>
          </div>
          <textarea
            className="h-40 w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm leading-6 text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            value={textes[actif]}
            onChange={(e) => changerTexte(e.target.value)}
            aria-label={`Texte du corpus ${actif}`}
            spellCheck={false}
          />
          <p className="m-0 mt-1 text-xs text-[var(--muted)]">
            {modele.nbJetons} jetons, dont {modele.nbMots} mots différents. Le point compte comme un jeton : il marque la fin
            d&apos;une phrase.
          </p>

          <h4 className="mb-2 mt-4 text-sm font-semibold">Tableau des mots suivants</h4>
          <div className="max-h-72 overflow-auto rounded-xl border border-[var(--border)]">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 bg-[var(--surface-2)]">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">Mot</th>
                  <th className="px-3 py-2 text-left font-semibold">Mots suivants (nombre d&apos;apparitions)</th>
                </tr>
              </thead>
              <tbody>
                {modele.ordre.map((mot) => {
                  const suivants = suivantsTries(modele, mot);
                  const somme = total(suivants);
                  const courant = !finie && mot === dernier;
                  return (
                    <tr
                      key={mot}
                      className={`border-t border-[var(--border)] ${courant ? "bg-[var(--accent-soft)]" : ""}`}
                    >
                      <td className="whitespace-nowrap px-3 py-1.5 align-top font-mono text-xs">
                        {mot === DEBUT ? <span className="italic text-[var(--muted)]">(début)</span> : mot}
                      </td>
                      <td className="px-3 py-1.5">
                        <div className="flex flex-wrap gap-1">
                          {suivants.map(([suivant, n]) => (
                            <span
                              key={suivant}
                              className="rounded-md border border-[var(--border)] px-1.5 py-0.5 font-mono text-xs"
                              title={`${n} sur ${somme}`}
                            >
                              {suivant} <span className="text-[var(--muted)]">{n}/{somme}</span>
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Génération */}
        <section>
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm">
              <span className="mb-1 block font-semibold">Premier mot</span>
              <select
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-sm text-[var(--fg)]"
                value={departValide}
                onChange={(e) => {
                  setDepart(e.target.value);
                  effacer();
                }}
              >
                <option value={DEBUT}>tiré au sort (début de phrase)</option>
                {mots.map((mot) => (
                  <option key={mot} value={mot}>
                    {mot}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!hasard}
                onChange={(e) => {
                  setHasard(!e.target.checked);
                  effacer();
                }}
              />
              Sans hasard : toujours le mot le plus fréquent
            </label>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={boutonPlein} onClick={motSuivant} disabled={finie}>
              Mot suivant
            </button>
            <button type="button" className={bouton} onClick={genererTout}>
              {finie ? "Générer une autre phrase" : "Générer tout"}
            </button>
            <button type="button" className={bouton} onClick={effacer} disabled={!jetons.length && !bloque}>
              Recommencer
            </button>
          </div>

          <div
            className="mt-3 min-h-[4.5rem] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-base leading-7"
            aria-live="polite"
          >
            {affiche || <span className="text-sm text-[var(--muted)]">Le texte généré s&apos;affiche ici.</span>}
            {!finie && affiche && <span className="ml-1 animate-pulse text-[var(--accent)]">▍</span>}
          </div>
          {jetons.length >= MAX_JETONS && dernier !== FIN && (
            <p className="m-0 mt-1 text-xs text-[var(--muted)]">Arrêt après {MAX_JETONS} jetons.</p>
          )}
          {bloque && <p className="m-0 mt-1 text-xs text-[var(--muted)]">{bloque}</p>}

          {tirage && (
            <div className="mt-3 rounded-xl border border-[var(--border)] p-3">
              <p className="m-0 text-sm">
                Après {nomMot(tirage.apres)} :{" "}
                {tirage.hasard ? "tirage au sort pondéré" : "choix du plus fréquent"}, résultat{" "}
                <strong className="text-[var(--accent)]">{tirage.choisi === FIN ? "« . »" : `« ${tirage.choisi} »`}</strong>
              </p>
              <div className="mt-2 flex h-7 overflow-hidden rounded-md border border-[var(--border)]" aria-hidden>
                {tirage.suivants.map(([mot, n]) => (
                  <div
                    key={mot}
                    className={`flex items-center justify-center overflow-hidden border-r border-[var(--border)] px-1 text-[11px] last:border-r-0 ${
                      mot === tirage.choisi ? "bg-[var(--accent)] font-semibold text-white" : "bg-[var(--surface-2)]"
                    }`}
                    style={{ width: `${(100 * n) / total(tirage.suivants)}%` }}
                    title={`${mot} : ${n}/${total(tirage.suivants)}`}
                  >
                    {mot}
                  </div>
                ))}
              </div>
              <p className="m-0 mt-1 text-xs text-[var(--muted)]">
                {tirage.suivants.map(([mot, n]) => `${mot} ${n}/${total(tirage.suivants)}`).join(" · ")}
              </p>
            </div>
          )}

          <h4 className="mb-2 mt-4 text-sm font-semibold">Textes générés</h4>
          {essais.length === 0 ? (
            <p className="m-0 text-sm text-[var(--muted)]">
              Générer plusieurs phrases avec le même premier mot, puis comparer.
            </p>
          ) : (
            <ol className="m-0 list-none space-y-1.5 p-0">
              {essais.map((essai, index) => (
                <li key={index} className="flex gap-2 text-sm">
                  <span className="shrink-0 rounded bg-[var(--surface-2)] px-1.5 font-mono text-xs leading-5 text-[var(--muted)]">
                    {essai.corpus}
                    {essai.hasard ? "" : " · sans hasard"}
                  </span>
                  <span>{essai.texte}</span>
                </li>
              ))}
            </ol>
          )}
          {essais.length > 0 && (
            <button type="button" className={`${bouton} mt-2`} onClick={() => setEssais([])}>
              Vider la liste
            </button>
          )}

          <h4 className="mb-2 mt-5 text-sm font-semibold">Comparer les deux corpus</h4>
          <label className="flex items-center gap-2 text-sm">
            Mot :
            <input
              className="w-32 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono text-sm text-[var(--fg)]"
              value={motCompare}
              onChange={(e) => setMotCompare(e.target.value)}
              spellCheck={false}
            />
          </label>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {([
              ["A", compareA],
              ["B", compareB],
            ] as Array<[Cle, Array<[string, number]>]>).map(([cle, suivants]) => (
              <div key={cle} className="rounded-xl border border-[var(--border)] p-2 text-sm">
                <div className="mb-1 text-xs font-semibold text-[var(--muted)]">Corpus {cle}</div>
                {suivants.length ? (
                  <div className="flex flex-wrap gap-1">
                    {suivants.map(([mot, n]) => (
                      <span key={mot} className="rounded-md border border-[var(--border)] px-1.5 py-0.5 font-mono text-xs">
                        {mot} <span className="text-[var(--muted)]">{n}/{total(suivants)}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-[var(--muted)]">Ce mot n&apos;est suivi d&apos;aucun mot dans ce corpus.</span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
