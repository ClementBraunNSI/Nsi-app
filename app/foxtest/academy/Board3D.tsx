"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { FoxAction } from "./Board";
import type { ChapterId, Direction, Position, World } from "./types";
import { FOX_SIZE, HEN_BROOD, HEN_FLIGHT, HEN_PERCH, NEST_SIZE, NEST_STOP, ROCK_SIZE, SIGN, leapOver } from "./clearance";
import { LEGS, bodyHeight, footPath, legAngles, legSpeed, legSpread, smoothDamp, strideOf } from "./foxGait";
import { posKey, samePos } from "./world";
import styles from "./academy.module.css";

type Props = {
  world: World;
  foxPos: Position;
  foxDir: Direction;
  foxAction: FoxAction;
  /** Durée d'une case, en millisecondes : le renard la traverse d'une allure régulière. */
  stepMs: number;
  signLabel?: string;
  chapter: ChapterId;
  trail: Array<Position & { dir: Direction }>;
};

/* ---------- Saisons : la lumière. Les couleurs viennent de la texture des modèles, une ligne par saison ---------- */

type Season = {
  /** Ligne de la texture du décor (scripts/blender/palette.py). */
  row: number;
  sun: string;
  hemi: { sky: string; ground: string; intensity: number };
  key: { color: string; intensity: number; position: [number, number, number] };
  /** Part de lumière propre des modèles : leurs couleurs restent vives à l'ombre, presque rien la nuit. */
  glow: number;
  night?: boolean;
};

const SEASONS: Record<ChapterId, Season> = {
  sequence: {
    row: 0, sun: "#fff1b8", glow: 0.2,
    hemi: { sky: "#eef6ff", ground: "#a9c08e", intensity: 1.35 },
    key: { color: "#fff6e6", intensity: 2.1, position: [-5, 10, 7] },
  },
  variables: {
    row: 1, sun: "#ffe680", glow: 0.2,
    hemi: { sky: "#f2f8ff", ground: "#b4c48a", intensity: 1.35 },
    key: { color: "#fff3d4", intensity: 2.3, position: [-4, 11, 6] },
  },
  conditions: {
    row: 2, sun: "#ffd38a", glow: 0.18,
    hemi: { sky: "#fff0e0", ground: "#bda878", intensity: 1.35 },
    key: { color: "#ffe6c4", intensity: 2.1, position: [-6, 8, 6] },
  },
  for: {
    row: 3, sun: "#ffcf8a", glow: 0.16,
    hemi: { sky: "#ffe4d4", ground: "#95a58a", intensity: 1.3 },
    key: { color: "#ffc79c", intensity: 2.1, position: [-8, 5.5, 5] },
  },
  while: {
    row: 4, sun: "#f5f0d0", glow: 0.12, night: true,
    hemi: { sky: "#b4c2ee", ground: "#4a5a66", intensity: 1.25 },
    key: { color: "#d4dcff", intensity: 1.6, position: [-5, 9, 5] },
  },
};
const SEASON_ROWS = 5;

/** Le même hachage que le plateau 2D : les fleurs sont aux mêmes endroits. */
function noise(x: number, y: number, seed: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

const YAW: Record<Direction, number> = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
const DIRECTION_LABEL: Record<Direction, string> = { N: "le haut", E: "la droite", S: "le bas", W: "la gauche" };

/* ---------- Modèles glTF (chargés une fois pour toute la page) ---------- */

const MODELS = "/images/foxtest/academy/3d";
type Models = { fox: THREE.Group; hen: THREE.Group; decor: THREE.Group };
let modelsPromise: Promise<Models> | null = null;

function loadModels() {
  if (!modelsPromise) {
    const loader = new GLTFLoader();
    const load = (name: string) => loader.loadAsync(`${MODELS}/${name}.glb`).then((file) => file.scene);
    modelsPromise = Promise.all([load("renard"), load("poule"), load("decor")]).then(([fox, hen, decor]) => ({ fox, hen, decor }));
    modelsPromise.catch(() => {
      modelsPromise = null;
    });
  }
  return modelsPromise;
}

/** Le dessin éclaire un peu par lui-même : ses couleurs restent vives côté ombre. */
function selfLit(material: THREE.MeshStandardMaterial, intensity: number) {
  material.emissive = new THREE.Color("#ffffff");
  material.emissiveMap = material.map;
  material.emissiveIntensity = intensity;
  return material;
}

function prepareHen(source: THREE.Object3D) {
  const model = source.clone(true);
  const materials: THREE.MeshStandardMaterial[] = [];
  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.material = selfLit((mesh.material as THREE.MeshStandardMaterial).clone(), 0);
    materials.push(mesh.material as THREE.MeshStandardMaterial);
  });
  const part = (name: string) => model.getObjectByName(name) ?? new THREE.Object3D();
  return { model, materials, part };
}

/* ---------- Le renard : modèle à facettes et squelette (scripts/blender/renard.py) ---------- */

function prepareFox(source: THREE.Object3D) {
  const model = cloneSkinned(source);
  const bones = new Map<string, THREE.Bone>();
  const materials: THREE.MeshStandardMaterial[] = [];
  model.traverse((object) => {
    const mesh = object as THREE.SkinnedMesh;
    if (mesh.isSkinnedMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const material = selfLit((mesh.material as THREE.MeshStandardMaterial).clone(), 0);
      mesh.material = material;
      materials.push(material);
    }
    const bone = object as THREE.Bone;
    if (bone.isBone) bones.set(bone.name, bone);
  });
  const spare = new THREE.Object3D();
  return {
    model,
    materials,
    bones: [...bones.values()],
    bodyY: bones.get("corps")?.position.y ?? 0,
    bone: (name: string): THREE.Object3D => bones.get(name) ?? spare,
  };
}

/* ---------- Le décor : modèles Blender (scripts/blender/decor.py) ---------- */

/** Pièces du décor aux couleurs d'une saison : même forme, texture décalée d'une ligne. */
function decorKit(decor: THREE.Group, season: Season) {
  let source: THREE.Texture | null = null;
  decor.traverse((object) => {
    source ??= ((object as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.map ?? null;
  });
  const map = (source as THREE.Texture | null)!.clone();
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.offset.y = season.row / SEASON_ROWS;
  map.needsUpdate = true;
  const paint = (extra: THREE.MeshStandardMaterialParameters, glow: number) =>
    selfLit(new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, ...extra }), glow);
  const plain = paint({}, season.glow);
  const cloud = paint({}, season.night ? 0.3 : 0.5);
  const print = season.night
    ? new THREE.MeshBasicMaterial({ color: "#dfe6ff", transparent: true, opacity: 0.35, depthWrite: false })
    : paint({ transparent: true, opacity: 0.6, depthWrite: false }, season.glow);

  return (name: string, options: { size?: number; shadow?: boolean } = {}) => {
    const model = decor.getObjectByName(name) as THREE.Mesh | undefined;
    const object = new THREE.Mesh(model?.geometry, name.startsWith("nuage") ? cloud : name === "empreinte" ? print : plain);
    object.scale.setScalar(options.size ?? 1);
    object.castShadow = options.shadow ?? true;
    object.receiveShadow = !name.startsWith("nuage");
    // La forme est commune à toute la page : seules les couleurs sont libérées avec le décor.
    object.userData.sharedGeometry = true;
    return object;
  };
}
type Kit = ReturnType<typeof decorKit>;

/** Le mot du panneau, écrit sur la planche. */
function signTexture(label: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#5a3318";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const text = label.toUpperCase();
  ctx.font = `800 ${text.length > 4 ? 104 : 150}px system-ui, sans-serif`;
  ctx.fillText(text, 256, 136, 480);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function signPost(piece: Kit, label: string) {
  const group = new THREE.Group();
  const text = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.3),
    new THREE.MeshBasicMaterial({ map: signTexture(label), transparent: true, depthWrite: false }),
  );
  text.position.set(0, 0.605, 0.059);
  group.add(piece("panneau"), text);
  return group;
}

function dispose(object: THREE.Object3D) {
  object.traverse((child) => {
    const m = child as THREE.Mesh;
    if (!m.isMesh) return;
    if (!m.userData.sharedGeometry) m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      (mat as THREE.MeshStandardMaterial).map?.dispose();
      mat.dispose();
    }
  });
}

/* ---------- Le plateau ---------- */

type Rig = {
  fox: ReturnType<typeof prepareFox> | null;
  hen: ReturnType<typeof prepareHen> | null;
};

export default function Board3D({ world, foxPos, foxDir, foxAction, stepMs, signLabel, chapter, trail }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  // Modèles du décor : le plateau se construit dès qu'ils sont arrivés.
  const [decor, setDecor] = useState<THREE.Group | null>(null);
  const three = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    staticGroup: THREE.Group;
    trailGroup: THREE.Group;
    foxRig: THREE.Group;
    henRig: THREE.Group;
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    fireflies: THREE.Group;
    rig: Rig;
    clock: THREE.Clock;
    fit: () => void;
  } | null>(null);
  // État que lit la boucle d'animation, mis à jour par les props.
  const live = useRef({
    target: new THREE.Vector3(),
    dir: "E" as Direction,
    glow: 0.2,
    step: 0.5,
    action: "idle" as FoxAction,
    actionAt: 0,
    atGoal: false,
    /** Direction d'arrivée devant le nid ; null quand le renard est ailleurs. */
    entry: null as Direction | null,
    /** Le programme continue après la poule : le renard franchit le nid. */
    leaving: false,
    snap: true,
    shakeAt: -10,
  });

  const toWorld = (p: Position) => new THREE.Vector3(p.x - (world.cols - 1) / 2, 0, p.y - (world.rows - 1) / 2);

  /* Création de la scène, une fois. */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
    const hemi = new THREE.HemisphereLight("#ffffff", "#88aa66", 1.4);
    const key = new THREE.DirectionalLight("#ffffff", 2.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(hemi, key, key.target);

    const staticGroup = new THREE.Group();
    const trailGroup = new THREE.Group();
    const foxRig = new THREE.Group();
    foxRig.scale.setScalar(FOX_SIZE);
    const henRig = new THREE.Group();
    const fireflies = new THREE.Group();
    scene.add(staticGroup, trailGroup, foxRig, henRig, fireflies);

    const rig: Rig = { fox: null, hen: null };
    const clock = new THREE.Clock();
    const state = { renderer, scene, camera, staticGroup, trailGroup, foxRig, henRig, hemi, key, fireflies, rig, clock, fit: () => {} };

    state.fit = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      // Recul cherché par dichotomie : le plus près possible, avec toute l'île (arbres et pointe) dans le cadre.
      const points = (camera.userData.frame as THREE.Vector3[] | undefined) ?? [new THREE.Vector3(-3, 0, -3), new THREE.Vector3(3, 0, 3)];
      const elevation = THREE.MathUtils.degToRad(40);
      const target = new THREE.Vector3(0, -0.35, 0.1);
      const place = (distance: number) => {
        camera.position.set(0, Math.sin(elevation) * distance, Math.cos(elevation) * distance).add(target);
        camera.lookAt(target);
        camera.updateMatrixWorld();
      };
      const fits = () =>
        points.every((point) => {
          const p = point.clone().project(camera);
          return Math.abs(p.x) <= 0.94 && Math.abs(p.y) <= 0.9 && p.z < 1;
        });
      let near = 2;
      let far = 80;
      for (let i = 0; i < 24; i += 1) {
        const mid = (near + far) / 2;
        place(mid);
        if (fits()) far = mid;
        else near = mid;
      }
      place(far);
      camera.userData.base = camera.position.clone();
    };

    const observer = new ResizeObserver(() => state.fit());
    observer.observe(host);
    three.current = state;

    let disposed = false;
    loadModels()
      .then(({ fox, hen, decor: scenery }) => {
        if (disposed) return;
        rig.fox = prepareFox(fox);
        rig.hen = prepareHen(hen);
        foxRig.add(rig.fox.model);
        henRig.add(rig.hen.model);
        setDecor(scenery);
        host.dataset.ready = "true";
      })
      .catch(() => {
        host.dataset.ready = "error";
      });

    /* Boucle d'animation */
    let frame = 0;
    let visible = true;
    let nextEar = 3;
    let nextPeck = 2;
    let peckAt = -10;
    let earAt = -10;
    let earSide = 1;
    // Marche : point de passage qui file à vitesse constante, renard qui le suit, distance parcourue.
    const lead = new THREE.Vector3();
    const goalSeen = new THREE.Vector3();
    let leadSpeed = 0;
    const velocity = { x: 0, z: 0 };
    // Virage : un cap tourne à vitesse constante ; la tête, les épaules, l'arrière-train et la queue le suivent, chacun plus tard.
    const course = { aim: 0, head: 0, front: 0, back: 0, tail: 0 };
    const spin = { head: 0, front: 0, back: 0, tail: 0 };
    let cycle = 0;
    let gait = 0;
    let push = 0;
    let lastSpeed = 0;
    let hop = 0;
    let flight = 0;

    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (!visible || document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.elapsedTime;
      const s = live.current;
      const since = t - s.actionAt;

      // Déplacement : une case se traverse en « step » secondes, sans à-coup entre deux cases.
      const yaw = YAW[s.dir];
      if (s.snap || reduced || foxRig.position.distanceTo(s.target) > 2.2) {
        foxRig.position.copy(s.target);
        lead.copy(s.target);
        goalSeen.copy(s.target);
        Object.assign(velocity, { x: 0, z: 0 });
        s.leaving = false;
        for (const key of ["aim", "head", "front", "back", "tail"] as const) course[key] = yaw;
        Object.assign(spin, { head: 0, front: 0, back: 0, tail: 0 });
      }
      s.snap = false;
      if (!goalSeen.equals(s.target)) {
        goalSeen.copy(s.target);
        leadSpeed = lead.distanceTo(s.target) / s.step;
      }
      const left = lead.distanceTo(s.target);
      if (left > 0) lead.lerp(s.target, Math.min(1, (leadSpeed * dt) / left));
      const ease = Math.min(0.1, s.step * 0.2);
      [foxRig.position.x, velocity.x] = smoothDamp(foxRig.position.x, lead.x, velocity.x, ease, dt);
      [foxRig.position.z, velocity.z] = smoothDamp(foxRig.position.z, lead.z, velocity.z, ease, dt);
      const turnLeft = Math.atan2(Math.sin(yaw - course.aim), Math.cos(yaw - course.aim));
      // Un quart de tour dure un peu moins que la pause du virage : l'arrière-train finit de suivre pendant le premier pas.
      const rate = Math.PI / 2 / (s.step * 0.85);
      course.aim += THREE.MathUtils.clamp(turnLeft, -rate * dt, rate * dt);
      // La tête regarde déjà vers la nouvelle direction, sans se tordre.
      const look = course.aim + THREE.MathUtils.clamp(turnLeft, -0.6, 0.6);
      [course.head, spin.head] = smoothDamp(course.head, look, spin.head, ease * 0.8, dt);
      [course.front, spin.front] = smoothDamp(course.front, course.aim, spin.front, ease * 0.7, dt);
      [course.back, spin.back] = smoothDamp(course.back, course.aim, spin.back, ease * 1.7, dt);
      [course.tail, spin.tail] = smoothDamp(course.tail, course.aim, spin.tail, ease * 2.7, dt);
      foxRig.rotation.y = course.back;

      const fox = rig.fox;
      if (fox) {
        for (const bone of fox.bones) bone.rotation.set(0, 0, 0);
        const b = fox.bone;
        const calm = reduced ? 0 : 1;

        // Allure : la phase suit le chemin parcouru par les pattes, y compris les petits pas de côté du virage.
        const speed = Math.hypot(velocity.x, velocity.z) / FOX_SIZE;
        const paces = LEGS.map((l) => {
          const heading = l.front ? course.front : course.back;
          const ahead = (velocity.x * Math.sin(heading) + velocity.z * Math.cos(heading)) / FOX_SIZE;
          const aside = (velocity.x * Math.cos(heading) - velocity.z * Math.sin(heading)) / FOX_SIZE;
          return legSpeed(l, ahead, aside, l.front ? spin.front : spin.back);
        });
        const fastest = Math.max(...paces.map(([f, a]) => Math.hypot(f, a)));
        const rhythm = fastest / strideOf(fastest);
        cycle += rhythm * dt;
        gait += (Math.min(1, fastest / 0.55) * calm - gait) * (1 - Math.exp(-dt * 18));
        // Élan : le corps se penche un peu en partant et se redresse en freinant.
        push += (THREE.MathUtils.clamp((speed - lastSpeed) / Math.max(dt, 0.001) / 12, -1, 1) - push) * (1 - Math.exp(-dt * 10));
        lastSpeed = speed;
        const ww = gait;
        const ph = cycle * Math.PI * 2;
        const walking = ww > 0.25;

        // Le corps descend quand deux pattes portent, remonte entre deux appuis, roule et ondule à peine.
        const bodyUp = bodyHeight(cycle, strideOf(fastest)) * ww;
        const bodyPitch = (Math.sin(ph * 2 - 0.4) * 0.018 + push * 0.05) * ww;
        const bodyRoll = Math.sin(ph) * 0.025 * ww + THREE.MathUtils.clamp(-spin.back * 0.016, -0.09, 0.09);
        const bodyYaw = Math.cos(ph) * 0.03 * ww;
        const body = b("corps");
        body.position.y = fox.bodyY + bodyUp;
        body.rotation.set(bodyPitch, bodyYaw, bodyRoll);
        // Pattes : chaque pied posé reste sur place, l'autre passe replié sous le corps.
        const bend = course.front - course.back;
        b("avant").rotation.y = bend;
        LEGS.forEach((l, i) => {
          const [ahead, aside] = paces[i];
          const pace = Math.hypot(ahead, aside);
          const [along, up] = footPath(cycle + l.offset, pace / Math.max(rhythm, 0.001), l);
          const k = pace > 0.001 ? (along * ww) / pace : 0;
          const [upper, lower] = legAngles(l, ahead * k, up * ww, bodyUp);
          b(l.upper).rotation.set(upper - bodyPitch, 0, legSpread(l, aside * k) - bodyRoll);
          b(l.lower).rotation.x = lower;
        });

        // Tête : regarde autour d'elle au repos, hoche en marchant, se penche pour lire le panneau.
        let headPitch = (0.07 + Math.sin(ph * 2 - 1.1) * 0.035) * ww - bodyPitch + Math.sin(t * 0.9) * 0.03 * calm * (1 - ww);
        // La tête reste stable pendant la marche et tourne avant le corps.
        const headYaw = Math.sin(t * 0.7) * 0.18 * calm * (1 - ww) - bodyYaw + (course.head - course.front);
        let lunge = 0;
        let earBack = 0.12 * ww;
        if (!reduced) {
          if (s.action === "read" && since < 0.6) headPitch += 0.35 * Math.sin(Math.min(1, since / 0.48) * Math.PI);
          if (s.action === "bump" && since < 0.4) {
            const k = Math.sin((since / 0.4) * Math.PI);
            lunge = 0.14 * k;
            headPitch -= 0.25 * k;
            earBack = 0.5 * k;
          }
        }
        b("tete").rotation.set(headPitch, headYaw, -bodyRoll * 0.7);
        const toNest = Math.hypot(foxRig.position.x - henRig.position.x, foxRig.position.z - henRig.position.z);
        fox.model.position.set(0, s.leaving && !reduced ? leapOver(toNest) / FOX_SIZE : 0, lunge);

        // Queue : lente au repos, relevée et traînante en marchant, frétillante une fois la poule rattrapée.
        const joy = s.atGoal && !reduced && !walking ? 1 : 0;
        const sway = (lag: number) =>
          Math.sin(ph - lag) * 0.13 * ww + (1 - ww) * (joy ? Math.sin(t * 14 - lag) * 0.35 : Math.sin(t * 1.5 - lag) * 0.18 * calm);
        const drag = THREE.MathUtils.clamp((course.tail - course.back) * 0.75, -0.6, 0.6);
        b("queue_1").rotation.set(0.3 * ww + Math.sin(ph * 2 - 1.8) * 0.04 * ww + Math.sin(t * 1.1) * 0.05 * calm * (1 - ww), sway(0.6) + drag, 0);
        b("queue_2").rotation.set(0.16 * ww + Math.sin(ph * 2 - 2.9) * 0.07 * ww, sway(1.6) * 1.4 + drag * 0.8, 0);

        // Oreilles qui bougent de temps en temps, couchées en arrière au moment du choc.
        if (!reduced && t > nextEar) {
          earAt = t;
          earSide = Math.random() < 0.5 ? 1 : -1;
          nextEar = t + 3 + Math.random() * 4;
        }
        const twitch = t - earAt < 0.35 ? Math.sin(((t - earAt) / 0.35) * Math.PI) * 0.4 : 0;
        b("oreille_g").rotation.set(-earBack, 0, earSide > 0 ? -twitch : 0);
        b("oreille_d").rotation.set(-earBack, 0, earSide < 0 ? twitch : 0);

        for (const material of fox.materials) material.emissiveIntensity = s.glow;
      }

      const hen = rig.hen;
      if (hen) {
        const p = hen.part;
        for (const material of hen.materials) material.emissiveIntensity = s.glow;
        // La poule regarde le renard ; quand il arrive, elle saute sur le bord opposé du nid en battant des ailes.
        const toFox = new THREE.Vector3().subVectors(foxRig.position, henRig.position);
        const passing = s.leaving && toFox.length() < 0.95;
        if (s.leaving && toFox.length() > 0.98) s.leaving = false;
        const targetYaw = toFox.lengthSq() > 0.01 ? Math.atan2(toFox.x, toFox.z) : 0;
        if (!passing) {
          let delta = targetYaw - henRig.rotation.y;
          delta = Math.atan2(Math.sin(delta), Math.cos(delta));
          henRig.rotation.y += delta * (1 - Math.exp(-dt * (reduced ? 50 : 4)));
        }
        const away = s.atGoal || passing ? 1 : 0;
        hop = reduced ? away : hop + THREE.MathUtils.clamp(away - hop, -dt / 0.3, dt / 0.3);
        flight += ((passing ? 1 : 0) - flight) * (1 - Math.exp(-dt * (reduced ? 50 : 14)));
        const jumping = Math.sin(hop * Math.PI);
        if (!reduced) {
          if (t > nextPeck && !away) {
            peckAt = t;
            nextPeck = t + 2.5 + Math.random() * 3;
          }
          const peck = !away && t - peckAt < 0.7 ? Math.sin(((t - peckAt) / 0.7) * Math.PI) : 0;
          p("tete").rotation.x = peck * 0.6;
          const flap = away || jumping > 0.05 ? Math.abs(Math.sin(t * 22)) * (0.35 + 0.55 * Math.max(jumping, flight)) : Math.max(0, Math.sin(t * 0.8) - 0.92) * 6;
          p("aile_g").rotation.z = -flap;
          p("aile_d").rotation.z = flap;
        }
        hen.model.position.set(
          0,
          THREE.MathUtils.lerp(HEN_BROOD.up, HEN_PERCH.up, hop) + jumping * 0.2 + flight * HEN_FLIGHT + (reduced ? 0 : Math.sin(t * 2) * 0.004),
          -THREE.MathUtils.lerp(HEN_BROOD.back, HEN_PERCH.back, hop),
        );
      }

      fireflies.children.forEach((fly, index) => {
        fly.position.y = (fly.userData.base as number) + Math.sin(t * 1.3 + index) * 0.25;
        fly.position.x += Math.sin(t * 0.5 + index * 2) * 0.002;
        ((fly as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 3 + index * 1.7) * 0.45;
      });

      // Secousse de la caméra quand le renard se cogne, comme le plateau 2D.
      const shake = t - s.shakeAt < 0.38 && !reduced ? Math.sin(((t - s.shakeAt) / 0.38) * Math.PI * 6) * 0.05 * (1 - (t - s.shakeAt) / 0.38) : 0;
      const base = camera.userData.base as THREE.Vector3 | undefined;
      if (base) camera.position.set(base.x + shake, base.y, base.z);
      renderer.render(scene, camera);
    };
    live.current.actionAt = clock.getElapsedTime();
    animate();

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    visibility.observe(host);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      dispose(scene);
      renderer.dispose();
      renderer.domElement.remove();
      three.current = null;
    };
  }, []);

  /* Décor fixe : île, rochers, nid, panneau, arbres, lumière de la saison. */
  useEffect(() => {
    const state = three.current;
    if (!state) return;
    const season = SEASONS[chapter];
    const { staticGroup, scene, hemi, key, fireflies, camera, henRig } = state;
    dispose(staticGroup);
    staticGroup.clear();
    dispose(fireflies);
    fireflies.clear();

    hemi.color.set(season.hemi.sky);
    hemi.groundColor.set(season.hemi.ground);
    hemi.intensity = season.hemi.intensity;
    key.color.set(season.key.color);
    key.intensity = season.key.intensity;
    key.position.set(...season.key.position);
    const span = Math.max(world.cols, world.rows) / 2 + 3;
    Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 40 });
    key.shadow.camera.updateProjectionMatrix();
    scene.fog = null;
    live.current.glow = season.glow;

    const W = world.cols;
    const D = world.rows;
    const seed = world.cols * 13 + world.rows * 7 + world.goal.x * 3 + world.goal.y;
    // Une île qui flotte dans le ciel de la saison : pelouse avec arbres, bord de terre, pointe rocheuse.
    const M = 1;
    const lawnW = W + 2 * M;
    const lawnD = D + 2 * M;
    const ground = -0.1;
    // Pointe assez profonde pour que ses faces restent visibles depuis la caméra, plongée à 40°.
    const underDepth = 1.2 + Math.min(lawnW, lawnD) * 0.75;
    const pick = (a: number, b: number, salt: number, count: number) => 1 + Math.floor(noise(a, b, seed + salt) * count);
    if (decor) {
      const piece = decorKit(decor, season);
      const put = (object: THREE.Object3D, x: number, y: number, z: number, turn = 0) => {
        object.position.set(x, y, z);
        object.rotation.y = turn;
        staticGroup.add(object);
        return object;
      };

      for (let y = 0; y < lawnD; y += 1) {
        for (let x = 0; x < lawnW; x += 1) {
          put(piece(`pelouse_${pick(x, y, 1, 2)}`, { shadow: false }), x - (lawnW - 1) / 2, ground, y - (lawnD - 1) / 2, (pick(y, x, 2, 4) * Math.PI) / 2);
        }
      }
      // Bord : un modèle d'un mètre, répété sur les quatre côtés, et un coin d'herbe à chaque angle.
      [
        { turn: 0, length: lawnW, out: lawnD / 2 },
        { turn: Math.PI / 2, length: lawnD, out: lawnW / 2 },
        { turn: Math.PI, length: lawnW, out: lawnD / 2 },
        { turn: -Math.PI / 2, length: lawnD, out: lawnW / 2 },
      ].forEach(({ turn, length, out }, side) => {
        const axis = new THREE.Vector3(0, 1, 0);
        for (let i = 0; i < length; i += 1) {
          const at = new THREE.Vector3(i - (length - 1) / 2, ground, out).applyAxisAngle(axis, turn);
          put(piece(`falaise_${pick(i, side, 3, 3)}`), at.x, at.y, at.z, turn);
        }
        const corner = new THREE.Vector3(-length / 2, ground, out).applyAxisAngle(axis, turn);
        put(piece("coin"), corner.x, corner.y, corner.z, turn);
      });
      put(piece("dessous"), 0, ground - 0.63, 0).scale.set(lawnW * 0.995, underDepth, lawnD * 0.995);
      for (let i = 0; i < 3; i += 1) {
        put(piece("motte", { size: 0.45 + noise(i, 4, seed) * 0.4 }), (i - 1) * (lawnW / 2.4), -1.6 - noise(i, 6, seed) * 1.2, (noise(i, 9, seed) - 0.5) * lawnD * 0.6, i * 2);
      }
      for (let y = 0; y < D; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const at = toWorld({ x, y });
          put(piece(`case_${(x + y) % 2 ? "sombre" : "claire"}_${pick(x, y, 5, 3)}`, { shadow: false }), at.x, 0, at.z, (pick(y, x, 6, 4) * Math.PI) / 2);
        }
      }

      world.rocks.forEach((position, index) => {
        const at = toWorld(position);
        put(piece(`rocher_${1 + (index % 2)}`, { size: ROCK_SIZE }), at.x, 0, at.z, (noise(position.x, position.y, 4) - 0.5) * 1.4);
      });

      const goal = toWorld(world.goal);
      const glow = new THREE.Mesh(
        new THREE.CircleGeometry(0.44, 24),
        new THREE.MeshBasicMaterial({ color: "#fff1b8", transparent: true, opacity: season.night ? 0.35 : 0.5, depthWrite: false }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.copy(goal).setY(0.004);
      staticGroup.add(glow);
      put(piece("nid", { size: NEST_SIZE }), goal.x, 0, goal.z);
      henRig.position.copy(goal);

      if (world.sign && signLabel) {
        const sign = signPost(piece, signLabel);
        // Planté au fond de la case : le renard peut s'arrêter devant pour le lire.
        sign.position.copy(toWorld(world.sign)).add(new THREE.Vector3(SIGN.x, 0, SIGN.z));
        sign.scale.setScalar(SIGN.size);
        staticGroup.add(sign);
      }

      // Arbres et buissons sur la bordure de pelouse, placés de façon stable d'un essai à l'autre.
      const tree = (kind: number, size: number) => piece(kind > 0.45 ? "arbre" : "sapin", { size: size * (kind > 0.45 ? 1.25 : 1.3) });
      const backCount = Math.max(2, Math.round(lawnW / 1.4));
      for (let i = 0; i < backCount; i += 1) {
        put(
          tree(noise(i, 3, seed), 0.78 + noise(i, 1, seed) * 0.3),
          -lawnW / 2 + (i + 0.5) * (lawnW / backCount) + (noise(i, 7, seed) - 0.5) * 0.3,
          ground,
          -D / 2 - M / 2 + (noise(i, 2, seed) - 0.5) * 0.2,
          (noise(i, 4, seed) - 0.5) * 1.6,
        );
      }
      for (const side of [-1, 1]) {
        const count = Math.max(1, Math.round(D / 2));
        for (let i = 0; i < count; i += 1) {
          put(tree((i + (side > 0 ? 1 : 0)) % 2 ? 0 : 1, 0.72 + noise(side, 6 + i, seed) * 0.22), side * (W / 2 + M / 2), ground, -D / 2 + (i + 0.4) * (D / count), (noise(side, i, seed) - 0.5) * 1.6);
        }
        put(piece("buisson", { size: 0.95 }), side * (W / 2 + M / 2), ground, D / 2 + M / 2, side * -0.2);
      }
      for (let i = 0; i < Math.round(W + D); i += 1) {
        const isFlower = noise(i, 13, seed) > 0.7;
        put(piece(isFlower ? "fleur" : "touffe"), (noise(i, 11, seed) - 0.5) * W, ground, D / 2 + M * (0.3 + noise(i, 12, seed) * 0.5), (noise(i, 14, seed) - 0.5) * (isFlower ? 0.8 : 3));
      }

      // Soleil (ou lune), nuages autour de l'île, lucioles la nuit.
      const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 2), new THREE.MeshBasicMaterial({ color: season.sun }));
      sun.position.set(-lawnW / 2 - 3.5, 5.5, -lawnD / 2 - 9);
      staticGroup.add(sun);
      for (let i = 0; i < 5; i += 1) {
        const low = i % 2 === 1;
        put(
          piece(`nuage_${1 + (i % 2)}`, { size: 1 + noise(i, 3, 3) * 0.5, shadow: false }),
          -lawnW / 2 - 3 + i * (lawnW + 6) / 4.5,
          low ? -2.2 - noise(i, 1, 2) : 0.9 + noise(i, 1, 2) * 0.9,
          -lawnD / 2 - 4 - noise(i, 2, 2) * 3,
        );
      }
      if (season.night) {
        for (let i = 0; i < 10; i += 1) {
          const fly = new THREE.Mesh(
            new THREE.SphereGeometry(0.035, 6, 4),
            new THREE.MeshBasicMaterial({ color: "#fff3a6", transparent: true, opacity: 0.9 }),
          );
          fly.position.set((noise(i, 1, 7) - 0.5) * (W + 3), 0.4 + noise(i, 2, 7) * 1.2, (noise(i, 3, 7) - 0.5) * (D + 3));
          fly.userData.base = fly.position.y;
          fireflies.add(fly);
        }
      }

    }

    // Ce qui doit rester dans le cadre : la pelouse et le haut des arbres, le haut de la pointe.
    const frame: THREE.Vector3[] = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        frame.push(new THREE.Vector3((sx * lawnW) / 2, 1.25, (sz * lawnD) / 2), new THREE.Vector3((sx * lawnW) / 2, -0.81, (sz * lawnD) / 2));
      }
    }
    frame.push(new THREE.Vector3(0, -0.81 - underDepth * 0.45, 0));
    camera.userData.frame = frame;
    state.fit();
    live.current.snap = true;
  }, [world, chapter, signLabel, decor]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Empreintes et petit décor des cases (le décor disparaît sous les pas, comme en 2D). */
  useEffect(() => {
    const state = three.current;
    if (!state) return;
    const season = SEASONS[chapter];
    const { trailGroup } = state;
    dispose(trailGroup);
    trailGroup.clear();

    const rocks = new Set(world.rocks.map(posKey));
    const visited = new Map(trail.map((step) => [posKey(step), step.dir]));
    const seed = world.cols * 13 + world.rows * 7 + world.goal.x * 3 + world.goal.y;
    if (!decor) return;
    const piece = decorKit(decor, season);

    for (let y = 0; y < world.rows; y += 1) {
      for (let x = 0; x < world.cols; x += 1) {
        const here = { x, y };
        const center = toWorld(here);
        const isGoal = samePos(world.goal, here);
        const isStart = samePos(world.start, here);
        const isSign = world.sign ? samePos(world.sign, here) : false;
        const pawDir = visited.get(posKey(here));
        const plain = !rocks.has(posKey(here)) && !isGoal && !isStart && !isSign;

        if (pawDir !== undefined && !isGoal && !samePos(foxPos, here)) {
          for (const side of [-1, 1]) {
            const print = piece("empreinte", { shadow: false });
            const offset = new THREE.Vector3(side * 0.11, 0, side * 0.08).applyAxisAngle(new THREE.Vector3(0, 1, 0), YAW[pawDir]);
            print.position.copy(center).add(offset).setY(0.006);
            print.rotation.y = YAW[pawDir];
            trailGroup.add(print);
          }
        } else if (plain && pawDir === undefined) {
          const r = noise(x, y, seed);
          if (r < 0.62) continue;
          const name = r > 0.92 ? (chapter === "conditions" ? "champignon" : "fleur") : r > 0.8 ? "touffe" : r > 0.7 ? "cailloux" : "touffe_petite";
          const item = piece(name, { size: name === "fleur" ? 0.85 : 1 });
          item.position.copy(center).add(new THREE.Vector3((noise(y, x, seed) - 0.5) * 0.6, 0, r > 0.85 ? -0.25 : 0.2));
          item.rotation.y = name === "fleur" ? (noise(x, y, seed + 1) - 0.5) * 0.8 : noise(x, y, seed + 1) * 6;
          trailGroup.add(item);
        }
      }
    }
  }, [trail, world, chapter, foxPos, decor]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Le renard : position, direction, action. */
  useEffect(() => {
    const s = live.current;
    const arrived = samePos(foxPos, world.goal);
    s.leaving = Boolean(s.entry) && !arrived;
    s.entry = arrived ? s.entry ?? foxDir : null;
    s.target.copy(toWorld(foxPos));
    // Devant la poule, le renard s'arrête au bord du nid, du côté par où il arrive.
    if (s.entry) s.target.add(new THREE.Vector3(-Math.sin(YAW[s.entry]), 0, -Math.cos(YAW[s.entry])).multiplyScalar(NEST_STOP));
    s.dir = foxDir;
    s.step = stepMs / 1000;
    s.atGoal = arrived;
  }, [foxPos, foxDir, world, stepMs]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = live.current;
    const now = three.current?.clock.elapsedTime ?? 0;
    s.action = foxAction;
    s.actionAt = now;
    if (foxAction === "bump") s.shakeAt = now;
  }, [foxAction]);

  return (
    <div
      ref={hostRef}
      className={`${styles.meadow3d} ${
        { sequence: styles.themeSpring, variables: styles.themeSummer, conditions: styles.themeAutumn, for: styles.themeSunset, while: styles.themeNight }[chapter]
      }`}
      role="img"
      aria-label={`Plateau en 3D. Le renard est tourné vers ${DIRECTION_LABEL[foxDir]}.`}
    />
  );
}
