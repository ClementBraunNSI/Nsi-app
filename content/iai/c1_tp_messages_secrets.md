---
title: "TP : les messages secrets de la tanière"
description: "Coder et décoder un texte et une petite image en 0 et en 1 avec une règle donnée, à la main puis en Python."
level: iai
chapter: "1 · Coder le monde"
icon: "lock"
prerequisites: []
audience: apercu
---

Des messages circulent entre les terriers de la tanière, écrits uniquement avec des 0 et des 1. Pour les lire, il faut connaître la **règle de codage**. Ce TP fait travailler le codage d'un texte et d'une petite image : coder, décoder, compter les bits, puis faire faire le travail par un programme Python.

À la fin du TP, il faut savoir :

- représenter un texte ou une image en noir et blanc par des 0 et des 1 selon une règle donnée ;
- compter le nombre de bits et d'octets d'un message ;
- expliquer pourquoi ce codage est **exact**.

## Partie 1 : décoder un message

Les messages de la tanière utilisent la table ASCII, réduite aux lettres majuscules et à l'espace. Chaque caractère occupe un octet.

| Car. | Octet | Car. | Octet | Car. | Octet |
|---|---|---|---|---|---|
| A | `01000001` | J | `01001010` | S | `01010011` |
| B | `01000010` | K | `01001011` | T | `01010100` |
| C | `01000011` | L | `01001100` | U | `01010101` |
| D | `01000100` | M | `01001101` | V | `01010110` |
| E | `01000101` | N | `01001110` | W | `01010111` |
| F | `01000110` | O | `01001111` | X | `01011000` |
| G | `01000111` | P | `01010000` | Y | `01011001` |
| H | `01001000` | Q | `01010001` | Z | `01011010` |
| I | `01001001` | R | `01010010` | (espace) | `00100000` |

Message intercepté :

```
01010100 01000101 01010010 01010010 01001001 01000101
01010010 00100000 01001110 01001111 01010010 01000100
```

1. Décoder le message.
2. Combien d'octets contient-il ? Combien de bits ?
3. Les trois premiers bits sont les mêmes pour toutes les lettres. Lesquels ? Pourquoi cela n'empêche-t-il pas de distinguer les 26 lettres ?

<details>
<summary>Vérifier ses réponses</summary>

1. TERRIER NORD.
2. 12 caractères (l'espace compte), donc 12 octets, soit 12 × 8 = 96 bits.
3. Toutes les lettres commencent par `010`. Il reste 5 bits pour les distinguer, soit 32 cas possibles : assez pour 26 lettres.

</details>

## Partie 2 : coder, puis changer de règle

1. Coder son prénom en majuscules, sans accent, avec la table de la partie 1. Combien d'octets occupe-t-il ?
2. **Bracelet de perles** (par binôme, sans ordinateur). Une perle claire vaut 0, une perle foncée vaut 1. Choisir un mot de 3 à 5 lettres, le dessiner (ou l'enfiler) sous forme de perles, 8 perles par lettre, sans espace entre les lettres. Échanger les bracelets : chacun décode celui de l'autre.
3. Les trois premières perles de chaque lettre sont toujours claire, foncée, claire. Une règle plus courte ne garde que les **5 dernières** : A = `00001`, B = `00010`… Z = `11010`. Combien de perles faut-il alors pour le mot choisi ?
4. Un bracelet codé avec la règle à 5 perles est donné à un binôme qui ne connaît que la règle à 8 perles. Que se passe-t-il ? Qu'est-ce qui doit être partagé entre celui qui code et celui qui décode ?

<details>
<summary>Vérifier ses réponses</summary>

3. Un mot de 4 lettres demande 4 × 5 = 20 perles au lieu de 32.
4. Le décodage donne n'importe quoi : les perles sont découpées en groupes de 8 au lieu de 5. Le message n'a de sens que si les deux côtés utilisent **la même règle**. Une suite de bits seule ne dit pas ce qu'elle représente.

</details>

## Partie 3 : une image secrète

Une image peut se coder de la même façon. Dans une image en noir et blanc, chaque pixel vaut 1 bit : 1 pour un pixel foncé, 0 pour un pixel clair. Voici une image de 8 × 8 pixels, ligne par ligne, de haut en bas :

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

1. Sur une grille de 8 × 8 carreaux, colorier les cases qui valent 1. Que représente l'image ?
2. Combien de bits occupe cette image ? Combien d'octets ?
3. Reproduire l'image dans la grille ci-dessous, puis vérifier que les 0 et les 1 affichés correspondent au message. Le widget affiche aussi un code hexadécimal, qui n'est pas à connaître.

<BinaryPixelArt />

4. Dessiner une autre image de 8 × 8 pixels, recopier ses 8 lignes de bits et les donner à un voisin, qui doit la reconstituer sans voir le dessin.

<details>
<summary>Vérifier ses réponses</summary>

1. Une tête de renard : deux oreilles en haut, les yeux sur la quatrième ligne, le museau en bas.
2. 64 pixels × 1 bit = 64 bits, soit 8 octets.

</details>

## Partie 4 : faire coder et décoder par Python

Python connaît la table des caractères : `ord('A')` donne le numéro de la lettre A (65), et `chr(65)` donne la lettre qui porte ce numéro. `format(65, '08b')` écrit ce numéro sous forme d'un octet.

### Coder un texte

<PythonPlayground initialCode={"message = 'RENARD'\nfor lettre in message:\n    numero = ord(lettre)\n    print(lettre, numero, format(numero, '08b'))\nprint(len(message), 'octets')"} height="220px" />

1. **Prédire** la première ligne affichée, à l'aide de la table, puis exécuter pour vérifier.
2. **Modifier** le programme pour coder le prénom choisi à la partie 2. Comparer avec le codage fait à la main.
3. Remplacer `'RENARD'` par `'renard'`. Les octets sont-ils les mêmes ? Que faut-il en conclure sur la table ?

### Décoder un message

<PythonPlayground initialCode={"octets = ['01010100', '01000001', '01001110', '01001001', '01000101', '01010010', '01000101']\ntexte = ''\nfor o in octets:\n    texte = texte + chr(int(o, 2))\nprint(texte)"} height="200px" />

1. **Prédire** le mot affiché avec la table de la partie 1, puis exécuter. (`int(o, 2)` retrouve le numéro du caractère à partir de l'octet.)
2. **Modifier** la liste `octets` pour décoder le message de la partie 1.

### Afficher l'image secrète

<PythonPlayground initialCode={"image = ['10000001', '11000011', '11111111', '10111101',\n         '11111111', '01111110', '00111100', '00011000']\nfor ligne in image:\n    dessin = ''\n    for bit in ligne:\n        if bit == '1':\n            dessin = dessin + '##'\n        else:\n            dessin = dessin + '..'\n    print(dessin)"} height="280px" />

1. **Prédire** la quatrième ligne affichée, puis exécuter.
2. **Modifier** le programme pour afficher l'image en négatif : les pixels foncés deviennent clairs et inversement. Une seule ligne est à changer.
3. **Modifier** la liste `image` pour afficher l'image dessinée à la partie 3.

## Bilan

<ReflectionInput label="Le message de la partie 1 décodé par trois élèves différents donne-t-il trois fois le même texte ? Expliquer pourquoi le codage d'un texte est exact, et ce qui doit être connu pour décoder." placeholder="Le décodage donne…" rows={4} />

> **À retenir**
> Coder, c'est appliquer une **règle** connue de celui qui code et de celui qui décode. Une suite de bits n'a de sens qu'avec sa règle.
> Le codage d'un texte avec une table est **exact** : le décodage redonne le texte d'origine, caractère pour caractère.
> Une image dessinée pixel par pixel se code elle aussi exactement. Ce n'est plus le cas pour une photo, qui fait l'objet du [TP sur les pixels et la précision](/cours/iai/c1_tp_pixels_precision).
