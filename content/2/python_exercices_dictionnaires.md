---
title: 'Exercices : Dictionnaires'
description: 'Création, accès, modification et parcours des dictionnaires : fiche progressive par niveau.'
icon: "book-open"
chapter: Dictionnaires et Tables
badgeId: premiere_exercices_dictionnaires
meta: 'Dictionnaires Python : clés, valeurs, parcours et dictionnaires imbriqués'
level: premiere
prerequisites:
  - python_exercices_listes
audience: public
groupe: dictionnaires
groupeTitre: "Dictionnaires"
---

Le niveau **Pas à pas** reprend les gestes de base sur un dictionnaire (lire, créer, ajouter, modifier, supprimer, parcourir), avec un pense-bête de syntaxe à côté de chaque énoncé. Les exercices vont ensuite de **Introduction** à **Expert**, puis viennent les **mini-projets**, pour qui avance vite.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne le pseudo-code, qui reste à traduire en Python.
Les noms de variables et de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="les-dictionnaires-python" courseTitle="Les dictionnaires">

<ExerciseSection id="1nsi-dicos-0-1" label="0.1 [Pas à pas] - Lire des valeurs" type="python">
<Enonce>
### Lire des valeurs

Le dictionnaire `capitales` est déjà écrit dans l'éditeur. Il associe un pays (la **clé**) à sa capitale (la **valeur**) :

```python
capitales = {"France": "Paris", "Italie": "Rome", "Japon": "Tokyo"}
```

Afficher, une par ligne : le dictionnaire entier, la capitale de l'Italie, celle du Japon, puis le nombre de pays qu'il contient.

Affichage attendu :

```
{'France': 'Paris', 'Italie': 'Rome', 'Japon': 'Tokyo'}
Rome
Tokyo
3
```

<PostIt>

- `print(d)` : affiche tout le dictionnaire
- `d[cle]` : la valeur associée à la clé
- ex. `capitales["France"]` → `"Paris"`
- `len(d)` : le nombre de clés

</PostIt>

<Indices>
<Indice>

Chaque ligne affichée correspond à un `print(...)` : il en faut quatre.

</Indice>
<Indice>

On lit une valeur avec sa clé entre crochets, comme un indice de liste : `capitales["Italie"]`.

</Indice>
<Indice>

```text
AFFICHER capitales
AFFICHER capitales["Italie"]
AFFICHER capitales["Japon"]
AFFICHER longueur(capitales)
```

</Indice>
</Indices>

<Correction>

```python
capitales = {"France": "Paris", "Italie": "Rome", "Japon": "Tokyo"}
print(capitales)
print(capitales["Italie"])
print(capitales["Japon"])
print(len(capitales))
```

</Correction>
</Enonce>
<CodeDepart>

```python
capitales = {"France": "Paris", "Italie": "Rome", "Japon": "Tokyo"}
```

</CodeDepart>
<Verification>

```python
lignes = SORTIE.strip().splitlines()
assert len(lignes) == 4, "Quatre lignes affichées : le dictionnaire, deux capitales, le nombre de pays."
lignes = lignes + [""] * 4
assert lignes[0] == "{'France': 'Paris', 'Italie': 'Rome', 'Japon': 'Tokyo'}", "Ligne 1 : le dictionnaire entier, avec print(capitales)."
assert lignes[1] == "Rome" and lignes[2] == "Tokyo", "Lignes 2 et 3 : les capitales de l'Italie et du Japon."
assert lignes[3] == "3", "Ligne 4 : le nombre de pays."
assert "len(" in PROGRAMME, "Compter les pays avec len plutôt qu'écrire 3."
assert PROGRAMME.count("capitales[") >= 2, "Lire les capitales avec capitales[...] plutôt que les recopier."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-0-2" label="0.2 [Pas à pas] - Créer un dictionnaire" type="python">
<Enonce>
### Créer un dictionnaire

Créer un dictionnaire `animal` qui décrit un renard, avec trois clés :
- `"nom"` associée à `"Roux"` ;
- `"espece"` associée à `"renard"` ;
- `"age"` associée au nombre `4`.

Puis afficher le dictionnaire, et sur une deuxième ligne la valeur de sa clé `"nom"`.

Affichage attendu :

```
{'nom': 'Roux', 'espece': 'renard', 'age': 4}
Roux
```

<PostIt>

Créer un dictionnaire :

```python
d = {"cle1": valeur1, "cle2": valeur2}
```

- entre accolades, des paires `clé: valeur` séparées par des virgules
- les clés textes prennent des guillemets
- un nombre s'écrit sans guillemets : `4`, pas `"4"`

</PostIt>

<Indices>
<Indice>

Les trois paires s'écrivent dans les mêmes accolades : `{"nom": "Roux", …}`.

</Indice>
<Indice>

Le nom se lit ensuite avec `animal["nom"]`.

</Indice>
<Indice>

```text
animal ← le dictionnaire "nom" → "Roux", "espece" → "renard", "age" → 4
AFFICHER animal
AFFICHER animal["nom"]
```

</Indice>
</Indices>

<Correction>

```python
animal = {"nom": "Roux", "espece": "renard", "age": 4}
print(animal)
print(animal["nom"])
```

</Correction>
</Enonce>
<Verification>

```python
assert animal == {"nom": "Roux", "espece": "renard", "age": 4}, "Le dictionnaire animal : trois clés, l'âge est le nombre 4."
lignes = SORTIE.strip().splitlines()
assert lignes == ["{'nom': 'Roux', 'espece': 'renard', 'age': 4}", "Roux"], "Deux lignes : le dictionnaire, puis le nom."
assert 'animal["nom"]' in PROGRAMME or "animal['nom']" in PROGRAMME, "Lire le nom avec animal[\"nom\"]."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-0-3" label="0.3 [Pas à pas] - Ajouter des clés" type="python">
<Enonce>
### Ajouter des clés

Le dictionnaire `stock` est déjà écrit dans l'éditeur :

```python
stock = {"pommes": 12, "poires": 5}
```

Sans réécrire le dictionnaire, y ajouter 8 kiwis puis 0 banane, et afficher `stock`.

Affichage attendu :

```
{'pommes': 12, 'poires': 5, 'kiwis': 8, 'bananes': 0}
```

<PostIt>

- `d[cle] = valeur` : ajoute la clé si elle n'existe pas
- ex. `stock["kiwis"] = 8`
- une nouvelle clé se range après les autres
- `d = {}` : un dictionnaire vide, à remplir ensuite

</PostIt>

<Indices>
<Indice>

Une ligne par nouvel article : il en faut deux.

</Indice>
<Indice>

`stock = {...}` remplacerait tout le dictionnaire : écrire plutôt `stock["kiwis"] = 8`.

</Indice>
<Indice>

```text
stock["kiwis"] ← 8
stock["bananes"] ← 0
AFFICHER stock
```

</Indice>
</Indices>

<Correction>

```python
stock = {"pommes": 12, "poires": 5}
stock["kiwis"] = 8
stock["bananes"] = 0
print(stock)
```

</Correction>
</Enonce>
<CodeDepart>

```python
stock = {"pommes": 12, "poires": 5}
```

</CodeDepart>
<Verification>

```python
code = PROGRAMME.replace(" ", "").replace("'", '"')
assert stock == {"pommes": 12, "poires": 5, "kiwis": 8, "bananes": 0}, "Le stock final : pommes, poires, kiwis et bananes."
assert 'stock["kiwis"]=' in code and 'stock["bananes"]=' in code, "Ne pas réécrire le dictionnaire : ajouter chaque article avec stock[\"…\"] = …"
assert SORTIE.strip().endswith("{'pommes': 12, 'poires': 5, 'kiwis': 8, 'bananes': 0}"), "Afficher le stock à la fin."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-0-4" label="0.4 [Pas à pas] - Modifier des valeurs" type="python">
<Enonce>
### Modifier des valeurs

Le dictionnaire `scores` est déjà écrit dans l'éditeur :

```python
scores = {"Léa": 10, "Tom": 7}
```

Tom gagne 5 points et le score de Léa double. Modifier les deux valeurs **à partir de leur valeur actuelle** (sans écrire 12 ni 20), puis afficher `scores`.

Affichage attendu :

```
{'Léa': 20, 'Tom': 12}
```

<PostIt>

- `d[cle] = valeur` : remplace la valeur si la clé existe déjà
- `d[cle] = d[cle] + 5` : augmente la valeur de 5
- `d[cle] = d[cle] * 2` : double la valeur
- modifier une valeur ne change pas l'ordre des clés

</PostIt>

<Indices>
<Indice>

À droite du `=`, `scores["Tom"]` vaut encore l'ancien score : 7.

</Indice>
<Indice>

`scores["Tom"] = scores["Tom"] + 5` calcule 7 + 5 puis range 12 sous la clé `"Tom"`.

</Indice>
<Indice>

```text
scores["Tom"] ← scores["Tom"] + 5
scores["Léa"] ← scores["Léa"] × 2
AFFICHER scores
```

</Indice>
</Indices>

<Correction>

```python
scores = {"Léa": 10, "Tom": 7}
scores["Tom"] = scores["Tom"] + 5
scores["Léa"] = scores["Léa"] * 2
print(scores)
```

</Correction>
</Enonce>
<CodeDepart>

```python
scores = {"Léa": 10, "Tom": 7}
```

</CodeDepart>
<Verification>

```python
code = PROGRAMME.replace(" ", "").replace("'", '"')
assert scores == {"Léa": 20, "Tom": 12}, "Les scores finaux : Léa 20, Tom 12."
assert code.count('scores["Tom"]') >= 2 and code.count('scores["Léa"]') >= 2, "Calculer chaque nouveau score à partir de l'ancien : scores[\"Tom\"] = scores[\"Tom\"] + 5."
assert "12" not in code and "20" not in code, "Ne pas écrire 12 ni 20 : les calculer."
assert SORTIE.strip().endswith("{'Léa': 20, 'Tom': 12}"), "Afficher les scores à la fin."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-0-5" label="0.5 [Pas à pas] - Tester et supprimer une clé" type="python">
<Enonce>
### Tester et supprimer une clé

Le dictionnaire `inscrits` est déjà écrit dans l'éditeur. Il associe chaque élève inscrit au club à sa classe :

```python
inscrits = {"Léa": "1A", "Tom": "1B", "Inès": "1A"}
```

Afficher si `"Noé"` est inscrit, puis si `"Léa"` l'est. Ensuite, Tom quitte le club : supprimer sa clé, puis afficher `inscrits`.

Affichage attendu :

```
False
True
{'Léa': '1A', 'Inès': '1A'}
```

<PostIt>

- `cle in d` : `True` si la clé existe, `False` sinon
- `del d[cle]` : supprime la clé et sa valeur
- `del` sur une clé absente provoque une erreur
- `in` cherche parmi les **clés**, pas parmi les valeurs

</PostIt>

<Indices>
<Indice>

`print("Noé" in inscrits)` affiche directement `True` ou `False`.

</Indice>
<Indice>

`del inscrits["Tom"]` retire Tom et sa classe.

</Indice>
<Indice>

```text
AFFICHER "Noé" est une clé de inscrits
AFFICHER "Léa" est une clé de inscrits
supprimer la clé "Tom" de inscrits
AFFICHER inscrits
```

</Indice>
</Indices>

<Correction>

```python
inscrits = {"Léa": "1A", "Tom": "1B", "Inès": "1A"}
print("Noé" in inscrits)
print("Léa" in inscrits)
del inscrits["Tom"]
print(inscrits)
```

</Correction>
</Enonce>
<CodeDepart>

```python
inscrits = {"Léa": "1A", "Tom": "1B", "Inès": "1A"}
```

</CodeDepart>
<Verification>

```python
lignes = SORTIE.strip().splitlines()
assert lignes[:2] == ["False", "True"], "Lignes 1 et 2 : Noé n'est pas inscrit (False), Léa l'est (True)."
assert inscrits == {"Léa": "1A", "Inès": "1A"}, "Tom n'est plus dans le dictionnaire."
assert lignes[-1:] == ["{'Léa': '1A', 'Inès': '1A'}"], "Dernière ligne : le dictionnaire sans Tom."
assert PROGRAMME.count(" in inscrits") >= 2, "Tester l'inscription avec in."
assert "del " in PROGRAMME, "Supprimer Tom avec del."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-0-6" label="0.6 [Pas à pas] - Parcourir les clés" type="python">
<Enonce>
### Parcourir les clés

Le dictionnaire `ages` est déjà écrit dans l'éditeur :

```python
ages = {"Léa": 16, "Tom": 17, "Inès": 15}
```

Avec une boucle `for` et un seul `print`, afficher une phrase par élève.

Affichage attendu :

```
Léa a 16 ans
Tom a 17 ans
Inès a 15 ans
```

<PostIt>

Parcourir les clés d'un dictionnaire :

```python
for cle in d:
    print(cle, d[cle])
```

- à chaque tour, `cle` prend la clé suivante, dans l'ordre du dictionnaire
- `d[cle]` donne la valeur associée
- le nom `cle` est libre : `nom` convient ici

</PostIt>

<Indices>
<Indice>

`for nom in ages:` fait un tour par élève ; `nom` vaut `"Léa"`, puis `"Tom"`, puis `"Inès"`.

</Indice>
<Indice>

`print(nom, "a", ages[nom], "ans")` met une espace entre chaque morceau.

</Indice>
<Indice>

```text
POUR CHAQUE nom DES clés de ages
    AFFICHER nom, "a", ages[nom], "ans"
```

</Indice>
</Indices>

<Correction>

```python
ages = {"Léa": 16, "Tom": 17, "Inès": 15}
for nom in ages:
    print(nom, "a", ages[nom], "ans")
```

</Correction>
</Enonce>
<CodeDepart>

```python
ages = {"Léa": 16, "Tom": 17, "Inès": 15}
```

</CodeDepart>
<Verification>

```python
lignes = SORTIE.strip().splitlines()
assert lignes == ["Léa a 16 ans", "Tom a 17 ans", "Inès a 15 ans"], "Une phrase par élève, dans l'ordre : « Léa a 16 ans »."
assert "for " in PROGRAMME, "Parcourir le dictionnaire avec une boucle for."
assert PROGRAMME.count("print") == 1, "Un seul print, dans la boucle."
assert "ages[" in PROGRAMME, "Lire chaque âge avec ages[nom]."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-0-7" label="0.7 [Pas à pas] - Parcourir les couples et les valeurs" type="python">
<Enonce>
### Parcourir les couples et les valeurs

Le dictionnaire `quantites` est déjà écrit dans l'éditeur :

```python
quantites = {"vis": 120, "écrous": 80, "clous": 45}
```

1. Avec une boucle sur `quantites.items()`, afficher chaque article et sa quantité.
2. Avec une boucle sur `quantites.values()`, calculer le total des quantités, puis l'afficher.

Affichage attendu :

```
vis : 120
écrous : 80
clous : 45
Total : 245
```

<PostIt>

```python
for cle, valeur in d.items():
    print(cle, valeur)
```

- `d.items()` : les couples clé-valeur, deux variables dans le `for`
- `d.values()` : seulement les valeurs
- `d.keys()` : seulement les clés (comme `for cle in d`)
- un total démarre à `0` avant la boucle

</PostIt>

<Indices>
<Indice>

`for article, q in quantites.items():` donne à chaque tour le nom de l'article et sa quantité.

</Indice>
<Indice>

Pour le total : `total = 0` avant la deuxième boucle, puis `total = total + q` à chaque tour. Le `print` du total se place après la boucle, sans décalage.

</Indice>
<Indice>

```text
POUR CHAQUE (article, q) DE quantites
    AFFICHER article, ":", q
total ← 0
POUR CHAQUE q DES valeurs de quantites
    total ← total + q
AFFICHER "Total :", total
```

</Indice>
</Indices>

<Correction>

```python
quantites = {"vis": 120, "écrous": 80, "clous": 45}
for article, q in quantites.items():
    print(article, ":", q)
total = 0
for q in quantites.values():
    total = total + q
print("Total :", total)
```

</Correction>
</Enonce>
<CodeDepart>

```python
quantites = {"vis": 120, "écrous": 80, "clous": 45}
```

</CodeDepart>
<Verification>

```python
lignes = SORTIE.strip().splitlines()
assert lignes[:3] == ["vis : 120", "écrous : 80", "clous : 45"], "Une ligne par article : « vis : 120 »."
assert lignes[3:] == ["Total : 245"], "Dernière ligne : « Total : 245 »."
assert ".items()" in PROGRAMME, "Parcourir les couples avec quantites.items()."
assert ".values()" in PROGRAMME, "Calculer le total en parcourant quantites.values()."
assert "245" not in PROGRAMME and "sum(" not in PROGRAMME, "Calculer le total avec une boucle, sans sum."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-0-8" label="0.8 [Pas à pas] - Compter avec un dictionnaire" type="python">
<Enonce>
### Compter avec un dictionnaire

La liste `votes` est déjà écrite dans l'éditeur : chaque élève a voté pour l'animal de la classe.

```python
votes = ["chat", "chien", "chat", "lapin", "chat", "chien"]
```

Remplir un dictionnaire `resultats`, vide au départ, qui associe chaque animal à son nombre de voix : la première fois qu'un animal apparaît, **ajouter** sa clé avec la valeur 1 ; les fois suivantes, **augmenter** sa valeur de 1. Afficher `resultats`.

Affichage attendu :

```
{'chat': 3, 'chien': 2, 'lapin': 1}
```

<PostIt>

Compter avec un dictionnaire :

```python
compte = {}
for x in liste:
    if x in compte:
        compte[x] = compte[x] + 1
    else:
        compte[x] = 1
```

- `x in compte` : l'a-t-on déjà vu ?
- oui : on **modifie** sa valeur ; non : on **ajoute** la clé

</PostIt>

<Indices>
<Indice>

Commencer par `resultats = {}`, puis parcourir la liste `votes` avec une boucle `for`.

</Indice>
<Indice>

`resultats["chat"] = resultats["chat"] + 1` provoque une erreur si `"chat"` n'est pas encore une clé : d'où le test avec `in`.

</Indice>
<Indice>

```text
resultats ← dictionnaire vide
POUR CHAQUE animal DE votes
    SI animal est une clé de resultats ALORS resultats[animal] ← resultats[animal] + 1
    SINON resultats[animal] ← 1
AFFICHER resultats
```

</Indice>
</Indices>

<Correction>

```python
votes = ["chat", "chien", "chat", "lapin", "chat", "chien"]
resultats = {}
for animal in votes:
    if animal in resultats:
        resultats[animal] = resultats[animal] + 1
    else:
        resultats[animal] = 1
print(resultats)
```

</Correction>
</Enonce>
<CodeDepart>

```python
votes = ["chat", "chien", "chat", "lapin", "chat", "chien"]
```

</CodeDepart>
<Verification>

```python
assert resultats == {"chat": 3, "chien": 2, "lapin": 1}, "Le décompte : chat 3, chien 2, lapin 1."
assert "for " in PROGRAMME and " in resultats" in PROGRAMME, "Une boucle for, et un test avec in pour savoir si l'animal est déjà compté."
assert "count(" not in PROGRAMME and "Counter" not in PROGRAMME, "Compter dans le dictionnaire, sans count ni Counter."
assert SORTIE.strip().endswith("{'chat': 3, 'chien': 2, 'lapin': 1}"), "Afficher resultats à la fin."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-1-1" label="1.1 [Introduction] - Prix d'un article" type="python">
<Enonce>
### Prix d'un article

`catalogue` est un dictionnaire qui associe à chaque article son prix, par exemple `{"pomme": 0.5, "pain": 1.2}`.

Écrire une fonction `prix_de(catalogue, article)` qui renvoie le prix de l'article, ou `None` s'il n'est pas au catalogue.

<PostIt>

- `d[cle]` : valeur associée à la clé ; erreur si la clé n'existe pas
- `cle in d` : vrai si la clé existe
- `return None` : « pas de valeur »
- ex. `{"pain": 1.2}["pain"]` → `1.2`

</PostIt>

<Indices>
<Indice>

`catalogue[article]` provoque une erreur si l'article est absent : tester d'abord `article in catalogue`.

</Indice>
<Indice>

La méthode `catalogue.get(article)` renvoie déjà `None` pour une clé absente.

</Indice>
<Indice>

```text
FONCTION prix_de(catalogue, article)
    SI article est une clé de catalogue ALORS RENVOYER catalogue[article]
    RENVOYER None
```

</Indice>
</Indices>

<Correction>

```python
def prix_de(catalogue: dict, article: str):
    if article in catalogue:
        return catalogue[article]
    return None
```

</Correction>
</Enonce>
<Verification>

```python
cat = {"pomme": 0.5, "pain": 1.2}
assert prix_de(cat, "pain") == 1.2 and prix_de(cat, "pomme") == 0.5, "Articles présents."
assert prix_de(cat, "lait") is None and prix_de({}, "pain") is None, "Article absent : None."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-1-2" label="1.2 [Introduction] - Fiche d'identité" type="python">
<Enonce>
### Fiche d'identité

Écrire une fonction `fiche(nom, age, ville)` qui renvoie un dictionnaire avec les clés `"nom"`, `"age"` et `"ville"`.

Exemple : `fiche("Roux", 4, "Lyon")` renvoie `{"nom": "Roux", "age": 4, "ville": "Lyon"}`.

<PostIt>

- `{"cle": valeur, "autre": valeur2}` : crée un dictionnaire
- les clés textes s'écrivent entre guillemets
- les valeurs peuvent être des variables
- `return` renvoie le dictionnaire entier

</PostIt>

<Indices>
<Indice>

Un dictionnaire s'écrit entre accolades, avec des paires `clé: valeur` séparées par des virgules.

</Indice>
<Indice>

Les clés sont des textes : elles prennent des guillemets.

</Indice>
<Indice>

```text
FONCTION fiche(nom, age, ville)
    RENVOYER le dictionnaire "nom" → nom, "age" → age, "ville" → ville
```

</Indice>
</Indices>

<Correction>

```python
def fiche(nom: str, age: int, ville: str) -> dict:
    return {"nom": nom, "age": age, "ville": ville}
```

</Correction>
</Enonce>
<Verification>

```python
assert fiche("Roux", 4, "Lyon") == {"nom": "Roux", "age": 4, "ville": "Lyon"}, "Fiche de Roux."
assert fiche("Goupil", 7, "Metz")["age"] == 7, "La clé age contient l'âge."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-1-3" label="1.3 [Introduction] - Enregistrer une note" type="python">
<Enonce>
### Enregistrer une note

`notes` est un dictionnaire qui associe un élève à sa note.

Écrire une fonction `enregistrer(notes, eleve, note)` qui ajoute la note de l'élève, ou la remplace s'il en avait déjà une. Elle modifie `notes` et ne renvoie rien.

<PostIt>

- `d[cle] = valeur` : ajoute la clé, ou remplace sa valeur si elle existe déjà
- le dictionnaire reçu est modifié directement
- une fonction sans `return` renvoie `None`
- pas besoin de tester si la clé existe

</PostIt>

<Indices>
<Indice>

`d[cle] = valeur` ajoute la clé si elle n'existe pas, et remplace la valeur sinon.

</Indice>
<Indice>

Un dictionnaire passé à une fonction n'est pas copié : le modifier dans la fonction le modifie partout.

</Indice>
<Indice>

```text
FONCTION enregistrer(notes, eleve, note)
    notes[eleve] ← note
```

</Indice>
</Indices>

<Correction>

```python
def enregistrer(notes: dict, eleve: str, note: float) -> None:
    notes[eleve] = note
```

</Correction>
</Enonce>
<Verification>

```python
n = {"Léa": 12}
assert enregistrer(n, "Tom", 15) is None, "La fonction ne renvoie rien."
assert n == {"Léa": 12, "Tom": 15}, "Tom est ajouté."
enregistrer(n, "Léa", 18)
assert n == {"Léa": 18, "Tom": 15}, "La note de Léa est remplacée."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-1-4" label="1.4 [Introduction] - Total du stock" type="python">
<Enonce>
### Total du stock

`stock` associe chaque produit à la quantité en réserve.

Écrire une fonction `total(stock)` qui renvoie le nombre total d'objets en réserve.

Contrainte : avec une boucle.

<PostIt>

- `for cle in d:` : parcourt les clés
- `d.values()` : les valeurs ; `for v in d.values():`
- un total démarre à `0`
- `sum` n'est pas demandé ici : une boucle

</PostIt>

<Indices>
<Indice>

`for produit in stock:` parcourt les clés. `stock[produit]` donne la quantité.

</Indice>
<Indice>

`for quantite in stock.values():` parcourt directement les valeurs.

</Indice>
<Indice>

```text
FONCTION total(stock)
    t ← 0
    POUR CHAQUE quantite DES valeurs de stock : t ← t + quantite
    RENVOYER t
```

</Indice>
</Indices>

<Correction>

```python
def total(stock: dict) -> int:
    t = 0
    for quantite in stock.values():
        t = t + quantite
    return t
```

</Correction>
</Enonce>
<Verification>

```python
assert total({"vis": 120, "écrous": 80, "clous": 0}) == 200, "120 + 80 + 0."
assert total({}) == 0, "Stock vide."
import re
assert re.search(r"\b(for|while)\b", PROGRAMME), "Avec une boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-1-5" label="1.5 [Introduction] - Retirer un article" type="python">
<Enonce>
### Retirer un article

`panier` associe un article à une quantité.

Écrire une fonction `retirer(panier, article)` qui enlève l'article du panier et renvoie `True`. Si l'article n'est pas dans le panier, elle ne change rien et renvoie `False`.

<PostIt>

- `del d[cle]` : supprime la clé et sa valeur ; erreur si la clé n'existe pas
- `cle in d` : vrai si la clé existe
- `return True` / `return False` : renvoie un booléen
- ex. après `del p["pain"]`, `{"pain": 1, "lait": 2}` devient `{"lait": 2}`

</PostIt>

<Indices>
<Indice>

`del panier[article]` provoque une erreur si l'article est absent : tester d'abord `article in panier`.

</Indice>
<Indice>

Le panier reçu est modifié directement : la fonction n'a pas à le renvoyer.

</Indice>
<Indice>

```text
FONCTION retirer(panier, article)
    SI article est une clé de panier ALORS
        supprimer la clé article de panier
        RENVOYER Vrai
    RENVOYER Faux
```

</Indice>
</Indices>

<Correction>

```python
def retirer(panier: dict, article: str) -> bool:
    if article in panier:
        del panier[article]
        return True
    return False
```

</Correction>
</Enonce>
<Verification>

```python
p = {"pomme": 3, "pain": 1}
assert retirer(p, "pain") is True, "Le pain est dans le panier : True."
assert p == {"pomme": 3}, "Le pain a disparu du panier."
assert retirer(p, "lait") is False and p == {"pomme": 3}, "Article absent : False, panier inchangé."
assert retirer({}, "pomme") is False, "Panier vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-1-6" label="1.6 [Introduction] - Élèves admis" type="python">
<Enonce>
### Élèves admis

`notes` associe chaque élève à sa note sur 20.

Écrire une fonction `admis(notes)` qui renvoie la liste des élèves qui ont au moins 10, dans l'ordre du dictionnaire.

Exemple : `admis({"Léa": 12, "Tom": 8, "Inès": 10})` renvoie `["Léa", "Inès"]`.

<PostIt>

- `for cle, valeur in d.items():` : parcourt les couples clé-valeur
- `liste = []` puis `liste.append(x)` : remplit une liste
- `>=` : supérieur ou égal
- ex. `for nom, note in {"Léa": 12}.items():` donne `nom = "Léa"` et `note = 12`

</PostIt>

<Indices>
<Indice>

Partir d'une liste vide, puis parcourir les couples `(eleve, note)`.

</Indice>
<Indice>

Ajouter le **nom** de l'élève à la liste quand sa note vaut au moins 10.

</Indice>
<Indice>

```text
FONCTION admis(notes)
    liste ← liste vide
    POUR CHAQUE (eleve, note) DE notes
        SI note ≥ 10 ALORS ajouter eleve à liste
    RENVOYER liste
```

</Indice>
</Indices>

<Correction>

```python
def admis(notes: dict) -> list:
    liste = []
    for eleve, note in notes.items():
        if note >= 10:
            liste.append(eleve)
    return liste
```

</Correction>
</Enonce>
<Verification>

```python
assert admis({"Léa": 12, "Tom": 8, "Inès": 10}) == ["Léa", "Inès"], "Léa et Inès ont au moins 10."
assert admis({"Noé": 9.5, "Zoé": 4}) == [], "Personne n'a 10."
assert admis({}) == [], "Aucun élève."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-2-1" label="2.1 [Facile] - Compter les lettres" type="python">
<Enonce>
### Compter les lettres

Écrire une fonction `occurrences(mot)` qui renvoie un dictionnaire associant à chaque caractère de `mot` son nombre d'apparitions.

Exemple : `occurrences("renard")` renvoie `{"r": 2, "e": 1, "n": 1, "a": 1, "d": 1}`.

<PostIt>

- `d = {}` : dictionnaire vide
- `c in d` : la clé existe-t-elle déjà ?
- `d[c] = d[c] + 1` : augmente une valeur existante
- `d[c] = 1` : crée une nouvelle clé

</PostIt>

<Indices>
<Indice>

Partir d'un dictionnaire vide et parcourir le mot.

</Indice>
<Indice>

Si le caractère est déjà une clé, augmenter sa valeur. Sinon, créer la clé avec la valeur 1.

</Indice>
<Indice>

```text
FONCTION occurrences(mot)
    compte ← dictionnaire vide
    POUR CHAQUE c DE mot
        SI c est une clé de compte ALORS compte[c] ← compte[c] + 1
        SINON compte[c] ← 1
    RENVOYER compte
```

</Indice>
</Indices>

<Correction>

```python
def occurrences(mot: str) -> dict:
    compte = {}
    for c in mot:
        if c in compte:
            compte[c] = compte[c] + 1
        else:
            compte[c] = 1
    return compte
```

</Correction>
</Enonce>
<Verification>

```python
assert occurrences("renard") == {"r": 2, "e": 1, "n": 1, "a": 1, "d": 1}, "renard."
assert occurrences("") == {} and occurrences("aaa") == {"a": 3}, "Vide, puis une seule lettre."
assert "Counter" not in PROGRAMME and "count(" not in PROGRAMME, "Sans Counter ni count."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-2-2" label="2.2 [Facile] - Meilleur score" type="python">
<Enonce>
### Meilleur score

`scores` associe chaque joueur à son score. Écrire une fonction `champion(scores)` qui renvoie le nom du joueur au plus haut score (le premier rencontré en cas d'égalité), ou `None` si le dictionnaire est vide.

<PostIt>

- `for cle, valeur in d.items():` : parcourt les couples clé-valeur
- `x is None` : teste l'absence de valeur
- `>` strict garde le premier en cas d'égalité
- un dictionnaire vide ne fait faire aucun tour de boucle

</PostIt>

<Indices>
<Indice>

Comme pour un maximum dans une liste, mais en gardant la **clé** du meilleur.

</Indice>
<Indice>

`for joueur, score in scores.items():` donne la clé et la valeur à chaque tour.

</Indice>
<Indice>

```text
FONCTION champion(scores)
    meilleur ← None
    POUR CHAQUE (joueur, score) DE scores
        SI meilleur = None OU score > scores[meilleur] ALORS meilleur ← joueur
    RENVOYER meilleur
```

</Indice>
</Indices>

<Correction>

```python
def champion(scores: dict):
    meilleur = None
    for joueur, score in scores.items():
        if meilleur is None or score > scores[meilleur]:
            meilleur = joueur
    return meilleur
```

</Correction>
</Enonce>
<Verification>

```python
assert champion({"Léa": 120, "Tom": 340, "Inès": 210}) == "Tom", "Tom a le meilleur score."
assert champion({"A": 5, "B": 5}) == "A", "Égalité : le premier."
assert champion({}) is None, "Aucun joueur : None."
assert champion({"Solo": -3}) == "Solo", "Un seul joueur, même avec un score négatif."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-2-3" label="2.3 [Facile] - À recommander" type="python">
<Enonce>
### À recommander

Écrire une fonction `a_commander(stock, seuil)` qui renvoie un **nouveau** dictionnaire contenant seulement les produits dont la quantité est strictement inférieure à `seuil`.

<PostIt>

- `for cle, valeur in d.items():` : parcourt les couples
- `nouveau = {}` puis `nouveau[cle] = valeur` : remplit un nouveau dictionnaire
- `<` : strictement inférieur
- le dictionnaire reçu ne doit pas changer

</PostIt>

<Indices>
<Indice>

Parcourir les paires `(produit, quantite)` et recopier celles qui passent le test.

</Indice>
<Indice>

Le dictionnaire `stock` reçu ne doit pas changer.

</Indice>
<Indice>

```text
FONCTION a_commander(stock, seuil)
    resultat ← dictionnaire vide
    POUR CHAQUE (produit, quantite) DE stock
        SI quantite < seuil ALORS resultat[produit] ← quantite
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def a_commander(stock: dict, seuil: int) -> dict:
    resultat = {}
    for produit, quantite in stock.items():
        if quantite < seuil:
            resultat[produit] = quantite
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
s = {"vis": 120, "écrous": 8, "clous": 0, "colle": 10}
assert a_commander(s, 10) == {"écrous": 8, "clous": 0}, "Sous 10 : écrous et clous."
assert len(s) == 4, "Le stock d'origine n'est pas modifié."
assert a_commander(s, 0) == {}, "Seuil 0 : rien."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-2-4" label="2.4 [Facile] - Fusionner deux paniers" type="python">
<Enonce>
### Fusionner deux paniers

Un panier associe un article à une quantité. Écrire une fonction `fusionner(p1, p2)` qui renvoie un nouveau panier contenant les articles des deux, en **additionnant** les quantités des articles communs.

Exemple : `{"pomme": 3, "pain": 1}` et `{"pomme": 2, "lait": 1}` donnent `{"pomme": 5, "pain": 1, "lait": 1}`.

<PostIt>

- `dict(d)` : copie du dictionnaire `d`
- `cle in d` : la clé existe-t-elle ?
- `d[cle] = d[cle] + q` : ajoute à une valeur existante
- `for cle, valeur in d.items():` : parcourt les couples

</PostIt>

<Indices>
<Indice>

Commencer par une copie de `p1` : `dict(p1)`.

</Indice>
<Indice>

Puis ajouter chaque article de `p2`, en additionnant si l'article existe déjà.

</Indice>
<Indice>

```text
FONCTION fusionner(p1, p2)
    resultat ← copie de p1
    POUR CHAQUE (article, q) DE p2
        SI article ∈ resultat ALORS resultat[article] ← resultat[article] + q
        SINON resultat[article] ← q
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def fusionner(p1: dict, p2: dict) -> dict:
    resultat = dict(p1)
    for article, q in p2.items():
        if article in resultat:
            resultat[article] = resultat[article] + q
        else:
            resultat[article] = q
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
a = {"pomme": 3, "pain": 1}
b = {"pomme": 2, "lait": 1}
assert fusionner(a, b) == {"pomme": 5, "pain": 1, "lait": 1}, "Fusion de l'exemple."
assert a == {"pomme": 3, "pain": 1} and b == {"pomme": 2, "lait": 1}, "Les paniers d'origine ne changent pas."
assert fusionner({}, b) == b and fusionner(a, {}) == a, "Avec un panier vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-2-5" label="2.5 [Facile] - Valeur d'un mot au Scrabble" type="python">
<Enonce>
### Valeur d'un mot au Scrabble

`points` associe chaque lettre (en minuscule) à sa valeur au Scrabble, par exemple `{"a": 1, "d": 2, "k": 10}`.

Écrire une fonction `score(mot, points)` qui renvoie la valeur du mot, c'est-à-dire la somme des valeurs de ses lettres. Un caractère absent de `points` (un trait d'union, une lettre oubliée) vaut 0.

Exemple : avec `{"r": 1, "e": 1, "n": 1, "a": 1, "d": 2}`, `score("renard", points)` renvoie `7`.

<PostIt>

- `for c in mot:` : parcourt les caractères du mot
- `d.get(cle, 0)` : la valeur de la clé, ou `0` si la clé n'existe pas
- un total démarre à `0`
- ex. `{"a": 1}.get("z", 0)` → `0`

</PostIt>

<Indices>
<Indice>

Parcourir le mot lettre par lettre et ajouter la valeur de chaque lettre à un total.

</Indice>
<Indice>

`points[c]` provoque une erreur pour un caractère absent ; `points.get(c, 0)` renvoie 0 à la place.

</Indice>
<Indice>

```text
FONCTION score(mot, points)
    total ← 0
    POUR CHAQUE c DE mot
        total ← total + (points[c] si c est une clé de points, sinon 0)
    RENVOYER total
```

</Indice>
</Indices>

<Correction>

```python
def score(mot: str, points: dict) -> int:
    total = 0
    for c in mot:
        total = total + points.get(c, 0)
    return total
```

</Correction>
</Enonce>
<Verification>

```python
pts = {"r": 1, "e": 1, "n": 1, "a": 1, "d": 2, "k": 10, "z": 10}
assert score("renard", pts) == 7, "r, e, n, a, r : 1 chacune ; d : 2."
assert score("kayak", pts) == 22, "k vaut 10 et y, absent, vaut 0."
assert score("", pts) == 0 and score("t-z", pts) == 10, "Mot vide ; caractères absents."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-2-6" label="2.6 [Facile] - Deux relevés de stock" type="python">
<Enonce>
### Deux relevés de stock

Le magasin compte son stock deux fois de suite, pour vérifier les comptages. Chaque relevé associe un produit à la quantité trouvée.

Écrire une fonction `en_commun(releve1, releve2)` qui renvoie la liste **triée** des produits présents dans les deux relevés **avec la même quantité**.

Exemple : `{"vis": 10, "clous": 5}` et `{"clous": 5, "vis": 12}` donnent `["clous"]`.

<PostIt>

- `for cle, valeur in d.items():` : parcourt les couples
- `cle in d2 and d2[cle] == valeur` : la clé existe dans `d2`, avec la même valeur
- `sorted(liste)` : une copie triée de la liste
- tester `cle in d2` **avant** de lire `d2[cle]`

</PostIt>

<Indices>
<Indice>

Parcourir le premier relevé. Pour chaque produit, regarder s'il est aussi dans le second.

</Indice>
<Indice>

Avec `and`, la deuxième condition n'est évaluée que si la première est vraie : `produit in releve2 and releve2[produit] == quantite` ne provoque pas d'erreur.

</Indice>
<Indice>

```text
FONCTION en_commun(releve1, releve2)
    communs ← liste vide
    POUR CHAQUE (produit, quantite) DE releve1
        SI produit est une clé de releve2 ET releve2[produit] = quantite ALORS ajouter produit à communs
    RENVOYER communs triée
```

</Indice>
</Indices>

<Correction>

```python
def en_commun(releve1: dict, releve2: dict) -> list:
    communs = []
    for produit, quantite in releve1.items():
        if produit in releve2 and releve2[produit] == quantite:
            communs.append(produit)
    return sorted(communs)
```

</Correction>
</Enonce>
<Verification>

```python
r1 = {"vis": 10, "colle": 2, "clous": 5, "scie": 1}
r2 = {"clous": 5, "vis": 12, "colle": 2, "pinceau": 1}
assert en_commun(r1, r2) == ["clous", "colle"], "Clous et colle : mêmes quantités. Liste triée."
assert en_commun({"a": 1}, {"b": 1}) == [], "Même quantité, mais pas le même produit."
assert en_commun({}, r2) == [] and en_commun(r1, {}) == [], "Un relevé vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-3-1" label="3.1 [Moyen] - Dictionnaire inversé" type="python">
<Enonce>
### Dictionnaire inversé

Écrire une fonction `inverser(d)` qui renvoie un nouveau dictionnaire où les clés et les valeurs de `d` sont échangées. Les valeurs de `d` sont toutes différentes.

Exemple : `{"a": 1, "b": 2}` donne `{1: "a", 2: "b"}`.

<Indices>
<Indice>

Parcourir les paires `(cle, valeur)` de `d`.

</Indice>
<Indice>

Dans le nouveau dictionnaire, la valeur devient la clé : `resultat[valeur] = cle`.

</Indice>
<Indice>

```text
FONCTION inverser(d)
    resultat ← dictionnaire vide
    POUR CHAQUE (cle, valeur) DE d : resultat[valeur] ← cle
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def inverser(d: dict) -> dict:
    resultat = {}
    for cle, valeur in d.items():
        resultat[valeur] = cle
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
assert inverser({"a": 1, "b": 2}) == {1: "a", 2: "b"}, "Inversion de l'exemple."
code = {"A": ".-", "B": "-...", "C": "-.-."}
assert inverser(inverser(code)) == code, "Inverser deux fois redonne le dictionnaire."
assert inverser({}) == {}, "Dictionnaire vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-3-2" label="3.2 [Moyen] - Ranger par initiale" type="python">
<Enonce>
### Ranger par initiale

Écrire une fonction `par_initiale(mots)` qui reçoit une liste de mots (non vides) et renvoie un dictionnaire associant à chaque première lettre la liste des mots qui commencent par elle, dans l'ordre d'origine.

Exemple : `["renard", "loup", "raton"]` donne `{"r": ["renard", "raton"], "l": ["loup"]}`.

<Indices>
<Indice>

Les valeurs du dictionnaire sont des listes : la première fois qu'une lettre apparaît, créer la liste vide.

</Indice>
<Indice>

Ensuite, `groupes[lettre].append(mot)` ajoute le mot à la bonne liste.

</Indice>
<Indice>

```text
FONCTION par_initiale(mots)
    groupes ← dictionnaire vide
    POUR CHAQUE mot DE mots
        lettre ← mot[0]
        SI lettre ∉ groupes ALORS groupes[lettre] ← liste vide
        ajouter mot à groupes[lettre]
    RENVOYER groupes
```

</Indice>
</Indices>

<Correction>

```python
def par_initiale(mots: list) -> dict:
    groupes = {}
    for mot in mots:
        lettre = mot[0]
        if lettre not in groupes:
            groupes[lettre] = []
        groupes[lettre].append(mot)
    return groupes
```

</Correction>
</Enonce>
<Verification>

```python
assert par_initiale(["renard", "loup", "raton"]) == {"r": ["renard", "raton"], "l": ["loup"]}, "Exemple."
assert par_initiale([]) == {}, "Aucun mot."
assert par_initiale(["a", "b", "a"]) == {"a": ["a", "a"], "b": ["b"]}, "Doublons gardés."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-3-3" label="3.3 [Moyen] - Traducteur mot à mot" type="python">
<Enonce>
### Traducteur mot à mot

Écrire une fonction `traduire(phrase, dico)` qui traduit une phrase (mots séparés par une espace) avec le dictionnaire `dico`. Un mot absent du dictionnaire est gardé tel quel.

Exemple : avec `{"le": "the", "renard": "fox"}`, `"le renard roux"` donne `"the fox roux"`.

<Indices>
<Indice>

`phrase.split(" ")` découpe la phrase en liste de mots. `" ".join(liste)` recolle une liste de mots.

</Indice>
<Indice>

`dico.get(mot, mot)` renvoie la traduction, ou le mot lui-même s'il est absent.

</Indice>
<Indice>

```text
FONCTION traduire(phrase, dico)
    traduits ← liste vide
    POUR CHAQUE mot DE phrase découpée aux espaces
        SI mot ∈ dico ALORS ajouter dico[mot] SINON ajouter mot
    RENVOYER traduits recollés avec des espaces
```

</Indice>
</Indices>

<Correction>

```python
def traduire(phrase: str, dico: dict) -> str:
    traduits = []
    for mot in phrase.split(" "):
        traduits.append(dico.get(mot, mot))
    return " ".join(traduits)
```

</Correction>
</Enonce>
<Verification>

```python
d = {"le": "the", "renard": "fox", "dort": "sleeps"}
assert traduire("le renard roux", d) == "the fox roux", "Mot inconnu gardé."
assert traduire("le renard dort", d) == "the fox sleeps", "Tout est traduit."
assert traduire("bonjour", {}) == "bonjour", "Dictionnaire vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-3-4" label="3.4 [Moyen] - Montant d'un panier" type="python">
<Enonce>
### Montant d'un panier

`panier` associe un article à une quantité, `prix` associe un article à son prix unitaire.

Écrire une fonction `montant(panier, prix)` qui renvoie le prix total du panier, arrondi au centime. Un article du panier absent de `prix` est ignoré.

<Indices>
<Indice>

Parcourir le panier. Pour chaque article, chercher son prix dans l'autre dictionnaire.

</Indice>
<Indice>

Ignorer un article revient à ne rien ajouter si `article not in prix`.

</Indice>
<Indice>

```text
FONCTION montant(panier, prix)
    total ← 0
    POUR CHAQUE (article, quantite) DE panier
        SI article ∈ prix ALORS total ← total + quantite × prix[article]
    RENVOYER arrondi(total, 2 chiffres)
```

</Indice>
</Indices>

<Correction>

```python
def montant(panier: dict, prix: dict) -> float:
    total = 0
    for article, quantite in panier.items():
        if article in prix:
            total = total + quantite * prix[article]
    return round(total, 2)
```

</Correction>
</Enonce>
<Verification>

```python
prix = {"pomme": 0.35, "pain": 1.2, "lait": 0.99}
assert montant({"pomme": 6, "pain": 2}, prix) == 4.5, "6 pommes et 2 pains : 4,50 €."
assert montant({"lait": 3, "caviar": 1}, prix) == 2.97, "L'article inconnu est ignoré."
assert montant({}, prix) == 0, "Panier vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-3-5" label="3.5 [Moyen] - Repérer les doublons" type="python">
<Enonce>
### Repérer les doublons

Écrire une fonction `doublons(valeurs)` qui renvoie la liste des valeurs qui apparaissent **au moins deux fois** dans la liste `valeurs`, chacune une seule fois, dans l'ordre de leur première apparition.

Exemple : `doublons([3, 1, 3, 2, 1, 3])` renvoie `[3, 1]`.

Contrainte : sans `count`, en comptant les valeurs dans un dictionnaire.

<Indices>
<Indice>

Un premier parcours compte les apparitions de chaque valeur, comme pour les lettres d'un mot.

</Indice>
<Indice>

Un dictionnaire garde ses clés dans l'ordre où elles ont été ajoutées : le parcourir donne les valeurs dans l'ordre de leur première apparition.

</Indice>
<Indice>

```text
FONCTION doublons(valeurs)
    compte ← dictionnaire vide
    POUR CHAQUE v DE valeurs : compte[v] ← compte[v] (ou 0) + 1
    resultat ← liste vide
    POUR CHAQUE (v, n) DE compte
        SI n ≥ 2 ALORS ajouter v à resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def doublons(valeurs: list) -> list:
    compte = {}
    for v in valeurs:
        compte[v] = compte.get(v, 0) + 1
    resultat = []
    for v, n in compte.items():
        if n >= 2:
            resultat.append(v)
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
assert doublons([3, 1, 3, 2, 1, 3]) == [3, 1], "3 puis 1, chacun une fois."
assert doublons(["loup", "renard", "ours"]) == [], "Aucun doublon."
assert doublons([]) == [] and doublons([7, 7]) == [7], "Liste vide ; une paire."
assert "count(" not in PROGRAMME, "Sans count : compter dans un dictionnaire."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-3-6" label="3.6 [Moyen] - Carnet de notes" type="python">
<Enonce>
### Carnet de notes

Le carnet de notes de la classe est un dictionnaire de dictionnaires : il associe chaque élève à un dictionnaire `matière → note`. Un élève n'a pas forcément de note dans toutes les matières.

```python
carnet = {
    "Léa": {"maths": 12, "nsi": 18},
    "Tom": {"maths": 9, "anglais": 14},
    "Inès": {"nsi": 15},
}
```

Écrire une fonction `moyenne_matiere(carnet, matiere)` qui renvoie la moyenne de la classe dans cette matière, calculée sur les élèves qui y ont une note et arrondie au centième, ou `None` si personne n'a de note dans cette matière.

<Indices>
<Indice>

`carnet["Léa"]` est lui-même un dictionnaire : `carnet["Léa"]["nsi"]` vaut 18.

</Indice>
<Indice>

Parcourir les élèves en gardant une somme et un nombre de notes, sans compter ceux qui n'ont pas la matière.

</Indice>
<Indice>

```text
FONCTION moyenne_matiere(carnet, matiere)
    somme ← 0 ; nombre ← 0
    POUR CHAQUE notes DES valeurs de carnet
        SI matiere est une clé de notes ALORS
            somme ← somme + notes[matiere] ; nombre ← nombre + 1
    SI nombre = 0 ALORS RENVOYER None
    RENVOYER arrondi(somme / nombre, 2 chiffres)
```

</Indice>
</Indices>

<Correction>

```python
def moyenne_matiere(carnet: dict, matiere: str):
    somme = 0
    nombre = 0
    for notes in carnet.values():
        if matiere in notes:
            somme = somme + notes[matiere]
            nombre = nombre + 1
    if nombre == 0:
        return None
    return round(somme / nombre, 2)
```

</Correction>
</Enonce>
<Verification>

```python
c = {"Léa": {"maths": 12, "nsi": 18}, "Tom": {"maths": 9, "anglais": 14}, "Inès": {"nsi": 15}, "Noé": {"maths": 14}}
assert moyenne_matiere(c, "nsi") == 16.5, "NSI : (18 + 15) / 2."
assert moyenne_matiere(c, "maths") == 11.67, "Maths : (12 + 9 + 14) / 3, arrondi."
assert moyenne_matiere(c, "svt") is None and moyenne_matiere({}, "nsi") is None, "Aucune note : None."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-4-1" label="4.1 [Difficile] - Anagrammes" type="python">
<Enonce>
### Anagrammes

Deux mots sont des anagrammes s'ils utilisent exactement les mêmes lettres, autant de fois chacune (`"chien"` et `"niche"`).

Écrire une fonction `anagrammes(m1, m2)`.

Contrainte : sans trier, en comparant des dictionnaires d'occurrences.

<Indices>
<Indice>

Écrire (ou réutiliser) une fonction qui compte les lettres d'un mot dans un dictionnaire.

</Indice>
<Indice>

Deux dictionnaires se comparent avec `==` : l'ordre des clés n'a pas d'importance.

</Indice>
<Indice>

```text
FONCTION compter(mot) : dictionnaire lettre → nombre d'apparitions
FONCTION anagrammes(m1, m2)
    RENVOYER compter(m1) = compter(m2)
```

</Indice>
</Indices>

<Correction>

```python
def compter(mot: str) -> dict:
    d = {}
    for c in mot:
        d[c] = d.get(c, 0) + 1
    return d


def anagrammes(m1: str, m2: str) -> bool:
    return compter(m1) == compter(m2)
```

</Correction>
</Enonce>
<Verification>

```python
assert anagrammes("chien", "niche") is True and anagrammes("marie", "aimer") is True, "Deux paires d'anagrammes."
assert anagrammes("aab", "abb") is False, "Même lettres, pas le même nombre."
assert anagrammes("renard", "renards") is False and anagrammes("", "") is True, "Longueurs différentes ; mots vides."
assert "sort" not in PROGRAMME, "Sans tri."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-4-2" label="4.2 [Difficile] - Mot le plus fréquent" type="python">
<Enonce>
### Mot le plus fréquent

Écrire une fonction `plus_frequent(texte)` qui renvoie le mot le plus fréquent d'un texte en minuscules (mots séparés par des espaces). En cas d'égalité, renvoyer le premier dans l'ordre alphabétique.

<Indices>
<Indice>

Compter les mots dans un dictionnaire, puis chercher le maximum.

</Indice>
<Indice>

Pour l'égalité : un mot remplace le meilleur s'il est plus fréquent, **ou** aussi fréquent et plus petit alphabétiquement (`mot < meilleur`).

</Indice>
<Indice>

```text
FONCTION plus_frequent(texte)
    compte ← occurrences de chaque mot de texte.split()
    meilleur ← None
    POUR CHAQUE (mot, n) DE compte
        SI meilleur = None OU n > compte[meilleur] OU (n = compte[meilleur] ET mot < meilleur) ALORS meilleur ← mot
    RENVOYER meilleur
```

</Indice>
</Indices>

<Correction>

```python
def plus_frequent(texte: str) -> str:
    compte = {}
    for mot in texte.split():
        compte[mot] = compte.get(mot, 0) + 1
    meilleur = None
    for mot, n in compte.items():
        if meilleur is None or n > compte[meilleur] or (n == compte[meilleur] and mot < meilleur):
            meilleur = mot
    return meilleur
```

</Correction>
</Enonce>
<Verification>

```python
assert plus_frequent("le renard et le loup et le chat") == "le", "le apparaît 3 fois."
assert plus_frequent("b a b a c") == "a", "Égalité entre a et b : a."
assert plus_frequent("seul") == "seul", "Un seul mot."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-4-3" label="4.3 [Difficile] - Inverser sans perdre" type="python">
<Enonce>
### Inverser sans perdre

Quand plusieurs clés ont la même valeur, une inversion simple en perd. Écrire une fonction `regrouper(d)` qui renvoie un dictionnaire associant à chaque valeur de `d` la **liste triée** des clés qui l'ont.

Exemple : `{"Léa": "A", "Tom": "B", "Inès": "A"}` donne `{"A": ["Inès", "Léa"], "B": ["Tom"]}`.

<Indices>
<Indice>

Même structure que le rangement par initiale : chaque valeur de `d` devient une clé dont la valeur est une liste.

</Indice>
<Indice>

Trier chaque liste à la fin, avec `.sort()`.

</Indice>
<Indice>

```text
FONCTION regrouper(d)
    resultat ← dictionnaire vide
    POUR CHAQUE (cle, valeur) DE d
        SI valeur ∉ resultat ALORS resultat[valeur] ← liste vide
        ajouter cle à resultat[valeur]
    trier chaque liste de resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def regrouper(d: dict) -> dict:
    resultat = {}
    for cle, valeur in d.items():
        if valeur not in resultat:
            resultat[valeur] = []
        resultat[valeur].append(cle)
    for liste in resultat.values():
        liste.sort()
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
assert regrouper({"Léa": "A", "Tom": "B", "Inès": "A"}) == {"A": ["Inès", "Léa"], "B": ["Tom"]}, "Exemple."
assert regrouper({}) == {} and regrouper({1: 1}) == {1: [1]}, "Cas simples."
assert regrouper({"x": 0, "y": 0, "z": 0}) == {0: ["x", "y", "z"]}, "Toutes les clés ensemble."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-4-4" label="4.4 [Difficile] - Moyenne par classe" type="python">
<Enonce>
### Moyenne par classe

`eleves` est une liste de dictionnaires, chacun avec les clés `"nom"`, `"classe"` et `"note"`.

Écrire une fonction `moyennes_par_classe(eleves)` qui renvoie un dictionnaire associant à chaque classe la moyenne de ses élèves, arrondie au centième.

<Indices>
<Indice>

Deux dictionnaires de travail : un pour la somme des notes de chaque classe, un pour le nombre d'élèves.

</Indice>
<Indice>

Les moyennes se calculent seulement à la fin, quand toutes les notes ont été parcourues.

</Indice>
<Indice>

```text
FONCTION moyennes_par_classe(eleves)
    sommes ← dictionnaire vide ; effectifs ← dictionnaire vide
    POUR CHAQUE e DE eleves
        c ← e["classe"]
        sommes[c] ← sommes[c] (ou 0) + e["note"]
        effectifs[c] ← effectifs[c] (ou 0) + 1
    RENVOYER classe → arrondi(sommes[classe] / effectifs[classe], 2 chiffres)
```

</Indice>
</Indices>

<Correction>

```python
def moyennes_par_classe(eleves: list) -> dict:
    sommes = {}
    effectifs = {}
    for e in eleves:
        c = e["classe"]
        sommes[c] = sommes.get(c, 0) + e["note"]
        effectifs[c] = effectifs.get(c, 0) + 1
    resultat = {}
    for c in sommes:
        resultat[c] = round(sommes[c] / effectifs[c], 2)
    return resultat
```

</Correction>
</Enonce>
<Verification>

```python
eleves = [{"nom": "Léa", "classe": "1A", "note": 14}, {"nom": "Tom", "classe": "1B", "note": 9},
          {"nom": "Inès", "classe": "1A", "note": 17}, {"nom": "Noé", "classe": "1A", "note": 10}]
assert moyennes_par_classe(eleves) == {"1A": 13.67, "1B": 9.0}, "1A : 13,67 ; 1B : 9."
assert moyennes_par_classe([]) == {}, "Aucun élève."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-4-5" label="4.5 [Difficile] - Préparer les commandes" type="python">
<Enonce>
### Préparer les commandes

L'entrepôt reçoit une liste de commandes, à préparer dans l'ordre. `stock` associe un article à la quantité en réserve ; chaque commande est un dictionnaire `article → quantité demandée` (au moins 1).

Une commande n'est préparée que si **tous** ses articles sont en quantité suffisante : on retire alors du stock les quantités demandées. Sinon, elle est refusée en entier et le stock ne change pas. Un article absent du stock compte pour 0.

Écrire une fonction `traiter(stock, commandes)` qui modifie `stock` et renvoie la liste des **indices** des commandes refusées.

Exemple : avec `{"vis": 10, "clous": 5}`, les commandes `[{"vis": 4}, {"vis": 4, "clous": 6}, {"vis": 6, "clous": 5}]` donnent `[1]` (pas assez de clous pour la commande 1), et le stock devient `{"vis": 0, "clous": 0}`.

<Indices>
<Indice>

Pour chaque commande, deux temps : d'abord vérifier tous les articles, sans rien retirer ; ensuite seulement, retirer les quantités si tout est disponible.

</Indice>
<Indice>

`stock.get(article, 0)` donne la quantité en réserve, 0 pour un article inconnu. `range(len(commandes))` donne les indices.

</Indice>
<Indice>

```text
FONCTION traiter(stock, commandes)
    refusees ← liste vide
    POUR i ALLANT DE 0 À longueur(commandes) - 1
        commande ← commandes[i]
        possible ← Vrai
        POUR CHAQUE (article, q) DE commande
            SI stock[article] (ou 0) < q ALORS possible ← Faux
        SI possible ALORS
            POUR CHAQUE (article, q) DE commande : stock[article] ← stock[article] - q
        SINON ajouter i à refusees
    RENVOYER refusees
```

</Indice>
</Indices>

<Correction>

```python
def traiter(stock: dict, commandes: list) -> list:
    refusees = []
    for i in range(len(commandes)):
        commande = commandes[i]
        possible = True
        for article, q in commande.items():
            if stock.get(article, 0) < q:
                possible = False
        if possible:
            for article, q in commande.items():
                stock[article] = stock[article] - q
        else:
            refusees.append(i)
    return refusees
```

</Correction>
</Enonce>
<Verification>

```python
s = {"vis": 10, "clous": 5}
cmds = [{"vis": 4}, {"vis": 4, "clous": 6}, {"vis": 6, "clous": 5}, {"colle": 1}]
assert traiter(s, cmds) == [1, 3], "Commande 1 : pas assez de clous ; commande 3 : pas de colle."
assert s == {"vis": 0, "clous": 0}, "La commande refusée n'a rien retiré : les commandes 0 et 2 vident le stock."
s2 = {"pain": 3}
assert traiter(s2, []) == [] and s2 == {"pain": 3}, "Aucune commande."
assert traiter(s2, [{"pain": 3}, {"pain": 1}]) == [1] and s2 == {"pain": 0}, "Plus de pain pour la deuxième."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-4-6" label="4.6 [Difficile] - Deux nombres pour une somme" type="python">
<Enonce>
### Deux nombres pour une somme

Écrire une fonction `paire(nombres, cible)` qui renvoie un couple d'indices `(i, j)`, avec `i < j`, tel que `nombres[i] + nombres[j] == cible`, ou `None` s'il n'en existe pas.

S'il y a plusieurs couples possibles, renvoyer celui dont `j` est le plus petit, puis, pour ce `j`, celui dont `i` est le plus petit.

Exemple : `paire([2, 7, 11, 15], 9)` renvoie `(0, 1)`.

Contrainte : **une seule boucle**. Un dictionnaire retient, pour chaque valeur déjà vue, l'indice de sa **première** apparition.

<Indices>
<Indice>

Avec deux boucles imbriquées, on teste tous les couples : c'est très lent sur une longue liste. Le dictionnaire évite la deuxième boucle.

</Indice>
<Indice>

En arrivant à l'indice `j`, la valeur qui complèterait `nombres[j]` est `cible - nombres[j]`. Si elle est déjà une clé du dictionnaire, le couple est trouvé.

</Indice>
<Indice>

N'enregistrer une valeur dans le dictionnaire que si elle n'y est pas encore : on garde ainsi le plus petit indice.

</Indice>
<Indice>

```text
FONCTION paire(nombres, cible)
    vus ← dictionnaire vide          (valeur → premier indice)
    POUR j ALLANT DE 0 À longueur(nombres) - 1
        x ← nombres[j]
        SI cible - x est une clé de vus ALORS RENVOYER (vus[cible - x], j)
        SI x n'est pas une clé de vus ALORS vus[x] ← j
    RENVOYER None
```

</Indice>
</Indices>

<Correction>

```python
def paire(nombres: list, cible: int):
    vus = {}
    for j in range(len(nombres)):
        x = nombres[j]
        if cible - x in vus:
            return (vus[cible - x], j)
        if x not in vus:
            vus[x] = j
    return None
```

</Correction>
</Enonce>
<Verification>

```python
assert paire([2, 7, 11, 15], 9) == (0, 1), "2 + 7."
assert paire([3, 4, 2, 6], 6) == (1, 2), "4 + 2 : 3 + 3 n'est pas permis avec le même indice."
assert paire([3, 3, 3], 6) == (0, 1) and paire([1, 4, 1, 4], 5) == (0, 1), "Plusieurs couples : le plus petit j, puis le plus petit i."
assert paire([1, 2, 3], 100) is None and paire([], 0) is None, "Aucun couple."
import re
assert len(re.findall(r"\b(for|while)\b", PROGRAMME)) <= 1, "Une seule boucle, avec un dictionnaire."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-5-1" label="5.1 [Expert] - Chiffres romains vers entier" type="python">
<Enonce>
### Chiffres romains vers entier

Écrire une fonction `entier_romain(texte)` qui convertit un nombre écrit en chiffres romains (valide, en majuscules) en entier.

Règle : on additionne la valeur des symboles (`I` 1, `V` 5, `X` 10, `L` 50, `C` 100, `D` 500, `M` 1000), sauf quand un symbole est suivi d'un symbole **plus grand** : il est alors soustrait (`IV` = 4, `CM` = 900).

<Indices>
<Indice>

Un dictionnaire associe chaque symbole à sa valeur.

</Indice>
<Indice>

Parcourir les indices : comparer la valeur du symbole `i` à celle du symbole `i + 1` (s'il existe) pour décider s'il faut ajouter ou retirer.

</Indice>
<Indice>

```text
VALEUR ← I → 1, V → 5, X → 10, L → 50, C → 100, D → 500, M → 1000
FONCTION entier_romain(texte)
    total ← 0
    POUR i ALLANT DE 0 À longueur(texte) - 1
        v ← VALEUR[texte[i]]
        SI i + 1 < longueur(texte) ET VALEUR[texte[i + 1]] > v ALORS total ← total - v
        SINON total ← total + v
    RENVOYER total
```

</Indice>
</Indices>

<Correction>

```python
VALEUR = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}


def entier_romain(texte: str) -> int:
    total = 0
    for i in range(len(texte)):
        v = VALEUR[texte[i]]
        if i + 1 < len(texte) and VALEUR[texte[i + 1]] > v:
            total = total - v
        else:
            total = total + v
    return total
```

</Correction>
</Enonce>
<Verification>

```python
assert entier_romain("MCMXCIV") == 1994 and entier_romain("MMXXVI") == 2026, "1994 et 2026."
assert entier_romain("IV") == 4 and entier_romain("IX") == 9 and entier_romain("XL") == 40, "Soustractions."
assert entier_romain("III") == 3 and entier_romain("MMMCMXCIX") == 3999, "3 et 3999."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-5-2" label="5.2 [Expert] - Les k mots les plus fréquents" type="python">
<Enonce>
### Les k mots les plus fréquents

Écrire une fonction `top(texte, k)` qui renvoie la liste des `k` mots les plus fréquents d'un texte en minuscules, du plus fréquent au moins fréquent, les mots de même fréquence étant rangés par ordre alphabétique. S'il y a moins de `k` mots différents, les renvoyer tous.

<Indices>
<Indice>

Compter d'abord les mots dans un dictionnaire.

</Indice>
<Indice>

`sorted(compte, key=lambda mot: (-compte[mot], mot))` trie les mots par fréquence décroissante (le signe moins), puis par ordre alphabétique.

</Indice>
<Indice>

Une tranche `[:k]` garde les `k` premiers.

</Indice>
<Indice>

```text
FONCTION top(texte, k)
    compte ← occurrences de chaque mot
    tries ← mots de compte triés par (fréquence décroissante, puis ordre alphabétique)
    RENVOYER les k premiers de tries
```

</Indice>
</Indices>

<Correction>

```python
def top(texte: str, k: int) -> list:
    compte = {}
    for mot in texte.split():
        compte[mot] = compte.get(mot, 0) + 1
    tries = sorted(compte, key=lambda mot: (-compte[mot], mot))
    return tries[:k]
```

</Correction>
</Enonce>
<Verification>

```python
t = "le chat et le chien et le renard dort"
assert top(t, 2) == ["le", "et"], "le (3), puis et (2)."
assert top(t, 4) == ["le", "et", "chat", "chien"], "Égalité à 1 : ordre alphabétique."
assert top("a b", 10) == ["a", "b"] and top("", 3) == [], "Moins de k mots."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-5-3" label="5.3 [Expert] - Index d'un moteur de recherche" type="python">
<Enonce>
### Index d'un moteur de recherche

Un moteur de recherche prépare un **index inversé**, qui donne pour chaque mot la liste des documents qui le contiennent.

`documents` associe un nom de document à son texte (en minuscules, mots séparés par des espaces). Écrire :
- `indexer(documents)` : renvoie un dictionnaire qui associe à chaque mot la liste **triée** et sans doublon des noms de documents qui le contiennent ;
- `rechercher(index, requete)` : renvoie la liste triée des documents qui contiennent **tous** les mots de la requête.

<Indices>
<Indice>

Dans `indexer`, deux boucles : sur les documents, puis sur leurs mots. N'ajouter un nom que s'il n'est pas déjà dans la liste du mot.

</Indice>
<Indice>

Dans `rechercher`, partir des documents du premier mot, puis ne garder, mot après mot, que ceux qui apparaissent aussi dans la liste du mot suivant.

</Indice>
<Indice>

```text
FONCTION indexer(documents)
    index ← dictionnaire vide
    POUR CHAQUE (nom, texte) DE documents
        POUR CHAQUE mot DE texte.split()
            ajouter nom à index[mot] s'il n'y est pas
    trier chaque liste ; RENVOYER index
FONCTION rechercher(index, requete)
    mots ← requete.split()
    resultat ← index[mots[0]] (ou liste vide)
    POUR CHAQUE autre mot : garder dans resultat les documents présents dans index[mot]
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def indexer(documents: dict) -> dict:
    index = {}
    for nom, texte in documents.items():
        for mot in texte.split():
            if mot not in index:
                index[mot] = []
            if nom not in index[mot]:
                index[mot].append(nom)
    for liste in index.values():
        liste.sort()
    return index


def rechercher(index: dict, requete: str) -> list:
    mots = requete.split()
    if not mots:
        return []
    resultat = list(index.get(mots[0], []))
    for mot in mots[1:]:
        resultat = [doc for doc in resultat if doc in index.get(mot, [])]
    return sorted(resultat)
```

</Correction>
</Enonce>
<Verification>

```python
docs = {"b.txt": "le renard roux dort", "a.txt": "le loup et le renard", "c.txt": "le chat dort dort"}
idx = indexer(docs)
assert idx["le"] == ["a.txt", "b.txt", "c.txt"] and idx["dort"] == ["b.txt", "c.txt"], "Listes triées, sans doublon."
assert idx["loup"] == ["a.txt"], "Un seul document."
assert rechercher(idx, "renard") == ["a.txt", "b.txt"], "Un mot."
assert rechercher(idx, "renard dort") == ["b.txt"], "Deux mots : seul b.txt contient les deux."
assert rechercher(idx, "renard tigre") == [] and rechercher(idx, "tigre") == [], "Mot absent : aucun résultat."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-5-4" label="5.4 [Expert] - Élection à deux tours" type="python">
<Enonce>
### Élection à deux tours

Au premier tour d'une élection, chaque bulletin porte un nom (une liste de textes). Un candidat qui obtient **strictement plus de la moitié** des voix est élu. Sinon, les deux candidats arrivés en tête vont au second tour.

Écrire une fonction `premier_tour(bulletins)` qui renvoie :
- `("élu", nom)` si un candidat a la majorité absolue ;
- `("second tour", [nom1, nom2])` sinon, `nom1` ayant le plus de voix (en cas d'égalité de voix, l'ordre alphabétique départage).

<Indices>
<Indice>

Compter les voix dans un dictionnaire, puis classer les candidats avec `sorted` et une clé `(-voix, nom)`.

</Indice>
<Indice>

La majorité absolue se teste sur le premier du classement : `voix * 2 > len(bulletins)`.

</Indice>
<Indice>

```text
FONCTION premier_tour(bulletins)
    voix ← compte de chaque nom
    classement ← noms triés par (voix décroissantes, puis nom)
    SI 2 × voix[classement[0]] > nombre de bulletins ALORS RENVOYER ("élu", classement[0])
    RENVOYER ("second tour", les 2 premiers du classement)
```

</Indice>
</Indices>

<Correction>

```python
def premier_tour(bulletins: list) -> tuple:
    voix = {}
    for nom in bulletins:
        voix[nom] = voix.get(nom, 0) + 1
    classement = sorted(voix, key=lambda nom: (-voix[nom], nom))
    if voix[classement[0]] * 2 > len(bulletins):
        return ("élu", classement[0])
    return ("second tour", classement[:2])
```

</Correction>
</Enonce>
<Verification>

```python
assert premier_tour(["A", "B", "A", "A", "C"]) == ("élu", "A"), "A a 3 voix sur 5 : élu."
assert premier_tour(["A", "B", "A", "B"]) == ("second tour", ["A", "B"]), "2 voix sur 4 : pas de majorité absolue."
assert premier_tour(["C", "B", "C", "A", "B", "D"]) == ("second tour", ["B", "C"]), "B et C à égalité : ordre alphabétique."
assert premier_tour(["Z"]) == ("élu", "Z"), "Un seul bulletin."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-5-5" label="5.5 [Expert] - Partager les dépenses" type="python">
<Enonce>
### Partager les dépenses

Pendant un séjour, chaque dépense est notée par un tuple `(payeur, montant, participants)` : `payeur` a avancé `montant` euros pour la liste `participants`, qui se partagent la somme à parts égales (le payeur peut en faire partie, ou non).

Écrire :
- `soldes(depenses)` : renvoie un dictionnaire qui associe à chaque personne (payeur ou participant) son solde, arrondi au centime : ce qu'elle a payé moins ce qu'elle doit. Un solde positif veut dire qu'on lui doit de l'argent.
- `remboursements(soldes)` : renvoie la liste des virements `(debiteur, creancier, montant)` qui remettent tout le monde à 0. À chaque étape, la personne au solde le plus **bas** verse à la personne au solde le plus **haut** le plus petit des deux montants (sa dette, ou ce qu'on doit au créancier) ; en cas d'égalité de soldes, l'ordre alphabétique départage. On s'arrête quand plus personne ne doit rien (à moins d'un centime près). Le dictionnaire reçu ne doit pas changer.

Exemple : Léa paie 60 € pour Léa, Tom et Inès, puis Tom paie 15 € pour Tom et Inès. Les soldes sont `{"Léa": 40.0, "Tom": -12.5, "Inès": -27.5}`, et les virements `[("Inès", "Léa", 27.5), ("Tom", "Léa", 12.5)]`.

<Indices>
<Indice>

Dans `soldes`, chaque dépense ajoute `montant` au payeur, puis retire `montant / len(participants)` à chaque participant. `s.get(nom, 0)` évite de tester si la personne est déjà dans le dictionnaire.

</Indice>
<Indice>

Dans `remboursements`, travailler sur une copie `dict(soldes)`. `sorted(s, key=lambda p: (s[p], p))[0]` donne le plus bas solde (alphabétique en cas d'égalité) ; `sorted(s, key=lambda p: (-s[p], p))[0]` donne le plus haut.

</Indice>
<Indice>

Après chaque virement, au moins un des deux soldes tombe à 0 : la boucle finit forcément. Arrondir les soldes au centime à chaque étape évite les restes du type `0.0000001`.

</Indice>
<Indice>

```text
FONCTION remboursements(soldes)
    s ← copie de soldes ; virements ← liste vide
    TANT QUE s n'est pas vide
        d ← la personne au plus bas solde ; c ← la personne au plus haut solde
        SI s[d] > -0,01 OU s[c] < 0,01 ALORS SORTIR de la boucle
        m ← arrondi(minimum(-s[d], s[c]), 2 chiffres)
        ajouter (d, c, m) à virements
        s[d] ← arrondi(s[d] + m, 2) ; s[c] ← arrondi(s[c] - m, 2)
    RENVOYER virements
```

</Indice>
</Indices>

<Correction>

```python
def soldes(depenses: list) -> dict:
    s = {}
    for payeur, montant, participants in depenses:
        s[payeur] = s.get(payeur, 0) + montant
        part = montant / len(participants)
        for p in participants:
            s[p] = s.get(p, 0) - part
    for p in s:
        s[p] = round(s[p], 2)
    return s


def remboursements(soldes: dict) -> list:
    s = dict(soldes)
    virements = []
    while s:
        debiteur = sorted(s, key=lambda p: (s[p], p))[0]
        creancier = sorted(s, key=lambda p: (-s[p], p))[0]
        if s[debiteur] > -0.01 or s[creancier] < 0.01:
            break
        montant = round(min(-s[debiteur], s[creancier]), 2)
        virements.append((debiteur, creancier, montant))
        s[debiteur] = round(s[debiteur] + montant, 2)
        s[creancier] = round(s[creancier] - montant, 2)
    return virements
```

</Correction>
</Enonce>
<Verification>

```python
deps = [("Léa", 60, ["Léa", "Tom", "Inès"]), ("Tom", 30, ["Léa", "Tom", "Inès"]), ("Inès", 12, ["Tom", "Inès"])]
assert soldes(deps) == {"Léa": 30.0, "Tom": -6.0, "Inès": -24.0}, "Léa : 60 - 20 - 10 ; Tom : 30 - 20 - 10 - 6 ; Inès : 12 - 20 - 10 - 6."
exemple = soldes([("Léa", 60, ["Léa", "Tom", "Inès"]), ("Tom", 15, ["Tom", "Inès"])])
assert exemple == {"Léa": 40.0, "Tom": -12.5, "Inès": -27.5}, "Exemple de l'énoncé."
assert remboursements(exemple) == [("Inès", "Léa", 27.5), ("Tom", "Léa", 12.5)], "Virements de l'exemple."
assert soldes([("Max", 25, ["Eva"])]) == {"Max": 25.0, "Eva": -25.0}, "Le payeur ne fait pas partie des participants."
assert soldes([]) == {}, "Aucune dépense."
assert remboursements({"Léa": 30.0, "Tom": -6.0, "Inès": -24.0}) == [("Inès", "Léa", 24.0), ("Tom", "Léa", 6.0)], "Inès d'abord, puis Tom."
s = {"A": 10, "B": 10, "C": -15, "D": -5}
assert remboursements(s) == [("C", "A", 10), ("C", "B", 5), ("D", "B", 5)], "Égalités départagées par l'ordre alphabétique."
assert s == {"A": 10, "B": 10, "C": -15, "D": -5}, "Le dictionnaire reçu ne change pas."
assert remboursements({"A": 0, "B": 0}) == [] and remboursements({}) == [], "Personne ne doit rien."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-5-6" label="5.6 [Expert] - Compression LZW" type="python">
<Enonce>
### Compression LZW

L'algorithme **LZW** (utilisé par les images GIF) compresse un texte en remplaçant les morceaux qui se répètent par des numéros. Il construit un dictionnaire `morceau → numéro` au fil de la lecture.

Écrire :
- `dictionnaire_initial(texte)` : renvoie le dictionnaire qui associe à chaque caractère différent du texte un numéro, en numérotant à partir de 0 les caractères **dans l'ordre alphabétique**. Exemple : `"renard"` donne `{"a": 0, "d": 1, "e": 2, "n": 3, "r": 4}`.
- `compresser(texte)` : renvoie la liste des numéros produits par l'algorithme ci-dessous.

Algorithme : partir du dictionnaire initial et d'un morceau `w` vide. Pour chaque caractère `c` du texte :
- si `w + c` est déjà dans le dictionnaire, `w` devient `w + c` ;
- sinon, produire le numéro de `w`, ajouter `w + c` au dictionnaire avec le premier numéro libre, puis `w` devient `c`.

À la fin, si `w` n'est pas vide, produire son numéro.

Exemple : `compresser("ABABABA")` renvoie `[0, 1, 2, 4]` (`A`, `B`, puis `AB` numéro 2, puis `ABA` numéro 4).

<Indices>
<Indice>

`sorted(texte)` donne la liste des caractères dans l'ordre alphabétique, doublons compris : n'ajouter un caractère au dictionnaire que s'il n'y est pas encore.

</Indice>
<Indice>

Le premier numéro libre est `len(dico)` : les numéros vont de 0 à `len(dico) - 1`.

</Indice>
<Indice>

Dérouler l'exemple `"ABABABA"` sur papier, en notant `w`, `c`, le numéro produit et le morceau ajouté à chaque tour.

</Indice>
<Indice>

```text
FONCTION compresser(texte)
    dico ← dictionnaire_initial(texte)
    w ← "" ; codes ← liste vide
    POUR CHAQUE c DE texte
        SI w + c est une clé de dico ALORS w ← w + c
        SINON
            ajouter dico[w] à codes
            dico[w + c] ← longueur(dico)
            w ← c
    SI w ≠ "" ALORS ajouter dico[w] à codes
    RENVOYER codes
```

</Indice>
</Indices>

<Correction>

```python
def dictionnaire_initial(texte: str) -> dict:
    dico = {}
    for c in sorted(texte):
        if c not in dico:
            dico[c] = len(dico)
    return dico


def compresser(texte: str) -> list:
    dico = dictionnaire_initial(texte)
    w = ""
    codes = []
    for c in texte:
        if w + c in dico:
            w = w + c
        else:
            codes.append(dico[w])
            dico[w + c] = len(dico)
            w = c
    if w != "":
        codes.append(dico[w])
    return codes
```

</Correction>
</Enonce>
<Verification>

```python
assert dictionnaire_initial("renard") == {"a": 0, "d": 1, "e": 2, "n": 3, "r": 4}, "Caractères dans l'ordre alphabétique."
assert dictionnaire_initial("") == {}, "Texte vide."
assert compresser("ABABABA") == [0, 1, 2, 4], "Exemple de l'énoncé."
assert compresser("renard") == [4, 2, 3, 0, 4, 1], "Aucune répétition : un numéro par lettre."
assert compresser("TOBEORNOTTOBEORTOBEORNOT") == [5, 3, 0, 1, 3, 4, 2, 3, 5, 6, 8, 10, 15, 9, 11, 13], "Texte classique de LZW."
assert len(compresser("A" * 100)) == 14 and compresser("") == [], "100 A tiennent en 14 numéros ; texte vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-6-1" label="6.1 [Mini-projet] - Logiciel de médiathèque" type="python">
<Enonce>
### Logiciel de médiathèque

**Contexte.** La médiathèque de la commune abandonne ses fiches cartonnées pour un logiciel de prêt. Les bibliothécaires y enregistrent les livres et les adhérents, puis les prêts et les retours. Le logiciel applique le règlement (3 livres au plus, amende en cas de retard) et produit les listes affichées à l'accueil.

**Les données** : toute la médiathèque tient dans un dictionnaire `bib` :
- `bib["livres"]` associe un ISBN à un dictionnaire `{"titre": …, "auteur": …, "exemplaires": …, "disponibles": …}` ;
- `bib["adherents"]` associe un nom à un dictionnaire `{"emprunts": …, "amende": …}`, où `emprunts` associe l'ISBN de chaque livre emprunté au jour de l'emprunt (un entier : le numéro du jour) ;
- `bib["historique"]` est la liste des ISBN de tous les prêts effectués, dans l'ordre.

**Les fonctions du logiciel**
- `creer()` : une médiathèque vide, au premier lancement.
- `ajouter_livre(bib, isbn, titre, auteur, n)` : enregistre un achat de `n` exemplaires, pour un livre nouveau ou déjà présent.
- `inscrire(bib, nom)` : inscrit un adhérent (sans effet s'il l'est déjà).
- `emprunter(bib, nom, isbn, jour)` : appelée au comptoir lors d'un prêt. Renvoie `"ok"` si le prêt a lieu (et met à jour `bib`), sinon le motif du refus à annoncer à l'adhérent, testé dans cet ordre : `"inconnu"` (adhérent ou livre inconnu), `"amende"` (une amende reste à payer), `"limite"` (déjà 3 livres en cours), `"deja"` (il a déjà ce livre), `"indisponible"` (aucun exemplaire libre).
- `rendre(bib, nom, isbn, jour)` : appelée au retour d'un livre. Remet l'exemplaire en rayon et renvoie l'amende ajoutée au compte de l'adhérent : 0,20 € par jour au-delà de 21 jours de prêt (arrondie au centime).
- `payer(bib, nom)` : l'adhérent règle son amende. Remet l'amende à 0 et renvoie la somme payée.
- `disponibles(bib)` : la liste affichée à l'accueil. Renvoie la liste triée des titres dont au moins un exemplaire est libre.
- `top(bib, k)` : la vitrine « les plus empruntés ». Renvoie les `k` titres les plus empruntés (nombre décroissant, puis ordre alphabétique).

<Indices>
<Indice>

Écrire `creer`, `ajouter_livre` et `inscrire` d'abord, et les tester en affichant `bib` : toutes les autres fonctions lisent et modifient cette structure.

</Indice>
<Indice>

Dans `emprunter`, tester les refus un par un avec des `return` : le premier motif rencontré est le bon. Ne modifier `bib` qu'une fois tous les tests passés.

</Indice>
<Indice>

Pour `top`, compter les prêts par titre dans un dictionnaire, puis trier avec `sorted(…, key=lambda t: (-compte[t], t))`.

</Indice>
<Indice>

```text
(cœur du programme : un prêt)
FONCTION emprunter(bib, nom, isbn, jour)
    SI nom ∉ adherents OU isbn ∉ livres ALORS RENVOYER "inconnu"
    a ← adherents[nom] ; l ← livres[isbn]
    SI a["amende"] > 0 ALORS RENVOYER "amende"
    SI longueur(a["emprunts"]) ≥ 3 ALORS RENVOYER "limite"
    SI isbn ∈ a["emprunts"] ALORS RENVOYER "deja"
    SI l["disponibles"] = 0 ALORS RENVOYER "indisponible"
    a["emprunts"][isbn] ← jour ; l["disponibles"] ← l["disponibles"] - 1
    ajouter isbn à historique ; RENVOYER "ok"
```

</Indice>
</Indices>

<Correction>

```python
def creer() -> dict:
    return {"livres": {}, "adherents": {}, "historique": []}


def ajouter_livre(bib: dict, isbn: str, titre: str, auteur: str, n: int) -> None:
    if isbn in bib["livres"]:
        bib["livres"][isbn]["exemplaires"] += n
        bib["livres"][isbn]["disponibles"] += n
    else:
        bib["livres"][isbn] = {"titre": titre, "auteur": auteur, "exemplaires": n, "disponibles": n}


def inscrire(bib: dict, nom: str) -> None:
    if nom not in bib["adherents"]:
        bib["adherents"][nom] = {"emprunts": {}, "amende": 0}


def emprunter(bib: dict, nom: str, isbn: str, jour: int) -> str:
    if nom not in bib["adherents"] or isbn not in bib["livres"]:
        return "inconnu"
    a = bib["adherents"][nom]
    livre = bib["livres"][isbn]
    if a["amende"] > 0:
        return "amende"
    if len(a["emprunts"]) >= 3:
        return "limite"
    if isbn in a["emprunts"]:
        return "deja"
    if livre["disponibles"] == 0:
        return "indisponible"
    a["emprunts"][isbn] = jour
    livre["disponibles"] -= 1
    bib["historique"].append(isbn)
    return "ok"


def rendre(bib: dict, nom: str, isbn: str, jour: int) -> float:
    a = bib["adherents"][nom]
    debut = a["emprunts"].pop(isbn)
    bib["livres"][isbn]["disponibles"] += 1
    amende = round(max(0, jour - debut - 21) * 0.20, 2)
    a["amende"] = round(a["amende"] + amende, 2)
    return amende


def payer(bib: dict, nom: str) -> float:
    somme = bib["adherents"][nom]["amende"]
    bib["adherents"][nom]["amende"] = 0
    return somme


def disponibles(bib: dict) -> list:
    return sorted(l["titre"] for l in bib["livres"].values() if l["disponibles"] > 0)


def top(bib: dict, k: int) -> list:
    compte = {}
    for isbn in bib["historique"]:
        titre = bib["livres"][isbn]["titre"]
        compte[titre] = compte.get(titre, 0) + 1
    return sorted(compte, key=lambda t: (-compte[t], t))[:k]
```

</Correction>
</Enonce>
<Verification>

```python
b = creer()
assert b == {"livres": {}, "adherents": {}, "historique": []}, "Médiathèque vide."
ajouter_livre(b, "111", "Dune", "Herbert", 1)
ajouter_livre(b, "222", "Ubik", "Dick", 2)
ajouter_livre(b, "333", "Candide", "Voltaire", 1)
ajouter_livre(b, "444", "Zadig", "Voltaire", 1)
ajouter_livre(b, "111", "Dune", "Herbert", 1)
assert b["livres"]["111"] == {"titre": "Dune", "auteur": "Herbert", "exemplaires": 2, "disponibles": 2}, "Exemplaires ajoutés."
for nom in ["Léa", "Tom", "Léa"]:
    inscrire(b, nom)
assert b["adherents"]["Léa"] == {"emprunts": {}, "amende": 0} and len(b["adherents"]) == 2, "Deux adhérents."
assert emprunter(b, "Zoé", "111", 1) == "inconnu" and emprunter(b, "Léa", "999", 1) == "inconnu", "Inconnus."
assert emprunter(b, "Léa", "111", 1) == "ok" and emprunter(b, "Léa", "111", 2) == "deja", "Pas deux fois le même livre."
assert emprunter(b, "Léa", "222", 1) == "ok" and emprunter(b, "Léa", "333", 1) == "ok" and emprunter(b, "Léa", "444", 1) == "limite", "Trois livres au plus."
assert emprunter(b, "Tom", "333", 2) == "indisponible" and emprunter(b, "Tom", "111", 2) == "ok", "Plus d'exemplaire libre de Candide."
assert disponibles(b) == ["Ubik", "Zadig"], "Livres disponibles."
assert rendre(b, "Léa", "111", 20) == 0 and rendre(b, "Léa", "333", 30) == 1.6, "Rendu à temps, puis 8 jours de retard."
assert emprunter(b, "Léa", "444", 31) == "amende" and payer(b, "Léa") == 1.6 and emprunter(b, "Léa", "444", 31) == "ok", "Amende à payer avant d'emprunter."
assert b["livres"]["333"]["disponibles"] == 1 and "333" not in b["adherents"]["Léa"]["emprunts"], "Le livre rendu est de nouveau libre."
emprunter(b, "Tom", "333", 32)
assert top(b, 2) == ["Candide", "Dune"] and top(b, 10) == ["Candide", "Dune", "Ubik", "Zadig"], "Livres les plus empruntés."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-6-2" label="6.2 [Mini-projet] - Réseau social" type="python">
<Enonce>
### Réseau social

**Contexte.** La classe de NSI crée « Terrier », un petit réseau social interne au lycée. Le projet en écrit le cœur, sans interface : les liens d'amitié, les messages, les suggestions d'amis, le fil d'actualité de chaque membre et les sujets à la mode.

**Les données** : le réseau est un dictionnaire `{"amis": …, "messages": …}` : `amis` associe chaque membre à la **liste** de ses amis (l'amitié est réciproque), `messages` est la liste des tuples `(instant, auteur, texte)` publiés, l'instant étant un entier qui grandit avec le temps. Exemple de message : `(5, "Léa", "Projet terminé ! #nsi")`.

**Les fonctions du réseau**
- `creer()` : un réseau vide, au lancement.
- `ajouter_amitie(r, a, b)` et `retirer_amitie(r, a, b)` : appelées quand deux membres deviennent amis ou se retirent de leurs listes. Mettent à jour les deux listes, sans doublon, en créant les membres absents.
- `suggestions(r, a)` : la rubrique « personnes à connaître ». Renvoie les amis d'amis de `a` qui ne sont ni `a` ni déjà ses amis, triés par nombre d'amis communs décroissant puis par ordre alphabétique.
- `publier(r, auteur, texte, instant)` : enregistre un nouveau message.
- `hashtags(texte)` : extrait les sujets d'un message. Renvoie la liste triée, sans doublon, des mots qui commencent par `#`, en minuscules et sans la ponctuation finale (`.`, `,`, `!`, `?`) : `"Vive la #NSI ! #nsi, #Python."` donne `["#nsi", "#python"]`.
- `fil(r, membre, k)` : la page d'accueil d'un membre. Renvoie les `k` messages les plus récents écrits par lui ou par ses amis, du plus récent au plus ancien, sous la forme `"auteur : texte"`.
- `tendances(r, k)` : l'encadré « tendances ». Renvoie les `k` hashtags les plus utilisés dans tous les messages (un hashtag compte une fois par message), du plus fréquent au moins fréquent puis par ordre alphabétique.
- `separation(r, a, b)` : la curiosité « degrés de séparation ». Renvoie le nombre minimal de liens d'amitié pour aller de `a` à `b` (0 si `a == b`, -1 s'il n'existe aucun chemin).

<Indices>
<Indice>

Plusieurs fonctions se ressemblent : réutiliser `hashtags` dans `tendances`, et les listes d'amis dans `fil` et `suggestions`.

</Indice>
<Indice>

Pour `separation`, avancer « par vagues » : la vague 0 contient `a`, la vague suivante contient les amis des membres de la vague, pas encore vus. Si `b` apparaît dans la vague `d`, la réponse est `d`.

</Indice>
<Indice>

`texte.split()` découpe en mots. `mot.rstrip(".,!?")` retire la ponctuation finale.

</Indice>
<Indice>

```text
(cœur du programme : les degrés de séparation)
FONCTION separation(r, a, b)
    SI a = b ALORS RENVOYER 0
    vus ← {a} ; vague ← [a] ; d ← 0
    TANT QUE vague non vide
        d ← d + 1 ; suivante ← []
        POUR CHAQUE m DE vague
            POUR CHAQUE x DES amis de m
                SI x = b ALORS RENVOYER d
                SI x ∉ vus ALORS ajouter x à vus et à suivante
        vague ← suivante
    RENVOYER -1
```

</Indice>
</Indices>

<Correction>

```python
def creer() -> dict:
    return {"amis": {}, "messages": []}


def ajouter_amitie(r: dict, a: str, b: str) -> None:
    for x, y in ((a, b), (b, a)):
        r["amis"].setdefault(x, [])
        if y not in r["amis"][x]:
            r["amis"][x].append(y)


def retirer_amitie(r: dict, a: str, b: str) -> None:
    for x, y in ((a, b), (b, a)):
        if y in r["amis"].get(x, []):
            r["amis"][x].remove(y)


def suggestions(r: dict, a: str) -> list:
    amis = r["amis"].get(a, [])
    compte = {}
    for ami in amis:
        for x in r["amis"][ami]:
            if x != a and x not in amis:
                compte[x] = compte.get(x, 0) + 1
    return sorted(compte, key=lambda x: (-compte[x], x))


def publier(r: dict, auteur: str, texte: str, instant: int) -> None:
    r["messages"].append((instant, auteur, texte))


def hashtags(texte: str) -> list:
    return sorted({mot.rstrip(".,!?").lower() for mot in texte.split() if mot.startswith("#")})


def fil(r: dict, membre: str, k: int) -> list:
    auteurs = [membre] + r["amis"].get(membre, [])
    choisis = [m for m in r["messages"] if m[1] in auteurs]
    choisis.sort(key=lambda m: m[0], reverse=True)
    return [f"{auteur} : {texte}" for instant, auteur, texte in choisis[:k]]


def tendances(r: dict, k: int) -> list:
    compte = {}
    for instant, auteur, texte in r["messages"]:
        for h in hashtags(texte):
            compte[h] = compte.get(h, 0) + 1
    return sorted(compte, key=lambda h: (-compte[h], h))[:k]


def separation(r: dict, a: str, b: str) -> int:
    if a == b:
        return 0
    vus = {a}
    vague = [a]
    d = 0
    while vague:
        d = d + 1
        suivante = []
        for m in vague:
            for x in r["amis"].get(m, []):
                if x == b:
                    return d
                if x not in vus:
                    vus.add(x)
                    suivante.append(x)
        vague = suivante
    return -1
```

</Correction>
</Enonce>
<Verification>

```python
r = creer()
for a, b in [("Léa", "Tom"), ("Léa", "Inès"), ("Tom", "Noé"), ("Inès", "Noé"), ("Inès", "Zoé"), ("Noé", "Max"), ("Léa", "Tom")]:
    ajouter_amitie(r, a, b)
assert sorted(r["amis"]["Léa"]) == ["Inès", "Tom"] and "Léa" in r["amis"]["Tom"], "Amitiés réciproques, sans doublon."
assert suggestions(r, "Léa") == ["Noé", "Zoé"], "Noé (2 amis communs) puis Zoé."
assert separation(r, "Léa", "Max") == 3 and separation(r, "Léa", "Léa") == 0 and separation(r, "Zoé", "Tom") == 3, "Degrés de séparation."
ajouter_amitie(r, "Ugo", "Eva")
assert separation(r, "Léa", "Eva") == -1, "Pas de chemin."
retirer_amitie(r, "Léa", "Inès")
assert "Inès" not in r["amis"]["Léa"] and "Léa" not in r["amis"]["Inès"] and separation(r, "Léa", "Zoé") == 4, "Amitié retirée."
assert hashtags("Vive la #NSI ! #nsi, #Python.") == ["#nsi", "#python"] and hashtags("rien") == [], "Hashtags."
publier(r, "Tom", "Révisions #NSI #bac", 3)
publier(r, "Max", "Match ce soir #foot", 4)
publier(r, "Léa", "Projet terminé ! #nsi", 5)
publier(r, "Noé", "Qui vient ? #foot #nsi", 2)
publier(r, "Zoé", "#bac blanc demain", 6)
assert fil(r, "Léa", 5) == ["Léa : Projet terminé ! #nsi", "Tom : Révisions #NSI #bac"], "Fil de Léa (elle et son ami Tom)."
assert fil(r, "Noé", 2) == ["Max : Match ce soir #foot", "Tom : Révisions #NSI #bac"], "Les 2 plus récents du fil de Noé."
assert tendances(r, 2) == ["#nsi", "#bac"] and tendances(r, 10) == ["#nsi", "#bac", "#foot"], "Tendances."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-6-3" label="6.3 [Mini-projet] - Championnat de football" type="python">
<Enonce>
### Championnat de football

**Contexte.** Le club de foot du lycée organise un championnat entre classes. Après chaque match, l'arbitre saisit le score ; le programme tient à jour les statistiques de chaque équipe et affiche le classement au foyer.

**Les données** : le championnat est un dictionnaire `champ` qui associe chaque équipe à ses statistiques, elles-mêmes dans un dictionnaire `{"joues": …, "gagnes": …, "nuls": …, "perdus": …, "pour": …, "contre": …}` (`pour` : buts marqués, `contre` : buts encaissés).

**Les fonctions du programme**
- `creer(equipes)` : reçoit la liste des équipes et renvoie le championnat de départ, toutes les statistiques à 0.
- `jouer(champ, dom, ext, b_dom, b_ext)` : enregistre le match où l'équipe `dom` a marqué `b_dom` buts et l'équipe `ext` en a marqué `b_ext`. Met à jour les statistiques des deux équipes.
- `points(stats)` : renvoie le nombre de points d'une équipe (3 par victoire, 1 par match nul, 0 par défaite) à partir de son dictionnaire de statistiques.
- `classement(champ)` : renvoie la liste des équipes, de la première à la dernière : par points décroissants, puis différence de buts (`pour - contre`) décroissante, puis buts marqués décroissants, puis ordre alphabétique.
- `meilleure_attaque(champ)` : renvoie l'équipe qui a marqué le plus de buts (l'ordre alphabétique départage), ou `None` si le championnat est vide.
- `invaincus(champ)` : renvoie la liste triée des équipes qui ont joué au moins un match sans en perdre aucun.
- `tableau(champ)` : renvoie les lignes affichées au foyer, dans l'ordre du classement, sous la forme `"1. Lyon : 5 pts"`.

<Indices>
<Indice>

Écrire `creer` et `jouer` d'abord, et les tester en affichant `champ` après deux ou trois matchs : toutes les autres fonctions lisent ces statistiques.

</Indice>
<Indice>

Dans `jouer`, les deux équipes ont joué et ont des buts « pour » et « contre » ; seul le résultat (victoire, nul, défaite) dépend de la comparaison des scores.

</Indice>
<Indice>

Pour `classement`, `sorted(champ, key=lambda e: (-points(champ[e]), …, e))` : un signe moins pour chaque critère décroissant.

</Indice>
<Indice>

```text
(cœur du programme : un match)
FONCTION jouer(champ, dom, ext, b_dom, b_ext)
    d ← champ[dom] ; e ← champ[ext]
    d["joues"] ← d["joues"] + 1 ; e["joues"] ← e["joues"] + 1
    d["pour"] ← d["pour"] + b_dom ; d["contre"] ← d["contre"] + b_ext
    e["pour"] ← e["pour"] + b_ext ; e["contre"] ← e["contre"] + b_dom
    SI b_dom > b_ext ALORS d["gagnes"] + 1 ; e["perdus"] + 1
    SINON SI b_dom < b_ext ALORS d["perdus"] + 1 ; e["gagnes"] + 1
    SINON d["nuls"] + 1 ; e["nuls"] + 1
```

</Indice>
</Indices>

<Correction>

```python
def creer(equipes: list) -> dict:
    champ = {}
    for equipe in equipes:
        champ[equipe] = {"joues": 0, "gagnes": 0, "nuls": 0, "perdus": 0, "pour": 0, "contre": 0}
    return champ


def jouer(champ: dict, dom: str, ext: str, b_dom: int, b_ext: int) -> None:
    d = champ[dom]
    e = champ[ext]
    d["joues"] += 1
    e["joues"] += 1
    d["pour"] += b_dom
    d["contre"] += b_ext
    e["pour"] += b_ext
    e["contre"] += b_dom
    if b_dom > b_ext:
        d["gagnes"] += 1
        e["perdus"] += 1
    elif b_dom < b_ext:
        d["perdus"] += 1
        e["gagnes"] += 1
    else:
        d["nuls"] += 1
        e["nuls"] += 1


def points(stats: dict) -> int:
    return 3 * stats["gagnes"] + stats["nuls"]


def classement(champ: dict) -> list:
    return sorted(champ, key=lambda e: (-points(champ[e]), -(champ[e]["pour"] - champ[e]["contre"]), -champ[e]["pour"], e))


def meilleure_attaque(champ: dict):
    meilleure = None
    for equipe in sorted(champ):
        if meilleure is None or champ[equipe]["pour"] > champ[meilleure]["pour"]:
            meilleure = equipe
    return meilleure


def invaincus(champ: dict) -> list:
    return sorted(e for e, s in champ.items() if s["joues"] > 0 and s["perdus"] == 0)


def tableau(champ: dict) -> list:
    lignes = []
    rang = 1
    for equipe in classement(champ):
        lignes.append(f"{rang}. {equipe} : {points(champ[equipe])} pts")
        rang += 1
    return lignes
```

</Correction>
</Enonce>
<Verification>

```python
c = creer(["Lyon", "Metz", "Nice", "Brest"])
assert c["Lyon"] == {"joues": 0, "gagnes": 0, "nuls": 0, "perdus": 0, "pour": 0, "contre": 0} and len(c) == 4, "Championnat de départ."
for match in [("Lyon", "Metz", 2, 0), ("Nice", "Brest", 1, 1), ("Metz", "Nice", 3, 1), ("Brest", "Lyon", 0, 0), ("Lyon", "Nice", 1, 1), ("Brest", "Metz", 2, 1)]:
    jouer(c, *match)
assert c["Lyon"] == {"joues": 3, "gagnes": 1, "nuls": 2, "perdus": 0, "pour": 3, "contre": 1}, "Statistiques de Lyon."
assert c["Metz"] == {"joues": 3, "gagnes": 1, "nuls": 0, "perdus": 2, "pour": 4, "contre": 5}, "Statistiques de Metz."
assert points(c["Lyon"]) == 5 and points(c["Metz"]) == 3 and points(c["Nice"]) == 2, "Points."
assert classement(c) == ["Lyon", "Brest", "Metz", "Nice"], "Lyon et Brest à 5 points : la différence de buts départage."
c2 = creer(["A", "B", "C", "D"])
jouer(c2, "A", "B", 2, 1)
jouer(c2, "C", "D", 3, 2)
assert classement(c2) == ["C", "A", "D", "B"], "Même points, même différence : les buts marqués départagent."
assert classement(creer(["Zébu", "Aigle"])) == ["Aigle", "Zébu"], "Tout à égalité : ordre alphabétique."
assert meilleure_attaque(c) == "Metz" and meilleure_attaque(creer(["Zébu", "Aigle"])) == "Aigle" and meilleure_attaque({}) is None, "Meilleure attaque."
assert invaincus(c) == ["Brest", "Lyon"] and invaincus(creer(["X"])) == [], "Invaincus (au moins un match joué)."
assert tableau(c) == ["1. Lyon : 5 pts", "2. Brest : 5 pts", "3. Metz : 3 pts", "4. Nice : 2 pts"], "Tableau du foyer."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-6-4" label="6.4 [Mini-projet] - Inventaire d'un jeu d'aventure" type="python">
<Enonce>
### Inventaire d'un jeu d'aventure

**Contexte.** Dans un jeu d'aventure, le héros ramasse des ressources (bois, pierre, fer…), les jette quand son sac est trop lourd, et fabrique des objets à partir de recettes. Le projet écrit la gestion du sac, sans l'affichage.

**Les données**
- l'inventaire `inv` associe chaque objet possédé à sa quantité (un objet dont la quantité tombe à 0 disparaît du dictionnaire) ;
- `poids` associe un objet à son poids unitaire en kilos (un objet absent de `poids` pèse 0) ;
- une recette est un dictionnaire `ingrédient → quantité nécessaire` ; `recettes` associe le nom de chaque objet fabricable à sa recette. Par exemple `{"torche": {"bois": 1}, "épée": {"bois": 2, "fer": 3}}`.

**Les fonctions du jeu**
- `ramasser(inv, objet, n)` : ajoute `n` exemplaires de l'objet dans le sac.
- `jeter(inv, objet, n)` : retire au plus `n` exemplaires (tous ceux qu'on a s'il y en a moins) et renvoie le nombre réellement jeté.
- `poids_total(inv, poids)` : renvoie le poids du sac, arrondi au centième.
- `manquants(inv, recette)` : renvoie un dictionnaire `ingrédient → quantité qui manque` pour fabriquer l'objet ; vide si rien ne manque.
- `combien(inv, recette)` : renvoie le nombre de fois qu'on peut fabriquer l'objet avec le sac actuel.
- `fabricables(inv, recettes)` : renvoie la liste triée des objets qu'on peut fabriquer au moins une fois.
- `fabriquer(inv, recettes, nom)` : si la recette existe et que rien ne manque, retire les ingrédients, ajoute un exemplaire de `nom` et renvoie `True` ; sinon ne change rien et renvoie `False`.

<Indices>
<Indice>

`inv.get(objet, 0)` donne la quantité d'un objet, 0 s'il n'est pas dans le sac : il sert dans presque toutes les fonctions.

</Indice>
<Indice>

`combien` est un minimum : pour chaque ingrédient, `inv.get(ingredient, 0) // quantite` dit combien de fois il suffit ; l'ingrédient le plus rare décide.

</Indice>
<Indice>

`fabriquer` peut réutiliser `manquants`, `jeter` (qui supprime les objets épuisés) et `ramasser`.

</Indice>
<Indice>

```text
(cœur du programme : fabriquer un objet)
FONCTION fabriquer(inv, recettes, nom)
    SI nom n'est pas une clé de recettes ALORS RENVOYER Faux
    recette ← recettes[nom]
    SI manquants(inv, recette) n'est pas vide ALORS RENVOYER Faux
    POUR CHAQUE (ingredient, q) DE recette : jeter(inv, ingredient, q)
    ramasser(inv, nom, 1)
    RENVOYER Vrai
```

</Indice>
</Indices>

<Correction>

```python
def ramasser(inv: dict, objet: str, n: int) -> None:
    inv[objet] = inv.get(objet, 0) + n


def jeter(inv: dict, objet: str, n: int) -> int:
    jete = min(n, inv.get(objet, 0))
    if jete > 0:
        inv[objet] -= jete
        if inv[objet] == 0:
            del inv[objet]
    return jete


def poids_total(inv: dict, poids: dict) -> float:
    total = 0
    for objet, q in inv.items():
        total += q * poids.get(objet, 0)
    return round(total, 2)


def manquants(inv: dict, recette: dict) -> dict:
    manque = {}
    for ingredient, q in recette.items():
        if inv.get(ingredient, 0) < q:
            manque[ingredient] = q - inv.get(ingredient, 0)
    return manque


def combien(inv: dict, recette: dict) -> int:
    fois = None
    for ingredient, q in recette.items():
        possible = inv.get(ingredient, 0) // q
        if fois is None or possible < fois:
            fois = possible
    return fois if fois is not None else 0


def fabricables(inv: dict, recettes: dict) -> list:
    return sorted(nom for nom, recette in recettes.items() if combien(inv, recette) >= 1)


def fabriquer(inv: dict, recettes: dict, nom: str) -> bool:
    if nom not in recettes:
        return False
    recette = recettes[nom]
    if manquants(inv, recette):
        return False
    for ingredient, q in recette.items():
        jeter(inv, ingredient, q)
    ramasser(inv, nom, 1)
    return True
```

</Correction>
</Enonce>
<Verification>

```python
inv = {}
ramasser(inv, "bois", 5)
ramasser(inv, "pierre", 3)
ramasser(inv, "bois", 2)
assert inv == {"bois": 7, "pierre": 3}, "Ramasser ajoute aux quantités."
assert jeter(inv, "pierre", 1) == 1 and inv["pierre"] == 2, "Jeter une pierre."
assert jeter(inv, "pierre", 5) == 2 and "pierre" not in inv, "On ne jette que ce qu'on a ; l'objet épuisé disparaît."
assert jeter(inv, "or", 1) == 0 and inv == {"bois": 7}, "Rien à jeter."
ramasser(inv, "fer", 2)
ramasser(inv, "pierre", 4)
assert poids_total(inv, {"bois": 1.5, "pierre": 2, "fer": 3.2}) == 24.9 and poids_total(inv, {}) == 0, "Poids du sac."
recettes = {"torche": {"bois": 1}, "épée": {"bois": 2, "fer": 3}, "hache": {"bois": 3, "fer": 1, "pierre": 2}, "mur": {"pierre": 4}}
assert manquants(inv, recettes["épée"]) == {"fer": 1} and manquants(inv, recettes["hache"]) == {}, "Ingrédients manquants."
assert combien(inv, recettes["torche"]) == 7 and combien(inv, recettes["hache"]) == 2 and combien(inv, recettes["épée"]) == 0, "Nombre de fabrications possibles."
assert fabricables(inv, recettes) == ["hache", "mur", "torche"], "Objets fabricables, triés."
avant = dict(inv)
assert fabriquer(inv, recettes, "épée") is False and fabriquer(inv, recettes, "dragon") is False and inv == avant, "Fabrication impossible : rien ne change."
assert fabriquer(inv, recettes, "hache") is True and inv == {"bois": 4, "fer": 1, "pierre": 2, "hache": 1}, "Une hache fabriquée."
assert fabriquer(inv, recettes, "mur") is False and fabriquer(inv, recettes, "torche") is True, "Plus assez de pierre pour le mur ; une torche."
assert fabriquer(inv, recettes, "hache") is True and inv == {"hache": 2, "torche": 1}, "Les ingrédients épuisés disparaissent du sac."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-dicos-6-5" label="6.5 [Mini-projet] - Correcteur orthographique" type="python">
<Enonce>
### Correcteur orthographique

**Contexte.** Le journal du lycée veut un correcteur orthographique pour ses articles. L'idée : apprendre la fréquence des mots dans des textes déjà corrigés, puis remplacer un mot inconnu par le mot connu le plus fréquent parmi ceux qui ne diffèrent que d'**une faute de frappe**.

**Les données** : le correcteur s'appuie sur un dictionnaire `freq` qui associe chaque mot connu à son nombre d'apparitions. Les mots sont en minuscules. Les lettres utilisées pour les fautes de frappe sont celles de `LETTRES = "abcdefghijklmnopqrstuvwxyz"`.

**Les fonctions du correcteur**
- `apprendre(texte)` : renvoie le dictionnaire `freq` d'un texte. Le texte est mis en minuscules et découpé aux espaces ; chaque mot perd la ponctuation à ses bords (`.,;:!?`) ; les mots vides sont ignorés.
- `variantes(mot)` : renvoie la liste triée, sans doublon, de tous les mots obtenus par **une** faute de frappe : une lettre supprimée, deux lettres voisines échangées, une lettre remplacée par une lettre de `LETTRES`, ou une lettre de `LETTRES` insérée (à n'importe quelle place, y compris au début et à la fin). Le mot lui-même n'en fait pas partie.
- `corriger(mot, freq)` : renvoie le mot s'il est connu ; sinon la variante connue la plus fréquente (l'ordre alphabétique départage) ; sinon le mot tel quel.
- `corriger_phrase(phrase, freq)` : corrige chaque mot d'une phrase (mots en minuscules séparés par des espaces, sans ponctuation) et renvoie la phrase corrigée.
- `inconnus(phrase, freq)` : renvoie la liste triée, sans doublon, des mots de la phrase que le correcteur ne sait pas corriger (ni connus, ni à une faute d'un mot connu), pour que la rédaction les vérifie à la main.

<Indices>
<Indice>

`mot.strip(".,;:!?")` retire la ponctuation aux deux bords. Écrire `apprendre` d'abord, et l'essayer sur un petit texte.

</Indice>
<Indice>

Pour `variantes`, les tranches font tout le travail : `mot[:i] + mot[i + 1:]` supprime la lettre `i`, `mot[:i] + c + mot[i + 1:]` la remplace par `c`, `mot[:i] + c + mot[i:]` insère `c` avant elle. Un dictionnaire (ou un ensemble) évite les doublons.

</Indice>
<Indice>

`len(variantes("le"))` vaut 129 : c'est un bon test avant d'écrire la suite.

</Indice>
<Indice>

```text
(cœur du programme : corriger un mot)
FONCTION corriger(mot, freq)
    SI mot est une clé de freq ALORS RENVOYER mot
    meilleur ← None
    POUR CHAQUE v DE variantes(mot)          (déjà dans l'ordre alphabétique)
        SI v est une clé de freq ET (meilleur = None OU freq[v] > freq[meilleur]) ALORS meilleur ← v
    SI meilleur = None ALORS RENVOYER mot
    RENVOYER meilleur
```

</Indice>
</Indices>

<Correction>

```python
LETTRES = "abcdefghijklmnopqrstuvwxyz"


def apprendre(texte: str) -> dict:
    freq = {}
    for mot in texte.lower().split():
        mot = mot.strip(".,;:!?")
        if mot != "":
            freq[mot] = freq.get(mot, 0) + 1
    return freq


def variantes(mot: str) -> list:
    vues = {}
    for i in range(len(mot)):
        vues[mot[:i] + mot[i + 1:]] = True
    for i in range(len(mot) - 1):
        vues[mot[:i] + mot[i + 1] + mot[i] + mot[i + 2:]] = True
    for i in range(len(mot)):
        for c in LETTRES:
            vues[mot[:i] + c + mot[i + 1:]] = True
    for i in range(len(mot) + 1):
        for c in LETTRES:
            vues[mot[:i] + c + mot[i:]] = True
    if mot in vues:
        del vues[mot]
    return sorted(vues)


def corriger(mot: str, freq: dict) -> str:
    if mot in freq:
        return mot
    meilleur = None
    for v in variantes(mot):
        if v in freq and (meilleur is None or freq[v] > freq[meilleur]):
            meilleur = v
    if meilleur is None:
        return mot
    return meilleur


def corriger_phrase(phrase: str, freq: dict) -> str:
    return " ".join(corriger(mot, freq) for mot in phrase.split())


def inconnus(phrase: str, freq: dict) -> list:
    resultat = []
    for mot in phrase.split():
        if mot not in freq and corriger(mot, freq) == mot and mot not in resultat:
            resultat.append(mot)
    return sorted(resultat)
```

</Correction>
</Enonce>
<Verification>

```python
texte = "Le renard roux dort. Le loup dort aussi ! Le renard rêve, le loup veille."
f = apprendre(texte)
assert f["le"] == 4 and f["renard"] == 2 and f["dort"] == 2 and f["rêve"] == 1, "Fréquences, en minuscules et sans ponctuation."
assert "dort." not in f and "" not in f and len(f) == 8, "Huit mots différents."
v = variantes("le")
assert len(v) == 129 and v == sorted(set(v)), "129 variantes, triées et sans doublon."
assert "e" in v and "el" in v and "la" in v and "les" in v and "ale" in v and "le" not in v, "Suppression, échange, remplacement, insertion."
assert len(variantes("nsi")) == 181, "181 variantes pour nsi."
assert corriger("renrd", f) == "renard" and corriger("lou", f) == "loup" and corriger("dorr", f) == "dort", "Une faute corrigée."
assert corriger("loup", f) == "loup" and corriger("xyzw", f) == "xyzw", "Mot connu ; mot impossible à corriger."
assert corriger("caz", {"cas": 1, "car": 3, "cap": 3}) == "cap", "Égalité de fréquence : ordre alphabétique."
assert corriger_phrase("le renrd dorr", f) == "le renard dort", "Phrase corrigée."
assert inconnus("le chien renrd zzz chien", f) == ["chien", "zzz"], "Mots à vérifier à la main."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
