import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { beforeAll, describe, expect, it } from "vitest";
import { FOX_SIZE, HEN_BROOD, HEN_PERCH, NEST_SIZE, NEST_STOP, ROCK_SIZE, SIGN, leapOver } from "./clearance";

type Point = [number, number, number];
const MODELS = path.join(process.cwd(), "public/images/foxtest/academy/3d");

/** Sommets d'une pièce, dans le repère de son modèle (Z vers l'avant). */
async function points(file: string, names?: string[]) {
  const doc = await new NodeIO().read(path.join(MODELS, `${file}.glb`));
  const out: Point[] = [];
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh() || (names && !names.includes(node.getName()))) continue;
    const t = node.getWorldTranslation();
    for (const primitive of node.getMesh()!.listPrimitives()) {
      const position = primitive.getAttribute("POSITION")!;
      for (let i = 0; i < position.getCount(); i += 1) {
        const v = position.getElement(i, []) as number[];
        out.push([v[0] + t[0], v[1] + t[1], v[2] + t[2]]);
      }
    }
  }
  return out;
}
const flat = (list: Point[]) => Math.max(...list.map(([x, , z]) => Math.hypot(x, z)));

describe("place de chacun sur le plateau 3D", () => {
  let fox: Point[];
  let hen: Point[];
  let nest: Point[];
  let sign: Point[];
  let rocks: Point[];
  beforeAll(async () => {
    [fox, hen, nest, sign, rocks] = await Promise.all([
      points("renard"), points("poule"), points("decor", ["nid"]), points("decor", ["panneau"]), points("decor", ["rocher_1", "rocher_2"]),
    ]);
  });

  it("laisse le renard tourner à côté du nid et des rochers sans les toucher", () => {
    const sweep = flat(fox) * FOX_SIZE;
    expect(sweep + flat(nest) * NEST_SIZE).toBeLessThan(1);
    expect(sweep + flat(rocks) * ROCK_SIZE).toBeLessThan(1);
  });

  it("arrête le renard devant le nid, pattes dehors", () => {
    const feet = Math.max(...fox.filter(([, y]) => y < 0.12).map(([, , z]) => z)) * FOX_SIZE;
    expect(NEST_STOP - feet).toBeGreaterThan(flat(nest) * NEST_SIZE);
  });

  it("garde un écart entre le museau et la poule, avant et après son saut", () => {
    const nose = Math.max(...fox.map(([, , z]) => z)) * FOX_SIZE;
    const beak = Math.max(...hen.map(([, , z]) => z));
    expect(1 - nose - beak).toBeGreaterThan(0.1);
    expect(NEST_STOP - nose + HEN_PERCH.back - beak).toBeGreaterThan(0.1);
  });

  it("pose la poule sur les œufs et sur le bord du nid, pas dedans", () => {
    const eggs = Math.max(...nest.filter(([x, , z]) => Math.hypot(x, z) < 0.12).map(([, y]) => y)) * NEST_SIZE;
    const belly = Math.min(...hen.filter(([, y]) => y > 0.075).map(([, y]) => y));
    expect(HEN_BROOD.up + belly).toBeGreaterThan(eggs - 0.03);
    const rim = Math.max(...nest.map(([, y]) => y)) * NEST_SIZE;
    expect(Math.abs(HEN_PERCH.up - rim)).toBeLessThan(0.05);
    expect(HEN_PERCH.back).toBeLessThan(flat(nest) * NEST_SIZE);
  });

  it("laisse passer le renard devant le panneau, dans les deux sens", () => {
    const board = sign.map(([x, y, z]): Point => [x * SIGN.size + SIGN.x, y * SIGN.size, z * SIGN.size + SIGN.z]);
    const wide = Math.max(...fox.map(([x]) => Math.abs(x))) * FOX_SIZE;
    // De gauche à droite : le corps reste devant la planche. De bas en haut : la tête passe à côté.
    expect(Math.max(...board.map(([, , z]) => z))).toBeLessThan(-wide);
    const front = fox.filter(([, , z]) => z * FOX_SIZE > 0.3).map(([x]) => Math.abs(x) * FOX_SIZE);
    expect(Math.min(...board.map(([x]) => x))).toBeGreaterThan(Math.max(...front) - 0.02);
  });

  it("saute assez haut quand le programme traverse la case du nid", () => {
    const rim = Math.max(...nest.map(([, y]) => y)) * NEST_SIZE;
    for (const d of [0, 0.1, 0.2, 0.3]) expect(leapOver(d)).toBeGreaterThan(rim);
    expect(leapOver(1)).toBe(0);
  });
});
