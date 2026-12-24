import { describe, expect, it } from "vitest";
import { LEGS, footPath, legAngles, legSpeed, smoothDamp, strideOf } from "./foxGait";

/** Pied obtenu en appliquant les deux rotations au squelette, comme three.js. */
function footOf(l: (typeof LEGS)[number], upper: number, lower: number) {
  const turn = ([f, h]: [number, number], a: number): [number, number] => [h * Math.sin(a) + f * Math.cos(a), h * Math.cos(a) - f * Math.sin(a)];
  const u = turn([l.knee[0] - l.hip[0], l.knee[1] - l.hip[1]], upper);
  const d = turn([l.foot[0] - l.knee[0], l.foot[1] - l.knee[1]], upper + lower);
  return [l.hip[0] + u[0] + d[0], l.hip[1] + u[1] + d[1]];
}

describe("allure du renard 3D", () => {
  it("garde les pattes au repos quand rien ne bouge", () => {
    for (const l of LEGS) {
      const [f, h] = footOf(l, ...legAngles(l, 0, 0, 0));
      expect(f).toBeCloseTo(l.foot[0], 2);
      expect(h).toBeCloseTo(l.foot[1], 2);
    }
  });

  it("amène le pied à la place demandée", () => {
    for (const l of LEGS) {
      const [f, h] = footOf(l, ...legAngles(l, 0.05, 0.06, -0.012));
      expect(f).toBeCloseTo(l.foot[0] + 0.05, 3);
      expect(h).toBeCloseTo(l.foot[1] + 0.06 + 0.012, 3);
    }
  });

  it("fait reculer le pied posé d'autant que le corps avance", () => {
    const stride = strideOf(1.9);
    const [a] = footPath(0.2, stride);
    const [b] = footPath(0.3, stride);
    expect(a - b).toBeCloseTo(0.1 * stride, 3);
  });

  it("ne saute pas entre le sol et l'air, et ne traverse jamais le sol", () => {
    for (let i = 0; i < 200; i += 1) {
      const [f, h] = footPath(i / 200, 0.8);
      const [g, k] = footPath((i + 1) / 200, 0.8);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(Math.abs(f - g)).toBeLessThan(0.01);
      expect(Math.abs(h - k)).toBeLessThan(0.01);
    }
  });

  it("fait de plus grands pas à l'extérieur du virage, et de côté devant et derrière en sens contraires", () => {
    const [left] = LEGS.filter((l) => l.front && l.side > 0);
    const [right] = LEGS.filter((l) => l.front && l.side < 0);
    const [back] = LEGS.filter((l) => !l.front);
    // spin > 0 : virage vers +X, la patte de ce côté est à l'intérieur.
    expect(legSpeed(left, 1, 0, 3)[0]).toBeLessThan(legSpeed(right, 1, 0, 3)[0]);
    expect(legSpeed(left, 0, 0, 3)[1]).toBeGreaterThan(0);
    expect(legSpeed(back, 0, 0, 3)[1]).toBeLessThan(0);
  });

  it("rejoint la case visée sans la dépasser", () => {
    let x = 0;
    let v = 0;
    for (let i = 0; i < 90; i += 1) {
      [x, v] = smoothDamp(x, 1, v, 0.1, 1 / 60);
      expect(x).toBeLessThanOrEqual(1.0001);
    }
    expect(x).toBeCloseTo(1, 3);
  });
});
