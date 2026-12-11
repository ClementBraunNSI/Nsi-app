---
title: 'Exercices : Optimiser son code'
description: 'Écrire moins de lignes sans perdre en clarté : conditions, boucles, fonctions, listes et dictionnaires, avec les bonnes pratiques de Python.'
icon: "scissors"
chapter: Introduction à Python
badgeId: premiere_exercices_optimisation
meta: 'Optimiser un programme Python : booléens, conditions, boucles, fonctions toutes faites, dictionnaires, listes par compréhension, découpage en fonctions'
level: premiere
prerequisites:
  - python_exercices_fonctions
  - python_exercices_dictionnaires
audience: public
---

Dans chaque exercice, l'éditeur contient un programme **qui fonctionne déjà**, mais qui est trop long. Il s'agit de le réécrire en moins de lignes, sans changer ce qu'il fait. Les **premiers pas** présentent une technique à la fois, avec un pense-bête à côté de chaque énoncé. Les exercices vont ensuite de **Introduction** à **Expert** en mélangeant les techniques, puis vient le **mini-projet**, pour qui avance vite.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne la forme de la solution.
Les noms de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

## Les règles de la fiche

Le bouton **Vérifier** contrôle trois choses :

1. le programme donne toujours les mêmes résultats ;
2. la fonction ne dépasse pas le nombre de lignes indiqué dans l'énoncé. Seul le **corps** de la fonction compte, c'est-à-dire les lignes sous le `def` : les lignes vides, les commentaires et la docstring ne comptent pas ;
3. il y a une seule instruction par ligne. Écrire `if x > 0: return x` sur une seule ligne, ou séparer deux instructions par `;`, raccourcit le code sans le simplifier : c'est refusé.

Plus court ne veut pas dire illisible. Un bon programme garde des noms qui disent ce que contiennent les variables, une docstring qui explique ce que fait chaque fonction, et des lignes qui se lisent sans effort. Une ligne de 150 caractères qui fait tout d'un coup n'est pas un progrès.

## La boîte à outils

| Au lieu de… | …on écrit |
| --- | --- |
| `if condition:` `return True` `else:` `return False` | `return condition` |
| `if ok == True:` ou `if ok == False:` | `if ok:` ou `if not ok:` |
| `if note >= 0 and note <= 20:` | `if 0 <= note <= 20:` |
| `compteur = compteur + 1` | `compteur += 1` (de même `-=` et `*=`) |
| `c == "a" or c == "e" or c == "i"` | `c in "aei"` |
| `for i in range(len(liste)):` puis `liste[i]` | `for valeur in liste:` |
| une boucle qui calcule un total, un maximum… | `sum(liste)`, `len(liste)`, `max(liste)`, `min(liste)` |
| trois lignes et une variable `temporaire` pour échanger | `a, b = b, a` |
| `if cle in d:` `d[cle] += 1` `else:` `d[cle] = 1` | `d[cle] = d.get(cle, 0) + 1` |
| `for cle in d:` puis `d[cle]` | `for cle, valeur in d.items():` |
| une longue suite de `elif` qui renvoie chaque fois une valeur fixe | un dictionnaire |
| une liste vide, une boucle et des `append` | une liste par compréhension |
| le même bloc recopié plusieurs fois | une fonction |

<ExerciseTabs courseId="optimisation-premiere" courseTitle="Optimiser son code">

<ExerciseSection id="1nsi-opti-0-1" label="0.1 [Premiers pas] - Renvoyer un booléen" type="python">
<Enonce>
### Renvoyer un booléen

La fonction `est_majeur(age)` renvoie `True` si `age` vaut au moins 18, et `False` sinon. Elle fonctionne, mais elle prend quatre lignes pour une chose simple : la comparaison `age >= 18` vaut déjà `True` ou `False`.

Réécrire la fonction pour que son corps tienne en **1 ligne**.

```python
print(est_majeur(20))  # True
print(est_majeur(15))  # False
```

<PostIt>

```python
if condition:
    return True
else:
    return False
```

s'écrit :

```python
return condition
```

- une comparaison (`<`, `>=`, `==`…) vaut déjà `True` ou `False`
- on renvoie directement sa valeur

</PostIt>

<Indices>
<Indice>

Que vaut `age >= 18` quand `age` vaut 20 ? Et quand il vaut 15 ?

</Indice>
<Indice>

C'est exactement la valeur que la fonction doit renvoyer : il suffit de renvoyer la comparaison.

</Indice>
<Indice>

```text
FONCTION est_majeur(age)
    RENVOYER age ≥ 18
```

</Indice>
</Indices>

<Correction>

```python
def est_majeur(age):
    return age >= 18
```

</Correction>
</Enonce>
<CodeDepart>

```python
def est_majeur(age):
    if age >= 18:
        return True
    else:
        return False
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert est_majeur(18) is True, "est_majeur(18) renvoie True."
assert est_majeur(42) is True, "est_majeur(42) renvoie True."
assert est_majeur(17) is False, "est_majeur(17) renvoie False."
assert est_majeur(0) is False, "est_majeur(0) renvoie False."
assert _compte("est_majeur", ast.If) == 0, "Plus de if : la comparaison est renvoyée directement."
assert _lignes("est_majeur") <= 1, "Le corps de est_majeur tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-0-2" label="0.2 [Premiers pas] - Ne pas comparer à True" type="python">
<Enonce>
### Ne pas comparer à True

Pour entrer dans une salle de concert, il faut avoir un billet, et la salle ne doit pas être pleine. Les deux paramètres de `peut_entrer(a_un_billet, salle_pleine)` sont des booléens.

Réécrire la fonction pour que son corps tienne en **1 ligne**, sans aucune comparaison à `True` ou à `False`.

```python
print(peut_entrer(True, False))  # True
print(peut_entrer(True, True))   # False
```

<PostIt>

```python
if ok == True:     # s'écrit   if ok:
if ok == False:    # s'écrit   if not ok:
```

- `ok == True` vaut exactement la même chose que `ok`
- `not` inverse un booléen
- `and` et `or` combinent deux booléens, et le résultat est encore un booléen

</PostIt>

<Indices>
<Indice>

`a_un_billet == True` vaut la même chose que `a_un_billet`. Et `salle_pleine == False` ?

</Indice>
<Indice>

Une fois les deux comparaisons simplifiées, il reste une condition qu'on peut renvoyer directement, comme dans l'exercice 0.1.

</Indice>
<Indice>

```text
FONCTION peut_entrer(a_un_billet, salle_pleine)
    RENVOYER a_un_billet ET NON salle_pleine
```

</Indice>
</Indices>

<Correction>

```python
def peut_entrer(a_un_billet, salle_pleine):
    return a_un_billet and not salle_pleine
```

</Correction>
</Enonce>
<CodeDepart>

```python
def peut_entrer(a_un_billet, salle_pleine):
    if a_un_billet == True and salle_pleine == False:
        return True
    else:
        return False
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert peut_entrer(True, False) is True, "Avec un billet et une salle pas pleine : True."
assert peut_entrer(True, True) is False, "Avec un billet mais une salle pleine : False."
assert peut_entrer(False, False) is False, "Sans billet : False."
assert peut_entrer(False, True) is False, "Sans billet et salle pleine : False."
assert not re.search(r"(==|!=|\bis)\s*(True|False)", PROGRAMME), "Aucune comparaison à True ou à False."
assert _compte("peut_entrer", ast.If) == 0, "Plus de if : la condition est renvoyée directement."
assert _lignes("peut_entrer") <= 1, "Le corps de peut_entrer tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-0-3" label="0.3 [Premiers pas] - Encadrer une valeur" type="python">
<Enonce>
### Encadrer une valeur

Une note est valide si elle est comprise entre 0 et 20, bornes comprises. La fonction `note_valide(note)` le vérifie avec deux `if` imbriqués.

Réécrire la fonction pour que son corps tienne en **1 ligne**, avec un encadrement écrit comme en mathématiques.

```python
print(note_valide(12.5))  # True
print(note_valide(21))    # False
```

<PostIt>

```python
x >= 0 and x <= 20     # s'écrit   0 <= x <= 20
```

- Python accepte les comparaisons enchaînées, comme en mathématiques
- `0 <= x < 20` exclut 20, `0 < x <= 20` exclut 0

</PostIt>

<Indices>
<Indice>

Les deux `if` imbriqués testent `note >= 0`, puis `note <= 20`. La note est valide quand les deux sont vrais en même temps.

</Indice>
<Indice>

Cette double condition s'écrit `0 <= note <= 20`, et c'est elle que la fonction renvoie.

</Indice>
<Indice>

```text
FONCTION note_valide(note)
    RENVOYER 0 ≤ note ≤ 20
```

</Indice>
</Indices>

<Correction>

```python
def note_valide(note):
    return 0 <= note <= 20
```

</Correction>
</Enonce>
<CodeDepart>

```python
def note_valide(note):
    if note >= 0:
        if note <= 20:
            return True
        else:
            return False
    else:
        return False
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert note_valide(12.5) is True, "note_valide(12.5) renvoie True."
assert note_valide(0) is True and note_valide(20) is True, "Les bornes 0 et 20 sont valides."
assert note_valide(-1) is False, "note_valide(-1) renvoie False."
assert note_valide(21) is False and note_valide(20.5) is False, "Au-dessus de 20 : False."
assert any(isinstance(n, ast.Compare) and len(n.ops) == 2 for n in ast.walk(_fonction("note_valide") or ast.Module(body=[]))), "Un encadrement enchaîné : 0 <= note <= 20."
assert _lignes("note_valide") <= 1, "Le corps de note_valide tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-0-4" label="0.4 [Premiers pas] - Des tests inutiles" type="python">
<Enonce>
### Des tests inutiles

La fonction `mention(moyenne)` renvoie la mention obtenue au bac : `"Très bien"` à partir de 16, `"Bien"` à partir de 14, `"Assez bien"` à partir de 12, `"Admis"` à partir de 10, et `"Non admis"` en dessous.

Chaque `if` reteste ce que le précédent a déjà vérifié : quand on arrive au test de `"Bien"`, on sait déjà que la moyenne est inférieure à 16, si on s'y prend bien. Réécrire la fonction en **9 lignes au plus**, sans aucun `and`.

```python
print(mention(15.5))  # Bien
print(mention(9))     # Non admis
```

<PostIt>

```python
if n >= 16:
    return "A"
if n >= 14:        # ici, on sait déjà que n < 16
    return "B"
return "C"         # ici, on sait déjà que n < 14
```

- `return` arrête la fonction : un test n'est lu que si les précédents ont échoué
- inutile de retester `n < 16`, ni de passer par une variable `resultat`

</PostIt>

<Indices>
<Indice>

Tester les mentions de la plus haute à la plus basse, et renvoyer la mention dès qu'une condition est vraie.

</Indice>
<Indice>

Le dernier cas, `"Non admis"`, n'a besoin d'aucun test : si la fonction arrive jusque-là, aucune des conditions précédentes n'était vraie.

</Indice>
<Indice>

```text
FONCTION mention(moyenne)
    SI moyenne ≥ 16 ALORS RENVOYER "Très bien"
    SI moyenne ≥ 14 ALORS RENVOYER "Bien"
    SI moyenne ≥ 12 ALORS RENVOYER "Assez bien"
    SI moyenne ≥ 10 ALORS RENVOYER "Admis"
    RENVOYER "Non admis"
```

</Indice>
</Indices>

<Correction>

```python
def mention(moyenne):
    if moyenne >= 16:
        return "Très bien"
    if moyenne >= 14:
        return "Bien"
    if moyenne >= 12:
        return "Assez bien"
    if moyenne >= 10:
        return "Admis"
    return "Non admis"
```

</Correction>
</Enonce>
<CodeDepart>

```python
def mention(moyenne):
    resultat = ""
    if moyenne >= 16:
        resultat = "Très bien"
    if moyenne >= 14 and moyenne < 16:
        resultat = "Bien"
    if moyenne >= 12 and moyenne < 14:
        resultat = "Assez bien"
    if moyenne >= 10 and moyenne < 12:
        resultat = "Admis"
    if moyenne < 10:
        resultat = "Non admis"
    return resultat
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert mention(18) == "Très bien" and mention(16) == "Très bien", "À partir de 16 : Très bien."
assert mention(15.5) == "Bien" and mention(14) == "Bien", "De 14 à 16 : Bien."
assert mention(13) == "Assez bien" and mention(12) == "Assez bien", "De 12 à 14 : Assez bien."
assert mention(11.99) == "Admis" and mention(10) == "Admis", "De 10 à 12 : Admis."
assert mention(9.99) == "Non admis" and mention(0) == "Non admis", "En dessous de 10 : Non admis."
assert _compte("mention", ast.BoolOp) == 0, "Aucun and : chaque condition n'a qu'une comparaison."
assert _lignes("mention") <= 9, "Le corps de mention tient en 9 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-0-5" label="0.5 [Premiers pas] - Le mot-clé in" type="python">
<Enonce>
### Le mot-clé in

La fonction `est_voyelle(lettre)` renvoie `True` si `lettre`, une lettre minuscule, est une voyelle : a, e, i, o, u ou y. Elle enchaîne six comparaisons reliées par `or`.

Réécrire la fonction pour que son corps tienne en **1 ligne**, sans aucun `or`.

```python
print(est_voyelle("e"))  # True
print(est_voyelle("t"))  # False
```

<PostIt>

```python
x == "a" or x == "e" or x == "i"    # s'écrit   x in "aei"
n == 2 or n == 4 or n == 8          # s'écrit   n in [2, 4, 8]
```

- `in` teste si une valeur se trouve dans une chaîne, une liste ou un dictionnaire
- `not in` teste le contraire

</PostIt>

<Indices>
<Indice>

Les six voyelles tiennent dans une seule chaîne de caractères : `"aeiouy"`.

</Indice>
<Indice>

`lettre in "aeiouy"` vaut `True` si la lettre se trouve dans cette chaîne : c'est la valeur à renvoyer.

</Indice>
<Indice>

```text
FONCTION est_voyelle(lettre)
    RENVOYER lettre DANS "aeiouy"
```

</Indice>
</Indices>

<Correction>

```python
def est_voyelle(lettre):
    return lettre in "aeiouy"
```

</Correction>
</Enonce>
<CodeDepart>

```python
def est_voyelle(lettre):
    if lettre == "a" or lettre == "e" or lettre == "i" or lettre == "o" or lettre == "u" or lettre == "y":
        return True
    else:
        return False
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert all(est_voyelle(v) is True for v in "aeiouy"), "Les six voyelles a, e, i, o, u, y renvoient True."
assert all(est_voyelle(c) is False for c in "bctzmk"), "Les consonnes renvoient False."
assert _compte("est_voyelle", ast.BoolOp) == 0, "Aucun or : le mot-clé in remplace les comparaisons."
assert _compte("est_voyelle", ast.If) == 0, "Plus de if : la condition est renvoyée directement."
assert _lignes("est_voyelle") <= 1, "Le corps de est_voyelle tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-0-6" label="0.6 [Premiers pas] - Parcourir les valeurs" type="python">
<Enonce>
### Parcourir les valeurs

La fonction `compte_negatifs(liste)` renvoie le nombre de valeurs strictement négatives de `liste`. Elle utilise une boucle `while`, un indice `i` qu'il faut penser à augmenter, et `liste[i]` pour lire chaque valeur.

Réécrire la fonction en **5 lignes au plus**, avec une boucle `for` qui parcourt directement les valeurs, et `+=` pour augmenter le compteur.

```python
print(compte_negatifs([3, -1, 4, -5, -9]))  # 3
```

<PostIt>

```python
for valeur in liste:   # valeur prend chaque élément, dans l'ordre
    ...
compteur += 1          # compteur = compteur + 1
```

- plus besoin de l'indice `i`, ni de `liste[i]`
- `+=`, `-=` et `*=` modifient une variable à partir de sa propre valeur

</PostIt>

<Indices>
<Indice>

La boucle `for valeur in liste:` remplace à la fois `i = 0`, le `while` et `i = i + 1`.

</Indice>
<Indice>

Dans la boucle, `liste[i]` devient simplement `valeur`, et `compteur = compteur + 1` devient `compteur += 1`.

</Indice>
<Indice>

```text
FONCTION compte_negatifs(liste)
    compteur ← 0
    POUR CHAQUE valeur DE liste
        SI valeur < 0 ALORS compteur ← compteur + 1
    RENVOYER compteur
```

</Indice>
</Indices>

<Correction>

```python
def compte_negatifs(liste):
    compteur = 0
    for valeur in liste:
        if valeur < 0:
            compteur += 1
    return compteur
```

</Correction>
</Enonce>
<CodeDepart>

```python
def compte_negatifs(liste):
    compteur = 0
    i = 0
    while i < len(liste):
        if liste[i] < 0:
            compteur = compteur + 1
        i = i + 1
    return compteur
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
valeurs = [3, -1, 4, -5, -9]
assert compte_negatifs(valeurs) == 3, "compte_negatifs([3, -1, 4, -5, -9]) renvoie 3."
assert valeurs == [3, -1, 4, -5, -9], "La liste reçue n'est pas modifiée."
assert compte_negatifs([]) == 0, "Une liste vide ne contient aucun négatif."
assert compte_negatifs([0, 1, 2]) == 0, "0 n'est pas strictement négatif."
assert compte_negatifs([-1]) == 1, "compte_negatifs([-1]) renvoie 1."
assert _compte("compte_negatifs", ast.While) == 0, "Une boucle for à la place du while."
assert _compte("compte_negatifs", ast.Subscript) == 0, "Plus de liste[i] : la boucle donne directement chaque valeur."
assert not re.search(r"\b(\w+)\s*=\s*\1\s*[-+*/]", PROGRAMME), "Écrire compteur += 1 plutôt que compteur = compteur + 1."
assert _lignes("compte_negatifs") <= 5, "Le corps de compte_negatifs tient en 5 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-1-1" label="1.1 [Introduction] - Les fonctions toutes faites" type="python">
<Enonce>
### Les fonctions toutes faites

La fonction `moyenne(notes)` renvoie la moyenne d'une liste de notes non vide. Elle calcule la somme et le nombre de notes avec une boucle, alors que Python sait déjà faire les deux.

Réécrire la fonction pour que son corps tienne en **1 ligne**, sans boucle.

```python
print(moyenne([12, 15, 9]))  # 12.0
```

<PostIt>

```python
notes = [12, 15, 9]
sum(notes)   # 36   la somme
len(notes)   # 3    le nombre d'éléments
max(notes)   # 15   le plus grand
min(notes)   # 9    le plus petit
```

- ces fonctions marchent sur n'importe quelle liste de nombres (`len` sur toute liste)
- les réécrire avec une boucle est un bon exercice, mais dans un vrai programme on les utilise

</PostIt>

<Indices>
<Indice>

La boucle calcule `total`, c'est-à-dire `sum(notes)`, et `nombre`, c'est-à-dire `len(notes)`.

</Indice>
<Indice>

La moyenne est le quotient de ces deux valeurs, renvoyé directement.

</Indice>
<Indice>

```text
FONCTION moyenne(notes)
    RENVOYER somme(notes) / longueur(notes)
```

</Indice>
</Indices>

<Correction>

```python
def moyenne(notes):
    return sum(notes) / len(notes)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def moyenne(notes):
    total = 0
    nombre = 0
    for note in notes:
        total = total + note
        nombre = nombre + 1
    return total / nombre
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert moyenne([12, 15, 9]) == 12.0, "moyenne([12, 15, 9]) renvoie 12.0."
assert moyenne([20]) == 20.0, "moyenne([20]) renvoie 20.0."
assert moyenne([10, 11]) == 10.5, "moyenne([10, 11]) renvoie 10.5."
assert moyenne([8, 12, 14.5, 9.5]) == 11.0, "moyenne([8, 12, 14.5, 9.5]) renvoie 11.0."
assert _compte("moyenne", ast.For, ast.While) == 0, "Pas de boucle : sum et len font le travail."
assert _lignes("moyenne") <= 1, "Le corps de moyenne tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-1-2" label="1.2 [Introduction] - L'écart de températures" type="python">
<Enonce>
### L'écart de températures

La fonction `ecart(temperatures)` renvoie l'écart entre la plus haute et la plus basse température d'une liste non vide. Elle parcourt la liste deux fois, une fois pour chercher le maximum, une fois pour le minimum.

Réécrire la fonction pour que son corps tienne en **1 ligne**, sans boucle.

```python
print(ecart([12, 18, 9, 15]))  # 9
```

<PostIt>

```python
max([12, 18, 9])   # 18
min([12, 18, 9])   # 9
```

- ne jamais appeler une variable `max`, `min`, `sum` ou `list` : elle cacherait la fonction de Python qui porte ce nom
- des noms comme `plus_haute` ou `note_max` sont plus clairs

</PostIt>

<Indices>
<Indice>

La première boucle calcule `max(temperatures)`, la seconde `min(temperatures)`.

</Indice>
<Indice>

L'écart est la différence entre les deux, renvoyée directement.

</Indice>
<Indice>

```text
FONCTION ecart(temperatures)
    RENVOYER maximum(temperatures) - minimum(temperatures)
```

</Indice>
</Indices>

<Correction>

```python
def ecart(temperatures):
    return max(temperatures) - min(temperatures)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def ecart(temperatures):
    plus_haute = temperatures[0]
    for t in temperatures:
        if t > plus_haute:
            plus_haute = t
    plus_basse = temperatures[0]
    for t in temperatures:
        if t < plus_basse:
            plus_basse = t
    return plus_haute - plus_basse
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert ecart([12, 18, 9, 15]) == 9, "ecart([12, 18, 9, 15]) renvoie 9."
assert ecart([5]) == 0, "Avec une seule température, l'écart vaut 0."
assert ecart([-3, 4, -8]) == 12, "ecart([-3, 4, -8]) renvoie 12."
assert _compte("ecart", ast.For, ast.While) == 0, "Pas de boucle : max et min font le travail."
assert _lignes("ecart") <= 1, "Le corps de ecart tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-1-3" label="1.3 [Introduction] - Échanger deux cases" type="python">
<Enonce>
### Échanger deux cases

La fonction `echanger(liste, i, j)` échange les éléments d'indices `i` et `j` de `liste`. Elle ne renvoie rien : elle modifie la liste reçue. Elle passe par une variable `temporaire`, pour ne pas perdre la première valeur.

Réécrire la fonction pour que son corps tienne en **1 ligne**, sans variable `temporaire`.

```python
lettres = ["a", "b", "c", "d"]
echanger(lettres, 0, 3)
print(lettres)  # ['d', 'b', 'c', 'a']
```

<PostIt>

```python
a, b = b, a
```

- Python calcule d'abord toute la partie droite, puis range les valeurs à gauche
- cela marche aussi avec des cases de liste : `t[0], t[1] = t[1], t[0]`

</PostIt>

<Indices>
<Indice>

Les deux cases à échanger sont `liste[i]` et `liste[j]`.

</Indice>
<Indice>

À gauche du `=`, les deux cases ; à droite, les mêmes cases dans l'ordre inverse.

</Indice>
<Indice>

```text
FONCTION echanger(liste, i, j)
    liste[i], liste[j] ← liste[j], liste[i]
```

</Indice>
</Indices>

<Correction>

```python
def echanger(liste, i, j):
    liste[i], liste[j] = liste[j], liste[i]
```

</Correction>
</Enonce>
<CodeDepart>

```python
def echanger(liste, i, j):
    temporaire = liste[i]
    liste[i] = liste[j]
    liste[j] = temporaire
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
lettres = ["a", "b", "c", "d"]
echanger(lettres, 0, 3)
assert lettres == ["d", "b", "c", "a"], "echanger(lettres, 0, 3) échange la première et la dernière case."
echanger(lettres, 1, 2)
assert lettres == ["d", "c", "b", "a"], "echanger(lettres, 1, 2) échange les deux cases du milieu."
echanger(lettres, 2, 2)
assert lettres == ["d", "c", "b", "a"], "Échanger une case avec elle-même ne change rien."
assert "temporaire" not in _texte("echanger"), "Plus de variable temporaire."
assert _lignes("echanger") <= 1, "Le corps de echanger tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ;."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-1-4" label="1.4 [Introduction] - Une seule fois la même ligne" type="python">
<Enonce>
### Une seule fois la même ligne

Au cinéma, la place coûte 12 €, 6 € pour les moins de 12 ans et 8 € pour les étudiants. La fonction `tarif(age, etudiant)` renvoie le texte affiché à la caisse. Les trois branches se terminent par la même ligne : si un jour il faut écrire `Prix :` au lieu de `Tarif :`, il faudra la corriger trois fois.

Réécrire la fonction en **6 lignes au plus**, avec un seul `return`. Le texte `"Tarif : "` ne doit apparaître qu'une fois.

```python
print(tarif(8, False))   # Tarif : 6 €
print(tarif(19, True))   # Tarif : 8 €
print(tarif(40, False))  # Tarif : 12 €
```

<PostIt>

```python
prix = 12                       # le cas général
if ...:
    prix = 6                    # les cas particuliers changent seulement la valeur
return "..." + str(prix)        # écrit une seule fois
```

- quand chaque branche se termine par la même ligne, cette ligne sort du `if`
- seul ce qui change d'une branche à l'autre reste dans le `if`

</PostIt>

<Indices>
<Indice>

D'une branche à l'autre, seul le prix change. Le texte se construit de la même façon dans les trois cas.

</Indice>
<Indice>

Donner d'abord à `prix` la valeur du cas général, 12, puis la changer dans les deux cas particuliers. Le `return` vient tout à la fin, hors du `if`.

</Indice>
<Indice>

```text
FONCTION tarif(age, etudiant)
    prix ← 12
    SI age < 12 ALORS prix ← 6
    SINON SI etudiant ALORS prix ← 8
    RENVOYER "Tarif : " + prix + " €"
```

</Indice>
</Indices>

<Correction>

```python
def tarif(age, etudiant):
    prix = 12
    if age < 12:
        prix = 6
    elif etudiant:
        prix = 8
    return "Tarif : " + str(prix) + " €"
```

</Correction>
</Enonce>
<CodeDepart>

```python
def tarif(age, etudiant):
    if age < 12:
        prix = 6
        return "Tarif : " + str(prix) + " €"
    elif etudiant:
        prix = 8
        return "Tarif : " + str(prix) + " €"
    else:
        prix = 12
        return "Tarif : " + str(prix) + " €"
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert tarif(8, False) == "Tarif : 6 €", "Moins de 12 ans : Tarif : 6 €"
assert tarif(8, True) == "Tarif : 6 €", "Un enfant étudiant paie le tarif enfant : Tarif : 6 €"
assert tarif(19, True) == "Tarif : 8 €", "Étudiant : Tarif : 8 €"
assert tarif(40, False) == "Tarif : 12 €" and tarif(12, False) == "Tarif : 12 €", "Plein tarif : Tarif : 12 €"
assert _texte("tarif").count("Tarif") == 1, "Le texte « Tarif : » n'est écrit qu'une fois."
assert _compte("tarif", ast.Return) == 1, "Un seul return, à la fin de la fonction."
assert _lignes("tarif") <= 6, "Le corps de tarif tient en 6 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-2-1" label="2.1 [Facile] - Compter avec get" type="python">
<Enonce>
### Compter avec get

La fonction `compter_lettres(mot)` renvoie un dictionnaire qui associe à chaque lettre de `mot` son nombre d'apparitions. Pour chaque lettre, elle teste si la lettre est déjà une clé du dictionnaire.

Réécrire la fonction en **4 lignes au plus**, sans aucun `if`.

```python
print(compter_lettres("banane"))  # {'b': 1, 'a': 2, 'n': 2, 'e': 1}
```

<PostIt>

```python
stock = {"pomme": 3}
stock.get("pomme", 0)   # 3   la clé existe
stock.get("kiwi", 0)    # 0   la clé n'existe pas : valeur par défaut, sans erreur
```

- `d.get(cle, defaut)` remplace le test `if cle in d`
- `d[cle] = d.get(cle, 0) + 1` augmente un compteur, qu'il existe déjà ou non

</PostIt>

<Indices>
<Indice>

Que la lettre soit déjà dans le dictionnaire ou non, le nouveau nombre vaut « l'ancien nombre, ou 0 s'il n'y en a pas, plus 1 ».

</Indice>
<Indice>

`compte.get(lettre, 0)` donne cet ancien nombre. Il reste à lui ajouter 1 et à le ranger dans `compte[lettre]`.

</Indice>
<Indice>

```text
FONCTION compter_lettres(mot)
    compte ← dictionnaire vide
    POUR CHAQUE lettre DE mot
        compte[lettre] ← compte.get(lettre, 0) + 1
    RENVOYER compte
```

</Indice>
</Indices>

<Correction>

```python
def compter_lettres(mot):
    compte = {}
    for lettre in mot:
        compte[lettre] = compte.get(lettre, 0) + 1
    return compte
```

</Correction>
</Enonce>
<CodeDepart>

```python
def compter_lettres(mot):
    compte = {}
    for lettre in mot:
        if lettre in compte:
            compte[lettre] = compte[lettre] + 1
        else:
            compte[lettre] = 1
    return compte
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert compter_lettres("banane") == {"b": 1, "a": 2, "n": 2, "e": 1}, "compter_lettres('banane') renvoie {'b': 1, 'a': 2, 'n': 2, 'e': 1}."
assert compter_lettres("") == {}, "Un mot vide donne un dictionnaire vide."
assert compter_lettres("aaa") == {"a": 3}, "compter_lettres('aaa') renvoie {'a': 3}."
assert _compte("compter_lettres", ast.If) == 0, "Aucun if : get donne 0 pour une lettre pas encore vue."
assert ".get(" in _texte("compter_lettres"), "Utiliser la méthode get du dictionnaire."
assert _lignes("compter_lettres") <= 4, "Le corps de compter_lettres tient en 4 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-2-2" label="2.2 [Facile] - Clés et valeurs ensemble" type="python">
<Enonce>
### Clés et valeurs ensemble

La fonction `bulletin(notes)` reçoit un dictionnaire qui associe à chaque élève sa note, et renvoie la liste des lignes du bulletin, du type `"Alice : 15"`. Elle transforme les clés en liste, parcourt les indices, puis va chercher chaque note dans le dictionnaire.

Réécrire la fonction en **4 lignes au plus**, avec une boucle qui donne à la fois le nom et la note.

```python
print(bulletin({"Alice": 15, "Bilal": 9}))  # ['Alice : 15', 'Bilal : 9']
```

<PostIt>

```python
for cle, valeur in d.items():
    ...
```

- `items()` donne les couples (clé, valeur), dans l'ordre du dictionnaire
- plus besoin de `keys()`, de `range(len(...))`, ni de `d[cle]`

</PostIt>

<Indices>
<Indice>

`for nom, note in notes.items():` remplace la liste `noms`, la boucle sur les indices et les deux lignes qui lisent `nom` et `note`.

</Indice>
<Indice>

Dans la boucle, il ne reste que l'`append`.

</Indice>
<Indice>

```text
FONCTION bulletin(notes)
    lignes ← liste vide
    POUR CHAQUE (nom, note) DE notes.items()
        ajouter nom + " : " + note à lignes
    RENVOYER lignes
```

</Indice>
</Indices>

<Correction>

```python
def bulletin(notes):
    lignes = []
    for nom, note in notes.items():
        lignes.append(nom + " : " + str(note))
    return lignes
```

</Correction>
</Enonce>
<CodeDepart>

```python
def bulletin(notes):
    lignes = []
    noms = list(notes.keys())
    for i in range(len(noms)):
        nom = noms[i]
        note = notes[nom]
        lignes.append(nom + " : " + str(note))
    return lignes
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert bulletin({"Alice": 15, "Bilal": 9}) == ["Alice : 15", "Bilal : 9"], "bulletin({'Alice': 15, 'Bilal': 9}) renvoie ['Alice : 15', 'Bilal : 9']."
assert bulletin({"Chloé": 12.5}) == ["Chloé : 12.5"], "Une note décimale s'écrit telle quelle."
assert bulletin({}) == [], "Un dictionnaire vide donne une liste vide."
assert ".items()" in _texte("bulletin"), "Parcourir le dictionnaire avec items()."
assert "range(" not in _texte("bulletin") and ".keys(" not in _texte("bulletin"), "Ni range, ni keys : items() donne directement les couples."
assert _lignes("bulletin") <= 4, "Le corps de bulletin tient en 4 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-2-3" label="2.3 [Facile] - Un dictionnaire plutôt que des elif" type="python">
<Enonce>
### Un dictionnaire plutôt que des elif

La fonction `traduire(couleur)` traduit en français six noms de couleurs anglais, et renvoie `"?"` pour une couleur inconnue. Elle enchaîne six `elif`, alors que chaque branche ne fait qu'associer un mot à un autre : c'est le travail d'un dictionnaire.

Définir avant la fonction un dictionnaire `COULEURS` qui associe chaque mot anglais à sa traduction, puis réécrire la fonction pour que son corps tienne en **1 ligne**, sans aucun `if`.

```python
print(traduire("green"))  # vert
print(traduire("pink"))   # ?
```

<PostIt>

```python
TRADUCTION = {"one": "un", "two": "deux"}   # avant la fonction

def en_francais(mot):
    return TRADUCTION.get(mot, "?")
```

- les données sont dans le dictionnaire, la fonction ne fait que chercher
- ajouter un mot revient à ajouter une paire, sans toucher au code
- un nom en MAJUSCULES signale une constante : une valeur que le programme ne modifie pas

</PostIt>

<Indices>
<Indice>

Chaque branche du `if` donne une paire du dictionnaire : `"red": "rouge"`, `"blue": "bleu"`…

</Indice>
<Indice>

`COULEURS.get(couleur, "?")` renvoie la traduction si la couleur est une clé, et `"?"` sinon.

</Indice>
<Indice>

```text
COULEURS ← {"red": "rouge", "blue": "bleu", …, "white": "blanc"}

FONCTION traduire(couleur)
    RENVOYER COULEURS.get(couleur, "?")
```

</Indice>
</Indices>

<Correction>

```python
COULEURS = {
    "red": "rouge",
    "blue": "bleu",
    "green": "vert",
    "yellow": "jaune",
    "black": "noir",
    "white": "blanc",
}

def traduire(couleur):
    return COULEURS.get(couleur, "?")
```

</Correction>
</Enonce>
<CodeDepart>

```python
def traduire(couleur):
    if couleur == "red":
        return "rouge"
    elif couleur == "blue":
        return "bleu"
    elif couleur == "green":
        return "vert"
    elif couleur == "yellow":
        return "jaune"
    elif couleur == "black":
        return "noir"
    elif couleur == "white":
        return "blanc"
    else:
        return "?"
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
attendu = {"red": "rouge", "blue": "bleu", "green": "vert", "yellow": "jaune", "black": "noir", "white": "blanc"}
assert all(traduire(anglais) == francais for anglais, francais in attendu.items()), "Les six couleurs sont traduites : red → rouge, blue → bleu…"
assert traduire("pink") == "?" and traduire("") == "?", "Une couleur inconnue donne ?"
assert COULEURS == attendu, "COULEURS associe les six mots anglais à leur traduction."
assert _compte("traduire", ast.If) == 0, "Aucun if dans la fonction : le dictionnaire fait le travail."
assert _lignes("traduire") <= 1, "Le corps de traduire tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ;."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-2-4" label="2.4 [Facile] - Une fonction plutôt qu'un copier-coller" type="python">
<Enonce>
### Une fonction plutôt qu'un copier-coller

Le programme calcule la moyenne de trois élèves. Le même bloc de quatre lignes est recopié trois fois : seul le nom de la liste change. Une erreur dans ce bloc serait à corriger trois fois.

Écrire une fonction `moyenne(notes)` qui renvoie la moyenne d'une liste de notes, puis l'utiliser pour calculer `moyenne_alice`, `moyenne_bob` et `moyenne_chloe`. Le programme entier, affichage compris, doit tenir en **10 lignes au plus**, sans compter les lignes vides.

Affichage attendu :

```text
12.0 11.0 15.333333333333334
```

<PostIt>

```python
def moyenne(notes):
    ...                                 # écrit une seule fois

moyenne_alice = moyenne(notes_alice)    # utilisé autant de fois qu'il faut
```

- trois blocs presque identiques : ce qui change devient un paramètre
- une erreur se corrige alors à un seul endroit

</PostIt>

<Indices>
<Indice>

Dans les trois blocs, seule la liste change : `notes_alice`, `notes_bob`, `notes_chloe`. Ce sera le paramètre `notes` de la fonction.

</Indice>
<Indice>

Le corps de `moyenne` tient en une ligne, comme dans l'exercice 1.1. Chaque bloc de quatre lignes devient alors un simple appel : `moyenne_alice = moyenne(notes_alice)`.

</Indice>
<Indice>

```text
FONCTION moyenne(notes)
    RENVOYER somme(notes) / longueur(notes)

moyenne_alice ← moyenne(notes_alice)
moyenne_bob ← moyenne(notes_bob)
moyenne_chloe ← moyenne(notes_chloe)
AFFICHER moyenne_alice, moyenne_bob, moyenne_chloe
```

</Indice>
</Indices>

<Correction>

```python
def moyenne(notes):
    return sum(notes) / len(notes)

notes_alice = [12, 15, 9]
notes_bob = [8, 11, 14]
notes_chloe = [17, 13, 16]
moyenne_alice = moyenne(notes_alice)
moyenne_bob = moyenne(notes_bob)
moyenne_chloe = moyenne(notes_chloe)
print(moyenne_alice, moyenne_bob, moyenne_chloe)
```

</Correction>
</Enonce>
<CodeDepart>

```python
notes_alice = [12, 15, 9]
notes_bob = [8, 11, 14]
notes_chloe = [17, 13, 16]

total = 0
for note in notes_alice:
    total = total + note
moyenne_alice = total / len(notes_alice)

total = 0
for note in notes_bob:
    total = total + note
moyenne_bob = total / len(notes_bob)

total = 0
for note in notes_chloe:
    total = total + note
moyenne_chloe = total / len(notes_chloe)

print(moyenne_alice, moyenne_bob, moyenne_chloe)
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert moyenne([10, 20]) == 15.0, "moyenne([10, 20]) renvoie 15.0."
assert moyenne([7]) == 7.0, "moyenne([7]) renvoie 7.0."
assert moyenne_alice == 12.0 and moyenne_bob == 11.0, "moyenne_alice vaut 12.0, moyenne_bob vaut 11.0."
assert abs(moyenne_chloe - 46 / 3) < 1e-9, "moyenne_chloe vaut 15.333…"
assert SORTIE.strip() == "12.0 11.0 15.333333333333334", "Le programme affiche 12.0 11.0 15.333333333333334"
assert sum(isinstance(n, ast.For) for n in ast.walk(_ARBRE)) <= 1, "Au plus une boucle dans tout le programme : elle n'est plus recopiée."
assert _compter_lignes(1, len(PROGRAMME.splitlines())) <= 10, "Le programme entier tient en 10 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-3-1" label="3.1 [Moyen] - Une liste par compréhension" type="python">
<Enonce>
### Une liste par compréhension

La fonction `admis(notes)` renvoie la liste des notes supérieures ou égales à 10, dans l'ordre. Elle crée une liste vide, la parcourt et ajoute les bonnes notes une par une.

Réécrire la fonction pour que son corps tienne en **1 ligne**, avec une liste par compréhension et sans `append`. Pour rappel, une liste par compréhension s'écrit `[valeur for element in liste if condition]`.

```python
print(admis([12, 8, 15, 9, 10]))  # [12, 15, 10]
```

<Indices>
<Indice>

La valeur ajoutée par l'`append` est la note elle-même, et la condition du `if` reste la même.

</Indice>
<Indice>

La compréhension se lit : « `note` pour chaque `note` de `notes`, si `note >= 10` ».

</Indice>
<Indice>

```text
FONCTION admis(notes)
    RENVOYER [note POUR CHAQUE note DE notes SI note ≥ 10]
```

</Indice>
</Indices>

<Correction>

```python
def admis(notes):
    return [note for note in notes if note >= 10]
```

</Correction>
</Enonce>
<CodeDepart>

```python
def admis(notes):
    resultat = []
    for note in notes:
        if note >= 10:
            resultat.append(note)
    return resultat
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
notes = [12, 8, 15, 9, 10]
assert admis(notes) == [12, 15, 10], "admis([12, 8, 15, 9, 10]) renvoie [12, 15, 10]."
assert notes == [12, 8, 15, 9, 10], "La liste reçue n'est pas modifiée."
assert admis([]) == [] and admis([3, 4]) == [], "Sans note admise : liste vide."
assert admis([10, 20]) == [10, 20], "admis([10, 20]) renvoie [10, 20]."
assert ".append(" not in _texte("admis"), "Plus d'append : la compréhension construit la liste d'un coup."
assert _compte("admis", ast.ListComp) == 1, "Une liste par compréhension."
assert _lignes("admis") <= 1, "Le corps de admis tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-3-2" label="3.2 [Moyen] - Sortir dès qu'on a trouvé" type="python">
<Enonce>
### Sortir dès qu'on a trouvé

La fonction `premier_negatif(liste)` renvoie la première valeur strictement négative de `liste`, ou `None` s'il n'y en a pas. Elle utilise un indice, une variable `trouve` pour arrêter la boucle, et une variable `resultat` pour garder la valeur.

Réécrire la fonction en **4 lignes au plus**, sans `while` et sans comparaison à `False`. La recherche doit toujours s'arrêter dès la première valeur négative.

```python
print(premier_negatif([3, -2, -7]))  # -2
print(premier_negatif([1, 2]))       # None
```

<Indices>
<Indice>

Un `return` placé dans une boucle `for` arrête à la fois la boucle et la fonction : plus besoin de `trouve` ni de `resultat`.

</Indice>
<Indice>

Si la boucle se termine sans avoir rien renvoyé, c'est qu'aucune valeur n'était négative : la fonction renvoie alors `None`, après la boucle.

</Indice>
<Indice>

```text
FONCTION premier_negatif(liste)
    POUR CHAQUE valeur DE liste
        SI valeur < 0 ALORS RENVOYER valeur
    RENVOYER None
```

</Indice>
</Indices>

<Correction>

```python
def premier_negatif(liste):
    for valeur in liste:
        if valeur < 0:
            return valeur
    return None
```

</Correction>
</Enonce>
<CodeDepart>

```python
def premier_negatif(liste):
    trouve = False
    resultat = None
    i = 0
    while i < len(liste) and trouve == False:
        if liste[i] < 0:
            resultat = liste[i]
            trouve = True
        i = i + 1
    return resultat
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert premier_negatif([3, -2, -7]) == -2, "premier_negatif([3, -2, -7]) renvoie -2."
assert premier_negatif([-5]) == -5, "premier_negatif([-5]) renvoie -5."
assert premier_negatif([1, 2]) is None, "Sans valeur négative : None."
assert premier_negatif([]) is None, "Liste vide : None."
assert premier_negatif([0, 4, -1, 2]) == -1, "0 n'est pas strictement négatif."
assert _compte("premier_negatif", ast.While) == 0, "Une boucle for à la place du while."
assert not re.search(r"(==|!=)\s*(True|False)", PROGRAMME), "Aucune comparaison à True ou à False."
assert _lignes("premier_negatif") <= 4, "Le corps de premier_negatif tient en 4 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-3-3" label="3.3 [Moyen] - Les années bissextiles" type="python">
<Enonce>
### Les années bissextiles

Une année est bissextile si elle est divisible par 4, sauf si elle est divisible par 100. Les années divisibles par 400 restent pourtant bissextiles. Ainsi 2024 et 2000 sont bissextiles, mais pas 2023 ni 1900.

La fonction `bissextile(annee)` applique cette règle avec trois `if` imbriqués. Réécrire la fonction pour que son corps tienne en **1 ligne**, sans aucun `if`.

```python
print(bissextile(2024))  # True
print(bissextile(1900))  # False
```

<Indices>
<Indice>

Une année est bissextile quand elle est divisible par 4 **et** qu'elle vérifie une seconde condition.

</Indice>
<Indice>

Cette seconde condition : ne pas être divisible par 100, **ou** être divisible par 400. Des parenthèses regroupent ce `or`.

</Indice>
<Indice>

```text
FONCTION bissextile(annee)
    RENVOYER annee % 4 = 0 ET (annee % 100 ≠ 0 OU annee % 400 = 0)
```

</Indice>
</Indices>

<Correction>

```python
def bissextile(annee):
    return annee % 4 == 0 and (annee % 100 != 0 or annee % 400 == 0)
```

</Correction>
</Enonce>
<CodeDepart>

```python
def bissextile(annee):
    if annee % 4 == 0:
        if annee % 100 == 0:
            if annee % 400 == 0:
                return True
            else:
                return False
        else:
            return True
    else:
        return False
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert bissextile(2024) is True and bissextile(1996) is True, "2024 et 1996 sont bissextiles."
assert bissextile(2023) is False and bissextile(2026) is False, "2023 et 2026 ne sont pas bissextiles."
assert bissextile(1900) is False and bissextile(2100) is False, "1900 et 2100, divisibles par 100, ne sont pas bissextiles."
assert bissextile(2000) is True and bissextile(2400) is True, "2000 et 2400, divisibles par 400, sont bissextiles."
assert _compte("bissextile", ast.If) == 0, "Aucun if : la condition est renvoyée directement."
assert _lignes("bissextile") <= 1, "Le corps de bissextile tient en 1 ligne."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ;."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-3-4" label="3.4 [Moyen] - Regrouper en un seul parcours" type="python">
<Enonce>
### Regrouper en un seul parcours

Chaque élève est un dictionnaire, par exemple `{"nom": "Inès", "classe": "1A"}`. La fonction `regrouper(eleves)` renvoie un dictionnaire qui associe à chaque classe la liste des noms de ses élèves, dans l'ordre de la liste.

Elle dresse d'abord la liste des classes, puis reparcourt tous les élèves pour chaque classe : avec 30 classes, la liste des élèves est parcourue 31 fois. Réécrire la fonction en **6 lignes au plus**, avec **une seule boucle**. Pour tester qu'une clé n'est pas dans un dictionnaire, `cle not in d` se lit mieux que `not cle in d`.

```python
eleves = [
    {"nom": "Inès", "classe": "1A"},
    {"nom": "Hugo", "classe": "1B"},
    {"nom": "Léa", "classe": "1A"},
]
print(regrouper(eleves))  # {'1A': ['Inès', 'Léa'], '1B': ['Hugo']}
```

<Indices>
<Indice>

Parcourir les élèves une seule fois. Pour chacun, ajouter son nom à la liste de sa classe dans le dictionnaire résultat.

</Indice>
<Indice>

La première fois qu'une classe apparaît, sa liste n'existe pas encore : il faut d'abord la créer, vide.

</Indice>
<Indice>

```text
FONCTION regrouper(eleves)
    groupes ← dictionnaire vide
    POUR CHAQUE eleve DE eleves
        SI eleve["classe"] n'est pas une clé de groupes ALORS
            groupes[eleve["classe"]] ← liste vide
        ajouter eleve["nom"] à groupes[eleve["classe"]]
    RENVOYER groupes
```

</Indice>
</Indices>

<Correction>

```python
def regrouper(eleves):
    groupes = {}
    for eleve in eleves:
        if eleve["classe"] not in groupes:
            groupes[eleve["classe"]] = []
        groupes[eleve["classe"]].append(eleve["nom"])
    return groupes
```

</Correction>
</Enonce>
<CodeDepart>

```python
def regrouper(eleves):
    classes = []
    for eleve in eleves:
        if not eleve["classe"] in classes:
            classes.append(eleve["classe"])
    groupes = {}
    for classe in classes:
        noms = []
        for eleve in eleves:
            if eleve["classe"] == classe:
                noms.append(eleve["nom"])
        groupes[classe] = noms
    return groupes
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
eleves = [
    {"nom": "Inès", "classe": "1A"},
    {"nom": "Hugo", "classe": "1B"},
    {"nom": "Léa", "classe": "1A"},
    {"nom": "Noam", "classe": "1C"},
    {"nom": "Zoé", "classe": "1B"},
]
assert regrouper(eleves) == {"1A": ["Inès", "Léa"], "1B": ["Hugo", "Zoé"], "1C": ["Noam"]}, "Les élèves sont regroupés par classe, dans l'ordre de la liste."
assert regrouper(eleves[:1]) == {"1A": ["Inès"]}, "Un seul élève : une seule classe."
assert regrouper([]) == {}, "Sans élève : dictionnaire vide."
assert _compte("regrouper", ast.For, ast.While) == 1, "Une seule boucle : les élèves ne sont parcourus qu'une fois."
assert _lignes("regrouper") <= 6, "Le corps de regrouper tient en 6 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-4-1" label="4.1 [Difficile] - Les chiffres romains" type="python">
<Enonce>
### Les chiffres romains

La fonction `en_romain(n)` écrit en chiffres romains un entier `n` compris entre 1 et 3999. Elle traite les milliers, puis les centaines, les dizaines et les unités avec trois blocs presque identiques, qui ne diffèrent que par les lettres utilisées.

Il existe une méthode bien plus courte. On range les treize « briques » des chiffres romains, de la plus grande à la plus petite :

| 1000 | 900 | 500 | 400 | 100 | 90 | 50 | 40 | 10 | 9 | 5 | 4 | 1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M | CM | D | CD | C | XC | L | XL | X | IX | V | IV | I |

Puis, tant que `n` est supérieur ou égal à la plus grande brique, on écrit son symbole et on la retire de `n`. On passe ensuite à la brique suivante. Pour 1994 : M (reste 994), CM (reste 94), XC (reste 4), IV. Résultat : MCMXCIV.

Ranger ces briques dans un dictionnaire `SYMBOLES` défini avant la fonction, puis réécrire la fonction en **6 lignes au plus**, sans aucun `if`.

```python
print(en_romain(1994))  # MCMXCIV
print(en_romain(2026))  # MMXXVI
```

<Indices>
<Indice>

Un dictionnaire garde l'ordre dans lequel ses paires ont été écrites : en écrivant les briques de 1000 à 1, `SYMBOLES.items()` les donne de la plus grande à la plus petite.

</Indice>
<Indice>

Une boucle `for` parcourt les briques. Dans cette boucle, une boucle `while` ajoute le symbole au résultat et retire la valeur de `n`, tant que c'est possible.

</Indice>
<Indice>

```text
SYMBOLES ← {1000: "M", 900: "CM", …, 4: "IV", 1: "I"}

FONCTION en_romain(n)
    resultat ← ""
    POUR CHAQUE (valeur, symbole) DE SYMBOLES.items()
        TANT QUE n ≥ valeur
            resultat ← resultat + symbole
            n ← n - valeur
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
SYMBOLES = {1000: "M", 900: "CM", 500: "D", 400: "CD", 100: "C", 90: "XC",
            50: "L", 40: "XL", 10: "X", 9: "IX", 5: "V", 4: "IV", 1: "I"}

def en_romain(n):
    resultat = ""
    for valeur, symbole in SYMBOLES.items():
        while n >= valeur:
            resultat += symbole
            n -= valeur
    return resultat
```

</Correction>
</Enonce>
<CodeDepart>

```python
def en_romain(n):
    resultat = ""
    milliers = n // 1000
    centaines = (n // 100) % 10
    dizaines = (n // 10) % 10
    unites = n % 10
    resultat = resultat + "M" * milliers
    if centaines == 9:
        resultat = resultat + "CM"
    elif centaines >= 5:
        resultat = resultat + "D" + "C" * (centaines - 5)
    elif centaines == 4:
        resultat = resultat + "CD"
    else:
        resultat = resultat + "C" * centaines
    if dizaines == 9:
        resultat = resultat + "XC"
    elif dizaines >= 5:
        resultat = resultat + "L" + "X" * (dizaines - 5)
    elif dizaines == 4:
        resultat = resultat + "XL"
    else:
        resultat = resultat + "X" * dizaines
    if unites == 9:
        resultat = resultat + "IX"
    elif unites >= 5:
        resultat = resultat + "V" + "I" * (unites - 5)
    elif unites == 4:
        resultat = resultat + "IV"
    else:
        resultat = resultat + "I" * unites
    return resultat
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
def _reference(n):
    briques = [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"), (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]
    texte = ""
    for valeur, symbole in briques:
        texte += symbole * (n // valeur)
        n %= valeur
    return texte
assert en_romain(1) == "I" and en_romain(4) == "IV" and en_romain(9) == "IX", "1, 4 et 9 s'écrivent I, IV et IX."
assert en_romain(14) == "XIV" and en_romain(40) == "XL" and en_romain(90) == "XC", "14, 40 et 90 s'écrivent XIV, XL et XC."
assert en_romain(1994) == "MCMXCIV", "en_romain(1994) renvoie MCMXCIV."
assert en_romain(2026) == "MMXXVI", "en_romain(2026) renvoie MMXXVI."
assert en_romain(3999) == "MMMCMXCIX", "en_romain(3999) renvoie MMMCMXCIX."
assert all(en_romain(n) == _reference(n) for n in range(1, 4000)), "Tous les entiers de 1 à 3999 sont bien écrits."
assert isinstance(SYMBOLES, dict) and len(SYMBOLES) == 13, "SYMBOLES contient les treize briques."
assert _compte("en_romain", ast.If) == 0, "Aucun if : les briques remplacent les cas particuliers."
assert _lignes("en_romain") <= 6, "Le corps de en_romain tient en 6 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du for ou du while."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-4-2" label="4.2 [Difficile] - Se déplacer sur une grille" type="python">
<Enonce>
### Se déplacer sur une grille

Dans un jeu, un personnage se trouve sur une grille à la position `[x, y]`. L'axe des `y` est orienté vers le bas, comme sur un écran. La fonction `deplacer(position, direction)` renvoie la nouvelle position après un pas dans la direction `"haut"`, `"bas"`, `"gauche"` ou `"droite"`. Pour une autre direction, le personnage ne bouge pas. La position reçue n'est pas modifiée.

Les quatre branches font le même calcul : ajouter un décalage à `x` et un décalage à `y`. Seuls les décalages changent. Les ranger dans un dictionnaire `DECALAGES` défini avant la fonction, qui associe à chaque direction la liste `[dx, dy]`, puis réécrire la fonction en **3 lignes au plus**, sans aucun `if`.

```python
print(deplacer([4, 7], "haut"))    # [4, 6]
print(deplacer([4, 7], "droite"))  # [5, 7]
print(deplacer([4, 7], "nord"))    # [4, 7]
```

<Indices>
<Indice>

Monter d'une case, c'est ajouter 0 à `x` et -1 à `y` : `DECALAGES["haut"]` vaut `[0, -1]`.

</Indice>
<Indice>

Pour une direction inconnue, le décalage vaut `[0, 0]` : c'est la valeur par défaut à donner à `get`. Une affectation multiple `dx, dy = …` récupère les deux décalages.

</Indice>
<Indice>

```text
DECALAGES ← {"haut": [0, -1], "bas": [0, 1], "gauche": [-1, 0], "droite": [1, 0]}

FONCTION deplacer(position, direction)
    dx, dy ← DECALAGES.get(direction, [0, 0])
    RENVOYER [position[0] + dx, position[1] + dy]
```

</Indice>
</Indices>

<Correction>

```python
DECALAGES = {"haut": [0, -1], "bas": [0, 1], "gauche": [-1, 0], "droite": [1, 0]}

def deplacer(position, direction):
    dx, dy = DECALAGES.get(direction, [0, 0])
    return [position[0] + dx, position[1] + dy]
```

</Correction>
</Enonce>
<CodeDepart>

```python
def deplacer(position, direction):
    x = position[0]
    y = position[1]
    if direction == "haut":
        nouvelle = [x, y - 1]
    elif direction == "bas":
        nouvelle = [x, y + 1]
    elif direction == "gauche":
        nouvelle = [x - 1, y]
    elif direction == "droite":
        nouvelle = [x + 1, y]
    else:
        nouvelle = [x, y]
    return nouvelle
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
depart = [4, 7]
assert deplacer(depart, "haut") == [4, 6] and deplacer(depart, "bas") == [4, 8], "haut : [4, 6], bas : [4, 8]."
assert deplacer(depart, "gauche") == [3, 7] and deplacer(depart, "droite") == [5, 7], "gauche : [3, 7], droite : [5, 7]."
assert deplacer(depart, "nord") == [4, 7], "Direction inconnue : le personnage ne bouge pas."
assert depart == [4, 7], "La position reçue n'est pas modifiée."
assert deplacer([0, 0], "gauche") == [-1, 0], "deplacer([0, 0], 'gauche') renvoie [-1, 0]."
assert isinstance(DECALAGES, dict) and DECALAGES.get("haut") in ([0, -1], (0, -1)), "DECALAGES associe 'haut' à [0, -1]."
assert _compte("deplacer", ast.If) == 0, "Aucun if : le dictionnaire donne le décalage."
assert _lignes("deplacer") <= 3, "Le corps de deplacer tient en 3 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ;."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-4-3" label="4.3 [Difficile] - Le mot le plus fréquent" type="python">
<Enonce>
### Le mot le plus fréquent

La fonction `plus_frequent(mots)` renvoie le mot qui apparaît le plus souvent dans la liste `mots`. En cas d'égalité, c'est celui qui apparaît le premier dans la liste. Pour une liste vide, elle renvoie `""`.

Cette fonction est courte, mais lente : pour chaque mot, elle reparcourt toute la liste pour compter ses apparitions. Avec 10 000 mots, cela fait 100 millions de comparaisons. Optimiser ici, c'est faire moins de calculs.

Réécrire la fonction en **9 lignes au plus**, **sans boucle imbriquée** dans une autre et sans la méthode `count`, qui cache elle aussi un parcours de la liste. Un premier parcours compte les mots dans un dictionnaire, un second cherche le plus fréquent dans ce dictionnaire.

```python
print(plus_frequent(["le", "chat", "le", "chien", "le", "chat"]))  # le
```

<Indices>
<Indice>

Le premier parcours est celui de l'exercice 2.1 : `compte[mot] = compte.get(mot, 0) + 1`.

</Indice>
<Indice>

Le second parcourt `compte.items()` en gardant le meilleur mot et son nombre d'apparitions. Un dictionnaire garde l'ordre d'arrivée des clés : en ne remplaçant le meilleur que si le nombre est **strictement** plus grand, le premier mot apparu l'emporte en cas d'égalité.

</Indice>
<Indice>

```text
FONCTION plus_frequent(mots)
    compte ← dictionnaire vide
    POUR CHAQUE mot DE mots
        compte[mot] ← compte.get(mot, 0) + 1
    meilleur, record ← "", 0
    POUR CHAQUE (mot, nombre) DE compte.items()
        SI nombre > record ALORS meilleur, record ← mot, nombre
    RENVOYER meilleur
```

</Indice>
</Indices>

<Correction>

```python
def plus_frequent(mots):
    compte = {}
    for mot in mots:
        compte[mot] = compte.get(mot, 0) + 1
    meilleur, record = "", 0
    for mot, nombre in compte.items():
        if nombre > record:
            meilleur, record = mot, nombre
    return meilleur
```

</Correction>
</Enonce>
<CodeDepart>

```python
def plus_frequent(mots):
    meilleur = ""
    meilleur_nombre = 0
    for mot in mots:
        nombre = 0
        for autre in mots:
            if autre == mot:
                nombre = nombre + 1
        if nombre > meilleur_nombre:
            meilleur = mot
            meilleur_nombre = nombre
    return meilleur
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
def _imbriquees(nom):
    f = _fonction(nom)
    return f is None or any(isinstance(m, (ast.For, ast.While, ast.comprehension)) and m is not n for n in ast.walk(f) if isinstance(n, (ast.For, ast.While, ast.comprehension)) for m in ast.walk(n))
assert plus_frequent(["le", "chat", "le", "chien", "le", "chat"]) == "le", "« le » apparaît trois fois : c'est le plus fréquent."
assert plus_frequent(["a", "b", "b", "a"]) == "a", "En cas d'égalité, le premier mot apparu l'emporte."
assert plus_frequent(["x"]) == "x", "Un seul mot : c'est lui."
assert plus_frequent([]) == "", "Liste vide : chaîne vide."
assert plus_frequent(["nsi"] * 3 + ["python"] * 5 + ["nsi"]) == "python", "« python » apparaît cinq fois contre quatre."
assert not _imbriquees("plus_frequent"), "Pas de boucle dans une autre boucle."
assert ".count(" not in _texte("plus_frequent"), "Pas de count : il reparcourt la liste à chaque appel."
assert _lignes("plus_frequent") <= 9, "Le corps de plus_frequent tient en 9 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-5-1" label="5.1 [Expert] - Pierre, feuille, ciseaux" type="python">
<Enonce>
### Pierre, feuille, ciseaux

La pierre bat les ciseaux, les ciseaux battent la feuille et la feuille bat la pierre. La fonction `gagnant(joueur1, joueur2)` reçoit les deux coups joués et renvoie `"joueur 1"`, `"joueur 2"` ou `"égalité"`. Elle énumère les neuf combinaisons possibles.

Toute la règle du jeu tient dans un dictionnaire `BAT` qui associe à chaque coup le coup qu'il bat. Définir ce dictionnaire avant la fonction, puis réécrire la fonction en **5 lignes au plus**.

```python
print(gagnant("pierre", "ciseaux"))  # joueur 1
print(gagnant("pierre", "feuille"))  # joueur 2
print(gagnant("feuille", "feuille")) # égalité
```

<Indices>
<Indice>

`BAT["pierre"]` vaut `"ciseaux"`. Le joueur 1 gagne quand `BAT[joueur1]` est le coup du joueur 2.

</Indice>
<Indice>

Il reste trois cas, à tester dans cet ordre : les deux coups sont les mêmes, le joueur 1 gagne, sinon le joueur 2 gagne. Le dernier cas n'a besoin d'aucun test.

</Indice>
<Indice>

```text
BAT ← {"pierre": "ciseaux", "ciseaux": "feuille", "feuille": "pierre"}

FONCTION gagnant(joueur1, joueur2)
    SI joueur1 = joueur2 ALORS RENVOYER "égalité"
    SI BAT[joueur1] = joueur2 ALORS RENVOYER "joueur 1"
    RENVOYER "joueur 2"
```

</Indice>
</Indices>

<Correction>

```python
BAT = {"pierre": "ciseaux", "ciseaux": "feuille", "feuille": "pierre"}

def gagnant(joueur1, joueur2):
    if joueur1 == joueur2:
        return "égalité"
    if BAT[joueur1] == joueur2:
        return "joueur 1"
    return "joueur 2"
```

</Correction>
</Enonce>
<CodeDepart>

```python
def gagnant(joueur1, joueur2):
    if joueur1 == "pierre" and joueur2 == "pierre":
        return "égalité"
    elif joueur1 == "pierre" and joueur2 == "feuille":
        return "joueur 2"
    elif joueur1 == "pierre" and joueur2 == "ciseaux":
        return "joueur 1"
    elif joueur1 == "feuille" and joueur2 == "pierre":
        return "joueur 1"
    elif joueur1 == "feuille" and joueur2 == "feuille":
        return "égalité"
    elif joueur1 == "feuille" and joueur2 == "ciseaux":
        return "joueur 2"
    elif joueur1 == "ciseaux" and joueur2 == "pierre":
        return "joueur 2"
    elif joueur1 == "ciseaux" and joueur2 == "feuille":
        return "joueur 1"
    else:
        return "égalité"
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
coups = ["pierre", "feuille", "ciseaux"]
assert all(gagnant(c, c) == "égalité" for c in coups), "Deux coups identiques : égalité."
assert gagnant("pierre", "ciseaux") == "joueur 1" and gagnant("ciseaux", "pierre") == "joueur 2", "La pierre bat les ciseaux."
assert gagnant("ciseaux", "feuille") == "joueur 1" and gagnant("feuille", "ciseaux") == "joueur 2", "Les ciseaux battent la feuille."
assert gagnant("feuille", "pierre") == "joueur 1" and gagnant("pierre", "feuille") == "joueur 2", "La feuille bat la pierre."
assert BAT == {"pierre": "ciseaux", "ciseaux": "feuille", "feuille": "pierre"}, "BAT associe chaque coup au coup qu'il bat."
assert _compte("gagnant", ast.If) <= 2, "Deux if au plus : le dictionnaire contient la règle."
assert _lignes("gagnant") <= 5, "Le corps de gagnant tient en 5 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-5-2" label="5.2 [Expert] - Le numéro du jour" type="python">
<Enonce>
### Le numéro du jour

La fonction `numero_jour(jour, mois, annee)` renvoie le numéro d'un jour dans l'année : le 1er janvier porte le numéro 1, le 1er février le numéro 32, le 31 décembre le numéro 365, ou 366 pour une année bissextile. Elle fait tout dans un seul bloc, difficile à relire et impossible à réutiliser.

Découper le programme en trois fonctions courtes, chacune avec une seule tâche :

- `bissextile(annee)` renvoie `True` si l'année est bissextile, en **1 ligne** (voir l'exercice 3.3) ;
- `jours_dans_mois(mois, annee)` renvoie le nombre de jours du mois, de 1 pour janvier à 12 pour décembre, en **3 lignes au plus**. Elle utilise une liste `JOURS` des durées des douze mois, définie avant les fonctions, et `bissextile` pour février ;
- `numero_jour(jour, mois, annee)` utilise `jours_dans_mois`, en **4 lignes au plus**.

Aucun `while` dans le programme.

```python
print(numero_jour(14, 7, 2026))  # 195
print(numero_jour(1, 3, 2024))   # 61
```

<Indices>
<Indice>

`JOURS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]`. Le mois numéro `mois` se trouve à l'indice `mois - 1`. Seul février d'une année bissextile fait exception.

</Indice>
<Indice>

Le numéro du jour, c'est `jour` plus le nombre de jours de chacun des mois qui précèdent : les mois de 1 à `mois - 1`, soit `range(1, mois)`.

</Indice>
<Indice>

```text
FONCTION jours_dans_mois(mois, annee)
    SI mois = 2 ET bissextile(annee) ALORS RENVOYER 29
    RENVOYER JOURS[mois - 1]

FONCTION numero_jour(jour, mois, annee)
    total ← jour
    POUR m ALLANT DE 1 À mois - 1
        total ← total + jours_dans_mois(m, annee)
    RENVOYER total
```

</Indice>
</Indices>

<Correction>

```python
JOURS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

def bissextile(annee):
    return annee % 4 == 0 and (annee % 100 != 0 or annee % 400 == 0)

def jours_dans_mois(mois, annee):
    if mois == 2 and bissextile(annee):
        return 29
    return JOURS[mois - 1]

def numero_jour(jour, mois, annee):
    total = jour
    for m in range(1, mois):
        total += jours_dans_mois(m, annee)
    return total
```

</Correction>
</Enonce>
<CodeDepart>

```python
def numero_jour(jour, mois, annee):
    total = 0
    m = 1
    while m < mois:
        if m == 1 or m == 3 or m == 5 or m == 7 or m == 8 or m == 10 or m == 12:
            total = total + 31
        elif m == 4 or m == 6 or m == 9 or m == 11:
            total = total + 30
        else:
            if annee % 4 == 0:
                if annee % 100 == 0:
                    if annee % 400 == 0:
                        total = total + 29
                    else:
                        total = total + 28
                else:
                    total = total + 29
            else:
                total = total + 28
        m = m + 1
    total = total + jour
    return total
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
assert bissextile(2024) is True and bissextile(1900) is False and bissextile(2000) is True, "bissextile applique la règle des années bissextiles."
assert jours_dans_mois(1, 2026) == 31 and jours_dans_mois(4, 2026) == 30 and jours_dans_mois(12, 2026) == 31, "Janvier : 31 jours, avril : 30, décembre : 31."
assert jours_dans_mois(2, 2026) == 28 and jours_dans_mois(2, 2024) == 29, "Février : 28 jours, 29 les années bissextiles."
assert numero_jour(1, 1, 2025) == 1 and numero_jour(1, 2, 2025) == 32, "Le 1er janvier porte le numéro 1, le 1er février le numéro 32."
assert numero_jour(31, 12, 2025) == 365 and numero_jour(31, 12, 2024) == 366, "Le 31 décembre : 365, ou 366 une année bissextile."
assert numero_jour(1, 3, 2023) == 60 and numero_jour(1, 3, 2024) == 61, "Le 1er mars : 60, ou 61 une année bissextile."
assert numero_jour(1, 3, 1900) == 60 and numero_jour(1, 3, 2000) == 61, "1900 n'est pas bissextile, 2000 l'est."
assert numero_jour(14, 7, 2026) == 195, "numero_jour(14, 7, 2026) renvoie 195."
assert JOURS == [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], "JOURS donne les durées des douze mois."
assert "jours_dans_mois(" in _texte("numero_jour"), "numero_jour utilise jours_dans_mois."
assert not any(isinstance(n, ast.While) for n in ast.walk(_ARBRE)), "Aucun while dans le programme."
assert _lignes("bissextile") <= 1, "Le corps de bissextile tient en 1 ligne."
assert _lignes("jours_dans_mois") <= 3, "Le corps de jours_dans_mois tient en 3 lignes au plus."
assert _lignes("numero_jour") <= 4, "Le corps de numero_jour tient en 4 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if ou du for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-opti-6-1" label="6.1 [Mini-projet] - Le conseil de classe" type="python">
<Enonce>
### Le conseil de classe

**Contexte.** Avant le conseil de classe, un programme prépare le bilan : la moyenne et la mention de chaque élève, la moyenne de la classe, le nombre d'élèves admis et le major. Le programme de l'éditeur fonctionne, mais il a été écrit d'un seul bloc : les moyennes sont recalculées trois fois, la règle des mentions est écrite avec des `and` partout, et les indices sont utilisés là où ils ne servent à rien.

**Les données** : le dictionnaire `classe` associe à chaque élève la liste de ses notes.

**Affichage attendu**, qui ne doit pas changer :

```text
Alice : 14.67 - Bien
Bilal : 9.33 - Non admis
Chloé : 12.0 - Assez bien
Dylan : 10.67 - Admis
Emma : 17.67 - Très bien
Moyenne de la classe : 12.87
Admis : 4 sur 5
Major : Emma
```

**Les fonctions à écrire**, avec le nombre maximal de lignes de leur corps :

- `moyenne(notes)` renvoie la moyenne d'une liste de notes, non arrondie (**1 ligne**) ;
- `mention(moyenne)` renvoie la mention, avec les seuils de l'exercice 0.4 (**9 lignes**). Comme `moyenne` est aussi le nom d'une fonction, on peut appeler ce paramètre `valeur` ;
- `ligne_bulletin(nom, notes)` renvoie la ligne du bulletin d'un élève, par exemple `"Alice : 14.67 - Bien"`. La moyenne y est arrondie à deux décimales avec `round(..., 2)`, mais la mention se calcule sur la moyenne non arrondie (**2 lignes**) ;
- `moyennes(classe)` renvoie un dictionnaire qui associe à chaque élève sa moyenne non arrondie (**4 lignes**) ;
- `nombre_admis(classe)` renvoie le nombre d'élèves dont la moyenne est d'au moins 10 (**5 lignes**) ;
- `major(classe)` renvoie le nom de l'élève qui a la meilleure moyenne, le premier dans l'ordre du dictionnaire en cas d'égalité (**6 lignes**).

La moyenne de la classe est la moyenne des moyennes des élèves. Le programme principal ne fait plus que des appels et des affichages, et le programme entier tient en **50 lignes au plus**, sans compter les lignes vides, les commentaires ni les docstrings. Le texte `"Très bien"` n'apparaît qu'une fois dans le programme.

<Indices>
<Indice>

Commencer par `moyenne` et `mention` : ce sont les exercices 1.1 et 0.4. Toutes les autres fonctions les utilisent. `moyennes(classe)` parcourt `classe.items()` et range `moyenne(notes)` sous chaque nom.

</Indice>
<Indice>

`nombre_admis` et `major` parcourent le dictionnaire renvoyé par `moyennes(classe)`, ce qui évite de recalculer les moyennes à la main. `major` garde le meilleur nom et la meilleure moyenne, comme `plus_frequent` dans l'exercice 4.3. La moyenne de la classe s'obtient avec `moyenne(list(moyennes(classe).values()))`.

</Indice>
<Indice>

```text
FONCTION ligne_bulletin(nom, notes)
    m ← moyenne(notes)
    RENVOYER nom + " : " + arrondi(m, 2) + " - " + mention(m)

POUR CHAQUE (nom, notes) DE classe.items()
    AFFICHER ligne_bulletin(nom, notes)
AFFICHER "Moyenne de la classe :", arrondi(moyenne des moyennes, 2)
AFFICHER "Admis :", nombre_admis(classe), "sur", longueur(classe)
AFFICHER "Major :", major(classe)
```

</Indice>
</Indices>

<Correction>

```python
def moyenne(notes):
    """Moyenne d'une liste de notes non vide."""
    return sum(notes) / len(notes)

def mention(valeur):
    """Mention obtenue avec la moyenne valeur."""
    if valeur >= 16:
        return "Très bien"
    if valeur >= 14:
        return "Bien"
    if valeur >= 12:
        return "Assez bien"
    if valeur >= 10:
        return "Admis"
    return "Non admis"

def ligne_bulletin(nom, notes):
    """Ligne du bulletin : nom, moyenne arrondie et mention."""
    m = moyenne(notes)
    return nom + " : " + str(round(m, 2)) + " - " + mention(m)

def moyennes(classe):
    """Dictionnaire nom -> moyenne non arrondie."""
    resultat = {}
    for nom, notes in classe.items():
        resultat[nom] = moyenne(notes)
    return resultat

def nombre_admis(classe):
    """Nombre d'élèves dont la moyenne est d'au moins 10."""
    compteur = 0
    for m in moyennes(classe).values():
        if m >= 10:
            compteur += 1
    return compteur

def major(classe):
    """Nom de l'élève qui a la meilleure moyenne (le premier en cas d'égalité)."""
    meilleur, record = "", -1
    for nom, m in moyennes(classe).items():
        if m > record:
            meilleur, record = nom, m
    return meilleur

classe = {
    "Alice": [15, 17, 12],
    "Bilal": [8, 11, 9],
    "Chloé": [13, 12, 11],
    "Dylan": [9, 11, 12],
    "Emma": [18, 16, 19],
}

for nom, notes in classe.items():
    print(ligne_bulletin(nom, notes))
print("Moyenne de la classe :", round(moyenne(list(moyennes(classe).values())), 2))
print("Admis :", nombre_admis(classe), "sur", len(classe))
print("Major :", major(classe))
```

</Correction>
</Enonce>
<CodeDepart>

```python
classe = {
    "Alice": [15, 17, 12],
    "Bilal": [8, 11, 9],
    "Chloé": [13, 12, 11],
    "Dylan": [9, 11, 12],
    "Emma": [18, 16, 19],
}

noms = list(classe.keys())

# Bulletin de chaque élève
for i in range(len(noms)):
    nom = noms[i]
    notes = classe[nom]
    total = 0
    for j in range(len(notes)):
        total = total + notes[j]
    moy = total / len(notes)
    if moy >= 16:
        texte_mention = "Très bien"
    if moy >= 14 and moy < 16:
        texte_mention = "Bien"
    if moy >= 12 and moy < 14:
        texte_mention = "Assez bien"
    if moy >= 10 and moy < 12:
        texte_mention = "Admis"
    if moy < 10:
        texte_mention = "Non admis"
    print(nom + " : " + str(round(moy, 2)) + " - " + texte_mention)

# Moyenne de la classe
somme_moyennes = 0
for i in range(len(noms)):
    notes = classe[noms[i]]
    total = 0
    for j in range(len(notes)):
        total = total + notes[j]
    somme_moyennes = somme_moyennes + total / len(notes)
print("Moyenne de la classe :", round(somme_moyennes / len(noms), 2))

# Nombre d'admis
admis = 0
for i in range(len(noms)):
    notes = classe[noms[i]]
    total = 0
    for j in range(len(notes)):
        total = total + notes[j]
    est_admis = False
    if total / len(notes) >= 10:
        est_admis = True
    if est_admis == True:
        admis = admis + 1
print("Admis :", admis, "sur", len(noms))

# Major de la classe
meilleur_nom = ""
meilleure_moyenne = -1
for i in range(len(noms)):
    notes = classe[noms[i]]
    total = 0
    for j in range(len(notes)):
        total = total + notes[j]
    if total / len(notes) > meilleure_moyenne:
        meilleure_moyenne = total / len(notes)
        meilleur_nom = noms[i]
print("Major :", meilleur_nom)
```

</CodeDepart>
<Verification>

```python
import ast, io, re, tokenize
_ARBRE = ast.parse(PROGRAMME)
def _fonction(nom):
    for noeud in ast.walk(_ARBRE):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _texte(nom):
    f = _fonction(nom)
    return "" if f is None else ast.get_source_segment(PROGRAMME, f)
def _compte(nom, *types):
    f = _fonction(nom)
    return 99 if f is None else sum(isinstance(n, types) for n in ast.walk(f))
def _compter_lignes(debut, fin):
    docs = set()
    for n in ast.walk(_ARBRE):
        if isinstance(n, (ast.Module, ast.ClassDef, ast.FunctionDef)) and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant) and isinstance(n.body[0].value.value, str):
            docs.update(range(n.body[0].lineno, n.body[0].end_lineno + 1))
    lignes = PROGRAMME.splitlines()
    return len([i for i in range(debut, fin + 1) if lignes[i - 1].strip() and not lignes[i - 1].strip().startswith("#") and i not in docs])
def _lignes(nom):
    f = _fonction(nom)
    return 99 if f is None else _compter_lignes(f.body[0].lineno, f.end_lineno)
def _une_par_ligne():
    jetons = [j for j in tokenize.generate_tokens(io.StringIO(PROGRAMME).readline) if j.type not in (tokenize.COMMENT, tokenize.NL)]
    niveau = 0
    for j, suivant in zip(jetons, jetons[1:]):
        if j.type != tokenize.OP:
            continue
        if j.string in "([{":
            niveau += 1
        elif j.string in ")]}":
            niveau -= 1
        elif j.string == ";" or (j.string == ":" and niveau == 0 and suivant.type != tokenize.NEWLINE):
            return False
    return True
attendu = """Alice : 14.67 - Bien
Bilal : 9.33 - Non admis
Chloé : 12.0 - Assez bien
Dylan : 10.67 - Admis
Emma : 17.67 - Très bien
Moyenne de la classe : 12.87
Admis : 4 sur 5
Major : Emma"""
autre = {"Yanis": [10, 10], "Zélie": [20, 18], "Wassim": [4, 6], "Vera": [19, 19]}
assert SORTIE.strip() == attendu, "L'affichage reste exactement le même."
assert moyenne([12, 15, 9]) == 12.0 and abs(moyenne([15, 17, 12]) - 44 / 3) < 1e-9, "moyenne renvoie la moyenne non arrondie."
assert [mention(v) for v in [16, 14, 12, 10, 9.99]] == ["Très bien", "Bien", "Assez bien", "Admis", "Non admis"], "mention applique les seuils 16, 14, 12 et 10."
assert ligne_bulletin("Alice", [15, 17, 12]) == "Alice : 14.67 - Bien", "ligne_bulletin('Alice', [15, 17, 12]) renvoie 'Alice : 14.67 - Bien'."
assert ligne_bulletin("Ugo", [12, 11.996]) == "Ugo : 12.0 - Admis", "La mention se calcule sur la moyenne non arrondie : 11.998 donne Admis."
assert moyennes({"Yanis": [10, 10], "Zélie": [20, 18]}) == {"Yanis": 10.0, "Zélie": 19.0}, "moyennes associe chaque élève à sa moyenne."
assert nombre_admis(autre) == 3 and nombre_admis({}) == 0, "nombre_admis compte les moyennes d'au moins 10."
assert major(autre) == "Zélie", "En cas d'égalité, le premier élève du dictionnaire est le major."
assert PROGRAMME.count("Très bien") == 1, "La règle des mentions n'est écrite qu'une fois."
assert "range(" not in PROGRAMME, "Plus de range : les boucles parcourent directement les valeurs ou les couples."
assert _lignes("moyenne") <= 1 and _lignes("mention") <= 9, "moyenne tient en 1 ligne, mention en 9 lignes au plus."
assert _lignes("ligne_bulletin") <= 2 and _lignes("moyennes") <= 4, "ligne_bulletin tient en 2 lignes, moyennes en 4 lignes au plus."
assert _lignes("nombre_admis") <= 5 and _lignes("major") <= 6, "nombre_admis tient en 5 lignes, major en 6 lignes au plus."
assert _compter_lignes(1, len(PROGRAMME.splitlines())) <= 50, "Le programme entier tient en 50 lignes au plus."
assert _une_par_ligne(), "Une seule instruction par ligne, sans ; ni bloc écrit sur la ligne du if ou du for."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
