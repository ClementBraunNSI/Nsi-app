---
title: "TP : Comparer deux équipements ou deux usages"
description: "Comparer des équipements puis des usages numériques, dont une demande à un agent conversationnel et une recherche classique, selon plusieurs indicateurs à partir d'estimations fournies."
level: iai
chapter: "9 · Le coût du numérique"
icon: "scale"
prerequisites: []
audience: apercu
---

# Comparer deux équipements ou deux usages

Quel appareil pèse le plus lourd : un ordinateur portable ou une tablette ? Un smartphone reconditionné vaut-il vraiment mieux qu'un neuf ? Une demande à un agent conversationnel coûte-t-elle plus qu'une recherche classique ? Pour répondre, il faut comparer **plusieurs indicateurs** à partir d'**estimations**, et savoir ce que ces estimations ne disent pas.

## Objectifs

- Comparer deux équipements ou deux services selon plusieurs indicateurs : énergie, eau, ressources minérales, empreinte carbone.
- Mesurer l'effet de la durée d'utilisation sur l'impact d'un équipement.
- Lire des fourchettes d'estimations et reconnaître quand elles ne permettent pas de trancher.
- Rédiger une comparaison argumentée de deux équipements ou services.

> **Attention**
> Toutes les valeurs de ce TP sont des **estimations fournies à titre d'exemple** : arrondies, inspirées d'ordres de grandeur publiés (ADEME, Arcep, Agence internationale de l'énergie, études scientifiques, fournisseurs) et simplifiées pour l'exercice. Les études réelles donnent des valeurs différentes selon les modèles, les méthodes et le pays. Aucun calcul n'est demandé : le comparateur fait les additions.

# Partie 1 : Deux équipements

## Le tableau d'estimations

La fabrication est comptée une fois ; l'utilisation, chaque année. L'utilisation ne compte ici que l'électricité de l'appareil en France ; l'eau et les matières extraites ne concernent que la fabrication.

| Équipement | Énergie, fabrication (kWh) | Énergie, par an d'usage (kWh) | Eau, fabrication (L) | Matières extraites (kg) | Carbone, fabrication (kg CO₂e) | Carbone, par an d'usage (kg CO₂e) |
|---|---|---|---|---|---|---|
| Smartphone neuf | 200 | 5 | 1 000 | 70 | 40 | 0,3 |
| Smartphone reconditionné | 40 | 5 | 200 | 10 | 8 | 0,3 |
| Tablette | 300 | 10 | 1 500 | 100 | 60 | 0,6 |
| Ordinateur portable | 800 | 30 | 4 000 | 300 | 150 | 2 |
| Ordinateur fixe avec écran | 1 500 | 100 | 7 000 | 600 | 300 | 6 |
| Téléviseur grand écran | 1 800 | 150 | 8 000 | 600 | 350 | 9 |
| Console de jeux de salon | 600 | 80 | 2 500 | 150 | 100 | 5 |

<ComparateurImpacts jeu="equipements" gauche="telephone" droite="telephone-recond" />

Dans le comparateur, la partie foncée de chaque barre correspond à la fabrication, la partie claire à l'utilisation sur la durée choisie.

## Exercice 1 : Neuf ou reconditionné

Le comparateur affiche un smartphone neuf (A) et un smartphone reconditionné (B), utilisés 3 ans chacun.

1. Pour chacun des quatre indicateurs, lequel des deux est le plus faible ?
2. Sur la barre de l'empreinte carbone du smartphone neuf, quelle partie domine : la fabrication ou l'utilisation ?
3. Le reconditionnement consiste à réparer et vérifier un appareil d'occasion, en changeant parfois la batterie ou l'écran. Expliquer pourquoi son impact n'est pas nul.

<ReflectionInput label="Exercice 1" rows={4} placeholder="1. … 2. … 3. …" />

<Correction>

1. Le smartphone reconditionné est le plus faible pour les quatre indicateurs.
2. La fabrication domine très largement : l'utilisation en France ne représente qu'une petite partie de la barre.
3. Le reconditionnement demande du transport, du travail en atelier et souvent des pièces neuves (batterie, écran), qui ont été fabriquées.

</Correction>

## Exercice 2 : Le garder plus longtemps

Choisir le smartphone neuf des deux côtés. Régler la durée d'utilisation sur 2 ans pour A et sur 5 ans pour B.

1. Relever l'empreinte carbone **par an** affichée pour A et pour B.
2. Pourquoi garder un appareil plus longtemps réduit-il fortement son impact par année d'utilisation ?
3. Quel lien avec l'**obsolescence** vue en cours ?

<ReflectionInput label="Exercice 2" rows={4} placeholder="1. … 2. … 3. …" />

<Correction>

1. Environ 20 kg CO₂e par an pour A, environ 8 kg CO₂e par an pour B.
2. La fabrication, qui pèse le plus, n'est comptée qu'une fois : elle se répartit sur plus d'années. L'utilisation ajoute peu chaque année.
3. Tout ce qui raccourcit la durée de vie (panne non réparable, fin des mises à jour, effet de mode, obsolescence programmée) augmente l'impact par année d'utilisation.

</Correction>

## Exercice 3 : Un choix d'équipement

Le foyer d'une famille de renards doit choisir un appareil pour regarder des vidéos et faire ses devoirs. Comparer, sur 5 ans, un **ordinateur portable** et un **ordinateur fixe avec écran**, puis une **tablette** et un **téléviseur grand écran**.

1. Pour chaque comparaison, l'un des deux appareils est-il plus faible sur tous les indicateurs ?
2. Le téléviseur et la tablette rendent-ils le même service ? Pourquoi faut-il se poser cette question avant de comparer ?

<ReflectionInput label="Exercice 3" rows={4} placeholder="1. … 2. …" />

<Correction>

1. Avec ces estimations, l'ordinateur portable est plus faible que le fixe sur les quatre indicateurs, et la tablette plus faible que le téléviseur sur les quatre indicateurs.
2. Non : le téléviseur sert à plusieurs personnes à la fois, sur un grand écran, mais ne permet pas de faire ses devoirs. Une comparaison n'a de sens qu'entre deux solutions qui rendent un service comparable, sinon il faut le dire dans la conclusion.

</Correction>

# Partie 2 : Deux usages

## Le tableau d'estimations

Pour un usage, les estimations publiées varient tellement qu'elles sont données sous forme de **fourchettes** : une valeur basse et une valeur haute. Elles ne comptent que l'électricité consommée pendant l'usage (terminal, réseau, centre de données), pas la fabrication des équipements ni l'entraînement des modèles.

| Usage (une fois) | Énergie (Wh) | Eau (mL) | Carbone (g CO₂e) |
|---|---|---|---|
| Une recherche sur un moteur de recherche | 0,03 à 0,3 | 0,05 à 0,5 | 0,02 à 0,2 |
| Une demande à un agent conversationnel, réponse courte | 0,3 à 3 | 0,3 à 20 | 0,1 à 2 |
| Une demande à un agent conversationnel, réponse longue avec raisonnement détaillé | 3 à 30 | 5 à 100 | 1 à 15 |
| Une image générée par un modèle | 1 à 5 | 2 à 30 | 0,5 à 3 |
| 1 h de musique en streaming | 2 à 10 | 2 à 30 | 0,2 à 3 |
| 1 h de vidéo basse définition sur un téléphone | 5 à 20 | 5 à 80 | 0,5 à 8 |
| 1 h de vidéo haute définition sur un téléphone | 10 à 50 | 10 à 200 | 1 à 20 |
| 1 h de vidéo haute définition sur un téléviseur | 80 à 200 | 50 à 500 | 5 à 40 |
| 1 h de visioconférence, caméra allumée | 10 à 60 | 10 à 200 | 1 à 20 |
| 1 h de visioconférence, caméra coupée | 3 à 20 | 3 à 60 | 0,3 à 6 |

Un wattheure (Wh) vaut un millième de kilowattheure (kWh) : c'est à peu près l'énergie d'une ampoule LED allumée pendant six minutes.

<ComparateurImpacts jeu="services" gauche="recherche" droite="agent-court" />

## Exercice 4 : Une demande à un agent ou une recherche ?

Le comparateur affiche une recherche classique (A) et une demande courte à un agent conversationnel (B).

1. Pour l'énergie, comparer les deux fourchettes. Que remarque-t-on sur la valeur haute de A et la valeur basse de B ?
2. Passer le nombre de recherches (A) à **10**. Comparer de nouveau les fourchettes d'énergie. Que peut-on en conclure, d'après ces estimations ?
3. Remettre A à 1 et choisir pour B une **réponse longue avec raisonnement détaillé**. Comment évolue la comparaison ?
4. Pour l'eau et le carbone, le comparateur indique que les fourchettes se recouvrent. Proposer deux raisons qui expliquent des écarts aussi grands entre les estimations.

<ReflectionInput label="Exercice 4" rows={5} placeholder="1. … 2. … 3. … 4. …" />

<Correction>

1. La valeur haute de la recherche (0,3 Wh) est égale à la valeur basse de la demande à l'agent : toute la fourchette de l'agent est au-dessus de celle de la recherche.
2. Les deux fourchettes deviennent identiques : d'après ces estimations, une demande courte à un agent consomme de l'ordre de dix recherches classiques. Le rapport exact reste incertain.
3. L'écart grandit : une réponse longue avec raisonnement demande beaucoup plus de jetons, donc beaucoup plus de calcul. Elle consomme de l'ordre de cent recherches.
4. La taille du modèle et la longueur de la réponse ; le matériel et le refroidissement du centre de données ; l'électricité du pays où il se trouve (charbon, gaz, nucléaire, renouvelables) ; ce que chaque étude compte ou non ; les fournisseurs publient peu de chiffres, ce qui oblige les chercheurs à estimer.

</Correction>

## Exercice 5 : Remettre à l'échelle

1. Comparer **20 demandes courtes** à un agent conversationnel et **1 h de vidéo haute définition sur un téléphone**. Que conclut le comparateur ?
2. Comparer **1 h de vidéo haute définition sur un téléviseur** et **1 h de vidéo basse définition sur un téléphone**.
3. Une affirmation circule : « Une seule question à une IA, c'est une catastrophe pour la planète. » Que répondre, d'après ces estimations ? Que faut-il pourtant ajouter quand des centaines de millions de personnes envoient des demandes chaque jour ?
4. Ces fourchettes ne comptent ni l'**entraînement** du modèle, ni la **fabrication** des serveurs et des processeurs. Dans quel sens ces oublis modifient-ils la comparaison entre une recherche et une demande à un agent ?

<ReflectionInput label="Exercice 5" rows={5} placeholder="1. … 2. … 3. … 4. …" />

<Correction>

1. Les fourchettes se recouvrent : une heure de vidéo haute définition pèse à peu près autant que quelques dizaines de demandes courtes.
2. Pour l'énergie, le téléviseur pèse nettement plus, même dans le cas le moins favorable. Pour l'eau et le carbone, les fourchettes se recouvrent un peu, mais celle du téléviseur est bien plus haute. Le grand écran consomme lui-même beaucoup, en plus de données plus lourdes.
3. Une demande isolée pèse peu, de l'ordre de quelques recherches ou d'une fraction d'heure de vidéo. Mais les usages se multiplient : à l'échelle de centaines de millions de personnes, le total devient considérable, et il s'ajoute aux autres usages au lieu de les remplacer.
4. Ils sous-estiment surtout le coût de l'agent : l'entraînement d'un grand modèle et la fabrication de processeurs spécialisés mobilisent beaucoup d'énergie, d'eau et de métaux, que la recherche classique ne demande pas dans la même mesure.

</Correction>

# Partie 3 : La comparaison argumentée

Choisir **deux équipements** ou **deux usages** qui rendent un service comparable (par exemple : smartphone neuf ou reconditionné, ordinateur portable ou tablette pour travailler, demande à un agent ou recherche classique pour trouver une date, vidéo sur téléviseur ou sur téléphone). Rédiger une comparaison d'une quinzaine de lignes qui suit ce plan :

1. **Le service rendu** : à quoi servent les deux solutions, et rendent-elles vraiment le même service ?
2. **Les hypothèses** : durée d'utilisation, nombre d'usages.
3. **Indicateur par indicateur** : laquelle des deux est la plus faible, ou est-il impossible de trancher ?
4. **Les limites** : ce que les estimations ne comptent pas, et pourquoi elles restent incertaines.
5. **La conclusion** : quel choix recommander, et à quelle condition.

<ReflectionInput label="Ma comparaison argumentée" rows={12} placeholder="1. Le service rendu… 2. Les hypothèses… 3. Indicateur par indicateur… 4. Les limites… 5. La conclusion…" />

<Correction>

Points attendus : le service rendu est discuté avant la comparaison ; les quatre indicateurs (ou trois pour un usage) sont examinés séparément, pas seulement le carbone ; les hypothèses sont explicites (durée, nombre d'usages) ; les résultats sont formulés comme des estimations (« d'après ces estimations… ») ; au moins une limite est citée ; la conclusion ne dépasse pas ce que montrent les valeurs.

</Correction>
