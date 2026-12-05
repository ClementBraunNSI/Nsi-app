# Plume : écrire en Markdown

Application de bureau pour les élèves : le texte s'écrit à gauche en Markdown, le rendu s'affiche à droite au fil de la frappe. Un guide présente chaque notion avec un exemple à essayer. Des défis entraînent à reproduire un rendu donné : la vérification explique le premier écart et la syntaxe à utiliser. Des modèles fournissent la base d'un README de projet ou d'un prompt pour une IA. Le rendu s'exporte en page web autonome, ou s'imprime (et s'enregistre en PDF) depuis le navigateur. Tauri 2, même famille et mêmes renards que « La tanière du code ».

- **Formules** en notation LaTeX : `$x^2$` dans le texte, `$$ … $$` sur leurs propres lignes pour une formule centrée (KaTeX). Une formule illisible reste en rouge, avec l'explication en français (commande inconnue, accolade manquante…).
- **Schémas** : un bloc de code `mermaid` est dessiné (Mermaid) : graphes, arbres, organigrammes, échanges entre machines. Le thème suit celui de Plume.
- **Plan du document** : la liste des titres, pour s'y rendre d'un clic dans le texte et dans le rendu ; les niveaux sautés et les titres de niveau 1 en trop sont signalés.
- KaTeX (270 Ko) et Mermaid (plusieurs Mo, en morceaux) ne se chargent que si le document contient une formule ou un schéma. La page exportée ou imprimée les contient déjà dessinés, sans script, polices des formules comprises.

L'interface n'a accès ni aux fichiers ni au réseau : elle passe par les commandes du cœur Rust, qui ouvrent les boîtes de dialogue du système et ne lisent ou n'écrivent que le fichier choisi. L'aperçu affiche les images du dossier du document ouvert, et aucun autre fichier. Les liens s'ouvrent dans le navigateur de l'ordinateur.

## Organisation

| Dossier | Contenu |
|---|---|
| `src-tauri/` | cœur Rust : ouvrir, enregistrer, exporter, liens ; configuration, icônes, apparence des installateurs |
| `ui/src/render.ts` | rendu du Markdown (marked, puis DOMPurify), partie par partie |
| `ui/src/extensions.ts` | extensions de marked (formules, schémas) et titres du plan, communes au rendu et aux défis |
| `ui/src/schemas.ts` | formules (KaTeX) et schémas (Mermaid) dessinés après le rendu ; page autonome à exporter ou imprimer |
| `ui/src/apercu.tsx` | aperçu : seules les parties modifiées sont remplacées dans la page |
| `ui/src/editor.tsx` | éditeur Monaco embarqué, chargé à part ; couleurs des blocs de code du rendu |
| `ui/src/check.ts` | vérification des défis (structure du Markdown, explication du premier écart) |
| `ui/src/content.ts` | guide, défis et modèles |
| `../scripts/plume.mjs` | lance la CLI Tauri sur Plume (et non sur « La tanière du code ») |
| `../scripts/essai-appimage-linux.sh` | essai de l'AppImage sur un écran virtuel, avec mesure du temps de lancement |

## Lancer en développement

Dans `desktop-rust/`, après `npm install` :
- `npm run plume:dev` : l'application, dans sa fenêtre ;
- `npm run plume:ui:dev`, puis `http://127.0.0.1:1421` dans un navigateur : l'interface seule. Ouvrir et enregistrer passent alors par le choix de fichier et le téléchargement du navigateur.

## Tests

`npm run plume:ui:test` : vérification des défis (formules et schémas compris), rendu par parties identique au rendu du texte entier (contenu de Plume, cas délicats dont les formules centrées, 2 000 textes tirés au hasard), plan du document, comptage des mots et des lignes.

## Rapidité

Sous Linux et macOS, l'interface tourne dans WebKit. Deux choix la gardent rapide sur un ordinateur modeste :

- **Rendu par parties.** Dans WebKit, marked met un temps qui croît comme le carré de la longueur du texte : 0,05 s pour 37 Ko, 0,4 s pour 112 Ko, 3,5 s pour 340 Ko, recalculé à chaque frappe. Le texte est donc coupé avant les titres et les séparateurs (jamais dans un bloc de code, un bloc HTML ni une formule centrée) ; chaque partie se rend à part et seules les parties modifiées sont recalculées. marked vérifie chaque coupe, et les tests comparent le résultat au rendu du texte entier.
- **Éditeur chargé à part.** Monaco pèse 2,8 Mo sur 3,2. Le reste de l'interface s'affiche d'abord, avec le texte du document ; l'éditeur prend sa place dès qu'il est prêt.

Mesures dans WebKit sur un Mac récent (un ordinateur de salle de classe est 3 à 5 fois plus lent) :

| | Avant | Après |
|---|---|---|
| Texte et rendu affichés | 236 ms | 84 ms |
| Éditeur prêt | 380 ms | 390 ms |
| Blocs de code colorés | 405 ms | 283 ms |
| Frappe, document de 37 Ko : images de plus de 50 ms | 116 | 0 |
| Frappe, document de 112 Ko : écart médian entre deux images | 427 ms | 17 ms |

## Construire et publier

Le workflow `.github/workflows/plume.yml` construit Plume sur les machines de GitHub :

- à chaque envoi sur `main` qui touche Plume : AppImage et paquet `.deb` pour Linux, essai de l'AppImage sur un écran virtuel, et installateurs Windows et macOS s'ils manquent à la release `plume-v<version>`, donc pour chaque nouvelle version. La release est créée, ou complétée, avec ce qui a été construit dès que l'AppImage a passé ses essais : un installateur Windows ou macOS en échec y manquera, et sera ajouté par un envoi suivant. L'essai sur Ubuntu 22.04 et 24.04 conditionne la publication ; ceux sur la dernière Ubuntu, Debian 12 (sans OpenGL ES) et 13 et Fedora (en conteneur, sans FUSE) renseignent sans bloquer ;
- à la main (onglet **Actions**, **Plume**, **Run workflow**) : Linux seul, ou les trois systèmes.

Un fichier déjà publié n'est jamais remplacé : pour publier une correction, changer `version` dans `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`. La release n'est pas marquée « Latest » : la page du dépôt garde en avant l'application « La tanière du code ».

Fichiers de la release : `plume-linux-x86_64.AppImage`, `plume-linux-amd64.deb`, `plume-windows-x64-setup.exe`, `plume-macos-universal.dmg` et `SHA256SUMS.txt`. Le résumé de chaque essai (temps jusqu'à la fenêtre et jusqu'à l'interface, au premier et au second lancement) figure sur la page de l'exécution du workflow, et les captures d'écran dans ses artefacts.

Sur sa propre machine : `npm run plume:build` (sous Linux, paquets `libwebkit2gtk-4.1-dev`, `librsvg2-dev` et `patchelf`).

## L'AppImage sur les ordinateurs Linux

Un seul fichier, sans installation ni droits d'administrateur :
1. télécharger `plume-linux-x86_64.AppImage` ;
2. le rendre exécutable : clic droit, Propriétés, « Autoriser l'exécution du fichier comme un programme », ou `chmod +x plume-linux-x86_64.AppImage` ;
3. l'ouvrir d'un double clic.

Conditions : processeur x86_64, Ubuntu 22.04, Debian 12 ou plus récent (glibc 2.35), FUSE et les bibliothèques graphiques `libEGL` et `libGL`, présents sur tout bureau Linux. Si OpenGL ES (`libGLESv2`) manque, comme sur certains bureaux légers (Xfce, LXDE), Plume dessine sans accélération graphique au lieu de s'arrêter. Le brouillon en cours, le thème et les défis réussis sont gardés dans `~/.local/share/info.clementbraun.taniere.plume/`.

En cas de problème :
- **« AppImages require FUSE to run »** : lancer `./plume-linux-x86_64.AppImage --appimage-extract-and-run`. L'AppImage se décompresse alors à chaque lancement, ce qui prend quelques secondes de plus.
- **Fenêtre vide** : avec le pilote NVIDIA propriétaire, Plume règle déjà `WEBKIT_DISABLE_DMABUF_RENDERER=1`, et sans OpenGL ES `WEBKIT_DISABLE_COMPOSITING_MODE=1`. Sur d'autres cartes graphiques ou dans une machine virtuelle, lancer `WEBKIT_DISABLE_DMABUF_RENDERER=1 ./plume-linux-x86_64.AppImage`, puis, si le problème reste, `WEBKIT_DISABLE_COMPOSITING_MODE=1 ./plume-linux-x86_64.AppImage`.
- **Parc de machines** : le paquet `.deb` installe Plume pour tous les comptes (`sudo apt install ./plume-linux-amd64.deb`). Il utilise le WebKitGTK du système, déjà chargé en mémoire : le lancement est plus rapide qu'avec l'AppImage.

## Windows et macOS

Les installateurs ne sont pas signés.
- **Windows 10 et 11** : `plume-windows-x64-setup.exe` s'installe pour le compte en cours, sans droits d'administrateur. Au premier lancement, Windows affiche « Windows a protégé votre ordinateur » : cliquer sur « Informations complémentaires », puis « Exécuter quand même ».
- **macOS 11 ou plus récent** (puces Apple et Intel) : ouvrir `plume-macos-universal.dmg`, glisser Plume dans Applications. Au premier lancement, macOS refuse d'ouvrir l'application : l'autoriser dans Réglages Système, Confidentialité et sécurité, « Ouvrir quand même ».
