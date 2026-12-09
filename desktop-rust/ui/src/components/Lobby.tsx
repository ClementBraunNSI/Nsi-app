import { useMemo } from 'react';
import type { Catalogue, Sheet } from '../api';
import { chaptersByLevel, levelLabel, nextMission, rankOf, sheetProgress, stripMarker, type Chapter } from '../progress';
import { IconPlay } from '../icons';

type Props = {
  catalogue: Catalogue;
  onPlay: (exerciseId: string, sheet: Sheet) => void;
  onChapter: (chapter: Chapter) => void;
  onParcours: () => void;
  /** Bandeau sous le bloc de la prochaine mission (New Year Advent of Code pendant l'événement). */
  extra?: React.ReactNode;
};

export function chapterArt(art: string | null): string {
  return art ? `/site${art}` : '/site/images/fox_assis.svg';
}

export function ChapterCard({ chapter, done, onOpen }: { chapter: Chapter; done: Set<string>; onOpen: () => void }) {
  const totals = chapter.sheets.map((sheet) => sheetProgress(sheet, done));
  const finished = totals.reduce((sum, item) => sum + item.done, 0);
  const total = totals.reduce((sum, item) => sum + item.total, 0);
  const complete = total > 0 && finished === total;
  return (
    <button type="button" className={`chapter-card cut${complete ? ' complete' : ''}`} onClick={onOpen}>
      <div className="art">
        <img src={chapterArt(chapter.art)} alt="" loading="lazy" />
      </div>
      <div className="info">
        <span className="kicker">{levelLabel(chapter.level)}</span>
        <strong>{chapter.chapter}</strong>
        <div className="bar"><span style={{ width: `${total ? (finished / total) * 100 : 0}%` }} /></div>
        <span className="muted" style={{ fontSize: 12 }}>
          {chapter.sheets.length} fiche{chapter.sheets.length > 1 ? 's' : ''} · {finished}/{total} validés
        </span>
      </div>
    </button>
  );
}

export function Lobby({ catalogue, onPlay, onChapter, onParcours, extra }: Props) {
  const done = useMemo(() => new Set(catalogue.done), [catalogue.done]);
  const mission = useMemo(() => nextMission(catalogue), [catalogue]);
  const rank = rankOf(catalogue.done.length);
  const chapters = useMemo(() => [...chaptersByLevel(catalogue.sheets).values()].flat(), [catalogue.sheets]);
  const started = chapters.filter((chapter) => chapter.sheets.some((sheet) => sheetProgress(sheet, done).done > 0));
  const shelf = (started.length > 0 ? started : chapters).slice(0, 12);
  const sheetsDone = catalogue.sheets.filter((sheet) => sheetProgress(sheet, done).complete).length;
  const missionChapter = mission ? chapters.find((chapter) => chapter.sheets.includes(mission.sheet)) : null;
  const firstName = catalogue.user.fullName?.split(' ')[0];

  return (
    <div className="lobby">
      <section className="hero grain">
        <img className="hero-art" src={chapterArt(missionChapter?.art ?? null)} alt="" key={missionChapter?.chapter ?? 'repos'} />
        <div className="hero-copy fade-in">
          <span className="kicker">{firstName ? `Bon retour, ${firstName}` : 'Bon retour'}</span>
          {mission ? (
            <>
              <h1 className="display">Prochaine mission</h1>
              <div className="mission">{stripMarker(mission.exercise.label)}</div>
              <div className="muted">
                {mission.sheet.courseTitle} · {mission.sheet.chapter} · {levelLabel(mission.sheet.level)}
              </div>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary btn-big" onClick={() => onPlay(mission.exercise.id, mission.sheet)}>
                  <IconPlay size={18} /> Jouer
                </button>
                <button type="button" className="btn btn-ghost" onClick={onParcours}>Tout le parcours</button>
              </div>
            </>
          ) : (
            <>
              <h1 className="display">Tout est validé</h1>
              <p className="muted">Chaque exercice disponible a été validé. De nouvelles fiches arriveront avec les prochains cours.</p>
              <div className="hero-actions">
                <button type="button" className="btn btn-ghost" onClick={onParcours}>Revoir le parcours</button>
              </div>
            </>
          )}
        </div>
      </section>

      {extra}

      <div className="lobby-grid">
        <div className="stat cut">
          <span className="kicker">Rang</span>
          <strong>{rank.name}</strong>
          <div className="bar"><span style={{ width: `${rank.ratio * 100}%` }} /></div>
          <span className="muted" style={{ fontSize: 12 }}>{rank.next === null ? 'Rang maximal atteint' : `Rang suivant dans ${rank.next - rank.done} exercice${rank.next - rank.done > 1 ? 's' : ''}`}</span>
        </div>
        <div className="stat cut">
          <span className="kicker">Exercices validés</span>
          <strong>{catalogue.done.length}</strong>
        </div>
        <div className="stat cut">
          <span className="kicker">Fiches terminées</span>
          <strong>{sheetsDone}<span className="muted" style={{ fontSize: 18 }}> / {catalogue.sheets.length}</span></strong>
        </div>
        <div className="stat cut">
          <span className="kicker">Badges</span>
          <strong>{catalogue.badges.length}</strong>
        </div>
      </div>

      <div className="section-title">
        <h2 className="display">{started.length > 0 ? 'Chapitres en cours' : 'Chapitres'}</h2>
        <button type="button" className="btn btn-ghost btn-small" onClick={onParcours}>Parcours complet</button>
      </div>
      <div className="shelf">
        {shelf.map((chapter) => (
          <ChapterCard key={`${chapter.level}-${chapter.chapter}`} chapter={chapter} done={done} onOpen={() => onChapter(chapter)} />
        ))}
      </div>
    </div>
  );
}
