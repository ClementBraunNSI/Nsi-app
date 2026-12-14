; Installateur Windows de Goupil : ses textes, puis la partie commune à la suite
; (desktop-rust/installer/taniere.nsh : police, couleurs, images, pages d'accueil et de fin).
; Fichier « installerHooks » de Tauri (tauri.conf.json, bundle.windows.nsis). Enregistré en UTF-8 avec BOM.

!define TANIERE_ACCUEIL "La suite bureautique de la tanière : Parchemin pour le texte, Boulier pour les tableaux et les calculs, Lanterne pour les présentations.$\r$\n$\r$\nDes guides et des défis pour apprendre, avec les erreurs expliquées en français."
!define TANIERE_FIN "$(^NameDA) se trouve dans le menu Démarrer.$\r$\n$\r$\nLes documents s'enregistrent au format .goupil, et s'échangent avec les autres logiciels (.xlsx, .csv)."
!define TANIERE_DESINSTALLATION "$(^NameDA) sera supprimée du dossier ci-dessous. Les documents enregistrés ne sont pas supprimés."
; Titres des pages d'accueil et de fin dans la couleur de l'application.
!define TANIERE_TITRE "B45309"

!include "${TAURIDIR}\..\..\installer\taniere.nsh"
