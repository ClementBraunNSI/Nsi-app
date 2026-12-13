'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * Une même image numérisée avec différentes précisions : nombre de pixels en largeur (définition)
 * et codage de la couleur (de 24 bits RVB à 1 bit noir et blanc). Le widget calcule le poids
 * non compressé (pixels × bits par pixel), en puissances de 10. Aucun appel réseau : l'image vient du site.
 */

export interface NumerisationProps {
  src?: string;
  alt?: string;
}

type Codage = 'rvb24' | 'rvb12' | 'rvb6' | 'rvb3' | 'gris8' | 'nb1';

const CODAGES: { id: Codage; titre: string; bits: number; detail: string }[] = [
  { id: 'rvb24', titre: 'RVB 24 bits', bits: 24, detail: '256 niveaux par composante, 3 octets par pixel' },
  { id: 'rvb12', titre: 'RVB 12 bits', bits: 12, detail: '16 niveaux par composante' },
  { id: 'rvb6', titre: 'RVB 6 bits', bits: 6, detail: '4 niveaux par composante, 64 couleurs' },
  { id: 'rvb3', titre: 'RVB 3 bits', bits: 3, detail: '2 niveaux par composante, 8 couleurs' },
  { id: 'gris8', titre: 'Gris 8 bits', bits: 8, detail: '256 niveaux de gris, 1 octet par pixel' },
  { id: 'nb1', titre: 'Noir et blanc 1 bit', bits: 1, detail: '0 = noir, 1 = blanc' },
];

const LARGEURS = [8, 16, 32, 64, 128, 256, 512, 1024];

const nf = (value: number, digits = 1) =>
  value.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: digits });

function octets(n: number) {
  if (n < 1000) return `${nf(n, 0)} octet${n >= 2 ? 's' : ''}`;
  if (n < 1e6) return `${nf(n / 1e3)} ko`;
  if (n < 1e9) return `${nf(n / 1e6)} Mo`;
  return `${nf(n / 1e9)} Go`;
}

function niveau(v: number, niveaux: number) {
  return Math.round((Math.round((v / 255) * (niveaux - 1)) / (niveaux - 1)) * 255);
}

export default function Numerisation({ src = '/content/1/tp_concours_cible_fennec.png', alt = 'Image à numériser' }: NumerisationProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [erreur, setErreur] = useState(false);
  const [largeur, setLargeur] = useState(64);
  const [codage, setCodage] = useState<Codage>('rvb24');
  const [original, setOriginal] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setImage(img);
    img.onerror = () => setErreur(true);
    img.src = src;
  }, [src]);

  const largeurMax = image ? image.naturalWidth : 1024;
  const choix = LARGEURS.filter((l) => l <= largeurMax);
  const w = Math.min(largeur, largeurMax);
  const h = image ? Math.max(1, Math.round((w * image.naturalHeight) / image.naturalWidth)) : 1;
  const infos = CODAGES.find((c) => c.id === codage) ?? CODAGES[0];
  const pixels = w * h;
  const poids = (pixels * infos.bits) / 8;
  const poidsOrigine = image ? image.naturalWidth * image.naturalHeight * 3 : 0;

  useEffect(() => {
    const cible = canvas.current;
    if (!image || !cible) return;
    cible.width = w;
    cible.height = h;
    const ctx = cible.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    // Réduction progressive : chaque pixel retenu résume une zone de l'image d'origine.
    let source: CanvasImageSource = image;
    let sw = image.naturalWidth;
    let sh = image.naturalHeight;
    while (sw / 2 > w) {
      const etape = document.createElement('canvas');
      etape.width = Math.max(w, Math.round(sw / 2));
      etape.height = Math.max(h, Math.round(sh / 2));
      const ec = etape.getContext('2d');
      if (!ec) break;
      ec.imageSmoothingQuality = 'high';
      ec.drawImage(source, 0, 0, etape.width, etape.height);
      source = etape;
      sw = etape.width;
      sh = etape.height;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const v = d[i + 1];
      const b = d[i + 2];
      if (codage === 'gris8' || codage === 'nb1') {
        let g = Math.round((r + v + b) / 3);
        if (codage === 'nb1') g = g >= 128 ? 255 : 0;
        d[i] = d[i + 1] = d[i + 2] = g;
      } else if (codage !== 'rvb24') {
        const n = codage === 'rvb12' ? 16 : codage === 'rvb6' ? 4 : 2;
        d[i] = niveau(r, n);
        d[i + 1] = niveau(v, n);
        d[i + 2] = niveau(b, n);
      }
      d[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
  }, [image, w, h, codage]);

  return (
    <div className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-3">
        <div className="text-base font-semibold text-[var(--fg)]">Numériser une image</div>
        <div className="text-sm text-[var(--muted)]">
          Choisir le nombre de pixels en largeur et le codage de la couleur, puis comparer la fidélité et le poids.
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="space-y-3">
          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Pixels en largeur</div>
            <div className="flex flex-wrap gap-1.5">
              {choix.map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={l === w}
                  onClick={() => setLargeur(l)}
                  className={`rounded-lg border px-2.5 py-1 text-sm font-medium transition-colors ${
                    l === w
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Codage de la couleur d&apos;un pixel</div>
            <div className="flex flex-wrap gap-1.5">
              {CODAGES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={c.id === codage}
                  title={c.detail}
                  onClick={() => setCodage(c.id)}
                  className={`rounded-lg border px-2.5 py-1 text-sm font-medium transition-colors ${
                    c.id === codage
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]'
                  }`}
                >
                  {c.titre}
                </button>
              ))}
            </div>
            <div className="mt-1 text-xs text-[var(--muted)]">{infos.detail}</div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
          {erreur ? (
            <div className="p-6 text-sm text-[var(--muted)]">L&apos;image n&apos;a pas pu être chargée.</div>
          ) : (
            <>
              <canvas
                ref={canvas}
                aria-label={`${alt}, ${w} × ${h} pixels, ${infos.titre}`}
                className="block h-auto w-full"
                style={{ imageRendering: 'pixelated', display: original ? 'none' : 'block' }}
              />
              {original && image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={alt} className="block h-auto w-full" />
              )}
            </>
          )}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--muted)]">
          <input type="checkbox" checked={original} onChange={(e) => setOriginal(e.target.checked)} className="accent-[var(--accent)]" />
          Afficher l&apos;image d&apos;origine ({image ? `${image.naturalWidth} × ${image.naturalHeight} pixels` : '…'})
        </label>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
            <div className="text-xs text-[var(--muted)]">Définition</div>
            <div className="text-base font-semibold text-[var(--fg)]">{w} × {h}</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
            <div className="text-xs text-[var(--muted)]">Nombre de pixels</div>
            <div className="text-base font-semibold text-[var(--fg)]">{nf(pixels, 0)}</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
            <div className="text-xs text-[var(--muted)]">Poids sans compression</div>
            <div className="text-base font-semibold text-[var(--fg)]">{octets(poids)}</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
            <div className="text-xs text-[var(--muted)]">Part de l&apos;image d&apos;origine</div>
            <div className="text-base font-semibold text-[var(--fg)]">{poidsOrigine ? `${nf((100 * poids) / poidsOrigine, 2)} %` : '…'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
