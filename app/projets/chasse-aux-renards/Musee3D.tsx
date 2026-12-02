"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Brush, ChevronLeft, ChevronRight, ExternalLink, Maximize, Minimize, MousePointer2, Pause, Play, X } from 'lucide-react';
import styles from './musee3d.module.css';
import type { Piece, Room } from './pieces';
import { EYE, HALL_W, THEMES, buildHall, type Hall, type Slot } from './museeScene';

/** Durée d'un tableau pendant la visite guidée. */
const TOUR_MS = 10000;
/** Le renard géométrique du logo, en 3D (scripts/fox-geometric-3d.mjs). */
const FOX_MODEL = '/images/renard-geometrique.glb';
/** Hauteur visée du renard, oreilles comprises (m). */
const FOX_HEIGHT = 0.82;

type Props = {
  room: Room;
  rooms: Room[];
  onRoomChange: (id: string) => void;
  onOpenSite: (piece: Piece) => void;
};

type Fox = {
  model: THREE.Object3D;
  materials: THREE.MeshStandardMaterial[];
  bones: THREE.Object3D[];
  bone: (name: string) => THREE.Object3D;
};

/** Articulations du renard : des nœuds du glTF, pivot à l'articulation, rotation de repos nulle. */
const JOINTS = [
  'corps', 'tete', 'oreille_g', 'oreille_d', 'queue_1', 'queue_2',
  'patte_av_1', 'patte_av_1_bas', 'patte_av_2', 'patte_av_2_bas',
  'patte_ar_1', 'patte_ar_1_bas', 'patte_ar_2', 'patte_ar_2_bas',
];

/** Facettes colorées par sommet, avec un léger éclat de leur propre couleur (réglé par le thème). */
function facetMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0 });
  material.emissive = new THREE.Color('#ffffff');
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec3 totalEmissiveRadiance = emissive;',
      'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'
    );
  };
  return material;
}

function prepareFox(source: THREE.Object3D): Fox {
  const model = cloneSkinned(source);
  const nodes = new Map<string, THREE.Object3D>();
  const facets = facetMaterial();
  const materials = new Set<THREE.MeshStandardMaterial>();
  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.frustumCulled = false;
      if (mesh.geometry.getAttribute('color')) {
        mesh.material = facets;
        materials.add(facets);
      } else {
        // Couleurs unies : le même léger éclat, de la couleur du matériau.
        const material = (mesh.material as THREE.MeshStandardMaterial).clone();
        material.emissive = material.color.clone();
        mesh.material = material;
        materials.add(material);
      }
    }
    if (JOINTS.includes(object.name) && !nodes.has(object.name)) nodes.set(object.name, object);
  });
  // Mise à la hauteur voulue, quelle que soit l'unité du fichier.
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  model.scale.setScalar(FOX_HEIGHT / Math.max(0.01, box.max.y - box.min.y));
  const spare = new THREE.Object3D();
  return { model, materials: [...materials], bones: [...nodes.values()], bone: (name) => nodes.get(name) ?? spare };
}

/** Pose du renard : marche (pas en diagonale), assis (sit de 0 à 1), petits mouvements au repos. */
function poseFox(fox: Fox, s: { walkPhase: number; walkWeight: number; sit: number; t: number; calm: number; admire: number; reduced: boolean }) {
  const b = fox.bone;
  const { walkPhase, walkWeight, sit, t, calm, admire } = s;
  const swing = Math.sin(walkPhase) * 0.5 * walkWeight;
  const liftA = Math.max(0, Math.cos(walkPhase)) * walkWeight;
  const liftB = Math.max(0, -Math.cos(walkPhase)) * walkWeight;
  // Assis : le corps bascule autour des hanches et descend jusqu'au sol.
  const body = b('corps');
  const rest = (body.userData.rest as THREE.Vector3 | undefined) ?? (body.userData.rest = body.position.clone());
  body.position.set(rest.x, rest.y - 0.22 * sit, rest.z + 0.02 * sit);
  body.rotation.set(-0.7 * sit, 0, 0);
  // Pattes arrière repliées à plat sous le corps, pattes avant droites sous le poitrail relevé.
  b('patte_ar_1').rotation.set(-swing - 0.65 * sit, 0, 0);
  b('patte_ar_2').rotation.set(swing - 0.65 * sit, 0, 0);
  b('patte_ar_1_bas').rotation.set(0.7 * liftA - 0.3 * sit, 0, 0);
  b('patte_ar_2_bas').rotation.set(0.7 * liftB - 0.3 * sit, 0, 0);
  b('patte_av_1').rotation.set(swing + 0.7 * sit, 0, 0);
  b('patte_av_2').rotation.set(-swing + 0.7 * sit, 0, 0);
  b('patte_av_1_bas').rotation.set(0.7 * liftB, 0, 0);
  b('patte_av_2_bas').rotation.set(0.7 * liftA, 0, 0);
  // Tête : à l'horizontale une fois assis, levée vers le tableau qu'il regarde.
  b('tete').rotation.set(0.55 * sit + admire + Math.sin(t * 0.9) * 0.03 * calm, Math.sin(t * 0.6) * 0.2 * calm, 0);
  // Queue : elle balance au repos, puis se pose au sol, enroulée sur le côté.
  const free = 1 - sit;
  b('queue_1').rotation.set(1.0 * sit, Math.sin(t * 1.5) * 0.18 * calm * free + 1.1 * sit + Math.sin(walkPhase) * 0.2 * walkWeight, 0);
  b('queue_2').rotation.set(0.3 * sit, Math.sin(t * 1.5 - 0.9) * 0.24 * calm * free + 0.8 * sit + Math.sin(t * 1.2) * 0.06 * sit * calm, 0);
  const twitch = !s.reduced && t % 5 < 0.3 ? Math.sin(((t % 5) / 0.3) * Math.PI) * 0.4 : 0;
  b('oreille_g').rotation.set(0, 0, -twitch);
  b('oreille_d').rotation.set(0, 0, 0);
}

const forwardOf = (yaw: number) => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export default function Musee3D({ room, rooms, onRoomChange, onOpenSite }: Props) {
  const shellRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [touring, setTouring] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const [dark, setDark] = useState(false);

  // Tout ce que lit la boucle d'animation, sans re-rendu React.
  const engine = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    hemi: THREE.HemisphereLight;
    foxRig: THREE.Group;
    fox: Fox | null;
    hall: Hall | null;
  } | null>(null);
  const ctrl = useRef({
    pos: new THREE.Vector3(0, EYE, 0),
    yaw: 0,
    pitch: -0.04,
    keys: new Set<string>(),
    goal: null as null | { pos: THREE.Vector3; yaw: number | null; pitch: number | null },
    focus: null as number | null,
    hover: -1,
    shift: 0,
    fullscreen: false,
  });
  const focusRef = useRef<(index: number | null) => void>(() => {});

  const pieces = room.pieces;
  const piece = focus !== null ? pieces[focus] : null;

  /* Thème du site : le musée suit la classe .dark de <html>. */
  useEffect(() => {
    const html = document.documentElement;
    const read = () => setDark(html.classList.contains('dark'));
    read();
    const observer = new MutationObserver(read);
    observer.observe(html, { attributes: true, attributeFilter: ['class'] });
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    const onFullscreen = () => {
      const on = document.fullscreenElement === shellRef.current;
      ctrl.current.fullscreen = on;
      setFullscreen(on);
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, []);

  /* Moteur : rendu, caméra, renard, boucle. Créé une fois. */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envMap;
    const camera = new THREE.PerspectiveCamera(58, 1, 0.05, 200);
    camera.rotation.order = 'YXZ';
    const hemi = new THREE.HemisphereLight('#ffffff', '#886644', 1);
    scene.add(hemi);
    const foxRig = new THREE.Group();
    const foxShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 24),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false })
    );
    foxShadow.rotation.x = -Math.PI / 2;
    foxShadow.position.y = 0.004;
    foxShadow.scale.set(0.55, 1.25, 1);
    foxRig.add(foxShadow);
    scene.add(foxRig);
    engine.current = { renderer, scene, camera, hemi, foxRig, fox: null, hall: null };
    new GLTFLoader()
      .loadAsync(FOX_MODEL)
      .then((gltf) => {
        if (!engine.current) return;
        const fox = prepareFox(gltf.scene);
        foxRig.add(fox.model);
        engine.current.fox = fox;
      })
      .catch(() => {});

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pick = (clientX: number, clientY: number) => {
      const hall = engine.current?.hall;
      if (!hall) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects([...hall.canvases, hall.floor], false)[0] ?? null;
    };

    /* Glisser pour regarder, cliquer sur un tableau ou sur le sol. */
    const c = ctrl.current;
    let drag: { x: number; y: number; moved: number; id: number } | null = null;
    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        if (drag.moved > 5) {
          c.goal = c.goal && c.focus !== null ? { ...c.goal, yaw: null, pitch: null } : null;
          c.yaw += dx * 0.0045;
          if (e.pointerType === 'mouse' || c.fullscreen) c.pitch = THREE.MathUtils.clamp(c.pitch + dy * 0.003, -0.6, 0.5);
          setHint(false);
        }
        return;
      }
      if (e.pointerType === 'mouse') {
        const hit = pick(e.clientX, e.clientY);
        const index = hit && hit.object.userData.index !== undefined ? (hit.object.userData.index as number) : -1;
        c.hover = index;
        el.style.cursor = index >= 0 ? 'pointer' : hit ? 'crosshair' : 'grab';
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const click = drag.moved < 6;
      drag = null;
      if (!click) return;
      const hit = pick(e.clientX, e.clientY);
      if (!hit) return;
      setHint(false);
      if (hit.object.userData.index !== undefined) {
        focusRef.current(hit.object.userData.index as number);
      } else {
        // Marcher jusqu'au point cliqué, en restant dans la salle.
        const hall = engine.current?.hall;
        if (!hall) return;
        const target = hit.point.clone();
        target.x = THREE.MathUtils.clamp(target.x, -HALL_W / 2 + 1, HALL_W / 2 - 1);
        target.z = THREE.MathUtils.clamp(target.z, -hall.length / 2 + 1, hall.length / 2 - 1);
        target.y = EYE;
        focusRef.current(null);
        c.goal = { pos: target, yaw: null, pitch: null };
      }
    };
    const onCancel = () => {
      drag = null;
    };
    const onWheel = (e: WheelEvent) => {
      if (!c.fullscreen) return;
      e.preventDefault();
      c.goal = null;
      c.pos.addScaledVector(forwardOf(c.yaw), -e.deltaY * 0.004);
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
    el.addEventListener('wheel', onWheel, { passive: false });

    /* Taille et décalage de vue quand le cartel est ouvert. */
    let width = 1;
    let height = 1;
    const fit = () => {
      width = host.clientWidth || 1;
      height = host.clientHeight || 1;
      renderer.setSize(width, height, false);
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(host);

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(host);

    /* Boucle. */
    const clock = new THREE.Clock();
    let frame = 0;
    let walkPhase = 0;
    let walkWeight = 0;
    let sitWeight = 0;
    const foxPos = new THREE.Vector3(0, 0, 0);
    let foxYaw = Math.PI;
    let foxReady = false;
    const tmp = new THREE.Vector3();

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible || document.hidden) {
        clock.getDelta();
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const hall = engine.current?.hall;
      if (!hall) return;
      const halfL = hall.length / 2;

      // Clavier : avancer, reculer, pas de côté, tourner.
      const k = c.keys;
      const fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
      const strafe = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
      const turn = (k.has('ArrowLeft') || k.has('KeyQ') ? 1 : 0) - (k.has('ArrowRight') || k.has('KeyE') ? 1 : 0);
      if (fwd || strafe || turn) {
        if (c.goal) c.goal = null;
        if (c.focus !== null && (fwd || strafe)) focusRef.current(null);
        const f = forwardOf(c.yaw);
        const right = new THREE.Vector3(-f.z, 0, f.x);
        c.pos.addScaledVector(f, fwd * 3.4 * dt).addScaledVector(right, strafe * 2.6 * dt);
        c.yaw += turn * 1.8 * dt;
      }

      // Déplacement doux vers le but (tableau choisi ou point du sol).
      if (c.goal) {
        const ease = 1 - Math.exp(-dt * (reduced ? 30 : 2.6));
        c.pos.lerp(c.goal.pos, ease);
        if (c.goal.yaw !== null) c.yaw += angleDelta(c.yaw, c.goal.yaw) * ease;
        if (c.goal.pitch !== null) c.pitch += (c.goal.pitch - c.pitch) * ease;
      }
      c.pos.x = THREE.MathUtils.clamp(c.pos.x, -HALL_W / 2 + 0.7, HALL_W / 2 - 0.7);
      c.pos.z = THREE.MathUtils.clamp(c.pos.z, -halfL + 0.7, halfL - 0.7);
      // Pas de marche discret en se déplaçant au clavier.
      const bob = fwd && !reduced ? Math.sin(t * 9) * 0.012 : 0;
      camera.position.set(c.pos.x, EYE + bob, c.pos.z);
      camera.rotation.set(c.pitch, c.yaw, 0);

      // Cartel ouvert : la vue se décale pour garder le tableau au centre de la place libre.
      const panel = panelRef.current;
      const wide = width >= 860;
      const wantShift = c.focus !== null && panel ? (wide ? panel.offsetWidth + 24 : Math.min(panel.offsetHeight + 12, height * 0.6)) : 0;
      c.shift += (wantShift - c.shift) * (1 - Math.exp(-dt * 8));
      const s = Math.round(c.shift);
      if (wide) {
        camera.aspect = (width + s) / height;
        camera.setViewOffset(width + s, height, s, 0, width, height);
      } else {
        camera.aspect = width / (height + s);
        camera.setViewOffset(width, height + s, 0, s, width, height);
      }
      camera.updateProjectionMatrix();

      // Halos : le tableau survolé ou regardé s'illumine.
      hall.glows.forEach((mat, i) => {
        const base = mat.userData.base as number;
        const target = i === c.hover || i === c.focus ? Math.min(1, base * 1.7 + 0.15) : base;
        mat.opacity += (target - mat.opacity) * (1 - Math.exp(-dt * 6));
      });

      // Le renard guide : il précède le visiteur, puis s'assoit près du tableau regardé.
      const fox = engine.current?.fox;
      const slot: Slot | undefined = c.focus !== null ? hall.slots[c.focus] : undefined;
      const foxGoal = new THREE.Vector3();
      let look: THREE.Vector3;
      if (slot) {
        // Assis au pied du tableau, un peu sur la gauche du visiteur.
        foxGoal.copy(slot.pos).addScaledVector(slot.normal, 0.95);
        foxGoal.z += Math.max(0.5, slot.outerW / 2 - 0.25) * (slot.side < 0 ? 1 : -1);
        look = slot.pos;
      } else {
        const f = forwardOf(c.yaw);
        foxGoal.copy(c.pos).addScaledVector(f, 3.8).add(new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(-1.1));
        look = camera.position;
      }
      foxGoal.y = 0;
      foxGoal.x = THREE.MathUtils.clamp(foxGoal.x, -HALL_W / 2 + 0.6, HALL_W / 2 - 0.6);
      foxGoal.z = THREE.MathUtils.clamp(foxGoal.z, -halfL + 0.8, halfL - 0.8);
      if (!foxReady) {
        foxPos.copy(foxGoal);
        foxReady = true;
      }
      tmp.subVectors(foxGoal, foxPos);
      const dist = tmp.length();
      const walking = dist > 0.12 && !reduced;
      let speed = 0;
      if (dist > 0.01) {
        speed = reduced ? dist / Math.max(dt, 0.001) : Math.min(3, dist * 2.2);
        foxPos.addScaledVector(tmp.normalize(), Math.min(dist, speed * dt));
      }
      const heading = walking ? Math.atan2(foxGoal.x - foxPos.x, foxGoal.z - foxPos.z) : Math.atan2(look.x - foxPos.x, look.z - foxPos.z);
      foxYaw += angleDelta(foxYaw, heading) * (1 - Math.exp(-dt * (walking ? 8 : 3)));
      foxRig.position.copy(foxPos);
      foxRig.rotation.y = foxYaw;

      if (fox) {
        walkWeight += ((walking ? 1 : 0) - walkWeight) * (1 - Math.exp(-dt * 10));
        walkPhase += dt * (6 + speed * 4) * walkWeight;
        // Arrivé au pied du tableau, il s'assoit ; il se relève dès qu'il repart.
        const wantSit = slot && dist < 0.3 ? 1 : 0;
        sitWeight = reduced ? wantSit : sitWeight + (wantSit - sitWeight) * (1 - Math.exp(-dt * (wantSit ? 3 : 9)));
        poseFox(fox, {
          walkPhase,
          walkWeight,
          sit: sitWeight,
          t,
          calm: reduced ? 0 : 1 - walkWeight,
          // Devant un tableau, il lève la tête vers lui.
          admire: slot && !walking ? -0.3 : 0,
          reduced,
        });
        fox.model.position.y =Math.abs(Math.sin(walkPhase)) * 0.015 * walkWeight;
        foxShadow.scale.set(0.55 + 0.25 * sitWeight, 1.25 - 0.45 * sitWeight, 1);
      }

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      io.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('wheel', onWheel);
      engine.current?.hall?.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        mats.forEach((m) => m.dispose());
      });
      envMap.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      engine.current = null;
    };
  }, []);

  /* Salle : reconstruite au changement de salle ou de thème. */
  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    const theme = THEMES[dark ? 'dark' : 'light'];
    const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
    e.hall?.dispose();
    if (e.hall) e.scene.remove(e.hall.group);
    const hall = buildHall(room, theme, font);
    e.scene.add(hall.group);
    e.hall = hall;
    e.scene.background = new THREE.Color(theme.fog);
    e.scene.fog = new THREE.Fog(theme.fog, 18, hall.length + 10);
    e.scene.environmentIntensity = theme.env;
    e.hemi.color.set(theme.sky);
    e.hemi.groundColor.set(theme.ground);
    e.hemi.intensity = theme.hemi;
    if (e.fox) for (const m of e.fox.materials) m.emissiveIntensity = theme.dark ? 0.1 : 0.22;
    let token = true;
    hall.loadPaintings((done, total) => {
      if (token) setProgress({ done, total });
    });
    return () => {
      token = false;
    };
  }, [room, dark]);

  // Le renard reçoit son éclat du thème une fois chargé (il arrive souvent après la salle).
  useEffect(() => {
    const id = window.setInterval(() => {
      const fox = engine.current?.fox;
      if (!fox) return;
      for (const m of fox.materials) m.emissiveIntensity = dark ? 0.1 : 0.22;
      window.clearInterval(id);
    }, 300);
    return () => window.clearInterval(id);
  }, [dark]);

  /* Nouvelle salle : retour à l'entrée, regard vers le fond. */
  useEffect(() => {
    const e = engine.current;
    const c = ctrl.current;
    if (!e?.hall) return;
    c.pos.set(0, EYE, e.hall.length / 2 - 2.2);
    c.yaw = 0;
    c.pitch = -0.04;
    c.goal = null;
    c.focus = null;
    setFocus(null);
    setTouring(false);
  }, [room]);

  /* Aller devant un tableau (ou repartir librement avec null). */
  const goTo = useCallback((index: number | null) => {
    const e = engine.current;
    const c = ctrl.current;
    c.focus = index;
    setFocus(index);
    if (index === null || !e?.hall) return;
    const slot = e.hall.slots[index];
    if (!slot) return;
    const host = hostRef.current;
    const w = host?.clientWidth ?? 1;
    const h = host?.clientHeight ?? 1;
    const wide = w >= 860;
    // Place libre une fois le cartel ouvert (valeurs proches de la feuille de style).
    const areaW = wide ? w - Math.min(400, w * 0.4) : w;
    const areaH = wide ? h : h - Math.min(h * 0.5, 340);
    const fullH = wide ? h : h + (h - areaH);
    const tanV = Math.tan(THREE.MathUtils.degToRad(e.camera.fov / 2));
    const halfW = (areaW * tanV) / fullH;
    const halfH = (areaH * tanV) / fullH;
    const d = THREE.MathUtils.clamp(Math.max((slot.outerW * 0.68) / halfW, (slot.outerH * 0.62) / halfH), 1.4, HALL_W - 1.3);
    const pos = slot.pos.clone().addScaledVector(slot.normal, d);
    pos.y = EYE;
    c.goal = { pos, yaw: -slot.side * (Math.PI / 2), pitch: Math.atan2(slot.pos.y - EYE, d) };
  }, []);
  focusRef.current = goTo;

  /* Visite guidée : d'un tableau au suivant, en boucle. */
  useEffect(() => {
    if (!touring || pieces.length === 0) return;
    if (focus === null) {
      goTo(0);
      return;
    }
    const timer = window.setTimeout(() => goTo((focus + 1) % pieces.length), TOUR_MS);
    return () => window.clearTimeout(timer);
  }, [touring, focus, pieces.length, goTo]);

  const step = (delta: number) => {
    if (!pieces.length) return;
    const from = focus ?? (delta > 0 ? -1 : 0);
    goTo((from + delta + pieces.length) % pieces.length);
  };

  /* Clavier : seulement quand le musée a le focus, pour ne pas voler le défilement de la page. */
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const code = e.code;
    if (code === 'Escape') {
      if (focus !== null) {
        goTo(null);
        setTouring(false);
      }
      return;
    }
    if (code === 'Space') {
      e.preventDefault();
      setTouring((v) => !v);
      return;
    }
    if (code === 'KeyN' || code === 'PageDown') return step(1);
    if (code === 'KeyP' || code === 'PageUp') return step(-1);
    // e.code suit la position des touches : ZQSD sur un clavier AZERTY arrive comme WASD.
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
      ctrl.current.keys.add(code);
      setTouring(false);
      setHint(false);
    }
  };
  const onKeyUp = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    ctrl.current.keys.delete(e.code);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void shellRef.current?.requestFullscreen?.().catch(() => {});
  };

  const openSite = (p: Piece) => {
    setTouring(false);
    if (document.fullscreenElement) void document.exitFullscreen();
    onOpenSite(p);
  };

  const loading = progress.total > 0 && progress.done < progress.total;

  if (failed) {
    return (
      <div className={styles.failed}>
        <b>Le musée en 3D ne peut pas s&apos;ouvrir sur cet appareil.</b>
        <p>Tous les tableaux restent visibles juste en dessous, salle par salle.</p>
      </div>
    );
  }

  return (
    <div
      ref={shellRef}
      className={`${styles.shell} ${fullscreen ? styles.isFull : ''}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={() => ctrl.current.keys.clear()}
      aria-label="Musée en 3D. Glisser pour regarder, flèches ou ZQSD pour marcher, cliquer sur un tableau pour s'en approcher."
      role="application"
    >
      <div ref={hostRef} className={styles.canvas} />

      <div className={styles.top}>
        <div className={styles.rooms} role="group" aria-label="Salles">
          {rooms.map((r) => (
            <button key={r.id} type="button" aria-pressed={r.id === room.id} onClick={() => onRoomChange(r.id)}>
              <span>{r.number}</span>
              <b>{r.name}</b>
            </button>
          ))}
        </div>
        <div className={styles.tools}>
          <button type="button" className={styles.tool} aria-pressed={touring} onClick={() => setTouring((v) => !v)} disabled={!pieces.length}>
            {touring ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            <span className={styles.toolText}>{touring ? 'Pause' : 'Visite guidée'}</span>
          </button>
          {canFullscreen && (
            <button type="button" className={`${styles.tool} ${styles.isIcon}`} onClick={toggleFullscreen} aria-label={fullscreen ? 'Quitter le plein écran' : 'Plein écran'}>
              {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className={styles.loading} aria-live="polite">
          Accrochage des tableaux : {progress.done} / {progress.total}
          <span style={{ transform: `scaleX(${progress.done / progress.total})` }} />
        </div>
      )}

      {hint && focus === null && (
        <p className={styles.hint}>
          <MousePointer2 size={15} aria-hidden />
          <span>
            Glisser pour regarder, <kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> ou les flèches pour marcher, un clic sur un tableau pour
            s&apos;en approcher.
          </span>
        </p>
      )}

      {pieces.length > 0 && (
        <div className={styles.nav}>
          <button type="button" onClick={() => step(-1)} aria-label="Tableau précédent">
            <ChevronLeft size={18} />
          </button>
          <span>{focus !== null ? `${focus + 1} / ${pieces.length}` : `${pieces.length} tableaux`}</span>
          <button type="button" onClick={() => step(1)} aria-label="Tableau suivant">
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {piece && (
        <aside ref={panelRef} className={styles.panel} aria-live="polite" key={piece.id}>
          <button type="button" className={styles.close} onClick={() => { goTo(null); setTouring(false); }} aria-label="Fermer le cartel">
            <X size={18} />
          </button>
          <p className={styles.eyebrow}>
            Tableau {String((focus ?? 0) + 1).padStart(2, '0')} · Salle {room.number}
          </p>
          <h3 className={styles.title}>{piece.title}</h3>
          <div className={styles.meta}>
            <span className={styles.isArtist}>
              <Brush size={13} aria-hidden /> {piece.artist}
            </span>
            {piece.level && <span>{piece.level}</span>}
            <span>Édition {piece.edition}</span>
          </div>
          <p className={styles.original}>{piece.original}</p>
          {piece.story && <p className={styles.story}>{piece.story}</p>}
          {piece.siteUrl && (
            <button type="button" className={styles.site} onClick={() => openSite(piece)}>
              <ExternalLink size={15} aria-hidden /> Ouvrir le mini-site
            </button>
          )}
          {touring && <span key={`${piece.id}-tour`} className={styles.tour} style={{ animationDuration: `${TOUR_MS}ms` }} />}
        </aside>
      )}
    </div>
  );
}
