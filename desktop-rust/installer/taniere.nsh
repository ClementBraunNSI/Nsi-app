; Installateurs Windows de la suite (« La tanière du code », Plume…), aux couleurs du site : police, couleurs,
; images et textes communs. Inclus par le fichier « installerHooks » de chaque application (<app>/installer/hooks.nsh),
; qui définit d'abord ses propres textes : TANIERE_ACCUEIL, TANIERE_FIN, TANIERE_DESINSTALLATION, et au besoin
; TANIERE_TITRE (couleur des titres des pages d'accueil et de fin).
;
; Le modèle NSIS de Tauri inclut le fichier « installerHooks » juste après !define TAURIDIR, donc avant ses pages et
; avant les textes de Modern UI : les !define ci-dessous remplacent les réglages et les textes par défaut sans
; recopier ce modèle, qui change avec les versions de Tauri.
; Images : desktop-rust/scripts/installer-art.py, dans <app>/installer/. Textes propres à Tauri : French.nsh, ici.
; Enregistré en UTF-8 avec BOM : sans BOM, NSIS lit les accents dans le jeu de caractères de Windows.

; Police de toutes les fenêtres (sinon MS Shell Dlg, celle des anciens installateurs).
SetFont "Segoe UI" 9

; Couleurs du site, thème clair (app/globals.css).
!define MUI_BGCOLOR "FFFCF8"
!define MUI_TEXTCOLOR "14110E"
!ifndef TANIERE_TITRE
  !define TANIERE_TITRE "EA580C"
!endif
!define TANIERE_DISCRET "5C564E"

; Tête de renard à droite du bandeau des pages intérieures.
!define MUI_HEADERIMAGE_RIGHT

; Textes de Modern UI, en tournures impersonnelles. Modern UI ne prend ses textes français que s'ils ne sont pas
; déjà définis (LANGFILE_SETSTRING dans Include\LangFile.nsh de NSIS).
!define MUI_TEXT_WELCOME_INFO_TITLE "$(^NameDA)"
!define MUI_TEXT_WELCOME_INFO_TEXT "${TANIERE_ACCUEIL}"
!define MUI_TEXT_DIRECTORY_TITLE "Dossier d'installation"
!define MUI_TEXT_DIRECTORY_SUBTITLE "Emplacement de $(^NameDA) sur cet ordinateur."
!define MUI_DIRECTORYPAGE_TEXT_TOP "L'application sera installée dans le dossier ci-dessous. « Parcourir » permet d'en choisir un autre."
!define MUI_TEXT_INSTALLING_TITLE "Installation en cours"
!define MUI_TEXT_INSTALLING_SUBTITLE "Copie des fichiers de $(^NameDA)."
!define MUI_TEXT_FINISH_TITLE "Installation terminée"
!define MUI_TEXT_FINISH_SUBTITLE "$(^NameDA) est installée."
!define MUI_TEXT_ABORT_TITLE "Installation interrompue"
!define MUI_TEXT_ABORT_SUBTITLE "$(^NameDA) n'a pas été installée."
!define MUI_TEXT_FINISH_INFO_TITLE "Installation terminée"
!define MUI_TEXT_FINISH_INFO_TEXT "${TANIERE_FIN}"
!define MUI_TEXT_FINISH_RUN "Ouvrir $(^NameDA)"
!define MUI_UNTEXT_CONFIRM_TITLE "Désinstaller $(^NameDA)"
!define MUI_UNTEXT_CONFIRM_SUBTITLE "Suppression de $(^NameDA) de cet ordinateur."
!define MUI_UNCONFIRMPAGE_TEXT_TOP "${TANIERE_DESINSTALLATION}"
!define MUI_UNTEXT_UNINSTALLING_TITLE "Désinstallation en cours"
!define MUI_UNTEXT_UNINSTALLING_SUBTITLE "Suppression des fichiers de $(^NameDA)."
!define MUI_UNTEXT_FINISH_TITLE "Désinstallation terminée"
!define MUI_UNTEXT_FINISH_SUBTITLE "$(^NameDA) a été supprimée."
!define MUI_UNTEXT_ABORT_TITLE "Désinstallation interrompue"
!define MUI_UNTEXT_ABORT_SUBTITLE "$(^NameDA) n'a pas été supprimée."

; La page d'accueil est la première page du modèle de Tauri, qui ne lui donne pas de fonction SHOW.
!define MUI_PAGE_CUSTOMFUNCTION_SHOW Taniere.AccueilShow
!define MUI_CUSTOMFUNCTION_GUIINIT Taniere.GuiInit
!define MUI_CUSTOMFUNCTION_UNGUIINIT un.Taniere.GuiInit

; Échelle de l'affichage (100, 125, 150 ou 200 %) : les images existent dans ces quatre tailles.
Var Taniere.Echelle

!macro TANIERE_ECHELLE
  ; Le panneau des pages d'accueil et de fin mesure 109 unités de dialogue de large : 191 pixels à 100 %.
  System::Call '*(i 0, i 0, i 109, i 193) p .r1'
  System::Call 'user32::MapDialogRect(p $HWNDPARENT, p r1)'
  System::Call '*$1(i, i, i .r0, i)'
  System::Free $1
  IntOp $0 $0 * 100
  IntOp $0 $0 / 191
  ${If} $0 < 113
    StrCpy $Taniere.Echelle "100"
  ${ElseIf} $0 < 138
    StrCpy $Taniere.Echelle "125"
  ${ElseIf} $0 < 175
    StrCpy $Taniere.Echelle "150"
  ${Else}
    StrCpy $Taniere.Echelle "200"
  ${EndIf}
!macroend

; Image NOM à la taille de l'affichage, copiée dans $PLUGINSDIR\taniere-NOM.bmp.
!macro TANIERE_IMAGE NOM
  ${If} $Taniere.Echelle == "200"
    File "/oname=$PLUGINSDIR\taniere-${NOM}.bmp" "${TAURIDIR}\installer\${NOM}-200.bmp"
  ${ElseIf} $Taniere.Echelle == "150"
    File "/oname=$PLUGINSDIR\taniere-${NOM}.bmp" "${TAURIDIR}\installer\${NOM}-150.bmp"
  ${ElseIf} $Taniere.Echelle == "125"
    File "/oname=$PLUGINSDIR\taniere-${NOM}.bmp" "${TAURIDIR}\installer\${NOM}-125.bmp"
  ${Else}
    File "/oname=$PLUGINSDIR\taniere-${NOM}.bmp" "${TAURIDIR}\installer\${NOM}-100.bmp"
  ${EndIf}
!macroend

!macro TANIERE_GUIINIT UN
  Function ${UN}Taniere.GuiInit
    Push $0
    Push $1
    !insertmacro TANIERE_ECHELLE
    InitPluginsDir
    !insertmacro TANIERE_IMAGE bandeau
    !if "${UN}" == ""
      !insertmacro TANIERE_IMAGE accueil
      !insertmacro TANIERE_IMAGE fin
    !endif
    ; Bandeau des pages intérieures : tête de renard nette à toutes les tailles, titre en semi-gras,
    ; sous-titre dans la couleur discrète du site.
    SetBrandingImage /IMGID=1046 /RESIZETOFIT "$PLUGINSDIR\taniere-bandeau.bmp"
    GetDlgItem $0 $HWNDPARENT 1037
    CreateFont $1 "Segoe UI Semibold" 11 600
    SendMessage $0 ${WM_SETFONT} $1 0
    GetDlgItem $0 $HWNDPARENT 1038
    SetCtlColors $0 "${TANIERE_DISCRET}" "${MUI_BGCOLOR}"
    Pop $1
    Pop $0
  FunctionEnd
!macroend
!insertmacro TANIERE_GUIINIT ""
!insertmacro TANIERE_GUIINIT "un."

; Pages d'accueil et de fin de Modern UI : l'image, le titre et le texte sont leurs trois premiers contrôles Static.
; La page est le dialogue enfant dont le premier Static est une image (SS_BITMAP) : à l'ouverture de la page de fin,
; le dialogue de la page de progression existe encore et vient en premier.
!macro TANIERE_PAGE NOM
  StrCpy $0 0
  ${Do}
    FindWindow $0 "#32770" "" $HWNDPARENT $0
    ${If} $0 == 0
      ${ExitDo}
    ${EndIf}
    FindWindow $2 "Static" "" $0
    System::Call 'user32::GetWindowLong(p r2, i -16) i .r1'
    IntOp $1 $1 & 0x1F
    ${If} $1 == 14
      ${ExitDo}
    ${EndIf}
  ${Loop}
  ${If} $0 != 0
    ${NSD_SetStretchedImage} $2 "$PLUGINSDIR\taniere-${NOM}.bmp" $1
    FindWindow $2 "Static" "" $0 $2
    CreateFont $1 "Segoe UI Semibold" 18 600
    SendMessage $2 ${WM_SETFONT} $1 0
    SetCtlColors $2 "${TANIERE_TITRE}" "${MUI_BGCOLOR}"
    FindWindow $2 "Static" "" $0 $2
    CreateFont $1 "Segoe UI" 10 400
    SendMessage $2 ${WM_SETFONT} $1 0
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREFINISHPAGE
  ; Page de fin affichée dès la fin de la copie des fichiers, sans le journal de l'installation.
  !undef MUI_FINISHPAGE_NOAUTOCLOSE
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW Taniere.FinShow

  ; Fonctions définies ici, et non plus haut : ${VERSION} n'existe qu'après l'inclusion de ce fichier.
  Function Taniere.AccueilShow
    Push $0
    Push $1
    Push $2
    !insertmacro TANIERE_PAGE accueil
    ${NSD_CreateLabel} 120u 178u 195u 10u "Version ${VERSION}"
    Pop $1
    SetCtlColors $1 "${TANIERE_DISCRET}" "${MUI_BGCOLOR}"
    Pop $2
    Pop $1
    Pop $0
  FunctionEnd

  Function Taniere.FinShow
    Push $0
    Push $1
    Push $2
    !insertmacro TANIERE_PAGE fin
    Pop $2
    Pop $1
    Pop $0
  FunctionEnd
!macroend
