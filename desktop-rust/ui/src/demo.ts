// Démonstration de l'interface sans compte ni Python, en développement seulement : http://localhost:1420/?demo
// (?demo=enseignant : compte enseignant). Données fictives (aucun élève réel) ; exécutions et vérifications simulées.
// À la connexion, une adresse qui commence par « provisoire » demande un nouveau mot de passe, et une adresse qui
// commence par « enseignant » ouvre le compte enseignant.
import type { Answer, AnswerSent, Catalogue, Exercise, LiveEvent, LocalCheck, Message, ServerCheck, TeacherThread, TeacherThreadSummary, Thread, NyaocEdition, NyaocNiveau } from './api';

const ex = (id: string, label: string, verified = true) => ({ id, label, type: 'python' as const, hasVerification: verified, localCheck: verified });

export const DEMO_CATALOGUE: Catalogue = {
  user: { fullName: 'Élève Démo', role: 'student', classe: '1G2', preview: false },
  sheets: [
    { courseId: 'demo-listes', courseTitle: 'Listes : parcours et accumulateurs', chapter: 'Structures de données linéaires', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_structures-de-donnees-lineaires-v2.png', gate: null, exercises: [ex('d-l1', '1.1 Somme des éléments'), ex('d-l2', '1.2 Maximum d’une liste'), ex('d-l3', '1.3 Compter les occurrences'), ex('d-l4', '2.1 Liste des carrés')] },
    { courseId: 'demo-piles', courseTitle: 'Piles et files', chapter: 'Structures de données linéaires', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_structures-de-donnees-lineaires-v2.png', gate: { level: 'Pas à pas', ids: ['d-p1', 'd-p2', 'd-p3'] }, exercises: [ex('d-p1', '0.1 [Pas à pas] - Créer la classe Pile'), ex('d-p2', '0.2 [Pas à pas] - Empiler'), ex('d-p3', '0.3 [Pas à pas] - Dépiler'), ex('d-p4', '1.1 [Introduction] - Parenthèses équilibrées')] },
    { courseId: 'demo-boucles', courseTitle: 'Boucles et conditions', chapter: 'Introduction à Python', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_introduction-a-python.png', gate: null, exercises: [ex('d-b1', '1.1 Table de multiplication'), ex('d-b2', '1.2 Nombre mystère'), ex('d-b3', '2.1 FizzBuzz')] },
    { courseId: 'demo-dico', courseTitle: 'Dictionnaires', chapter: 'Dictionnaires et tables', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_dictionnaires-et-tables-v2.png', gate: null, exercises: [ex('d-d1', '1.1 Compter les lettres'), ex('d-d2', '1.2 Inverser un dictionnaire')] },
    { courseId: 'demo-poo', courseTitle: 'Classes et objets', chapter: 'Programmation orientée objet', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_programmation-orientee-objet-v2.png', gate: null, exercises: [ex('d-o1', '1.1 Classe Renard'), ex('d-o2', '1.2 Méthodes')] },
    { courseId: 'demo-algo', courseTitle: 'Tris', chapter: 'Algorithmique', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_algorithmique-v2.png', gate: null, exercises: [ex('d-a1', '1.1 Tri par sélection'), ex('d-a2', '1.2 Tri par insertion')] },
    { courseId: 'demo-rec', courseTitle: 'Récursivité', chapter: 'Langages et programmation', level: '3', pagePath: null, badge: null, art: '/images/chapitres/3/chap_langages-et-programmation.png', gate: null, exercises: [ex('d-r1', '1.1 Factorielle'), ex('d-r2', '1.2 Puissance rapide')] },
    { courseId: 'demo-tp-ia', courseTitle: 'Rédiger en Markdown avec Plume', chapter: 'Intelligence artificielle', level: '1', pagePath: null, badge: null, art: '/images/chapitres/1/chap_intelligence-artificielle.png', gate: null, exercises: [{ id: 'd-w1', label: 'Rendre la fiche sur un thème de l’IA', type: 'reponse', hasVerification: false, localCheck: false }] },
    { courseId: 'demo-arbres', courseTitle: 'Arbres binaires', chapter: 'Structures de données', level: '3', pagePath: null, badge: null, art: '/images/chapitres/3/chap_structures-de-donnees.png', gate: null, exercises: [ex('d-t1', '1.1 Taille d’un arbre')] },
  ],
  done: ['d-l1', 'd-l2', 'd-b1', 'd-b2', 'd-b3', 'd-p1'],
  badges: ['demo-boucles'],
  achievements: [],
  unreadMessages: 1,
};

const DEMO_THREAD: Thread = {
  available: true,
  messages: [
    { id: 'm1', mine: true, kind: 'text', body: 'Bonjour, le test « compter([], 5) » ne passe pas et je ne vois pas pourquoi.', createdAt: '2026-11-28T17:02:00Z', imageUrl: null },
    { id: 'm2', mine: true, kind: 'code', body: 'def compter(liste, valeur):\n    for element in liste:\n        n = 0\n        if element == valeur:\n            n = n + 1\n    return n', createdAt: '2026-11-28T17:03:00Z', imageUrl: null },
    { id: 'm3', mine: false, kind: 'text', body: 'Regarder où se trouve « n = 0 » : il est remis à zéro à chaque tour de boucle. Et si la liste est vide, la boucle ne tourne pas du tout.', createdAt: '2026-11-28T18:15:00Z', imageUrl: null },
  ],
};

let demoMessage = 0;
const echo = (kind: Message['kind'], body: string): { message: Message } => ({
  message: { id: `d${(demoMessage += 1)}`, mine: true, kind, body, createdAt: new Date().toISOString(), imageUrl: null },
});

// Compte enseignant de démonstration : élèves fictifs.
let teacherMode = typeof location !== 'undefined' && new URLSearchParams(location.search).get('demo') === 'enseignant';

const today = (hours: number, minutes: number) => {
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
};

const STUDENTS = [
  { id: '11111111-1111-4111-8111-111111111111', fullName: 'Camille R.', classe: '1G2', email: 'camille.r@exemple.fr', privateLessons: false },
  { id: '22222222-2222-4222-8222-222222222222', fullName: 'Inès B.', classe: null, email: 'ines.b@exemple.fr', privateLessons: true },
  { id: '33333333-3333-4333-8333-333333333333', fullName: 'Lucas M.', classe: 'TG1', email: 'lucas.m@exemple.fr', privateLessons: false },
  { id: '44444444-4444-4444-8444-444444444444', fullName: 'Jade P.', classe: 'TG1', email: 'jade.p@exemple.fr', privateLessons: false },
  { id: '55555555-5555-4555-8555-555555555555', fullName: 'Noah T.', classe: '1G2', email: 'noah.t@exemple.fr', privateLessons: false },
];

const TEACHER_THREADS: Record<string, { unread: number; messages: Message[] }> = {
  [STUDENTS[0].id]: {
    unread: 2,
    messages: [
      { id: 't1', mine: false, kind: 'text', body: 'Bonjour, le test « compter([], 5) » ne passe pas et je ne vois pas pourquoi.', createdAt: today(17, 2), imageUrl: null },
      { id: 't2', mine: false, kind: 'code', body: 'def compter(liste, valeur):\n    for element in liste:\n        n = 0\n        if element == valeur:\n            n = n + 1\n    return n', createdAt: today(17, 3), imageUrl: null },
    ],
  },
  [STUDENTS[1].id]: {
    unread: 1,
    messages: [
      { id: 't3', mine: true, kind: 'text', body: 'Pour jeudi : finir la fiche sur les piles, exercices 1.1 à 1.3.', createdAt: '2026-11-26T18:00:00Z', imageUrl: null },
      { id: 't4', mine: false, kind: 'text', body: 'D’accord. Pour le 1.2, faut-il vérifier que la pile n’est pas vide avant de dépiler ?', createdAt: today(9, 41), imageUrl: null },
    ],
  },
  [STUDENTS[2].id]: {
    unread: 0,
    messages: [
      { id: 't5', mine: false, kind: 'code', body: 'def taille(arbre):\n    if arbre is None:\n        return 0\n    return 1 + taille(arbre.gauche) + taille(arbre.droit)', createdAt: '2026-11-27T20:12:00Z', imageUrl: null },
      { id: 't6', mine: true, kind: 'text', body: 'C’est juste. Essayer maintenant la hauteur avec la même idée.', createdAt: '2026-11-28T07:55:00Z', imageUrl: null },
    ],
  },
  [STUDENTS[3].id]: {
    unread: 0,
    messages: [{ id: 't7', mine: false, kind: 'text', body: 'Merci, c’est réglé !', createdAt: '2026-11-25T16:30:00Z', imageUrl: null }],
  },
  [STUDENTS[4].id]: { unread: 0, messages: [] },
};

function demoInbox(): TeacherThreadSummary[] {
  const preview = (message: Message) => (message.kind === 'code' ? 'Code' : message.kind === 'image' ? (message.body ? `Image : ${message.body}` : 'Image') : message.body);
  return STUDENTS.map((student) => {
    const thread = TEACHER_THREADS[student.id];
    const last = thread.messages[thread.messages.length - 1];
    return {
      studentId: student.id,
      fullName: student.fullName,
      classe: student.classe,
      privateLessons: student.privateLessons,
      lastBody: last ? preview(last) : null,
      lastAt: last?.createdAt ?? null,
      unread: thread.unread,
    };
  }).sort((a, b) => (a.unread !== b.unread ? b.unread - a.unread : (b.lastAt ?? '').localeCompare(a.lastAt ?? '')));
}

function demoCatalogue(): Catalogue {
  if (!teacherMode) return { ...DEMO_CATALOGUE, done: [...DEMO_CATALOGUE.done] };
  const unread = Object.values(TEACHER_THREADS).reduce((sum, thread) => sum + thread.unread, 0);
  return { ...DEMO_CATALOGUE, user: { fullName: 'Enseignant Démo', role: 'enseignant', classe: null, preview: true }, done: [], badges: [], unreadMessages: unread };
}

function teacherEcho(studentId: string, kind: Message['kind'], body: string): { message: Message } {
  const sent = echo(kind, body);
  TEACHER_THREADS[studentId]?.messages.push(sent.message);
  return sent;
}

const DEMO_EXERCISE: Exercise = {
  id: 'd-l3',
  label: '1.3 Compter les occurrences',
  courseId: 'demo-listes',
  courseTitle: 'Listes : parcours et accumulateurs',
  chapter: 'Structures de données linéaires',
  level: '2',
  type: 'python',
  hasVerification: true,
  localCheck: true,
  starterCode: 'def compter(liste, valeur):\n    """Nombre de fois où valeur apparaît dans liste."""\n    n = 0\n    for element in liste:\n        if element == valeur:\n            n = n + 1\n    return n\n\nprint(compter([3, 1, 3, 2, 3], 3))\n',
  content:
    '# Compter les occurrences\n\nÉcrire une fonction `compter(liste, valeur)` qui renvoie le nombre de fois où `valeur` apparaît dans `liste`, **sans** utiliser la méthode `count`.\n\n```python\n>>> compter([3, 1, 3, 2, 3], 3)\n3\n>>> compter([], 5)\n0\n```\n\n> Parcourir la liste avec une boucle `for`, et ajouter 1 à un compteur à chaque élément égal à `valeur`.\n',
  statement: {
    enonce: 'Écrire une fonction `compter(liste, valeur)` qui renvoie le nombre de fois où `valeur` apparaît dans `liste`, **sans** utiliser la méthode `count`.',
    exemples: '```python\n>>> compter([3, 1, 3, 2, 3], 3)\n3\n>>> compter([], 5)\n0\n```',
    postIts: ['```python\nfor element in liste:\n    if element == valeur:\n        n = n + 1\n```'],
    hints: ['Un compteur `n` commence à 0, avant la boucle.', 'À chaque élément égal à `valeur`, ajouter 1 au compteur.', 'Pseudo-code :\n\n```\nn ← 0\npour chaque élément de liste :\n    si élément = valeur : n ← n + 1\nrenvoyer n\n```'],
  },
};

const REPORT = {
  status: 'success' as const,
  validated: true,
  tests: [
    { ok: true, label: 'compter([3, 1, 3, 2, 3], 3) == 3' },
    { ok: true, label: 'compter([], 5) == 0' },
    { ok: true, label: 'compter([1, 2], 7)' },
    { ok: true, label: 'La méthode count n’est pas utilisée' },
  ],
  stdout: '3\n',
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const DEMO_ANSWERS: Record<string, Answer> = {};

const DEMO_WRITTEN: Exercise = {
  id: 'd-w1',
  label: 'Rendre la fiche sur un thème de l’IA',
  courseId: 'demo-tp-ia',
  courseTitle: 'Rédiger en Markdown avec Plume',
  chapter: 'Intelligence artificielle',
  level: '1',
  type: 'reponse',
  hasVerification: false,
  localCheck: false,
  content: 'Coller ici le texte complet de `fiche-ia.md`.',
  statement: { enonce: 'Coller ici le texte complet de `fiche-ia.md`, avec ses symboles Markdown, tel qu’il apparaît dans la zone **Écriture** de Plume.' },
};

const DEMO_NYAOC: NyaocEdition = {
  year: 2026,
  title: 'Retour sur Terre',
  intro: 'L’équipage de la station rentre sur Terre pour le Nouvel An : un problème par jour pour préparer le retour.',
  opensHour: 7,
  classe: '1G2',
  days: [
    {
      day: 1,
      title: 'Les voyants de la station',
      statement: '## Jour 1\n\nÉcrire `compter_voyants(voyants)` qui renvoie le nombre de voyants allumés (`"V"`).\n\n```python\n>>> compter_voyants("VRVV")\n3\n```',
      mine: { attempts: 2, solvedAt: '2026-12-01T09:00:00Z', lastWrongAt: null },
      classSolved: 14,
      art: { src: '/images/nyaoc/jour-01.webp', alt: 'Le renard astronaute vérifie les voyants' },
    },
    {
      day: 2,
      title: 'Le réveil',
      statement: '## Jour 2\n\nConvertir les heures de réveil en minutes.',
      mine: null,
      classSolved: 9,
      art: { src: '/images/nyaoc/jour-02.webp', alt: 'Le renard se réveille' },
    },
    {
      day: 3,
      title: 'Le panneau solaire',
      statement: '## Jour 3\n\nRepérer la cellule abîmée.',
      mine: { attempts: 1, solvedAt: null, lastWrongAt: '2026-12-03T10:00:00Z' },
      classSolved: 4,
      art: null,
    },
  ],
};

export const demoApi = {
  appInfo: async () => ({ version: '0.1.0', site: 'https://www.clementbraun.info/', python: 'CPython 3.12 WebAssembly (démonstration)' }),
  preparePython: async (): Promise<void> => { await wait(400); },
  login: async (email: string, _password: string) => {
    await wait(300);
    // Compte au mot de passe provisoire : toute adresse qui commence par « provisoire ».
    if (email.trim().toLowerCase().startsWith('provisoire')) {
      throw { code: 'mustChangePassword', message: 'Mot de passe provisoire : se reconnecter pour en choisir un nouveau.' };
    }
    teacherMode = email.trim().toLowerCase().startsWith('enseignant');
    return demoCatalogue();
  },
  setTemporaryPassword: async (password: string, confirm: string) => {
    await wait(400);
    if (password.length < 8 || password.length > 72) {
      throw { code: 'refused', message: 'Mot de passe trop faible : au moins 8 caractères, et pas un mot de passe courant.' };
    }
    if (password !== confirm) throw { code: 'refused', message: 'Les deux saisies ne correspondent pas.' };
    teacherMode = false;
    return demoCatalogue();
  },
  logout: async () => {},
  catalogue: async () => demoCatalogue(),
  prefetchSheet: async (_courseId: string): Promise<void> => {},
  messages: async (): Promise<Thread> => {
    await wait(300);
    return { ...DEMO_THREAD, messages: [...DEMO_THREAD.messages] };
  },
  sendMessage: async (kind: 'text' | 'code', body: string) => {
    await wait(300);
    const sent = echo(kind, body);
    DEMO_THREAD.messages.push(sent.message);
    return sent;
  },
  sendImage: async (_data: string, caption: string) => {
    await wait(300);
    return echo('image', caption);
  },
  teacherInbox: async () => {
    await wait(300);
    return { threads: demoInbox() };
  },
  teacherThread: async (studentId: string): Promise<TeacherThread> => {
    await wait(250);
    const student = STUDENTS.find((item) => item.id === studentId);
    const thread = TEACHER_THREADS[studentId];
    if (!student || !thread) throw { code: 'notFound', message: 'Élève introuvable.' };
    thread.unread = 0;
    return { student, messages: [...thread.messages] };
  },
  teacherSend: async (studentId: string, kind: 'text' | 'code', body: string) => {
    await wait(300);
    return teacherEcho(studentId, kind, body);
  },
  teacherImage: async (studentId: string, _data: string, caption: string) => {
    await wait(300);
    return teacherEcho(studentId, 'image', caption);
  },
  exercise: async (id: string, _courseId?: string | null): Promise<Exercise> => (id === DEMO_WRITTEN.id ? DEMO_WRITTEN : { ...DEMO_EXERCISE, id, label: DEMO_CATALOGUE.sheets.flatMap((s) => s.exercises).find((e) => e.id === id)?.label ?? DEMO_EXERCISE.label }),
  runStart: async (code: string, onEvent: (event: LiveEvent) => void) => {
    void (async () => {
      await wait(250);
      if (code.includes('input(')) {
        onEvent({ kind: 'stdout', text: 'Prénom ? ' });
        onEvent({ kind: 'input', prompt: 'Prénom ? ' });
        return;
      }
      onEvent({ kind: 'stdout', text: '3\n' });
      onEvent({ kind: 'done', end: { status: 'finished', error: null, detail: null } });
    })();
    return 1;
  },
  runInput: async () => true,
  runStop: async () => {},
  runForget: async () => {},
  checkLocal: async (): Promise<LocalCheck> => {
    await wait(500);
    return { outcome: 'report', report: REPORT };
  },
  checkServer: async (id: string, _code: string): Promise<ServerCheck> => {
    await wait(900);
    // La démonstration garde les validations le temps de la page, comme le serveur.
    if (!DEMO_CATALOGUE.done.includes(id)) DEMO_CATALOGUE.done.push(id);
    return { report: REPORT, newBadge: false, newAchievements: [], recorded: true };
  },
  answerLast: async (id: string) => ({ last: DEMO_ANSWERS[id] ?? null }),
  nyaocDays: async (niveau: NyaocNiveau): Promise<{ edition: NyaocEdition | null }> => {
    await wait(300);
    return { edition: { ...DEMO_NYAOC, intro: niveau === 'premiere' ? DEMO_NYAOC.intro : 'Version Terminale.', days: DEMO_NYAOC.days.map((day) => ({ ...day })) } };
  },
  nyaocCode: async (_niveau: NyaocNiveau, _jour: number) => ({ saved: null, starter: 'def compter_voyants(voyants):\n    pass\n' }),
  nyaocCheck: async (_niveau: NyaocNiveau, jour: number, code: string): Promise<ServerCheck> => {
    await wait(900);
    const reussi = !code.includes('pass');
    const jourDemo = DEMO_NYAOC.days.find((item) => item.day === jour);
    if (reussi && jourDemo) jourDemo.mine = { attempts: 1, solvedAt: new Date().toISOString(), lastWrongAt: null };
    return {
      report: {
        status: reussi ? 'success' : 'failure',
        validated: reussi,
        tests: [
          { ok: reussi, label: 'Exemple de l’énoncé' },
          { ok: reussi, label: 'Données personnelles de l’élève' },
        ],
      },
      newBadge: false,
      newAchievements: [],
      recorded: true,
    };
  },
  answerSend: async (id: string, content: string): Promise<AnswerSent> => {
    await wait(400);
    if (!content.trim()) return { ok: false, error: 'La réponse est vide.' };
    const createdAt = new Date().toISOString();
    DEMO_ANSWERS[id] = { status: 'en_attente', feedback: null, content: content.trim(), createdAt };
    return { ok: true, createdAt };
  },
};
