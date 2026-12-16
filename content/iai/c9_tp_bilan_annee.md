---
title: "TP : Le bilan de l'année"
description: "Relier chaque chapitre de l'année à ce qu'il coûte en ressources, faire le bilan de ses usages, chercher l'effet rebond d'une mesure, puis débattre d'efficacité et de sobriété, y compris pour l'IA."
level: iai
chapter: "9 · Le coût du numérique"
icon: "calendar-check"
prerequisites: []
audience: apercu
---

# Le bilan de l'année

Toute l'année, des données ont été codées, rangées, transportées, traitées, puis confiées à des modèles d'IA. À chaque étape, des machines ont été fabriquées, alimentées et refroidies. Ce TP reprend le fil des huit chapitres pour en faire le bilan environnemental, puis ouvre la question qui reste : que faut-il changer, et qui doit le faire ?

## Objectifs

- Relier les notions de l'année (volumes de données, centres de données, nombre d'opérations, entraînement des modèles) aux ressources qu'elles mobilisent.
- Repérer, dans ses propres usages, ce qui pèse le plus.
- Proposer une mesure de réduction des impacts, la classer en efficacité ou sobriété, et chercher son effet rebond.
- Débattre de mesures individuelles et collectives, en argumentant à partir d'exemples et d'estimations.

## Matériel

- Le cours du chapitre et le TP « Comparer deux équipements ou deux usages », pour leurs tableaux d'estimations.
- Le comparateur ci-dessous.
- Des grandes feuilles pour les grilles de la partie 3.

# Partie 1 : Le fil de l'année

Se répartir en groupes. Chaque groupe prend un ou deux chapitres et répond, pour chacun, aux trois questions suivantes.

1. Quelles **ressources** la notion du chapitre mobilise-t-elle : équipements des utilisateurs, réseaux, centres de données ?
2. Quel **indicateur** est le plus concerné : énergie, eau, ressources minérales, empreinte carbone ?
3. Quelle mesure d'**efficacité** et quelle mesure de **sobriété** pourrait-on proposer ?

| Chapitre | Ce qui a été vu | Point de départ |
|---|---|---|
| 1 · Coder le monde | Précision et volume, compression | Une photo de 12 millions de pixels en couleurs occupe environ 36 Mo sans compression, environ 3 Mo une fois compressée. |
| 2 · Fichiers et tables | Fichiers, formats ouverts ou propriétaires | Un document de 5 Mo envoyé en pièce jointe à 30 personnes existe en au moins 30 exemplaires sur les serveurs de messagerie. |
| 3 · Le voyage d'une donnée | Réseaux, centres de données, copies | Le cours estimait qu'un réseau social qui reçoit 100 millions de photos par jour, en 3 exemplaires, stocke environ 300 To de plus chaque jour. |
| 4 · Algorithmes et programmes | Nombre d'opérations | Pour 1 000 000 de noms triés, la dichotomie fait au pire 20 comparaisons, le parcours complet 1 000 000. |
| 5 · Recommandation et attention | Modèle économique, économie de l'attention | La lecture automatique enchaîne les vidéos tant que personne ne l'arrête. |
| 6 · Traces, droits et sécurité | Sauvegardes, mises à jour | Une sauvegarde est une copie de plus ; une mise à jour de sécurité permet de garder un appareil plus longtemps. |
| 7 · Entraîner une IA | Jeu de données, paramètres, entraînement | Plus il y a d'exemples et de paramètres à régler, plus l'entraînement demande de calculs. |
| 8 · L'IA générative et nous | Jetons, agents conversationnels | Chaque jeton d'une réponse demande un très grand nombre d'opérations. |

Chaque groupe présente ses réponses en deux minutes. Les autres groupes notent les mesures proposées : elles servent à la partie 3.

<ReflectionInput label="Réponses du groupe" rows={8} placeholder="Chapitre … : ressources… indicateur… efficacité… sobriété…" />

<Correction>

Exemples de réponses attendues :

- **Chapitre 1.** Stockage et transport de fichiers plus lourds : centres de données et réseaux, surtout l'énergie. Efficacité : un meilleur format de compression. Sobriété : choisir une définition adaptée à l'usage (pas de photo en pleine définition pour une vignette). Effet rebond fréquent : des capteurs de plus en plus précis, donc des photos de plus en plus lourdes.
- **Chapitre 2.** Copies multipliées sur les serveurs. Efficacité : un lien partagé vers un seul fichier plutôt que 30 pièces jointes. Sobriété : faire le tri dans les fichiers gardés. Les formats ouverts permettent aussi de lire ses fichiers avec d'autres logiciels, donc de ne pas changer d'appareil à cause d'un logiciel abandonné.
- **Chapitre 3.** Centres de données : disques, serveurs, refroidissement ; tous les indicateurs. Efficacité : des centres mieux refroidis, des disques plus denses. Sobriété : stocker moins, supprimer les doublons, fixer une durée de conservation.
- **Chapitre 4.** Énergie des processeurs. Efficacité : choisir un meilleur algorithme rend le même service avec beaucoup moins d'opérations. Sobriété : ne pas lancer un traitement inutile.
- **Chapitre 5.** Le modèle économique pousse à allonger le temps d'écran : plus d'électricité, des écrans plus grands, et des impacts indirects négatifs (publicité, achats). Sobriété collective : désactiver par défaut la lecture automatique.
- **Chapitre 6.** Tension entre sécurité et sobriété : une sauvegarde est une copie de plus, mais perdre ses données est pire. Les mises à jour de sécurité, elles, prolongent la durée de vie des appareils : elles luttent contre l'obsolescence logicielle.
- **Chapitre 7.** Entraînement dans des centres de données, sur des processeurs spécialisés : énergie, eau de refroidissement, métaux. Efficacité : des modèles plus petits pour des tâches simples. Sobriété : ne pas entraîner un modèle quand une règle écrite suffit.
- **Chapitre 8.** Énergie à chaque demande, proportionnelle au nombre de jetons. Efficacité : une demande précise du premier coup. Sobriété : utiliser une recherche classique ou un dictionnaire quand ils suffisent.

</Correction>

# Partie 2 : Le bilan de ses usages

Aucune donnée personnelle n'est demandée : des durées approximatives suffisent, et rien n'est enregistré.

1. Noter, pour une journée ordinaire, la durée approximative de chaque grand usage : vidéo (sur quel écran ?), musique, réseaux sociaux, jeux, visioconférence, demandes à un agent conversationnel (combien ?).
2. Repérer les deux usages qui semblent peser le plus, puis les comparer avec le comparateur ci-dessous, en indiquant le nombre d'heures ou de demandes.
3. Comparer ensuite, dans le second comparateur, un smartphone neuf gardé **2 ans** et le même gardé **5 ans**. Entre la durée de vie de son téléphone et ses usages d'une journée, qu'est-ce qui semble peser le plus ?

<ComparateurImpacts jeu="services" gauche="video-hd" droite="agent-court" />

<ComparateurImpacts jeu="equipements" gauche="telephone" droite="telephone" />

<ReflectionInput label="Mon bilan" rows={6} placeholder="Usages d'une journée… Les deux usages comparés… Ce qui pèse le plus…" />

<Correction>

Il n'y a pas de bonne réponse unique. Le point attendu à la question 3 : avec ces estimations, la fabrication du téléphone (environ 40 kg CO₂e) pèse bien plus que la plupart des usages d'une journée, qui se comptent en grammes. Garder son appareil plus longtemps est donc souvent le levier le plus important ; parmi les usages, ce sont les vidéos, surtout sur grand écran, qui pèsent le plus.

</Correction>

# Partie 3 : Une mesure, puis son effet rebond

## La méthode

Un gain d'efficacité peut être annulé par une hausse des usages : c'est l'**effet rebond**. Avant d'adopter une mesure, il faut donc chercher comment elle pourrait se retourner.

Exemple traité :

| Mesure | Efficacité ou sobriété ? | Indicateurs concernés | Effet attendu | Effet rebond possible | Comment le limiter |
|---|---|---|---|---|---|
| Un nouveau format compresse les vidéos deux fois mieux | Efficacité | Énergie, carbone (réseaux, centres de données) | Deux fois moins de données à transporter pour la même vidéo | La plateforme passe toutes ses vidéos en très haute définition ; on regarde davantage sur téléphone en dehors de chez soi | Garder une définition adaptée à l'écran par défaut |

## Consignes

1. **Choisir une mesure.** Chaque groupe choisit une mesure : une de celles notées pendant la partie 1, ou une des cartes ci-dessous. Elle peut être **individuelle** (un choix personnel) ou **collective** (une loi, une règle de l'établissement, une décision d'une entreprise).
2. **Remplir la grille.** Recopier la grille sur une grande feuille et remplir les cinq premières colonnes. Laisser la dernière vide.
3. **Échanger les grilles.** Passer la grille au groupe voisin, qui cherche un **autre** effet rebond possible et propose une façon de le limiter.
4. **Conclure.** Récupérer sa grille. La mesure tient-elle encore ? Faut-il l'accompagner d'une autre mesure, plutôt de sobriété ?

## Les cartes « mesures »

| Carte | Mesure |
|---|---|
| 1 | Les téléphones vendus sont garantis 5 ans et réparables. |
| 2 | Les processeurs des centres de données consomment deux fois moins pour le même calcul. |
| 3 | Un fournisseur d'agent conversationnel répond aux questions simples avec un modèle beaucoup plus petit. |
| 4 | Les plateformes désactivent la lecture automatique des vidéos par défaut. |
| 5 | Le lycée garde ses ordinateurs 8 ans au lieu de 5, en changeant les disques et en installant un système plus léger. |
| 6 | Les écrans de télévision consomment 30 % de moins à taille égale. |
| 7 | Une messagerie supprime automatiquement les pièces jointes de plus d'un an. |
| 8 | Une application compte et affiche le nombre de demandes envoyées à un agent conversationnel chaque semaine. |

<ReflectionInput label="Notre grille" rows={6} placeholder="Mesure… Efficacité ou sobriété… Indicateurs… Effet attendu… Effet rebond… Comment le limiter…" />

<Correction>

1. Sobriété (moins d'appareils fabriqués). Rebond possible : avec l'argent économisé, des achats d'autres appareils (montre, tablette).
2. Efficacité. Rebond : le calcul devient moins cher, on en lance davantage (plus de modèles entraînés, plus de services qui en utilisent).
3. Efficacité. Rebond : chaque demande coûtant moins, le fournisseur intègre l'agent partout et les demandes se multiplient.
4. Sobriété collective. Rebond faible ; la plateforme peut chercher d'autres moyens de retenir l'attention.
5. Sobriété. Rebond : des logiciels plus lourds peuvent rendre les machines trop lentes ; il faut choisir des logiciels adaptés.
6. Efficacité. Rebond : des écrans plus grands, ou un écran de plus dans chaque foyer (exemple du cours).
7. Sobriété, imposée par le service. Rebond : les utilisateurs téléchargent tout « au cas où », sur leurs propres disques ou d'autres services.
8. Ni l'une ni l'autre directement : c'est une information, qui peut aider à choisir la sobriété. Rebond : aucun impact si personne ne la regarde.

</Correction>

# Partie 4 : Le débat

## La question

> Pour réduire les impacts du numérique, en particulier ceux de l'IA, faut-il compter d'abord sur les progrès techniques (l'**efficacité**) ou d'abord sur le changement des usages (la **sobriété**) ?

## L'organisation

- Former trois groupes : un camp « efficacité d'abord », un camp « sobriété d'abord », un **jury**.
- Dix minutes de préparation, à partir des cartes ci-dessous, du cours, des grilles de la partie 3 et des estimations des TP.
- Chaque camp présente trois arguments, deux minutes par orateur, puis chaque camp répond une fois à l'autre.
- Le jury note les arguments les mieux appuyés et signale tout effet rebond oublié.

**Règles du débat :**

- Chaque argument s'appuie sur un exemple de l'année ou sur une estimation.
- Une estimation est présentée comme telle : « d'après les ordres de grandeur du TP… », jamais comme un chiffre exact.
- On critique un argument, pas une personne.

## Les cartes « arguments »

| Pour l'efficacité d'abord | Pour la sobriété d'abord |
|---|---|
| Les progrès techniques ont déjà fortement réduit la consommation par calcul, par octet transporté et par centimètre carré d'écran. | Malgré ces progrès, la consommation totale du numérique augmente : l'effet rebond a absorbé une partie des gains. |
| Ils ne demandent d'effort à personne et profitent à tous les utilisateurs d'un coup. | La fabrication pèse le plus : aucun gain d'efficacité ne remplace le fait de garder un appareil plus longtemps. |
| Un modèle d'IA plus petit et mieux conçu peut rendre le même service avec beaucoup moins de calcul. | Utiliser un agent conversationnel pour une question qu'une recherche classique ou un dictionnaire règle, c'est un usage qu'aucun progrès ne rend nécessaire. |
| Les impacts indirects positifs (déplacements évités, réseaux électriques mieux pilotés) peuvent dépasser les impacts directs. | Les impacts indirects peuvent aussi être négatifs (publicité, consommation), et ils sont difficiles à prouver. |
| Demander des efforts individuels sans changer les règles pèse sur les mêmes personnes. | Les mesures collectives de sobriété existent aussi : réparabilité, pièces détachées, chargeur commun, réglages par défaut. |

## Après le débat

1. Le jury annonce les trois arguments les plus solides, tous camps confondus.
2. Compléter le tableau de synthèse : une mesure dans chaque case.

| | Efficacité | Sobriété |
|---|---|---|
| **Individuelle** | | |
| **Collective** | | |

3. Les deux approches s'opposent-elles vraiment ? Expliquer en quelques lignes pourquoi l'efficacité sans sobriété risque l'effet rebond.

<ReflectionInput label="Synthèse du débat" rows={6} placeholder="Les trois arguments retenus… Le tableau de synthèse… Efficacité et sobriété…" />

<Correction>

Exemple de tableau : efficacité individuelle, une demande précise du premier coup à un agent, une définition de vidéo adaptée à l'écran ; efficacité collective, des centres de données mieux refroidis, des modèles plus petits pour les tâches simples ; sobriété individuelle, garder son téléphone, préférer une recherche classique quand elle suffit ; sobriété collective, une loi sur la réparabilité, la lecture automatique désactivée par défaut.

Les deux approches se complètent. Un gain d'efficacité réduit l'impact de chaque usage ; si rien ne limite le nombre d'usages, il les rend plus faciles et moins chers, donc plus nombreux, et le gain peut disparaître. La sobriété fixe la limite que l'efficacité seule ne fixe pas.

</Correction>

# Partie 5 : Pour finir l'année

Rédiger, en quelques lignes, trois choses apprises cette année qui changent la façon de voir le « nuage » numérique.

<ReflectionInput label="Trois choses à retenir de l'année" rows={5} placeholder="1. … 2. … 3. …" />
