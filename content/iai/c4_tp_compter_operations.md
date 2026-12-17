---
title: "TP : Compter les opérations"
description: "Retrouver une carte dans un paquet mélangé puis trié, faire compter ses tours de boucle à un programme, et voir comment le travail grandit avec la taille des données."
level: iai
chapter: "4 · Algorithmes et programmes"
icon: "gauge"
prerequisites: []
audience: apercu
---

# <Icone nom="gauge" /> TP : Compter les opérations

Deux algorithmes peuvent résoudre le même problème avec des quantités de travail très différentes. Ce TP mesure ce travail en **comptant les opérations**, puis observe comment ce nombre évolue quand la **taille des données** augmente.

> **Objectif**
> Décrire comment le nombre d'opérations d'un algorithme fourni évolue quand la taille des données augmente : il peut grandir comme les données, beaucoup plus lentement, ou beaucoup plus vite.

## <Icone nom="search" /> 1. Retrouver une carte

**Matériel** : par binôme, 32 cartes numérotées de 1 à 32 (cartons découpés, ou cartes d'un jeu dont on note la valeur).

Une personne choisit un numéro et l'annonce ; l'autre cherche la carte. On compte les **cartes retournées**.

### Paquet mélangé

Mélanger 8 cartes et les poser en ligne, face cachée. Retourner les cartes une par une, de gauche à droite, jusqu'à trouver le numéro annoncé. Recommencer plusieurs fois, puis avec 16 et 32 cartes.

### Paquet trié

Poser les 8 cartes **dans l'ordre**, face cachée. Retourner la carte du milieu : si c'est la bonne, c'est fini ; sinon, le numéro annoncé est soit avant, soit après, et la moitié des cartes est écartée. Recommencer au milieu de ce qui reste. Recommencer plusieurs fois, puis avec 16 et 32 cartes.

### Relevé

Pour chaque cas, noter le **pire cas** : le plus grand nombre de cartes qu'il a fallu retourner (ou qu'il pourrait falloir retourner).

| Nombre de cartes | 8 | 16 | 32 |
|---|---|---|---|
| Paquet mélangé (pire cas) | | | |
| Paquet trié (pire cas) | | | |

1. Quand le nombre de cartes **double**, que devient le pire cas avec le paquet mélangé ? Avec le paquet trié ?
2. **Prédire** le pire cas pour 64 cartes, puis pour 1 000 000 de cartes, dans les deux situations.

<details>
<summary>Réponses</summary>

| Nombre de cartes | 8 | 16 | 32 | 64 | 1 000 000 |
|---|---|---|---|---|---|
| Paquet mélangé (pire cas) | 8 | 16 | 32 | 64 | 1 000 000 |
| Paquet trié (pire cas) | 4 | 5 | 6 | 7 | 20 |

Avec le paquet mélangé, il faut parfois retourner toutes les cartes : quand le nombre de cartes double, le travail double. Avec le paquet trié, chaque carte retournée élimine la moitié de celles qui restent : quand le nombre de cartes double, il ne faut qu'**une** carte de plus. Cette méthode s'appelle la recherche par **dichotomie**.

</details>

La course ci-dessous compare les deux méthodes sur une liste triée de 15 nombres. La lancer plusieurs fois et comparer les nombres d'étapes.

<LinearVsBinarySearch />

## <Icone nom="refresh-cw" /> 2. Un programme qui compte ses tours

Chaque programme ci-dessous compte ses tours de boucle pour une liste de `taille` éléments. Pour chacun : **prédire** le nombre de tours pour `taille = 10`, exécuter pour vérifier, puis remplacer `10` par `100` et par `1000`, en prédisant à chaque fois avant d'exécuter.

### Programme A : parcourir tous les éléments

<PythonPlayground initialCode={"taille = 10\ntours = 0\nfor i in range(taille):\n    tours = tours + 1\nprint(taille, 'éléments :', tours, 'tours')"} height="170px" />

### Programme B : couper en deux tant que c'est possible

`//` est la division entière : `25 // 2` vaut `12`.

<PythonPlayground initialCode={"taille = 10\ntours = 0\nreste = taille\nwhile reste > 1:\n    reste = reste // 2\n    tours = tours + 1\nprint(taille, 'éléments :', tours, 'tours')"} height="200px" />

### Programme C : comparer chaque élément à tous les autres

Pour **chaque** tour de la boucle extérieure, la boucle intérieure fait tous ses tours.

<PythonPlayground initialCode={"taille = 10\ntours = 0\nfor i in range(taille):\n    for j in range(i + 1, taille):\n        tours = tours + 1\nprint(taille, 'éléments :', tours, 'tours')"} height="200px" />

### Relevé

| `taille` | 10 | 100 | 1 000 |
|---|---|---|---|
| Programme A | | | |
| Programme B | | | |
| Programme C | | | |

1. Quand `taille` est multipliée par 10, par combien le nombre de tours est-il multiplié pour le programme A ? Pour le programme C ? De combien augmente-t-il pour le programme B ?
2. Lequel de ces programmes correspond au paquet mélangé de la partie 1 ? Lequel au paquet trié ?
3. Sur une feuille, placer les trois nombres de tours en fonction de la taille (10, 100, 1 000), un graphique par programme, et comparer les allures.

<details>
<summary>Réponses</summary>

| `taille` | 10 | 100 | 1 000 |
|---|---|---|---|
| Programme A | 10 | 100 | 1 000 |
| Programme B | 3 | 6 | 9 |
| Programme C | 45 | 4 950 | 499 500 |

Programme A : multiplié par 10, comme la taille. Programme C : multiplié par environ 100. Programme B : seulement 3 tours de plus. Le programme A fait le travail du paquet mélangé (regarder tous les éléments), le programme B celui du paquet trié (couper en deux à chaque étape).

</details>

## <Icone nom="zap" /> 3. Ordres de grandeur

Un ordinateur personnel exécute de l'ordre d'**un milliard** (10⁹) d'opérations simples par seconde. Le programme C, appliqué aux utilisateurs d'un réseau social pour comparer chaque compte à tous les autres, fait environ n × n ÷ 2 comparaisons pour n comptes.

| Nombre de comptes | Comparaisons (environ) | Durée à 10⁹ comparaisons par seconde |
|---|---|---|
| 1 000 | 500 000 | |
| 1 000 000 | 500 milliards (5 × 10¹¹) | |
| 1 milliard (10⁹) | 5 × 10¹⁷ | |

Compléter la dernière colonne (une année dure environ 31,5 millions de secondes, soit 3,15 × 10⁷ s).

<details>
<summary>Réponses</summary>

- 1 000 comptes : 0,0005 seconde.
- 1 000 000 de comptes : 500 secondes, soit environ 8 minutes.
- 1 milliard de comptes : 5 × 10⁸ secondes, soit environ **16 ans**.

Le même programme, presque instantané pour une classe, devient impossible à utiliser à l'échelle d'un grand réseau social. Les plateformes doivent donc choisir des algorithmes dont le travail grandit beaucoup moins vite, ou mobiliser énormément de machines, et donc d'énergie (chapitre 9).

</details>

## <Icone nom="trophy" /> 4. Pour aller plus loin : trier

Le tri à bulles compare deux valeurs voisines et les échange si elles sont dans le désordre ; il recommence passage après passage. Lancer le tri ci-dessous et observer les comparaisons (en orange).

<AlgorithmRace />

Pour 9 valeurs, le premier passage fait 8 comparaisons, le deuxième 7, et ainsi de suite jusqu'à 1 : 8 + 7 + … + 1 = 36 comparaisons.

<Quiz question="Le programme C, avec taille = 9, compte aussi 36 tours. Pour trier 90 valeurs, le tri à bulles fait donc environ…" options={["2 fois plus de comparaisons qu'avec 9 valeurs", "10 fois plus de comparaisons qu'avec 9 valeurs", "100 fois plus de comparaisons qu'avec 9 valeurs", "autant de comparaisons qu'avec 9 valeurs"]} answer={2} explanation="Le tri à bulles fait autant de comparaisons que le programme C : 9 × 8 ÷ 2 = 36 pour 9 valeurs, 90 × 89 ÷ 2 = 4 005 pour 90 valeurs, soit environ 100 fois plus pour 10 fois plus de valeurs." />

<ReflectionInput label="En deux ou trois phrases : comment le nombre d'opérations évolue-t-il avec la taille des données, pour les trois programmes de la partie 2 ?" placeholder="Programme A : … ; programme B : … ; programme C : …" rows={4} />

---

Retour au [cours du chapitre](/cours/iai/c4_cours_algorithmes_programmes) ou entraînement avec la [fiche d'exercices](/cours/iai/c4_exercices).
