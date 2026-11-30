# Pelage : écrire une page web en HTML et CSS

Application de bureau pour les élèves : le code s'écrit à gauche, la page s'affiche à droite au fil de la frappe. Le HTML donne la structure de la page, le CSS lui donne son pelage. Tauri 2, même famille et mêmes renards que Plume et « La tanière du code ».

- **Une page et ses feuilles de style.** Les onglets de l'éditeur suivent les `<link rel="stylesheet" href="…">` de la page : écrire un lien vers un nouveau fichier `.css` ouvre son onglet, et le fichier est créé à côté de la page à l'enregistrement. L'aperçu montre les feuilles telles qu'elles sont dans l'éditeur, enregistrées ou non.
- **Sans JavaScript.** L'aperçu n'exécute aucun script : ni `<script>`, ni `onclick`, ni lien `javascript:`. Un conseil le rappelle quand la page en contient.
- **Erreurs expliquées en français**, soulignées dans le code et rassemblées dans la liste « Problèmes » : balise jamais fermée ou fermée dans le désordre, guillemet ou `>` oublié, `<p>` qui contient un bloc, balise ou propriété mal orthographiée (avec la plus proche), nom français (`couleur`, `rouge`, `centre`), « ; » ou « } » oublié, nombre sans unité, sélecteur qui ne vise aucune balise de la page, `alt` manquant… Trois niveaux : erreur, attention, conseil.
- **Guide** (chaque balise et propriété, avec un exemple à essayer), **défis** (reproduire une page donnée ; la vérification compare le résultat, pas l'écriture, et explique le premier écart), **modèles** (présentation, exposé, galerie de cartes).
- **Aperçu ordinateur, tablette, téléphone**, ouverture de la page enregistrée dans le navigateur, export en un seul fichier `.html` (feuilles de style recopiées dedans).

L'interface n'a accès ni aux fichiers ni au réseau : elle passe par les commandes du cœur Rust, qui ouvrent les boîtes de dialogue du système et ne lisent ou n'écrivent que la page choisie et les fichiers de son dossier (feuilles de style, autres pages du site suivies depuis un lien). Un chemin qui sort du dossier (`../`, chemin absolu) est refusé. L'aperçu affiche les images et polices du dossier de la page, et aucun autre fichier. Les liens vers Internet s'ouvrent dans le navigateur de l'ordinateur.

## Organisation

| Dossier | Contenu |
|---|---|
| `src-tauri/` | cœur Rust : ouvrir, enregistrer (page et feuilles de style), exporter, navigateur, liens ; configuration, icônes, apparence des installateurs |
| `ui/src/projet.ts` | feuilles reliées par la page, page de l'aperçu (feuilles intégrées, règle `script-src 'none'` en tête), page en un seul fichier |
| `ui/src/analyse.ts` | analyse du HTML et du CSS, en français, sans navigateur (positions exactes, testée) |
| `ui/src/reference.ts` | balises, propriétés, couleurs, unités et valeurs connues ; noms français courants |
| `ui/src/apercu.tsx` | aperçu : deux cadres qui se relaient (pas de clignotement pendant la frappe), liens interceptés |
| `ui/src/check.ts` | vérification des défis : les deux pages rendues dans des cadres cachés, structure puis styles calculés |
| `ui/src/editor.tsx` | éditeur Monaco embarqué, un modèle par fichier ; complétion et pastilles de couleur de Monaco, erreurs de l'analyse |
| `ui/src/content.ts` | page d'accueil, guide, aide-mémoire, défis et modèles |
| `../scripts/pelage.mjs` | lance la CLI Tauri sur Pelage (et non sur « La tanière du code ») |
| `../scripts/essai-appimage-linux.sh` | essai de l'AppImage sur un écran virtuel (commun avec Plume, `APPLICATION=Pelage`) |

## Pourquoi le cadre de l'aperçu autorise les scripts

La page s'affiche dans un cadre `sandbox="allow-scripts allow-same-origin"`, et c'est la règle de sécurité `script-src 'none'`, placée par `pageApercu` avant tout le contenu de la page, qui empêche tout JavaScript de tourner. Un cadre sans `allow-scripts` serait plus simple, mais WebKit (le moteur de Pelage sous macOS et Linux) n'y transmet alors plus les clics à l'interface : un lien de la page remplacerait l'aperçu au lieu de s'ouvrir dans le navigateur. Sans `allow-forms` ni `allow-popups`, la page ne peut ni envoyer de formulaire ni ouvrir de fenêtre. Les essais dans WebKit couvrent `<script>` placé avant `<head>`, `onerror`, `<iframe srcdoc>` imbriqué, `onbegin` d'une animation SVG et lien `javascript:`.

## Lancer en développement

Dans `desktop-rust/`, après `npm install` :
- `npm run pelage:dev` : l'application, dans sa fenêtre ;
- `npm run pelage:ui:dev`, puis `http://127.0.0.1:1422` dans un navigateur : l'interface seule. Ouvrir et enregistrer passent alors par le choix de fichier et le téléchargement du navigateur ; les images de la page ne s'affichent pas (pas de dossier).

## Tests

- `npm run pelage:ui:test` : analyse du HTML et du CSS (dont « aucun problème » sur la page d'accueil et les modèles), feuilles reliées, page de l'aperçu ;
- `cargo test -p pelage` : chemins relatifs acceptés et refusés.

## Construire et publier

Comme Plume, avec `.github/workflows/pelage.yml` : à chaque envoi sur `main` qui touche Pelage, AppImage et `.deb` pour Linux (essayés sur un écran virtuel), et installateurs Windows et macOS s'ils manquent à la release `pelage-v<version>`. À la main : onglet **Actions**, **Pelage**, **Run workflow**. Un fichier déjà publié n'est jamais remplacé : pour publier une correction, changer `version` dans `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`.

Fichiers de la release : `pelage-linux-x86_64.AppImage`, `pelage-linux-amd64.deb`, `pelage-windows-x64-setup.exe`, `pelage-macos-universal.dmg` et `SHA256SUMS.txt`. Installation et dépannage : comme Plume (voir `../plume/README.md`), en remplaçant `plume` par `pelage`.

Sur sa propre machine : `npm run pelage:build` (sous Linux, paquets `libwebkit2gtk-4.1-dev`, `librsvg2-dev` et `patchelf`).

Pelage ne s'associe pas aux fichiers `.html` à l'installation : ils continuent de s'ouvrir dans le navigateur. « Ouvrir avec » et le glisser-déposer sur la fenêtre fonctionnent.

L'icône (`src-tauri/icon-source.png`) a été dessinée avec Plume pour modèle ; `npx tauri icon pelage/src-tauri/icon-source.png -o pelage/src-tauri/icons` en tire les autres tailles, puis `python scripts/installer-art.py pelage` les images des installateurs et le logo de l'interface.
