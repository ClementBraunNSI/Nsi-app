---
title: "Recommandation et attention : qui décide de ce qu'on voit ?"
description: "Les règles qui choisissent les contenus proposés, le modèle économique des applications et les procédés qui retiennent l'attention."
level: iai
chapter: "5 · Recommandation et attention"
icon: "book-open"
prerequisites: []
audience: apercu
---

# Recommandation et attention

À l'ouverture d'une application vidéo, la page d'accueil est déjà remplie. Personne n'a choisi ces vidéos à la main : un programme les a sélectionnées parmi des millions, en appliquant des règles écrites par l'entreprise qui gère le service. Ce chapitre suit **RenardTube**, une plateforme vidéo fictive. Il montre comment de telles règles fonctionnent, comment les appliquer et les modifier, puis pourquoi une entreprise choisit une règle plutôt qu'une autre : la réponse tient souvent à sa façon de gagner de l'argent.

## Réseaux sociaux et moteurs de recherche

> **Définition : réseau social**
> Un **réseau social** numérique est une plateforme en ligne qui permet de créer un profil, de se relier à d'autres personnes et de partager des contenus : textes, images, vidéos.

Les réseaux sociaux ne proposent pas tous le même format. Certains reposent sur le texte court, d'autres sur l'image, la vidéo courte et verticale, la vidéo longue ou le direct. Le format limite déjà ce qui peut s'y dire : une idée qui tient en une image ne se partage pas au même endroit qu'un cours d'une heure. Les contenus sont produits par les utilisateurs eux-mêmes, qu'il s'agisse de particuliers, de commerces ou de créateurs payés par des marques.

> **Définition : moteur de recherche**
> Un **moteur de recherche** est un service qui parcourt le Web à l'aide de programmes appelés robots d'indexation, range ce qu'il trouve dans un **index**, puis, pour chaque requête, affiche une liste de pages classées de la plus pertinente à la moins pertinente selon ses propres critères.

Le classement compte énormément, car la grande majorité des clics se concentre sur les premiers résultats. En 1996, Larry Page et Sergey Brin, à l'université Stanford, proposent l'algorithme **PageRank**, qui deviendra le cœur de Google. Avant eux, un moteur regardait surtout les mots présents dans la page. Leur idée consiste à considérer chaque lien comme un vote : une page vers laquelle beaucoup d'autres pages renvoient semble utile, et un lien venu d'une page déjà très citée compte davantage. Les moteurs actuels ajoutent beaucoup d'autres critères, dont certains sont tenus secrets.

<PageRankVisualizer />

> **Définition : résultat sponsorisé**
> Un **résultat sponsorisé** est un résultat placé en tête de liste, ou au milieu du fil, parce qu'un annonceur a payé pour cela. Il est signalé par une mention comme « Sponsorisé » ou « Annonce », souvent discrète.

Un résultat sponsorisé n'est donc pas classé selon sa pertinence, mais selon ce que l'annonceur a payé. Sur un moteur de recherche comme dans un fil de réseau social, savoir repérer cette mention permet de distinguer ce qui est recommandé de ce qui est vendu.

> **Pour information : la modération**
> La **modération** consiste à retirer ou à déclasser les publications qui enfreignent la loi ou les règles du service : harcèlement, contenus violents, arnaques. Elle est en partie automatisée, des programmes repérant les contenus suspects, et en partie confiée à des personnes. Les utilisateurs peuvent signaler un contenu. En France, la plateforme Pharos reçoit les signalements de contenus illicites.

## Les algorithmes de recommandation

> **Définition : algorithme de recommandation**
> Un **algorithme de recommandation** choisit, parmi tous les contenus d'un catalogue, ceux qui sont proposés à un utilisateur, et souvent leur ordre. Il s'appuie sur des données : les contenus aimés, ceux qui ont été consultés, le temps passé devant chacun.

Le fil d'une application n'est donc pas la liste chronologique de ce qui a été publié. Les règles réelles des grandes plateformes combinent un très grand nombre de critères. Ce chapitre en étudie deux, écrites en français et applicables à la main.

### Le tableau de goûts de RenardTube

RenardTube compte 10 vidéos, chacune rangée dans un thème. La dernière colonne indique combien de minutes les utilisateurs regardent cette vidéo en moyenne ; elle servira plus tard.

| Vidéo | Titre | Thème | Temps moyen regardé |
|-------|-------|-------|--------------------|
| V1 | Le renard roux en hiver | Nature | 4 min |
| V2 | Visite d'un terrier | Nature | 6 min |
| V3 | Les chouettes de la nuit | Nature | 5 min |
| V4 | Coder un jeu en Python | Code | 12 min |
| V5 | Le binaire en 5 minutes | Code | 5 min |
| V6 | Un circuit dans Minecraft | Jeux | 15 min |
| V7 | Record de vitesse sur Mario | Jeux | 9 min |
| V8 | Crêpes inratables | Cuisine | 3 min |
| V9 | Pizza maison | Cuisine | 7 min |
| V10 | Les plus beaux buts de la saison | Sport | 18 min |

Huit utilisateurs ont indiqué les vidéos qu'ils aiment. Une croix signifie « a aimé la vidéo ».

| Utilisateur | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 |
|-------------|----|----|----|----|----|----|----|----|----|-----|
| Alix | x | x | | x | | | | | | |
| Bilal | x | x | x | | | | | x | | |
| Chloé | | | | x | x | x | | | | |
| Dimitri | | | | | x | x | x | | | |
| Emma | | | | | | x | x | | | x |
| Farah | | x | x | | | | | | x | |
| Gabin | | | | | | | | x | x | x |
| Hugo | | | | x | | x | x | | | x |

### Règle 1 : les goûts en commun

> **Règle 1 : recommander ce qu'ont aimé les utilisateurs ayant le plus de contenus aimés en commun**
> Pour une personne donnée, compter, pour chaque autre utilisateur, le nombre de vidéos aimées par les deux. Repérer le ou les utilisateurs pour lesquels ce nombre est le plus grand. Proposer les vidéos qu'ils ont aimées et que la personne n'a pas encore aimées.

Appliquons la règle à Alix, qui aime V1, V2 et V4.

| Autre utilisateur | Bilal | Chloé | Dimitri | Emma | Farah | Gabin | Hugo |
|-------------------|-------|-------|---------|------|-------|-------|------|
| Vidéos en commun avec Alix | 2 (V1, V2) | 1 (V4) | 0 | 0 | 1 (V2) | 0 | 1 (V4) |

Bilal est l'utilisateur le plus proche d'Alix, avec 2 vidéos en commun. Il a aimé V1, V2, V3 et V8 : Alix aime déjà V1 et V2, la règle lui propose donc **V3 et V8**. Elle reçoit ainsi une vidéo de cuisine sans avoir jamais aimé ce thème : c'est le goût de Bilal qui la lui apporte.

En cas d'égalité, tous les utilisateurs ex æquo sont retenus. Pour Chloé, Dimitri et Hugo ont chacun 2 vidéos en commun avec elle : la règle propose ce que l'un ou l'autre a aimé, soit V7 et V10.

### Règle 2 : les contenus proches

Pour appliquer la seconde règle, il faut d'abord décider ce que veut dire « proche ». Sur RenardTube, deux vidéos sont considérées comme proches lorsqu'elles ont le même thème. D'autres choix seraient possibles : même créateur, mêmes mots-clés, durée voisine.

> **Règle 2 : proposer des contenus proches de ceux déjà consultés**
> Pour une personne donnée, relever les thèmes des vidéos qu'elle a aimées. Proposer les vidéos de ces thèmes qu'elle n'a pas encore aimées.

Alix a aimé des vidéos des thèmes Nature (V1, V2) et Code (V4). Les vidéos de ces thèmes qu'elle n'a pas encore aimées sont **V3 et V5**. Cette règle n'utilise pas du tout les goûts des autres utilisateurs.

### Prévoir l'effet d'une modification

Une règle de recommandation dépend des données et de la façon dont elle est écrite. Changer l'une ou l'autre change ce que voit l'utilisateur.

- **Une donnée change.** Si Alix aime aussi V3, elle a désormais 3 vidéos en commun avec Bilal. La règle 1 ne lui propose plus que V8.
- **La règle change.** Si la règle 1 retenait les **deux** utilisateurs les plus proches au lieu du seul plus proche, Alix recevrait aussi les vidéos de Chloé, Farah ou Hugo, à égalité avec 1 vidéo en commun : la liste s'allongerait nettement.

Avant d'appliquer une règle modifiée, il est utile de prévoir son effet, puis de vérifier en l'appliquant.

Le simulateur reprend le tableau de goûts. Choisir un utilisateur et une règle, prévoir les vidéos proposées, puis vérifier. Cocher ou décocher une case du tableau modifie les goûts : prévoir l'effet avant de cliquer.

<Recommandeur />

<Quiz
  question="Avec la règle 2 (contenus proches), quelles vidéos sont proposées à Farah, qui aime V2, V3 et V9 ?"
  options={["V1 et V8", "V1 seulement", "V4 et V10", "Aucune vidéo"]}
  answer={0}
  explanation="Farah aime des vidéos des thèmes Nature (V2, V3) et Cuisine (V9). Les vidéos de ces thèmes qu'elle n'a pas encore aimées sont V1 (Nature) et V8 (Cuisine)."
/>

### Visibilité des contenus et bulle de filtres

Les règles ne décident pas seulement de ce que voit chaque utilisateur, elles décident aussi de ce qui est vu tout court. En appliquant la règle 1 aux huit utilisateurs de RenardTube, la vidéo V5, « Le binaire en 5 minutes », n'est proposée à personne. Sa créatrice peut publier une excellente vidéo : si aucune règle ne la met en avant, presque personne ne la trouvera. On parle de la **visibilité** d'un contenu. Sur les grandes plateformes, des créateurs modifient la durée, le titre ou la miniature de leurs vidéos pour plaire aux règles de recommandation.

La règle 2 a un autre effet. Elle ne propose jamais une vidéo d'un thème que la personne n'a jamais aimé. À force de regarder ce qui est proposé, l'utilisateur ne voit plus que les thèmes qu'il connaît déjà.

> **Définition : bulle de filtres**
> Une **bulle de filtres** est la situation d'un utilisateur à qui les règles de recommandation ne proposent plus que des contenus semblables à ceux qu'il a déjà consultés. Les contenus différents, et parfois les avis contraires, n'arrivent plus jusqu'à son écran.

![Un renard dans une bulle transparente entouré de vidéos de cuisine ; les vidéos d'autres thèmes rebondissent sur la bulle](/content/iai/c5-bulle-de-filtres.png)

*Dans la bulle, toutes les vidéos proposées parlent de cuisine : les autres thèmes n'arrivent plus jusqu'au fil. Illustration générée par IA pour ce cours.*

Le simulateur ci-dessous montre ce mécanisme : chaque mention « j'aime » augmente la part de ce thème dans le fil.

<FilterBubble />

Pour sortir un peu de la bulle, il faut aller chercher soi-même des contenus très différents, car une règle de type « contenus proches » ne les proposera pas.

## Le modèle économique

Faire fonctionner une plateforme coûte cher : serveurs, électricité, salaires, modération. L'entreprise qui la gère doit donc trouver des revenus.

> **Définition : modèle économique**
> Le **modèle économique** d'une application est la façon dont l'organisation qui la gère obtient l'argent qui la finance : qui paie, et en échange de quoi.

Trois modèles reviennent le plus souvent, et beaucoup d'applications les combinent.

| Modèle | Qui paie | Ce qui est vendu |
|--------|----------|------------------|
| **Abonnement** | L'utilisateur, chaque mois ou chaque année | L'accès au service, parfois sans publicité |
| **Publicité** | Les annonceurs | Des espaces affichés aux utilisateurs, donc leur attention |
| **Exploitation des données** | Les annonceurs ou d'autres entreprises | Des informations sur les utilisateurs, pour cibler la publicité ou étudier un marché |

Quand un service est gratuit pour l'utilisateur, il est presque toujours financé par la publicité et par l'exploitation des données. L'utilisateur n'est alors pas le client : ce sont son attention et les données qui le décrivent qui sont vendues aux annonceurs.

Le modèle économique oriente les règles de recommandation. Supposons que RenardTube, financé par la publicité, affiche une annonce toutes les 5 minutes de visionnage et touche 0,002 € par annonce vue (chiffres fictifs). Si un million d'utilisateurs regardent 20 minutes par jour, cela fait 4 annonces chacun, soit 4 millions d'annonces et 8 000 € par jour. À 40 minutes par jour, le revenu double. Une règle qui propose les vidéos les plus longtemps regardées rapporte donc plus qu'une règle qui propose des vidéos variées ou utiles, même si l'utilisateur n'y gagne rien. Un service financé par abonnement a d'autres priorités : il doit surtout éviter que l'abonné se désabonne.

## L'économie de l'attention

> **Définition : économie de l'attention**
> L'**économie de l'attention** désigne la concurrence entre services numériques pour capter le temps et l'attention des utilisateurs, qui sont limités. Pour une application financée par la publicité, chaque minute passée de plus est une minute de plus à vendre aux annonceurs.

Pour prolonger l'usage, les applications ne s'appuient pas seulement sur les règles de recommandation : la manière dont elles sont conçues joue aussi.

> **Définition : conception persuasive**
> La **conception persuasive** regroupe les choix de conception d'une application destinés à modifier le comportement de l'utilisateur, le plus souvent pour qu'il reste plus longtemps ou revienne plus souvent.

Quelques procédés reviennent dans de nombreuses applications :

- la **lecture automatique** lance la vidéo suivante sans rien demander : s'arrêter demande un effort, continuer n'en demande aucun ;
- le **défilement infini** supprime la fin de page, donc le moment naturel où l'on s'arrête ;
- les **notifications** rappellent l'application à toute heure, souvent avec un message conçu pour intriguer ;
- les **séries de jours consécutifs** (« flammes », « séries ») font craindre de perdre ce qui a été accumulé ;
- les **récompenses imprévisibles**, comme le geste « tirer pour actualiser » qui fait parfois apparaître du nouveau et parfois rien, poussent à recommencer, à la manière d'une machine à sous ;
- les **compteurs** de mentions « j'aime » et d'abonnés transforment l'usage en compétition.

![Page d'accueil de RenardTube sur un téléphone : fil de vidéos, lecture automatique, notifications et série de jours](/content/iai/c5-renardtube.png)

*Sur cette page d'accueil de RenardTube, plusieurs procédés de conception persuasive se repèrent : lecture automatique, défilement sans fin, pastille de notifications, série de jours consécutifs (la flamme). Illustration générée par IA pour ce cours.*

Certains procédés vont plus loin et trompent l'utilisateur.

> **Définition : interface trompeuse**
> Une **interface trompeuse** est une interface conçue pour pousser l'utilisateur à faire un choix qu'il n'aurait pas fait s'il avait été informé clairement, en général au profit de l'entreprise : accepter, payer, partager ses données, rester inscrit.

| Procédé | Exemple | Ce que l'entreprise y gagne |
|---------|---------|-----------------------------|
| **Refus caché** | Un gros bouton « Tout accepter », et un petit lien gris « Paramétrer » | Des données à exploiter |
| **Case pré-cochée** | « Recevoir les offres de nos partenaires » déjà coché | Des adresses à revendre ou à démarcher |
| **Compte à rebours artificiel** | « Offre valable encore 09:59 » qui repart à zéro à chaque visite | Un achat fait dans la précipitation |
| **Formulation culpabilisante** | « Non merci, je préfère rater les bonnes affaires » | Un refus rendu désagréable |
| **Désinscription en labyrinthe** | Inscription en un clic, résiliation en dix étapes cachées dans les paramètres | Des abonnés qui restent faute d'y arriver |

Les **modalités de désinscription**, c'est-à-dire le chemin à suivre pour résilier un abonnement ou supprimer un compte, révèlent beaucoup de choses sur une application. Depuis juin 2023, en France, un abonnement souscrit en ligne doit pouvoir être résilié en ligne, en quelques clics, grâce à une fonctionnalité facile d'accès. Dans l'Union européenne, le règlement sur les services numériques (DSA) interdit aux plateformes en ligne les interfaces trompeuses et impose aux très grandes plateformes de proposer au moins un fil de recommandation qui ne repose pas sur le profil de l'utilisateur.

<Quiz
  question="Une application de musique gratuite lance automatiquement un nouveau morceau à la fin de chaque playlist. De quoi s'agit-il ?"
  options={["D'une interface trompeuse", "D'un procédé de conception persuasive", "D'un résultat sponsorisé", "D'une modération automatique"]}
  answer={1}
  explanation="La lecture automatique ne trompe pas l'utilisateur, qui sait ce qu'il écoute, mais elle est conçue pour prolonger l'usage : c'est un procédé de conception persuasive."
/>

## À retenir

- Un **algorithme de recommandation** choisit les contenus proposés à un utilisateur à partir de données. La règle des **goûts en commun** propose ce qu'ont aimé les utilisateurs ayant le plus de contenus aimés en commun avec lui ; la règle des **contenus proches** propose des contenus semblables à ceux qu'il a déjà consultés.
- Modifier une règle, ou les données, modifie ce que voit chaque utilisateur et la **visibilité** de chaque contenu. Une règle fondée sur les contenus proches enferme peu à peu dans une **bulle de filtres**.
- Un **moteur de recherche** classe les pages selon ses propres critères ; un **résultat sponsorisé** est placé parce qu'un annonceur a payé.
- Le **modèle économique** (abonnement, publicité, exploitation des données) oriente les choix d'une application : financée par la publicité, elle a intérêt à maximiser le temps passé.
- Dans l'**économie de l'attention**, la **conception persuasive** prolonge l'usage, et les **interfaces trompeuses** poussent à des choix que l'utilisateur n'aurait pas faits librement.

## Pour s'entraîner

- [TP : les règles de RenardTube](/cours/iai/c5_tp_renardtube) : appliquer les deux règles à la main, avec le simulateur, puis les modifier en Python.
- [TP : analyser une application](/cours/iai/c5_tp_analyser_une_application) : revenus, conception persuasive, désinscription et interfaces trompeuses.
- [TP : deux moteurs, une recherche](/cours/iai/c5_tp_moteurs_de_recherche) : classement des résultats et résultats sponsorisés.
- [Fiche d'exercices : recommandation et attention](/cours/iai/c5_exercices)
