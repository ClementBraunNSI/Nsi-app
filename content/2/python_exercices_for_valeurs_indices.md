---
title: 'Exercices : Boucles for, valeurs ou indices ?'
description: 'Parcourir une chaîne ou une liste par ses valeurs ou par ses indices, et savoir lequel choisir : fiche progressive par niveau.'
icon: "repeat"
chapter: Introduction à Python
badgeId: premiere_exercices_for_valeurs_indices
meta: 'Boucle for en Python : parcours par valeurs (for x in seq) ou par indices (for i in range(len(seq)))'
level: premiere
prerequisites:
  - python_exercices_boucles
audience: public
---

Une boucle `for` parcourt une séquence (une chaîne de caractères ou une liste) de deux façons : par ses **valeurs** ou par ses **indices**. Cette fiche sert à choisir entre les deux. Les exercices vont de **Introduction** à **Expert**, puis viennent les **mini-projets**, pour qui avance vite.
Chaque exercice propose des pistes à ouvrir une par une : la dernière donne le pseudo-code, qui reste à traduire en Python.
Les noms de variables et de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

## Rappel : deux façons de parcourir

Une séquence range ses éléments dans l'ordre, chacun à une position appelée **indice**. Le premier élément a l'indice 0 et le dernier l'indice `len(seq) - 1`. L'élément d'indice `i` se lit avec `seq[i]`.

```python
temperatures = [14, 17, 12, 19]
#  indice :      0   1   2   3
```

**Parcours par les valeurs.** À chaque tour, la variable `t` prend directement la valeur suivante :

```python
for t in temperatures:
    print(t)
```

**Parcours par les indices.** À chaque tour, la variable `i` prend l'indice suivant (0, 1, 2 puis 3), et la valeur se lit avec `temperatures[i]` :

```python
for i in range(len(temperatures)):
    print(temperatures[i])
```

Les deux boucles affichent la même chose : 14, 17, 12 puis 19. La différence est ce que la boucle connaît à chaque tour. La première ne connaît que la valeur, la seconde connaît aussi sa place dans la liste.

## Comment choisir

La question à se poser est la suivante : **le travail demandé a-t-il besoin de savoir où se trouve l'élément ?**

- Si seule la valeur compte (faire une somme, compter, chercher si une valeur est présente, construire une nouvelle liste), le parcours par les valeurs suffit. Il est plus court et plus facile à relire.
- Si la position compte, il faut les indices. C'est le cas dans quatre situations :
  - le résultat est une **position** (afficher un rang, renvoyer l'indice du plus grand) ;
  - la liste doit être **modifiée sur place** : `liste[i] = ...` écrit dans la case `i` ;
  - un élément est **comparé à son voisin** : `liste[i]` et `liste[i + 1]` ;
  - **deux séquences** sont parcourues en même temps : `noms[i]` et `notes[i]` vont ensemble.

Le deuxième cas surprend souvent. Dans `for t in temperatures`, la variable `t` contient la valeur, pas la case de la liste. L'instruction `t = t + 1` change seulement `t`, et la liste reste la même :

```python
temperatures = [14, 17, 12, 19]
for t in temperatures:
    t = t + 1
print(temperatures)  # [14, 17, 12, 19] : rien n'a changé

for i in range(len(temperatures)):
    temperatures[i] = temperatures[i] + 1
print(temperatures)  # [15, 18, 13, 20]
```

| Besoin | Parcours | Exemple |
|---|---|---|
| seule la valeur compte | `for x in seq` | somme, comptage, présence, nouvelle liste |
| connaître la position | `for i in range(len(seq))` | rang d'un élément, indice du maximum |
| modifier la liste sur place | `for i in range(len(seq))` | `seq[i] = seq[i] * 2` |
| comparer au voisin | `for i in range(len(seq) - 1)` | `seq[i] < seq[i + 1]` |
| deux séquences en parallèle | `for i in range(len(seq))` | `noms[i]` avec `notes[i]` |

En cas de doute, une vérification simple aide : si `i` ne sert qu'à lire `seq[i]`, sans être affiché, renvoyé ni utilisé pour écrire dans la liste ou lire une autre séquence, les valeurs suffisent.

<ExerciseTabs courseId="boucles-for-valeurs-indices" courseTitle="Boucles for : valeurs ou indices">

<ExerciseSection id="1nsi-forvi-1-1" label="1.1 [Introduction] - Total du panier" type="python">
<Enonce>
### Total du panier

La liste `prix` (en euros) est déjà écrite dans l'éditeur :

```python
prix = [3, 12, 7, 5]
```

Calculer dans la variable `total` la somme des prix avec une boucle `for`, puis afficher `total`.

La place d'un article dans le panier ne change rien au total : seule la valeur compte. Parcourir la liste par ses valeurs, sans `range`.

Affichage attendu :

```
27
```

<PostIt>

Parcourir les valeurs d'une liste :

```python
for x in liste:
    print(x)
```

- à chaque tour, `x` prend la valeur suivante
- pas d'indice ni de crochets : `x` est déjà la valeur
- un total commence à 0, avant la boucle

</PostIt>

<Indices>
<Indice>

Créer `total = 0` avant la boucle. À chaque tour, ajouter le prix lu à `total`.

</Indice>
<Indice>

L'affichage se fait une seule fois, après la boucle : le `print` n'est pas décalé.

</Indice>
<Indice>

```text
total ← 0
POUR CHAQUE p DE prix
    total ← total + p
AFFICHER total
```

</Indice>
</Indices>

<Correction>

```python
prix = [3, 12, 7, 5]
total = 0
for p in prix:
    total = total + p
print(total)
```

</Correction>
</Enonce>
<CodeDepart>

```python
prix = [3, 12, 7, 5]
```

</CodeDepart>
<Verification>

```python
import re
assert total == 27, "total vaut 3 + 12 + 7 + 5 = 27."
assert "sum(" not in PROGRAMME, "Calculer le total avec une boucle for, sans sum."
assert re.search(r"\bfor\b", PROGRAMME), "Utiliser une boucle for."
assert "range" not in PROGRAMME, "Seule la valeur compte : for p in prix suffit, sans range."
assert SORTIE.strip() == "27", "Afficher total, une seule fois, après la boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-1-2" label="1.2 [Introduction] - Liste numérotée" type="python">
<Enonce>
### Liste numérotée

La liste `etapes` est déjà écrite dans l'éditeur :

```python
etapes = ["ouvrir l'éditeur", "écrire le programme", "exécuter", "corriger"]
```

Afficher chaque étape précédée de son numéro, en comptant à partir de 1.

Le numéro dépend de la place de l'étape dans la liste : un parcours par les valeurs ne le connaît pas. Parcourir la liste par ses indices, avec `range(len(etapes))`.

Affichage attendu :

```
1 - ouvrir l'éditeur
2 - écrire le programme
3 - exécuter
4 - corriger
```

<PostIt>

Parcourir les indices d'une liste :

```python
for i in range(len(liste)):
    print(i, liste[i])
```

- `range(len(liste))` donne 0, 1, 2… jusqu'au dernier indice
- `liste[i]` : l'élément d'indice `i`
- les indices commencent à 0 : le numéro est `i + 1`

</PostIt>

<Indices>
<Indice>

Avec 4 étapes, `range(len(etapes))` donne 0, 1, 2 et 3. L'étape d'indice 0 porte le numéro 1.

</Indice>
<Indice>

`print(i + 1, "-", etapes[i])` affiche le numéro, le tiret, puis l'étape, séparés par des espaces.

</Indice>
<Indice>

```text
POUR i ALLANT DE 0 À longueur(etapes) - 1
    AFFICHER i + 1, "-", etapes[i]
```

</Indice>
</Indices>

<Correction>

```python
etapes = ["ouvrir l'éditeur", "écrire le programme", "exécuter", "corriger"]
for i in range(len(etapes)):
    print(i + 1, "-", etapes[i])
```

</Correction>
</Enonce>
<CodeDepart>

```python
etapes = ["ouvrir l'éditeur", "écrire le programme", "exécuter", "corriger"]
```

</CodeDepart>
<Verification>

```python
import re
lignes = SORTIE.strip().splitlines()
assert lignes == ["1 - ouvrir l'éditeur", "2 - écrire le programme", "3 - exécuter", "4 - corriger"], "Une ligne par étape : « 1 - ouvrir l'éditeur », puis « 2 - écrire le programme »…"
assert re.search(r"range\(\s*len\(", PROGRAMME), "Parcourir les indices avec range(len(etapes))."
assert PROGRAMME.count("print") == 1, "Un seul print, dans la boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-1-3" label="1.3 [Introduction] - Compter les a" type="python">
<Enonce>
### Compter les a

La variable `mot` est déjà écrite dans l'éditeur :

```python
mot = "abracadabra"
```

Compter dans la variable `nb_a` le nombre de lettres `"a"` du mot, puis afficher `nb_a`.

Pour compter, il suffit de savoir si chaque lettre est un `a`, peu importe où elle se trouve. Parcourir le mot par ses valeurs, sans `range`.

Affichage attendu :

```
5
```

<PostIt>

Parcourir les caractères d'une chaîne :

```python
for c in mot:
    print(c)
```

- une chaîne se parcourt comme une liste, caractère par caractère
- `c == "a"` vaut `True` si le caractère est un a
- un compteur commence à 0 et augmente de 1

</PostIt>

<Indices>
<Indice>

Créer `nb_a = 0` avant la boucle, puis lui ajouter 1 chaque fois que la lettre lue est un `"a"`.

</Indice>
<Indice>

```text
nb_a ← 0
POUR CHAQUE c DE mot
    SI c = "a" ALORS nb_a ← nb_a + 1
AFFICHER nb_a
```

</Indice>
</Indices>

<Correction>

```python
mot = "abracadabra"
nb_a = 0
for c in mot:
    if c == "a":
        nb_a = nb_a + 1
print(nb_a)
```

</Correction>
</Enonce>
<CodeDepart>

```python
mot = "abracadabra"
```

</CodeDepart>
<Verification>

```python
import re
assert nb_a == 5, "abracadabra contient 5 lettres a."
assert ".count(" not in PROGRAMME, "Compter avec une boucle for, sans count."
assert re.search(r"\bfor\b", PROGRAMME), "Utiliser une boucle for."
assert "range" not in PROGRAMME, "La position ne sert pas : for c in mot suffit, sans range."
assert SORTIE.strip() == "5", "Afficher nb_a après la boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-1-4" label="1.4 [Introduction] - Où sont les a ?" type="python">
<Enonce>
### Où sont les a ?

Le mot est le même qu'à l'exercice précédent :

```python
mot = "abracadabra"
```

Afficher cette fois les **indices** des lettres `"a"` du mot, un par ligne.

Un parcours `for c in mot` donne bien chaque lettre, mais pas sa place dans le mot. Parcourir le mot par ses indices.

Affichage attendu :

```
0
3
5
7
10
```

<PostIt>

Parcourir les indices d'une chaîne :

```python
for i in range(len(mot)):
    print(i, mot[i])
```

- `mot[i]` : le caractère d'indice `i`
- `range(len(mot))` : les indices, de 0 à `len(mot) - 1`
- ici, c'est `i`, la position, qui est affiché, et pas `mot[i]`

</PostIt>

<Indices>
<Indice>

Le test porte sur la lettre `mot[i]`, mais c'est l'indice `i` qui est affiché.

</Indice>
<Indice>

```text
POUR i ALLANT DE 0 À longueur(mot) - 1
    SI mot[i] = "a" ALORS AFFICHER i
```

</Indice>
</Indices>

<Correction>

```python
mot = "abracadabra"
for i in range(len(mot)):
    if mot[i] == "a":
        print(i)
```

</Correction>
</Enonce>
<CodeDepart>

```python
mot = "abracadabra"
```

</CodeDepart>
<Verification>

```python
import re
assert SORTIE.split() == ["0", "3", "5", "7", "10"], "Afficher 0, 3, 5, 7 puis 10, un indice par ligne."
assert re.search(r"range\(\s*len\(", PROGRAMME), "Parcourir les indices avec range(len(mot))."
assert ".find(" not in PROGRAMME and ".index(" not in PROGRAMME, "Trouver les positions avec la boucle, sans find ni index."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-2-1" label="2.1 [Facile] - Hausse des prix, nouvelle liste" type="python">
<Enonce>
### Hausse des prix, nouvelle liste

Écrire une fonction `avec_hausse(prix, hausse)` qui renvoie une **nouvelle** liste : chaque prix de `prix` augmenté de `hausse`, dans le même ordre. La liste `prix` n'est pas modifiée.

Exemple : `avec_hausse([10, 4, 7], 2)` renvoie `[12, 6, 9]`.

Chaque nouveau prix se calcule à partir de l'ancien seulement, et `append` place les résultats dans l'ordre : les valeurs suffisent. Parcourir `prix` sans `range`.

<PostIt>

Construire une nouvelle liste à partir d'une autre :

```python
resultat = []
for x in liste:
    resultat.append(x * 2)
return resultat
```

- `append` ajoute à la fin, donc l'ordre est conservé
- la liste de départ n'est pas touchée

</PostIt>

<Indices>
<Indice>

Commencer par une liste vide, puis y ajouter `p + hausse` pour chaque prix `p`.

</Indice>
<Indice>

```text
FONCTION avec_hausse(prix, hausse)
    resultat ← liste vide
    POUR CHAQUE p DE prix
        ajouter p + hausse à la fin de resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def avec_hausse(prix: list, hausse: int) -> list:
    resultat = []
    for p in prix:
        resultat.append(p + hausse)
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
p = [10, 4, 7]
r = avec_hausse(p, 2)
assert r == [12, 6, 9], "avec_hausse([10, 4, 7], 2) renvoie [12, 6, 9]."
assert p == [10, 4, 7] and r is not p, "La liste prix reste [10, 4, 7] : la fonction renvoie une nouvelle liste."
assert avec_hausse([5], -1) == [4], "Une hausse peut être négative."
assert avec_hausse([], 3) == [], "Liste vide : liste vide."
assert "range" not in PROGRAMME, "Les valeurs suffisent : for p in prix, sans range."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-2-2" label="2.2 [Facile] - Hausse des prix, sur place" type="python">
<Enonce>
### Hausse des prix, sur place

Le programme de caisse garde maintenant une seule liste de prix, qu'il faut mettre à jour. Écrire une fonction `appliquer_hausse(prix, hausse)` qui **modifie la liste `prix` elle-même** en augmentant chaque prix de `hausse`. Elle ne renvoie rien.

Exemple : après `appliquer_hausse(l, 2)`, la liste `l = [10, 4, 7]` devient `[12, 6, 9]`.

Le parcours par les valeurs ne convient pas ici :

```python
def appliquer_hausse(prix, hausse):
    for p in prix:
        p = p + hausse
```

Cette version ne change rien : `p = p + hausse` modifie la variable `p`, pas la case de la liste. Pour écrire dans une case, il faut connaître son indice.

<PostIt>

Modifier une liste sur place :

```python
for i in range(len(liste)):
    liste[i] = liste[i] * 2
```

- `liste[i] = ...` écrit dans la case d'indice `i`
- changer la variable `x` d'un `for x in liste` ne change pas la liste
- pas de `return` : c'est la liste reçue qui change

</PostIt>

<Indices>
<Indice>

Parcourir les indices avec `range(len(prix))`, puis remplacer `prix[i]` par `prix[i] + hausse`.

</Indice>
<Indice>

```text
FONCTION appliquer_hausse(prix, hausse)
    POUR i ALLANT DE 0 À longueur(prix) - 1
        prix[i] ← prix[i] + hausse
```

</Indice>
</Indices>

<Correction>

```python
def appliquer_hausse(prix: list, hausse: int) -> None:
    for i in range(len(prix)):
        prix[i] = prix[i] + hausse
```

</Correction>
</Enonce>
<Verification>

```python
l = [10, 4, 7]
meme = l
assert appliquer_hausse(l, 2) is None, "La fonction ne renvoie rien : elle modifie la liste."
assert l == [12, 6, 9] and meme is l, "La liste elle-même devient [12, 6, 9]."
l = [3]
appliquer_hausse(l, -3)
assert l == [0], "Une hausse peut être négative."
l = []
appliquer_hausse(l, 5)
assert l == [], "Liste vide : rien à faire."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-2-3" label="2.3 [Facile] - Rang du meilleur score" type="python">
<Enonce>
### Rang du meilleur score

Écrire une fonction `indice_max(scores)` qui renvoie l'**indice** du plus grand score de la liste `scores`, supposée non vide. En cas d'égalité, renvoyer le premier indice.

Exemple : `indice_max([12, 30, 7, 30])` renvoie `1`.

La fonction renvoie une position : parcourir la liste par ses indices. Ne pas utiliser `max` ni `index`.

<PostIt>

Retenir la position du meilleur :

- `meilleur = 0` : l'indice du plus grand score vu jusqu'ici
- comparer `scores[i]` à `scores[meilleur]`
- avec `>` (et non `>=`), le premier reste en cas d'égalité
- renvoyer `meilleur`, l'indice, après la boucle

</PostIt>

<Indices>
<Indice>

Mémoriser un indice plutôt qu'une valeur : la valeur se retrouve toujours avec `scores[meilleur]`.

</Indice>
<Indice>

```text
FONCTION indice_max(scores)
    meilleur ← 0
    POUR i ALLANT DE 1 À longueur(scores) - 1
        SI scores[i] > scores[meilleur] ALORS meilleur ← i
    RENVOYER meilleur
```

</Indice>
</Indices>

<Correction>

```python
def indice_max(scores: list) -> int:
    meilleur = 0
    for i in range(1, len(scores)):
        if scores[i] > scores[meilleur]:
            meilleur = i
    return meilleur
```

</Correction>
</Enonce>
<Verification>

```python
assert indice_max([12, 30, 7, 30]) == 1, "indice_max([12, 30, 7, 30]) renvoie 1 : le premier 30."
assert indice_max([5, 2, 1]) == 0, "Le plus grand est au début : 0."
assert indice_max([1, 2, 9]) == 2, "Le plus grand est à la fin : 2."
assert indice_max([4]) == 0, "Un seul score : indice 0."
assert indice_max([-3, -1, -2]) == 1, "Scores négatifs : 1."
assert "max(" not in PROGRAMME.replace("indice_max(", "") and ".index(" not in PROGRAMME, "Trouver la position avec la boucle, sans max ni index."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-2-4" label="2.4 [Facile] - Liste des admis" type="python">
<Enonce>
### Liste des admis

Les résultats d'un examen sont rangés dans deux listes de même longueur : `notes[i]` est la note de l'élève `prenoms[i]`.

```python
prenoms = ["Ada", "Alan", "Grace", "Linus"]
notes = [14, 8, 10, 9]
```

Écrire une fonction `admis(prenoms, notes)` qui renvoie la liste des prénoms dont la note est supérieure ou égale à 10, dans l'ordre.

Exemple : avec les listes ci-dessus, `admis(prenoms, notes)` renvoie `["Ada", "Grace"]`.

Un `for` sur les valeurs ne parcourt qu'une liste à la fois. C'est le même indice `i` qui relie un prénom à sa note : parcourir les indices.

<PostIt>

Parcourir deux listes en même temps :

```python
for i in range(len(prenoms)):
    print(prenoms[i], notes[i])
```

- même indice, même élève
- les deux listes ont la même longueur : `len(prenoms)` convient
- tester `notes[i]`, ajouter `prenoms[i]`

</PostIt>

<Indices>
<Indice>

Pour l'indice `i`, la note est `notes[i]` et le prénom correspondant est `prenoms[i]`.

</Indice>
<Indice>

```text
FONCTION admis(prenoms, notes)
    resultat ← liste vide
    POUR i ALLANT DE 0 À longueur(prenoms) - 1
        SI notes[i] ≥ 10 ALORS ajouter prenoms[i] à la fin de resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def admis(prenoms: list, notes: list) -> list:
    resultat = []
    for i in range(len(prenoms)):
        if notes[i] >= 10:
            resultat.append(prenoms[i])
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
import re
assert admis(["Ada", "Alan", "Grace", "Linus"], [14, 8, 10, 9]) == ["Ada", "Grace"], "Ada (14) et Grace (10) sont admises."
assert admis(["Bob", "Eve"], [3, 4]) == [], "Personne n'est admis : liste vide."
assert admis(["Zoé", "Yann", "Xavier"], [20, 10, 15]) == ["Zoé", "Yann", "Xavier"], "Tout le monde est admis, dans l'ordre."
assert admis([], []) == [], "Aucun élève : liste vide."
assert re.search(r"range\(\s*len\(", PROGRAMME), "Parcourir les deux listes par leurs indices, avec range(len(prenoms))."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-3-1" label="3.1 [Moyen] - Toujours plus haut" type="python">
<Enonce>
### Toujours plus haut

Écrire une fonction `croissante(liste)` qui renvoie `True` si chaque élément de la liste est supérieur ou égal au précédent, et `False` sinon. Une liste vide ou d'un seul élément est croissante.

Exemples : `croissante([1, 1, 4, 9])` renvoie `True`, `croissante([1, 3, 2, 4])` renvoie `False`.

Comparer un élément à son voisin demande deux positions, `i` et `i + 1` : parcourir les indices. Attention au dernier indice, qui n'a pas de voisin à droite.

<PostIt>

Comparer chaque élément à son voisin :

```python
for i in range(len(liste) - 1):
    if liste[i] > liste[i + 1]:
        ...
```

- `range(len(liste) - 1)` s'arrête avant le dernier indice
- `liste[i + 1]` : le voisin de droite
- `return False` dès qu'un couple ne va pas, `return True` après la boucle

</PostIt>

<Indices>
<Indice>

Avec `range(len(liste))`, le dernier tour lirait `liste[len(liste)]`, qui n'existe pas : `IndexError`.

</Indice>
<Indice>

Une seule paire mal rangée suffit pour répondre `False`. Si la boucle va jusqu'au bout, la réponse est `True`.

</Indice>
<Indice>

```text
FONCTION croissante(liste)
    POUR i ALLANT DE 0 À longueur(liste) - 2
        SI liste[i] > liste[i + 1] ALORS RENVOYER Faux
    RENVOYER Vrai
```

</Indice>
</Indices>

<Correction>

```python
def croissante(liste: list) -> bool:
    for i in range(len(liste) - 1):
        if liste[i] > liste[i + 1]:
            return False
    return True
```

</Correction>
</Enonce>
<Verification>

```python
assert croissante([1, 1, 4, 9]) is True, "[1, 1, 4, 9] est croissante (deux éléments égaux sont acceptés)."
assert croissante([1, 3, 2, 4]) is False, "[1, 3, 2, 4] n'est pas croissante : 3 > 2."
assert croissante([5, 6, 7, 1]) is False, "La dernière paire compte aussi : 7 > 1."
assert croissante([2, 1]) is False, "[2, 1] n'est pas croissante."
assert croissante([]) is True and croissante([7]) is True, "Une liste vide ou d'un seul élément est croissante."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-3-2" label="3.2 [Moyen] - Simplifier les parcours" type="python">
<Enonce>
### Simplifier les parcours

Les trois fonctions de l'éditeur sont justes, mais toutes parcourent la liste par ses indices :

- `moyenne(notes)` renvoie la moyenne d'une liste non vide ;
- `nb_au_dessus(notes, seuil)` compte les notes strictement supérieures à `seuil` ;
- `rang(notes, note)` renvoie l'indice de la première apparition de `note`, ou `-1` si elle est absente.

Pour chacune, se demander si la position sert vraiment. Réécrire avec un parcours par les valeurs celles qui n'en ont pas besoin, et garder les indices pour les autres.

<PostIt>

La question à se poser devant une boucle sur les indices :

- `i` apparaît-il ailleurs que dans `notes[i]` ?
- si non, `for note in notes` suffit : `notes[i]` devient `note`
- si `i` est renvoyé, affiché ou sert à lire une autre liste, garder les indices

</PostIt>

<Indices>
<Indice>

Dans `moyenne` et `nb_au_dessus`, `i` sert seulement à lire `notes[i]`.

</Indice>
<Indice>

`rang` renvoie `i` : la position est le résultat, elle ne peut pas disparaître.

</Indice>
<Indice>

```text
FONCTION moyenne(notes)
    total ← 0
    POUR CHAQUE note DE notes
        total ← total + note
    RENVOYER total / longueur(notes)

FONCTION nb_au_dessus(notes, seuil)
    n ← 0
    POUR CHAQUE note DE notes
        SI note > seuil ALORS n ← n + 1
    RENVOYER n

rang : inchangée
```

</Indice>
</Indices>

<Correction>

```python
def moyenne(notes: list) -> float:
    total = 0
    for note in notes:
        total = total + note
    return total / len(notes)


def nb_au_dessus(notes: list, seuil) -> int:
    n = 0
    for note in notes:
        if note > seuil:
            n = n + 1
    return n


def rang(notes: list, note) -> int:
    for i in range(len(notes)):
        if notes[i] == note:
            return i
    return -1
```

</Correction>
</Enonce>
<CodeDepart>

```python
def moyenne(notes: list) -> float:
    total = 0
    for i in range(len(notes)):
        total = total + notes[i]
    return total / len(notes)


def nb_au_dessus(notes: list, seuil) -> int:
    n = 0
    for i in range(len(notes)):
        if notes[i] > seuil:
            n = n + 1
    return n


def rang(notes: list, note) -> int:
    for i in range(len(notes)):
        if notes[i] == note:
            return i
    return -1
```

</CodeDepart>
<Verification>

```python
import ast
def utilise_range(nom):
    for f in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(f, ast.FunctionDef) and f.name == nom:
            return any(isinstance(n, ast.Call) and getattr(n.func, "id", "") == "range" for n in ast.walk(f))
    return None
assert moyenne([12, 8, 16]) == 12 and moyenne([5]) == 5, "moyenne([12, 8, 16]) vaut 12."
assert nb_au_dessus([12, 8, 16, 10], 10) == 2 and nb_au_dessus([], 10) == 0, "nb_au_dessus([12, 8, 16, 10], 10) vaut 2 (10 n'est pas strictement au-dessus)."
assert rang([12, 8, 16, 8], 8) == 1 and rang([12, 8], 20) == -1, "rang([12, 8, 16, 8], 8) vaut 1 ; une note absente donne -1."
assert utilise_range("moyenne") is False, "Dans moyenne, la position ne sert pas : parcourir les valeurs, sans range."
assert utilise_range("nb_au_dessus") is False, "Dans nb_au_dessus, la position ne sert pas : parcourir les valeurs, sans range."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-3-3" label="3.3 [Moyen] - Corriger un QCM" type="python">
<Enonce>
### Corriger un QCM

Les réponses d'un élève à un QCM et le corrigé sont deux chaînes de même longueur. Le caractère d'indice `i` est la réponse à la question numéro `i + 1`, et `"-"` signifie que l'élève n'a pas répondu.

```python
reponses = "AB-CA"
corrige = "ABDCB"
```

Écrire deux fonctions :

- `score(reponses, corrige)` renvoie le nombre de bonnes réponses ;
- `questions_ratees(reponses, corrige)` renvoie la liste des **numéros** des questions ratées (sans réponse ou fausses), dans l'ordre.

Exemple : `score("AB-CA", "ABDCB")` renvoie `3` et `questions_ratees("AB-CA", "ABDCB")` renvoie `[3, 5]`.

<PostIt>

Parcourir deux chaînes en parallèle :

```python
for i in range(len(a)):
    if a[i] == b[i]:
        ...
```

- `a[i]` et `b[i]` : les caractères à la même position
- la question d'indice `i` porte le numéro `i + 1`
- `"-"` n'est jamais égal à une lettre du corrigé : pas de cas à part

</PostIt>

<Indices>
<Indice>

Les deux fonctions comparent `reponses[i]` et `corrige[i]`. Il faut les indices, car il y a deux chaînes et, pour la seconde fonction, le numéro dépend de la position.

</Indice>
<Indice>

```text
FONCTION score(reponses, corrige)
    n ← 0
    POUR i ALLANT DE 0 À longueur(reponses) - 1
        SI reponses[i] = corrige[i] ALORS n ← n + 1
    RENVOYER n

FONCTION questions_ratees(reponses, corrige)
    ratees ← liste vide
    POUR i ALLANT DE 0 À longueur(reponses) - 1
        SI reponses[i] ≠ corrige[i] ALORS ajouter i + 1 à la fin de ratees
    RENVOYER ratees
```

</Indice>
</Indices>

<Correction>

```python
def score(reponses: str, corrige: str) -> int:
    n = 0
    for i in range(len(reponses)):
        if reponses[i] == corrige[i]:
            n = n + 1
    return n


def questions_ratees(reponses: str, corrige: str) -> list:
    ratees = []
    for i in range(len(reponses)):
        if reponses[i] != corrige[i]:
            ratees.append(i + 1)
    return ratees
```

</Correction>
</Enonce>
<Verification>

```python
assert score("AB-CA", "ABDCB") == 3, "score(\"AB-CA\", \"ABDCB\") vaut 3."
assert questions_ratees("AB-CA", "ABDCB") == [3, 5], "Les questions 3 (sans réponse) et 5 (fausse) sont ratées : [3, 5]."
assert score("CCCC", "CCCC") == 4 and questions_ratees("CCCC", "CCCC") == [], "Tout juste : 4 points, aucune question ratée."
assert score("----", "ABCD") == 0 and questions_ratees("----", "ABCD") == [1, 2, 3, 4], "Aucune réponse : 0 point, tout est raté."
assert score("", "") == 0 and questions_ratees("", "") == [], "QCM vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-3-4" label="3.4 [Moyen] - À chaque fonction son parcours" type="python">
<Enonce>
### À chaque fonction son parcours

Écrire les trois fonctions suivantes. Pour chacune, choisir le parcours adapté et l'indiquer par un commentaire d'une ligne au début de la fonction.

- `contient(mot, lettre)` renvoie `True` si `lettre` apparaît dans `mot`, `False` sinon. L'écrire avec une boucle, sans l'opérateur `in` dans un test (`lettre in mot` est interdit).
- `derniere_position(mot, lettre)` renvoie l'indice de la **dernière** apparition de `lettre` dans `mot`, ou `-1` si elle n'y est pas.
- `doubles(texte)` renvoie le nombre d'endroits où un caractère est suivi du même caractère.

Exemples : `contient("renard", "n")` renvoie `True`, `derniere_position("banane", "a")` renvoie `3`, `doubles("bonne pomme")` renvoie `2`.

<PostIt>

Choisir le parcours :

- seule la valeur compte : `for c in mot`
- le résultat est une position : `for i in range(len(mot))`
- comparer au voisin : `for i in range(len(mot) - 1)`
- un commentaire commence par `#`

</PostIt>

<Indices>
<Indice>

`contient` cherche seulement si une lettre est là, pas où : les valeurs suffisent. `derniere_position` renvoie une position. `doubles` compare chaque caractère à celui qui le suit.

</Indice>
<Indice>

Pour la dernière position, parcourir tout le mot et mettre à jour le résultat à chaque apparition : la dernière mise à jour est la bonne.

</Indice>
<Indice>

```text
FONCTION contient(mot, lettre)
    POUR CHAQUE c DE mot
        SI c = lettre ALORS RENVOYER Vrai
    RENVOYER Faux

FONCTION derniere_position(mot, lettre)
    position ← -1
    POUR i ALLANT DE 0 À longueur(mot) - 1
        SI mot[i] = lettre ALORS position ← i
    RENVOYER position

FONCTION doubles(texte)
    n ← 0
    POUR i ALLANT DE 0 À longueur(texte) - 2
        SI texte[i] = texte[i + 1] ALORS n ← n + 1
    RENVOYER n
```

</Indice>
</Indices>

<Correction>

```python
def contient(mot: str, lettre: str) -> bool:
    # Seule la valeur compte : parcours par les valeurs.
    for c in mot:
        if c == lettre:
            return True
    return False


def derniere_position(mot: str, lettre: str) -> int:
    # Le résultat est une position : parcours par les indices.
    position = -1
    for i in range(len(mot)):
        if mot[i] == lettre:
            position = i
    return position


def doubles(texte: str) -> int:
    # Chaque caractère est comparé à son voisin : parcours par les indices.
    n = 0
    for i in range(len(texte) - 1):
        if texte[i] == texte[i + 1]:
            n = n + 1
    return n
```

</Correction>
</Enonce>
<Verification>

```python
import ast
def fonction(nom):
    for f in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(f, ast.FunctionDef) and f.name == nom:
            return f
assert contient("renard", "n") is True and contient("renard", "z") is False, "contient(\"renard\", \"n\") vaut True, contient(\"renard\", \"z\") vaut False."
assert contient("", "a") is False, "Un mot vide ne contient rien."
assert derniere_position("banane", "a") == 3 and derniere_position("banane", "b") == 0, "derniere_position(\"banane\", \"a\") vaut 3."
assert derniere_position("banane", "z") == -1, "Lettre absente : -1."
assert doubles("bonne pomme") == 2 and doubles("aaa") == 2 and doubles("abc") == 0 and doubles("") == 0, "doubles(\"bonne pomme\") vaut 2, doubles(\"aaa\") vaut 2."
f = fonction("contient")
assert any(isinstance(n, ast.For) for n in ast.walk(f)), "contient s'écrit avec une boucle for."
assert not any(isinstance(n, ast.Compare) and any(isinstance(o, (ast.In, ast.NotIn)) for o in n.ops) for n in ast.walk(f)), "Dans contient, pas de test lettre in mot : comparer chaque caractère."
assert not any(isinstance(n, ast.Call) and getattr(n.func, "id", "") == "range" for n in ast.walk(f)), "contient n'a pas besoin de la position : parcourir les valeurs, sans range."
assert ".rfind(" not in PROGRAMME and ".rindex(" not in PROGRAMME, "Trouver la dernière position avec la boucle."
assert PROGRAMME.count("#") >= 3, "Un commentaire par fonction pour indiquer le parcours choisi."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-4-1" label="4.1 [Difficile] - Miroir sur place" type="python">
<Enonce>
### Miroir sur place

Écrire une fonction `inverser(liste)` qui retourne la liste **sur place** : le premier élément échange sa place avec le dernier, le deuxième avec l'avant-dernier, et ainsi de suite. Elle ne renvoie rien et ne crée pas de nouvelle liste. Ne pas utiliser `reverse`, `reversed` ni `[::-1]`.

Exemple : après `inverser(l)`, la liste `l = [1, 2, 3, 4, 5]` devient `[5, 4, 3, 2, 1]`.

<Indices>
<Indice>

Il faut des indices pour deux raisons : la liste est modifiée, et l'élément d'indice `i` est échangé avec celui d'indice `len(liste) - 1 - i`.

</Indice>
<Indice>

Parcourir toute la liste échangerait chaque paire deux fois, et la liste reviendrait à son état de départ. S'arrêter à la moitié : `range(len(liste) // 2)`.

</Indice>
<Indice>

```text
FONCTION inverser(liste)
    n ← longueur(liste)
    POUR i ALLANT DE 0 À n // 2 - 1
        échanger liste[i] et liste[n - 1 - i]
```

</Indice>
</Indices>

<Correction>

```python
def inverser(liste: list) -> None:
    n = len(liste)
    for i in range(n // 2):
        liste[i], liste[n - 1 - i] = liste[n - 1 - i], liste[i]
```

</Correction>
</Enonce>
<Verification>

```python
l = [1, 2, 3, 4, 5]
meme = l
assert inverser(l) is None, "La fonction ne renvoie rien."
assert l == [5, 4, 3, 2, 1] and meme is l, "La liste elle-même devient [5, 4, 3, 2, 1]."
l = ["a", "b", "c", "d"]
inverser(l)
assert l == ["d", "c", "b", "a"], "Longueur paire : [\"d\", \"c\", \"b\", \"a\"]."
l = [7]
inverser(l)
assert l == [7], "Un seul élément : rien ne change."
l = []
inverser(l)
assert l == [], "Liste vide."
assert "reverse" not in PROGRAMME and "::" not in PROGRAMME, "Échanger les éléments avec la boucle, sans reverse ni [::-1]."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-4-2" label="4.2 [Difficile] - Les sommets" type="python">
<Enonce>
### Les sommets

Un randonneur relève l'altitude à intervalles réguliers le long d'un chemin. Un **sommet** est un relevé strictement plus haut que ses deux voisins, celui d'avant et celui d'après. Le premier et le dernier relevé n'ont qu'un voisin : ce ne sont jamais des sommets.

Écrire une fonction `sommets(altitudes)` qui renvoie la liste des **indices** des sommets, dans l'ordre.

Exemple : `sommets([1, 3, 2, 5, 5, 4, 6, 1])` renvoie `[1, 6]`. Les deux 5 ne sont pas des sommets, car chacun est égal à l'un de ses voisins.

<Indices>
<Indice>

Chaque relevé est comparé à deux voisins, `altitudes[i - 1]` et `altitudes[i + 1]`, et le résultat est une liste de positions : parcours par les indices.

</Indice>
<Indice>

Les indices à tester vont de 1 à `len(altitudes) - 2` : `range(1, len(altitudes) - 1)`. Pour une liste de moins de 3 relevés, ce `range` est vide.

</Indice>
<Indice>

```text
FONCTION sommets(altitudes)
    resultat ← liste vide
    POUR i ALLANT DE 1 À longueur(altitudes) - 2
        SI altitudes[i] > altitudes[i - 1] ET altitudes[i] > altitudes[i + 1] ALORS
            ajouter i à la fin de resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def sommets(altitudes: list) -> list:
    resultat = []
    for i in range(1, len(altitudes) - 1):
        if altitudes[i] > altitudes[i - 1] and altitudes[i] > altitudes[i + 1]:
            resultat.append(i)
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
assert sommets([1, 3, 2, 5, 5, 4, 6, 1]) == [1, 6], "sommets([1, 3, 2, 5, 5, 4, 6, 1]) renvoie [1, 6]."
assert sommets([9, 1, 9]) == [], "Le premier et le dernier relevé ne sont jamais des sommets."
assert sommets([0, 2, 0, 2, 0]) == [1, 3], "Deux sommets : [1, 3]."
assert sommets([1, 2, 3, 4]) == [], "Une montée sans redescente n'a pas de sommet."
assert sommets([]) == [] and sommets([5]) == [] and sommets([1, 2]) == [], "Moins de 3 relevés : aucun sommet."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-4-3" label="4.3 [Difficile] - Entrelacer deux listes" type="python">
<Enonce>
### Entrelacer deux listes

Écrire une fonction `entrelacer(a, b)` qui renvoie une nouvelle liste formée en prenant un élément de `a`, puis un de `b`, puis un de `a`, et ainsi de suite. Quand une liste est épuisée, les éléments restants de l'autre sont ajoutés à la fin, dans l'ordre.

Exemples : `entrelacer([1, 2, 3], ["x", "y"])` renvoie `[1, "x", 2, "y", 3]` et `entrelacer([], [4, 5])` renvoie `[4, 5]`.

<Indices>
<Indice>

Les deux listes avancent ensemble, au même indice `i`. Un `for x in a` ne donnerait pas l'élément de `b` qui va avec.

</Indice>
<Indice>

Parcourir les indices jusqu'à la longueur de la plus longue liste. À chaque tour, ajouter `a[i]` seulement si `i < len(a)`, puis `b[i]` seulement si `i < len(b)`.

</Indice>
<Indice>

```text
FONCTION entrelacer(a, b)
    resultat ← liste vide
    POUR i ALLANT DE 0 À max(longueur(a), longueur(b)) - 1
        SI i < longueur(a) ALORS ajouter a[i] à la fin de resultat
        SI i < longueur(b) ALORS ajouter b[i] à la fin de resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def entrelacer(a: list, b: list) -> list:
    resultat = []
    for i in range(max(len(a), len(b))):
        if i < len(a):
            resultat.append(a[i])
        if i < len(b):
            resultat.append(b[i])
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
a = [1, 2, 3]
b = ["x", "y"]
assert entrelacer(a, b) == [1, "x", 2, "y", 3], "entrelacer([1, 2, 3], [\"x\", \"y\"]) renvoie [1, \"x\", 2, \"y\", 3]."
assert a == [1, 2, 3] and b == ["x", "y"], "Les deux listes de départ ne sont pas modifiées."
assert entrelacer([], [4, 5]) == [4, 5], "a est vide : le résultat est b."
assert entrelacer([1, 2, 3, 4], [0]) == [1, 0, 2, 3, 4], "b s'épuise tout de suite : le reste de a suit."
assert entrelacer(["a", "c"], ["b", "d"]) == ["a", "b", "c", "d"], "Deux listes de même longueur."
assert entrelacer([], []) == [], "Deux listes vides."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-4-4" label="4.4 [Difficile] - Compléter les relevés" type="python">
<Enonce>
### Compléter les relevés

Un capteur de température envoie une mesure par heure. Quand la liaison est coupée, la mesure manque et la liste contient `None` à sa place. Pour les calculs, chaque mesure manquante est remplacée par la dernière mesure connue avant elle. Le premier relevé n'est jamais `None`.

Écrire une fonction `completer(releves)` qui fait ces remplacements **sur place** et renvoie le nombre de mesures remplacées.

Exemple : avec `l = [12, None, None, 15, None]`, `completer(l)` renvoie `3` et `l` devient `[12, 12, 12, 15, 15]`.

<Indices>
<Indice>

La liste est modifiée et chaque case est remplie à partir de sa voisine de gauche : il faut les indices.

</Indice>
<Indice>

En avançant de gauche à droite, la case `i - 1` est déjà complétée au moment de traiter la case `i`. Deux `None` à la suite se remplissent donc l'un après l'autre. Le test d'un `None` s'écrit `releves[i] is None`.

</Indice>
<Indice>

```text
FONCTION completer(releves)
    n ← 0
    POUR i ALLANT DE 1 À longueur(releves) - 1
        SI releves[i] est None ALORS
            releves[i] ← releves[i - 1]
            n ← n + 1
    RENVOYER n
```

</Indice>
</Indices>

<Correction>

```python
def completer(releves: list) -> int:
    n = 0
    for i in range(1, len(releves)):
        if releves[i] is None:
            releves[i] = releves[i - 1]
            n = n + 1
    return n
```

</Correction>
</Enonce>
<Verification>

```python
l = [12, None, None, 15, None]
meme = l
assert completer(l) == 3, "Trois mesures remplacées."
assert l == [12, 12, 12, 15, 15] and meme is l, "La liste elle-même devient [12, 12, 12, 15, 15]."
l = [0, None, 4, None]
assert completer(l) == 2 and l == [0, 0, 4, 4], "Une mesure à 0 est une vraie mesure : [0, 0, 4, 4]."
l = [3, 5, 7]
assert completer(l) == 0 and l == [3, 5, 7], "Rien ne manque : 0 remplacement."
l = [8]
assert completer(l) == 0 and l == [8], "Un seul relevé."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-5-1" label="5.1 [Expert] - Moyennes glissantes" type="python">
<Enonce>
### Moyennes glissantes

Pour lisser une courbe de températures, chaque groupe de `k` valeurs consécutives est remplacé par sa moyenne. Écrire une fonction `moyennes_glissantes(valeurs, k)` qui renvoie la liste des moyennes de toutes les fenêtres de `k` valeurs consécutives, de gauche à droite. Si `k` est plus grand que la longueur de la liste, elle renvoie une liste vide. L'entier `k` vaut au moins 1.

Exemple : `moyennes_glissantes([2, 4, 6, 8, 3], 2)` renvoie `[3.0, 5.0, 7.0, 5.5]`.

Contrainte : ne pas recalculer chaque somme depuis le début. Quand la fenêtre se décale d'un cran, ajouter la valeur qui entre et retirer celle qui sort. Ne pas utiliser `sum`.

<Indices>
<Indice>

Une liste de `n` valeurs contient `n - k + 1` fenêtres. La fenêtre qui commence à l'indice `i` va de `valeurs[i]` à `valeurs[i + k - 1]`.

</Indice>
<Indice>

Calculer d'abord la somme de la première fenêtre (indices 0 à `k - 1`). En passant de la fenêtre qui commence en `i - 1` à celle qui commence en `i`, la valeur `valeurs[i - 1]` sort et la valeur `valeurs[i + k - 1]` entre.

</Indice>
<Indice>

```text
FONCTION moyennes_glissantes(valeurs, k)
    SI k > longueur(valeurs) ALORS RENVOYER liste vide
    somme ← 0
    POUR i ALLANT DE 0 À k - 1
        somme ← somme + valeurs[i]
    resultat ← [somme / k]
    POUR i ALLANT DE 1 À longueur(valeurs) - k
        somme ← somme - valeurs[i - 1] + valeurs[i + k - 1]
        ajouter somme / k à la fin de resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def moyennes_glissantes(valeurs: list, k: int) -> list:
    if k > len(valeurs):
        return []
    somme = 0
    for i in range(k):
        somme = somme + valeurs[i]
    resultat = [somme / k]
    for i in range(1, len(valeurs) - k + 1):
        somme = somme - valeurs[i - 1] + valeurs[i + k - 1]
        resultat.append(somme / k)
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
assert moyennes_glissantes([2, 4, 6, 8, 3], 2) == [3.0, 5.0, 7.0, 5.5], "Fenêtres de 2 : [3.0, 5.0, 7.0, 5.5]."
assert moyennes_glissantes([3, 6, 9, 12], 3) == [6.0, 9.0], "Fenêtres de 3 : [6.0, 9.0]."
assert moyennes_glissantes([4, 8], 1) == [4.0, 8.0], "k = 1 : chaque valeur est sa propre moyenne."
assert moyennes_glissantes([1, 2, 3], 3) == [2.0], "Une seule fenêtre : toute la liste."
assert moyennes_glissantes([1, 2], 5) == [] and moyennes_glissantes([], 2) == [], "k trop grand : liste vide."
assert "sum(" not in PROGRAMME, "Mettre la somme à jour à chaque décalage, sans sum."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-5-2" label="5.2 [Expert] - Chercher un motif" type="python">
<Enonce>
### Chercher un motif

Écrire une fonction `position_motif(texte, motif)` qui renvoie l'indice où `motif` apparaît pour la première fois dans `texte`, ou `-1` s'il n'y apparaît pas. Le motif n'est jamais vide. Ne pas utiliser `find`, `index`, ni l'opérateur `in` entre deux chaînes, ni les tranches `texte[a:b]` : comparer caractère par caractère.

Exemples : `position_motif("le renard rusé", "nar")` renvoie `5` et `position_motif("renard", "rat")` renvoie `-1`.

<Indices>
<Indice>

Le motif peut commencer à chaque indice `i` de `texte`, tant qu'il reste assez de place : `i` va de 0 à `len(texte) - len(motif)`.

</Indice>
<Indice>

Pour un départ `i`, le motif est là si `texte[i + j] == motif[j]` pour tous les `j` de 0 à `len(motif) - 1`. Une seule différence suffit pour passer au départ suivant.

</Indice>
<Indice>

```text
FONCTION position_motif(texte, motif)
    POUR i ALLANT DE 0 À longueur(texte) - longueur(motif)
        trouve ← Vrai
        POUR j ALLANT DE 0 À longueur(motif) - 1
            SI texte[i + j] ≠ motif[j] ALORS trouve ← Faux
        SI trouve ALORS RENVOYER i
    RENVOYER -1
```

</Indice>
</Indices>

<Correction>

```python
def position_motif(texte: str, motif: str) -> int:
    for i in range(len(texte) - len(motif) + 1):
        trouve = True
        for j in range(len(motif)):
            if texte[i + j] != motif[j]:
                trouve = False
                break
        if trouve:
            return i
    return -1
```

</Correction>
</Enonce>
<Verification>

```python
import ast
assert position_motif("le renard rusé", "nar") == 5, "position_motif(\"le renard rusé\", \"nar\") vaut 5."
assert position_motif("renard", "rat") == -1, "Motif absent : -1."
assert position_motif("abababc", "abc") == 4, "Le motif peut commencer après un faux départ : 4."
assert position_motif("aaa", "a") == 0 and position_motif("chat", "at") == 2, "Premier indice trouvé."
assert position_motif("ab", "abc") == -1, "Motif plus long que le texte : -1."
assert position_motif("ours", "ours") == 0, "Le motif est tout le texte : 0."
assert ".find(" not in PROGRAMME and ".index(" not in PROGRAMME, "Chercher avec les boucles, sans find ni index."
arbre = ast.parse(PROGRAMME)
assert not any(isinstance(n, ast.Compare) and any(isinstance(o, (ast.In, ast.NotIn)) for o in n.ops) for n in ast.walk(arbre)), "Pas de test motif in texte : comparer caractère par caractère."
assert not any(isinstance(n, ast.Slice) for n in ast.walk(arbre)), "Pas de tranche texte[a:b] : comparer caractère par caractère."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-5-3" label="5.3 [Expert] - Mélange parfait" type="python">
<Enonce>
### Mélange parfait

Un magicien coupe un paquet d'un nombre pair de cartes en deux moitiés égales, puis les intercale exactement : la première carte de la première moitié, puis la première de la seconde moitié, puis la deuxième de la première moitié, et ainsi de suite. La carte du dessus reste donc sur le dessus.

1. Écrire une fonction `melanger(cartes)` qui renvoie une nouvelle liste : le paquet après un mélange. Exemple : `melanger([1, 2, 3, 4, 5, 6])` renvoie `[1, 4, 2, 5, 3, 6]`.
2. Écrire une fonction `nb_melanges(n)` qui renvoie le nombre de mélanges nécessaires pour qu'un paquet de `n` cartes numérotées de 0 à `n - 1` revienne dans son ordre de départ. Avec 52 cartes, il en faut 8.

<Indices>
<Indice>

La seconde moitié commence à l'indice `m = len(cartes) // 2`. La carte d'indice `i` de la première moitié est suivie de la carte d'indice `m + i`.

</Indice>
<Indice>

Pour `nb_melanges`, partir de `list(range(n))`, mélanger une première fois, puis recommencer tant que le paquet n'est pas revenu à l'ordre de départ, en comptant les mélanges.

</Indice>
<Indice>

```text
FONCTION melanger(cartes)
    m ← longueur(cartes) // 2
    resultat ← liste vide
    POUR i ALLANT DE 0 À m - 1
        ajouter cartes[i] puis cartes[m + i] à la fin de resultat
    RENVOYER resultat

FONCTION nb_melanges(n)
    depart ← [0, 1, …, n - 1]
    paquet ← melanger(depart) ; compte ← 1
    TANT QUE paquet ≠ depart
        paquet ← melanger(paquet) ; compte ← compte + 1
    RENVOYER compte
```

</Indice>
</Indices>

<Correction>

```python
def melanger(cartes: list) -> list:
    m = len(cartes) // 2
    resultat = []
    for i in range(m):
        resultat.append(cartes[i])
        resultat.append(cartes[m + i])
    return resultat


def nb_melanges(n: int) -> int:
    depart = list(range(n))
    paquet = melanger(depart)
    compte = 1
    while paquet != depart:
        paquet = melanger(paquet)
        compte = compte + 1
    return compte
```

</Correction>
</Enonce>
<Verification>

```python
c = [1, 2, 3, 4, 5, 6]
assert melanger(c) == [1, 4, 2, 5, 3, 6], "melanger([1, 2, 3, 4, 5, 6]) renvoie [1, 4, 2, 5, 3, 6]."
assert c == [1, 2, 3, 4, 5, 6], "Le paquet de départ n'est pas modifié."
assert melanger(["a", "b"]) == ["a", "b"] and melanger([]) == [], "Deux cartes : rien ne bouge."
assert melanger(list("ABCDEFGH")) == list("AEBFCGDH"), "Huit cartes : A E B F C G D H."
assert nb_melanges(52) == 8, "52 cartes : 8 mélanges."
assert nb_melanges(2) == 1 and nb_melanges(4) == 2 and nb_melanges(6) == 4 and nb_melanges(10) == 6, "2, 4, 6 et 10 cartes : 1, 2, 4 et 6 mélanges."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-5-4" label="5.4 [Expert] - Point d'équilibre" type="python">
<Enonce>
### Point d'équilibre

Un indice `i` est un **point d'équilibre** de la liste si la somme des éléments situés avant lui est égale à la somme des éléments situés après lui (l'élément d'indice `i` ne compte d'aucun côté). Une somme vide vaut 0.

Écrire une fonction `equilibre(liste)` qui renvoie le plus petit point d'équilibre, ou `-1` s'il n'y en a pas.

Exemple : `equilibre([1, 7, 3, 6, 5, 6])` renvoie `3`, car 1 + 7 + 3 = 5 + 6.

Contrainte : un seul parcours de la liste après le calcul du total. Ne pas utiliser `sum` ni les tranches `liste[a:b]`.

<Indices>
<Indice>

Avec le total de la liste et la somme `gauche` des éléments avant l'indice `i`, la somme à droite se calcule sans nouveau parcours : `total - gauche - liste[i]`.

</Indice>
<Indice>

Le résultat est une position : la boucle principale parcourt les indices. Après le test de l'indice `i`, ajouter `liste[i]` à `gauche` pour préparer l'indice suivant.

</Indice>
<Indice>

```text
FONCTION equilibre(liste)
    total ← 0
    POUR CHAQUE x DE liste
        total ← total + x
    gauche ← 0
    POUR i ALLANT DE 0 À longueur(liste) - 1
        SI gauche = total - gauche - liste[i] ALORS RENVOYER i
        gauche ← gauche + liste[i]
    RENVOYER -1
```

</Indice>
</Indices>

<Correction>

```python
def equilibre(liste: list) -> int:
    total = 0
    for x in liste:
        total = total + x
    gauche = 0
    for i in range(len(liste)):
        if gauche == total - gauche - liste[i]:
            return i
        gauche = gauche + liste[i]
    return -1
```

</Correction>
</Enonce>
<Verification>

```python
import ast
assert equilibre([1, 7, 3, 6, 5, 6]) == 3, "equilibre([1, 7, 3, 6, 5, 6]) vaut 3 : 1 + 7 + 3 = 5 + 6."
assert equilibre([1, 2, 3]) == -1, "Pas de point d'équilibre : -1."
assert equilibre([5]) == 0, "Un seul élément : 0 de chaque côté, l'indice 0 convient."
assert equilibre([0, 0, 0]) == 0, "Le plus petit indice est renvoyé."
assert equilibre([3, -2, 5, 1, 0]) == 2 and equilibre([-1, 4, -1]) == 1, "Des valeurs négatives sont possibles."
assert equilibre([]) == -1, "Liste vide : -1."
assert "sum(" not in PROGRAMME, "Calculer les sommes avec les boucles, sans sum."
assert not any(isinstance(n, ast.Slice) for n in ast.walk(ast.parse(PROGRAMME))), "Pas de tranche liste[a:b] : un seul parcours avec la somme de gauche."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-6-1" label="6.1 [Mini-projet] - Station météo du lycée" type="python">
<Enonce>
### Station météo du lycée

**Contexte.** Le club sciences a installé une petite station météo sur le toit du lycée. Chaque jour, elle enregistre la température de midi et la hauteur de pluie tombée. À la fin du mois, le club publie un bilan sur l'ENT : température moyenne, jour le plus chaud, plus forte hausse d'un jour à l'autre, pluie totale et plus longue période sans pluie. Le programme doit aussi réparer les jours où le capteur de température n'a rien envoyé.

**Les données** : trois listes de même longueur, liées par l'indice. Le jour d'indice `i` s'appelle `jours[i]`, sa température est `temperatures[i]` (en °C, ou `None` si la mesure manque) et sa pluie est `pluie[i]` (en mm, un entier).

```python
jours = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"]
temperatures = [12, None, 16, 15, 21, None, 19]
pluie = [0, 4, 0, 0, 0, 7, 2]
```

Il n'y a jamais deux mesures manquantes à la suite, et la liste compte au moins deux jours.

**Les fonctions du programme**
- `reparer(temperatures)` : remplace sur place chaque `None` par la moyenne de ses deux voisins. Pour le premier ou le dernier jour, qui n'a qu'un voisin, prendre la valeur de ce voisin. Renvoie le nombre de mesures réparées. Sur l'exemple, `temperatures` devient `[12, 14.0, 16, 15, 21, 20.0, 19]` et la fonction renvoie `2`.
- `moyenne(valeurs)` : renvoie la moyenne d'une liste non vide de nombres.
- `jour_le_plus_chaud(jours, temperatures)` : renvoie le nom du jour où la température est la plus haute (le premier en cas d'égalité). Les températures sont déjà réparées.
- `plus_forte_hausse(jours, temperatures)` : renvoie le tuple `(jour, hausse)`, où `hausse` est la plus grande valeur de `temperatures[i] - temperatures[i - 1]` et `jour` le nom du jour `i` où elle a lieu (le premier en cas d'égalité). Sur l'exemple réparé : `("ven", 6)`.
- `jours_de_pluie(jours, pluie)` : renvoie la liste des noms des jours où il a plu, dans l'ordre.
- `plus_longue_secheresse(pluie)` : renvoie le plus grand nombre de jours consécutifs sans pluie. Sur l'exemple : `3` (mercredi, jeudi, vendredi).
- `bilan(jours, temperatures, pluie)` : répare d'abord les températures, puis renvoie le tuple `(moyenne des températures, jour le plus chaud, plus forte hausse, pluie totale, plus longue sécheresse)`, la hausse étant elle-même le tuple de `plus_forte_hausse`.

Pour chaque fonction, se demander d'abord quel parcours convient : plusieurs se contentent des valeurs.

<Indices>
<Indice>

Trois fonctions n'ont besoin que des valeurs : `moyenne`, `plus_longue_secheresse` et le calcul de la pluie totale. Les autres modifient la liste, comparent un jour au précédent, ou relient un nom de jour à une mesure : elles parcourent les indices.

</Indice>
<Indice>

Dans `reparer`, traiter à part l'indice 0 (seulement le voisin de droite) et le dernier indice (seulement celui de gauche). Pour `plus_longue_secheresse`, compter les jours secs à la suite et remettre ce compteur à 0 dès qu'il pleut, en gardant le record.

</Indice>
<Indice>

```text
(cœur du programme : la réparation des mesures)
FONCTION reparer(temperatures)
    n ← longueur(temperatures) ; nb ← 0
    POUR i ALLANT DE 0 À n - 1
        SI temperatures[i] est None ALORS
            SI i = 0 ALORS temperatures[i] ← temperatures[1]
            SINON SI i = n - 1 ALORS temperatures[i] ← temperatures[n - 2]
            SINON temperatures[i] ← (temperatures[i - 1] + temperatures[i + 1]) / 2
            nb ← nb + 1
    RENVOYER nb
```

</Indice>
</Indices>

<Correction>

```python
def reparer(temperatures: list) -> int:
    n = len(temperatures)
    nb = 0
    for i in range(n):
        if temperatures[i] is None:
            if i == 0:
                temperatures[i] = temperatures[1]
            elif i == n - 1:
                temperatures[i] = temperatures[n - 2]
            else:
                temperatures[i] = (temperatures[i - 1] + temperatures[i + 1]) / 2
            nb = nb + 1
    return nb


def moyenne(valeurs: list) -> float:
    total = 0
    for v in valeurs:
        total = total + v
    return total / len(valeurs)


def jour_le_plus_chaud(jours: list, temperatures: list) -> str:
    meilleur = 0
    for i in range(1, len(temperatures)):
        if temperatures[i] > temperatures[meilleur]:
            meilleur = i
    return jours[meilleur]


def plus_forte_hausse(jours: list, temperatures: list) -> tuple:
    meilleur = 1
    for i in range(2, len(temperatures)):
        if temperatures[i] - temperatures[i - 1] > temperatures[meilleur] - temperatures[meilleur - 1]:
            meilleur = i
    return (jours[meilleur], temperatures[meilleur] - temperatures[meilleur - 1])


def jours_de_pluie(jours: list, pluie: list) -> list:
    resultat = []
    for i in range(len(jours)):
        if pluie[i] > 0:
            resultat.append(jours[i])
    return resultat


def plus_longue_secheresse(pluie: list) -> int:
    record = 0
    actuelle = 0
    for p in pluie:
        if p == 0:
            actuelle = actuelle + 1
            if actuelle > record:
                record = actuelle
        else:
            actuelle = 0
    return record


def bilan(jours: list, temperatures: list, pluie: list) -> tuple:
    reparer(temperatures)
    total_pluie = 0
    for p in pluie:
        total_pluie = total_pluie + p
    return (
        moyenne(temperatures),
        jour_le_plus_chaud(jours, temperatures),
        plus_forte_hausse(jours, temperatures),
        total_pluie,
        plus_longue_secheresse(pluie),
    )
```

</Correction>
</Enonce>
<Verification>

```python
J = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"]
t = [12, None, 16, 15, 21, None, 19]
meme = t
assert reparer(t) == 2 and t == [12, 14.0, 16, 15, 21, 20.0, 19] and meme is t, "reparer : [12, 14.0, 16, 15, 21, 20.0, 19], 2 mesures réparées."
t = [None, 8, 10, None]
assert reparer(t) == 2 and t == [8, 8, 10, 10], "Premier et dernier jour : la valeur du seul voisin."
assert moyenne([12, 8, 16]) == 12 and moyenne([5]) == 5, "moyenne([12, 8, 16]) vaut 12."
assert jour_le_plus_chaud(J, [12, 14, 16, 15, 21, 20, 19]) == "ven", "Le jour le plus chaud est vendredi."
assert jour_le_plus_chaud(["a", "b", "c"], [5, 9, 9]) == "b", "Égalité : le premier jour."
assert plus_forte_hausse(J, [12, 14.0, 16, 15, 21, 20.0, 19]) == ("ven", 6), "Plus forte hausse : (\"ven\", 6)."
assert plus_forte_hausse(["a", "b", "c"], [10, 8, 7]) == ("c", -1), "Sans hausse, la plus petite baisse : (\"c\", -1)."
assert plus_forte_hausse(["a", "b"], [3, 5]) == ("b", 2), "Deux jours : une seule différence."
assert jours_de_pluie(J, [0, 4, 0, 0, 0, 7, 2]) == ["mar", "sam", "dim"], "Il a plu mardi, samedi et dimanche."
assert plus_longue_secheresse([0, 4, 0, 0, 0, 7, 2]) == 3, "Trois jours secs à la suite."
assert plus_longue_secheresse([0, 0]) == 2 and plus_longue_secheresse([1, 2]) == 0, "Sécheresse en fin de liste ; aucun jour sec."
t = [12, None, 16, 15, 21, None, 19]
m, chaud, hausse, total, sec = bilan(J, t, [0, 4, 0, 0, 0, 7, 2])
assert t == [12, 14.0, 16, 15, 21, 20.0, 19], "bilan répare d'abord les températures."
assert abs(m - 117 / 7) < 1e-9 and chaud == "ven" and hausse == ("ven", 6) and total == 13 and sec == 3, "bilan : (moyenne ≈ 16.71, \"ven\", (\"ven\", 6), 13, 3)."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-forvi-6-2" label="6.2 [Mini-projet] - Ligne de tuiles" type="python">
<Enonce>
### Ligne de tuiles

**Contexte.** Un jeu de réflexion se joue sur une ligne de cases. Certaines cases portent une tuile numérotée par une puissance de 2, les autres sont vides. À chaque coup, le joueur pousse toutes les tuiles vers la gauche ou vers la droite. Deux tuiles voisines de même valeur fusionnent en une seule, qui vaut leur somme, et le joueur marque cette somme. Après chaque coup qui a changé la ligne, une nouvelle tuile 2 apparaît. C'est le principe du jeu 2048, réduit ici à une seule ligne. Le programme doit gérer les coups et le score.

**Les données** : une **ligne** est une liste d'entiers. `0` représente une case vide.

```python
ligne = [2, 0, 2, 4]
```

Pousser vers la gauche se fait en trois temps :
1. **tasser** : les tuiles glissent à gauche sans changer d'ordre, les cases vides passent à droite (`[2, 2, 4, 0]`) ;
2. **fusionner** : de gauche à droite, deux tuiles voisines égales fusionnent, la case de droite devient vide. Une tuile issue d'une fusion ne fusionne pas une seconde fois dans le même coup (`[4, 0, 4, 0]`, 4 points) ;
3. **tasser** à nouveau (`[4, 4, 0, 0]`).

**Les fonctions du jeu**
- `tasser(ligne)` : renvoie une nouvelle ligne, de même longueur, avec les tuiles à gauche dans le même ordre et les zéros à droite.
- `fusionner(ligne)` : reçoit une ligne déjà tassée et fait les fusions **sur place**, de gauche à droite. Renvoie le nombre de points gagnés (la somme des tuiles créées).
- `jouer_gauche(ligne)` : renvoie le tuple `(nouvelle_ligne, points)` après une poussée vers la gauche. La ligne reçue n'est pas modifiée.
- `retournee(ligne)` : renvoie une nouvelle liste, la ligne lue de droite à gauche, sans `reverse`, `reversed` ni `[::-1]`.
- `jouer_droite(ligne)` : comme `jouer_gauche`, vers la droite. Pousser à droite revient à retourner la ligne, la pousser à gauche, puis la retourner à nouveau.
- `cases_vides(ligne)` : renvoie la liste des indices des cases vides.
- `bloquee(ligne)` : renvoie `True` si aucun coup ne peut changer la ligne, c'est-à-dire s'il n'y a aucune case vide et aucune paire de tuiles voisines égales.
- `partie(ligne, coups)` : joue une partie à partir de `ligne`. `coups` est un texte de lettres `"G"` (gauche) ou `"D"` (droite). Pour chaque coup, jouer la poussée. Si la ligne a changé, poser une tuile 2 dans la case vide de plus petit indice. Renvoie le tuple `(ligne_finale, score)`, le score étant la somme des points de tous les coups.

Exemple : `partie([2, 0, 2, 4], "GG")` renvoie `([8, 2, 2, 0], 12)`. Le premier coup donne `[4, 4, 0, 0]` (4 points), puis une tuile 2 apparaît dans la case d'indice 2 : `[4, 4, 2, 0]`. Le second coup donne `[8, 2, 0, 0]` (8 points), puis une nouvelle tuile 2 : `[8, 2, 2, 0]`.

<Indices>
<Indice>

Choisir le parcours de chaque fonction : `tasser` ne regarde que les valeurs, `fusionner` modifie la liste et compare chaque tuile à sa voisine, `retournee` et `cases_vides` ont besoin des positions.

</Indice>
<Indice>

Dans `fusionner`, après une fusion en `i`, la case `i + 1` vaut 0 : au tour suivant, la comparaison de `ligne[i + 1]` avec sa voisine échoue d'elle-même, ce qui empêche une deuxième fusion de la même tuile. Penser à exclure les cases vides (`0 == 0` ne doit pas compter).

</Indice>
<Indice>

Pour savoir si un coup a changé la ligne, comparer la ligne avant et après avec `!=`.

</Indice>
<Indice>

```text
(cœur du programme : un coup vers la gauche)
FONCTION fusionner(ligne)
    points ← 0
    POUR i ALLANT DE 0 À longueur(ligne) - 2
        SI ligne[i] ≠ 0 ET ligne[i] = ligne[i + 1] ALORS
            ligne[i] ← 2 × ligne[i] ; ligne[i + 1] ← 0
            points ← points + ligne[i]
    RENVOYER points

FONCTION jouer_gauche(ligne)
    nouvelle ← tasser(ligne)
    points ← fusionner(nouvelle)
    RENVOYER (tasser(nouvelle), points)
```

</Indice>
</Indices>

<Correction>

```python
def tasser(ligne: list) -> list:
    resultat = []
    for t in ligne:
        if t != 0:
            resultat.append(t)
    while len(resultat) < len(ligne):
        resultat.append(0)
    return resultat


def fusionner(ligne: list) -> int:
    points = 0
    for i in range(len(ligne) - 1):
        if ligne[i] != 0 and ligne[i] == ligne[i + 1]:
            ligne[i] = 2 * ligne[i]
            ligne[i + 1] = 0
            points = points + ligne[i]
    return points


def jouer_gauche(ligne: list) -> tuple:
    nouvelle = tasser(ligne)
    points = fusionner(nouvelle)
    return (tasser(nouvelle), points)


def retournee(ligne: list) -> list:
    resultat = []
    for i in range(len(ligne) - 1, -1, -1):
        resultat.append(ligne[i])
    return resultat


def jouer_droite(ligne: list) -> tuple:
    nouvelle, points = jouer_gauche(retournee(ligne))
    return (retournee(nouvelle), points)


def cases_vides(ligne: list) -> list:
    resultat = []
    for i in range(len(ligne)):
        if ligne[i] == 0:
            resultat.append(i)
    return resultat


def bloquee(ligne: list) -> bool:
    if len(cases_vides(ligne)) > 0:
        return False
    for i in range(len(ligne) - 1):
        if ligne[i] == ligne[i + 1]:
            return False
    return True


def partie(ligne: list, coups: str) -> tuple:
    score = 0
    for coup in coups:
        if coup == "G":
            nouvelle, points = jouer_gauche(ligne)
        else:
            nouvelle, points = jouer_droite(ligne)
        score = score + points
        if nouvelle != ligne:
            vides = cases_vides(nouvelle)
            if len(vides) > 0:
                nouvelle[vides[0]] = 2
        ligne = nouvelle
    return (ligne, score)
```

</Correction>
</Enonce>
<Verification>

```python
assert tasser([2, 0, 2, 4]) == [2, 2, 4, 0] and tasser([0, 0, 8]) == [8, 0, 0] and tasser([]) == [], "tasser([2, 0, 2, 4]) renvoie [2, 2, 4, 0]."
l = [2, 2, 4, 0]
assert fusionner(l) == 4 and l == [4, 0, 4, 0], "fusionner([2, 2, 4, 0]) : [4, 0, 4, 0], 4 points."
l = [2, 2, 2, 2]
assert fusionner(l) == 8 and l == [4, 0, 4, 0], "[2, 2, 2, 2] : deux fusions, 8 points."
l = [4, 4, 8, 0]
assert fusionner(l) == 8 and l == [8, 0, 8, 0], "Une tuile créée ne fusionne pas une seconde fois : [8, 0, 8, 0]."
l = [0, 0, 0]
assert fusionner(l) == 0 and l == [0, 0, 0], "Deux cases vides ne fusionnent pas."
l = [2, 0, 2, 4]
assert jouer_gauche(l) == ([4, 4, 0, 0], 4) and l == [2, 0, 2, 4], "jouer_gauche([2, 0, 2, 4]) renvoie ([4, 4, 0, 0], 4) sans modifier la ligne."
assert jouer_gauche([2, 2, 2, 2]) == ([4, 4, 0, 0], 8) and jouer_gauche([4, 4, 8, 0]) == ([8, 8, 0, 0], 8), "Coups vers la gauche."
assert retournee([1, 2, 3]) == [3, 2, 1] and retournee([]) == [], "retournee([1, 2, 3]) renvoie [3, 2, 1]."
assert "reverse" not in PROGRAMME and "::" not in PROGRAMME, "retournee s'écrit avec une boucle, sans reverse ni [::-1]."
assert jouer_droite([2, 0, 2, 4]) == ([0, 0, 4, 4], 4) and jouer_droite([2, 2, 2, 0]) == ([0, 0, 2, 4], 4), "Vers la droite, les fusions se font en partant de la droite."
assert cases_vides([2, 0, 4, 0]) == [1, 3] and cases_vides([2, 4]) == [], "cases_vides([2, 0, 4, 0]) renvoie [1, 3]."
assert bloquee([2, 4, 2, 4]) is True, "[2, 4, 2, 4] est bloquée."
assert bloquee([2, 4, 4, 2]) is False and bloquee([2, 0, 4, 8]) is False, "Une paire égale ou une case vide : pas bloquée."
assert partie([2, 0, 2, 4], "GG") == ([8, 2, 2, 0], 12), "partie([2, 0, 2, 4], \"GG\") renvoie ([8, 2, 2, 0], 12)."
assert partie([2, 4, 2, 4], "GD") == ([2, 4, 2, 4], 0), "Ligne bloquée : rien ne bouge, aucune tuile n'apparaît."
assert partie([0, 0, 0, 2], "GDG") == ([2, 4, 2, 0], 4), "partie([0, 0, 0, 2], \"GDG\") renvoie ([2, 4, 2, 0], 4)."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
