import { describe, expect, it } from 'vitest';
import { LEGS, bodyHeight, dutyOf, footPath, legAngles, strideOf } from '../app/foxtest/academy/foxGait';
import { createGuide, stepGuide, GUIDE_SIZE } from '../app/projets/chasse-aux-renards/guide';
import { detour, type Box } from '../app/projets/chasse-aux-renards/museePlan';

const turn = ([f, h]: number[], a: number) => [h * Math.sin(a) + f * Math.cos(a), h * Math.cos(a) - f * Math.sin(a)];

describe('marche du renard guide', () => {
  it.each([0.4, 1, 1.9, 2.5, 3.1])('pose les pieds au sol sans flotter ni glisser à la vitesse %s', (speed) => {
    const stride = strideOf(speed);
    const steps = 400;
    for (const l of LEGS) {
      let last: number | null = null;
      for (let i = 0; i < steps; i += 1) {
        const cycle = i / steps;
        const at = (((cycle + l.offset) % 1) + 1) % 1;
        const [along, lift] = footPath(cycle + l.offset, stride, l);
        const body = bodyHeight(cycle, stride);
        const [upper, lower] = legAngles(l, along, lift, body);
        const u = turn([l.knee[0] - l.hip[0], l.knee[1] - l.hip[1]], upper);
        const d = turn([l.foot[0] - l.knee[0], l.foot[1] - l.knee[1]], upper + lower);
        const x = l.hip[0] + u[0] + d[0];
        if (at < dutyOf(stride)) {
          expect(Math.abs(l.hip[1] + body + u[1] + d[1])).toBeLessThan(0.002);
          if (last !== null) expect(last - x).toBeCloseTo(stride / steps, 3);
          last = x;
        } else last = null;
      }
    }
  });

  it('avance dans le sens du corps, contourne le banc et s’arrête sur son but', () => {
    const bench: Box = { x: 0, z: 0, hx: 0.34, hz: 1.07 };
    for (const [from, goal, facing] of [
      [{ x: 0, z: -4 }, { x: 0, z: 4 }, 0],
      [{ x: 0, z: -4 }, { x: 0, z: 4 }, Math.PI],
      [{ x: -2, z: 0 }, { x: 2, z: 0.1 }, Math.PI / 2],
    ] as const) {
      const g = createGuide(from, facing);
      for (let i = 0; i < 60 * 9; i += 1) {
        const before = { ...g.pos };
        stepGuide(g, 1 / 60, goal, { x: 5, z: 5 }, [bench]);
        const move = Math.hypot(g.pos.x - before.x, g.pos.z - before.z);
        // Jamais de travers ni à reculons, sauf la légère courbe d'un virage.
        if (move > 0.004) {
          const way = Math.atan2(g.pos.x - before.x, g.pos.z - before.z);
          expect(Math.cos(way - g.course.back)).toBeGreaterThan(0.8);
        }
        expect(Math.abs(g.pos.x) >= 0.69 || Math.abs(g.pos.z) >= 1.42).toBe(true);
      }
      expect(Math.hypot(g.pos.x - goal.x, g.pos.z - goal.z)).toBeLessThan(0.12);
      expect(g.speed).toBe(0);
    }
  });

  it('suit un visiteur qui marche sans se laisser distancer', () => {
    const g = createGuide({ x: 0, z: 0 }, 0);
    let z = 0;
    for (let i = 0; i < 60 * 6; i += 1) stepGuide(g, 1 / 60, { x: 0, z: (z += 3 / 60) }, { x: 0, z: 0 }, []);
    expect(z - g.pos.z).toBeLessThan(1.8);
    expect(g.rhythm * strideOf(g.speed / GUIDE_SIZE)).toBeCloseTo(g.speed / GUIDE_SIZE, 1);
  });

  it('vise directement le but quand rien ne gêne', () => {
    expect(detour({ x: 0, z: 0 }, { x: 3, z: 3 }, [{ x: -4, z: 0, hx: 1, hz: 1 }], 0.4)).toEqual({ x: 3, z: 3 });
  });
});
