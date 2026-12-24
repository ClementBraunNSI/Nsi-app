/** Obstacles au sol du musée (bancs, statues, plantes) : rectangle centré en (x, z), demi-largeurs hx et hz. Calcul sans three.js. */
export type Box = { x: number; z: number; hx: number; hz: number };

/** Repousse un point hors des obstacles, en gardant autour de lui un espace libre (rayon) : on glisse le long, sans traverser. */
export function pushOut(point: { x: number; z: number }, boxes: Box[], radius: number) {
  for (const box of boxes) {
    const dx = point.x - box.x;
    const dz = point.z - box.z;
    const overX = box.hx + radius - Math.abs(dx);
    const overZ = box.hz + radius - Math.abs(dz);
    if (overX <= 0 || overZ <= 0) continue;
    // Par le côté le plus proche ; pile au milieu, toujours du même côté.
    if (overX < overZ) point.x += (dx < 0 ? -1 : 1) * overX;
    else point.z += (dz < 0 ? -1 : 1) * overZ;
  }
  return point;
}

type Point = { x: number; z: number };

/** Le trajet droit de a vers b passe-t-il dans la boîte, élargie de r ? */
function crosses(a: Point, b: Point, box: Box, r: number) {
  let start = 0;
  let end = 1;
  for (const [from, to, half] of [
    [a.x - box.x, b.x - box.x, box.hx + r],
    [a.z - box.z, b.z - box.z, box.hz + r],
  ]) {
    const d = to - from;
    if (Math.abs(d) < 1e-6) {
      if (Math.abs(from) >= half) return false;
      continue;
    }
    const [t0, t1] = [(-half - from) / d, (half - from) / d];
    start = Math.max(start, Math.min(t0, t1));
    end = Math.min(end, Math.max(t0, t1));
  }
  return start < end;
}

/** Prochain point à viser pour rejoindre goal : le but s'il est en vue, sinon le meilleur coin du premier meuble gênant. */
export function detour(from: Point, goal: Point, boxes: Box[], radius: number): Point {
  const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
  // Une marge en moins : au bord même du meuble, le passage reste libre.
  const block = boxes
    .filter((box) => crosses(from, goal, box, radius - 0.08))
    .sort((p, q) => length(from, p) - length(from, q))[0];
  if (!block) return goal;
  const corners = [-1, 1].flatMap((i) => [-1, 1].map((j) => ({ x: block.x + i * (block.hx + radius), z: block.z + j * (block.hz + radius) })));
  const open = corners.filter((p) => length(from, p) > 0.12 && !crosses(from, p, block, radius - 0.08));
  return open.sort((p, q) => length(from, p) + length(p, goal) - length(from, q) - length(q, goal))[0] ?? goal;
}
