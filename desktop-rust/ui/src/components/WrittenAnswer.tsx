import { useEffect, useState } from 'react';
import { api, errorMessage, type Answer } from '../api';
import { IconCheck, IconSend } from '../icons';

/*
 * Réponse écrite à un exercice sans éditeur, comme components/WrittenAnswer.tsx sur le site : enregistrée sur le site,
 * puis validée ou renvoyée par l'enseignant. Le brouillon reste sur l'ordinateur en attendant.
 */

const draftKey = (exerciseId: string) => `reponse-brouillon-${exerciseId}`;

function readDraft(exerciseId: string): string {
  try {
    return localStorage.getItem(draftKey(exerciseId)) ?? '';
  } catch {
    return '';
  }
}

function writeDraft(exerciseId: string, value: string) {
  try {
    if (value) localStorage.setItem(draftKey(exerciseId), value);
    else localStorage.removeItem(draftKey(exerciseId));
  } catch {
    /* stockage indisponible : le brouillon n'est pas gardé */
  }
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

const STATUS: Record<Answer['status'], string> = {
  auto: 'En attente de correction',
  en_attente: 'En attente de correction',
  validee: 'Validée',
  a_revoir: 'À revoir',
};

export function WrittenAnswer({ exerciseId, canAnswer }: { exerciseId: string; canAnswer: boolean }) {
  const [text, setText] = useState(() => readDraft(exerciseId));
  const [last, setLast] = useState<Answer | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setText(readDraft(exerciseId));
    setLast(null);
    setError(null);
    api
      .answerLast(exerciseId)
      .then(({ last: found }) => {
        if (cancelled) return;
        setLast(found);
        if (found && !readDraft(exerciseId)) setText(found.content);
      })
      .catch((reason) => !cancelled && setError(errorMessage(reason)));
    return () => {
      cancelled = true;
    };
  }, [exerciseId]);

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const result = await api.answerSend(exerciseId, text);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      writeDraft(exerciseId, '');
      setLast({ status: 'en_attente', feedback: null, content: text.trim(), createdAt: result.createdAt });
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="written">
      <div className="panel-title"><span>Ma réponse</span></div>
      <div className="written-body">
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          Écrire la réponse ici, puis la rendre : elle est enregistrée sur le site et l’enseignant la valide.
        </p>
        <textarea
          className="written-input"
          value={text}
          maxLength={60000}
          spellCheck
          disabled={!canAnswer}
          onChange={(event) => {
            setText(event.target.value);
            writeDraft(exerciseId, event.target.value);
          }}
        />
        <div className="written-bar">
          <button type="button" className="btn btn-primary" onClick={() => void send()} disabled={!canAnswer || sending || !text.trim()}>
            <IconSend size={15} /> {sending ? 'Envoi…' : last ? 'Rendre à nouveau' : 'Rendre ma réponse'}
          </button>
          {last ? (
            <span className={`pill ${last.status === 'validee' ? 'pill-ok' : last.status === 'a_revoir' ? 'pill-warn' : ''}`}>
              {last.status === 'validee' ? <IconCheck size={12} /> : null} {STATUS[last.status] ?? STATUS.en_attente} · {dateFormat.format(new Date(last.createdAt))}
            </span>
          ) : null}
          {!canAnswer ? <span className="muted" style={{ fontSize: 13 }}>Seul un compte élève rend une réponse.</span> : null}
        </div>
        {last?.feedback ? (
          <p className="notice info"><strong>Retour de l’enseignant :</strong> {last.feedback}</p>
        ) : null}
        {error ? <p className="notice error" role="alert">{error}</p> : null}
      </div>
    </section>
  );
}
