// Démonstration de l'interface sans compte ni Python, en développement seulement : http://localhost:1420/?demo
// Données fictives (aucun élève réel) ; les résultats d'exécution et de vérification sont simulés.
import type { Catalogue, Exercise, LiveEvent, LocalCheck, Message, ServerCheck, Thread } from './api';

const ex = (id: string, label: string, verified = true) => ({ id, label, type: 'python' as const, hasVerification: verified, localCheck: verified });

export const DEMO_CATALOGUE: Catalogue = {
  user: { fullName: 'Élève Démo', role: 'student', classe: '1G2', preview: false },
  sheets: [
    { courseId: 'demo-listes', courseTitle: 'Listes : parcours et accumulateurs', chapter: 'Structures de données linéaires', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_structures-de-donnees-lineaires.png', gate: null, exercises: [ex('d-l1', '1.1 Somme des éléments'), ex('d-l2', '1.2 Maximum d’une liste'), ex('d-l3', '1.3 Compter les occurrences'), ex('d-l4', '2.1 Liste des carrés')] },
    { courseId: 'demo-piles', courseTitle: 'Piles et files', chapter: 'Structures de données linéaires', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_structures-de-donnees-lineaires.png', gate: { level: 'Pas à pas', ids: ['d-p1', 'd-p2', 'd-p3'] }, exercises: [ex('d-p1', '0.1 [Pas à pas] - Créer la classe Pile'), ex('d-p2', '0.2 [Pas à pas] - Empiler'), ex('d-p3', '0.3 [Pas à pas] - Dépiler'), ex('d-p4', '1.1 [Introduction] - Parenthèses équilibrées')] },
    { courseId: 'demo-boucles', courseTitle: 'Boucles et conditions', chapter: 'Introduction à Python', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_introduction-a-python.png', gate: null, exercises: [ex('d-b1', '1.1 Table de multiplication'), ex('d-b2', '1.2 Nombre mystère'), ex('d-b3', '2.1 FizzBuzz')] },
    { courseId: 'demo-dico', courseTitle: 'Dictionnaires', chapter: 'Dictionnaires et tables', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_dictionnaires-et-tables.png', gate: null, exercises: [ex('d-d1', '1.1 Compter les lettres'), ex('d-d2', '1.2 Inverser un dictionnaire')] },
    { courseId: 'demo-poo', courseTitle: 'Classes et objets', chapter: 'Programmation orientée objet', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_programmation-orientee-objet.png', gate: null, exercises: [ex('d-o1', '1.1 Classe Renard'), ex('d-o2', '1.2 Méthodes')] },
    { courseId: 'demo-algo', courseTitle: 'Tris', chapter: 'Algorithmique', level: '2', pagePath: null, badge: null, art: '/images/chapitres/2/chap_algorithmique.png', gate: null, exercises: [ex('d-a1', '1.1 Tri par sélection'), ex('d-a2', '1.2 Tri par insertion')] },
    { courseId: 'demo-rec', courseTitle: 'Récursivité', chapter: 'Langages et programmation', level: '3', pagePath: null, badge: null, art: '/images/chapitres/3/chap_langages-et-programmation.png', gate: null, exercises: [ex('d-r1', '1.1 Factorielle'), ex('d-r2', '1.2 Puissance rapide')] },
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

export const demoApi = {
  appInfo: async () => ({ version: '0.1.0', site: 'https://www.clementbraun.info/', python: 'CPython 3.12 WebAssembly (démonstration)' }),
  preparePython: async (): Promise<void> => { await wait(400); },
  login: async () => ({ ...DEMO_CATALOGUE, done: [...DEMO_CATALOGUE.done] }),
  logout: async () => {},
  catalogue: async () => ({ ...DEMO_CATALOGUE, done: [...DEMO_CATALOGUE.done] }),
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
  exercise: async (id: string, _courseId?: string | null) => ({ ...DEMO_EXERCISE, id, label: DEMO_CATALOGUE.sheets.flatMap((s) => s.exercises).find((e) => e.id === id)?.label ?? DEMO_EXERCISE.label }),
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
};
