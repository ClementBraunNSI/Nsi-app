import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ACTIONS, RACCOURCIS } from './actions';
import { api, IN_APP, type Doc } from './api';
import { Apercu } from './apercu';
import { verifier, type Verdict } from './check';
import { AIDE_MEMOIRE, DEFIS, LECONS, MODELES, type Defi } from './content';
import type { EditorHandle } from './editor';
import { remarquesPlan, titres, type Titre } from './extensions';
import {
  IconeCoche,
  IconeColler,
  IconeCopier,
  IconeCouper,
  IconeDefis,
  IconeEnregistrer,
  IconeExporter,
  IconeFermer,
  IconeGuide,
  IconeImprimer,
  IconeLune,
  IconeModeles,
  IconeNouveau,
  IconeOuvrir,
  IconePlan,
  IconeSoleil,
} from './icons';
import { stats } from './render';

// L'éditeur (Monaco, l'essentiel du poids de l'interface) se charge à part, dès maintenant : la fenêtre montre
// aussitôt le texte et son rendu, l'éditeur prend la place du texte un instant plus tard. Pas de `lazy` ni de
// `Suspense` : React attendrait 300 ms de plus avant d'afficher l'éditeur.
const chargementEditeur = import('./editor');

type Theme = 'clair' | 'sombre';
type Tiroir = 'plan' | 'guide' | 'defis' | 'modeles' | null;
type DefiEnCours = { id: string; texte: string; verdict: Verdict | null; indice: boolean };

const CLE_DOCUMENT = 'plume.document';
const CLE_THEME = 'plume.theme';
const CLE_TAILLE = 'plume.taille';
const CLE_DEFIS = 'plume.defis';

const BIENVENUE = `# Bienvenue dans Plume

Le texte s’écrit à **gauche**, en Markdown ; le rendu s’affiche à *droite*, au fil de la frappe.

## Pour commencer

- le **Guide** présente chaque notion avec un exemple à essayer ;
- les **Défis** entraînent à reproduire un rendu donné ;
- les **Modèles** donnent la base d’un README de projet ou d’un prompt pour une IA ;
- le **Plan** liste les titres du document, pour s’y rendre d’un clic.

## Un peu de code

\`\`\`python
print("Bonjour depuis Plume")
\`\`\`

## Une formule, un schéma

Un octet peut prendre $2^8 = 256$ valeurs.

\`\`\`mermaid
graph LR
  Texte --> Rendu
\`\`\`

> Modifier ce texte pour voir le rendu changer.
`;

const DOCUMENT_VIDE: Doc = { path: null, folder: null, name: 'sans titre.md', content: '' };

function lire<T>(cle: string, defaut: T): T {
  try {
    const brut = localStorage.getItem(cle);
    return brut === null ? defaut : (JSON.parse(brut) as T);
  } catch {
    return defaut;
  }
}

/** Dernier état du document, gardé dans l'application : rien n'est perdu si la fenêtre se ferme. */
function brouillon(): { doc: Doc; saved: string } {
  const stocke = lire<{ doc?: Doc; saved?: string } | null>(CLE_DOCUMENT, null);
  if (stocke?.doc && typeof stocke.doc.content === 'string') return { doc: stocke.doc, saved: stocke.saved ?? '' };
  return { doc: { ...DOCUMENT_VIDE, content: BIENVENUE }, saved: BIENVENUE };
}

const nomSansExtension = (nom: string) => nom.replace(/\.(md|markdown|txt)$/i, '');
const memeAdresse = (src: string) => src;

/** Le texte tel qu'il apparaîtra dans l'éditeur, le temps que Monaco se charge. */
function EditeurEnAttente({ texte, taille }: { texte: string; taille: number }) {
  return (
    <pre className="editeur-hote editeur-attente" style={{ fontSize: taille, lineHeight: `${Math.round(taille * 1.6)}px` }}>
      {texte}
    </pre>
  );
}

export function App() {
  const depart = useMemo(brouillon, []);
  const [doc, setDoc] = useState<Doc>(depart.doc);
  const [saved, setSaved] = useState(depart.saved);
  const [theme, setTheme] = useState<Theme>(() => (lire<string>(CLE_THEME, 'clair') === 'sombre' ? 'sombre' : 'clair'));
  const [taille, setTaille] = useState(() => Math.min(22, Math.max(12, Number(lire<number>(CLE_TAILLE, 15)) || 15)));
  const [tiroir, setTiroir] = useState<Tiroir>(null);
  const [lecon, setLecon] = useState<string | null>(LECONS[0].id);
  const [defi, setDefi] = useState<DefiEnCours | null>(null);
  const [reussis, setReussis] = useState<string[]>(() => lire<string[]>(CLE_DEFIS, []));
  const [notice, setNotice] = useState<{ texte: string; erreur: boolean } | null>(null);
  const editeur = useRef<EditorHandle>(null);
  const zoneRendu = useRef<HTMLDivElement>(null);
  const [Editor, setEditor] = useState<typeof import('./editor').Editor | null>(null);
  useEffect(() => {
    void chargementEditeur.then((module) => setEditor(() => module.Editor));
  }, []);

  const modifie = doc.content !== saved;
  const defiCourant = defi ? DEFIS.find((item) => item.id === defi.id) ?? null : null;
  const texte = defi ? defi.texte : doc.content;

  const montrer = useCallback((texteNotice: string, erreur = false) => setNotice({ texte: texteNotice, erreur }), []);
  useEffect(() => {
    if (!notice) return;
    const minuterie = window.setTimeout(() => setNotice(null), notice.erreur ? 7000 : 3500);
    return () => window.clearTimeout(minuterie);
  }, [notice]);

  // Rendu (composant Apercu), recalculé peu après la frappe. En défi, les images se lisent dans l'application
  // (renards du guide).
  const enDefi = Boolean(defi);
  const image = useCallback((src: string) => api.imageSource(enDefi ? null : doc.folder, src), [enDefi, doc.folder]);

  useEffect(() => api.setState(`${doc.name}${modifie ? ' •' : ''} — Plume`, modifie), [doc.name, modifie]);

  useEffect(() => {
    const minuterie = window.setTimeout(() => localStorage.setItem(CLE_DOCUMENT, JSON.stringify({ doc, saved })), 400);
    return () => window.clearTimeout(minuterie);
  }, [doc, saved]);

  // Avant le premier affichage : pas d'éclair clair au lancement en thème sombre.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(CLE_THEME, JSON.stringify(theme));
  }, [theme]);
  useEffect(() => localStorage.setItem(CLE_TAILLE, JSON.stringify(taille)), [taille]);
  useEffect(() => localStorage.setItem(CLE_DEFIS, JSON.stringify(reussis)), [reussis]);

  const remplacer = useCallback((nouveau: Doc, contenuEnregistre = nouveau.content) => {
    setDefi(null);
    setDoc(nouveau);
    setSaved(contenuEnregistre);
  }, []);

  // Fichier reçu au lancement (« Ouvrir avec Plume »).
  useEffect(() => {
    void api.initial().then((recu) => recu && remplacer(recu)).catch(() => {});
  }, [remplacer]);

  const modifieRef = useRef(modifie);
  modifieRef.current = modifie;
  const confirmerPerte = useCallback(
    async () => !modifieRef.current || api.confirm('Le document en cours n’est pas enregistré. Continuer sans l’enregistrer ?', 'Continuer sans enregistrer'),
    [],
  );

  // Fichier glissé sur la fenêtre.
  useEffect(
    () =>
      api.onIncomingFile(
        (recu) => {
          void confirmerPerte().then((ok) => {
            if (ok) remplacer(recu);
          });
        },
        (message) => montrer(message, true),
      ),
    [confirmerPerte, remplacer, montrer],
  );

  const nouveau = async () => {
    if (await confirmerPerte()) remplacer({ ...DOCUMENT_VIDE }, '');
  };

  const ouvrir = async () => {
    if (!(await confirmerPerte())) return;
    try {
      const recu = await api.open();
      if (recu) remplacer(recu);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const enregistrer = async (sous = false) => {
    if (defi) return;
    const contenu = doc.content;
    try {
      const resultat = await api.save(doc, sous || !doc.path);
      if (!resultat) return;
      setDoc((avant) => ({ ...avant, name: resultat.name, path: resultat.path || avant.path, folder: resultat.folder || avant.folder }));
      setSaved(contenu);
      montrer(IN_APP ? `Enregistré : ${resultat.name}` : 'Fichier téléchargé.');
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  // Page web du rendu, formules et schémas dessinés : enregistrée (export) ou ouverte dans le navigateur pour
  // l'imprimer ou l'enregistrer en PDF.
  const page = async (impression: boolean) => {
    const source = defiCourant ? defi!.texte : doc.content;
    const titre = defiCourant ? defiCourant.titre : nomSansExtension(doc.name);
    const { pageAutonome } = await import('./schemas');
    return { nom: `${nomSansExtension(defiCourant ? `defi-${defiCourant.id}` : doc.name)}.html`, html: await pageAutonome(titre, source, impression) };
  };

  const exporter = async () => {
    try {
      const { nom, html } = await page(false);
      const chemin = await api.exportHtml(nom, html);
      if (chemin) montrer(IN_APP ? 'Page web enregistrée.' : 'Page web téléchargée.');
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const imprimer = async () => {
    try {
      const { nom, html } = await page(true);
      await api.print(nom, html);
      montrer('Impression ouverte dans le navigateur : choisir l’imprimante, ou « Enregistrer au format PDF ».');
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  // Plan : la ligne du titre dans l'éditeur, et le titre dans le rendu.
  const allerAuTitre = (titre: Titre, index: number, liste: Titre[]) => {
    editeur.current?.revealLine(titre.ligne);
    window.setTimeout(() => {
      const zone = zoneRendu.current;
      const article = zone?.querySelector('article');
      if (!zone || !article) return;
      const rendus = Array.from(article.children).filter((element) => /^H[1-6]$/.test(element.tagName)) as HTMLElement[];
      const cible =
        rendus.length === liste.length ? rendus[index] : rendus.find((element) => (element.textContent ?? '').trim() === titre.texte);
      if (cible) zone.scrollTo({ top: cible.offsetTop - 12, behavior: 'smooth' });
    }, 60);
  };

  const utiliserModele = async (id: string) => {
    const modele = MODELES.find((item) => item.id === id);
    if (!modele || !(await confirmerPerte())) return;
    remplacer({ path: null, folder: null, name: modele.nomFichier, content: modele.contenu }, '');
    setTiroir(null);
  };

  const commencerDefi = (item: Defi) => {
    setDefi({ id: item.id, texte: item.depart, verdict: null, indice: false });
    setTiroir(null);
  };

  const verifierDefi = () => {
    if (!defi || !defiCourant) return;
    const verdict = verifier(defiCourant.cible, defi.texte);
    setDefi({ ...defi, verdict });
    if (verdict.ok) setReussis((avant) => (avant.includes(defi.id) ? avant : [...avant, defi.id]));
  };

  const defiSuivant = () => {
    const index = DEFIS.findIndex((item) => item.id === defi?.id);
    const suivant = DEFIS.slice(index + 1).find((item) => !reussis.includes(item.id)) ?? DEFIS[index + 1];
    if (suivant) commencerDefi(suivant);
    else {
      setDefi(null);
      montrer('Tous les défis sont terminés.');
    }
  };

  const changerTexte = (valeur: string) => {
    if (defi) setDefi((avant) => (avant ? { ...avant, texte: valeur, verdict: null } : avant));
    else setDoc((avant) => ({ ...avant, content: valeur }));
  };

  // Défilement : le rendu suit l'éditeur.
  const synchroniser = (ratio: number) => {
    const zone = zoneRendu.current;
    if (zone && !defi) zone.scrollTop = ratio * (zone.scrollHeight - zone.clientHeight);
  };

  // Liens du rendu : ouverts dans le navigateur de l'ordinateur.
  const clicRendu = (event: React.MouseEvent) => {
    const lien = (event.target as HTMLElement).closest('a');
    if (!lien) return;
    event.preventDefault();
    const adresse = lien.getAttribute('href') ?? '';
    if (/^(https?:|mailto:)/i.test(adresse)) api.openLink(adresse);
  };

  const raccourcis = {
    save: () => void enregistrer(),
    open: () => void ouvrir(),
    new: () => void nouveau(),
    bold: () => editeur.current && RACCOURCIS.gras.lancer(editeur.current),
    italic: () => editeur.current && RACCOURCIS.italique.lancer(editeur.current),
    link: () => editeur.current && RACCOURCIS.lien.lancer(editeur.current),
  };
  const raccourcisRef = useRef(raccourcis);
  raccourcisRef.current = raccourcis;
  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const cle = event.key.toLowerCase();
      const action = cle === 's' ? 'save' : cle === 'o' ? 'open' : cle === 'n' ? 'new' : null;
      if (!action) return;
      event.preventDefault();
      raccourcisRef.current[action]();
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, []);

  const basculer = (cible: Exclude<Tiroir, null>) => setTiroir((avant) => (avant === cible ? null : cible));
  const s = useMemo(() => stats(texte), [texte]);
  const indexDefi = defiCourant ? DEFIS.indexOf(defiCourant) : -1;

  return (
    <div className="app">
      <header className="barre">
        <div className="marque">
          <img src="/plume.png" alt="" />
          <div>
            <strong>Plume</strong>
            <span>Écrire en Markdown</span>
          </div>
        </div>
        <div className="fichier" title={doc.path ?? undefined}>
          {defiCourant ? (
            <>Défi : {defiCourant.titre}</>
          ) : (
            <>
              {doc.name}
              {modifie ? <span className="pastille" aria-label="modifications non enregistrées" /> : null}
            </>
          )}
        </div>
        <div className="groupe">
          <button type="button" onClick={() => void nouveau()} title="Nouveau document (Ctrl+N)">
            <IconeNouveau /> Nouveau
          </button>
          <button type="button" onClick={() => void ouvrir()} title="Ouvrir un fichier .md (Ctrl+O)">
            <IconeOuvrir /> Ouvrir
          </button>
          <button type="button" onClick={() => void enregistrer()} disabled={Boolean(defi)} title="Enregistrer (Ctrl+S)">
            <IconeEnregistrer /> Enregistrer
          </button>
          <button type="button" onClick={() => void exporter()} title="Enregistrer le rendu en page web (.html)">
            <IconeExporter /> Exporter
          </button>
          <button type="button" onClick={() => void imprimer()} title="Imprimer le rendu, ou l’enregistrer en PDF (s’ouvre dans le navigateur)">
            <IconeImprimer /> Imprimer
          </button>
        </div>
        <div className="groupe apprendre">
          <button type="button" className={tiroir === 'plan' ? 'actif' : undefined} onClick={() => basculer('plan')} title="Les titres du document">
            <IconePlan /> Plan
          </button>
          <button type="button" className={tiroir === 'guide' ? 'actif' : undefined} onClick={() => basculer('guide')}>
            <IconeGuide /> Guide
          </button>
          <button type="button" className={tiroir === 'defis' ? 'actif' : undefined} onClick={() => basculer('defis')}>
            <IconeDefis /> Défis <span className="compteur">{reussis.length}/{DEFIS.length}</span>
          </button>
          <button type="button" className={tiroir === 'modeles' ? 'actif' : undefined} onClick={() => basculer('modeles')}>
            <IconeModeles /> Modèles
          </button>
        </div>
        <button
          type="button"
          className="icone"
          onClick={() => setTheme((avant) => (avant === 'clair' ? 'sombre' : 'clair'))}
          title={theme === 'clair' ? 'Thème sombre' : 'Thème clair'}
        >
          {theme === 'clair' ? <IconeLune /> : <IconeSoleil />}
        </button>
      </header>

      <div className="outils" role="toolbar" aria-label="Mise en forme">
        <div className="outils-groupe">
          <button type="button" title="Couper la sélection (Ctrl+X)" aria-label="Couper" onClick={() => void editeur.current?.cut()}>
            <IconeCouper />
          </button>
          <button type="button" title="Copier la sélection (Ctrl+C)" aria-label="Copier" onClick={() => void editeur.current?.copy()}>
            <IconeCopier />
          </button>
          <button type="button" title="Coller (Ctrl+V)" aria-label="Coller" onClick={() => void editeur.current?.paste()}>
            <IconeColler />
          </button>
        </div>
        {ACTIONS.map((groupe, index) => (
          <div className="outils-groupe" key={index}>
            {groupe.map((action) => (
              <button
                type="button"
                key={action.id}
                title={`${action.label} : ${action.syntaxe}`}
                aria-label={action.label}
                onClick={() => editeur.current && action.lancer(editeur.current)}
              >
                {action.icone}
              </button>
            ))}
          </div>
        ))}
        <div className="outils-fin">
          <span className="discret">Taille du texte</span>
          <button type="button" onClick={() => setTaille((t) => Math.max(12, t - 1))} aria-label="Texte plus petit">
            A−
          </button>
          <button type="button" onClick={() => setTaille((t) => Math.min(22, t + 1))} aria-label="Texte plus grand">
            A+
          </button>
        </div>
      </div>

      {defi && defiCourant ? (
        <div className="defi-bandeau">
          <div className="defi-texte">
            <div className="surtitre">
              Défi {indexDefi + 1} sur {DEFIS.length} · {defiCourant.titre}
            </div>
            <p>{defiCourant.consigne}</p>
            {defi.indice ? <p className="indice">Indice : {defiCourant.indice}</p> : null}
            {defi.verdict ? (
              defi.verdict.ok ? (
                <div className="verdict reussi">
                  <img src="/renards/renard-saut.png" alt="" />
                  <span>Défi réussi : le rendu correspond.</span>
                  <button type="button" className="primaire" onClick={defiSuivant}>
                    Défi suivant
                  </button>
                </div>
              ) : (
                <div className="verdict rate" role="alert">
                  {defi.verdict.message}
                </div>
              )
            ) : null}
          </div>
          <div className="defi-actions">
            <button type="button" className="primaire" onClick={verifierDefi}>
              Vérifier
            </button>
            <button type="button" onClick={() => setDefi({ ...defi, indice: !defi.indice })}>
              {defi.indice ? 'Masquer l’indice' : 'Indice'}
            </button>
            <button type="button" onClick={() => setDefi({ ...defi, texte: defiCourant.depart, verdict: null })}>
              Recommencer
            </button>
            <button type="button" className="discret" onClick={() => setDefi(null)}>
              Quitter le défi
            </button>
          </div>
        </div>
      ) : null}

      <main className="plan">
        {tiroir ? (
          <aside className="tiroir" aria-label={{ plan: 'Plan', guide: 'Guide', defis: 'Défis', modeles: 'Modèles' }[tiroir]}>
            <div className="tiroir-tete">
              <h2>{{ plan: 'Plan du document', guide: 'Guide du Markdown', defis: 'Défis', modeles: 'Modèles de documents' }[tiroir]}</h2>
              <button type="button" className="icone" onClick={() => setTiroir(null)} aria-label="Fermer">
                <IconeFermer />
              </button>
            </div>
            {tiroir === 'plan' ? <Plan texte={texte} aller={allerAuTitre} /> : null}
            {tiroir === 'guide' ? (
              <Guide
                theme={theme}
                ouverte={lecon}
                ouvrir={(id) => setLecon((avant) => (avant === id ? null : id))}
                essayer={(exemple) => editeur.current?.insert(`${exemple}\n`)}
              />
            ) : null}
            {tiroir === 'defis' ? (
              <ListeDefis reussis={reussis} enCours={defi?.id ?? null} commencer={commencerDefi} remettre={() => setReussis([])} />
            ) : null}
            {tiroir === 'modeles' ? <Modeles utiliser={(id) => void utiliserModele(id)} /> : null}
          </aside>
        ) : null}

        <section className="volet ecriture">
          <div className="volet-titre">
            Écriture <span>Markdown</span>
          </div>
          {Editor ? (
            <Editor
              ref={editeur}
              value={texte}
              onChange={changerTexte}
              onScrollRatio={synchroniser}
              fontSize={taille}
              theme={theme}
              shortcuts={raccourcis}
            />
          ) : (
            <EditeurEnAttente texte={texte} taille={taille} />
          )}
        </section>

        <section className="volet rendu">
          {defiCourant ? (
            <div className="rendu-defi">
              <div className="volet-titre">Rendu attendu</div>
              <div className="defilement">
                <Apercu key={defiCourant.id} source={defiCourant.cible} image={memeAdresse} theme={theme} className="apercu cible" />
              </div>
              <div className="volet-titre">Rendu obtenu</div>
              <div className="defilement" ref={zoneRendu}>
                <Apercu source={texte} image={image} theme={theme} onClick={clicRendu} />
              </div>
            </div>
          ) : (
            <>
              <div className="volet-titre">Rendu</div>
              <div className="defilement" ref={zoneRendu}>
                {texte.trim() ? (
                  <Apercu source={texte} image={image} theme={theme} onClick={clicRendu} />
                ) : (
                  <div className="vide">
                    <img src="/renards/renard-assis.png" alt="" />
                    <p>Le rendu du texte s’affiche ici, au fil de la frappe.</p>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="etat">
        <span>
          {s.mots} mot{s.mots > 1 ? 's' : ''} · {s.caracteres} caractère{s.caracteres > 1 ? 's' : ''} · {s.lignes} ligne{s.lignes > 1 ? 's' : ''}
        </span>
        <span>
          {defiCourant
            ? 'Défi en cours : le document est mis de côté'
            : modifie
              ? 'Modifications non enregistrées'
              : doc.path
                ? 'Enregistré'
                : 'Nouveau document'}
        </span>
      </footer>

      {notice ? (
        <div className={`notice${notice.erreur ? ' erreur' : ''}`} role="status">
          {notice.texte}
        </div>
      ) : null}
    </div>
  );
}

function Plan({ texte, aller }: { texte: string; aller: (titre: Titre, index: number, liste: Titre[]) => void }) {
  // Recalculé peu après la frappe, comme le rendu.
  const [source, setSource] = useState(texte);
  useEffect(() => {
    const minuterie = window.setTimeout(() => setSource(texte), 150);
    return () => window.clearTimeout(minuterie);
  }, [texte]);
  const liste = useMemo(() => titres(source), [source]);
  const remarques = useMemo(() => remarquesPlan(liste), [liste]);
  if (!liste.length) {
    return (
      <div className="tiroir-corps">
        <p className="discret">Aucun titre pour l’instant. Une ligne qui commence par « # » suivi d’une espace devient un titre, et apparaît ici.</p>
      </div>
    );
  }
  return (
    <div className="tiroir-corps">
      <p className="discret">Un clic sur un titre y mène, dans le texte et dans le rendu.</p>
      <ol className="plan-titres">
        {liste.map((titre, index) => (
          <li key={`${titre.ligne}-${titre.texte}`} style={{ paddingLeft: `${(titre.niveau - 1) * 14}px` }}>
            <button type="button" className={`niveau-${titre.niveau}`} onClick={() => aller(titre, index, liste)}>
              <span className="niveau">{'#'.repeat(titre.niveau)}</span>
              <span>{titre.texte || <em>titre vide</em>}</span>
            </button>
            {remarques.has(titre.ligne) ? <p className="remarque">{remarques.get(titre.ligne)}</p> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Guide({
  theme,
  ouverte,
  ouvrir,
  essayer,
}: {
  theme: Theme;
  ouverte: string | null;
  ouvrir: (id: string) => void;
  essayer: (exemple: string) => void;
}) {
  return (
    <div className="tiroir-corps">
      <p className="discret">Chaque notion avec son exemple. « Essayer » l’ajoute dans l’éditeur, à l’endroit du curseur.</p>
      <details className="aide-memoire">
        <summary>Aide-mémoire</summary>
        <table>
          <tbody>
            {AIDE_MEMOIRE.map((ligne) => (
              <tr key={ligne.syntaxe}>
                <td>
                  <code>{ligne.syntaxe}</code>
                </td>
                <td>{ligne.rendu}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {LECONS.map((item) => (
        <div className={`lecon${ouverte === item.id ? ' ouverte' : ''}`} key={item.id}>
          <button type="button" className="lecon-titre" onClick={() => ouvrir(item.id)} aria-expanded={ouverte === item.id}>
            {item.titre}
          </button>
          {ouverte === item.id ? (
            <div className="lecon-corps">
              <p>{item.texte}</p>
              <pre className="source">{item.exemple}</pre>
              <Apercu source={item.exemple} image={memeAdresse} theme={theme} className="apercu mini" />
              <button type="button" className="primaire" onClick={() => essayer(item.exemple)}>
                Essayer dans l’éditeur
              </button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function ListeDefis({
  reussis,
  enCours,
  commencer,
  remettre,
}: {
  reussis: string[];
  enCours: string | null;
  commencer: (defi: Defi) => void;
  remettre: () => void;
}) {
  return (
    <div className="tiroir-corps">
      <div className="progression">
        <img src="/renards/renard-face.png" alt="" />
        <div>
          <strong>
            {reussis.length} défi{reussis.length > 1 ? 's' : ''} réussi{reussis.length > 1 ? 's' : ''} sur {DEFIS.length}
          </strong>
          <div className="jauge">
            <span style={{ width: `${(reussis.length / DEFIS.length) * 100}%` }} />
          </div>
        </div>
      </div>
      <p className="discret">Reproduire le rendu attendu en écrivant le Markdown, puis « Vérifier ». Le document en cours est mis de côté le temps du défi.</p>
      <ol className="defis">
        {DEFIS.map((item) => (
          <li key={item.id}>
            <button type="button" className={enCours === item.id ? 'actif' : undefined} onClick={() => commencer(item)}>
              <span className={`etat-defi${reussis.includes(item.id) ? ' fait' : ''}`}>{reussis.includes(item.id) ? <IconeCoche /> : null}</span>
              <span>
                <strong>{item.titre}</strong>
                <small>{item.consigne}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {reussis.length ? (
        <button type="button" className="discret lien" onClick={() => void api.confirm('Effacer la progression des défis ?', 'Effacer').then((ok) => ok && remettre())}>
          Effacer la progression
        </button>
      ) : null}
    </div>
  );
}

function Modeles({ utiliser }: { utiliser: (id: string) => void }) {
  return (
    <div className="tiroir-corps">
      <p className="discret">Un modèle ouvre un nouveau document, prêt à compléter.</p>
      {MODELES.map((modele) => (
        <div className="modele" key={modele.id}>
          <div>
            <strong>{modele.titre}</strong>
            <p>{modele.description}</p>
          </div>
          <button type="button" className="primaire" onClick={() => utiliser(modele.id)}>
            Utiliser
          </button>
        </div>
      ))}
    </div>
  );
}
