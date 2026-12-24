---
title: "Fiche d'exercices : le voyage d'une donnée"
description: "Cycle de vie, équipements, protocoles, copies, droit applicable et ordres de grandeur : questions écrites et deux programmes Python à compléter ou à modifier."
level: iai
chapter: "3 · Le voyage d'une donnée"
icon: "route"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Moyen**. La plupart demandent une réponse écrite ; deux d'entre eux partent d'un programme Python déjà écrit, à lire, compléter ou modifier.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne une réponse rédigée, à ne lire qu'après avoir cherché.
Pour les exercices Python, les noms de variables servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="iai-c3-exercices" courseTitle="Le voyage d'une donnée">

<ExerciseSection id="iai-c3-1-1" label="1.1 [Introduction] - Le cycle de vie d'un message vocal" type="lecture">
<Enonce>
### Le cycle de vie d'un message vocal

Les étapes suivantes décrivent la vie d'un message vocal envoyé à un ami. Elles sont dans le désordre.

- A. Le message est effacé du téléphone de l'ami, puis des serveurs de la messagerie.
- B. Le micro du téléphone enregistre la voix, qui est numérisée.
- C. L'ami écoute le message.
- D. Le message est envoyé, découpé en paquets, vers les serveurs de la messagerie.
- E. Le fichier est enregistré dans la mémoire du téléphone.
- F. L'ami transfère le message à sa sœur.
- G. La messagerie garde le message plusieurs mois sur ses serveurs.

1. Remettre les étapes dans l'ordre du cycle de vie.
2. Nommer chaque étape : création, stockage, transmission, utilisation, partage, conservation, suppression.
3. Après l'étape A, le message a-t-il complètement disparu ? Justifier à l'aide de l'étape F.

<PostIt>

- cycle de vie : toutes les étapes par lesquelles passe une donnée
- stockage : la donnée est enregistrée sur un support
- transmission : la donnée circule d'une machine à une autre
- partager une donnée, c'est en créer une copie

</PostIt>

<Indices>
<Indice>

Le cycle commence toujours par la **création** de la donnée et se termine par sa **suppression**.

</Indice>
<Indice>

Ordre : B, E, D, C, F, G, A.

</Indice>
<Indice>

Réponse rédigée : B création, E stockage, D transmission, C utilisation, F partage, G conservation, A suppression. Le message n'a pas forcément disparu : la sœur en a reçu une copie au moment du transfert, et la demande de suppression ne l'atteint pas.

</Indice>
</Indices>

<Correction>

1. B, E, D, C, F, G, A.
2. B création ; E stockage ; D transmission ; C utilisation ; F partage ; G conservation ; A suppression.
3. Non : le transfert de l'étape F a créé une copie sur le téléphone de la sœur, et peut-être sur les serveurs de la messagerie. L'effacement chez l'ami ne la supprime pas.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c3-1-2" label="1.2 [Introduction] - Qui fait quoi ?" type="lecture">
<Enonce>
### Qui fait quoi ?

Associer chaque équipement à son rôle dans le voyage d'une photo.

| Équipement | Rôle |
|---|---|
| 1. Téléphone | a. Relie les réseaux entre eux et choisit le voisin à qui passer chaque paquet. |
| 2. Box | b. Bâtiment qui regroupe des milliers de serveurs, avec leur électricité et leur refroidissement. |
| 3. Routeur | c. Transporte l'essentiel des données d'un continent à l'autre. |
| 4. Serveur | d. Crée la photo et l'envoie : c'est le client. |
| 5. Centre de données | e. Relie les appareils de la maison entre eux et à Internet. |
| 6. Câble sous-marin | f. Ordinateur qui fonctionne en permanence et fournit un service, comme stocker des photos. |

Puis répondre : pourquoi dit-on qu'Internet est un « réseau de réseaux » ?

<PostIt>

- client : la machine qui demande un service
- serveur : la machine qui le fournit
- réseau local : les machines d'un même lieu, reliées entre elles
- paquet : un morceau de données, avec l'adresse de sa destination

</PostIt>

<Indices>
<Indice>

La box joue plusieurs rôles à la fois : elle relie le réseau local de la maison, et elle fait aussi office de routeur vers Internet.

</Indice>
<Indice>

Réponse rédigée : 1-d, 2-e, 3-a, 4-f, 5-b, 6-c. Internet relie entre eux des millions de réseaux locaux et de réseaux d'opérateurs : c'est un réseau fait d'autres réseaux.

</Indice>
</Indices>

<Correction>

1-d ; 2-e ; 3-a ; 4-f ; 5-b ; 6-c.

Internet est un réseau de réseaux parce qu'il relie entre eux des réseaux locaux (maisons, lycées, entreprises) et les réseaux des opérateurs, grâce aux routeurs.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c3-1-3" label="1.3 [Introduction] - Changer d'unité" type="lecture">
<Enonce>
### Changer d'unité

Les unités sont en puissances de 10 : 1 ko = 10³ octets, 1 Mo = 10⁶ octets, 1 Go = 10⁹ octets, 1 To = 10¹² octets, 1 Po = 10¹⁵ octets.

1. Une photo de 3 Mo : combien de ko ? combien d'octets ?
2. 2 500 Go : combien de To ?
3. 4 × 10¹⁴ octets : combien de To ?
4. Un téléphone de 128 Go : combien de photos de 3 Mo peut-il contenir, en ordre de grandeur ?
5. Ranger du plus petit au plus grand : 50 Go ; 0,2 To ; 900 Mo ; 3 × 10¹⁰ octets.

<PostIt>

- passer à l'unité au-dessus : diviser par 1 000
- passer à l'unité en dessous : multiplier par 1 000
- 10ᵃ × 10ᵇ = 10ᵃ⁺ᵇ
- ordre de grandeur : une valeur arrondie, qui suffit pour comparer

</PostIt>

<Indices>
<Indice>

Pour passer à l'unité suivante (ko vers Mo, Mo vers Go…), on divise par 1 000.

</Indice>
<Indice>

3 × 10¹⁰ octets = 30 × 10⁹ octets = 30 Go ; 0,2 To = 200 Go.

</Indice>
<Indice>

Réponse rédigée : 3 000 ko et 3 000 000 octets ; 2,5 To ; 400 To ; 128 000 Mo ÷ 3 Mo ≈ 40 000 photos ; 900 Mo, 3 × 10¹⁰ octets, 50 Go, 0,2 To.

</Indice>
</Indices>

<Correction>

1. 3 Mo = 3 000 ko = 3 × 10⁶ octets.
2. 2 500 Go = 2,5 To.
3. 4 × 10¹⁴ octets = 4 × 10² × 10¹² octets = 400 To.
4. 128 Go = 128 000 Mo ; 128 000 ÷ 3 ≈ 43 000, soit de l'ordre de 40 000 photos.
5. 900 Mo (0,9 Go) ; 3 × 10¹⁰ octets (30 Go) ; 50 Go ; 0,2 To (200 Go).

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c3-2-1" label="2.1 [Facile] - Trois sortes de copies" type="lecture">
<Enonce>
### Trois sortes de copies

Pour chaque situation, indiquer s'il s'agit d'une copie de **transit**, d'une **réplication** ou d'une **sauvegarde**.

1. Un routeur garde un paquet en mémoire le temps de le passer au routeur suivant.
2. Un service de stockage en ligne garde chaque fichier sur trois disques, dans deux centres de données différents.
3. Chaque nuit, le serveur du lycée enregistre une copie datée de tous les devoirs rendus, conservée un mois.
4. Un serveur de cache, près de chez les abonnés, garde les vidéos les plus regardées de la semaine.
5. Une application de notes permet de « revenir à la version d'hier » d'un document.
6. Un téléphone garde la photo envoyée jusqu'à ce que le serveur confirme l'avoir bien reçue.

Puis expliquer pourquoi, après une demande de suppression, les copies de la situation 3 peuvent subsister plus longtemps que celles de la situation 2.

<PostIt>

- transit : une copie temporaire, le temps du transport ou pour aller plus vite
- réplication : la même donnée à plusieurs endroits, contre les pannes
- sauvegarde : une copie datée, pour revenir en arrière

</PostIt>

<Indices>
<Indice>

Transit : temporaire, pour transporter ou accélérer. Réplication : la même donnée à plusieurs endroits, contre les pannes. Sauvegarde : une copie datée, pour revenir à une version antérieure.

</Indice>
<Indice>

Réponse rédigée : 1 transit, 2 réplication, 3 sauvegarde, 4 transit, 5 sauvegarde, 6 transit. Une sauvegarde est conservée pendant une durée fixée : elle n'est effacée qu'à son expiration, alors que les répliques sont effacées en même temps que l'original.

</Indice>
</Indices>

<Correction>

1. Transit. 2. Réplication. 3. Sauvegarde. 4. Transit (cache). 5. Sauvegarde (version antérieure). 6. Transit.

Les répliques suivent l'original : quand il est supprimé, elles le sont aussi, après un court délai. Une sauvegarde est une photographie du passé, conservée pendant une durée fixée pour pouvoir revenir en arrière ; elle n'est effacée qu'à son expiration.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c3-2-2" label="2.2 [Facile] - Le bon protocole" type="lecture">
<Enonce>
### Le bon protocole

Pour chaque situation, nommer le protocole en jeu : **IP**, **TCP**, **DNS**, **HTTP** ou **HTTPS**.

1. Le navigateur traduit `www.exemple.fr` en `93.184.215.14`.
2. Un paquet porte l'adresse de son expéditeur et celle de son destinataire, et passe de routeur en routeur.
3. Un paquet de la photo s'est perdu en chemin : il est redemandé, puis tous les paquets sont remis dans l'ordre.
4. Sur le Wi-Fi d'une gare, un mot de passe saisi sur un site traverse le réseau sans pouvoir être lu par un intermédiaire.
5. Le navigateur demande l'image `renard.png` à un serveur, qui la lui envoie.

<PostIt>

- protocole : des règles communes pour communiquer
- IP : adresser et acheminer les paquets
- TCP : vérifier que tout est arrivé, dans l'ordre
- DNS : trouver l'adresse IP d'un nom
- HTTP : demander et envoyer des pages ; HTTPS : la même chose, chiffrée

</PostIt>

<Indices>
<Indice>

Le DNS est l'annuaire ; IP adresse et achemine ; TCP vérifie que tout est arrivé ; HTTP demande et envoie des ressources ; HTTPS fait de même en chiffrant.

</Indice>
<Indice>

Réponse rédigée : 1 DNS, 2 IP, 3 TCP, 4 HTTPS, 5 HTTP (ou HTTPS si l'échange est chiffré).

</Indice>
</Indices>

<Correction>

1. DNS. 2. IP. 3. TCP. 4. HTTPS. 5. HTTP (HTTPS si l'échange est chiffré).

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c3-2-3" label="2.3 [Facile] - Le temps d'envoi d'une photo" type="python">
<Enonce>
### Le temps d'envoi d'une photo

Le programme chargé dans l'éditeur calcule le temps nécessaire pour envoyer une photo, connaissant sa taille et le débit de la connexion. Une ligne est incomplète : `temps_s = ...`.

1. **Lire** le programme. Pourquoi la taille est-elle multipliée par 8 ?
2. **Compléter** la ligne `temps_s = ...` pour calculer le temps d'envoi en secondes, à partir de `taille_mbit` et de `debit_mbit_s`.
3. **Prédire** ce qu'affiche le programme, puis l'exécuter pour vérifier.
4. Sans modifier le programme, prédire le temps pour une vidéo de 300 Mo avec le même débit.

<PostIt>

- 1 octet = 8 bits
- débit en Mbit/s : mégabits envoyés chaque seconde
- temps = quantité ÷ débit
- `/` : division

</PostIt>

<Indices>
<Indice>

Le débit s'exprime en **bits** par seconde, alors que la taille d'un fichier s'exprime en **octets** : il faut d'abord convertir les octets en bits.

</Indice>
<Indice>

Si 100 Mbit partent chaque seconde, 24 Mbit partent en 24 ÷ 100 seconde.

</Indice>
<Indice>

```text
temps_s ← taille_mbit ÷ debit_mbit_s
AFFICHER temps_s
```

</Indice>
</Indices>

<Correction>

```python
taille_mo = 3            # taille de la photo, en Mo
debit_mbit_s = 100       # débit de la connexion, en Mbit/s

taille_mbit = taille_mo * 8
temps_s = taille_mbit / debit_mbit_s
print("Temps d'envoi :", temps_s, "s")
```

Le programme affiche `Temps d'envoi : 0.24 s`. Pour 300 Mo : 2 400 Mbit ÷ 100 = 24 secondes.

</Correction>
</Enonce>
<CodeDepart>

```python
taille_mo = 3            # taille de la photo, en Mo
debit_mbit_s = 100       # débit de la connexion, en Mbit/s

taille_mbit = taille_mo * 8
temps_s = ...
print("Temps d'envoi :", temps_s, "s")
```

</CodeDepart>
<Verification>

```python
assert taille_mo == 3 and debit_mbit_s == 100, "Garder les valeurs de départ : 3 Mo et 100 Mbit/s."
assert isinstance(temps_s, (int, float)), "temps_s doit être un nombre, calculé à partir de taille_mbit et debit_mbit_s."
assert abs(temps_s - 0.24) < 1e-9, "Pour 3 Mo à 100 Mbit/s, le temps attendu est 0,24 s (24 Mbit ÷ 100 Mbit/s)."
assert "0.24" in SORTIE, "Le programme doit afficher le temps calculé."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c3-3-1" label="3.1 [Moyen] - Quel droit s'applique ?" type="lecture">
<Enonce>
### Quel droit s'applique ?

Les deux applications suivantes sont imaginaires.

- **Quiz'Renard**, application de révisions, est éditée par une entreprise française. Ses données sont hébergées dans un centre de données en Virginie, aux États-Unis, loué à une entreprise américaine.
- **Patte Blanche**, messagerie, est éditée par une entreprise américaine. Les messages de ses utilisateurs européens sont hébergés à Amsterdam, aux Pays-Bas.

1. Pour chaque application, citer les deux critères qui décident du droit applicable, et ce qu'ils valent ici.
2. Pour chacune, quels droits peuvent s'appliquer aux données d'un utilisateur vivant en France ?
3. Un établissement scolaire souhaite que les données de ses élèves ne dépendent que du droit européen. Quelle condition doit remplir l'application choisie ? Aucune des deux ne la remplit : pourquoi ?

<Indices>
<Indice>

Les deux critères : le **pays d'hébergement** (où sont les machines) et l'**organisation** qui contrôle les données (et le pays dont elle relève). Le RGPD s'applique aux données des personnes qui se trouvent dans l'Union européenne.

</Indice>
<Indice>

Pour Quiz'Renard, deux organisations sont en jeu : l'éditeur français et l'entreprise américaine qui loue les machines.

</Indice>
<Indice>

Réponse rédigée pour Patte Blanche : hébergement aux Pays-Bas, donc dans l'Union européenne, avec le RGPD ; entreprise américaine, donc soumise au droit américain, qui permet aux autorités des États-Unis de lui demander ces données même stockées en Europe. Deux droits s'appliquent.

</Indice>
</Indices>

<Correction>

1. Quiz'Renard : hébergement aux États-Unis ; organisation française, qui loue des machines à une entreprise américaine. Patte Blanche : hébergement aux Pays-Bas (Union européenne) ; organisation américaine.
2. Quiz'Renard : droit français et européen (RGPD) pour l'éditeur et ses utilisateurs ; droit américain pour les machines et pour l'entreprise qui les loue. Patte Blanche : RGPD (hébergement et utilisateurs dans l'Union européenne) et droit américain (organisation américaine, qui peut être obligée de fournir ces données).
3. Il faut que les données soient hébergées dans l'Union européenne **et** que toutes les organisations qui les contrôlent relèvent du droit européen. Quiz'Renard héberge ses données aux États-Unis ; Patte Blanche est une entreprise américaine.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c3-3-2" label="3.2 [Moyen] - Le message éphémère" type="lecture">
<Enonce>
### Le message éphémère

Une application promet : « Les photos envoyées disparaissent 10 secondes après avoir été vues. » Nora envoie une photo à Malik.

1. Lister au moins cinq copies de la photo qui peuvent exister pendant son voyage, en précisant pour chacune où elle se trouve et sa sorte (transit, réplication, sauvegarde, ou copie faite par une personne).
2. Après les 10 secondes, lesquelles l'application peut-elle effacer ? Lesquelles lui échappent ?
3. Rédiger en trois ou quatre phrases une réponse argumentée à la question : « un message éphémère disparaît-il vraiment ? »

<Indices>
<Indice>

Suivre la photo : téléphone de Nora, réseau, serveurs de l'application, téléphone de Malik. Puis se demander ce que Malik peut faire pendant les 10 secondes.

</Indice>
<Indice>

Copies possibles : l'original dans le téléphone de Nora, les paquets dans les routeurs, la copie sur le serveur en attendant la livraison, ses répliques éventuelles, la copie affichée sur le téléphone de Malik, une capture d'écran ou une photo de l'écran prise avec un autre appareil.

</Indice>
<Indice>

Réponse rédigée : le message disparaît de l'écran, mais pas forcément de partout. L'application peut effacer les copies qu'elle contrôle (sur ses serveurs et dans son application). Elle ne contrôle ni l'original dans le téléphone de Nora, ni une capture d'écran, ni une photo de l'écran prise avec un autre appareil. « Éphémère » décrit donc l'affichage, pas l'existence de la donnée.

</Indice>
</Indices>

<Correction>

1. Original dans la galerie de Nora (d'origine) ; paquets dans les routeurs (transit) ; copie sur le serveur de l'application jusqu'à la livraison (transit), éventuellement répliquée (réplication) ; copie dans la mémoire du téléphone de Malik (transit) ; capture d'écran ou photo de l'écran (copie faite par une personne) ; éventuelle sauvegarde des serveurs (sauvegarde).
2. L'application peut effacer la copie affichée chez Malik et celles de ses serveurs, y compris, avec un délai, répliques et sauvegardes. Elle ne peut rien contre l'original de Nora, une capture d'écran ou une photo prise avec un autre appareil.
3. Le message disparaît de l'écran, pas forcément de partout. Chaque étape du voyage crée des copies ; l'application n'efface que celles qu'elle contrôle. Une capture d'écran, ou une photo de l'écran prise avec un autre téléphone, échappe à tout contrôle. Il faut donc envoyer un message éphémère comme s'il pouvait être conservé.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c3-3-3" label="3.3 [Moyen] - Remplir un disque" type="python">
<Enonce>
### Remplir un disque

Le programme chargé dans l'éditeur estime le volume des messages texte stockés chaque jour par une messagerie très utilisée, puis compte en combien de jours un disque serait rempli.

```python
messages_par_jour = 10**10    # 10 milliards de messages
taille_octets = 100           # taille d'un message texte
exemplaires = 3               # réplication

volume_jour_go = messages_par_jour * taille_octets * exemplaires / 10**9
print("Volume par jour :", volume_jour_go, "Go")

disque_go = 10 * 1000         # un disque de 10 To
jours = 0
stocke = 0
while stocke < disque_go:
    stocke = stocke + volume_jour_go
    jours = jours + 1
print("Disque plein en", jours, "jours")
```

1. **Prédire** les deux lignes affichées, en suivant les valeurs de `stocke` et de `jours` à chaque tour de boucle.
2. **Exécuter** pour vérifier.
3. **Modifier** les hypothèses : la messagerie ne garde plus que **2 exemplaires**, et le disque fait **20 To**. Prédire d'abord le nouveau nombre de jours, puis modifier les deux lignes concernées et exécuter.

<PostIt>

- 1 Go = 10**9 octets ; 1 To = 1 000 Go
- `10**10` : 10 puissance 10
- `while condition:` répète tant que la condition est vraie
- l'**état** : les valeurs des variables à un instant donné

</PostIt>

<Indices>
<Indice>

Volume par jour : 10¹⁰ × 100 × 3 = 3 × 10¹² octets, soit 3 000 Go.

</Indice>
<Indice>

Tableau d'état : après le 1er tour, `stocke` vaut 3 000 et `jours` vaut 1 ; puis 6 000 et 2 ; puis 9 000 et 3 ; puis 12 000 et 4. La condition `12000 < 10000` est fausse : la boucle s'arrête, 4 jours.

</Indice>
<Indice>

```text
exemplaires ← 2
disque_go ← 20 × 1000
(le reste ne change pas : 2 000 Go par jour, 10 tours de boucle)
```

</Indice>
</Indices>

<Correction>

```python
messages_par_jour = 10**10    # 10 milliards de messages
taille_octets = 100           # taille d'un message texte
exemplaires = 2               # réplication

volume_jour_go = messages_par_jour * taille_octets * exemplaires / 10**9
print("Volume par jour :", volume_jour_go, "Go")

disque_go = 20 * 1000         # un disque de 20 To
jours = 0
stocke = 0
while stocke < disque_go:
    stocke = stocke + volume_jour_go
    jours = jours + 1
print("Disque plein en", jours, "jours")
```

Le programme de départ affiche `Volume par jour : 3000.0 Go` puis `Disque plein en 4 jours`. Après modification : `2000.0 Go` et `10 jours`.

</Correction>
</Enonce>
<CodeDepart>

```python
messages_par_jour = 10**10    # 10 milliards de messages
taille_octets = 100           # taille d'un message texte
exemplaires = 3               # réplication

volume_jour_go = messages_par_jour * taille_octets * exemplaires / 10**9
print("Volume par jour :", volume_jour_go, "Go")

disque_go = 10 * 1000         # un disque de 10 To
jours = 0
stocke = 0
while stocke < disque_go:
    stocke = stocke + volume_jour_go
    jours = jours + 1
print("Disque plein en", jours, "jours")
```

</CodeDepart>
<Verification>

```python
assert exemplaires == 2, "La messagerie garde maintenant 2 exemplaires."
assert disque_go == 20000, "Le disque fait maintenant 20 To, soit 20 000 Go."
assert messages_par_jour == 10**10 and taille_octets == 100, "Les autres hypothèses ne changent pas."
assert volume_jour_go == 2000, "Avec 2 exemplaires, le volume par jour est de 2 000 Go."
assert jours == 10, "Avec 2 000 Go par jour, un disque de 20 000 Go est plein en 10 jours."
assert "10 jours" in SORTIE, "Le programme doit afficher le nombre de jours."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
