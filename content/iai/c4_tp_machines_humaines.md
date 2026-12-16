---
title: "TP : Les machines humaines"
description: "Jouer une machine à compteurs avec des jetons, tenir son tableau d'état, puis compter et modifier ses instructions."
level: iai
chapter: "4 · Algorithmes et programmes"
icon: "cpu"
prerequisites: []
audience: apercu
---

# <Icone nom="cpu" /> TP : Les machines humaines

Une machine exécute des instructions **sans les interpréter**. Pour le vérifier, la classe devient elle-même une machine : quelques personnes jouent le processeur et les boîtes de jetons, les autres contrôlent l'exécution avec un tableau d'état.

> **Objectif**
> Formuler un problème avec ses données d'entrée et de sortie, exécuter à la main un algorithme écrit avec trois instructions élémentaires, noter l'état après chaque instruction, puis compter les instructions exécutées.

## <Icone nom="package" /> Matériel et rôles

- une vingtaine de jetons (pièces, trombones, bouchons) ;
- deux boîtes, ou deux cercles tracés sur une feuille, marqués **A** et **B** ;
- le programme ci-dessous, écrit au tableau ou imprimé ;
- une feuille pour le tableau d'état.

| Rôle | Ce qu'il fait |
|---|---|
| **Processeur** | lit la ligne en cours à voix haute, donne l'ordre, puis annonce la ligne suivante |
| **Boîte A**, **Boîte B** | tiennent les jetons ; ajoutent ou retirent un jeton **seulement** sur ordre ; répondent « vide » ou « pas vide » |
| **Secrétaire** | note l'état (nombre de jetons dans A et dans B) après chaque instruction |
| **Le reste de la classe** | tient le même tableau d'état et signale toute erreur |

Le processeur ne connaît que trois instructions élémentaires : **ajouter** un jeton dans une boîte, **retirer** un jeton d'une boîte, **tester** si une boîte est vide.

## <Icone nom="target" /> 1. Formuler le problème

Le programme à exécuter est le suivant :

```text
1. Si A est vide, s'arrêter ; sinon, aller à la ligne 2.
2. Retirer un jeton de A, puis aller à la ligne 3.
3. Ajouter un jeton dans B, puis aller à la ligne 4.
4. Ajouter un jeton dans B, puis aller à la ligne 1.
```

Au départ, A contient n jetons et B est vide.

<ReflectionInput label="Sans l'exécuter : quelles sont les données d'entrée de ce traitement ? Que contiendra B à la fin (donnée de sortie) ?" placeholder="Entrée : … ; sortie : …" rows={3} />

## <Icone nom="clipboard-list" /> 2. Exécuter à la main

Exécuter le programme avec **3 jetons** dans A. Le processeur commence à la ligne 1 ; après chaque instruction, le secrétaire et la classe complètent une ligne du tableau d'état.

| Étape | Ligne exécutée | A | B |
|---|---|---|---|
| départ | | 3 | 0 |
| 1 | | | |
| 2 | | | |
| 3 | | | |
| … | | | |

Questions :

1. Combien de jetons B contient-il à l'arrêt ?
2. Combien d'instructions le processeur a-t-il exécutées, test final compris ?
3. Sur quelle ligne la machine s'arrête-t-elle, et pourquoi ?

<details>
<summary>Tableau d'état attendu</summary>

| Étape | Ligne exécutée | A | B |
|---|---|---|---|
| départ | | 3 | 0 |
| 1 | 1 (A n'est pas vide) | 3 | 0 |
| 2 | 2 | 2 | 0 |
| 3 | 3 | 2 | 1 |
| 4 | 4 | 2 | 2 |
| 5 | 1 (A n'est pas vide) | 2 | 2 |
| 6 | 2 | 1 | 2 |
| 7 | 3 | 1 | 3 |
| 8 | 4 | 1 | 4 |
| 9 | 1 (A n'est pas vide) | 1 | 4 |
| 10 | 2 | 0 | 4 |
| 11 | 3 | 0 | 5 |
| 12 | 4 | 0 | 6 |
| 13 | 1 (A est vide : arrêt) | 0 | 6 |

B contient 6 jetons ; 13 instructions ont été exécutées ; l'arrêt a lieu au test de la ligne 1, quand A est vide.

</details>

Vérifier ensuite avec la machine ci-dessous : l'exécuter instruction par instruction, puis afficher son tableau d'état et le comparer à celui de la classe.

<MachineCompteurs a={3} cacherTableau />

## <Icone nom="trending-up" /> 3. Compter les instructions

Exécuter le programme (à la main ou avec la machine) pour chaque nombre de jetons de départ, et noter le nombre d'instructions exécutées.

| Jetons dans A au départ | 0 | 1 | 2 | 3 | 4 | 10 |
|---|---|---|---|---|---|---|
| Instructions exécutées | | | | | | |

1. De combien le nombre d'instructions augmente-t-il quand on ajoute **un** jeton dans A ?
2. **Prédire** le nombre d'instructions pour 10 jetons, puis vérifier avec la machine (régler « A au départ » sur 10).
3. Prédire le nombre d'instructions pour 1 000 jetons.

<details>
<summary>Réponses</summary>

1, 5, 9, 13, 17, puis 41 pour 10 jetons. Chaque jeton de A coûte 4 instructions (lignes 1, 2, 3 et 4), et il faut un dernier test pour s'arrêter : 4 × n + 1 instructions. Pour 1 000 jetons : 4 001 instructions. Deux fois plus de jetons, environ deux fois plus d'instructions.

</details>

## <Icone nom="triangle-alert" /> 4. Une instruction ambiguë

On remplace les lignes 3 et 4 par une seule ligne :

```text
3. Ajouter quelques jetons dans B, puis aller à la ligne 1.
```

Relancer la machine humaine avec ce programme. Le processeur doit appliquer la règle du jeu : il n'exécute que ce qui est écrit, sans rien deviner.

<ReflectionInput label="Que se passe-t-il à la ligne 3 ? Pourquoi une machine ne peut-elle pas exécuter cette instruction ?" placeholder="La machine …" rows={3} />

<details>
<summary>Ce qu'il faut en retenir</summary>

« Quelques » ne désigne pas un nombre précis : deux processeurs humains peuvent faire des choix différents, et une machine n'a aucun moyen de choisir. Une instruction élémentaire doit être **précise** et ne laisser **aucun choix**. Chaque exécution d'un algorithme, avec les mêmes données d'entrée, doit donner le même résultat.

</details>

## <Icone nom="swords" /> 5. La course des machines

Deux équipes (processeur, boîte A, boîte B, secrétaire) exécutent le même programme, celui de la partie 1, avec **5 jetons** au départ. Le reste de la classe chronomètre et vérifie les deux tableaux d'état.

Règles :

- une équipe termine quand son processeur annonce l'arrêt ;
- une seule erreur dans le tableau d'état (mauvaise ligne, mauvais nombre de jetons) annule le résultat de l'équipe.

<ReflectionInput label="L'équipe la plus rapide était-elle la plus juste ? Quelle différence avec un vrai processeur ?" placeholder="La plus rapide … ; un processeur …" rows={3} />

<details>
<summary>Éléments de réponse</summary>

Résultat attendu : 10 jetons dans B, après 21 instructions. Un processeur exécute des milliards d'instructions élémentaires par seconde sans erreur d'exécution. En revanche, il exécute exactement ce qui est écrit : si le programme est faux, le résultat est faux, aussi vite.

</details>

## <Icone nom="wrench" /> 6. Modifier le programme

1. Modifier le programme pour qu'il **triple** le nombre de jetons au lieu de le doubler. Écrire le nouveau programme ligne par ligne, en précisant pour chaque ligne la ligne suivante.
2. **Prédire** le nombre d'instructions exécutées pour 3 jetons avec ce nouveau programme, puis l'exécuter à la main pour vérifier.

<details>
<summary>Une solution</summary>

```text
1. Si A est vide, s'arrêter ; sinon, aller à la ligne 2.
2. Retirer un jeton de A, puis aller à la ligne 3.
3. Ajouter un jeton dans B, puis aller à la ligne 4.
4. Ajouter un jeton dans B, puis aller à la ligne 5.
5. Ajouter un jeton dans B, puis aller à la ligne 1.
```

Seule la suite de la ligne 4 change, et une ligne 5 s'ajoute. Chaque jeton de A coûte maintenant 5 instructions : 5 × 3 + 1 = 16 instructions pour 3 jetons, et B contient 9 jetons.

</details>

## <Icone nom="refresh-cw" /> 7. Un autre programme

La machine ci-dessous contient un autre programme, en trois lignes. Au départ, A contient 4 jetons et B en contient 3.

1. **Prédire** le contenu de B à l'arrêt et le nombre d'instructions exécutées.
2. Formuler le problème que résout ce programme : données d'entrée, donnée de sortie.
3. Vérifier avec la machine, puis essayer d'autres valeurs de départ.

<MachineCompteurs programme="additionner" a={4} b={3} cacherTableau />

<details>
<summary>Réponses</summary>

B contient 7 jetons, après 13 instructions (3 par jeton de A, plus le test final). Entrée : deux nombres a et b ; sortie : leur somme a + b, dans B.

</details>

## <Icone nom="lightbulb" /> Pour aller plus loin

Que calcule ce programme ? Au départ, A contient n jetons et B est vide.

```text
1. Si A est vide, s'arrêter ; sinon, aller à la ligne 2.
2. Retirer un jeton de A, puis aller à la ligne 3.
3. Si A est vide, s'arrêter ; sinon, aller à la ligne 4.
4. Retirer un jeton de A, puis aller à la ligne 5.
5. Ajouter un jeton dans B, puis aller à la ligne 1.
```

Le tester à la main avec 7 jetons, puis avec 8 jetons, avant de conclure.

<details>
<summary>Réponse</summary>

Avec 7 jetons, B en contient 3 ; avec 8 jetons, B en contient 4. Le programme calcule la **moitié** de n, arrondie à l'entier inférieur : il retire les jetons de A deux par deux et n'en ajoute qu'un dans B à chaque fois.

</details>

---

Suite du chapitre : [TP : Prédire, exécuter, modifier](/cours/iai/c4_tp_predire_modifier), puis [TP : Compter les opérations](/cours/iai/c4_tp_compter_operations).
