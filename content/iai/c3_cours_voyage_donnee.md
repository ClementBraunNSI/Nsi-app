---
title: "Le voyage d'une donnée"
description: "Suivre une photo de sa création à sa suppression : réseaux, centres de données, copies, droit applicable et ordres de grandeur."
level: iai
chapter: "3 · Le voyage d'une donnée"
icon: "book-open"
prerequisites: []
audience: apercu
---

Une photo prise dans la cour du lycée est publiée sur un réseau social à 18 h. Quelques secondes plus tard, elle s'affiche sur un téléphone à l'autre bout du pays. Entre les deux, elle a traversé une dizaine de machines, a été recopiée plusieurs fois et s'est installée dans un bâtiment que personne, dans la classe, n'a jamais vu.

Ce cours suit ce voyage, qui sert de fil rouge : **le voyage d'une photo**. Une question l'accompagne jusqu'au bout : un message « éphémère » disparaît-il vraiment ?

## <Icone nom="refresh-cw" /> Le cycle de vie d'une donnée

> **Définition : cycle de vie d'une donnée**
> Le **cycle de vie** d'une donnée est l'ensemble des étapes qu'elle traverse, de sa **création** à sa **suppression** : création ou collecte, stockage, transmission, utilisation, partage, conservation, puis suppression.

Pour la photo, ces étapes se suivent ainsi.

| Étape | Ce qui arrive à la photo |
|---|---|
| Création | Le capteur du téléphone produit un fichier d'environ 3 Mo. |
| Stockage | Le fichier est enregistré dans la mémoire du téléphone. |
| Transmission | Il part, découpé en paquets, vers les serveurs du réseau social. |
| Utilisation | Le réseau social la redimensionne, la compresse, en tire des vignettes. |
| Partage | Elle est envoyée à chaque personne qui l'affiche. |
| Conservation | Elle est gardée en plusieurs exemplaires, parfois pendant des années. |
| Suppression | Une demande de suppression efface certaines copies, pas forcément toutes. |

Les étapes ne se suivent pas toujours dans cet ordre, et certaines se répètent : chaque partage déclenche une nouvelle transmission. La dernière étape est la plus difficile, parce qu'il faut retrouver toutes les copies faites en chemin.

## <Icone nom="globe" /> Internet, un réseau de réseaux

> **Définition : réseau informatique**
> Un **réseau informatique** est un ensemble de machines reliées, par des câbles ou des ondes, qui s'échangent des données.

> **Définition : Internet**
> **Internet** est un **réseau de réseaux** : il relie entre eux des millions de réseaux locaux (maisons, lycées, entreprises) et les réseaux des opérateurs, à l'échelle mondiale.

Internet est né d'un projet modeste. En 1969, le réseau ARPANET relie quatre universités américaines. Dans les années 1970 et 1980, on fixe des règles communes pour que des machines très différentes puissent s'échanger des données : ces règles sont des **protocoles**. En 1991, le Web, inventé au CERN, devient une application parmi d'autres qui utilise ce réseau.

![Deux réseaux locaux, chacun avec ses ordinateurs, son switch et sa box, reliés entre eux par les deux box](/content/iai/c3-reseaux-terrier.png)

*Deux réseaux locaux, celui de la maison d'Alice et celui de la maison de Dimitri. Dans chaque maison, le switch relie les appareils entre eux ; la box relie ce réseau local aux autres réseaux. Plan réalisé avec [Terrier](/applications), le simulateur de réseau de La tanière du code.*

### Les équipements rencontrés par la photo

Un **réseau local** reste dans un même lieu : la maison, le lycée. À la maison, la **box** relie les appareils entre eux et les relie à Internet.

> **Définition : routeur**
> Un **routeur** est une machine qui relie plusieurs réseaux et choisit, pour chaque paquet de données, la machine voisine à laquelle le transmettre pour le rapprocher de sa destination.

> **Définition : serveur**
> Un **serveur** est un ordinateur qui fournit un service à d'autres machines, appelées clients : stocker des photos, envoyer une page web, distribuer des vidéos. Il fonctionne en permanence et n'a souvent ni écran ni clavier.

> **Définition : centre de données**
> Un **centre de données** (*data center*) est un bâtiment qui regroupe des milliers, parfois des centaines de milliers de serveurs, avec leur alimentation électrique, leur refroidissement et leurs liaisons au réseau.

Quand la photo est publiée, le téléphone est le **client** : il envoie une requête. Le **serveur** du réseau social, dans un centre de données, la reçoit et la range.

![Rangées de baies de serveurs dans un centre de données](/content/iai/c3-serveurs.jpg)

*Des baies de serveurs de la fondation Wikimedia, qui héberge Wikipédia. Chaque tiroir est un serveur, sans écran ni clavier ; un centre de données en aligne des milliers. Photo : Victor Grigas, CC BY-SA 3.0 (Wikimedia Commons).*

### Adresses, paquets, routes et débit

Ces notions ont été vues au collège ; elles servent ici à suivre la photo.

- Chaque machine connectée possède une **adresse IP**, par exemple `193.51.24.12`. Elle joue le rôle d'une adresse postale.
- La photo ne part pas d'un seul bloc : elle est découpée en **paquets** de quelques milliers d'octets. Chaque paquet porte l'adresse IP de l'expéditeur et celle du destinataire.
- Chaque routeur consulte sa **table de routage**, qui indique à quel voisin envoyer un paquet selon sa destination. Deux paquets d'une même photo peuvent prendre des chemins différents ; ils sont remis dans l'ordre à l'arrivée.
- Le **débit** est la quantité de données transmise par seconde, souvent exprimée en mégabits par seconde (Mbit/s, 1 octet = 8 bits). Avec un débit de 100 Mbit/s, une photo de 3 Mo, soit 24 Mbit, part en environ un quart de seconde.

Le simulateur ci-dessous envoie un paquet d'un ordinateur jusqu'à un serveur, en passant par plusieurs routeurs. Observer le chemin choisi quand une liaison est encombrée.

<PacketTracer />

### Des protocoles, seulement nommés

Le voyage repose sur des protocoles empilés. Il suffit de connaître leur nom et leur rôle ; leur fonctionnement détaillé n'est pas au programme.

| Protocole | Rôle |
|---|---|
| **IP** | Adresser les paquets et les acheminer de routeur en routeur. |
| **TCP** | Vérifier que tous les paquets sont arrivés, redemander ceux qui manquent, les remettre dans l'ordre. |
| **DNS** | Traduire un nom (`www.exemple.fr`) en adresse IP : c'est l'annuaire d'Internet. |
| **HTTP** | Demander une ressource (page, image) à un serveur et la recevoir. |
| **HTTPS** | La même chose, mais **chiffrée** : un intermédiaire voit passer les paquets sans pouvoir lire leur contenu. |

Pour voir l'annuaire à l'œuvre, le simulateur suivant retrouve l'adresse IP d'un nom de domaine.

<DnsResolver />

## <Icone nom="server" /> Le « nuage » est fait de machines

On parle de « nuage » (*cloud*) comme si les données flottaient dans les airs. En réalité, le nuage désigne des **ordinateurs qui appartiennent à d'autres**, rangés dans des centres de données et reliés par des câbles.

- Les **câbles** de fibre optique, sous les rues et sous les océans, transportent l'essentiel du trafic : environ 99 % des échanges entre continents passent par des câbles sous-marins, et non par des satellites.
- Les **points d'échange** sont des carrefours où les réseaux des opérateurs et des grandes entreprises se branchent les uns aux autres.
- Les **centres de données** stockent et traitent les données. Les plus grands appartiennent à quelques entreprises, et les plus grands systèmes d'IA y sont entraînés puis exécutés.

![Carte mondiale d'Internet](/content/1/geo-mercator.svg)

Le simulateur suivant envoie un fichier vers un centre de données, puis le récupère.

<CloudArchitecture />

> **Attention**
> Dans ce simulateur, l'envoi *déplace* le fichier : il disparaît du téléphone. En réalité, l'envoi le **copie** : la photo reste dans le téléphone, et une nouvelle copie existe dans le centre de données.

## <Icone nom="copy" /> Les copies d'une donnée

Une donnée numérique ne voyage pas comme une lettre : à chaque étape, elle est **recopiée**. Trois sortes de copies sont à distinguer.

> **Définition : copie de transit**
> Une **copie de transit** est une copie temporaire faite pendant le transport ou pour accélérer l'accès : un routeur garde le paquet en mémoire le temps de le renvoyer, le téléphone garde la photo jusqu'à confirmation de l'envoi, un serveur proche des utilisateurs (un **cache**) garde les photos souvent demandées.

> **Définition : réplication**
> La **réplication** consiste à garder la même donnée sur plusieurs disques, souvent dans plusieurs centres de données, pour qu'une panne ou un incendie ne la fasse pas disparaître. Trois exemplaires sont fréquents.

> **Définition : sauvegarde**
> Une **sauvegarde** est une copie datée, gardée pour pouvoir revenir à une **version antérieure** après une erreur ou une attaque. Les sauvegardes sont conservées pendant une durée fixée, par exemple quelques semaines.

À ces trois sortes s'ajoutent les copies que l'application fabrique (une même photo est stockée en plusieurs tailles, du format plein écran à la vignette) et celles que font les autres personnes : capture d'écran, téléchargement, transfert à un autre groupe.

**Conséquence : une suppression est souvent incomplète.** Quand la photo est supprimée, l'exemplaire principal disparaît vite, les répliques un peu plus tard. Les sauvegardes, elles, ne sont effacées qu'à leur expiration. Quant aux captures d'écran faites par d'autres, aucune demande adressée au réseau social ne les atteint. Un message « éphémère » disparaît de l'écran, mais rien ne garantit qu'il n'en reste aucune copie.

## <Icone nom="scale" /> À quel droit obéissent les données ?

Les données sont stockées quelque part, sur des machines qui appartiennent à quelqu'un. Deux questions décident des règles qui s'appliquent.

1. **Dans quel pays sont-elles hébergées ?** Le droit du pays où se trouvent les machines s'applique à ce qui y est stocké.
2. **Quelle organisation les contrôle, et de quel pays relève-t-elle ?** Une entreprise doit respecter le droit du pays où elle a son siège, même pour des données stockées ailleurs.

Deux exemples :

- Le **RGPD** (règlement général sur la protection des données) s'applique aux données des personnes qui se trouvent dans l'Union européenne, quelle que soit l'entreprise qui les traite.
- Une loi américaine de 2018, le *Cloud Act*, permet aux autorités des États-Unis de demander à une entreprise américaine des données qu'elle contrôle, **même si elles sont stockées en Europe**.

Une même donnée peut donc dépendre de plusieurs droits à la fois. Ce site en est un exemple : d'après ses [mentions légales](/mentions-legales), les comptes et les travaux sont hébergés en Irlande, dans l'Union européenne, sur l'infrastructure d'Amazon, une entreprise américaine.

> **Définition : souveraineté numérique**
> La **souveraineté numérique** est la capacité d'un État, d'une organisation ou d'une personne à décider des règles qui s'appliquent à ses données et à ses outils numériques, et à les faire respecter.

> **Définition : dépendance**
> Il y a **dépendance** quand un service ne peut pas fonctionner sans les machines, les logiciels ou les décisions d'une organisation extérieure. Quelques entreprises concentrent aujourd'hui une grande partie des centres de données, des modèles d'IA et des plateformes : un changement de prix, de règles ou une coupure de leur part touche des millions d'utilisateurs.

## <Icone nom="ruler" /> Ordres de grandeur

Les unités sont celles du chapitre 1, en puissances de 10.

| Unité | Valeur |
|---|---|
| 1 ko (kilooctet) | 1 000 octets = 10³ octets |
| 1 Mo (mégaoctet) | 10⁶ octets |
| 1 Go (gigaoctet) | 10⁹ octets |
| 1 To (téraoctet) | 10¹² octets |
| 1 Po (pétaoctet) | 10¹⁵ octets |
| 1 Eo (exaoctet) | 10¹⁸ octets |

Quelques repères :

| Objet | Ordre de grandeur |
|---|---|
| Un SMS | 100 octets |
| Une photo de téléphone | 3 Mo |
| Une minute de vidéo en haute définition | 100 Mo |
| Un disque dur récent | 10 To |
| Un grand centre de données | des centaines de milliers de serveurs |

> **Méthode : estimer un ordre de grandeur**
> 1. Écrire les hypothèses avec leur unité (nombre d'utilisateurs, taille d'un fichier, nombre de copies).
> 2. Arrondir chaque valeur à une puissance de 10, ou à un chiffre suivi d'une puissance de 10.
> 3. Multiplier, en ajoutant les exposants.
> 4. Convertir le résultat dans l'unité la plus parlante (To, Po).
> 5. Comparer à un repère : combien de disques durs ? combien de photos par personne ?

Exemple : si 100 millions de photos (10⁸) sont publiées en un jour, chacune occupant environ 1 Mo (10⁶ octets) toutes tailles comprises, et gardée en 3 exemplaires, le réseau social stocke chaque jour 3 × 10⁸ × 10⁶ = 3 × 10¹⁴ octets, soit **300 To**. C'est l'équivalent de 30 disques durs de 10 To, chaque jour.

## <Icone nom="bookmark" /> À retenir

- Une donnée a un **cycle de vie** : création, stockage, transmission, utilisation, partage, conservation, suppression.
- **Internet** est un réseau de réseaux. Les **routeurs** acheminent les paquets jusqu'aux **serveurs**, regroupés dans des **centres de données**.
- Les protocoles (IP, TCP, DNS, HTTP, HTTPS) fixent les règles des échanges.
- Une donnée est copiée en **transit**, **répliquée** contre les pannes et **sauvegardée** pour revenir en arrière : une suppression est souvent incomplète.
- Le droit applicable dépend du **lieu d'hébergement** et de l'**organisation** qui contrôle les données. La **souveraineté numérique** est la capacité de décider de ces règles ; la **dépendance** est le fait de ne pas pouvoir s'en passer.
- Une estimation en **ordre de grandeur** part d'hypothèses écrites et arrondies.

<Quiz
  question="Un routeur garde un paquet en mémoire le temps de le transmettre au voisin suivant. De quelle sorte de copie s'agit-il ?"
  options={["Une copie de transit", "Une réplication", "Une sauvegarde"]}
  answer={0}
  explanation="La copie est temporaire et liée au transport : c'est une copie de transit. Elle est effacée dès que le paquet est transmis."
/>

<Quiz
  question="Une application d'une entreprise française stocke ses données dans un centre de données situé aux États-Unis. Quel droit peut s'appliquer à ces données ?"
  options={["Seulement le droit français", "Seulement le droit américain", "Le droit français, en raison de l'entreprise, et le droit américain, en raison du lieu d'hébergement"]}
  answer={2}
  explanation="Les deux critères comptent : l'organisation qui contrôle les données relève du droit français, les machines sont soumises au droit du pays où elles se trouvent."
/>

<Quiz
  question="Combien vaut 2 000 To ?"
  options={["2 Go", "2 Po", "2 Eo"]}
  answer={1}
  explanation="1 Po = 1 000 To, donc 2 000 To = 2 Po."
/>

## <Icone nom="arrow-right" /> Pour s'entraîner

- [TP : le voyage d'une photo](/cours/iai/c3_tp_voyage_photo) : jeu de rôle des routeurs, DNS et routage dans les simulateurs, schéma du parcours.
- [TP : copies, suppression et droit applicable](/cours/iai/c3_tp_copies_et_droit) : ce qui reste après une suppression, et à quel droit obéissent les données.
- [TP : estimer les volumes de données](/cours/iai/c3_tp_ordres_de_grandeur) : photos d'un réseau social et données d'un modèle de langue, en ordre de grandeur.
- [Fiche d'exercices : le voyage d'une donnée](/cours/iai/c3_exercices)
- [Projet : la Chasse aux Ren'Arts](/cours/iai/c3_projet_chasse_aux_renarts) : le site web de la SNT, avec quatre consignes liées au chapitre.
