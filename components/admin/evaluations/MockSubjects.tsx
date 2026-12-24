"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, FileUp, Link2Off, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import type { AdminAssessment } from "@/app/actions/classInfo";
import {
  deleteMockSubject,
  getMockSubject,
  linkMockSubject,
  orderMockSubjects,
  saveMockSubject,
  setMockCorrection,
  unlinkMockSubject,
  type MockSubject,
  type MockSubjectBoard,
  type MockSubjectLink,
  type MockSubjectSummary,
} from "@/app/actions/mockSubjects";
import { DsMarkdown } from "@/components/ds/DsMarkdown";
import { parisTime } from "@/lib/challenges";
import { ASSESSMENT_LABELS, formatAssessmentDate } from "@/lib/class-info";
import { isCorrectionFile, MOCK_MAX_ORIGIN, splitMarkdownTitle, type CorrectionRelease, type MockSubjectInput } from "@/lib/mock-subjects";
import { DS_MAX_MARKDOWN } from "@/lib/ds-corrections";
import { scheduleLabel } from "./EvaluationsAdmin";
import { MarkdownField } from "./MarkdownField";
import styles from "./MockSubjects.module.css";

type Outcome = { ok: true } | { ok: false; error: string };

const parisDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });
const parisClock = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dateName = (item: AdminAssessment) => `${ASSESSMENT_LABELS[item.kind]} du ${formatAssessmentDate(item.day, null)} (${item.classes.join(", ")})`;

/** Lance une action, affiche son erreur, puis relit la page. */
function useActions() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (action: () => Promise<Outcome>) => {
    setBusy(true);
    setError(null);
    const result = await action().catch((): Outcome => ({ ok: false, error: "L'action n'a pas abouti. Réessayer dans un instant." }));
    setBusy(false);
    if (!result.ok) setError(result.error);
    router.refresh();
    return result.ok;
  };
  return { busy, error, run };
}

// ---------- Aperçu ----------

/** Le sujet et sa correction, tels que l'élève les verra. */
function Preview({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [subject, setSubject] = useState<MockSubject | null | undefined>(undefined);
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    getMockSubject(id).then(setSubject, () => setSubject(null));
  }, [id]);
  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="apercu-sujet" onClose={onClose} onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
      <div className={styles.dialogTop}>
        <h2 id="apercu-sujet">{title}</h2>
        <button type="button" className="adm-eval-icon" aria-label="Fermer l'aperçu" onClick={() => dialog.current?.close()}>
          <X size={18} aria-hidden />
        </button>
      </div>
      <div className={styles.dialogBody}>
        {subject === undefined ? <p className="admin-muted">Chargement du sujet.</p> : null}
        {subject === null ? <p className="adm-eval-error">Le sujet n&apos;a pas pu être lu.</p> : null}
        {subject ? (
          <>
            <h3>Sujet</h3>
            <DsMarkdown source={subject.subject} />
            <h3>Correction</h3>
            {subject.correction.trim() ? <DsMarkdown source={subject.correction} /> : <p className="admin-muted">Aucune correction.</p>}
          </>
        ) : null}
      </div>
    </dialog>
  );
}

// ---------- Ajout et modification ----------

function Editor({ initial, onDone, onCancel, assessmentId }: { initial: MockSubject | null; assessmentId: string | null; onDone: () => void; onCancel: () => void }) {
  const { busy, error, run } = useActions();
  const fileRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<MockSubjectInput>({
    title: initial?.title ?? "",
    origin: initial?.origin ?? "",
    subject: initial?.subject ?? "",
    correction: initial?.correction ?? "",
  });
  const [fileError, setFileError] = useState<string | null>(null);
  const set = (patch: Partial<MockSubjectInput>) => setValues((current) => ({ ...current, ...patch }));

  /** Le titre « # … » du fichier du sujet remplit le titre s'il est vide, et sort du texte affiché. */
  const readSubject = (text: string) => {
    const { title, body } = splitMarkdownTitle(text);
    setValues((current) => ({ ...current, title: current.title.trim() ? current.title : title.slice(0, 200) }));
    return body;
  };
  const readCorrection = (text: string) => splitMarkdownTitle(text).body;

  const importFiles = async (files: File[]) => {
    setFileError(null);
    if (files.length === 0) return;
    const corrections = files.filter((file) => isCorrectionFile(file.name));
    const subjects = files.filter((file) => !isCorrectionFile(file.name));
    if (corrections.length > 1 || subjects.length > 1) {
      setFileError("Choisir un fichier de sujet et, s'il existe, un fichier de correction dont le nom contient « correction ».");
      return;
    }
    if (files.some((file) => file.size > DS_MAX_MARKDOWN * 4)) {
      setFileError("Fichier trop lourd.");
      return;
    }
    const replaced = [subjects.length && values.subject.trim() ? "le sujet" : "", corrections.length && values.correction.trim() ? "la correction" : ""].filter(Boolean);
    if (replaced.length > 0 && !window.confirm(`Remplacer ${replaced.join(" et ")} par le contenu des fichiers choisis ?`)) return;
    const [subject, correction] = await Promise.all([subjects[0]?.text(), corrections[0]?.text()]);
    if ((subject?.length ?? 0) > DS_MAX_MARKDOWN || (correction?.length ?? 0) > DS_MAX_MARKDOWN) {
      setFileError("Un fichier dépasse 200 000 caractères.");
      return;
    }
    if (subject !== undefined) set({ subject: readSubject(subject) });
    if (correction !== undefined) set({ correction: readCorrection(correction) });
  };

  const save = () =>
    run(async () => {
      const saved = await saveMockSubject(initial?.id ?? null, values);
      if (!saved.ok) return saved;
      return assessmentId ? linkMockSubject(assessmentId, saved.id) : { ok: true };
    }).then((ok) => ok && onDone());

  return (
    <div className={`adm-eval-panel ${styles.editor}`}>
      <h2>{initial ? `Modifier « ${initial.title} »` : "Nouveau sujet blanc"}</h2>
      <form
        className="adm-eval-form"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="adm-eval-actions is-start">
          <button type="button" className="adm-eval-secondary" onClick={() => fileRef.current?.click()}>
            <FileUp size={15} aria-hidden /> Importer le sujet et sa correction (.md)
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            onChange={(event) => {
              void importFiles([...(event.target.files ?? [])]);
              event.target.value = "";
            }}
          />
        </div>
        {fileError ? <p className="adm-eval-error">{fileError}</p> : null}
        <label>
          <span>Titre</span>
          <input value={values.title} maxLength={200} required onChange={(event) => set({ title: event.target.value })} />
        </label>
        <label className="adm-eval-short">
          <span>Année ou origine (facultatif)</span>
          <input value={values.origin} maxLength={MOCK_MAX_ORIGIN} placeholder="Année 2025-2026" onChange={(event) => set({ origin: event.target.value })} />
        </label>
        <MarkdownField label="Sujet" value={values.subject} onChange={(subject) => set({ subject })} onFile={readSubject} />
        <MarkdownField label="Correction" value={values.correction} onChange={(correction) => set({ correction })} onFile={readCorrection} />
        <p className="admin-muted">La correction reste fermée tant qu&apos;elle n&apos;est pas ouverte pour une date.</p>
        {error ? <p className="adm-eval-error">{error}</p> : null}
        <div className="adm-eval-actions">
          <button type="button" className="adm-eval-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button type="submit" className="adm-eval-primary" disabled={busy || !values.title.trim() || !values.subject.trim()}>
            {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null} {initial ? "Enregistrer" : assessmentId ? "Ajouter à cette date" : "Ajouter"}
          </button>
        </div>
      </form>
    </div>
  );
}

/** Ouvre l'éditeur sur un sujet existant : son texte n'est lu qu'à ce moment. */
function useEditor() {
  const [editing, setEditing] = useState<{ subject: MockSubject | null } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const edit = async (id: string) => {
    setLoading(id);
    setError(null);
    const subject = await getMockSubject(id).catch(() => null);
    setLoading(null);
    if (subject) setEditing({ subject });
    else setError("Le sujet n'a pas pu être lu.");
  };
  return { editing, loading, error, edit, create: () => setEditing({ subject: null }), close: () => setEditing(null) };
}

// ---------- Ouverture de la correction ----------

function CorrectionControl({ link, disabled, onSave }: { link: MockSubjectLink; disabled: boolean; onSave: (release: CorrectionRelease, at: string | null) => void }) {
  const at = link.correctionAt;
  const saved: CorrectionRelease = !at ? "fermee" : Date.parse(at) <= Date.now() ? "maintenant" : "date";
  const [choice, setChoice] = useState<CorrectionRelease>(saved);
  const [day, setDay] = useState(at ? parisDay.format(new Date(at)) : "");
  const [time, setTime] = useState(at ? parisClock.format(new Date(at)) : "18:00");
  useEffect(() => setChoice(saved), [saved, at]);
  const chosen = day && /^\d{2}:\d{2}$/.test(time) ? parisTime(day, Number(time.slice(0, 2)), Number(time.slice(3, 5))).toISOString() : null;

  return (
    <div className={styles.release}>
      <select
        aria-label="Correction pour cette date"
        value={choice}
        disabled={disabled}
        onChange={(event) => {
          const next = event.target.value as CorrectionRelease;
          setChoice(next);
          if (next !== "date") onSave(next, null);
        }}
      >
        <option value="fermee">Correction fermée</option>
        <option value="maintenant">Correction ouverte</option>
        <option value="date">Ouvrir la correction le…</option>
      </select>
      {choice === "date" ? (
        <>
          <input type="date" aria-label="Jour d'ouverture" value={day} onChange={(event) => setDay(event.target.value)} />
          <input type="time" aria-label="Heure d'ouverture (heure de Paris)" value={time} step={300} onChange={(event) => setTime(event.target.value)} />
          <button type="button" className="adm-eval-secondary" disabled={disabled || !chosen || (saved === "date" && chosen === new Date(at!).toISOString())} onClick={() => onSave("date", chosen)}>
            Valider
          </button>
        </>
      ) : null}
      {at && saved !== "fermee" ? (
        <small>
          {saved === "maintenant" ? "Lisible depuis le" : "Lisible à partir du"} {scheduleLabel(at)}
        </small>
      ) : null}
    </div>
  );
}

// ---------- Sujets d'une date annoncée ----------

/** Sous une date annoncée : ses sujets blancs, leur ordre et l'ouverture de chaque correction. */
export function MockSubjectsOfDate({ assessment, board }: { assessment: AdminAssessment; board: MockSubjectBoard }) {
  const { busy, error, run } = useActions();
  const editor = useEditor();
  const [preview, setPreview] = useState<MockSubjectSummary | null>(null);
  const byId = new Map(board.subjects.map((subject) => [subject.id, subject]));
  const linked = board.links
    .filter((link) => link.assessmentId === assessment.id && byId.has(link.subjectId))
    .sort((a, b) => a.position - b.position)
    .map((link) => ({ link, subject: byId.get(link.subjectId)! }));
  const free = board.subjects.filter((subject) => !linked.some((item) => item.subject.id === subject.id));

  const move = (index: number, by: 1 | -1) => {
    const ids = linked.map((item) => item.subject.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    void run(() => orderMockSubjects(assessment.id, ids));
  };

  return (
    <div className={styles.box}>
      <h3>Sujets blancs</h3>
      {linked.length > 0 ? (
        <ul className={styles.list}>
          {linked.map(({ link, subject }, index) => (
            <li key={subject.id} className={styles.row}>
              <div>
                <b>{subject.title}</b>
                {subject.origin ? <small>{subject.origin}</small> : null}
              </div>
              {subject.hasCorrection ? (
                <CorrectionControl link={link} disabled={busy} onSave={(release, at) => void run(() => setMockCorrection(assessment.id, subject.id, release, at))} />
              ) : (
                <small>Sans correction</small>
              )}
              <div className={styles.buttons}>
                {linked.length > 1 ? (
                  <>
                    <button type="button" className="adm-eval-icon" title="Monter" aria-label={`Monter ${subject.title}`} disabled={busy || index === 0} onClick={() => move(index, -1)}>
                      <ArrowUp size={16} />
                    </button>
                    <button type="button" className="adm-eval-icon" title="Descendre" aria-label={`Descendre ${subject.title}`} disabled={busy || index === linked.length - 1} onClick={() => move(index, 1)}>
                      <ArrowDown size={16} />
                    </button>
                  </>
                ) : null}
                <button type="button" className="adm-eval-icon" title="Aperçu" aria-label={`Aperçu de ${subject.title}`} onClick={() => setPreview(subject)}>
                  <Eye size={16} />
                </button>
                <button type="button" className="adm-eval-icon" title="Modifier" aria-label={`Modifier ${subject.title}`} disabled={editor.loading !== null} onClick={() => void editor.edit(subject.id)}>
                  {editor.loading === subject.id ? <Loader2 size={16} className="animate-spin" /> : <Pencil size={16} />}
                </button>
                <button type="button" className="adm-eval-icon" title="Retirer de cette date" aria-label={`Retirer ${subject.title} de cette date`} disabled={busy} onClick={() => void run(() => unlinkMockSubject(assessment.id, subject.id))}>
                  <Link2Off size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {error || editor.error ? <p className="adm-eval-error">{error ?? editor.error}</p> : null}
      {editor.editing ? (
        <Editor key={editor.editing.subject?.id ?? "nouveau"} initial={editor.editing.subject} assessmentId={editor.editing.subject ? null : assessment.id} onDone={editor.close} onCancel={editor.close} />
      ) : (
        <div className={styles.add}>
          <button type="button" className="adm-eval-secondary" onClick={editor.create}>
            <Plus size={15} aria-hidden /> Ajouter un sujet blanc
          </button>
          {free.length > 0 ? (
            <select aria-label="Associer un sujet déjà enregistré" value="" disabled={busy} onChange={(event) => event.target.value && void run(() => linkMockSubject(assessment.id, event.target.value))}>
              <option value="">Associer un sujet déjà enregistré…</option>
              {free.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.title}
                  {subject.origin ? ` (${subject.origin})` : ""}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      )}
      {preview ? <Preview id={preview.id} title={preview.title} onClose={() => setPreview(null)} /> : null}
    </div>
  );
}

// ---------- Tous les sujets ----------

/** Tous les sujets enregistrés, associés ou non : pour en modifier un, en supprimer un ou en préparer un à l'avance. */
export function MockSubjectLibrary({ assessments, board }: { assessments: AdminAssessment[]; board: MockSubjectBoard }) {
  const { busy, error, run } = useActions();
  const editor = useEditor();
  const [preview, setPreview] = useState<MockSubjectSummary | null>(null);
  const uses = (id: string) => {
    const dates = board.links.filter((link) => link.subjectId === id).map((link) => assessments.find((item) => item.id === link.assessmentId));
    const known = dates.flatMap((item) => (item ? [dateName(item)] : []));
    const others = dates.length - known.length;
    return [...known, ...(others ? [`${others} autre${others > 1 ? "s" : ""} date${others > 1 ? "s" : ""}`] : [])].join(", ") || "Associé à aucune date";
  };
  const remove = (subject: MockSubjectSummary) => {
    if (window.confirm(`Supprimer « ${subject.title} » ? Le sujet et sa correction seront effacés définitivement, pour toutes les dates : ${uses(subject.id)}.`)) {
      void run(() => deleteMockSubject(subject.id));
    }
  };

  return (
    <details className={styles.library} open={editor.editing ? true : undefined}>
      <summary>Tous les sujets blancs ({board.subjects.length})</summary>
      {board.subjects.length > 0 ? (
        <ul className={styles.list}>
          {board.subjects.map((subject) => (
            <li key={subject.id} className={styles.row}>
              <div>
                <b>{subject.title}</b>
                <small>{[subject.origin, subject.hasCorrection ? "" : "Sans correction", uses(subject.id)].filter(Boolean).join(" · ")}</small>
              </div>
              <span />
              <div className={styles.buttons}>
                <button type="button" className="adm-eval-icon" title="Aperçu" aria-label={`Aperçu de ${subject.title}`} onClick={() => setPreview(subject)}>
                  <Eye size={16} />
                </button>
                <button type="button" className="adm-eval-icon" title="Modifier" aria-label={`Modifier ${subject.title}`} disabled={editor.loading !== null} onClick={() => void editor.edit(subject.id)}>
                  {editor.loading === subject.id ? <Loader2 size={16} className="animate-spin" /> : <Pencil size={16} />}
                </button>
                <button type="button" className="adm-eval-icon" title="Supprimer le sujet" aria-label={`Supprimer ${subject.title}`} disabled={busy} onClick={() => remove(subject)}>
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {error || editor.error ? <p className="adm-eval-error">{error ?? editor.error}</p> : null}
      {editor.editing ? (
        <Editor key={editor.editing.subject?.id ?? "nouveau"} initial={editor.editing.subject} assessmentId={null} onDone={editor.close} onCancel={editor.close} />
      ) : (
        <div className={styles.add}>
          <button type="button" className="adm-eval-secondary" onClick={editor.create}>
            <Plus size={15} aria-hidden /> Préparer un sujet sans date
          </button>
        </div>
      )}
      {preview ? <Preview id={preview.id} title={preview.title} onClose={() => setPreview(null)} /> : null}
    </details>
  );
}
