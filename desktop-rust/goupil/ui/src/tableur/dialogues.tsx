// Boîtes de dialogue et menus de Boulier : couleurs, filtre d'une colonne, mise en forme conditionnelle, tri sur
// plusieurs colonnes, graphique.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { IconeFermer } from '../commun/icons';
import { adresse, lettres, lirePlage, textePlage, type Rectangle } from './adresses';
import type { Calcul } from './calcul';
import { CONDITIONS, identifiant, TYPES_GRAPHIQUE, type Condition, type Feuille, type Graphique, type RegleMFC, type StyleRegle, type TypeGraphique } from './classeur';
import { afficher } from './format';
import { GraphiqueSvg } from './Graphique';
import { donneesGraphique, valeursColonne, type CleTri } from './operations';

const COULEURS = ['#14110e', '#5c564e', '#b91c1c', '#c2410c', '#a16207', '#15803d', '#0f766e', '#1d4ed8', '#6d28d9', '#be185d'];
const COULEURS_CLAIRES = ['#fee2e2', '#ffedd5', '#fef3c7', '#fef9c3', '#dcfce7', '#ccfbf1', '#dbeafe', '#ede9fe', '#fce7f3', '#e7e5e4'];

export function Palette({ titre, claires, choisir, fermer }: { titre: string; claires?: boolean; choisir: (c: string | undefined) => void; fermer: () => void }) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && fermer();
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [fermer]);
  return (
    <div className="menu palette" role="dialog" aria-label={titre} onMouseLeave={fermer}>
      <div className="pastilles">
        {(claires ? [...COULEURS_CLAIRES, ...COULEURS.slice(2)] : COULEURS).map((c) => (
          <button key={c} type="button" className="pastille-couleur" style={{ background: c }} title={c} onClick={() => choisir(c)} />
        ))}
      </div>
      <button type="button" onClick={() => choisir(undefined)}>
        {claires ? 'Sans fond' : 'Couleur automatique'}
      </button>
    </div>
  );
}

function Fenetre({ titre, children, fermer, actions, large }: { titre: string; children: ReactNode; fermer: () => void; actions: ReactNode; large?: boolean }) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && fermer();
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [fermer]);
  return (
    <div className="voile" onMouseDown={(e) => e.target === e.currentTarget && fermer()}>
      <div className={`fenetre${large ? ' large' : ''}`} role="dialog" aria-label={titre}>
        <div className="fenetre-tete">
          <h2>{titre}</h2>
          <button type="button" className="icone discret" onClick={fermer} aria-label="Fermer">
            <IconeFermer />
          </button>
        </div>
        <div className="fenetre-corps">{children}</div>
        <div className="fenetre-actions">{actions}</div>
      </div>
    </div>
  );
}

// --- Filtre ----------------------------------------------------------------------------------------------------------

export function MenuFiltre({
  feuille,
  f,
  calcul,
  plage,
  col,
  position,
  appliquer,
  fermer,
}: {
  feuille: Feuille;
  f: number;
  calcul: Calcul;
  plage: Rectangle;
  col: number;
  position: { left: number; top: number };
  appliquer: (masques: string[], tri: boolean | null) => void;
  fermer: () => void;
}) {
  const valeurs = useMemo(() => valeursColonne(feuille, f, calcul, plage, col), [feuille, f, calcul, plage, col]);
  const [masques, setMasques] = useState<string[]>(feuille.filtre?.masques[col] ?? []);
  const titre = afficher(calcul.valeur(f, col, plage.ligne1)) || `Colonne ${lettres(col)}`;
  const toutes = masques.length === 0;
  return (
    <div className="menu filtre" style={position} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={`Filtre de ${titre}`}>
      <strong>{titre}</strong>
      <div className="tri-filtre">
        <button type="button" onClick={() => appliquer(masques, true)}>
          Trier A → Z
        </button>
        <button type="button" onClick={() => appliquer(masques, false)}>
          Trier Z → A
        </button>
      </div>
      <label className="case">
        <input type="checkbox" checked={toutes} onChange={() => setMasques(toutes ? [...valeurs] : [])} /> (Tout afficher)
      </label>
      <div className="liste-valeurs">
        {valeurs.map((v) => (
          <label key={v} className="case">
            <input type="checkbox" checked={!masques.includes(v)} onChange={() => setMasques(masques.includes(v) ? masques.filter((x) => x !== v) : [...masques, v])} /> {v}
          </label>
        ))}
      </div>
      <div className="fenetre-actions">
        <button type="button" onClick={fermer}>
          Annuler
        </button>
        <button type="button" className="primaire" disabled={masques.length === valeurs.length} onClick={() => appliquer(masques, null)}>
          Filtrer
        </button>
      </div>
    </div>
  );
}

// --- Mise en forme conditionnelle ------------------------------------------------------------------------------------

const STYLES_PRETS: Array<{ nom: string; style: StyleRegle }> = [
  { nom: 'Rouge clair, texte rouge foncé', style: { fond: '#fee2e2', couleur: '#991b1b' } },
  { nom: 'Vert clair, texte vert foncé', style: { fond: '#dcfce7', couleur: '#166534' } },
  { nom: 'Jaune, texte brun', style: { fond: '#fef3c7', couleur: '#92400e' } },
  { nom: 'Bleu clair, texte bleu foncé', style: { fond: '#dbeafe', couleur: '#1e40af' } },
  { nom: 'Texte rouge, gras', style: { couleur: '#b91c1c', gras: true } },
  { nom: 'Gras seulement', style: { gras: true } },
];

const decrire = (r: RegleMFC) => `${r.plage} : valeur ${CONDITIONS[r.condition]} ${r.valeur}${r.condition === 'entre' ? ` et ${r.valeur2 ?? ''}` : ''}`;

export function DialogueMfc({ feuille, selection, modifier, fermer }: { feuille: Feuille; selection: Rectangle; modifier: (action: (fe: Feuille) => void) => void; fermer: () => void }) {
  const [plage, setPlage] = useState(textePlage(selection));
  const [condition, setCondition] = useState<Condition>('sup');
  const [valeur, setValeur] = useState('');
  const [valeur2, setValeur2] = useState('');
  const [style, setStyle] = useState(0);
  const plageValide = Boolean(lirePlage(plage.toUpperCase().replace(/\$/g, '')));
  const valide = plageValide && valeur.trim() !== '' && (condition !== 'entre' || valeur2.trim() !== '');
  const ajouter = () => {
    if (!valide) return;
    const regle: RegleMFC = {
      id: identifiant('r'),
      plage: textePlage(lirePlage(plage.toUpperCase().replace(/\$/g, ''))!),
      condition,
      valeur: valeur.trim(),
      ...(condition === 'entre' ? { valeur2: valeur2.trim() } : {}),
      style: { ...STYLES_PRETS[style].style },
    };
    modifier((fe) => fe.regles.push(regle));
    setValeur('');
    setValeur2('');
  };
  return (
    <Fenetre
      titre="Mise en forme conditionnelle"
      fermer={fermer}
      actions={
        <>
          <button type="button" onClick={fermer}>
            Fermer
          </button>
          <button type="button" className="primaire" disabled={!valide} onClick={ajouter}>
            Ajouter la règle
          </button>
        </>
      }
    >
      <p className="discret">Les cellules de la plage qui remplissent la condition prennent la mise en forme choisie, et la gardent à jour quand les valeurs changent.</p>
      <div className="formulaire">
        <label>
          Plage
          <input value={plage} onChange={(e) => setPlage(e.target.value)} className={plageValide ? undefined : 'invalide'} placeholder="B2:B20" />
        </label>
        <label>
          Si la valeur est
          <select value={condition} onChange={(e) => setCondition(e.target.value as Condition)}>
            {(Object.keys(CONDITIONS) as Condition[]).map((c) => (
              <option key={c} value={c}>
                {CONDITIONS[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {condition === 'contient' ? 'Texte' : 'Valeur'}
          <input value={valeur} onChange={(e) => setValeur(e.target.value)} placeholder={condition === 'contient' ? 'Basket' : '10'} />
        </label>
        {condition === 'entre' ? (
          <label>
            et
            <input value={valeur2} onChange={(e) => setValeur2(e.target.value)} placeholder="15" />
          </label>
        ) : null}
        <label>
          Mise en forme
          <select value={style} onChange={(e) => setStyle(Number(e.target.value))}>
            {STYLES_PRETS.map((s, i) => (
              <option key={s.nom} value={i}>
                {s.nom}
              </option>
            ))}
          </select>
        </label>
        <div className="apercu-style" style={{ background: STYLES_PRETS[style].style.fond, color: STYLES_PRETS[style].style.couleur, fontWeight: STYLES_PRETS[style].style.gras ? 700 : 400 }}>
          Aperçu 12,5
        </div>
      </div>
      {feuille.regles.length ? (
        <>
          <h3 className="partie">Règles de la feuille</h3>
          <ul className="regles">
            {feuille.regles.map((r) => (
              <li key={r.id}>
                <span className="apercu-style mini" style={{ background: r.style.fond, color: r.style.couleur, fontWeight: r.style.gras ? 700 : 400 }}>
                  Abc
                </span>
                {decrire(r)}
                <button type="button" className="discret" onClick={() => modifier((fe) => (fe.regles = fe.regles.filter((x) => x.id !== r.id)))}>
                  Supprimer
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Fenetre>
  );
}

// --- Tri -------------------------------------------------------------------------------------------------------------

export function DialogueTri({
  feuille,
  plage: plageDepart,
  enTete: enTeteDepart,
  appliquer,
  fermer,
}: {
  feuille: Feuille;
  plage: Rectangle;
  enTete: boolean;
  appliquer: (plage: Rectangle, cles: CleTri[], enTete: boolean) => void;
  fermer: () => void;
}) {
  const [plage, setPlage] = useState(textePlage(plageDepart));
  const [enTete, setEnTete] = useState(enTeteDepart);
  const r = lirePlage(plage.toUpperCase().replace(/\$/g, ''));
  const colonnes = r ? [...Array(r.col2 - r.col1 + 1).keys()].map((i) => r.col1 + i) : [];
  const nomColonne = (c: number) => {
    const t = r && enTete ? feuille.cellules[adresse(c, r.ligne1)]?.s : '';
    return t ? `${t} (${lettres(c)})` : `Colonne ${lettres(c)}`;
  };
  const [cles, setCles] = useState<Array<{ col: number; croissant: boolean } | null>>([{ col: plageDepart.col1, croissant: true }, null]);
  return (
    <Fenetre
      titre="Trier"
      fermer={fermer}
      actions={
        <>
          <button type="button" onClick={fermer}>
            Annuler
          </button>
          <button
            type="button"
            className="primaire"
            disabled={!r || !cles[0]}
            onClick={() => r && appliquer(r, cles.filter((c): c is CleTri => c !== null && c.col >= r.col1 && c.col <= r.col2), enTete)}
          >
            Trier
          </button>
        </>
      }
    >
      <p className="discret">Les lignes du tableau changent d’ordre en entier : chaque ligne garde ses valeurs.</p>
      <div className="formulaire">
        <label>
          Tableau
          <input value={plage} onChange={(e) => setPlage(e.target.value)} className={r ? undefined : 'invalide'} />
        </label>
        <label className="case">
          <input type="checkbox" checked={enTete} onChange={(e) => setEnTete(e.target.checked)} /> La première ligne contient les en-têtes
        </label>
        {cles.map((cle, i) => (
          <div key={i} className="ligne-tri">
            <span>{i === 0 ? 'Trier par' : 'Puis par'}</span>
            <select value={cle?.col ?? ''} onChange={(e) => setCles(cles.map((x, j) => (j === i ? (e.target.value === '' ? null : { col: Number(e.target.value), croissant: x?.croissant ?? true }) : x)))}>
              {i > 0 ? <option value="">(aucune)</option> : null}
              {colonnes.map((c) => (
                <option key={c} value={c}>
                  {nomColonne(c)}
                </option>
              ))}
            </select>
            <select value={cle?.croissant === false ? 'd' : 'c'} disabled={!cle} onChange={(e) => setCles(cles.map((x, j) => (j === i && x ? { ...x, croissant: e.target.value === 'c' } : x)))}>
              <option value="c">croissant (A → Z, 0 → 9)</option>
              <option value="d">décroissant (Z → A, 9 → 0)</option>
            </select>
          </div>
        ))}
      </div>
    </Fenetre>
  );
}

// --- Graphique -------------------------------------------------------------------------------------------------------

export function DialogueGraphique({
  feuille,
  f,
  calcul,
  existant,
  plageProposee,
  valider,
  supprimer,
  fermer,
  position,
  nouvelId,
}: {
  feuille: Feuille;
  f: number;
  calcul: Calcul;
  existant: Graphique | null;
  plageProposee: string;
  valider: (g: Graphique) => void;
  supprimer: (id: string) => void;
  fermer: () => void;
  position: () => { x: number; y: number };
  nouvelId: () => string;
}) {
  const [type, setType] = useState<TypeGraphique>(existant?.type ?? 'colonnes');
  const [plage, setPlage] = useState(existant?.plage ?? plageProposee);
  const [titre, setTitre] = useState(existant?.titre ?? '');
  const [legende, setLegende] = useState(existant?.legende ?? true);
  const r = lirePlage(plage.toUpperCase().replace(/\$/g, ''));
  const brouillon: Graphique = useMemo(
    () => ({ id: existant?.id ?? 'apercu', type, plage: r ? textePlage(r) : plage, titre, legende, x: 0, y: 0, largeur: 420, hauteur: 260 }),
    [existant?.id, type, plage, titre, legende, r],
  );
  const donnees = r ? donneesGraphique(feuille, f, calcul, brouillon) : null;
  return (
    <Fenetre
      titre={existant ? 'Modifier le graphique' : 'Insérer un graphique'}
      large
      fermer={fermer}
      actions={
        <>
          {existant ? (
            <button type="button" className="discret" onClick={() => supprimer(existant.id)}>
              Supprimer le graphique
            </button>
          ) : null}
          <button type="button" onClick={fermer}>
            Annuler
          </button>
          <button
            type="button"
            className="primaire"
            disabled={!r}
            onClick={() => {
              const place = existant ?? { ...position(), largeur: 440, hauteur: 280 };
              valider({ ...brouillon, id: existant?.id ?? nouvelId(), x: place.x, y: place.y, largeur: place.largeur, hauteur: place.hauteur });
            }}
          >
            {existant ? 'Enregistrer' : 'Insérer'}
          </button>
        </>
      }
    >
      <div className="graphique-choix">
        <div className="formulaire">
          <label>
            Données
            <input value={plage} onChange={(e) => setPlage(e.target.value)} className={r ? undefined : 'invalide'} placeholder="A1:B6" />
          </label>
          <p className="discret aide">Première colonne : les étiquettes. Colonnes suivantes : une série chacune, nommée par sa première ligne.</p>
          <label>
            Type
            <select value={type} onChange={(e) => setType(e.target.value as TypeGraphique)}>
              {(Object.keys(TYPES_GRAPHIQUE) as TypeGraphique[]).map((t) => (
                <option key={t} value={t}>
                  {TYPES_GRAPHIQUE[t]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Titre
            <input value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Moyens de transport des élèves" />
          </label>
          <label className="case">
            <input type="checkbox" checked={legende} onChange={(e) => setLegende(e.target.checked)} /> Légende
          </label>
        </div>
        <div className="apercu-graphique">{donnees ? <GraphiqueSvg donnees={donnees} type={type} titre={titre} legende={legende} largeur={420} hauteur={260} /> : <p className="discret">Plage à corriger, par exemple A1:B6.</p>}</div>
      </div>
    </Fenetre>
  );
}
