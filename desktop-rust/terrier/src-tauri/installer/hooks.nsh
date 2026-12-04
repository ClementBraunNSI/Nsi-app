; Installateur Windows de Terrier : ses textes, puis la partie commune à la suite
; (desktop-rust/installer/taniere.nsh : police, couleurs, images, pages d'accueil et de fin).
; Fichier « installerHooks » de Tauri (tauri.conf.json, bundle.windows.nsis). Enregistré en UTF-8 avec BOM.

!define TANIERE_ACCUEIL "Construire un réseau informatique, le faire fonctionner et observer ce qui circule sur les câbles.$\r$\n$\r$\nOrdinateurs, switchs, routeurs, serveurs web, DNS et de messagerie, pare-feu : tout se simule. Les projets Filius s’ouvrent aussi."
!define TANIERE_FIN "$(^NameDA) se trouve dans le menu Démarrer.$\r$\n$\r$\nLes projets s’enregistrent au format .terrier ; Terrier ouvre aussi les projets Filius (.fls)."
!define TANIERE_DESINSTALLATION "$(^NameDA) sera supprimée du dossier ci-dessous. Les projets enregistrés ne sont pas supprimés."
; Titres des pages d'accueil et de fin dans la couleur de l'application.
!define TANIERE_TITRE "1F8A8A"

!include "${TAURIDIR}\..\..\installer\taniere.nsh"
