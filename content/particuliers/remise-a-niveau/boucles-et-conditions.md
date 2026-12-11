---
title: 'Remise à niveau : les conditions et les boucles'
description: 'if, elif, else, for, while : comment Python les lit, ligne par ligne, avec des exercices du plus simple au moins simple.'
icon: "repeat"
chapter: Remise à niveau
level: particuliers
audience:
  accounts:
    - 8974fd59-476b-46fb-9f5c-6fe22f20a76a # Seyfeddine
    - 834347f5-72a7-44bf-85d0-be2202486910 # Soulemane
    - ef39055a-6e33-4585-b8ff-ce2cb1f1768b # Rama
    - b92e9d24-4161-4c26-addc-db50ae79c36d # Olivia
    - 1f08fcc3-f48a-4049-987e-056a6fd239a3 # Ludwig
    - 872771b2-6ed5-4b6f-9d07-b809bcd7b817 # Gabin
    - 84de1d9a-151a-487a-b4a8-bcbd9c8feb48 # Abdel Nour
    - 4161a26d-12ed-4af8-b274-ff144d770964 # Maxime
---

Cette fiche reprend **depuis le début** les deux outils qui servent dans presque tous les programmes : les **conditions** (`if`, `elif`, `else`) et les **boucles** (`for`, `while`). Le but n'est pas d'aller vite, mais de comprendre **ce que fait Python, ligne par ligne**, quand il lit un programme.

Chaque partie suit le même plan :

1. une explication, avec un exemple ;
2. un **pas à pas** : un tableau qui montre l'ordre dans lequel Python exécute les lignes et la valeur des variables à chaque étape ;
3. les **erreurs fréquentes** et comment les reconnaître ;
4. des exercices, du plus simple au moins simple.

Une méthode qui marche : **avant de cliquer sur Exécuter, deviner sur papier ce que le programme va afficher**, puis comparer. Quand la réponse est différente, c'est là qu'on apprend quelque chose. Le bouton **Exécuter** pose les questions de `input` dans une fenêtre ; le bouton **Vérifier** essaie le programme avec plusieurs réponses préparées à l'avance, pour contrôler tous les cas.

Tous les exemples se passent dans un petit jeu vidéo : un héros, des points de vie (PV), des pièces d'or et des monstres.

## Partie 1 : les conditions

### 1.1 Une condition est une question à laquelle on répond par vrai ou faux

Une **comparaison** est une question que l'on pose à Python. Il répond toujours par l'une de ces deux valeurs : `True` (vrai) ou `False` (faux). Ces deux valeurs s'appellent des **booléens**.

```python
pv = 25
print(pv < 30)     # Python remplace pv par 25 : 25 < 30 ? oui -> affiche True
print(pv == 100)   # 25 == 100 ? non -> affiche False
print(pv != 100)   # 25 est-il différent de 100 ? oui -> affiche True
```

| Question | Symbole | Exemple | Réponse |
|---|---|---|---|
| est égal à ? | `==` | `12 == 12` | `True` |
| est différent de ? | `!=` | `"épée" != "arc"` | `True` |
| est strictement plus petit ? | `<` | `25 < 30` | `True` |
| est strictement plus grand ? | `>` | `25 > 30` | `False` |
| est plus petit ou égal ? | `<=` | `30 <= 30` | `True` |
| est plus grand ou égal ? | `>=` | `14 >= 15` | `False` |

Trois points à bien retenir :

- **`=` et `==` ne font pas du tout la même chose.** Un seul `=` **range** une valeur dans une variable (`pv = 25`). Deux `==` **posent la question** « ces deux valeurs sont-elles égales ? » (`pv == 25`).
- « Strictement » veut dire « sans l'égalité » : `30 < 30` est faux, mais `30 <= 30` est vrai. Dans un énoncé, « au moins 10 » se traduit par `>= 10`, « moins de 10 » par `< 10`.
- Deux textes sont égaux seulement s'ils ont **exactement** les mêmes caractères : `"Link" == "link"` est faux (majuscule), `"oui" == "oui "` est faux (espace en plus).

**Attention à `input`** : `input` renvoie toujours du **texte**, même quand on tape un nombre. Pour comparer avec un nombre, il faut d'abord le convertir avec `int(...)` :

```python
pv = input("PV ? ")        # on tape 25 : pv vaut le texte "25"
print(pv < 30)             # erreur : on ne peut pas comparer un texte et un nombre

pv = int(input("PV ? "))   # on tape 25 : pv vaut le nombre 25
print(pv < 30)             # affiche True
```

### 1.2 `if` : faire quelque chose seulement si la condition est vraie

```python
pv = int(input("PV du héros ? "))
if pv < 30:
    print("Attention, PV faibles !")
    print("Boire une potion.")
print("Tour suivant.")
```

Comment Python lit ce programme :

1. Ligne 1 : il demande les PV et range le nombre dans `pv`.
2. Ligne 2 : il **calcule** la condition `pv < 30`. Le résultat est `True` ou `False`.
3. Si c'est `True`, il exécute **toutes les lignes décalées** sous le `if` (lignes 3 et 4), dans l'ordre.
4. Si c'est `False`, il **saute** toutes les lignes décalées et va directement à la première ligne qui n'est plus décalée.
5. Ligne 5 : elle n'est pas décalée, elle ne dépend donc pas du `if` : elle est exécutée **dans tous les cas**.

**Pas à pas avec `pv = 12`**

| Étape | Ligne | Ce que fait Python | Affichage |
|---|---|---|---|
| 1 | 1 | `pv` vaut `12` | |
| 2 | 2 | `12 < 30` vaut `True` : il entre dans le bloc | |
| 3 | 3 | affiche | `Attention, PV faibles !` |
| 4 | 4 | affiche | `Boire une potion.` |
| 5 | 5 | affiche | `Tour suivant.` |

**Pas à pas avec `pv = 80`**

| Étape | Ligne | Ce que fait Python | Affichage |
|---|---|---|---|
| 1 | 1 | `pv` vaut `80` | |
| 2 | 2 | `80 < 30` vaut `False` : il saute les lignes 3 et 4 | |
| 3 | 5 | affiche | `Tour suivant.` |

Les règles d'écriture :

- la ligne du `if` se termine par **deux points** `:` ;
- les lignes qui dépendent du `if` sont **décalées vers la droite de 4 espaces** (touche Tab) : c'est l'**indentation**. L'ensemble des lignes décalées s'appelle un **bloc** ;
- le bloc s'arrête à la première ligne qui n'est plus décalée.

**Le décalage change le sens du programme.** Ces deux programmes ne diffèrent que d'un décalage :

```python
pv = 80
if pv < 30:
    print("Boire une potion.")
    print("Tour suivant.")
```

```python
pv = 80
if pv < 30:
    print("Boire une potion.")
print("Tour suivant.")
```

Le premier n'affiche **rien** (les deux `print` sont dans le bloc, et la condition est fausse). Le second affiche `Tour suivant.` (le deuxième `print` est en dehors du bloc).

### 1.3 `else` : sinon, faire autre chose

`else` (« sinon ») donne un deuxième bloc, exécuté **seulement quand la condition est fausse**.

```python
mot = input("Mot de passe ? ")
if mot == "sésame":
    print("La porte s'ouvre.")
else:
    print("Mauvais mot de passe.")
print("Fin.")
```

- Si `mot == "sésame"` vaut `True` : Python exécute le premier bloc et **saute** le bloc du `else`.
- Si elle vaut `False` : il saute le premier bloc et exécute le bloc du `else`.
- **Un des deux blocs est toujours exécuté, jamais les deux.**

`else` n'a **jamais de condition** : on écrit `else:` tout seul, aligné avec le `if`.

### 1.4 `elif` : plusieurs cas, testés dans l'ordre

Quand il y a plus de deux cas, on enchaîne des `elif` (contraction de « else if », « sinon si »).

```python
points = int(input("Points du joueur ? "))
if points < 100:
    rang = "Bronze"
elif points < 500:
    rang = "Argent"
elif points < 1000:
    rang = "Or"
else:
    rang = "Diamant"
print(rang)
```

La règle la plus importante : **Python teste les conditions de haut en bas, et s'arrête à la première qui est vraie.** Il exécute ce seul bloc, puis saute **tous** les `elif` et le `else` qui suivent. Le `else` final ne sert que si **aucune** condition n'a été vraie.

**Pas à pas avec `points = 650`**

| Étape | Ligne | Condition testée | Résultat | Suite |
|---|---|---|---|---|
| 1 | 2 | `650 < 100` | `False` | on passe au `elif` suivant |
| 2 | 4 | `650 < 500` | `False` | on passe au `elif` suivant |
| 3 | 6 | `650 < 1000` | `True` | `rang = "Or"`, on saute le `else` |
| 4 | 10 | | | affiche `Or` |

À l'étape 3, on sait déjà que `points` n'est pas plus petit que 500 (sinon l'étape 2 aurait été vraie). C'est pour cela qu'on n'a pas besoin d'écrire `points >= 500 and points < 1000` : **l'ordre des tests fait le travail**.

**Erreur fréquente : mettre les tests dans le mauvais ordre.**

```python
if points < 1000:
    rang = "Or"
elif points < 100:
    rang = "Bronze"
```

Avec `points = 50`, le premier test `50 < 1000` est vrai : le joueur est classé « Or », et le test `points < 100` n'est **jamais** regardé.

**`if` … `if` … n'est pas la même chose que `if` … `elif` …** Avec plusieurs `if` séparés, Python teste **chacun** d'eux, même si un précédent était vrai. Avec `elif`, il s'arrête au premier vrai.

```python
pv = 10
if pv < 50:
    print("Blessé")
if pv < 20:
    print("En danger")
```

affiche les deux lignes `Blessé` et `En danger`, alors que :

```python
pv = 10
if pv < 50:
    print("Blessé")
elif pv < 20:
    print("En danger")
```

n'affiche que `Blessé`.

### 1.5 Combiner des conditions : `and`, `or`, `not`

| Opérateur | Se lit | Vrai quand… | Exemple vrai |
|---|---|---|---|
| `a and b` | a **et** b | les **deux** sont vraies | `5 > 3 and 2 < 4` |
| `a or b` | a **ou** b | **au moins une** des deux est vraie | `5 > 3 or 2 > 4` |
| `not a` | **non** a | a est fausse | `not 5 < 3` |

```python
niveau = int(input("Niveau ? "))
cle = input("As-tu la clé (oui/non) ? ")
if niveau >= 5 and cle == "oui":
    print("Entrée autorisée.")
else:
    print("Entrée refusée.")
```

Python calcule chaque comparaison, puis les combine. Avec `niveau = 7` et `cle = "non"` :

| Étape | Calcul | Résultat |
|---|---|---|
| 1 | `7 >= 5` | `True` |
| 2 | `"non" == "oui"` | `False` |
| 3 | `True and False` | `False` : on va dans le `else` |

**Erreur fréquente : la comparaison incomplète.**

```python
if arme == "épée" or "hache":     # FAUX : toujours vrai, quelle que soit l'arme
if arme == "épée" or arme == "hache":   # JUSTE : deux comparaisons complètes
```

Chaque côté du `or` (ou du `and`) doit être une comparaison **entière**.

Pour vérifier qu'un nombre est **entre** deux bornes, on combine deux comparaisons avec `and` : `n >= 1 and n <= 10`. Python accepte aussi l'écriture raccourcie `1 <= n <= 10`.

### 1.6 Les erreurs fréquentes et leurs messages

| Ce qui est écrit | Message de Python | Correction |
|---|---|---|
| `if pv < 30` (sans `:`) | `SyntaxError: expected ':'` | ajouter `:` à la fin |
| `print(...)` pas décalé sous le `if` | `IndentationError: expected an indented block` | décaler de 4 espaces |
| `if pv = 30:` | `SyntaxError: invalid syntax` | `==` pour comparer |
| `pv = input(...)` puis `pv < 30` | `TypeError: '<' not supported between instances of 'str' and 'int'` | `int(input(...))` |
| `else pv > 30:` | `SyntaxError` | `else:` n'a pas de condition, utiliser `elif` |

<ExerciseTabs courseId="ran-conditions" courseTitle="Conditions pas à pas">

<ExerciseSection id="ran-cond-1-1" label="1.1 [Introduction] - Vrai ou faux ?" type="python">
<Enonce>
### Vrai ou faux ?

On a rangé `pv = 40` et `nom = "Link"`. **Sans exécuter**, trouver si chaque question est vraie ou fausse, puis ranger la réponse (`True` ou `False`, sans guillemets) dans les variables `a`, `b`, `c`, `d` et `e`.

| Variable | Question |
|---|---|
| `a` | `pv > 40` |
| `b` | `pv >= 40` |
| `c` | `pv != 50` |
| `d` | `nom == "link"` |
| `e` | `pv * 2 == 80` |

Exemple pour commencer :

```python
a = False
```

<PostIt>

- `True` et `False` s'écrivent avec une majuscule et **sans guillemets**
- « strictement » : `>` ; « ou égal » : `>=`
- une majuscule de différence suffit pour que deux textes soient différents

</PostIt>

<Correction>

```python
a = False   # 40 > 40 : non, 40 n'est pas strictement plus grand que 40
b = True    # 40 >= 40 : oui, l'égalité est acceptée
c = True    # 40 est bien différent de 50
d = False   # "Link" et "link" : la majuscule fait la différence
e = True    # 40 * 2 vaut 80
```

</Correction>
</Enonce>
<Verification>

```python
for nom_var in ["a", "b", "c", "d", "e"]:
    assert nom_var in locals(), f"La variable {nom_var} n'est pas définie."
    assert isinstance(locals()[nom_var], bool), f"{nom_var} doit valoir True ou False, sans guillemets."
assert a is False, "a : 40 > 40 ? « Strictement plus grand » exclut l'égalité."
assert b is True, "b : 40 >= 40 ? « Plus grand ou égal » accepte l'égalité."
assert c is True, "c : 40 != 50 ? 40 est-il différent de 50 ?"
assert d is False, "d : \"Link\" == \"link\" ? Regarder la première lettre."
assert e is True, "e : 40 * 2 == 80 ? Python calcule d'abord 40 * 2."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-cond-1-2" label="1.2 [Introduction] - La potion" type="python">
<Enonce>
### La potion

**Demander les PV du héros (un nombre entier). S'ils sont strictement inférieurs à 30, afficher `Boire une potion.` Dans tous les cas, afficher ensuite `Tour suivant.`**

Exemple d'exécution avec peu de PV :

```text
PV du héros ? 12
Boire une potion.
Tour suivant.
```

Avec beaucoup de PV :

```text
PV du héros ? 80
Tour suivant.
```

<PostIt>

```python
if condition:
    ligne_decalee      # seulement si vrai
ligne_pas_decalee      # dans tous les cas
```

- `int(input(...))` pour obtenir un nombre
- `:` à la fin de la ligne du `if`

</PostIt>

<Correction>

```python
pv = int(input("PV du héros ? "))
if pv < 30:
    print("Boire une potion.")
print("Tour suivant.")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["12"]
assert "Boire une potion." in SORTIE, "Avec 12 PV, afficher : Boire une potion."
assert SORTIE.strip().splitlines()[-1].strip() == "Tour suivant.", "La dernière ligne affichée doit être : Tour suivant."
_, sortie = relancer(["80"])
assert "potion" not in sortie, "Avec 80 PV, il ne faut pas boire de potion."
assert "Tour suivant." in sortie, "Avec 80 PV, afficher quand même : Tour suivant. (cette ligne ne doit pas être décalée)"
_, sortie = relancer(["30"])
assert "potion" not in sortie, "Avec 30 PV pile, pas de potion : la condition est « strictement inférieurs à 30 »."
_, sortie = relancer(["29"])
assert "Boire une potion." in sortie, "Avec 29 PV, il faut boire une potion."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-cond-1-3" label="1.3 [Facile] - La porte du donjon" type="python">
<Enonce>
### La porte du donjon

**Demander le mot de passe. S'il vaut exactement `sésame`, afficher `La porte s'ouvre.`, sinon afficher `Mauvais mot de passe.`**

Exemple d'exécution :

```text
Mot de passe ? ouvre-toi
Mauvais mot de passe.
```

<PostIt>

```python
if condition:
    ...
else:
    ...
```

- le mot de passe est un texte : pas de `int(...)`
- le texte comparé s'écrit entre guillemets : `"sésame"`
- `else:` sans condition, aligné avec le `if`

</PostIt>

<Correction>

```python
mot = input("Mot de passe ? ")
if mot == "sésame":
    print("La porte s'ouvre.")
else:
    print("Mauvais mot de passe.")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["sésame"]
assert "La porte s'ouvre." in SORTIE, "Avec sésame, afficher : La porte s'ouvre."
assert "Mauvais" not in SORTIE, "Avec le bon mot de passe, ne pas afficher : Mauvais mot de passe."
for essai in ["ouvre-toi", "Sésame", "sesame"]:
    _, sortie = relancer([essai])
    assert "Mauvais mot de passe." in sortie, f"Avec {essai}, afficher : Mauvais mot de passe."
    assert "porte" not in sortie, f"Avec {essai}, la porte ne doit pas s'ouvrir."
assert "else" in PROGRAMME, "Utiliser else pour le cas du mauvais mot de passe."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-cond-1-4" label="1.4 [Facile] - if ou elif ?" type="python">
<Enonce>
### if ou elif ?

Voici deux programmes presque identiques. **Sans les exécuter**, trouver la valeur de `message` à la fin de chacun, puis la ranger dans `reponse_1` (programme 1) et `reponse_2` (programme 2).

Programme 1 :

```python
pv = 15
message = "En forme"
if pv < 50:
    message = "Blessé"
if pv < 20:
    message = "En danger"
if pv == 0:
    message = "K.O."
```

Programme 2 :

```python
pv = 15
if pv < 50:
    message = "Blessé"
elif pv < 20:
    message = "En danger"
else:
    message = "En forme"
```

Une fois les réponses écrites, on peut copier chaque programme dans l'éditeur et l'exécuter avec un `print(message)` à la fin, pour comprendre une éventuelle erreur.

<PostIt>

- plusieurs `if` : **chacun** est testé, et une variable peut être modifiée plusieurs fois
- `if` / `elif` : Python s'arrête à la **première** condition vraie
- faire le tableau : condition testée, `True` ou `False`, valeur de `message`

</PostIt>

<Correction>

```python
reponse_1 = "En danger"
reponse_2 = "Blessé"
```

Programme 1 : les trois `if` sont testés l'un après l'autre. `15 < 50` est vrai, `message` devient `"Blessé"` ; `15 < 20` est vrai aussi, `message` devient `"En danger"` ; `15 == 0` est faux, rien ne change.

Programme 2 : `15 < 50` est vrai, `message` devient `"Blessé"`, et Python **saute** le `elif` et le `else`. Le test `pv < 20` n'est jamais regardé : il faudrait le placer en premier.

</Correction>
</Enonce>
<Verification>

```python
assert "reponse_1" in locals(), "La variable reponse_1 n'est pas définie."
assert "reponse_2" in locals(), "La variable reponse_2 n'est pas définie."
assert reponse_1 == "En danger", "Programme 1 : les trois if sont testés l'un après l'autre. Que devient message après chacun ?"
assert reponse_2 == "Blessé", "Programme 2 : avec elif, Python s'arrête à la première condition vraie."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-cond-1-5" label="1.5 [Facile] - Le rang du joueur" type="python">
<Enonce>
### Le rang du joueur

**Demander le nombre de points du joueur (un entier), puis afficher son rang :**

| Points | Rang |
|---|---|
| moins de 100 | `Bronze` |
| de 100 à 499 | `Argent` |
| de 500 à 999 | `Or` |
| 1000 ou plus | `Diamant` |

Exemple d'exécution :

```text
Points du joueur ? 650
Or
```

<PostIt>

```python
if ...:
    ...
elif ...:
    ...
elif ...:
    ...
else:
    ...
```

- tester les rangs **du plus petit au plus grand**
- chaque `elif` sait déjà que les tests du dessus étaient faux
- « moins de 100 » : `< 100`

</PostIt>

<Correction>

```python
points = int(input("Points du joueur ? "))
if points < 100:
    print("Bronze")
elif points < 500:
    print("Argent")
elif points < 1000:
    print("Or")
else:
    print("Diamant")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["650"]
assert "Or" in SORTIE, "Avec 650 points, afficher : Or"
for pts, attendu in [("0", "Bronze"), ("99", "Bronze"), ("100", "Argent"), ("499", "Argent"), ("500", "Or"), ("999", "Or"), ("1000", "Diamant"), ("5000", "Diamant")]:
    _, sortie = relancer([pts])
    rangs = [r for r in ["Bronze", "Argent", "Or", "Diamant"] if r in sortie]
    assert rangs == [attendu], f"Avec {pts} points, afficher seulement : {attendu}"
assert "elif" in PROGRAMME, "Utiliser elif pour enchaîner les cas."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-cond-1-6" label="1.6 [Facile] - L'entrée du donjon" type="python">
<Enonce>
### L'entrée du donjon

**Pour entrer dans le donjon, il faut être au moins niveau 5 et avoir la clé. Demander le niveau (un entier), puis demander `As-tu la clé (oui/non) ? `. Afficher `Entrée autorisée.` si les deux conditions sont remplies, et `Entrée refusée.` sinon.**

Exemple d'exécution :

```text
Niveau ? 7
As-tu la clé (oui/non) ? non
Entrée refusée.
```

<PostIt>

- `and` : les **deux** conditions doivent être vraies
- « au moins 5 » : `>= 5`
- chaque côté du `and` est une comparaison complète

</PostIt>

<Correction>

```python
niveau = int(input("Niveau ? "))
cle = input("As-tu la clé (oui/non) ? ")
if niveau >= 5 and cle == "oui":
    print("Entrée autorisée.")
else:
    print("Entrée refusée.")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["7", "non"]
assert "Entrée refusée." in SORTIE, "Niveau 7 sans la clé : Entrée refusée."
for niv, cle, attendu in [("7", "oui", "Entrée autorisée."), ("5", "oui", "Entrée autorisée."), ("4", "oui", "Entrée refusée."), ("2", "non", "Entrée refusée."), ("12", "non", "Entrée refusée.")]:
    _, sortie = relancer([niv, cle])
    assert attendu in sortie, f"Niveau {niv}, clé : {cle} → {attendu}"
    autre = "Entrée refusée." if attendu == "Entrée autorisée." else "Entrée autorisée."
    assert autre not in sortie, f"Niveau {niv}, clé : {cle} → seulement {attendu}"
assert "and" in PROGRAMME, "Combiner les deux conditions avec and."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-cond-1-7" label="1.7 [Moyen] - Le bonus du week-end" type="python">
<Enonce>
### Le bonus du week-end

**Le samedi et le dimanche, l'expérience gagnée est doublée. Demander le jour (en minuscules), puis afficher `XP doublée !` si c'est `samedi` ou `dimanche`, et `XP normale.` sinon.**

Exemple d'exécution :

```text
Quel jour ? dimanche
XP doublée !
```

<PostIt>

- `or` : **au moins une** des deux conditions est vraie
- piège : `jour == "samedi" or "dimanche"` est **toujours** vrai
- écrire `jour == ...` des deux côtés du `or`

</PostIt>

<Correction>

```python
jour = input("Quel jour ? ")
if jour == "samedi" or jour == "dimanche":
    print("XP doublée !")
else:
    print("XP normale.")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["dimanche"]
assert "XP doublée !" in SORTIE, "Le dimanche : XP doublée !"
_, sortie = relancer(["samedi"])
assert "XP doublée !" in sortie, "Le samedi : XP doublée !"
for j in ["lundi", "mercredi", "vendredi"]:
    _, sortie = relancer([j])
    assert "XP normale." in sortie and "doublée" not in sortie, f"Le {j} : XP normale. (Si tout est doublé, relire le piège du post-it.)"
assert "or" in PROGRAMME, "Combiner les deux jours avec or."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-cond-1-8" label="1.8 [Moyen] - Réparer le programme" type="python">
<Enonce>
### Réparer le programme

Le boss se débloque à partir du **niveau 10**. Ce programme devait afficher `Boss débloqué !` à partir du niveau 10, et sinon le nombre de niveaux qui manquent, mais il contient **cinq erreurs**.

```python
niveau = input("Niveau du héros ? ")
if niveau = 10
print("Boss débloqué !")
else:
    print("Encore", 10 - niveau, "niveaux.")
```

**Copier le programme dans l'éditeur et le corriger.** Exécuter après chaque correction : le message d'erreur de Python indique la ligne qui pose problème.

Exemple d'exécution du programme corrigé :

```text
Niveau du héros ? 7
Encore 3 niveaux.
```

<PostIt>

- le tableau des erreurs fréquentes (partie 1.6) aide à lire les messages
- `input` donne du texte : `10 - "7"` est impossible
- « à partir du niveau 10 » : 10, 11, 12… tous débloquent le boss

</PostIt>

<Indices>
<Indice>

Deux erreurs sont sur la ligne du `if` : le signe de comparaison et la fin de ligne.

</Indice>
<Indice>

Les cinq erreurs : `int(...)` manquant ligne 1 ; `=` au lieu d'une comparaison ; `:` manquant ; `print` pas décalé ; `==` ne suffit pas, il faut `>=` (sinon le niveau 12 n'aurait pas le boss).

</Indice>
</Indices>

<Correction>

```python
niveau = int(input("Niveau du héros ? "))
if niveau >= 10:
    print("Boss débloqué !")
else:
    print("Encore", 10 - niveau, "niveaux.")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["7"]
assert "Encore 3 niveaux." in SORTIE, "Au niveau 7, afficher : Encore 3 niveaux."
_, sortie = relancer(["10"])
assert "Boss débloqué !" in sortie, "Au niveau 10, afficher : Boss débloqué !"
_, sortie = relancer(["15"])
assert "Boss débloqué !" in sortie and "Encore" not in sortie, "Au niveau 15 aussi, le boss est débloqué : « à partir du niveau 10 »."
_, sortie = relancer(["1"])
assert "Encore 9 niveaux." in sortie and "Boss" not in sortie, "Au niveau 1, afficher : Encore 9 niveaux."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## Partie 2 : la boucle `for`

### 2.1 Pourquoi une boucle ?

Pour afficher cinq fois `Attaque !`, on pourrait écrire cinq fois la même ligne. Mais pour 100 fois, ou pour un nombre de fois que l'utilisateur choisit, c'est impossible. Une **boucle** répète un bloc de lignes autant de fois qu'on le demande.

```python
for i in range(5):
    print("Attaque !")
print("Le combat est fini.")
```

Comment Python lit ce programme :

1. `range(5)` fabrique la suite des nombres `0, 1, 2, 3, 4` (5 nombres, **en commençant à 0**).
2. Python range le premier nombre dans `i` (`i = 0`), puis exécute le bloc décalé : c'est le **premier tour**.
3. Arrivé au bout du bloc, il **remonte** à la ligne du `for`, range le nombre suivant dans `i` (`i = 1`), et exécute de nouveau le bloc.
4. Il recommence jusqu'au dernier nombre (`i = 4`).
5. Quand il n'y a plus de nombre, la boucle est finie : Python passe à la première ligne non décalée (`Le combat est fini.`), qui n'est exécutée **qu'une seule fois**.

Comme pour le `if`, la ligne du `for` se termine par `:` et le bloc répété est **décalé**.

### 2.2 La variable de boucle

À chaque tour, la variable (ici `i`) prend une nouvelle valeur. On peut s'en servir dans le bloc :

```python
for i in range(4):
    print("Tour numéro", i)
```

| Tour | Valeur de `i` | Affichage |
|---|---|---|
| 1 | `0` | `Tour numéro 0` |
| 2 | `1` | `Tour numéro 1` |
| 3 | `2` | `Tour numéro 2` |
| 4 | `3` | `Tour numéro 3` |

Il y a bien **4 tours**, mais `i` va de 0 à **3** : le nombre écrit dans `range` n'est **jamais atteint**.

### 2.3 Les trois façons d'écrire `range`

| Écriture | Nombres obtenus | À retenir |
|---|---|---|
| `range(5)` | `0, 1, 2, 3, 4` | de 0 jusqu'à 5 **exclu** |
| `range(1, 6)` | `1, 2, 3, 4, 5` | du premier **inclus** au second **exclu** |
| `range(2, 11, 2)` | `2, 4, 6, 8, 10` | le troisième nombre est le **pas** (de 2 en 2) |
| `range(10, 0, -1)` | `10, 9, 8, …, 1` | un pas négatif fait **descendre** |
| `range(5, 5)` | rien | aucun tour |

Pour aller de 1 à `n` **inclus**, on écrit donc `range(1, n + 1)`.

### 2.4 Accumuler : la somme qui grossit à chaque tour

Très souvent, une boucle sert à **calculer un total**. On utilise une variable, l'**accumulateur**, qui part de 0 **avant** la boucle et à laquelle on ajoute quelque chose à **chaque tour**.

```python
total = 0
for i in range(1, 5):
    total = total + i
print(total)
```

La ligne `total = total + i` se lit de droite à gauche : Python calcule d'abord `total + i` avec l'**ancienne** valeur de `total`, puis range le résultat dans `total`.

**Pas à pas** (un **tableau de suivi** : une ligne par tour, une colonne par variable) :

| Moment | `i` | Calcul | `total` après |
|---|---|---|---|
| avant la boucle | | | `0` |
| tour 1 | `1` | `0 + 1` | `1` |
| tour 2 | `2` | `1 + 2` | `3` |
| tour 3 | `3` | `3 + 3` | `6` |
| tour 4 | `4` | `6 + 4` | `10` |
| après la boucle | | | affiche `10` |

**Erreur fréquente : remettre l'accumulateur à 0 dans la boucle.**

```python
for i in range(1, 5):
    total = 0                 # remis à 0 à CHAQUE tour !
    total = total + i
print(total)                  # affiche 4, pas 10
```

**Autre erreur fréquente : `print` dans la boucle au lieu d'après.** Un `print` décalé est répété à chaque tour (il affiche `1`, `3`, `6`, `10`) ; un `print` pas décalé n'affiche que le résultat final.

### 2.5 Compter : une condition dans une boucle

On peut mettre un `if` **dans** le bloc d'une boucle. Il est alors testé **à chaque tour**. Pour compter, on utilise un **compteur** : il part de 0 et augmente de 1 quand la condition est vraie.

```python
compteur = 0
for i in range(1, 11):
    if i % 3 == 0:            # i est-il un multiple de 3 ?
        compteur = compteur + 1
print(compteur)               # affiche 3 (3, 6 et 9)
```

Attention aux **deux niveaux de décalage** : le `if` est décalé une fois (il est dans le `for`), et `compteur = compteur + 1` est décalé deux fois (il est dans le `if`, lui-même dans le `for`).

### 2.6 Parcourir un texte lettre par lettre

Un `for` peut aussi parcourir un texte : la variable prend alors **chaque caractère**, l'un après l'autre.

```python
mot = "orc"
for lettre in mot:
    print(lettre)
```

| Tour | `lettre` | Affichage |
|---|---|---|
| 1 | `"o"` | `o` |
| 2 | `"r"` | `r` |
| 3 | `"c"` | `c` |

Pour savoir si une lettre fait partie d'un groupe de lettres, on utilise `in` : `lettre in "aeiouy"` vaut `True` si `lettre` est une voyelle.

### 2.7 Demander plusieurs valeurs

Un `input` placé **dans** la boucle est posé à chaque tour :

```python
total = 0
for i in range(3):
    pieces = int(input("Pièces dans le coffre ? "))
    total = total + pieces
print("Total :", total)
```

<ExerciseTabs courseId="ran-for" courseTitle="La boucle for pas à pas">

<ExerciseSection id="ran-for-2-1" label="2.1 [Introduction] - Combien de tours ?" type="python">
<Enonce>
### Combien de tours ?

**Sans exécuter**, répondre aux questions sur ce programme :

```python
for i in range(3, 7):
    print(i)
print("Fini")
```

- `premier` : le premier nombre affiché ;
- `dernier` : le dernier **nombre** affiché ;
- `tours` : le nombre de tours de boucle ;
- `nb_fini` : le nombre de fois où `Fini` est affiché.

Ranger les quatre réponses (des nombres) dans ces variables.

<PostIt>

- `range(a, b)` : de `a` **inclus** à `b` **exclu**
- la ligne non décalée est après la boucle
- écrire la liste des valeurs de `i`, puis compter

</PostIt>

<Correction>

```python
premier = 3
dernier = 6
tours = 4
nb_fini = 1
```

`i` prend les valeurs 3, 4, 5, 6 (le 7 est exclu) : 4 tours. `print("Fini")` n'est pas décalé : il est exécuté une seule fois, après la boucle.

</Correction>
</Enonce>
<Verification>

```python
for nom_var in ["premier", "dernier", "tours", "nb_fini"]:
    assert nom_var in locals(), f"La variable {nom_var} n'est pas définie."
assert premier == 3, "premier : range(3, 7) commence à 3."
assert dernier == 6, "dernier : le second nombre de range est exclu."
assert tours == 4, "tours : compter les valeurs 3, 4, 5, 6."
assert nb_fini == 1, "nb_fini : print(\"Fini\") n'est pas décalé, il n'est pas dans la boucle."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-for-2-2" label="2.2 [Introduction] - Cri de guerre" type="python">
<Enonce>
### Cri de guerre

**Afficher 5 fois `Attaque !`, puis une seule fois `Le monstre recule.`** Le programme ne doit contenir **qu'un seul** `print("Attaque !")` : c'est la boucle qui le répète.

Exemple d'exécution :

```text
Attaque !
Attaque !
Attaque !
Attaque !
Attaque !
Le monstre recule.
```

<PostIt>

```python
for i in range(5):
    ligne_repetee
ligne_apres_la_boucle
```

- `range(5)` : 5 tours
- la dernière ligne n'est **pas** décalée

</PostIt>

<Correction>

```python
for i in range(5):
    print("Attaque !")
print("Le monstre recule.")
```

</Correction>
</Enonce>
<Verification>

```python
lignes = [l.strip() for l in SORTIE.strip().splitlines()]
assert lignes.count("Attaque !") == 5, f"Afficher exactement 5 fois Attaque ! (ici : {lignes.count('Attaque !')} fois)."
assert lignes.count("Le monstre recule.") == 1, "Afficher une seule fois : Le monstre recule. (cette ligne ne doit pas être décalée)"
assert lignes[-1] == "Le monstre recule.", "Le monstre recule. s'affiche à la fin, après les 5 attaques."
assert "for" in PROGRAMME, "Utiliser une boucle for."
assert PROGRAMME.count("Attaque") == 1, "Écrire Attaque ! une seule fois dans le programme : c'est la boucle qui répète."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-for-2-3" label="2.3 [Introduction] - Compte à rebours" type="python">
<Enonce>
### Compte à rebours

**Afficher les nombres de 10 à 1, un par ligne, puis `Partez !`.**

Exemple d'exécution (début et fin) :

```text
10
9
8
...
2
1
Partez !
```

<PostIt>

- `range(debut, fin, pas)` avec un **pas négatif** pour descendre
- la valeur de fin est **exclue** : pour s'arrêter à 1, la fin est 0
- `print(i)` affiche la valeur de la variable de boucle

</PostIt>

<Correction>

```python
for i in range(10, 0, -1):
    print(i)
print("Partez !")
```

</Correction>
</Enonce>
<Verification>

```python
lignes = [l.strip() for l in SORTIE.strip().splitlines()]
attendu = ["10", "9", "8", "7", "6", "5", "4", "3", "2", "1", "Partez !"]
assert lignes[:1] == ["10"], "Le premier nombre affiché doit être 10."
assert "0" not in lignes, "Le compte s'arrête à 1 : ne pas afficher 0."
assert lignes == attendu, "Afficher 10, 9, …, 1 (un par ligne), puis Partez !"
assert "for" in PROGRAMME, "Utiliser une boucle for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-for-2-4" label="2.4 [Facile] - Table de multiplication" type="python">
<Enonce>
### Table de multiplication

**Demander un nombre `n` (un entier), puis afficher sa table de multiplication de 1 à 10, sous la forme `7 x 1 = 7`.**

Exemple d'exécution (début) :

```text
Quelle table ? 7
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
...
7 x 10 = 70
```

<PostIt>

- `range(1, 11)` : de 1 à 10 inclus
- `print(n, "x", i, "=", n * i)` : la virgule met un espace entre chaque morceau
- `n` ne change pas, c'est `i` qui change à chaque tour

</PostIt>

<Correction>

```python
n = int(input("Quelle table ? "))
for i in range(1, 11):
    print(n, "x", i, "=", n * i)
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["7"]
assert "7 x 1 = 7" in SORTIE, "Première ligne : 7 x 1 = 7"
assert "7 x 10 = 70" in SORTIE, "Dernière ligne : 7 x 10 = 70 (range(1, 11) va jusqu'à 10)."
assert "7 x 0" not in SORTIE, "La table commence à 1, pas à 0."
assert "7 x 11" not in SORTIE, "La table s'arrête à 10."
_, sortie = relancer(["3"])
for i in range(1, 11):
    assert f"3 x {i} = {3 * i}" in sortie, f"Pour la table de 3, afficher : 3 x {i} = {3 * i}"
assert "for" in PROGRAMME, "Utiliser une boucle for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-for-2-5" label="2.5 [Facile] - Le tableau de suivi" type="python">
<Enonce>
### Le tableau de suivi

**Sans exécuter**, remplir sur papier le tableau de suivi de ce programme, puis répondre :

```python
x = 1
for i in range(4):
    x = x * 3
```

| Moment | `i` | Calcul | `x` après |
|---|---|---|---|
| avant la boucle | | | `1` |
| tour 1 | ? | ? | ? |
| tour 2 | ? | ? | ? |
| … | | | |

- `x_final` : la valeur de `x` à la fin ;
- `i_final` : la valeur de `i` au dernier tour.

<PostIt>

- `range(4)` : `i` vaut 0, 1, 2, 3
- `x = x * 3` : calculer avec l'**ancienne** valeur de `x`
- une ligne du tableau par tour

</PostIt>

<Correction>

| Moment | `i` | Calcul | `x` après |
|---|---|---|---|
| avant la boucle | | | `1` |
| tour 1 | `0` | `1 * 3` | `3` |
| tour 2 | `1` | `3 * 3` | `9` |
| tour 3 | `2` | `9 * 3` | `27` |
| tour 4 | `3` | `27 * 3` | `81` |

```python
x_final = 81
i_final = 3
```

</Correction>
</Enonce>
<Verification>

```python
assert "x_final" in locals(), "La variable x_final n'est pas définie."
assert "i_final" in locals(), "La variable i_final n'est pas définie."
assert i_final == 3, "i_final : range(4) donne 0, 1, 2, 3 ; le 4 n'est jamais atteint."
assert x_final != 27, "x_final : il y a 4 tours, pas 3 (le tour où i vaut 0 compte aussi)."
assert x_final == 81, "x_final : faire le tableau tour par tour, x est multiplié par 3 à chaque tour."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-for-2-6" label="2.6 [Facile] - Le butin des coffres" type="python">
<Enonce>
### Le butin des coffres

**Demander combien de coffres le héros a ouverts. Puis, pour chaque coffre, demander le nombre de pièces trouvées. Afficher enfin `Total : ` suivi du nombre total de pièces.**

Exemple d'exécution :

```text
Combien de coffres ? 3
Pièces dans le coffre ? 12
Pièces dans le coffre ? 5
Pièces dans le coffre ? 30
Total : 47
```

<PostIt>

- l'accumulateur `total = 0` **avant** la boucle
- l'`input` des pièces est **dans** la boucle : il est posé à chaque tour
- le `print` du total est **après** la boucle (pas décalé)

</PostIt>

<Correction>

```python
n = int(input("Combien de coffres ? "))
total = 0
for i in range(n):
    pieces = int(input("Pièces dans le coffre ? "))
    total = total + pieces
print("Total :", total)
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["3", "12", "5", "30"]
assert "Total : 47" in SORTIE, "Avec 12, 5 et 30 pièces, afficher : Total : 47"
assert SORTIE.count("Total") == 1, "Afficher le total une seule fois, après la boucle."
_, sortie = relancer(["5", "1", "2", "3", "4", "5"])
assert "Total : 15" in sortie, "Avec 5 coffres de 1, 2, 3, 4 et 5 pièces : Total : 15"
_, sortie = relancer(["0"])
assert "Total : 0" in sortie, "Sans coffre : Total : 0"
assert "for" in PROGRAMME, "Utiliser une boucle for."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-for-2-7" label="2.7 [Moyen] - Compter les voyelles" type="python">
<Enonce>
### Compter les voyelles

**Demander le nom du héros, puis afficher le nombre de voyelles qu'il contient (`a`, `e`, `i`, `o`, `u`, `y`, en minuscules).**

Exemple d'exécution :

```text
Nom du héros ? aragorn
3 voyelles
```

<PostIt>

- `for lettre in nom:` parcourt le nom caractère par caractère
- `lettre in "aeiouy"` : `True` si `lettre` est une voyelle
- un compteur qui part de 0, augmenté de 1 dans le `if`

</PostIt>

<Correction>

```python
nom = input("Nom du héros ? ")
compteur = 0
for lettre in nom:
    if lettre in "aeiouy":
        compteur = compteur + 1
print(compteur, "voyelles")
```

Pas à pas avec `"orc"` : `o` est une voyelle (compteur 1), `r` non, `c` non : le programme affiche `1 voyelles`.

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["aragorn"]
assert "3 voyelles" in SORTIE, "aragorn contient 3 voyelles : a, a, o."
for nom, n in [("orc", 1), ("zelda", 2), ("yoshi", 3), ("brr", 0)]:
    _, sortie = relancer([nom])
    assert f"{n} voyelles" in sortie, f"{nom} contient {n} voyelle(s) : afficher {n} voyelles"
assert "for" in PROGRAMME, "Utiliser une boucle for pour parcourir le nom."
assert ".count" not in PROGRAMME, "Compter avec une boucle et un compteur, sans .count."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-for-2-8" label="2.8 [Moyen] - Les monstres dangereux" type="python">
<Enonce>
### Les monstres dangereux

**Demander combien de monstres sont dans la salle, puis la force de chacun (un entier). Afficher le nombre de monstres dont la force est d'au moins 50, sous la forme `Monstres dangereux : 2`.**

Exemple d'exécution :

```text
Combien de monstres ? 4
Force ? 30
Force ? 75
Force ? 50
Force ? 12
Monstres dangereux : 2
```

<PostIt>

- même structure que le butin des coffres, mais on **compte** au lieu d'additionner
- un `if` dans la boucle : deux niveaux de décalage
- « au moins 50 » : `>= 50`

</PostIt>

<Correction>

```python
n = int(input("Combien de monstres ? "))
dangereux = 0
for i in range(n):
    force = int(input("Force ? "))
    if force >= 50:
        dangereux = dangereux + 1
print("Monstres dangereux :", dangereux)
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["4", "30", "75", "50", "12"]
assert "Monstres dangereux : 2" in SORTIE, "Avec 30, 75, 50 et 12 : Monstres dangereux : 2 (50 compte : « au moins 50 »)."
assert SORTIE.count("Monstres dangereux") == 1, "Afficher le résultat une seule fois, après la boucle."
_, sortie = relancer(["3", "10", "20", "49"])
assert "Monstres dangereux : 0" in sortie, "Avec 10, 20 et 49 : Monstres dangereux : 0"
_, sortie = relancer(["2", "99", "100"])
assert "Monstres dangereux : 2" in sortie, "Avec 99 et 100 : Monstres dangereux : 2"
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-for-2-9" label="2.9 [Moyen] - Le plus fort" type="python">
<Enonce>
### Le plus fort

**Demander combien de monstres sont dans la salle, puis la force de chacun. Afficher la force du plus fort, sous la forme `Le plus fort : 75`.** Ne pas utiliser `max`.

Exemple d'exécution :

```text
Combien de monstres ? 3
Force ? 30
Force ? 75
Force ? 50
Le plus fort : 75
```

<PostIt>

- une variable `record` garde la plus grande force vue **jusqu'ici**
- à chaque tour : si la nouvelle force est plus grande que `record`, elle devient le `record`
- `record = 0` avant la boucle convient, les forces sont positives

</PostIt>

<Indices>
<Indice>

Tableau de suivi avec 30, 75, 50 : `record` vaut 0, puis 30 (30 > 0), puis 75 (75 > 30), puis reste 75 (50 n'est pas plus grand que 75).

</Indice>
</Indices>

<Correction>

```python
n = int(input("Combien de monstres ? "))
record = 0
for i in range(n):
    force = int(input("Force ? "))
    if force > record:
        record = force
print("Le plus fort :", record)
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["3", "30", "75", "50"]
assert "Le plus fort : 75" in SORTIE, "Avec 30, 75 et 50 : Le plus fort : 75"
_, sortie = relancer(["4", "90", "10", "20", "30"])
assert "Le plus fort : 90" in sortie, "Avec 90, 10, 20, 30 (le plus fort en premier) : Le plus fort : 90"
_, sortie = relancer(["3", "5", "8", "12"])
assert "Le plus fort : 12" in sortie, "Avec 5, 8, 12 (le plus fort en dernier) : Le plus fort : 12"
assert "max(" not in PROGRAMME, "Trouver le plus fort avec une boucle et un if, sans max."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## Partie 3 : la boucle `while`

### 3.1 Répéter tant qu'une condition est vraie

`for` répète un nombre de fois **connu à l'avance**. Parfois, on ne sait pas combien de tours il faudra : « frapper le monstre **tant qu'il** a des PV ». C'est le rôle de `while` (« tant que »).

```python
pv = 50
coups = 0
while pv > 0:
    pv = pv - 20
    coups = coups + 1
print("Monstre vaincu en", coups, "coups.")
```

Comment Python lit une boucle `while` :

1. Il **calcule la condition** (`pv > 0`).
2. Si elle est `True`, il exécute **tout** le bloc décalé, puis **remonte** à la ligne du `while`.
3. Il calcule **de nouveau** la condition, avec les nouvelles valeurs des variables.
4. Dès que la condition est `False`, il saute le bloc et continue après la boucle.

La condition n'est vérifiée **qu'au début de chaque tour**, pas au milieu du bloc.

**Pas à pas :**

| Moment | Condition `pv > 0` | `pv` après | `coups` après |
|---|---|---|---|
| avant la boucle | | `50` | `0` |
| tour 1 | `50 > 0` : `True` | `30` | `1` |
| tour 2 | `30 > 0` : `True` | `10` | `2` |
| tour 3 | `10 > 0` : `True` | `-10` | `3` |
| test suivant | `-10 > 0` : `False` | fin de la boucle | |

Le programme affiche `Monstre vaincu en 3 coups.`

Si la condition est fausse **dès le départ**, le bloc n'est **jamais** exécuté : avec `pv = 0` au début, le programme affiche `Monstre vaincu en 0 coups.`

### 3.2 `for` ou `while` ?

| Situation | Boucle |
|---|---|
| on sait combien de tours faire (5 fois, `n` fois, chaque lettre d'un mot) | `for` |
| on répète **jusqu'à** ce que quelque chose arrive (le monstre tombe, le bon mot de passe est tapé, l'objectif est atteint) | `while` |

### 3.3 Le danger : la boucle qui ne s'arrête jamais

Pour qu'une boucle `while` s'arrête, **le bloc doit modifier une variable de la condition**. Sinon la condition reste vraie pour toujours :

```python
pv = 50
while pv > 0:
    print("Coup !")      # pv ne change jamais : la boucle ne s'arrête pas
```

Sur le site, le programme est alors arrêté au bout de quelques secondes avec le message « Le programme ne s'est pas arrêté à temps ». Le réflexe : regarder la condition du `while` et chercher la ligne du bloc qui la fait changer.

### 3.4 Redemander tant que la réponse ne convient pas

`while` sert aussi à **redemander** une saisie :

```python
mot = input("Mot de passe ? ")
while mot != "sésame":
    print("Mauvais mot de passe.")
    mot = input("Mot de passe ? ")
print("Bienvenue !")
```

Le premier `input` est **avant** la boucle (il faut une première réponse pour pouvoir tester la condition), et un deuxième `input` est **dans** la boucle (sinon `mot` ne change jamais : boucle infinie).

<ExerciseTabs courseId="ran-while" courseTitle="La boucle while pas à pas">

<ExerciseSection id="ran-while-3-1" label="3.1 [Introduction] - Tant que…" type="python">
<Enonce>
### Tant que…

**Sans exécuter**, faire le tableau de suivi de ces deux programmes, puis répondre.

Programme 1 :

```python
x = 1
tours = 0
while x < 50:
    x = x * 2
    tours = tours + 1
```

Programme 2 :

```python
y = 100
while y < 50:
    y = y + 1
```

- `x_final` et `tours_final` : les valeurs de `x` et de `tours` à la fin du programme 1 ;
- `y_final` : la valeur de `y` à la fin du programme 2.

<PostIt>

- la condition est testée **au début** de chaque tour
- la boucle s'arrête quand la condition devient **fausse** : la dernière valeur peut dépasser 50
- une condition fausse dès le départ : **zéro** tour

</PostIt>

<Correction>

| Moment | Condition `x < 50` | `x` après | `tours` après |
|---|---|---|---|
| avant | | `1` | `0` |
| tour 1 | `1 < 50` : vrai | `2` | `1` |
| tour 2 | `2 < 50` : vrai | `4` | `2` |
| tour 3 | `4 < 50` : vrai | `8` | `3` |
| tour 4 | `8 < 50` : vrai | `16` | `4` |
| tour 5 | `16 < 50` : vrai | `32` | `5` |
| tour 6 | `32 < 50` : vrai | `64` | `6` |
| test suivant | `64 < 50` : faux | fin | |

```python
x_final = 64
tours_final = 6
y_final = 100
```

Programme 2 : `100 < 50` est faux dès le départ, le bloc n'est jamais exécuté et `y` garde sa valeur.

</Correction>
</Enonce>
<Verification>

```python
for nom_var in ["x_final", "tours_final", "y_final"]:
    assert nom_var in locals(), f"La variable {nom_var} n'est pas définie."
assert x_final != 32, "x_final : quand x vaut 32, la condition 32 < 50 est encore vraie : il y a un tour de plus."
assert x_final == 64, "x_final : faire le tableau, x double à chaque tour tant que x < 50."
assert tours_final == 6, "tours_final : compter les tours du tableau de suivi."
assert y_final == 100, "y_final : la condition 100 < 50 est-elle vraie au départ ?"
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-while-3-2" label="3.2 [Introduction] - Les économies" type="python">
<Enonce>
### Les économies

**Le héros n'a aucune pièce et en gagne 15 chaque jour. Demander l'objectif (un nombre de pièces), puis afficher le nombre de jours nécessaires pour l'atteindre ou le dépasser, sous la forme `Il faut 7 jours.`**

Exemple d'exécution :

```text
Objectif ? 100
Il faut 7 jours.
```

(6 jours donnent 90 pièces, pas assez ; 7 jours donnent 105 pièces.)

<PostIt>

- deux variables avant la boucle : `pieces = 0` et `jours = 0`
- `while pieces < objectif:` : tant que l'objectif n'est pas atteint
- dans la boucle : un jour de plus, 15 pièces de plus

</PostIt>

<Correction>

```python
objectif = int(input("Objectif ? "))
pieces = 0
jours = 0
while pieces < objectif:
    pieces = pieces + 15
    jours = jours + 1
print("Il faut", jours, "jours.")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["100"]
assert "Il faut 7 jours." in SORTIE, "Pour 100 pièces : Il faut 7 jours."
for obj, j in [("15", 1), ("16", 2), ("30", 2), ("0", 0), ("1000", 67)]:
    _, sortie = relancer([obj])
    assert f"Il faut {j} jours." in sortie, f"Pour {obj} pièces : Il faut {j} jours."
assert "while" in PROGRAMME, "Utiliser une boucle while."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-while-3-3" label="3.3 [Facile] - Le mot de passe" type="python">
<Enonce>
### Le mot de passe

**Demander le mot de passe. Tant qu'il est différent de `sésame`, afficher `Mauvais mot de passe.` et le redemander. Quand il est bon, afficher `Bienvenue !`**

Exemple d'exécution :

```text
Mot de passe ? abracadabra
Mauvais mot de passe.
Mot de passe ? ouvre-toi
Mauvais mot de passe.
Mot de passe ? sésame
Bienvenue !
```

<PostIt>

- un premier `input` **avant** la boucle
- `while mot != "sésame":`
- un deuxième `input` **dans** la boucle, sinon elle ne s'arrête jamais

</PostIt>

<Correction>

```python
mot = input("Mot de passe ? ")
while mot != "sésame":
    print("Mauvais mot de passe.")
    mot = input("Mot de passe ? ")
print("Bienvenue !")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["abracadabra", "ouvre-toi", "sésame"]
assert SORTIE.count("Mauvais mot de passe.") == 2, "Deux mauvais essais : afficher deux fois Mauvais mot de passe."
assert "Bienvenue !" in SORTIE, "Au bon mot de passe, afficher : Bienvenue !"
_, sortie = relancer(["sésame"])
assert "Mauvais" not in sortie and "Bienvenue !" in sortie, "Bon mot de passe du premier coup : seulement Bienvenue !"
_, sortie = relancer(["a", "b", "c", "d", "sésame"])
assert sortie.count("Mauvais mot de passe.") == 4, "Quatre mauvais essais : quatre fois Mauvais mot de passe."
assert "while" in PROGRAMME, "Utiliser une boucle while."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-while-3-4" label="3.4 [Facile] - Combat contre le monstre" type="python">
<Enonce>
### Combat contre le monstre

**Demander les PV du monstre, puis les dégâts d'un coup d'épée (deux entiers). Le héros frappe tant que le monstre a des PV (plus de 0). Afficher le nombre de coups nécessaires, sous la forme `Le monstre tombe en 7 coups.`** Ne pas utiliser de division.

Exemple d'exécution :

```text
PV du monstre ? 100
Dégâts d'un coup ? 15
Le monstre tombe en 7 coups.
```

<PostIt>

- même idée que l'exemple de la partie 3.1
- un compteur de coups qui part de 0
- dans la boucle : enlever les dégâts aux PV, ajouter 1 aux coups

</PostIt>

<Correction>

```python
pv = int(input("PV du monstre ? "))
degats = int(input("Dégâts d'un coup ? "))
coups = 0
while pv > 0:
    pv = pv - degats
    coups = coups + 1
print("Le monstre tombe en", coups, "coups.")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["100", "15"]
assert "Le monstre tombe en 7 coups." in SORTIE, "100 PV, 15 de dégâts : Le monstre tombe en 7 coups."
for pv, d, c in [("30", "10", 3), ("31", "10", 4), ("5", "20", 1), ("1", "1", 1)]:
    _, sortie = relancer([pv, d])
    assert f"Le monstre tombe en {c} coups." in sortie, f"{pv} PV, {d} de dégâts : Le monstre tombe en {c} coups."
assert "while" in PROGRAMME, "Utiliser une boucle while."
assert "/" not in PROGRAMME, "Compter les coups avec la boucle, sans division."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-while-3-5" label="3.5 [Moyen] - Un niveau valide" type="python">
<Enonce>
### Un niveau valide

**Demander un niveau de difficulté entre 1 et 10 (bornes comprises). Tant que le nombre est en dehors, afficher `Niveau invalide.` et le redemander. Afficher enfin `Niveau choisi : ` suivi du niveau.**

Exemple d'exécution :

```text
Niveau (1 à 10) ? 15
Niveau invalide.
Niveau (1 à 10) ? 0
Niveau invalide.
Niveau (1 à 10) ? 4
Niveau choisi : 4
```

<PostIt>

- même structure que le mot de passe
- « en dehors » : trop petit **ou** trop grand
- `niveau < 1 or niveau > 10`

</PostIt>

<Indices>
<Indice>

La condition du `while` décrit le cas où il faut **redemander** : `while niveau < 1 or niveau > 10:`.

</Indice>
</Indices>

<Correction>

```python
niveau = int(input("Niveau (1 à 10) ? "))
while niveau < 1 or niveau > 10:
    print("Niveau invalide.")
    niveau = int(input("Niveau (1 à 10) ? "))
print("Niveau choisi :", niveau)
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["15", "0", "4"]
assert SORTIE.count("Niveau invalide.") == 2, "15 puis 0 sont invalides : afficher deux fois Niveau invalide."
assert "Niveau choisi : 4" in SORTIE, "Afficher : Niveau choisi : 4"
_, sortie = relancer(["1"])
assert "invalide" not in sortie and "Niveau choisi : 1" in sortie, "1 est valide (borne comprise)."
_, sortie = relancer(["10"])
assert "invalide" not in sortie and "Niveau choisi : 10" in sortie, "10 est valide (borne comprise)."
_, sortie = relancer(["11", "-3", "7"])
assert sortie.count("Niveau invalide.") == 2 and "Niveau choisi : 7" in sortie, "11 et -3 sont invalides, 7 est valide."
assert "while" in PROGRAMME, "Utiliser une boucle while."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-while-3-6" label="3.6 [Moyen] - Le nombre mystère" type="python">
<Enonce>
### Le nombre mystère

Le gardien du trésor pense à un nombre : **42**. **Écrire `secret = 42` en haut du programme. Demander un nombre au joueur ; tant qu'il n'a pas trouvé, afficher `Trop petit.` ou `Trop grand.` et redemander. Quand il trouve, afficher `Trouvé en 3 essais !` (avec le bon nombre d'essais).**

Exemple d'exécution :

```text
Ton nombre ? 50
Trop grand.
Ton nombre ? 30
Trop petit.
Ton nombre ? 42
Trouvé en 3 essais !
```

<PostIt>

- un `while` avec un `if` / `else` dedans
- un compteur d'essais : le premier `input` compte déjà pour 1
- l'`input` dans la boucle vient **après** le message `Trop petit.` / `Trop grand.`

</PostIt>

<Indices>
<Indice>

`essais = 1` après le premier `input`, puis `essais = essais + 1` à chaque nouvel `input` dans la boucle.

</Indice>
<Indice>

```text
secret ← 42
nombre ← demander un nombre
essais ← 1
TANT QUE nombre ≠ secret
    SI nombre < secret
        afficher "Trop petit."
    SINON
        afficher "Trop grand."
    nombre ← demander un nombre
    essais ← essais + 1
afficher "Trouvé en", essais, "essais !"
```

</Indice>
</Indices>

<Correction>

```python
secret = 42
nombre = int(input("Ton nombre ? "))
essais = 1
while nombre != secret:
    if nombre < secret:
        print("Trop petit.")
    else:
        print("Trop grand.")
    nombre = int(input("Ton nombre ? "))
    essais = essais + 1
print("Trouvé en", essais, "essais !")
```

</Correction>
</Enonce>
<Verification>

```python
ENTREES = ["50", "30", "42"]
assert "Trop grand." in SORTIE, "Avec 50, afficher : Trop grand."
assert "Trop petit." in SORTIE, "Avec 30, afficher : Trop petit."
assert "Trouvé en 3 essais !" in SORTIE, "Trouvé au troisième essai : Trouvé en 3 essais !"
_, sortie = relancer(["42"])
assert "Trouvé en 1 essais !" in sortie and "Trop" not in sortie, "Trouvé du premier coup : Trouvé en 1 essais !"
_, sortie = relancer(["1", "2", "3", "99", "42"])
assert sortie.count("Trop petit.") == 3 and sortie.count("Trop grand.") == 1, "1, 2, 3 sont trop petits, 99 est trop grand."
assert "Trouvé en 5 essais !" in sortie, "Avec 1, 2, 3, 99 puis 42 : Trouvé en 5 essais !"
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## Partie 4 : boucles et conditions dans une fonction

En classe, les exercices demandent souvent d'écrire une **fonction** qui **renvoie** un résultat. Les boucles et les conditions s'écrivent exactement de la même façon, mais **à l'intérieur** de la fonction, donc avec **un décalage de plus**.

```python
def nombre_de_coups(pv, degats):
    coups = 0
    while pv > 0:
        pv = pv - degats
        coups = coups + 1
    return coups

print(nombre_de_coups(100, 15))   # affiche 7
```

Trois différences avec les programmes précédents :

- les valeurs ne viennent plus d'un `input` : ce sont les **paramètres** (`pv` et `degats`), donnés au moment de l'appel ;
- le résultat n'est pas affiché avec `print`, il est **renvoyé** avec `return`. C'est celui qui appelle la fonction qui décide quoi en faire ;
- `return` **arrête immédiatement** la fonction, même au milieu d'une boucle.

**Erreur fréquente : le `return` dans la boucle.**

```python
def somme_jusqua(n):
    total = 0
    for i in range(1, n + 1):
        total = total + i
        return total          # décalé dans la boucle : la fonction s'arrête au 1er tour
```

`somme_jusqua(4)` renvoie `1` au lieu de `10` : au premier tour, `total` vaut 1 et le `return` arrête tout. Le `return` doit être **aligné avec le `for`**, pour n'être exécuté qu'**après** la boucle.

**Où placer le `return` dans une condition ?** Dans une fonction avec `if` / `elif` / `else`, chaque bloc peut avoir son propre `return` : le premier `return` atteint donne le résultat.

```python
def etat(pv):
    if pv <= 0:
        return "K.O."
    elif pv < 20:
        return "En danger"
    else:
        return "En forme"
```

**Parcourir une liste** : un `for` parcourt une liste comme un texte, la variable prend chaque élément à son tour.

```python
forces = [30, 75, 50]
for f in forces:
    print(f)          # affiche 30, puis 75, puis 50
```

<ExerciseTabs courseId="ran-fonctions" courseTitle="Dans une fonction">

<ExerciseSection id="ran-fct-4-1" label="4.1 [Facile] - L'état du héros" type="python">
<Enonce>
### L'état du héros

**Écrire une fonction `etat(pv)` qui renvoie :**

| PV | Renvoie |
|---|---|
| 0 ou moins | `"K.O."` |
| de 1 à 19 | `"En danger"` |
| de 20 à 49 | `"Blessé"` |
| 50 ou plus | `"En forme"` |

Exemples : `etat(15)` renvoie `"En danger"`, `etat(80)` renvoie `"En forme"`.

<PostIt>

- `def etat(pv):` puis le bloc décalé
- `if` / `elif` / `else`, du plus petit au plus grand
- `return` à la place de `print`

</PostIt>

<Correction>

```python
def etat(pv):
    if pv <= 0:
        return "K.O."
    elif pv < 20:
        return "En danger"
    elif pv < 50:
        return "Blessé"
    else:
        return "En forme"
```

</Correction>
</Enonce>
<Verification>

```python
assert etat(15) == "En danger", "etat(15) doit renvoyer \"En danger\"."
assert etat(80) == "En forme", "etat(80) doit renvoyer \"En forme\"."
assert etat(0) == "K.O.", "etat(0) doit renvoyer \"K.O.\"."
assert etat(-5) == "K.O.", "etat(-5) doit renvoyer \"K.O.\"."
assert etat(1) == "En danger" and etat(19) == "En danger", "De 1 à 19 : \"En danger\"."
assert etat(20) == "Blessé" and etat(49) == "Blessé", "De 20 à 49 : \"Blessé\"."
assert etat(50) == "En forme", "À 50 : \"En forme\"."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-fct-4-2" label="4.2 [Facile] - Somme jusqu'à n" type="python">
<Enonce>
### Somme jusqu'à n

**Écrire une fonction `somme_jusqua(n)` qui renvoie `1 + 2 + 3 + … + n`** (et `0` pour `n = 0`).

Exemples : `somme_jusqua(4)` renvoie `10`, `somme_jusqua(100)` renvoie `5050`.

<PostIt>

- l'accumulateur `total = 0` avant la boucle
- `range(1, n + 1)` : de 1 à `n` inclus
- le `return` **aligné avec le `for`**, pas dans la boucle

</PostIt>

<Correction>

```python
def somme_jusqua(n):
    total = 0
    for i in range(1, n + 1):
        total = total + i
    return total
```

</Correction>
</Enonce>
<Verification>

```python
assert somme_jusqua(1) == 1, "somme_jusqua(1) doit renvoyer 1."
assert somme_jusqua(4) != 1, "somme_jusqua(4) renvoie 1 : le return est sans doute dans la boucle. L'aligner avec le for."
assert somme_jusqua(4) != 6, "somme_jusqua(4) renvoie 6 : il manque le dernier nombre. range(1, n + 1) va jusqu'à n."
assert somme_jusqua(4) == 10, "somme_jusqua(4) doit renvoyer 1 + 2 + 3 + 4 = 10."
assert somme_jusqua(0) == 0, "somme_jusqua(0) doit renvoyer 0."
assert somme_jusqua(100) == 5050, "somme_jusqua(100) doit renvoyer 5050."
assert "sum(" not in PROGRAMME, "Calculer la somme avec une boucle, sans sum."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-fct-4-3" label="4.3 [Moyen] - Compter une lettre" type="python">
<Enonce>
### Compter une lettre

**Écrire une fonction `compte_lettre(mot, lettre)` qui renvoie le nombre de fois où `lettre` apparaît dans `mot`.** Ne pas utiliser `.count`.

Exemples : `compte_lettre("abracadabra", "a")` renvoie `5`, `compte_lettre("orc", "z")` renvoie `0`.

<PostIt>

- `for c in mot:` parcourt le mot caractère par caractère
- `if c == lettre:` dans la boucle
- un compteur qui part de 0, renvoyé après la boucle

</PostIt>

<Correction>

```python
def compte_lettre(mot, lettre):
    compteur = 0
    for c in mot:
        if c == lettre:
            compteur = compteur + 1
    return compteur
```

</Correction>
</Enonce>
<Verification>

```python
assert compte_lettre("abracadabra", "a") == 5, "compte_lettre(\"abracadabra\", \"a\") doit renvoyer 5."
assert compte_lettre("abracadabra", "b") == 2, "compte_lettre(\"abracadabra\", \"b\") doit renvoyer 2."
assert compte_lettre("orc", "z") == 0, "compte_lettre(\"orc\", \"z\") doit renvoyer 0."
assert compte_lettre("", "a") == 0, "Un mot vide ne contient aucune lettre : 0."
assert compte_lettre("Anna", "a") == 1, "compte_lettre(\"Anna\", \"a\") doit renvoyer 1 (le A majuscule est une autre lettre)."
assert ".count" not in PROGRAMME, "Compter avec une boucle, sans .count."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-fct-4-4" label="4.4 [Moyen] - Nombre de coups" type="python">
<Enonce>
### Nombre de coups

**Écrire une fonction `nombre_de_coups(pv, degats)` qui renvoie le nombre de coups nécessaires pour faire tomber un monstre qui a `pv` points de vie, quand chaque coup enlève `degats` points.** Utiliser une boucle `while`, sans division.

Exemples : `nombre_de_coups(100, 15)` renvoie `7`, `nombre_de_coups(30, 10)` renvoie `3`.

<PostIt>

- c'est l'exercice 3.4, transformé en fonction
- plus d'`input` : `pv` et `degats` sont les paramètres
- `return coups` après la boucle

</PostIt>

<Correction>

```python
def nombre_de_coups(pv, degats):
    coups = 0
    while pv > 0:
        pv = pv - degats
        coups = coups + 1
    return coups
```

</Correction>
</Enonce>
<Verification>

```python
assert nombre_de_coups(100, 15) == 7, "nombre_de_coups(100, 15) doit renvoyer 7."
assert nombre_de_coups(30, 10) == 3, "nombre_de_coups(30, 10) doit renvoyer 3."
assert nombre_de_coups(31, 10) == 4, "nombre_de_coups(31, 10) doit renvoyer 4 (il reste 1 PV après 3 coups)."
assert nombre_de_coups(5, 20) == 1, "nombre_de_coups(5, 20) doit renvoyer 1."
assert nombre_de_coups(0, 10) == 0, "Un monstre à 0 PV est déjà tombé : 0 coup."
assert "while" in PROGRAMME, "Utiliser une boucle while."
assert "/" not in PROGRAMME, "Compter les coups avec la boucle, sans division."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="ran-fct-4-5" label="4.5 [Moyen] - Tous assez forts ?" type="python">
<Enonce>
### Tous assez forts ?

**Écrire une fonction `tous_assez_forts(forces, minimum)` qui reçoit une liste de forces et renvoie `True` si **toutes** les forces sont supérieures ou égales à `minimum`, et `False` dès qu'une seule est trop faible.**

Exemples : `tous_assez_forts([30, 75, 50], 20)` renvoie `True` ; `tous_assez_forts([30, 75, 50], 40)` renvoie `False` (30 est trop faible).

<PostIt>

- parcourir la liste avec `for f in forces:`
- dès qu'une force est trop faible : `return False` (la fonction s'arrête)
- `return True` **après** la boucle : on n'y arrive que si aucune force n'était trop faible

</PostIt>

<Indices>
<Indice>

Piège classique : un `else: return True` **dans** la boucle. La fonction s'arrêterait au premier élément, sans regarder les autres.

</Indice>
</Indices>

<Correction>

```python
def tous_assez_forts(forces, minimum):
    for f in forces:
        if f < minimum:
            return False
    return True
```

Pas à pas avec `[30, 75, 50]` et `minimum = 40` : premier tour, `30 < 40` est vrai, la fonction renvoie `False` et s'arrête ; 75 et 50 ne sont même pas regardés.

</Correction>
</Enonce>
<Verification>

```python
assert tous_assez_forts([30, 75, 50], 20) is True, "tous_assez_forts([30, 75, 50], 20) doit renvoyer True."
assert tous_assez_forts([30, 75, 50], 40) is False, "tous_assez_forts([30, 75, 50], 40) doit renvoyer False (30 est trop faible)."
assert tous_assez_forts([75, 50, 30], 40) is False, "La force trop faible est en dernier : [75, 50, 30] avec 40 doit renvoyer False. Le return True est-il après la boucle ?"
assert tous_assez_forts([40, 40], 40) is True, "40 est « supérieur ou égal » à 40 : True."
assert tous_assez_forts([], 10) is True, "Une liste vide : aucune force trop faible, True."
assert "all(" not in PROGRAMME, "Parcourir la liste avec une boucle, sans all."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## Mémo

| Je veux… | J'écris |
|---|---|
| faire quelque chose seulement si une condition est vraie | `if condition:` + bloc décalé |
| choisir entre deux cas | `if condition:` … `else:` … |
| choisir entre plusieurs cas | `if` … `elif` … `elif` … `else` … (du premier cas au dernier) |
| répéter `n` fois | `for i in range(n):` |
| aller de `a` à `b` inclus | `for i in range(a, b + 1):` |
| parcourir un texte ou une liste | `for element in texte_ou_liste:` |
| répéter tant qu'une condition est vraie | `while condition:` (et changer la condition dans le bloc) |
| additionner | `total = 0` avant, `total = total + ...` dans la boucle |
| compter | `compteur = 0` avant, `compteur = compteur + 1` dans un `if` |
