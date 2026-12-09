// Appels au cœur Rust de l'application. L'interface ne voit ni le jeton de session, ni les jeux de tests :
// elle reçoit des catalogues, des énoncés et des rapports déjà nettoyés.
import { Channel, invoke } from '@tauri-apps/api/core';

export type AppInfo = { version: string; site: string; python: string };

export type ExerciseSummary = {
  id: string;
  label: string;
  /** `reponse` : exercice sans éditeur, rendu par écrit et validé par l'enseignant. */
  type: 'python' | 'sql' | 'reponse';
  hasVerification: boolean;
  localCheck: boolean;
};

export type Sheet = {
  courseId: string;
  courseTitle: string;
  chapter: string;
  level: string;
  pagePath: string | null;
  badge: string | null;
  art: string | null;
  /** Verrou de la fiche, comme sur le site : `ids` s'ouvrent un par un, puis le reste de la fiche. */
  gate: { level: string; ids: string[] } | null;
  exercises: ExerciseSummary[];
};

export type Achievement = { id: string; title: string; description: string; color: string; image: string | null };

export type Catalogue = {
  user: { fullName: string | null; role: string | null; classe: string | null; preview: boolean };
  sheets: Sheet[];
  done: string[];
  badges: string[];
  achievements: Achievement[];
  /** Messages de l'enseignant pas encore lus. */
  unreadMessages?: number;
};

export type Message = {
  id: string;
  mine: boolean;
  body: string;
  createdAt: string;
  kind: 'text' | 'code' | 'image';
  imageUrl: string | null;
};

export type Thread = { available: boolean; reason?: 'teacher' | 'guest' | 'no_teacher'; messages: Message[] };

/** Compte enseignant : une conversation de la boîte (une par élève). */
export type TeacherThreadSummary = {
  studentId: string;
  fullName: string | null;
  classe: string | null;
  privateLessons: boolean;
  lastBody: string | null;
  lastAt: string | null;
  unread: number;
};

export type StudentCard = { id: string; fullName: string | null; classe: string | null; email: string | null; privateLessons: boolean };

export type TeacherThread = { student: StudentCard; messages: Message[] };

/** Énoncé découpé par le site, comme dans son éditeur (lib/exercise-statement.ts). */
export type StatementParts = {
  enonce: string;
  consignes?: string;
  indice?: string;
  indiceTitle?: string;
  exemples?: string;
  /** Indices révélés un par un ; le dernier donne le pseudo-code. */
  hints?: string[];
  /** Pense-bêtes de syntaxe, à côté de l'énoncé. */
  postIts?: string[];
};

export type Exercise = {
  id: string;
  label: string;
  courseId: string;
  courseTitle: string;
  content: string;
  /** Absent d'un site plus ancien : `content` est alors affiché tel quel. */
  statement?: StatementParts;
  starterCode?: string;
  pythonPackages?: string[];
  chapter: string;
  level: string;
  type: 'python' | 'sql' | 'reponse';
  hasVerification: boolean;
  localCheck: boolean;
};

export type AnswerStatus = 'auto' | 'en_attente' | 'validee' | 'a_revoir';

/** Dernière réponse écrite rendue, avec la décision et le retour de l'enseignant. */
export type Answer = { status: AnswerStatus; feedback: string | null; content: string; createdAt: string };

export type AnswerSent = { ok: true; createdAt: string } | { ok: false; error: string };

export type RunTest = {
  ok: boolean;
  label: string;
  detail?: string;
  actual?: string;
  expected?: string;
  printCompare?: boolean;
  op?: string;
};

export type RunReport = {
  status: 'success' | 'failure' | 'error';
  validated: boolean;
  tests: RunTest[];
  stdout?: string;
  prints?: string;
  stderr?: string;
  testStdout?: string;
  testPrints?: string;
  error?: string;
  errorDetail?: string;
  testsSkipped?: boolean;
  saveWarning?: string;
  validationNote?: string;
};

export type LocalCheck =
  | { outcome: 'report'; report: RunReport }
  | { outcome: 'tooLong' }
  | { outcome: 'overflow' }
  | { outcome: 'crashed'; message: string };

export type ServerCheck = {
  report: RunReport;
  newBadge: boolean;
  newAchievements: Achievement[];
  recorded: boolean;
};

export type LiveEnd =
  | { status: 'finished'; error: string | null; detail: string | null }
  | { status: 'tooLong' }
  | { status: 'overflow' }
  | { status: 'stopped' }
  | { status: 'crashed'; message: string };

export type LiveEvent =
  | { kind: 'stdout'; text: string }
  | { kind: 'stderr'; text: string }
  | { kind: 'input'; prompt: string }
  | { kind: 'done'; end: LiveEnd };

export type CommandError = { code: string; message: string };

export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) return String((error as CommandError).message);
  return String(error ?? 'Erreur inattendue.');
}

export function errorCode(error: unknown): string {
  return error && typeof error === 'object' && 'code' in error ? String((error as CommandError).code) : '';
}

/** New Year Advent of Code : un jour de la version choisie, avec l'avancement de l'élève. */
export type NyaocDay = {
  day: number;
  title: string;
  statement: string;
  mine: { attempts: number; solvedAt: string | null; lastWrongAt: string | null } | null;
  classSolved: number;
  /** Illustration du jour sur le site (scène du renard astronaute), absente pour certains jours. */
  art: { src: string; alt: string } | null;
};

export type NyaocEdition = {
  year: number;
  title: string;
  intro: string | null;
  opensHour: number;
  classe: string | null;
  days: NyaocDay[];
};

export type NyaocNiveau = 'premiere' | 'terminale';

const realApi = {
  appInfo: () => invoke<AppInfo>('app_info'),
  preparePython: () => invoke<void>('prepare_python'),
  login: (email: string, password: string) => invoke<Catalogue>('login', { email, password }),
  /** Première connexion : remplace le mot de passe provisoire, puis termine la connexion. */
  setTemporaryPassword: (password: string, confirm: string) => invoke<Catalogue>('password_temporary', { password, confirm }),
  logout: () => invoke<void>('logout'),
  catalogue: () => invoke<Catalogue>('catalogue'),
  exercise: (id: string, courseId?: string | null) => invoke<Exercise>('exercise', { id, courseId: courseId ?? null }),
  prefetchSheet: (courseId: string) => invoke<void>('prefetch_sheet', { courseId }),
  messages: () => invoke<Thread>('message_thread'),
  sendMessage: (kind: 'text' | 'code', body: string) => invoke<{ message: Message }>('message_send', { kind, body }),
  sendImage: (data: string, caption: string) => invoke<{ message: Message }>('message_image', { data, caption }),
  teacherInbox: () => invoke<{ threads: TeacherThreadSummary[] }>('teacher_inbox'),
  teacherThread: (studentId: string) => invoke<TeacherThread>('teacher_thread', { studentId }),
  teacherSend: (studentId: string, kind: 'text' | 'code', body: string) => invoke<{ message: Message }>('teacher_send', { studentId, kind, body }),
  teacherImage: (studentId: string, data: string, caption: string) => invoke<{ message: Message }>('teacher_image', { studentId, data, caption }),
  runStart: (code: string, onEvent: (event: LiveEvent) => void) => {
    const events = new Channel<LiveEvent>();
    events.onmessage = onEvent;
    return invoke<number>('run_start', { code, events });
  },
  runInput: (run: number, text: string) => invoke<boolean>('run_input', { run, text }),
  runStop: (run: number) => invoke<void>('run_stop', { run }),
  runForget: (run: number) => invoke<void>('run_forget', { run }),
  checkLocal: (id: string, code: string) => invoke<LocalCheck>('check_local', { id, code }),
  checkServer: (id: string, code: string) => invoke<ServerCheck>('check_server', { id, code }),
  answerLast: (id: string) => invoke<{ last: Answer | null }>('answer_last', { id }),
  answerSend: (id: string, content: string) => invoke<AnswerSent>('answer_send', { id, content }),
  nyaocDays: (niveau: NyaocNiveau) => invoke<{ edition: NyaocEdition | null }>('nyaoc_days', { niveau }),
  nyaocCode: (niveau: NyaocNiveau, jour: number) => invoke<{ saved: string | null; starter: string }>('nyaoc_code', { niveau, jour }),
  nyaocCheck: (niveau: NyaocNiveau, jour: number, code: string) => invoke<ServerCheck>('nyaoc_check', { niveau, jour, code }),
};

// Démonstration de l'interface (développement seulement, adresse terminée par ?demo).
const demo = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');
export const DEMO = demo;

export const api: typeof realApi = demo ? (await import('./demo')).demoApi : realApi;

/** Faux quand l'interface est ouverte dans un navigateur (serveur Vite) au lieu de la fenêtre de l'application. */
export const IN_APP = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Images du site (badges, succès) : chargées depuis le site, comme dans le navigateur. */
export function siteImage(site: string, path: string | null | undefined): string | null {
  if (!path) return null;
  try {
    return new URL(path, site).toString();
  } catch {
    return null;
  }
}
