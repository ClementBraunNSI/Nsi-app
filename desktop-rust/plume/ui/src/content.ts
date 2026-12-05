// Contenu pédagogique de Plume : leçons du guide, modèles de documents et défis.
// Textes impersonnels (infinitif ou passif), comme sur le site. Les exemples de prompts s'écrivent aussi à l'infinitif.

export type Lecon = { id: string; titre: string; texte: string; exemple: string };
export type Modele = { id: string; titre: string; description: string; nomFichier: string; contenu: string };
export type Defi = { id: string; titre: string; consigne: string; cible: string; depart: string; indice: string };

const bloc = (langage: string, code: string) => '```' + langage + '\n' + code + '\n```';

export const AIDE_MEMOIRE: { syntaxe: string; rendu: string }[] = [
  { syntaxe: '# Titre', rendu: 'titre de niveau 1 (jusqu’à ######)' },
  { syntaxe: '**gras**', rendu: 'gras' },
  { syntaxe: '*italique*', rendu: 'italique' },
  { syntaxe: '~~barré~~', rendu: 'barré' },
  { syntaxe: '- élément', rendu: 'liste à puces' },
  { syntaxe: '1. élément', rendu: 'liste numérotée' },
  { syntaxe: '- [ ] tâche', rendu: 'case à cocher' },
  { syntaxe: '[texte](https://…)', rendu: 'lien' },
  { syntaxe: '![description](image.png)', rendu: 'image' },
  { syntaxe: '`code`', rendu: 'code dans une phrase' },
  { syntaxe: '```python', rendu: 'début d’un bloc de code' },
  { syntaxe: '> citation', rendu: 'citation' },
  { syntaxe: '| a | b |', rendu: 'ligne de tableau' },
  { syntaxe: '---', rendu: 'séparateur' },
  { syntaxe: '$x^2$', rendu: 'formule dans le texte' },
  { syntaxe: '$$ … $$', rendu: 'formule centrée, sur ses propres lignes' },
  { syntaxe: '```mermaid', rendu: 'début d’un schéma (graphe, arbre, échanges…)' },
];

export const LECONS: Lecon[] = [
  {
    id: 'titres',
    titre: 'Titres',
    texte:
      'Un titre commence par un ou plusieurs « # » suivis d’une espace. Un « # » donne le titre principal, « ## » une partie, « ### » une sous-partie, et ainsi de suite jusqu’à six. Un document a en général un seul titre de niveau 1.',
    exemple: '# Le projet\n\n## Présentation\n\n### Les règles du jeu\n\n## Installation',
  },
  {
    id: 'paragraphes',
    titre: 'Paragraphes et retours à la ligne',
    texte:
      'Une ligne vide sépare deux paragraphes. Un simple retour à la ligne ne suffit pas : les deux lignes se suivent dans le rendu. Pour revenir à la ligne sans changer de paragraphe, terminer la ligne par une barre oblique inversée « \\ ».',
    exemple: 'Premier paragraphe,\nsur deux lignes dans le texte.\n\nDeuxième paragraphe.\\\nUne nouvelle ligne dans le même paragraphe.',
  },
  {
    id: 'emphase',
    titre: 'Gras, italique, barré',
    texte:
      'Le texte entre deux astérisques est en italique, entre deux paires d’astérisques en gras. Les tirets bas « _ » fonctionnent aussi. Deux tildes de chaque côté barrent le texte.',
    exemple: 'Une **variable** garde une valeur en *mémoire*.\n\nLe ~~langage~~ programme est prêt.\n\n***Gras et italique*** à la fois.',
  },
  {
    id: 'puces',
    titre: 'Listes à puces',
    texte:
      'Chaque élément commence par « - » (ou « * ») suivi d’une espace. Pour une sous-liste, décaler les lignes de deux espaces sous l’élément parent.',
    exemple: '- Entrées\n- Traitement\n  - calcul\n  - affichage\n- Sorties',
  },
  {
    id: 'numeros',
    titre: 'Listes numérotées',
    texte:
      'Un nombre suivi d’un point et d’une espace commence un élément. Le rendu renumérote dans l’ordre : écrire « 1. » sur toutes les lignes fonctionne aussi.',
    exemple: '1. Lire l’énoncé.\n2. Écrire le programme.\n3. Le tester.\n4. Le rendre.',
  },
  {
    id: 'cases',
    titre: 'Cases à cocher',
    texte: 'Dans une liste, « [ ] » après le tiret donne une case vide, « [x] » une case cochée. Pratique pour suivre l’avancée d’un projet.',
    exemple: '- [x] Écrire le menu\n- [x] Gérer les scores\n- [ ] Ajouter des niveaux',
  },
  {
    id: 'liens',
    titre: 'Liens',
    texte:
      'Le texte du lien entre crochets, l’adresse entre parenthèses, collés l’un à l’autre. Une adresse entre chevrons « < > » devient aussi un lien.',
    exemple: 'Les exercices sont sur [la tanière du code](https://www.clementbraun.info).\n\nAdresse directe : <https://www.python.org>',
  },
  {
    id: 'images',
    titre: 'Images',
    texte:
      'Comme un lien, précédé d’un point d’exclamation. Le texte entre crochets décrit l’image pour les personnes qui ne la voient pas : il ne faut pas le laisser vide. Le chemin se compte depuis le dossier du document, par exemple « images/capture.png ».',
    exemple: '![Un renard assis](renards/renard-assis.png)',
  },
  {
    id: 'code',
    titre: 'Code',
    texte:
      'Dans une phrase, le code se met entre accents graves « ` ». Pour un programme entier, l’entourer de deux lignes de trois accents graves, et indiquer le langage après les premiers pour la coloration.',
    exemple: 'La fonction `print` affiche un texte :\n\n' + bloc('python', 'for i in range(3):\n    print("Bonjour", i)'),
  },
  {
    id: 'citations',
    titre: 'Citations',
    texte: 'Une ligne qui commence par « > » est une citation. Elle peut contenir d’autres éléments : listes, gras, code…',
    exemple: '> Un programme se lit plus souvent qu’il ne s’écrit.\n>\n> Penser aux **noms de variables**.',
  },
  {
    id: 'tableaux',
    titre: 'Tableaux',
    texte:
      'Les colonnes sont séparées par « | ». Sous la ligne d’en-tête, une ligne de tirets sépare l’en-tête du reste. Des deux-points dans cette ligne alignent la colonne : « :--- » à gauche, « :---: » au centre, « ---: » à droite.',
    exemple: '| Type | Exemple | Modifiable |\n| :--- | :---: | ---: |\n| int | 42 | non |\n| list | [1, 2] | oui |',
  },
  {
    id: 'separateurs',
    titre: 'Séparateurs et caractères spéciaux',
    texte:
      'Trois tirets seuls sur une ligne, précédés d’une ligne vide, tracent un séparateur. Pour afficher un caractère de Markdown tel quel (astérisque, dièse…), le précéder d’une barre oblique inversée « \\ ».',
    exemple: 'Première partie.\n\n---\n\nDeuxième partie, avec un astérisque affiché : 3 \\* 4 = 12.',
  },
  {
    id: 'formules',
    titre: 'Formules mathématiques',
    texte:
      'Une formule s’écrit entre deux « $ » dans une phrase, ou entre deux lignes « $$ » pour être centrée. À l’intérieur : « ^ » pour un exposant, « _ » pour un indice, des accolades pour regrouper plusieurs caractères (« 2^{10} »), « \\frac{a}{b} » pour une fraction, « \\sqrt{x} » pour une racine, « \\times » pour le signe multiplier. C’est la notation LaTeX, celle des scientifiques.',
    exemple:
      'Un octet peut prendre $2^8 = 256$ valeurs.\n\nLe nombre binaire $1011_2$ vaut $11_{10}$.\n\n$$\n\\sum_{i=0}^{n-1} 2^i = 2^n - 1\n$$\n\nLa moyenne de $a$ et $b$ vaut $\\frac{a + b}{2}$.',
  },
  {
    id: 'graphes',
    titre: 'Schémas : graphes et arbres',
    texte:
      'Un bloc de code « mermaid » est dessiné en schéma. « graph LR » commence un graphe de gauche à droite (« graph TD » : de haut en bas). Chaque ligne relie deux sommets : « A --- B » sans flèche, « A --> B » avec une flèche, « A -- 5 --- B » avec une étiquette. Le texte d’un sommet s’écrit entre crochets, ou entre doubles parenthèses pour un rond : « A[Paris] », « R((8)) ».',
    exemple:
      'Un graphe pondéré :\n\n' +
      bloc('mermaid', 'graph LR\n  P[Paris] -- 450 --- L[Lyon]\n  L -- 300 --- M[Marseille]\n  P -- 780 --- M') +
      '\n\nUn arbre binaire de recherche :\n\n' +
      bloc('mermaid', 'graph TD\n  R((8)) --> G((3))\n  R --> D((10))\n  G --> GG((1))\n  G --> GD((6))'),
  },
  {
    id: 'organigramme',
    titre: 'Schémas : un algorithme',
    texte:
      '« flowchart TD » dessine un organigramme. La forme d’une case dépend de ses délimiteurs : « ([Début]) » pour le début et la fin, « [/Lire n/] » pour une entrée, « {…} » pour une question, « […] » pour une instruction. Le texte d’une flèche s’écrit entre deux tirets : « T -- oui --> A ». Un texte qui contient des symboles (« > », « = ») se met entre guillemets.',
    exemple: bloc(
      'mermaid',
      'flowchart TD\n  D([Début]) --> L[/Lire n/]\n  L --> T{"n > 0 ?"}\n  T -- oui --> A["afficher n"]\n  A --> M["n = n - 1"]\n  M --> T\n  T -- non --> F([Fin])',
    ),
  },
  {
    id: 'echanges',
    titre: 'Schémas : échanges entre machines',
    texte:
      '« sequenceDiagram » dessine les messages échangés entre des participants, dans l’ordre, de haut en bas : « A->>B: message » pour un message, « B-->>A: réponse » (en pointillés) pour une réponse. Pratique pour décrire un protocole réseau : poignée de main de TCP, requête et réponse HTTP…',
    exemple: bloc(
      'mermaid',
      'sequenceDiagram\n  participant C as Client\n  participant S as Serveur\n  C->>S: SYN\n  S-->>C: SYN, ACK\n  C->>S: ACK\n  C->>S: GET /index.html\n  S-->>C: 200 OK',
    ),
  },
  {
    id: 'ia',
    titre: 'Markdown et IA : un prompt bien construit',
    texte:
      'Les assistants d’IA lisent très bien le Markdown, et répondent souvent avec. Structurer un prompt en parties titrées (rôle, contexte, tâche, contraintes, format attendu) rend la demande plus claire et la réponse plus précise. Les listes séparent les contraintes, les blocs de code délimitent les données ou les exemples sans ambiguïté.',
    exemple:
      '# Rôle\n\nProfesseur de NSI qui explique simplement.\n\n# Tâche\n\nExpliquer la récursivité à un élève de première.\n\n# Contraintes\n\n- dix lignes au plus\n- un seul exemple, en Python\n- chaque mot technique défini\n\n# Format de la réponse\n\nUn titre, une explication courte, puis un bloc de code commenté.',
  },
  {
    id: 'readme',
    titre: 'Le README d’un projet',
    texte:
      'Le fichier README.md présente un projet : à quoi il sert, comment le lancer, ce qu’il sait faire, qui l’a écrit. C’est le premier fichier lu sur GitHub, où le Markdown est affiché avec sa mise en forme.',
    exemple: '# Pendu\n\nLe jeu du pendu, en Python.\n\n## Lancer le jeu\n\n' + bloc('bash', 'python pendu.py') + '\n\n## Auteurs\n\n- Léa\n- Sami',
  },
];

export const MODELES: Modele[] = [
  {
    id: 'readme',
    titre: 'README de projet',
    description: 'Présentation d’un projet : but, lancement, fonctionnalités, équipe.',
    nomFichier: 'README.md',
    contenu:
      '# Nom du projet\n\nUne phrase qui dit à quoi sert le projet.\n\n![Capture d’écran du projet](images/capture.png)\n\n## Lancer le projet\n\n' +
      bloc('bash', 'python main.py') +
      '\n\n## Fonctionnalités\n\n- [x] première fonctionnalité terminée\n- [ ] fonctionnalité en cours\n\n## Organisation du code\n\n| Fichier | Rôle |\n| --- | --- |\n| main.py | point d’entrée |\n| jeu.py | règles du jeu |\n\n## Équipe\n\n- Prénom Nom : rôle dans le projet\n- Prénom Nom : rôle dans le projet\n',
  },
  {
    id: 'prompt',
    titre: 'Prompt pour une IA',
    description: 'Demande structurée : rôle, contexte, tâche, contraintes, format, exemple.',
    nomFichier: 'prompt.md',
    contenu:
      '# Rôle\n\nQui doit répondre : spécialiste, professeur, relecteur…\n\n# Contexte\n\nCe qu’il faut savoir pour répondre : niveau, projet, ce qui a déjà été fait.\n\n# Tâche\n\nCe qui est demandé, en une ou deux phrases précises.\n\n# Contraintes\n\n- longueur maximale\n- langage ou outils imposés\n- ce qu’il ne faut pas faire\n\n# Format de la réponse\n\nTitres, liste, tableau, bloc de code… : décrire la forme attendue.\n\n# Exemple\n\n' +
      bloc('', 'Un exemple de ce qui est attendu, ou les données à traiter.') +
      '\n',
  },
  {
    id: 'tp',
    titre: 'Compte rendu de TP',
    description: 'Objectif, démarche numérotée, résultats en tableau, conclusion.',
    nomFichier: 'compte-rendu.md',
    contenu:
      '# Compte rendu : titre du TP\n\n## Objectif\n\nCe que le TP cherche à montrer.\n\n## Démarche\n\n1. Première étape.\n2. Deuxième étape.\n3. Troisième étape.\n\n## Programme\n\n' +
      bloc('python', '# programme utilisé') +
      '\n\n## Résultats\n\n| Essai | Valeur | Remarque |\n| --- | --- | --- |\n| 1 |  |  |\n| 2 |  |  |\n\n## Conclusion\n\nCe que montrent les résultats.\n',
  },
  {
    id: 'revision',
    titre: 'Fiche de révision',
    description: 'Notions, définitions, exemple de code, points à retenir.',
    nomFichier: 'fiche.md',
    contenu:
      '# Chapitre : titre\n\n## Notions\n\n- **notion 1** : définition courte\n- **notion 2** : définition courte\n\n## Exemple\n\n' +
      bloc('python', '# exemple commenté') +
      '\n\n> À retenir : la phrase la plus importante du chapitre.\n\n## Je sais…\n\n- [ ] expliquer la notion 1\n- [ ] écrire l’exemple sans aide\n',
  },
];

export const DEFIS: Defi[] = [
  {
    id: 'titre',
    titre: 'Un titre, un paragraphe',
    consigne: 'Écrire un titre de niveau 1 « Mon projet », puis le paragraphe du rendu attendu en dessous.',
    cible: '# Mon projet\n\nUn jeu de devinettes écrit en Python.',
    depart: '',
    indice: 'Un « # » suivi d’une espace, puis une ligne vide avant le paragraphe.',
  },
  {
    id: 'plan',
    titre: 'Trois niveaux de titres',
    consigne: 'Reproduire le plan : un titre de niveau 1, deux parties de niveau 2, et une sous-partie de niveau 3 dans la première partie.',
    cible: '# Les réseaux\n\n## Le modèle TCP/IP\n\n### La couche transport\n\n## Les adresses IP',
    depart: 'Les réseaux\nLe modèle TCP/IP\nLa couche transport\nLes adresses IP',
    indice: '« # » pour le niveau 1, « ## » pour le niveau 2, « ### » pour le niveau 3.',
  },
  {
    id: 'emphase',
    titre: 'Gras et italique',
    consigne: 'Le texte est déjà écrit : mettre en gras et en italique les mêmes mots que dans le rendu attendu.',
    cible: 'Une **variable** garde une valeur en *mémoire*. Son nom doit être choisi avec **soin**.',
    depart: 'Une variable garde une valeur en mémoire. Son nom doit être choisi avec soin.',
    indice: '« **mot** » pour le gras, « *mot* » pour l’italique.',
  },
  {
    id: 'puces',
    titre: 'Une liste à puces',
    consigne: 'Transformer les lignes du matériel en liste à puces.',
    cible: 'Le matériel :\n\n- clavier\n- souris\n- écran\n- unité centrale',
    depart: 'Le matériel :\nclavier\nsouris\nécran\nunité centrale',
    indice: 'Chaque élément commence par « - » suivi d’une espace.',
  },
  {
    id: 'etapes',
    titre: 'Des étapes dans l’ordre',
    consigne: 'Écrire le titre de niveau 2 puis les quatre étapes en liste numérotée.',
    cible: '## Lancer un programme\n\n1. Ouvrir l’éditeur.\n2. Écrire le programme.\n3. Enregistrer le fichier.\n4. Lancer le programme.',
    depart: '',
    indice: '« 1. », « 2. »… en début de ligne, suivis d’une espace.',
  },
  {
    id: 'sous-liste',
    titre: 'Une liste dans une liste',
    consigne: 'Ranger chaque langage sous sa famille : décaler les sous-éléments pour former deux sous-listes.',
    cible: '- Langages du web\n  - HTML\n  - CSS\n  - JavaScript\n- Langages de programmation\n  - Python\n  - C',
    depart: '- Langages du web\n- HTML\n- CSS\n- JavaScript\n- Langages de programmation\n- Python\n- C',
    indice: 'Deux espaces au début d’une ligne la placent sous l’élément du dessus.',
  },
  {
    id: 'cases',
    titre: 'Une liste de tâches',
    consigne: 'Écrire la liste de tâches avant le rendu d’un projet : deux tâches faites, deux à faire.',
    cible: '## Avant de rendre le projet\n\n- [x] Tester le programme\n- [x] Commenter les fonctions\n- [ ] Écrire le fichier README\n- [ ] Déposer le dossier sur l’ENT',
    depart: '',
    indice: '« - [x] » pour une case cochée, « - [ ] » pour une case vide.',
  },
  {
    id: 'liens',
    titre: 'Un lien et une image',
    consigne: 'Écrire la phrase avec son lien, puis afficher l’image du renard assis (chemin : renards/renard-assis.png).',
    cible: 'Les exercices sont sur [la tanière du code](https://www.clementbraun.info).\n\n![Un renard assis](renards/renard-assis.png)',
    depart: 'Les exercices sont sur la tanière du code.',
    indice: '« [texte](adresse) » pour un lien, « ![description](chemin) » pour une image.',
  },
  {
    id: 'code',
    titre: 'Du code dans le texte',
    consigne: 'Écrire « len » comme du code dans la phrase, puis le programme dans un bloc de code Python.',
    cible: 'La fonction `len` donne la longueur d’une liste :\n\n' + bloc('python', 'notes = [12, 15, 9]\nprint(len(notes))'),
    depart: 'La fonction len donne la longueur d’une liste :\n\nnotes = [12, 15, 9]\nprint(len(notes))',
    indice: '« `len` » dans la phrase ; trois accents graves suivis de « python » avant le programme, et trois après.',
  },
  {
    id: 'citation',
    titre: 'Une citation',
    consigne: 'Mettre la phrase en citation, puis l’origine en italique dans un paragraphe à part.',
    cible: '> Un programme se lit plus souvent qu’il ne s’écrit.\n\n*Proverbe de programmeurs*',
    depart: 'Un programme se lit plus souvent qu’il ne s’écrit.\n\nProverbe de programmeurs',
    indice: '« > » au début de la ligne citée.',
  },
  {
    id: 'tableau',
    titre: 'Un tableau',
    consigne: 'Reproduire le tableau des types Python : trois colonnes, une ligne d’en-tête et trois lignes.',
    cible: '| Type | Exemple | Modifiable |\n| --- | --- | --- |\n| int | 42 | non |\n| list | [1, 2] | oui |\n| str | "nsi" | non |',
    depart: '',
    indice: 'Colonnes séparées par « | » ; sous l’en-tête, « | --- | --- | --- | ».',
  },
  {
    id: 'formule',
    titre: 'Une formule',
    consigne: 'Écrire la phrase avec ses deux formules dans le texte, puis la formule centrée en dessous.',
    cible: 'Un nombre de $n$ bits peut prendre $2^n$ valeurs. Pour un octet :\n\n$$\n2^8 = 256\n$$',
    depart: 'Un nombre de n bits peut prendre 2^n valeurs. Pour un octet :\n\n2^8 = 256',
    indice: '« $n$ » dans la phrase ; une ligne « $$ » avant la formule à centrer, et une autre après.',
  },
  {
    id: 'graphe',
    titre: 'Un graphe',
    consigne: 'Dessiner le réseau sous le titre : un schéma « mermaid » où R1 est relié à R2 et à R3, et R2 à R3.',
    cible: '## Le réseau\n\n' + bloc('mermaid', 'graph LR\n  R1 --- R2\n  R1 --- R3\n  R2 --- R3'),
    depart: '## Le réseau\n\n',
    indice: 'Trois accents graves suivis de « mermaid », puis « graph LR » et une ligne « R1 --- R2 » par liaison.',
  },
  {
    id: 'poignee',
    titre: 'Une poignée de main',
    consigne: 'Décrire la poignée de main de TCP : le client envoie SYN au serveur, le serveur répond SYN-ACK, le client termine par ACK.',
    cible: bloc('mermaid', 'sequenceDiagram\n  Client->>Serveur: SYN\n  Serveur->>Client: SYN-ACK\n  Client->>Serveur: ACK'),
    depart: '',
    indice: 'Un bloc « mermaid » qui commence par « sequenceDiagram », puis une ligne par message : « Client->>Serveur: SYN ».',
  },
  {
    id: 'reparer',
    titre: 'Réparer un compte rendu',
    consigne: 'Ce texte contient des erreurs de syntaxe : les corriger pour obtenir le rendu attendu.',
    cible: '# Compte rendu\n\n## Objectif\n\nMesurer la vitesse d’un tri.\n\n## Résultats\n\n- Le tri par sélection est lent.\n- Le tri fusion est rapide.',
    depart: '#Compte rendu\n##Objectif\nMesurer la vitesse d’un tri.\n##Résultats\n-Le tri par sélection est lent.\n-Le tri fusion est rapide.',
    indice: 'Une espace après « # » et après « - », une ligne vide entre les blocs.',
  },
  {
    id: 'prompt',
    titre: 'Un prompt bien construit',
    consigne: 'Structurer la demande à une IA : quatre parties titrées, les contraintes en liste.',
    cible:
      '# Rôle\n\nProfesseur de NSI qui explique simplement.\n\n# Tâche\n\nExpliquer la récursivité à un élève de première.\n\n# Contraintes\n\n- dix lignes au plus\n- un seul exemple, en Python\n- chaque mot technique défini\n\n# Format de la réponse\n\nUn titre, une explication courte, puis un bloc de code commenté.',
    depart:
      'Rôle\nProfesseur de NSI qui explique simplement.\nTâche\nExpliquer la récursivité à un élève de première.\nContraintes\ndix lignes au plus\nun seul exemple, en Python\nchaque mot technique défini\nFormat de la réponse\nUn titre, une explication courte, puis un bloc de code commenté.',
    indice: 'Un titre « # » par partie, une ligne vide entre les blocs, « - » devant chaque contrainte.',
  },
  {
    id: 'readme',
    titre: 'Le README complet',
    consigne: 'Écrire le README du projet Pendu : titre, présentation, commande de lancement, fonctionnalités et tableau de l’équipe.',
    cible:
      '# Pendu\n\nLe jeu du pendu en Python, écrit en première NSI.\n\n## Lancer le jeu\n\n' +
      bloc('bash', 'python pendu.py') +
      '\n\n## Fonctionnalités\n\n- choix d’un mot au hasard\n- affichage des lettres trouvées\n- six erreurs autorisées\n\n## Équipe\n\n| Nom | Rôle |\n| --- | --- |\n| Léa | interface |\n| Sami | logique du jeu |',
    depart: '',
    indice: 'Tout ce qui a été vu : titres, bloc de code « bash », liste, tableau.',
  },
];
