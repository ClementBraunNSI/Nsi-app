---
title: "TP : capteurs, son et ordres de grandeur"
description: "Échantillonner une température et un son, observer l'effet de la quantification, puis ranger les données courantes sur l'échelle ko, Mo, Go, To."
level: iai
chapter: "1 · Coder le monde"
icon: "audio-lines"
prerequisites: []
audience: apercu
---

Un nouveau message secret arrive à la tanière, cette fois sous forme de son. Avant de le transmettre, il faut le numériser : mesurer, arrondir, compter les bits. Ce TP fait travailler l'échantillonnage et la quantification sur une température puis sur un son, et termine par une échelle des tailles de données.

À la fin du TP, il faut savoir :

- citer des capteurs et la grandeur physique que chacun mesure ;
- décrire l'effet de l'échantillonnage et de la quantification sur la fidélité et sur la quantité de données ;
- situer un SMS, un roman, une photo ou une heure de vidéo sur l'échelle ko, Mo, Go, To.

## Partie 1 : les capteurs d'un téléphone

1. En deux minutes, lister le plus possible de capteurs présents dans un téléphone.
2. Pour chacun, indiquer la grandeur physique mesurée (lumière, son, mouvement…).

<details>
<summary>Vérifier ses réponses</summary>

Micro (vibrations de l'air, donc le son), capteur photo (lumière), accéléromètre (accélérations : pas, secousses, orientation de l'écran), gyroscope (rotation), magnétomètre (champ magnétique, pour la boussole), baromètre (pression de l'air, pour l'altitude), capteur de luminosité (éclairage ambiant, pour régler l'écran), capteur de proximité (présence de l'oreille pendant un appel), lecteur d'empreinte. Le récepteur GPS ne mesure pas une grandeur autour du téléphone : il capte des signaux de satellites, à partir desquels la position est calculée.

</details>

## Partie 2 : relever une température

Un capteur relève la température extérieure pendant une journée. Les mesures faites toutes les heures sont les suivantes (en °C) :

| Heure | 0 h | 1 h | 2 h | 3 h | 4 h | 5 h | 6 h | 7 h | 8 h | 9 h | 10 h | 11 h | 12 h |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Température | 9,5 | 8,7 | 8,2 | 8,0 | 8,2 | 8,7 | 9,5 | 10,5 | 11,7 | 13,0 | 14,3 | 15,5 | 16,5 |

| Heure | 13 h | 14 h | 15 h | 16 h | 17 h | 18 h | 19 h | 20 h | 21 h | 22 h | 23 h | 24 h |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Température | 17,3 | 17,8 | 16,5 | 10,8 | 15,9 | 16,5 | 15,5 | 14,3 | 13,0 | 11,7 | 10,5 | 9,5 |

**Sans ordinateur**

1. Sur papier millimétré, placer les 25 points et les relier : l'heure en abscisse, la température en ordonnée.
2. Sur le même graphique, d'une autre couleur, tracer la courbe obtenue si le capteur n'avait mesuré que **toutes les 6 heures** (0 h, 6 h, 12 h, 18 h, 24 h).
3. Que s'est-il passé vers 16 h ? Ce fait apparaît-il sur la deuxième courbe ?
4. Quelle température maximale lit-on sur chaque courbe ?

**Avec le widget**

<Echantillonnage />

5. Essayer une mesure toutes les 1, 2, 3, 6 et 12 heures. À partir de quel intervalle l'averse de 16 h disparaît-elle ? Pourquoi un relevé toutes les 3 heures la manque-t-il, alors qu'il compte 8 mesures par jour ?
6. Avec une mesure par heure, comparer une valeur arrondie au dixième de degré, au degré, puis à 5 °C. Que deviennent la courbe et le nombre de bits par mesure ?
7. Compléter le tableau avec les valeurs du widget.

| Réglage | Mesures par jour | Bits par mesure | Données par an | Averse visible ? |
|---|---|---|---|---|
| toutes les heures, à 0,1 °C | | | | |
| toutes les 6 h, à 0,1 °C | | | | |
| toutes les heures, à 5 °C | | | | |

<details>
<summary>Vérifier ses réponses</summary>

3. Une averse orageuse a fait chuter la température de 17,8 °C à 10,8 °C pendant une heure environ. Avec un relevé toutes les 6 heures, aucune mesure ne tombe pendant l'averse : elle n'apparaît pas.
4. 17,8 °C avec les relevés horaires, 16,5 °C avec les relevés toutes les 6 heures : le vrai maximum est manqué.
5. L'averse disparaît dès 3 heures : les mesures tombent à 15 h et 18 h, juste avant et juste après. Ce qui compte n'est pas seulement le nombre de mesures, mais leur écart par rapport à la durée des événements à observer.
6. À 5 °C près, la courbe devient un escalier grossier, mais chaque mesure demande moins de bits (4 au lieu de 10).
7. Toutes les heures à 0,1 °C : 24 mesures, 10 bits, 11 ko par an, averse visible. Toutes les 6 h : 4 mesures, 10 bits, 1,8 ko, averse invisible. Toutes les heures à 5 °C : 24 mesures, 4 bits, 4,4 ko, averse visible mais mal mesurée.

</details>

**En Python**

La liste `temperatures` contient les 25 relevés horaires : `temperatures[16]` est la température à 16 h.

<PythonPlayground initialCode={"temperatures = [9.5, 8.7, 8.2, 8.0, 8.2, 8.7, 9.5, 10.5, 11.7, 13.0, 14.3, 15.5, 16.5,\n                17.3, 17.8, 16.5, 10.8, 15.9, 16.5, 15.5, 14.3, 13.0, 11.7, 10.5, 9.5]\npas = 6\nreleves = []\nfor heure in range(0, 25, pas):\n    releves.append(temperatures[heure])\nprint(releves)\nprint('Mesures :', len(releves), '- minimum :', min(releves), '- maximum :', max(releves))"} height="240px" />

8. **Prédire** les deux lignes affichées, puis exécuter.
9. **Modifier** la valeur de `pas` : 1, 2, 3, 4, puis 6. Pour quelles valeurs la chute de 16 h (la valeur 10.8) apparaît-elle dans `releves` ? Le nombre de mesures suffit-il à expliquer le résultat ?

<PythonPlayground initialCode={"releves = [9.5, 8.2, 8.2, 9.5, 11.7, 14.3, 16.5, 17.8, 10.8, 16.5, 14.3, 11.7]\nprecision = 5\nfor t in releves:\n    print(t, '->', round(t / precision) * precision)"} height="180px" />

10. Ce programme **quantifie** les relevés faits toutes les 2 heures : chaque valeur est arrondie au multiple de 5 le plus proche. **Prédire** les quatre premières lignes affichées, puis exécuter.
11. **Modifier** `precision` pour arrondir à 2 °C près. Combien de valeurs différentes obtient-on dans chaque cas ?

<details>
<summary>Vérifier ses réponses</summary>

8. `[9.5, 9.5, 16.5, 16.5, 9.5]`, puis 5 mesures, minimum 9.5, maximum 16.5.
9. La chute apparaît avec `pas = 1`, `2` et `4`, pas avec `3` ni `6`. Avec `pas = 3`, il y a pourtant 9 mesures, plus qu'avec `pas = 4` (7 mesures) : ce qui compte aussi, c'est que l'une des heures relevées tombe pendant l'averse.
10. `9.5 -> 10`, `8.2 -> 10`, `8.2 -> 10`, `9.5 -> 10`. Sur l'ensemble, il ne reste que trois valeurs différentes : 10, 15 et 20. L'averse (10.8 → 10) ne se distingue plus du petit matin.
11. À 2 °C près : 10, 8, 8, 10, 12, 14, 16, 18, 10, 16, 14, 12, soit six valeurs différentes au lieu de trois. Une quantification plus fine distingue plus de valeurs, donc demande plus de bits par mesure.

</details>

## Partie 3 : numériser un son

Un micro mesure les variations de pression de l'air. Le widget montre 5 millisecondes d'un son et laisse choisir le nombre de mesures par seconde (échantillonnage) et le nombre de bits par mesure (quantification). Il permet aussi d'**écouter** le résultat : régler le volume avant de cliquer.

<Echantillonnage mode="son" />

1. Écouter le son de référence, puis le son numérisé avec **2 000 mesures par seconde et 2 bits**. Décrire la différence.
2. Garder 16 bits et diminuer le nombre de mesures par seconde. Que devient le son ? Garder 44 100 mesures par seconde et diminuer le nombre de bits. Que devient-il ?
3. Compléter le tableau.

| Mesures par seconde | Bits par mesure | Une minute de son | Qualité à l'écoute |
|---|---|---|---|
| 2 000 | 2 | | |
| 8 000 | 8 | | |
| 16 000 | 16 | | |
| 44 100 | 16 | | |

4. Le dernier réglage est celui d'un CD, qui enregistre en plus deux voies (stéréo). Quelle est la taille d'une minute de musique sur un CD ?
5. **Test à l'écoute.** Un même extrait musical est diffusé en classe en trois qualités, sans dire laquelle est laquelle. Voter pour celle qui semble la meilleure, puis comparer avec les réglages réels.

<details>
<summary>Vérifier ses réponses</summary>

1. Le son numérisé est grésillant et déformé : la courbe reconstituée en escalier s'éloigne beaucoup de la courbe réelle.
2. Avec trop peu de mesures par seconde, le son devient sourd et faux : les variations rapides passent entre deux mesures. Avec trop peu de bits, un souffle et un grésillement apparaissent : chaque mesure est arrondie trop grossièrement.
3. 2 000 et 2 bits : 30 ko ; 8 000 et 8 bits : 480 ko ; 16 000 et 16 bits : 1,9 Mo ; 44 100 et 16 bits : 5,3 Mo.
4. Deux voies : 2 × 5,3 Mo, soit environ 10,6 Mo par minute.
5. Au-delà d'une certaine qualité, l'oreille ne fait plus la différence, alors que la taille continue d'augmenter.

</details>

<details>
<summary>Pour aller plus loin : s'enregistrer en deux qualités</summary>

Avec le logiciel libre Audacity ou le dictaphone d'un téléphone, enregistrer la même phrase de 10 secondes deux fois : une fois en qualité maximale (par exemple 44 100 Hz, 16 bits, format WAV), une fois en qualité minimale (8 000 Hz, format compressé). Comparer la taille des deux fichiers et le rendu à l'écoute.

</details>

## Partie 4 : l'échelle des ordres de grandeur

Rappel : 1 ko = 1 000 octets, 1 Mo = 1 000 ko, 1 Go = 1 000 Mo, 1 To = 1 000 Go.

1. **Sans calculer**, classer ces données de la plus petite à la plus grande : une heure de vidéo HD regardée en ligne, un SMS, un roman de 300 pages, une photo prise avec un téléphone, la mémoire d'un téléphone de 128 Go, une chanson MP3 de 3 minutes, un disque dur de 2 To.
2. **Estimer** chaque taille à l'aide des hypothèses suivantes, puis vérifier le classement.

| Donnée | Hypothèse | Taille estimée |
|---|---|---|
| SMS | 160 caractères, 1 octet par caractère | |
| Roman | 300 pages de 1 500 caractères | |
| Photo de téléphone | 12 Mpx en RVB, puis compression JPEG qui divise la taille par 10 | |
| Chanson MP3 de 3 minutes | environ 1 Mo par minute | |
| Heure de vidéo HD en ligne | environ 2 Go | |

3. Placer chaque donnée sur une échelle graduée ko, Mo, Go, To, où chaque graduation vaut **1 000 fois** la précédente.
4. Combien de romans tiendraient dans la mémoire d'un téléphone de 128 Go ? Combien d'heures de vidéo HD ?

Le programme ci-dessous calcule la taille d'une heure de vidéo **non compressée** : une suite d'images, 25 par seconde.

<PythonPlayground initialCode={"largeur = 1920\nhauteur = 1080\nimages_par_seconde = 25\noctets_par_image = largeur * hauteur * 3\noctets_par_heure = octets_par_image * images_par_seconde * 3600\nprint('Une image :', octets_par_image / 1000000, 'Mo')\nprint('Une heure :', octets_par_heure / 1000000000, 'Go')"} height="200px" />

5. **Exécuter** le programme. Par combien la compression divise-t-elle la taille d'une heure de vidéo HD regardée en ligne (environ 2 Go) ?
6. **Modifier** le programme pour une vidéo 4K (3 840 × 2 160 pixels). Dans quelle unité faut-il alors exprimer le résultat ?

<details>
<summary>Vérifier ses réponses</summary>

2. SMS : 160 octets. Roman : 450 000 octets, soit 450 ko. Photo : 12 000 000 × 3 = 36 Mo, puis environ 3,6 Mo. Chanson : environ 3 Mo. Vidéo : environ 2 Go.
3. Du plus petit au plus grand : SMS (octets), roman (ko), photo et chanson (Mo), vidéo et mémoire du téléphone (Go), disque dur (To).
4. 128 Go ÷ 450 ko = 128 000 000 000 ÷ 450 000, soit environ 284 000 romans. 128 ÷ 2 = 64 heures de vidéo.
5. Environ 6,2 Mo par image et 560 Go par heure : la compression divise la taille par 280 environ. Sans compression, regarder des vidéos en ligne serait impossible.
6. 4 fois plus de pixels : environ 2 240 Go, soit 2,24 To par heure.

</details>

## Bilan

<ReflectionInput label="Un capteur de température doit fonctionner un an sur une petite batterie et envoyer peu de données. Proposer un réglage (intervalle entre deux mesures, précision) et expliquer ce qu'il fait gagner et ce qu'il fait perdre." placeholder="Une mesure toutes les…" rows={4} />

> **À retenir**
> Un **capteur** mesure une grandeur physique. La numériser demande deux choix : l'**échantillonnage** (combien de mesures) et la **quantification** (avec quelle précision chaque mesure est arrondie).
> Ce qui se passe entre deux mesures est perdu ; chaque arrondi s'écarte de la vraie valeur. La numérisation est une **approximation**.
> Plus de mesures et plus de bits rendent la numérisation plus **fidèle**, mais produisent plus de **données**. La **compression** rend ces volumes transportables.
