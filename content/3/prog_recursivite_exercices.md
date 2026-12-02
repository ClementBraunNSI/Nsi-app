---
title: 'Exercices : Récursivité'
description: 'Écrire des fonctions récursives, du cas de base aux parcours d''arborescences : fiche progressive par niveau.'
icon: "refresh-cw"
level: TNSI
order: 95
chapter: Langages et Programmation
badgeId: terminale_exercices_recursivite
meta: 'Récursivité en Python : cas de base, pile d''appels, puissance rapide, dichotomie, listes imbriquées, arborescences, permutations'
prerequisites:
  - prog_recursivite
audience: public
---

Le niveau **Pas à pas** fait écrire de premières fonctions récursives : d'abord le cas de base, puis l'appel récursif, puis une fonction entière. Il fait aussi suivre une pile d'appels et corriger une récursion qui ne s'arrête pas. Les autres niveaux se débloquent quand ces six exercices sont validés. Les exercices vont ensuite de **Introduction** à **Expert**, puis viennent les **mini-projets**, pour qui avance vite.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne le pseudo-code, qui reste à traduire en Python.
Les noms de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

## Les règles de la fiche

Chaque fonction demandée est récursive : elle s'appelle elle-même, et le bouton **Vérifier** le contrôle. Quand l'énoncé l'indique, les boucles `for` et `while` sont interdites dans la fonction, de même que les fonctions toutes faites qui donneraient directement la réponse, comme `len`, `sum` ou `max`.

Une liste ou une chaîne se décompose en un premier élément et le reste, qui contient un élément de moins. Pour `liste = [4, 7, 1]` et `mot = "nsi"` :

| Écriture | Valeur | Rôle |
| --- | --- | --- |
| `liste[0]` | `4` | le premier élément |
| `liste[1:]` | `[7, 1]` | la liste privée de son premier élément |
| `liste == []` | `False` | vrai seulement pour la liste vide |
| `mot[0]`, `mot[-1]` | `"n"`, `"i"` | le premier et le dernier caractère |
| `mot[1:]`, `mot[:-1]` | `"si"`, `"ns"` | le mot sans son premier, ou sans son dernier caractère |

Python limite le nombre d'appels en attente à 1000 environ. Au-delà, il lève l'erreur `RecursionError` : c'est presque toujours le signe d'un cas de base manquant, ou d'un argument qui ne se rapproche pas de ce cas. Les tests restent bien en dessous de cette limite.

<ExerciseTabs courseId="terminale-recursivite" courseTitle="Récursivité" unlockAfter="Pas à pas">

<ExerciseSection id="tnsi-rec-0-1" label="0.1 [Pas à pas] - Le cas de base" type="python">
<Enonce>
### Le cas de base

Une fonction récursive comporte deux parties : un **cas de base**, qui donne la réponse sans nouvel appel, et un **appel récursif**, qui ramène le problème au même problème, en plus petit.

La fonction `compte_a_rebours(n)` affiche les entiers de `n` à 1, un par ligne, puis `Partez !`. Son appel récursif est déjà écrit : elle affiche `n`, puis laisse `compte_a_rebours(n - 1)` afficher la suite.

Compléter le cas de base. Quand `n` vaut 0, il ne reste aucun nombre à afficher : la fonction affiche seulement `Partez !`, sans faire de nouvel appel.

```python
compte_a_rebours(3)
```

```text
3
2
1
Partez !
```

<PostIt>

```python
def f(n):
    if n == 0:
        ...        # cas de base : aucun appel
    else:
        ...        # appel récursif : f(n - 1)
```

- le cas de base se teste en premier
- `print("Partez !")` affiche le texte
- une fonction qui affiche n'a pas besoin de `return`

</PostIt>

<Indices>
<Indice>

`compte_a_rebours(1)` affiche `1`, puis appelle `compte_a_rebours(0)`. C'est ce dernier appel qui doit afficher `Partez !`, sans appeler `compte_a_rebours(-1)`.

</Indice>
<Indice>

Le cas de base tient en deux lignes : la condition `n == 0`, puis l'affichage de `Partez !`.

</Indice>
<Indice>

```text
FONCTION compte_a_rebours(n)
    SI n = 0 ALORS
        afficher "Partez !"
    SINON
        afficher n
        compte_a_rebours(n - 1)
```

</Indice>
</Indices>

<Correction>

```python
def compte_a_rebours(n):
    if n == 0:
        print("Partez !")
    else:
        print(n)
        compte_a_rebours(n - 1)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def compte_a_rebours(n):
    if ...:
        ...
    else:
        print(n)
        compte_a_rebours(n - 1)
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
import io, contextlib
def affichage(n):
    tampon = io.StringIO()
    with contextlib.redirect_stdout(tampon):
        compte_a_rebours(n)
    return tampon.getvalue()
assert affichage(0) == "Partez !\n", "compte_a_rebours(0) affiche seulement Partez !"
assert affichage(1) == "1\nPartez !\n", "compte_a_rebours(1) affiche 1, puis Partez !"
assert affichage(3) == "3\n2\n1\nPartez !\n", "compte_a_rebours(3) affiche 3, 2, 1, puis Partez !"
assert affichage(10).split("\n")[:2] == ["10", "9"] and affichage(10).count("\n") == 11, "compte_a_rebours(10) affiche onze lignes, de 10 à Partez !"
assert _recursive("compte_a_rebours") and _sans_boucle("compte_a_rebours"), "La fonction reste récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-0-2" label="0.2 [Pas à pas] - L'appel récursif" type="python">
<Enonce>
### L'appel récursif

Une feuille de papier pliée en deux cinq fois de suite a l'épaisseur de $2^5 = 32$ feuilles. Le calcul de $x^n$, pour un entier $n \ge 0$, se ramène à une puissance plus petite :

- $x^0 = 1$ ;
- $x^n = x \times x^{n-1}$ quand $n > 0$.

La fonction `puissance(x, n)` de l'éditeur a déjà son cas de base. Compléter la dernière ligne avec l'appel récursif, sans utiliser `**` ni `pow`.

```python
print(puissance(2, 5))    # 32
print(puissance(10, 3))   # 1000
```

<PostIt>

- `return x * f(...)` : le résultat de l'appel sert dans un calcul
- l'argument doit se rapprocher du cas de base
- `**` et `pow` sont interdits ici

</PostIt>

<Indices>
<Indice>

$2^5 = 2 \times 2^4$ : pour calculer `puissance(2, 5)`, il suffit de connaître `puissance(2, 4)`.

</Indice>
<Indice>

L'appel récursif garde le même `x` et diminue `n` de 1. Sans ce `- 1`, `n` n'atteindrait jamais 0 et les appels ne s'arrêteraient pas.

</Indice>
<Indice>

```text
FONCTION puissance(x, n)
    SI n = 0 ALORS RENVOYER 1
    RENVOYER x × puissance(x, n - 1)
```

</Indice>
</Indices>

<Correction>

```python
def puissance(x, n):
    if n == 0:
        return 1
    return x * puissance(x, n - 1)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def puissance(x, n):
    if n == 0:
        return 1
    return ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert puissance(2, 5) == 32, "puissance(2, 5) vaut 32."
assert puissance(10, 3) == 1000, "puissance(10, 3) vaut 1000."
assert puissance(7, 0) == 1, "Tout nombre à la puissance 0 vaut 1."
assert puissance(3, 1) == 3 and puissance(-2, 3) == -8, "puissance(3, 1) vaut 3 et puissance(-2, 3) vaut -8."
assert _appels("puissance", 2, 10) == 11, "puissance(2, 10) fait 11 appels : n vaut 10, 9, …, 0."
assert _evite("puissance", "Pow", "pow"), "Calculer sans ** ni pow."
assert _recursive("puissance") and _sans_boucle("puissance"), "La fonction reste récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-0-3" label="0.3 [Pas à pas] - Une fonction entière" type="python">
<Enonce>
### Une fonction entière

Un formulaire vérifie qu'un code postal compte bien cinq chiffres. Écrire la fonction `nombre_chiffres(n)`, qui renvoie le nombre de chiffres de l'entier `n`, supposé positif ou nul.

La division entière par 10 retire le dernier chiffre : `4802 // 10` vaut `480`. Un nombre inférieur à 10 n'a qu'un chiffre, ce sera le cas de base.

La fonction ne convertit pas `n` en chaîne : `str` et `len` sont interdits.

```python
print(nombre_chiffres(67000))   # 5
print(nombre_chiffres(7))       # 1
print(nombre_chiffres(0))       # 1
```

<PostIt>

```python
def f(n):
    if ...:                 # cas de base
        return ...
    return ... f(...) ...   # appel récursif
```

- `n // 10` : `n` sans son dernier chiffre
- `n < 10` : `n` n'a qu'un chiffre

</PostIt>

<Indices>
<Indice>

`nombre_chiffres(4802)` vaut un de plus que `nombre_chiffres(480)`, puisque 480 s'écrit avec les chiffres de 4802, sauf le dernier.

</Indice>
<Indice>

Le cas de base est `n < 10`. Avec `n == 0` à la place, `nombre_chiffres(0)` renverrait 0, alors que 0 s'écrit avec un chiffre.

</Indice>
<Indice>

```text
FONCTION nombre_chiffres(n)
    SI n < 10 ALORS RENVOYER 1
    RENVOYER 1 + nombre_chiffres(n // 10)
```

</Indice>
</Indices>

<Correction>

```python
def nombre_chiffres(n):
    if n < 10:
        return 1
    return 1 + nombre_chiffres(n // 10)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def nombre_chiffres(n):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert nombre_chiffres(67000) == 5, "67000 a cinq chiffres."
assert nombre_chiffres(7) == 1, "7 a un chiffre."
assert nombre_chiffres(0) == 1, "0 s'écrit avec un chiffre."
assert nombre_chiffres(10) == 2 and nombre_chiffres(99) == 2, "10 et 99 ont deux chiffres."
assert nombre_chiffres(10 ** 40) == 41, "10 puissance 40 s'écrit avec 41 chiffres."
assert _evite("nombre_chiffres", "str", "len"), "Calculer sans str ni len."
assert _recursive("nombre_chiffres") and _sans_boucle("nombre_chiffres"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-0-4" label="0.4 [Pas à pas] - Suivre la pile d'appels" type="python">
<Enonce>
### Suivre la pile d'appels

La fonction suivante est appelée avec `cumul_moities(13)` :

```python
def cumul_moities(n):
    if n <= 1:
        return n
    return n + cumul_moities(n // 2)
```

Sans exécuter ce code, compléter les variables du code de départ :

- `appels` : la liste des valeurs de `n`, dans l'ordre où les appels commencent ;
- `profondeur` : le nombre maximal d'appels en attente au même moment, l'appel `cumul_moities(13)` compris ;
- `retours` : la liste des valeurs renvoyées, dans l'ordre où les appels se terminent ;
- `resultat` : la valeur de `cumul_moities(13)`.

Pour vérifier, recopier la fonction dans l'éditeur et ajouter `print(n)` en première ligne.

<PostIt>

- chaque appel attend le résultat de l'appel suivant
- un appel est empilé quand il commence, dépilé à son `return`
- le dernier appel commencé est le premier terminé
- `13 // 2` vaut `6`

</PostIt>

<Indices>
<Indice>

Le premier appel reçoit 13 et appelle la fonction avec `13 // 2`, c'est-à-dire 6. On continue ainsi jusqu'à un `n` inférieur ou égal à 1, qui ne fait plus d'appel.

</Indice>
<Indice>

Le dernier appel renvoie directement son `n`. Chaque appel en attente ajoute ensuite son propre `n` à la valeur reçue, du plus récent au plus ancien.

</Indice>
<Indice>

```text
appels     : 13, puis 13 // 2, puis … jusqu'à un nombre ≤ 1
profondeur ← nombre d'éléments de appels
retours    : le dernier appel renvoie son n,
             puis chaque appel, du plus récent au plus ancien,
             renvoie son n + la valeur renvoyée juste avant
resultat   ← dernière valeur de retours
```

</Indice>
</Indices>

<Correction>

```python
appels = [13, 6, 3, 1]
profondeur = 4
retours = [1, 4, 10, 23]
resultat = 23
```

</Correction>
</Enonce>
<CodeDepart>

```python
def cumul_moities(n):
    if n <= 1:
        return n
    return n + cumul_moities(n // 2)


appels = ...
profondeur = ...
retours = ...
resultat = ...
```

</CodeDepart>
<Verification>

```python
assert appels == [13, 6, 3, 1], "appels : n vaut 13, puis 13 // 2 = 6, puis 3, puis 1."
assert profondeur == 4, "profondeur : les quatre appels sont en attente quand cumul_moities(1) s'exécute."
assert retours == [1, 4, 10, 23], "retours : 1, puis 3 + 1, puis 6 + 4, puis 13 + 10."
assert resultat == 23, "resultat : la valeur renvoyée par le premier appel."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-0-5" label="0.5 [Pas à pas] - Une récursion sans fin" type="python">
<Enonce>
### Une récursion sans fin

Pour monter un escalier deux marches à la fois, il faut `enjambees(marches)` enjambées. S'il reste une seule marche à la fin, elle compte pour une enjambée. Un escalier de 4 marches demande donc 2 enjambées, et un escalier de 5 marches en demande 3.

La fonction du code de départ a un défaut : pour certains escaliers, `marches` passe à côté de 0 sans jamais s'y arrêter, et les appels s'empilent jusqu'à l'erreur `RecursionError`.

1. Parmi `enjambees(4)`, `enjambees(5)`, `enjambees(0)` et `enjambees(7)`, relever les appels qui ne s'arrêtent jamais. Ranger leurs arguments dans la liste `sans_fin`, dans cet ordre.
2. Corriger la fonction en ajoutant un cas de base, pour qu'elle donne le bon résultat pour tout nombre de marches positif ou nul.

<PostIt>

- une récursion s'arrête si chaque appel rapproche l'argument d'un cas de base
- `5 - 2 = 3`, `3 - 2 = 1`, `1 - 2 = -1`… : la suite saute 0
- `RecursionError` : trop d'appels en attente

</PostIt>

<Indices>
<Indice>

Écrire la suite des arguments. Pour 4, on obtient 4, 2, 0 : l'appel s'arrête. Pour 5, on obtient 5, 3, 1, -1, -3… Seuls les escaliers d'un nombre pair de marches atteignent 0.

</Indice>
<Indice>

Le cas qui manque est celui d'une seule marche : `enjambees(1)` vaut 1. Une autre correction consiste à remplacer `marches == 0` par `marches <= 0`.

</Indice>
<Indice>

```text
sans_fin ← les arguments impairs, parmi 4, 5, 0 et 7

FONCTION enjambees(marches)
    SI marches = 0 ALORS RENVOYER 0
    SI marches = 1 ALORS RENVOYER 1
    RENVOYER 1 + enjambees(marches - 2)
```

</Indice>
</Indices>

<Correction>

```python
sans_fin = [5, 7]


def enjambees(marches):
    if marches == 0:
        return 0
    if marches == 1:
        return 1
    return 1 + enjambees(marches - 2)
```

</Correction>
</Enonce>
<CodeDepart>

```python
sans_fin = ...


def enjambees(marches):
    if marches == 0:
        return 0
    return 1 + enjambees(marches - 2)
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert sans_fin == [5, 7], "sans_fin : avec 5 ou 7 marches, l'argument passe de 1 à -1 sans jamais valoir 0."
assert enjambees(4) == 2 and enjambees(0) == 0, "4 marches : 2 enjambées ; 0 marche : 0 enjambée."
assert enjambees(5) == 3, "5 marches : 3 enjambées, la dernière d'une seule marche."
assert enjambees(1) == 1, "1 marche : 1 enjambée."
assert [enjambees(m) for m in range(12)] == [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6], "De 0 à 11 marches : 0, 1, 1, 2, 2, 3…"
assert enjambees(301) == 151, "301 marches : 151 enjambées."
assert _recursive("enjambees") and _sans_boucle("enjambees"), "La fonction reste récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-0-6" label="0.6 [Pas à pas] - Le total d'un ticket" type="python">
<Enonce>
### Le total d'un ticket

Une liste se décompose comme un nombre : son premier élément, `liste[0]`, et le reste de la liste, `liste[1:]`, qui contient un élément de moins. La liste vide sert alors de cas de base.

Écrire la fonction `total(prix)`, qui renvoie la somme des prix d'un ticket de caisse, donnés en centimes dans une liste. La fonction est récursive, sans boucle et sans `sum`.

```python
print(total([250, 120, 99]))   # 469
print(total([]))               # 0
```

<PostIt>

- `liste[0]` : le premier élément
- `liste[1:]` : la liste sans son premier élément
- `liste == []` : vrai si la liste est vide
- le total d'une liste vide vaut 0

</PostIt>

<Indices>
<Indice>

`total([250, 120, 99])` vaut `250 + total([120, 99])`, qui vaut lui-même `250 + 120 + total([99])`.

</Indice>
<Indice>

Le cas de base est la liste vide, dont le total vaut 0. Si l'on prend à la place une liste d'un seul élément, un ticket vide provoque une erreur.

</Indice>
<Indice>

```text
FONCTION total(prix)
    SI prix est vide ALORS RENVOYER 0
    RENVOYER prix[0] + total(prix privée de son premier élément)
```

</Indice>
</Indices>

<Correction>

```python
def total(prix):
    if prix == []:
        return 0
    return prix[0] + total(prix[1:])
```

</Correction>
</Enonce>
<CodeDepart>

```python
def total(prix):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert total([250, 120, 99]) == 469, "250 + 120 + 99 = 469."
assert total([]) == 0, "Un ticket vide : 0."
assert total([1500]) == 1500, "Un seul article : son prix."
assert total(list(range(1, 301))) == 45150, "Un long ticket de 300 articles."
ticket = [5, 10, 20]
total(ticket)
assert ticket == [5, 10, 20], "La fonction ne modifie pas la liste reçue."
assert _appels("total", [5, 10, 20]) == 4, "total([5, 10, 20]) fait 4 appels, le dernier sur la liste vide."
assert _evite("total", "sum"), "Calculer sans sum."
assert _recursive("total") and _sans_boucle("total"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-1-1" label="1.1 [Introduction] - Compter les colis" type="python">
<Enonce>
### Compter les colis

Une tournée de livraison est une liste d'adresses. Écrire la fonction `nombre_colis(tournee)`, qui renvoie le nombre d'adresses de la liste, sans utiliser `len` ni boucle.

```python
tournee = ["12 rue des Lilas", "3 place du Marché", "8 allée des Pins"]
print(nombre_colis(tournee))   # 3
print(nombre_colis([]))        # 0
```

<PostIt>

- `liste[1:]` : la liste privée de son premier élément
- `liste == []` : vrai si la liste est vide
- `1 + f(...)` : compter l'élément mis de côté

</PostIt>

<Indices>
<Indice>

Une tournée de trois adresses compte une adresse de plus que la même tournée privée de sa première adresse.

</Indice>
<Indice>

La tournée vide sert de cas de base : elle compte 0 adresse.

</Indice>
<Indice>

```text
FONCTION nombre_colis(tournee)
    SI tournee est vide ALORS RENVOYER 0
    RENVOYER 1 + nombre_colis(tournee privée de son premier élément)
```

</Indice>
</Indices>

<Correction>

```python
def nombre_colis(tournee):
    if tournee == []:
        return 0
    return 1 + nombre_colis(tournee[1:])
```

</Correction>
</Enonce>
<CodeDepart>

```python
def nombre_colis(tournee):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert nombre_colis(["12 rue des Lilas", "3 place du Marché", "8 allée des Pins"]) == 3, "Trois adresses : 3."
assert nombre_colis([]) == 0, "Une tournée vide : 0."
assert nombre_colis(["1 rue Haute"]) == 1, "Une seule adresse : 1."
assert nombre_colis(["adresse " + str(i) for i in range(250)]) == 250, "Une tournée de 250 adresses."
assert _evite("nombre_colis", "len"), "Compter sans len."
assert _recursive("nombre_colis") and _sans_boucle("nombre_colis"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-1-2" label="1.2 [Introduction] - Les jours de pluie" type="python">
<Enonce>
### Les jours de pluie

Une station météo note chaque jour, dans une liste, le temps qu'il a fait. Écrire la fonction `compter(releves, valeur)`, qui renvoie le nombre de fois où `valeur` apparaît dans la liste `releves`. La fonction est récursive, sans boucle et sans la méthode `count`.

```python
releves = ["soleil", "pluie", "pluie", "nuages", "pluie"]
print(compter(releves, "pluie"))   # 3
print(compter(releves, "neige"))   # 0
```

<PostIt>

- `liste[0] == valeur` : le premier élément est-il celui cherché ?
- compter dans `liste[1:]`, puis ajouter 1 ou rien
- une liste vide ne contient aucune occurrence

</PostIt>

<Indices>
<Indice>

Si le premier relevé vaut `valeur`, le résultat vaut un de plus que le nombre d'occurrences dans le reste de la liste. Sinon, il vaut exactement ce nombre.

</Indice>
<Indice>

Les deux cas font le même appel récursif, `compter(releves[1:], valeur)` : seul ce qu'on lui ajoute change.

</Indice>
<Indice>

```text
FONCTION compter(releves, valeur)
    SI releves est vide ALORS RENVOYER 0
    reste ← compter(releves privée de son premier élément, valeur)
    SI releves[0] = valeur ALORS RENVOYER 1 + reste
    RENVOYER reste
```

</Indice>
</Indices>

<Correction>

```python
def compter(releves, valeur):
    if releves == []:
        return 0
    reste = compter(releves[1:], valeur)
    if releves[0] == valeur:
        return 1 + reste
    return reste
```

</Correction>
</Enonce>
<CodeDepart>

```python
def compter(releves, valeur):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
releves = ["soleil", "pluie", "pluie", "nuages", "pluie"]
assert compter(releves, "pluie") == 3, "Trois jours de pluie."
assert compter(releves, "neige") == 0, "Aucun jour de neige."
assert compter(releves, "soleil") == 1, "Un jour de soleil, au début de la liste."
assert compter([], "pluie") == 0, "Une liste vide : 0."
assert compter([2, 1, 2, 2], 2) == 3, "La fonction marche aussi avec des nombres."
assert compter(["pluie", "soleil"] * 100, "pluie") == 100, "Une liste de 200 relevés."
assert releves == ["soleil", "pluie", "pluie", "nuages", "pluie"], "La liste reçue n'est pas modifiée."
assert _evite("compter", "count"), "Compter sans la méthode count."
assert _recursive("compter") and _sans_boucle("compter"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-1-3" label="1.3 [Introduction] - Écrire à l'envers" type="python">
<Enonce>
### Écrire à l'envers

Sur l'avant de certaines ambulances, le mot AMBULANCE est écrit de droite à gauche, pour se lire dans le bon sens dans le rétroviseur de la voiture de devant. Écrire la fonction `inverser(texte)`, qui renvoie le texte avec ses caractères dans l'ordre inverse. La fonction est récursive, sans boucle, sans `reversed` et sans l'écriture `[::-1]`.

```python
print(inverser("AMBULANCE"))   # ECNALUBMA
print(inverser(""))            # (texte vide)
```

<PostIt>

- `texte[0]` : le premier caractère
- `texte[1:]` : le texte sans son premier caractère
- `"ab" + "c"` vaut `"abc"`
- le texte vide s'écrit `""`

</PostIt>

<Indices>
<Indice>

L'inverse de `"NSI"` est l'inverse de `"SI"`, c'est-à-dire `"IS"`, suivi de la première lettre, `"N"`.

</Indice>
<Indice>

Le cas de base est le texte vide, qui est son propre inverse.

</Indice>
<Indice>

```text
FONCTION inverser(texte)
    SI texte est vide ALORS RENVOYER ""
    RENVOYER inverser(texte sans son premier caractère) + texte[0]
```

</Indice>
</Indices>

<Correction>

```python
def inverser(texte):
    if texte == "":
        return ""
    return inverser(texte[1:]) + texte[0]
```

</Correction>
</Enonce>
<CodeDepart>

```python
def inverser(texte):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert inverser("AMBULANCE") == "ECNALUBMA", "AMBULANCE devient ECNALUBMA."
assert inverser("") == "", "Le texte vide reste vide."
assert inverser("a") == "a", "Un seul caractère : le texte ne change pas."
assert inverser("ab cd") == "dc ba", "Les espaces sont des caractères comme les autres."
assert inverser("x" * 150 + "y") == "y" + "x" * 150, "Un texte de 151 caractères."
assert "::-1" not in _texte("inverser") and _evite("inverser", "reversed"), "Inverser sans [::-1] ni reversed."
assert _recursive("inverser") and _sans_boucle("inverser"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-1-4" label="1.4 [Introduction] - La température maximale" type="python">
<Enonce>
### La température maximale

Un capteur relève la température toutes les heures. Écrire la fonction `maximum(temperatures)`, qui renvoie la plus grande valeur d'une liste de températures, sans `max`, sans `sorted` et sans boucle. La liste contient au moins une valeur.

```python
print(maximum([12.5, 14.0, 17.5, 16.0]))   # 17.5
print(maximum([-3.0]))                     # -3.0
```

<PostIt>

- `len(liste) == 1` : il ne reste qu'un élément
- `m = f(...)` : garder le résultat de l'appel dans une variable
- `if a > b:` : choisir le plus grand des deux

</PostIt>

<Indices>
<Indice>

Le maximum d'une liste est le plus grand de deux nombres : son premier élément, et le maximum du reste de la liste.

</Indice>
<Indice>

La liste n'est jamais vide, et la liste vide n'a d'ailleurs pas de maximum. Le cas de base est donc une liste d'un seul élément. Appeler `maximum` une seule fois, et garder son résultat dans une variable : l'appeler deux fois doublerait le travail à chaque niveau.

</Indice>
<Indice>

```text
FONCTION maximum(temperatures)
    SI temperatures n'a qu'un élément ALORS RENVOYER cet élément
    m ← maximum(temperatures privée de son premier élément)
    SI temperatures[0] > m ALORS RENVOYER temperatures[0]
    RENVOYER m
```

</Indice>
</Indices>

<Correction>

```python
def maximum(temperatures):
    if len(temperatures) == 1:
        return temperatures[0]
    m = maximum(temperatures[1:])
    if temperatures[0] > m:
        return temperatures[0]
    return m
```

</Correction>
</Enonce>
<CodeDepart>

```python
def maximum(temperatures):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert maximum([12.5, 14.0, 17.5, 16.0]) == 17.5, "Le maximum de [12.5, 14.0, 17.5, 16.0] est 17.5."
assert maximum([-3.0]) == -3.0, "Une seule valeur : c'est le maximum."
assert maximum([21.0, 4.0, 9.5]) == 21.0, "Le maximum peut être au début."
assert maximum([-8.0, -2.5, -4.0]) == -2.5, "Des températures toutes négatives."
assert _appels("maximum", [1, 5, 2, 8, 3, 9, 4, 7]) == 8, "Une liste de 8 valeurs donne 8 appels : appeler maximum une seule fois, et garder le résultat dans une variable."
assert maximum([float(i % 5) for i in range(8)] + [float(i % 11) for i in range(8)]) == 7.0, "Seize relevés."
assert _evite("maximum", "max", "sorted", "sort"), "Chercher sans max, sorted ni sort."
assert _recursive("maximum") and _sans_boucle("maximum"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-2-1" label="2.1 [Facile] - La somme des chiffres" type="python">
<Enonce>
### La somme des chiffres

La preuve par neuf, qui sert à contrôler une multiplication posée, commence par additionner les chiffres de chaque nombre. Écrire la fonction `somme_chiffres(n)`, qui renvoie la somme des chiffres de l'entier `n`, positif ou nul. La fonction n'utilise ni `str` ni boucle.

```python
print(somme_chiffres(2026))   # 10
print(somme_chiffres(7))      # 7
```

<PostIt>

- `n % 10` : le dernier chiffre de `n`
- `n // 10` : `n` sans son dernier chiffre
- un nombre inférieur à 10 est son propre et unique chiffre

</PostIt>

<Indices>
<Indice>

Le dernier chiffre de 2026 est `2026 % 10`, c'est-à-dire 6, et les autres sont ceux de `2026 // 10 = 202`. Ainsi, `somme_chiffres(2026)` vaut `6 + somme_chiffres(202)`.

</Indice>
<Indice>

Le cas de base est `n < 10` : la somme des chiffres vaut alors `n`.

</Indice>
<Indice>

```text
FONCTION somme_chiffres(n)
    SI n < 10 ALORS RENVOYER n
    RENVOYER (n mod 10) + somme_chiffres(n // 10)
```

</Indice>
</Indices>

<Correction>

```python
def somme_chiffres(n):
    if n < 10:
        return n
    return n % 10 + somme_chiffres(n // 10)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def somme_chiffres(n):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert somme_chiffres(2026) == 10, "2 + 0 + 2 + 6 = 10."
assert somme_chiffres(7) == 7, "Un seul chiffre : 7."
assert somme_chiffres(0) == 0, "La somme des chiffres de 0 vaut 0."
assert somme_chiffres(999999) == 54, "Six chiffres 9 : 54."
assert somme_chiffres(10 ** 30) == 1 and somme_chiffres(1001) == 2, "Les zéros ne comptent pas dans la somme."
assert _evite("somme_chiffres", "str", "sum"), "Calculer sans str ni sum."
assert _recursive("somme_chiffres") and _sans_boucle("somme_chiffres"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-2-2" label="2.2 [Facile] - Écrire en binaire" type="python">
<Enonce>
### Écrire en binaire

Une adresse IP comme 192.168.1.10 est formée de quatre octets. Chacun s'écrit en binaire avec au plus huit chiffres : 192 s'écrit `11000000`.

Écrire la fonction `binaire(n)`, qui renvoie, sous forme de chaîne, l'écriture binaire de l'entier `n`, positif ou nul. Le résultat ne commence pas par des 0 inutiles. La fonction est récursive, sans boucle, sans `bin` et sans `format`.

```python
print(binaire(192))   # 11000000
print(binaire(10))    # 1010
print(binaire(0))     # 0
```

<PostIt>

- `n % 2` : le dernier chiffre binaire de `n`
- `n // 2` : `n` sans son dernier chiffre binaire
- `str(1)` vaut `"1"`
- le chiffre des unités s'écrit à droite

</PostIt>

<Indices>
<Indice>

Le dernier chiffre binaire de 10 est `10 % 2`, c'est-à-dire 0. Les autres sont ceux de `10 // 2 = 5`, qui s'écrit `101`. On obtient `101` suivi de `0`.

</Indice>
<Indice>

Le cas de base est `n < 2` : le nombre s'écrit alors avec un seul chiffre, `"0"` ou `"1"`. C'est aussi ce cas qui donne `"0"` pour `binaire(0)`.

</Indice>
<Indice>

```text
FONCTION binaire(n)
    SI n < 2 ALORS RENVOYER le texte de n
    RENVOYER binaire(n // 2) + le texte de (n mod 2)
```

</Indice>
</Indices>

<Correction>

```python
def binaire(n):
    if n < 2:
        return str(n)
    return binaire(n // 2) + str(n % 2)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def binaire(n):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert binaire(192) == "11000000", "192 s'écrit 11000000."
assert binaire(10) == "1010", "10 s'écrit 1010."
assert binaire(0) == "0" and binaire(1) == "1", "0 et 1 s'écrivent avec un seul chiffre."
assert binaire(255) == "11111111" and binaire(256) == "100000000", "255 et 256."
assert all(binaire(n) == format(n, "b") for n in range(300)), "Les écritures de 0 à 299 sont toutes justes."
assert _evite("binaire", "bin", "format", "JoinedStr"), "Convertir sans bin, format ni f-string."
assert _recursive("binaire") and _sans_boucle("binaire"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-2-3" label="2.3 [Facile] - Une phrase palindrome" type="python">
<Enonce>
### Une phrase palindrome

Une phrase est un palindrome quand ses lettres, lues de droite à gauche, donnent la même suite que de gauche à droite, sans compter les espaces. « esope reste ici et se repose » en est un.

Écrire la fonction `est_palindrome(phrase)`, qui renvoie `True` si la phrase est un palindrome, et `False` sinon. La phrase ne contient que des lettres minuscules sans accent et des espaces. La fonction est récursive, sans boucle, sans `replace` et sans l'écriture `[::-1]`.

```python
print(est_palindrome("esope reste ici et se repose"))   # True
print(est_palindrome("kayak"))                          # True
print(est_palindrome("renard"))                         # False
```

<PostIt>

- `phrase[0]`, `phrase[-1]` : le premier et le dernier caractère
- `phrase[1:]`, `phrase[:-1]` : sans le premier, sans le dernier
- `phrase[1:-1]` : sans les deux
- un texte de 0 ou 1 caractère est un palindrome

</PostIt>

<Indices>
<Indice>

Une espace au début ne compte pas : on l'ignore en testant `phrase[1:]`. De même, une espace à la fin s'ignore en testant `phrase[:-1]`.

</Indice>
<Indice>

Quand les deux extrémités sont des lettres, deux cas se présentent. Si elles sont différentes, la réponse est `False`. Si elles sont égales, la réponse est celle de `phrase[1:-1]`.

</Indice>
<Indice>

```text
FONCTION est_palindrome(phrase)
    SI longueur(phrase) ≤ 1 ALORS RENVOYER Vrai
    SI phrase[0] est une espace ALORS RENVOYER est_palindrome(phrase[1:])
    SI phrase[-1] est une espace ALORS RENVOYER est_palindrome(phrase[:-1])
    SI phrase[0] ≠ phrase[-1] ALORS RENVOYER Faux
    RENVOYER est_palindrome(phrase[1:-1])
```

</Indice>
</Indices>

<Correction>

```python
def est_palindrome(phrase):
    if len(phrase) <= 1:
        return True
    if phrase[0] == " ":
        return est_palindrome(phrase[1:])
    if phrase[-1] == " ":
        return est_palindrome(phrase[:-1])
    if phrase[0] != phrase[-1]:
        return False
    return est_palindrome(phrase[1:-1])
```

</Correction>
</Enonce>
<CodeDepart>

```python
def est_palindrome(phrase):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert est_palindrome("esope reste ici et se repose") is True, "esope reste ici et se repose est un palindrome."
assert est_palindrome("kayak") is True and est_palindrome("abba") is True, "kayak et abba sont des palindromes."
assert est_palindrome("renard") is False, "renard n'est pas un palindrome."
assert est_palindrome("") is True and est_palindrome("a") is True and est_palindrome("  ") is True, "Le texte vide, une lettre seule ou des espaces seules : True."
assert est_palindrome("ab") is False and est_palindrome("abca") is False, "ab et abca ne sont pas des palindromes."
assert est_palindrome("  la  mal  ") is True, "Les espaces au début, au milieu et à la fin sont ignorées."
assert est_palindrome("ab a") is True and est_palindrome("ab b") is False, "ab a se lit aba ; ab b se lit abb."
assert est_palindrome("ab" * 60 + "c" + "ba" * 60) is True, "Un long palindrome de 241 lettres."
assert "::-1" not in _texte("est_palindrome") and _evite("est_palindrome", "replace", "reversed", "split", "join"), "Sans replace, split, join, reversed ni [::-1]."
assert _recursive("est_palindrome") and _sans_boucle("est_palindrome"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-2-4" label="2.4 [Facile] - Les plus grands carreaux" type="python">
<Enonce>
### Les plus grands carreaux

Pour carreler sans découpe une pièce de 360 cm sur 225 cm avec des carreaux carrés, le côté d'un carreau doit diviser à la fois 360 et 225. Les plus grands carreaux possibles ont donc pour côté le PGCD de ces deux nombres, 45 cm.

L'algorithme d'Euclide calcule le PGCD de deux entiers positifs ou nuls grâce à deux propriétés :

- $\text{pgcd}(a, 0) = a$ ;
- $\text{pgcd}(a, b) = \text{pgcd}(b, a \bmod b)$ quand $b > 0$.

Écrire la fonction récursive `pgcd(a, b)`, sans boucle et sans le module `math`.

```python
print(pgcd(360, 225))   # 45
print(pgcd(17, 5))      # 1
```

<PostIt>

- `a % b` : le reste de la division de `a` par `b`
- l'appel récursif reçoit `b` et `a % b`
- `pgcd(a, 0)` vaut `a`

</PostIt>

<Indices>
<Indice>

Pour 360 et 225 : pgcd(360, 225) = pgcd(225, 135) = pgcd(135, 90) = pgcd(90, 45) = pgcd(45, 0) = 45.

</Indice>
<Indice>

Le reste `a % b` est strictement plus petit que `b`. Le second argument diminue donc à chaque appel, et finit par valoir 0 : c'est le cas de base.

</Indice>
<Indice>

```text
FONCTION pgcd(a, b)
    SI b = 0 ALORS RENVOYER a
    RENVOYER pgcd(b, a mod b)
```

</Indice>
</Indices>

<Correction>

```python
def pgcd(a, b):
    if b == 0:
        return a
    return pgcd(b, a % b)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def pgcd(a, b):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
import math as _m
assert pgcd(360, 225) == 45, "pgcd(360, 225) vaut 45."
assert pgcd(17, 5) == 1, "17 et 5 n'ont pas d'autre diviseur commun que 1."
assert pgcd(225, 360) == 45, "L'ordre des arguments ne change pas le résultat."
assert pgcd(7, 0) == 7 and pgcd(0, 7) == 7, "pgcd(7, 0) et pgcd(0, 7) valent 7."
assert all(pgcd(a, b) == _m.gcd(a, b) for a in range(0, 60, 7) for b in range(1, 90, 11)), "Le PGCD est juste sur une centaine de couples."
assert pgcd(832040, 514229) == 1, "Deux grands nombres de la suite de Fibonacci."
assert _evite("pgcd", "gcd", "math") and "import math" not in PROGRAMME, "Calculer sans le module math."
assert _recursive("pgcd") and _sans_boucle("pgcd"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-3-1" label="3.1 [Moyen] - La puissance rapide" type="python">
<Enonce>
### La puissance rapide

La fonction `puissance` du Pas à pas calcule $x^n$ avec $n$ multiplications. Pour les puissances très élevées qu'utilise la cryptographie, c'est beaucoup trop. La **puissance rapide** divise l'exposant par deux à chaque appel :

- $x^0 = 1$ ;
- si $n$ est pair, $x^n = \left(x^{n/2}\right)^2$ ;
- si $n$ est impair, $x^n = x \times \left(x^{(n-1)/2}\right)^2$.

Écrire la fonction récursive `puissance_rapide(x, n)`, sans `**`, sans `pow` et sans boucle. Pour $n = 1000$, elle fait une douzaine d'appels au lieu de mille.

```python
print(puissance_rapide(2, 10))   # 1024
print(puissance_rapide(3, 5))    # 243
```

<PostIt>

- `n % 2 == 0` : `n` est pair
- `n // 2` : la moitié de `n`, arrondie en dessous, qui vaut aussi $(n-1)/2$ quand $n$ est impair
- `moitie = f(x, n // 2)` : un seul appel, gardé dans une variable
- `moitie * moitie` : le carré

</PostIt>

<Indices>
<Indice>

Que `n` soit pair ou impair, l'appel récursif est le même : `puissance_rapide(x, n // 2)`. Seule la multiplication qui suit change.

</Indice>
<Indice>

Écrire `puissance_rapide(x, n // 2) * puissance_rapide(x, n // 2)` donne le bon résultat, mais refait deux fois le même calcul à chaque niveau : le nombre d'appels redevient de l'ordre de $n$. Il faut garder le résultat de l'appel dans une variable.

</Indice>
<Indice>

```text
FONCTION puissance_rapide(x, n)
    SI n = 0 ALORS RENVOYER 1
    moitie ← puissance_rapide(x, n // 2)
    SI n est pair ALORS RENVOYER moitie × moitie
    RENVOYER x × moitie × moitie
```

</Indice>
</Indices>

<Correction>

```python
def puissance_rapide(x, n):
    if n == 0:
        return 1
    moitie = puissance_rapide(x, n // 2)
    if n % 2 == 0:
        return moitie * moitie
    return x * moitie * moitie
```

</Correction>
</Enonce>
<CodeDepart>

```python
def puissance_rapide(x, n):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
assert puissance_rapide(2, 10) == 1024, "2 puissance 10 vaut 1024."
assert puissance_rapide(3, 5) == 243, "3 puissance 5 vaut 243 : n est impair."
assert puissance_rapide(7, 0) == 1 and puissance_rapide(5, 1) == 5, "Puissances 0 et 1."
assert puissance_rapide(-3, 3) == -27, "(-3) puissance 3 vaut -27."
assert puissance_rapide(2, 100) == 2 ** 100 and puissance_rapide(3, 77) == 3 ** 77, "Grandes puissances : 2 puissance 100, 3 puissance 77."
assert _appels("puissance_rapide", 2, 1000) <= 12, "puissance_rapide(2, 1000) fait au plus 12 appels : un seul appel récursif par niveau."
assert _evite("puissance_rapide", "Pow", "pow"), "Calculer sans ** ni pow."
assert _recursive("puissance_rapide") and _sans_boucle("puissance_rapide"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-3-2" label="3.2 [Moyen] - Chercher dans un annuaire" type="python">
<Enonce>
### Chercher dans un annuaire

Un annuaire range les noms par ordre alphabétique. Pour y chercher un nom, on l'ouvre au milieu, puis on ne garde que la moitié qui peut contenir ce nom, et ainsi de suite : c'est la recherche dichotomique.

Écrire la fonction récursive `dichotomie(noms, cible, debut, fin)`. Elle cherche `cible` dans la liste triée `noms`, entre les indices `debut` et `fin` compris, et renvoie l'indice de `cible` si le nom est présent, ou `-1` sinon. Le premier appel porte sur toute la liste : `dichotomie(noms, cible, 0, len(noms) - 1)`.

La fonction n'utilise ni boucle, ni `in`, ni `index`, et ne découpe pas la liste : seules les bornes `debut` et `fin` changent d'un appel à l'autre. Découper la liste avec `noms[debut:fin]` recopierait à chaque appel une partie de l'annuaire.

```python
noms = ["Ada", "Alan", "Grace", "Linus", "Margaret"]
print(dichotomie(noms, "Grace", 0, 4))   # 2
print(dichotomie(noms, "Tim", 0, 4))     # -1
```

<PostIt>

- `milieu = (debut + fin) // 2`
- `"Ada" < "Alan"` : les chaînes se comparent dans l'ordre alphabétique
- `debut > fin` : il ne reste aucun nom à examiner
- deux appels récursifs sont écrits, un seul s'exécute

</PostIt>

<Indices>
<Indice>

Comparer `cible` à `noms[milieu]`. S'ils sont égaux, la réponse est `milieu`. Si `cible` est plus petit, le nom ne peut se trouver qu'à gauche, entre `debut` et `milieu - 1`. Sinon, il se trouve à droite, entre `milieu + 1` et `fin`.

</Indice>
<Indice>

Quand `debut` dépasse `fin`, la portion à examiner est vide : le nom est absent, et la fonction renvoie -1. Sans ce cas de base, la recherche d'un nom absent ne s'arrête pas.

</Indice>
<Indice>

```text
FONCTION dichotomie(noms, cible, debut, fin)
    SI debut > fin ALORS RENVOYER -1
    milieu ← (debut + fin) // 2
    SI noms[milieu] = cible ALORS RENVOYER milieu
    SI cible < noms[milieu] ALORS
        RENVOYER dichotomie(noms, cible, debut, milieu - 1)
    RENVOYER dichotomie(noms, cible, milieu + 1, fin)
```

</Indice>
</Indices>

<Correction>

```python
def dichotomie(noms, cible, debut, fin):
    if debut > fin:
        return -1
    milieu = (debut + fin) // 2
    if noms[milieu] == cible:
        return milieu
    if cible < noms[milieu]:
        return dichotomie(noms, cible, debut, milieu - 1)
    return dichotomie(noms, cible, milieu + 1, fin)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def dichotomie(noms, cible, debut, fin):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
noms = ["Ada", "Alan", "Grace", "Linus", "Margaret"]
assert dichotomie(noms, "Grace", 0, 4) == 2, "Grace est à l'indice 2."
assert dichotomie(noms, "Ada", 0, 4) == 0 and dichotomie(noms, "Margaret", 0, 4) == 4, "Le premier et le dernier nom."
assert dichotomie(noms, "Tim", 0, 4) == -1 and dichotomie(noms, "Aaron", 0, 4) == -1, "Des noms absents, après le dernier ou avant le premier."
assert dichotomie(noms, "Bob", 0, 4) == -1, "Un nom absent qui tomberait entre deux noms."
assert dichotomie([], "Ada", 0, -1) == -1, "Un annuaire vide : -1."
annuaire = ["nom" + str(i).zfill(4) for i in range(1000)]
assert all(dichotomie(annuaire, annuaire[i], 0, 999) == i for i in range(0, 1000, 37)), "Les noms d'un annuaire de 1000 noms sont retrouvés."
assert dichotomie(annuaire, "nom0500b", 0, 999) == -1, "Un nom absent d'un annuaire de 1000 noms."
assert _appels("dichotomie", annuaire, "zzz", 0, 999) <= 12, "Dans 1000 noms, une recherche fait au plus 12 appels : la portion examinée est coupée en deux à chaque appel."
assert _evite("dichotomie", "In", "NotIn", "index", "Slice"), "Chercher sans in, sans index, et sans découper la liste."
assert _recursive("dichotomie") and _sans_boucle("dichotomie"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-3-3" label="3.3 [Moyen] - Une liste de courses rangée par rayons" type="python">
<Enonce>
### Une liste de courses rangée par rayons

Une liste de courses est rangée par rayons, et certains rayons ont des sous-rayons. Elle est représentée par une liste dont chaque élément est soit un article, c'est-à-dire une chaîne, soit une autre liste du même genre :

```python
courses = ["pain", ["pommes", "poires", ["lait", "yaourts"]], "café", []]
```

Écrire la fonction `aplatir(liste)`, qui renvoie la liste de tous les articles, dans l'ordre où ils apparaissent, sans aucune liste imbriquée. La fonction est récursive et n'utilise pas de boucle. Elle ne modifie pas la liste reçue.

```python
print(aplatir(courses))   # ['pain', 'pommes', 'poires', 'lait', 'yaourts', 'café']
```

<PostIt>

- `type(x) == list` : vrai si `x` est une liste
- `[x] + liste` : `x` ajouté au début de la liste
- `liste1 + liste2` : les deux listes mises bout à bout
- aplatir une liste vide donne `[]`

</PostIt>

<Indices>
<Indice>

Le premier élément est soit un article, que l'on garde tel quel, soit une liste, qu'il faut elle-même aplatir. Dans les deux cas, le reste de la liste, `liste[1:]`, s'aplatit avec un appel récursif.

</Indice>
<Indice>

Un rayon peut être vide : `aplatir([])` renvoie `[]`, et c'est le cas de base. Quand le premier élément est une liste, il y a deux appels récursifs : un sur cet élément, un sur le reste.

</Indice>
<Indice>

```text
FONCTION aplatir(liste)
    SI liste est vide ALORS RENVOYER []
    premier ← liste[0]
    reste ← aplatir(liste privée de son premier élément)
    SI premier est une liste ALORS RENVOYER aplatir(premier) + reste
    RENVOYER [premier] + reste
```

</Indice>
</Indices>

<Correction>

```python
def aplatir(liste):
    if liste == []:
        return []
    premier = liste[0]
    reste = aplatir(liste[1:])
    if type(premier) == list:
        return aplatir(premier) + reste
    return [premier] + reste
```

</Correction>
</Enonce>
<CodeDepart>

```python
def aplatir(liste):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
courses = ["pain", ["pommes", "poires", ["lait", "yaourts"]], "café", []]
assert aplatir(courses) == ["pain", "pommes", "poires", "lait", "yaourts", "café"], "La liste de courses de l'énoncé."
assert courses == ["pain", ["pommes", "poires", ["lait", "yaourts"]], "café", []], "La liste reçue n'est pas modifiée."
assert aplatir([]) == [] and aplatir([[], [[]]]) == [], "Des rayons vides ne donnent aucun article."
assert aplatir(["sel", "riz"]) == ["sel", "riz"], "Une liste sans sous-rayon reste la même."
assert aplatir([[[["thé"]]], "miel"]) == ["thé", "miel"], "Un article rangé quatre niveaux plus bas."
assert aplatir([["a", ["b"]], ["c", ["d", ["e", "f"]]], "g"]) == ["a", "b", "c", "d", "e", "f", "g"], "L'ordre des articles est conservé."
assert aplatir([["x"]] * 100) == ["x"] * 100, "Cent rayons d'un article chacun."
assert _recursive("aplatir") and _sans_boucle("aplatir"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-3-4" label="3.4 [Moyen] - Le poids d'un dossier" type="python">
<Enonce>
### Le poids d'un dossier

Sur un disque, un dossier contient des fichiers et d'autres dossiers. Ici, un dossier est un dictionnaire : chaque clé est un nom, et la valeur associée est soit la taille d'un fichier en Ko, un entier, soit un autre dictionnaire, pour un sous-dossier.

```python
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}
```

Écrire la fonction `taille(dossier)`, qui renvoie la taille totale des fichiers du dossier, sous-dossiers compris. Une boucle `for` sur le contenu du dossier est autorisée. Les sous-dossiers, eux, sont traités par des appels récursifs.

```python
print(taille(documents))          # 58230
print(taille(documents["cours"]))  # 10
```

<PostIt>

- `for nom in dossier:` : parcourt les noms du dossier
- `dossier[nom]` : la valeur associée à ce nom
- `type(v) == dict` : vrai pour un sous-dossier
- un dossier vide pèse 0 Ko

</PostIt>

<Indices>
<Indice>

Parcourir le contenu du dossier en ajoutant à un total la taille de chaque fichier. Quand la valeur est un dictionnaire, on ajoute à la place `taille(valeur)`, qui donne le poids de ce sous-dossier.

</Indice>
<Indice>

Pas besoin d'écrire un cas de base séparé : un dossier sans sous-dossier ne fait aucun appel récursif, et sa boucle s'arrête d'elle-même.

</Indice>
<Indice>

```text
FONCTION taille(dossier)
    total ← 0
    POUR CHAQUE nom de dossier
        valeur ← dossier[nom]
        SI valeur est un dictionnaire ALORS total ← total + taille(valeur)
        SINON total ← total + valeur
    RENVOYER total
```

</Indice>
</Indices>

<Correction>

```python
def taille(dossier):
    total = 0
    for nom in dossier:
        valeur = dossier[nom]
        if type(valeur) == dict:
            total = total + taille(valeur)
        else:
            total = total + valeur
    return total
```

</Correction>
</Enonce>
<CodeDepart>

```python
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}



def taille(dossier):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}

assert taille(documents) == 58230, "Le dossier documents pèse 58230 Ko."
assert taille(documents["cours"]) == 10 and taille(documents["photos"]) == 58100, "Les dossiers cours et photos."
assert taille({}) == 0 and taille({"vide": {}, "aussi": {"rien": {}}}) == 0, "Des dossiers vides pèsent 0 Ko."
assert taille({"a.txt": 5}) == 5, "Un seul fichier."
profond = {"fin.txt": 1}
for i in range(60):
    profond = {"d" + str(i): profond, "f" + str(i) + ".txt": 2}
assert taille(profond) == 121, "Soixante dossiers emboîtés."
assert _recursive("taille"), "La fonction est récursive : elle s'appelle sur les sous-dossiers."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-4-1" label="4.1 [Difficile] - Retrouver un fichier" type="python">
<Enonce>
### Retrouver un fichier

Les dossiers sont représentés comme dans l'exercice « Le poids d'un dossier » :

```python
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}
```

Écrire la fonction `chemin(dossier, nom)`, qui cherche un fichier appelé `nom` dans `dossier` et dans ses sous-dossiers. Elle renvoie le chemin de ce fichier, c'est-à-dire les noms des dossiers traversés puis le nom du fichier, séparés par `/`. Si aucun fichier ne porte ce nom, elle renvoie `None`.

Un même nom de fichier n'apparaît qu'une fois. Un nom de dossier n'est pas un nom de fichier : `chemin(documents, "photos")` renvoie `None`.

```python
print(chemin(documents, "luge.mp4"))   # photos/2025/luge.mp4
print(chemin(documents, "cv.pdf"))     # cv.pdf
print(chemin(documents, "nsi"))        # None
```

<Indices>
<Indice>

Pour chaque entrée du dossier : si c'est un fichier qui porte le nom cherché, son chemin est simplement ce nom. Si c'est un sous-dossier, on y cherche le fichier avec un appel récursif.

</Indice>
<Indice>

Un appel récursif qui renvoie `None` ne termine pas la recherche : il faut passer aux entrées suivantes. Quand il renvoie un chemin, on le complète par devant avec le nom du sous-dossier suivi de `/`. Le `return None` final n'arrive qu'après avoir examiné toutes les entrées.

</Indice>
<Indice>

```text
FONCTION chemin(dossier, nom)
    POUR CHAQUE cle de dossier
        valeur ← dossier[cle]
        SI valeur est un dictionnaire ALORS
            trouve ← chemin(valeur, nom)
            SI trouve n'est pas None ALORS RENVOYER cle + "/" + trouve
        SINON SI cle = nom ALORS
            RENVOYER cle
    RENVOYER None
```

</Indice>
</Indices>

<Correction>

```python
def chemin(dossier, nom):
    for cle in dossier:
        valeur = dossier[cle]
        if type(valeur) == dict:
            trouve = chemin(valeur, nom)
            if trouve is not None:
                return cle + "/" + trouve
        elif cle == nom:
            return cle
    return None
```

</Correction>
</Enonce>
<CodeDepart>

```python
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}



def chemin(dossier, nom):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}

assert chemin(documents, "luge.mp4") == "photos/2025/luge.mp4", "luge.mp4 est dans photos/2025."
assert chemin(documents, "cv.pdf") == "cv.pdf", "cv.pdf est à la racine du dossier."
assert chemin(documents, "piles.py") == "cours/nsi/piles.py", "piles.py est dans cours/nsi."
assert chemin(documents, "plage.jpg") == "photos/plage.jpg", "plage.jpg est dans photos."
assert chemin(documents, "nsi") is None and chemin(documents, "photos") is None, "Un nom de dossier n'est pas un fichier : None."
assert chemin(documents, "absent.txt") is None and chemin({}, "a") is None, "Un fichier absent : None."
assert chemin({"a": {}, "b": {"x.txt": 1}}, "x.txt") == "b/x.txt", "Un sous-dossier vide ne termine pas la recherche."
profond = {"fin.txt": 1}
for i in range(39, -1, -1):
    profond = {"d" + str(i): profond}
assert chemin(profond, "fin.txt") == "/".join("d" + str(i) for i in range(40)) + "/fin.txt", "Un fichier rangé quarante dossiers plus bas."
assert _recursive("chemin"), "La fonction est récursive : elle s'appelle sur les sous-dossiers."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-4-2" label="4.2 [Difficile] - Les ordres de passage" type="python">
<Enonce>
### Les ordres de passage

Pour préparer un oral, il faut décider dans quel ordre passent les élèves. Écrire la fonction `ordres(eleves)`, qui reçoit une liste de prénoms tous différents et renvoie la liste de tous les ordres de passage possibles, chacun sous la forme d'une liste. Ces ordres peuvent être rangés dans n'importe quel ordre.

Il y a une seule façon de faire passer zéro élève : ne faire passer personne. `ordres([])` renvoie donc `[[]]`.

Une boucle est autorisée, mais la fonction est récursive et n'utilise pas le module `itertools`.

```python
print(ordres(["Ali", "Bea", "Cyd"]))
# [['Ali', 'Bea', 'Cyd'], ['Ali', 'Cyd', 'Bea'], ['Bea', 'Ali', 'Cyd'],
#  ['Bea', 'Cyd', 'Ali'], ['Cyd', 'Ali', 'Bea'], ['Cyd', 'Bea', 'Ali']]
```

<Indices>
<Indice>

Choisir d'abord qui passe en premier : chaque élève peut l'être. Une fois ce premier choisi, les suivants forment un ordre de passage des autres élèves, et l'appel récursif donne tous ces ordres.

</Indice>
<Indice>

`eleves[:i] + eleves[i + 1:]` est la liste privée de l'élève d'indice `i`. Pour chaque ordre `o` des autres élèves, `[eleves[i]] + o` est un ordre complet. Avec $n$ élèves, on obtient $n \times (n - 1) \times \dots \times 1$ ordres.

</Indice>
<Indice>

```text
FONCTION ordres(eleves)
    SI eleves est vide ALORS RENVOYER [[]]
    resultat ← []
    POUR i ALLANT DE 0 À longueur(eleves) - 1
        autres ← eleves privée de l'élément d'indice i
        POUR CHAQUE ordre o de ordres(autres)
            ajouter [eleves[i]] + o à resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
def ordres(eleves):
    if eleves == []:
        return [[]]
    resultat = []
    for i in range(len(eleves)):
        autres = eleves[:i] + eleves[i + 1:]
        for o in ordres(autres):
            resultat.append([eleves[i]] + o)
    return resultat
```

</Correction>
</Enonce>
<CodeDepart>

```python
def ordres(eleves):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
trois = ordres(["Ali", "Bea", "Cyd"])
assert sorted(trois) == [["Ali", "Bea", "Cyd"], ["Ali", "Cyd", "Bea"], ["Bea", "Ali", "Cyd"], ["Bea", "Cyd", "Ali"], ["Cyd", "Ali", "Bea"], ["Cyd", "Bea", "Ali"]], "Les six ordres de passage de trois élèves."
assert ordres([]) == [[]], "Zéro élève : une seule façon, [[]]."
assert ordres(["Zoé"]) == [["Zoé"]], "Un seul élève : un seul ordre."
cinq = ordres(["a", "b", "c", "d", "e"])
assert len(cinq) == 120 and len(set(tuple(o) for o in cinq)) == 120, "Cinq élèves : 120 ordres, tous différents."
assert all(sorted(o) == ["a", "b", "c", "d", "e"] for o in cinq), "Chaque ordre contient chaque élève une fois."
groupe = ["a", "b", "c"]
ordres(groupe)
assert groupe == ["a", "b", "c"], "La liste reçue n'est pas modifiée."
assert "itertools" not in PROGRAMME and _evite("ordres", "permutations"), "Sans le module itertools."
assert _recursive("ordres"), "La fonction est récursive."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-4-3" label="4.3 [Difficile] - Payer avec des pièces" type="python">
<Enonce>
### Payer avec des pièces

Un distributeur de tickets accepte les pièces de 1 €, 2 € et 5 €. Un ticket de 4 € peut se payer de trois façons : 1 + 1 + 1 + 1, 1 + 1 + 2 ou 2 + 2. Deux façons qui utilisent les mêmes pièces dans un ordre différent ne comptent que pour une.

Écrire la fonction `nb_facons(montant, pieces)`, qui renvoie le nombre de façons de payer `montant` avec les valeurs de la liste `pieces`, chacune disponible en autant d'exemplaires que nécessaire. La fonction est récursive et sans boucle.

```python
print(nb_facons(4, [1, 2, 5]))    # 3
print(nb_facons(10, [1, 2, 5]))   # 10
print(nb_facons(3, [2]))          # 0
```

<Indices>
<Indice>

Séparer les façons de payer en deux groupes, selon la première pièce de la liste : celles qui utilisent au moins une fois cette pièce, et celles qui ne l'utilisent pas du tout. Le résultat est la somme des deux.

</Indice>
<Indice>

Utiliser au moins une fois `pieces[0]` : il reste `montant - pieces[0]` à payer, avec les mêmes pièces. Ne pas l'utiliser : il reste le même montant, à payer avec `pieces[1:]`. Pour les cas de base, un montant de 0 se paie d'une seule façon, en ne donnant rien ; un montant négatif, ou un montant positif sans aucune pièce, de 0 façon.

</Indice>
<Indice>

```text
FONCTION nb_facons(montant, pieces)
    SI montant = 0 ALORS RENVOYER 1
    SI montant < 0 OU pieces est vide ALORS RENVOYER 0
    avec ← nb_facons(montant - pieces[0], pieces)
    sans ← nb_facons(montant, pieces privée de son premier élément)
    RENVOYER avec + sans
```

</Indice>
</Indices>

<Correction>

```python
def nb_facons(montant, pieces):
    if montant == 0:
        return 1
    if montant < 0 or pieces == []:
        return 0
    avec = nb_facons(montant - pieces[0], pieces)
    sans = nb_facons(montant, pieces[1:])
    return avec + sans
```

</Correction>
</Enonce>
<CodeDepart>

```python
def nb_facons(montant, pieces):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
def _attendu(montant, pieces):
    t = [1] + [0] * montant
    for p in pieces:
        for s in range(p, montant + 1):
            t[s] += t[s - p]
    return t[montant]
assert nb_facons(4, [1, 2, 5]) == 3, "4 € avec des pièces de 1, 2 et 5 € : 3 façons."
assert nb_facons(10, [1, 2, 5]) == 10, "10 € avec des pièces de 1, 2 et 5 € : 10 façons."
assert nb_facons(3, [2]) == 0 and nb_facons(7, [2, 4]) == 0, "Un montant impossible à payer : 0 façon."
assert nb_facons(0, [1, 2]) == 1 and nb_facons(0, []) == 1, "Un montant de 0 se paie d'une seule façon."
assert nb_facons(5, []) == 0, "Sans aucune pièce, 5 € ne se paient pas."
assert nb_facons(6, [5, 2, 1]) == nb_facons(6, [1, 2, 5]) == 5, "L'ordre des pièces dans la liste ne change pas le résultat."
assert all(nb_facons(m, [1, 2, 5, 10]) == _attendu(m, [1, 2, 5, 10]) for m in range(0, 40, 3)), "Des montants de 0 à 39 € avec des pièces de 1, 2, 5 et 10 €."
assert nb_facons(100, [10, 20, 50]) == 10, "100 € en billets de 10, 20 et 50 € : 10 façons."
assert _recursive("nb_facons") and _sans_boucle("nb_facons"), "La fonction est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-4-4" label="4.4 [Difficile] - Les garnitures d'une pizza" type="python">
<Enonce>
### Les garnitures d'une pizza

Une pizzeria propose une base tomate et une liste de garnitures. Chaque client choisit les garnitures qu'il veut, éventuellement aucune. Écrire la fonction `compositions(garnitures)`, qui renvoie la liste de toutes les compositions possibles. Chaque composition est une liste qui garde les garnitures dans l'ordre de la liste de départ. Les compositions peuvent être rangées dans n'importe quel ordre.

Une boucle ou une liste en compréhension est autorisée, mais la fonction est récursive et n'utilise pas le module `itertools`.

```python
print(compositions(["olives", "jambon", "chèvre"]))
# [[], ['chèvre'], ['jambon'], ['jambon', 'chèvre'], ['olives'],
#  ['olives', 'chèvre'], ['olives', 'jambon'], ['olives', 'jambon', 'chèvre']]
```

<Indices>
<Indice>

Les compositions se partagent en deux groupes : celles sans la première garniture, qui sont exactement les compositions du reste de la liste, et celles avec, qu'on obtient en ajoutant la première garniture au début de chacune des précédentes.

</Indice>
<Indice>

Faire un seul appel récursif, sur `garnitures[1:]`, et garder son résultat dans une variable : il sert deux fois. La liste vide a une seule composition, la pizza sans garniture : `compositions([])` vaut `[[]]`. Avec $n$ garnitures, on obtient $2^n$ compositions.

</Indice>
<Indice>

```text
FONCTION compositions(garnitures)
    SI garnitures est vide ALORS RENVOYER [[]]
    sans ← compositions(garnitures privée de son premier élément)
    avec ← [garnitures[0]] + c, pour chaque composition c de sans
    RENVOYER sans + avec
```

</Indice>
</Indices>

<Correction>

```python
def compositions(garnitures):
    if garnitures == []:
        return [[]]
    sans = compositions(garnitures[1:])
    avec = [[garnitures[0]] + c for c in sans]
    return sans + avec
```

</Correction>
</Enonce>
<CodeDepart>

```python
def compositions(garnitures):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
trois = compositions(["olives", "jambon", "chèvre"])
assert sorted(trois) == [[], ["chèvre"], ["jambon"], ["jambon", "chèvre"], ["olives"], ["olives", "chèvre"], ["olives", "jambon"], ["olives", "jambon", "chèvre"]], "Les huit compositions avec trois garnitures."
assert compositions([]) == [[]], "Sans garniture proposée : une seule composition, [[]]."
assert sorted(compositions(["thon"])) == [[], ["thon"]], "Une garniture : avec ou sans."
six = compositions(["a", "b", "c", "d", "e", "f"])
assert len(six) == 64 and len(set(tuple(c) for c in six)) == 64, "Six garnitures : 64 compositions, toutes différentes."
assert all(c == sorted(c) for c in six), "Chaque composition garde l'ordre de la liste de départ."
assert _appels("compositions", list("abcdefgh")) == 9, "Un seul appel récursif par niveau : 9 appels pour 8 garnitures."
assert "itertools" not in PROGRAMME and _evite("compositions", "combinations"), "Sans le module itertools."
assert _recursive("compositions"), "La fonction est récursive."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-5-1" label="5.1 [Expert] - Évaluer une formule" type="python">
<Enonce>
### Évaluer une formule

Un tableur range la formule `(3 + 4) * (10 - 2)` sous la forme d'une expression emboîtée : un nombre est une expression, et un triplet `(operateur, gauche, droite)` aussi, quand `gauche` et `droite` sont eux-mêmes des expressions. L'opérateur est l'un des textes `"+"`, `"-"` ou `"*"`.

```python
formule = ("*", ("+", 3, 4), ("-", 10, 2))
```

Écrire deux fonctions récursives, sans boucle et sans `eval` :

- `evaluer(expr)` renvoie la valeur de l'expression ;
- `ecrire(expr)` renvoie le texte de l'expression, avec des parenthèses autour de chaque opération et une espace de part et d'autre de chaque opérateur.

```python
print(evaluer(formule))   # 56
print(ecrire(formule))    # ((3 + 4) * (10 - 2))
print(ecrire(7))          # 7
```

<Indices>
<Indice>

Une expression qui n'est pas un triplet est un nombre : c'est le cas de base, qui renvoie le nombre lui-même, ou son texte avec `str`. Le test `type(expr) == tuple` fait la différence.

</Indice>
<Indice>

Pour un triplet, `op, gauche, droite = expr` sépare les trois parties. Les deux sous-expressions s'évaluent, ou s'écrivent, par deux appels récursifs, puis on combine les deux résultats selon l'opérateur.

</Indice>
<Indice>

```text
FONCTION evaluer(expr)
    SI expr n'est pas un triplet ALORS RENVOYER expr
    (op, gauche, droite) ← expr
    a ← evaluer(gauche) ; b ← evaluer(droite)
    SELON op : RENVOYER a + b, a - b ou a × b

FONCTION ecrire(expr)
    SI expr n'est pas un triplet ALORS RENVOYER le texte de expr
    (op, gauche, droite) ← expr
    RENVOYER "(" + ecrire(gauche) + " " + op + " " + ecrire(droite) + ")"
```

</Indice>
</Indices>

<Correction>

```python
def evaluer(expr):
    if type(expr) != tuple:
        return expr
    op, gauche, droite = expr
    a = evaluer(gauche)
    b = evaluer(droite)
    if op == "+":
        return a + b
    if op == "-":
        return a - b
    return a * b


def ecrire(expr):
    if type(expr) != tuple:
        return str(expr)
    op, gauche, droite = expr
    return "(" + ecrire(gauche) + " " + op + " " + ecrire(droite) + ")"
```

</Correction>
</Enonce>
<CodeDepart>

```python
formule = ("*", ("+", 3, 4), ("-", 10, 2))


def evaluer(expr):
    ...


def ecrire(expr):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
formule = ("*", ("+", 3, 4), ("-", 10, 2))
assert evaluer(formule) == 56, "(3 + 4) * (10 - 2) vaut 56."
assert evaluer(7) == 7 and evaluer(("-", 2, 9)) == -7, "Un nombre seul, et une soustraction."
assert evaluer(("-", ("-", 20, 5), 3)) == 12 and evaluer(("-", 20, ("-", 5, 3))) == 18, "La forme de l'expression décide de l'ordre des calculs."
assert ecrire(formule) == "((3 + 4) * (10 - 2))", "Texte de la formule de l'énoncé."
assert ecrire(7) == "7" and ecrire(("+", 1, 2)) == "(1 + 2)", "Un nombre seul, puis une opération simple."
assert ecrire(("*", 2, ("+", 1, ("-", 5, 4)))) == "(2 * (1 + (5 - 4)))", "Des opérations emboîtées à droite."
longue = 1
for i in range(2, 101):
    longue = ("+", longue, i)
assert evaluer(longue) == 5050 and ecrire(longue).count("(") == 99, "Une formule de 99 additions emboîtées."
assert not any(getattr(n, "id", None) == "eval" for n in ast.walk(ast.parse(PROGRAMME))), "Sans eval."
assert _recursive("evaluer") and _sans_boucle("evaluer"), "evaluer est récursive, sans boucle."
assert _recursive("ecrire") and _sans_boucle("ecrire"), "ecrire est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-5-2" label="5.2 [Expert] - Le pot de peinture" type="python">
<Enonce>
### Le pot de peinture

Dans un logiciel de dessin, l'outil « pot de peinture » colorie la case cliquée, puis toutes les cases de la même couleur qui lui sont reliées par un côté, de proche en proche. Une image est une liste de lignes, et chaque ligne une liste de couleurs d'une lettre :

```python
image = [
    ["B", "B", "N", "B"],
    ["B", "N", "B", "B"],
    ["B", "N", "B", "N"],
    ["N", "B", "B", "N"],
]
```

Écrire la fonction récursive `remplir(image, ligne, colonne, couleur)`. Elle modifie l'image : la case `image[ligne][colonne]` prend la couleur `couleur`, ainsi que toutes les cases de même couleur d'origine qui lui sont reliées par un côté. Deux cases qui ne se touchent que par un coin ne sont pas reliées. La fonction ne renvoie rien.

Après `remplir(image, 1, 2, "R")`, l'image vaut :

```python
[
    ["B", "B", "N", "R"],
    ["B", "N", "R", "R"],
    ["B", "N", "R", "N"],
    ["N", "R", "R", "N"],
]
```

<Indices>
<Indice>

Noter d'abord la couleur d'origine de la case, puis la remplacer par `couleur`. Ensuite, pour chacune des quatre cases voisines, faire un appel récursif si cette case est dans l'image et a encore la couleur d'origine.

</Indice>
<Indice>

Si la case a déjà la couleur demandée, la fonction ne doit rien faire. Sans ce cas, une case repeinte « de la même couleur » resterait de la couleur d'origine, et deux cases voisines s'appelleraient l'une l'autre sans fin.

</Indice>
<Indice>

```text
FONCTION remplir(image, ligne, colonne, couleur)
    ancienne ← image[ligne][colonne]
    SI ancienne = couleur ALORS RENVOYER
    image[ligne][colonne] ← couleur
    POUR CHAQUE voisine (l, c) parmi le haut, le bas, la gauche et la droite
        SI (l, c) est dans l'image ET image[l][c] = ancienne ALORS
            remplir(image, l, c, couleur)
```

</Indice>
</Indices>

<Correction>

```python
def remplir(image, ligne, colonne, couleur):
    ancienne = image[ligne][colonne]
    if ancienne == couleur:
        return
    image[ligne][colonne] = couleur
    for l, c in [(ligne - 1, colonne), (ligne + 1, colonne), (ligne, colonne - 1), (ligne, colonne + 1)]:
        if 0 <= l < len(image) and 0 <= c < len(image[0]) and image[l][c] == ancienne:
            remplir(image, l, c, couleur)
```

</Correction>
</Enonce>
<CodeDepart>

```python
image = [
    ["B", "B", "N", "B"],
    ["B", "N", "B", "B"],
    ["B", "N", "B", "N"],
    ["N", "B", "B", "N"],
]


def remplir(image, ligne, colonne, couleur):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
def _image():
    return [["B", "B", "N", "B"], ["B", "N", "B", "B"], ["B", "N", "B", "N"], ["N", "B", "B", "N"]]
im = _image()
r = remplir(im, 1, 2, "R")
assert im == [["B", "B", "N", "R"], ["B", "N", "R", "R"], ["B", "N", "R", "N"], ["N", "R", "R", "N"]], "L'exemple de l'énoncé."
assert r is None, "La fonction ne renvoie rien : elle modifie l'image."
im = _image()
remplir(im, 0, 0, "V")
assert im == [["V", "V", "N", "B"], ["V", "N", "B", "B"], ["V", "N", "B", "N"], ["N", "B", "B", "N"]], "Un remplissage depuis le coin en haut à gauche."
im = _image()
remplir(im, 3, 0, "J")
assert im[3][0] == "J" and im[2][1] == "N" and im[3][1] == "B", "Une case isolée : seule elle change, les coins ne relient pas."
im = _image()
remplir(im, 1, 2, "B")
assert im == _image(), "Repeindre avec la même couleur ne change rien."
grande = [["B"] * 15 for _ in range(15)]
remplir(grande, 7, 7, "R")
assert all(c == "R" for ligne in grande for c in ligne), "Une image 15 × 15 d'une seule couleur est entièrement repeinte."
spirale = [list("BNBBB"), list("BNBNB"), list("BNBNB"), list("BBBNB")]
remplir(spirale, 0, 0, "R")
assert spirale == [list("RNRRR"), list("RNRNR"), list("RNRNR"), list("RRRNR")], "Un couloir en zigzag est suivi jusqu'au bout."
assert _recursive("remplir"), "La fonction est récursive."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-5-3" label="5.3 [Expert] - Classer des copies" type="python">
<Enonce>
### Classer des copies

Pour classer un paquet de copies par note, on peut le couper en deux, classer chaque moitié, puis fusionner les deux paquets classés en prenant à chaque fois la copie la moins bien notée des deux dessus de paquet. C'est le **tri fusion**.

Écrire deux fonctions récursives, sans boucle, sans `sort` et sans `sorted` :

- `fusion(a, b)` reçoit deux listes de notes déjà triées dans l'ordre croissant, et renvoie une liste triée qui contient toutes les notes des deux ;
- `tri_fusion(notes)` renvoie une nouvelle liste qui contient les notes de `notes` dans l'ordre croissant, en coupant la liste en deux et en fusionnant les deux moitiés triées.

```python
print(fusion([4, 11, 15], [8, 9, 20]))     # [4, 8, 9, 11, 15, 20]
print(tri_fusion([12, 5, 17, 9, 5, 14]))   # [5, 5, 9, 12, 14, 17]
```

<Indices>
<Indice>

Dans `fusion`, si l'une des deux listes est vide, la réponse est l'autre. Sinon, la plus petite des deux premières notes vient en tête du résultat, suivie de la fusion de ce qui reste.

</Indice>
<Indice>

Dans `tri_fusion`, une liste de 0 ou 1 note est déjà triée : c'est le cas de base. Sinon, `notes[:m]` et `notes[m:]`, avec `m = len(notes) // 2`, sont les deux moitiés, que l'on trie par deux appels récursifs avant de les fusionner.

</Indice>
<Indice>

```text
FONCTION fusion(a, b)
    SI a est vide ALORS RENVOYER b
    SI b est vide ALORS RENVOYER a
    SI a[0] ≤ b[0] ALORS RENVOYER [a[0]] + fusion(a[1:], b)
    RENVOYER [b[0]] + fusion(a, b[1:])

FONCTION tri_fusion(notes)
    SI longueur(notes) ≤ 1 ALORS RENVOYER une copie de notes
    m ← longueur(notes) // 2
    RENVOYER fusion(tri_fusion(notes[:m]), tri_fusion(notes[m:]))
```

</Indice>
</Indices>

<Correction>

```python
def fusion(a, b):
    if a == []:
        return b
    if b == []:
        return a
    if a[0] <= b[0]:
        return [a[0]] + fusion(a[1:], b)
    return [b[0]] + fusion(a, b[1:])


def tri_fusion(notes):
    if len(notes) <= 1:
        return notes[:]
    m = len(notes) // 2
    return fusion(tri_fusion(notes[:m]), tri_fusion(notes[m:]))
```

</Correction>
</Enonce>
<CodeDepart>

```python
def fusion(a, b):
    ...


def tri_fusion(notes):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
import random as _r
assert fusion([4, 11, 15], [8, 9, 20]) == [4, 8, 9, 11, 15, 20], "Fusion de [4, 11, 15] et [8, 9, 20]."
assert fusion([], [3, 7]) == [3, 7] and fusion([3, 7], []) == [3, 7] and fusion([], []) == [], "Fusion avec une liste vide."
assert fusion([5, 5], [5]) == [5, 5, 5] and fusion([1, 2], [3, 4]) == [1, 2, 3, 4], "Notes égales, et listes déjà dans l'ordre."
assert tri_fusion([12, 5, 17, 9, 5, 14]) == [5, 5, 9, 12, 14, 17], "Le paquet de l'énoncé."
assert tri_fusion([]) == [] and tri_fusion([10]) == [10], "Zéro ou une copie."
_r.seed(7)
paquets = [[_r.randint(0, 20) for _ in range(_r.randint(2, 150))] for _ in range(12)]
assert all(tri_fusion(p) == sorted(p) for p in paquets), "Douze paquets de taille et de notes aléatoires."
copie = [3, 1, 2]
trie = tri_fusion(copie)
assert copie == [3, 1, 2] and trie == [1, 2, 3], "tri_fusion renvoie une nouvelle liste et ne modifie pas celle qu'elle reçoit."
assert _evite("fusion", "sort", "sorted") and _evite("tri_fusion", "sort", "sorted"), "Trier sans sort ni sorted."
assert _recursive("fusion") and _sans_boucle("fusion"), "fusion est récursive, sans boucle."
assert _recursive("tri_fusion") and _sans_boucle("tri_fusion") and "fusion(" in _texte("tri_fusion"), "tri_fusion est récursive, sans boucle, et utilise fusion."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-5-4" label="5.4 [Expert] - Remplir une clé USB" type="python">
<Enonce>
### Remplir une clé USB

Une clé USB a une capacité donnée, en Mo, et une liste de vidéos à copier, chacune d'une taille connue. Toutes ne rentrent pas : il faut choisir celles qui remplissent la clé au mieux, sans dépasser sa capacité.

Écrire deux fonctions récursives, sans boucle et sans le module `itertools` :

- `meilleur_remplissage(tailles, capacite)` renvoie le plus grand total de tailles qu'on peut obtenir sans dépasser `capacite`, chaque vidéo étant copiée au plus une fois ;
- `selection(tailles, capacite)` renvoie une liste de tailles prises dans `tailles`, chacune au plus une fois, dont le total vaut ce meilleur remplissage. S'il y a plusieurs choix possibles, un seul suffit.

```python
videos = [700, 450, 1300, 300, 900]
print(meilleur_remplissage(videos, 2000))   # 2000
print(selection(videos, 2000))              # [700, 1300], ou un autre choix de total 2000
```

<Indices>
<Indice>

Pour la première vidéo, deux choix : ne pas la copier, et chercher le meilleur remplissage des autres vidéos avec la même capacité ; ou la copier, si elle rentre, et chercher le meilleur remplissage des autres avec la capacité diminuée de sa taille. La réponse est le meilleur des deux.

</Indice>
<Indice>

`selection` suit le même raisonnement, mais renvoie des listes au lieu de totaux : la liste sans la première vidéo, ou `[tailles[0]]` suivie de la sélection faite avec la capacité restante. On garde celle dont le total est le plus grand. Sans vidéo, la sélection est vide.

</Indice>
<Indice>

```text
FONCTION meilleur_remplissage(tailles, capacite)
    SI tailles est vide ALORS RENVOYER 0
    reste ← tailles privée de son premier élément
    sans ← meilleur_remplissage(reste, capacite)
    SI tailles[0] > capacite ALORS RENVOYER sans
    avec ← tailles[0] + meilleur_remplissage(reste, capacite - tailles[0])
    RENVOYER le plus grand de sans et avec

FONCTION selection(tailles, capacite)
    même structure, avec des listes :
    sans ← selection(reste, capacite)
    avec ← [tailles[0]] + selection(reste, capacite - tailles[0])
    RENVOYER celle des deux listes dont la somme est la plus grande
```

</Indice>
</Indices>

<Correction>

```python
def meilleur_remplissage(tailles, capacite):
    if tailles == []:
        return 0
    reste = tailles[1:]
    sans = meilleur_remplissage(reste, capacite)
    if tailles[0] > capacite:
        return sans
    avec = tailles[0] + meilleur_remplissage(reste, capacite - tailles[0])
    return max(sans, avec)


def selection(tailles, capacite):
    if tailles == []:
        return []
    reste = tailles[1:]
    sans = selection(reste, capacite)
    if tailles[0] > capacite:
        return sans
    avec = [tailles[0]] + selection(reste, capacite - tailles[0])
    if sum(avec) > sum(sans):
        return avec
    return sans
```

</Correction>
</Enonce>
<CodeDepart>

```python
def meilleur_remplissage(tailles, capacite):
    ...


def selection(tailles, capacite):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
def _valide(choix, tailles, capacite):
    reste = list(tailles)
    for t in choix:
        if t not in reste:
            return False
        reste.remove(t)
    return sum(choix) <= capacite
videos = [700, 450, 1300, 300, 900]
assert meilleur_remplissage(videos, 2000) == 2000, "700 + 1300 remplit exactement 2000 Mo."
assert meilleur_remplissage(videos, 1000) == 1000 and meilleur_remplissage(videos, 1100) == 1000, "Capacités de 1000 et 1100 Mo : 700 + 300 au mieux."
assert meilleur_remplissage(videos, 100) == 0 and meilleur_remplissage([], 500) == 0, "Rien ne rentre, ou aucune vidéo : 0."
assert meilleur_remplissage(videos, 10000) == 3650, "Une grande clé : toutes les vidéos rentrent."
assert meilleur_remplissage([6, 5, 5], 10) == 10, "Prendre la plus grosse vidéo d'abord n'est pas toujours le meilleur choix."
s = selection(videos, 2000)
assert _valide(s, videos, 2000) and sum(s) == 2000, "selection(videos, 2000) : un choix valide de total 2000."
s = selection([6, 5, 5], 10)
assert sorted(s) == [5, 5], "selection([6, 5, 5], 10) choisit les deux vidéos de 5 Mo."
assert selection(videos, 100) == [] and selection([], 50) == [], "Aucune vidéo ne rentre : sélection vide."
gros = [37, 52, 18, 64, 29, 45, 71, 23, 56, 12, 48, 33, 60, 27]
assert meilleur_remplissage(gros, 300) == 300 and _valide(selection(gros, 300), gros, 300) and sum(selection(gros, 299)) == 299, "Quatorze vidéos, capacités de 300 et 299 Mo."
assert "itertools" not in PROGRAMME, "Sans le module itertools."
assert _recursive("meilleur_remplissage") and _sans_boucle("meilleur_remplissage"), "meilleur_remplissage est récursive, sans boucle."
assert _recursive("selection") and _sans_boucle("selection"), "selection est récursive, sans boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-6-1" label="6.1 [Mini-projet] - L'inventaire d'un disque" type="python">
<Enonce>
### L'inventaire d'un disque

**Contexte.** Avant de libérer de la place sur un disque, un petit programme en fait l'inventaire : combien de fichiers il contient, où se trouvent les plus gros, quels dossiers sont vides, et à quoi ressemble l'arborescence. Chaque dossier pouvant contenir d'autres dossiers, toutes ces questions se traitent par des fonctions récursives qui s'appellent sur les sous-dossiers.

**Les données** : un dossier est un dictionnaire. Chaque clé est un nom, et la valeur associée est soit la taille d'un fichier en Ko, un entier, soit un autre dictionnaire, pour un sous-dossier. Le chemin d'un fichier est formé des noms des dossiers traversés depuis le dossier de départ, puis du nom du fichier, séparés par `/`.

```python
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}
```

**Les fonctions du programme**
- `nombre_fichiers(dossier)` : renvoie le nombre de fichiers du dossier, sous-dossiers compris. Pour `documents`, elle renvoie 6.
- `taille(dossier)` : renvoie la taille totale des fichiers, en Ko. Pour `documents`, elle renvoie 58230.
- `profondeur(dossier)` : renvoie le nombre de niveaux de dossiers. Un dossier sans sous-dossier a une profondeur de 1. Pour `documents`, elle renvoie 3 : `documents`, puis `photos`, puis `2025`.
- `fichiers(dossier)` : renvoie la liste des chemins de tous les fichiers, dans l'ordre du dictionnaire. Pour `documents`, elle commence par `["cv.pdf", "photos/plage.jpg", "photos/2025/neige.jpg", …]`.
- `par_extension(dossier, extension)` : renvoie la liste des chemins des fichiers dont le nom se termine par `extension`, par exemple `".py"`, dans le même ordre.
- `plus_gros(dossier)` : renvoie le couple `(chemin, taille)` du plus gros fichier, ou `None` si le dossier ne contient aucun fichier. En cas d'égalité, le premier rencontré l'emporte. Pour `documents`, elle renvoie `("photos/2025/luge.mp4", 54000)`.
- `dossiers_vides(dossier)` : renvoie la liste des chemins des sous-dossiers qui ne contiennent rien du tout. Pour `documents`, elle renvoie `["cours/maths"]`.
- `arbre(dossier, niveau)` : renvoie la liste des lignes qui affichent l'arborescence. Chaque ligne commence par 4 espaces par niveau. Un dossier s'écrit avec son nom suivi de `/`, puis son contenu un niveau plus loin. Un fichier s'écrit `nom (taille Ko)`. Le premier appel se fait avec `niveau` égal à 0. Pour `documents` :

```text
cv.pdf (120 Ko)
photos/
    plage.jpg (2300 Ko)
    2025/
        neige.jpg (1800 Ko)
        luge.mp4 (54000 Ko)
cours/
    nsi/
        recursivite.py (4 Ko)
        piles.py (6 Ko)
    maths/
```

Contraintes : `nombre_fichiers`, `taille`, `profondeur`, `fichiers`, `dossiers_vides` et `arbre` sont récursives. Une boucle `for` sur le contenu d'un dossier est autorisée.

<Indices>
<Indice>

Toutes les fonctions ont la même forme : une boucle sur les noms du dossier, un traitement direct pour un fichier, et un appel récursif pour un sous-dossier, dont on récupère le résultat. Un dossier vide n'entre jamais dans la boucle, ce qui sert de cas de base.

</Indice>
<Indice>

Dans `fichiers`, l'appel récursif sur un sous-dossier renvoie des chemins qui partent de ce sous-dossier : `["neige.jpg", "luge.mp4"]` pour `2025`. Il reste à les préfixer par le nom du sous-dossier et `/`. `dossiers_vides` suit la même idée, en ajoutant le nom d'un sous-dossier vide à la liste.

</Indice>
<Indice>

`profondeur` garde le plus grand résultat des appels récursifs sur les sous-dossiers, et y ajoute 1. Dans `arbre`, l'appel récursif se fait avec `niveau + 1`, et ses lignes s'ajoutent juste après celle du dossier.

</Indice>
<Indice>

```text
(cœur du programme : construire les chemins)
FONCTION fichiers(dossier)
    chemins ← []
    POUR CHAQUE nom de dossier
        SI dossier[nom] est un dictionnaire ALORS
            POUR CHAQUE chemin c de fichiers(dossier[nom])
                ajouter nom + "/" + c à chemins
        SINON
            ajouter nom à chemins
    RENVOYER chemins
```

</Indice>
</Indices>

<Correction>

```python
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}



def nombre_fichiers(dossier):
    n = 0
    for nom in dossier:
        if type(dossier[nom]) == dict:
            n = n + nombre_fichiers(dossier[nom])
        else:
            n = n + 1
    return n


def taille(dossier):
    total = 0
    for nom in dossier:
        if type(dossier[nom]) == dict:
            total = total + taille(dossier[nom])
        else:
            total = total + dossier[nom]
    return total


def profondeur(dossier):
    plus_profond = 0
    for nom in dossier:
        if type(dossier[nom]) == dict:
            p = profondeur(dossier[nom])
            if p > plus_profond:
                plus_profond = p
    return 1 + plus_profond


def fichiers(dossier):
    chemins = []
    for nom in dossier:
        if type(dossier[nom]) == dict:
            for c in fichiers(dossier[nom]):
                chemins.append(nom + "/" + c)
        else:
            chemins.append(nom)
    return chemins


def par_extension(dossier, extension):
    return [c for c in fichiers(dossier) if c.endswith(extension)]


def plus_gros(dossier):
    meilleur = None
    for nom in dossier:
        valeur = dossier[nom]
        if type(valeur) == dict:
            candidat = plus_gros(valeur)
            if candidat is not None:
                candidat = (nom + "/" + candidat[0], candidat[1])
        else:
            candidat = (nom, valeur)
        if candidat is not None and (meilleur is None or candidat[1] > meilleur[1]):
            meilleur = candidat
    return meilleur


def dossiers_vides(dossier):
    vides = []
    for nom in dossier:
        if type(dossier[nom]) == dict:
            if dossier[nom] == {}:
                vides.append(nom)
            for c in dossiers_vides(dossier[nom]):
                vides.append(nom + "/" + c)
    return vides


def arbre(dossier, niveau):
    lignes = []
    marge = "    " * niveau
    for nom in dossier:
        valeur = dossier[nom]
        if type(valeur) == dict:
            lignes.append(marge + nom + "/")
            lignes = lignes + arbre(valeur, niveau + 1)
        else:
            lignes.append(marge + nom + " (" + str(valeur) + " Ko)")
    return lignes
```

</Correction>
</Enonce>
<CodeDepart>

```python
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}



def nombre_fichiers(dossier):
    ...


def taille(dossier):
    ...


def profondeur(dossier):
    ...


def fichiers(dossier):
    ...


def par_extension(dossier, extension):
    ...


def plus_gros(dossier):
    ...


def dossiers_vides(dossier):
    ...


def arbre(dossier, niveau):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
documents = {
    "cv.pdf": 120,
    "photos": {
        "plage.jpg": 2300,
        "2025": {"neige.jpg": 1800, "luge.mp4": 54000},
    },
    "cours": {
        "nsi": {"recursivite.py": 4, "piles.py": 6},
        "maths": {},
    },
}

disque = {"a.txt": 3, "b": {"c.py": 9, "d": {}, "e": {"f.py": 9, "g": {"h.txt": 1}}}, "vide": {}}
assert nombre_fichiers(documents) == 6 and nombre_fichiers(disque) == 4 and nombre_fichiers({}) == 0, "Nombre de fichiers."
assert taille(documents) == 58230 and taille(disque) == 22 and taille({"x": {}}) == 0, "Taille totale."
assert profondeur(documents) == 3 and profondeur(disque) == 4 and profondeur({}) == 1 and profondeur({"a.txt": 1}) == 1, "Profondeur : un dossier sans sous-dossier compte 1 niveau."
assert fichiers(documents) == ["cv.pdf", "photos/plage.jpg", "photos/2025/neige.jpg", "photos/2025/luge.mp4", "cours/nsi/recursivite.py", "cours/nsi/piles.py"], "Les chemins des fichiers de documents."
assert fichiers(disque) == ["a.txt", "b/c.py", "b/e/f.py", "b/e/g/h.txt"] and fichiers({}) == [], "Les chemins des fichiers d'un autre disque."
assert par_extension(documents, ".py") == ["cours/nsi/recursivite.py", "cours/nsi/piles.py"] and par_extension(disque, ".txt") == ["a.txt", "b/e/g/h.txt"], "Recherche par extension."
assert par_extension(documents, ".doc") == [], "Aucun fichier avec cette extension."
assert plus_gros(documents) == ("photos/2025/luge.mp4", 54000), "Le plus gros fichier de documents."
assert plus_gros(disque) == ("b/c.py", 9), "En cas d'égalité, le premier fichier rencontré."
assert plus_gros({}) is None and plus_gros({"x": {"y": {}}}) is None, "Aucun fichier : None."
assert dossiers_vides(documents) == ["cours/maths"] and dossiers_vides(disque) == ["b/d", "vide"], "Les dossiers vides."
assert arbre(documents, 0) == ["cv.pdf (120 Ko)", "photos/", "    plage.jpg (2300 Ko)", "    2025/", "        neige.jpg (1800 Ko)", "        luge.mp4 (54000 Ko)", "cours/", "    nsi/", "        recursivite.py (4 Ko)", "        piles.py (6 Ko)", "    maths/"], "L'arborescence de documents."
assert arbre({"x": {"y.txt": 2}}, 2) == ["        x/", "            y.txt (2 Ko)"], "Le paramètre niveau décale toutes les lignes."
for _nom in ["nombre_fichiers", "taille", "profondeur", "fichiers", "dossiers_vides", "arbre"]:
    assert _recursive(_nom), _nom + " est récursive."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-rec-6-2" label="6.2 [Mini-projet] - Un organigramme" type="python">
<Enonce>
### Un organigramme

**Contexte.** Le service des ressources humaines d'une entreprise tient son organigramme à jour : qui dirige qui, combien de personnes compte chaque équipe, à qui s'adresser quand deux salariés ont besoin d'un arbitrage. L'organigramme a la forme d'un arbre, et chaque question se résout en interrogeant récursivement les équipes.

**Les données** : une personne est un dictionnaire avec trois clés : `"nom"`, `"poste"` et `"equipe"`, la liste des personnes qu'elle dirige directement, vide pour quelqu'un qui ne dirige personne. Les noms sont tous différents.

```python
entreprise = {"nom": "Inès", "poste": "direction", "equipe": [
    {"nom": "Marc", "poste": "technique", "equipe": [
        {"nom": "Léa", "poste": "développement", "equipe": []},
        {"nom": "Omar", "poste": "réseau", "equipe": [
            {"nom": "Yann", "poste": "support", "equipe": []},
        ]},
    ]},
    {"nom": "Sofia", "poste": "commercial", "equipe": [
        {"nom": "Paul", "poste": "vente", "equipe": []},
        {"nom": "Nina", "poste": "vente", "equipe": []},
        {"nom": "Eva", "poste": "vente", "equipe": []},
        {"nom": "Hugo", "poste": "marketing", "equipe": []},
    ]},
    {"nom": "Chloé", "poste": "comptabilité", "equipe": []},
]}
```

**Les fonctions du programme** (chacune reçoit en premier paramètre une personne, et travaille sur l'organigramme qu'elle dirige)
- `effectif(personne)` : renvoie le nombre de personnes de l'organigramme, cette personne comprise. Pour `entreprise`, elle renvoie 11.
- `niveaux(personne)` : renvoie le nombre de niveaux hiérarchiques. Une personne qui ne dirige personne forme un seul niveau. Pour `entreprise`, elle renvoie 4 : Inès, Marc, Omar, Yann.
- `noms(personne)` : renvoie la liste des noms, la personne d'abord, puis l'organigramme de chaque membre de son équipe, dans l'ordre de la liste `equipe`. Pour `entreprise` : `["Inès", "Marc", "Léa", "Omar", "Yann", "Sofia", …, "Chloé"]`.
- `chercher(personne, nom)` : renvoie le dictionnaire de la personne qui porte ce nom, ou `None` si elle n'est pas dans l'organigramme.
- `hierarchie(personne, nom)` : renvoie la liste des noms, du sommet de l'organigramme jusqu'à la personne cherchée comprise, ou `[]` si elle est absente. Pour Yann : `["Inès", "Marc", "Omar", "Yann"]`.
- `superieur_commun(personne, nom1, nom2)` : renvoie le nom de la personne la plus basse de l'organigramme qui dirige les deux, directement ou non. Une personne compte comme sa propre supérieure : le supérieur commun d'Omar et de Yann est Omar. Les deux noms sont présents.
- `managers(personne)` : renvoie la liste des noms des personnes qui dirigent au moins quelqu'un, dans l'ordre de `noms`.
- `plus_grande_equipe(personne)` : renvoie le nom de la personne qui dirige directement le plus de monde. En cas d'égalité, la première dans l'ordre de `noms` l'emporte. Pour `entreprise`, elle renvoie `"Sofia"`.

Contraintes : `effectif`, `niveaux`, `noms`, `chercher`, `hierarchie` et `managers` sont récursives. Une boucle `for` sur une équipe est autorisée.

<Indices>
<Indice>

Chaque fonction récursive part de la personne reçue et fait un appel par membre de son équipe. Une personne dont l'équipe est vide ne fait aucun appel : la boucle sert de cas de base. Par exemple, `effectif` vaut 1 plus la somme des effectifs des membres de l'équipe.

</Indice>
<Indice>

`chercher` et `hierarchie` s'arrêtent dès qu'un appel récursif a trouvé la personne : un appel qui renvoie `None`, ou `[]`, ne termine pas la recherche, il faut essayer les membres suivants. Dans `hierarchie`, une liste trouvée dans l'équipe se complète par devant avec le nom de la personne courante.

</Indice>
<Indice>

`superieur_commun` n'a pas besoin d'être récursive : les deux hiérarchies commencent de la même façon, et le supérieur commun est le dernier nom qu'elles partagent avant de se séparer. `plus_grande_equipe` peut parcourir la liste donnée par `noms` et utiliser `chercher`.

</Indice>
<Indice>

```text
(cœur du programme : la hiérarchie jusqu'à une personne)
FONCTION hierarchie(personne, nom)
    SI personne["nom"] = nom ALORS RENVOYER [nom]
    POUR CHAQUE membre de personne["equipe"]
        chemin ← hierarchie(membre, nom)
        SI chemin n'est pas vide ALORS RENVOYER [personne["nom"]] + chemin
    RENVOYER []
```

</Indice>
</Indices>

<Correction>

```python
entreprise = {"nom": "Inès", "poste": "direction", "equipe": [
    {"nom": "Marc", "poste": "technique", "equipe": [
        {"nom": "Léa", "poste": "développement", "equipe": []},
        {"nom": "Omar", "poste": "réseau", "equipe": [
            {"nom": "Yann", "poste": "support", "equipe": []},
        ]},
    ]},
    {"nom": "Sofia", "poste": "commercial", "equipe": [
        {"nom": "Paul", "poste": "vente", "equipe": []},
        {"nom": "Nina", "poste": "vente", "equipe": []},
        {"nom": "Eva", "poste": "vente", "equipe": []},
        {"nom": "Hugo", "poste": "marketing", "equipe": []},
    ]},
    {"nom": "Chloé", "poste": "comptabilité", "equipe": []},
]}



def effectif(personne):
    n = 1
    for membre in personne["equipe"]:
        n = n + effectif(membre)
    return n


def niveaux(personne):
    plus_bas = 0
    for membre in personne["equipe"]:
        n = niveaux(membre)
        if n > plus_bas:
            plus_bas = n
    return 1 + plus_bas


def noms(personne):
    liste = [personne["nom"]]
    for membre in personne["equipe"]:
        liste = liste + noms(membre)
    return liste


def chercher(personne, nom):
    if personne["nom"] == nom:
        return personne
    for membre in personne["equipe"]:
        trouve = chercher(membre, nom)
        if trouve is not None:
            return trouve
    return None


def hierarchie(personne, nom):
    if personne["nom"] == nom:
        return [nom]
    for membre in personne["equipe"]:
        chemin = hierarchie(membre, nom)
        if chemin != []:
            return [personne["nom"]] + chemin
    return []


def superieur_commun(personne, nom1, nom2):
    h1 = hierarchie(personne, nom1)
    h2 = hierarchie(personne, nom2)
    commun = None
    for i in range(min(len(h1), len(h2))):
        if h1[i] == h2[i]:
            commun = h1[i]
    return commun


def managers(personne):
    liste = []
    if personne["equipe"] != []:
        liste.append(personne["nom"])
    for membre in personne["equipe"]:
        liste = liste + managers(membre)
    return liste


def plus_grande_equipe(personne):
    meilleur = None
    for nom in noms(personne):
        taille = len(chercher(personne, nom)["equipe"])
        if meilleur is None or taille > meilleur[1]:
            meilleur = (nom, taille)
    return meilleur[0]
```

</Correction>
</Enonce>
<CodeDepart>

```python
entreprise = {"nom": "Inès", "poste": "direction", "equipe": [
    {"nom": "Marc", "poste": "technique", "equipe": [
        {"nom": "Léa", "poste": "développement", "equipe": []},
        {"nom": "Omar", "poste": "réseau", "equipe": [
            {"nom": "Yann", "poste": "support", "equipe": []},
        ]},
    ]},
    {"nom": "Sofia", "poste": "commercial", "equipe": [
        {"nom": "Paul", "poste": "vente", "equipe": []},
        {"nom": "Nina", "poste": "vente", "equipe": []},
        {"nom": "Eva", "poste": "vente", "equipe": []},
        {"nom": "Hugo", "poste": "marketing", "equipe": []},
    ]},
    {"nom": "Chloé", "poste": "comptabilité", "equipe": []},
]}



def effectif(personne):
    ...


def niveaux(personne):
    ...


def noms(personne):
    ...


def chercher(personne, nom):
    ...


def hierarchie(personne, nom):
    ...


def superieur_commun(personne, nom1, nom2):
    ...


def managers(personne):
    ...


def plus_grande_equipe(personne):
    ...
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) for n in ast.walk(f))
def _evite(nom, *interdits):
    f = _fonction(nom)
    return f is not None and not any(getattr(n, "id", None) in interdits or getattr(n, "attr", None) in interdits or type(n).__name__ in interdits for n in ast.walk(f))
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _appels(nom, *arguments):
    vraie = globals()[nom]
    compte = [1]
    def espion(*a):
        compte[0] += 1
        return vraie(*a)
    globals()[nom] = espion
    try:
        vraie(*arguments)
    finally:
        globals()[nom] = vraie
    return compte[0]
entreprise = {"nom": "Inès", "poste": "direction", "equipe": [
    {"nom": "Marc", "poste": "technique", "equipe": [
        {"nom": "Léa", "poste": "développement", "equipe": []},
        {"nom": "Omar", "poste": "réseau", "equipe": [
            {"nom": "Yann", "poste": "support", "equipe": []},
        ]},
    ]},
    {"nom": "Sofia", "poste": "commercial", "equipe": [
        {"nom": "Paul", "poste": "vente", "equipe": []},
        {"nom": "Nina", "poste": "vente", "equipe": []},
        {"nom": "Eva", "poste": "vente", "equipe": []},
        {"nom": "Hugo", "poste": "marketing", "equipe": []},
    ]},
    {"nom": "Chloé", "poste": "comptabilité", "equipe": []},
]}

seul = {"nom": "Max", "poste": "artisan", "equipe": []}
chaine = {"nom": "n0", "poste": "p", "equipe": []}
for i in range(1, 40):
    chaine = {"nom": "n" + str(i), "poste": "p", "equipe": [chaine]}
assert effectif(entreprise) == 11 and effectif(seul) == 1 and effectif(entreprise["equipe"][0]) == 4, "Effectif de l'entreprise, d'une personne seule, de l'équipe de Marc."
assert niveaux(entreprise) == 4 and niveaux(seul) == 1 and niveaux(chaine) == 40, "Nombre de niveaux hiérarchiques."
assert noms(entreprise) == ["Inès", "Marc", "Léa", "Omar", "Yann", "Sofia", "Paul", "Nina", "Eva", "Hugo", "Chloé"], "Les noms, dans l'ordre de l'organigramme."
assert noms(seul) == ["Max"], "Une personne seule."
assert chercher(entreprise, "Omar") is entreprise["equipe"][0]["equipe"][1], "chercher renvoie le dictionnaire d'Omar."
assert chercher(entreprise, "Inès") is entreprise and chercher(entreprise, "Zoé") is None, "La personne de départ, puis une personne absente."
assert hierarchie(entreprise, "Yann") == ["Inès", "Marc", "Omar", "Yann"] and hierarchie(entreprise, "Chloé") == ["Inès", "Chloé"], "Hiérarchies de Yann et de Chloé."
assert hierarchie(entreprise, "Inès") == ["Inès"] and hierarchie(entreprise, "Zoé") == [], "La personne de départ, puis une personne absente."
assert superieur_commun(entreprise, "Léa", "Yann") == "Marc" and superieur_commun(entreprise, "Yann", "Paul") == "Inès", "Supérieurs communs."
assert superieur_commun(entreprise, "Omar", "Yann") == "Omar" and superieur_commun(entreprise, "Nina", "Nina") == "Nina", "Une personne est sa propre supérieure."
assert managers(entreprise) == ["Inès", "Marc", "Omar", "Sofia"] and managers(seul) == [], "Les personnes qui dirigent quelqu'un."
assert plus_grande_equipe(entreprise) == "Sofia" and plus_grande_equipe(entreprise["equipe"][0]) == "Marc", "La plus grande équipe directe."
assert plus_grande_equipe(seul) == "Max", "Une personne seule dirige la plus grande équipe, vide."
for _nom in ["effectif", "niveaux", "noms", "chercher", "hierarchie", "managers"]:
    assert _recursive(_nom), _nom + " est récursive."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
