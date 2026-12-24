---
title: "TP : Internet dans un terrier"
description: "Construire des réseaux dans le simulateur Terrier, suivre un paquet d'une machine à l'autre, traduire un nom en adresse et voir ce qui se passe quand des données se perdent."
level: seconde
chapter: Internet
type: tp
icon: "network"
prerequisites:
  - Cours_Internet
audience: public
---

Un terrier relie des chambres par des galeries. Un réseau fait la même chose avec des machines : des câbles, des ondes et des appareils qui aiguillent les messages. Ce TP consiste à construire plusieurs réseaux dans un simulateur, puis à observer ce qui y circule vraiment.

## Avant de commencer

**Durée : 1 h 30.** Le temps conseillé est indiqué au début de chaque partie.

### Objectifs

- Construire un réseau local, puis relier deux réseaux avec un routeur.
- Suivre un paquet et reconnaître ses adresses.
- Expliquer à quoi sert l'annuaire DNS.
- Décrire ce que fait TCP quand des données se perdent.

### Matériel

Le TP se fait dans **Terrier**, le simulateur de réseau de La tanière du code. Il est gratuit et se télécharge sur la page [Applications](/applications#terrier) du site, pour Windows, macOS et Linux. Aucun compte n'est nécessaire.

> **Attention**
> Ce TP demande la version **0.3.0** de Terrier, ou une version plus récente. Le numéro s'affiche en bas à droite de la fenêtre. Avec une version plus ancienne, le bouton **Apprendre** ne propose que dix activités et plusieurs parties du TP sont impossibles : fermer Terrier, télécharger la nouvelle version sur la page Applications, puis l'installer par-dessus l'ancienne.

### Répondre aux questions

Les questions sont numérotées de 1 à 14. Les réponses s'écrivent sur une feuille ou dans un document, avec les deux tableaux à recopier. Elles se lisent toutes dans la simulation : il n'y a rien à deviner.

## Découvrir Terrier

**Temps conseillé : 5 minutes.**

![Fenêtre de Terrier : la palette des composants à gauche, les consignes de l'activité en haut, le plan du réseau au centre avec un switch et deux ordinateurs](/content/1/terrier/interface.webp)

| Zone | Ce qu'elle contient |
|------|---------------------|
| **En haut** | Les trois modes : **Conception** pour construire et régler, **Simulation** pour faire fonctionner, **Documentation** pour annoter. À droite, le bouton **Apprendre**. |
| **À gauche** | La palette : câble, ordinateur, portable, switch, routeur… Un composant se glisse sur le plan. |
| **Au centre** | Le plan du réseau. En mode conception, un clic sur une machine ouvre ses réglages en bas. En mode simulation, un clic ouvre son bureau, avec ses logiciels. |
| **Bandeau orange** | Pendant une activité : l'objectif, les étapes, le bouton **Vérifier** et le bouton **Indice**. |

Le bouton **Apprendre** ouvre la liste des activités, rangées par niveau. En mode simulation, sur un petit écran, il ne montre que son dessin de livre ouvert.

![Liste des activités de SNT dans Terrier, groupées par thème, avec la progression](/content/1/terrier/activites.webp)

Le bouton **Vérifier** essaie le réseau et explique le premier problème trouvé. Il peut servir autant de fois que nécessaire. Le travail de chaque activité est gardé : il est possible d'en quitter une et d'y revenir plus tard.

## Le réseau local

**Temps conseillé : 15 minutes.**

### Activité « Relier deux ordinateurs »

Cliquer sur **Apprendre**, puis sur « Relier deux ordinateurs ». Suivre les étapes du bandeau, puis cliquer sur **Vérifier**.

En mode simulation, un clic droit sur A puis « Afficher les échanges de données » montre chaque message reçu ou envoyé par A.

**Question 1.** Combien de réponses le `ping` de A reçoit-il ? Quel est le pourcentage de paquets perdus ?

**Question 2.** Dans les échanges de données de A, la toute première ligne n'est pas un ping. Que cherche A, et pourquoi en a-t-il besoin avant d'envoyer le ping ?

**Question 3.** Cliquer sur le switch : sa table indique où se trouve chaque machine. Quelles machines y sont inscrites, et sur quels ports ?

### Activité « Un réseau à partir de rien »

Cette fois, le plan est vide. Construire le réseau demandé, le tester avec `ping`, puis vérifier.

**Question 4.** Terrier donne au premier ordinateur l'adresse `192.168.0.10`. Pourquoi ne convient-elle pas au réseau `192.168.5.0/24` ?

**Question 5.** Faire un `ping` vers une machine reliée par câble, puis vers le portable en Wi-Fi. Les réponses sont-elles différentes ? Que peut-on en conclure sur le rôle du câble ou des ondes ?

## D'un réseau à l'autre

**Temps conseillé : 25 minutes.**

### Activité « Passer par un routeur »

**Question 6.** Le routeur relie deux réseaux. Quelles sont ses deux adresses IP ?

**Question 7.** Recopier le résultat de `traceroute 192.168.2.10` lancé depuis A. À quelle machine correspond chaque ligne ?

### Activité « Suivre un paquet »

Un ping part de A et traverse deux routeurs avant d'arriver sur B. Les échanges de données montrent le même paquet à son départ et à son arrivée. L'image ci-dessous vient d'un autre réseau : elle montre seulement où lire chaque valeur.

![Fenêtre des échanges de données : une ligne par trame, puis le détail de la trame choisie, avec ses adresses MAC, ses adresses IP et sa durée de vie](/content/1/terrier/echanges.webp)

**Tableau 1.** Recopier et compléter ce tableau avec la première ligne « ICMP Echo Request » de chaque machine. Pour les adresses MAC, écrire le nom de la machine à qui appartient l'adresse.

| | Au départ, sur A | À l'arrivée, sur B |
|---|---|---|
| Adresse MAC de destination | | |
| Adresse IP source | | |
| Adresse IP de destination | | |
| Durée de vie (TTL) | | |

Reporter ensuite les réponses demandées dans le bandeau de l'activité, puis vérifier.

**Question 8.** Qu'est-ce qui change en route ? Qu'est-ce qui reste identique ?

### Activité « Compter les routeurs »

Avant de lancer la simulation, imaginer le chemin le plus court de A à la médiathèque.

![Plan de l'activité : six routeurs reliés entre eux, l'ordinateur A à gauche, la médiathèque et l'observatoire à droite](/content/1/terrier/routeurs.webp)

**Question 9.** Quels routeurs les paquets traversent-ils vraiment pour aller à la médiathèque, dans l'ordre ? Est-ce le chemin le plus court du plan ? Expliquer.

## Des noms pour les machines

**Temps conseillé : 15 minutes.**

### Activité « Un site et son nom (DNS) »

Une fois la page affichée, regarder les échanges de données de A.

**Tableau 2.** Recopier et compléter : pour chaque message, écrire quelle machine l'envoie et à quelle machine.

| Ordre | Message | De | Vers |
|---|---|---|---|
| 1 | Question DNS (`QUERY … www.terrier.fr`) | | |
| 2 | Réponse DNS (`ANSWER`) | | |
| 3 | Demande de connexion (`SYN`) | | |
| 4 | Demande de la page (`GET / HTTP/1.1`) | | |

**Question 10.** Pourquoi la question au serveur DNS vient-elle avant la demande de la page ?

### Activité « Le site change de serveur »

**Question 11.** Quelle adresse `host www.terrier.fr` donne-t-elle avant la modification ? Et après ?

**Question 12.** Combien d'ordinateurs de visiteurs a-t-il fallu régler ? Qu'est-ce que cela montre de l'intérêt des noms ?

## Des données qui arrivent toutes

**Temps conseillé : 10 minutes.**

### Activité « Des données en segments »

**Question 13.** Noter la taille, en octets, de chacun des segments qui transportent la page. Pourquoi le dernier est-il différent ?

**Question 14.** Avec 20 % de trames perdues, comparer ce qui arrive au `ping` et à la page web. Laquelle des deux communications récupère ce qui manque ? Qu'est-ce que cela coûte ?

> **Remarque**
> Les pertes sont tirées au hasard. Si le `ping` ne perd rien, le relancer. Si la page ne s'affiche pas, cliquer sur le bouton Actualiser du navigateur.

## Défi : un réseau complet

**Temps conseillé : 15 minutes.** Le défi peut se terminer plus tard : le projet s'enregistre dans un fichier.

Fermer l'activité en cours avec la croix du bandeau, puis cliquer sur l'icône **Nouveau projet**, en haut à gauche. Si Terrier signale des modifications non enregistrées, choisir **Continuer** : le travail des activités est déjà gardé. Le plan est maintenant vide, et il n'y a plus de bouton Vérifier : ce sont les tests qui montrent que le réseau fonctionne.

Construire le réseau d'un club, avec :

- un réseau **Accueil**, `192.168.10.0/24` : un switch, au moins un ordinateur relié par câble et un portable en Wi-Fi ;
- un réseau **Serveurs**, `192.168.20.0/24` : un switch, un serveur web et un serveur DNS ;
- un routeur entre les deux ;
- un site avec une page d'accueil modifiée, accessible par un nom choisi, par exemple `www.club-renard.fr`.

Tester dans cet ordre, sans passer à la suite tant qu'un test échoue :

| Test, depuis une machine de l'accueil | Résultat attendu | Fait |
|---|---|---|
| `ping` vers l'autre machine de l'accueil | Quatre réponses | |
| `ping` vers l'adresse du routeur côté accueil | Quatre réponses | |
| `ping` vers l'adresse du serveur web | Quatre réponses | |
| `host www.club-renard.fr` | L'adresse du serveur web | |
| Le nom du site dans le navigateur | La page modifiée | |

<details>
<summary>Aide : par où commencer</summary>

1. Placer et relier toutes les machines, puis régler les adresses IP. Terrier propose des adresses en `192.168.0.x` : elles sont toutes à changer.
2. Donner au routeur une adresse dans chaque réseau. Dans ses réglages, la liste des cartes réseau indique à quel switch chacune est reliée.
3. Régler la **passerelle** de toutes les machines, y compris les deux serveurs : sans elle, un serveur reçoit les demandes mais ne peut pas répondre.
4. Régler le **serveur DNS** des machines de l'accueil.
5. En mode simulation, installer les logiciels avec « Installation de logiciels » : ligne de commande et navigateur à l'accueil, serveur web et éditeur de textes sur l'un des serveurs, serveur DNS sur l'autre. Penser à démarrer les deux serveurs. La page d'accueil, `/webserver/index.html`, s'ouvre dans l'éditeur une fois le serveur web démarré.

</details>

<details>
<summary>Aide : un test échoue</summary>

- « Destination inaccessible » : il manque une passerelle sur la machine d'où part le `ping`.
- « Timeout! » : le paquet part, mais aucune réponse ne revient. Vérifier les câbles, l'adresse de la machine visée et sa passerelle.
- « Nom d'hôte non résolu » : vérifier le serveur DNS indiqué dans les réglages, l'enregistrement du nom, et que le serveur DNS est démarré.
- La page affiche un délai dépassé ou une connexion refusée : le serveur web n'est pas démarré.

</details>

### Rendre le travail

1. Cliquer sur **Enregistrer** (Ctrl+S) et nommer le fichier `reseau-club.terrier`.
2. Passer en mode **Documentation** et cliquer sur **Exporter comme image** pour obtenir le plan du réseau.
3. Déposer les deux fichiers et les réponses aux questions à l'endroit indiqué en classe.

## À retenir

> **À retenir**
> - Dans un **réseau local**, un switch relie les machines. Elles communiquent directement si leurs adresses IP appartiennent au même réseau.
> - Un **routeur** relie des réseaux différents. Chaque machine lui confie, par sa **passerelle**, les paquets destinés à un autre réseau.
> - Un **paquet** garde les mêmes adresses IP du départ à l'arrivée. Chaque routeur choisit la suite du chemin.
> - Le **DNS** traduit un nom en adresse IP. Si le site change de serveur, seul l'annuaire est modifié.
> - Les données sont découpées en segments. **TCP** renvoie ceux qui se perdent : tout arrive, mais sans garantie de durée.
> - Les paquets sont les mêmes par câble ou en Wi-Fi : Internet ne dépend pas du support physique.

## Pour aller plus loin

Ces activités de Terrier prolongent le TP, de la plus simple à la plus longue :

- « Le même réseau » : trouver pourquoi deux machines reliées ne communiquent pas ;
- « Relier deux réseaux » : ajouter soi-même le routeur entre deux salles ;
- « Lire les messages du ping » : réparer un réseau qui a trois erreurs de réglage ;
- « Publier une page web » : transformer un simple ordinateur en serveur web, avec deux pages reliées par un lien.

Autre piste, sans serveur central : dans l'onglet **Tutoriel** du panneau Apprendre, la fiche « Gnutella (pair à pair) » montre des machines qui s'échangent des fichiers directement. En quoi est-ce différent du modèle client-serveur du site web ?

Les activités de **Première** montrent la suite : distribuer les adresses automatiquement (DHCP), filtrer un service avec un pare-feu, écrire les tables de routage.
