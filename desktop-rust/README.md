# La tanière du code : application de bureau (Rust)

Application de bureau pour les élèves, en Rust avec Tauri 2. Ce n'est pas le site dans une fenêtre : c'est une interface à part, pensée comme un lanceur de jeu (accueil avec la prochaine mission, parcours par chapitres, arène d'exercice, collection de badges). Elle reprend la direction artistique du site : renards, noir, blanc et orange, police Luciole.

- **Python intégré** : CPython 3.12 compilé en WebAssembly (WASI), exécuté par wasmtime dans l'application. Rien à installer pour l'élève.
- **Bac à sable** : le code de l'élève ne voit aucun fichier de l'ordinateur (seulement la bibliothèque standard, en lecture), aucune variable d'environnement et aucun réseau. Temps de calcul et mémoire sont limités. `input()` fonctionne en direct, et l'affichage arrive au fil de l'exécution.
- **Connexion** : avec l'identifiant et le mot de passe du site. L'application lit l'adresse Supabase et la clé publique sur le site (`/api/desktop/config`) : aucune clé dans l'application ni dans le dépôt.
- **Vérification** : un premier résultat est calculé sur l'ordinateur avec le jeu de tests envoyé par le serveur (protégé, voir plus bas). Le code part ensuite au serveur, qui relance les tests et enregistre l'essai, comme le bouton « Vérifier » du site : carnet d'erreurs, validation, badges et succès.
- **Messagerie** : la conversation avec l'enseignant, comme dans l'espace élève du site (texte, code, image). Les images sont contrôlées dans l'application, puis déposées avec le jeton de l'élève dans son dossier du bucket privé `message-images`. Un bouton de l'exercice envoie le code en cours à l'enseignant.
- **Évaluations et défis surveillés** : absents de l'application. Ils restent sur le site, avec leur surveillance.

## Organisation

| Dossier | Contenu |
|---|---|
| `crates/nsi-core/src/sandbox.rs` | wasmtime + CPython WASI : vérification, exécution en direct, limites de temps, de mémoire et d'affichage |
| `crates/nsi-core/src/seal.rs` | ouverture des jeux de tests chiffrés (X25519, HKDF-SHA256, AES-256-GCM) |
| `crates/nsi-core/src/api.rs` | connexion Supabase et routes `/api/desktop/*` du site ; HTTPS avec les seules autorités de Mozilla |
| `crates/nsi-core/tests/` | tests du bac à sable, avec des jeux de tests compilés par Pyodide (`fixtures/compiled.json`) |
| `python-runner/sandbox_entry.py` | suite du programme de vérification propre à l'application : saisie en direct, verrouillage pendant les tests |
| `python-runner/runner.py` | **généré** depuis `lib/python-check-runner.ts` (`npm run copy-runner`) : le site reste la seule source |
| `src-tauri/` | application Tauri : commandes appelées par l'interface, configuration, icônes |
| `src-tauri/python/` | **généré** : `python.wasm` et `lib/python312.zip` (`npm run fetch-python`) |
| `ui/` | interface (React, Vite, Monaco embarqué) |
| `ui/public/site/` | **généré** : polices et illustrations copiées du site (`npm run copy-assets`) |
| `plume/` | **Plume**, éditeur Markdown pour les élèves, publié à part (voir `plume/README.md`) |
| `pelage/` | **Pelage**, éditeur de pages web (HTML et CSS, sans JavaScript) pour les élèves, publié à part (voir `pelage/README.md`) |
| `terrier/` | **Terrier**, simulateur de réseau dans la lignée de Filius (et qui ouvre ses projets), publié à part (voir `terrier/README.md`) |

Côté site (même dépôt) : `app/api/desktop/*` (config, catalogue, exercice, réponse, tests, vérifier, messages, mot-de-passe, enseignant/messages), `lib/desktop-auth.ts`, `lib/desktop-seal.ts`, `lib/desktop-catalogue.ts`, `lib/exercise-catalog.ts`. Les routes ne servent qu'à l'application : le site dans le navigateur fonctionne comme avant.

## Protection des tests

Le résultat local n'enregistre jamais rien : seule la vérification du serveur compte. La protection des tests sert donc à éviter qu'un élève lise les réponses attendues. Ce qui est en place :

1. **Pas de texte des tests** : le serveur compile le jeu de tests en bytecode Python 3.12 (même version que Pyodide sur le serveur). Les commentaires et la mise en forme disparaissent. Les libellés des tests restent, comme sur le site.
2. **Chiffré pour une seule demande** : l'application crée une clé X25519 par demande, gardée en mémoire. Le serveur répond avec sa propre clé éphémère. La clé AES-256-GCM est liée à l'exercice et à l'élève. Un proxy qui intercepterait le trafic sur l'ordinateur ne lit que du chiffré. De plus, l'application n'accepte que les autorités de certification de Mozilla, et pas un certificat ajouté à l'ordinateur.
3. **Jamais sur le disque** : les tests restent en mémoire dans le processus Rust et sont effacés après usage. L'interface (la partie web) ne les reçoit jamais, pas plus que le jeton de session.
4. **Verrouillage pendant la vérification** : un crochet d'audit Python, impossible à retirer, empêche le code de l'élève d'atteindre le code des tests. Sont bloqués : les cadres d'exécution, le traçage, le ramasse-miettes, la fabrication de code, `marshal`, et les faux noms de fichier pour se faire passer pour le programme de vérification ou la bibliothèque standard. Les tests de `crates/nsi-core/tests/sandbox.rs` essaient huit attaques de ce genre.

**Limite** : les tests tournent sur l'ordinateur de l'élève, donc ils y arrivent forcément. Ces protections arrêtent la curiosité ordinaire : proxy, fichiers, outils de développement, code Python qui fouille l'interpréteur. Elles n'arrêtent pas un élève décidé qui écrit son propre programme. Avec son identifiant, il peut demander à `/api/desktop/tests` le bytecode des exercices qu'il a le droit d'ouvrir, puis le décompiler. Même chose s'il modifie l'application ou lit la mémoire du processus. C'est pour cela que la validation passe toujours par le serveur, et que le serveur garde le texte des tests.

**Faiblesse héritée du site** : un objet dont `__eq__` renvoie toujours `True` peut faire passer `assert f(x) == y`, sur le serveur comme ici. À corriger dans `lib/python-check-runner.ts` (comparaison par type) si besoin.

## Lancer en développement (Windows)

Il faut Node 20 ou plus, Rust (rustup) et, sous Windows, les outils C++ de Visual Studio (Build Tools, charge de travail C++). WebView2 est déjà présent sous Windows 11.

1. Site local, à la racine du dépôt : `npm run dev` (port 3000). Les routes `/api/desktop` doivent être présentes : en développement, l'application parle au site local.
2. Dans `desktop-rust/` :
   ```
   npm install
   npm run dev
   ```
   `npm run dev` prépare Python (téléchargement vérifié par SHA-256, une seule fois), copie le programme de vérification et les illustrations, puis lance `tauri dev`. Autre site : variable `TANIERE_SITE` (HTTPS obligatoire, sauf `localhost`).

   Seule la fenêtre ouverte par `tauri dev` est l'application. L'adresse `http://localhost:1420` ouverte dans un navigateur n'affiche que l'interface, sans connexion ni Python : la page le signale.

La version installée parle au site officiel. Pour l'essayer avant la mise en ligne des routes `/api/desktop`, la lancer avec le site local (seules les adresses `localhost` et `127.0.0.1` sont acceptées) :
```
$env:TANIERE_SITE = "http://localhost:3000/"; & ".\target\release\taniere-lanceur.exe"
```

Avec le site local, la vérification sur le serveur fonctionne, mais l'enregistrement d'une validation exige la clé de service Supabase (`SUPABASE_SERVICE_ROLE_KEY`), absente d'un `.env.local` ordinaire. L'application affiche alors « Tests réussis, validation non enregistrée ». Le site en ligne a cette clé. Ne jamais l'écrire ailleurs que dans `.env.local` (fichier ignoré par git).

En développement, le site recompile chaque route au premier appel et après chaque modification de fichier : ouvrir un exercice peut prendre de 20 à 40 secondes. Ce délai n'existe pas sur le site en ligne. L'application reçoit toute la fiche d'un coup et la garde en mémoire pendant la session : la suite de la fiche s'ouvre ensuite sans attendre.

Sans compte, deux façons de voir l'interface :
- **Python libre, sans connexion** (écran de connexion) : bac à sable complet, avec le vrai Python de l'application ;
- **démonstration** : `npm run ui:dev`, puis `http://127.0.0.1:1420/?demo` dans un navigateur. Données fictives, exécution et vérification simulées. Ce mode n'existe qu'en développement.

## Tests

```
cd desktop-rust
cargo test -p nsi-core          # bac à sable, chiffrement, client du site
npm run ui:test                 # progression, rangs, nouveau mot de passe
```
À la racine du site : `npx vitest run tests/desktop-api.test.ts` (enveloppe, jeton, catalogue, compilation des tests, messagerie, boîte de l'enseignant, mot de passe provisoire).

Si `lib/python-check-runner.ts` change : `npm run copy-runner`, puis `node scripts/make-test-fixtures.mjs` pour recompiler les jeux de tests des tests Rust.

## Construire les installateurs

Chaque système construit son installateur, sur sa propre machine :

| Système | Commande | Résultat dans `target/release/bundle/` |
|---|---|---|
| Windows | `npm run build` (ou `npx tauri build --bundles nsis`) | `nsis/La tanière du code_<version>_x64-setup.exe` |
| macOS | `npm run build` sur un Mac | `dmg/…dmg` |
| Linux | `npm run build` (paquets `libwebkit2gtk-4.1-dev`, `librsvg2-dev`, `patchelf` nécessaires) | `appimage/…AppImage`, `deb/…deb` |

Avant une publication :
- changer `version` dans `package.json`, `src-tauri/tauri.conf.json` et `Cargo.toml` (section `workspace.package`) ;
- déployer d'abord le site avec les routes `/api/desktop` : sans elles, la connexion affiche « Le site … n'est pas encore prêt pour l'application de bureau ».

**Versions de Tauri** : la crate `tauri` (dans `Cargo.lock`) et le paquet npm `@tauri-apps/api` doivent avoir les deux mêmes premiers numéros, sinon `tauri build` s'arrête (« Found version mismatched Tauri packages »). Les deux applications partagent `Cargo.lock`, et `tauri-plugin-dialog` 2.8, utilisé par Plume, dépend encore de gtk 0.18 : cargo garde donc `tauri` 2.12, et `package.json` demande `@tauri-apps/api` `~2.12`. La CLI (`@tauri-apps/cli`) reste en 2.13 : les installateurs Windows en ont besoin, car `installer/hooks.nsh` utilise la variable `TAURIDIR`, apparue avec elle. Quand une version du greffon passe à gtk 0.19 : `cargo update`, puis `npm install @tauri-apps/api@~2.13`.

**Apparence** : les installateurs reprennent les couleurs et les renards du site.
- Windows : `src-tauri/installer/hooks.nsh` (police Segoe UI, couleurs, renard des pages d'accueil et de fin, tête de renard du bandeau, textes sans « vous ») et `src-tauri/installer/French.nsh` (messages propres à Tauri). Ce fichier « installerHooks » s'ajoute au modèle NSIS de Tauri sans le recopier : rien à reporter lors d'une mise à jour de Tauri.
- macOS : fond de la fenêtre de l'image disque, avec la flèche vers Applications (`bundle.macOS.dmg` dans `tauri.conf.json`).
- Images : `python scripts/installer-art.py` les redessine à partir des renards de `public/images` (Python 3 et Pillow, sous Windows pour la police du fond macOS), en quatre tailles pour les écrans à 100, 125, 150 et 200 %.

**Signature** : pas de signature pour l'instant. Windows affiche « Windows a protégé votre ordinateur » : cliquer sur « Informations complémentaires », puis « Exécuter quand même ». Sous macOS, ouvrir l'application depuis Réglages Système > Confidentialité et sécurité. Pour signer, voir la documentation Tauri (certificat Authenticode sous Windows, compte Apple Developer et notarisation sous macOS). Ne jamais mettre un certificat ni un mot de passe dans le dépôt : il est public.

## Publier les installateurs (Windows, macOS, Linux)

Le workflow `.github/workflows/application-bureau.yml` construit les trois installateurs sur les machines de GitHub (un Mac pour macOS, un Linux pour Linux), lance les tests, puis crée une « Release » `bureau-v<version>` du dépôt. Il ne démarre qu'à la main et n'a besoin d'aucun secret.

1. Changer la version dans `src-tauri/tauri.conf.json` (et, pour rester cohérent, `package.json` et `Cargo.toml`). Une version déjà publiée est refusée.
2. Commiter et pousser sur `main`.
3. Sur GitHub : onglet **Actions**, **Application de bureau**, **Run workflow**. Compter de 30 à 45 minutes (macOS construit pour les puces Apple et Intel).
4. La release apparaît dans **Releases**, avec des noms de fichiers fixes :
   - `taniere-du-code-windows-x64-setup.exe`
   - `taniere-du-code-macos-universal.dmg`
   - `taniere-du-code-linux-x86_64.AppImage` et `taniere-du-code-linux-amd64.deb`
   - `SHA256SUMS.txt`

Sur l'accueil du site, le bandeau « Application de bureau » (entre les niveaux et « Un peu plus de renards ») propose ces fichiers. Il s'affiche une fois la première release publiée, au plus tard dix minutes après : le serveur du site lit la liste des releases (`/api/application-bureau`, `lib/desktop-release.ts`). Le navigateur de l'élève ne contacte GitHub qu'au téléchargement. Sur téléphone, le bandeau n'apparaît pas.

Pour retirer une version : supprimer la release sur GitHub. Le bandeau propose alors la précédente, ou disparaît s'il n'en reste aucune.

## Noms des mises à jour

Une mise à jour qui ajoute du contenu (onglet, fonction, illustrations) passe à la version x.Y.0 et prend le nom suivant de `src-tauri/noms-de-version.json`, une espèce de renard : 0.4.0 « Fennec », 0.5.0 « Renard polaire »… Un correctif passe à x.y.Z et garde le nom de la mise à jour qu'il corrige. Le nom apparaît dans les réglages de l'application, sur l'accueil et la page Applications du site, et dans le titre de la release ; le workflow refuse une version x.Y.0 sans nom.

## Onglet « Nouvel an » (temporaire)

Du 25 novembre au 15 janvier, le rail montre l'onglet du New Year Advent of Code (`ui/src/components/NouvelAn.tsx`), le seul animé : ciel étoilé en CSS et renard astronaute en vidéo (`ui/public/nouvel-an/`, boucle de 10 s tirée d'une vidéo ElevenLabs faite à partir de `public/images/fox_astronaute.png`). Les jours, le code de départ et la vérification passent par `/api/desktop/nouvel-an`, avec la même logique que la page /nouvel-an du site (`lib/nyaoc-server.ts`) : données personnelles tirées sur le serveur, réponse jamais envoyée.

Les fiches d'exercices viennent du site à chaque connexion : une nouvelle fiche publiée sur le site apparaît dans l'application sans nouvelle version. Une nouvelle version n'est utile que pour les illustrations des chapitres embarquées (`npm run copy-assets`).

## Ce qui reste à faire

Choix de l'enseignant (29 novembre 2026) : tout le site est refait dans l'interface de l'application, une page après l'autre. Les évaluations et le défi du lundi restent sur le site côté élève, avec leur surveillance.

Déjà dans l'application :
- exercices Python des fiches (vérification locale, puis validation par le serveur), verrou « Pas à pas » ;
- énoncés découpés comme dans l'éditeur du site (pense-bêtes, consignes, exemples, indices à ouvrir un par un) : le site envoie `statement` (lib/exercise-statement.ts) ;
- exercices à réponse écrite des fiches (`/api/desktop/reponse`), rendus puis validés par l'enseignant ; une fiche faite seulement de réponses écrites donne son badge quand toutes sont validées. Le site ne les envoie qu'aux versions qui les demandent (`reponses=1`) ;
- messagerie, côté élève (`/espace`) et côté enseignant (`/admin/messages`) : texte, code, images ;
- choix du mot de passe à la première connexion (`/mot-de-passe`) ;
- bac à sable Python, collection de badges et de succès.

À refaire, dans cet ordre. Côté élève :
1. Espace élève (`/espace`) : annonces de la classe et page « Ma classe » (`/espace/classe`), devoirs et dates, cours particuliers (`/espace/cours`).
2. Carnet d'erreurs (`/espace/carnet`) et entraînement chronométré (`/espace/entrainement`).
3. Corrections de DS (`/espace/ds`).
4. Pages de cours (`/cours/[niveau]/…`) : MDX avec KaTeX, Blockly, cartes Leaflet, scènes three.js. C'est la partie la plus lourde.
5. Enquêtes SQL (`/enquetes`), Sentier du Renard (`/fox`), Chasse aux Ren'Arts (`/projets/chasse-aux-renards`), signalement de bug.

Côté enseignant (menu de l'administration) :
1. Classes (`/admin/classes`) et fiche d'un élève (`/admin/eleves/[id]`).
2. À corriger (`/admin/a-corriger`), réponses écrites (`/admin/corrections`), codes réussis (`/admin/code`).
3. Annonces (`/admin/annonces`), devoirs et dates (`/admin/devoirs`).
4. Élèves et comptes (`/admin/eleves`) : création en lot, classe, réinitialisation du mot de passe.
5. Activité (`/admin/activite`), bugs signalés (`/admin/bugs`), Ren'Arts (`/admin/renarts`), réunion parents (`/admin/parents`).
6. Préparer (`/admin/preparer`), évaluations et défis (`/admin/evaluations`, `/admin/defis`), corrections de DS (`/admin/evaluations/ds`), suivi en direct (`/admin/classe`). Seule la préparation passe dans l'application : les élèves composent toujours sur le site.

Restent sur le site : pages d'information (à propos, mentions légales, autres cours NSI, outils pour les enseignants) et pages de développement (`/lab`, `/renard-saisons`, `/foxtest`).

Limites actuelles :
- **Suivi de frappe** : l'application envoie l'essai sans l'historique de frappe que le site enregistre (`typingTrace: null`). L'enseignant voit le code, mais pas le résumé de frappe.
- **Modules externes** (pandas, folium, Pillow) : absents du Python WebAssembly. Pour ces exercices, seule la vérification sur le serveur fonctionne.
- **Exercices SQL** : vérification sur le serveur seulement, pas d'exécution locale.
- **Formules** (`$…$`) : affichées en texte, sans KaTeX, dans les énoncés de l'application.
- **Mises à jour automatiques** : plugin `tauri-plugin-updater` à ajouter, avec une clé de signature des mises à jour.
