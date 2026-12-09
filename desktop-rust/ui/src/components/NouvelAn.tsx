// New Year Advent of Code : onglet temporaire (fin novembre à mi-janvier), animé, contrairement aux parcours.
// Un problème par jour du 1er au 31 décembre, en version Première ou Terminale. « Exécuter » lance le code dans le
// Python de l'application ; « Vérifier » passe par le serveur, qui teste les fonctions sur les données personnelles
// de l'élève (la réponse attendue ne quitte jamais le serveur), comme la page /nouvel-an du site.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, errorMessage, siteImage, type NyaocDay, type NyaocEdition, type NyaocNiveau, type RunReport, type ServerCheck } from '../api';
import { renderMarkdown } from '../markdown';
import { ConsolePanel, linesFromReport, useLiveRun } from '../liveRun';
import { IconBack, IconCheck, IconLock, IconPlay, IconStop } from '../icons';
import { CodeEditor } from './CodeEditor';

const NIVEAUX: { id: NyaocNiveau; label: string }[] = [
  { id: 'premiere', label: 'Première' },
  { id: 'terminale', label: 'Terminale' },
];
const CLE_NIVEAU = 'nouvel-an-niveau';
const brouillon = (annee: number, niveau: NyaocNiveau, jour: number) => `nouvel-an-${annee}-${niveau}-${jour}`;

/** Période de l'onglet, la même que le bandeau du site : du 25 novembre au 15 janvier. */
export function nyaocVisible(now = new Date()): boolean {
  const mois = now.getMonth();
  const jour = now.getDate();
  return (mois === 10 && jour >= 25) || mois === 11 || (mois === 0 && jour <= 15);
}

/** Série de jours résolus d'affilée, en remontant depuis le dernier jour ouvert. */
function serie(days: NyaocDay[]): number {
  let total = 0;
  for (const day of [...days].sort((a, b) => b.day - a.day)) {
    if (!day.mine?.solvedAt) break;
    total += 1;
  }
  return total;
}

/** Ciel étoilé animé : étoiles qui scintillent et étoile filante, dessinées en CSS (aucune image). */
function Ciel() {
  const etoiles = useMemo(
    () =>
      Array.from({ length: 70 }, (_, index) => ({
        left: (index * 37.7) % 100,
        top: (index * 61.3) % 100,
        taille: 1 + ((index * 7) % 3),
        delai: (index * 0.37) % 4,
      })),
    [],
  );
  return (
    <div className="ny-ciel" aria-hidden>
      {etoiles.map((etoile, index) => (
        <span
          key={index}
          className="ny-etoile"
          style={{ left: `${etoile.left}%`, top: `${etoile.top}%`, width: etoile.taille, height: etoile.taille, animationDelay: `${etoile.delai}s` }}
        />
      ))}
      <span className="ny-filante" />
      <span className="ny-filante ny-filante-2" />
    </div>
  );
}

/** Renard astronaute animé (vidéo en boucle faite avec ElevenLabs) ; l'image flotte si la vidéo manque. */
function Astronaute({ petit = false }: { petit?: boolean }) {
  const [video, setVideo] = useState(true);
  const [image, setImage] = useState(true);
  // Ni vidéo ni image (fichier introuvable) : pas de cadre vide.
  if (!image) return null;
  return (
    <div className={`ny-astronaute${petit ? ' petit' : ''}`}>
      {video ? (
        // Boucle de 10 s (aller puis retour de la vidéo ElevenLabs) : WebM d'abord (WebKitGTK sous Linux), MP4 ensuite.
        <video poster="/nouvel-an/renard-astronaute-affiche.jpg" autoPlay muted loop playsInline>
          <source src="/nouvel-an/renard-astronaute.webm" type="video/webm" />
          <source src="/nouvel-an/renard-astronaute.mp4" type="video/mp4" onError={() => setVideo(false)} />
        </video>
      ) : (
        <img src="/nouvel-an/renard-astronaute.png" alt="" onError={() => setImage(false)} />
      )}
    </div>
  );
}

/** Pluie d'étoiles quand un jour est résolu. */
function Celebration() {
  return (
    <div className="ny-celebration" aria-hidden>
      {Array.from({ length: 24 }, (_, index) => (
        <span key={index} style={{ ['--angle' as string]: `${index * 15}deg`, animationDelay: `${(index % 6) * 30}ms` }}>
          ✦
        </span>
      ))}
    </div>
  );
}

type Props = { site: string; fontSize: number; initialDay?: number | null };

export function NouvelAn({ site, fontSize, initialDay = null }: Props) {
  const [niveau, setNiveau] = useState<NyaocNiveau>(() => (localStorage.getItem(CLE_NIVEAU) === 'terminale' ? 'terminale' : 'premiere'));
  const [edition, setEdition] = useState<NyaocEdition | null | undefined>(undefined);
  const [erreur, setErreur] = useState<string | null>(null);
  const [jour, setJour] = useState<number | null>(initialDay);

  const charger = useCallback(async () => {
    setErreur(null);
    try {
      setEdition((await api.nyaocDays(niveau)).edition);
    } catch (error) {
      setErreur(errorMessage(error));
      setEdition(null);
    }
  }, [niveau]);

  useEffect(() => {
    localStorage.setItem(CLE_NIVEAU, niveau);
    setEdition(undefined);
    void charger();
  }, [niveau, charger]);

  if (edition && jour !== null) {
    const ouvert = edition.days.find((item) => item.day === jour);
    if (ouvert) {
      return (
        <Jour
          key={`${niveau}-${jour}`}
          edition={edition}
          niveau={niveau}
          day={ouvert}
          site={site}
          fontSize={fontSize}
          onBack={() => {
            setJour(null);
            void charger();
          }}
          onSolved={() => void charger()}
        />
      );
    }
  }

  const ouverts = new Map((edition?.days ?? []).map((item) => [item.day, item]));
  const dernier = Math.max(0, ...(edition?.days ?? []).map((item) => item.day));
  const resolus = (edition?.days ?? []).filter((item) => item.mine?.solvedAt).length;

  return (
    <div className="ny fade-in">
      <section className="ny-hero">
        <Ciel />
        <div className="ny-hero-texte">
          <span className="ny-kicker">New Year Advent of Code{edition ? ` · ${edition.year}` : ''}</span>
          <h1>{edition?.title ?? 'Nouvel an du code'}</h1>
          {edition?.intro ? <p>{edition.intro}</p> : null}
          <div className="ny-niveaux" role="radiogroup" aria-label="Version">
            {NIVEAUX.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={niveau === item.id}
                className={niveau === item.id ? 'actif' : undefined}
                onClick={() => setNiveau(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {edition ? (
            <div className="ny-compteurs">
              <span>
                <strong>{resolus}</strong> jour{resolus > 1 ? 's' : ''} résolu{resolus > 1 ? 's' : ''} sur {edition.days.length} ouvert{edition.days.length > 1 ? 's' : ''}
              </span>
              <span>
                Série : <strong>{serie(edition.days)}</strong>
              </span>
              {edition.classe ? <span>Classe {edition.classe}</span> : null}
            </div>
          ) : null}
        </div>
        <Astronaute />
      </section>

      {edition === undefined ? (
        <div className="ny-attente">
          <span className="spinner" /> Chargement du calendrier
        </div>
      ) : edition === null ? (
        <div className="empty">
          <img src="/site/images/fox_bug.png" alt="" />
          <p>{erreur ?? 'Pas d’édition du New Year Advent of Code en ce moment.'}</p>
          {erreur ? (
            <button type="button" className="btn btn-ghost" onClick={() => void charger()}>
              Réessayer
            </button>
          ) : null}
        </div>
      ) : (
        <ol className="ny-calendrier">
          {Array.from({ length: 31 }, (_, index) => index + 1).map((numero) => {
            const item = ouverts.get(numero);
            const resolu = Boolean(item?.mine?.solvedAt);
            const tente = Boolean(item?.mine && !item.mine.solvedAt);
            const classes = ['ny-case', item ? 'ouverte' : 'fermee', resolu ? 'resolue' : '', tente ? 'tentee' : '', numero === dernier ? 'aujourdhui' : '']
              .filter(Boolean)
              .join(' ');
            return (
              <li key={numero} style={{ animationDelay: `${numero * 25}ms` }}>
                <button
                  type="button"
                  className={classes}
                  disabled={!item}
                  onClick={() => setJour(numero)}
                  title={item ? item.title : `Ouvre le ${numero} décembre à ${edition.opensHour} h`}
                >
                  <span className="ny-numero">{numero}</span>
                  {item ? <span className="ny-titre">{item.title}</span> : <IconLock size={16} />}
                  {resolu ? <span className="ny-etoile-resolue" aria-label="résolu">★</span> : null}
                  {item && item.classSolved > 0 ? <span className="ny-classe">{item.classSolved} dans la classe</span> : null}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function Jour({
  edition,
  niveau,
  day,
  site,
  fontSize,
  onBack,
  onSolved,
}: {
  edition: NyaocEdition;
  niveau: NyaocNiveau;
  day: NyaocDay;
  site: string;
  fontSize: number;
  onBack: () => void;
  onSolved: () => void;
}) {
  const cle = brouillon(edition.year, niveau, day.day);
  const [code, setCode] = useState<string | null>(null);
  const codeRef = useRef('');
  const live = useLiveRun();
  const [verification, setVerification] = useState<'idle' | 'server'>('idle');
  const [resultat, setResultat] = useState<ServerCheck | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [fete, setFete] = useState(false);
  const html = useMemo(() => renderMarkdown(day.statement, site), [day.statement, site]);
  const illustration = day.art ? siteImage(site, day.art.src) : null;

  useEffect(() => {
    let annule = false;
    api
      .nyaocCode(niveau, day.day)
      .then(({ saved, starter }) => {
        if (annule) return;
        // Le code vérifié de ce jour passe avant le brouillon, comme sur le site.
        const depart = saved ?? localStorage.getItem(cle) ?? starter;
        codeRef.current = depart;
        setCode(depart);
      })
      .catch(() => {
        if (annule) return;
        const depart = localStorage.getItem(cle) ?? '';
        codeRef.current = depart;
        setCode(depart);
      });
    return () => {
      annule = true;
    };
  }, [cle, niveau, day.day]);

  const changer = (valeur: string) => {
    codeRef.current = valeur;
    setCode(valeur);
    localStorage.setItem(cle, valeur);
  };

  const occupe = live.running || verification === 'server';

  const verifier = async () => {
    if (occupe) return;
    setVerification('server');
    setResultat(null);
    setErreur(null);
    try {
      const reponse = await api.nyaocCheck(niveau, day.day, codeRef.current);
      setResultat(reponse);
      live.setLines(linesFromReport(reponse.report));
      if (reponse.report.validated && !day.mine?.solvedAt) {
        setFete(true);
        window.setTimeout(() => setFete(false), 2600);
        onSolved();
      }
    } catch (error) {
      setErreur(errorMessage(error));
    } finally {
      setVerification('idle');
    }
  };

  const rapport: RunReport | null = resultat?.report ?? null;
  const echecs = rapport?.tests.filter((test) => !test.ok).length ?? 0;
  const resolu = Boolean(day.mine?.solvedAt) || Boolean(rapport?.validated);

  return (
    <div className="arena ny-jour">
      {fete ? <Celebration /> : null}
      <header className="arena-head ny-jour-tete">
        <button type="button" className="btn btn-ghost btn-small" onClick={onBack} title="Retour au calendrier">
          <IconBack size={16} /> Calendrier
        </button>
        <div className="title">
          <span className="kicker">
            Jour {day.day} · {niveau === 'premiere' ? 'Première' : 'Terminale'}
          </span>
          <strong>{day.title}</strong>
        </div>
        {resolu ? <span className="pill pill-ok">★ Résolu</span> : null}
        <Astronaute petit />
      </header>

      <div className="arena-body">
        <article className="statement">
          {illustration ? <img className="ny-scene" src={illustration} alt={day.art?.alt ?? ''} /> : null}
          <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />
        </article>

        <section className="workbench">
          {code !== null ? <CodeEditor value={code} onChange={changer} fontSize={fontSize} /> : <div className="editor-host" />}
          <div className="actionbar">
            {live.running ? (
              <button type="button" className="btn btn-ghost" onClick={live.stop}>
                <IconStop size={14} /> Arrêter
              </button>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => void live.start(codeRef.current)} disabled={occupe || code === null}>
                <IconPlay size={14} /> Exécuter
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={() => void verifier()} disabled={occupe || code === null}>
              <IconCheck size={16} /> Vérifier
            </button>
            <span className="grow" />
            <span className="muted" style={{ fontSize: 13 }}>
              « Vérifier » teste les fonctions sur les données personnelles, sur le serveur.
            </span>
          </div>
          <div className="lower">
            <ConsolePanel lines={live.lines} running={live.running} waiting={live.waiting} onAnswer={live.answer} />
            <div className="tests">
              <div className="panel-title">
                <span>Tests</span>
                {resultat ? <span>Résultat du serveur</span> : null}
              </div>
              <div className="tests-body">
                {verification === 'server' ? (
                  <div className="verdict">
                    <span className="spinner" /> Vérification sur le serveur
                  </div>
                ) : null}
                {erreur ? <div className="notice">{erreur}</div> : null}
                {rapport && verification === 'idle' ? (
                  rapport.validated ? (
                    <div className="verdict ok">★ Jour résolu{resultat?.recorded ? '' : ' (compte enseignant : rien n’est enregistré)'}</div>
                  ) : rapport.status === 'error' ? (
                    <div className="verdict ko">Erreur dans le programme</div>
                  ) : (
                    <div className="verdict ko">
                      {echecs} test{echecs > 1 ? 's ne passent' : ' ne passe'} pas
                    </div>
                  )
                ) : null}
                {rapport?.tests.map((test, index) => (
                  <div key={`${index}-${test.label}`} className={`test-card ${test.ok ? 'ok' : 'ko'}`} style={{ animationDelay: `${index * 40}ms` }}>
                    <span className="icon">{test.ok ? '✓' : '✗'}</span>
                    <div>
                      <div className="label">{test.label}</div>
                      {test.detail ? <div className="muted" style={{ fontSize: 13 }}>{test.detail}</div> : null}
                      {!test.ok && (test.actual !== undefined || test.expected !== undefined) ? (
                        <div className="compare">
                          <span className="muted">Attendu</span>
                          <code>{test.expected}</code>
                          <span className="muted">Obtenu</span>
                          <code>{test.actual}</code>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
                {!rapport && verification === 'idle' && !erreur ? (
                  <p className="muted" style={{ fontSize: 13, margin: 4 }}>
                    Les exemples de l’énoncé, puis les fonctions sur des données propres à chaque élève : la réponse n’est jamais affichée.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/**
 * Bandeau de l'accueil pendant le New Year Advent of Code : jour du moment, avancement de l'élève, et un bouton
 * qui ouvre directement ce jour. Animé comme l'onglet (ciel étoilé, renard astronaute).
 */
export function NyaocBanner({ onOpen }: { onOpen: (jour: number | null) => void }) {
  const niveau: NyaocNiveau = localStorage.getItem(CLE_NIVEAU) === 'terminale' ? 'terminale' : 'premiere';
  const [edition, setEdition] = useState<NyaocEdition | null>(null);

  useEffect(() => {
    let annule = false;
    api
      .nyaocDays(niveau)
      .then((reponse) => !annule && setEdition(reponse.edition))
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [niveau]);

  if (!edition || edition.days.length === 0) return null;
  const jours = [...edition.days].sort((a, b) => a.day - b.day);
  const dernier = jours[jours.length - 1];
  // Le jour à proposer : le premier ouvert pas encore résolu, sinon le dernier ouvert.
  const aFaire = jours.find((item) => !item.mine?.solvedAt) ?? null;
  const resolus = jours.filter((item) => item.mine?.solvedAt).length;
  const toutFait = aFaire === null;
  const demain = dernier.day < 31 ? dernier.day + 1 : null;

  return (
    <section className="ny-bandeau fade-in" aria-label="New Year Advent of Code">
      <Ciel />
      <Astronaute petit />
      <div className="ny-bandeau-texte">
        <span className="ny-kicker">New Year Advent of Code · {edition.title}</span>
        <strong>
          {toutFait
            ? `Les ${resolus} jours ouverts sont résolus`
            : aFaire.day === dernier.day
              ? `Jour ${aFaire.day} ouvert : ${aFaire.title}`
              : `Jour ${aFaire.day} à rattraper : ${aFaire.title}`}
        </strong>
        <span>
          {resolus} jour{resolus > 1 ? 's' : ''} résolu{resolus > 1 ? 's' : ''} sur {jours.length} · série de {serie(jours)}
          {toutFait && demain ? ` · jour ${demain} demain à ${edition.opensHour} h` : ''}
        </span>
      </div>
      <button type="button" className="btn btn-primary ny-bandeau-bouton" onClick={() => onOpen(toutFait ? null : aFaire.day)}>
        <IconPlay size={14} /> {toutFait ? 'Voir le calendrier' : `Résoudre le jour ${aFaire.day}`}
      </button>
    </section>
  );
}
