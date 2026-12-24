import { describe, expect, it } from 'vitest';
import { pushOut, type Box } from '../app/projets/chasse-aux-renards/museePlan';

const bench: Box = { x: 0, z: 0, hx: 0.34, hz: 1.07 };

describe('déplacements dans le musée 3D', () => {
  it('ne change rien loin des meubles', () => {
    expect(pushOut({ x: 2, z: 0 }, [bench], 0.4)).toEqual({ x: 2, z: 0 });
  });

  it('repousse le visiteur au bord du banc, par le côté le plus proche', () => {
    expect(pushOut({ x: 0.2, z: 0.1 }, [bench], 0.4).x).toBeCloseTo(0.74);
    expect(pushOut({ x: -0.2, z: 0.1 }, [bench], 0.4).x).toBeCloseTo(-0.74);
    expect(pushOut({ x: 0.1, z: 1.3 }, [bench], 0.4).z).toBeCloseTo(1.47);
  });

  it('ne laisse jamais traverser, même en marchant droit dessus', () => {
    const at = { x: 0.05, z: 4 };
    for (let i = 0; i < 400; i += 1) {
      at.z -= 0.03;
      pushOut(at, [bench], 0.4);
      expect(Math.abs(at.x) >= 0.739 || Math.abs(at.z) >= 1.469).toBe(true);
    }
  });
});
