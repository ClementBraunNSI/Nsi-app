---
title: "TP : Le neurone artificiel"
description: "Jouer un neurone en classe, calculer des sommes pondérées, puis régler à la main les poids et le seuil d'un neurone qui commande un arrosage automatique."
level: iai
chapter: "7 · Entraîner une IA"
icon: "brain"
prerequisites: []
audience: apercu
---

# Le neurone artificiel

Les systèmes d'IA les plus répandus sont des **réseaux de neurones**. Leur brique de base, le **neurone artificiel**, ne fait qu'un calcul très simple : une somme pondérée, comparée à un seuil. Ce TP fait d'abord jouer ce calcul par la classe, puis règle un neurone à la main pour qu'il classe des exemples.

## Objectifs

- Calculer la sortie d'un neurone artificiel pour des entrées, des poids et un seuil donnés.
- Interpréter le rôle d'un poids positif, négatif ou nul.
- Ajuster des poids et un seuil pour réduire les erreurs sur des exemples étiquetés.
- Décrire le principe d'un réseau de neurones : des neurones assemblés.

> **Rappel : le calcul d'un neurone**
> Chaque entrée est multipliée par son **poids** ; on additionne : c'est la **somme pondérée**. Si elle atteint le **seuil** (somme ≥ seuil), la sortie vaut **1** ; sinon, elle vaut **0**. Les poids et le seuil sont les **paramètres** du neurone.

# Partie 1 : Prendre un parapluie ? <Icone nom="umbrella" />

Un neurone décide chaque matin s'il faut emporter un parapluie. Il a trois entrées, qui valent 0 ou 1 :

| Entrée | Signification | Poids |
|---|---|---|
| x₁ | le ciel est couvert (1) ou non (0) | 2 |
| x₂ | la météo annonce de la pluie (1) ou non (0) | 3 |
| x₃ | le trajet à pied dure plus de 10 minutes (1) ou non (0) | 1 |

Le seuil vaut **4**. Une sortie égale à 1 signifie « prendre le parapluie ».

Exemple : lundi, ciel couvert, pluie annoncée, trajet court. Somme pondérée : 2 × 1 + 3 × 1 + 1 × 0 = 5. Comme 5 ≥ 4, la sortie vaut 1.

1. Compléter le tableau.

| Jour | x₁ | x₂ | x₃ | Somme pondérée | Sortie |
|---|---|---|---|---|---|
| Lundi | 1 | 1 | 0 | 5 | 1 |
| Mardi | 1 | 0 | 1 | | |
| Mercredi | 0 | 1 | 1 | | |
| Jeudi | 1 | 0 | 0 | | |
| Vendredi | 0 | 0 | 1 | | |
| Samedi | 1 | 1 | 1 | | |

2. Une seule entrée égale à 1 peut-elle suffire à faire sortir 1 ? Justifier.
3. Quel seuil faudrait-il choisir pour que l'annonce de pluie suffise, à elle seule, à faire prendre le parapluie ? Quelles sorties du tableau changent alors ?

<Indices>
<Indice>

Mardi : 2 × 1 + 3 × 0 + 1 × 1 = 3. Comme 3 est inférieur à 4, la sortie vaut 0.

</Indice>
<Indice>

Le plus grand poids vaut 3, qui est inférieur au seuil 4 : aucune entrée ne suffit seule. Avec un seuil de 3, l'annonce de pluie suffit ; il faut alors recalculer la comparaison pour chaque jour.

</Indice>
</Indices>

## Le neurone humain

Quatre élèves jouent le neurone devant la classe.

**1. Installer**

- Trois élèves sont les **entrées** x₁, x₂, x₃ : chacun tient une carte avec son poids (2, 3 ou 1).
- Un quatrième élève est le **neurone** : le seuil, 4, est écrit au tableau derrière lui.

**2. Jouer**

- Un jour est annoncé (par exemple « mercredi : ciel dégagé, pluie annoncée, trajet long »).
- Chaque entrée dit à voix haute « entrée × poids » : « 0 », « 3 », « 1 ».
- Le neurone additionne, compare au seuil et **lève le bras** si la somme atteint le seuil.
- La classe vérifie avec le tableau.

**3. Modifier**

- La classe propose une nouvelle valeur pour **un seul** poids, ou pour le seuil, afin que le neurone lève le bras le mardi.
- On rejoue les six jours avec ces nouveaux paramètres : quels jours ont changé ?

<ReflectionInput label="Le neurone « décide »-t-il vraiment ? Que fait-il, exactement ?" rows="3" />

> **Pour aller plus loin : la soirée**
> Même exercice pour la question « aller ou non à une soirée ». Entrées possibles : des amis y vont, un contrôle a lieu le lendemain, la soirée est loin. Chacun choisit ses poids et son seuil, puis compare avec un voisin : les poids traduisent ce qui compte pour chacun. Un poids négatif (le contrôle du lendemain) fait baisser la somme.

## Le même calcul en Python

La fonction `neurone` reçoit la liste des entrées, la liste des poids et le seuil.

1. **Lire** la fonction et **prédire** les deux lignes affichées.
2. **Exécuter** pour vérifier.
3. **Compléter** le programme pour afficher la sortie de mercredi, jeudi, vendredi et samedi, et comparer avec le tableau.
4. **Modifier** le seuil pour que l'annonce de pluie suffise : vérifier la réponse à la question 3.

<PythonPlayground initialCode={"def neurone(entrees, poids, seuil):\n    somme = 0\n    for i in range(len(entrees)):\n        somme = somme + entrees[i] * poids[i]\n    if somme >= seuil:\n        return 1\n    else:\n        return 0\n\npoids = [2, 3, 1]\nseuil = 4\nprint('Lundi :', neurone([1, 1, 0], poids, seuil))\nprint('Mardi :', neurone([1, 0, 1], poids, seuil))"} />

# Partie 2 : Régler un neurone d'arrosage <Icone nom="sprout" />

Dans un jardin, deux **capteurs** mesurent l'humidité du sol (en %) et la température (en °C). Un neurone reçoit ces deux mesures ; sa sortie commande la pompe : 1 = arroser, 0 = ne pas arroser.

Une jardinière a noté, pour 18 relevés, s'il fallait arroser ou non : ce sont les **étiquettes**. Il s'agit de trouver des poids et un seuil pour que le neurone fasse le moins d'erreurs possible sur ces exemples.

<Neurone />

**1. Observer**

Au départ, p₁ = 0, p₂ = 1 et le seuil vaut 25.

1. Combien d'erreurs le neurone fait-il ?
2. Avec p₁ = 0, quelle mesure n'a aucun effet sur la sortie ?
3. Les erreurs sont-elles plutôt des faux positifs (arrosage inutile) ou des faux négatifs (plante non arrosée) ? Lire le tableau croisé.

**2. Calculer**

Cliquer sur le relevé « humidité 40 %, température 33 °C ».

1. Calculer à la main la somme pondérée et la sortie, puis comparer avec l'atelier.
2. Recommencer avec un relevé entouré de rouge : pourquoi est-il mal classé ?

**3. Un seul capteur**

1. Garder p₁ = 0 et p₂ = 1. Chercher le seuil qui fait le moins d'erreurs. Combien en reste-t-il ?
2. Régler maintenant p₁ = −1 et p₂ = 0. Chercher le meilleur seuil. Combien d'erreurs reste-t-il ?
3. Pourquoi le poids de l'humidité doit-il être **négatif** ?

**4. Les deux capteurs**

1. Régler les trois paramètres pour faire le moins d'erreurs possible. Noter les valeurs trouvées.
2. Comparer avec les autres groupes : les réglages sont-ils tous les mêmes ? Font-ils tous le même nombre d'erreurs ?

<ReflectionInput label="Les meilleurs poids et seuil trouvés, et le nombre d'erreurs obtenu" rows="2" />

<Indices>
<Indice>

Avec la température seule, il reste au moins 6 erreurs : une température élevée ne suffit pas à dire que le sol est sec.

</Indice>
<Indice>

Avec p₁ = −1 et p₂ = 0, la somme vaut « moins l'humidité ». La condition −humidité ≥ −35 revient à « humidité ≤ 35 » : arroser quand le sol est assez sec. Il reste 3 erreurs.

</Indice>
<Indice>

Un poids négatif pour l'humidité, positif pour la température : essayer p₁ = −0,5 et p₂ = 1, puis chercher le seuil.

</Indice>
</Indices>

> **À retenir : régler n'est pas comprendre**
> Le neurone ne « sait » pas ce qu'est un sol sec : il calcule une somme. Les poids et le seuil ont été **réglés à partir d'exemples étiquetés**, ici à la main. Une fois le système installé dans le jardin, ses paramètres **ne changent plus** : s'il se trompe sur un nouveau type de sol, il continuera à se tromper tant qu'on ne le règle pas de nouveau.

# Partie 3 : Assembler des neurones <Icone nom="network" />

Un **réseau de neurones** assemble des neurones : les sorties des uns servent d'entrées aux autres.

L'arrosage est amélioré avec trois neurones :

- le neurone **A** reçoit l'humidité et sort 1 si le sol est sec ;
- le neurone **B** reçoit la prévision météo et sort 1 si de la pluie est prévue dans les heures qui viennent ;
- le neurone **C** reçoit les sorties de A et de B, avec les poids **1** (pour A) et **−1** (pour B), et le seuil **1**. Sa sortie commande la pompe.

```text
humidité ──► [ A ] ──(poids 1)──┐
                                 ├──► [ C ] ──► pompe
prévision ─► [ B ] ──(poids −1)─┘
```

1. Compléter le tableau des sorties du neurone C.

| Sortie de A | Sortie de B | Somme pondérée de C | Sortie de C |
|---|---|---|---|
| 0 | 0 | | |
| 0 | 1 | | |
| 1 | 0 | | |
| 1 | 1 | | |

2. Dans quel seul cas la pompe se met-elle en marche ? Traduire en une phrase.

<Indices>
<Indice>

Pour A = 1 et B = 1 : 1 × 1 + (−1) × 1 = 0, qui est inférieur au seuil 1 : la sortie vaut 0.

</Indice>
</Indices>

> **À retenir**
> Chaque neurone fait le même petit calcul. C'est leur **assemblage**, en couches, qui permet à un réseau de traiter des entrées très riches (les millions de pixels d'une image, par exemple). Les grands réseaux comptent des milliards de poids : personne ne les règle à la main, un programme d'entraînement les ajuste à partir d'exemples. Cet entraînement n'est pas étudié ici.

## Pour aller plus loin

- Calculs de sorties de neurones et fonction `neurone` à compléter : [fiche d'exercices](c7_exercices.md), exercices 1.1 et 3.2.
- Le neurone d'arrosage est un **système qui agit** : capteurs en entrée, pompe en sortie. Voir le TP [Tester et juger un classifieur](c7_tp_tester_et_juger.md), partie 4.
