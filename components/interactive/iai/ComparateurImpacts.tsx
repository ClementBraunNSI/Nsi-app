"use client";

import { useState, type ReactNode } from "react";

/*
 * Comparateur d'impacts environnementaux (parcours IA et informatique, chapitre 9).
 * Deux équipements (fabrication + usage sur une durée choisie) ou deux services
 * (fourchettes d'estimations, multipliées par un nombre d'utilisations), comparés
 * indicateur par indicateur. Les valeurs sont des estimations d'exemple, arrondies.
 */

type Jeu = "equipements" | "services";

type Props = {
  /** « equipements » (par défaut) ou « services ». */
  jeu?: Jeu;
  /** Identifiant de l'élément choisi au départ à gauche. */
  gauche?: string;
  /** Identifiant de l'élément choisi au départ à droite. */
  droite?: string;
};

type Equipement = {
  id: string;
  nom: string;
  /** Fabrication (une fois) et usage (par année), pour chaque indicateur. */
  energie: [number, number];
  carbone: [number, number];
  eau: number;
  matieres: number;
};

type Fourchette = [number, number];

type Service = {
  id: string;
  nom: string;
  energie: Fourchette;
  carbone: Fourchette;
  eau: Fourchette;
};

const EQUIPEMENTS: Equipement[] = [
  { id: "telephone", nom: "Smartphone neuf", energie: [200, 5], carbone: [40, 0.3], eau: 1000, matieres: 70 },
  { id: "telephone-recond", nom: "Smartphone reconditionné", energie: [40, 5], carbone: [8, 0.3], eau: 200, matieres: 10 },
  { id: "tablette", nom: "Tablette", energie: [300, 10], carbone: [60, 0.6], eau: 1500, matieres: 100 },
  { id: "portable", nom: "Ordinateur portable", energie: [800, 30], carbone: [150, 2], eau: 4000, matieres: 300 },
  { id: "fixe", nom: "Ordinateur fixe avec écran", energie: [1500, 100], carbone: [300, 6], eau: 7000, matieres: 600 },
  { id: "television", nom: "Téléviseur grand écran", energie: [1800, 150], carbone: [350, 9], eau: 8000, matieres: 600 },
  { id: "console", nom: "Console de jeux de salon", energie: [600, 80], carbone: [100, 5], eau: 2500, matieres: 150 },
];

const SERVICES: Service[] = [
  { id: "recherche", nom: "Une recherche sur un moteur de recherche", energie: [0.03, 0.3], carbone: [0.02, 0.2], eau: [0.05, 0.5] },
  { id: "agent-court", nom: "Une demande à un agent conversationnel (réponse courte)", energie: [0.3, 3], carbone: [0.1, 2], eau: [0.3, 20] },
  { id: "agent-long", nom: "Une demande à un agent conversationnel (réponse longue, raisonnement détaillé)", energie: [3, 30], carbone: [1, 15], eau: [5, 100] },
  { id: "image", nom: "Une image générée par un modèle", energie: [1, 5], carbone: [0.5, 3], eau: [2, 30] },
  { id: "musique", nom: "1 h de musique en streaming", energie: [2, 10], carbone: [0.2, 3], eau: [2, 30] },
  { id: "video-sd", nom: "1 h de vidéo basse définition sur un téléphone", energie: [5, 20], carbone: [0.5, 8], eau: [5, 80] },
  { id: "video-hd", nom: "1 h de vidéo haute définition sur un téléphone", energie: [10, 50], carbone: [1, 20], eau: [10, 200] },
  { id: "video-tv", nom: "1 h de vidéo haute définition sur un téléviseur", energie: [80, 200], carbone: [5, 40], eau: [50, 500] },
  { id: "visio", nom: "1 h de visioconférence, caméra allumée", energie: [10, 60], carbone: [1, 20], eau: [10, 200] },
  { id: "visio-audio", nom: "1 h de visioconférence, caméra coupée", energie: [3, 20], carbone: [0.3, 6], eau: [3, 60] },
];

type Unite = { petite: string; grande: string };

const INDICATEURS_EQUIPEMENT = [
  { cle: "energie", nom: "Énergie", unite: "kWh" },
  { cle: "eau", nom: "Eau", unite: "L" },
  { cle: "matieres", nom: "Matières extraites", unite: "kg" },
  { cle: "carbone", nom: "Empreinte carbone", unite: "kg CO₂e" },
] as const;

const INDICATEURS_SERVICE: { cle: "energie" | "carbone" | "eau"; nom: string; unite: Unite }[] = [
  { cle: "energie", nom: "Énergie", unite: { petite: "Wh", grande: "kWh" } },
  { cle: "eau", nom: "Eau", unite: { petite: "mL", grande: "L" } },
  { cle: "carbone", nom: "Empreinte carbone", unite: { petite: "g CO₂e", grande: "kg CO₂e" } },
];

function nombre(x: number) {
  const chiffres = x >= 100 ? 0 : x >= 10 ? 1 : x >= 1 ? 1 : 2;
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: chiffres }).format(x);
}

/** Passe aux grandes unités (kWh, L, kg) à partir de 1 000. */
function avecUnite(x: number, unite: Unite, reference = x) {
  return reference >= 1000 ? `${nombre(x / 1000)} ${unite.grande}` : `${nombre(x)} ${unite.petite}`;
}

const COULEURS = ["var(--accent)", "#3b82a0"];

export default function ComparateurImpacts({ jeu = "equipements", gauche, droite }: Props) {
  return jeu === "services" ? (
    <ComparateurServices gauche={gauche} droite={droite} />
  ) : (
    <ComparateurEquipements gauche={gauche} droite={droite} />
  );
}

function Cadre({ titre, children, note }: { titre: string; children: ReactNode; note: string }) {
  return (
    <div className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-4">
        <h3 className="m-0 text-lg font-semibold tracking-tight text-[var(--fg)]">{titre}</h3>
      </div>
      <div className="space-y-6 p-5">{children}</div>
      <p className="m-0 border-t border-[var(--border)] px-5 py-3 text-xs leading-5 text-[var(--muted)]">{note}</p>
    </div>
  );
}

function Choix<T extends { id: string; nom: string }>({
  liste,
  valeur,
  onChange,
  couleur,
  libelle,
}: {
  liste: T[];
  valeur: string;
  onChange: (id: string) => void;
  couleur: string;
  libelle: string;
}) {
  return (
    <label className="block text-sm font-semibold text-[var(--fg)]">
      <span className="mb-1 flex items-center gap-2">
        <span className="inline-block h-3 w-3 rounded-sm" style={{ background: couleur }} />
        {libelle}
      </span>
      <select
        className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-sm font-normal text-[var(--fg)] outline-none focus:border-[var(--accent)]"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
      >
        {liste.map((x) => (
          <option key={x.id} value={x.id}>
            {x.nom}
          </option>
        ))}
      </select>
    </label>
  );
}

function trouver<T extends { id: string }>(liste: T[], id: string | undefined, defaut: number) {
  return liste.find((x) => x.id === id)?.id ?? liste[defaut].id;
}

/* ------------------------------------------------------------------ équipements */

function ComparateurEquipements({ gauche, droite }: { gauche?: string; droite?: string }) {
  const [ids, setIds] = useState<[string, string]>([trouver(EQUIPEMENTS, gauche, 0), trouver(EQUIPEMENTS, droite, 1)]);
  const [annees, setAnnees] = useState<[number, number]>([3, 3]);
  const choisis = ids.map((id) => EQUIPEMENTS.find((x) => x.id === id) ?? EQUIPEMENTS[0]);

  const valeurs = (e: Equipement, n: number) => ({
    energie: { fab: e.energie[0], usage: e.energie[1] * n },
    carbone: { fab: e.carbone[0], usage: e.carbone[1] * n },
    eau: { fab: e.eau, usage: 0 },
    matieres: { fab: e.matieres, usage: 0 },
  });
  const v = choisis.map((e, i) => valeurs(e, annees[i]));

  return (
    <Cadre
      titre="Comparer deux équipements"
      note="Estimations fournies à titre d'exemple : valeurs arrondies, inspirées des ordres de grandeur publiés (ADEME, Arcep) et simplifiées pour l'exercice. Les études réelles donnent des valeurs différentes selon les modèles et les méthodes. L'usage ne compte ici que l'électricité de l'appareil en France ; l'eau et les matières ne concernent que la fabrication."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <Choix
              liste={EQUIPEMENTS}
              valeur={ids[i]}
              couleur={COULEURS[i]}
              libelle={i === 0 ? "Équipement A" : "Équipement B"}
              onChange={(id) => setIds((old) => (i === 0 ? [id, old[1]] : [old[0], id]))}
            />
            <label className="block text-sm text-[var(--fg)]">
              Durée d'utilisation : <strong>{annees[i]} an{annees[i] > 1 ? "s" : ""}</strong>
              <input
                type="range"
                min={1}
                max={8}
                value={annees[i]}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setAnnees((old) => (i === 0 ? [n, old[1]] : [old[0], n]));
                }}
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </label>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-[var(--muted)]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded-sm bg-[var(--fg)] opacity-70" /> fabrication
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded-sm bg-[var(--fg)] opacity-25" /> usage sur la durée choisie
        </span>
      </div>

      {INDICATEURS_EQUIPEMENT.map((ind) => {
        const totaux = v.map((x) => x[ind.cle].fab + x[ind.cle].usage);
        const max = Math.max(...totaux, 1e-9);
        const unite = { petite: ind.unite, grande: ind.unite };
        const proche = Math.abs(totaux[0] - totaux[1]) <= 0.1 * Math.max(...totaux);
        const verdict = proche
          ? "Valeurs proches."
          : `Plus faible : ${totaux[0] < totaux[1] ? "A" : "B"} (${choisis[totaux[0] < totaux[1] ? 0 : 1].nom.toLowerCase()}).`;
        return (
          <div key={ind.cle}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-[var(--fg)]">
                {ind.nom} <span className="text-xs font-normal text-[var(--muted)]">({ind.unite})</span>
              </span>
              <span className="text-xs text-[var(--muted)]">{verdict}</span>
            </div>
            {[0, 1].map((i) => {
              const { fab, usage } = v[i][ind.cle];
              return (
                <div key={i} className="mb-1.5 flex items-center gap-3">
                  <span className="w-5 text-xs font-bold" style={{ color: COULEURS[i] }}>
                    {i === 0 ? "A" : "B"}
                  </span>
                  <div className="flex h-4 flex-1 overflow-hidden rounded bg-[var(--surface-2)]">
                    <div style={{ width: `${(fab / max) * 100}%`, background: COULEURS[i] }} />
                    <div style={{ width: `${(usage / max) * 100}%`, background: COULEURS[i], opacity: 0.35 }} />
                  </div>
                  <span className="w-40 text-right text-xs tabular-nums text-[var(--fg)]">
                    {avecUnite(fab + usage, unite)}
                    {ind.cle === "energie" || ind.cle === "carbone" ? (
                      <span className="block text-[var(--muted)]">
                        soit {avecUnite((fab + usage) / annees[i], unite)} par an
                      </span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
        );
      })}
    </Cadre>
  );
}

/* --------------------------------------------------------------------- services */

function ComparateurServices({ gauche, droite }: { gauche?: string; droite?: string }) {
  const [ids, setIds] = useState<[string, string]>([trouver(SERVICES, gauche, 0), trouver(SERVICES, droite, 1)]);
  const [quantites, setQuantites] = useState<[number, number]>([1, 1]);
  const choisis = ids.map((id) => SERVICES.find((x) => x.id === id) ?? SERVICES[0]);

  return (
    <Cadre
      titre="Comparer deux usages"
      note="Estimations fournies à titre d'exemple : fourchettes arrondies, inspirées d'ordres de grandeur publiés (agences publiques, études scientifiques, fournisseurs) qui varient beaucoup selon les modèles, les centres de données et le pays. Seule l'électricité consommée pendant l'usage (terminal, réseau, centre de données) est comptée, pas la fabrication des équipements : les matières extraites ne sont donc pas estimées ici."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <Choix
              liste={SERVICES}
              valeur={ids[i]}
              couleur={COULEURS[i]}
              libelle={i === 0 ? "Usage A" : "Usage B"}
              onChange={(id) => setIds((old) => (i === 0 ? [id, old[1]] : [old[0], id]))}
            />
            <label className="block text-sm text-[var(--fg)]">
              Nombre de fois
              <input
                type="number"
                min={1}
                max={1000}
                value={quantites[i]}
                onChange={(e) => {
                  const n = Math.min(1000, Math.max(1, Math.round(Number(e.target.value) || 1)));
                  setQuantites((old) => (i === 0 ? [n, old[1]] : [old[0], n]));
                }}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </label>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-[var(--muted)]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded-sm bg-[var(--fg)] opacity-70" /> jusqu'à l'estimation basse
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded-sm bg-[var(--fg)] opacity-25" /> de l'estimation basse à l'estimation haute
        </span>
      </div>

      {INDICATEURS_SERVICE.map((ind) => {
        const f = choisis.map((s, i) => [s[ind.cle][0] * quantites[i], s[ind.cle][1] * quantites[i]] as Fourchette);
        const max = Math.max(f[0][1], f[1][1], 1e-9);
        const verdict =
          f[0][1] < f[1][0]
            ? "A est plus faible, même dans le cas le moins favorable."
            : f[1][1] < f[0][0]
              ? "B est plus faible, même dans le cas le moins favorable."
              : "Les fourchettes se recouvrent : impossible de trancher avec ces estimations.";
        return (
          <div key={ind.cle}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-[var(--fg)]">{ind.nom}</span>
              <span className="text-xs text-[var(--muted)]">{verdict}</span>
            </div>
            {[0, 1].map((i) => (
              <div key={i} className="mb-1.5 flex items-center gap-3">
                <span className="w-5 text-xs font-bold" style={{ color: COULEURS[i] }}>
                  {i === 0 ? "A" : "B"}
                </span>
                <div className="flex h-4 flex-1 overflow-hidden rounded bg-[var(--surface-2)]">
                  <div style={{ width: `${(f[i][0] / max) * 100}%`, background: COULEURS[i] }} />
                  <div style={{ width: `${((f[i][1] - f[i][0]) / max) * 100}%`, background: COULEURS[i], opacity: 0.35 }} />
                </div>
                <span className="w-40 text-right text-xs tabular-nums text-[var(--fg)]">
                  {avecUnite(f[i][0], ind.unite, f[i][1])} à {avecUnite(f[i][1], ind.unite)}
                </span>
              </div>
            ))}
          </div>
        );
      })}

      <p className="m-0 rounded-xl bg-[var(--surface-2)] p-3 text-sm text-[var(--muted)]">
        Matières extraites : non estimées pour un usage isolé. Elles sont mobilisées par la fabrication des terminaux,
        des équipements de réseau et des serveurs.
      </p>
    </Cadre>
  );
}
