/*
 * Place de chacun sur le plateau 3D : tailles et distances pour que le renard, la poule, le nid, les rochers et le panneau
 * ne se traversent pas. Une case = 1. Les tests (clearance.test.ts) comparent ces valeurs aux vrais modèles.
 */

export const FOX_SIZE = 0.92;
export const NEST_SIZE = 0.88;
export const ROCK_SIZE = 0.95;

/** À l'arrivée, le renard s'arrête devant le nid, à cette distance de son centre. */
export const NEST_STOP = 0.65;

/** La poule couve sur les œufs ; rattrapée, elle saute sur le bord du nid, du côté opposé au renard. */
export const HEN_BROOD = { back: 0, up: 0.135 };
export const HEN_PERCH = { back: 0.33, up: 0.17 };

/** Panneau planté dans l'angle du fond de sa case : le renard peut passer devant ou monter le long. */
export const SIGN = { x: 0.42, z: -0.4, size: 0.85 };

/** Programme qui continue après la poule : le renard saute par-dessus le nid, et la poule s'envole le temps du passage. */
const LEAP_REACH = 0.8;
const LEAP_HEIGHT = 0.42;
export function leapOver(distance: number) {
  const k = Math.max(0, 1 - distance / LEAP_REACH);
  return LEAP_HEIGHT * Math.sin((Math.min(1, k * 1.5) * Math.PI) / 2);
}
export const HEN_FLIGHT = 1.15;
