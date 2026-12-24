"use client";

import { useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { attachCopyFile, saveCopyDate, saveCopyGrades, type CopyDate, type CopyDateSettings, type CopyGrade, type CopyRow } from "@/app/actions/copies";
import { checkCopyFile, COPY_ACCEPT, COPY_BUCKET, matchStudent, readGrade, readPastedGrades, showGrade, type GradeInput } from "@/lib/student-copies";
import { supabase } from "@/lib/supabase";
import styles from "./Copies.module.css";

const showInput = (row: GradeInput) => (row.absent ? "abs" : row.points === null ? "" : showGrade(row.points));

type Notice = { tone: "ok" | "error"; text: string } | null;

/**
 * Notes d'une date : une case par élève, enregistrée en la quittant. Entrée et les flèches passent d'un élève à l'autre,
 * une colonne copiée d'un tableur se colle d'un coup, et les fichiers scannés se rangent d'après le nom de l'élève.
 */
export default function CopiesBoard({ date, rows: initial, corrections }: { date: CopyDate; rows: CopyRow[]; corrections: { id: string; title: string }[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries(initial.map((row) => [row.studentId, showInput(row)])));
  const [wrong, setWrong] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [settings, setSettings] = useState({ maxPoints: date.maxPoints, published: date.published, correctionId: date.correctionId });
  const [notice, setNotice] = useState<Notice>(null);
  const [unmatched, setUnmatched] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const picker = useRef<HTMLInputElement>(null);
  const target = useRef<string | null>(null);

  const students = useMemo(() => rows.map((row) => ({ id: row.studentId, name: row.name })), [rows]);
  const graded = rows.filter((row) => row.points !== null);
  const mean = graded.length ? graded.reduce((sum, row) => sum + row.points!, 0) / graded.length : null;
  const filled = rows.filter((row) => row.points !== null || row.absent).length;

  const mark = (id: string, on: boolean) => setBusy((current) => { const next = new Set(current); if (on) next.add(id); else next.delete(id); return next; });
  const patch = (changes: Map<string, Partial<CopyRow>>) => setRows((current) => current.map((row) => ({ ...row, ...changes.get(row.studentId) })));

  const save = async (grades: CopyGrade[]) => {
    const before = new Map(rows.map((row) => [row.studentId, row]));
    patch(new Map(grades.map(({ studentId, ...grade }) => [studentId, grade])));
    grades.forEach((grade) => mark(grade.studentId, true));
    const result = await saveCopyGrades(date.id, grades).catch(() => ({ ok: false as const, error: "Connexion perdue : les notes n'ont pas été enregistrées." }));
    grades.forEach((grade) => mark(grade.studentId, false));
    if (result.ok) return true;
    // Refusé : le tableau revient à ce qui est vraiment dans la base.
    patch(new Map(grades.map((grade) => [grade.studentId, before.get(grade.studentId)!])));
    setTexts((current) => ({ ...current, ...Object.fromEntries(grades.map((grade) => [grade.studentId, showInput(before.get(grade.studentId)!)])) }));
    setNotice({ tone: "error", text: result.error });
    return false;
  };

  const commit = (row: CopyRow) => {
    const grade = readGrade(texts[row.studentId] ?? "", settings.maxPoints);
    setWrong((current) => { const next = new Set(current); if (grade) next.delete(row.studentId); else next.add(row.studentId); return next; });
    if (!grade) return;
    setTexts((current) => ({ ...current, [row.studentId]: showInput(grade) }));
    if (grade.points !== row.points || grade.absent !== row.absent) void save([{ studentId: row.studentId, ...grade }]);
  };

  const move = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" || event.key === "Enter" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = inputs.current.get(rows[index + step]?.studentId ?? "");
    if (next) { next.focus(); next.select(); } else event.currentTarget.blur();
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>, index: number) => {
    const text = event.clipboardData.getData("text");
    if (!text.includes("\n") && !text.includes("\t")) return;
    event.preventDefault();
    const { grades, ignored } = readPastedGrades(text, students, index, settings.maxPoints);
    if (grades.length === 0) return setNotice({ tone: "error", text: "Aucune note reconnue dans le texte collé." });
    setTexts((current) => ({ ...current, ...Object.fromEntries(grades.map((grade) => [grade.studentId, showInput(grade)])) }));
    setWrong(new Set());
    void save(grades).then((ok) => {
      if (ok) setNotice({ tone: ignored.length ? "error" : "ok", text: `${grades.length} note${grades.length > 1 ? "s" : ""} enregistrée${grades.length > 1 ? "s" : ""}.${ignored.length ? ` Lignes non placées : ${ignored.join(" ; ")}` : ""}` });
    });
  };

  const upload = async (file: File, studentId: string) => {
    const check = checkCopyFile(file);
    if (!check.ok) return `${file.name} : ${check.error}`;
    mark(studentId, true);
    const path = `${studentId}/${crypto.randomUUID()}.${check.ext}`;
    const bucket = supabase.storage.from(COPY_BUCKET);
    const sent = await bucket.upload(path, file, { contentType: file.type, upsert: false, cacheControl: "0" });
    const result = sent.error ? { ok: false as const, error: "le fichier n'a pas pu être envoyé." } : await attachCopyFile(date.id, studentId, path);
    mark(studentId, false);
    if (!result.ok) {
      if (!sent.error) await bucket.remove([path]);
      return `${file.name} : ${result.error}`;
    }
    patch(new Map([[studentId, { filePath: path }]]));
    return null;
  };

  const receive = async (files: File[]) => {
    setNotice(null);
    const lost: File[] = [];
    const errors: string[] = [];
    let placed = 0;
    for (const file of files) {
      const student = matchStudent(file.name.replace(/\.[^.]+$/, ""), students);
      if (!student) { lost.push(file); continue; }
      const error = await upload(file, student.id);
      if (error) errors.push(error); else placed += 1;
    }
    setUnmatched((current) => [...current, ...lost]);
    if (errors.length) setNotice({ tone: "error", text: errors.join(" ") });
    else if (placed) setNotice({ tone: "ok", text: `${placed} copie${placed > 1 ? "s" : ""} rangée${placed > 1 ? "s" : ""}.` });
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void receive([...event.dataTransfer.files]);
  };

  const pick = (studentId: string | null) => {
    target.current = studentId;
    if (picker.current) { picker.current.multiple = studentId === null; picker.current.value = ""; picker.current.click(); }
  };
  const picked = async (files: File[]) => {
    const studentId = target.current;
    if (!files.length) return;
    if (studentId === null) return receive(files);
    const error = await upload(files[0], studentId);
    if (error) setNotice({ tone: "error", text: error });
  };

  const removeFile = async (row: CopyRow) => {
    if (!window.confirm(`Retirer la copie de ${row.name} ? Le fichier sera effacé définitivement.`)) return;
    mark(row.studentId, true);
    const result = await attachCopyFile(date.id, row.studentId, null).catch(() => ({ ok: false as const, error: "La copie n'a pas pu être retirée." }));
    mark(row.studentId, false);
    if (result.ok) patch(new Map([[row.studentId, { filePath: null }]]));
    else setNotice({ tone: "error", text: result.error });
  };

  const change = async (next: CopyDateSettings) => {
    const before = settings;
    setSettings({ ...settings, ...next });
    const result = await saveCopyDate(date.id, next).catch(() => ({ ok: false as const, error: "Le réglage n'a pas pu être enregistré." }));
    if (result.ok) return router.refresh();
    setSettings(before);
    setNotice({ tone: "error", text: result.error });
  };

  const openFile = async (path: string) => {
    const { data } = await supabase.storage.from(COPY_BUCKET).createSignedUrl(path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
    else setNotice({ tone: "error", text: "La copie n'a pas pu être ouverte." });
  };

  return (
    <section className={styles.board} aria-label="Notes des élèves" data-over={over || undefined} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={(event) => { if (event.currentTarget === event.target) setOver(false); }} onDrop={drop}>
      <header className={styles.settings}>
        <label>
          Barème
          <input
            type="number"
            min={1}
            max={100}
            defaultValue={settings.maxPoints}
            onBlur={(event) => { const value = Number(event.target.value); if (value !== settings.maxPoints) void change({ maxPoints: value }); }}
          />
        </label>
        <label className={styles.correction}>
          Correction associée
          <select value={settings.correctionId ?? ""} onChange={(event) => void change({ correctionId: event.target.value || null })}>
            <option value="">Aucune</option>
            {corrections.map((item) => (
              <option key={item.id} value={item.id}>{item.title}</option>
            ))}
          </select>
        </label>
        <button type="button" className={settings.published ? styles.secondary : styles.primary} onClick={() => void change({ published: !settings.published })}>
          {settings.published ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
          {settings.published ? "Masquer aux élèves" : "Publier les notes"}
        </button>
      </header>
      <p className={styles.summary}>
        {filled} élève{filled > 1 ? "s" : ""} sur {rows.length}
        {mean !== null ? `, moyenne ${showGrade(mean)} sur ${settings.maxPoints}` : ""}. {settings.published ? "Chaque élève voit sa note et sa copie." : "Rien n'est visible par les élèves."}
      </p>

      <button type="button" className={styles.drop} onClick={() => pick(null)}>
        <Upload size={18} aria-hidden />
        <span>
          <b>Déposer les copies scannées</b>
          <small>Un fichier par élève, avec son nom et son prénom dans le nom du fichier. PDF ou image, 10 Mo au plus.</small>
        </span>
      </button>
      <input ref={picker} type="file" accept={COPY_ACCEPT} hidden onChange={(event) => void picked([...(event.target.files ?? [])])} />

      {notice ? <p className={notice.tone === "ok" ? styles.ok : styles.error} role="status">{notice.text}</p> : null}
      {unmatched.length > 0 ? (
        <ul className={styles.unmatched} aria-label="Copies sans élève reconnu">
          {unmatched.map((file) => (
            <li key={file.name}>
              <span>{file.name}</span>
              <select
                defaultValue=""
                aria-label={`Élève de la copie ${file.name}`}
                onChange={(event) => {
                  const id = event.target.value;
                  setUnmatched((current) => current.filter((item) => item !== file));
                  void upload(file, id).then((error) => { if (error) setNotice({ tone: "error", text: error }); });
                }}
              >
                <option value="" disabled>Choisir l&apos;élève</option>
                {students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
              </select>
              <button type="button" aria-label={`Ne pas garder ${file.name}`} onClick={() => setUnmatched((current) => current.filter((item) => item !== file))}><Trash2 size={15} aria-hidden /></button>
            </li>
          ))}
        </ul>
      ) : null}

      <table className={styles.table}>
        <thead>
          <tr><th scope="col">Élève</th><th scope="col">Note sur {settings.maxPoints}</th><th scope="col">Commentaire pour l&apos;élève</th><th scope="col">Copie</th></tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.studentId}>
              <th scope="row">{row.name}{date.classes.length > 1 ? <small>{row.classe}</small> : null}</th>
              <td>
                <input
                  ref={(element) => { if (element) inputs.current.set(row.studentId, element); else inputs.current.delete(row.studentId); }}
                  className={styles.grade}
                  value={texts[row.studentId] ?? ""}
                  inputMode="decimal"
                  aria-label={`Note de ${row.name}`}
                  aria-invalid={wrong.has(row.studentId) || undefined}
                  title={wrong.has(row.studentId) ? `Une note de 0 à ${settings.maxPoints}, ou « abs »` : undefined}
                  onChange={(event) => setTexts((current) => ({ ...current, [row.studentId]: event.target.value }))}
                  onBlur={() => commit(row)}
                  onKeyDown={(event) => move(event, index)}
                  onPaste={(event) => paste(event, index)}
                />
              </td>
              <td>
                <input
                  className={styles.comment}
                  defaultValue={row.comment}
                  maxLength={1000}
                  aria-label={`Commentaire pour ${row.name}`}
                  onBlur={(event) => { const comment = event.target.value.trim(); if (comment !== row.comment) void save([{ studentId: row.studentId, points: row.points, absent: row.absent, comment }]); }}
                />
              </td>
              <td className={styles.file}>
                {busy.has(row.studentId) ? (
                  <Loader2 size={16} className="animate-spin" aria-label="Enregistrement" />
                ) : row.filePath ? (
                  <>
                    <button type="button" onClick={() => void openFile(row.filePath!)}><FileText size={16} aria-hidden /> Ouvrir</button>
                    <button type="button" aria-label={`Retirer la copie de ${row.name}`} onClick={() => void removeFile(row)}><Trash2 size={15} aria-hidden /></button>
                  </>
                ) : (
                  <button type="button" aria-label={`Ajouter la copie de ${row.name}`} onClick={() => pick(row.studentId)}><Upload size={15} aria-hidden /> Ajouter</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 ? <p className={styles.summary}>Aucun élève dans {date.classes.join(", ")}.</p> : null}
      {filled === rows.length && rows.length > 0 && !settings.published ? <p className={styles.ok}><Check size={15} aria-hidden /> Toutes les notes sont saisies : il reste à les publier.</p> : null}
    </section>
  );
}
