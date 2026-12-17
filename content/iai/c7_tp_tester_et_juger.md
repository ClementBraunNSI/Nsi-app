---
title: "TP : Tester et juger un classifieur"
description: "Mesurer les erreurs d'un classifieur avec le tableau croisé, le tester sur des messages mal représentés dans ses données, juger la gravité des erreurs, puis schématiser les étapes de sa fabrication."
level: iai
chapter: "7 · Entraîner une IA"
icon: "scale"
prerequisites: []
audience: apercu
---

# Tester et juger un classifieur

L'arbre de décision du TP [Règle écrite ou arbre appris](c7_tp_regle_ou_arbre.md) trie les messages de la tanière. Avant de le mettre en service, il faut savoir **combien** il se trompe, **comment** il se trompe, et **pour quels messages**. Ce TP mesure ses erreurs, cherche d'où elles viennent, puis retrace toutes les étapes de sa fabrication.

## Objectifs

- Construire un tableau croisé des erreurs et calculer un taux de réussite.
- Distinguer faux positifs et faux négatifs, et juger lesquels sont les plus graves selon l'usage.
- Expliquer pourquoi un système se trompe davantage sur des situations peu représentées dans ses données, ou postérieures à sa date de coupure.
- Décrire un système qui agit : capteurs, modèle, actionneurs.
- Schématiser les étapes de fabrication d'un système d'IA simple.

L'arbre étudié est celui construit en classe :

```text
expéditeur connu ?
├── oui → légitime
└── non → au moins un « ! » ?
          ├── oui → indésirable
          └── non → légitime
```

# Partie 1 : Le tableau croisé, à la main <Icone nom="table" />

La classe **positive** est « indésirable » : c'est celle que le filtre cherche à repérer.

| n° | Objet du message | « ! » | expéditeur connu | étiquette | classé par l'arbre |
|---|---|---|---|---|---|
| T1 | Remboursement d'impôts : cliquer ici ! | 1 | non | indésirable | |
| T2 | Concours : tablette à gagner !!! | 3 | non | indésirable | |
| T3 | Code de vérification expiré, se reconnecter | 0 | non | indésirable | |
| T4 | Sortie cinéma vendredi ? | 0 | oui | légitime | |
| T5 | Résultats du cross !! | 2 | oui | légitime | |
| T6 | Inscription au tournoi : places limitées ! | 1 | non | légitime | |
| T7 | Offre spéciale abonnés !! | 2 | non | indésirable | |
| T8 | Notes du conseil de classe | 0 | oui | légitime | |
| T9 | Gain exceptionnel, réclamer le prix !!!! | 4 | non | indésirable | |
| T10 | Merci pour le gâteau ! | 1 | oui | légitime | |

1. Appliquer l'arbre à chaque message et remplir la dernière colonne.
2. Compléter le tableau croisé des erreurs, en effectifs.

| | Classé « indésirable » | Classé « légitime » |
|---|---|---|
| En réalité « indésirable » | | |
| En réalité « légitime » | | |

3. Nommer chaque case d'erreur : **faux positif** ou **faux négatif** ?
4. Calculer le **taux de réussite** : nombre de messages bien classés ÷ nombre de messages.
5. Réécrire le tableau en **fréquences** (chaque effectif divisé par le nombre total de messages).

Vérifier avec le tableau ci-dessous, puis basculer en fréquences.

<TableauCroise classes="indésirable|légitime" effectifs="4;1;1;4" titre="L'arbre de la classe sur les 10 messages de test" />

<Indices>
<Indice>

Un **faux positif** est un message légitime classé « indésirable » ; un **faux négatif** est un message indésirable classé « légitime ».

</Indice>
<Indice>

Le message T3 n'a aucun « ! » et vient d'un inconnu : l'arbre le classe « légitime ». Le message T6 a un « ! » et vient d'un inconnu : l'arbre le classe « indésirable ».

</Indice>
</Indices>

# Partie 2 : Des messages d'un autre genre <Icone nom="users" />

L'arbre a été construit sur 20 messages. Est-il aussi fiable sur tous les messages que la tanière reçoit ?

<ArbreDecision jeu="messages-biais" />

1. Dans l'atelier, reconstruire l'arbre de la classe : découper avec « expéditeur connu ? », puis découper la feuille « non » avec « « ! » ≥ 1 ? ».
2. Tester l'arbre sur chacun des trois jeux de test, et compléter le tableau.

| Jeu de test | Nombre de messages | Taux de réussite | Faux positifs | Faux négatifs |
|---|---|---|---|---|
| Messages mis de côté | 10 | | | |
| Messages du lycée et des clubs | 8 | | | |
| Messages reçus deux ans plus tard | 8 | | | |

## Un groupe peu représenté

3. Parmi les 20 messages d'entraînement, combien ressemblent aux messages du lycée et des clubs (messages automatiques, envoyés par un expéditeur inconnu, souvent avec un lien et un « ! ») ?
4. Quel type d'erreur l'arbre commet-il sur ces messages ? Quelles peuvent en être les conséquences pour un élève ?
5. Que faudrait-il changer dans les **données** pour réduire ces erreurs ?

<ReflectionInput label="Pourquoi l'arbre se trompe-t-il autant sur les messages du lycée et des clubs ?" rows="3" />

## La date de coupure

6. Sur les messages reçus deux ans plus tard, quel type d'erreur domine ? D'où viennent ces nouvelles arnaques ?
7. Pourquoi l'arbre ne pouvait-il pas les repérer ? Utiliser l'expression **date de coupure**.
8. Un modèle entraîné sur des données de 2023 peut-il indiquer qui a gagné la Coupe du monde de football 2026 ? Justifier.

<Indices>
<Indice>

Une seule lettre d'information automatique figure parmi les 20 messages d'entraînement. Presque tous les messages d'inconnus avec un « ! » y sont indésirables : l'arbre a reproduit cette particularité.

</Indice>
<Indice>

Deux ans plus tard, des comptes connus ont été piratés : les arnaques viennent d'expéditeurs connus, sans « ! ». Aucun exemple de ce genre n'existait à la date de collecte des données.

</Indice>
</Indices>

> **À retenir : biais et représentativité**
> Un modèle reproduit les particularités de ses données d'entraînement. Si une situation y est **peu représentée** (des messages automatiques, une autre langue, certains visages), le système se trompe davantage pour elle : c'est un **biais**. Les données s'arrêtent à leur **date de coupure** : ce qui apparaît ensuite leur échappe. Un bon taux de réussite sur un jeu de test ne garantit rien pour des situations absentes de ce jeu.

<ReflectionInput label="Quels groupes de messages ont été oubliés dans le jeu de données de la classe ? (langues, expéditeurs, types de messages...)" rows="3" />

# Partie 3 : Quelle erreur est la plus grave ? <Icone nom="triangle-alert" />

Dans chaque situation, la classe positive est celle que le système doit repérer.

| Système | Classe positive | Un faux positif, c'est... | Un faux négatif, c'est... | L'erreur la plus grave |
|---|---|---|---|---|
| Détecteur de fumée | il y a un feu | | | |
| Filtre de messages | message indésirable | | | |
| Contrôle des bagages à l'aéroport | objet dangereux | | | |

1. Compléter le tableau et justifier la dernière colonne.
2. Pour le détecteur de fumée, le fabricant préfère-t-il un appareil qui sonne trop souvent ou pas assez ? Que penser d'une alarme qui sonne chaque fois qu'un toast brûle ?

## Un taux de réussite trompeur

Sur 100 messages, 95 sont légitimes et 5 indésirables. Un filtre très paresseux classe **tous** les messages « légitime ».

<TableauCroise classes="indésirable|légitime" effectifs="0;5;0;95" titre="Un filtre qui ne bloque rien, sur 100 messages" />

3. Quel est son taux de réussite ? Ce filtre est-il utile ?
4. Pourquoi faut-il toujours regarder le tableau croisé, et pas seulement le taux de réussite ?

<Indices>
<Indice>

Détecteur de fumée : un faux positif est une alarme sans feu ; un faux négatif est un feu sans alarme. Le second peut coûter des vies.

</Indice>
<Indice>

Le filtre paresseux est bien classé pour 95 messages sur 100 : taux de réussite de 95 %. Mais il laisse passer **tous** les messages indésirables.

</Indice>
</Indices>

# Partie 4 : Un système qui agit <Icone nom="cpu" />

Dans un objet connecté, des **capteurs** mesurent, une partie **logique** décide, des **actionneurs** agissent. Construire l'alarme : déposer le capteur de luminosité en entrée, la porte ET au milieu et la sirène en sortie, puis baisser la luminosité et actionner l'interrupteur.

<IotSimulator />

Ici, la partie logique suit une **règle écrite** : « s'il fait sombre ET que l'interrupteur est sur marche, alors déclencher la sirène ». Dans un **système qui agit** fondé sur l'IA, cette partie est remplacée par un **modèle** dont les paramètres ont été réglés à partir de données, comme le neurone d'arrosage du TP [Le neurone artificiel](c7_tp_neurone.md).

1. Compléter le tableau.

| Système | Capteurs (entrée du modèle) | Sortie du modèle | Actionneurs |
|---|---|---|---|
| Arrosage automatique | humidité du sol, température | arroser ou non | pompe |
| Porte automatique d'un magasin | | une personne approche ou non | |
| Aspirateur robot | | | |
| Freinage d'urgence d'une voiture | | | |

2. Pour le freinage d'urgence, décrire un faux positif et un faux négatif. Lequel est le plus grave ?
3. Pourquoi une erreur est-elle plus lourde de conséquences dans un système qui agit que dans un filtre de messages ?

> **À retenir**
> Dans un système qui agit, la sortie du modèle devient une **action** dans le monde réel : la pompe qui ne s'arrête pas, le frein qui se déclenche sans raison ou qui ne se déclenche pas. La fiabilité du modèle doit être mesurée en tenant compte de ces conséquences.

# Partie 5 : Les étapes de fabrication du classifieur <Icone nom="workflow" />

Production attendue : le **schéma des étapes** de fabrication du filtre de la classe, avec les choix faits à chaque étape.

```text
DONNÉES ──► CARACTÉRISTIQUES ──► ÉTIQUETTES ──► APPRENTISSAGE ──► TEST ──► USAGE
```

Pour chaque étape, noter sur le schéma :

| Étape | Ce qui a été fait en classe | Choix faits, et par qui |
|---|---|---|
| Données | | Quels messages ? Combien ? De quelle période ? |
| Caractéristiques | | Pourquoi ces trois-là ? Lesquelles ont été oubliées ? |
| Étiquettes | | Qui a étiqueté ? Les avis ont-ils divergé ? |
| Apprentissage | | Quelle méthode ? Combien de niveaux de tests ? |
| Test | | Sur quels messages ? Combien d'erreurs, de quel type ? |
| Usage | | Pour qui ? Que faire d'un message classé « indésirable » : le supprimer, le ranger à part ? |

<ReflectionInput label="Pour l'usage : quelle précaution prendre, sachant que le filtre fait des faux positifs ?" rows="3" />

<Indices>
<Indice>

Données : 30 messages de la tanière, 20 pour l'entraînement et 10 mis de côté pour le test. Caractéristiques : nombre de liens, nombre de « ! », expéditeur connu ou non.

</Indice>
<Indice>

Usage : ranger les messages classés « indésirables » dans un dossier à part, consultable, plutôt que les supprimer, limite les conséquences des faux positifs.

</Indice>
</Indices>

> **Bilan**
> À chaque étape, des **personnes** font des choix : quelles données collecter, quelles caractéristiques garder, quelle étiquette donner, quelles erreurs accepter, dans quel but utiliser le système. Les erreurs et les biais d'un système d'IA viennent de ces choix et des données, pas d'une volonté du système.

## Pour aller plus loin

- Remplir un tableau croisé et calculer un taux de réussite en Python : [fiche d'exercices](c7_exercices.md), exercices 1.2 et 3.1.
