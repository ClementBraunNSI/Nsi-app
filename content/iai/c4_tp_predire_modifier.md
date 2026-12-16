---
title: "TP : Prédire, exécuter, modifier"
description: "Prévoir par écrit ce qu'affiche un programme de moyenne de notes, l'exécuter pour vérifier, puis le modifier en anticipant chaque effet."
level: iai
chapter: "4 · Algorithmes et programmes"
icon: "code"
prerequisites: []
audience: apercu
---

# <Icone nom="code" /> TP : Prédire, exécuter, modifier

Lire un programme, c'est pouvoir dire ce qu'il va faire **avant** de l'exécuter. Ce TP suit toujours le même cycle : **prédire** par écrit, **exécuter** pour vérifier, **modifier** en prévoyant l'effet de la modification.

> **Objectif**
> Expliquer ce qu'affiche un programme Python court en suivant l'état de ses variables, puis prévoir l'effet d'une modification. Production attendue : un programme modifié dont l'effet a été prévu par écrit.

## <Icone nom="star" /> La règle des paris

Chaque binôme dispose de **10 points**. Avant chaque exécution, il écrit sa prédiction et mise de 1 à 3 points :

- prédiction exacte (affichage identique, au caractère près) : la mise est gagnée ;
- prédiction fausse : la mise est perdue, et le binôme note **pourquoi** il s'est trompé.

Une erreur expliquée vaut mieux qu'une bonne réponse devinée : c'est en repérant ce qui a été mal suivi que la lecture du code progresse.

## <Icone nom="search" /> 1. Prédire

```python
notes = [12, 8, 15, 9]
total = 0
nombre = 0
for note in notes:
    total = total + note
    nombre = nombre + 1
moyenne = total / nombre
print('Moyenne :', moyenne)
```

Recopier et compléter le tableau d'état : une ligne par tour de boucle, avec les valeurs **à la fin** du tour.

| Tour | `note` | `total` | `nombre` |
|---|---|---|---|
| avant la boucle | – | 0 | 0 |
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |

Écrire ensuite la valeur de `moyenne` et l'affichage exact du programme. Miser.

## <Icone nom="play" /> 2. Exécuter

Exécuter le programme pour vérifier la prédiction.

<PythonPlayground initialCode={"notes = [12, 8, 15, 9]\ntotal = 0\nnombre = 0\nfor note in notes:\n    total = total + note\n    nombre = nombre + 1\nmoyenne = total / nombre\nprint('Moyenne :', moyenne)"} height="240px" />

<details>
<summary>Tableau d'état attendu</summary>

| Tour | `note` | `total` | `nombre` |
|---|---|---|---|
| avant la boucle | – | 0 | 0 |
| 1 | 12 | 12 | 1 |
| 2 | 8 | 20 | 2 |
| 3 | 15 | 35 | 3 |
| 4 | 9 | 44 | 4 |

`moyenne` vaut 44 / 4, et le programme affiche `Moyenne : 11.0`. Le piège : une division `/` donne toujours un nombre à virgule, d'où `11.0` et non `11`.

</details>

## <Icone nom="wrench" /> 3. Modifier

Pour chaque modification : repartir du programme d'origine, **écrire la prédiction et miser**, puis modifier le programme ci-dessus et l'exécuter.

1. Ajouter la note `20` à la fin de la liste.
2. Déplacer la ligne `total = 0` **dans** la boucle, juste avant `total = total + note` (avec le même décalage).
3. Décaler les deux dernières lignes (`moyenne = …` et `print(…)`) pour qu'elles soient **dans** la boucle.
4. Supprimer la ligne `nombre = nombre + 1`.

<details>
<summary>Effets attendus</summary>

1. `Moyenne : 12.8` : le total devient 64 et il y a 5 notes.
2. `Moyenne : 2.25` : `total` repart de 0 à chaque tour, et ne contient à la fin que la dernière note, 9 ; 9 / 4 = 2,25.
3. Quatre lignes s'affichent, une par tour : `Moyenne : 12.0`, `Moyenne : 10.0`, `Moyenne : 11.666666666666666`, `Moyenne : 11.0`. Chaque ligne donne la moyenne des notes déjà lues.
4. Une erreur `ZeroDivisionError` : `nombre` reste à 0, et la division par 0 est impossible.

</details>

## <Icone nom="pencil" /> 4. Compléter

Le programme ci-dessous doit trouver la meilleure note. La condition du `if` est remplacée par `...`.

1. **Prédire** ce qu'il affiche **tel quel** : en Python, `...` utilisé comme condition est considéré comme vrai.
2. Compléter la condition pour que `meilleure` contienne la plus grande note, puis prédire et vérifier l'affichage.
3. Compléter la fin du programme : afficher `Moyenne suffisante` si la moyenne est au moins égale à 10, et `Moyenne insuffisante` sinon.

<PythonPlayground initialCode={"notes = [12, 8, 15, 9]\ntotal = 0\nmeilleure = 0\nfor note in notes:\n    total = total + note\n    if ...:\n        meilleure = note\nmoyenne = total / len(notes)\nprint('Moyenne :', moyenne)\nprint('Meilleure note :', meilleure)\n"} height="280px" />

<details>
<summary>Réponses</summary>

Tel quel, la condition est toujours vraie : `meilleure` prend chaque note à son tour et vaut la **dernière**, 9. Le programme affiche `Moyenne : 11.0` puis `Meilleure note : 9`. (`len(notes)` donne le nombre d'éléments de la liste, ici 4.)

Condition attendue : `if note > meilleure:`. Le programme affiche alors `Meilleure note : 15`.

Fin du programme :

```python
if moyenne >= 10:
    print('Moyenne suffisante')
else:
    print('Moyenne insuffisante')
```

</details>

## <Icone nom="bug" /> 5. Programmes piégés

Chaque programme contient une erreur. La trouver **sans exécuter**, puis répondre.

Programme A, censé afficher la moyenne des trois notes (14,0) :

```python
notes = [14, 11, 17]
total = 0
for note in notes:
    total = note
print(total / 3)
```

<Quiz question="Qu'affiche le programme A ?" options={["14.0", "5.666666666666667", "42", "Une erreur"]} answer={1} explanation="La ligne total = note remplace le total au lieu de l'augmenter : à la fin, total vaut la dernière note, 17, et 17 / 3 donne 5.666666666666667. Il faut écrire total = total + note." />

Programme B, censé afficher un compte à rebours 3, 2, 1. **Ne pas l'exécuter.**

```python
n = 3
while n > 0:
    print(n)
print('Partez !')
```

<Quiz question="Que fait le programme B ?" options={["Il affiche 3, 2, 1 puis Partez !", "Il affiche Partez ! seulement", "Il affiche 3 sans fin et ne s'arrête jamais", "Il affiche 3, 2, 1, 0"]} answer={2} explanation="Aucune instruction ne modifie n dans la boucle : la condition n > 0 reste vraie pour toujours. Il manque n = n - 1 dans le bloc de la boucle." />

Programme C, censé afficher les entiers de 1 à 10 :

```python
for i in range(1, 10):
    print(i)
```

<Quiz question="Quel est le dernier nombre affiché par le programme C ?" options={["10", "9", "11", "1"]} answer={1} explanation="range(1, 10) va de 1 à 9 : la borne de fin est exclue. Pour aller jusqu'à 10, il faut range(1, 11)." />

## <Icone nom="circle-check" /> 6. Production

Choisir une modification du programme de moyenne qui n'a pas encore été faite (par exemple : ne compter que les notes au moins égales à 10, ajouter une note bonus, compter les notes au-dessus de 15). L'écrire, **prédire par écrit** son effet, puis vérifier dans l'éditeur.

<ReflectionInput label="Modification choisie, affichage prévu, affichage obtenu" placeholder="Modification : … ; prévu : … ; obtenu : … ; explication de l'écart s'il y en a un : …" rows={5} />

---

Suite du chapitre : [TP : Compter les opérations](/cours/iai/c4_tp_compter_operations). Pour s'entraîner : la [fiche d'exercices](/cours/iai/c4_exercices).
