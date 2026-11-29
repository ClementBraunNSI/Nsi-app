; Installateur Windows de Plume : ses textes, puis la partie commune à la suite
; (desktop-rust/installer/taniere.nsh : police, couleurs, images, pages d'accueil et de fin).
; Fichier « installerHooks » de Tauri (tauri.conf.json, bundle.windows.nsis). Enregistré en UTF-8 avec BOM.

!define TANIERE_ACCUEIL "Écrire en Markdown, le texte à gauche, le rendu à droite.$\r$\n$\r$\nUn guide, des défis et des modèles (README de projet, prompt pour une IA) pour apprendre la syntaxe."
!define TANIERE_FIN "$(^NameDA) se trouve dans le menu Démarrer.$\r$\n$\r$\nLes documents s'enregistrent au format .md, lisible par tous les éditeurs de texte et affiché mis en forme sur GitHub."
!define TANIERE_DESINSTALLATION "$(^NameDA) sera supprimée du dossier ci-dessous. Les documents enregistrés ne sont pas supprimés."
; Titres des pages d'accueil et de fin dans la couleur de l'application.
!define TANIERE_TITRE "1D4ED8"

!include "${TAURIDIR}\..\..\installer\taniere.nsh"
