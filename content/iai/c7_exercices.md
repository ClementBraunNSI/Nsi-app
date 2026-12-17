---
title: "Fiche d'exercices : entraîner une IA"
description: "Calculer la sortie d'un neurone, lire et modifier un arbre de décision, choisir le meilleur premier test, remplir un tableau croisé des erreurs et calculer un taux de réussite."
level: iai
chapter: "7 · Entraîner une IA"
icon: "clipboard-list"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Moyen**. Chacun part d'un programme déjà écrit, chargé dans l'éditeur : le lire, **prédire sur papier** le résultat, puis compléter ou modifier le programme et l'exécuter pour vérifier.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne le pseudo-code attendu.
Les noms de variables et de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="iai-c7-exercices" courseTitle="Entraîner une IA">

<ExerciseSection id="iai-c7-1-1" label="1.1 [Introduction] - La sortie d'un neurone" type="python">
<Enonce>
### La sortie d'un neurone

Un neurone a deux entrées `x1 = 3` et `x2 = 5`, les poids `p1 = 2` et `p2 = 1`, et le seuil `10`.

1. **Prédire** sur papier la somme pondérée et la sortie du neurone.
2. **Compléter** les deux `...` du programme : `somme` reçoit la somme pondérée, et `sortie` vaut `0` quand la somme n'atteint pas le seuil.
3. **Exécuter** pour vérifier la prédiction.
4. **Modifier** le seuil pour qu'il vaille `12`, prédire la nouvelle sortie, puis exécuter.

<PostIt>

- somme pondérée : chaque entrée multipliée par son poids, puis addition
- sortie : `1` si la somme **atteint** le seuil (`>=`), `0` sinon
- `*` : multiplication en Python
- `...` : emplacement à compléter

</PostIt>

<Indices>
<Indice>

La somme pondérée vaut `p1 × x1 + p2 × x2`. En Python, elle s'écrit avec les noms des variables, pas avec leurs valeurs.

</Indice>
<Indice>

Avec le seuil 10 : 2 × 3 + 1 × 5 = 11, et 11 ≥ 10, donc la sortie vaut 1. Avec le seuil 12, 11 n'atteint pas le seuil.

</Indice>
<Indice>

```text
somme ← p1 × x1 + p2 × x2
SI somme ≥ seuil ALORS
    sortie ← 1
SINON
    sortie ← 0
FIN SI
AFFICHER somme, sortie
```

</Indice>
</Indices>

<Correction>

```python
x1 = 3
x2 = 5
p1 = 2
p2 = 1
seuil = 12

somme = p1 * x1 + p2 * x2
if somme >= seuil:
    sortie = 1
else:
    sortie = 0
print("Somme pondérée :", somme, "- sortie :", sortie)
```

Avec le seuil 10 : somme 11, sortie 1. Avec le seuil 12 : somme 11, sortie 0.

</Correction>
</Enonce>
<CodeDepart>

```python
x1 = 3
x2 = 5
p1 = 2
p2 = 1
seuil = 10

somme = ...
if somme >= seuil:
    sortie = 1
else:
    sortie = ...
print("Somme pondérée :", somme, "- sortie :", sortie)
```

</CodeDepart>
<Verification>

```python
assert x1 == 3 and x2 == 5 and p1 == 2 and p2 == 1, "Les entrées et les poids restent ceux de l'énoncé."
assert somme == p1 * x1 + p2 * x2, "somme : chaque entrée multipliée par son poids, puis addition."
assert "p1 * x1" in PROGRAMME.replace("x1 * p1", "p1 * x1"), "La somme se calcule avec les variables, pas en recopiant le résultat."
assert sortie == (1 if somme >= seuil else 0), "sortie : 1 si la somme atteint le seuil, 0 sinon."
assert seuil == 12 and sortie == 0, "Dernière question : avec le seuil 12, la sortie vaut 0."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c7-1-2" label="1.2 [Introduction] - Le taux de réussite" type="python">
<Enonce>
### Le taux de réussite

Un filtre a classé dix messages de test. La liste `etiquettes` donne la bonne réponse, la liste `predictions` celle du filtre (`"ind"` pour indésirable, `"leg"` pour légitime).

1. **Prédire** sur papier le nombre de messages bien classés et le taux de réussite.
2. **Compléter** le programme : dans la boucle, `bonnes` augmente de 1 pour chaque message bien classé ; `taux` vaut le nombre de bonnes réponses divisé par le nombre de messages.
3. **Exécuter** pour vérifier.

<PostIt>

- taux de réussite = nombre de bonnes réponses ÷ nombre d'exemples
- `len(liste)` : nombre d'éléments de la liste
- `liste[i]` : élément d'indice `i` (le premier a l'indice 0)
- `/` : division ; `0.8` correspond à 80 %

</PostIt>

<Indices>
<Indice>

Comparer les deux listes case par case : seules deux cases diffèrent.

</Indice>
<Indice>

Dans le `if`, la ligne à écrire ajoute 1 à `bonnes`. Le taux se calcule **après** la boucle.

</Indice>
<Indice>

```text
bonnes ← 0
POUR i ALLANT DE 0 À (nombre de messages − 1)
    SI predictions[i] = etiquettes[i] ALORS
        bonnes ← bonnes + 1
    FIN SI
FIN POUR
taux ← bonnes ÷ nombre de messages
```

</Indice>
</Indices>

<Correction>

```python
etiquettes  = ["ind", "ind", "leg", "leg", "leg", "leg", "ind", "leg", "ind", "leg"]
predictions = ["ind", "leg", "leg", "leg", "leg", "ind", "ind", "leg", "ind", "leg"]

bonnes = 0
for i in range(len(etiquettes)):
    if predictions[i] == etiquettes[i]:
        bonnes = bonnes + 1
taux = bonnes / len(etiquettes)
print(bonnes, "bonnes réponses sur", len(etiquettes), "- taux de réussite :", taux)
```

8 messages bien classés sur 10 : taux de réussite 0,8, soit 80 %.

</Correction>
</Enonce>
<CodeDepart>

```python
etiquettes  = ["ind", "ind", "leg", "leg", "leg", "leg", "ind", "leg", "ind", "leg"]
predictions = ["ind", "leg", "leg", "leg", "leg", "ind", "ind", "leg", "ind", "leg"]

bonnes = 0
for i in range(len(etiquettes)):
    if predictions[i] == etiquettes[i]:
        ...
taux = ...
print(bonnes, "bonnes réponses sur", len(etiquettes), "- taux de réussite :", taux)
```

</CodeDepart>
<Verification>

```python
assert etiquettes == ["ind", "ind", "leg", "leg", "leg", "leg", "ind", "leg", "ind", "leg"], "La liste etiquettes ne change pas."
assert predictions == ["ind", "leg", "leg", "leg", "leg", "ind", "ind", "leg", "ind", "leg"], "La liste predictions ne change pas."
assert bonnes == 8, "8 messages sont bien classés."
assert abs(taux - 0.8) < 1e-9, "Taux de réussite : 8 / 10 = 0.8."
assert "len(etiquettes)" in PROGRAMME.split("taux =")[-1], "Le taux se calcule avec len(etiquettes), pas avec un nombre recopié."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c7-2-1" label="2.1 [Facile] - L'arbre en Python" type="python">
<Enonce>
### L'arbre en Python

L'arbre de décision construit en classe est traduit en Python par des `if` imbriqués :

```text
expéditeur connu ?
├── oui → légitime
└── non → au moins un « ! » ?
          ├── oui → indésirable
          └── non → légitime
```

1. **Prédire** les trois lignes affichées par le programme, puis l'exécuter.
2. Des comptes connus ont été piratés : ils envoient des messages avec beaucoup de liens. **Modifier** la fonction `classer` : un message d'un expéditeur connu qui contient **au moins 2 liens** est classé `"indésirable"` ; les autres messages d'expéditeurs connus restent `"légitime"`. La branche « non » ne change pas.

<PostIt>

- un `if` peut se placer à l'intérieur d'un autre `if` : c'est un test de plus dans une branche de l'arbre
- chaque niveau d'imbrication est décalé de 4 espaces
- `return` renvoie la classe et termine la fonction
- au moins 2 : `>= 2`

</PostIt>

<Indices>
<Indice>

`classer(3, 0, False)` : expéditeur inconnu, aucun « ! » : la fonction renvoie `"légitime"`.

</Indice>
<Indice>

La modification se fait dans la branche `if connu:` : remplacer le `return "légitime"` par un nouveau test sur `liens`.

</Indice>
<Indice>

```text
SI connu ALORS
    SI liens ≥ 2 ALORS renvoyer « indésirable »
    SINON renvoyer « légitime »
SINON
    SI exclamations ≥ 1 ALORS renvoyer « indésirable »
    SINON renvoyer « légitime »
FIN SI
```

</Indice>
</Indices>

<Correction>

```python
def classer(liens, exclamations, connu):
    if connu:
        if liens >= 2:
            return "indésirable"
        else:
            return "légitime"
    else:
        if exclamations >= 1:
            return "indésirable"
        else:
            return "légitime"

print(classer(3, 0, False))
print(classer(1, 2, True))
print(classer(2, 1, False))
```

Avec l'arbre d'origine, le programme affiche `légitime`, `légitime`, `indésirable`.

</Correction>
</Enonce>
<CodeDepart>

```python
def classer(liens, exclamations, connu):
    if connu:
        return "légitime"
    else:
        if exclamations >= 1:
            return "indésirable"
        else:
            return "légitime"

print(classer(3, 0, False))
print(classer(1, 2, True))
print(classer(2, 1, False))
```

</CodeDepart>
<Verification>

```python
assert classer(1, 0, True) == "légitime", "Expéditeur connu, 1 lien : légitime."
assert classer(1, 3, True) == "légitime", "Expéditeur connu, 1 lien et des « ! » : toujours légitime."
assert classer(2, 0, True) == "indésirable", "Expéditeur connu, 2 liens : indésirable."
assert classer(5, 2, True) == "indésirable", "Expéditeur connu, 5 liens : indésirable."
assert classer(0, 0, False) == "légitime", "Branche « non » inchangée : sans « ! », légitime."
assert classer(3, 0, False) == "légitime", "Branche « non » inchangée : les liens n'y comptent pas."
assert classer(0, 1, False) == "indésirable", "Branche « non » inchangée : avec un « ! », indésirable."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c7-2-2" label="2.2 [Facile] - Le meilleur premier test" type="python">
<Enonce>
### Le meilleur premier test

Dix messages étiquetés servent à choisir le premier test d'un arbre de décision.

| Message | liens | « ! » | expéditeur connu | étiquette |
|---|---|---|---|---|
| A | 3 | 2 | non | indésirable |
| B | 0 | 0 | oui | légitime |
| C | 2 | 0 | non | indésirable |
| D | 1 | 3 | non | indésirable |
| E | 0 | 1 | oui | légitime |
| F | 1 | 1 | oui | légitime |
| G | 4 | 0 | non | indésirable |
| H | 0 | 0 | non | légitime |
| I | 1 | 0 | oui | légitime |
| J | 2 | 2 | oui | indésirable |

Trois tests sont possibles : « expéditeur connu ? », « au moins 2 liens ? », « au moins un « ! » ? ».

1. Pour chaque test, partager les dix messages en deux groupes (« oui » et « non »). Chaque groupe prédit sa classe majoritaire ; compter les erreurs des deux groupes et les additionner.
2. **Compléter** les variables avec les nombres d'erreurs trouvés, et `meilleur_test` avec `"connu"`, `"liens"` ou `"exclamation"`.

<PostIt>

- une feuille prédit la classe **majoritaire** de ses exemples
- ses erreurs : les exemples de l'**autre** classe
- erreurs d'un test = erreurs du groupe « oui » + erreurs du groupe « non »
- on retient le test qui fait **le moins** d'erreurs

</PostIt>

<Indices>
<Indice>

« expéditeur connu ? » : groupe « oui » = B, E, F, I, J (4 légitimes, 1 indésirable), donc 1 erreur. Faire de même pour le groupe « non ».

</Indice>
<Indice>

« au moins 2 liens ? » : groupe « oui » = A, C, G, J. Quelle est leur étiquette ?

</Indice>
<Indice>

```text
POUR chaque test
    groupe_oui ← messages qui répondent oui
    groupe_non ← les autres
    erreurs ← (minoritaires de groupe_oui) + (minoritaires de groupe_non)
FIN POUR
meilleur_test ← le test qui a le moins d'erreurs
```

</Indice>
</Indices>

<Correction>

```python
erreurs_connu = 2        # oui : B, E, F, I, J (1 erreur : J) ; non : A, C, D, G, H (1 erreur : H)
erreurs_liens = 1        # oui : A, C, G, J (0 erreur) ; non : B, D, E, F, H, I (1 erreur : D)
erreurs_exclamation = 4  # oui : A, D, E, F, J (2 erreurs : E, F) ; non : B, C, G, H, I (2 erreurs : C, G)
meilleur_test = "liens"

print("connu :", erreurs_connu, "- liens :", erreurs_liens, "- « ! » :", erreurs_exclamation)
print("Premier test retenu :", meilleur_test)
```

</Correction>
</Enonce>
<CodeDepart>

```python
erreurs_connu = ...
erreurs_liens = ...
erreurs_exclamation = ...
meilleur_test = "..."

print("connu :", erreurs_connu, "- liens :", erreurs_liens, "- « ! » :", erreurs_exclamation)
print("Premier test retenu :", meilleur_test)
```

</CodeDepart>
<Verification>

```python
assert erreurs_connu == 2, "« expéditeur connu ? » : compter les erreurs des groupes « oui » et « non »."
assert erreurs_liens == 1, "« au moins 2 liens ? » : compter les erreurs des groupes « oui » et « non »."
assert erreurs_exclamation == 4, "« au moins un « ! » ? » : compter les erreurs des groupes « oui » et « non »."
assert meilleur_test == "liens", "Le meilleur test est celui qui fait le moins d'erreurs."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c7-3-1" label="3.1 [Moyen] - Le tableau croisé d'un détecteur de fumée" type="python">
<Enonce>
### Le tableau croisé d'un détecteur de fumée

Un détecteur de fumée a été testé dans douze situations. La liste `realite` indique s'il y avait un feu, la liste `detecteur` ce que l'appareil a signalé. La classe positive est `"feu"`.

1. **Prédire** sur papier le nombre de faux positifs (alarme sans feu) et de faux négatifs (feu sans alarme).
2. **Compléter** la boucle pour compter les faux négatifs, puis calculer `taux`, le taux de réussite.
3. Donner à `plus_grave` la valeur `"faux positif"` ou `"faux négatif"` : l'erreur la plus grave pour un détecteur de fumée.

<PostIt>

- faux positif : en réalité « pas de feu », classé « feu »
- faux négatif : en réalité « feu », classé « pas de feu »
- bien classés = total − faux positifs − faux négatifs
- `and` : les deux conditions doivent être vraies

</PostIt>

<Indices>
<Indice>

Le test des faux négatifs ressemble à celui des faux positifs, avec les deux classes échangées.

</Indice>
<Indice>

Il y a 3 faux positifs et 1 faux négatif. Le taux de réussite vaut donc (12 − 3 − 1) ÷ 12.

</Indice>
<Indice>

```text
POUR i ALLANT DE 0 À 11
    SI realite[i] = « pas de feu » ET detecteur[i] = « feu » ALORS faux_positifs ← faux_positifs + 1
    SI realite[i] = « feu » ET detecteur[i] = « pas de feu » ALORS faux_negatifs ← faux_negatifs + 1
FIN POUR
taux ← (nombre de situations − faux_positifs − faux_negatifs) ÷ nombre de situations
```

</Indice>
</Indices>

<Correction>

```python
realite   = ["feu", "pas de feu", "pas de feu", "feu", "pas de feu", "pas de feu",
             "feu", "pas de feu", "pas de feu", "pas de feu", "feu", "pas de feu"]
detecteur = ["feu", "feu", "pas de feu", "feu", "pas de feu", "feu",
             "pas de feu", "pas de feu", "pas de feu", "feu", "feu", "pas de feu"]

faux_positifs = 0
faux_negatifs = 0
for i in range(len(realite)):
    if realite[i] == "pas de feu" and detecteur[i] == "feu":
        faux_positifs = faux_positifs + 1
    if realite[i] == "feu" and detecteur[i] == "pas de feu":
        faux_negatifs = faux_negatifs + 1
taux = (len(realite) - faux_positifs - faux_negatifs) / len(realite)
print("Faux positifs :", faux_positifs, "- faux négatifs :", faux_negatifs, "- taux :", taux)

plus_grave = "faux négatif"
```

Un faux positif réveille la maison pour rien ; un faux négatif laisse un incendie se développer sans alerte.

</Correction>
</Enonce>
<CodeDepart>

```python
realite   = ["feu", "pas de feu", "pas de feu", "feu", "pas de feu", "pas de feu",
             "feu", "pas de feu", "pas de feu", "pas de feu", "feu", "pas de feu"]
detecteur = ["feu", "feu", "pas de feu", "feu", "pas de feu", "feu",
             "pas de feu", "pas de feu", "pas de feu", "feu", "feu", "pas de feu"]

faux_positifs = 0
faux_negatifs = 0
for i in range(len(realite)):
    if realite[i] == "pas de feu" and detecteur[i] == "feu":
        faux_positifs = faux_positifs + 1
    ...
taux = ...
print("Faux positifs :", faux_positifs, "- faux négatifs :", faux_negatifs, "- taux :", taux)

plus_grave = "..."
```

</CodeDepart>
<Verification>

```python
assert faux_positifs == 3, "3 faux positifs : alarme sans feu."
assert faux_negatifs == 1, "1 faux négatif : feu sans alarme."
assert abs(taux - 8 / 12) < 1e-9, "Taux de réussite : 8 situations bien classées sur 12."
assert "faux_negatifs + 1" in PROGRAMME.replace(" ", "").replace("faux_negatifs+1", "faux_negatifs + 1"), "Les faux négatifs se comptent dans la boucle."
assert plus_grave == "faux négatif", "Un feu sans alarme est l'erreur la plus grave."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c7-3-2" label="3.2 [Moyen] - Une fonction neurone" type="python">
<Enonce>
### Une fonction neurone

La fonction `neurone` reçoit la liste des entrées, la liste des poids et le seuil. Elle sert ici à l'arrosage automatique : les entrées sont l'humidité du sol (en %) et la température (en °C).

1. **Compléter** la ligne de la boucle qui ajoute à `somme` le produit de l'entrée d'indice `i` par son poids.
2. **Prédire** puis vérifier les deux sorties affichées.
3. **Modifier** uniquement la valeur de `seuil` pour que le relevé `[60, 30]` donne `1` (arroser) tandis que le relevé `[70, 20]` donne toujours `0`.

<PostIt>

- `entrees[i] * poids[i]` : l'entrée d'indice `i` multipliée par son poids
- un poids négatif fait **baisser** la somme
- la fonction marche pour n'importe quel nombre d'entrées
- sortie 1 si `somme >= seuil`

</PostIt>

<Indices>
<Indice>

Relevé `[40, 33]` : −0,5 × 40 + 1 × 33 = 13. Comme 13 ≥ 5, la sortie vaut 1.

</Indice>
<Indice>

Relevé `[60, 30]` : la somme vaut 0. Relevé `[70, 20]` : la somme vaut −15. Il faut un seuil qui soit atteint par 0, mais pas par −15.

</Indice>
<Indice>

```text
somme ← 0
POUR i ALLANT DE 0 À (nombre d'entrées − 1)
    somme ← somme + entrees[i] × poids[i]
FIN POUR
SI somme ≥ seuil ALORS renvoyer 1 SINON renvoyer 0
```

</Indice>
</Indices>

<Correction>

```python
def neurone(entrees, poids, seuil):
    somme = 0
    for i in range(len(entrees)):
        somme = somme + entrees[i] * poids[i]
    if somme >= seuil:
        return 1
    else:
        return 0

# Arrosage : entrées = [humidité du sol, température]
poids = [-0.5, 1]
seuil = 0
print(neurone([40, 33], poids, seuil))
print(neurone([60, 30], poids, seuil))
```

Avec le seuil 5, le programme affiche `1` puis `0`. Tout seuil compris entre −14 et 0 convient pour la question 3.

</Correction>
</Enonce>
<CodeDepart>

```python
def neurone(entrees, poids, seuil):
    somme = 0
    for i in range(len(entrees)):
        somme = ...
    if somme >= seuil:
        return 1
    else:
        return 0

# Arrosage : entrées = [humidité du sol, température]
poids = [-0.5, 1]
seuil = 5
print(neurone([40, 33], poids, seuil))
print(neurone([60, 30], poids, seuil))
```

</CodeDepart>
<Verification>

```python
assert neurone([1, 1, 0], [2, 3, 1], 4) == 1, "Parapluie, lundi : 2 + 3 = 5 atteint le seuil 4."
assert neurone([1, 0, 1], [2, 3, 1], 4) == 0, "Parapluie, mardi : 2 + 1 = 3 n'atteint pas le seuil 4."
assert neurone([3, 5], [2, 1], 11) == 1, "Une somme égale au seuil donne 1."
assert neurone([40, 33], [-0.5, 1], 5) == 1, "Relevé [40, 33] avec le seuil 5 : 13, donc 1."
assert neurone([60, 30], [-0.5, 1], 5) == 0, "Relevé [60, 30] avec le seuil 5 : 0, donc 0."
assert poids == [-0.5, 1], "Les poids ne changent pas."
assert neurone([60, 30], poids, seuil) == 1, "Avec le nouveau seuil, le relevé [60, 30] donne 1."
assert neurone([70, 20], poids, seuil) == 0, "Avec le nouveau seuil, le relevé [70, 20] donne toujours 0."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c7-3-3" label="3.3 [Moyen] - Deux arbres, des cartes cachées" type="python">
<Enonce>
### Deux arbres, des cartes cachées

Pour distinguer les renards des chiens, deux groupes ont construit chacun un arbre sur les mêmes cartes d'entraînement :

- l'arbre « collier » ne fait qu'**1 erreur** sur les cartes d'entraînement ;
- l'arbre « queue » en fait **3**.

Les deux arbres sont testés sur dix cartes cachées.

1. **Lire** les deux fonctions et **prédire** sur papier le nombre de cartes cachées bien classées par chaque arbre.
2. **Compléter** la boucle pour compter `bonnes_queue`, puis calculer `taux_queue`.
3. Donner à `meilleur` la valeur `"collier"` ou `"queue"` : l'arbre qui réussit le mieux sur les cartes cachées.

<PostIt>

- `carte[0]`, `carte[1]`... : les valeurs d'un n-uplet, dans l'ordre
- chaque carte : (poids en kg, queue touffue, collier, étiquette)
- seules des cartes jamais vues à l'entraînement mesurent la fiabilité d'un arbre

</PostIt>

<Indices>
<Indice>

Trois chiens des cartes cachées n'ont pas de collier : l'arbre « collier » les classe tous « renard ».

</Indice>
<Indice>

Le bloc à compléter ressemble au premier `if` de la boucle, avec la fonction `arbre_queue` et la variable `bonnes_queue`.

</Indice>
<Indice>

```text
POUR chaque carte
    SI arbre_collier(carte) = étiquette ALORS bonnes_collier ← bonnes_collier + 1
    SI arbre_queue(carte) = étiquette ALORS bonnes_queue ← bonnes_queue + 1
FIN POUR
taux_queue ← bonnes_queue ÷ nombre de cartes
```

</Indice>
</Indices>

<Correction>

```python
def arbre_collier(poids, touffue, collier):
    if collier:
        return "chien"
    else:
        return "renard"

def arbre_queue(poids, touffue, collier):
    if touffue:
        if poids >= 15:
            return "chien"
        else:
            return "renard"
    else:
        return "chien"

# cartes cachées : (poids en kg, queue touffue, collier, étiquette)
cachees = [(30, False, False, "chien"), (6, False, False, "chien"), (4, True, False, "chien"),
           (28, False, True, "chien"), (6, True, False, "renard"), (7, True, False, "renard"),
           (5, True, False, "renard"), (8, False, False, "renard"), (23, True, True, "chien"),
           (5, False, True, "chien")]

bonnes_collier = 0
bonnes_queue = 0
for carte in cachees:
    if arbre_collier(carte[0], carte[1], carte[2]) == carte[3]:
        bonnes_collier = bonnes_collier + 1
    if arbre_queue(carte[0], carte[1], carte[2]) == carte[3]:
        bonnes_queue = bonnes_queue + 1
taux_collier = bonnes_collier / len(cachees)
taux_queue = bonnes_queue / len(cachees)
print("Arbre collier :", taux_collier, "- arbre queue :", taux_queue)

meilleur = "queue"
```

L'arbre « collier » réussit 7 cartes sur 10, l'arbre « queue » 8 sur 10 : le moins d'erreurs à l'entraînement ne fait pas le meilleur arbre.

</Correction>
</Enonce>
<CodeDepart>

```python
def arbre_collier(poids, touffue, collier):
    if collier:
        return "chien"
    else:
        return "renard"

def arbre_queue(poids, touffue, collier):
    if touffue:
        if poids >= 15:
            return "chien"
        else:
            return "renard"
    else:
        return "chien"

# cartes cachées : (poids en kg, queue touffue, collier, étiquette)
cachees = [(30, False, False, "chien"), (6, False, False, "chien"), (4, True, False, "chien"),
           (28, False, True, "chien"), (6, True, False, "renard"), (7, True, False, "renard"),
           (5, True, False, "renard"), (8, False, False, "renard"), (23, True, True, "chien"),
           (5, False, True, "chien")]

bonnes_collier = 0
bonnes_queue = 0
for carte in cachees:
    if arbre_collier(carte[0], carte[1], carte[2]) == carte[3]:
        bonnes_collier = bonnes_collier + 1
    ...
taux_collier = bonnes_collier / len(cachees)
taux_queue = ...
print("Arbre collier :", taux_collier, "- arbre queue :", taux_queue)

meilleur = "..."
```

</CodeDepart>
<Verification>

```python
assert len(cachees) == 10, "Les dix cartes cachées ne changent pas."
assert bonnes_collier == 7, "L'arbre « collier » classe bien 7 cartes."
assert bonnes_queue == 8, "L'arbre « queue » classe bien 8 cartes."
assert abs(taux_queue - 0.8) < 1e-9, "taux_queue : 8 / 10 = 0.8."
assert arbre_queue(4, True, False) == "renard" and arbre_collier(30, False, False) == "renard", "Les deux arbres ne changent pas."
assert meilleur == "queue", "L'arbre « queue » réussit mieux sur les cartes cachées."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
