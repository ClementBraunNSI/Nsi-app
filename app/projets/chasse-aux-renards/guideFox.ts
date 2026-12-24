/* Le renard guide du musée 3D : celui du Sentier, sa pose (marche, virage, assis) et ses ombres au sol. */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { LEGS, bodyHeight, footPath, legAngles, legSpread, strideOf } from '../../foxtest/academy/foxGait';
import { GUIDE_SIZE, type Guide } from './guide';

/** Ombre douce posée au sol, plus dense au centre. */
function softShade(opacity: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(0.45, 'rgba(0,0,0,0.62)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 64, 64);
  }
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity, depthWrite: false })
  );
  shade.position.y = 0.004;
  return shade;
}

export type Fox = {
  model: THREE.Object3D;
  materials: THREE.MeshStandardMaterial[];
  bone: (name: string) => THREE.Object3D;
  bodyRest: THREE.Vector3;
  /** Ombre du corps, et ombre de contact sous chaque patte. */
  shade: THREE.Mesh;
  pawShades: THREE.Mesh[];
};

export function prepareFox(source: THREE.Object3D): Fox {
  const model = cloneSkinned(source);
  const bones = new Map<string, THREE.Object3D>();
  const materials: THREE.MeshStandardMaterial[] = [];
  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.frustumCulled = false;
      const material = (mesh.material as THREE.MeshStandardMaterial).clone();
      // Un léger éclat de sa propre couleur, réglé par le thème.
      material.emissive = new THREE.Color('#ffffff');
      material.emissiveMap = material.map;
      mesh.material = material;
      materials.push(material);
    }
    if ((object as THREE.Bone).isBone) bones.set(object.name, object);
  });
  const spare = new THREE.Object3D();
  const bone = (name: string) => bones.get(name) ?? spare;
  return { model, materials, bone, bodyRest: bone('corps').position.clone(), shade: softShade(0.3), pawShades: LEGS.map(() => softShade(0.5)) };
}

type Stance = {
  guide: Guide;
  /** Assis : de 0 à 1. */
  sit: number;
  t: number;
  calm: number;
  /** Direction du regard : levé (vers le haut) et de côté. */
  up: number;
  aside: number;
  reduced: boolean;
};

/** Pose du renard : trot, virage, position assise et petits mouvements au repos. */
export function poseFox(fox: Fox, s: Stance) {
  const b = fox.bone;
  const { guide, sit, t, calm } = s;
  const { gait, cycle, rhythm, paces } = guide;
  const bend = Math.atan2(Math.sin(guide.course.front - guide.course.back), Math.cos(guide.course.front - guide.course.back));
  const free = 1 - sit;
  const ph = cycle * Math.PI * 2;
  const fastest = Math.max(...paces.map(([a, d]) => Math.hypot(a, d)));
  const bodyUp = bodyHeight(cycle, strideOf(fastest)) * gait * free;
  const pitch = Math.sin(ph * 2 - 0.4) * 0.018 * gait;
  const roll = Math.sin(ph) * 0.025 * gait;
  const breath = Math.sin(t * 1.7) * 0.006 * calm;
  // Assis : l'arrière-train descend au sol, le poitrail se relève.
  const body = b('corps');
  body.position.set(fox.bodyRest.x, fox.bodyRest.y + bodyUp - 0.128 * sit, fox.bodyRest.z);
  body.rotation.set(pitch - 0.72 * sit + breath, 0, roll);
  b('avant').rotation.set(-0.12 * sit + breath, bend, 0);
  LEGS.forEach((l, i) => {
    const [ahead, aside] = paces[i];
    const pace = Math.hypot(ahead, aside);
    const [along, lift] = footPath(cycle + l.offset, pace / Math.max(rhythm, 0.001), l);
    const k = pace > 0.001 ? (along * gait) / pace : 0;
    const [upper, lower] = legAngles(l, ahead * k, lift * gait, bodyUp);
    const seat = l.front ? [0.8, 0, 0.04] : [-0.6, 0.2 * Math.sign(l.side), 1.05];
    b(l.upper).rotation.set((upper - pitch) * free + (seat[0] - breath * 2) * sit, 0, (legSpread(l, aside * k) - roll) * free + seat[1] * sit);
    b(l.lower).rotation.set(lower * free + seat[2] * sit, 0, 0);
  });
  b('tete').rotation.set(
    (0.07 + Math.sin(ph * 2 - 1.1) * 0.035) * gait - pitch + 0.72 * sit - s.up + Math.sin(t * 0.9) * 0.025 * calm,
    s.aside - bend + Math.sin(t * 0.6) * 0.14 * calm,
    Math.sin(t * 0.43) * 0.05 * calm * sit
  );
  // Queue : relevée au trot, balancée au repos, enroulée au sol une fois assis.
  const sway = (lag: number) => Math.sin(ph - lag) * 0.13 * gait + Math.sin(t * 1.5 - lag) * 0.16 * calm * free;
  b('queue_1').rotation.set(0.3 * gait + 1.0 * sit, sway(0.6) - bend * 0.6 + 1.1 * sit, 0);
  b('queue_2').rotation.set(0.16 * gait + 0.3 * sit, sway(1.6) * 1.4 - bend * 0.5 + (0.8 + Math.sin(t * 1.2) * 0.08 * calm) * sit, 0);
  const twitch = !s.reduced && t % 5 < 0.3 ? Math.sin(((t % 5) / 0.3) * Math.PI) * 0.35 : 0;
  b('oreille_g').rotation.set(-0.12 * gait, 0, -twitch);
  b('oreille_d').rotation.set(-0.12 * gait, 0, 0);
}

const paw = new THREE.Vector3();

/** Ombres au sol : chacune suit sa patte et s'efface quand le pied se lève. */
export function groundPaws(fox: Fox, rig: THREE.Object3D, sit: number) {
  rig.updateMatrixWorld(true);
  LEGS.forEach((l, i) => {
    const shade = fox.pawShades[i];
    // Bout de la patte, dans le repère de son os inférieur.
    paw.set(0, l.foot[1] - l.knee[1], l.foot[0] - l.knee[0]);
    fox.bone(l.lower).localToWorld(paw);
    rig.worldToLocal(paw);
    const near = Math.max(0, 1 - Math.max(0, paw.y) / 0.09);
    shade.position.set(paw.x, 0.006, paw.z + 0.02);
    const size = 0.17 + 0.07 * (1 - near);
    shade.scale.set(size, 1, size * 1.35);
    (shade.material as THREE.MeshBasicMaterial).opacity = 0.55 * near;
  });
  fox.shade.scale.set((0.62 + 0.2 * sit) * GUIDE_SIZE, 1, (1.15 - 0.3 * sit) * GUIDE_SIZE);
}
