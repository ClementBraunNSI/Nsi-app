// Parchemin, le traitement de texte de Goupil : le document ouvert (fichier, enregistrement, export, impression), le
// plan, le guide et les défis. L'éditeur lui-même est dans EditeurTexte.tsx.

import type { Editor, JSONContent } from '@tiptap/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, IN_APP, type Fichier, type FichierLu, type TypeFichier } from '../commun/api';
import { MenuSimple } from '../commun/composants';
import { sansExtension } from '../commun/fichier';
import {
  IconeAccueil,
  IconeCoche,
  IconeDefis,
  IconeEnregistrer,
  IconeExporter,
  IconeFermer,
  IconeGuide,
  IconeImprimer,
  IconeIndice,
  IconeLune,
  IconeNouveau,
  IconeOuvrir,
  IconeRecommencer,
  IconeSoleil,
} from '../commun/icons';
import { docVide } from '../commun/riche';
import { ecrire, lire } from '../commun/stockage';
import { DEFIS_TEXTE, type DefiTexte } from './defis';
import { octetsTexte, pageWeb } from './document';
import { EditeurTexte } from './EditeurTexte';
import { NOTIONS_TEXTE, RACCOURCIS_TEXTE } from './guide';

export type DocParchemin = { fichier: Fichier; type: TypeFichier; doc: JSONContent; modifie: boolean };

export const CLE_BROUILLON_TEXTE = 'goupil.parchemin.brouillon';
const CLE_DEFIS = 'goupil.parchemin.defis';

export function nouveauTexte(): DocParchemin {
  return { fichier: { chemin: null, nom: 'Document.goupil' }, type: 'goupil', doc: docVide(), modifie: false };
}

type DefiEnCours = { id: string; verdict: string | null | 'ok'; indice: boolean; cle: number };
type Props = {
  depart: DocParchemin;
  theme: 'clair' | 'sombre';
  changerTheme: () => void;
  montrer: (texte: string, erreur?: boolean) => void;
  accueil: () => void;
  ouvrir: (lu: FichierLu) => void;
  nouveau: () => void;
  signalerModifie: (modifie: boolean) => void;
};

type Titre = { niveau: number; texte: string; pos: number };

function titresAvecPosition(editeur: Editor): Titre[] {
  const titres: Titre[] = [];
  editeur.state.doc.descendants((n, pos) => {
    if (n.type.name === 'heading' && n.textContent.trim()) titres.push({ niveau: n.attrs.level, texte: n.textContent, pos });
    return n.type.name !== 'heading';
  });
  return titres;
}

export function Parchemin({ depart, theme, changerTheme, montrer, accueil, ouvrir, nouveau, signalerModifie }: Props) {
  const editeur = useRef<Editor | null>(null);
  const editeurDefi = useRef<Editor | null>(null);
  const [fichier, setFichier] = useState(depart.fichier);
  const [type, setType] = useState(depart.type);
  const [version, setVersion] = useState(0);
  const [versionEnregistree, setVersionEnregistree] = useState(depart.modifie ? -1 : 0);
  const modifie = version !== versionEnregistree;
  const [compte, setCompte] = useState({ mots: 0, caracteres: 0 });
  const [titres, setTitres] = useState<Titre[]>([]);

  const [defi, setDefi] = useState<DefiEnCours | null>(null);
  const [reussis, setReussis] = useState<string[]>(() => lire<string[]>(CLE_DEFIS, []));
  const [tiroir, setTiroir] = useState<'plan' | 'guide' | 'defis' | null>(null);
  const [menuExport, setMenuExport] = useState(false);
  const defiCourant = defi ? (DEFIS_TEXTE.find((d) => d.id === defi.id) ?? null) : null;

  useEffect(() => api.etat(`${defiCourant ? `Défi : ${defiCourant.titre}` : `${fichier.nom}${modifie ? ' •' : ''}`} — Parchemin`, modifie), [fichier.nom, modifie, defiCourant]);
  useEffect(() => signalerModifie(modifie), [modifie, signalerModifie]);
  useEffect(() => ecrire(CLE_DEFIS, reussis), [reussis]);

  const suivre = useCallback((e: Editor) => {
    const stockage = e.storage as { characterCount?: { words: () => number; characters: () => number } };
    setCompte({ mots: stockage.characterCount?.words() ?? 0, caracteres: stockage.characterCount?.characters() ?? 0 });
    setTitres(titresAvecPosition(e));
  }, []);

  // Brouillon gardé dans l'application : rien n'est perdu si la fenêtre se ferme.
  const ecrireBrouillon = useRef(() => {});
  ecrireBrouillon.current = () => {
    if (editeur.current && !editeur.current.isDestroyed) ecrire(CLE_BROUILLON_TEXTE, { fichier, type, doc: editeur.current.getJSON(), modifie } satisfies DocParchemin);
  };
  useEffect(() => {
    const minuterie = window.setTimeout(() => ecrireBrouillon.current(), 800);
    return () => window.clearTimeout(minuterie);
  }, [fichier, type, version, modifie]);
  const quitter = () => {
    ecrireBrouillon.current();
    accueil();
  };

  const modifieRef = useRef(modifie);
  modifieRef.current = modifie;
  const confirmerPerte = useCallback(
    async () => !modifieRef.current || api.confirmer('Le document en cours n’est pas enregistré. Continuer sans l’enregistrer ?', 'Continuer sans enregistrer'),
    [],
  );

  const titreDocument = () => titres[0]?.texte ?? sansExtension(fichier.nom);

  const enregistrer = async (sous = false): Promise<boolean> => {
    if (defi || !editeur.current) return false;
    // Markdown et texte ne gardent pas la mise en forme : le document s'enregistre en .goupil.
    const cible: TypeFichier = type === 'docx' ? 'docx' : 'goupil';
    const nom = cible === type ? fichier.nom : `${sansExtension(fichier.nom)}.goupil`;
    let chemin = sous || cible !== type ? null : fichier.chemin;
    const versionCourante = version;
    const { octets, avertissements } = octetsTexte(editeur.current.getJSON(), cible, titreDocument());
    try {
      let resultat: Fichier | null;
      try {
        resultat = await api.enregistrer(octets, nom, cible, chemin);
      } catch (erreur) {
        if (!chemin || !/pas été choisi/.test(String(erreur))) throw erreur;
        chemin = null;
        resultat = await api.enregistrer(octets, nom, cible, null);
      }
      if (!resultat) return false;
      setFichier(resultat);
      setType(cible);
      setVersionEnregistree(versionCourante);
      const debut = IN_APP ? `Enregistré : ${resultat.nom}.` : 'Document téléchargé.';
      montrer(avertissements.length ? `${debut} ${avertissements.join(' ')}` : debut);
      return true;
    } catch (erreur) {
      montrer(String(erreur), true);
      return false;
    }
  };

  const docAffiche = () => (defi ? editeurDefi.current : editeur.current)?.getJSON() ?? docVide();
  const nomBase = () => (defiCourant ? `defi-${defiCourant.id}` : sansExtension(fichier.nom));

  const exporter = async (format: 'docx' | 'md' | 'html') => {
    const { octets, avertissements } = octetsTexte(docAffiche(), format, titreDocument());
    try {
      const resultat = await api.enregistrer(octets, `${nomBase()}.${format}`, format, null);
      if (resultat) montrer(`${IN_APP ? `Exporté : ${resultat.nom}.` : 'Fichier téléchargé.'}${avertissements.length ? ` ${avertissements.join(' ')}` : ''}`);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const imprimer = async () => {
    try {
      await api.imprimer(nomBase(), pageWeb(docAffiche(), titreDocument(), true));
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const choisirEtOuvrir = async () => {
    if (!(await confirmerPerte())) return;
    try {
      const lu = await api.ouvrir();
      if (lu) ouvrir(lu);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const commencerDefi = (d: DefiTexte) => {
    setDefi((avant) => ({ id: d.id, verdict: null, indice: false, cle: (avant?.cle ?? 0) + 1 }));
    setTiroir(null);
  };

  const verifierDefi = () => {
    if (!defi || !defiCourant || !editeurDefi.current) return;
    let resultat: string | null;
    try {
      resultat = defiCourant.verifier(editeurDefi.current.getJSON());
    } catch (erreur) {
      resultat = `Vérification impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}`;
    }
    setDefi({ ...defi, verdict: resultat ?? 'ok' });
    if (resultat === null) setReussis((avant) => (avant.includes(defi.id) ? avant : [...avant, defi.id]));
  };

  const defiSuivant = () => {
    const index = DEFIS_TEXTE.findIndex((d) => d.id === defi?.id);
    const suivant = DEFIS_TEXTE.slice(index + 1).find((d) => !reussis.includes(d.id)) ?? DEFIS_TEXTE[index + 1];
    if (suivant) commencerDefi(suivant);
    else {
      setDefi(null);
      montrer('Tous les défis de Parchemin sont terminés. Bravo !');
    }
  };

  const raccourcis = { enregistrer, choisirEtOuvrir, imprimer, nouveau: async () => (await confirmerPerte()) && nouveau() };
  const raccourcisRef = useRef(raccourcis);
  raccourcisRef.current = raccourcis;
  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const cle = event.key.toLowerCase();
      const r = raccourcisRef.current;
      if (cle === 's') void r.enregistrer(event.shiftKey);
      else if (cle === 'o') void r.choisirEtOuvrir();
      else if (cle === 'p') void r.imprimer();
      else if (cle === 'n') void r.nouveau();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, []);

  const allerAuTitre = (t: Titre) => {
    const e = editeur.current;
    if (!e) return;
    e.chain().focus().setTextSelection(t.pos + 1).scrollIntoView().run();
    e.view.domAtPos(t.pos + 1).node.parentElement?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const indexDefi = defiCourant ? DEFIS_TEXTE.indexOf(defiCourant) : -1;
  const basculerTiroir = (cible: 'plan' | 'guide' | 'defis') => setTiroir((avant) => (avant === cible ? null : cible));
  const pages = Math.max(1, Math.ceil(compte.mots / 450));

  return (
    <div className="app module-parchemin">
      <header className="barre">
        <button type="button" className="marque" onClick={quitter} title="Accueil de Goupil">
          <img src="/goupil.png" alt="" />
          <div>
            <strong>Parchemin</strong>
            <span>Texte · Goupil</span>
          </div>
        </button>
        <div className="fichier" title={fichier.chemin ?? undefined}>
          {defiCourant ? (
            <>Défi : {defiCourant.titre}</>
          ) : (
            <>
              {fichier.nom}
              {modifie ? <span className="pastille" aria-label="modifications non enregistrées" /> : null}
            </>
          )}
        </div>
        <div className="groupe">
          <button type="button" className="icone" onClick={quitter} title="Accueil de Goupil" aria-label="Accueil">
            <IconeAccueil />
          </button>
          <button type="button" onClick={() => void raccourcis.nouveau()} title="Nouveau document (Ctrl+N)">
            <IconeNouveau /> Nouveau
          </button>
          <button type="button" onClick={() => void choisirEtOuvrir()} title="Ouvrir un document .goupil, .docx, .md ou .txt (Ctrl+O)">
            <IconeOuvrir /> Ouvrir
          </button>
          <button type="button" onClick={() => void enregistrer()} disabled={Boolean(defi)} title="Enregistrer (Ctrl+S) ; Enregistrer sous : Ctrl+Maj+S">
            <IconeEnregistrer /> Enregistrer
          </button>
          <div className="ancre-menu">
            <button type="button" className={menuExport ? 'actif' : undefined} onClick={() => setMenuExport((x) => !x)} aria-expanded={menuExport}>
              <IconeExporter /> Exporter
            </button>
            {menuExport ? (
              <MenuSimple fermer={() => setMenuExport(false)}>
                <button type="button" onClick={() => void exporter('docx')}>
                  <strong>Document Word (.docx)</strong>
                  <span>S’ouvre avec Word, LibreOffice, Google Docs</span>
                </button>
                <button type="button" onClick={() => void imprimer()}>
                  <strong>
                    <IconeImprimer /> Imprimer ou PDF
                  </strong>
                  <span>Le document en pages A4 (Ctrl+P)</span>
                </button>
                <button type="button" onClick={() => void exporter('md')}>
                  <strong>Markdown (.md)</strong>
                  <span>Texte et structure, pour Plume ou un site</span>
                </button>
                <button type="button" onClick={() => void exporter('html')}>
                  <strong>Page web (.html)</strong>
                  <span>Le document dans un navigateur</span>
                </button>
                <button type="button" onClick={() => void enregistrer(true)} disabled={Boolean(defi)}>
                  <strong>Enregistrer sous…</strong>
                  <span>Un autre nom ou un autre dossier</span>
                </button>
              </MenuSimple>
            ) : null}
          </div>
        </div>
        <div className="groupe apprendre">
          <button type="button" className={tiroir === 'plan' ? 'actif' : undefined} onClick={() => basculerTiroir('plan')} disabled={Boolean(defi)} title="Plan du document : ses titres">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M8 12h12M12 18h8" />
            </svg>{' '}
            Plan
          </button>
          <button type="button" className={tiroir === 'guide' ? 'actif' : undefined} onClick={() => basculerTiroir('guide')}>
            <IconeGuide /> Guide
          </button>
          <button type="button" className={tiroir === 'defis' ? 'actif' : undefined} onClick={() => basculerTiroir('defis')}>
            <IconeDefis /> Défis <span className="compteur">{reussis.length}/{DEFIS_TEXTE.length}</span>
          </button>
        </div>
        <button type="button" className="icone" onClick={changerTheme} title={theme === 'clair' ? 'Thème sombre' : 'Thème clair'} aria-label="Changer de thème">
          {theme === 'clair' ? <IconeLune /> : <IconeSoleil />}
        </button>
      </header>

      {defi && defiCourant ? (
        <BandeauDefi
          defi={defi}
          courant={defiCourant}
          index={indexDefi}
          total={DEFIS_TEXTE.length}
          verifier={verifierDefi}
          indice={() => setDefi({ ...defi, indice: !defi.indice })}
          recommencer={() => commencerDefi(defiCourant)}
          suivant={defiSuivant}
          quitter={() => setDefi(null)}
        />
      ) : null}

      <main className="plan-module">
        {tiroir ? (
          <aside className="tiroir" aria-label={tiroir === 'plan' ? 'Plan' : tiroir === 'guide' ? 'Guide' : 'Défis'}>
            <div className="tiroir-tete">
              <h2>{tiroir === 'plan' ? 'Plan du document' : tiroir === 'guide' ? 'Guide du traitement de texte' : 'Défis du traitement de texte'}</h2>
              <button type="button" className="icone" onClick={() => setTiroir(null)} aria-label="Fermer">
                <IconeFermer />
              </button>
            </div>
            {tiroir === 'plan' ? (
              <div className="tiroir-corps">
                {titres.length ? (
                  <ul className="plan-titres">
                    {titres.map((t) => (
                      <li key={t.pos} className={`niveau-${t.niveau}`}>
                        <button type="button" onClick={() => allerAuTitre(t)}>
                          {t.texte}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="discret">Le plan montre les titres du document. Choisir « Titre 1 », « Titre 2 » ou « Titre 3 » dans la liste des styles pour en créer.</p>
                )}
              </div>
            ) : tiroir === 'guide' ? (
              <GuideTexte />
            ) : (
              <ListeDefisTexte reussis={reussis} enCours={defi?.id ?? null} commencer={commencerDefi} remettre={() => setReussis([])} />
            )}
          </aside>
        ) : null}
        <div className="zone-texte">
          <EditeurTexte
            contenu={depart.doc}
            visible={!defi}
            montrer={montrer}
            onPret={(e) => {
              editeur.current = e;
              suivre(e);
            }}
            onChange={(e) => {
              setVersion((v) => v + 1);
              suivre(e);
            }}
          />
          {defi && defiCourant ? (
            <EditeurTexte
              key={`defi-${defi.cle}`}
              contenu={defiCourant.depart()}
              visible
              montrer={montrer}
              onPret={(e) => {
                editeurDefi.current = e;
              }}
              onChange={() => setDefi((d) => (d && d.verdict !== null ? { ...d, verdict: null } : d))}
            />
          ) : null}
          {!defi ? (
            <footer className="pied-texte">
              <span>
                {compte.mots} mot{compte.mots > 1 ? 's' : ''} · {compte.caracteres} caractère{compte.caracteres > 1 ? 's' : ''} · environ {pages} page{pages > 1 ? 's' : ''}
              </span>
              <span>{modifie ? 'Modifications non enregistrées' : fichier.chemin ? 'Enregistré' : 'Nouveau document'}</span>
            </footer>
          ) : null}
        </div>
      </main>
    </div>
  );
}

/** Bandeau d'un défi en cours, commun aux modules (même apparence que dans Boulier). */
export function BandeauDefi({
  defi,
  courant,
  index,
  total,
  verifier,
  indice,
  recommencer,
  suivant,
  quitter,
}: {
  defi: { verdict: string | null | 'ok'; indice: boolean };
  courant: { notion: string; consigne: string; indice: string };
  index: number;
  total: number;
  verifier: () => void;
  indice: () => void;
  recommencer: () => void;
  suivant: () => void;
  quitter: () => void;
}) {
  return (
    <div className="defi-bandeau">
      <div className="defi-texte">
        <div className="surtitre">
          Défi {index + 1} sur {total} · {courant.notion}
        </div>
        <p>{courant.consigne}</p>
        {defi.indice ? <p className="indice">Indice : {courant.indice}</p> : null}
        {defi.verdict === 'ok' ? (
          <div className="verdict reussi">
            <img src="/renards/renard-saut.png" alt="" />
            <span>Défi réussi !</span>
            <button type="button" className="primaire" onClick={suivant}>
              Défi suivant
            </button>
          </div>
        ) : defi.verdict ? (
          <div className="verdict rate" role="alert">
            {defi.verdict}
          </div>
        ) : null}
      </div>
      <div className="defi-actions">
        <button type="button" className="primaire" onClick={verifier}>
          Vérifier
        </button>
        <button type="button" onClick={indice}>
          <IconeIndice /> {defi.indice ? 'Masquer l’indice' : 'Indice'}
        </button>
        <button type="button" onClick={recommencer} title="Repartir du départ">
          <IconeRecommencer /> Recommencer
        </button>
        <button type="button" className="discret" onClick={quitter}>
          Quitter le défi
        </button>
      </div>
    </div>
  );
}

function GuideTexte() {
  const [ouverte, setOuverte] = useState<string | null>(NOTIONS_TEXTE[0].titre);
  return (
    <div className="tiroir-corps">
      <h3 className="partie">Les notions</h3>
      {NOTIONS_TEXTE.map((n) => (
        <div className={`lecon${ouverte === n.titre ? ' ouverte' : ''}`} key={n.titre}>
          <button type="button" className="lecon-titre" onClick={() => setOuverte((a) => (a === n.titre ? null : n.titre))} aria-expanded={ouverte === n.titre}>
            {n.titre}
          </button>
          {ouverte === n.titre ? (
            <div className="lecon-corps">
              <p>{n.texte}</p>
            </div>
          ) : null}
        </div>
      ))}
      <h3 className="partie">Raccourcis du clavier</h3>
      <table className="raccourcis">
        <tbody>
          {RACCOURCIS_TEXTE.map(([touches, role]) => (
            <tr key={touches}>
              <td>
                <kbd>{touches}</kbd>
              </td>
              <td>{role}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ListeDefisGenerique<D extends { id: string; titre: string; notion: string; consigne: string }>({
  defis,
  reussis,
  enCours,
  commencer,
  remettre,
}: {
  defis: D[];
  reussis: string[];
  enCours: string | null;
  commencer: (d: D) => void;
  remettre: () => void;
}) {
  return (
    <div className="tiroir-corps">
      <div className="progression">
        <img src="/renards/renard-face.png" alt="" />
        <div>
          <strong>
            {reussis.length} défi{reussis.length > 1 ? 's' : ''} réussi{reussis.length > 1 ? 's' : ''} sur {defis.length}
          </strong>
          <div className="jauge">
            <span style={{ width: `${(reussis.length / defis.length) * 100}%` }} />
          </div>
        </div>
      </div>
      <p className="discret">Chaque défi ouvre son propre document. Le document en cours est mis de côté, et revient en quittant le défi.</p>
      <ol className="defis">
        {defis.map((d) => (
          <li key={d.id}>
            <button type="button" className={enCours === d.id ? 'actif' : undefined} onClick={() => commencer(d)}>
              <span className={`etat-defi${reussis.includes(d.id) ? ' fait' : ''}`}>{reussis.includes(d.id) ? <IconeCoche /> : null}</span>
              <span>
                <strong>
                  {d.titre} <span className="genre">{d.notion}</span>
                </strong>
                <small>{d.consigne}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {reussis.length ? (
        <button type="button" className="discret lien" onClick={() => void api.confirmer('Effacer la progression des défis ?', 'Effacer').then((ok) => ok && remettre())}>
          Effacer la progression
        </button>
      ) : null}
    </div>
  );
}

function ListeDefisTexte(props: { reussis: string[]; enCours: string | null; commencer: (d: DefiTexte) => void; remettre: () => void }) {
  return <ListeDefisGenerique defis={DEFIS_TEXTE} {...props} />;
}
