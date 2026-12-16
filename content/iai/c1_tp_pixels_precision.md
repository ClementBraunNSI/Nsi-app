---
title: "TP : pixels et précision d'une image"
description: "Numériser une même image avec plus ou moins de pixels et de bits par couleur, comparer fidélité et poids, puis modifier des pixels en Python."
level: iai
chapter: "1 · Coder le monde"
icon: "image"
prerequisites: []
audience: apercu
---

Le renard de la tanière a envoyé un selfie. Plus l'image contient de pixels et de nuances, plus elle ressemble au renard… et plus elle pèse lourd. Ce TP cherche le bon compromis.

À la fin du TP, il faut savoir :

- calculer la définition et le poids non compressé d'une image ;
- coder une couleur en RVB sur trois octets ;
- relier la précision d'une numérisation à sa **fidélité** et à la **quantité de données** produite ;
- distinguer compression avec perte et sans perte.

## Partie 1 : de 8 × 8 à 4 × 4 pixels (sans ordinateur)

Reprendre la tête de renard du [TP sur les messages secrets](/cours/iai/c1_tp_messages_secrets) :

```
10000001
11000011
11111111
10111101
11111111
01111110
00111100
00011000
```

Pour passer à 4 × 4 pixels, chaque carré de 2 × 2 pixels devient un seul pixel, selon la règle : **si au moins 2 des 4 pixels sont foncés, le nouveau pixel est foncé**.

1. Construire l'image de 4 × 4 pixels et écrire ses 4 lignes de bits.
2. Qu'est-ce qui a disparu ? Reconnaît-on encore un renard ?
3. Combien de bits occupe chaque version ? Par combien la taille a-t-elle été divisée ?
4. À partir de l'image de 4 × 4 pixels, peut-on retrouver celle de 8 × 8 ? Pourquoi ?

<details>
<summary>Vérifier ses réponses</summary>

1. `1001`, `1111`, `1111`, `0110`.
2. Les yeux ont disparu : chacun tombait dans un carré qui comptait 3 pixels foncés. Les oreilles et la forme de la tête restent.
3. 64 bits, puis 16 bits : la taille est divisée par 4, comme le nombre de pixels.
4. Non. Plusieurs images de 8 × 8 donnent la même image de 4 × 4 : l'information perdue ne peut pas être reconstituée.

</details>

## Partie 2 : une photo à plusieurs précisions

Le widget numérise une photo de 1 024 × 559 pixels. Il laisse choisir le nombre de pixels en largeur (la hauteur suit) et le codage de la couleur de chaque pixel. Le poids affiché est celui de l'image **non compressée** : nombre de pixels × bits par pixel.

<Numerisation />

1. Avec le codage **RVB 24 bits**, compléter le tableau.

| Pixels en largeur | Définition | Nombre de pixels | Poids non compressé | Renard reconnaissable ? | Texte du foulard lisible ? |
|---|---|---|---|---|---|
| 16 | | | | | |
| 64 | | | | | |
| 256 | | | | | |
| 1 024 | | | | | |

2. Quand le nombre de pixels en largeur est multiplié par 4, par combien le poids est-il multiplié ? Pourquoi ?
3. Fixer la largeur à **256 pixels** et essayer les six codages de la couleur. Noter le poids de chacun.
4. Quel codage divise le poids par 2 sans différence visible ? Lequel fait perdre le plus de fidélité ?
5. Pour une icône de 64 pixels de large affichée sur un téléphone, quel réglage semble suffisant ? Et pour imprimer la photo en affiche ?

<details>
<summary>Vérifier ses réponses</summary>

1. 16 × 9 = 144 pixels, 432 octets. 64 × 35 = 2 240 pixels, 6,7 ko. 256 × 140 = 35 840 pixels, 107,5 ko. 1 024 × 559 = 572 416 pixels, 1,7 Mo. Le renard se reconnaît dès 64 pixels environ ; le texte du foulard reste illisible à 256 pixels et ne se lit qu'à partir de 512 pixels.
2. Par 16 : la largeur et la hauteur sont toutes deux multipliées par 4, donc le nombre de pixels par 4 × 4 = 16.
3. RVB 24 bits : 107,5 ko ; 12 bits : 53,8 ko ; 6 bits : 26,9 ko ; 3 bits : 13,4 ko ; gris 8 bits : 35,8 ko ; noir et blanc 1 bit : 4,5 ko.
4. Le RVB 12 bits reste presque identique pour moitié moins de données. Le noir et blanc sur 1 bit est le plus léger, mais le renard devient une tache et le ciel se confond avec le sable.
5. Il n'y a pas une seule bonne réponse : la précision utile dépend de l'usage. Au-delà de ce que l'œil distingue à l'écran, des pixels en plus coûtent de la place sans rien apporter.

</details>

## Partie 3 : coder une couleur en RVB

Chaque pixel couleur est codé par trois octets : rouge, vert, bleu, de 0 à 255.

<PixelManipulator />

1. Trouver les trois valeurs qui donnent le jaune, puis un orange proche du pelage du renard.
2. Une image secrète de 3 × 1 pixels est codée ainsi, de gauche à droite : `(0, 85, 164)`, `(255, 255, 255)`, `(239, 65, 53)`. Reproduire les trois couleurs avec le mélangeur. Que représente l'image ?
3. Combien d'octets occupe cette image ? Combien en occuperait-elle en noir et blanc sur 1 bit par pixel, et que deviendrait-elle ?

<details>
<summary>Vérifier ses réponses</summary>

1. Jaune : (255, 255, 0). Un orange renard : autour de (200, 90, 30).
2. Bleu, blanc, rouge : le drapeau français.
3. 3 pixels × 3 octets = 9 octets. En noir et blanc : 3 bits, mais le drapeau ne se reconnaît plus.

</details>

## Partie 4 : la compression

Une photo de 4 000 × 3 000 pixels pèse 36 Mo non compressée, mais le téléphone l'enregistre en 3 à 5 Mo. Le widget compare trois façons d'enregistrer une même image.

<ImageCompression />

1. Classer les trois formats du plus lourd au plus léger.
2. Lequel redonne exactement les pixels d'origine ? Lequel fait disparaître des détails pour toujours ?
3. Pour enregistrer une capture d'écran contenant du texte, quel format choisir ? Pour envoyer une photo de vacances ?

<details>
<summary>Vérifier ses réponses</summary>

1. BMP (non compressé), puis PNG, puis JPEG.
2. Le PNG compresse **sans perte** : la décompression redonne exactement les pixels. Le JPEG compresse **avec perte** : les détails supprimés ne reviennent pas.
3. Le PNG pour la capture d'écran : les défauts du JPEG se voient autour des lettres. Le JPEG pour la photo : la perte passe inaperçue et le fichier est bien plus léger.

</details>

## Partie 5 : modifier des pixels en Python

Dans les programmes ci-dessous, une image est une liste de lignes, et chaque ligne une liste de pixels `(rouge, vert, bleu)`.

### Définition et poids

<PythonPlayground initialCode={"image = [\n    [(200, 90, 30), (200, 90, 30), (255, 255, 255)],\n    [(20, 20, 20), (200, 90, 30), (255, 255, 255)],\n]\nhauteur = len(image)\nlargeur = len(image[0])\nprint('Définition :', largeur, 'x', hauteur)\nprint('Poids :', largeur * hauteur * 3, 'octets')"} height="220px" />

1. **Prédire** les deux lignes affichées, puis exécuter.
2. **Ajouter** une troisième ligne de trois pixels à l'image et vérifier que le poids augmente de 9 octets.

### Appliquer un filtre

Un filtre applique le même calcul à chaque pixel. Le négatif remplace chaque composante `c` par `255 - c`.

<PythonPlayground initialCode={"image = [\n    [(200, 90, 30), (200, 90, 30), (255, 255, 255)],\n    [(20, 20, 20), (200, 90, 30), (255, 255, 255)],\n]\nfor ligne in image:\n    nouvelle = []\n    for (r, v, b) in ligne:\n        nouvelle.append((255 - r, 255 - v, 255 - b))\n    print(nouvelle)"} height="240px" />

1. **Prédire** le premier pixel affiché, puis exécuter.
2. **Modifier** le programme pour passer l'image en niveaux de gris : chaque pixel devient `(g, g, g)`, où `g = (r + v + b) // 3` est la moyenne des trois composantes. Quel gris obtient-on pour le pelage `(200, 90, 30)` ?
3. **Modifier** le calcul pour supprimer toute la composante bleue de l'image. Quelle couleur prend le pixel blanc ?

<details>
<summary>Vérifier ses réponses</summary>

1. `(55, 165, 225)`.
2. Remplacer la ligne `nouvelle.append(...)` par deux lignes : `g = (r + v + b) // 3` puis `nouvelle.append((g, g, g))`. Le pelage devient `(106, 106, 106)`.
3. `nouvelle.append((r, v, 0))` : le blanc `(255, 255, 255)` devient `(255, 255, 0)`, du jaune.

</details>

## Bilan

<ReflectionInput label="Une photo du renard doit être envoyée par message à un ami. Expliquer, avec les mots précision, fidélité et quantité de données, pourquoi il n'est pas utile de l'envoyer avec la définition et le codage les plus élevés possibles." placeholder="Plus la numérisation est précise…" rows={4} />

> **À retenir**
> Une photo est une **numérisation** : chaque pixel ne retient qu'une couleur pour une petite zone du réel. Le codage est donc **approché**.
> Plus il y a de pixels (définition) et de bits par couleur, plus l'image est **fidèle**, et plus elle produit de **données**.
> Une image non compressée pèse : nombre de pixels × 3 octets en RVB. La **compression** réduit ce poids, sans perte (PNG) ou avec perte (JPEG).
