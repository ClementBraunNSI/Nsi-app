---
title: "TP : Règle écrite ou arbre appris"
description: "Trier les messages de la tanière avec une règle écrite, puis avec un arbre de décision construit à partir d'exemples étiquetés, et comparer les deux sur des messages nouveaux ; concours d'arbres sur un jeu de test caché."
level: iai
chapter: "7 · Entraîner une IA"
icon: "tree-deciduous"
prerequisites: []
audience: apercu
---

# Règle écrite ou arbre appris

La messagerie de la tanière déborde : concours truqués, faux colis, promotions, mais aussi les messages du club de hand et les devoirs. Il faut un filtre qui range chaque message dans la classe « indésirable » ou « légitime ».

Deux façons de le fabriquer sont comparées ici : **écrire une règle** à la main, ou **construire un arbre de décision** à partir d'exemples dont on connaît la bonne réponse.

## Objectifs

- Étiqueter des exemples et mettre une partie d'entre eux de côté pour le test.
- Distinguer une règle formalisée par une personne et un modèle dont les paramètres sont réglés à partir de données.
- Construire un arbre de décision en retenant, à chaque étape, le test qui fait le moins d'erreurs.
- Comparer deux classifieurs sur des exemples nouveaux.

# Partie 1 : Étiqueter les messages <Icone nom="tag" />

Chaque message est décrit par trois **caractéristiques** : le nombre de liens qu'il contient, le nombre de « ! » dans son objet, et le fait que l'expéditeur figure ou non dans les contacts.

| n° | Objet du message | liens | « ! » | expéditeur connu | étiquette |
|---|---|---|---|---|---|
| 1 | Smartphone offert au gagnant du tirage !!! | 3 | 3 | non | |
| 2 | Colis en attente : régler 1,99 € de frais ! | 2 | 1 | non | |
| 3 | Compte bloqué : confirmer le mot de passe !! | 1 | 2 | non | |
| 4 | Promo -70 % aujourd'hui seulement !! | 4 | 2 | non | |
| 5 | Crypto : doubler son argent en 24 h !!!! | 2 | 4 | non | |
| 6 | Carte cadeau de 500 € à récupérer ! | 3 | 1 | non | |
| 7 | Lot gagné : répondre avant minuit !!!! | 1 | 4 | non | |
| 8 | Livraison impossible, reprogrammer ici | 2 | 0 | non | |
| 9 | Vidéo trop drôle, à voir absolument !! | 1 | 2 | oui | |
| 10 | Abonnement expiré : mettre à jour la carte ! | 2 | 1 | non | |
| 11 | Entraînement de hand décalé à 18 h | 0 | 0 | oui | |
| 12 | Photos de la sortie au lac ! | 1 | 1 | oui | |
| 13 | Anniversaire de Lila samedi !! | 0 | 2 | oui | |
| 14 | Devoir de maths pour jeudi | 0 | 0 | oui | |
| 15 | Lien du diaporama pour l'exposé | 1 | 0 | oui | |
| 16 | Bravo pour le match !!! | 0 | 3 | oui | |
| 17 | Horaires du CDI modifiés | 0 | 0 | oui | |
| 18 | Lettre d'information du club de théâtre | 3 | 0 | non | |
| 19 | Rendez-vous chez le dentiste confirmé | 1 | 0 | non | |
| 20 | Recette de la tarte aux pommes | 1 | 0 | oui | |

**1. Seul**

Remplir la colonne **étiquette** : « indésirable » ou « légitime », pour chacun des 20 messages.

**2. En groupe**

Comparer les étiquettes du groupe. Repérer les messages sur lesquels les avis divergent (le message 9 vient-il vraiment d'un ami ? une promotion est-elle toujours indésirable ?).

**3. En classe**

Se mettre d'accord sur une étiquette pour chaque message, puis comparer avec les étiquettes de l'atelier de la partie 3 (tableau « Les 20 exemples d'entraînement »).

<ReflectionInput label="Qui a décidé qu'un message est indésirable ? Quelles conséquences si deux personnes étiquettent différemment ?" rows="3" />

> **Remarque : mettre des exemples de côté**
> Dix autres messages, étiquetés en même temps, sont **mis de côté** : ce sont les **données de test**. Ils ne sont pas regardés avant la partie 4. Les 20 messages ci-dessus sont les **données d'entraînement**.

# Partie 2 : Écrire une règle <Icone nom="pencil" />

1. Écrire une règle de tri qui n'utilise que les trois caractéristiques. Par exemple :

```text
SI liens ≥ 2 ALORS
    classer « indésirable »
SINON
    classer « légitime »
FIN SI
```

2. Appliquer la règle du groupe aux 20 messages et compter ses **erreurs** (messages dont la classe obtenue diffère de l'étiquette).
3. Modifier la règle pour faire moins d'erreurs. Noter la meilleure règle obtenue et son nombre d'erreurs.

<ReflectionInput label="La règle du groupe et son nombre d'erreurs sur les 20 messages" rows="4" />

<Indices>
<Indice>

La règle d'exemple, « liens ≥ 2 », se trompe sur 4 messages : le message 18 (légitime, 3 liens) et les messages 3, 7 et 9 (indésirables, moins de 2 liens).

</Indice>
<Indice>

Une règle peut combiner deux conditions : « SI l'expéditeur est inconnu ET ... ».

</Indice>
</Indices>

# Partie 3 : Construire un arbre à partir des exemples <Icone nom="git-fork" />

Cette fois, ce ne sont plus les personnes qui choisissent les tests : on applique une **méthode** aux exemples étiquetés.

> **Méthode : le test qui fait le moins d'erreurs**
> Pour chaque test possible, partager les exemples en deux groupes (« oui » et « non »). Chaque groupe prédit sa classe majoritaire ; ses erreurs sont les exemples de l'autre classe. Retenir le test dont le total d'erreurs est le plus petit, puis recommencer sur chaque feuille qui contient encore des erreurs.

1. Au départ, l'arbre n'est qu'une feuille. Combien d'erreurs fait-elle ? Pourquoi ?
2. Cliquer sur **Découper** : l'atelier liste chaque test possible avec son nombre d'erreurs. Vérifier à la main, sur le tableau de la partie 1, le nombre d'erreurs du test « expéditeur connu ? ».
3. Retenir le test qui fait le moins d'erreurs. Recommencer sur la feuille qui contient le plus d'erreurs.
4. S'arrêter quand plus aucun test ne réduit les erreurs, ou après deux niveaux de tests. Recopier l'arbre obtenu et noter son nombre d'erreurs sur les 20 exemples.
5. Ne **pas** encore cliquer sur les boutons de test.

<ArbreDecision />

<Indices>
<Indice>

Une feuille seule prédit la classe majoritaire. Avec 10 messages de chaque classe, elle fait 10 erreurs.

</Indice>
<Indice>

« expéditeur connu ? » : le groupe « oui » contient 9 messages (8 légitimes, 1 indésirable), le groupe « non » en contient 11 (9 indésirables, 2 légitimes). Total : 1 + 2 = 3 erreurs.

</Indice>
<Indice>

Après « expéditeur connu ? », la feuille « non » se découpe avec « « ! » ≥ 1 ? ». L'arbre fait alors 2 erreurs sur les 20 exemples.

</Indice>
</Indices>

> **À retenir : les paramètres de l'arbre**
> Les caractéristiques testées et les seuils choisis sont les **paramètres** de l'arbre. Ils ont été **réglés à partir des exemples**, en appliquant toujours la même méthode : c'est un **apprentissage supervisé**. Une fois l'arbre construit, ces paramètres ne changent plus.

# Partie 4 : Comparer sur des messages nouveaux <Icone nom="scale" />

Voici les dix messages mis de côté, avec leur étiquette.

| n° | Objet du message | liens | « ! » | expéditeur connu | étiquette |
|---|---|---|---|---|---|
| T1 | Remboursement d'impôts : cliquer ici ! | 1 | 1 | non | indésirable |
| T2 | Concours : tablette à gagner !!! | 2 | 3 | non | indésirable |
| T3 | Code de vérification expiré, se reconnecter | 1 | 0 | non | indésirable |
| T4 | Sortie cinéma vendredi ? | 0 | 0 | oui | légitime |
| T5 | Résultats du cross !! | 1 | 2 | oui | légitime |
| T6 | Inscription au tournoi : places limitées ! | 2 | 1 | non | légitime |
| T7 | Offre spéciale abonnés !! | 3 | 2 | non | indésirable |
| T8 | Notes du conseil de classe | 0 | 0 | oui | légitime |
| T9 | Gain exceptionnel, réclamer le prix !!!! | 2 | 4 | non | indésirable |
| T10 | Merci pour le gâteau ! | 0 | 1 | oui | légitime |

1. Appliquer la règle écrite de la partie 2 aux dix messages. Compter ses erreurs.
2. Dans l'atelier, cliquer sur **Messages mis de côté** : l'arbre est appliqué aux dix messages. Compter ses erreurs.
3. Compléter le tableau.

| | Erreurs sur les 20 messages d'entraînement | Erreurs sur les 10 messages de test |
|---|---|---|
| Règle écrite du groupe | | |
| Arbre de décision | | |

<ReflectionInput label="Lequel des deux classifieurs se trompe le moins sur les messages nouveaux ? Pourquoi les erreurs sur les messages de test comptent-elles davantage ?" rows="4" />

> **Remarque**
> La règle « liens ≥ 2 » fait 3 erreurs sur les messages de test, l'arbre en fait 2. L'écart est faible ici, car il y a peu de messages et peu de caractéristiques. Avec des milliers de caractéristiques (chaque mot d'un message, par exemple), plus personne ne sait écrire la règle à la main ; une méthode appliquée aux données, elle, fonctionne toujours.

# Partie 5 : Concours « renard ou chien ? » <Icone nom="trophy" />

Sur des photos prises par des pièges photographiques, il faut distinguer les **renards** des **chiens**. Chaque photo a été décrite par trois caractéristiques.

## Les cartes d'entraînement

| Carte | poids estimé (kg) | queue touffue | collier | étiquette |
|---|---|---|---|---|
| 1 | 6 | oui | non | renard |
| 2 | 7 | oui | non | renard |
| 3 | 5 | oui | non | renard |
| 4 | 8 | oui | non | renard |
| 5 | 6 | oui | non | renard |
| 6 | 9 | oui | non | renard |
| 7 | 4 | oui | non | renard |
| 8 | 7 | non (queue mouillée) | non | renard |
| 9 | 6 | oui | non | renard |
| 10 | 5 | oui | non | renard |
| 11 | 30 | non | oui | chien |
| 12 | 32 | non | oui | chien |
| 13 | 12 | non | oui | chien |
| 14 | 2 | non | oui | chien |
| 15 | 3 | oui | oui | chien |
| 16 | 22 | oui | oui | chien |
| 17 | 9 | oui | non | chien |
| 18 | 8 | non | oui | chien |
| 19 | 6 | non | oui | chien |
| 20 | 11 | non | oui | chien |

## Règles du concours

**1. Construire**

Par groupes, sur papier, construire un arbre de décision **à deux niveaux de tests au plus** à partir des 20 cartes. Compter ses erreurs sur les cartes d'entraînement.

Comme au jeu « Qui est-ce ? », la meilleure question est celle qui sépare le mieux les deux classes.

**2. Tester**

Dix autres cartes sont **cachées** : elles ne sont révélées qu'à la fin. Chaque groupe reproduit son arbre dans l'atelier ci-dessous, puis clique sur **Cartes cachées**. Le gagnant est le groupe dont l'arbre fait le moins d'erreurs sur les cartes cachées.

<ArbreDecision jeu="animaux" />

**3. Débattre**

Comparer les résultats de tous les groupes dans un tableau.

| Groupe | Tests de l'arbre | Erreurs à l'entraînement | Erreurs sur les cartes cachées |
|---|---|---|---|
| | | | |
| | | | |
| | | | |

<ReflectionInput label="Le groupe qui faisait le moins d'erreurs à l'entraînement a-t-il gagné ? Sur quelles cartes cachées le test « collier ? » se trompe-t-il, et pourquoi ?" rows="4" />

<Indices>
<Indice>

Sur les cartes d'entraînement, tous les chiens sauf un portent un collier, et aucun renard n'en porte. Le test « collier ? » ne fait qu'une erreur.

</Indice>
<Indice>

Parmi les cartes cachées, plusieurs chiens ont été photographiés sans collier. Le collier ne décrit pas l'animal : il décrit la façon dont les photos d'entraînement ont été prises.

</Indice>
</Indices>

> **À retenir**
> Un arbre qui fait très peu d'erreurs sur les exemples d'entraînement n'est pas forcément le meilleur sur des exemples nouveaux. Il a pu s'appuyer sur un détail propre à ces exemples (ici, le collier) qui ne se retrouve pas ailleurs. Seul un **jeu de test**, mis de côté et jamais utilisé pour construire l'arbre, permet de le savoir.

## Pour aller plus loin

- L'arbre de la partie 3 est traduit en Python avec des `if` imbriqués dans la [fiche d'exercices](c7_exercices.md) (exercice 2.1).
- Le TP [Tester et juger un classifieur](c7_tp_tester_et_juger.md) reprend cet arbre sur des messages d'un autre genre.
