; Installateur Windows de Goupil : ses textes, puis la partie commune à la suite
; (desktop-rust/installer/taniere.nsh : police, couleurs, images, pages d'accueil et de fin).
; Fichier « installerHooks » de Tauri (tauri.conf.json, bundle.windows.nsis). Enregistré en UTF-8 avec BOM.

!define TANIERE_ACCUEIL "La suite bureautique de la tanière : un tableur, Boulier, avec douze missions vérifiées automatiquement.$\r$\n$\r$\nLe traitement de texte et la présentation arrivent dans les prochaines versions."
!define TANIERE_FIN "$(^NameDA) se trouve dans le menu Démarrer.$\r$\n$\r$\nLes documents s'enregistrent au format .goupil et s'ouvrent d'un double-clic. Les classeurs s'échangent aussi en .xlsx et en .csv."
!define TANIERE_DESINSTALLATION "$(^NameDA) sera supprimée du dossier ci-dessous. Les documents enregistrés ne sont pas supprimés."
; Titres des pages d'accueil et de fin dans la couleur de l'application.
!define TANIERE_TITRE "2E7D50"

!include "${TAURIDIR}\..\..\installer\taniere.nsh"
