#!/usr/bin/env bash
# Essai de l'AppImage d'une application de la suite (Plume, Pelage, Terrier, Goupil) sur un écran virtuel (Xvfb), comme au premier
# lancement d'un élève : profil vierge, puis second lancement. Mesure le temps jusqu'à la fenêtre, puis jusqu'à
# l'interface chargée (l'interface donne alors son titre à la fenêtre : « sans titre.md — Plume »,
# « sans titre.html — Pelage », « sans titre.terrier — Terrier »), et garde une capture d'écran de chaque lancement.
# Au premier lancement, quelques lettres sont tapées au clavier : le titre doit passer à « sans titre.md • — Plume »
# (modification non enregistrée), preuve que l'éditeur est chargé et que le texte arrive dans le document.
#
#   APPLICATION=Pelage scripts/essai-appimage-linux.sh <AppImage> <dossier des résultats> [nom de l'essai]
#
# APPLICATION vaut Plume par défaut. Pelage ouvre au premier lancement sa page d'accueil, « sans titre.html ».
# Terrier n'a pas d'éditeur de texte au premier plan : pas de frappe, seulement la capture (plan et palette).
# Goupil ouvre son accueil (« Accueil — Goupil ») : pas de frappe non plus. TITRE_INTERFACE donne le titre attendu.
#
# Outils : Xvfb, xdotool, dbus-daemon, import (ImageMagick). Sans FUSE (conteneur), lancer avec
# APPIMAGE_EXTRACT_AND_RUN=1 : l'AppImage se décompresse alors à chaque lancement.
# Dans GitHub Actions, les mesures deviennent des annotations du job (lisibles sans être connecté).
set -euo pipefail

appimage=$(realpath "$1")
sortie=$(realpath -m "$2")
nom=${3:-$(. /etc/os-release && echo "$PRETTY_NAME")}
application=${APPLICATION:-Plume}
titre_interface=${TITRE_INTERFACE:-sans titre}
mkdir -p "$sortie"
chmod +x "$appimage"

annoncer() { # niveau (notice, error), message
  echo "$2"
  # Titre d'annotation : virgules et deux-points codés, sinon GitHub coupe le titre.
  local titre="$application sur $nom"
  titre=${titre//,/%2C}
  if [ -n "${GITHUB_ACTIONS:-}" ]; then echo "::$1 title=${titre//:/%3A}::$2"; fi
}

# Écran virtuel, bus de session (comme sur un bureau) et profil vierge. Locale UTF-8 : xdotool lit sinon mal le titre
# « sans titre.md — Plume » (conteneurs sans locale réglée).
export DISPLAY=:99 LC_ALL=C.UTF-8
Xvfb :99 -screen 0 1440x900x24 -nolisten tcp >/dev/null 2>&1 &
for _ in $(seq 100); do xdotool getdisplaygeometry >/dev/null 2>&1 && break; sleep 0.1; done
HOME=$(mktemp -d)
XDG_RUNTIME_DIR=$(mktemp -d)
chmod 700 "$XDG_RUNTIME_DIR"
export HOME XDG_RUNTIME_DIR
DBUS_SESSION_BUS_ADDRESS=$(dbus-daemon --session --fork --print-address)
export DBUS_SESSION_BUS_ADDRESS

maintenant() { echo $(($(date +%s%N) / 1000000)); }

# ImageMagick 7 (commande magick) ou 6 (import, convert).
capturer() { if command -v magick >/dev/null; then magick import -window root "$1"; else import -window root "$1"; fi; }
couleurs() { if command -v magick >/dev/null; then magick "$1" -format %k info:; else convert "$1" -format %k info:; fi; }

# Attend une fenêtre dont le titre correspond, tant que l'application tourne ; affiche le temps écoulé en ms.
attendre() { # pid, début, motif du titre, limite en s
  local pid=$1 debut=$2 motif=$3 limite=$4
  while ! xdotool search --onlyvisible --name "$motif" >/dev/null 2>&1; do
    kill -0 "$pid" 2>/dev/null || return 1
    (($(maintenant) - debut > limite * 1000)) && return 2
    sleep 0.05
  done
  echo $(($(maintenant) - debut))
}

# Ce que montre l'écran et ce qui tourne encore, pour comprendre un échec.
diagnostic() { # journal
  local fenetres processus
  fenetres=$(xdotool search --name '.' 2>/dev/null | while read -r id; do printf '« %s » ' "$(xdotool getwindowname "$id" 2>/dev/null)"; done)
  processus=$(ps -eo comm= 2>/dev/null | grep -i -E "$application|webkit|apprun" | sort | uniq -c | tr -s ' \n' ' ')
  echo "Fenêtres : ${fenetres:-aucune}. Processus : ${processus:-aucun}. Fin du journal : $(tail -n 25 "$1" | tr '\n' ' ' | cut -c1-2500)"
}

arreter() { # pid : l'application et ses processus (WebKit, montage FUSE)
  kill -TERM -- "-$1" 2>/dev/null || true
  for _ in $(seq 50); do kill -0 "$1" 2>/dev/null || break; sleep 0.1; done
  kill -KILL -- "-$1" 2>/dev/null || true
}

# Lancement n° $1 (avec frappe au clavier si $2 vaut « frappe ») : temps dans FENETRE et INTERFACE (ms).
lancer() {
  local journal="$sortie/journal-$1.txt" capture="$sortie/capture-$1.png" debut pid nombre
  debut=$(maintenant)
  setsid "$appimage" >"$journal" 2>&1 &
  pid=$!
  local etape="la fenêtre n'apparaît pas"
  if ! FENETRE=$(attendre "$pid" "$debut" "$application" 60) || { etape="la fenêtre est ouverte, l'interface ne se charge pas"; ! INTERFACE=$(attendre "$pid" "$debut" "$titre_interface" 60); }; then
    capturer "$capture" 2>/dev/null || true
    local constat
    constat=$(diagnostic "$journal")
    kill -0 "$pid" 2>/dev/null || etape="$etape ($application s'est arrêtée)"
    arreter "$pid"
    annoncer error "Lancement $1 : $etape. $constat"
    return 1
  fi
  # Le temps que l'éditeur se charge, puis capture : une fenêtre restée vide n'a que quelques couleurs.
  sleep 3
  if [ "${2:-}" = frappe ] && { [ "$application" = Plume ] || [ "$application" = Pelage ]; }; then
    local fenetre titre limite
    fenetre=$(xdotool search --onlyvisible --name 'sans titre' | head -n 1)
    titre=$(xdotool getwindowname "$fenetre")
    timeout 5 xdotool windowfocus --sync "$fenetre" || true
    xdotool type --delay 80 'Renard'
    limite=$(($(maintenant) + 10000))
    while [ "$(xdotool getwindowname "$fenetre" 2>/dev/null)" = "$titre" ]; do
      if (($(maintenant) > limite)) || ! kill -0 "$pid" 2>/dev/null; then
        capturer "$capture" 2>/dev/null || true
        arreter "$pid"
        annoncer error "Lancement $1 : le texte tapé au clavier n'arrive pas dans l'éditeur (titre resté « $titre »)."
        return 1
      fi
      sleep 0.1
    done
  fi
  capturer "$capture"
  nombre=$(couleurs "$capture")
  arreter "$pid"
  if ((nombre < 200)); then
    annoncer error "Lancement $1 : fenêtre vide ($nombre couleurs sur la capture). Fin du journal : $(tail -n 15 "$journal" | tr '\n' ' ' | cut -c1-900)"
    return 1
  fi
}

mode=$([ -n "${APPIMAGE_EXTRACT_AND_RUN:-}" ] && echo 'sans FUSE (décompression à chaque lancement)' || echo 'avec FUSE')
lancer 1 frappe
fenetre1=$FENETRE interface1=$INTERFACE
lancer 2
fenetre2=$FENETRE interface2=$INTERFACE
frappe=$({ [ "$application" = Plume ] || [ "$application" = Pelage ]; } && echo "frappe dans l'éditeur reçue" || echo 'interface dessinée')
annoncer notice "AppImage $mode. Premier lancement (profil vierge) : fenêtre en ${fenetre1} ms, interface en ${interface1} ms, $frappe. Second lancement : fenêtre en ${fenetre2} ms, interface en ${interface2} ms."
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    echo "### $application, $nom ($mode)"
    echo "| Lancement | Fenêtre | Interface |"
    echo "| --- | --- | --- |"
    echo "| Premier (profil vierge) | ${fenetre1} ms | ${interface1} ms |"
    echo "| Second | ${fenetre2} ms | ${interface2} ms |"
  } >>"$GITHUB_STEP_SUMMARY"
fi
