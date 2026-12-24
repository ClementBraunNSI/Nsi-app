// Aide de Terrier : prise en main, comme la documentation de Filius, en plus court.

import { Dialogue } from './fenetres/Fenetre';

export function Aide({ onFermer, version }: { onFermer: () => void; version: string }) {
  return (
    <Dialogue titre="Aide de Terrier" largeur="large" onFermer={onFermer} pied={<button className="primaire" onClick={onFermer}>Fermer</button>}>
      <div className="aide">
        <div className="aide-intro">
          <img src="/terrier.png" alt="" />
          <p>
            <strong>Terrier {version}</strong> simule un réseau informatique : on le construit (mode conception), on le fait fonctionner et on observe ce qui circule
            (mode simulation), on l'annote (mode documentation). Il reprend les fonctions de Filius et ouvre ses projets (.fls).
          </p>
        </div>

        <h3>1. Construire le réseau (mode conception, Ctrl+D)</h3>
        <ul>
          <li>Glisser un composant de la palette sur le plan (un simple clic le pose au centre de la vue) : ordinateur, portable, switch, routeur domestique, routeur (de 2 à 8 interfaces), modem.</li>
          <li>Câble : cliquer sur l'outil, puis sur deux machines ; Échap ou un clic droit range l'outil. Un switch a 24 ports ; un routeur, autant de câbles que d'interfaces.</li>
          <li>Cliquer sur une machine pour régler son adresse IP, son masque, sa passerelle et son serveur DNS (en bas). Une valeur incorrecte s'affiche en rouge.</li>
          <li>Sans fil : choisir « Sans fil (Wi-Fi) » sur un ordinateur ou un portable et le SSID d'un switch : la liaison apparaît en pointillés.</li>
          <li>DHCP : « Configuration du service DHCP » sur une machine (plage d'adresses, passerelle et DNS donnés aux clients, adresses fixes par adresse MAC), et « Adressage automatique » sur les clients. Un client garde la passerelle et le DNS tapés dans ses réglages si le serveur n'en donne pas.</li>
          <li>Routeur : onglets des cartes réseau, table de routage (routes ajoutées à la main), routage automatique (RIP : le moins de routeurs ; OSPF : le chemin de plus petit coût), pare-feu, gestion des interfaces.</li>
          <li>Câble : cliquer dessus pour choisir la carte branchée sur un routeur (WAN ou LAN d'un routeur domestique), régler son débit (coût OSPF = 10⁸ / débit, affiché sur le plan dès qu'un routeur utilise OSPF) et une part de trames perdues.</li>
          <li>Routeur domestique : côté Internet (WAN) et réseau local (LAN), traduction d'adresses (NAT) et redirection de ports. Un câble vers un poste ou un switch va sur le LAN, vers un routeur ou un modem sur le WAN ; entre deux routeurs domestiques, du LAN du premier cliqué vers le WAN du second. « Échanger les câbles WAN et LAN » corrige un mauvais branchement.</li>
          <li>Sélection : rectangle à la souris, Maj+clic ; Suppr efface. Molette : défiler ; Ctrl+molette : zoomer. Clic droit : menu.</li>
        </ul>

        <h3>2. Faire fonctionner le réseau (mode simulation, Ctrl+R)</h3>
        <ul>
          <li>Cliquer sur un ordinateur pour ouvrir son bureau, puis sur « Installation de logiciels » pour ajouter des logiciels.</li>
          <li>Les paquets se déplacent sur les câbles ; la vitesse se règle en haut (lent pour suivre chaque trame).</li>
          <li>Clic droit sur une machine : « Afficher les échanges de données » de chacune de ses cartes. Une ligne par trame, colorée selon la couche (Accès réseau, Internet, Transport, Application) ; cliquer pour le détail.</li>
          <li>Clic sur un switch : sa table SAT. Clic sur un routeur : table de routage (avec la métrique des routes apprises), voisins et annonces OSPF, table NAT, journal du pare-feu.</li>
          <li>Pannes : clic droit sur un câble, « Couper le câble » ; sur une machine, « Éteindre ». Les routeurs voient aussitôt une liaison coupée sur leurs cartes ; avec RIP ou OSPF, ils cherchent un autre chemin.</li>
          <li>Revenir en mode conception arrête la simulation : tables ARP, SAT et adresses DHCP repartent de zéro au lancement suivant. Les fichiers, messages et réglages des logiciels sont gardés dans le projet.</li>
        </ul>

        <h3>3. Apprendre</h3>
        <ul>
          <li><strong>Activités</strong> : un réseau de départ et des étapes, du SNT à la Terminale (adresses, passerelle, chemin des paquets, web et DNS, TCP, pare-feu, tables de routage, RIP, OSPF, pannes). « Vérifier » simule le réseau à part et explique le premier problème trouvé.</li>
          <li>Certaines activités demandent une valeur à lire dans la simulation : l'écrire dans le bandeau, puis « Vérifier ». Une activité commencée est gardée : elle se reprend plus tard là où elle en était, et « Recommencer » remet le réseau de départ.</li>
          <li><strong>Notions</strong> : le cours de chaque notion, ce qu'il faut retenir et ce qu'il faut observer dans Terrier.</li>
          <li><strong>Tutoriel</strong> : une fiche pour chaque composant (ordinateur, portable, switch, routeur, routeur domestique, modem, câble), chaque logiciel et chaque outil : son rôle, comment le régler, comment s'en servir, et un essai pas à pas, souvent avec un réseau d'exemple à ouvrir.</li>
        </ul>

        <h3>4. Les logiciels</h3>
        <ul>
          <li><strong>Ligne de commande</strong> : <code>ipconfig</code>, <code>ping</code>, <code>traceroute</code>, <code>arp</code>, <code>route</code>, <code>netstat</code>, <code>host</code>, <code>nslookup</code>, <code>tcpdump</code>, <code>arpsend</code>, et pour les fichiers <code>dir</code>, <code>cd</code>, <code>mkdir</code>, <code>touch</code>, <code>cat</code>, <code>copy</code>, <code>move</code>, <code>del</code>. <code>help</code> donne la liste.</li>
          <li><strong>Serveur web</strong> et <strong>navigateur web</strong> : les pages sont dans <code>/webserver</code> (index.html par défaut), modifiables avec l'éditeur de textes ; images et feuilles de style sont demandées une à une, comme un vrai navigateur.</li>
          <li><strong>Serveur DNS</strong> : enregistrements A (nom → adresse), MX (domaine → serveur de messagerie), NS (délégation), résolution récursive.</li>
          <li><strong>Serveur et client de messagerie</strong> : comptes d'un domaine, envoi SMTP, relève POP3, relais entre domaines grâce aux enregistrements MX.</li>
          <li><strong>Serveur et client générique</strong> : serveur echo (port 55555) pour observer TCP.</li>
          <li><strong>Pare-feu</strong>, <strong>explorateur de fichiers</strong> (import et export de fichiers de l'ordinateur), <strong>éditeur de textes</strong>, <strong>afficheur d'images</strong>, <strong>Gnutella</strong> (pair à pair).</li>
        </ul>

        <h3>5. Documenter (mode documentation)</h3>
        <ul>
          <li>Blocs de couleur (glisser pour tracer) et textes (cliquer pour poser, double-cliquer pour modifier) ; poignée en bas à droite pour redimensionner.</li>
          <li>« Exporter comme image » enregistre le plan en PNG ; « Rapport » enregistre une page avec le plan et la configuration de chaque machine, à imprimer en PDF.</li>
        </ul>

        <h3>6. Fichiers</h3>
        <ul>
          <li>Les projets s'enregistrent au format <code>.terrier</code>. « Ouvrir » accepte aussi les projets Filius (<code>.fls</code>) : machines, câbles, adresses, DHCP, routes, Wi-Fi, logiciels et leurs réglages, fichiers et notes sont repris.</li>
          <li>Le dernier état du projet est gardé dans Terrier : rien n'est perdu si la fenêtre se ferme.</li>
          <li>Deux modems relient deux Terrier par le réseau de la salle (l'un attend, l'autre se connecte à son adresse IP).</li>
        </ul>
      </div>
    </Dialogue>
  );
}
