<<<<<<< HEAD
# Goupil

La suite bureautique de la tanière : une seule application, un module par type de document.

| Module | Rôle | État |
| --- | --- | --- |
| **Boulier** | tableur | version 0.1 : formules, références, recopie, tri, filtre, mise en forme conditionnelle, graphiques, 12 missions |
| **Parchemin** | traitement de texte | prochaine version |
| **Lanterne** | présentation | ensuite |

## Format de fichier

`.goupil` est un ZIP : `mimetype` (non compressé), `goupil.json` (format, version, module), `contenu.json` et, plus
tard, `images/`. Un double-clic ouvre le document dans le bon module. Les échanges se font en `.xlsx` (formules
traduites en anglais, mises en forme, filtres et règles de couleur ; les graphiques restent dans Goupil) et en `.csv`
(valeurs, séparateur `;`). L'impression passe par la boîte d'impression du système, qui propose le PDF.

## Missions

Chaque mission part d'un classeur prêt à compléter ; les critères sont vérifiés dans l'application. Pour les formules,
la vérification change des valeurs en coulisses et recalcule : un nombre recopié à la main ou un `$` oublié sont
repérés. Niveaux : Découverte, Seconde et SNT (données structurées, CSV), PIX. Le jeu de données « arbres du parc » est
fictif, construit comme les inventaires d'arbres publiés en données ouvertes.

## Développement

Depuis `desktop-rust/` :

```
npm run goupil:ui:dev        # interface seule dans le navigateur (port 1424)
npm run goupil:ui:test       # moteur de formules, fichiers, missions
npm run goupil:dev           # application complète
npm run goupil:build -- --bundles nsis
cargo test -p goupil
```

L'interface (React) n'a accès ni aux fichiers ni au réseau : le cœur Rust (`src-tauri/src/lib.rs`) ouvre les boîtes
de dialogue du système et ne lit que les fichiers choisis par l'utilisateur. Aucune donnée n'est envoyée.
=======
# Goupil : la suite bureautique de la tanière

Application de bureau pour les élèves, qui réunit trois modules dans une même fenêtre : **Parchemin** (traitement de texte), **Boulier** (tableur) et **Lanterne** (présentation). L'accueil propose les modules et ouvre n'importe quel document dans le bon. Tauri 2, même famille et mêmes renards que Plume, Pelage et Terrier.

Les trois modules sont complets. Chacun garde son brouillon (rien n'est perdu si la fenêtre se ferme), que l'accueil propose de reprendre.

## Un fichier, trois modules

Un document Goupil est un fichier `.goupil` : une archive ZIP qui contient `mimetype` (non compressé, en premier, comme OpenDocument), `goupil.json` (module, version du format), `contenu.json` (le document) et, pour le texte et la présentation, `images/`. Voir `ui/src/commun/fichier.ts`. Un `.goupil` d'une version plus récente est refusé avec un message clair. Seule l'extension `.goupil` est associée à Goupil à l'installation : les `.docx`, `.xlsx`, `.pptx` et `.csv` continuent de s'ouvrir avec le logiciel habituel de l'ordinateur.

## Parchemin, le traitement de texte

- Éditeur TipTap 3 (ProseMirror) : styles (Titre 1 à 3, citation, code), police, taille, gras, italique, souligné, barré, couleur, surlignage, alignements, listes à puces et numérotées (avec sous-listes), liens (Ctrl+clic les ouvre dans le navigateur), images (bouton ou Ctrl+V, redimensionnables), tableaux (lignes, colonnes, fusion, en-tête), saut de page (Ctrl+Entrée), ligne de séparation, **sommaire automatique**, date du jour, vérification de l'orthographe du système.
- Page A4 blanche, compte des mots, plan du document (titres cliquables).
- **Guide** (styles, hiérarchie des titres, listes, tableaux, sources…) et **10 défis** (titres, listes, gras et italique, tableau, lien, alignement, sommaire, saut de page, citation), vérifiés sur la structure du document.
- **Fichiers** : `.goupil` ; `.docx` ouvert et enregistré (styles Word Heading1…, listes, tableaux, images, liens ; le sommaire devient un champ « table des matières » de Word, et redevient automatique à la réouverture) ; `.md` et `.txt` ouverts ; export Markdown et page web ; impression ou PDF.

## Lanterne, la présentation

- Diapositives 16:9 (1280 × 720) : dispositions (titre, titre et contenu, deux colonnes, image, section, titre seul, vide), zones de texte écrites sur place, images (bouton ou Ctrl+V), formes ; éléments déplacés et redimensionnés à la souris (repères au centre), au clavier, ou par leurs coordonnées ; premier plan, arrière-plan, copier-coller, dupliquer.
- 6 thèmes, fond par diapositive, transitions (fondu, glissement), notes pour l'oral ; miniatures à faire glisser pour changer l'ordre.
- **Diaporama** plein écran (flèches, espace, B pour l'écran noir, Échap) et **mode présentateur** (diapositive, suivante, notes, chronomètre).
- Conseils affichés pendant l'édition : nombre de mots (40 au plus), contraste du texte sur son fond (règle WCAG, 4,5 au moins), diapositive sans titre.
- **Guide** (règles d'une bonne présentation, raccourcis) et **8 défis** (diapositive de titre, plan, une idée par diapositive, image, notes, contraste, ordre, thème et transitions).
- **Fichiers** : `.goupil` ; `.pptx` ouvert et enregistré (textes, puces, images, formes, fonds, notes, transitions ; à l'ouverture, les espaces réservés d'un modèle PowerPoint prennent la place de leur disposition) ; impression ou PDF, avec ou sans les notes.

## Boulier, le tableur

- **Formules en français**, comme Excel et LibreOffice en français : `=SOMME(B2:B9)`, virgule décimale, « ; » entre les arguments, 37 fonctions (statistiques, SI, NB.SI, SOMME.SI, RECHERCHEV, texte, dates, hasard). Pendant l'écriture : propositions de fonctions (Tab), syntaxe de la fonction avec l'argument en cours, cellules citées encadrées de couleur, cellules ajoutées à la formule d'un clic ou d'un glisser, F4 pour les « $ », parenthèses fermées à la validation.
- **Erreurs expliquées** : la barre sous la formule dit pourquoi (`#DIV/0! Division par zéro : la cellule E2 est vide ou vaut 0`) et où l'erreur est née, avec un lien vers la cellule.
- Recopie à la poignée (suites de nombres, références décalées), copier-coller (formules décalées dans Boulier, texte tabulé avec les autres logiciels), insertion et suppression de lignes et de colonnes (les formules de toutes les feuilles suivent), plusieurs feuilles, formats (nombre, pourcentage, euro, date, texte), mise en forme, tri, filtre, mise en forme conditionnelle, graphiques (histogramme, barres, courbe, secteurs, nuage de points), annuler et rétablir.
- **Guide** (notions et fonctions, avec recherche) et **11 défis** (SOMME, statistiques, recopie, `$`, SI, NB.SI, tri, mise en forme conditionnelle, graphique, RECHERCHEV, filtre). La vérification change les données pour s'assurer qu'une formule calcule vraiment : un nombre tapé à la main ne passe pas.
- **Fichiers** : `.goupil` ; `.xlsx` ouvert et enregistré (formules traduites en anglais dans le fichier, mise en forme, règles et filtre gardés) ; `.csv` ouvert (séparateur reconnu, UTF-8 ou Windows-1252) et exporté. Impression ou PDF de la feuille et de ses graphiques.

L'interface n'a accès ni aux fichiers ni au réseau : elle passe par le cœur Rust, qui ouvre les boîtes de dialogue du système et ne lit ou ne réécrit que les fichiers choisis par la personne (ouverture, enregistrement, glisser-déposer, « Ouvrir avec »). Le document en cours est gardé dans l'application : rien n'est perdu si la fenêtre se ferme, l'accueil propose de le reprendre.

## Organisation

| Dossier | Contenu |
|---|---|
| `src-tauri/` | cœur Rust : choisir, lire (octets), enregistrer (octets envoyés tels quels, écriture par fichier temporaire), imprimer, liens ; configuration, icônes, installateurs |
| `ui/src/App.tsx` | accueil, ouverture d'un fichier dans le bon module, brouillons à reprendre |
| `ui/src/commun/` | appels au cœur Rust (`api.ts`), format `.goupil`, lecture du XML Office, texte enrichi partagé (`riche.ts` : extensions TipTap, saut de page, sommaire), images, petits composants, réglages gardés |
| `ui/src/texte/` | Parchemin : `EditeurTexte.tsx` (barre et page), `Parchemin.tsx` (document, plan, guide, défis), `docx.ts`, `document.ts` (fichiers, Markdown, page web), `defis.ts`, `guide.ts` |
| `ui/src/presentation/` | Lanterne : `modele.ts` (diapositives, thèmes, dispositions, contraste), `Diapo.tsx` (dessin d'une diapositive), `EditeurDiapos.tsx` (édition), `Diaporama.tsx`, `Lanterne.tsx` (document, guide, défis), `pptx.ts`, `document.ts`, `defis.ts` |
| `ui/src/tableur/` | Boulier : `formules.ts` (découpage, analyse, recopie), `calcul.ts` (calcul et erreurs expliquées), `structure.ts` (lignes et colonnes), `operations.ts` (tri, filtre, mise en forme conditionnelle, données des graphiques), `xlsx.ts`, `csv.ts`, `document.ts` (fichiers, impression), `Grille.tsx` (grille virtuelle), `Tableur.tsx` (édition), `Boulier.tsx` (document, guide, défis), `defis.ts`, `guide.ts` |
| `../scripts/goupil.mjs` | lance la CLI Tauri sur Goupil |

Le clavier de la grille passe par une zone de texte cachée : la frappe (accents et touches mortes compris) commence l'écriture dans la cellule, et Ctrl+C / Ctrl+V passent par le presse-papiers du système dans la fenêtre Tauri comme dans un navigateur. Aucun glisser-déposer HTML5 (il ne fonctionne pas dans les fenêtres Tauri) : tout se fait aux événements de souris.

## Lancer en développement

Dans `desktop-rust/`, après `npm install` :
- `npm run goupil:dev` : l'application, dans sa fenêtre ;
- `npm run goupil:ui:dev`, puis `http://127.0.0.1:1424` : l'interface seule (ouvrir et enregistrer passent par le choix de fichier et le téléchargement du navigateur).

## Tests

- `npm run goupil:ui:test` : tableur (formules, calcul et erreurs, recopie, lignes et colonnes), fichiers aller-retour (`.goupil` des trois modules, `.xlsx`, `.csv`, `.docx` avec listes imbriquées et sommaire, `.pptx` avec notes, images et formes, Markdown), défis des trois modules (le départ échoue, la solution réussit). Avec `GOUPIL_ESSAI=<dossier>`, les tests y écrivent `essai.xlsx`, `essai.docx` et `essai.pptx`, à ouvrir dans Office ou LibreOffice ;
- `cargo test -p goupil` : noms de fichiers décodés, seuls les fichiers choisis sont lisibles.

## Construire et publier

Avec `.github/workflows/goupil.yml`, **lancé à la main** : onglet **Actions**, **Goupil**, **Run workflow** (les trois systèmes par défaut, ou Linux seul). AppImage et `.deb` pour Linux (essayés sur un écran virtuel : `APPLICATION=Goupil TITRE_INTERFACE=Accueil`, pas de frappe), installateurs Windows et macOS, puis release `goupil-v<version>`. Un fichier déjà publié n'est jamais remplacé : pour une nouvelle version, changer `version` dans `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`.

L'icône (`src-tauri/icon-source.png`) a été dessinée avec l'icône de Pelage pour modèle (ElevenLabs, flux « Goupil – icône ») ; `npx tauri icon goupil/src-tauri/icon-source.png -o goupil/src-tauri/icons` en tire les autres tailles, puis `python scripts/installer-art.py goupil` les images des installateurs et le logo de l'interface.
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
