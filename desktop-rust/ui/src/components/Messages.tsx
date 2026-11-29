// Messagerie, comme sur le site : texte, code ou image (capture, photo).
// Élève : la conversation avec l'enseignant (espace élève). Enseignant : une conversation par élève (administration).
// Tout passe par le cœur Rust, avec le jeton de la session ; les images sont contrôlées avant l'envoi.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, errorMessage, type Message, type TeacherThread, type TeacherThreadSummary, type Thread } from '../api';
import { CodeEditor } from './CodeEditor';

type Mode = 'text' | 'code' | 'image';

const MAX_TEXT = 2000;
const MAX_CAPTION = 500;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const REFRESH_MS = 20_000;

const UNAVAILABLE: Record<string, string> = {
  teacher: 'Compte enseignant : se reconnecter pour ouvrir la boîte des élèves.',
  guest: 'La messagerie est réservée aux comptes élèves.',
  no_teacher: 'Aucun enseignant à qui écrire pour l’instant.',
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Date courte de la liste des conversations : l'heure aujourd'hui, sinon le jour. */
const shortWhen = (iso: string) => {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''));
    reader.onerror = () => reject(new Error('Image illisible.'));
    reader.readAsDataURL(file);
  });
}

/** Conversation de l'élève avec l'enseignant. */
export function Messages({ fontSize, onRead }: { fontSize: number; onRead: () => void }) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  const added = (message: Message) => {
    setThread((before) => (before ? { ...before, messages: [...before.messages, message] } : before));
  };

  if (loadError && !thread) return <LoadFailed message={loadError} onRetry={() => void load()} />;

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
      <MessageList
        messages={thread?.messages ?? null}
        loading="Chargement des messages"
        empty="Aucun message pour l’instant. Une question sur un exercice, une erreur incomprise : écrire ici."
      />
      <Composer
        fontSize={fontSize}
        placeholder="Écrire un message à l’enseignant"
        sendText={(kind, body) => api.sendMessage(kind, body)}
        sendImage={(data, caption) => api.sendImage(data, caption)}
        onSent={added}
      />
    </div>
  );
}

/** Compte enseignant : une conversation par élève, comme dans l'administration du site (/admin/messages). */
export function TeacherMessages({ fontSize, onUnread }: { fontSize: number; onUnread: (count: number) => void }) {
  const [threads, setThreads] = useState<TeacherThreadSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [thread, setThread] = useState<TeacherThread | null>(null);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected;

  const loadInbox = useCallback(async () => {
    try {
      const inbox = await api.teacherInbox();
      setThreads(inbox.threads);
      setLoadError(null);
      setSelected((current) => current ?? inbox.threads[0]?.studentId ?? null);
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, []);

  // Ouvrir un fil marque ses messages comme lus, sur le site aussi.
  const loadThread = useCallback(async (studentId: string) => {
    try {
      const loaded = await api.teacherThread(studentId);
      if (selectedRef.current !== studentId) return;
      setThread(loaded);
      setThreadError(null);
      setThreads((before) => before?.map((item) => (item.studentId === studentId ? { ...item, unread: 0 } : item)) ?? before);
    } catch (error) {
      if (selectedRef.current === studentId) setThreadError(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    void loadInbox();
    const timer = window.setInterval(() => void loadInbox(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [loadInbox]);

  useEffect(() => {
    setThread(null);
    setThreadError(null);
    if (!selected) return;
    void loadThread(selected);
    const timer = window.setInterval(() => void loadThread(selected), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [selected, loadThread]);

  const unread = threads?.reduce((sum, item) => sum + item.unread, 0) ?? null;
  useEffect(() => {
    if (unread !== null) onUnread(unread);
  }, [unread, onUnread]);

  const visible = useMemo(() => {
    const words = search.trim().toLocaleLowerCase('fr-FR');
    if (!threads || !words) return threads ?? [];
    return threads.filter((item) => `${item.fullName ?? ''} ${item.classe ?? ''}`.toLocaleLowerCase('fr-FR').includes(words));
  }, [threads, search]);

  const added = (message: Message) => {
    setThread((before) => (before ? { ...before, messages: [...before.messages, message] } : before));
    const preview = message.kind === 'code' ? 'Code' : message.kind === 'image' ? (message.body ? `Image : ${message.body}` : 'Image') : message.body;
    setThreads((before) => {
      if (!before) return before;
      const updated = before.map((item) => (item.studentId === selected ? { ...item, lastBody: preview, lastAt: message.createdAt } : item));
      return [...updated].sort((a, b) => (a.unread !== b.unread ? b.unread - a.unread : (b.lastAt ?? '').localeCompare(a.lastAt ?? '')));
    });
  };

  if (loadError && !threads) return <LoadFailed message={loadError} onRetry={() => void loadInbox()} />;

  const groups = [
    { title: 'Cours particuliers', items: visible.filter((item) => item.privateLessons) },
    { title: 'Élèves de classe', items: visible.filter((item) => !item.privateLessons) },
  ];
  const student = thread?.student ?? null;

  return (
    <div className="inbox fade-in">
      <aside className="inbox-side" aria-label="Conversations">
        <header className="messages-head">
          <div>
            <span className="kicker">Messagerie</span>
            <h1 className="display" style={{ fontSize: 26 }}>Messages des élèves</h1>
          </div>
        </header>
        <input
          className="inbox-search"
          type="search"
          value={search}
          placeholder="Rechercher un élève"
          aria-label="Rechercher un élève"
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="inbox-groups">
          {!threads ? <p className="muted">Chargement des conversations</p> : null}
          {threads && search.trim() && visible.length === 0 ? <p className="muted">Aucun élève ne correspond.</p> : null}
          {threads && !(search.trim() && visible.length === 0)
            ? groups.map((group) => (
                <section key={group.title}>
                  <h2 className="inbox-group-title">
                    {group.title} <span>{group.items.length}</span>
                  </h2>
                  {group.items.length === 0 ? <p className="muted inbox-none">Aucun élève dans ce groupe.</p> : null}
                  {group.items.map((item) => (
                    <button
                      key={item.studentId}
                      type="button"
                      className={`inbox-item${item.studentId === selected ? ' active' : ''}`}
                      aria-current={item.studentId === selected ? 'true' : undefined}
                      onClick={() => setSelected(item.studentId)}
                    >
                      <span className="inbox-item-top">
                        <strong>{item.fullName || 'Élève'}</strong>
                        {item.unread > 0 ? (
                          <span className="inbox-unread" aria-label={`${item.unread} message(s) non lu(s)`}>{item.unread}</span>
                        ) : item.lastAt ? (
                          <time>{shortWhen(item.lastAt)}</time>
                        ) : null}
                      </span>
                      <span className="inbox-item-meta">
                        {item.privateLessons ? 'Particulier' : item.classe || 'Classe'}
                        {item.lastBody ? ` : ${item.lastBody}` : ''}
                      </span>
                    </button>
                  ))}
                </section>
              ))
            : null}
        </div>
      </aside>

      <section className="messages inbox-thread" aria-label="Conversation">
        {!selected ? (
          <div className="empty">
            <img src="/site/images/fox_head.svg" alt="" />
            <p>{threads && threads.length === 0 ? 'Aucun élève pour l’instant.' : 'Choisir un élève pour ouvrir la conversation.'}</p>
          </div>
        ) : threadError && !thread ? (
          <LoadFailed message={threadError} onRetry={() => void loadThread(selected)} />
        ) : (
          <>
            <header className="messages-head">
              <div>
                <span className="kicker">{student ? (student.privateLessons ? 'Cours particuliers' : 'Élève de classe') : 'Conversation'}</span>
                <h1 className="display" style={{ fontSize: 30 }}>{student ? student.fullName || 'Élève' : ' '}</h1>
              </div>
              <p className="muted">{student ? [student.classe, student.email].filter(Boolean).join(' · ') : null}</p>
            </header>
            <MessageList messages={thread?.messages ?? null} loading="Chargement des messages" empty="Aucun message pour l’instant." />
            <Composer
              key={selected}
              fontSize={fontSize}
              placeholder="Écrire un message à l’élève"
              sendText={(kind, body) => api.teacherSend(selected, kind, body)}
              sendImage={(data, caption) => api.teacherImage(selected, data, caption)}
              onSent={added}
            />
          </>
        )}
      </section>
    </div>
  );
}

function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="empty fade-in">
      <img src="/site/images/fox_bug.png" alt="" />
      <p>{message}</p>
      <button type="button" className="btn btn-ghost" onClick={onRetry}>Réessayer</button>
    </div>
  );
}

/** Fil de messages, du plus ancien au plus récent ; descend tout en bas à chaque nouveau message. */
function MessageList({ messages, loading, empty }: { messages: Message[] | null; loading: string; empty: string }) {
  const listRef = useRef<HTMLDivElement>(null);
  const count = messages?.length ?? 0;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [count]);

  return (
    <div className="messages-list" ref={listRef} aria-live="polite">
      {!messages ? <p className="muted">{loading}</p> : null}
      {messages && messages.length === 0 ? <p className="muted">{empty}</p> : null}
      {messages?.map((message) => (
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
  );
}

type ComposerProps = {
  fontSize: number;
  placeholder: string;
  sendText: (kind: 'text' | 'code', body: string) => Promise<{ message: Message }>;
  sendImage: (data: string, caption: string) => Promise<{ message: Message }>;
  onSent: (message: Message) => void;
};

/** Zone d'envoi : texte, code (éditeur de l'application) ou image avec légende. */
function Composer({ fontSize, placeholder, sendText, sendImage, onSent }: ComposerProps) {
  const [mode, setMode] = useState<Mode>('text');
  const [text, setText] = useState('');
  const [code, setCode] = useState('');
  const [image, setImage] = useState<{ file: File; preview: string } | null>(null);
  const [caption, setCaption] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.preview);
  }, [image]);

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
        const result = await sendImage(await readAsBase64(image.file), caption.trim());
        onSent(result.message);
        setImage(null);
        setCaption('');
        if (fileRef.current) fileRef.current.value = '';
      } else {
        const result = await sendText(mode === 'code' ? 'code' : 'text', mode === 'code' ? code : text.trim());
        onSent(result.message);
        if (mode === 'code') setCode('');
        else setText('');
      }
    } catch (error) {
      setSendError(errorMessage(error));
    } finally {
      setSending(false);
    }
  };

  return (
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
          placeholder={placeholder}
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
  );
}
