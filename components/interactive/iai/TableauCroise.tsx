'use client';

import { useState } from 'react';

/**
 * Tableau croisé des erreurs à deux classes, en effectifs ou en fréquences.
 * La première classe est la classe « positive » : un faux positif est un exemple de la seconde classe
 * classé dans la première, un faux négatif l'inverse. Aucun autre indicateur que le taux de réussite.
 *
 * Dans un fichier MDX, seules les props texte passent :
 *   <TableauCroise classes="indésirable|légitime" effectifs="8;2;1;9" />
 * `effectifs` se lit ligne par ligne (réalité), colonne par colonne (classement) :
 *   réel 1re classe classé 1re, réel 1re classé 2e, réel 2e classé 1re, réel 2e classé 2e.
 */

type Quatre = [number, number, number, number];

export type TableauCroiseProps = {
  classes?: string | [string, string];
  effectifs?: string | Quatre;
  titre?: string;
  /** Affichage initial en fréquences (attribut sans valeur dans le MDX). */
  frequences?: boolean | string;
  /** Masque le bouton effectifs / fréquences. */
  sansBascule?: boolean | string;
};

function lireClasses(valeur: TableauCroiseProps['classes']): [string, string] {
  if (Array.isArray(valeur)) return valeur;
  const morceaux = (valeur ?? '').split('|').map((m) => m.trim()).filter(Boolean);
  return morceaux.length >= 2 ? [morceaux[0], morceaux[1]] : ['positif', 'négatif'];
}

function lireEffectifs(valeur: TableauCroiseProps['effectifs']): Quatre {
  if (Array.isArray(valeur)) return valeur;
  const n = (valeur ?? '')
    .split(/[;,\s|]+/)
    .filter(Boolean)
    .map((m) => Math.max(0, Math.round(Number(m)) || 0));
  return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 0];
}

function oui(valeur: boolean | string | undefined) {
  return valeur === true || valeur === '' || valeur === 'true' || valeur === 'oui';
}

export function pourcent(part: number, total: number) {
  if (total === 0) return '–';
  const p = Math.round((part / total) * 1000) / 10;
  return `${String(p).replace('.', ',')} %`;
}

export default function TableauCroise({ classes, effectifs, titre, frequences, sansBascule }: TableauCroiseProps) {
  const [c1, c2] = lireClasses(classes);
  const [a, b, c, d] = lireEffectifs(effectifs);
  const [enFreq, setEnFreq] = useState(oui(frequences));
  const total = a + b + c + d;
  const val = (n: number) => (enFreq ? pourcent(n, total) : String(n));

  const cellule = 'border border-[var(--border)] px-3 py-2 text-center';
  const juste = { background: 'color-mix(in srgb, #16a34a 12%, transparent)' };
  const faux = { background: 'color-mix(in srgb, #dc2626 12%, transparent)' };

  return (
    <div className="not-prose my-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--fg)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-sm font-semibold">{titre ?? 'Tableau croisé des erreurs'}</p>
        {!oui(sansBascule) && (
          <div className="inline-flex overflow-hidden rounded-full border border-[var(--border)] text-xs font-semibold">
            {[false, true].map((f) => (
              <button
                key={String(f)}
                type="button"
                onClick={() => setEnFreq(f)}
                aria-pressed={enFreq === f}
                className="px-3 py-1"
                style={enFreq === f ? { background: 'var(--accent)', color: 'var(--accent-fg)' } : { color: 'var(--muted)' }}
              >
                {f ? 'Fréquences' : 'Effectifs'}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={`${cellule} text-[var(--muted)]`} />
              <th className={cellule}>Classé « {c1} »</th>
              <th className={cellule}>Classé « {c2} »</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th className={`${cellule} text-left`}>En réalité « {c1} »</th>
              <td className={cellule} style={juste}>
                <span className="text-base font-bold">{val(a)}</span>
                <span className="block text-xs text-[var(--muted)]">bien classé</span>
              </td>
              <td className={cellule} style={faux}>
                <span className="text-base font-bold">{val(b)}</span>
                <span className="block text-xs text-[var(--muted)]">faux négatif</span>
              </td>
            </tr>
            <tr>
              <th className={`${cellule} text-left`}>En réalité « {c2} »</th>
              <td className={cellule} style={faux}>
                <span className="text-base font-bold">{val(c)}</span>
                <span className="block text-xs text-[var(--muted)]">faux positif</span>
              </td>
              <td className={cellule} style={juste}>
                <span className="text-base font-bold">{val(d)}</span>
                <span className="block text-xs text-[var(--muted)]">bien classé</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mb-0 mt-3 text-sm text-[var(--muted)]">
        {total} exemple{total > 1 ? 's' : ''} · taux de réussite : <strong className="text-[var(--fg)]">{pourcent(a + d, total)}</strong>
        {' '}({a + d} bien classé{a + d > 1 ? 's' : ''} sur {total}) · classe positive : « {c1} »
      </p>
    </div>
  );
}
