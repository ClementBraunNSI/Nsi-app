/*
 * Déplacement du renard guide du musée 3D, sans three.js : il avance dans le sens où il regarde, tourne avant de partir,
 * contourne les meubles, et l'allure de ses pattes suit exactement le chemin parcouru (foxGait.ts).
 */
import { LEGS, legSpeed, smoothDamp, strideOf } from '../../foxtest/academy/foxGait';
import { detour, pushOut, type Box } from './museePlan';

type Point = { x: number; z: number };

/** Un peu plus grand que dans le Sentier. */
export const GUIDE_SIZE = 1.09;
const TOP_SPEED = 3.4;
/** Il repart quand son but s'éloigne vraiment, et s'arrête une fois dessus : pas de petits glissements. */
const START = 0.45;
const STOP = 0.08;

const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export function createGuide(at: Point, facing: number) {
  return {
    pos: { x: at.x, z: at.z },
    speed: 0,
    walking: false,
    /** Cap : les épaules le suivent d'abord, l'arrière-train ensuite. */
    course: { aim: facing, front: facing, back: facing },
    spin: { front: 0, back: 0 },
    /** Phase de la foulée, cadence (foulées par seconde) et force de la marche, de 0 à 1. */
    cycle: 0,
    rhythm: 0,
    gait: 0,
    paces: LEGS.map((): [number, number] => [0, 0]),
    /** Ce qu'il lui reste à tourner, et la distance jusqu'au but. */
    off: 0,
    dist: 0,
  };
}
export type Guide = ReturnType<typeof createGuide>;

/** Une image : le renard va vers goal, puis se tourne vers look. */
export function stepGuide(g: Guide, dt: number, goal: Point, look: Point, boxes: Box[]) {
  const { pos, course, spin } = g;
  g.dist = Math.hypot(goal.x - pos.x, goal.z - pos.z);
  g.walking = g.dist > (g.walking ? STOP : START);
  const to = g.walking ? detour(pos, goal, boxes, 0.42) : look;
  const heading = Math.atan2(to.x - pos.x, to.z - pos.z);
  g.off = angleDelta(course.aim, heading);
  const rate = g.walking ? 4.2 : 2.6;
  course.aim += clamp(g.off, -rate * dt, rate * dt);
  [course.front, spin.front] = smoothDamp(course.front, course.aim, spin.front, 0.08, dt);
  [course.back, spin.back] = smoothDamp(course.back, course.aim, spin.back, 0.16, dt);

  // Il n'avance que dans le sens de son corps, et ralentit tant que son but n'est pas devant lui.
  const way = course.back + angleDelta(course.back, course.front) / 2;
  const ahead = Math.max(0, Math.cos(angleDelta(way, heading)));
  const want = g.walking ? Math.min(TOP_SPEED, 0.25 + g.dist * 2.2) * ahead * ahead : 0;
  g.speed += (want - g.speed) * (1 - Math.exp(-dt * (want < g.speed ? 12 : 5)));
  if (g.speed < 0.01) g.speed = 0;
  const from = { x: pos.x, z: pos.z };
  pos.x += Math.sin(way) * g.speed * dt;
  pos.z += Math.cos(way) * g.speed * dt;
  pushOut(pos, boxes, 0.36);

  const vx = (pos.x - from.x) / Math.max(dt, 0.001) / GUIDE_SIZE;
  const vz = (pos.z - from.z) / Math.max(dt, 0.001) / GUIDE_SIZE;
  g.paces = LEGS.map((l) => {
    const a = l.front ? course.front : course.back;
    return legSpeed(l, vx * Math.sin(a) + vz * Math.cos(a), vx * Math.cos(a) - vz * Math.sin(a), l.front ? spin.front : spin.back);
  });
  const fastest = Math.max(...g.paces.map(([a, s]) => Math.hypot(a, s)));
  g.rhythm = fastest / strideOf(fastest);
  g.cycle += g.rhythm * dt;
  g.gait += (Math.min(1, fastest / 0.2) - g.gait) * (1 - Math.exp(-dt * 20));
  return g;
}
