"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type SVGProps } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { FoxHead } from "@/components/ui/FoxHead";
import { orderedTags, TAG_LEVEL, TERRITORIES, TERRITORY_ORDER } from "@/lib/colleagues";
import { groundAt, placeColleagues, SCENE_H, SCENE_W } from "@/lib/colleague-panorama";

const domain = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const pct = (x: number, y: number) => ({ left: `${(x / SCENE_W) * 100}%`, top: `${(y / SCENE_H) * 100}%` });

/** Une butte de terre en facettes, comme les renards du site. */
export function Mound(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 104 60" aria-hidden {...props}>
      <polygon points="0,60 12,30 34,12 52,8 52,60" fill="#b07a4f" />
      <polygon points="52,8 74,14 92,32 104,60 52,60" fill="#8c5c38" />
      <polygon points="12,30 34,12 52,8 40,22" fill="#c48f5f" />
      <polygon points="2,60 7,49 12,60" fill="var(--lc, #7a9a3c)" />
      <polygon points="9,60 15,45 20,60" fill="var(--lc, #7a9a3c)" opacity={0.75} />
      <polygon points="86,60 93,47 98,60" fill="var(--lc, #7a9a3c)" />
    </svg>
  );
}

/** Un terrier : au survol ou une fois choisi, un renard passe la tête. */
function Burrow() {
  return (
    <span className="coll-burrow" aria-hidden>
      <Mound className="coll-burrow-mound" />
      <span className="coll-burrow-hole">
        <span className="coll-burrow-fox">
          <FoxHead size="100%" />
        </span>
      </span>
    </span>
  );
}

/* ---------- Décor provisoire, en attendant l'illustration du panorama ---------- */

/** Profil du haut d'une bande de terrain, en facettes. */
function band(from: number, to: number, offset: number, wave: number) {
  const points: string[] = [];
  for (let x = from; x <= to; x += 70) {
    const y = groundAt(x) + offset + wave * Math.sin(x / 110) + (x % 140 === 0 ? wave * 0.4 : 0);
    points.push(`${x},${Math.round(y)}`);
  }
  return `${points.join(" ")} ${to},${SCENE_H} ${from},${SCENE_H}`;
}

function Tree({ x, s, autumn }: { x: number; s: number; autumn?: boolean }) {
  const y = groundAt(x) - 96;
  const [light, dark] = autumn ? ["#e48a3a", "#c9662a"] : ["#7a9a3c", "#5d7d2c"];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-4} y={-24} width={8} height={28} fill="#8c5c38" />
      <polygon points="0,-120 -36,-46 0,-54" fill={light} />
      <polygon points="0,-120 36,-46 0,-54" fill={dark} />
      <polygon points="0,-86 -46,-18 0,-26" fill={light} />
      <polygon points="0,-86 46,-18 0,-26" fill={dark} />
    </g>
  );
}

function Peak({ left, apex, right, base = 700 }: { left: number; apex: [number, number]; right: number; base?: number }) {
  const [ax, ay] = apex;
  const h = base - ay;
  return (
    <g>
      <polygon points={`${left},${base} ${ax},${ay} ${ax + 10},${base}`} fill="#cfaea2" />
      <polygon points={`${ax},${ay} ${right},${base} ${ax + 10},${base}`} fill="#ad8b80" />
      <polygon
        points={`${ax - h * 0.16},${ay + h * 0.2} ${ax},${ay} ${ax + h * 0.15},${ay + h * 0.2} ${ax + h * 0.05},${ay + h * 0.15} ${ax - h * 0.05},${ay + h * 0.23}`}
        fill="#fffaf2"
      />
    </g>
  );
}

const TRAIL = (() => {
  const points: Array<[number, number]> = [];
  for (let x = 230; x <= 1760; x += 65) points.push([x, groundAt(x) - 4 + 10 * Math.sin(x / 90)]);
  points.push([1850, 520], [1880, 450], [1860, 400], [1900, 340]);
  return `M${points.map(([x, y]) => `${x} ${Math.round(y)}`).join(" L")}`;
})();

function Scenery() {
  return (
    <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} preserveAspectRatio="none" className="pano-bg" aria-hidden>
      <defs>
        <linearGradient id="pano-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="pano-sky-0" />
          <stop offset="0.3" className="pano-sky-1" />
          <stop offset="1" className="pano-sky-2" />
        </linearGradient>
        <radialGradient id="pano-sun">
          <stop offset="0" stopColor="#f9c9a0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f9c9a0" stopOpacity="0" />
        </radialGradient>
        {/* Le sol change de teinte en douceur : prairie, forêt, pierraille. */}
        <linearGradient id="pano-ground" x1="0" y1="0" x2={SCENE_W} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#dfe0a2" />
          <stop offset="0.34" stopColor="#d2d78e" />
          <stop offset="0.46" stopColor="#b9c87c" />
          <stop offset="0.58" stopColor="#bdc782" />
          <stop offset="0.7" stopColor="#dbc7a7" />
          <stop offset="1" stopColor="#d8c2a0" />
        </linearGradient>
        <linearGradient id="pano-ground-low" x1="0" y1="0" x2={SCENE_W} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d0d38c" />
          <stop offset="0.34" stopColor="#c4cc7e" />
          <stop offset="0.46" stopColor="#a8b96d" />
          <stop offset="0.58" stopColor="#adb873" />
          <stop offset="0.7" stopColor="#cdb898" />
          <stop offset="1" stopColor="#c9b190" />
        </linearGradient>
      </defs>
      <rect width={SCENE_W} height={SCENE_H} fill="url(#pano-sky)" />
      <circle cx={1890} cy={250} r={260} fill="url(#pano-sun)" />
      <circle cx={1890} cy={250} r={130} fill="#f8c39a" opacity={0.55} />
      <polygon
        points="0,610 160,550 330,585 520,505 700,555 900,480 1100,530 1300,440 1500,480 1700,410 1900,450 2100,420 2100,900 0,900"
        fill="#f2d8bd"
      />
      <Peak left={1150} apex={[1290, 330]} right={1430} />
      <Peak left={1520} apex={[1610, 380]} right={1720} />
      <Peak left={1280} apex={[1450, 210]} right={1640} />
      <polygon points={band(0, 1700, -105, 14)} fill="url(#pano-ground)" />
      <polygon points={band(0, 1700, 28, 10)} fill="url(#pano-ground-low)" />
      {/* Le rocher du bac et son drapeau, au bout du sentier. */}
      <polygon points="1600,900 1630,660 1700,560 1780,460 1850,370 1905,334 1965,352 2040,430 2100,500 2100,900" fill="#c4a283" />
      <polygon points="1905,334 1965,352 2040,430 2100,500 2100,900 1890,900 1870,600" fill="#a6856a" />
      <polygon points="1700,560 1780,460 1850,370 1905,334 1820,500" fill="#d6b794" />
      <polygon points="1630,660 1700,560 1760,600 1690,700" fill="#b39274" />
      <rect x={1902} y={214} width={6} height={124} fill="#5b4a3a" />
      <polygon points="1908,216 1996,240 1908,266" fill="#ea580c" />
      <polygon points="1908,241 1996,240 1908,266" fill="#c2410c" />
      {[860, 940, 1010, 1090, 1170, 1240].map((x, k) => (
        <Tree key={x} x={x} s={1.35 + (k % 3) * 0.2} autumn={k % 2 === 1} />
      ))}
      <Tree x={1260} s={1.1} />
      <Tree x={820} s={1.05} autumn />
      {Array.from({ length: 26 }, (_, k) => {
        const x = 240 + ((k * 97) % 600);
        const y = groundAt(x) - 70 + ((k * 53) % 170);
        return <circle key={k} cx={x} cy={y} r={5} fill={k % 3 ? "#fffaf2" : "#f7c948"} />;
      })}
      <path d={TRAIL} fill="none" stroke="#efd8ae" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
      <path d={TRAIL} fill="none" stroke="#b07a4f" strokeWidth={5} strokeDasharray="2 18" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points={band(0, SCENE_W, 150, 8)} fill="#c99d72" opacity={0.35} />
      {/* La tanière, au départ du sentier. */}
      <Mound x={-10} y={690} width={220} height={130} />
      <path d="M62 820 L62 792 A38 38 0 0 1 138 792 L138 820 Z" fill="#3a271a" />
    </svg>
  );
}

/* ---------- Le panorama ---------- */

export default function ColleaguePanorama() {
  const pins = useMemo(() => placeColleagues(), []);
  const [selected, setSelected] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Sur un écran étroit, le panorama défile : amener le terrier choisi au milieu.
  useEffect(() => {
    const el = scrollRef.current;
    if (selected === null || !el || el.scrollWidth <= el.clientWidth) return;
    const x = (pins[selected].x / SCENE_W) * el.scrollWidth;
    el.scrollTo({ left: x - el.clientWidth / 2, behavior: "smooth" });
  }, [selected, pins]);

  const choose = (index: number, focus = false) => {
    const next = (index + pins.length) % pins.length;
    setSelected(next);
    if (focus) pinRefs.current[next]?.focus({ preventScroll: true });
  };

  const onPinKey = (event: KeyboardEvent, index: number) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      choose(index + (event.key === "ArrowRight" ? 1 : -1), true);
    }
  };

  const pin = selected === null ? null : pins[selected];
  const zone = pin ? TERRITORIES[pin.territory] : null;

  return (
    <>
      <div ref={scrollRef} className="pano-scroll">
        <div className="pano-scene">
          <Scenery />
          <Image
            src="/images/fox_2.png"
            alt=""
            width={240}
            height={240}
            priority
            className="pano-den-fox"
            style={pct(236, 856)}
          />
          <span className="pano-den-label" style={pct(110, 668)}>
            La tanière
          </span>
          {TERRITORY_ORDER.map((key) => {
            const t = TERRITORIES[key];
            const first = pins.findIndex((p) => p.territory === key);
            const count = pins.filter((p) => p.territory === key).length;
            const at = { SNT: 545, "Première": 1060, Terminale: 1450, Bac: 1840 }[key];
            return (
              <button
                key={key}
                type="button"
                className="pano-zone"
                data-level={t.level}
                style={pct(at, key === "Bac" ? 120 : 128)}
                onClick={() => choose(first)}
              >
                <strong>{t.label.replace(/^(La|Le|Les) (.)/, (_, _article, first: string) => first.toUpperCase())}</strong>
                <span>
                  {t.short} · {count} terrier{count > 1 ? "s" : ""}
                </span>
              </button>
            );
          })}
          {pins.map((p, index) => {
            const active = selected === index;
            return (
              <button
                key={p.colleague.site}
                ref={(el) => {
                  pinRefs.current[index] = el;
                }}
                type="button"
                className="pano-pin"
                data-level={TERRITORIES[p.territory].level}
                data-active={active || undefined}
                aria-pressed={active}
                aria-label={`Terrier de ${p.colleague.name}`}
                style={pct(p.x, p.y)}
                onClick={() => setSelected(active ? null : index)}
                onKeyDown={(event) => onPinKey(event, index)}
              >
                <span className="pano-pin-label">{p.colleague.name}</span>
                <Burrow />
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-8">
        {pin && zone ? (
          <article key={pin.colleague.site} className="pano-card" data-level={zone.level} aria-live="polite">
            <Image src={zone.fox} alt="" width={160} height={160} className="pano-card-fox" />
            <div className="min-w-0">
              <p className="pano-card-zone">
                {zone.label} · {zone.short}
              </p>
              <h2 className="pano-card-name">{pin.colleague.name}</h2>
              <p className="pano-card-domain">{domain(pin.colleague.site)}</p>
              <p className="pano-card-phrase">{pin.colleague.phrase}</p>
              <ul className="coll-tags" aria-label="Niveaux couverts">
                {orderedTags(pin.colleague.tags).map((tag) => (
                  <li key={tag} data-level={TAG_LEVEL[tag]}>
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
            <div className="pano-card-actions">
              <a href={pin.colleague.site} target="_blank" rel="noreferrer" className="pano-card-go">
                Entrer dans le terrier <ArrowUpRight size={17} aria-hidden />
              </a>
              <div className="pano-card-steps">
                <button type="button" onClick={() => choose(selected! - 1)} aria-label="Terrier précédent">
                  <ArrowLeft size={16} aria-hidden /> {pins[(selected! - 1 + pins.length) % pins.length].colleague.name}
                </button>
                <button type="button" onClick={() => choose(selected! + 1)} aria-label="Terrier suivant">
                  {pins[(selected! + 1) % pins.length].colleague.name} <ArrowRight size={16} aria-hidden />
                </button>
              </div>
            </div>
          </article>
        ) : (
          <div className="pano-card pano-card-hint">
            <Image src="/images/fox_3.png" alt="" width={160} height={160} className="pano-card-fox" />
            <div>
              <h2 className="pano-card-name">Suivez le sentier</h2>
              <p className="pano-card-phrase">
                Du pied de la tanière jusqu'au rocher du bac, chaque butte est le terrier d'un collègue. Touchez-en une pour
                lire sa fiche, ou partez du début.
              </p>
            </div>
            <div className="pano-card-actions">
              <button type="button" className="pano-card-go" onClick={() => choose(0)}>
                Premier terrier <ArrowRight size={17} aria-hidden />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Les mêmes sites en liste, pour les lecteurs d'écran et les moteurs de recherche. */}
      <ul className="sr-only">
        {pins.map((p) => (
          <li key={`link-${p.colleague.site}`}>
            <a href={p.colleague.site}>
              {p.colleague.name} : {p.colleague.phrase}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
