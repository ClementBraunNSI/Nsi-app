; Installateur Windows de « La tanière du code » : ses textes, puis la partie commune à la suite
; (desktop-rust/installer/taniere.nsh : police, couleurs, images, pages d'accueil et de fin).
; Fichier « installerHooks » de Tauri (tauri.conf.json, bundle.windows.nsis). Enregistré en UTF-8 avec BOM.

!define TANIERE_ACCUEIL "Les exercices de NSI dans une application, avec Python intégré.$\r$\n$\r$\nMême identifiant que sur le site, même progression."
!define TANIERE_FIN "$(^NameDA) se trouve dans le menu Démarrer.$\r$\n$\r$\nConnexion avec l'identifiant et le mot de passe du site."
!define TANIERE_DESINSTALLATION "$(^NameDA) sera supprimée du dossier ci-dessous. La progression reste enregistrée sur le site."

!include "${TAURIDIR}\..\installer\taniere.nsh"
