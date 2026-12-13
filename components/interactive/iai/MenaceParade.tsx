"use client";

import { useMemo, useState } from "react";
import { Check, RotateCcw, ShieldCheck, X } from "lucide-react";

/** Une carte du jeu : une menace et la parade attendue. */
type CarteMenace = {
  menace: string;
  parade: string;
  explication?: string;
};

/**
 * Les cours bloquent les expressions {…} dans les attributs : toutes les props sont des chaînes.
 * - jeu="programme" (par défaut) : les quatre paires du programme ;
 * - jeu="situations" : huit situations concrètes de l'enquête Renardgram, deux par parade ;
 * - cartes="menace | parade | explication" (une carte par ligne) remplace le jeu choisi ;
 * - parades="A | B | C" fixe les parades proposées (sinon : celles des cartes, sans doublon).
 */
interface MenaceParadeProps {
  titre?: string;
  consigne?: string;
  jeu?: string;
  cartes?: string;
  parades?: string;
}

const SAUVEGARDE = "Sauvegarde";
const CHIFFREMENT_DONNEES = "Chiffrement des données stockées";
const DOUBLE_AUTH = "Double authentification";
const CHIFFREMENT_FLUX = "Chiffrement des flux";

const JEUX: Record<string, CarteMenace[]> = {
  programme: [
    {
      menace: "Perte ou panne de l'appareil : les photos et les fichiers disparaissent avec lui.",
      parade: SAUVEGARDE,
      explication: "Seule une copie faite ailleurs, avant l'incident, permet de retrouver les fichiers. Le chiffrement ne rend rien de ce qui est perdu.",
    },
    {
      menace: "Vol d'un téléphone ou d'un ordinateur portable : le voleur tente de lire son contenu.",
      parade: CHIFFREMENT_DONNEES,
      explication: "Les données enregistrées dans l'appareil sont illisibles sans la clé, débloquée par le code de verrouillage.",
    },
    {
      menace: "Prise de contrôle d'un compte : quelqu'un a obtenu le mot de passe.",
      parade: DOUBLE_AUTH,
      explication: "Le mot de passe ne suffit plus : il faut aussi le code reçu sur le téléphone du titulaire, que l'attaquant n'a pas.",
    },
    {
      menace: "Interception : sur un Wi-Fi public, quelqu'un lit ce qui circule entre le téléphone et le serveur.",
      parade: CHIFFREMENT_FLUX,
      explication: "Les données sont chiffrées pendant le trajet (HTTPS, cadenas) : l'intermédiaire ne voit passer qu'une suite illisible.",
    },
  ],
  situations: [
    {
      menace: "Le téléphone de Nina tombe dans la rivière pendant une sortie d'escalade. Deux ans de photos étaient dedans.",
      parade: SAUVEGARDE,
      explication: "Le téléphone est perdu : seule une copie faite avant, ailleurs, rend les photos.",
    },
    {
      menace: "Dans le train, le sac de Nina est volé avec son ordinateur portable, qui contient ses cours et ses photos.",
      parade: CHIFFREMENT_DONNEES,
      explication: "Sans le mot de passe de session, le disque chiffré ne livre rien au voleur.",
    },
    {
      menace: "Le mot de passe de Nina, réutilisé sur un site de jeux, a fuité. Quelqu'un tente de se connecter à son compte Renardgram.",
      parade: DOUBLE_AUTH,
      explication: "Le mot de passe seul ne suffit plus : il manque le code reçu sur le téléphone de Nina.",
    },
    {
      menace: "Au café, Nina se connecte au Wi-Fi gratuit, ouvert à tous, pour envoyer un message.",
      parade: CHIFFREMENT_FLUX,
      explication: "Sur un réseau partagé, ce qui circule peut être capté : chiffré pendant le trajet, le message reste illisible.",
    },
    {
      menace: "Un logiciel malveillant rend illisibles tous les fichiers de l'ordinateur familial et réclame de l'argent pour les rendre.",
      parade: SAUVEGARDE,
      explication: "Une sauvegarde faite avant l'attaque, sur un support débranché, permet de tout retrouver sans payer.",
    },
    {
      menace: "Le téléphone verrouillé de Nina, oublié sur une table, est branché à un autre ordinateur pour en copier les photos.",
      parade: CHIFFREMENT_DONNEES,
      explication: "Les fichiers copiés depuis un téléphone chiffré restent illisibles sans le code de verrouillage.",
    },
    {
      menace: "Nina a saisi son mot de passe sur une fausse page de connexion, ouverte depuis un SMS.",
      parade: DOUBLE_AUTH,
      explication: "L'attaquant connaît le mot de passe, mais pas le second facteur : la connexion échoue.",
    },
    {
      menace: "Sur un réseau partagé, quelqu'un enregistre tout ce qui circule pour retrouver les identifiants des autres.",
      parade: CHIFFREMENT_FLUX,
      explication: "Les identifiants envoyés par une connexion chiffrée (HTTPS) ne circulent jamais en clair.",
    },
  ],
};

/** « menace | parade | explication », une carte par ligne. */
function lireCartes(texte: string): CarteMenace[] {
  return texte
    .split(/\r?\n/)
    .map((ligne) => ligne.split("|").map((morceau) => morceau.trim()))
    .filter((morceaux) => morceaux.length >= 2 && morceaux[0] && morceaux[1])
    .map(([menace, parade, explication]) => ({ menace, parade, explication: explication || undefined }));
}

export default function MenaceParade({
  titre = "Menaces et parades",
  consigne = "Associer chaque menace à la parade qui protège, puis vérifier.",
  jeu = "programme",
  cartes: cartesTexte,
  parades: paradesTexte,
}: MenaceParadeProps) {
  const cartes = useMemo(() => {
    const lues = cartesTexte ? lireCartes(cartesTexte) : [];
    return lues.length > 0 ? lues : JEUX[jeu] ?? JEUX.programme;
  }, [cartesTexte, jeu]);

  const choixPossibles = useMemo(() => {
    const donnees = (paradesTexte ?? "").split("|").map((parade) => parade.trim()).filter(Boolean);
    const liste = donnees.length > 0 ? donnees : Array.from(new Set(cartes.map((carte) => carte.parade)));
    return [...liste].sort((a, b) => a.localeCompare(b, "fr"));
  }, [cartes, paradesTexte]);

  const [choix, setChoix] = useState<Record<number, string>>({});
  const [verifie, setVerifie] = useState(false);

  const juste = (index: number) => choix[index] === cartes[index].parade;
  const nbChoisies = Object.keys(choix).length;
  const complet = cartes.every((_, index) => choix[index] !== undefined);
  const score = cartes.filter((_, index) => juste(index)).length;
  const pluriel = (n: number, mot: string) => `${mot}${n > 1 ? "s" : ""}`;

  const choisir = (index: number, parade: string) => {
    if (verifie) return;
    setChoix((avant) => ({ ...avant, [index]: parade }));
  };

  /** Garde les bonnes réponses et libère les autres. */
  const reessayer = () => {
    setChoix((avant) => {
      const garde: Record<number, string> = {};
      cartes.forEach((carte, index) => {
        if (avant[index] === carte.parade) garde[index] = avant[index];
      });
      return garde;
    });
    setVerifie(false);
  };

  const recommencer = () => {
    setChoix({});
    setVerifie(false);
  };

  return (
    <div className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
      <div className="flex items-center gap-3 border-b border-[var(--border)] p-5">
        <div className="rounded-xl bg-[var(--accent-soft)] p-2 text-[var(--accent)]">
          <ShieldCheck size={20} aria-hidden />
        </div>
        <div>
          <h3 className="m-0 text-lg font-semibold text-[var(--fg)]">{titre}</h3>
          <p className="m-0 text-sm text-[var(--muted)]">{consigne}</p>
        </div>
      </div>

      <ol className="m-0 list-none space-y-3 p-4 sm:p-5">
        {cartes.map((carte, index) => {
          const etat = verifie ? (juste(index) ? "juste" : "faux") : "libre";
          const bord =
            etat === "juste" ? "border-emerald-400" : etat === "faux" ? "border-red-400" : "border-[var(--border)]";
          return (
            <li key={index} className={`rounded-xl border-2 ${bord} bg-[var(--surface)] p-4`}>
              <div className="mb-3 flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
                  {index + 1}
                </span>
                <p className="m-0 font-medium leading-6 text-[var(--fg)]">{carte.menace}</p>
                {etat === "juste" && <Check size={20} className="ml-auto shrink-0 text-emerald-600" aria-label="Juste" />}
                {etat === "faux" && <X size={20} className="ml-auto shrink-0 text-red-600" aria-label="À revoir" />}
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label={`Parade pour la carte ${index + 1}`}>
                {choixPossibles.map((parade) => {
                  const pris = choix[index] === parade;
                  return (
                    <button
                      key={parade}
                      type="button"
                      aria-pressed={pris}
                      disabled={verifie}
                      onClick={() => choisir(index, parade)}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                        pris
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]"
                      } ${verifie && !pris ? "opacity-50" : ""}`}
                    >
                      {parade}
                    </button>
                  );
                })}
              </div>
              {verifie && (
                <p className={`m-0 mt-3 text-sm leading-6 ${etat === "juste" ? "text-[var(--muted)]" : "text-red-600"}`}>
                  {etat === "juste"
                    ? carte.explication ?? "Bonne association."
                    : "Cette parade ne protège pas contre cette menace. Se demander ce qui est atteint : les fichiers eux-mêmes, l'appareil, le compte ou le trajet des données."}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] p-4 sm:p-5">
        <p className="m-0 text-sm font-semibold text-[var(--fg)]">
          {verifie
            ? `${score} / ${cartes.length} ${pluriel(score, "association")} ${pluriel(score, "juste")}`
            : `${nbChoisies} / ${cartes.length} ${pluriel(nbChoisies, "carte")} ${pluriel(nbChoisies, "associée")}`}
        </p>
        <div className="flex gap-2">
          {!verifie && (
            <button
              type="button"
              disabled={!complet}
              onClick={() => setVerifie(true)}
              className={`rounded-xl px-5 py-2 font-semibold text-[var(--accent-fg)] ${
                complet ? "bg-[var(--accent)]" : "cursor-not-allowed bg-[var(--subtle)] opacity-50"
              }`}
            >
              Vérifier
            </button>
          )}
          {verifie && score < cartes.length && (
            <button
              type="button"
              onClick={reessayer}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Corriger les erreurs
            </button>
          )}
          {(verifie || nbChoisies > 0) && (
            <button
              type="button"
              onClick={recommencer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--fg)]"
            >
              <RotateCcw size={14} aria-hidden />
              Recommencer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
