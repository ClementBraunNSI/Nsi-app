---
title: "TP : le voyage d'une photo"
description: "Jouer les routeurs pour acheminer une photo jusqu'au centre de données, noter chaque copie, puis retrouver le même trajet dans des simulateurs."
level: iai
chapter: "3 · Le voyage d'une donnée"
icon: "route"
prerequisites: []
audience: apercu
---

Léa photographie le renard peint sur le mur du lycée et le publie sur un réseau social. Le fichier part de son téléphone et arrive, quelques secondes plus tard, dans un centre de données. Ce TP rejoue ce trajet à l'échelle de la classe, en notant chaque copie faite en chemin, puis le retrouve dans des simulateurs.

## Objectifs

- Retracer le parcours d'une donnée à travers les équipements : téléphone, box, routeurs, serveurs, centres de données.
- Utiliser une table de routage simple pour choisir le voisin suivant.
- Repérer et classer les copies : transit, réplication, sauvegarde.
- Produire le schéma du parcours d'une donnée, avec ses copies.

## Partie 1 : le jeu de rôle des routeurs (débranché)

### Matériel

- Une feuille A5 avec un dessin simple de renard : c'est « la photo ».
- Six bandes de papier, ou six enveloppes : ce sont les **paquets**.
- Une étiquette par table, avec le nom de l'équipement joué.
- Pour chaque routeur, une **table de routage** recopiée sur un papier.
- Un **registre des copies** par table : une feuille où noter chaque copie faite.
- Au tableau, le **registre général** tenu par deux personnes qui ne jouent pas d'équipement.

### Les rôles

Chaque table joue un équipement. Les tables sont disposées dans la salle comme sur le plan ci-dessous : deux tables reliées par un trait peuvent se passer des paquets, et seulement elles.

```text
                      ┌── R2 ──┐
 T ─── Box ─── R1 ────┤        ├──── R4 ─── CD1 ─────── CD2
                      └── R3 ──┘           (Paris)    (Francfort)
                                             │
                                             S (sauvegarde)
```

| Table | Équipement | Adresse IP |
|---|---|---|
| T | Téléphone de Léa, dans le réseau local du lycée | `192.168.1.12` |
| B | Box du lycée (réseau local et routeur) | `192.168.1.1` |
| R1 | Routeur de l'opérateur | |
| R2, R3 | Routeurs intermédiaires | |
| R4 | Routeur du point d'échange | |
| CD1 | Serveur photos dans un centre de données à Paris | `203.0.113.10` |
| CD2 | Serveur de réplique dans un centre de données à Francfort | `203.0.113.80` |
| S | Serveur de sauvegarde | `203.0.113.90` |

### Les tables de routage

Chaque routeur ne connaît que ses voisins. Sa table lui dit à qui passer un paquet selon sa destination.

| Routeur | Destination `203.0.113.…` (centres de données) | Destination `192.168.1.…` (lycée) |
|---|---|---|
| Box | R1 | T |
| R1 | R2 ; si R2 ne répond pas : R3 | Box |
| R2 | R4 | R1 |
| R3 | R4 | R1 |
| R4 | CD1 | R2 ; si R2 ne répond pas : R3 |

### Les règles

1. **Découper.** La table T découpe la photo en six bandes et écrit sur chacune : expéditeur `192.168.1.12`, destinataire `203.0.113.10`, numéro du morceau (1/6, 2/6…). Elle garde une copie de chaque paquet (une photo du papier, ou une note) **jusqu'à ce que le centre de données confirme la réception**.
2. **Transmettre.** Un routeur qui reçoit un paquet l'inscrit dans son registre (numéro du paquet, heure), lit la destination, consulte sa table et le passe au voisin indiqué. Dès que le voisin dit « reçu », il raye la ligne : sa copie est effacée.
3. **Recevoir.** CD1 remet les morceaux dans l'ordre, recolle la photo, puis renvoie un message « photo reçue » à T par le chemin inverse. T efface alors ses copies.
4. **Répliquer.** CD1 recopie la photo entière (un calque, un dessin, une photo du papier) et l'envoie à CD2.
5. **Sauvegarder.** Au signal « minuit », CD1 fait une copie datée pour S, qui la range avec la mention « à effacer dans 30 jours ».
6. **Noter.** À chaque copie créée ou effacée, le registre général au tableau est mis à jour.

| Où est la copie ? | Sorte de copie | Créée à… | Effacée à… |
|---|---|---|---|
| | | | |

### Les événements

- **Panne.** Après le passage du troisième paquet, la table R2 se lève et ne répond plus. R1 applique la seconde ligne de sa table. Observer dans quel ordre les paquets arrivent en CD1.
- **Suppression.** Une fois la photo arrivée, Léa demande sa suppression. CD1 efface sa photo et transmet la demande à CD2. S ne reçoit rien : sa copie attend son expiration. Mettre à jour le registre général.

### Questions

1. Combien de copies de la photo, ou de morceaux de la photo, ont existé au total ? Combien en reste-t-il après la demande de suppression, et où ?
2. Classer chaque ligne du registre général : copie de **transit**, **réplication** ou **sauvegarde**.
3. Pourquoi les paquets ne sont-ils pas forcément arrivés dans l'ordre en CD1 ? Qu'a-t-il fallu faire pour reconstituer la photo ?
4. Pendant la panne, quel équipement a « décidé » du nouveau chemin, et à partir de quelle information ?
5. Quelle copie protège la photo contre un incendie du centre de données de Paris ? Laquelle permet de la retrouver si Léa l'a supprimée par erreur ?

<ReflectionInput label="Réponses aux questions 1 à 5" placeholder="1. … 2. … 3. … 4. … 5. …" />

<Indices>
<Indice>

Une copie de **transit** est temporaire et liée au transport : elle disparaît dès que le paquet est passé. Les copies gardées par T jusqu'à la confirmation en font partie.

</Indice>
<Indice>

La **réplication** est la copie en CD2 (contre les pannes) ; la **sauvegarde** est la copie datée en S (pour revenir en arrière). Après la suppression, il reste au moins la copie de S, jusqu'à son expiration.

</Indice>
</Indices>

## Partie 2 : le même trajet dans les simulateurs

### Trouver l'adresse du serveur

Avant d'envoyer quoi que ce soit, le téléphone ne connaît qu'un **nom** : par exemple `photos.reseau-renard.fr`. Il doit d'abord demander l'adresse IP correspondante au **DNS**, l'annuaire d'Internet.

Dans le simulateur, saisir ce nom, lancer la résolution et suivre les serveurs interrogés.

<DnsResolver />

1. Combien de serveurs DNS sont interrogés avant d'obtenir l'adresse IP ?
2. Dans le jeu de rôle, à quel moment cette étape aurait-elle dû avoir lieu ?

### Suivre un paquet de routeur en routeur

Cliquer sur **Lancer un PING** : un petit paquet part de l'ordinateur d'Alice vers un serveur, puis une réponse revient. Lire la console sous le schéma.

<PacketTracer />

3. Quel chemin le paquet emprunte-t-il ? Pourquoi le routeur A n'envoie-t-il pas le paquet vers le routeur C ?
4. Dans la console, relever la durée totale annoncée. Quelle liaison l'aurait le plus allongée ?
5. Dans ce simulateur, quel équipement joue le rôle de R1 dans le jeu de rôle ?

<ReflectionInput label="Réponses aux questions 1 à 5 de la partie 2" />

## Partie 3 : le schéma du parcours

Dessiner, sur papier ou avec un outil de dessin, le **schéma du parcours de la photo**, de sa création à sa suppression. Il doit faire apparaître :

- les équipements traversés, avec leur rôle (appareil, routeur, serveur, centre de données) ;
- le chemin suivi par les paquets, et le chemin de secours pendant la panne ;
- chaque copie, avec sa sorte (transit, réplication, sauvegarde) et son sort après la demande de suppression ;
- les **pays** où se trouvent les centres de données CD1 et CD2.

Ce schéma sert de nouveau dans le TP suivant, pour déterminer à quel droit sont soumises les données.

## Pour aller plus loin (hors programme)

Dans le jeu de rôle, chaque paquet porte des inscriptions ajoutées à son contenu : expéditeur, destinataire, numéro. Dans un vrai réseau, chaque protocole ajoute ainsi sa propre « enveloppe » autour du message. Le simulateur ci-dessous montre ces enveloppes successives. Le détail des couches n'est pas exigible : il suffit de retenir que les protocoles (TCP, IP…) ajoutent chacun des informations utiles au transport.

<EncapsulationVisualizer />
