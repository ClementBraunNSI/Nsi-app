# Terrier : simuler un réseau informatique

Application de bureau pour la classe, dans la lignée de Filius : on construit un réseau (mode conception), on le fait fonctionner et on observe ce qui circule sur les câbles (mode simulation), on l'annote (mode documentation). Un terrier, ce sont des galeries qui relient des chambres : un réseau. Tauri 2, même famille et mêmes renards que Plume, Pelage et « La tanière du code ».

- **Composants de Filius 2.14** : ordinateur, portable, switch (24 ports, Wi-Fi par SSID, affichage en nuage, table SAT), routeur domestique (WAN/LAN, NAT, redirection de ports), routeur (2 à 8 interfaces, routes à la main, routage automatique RIP), modem (relie deux Terrier par le réseau de la salle), câble.
- **Réglages de Filius** : adresse IP, masque, passerelle, DNS, « IP / MAC comme nom », routage des paquets, DHCP client et serveur (plage, configuration manuelle, adresses fixes), pare-feu (règles source/destination/protocole/port, règle par défaut, ICMP, SYN seulement, UDP, interfaces).
- **Logiciels de Filius**, avec leurs noms français : ligne de commande (mêmes commandes et mêmes sorties : `ipconfig`, `ping`, `traceroute`, `arp`, `route`, `netstat`, `host`, `nslookup`, `tcpdump`, `arpsend`, commandes de fichiers), navigateur et serveur web (hôtes virtuels), serveur DNS (A, MX, NS, récursion), serveur et client de messagerie (SMTP, POP3, relais par MX), serveur et client génériques (echo), pare-feu, explorateur de fichiers (import et export), éditeur de textes, afficheur d'images, Gnutella.
- **Échanges de données** de chaque carte réseau : une ligne par trame (ou toutes les couches), couleurs des couches de Filius, filtre, détail couche par couche (Ethernet, IP/ARP/ICMP, TCP/UDP, application), export en texte. Les paquets se déplacent sur le plan ; la vitesse se règle.
- **Mode documentation** : blocs de couleur et textes, export du plan en PNG, rapport (plan et configuration de chaque machine) en page HTML à imprimer.
- **Projets Filius** : « Ouvrir » importe les `.fls` (machines et positions, câbles, Wi-Fi, adresses, DHCP, routes, redirections, logiciels et leurs réglages, fichiers des machines, notes). Les 18 exemples livrés avec Filius 2.14 s'importent et fonctionnent (tests).

## Organisation

| Dossier | Contenu |
|---|---|
| `src-tauri/` | cœur Rust : ouvrir (`.terrier`, `.fls`), enregistrer, exporter, liens, liaison TCP des modems ; configuration, icônes, installateurs |
| `ui/src/sim/` | **simulation**, sans interface et testée : adresses, horloge (temps simulé), trames et couches, pile réseau des machines (ARP, IP, routage, ICMP, UDP, pare-feu, NAT, DHCP, RIP, DNS), TCP, switchs, câbles et Wi-Fi |
| `ui/src/sim/applis/` | serveurs (web, DNS, DHCP, messagerie, echo, pair à pair), clients (HTTP, SMTP, POP3), ligne de commande |
| `ui/src/import/` | lecture du format de Filius : décodeur java.beans.XMLEncoder, conversion en projet Terrier |
| `ui/src/conception/` | plan du réseau (SVG), réglages des machines et leurs boîtes de dialogue |
| `ui/src/fenetres/`, `ui/src/logiciels/` | fenêtres de simulation (bureau, échanges de données, table SAT, routeur, modem) et logiciels |
| `ui/public/icones/` | icônes des composants et des logiciels, dessinées avec ElevenLabs (flux « Terrier – icônes ») ; `fond-bureau.jpg`, fond du bureau des machines |
| `../scripts/terrier.mjs` | lance la CLI Tauri sur Terrier |

### Comment la simulation avance

Toute la simulation tourne dans l'interface. L'horloge (`sim/horloge.ts`) compte un temps simulé : une trame met 10 ms simulées à traverser un câble, les délais (ARP, TCP, ping) sont aussi en temps simulé. Le curseur de vitesse règle combien de millisecondes simulées passent par milliseconde réelle (de 1 à 1/100). Les tests font avancer l'horloge d'un coup (`avancer`, `jusqua`), sans attendre.

Les machines échangent de vraies trames (objets JS) : Ethernet, puis ARP ou IPv4, puis ICMP, UDP ou TCP, puis le texte des applications (requêtes HTTP, commandes SMTP et POP3, questions DNS, messages DHCP…). TCP fait la poignée de main en trois temps, acquitte chaque segment et le renvoie s'il se perd, ferme par FIN de chaque côté et répond RST sur un port fermé : tout se voit dans les échanges de données.

### Format de Filius

Un `.fls` est une archive ZIP dont `projekt/konfiguration.xml` est écrit par `java.beans.XMLEncoder`. Ce format n'écrit que ce qui diffère d'un objet tout juste construit et réutilise des valeurs par identifiant, y compris des résultats d'accesseurs (`<void id="Boolean0" method="isEnabled"/>`). `import/javabeans.ts` reconstruit des objets génériques, `import/filius.ts` les interprète avec les valeurs par défaut de Filius (adresse 192.168.0.10, masque 255.255.255.0, WAN du routeur domestique 42.0.0.10/8…). Les enregistrements DNS viennent du fichier `/dns/hosts` de la machine, les hôtes virtuels de `/www.conf/vhosts`, comme dans Filius. Les logiciels écrits par l'enseignant dans Filius (classes Java) ne sont pas repris.

Les modems de Filius s'échangent des objets Java sérialisés : un modem Terrier ne peut se relier qu'à un autre Terrier (une trame JSON par ligne, TCP).

## Lancer en développement

Dans `desktop-rust/`, après `npm install` :
- `npm run terrier:dev` : l'application, dans sa fenêtre ;
- `npm run terrier:ui:dev`, puis `http://127.0.0.1:1423` dans un navigateur : l'interface seule (ouvrir et enregistrer passent par le choix de fichier et le téléchargement du navigateur ; pas de modem).

## Tests

- `npm run terrier:ui:test` : réseaux de bout en bout (ping, traceroute, RIP, DHCP et adresse de secours, DNS avec délégation et récursion, HTTP, SMTP/POP3 avec relais, echo, pair à pair, pare-feu, NAT et redirection, Wi-Fi), et import des exemples de Filius si la variable `FILIUS_EXEMPLES` désigne le dossier `beispiele` du dépôt de Filius ;
- `cargo test -p terrier` : lecture des projets, liaison entre deux modems.

## Construire et publier

Comme Pelage, avec `.github/workflows/terrier.yml` : à chaque envoi sur `main` qui touche Terrier, AppImage et `.deb` pour Linux (essayés sur un écran virtuel), installateurs Windows et macOS s'ils manquent à la release `terrier-v<version>`. Pour publier une correction, changer `version` dans `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`.

Fichiers de la release : `terrier-linux-x86_64.AppImage`, `terrier-linux-amd64.deb`, `terrier-windows-x64-setup.exe`, `terrier-macos-universal.dmg` et `SHA256SUMS.txt`.

Terrier s'associe aux fichiers `.terrier` à l'installation (double-clic). Les `.fls` s'ouvrent par « Ouvrir » ou en les glissant sur la fenêtre.

L'icône (`src-tauri/icon-source.png`, renard low-poly au milieu d'un petit réseau, fond sarcelle) vient du flux ElevenLabs « Terrier – icônes », comme les icônes de l'interface ; `npx tauri icon terrier/src-tauri/icon-source.png -o terrier/src-tauri/icons` en tire les autres tailles (supprimer ensuite `android` et `ios`), puis `python scripts/installer-art.py terrier` les images des installateurs et le logo de l'interface.
