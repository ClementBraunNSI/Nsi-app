"use client";

import { useState } from "react";
import Link from "@/components/Lien";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import {
  deleteDsCorrection,
  saveDsCorrection,
  type DsCorrection,
  type DsCorrectionSummary,
} from "@/app/actions/dsCorrections";
import type { DsCorrectionInput } from "@/lib/ds-corrections";
import { parisTime } from "@/lib/challenges";
import { scheduleLabel } from "./EvaluationsAdmin";
import { MarkdownField } from "./MarkdownField";

const parisDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });
const parisClock = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Liste des DS, formulaire d'ajout et de modification. Les textes viennent d'un fichier .md ou d'un collage. */
export default function DsCorrectionsAdmin({
  items,
  hiddenCount,
  classes,
  editing,
  startCreating,
  defaultClass,
}: {
  items: DsCorrectionSummary[];
  /** DS d'autres classes, masqués par la classe choisie dans la barre du haut. */
  hiddenCount: number;
  classes: string[];
  editing: DsCorrection | null;
  startCreating: boolean;
  defaultClass: string;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(startCreating && !editing);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const now = Date.now();

  const save = async (values: DsCorrectionInput) => {
    setBusy(true);
    setError(null);
    const result = await saveDsCorrection(editing?.id ?? null, values).catch(() => ({ ok: false as const, error: "Le DS n'a pas pu être enregistré." }));
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCreating(false);
    router.push("/admin/evaluations/ds");
    router.refresh();
  };

  const remove = async (item: DsCorrectionSummary) => {
    if (!window.confirm(`Supprimer « ${item.title} » ? Le sujet et la correction seront effacés définitivement.`)) return;
    setDeleting(item.id);
    setError(null);
    const result = await deleteDsCorrection(item.id).catch(() => ({ ok: false as const, error: "Le DS n'a pas pu être supprimé." }));
    setDeleting(null);
    if (!result.ok) setError(result.error);
    else if (editing?.id === item.id) router.push("/admin/evaluations/ds");
    else router.refresh();
  };

  const cancel = () => {
    setCreating(false);
    setError(null);
    if (editing) router.push("/admin/evaluations/ds");
  };

  return (
    <div className="space-y-6">
      {editing || creating ? (
        <section className="adm-eval-panel">
          <h2>{editing ? `Modifier « ${editing.title} »` : "Ajouter la correction d'un DS"}</h2>
          <DsForm
            classes={classes}
            initial={editing}
            defaultClass={defaultClass}
            busy={busy}
            submitLabel={editing ? "Enregistrer les modifications" : "Enregistrer le DS"}
            onSubmit={save}
            onCancel={cancel}
          />
          {error ? <p className="adm-eval-error">{error}</p> : null}
        </section>
      ) : (
        <div className="adm-eval-actions is-start">
          <button type="button" className="adm-eval-primary" onClick={() => setCreating(true)}>
            <Plus size={16} aria-hidden /> Ajouter la correction d&apos;un DS
          </button>
        </div>
      )}

      {error && !(editing || creating) ? <p className="adm-eval-error">{error}</p> : null}

      {items.length === 0 ? (
        <p className="admin-muted">
          Aucun DS enregistré{hiddenCount ? " pour cette classe" : ""}.
          {hiddenCount ? ` ${hiddenCount} autre${hiddenCount > 1 ? "s" : ""} pour d'autres classes.` : ""}
        </p>
      ) : (
        <ul className="adm-eval-list">
          {items.map((item) => {
            const visible = Date.parse(item.visibleAt) <= now;
            return (
              <li key={item.id} className="adm-eval-item ds-admin-item">
                <Link href={`/admin/evaluations/ds?modifier=${item.id}`} className="adm-eval-row">
                  <span className={`adm-eval-status ${visible ? "is-ouverte" : "is-programmee"}`}>{visible ? "Visible" : "Programmé"}</span>
                  <span className="min-w-0">
                    <b>{item.title}</b>
                    <small>
                      {item.classes.join(", ")} · {visible ? "visible depuis le" : "visible le"} {scheduleLabel(item.visibleAt)} ·{" "}
                      {[item.hasSubject ? "sujet" : null, item.hasCorrection ? "correction" : null].filter(Boolean).join(" et ") || "aucun texte"}
                    </small>
                  </span>
                  <span className="adm-eval-counts">
                    <Pencil size={14} aria-hidden /> Modifier
                  </span>
                </Link>
                <button
                  type="button"
                  className="adm-eval-delete"
                  disabled={deleting !== null}
                  onClick={() => void remove(item)}
                  aria-label={`Supprimer le DS ${item.title}`}
                  title="Supprimer le DS"
                >
                  {deleting === item.id ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Trash2 size={16} aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function DsForm({
  classes,
  initial,
  defaultClass,
  busy,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  classes: string[];
  initial: DsCorrection | null;
  defaultClass: string;
  busy: boolean;
  submitLabel: string;
  onSubmit: (values: DsCorrectionInput) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [chosen, setChosen] = useState<string[]>(initial?.classes ?? (defaultClass ? [defaultClass] : []));
  const [day, setDay] = useState(initial ? parisDay.format(new Date(initial.visibleAt)) : "");
  const [time, setTime] = useState(initial ? parisClock.format(new Date(initial.visibleAt)) : "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [correction, setCorrection] = useState(initial?.correction ?? "");
  const visibleAt = day && /^\d{2}:\d{2}$/.test(time) ? parisTime(day, Number(time.slice(0, 2)), Number(time.slice(3, 5))).toISOString() : null;
  const options = [...new Set([...classes, ...chosen])].sort();
  const ready = Boolean(title.trim() && chosen.length && visibleAt && (subject.trim() || correction.trim()));

  return (
    <form
      className="adm-eval-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!visibleAt) return;
        onSubmit({ title, classes: chosen, visibleAt, subject, correction });
      }}
    >
      <label>
        <span>Titre</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={200} />
      </label>
      <fieldset>
        <legend>Classes</legend>
        <div className="adm-eval-chips">
          {options.length === 0 ? <span className="admin-muted">Aucune classe enregistrée sur les comptes élèves.</span> : null}
          {options.map((classe) => (
            <label key={classe} className={chosen.includes(classe) ? "is-on" : ""}>
              <input
                type="checkbox"
                checked={chosen.includes(classe)}
                onChange={(event) => setChosen((prev) => (event.target.checked ? [...prev, classe] : prev.filter((value) => value !== classe)))}
              />
              {classe}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-4">
        <label className="adm-eval-short">
          <span>Date de mise à disposition</span>
          <input type="date" value={day} onChange={(event) => setDay(event.target.value)} required />
        </label>
        <label className="adm-eval-short">
          <span>Heure (heure de Paris)</span>
          <input type="time" value={time} onChange={(event) => setTime(event.target.value)} required step={300} />
        </label>
      </div>
      <p className="admin-muted">
        {visibleAt
          ? Date.parse(visibleAt) <= Date.now()
            ? "Date passée : le sujet et la correction seront visibles dès l'enregistrement."
            : `Sujet et correction visibles par les élèves le ${scheduleLabel(visibleAt)}, pas avant.`
          : "Avant cette date, les élèves ne voient ni le sujet ni la correction."}
      </p>

      <MarkdownField label="Sujet" value={subject} onChange={setSubject} />
      <MarkdownField label="Correction" value={correction} onChange={setCorrection} />

      <div className="adm-eval-actions">
        <button type="button" className="adm-eval-secondary" onClick={onCancel}>
          Annuler
        </button>
        <button type="submit" className="adm-eval-primary" disabled={busy || !ready}>
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null} {submitLabel}
        </button>
      </div>
    </form>
  );
}
