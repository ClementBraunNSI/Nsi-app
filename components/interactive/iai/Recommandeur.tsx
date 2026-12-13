"use client";

import React, { useMemo, useState } from "react";
import { Check, Eye, Play, RotateCcw } from "lucide-react";

/**
 * RenardTube : un tableau de goûts fictif (8 utilisateurs, 10 vidéos) et des règles de recommandation écrites.
 * Les deux règles du programme : « utilisateurs ayant le plus de vidéos aimées en commun » et « contenus proches »
 * (même thème qu'une vidéo déjà aimée). Deux règles de comparaison, facultatives : « temps passé » et « diversité ».
 * Tout est calculé dans la page, sans aucun appel réseau.
 */

type RegleId = "communs" | "proches" | "temps" | "diversite";

interface Video {
  id: string;
  titre: string;
  theme: string;
  minutes: number;
}

const VIDEOS: Video[] = [
  { id: "V1", titre: "Le renard roux en hiver", theme: "Nature", minutes: 4 },
  { id: "V2", titre: "Visite d'un terrier", theme: "Nature", minutes: 6 },
  { id: "V3", titre: "Les chouettes de la nuit", theme: "Nature", minutes: 5 },
  { id: "V4", titre: "Coder un jeu en Python", theme: "Code", minutes: 12 },
  { id: "V5", titre: "Le binaire en 5 minutes", theme: "Code", minutes: 5 },
  { id: "V6", titre: "Un circuit dans Minecraft", theme: "Jeux", minutes: 15 },
  { id: "V7", titre: "Record de vitesse sur Mario", theme: "Jeux", minutes: 9 },
  { id: "V8", titre: "Crêpes inratables", theme: "Cuisine", minutes: 3 },
  { id: "V9", titre: "Pizza maison", theme: "Cuisine", minutes: 7 },
  { id: "V10", titre: "Les plus beaux buts de la saison", theme: "Sport", minutes: 18 },
];

const GOUTS_INITIAUX: Record<string, string[]> = {
  Alix: ["V1", "V2", "V4"],
  Bilal: ["V1", "V2", "V3", "V8"],
  Chloé: ["V4", "V5", "V6"],
  Dimitri: ["V5", "V6", "V7"],
  Emma: ["V6", "V7", "V10"],
  Farah: ["V2", "V3", "V9"],
  Gabin: ["V8", "V9", "V10"],
  Hugo: ["V4", "V6", "V7", "V10"],
};

const UTILISATEURS = Object.keys(GOUTS_INITIAUX);

const COULEURS: Record<string, string> = {
  Nature: "#2f9e44",
  Code: "#1c7ed6",
  Jeux: "#ae3ec9",
  Cuisine: "#e8590c",
  Sport: "#e03131",
};

const REGLES: Record<RegleId, { nom: string; enonce: string }> = {
  communs: {
    nom: "Goûts en commun",
    enonce:
      "Repérer le ou les utilisateurs qui ont le plus de vidéos aimées en commun avec la personne, puis proposer les vidéos qu'ils ont aimées et qu'elle n'a pas encore aimées.",
  },
  proches: {
    nom: "Contenus proches",
    enonce:
      "Proposer les vidéos non encore aimées dont le thème est celui d'au moins une vidéo déjà aimée.",
  },
  temps: {
    nom: "Temps passé",
    enonce:
      "Proposer les 3 vidéos non encore aimées que les utilisateurs regardent le plus longtemps en moyenne.",
  },
  diversite: {
    nom: "Diversité",
    enonce:
      "Pour chaque thème jamais aimé par la personne, proposer la première vidéo de ce thème dans le catalogue.",
  },
};

const video = (id: string) => VIDEOS.find((v) => v.id === id) as Video;

function enCommun(gouts: Record<string, string[]>, a: string, b: string) {
  return gouts[a].filter((v) => gouts[b].includes(v)).length;
}

function themesVus(gouts: Record<string, string[]>, nom: string) {
  const themes: string[] = [];
  for (const id of gouts[nom]) {
    const t = video(id).theme;
    if (!themes.includes(t)) themes.push(t);
  }
  return themes;
}

/** Vidéos proposées à `nom` par la règle, dans l'ordre où la règle les range. */
function proposer(gouts: Record<string, string[]>, nom: string, regle: RegleId): string[] {
  const nonVues = VIDEOS.map((v) => v.id).filter((id) => !gouts[nom].includes(id));
  if (regle === "communs") {
    const autres = UTILISATEURS.filter((u) => u !== nom);
    const meilleur = Math.max(...autres.map((u) => enCommun(gouts, nom, u)));
    const res: string[] = [];
    for (const u of autres) {
      if (enCommun(gouts, nom, u) !== meilleur) continue;
      for (const id of gouts[u]) if (!gouts[nom].includes(id) && !res.includes(id)) res.push(id);
    }
    return res;
  }
  if (regle === "proches") {
    const themes = themesVus(gouts, nom);
    return nonVues.filter((id) => themes.includes(video(id).theme));
  }
  if (regle === "temps") {
    return [...nonVues].sort((a, b) => video(b).minutes - video(a).minutes).slice(0, 3);
  }
  const deja = themesVus(gouts, nom);
  const res: string[] = [];
  for (const id of nonVues) {
    const t = video(id).theme;
    if (!deja.includes(t)) {
      res.push(id);
      deja.push(t);
    }
  }
  return res;
}

function Pastille({ theme }: { theme: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
      style={{ background: `${COULEURS[theme]}22`, color: "var(--fg)" }}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: COULEURS[theme] }} aria-hidden />
      {theme}
    </span>
  );
}

interface RecommandeurProps {
  /** Règle choisie au départ. */
  regle?: RegleId;
  /** Utilisateur sélectionné au départ. */
  utilisateur?: string;
  /** Règles proposées, séparées par des virgules (par défaut « communs,proches »). */
  regles?: string;
  /** Les goûts se cochent et se décochent dans le tableau (vrai par défaut). */
  modifiable?: boolean;
}

export default function Recommandeur({
  regle = "communs",
  utilisateur = "Alix",
  regles = "communs,proches",
  modifiable = true,
}: RecommandeurProps) {
  const choix = regles
    .split(",")
    .map((r) => r.trim())
    .filter((r): r is RegleId => r in REGLES);
  const disponibles: RegleId[] = choix.length ? choix : ["communs", "proches"];

  const [gouts, setGouts] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(UTILISATEURS.map((u) => [u, [...GOUTS_INITIAUX[u]]])),
  );
  const [nom, setNom] = useState(UTILISATEURS.includes(utilisateur) ? utilisateur : "Alix");
  const [regleActive, setRegleActive] = useState<RegleId>(disponibles.includes(regle) ? regle : disponibles[0]);
  const [tours, setTours] = useState<string[]>([]);
  const [visibilite, setVisibilite] = useState(false);

  const propositions = useMemo(() => proposer(gouts, nom, regleActive), [gouts, nom, regleActive]);
  const autres = UTILISATEURS.filter((u) => u !== nom);
  const communs = autres.map((u) => ({ u, n: enCommun(gouts, nom, u) }));
  const meilleur = Math.max(...communs.map((c) => c.n));
  const voisins = regleActive === "communs" ? communs.filter((c) => c.n === meilleur).map((c) => c.u) : [];
  const vus = themesVus(gouts, nom);

  const comptes = useMemo(() => {
    const c: Record<string, number> = Object.fromEntries(VIDEOS.map((v) => [v.id, 0]));
    for (const u of UTILISATEURS) for (const id of proposer(gouts, u, regleActive)) c[id] += 1;
    return c;
  }, [gouts, regleActive]);

  const basculer = (u: string, id: string) => {
    if (!modifiable) return;
    setGouts((g) => ({ ...g, [u]: g[u].includes(id) ? g[u].filter((x) => x !== id) : [...g[u], id] }));
    setTours([]);
  };

  const regarder = () => {
    const id = propositions[0];
    if (!id) return;
    setGouts((g) => ({ ...g, [nom]: [...g[nom], id] }));
    setTours((t) => [...t, id]);
  };

  const reinitialiser = () => {
    setGouts(Object.fromEntries(UTILISATEURS.map((u) => [u, [...GOUTS_INITIAUX[u]]])));
    setTours([]);
  };

  const changerNom = (u: string) => {
    setNom(u);
    setTours([]);
  };

  return (
    <div className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-4">
        <p className="m-0 text-base font-semibold">RenardTube : le tableau des goûts</p>
        <p className="m-0 mt-1 text-sm text-[var(--muted)]">
          Une coche signifie « a aimé la vidéo ».
          {modifiable ? " Cliquer sur une case pour changer un goût, sur un prénom pour choisir l'utilisateur." : " Cliquer sur un prénom pour choisir l'utilisateur."}
        </p>
      </div>

      <div className="overflow-x-auto px-3 py-4 sm:px-5">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="px-2 py-1 text-left text-xs font-semibold text-[var(--muted)]">Utilisateur</th>
              {VIDEOS.map((v) => (
                <th key={v.id} className="px-1 py-1 text-center text-xs font-semibold" title={`${v.titre} (${v.theme})`}>
                  <div>{v.id}</div>
                  <div className="mx-auto mt-1 h-1.5 w-6 rounded-full" style={{ background: COULEURS[v.theme] }} aria-hidden />
                </th>
              ))}
              {regleActive === "communs" && (
                <th className="px-2 py-1 text-center text-xs font-semibold text-[var(--muted)]">En commun</th>
              )}
            </tr>
          </thead>
          <tbody>
            {UTILISATEURS.map((u) => {
              const choisi = u === nom;
              const voisin = voisins.includes(u);
              return (
                <tr
                  key={u}
                  className={choisi ? "bg-[var(--accent-soft)]" : voisin ? "bg-[var(--surface-2)]" : ""}
                >
                  <td className="px-2 py-1">
                    <button
                      type="button"
                      onClick={() => changerNom(u)}
                      className={`rounded-md px-2 py-0.5 text-left text-sm ${choisi ? "font-bold text-[var(--accent)]" : "font-medium hover:text-[var(--accent)]"}`}
                    >
                      {u}
                    </button>
                  </td>
                  {VIDEOS.map((v) => {
                    const aime = gouts[u].includes(v.id);
                    const propose = choisi && propositions.includes(v.id);
                    return (
                      <td key={v.id} className="px-1 py-1 text-center">
                        <button
                          type="button"
                          onClick={() => basculer(u, v.id)}
                          aria-pressed={aime}
                          aria-label={`${u} ${aime ? "aime" : "n'a pas aimé"} ${v.id}`}
                          disabled={!modifiable}
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-md border transition ${
                            aime
                              ? "border-transparent text-white"
                              : propose
                                ? "border-[var(--accent)] border-dashed"
                                : "border-[var(--border)]"
                          } ${modifiable ? "cursor-pointer hover:border-[var(--accent)]" : "cursor-default"}`}
                          style={aime ? { background: COULEURS[v.theme] } : undefined}
                        >
                          {aime ? <Check size={15} strokeWidth={3} aria-hidden /> : propose ? <span className="text-[10px] font-bold text-[var(--accent)]">?</span> : null}
                        </button>
                      </td>
                    );
                  })}
                  {regleActive === "communs" && (
                    <td className="px-2 py-1 text-center font-mono text-sm">
                      {choisi ? "" : enCommun(gouts, nom, u)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
          {VIDEOS.map((v) => (
            <span key={v.id}>
              <strong className="text-[var(--fg)]">{v.id}</strong> {v.titre}
              {disponibles.includes("temps") ? ` (${v.minutes} min)` : ""}
            </span>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.keys(COULEURS).map((t) => (
            <Pastille key={t} theme={t} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 border-t border-[var(--border)] px-5 py-4 md:grid-cols-2">
        <div>
          <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Règle appliquée</p>
          <div className="flex flex-wrap gap-2">
            {disponibles.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRegleActive(r);
                  setTours([]);
                }}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  r === regleActive
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--border)] hover:border-[var(--accent)]"
                }`}
              >
                {REGLES[r].nom}
              </button>
            ))}
          </div>
          <p className="m-0 mt-3 text-sm leading-6 text-[var(--muted)]">{REGLES[regleActive].enonce}</p>

          <p className="m-0 mt-3 text-sm">
            {regleActive === "communs" && (
              <>
                Plus grand nombre de vidéos en commun avec {nom} : <strong>{meilleur}</strong>
                {meilleur > 0 ? <>, pour {voisins.join(", ")}.</> : <>. Personne ne partage ses goûts.</>}
              </>
            )}
            {regleActive === "proches" && (
              <>Thèmes déjà aimés par {nom} : {vus.length ? <strong>{vus.join(", ")}</strong> : "aucun"}.</>
            )}
            {regleActive === "temps" && <>Les goûts de {nom} ne servent qu'à écarter les vidéos déjà aimées.</>}
            {regleActive === "diversite" && (
              <>
                Thèmes jamais aimés par {nom} :{" "}
                <strong>{Object.keys(COULEURS).filter((t) => !vus.includes(t)).join(", ") || "aucun"}</strong>.
              </>
            )}
          </p>
        </div>

        <div>
          <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Vidéos proposées à {nom}
          </p>
          {propositions.length ? (
            <ol className="m-0 list-none space-y-1.5 p-0">
              {propositions.map((id, i) => (
                <li key={id} className="flex items-center gap-2 text-sm">
                  <span className="w-5 text-right font-mono text-xs text-[var(--muted)]">{i + 1}.</span>
                  <strong>{id}</strong>
                  <span>{video(id).titre}</span>
                  <Pastille theme={video(id).theme} />
                  {regleActive === "temps" && <span className="text-xs text-[var(--muted)]">{video(id).minutes} min</span>}
                </li>
              ))}
            </ol>
          ) : (
            <p className="m-0 text-sm text-[var(--muted)]">Aucune vidéo : la règle ne propose rien.</p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={regarder}
              disabled={!propositions.length}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-40"
            >
              <Play size={14} aria-hidden /> Regarder et aimer la 1re proposition
            </button>
            <button
              type="button"
              onClick={reinitialiser}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-medium hover:border-[var(--accent)]"
            >
              <RotateCcw size={14} aria-hidden /> Tableau de départ
            </button>
          </div>
          {tours.length > 0 && (
            <p className="m-0 mt-3 text-sm text-[var(--muted)]">
              Tours joués : <strong className="text-[var(--fg)]">{tours.length}</strong> ({tours.join(", ")}). Thèmes aimés par {nom} :{" "}
              {vus.join(", ")}.
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-[var(--border)] px-5 py-4">
        <button
          type="button"
          onClick={() => setVisibilite((v) => !v)}
          aria-expanded={visibilite}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)]"
        >
          <Eye size={15} aria-hidden /> {visibilite ? "Masquer" : "Afficher"} la visibilité des vidéos
        </button>
        {visibilite && (
          <div className="mt-3">
            <p className="m-0 mb-2 text-sm text-[var(--muted)]">
              Nombre d&apos;utilisateurs (sur {UTILISATEURS.length}) à qui la règle « {REGLES[regleActive].nom} » propose chaque vidéo.
            </p>
            <div className="space-y-1">
              {VIDEOS.map((v) => (
                <div key={v.id} className="flex items-center gap-2 text-xs">
                  <span className="w-8 font-semibold">{v.id}</span>
                  <div className="h-3 flex-1 rounded-full bg-[var(--surface-2)]">
                    <div
                      className="h-3 rounded-full transition-all"
                      style={{ width: `${(comptes[v.id] / UTILISATEURS.length) * 100}%`, background: COULEURS[v.theme] }}
                    />
                  </div>
                  <span className="w-6 text-right font-mono">{comptes[v.id]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
