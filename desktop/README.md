# Application de bureau « La tanière du code »

Une fenêtre Electron qui affiche le site en ligne (`https://www.clementbraun.info`). La seule différence avec le navigateur : le bouton « Exécuter » des exercices lance le programme avec le **Python installé sur l'ordinateur** au lieu de Pyodide.

- Connexion, progression, badges et bouton « Vérifier » passent par le site, comme dans le navigateur. Les jeux de tests restent sur le serveur.
- Python absent, trop ancien (avant 3.9), ou exercice qui demande des modules absents de l'ordinateur (pandas, Pillow…) : Pyodide prend le relais, comme sur le site.
- Les évaluations (`/evaluations`) et les défis (`/defi`) s'ouvrent dans le navigateur de l'ordinateur, avec leur surveillance habituelle. Python local n'y sert jamais.
- Aucune clé ni aucun secret dans l'application.

## Fonctionnement

| Fichier | Rôle |
|---|---|
| `src/main.js` | fenêtre, menus, navigation limitée au site, épreuves vers le navigateur, page hors ligne, pont avec la page |
| `src/preload.js` | expose `window.taniereDesktop.python` (`info()`, `run()`) à la page, rien d'autre |
| `src/policy.js` | ce que la fenêtre peut afficher : site, épreuve surveillée, autre site |
| `src/python/detect.js` | recherche de Python : chemin choisi dans le menu Python, puis `py -3`, `python`, `python3` |
| `src/python/run.js` | un processus Python par exécution : dossier temporaire neuf, environnement réduit, délai de 10 s (20 s pour une vérification), sortie limitée à 2 Mo |
| `src/python/entry.py` | lit la demande, vérifie les modules, écrit le rapport |
| `src/python/runner.py` | **généré** depuis `lib/python-check-runner.ts` par `npm run copy-runner` (non suivi par git) |
| `src/offline.html` | page « Pas de connexion au site » |

Le programme Python est celui du site : même rapport JSON, lu par `parsePythonCheckResult`. Côté site, `lib/desktop-bridge.ts` et `components/lab/ExerciseWorkspace.tsx` choisissent Python local quand `window.taniereDesktop` existe. Dans un navigateur, cet objet n'existe pas et rien ne change.

Le code de l'élève tourne avec ses droits sur son ordinateur, comme dans IDLE ou Thonny : il peut lire ses fichiers. C'est pour cela que les épreuves surveillées ne passent pas par l'application.

## Lancer en développement (Windows, macOS, Linux)

Il faut Node 20 ou plus récent, et Python 3.9 ou plus récent pour les tests.

1. Démarrer le site, à la racine du dépôt :
   ```
   npm run dev
   ```
2. Dans un autre terminal, dans `desktop/` :
   ```
   npm install
   npm run dev
   ```
   La fenêtre s'ouvre sur `http://localhost:3000`. Le premier `npm run dev` télécharge Electron (environ 100 Mo).

Pour ouvrir le site en ligne : `npm start`. Pour une autre adresse : `npx electron . --url=http://localhost:3001`. L'option `--url` est ignorée dans la version installée, qui ouvre toujours le site officiel.

Le menu **Affichage > Outils de développement** n'existe qu'en développement.

## Tests

```
cd desktop
npm test
```

Les tests lancent le vrai Python de l'ordinateur (ou celui de la variable `NSI_TEST_PYTHON`) : exécution, tests réussis et ratés, `ENTREES` et `SORTIE`, `input()` avec relance et même hasard, boucle sans fin arrêtée par le délai, trop de texte, arrêt brutal, modules absents, isolation (variables, dossier temporaire), recherche de Python et règles de navigation.

## Construire les installateurs

Chaque installateur se construit **sur son propre système** : Windows pour Windows, un Mac pour macOS, Linux pour Linux. Les fichiers arrivent dans `desktop/dist/`.

| Système | Commande | Fichiers |
|---|---|---|
| Windows | `npm run build:win` | `taniere-du-code-0.1.0-win-x64.exe` (installateur NSIS) |
| macOS | `npm run build:mac` | `.dmg` pour Apple Silicon (`arm64`) et Intel (`x64`) |
| Linux | `npm run build:linux` | `.AppImage` et `.deb` |

Avant de construire :
- changer `version` dans `desktop/package.json` à chaque nouvelle version ;
- `npm run build:*` recopie d'abord `runner.py` depuis le site : construire depuis la version du site déjà en ligne ;
- pour Linux, le paquet `.deb` exige une adresse de contact : ajouter `"maintainer": "Nom <adresse>"` dans `build.linux` (ou retirer `deb` des cibles et garder l'AppImage) ;
- icône : sans fichier `desktop/build/icon.png` (512 × 512 px au moins), electron-builder met l'icône d'Electron. Une icône du renard à cette taille suffit pour les trois systèmes.

### Construire les trois d'un coup avec GitHub Actions

Sans Mac ni Linux sous la main, une action GitHub peut tout construire. Exemple de `.github/workflows/desktop.yml`, lancé à la main depuis l'onglet Actions :

```yaml
name: Application de bureau
on: workflow_dispatch
jobs:
  build:
    strategy:
      matrix:
        os: [windows-latest, macos-latest, ubuntu-latest]
    runs-on: ${{ matrix.os }}
    defaults:
      run:
        working-directory: desktop
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm run build:win
        if: runner.os == 'Windows'
      - run: npm run build:mac
        if: runner.os == 'macOS'
      - run: npm run build:linux
        if: runner.os == 'Linux'
      - uses: actions/upload-artifact@v4
        with:
          name: installateurs-${{ matrix.os }}
          path: |
            desktop/dist/*.exe
            desktop/dist/*.dmg
            desktop/dist/*.AppImage
            desktop/dist/*.deb
            desktop/dist/*.yml
```

Les installateurs se téléchargent ensuite depuis la page de l'action. Ce fichier n'est pas dans le dépôt : l'ajouter seulement quand une publication est prévue.

### Publier et mettre à jour

L'application cherche une nouvelle version au démarrage (Windows et Linux AppImage) dans les **Releases GitHub** du dépôt `ClementBraunNSI/Nsi-app` (réglage `build.publish` de `package.json`). Pour qu'elle la trouve :
1. créer une Release GitHub dont le nom de tag est `v` suivi de la version (`v0.1.0`) ;
2. y déposer les installateurs **et** les fichiers `latest.yml` (Windows) et `latest-linux.yml` (Linux) produits dans `dist/`.

Sous macOS, la mise à jour automatique exige une application signée : prévenir les élèves de télécharger la nouvelle version à la main.

Le contenu (cours, fiches, exercices) vient du site : une nouvelle version de l'application n'est utile que si la coquille elle-même change.

## Signature

Les installateurs ne sont pas signés. Conséquences au premier lancement :

- **Windows** : « Windows a protégé votre ordinateur ». Cliquer sur « Informations complémentaires », puis « Exécuter quand même ». Pour supprimer cet avertissement : un certificat de signature de code (environ 100 à 400 € par an), puis les variables `CSC_LINK` et `CSC_KEY_PASSWORD` au moment de `npm run build:win`.
- **macOS** : l'application est bloquée. Ouvrir Réglages Système > Confidentialité et sécurité, puis « Ouvrir quand même ». Pour l'éviter : compte Apple Developer (99 $ par an), signature et notarisation (variables `CSC_LINK`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`), et retirer `"identity": null` de `build.mac`.
- **Linux** : rien à faire. Pour l'AppImage, la rendre exécutable (`chmod +x`, ou clic droit > Propriétés).

Ne jamais mettre un certificat ni un mot de passe dans le dépôt (il est public) : seulement dans les secrets GitHub ou des variables d'environnement locales.

## Réglages de l'élève

Le menu **Python** affiche l'interpréteur utilisé et permet d'en choisir un autre, de relancer la recherche ou d'ouvrir la page de téléchargement de python.org. Le choix est gardé dans `settings.json`, dans le dossier de l'application (`%APPDATA%\La tanière du code` sous Windows).
