/**
 * Titre et consigne du cadre posé autour de chaque activité d'un cours (components/interactive/InteractiveShell.tsx).
 * Les consignes sont à l'infinitif, comme dans les cours (tests/course-reading.test.ts le vérifie).
 * `marge` : l'activité n'a pas de marge intérieure à elle, le cadre lui en donne une.
 */
export type CourseWidget = { title: string; description: string; marge?: boolean };

/** Activités de SNT, encadrées aussi dans les fiches d'exercices de ce niveau. */
export const SNT_WIDGETS: Record<string, CourseWidget> = {
  WebPreview: { title: 'Terrier HTML', description: 'Modifier le code et regarder la page se construire en direct.' },
  PixelManipulator: { title: 'Loupe à pixels', description: 'Régler les trois composantes et lire la couleur obtenue.' },
  ImageManipulator: { title: 'Atelier image', description: 'Modifier les couleurs comme le ferait un programme.' },
  ImageCompression: { title: 'Laboratoire de compression', description: 'Comparer le poids, la qualité et les détails visibles.' },
  ImageRights: { title: 'Enquête sur les images', description: 'Répondre aux questions avant de publier une photo.' },
  SocialGraph: { title: 'Réseau du renard', description: 'Suivre les relations, les voisins et les chemins dans un graphe social.' },
  GraphMetricsExplorer: { title: 'Mesures d\'un réseau', description: 'Observer comment quelques indicateurs décrivent un graphe.' },
  FilterBubble: { title: 'Dans la bulle', description: 'Tester l\'effet des recommandations sur le fil affiché.' },
  ReflectionInput: { title: 'Carnet d\'observation', description: 'Rédiger une explication personnelle.' },
  PacketTracer: { title: 'Pisteur de paquets', description: 'Suivre un paquet de machine en machine jusqu\'à sa destination.' },
  TcpIpLayers: { title: 'Les couches du réseau', description: 'Ouvrir chaque couche pour lire son rôle.', marge: true },
  EncapsulationVisualizer: { title: 'Poupées russes du réseau', description: 'Observer les enveloppes ajoutées à chaque couche.' },
  GpsCoordinates: { title: 'Boussole GPS', description: 'Déplacer le repère et lire la latitude et la longitude.' },
  TrilaterationMap: { title: 'À la recherche du renard', description: 'Croiser les distances des satellites pour le localiser.', marge: true },
  NmeaDecoder: { title: 'Décodeur GPS', description: 'Transformer une trame brute en informations compréhensibles.' },
  CookieManager: { title: 'Boîte à cookies', description: 'Distinguer les cookies utiles de ceux qui suivent la navigation.' },
  DnsResolver: { title: 'Annuaire du Web', description: 'Suivre la résolution d\'un nom de domaine vers une adresse IP.' },
  UrlBuilder: { title: 'Constructeur d\'URL', description: 'Assembler chaque partie d\'une adresse web.' },
  HttpMethodVisualizer: { title: 'Messager HTTP', description: 'Comparer les requêtes envoyées par un navigateur.' },
  HttpsSimulator: { title: 'Le tunnel sécurisé', description: 'Observer ce que le chiffrement protège pendant le trajet.' },
  PageRankVisualizer: { title: 'Classement des terriers', description: 'Découvrir comment les liens influencent un moteur de recherche.' },
  HtmlStructureExplorer: { title: 'Arbre HTML', description: 'Explorer les balises et leurs relations dans le document.' },
  DataProcessor: { title: 'Atelier des données', description: 'Filtrer, trier et résumer un tableau structuré.' },
  CsvDetective: { title: 'Le renard détective', description: 'Croiser les indices en filtrant une base de suspects.' },
  CloudArchitecture: { title: 'Où vivent les données ?', description: 'Relier les appareils, les services et le stockage dans le nuage.' },
  RgpdRights: { title: 'Les droits du renard', description: 'Retourner chaque carte pour lire un droit et un exemple.' },
  IotSimulator: { title: 'Fabrique d\'objet connecté', description: 'Assembler un capteur, une logique et un actionneur.' },
  IotInterface: { title: 'Maison connectée', description: 'Piloter les objets et observer leurs réactions.' },
  FilterPlayground: { title: 'Filtres photographiques', description: 'Modifier un pixel et lire le calcul appliqué par chaque filtre.' },
  MonstersGallery: { title: 'Bestiaire numérique', description: 'Ouvrir une année pour voir les pages créées en classe.', marge: true },
  CarteGpsPlayground: { title: 'Carte du renard', description: 'Modifier le programme, l\'exécuter et regarder la carte.' },
};

/** Activités des autres niveaux, encadrées dans les cours et les TP (pas dans leurs fiches d'exercices). */
const OTHER_WIDGETS: Record<string, CourseWidget> = {
  BinaryPixelArt: { title: 'Pixels et bits', description: 'Colorier des cases et lire le code binaire de chaque ligne.' },
  PasswordCracker: { title: 'Casseur de mots de passe', description: 'Mesurer le temps nécessaire pour retrouver un mot de passe court.' },
  AlgorithmRace: { title: 'Course de tri', description: 'Lancer le tri et suivre chaque échange.' },
  SortingVisualizer: { title: 'Tri pas à pas', description: 'Avancer étape par étape et suivre les échanges.' },
  SortingComparator: { title: 'Comparateur de tris', description: 'Lancer deux tris sur la même liste et comparer leurs étapes.' },
  BinarySearchVisualizer: { title: 'Recherche dichotomique', description: 'Choisir une valeur et suivre la zone de recherche qui se réduit.' },
  LinearVsBinarySearch: { title: 'Deux recherches comparées', description: 'Lancer les deux recherches et comparer le nombre d\'étapes.' },
  CallStackVisualizer: { title: 'Pile d\'appels', description: 'Avancer pas à pas et observer les appels empilés, puis dépilés.' },
  TreeVisualizer: { title: 'Arbre binaire', description: 'Ajouter ou retirer des nœuds et lire les parcours.' },
  GraphVisualizer: { title: 'Atelier des graphes', description: 'Modifier le graphe et comparer ses représentations.' },
  LinearStructureVisualizer: { title: 'Pile et file', description: 'Ajouter et retirer des éléments pour comparer les deux structures.' },
  SqlEditor: { title: 'Requêtes SQL', description: 'Écrire une requête, l\'exécuter et lire le résultat.' },
  PythonPlayground: { title: 'Atelier Python', description: 'Modifier le programme, puis l\'exécuter.' },
};

/** Toutes les activités encadrées dans un cours, quel que soit le niveau. */
export const COURSE_WIDGETS: Record<string, CourseWidget> = { ...SNT_WIDGETS, ...OTHER_WIDGETS };
