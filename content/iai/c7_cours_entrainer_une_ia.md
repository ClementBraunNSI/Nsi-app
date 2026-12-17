---
title: "Entraîner une IA"
description: "Comment un système d'IA prédictif est construit à partir d'exemples étiquetés : arbre de décision, neurone artificiel, jeu de test, tableau croisé des erreurs et biais venus des données."
level: iai
chapter: "7 · Entraîner une IA"
icon: "book-open"
prerequisites: []
audience: apercu
---

# Entraîner une IA

Un téléphone se déverrouille en reconnaissant un visage. Une application estime l'âge d'une personne sur une photo. Un logiciel signale une zone suspecte sur une radiographie. Ces tâches sont réalisées par des **systèmes d'IA**, construits à partir d'exemples.

Personne n'a écrit, ligne par ligne, les règles qu'ils appliquent : leurs **paramètres** ont été réglés à partir de **données**. Ce chapitre montre comment, et pourquoi leurs résultats dépendent autant des données que des choix des personnes qui les conçoivent.

> **Remarque : des mots choisis avec soin**
> On dit souvent qu'une IA « apprend », « comprend » ou « sait ». Ce cours décrit plutôt un système d'IA comme un **objet qui traite des données et produit une sortie**. Il est conçu, entraîné et déployé par des personnes, qui en sont responsables.

## 1. Règles écrites ou paramètres appris

Au chapitre 4, chaque algorithme suivait des règles écrites à la main. On pourrait trier les messages de la même façon :

```
Si l'expéditeur est inconnu et que le message contient au moins un « ! »,
alors classer « indésirable » ; sinon, classer « légitime ».
```

Quelqu'un a choisi ces règles et ces seuils. Pour reconnaître un visage, en revanche, personne ne sait écrire la liste des règles. On procède autrement : on rassemble des milliers d'exemples dont on connaît la bonne réponse, et on laisse un programme **régler** les paramètres d'un modèle pour que ses réponses se rapprochent de ces bonnes réponses.

> **Définition : algorithme d'IA, modèle, paramètres**
> Un **algorithme d'IA** est un algorithme dont certains **paramètres** sont **réglés à partir de données** plutôt qu'écrits à la main. L'ensemble de ces paramètres forme un **modèle**.
> Un **système d'IA** est une application qui utilise un tel modèle pour produire une sortie à partir d'une entrée.

> **Définition : IA prédictive, IA générative**
> Un système d'**IA prédictive** fournit une réponse à partir d'une entrée : une catégorie (« indésirable » ou « légitime »), une valeur (un âge estimé) ou une commande (freiner).
> Un système d'**IA générative** produit un contenu nouveau : un texte, une image, un son (chapitre 8).

| | Algorithme à règles écrites | Algorithme d'IA |
|---|---|---|
| Qui fixe les règles ? | une personne, à la conception | un programme d'entraînement, à partir d'exemples |
| Ce qu'il faut fournir | les règles | des exemples et leurs bonnes réponses |
| Exemple | calcul d'un itinéraire, recommandation du chapitre 5 | déverrouillage par le visage, filtre anti-indésirables |

> **Repères historiques**
> 1943 : W. McCulloch et W. Pitts proposent le **neurone formel**, un modèle mathématique très simplifié du neurone. 1958 : F. Rosenblatt construit le **perceptron**, une machine qui règle ses poids à partir d'exemples. Années 1980 : les **arbres de décision** se répandent. 2012 : un **réseau de neurones** profond, entraîné sur plus d'un million d'images étiquetées, réduit fortement les erreurs de reconnaissance d'images ; l'essor actuel de l'IA commence, porté par de grands volumes de données et de calcul.

![Schéma du perceptron Mark I : une caméra sur trépied reliée à des armoires de câblage](/content/iai/c7-perceptron-mark1.png)

*Le perceptron Mark I de Frank Rosenblatt, construit au laboratoire aéronautique de Cornell, d'après son manuel d'utilisation (1960). L'entrée est une caméra de 20 × 20 = 400 cellules photoélectriques ; les poids sont des potentiomètres, que des moteurs électriques font tourner pendant l'apprentissage. Schéma : John C. Hay et Albert E. Murray, domaine public (Wikimedia Commons).*

## 2. Le jeu de données

> **Définition : jeu de données, caractéristiques, étiquette**
> Un **jeu de données** est un ensemble d'**exemples**. Chaque exemple est décrit par des **caractéristiques** et accompagné de son **étiquette**, la réponse que le système doit prédire.

Pour trier des messages, les caractéristiques peuvent être le nombre de liens, le nombre de « ! », le fait que l'expéditeur soit connu ; l'étiquette est « indésirable » ou « légitime ».

| Message | liens | « ! » | expéditeur connu | étiquette |
|---|---|---|---|---|
| Smartphone offert au gagnant du tirage !!! | 3 | 3 | non | indésirable |
| Devoir de maths pour jeudi | 0 | 0 | oui | légitime |
| Lettre d'information du club de théâtre | 3 | 0 | non | légitime |

Les étiquettes sont le plus souvent attribuées **par des personnes** : quelqu'un a lu chaque message et décidé. Pour les grands systèmes, ce travail d'**annotation** porte sur des millions d'exemples ; il est souvent confié à des travailleurs payés à la tâche, dans des pays où les salaires sont bas. Une étiquette fausse ou discutable se retrouve ensuite dans le modèle.

> **Définition : données d'entraînement, données de test**
> Les exemples sont partagés en deux groupes. Les **données d'entraînement** servent à régler les paramètres. Les **données de test**, mises de côté et jamais utilisées pendant l'entraînement, servent ensuite à vérifier si le modèle fonctionne sur des exemples **nouveaux**.

## 3. Un premier modèle : l'arbre de décision

> **Définition : classifieur, arbre de décision**
> Un **classifieur** est un modèle qui range chaque exemple dans une catégorie, appelée **classe**.
> Un **arbre de décision** est un classifieur qui pose une suite de questions sur les caractéristiques (« expéditeur connu ? », « au moins 2 liens ? ») ; chaque réponse mène à une autre question ou à une **feuille**, qui donne la classe prédite.

Les **paramètres** d'un arbre sont les caractéristiques testées et les seuils choisis.

### Construire l'arbre à partir des exemples

> **Méthode : construire un arbre de décision**
> 1. Au départ, l'arbre n'est qu'une feuille qui contient tous les exemples. Elle prédit la classe **majoritaire** : ses erreurs sont les exemples de l'autre classe.
> 2. Pour chaque test possible, partager les exemples en deux groupes (« oui » et « non »), donner à chaque groupe sa classe majoritaire, et compter les erreurs.
> 3. Retenir le test qui fait **le moins d'erreurs**.
> 4. Recommencer sur chaque nouvelle feuille qui contient encore des erreurs, tant qu'un test les réduit (et sans dépasser la profondeur choisie).

Sur les 20 messages d'entraînement de l'atelier (10 indésirables, 10 légitimes), une feuille seule fait 10 erreurs. Voici les meilleurs tests possibles à la racine :

| Test | Groupe « oui » | Groupe « non » | Erreurs |
|---|---|---|---|
| expéditeur connu ? | 9 messages → légitime (1 erreur) | 11 messages → indésirable (2 erreurs) | **3** |
| au moins 2 liens ? | 8 messages → indésirable (1 erreur) | 12 messages → légitime (3 erreurs) | 4 |
| au moins un « ! » ? | 12 messages → indésirable (3 erreurs) | 8 messages → légitime (1 erreur) | 4 |

On retient « expéditeur connu ? ». Dans le groupe « non », le test « au moins un « ! » ? » ne laisse plus qu'une erreur. L'arbre obtenu se trompe sur 2 des 20 exemples d'entraînement :

```
expéditeur connu ?
├── oui → légitime
└── non → au moins un « ! » ?
          ├── oui → indésirable
          └── non → légitime
```

C'est presque la règle écrite de la partie 1, mais avec une différence essentielle : **ce sont les exemples qui ont désigné les tests**, pas une personne.

Construire l'arbre dans l'atelier, puis le tester sur les messages mis de côté.

<ArbreDecision />

## 4. Le neurone artificiel

Les systèmes les plus utilisés aujourd'hui ne sont pas des arbres, mais des **réseaux de neurones**. Leur brique de base est très simple.

> **Définition : neurone artificiel**
> Un **neurone artificiel** reçoit des nombres en entrée. Il calcule leur **somme pondérée** : chaque entrée est multipliée par un **poids**, puis on additionne. Il compare cette somme à un **seuil** : sa sortie vaut **1** si la somme atteint le seuil, **0** sinon.
> Les poids et le seuil sont les **paramètres** du neurone.

> **Méthode : calculer la sortie d'un neurone**
> Entrées x₁ = 40 et x₂ = 33 ; poids p₁ = −0,5 et p₂ = 1 ; seuil 5.
> Somme pondérée : −0,5 × 40 + 1 × 33 = −20 + 33 = 13.
> 13 ≥ 5, donc la sortie vaut **1**.

Un poids positif fait monter la somme quand l'entrée augmente ; un poids négatif la fait baisser ; un poids nul rend l'entrée sans effet. Dans l'atelier ci-dessous, x₁ est l'humidité du sol, x₂ la température, et la sortie commande l'arrosage. Régler les poids et le seuil pour réduire les erreurs.

<Neurone />

> **Définition : réseau de neurones**
> Un **réseau de neurones** assemble des neurones en couches : les sorties d'une couche servent d'entrées à la suivante. Les grands modèles actuels comptent des milliards de poids.

Personne ne règle ces milliards de poids à la main : un programme d'entraînement les ajuste automatiquement, exemple après exemple. Le fonctionnement de cet entraînement n'est pas au programme.

## 5. L'apprentissage supervisé

> **Définition : apprentissage supervisé**
> L'**apprentissage supervisé** règle les paramètres d'un modèle à partir d'exemples **étiquetés**, pour que ses réponses se rapprochent des étiquettes.

Deux points sont essentiels :

- **une fois l'apprentissage terminé, les paramètres ne changent plus**. Le système en service applique toujours le même modèle ; pour le modifier, il faut l'entraîner de nouveau ;
- d'autres formes d'apprentissage existent : **non supervisé** (regrouper des exemples sans étiquette, par exemple des clients aux achats proches), **par renforcement** (régler un comportement à partir de récompenses, par exemple pour un programme de jeu).

## 6. Tester un modèle

Un modèle peut ne faire **aucune erreur** sur les exemples d'entraînement et se tromper souvent sur des exemples nouveaux : il a reproduit des détails propres à ces exemples. C'est pourquoi on le mesure sur les **données de test**.

> **Définition : taux de réussite**
> Le **taux de réussite** est la proportion d'exemples de test bien classés : nombre de bonnes réponses ÷ nombre d'exemples.

> **Définition : tableau croisé des erreurs**
> Le **tableau croisé des erreurs** compte, pour chaque classe réelle, combien d'exemples ont été classés dans chaque classe. Pour un filtre dont la classe « positive » est « indésirable » :
> - un **faux positif** est un message légitime classé indésirable ;
> - un **faux négatif** est un message indésirable classé légitime.

Sur les 10 messages de test, l'arbre de la partie 3 se trompe deux fois : un faux code de vérification, sans « ! », passe le filtre ; une inscription à un tournoi, avec un « ! », est rejetée.

<TableauCroise classes="indésirable|légitime" effectifs="4;1;1;4" titre="L'arbre de la partie 3 sur les 10 messages de test" />

**Toutes les erreurs ne se valent pas.** Un faux positif peut faire manquer une information importante (une convocation, un résultat d'examen) ; un faux négatif fait perdre du temps, voire expose à une tentative d'**hameçonnage** (chapitre 6). Selon l'usage, on préfère réduire l'un ou l'autre, et le taux de réussite seul ne suffit pas à juger un système.

> **Définition : fiabilité**
> La **fiabilité** d'un système d'IA se mesure sur des cas dont on connaît la bonne réponse : taux de réussite, et répartition des erreurs dans le tableau croisé.

## 7. D'où viennent les biais ?

Un modèle reproduit les particularités des données qui ont servi à l'entraîner. Si ces données ne couvrent pas bien toutes les situations, il se trompera davantage dans celles qui sont mal représentées.

> **Définition : représentativité, biais**
> Un jeu de données est **représentatif** s'il couvre, dans des proportions comparables, les situations et les personnes pour lesquelles le système sera utilisé.
> Un **biais** est une tendance du système à se tromper davantage, ou dans un sens particulier, pour certaines situations ou certaines personnes. Les biais étudiés ici viennent de données qui couvrent mal certaines situations.

Deux causes reviennent souvent.

- **Des groupes peu représentés.** Dans les messages d'entraînement, il n'y a qu'une seule lettre d'information automatique. Les messages de l'ENT, de la cantine ou du bus, envoyés par des expéditeurs inconnus et souvent avec un « ! », sont alors massivement classés « indésirables ». Si peu de messages rédigés dans certaines langues figurent parmi les exemples, le filtre se trompera aussi davantage pour ces messages.
- **La période de collecte.** Les données reflètent l'époque où elles ont été réunies. Elles ne contiennent rien de ce qui s'est produit ensuite : de nouvelles arnaques, envoyées depuis des comptes connus piratés, passent à travers le filtre.

> **Définition : date de coupure**
> La **date de coupure** d'un modèle est la date des données les plus récentes utilisées pour l'entraîner. Il ne peut rien refléter de ce qui s'est passé après.

Tester l'arbre sur les trois jeux de test : messages de la même période, messages du lycée et des clubs, messages reçus deux ans plus tard.

<ArbreDecision jeu="messages-biais" />

Les conséquences sont plus graves quand le système sert à **identifier ou surveiller des personnes**. En 2018, une étude du MIT a testé trois systèmes commerciaux qui devaient reconnaître le genre d'une personne sur une photo : ils se trompaient dans moins de 1 % des cas pour les hommes à la peau claire, et jusqu'à 35 % des cas pour les femmes à la peau foncée, très peu présentes dans les données d'entraînement. Un tel écart, dans un système de contrôle d'identité, fait peser les erreurs sur les mêmes personnes.

## 8. Un système qui agit

> **Définition : système qui agit**
> Dans un **système qui agit**, des **capteurs** fournissent l'entrée du modèle, et la sortie du modèle commande des **actionneurs** (moteur, pompe, frein, haut-parleur). C'est la chaîne d'information étudiée en technologie au collège, avec un modèle entraîné au milieu.

| Système | Capteurs (entrée) | Sortie du modèle | Actionneurs |
|---|---|---|---|
| Arrosage automatique | humidité du sol, température | arroser ou non | pompe |
| Aspirateur robot | caméra, capteurs de choc | obstacle ou passage libre | roues |
| Freinage d'urgence d'une voiture | caméra, radar | piéton devant ou non | freins |

Une erreur du modèle devient alors une **action** dans le monde réel : la pompe qui ne s'arrête pas, le frein qui ne se déclenche pas.

![Arrosage automatique : capteurs d'humidité et de température, puis un modèle, puis une pompe qui arrose](/content/iai/c7-systeme-qui-agit.png)

*Un arrosage automatique : les capteurs mesurent l'humidité du sol et la température, le modèle calcule sa sortie, et la pompe (l'actionneur) arrose ou non. C'est la situation de l'atelier sur le neurone. Illustration générée par IA pour ce cours.*

## 9. Les étapes de fabrication d'un système d'IA

Chaque étape repose sur des **choix**, faits par des personnes.

| Étape | Ce qu'on fait | Choix à faire |
|---|---|---|
| Données | collecter des exemples | lesquels ? à quelle période ? sont-ils représentatifs ? |
| Caractéristiques | décider ce qui décrit chaque exemple | quelles mesures garder ? |
| Étiquettes | attribuer la bonne réponse à chaque exemple | qui étiquette ? avec quelles consignes ? |
| Apprentissage | régler les paramètres sur les données d'entraînement | quel modèle ? quelle profondeur, quelle taille ? |
| Test | mesurer les erreurs sur les données de test | quelles erreurs sont acceptables ? |
| Usage | mettre le système en service | pour qui, dans quel but ? qui contrôle ses décisions ? |

<Quiz question="Dans un arbre de décision, que sont les paramètres ?" options={["Les exemples d'entraînement", "Les caractéristiques testées et les seuils choisis", "Les étiquettes", "Le taux de réussite"]} answer={1} explanation="Les exemples et leurs étiquettes servent à choisir les tests ; ce sont les tests retenus et leurs seuils qui forment le modèle." />

<Quiz question="Un neurone a pour poids 2 et 1, et pour seuil 10. Les entrées valent 3 et 5. Quelle est sa sortie ?" options={["0, car 2 × 3 + 1 × 5 = 11 est supérieur au seuil", "1, car 2 × 3 + 1 × 5 = 11 atteint le seuil", "0, car 3 + 5 = 8 est inférieur au seuil", "1, car 2 + 1 = 3"]} answer={1} explanation="La somme pondérée vaut 2 × 3 + 1 × 5 = 11 ; 11 ≥ 10, donc la sortie vaut 1." />

<Quiz question="Un filtre classe « indésirable » la convocation à un examen. De quelle erreur s'agit-il, si « indésirable » est la classe positive ?" options={["Un faux positif", "Un faux négatif", "Ce n'est pas une erreur", "Un biais de date de coupure"]} answer={0} explanation="Le message est en réalité légitime, mais il a été classé dans la classe positive : c'est un faux positif." />

<Quiz question="Pourquoi teste-t-on un modèle sur des exemples mis de côté pendant l'entraînement ?" options={["Pour l'entraîner plus vite", "Parce qu'un modèle peut bien classer les exemples déjà vus et se tromper sur des nouveaux", "Pour modifier ses paramètres pendant son utilisation", "Parce que les exemples d'entraînement n'ont pas d'étiquette"]} answer={1} explanation="Seuls des exemples nouveaux indiquent comment le système se comportera une fois en service." />

## À retenir

- Un **algorithme d'IA** a des **paramètres** réglés à partir de données ; ils forment un **modèle**. Un algorithme classique suit des règles écrites à la main.
- Un **jeu de données** contient des exemples décrits par des **caractéristiques** et accompagnés d'une **étiquette**, souvent attribuée par des personnes. Il est partagé en **données d'entraînement** et **données de test**.
- Un **arbre de décision** est un **classifieur** : on le construit en retenant, à chaque étape, le test qui fait le moins d'erreurs. Ses paramètres sont les caractéristiques testées et les seuils.
- Un **neurone artificiel** compare la **somme pondérée** de ses entrées à un **seuil** ; ses paramètres sont ses poids et son seuil. Un **réseau de neurones** en assemble beaucoup.
- Dans l'**apprentissage supervisé**, les paramètres sont réglés sur des exemples étiquetés, puis **ne changent plus**.
- On mesure un modèle sur les données de test : **taux de réussite** et **tableau croisé des erreurs** (faux positifs, faux négatifs). Toutes les erreurs ne se valent pas.
- Des données peu **représentatives** ou trop anciennes (**date de coupure**) produisent des **biais** : le système se trompe davantage pour certaines situations ou certaines personnes.

## Pour s'entraîner

- [TP : Règle écrite ou arbre appris](c7_tp_regle_ou_arbre.md)
- [TP : Le neurone artificiel](c7_tp_neurone.md)
- [TP : Tester et juger un classifieur](c7_tp_tester_et_juger.md)
- [Fiche d'exercices : entraîner une IA](c7_exercices.md)
