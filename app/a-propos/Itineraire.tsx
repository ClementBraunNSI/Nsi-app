import type { ReactNode } from 'react';
import { Sapins } from './decor';
import { RenardEnMarche } from './renards';
import styles from './about.module.css';

/*
 * L'itinéraire du renard : une vignette par étape, dessinée sur 300 × 234 avec le sol à 190. Côte à côte, elles forment un
 * seul paysage que le renard traverse ; sur téléphone, chacune se place à gauche de son étape.
 */

type Etape = {
  year: string;
  subject: string;
  current?: boolean;
  decor: ReactNode;
  establishments: { place: string; city: string }[];
};

const Loin = ({ d }: { d: string }) => <path d={d} fill="var(--v-loin)" />;

/** Deux terrils, reverdis au pied, et un chevalement de mine. */
function Terrils() {
  return (
    <>
      {/* À gauche de la première étape et à droite de la dernière, le paysage continue : visible sur grand écran. */}
      <Loin d="M-620 191C-480 168 -330 178 -210 170S10 160 90 164S230 160 301 168V191Z" />
      <Sapins arbres={[[-78, 192, 62], [-112, 192, 46], [-236, 192, 70], [-268, 192, 52], [-300, 192, 38], [-452, 192, 48]]} clair="var(--v-2)" sombre="var(--v-3)" />
      <path d="M128 191C160 170 186 138 208 114Q214 108 221 113C244 138 268 166 306 191Z" fill="var(--v-2)" />
      <path d="M214 110Q218 110 221 113C244 138 268 166 306 191H236C232 160 224 134 214 110Z" fill="var(--v-3)" />
      <path d="M-22 191C24 166 62 122 92 84Q100 75 109 83C140 122 172 164 216 191Z" fill="var(--v-3)" />
      <path d="M100 79Q105 79 109 83C140 122 172 164 216 191H128C126 150 116 112 100 79Z" fill="var(--v-4)" />
      <path d="M-22 191C2 178 22 163 42 146C52 158 60 152 70 163S92 160 104 170S132 164 146 174S172 172 184 173Q198 183 216 191Z" fill="var(--v-4)" />
      <g fill="none" stroke="var(--v-fer)" strokeWidth={3} strokeLinejoin="round">
        <path d="M246 191L256 132H268L276 191M250 168H273M252 150H271M268 132L292 191" />
        <circle cx={262} cy={125} r={7} />
      </g>
      <Sapins arbres={[[14, 192, 40], [36, 192, 52], [200, 192, 44]]} clair="var(--v-4)" sombre="var(--v-5)" />
    </>
  );
}

const IMMEUBLES: [x: number, w: number, h: number][] = [
  [14, 36, 66], [54, 30, 104], [88, 40, 56], [132, 34, 132], [170, 44, 82], [218, 30, 112], [252, 36, 60],
];

function Metropole() {
  return (
    <>
      <Loin d="M-1 168C80 172 210 158 301 166V191H-1Z" />
      {IMMEUBLES.map(([x, w, h], n) => {
        const face = Math.round(w * 0.62);
        const fenetres = [];
        for (let etage = 0; etage < Math.floor((h - 22) / 14); etage += 1) {
          for (let colonne = 0; colonne < 2; colonne += 1) {
            if ((etage * 3 + colonne + n) % 4 === 0) continue;
            fenetres.push(<rect key={`${etage}-${colonne}`} x={x + 4 + colonne * (face / 2 - 1)} y={191 - h + 9 + etage * 14} width={5} height={7} fill="var(--v-fenetre)" />);
          }
        }
        return (
          <g key={x}>
            <rect x={x} y={191 - h} width={w} height={h} fill={n % 2 ? 'var(--v-4)' : 'var(--v-3)'} />
            <rect x={x} y={191 - h} width={face} height={h} fill={n % 2 ? 'var(--v-3)' : 'var(--v-2)'} />
            {fenetres}
          </g>
        );
      })}
      <Sapins arbres={[[8, 192, 40], [84, 192, 46], [128, 192, 34], [212, 192, 44], [292, 192, 48]]} clair="var(--v-4)" sombre="var(--v-5)" />
    </>
  );
}

function Voilier({ x, y, k }: { x: number; y: number; k: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-1 -62V-10H-30Z" fill="var(--v-voile)" />
      <path d="M2 -54V-10H24Z" fill="var(--v-voile-ombre)" />
      <path d="M-34 -6H30L20 8H-24Z" fill="var(--v-fer)" />
    </g>
  );
}

function Ocean() {
  return (
    <>
      <Loin d="M-1 166C40 162 60 150 96 152H-1ZM176 152C216 134 262 146 301 166V191H250V152Z" />
      <path d="M-1 152H250V191H-1Z" fill="var(--v-mer)" />
      <path d="M-1 172C30 166 52 178 84 172S140 166 170 172S228 178 250 173V191H-1Z" fill="var(--v-mer-2)" />
      <path d="M-1 158C16 160 26 178 48 191H-1Z" fill="var(--v-3)" />
      <path d="M204 191C212 164 232 144 258 142S290 166 301 184V191Z" fill="var(--v-3)" />
      <path d="M246 146L250 78H264L268 146Z" fill="var(--v-voile)" />
      <path d="M257 78H264L268 146H257Z" fill="var(--v-voile-ombre)" />
      <path d="M248 78H266V73H248ZM251 73V62H263V73ZM249 62L257 52L265 62Z" fill="var(--v-fer)" />
      <rect x={254} y={64} width={6} height={8} fill="var(--v-fenetre)" />
      <Voilier x={104} y={168} k={1} />
      <Voilier x={176} y={157} k={0.56} />
      <Sapins arbres={[[8, 192, 46], [286, 192, 36]]} clair="var(--v-4)" sombre="var(--v-5)" />
    </>
  );
}

/** Maison à pignon à redents, comme dans les villes du Nord. */
function Pignon({ x, w, h, n }: { x: number; w: number; h: number; n: number }) {
  const p = w / 8;
  const haut = 191 - h;
  return (
    <>
      <path
        d={`M${x} 191V${haut}h${p}v${-p * 1.3}h${p}v${-p * 1.3}h${p}v${-p * 1.3}h${2 * p}v${p * 1.3}h${p}v${p * 1.3}h${p}v${p * 1.3}h${p}V191Z`}
        fill={n % 2 ? 'var(--v-3)' : 'var(--v-2)'}
      />
      {[0, 1].flatMap((etage) =>
        [0.2, 0.62].map((dx) => (
          <rect key={`${etage}-${dx}`} x={x + w * dx} y={haut + 7 + etage * 20} width={w * 0.18} height={10} fill="var(--v-fenetre)" />
        )),
      )}
    </>
  );
}

function Beffroi() {
  return (
    <>
      <Loin d="M-1 166C70 158 220 172 301 166V191H-1Z" />
      <path d="M134 191V74H168V191Z" fill="var(--v-4)" />
      <path d="M134 191V74H153V191Z" fill="var(--v-3)" />
      <path d="M129 74H173V67H129ZM133 67L151 26L169 67Z" fill="var(--v-fer)" />
      <circle cx={151} cy={92} r={8} fill="var(--v-fenetre)" />
      {([[12, 38, 54], [50, 34, 64], [86, 40, 50], [176, 38, 60], [216, 34, 50], [252, 38, 62]] as const).map(([x, w, h], n) => (
        <Pignon key={x} x={x} w={w} h={h} n={n} />
      ))}
      <Sapins arbres={[[130, 192, 40], [172, 192, 34], [296, 192, 46]]} clair="var(--v-4)" sombre="var(--v-5)" />
    </>
  );
}

function Foret() {
  return (
    <>
      <Loin d="M-1 166C80 156 210 160 330 162S640 178 780 191H-1Z" />
      <Sapins arbres={[[398, 192, 96], [436, 192, 122], [474, 192, 84], [560, 192, 92], [592, 192, 62], [700, 192, 54]]} clair="var(--v-2)" sombre="var(--v-3)" />
      <Sapins arbres={[[70, 192, 116], [150, 192, 134], [226, 192, 120]]} clair="var(--v-2)" sombre="var(--v-3)" />
      <Sapins arbres={[[24, 192, 128], [112, 192, 100], [268, 192, 150], [306, 192, 118], [352, 192, 140]]} clair="var(--v-3)" sombre="var(--v-4)" />
    </>
  );
}

/** Du premier poste au poste actuel. */
const ETAPES: Etape[] = [
  {
    year: '2021 - 2022',
    subject: 'SNT / NSI',
    decor: <Terrils />,
    establishments: [{ place: 'Lycée Louis Pasteur', city: 'Hénin-Beaumont (62)' }],
  },
  {
    year: '2022 - 2024',
    subject: 'SNT / NSI',
    decor: <Metropole />,
    establishments: [{ place: 'Lycée Raymond Queneau', city: "Villeneuve-d'Ascq (59)" }],
  },
  {
    year: '2024 - 2025',
    subject: 'SNT / NSI',
    decor: <Ocean />,
    establishments: [
      { place: 'Lycée Charles de Gaulle', city: 'Vannes (56)' },
      { place: 'Lycée Benjamin Franklin', city: 'Auray (56)' },
    ],
  },
  {
    year: '2025 - 2026',
    subject: 'SNT / BTS SIO',
    decor: <Beffroi />,
    establishments: [
      { place: 'Lycée Paul Duez', city: 'Cambrai (59)' },
      { place: 'Lycée Henri Wallon', city: 'Valenciennes (59)' },
      { place: 'Lycée Montebello', city: 'Lille (59)' },
    ],
  },
  {
    year: '2026 - 2027',
    subject: 'SNT / NSI',
    current: true,
    decor: <Foret />,
    establishments: [{ place: 'Lycée Yves Kernanec', city: 'Marcq-en-Barœul (59)' }],
  },
];

/** Empreinte de renard tournée vers la droite, le sens de la marche. */
const Empreinte = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y}) rotate(90) scale(0.95)`}>
    <path d="M0 5.4C-3.2 5.4-5.2 3.8-4.7 1.6S-2.2-2 0-2S4.2-.6 4.7 1.6S3.2 5.4 0 5.4Z" />
    <ellipse cx={-4.8} cy={-4.2} rx={1.5} ry={2.5} transform="rotate(-18 -4.8 -4.2)" />
    <ellipse cx={-1.8} cy={-7} rx={1.5} ry={2.6} />
    <ellipse cx={1.8} cy={-7} rx={1.5} ry={2.6} />
    <ellipse cx={4.8} cy={-4.2} rx={1.5} ry={2.5} transform="rotate(18 4.8 -4.2)" />
  </g>
);

export function Itineraire() {
  return (
    <ol className={styles.piste}>
      {ETAPES.map((etape, index) => (
        <li key={etape.year} className={styles.etape}>
          <svg viewBox="0 0 300 234" className={styles.vignette} aria-hidden="true">
            {etape.decor}
            {/* Le sol déborde aux deux bouts : la piste traverse tout l'écran. */}
            <path d={`M${index === 0 ? -4000 : -1} 190H${etape.current ? 4300 : 301}V234H${index === 0 ? -4000 : -1}Z`} fill="var(--v-sol)" />
            <g fill="var(--v-pas)">
              {/* Les empreintes s'arrêtent où se trouve le renard. */}
              {(etape.current ? [] : [20, 58, 96, 134, 172, 210, 248, 286]).map((x, n) => (
                <Empreinte key={x} x={x} y={n % 2 ? 208 : 217} />
              ))}
            </g>
            {etape.current ? (
              <g transform="translate(18 82) scale(0.29)">
                <RenardEnMarche />
              </g>
            ) : null}
          </svg>
          <div className={styles.etapeTexte}>
            <p className={styles.annee}>
              {etape.year}
              {etape.current ? <span className={styles.enPoste}>en poste</span> : null}
            </p>
            <p className={styles.matiere}>{etape.subject}</p>
            <ul className={styles.lieux}>
              {etape.establishments.map((establishment) => (
                <li key={establishment.place}>
                  <b>{establishment.place}</b>
                  <span>{establishment.city}</span>
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  );
}
