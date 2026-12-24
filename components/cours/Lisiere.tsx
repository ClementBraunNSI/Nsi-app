/** Un sapin de facettes, pointe en (x, y) : trois étages, un côté dans l'ombre. */
function sapin(x: number, y: number, h: number) {
  const etages = [[0, 0.46, 0.17], [0.22, 0.72, 0.25], [0.46, 1, 0.33]] as const;
  const trace = (cote: number) => etages.map(([haut, bas, large]) => `M${x} ${y + haut * h}L${x + cote * large * h} ${y + bas * h}L${x} ${y + (bas - 0.05) * h}Z`).join("");
  return { clair: trace(-1), ombre: trace(1) };
}

const SAPINS = [[70, 96, 150], [150, 52, 200], [236, 118, 130], [318, 150, 96], [1262, 146, 100], [1342, 104, 142], [1428, 44, 208], [1520, 90, 160]].map(([x, y, h]) => sapin(x, y, h));

/** Bas de la page d'un niveau : la lisière de la forêt, ton sur ton avec le sol. Une image fixe, sans rien à lire. */
export default function Lisiere() {
  return (
    <svg className="lvl-lisiere" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className="est-loin" d="M0 212 190 190 420 214 700 196 980 216 1240 194 1430 212 1600 192V300H0Z" />
      {SAPINS.map(({ clair, ombre }) => (
        <g key={clair}>
          <path className="est-clair" d={clair} />
          <path className="est-ombre" d={ombre} />
        </g>
      ))}
      <path className="est-pres" d="M0 252 240 236 520 256 830 240 1120 258 1390 238 1600 254V300H0Z" />
    </svg>
  );
}
