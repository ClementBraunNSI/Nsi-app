// Le plan du réseau : machines, câbles et liaisons sans fil, notes du mode documentation, paquets en mouvement
// pendant la simulation. Déplacement à la souris (une machine ou une sélection), câblage en deux clics, sélection
// par rectangle, molette pour faire défiler, Ctrl + molette (ou pincement) pour zoomer.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ICONES_NOEUDS } from '../composants';
import { IconeMoins, IconePlus, IconeRecentrer } from '../icons';
import { familleTrame } from '../sim/paquets';
import { coutLisible, coutOspf, estRouteur, liaisonsSansFil, nomAffiche, type Annotation, type Cable, type Noeud, type Projet, type TypeNoeud } from '../sim/projet';
import type { Simulation } from '../sim/simulation';

export type Mode = 'conception' | 'simulation' | 'documentation';
export type Outil = 'cable' | 'texte' | 'cadre' | null;
export type Selection = { noeuds: string[]; cable: string | null; annotation: string | null };
/** Couleur de chaque carte réseau d'un routeur (plan et onglets des réglages). */
export const COULEURS_CARTES = ['#2563eb', '#db2777', '#059669', '#d97706', '#7c3aed', '#0891b2', '#dc2626', '#65a30d'];

/** Câble d'une carte du routeur sélectionné : couleur et numéro affichés sur le plan. */
export type CarteReliee = { cable: string; routeur: string; etiquette: string; couleur: string; titre: string };

export type Cible = { type: 'noeud'; id: string } | { type: 'cable'; id: string } | { type: 'annotation'; id: string } | { type: 'fond' };

type Vue = { x: number; y: number; k: number };

type Props = {
  projet: Projet;
  version: number;
  mode: Mode;
  outil: Outil;
  couleur: string;
  selection: Selection;
  sim: Simulation | null;
  onSelection: (selection: Selection) => void;
  /** Modification du projet (déplacement, câble, note) ; `fn` modifie le projet en place. */
  onModifier: (fn: (projet: Projet) => void, fusion?: string) => void;
  onDeposer: (type: TypeNoeud, x: number, y: number) => void;
  /** Rempli par le plan : pose un composant de la palette au point donné de l'écran, ou au centre de la vue. */
  /** Câble mis en surbrillance (carte réseau ouverte dans les réglages). */
  surbrillance: string | null;
  /** Câbles des cartes du routeur sélectionné, chacun de la couleur de sa carte. */
  cartesReliees: CarteReliee[];
  depot: React.MutableRefObject<((type: TypeNoeud, point: { x: number; y: number } | null) => boolean) | null>;
  onCable: (a: string, b: string) => void;
  onOuvrir: (noeud: Noeud) => void;
  onMenu: (x: number, y: number, cible: Cible) => void;
  onOutilFini: () => void;
  /** Clic droit pendant le tracé d'un câble : l'outil est rangé. */
  onQuitterOutil: () => void;
  /** Largeur couverte à gauche par un panneau ouvert (Apprendre) : le réseau se cadre dans la partie visible. */
  margeGauche?: (largeurPlan: number) => number;
};

const TAILLE_ICONE = 64;
const DEMI = TAILLE_ICONE / 2;

const icone = (noeud: Noeud) => (noeud.type === 'switch' && noeud.nuage ? '/icones/nuage.png' : ICONES_NOEUDS[noeud.type]);

function bulle(noeud: Noeud): string {
  const lignes = [noeud.nom];
  noeud.cartes.forEach((carte, i) => {
    if (noeud.type === 'switch') return;
    const nomCarte = noeud.type === 'domestique' ? (i === 0 ? 'Internet (WAN)' : 'Réseau local (LAN)') : noeud.cartes.length > 1 ? `Carte ${i + 1}` : '';
    const ip = noeud.type === 'modem' ? '' : noeud.dhcp && i === 0 && noeud.type !== 'routeur' ? 'DHCP' : `${carte.ip} / ${carte.masque}`;
    lignes.push([nomCarte, ip, carte.mac].filter(Boolean).join(' — '));
  });
  if (noeud.type === 'switch' && noeud.ssid) lignes.push(`Wi-Fi (SSID) : ${noeud.ssid}`);
  return lignes.join('\n');
}

export function Plan(props: Props) {
  const { projet, mode, outil, selection, sim } = props;
  const conteneur = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [vue, setVue] = useState<Vue>({ x: 40, y: 20, k: 1 });
  const [souris, setSouris] = useState<{ x: number; y: number } | null>(null);
  const [cableDepart, setCableDepart] = useState<string | null>(null);
  const [rectangle, setRectangle] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [edition, setEdition] = useState<string | null>(null);
  const [, setTic] = useState(0);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Animation des paquets : une image par rafraîchissement d'écran tant que la simulation tourne.
  useEffect(() => {
    if (!sim) return;
    let image = 0;
    const boucle = () => {
      setTic((t) => (t + 1) % 1_000_000);
      image = requestAnimationFrame(boucle);
    };
    image = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(image);
  }, [sim]);

  useEffect(() => {
    if (outil !== 'cable') setCableDepart(null);
  }, [outil]);

  const versMonde = useCallback(
    (clientX: number, clientY: number) => {
      const r = svg.current!.getBoundingClientRect();
      return { x: (clientX - r.left - vue.x) / vue.k, y: (clientY - r.top - vue.y) / vue.k };
    },
    [vue],
  );

  /** Vue qui montre tout le réseau dans la place disponible. */
  const cadrer = useCallback((el: HTMLDivElement): Vue => {
    const p = propsRef.current.projet;
    const xs = [...p.noeuds.map((n) => n.x - 60), ...p.annotations.map((a) => a.x)];
    const ys = [...p.noeuds.map((n) => n.y - 50), ...p.annotations.map((a) => a.y)];
    const xe = [...p.noeuds.map((n) => n.x + 60), ...p.annotations.map((a) => a.x + a.l)];
    const ye = [...p.noeuds.map((n) => n.y + 70), ...p.annotations.map((a) => a.y + a.h)];
    if (!xs.length) return { x: 40, y: 20, k: 1 };
    const [minX, minY, maxX, maxY] = [Math.min(...xs), Math.min(...ys), Math.max(...xe), Math.max(...ye)];
    const marge = propsRef.current.margeGauche?.(el.clientWidth) ?? 0;
    const l = el.clientWidth - marge;
    const h = el.clientHeight;
    const k = Math.max(0.3, Math.min(1.25, Math.min(l / (maxX - minX + 40), h / (maxY - minY + 40))));
    return { k, x: marge + (l - (maxX - minX) * k) / 2 - minX * k, y: (h - (maxY - minY) * k) / 2 - minY * k };
  }, []);

  /** Tout le réseau visible : utile après l'ouverture d'un projet. */
  const recentrer = useCallback(() => {
    recadrage.current = null;
    if (conteneur.current) setVue(cadrer(conteneur.current));
  }, [cadrer]);

  // Consignes ou réglages ouverts : le plan rétrécit. Si des machines passent dessous, tout le réseau est recadré ; la
  // vue d'avant revient avec la place, sauf si l'élève a bougé le plan entre-temps.
  const vueRef = useRef(vue);
  vueRef.current = vue;
  const recadrage = useRef<{ avant: Vue; posee: Vue } | null>(null);
  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    let taille = { l: el.clientWidth, h: el.clientHeight };
    const toutVisible = (v: Vue, { l, h }: { l: number; h: number }) =>
      propsRef.current.projet.noeuds.every((n) => {
        const x = n.x * v.k + v.x;
        const y = n.y * v.k + v.y;
        return x > 30 * v.k && x < l - 30 * v.k && y > 34 * v.k && y < h - 60 * v.k;
      });
    const observateur = new ResizeObserver(() => {
      const nouvelle = { l: el.clientWidth, h: el.clientHeight };
      if (nouvelle.l === taille.l && nouvelle.h === taille.h) return;
      const ancienne = taille;
      taille = nouvelle;
      if (recadrage.current && recadrage.current.posee !== vueRef.current) recadrage.current = null;
      const base = recadrage.current?.avant ?? vueRef.current;
      if (toutVisible(base, nouvelle)) {
        recadrage.current = null;
        if (base !== vueRef.current) setVue(base);
      } else if (recadrage.current || toutVisible(base, ancienne)) {
        const posee = cadrer(el);
        recadrage.current = { avant: base, posee };
        setVue(posee);
      }
    });
    observateur.observe(el);
    return () => observateur.disconnect();
  }, [cadrer]);

  // Recentrage à chaque nouveau projet (identité de l'objet).
  useLayoutEffect(() => {
    recentrer();
  }, [projet, recentrer]);

  const zoomer = (facteur: number, cx?: number, cy?: number) => {
    const el = svg.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = cx ?? r.width / 2;
    const py = cy ?? r.height / 2;
    setVue((v) => {
      const k = Math.max(0.25, Math.min(3, v.k * facteur));
      return { k, x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k };
    });
  };

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const molette = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const r = el.getBoundingClientRect();
        zoomer(Math.exp(-event.deltaY * 0.0025), event.clientX - r.left, event.clientY - r.top);
      } else setVue((v) => ({ ...v, x: v.x - event.deltaX, y: v.y - event.deltaY }));
    };
    el.addEventListener('wheel', molette, { passive: false });
    return () => el.removeEventListener('wheel', molette);
  }, []);

  // --- Glisser : machines, notes, rectangle de sélection, déplacement du plan --------------------------------------

  const glisserNoeuds = (event: React.PointerEvent, ids: string[]) => {
    const depart = versMonde(event.clientX, event.clientY);
    const origines = new Map(ids.map((id) => [id, projet.noeuds.find((n) => n.id === id)!]).map(([id, n]) => [id as string, { x: (n as Noeud).x, y: (n as Noeud).y }]));
    let bouge = false;
    const cle = `deplacement-${Date.now()}`;
    const bouger = (e: PointerEvent) => {
      const p = versMonde(e.clientX, e.clientY);
      const dx = p.x - depart.x;
      const dy = p.y - depart.y;
      if (!bouge && Math.hypot(dx, dy) < 3) return;
      bouge = true;
      propsRef.current.onModifier((pr) => {
        for (const n of pr.noeuds) {
          const o = origines.get(n.id);
          if (o) {
            n.x = Math.round(o.x + dx);
            n.y = Math.round(o.y + dy);
          }
        }
      }, cle);
    };
    const finir = () => {
      window.removeEventListener('pointermove', bouger);
      window.removeEventListener('pointerup', finir);
    };
    window.addEventListener('pointermove', bouger);
    window.addEventListener('pointerup', finir);
  };

  const glisserAnnotation = (event: React.PointerEvent, annotation: Annotation, redimension: boolean) => {
    const depart = versMonde(event.clientX, event.clientY);
    const origine = { x: annotation.x, y: annotation.y, l: annotation.l, h: annotation.h };
    const cle = `note-${Date.now()}`;
    const bouger = (e: PointerEvent) => {
      const p = versMonde(e.clientX, e.clientY);
      const dx = p.x - depart.x;
      const dy = p.y - depart.y;
      propsRef.current.onModifier((pr) => {
        const a = pr.annotations.find((n) => n.id === annotation.id);
        if (!a) return;
        if (redimension) {
          a.l = Math.max(30, Math.round(origine.l + dx));
          a.h = Math.max(18, Math.round(origine.h + dy));
        } else {
          a.x = Math.round(origine.x + dx);
          a.y = Math.round(origine.y + dy);
        }
      }, cle);
    };
    const finir = () => {
      window.removeEventListener('pointermove', bouger);
      window.removeEventListener('pointerup', finir);
    };
    window.addEventListener('pointermove', bouger);
    window.addEventListener('pointerup', finir);
  };

  const fondPointerDown = (event: React.PointerEvent) => {
    if (event.button === 2) return;
    conteneur.current?.focus();
    const panoramique = event.button === 1 || mode === 'simulation' || (mode === 'documentation' && !outil) || event.altKey;
    if (mode === 'documentation' && outil) {
      // Nouvelle note : un bloc se trace au glisser, un texte se pose au clic.
      const depart = versMonde(event.clientX, event.clientY);
      if (outil === 'texte') {
        const id = `d${Date.now().toString(36)}`;
        props.onModifier((p) => {
          p.annotations.push({ id, type: 'texte', x: Math.round(depart.x), y: Math.round(depart.y), l: 180, h: 40, texte: 'Texte', couleur: props.couleur === '#fef3c7' ? '#14110e' : props.couleur, taille: 14, gras: false });
        });
        props.onSelection({ noeuds: [], cable: null, annotation: id });
        setEdition(id);
        props.onOutilFini();
        return;
      }
      setRectangle({ x0: depart.x, y0: depart.y, x1: depart.x, y1: depart.y });
      const bouger = (e: PointerEvent) => {
        const p = versMonde(e.clientX, e.clientY);
        setRectangle({ x0: depart.x, y0: depart.y, x1: p.x, y1: p.y });
      };
      const finir = (e: PointerEvent) => {
        window.removeEventListener('pointermove', bouger);
        window.removeEventListener('pointerup', finir);
        setRectangle(null);
        const p = versMonde(e.clientX, e.clientY);
        const x = Math.min(depart.x, p.x);
        const y = Math.min(depart.y, p.y);
        const l = Math.max(Math.abs(p.x - depart.x), 60);
        const h = Math.max(Math.abs(p.y - depart.y), 40);
        const id = `d${Date.now().toString(36)}`;
        propsRef.current.onModifier((pr) => {
          pr.annotations.unshift({ id, type: 'cadre', x: Math.round(x), y: Math.round(y), l: Math.round(l), h: Math.round(h), couleur: propsRef.current.couleur, texte: '' });
        });
        propsRef.current.onSelection({ noeuds: [], cable: null, annotation: id });
        propsRef.current.onOutilFini();
      };
      window.addEventListener('pointermove', bouger);
      window.addEventListener('pointerup', finir);
      return;
    }
    if (outil === 'cable') {
      setCableDepart(null);
      return;
    }
    if (panoramique) {
      const depart = { x: event.clientX, y: event.clientY, vue };
      const bouger = (e: PointerEvent) => setVue({ ...depart.vue, x: depart.vue.x + e.clientX - depart.x, y: depart.vue.y + e.clientY - depart.y });
      const finir = () => {
        window.removeEventListener('pointermove', bouger);
        window.removeEventListener('pointerup', finir);
      };
      window.addEventListener('pointermove', bouger);
      window.addEventListener('pointerup', finir);
      if (mode !== 'simulation') props.onSelection({ noeuds: [], cable: null, annotation: null });
      return;
    }
    // Conception : rectangle de sélection.
    const depart = versMonde(event.clientX, event.clientY);
    const ajout = event.shiftKey ? selection.noeuds : [];
    props.onSelection({ noeuds: ajout, cable: null, annotation: null });
    const bouger = (e: PointerEvent) => {
      const p = versMonde(e.clientX, e.clientY);
      setRectangle({ x0: depart.x, y0: depart.y, x1: p.x, y1: p.y });
      const [x0, x1] = [Math.min(depart.x, p.x), Math.max(depart.x, p.x)];
      const [y0, y1] = [Math.min(depart.y, p.y), Math.max(depart.y, p.y)];
      const dedans = propsRef.current.projet.noeuds.filter((n) => n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1).map((n) => n.id);
      propsRef.current.onSelection({ noeuds: [...new Set([...ajout, ...dedans])], cable: null, annotation: null });
    };
    const finir = () => {
      window.removeEventListener('pointermove', bouger);
      window.removeEventListener('pointerup', finir);
      setRectangle(null);
    };
    window.addEventListener('pointermove', bouger);
    window.addEventListener('pointerup', finir);
  };

  const noeudPointerDown = (event: React.PointerEvent, noeud: Noeud) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    conteneur.current?.focus();
    if (mode === 'simulation') return;
    if (mode === 'documentation') return;
    if (outil === 'cable') {
      if (!cableDepart) setCableDepart(noeud.id);
      else if (cableDepart !== noeud.id) {
        props.onCable(cableDepart, noeud.id);
        setCableDepart(null);
      }
      return;
    }
    let ids = selection.noeuds;
    if (event.shiftKey) {
      ids = ids.includes(noeud.id) ? ids.filter((i) => i !== noeud.id) : [...ids, noeud.id];
      props.onSelection({ noeuds: ids, cable: null, annotation: null });
      return;
    }
    if (!ids.includes(noeud.id)) {
      ids = [noeud.id];
      props.onSelection({ noeuds: ids, cable: null, annotation: null });
    }
    glisserNoeuds(event, ids);
  };

  // --- Dépôt depuis la palette ---------------------------------------------------------------------------------------

  // La palette suit le pointeur elle-même : dans l'application, la fenêtre Tauri intercepte le glisser-déposer HTML
  // (pour les fichiers glissés depuis le système) et le dépôt n'arrivait jamais sur le plan.
  props.depot.current = (type, point) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return false;
    if (point) {
      // Le point doit être sur le plan lui-même, pas sur une fenêtre ouverte par-dessus.
      const sous = document.elementFromPoint(point.x, point.y);
      if (!sous || !conteneur.current?.contains(sous)) return false;
    }
    const decalage = projet.noeuds.length % 6;
    const ecran = point ?? { x: r.left + r.width / 2 + decalage * 24, y: r.top + r.height / 2 + decalage * 18 };
    const p = versMonde(ecran.x, ecran.y);
    props.onDeposer(type, Math.round(p.x), Math.round(p.y));
    return true;
  };

  // --- Rendu -------------------------------------------------------------------------------------------------------

  const parId = new Map(projet.noeuds.map((n) => [n.id, n]));
  const sansFil = liaisonsSansFil(projet).filter((l) => !projet.cables.some((c) => c.a.carte === l.carte || c.b.carte === l.carte));
  const maintenant = sim?.maintenant() ?? 0;
  const actifs = new Set(sim?.passages.map((p) => p.cable) ?? []);
  // Coût OSPF affiché sur les câbles des routeurs, dès qu'un routeur du projet utilise OSPF.
  const avecOspf = projet.noeuds.some((n) => n.type === 'routeur' && n.routage.auto && n.routage.protocole === 'ospf');
  const segments: Array<{ id: string; a: Noeud; b: Noeud; sansFil: boolean; cable?: Cable }> = [
    ...projet.cables.flatMap((c) => {
      const a = parId.get(c.a.noeud);
      const b = parId.get(c.b.noeud);
      return a && b ? [{ id: c.id, a, b, sansFil: false, cable: c }] : [];
    }),
    ...sansFil.flatMap((l) => {
      const a = parId.get(l.poste);
      const b = parId.get(l.switch);
      return a && b ? [{ id: `wifi-${l.poste}`, a, b, sansFil: true }] : [];
    }),
  ];
  const depart = cableDepart ? parId.get(cableDepart) : null;
  const interactifNotes = mode === 'documentation';
  const carteDe = new Map(props.cartesReliees.map((c) => [c.cable, c]));

  return (
    <div
      ref={conteneur}
      className={`plan${outil === 'cable' ? ' mode-cable' : ''}`}
      tabIndex={0}
      onPointerMove={(e) => (depart || outil) && setSouris(versMonde(e.clientX, e.clientY))}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setCableDepart(null);
          props.onOutilFini();
        }
      }}
      onContextMenuCapture={(e) => {
        // Comme dans Filius : un clic droit range l'outil câble (et abandonne le câble commencé), sans menu.
        if (outil !== 'cable') return;
        e.preventDefault();
        e.stopPropagation();
        setCableDepart(null);
        props.onQuitterOutil();
      }}
    >
      <svg ref={svg} onPointerDown={fondPointerDown} onContextMenu={(e) => {
        e.preventDefault();
        props.onMenu(e.clientX, e.clientY, { type: 'fond' });
      }}>
        <g transform={`translate(${vue.x} ${vue.y}) scale(${vue.k})`}>
          {projet.annotations.filter((a) => a.type === 'cadre').map((a) => (
            <g key={a.id} style={{ pointerEvents: interactifNotes ? 'auto' : 'none' }}>
              <rect
                className="annotation-cadre"
                x={a.x}
                y={a.y}
                width={a.l}
                height={a.h}
                rx={10}
                fill={a.couleur}
                stroke={selection.annotation === a.id ? 'var(--accent)' : undefined}
                strokeWidth={selection.annotation === a.id ? 2 : 1}
                onPointerDown={(e) => {
                  if (!interactifNotes || e.button !== 0 || outil) return;
                  e.stopPropagation();
                  props.onSelection({ noeuds: [], cable: null, annotation: a.id });
                  glisserAnnotation(e, a, false);
                }}
                onContextMenu={(e) => {
                  if (!interactifNotes) return;
                  e.preventDefault();
                  e.stopPropagation();
                  props.onMenu(e.clientX, e.clientY, { type: 'annotation', id: a.id });
                }}
              />
              {interactifNotes && selection.annotation === a.id && (
                <rect className="poignee" x={a.x + a.l - 6} y={a.y + a.h - 6} width={12} height={12} rx={3} onPointerDown={(e) => {
                  e.stopPropagation();
                  glisserAnnotation(e, a, true);
                }} />
              )}
            </g>
          ))}

          {segments.map((s) => {
            const coupe = Boolean(sim && (sim.coupes.has(s.id) || sim.eteints.has(s.a.id) || sim.eteints.has(s.b.id)));
            const milieu = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
            const cout = avecOspf && s.cable && (estRouteur(s.a.type) || estRouteur(s.b.type)) ? coutLisible(coutOspf(s.cable.debit)) : null;
            return (
            <g key={s.id} style={carteDe.has(s.id) ? ({ '--carte': carteDe.get(s.id)!.couleur } as React.CSSProperties) : undefined}>
              {props.surbrillance === s.id && <line className="cable-halo" x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} />}
              <line
                className={`cable${s.sansFil ? ' sans-fil' : ''}${coupe ? ' coupe' : ''}${actifs.has(s.id) ? ' actif' : ''}${carteDe.has(s.id) ? ' carte' : ''}${selection.cable === s.id || props.surbrillance === s.id ? ' selection' : ''}`}
                x1={s.a.x}
                y1={s.a.y}
                x2={s.b.x}
                y2={s.b.y}
              />
              {s.cable?.perte ? (
                <text className="etiquette-cable perte" x={milieu.x} y={milieu.y + (cout ? 26 : 14)} textAnchor="middle">
                  {s.cable.perte} % perdues
                </text>
              ) : null}
              {cout && (
                <g className="cout-cable">
                  <title>Coût OSPF : 10⁸ / débit</title>
                  <rect x={milieu.x - 7 - cout.length * 3.6} y={milieu.y - 10} width={14 + cout.length * 7.2} height={20} rx={10} />
                  <text x={milieu.x} y={milieu.y + 4} textAnchor="middle">
                    {cout}
                  </text>
                </g>
              )}
              {coupe && (
                <g className="marque-coupure" transform={`translate(${milieu.x} ${milieu.y + (cout ? -22 : 0)})`}>
                  <title>{sim?.coupes.has(s.id) ? 'Câble coupé (clic droit : rebrancher)' : 'Une machine de ce câble est éteinte'}</title>
                  <circle r={10} />
                  <path d="M-4 -4 L4 4 M4 -4 L-4 4" />
                </g>
              )}
              {!s.sansFil && mode !== 'documentation' && (
                <line
                  className="cable-zone"
                  x1={s.a.x}
                  y1={s.a.y}
                  x2={s.b.x}
                  y2={s.b.y}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || outil || mode !== 'conception') return;
                    e.stopPropagation();
                    props.onSelection({ noeuds: [], cable: s.id, annotation: null });
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (mode === 'conception') props.onSelection({ noeuds: [], cable: s.id, annotation: null });
                    props.onMenu(e.clientX, e.clientY, { type: 'cable', id: s.id });
                  }}
                />
              )}
            </g>
            );
          })}

          {depart && souris && <line className="cable-provisoire" x1={depart.x} y1={depart.y} x2={souris.x} y2={souris.y} />}

          {projet.noeuds.map((n) => {
            const choisi = selection.noeuds.includes(n.id);
            const ipCourante = mode === 'simulation' && n.type !== 'switch' && n.type !== 'modem' ? sim?.ipAffichee(n) : undefined;
            return (
              <g
                key={n.id}
                className={`noeud${sim?.eteints.has(n.id) ? ' eteint' : ''}`}
                onPointerDown={(e) => noeudPointerDown(e, n)}
                onClick={() => mode === 'simulation' && props.onOuvrir(n)}
                onDoubleClick={() => mode === 'conception' && !outil && props.onSelection({ noeuds: [n.id], cable: null, annotation: null })}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (mode === 'conception' && !selection.noeuds.includes(n.id)) props.onSelection({ noeuds: [n.id], cable: null, annotation: null });
                  props.onMenu(e.clientX, e.clientY, { type: 'noeud', id: n.id });
                }}
              >
                <title>{bulle(n)}</title>
                <rect className={choisi || cableDepart === n.id ? 'halo' : 'survol'} x={n.x - DEMI - 8} y={n.y - DEMI - 6} width={TAILLE_ICONE + 16} height={TAILLE_ICONE + 30} rx={14} />
                <image href={icone(n)} x={n.x - DEMI} y={n.y - DEMI} width={TAILLE_ICONE} height={TAILLE_ICONE} />
                <text className="etiquette" x={n.x} y={n.y + DEMI + 16} textAnchor="middle">
                  {nomAffiche(n, ipCourante)}
                </text>
                {ipCourante && !n.ipCommeNom && (
                  <text className="etiquette ip" x={n.x} y={n.y + DEMI + 30} textAnchor="middle">
                    {ipCourante}
                  </text>
                )}
              </g>
            );
          })}

          {/* Numéro de chaque carte du routeur sélectionné, sur son câble, près du routeur. */}
          {props.cartesReliees.map((c) => {
            const s = segments.find((x) => x.id === c.cable);
            const routeur = s && (s.a.id === c.routeur ? s.a : s.b.id === c.routeur ? s.b : null);
            if (!s || !routeur) return null;
            const autre = routeur === s.a ? s.b : s.a;
            const longueur = Math.hypot(autre.x - routeur.x, autre.y - routeur.y) || 1;
            const d = Math.min(74, longueur * 0.42);
            const x = routeur.x + ((autre.x - routeur.x) / longueur) * d;
            const y = routeur.y + ((autre.y - routeur.y) / longueur) * d;
            const largeur = Math.max(22, c.etiquette.length * 8 + 12);
            return (
              <g key={`carte-${c.cable}`} className="pastille-carte">
                <title>{c.titre}</title>
                <rect x={x - largeur / 2} y={y - 11} width={largeur} height={22} rx={11} fill={c.couleur} />
                <text x={x} y={y + 4} textAnchor="middle">
                  {c.etiquette}
                </text>
              </g>
            );
          })}

          {projet.annotations.filter((a) => a.type === 'texte').map((a) => (
            <foreignObject key={a.id} x={a.x} y={a.y} width={a.l} height={a.h} style={{ pointerEvents: interactifNotes ? 'auto' : 'none', overflow: 'visible' }}>
              {edition === a.id ? (
                <textarea
                  autoFocus
                  className="annotation-texte"
                  defaultValue={a.type === 'texte' ? a.texte : ''}
                  style={{ width: '100%', height: '100%', font: 'inherit', fontSize: a.type === 'texte' ? a.taille : 14, color: a.couleur, background: 'var(--panel)', border: '1px solid var(--accent)', borderRadius: 6, resize: 'none' }}
                  onBlur={(e) => {
                    const texte = e.target.value;
                    props.onModifier((p) => {
                      const n = p.annotations.find((x) => x.id === a.id);
                      if (n) n.texte = texte;
                    });
                    setEdition(null);
                  }}
                  onKeyDown={(e) => e.key === 'Escape' && (e.target as HTMLTextAreaElement).blur()}
                />
              ) : (
                <div
                  className="annotation-texte"
                  style={{
                    width: '100%',
                    height: '100%',
                    fontSize: a.type === 'texte' ? a.taille : 14,
                    fontWeight: a.type === 'texte' && a.gras ? 700 : 400,
                    color: a.couleur,
                    outline: selection.annotation === a.id ? '1.5px dashed var(--accent)' : 'none',
                    cursor: interactifNotes ? 'move' : 'default',
                  }}
                  onPointerDown={(e) => {
                    if (!interactifNotes || e.button !== 0 || outil) return;
                    e.stopPropagation();
                    props.onSelection({ noeuds: [], cable: null, annotation: a.id });
                    glisserAnnotation(e, a, false);
                  }}
                  onDoubleClick={() => interactifNotes && setEdition(a.id)}
                  onContextMenu={(e) => {
                    if (!interactifNotes) return;
                    e.preventDefault();
                    e.stopPropagation();
                    props.onMenu(e.clientX, e.clientY, { type: 'annotation', id: a.id });
                  }}
                >
                  {a.texte}
                </div>
              )}
            </foreignObject>
          ))}
          {projet.annotations.filter((a) => a.type === 'texte' && interactifNotes && selection.annotation === a.id && edition !== a.id).map((a) => (
            <rect key={`p${a.id}`} className="poignee" x={a.x + a.l - 6} y={a.y + a.h - 6} width={12} height={12} rx={3} onPointerDown={(e) => {
              e.stopPropagation();
              glisserAnnotation(e, a, true);
            }} />
          ))}

          {sim?.passages.map((p, i) => {
            const lien = sim.liens.find((c) => c.id === p.cable);
            if (!lien) return null;
            const de = parId.get(p.depuis);
            const vers = parId.get(lien.a.noeud === p.depuis ? lien.b.noeud : lien.a.noeud);
            if (!de || !vers) return null;
            const t = Math.max(0, Math.min(1, (maintenant - p.debut) / p.duree));
            return <circle key={i} className={`paquet ${familleTrame(p.trame)}${p.perdue ? ' perdu' : ''}`} cx={de.x + (vers.x - de.x) * t} cy={de.y + (vers.y - de.y) * t} r={6} style={p.perdue ? { opacity: 1 - t } : undefined} />;
          })}

          {rectangle && (
            <rect
              className="rectangle-selection"
              x={Math.min(rectangle.x0, rectangle.x1)}
              y={Math.min(rectangle.y0, rectangle.y1)}
              width={Math.abs(rectangle.x1 - rectangle.x0)}
              height={Math.abs(rectangle.y1 - rectangle.y0)}
            />
          )}
        </g>
      </svg>
      {!projet.noeuds.length && !projet.annotations.length && (
        <div className="vide">
          <div>
            <img src="/renards/renard-assis.png" alt="" />
            <p>
              <strong>Le terrier est vide.</strong>
              <br />
              Glisser (ou cliquer) un ordinateur, un switch ou un routeur depuis la palette, puis les relier avec le câble. Les projets Filius (.fls) s'ouvrent aussi.
            </p>
          </div>
        </div>
      )}
      <div className="zoom">
        <button className="icone" onClick={() => zoomer(1 / 1.2)} title="Zoom arrière" aria-label="Zoom arrière">
          <IconeMoins />
        </button>
        <button className="icone" onClick={recentrer} title="Voir tout le réseau" aria-label="Voir tout le réseau">
          <IconeRecentrer />
        </button>
        <button className="icone" onClick={() => zoomer(1.2)} title="Zoom avant" aria-label="Zoom avant">
          <IconePlus />
        </button>
      </div>
    </div>
  );
}

/** Image du plan (SVG autonome) pour l'export « image » du mode documentation. */
export async function imagePlan(projet: Projet, sombre: boolean): Promise<Blob> {
  const xs = [...projet.noeuds.map((n) => n.x - 70), ...projet.annotations.map((a) => a.x)];
  const ys = [...projet.noeuds.map((n) => n.y - 50), ...projet.annotations.map((a) => a.y)];
  const xe = [...projet.noeuds.map((n) => n.x + 70), ...projet.annotations.map((a) => a.x + a.l)];
  const ye = [...projet.noeuds.map((n) => n.y + 60), ...projet.annotations.map((a) => a.y + a.h)];
  const [x0, y0] = [Math.min(0, ...xs) - 20, Math.min(0, ...ys) - 20];
  const [l, h] = [Math.max(400, ...xe) - x0 + 20, Math.max(300, ...ye) - y0 + 20];
  const echelle = 2;
  const canvas = document.createElement('canvas');
  canvas.width = l * echelle;
  canvas.height = h * echelle;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(echelle, echelle);
  ctx.translate(-x0, -y0);
  ctx.fillStyle = sombre ? '#0b0f16' : '#ffffff';
  ctx.fillRect(x0, y0, l, h);
  for (const a of projet.annotations) {
    if (a.type !== 'cadre') continue;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = a.couleur;
    ctx.beginPath();
    ctx.roundRect(a.x, a.y, a.l, a.h, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const parId = new Map(projet.noeuds.map((n) => [n.id, n]));
  ctx.strokeStyle = sombre ? '#a8a196' : '#5c564e';
  ctx.lineWidth = 2.5;
  for (const c of projet.cables) {
    const a = parId.get(c.a.noeud);
    const b = parId.get(c.b.noeud);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.setLineDash([2, 6]);
  ctx.strokeStyle = '#1f8a8a';
  for (const s of liaisonsSansFil(projet)) {
    const a = parId.get(s.poste);
    const b = parId.get(s.switch);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const images = new Map<string, HTMLImageElement>();
  await Promise.all(
    [...new Set(projet.noeuds.map(icone))].map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = src;
          images.set(src, img);
        }),
    ),
  );
  ctx.textAlign = 'center';
  ctx.font = '12.5px system-ui, sans-serif';
  for (const n of projet.noeuds) {
    const img = images.get(icone(n));
    if (img?.complete) ctx.drawImage(img, n.x - DEMI, n.y - DEMI, TAILLE_ICONE, TAILLE_ICONE);
    ctx.fillStyle = sombre ? '#f6f1ea' : '#14110e';
    ctx.fillText(nomAffiche(n), n.x, n.y + DEMI + 16);
  }
  ctx.textAlign = 'left';
  for (const a of projet.annotations) {
    if (a.type !== 'texte') continue;
    ctx.fillStyle = a.couleur;
    ctx.font = `${a.gras ? 'bold ' : ''}${a.taille}px system-ui, sans-serif`;
    a.texte.split('\n').forEach((ligne, i) => ctx.fillText(ligne, a.x + 2, a.y + a.taille + i * a.taille * 1.3));
  }
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
}
