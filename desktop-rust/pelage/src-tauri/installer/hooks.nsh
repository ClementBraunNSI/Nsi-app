; Installateur Windows de Pelage : ses textes, puis la partie commune à la suite
; (desktop-rust/installer/taniere.nsh : police, couleurs, images, pages d'accueil et de fin).
; Fichier « installerHooks » de Tauri (tauri.conf.json, bundle.windows.nsis). Enregistré en UTF-8 avec BOM.

!define TANIERE_ACCUEIL "Écrire une page web en HTML et CSS, le code à gauche, la page à droite.$\r$\n$\r$\nUn guide, des défis et des modèles pour apprendre les balises et les propriétés, avec les erreurs expliquées en français."
!define TANIERE_FIN "$(^NameDA) se trouve dans le menu Démarrer.$\r$\n$\r$\nLes pages s'enregistrent au format .html, avec leurs feuilles de style .css : tout navigateur les ouvre."
!define TANIERE_DESINSTALLATION "$(^NameDA) sera supprimée du dossier ci-dessous. Les pages enregistrées ne sont pas supprimées."
; Titres des pages d'accueil et de fin dans la couleur de l'application.
!define TANIERE_TITRE "7C3AED"

!include "${TAURIDIR}\..\..\installer\taniere.nsh"
