---
title: "Coder le monde"
description: "Comment un texte, une image ou un son deviennent des 0 et des 1 : codage exact, numérisation approchée, précision, volume et compression."
level: iai
chapter: "1 · Coder le monde"
icon: "book-open"
prerequisites: []
audience: apercu
---

# Coder le monde

Une photo de la cour, un message vocal envoyé à un ami, les pas comptés par une montre : pour qu'une machine puisse les conserver, les transmettre ou les traiter, il faut d'abord les transformer en **données numériques**, c'est-à-dire en suites de 0 et de 1.

Ce chapitre montre comment. Il distingue deux situations : un texte se code **exactement**, alors qu'une image ou un son pris dans le monde réel ne peut être qu'**approché**. Et plus l'approximation est fine, plus elle prend de place.

## 1. Information et donnée

> **Définition : information et donnée**
> Une **information** est ce que l'on veut conserver ou transmettre : un mot, une couleur, une température, un son.
> Une **donnée** est la représentation de cette information sous une forme qu'une machine peut enregistrer et traiter.

Un ordinateur, un téléphone ou un serveur ne manipule que des données. La température de 19 °C affichée par un thermomètre est une information ; le nombre 19 enregistré dans la mémoire du thermomètre connecté, sous forme de 0 et de 1, est une donnée.

## 2. Le bit, l'octet et les unités

> **Définition : codage**
> **Coder** une information, c'est lui associer des symboles (des chiffres, des lettres…) selon une **règle** fixée à l'avance. Le **codage binaire** n'utilise que deux symboles : 0 et 1.

Le morse est un codage : la lettre S devient « · · · ». Le code d'un casier, la couleur d'un feu tricolore en sont d'autres. Les machines utilisent le binaire parce que deux états se distinguent facilement : courant ou pas de courant, zone aimantée dans un sens ou dans l'autre, creux ou plat sur un disque.

![Manipulateur Morse en laiton sur un socle en bois](/content/iai/c1-manipulateur-morse.jpg)

*Un manipulateur Morse de la maison Breguet (musée des Arts et Métiers, Paris). Un appui court envoie un point, un appui long un trait : chaque lettre devient une suite de deux symboles. Photo : Rama, CC BY-SA 3.0 FR (Wikimedia Commons).*

> **Définition : bit et octet**
> Un **bit** (de l'anglais *binary digit*) est un chiffre binaire : il vaut 0 ou 1.
> Un **octet** est un groupe de **8 bits**, par exemple `01001110`.

Avec 1 bit, on distingue 2 cas (0 ou 1). Chaque bit ajouté **double** le nombre de cas possibles : 4 avec 2 bits, 8 avec 3 bits… et **256** avec un octet. Un octet suffit donc à coder 256 informations différentes, par exemple les nombres de 0 à 255.

| Nombre de bits | 1 | 2 | 3 | 4 | 8 (un octet) |
|---|---|---|---|---|---|
| Nombre de cas différents | 2 | 4 | 8 | 16 | 256 |

La taille des données se mesure en octets, avec des multiples **en puissances de 10** :

| Unité | Vaut | Ordre de grandeur |
|---|---|---|
| 1 ko (kilooctet) | 1 000 octets (10³) | une page de texte brut |
| 1 Mo (mégaoctet) | 1 000 ko (10⁶ octets) | une chanson compressée d'une minute |
| 1 Go (gigaoctet) | 1 000 Mo (10⁹ octets) | un film compressé d'une heure |
| 1 To (téraoctet) | 1 000 Go (10¹² octets) | un disque dur d'ordinateur |

> **Remarque**
> On rencontre aussi des unités en puissances de 2 (1 Kio = 1 024 octets), utilisées par certains systèmes d'exploitation. Ce cours s'en tient aux puissances de 10. La conversion entre binaire et décimal n'est pas au programme : une table fournie suffit.

## 3. Coder un texte : un codage exact

Pour coder un texte, on donne à chaque caractère un numéro, puis on écrit ce numéro en binaire. La règle est une **table de correspondance**, partagée par toutes les machines. La plus ancienne encore utilisée est la table **ASCII** (1963), qui code 128 caractères : lettres non accentuées, chiffres, ponctuation.

| Caractère | A | D | E | N | O | R | U | X | (espace) |
|---|---|---|---|---|---|---|---|---|---|
| Numéro | 65 | 68 | 69 | 78 | 79 | 82 | 85 | 88 | 32 |
| Octet | `01000001` | `01000100` | `01000101` | `01001110` | `01001111` | `01010010` | `01010101` | `01011000` | `00100000` |

Le mot RENARD devient ainsi six octets :

```
01010010 01000101 01001110 01000001 01010010 01000100
   R        E        N        A        R        D
```

Le décodage redonne **exactement** le texte de départ : rien n'est perdu, rien n'est approché. Un texte de 2 000 caractères occupe environ 2 000 octets, soit 2 ko.

![Téléscripteur Teletype Model 33 avec son clavier et son rouleau de papier](/content/iai/c1-teletype-asr33.jpg)

*Un téléscripteur Teletype Model 33, commercialisé en 1963, l'année de la table ASCII (Computer History Museum, Californie). Chaque touche frappée part sur la ligne sous la forme d'un code de 7 bits, et le texte reçu s'imprime sur le rouleau de papier. Photo : Arnold Reinhold, CC BY-SA 3.0 (Wikimedia Commons).*

> **Remarque : et les accents ?**
> ASCII ne connaît ni « é » ni « ç », ni les alphabets arabe, chinois ou cyrillique. La table **Unicode** numérote aujourd'hui plus de 150 000 caractères, émojis compris. Dans le codage le plus répandu (UTF-8), une lettre sans accent prend toujours un octet, un « é » en prend deux, un émoji quatre. Quand une page affiche « Ã© » à la place de « é », c'est que le texte a été décodé avec une autre table que celle qui a servi à le coder.

<Quiz question="Décoder le message 01010010 01001111 01010101 01011000 à l'aide de la table." options={["RENARD", "ROUX", "ROUE", "NOUX"]} answer={1} explanation="01010010 = R, 01001111 = O, 01010101 = U, 01011000 = X." />

## 4. Coder une image

> **Définition : pixel, définition, résolution**
> Une image numérique est un quadrillage de petits carrés de couleur uniforme, les **pixels** (de l'anglais *picture element*).
> La **définition** est le nombre de pixels de l'image, donné en largeur × hauteur : 4 000 × 3 000 pixels, soit 12 millions de pixels (12 Mpx).
> La **résolution** est le nombre de pixels par unité de longueur, à l'écran ou à l'impression, souvent en points par pouce (ppp, 1 pouce = 2,54 cm).

Une image de 1 200 × 1 800 pixels imprimée à 300 ppp mesure 4 × 6 pouces, soit environ 10 × 15 cm. Imprimée plus grande, sa résolution baisse et les pixels finissent par se voir.

### Le codage d'une couleur

Un écran fabrique chaque couleur en mélangeant trois lumières : **rouge**, **vert** et **bleu** (synthèse additive, codage **RVB**). L'intensité de chaque composante est codée sur **un octet**, de 0 (éteint) à 255 (intensité maximale).

![Sous-pixels rouges, verts et bleus d'un écran LCD vus au microscope](/content/iai/c1-sous-pixels-lcd.jpg)

*Un écran LCD vu au microscope : chaque pixel est formé de trois sous-pixels, rouge, vert et bleu, dont l'intensité varie. Vus de loin, ils se mélangent en une seule couleur. Photo : Pengo, CC BY-SA 3.0 (Wikimedia Commons), recadrée.*

| Couleur | Rouge | Vert | Bleu |
|---|---|---|---|
| Noir | 0 | 0 | 0 |
| Blanc | 255 | 255 | 255 |
| Rouge vif | 255 | 0 | 0 |
| Jaune | 255 | 255 | 0 |
| Gris moyen | 128 | 128 | 128 |
| Roux renard | 200 | 90 | 30 |

Un pixel occupe donc **3 octets**, et chaque composante peut prendre 256 valeurs : 256 × 256 × 256, soit environ 16,7 millions de couleurs.

> **Méthode : estimer la taille d'une image non compressée**
> Taille = nombre de pixels × nombre d'octets par pixel.
> Pour une photo de 4 000 × 3 000 pixels en RVB : 12 000 000 × 3 = 36 000 000 octets, soit **36 Mo**.

Le widget ci-dessous numérise une même image avec plus ou moins de pixels et plus ou moins de bits par couleur.

<Numerisation />

> **Remarque**
> Le codage d'une image est-il exact ? Pour une image **dessinée** sur ordinateur, pixel par pixel, oui. Pour une **photo**, non : le monde n'est pas fait de pixels, et chaque pixel ne retient qu'une couleur moyenne de la petite zone qu'il couvre. C'est une **numérisation**.

## 5. Numériser : capteurs, échantillonnage, quantification

> **Définition : capteur**
> Un **capteur** mesure une grandeur physique (lumière, son, température, accélération) et la convertit en signal électrique.

Le capteur photo d'un téléphone contient des millions de cellules sensibles à la lumière ; le micro transforme les vibrations de l'air en tension électrique ; la montre connectée mesure ses accélérations pour compter les pas. Pour obtenir des données numériques, la mesure passe par deux étapes.

![Capteur d'image CMOS dans son boîtier](/content/iai/c1-capteur-cmos.jpg)

*Un capteur d'image CMOS. La zone colorée au centre est couverte de millions de cellules ; chacune mesure la lumière reçue en un point de l'image. Photo : Filya1, CC BY-SA 3.0 (Wikimedia Commons).*

> **Définition : échantillonnage et quantification**
> L'**échantillonnage** consiste à ne retenir la grandeur qu'en certains points : à intervalles réguliers dans le temps pour un son ou une température, sur une grille de pixels pour une image.
> La **quantification** consiste à arrondir chaque mesure à l'une des valeurs permises par le nombre de bits disponibles.

| | Image | Son | Température |
|---|---|---|---|
| Échantillonnage | nombre de pixels | nombre de mesures par seconde | une mesure toutes les … heures |
| Quantification | nombre de bits par composante | nombre de bits par mesure | au degré, au dixième de degré… |

Entre deux échantillons, l'information est perdue ; chaque arrondi s'écarte un peu de la vraie valeur. La numérisation est donc toujours une **approximation**. Plus les échantillons sont nombreux et finement quantifiés, plus elle est **fidèle**, et plus elle produit de données.

<Echantillonnage />

Avec un relevé toutes les 6 heures, l'averse orageuse de 16 h disparaît du graphique : aucune mesure ne tombe pendant la chute de température. Avec un relevé toutes les heures, elle apparaît, mais il y a six fois plus de mesures à stocker.

<Echantillonnage mode="son" />

> **À retenir : codage exact, numérisation approchée**
> Un texte se code **exactement** : le décodage redonne le texte d'origine.
> Une image ou un son captés dans le monde réel sont **numérisés** : la donnée n'est qu'une approximation, dont la précision dépend de l'échantillonnage et de la quantification.

## 6. Précision et volume : la compression

Une minute de son de qualité CD représente 44 100 mesures par seconde, sur 16 bits, pour deux voies (stéréo) : environ 10,6 Mo. Une photo de 12 Mpx non compressée pèse 36 Mo. Stocker ou transmettre ces données telles quelles coûterait trop cher en place et en temps. On les **compresse**.

> **Définition : compression**
> **Compresser** des données, c'est les recoder pour qu'elles occupent moins de place.
> - La compression est **sans perte** si la décompression redonne exactement les données d'origine : archives ZIP, images PNG, son FLAC.
> - Elle est **avec perte** si elle supprime des détails jugés peu perceptibles, qui ne pourront jamais être retrouvés : images JPEG, son MP3 ou AAC, vidéos.

| Contenu | Format | Compression | Taille typique |
|---|---|---|---|
| Photo de 12 Mpx | non compressée | aucune | 36 Mo |
| | PNG | sans perte | 15 à 20 Mo |
| | JPEG | avec perte | 3 à 5 Mo |
| 1 minute de musique | non compressée (WAV) | aucune | 10,6 Mo |
| | MP3 | avec perte | environ 1 Mo |

Un texte ou un programme se compressent **toujours sans perte** : une lettre changée suffit à changer le sens d'une phrase ou à empêcher un programme de fonctionner. Pour une photo ou une musique, une perte légère passe inaperçue, et le gain de place est bien plus grand. Comprimer plusieurs fois une image JPEG accumule les pertes : la qualité se dégrade à chaque nouvel enregistrement.

> **Remarque**
> Le fonctionnement des algorithmes de compression n'est pas au programme. Retenir seulement qu'il s'agit, comme l'échantillonnage et la quantification, d'un **choix de représentation** : on accepte de perdre de la fidélité pour gagner de la place, selon l'usage prévu.

<Quiz question="Un service de messagerie recompresse avec perte toutes les photos envoyées. Que peut-on affirmer ?" options={["La photo reçue occupe plus de place que l'originale", "Certains détails de la photo originale ne peuvent pas être retrouvés à partir de la photo reçue", "La photo reçue a exactement les mêmes pixels que l'originale", "La compression change le format en texte"]} answer={1} explanation="Une compression avec perte supprime définitivement des détails : la décompression ne les fait pas revenir." />

<Quiz question="Une image fait 1 000 × 1 000 pixels, codée en RVB sur 3 octets par pixel. Quelle est sa taille non compressée ?" options={["1 Mo", "3 Mo", "3 ko", "1 Go"]} answer={1} explanation="1 000 × 1 000 = 1 000 000 pixels ; × 3 octets = 3 000 000 octets, soit 3 Mo." />

<Quiz question="Parmi ces représentations, laquelle est exacte ?" options={["Une photo de coucher de soleil prise avec un téléphone", "Un message vocal enregistré", "Le texte d'un SMS", "Une température relevée toutes les heures"]} answer={2} explanation="Le texte est codé caractère par caractère avec une table : le décodage le redonne exactement. Les trois autres sont des numérisations d'une grandeur physique, donc des approximations." />

## À retenir

- Une machine traite des **données** : des informations représentées par des **bits** (0 ou 1), regroupés en **octets** (8 bits, 256 valeurs possibles).
- Les tailles se mesurent en **ko, Mo, Go, To**, chaque unité valant **1 000** fois la précédente.
- Un **texte** se code exactement grâce à une **table de correspondance** (ASCII, Unicode).
- Une **image** est un quadrillage de **pixels** ; sa **définition** est son nombre de pixels, sa **résolution** son nombre de pixels par unité de longueur. Une couleur se code en **RVB**, sur trois octets.
- Un **capteur** mesure une grandeur physique. La **numérisation** passe par l'**échantillonnage** et la **quantification** : c'est une **approximation**, d'autant plus fidèle et volumineuse qu'elle est précise.
- La **compression** réduit la taille des données, **sans perte** (on retrouve tout) ou **avec perte** (des détails disparaissent définitivement).

## Pour s'entraîner

- [TP : les messages secrets de la tanière](/cours/iai/c1_tp_messages_secrets) : coder et décoder un texte et une petite image, à la main puis en Python.
- [TP : pixels et précision d'une image](/cours/iai/c1_tp_pixels_precision) : définition, codage RVB, fidélité, poids et compression d'une image.
- [TP : capteurs, son et ordres de grandeur](/cours/iai/c1_tp_capteurs_son) : échantillonner une température et un son, ranger les tailles de données de ko à To.
- [Fiche d'exercices : coder le monde](/cours/iai/c1_exercices) : questions écrites et programmes Python à lire, prédire et modifier.
