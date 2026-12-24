/*
 * Végétation des paysages de la page, en aplats à deux tons comme les dessins du renard : une face éclairée, une face à
 * l'ombre. Les couleurs sont des variables d'about.module.css, déclinées en clair et en sombre.
 */

type Couleur = string;

/** Sapin posé en (x, y), de hauteur h. */
export function Sapin({ x, y, h, clair, sombre }: { x: number; y: number; h: number; clair: Couleur; sombre: Couleur }) {
  const w = h * 0.46;
  const tronc = `M${+(x - w * 0.05).toFixed(1)} ${y}h${+(w * 0.1).toFixed(1)}v${+(-h * 0.1).toFixed(1)}h${+(-w * 0.1).toFixed(1)}Z`;
  const cote = (s: 1 | -1) =>
    [
      [x, y - h],
      [x + s * w * 0.22, y - h * 0.68],
      [x + s * w * 0.12, y - h * 0.68],
      [x + s * w * 0.35, y - h * 0.38],
      [x + s * w * 0.2, y - h * 0.38],
      [x + s * w * 0.5, y - h * 0.07],
      [x, y - h * 0.07],
    ]
      .map((point) => point.map((value) => +value.toFixed(1)).join(' '))
      .join('L');
  return (
    <>
      {/* La face à l'ombre passe sous l'autre : aucun filet clair entre les deux. */}
      <path d={`${tronc}M${cote(1)}L${+(x - w * 0.04).toFixed(1)} ${+(y - h * 0.07).toFixed(1)}L${+(x - w * 0.04).toFixed(1)} ${+(y - h * 0.8).toFixed(1)}Z`} fill={sombre} />
      <path d={`M${cote(-1)}Z`} fill={clair} />
    </>
  );
}

export type Arbre = [x: number, y: number, h: number];

export function Sapins({ arbres, clair, sombre }: { arbres: Arbre[]; clair: Couleur; sombre: Couleur }) {
  return arbres.map(([x, y, h]) => <Sapin key={`${x}-${h}`} x={x} y={y} h={h} clair={clair} sombre={sombre} />);
}

/** Touffe d'herbe : cinq brins en éventail. */
export function Herbe({ x, y, h, couleur }: { x: number; y: number; h: number; couleur: Couleur }) {
  const brins = [
    [-0.75, 0.5],
    [-0.38, 0.82],
    [0.02, 1],
    [0.42, 0.78],
    [0.8, 0.46],
  ];
  const d = brins
    .map(([dx, dy], i) => {
      const pied = (i - 2) * h * 0.09;
      return `M${(x + pied - h * 0.07).toFixed(1)} ${y}L${(x + dx * h * 0.7).toFixed(1)} ${(y - dy * h).toFixed(1)}L${(x + pied + h * 0.07).toFixed(1)} ${y}Z`;
    })
    .join('');
  return <path d={d} fill={couleur} />;
}

/** Fronde de fougère : une tige courbe et des folioles de plus en plus courtes. `sens` : 1 vers la droite, -1 vers la gauche. */
export function Fougere({ x, y, h, sens, couleur }: { x: number; y: number; h: number; sens: 1 | -1; couleur: Couleur }) {
  const point = (t: number) => [x + sens * h * 0.72 * t * t, y - h * (1.25 * t - 0.45 * t * t)];
  let d = '';
  const paires = 11;
  for (let i = 1; i <= paires; i += 1) {
    const t = i / (paires + 0.6);
    const [px, py] = point(t);
    const [qx, qy] = point(t + 0.05);
    const angle = Math.atan2(qy - py, qx - px);
    const longueur = h * 0.3 * Math.sin(Math.PI * (0.18 + 0.8 * t));
    for (const s of [1, -1]) {
      const a = angle + s * 1.05;
      const ex = px + Math.cos(a) * longueur;
      const ey = py + Math.sin(a) * longueur;
      const nx = Math.cos(angle) * h * 0.035;
      const ny = Math.sin(angle) * h * 0.035;
      d += `M${(px - nx).toFixed(1)} ${(py - ny).toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}L${(px + nx).toFixed(1)} ${(py + ny).toFixed(1)}Z`;
    }
  }
  const [mx, my] = point(0.5);
  const [ex, ey] = point(1);
  const cx = 2 * mx - (x + ex) / 2;
  const cy = 2 * my - (y + ey) / 2;
  return (
    <g fill={couleur}>
      <path d={d} />
      <path d={`M${x} ${y}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`} fill="none" stroke={couleur} strokeWidth={h * 0.025} strokeLinecap="round" />
    </g>
  );
}
