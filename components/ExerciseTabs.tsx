'use client';

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Check, Code2, Presentation } from 'lucide-react';
import { getExerciseById } from '@/app/actions/getExercises';
import { PostItLayout } from '@/components/mdx/PostIt';
import { SheetAidsContext } from '@/components/sheet/Aids';
import { LevelBar, type Progress } from '@/components/sheet/LevelBar';
import { CodePlaceholder, SheetIde } from '@/components/sheet/SheetIde';
import { SheetArrows, useSheetMove } from '@/components/sheet/SheetMove';
import { SheetPanel } from '@/components/sheet/SheetPanel';
import type { Success } from '@/components/sheet/SheetResult';
import { isElevatedUser } from '@/lib/course-access';
import { levelGate } from '@/lib/exercise-gate';
import { firstPractice, groupEntries, isDifficulty, levelTint, readEntries, type SheetEntry } from '@/lib/exercise-sheet';
import { acceptsWrittenAnswer, canOpenExerciseIde, isEditorExercise } from '@/lib/exercise-type';
import { contentFolderFromParam, NSI_LEVELS } from '@/lib/nsi-levels';
import { supabase } from '@/lib/supabase';
import WrittenAnswer from './WrittenAnswer';

type SectionProps = {
  id: string;
  label: string;
  type?: string;
  children?: ReactNode;
};

/** En-tête de la fiche quand elle occupe toute la page : la page du cours n'affiche alors rien d'autre au-dessus. */
export type SheetPageHead = {
  title: string;
  back: { href: string; label: string } | null;
  /** Rappels ou mode d'emploi, ouverts dans un panneau. */
  intro: ReactNode;
  introLabel: string;
  /** Enseignant : la même fiche en mode projection. */
  projectHref?: string;
};

type ExerciseTabsProps = {
  children: ReactNode;
  courseId: string;
  courseTitle: string;
  /**
   * Niveau à réussir d'abord, par exemple « Pas à pas » : pour un élève, les autres niveaux restent verrouillés
   * tant que tous les exercices de ce niveau ne sont pas validés. Enseignants et visiteurs voient toute la fiche.
   */
  unlockAfter?: string;
  /** Compte connecté, d'après le serveur. */
  signedIn?: boolean;
  page?: SheetPageHead;
};

type SheetItem = SheetEntry & { content: ReactNode };

/** Fiche en cours d'affichage, pour <Enonce> ; `null` hors d'une fiche. */
const SheetContext = createContext<{ noteOpen: boolean } | null>(null);

/** Dossier du niveau, lu dans l'adresse (/cours/<niveau>/...), pour le renard du bon niveau. */
function folderFromPath(pathname: string | null): string {
  const folder = contentFolderFromParam(pathname?.split('/')[2] ?? '');
  return folder && folder in NSI_LEVELS ? folder : '2';
}

const CHOOSE_FOXES = new Set(['0', '1', '2', '3', '4', 'ressources', 'particuliers']);

/**
 * Fiche d'exercices : les niveaux en barre, puis une seule carte avec l'énoncé à gauche et le code à droite.
 * Le résultat apparaît sous l'énoncé quand il existe. Styles et animations dans app/cours/fiche-large.css.
 */
export function ExerciseTabs({ children, courseId, unlockAfter, signedIn = false, page }: ExerciseTabsProps) {
  const pathname = usePathname();
  const folder = folderFromPath(pathname);
  const image = NSI_LEVELS[folder as keyof typeof NSI_LEVELS].image;
  const fox = image.endsWith('.png') ? image : NSI_LEVELS['2'].image;

  const items = useMemo<SheetItem[]>(() => {
    // Les textes entre deux exercices (retours à la ligne) ne sont pas des éléments.
    const sections = Children.toArray(children).filter(isValidElement) as ReactElement<SectionProps>[];
    return readEntries(sections.map(({ props }) => ({ id: props.id, label: String(props.label ?? ''), type: props.type })))
      .map((entry, index) => ({ ...entry, content: sections[index].props.children }));
  }, [children]);
  const groups = useMemo(() => groupEntries(items), [items]);

  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [role, setRole] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  // Aucun exercice choisi : le visiteur voit le renard qui l'invite à en choisir un.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [resultSlot, setResultSlot] = useState<HTMLElement | null>(null);

  const { card, statement, ghost, arrow, move, start } = useSheetMove();

  const hasIde = canOpenExerciseIde(role);
  const elevated = isElevatedUser(role);

  // Verrouillage (unlockAfter) : pour tout compte qui valide des exercices. L'enseignant peut tout ouvrir pour un aperçu.
  const [previewOpen, setPreviewOpen] = useState(false);
  const gate = useMemo(() => levelGate(items, done, role, unlockAfter, previewOpen), [items, done, role, unlockAfter, previewOpen]);

  useEffect(() => {
    const fetchProgress = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const [{ data: profile }, { data: rows }] = await Promise.all([
          supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle(),
          supabase.from('user_progress').select('exercise_id').eq('user_id', session.user.id).eq('course_id', courseId),
        ]);
        setRole(typeof profile?.role === 'string' ? profile.role : null);
        if (rows) setDone(new Set(rows.map((row) => row.exercise_id as string)));
      }
      setAuthReady(true);
    };
    fetchProgress();
  }, [courseId]);

  // Lien direct vers un exercice (?exercice=<id>), par exemple depuis le bilan d'un entraînement.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('exercice');
    if (wanted && items.some((item) => item.id === wanted)) setSelectedId(wanted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // L'élève arrive sur le premier exercice qui lui reste à faire, aussi quand un lien mène à un exercice verrouillé.
  useEffect(() => {
    if (!authReady || !hasIde) return;
    if (selectedId === null || gate.isLocked(selectedId)) setSelectedId(firstPractice(items, done, gate.isLocked));
  }, [authReady, hasIde, selectedId, items, done, gate]);

  const index = items.findIndex((item) => item.id === selectedId);
  const current = index >= 0 ? items[index] : null;
  const previous = index > 0 ? items[index - 1] : null;
  const next = index >= 0 ? items[index + 1] ?? null : null;
  const level = Math.max(0, groups.findIndex((group) => group.items.some((item) => item.id === selectedId)));
  const group = groups[level];

  const choose = (id: string) => {
    if (id === selectedId || gate.isLocked(id)) return;
    start(items.findIndex((item) => item.id === id) < index ? -1 : 1);
    setProgress(null);
    setSelectedId(id);
  };

  // Une vérification peut finir après plusieurs affichages : elle s'appuie sur l'avancement du moment.
  const latest = useRef({ done, gate });
  latest.current = { done, gate };
  const markCompleted = (id: string) => {
    const before = latest.current;
    if (before.done.has(id)) return;
    const after = new Set(before.done).add(id);
    const open = levelGate(items, after, role, unlockAfter, previewOpen);
    const home = groups.find((candidate) => candidate.items.some((item) => item.id === id));
    setDone(after);
    setProgress({
      id,
      levelDone: Boolean(home?.items.every((item) => item.reading || after.has(item.id))),
      opened: groups
        .filter(({ items: list }) => list.every((item) => before.gate.isLocked(item.id)) && !list.every((item) => open.isLocked(item.id)))
        .map(({ name }) => name),
    });
  };

  const named = (item: SheetItem) => (item.number ? `${item.number} ${item.title}` : item.title);
  const nextOpen = next && !gate.isLocked(next.id) ? next : null;
  const finished = progress !== null && progress.id === selectedId && progress.levelDone;
  const success: Success = {
    title: !finished
      ? 'Exercice validé'
      : items.every((item) => item.reading || done.has(item.id))
        ? 'Fiche terminée'
        : isDifficulty(group.name) ? `Niveau « ${group.name} » terminé` : `« ${group.name} » terminé`,
    note: progress?.id === selectedId && progress.opened.length > 0 ? 'Tous les niveaux sont ouverts.' : undefined,
    onNext: nextOpen ? () => choose(nextOpen.id) : undefined,
    nextTitle: nextOpen ? named(nextOpen) : undefined,
  };

  const inEditor = current !== null && isEditorExercise(current.type);
  const editable = inEditor && hasIde;
  // La place du code est réservée pendant que le compte de l'élève se charge.
  const twoColumns = editable || (!authReady && (inEditor || (signedIn && current === null)));
  const writable = current !== null && (role === 'student' || role === 'invite') && acceptsWrittenAnswer(current.type, current.label);
  const isDone = current !== null && done.has(current.id);
  const sheet = useMemo(() => ({ noteOpen: !(isDifficulty(group.name) && !/^(Pas à pas|Premiers pas)$/.test(group.name)) }), [group.name]);
  const Title = page ? 'h2' : 'h3';

  const step = (target: SheetItem | null) => (target && !gate.isLocked(target.id) ? { name: named(target), go: () => choose(target.id) } : null);

  const bar = items.length > 1 ? (
    <LevelBar
      groups={groups}
      currentId={selectedId}
      done={done}
      ready={authReady}
      isLocked={gate.isLocked}
      gate={gate.active && unlockAfter ? { name: unlockAfter, total: gate.gateIds.length } : null}
      progress={progress}
      onChoose={choose}
      onOpenAll={elevated && gate.active ? () => setPreviewOpen(true) : undefined}
    />
  ) : null;

  return (
    <section className={`fiche ${page ? 'is-page' : 'not-prose'}`} aria-label={page ? undefined : 'Fiche d\'exercices'}>
      {page ? (
        <div className="fiche-haut">
          <div className="fiche-titre">
            {page.back && (
              <Link href={page.back.href} className="fiche-retour">
                <ArrowLeft size={16} aria-hidden="true" />
                <span>{page.back.label}</span>
              </Link>
            )}
            <h1 className={page.title.length > 26 ? 'is-long' : undefined}>{page.title}</h1>
          </div>
          {bar}
          {(page.intro || page.projectHref) && (
            <div className="fiche-outils">
              {page.intro ? <SheetPanel label={page.introLabel} title={`${page.introLabel} de la fiche`}>{page.intro}</SheetPanel> : null}
              {page.projectHref && (
                <Link href={page.projectHref} className="fiche-outil is-icone" title="Projeter la fiche" aria-label="Projeter la fiche">
                  <Presentation size={16} aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>
      ) : bar ? <div className="fiche-haut">{bar}</div> : null}

      <div
        ref={card}
        className={`fiche-carte${twoColumns ? '' : ' is-seule'}${move.count > 0 ? ' is-change' : ''}`}
        style={{ ...levelTint(level, groups.length), '--sens': move.direction } as CSSProperties}
      >
        {current ? (
          <div className="fiche-gauche">
            {/* La clé remet les indices et le défilement à zéro d'un exercice à l'autre. */}
            <article key={current.id} ref={statement} className="fiche-sujet" tabIndex={-1} aria-label={named(current)}>
              <div className="fiche-tete">
                {(current.number || isDone) && (
                  <span className={`fiche-tuile${isDone ? ' is-fait' : ''}${progress?.id === current.id ? ' is-nouveau' : ''}`}>
                    <span className="sr-only">Exercice </span>
                    {isDone && <Check size={13} aria-hidden="true" />}
                    {current.number}
                    {isDone && <span className="sr-only">, validé</span>}
                  </span>
                )}
                <Title>{current.title}</Title>
                {items.length > 1 && <SheetArrows previous={step(previous)} next={step(next)} arrow={arrow} />}
              </div>
              <div className="fiche-corps course-prose">
                <SheetContext.Provider value={sheet}>{current.content}</SheetContext.Provider>
              </div>
              {writable && <div className="fiche-reponse"><WrittenAnswer exerciseId={current.id} /></div>}
              {authReady && inEditor && !hasIde && (
                <p className="fiche-connexion">
                  <span>Les élèves connectés écrivent et vérifient leur code ici, avec les tests.</span>
                  <Link href={`/connexion?next=${encodeURIComponent(pathname || '/')}`}>Se connecter</Link>
                </p>
              )}
            </article>
            <div ref={setResultSlot} className="fiche-place" />
            <div ref={ghost} className="fiche-ombre" aria-hidden="true" />
          </div>
        ) : authReady || signedIn === false ? (
          <div className="fiche-choisir">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/chapitres/scenes/choisir-${CHOOSE_FOXES.has(folder) ? folder : '2'}.webp`} alt="" width={640} height={480} />
            <Title>Choisir un exercice</Title>
            <p>Ouvrir un niveau dans la barre au-dessus, puis choisir un exercice pour afficher son sujet.</p>
          </div>
        ) : <div className="fiche-gauche" />}

        {editable ? (
          <SheetIde
            exerciseId={current.id}
            nextId={nextOpen && isEditorExercise(nextOpen.type) ? nextOpen.id : null}
            load={getExerciseById}
            unavailable={(
              <p>
                Éditeur indisponible pour cet exercice.{' '}
                <Link href={`/exercice/${encodeURIComponent(current.id)}`}>Ouvrir sur une page à part</Link>
              </p>
            )}
            slot={resultSlot}
            direction={move.direction}
            success={success}
            fox={fox}
            onCompleted={markCompleted}
          />
        ) : twoColumns ? <CodePlaceholder /> : null}
      </div>
    </section>
  );
}

/** Énoncé d'un exercice. Dans une fiche, les boutons du pense-bête et des indices tiennent sur une rangée, à la fin. */
export function Enonce({ children }: { children?: ReactNode }) {
  const sheet = useContext(SheetContext);
  const [hintSlot, setHintSlot] = useState<HTMLElement | null>(null);
  const [noteSlot, setNoteSlot] = useState<HTMLElement | null>(null);
  const noteOpen = sheet?.noteOpen ?? false;
  const aids = useMemo(() => ({ hintSlot, noteSlot, noteOpen }), [hintSlot, noteSlot, noteOpen]);

  if (sheet) {
    return (
      <SheetAidsContext.Provider value={aids}>
        {children}
        <div className="fiche-aides"><span ref={setHintSlot} /><span ref={setNoteSlot} /></div>
      </SheetAidsContext.Provider>
    );
  }
  return (
    <div className="rounded-[1.25rem] border border-orange-100 bg-orange-50/35 p-3.5 sm:rounded-[1.6rem] sm:p-5 md:p-7">
      <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-orange-600">
        <Code2 size={13} />
        Énoncé
      </div>
      {/* Un <PostIt> de l'énoncé se range dans la colonne de droite (dessous en petite largeur). */}
      <PostItLayout>
        <div className="prose prose-slate max-w-none">
          {children}
        </div>
      </PostItLayout>
    </div>
  );
}

/** Exemple d'un énoncé, détaché de la consigne (ajouté par `frameExamples`, lib/exercise-sheet.ts). */
export function Exemple({ children }: { children?: ReactNode }) {
  return <div className="fiche-exemple">{children}</div>;
}

/** Exercice d'une fiche : <ExerciseTabs> lit ses propriétés et affiche lui-même son contenu. */
export function ExerciseSection({ children }: SectionProps) {
  return <div>{children}</div>;
}
