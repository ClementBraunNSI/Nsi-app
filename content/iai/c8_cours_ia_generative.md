---
title: "L'IA générative et nous"
description: "Comment un modèle de langue produit un texte jeton par jeton, qui façonne ses réponses, et comment s'en servir sans se mettre en danger ni cesser de réfléchir."
level: iai
chapter: "8 · L'IA générative et nous"
icon: "book-open"
prerequisites: []
audience: apercu
---

# L'IA générative et nous

Un agent conversationnel répond en quelques secondes à une question, rédige une fable ou corrige un programme. Ses réponses sont souvent justes, parfois fausses, et presque toujours bien écrites. Ce chapitre ouvre la machine : il montre comment un texte est fabriqué **jeton par jeton**, en partie au hasard, puis qui décide de la forme des réponses, et enfin comment utiliser ces outils sans exposer ses données ni laisser l'outil réfléchir à sa place.

Le fil rouge du chapitre est **la machine à fables** : un modèle de langue miniature, construit à la main à partir d'une petite fable de renard, qui suffit à comprendre l'essentiel du mécanisme.

## 1. Modèle de langue, agent, fournisseur, déployeur

Une **IA générative** est un système d'IA qui produit un contenu nouveau (texte, image, son, code) à partir d'une demande. Pour le texte, elle repose sur un modèle de langue.

> **Définition : modèle de langue**
> Un **modèle de langue** est un modèle dont les paramètres sont réglés à partir d'une très grande quantité de textes, et qui calcule, pour une suite de jetons donnée, la probabilité de chaque jeton qui pourrait venir ensuite.

On rencontre aussi le sigle anglais LLM (*large language model*) : le terme retenu en français est **modèle de langue**.

> **Définition : agent conversationnel**
> Un **agent conversationnel** est un programme qui dialogue avec un utilisateur en langage courant. Il envoie la conversation à un modèle de langue et affiche le texte que celui-ci produit.

Deux acteurs interviennent avant que la moindre question soit posée.

> **Définition : fournisseur et déployeur**
> Le **fournisseur** est l'organisation qui fabrique le modèle : il réunit les données, règle les paramètres, puis ajuste le modèle.
> Le **déployeur** est l'organisation qui met le modèle à disposition dans un service (un site, une application, l'environnement numérique d'un lycée) et qui en fixe les réglages pour ses utilisateurs.

Le fournisseur et le déployeur peuvent être la même entreprise, quand elle propose elle-même son agent au public. Ils peuvent aussi être différents : une région peut déployer, dans les lycées, un agent tuteur construit sur le modèle d'un fournisseur, avec ses propres règles.

## 2. Un texte construit jeton par jeton

> **Définition : jeton**
> Un **jeton** (en anglais *token*) est l'unité de texte manipulée par un modèle de langue : un mot, un morceau de mot ou un signe de ponctuation. Un texte est découpé en une suite de jetons avant d'être traité.

Un modèle de langue ne produit pas sa réponse d'un bloc. À partir de la demande, il calcule une probabilité pour chaque jeton possible, en choisit un, l'ajoute au texte, puis recommence avec le texte allongé. C'est la **génération jeton par jeton**.

Par exemple, après le début « Le renard rentre dans sa », un modèle pourrait calculer les probabilités suivantes (valeurs inventées pour l'exemple).

| Jeton suivant possible | Probabilité calculée |
|------------------------|----------------------|
| tanière | 0,62 |
| maison | 0,15 |
| forêt | 0,10 |
| voiture | 0,01 |
| autres jetons | 0,12 |

Le jeton n'est pas toujours celui qui a la plus forte probabilité : il est **tiré au sort**, en respectant ces probabilités. Ici, « tanière » sort le plus souvent, « maison » de temps en temps, « voiture » très rarement. Cette part de hasard est voulue : elle évite des textes répétitifs. Elle a une conséquence directe : **une même demande peut donner des réponses différentes**.

> **Définition : vraisemblance**
> Un texte est **vraisemblable** quand chaque jeton a une forte probabilité de suivre les précédents, d'après les textes qui ont servi à régler le modèle. Vraisemblable ne veut pas dire vrai.

Le modèle produit un enchaînement vraisemblable ; aucune étape du calcul ne vérifie que ce qui est écrit est exact. Une date inventée, une citation qui n'a jamais été prononcée ou une source qui n'existe pas peuvent sortir avec la même aisance qu'une information juste, parce que leur forme ressemble à celle des textes d'entraînement. On parle parfois d'« hallucination », mais le terme est trompeur : le modèle ne perçoit rien, il calcule des probabilités.

## 3. Une machine à fables : le modèle bigramme

Un modèle de langue réel compte des milliards de paramètres. Pour voir le principe à l'œuvre, un modèle minuscule suffit.

> **Définition : modèle bigramme**
> Dans un **modèle bigramme**, chaque jeton est un mot et le mot suivant ne dépend **que du mot précédent**. Le modèle est un tableau qui donne, pour chaque mot d'un texte de départ (le **corpus**), les mots qui l'ont suivi et le nombre de fois où chacun l'a suivi.

![Portrait d'Andreï Markov en 1886](/content/iai/c8-andrei-markov.jpg)

*Le mathématicien russe Andreï Markov (1856-1922). En 1913, il compte, dans les 20 000 premières lettres du roman en vers « Eugène Onéguine » de Pouchkine, combien de fois une voyelle suit une voyelle ou une consonne. C'est le premier modèle où l'élément suivant dépend de l'élément précédent : l'ancêtre du modèle bigramme. Photo de 1886, domaine public (Wikimedia Commons).*

Avec le corpus « Le renard mange une poule. Le renard dort dans sa tanière. Le chien voit le renard. », le point est compté comme un mot qui marque la fin d'une phrase. Le tableau commence ainsi.

| Mot | Mots qui le suivent dans le corpus |
|-----|------------------------------------|
| le | renard (3 fois), chien (1 fois) |
| renard | mange (1), dort (1), « . » (1) |
| mange | une (1) |
| dort | dans (1) |
| … | … |

Pour générer un texte, on part d'un mot, puis on tire au sort le suivant parmi ceux du tableau, en respectant les fréquences : après « le », « renard » a 3 chances sur 4 de sortir, « chien » 1 chance sur 4. On recommence avec le mot obtenu, jusqu'au point.

Le widget ci-dessous applique cette méthode à une courte fable. Générer plusieurs phrases avec le même premier mot, puis cocher « Sans hasard » pour comparer.

<Bigramme />

On observe que :

- chaque paire de mots consécutifs du texte généré existe dans le corpus : le modèle ne produit aucune paire qu'il n'a pas observée ;
- les phrases sont localement correctes mais souvent absurdes dans leur ensemble, puisque seul le mot précédent compte ;
- avec le hasard, le même premier mot donne des phrases différentes ; sans hasard, toujours la même ;
- un autre corpus donne d'autres phrases, dans un autre style : le modèle reproduit ses données.

Un modèle de langue réel fonctionne sur le même principe (choisir le jeton suivant selon des probabilités), mais il tient compte de milliers de jetons précédents et non d'un seul, et ses probabilités sont calculées par un réseau de paramètres réglés sur d'immenses quantités de textes, et non lues dans un simple tableau de fréquences.

## 4. Qui façonne la réponse ?

La réponse d'un agent conversationnel dépend de quatre niveaux, de celui qui change le plus rarement à celui qui change à chaque message.

| Niveau | Qui en décide ? | Ce que cela change |
|--------|-----------------|--------------------|
| **Données d'entraînement** | le fournisseur | ce que le modèle peut produire, les langues, les styles, les sujets bien ou mal couverts |
| **Ajustement** | le fournisseur | le ton, la forme des réponses, les demandes refusées |
| **Instructions cachées** | le déployeur | le rôle de l'agent dans ce service, les sujets autorisés, le niveau de langue |
| **Instruction et contexte** | l'utilisateur | la tâche demandée, avec les précisions et les documents fournis |

> **Définition : données d'entraînement**
> Les **données d'entraînement** sont les textes (ou les images, les sons) à partir desquels les paramètres du modèle ont été réglés.

> **Définition : ajustement**
> L'**ajustement** est une étape menée par le fournisseur après l'entraînement : les paramètres sont modifiés à partir d'exemples de bonnes réponses et d'évaluations de réponses par des personnes, pour que le modèle produise des réponses utiles dans une conversation, sur un certain ton, et refuse certaines demandes.

Le terme anglais correspondant est *alignment*. Sans ajustement, un modèle se contente de prolonger un texte : à la question « Quelle est la capitale de la France ? », il peut très bien enchaîner sur d'autres questions de quiz au lieu d'y répondre.

> **Définition : instruction, instructions cachées, contexte**
> Une **instruction** (en anglais *prompt*) est le texte saisi par l'utilisateur pour obtenir un résultat.
> Les **instructions cachées** (en anglais *system prompt*) sont un texte rédigé par le déployeur et ajouté au début de chaque conversation, sans être affiché à l'utilisateur.
> Le **contexte** est l'ensemble du texte transmis au modèle pour produire la réponse : instructions cachées, messages précédents de la conversation, documents joints et instruction.

Point essentiel : **les instructions, cachées ou non, ne modifient pas le modèle**. Ses paramètres restent les mêmes ; seul change le texte qu'il prolonge. Deux déployeurs qui utilisent le même modèle avec des instructions cachées différentes obtiennent donc deux agents au comportement différent. Inversement, ce qui est écrit dans une conversation ne « s'apprend » pas : une nouvelle conversation repart du même modèle.

### Rédiger une instruction précise

Tout ce qui n'est pas précisé dans l'instruction est complété par les jetons les plus probables, donc souvent par la solution la plus banale. Six éléments rendent une instruction précise ; on n'en utilise pas toujours la totalité.

| Élément | La question qu'il règle | Exemple |
|---------|-------------------------|---------|
| **Rôle** | Sous quelle forme répondre ? | « Répondre comme un guide de musée. » |
| **Contexte** | Pour qui, dans quelle situation ? | « Pour une classe de Seconde qui découvre les réseaux. » |
| **Tâche** | Que faut-il produire, exactement ? | « Expliquer ce qu'est une adresse IP. » |
| **Format** | Sous quelle forme ? | « En 5 phrases, puis un exemple chiffré. » |
| **Contraintes** | Qu'est-ce qui est interdit ou imposé ? | « Sans le mot "protocole", sans anglicisme. » |
| **Exemples** | À quoi doit ressembler le résultat ? | « Sur ce modèle : "Une adresse IP joue le rôle de…" » |

Comparer ces deux instructions.

| Instruction | Résultat habituel |
|-------------|-------------------|
| « Écrire une fable sur un renard. » | Un texte long et attendu, qui imite les fables les plus connues. |
| « Écrire une fable de 4 vers en rimes croisées, pour une classe de Seconde, sur un renard qui découvre le Wi-Fi. Ton humoristique, morale en une phrase. » | Un texte court, qui respecte une forme précise. |

Une réponse s'améliore rarement du premier coup : on lit la réponse, on repère ce qui ne convient pas, puis on précise la demande (« Trop long : garder 3 lieux seulement », « Supprimer la phrase sur le beffroi : la date est fausse »).

## 5. Données d'entraînement, biais et date de coupure

Un modèle ne peut produire que des enchaînements proches de ceux de ses données d'entraînement. Leur composition compte donc autant que leur quantité.

> **Définition : représentativité et biais**
> Des données sont **représentatives** quand elles couvrent, dans des proportions comparables, les situations dans lesquelles le système sera utilisé.
> Un **biais** est un écart systématique dans les résultats d'un système, qui vient souvent de données peu représentatives : ce qui est rare dans les données est mal traité, ce qui y est fréquent est reproduit, y compris les stéréotypes.

Par exemple, si dans les textes d'entraînement les médecins sont presque toujours des hommes, le jeton « il » devient plus probable que « elle » après « le médecin » : le modèle reproduit la fréquence observée, pas la réalité actuelle. De même, un modèle réglé surtout sur des textes en anglais produit des réponses moins fiables dans les langues peu présentes dans ses données.

> **Définition : date de coupure**
> La **date de coupure** est la date des données d'entraînement les plus récentes. Les événements postérieurs sont absents du modèle.

Un modèle dont la date de coupure est en 2023 ne peut pas donner le vainqueur de la Coupe du monde de football 2026 à partir de ses seuls paramètres. S'il répond quand même, il produit une réponse vraisemblable, pas une information. Certains agents vont chercher des pages web récentes et les ajoutent au contexte : la réponse dépend alors aussi de la qualité de ces pages.

## 6. Fiabilité et crédibilité

> **Définition : fiabilité et crédibilité**
> La **fiabilité** est une propriété du système : la proportion de réponses exactes qu'il donne, mesurée sur des questions dont la réponse est connue.
> La **crédibilité** est un jugement de l'utilisateur : le degré de confiance qu'une réponse inspire, à cause de sa forme, de son ton ou de la réputation de l'outil.

Un modèle de langue produit des textes très crédibles : bien rédigés, sûrs d'eux, structurés. Cette crédibilité ne dit rien de la fiabilité. Une réponse fausse mais élégante reste fausse.

Quelques réflexes réduisent le risque :

- vérifier toute information importante dans une source identifiée (manuel, site officiel, encyclopédie reconnue) ;
- ouvrir les liens proposés pour s'assurer qu'ils existent et disent bien ce qui est annoncé ;
- se méfier des chiffres précis, des citations et des références données sans source ;
- tenir compte de la date de coupure pour toute question d'actualité ;
- poser la même question deux fois : deux réponses contradictoires signalent un sujet où le modèle n'est pas fiable.

## 7. Hypertrucages et régulation

Des principes proches permettent de générer des images, des sons et des vidéos à partir d'une demande. Les techniques de génération d'images et de sons ne sont pas étudiées ici, mais leurs effets doivent être connus.

> **Définition : hypertrucage**
> Un **hypertrucage** (en anglais *deepfake*) est une image, une vidéo ou un enregistrement sonore fabriqué ou modifié par un système d'IA pour faire croire qu'une personne réelle a dit ou fait quelque chose.

Les hypertrucages servent à tromper (fausse déclaration d'une personnalité, arnaque par imitation de la voix d'un proche), à harceler ou à humilier (faux montages de camarades). Fabriquer ou diffuser un tel contenu sur une personne sans son accord porte atteinte à ses droits et peut constituer une infraction.

Les indices visuels (mains déformées, texte illisible, reflets incohérents) disparaissent à mesure que les générateurs progressent. Les réflexes les plus solides restent ceux de l'éducation aux médias : chercher la source d'origine, la date et le contexte de publication, et vérifier si des médias reconnus rapportent le même fait.

![Vidéo sur un téléphone : le visage d'une personne se décolle comme un masque et révèle une grille de pixels ; une loupe l'examine](/content/iai/c8-hypertrucage.png)

*Le visage d'une vidéo peut être fabriqué. Plutôt que de chercher des défauts dans l'image, on vérifie la source, la date et le contexte de publication. Illustration générée par IA pour ce cours.*

L'IA est encadrée par la loi. Dans l'Union européenne, le **règlement européen sur l'IA**, adopté en 2024, fixe des règles aux fournisseurs et aux déployeurs, notamment des obligations de transparence pour les contenus générés. Il s'ajoute au RGPD, qui protège les données personnelles.

## 8. Son propre usage de l'IA

### Les informations personnelles dans une demande

Les échanges avec un agent sont des **données** envoyées aux serveurs de l'organisation qui fournit le service. Elles peuvent être conservées, relues, et parfois servir à régler de futurs modèles. Une demande peut contenir des informations personnelles sur soi (nom, adresse, santé, photo) mais aussi **sur d'autres personnes** (un camarade, un membre de la famille), qui n'ont rien accepté.

Avant d'envoyer une demande, se demander quelles informations sont **nécessaires** à la tâche. Le plus souvent, la réponse est la même sans nom, sans adresse et sans détail qui identifie quelqu'un.

| Avant | Après |
|-------|-------|
| « Je suis Inès Dupont, en 2nde B au lycée Victor-Hugo de Lille. Mon voisin Hugo a 9 de moyenne et ses parents divorcent. Comment l'aider en maths ? » | « Comment aider un élève de Seconde qui a des difficultés en mathématiques ? » |

| Règle | Raison |
|-------|--------|
| Ne pas donner son nom complet, son adresse, son numéro, ni ceux d'une autre personne | Ce sont des données personnelles dont l'usage ultérieur échappe à celui qui les tape. |
| Ne pas déposer la photo ou la voix de quelqu'un sans son accord | Le droit à l'image s'applique, et ces données permettent de fabriquer des hypertrucages. |
| Utiliser les agents autorisés en classe, avec le compte prévu | Chaque service fixe un âge minimum ; en France, avant 15 ans, l'accord d'un parent est nécessaire pour le traitement de ses données. |

### Soutenir sa réflexion ou la remplacer

Un même outil peut aider à apprendre ou en dispenser.

| Usage qui **soutient** la réflexion | Usage qui **se substitue** à la réflexion |
|-------------------------------------|-------------------------------------------|
| Demander une explication d'une notion, puis refaire l'exercice seul | Demander la solution de l'exercice et la recopier |
| Faire relire un texte déjà écrit et décider soi-même des corrections | Faire écrire le texte entier |
| Demander des questions d'entraînement avant un contrôle | Faire résumer un livre au lieu de le lire |
| Demander où se trouve l'erreur d'un programme, puis la corriger | Faire réécrire tout le programme sans le lire |

Un argument simple montre la limite du second usage : **repérer une erreur suppose de savoir**. Celui qui n'a pas appris la notion ne peut pas voir qu'une réponse crédible est fausse.

Certains agents sont présentés comme des **compagnons** : ils jouent un ami ou un confident, disponibles à toute heure. Leurs réponses sont produites pour prolonger la conversation de façon vraisemblable et agréable, pas pour le bien de l'utilisateur. Ils peuvent favoriser l'isolement, recueillir des confidences très personnelles et donner des conseils dangereux sur des sujets graves. En cas de difficulté, une personne de confiance ou un professionnel reste l'interlocuteur adapté.

### Déclarer son usage

> **Définition : déclaration d'usage de l'IA**
> Une **déclaration d'usage de l'IA** est un court texte joint à un travail, qui indique quel agent a été utilisé, pour quelles tâches, avec quelles demandes, et ce qui a été vérifié ou modifié ensuite.

Rendre un texte généré comme s'il avait été écrit sans aide revient à tromper sur l'auteur du travail. La déclaration permet au lecteur de savoir ce qui vient de l'auteur et ce qui vient de l'outil. Exemple :

> Pour cet exposé, l'agent tuteur de l'établissement a servi à deux choses : expliquer la différence entre fiabilité et crédibilité, et proposer un plan en trois parties. Le plan a été modifié (la partie 3 a été remplacée). Les textes sont rédigés sans agent. Les deux dates citées ont été vérifiées dans le manuel.

## À retenir

- Un **modèle de langue** calcule la probabilité de chaque **jeton** possible après un texte ; un **agent conversationnel** l'utilise pour dialoguer. Le **fournisseur** fabrique le modèle, le **déployeur** le met à disposition.
- Le texte est produit **jeton par jeton**, avec une part de **tirage au sort** : une même demande peut donner des réponses différentes. Le résultat est **vraisemblable**, pas forcément vrai.
- Le **modèle bigramme** choisit chaque mot d'après le seul mot précédent, selon les fréquences observées dans un corpus.
- La réponse dépend des **données d'entraînement**, de l'**ajustement**, des **instructions cachées** et de l'**instruction** avec son **contexte** ; les instructions ne modifient pas le modèle.
- Des données peu **représentatives** produisent des **biais** ; la **date de coupure** limite ce que le modèle contient.
- La **fiabilité** se mesure sur le système, la **crédibilité** est un jugement de l'utilisateur.
- Un **hypertrucage** imite une personne réelle ; le **règlement européen sur l'IA** encadre ces systèmes.
- Ne mettre dans une demande que les informations nécessaires, préférer les usages qui soutiennent la réflexion, et rédiger une **déclaration d'usage de l'IA**.

## Pour pratiquer

- [TP : La machine à fables](/cours/iai/c8_tp_machine_a_fables) : construire un modèle bigramme sur papier, puis avec le widget, et comparer des corpus.
- [TP : Qui façonne la réponse ?](/cours/iai/c8_tp_qui_faconne_la_reponse) : jouer un agent à consigne secrète, comparer une même demande avec deux instructions cachées.
- [TP : Utiliser une IA de façon responsable](/cours/iai/c8_tp_ia_responsable) : retirer les informations personnelles, trier le vrai du généré, débattre, rédiger une déclaration d'usage.
- [Fiche d'exercices : la machine à fables](/cours/iai/c8_exercices) : tableaux de bigrammes, probabilités du mot suivant et programmes Python à compléter.
