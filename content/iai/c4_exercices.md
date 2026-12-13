---
title: "Fiche d'exercices : lire, prédire, modifier, compléter"
description: "Huit programmes Python courts à lire, à exécuter à la main, puis à modifier ou à compléter."
level: iai
chapter: "4 · Algorithmes et programmes"
icon: "code"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Difficile**. Chacun part d'un programme déjà écrit, chargé dans l'éditeur : le lire, **prédire sur papier** ce qu'il affiche (avec un tableau d'état si besoin), l'exécuter pour vérifier, puis le modifier ou le compléter.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne le pseudo-code du programme attendu.
Les noms de variables demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="iai-c4-exercices" courseTitle="Lire, prédire, modifier">

<ExerciseSection id="iai-c4-1-1" label="1.1 [Introduction] - L'échange raté" type="python">
<Enonce>
### L'échange raté

Ce programme devait échanger les valeurs de `a` et de `b` :

```python
a = 4
b = 9
a = b
b = a
print(a, b)
```

1. **Prédire** ce qu'il affiche, en notant les valeurs de `a` et `b` après chaque ligne.
2. **Exécuter** pour vérifier.
3. **Modifier** le programme pour qu'il affiche `9 4`, à l'aide d'une variable `temporaire` qui garde l'ancienne valeur de `a`. Les deux premières lignes ne changent pas.

<PostIt>

- `x = y` : copie la valeur de `y` dans `x` ; l'ancienne valeur de `x` est perdue
- une variable ne contient qu'une valeur à la fois
- les lignes s'exécutent de haut en bas
- l'**état** : les valeurs de toutes les variables à un instant donné

</PostIt>

<Indices>
<Indice>

Après la ligne `a = b`, les deux variables valent 9 : la valeur 4 n'est plus nulle part.

</Indice>
<Indice>

Avant d'écraser `a`, ranger sa valeur dans `temporaire`. Elle servira ensuite pour `b`.

</Indice>
<Indice>

```text
a ← 4
b ← 9
temporaire ← a
a ← b
b ← temporaire
AFFICHER a, b
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction du programme d'origine : 9 9 (la valeur 4 est perdue à la ligne 3)
a = 4
b = 9
temporaire = a
a = b
b = temporaire
print(a, b)
```

</Correction>
</Enonce>
<CodeDepart>

```python
a = 4
b = 9
a = b
b = a
print(a, b)
```

</CodeDepart>
<Verification>

```python
assert a == 9 and b == 4, "À la fin, a vaut 9 et b vaut 4."
assert "9 4" in SORTIE, "Le programme affiche « 9 4 »."
assert "temporaire" in PROGRAMME, "L'échange passe par une variable temporaire."
assert "a = 4" in PROGRAMME and "b = 9" in PROGRAMME, "Les deux premières lignes restent a = 4 et b = 9."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c4-1-2" label="1.2 [Introduction] - Une seule ligne à changer" type="python">
<Enonce>
### Une seule ligne à changer

```python
prix = 12
quantite = 3
total = prix * quantite
remise = 5
total = total - remise
print("À payer :", total)
```

1. **Prédire** l'affichage. La variable `total` prend deux valeurs successives : lesquelles ?
2. **Exécuter** pour vérifier.
3. **Modifier une seule ligne** pour que le programme affiche `À payer : 55`. Le programme garde ses six lignes.

<PostIt>

- `*` : multiplication ; `-` : soustraction
- `total = total - remise` : calcule avec l'ancienne valeur de `total`, puis la remplace
- `print("texte", x)` : affiche le texte, un espace, puis la valeur de `x`

</PostIt>

<Indices>
<Indice>

Le prix et la remise sont fixés. La seule valeur libre est la quantité.

</Indice>
<Indice>

Il faut `prix × quantite − 5 = 55`, donc `12 × quantite = 60`.

</Indice>
<Indice>

```text
prix ← 12
quantite ← 5
total ← prix × quantite
remise ← 5
total ← total − remise
AFFICHER "À payer :", total
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction du programme d'origine : total vaut 36, puis 31 ; affichage « À payer : 31 »
prix = 12
quantite = 5
total = prix * quantite
remise = 5
total = total - remise
print("À payer :", total)
```

</Correction>
</Enonce>
<CodeDepart>

```python
prix = 12
quantite = 3
total = prix * quantite
remise = 5
total = total - remise
print("À payer :", total)
```

</CodeDepart>
<Verification>

```python
assert total == 55, "Le total final vaut 55."
assert "À payer : 55" in SORTIE, "Le programme affiche « À payer : 55 »."
for ligne in ["prix = 12", "total = prix * quantite", "remise = 5", "total = total - remise"]:
    assert ligne in PROGRAMME, f"La ligne « {ligne} » ne change pas."
lignes = [l for l in PROGRAMME.splitlines() if l.strip() and not l.strip().startswith("#")]
assert len(lignes) == 6, "Le programme garde ses six lignes : une seule est modifiée."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c4-2-1" label="2.1 [Facile] - Tarif du cinéma" type="python">
<Enonce>
### Tarif du cinéma

```python
age = int(input("Âge : "))
if age < 12:
    tarif = 5
elif age < 18:
    tarif = 7
else:
    tarif = 9
print("Tarif :", tarif)
```

1. **Prédire** le tarif affiché pour les âges `11`, `12`, `17` et `18`.
2. **Exécuter** avec ces quatre âges pour vérifier.
3. **Modifier** le programme : à partir de 65 ans, le tarif est de 6 €. Les autres tarifs ne changent pas.

<PostIt>

- `if` / `elif` / `else` : seule la **première** condition vraie est suivie
- `<` : strictement inférieur ; `>=` : supérieur ou égal
- les lignes décalées sous un `if` forment son bloc
- `int(input(...))` : lit un nombre entier

</PostIt>

<Indices>
<Indice>

Pour 12, la condition `age < 12` est fausse : la machine passe au test suivant.

</Indice>
<Indice>

Un nouveau cas se place avant le `else` : `elif age >= 65:`. Le placer avant `elif age < 18` marcherait aussi : pourquoi ?

</Indice>
<Indice>

```text
LIRE age (entier)
SI age < 12 ALORS tarif ← 5
SINON SI age < 18 ALORS tarif ← 7
SINON SI age ≥ 65 ALORS tarif ← 6
SINON tarif ← 9
FIN SI
AFFICHER "Tarif :", tarif
```

</Indice>
</Indices>

<Correction>

```python
# Prédictions du programme d'origine : 11 -> 5, 12 -> 7, 17 -> 7, 18 -> 9
age = int(input("Âge : "))
if age < 12:
    tarif = 5
elif age < 18:
    tarif = 7
elif age >= 65:
    tarif = 6
else:
    tarif = 9
print("Tarif :", tarif)
```

</Correction>
</Enonce>
<CodeDepart>

```python
age = int(input("Âge : "))
if age < 12:
    tarif = 5
elif age < 18:
    tarif = 7
else:
    tarif = 9
print("Tarif :", tarif)
```

</CodeDepart>
<Verification>

```python
ENTREES = ["15"]
assert tarif == 7, "15 ans : 7 €."
for age, attendu in [(11, 5), (12, 7), (17, 7), (18, 9), (64, 9), (65, 6), (80, 6), (0, 5)]:
    autre, sortie = relancer([str(age)])
    assert autre["tarif"] == attendu, f"{age} ans : {attendu} €."
autre, sortie = relancer(["70"])
assert "Tarif : 6" in sortie, "Pour 70 ans, le programme affiche « Tarif : 6 »."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c4-2-2" label="2.2 [Facile] - Compter les tours" type="python">
<Enonce>
### Compter les tours

```python
total = 0
for i in range(1, 5):
    total = total + i
print(total)
```

1. **Prédire** l'affichage avec un tableau d'état : une ligne par tour de boucle, avec les valeurs de `i` et de `total`.
2. **Exécuter** pour vérifier.
3. **Modifier** le programme pour qu'il additionne les entiers de 1 à 10 **inclus**.
4. **Compléter** : une variable `tours`, qui vaut 0 avant la boucle, augmente de 1 à chaque tour. L'afficher après la boucle.

<PostIt>

- `range(a, b)` : les entiers de `a` à `b - 1` (`b` est exclu)
- le bloc décalé sous le `for` est répété à chaque tour
- un compteur : `n = 0` avant la boucle, `n = n + 1` dedans
- un `print` sans décalage, après la boucle, ne s'exécute qu'une fois

</PostIt>

<Indices>
<Indice>

`range(1, 5)` donne 1, 2, 3, 4 : la boucle fait 4 tours, et 5 n'est pas ajouté.

</Indice>
<Indice>

Pour aller jusqu'à 10 inclus, la fin du `range` doit être 11. Le compteur `tours` se crée à côté de `total`.

</Indice>
<Indice>

```text
total ← 0
tours ← 0
POUR i ALLANT DE 1 À 10
    total ← total + i
    tours ← tours + 1
FIN POUR
AFFICHER total
AFFICHER tours
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction du programme d'origine : 10 (1 + 2 + 3 + 4, car 5 est exclu)
total = 0
tours = 0
for i in range(1, 11):
    total = total + i
    tours = tours + 1
print(total)
print(tours)
```

</Correction>
</Enonce>
<CodeDepart>

```python
total = 0
for i in range(1, 5):
    total = total + i
print(total)
```

</CodeDepart>
<Verification>

```python
assert total == 55, "La somme de 1 à 10 vaut 55."
assert tours == 10, "La boucle fait 10 tours."
lignes = [l.strip() for l in SORTIE.strip().splitlines()]
assert "55" in lignes and "10" in lignes, "Le programme affiche 55 puis 10."
assert "for" in PROGRAMME and "sum(" not in PROGRAMME, "Le calcul se fait avec la boucle for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c4-3-1" label="3.1 [Moyen] - Moyenne de notes" type="python">
<Enonce>
### Moyenne de notes

```python
notes = [12, 8, 15, 9, 16]
total = 0
nombre = 0
for note in notes:
    total = total + note
    nombre = nombre + 1
moyenne = total / nombre
print("Moyenne :", moyenne)
```

1. **Prédire** l'affichage exact. Attention : une division `/` donne toujours un nombre à virgule.
2. **Exécuter** pour vérifier.
3. **Compléter** : une variable `sous_10` compte les notes **strictement** inférieures à 10. Après la boucle, afficher `Notes sous 10 :` suivi de ce nombre. La liste des notes ne change pas.

<PostIt>

- `for note in notes:` : `note` prend tour à tour chaque valeur de la liste
- un `if` peut se placer dans une boucle : double décalage
- `<` : strictement inférieur (10 n'est pas compté)
- `12 / 1` donne `12.0`, pas `12`

</PostIt>

<Indices>
<Indice>

Le compteur `sous_10` se crée avant la boucle, comme `total` et `nombre`.

</Indice>
<Indice>

Dans la boucle, ajouter un test sur `note`. Seules les notes qui le vérifient augmentent le compteur.

</Indice>
<Indice>

```text
notes ← [12, 8, 15, 9, 16]
total ← 0
nombre ← 0
sous_10 ← 0
POUR CHAQUE note DE notes
    total ← total + note
    nombre ← nombre + 1
    SI note < 10 ALORS sous_10 ← sous_10 + 1 FIN SI
FIN POUR
moyenne ← total / nombre
AFFICHER "Moyenne :", moyenne
AFFICHER "Notes sous 10 :", sous_10
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction du programme d'origine : « Moyenne : 12.0 » (60 / 5)
notes = [12, 8, 15, 9, 16]
total = 0
nombre = 0
sous_10 = 0
for note in notes:
    total = total + note
    nombre = nombre + 1
    if note < 10:
        sous_10 = sous_10 + 1
moyenne = total / nombre
print("Moyenne :", moyenne)
print("Notes sous 10 :", sous_10)
```

</Correction>
</Enonce>
<CodeDepart>

```python
notes = [12, 8, 15, 9, 16]
total = 0
nombre = 0
for note in notes:
    total = total + note
    nombre = nombre + 1
moyenne = total / nombre
print("Moyenne :", moyenne)
```

</CodeDepart>
<Verification>

```python
LISTE = "[12, 8, 15, 9, 16]"
assert LISTE in PROGRAMME, "La liste des notes reste [12, 8, 15, 9, 16]."
assert moyenne == 12.0, "La moyenne vaut toujours 12.0."
assert sous_10 == 2, "Deux notes sont sous 10 : 8 et 9."
assert "Notes sous 10 : 2" in SORTIE, "Le programme affiche « Notes sous 10 : 2 »."
for autres, attendu in [("[10, 9.5, 3, 20]", 2), ("[10, 11, 14]", 0), ("[1, 2, 3]", 3)]:
    essai = {"print": lambda *args, **kwargs: None}
    exec(PROGRAMME.replace(LISTE, autres), essai)
    assert essai["sous_10"] == attendu, f"Avec les notes {autres} : {attendu} sous 10."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c4-3-2" label="3.2 [Moyen] - Le renard dans l'escalier" type="python">
<Enonce>
### Le renard dans l'escalier

Un renard monte un escalier de `marches` marches, trois marches par saut.

```python
marches = int(input("Nombre de marches : "))
hauteur = 0
sauts = 0
while hauteur < marches:
    hauteur = hauteur + 3
    sauts = sauts + 1
print(sauts, "sauts, hauteur", hauteur)
```

1. **Prédire** l'affichage pour `20` marches, avec un tableau d'état (`hauteur` et `sauts` après chaque tour). Prédire aussi pour `0` marche.
2. **Exécuter** pour vérifier.
3. **Modifier** : les marches sont glissantes. Après chaque saut de 3 marches, le renard redescend d'une marche. Prédire le nouveau nombre de sauts pour 20 marches avant d'exécuter.

<PostIt>

- `while condition:` : le bloc est répété **tant que** la condition est vraie
- la condition est testée avant chaque tour : si elle est fausse dès le départ, aucun tour n'a lieu
- une boucle « tant que » s'arrête seulement si une variable du test change dans le bloc

</PostIt>

<Indices>
<Indice>

Pour 20 marches, la hauteur passe par 3, 6, 9… La boucle s'arrête dès que la hauteur atteint ou dépasse 20.

</Indice>
<Indice>

La glissade est une ligne de plus dans la boucle, après le saut : la hauteur diminue de 1.

</Indice>
<Indice>

```text
LIRE marches (entier)
hauteur ← 0
sauts ← 0
TANT QUE hauteur < marches
    hauteur ← hauteur + 3
    hauteur ← hauteur − 1
    sauts ← sauts + 1
FIN TANT QUE
AFFICHER sauts, "sauts, hauteur", hauteur
```

</Indice>
</Indices>

<Correction>

```python
# Prédictions du programme d'origine : 20 marches -> 7 sauts, hauteur 21 ; 0 marche -> 0 saut, hauteur 0
# Avec la glissade, 20 marches -> 10 sauts, hauteur 20
marches = int(input("Nombre de marches : "))
hauteur = 0
sauts = 0
while hauteur < marches:
    hauteur = hauteur + 3
    hauteur = hauteur - 1
    sauts = sauts + 1
print(sauts, "sauts, hauteur", hauteur)
```

</Correction>
</Enonce>
<CodeDepart>

```python
marches = int(input("Nombre de marches : "))
hauteur = 0
sauts = 0
while hauteur < marches:
    hauteur = hauteur + 3
    sauts = sauts + 1
print(sauts, "sauts, hauteur", hauteur)
```

</CodeDepart>
<Verification>

```python
ENTREES = ["20"]
assert sauts == 10 and hauteur == 20, "20 marches glissantes : 10 sauts, hauteur 20."
for n, s, h in [(7, 4, 8), (1, 1, 2), (0, 0, 0), (100, 50, 100)]:
    autre, _ = relancer([str(n)])
    assert autre["sauts"] == s and autre["hauteur"] == h, f"{n} marches : {s} sauts, hauteur {h}."
assert "while" in PROGRAMME, "Le programme garde sa boucle while."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c4-4-1" label="4.1 [Difficile] - Comparer tout le monde" type="python">
<Enonce>
### Comparer tout le monde

Pour repérer des doublons dans une liste d'élèves, un programme compare chaque élève à chacun des autres, une seule fois par paire. Il reste à compter les comparaisons.

```python
taille = int(input("Nombre d'élèves : "))
comparaisons = 0
for i in range(taille):
    for j in range(i + 1, taille):
        ...
print(taille, "élèves :", comparaisons, "comparaisons")
```

1. **Prédire** le nombre de comparaisons pour 4 élèves, numérotés 0, 1, 2, 3, en écrivant toutes les paires `(i, j)` parcourues.
2. **Compléter** : remplacer `...` par une instruction qui augmente `comparaisons` de 1.
3. **Exécuter** pour 10, 100 et 1 000 élèves et noter les résultats dans un tableau. Quand le nombre d'élèves est multiplié par 10, par combien environ le nombre de comparaisons est-il multiplié ?

<PostIt>

- `...` : une instruction qui ne fait rien, à remplacer
- une boucle dans une boucle : pour **chaque** tour de la boucle extérieure, la boucle intérieure fait **tous** ses tours
- `range(i + 1, taille)` : de `i + 1` à `taille - 1` ; vide si `i + 1` atteint `taille`

</PostIt>

<Indices>
<Indice>

Pour 4 élèves, `i = 0` donne les paires (0, 1), (0, 2), (0, 3). Continuer avec `i = 1`, puis `i = 2`, puis `i = 3`.

</Indice>
<Indice>

L'instruction à écrire est un compteur, au même décalage que `...`.

</Indice>
<Indice>

```text
LIRE taille (entier)
comparaisons ← 0
POUR i ALLANT DE 0 À taille − 1
    POUR j ALLANT DE i + 1 À taille − 1
        comparaisons ← comparaisons + 1
    FIN POUR
FIN POUR
AFFICHER taille, "élèves :", comparaisons, "comparaisons"
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction pour 4 élèves : 6 paires, (0,1) (0,2) (0,3) (1,2) (1,3) (2,3)
# 10 élèves : 45 ; 100 élèves : 4 950 ; 1 000 élèves : 499 500
# Taille multipliée par 10 : environ 100 fois plus de comparaisons
taille = int(input("Nombre d'élèves : "))
comparaisons = 0
for i in range(taille):
    for j in range(i + 1, taille):
        comparaisons = comparaisons + 1
print(taille, "élèves :", comparaisons, "comparaisons")
```

</Correction>
</Enonce>
<CodeDepart>

```python
taille = int(input("Nombre d'élèves : "))
comparaisons = 0
for i in range(taille):
    for j in range(i + 1, taille):
        ...
print(taille, "élèves :", comparaisons, "comparaisons")
```

</CodeDepart>
<Verification>

```python
ENTREES = ["4"]
assert comparaisons == 6, "4 élèves : 6 comparaisons."
for n, c in [(10, 45), (100, 4950), (2, 1), (1, 0), (0, 0)]:
    autre, _ = relancer([str(n)])
    assert autre["comparaisons"] == c, f"{n} élèves : {c} comparaisons."
assert "*" not in PROGRAMME and "//" not in PROGRAMME, "Les comparaisons sont comptées par la boucle, pas calculées par une formule."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c4-4-2" label="4.2 [Difficile] - Couper en deux" type="python">
<Enonce>
### Couper en deux

Le programme cherche un nombre secret entre 1 et `taille`. À chaque essai, il propose le nombre du milieu de l'intervalle restant, puis garde la moitié où se trouve le secret. Deux lignes manquent.

```python
taille = int(input("Nombres de 1 à : "))
secret = int(input("Nombre secret : "))
bas = 1
haut = taille
essais = 0
trouve = False
while not trouve and essais < 100:
    milieu = (bas + haut) // 2
    essais = essais + 1
    if milieu == secret:
        trouve = True
    elif milieu < secret:
        ...
    else:
        ...
if trouve:
    print("Trouvé en", essais, "essais")
else:
    print("Pas trouvé après", essais, "essais")
```

1. **Lire** : à quoi sert la condition `essais < 100` ? Que se passe-t-il si le programme est exécuté tel quel ?
2. **Compléter** les deux lignes `...` : si le milieu est trop petit, le secret est au-dessus ; sinon, il est en dessous.
3. **Prédire** avec un tableau d'état (`bas`, `haut`, `milieu`, `essais`) pour `taille = 100` et `secret = 75`, puis exécuter pour vérifier.
4. Essayer plusieurs secrets entre 1 et 100, puis entre 1 et 1 000 : quel est le plus grand nombre d'essais observé ?

<PostIt>

- `//` : division entière (`7 // 2` vaut `3`)
- `not trouve` : vrai tant que `trouve` vaut `False`
- `and` : les deux conditions doivent être vraies pour continuer
- `...` : une instruction qui ne fait rien, à remplacer

</PostIt>

<Indices>
<Indice>

Tel quel, `bas` et `haut` ne changent jamais : le milieu reste le même, et seule la limite de 100 essais arrête la boucle.

</Indice>
<Indice>

Si `milieu < secret`, tous les nombres de `bas` à `milieu` sont éliminés : la nouvelle borne basse est `milieu + 1`. Dans l'autre cas, la borne haute devient `milieu - 1`.

</Indice>
<Indice>

```text
LIRE taille, secret (entiers)
bas ← 1 ; haut ← taille ; essais ← 0 ; trouve ← FAUX
TANT QUE trouve est FAUX ET essais < 100
    milieu ← (bas + haut) // 2
    essais ← essais + 1
    SI milieu = secret ALORS trouve ← VRAI
    SINON SI milieu < secret ALORS bas ← milieu + 1
    SINON haut ← milieu − 1
    FIN SI
FIN TANT QUE
AFFICHER le résultat
```

</Indice>
</Indices>

<Correction>

```python
# La condition essais < 100 est un garde-fou : sans les deux lignes, la boucle s'arrêterait au 100e essai.
# taille 100, secret 75 : milieu 50 (trop petit, bas = 51), puis milieu 75 : trouvé en 2 essais.
# Au plus 7 essais entre 1 et 100, au plus 10 entre 1 et 1 000.
taille = int(input("Nombres de 1 à : "))
secret = int(input("Nombre secret : "))
bas = 1
haut = taille
essais = 0
trouve = False
while not trouve and essais < 100:
    milieu = (bas + haut) // 2
    essais = essais + 1
    if milieu == secret:
        trouve = True
    elif milieu < secret:
        bas = milieu + 1
    else:
        haut = milieu - 1
if trouve:
    print("Trouvé en", essais, "essais")
else:
    print("Pas trouvé après", essais, "essais")
```

</Correction>
</Enonce>
<CodeDepart>

```python
taille = int(input("Nombres de 1 à : "))
secret = int(input("Nombre secret : "))
bas = 1
haut = taille
essais = 0
trouve = False
while not trouve and essais < 100:
    milieu = (bas + haut) // 2
    essais = essais + 1
    if milieu == secret:
        trouve = True
    elif milieu < secret:
        ...
    else:
        ...
if trouve:
    print("Trouvé en", essais, "essais")
else:
    print("Pas trouvé après", essais, "essais")
```

</CodeDepart>
<Verification>

```python
ENTREES = ["100", "75"]
assert trouve and essais == 2, "Entre 1 et 100, le secret 75 est trouvé en 2 essais."
assert "Trouvé en 2 essais" in SORTIE, "Le programme affiche « Trouvé en 2 essais »."
cent = [relancer(["100", str(s)])[0] for s in range(1, 101)]
assert all(r["trouve"] for r in cent), "Tous les secrets de 1 à 100 sont trouvés."
assert max(r["essais"] for r in cent) == 7, "Entre 1 et 100, jamais plus de 7 essais."
mille = [relancer(["1000", str(s)])[0] for s in (1, 2, 377, 500, 999, 1000)]
assert all(r["trouve"] and r["essais"] <= 10 for r in mille), "Entre 1 et 1 000, au plus 10 essais."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
