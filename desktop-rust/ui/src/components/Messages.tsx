// Messagerie avec l'enseignant, comme dans l'espace élève du site : texte, code ou image (capture, photo).
// Tout passe par le cœur Rust, avec le jeton de l'élève ; les images sont contrôlées avant l'envoi.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage, type Message, type Thread } from '../api';
import { CodeEditor } from './CodeEditor';

type Mode = 'text' | 'code' | 'image';

const MAX_TEXT = 2000;
const MAX_CAPTION = 500;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const REFRESH_MS = 20_000;

const UNAVAILABLE: Record<string, string> = {
  teacher: 'Compte enseignant : les messages des élèves se lisent sur le site, dans l’administration.',
  guest: 'La messagerie est réservée aux comptes élèves.',
  no_teacher: 'Aucun enseignant à qui écrire pour l’instant.',
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''));
    reader.onerror = () => reject(new Error('Image illisible.'));
    reader.readAsDataURL(file);
  });
}

export function Messages({ fontSize, onRead }: { fontSize: number; onRead: () => void }) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('text');
  const [text, setText] = useState('');
  const [code, setCode] = useState('');
  const [image, setImage] = useState<{ file: File; preview: string } | null>(null);
  const [caption, setCaption] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const loaded = await api.messages();
      setThread(loaded);
      setLoadError(null);
      onRead();
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, [onRead]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const count = thread?.messages.length ?? 0;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [count]);

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.preview);
  }, [image]);

  const added = (message: Message) => {
    setThread((before) => (before ? { ...before, messages: [...before.messages, message] } : before));
  };

  const pickImage = (file: File | undefined) => {
    setSendError(null);
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setSendError('Seules les images PNG, JPEG ou WebP sont acceptées.');
    if (file.size > MAX_IMAGE_BYTES) return setSendError('L’image dépasse 5 Mo.');
    setImage({ file, preview: URL.createObjectURL(file) });
  };

  const canSend =
    !sending && (mode === 'text' ? text.trim().length >= 2 : mode === 'code' ? code.trim().length > 0 : Boolean(image));

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    setSendError(null);
    try {
      if (mode === 'image' && image) {
        const result = await api.sendImage(await readAsBase64(image.file), caption.trim());
        added(result.message);
        setImage(null);
        setCaption('');
        if (fileRef.current) fileRef.current.value = '';
      } else {
        const result = await api.sendMessage(mode === 'code' ? 'code' : 'text', mode === 'code' ? code : text.trim());
        added(result.message);
        if (mode === 'code') setCode('');
        else setText('');
      }
    } catch (error) {
      setSendError(errorMessage(error));
    } finally {
      setSending(false);
    }
  };

  if (loadError && !thread) {
    return (
      <div className="empty fade-in">
        <img src="/site/images/fox_bug.png" alt="" />
        <p>{loadError}</p>
        <button type="button" className="btn btn-ghost" onClick={() => void load()}>Réessayer</button>
      </div>
    );
  }

  if (thread && !thread.available) {
    return (
      <div className="empty fade-in">
        <img src="/site/images/fox_head.svg" alt="" />
        <p>{UNAVAILABLE[thread.reason ?? ''] ?? UNAVAILABLE.guest}</p>
      </div>
    );
  }

  return (
    <div className="messages fade-in">
      <header className="messages-head">
        <div>
          <span className="kicker">Messagerie</span>
          <h1 className="display" style={{ fontSize: 30 }}>L’enseignant</h1>
        </div>
        <p className="muted">Les messages sont les mêmes que dans l’espace élève du site.</p>
      </header>

      <div className="messages-list" ref={listRef} aria-live="polite">
        {!thread ? <p className="muted">Chargement des messages</p> : null}
        {thread && thread.messages.length === 0 ? (
          <p className="muted">Aucun message pour l’instant. Une question sur un exercice, une erreur incomprise : écrire ici.</p>
        ) : null}
        {thread?.messages.map((message) => (
          <div key={message.id} className={`bubble ${message.mine ? 'mine' : 'theirs'}`}>
            {message.kind === 'code' ? (
              <pre className="bubble-code"><code>{message.body}</code></pre>
            ) : message.kind === 'image' ? (
              <>
                {message.imageUrl ? (
                  <a href={message.imageUrl} target="_blank" rel="noreferrer">
                    <img className="bubble-image" src={message.imageUrl} alt={message.body || 'Image envoyée'} />
                  </a>
                ) : (
                  <span className="muted">Image indisponible</span>
                )}
                {message.body ? <p>{message.body}</p> : null}
              </>
            ) : (
              <p>{message.body}</p>
            )}
            <time>{message.mine ? 'Envoyé' : 'Reçu'} le {when(message.createdAt)}</time>
          </div>
        ))}
      </div>

      <div className="composer">
        <div className="composer-tabs" role="tablist" aria-label="Type de message">
          {(['text', 'code', 'image'] as const).map((item) => (
            <button key={item} type="button" role="tab" aria-selected={mode === item} className={mode === item ? 'active' : undefined} onClick={() => { setMode(item); setSendError(null); }}>
              {item === 'text' ? 'Texte' : item === 'code' ? 'Code' : 'Image'}
            </button>
          ))}
        </div>

        {mode === 'text' ? (
          <textarea
            className="composer-text"
            value={text}
            maxLength={MAX_TEXT}
            placeholder="Écrire un message à l’enseignant"
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                void send();
              }
            }}
          />
        ) : mode === 'code' ? (
          <div className="composer-code">
            <CodeEditor value={code} onChange={setCode} fontSize={fontSize} />
          </div>
        ) : (
          <div className="composer-image">
            <label className="btn btn-ghost">
              Choisir une image
              <input ref={fileRef} type="file" accept={IMAGE_TYPES.join(',')} hidden onChange={(event) => pickImage(event.target.files?.[0])} />
            </label>
            {image ? <img src={image.preview} alt="Aperçu de l’image" /> : <span className="muted">PNG, JPEG ou WebP, 5 Mo au plus.</span>}
            <input
              className="composer-caption"
              value={caption}
              maxLength={MAX_CAPTION}
              placeholder="Légende (facultative)"
              onChange={(event) => setCaption(event.target.value)}
            />
          </div>
        )}

        <div className="composer-foot">
          {sendError ? <span className="notice" role="alert">{sendError}</span> : <span className="muted" style={{ fontSize: 12 }}>{mode === 'text' ? `${text.length}/${MAX_TEXT} · Ctrl + Entrée envoie` : null}</span>}
          <button type="button" className="btn btn-primary" onClick={() => void send()} disabled={!canSend}>
            {sending ? 'Envoi' : 'Envoyer'}
          </button>
        </div>
      </div>
    </div>
  );
}
