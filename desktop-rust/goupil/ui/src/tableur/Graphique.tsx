// Graphiques du tableur, dessinés en SVG : histogramme, barres, courbe, secteurs, nuage de points. Couleurs des séries
// dans un ordre fixe (palette vérifiée pour les daltonismes, en clair et en sombre : variables --serie-1 à --serie-8 de
// styles.css), traits fins, extrémités arrondies, grille discrète. Chaque marque porte une infobulle (<title>).

import type { TypeGraphique } from './classeur';
import { nombreStandard } from './format';
import type { DonneesGraphique } from './operations';

const MAX_SERIES = 8;

function pasRond(etendue: number, cible: number): number {
  const brut = etendue / Math.max(1, cible);
  const puissance = 10 ** Math.floor(Math.log10(brut || 1));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * puissance >= brut) return m * puissance;
  return 10 * puissance;
}

/** Graduations « rondes » qui couvrent [min, max], zéro compris pour les barres. */
export function graduations(min: number, max: number, cible = 5, avecZero = true): number[] {
  let bas = avecZero ? Math.min(0, min) : min;
  let haut = avecZero ? Math.max(0, max) : max;
  if (bas === haut) {
    bas -= 1;
    haut += 1;
  }
  const pas = pasRond(haut - bas, cible);
  const debut = Math.floor(bas / pas) * pas;
  const fin = Math.ceil(haut / pas) * pas;
  const liste: number[] = [];
  for (let v = debut; v <= fin + pas / 2; v += pas) liste.push(Math.round(v / pas) * pas);
  return liste;
}

const texteNombre = (n: number) => nombreStandard(Math.round(n * 1e6) / 1e6);
const couper = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

type Props = { donnees: DonneesGraphique; type: TypeGraphique; titre: string; legende: boolean; largeur: number; hauteur: number };

export function GraphiqueSvg({ donnees, type, titre, legende, largeur, hauteur }: Props) {
  const series = donnees.series.slice(0, MAX_SERIES);
  const vide = !series.length || series.every((s) => s.valeurs.every((v) => v === null));
  const H_TITRE = titre ? 30 : 8;
  const avecLegende = legende && (type === 'secteurs' ? donnees.etiquettes.length > 0 : series.length > 1);
  const H_LEGENDE = avecLegende ? 24 : 0;
  const haut = H_TITRE + H_LEGENDE;

  const cadre = (contenu: React.ReactNode, elementsLegende: Array<{ nom: string; couleur: number }> = []) => (
    <svg className="viz" width={largeur} height={hauteur} viewBox={`0 0 ${largeur} ${hauteur}`} role="img" aria-label={titre || 'Graphique'}>
      <rect className="viz-fond" x="0" y="0" width={largeur} height={hauteur} rx="8" />
      {titre ? (
        <text className="viz-titre" x={largeur / 2} y="21" textAnchor="middle">
          {couper(titre, Math.floor(largeur / 8))}
        </text>
      ) : null}
      {avecLegende ? <Legende elements={elementsLegende} x={12} y={H_TITRE + 6} largeur={largeur - 24} /> : null}
      {vide ? (
        <text className="viz-axe" x={largeur / 2} y={hauteur / 2} textAnchor="middle">
          Aucun nombre dans la plage choisie
        </text>
      ) : (
        contenu
      )}
    </svg>
  );

  if (type === 'secteurs') {
    const valeurs = (series[0]?.valeurs ?? []).map((v, i) => ({ v: Math.max(0, v ?? 0), nom: donnees.etiquettes[i] ?? '' })).filter((x) => x.v > 0);
    // Au-delà de 8 parts, les plus petites se regroupent dans « Autres » : jamais deux parts de la même couleur.
    let parts = valeurs;
    if (valeurs.length > MAX_SERIES) {
      const triees = [...valeurs].sort((a, b) => b.v - a.v);
      const autres = triees.slice(MAX_SERIES - 1).reduce((s, x) => s + x.v, 0);
      const gardees = new Set(triees.slice(0, MAX_SERIES - 1));
      parts = [...valeurs.filter((x) => gardees.has(x)), { v: autres, nom: 'Autres' }];
    }
    const total = parts.reduce((s, x) => s + x.v, 0);
    const cx = largeur / 2;
    const cy = haut + (hauteur - haut) / 2;
    const r = Math.max(10, Math.min(largeur / 2 - 70, (hauteur - haut) / 2 - 16));
    let angle = -Math.PI / 2;
    const tranches = parts.map((p, i) => {
      const a = (p.v / total) * Math.PI * 2;
      const debut = angle;
      angle += a;
      const milieu = debut + a / 2;
      const x1 = cx + r * Math.cos(debut);
      const y1 = cy + r * Math.sin(debut);
      const x2 = cx + r * Math.cos(angle);
      const y2 = cy + r * Math.sin(angle);
      const chemin = parts.length === 1 ? `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0` : `M${cx},${cy}L${x1},${y1}A${r},${r} 0 ${a > Math.PI ? 1 : 0},1 ${x2},${y2}Z`;
      const pourcent = (p.v / total) * 100;
      return (
        <g key={i}>
          <path d={chemin} className={`viz-serie-${i + 1} viz-part`}>
            <title>{`${p.nom} : ${texteNombre(p.v)} (${texteNombre(Math.round(pourcent * 10) / 10)} %)`}</title>
          </path>
          {pourcent >= 5 ? (
            <text className="viz-etiquette" x={cx + (r + 14) * Math.cos(milieu)} y={cy + (r + 14) * Math.sin(milieu) + 4} textAnchor={Math.cos(milieu) >= 0 ? 'start' : 'end'}>
              {`${couper(p.nom, 16)} ${texteNombre(Math.round(pourcent))} %`}
            </text>
          ) : null}
        </g>
      );
    });
    return cadre(<g>{tranches}</g>, parts.map((p, i) => ({ nom: p.nom, couleur: i + 1 })));
  }

  const toutes = series.flatMap((s) => s.valeurs.filter((v): v is number => v !== null));
  const nuage = type === 'nuage';
  const xsNuage = nuage ? donnees.etiquettes.map((e) => Number(e.replace(/[ \s]/g, '').replace(',', '.'))) : [];
  const nuageNumerique = nuage && xsNuage.every((x) => Number.isFinite(x));
  const horizontal = type === 'barres';
  const gradsValeurs = graduations(Math.min(...toutes, 0), Math.max(...toutes, 0), 5, type !== 'courbe' && type !== 'nuage');
  const gradsValeursCourbe = type === 'courbe' || nuage ? graduations(Math.min(...toutes), Math.max(...toutes), 5, false) : gradsValeurs;
  const grads = type === 'courbe' || nuage ? gradsValeursCourbe : gradsValeurs;
  const vMin = grads[0];
  const vMax = grads[grads.length - 1];
  const largeurEtiquettes = horizontal ? Math.min(140, 12 + 7 * Math.max(...donnees.etiquettes.map((e) => Math.min(e.length, 18)))) : Math.max(...grads.map((g) => texteNombre(g).length)) * 7 + 14;
  const zone = { x: largeurEtiquettes + 8, y: haut + 8, l: largeur - largeurEtiquettes - 24, h: hauteur - haut - (horizontal ? 34 : 46) };
  if (zone.l < 20 || zone.h < 20) return cadre(null);
  const n = donnees.etiquettes.length;
  const echelle = (v: number) => (horizontal ? zone.x + ((v - vMin) / (vMax - vMin)) * zone.l : zone.y + zone.h - ((v - vMin) / (vMax - vMin)) * zone.h);
  const base = echelle(Math.max(vMin, Math.min(0, vMax)));

  const grille = grads.map((g, i) => {
    const p = echelle(g);
    return horizontal ? (
      <g key={i}>
        <line className="viz-grille" x1={p} x2={p} y1={zone.y} y2={zone.y + zone.h} />
        <text className="viz-axe" x={p} y={zone.y + zone.h + 16} textAnchor="middle">
          {texteNombre(g)}
        </text>
      </g>
    ) : (
      <g key={i}>
        <line className="viz-grille" x1={zone.x} x2={zone.x + zone.l} y1={p} y2={p} />
        <text className="viz-axe" x={zone.x - 8} y={p + 4} textAnchor="end">
          {texteNombre(g)}
        </text>
      </g>
    );
  });

  // Position le long de l'axe des catégories (ou des x du nuage).
  let xsMin = 0;
  let xsMax = 1;
  let gradsX: number[] = [];
  if (nuageNumerique) {
    gradsX = graduations(Math.min(...xsNuage), Math.max(...xsNuage), 6, false);
    xsMin = gradsX[0];
    xsMax = gradsX[gradsX.length - 1];
  }
  const pas = (horizontal ? zone.h : zone.l) / Math.max(1, n);
  const centre = (i: number) =>
    nuageNumerique ? zone.x + ((xsNuage[i] - xsMin) / (xsMax - xsMin || 1)) * zone.l : (horizontal ? zone.y : zone.x) + pas * (i + 0.5);
  const tousLes = Math.max(1, Math.ceil((n * 9 * 6) / Math.max(1, horizontal ? zone.h * 6 : zone.l)));
  const etiquettesCat = nuageNumerique
    ? gradsX.map((g, i) => {
        const x = zone.x + ((g - xsMin) / (xsMax - xsMin || 1)) * zone.l;
        return (
          <text key={i} className="viz-axe" x={x} y={zone.y + zone.h + 18} textAnchor="middle">
            {texteNombre(g)}
          </text>
        );
      })
    : donnees.etiquettes.map((e, i) => {
        if (i % tousLes) return null;
        const p = centre(i);
        return horizontal ? (
          <text key={i} className="viz-axe" x={zone.x - 8} y={p + 4} textAnchor="end">
            {couper(e, 18)}
          </text>
        ) : (
          <text key={i} className="viz-axe" x={p} y={zone.y + zone.h + 18} textAnchor="middle">
            {couper(e, Math.max(4, Math.floor((pas * tousLes) / 7)))}
          </text>
        );
      });

  let marques: React.ReactNode;
  if (type === 'colonnes' || type === 'barres') {
    const groupe = pas * 0.72;
    const ecart = 2;
    const epaisseur = Math.max(2, (groupe - ecart * (series.length - 1)) / series.length);
    marques = series.map((s, k) =>
      s.valeurs.map((v, i) => {
        if (v === null) return null;
        const debut = centre(i) - groupe / 2 + k * (epaisseur + ecart);
        const p = echelle(v);
        const longueur = Math.abs(p - base);
        const rayon = Math.min(4, epaisseur / 2, longueur);
        const titreMarque = `${donnees.etiquettes[i]}${series.length > 1 ? ` · ${s.nom}` : ''} : ${texteNombre(v)}`;
        // Extrémité arrondie côté valeur, coins droits contre l'axe.
        const d = horizontal
          ? v >= 0
            ? `M${base},${debut}H${p - rayon}Q${p},${debut} ${p},${debut + rayon}V${debut + epaisseur - rayon}Q${p},${debut + epaisseur} ${p - rayon},${debut + epaisseur}H${base}Z`
            : `M${base},${debut}H${p + rayon}Q${p},${debut} ${p},${debut + rayon}V${debut + epaisseur - rayon}Q${p},${debut + epaisseur} ${p + rayon},${debut + epaisseur}H${base}Z`
          : v >= 0
            ? `M${debut},${base}V${p + rayon}Q${debut},${p} ${debut + rayon},${p}H${debut + epaisseur - rayon}Q${debut + epaisseur},${p} ${debut + epaisseur},${p + rayon}V${base}Z`
            : `M${debut},${base}V${p - rayon}Q${debut},${p} ${debut + rayon},${p}H${debut + epaisseur - rayon}Q${debut + epaisseur},${p} ${debut + epaisseur},${p - rayon}V${base}Z`;
        return (
          <path key={`${k}-${i}`} d={d} className={`viz-serie-${k + 1}`}>
            <title>{titreMarque}</title>
          </path>
        );
      }),
    );
  } else {
    const avecPoints = nuage || n <= 24;
    marques = series.map((s, k) => {
      const points = s.valeurs.map((v, i) => (v === null ? null : ([centre(i), echelle(v)] as const)));
      let chemin = '';
      if (!nuage) {
        let leve = true;
        for (const pt of points) {
          if (!pt) {
            leve = true;
            continue;
          }
          chemin += `${leve ? 'M' : 'L'}${pt[0]},${pt[1]}`;
          leve = false;
        }
      }
      return (
        <g key={k}>
          {chemin ? <path d={chemin} className={`viz-trait-${k + 1}`} /> : null}
          {avecPoints
            ? points.map((pt, i) =>
                pt ? (
                  <circle key={i} cx={pt[0]} cy={pt[1]} r={4.5} className={`viz-serie-${k + 1} viz-point`}>
                    <title>{`${donnees.etiquettes[i]}${series.length > 1 ? ` · ${s.nom}` : ''} : ${texteNombre(s.valeurs[i]!)}`}</title>
                  </circle>
                ) : null,
              )
            : null}
        </g>
      );
    });
  }

  return cadre(
    <g>
      {grille}
      <line className="viz-ligne-base" x1={horizontal ? base : zone.x} x2={horizontal ? base : zone.x + zone.l} y1={horizontal ? zone.y : base} y2={horizontal ? zone.y + zone.h : base} />
      {etiquettesCat}
      {marques}
    </g>,
    series.map((s, i) => ({ nom: s.nom, couleur: i + 1 })),
  );
}

function Legende({ elements, x, y, largeur }: { elements: Array<{ nom: string; couleur: number }>; x: number; y: number; largeur: number }) {
  let curseur = x;
  let ligne = 0;
  return (
    <g>
      {elements.map((e, i) => {
        const texte = couper(e.nom, 22);
        const l = 18 + texte.length * 6.6 + 14;
        if (curseur + l > x + largeur && curseur > x) {
          curseur = x;
          ligne++;
        }
        const gx = curseur;
        curseur += l;
        if (ligne > 0) return null;
        return (
          <g key={i} transform={`translate(${gx},${y})`}>
            <rect width="12" height="12" rx="3" className={`viz-serie-${e.couleur}`} />
            <text className="viz-legende" x="18" y="10.5">
              {texte}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Variables des couleurs des graphiques, pour une page imprimée (thème clair). */
export const STYLE_GRAPHIQUES_IMPRESSION = `
.viz { font-family: 'Segoe UI', system-ui, sans-serif; }
.viz-fond { fill: #fff; stroke: #d6d0c6; }
.viz-titre { font-size: 14px; font-weight: 600; fill: #14110e; }
.viz-axe, .viz-legende, .viz-etiquette { font-size: 11px; fill: #5c564e; }
.viz-etiquette { fill: #14110e; }
.viz-grille { stroke: #e7e1d7; stroke-width: 1; }
.viz-ligne-base { stroke: #8a8378; stroke-width: 1; }
.viz-part { stroke: #fff; stroke-width: 2; }
.viz-point { stroke: #fff; stroke-width: 2; }
${['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']
  .map((c, i) => `.viz-serie-${i + 1} { fill: ${c}; } .viz-trait-${i + 1} { fill: none; stroke: ${c}; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }`)
  .join('\n')}
`;
