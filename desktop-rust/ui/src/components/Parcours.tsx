import { useEffect, useMemo, useState } from 'react';
import { api, siteImage, type Catalogue, type Sheet } from '../api';
import { chaptersByLevel, exerciseMarker, levelLabel, sheetLock, sheetProgress, stripMarker, type Chapter } from '../progress';
import { IconBack, IconCheck, IconLock, IconPlay } from '../icons';
import { ChapterCard, chapterArt } from './Lobby';

type Props = {
  catalogue: Catalogue;
  site: string;
  chapter: Chapter | null;
  onChapter: (chapter: Chapter | null) => void;
  onPlay: (exerciseId: string, sheet: Sheet) => void;
};

export function Parcours({ catalogue, site, chapter, onChapter, onPlay }: Props) {
  const levels = useMemo(() => chaptersByLevel(catalogue.sheets), [catalogue.sheets]);
  const done = useMemo(() => new Set(catalogue.done), [catalogue.done]);
  const [level, setLevel] = useState<string>(() => chapter?.level ?? [...levels.keys()][0] ?? '2');
  const preview = catalogue.user.preview;

  // Chapitre ouvert : ses fiches sont demandées en arrière-plan, une à une, pour que les exercices s'ouvrent sans attendre.
  const chapterSheets = chapter ? (levels.get(chapter.level)?.find((item) => item.chapter === chapter.chapter) ?? chapter).sheets : null;
  const chapterKey = chapterSheets?.map((sheet) => sheet.courseId).join('|') ?? '';
  useEffect(() => {
    if (!chapterKey) return;
    let stopped = false;
    void (async () => {
      for (const courseId of chapterKey.split('|')) {
        if (stopped) return;
        await api.prefetchSheet(courseId).catch(() => {});
      }
    })();
    return () => {
      stopped = true;
    };
  }, [chapterKey]);

  if (chapter) {
    const current = levels.get(chapter.level)?.find((item) => item.chapter === chapter.chapter) ?? chapter;
    return (
      <div className="parcours fade-in">
        <div>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => onChapter(null)}>
            <IconBack size={16} /> {levelLabel(current.level)}
          </button>
        </div>
        <div className="chapter-view">
          <aside className="chapter-side">
            <div className="art cut"><img src={chapterArt(current.art)} alt="" /></div>
            <span className="kicker">{levelLabel(current.level)}</span>
            <h1 className="display" style={{ fontSize: 30 }}>{current.chapter}</h1>
          </aside>
          <div>
            {current.sheets.map((sheet) => {
              const progress = sheetProgress(sheet, done);
              const lock = sheetLock(sheet, done);
              const badge = siteImage(site, sheet.badge);
              return (
                <section key={sheet.courseId} className="sheet cut">
                  <header className="sheet-head">
                    {badge ? <img className="badge" src={badge} alt="" style={{ filter: catalogue.badges.includes(sheet.courseId) ? 'none' : 'grayscale(1) opacity(0.5)' }} /> : null}
                    <div className="grow">
                      <strong>{sheet.courseTitle}</strong>
                      <div className="bar"><span style={{ width: `${progress.ratio * 100}%` }} /></div>
                    </div>
                    <span className={`pill ${progress.complete ? 'pill-ok' : 'pill-accent'}`}>{progress.done}/{progress.total}</span>
                  </header>
                  {lock.active ? (
                    <p className="sheet-lock">
                      <IconLock size={14} /> Les exercices « {lock.level} » s’ouvrent un par un. Les autres niveaux s’ouvrent quand les {lock.total} sont validés ({lock.done}/{lock.total}).
                      {preview ? ' Compte enseignant : tout reste ouvert.' : ''}
                    </p>
                  ) : null}
                  <ol className="missions">
                    {sheet.exercises.map((exercise, index) => {
                      const validated = done.has(exercise.id);
                      const locked = lock.locked.has(exercise.id);
                      return (
                        <li key={exercise.id}>
                          <button
                            type="button"
                            className={`mission-row${validated ? ' done' : ''}${locked ? ' locked' : ''}`}
                            onClick={() => onPlay(exercise.id, sheet)}
                            disabled={locked && !preview}
                            title={locked ? lockReason(lock.level, sheet.gate?.ids.includes(exercise.id) ?? false) : undefined}
                          >
                            <span className="mission-marker cut">{validated ? <IconCheck size={16} /> : locked ? <IconLock size={15} /> : exerciseMarker(exercise.label, index)}</span>
                            <span>
                              {stripMarker(exercise.label)}
                              {exercise.type === 'sql' ? <span className="pill" style={{ marginLeft: 10 }}>SQL</span> : null}
                              {exercise.type === 'reponse' ? <span className="pill" style={{ marginLeft: 10 }}>Réponse écrite</span> : null}
                              {!exercise.hasVerification && exercise.type !== 'reponse' ? <span className="pill" style={{ marginLeft: 10 }}>Entraînement</span> : null}
                            </span>
                            {locked && !preview ? <IconLock size={14} /> : <IconPlay size={14} />}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const chapters = levels.get(level) ?? [];
  return (
    <div className="parcours fade-in">
      <header>
        <span className="kicker">Parcours</span>
        <h1 className="display" style={{ fontSize: 34 }}>Choisir un chapitre</h1>
      </header>
      <nav className="level-tabs">
        {[...levels.keys()].map((key) => (
          <button key={key} type="button" className={key === level ? 'active' : undefined} onClick={() => setLevel(key)}>
            {levelLabel(key)}
          </button>
        ))}
      </nav>
      <div className="chapter-grid">
        {chapters.map((item) => (
          <ChapterCard key={item.chapter} chapter={item} done={done} onOpen={() => onChapter(item)} />
        ))}
      </div>
      {chapters.length === 0 ? <p className="muted">Aucune fiche d’exercices à ce niveau pour ce compte.</p> : null}
    </div>
  );
}

/** Pourquoi un exercice est fermé : même message que sur le site. */
export function lockReason(level: string, inGate: boolean): string {
  return inGate ? 'S’ouvre quand l’exercice précédent est validé' : `S’ouvre quand le niveau « ${level} » est validé`;
}
