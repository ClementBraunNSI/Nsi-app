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
