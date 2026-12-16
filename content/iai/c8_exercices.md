---
title: "Fiche d'exercices : la machine à fables"
description: "Compter des bigrammes, calculer la probabilité du mot suivant, puis lire et compléter les programmes Python d'un modèle bigramme."
level: iai
chapter: "8 · L'IA générative et nous"
icon: "clipboard-list"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Moyen**. Tous utilisent le même petit corpus de cinq phrases, celui du TP « La machine à fables » :

> Le renard mange une poule. Le renard dort dans sa tanière. Une poule mange du grain. Le chien dort dans la ferme. Le chien voit le renard.

Dans les programmes, le corpus est déjà écrit en minuscules, avec un espace avant chaque point : le point compte comme un jeton, qui marque la fin d'une phrase.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne le pseudo-code, qui reste à traduire en Python.
Les noms de variables et de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="iai-c8-exercices" courseTitle="La machine à fables">

<ExerciseSection id="iai-c8-1-1" label="1.1 [Introduction] - Compter à la main" type="python">
<Enonce>
### Compter à la main

Sans programme, en lisant le corpus ci-dessus, compter **combien de fois** chaque mot suit le mot indiqué.

1. Remplacer chaque `0` du programme par le bon nombre.
2. Exécuter pour afficher les quatre lignes du tableau.

Exemple : « renard » suit « le » dans « **Le renard** mange une poule ».

<PostIt>

- un **bigramme** : deux jetons qui se suivent dans le corpus
- le point « . » est un jeton comme un autre
- un dictionnaire associe une clé à une valeur : `{"renard": 3}`

</PostIt>

<Indices>
<Indice>

Souligner dans le corpus chaque « le », puis regarder le mot juste après. Attention au « le » de « voit le renard ».

</Indice>
<Indice>

« poule » apparaît deux fois : une fois en fin de phrase, une fois avant « mange ».

</Indice>
<Indice>

```text
POUR chaque mot étudié (le, mange, poule, dans)
    REPÉRER chaque apparition du mot dans le corpus
    NOTER le mot qui suit
    COMPTER combien de fois chaque mot suivant apparaît
FIN POUR
```

</Indice>
</Indices>

<Correction>

```python
suivants_le = {"renard": 3, "chien": 2}
suivants_mange = {"une": 1, "du": 1}
suivants_poule = {".": 1, "mange": 1}
suivants_dans = {"sa": 1, "la": 1}

print("le     ->", suivants_le)
print("mange  ->", suivants_mange)
print("poule  ->", suivants_poule)
print("dans   ->", suivants_dans)
```

</Correction>
</Enonce>
<CodeDepart>

```python
suivants_le = {"renard": 0, "chien": 0}
suivants_mange = {"une": 0, "du": 0}
suivants_poule = {".": 0, "mange": 0}
suivants_dans = {"sa": 0, "la": 0}

print("le     ->", suivants_le)
print("mange  ->", suivants_mange)
print("poule  ->", suivants_poule)
print("dans   ->", suivants_dans)
```

</CodeDepart>
<Verification>

```python
assert suivants_le == {"renard": 3, "chien": 2}, "Après « le » : renard 3 fois, chien 2 fois (penser à « voit le renard »)."
assert suivants_mange == {"une": 1, "du": 1}, "Après « mange » : une 1 fois, du 1 fois."
assert suivants_poule == {".": 1, "mange": 1}, "Après « poule » : le point 1 fois, mange 1 fois."
assert suivants_dans == {"sa": 1, "la": 1}, "Après « dans » : sa 1 fois, la 1 fois."
assert "le     ->" in SORTIE, "Le programme affiche le tableau."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-1-2" label="1.2 [Introduction] - Probabilité du mot suivant" type="python">
<Enonce>
### Probabilité du mot suivant

Le programme contient une partie du tableau des bigrammes du corpus. Dans un modèle bigramme, la **probabilité** qu'un mot suive un autre est son nombre d'apparitions divisé par le nombre total de mots qui suivent.

Exemple : après « dans », « sa » apparaît 1 fois sur 2, donc sa probabilité est `1 / 2`, soit 0,5.

1. Compléter les quatre probabilités par un calcul, par exemple `1 / 2`.
2. Exécuter. Que vaut la somme des probabilités des mots qui suivent « le » ? Pourquoi ?

<PostIt>

- en Python, `3 / 5` vaut `0.6`
- probabilité = nombre d'apparitions ÷ total des apparitions des mots suivants
- les probabilités des mots qui suivent un même mot ont pour somme 1

</PostIt>

<Indices>
<Indice>

Après « le », il y a 3 + 2 = 5 mots suivants en tout.

</Indice>
<Indice>

Après « dort », un seul mot est possible : sa probabilité vaut 1.

</Indice>
<Indice>

```text
total ← somme des nombres de la ligne du mot
probabilité d'un mot suivant ← son nombre ÷ total
```

</Indice>
</Indices>

<Correction>

```python
table = {
    "le": {"renard": 3, "chien": 2},
    "renard": {"mange": 1, "dort": 1, ".": 1},
    "dort": {"dans": 2},
    "dans": {"sa": 1, "la": 1},
}

p_renard_apres_le = 3 / 5
p_chien_apres_le = 2 / 5
p_point_apres_renard = 1 / 3
p_dans_apres_dort = 2 / 2

print("renard après le :", p_renard_apres_le)
print("chien après le :", p_chien_apres_le)
print("somme :", p_renard_apres_le + p_chien_apres_le)
print(". après renard :", p_point_apres_renard)
print("dans après dort :", p_dans_apres_dort)
# La somme vaut 1 : après « le », un des deux mots sort forcément.
```

</Correction>
</Enonce>
<CodeDepart>

```python
table = {
    "le": {"renard": 3, "chien": 2},
    "renard": {"mange": 1, "dort": 1, ".": 1},
    "dort": {"dans": 2},
    "dans": {"sa": 1, "la": 1},
}

p_renard_apres_le = ...
p_chien_apres_le = ...
p_point_apres_renard = ...
p_dans_apres_dort = ...

print("renard après le :", p_renard_apres_le)
print("chien après le :", p_chien_apres_le)
print("somme :", p_renard_apres_le + p_chien_apres_le)
print(". après renard :", p_point_apres_renard)
print("dans après dort :", p_dans_apres_dort)
```

</CodeDepart>
<Verification>

```python
proche = lambda x, y: isinstance(x, (int, float)) and abs(x - y) < 1e-9
assert proche(p_renard_apres_le, 0.6), "Après « le », renard sort 3 fois sur 5."
assert proche(p_chien_apres_le, 0.4), "Après « le », chien sort 2 fois sur 5."
assert proche(p_point_apres_renard, 1 / 3), "Après « renard », le point sort 1 fois sur 3."
assert proche(p_dans_apres_dort, 1), "Après « dort », dans sort toujours : probabilité 1."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-1-3" label="1.3 [Introduction] - Phrase possible ou impossible" type="python">
<Enonce>
### Phrase possible ou impossible

Un modèle bigramme construit sur le corpus ne peut produire que des paires de mots qu'il a observées. Voici cinq phrases :

1. `le chien voit le renard dort dans sa tanière .`
2. `une poule mange une poule .`
3. `le renard voit la poule .`
4. `le chien dort dans la ferme .`
5. `une poule dort dans la ferme .`

1. **Prédire**, sans exécuter, si chaque phrase peut être générée : remplacer chaque `None` de la liste `predictions` par `True` (possible) ou `False` (impossible).
2. **Exécuter** : la fonction `est_possible` vérifie chaque phrase. Comparer avec les prédictions.
3. Lire `est_possible` : quelle ligne refuse une phrase ?

<PostIt>

- `True` : vrai ; `False` : faux
- `(a, b) not in paires` : vrai si la paire `(a, b)` n'est pas dans la liste
- `return` arrête la fonction aussitôt

</PostIt>

<Indices>
<Indice>

Vérifier chaque paire de mots consécutifs de la phrase : « le chien », « chien voit », « voit le »… Une seule paire absente du corpus suffit à rendre la phrase impossible.

</Indice>
<Indice>

Une phrase peut être possible tout en étant absurde ou absente du corpus : c'est le cas de la phrase 1.

</Indice>
<Indice>

```text
POUR chaque paire de mots consécutifs de la phrase
    SI la paire n'apparaît pas dans le corpus
        la phrase est impossible
FIN POUR
sinon la phrase est possible
```

</Indice>
</Indices>

<Correction>

```python
CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."

phrases = [
    "le chien voit le renard dort dans sa tanière .",
    "une poule mange une poule .",
    "le renard voit la poule .",
    "le chien dort dans la ferme .",
    "une poule dort dans la ferme .",
]
predictions = [True, True, False, True, False]
# 3 : « renard voit » n'est pas dans le corpus. 5 : « poule dort » non plus.

jetons = CORPUS.split()
paires = []
for i in range(len(jetons) - 1):
    paires.append((jetons[i], jetons[i + 1]))

def est_possible(phrase):
    mots = phrase.split()
    for i in range(len(mots) - 1):
        if (mots[i], mots[i + 1]) not in paires:
            return False
    return True

for i in range(len(phrases)):
    print(i + 1, "prédit :", predictions[i], "- réel :", est_possible(phrases[i]))
```

</Correction>
</Enonce>
<CodeDepart>

```python
CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."

phrases = [
    "le chien voit le renard dort dans sa tanière .",
    "une poule mange une poule .",
    "le renard voit la poule .",
    "le chien dort dans la ferme .",
    "une poule dort dans la ferme .",
]
predictions = [None, None, None, None, None]

jetons = CORPUS.split()
paires = []
for i in range(len(jetons) - 1):
    paires.append((jetons[i], jetons[i + 1]))

def est_possible(phrase):
    mots = phrase.split()
    for i in range(len(mots) - 1):
        if (mots[i], mots[i + 1]) not in paires:
            return False
    return True

for i in range(len(phrases)):
    print(i + 1, "prédit :", predictions[i], "- réel :", est_possible(phrases[i]))
```

</CodeDepart>
<Verification>

```python
assert predictions[0] is True, "Phrase 1 : toutes ses paires sont dans le corpus, même si elle est absurde."
assert predictions[1] is True, "Phrase 2 : une poule / poule mange / mange une / une poule / poule . existent."
assert predictions[2] is False, "Phrase 3 : « renard voit » n'apparaît pas dans le corpus."
assert predictions[3] is True, "Phrase 4 : c'est une phrase du corpus."
assert predictions[4] is False, "Phrase 5 : « poule dort » n'apparaît pas dans le corpus."
assert est_possible("le renard dort .") is False and est_possible("le chien voit le renard .") is True, "La fonction est_possible ne doit pas être modifiée."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-1-4" label="1.4 [Introduction] - Découper en jetons" type="python">
<Enonce>
### Découper en jetons

Avant de compter, un texte est découpé en **jetons**. Ici, un jeton est un mot en minuscules, et le point est un jeton à part.

Compléter les trois lignes pour que `jetons` vaille :

```python
["le", "renard", "mange", "une", "poule", "."]
```

<PostIt>

- `texte.lower()` : le texte en minuscules
- `texte.replace(".", " .")` : ajoute un espace avant chaque point
- `texte.split()` : la liste des morceaux séparés par des espaces

</PostIt>

<Indices>
<Indice>

Sans espace avant le point, `split()` donnerait le jeton `"poule."`, différent de `"poule"`.

</Indice>
<Indice>

Chaque ligne part du résultat de la ligne précédente : `avec_espaces` part de `minuscules`.

</Indice>
<Indice>

```text
minuscules ← texte en minuscules
avec_espaces ← minuscules où chaque "." devient " ."
jetons ← avec_espaces découpé aux espaces
AFFICHER jetons
```

</Indice>
</Indices>

<Correction>

```python
texte = "Le renard mange une poule."

minuscules = texte.lower()
avec_espaces = minuscules.replace(".", " .")
jetons = avec_espaces.split()

print(jetons)
print(len(jetons), "jetons")
```

</Correction>
</Enonce>
<CodeDepart>

```python
texte = "Le renard mange une poule."

minuscules = ...
avec_espaces = ...
jetons = ...

print(jetons)
print(len(jetons), "jetons")
```

</CodeDepart>
<Verification>

```python
assert minuscules == "le renard mange une poule.", "minuscules : le texte passé en minuscules."
assert jetons == ["le", "renard", "mange", "une", "poule", "."], "jetons : six jetons, le point à part."
assert "6 jetons" in SORTIE, "Le programme affiche le nombre de jetons."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-2-1" label="2.1 [Facile] - Les mots qui suivent « le »" type="python">
<Enonce>
### Les mots qui suivent « le »

Le programme parcourt les jetons du corpus. Compléter la condition et l'ajout pour que `suivants` contienne, dans l'ordre, chaque mot qui suit `"le"`.

Résultat attendu : `['renard', 'renard', 'chien', 'chien', 'renard']`.

Question : pourquoi la boucle s'arrête-t-elle à `len(jetons) - 1` ?

<PostIt>

- `jetons[i]` : le jeton numéro `i` ; `jetons[i + 1]` : le suivant
- `liste.append(x)` : ajoute `x` à la fin de la liste
- `==` compare deux valeurs

</PostIt>

<Indices>
<Indice>

La condition teste si le jeton numéro `i` est `"le"`.

</Indice>
<Indice>

Si c'est le cas, on ajoute le jeton **suivant**, celui d'indice `i + 1`.

</Indice>
<Indice>

```text
suivants ← liste vide
POUR i ALLANT DE 0 À longueur(jetons) - 2
    SI jetons[i] = "le"
        AJOUTER jetons[i + 1] À suivants
FIN POUR
AFFICHER suivants
```

</Indice>
</Indices>

<Correction>

```python
CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."
jetons = CORPUS.split()

suivants = []
for i in range(len(jetons) - 1):
    if jetons[i] == "le":
        suivants.append(jetons[i + 1])
print(suivants)
# Le dernier jeton n'a pas de suivant : jetons[i + 1] n'existerait pas.
```

</Correction>
</Enonce>
<CodeDepart>

```python
CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."
jetons = CORPUS.split()

suivants = []
for i in range(len(jetons) - 1):
    if ...:
        suivants.append(...)
print(suivants)
```

</CodeDepart>
<Verification>

```python
assert suivants == ["renard", "renard", "chien", "chien", "renard"], "Les mots qui suivent « le », dans l'ordre du corpus."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-2-2" label="2.2 [Facile] - Compter les mots suivants" type="python">
<Enonce>
### Compter les mots suivants

À partir de la liste des mots qui suivent « le », le programme construit le dictionnaire `compte` : chaque mot associé à son nombre d'apparitions.

1. **Prédire** le contenu de `compte` à la fin.
2. Compléter les deux `...`, puis exécuter.
3. **Modifier** la liste `suivants` pour qu'elle contienne les mots qui suivent « dort » (voir le corpus), puis exécuter de nouveau.

<PostIt>

- `mot in compte` : vrai si `mot` est déjà une clé du dictionnaire
- `compte[mot] = 1` : crée la clé avec la valeur 1
- `compte[mot] = compte[mot] + 1` : ajoute 1 à la valeur

</PostIt>

<Indices>
<Indice>

Un mot déjà rencontré voit son compte augmenter de 1 ; un mot nouveau commence à 1.

</Indice>
<Indice>

Après « dort », le corpus contient deux fois « dans ».

</Indice>
<Indice>

```text
compte ← dictionnaire vide
POUR chaque mot DE suivants
    SI mot est une clé de compte
        compte[mot] ← compte[mot] + 1
    SINON
        compte[mot] ← 1
FIN POUR
```

</Indice>
</Indices>

<Correction>

```python
suivants = ["dans", "dans"]
# Avec ["renard", "renard", "chien", "chien", "renard"] : {'renard': 3, 'chien': 2}

compte = {}
for mot in suivants:
    if mot in compte:
        compte[mot] = compte[mot] + 1
    else:
        compte[mot] = 1
print(compte)
```

</Correction>
</Enonce>
<CodeDepart>

```python
suivants = ["renard", "renard", "chien", "chien", "renard"]

compte = {}
for mot in suivants:
    if mot in compte:
        compte[mot] = ...
    else:
        compte[mot] = ...
print(compte)
```

</CodeDepart>
<Verification>

```python
assert suivants == ["dans", "dans"], "suivants : les mots qui suivent « dort », soit deux fois « dans »."
assert compte == {"dans": 2}, "compte : {'dans': 2} avec la liste modifiée."
import re
autre = {}
exec(re.sub(r"^suivants\s*=.*$", 'suivants = ["renard", "renard", "chien", "chien", "renard"]', PROGRAMME, flags=re.M), autre)
assert autre["compte"] == {"renard": 3, "chien": 2}, "Avec la liste d'origine, compte vaut {'renard': 3, 'chien': 2}."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-2-3" label="2.3 [Facile] - Des nombres aux probabilités" type="python">
<Enonce>
### Des nombres aux probabilités

Le dictionnaire `compte` donne les mots qui suivent « le ». Compléter le programme pour :

1. calculer `total`, le nombre total d'apparitions (ici 5) ;
2. remplir `probas`, qui associe chaque mot à sa probabilité.

Affichage attendu :

```text
renard : 3 sur 5 soit 0.6
chien : 2 sur 5 soit 0.4
```

<PostIt>

- `for mot in compte:` parcourt les clés du dictionnaire
- `compte[mot]` : la valeur associée à `mot`
- probabilité = nombre ÷ total

</PostIt>

<Indices>
<Indice>

`total` commence à 0 ; à chaque tour, on lui ajoute le nombre d'apparitions du mot.

</Indice>
<Indice>

La probabilité d'un mot se calcule une fois `total` connu, dans la deuxième boucle.

</Indice>
<Indice>

```text
total ← 0
POUR chaque mot DE compte
    total ← total + compte[mot]
FIN POUR
POUR chaque mot DE compte
    probas[mot] ← compte[mot] / total
    AFFICHER mot, compte[mot], total, probas[mot]
FIN POUR
```

</Indice>
</Indices>

<Correction>

```python
compte = {"renard": 3, "chien": 2}

total = 0
for mot in compte:
    total = total + compte[mot]

probas = {}
for mot in compte:
    probas[mot] = compte[mot] / total
    print(mot, ":", compte[mot], "sur", total, "soit", probas[mot])
```

</Correction>
</Enonce>
<CodeDepart>

```python
compte = {"renard": 3, "chien": 2}

total = 0
for mot in compte:
    total = ...

probas = {}
for mot in compte:
    probas[mot] = ...
    print(mot, ":", compte[mot], "sur", total, "soit", probas[mot])
```

</CodeDepart>
<Verification>

```python
assert total == 5, "total : 3 + 2 = 5."
assert set(probas) == {"renard", "chien"}, "probas contient renard et chien."
assert abs(probas["renard"] - 0.6) < 1e-9 and abs(probas["chien"] - 0.4) < 1e-9, "renard : 0.6 ; chien : 0.4."
assert "renard : 3 sur 5 soit 0.6" in SORTIE, "Affichage : renard : 3 sur 5 soit 0.6"
autre = {}
import re
exec(re.sub(r"^compte\s*=.*$", 'compte = {"dans": 1, "sa": 2, "la": 1}', PROGRAMME, flags=re.M), autre)
assert autre["total"] == 4 and abs(autre["probas"]["sa"] - 0.5) < 1e-9, "Le calcul doit marcher pour n'importe quel dictionnaire compte."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-2-4" label="2.4 [Facile] - Le mot le plus fréquent" type="python">
<Enonce>
### Le mot le plus fréquent

La fonction `plus_frequent(compte)` renvoie le mot qui a le plus grand nombre d'apparitions. En cas d'égalité, elle garde le **premier** rencontré.

1. Compléter la condition.
2. **Prédire** ce qu'affichent les trois dernières lignes, puis exécuter.

<PostIt>

- `meilleur is None` : vrai tant qu'aucun mot n'a été retenu
- `or` : la condition est vraie si l'une des deux parties l'est
- `>` strict : en cas d'égalité, le mot retenu ne change pas

</PostIt>

<Indices>
<Indice>

Le mot courant remplace `meilleur` s'il apparaît **strictement plus** souvent.

</Indice>
<Indice>

La comparaison porte sur `compte[mot]` et `compte[meilleur]`.

</Indice>
<Indice>

```text
meilleur ← aucun
POUR chaque mot DE compte
    SI meilleur est aucun OU compte[mot] > compte[meilleur]
        meilleur ← mot
FIN POUR
RENVOYER meilleur
```

</Indice>
</Indices>

<Correction>

```python
def plus_frequent(compte):
    meilleur = None
    for mot in compte:
        if meilleur is None or compte[mot] > compte[meilleur]:
            meilleur = mot
    return meilleur

print(plus_frequent({"renard": 3, "chien": 2}))      # renard
print(plus_frequent({"une": 1, "du": 1}))            # une (égalité : le premier)
print(plus_frequent({".": 1, "mange": 1, "x": 4}))   # x
```

</Correction>
</Enonce>
<CodeDepart>

```python
def plus_frequent(compte):
    meilleur = None
    for mot in compte:
        if meilleur is None or ...:
            meilleur = mot
    return meilleur

print(plus_frequent({"renard": 3, "chien": 2}))
print(plus_frequent({"une": 1, "du": 1}))
print(plus_frequent({".": 1, "mange": 1, "x": 4}))
```

</CodeDepart>
<Verification>

```python
assert plus_frequent({"renard": 3, "chien": 2}) == "renard", "renard (3) l'emporte sur chien (2)."
assert plus_frequent({"une": 1, "du": 1}) == "une", "Égalité : le premier mot rencontré est gardé."
assert plus_frequent({"a": 1, "b": 4, "c": 2}) == "b", "b apparaît le plus souvent."
assert plus_frequent({"a": 2, "b": 5, "c": 5}) == "b", "Égalité entre b et c : b, rencontré en premier."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-3-1" label="3.1 [Moyen] - Le tableau complet" type="python">
<Enonce>
### Le tableau complet

Le programme construit le tableau des bigrammes de tout le corpus : `table[mot]` est un dictionnaire qui associe chaque mot suivant à son nombre d'apparitions.

1. Compléter les deux `...`.
2. Exécuter : comparer `table["le"]` et `table["poule"]` avec l'exercice 1.1.
3. Que contient `table["."]` ? À quoi correspond cette ligne ?

<PostIt>

- `table[mot] = {}` : crée une ligne vide pour `mot`
- `table[mot][suivant]` : le nombre d'apparitions de `suivant` après `mot`
- même principe que l'exercice 2.2, ligne par ligne

</PostIt>

<Indices>
<Indice>

Si `suivant` est déjà dans la ligne de `mot`, son nombre augmente de 1 ; sinon il commence à 1.

</Indice>
<Indice>

Après un point vient le premier mot de la phrase suivante : la ligne `"."` donne les **débuts de phrase**.

</Indice>
<Indice>

```text
POUR i ALLANT DE 0 À longueur(jetons) - 2
    mot ← jetons[i] ; suivant ← jetons[i + 1]
    SI mot n'est pas dans table : table[mot] ← dictionnaire vide
    SI suivant est dans table[mot]
        table[mot][suivant] ← table[mot][suivant] + 1
    SINON
        table[mot][suivant] ← 1
FIN POUR
```

</Indice>
</Indices>

<Correction>

```python
CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."
jetons = CORPUS.split()

table = {}
for i in range(len(jetons) - 1):
    mot = jetons[i]
    suivant = jetons[i + 1]
    if mot not in table:
        table[mot] = {}
    if suivant in table[mot]:
        table[mot][suivant] = table[mot][suivant] + 1
    else:
        table[mot][suivant] = 1

print(table["le"])
print(table["poule"])
print(table["."])
# table["."] = {'le': 3, 'une': 1} : les mots qui commencent une phrase (sauf la première).
```

</Correction>
</Enonce>
<CodeDepart>

```python
CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."
jetons = CORPUS.split()

table = {}
for i in range(len(jetons) - 1):
    mot = jetons[i]
    suivant = jetons[i + 1]
    if mot not in table:
        table[mot] = {}
    if suivant in table[mot]:
        table[mot][suivant] = ...
    else:
        table[mot][suivant] = ...

print(table["le"])
print(table["poule"])
print(table["."])
```

</CodeDepart>
<Verification>

```python
assert table["le"] == {"renard": 3, "chien": 2}, "table['le'] : renard 3, chien 2."
assert table["poule"] == {".": 1, "mange": 1}, "table['poule'] : le point 1, mange 1."
assert table["."] == {"le": 3, "une": 1}, "table['.'] : les débuts de phrase, le 3 fois et une 1 fois."
assert table["dort"] == {"dans": 2} and table["voit"] == {"le": 1}, "Les autres lignes du tableau sont fausses."
assert len(table) == 16, "Le tableau a une ligne par mot qui a un suivant : 16 lignes."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-3-2" label="3.2 [Moyen] - Tirer le mot suivant" type="python">
<Enonce>
### Tirer le mot suivant

La fonction `mot_suivant(table, mot)` tire au sort un mot qui suit `mot`, **en respectant les fréquences** : après « le », « renard » doit sortir environ 3 fois sur 5.

1. Compléter la fonction avec `random.choices`.
2. Exécuter plusieurs fois : les résultats changent-ils ? La proportion de « renard » est-elle proche de 0,6 ?

<PostIt>

- `random.choices(liste, weights=poids)` renvoie une **liste** d'un élément tiré au sort, chaque élément ayant une chance proportionnelle à son poids
- `[0]` prend le premier élément de cette liste
- `list(d.keys())` : les clés ; `list(d.values())` : les valeurs, dans le même ordre

</PostIt>

<Indices>
<Indice>

Les poids sont les nombres d'apparitions : `list(table[mot].values())`.

</Indice>
<Indice>

`random.choices(possibles, weights=poids)` renvoie par exemple `['renard']` : il reste à prendre l'élément d'indice 0.

</Indice>
<Indice>

```text
FONCTION mot_suivant(table, mot)
    possibles ← les mots qui suivent mot
    poids ← leurs nombres d'apparitions
    RENVOYER un mot de possibles tiré au sort selon poids
```

</Indice>
</Indices>

<Correction>

```python
import random

table = {
    "le": {"renard": 3, "chien": 2},
    "renard": {"mange": 1, "dort": 1, ".": 1},
    "sa": {"tanière": 1},
}

def mot_suivant(table, mot):
    possibles = list(table[mot].keys())
    poids = list(table[mot].values())
    return random.choices(possibles, weights=poids)[0]

tirages = []
for essai in range(1000):
    tirages.append(mot_suivant(table, "le"))
print("renard :", tirages.count("renard"), "sur 1000")
print("chien :", tirages.count("chien"), "sur 1000")
```

</Correction>
</Enonce>
<CodeDepart>

```python
import random

table = {
    "le": {"renard": 3, "chien": 2},
    "renard": {"mange": 1, "dort": 1, ".": 1},
    "sa": {"tanière": 1},
}

def mot_suivant(table, mot):
    possibles = list(table[mot].keys())
    poids = ...
    return ...

tirages = []
for essai in range(1000):
    tirages.append(mot_suivant(table, "le"))
print("renard :", tirages.count("renard"), "sur 1000")
print("chien :", tirages.count("chien"), "sur 1000")
```

</CodeDepart>
<Verification>

```python
for _ in range(50):
    assert mot_suivant(table, "sa") == "tanière", "Après « sa », seul « tanière » est possible."
essais = [mot_suivant(table, "le") for _ in range(2000)]
assert set(essais) == {"renard", "chien"}, "Après « le », seuls renard et chien peuvent sortir, et les deux sortent."
part = essais.count("renard") / 2000
assert 0.5 < part < 0.7, f"renard doit sortir environ 3 fois sur 5 (obtenu : {part:.2f}) : les poids sont-ils utilisés ?"
assert set(mot_suivant(table, "renard") for _ in range(300)) == {"mange", "dort", "."}, "Après « renard », trois mots possibles."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-3-3" label="3.3 [Moyen] - Générer une phrase" type="python">
<Enonce>
### Générer une phrase

Le tableau du corpus et `mot_suivant` sont fournis. La fonction `generer(table, premier)` ajoute des mots tirés au sort jusqu'au point, ou jusqu'à 30 jetons au plus.

1. Compléter les deux `...` de la boucle.
2. Exécuter : les trois phrases qui commencent par « le » sont-elles identiques ? Pourquoi ?
3. **Modifier** la dernière boucle pour générer cinq phrases qui commencent par « une ».

<PostIt>

- `while condition:` répète tant que la condition est vraie
- `" ".join(liste)` colle les mots de la liste avec un espace entre chacun
- `mot_suivant(table, mot)` tire au sort un mot qui suit `mot`

</PostIt>

<Indices>
<Indice>

À chaque tour, le nouveau mot est tiré au sort **après le mot courant**, puis il devient le mot courant.

</Indice>
<Indice>

Le nouveau mot doit aussi être ajouté à la liste `phrase`.

</Indice>
<Indice>

```text
FONCTION generer(table, premier)
    phrase ← [premier] ; mot ← premier
    TANT QUE mot ≠ "." ET longueur(phrase) < 30
        mot ← mot_suivant(table, mot)
        AJOUTER mot À phrase
    FIN TANT QUE
    RENVOYER les mots de phrase séparés par des espaces
```

</Indice>
</Indices>

<Correction>

```python
import random

CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."
jetons = CORPUS.split()
table = {}
for i in range(len(jetons) - 1):
    mot, suivant = jetons[i], jetons[i + 1]
    if mot not in table:
        table[mot] = {}
    table[mot][suivant] = table[mot].get(suivant, 0) + 1

def mot_suivant(table, mot):
    return random.choices(list(table[mot].keys()), weights=list(table[mot].values()))[0]

def generer(table, premier):
    phrase = [premier]
    mot = premier
    while mot != "." and len(phrase) < 30:
        mot = mot_suivant(table, mot)
        phrase.append(mot)
    return " ".join(phrase)

for essai in range(5):
    print(generer(table, "une"))
# Les phrases diffèrent : chaque mot suivant est tiré au sort.
```

</Correction>
</Enonce>
<CodeDepart>

```python
import random

CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."
jetons = CORPUS.split()
table = {}
for i in range(len(jetons) - 1):
    mot, suivant = jetons[i], jetons[i + 1]
    if mot not in table:
        table[mot] = {}
    table[mot][suivant] = table[mot].get(suivant, 0) + 1

def mot_suivant(table, mot):
    return random.choices(list(table[mot].keys()), weights=list(table[mot].values()))[0]

def generer(table, premier):
    phrase = [premier]
    mot = premier
    while mot != "." and len(phrase) < 30:
        mot = ...
        phrase.append(...)
    return " ".join(phrase)

for essai in range(3):
    print(generer(table, "le"))
```

</CodeDepart>
<Verification>

```python
paires = set(zip(jetons, jetons[1:]))
vues = set()
for _ in range(200):
    p = generer(table, "le")
    mots = p.split()
    assert mots[0] == "le", "La phrase commence par le premier mot donné."
    assert mots[-1] == "." or len(mots) == 30, "La phrase s'arrête au point, ou à 30 jetons."
    assert all((a, b) in paires for a, b in zip(mots, mots[1:])), f"Paire absente du corpus dans : {p}"
    vues.add(p)
assert len(vues) > 3, "Les phrases générées doivent varier : le mot suivant est tiré au sort."
lignes = [l for l in SORTIE.strip().splitlines() if l.strip()]
assert len(lignes) == 5 and all(l.startswith("une ") for l in lignes), "La dernière boucle affiche cinq phrases qui commencent par « une »."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c8-3-4" label="3.4 [Moyen] - Sans hasard" type="python">
<Enonce>
### Sans hasard

Cette version de `generer` ne tire plus au sort : elle choisit toujours le mot **le plus fréquent** (en cas d'égalité, le premier rencontré dans le corpus).

1. Compléter la ligne de la boucle avec `plus_frequent`.
2. **Prédire** sur papier, à l'aide du tableau, la phrase produite à partir de « le ». L'écrire dans `prediction`, jetons séparés par des espaces, point compris.
3. Exécuter : la phrase change-t-elle d'une exécution à l'autre ?
4. **Modifier** la dernière ligne pour ranger dans `phrase_chien` la phrase produite à partir de « chien ».

<PostIt>

- `table[mot]` : le dictionnaire des mots qui suivent `mot`
- `plus_frequent(compte)` : le mot de plus grand compte (le premier en cas d'égalité)
- dans un dictionnaire, les clés sont rangées dans l'ordre où elles ont été ajoutées

</PostIt>

<Indices>
<Indice>

Après « renard », trois mots sont à égalité (mange, dort, « . ») : le premier rencontré dans le corpus est « mange ».

</Indice>
<Indice>

Après « poule », le point et « mange » sont à égalité ; le point apparaît en premier dans le corpus.

</Indice>
<Indice>

```text
TANT QUE mot ≠ "." ET longueur(phrase) < 30
    mot ← plus_frequent(table[mot])
    AJOUTER mot À phrase
FIN TANT QUE
```

</Indice>
</Indices>

<Correction>

```python
CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."
jetons = CORPUS.split()
table = {}
for i in range(len(jetons) - 1):
    mot, suivant = jetons[i], jetons[i + 1]
    if mot not in table:
        table[mot] = {}
    table[mot][suivant] = table[mot].get(suivant, 0) + 1

def plus_frequent(compte):
    meilleur = None
    for mot in compte:
        if meilleur is None or compte[mot] > compte[meilleur]:
            meilleur = mot
    return meilleur

def generer_sans_hasard(table, premier):
    phrase = [premier]
    mot = premier
    while mot != "." and len(phrase) < 30:
        mot = plus_frequent(table[mot])
        phrase.append(mot)
    return " ".join(phrase)

prediction = "le renard mange une poule ."
print(generer_sans_hasard(table, "le"))
phrase_chien = generer_sans_hasard(table, "chien")
print(phrase_chien)
# Sans hasard, la même demande donne toujours la même phrase.
```

</Correction>
</Enonce>
<CodeDepart>

```python
CORPUS = "le renard mange une poule . le renard dort dans sa tanière . une poule mange du grain . le chien dort dans la ferme . le chien voit le renard ."
jetons = CORPUS.split()
table = {}
for i in range(len(jetons) - 1):
    mot, suivant = jetons[i], jetons[i + 1]
    if mot not in table:
        table[mot] = {}
    table[mot][suivant] = table[mot].get(suivant, 0) + 1

def plus_frequent(compte):
    meilleur = None
    for mot in compte:
        if meilleur is None or compte[mot] > compte[meilleur]:
            meilleur = mot
    return meilleur

def generer_sans_hasard(table, premier):
    phrase = [premier]
    mot = premier
    while mot != "." and len(phrase) < 30:
        mot = ...
        phrase.append(mot)
    return " ".join(phrase)

prediction = "..."
print(generer_sans_hasard(table, "le"))
```

</CodeDepart>
<Verification>

```python
assert prediction.split() == "le renard mange une poule .".split(), "prediction : la phrase obtenue à partir de « le », point compris."
assert generer_sans_hasard(table, "le") == "le renard mange une poule .", "generer_sans_hasard(table, 'le') doit donner « le renard mange une poule . »."
assert generer_sans_hasard(table, "dort") == "dort dans sa tanière .", "À partir de « dort » : « dort dans sa tanière . »."
assert phrase_chien == "chien dort dans sa tanière .", "phrase_chien : la phrase produite à partir de « chien »."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
