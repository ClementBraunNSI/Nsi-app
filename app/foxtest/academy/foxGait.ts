/*
 * Allure du renard 3D : un trot souple. La phase suit la distance réellement parcourue, et chaque patte est placée
 * d'après son pied (posé, il recule exactement comme le corps avance) : le renard ne patine pas. Calcul sans three.js.
 */

/** Une unité du modèle Blender (scripts/blender/renard.py), en cases. */
const U = 0.0056;

type Leg = { upper: string; lower: string; offset: number; /** Patte avant : elle suit les épaules. */ front: boolean; side: number; hip: [number, number]; knee: [number, number]; foot: [number, number] };

// Points [vers l'avant, hauteur] de la patte au repos. Trot : les diagonales vont ensemble, l'avant part un peu plus tôt.
const FRONT = { hip: [35, 66], knee: [38.5, 30], foot: [38, 0] } as const;
const BACK = { hip: [-28, 66], knee: [-30, 30], foot: [-38, 0] } as const;
const leg = (name: string, offset: number, rest: typeof FRONT | typeof BACK): Leg => ({
  upper: name,
  lower: `${name}_bas`,
  offset,
  front: rest === FRONT,
  side: (name.endsWith("1") ? 11.6 : -11.6) * U,
  hip: [rest.hip[0] * U, rest.hip[1] * U],
  knee: [rest.knee[0] * U, rest.knee[1] * U],
  foot: [rest.foot[0] * U, rest.foot[1] * U],
});
export const LEGS: Leg[] = [
  leg("patte_ar_1", 0, BACK),
  leg("patte_av_2", 0.05, FRONT),
  leg("patte_ar_2", 0.5, BACK),
  leg("patte_av_1", 0.55, FRONT),
];

/** Longueur d'une foulée complète : elle s'allonge avec la vitesse (cases par seconde), petits pas pour tourner. */
export const strideOf = (speed: number) => Math.min(1.05, 0.16 + 0.33 * speed);

/**
 * Vitesse d'une patte par rapport au sol, vers l'avant et de côté, quand le corps avance (forward, sideways) et tourne (spin,
 * en radians par seconde) : en virage, les pattes extérieures font de plus grands pas et l'avant se déplace de côté.
 */
export function legSpeed(l: Leg, forward: number, sideways: number, spin: number): [number, number] {
  return [forward - spin * l.side, sideways + spin * l.foot[0]];
}

/** Portée d'un pied devant et derrière sa place : au-delà, la patte tendue ne touche plus le sol. */
const REACH = 0.15;
const LIFT = 0.075;
/** Angle d'un segment par rapport à la verticale, positif vers l'avant. */
const tilt = (forward: number, up: number) => Math.atan2(forward, -up);
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

const reachOf = (stride: number) => Math.min(REACH, stride / 4);
/** Part de la foulée passée au sol : la moitié en marchant, moins en courant, où le renard quitte le sol entre deux appuis. */
export const dutyOf = (stride: number) => Math.min(0.5, (2 * reachOf(stride)) / Math.max(stride, 0.001));

const REST_LENGTH = (l: Leg) => Math.hypot(l.knee[0] - l.hip[0], l.knee[1] - l.hip[1]) + Math.hypot(l.foot[0] - l.knee[0], l.foot[1] - l.knee[1]);
/** Les pattes arrière se posent un peu plus sous le corps que leur place au repos. */
const stanceShift = (l: Leg, reach: number) => ((l.front ? -0.006 : 0.03) * reach) / REACH;

/** Hauteur du corps par rapport au repos : assez basse pour que chaque pied posé touche le sol sur tout son appui. */
export function bodyHeight(cycle: number, stride: number) {
  const reach = reachOf(stride);
  const top = Math.min(
    ...LEGS.map((l) => Math.sqrt(REST_LENGTH(l) ** 2 - (Math.abs(l.foot[0] - l.hip[0] + stanceShift(l, reach)) + reach) ** 2) - l.hip[1])
  );
  const amp = (0.012 * reach) / REACH;
  // Au plus bas au milieu de chaque appui, deux fois par foulée.
  return top - 0.008 - amp * (1 + Math.cos((cycle - dutyOf(stride) / 2 + 0.025) * Math.PI * 4));
}

/** Place du pied par rapport au repos, le long de son pas. cycle : 0 à 1, d'abord au sol, puis en l'air. */
export function footPath(cycle: number, stride: number, l?: Leg): [number, number] {
  const c = ((cycle % 1) + 1) % 1;
  const reach = reachOf(stride);
  const duty = dutyOf(stride);
  const shift = l ? stanceShift(l, reach) : 0;
  if (c < duty) return [shift + reach * (1 - (2 * c) / duty), 0];
  const s = (c - duty) / (1 - duty);
  // Le pied quitte le sol en arrière, passe replié sous le corps et se repose sans choc.
  return [shift - reach * Math.cos(Math.PI * s), LIFT * Math.min(1, reach / 0.08) * Math.sin(Math.PI * Math.pow(s, 0.85))];
}

/** Écart de la patte sur le côté, pour poser le pied à « sideways » de sa place. */
export const legSpread = (l: Leg, sideways: number) => Math.atan2(sideways, l.hip[1]);

/** Rotations du haut et du bas de la patte (autour de l'axe X) qui amènent le pied à la place voulue. */
export function legAngles(l: Leg, forward: number, up: number, bodyUp: number): [number, number] {
  const u: [number, number] = [l.knee[0] - l.hip[0], l.knee[1] - l.hip[1]];
  const d: [number, number] = [l.foot[0] - l.knee[0], l.foot[1] - l.knee[1]];
  const lu = Math.hypot(...u);
  const ld = Math.hypot(...d);
  const to: [number, number] = [l.foot[0] + forward - l.hip[0], l.foot[1] + up - l.hip[1] - bodyUp];
  const dist = clamp(Math.hypot(...to), Math.abs(lu - ld) + 0.01, lu + ld - 0.0004);
  const bend = Math.acos(clamp((lu * lu + dist * dist - ld * ld) / (2 * lu * dist), -1, 1));
  const upper = tilt(...to) + bend;
  const lower = Math.atan2(dist * Math.sin(tilt(...to)) - lu * Math.sin(upper), dist * Math.cos(tilt(...to)) - lu * Math.cos(upper));
  const turnUpper = tilt(...u) - upper;
  return [turnUpper, tilt(...d) - lower - turnUpper];
}

/** Suivi amorti sans dépassement : départ et arrivée en douceur, vitesse constante entre les deux. */
export function smoothDamp(current: number, target: number, velocity: number, time: number, dt: number): [number, number] {
  const omega = 2 / Math.max(0.0001, time);
  const x = omega * dt;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velocity + omega * change) * dt;
  return [target + (change + temp) * decay, (velocity - omega * temp) * decay];
}
