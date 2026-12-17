---
title: "Algorithmes et programmes"
description: "Comment une machine exécute un traitement : algorithme, instructions élémentaires, programme Python, état des variables, et nombre d'opérations quand les données grandissent."
level: iai
chapter: "4 · Algorithmes et programmes"
icon: "book-open"
prerequisites: []
audience: apercu
---

# Algorithmes et programmes

Chaque fois qu'une application affiche un itinéraire, trie des photos par date ou calcule une moyenne, une machine exécute un **traitement**. Elle le fait sans rien comprendre : elle suit, une à une, des instructions écrites par des personnes. Ce chapitre montre comment ces instructions sont organisées, comment suivre leur exécution pas à pas, et pourquoi certains traitements demandent beaucoup plus de ressources que d'autres.

## 1. Un traitement transforme des données

> **Définition : traitement, données d'entrée, données de sortie**
> Un **traitement** transforme des **données d'entrée** (ce qui est fourni) en **données de sortie** (ce qui est attendu).

Avant d'écrire la moindre instruction, on formule le problème en précisant, en langage courant, l'entrée et la sortie.

| Problème | Données d'entrée | Données de sortie |
|---|---|---|
| Calculer un itinéraire | un point de départ, un point d'arrivée, la carte des routes | la suite des routes à emprunter, la durée |
| Compter les pas de la semaine | les nombres de pas des sept jours | le total |
| Trier des photos | les photos et leurs dates | les mêmes photos, de la plus ancienne à la plus récente |
| Doubler un nombre | un nombre n | le nombre 2 × n |

## 2. Algorithme et instructions élémentaires

> **Définition : algorithme, instruction élémentaire**
> Un **algorithme** est une suite finie d'**instructions** qui permet de résoudre un problème : appliqué aux données d'entrée, il produit les données de sortie.
> Une **instruction élémentaire** est une opération que la machine sait effectuer directement, sans qu'il faille la décomposer davantage.

Le mot vient du nom du savant **al-Khwârizmî**, qui écrivait à Bagdad au IXᵉ siècle des méthodes de calcul pas à pas. Une recette de cuisine ressemble à un algorithme, à une différence près : une machine n'interprète rien. « Saler à votre goût » n'a pas de sens pour elle ; chaque instruction doit être précise et ne laisser aucun choix.

![Timbre soviétique de 1983 à l'effigie d'al-Khwârizmî](/content/iai/c4-al-khwarizmi-timbre.jpg)

*Timbre soviétique de 1983, émis pour les 1 200 ans de la naissance d'al-Khwârizmî. Son visage est imaginé : aucun portrait de lui n'a été conservé. Domaine public (Wikimedia Commons).*

### La machine à compteurs

Une machine très simple suffit à le montrer. Elle a deux boîtes de jetons, **A** et **B**, et ne sait faire que **trois instructions élémentaires** :

- **ajouter** un jeton dans une boîte ;
- **retirer** un jeton d'une boîte ;
- **tester** si une boîte est vide, et aller à une ligne ou à une autre selon la réponse.

Le programme suivant double le nombre de jetons. Au départ, A contient n jetons et B est vide ; à la fin, B contient 2 × n jetons.

```
1. Si A est vide, s'arrêter ; sinon, aller à la ligne 2.
2. Retirer un jeton de A, puis aller à la ligne 3.
3. Ajouter un jeton dans B, puis aller à la ligne 4.
4. Ajouter un jeton dans B, puis aller à la ligne 1.
```

> **Définition : état**
> L'**état** de la machine (ou d'un programme) est l'ensemble des valeurs qu'il manipule à un instant donné : ici, le nombre de jetons dans A et dans B.

Pour suivre une exécution, on note l'état après chaque instruction dans un **tableau d'état**. Avec 2 jetons au départ :

| Étape | Ligne exécutée | A | B |
|---|---|---|---|
| départ | | 2 | 0 |
| 1 | 1 (A n'est pas vide) | 2 | 0 |
| 2 | 2 | 1 | 0 |
| 3 | 3 | 1 | 1 |
| 4 | 4 | 1 | 2 |
| 5 | 1 (A n'est pas vide) | 1 | 2 |
| 6 | 2 | 0 | 2 |
| 7 | 3 | 0 | 3 |
| 8 | 4 | 0 | 4 |
| 9 | 1 (A est vide : arrêt) | 0 | 4 |

Remplir d'abord le tableau à la main pour 3 jetons, puis vérifier avec la machine.

<MachineCompteurs a={3} cacherTableau />

> **Remarque**
> Ce programme n'utilise que trois instructions, et pourtant il calcule. Un processeur fonctionne sur le même principe : il ne sait faire que des opérations très simples (additionner, comparer, copier, sauter à une autre instruction), mais il en exécute des milliards par seconde.

## 3. Le programme : un algorithme écrit dans un langage

> **Définition : programme**
> Un **programme** est un algorithme écrit dans un **langage de programmation**, que la machine peut exécuter. Python est l'un de ces langages.

![Margaret Hamilton debout à côté d'une pile de listings aussi haute qu'elle](/content/iai/c4-margaret-hamilton.jpg)

*Margaret Hamilton en 1969, à côté des listings du programme de guidage des missions Apollo, écrit par son équipe du MIT. Chaque page est remplie d'instructions que l'ordinateur de bord exécute sans rien interpréter. Photo : Draper Laboratory, restaurée par Adam Cuerden, domaine public (Wikimedia Commons).*

### Variables et affectation

> **Définition : variable et affectation**
> Une **variable** est un nom associé à une valeur, rangée dans la mémoire.
> L'**affectation** donne une valeur à une variable. En Python, elle s'écrit avec `=` : `pas = 8000` range 8 000 dans la variable `pas`. Si la variable avait déjà une valeur, l'ancienne est **remplacée**.

Le signe `=` n'est pas une égalité mathématique : c'est une instruction, qui se lit de droite à gauche. `total = total + 5` signifie « calculer `total + 5` avec la valeur actuelle de `total`, puis ranger le résultat dans `total` ».

### Suivre l'état d'un programme

Comme pour la machine à compteurs, on suit l'exécution d'un programme dans un tableau d'état : une colonne par variable, une ligne par instruction exécutée.

```python
pas = 8000
objectif = 10000
manque = objectif - pas
pas = pas + 1500
manque = objectif - pas
print(manque)
```

| Instruction | `pas` | `objectif` | `manque` |
|---|---|---|---|
| `pas = 8000` | 8000 | | |
| `objectif = 10000` | 8000 | 10000 | |
| `manque = objectif - pas` | 8000 | 10000 | 2000 |
| `pas = pas + 1500` | 9500 | 10000 | 2000 |
| `manque = objectif - pas` | 9500 | 10000 | 500 |

Le programme affiche `500`. Si l'on supprime la ligne 5, `manque` garde son ancienne valeur et le programme affiche `2000` : modifier `pas` ne met pas à jour, tout seul, les variables calculées avant.

## 4. Séquence, instruction conditionnelle, boucles

Trois façons d'organiser des instructions suffisent à écrire tous les programmes.

> **Définition : séquence**
> Dans une **séquence**, les instructions sont exécutées l'une après l'autre, dans l'ordre où elles sont écrites.

> **Définition : instruction conditionnelle**
> Une **instruction conditionnelle** exécute un bloc d'instructions seulement si une **condition** est vraie, et éventuellement un autre bloc sinon. En Python : `if`, `else` (sinon) et `elif` (sinon, si).

```python
pas = 9500
if pas >= 10000:
    print("Objectif atteint")
else:
    print("Encore", 10000 - pas, "pas")
```

Le décalage vers la droite (l'**indentation**) indique quelles instructions dépendent de la condition. Ici, le programme affiche `Encore 500 pas`.

> **Définition : boucle « pour »**
> Une **boucle « pour »** (`for`) répète un bloc d'instructions un **nombre de fois connu à l'avance** : pour chaque nombre d'un intervalle, pour chaque élément d'une liste.

```python
semaine = [8000, 12000, 6500, 10000, 9500, 15000, 4000]
total = 0
for pas in semaine:
    total = total + pas
print(total)
```

La variable `pas` prend successivement chacune des sept valeurs de la liste. À chaque tour, `total` augmente de cette valeur : 0, puis 8 000, 20 000, 26 500, 36 500, 46 000, 61 000 et enfin 65 000. Le programme affiche `65000`.

> **Définition : boucle « tant que »**
> Une **boucle « tant que »** (`while`) répète un bloc d'instructions **tant qu'une condition est vraie**. Le nombre de tours n'est pas connu à l'avance : il dépend des valeurs calculées.

```python
jetons = 1
tours = 0
while jetons < 100:
    jetons = jetons * 2
    tours = tours + 1
print(tours, jetons)
```

| Tour | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| `jetons` | 1 | 2 | 4 | 8 | 16 | 32 | 64 | 128 |
| `tours` | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |

Après le septième tour, `jetons` vaut 128 : la condition `jetons < 100` devient fausse et la boucle s'arrête. Le programme affiche `7 128`. Si la condition ne devenait jamais fausse (par exemple avec `jetons = jetons * 1`), la boucle ne s'arrêterait jamais.

Prédire sur papier ce qu'affiche chaque programme, l'exécuter pour vérifier, puis le modifier : remplacer `100` par `1000`, ou `* 2` par `* 3`, et prévoir l'effet avant de relancer.

<PythonPlayground initialCode={"jetons = 1\ntours = 0\nwhile jetons < 100:\n    jetons = jetons * 2\n    tours = tours + 1\nprint(tours, jetons)"} height="220px" />

> **Méthode : prédire ce qu'affiche un programme**
> 1. Faire une colonne par variable dans un tableau d'état.
> 2. Exécuter les instructions une par une, dans l'ordre, en notant chaque nouvelle valeur.
> 3. Pour une condition, calculer si elle est vraie ou fausse avec les valeurs **actuelles**.
> 4. Pour une boucle, faire une ligne par tour, et vérifier la condition d'arrêt à chaque tour.
> 5. Noter ce que produit chaque `print`.

## 5. Combien d'opérations ?

Un même problème peut se résoudre par plusieurs algorithmes, qui ne demandent pas le même travail. Et pour un même algorithme, le travail dépend de la **quantité de données**.

### Quand le travail grandit comme les données

La machine à compteurs exécute 4 instructions par jeton de A, plus un dernier test : 4 × n + 1 instructions. Avec 10 jetons, 41 instructions ; avec 1 000 jetons, 4 001. Le travail est **proportionnel** à la taille des données : deux fois plus de jetons, deux fois plus d'instructions.

De même, chercher un nom dans une liste **non triée** demande, dans le pire des cas, de comparer le nom cherché à **tous** les noms de la liste.

### Quand il grandit beaucoup plus vite

Pour repérer les doublons dans une liste, on peut comparer chaque élément à tous les autres. Avec n éléments, cela fait n × (n − 1) ÷ 2 comparaisons : quand la liste est 10 fois plus longue, le travail est environ **100 fois** plus grand.

### Quand il grandit beaucoup plus lentement

Si la liste est **triée**, comme un dictionnaire, on peut ouvrir au milieu, regarder si le nom cherché est avant ou après, et recommencer dans la moitié qui reste. Chaque comparaison élimine la moitié des noms restants : c'est la **recherche par dichotomie**.

| Nombre de noms | Parcours de toute la liste (pire cas) | Dichotomie (pire cas) | Comparer chaque nom à tous les autres |
|---|---|---|---|
| 10 | 10 | 4 | 45 |
| 1 000 | 1 000 | 10 | environ 500 000 |
| 1 000 000 | 1 000 000 | 20 | environ 500 milliards |

<LinearVsBinarySearch />

> **À retenir**
> Le nombre d'opérations dépend de la **quantité de données** et de l'**algorithme** choisi. Quand les volumes deviennent énormes (des milliards de vidéos, d'utilisateurs ou de messages), ce choix décide de ce qui est faisable en une fraction de seconde, en plusieurs heures, ou pas du tout. C'est aussi ce qui fixe la puissance de calcul et l'énergie nécessaires (chapitre 9).

<Quiz question="Après l'exécution de x = 4 puis x = x * 3 puis x = x - 2, que vaut x ?" options={["4", "10", "12", "2"]} answer={1} explanation="x vaut 4, puis 4 × 3 = 12, puis 12 − 2 = 10." />

<Quiz question="Quelle boucle convient pour répéter une action jusqu'à ce qu'un compte dépasse 1 000, sans savoir combien de tours seront nécessaires ?" options={["Une boucle « pour » (for)", "Une boucle « tant que » (while)", "Une instruction conditionnelle (if)", "Une affectation"]} answer={1} explanation="Le nombre de tours dépend des valeurs calculées : c'est le cas de la boucle « tant que », qui s'arrête quand la condition devient fausse." />

<Quiz question="Un algorithme compare chaque élève d'un lycée à tous les autres. Le lycée passe de 500 à 1 000 élèves. Le nombre de comparaisons est environ…" options={["le même", "multiplié par 2", "multiplié par 4", "multiplié par 1 000"]} answer={2} explanation="Le nombre de comparaisons grandit comme n × (n − 1) ÷ 2 : en doublant n, on multiplie le travail par environ 2 × 2 = 4." />

## À retenir

- Un **traitement** transforme des **données d'entrée** en **données de sortie**.
- Un **algorithme** est une suite finie d'**instructions** qui résout un problème ; une machine l'exécute sans l'interpréter, à partir d'**instructions élémentaires**.
- Un **programme** est un algorithme écrit dans un langage de programmation, comme Python.
- Une **variable** associe un nom à une valeur ; l'**affectation** (`=`) remplace cette valeur. L'**état** d'un programme est l'ensemble des valeurs de ses variables à un instant donné ; un **tableau d'état** permet de le suivre.
- Les instructions s'organisent en **séquence**, en **instruction conditionnelle** (`if`, `else`) et en **boucles** : « pour » (`for`, nombre de tours connu) et « tant que » (`while`, nombre de tours inconnu).
- Le **nombre d'opérations** dépend de la taille des données et de l'algorithme : il peut grandir comme les données, beaucoup plus vite ou beaucoup plus lentement.

## Pour pratiquer

- [TP : Les machines humaines](/cours/iai/c4_tp_machines_humaines) : jouer la machine à compteurs et tenir son tableau d'état.
- [TP : Prédire, exécuter, modifier](/cours/iai/c4_tp_predire_modifier) : un programme de moyenne de notes, prédit puis modifié.
- [TP : Compter les opérations](/cours/iai/c4_tp_compter_operations) : cartes mélangées ou triées, programmes qui comptent leurs tours de boucle.
- [Fiche d'exercices : lire, prédire, modifier, compléter](/cours/iai/c4_exercices) : huit programmes à lire, prédire, modifier et compléter.
