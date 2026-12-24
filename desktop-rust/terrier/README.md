# Terrier : simuler un réseau informatique

Application de bureau pour la classe, dans la lignée de Filius : on construit un réseau (mode conception), on le fait fonctionner et on observe ce qui circule sur les câbles (mode simulation), on l'annote (mode documentation). Un terrier, ce sont des galeries qui relient des chambres : un réseau. Tauri 2, même famille et mêmes renards que Plume, Pelage et « La tanière du code ».

- **Composants de Filius 2.14** : ordinateur, portable, switch (24 ports, Wi-Fi par SSID, affichage en nuage, table SAT), routeur domestique (WAN/LAN, NAT, redirection de ports), routeur (2 à 8 interfaces, routes à la main, routage automatique RIP), modem (relie deux Terrier par le réseau de la salle), câble.
- **Réglages de Filius** : adresse IP, masque, passerelle, DNS, « IP / MAC comme nom », routage des paquets, DHCP client et serveur (plage, configuration manuelle, adresses fixes), pare-feu (règles source/destination/protocole/port, règle par défaut, ICMP, SYN seulement, UDP, interfaces).
- **Logiciels de Filius**, avec leurs noms français : ligne de commande (mêmes commandes et mêmes sorties : `ipconfig`, `ping`, `traceroute`, `arp`, `route`, `netstat`, `host`, `nslookup`, `tcpdump`, `arpsend`, commandes de fichiers), navigateur et serveur web (hôtes virtuels), serveur DNS (A, MX, NS, récursion), serveur et client de messagerie (SMTP, POP3, relais par MX), serveur et client génériques (echo), pare-feu, explorateur de fichiers (import et export), éditeur de textes, afficheur d'images, Gnutella.
- **Échanges de données** de chaque carte réseau : une ligne par trame (ou toutes les couches), couleurs des couches de Filius, filtre, détail couche par couche (Ethernet, IP/ARP/ICMP, TCP/UDP, application), export en texte. Les paquets se déplacent sur le plan ; la vitesse se règle.
- **Mode documentation** : blocs de couleur et textes, export du plan en PNG, rapport (plan et configuration de chaque machine) en page HTML à imprimer.
- **Au-delà de Filius** : routage automatique **OSPF** (voisins, annonces, Dijkstra ; coût = 10⁸ / débit, débit réglé sur chaque câble et affiché sur le plan), à côté de RIP ; **pannes** pendant la simulation (couper un câble, éteindre une machine : les routeurs le voient aussitôt sur leurs cartes, RIP annonce la métrique 16, OSPF recalcule) ; **trames perdues** sur un câble (TCP renvoie, le ping perd).
- **Apprendre** : vingt activités guidées, chacune avec son réseau de départ, ses étapes et une vérification qui simule le réseau à part et explique le premier problème. Douze en SNT (relier, adresses, construire un réseau, passerelle, relier deux réseaux, suivre un paquet, compter les routeurs, publier une page, DNS, site qui change de serveur, segments TCP, messages du ping), quatre en Première (DHCP, pare-feu, tables de routage, changer de chemin), quatre en Terminale (RIP, OSPF, débit, pannes). Certaines demandent une valeur à relever dans la simulation. La liste montre un niveau à la fois, avec la progression ; le travail commencé de chaque activité est gardé. Seize notions de cours avec ce qu'il faut observer dans Terrier. Le TP de Seconde du site, « TP : Internet dans un terrier », s'appuie sur ces activités.
- **Projets Filius** : « Ouvrir » importe les `.fls` (machines et positions, câbles, Wi-Fi, adresses, DHCP, routes, redirections, logiciels et leurs réglages, fichiers des machines, notes). Les 18 exemples livrés avec Filius 2.14 s'importent et fonctionnent (tests).

## Organisation

| Dossier | Contenu |
|---|---|
| `src-tauri/` | cœur Rust : ouvrir (`.terrier`, `.fls`), enregistrer, exporter, liens, liaison TCP des modems ; configuration, icônes, installateurs |
| `ui/src/sim/` | **simulation**, sans interface et testée : adresses, horloge (temps simulé), trames et couches, pile réseau des machines (ARP, IP, routage, ICMP, UDP, pare-feu, NAT, DHCP, RIP, DNS), TCP, switchs, câbles et Wi-Fi |
| `ui/src/sim/applis/` | serveurs (web, DNS, DHCP, messagerie, echo, pair à pair), clients (HTTP, SMTP, POP3), ligne de commande |
| `ui/src/import/` | lecture du format de Filius : décodeur java.beans.XMLEncoder, conversion en projet Terrier |
| `ui/src/apprendre/` | activités (réseau de départ, étapes, questions, vérification, corrigé) : la liste ordonnée et les premières dans `activites.ts`, les autres dans `activites-reseaux.ts` et `activites-services.ts`, ce qu'elles partagent dans `outils.ts` ; diagnostic d'après la configuration, essai d'une copie du réseau, notions, liste des activités, panneau et bandeau |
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

### OSPF, pannes et activités

OSPF est le protocole IP n° 89 ; dans Terrier, ses messages voyagent dans UDP (port 89), en texte lisible dans les échanges de données : `OSPF HELLO` (toutes les 10 s, voisin perdu après 40 s) et `OSPF LSU` (annonce d'un routeur : ses voisins et ses réseaux avec leur coût, numérotée, transmise de proche en proche). Une liaison ne compte que si les deux routeurs se citent. L'identifiant d'un routeur est sa plus grande adresse IP. Les coûts sont réels (0,1 pour 1 Gbit/s), comme dans le programme de NSI.

Une panne (câble coupé, machine éteinte) prévient aussitôt les routeurs des deux bouts (`lienChange`) : les routes par cette carte disparaissent de la table, RIP annonce les routes perdues avec la métrique 16, OSPF renouvelle son annonce. Une machine rallumée repart de zéro.

La vérification d'une activité ne touche pas au réseau affiché : elle simule une copie, horloge avancée d'un coup (`apprendre/essai.ts`). Le diagnostic (`apprendre/diagnostic.ts`) suit le chemin d'après la configuration seule (machines reliées, passerelle, table de chaque routeur, boucle, puis le retour) ; avec le routage automatique, seule la simulation tranche. Les machines des activités ont des identifiants fixes : la vérification les retrouve même renommées.

Une activité peut poser des questions (`questions` : un nombre, une adresse IP ou un choix), affichées dans le bandeau. La bonne réponse n'est pas écrite dans le code : la vérification la relève en simulant le réseau de l'élève, donc un réseau modifié mais juste est accepté. `corriger` renvoie les réponses du corrigé, pour les tests. Le réseau et les réponses de chaque activité commencée sont gardés dans le stockage local (`terrier.travail.<id>`), et repris quand elle est rouverte ; « Recommencer » remet le réseau de départ.

Ajouter une activité : l'écrire dans l'un des deux fichiers, l'insérer à sa place dans `ACTIVITES` (par niveau, puis par thème), et ajouter ses tests (erreurs probables et leur message, autre solution juste) dans `activites-snt.test.ts`.

## Lancer en développement

Dans `desktop-rust/`, après `npm install` :
- `npm run terrier:dev` : l'application, dans sa fenêtre ;
- `npm run terrier:ui:dev`, puis `http://127.0.0.1:1423` dans un navigateur : l'interface seule (ouvrir et enregistrer passent par le choix de fichier et le téléchargement du navigateur ; pas de modem).

## Tests

- `npm run terrier:ui:test` : réseaux de bout en bout (ping, traceroute, RIP, OSPF, pannes et trames perdues, DHCP et adresse de secours, DNS avec délégation et récursion, HTTP, SMTP/POP3 avec relais, echo, pair à pair, pare-feu, NAT et redirection, Wi-Fi), chaque activité (le départ échoue, le corrigé réussit, messages pour les erreurs probables, autres solutions acceptées), et import des exemples de Filius si la variable `FILIUS_EXEMPLES` désigne le dossier `beispiele` du dépôt de Filius ;
- `cargo test -p terrier` : lecture des projets, liaison entre deux modems.

## Construire et publier

Comme Pelage, avec `.github/workflows/terrier.yml` : à chaque envoi sur `main` qui touche Terrier, AppImage et `.deb` pour Linux (essayés sur un écran virtuel), installateurs Windows et macOS s'ils manquent à la release `terrier-v<version>`. Pour publier une correction, changer `version` dans `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`.

Fichiers de la release : `terrier-linux-x86_64.AppImage`, `terrier-linux-amd64.deb`, `terrier-windows-x64-setup.exe`, `terrier-macos-universal.dmg` et `SHA256SUMS.txt`.

Terrier s'associe aux fichiers `.terrier` à l'installation (double-clic). Les `.fls` s'ouvrent par « Ouvrir » ou en les glissant sur la fenêtre.

L'icône (`src-tauri/icon-source.png`, renard low-poly au milieu d'un petit réseau, fond sarcelle) vient du flux ElevenLabs « Terrier – icônes », comme les icônes de l'interface ; `npx tauri icon terrier/src-tauri/icon-source.png -o terrier/src-tauri/icons` en tire les autres tailles (supprimer ensuite `android` et `ios`), puis `python scripts/installer-art.py terrier` les images des installateurs et le logo de l'interface.
