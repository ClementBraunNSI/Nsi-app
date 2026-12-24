"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Send } from "lucide-react";
import { sendStudentMessage, type EspaceMessage } from "@/app/actions/espace";
import { sendStudentCodeMessage, sendStudentImageMessage, type SentMessage } from "@/app/actions/messaging";
import { AttachmentButton } from "@/components/messaging/AttachmentButton";
import { MessageContent } from "@/components/messaging/MessageContent";
import { Button } from "@/components/ui";
import styles from "./Espace.module.css";

const sentAt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** Messagerie avec l'enseignant : texte, code ou image. */
export function Messages({ initial, studentId, teacher }: { initial: EspaceMessage[]; studentId: string; teacher: { full_name: string } | null }) {
  const [messages, setMessages] = useState(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const thread = useRef<HTMLDivElement>(null);

  // Le dernier message est toujours visible, sans faire défiler la page.
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages.length]);

  const add = (message: SentMessage) => {
    setError(null);
    setMessages((current) => [...current, { ...message, mine: true }]);
  };

  const send = () => {
    const text = draft.trim();
    if (text.length < 2 || pending) return;
    start(async () => {
      const result = await sendStudentMessage(text).catch(() => ({ error: "network" }));
      if (result.error) {
        setError("Le message n'a pas pu être envoyé.");
        return;
      }
      setDraft("");
      add({ id: `local-${Date.now()}`, sender_id: studentId, body: text, created_at: new Date().toISOString(), kind: "text", image_url: null });
    });
  };

  return (
    <section aria-labelledby="espace-messages" className={styles.block}>
      <h2 id="espace-messages">Messages</h2>
      <div className={styles.messages}>
        {messages.length > 0 ? (
          <div ref={thread} className={styles.thread} role="log" aria-label="Conversation avec l'enseignant" tabIndex={0}>
            {messages.map((message) => (
              <div key={message.id} className={`${styles.bubble}${message.mine ? ` ${styles.mine}` : ""}`}>
                <span className="sr-only">{message.mine ? "Message envoyé : " : "Message reçu : "}</span>
                <MessageContent kind={message.kind} body={message.body} imageUrl={message.image_url} mine={message.mine} />
                <time dateTime={message.created_at}>{sentAt.format(new Date(message.created_at))}</time>
              </div>
            ))}
          </div>
        ) : null}
        <div className={styles.compose}>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                send();
              }
            }}
            maxLength={2000}
            rows={messages.length > 0 ? 1 : 2}
            aria-label="Message"
            placeholder={messages.length > 0 ? "Écrire un message" : "Poser une question, signaler une absence. Le trombone joint du code ou une image."}
          />
          {teacher ? (
            <AttachmentButton studentId={studentId} disabled={pending} sendCode={sendStudentCodeMessage} sendImage={sendStudentImageMessage} onSent={add} />
          ) : null}
          <Button size="sm" onClick={send} disabled={pending || draft.trim().length < 2} aria-label="Envoyer le message" title="Envoyer (Ctrl + Entrée)">
            <Send size={16} aria-hidden />
          </Button>
        </div>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
