'use client';

import { useState } from 'react';
import TableauCroise from './TableauCroise';

/**
 * Neurone artificiel à deux entrées (parcours IA et informatique, chapitre 7).
 * Somme pondérée des entrées, comparée à un seuil : sortie 1 si elle atteint le seuil, 0 sinon.
 * Les poids et le seuil sont les paramètres ; l'élève les règle à la main pour réduire les erreurs
 * sur des exemples étiquetés (arrosage automatique : humidité du sol et température, relevées par des capteurs).
 * Aucune fonction d'activation, aucun entraînement automatique : c'est hors programme.
 */

type Point = { h: number; t: number; arroser: boolean };

/** Étiquettes données par une jardinière ; séparables par -0,5 × humidité + 1 × température ≥ 5. */
const POINTS: Point[] = [
  { h: 15, t: 30, arroser: true },
  { h: 20, t: 22, arroser: true },
  { h: 10, t: 18, arroser: true },
  { h: 30, t: 28, arroser: true },
  { h: 25, t: 34, arroser: true },
  { h: 40, t: 33, arroser: true },
  { h: 35, t: 24, arroser: true },
  { h: 12, t: 12, arroser: true },
  { h: 60, t: 30, arroser: false },
  { h: 70, t: 20, arroser: false },
  { h: 50, t: 25, arroser: false },
  { h: 45, t: 18, arroser: false },
  { h: 80, t: 34, arroser: false },
  { h: 30, t: 14, arroser: false },
  { h: 55, t: 12, arroser: false },
  { h: 20, t: 8, arroser: false },
  { h: 65, t: 27, arroser: false },
  { h: 40, t: 22, arroser: false },
];

const CLASSES: [string, string] = ['arroser', 'ne pas arroser'];

const W = 360;
const H = 260;
const M = { left: 40, right: 12, top: 12, bottom: 34 };
const HMAX = 90;
const TMAX = 40;
const x = (h: number) => M.left + (h / HMAX) * (W - M.left - M.right);
const y = (t: number) => H - M.bottom - (t / TMAX) * (H - M.top - M.bottom);

const nf = (v: number) => (Math.round(v * 100) / 100).toLocaleString('fr-FR');

function sortie(p1: number, p2: number, seuil: number, h: number, t: number) {
  return p1 * h + p2 * t >= seuil;
}

/** Segment de la droite p1·h + p2·t = seuil, coupé au cadre du graphique. */
function frontiere(p1: number, p2: number, seuil: number): [number, number, number, number] | null {
  const pts: [number, number][] = [];
  if (p2 !== 0) {
    for (const h of [0, HMAX]) {
      const t = (seuil - p1 * h) / p2;
      if (t >= 0 && t <= TMAX) pts.push([h, t]);
    }
  }
  if (p1 !== 0) {
    for (const t of [0, TMAX]) {
      const h = (seuil - p2 * t) / p1;
      if (h >= 0 && h <= HMAX) pts.push([h, t]);
    }
  }
  if (pts.length < 2) return null;
  return [x(pts[0][0]), y(pts[0][1]), x(pts[1][0]), y(pts[1][1])];
}

function Curseur({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>
        {label} : <strong>{nf(value)}</strong>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export default function Neurone() {
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(1);
  const [seuil, setSeuil] = useState(25);
  const [choisi, setChoisi] = useState(0);

  const predictions = POINTS.map((p) => sortie(p1, p2, seuil, p.h, p.t));
  const effectifs: [number, number, number, number] = [0, 0, 0, 0];
  POINTS.forEach((p, i) => {
    effectifs[p.arroser ? (predictions[i] ? 0 : 1) : predictions[i] ? 2 : 3] += 1;
  });
  const erreurs = effectifs[1] + effectifs[2];
  const point = POINTS[choisi];
  const somme = p1 * point.h + p2 * point.t;
  const ligne = frontiere(p1, p2, seuil);

  return (
    <div className="not-prose my-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--fg)]">
      <p className="m-0 mb-1 text-sm font-semibold">Un neurone pour l&apos;arrosage automatique</p>
      <p className="m-0 mb-3 text-xs text-[var(--muted)]">
        Deux capteurs mesurent l&apos;humidité du sol (en %) et la température (en °C). Le neurone calcule
        p₁ × humidité + p₂ × température, compare ce nombre au seuil, et sa sortie commande la pompe : 1 = arroser, 0 = ne pas arroser.
      </p>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Exemples placés selon l'humidité et la température">
            <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} fill="none" stroke="var(--border)" />
            {[0, 20, 40, 60, 80].map((h) => (
              <text key={h} x={x(h)} y={H - M.bottom + 14} fontSize="10" textAnchor="middle" fill="var(--muted)">{h}</text>
            ))}
            {[0, 10, 20, 30, 40].map((t) => (
              <text key={t} x={M.left - 6} y={y(t) + 3} fontSize="10" textAnchor="end" fill="var(--muted)">{t}</text>
            ))}
            <text x={(M.left + W - M.right) / 2} y={H - 4} fontSize="11" textAnchor="middle" fill="var(--muted)">humidité du sol (%)</text>
            <text x={10} y={(M.top + H - M.bottom) / 2} fontSize="11" textAnchor="middle" fill="var(--muted)" transform={`rotate(-90 10 ${(M.top + H - M.bottom) / 2})`}>
              température (°C)
            </text>
            {ligne && <line x1={ligne[0]} y1={ligne[1]} x2={ligne[2]} y2={ligne[3]} stroke="var(--accent)" strokeWidth="2" strokeDasharray="6 4" />}
            {POINTS.map((p, i) => {
              const faux = predictions[i] !== p.arroser;
              const couleur = p.arroser ? '#2563eb' : '#d97706';
              return (
                <g key={i} onClick={() => setChoisi(i)} style={{ cursor: 'pointer' }}>
                  {p.arroser ? (
                    <circle cx={x(p.h)} cy={y(p.t)} r={6} fill={couleur} />
                  ) : (
                    <rect x={x(p.h) - 5.5} y={y(p.t) - 5.5} width={11} height={11} fill={couleur} />
                  )}
                  {faux && <circle cx={x(p.h)} cy={y(p.t)} r={10} fill="none" stroke="#dc2626" strokeWidth="2" />}
                  {i === choisi && <circle cx={x(p.h)} cy={y(p.t)} r={13} fill="none" stroke="var(--fg)" strokeWidth="1" strokeDasharray="2 2" />}
                </g>
              );
            })}
          </svg>
          <p className="m-0 text-xs text-[var(--muted)]">
            <span style={{ color: '#2563eb' }}>●</span> étiquette « arroser » · <span style={{ color: '#d97706' }}>■</span> étiquette « ne pas arroser » ·
            cerclé de rouge : erreur du neurone · pointillés : là où la somme vaut exactement le seuil. Cliquer sur un exemple pour voir le calcul.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Curseur label="Poids p₁ (humidité)" value={p1} min={-2} max={2} step={0.1} onChange={setP1} />
          <Curseur label="Poids p₂ (température)" value={p2} min={-2} max={2} step={0.1} onChange={setP2} />
          <Curseur label="Seuil" value={seuil} min={-40} max={40} step={1} onChange={setSeuil} />
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm">
            <p className="m-0 mb-1 font-semibold">
              Exemple choisi : humidité {point.h} %, température {point.t} °C
            </p>
            <p className="m-0">
              {nf(p1)} × {point.h} + {nf(p2)} × {point.t} = <strong>{nf(somme)}</strong>
            </p>
            <p className="m-0">
              {nf(somme)} {somme >= seuil ? '≥' : '<'} {nf(seuil)}, donc sortie <strong>{somme >= seuil ? '1 (arroser)' : '0 (ne pas arroser)'}</strong>
            </p>
            <p className="m-0 text-[var(--muted)]">Étiquette : {point.arroser ? 'arroser' : 'ne pas arroser'}</p>
          </div>
          <p className="m-0 text-sm">
            <strong>{erreurs} erreur{erreurs > 1 ? 's' : ''}</strong> sur {POINTS.length} exemples.
            {erreurs === 0 && ' Tous les exemples sont bien classés.'}
          </p>
        </div>
      </div>

      <TableauCroise classes={CLASSES} effectifs={effectifs} sansBascule />
    </div>
  );
}
