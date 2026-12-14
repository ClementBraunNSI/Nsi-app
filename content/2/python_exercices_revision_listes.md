---
title: 'Révision : les listes'
description: 'Les listes reprises point par point, avec un rappel de cours à côté de chaque exercice.'
icon: "repeat"
chapter: Introduction à Python
badgeId: revision-listes
meta: 'Indices, parcours, construction et fonctions : 20 exercices pour réviser'
level: premiere
prerequisites:
  - python_exercices_listes
  - python_exercices_for_valeurs_indices
  - python_exercices_comprehension
audience: public
groupe: revision-python
groupeTitre: "Révisions"
---

Cette fiche reprend les listes dans l'ordre du cours : **indices**, **parcours**, **construction** d'une liste, puis **fonctions** qui travaillent sur des listes.
Dans chaque partie, les exercices vont du plus simple au plus complet. Un post-it à côté de l'énoncé rappelle le point de cours utile.
Chaque exercice propose aussi des indices à ouvrir un par un : le dernier donne le pseudo-code, qui reste à traduire en Python.
Les noms de variables et de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="revision-listes" courseTitle="Révision : les listes">

<ExerciseSection id="1nsi-revlistes-1-1" label="1.1 [Indices] - Lire des cases" type="python">
<Enonce>
### Lire des cases

La liste `notes` est déjà écrite dans l'éditeur :

```python
notes = [12, 8, 15, 10, 17]
```

Ranger, sans recopier de nombre :

1. dans `premiere`, la première note ;
2. dans `troisieme`, la troisième note ;
3. dans `derniere`, la dernière note, avec un indice négatif ;
4. dans `taille`, le nombre de notes.

<PostIt>

- les indices commencent à **0** : `notes[0]` est la première valeur, `notes[2]` la troisième
- `notes[-1]` : la dernière valeur ; `notes[-2]` : l'avant-dernière
- `len(notes)` : le nombre de valeurs
- le dernier indice valide est `len(notes) - 1` ; `notes[len(notes)]` provoque une `IndexError`

</PostIt>

<Indices>
<Indice>

La troisième note est à l'indice 2, pas 3 : on compte à partir de 0.

</Indice>
<Indice>

`notes[-1]` donne la dernière valeur sans avoir besoin de connaître la taille de la liste.

</Indice>
<Indice>

```text
premiere ← notes[0]
troisieme ← notes[2]
derniere ← notes[-1]
taille ← longueur(notes)
```

</Indice>
</Indices>

<Correction>

```python
notes = [12, 8, 15, 10, 17]
premiere = notes[0]
troisieme = notes[2]
derniere = notes[-1]
taille = len(notes)
```

</Correction>
</Enonce>
<CodeDepart>

```python
notes = [12, 8, 15, 10, 17]
```

</CodeDepart>
<Verification>

```python
assert premiere == 12, "premiere : notes[0], la première case."
assert troisieme == 15, "troisieme : la troisième case est à l'indice 2."
assert derniere == 17, "derniere : la dernière case."
assert taille == 5, "taille : le nombre de notes, 5."
assert "[-1]" in PROGRAMME, "Lire la dernière note avec l'indice -1."
assert "len(" in PROGRAMME, "Obtenir la taille avec len."
assert PROGRAMME.count("15") == 1 and PROGRAMME.count("17") == 1, "Lire les notes dans la liste plutôt que les recopier."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-1-2" label="1.2 [Indices] - Corriger des cases" type="python">
<Enonce>
### Corriger des cases

La liste `temperatures` est déjà écrite dans l'éditeur :

```python
temperatures = [3, -1, 4, 0, 2]
```

1. La deuxième valeur est une erreur de saisie : la remplacer par `1`.
2. La dernière valeur doit augmenter de 2 : utiliser un indice négatif.
3. Afficher la liste.

La liste n'est pas réécrite en entier : seules les deux cases changent.

<PostIt>

- `liste[i] = valeur` : remplace la valeur de la case `i`
- `liste[i] = liste[i] + 2` (ou `liste[i] += 2`) : augmente la case `i` de 2
- la deuxième case est à l'indice **1**
- `print(liste)` affiche toute la liste entre crochets

</PostIt>

<Indices>
<Indice>

`temperatures[1] = 1` remplace la deuxième valeur.

</Indice>
<Indice>

La dernière case s'écrit `temperatures[-1]` : elle reçoit sa propre valeur plus 2.

</Indice>
<Indice>

```text
temperatures[1] ← 1
temperatures[-1] ← temperatures[-1] + 2
AFFICHER temperatures
```

</Indice>
</Indices>

<Correction>

```python
temperatures = [3, -1, 4, 0, 2]
temperatures[1] = 1
temperatures[-1] = temperatures[-1] + 2
print(temperatures)
```

</Correction>
</Enonce>
<CodeDepart>

```python
temperatures = [3, -1, 4, 0, 2]
```

</CodeDepart>
<Verification>

```python
assert temperatures == [3, 1, 4, 0, 4], "temperatures doit valoir [3, 1, 4, 0, 4]."
assert "temperatures[1]" in PROGRAMME, "Modifier la deuxième case avec temperatures[1]."
assert "temperatures[-1]" in PROGRAMME, "Modifier la dernière case avec temperatures[-1]."
assert PROGRAMME.count("[3,") == 1, "Ne pas réécrire la liste : modifier seulement deux cases."
assert SORTIE.strip() == "[3, 1, 4, 0, 4]", "Afficher la liste à la fin."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-1-3" label="1.3 [Indices] - Prédire sans exécuter" type="python">
<Enonce>
### Prédire sans exécuter

Comme en interrogation, sur papier : lire chaque programme **sans l'exécuter**.

Programme A :

```python
t = [5, 8, 2, 9]
t[1] = t[0] + t[3]
t[-1] = t[2]
t[0] = len(t)
```

Programme B :

```python
u = [1, 2, 3]
v = u
v[0] = 10
```

1. Ranger dans `reponse_t` la liste `t` à la fin du programme A, écrite directement : par exemple `reponse_t = [1, 2, 3, 4]`.
2. Ranger dans `reponse_u` la liste `u` à la fin du programme B.

Le code des programmes A et B ne doit pas être recopié dans l'éditeur.

<PostIt>

- les lignes s'exécutent dans l'ordre : chaque ligne utilise les valeurs **du moment**
- noter l'état de la liste après chaque ligne, comme un tableau de suivi
- `v = u` ne copie pas la liste : `u` et `v` sont deux noms pour **la même** liste
- pour une vraie copie : `v = list(u)`

</PostIt>

<Indices>
<Indice>

Programme A, après la deuxième ligne : `t[1]` reçoit `5 + 9`. À la ligne suivante, `t[2]` vaut toujours 2.

</Indice>
<Indice>

Programme B : modifier `v[0]`, c'est modifier la liste que `u` désigne aussi.

</Indice>
<Indice>

```text
t : [5, 8, 2, 9]
t[1] ← 5 + 9      → [5, 14, 2, 9]
t[-1] ← t[2]      → [5, 14, 2, 2]
t[0] ← longueur 4 → ?

u et v désignent la même liste :
v[0] ← 10         → u vaut ?
```

</Indice>
</Indices>

<Correction>

```python
# Programme A, état de la liste après chaque ligne :
# [5, 8, 2, 9]
# [5, 14, 2, 9]   la case 1 reçoit 5 + 9
# [5, 14, 2, 2]   la dernière case reçoit la case 2, qui vaut 2
# [4, 14, 2, 2]   la première case reçoit la longueur, 4
reponse_t = [4, 14, 2, 2]

# Programme B : v est la même liste que u, donc u change aussi.
reponse_u = [10, 2, 3]
```

</Correction>
</Enonce>
<Verification>

```python
assert "t[" not in PROGRAMME and "v[" not in PROGRAMME, "Prédire sans recopier les programmes : écrire seulement les listes finales."
assert reponse_t[1] == 14, "t[1] reçoit t[0] + t[3], soit 5 + 9."
assert reponse_t[3] == 2, "t[-1] reçoit t[2], qui vaut toujours 2."
assert reponse_t[0] == 4, "t[0] reçoit len(t) : la liste a 4 cases."
assert reponse_t == [4, 14, 2, 2], "reponse_t : la liste t complète à la fin du programme A."
assert reponse_u == [10, 2, 3], "v = u ne copie pas : modifier v modifie aussi u."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-1-4" label="1.4 [Indices] - Échanger deux cases" type="python">
<Enonce>
### Échanger deux cases

La liste `rangs` est déjà écrite dans l'éditeur :

```python
rangs = ["Léa", "Noé", "Inès", "Tom", "Zoé"]
```

Échanger la première et la dernière valeur, puis afficher la liste. Chaque prénom n'est écrit qu'une seule fois dans le programme : l'échange passe par les indices.

<PostIt>

- échanger `a` et `b` avec une variable temporaire : `tmp = a`, `a = b`, `b = tmp`
- en Python, en une ligne : `a, b = b, a`
- ça marche aussi avec des cases : `liste[0], liste[-1] = liste[-1], liste[0]`
- écrire `liste[0] = liste[-1]` en premier écrase la première valeur : elle est perdue

</PostIt>

<Indices>
<Indice>

Sans variable temporaire, `rangs[0] = rangs[-1]` fait perdre `"Léa"` : la garder de côté d'abord.

</Indice>
<Indice>

`rangs[0], rangs[-1] = rangs[-1], rangs[0]` échange les deux cases en une ligne.

</Indice>
<Indice>

```text
tmp ← rangs[0]
rangs[0] ← rangs[-1]
rangs[-1] ← tmp
AFFICHER rangs
```

</Indice>
</Indices>

<Correction>

```python
rangs = ["Léa", "Noé", "Inès", "Tom", "Zoé"]
tmp = rangs[0]
rangs[0] = rangs[-1]
rangs[-1] = tmp
print(rangs)
```

</Correction>
</Enonce>
<CodeDepart>

```python
rangs = ["Léa", "Noé", "Inès", "Tom", "Zoé"]
```

</CodeDepart>
<Verification>

```python
assert rangs == ["Zoé", "Noé", "Inès", "Tom", "Léa"], "rangs doit valoir ['Zoé', 'Noé', 'Inès', 'Tom', 'Léa']."
assert PROGRAMME.count("Léa") == 1 and PROGRAMME.count("Zoé") == 1, "Échanger par les indices, sans réécrire les prénoms."
assert "rangs[0]" in PROGRAMME, "Utiliser l'indice de la première case."
assert SORTIE.strip() == "['Zoé', 'Noé', 'Inès', 'Tom', 'Léa']", "Afficher la liste après l'échange."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-1-5" label="1.5 [Indices] - Réserver des places" type="python">
<Enonce>
### Réserver des places

Une petite salle a 8 places, numérotées de 0 à 7.

1. Créer, **en une ligne**, la liste `places` qui contient 8 fois le texte `"libre"`.
2. Les numéros des places réservées sont dans la liste `reservees`, déjà écrite dans l'éditeur : `reservees = [0, 3, 7]`. Avec une boucle sur `reservees`, passer chacune de ces places à `"prise"`.
3. Afficher `places`.

Les textes `"libre"` et `"prise"` ne sont écrits qu'une seule fois chacun.

<PostIt>

- `[0] * 5` → `[0, 0, 0, 0, 0]` : une liste de 5 cases identiques
- `["libre"] * 3` → `['libre', 'libre', 'libre']`
- les valeurs d'une liste peuvent servir d'indices pour une autre liste : `for i in reservees: places[i] = ...`

</PostIt>

<Indices>
<Indice>

`places = ["libre"] * 8` crée la liste en une ligne.

</Indice>
<Indice>

Dans `for numero in reservees:`, `numero` vaut 0, puis 3, puis 7 : c'est l'indice de la case à modifier dans `places`.

</Indice>
<Indice>

```text
places ← ["libre"] × 8
POUR numero DANS reservees
    places[numero] ← "prise"
AFFICHER places
```

</Indice>
</Indices>

<Correction>

```python
reservees = [0, 3, 7]
places = ["libre"] * 8
for numero in reservees:
    places[numero] = "prise"
print(places)
```

</Correction>
</Enonce>
<CodeDepart>

```python
reservees = [0, 3, 7]
```

</CodeDepart>
<Verification>

```python
assert len(places) == 8, "places doit avoir 8 cases."
assert places == ["prise", "libre", "libre", "prise", "libre", "libre", "libre", "prise"], "Les places 0, 3 et 7 sont prises, les autres libres."
assert PROGRAMME.count('"libre"') + PROGRAMME.count("'libre'") == 1, "Créer places en une ligne : [\"libre\"] * 8."
assert PROGRAMME.count('"prise"') + PROGRAMME.count("'prise'") == 1, "Écrire \"prise\" une seule fois, dans une boucle sur reservees."
assert "for" in PROGRAMME, "Parcourir reservees avec une boucle for."
assert SORTIE.strip() == str(places), "Afficher places à la fin."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-2-1" label="2.1 [Parcours] - Liste de courses" type="python">
<Enonce>
### Liste de courses

La liste `courses` est déjà écrite dans l'éditeur :

```python
courses = ["pain", "lait", "œufs", "pommes"]
```

Afficher chaque article sur sa ligne, précédé d'un tiret, puis le nombre d'articles :

```text
- pain
- lait
- œufs
- pommes
4 articles
```

Le programme doit encore marcher si on ajoute un article à la liste : rien n'est recopié à la main.

<PostIt>

- `for article in courses:` : `article` prend chaque **valeur** de la liste, dans l'ordre
- le corps de la boucle est indenté : il est répété pour chaque valeur
- ce qui est après la boucle (non indenté) n'est exécuté qu'une fois
- `print("-", article)` affiche `- pain` (un espace entre les morceaux)

</PostIt>

<Indices>
<Indice>

Une boucle `for article in courses:` avec un seul `print` à l'intérieur affiche les quatre lignes.

</Indice>
<Indice>

Le nombre d'articles s'affiche après la boucle, avec `len(courses)`.

</Indice>
<Indice>

```text
POUR article DANS courses
    AFFICHER "-", article
AFFICHER longueur(courses), "articles"
```

</Indice>
</Indices>

<Correction>

```python
courses = ["pain", "lait", "œufs", "pommes"]
for article in courses:
    print("-", article)
print(len(courses), "articles")
```

</Correction>
</Enonce>
<CodeDepart>

```python
courses = ["pain", "lait", "œufs", "pommes"]
```

</CodeDepart>
<Verification>

```python
lignes = [ligne.strip() for ligne in SORTIE.strip().split("\n")]
assert lignes[:4] == ["- pain", "- lait", "- œufs", "- pommes"], "Afficher chaque article précédé de « - », un par ligne."
assert lignes[4:] == ["4 articles"], "Terminer par « 4 articles », affiché une seule fois après la boucle."
assert "for" in PROGRAMME, "Parcourir la liste avec une boucle for."
assert PROGRAMME.count("pain") == 1, "Afficher les articles depuis la liste, sans les recopier."
assert "len(" in PROGRAMME, "Compter les articles avec len."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-2-2" label="2.2 [Parcours] - Podium" type="python">
<Enonce>
### Podium

La liste `podium` est déjà écrite dans l'éditeur :

```python
podium = ["Aya", "Malo", "Sami"]
```

Afficher le classement, avec la place de chacun (la place est l'indice plus 1) :

```text
1 : Aya
2 : Malo
3 : Sami
```

Parcourir la liste **par les indices**, avec `range` et `len`.

<PostIt>

- `for i in range(len(liste)):` : `i` prend chaque **indice**, de `0` à `len(liste) - 1`
- dans la boucle, `liste[i]` est la valeur de la case `i`
- parcours par indices : utile quand on a besoin de la position, pas seulement de la valeur
- `range(3)` → 0, 1, 2 : la borne n'est jamais atteinte

</PostIt>

<Indices>
<Indice>

`range(len(podium))` donne 0, 1, 2 : les trois indices de la liste.

</Indice>
<Indice>

La place à afficher est `i + 1` ; le prénom est `podium[i]`.

</Indice>
<Indice>

```text
POUR i ALLANT DE 0 À longueur(podium) - 1
    AFFICHER i + 1, ":", podium[i]
```

</Indice>
</Indices>

<Correction>

```python
podium = ["Aya", "Malo", "Sami"]
for i in range(len(podium)):
    print(i + 1, ":", podium[i])
```

</Correction>
</Enonce>
<CodeDepart>

```python
podium = ["Aya", "Malo", "Sami"]
```

</CodeDepart>
<Verification>

```python
lignes = [ligne.strip() for ligne in SORTIE.strip().split("\n")]
assert lignes == ["1 : Aya", "2 : Malo", "3 : Sami"], "Afficher « 1 : Aya », « 2 : Malo », « 3 : Sami », un par ligne."
assert "range(" in PROGRAMME and "len(" in PROGRAMME, "Parcourir les indices avec range(len(podium))."
assert "podium[" in PROGRAMME, "Lire chaque prénom avec podium[i]."
assert PROGRAMME.count("Aya") == 1, "Afficher les prénoms depuis la liste, sans les recopier."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-2-3" label="2.3 [Parcours] - Somme et moyenne" type="python">
<Enonce>
### Somme et moyenne

La liste `notes` est déjà écrite dans l'éditeur :

```python
notes = [14, 9, 17, 11, 12, 15]
```

1. Calculer dans `somme` le total des notes, avec une boucle (sans `sum`).
2. Calculer dans `moyenne` la moyenne des notes.
3. Afficher `Moyenne : 13.0`.

<PostIt>

- un **accumulateur** : `total = 0` avant la boucle, `total = total + valeur` dans la boucle
- l'accumulateur s'initialise **avant** la boucle : à l'intérieur, il serait remis à 0 à chaque tour
- moyenne = somme ÷ nombre de valeurs : `total / len(liste)`
- `/` donne toujours un nombre à virgule : `78 / 6` → `13.0`

</PostIt>

<Indices>
<Indice>

`somme = 0` avant la boucle, puis `somme = somme + note` pour chaque note.

</Indice>
<Indice>

La moyenne se calcule une seule fois, après la boucle : `somme / len(notes)`.

</Indice>
<Indice>

```text
somme ← 0
POUR note DANS notes
    somme ← somme + note
moyenne ← somme / longueur(notes)
AFFICHER "Moyenne :", moyenne
```

</Indice>
</Indices>

<Correction>

```python
notes = [14, 9, 17, 11, 12, 15]
somme = 0
for note in notes:
    somme = somme + note
moyenne = somme / len(notes)
print("Moyenne :", moyenne)
```

</Correction>
</Enonce>
<CodeDepart>

```python
notes = [14, 9, 17, 11, 12, 15]
```

</CodeDepart>
<Verification>

```python
assert somme == 78, "somme : le total des notes, 78."
assert moyenne == 13, "moyenne : somme / len(notes), soit 13.0."
assert "sum(" not in PROGRAMME, "Calculer la somme avec une boucle, sans sum."
assert "for" in PROGRAMME, "Parcourir les notes avec une boucle for."
assert "len(" in PROGRAMME, "Diviser par len(notes) plutôt que par 6."
assert "78" not in PROGRAMME and "13" not in PROGRAMME, "Calculer les résultats plutôt que les écrire."
assert SORTIE.strip() == "Moyenne : 13.0", "Afficher « Moyenne : 13.0 »."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-2-4" label="2.4 [Parcours] - Matins de gel" type="python">
<Enonce>
### Matins de gel

La liste `releves` contient la température relevée chaque matin d'une semaine d'hiver ; elle est déjà écrite dans l'éditeur :

```python
releves = [2, -3, 0, -1, 4, -5, 1]
```

1. Ranger dans `nb_gel` le nombre de matins où la température est strictement négative.
2. Ranger dans `plus_froid` la température la plus basse de la semaine, sans utiliser `min`.

Un seul parcours de la liste suffit pour les deux.

<PostIt>

- un **compteur** : `compteur = 0` avant la boucle, `compteur = compteur + 1` quand la condition est vraie
- le **minimum** : partir de la première valeur, `mini = liste[0]`, puis la remplacer à chaque valeur plus petite
- partir de `mini = 0` est un piège : si toutes les valeurs sont positives, le résultat est faux

</PostIt>

<Indices>
<Indice>

Dans la boucle, `if t < 0:` ajoute 1 au compteur.

</Indice>
<Indice>

Une deuxième condition, indépendante de la première (`if`, pas `elif`) : `if t < plus_froid:` remplace `plus_froid` par `t`.

</Indice>
<Indice>

```text
nb_gel ← 0
plus_froid ← releves[0]
POUR t DANS releves
    SI t < 0 ALORS nb_gel ← nb_gel + 1
    SI t < plus_froid ALORS plus_froid ← t
```

</Indice>
</Indices>

<Correction>

```python
releves = [2, -3, 0, -1, 4, -5, 1]
nb_gel = 0
plus_froid = releves[0]
for t in releves:
    if t < 0:
        nb_gel = nb_gel + 1
    if t < plus_froid:
        plus_froid = t
```

</Correction>
</Enonce>
<CodeDepart>

```python
releves = [2, -3, 0, -1, 4, -5, 1]
```

</CodeDepart>
<Verification>

```python
assert nb_gel == 3, "nb_gel : 3 matins sous zéro (-3, -1 et -5) ; 0 n'est pas strictement négatif."
assert plus_froid == -5, "plus_froid : la température la plus basse, -5."
assert "min(" not in PROGRAMME, "Chercher le minimum avec la boucle, sans min."
assert "for" in PROGRAMME, "Parcourir les relevés avec une boucle for."
assert PROGRAMME.count("-5") == 1, "Trouver -5 avec la boucle plutôt que l'écrire."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-2-5" label="2.5 [Parcours] - Jours en hausse" type="python">
<Enonce>
### Jours en hausse

La liste `visites` donne le nombre de visiteurs d'un musée, jour après jour ; elle est déjà écrite dans l'éditeur :

```python
visites = [120, 135, 128, 150, 160, 155, 170]
```

1. Ranger dans `hausses` le nombre de jours où il y a eu **plus** de visiteurs que la veille.
2. Ranger dans `plus_forte` la plus forte augmentation d'un jour au suivant (ici, 22 : de 128 à 150).

Chaque valeur est comparée à sa voisine : le parcours se fait par les indices.

<PostIt>

- comparer deux voisins : `liste[i]` et `liste[i + 1]`
- `i + 1` doit rester un indice valide : `for i in range(len(liste) - 1):`
- avec `range(len(liste))`, le dernier tour lit `liste[len(liste)]` : `IndexError`

</PostIt>

<Indices>
<Indice>

L'écart entre un jour et le suivant vaut `visites[i + 1] - visites[i]` : il y a hausse quand cet écart est positif.

</Indice>
<Indice>

`plus_forte` peut partir de 0 et être remplacé à chaque écart plus grand.

</Indice>
<Indice>

```text
hausses ← 0
plus_forte ← 0
POUR i ALLANT DE 0 À longueur(visites) - 2
    ecart ← visites[i + 1] - visites[i]
    SI ecart > 0 ALORS hausses ← hausses + 1
    SI ecart > plus_forte ALORS plus_forte ← ecart
```

</Indice>
</Indices>

<Correction>

```python
visites = [120, 135, 128, 150, 160, 155, 170]
hausses = 0
plus_forte = 0
for i in range(len(visites) - 1):
    ecart = visites[i + 1] - visites[i]
    if ecart > 0:
        hausses = hausses + 1
    if ecart > plus_forte:
        plus_forte = ecart
```

</Correction>
</Enonce>
<CodeDepart>

```python
visites = [120, 135, 128, 150, 160, 155, 170]
```

</CodeDepart>
<Verification>

```python
assert hausses == 4, "hausses : 4 jours en hausse (135, 150, 160 et 170)."
assert plus_forte == 22, "plus_forte : la plus forte augmentation, de 128 à 150."
assert "range(" in PROGRAMME, "Parcourir les indices avec range."
assert "+ 1]" in PROGRAMME or "+1]" in PROGRAMME, "Comparer visites[i] à sa voisine visites[i + 1]."
assert "22" not in PROGRAMME, "Calculer la plus forte hausse plutôt que l'écrire."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-3-1" label="3.1 [Construire] - Liste des carrés" type="python">
<Enonce>
### Liste des carrés

Construire la liste `carres` des carrés des entiers de 1 à 10 :

```python
[1, 4, 9, 16, 25, 36, 49, 64, 81, 100]
```

Partir d'une liste vide et la remplir dans une boucle, avec `append`.

<PostIt>

- `liste = []` : une liste vide
- `liste.append(valeur)` : ajoute `valeur` **à la fin** de la liste
- `append` modifie la liste et ne renvoie rien : écrire `liste = liste.append(v)` met `None` dans `liste`
- `range(1, 11)` → 1, 2, …, 10

</PostIt>

<Indices>
<Indice>

`carres = []` avant la boucle ; la boucle parcourt `range(1, 11)`.

</Indice>
<Indice>

Dans la boucle : `carres.append(n * n)`.

</Indice>
<Indice>

```text
carres ← liste vide
POUR n ALLANT DE 1 À 10
    ajouter n × n à la fin de carres
```

</Indice>
</Indices>

<Correction>

```python
carres = []
for n in range(1, 11):
    carres.append(n * n)
```

</Correction>
</Enonce>
<Verification>

```python
assert carres == [1, 4, 9, 16, 25, 36, 49, 64, 81, 100], "carres : les carrés de 1 à 10, dans l'ordre."
assert ".append(" in PROGRAMME, "Remplir la liste avec append."
assert "100" not in PROGRAMME and "81" not in PROGRAMME, "Calculer les carrés plutôt que les écrire."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-3-2" label="3.2 [Construire] - Trier les âges" type="python">
<Enonce>
### Trier les âges

La liste `ages` est déjà écrite dans l'éditeur :

```python
ages = [15, 19, 17, 22, 16, 18, 30]
```

Construire, **en un seul parcours** de `ages` :

- la liste `majeurs` des âges supérieurs ou égaux à 18 ;
- la liste `mineurs` des autres âges.

Les âges gardent leur ordre de départ.

<PostIt>

- **filtrer** : partir d'une liste vide et n'ajouter que les valeurs qui vérifient une condition
- `if condition:` … `else:` … dans la boucle : chaque valeur va dans l'une **ou** l'autre liste
- `>=` : supérieur ou égal

</PostIt>

<Indices>
<Indice>

Les deux listes commencent vides, avant la boucle.

</Indice>
<Indice>

Dans la boucle, `if age >= 18:` ajoute à `majeurs`, `else:` ajoute à `mineurs`.

</Indice>
<Indice>

```text
majeurs ← liste vide
mineurs ← liste vide
POUR age DANS ages
    SI age ≥ 18 ALORS ajouter age à majeurs
    SINON ajouter age à mineurs
```

</Indice>
</Indices>

<Correction>

```python
ages = [15, 19, 17, 22, 16, 18, 30]
majeurs = []
mineurs = []
for age in ages:
    if age >= 18:
        majeurs.append(age)
    else:
        mineurs.append(age)
```

</Correction>
</Enonce>
<CodeDepart>

```python
ages = [15, 19, 17, 22, 16, 18, 30]
```

</CodeDepart>
<Verification>

```python
assert majeurs == [19, 22, 18, 30], "majeurs : [19, 22, 18, 30] ; 18 est majeur (>=)."
assert mineurs == [15, 17, 16], "mineurs : [15, 17, 16], dans l'ordre de départ."
assert PROGRAMME.count("for ") == 1, "Un seul parcours : une seule boucle for, avec if / else."
assert ".append(" in PROGRAMME, "Remplir les listes avec append."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-3-3" label="3.3 [Construire] - En compréhension" type="python">
<Enonce>
### En compréhension

La liste `prix` est déjà écrite dans l'éditeur :

```python
prix = [12, 5, 30, 8]
```

Ce programme construit les prix soldés de moitié :

```python
prix_soldes = []
for p in prix:
    prix_soldes.append(p / 2)
```

1. Construire `prix_soldes` en **une seule ligne**, par compréhension.
2. Construire de la même façon `etiquettes`, la liste des textes `"12 €"`, `"5 €"`, `"30 €"`, `"8 €"`.

`append` n'est pas utilisé.

<PostIt>

- `[expression for x in liste]` : la liste des `expression`, calculée pour chaque `x`
- `[x * 2 for x in [1, 2, 3]]` → `[2, 4, 6]`
- `[str(x) for x in [1, 2]]` → `['1', '2']`
- `str(12) + " €"` → `"12 €"` : convertir en texte avant de coller

</PostIt>

<Indices>
<Indice>

L'expression qui était dans `append(…)` passe au début de la compréhension : `[p / 2 for p in prix]`.

</Indice>
<Indice>

Pour une étiquette, l'expression est `str(p) + " €"`.

</Indice>
<Indice>

```text
prix_soldes ← [p / 2 POUR p DANS prix]
etiquettes ← [texte(p) + " €" POUR p DANS prix]
```

</Indice>
</Indices>

<Correction>

```python
prix = [12, 5, 30, 8]
prix_soldes = [p / 2 for p in prix]
etiquettes = [str(p) + " €" for p in prix]
```

</Correction>
</Enonce>
<CodeDepart>

```python
prix = [12, 5, 30, 8]
```

</CodeDepart>
<Verification>

```python
assert prix_soldes == [6, 2.5, 15, 4], "prix_soldes : chaque prix divisé par 2."
assert etiquettes == ["12 €", "5 €", "30 €", "8 €"], "etiquettes : chaque prix suivi d'un espace et de « € »."
assert "append" not in PROGRAMME, "Construire les listes par compréhension, sans append."
assert PROGRAMME.count("for ") == 2, "Une compréhension par liste : [… for p in prix]."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-3-4" label="3.4 [Construire] - Compréhension avec condition" type="python">
<Enonce>
### Compréhension avec condition

La liste `animaux` est déjà écrite dans l'éditeur :

```python
animaux = ["chat", "hippopotame", "loup", "renard", "ours", "écureuil"]
```

Construire par compréhension, une ligne chacune :

1. `longueurs` : le nombre de lettres de chaque nom → `[4, 11, 4, 6, 4, 8]` ;
2. `courts` : les noms de 4 lettres ou moins → `["chat", "loup", "ours"]` ;
3. `initiales` : la première lettre de chaque nom de plus de 4 lettres → `["h", "r", "é"]`.

<PostIt>

- `[expression for x in liste if condition]` : ne garde que les `x` qui vérifient la condition
- `[x for x in [3, 8, 1] if x > 2]` → `[3, 8]`
- `len("chat")` → `4` ; `"chat"[0]` → `"c"` : un texte se lit aussi par indices

</PostIt>

<Indices>
<Indice>

`longueurs` n'a pas de condition : `[len(a) for a in animaux]`.

</Indice>
<Indice>

Pour `initiales`, l'expression est `a[0]` et la condition `len(a) > 4`.

</Indice>
<Indice>

```text
longueurs ← [longueur(a) POUR a DANS animaux]
courts ← [a POUR a DANS animaux SI longueur(a) ≤ 4]
initiales ← [a[0] POUR a DANS animaux SI longueur(a) > 4]
```

</Indice>
</Indices>

<Correction>

```python
animaux = ["chat", "hippopotame", "loup", "renard", "ours", "écureuil"]
longueurs = [len(a) for a in animaux]
courts = [a for a in animaux if len(a) <= 4]
initiales = [a[0] for a in animaux if len(a) > 4]
```

</Correction>
</Enonce>
<CodeDepart>

```python
animaux = ["chat", "hippopotame", "loup", "renard", "ours", "écureuil"]
```

</CodeDepart>
<Verification>

```python
assert longueurs == [4, 11, 4, 6, 4, 8], "longueurs : len de chaque nom."
assert courts == ["chat", "loup", "ours"], "courts : les noms de 4 lettres ou moins (<= 4)."
assert initiales == ["h", "r", "é"], "initiales : a[0] pour chaque nom de plus de 4 lettres."
assert "append" not in PROGRAMME, "Construire les listes par compréhension, sans append."
assert PROGRAMME.count(" if ") >= 2, "courts et initiales filtrent avec if dans la compréhension."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-3-5" label="3.5 [Construire] - Le chemin du retour" type="python">
<Enonce>
### Le chemin du retour

La liste `aller` donne les étapes d'une randonnée ; elle est déjà écrite dans l'éditeur :

```python
aller = ["parking", "pont", "refuge", "col", "sommet"]
```

Construire la liste `retour`, qui contient les mêmes étapes dans l'ordre inverse, en parcourant `aller` **de la fin vers le début** par ses indices. La liste `aller` ne doit pas être modifiée.

`reverse`, `reversed` et `[::-1]` ne sont pas utilisés.

<PostIt>

- `range(debut, fin, pas)` : de `debut` jusqu'à `fin` **exclue**, de `pas` en `pas`
- `range(4, -1, -1)` → 4, 3, 2, 1, 0
- le dernier indice d'une liste est `len(liste) - 1`
- `append` ajoute à la fin : en lisant `aller` à l'envers, `retour` se remplit dans le bon ordre

</PostIt>

<Indices>
<Indice>

Les indices de `aller`, du dernier au premier : `range(len(aller) - 1, -1, -1)`.

</Indice>
<Indice>

Pour chaque indice `i`, ajouter `aller[i]` à la fin de `retour`.

</Indice>
<Indice>

```text
retour ← liste vide
POUR i ALLANT DE longueur(aller) - 1 À 0 PAR PAS DE -1
    ajouter aller[i] à la fin de retour
```

</Indice>
</Indices>

<Correction>

```python
aller = ["parking", "pont", "refuge", "col", "sommet"]
retour = []
for i in range(len(aller) - 1, -1, -1):
    retour.append(aller[i])
```

</Correction>
</Enonce>
<CodeDepart>

```python
aller = ["parking", "pont", "refuge", "col", "sommet"]
```

</CodeDepart>
<Verification>

```python
assert retour == ["sommet", "col", "refuge", "pont", "parking"], "retour : les étapes de aller, du sommet au parking."
assert aller == ["parking", "pont", "refuge", "col", "sommet"], "La liste aller ne doit pas être modifiée."
assert "reverse" not in PROGRAMME and "::" not in PROGRAMME, "Construire retour avec une boucle, sans reverse, reversed ni [::-1]."
assert "range(" in PROGRAMME and "aller[" in PROGRAMME, "Parcourir les indices de aller avec range."
assert PROGRAMME.count("sommet") == 1, "Construire retour à partir de aller, sans réécrire les étapes."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-4-1" label="4.1 [Fonctions] - Le maximum" type="python">
<Enonce>
### Le maximum

Écrire la fonction `maximum(liste)` qui renvoie la plus grande valeur d'une liste de nombres **non vide**, sans utiliser `max`.

```python
>>> maximum([3, 8, 1, 6])
8
>>> maximum([-4, -2, -9])
-2
```

<PostIt>

- `def maximum(liste):` : la liste arrive en **paramètre**, la fonction ne lit pas de variable extérieure
- `return valeur` renvoie le résultat ; `print` ne fait que l'afficher
- pour un maximum, partir de `liste[0]`, pas de `0` : une liste de négatifs donnerait 0
- tester avec quelques appels : `print(maximum([3, 8, 1]))`

</PostIt>

<Indices>
<Indice>

`plus_grand = liste[0]` avant la boucle ; chaque valeur plus grande le remplace.

</Indice>
<Indice>

Le `return` vient après la boucle, quand toutes les valeurs ont été vues.

</Indice>
<Indice>

```text
FONCTION maximum(liste)
    plus_grand ← liste[0]
    POUR x DANS liste
        SI x > plus_grand ALORS plus_grand ← x
    RENVOYER plus_grand
```

</Indice>
</Indices>

<Correction>

```python
def maximum(liste: list) -> int:
    plus_grand = liste[0]
    for x in liste:
        if x > plus_grand:
            plus_grand = x
    return plus_grand
```

</Correction>
</Enonce>
<Verification>

```python
assert maximum([3, 8, 1, 6]) == 8, "maximum([3, 8, 1, 6]) : 8."
assert maximum([-4, -2, -9]) == -2, "maximum([-4, -2, -9]) : -2 ; partir de liste[0], pas de 0."
assert maximum([9, 1, 2]) == 9 and maximum([1, 2, 9]) == 9, "Le maximum peut être en première ou en dernière place."
assert maximum([5]) == 5, "maximum([5]) : 5."
assert "max(" not in PROGRAMME, "Chercher le maximum avec une boucle, sans max."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-4-2" label="4.2 [Fonctions] - Où est la valeur ?" type="python">
<Enonce>
### Où est la valeur ?

Écrire la fonction `indice(liste, valeur)` qui renvoie l'indice de la **première** case qui contient `valeur`, ou `-1` si `valeur` n'est pas dans la liste. La méthode `index` n'est pas utilisée.

```python
>>> indice([4, 7, 1, 7], 7)
1
>>> indice([4, 7, 1, 7], 5)
-1
```

<PostIt>

- `return` **arrête** la fonction aussitôt : utile pour s'arrêter à la première case trouvée
- `-1` ne se renvoie qu'**après** la boucle : toute la liste a été vue sans rien trouver
- un `return -1` dans un `else` de la boucle s'arrêterait dès la première case différente
- l'indice est demandé : parcourir avec `for i in range(len(liste)):`

</PostIt>

<Indices>
<Indice>

Dans la boucle, `if liste[i] == valeur:` renvoie `i` tout de suite.

</Indice>
<Indice>

Si la boucle se termine, la valeur n'a pas été trouvée : `return -1` après la boucle, sans indentation de plus.

</Indice>
<Indice>

```text
FONCTION indice(liste, valeur)
    POUR i ALLANT DE 0 À longueur(liste) - 1
        SI liste[i] = valeur ALORS RENVOYER i
    RENVOYER -1
```

</Indice>
</Indices>

<Correction>

```python
def indice(liste: list, valeur) -> int:
    for i in range(len(liste)):
        if liste[i] == valeur:
            return i
    return -1
```

</Correction>
</Enonce>
<Verification>

```python
assert indice([4, 7, 1, 7], 7) == 1, "indice([4, 7, 1, 7], 7) : 1, la première case qui contient 7."
assert indice([4, 7, 1, 7], 5) == -1, "indice([4, 7, 1, 7], 5) : -1, 5 n'est pas dans la liste."
assert indice([4, 7, 1, 9], 9) == 3, "indice([4, 7, 1, 9], 9) : 3 ; renvoyer -1 seulement après la boucle."
assert indice([3], 3) == 0, "indice([3], 3) : 0."
assert indice([], 3) == -1, "indice([], 3) : -1 pour une liste vide."
assert indice(["a", "b"], "b") == 1, "La fonction marche aussi avec des textes."
assert ".index(" not in PROGRAMME, "Chercher avec une boucle, sans la méthode index."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-4-3" label="4.3 [Fonctions] - La valeur la plus fréquente" type="python">
<Enonce>
### La valeur la plus fréquente

1. Écrire la fonction `compter(liste, valeur)` qui renvoie le nombre de cases de `liste` qui contiennent `valeur`, sans la méthode `count`.
2. Écrire la fonction `plus_frequente(liste)` qui renvoie la valeur qui apparaît le plus souvent dans une liste non vide, en appelant `compter`. En cas d'égalité, elle renvoie celle qui apparaît en premier dans la liste.

```python
>>> compter([1, 2, 1, 1], 1)
3
>>> plus_frequente([3, 1, 3, 2, 1, 3])
3
```

<PostIt>

- une fonction peut en appeler une autre : `plus_frequente` se sert de `compter`
- un compteur dans une fonction : `total = 0`, puis `return total` après la boucle
- garder « le meilleur » : une variable pour la valeur, une pour son score ; remplacer seulement si **strictement** meilleur
- avec `>` (et pas `>=`), en cas d'égalité, la première valeur trouvée est gardée

</PostIt>

<Indices>
<Indice>

`compter` est un compteur : +1 pour chaque case égale à `valeur`.

</Indice>
<Indice>

Dans `plus_frequente`, partir de `meilleure = liste[0]` et de son nombre d'apparitions ; pour chaque `x` de la liste, comparer `compter(liste, x)` à ce nombre.

</Indice>
<Indice>

```text
FONCTION compter(liste, valeur)
    total ← 0
    POUR x DANS liste
        SI x = valeur ALORS total ← total + 1
    RENVOYER total

FONCTION plus_frequente(liste)
    meilleure ← liste[0]
    record ← compter(liste, meilleure)
    POUR x DANS liste
        SI compter(liste, x) > record ALORS
            meilleure ← x
            record ← compter(liste, x)
    RENVOYER meilleure
```

</Indice>
</Indices>

<Correction>

```python
def compter(liste: list, valeur) -> int:
    total = 0
    for x in liste:
        if x == valeur:
            total = total + 1
    return total


def plus_frequente(liste: list):
    meilleure = liste[0]
    record = compter(liste, meilleure)
    for x in liste:
        nombre = compter(liste, x)
        if nombre > record:
            meilleure = x
            record = nombre
    return meilleure
```

</Correction>
</Enonce>
<Verification>

```python
assert compter([1, 2, 1, 1], 1) == 3, "compter([1, 2, 1, 1], 1) : 3."
assert compter([1, 2, 1, 1], 5) == 0 and compter([], 5) == 0, "compter renvoie 0 quand la valeur est absente."
assert compter(["a", "b", "a"], "a") == 2, "compter marche aussi avec des textes."
assert plus_frequente([3, 1, 3, 2, 1, 3]) == 3, "plus_frequente([3, 1, 3, 2, 1, 3]) : 3."
assert plus_frequente(["a", "b", "b"]) == "b", "plus_frequente(['a', 'b', 'b']) : 'b'."
assert plus_frequente([5, 6, 6, 5]) == 5, "En cas d'égalité, renvoyer la valeur qui apparaît en premier."
assert plus_frequente([4]) == 4, "plus_frequente([4]) : 4."
assert ".count(" not in PROGRAMME, "Compter avec une boucle, sans la méthode count."
assert PROGRAMME.count("compter(") >= 2, "plus_frequente appelle compter."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-4-4" label="4.4 [Fonctions] - Modifier ou renvoyer ?" type="python">
<Enonce>
### Modifier ou renvoyer ?

Un bonus de points est ajouté à des notes, sans jamais dépasser 20.

1. Écrire la fonction `avec_bonus(notes, bonus)` qui **renvoie une nouvelle liste** avec le bonus ajouté à chaque note, plafonné à 20. La liste `notes` reçue ne change pas.
2. Écrire la fonction `ajouter_bonus(notes, bonus)` qui **modifie** la liste reçue, case par case, et ne renvoie rien.

```python
>>> notes = [12, 19, 8]
>>> avec_bonus(notes, 2)
[14, 20, 10]
>>> notes
[12, 19, 8]
>>> ajouter_bonus(notes, 2)
>>> notes
[14, 20, 10]
```

<PostIt>

- une liste passée à une fonction n'est **pas copiée** : modifier `notes[i]` dans la fonction modifie la liste de l'appelant
- renvoyer une nouvelle liste : la construire (`nouvelle = []` + `append`, ou compréhension), puis `return nouvelle`
- modifier sur place : `for i in range(len(notes)): notes[i] = …`, sans `return`
- `min(a, 20)` : la plus petite des deux valeurs, donc jamais plus de 20

</PostIt>

<Indices>
<Indice>

Une note plafonnée s'écrit `min(note + bonus, 20)`.

</Indice>
<Indice>

`avec_bonus` remplit une liste neuve ; `ajouter_bonus` a besoin des indices pour remplacer chaque case.

</Indice>
<Indice>

```text
FONCTION avec_bonus(notes, bonus)
    nouvelle ← liste vide
    POUR note DANS notes
        ajouter min(note + bonus, 20) à nouvelle
    RENVOYER nouvelle

FONCTION ajouter_bonus(notes, bonus)
    POUR i ALLANT DE 0 À longueur(notes) - 1
        notes[i] ← min(notes[i] + bonus, 20)
```

</Indice>
</Indices>

<Correction>

```python
def avec_bonus(notes: list, bonus: int) -> list:
    nouvelle = []
    for note in notes:
        nouvelle.append(min(note + bonus, 20))
    return nouvelle


def ajouter_bonus(notes: list, bonus: int) -> None:
    for i in range(len(notes)):
        notes[i] = min(notes[i] + bonus, 20)
```

</Correction>
</Enonce>
<Verification>

```python
n = [12, 19, 8]
r = avec_bonus(n, 2)
assert r == [14, 20, 10], "avec_bonus([12, 19, 8], 2) : [14, 20, 10], plafonné à 20."
assert n == [12, 19, 8], "avec_bonus ne doit pas modifier la liste reçue : construire une nouvelle liste."
assert r is not n, "avec_bonus renvoie une nouvelle liste, pas la liste reçue."
assert avec_bonus([], 3) == [], "avec_bonus([], 3) : []."
m = [12, 19, 8]
resultat = ajouter_bonus(m, 2)
assert m == [14, 20, 10], "ajouter_bonus modifie la liste reçue : [12, 19, 8] devient [14, 20, 10]."
assert resultat is None, "ajouter_bonus ne renvoie rien : pas de return."
p = [20, 0]
ajouter_bonus(p, 5)
assert p == [20, 5], "ajouter_bonus([20, 0], 5) : [20, 5]."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-revlistes-4-5" label="4.5 [Fonctions] - Liste triée ?" type="python">
<Enonce>
### Liste triée ?

Écrire la fonction `est_triee(liste)` qui renvoie `True` si les valeurs de la liste sont rangées dans l'ordre croissant (deux valeurs égales côte à côte sont acceptées), et `False` sinon.

```python
>>> est_triee([1, 2, 2, 5])
True
>>> est_triee([1, 3, 2, 4])
False
```

Une liste vide ou d'une seule valeur est triée. `sort` et `sorted` ne sont pas utilisés.

<PostIt>

- une liste est triée quand **chaque** valeur est inférieure ou égale à sa voisine de droite
- comparer `liste[i]` et `liste[i + 1]` pour `i` dans `range(len(liste) - 1)`
- dès qu'un couple est mal rangé : `return False` ; après la boucle, tous les couples sont bons : `return True`

</PostIt>

<Indices>
<Indice>

Une seule paire mal rangée suffit pour répondre `False`, mais il faut toutes les vérifier pour répondre `True`.

</Indice>
<Indice>

Avec `range(len(liste) - 1)`, une liste vide ou d'une valeur ne fait aucun tour : la fonction renvoie directement `True`.

</Indice>
<Indice>

```text
FONCTION est_triee(liste)
    POUR i ALLANT DE 0 À longueur(liste) - 2
        SI liste[i] > liste[i + 1] ALORS RENVOYER Faux
    RENVOYER Vrai
```

</Indice>
</Indices>

<Correction>

```python
def est_triee(liste: list) -> bool:
    for i in range(len(liste) - 1):
        if liste[i] > liste[i + 1]:
            return False
    return True
```

</Correction>
</Enonce>
<Verification>

```python
assert est_triee([1, 2, 2, 5]) is True, "est_triee([1, 2, 2, 5]) : True ; deux valeurs égales sont acceptées."
assert est_triee([1, 3, 2, 4]) is False, "est_triee([1, 3, 2, 4]) : False."
assert est_triee([1, 2, 3, 0]) is False, "est_triee([1, 2, 3, 0]) : False ; vérifier jusqu'au dernier couple."
assert est_triee([5, 1, 2, 3]) is False, "est_triee([5, 1, 2, 3]) : False."
assert est_triee([]) is True and est_triee([7]) is True, "Une liste vide ou d'une valeur est triée."
assert est_triee(["ane", "chat", "loup"]) is True, "La fonction marche aussi avec des textes."
assert "sort" not in PROGRAMME, "Comparer les voisins avec une boucle, sans sort ni sorted."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
