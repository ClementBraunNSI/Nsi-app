"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import Link from "@/components/Lien";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { Check, ChevronDown, X } from "lucide-react";
import ResourceKindIcon from "@/components/ResourceKindIcon";
import { chapterImageFromData, dansLePaysage } from "@/lib/chapter-utils";
import { CHASSE_BASE_IMAGE } from "@/lib/chasse-project-editions";
import { GROUP_EXTRA_LINKS } from "@/lib/course-groups";
import { chapterSummary, KIND_LABELS, KIND_ORDER, type Chapter, type ChapterRow, type RowItem } from "@/lib/chapter-rows";

/** Fenêtre native : Échap, piège à focus et retour du focus sont ceux du navigateur. */
function Dialog({ className, labelledBy, onClose, children }: { className: string; labelledBy: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open) return;
    element.showModal();
    element.querySelector<HTMLElement>('[aria-current="true"], .lvl-pick-opt')?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={className}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target === event.currentTarget || target.closest("a, .lvl-x")) event.currentTarget.close();
      }}
    >
      <div className="lvl-dialog-in">{children}</div>
    </dialog>
  );
}

const CloseButton = () => (
  <button type="button" className="lvl-x" aria-label="Fermer">
    <X size={18} aria-hidden />
  </button>
);

function extraLinks(row: ChapterRow) {
  const groupId = row.items.length > 1 ? row.items[0].group?.id : undefined;
  return [
    ...row.annexes.map(({ href, label }) => ({ href, label })),
    ...((groupId && GROUP_EXTRA_LINKS[groupId]) || []),
  ];
}

function VersionPicker({ row, onClose }: { row: ChapterRow; onClose: () => void }) {
  const extras = extraLinks(row);
  return (
    <Dialog className="lvl-dialog" labelledBy="lvl-versions-titre" onClose={onClose}>
      <CloseButton />
      <p className="text-xs font-semibold text-[var(--accent)]">Choisir la version</p>
      <h2 id="lvl-versions-titre" className="mt-1 pr-10 text-2xl font-semibold tracking-tight text-[var(--fg)]">
        {row.name}
      </h2>
      <div className="lvl-pick">
        {row.items.map((item) => (
          <Link key={item.href} href={item.href} className="lvl-pick-opt">
            <span className="lvl-pick-pic">
              <Image src={item.group?.image || CHASSE_BASE_IMAGE} alt="" fill className="object-contain p-1" sizes="200px" />
              {item.group?.code ? <i>{item.group.code}</i> : null}
            </span>
            <span className="min-w-0">
              <b>{item.label}</b>
              <small>{item.title}</small>
            </span>
          </Link>
        ))}
      </div>
      {extras.length > 0 ? (
        <div className="lvl-pick-extras">
          {extras.map((extra) => (
            <Link key={extra.href} href={extra.href}>
              {extra.label}
            </Link>
          ))}
        </div>
      ) : null}
    </Dialog>
  );
}

function ResourceButton({ item, row }: { item: RowItem; row: ChapterRow }) {
  const complete = item.done > 0 && item.done >= item.exercises;
  const count = item.done > 0 ? `${item.done}/${item.exercises}` : item.kind === "exercices" && item.exercises > 0 ? String(item.exercises) : null;
  const spoken =
    item.done > 0
      ? `, ${item.done} exercice${item.done > 1 ? "s" : ""} sur ${item.exercises} validé${item.done > 1 ? "s" : ""}`
      : count
        ? `, ${count} exercice${item.exercises > 1 ? "s" : ""}`
        : "";
  return (
    <Link
      href={item.href}
      title={item.title}
      aria-label={`${item.label} : ${row.name}${spoken}`}
      className={`lvl-btn is-${item.kind}`}
      style={item.done > 0 ? ({ "--p": `${Math.round((item.done / item.exercises) * 100)}%` } as CSSProperties) : undefined}
    >
      {complete ? <Check size={15} aria-hidden /> : <ResourceKindIcon kind={item.kind} />}
      <span>{item.label}</span>
      {count ? <em>{count}</em> : null}
    </Link>
  );
}

function NotionRow({ row, kinds, onVersions }: { row: ChapterRow; kinds: typeof KIND_ORDER; onVersions: () => void }) {
  const extras = row.versions ? [] : extraLinks(row);
  return (
    <div className="lvl-row" role="listitem">
      <div className="lvl-notion">
        {row.versions ? (
          <button type="button" className="lvl-name" aria-haspopup="dialog" onClick={onVersions}>
            {row.name}
          </button>
        ) : (
          <Link href={row.items[0].href} className="lvl-name">
            {row.name}
          </Link>
        )}
        {row.description ? <p>{row.description}</p> : null}
        {extras.length > 0 ? (
          <div className="lvl-extras">
            {extras.map((extra) => (
              <Link key={extra.href} href={extra.href}>
                {extra.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
      {kinds.map((kind) => (
        <div key={kind} className="lvl-cell">
          {row.versions && kind === row.items[0].kind ? (
            <button type="button" className={`lvl-btn is-${kind}`} aria-haspopup="dialog" aria-label={`Choisir la version : ${row.name}`} onClick={onVersions}>
              <ResourceKindIcon kind={kind} />
              <span>Choisir la version</span>
              <em>{row.items.map((item) => item.group?.code).filter(Boolean).join(" ")}</em>
            </button>
          ) : null}
          {row.versions ? null : row.items.filter((item) => item.kind === kind).map((item) => <ResourceButton key={item.href} item={item} row={row} />)}
        </div>
      ))}
    </div>
  );
}

type Props = {
  chapters: Chapter[];
  /** Dossier de contenu du niveau : choisit les illustrations des chapitres. */
  folder: string;
};

/**
 * Chapitres d'un niveau à gauche (fenêtre du bas sur téléphone), notions du chapitre choisi à droite.
 * Le chapitre est dans l'adresse (?chapitre=…) : le retour depuis une fiche et un lien partagé l'ouvrent directement.
 */
export default function LevelChapters({ chapters, folder }: Props) {
  const pathname = usePathname();
  const wanted = useSearchParams().get("chapitre");
  const index = Math.max(0, chapters.findIndex((chapter) => chapter.id === wanted));
  const chapter = chapters[index];

  const panel = useRef<HTMLDivElement>(null);
  const [listOpen, setListOpen] = useState(false);
  const [versions, setVersions] = useState<ChapterRow | null>(null);
  const closeList = useCallback(() => setListOpen(false), []);
  const closeVersions = useCallback(() => setVersions(null), []);

  const select = (event: MouseEvent<HTMLAnchorElement>) => {
    // Ctrl, Maj ou Cmd + clic : le lien s'ouvre normalement, dans un autre onglet.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.replaceState(null, "", event.currentTarget.href);
    const box = panel.current;
    if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" });
  };

  const list = chapters.map((item) => {
    const image = chapterImageFromData(folder, item.name);
    const active = item.id === chapter.id;
    return (
      <a
        key={item.id}
        href={`${pathname}?chapitre=${item.id}`}
        onClick={select}
        aria-current={active ? "true" : undefined}
        className={`lvl-chapter${active ? " is-active" : ""}${item.isPrivate ? " is-private" : ""}`}
      >
        <span className="lvl-thumb">{image ? <Image src={dansLePaysage(image)} alt="" fill className="object-contain p-0.5" sizes="64px" /> : null}</span>
        <b>{item.name}</b>
        <small>
          {item.total}
          <span className="sr-only"> fiche{item.total > 1 ? "s" : ""}</span>
        </small>
      </a>
    );
  });

  const image = chapterImageFromData(folder, chapter.name);
  const kinds = KIND_ORDER.filter((kind) => chapter.rows.some((row) => (row.versions ? row.items[0].kind === kind : row.items.some((item) => item.kind === kind))));

  return (
    <div ref={panel} className="lvl-panel sur-sol">
      <nav className="lvl-chapters" aria-label="Chapitres">
        <div>
          <p>Chapitres</p>
          {list}
        </div>
      </nav>

      <button type="button" className="lvl-choose" aria-haspopup="dialog" onClick={() => setListOpen(true)}>
        {image ? <Image src={dansLePaysage(image)} alt="" width={74} height={55} /> : null}
        <span>
          <small>
            Chapitre {index + 1} sur {chapters.length}
          </small>
          <b>{chapter.name}</b>
        </span>
        <ChevronDown size={20} aria-hidden />
      </button>

      <section className="lvl-body" aria-labelledby="lvl-chapitre">
        <div className="lvl-title" aria-live="polite">
          <h2 id="lvl-chapitre">{chapter.name}</h2>
          <p>{chapterSummary(chapter)}</p>
        </div>

        <div className="lvl-table" role="list" style={{ "--cols": kinds.length } as CSSProperties}>
          <div className="lvl-cols" aria-hidden>
            <span>Notion</span>
            {kinds.map((kind) => (
              <span key={kind}>{KIND_LABELS[kind]}</span>
            ))}
          </div>
          {chapter.rows.map((row) => (
            <NotionRow key={row.key} row={row} kinds={kinds} onVersions={() => setVersions(row)} />
          ))}
        </div>
      </section>

      {listOpen ? (
        <Dialog className="lvl-sheet" labelledBy="lvl-liste-titre" onClose={closeList}>
          <div className="lvl-sheet-top">
            <b id="lvl-liste-titre">Chapitres</b>
            <CloseButton />
          </div>
          {list}
        </Dialog>
      ) : null}
      {versions ? <VersionPicker row={versions} onClose={closeVersions} /> : null}
    </div>
  );
}
