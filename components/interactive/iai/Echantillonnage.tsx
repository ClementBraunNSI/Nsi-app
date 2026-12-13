'use client';

import React, { useMemo, useRef, useState } from 'react';

/**
 * Échantillonnage et quantification d'une grandeur mesurée par un capteur.
 * - mode « temperature » : une journée de température (avec une averse orageuse vers 16 h),
 *   relevée toutes les 1, 2, 3, 6 ou 12 heures, au dixième de degré, au degré ou à 5 °C près ;
 * - mode « son » : quelques millisecondes d'un son, mesuré plus ou moins souvent et sur plus ou moins de bits,
 *   avec une écoute du résultat (Web Audio, aucun fichier chargé).
 * Le widget affiche le nombre de mesures, les bits par mesure et la quantité de données (puissances de 10).
 */

type Mode = 'temperature' | 'son';

export interface EchantillonnageProps {
  mode?: Mode;
}

const W = 640;
const H = 280;
const M = { left: 46, right: 14, top: 14, bottom: 34 };
const PW = W - M.left - M.right;
const PH = H - M.top - M.bottom;

// Température : une journée, de 0 h à 24 h.
const TEMP_MIN = -20; // plage du capteur, pour compter les bits par mesure
const TEMP_MAX = 50;
function temperature(t: number) {
  return 13 - 5 * Math.cos((2 * Math.PI * (t - 3)) / 24) - 7 * Math.exp(-(((t - 16) / 0.8) ** 2));
}
const INTERVALLES = [1, 2, 3, 6, 12];
const PRECISIONS = [0.1, 1, 5];

// Son : une petite mélodie (la, do dièse, mi, la), chaque note avec une harmonique.
const NOTES = [440, 554.37, 659.25, 880];
const NOTE_DUREE = 0.35;
function son(t: number) {
  const index = Math.min(NOTES.length - 1, Math.max(0, Math.floor(t / NOTE_DUREE)));
  const f = NOTES[index];
  return 0.62 * Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * 2 * f * t + 0.6);
}
const CADENCES = [2000, 4000, 8000, 16000, 44100];
const BITS_SON = [2, 3, 4, 8, 16];
const FENETRE_SON = 0.005; // 5 ms affichées

const nf = (value: number, digits = 1) =>
  value.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: digits });

function octets(n: number) {
  if (n < 1000) return `${nf(n, 0)} octet${n >= 2 ? 's' : ''}`;
  if (n < 1e6) return `${nf(n / 1e3)} ko`;
  if (n < 1e9) return `${nf(n / 1e6)} Mo`;
  return `${nf(n / 1e9)} Go`;
}

function bitsPour(valeurs: number) {
  return Math.max(1, Math.ceil(Math.log2(valeurs)));
}

function quantifieSon(v: number, bits: number) {
  const niveaux = 2 ** bits;
  const x = Math.round(((Math.max(-1, Math.min(1, v)) + 1) / 2) * (niveaux - 1));
  return (x / (niveaux - 1)) * 2 - 1;
}

function Choix<T extends number>({
  titre,
  valeurs,
  valeur,
  libelle,
  onChange,
}: {
  titre: string;
  valeurs: T[];
  valeur: T;
  libelle: (v: T) => string;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{titre}</div>
      <div className="flex flex-wrap gap-1.5">
        {valeurs.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={v === valeur}
            className={`rounded-lg border px-2.5 py-1 text-sm font-medium transition-colors ${
              v === valeur
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]'
            }`}
          >
            {libelle(v)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Stat({ titre, valeur }: { titre: string; valeur: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
      <div className="text-xs text-[var(--muted)]">{titre}</div>
      <div className="text-base font-semibold text-[var(--fg)]">{valeur}</div>
    </div>
  );
}

export default function Echantillonnage({ mode = 'temperature' }: EchantillonnageProps) {
  const estSon = mode === 'son';
  const [intervalle, setIntervalle] = useState(1);
  const [precision, setPrecision] = useState(0.1);
  const [cadence, setCadence] = useState(8000);
  const [bits, setBits] = useState(4);
  const [reel, setReel] = useState(true);
  const audio = useRef<AudioContext | null>(null);

  const vue = useMemo(() => {
    if (!estSon) {
      const x = (t: number) => M.left + (t / 24) * PW;
      const y = (v: number) => M.top + ((20 - v) / 15) * PH; // de 5 °C à 20 °C
      const fine = Array.from({ length: 481 }, (_, i) => i / 20);
      const reelle = fine.map((t) => `${x(t).toFixed(1)},${y(temperature(t)).toFixed(1)}`).join(' ');
      const mesures = Array.from({ length: Math.floor(24 / intervalle) + 1 }, (_, i) => {
        const t = i * intervalle;
        return { t, v: Math.round(temperature(t) / precision) * precision };
      });
      const reconstruite = mesures.map((m) => `${x(m.t).toFixed(1)},${y(m.v).toFixed(1)}`).join(' ');
      // Écart maximal entre la courbe tracée à partir des mesures (segments) et la réalité.
      let ecart = 0;
      for (const t of fine) {
        const i = Math.min(mesures.length - 2, Math.floor(t / intervalle));
        const a = mesures[i];
        const b = mesures[i + 1];
        const v = a.v + ((b.v - a.v) * (t - a.t)) / (b.t - a.t);
        ecart = Math.max(ecart, Math.abs(v - temperature(t)));
      }
      const parMesure = bitsPour(Math.round((TEMP_MAX - TEMP_MIN) / precision) + 1);
      const nbJour = 24 / intervalle; // la mesure de 24 h est celle de 0 h le lendemain
      const gridX = [0, 3, 6, 9, 12, 15, 18, 21, 24].map((t) => ({ pos: x(t), label: `${t} h` }));
      const gridY = [5, 10, 15, 20].map((v) => ({ pos: y(v), label: `${v} °C` }));
      return {
        reelle,
        reconstruite,
        points: mesures.map((m) => ({ cx: x(m.t), cy: y(m.v) })),
        gridX,
        gridY,
        niveaux: [] as number[],
        stats: [
          { titre: 'Mesures par jour', valeur: nf(nbJour, 0) },
          { titre: 'Bits par mesure', valeur: String(parMesure) },
          { titre: 'Données par an', valeur: octets((nbJour * 365 * parMesure) / 8) },
          { titre: 'Écart maximal avec la réalité', valeur: `${nf(ecart)} °C` },
        ],
      };
    }

    const x = (t: number) => M.left + (t / FENETRE_SON) * PW;
    const y = (v: number) => M.top + ((1.05 - v) / 2.1) * PH;
    const fine = Array.from({ length: 801 }, (_, i) => (i / 800) * FENETRE_SON);
    const reelle = fine.map((t) => `${x(t).toFixed(1)},${y(son(t)).toFixed(1)}`).join(' ');
    const pas = 1 / cadence;
    const n = Math.floor(FENETRE_SON / pas) + 1;
    const mesures = Array.from({ length: n }, (_, i) => ({ t: i * pas, v: quantifieSon(son(i * pas), bits) }));
    // Le son restitué garde chaque mesure jusqu'à la suivante : une courbe en escalier.
    const escalier: string[] = [];
    mesures.forEach((m, i) => {
      const fin = i + 1 < mesures.length ? mesures[i + 1].t : FENETRE_SON;
      escalier.push(`${x(m.t).toFixed(1)},${y(m.v).toFixed(1)}`, `${x(Math.min(fin, FENETRE_SON)).toFixed(1)},${y(m.v).toFixed(1)}`);
    });
    const gridX = [0, 1, 2, 3, 4, 5].map((ms) => ({ pos: x(ms / 1000), label: `${ms} ms` }));
    const gridY = [-1, 0, 1].map((v) => ({ pos: y(v), label: String(v) }));
    const niveaux = bits <= 4 ? Array.from({ length: 2 ** bits }, (_, i) => y((i / (2 ** bits - 1)) * 2 - 1)) : [];
    return {
      reelle,
      reconstruite: escalier.join(' '),
      points: mesures.map((m) => ({ cx: x(m.t), cy: y(m.v) })),
      gridX,
      gridY,
      niveaux,
      stats: [
        { titre: 'Mesures par seconde', valeur: nf(cadence, 0) },
        { titre: 'Bits par mesure', valeur: String(bits) },
        { titre: 'Valeurs possibles', valeur: nf(2 ** bits, 0) },
        { titre: 'Une minute de son', valeur: octets((cadence * bits * 60) / 8) },
      ],
    };
  }, [estSon, intervalle, precision, cadence, bits]);

  const ecouter = (numerise: boolean) => {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!audio.current) audio.current = new Ctx();
    const ctx = audio.current;
    const duree = NOTES.length * NOTE_DUREE;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(duree * rate), rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      let v = son(t);
      if (numerise) {
        const tm = Math.floor(t * cadence) / cadence; // dernière mesure faite
        v = quantifieSon(son(tm), bits);
      }
      const fondu = Math.min(1, t / 0.02, (duree - t) / 0.02);
      data[i] = 0.25 * v * fondu;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    void ctx.resume();
    source.start();
  };

  return (
    <div className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-3">
        <div className="text-base font-semibold text-[var(--fg)]">
          {estSon ? 'Numériser un son' : 'Relever la température d’une journée'}
        </div>
        <div className="text-sm text-[var(--muted)]">
          {estSon
            ? 'Le micro mesure la pression de l’air. Choisir combien de mesures par seconde et sur combien de bits.'
            : 'Le capteur mesure la température. Choisir tous les combien et avec quelle précision.'}
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          {estSon ? (
            <>
              <Choix titre="Échantillonnage : mesures par seconde" valeurs={CADENCES} valeur={cadence} libelle={(v) => nf(v, 0)} onChange={setCadence} />
              <Choix titre="Quantification : bits par mesure" valeurs={BITS_SON} valeur={bits} libelle={(v) => `${v} bits`} onChange={setBits} />
            </>
          ) : (
            <>
              <Choix titre="Échantillonnage : une mesure toutes les" valeurs={INTERVALLES} valeur={intervalle} libelle={(v) => `${v} h`} onChange={setIntervalle} />
              <Choix titre="Quantification : valeur arrondie" valeurs={PRECISIONS} valeur={precision} libelle={(v) => `à ${nf(v)} °C`} onChange={setPrecision} />
            </>
          )}
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={estSon ? 'Courbe du son et mesures' : 'Courbe de température et mesures'}>
          <rect x={M.left} y={M.top} width={PW} height={PH} fill="var(--surface-2)" rx="6" />
          {vue.niveaux.map((pos, i) => (
            <line key={`n${i}`} x1={M.left} x2={M.left + PW} y1={pos} y2={pos} stroke="var(--accent)" strokeOpacity="0.18" strokeDasharray="3 4" />
          ))}
          {vue.gridY.map((g) => (
            <g key={`y${g.label}`}>
              <line x1={M.left} x2={M.left + PW} y1={g.pos} y2={g.pos} stroke="var(--border)" />
              <text x={M.left - 6} y={g.pos + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{g.label}</text>
            </g>
          ))}
          {vue.gridX.map((g) => (
            <g key={`x${g.label}`}>
              <line x1={g.pos} x2={g.pos} y1={M.top} y2={M.top + PH} stroke="var(--border)" />
              <text x={g.pos} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">{g.label}</text>
            </g>
          ))}
          {reel && <polyline points={vue.reelle} fill="none" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="5 4" />}
          <polyline points={vue.reconstruite} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinejoin="round" />
          {vue.points.length <= 120 &&
            vue.points.map((p, i) => <circle key={i} cx={p.cx} cy={p.cy} r="3.6" fill="var(--accent)" stroke="var(--surface)" strokeWidth="1.2" />)}
        </svg>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={reel} onChange={(e) => setReel(e.target.checked)} className="accent-[var(--accent)]" />
            Afficher la grandeur réelle (pointillés)
          </label>
          <span>
            Trait plein : {estSon ? 'le son reconstitué à partir des mesures' : 'la courbe tracée à partir des mesures'}.
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {vue.stats.map((s) => (
            <Stat key={s.titre} titre={s.titre} valeur={s.valeur} />
          ))}
        </div>

        {estSon && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => ecouter(false)} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--fg)] hover:border-[var(--accent)]">
              Écouter le son de référence
            </button>
            <button type="button" onClick={() => ecouter(true)} className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]">
              Écouter le son numérisé
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
