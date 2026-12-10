// Édition des diapositives de Lanterne : miniatures (à faire glisser pour changer l'ordre), diapositive au centre
// (éléments déplacés et redimensionnés à la souris, texte écrit sur place), panneau des réglages, notes pour l'oral.
// Aucun glisser-déposer HTML5 : il ne fonctionne pas dans les fenêtres Tauri ; tout passe par les événements de pointeur.

import type { Editor, JSONContent } from '@tiptap/core';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { COULEURS_FOND, COULEURS_TEXTE, MenuSimple } from '../commun/composants';
import { IconeAligner, IconeAnnuler, IconeImage, IconeNumeros, IconePlus, IconePuces, IconeRetablir } from '../commun/icons';
import { choisirImage, lireImage } from '../commun/images';
import { extensionsRiches, paragraphe } from '../commun/riche';
import { DiapoDessinee } from './Diapo';
import type { HistoriquePres } from './historique';
import {
  AIDES,
  contraste,
  couleurTexte,
  DISPOSITIONS,
  doc,
  dupliquer,
  fondDiapo,
  HAUTEUR,
  identifiant,
  LARGEUR,
  motsDiapo,
  nouvelleDiapo,
  texte,
  THEMES,
  themeDe,
  titreDiapo,
  TRANSITIONS,
  type Diapo,
  type Element,
  type ElementTexte,
  type Forme,
  type Presentation,
  type Transition,
} from './modele';

type Props = {
  historique: HistoriquePres;
  courante: number;
  setCourante: (i: number) => void;
  montrer: (texte: string, erreur?: boolean) => void;
  /** Lance le diaporama, depuis une diapositive, en mode présentateur ou non. */
  presenter: (depuis: number, presentateur: boolean) => void;
};

const FORMES: Array<{ id: Forme; nom: string }> = [
  { id: 'rectangle', nom: 'Rectangle' },
  { id: 'arrondi', nom: 'Rectangle arrondi' },
  { id: 'ellipse', nom: 'Ellipse' },
  { id: 'fleche', nom: 'Flèche' },
];

/** Marque ajoutée (ou retirée) à tout le texte d'une zone, quand elle est choisie sans être en écriture. */
function basculerMarqueTout(contenu: JSONContent, type: string): JSONContent {
  const textes: JSONContent[] = [];
  const copie = structuredClone(contenu);
  const visiter = (n: JSONContent) => {
    if (n.type === 'text') textes.push(n);
    n.content?.forEach(visiter);
  };
  visiter(copie);
  const toutes = textes.length > 0 && textes.every((t) => t.marks?.some((m) => m.type === type));
  for (const t of textes) {
    const autres = (t.marks ?? []).filter((m) => m.type !== type);
    t.marks = toutes ? autres : [...autres, { type }];
    if (!t.marks.length) delete t.marks;
  }
  return copie;
}

/** Paragraphes d'une zone mis en liste à puces, ou la liste remise en paragraphes. */
function basculerListeTout(contenu: JSONContent, type: 'bulletList' | 'orderedList'): JSONContent {
  const blocs = contenu.content ?? [];
  const dejaListe = blocs.length > 0 && blocs.every((b) => b.type === type);
  if (dejaListe) return { type: 'doc', content: blocs.flatMap((b) => (b.content ?? []).flatMap((i) => i.content ?? [])) };
  const paragraphes = blocs.flatMap((b) => (b.type === 'bulletList' || b.type === 'orderedList' ? (b.content ?? []).flatMap((i) => i.content ?? []) : [b]));
  return { type: 'doc', content: [{ type, content: paragraphes.map((p) => ({ type: 'listItem', content: [p] })) }] };
}

type Geste = { id: string; mode: 'deplacer' | 'n' | 's' | 'e' | 'o' | 'ne' | 'no' | 'se' | 'so'; x0: number; y0: number; depart: { x: number; y: number; l: number; h: number }; ratio: number | null; premier: boolean };

export function EditeurDiapos({ historique, courante, setCourante, montrer, presenter }: Props) {
  const { etat, modifier, prolonger, annuler, retablir } = historique;
  const pres = etat.present;
  const theme = themeDe(pres.theme);
  const index = Math.min(courante, pres.diapos.length - 1);
  const diapo = pres.diapos[index];
  const [choix, setChoix] = useState<string | null>(null);
  const [edition, setEdition] = useState<string | null>(null);
  const [menu, setMenu] = useState<'diapo' | 'forme' | 'theme' | null>(null);
  const [guides, setGuides] = useState<{ v: boolean; h: boolean }>({ v: false, h: false });
  const editeurZone = useRef<Editor | null>(null);
  const [, rafraichir] = useState(0);
  const zone = useRef<HTMLDivElement>(null);
  const [echelle, setEchelle] = useState(0.6);

  const element = diapo?.elements.find((e) => e.id === choix) ?? null;

  useEffect(() => {
    if (courante !== index) setCourante(index);
  }, [courante, index, setCourante]);
  // Autre diapositive : rien n'est choisi (le texte en cours d'écriture a été gardé en perdant le clavier).
  useEffect(() => {
    setChoix(null);
    setEdition(null);
  }, [index]);

  // La diapositive remplit la place disponible.
  useLayoutEffect(() => {
    const el = zone.current;
    if (!el) return;
    const mesurer = () => setEchelle(Math.max(0.2, Math.min((el.clientWidth - 48) / LARGEUR, (el.clientHeight - 32) / HAUTEUR)));
    mesurer();
    const obs = new ResizeObserver(mesurer);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const modifierDiapo = useCallback((changer: (d: Diapo, p: Presentation) => boolean | void) => modifier((p) => changer(p.diapos[index], p)), [modifier, index]);
  const modifierElement = (id: string, changer: (e: Element) => void, continuer = false) =>
    (continuer ? prolonger : modifier)((p) => {
      const e = p.diapos[index]?.elements.find((x) => x.id === id);
      if (!e) return false;
      changer(e);
    });

  // --- Diapositives -------------------------------------------------------------------------------------------------

  const ajouterDiapo = (disposition: Diapo['disposition']) => {
    modifier((p) => {
      p.diapos.splice(index + 1, 0, nouvelleDiapo(disposition));
    });
    setCourante(index + 1);
  };
  const dupliquerDiapo = (i = index) => {
    modifier((p) => {
      p.diapos.splice(i + 1, 0, dupliquer(p.diapos[i]));
    });
    setCourante(i + 1);
  };
  const supprimerDiapo = (i = index) => {
    if (pres.diapos.length < 2) {
      montrer('Une présentation garde au moins une diapositive.');
      return;
    }
    modifier((p) => {
      p.diapos.splice(i, 1);
    });
    setCourante(Math.max(0, Math.min(i, pres.diapos.length - 2)));
    montrer('Diapositive supprimée. Annuler (Ctrl+Z) la fait revenir.');
  };
  const deplacerDiapo = (de: number, vers: number) => {
    if (de === vers || vers < 0 || vers >= pres.diapos.length) return;
    modifier((p) => {
      const [d] = p.diapos.splice(de, 1);
      p.diapos.splice(vers, 0, d);
    });
    setCourante(vers);
  };

  // --- Éléments -----------------------------------------------------------------------------------------------------

  const ajouter = (e: Element) => {
    modifierDiapo((d) => {
      d.elements.push(e);
    });
    setChoix(e.id);
  };
  const ajouterTexte = () => {
    const e = texte('libre', 440, 300, 400, 120, doc(paragraphe('')), 32);
    ajouter(e);
    setEdition(e.id);
  };
  const ajouterImage = async (fichier?: File | null) => {
    const f = fichier ?? (await choisirImage());
    if (!f) return;
    try {
      const { src, l, h } = await lireImage(f);
      const k = Math.min(1, 900 / l, 520 / h);
      const largeur = Math.round(l * k);
      const hauteur = Math.round(h * k);
      const libre = diapo.disposition === 'image' ? { x: (LARGEUR - largeur) / 2, y: 180 + (520 - hauteur) / 2 } : { x: (LARGEUR - largeur) / 2, y: (HAUTEUR - hauteur) / 2 };
      ajouter({ id: identifiant('i'), type: 'image', src, ...libre, l: largeur, h: hauteur });
    } catch (erreur) {
      montrer(erreur instanceof Error ? erreur.message : String(erreur), true);
    }
  };
  const ajouterForme = (forme: Forme) => ajouter({ id: identifiant('f'), type: 'forme', forme, couleur: theme.accent, x: 540, y: 260, l: forme === 'fleche' ? 260 : 200, h: forme === 'fleche' ? 120 : 200 });
  const supprimerElement = (id: string) => {
    modifierDiapo((d) => {
      d.elements = d.elements.filter((e) => e.id !== id);
    });
    setChoix(null);
    setEdition(null);
  };
  const plan = (id: string, devant: boolean) =>
    modifierDiapo((d) => {
      const i = d.elements.findIndex((e) => e.id === id);
      if (i < 0) return false;
      const [e] = d.elements.splice(i, 1);
      if (devant) d.elements.push(e);
      else d.elements.unshift(e);
    });

  // Copier-coller d'éléments, et images collées.
  const pressePapiers = useRef<Element | null>(null);
  useEffect(() => {
    const coller = (event: ClipboardEvent) => {
      if (edition || (event.target as HTMLElement).closest('input, textarea, [contenteditable="true"]')) return;
      const fichier = [...(event.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
      if (fichier) {
        event.preventDefault();
        void ajouterImage(fichier);
      } else if (pressePapiers.current) {
        event.preventDefault();
        const copie = { ...structuredClone(pressePapiers.current), id: identifiant('e') };
        copie.x += 24;
        copie.y += 24;
        pressePapiers.current = copie;
        ajouter(copie);
      }
    };
    window.addEventListener('paste', coller);
    return () => window.removeEventListener('paste', coller);
  });

  // Clavier : éléments et diapositives (pas pendant l'écriture d'un texte ou d'une note).
  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      const cible = event.target as HTMLElement;
      if (edition || cible.closest('input, textarea, select, [contenteditable="true"]')) return;
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === 'z' && !event.shiftKey) return (event.preventDefault(), annuler());
      if (mod && (event.key.toLowerCase() === 'y' || (event.key.toLowerCase() === 'z' && event.shiftKey))) return (event.preventDefault(), retablir());
      if (event.key === 'F5') return (event.preventDefault(), presenter(event.shiftKey ? index : 0, false));
      if (element) {
        if (event.key === 'Delete' || event.key === 'Backspace') return (event.preventDefault(), supprimerElement(element.id));
        if (event.key === 'Escape') return setChoix(null);
        if (event.key === 'Enter' && element.type === 'texte') return (event.preventDefault(), setEdition(element.id));
        if (mod && event.key.toLowerCase() === 'c') return void (pressePapiers.current = structuredClone(element));
        if (mod && event.key.toLowerCase() === 'd') {
          event.preventDefault();
          ajouter({ ...structuredClone(element), id: identifiant('e'), x: element.x + 24, y: element.y + 24 });
          return;
        }
        const pas = event.shiftKey ? 10 : 1;
        const fleches: Record<string, [number, number]> = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] };
        if (event.key in fleches) {
          event.preventDefault();
          const [dx, dy] = fleches[event.key];
          modifierElement(element.id, (e) => {
            e.x += dx;
            e.y += dy;
          });
        }
        return;
      }
      if (event.key === 'PageDown' || event.key === 'ArrowDown') return (event.preventDefault(), setCourante(Math.min(pres.diapos.length - 1, index + 1)));
      if (event.key === 'PageUp' || event.key === 'ArrowUp') return (event.preventDefault(), setCourante(Math.max(0, index - 1)));
      if (mod && event.key.toLowerCase() === 'd') return (event.preventDefault(), dupliquerDiapo());
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  });

  // --- Déplacer, redimensionner -------------------------------------------------------------------------------------

  const geste = useRef<Geste | null>(null);
  const commencerGeste = (event: ReactPointerEvent, e: Element, mode: Geste['mode']) => {
    if (event.button !== 0 || edition === e.id) return;
    event.stopPropagation();
    event.preventDefault();
    if (edition) setEdition(null);
    setChoix(e.id);
    geste.current = { id: e.id, mode, x0: event.clientX, y0: event.clientY, depart: { x: e.x, y: e.y, l: e.l, h: e.h }, ratio: e.type === 'image' ? e.l / e.h : null, premier: true };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };
  const suivreGeste = (event: ReactPointerEvent) => {
    const g = geste.current;
    if (!g) return;
    const dx = (event.clientX - g.x0) / echelle;
    const dy = (event.clientY - g.y0) / echelle;
    if (g.premier && Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
    const d = g.depart;
    let { x, y, l, h } = d;
    if (g.mode === 'deplacer') {
      x = Math.round(d.x + dx);
      y = Math.round(d.y + dy);
      // Repères : centre de la diapositive, aimanté à quelques pixels.
      const seuil = 8 / echelle;
      const v = Math.abs(x + l / 2 - LARGEUR / 2) < seuil;
      const hz = Math.abs(y + h / 2 - HAUTEUR / 2) < seuil;
      if (v) x = Math.round(LARGEUR / 2 - l / 2);
      if (hz) y = Math.round(HAUTEUR / 2 - h / 2);
      setGuides({ v, h: hz });
    } else {
      if (g.mode.includes('e')) l = Math.max(30, d.l + dx);
      if (g.mode.includes('o')) {
        l = Math.max(30, d.l - dx);
        x = d.x + d.l - l;
      }
      if (g.mode.includes('s')) h = Math.max(24, d.h + dy);
      if (g.mode.includes('n')) {
        h = Math.max(24, d.h - dy);
        y = d.y + d.h - h;
      }
      // Une image garde ses proportions (coins).
      if (g.ratio && g.mode.length === 2) {
        h = l / g.ratio;
        if (g.mode.includes('n')) y = d.y + d.h - h;
      }
      [x, y, l, h] = [x, y, l, h].map(Math.round);
    }
    modifierElement(g.id, (e) => Object.assign(e, { x, y, l, h }), !g.premier);
    g.premier = false;
  };
  const finirGeste = () => {
    geste.current = null;
    setGuides({ v: false, h: false });
  };

  // --- Texte en cours d'écriture ------------------------------------------------------------------------------------

  const finirEdition = useCallback(
    (id: string, contenu: JSONContent) => {
      modifier((p) => {
        const e = p.diapos[index]?.elements.find((x) => x.id === id);
        if (!e || e.type !== 'texte' || JSON.stringify(e.contenu) === JSON.stringify(contenu)) return false;
        e.contenu = contenu;
      });
      setEdition((x) => (x === id ? null : x));
      editeurZone.current = null;
      rafraichir((n) => n + 1);
    },
    [modifier, index],
  );

  const enEdition = edition ? diapo?.elements.find((e) => e.id === edition) : null;
  const texteChoisi = element?.type === 'texte' ? element : null;
  const appliquerMarque = (type: 'bold' | 'italic' | 'underline') => {
    const ed = editeurZone.current;
    if (ed) {
      ed.chain().focus().toggleMark(type).run();
      return;
    }
    if (texteChoisi) modifierElement(texteChoisi.id, (e) => void ((e as ElementTexte).contenu = basculerMarqueTout((e as ElementTexte).contenu, type)));
  };
  const appliquerListe = (type: 'bulletList' | 'orderedList') => {
    const ed = editeurZone.current;
    if (ed) {
      (type === 'bulletList' ? ed.chain().focus().toggleBulletList() : ed.chain().focus().toggleOrderedList()).run();
      return;
    }
    if (texteChoisi) modifierElement(texteChoisi.id, (e) => void ((e as ElementTexte).contenu = basculerListeTout((e as ElementTexte).contenu, type)));
  };

  // --- Miniatures : glisser pour changer l'ordre ----------------------------------------------------------------------

  const liste = useRef<HTMLOListElement>(null);
  const [glisse, setGlisse] = useState<{ de: number; vers: number; y0: number; actif: boolean } | null>(null);
  const cibleMiniature = (y: number) => {
    const items = [...(liste.current?.querySelectorAll<HTMLElement>('.miniature') ?? [])];
    let vers = items.length - 1;
    for (const [i, el] of items.entries()) {
      const r = el.getBoundingClientRect();
      if (y < r.top + r.height / 2) {
        vers = i;
        break;
      }
    }
    return vers;
  };

  const echelleMini = 0.14;
  const ratioContraste = texteChoisi ? contraste(couleurTexte(texteChoisi, theme), texteChoisi.fond ?? fondDiapo(diapo, theme)) : null;
  const mots = diapo ? motsDiapo(diapo) : 0;

  if (!diapo) return null;

  return (
    <div className="editeur-diapos">
      <div className="outils" role="toolbar" aria-label="Diapositives et éléments" onMouseDown={(event) => (event.target as HTMLElement).closest('button') && event.preventDefault()}>
        <div className="outils-groupe">
          <button type="button" onClick={annuler} disabled={!etat.passe.length} title="Annuler (Ctrl+Z)" aria-label="Annuler">
            <IconeAnnuler />
          </button>
          <button type="button" onClick={retablir} disabled={!etat.futur.length} title="Rétablir (Ctrl+Y)" aria-label="Rétablir">
            <IconeRetablir />
          </button>
        </div>
        <div className="outils-groupe">
          <div className="ancre-menu">
            <button type="button" className={menu === 'diapo' ? 'actif' : undefined} onClick={() => setMenu(menu === 'diapo' ? null : 'diapo')} title="Nouvelle diapositive après celle-ci">
              <IconePlus /> Diapositive
            </button>
            {menu === 'diapo' ? (
              <MenuSimple fermer={() => setMenu(null)} gauche>
                {DISPOSITIONS.map((d) => (
                  <button type="button" key={d.id} onClick={() => ajouterDiapo(d.id)}>
                    <strong>{d.nom}</strong>
                    <span>{d.role}</span>
                  </button>
                ))}
              </MenuSimple>
            ) : null}
          </div>
          <button type="button" onClick={ajouterTexte} title="Zone de texte">
            <span className="icone-texte">T</span> Texte
          </button>
          <button type="button" onClick={() => void ajouterImage()} title="Image (ou la coller avec Ctrl+V)">
            <IconeImage /> Image
          </button>
          <div className="ancre-menu">
            <button type="button" className={menu === 'forme' ? 'actif' : undefined} onClick={() => setMenu(menu === 'forme' ? null : 'forme')} title="Forme">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="3" width="10" height="10" rx="1" />
                <circle cx="15.5" cy="15.5" r="5.5" />
              </svg>{' '}
              Forme
            </button>
            {menu === 'forme' ? (
              <MenuSimple fermer={() => setMenu(null)} gauche>
                {FORMES.map((f) => (
                  <button type="button" key={f.id} onClick={() => ajouterForme(f.id)}>
                    <strong>{f.nom}</strong>
                  </button>
                ))}
              </MenuSimple>
            ) : null}
          </div>
        </div>
        <div className="outils-groupe" aria-label="Texte">
          <OutilsTexte editeur={editeurZone.current} actif={Boolean(texteChoisi)} marque={appliquerMarque} liste={appliquerListe} />
          <button
            type="button"
            disabled={!texteChoisi}
            onClick={() => texteChoisi && modifierElement(texteChoisi.id, (e) => void ((e as ElementTexte).taille = Math.max(10, Math.round((e as ElementTexte).taille / 1.15))))}
            title="Texte plus petit"
            aria-label="Texte plus petit"
          >
            <span className="icone-texte petite">A−</span>
          </button>
          <button
            type="button"
            disabled={!texteChoisi}
            onClick={() => texteChoisi && modifierElement(texteChoisi.id, (e) => void ((e as ElementTexte).taille = Math.min(200, Math.round((e as ElementTexte).taille * 1.15))))}
            title="Texte plus grand"
            aria-label="Texte plus grand"
          >
            <span className="icone-texte petite">A+</span>
          </button>
        </div>
        <div className="outils-groupe">
          <div className="ancre-menu">
            <button type="button" className={menu === 'theme' ? 'actif' : undefined} onClick={() => setMenu(menu === 'theme' ? null : 'theme')} title="Thème de la présentation">
              <span className="pastille-theme" style={{ background: theme.fond, borderColor: theme.titre }} /> Thème
            </button>
            {menu === 'theme' ? (
              <MenuSimple fermer={() => setMenu(null)} gauche>
                {THEMES.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    className={t.id === pres.theme ? 'actif' : undefined}
                    onClick={() =>
                      modifier((p) => {
                        if (p.theme === t.id) return false;
                        p.theme = t.id;
                      })
                    }
                  >
                    <strong>
                      <span className="apercu-theme" style={{ background: t.fond, color: t.titre, fontFamily: t.policeTitre }}>
                        Aa
                      </span>{' '}
                      {t.nom}
                    </strong>
                  </button>
                ))}
              </MenuSimple>
            ) : null}
          </div>
        </div>
        <div className="outils-fin">
          <button type="button" onClick={() => presenter(index, true)} title="Mode présentateur : la diapositive, la suivante, les notes et le temps">
            Mode présentateur
          </button>
          <button type="button" className="primaire" onClick={() => presenter(0, false)} title="Présenter depuis le début (F5) ; Maj+F5 : depuis cette diapositive">
            ▶ Présenter
          </button>
        </div>
      </div>

      <div className="plan-diapos">
        <nav className="miniatures" aria-label="Diapositives">
          <ol
            ref={liste}
            onPointerMove={(event) => {
              if (!glisse) return;
              const actif = glisse.actif || Math.abs(event.clientY - glisse.y0) > 6;
              setGlisse({ ...glisse, actif, vers: actif ? cibleMiniature(event.clientY) : glisse.vers });
            }}
            onPointerUp={() => {
              if (glisse?.actif) deplacerDiapo(glisse.de, glisse.vers);
              else if (glisse) setCourante(glisse.de);
              setGlisse(null);
            }}
            onPointerCancel={() => setGlisse(null)}
          >
            {pres.diapos.map((d, i) => (
              <li
                key={d.id}
                className={`miniature${i === index ? ' actif' : ''}${glisse?.actif && glisse.vers === i && glisse.de !== i ? (glisse.de < i ? ' cible-apres' : ' cible-avant') : ''}${glisse?.actif && glisse.de === i ? ' glissee' : ''}`}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  (event.currentTarget.parentElement as HTMLElement).setPointerCapture(event.pointerId);
                  setGlisse({ de: i, vers: i, y0: event.clientY, actif: false });
                }}
                title={titreDiapo(d) || `Diapositive ${i + 1}`}
              >
                <span className="numero">{i + 1}</span>
                <DiapoDessinee diapo={d} theme={theme} echelle={echelleMini} />
              </li>
            ))}
          </ol>
          <div className="actions-miniatures">
            <button type="button" className="icone" onClick={() => deplacerDiapo(index, index - 1)} disabled={index === 0} title="Monter la diapositive" aria-label="Monter">
              ↑
            </button>
            <button type="button" className="icone" onClick={() => deplacerDiapo(index, index + 1)} disabled={index === pres.diapos.length - 1} title="Descendre la diapositive" aria-label="Descendre">
              ↓
            </button>
            <button type="button" onClick={() => dupliquerDiapo()} title="Dupliquer la diapositive (Ctrl+D)">
              Dupliquer
            </button>
            <button type="button" className="danger" onClick={() => supprimerDiapo()} disabled={pres.diapos.length < 2} title="Supprimer la diapositive">
              Supprimer
            </button>
          </div>
        </nav>

        <div className="centre-diapo">
          <div
            className="scene"
            ref={zone}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              if (!(event.target as HTMLElement).closest('.element, .poignee-element')) {
                setChoix(null);
                if (edition) setEdition(null);
              }
            }}
          >
            <DiapoDessinee
              diapo={diapo}
              theme={theme}
              echelle={echelle}
              aide
              classe="edition"
              remplacer={
                enEdition?.type === 'texte'
                  ? { id: enEdition.id, contenu: <ZoneEcriture key={enEdition.id} element={enEdition} pret={(ed) => ((editeurZone.current = ed), rafraichir((n) => n + 1))} finir={finirEdition} /> }
                  : undefined
              }
              enfants={
                <>
                  {diapo.elements.map((e) => (
                    <div
                      key={e.id}
                      className={`calque${choix === e.id ? ' choisi' : ''}${edition === e.id ? ' en-ecriture' : ''}`}
                      style={{ left: e.x, top: e.y, width: e.l, height: e.h }}
                      onPointerDown={(event) => commencerGeste(event, e, 'deplacer')}
                      onPointerMove={suivreGeste}
                      onPointerUp={finirGeste}
                      onDoubleClick={() => e.type === 'texte' && setEdition(e.id)}
                    />
                  ))}
                  {element && edition !== element.id ? (
                    <div className="poignees" style={{ left: element.x, top: element.y, width: element.l, height: element.h, ['--taille' as string]: `${10 / echelle}px`, ['--trait' as string]: `${2 / echelle}px` }}>
                      {(['n', 's', 'e', 'o', 'ne', 'no', 'se', 'so'] as const).map((m) => (
                        <span key={m} className={`poignee-element p-${m}`} onPointerDown={(event) => commencerGeste(event, element, m)} onPointerMove={suivreGeste} onPointerUp={finirGeste} />
                      ))}
                    </div>
                  ) : null}
                  {guides.v ? <div className="guide guide-v" style={{ left: LARGEUR / 2, width: `${1 / echelle}px` }} /> : null}
                  {guides.h ? <div className="guide guide-h" style={{ top: HAUTEUR / 2, height: `${1 / echelle}px` }} /> : null}
                </>
              }
            />
          </div>
          <label className="notes-oral">
            <span>Notes pour l’oral (visibles en mode présentateur)</span>
            <NotesDiapo diapo={diapo} modifier={modifierDiapo} prolonger={(changer) => prolonger((p) => changer(p.diapos[index]))} />
          </label>
        </div>

        <aside className="panneau panneau-diapo" aria-label="Réglages">
          {element ? (
            <>
              <div className="panneau-tete">
                <h2>{element.type === 'texte' ? 'Zone de texte' : element.type === 'image' ? 'Image' : 'Forme'}</h2>
              </div>
              {element.type === 'texte' ? (
                <>
                  <label>
                    Taille du texte
                    <input type="number" min={10} max={200} value={element.taille} onChange={(event) => modifierElement(element.id, (e) => void ((e as ElementTexte).taille = Math.max(10, Math.min(200, Number(event.target.value) || 10))))} />
                  </label>
                  <div className="champ">
                    <span>Couleur du texte</span>
                    <Nuancier couleurs={COULEURS_TEXTE.concat('#ffffff')} actuelle={element.couleur} aucune="Celle du thème" choisir={(c) => modifierElement(element.id, (e) => void ((e as ElementTexte).couleur = c ?? undefined))} />
                  </div>
                  <div className="champ">
                    <span>Fond de la zone</span>
                    <Nuancier couleurs={COULEURS_FOND.concat('#14110e')} actuelle={element.fond} aucune="Transparent" choisir={(c) => modifierElement(element.id, (e) => void ((e as ElementTexte).fond = c ?? undefined))} />
                  </div>
                  <div className="champ">
                    <span>Alignement</span>
                    <div className="boutons-ligne">
                      {(['gauche', 'centre', 'droite'] as const).map((a) => (
                        <button type="button" key={a} className={(element.align ?? 'gauche') === a ? 'actif' : undefined} onClick={() => modifierElement(element.id, (e) => void ((e as ElementTexte).align = a))} aria-label={`Aligner ${a}`}>
                          <IconeAligner cote={a} />
                        </button>
                      ))}
                      {(['haut', 'milieu', 'bas'] as const).map((v) => (
                        <button type="button" key={v} className={(element.vertical ?? 'haut') === v ? 'actif' : undefined} onClick={() => modifierElement(element.id, (e) => void ((e as ElementTexte).vertical = v))} title={`En ${v}`}>
                          {v === 'haut' ? '⤒' : v === 'milieu' ? '↕' : '⤓'}
                        </button>
                      ))}
                    </div>
                  </div>
                  {ratioContraste !== null ? (
                    <p className={`contraste ${ratioContraste >= 4.5 ? 'bon' : 'faible'}`}>
                      Contraste : <strong>{ratioContraste.toFixed(1).replace('.', ',')}</strong> {ratioContraste >= 4.5 ? '— bien lisible' : '— trop faible : il faut au moins 4,5 pour être lu de loin'}
                    </p>
                  ) : null}
                  <button type="button" onClick={() => setEdition(element.id)}>
                    Écrire dans la zone (Entrée)
                  </button>
                </>
              ) : element.type === 'image' ? (
                <button type="button" onClick={() => void choisirImage().then(async (f) => f && lireImage(f).then(({ src }) => modifierElement(element.id, (e) => void ((e as { src: string }).src = src))).catch((err) => montrer(String(err), true)))}>
                  Remplacer l’image
                </button>
              ) : (
                <>
                  <label>
                    Forme
                    <select value={element.forme} onChange={(event) => modifierElement(element.id, (e) => void ((e as { forme: Forme }).forme = event.target.value as Forme))}>
                      {FORMES.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.nom}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="champ">
                    <span>Couleur</span>
                    <Nuancier couleurs={[theme.accent, ...COULEURS_TEXTE.slice(2), ...COULEURS_FOND.slice(0, 5)]} actuelle={element.couleur} choisir={(c) => c && modifierElement(element.id, (e) => void ((e as { couleur: string }).couleur = c))} />
                  </div>
                </>
              )}
              <div className="champ">
                <span>Position et taille (pixels)</span>
                <div className="grille-nombres">
                  {(['x', 'y', 'l', 'h'] as const).map((k) => (
                    <label key={k}>
                      {k === 'l' ? 'largeur' : k === 'h' ? 'hauteur' : k}
                      <input type="number" value={Math.round(element[k])} onChange={(event) => modifierElement(element.id, (e) => void (e[k] = Number(event.target.value) || 0))} />
                    </label>
                  ))}
                </div>
              </div>
              <div className="boutons-ligne">
                <button type="button" onClick={() => plan(element.id, true)}>
                  Premier plan
                </button>
                <button type="button" onClick={() => plan(element.id, false)}>
                  Arrière-plan
                </button>
              </div>
              <button type="button" className="danger" onClick={() => supprimerElement(element.id)}>
                Supprimer (Suppr)
              </button>
            </>
          ) : (
            <>
              <div className="panneau-tete">
                <h2>Diapositive {index + 1}</h2>
              </div>
              <div className="champ">
                <span>Fond</span>
                <Nuancier
                  couleurs={['#ffffff', '#f7f1e3', '#fde7d4', '#dbeafe', '#dcfce7', '#111827', '#22332b', '#1e3a8a', '#7c2d12', '#14110e']}
                  actuelle={diapo.fond}
                  aucune="Celui du thème"
                  choisir={(c) =>
                    modifierDiapo((d) => {
                      if (c) d.fond = c;
                      else delete d.fond;
                    })
                  }
                />
              </div>
              <label>
                Transition à l’arrivée
                <select value={diapo.transition} onChange={(event) => modifierDiapo((d) => void (d.transition = event.target.value as Transition))}>
                  {Object.entries(TRANSITIONS).map(([id, nom]) => (
                    <option key={id} value={id}>
                      {nom}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() =>
                  modifier((p) => {
                    for (const d of p.diapos) d.transition = diapo.transition;
                  })
                }
              >
                Même transition pour toutes
              </button>
              <p className={`conseil-mots${mots > 40 ? ' trop' : ''}`}>
                {mots} mot{mots > 1 ? 's' : ''} sur la diapositive{mots > 40 ? ' : c’est beaucoup. Le public lit au lieu d’écouter ; garder des mots-clés, et le reste pour l’oral.' : '.'}
              </p>
              {!titreDiapo(diapo) && diapo.disposition !== 'vide' ? <p className="discret petit">Cette diapositive n’a pas de titre : chacune devrait en avoir un.</p> : null}
              <p className="discret petit">Choisir un élément pour le régler. Double clic sur un texte pour l’écrire ; Échap pour sortir.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Notes de la diapositive : une étape d'historique par passage dans la zone, pas une par lettre. */
function NotesDiapo({ diapo, modifier, prolonger }: { diapo: Diapo; modifier: (changer: (d: Diapo) => void) => void; prolonger: (changer: (d: Diapo) => void) => void }) {
  const nouvelleEtape = useRef(true);
  return (
    <textarea
      value={diapo.notes}
      placeholder="Ce qui sera dit pendant cette diapositive…"
      onFocus={() => (nouvelleEtape.current = true)}
      onChange={(event) => {
        const valeur = event.target.value;
        (nouvelleEtape.current ? modifier : prolonger)((d) => void (d.notes = valeur));
        nouvelleEtape.current = false;
      }}
      spellCheck
      lang="fr"
    />
  );
}

function Nuancier({ couleurs, actuelle, aucune, choisir }: { couleurs: string[]; actuelle?: string; aucune?: string; choisir: (c: string | null) => void }) {
  return (
    <div className="nuancier">
      {couleurs.map((c) => (
        <button type="button" key={c} className={`pastille-couleur${actuelle === c ? ' actif' : ''}`} style={{ background: c }} onClick={() => choisir(c)} aria-label={c} />
      ))}
      {aucune ? (
        <button type="button" className={`discret aucune${!actuelle ? ' actif' : ''}`} onClick={() => choisir(null)}>
          {aucune}
        </button>
      ) : null}
    </div>
  );
}

/** Gras, italique, souligné, listes : sur la sélection pendant l'écriture, sinon sur toute la zone choisie. */
function OutilsTexte({ editeur, actif, marque, liste }: { editeur: Editor | null; actif: boolean; marque: (t: 'bold' | 'italic' | 'underline') => void; liste: (t: 'bulletList' | 'orderedList') => void }) {
  const etat = useEditorState({
    editor: editeur,
    selector: ({ editor: e }) => (e ? { gras: e.isActive('bold'), italique: e.isActive('italic'), souligne: e.isActive('underline'), puces: e.isActive('bulletList'), numeros: e.isActive('orderedList') } : null),
  });
  const inactif = !actif && !editeur;
  return (
    <>
      <button type="button" disabled={inactif} className={etat?.gras ? 'actif' : undefined} onClick={() => marque('bold')} title="Gras (Ctrl+B)" aria-label="Gras">
        <span className="icone-texte">G</span>
      </button>
      <button type="button" disabled={inactif} className={etat?.italique ? 'actif' : undefined} onClick={() => marque('italic')} title="Italique (Ctrl+I)" aria-label="Italique">
        <span className="icone-texte" style={{ fontStyle: 'italic' }}>
          I
        </span>
      </button>
      <button type="button" disabled={inactif} className={etat?.souligne ? 'actif' : undefined} onClick={() => marque('underline')} title="Souligné (Ctrl+U)" aria-label="Souligné">
        <span className="icone-texte" style={{ textDecoration: 'underline' }}>
          S
        </span>
      </button>
      <button type="button" disabled={inactif} className={etat?.puces ? 'actif' : undefined} onClick={() => liste('bulletList')} title="Liste à puces" aria-label="Liste à puces">
        <IconePuces />
      </button>
      <button type="button" disabled={inactif} className={etat?.numeros ? 'actif' : undefined} onClick={() => liste('orderedList')} title="Liste numérotée" aria-label="Liste numérotée">
        <IconeNumeros />
      </button>
    </>
  );
}

/** Zone de texte en cours d'écriture : un éditeur à la place du texte, validé en sortant (clic ailleurs, Échap). */
function ZoneEcriture({ element, pret, finir }: { element: ElementTexte; pret: (e: Editor) => void; finir: (id: string, contenu: JSONContent) => void }) {
  const fini = useRef(false);
  const editeur = useEditor({
    extensions: extensionsRiches('diapo', AIDES[element.role]),
    content: element.contenu,
    autofocus: 'end',
    editorProps: { attributes: { class: 'contenu-texte ecriture', spellcheck: 'true', lang: 'fr' } },
  });
  // L'éditeur rendu par useEditor (en développement, React en crée un premier, aussitôt détruit).
  const pretRef = useRef(pret);
  pretRef.current = pret;
  useEffect(() => {
    if (!editeur) return;
    pretRef.current(editeur);
    editeur.commands.focus('end');
  }, [editeur]);
  const terminer = useCallback(() => {
    if (fini.current || !editeur) return;
    fini.current = true;
    finir(element.id, editeur.getJSON());
  }, [editeur, element.id, finir]);
  useEffect(() => {
    if (!editeur) return;
    const sortie = ({ event }: { event: FocusEvent }) => {
      const vers = event.relatedTarget as HTMLElement | null;
      // Les boutons de la barre (gras, listes) gardent l'écriture ouverte.
      if (vers?.closest('.outils')) return;
      terminer();
    };
    editeur.on('blur', sortie);
    return () => {
      editeur.off('blur', sortie);
    };
  }, [editeur, terminer]);
  return (
    <div
      className="hote-ecriture"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          terminer();
        }
      }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <EditorContent editor={editeur} />
    </div>
  );
}
