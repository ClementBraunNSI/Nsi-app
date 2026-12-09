import { siteImage, type AppInfo, type Catalogue, type ServerCheck, type Sheet } from '../api';
import { libelleVersion } from '../versionName';
import { IconLogout, IconNext, IconShield } from '../icons';

export function Collection({ catalogue, site }: { catalogue: Catalogue; site: string }) {
  const owned = new Set(catalogue.badges);
  const sheets = catalogue.sheets.filter((sheet) => sheet.badge);
  return (
    <div className="page fade-in">
      <header>
        <span className="kicker">Collection</span>
        <h1 className="display">Badges et succès</h1>
        <p className="muted">Un badge par fiche terminée, et les succès gagnés sur le site comme dans l’application.</p>
      </header>
      <h2 className="display" style={{ fontSize: 18 }}>Succès ({catalogue.achievements.length})</h2>
      <div className="collection">
        {catalogue.achievements.map((achievement) => (
          <div key={achievement.id} className="collectible cut" title={achievement.description}>
            {siteImage(site, achievement.image) ? <img src={siteImage(site, achievement.image)!} alt="" /> : <IconShield size={64} />}
            <strong>{achievement.title}</strong>
            <span className="muted" style={{ fontSize: 12 }}>{achievement.description}</span>
          </div>
        ))}
        {catalogue.achievements.length === 0 ? <p className="muted">Aucun succès pour l’instant.</p> : null}
      </div>
      <h2 className="display" style={{ fontSize: 18 }}>Badges de fiche ({owned.size} / {sheets.length})</h2>
      <div className="collection">
        {sheets.map((sheet) => (
          <div key={sheet.courseId} className={`collectible cut${owned.has(sheet.courseId) ? '' : ' locked'}`}>
            <img src={siteImage(site, sheet.badge)!} alt="" loading="lazy" />
            <span>{sheet.courseTitle}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export type Preferences = { theme: 'sombre' | 'clair'; fontSize: number };

export function Settings({
  preferences,
  onChange,
  info,
  onLogout,
}: {
  preferences: Preferences;
  onChange: (next: Preferences) => void;
  info: AppInfo | null;
  onLogout: () => void;
}) {
  return (
    <div className="page fade-in">
      <header>
        <span className="kicker">Réglages</span>
        <h1 className="display">Application</h1>
      </header>
      <div className="settings">
        <div className="setting cut">
          <div>
            <strong>Thème</strong>
            <div className="muted" style={{ fontSize: 13 }}>Noir et orange, ou blanc et orange comme le site.</div>
          </div>
          <div className="segmented">
            {(['sombre', 'clair'] as const).map((theme) => (
              <button key={theme} type="button" className={preferences.theme === theme ? 'active' : undefined} onClick={() => onChange({ ...preferences, theme })}>
                {theme}
              </button>
            ))}
          </div>
        </div>
        <div className="setting cut">
          <div>
            <strong>Taille du code</strong>
            <div className="muted" style={{ fontSize: 13 }}>Dans l’éditeur.</div>
          </div>
          <div className="segmented">
            {[13, 15, 17, 20].map((size) => (
              <button key={size} type="button" className={preferences.fontSize === size ? 'active' : undefined} onClick={() => onChange({ ...preferences, fontSize: size })}>
                {size}
              </button>
            ))}
          </div>
        </div>
        <div className="setting cut">
          <div>
            <strong>Python</strong>
            <div className="muted" style={{ fontSize: 13 }}>
              {info?.python ?? 'CPython 3.12 WebAssembly'}, intégré à l’application. Le code s’exécute dans un bac à sable :
              aucun accès aux fichiers de l’ordinateur, au réseau ni aux réglages du système.
            </div>
          </div>
          <IconShield size={28} />
        </div>
        <div className="setting cut">
          <div>
            <strong>Site</strong>
            <div className="muted" style={{ fontSize: 13 }}>{info?.site} · {libelleVersion(info?.version)}</div>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onLogout}>
            <IconLogout size={16} /> Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
}

export function Victory({
  result,
  sheet,
  site,
  onNext,
  onClose,
}: {
  result: ServerCheck;
  sheet: Sheet | null;
  site: string;
  onNext: (() => void) | null;
  onClose: () => void;
}) {
  const badge = result.newBadge ? siteImage(site, sheet?.badge) : null;
  return (
    <div className="victory" role="dialog" aria-modal="true" aria-label="Exercice validé" onClick={onClose}>
      <div className="victory-card cut" onClick={(event) => event.stopPropagation()}>
        <img className="hero-fox" src="/site/images/fox_act.png" alt="" />
        <span className="kicker">Tous les tests passent</span>
        <h2 className="display">Exercice validé</h2>
        {result.newBadge || result.newAchievements.length > 0 ? (
          <div className="rewards">
            {badge ? (
              <div className="reward cut">
                <img src={badge} alt="" />
                <strong style={{ fontSize: 13 }}>Badge de fiche</strong>
                <span className="muted" style={{ fontSize: 12 }}>{sheet?.courseTitle}</span>
              </div>
            ) : null}
            {result.newAchievements.map((achievement) => (
              <div key={achievement.id} className="reward cut">
                {siteImage(site, achievement.image) ? <img src={siteImage(site, achievement.image)!} alt="" /> : <IconShield size={64} />}
                <strong style={{ fontSize: 13 }}>{achievement.title}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>Enregistré sur le serveur, comme sur le site.</p>
        )}
        <div className="hero-actions">
          {onNext ? (
            <button type="button" className="btn btn-primary btn-big" onClick={onNext} autoFocus>
              Exercice suivant <IconNext size={18} />
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={onClose} autoFocus={!onNext}>
            Continuer
          </button>
        </div>
      </div>
    </div>
  );
}
