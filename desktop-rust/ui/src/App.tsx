import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, DEMO, errorCode, errorMessage, IN_APP, type AppInfo, type Catalogue, type ServerCheck, type Sheet } from './api';
import { nextMission, rankOf, type Chapter } from './progress';
import { IconCode, IconGear, IconHome, IconMap, IconMessage, IconStar, IconTrophy } from './icons';
import { NouvelAn, NyaocBanner, nyaocVisible } from './components/NouvelAn';
import { Arena } from './components/Arena';
import { Login, OutsideApp } from './components/Login';
import { Lobby } from './components/Lobby';
import { Parcours } from './components/Parcours';
import { Collection, Settings, Victory, type Preferences } from './components/Pages';
import { Sandbox } from './components/Sandbox';
import { Messages, TeacherMessages } from './components/Messages';

type Screen = 'accueil' | 'parcours' | 'nouvel-an' | 'messages' | 'bac' | 'collection' | 'reglages' | 'exercice';

const PREFS_KEY = 'preferences';

function readPreferences(): Preferences {
  try {
    const stored = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}');
    return { theme: stored.theme === 'clair' ? 'clair' : 'sombre', fontSize: Number(stored.fontSize) || 15 };
  } catch {
    return { theme: 'sombre', fontSize: 15 };
  }
}

export function App() {
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [python, setPython] = useState<'préparation' | 'prêt' | string>('préparation');
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [screen, setScreen] = useState<Screen>('accueil');
  // Jour du New Year Advent of Code à ouvrir directement (bandeau de l'accueil).
  const [nyaocJour, setNyaocJour] = useState<number | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [current, setCurrent] = useState<{ id: string; sheet: Sheet | null } | null>(null);
  const [victory, setVictory] = useState<ServerCheck | null>(null);
  const [preferences, setPreferences] = useState<Preferences>(readPreferences);
  const [notice, setNotice] = useState<string | null>(null);
  const [guestSandbox, setGuestSandbox] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    localStorage.setItem(PREFS_KEY, JSON.stringify(preferences));
  }, [preferences]);

  useEffect(() => {
    if (!IN_APP && !DEMO) return;
    api.appInfo().then(setInfo).catch(() => {});
    if (DEMO) void api.catalogue().then(setCatalogue);
    // Première ouverture : python.wasm est compilé (quelques secondes), puis gardé en cache.
    api.preparePython().then(() => setPython('prêt')).catch((error) => setPython(errorMessage(error)));
  }, []);

  // Une fois connecté : la fiche de la prochaine mission est demandée en arrière-plan, pour que « Jouer » s'ouvre sans attendre.
  const loggedIn = catalogue !== null;
  useEffect(() => {
    if (!catalogue) return;
    const mission = nextMission(catalogue);
    if (mission) void api.prefetchSheet(mission.sheet.courseId).catch(() => {});
  }, [loggedIn]);

  // Catalogue relu toutes les deux minutes : nouveaux messages, validations faites sur le site.
  useEffect(() => {
    if (!loggedIn || DEMO) return;
    const timer = window.setInterval(() => void refreshRef.current(), 120_000);
    return () => window.clearInterval(timer);
  }, [loggedIn]);

  const refresh = useCallback(async () => {
    try {
      setCatalogue(await api.catalogue());
    } catch (error) {
      const code = errorCode(error);
      if (code === 'sessionExpired') {
        setCatalogue(null);
        setNotice('La session a expiré : se reconnecter.');
      } else if (code === 'mustChangePassword') {
        // Mot de passe réinitialisé par l'enseignant pendant la session : nouvelle connexion avec le mot de passe provisoire.
        await api.logout().catch(() => {});
        setCatalogue(null);
        setNotice('Mot de passe réinitialisé : se reconnecter avec le mot de passe provisoire.');
      }
    }
  }, []);

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  const open = (id: string, sheet: Sheet | null) => {
    setCurrent({ id, sheet });
    setScreen('exercice');
  };

  const sheetOf = useCallback((id: string) => catalogue?.sheets.find((sheet) => sheet.exercises.some((item) => item.id === id)) ?? null, [catalogue]);

  const onValidated = (id: string, result: ServerCheck) => {
    setCatalogue((before) => (before && !before.done.includes(id) ? { ...before, done: [...before.done, id] } : before));
    setVictory(result);
    void refresh();
  };

  const logout = async () => {
    await api.logout().catch(() => {});
    setCatalogue(null);
    setScreen('accueil');
    setCurrent(null);
  };

  const rank = useMemo(() => rankOf(catalogue?.done.length ?? 0), [catalogue]);
  // La conversation ouverte marque les messages reçus comme lus, sur le site aussi.
  const markRead = useCallback(() => {
    setCatalogue((before) => (before && before.unreadMessages ? { ...before, unreadMessages: 0 } : before));
  }, []);
  // Compte enseignant : messages des élèves encore non lus, d'après la boîte ouverte.
  const setUnread = useCallback((count: number) => {
    setCatalogue((before) => (before && before.unreadMessages !== count ? { ...before, unreadMessages: count } : before));
  }, []);
  const site = info?.site ?? 'https://www.clementbraun.info/';

  if (!IN_APP && !DEMO) return <OutsideApp />;

  if (!catalogue && guestSandbox) {
    return <Sandbox fontSize={preferences.fontSize} onBack={() => setGuestSandbox(false)} />;
  }

  if (!catalogue) {
    return (
      <>
        {notice ? <div className="notice info" style={{ position: 'fixed', top: 16, right: 16, zIndex: 5 }}>{notice}</div> : null}
        <Login onLogged={(loaded) => { setNotice(null); setCatalogue(loaded); setScreen('accueil'); }} pythonStatus={python} onSandbox={() => setGuestSandbox(true)} />
      </>
    );
  }

  const nextInSheet = (() => {
    if (!current?.sheet) return null;
    const list = current.sheet.exercises;
    const index = list.findIndex((item) => item.id === current.id);
    const next = list.slice(index + 1).find((item) => item.type === 'python');
    return next ? () => { setVictory(null); open(next.id, current.sheet); } : null;
  })();

  const nav: { key: Screen; label: string; icon: React.ReactNode }[] = [
    { key: 'accueil', label: 'Accueil', icon: <IconHome /> },
    { key: 'parcours', label: 'Parcours', icon: <IconMap /> },
    // Onglet temporaire, pendant le New Year Advent of Code (25 novembre au 15 janvier).
    ...(nyaocVisible() ? [{ key: 'nouvel-an' as Screen, label: 'Nouvel an', icon: <IconStar /> }] : []),
    { key: 'messages', label: 'Messages', icon: <IconMessage /> },
    { key: 'bac', label: 'Bac à sable', icon: <IconCode /> },
    { key: 'collection', label: 'Collection', icon: <IconTrophy /> },
    { key: 'reglages', label: 'Réglages', icon: <IconGear /> },
  ];

  return (
    <div className="shell">
      <nav className="rail" aria-label="Navigation">
        <div className="rail-logo"><img src="/site/images/fox_head.svg" alt="La tanière du code" /></div>
        {nav.map((item) => (
          <button
            key={item.key}
            type="button"
            className={[screen === item.key || (item.key === 'parcours' && screen === 'exercice') ? 'active' : '', item.key === 'nouvel-an' ? 'rail-fete' : ''].filter(Boolean).join(' ') || undefined}
            onClick={() => {
              if (item.key === 'parcours') setChapter(null);
              if (item.key === 'nouvel-an') setNyaocJour(null);
              setScreen(item.key);
            }}
          >
            {item.icon}
            {item.label}
            {item.key === 'messages' && (catalogue.unreadMessages ?? 0) > 0 ? (
              <span className="rail-badge" aria-label={`${catalogue.unreadMessages} message(s) non lu(s)`}>{catalogue.unreadMessages}</span>
            ) : null}
          </button>
        ))}
        <div className="rail-spacer" />
      </nav>

      <header className="topbar">
        <div className="kicker" style={{ color: 'var(--muted)' }}>
          Python {python === 'prêt' ? 'prêt' : python === 'préparation' ? 'en préparation' : 'indisponible'}
          {catalogue.user.preview ? ' · compte enseignant : rien n’est enregistré' : ''}
        </div>
        <div className="player">
          <div style={{ textAlign: 'right' }}>
            <div className="player-name">{catalogue.user.fullName ?? 'Élève'}{catalogue.user.classe ? ` · ${catalogue.user.classe}` : ''}</div>
            <div className="player-rank">{rank.name} · {catalogue.done.length} validé{catalogue.done.length > 1 ? 's' : ''}</div>
            <div className="bar" style={{ marginLeft: 'auto' }}><span style={{ width: `${rank.ratio * 100}%` }} /></div>
          </div>
          <div className="player-avatar cut"><img src="/site/images/fox_head.svg" alt="" /></div>
        </div>
      </header>

      <main className="main">
        {screen === 'accueil' ? (
          <Lobby
            catalogue={catalogue}
            onPlay={(id, sheet) => open(id, sheet)}
            onChapter={(item) => { setChapter(item); setScreen('parcours'); }}
            onParcours={() => { setChapter(null); setScreen('parcours'); }}
            extra={nyaocVisible() ? <NyaocBanner onOpen={(jour) => { setNyaocJour(jour); setScreen('nouvel-an'); }} /> : null}
          />
        ) : null}
        {screen === 'nouvel-an' ? <NouvelAn key={nyaocJour ?? 'calendrier'} site={site} fontSize={preferences.fontSize} initialDay={nyaocJour} /> : null}
        {screen === 'parcours' ? <Parcours catalogue={catalogue} site={site} chapter={chapter} onChapter={setChapter} onPlay={(id, sheet) => open(id, sheet)} /> : null}
        {screen === 'messages' ? (
          catalogue.user.preview ? (
            <TeacherMessages fontSize={preferences.fontSize} onUnread={setUnread} />
          ) : (
            <Messages fontSize={preferences.fontSize} onRead={markRead} />
          )
        ) : null}
        {screen === 'bac' ? <Sandbox fontSize={preferences.fontSize} /> : null}
        {screen === 'collection' ? <Collection catalogue={catalogue} site={site} /> : null}
        {screen === 'reglages' ? <Settings preferences={preferences} onChange={setPreferences} info={info} onLogout={() => void logout()} /> : null}
        {screen === 'exercice' && current ? (
          <Arena
            key={current.id}
            exerciseId={current.id}
            sheet={current.sheet ?? sheetOf(current.id)}
            catalogue={catalogue}
            site={site}
            fontSize={preferences.fontSize}
            onBack={() => setScreen('parcours')}
            onOpen={(id) => open(id, current.sheet ?? sheetOf(id))}
            onValidated={onValidated}
          />
        ) : null}
      </main>

      {victory ? <Victory result={victory} sheet={current?.sheet ?? null} site={site} onNext={nextInSheet} onClose={() => setVictory(null)} /> : null}
    </div>
  );
}
