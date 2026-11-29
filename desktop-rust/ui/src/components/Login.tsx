import { useState } from 'react';
import { api, errorCode, errorMessage, type Catalogue } from '../api';
import { newPasswordProblem, PASSWORD_MAX, PASSWORD_MIN } from '../password';

type Props = { onLogged: (catalogue: Catalogue) => void; pythonStatus: string; onSandbox: () => void };

export function Login({ onLogged, pythonStatus, onSandbox }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Mot de passe provisoire : la connexion se termine une fois le nouveau mot de passe choisi.
  const [temporary, setTemporary] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const catalogue = await api.login(email, password);
      setPassword('');
      onLogged(catalogue);
    } catch (failure) {
      if (errorCode(failure) === 'mustChangePassword') {
        setPassword('');
        setTemporary(true);
      } else {
        setError(errorMessage(failure));
      }
    } finally {
      setBusy(false);
    }
  };

  if (temporary) {
    return (
      <div className="login">
        <LoginArt />
        <TemporaryPassword
          onDone={onLogged}
          onCancel={(message) => {
            setTemporary(false);
            setError(message);
            void api.logout().catch(() => {});
          }}
        />
      </div>
    );
  }

  return (
    <div className="login">
      <LoginArt />
      <form className="login-panel fade-in" onSubmit={submit}>
        <div>
          <div className="kicker">Espace élève</div>
          <h2 className="display" style={{ fontSize: 34, marginTop: 6 }}>Entrer dans la tanière</h2>
          <p className="muted" style={{ margin: '8px 0 0' }}>Identifiant et mot de passe donnés en classe, les mêmes que sur le site.</p>
        </div>
        <label className="field">
          <span>Adresse e-mail</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" autoFocus required />
        </label>
        <label className="field">
          <span>Mot de passe</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
        </label>
        {error ? <div className="notice" role="alert">{error}</div> : null}
        <button type="submit" className="btn btn-primary btn-big" disabled={busy}>
          {busy ? 'Connexion' : 'Se connecter'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onSandbox}>
          Python libre, sans connexion
        </button>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          Mot de passe oublié : l’enseignant peut le réinitialiser depuis son espace. Python : {pythonStatus}.
        </p>
      </form>
    </div>
  );
}

/** Première connexion (ou mot de passe réinitialisé par l'enseignant) : choix du mot de passe, comme sur le site. */
function TemporaryPassword({ onDone, onCancel }: { onDone: (catalogue: Catalogue) => void; onCancel: (message: string | null) => void }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const problem = newPasswordProblem(password, confirm);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const catalogue = await api.setTemporaryPassword(password, confirm);
      setPassword('');
      setConfirm('');
      onDone(catalogue);
    } catch (failure) {
      if (errorCode(failure) === 'sessionExpired') onCancel(errorMessage(failure));
      else setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="login-panel fade-in" onSubmit={submit}>
      <div>
        <div className="kicker">Première connexion</div>
        <h2 className="display" style={{ fontSize: 34, marginTop: 6 }}>Choisir un mot de passe</h2>
        <p className="muted" style={{ margin: '8px 0 0' }}>
          Le mot de passe donné en classe est provisoire. Le nouveau servira aussi pour se connecter sur le site.
        </p>
      </div>
      <label className="field">
        <span>Nouveau mot de passe</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          autoFocus
          required
        />
      </label>
      <label className="field">
        <span>Confirmer le mot de passe</span>
        <input
          type="password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          required
        />
      </label>
      {error ? <div className="notice" role="alert">{error}</div> : null}
      <button type="submit" className="btn btn-primary btn-big" disabled={busy}>
        {busy ? 'Enregistrement' : 'Enregistrer et continuer'}
      </button>
      <button type="button" className="btn btn-ghost" onClick={() => onCancel(null)} disabled={busy}>
        Revenir à la connexion
      </button>
      <p className="muted" style={{ fontSize: 13, margin: 0 }}>{PASSWORD_MIN} caractères au moins, sans reprendre le mot de passe provisoire.</p>
    </form>
  );
}

function LoginArt() {
  return (
    <div className="login-art grain">
      <div className="brand">
        <div className="kicker">Application de bureau</div>
        <h1 className="display">La tanière du code</h1>
      </div>
      <img src="/site/images/chapitres/2/chap_introduction-a-python.png" alt="" />
    </div>
  );
}

/** Interface ouverte dans un navigateur : ni connexion ni Python, donc pas de formulaire. */
export function OutsideApp() {
  return (
    <div className="login">
      <LoginArt />
      <div className="login-panel fade-in">
        <div>
          <div className="kicker">Application de bureau</div>
          <h2 className="display" style={{ fontSize: 34, marginTop: 6 }}>Page ouverte dans un navigateur</h2>
          <p className="muted" style={{ margin: '8px 0 0' }}>
            Cette page est l’interface de l’application de bureau. Dans un navigateur, elle n’a accès ni à la connexion ni à Python :
            lancer l’application « La tanière du code » à la place.
          </p>
        </div>
        {import.meta.env.DEV ? (
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>
            En développement, <code>npm run dev</code> dans <code>desktop-rust</code> ouvre la fenêtre de l’application.
            Interface seule, avec des données fictives : <a href="?demo">démonstration</a>.
          </p>
        ) : null}
      </div>
    </div>
  );
}
