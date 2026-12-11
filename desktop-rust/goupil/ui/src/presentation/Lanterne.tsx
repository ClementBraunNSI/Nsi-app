// Lanterne, la présentation de Goupil : le document ouvert (fichier, enregistrement, export, impression), le guide, les
// défis et le diaporama. L'édition des diapositives est dans EditeurDiapos.tsx.

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, IN_APP, type Fichier, type FichierLu, type TypeFichier } from '../commun/api';
import { MenuSimple } from '../commun/composants';
import { sansExtension } from '../commun/fichier';
import { IconeAccueil, IconeDefis, IconeEnregistrer, IconeExporter, IconeFermer, IconeGuide, IconeImprimer, IconeLune, IconeNouveau, IconeOuvrir, IconeSoleil } from '../commun/icons';
import { ecrire, lire } from '../commun/stockage';
import { BandeauDefi, ListeDefisGenerique } from '../texte/Parchemin';
import { DEFIS_PRESENTATION, type DefiPresentation } from './defis';
import { Diaporama } from './Diaporama';
import { octetsPresentation, pageImpression } from './document';
import { EditeurDiapos } from './EditeurDiapos';
import { useHistoriquePres } from './historique';
import { presentationVide, titreDiapo, type Presentation } from './modele';

export type DocLanterne = { fichier: Fichier; type: TypeFichier; presentation: Presentation; modifie: boolean };

export const CLE_BROUILLON_PRES = 'goupil.lanterne.brouillon';
const CLE_DEFIS = 'goupil.lanterne.defis';

export function nouvellePresentation(): DocLanterne {
  return { fichier: { chemin: null, nom: 'Présentation.goupil' }, type: 'goupil', presentation: presentationVide(), modifie: false };
}

const CONSEILS = [
  { titre: 'Une idée par diapositive', texte: 'Chaque diapositive porte un titre et une seule idée. Le titre peut être une phrase qui dit l’essentiel : « Le renard s’installe en ville ».' },
  { titre: 'Peu de mots', texte: 'Des mots-clés plutôt que des phrases : 40 mots au plus par diapositive. Le public écoute ce qui est dit, il ne lit pas un texte projeté. Le panneau de droite compte les mots.' },
  { titre: 'Lisible de loin', texte: 'Texte de 28 pixels au moins, et un bon contraste entre le texte et le fond (4,5 au minimum, affiché dans le panneau de droite quand une zone de texte est choisie).' },
  { titre: 'Des images qui parlent', texte: 'Une image, un schéma ou un graphique explique souvent mieux qu’une liste. Penser à citer la source des images trouvées sur Internet.' },
  { titre: 'Les notes pour l’oral', texte: 'Sous chaque diapositive, les notes gardent ce qu’on va dire. Le mode présentateur les affiche avec la diapositive suivante et le temps écoulé.' },
  { titre: 'Un plan, un début, une fin', texte: 'Une diapositive de titre (sujet, noms, date), un plan, des parties annoncées par des diapositives « Section », une conclusion et les sources.' },
];

const RACCOURCIS: Array<[string, string]> = [
  ['F5 / Maj+F5', 'Présenter depuis le début / depuis cette diapositive'],
  ['Double clic, Entrée', 'Écrire dans une zone de texte'],
  ['Échap', 'Sortir de l’écriture, ou du diaporama'],
  ['Flèches (Maj : ×10)', 'Déplacer l’élément choisi'],
  ['Suppr', 'Supprimer l’élément choisi'],
  ['Ctrl+D', 'Dupliquer l’élément (ou la diapositive)'],
  ['Ctrl+C / Ctrl+V', 'Copier-coller un élément ; coller une image'],
  ['Page suivante / précédente', 'Changer de diapositive'],
  ['B (diaporama)', 'Écran noir'],
];

type DefiEnCours = { id: string; verdict: string | null | 'ok'; indice: boolean; cle: number };
type Props = {
  depart: DocLanterne;
  theme: 'clair' | 'sombre';
  changerTheme: () => void;
  montrer: (texte: string, erreur?: boolean) => void;
  accueil: () => void;
  ouvrir: (lu: FichierLu) => void;
  nouveau: () => void;
  signalerModifie: (modifie: boolean) => void;
};

export function Lanterne({ depart, theme, changerTheme, montrer, accueil, ouvrir, nouveau, signalerModifie }: Props) {
  const doc = useHistoriquePres(() => depart.presentation);
  const defiH = useHistoriquePres(() => presentationVide());
  const [fichier, setFichier] = useState(depart.fichier);
  const [type, setType] = useState(depart.type);
  const [enregistre, setEnregistre] = useState<Presentation | null>(depart.modifie ? null : depart.presentation);
  const present = doc.etat.present;
  const modifie = present !== enregistre;
  const [courante, setCourante] = useState(0);
  const [couranteDefi, setCouranteDefi] = useState(0);
  const [diaporama, setDiaporama] = useState<{ depuis: number; presentateur: boolean } | null>(null);
  const [defi, setDefi] = useState<DefiEnCours | null>(null);
  const [reussis, setReussis] = useState<string[]>(() => lire<string[]>(CLE_DEFIS, []));
  const [tiroir, setTiroir] = useState<'guide' | 'defis' | null>(null);
  const [menuExport, setMenuExport] = useState(false);
  const defiCourant = defi ? (DEFIS_PRESENTATION.find((d) => d.id === defi.id) ?? null) : null;
  const affichee = defi ? defiH.etat.present : present;

  useEffect(() => api.etat(`${defiCourant ? `Défi : ${defiCourant.titre}` : `${fichier.nom}${modifie ? ' •' : ''}`} — Lanterne`, modifie), [fichier.nom, modifie, defiCourant]);
  useEffect(() => signalerModifie(modifie), [modifie, signalerModifie]);
  useEffect(() => ecrire(CLE_DEFIS, reussis), [reussis]);
  const ecrireBrouillon = useRef(() => {});
  ecrireBrouillon.current = () => ecrire(CLE_BROUILLON_PRES, { fichier, type, presentation: present, modifie } satisfies DocLanterne);
  useEffect(() => {
    const minuterie = window.setTimeout(() => ecrireBrouillon.current(), 800);
    return () => window.clearTimeout(minuterie);
  }, [fichier, type, present, modifie]);
  const quitter = () => {
    ecrireBrouillon.current();
    accueil();
  };

  const modifieRef = useRef(modifie);
  modifieRef.current = modifie;
  const confirmerPerte = useCallback(
    async () => !modifieRef.current || api.confirmer('La présentation en cours n’est pas enregistrée. Continuer sans l’enregistrer ?', 'Continuer sans enregistrer'),
    [],
  );

  const titre = () => titreDiapo(affichee.diapos[0]) || sansExtension(fichier.nom);

  const enregistrer = async (sous = false): Promise<boolean> => {
    if (defi) return false;
    const cible: TypeFichier = type === 'pptx' ? 'pptx' : 'goupil';
    const nom = cible === type ? fichier.nom : `${sansExtension(fichier.nom)}.goupil`;
    let chemin = sous || cible !== type ? null : fichier.chemin;
    const aEcrire = present;
    const { octets, avertissements } = octetsPresentation(aEcrire, cible, titre());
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
      setEnregistre(aEcrire);
      const debut = IN_APP ? `Enregistré : ${resultat.nom}.` : 'Présentation téléchargée.';
      montrer(avertissements.length ? `${debut} ${avertissements.join(' ')}` : debut);
      return true;
    } catch (erreur) {
      montrer(String(erreur), true);
      return false;
    }
  };

  const nomBase = () => (defiCourant ? `defi-${defiCourant.id}` : sansExtension(fichier.nom));

  const exporterPptx = async () => {
    const { octets, avertissements } = octetsPresentation(affichee, 'pptx', titre());
    try {
      const resultat = await api.enregistrer(octets, `${nomBase()}.pptx`, 'pptx', null);
      if (resultat) montrer(`${IN_APP ? `Exporté : ${resultat.nom}.` : 'Fichier téléchargé.'}${avertissements.length ? ` ${avertissements.join(' ')}` : ''}`);
    } catch (erreur) {
      montrer(String(erreur), true);
    }
  };

  const imprimer = async (notes: boolean) => {
    try {
      await api.imprimer(nomBase(), pageImpression(affichee, titre(), notes));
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

  const commencerDefi = (d: DefiPresentation) => {
    defiH.remplacer(d.depart());
    setCouranteDefi(0);
    setDefi((avant) => ({ id: d.id, verdict: null, indice: false, cle: (avant?.cle ?? 0) + 1 }));
    setTiroir(null);
  };
  const verifierDefi = () => {
    if (!defi || !defiCourant) return;
    let resultat: string | null;
    try {
      resultat = defiCourant.verifier(defiH.etat.present);
    } catch (erreur) {
      resultat = `Vérification impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}`;
    }
    setDefi({ ...defi, verdict: resultat ?? 'ok' });
    if (resultat === null) setReussis((avant) => (avant.includes(defi.id) ? avant : [...avant, defi.id]));
  };
  const presentDefi = defiH.etat.present;
  useEffect(() => setDefi((d) => (d && d.verdict !== null ? { ...d, verdict: null } : d)), [presentDefi]);
  const defiSuivant = () => {
    const index = DEFIS_PRESENTATION.findIndex((d) => d.id === defi?.id);
    const suivant = DEFIS_PRESENTATION.slice(index + 1).find((d) => !reussis.includes(d.id)) ?? DEFIS_PRESENTATION[index + 1];
    if (suivant) commencerDefi(suivant);
    else {
      setDefi(null);
      montrer('Tous les défis de Lanterne sont terminés. Bravo !');
    }
  };

  const raccourcis = { enregistrer, choisirEtOuvrir, imprimer, nouveau: async () => (await confirmerPerte()) && nouveau() };
  const raccourcisRef = useRef(raccourcis);
  raccourcisRef.current = raccourcis;
  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || diaporama) return;
      const cle = event.key.toLowerCase();
      const r = raccourcisRef.current;
      if (cle === 's') void r.enregistrer(event.shiftKey);
      else if (cle === 'o') void r.choisirEtOuvrir();
      else if (cle === 'p') void r.imprimer(false);
      else if (cle === 'n') void r.nouveau();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [diaporama]);

  const finDiaporama = useCallback(
    (derniere: number) => {
      setDiaporama(null);
      if (defi) setCouranteDefi(derniere);
      else setCourante(derniere);
    },
    [defi],
  );

  if (diaporama) return <Diaporama pres={affichee} depart={diaporama.depuis} presentateur={diaporama.presentateur} fin={finDiaporama} />;

  const indexDefi = defiCourant ? DEFIS_PRESENTATION.indexOf(defiCourant) : -1;
  const basculerTiroir = (cible: 'guide' | 'defis') => setTiroir((avant) => (avant === cible ? null : cible));
  const presenter = (depuis: number, presentateur: boolean) => setDiaporama({ depuis, presentateur });

  return (
    <div className="app module-lanterne">
      <header className="barre">
        <button type="button" className="marque" onClick={quitter} title="Accueil de Goupil">
          <img src="/goupil.png" alt="" />
          <div>
            <strong>Lanterne</strong>
            <span>Présentation · Goupil</span>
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
          <button type="button" onClick={() => void raccourcis.nouveau()} title="Nouvelle présentation (Ctrl+N)">
            <IconeNouveau /> Nouveau
          </button>
          <button type="button" onClick={() => void choisirEtOuvrir()} title="Ouvrir une présentation .goupil ou .pptx (Ctrl+O)">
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
                <button type="button" onClick={() => void exporterPptx()}>
                  <strong>Présentation PowerPoint (.pptx)</strong>
                  <span>S’ouvre avec PowerPoint, LibreOffice, Google Slides</span>
                </button>
                <button type="button" onClick={() => void imprimer(false)}>
                  <strong>
                    <IconeImprimer /> Imprimer ou PDF
                  </strong>
                  <span>Une diapositive par page (Ctrl+P)</span>
                </button>
                <button type="button" onClick={() => void imprimer(true)}>
                  <strong>Imprimer avec les notes</strong>
                  <span>Pour répéter l’oral</span>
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
          <button type="button" className={tiroir === 'guide' ? 'actif' : undefined} onClick={() => basculerTiroir('guide')}>
            <IconeGuide /> Guide
          </button>
          <button type="button" className={tiroir === 'defis' ? 'actif' : undefined} onClick={() => basculerTiroir('defis')}>
            <IconeDefis /> Défis <span className="compteur">{reussis.length}/{DEFIS_PRESENTATION.length}</span>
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
          total={DEFIS_PRESENTATION.length}
          verifier={verifierDefi}
          indice={() => setDefi({ ...defi, indice: !defi.indice })}
          recommencer={() => commencerDefi(defiCourant)}
          suivant={defiSuivant}
          quitter={() => setDefi(null)}
        />
      ) : null}

      <main className="plan-module">
        {tiroir ? (
          <aside className="tiroir" aria-label={tiroir === 'guide' ? 'Guide' : 'Défis'}>
            <div className="tiroir-tete">
              <h2>{tiroir === 'guide' ? 'Guide de la présentation' : 'Défis de la présentation'}</h2>
              <button type="button" className="icone" onClick={() => setTiroir(null)} aria-label="Fermer">
                <IconeFermer />
              </button>
            </div>
            {tiroir === 'guide' ? (
              <div className="tiroir-corps">
                <h3 className="partie">Une bonne présentation</h3>
                {CONSEILS.map((c) => (
                  <div className="conseil" key={c.titre}>
                    <strong>{c.titre}</strong>
                    <p>{c.texte}</p>
                  </div>
                ))}
                <h3 className="partie">Raccourcis du clavier</h3>
                <table className="raccourcis">
                  <tbody>
                    {RACCOURCIS.map(([t, r]) => (
                      <tr key={t}>
                        <td>
                          <kbd>{t}</kbd>
                        </td>
                        <td>{r}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <ListeDefisGenerique defis={DEFIS_PRESENTATION} reussis={reussis} enCours={defi?.id ?? null} commencer={commencerDefi} remettre={() => setReussis([])} />
            )}
          </aside>
        ) : null}
        {defi ? (
          <EditeurDiapos key={`defi-${defi.cle}`} historique={defiH} courante={couranteDefi} setCourante={setCouranteDefi} montrer={montrer} presenter={presenter} />
        ) : (
          <EditeurDiapos key="document" historique={doc} courante={courante} setCourante={setCourante} montrer={montrer} presenter={presenter} />
        )}
      </main>
    </div>
  );
}
