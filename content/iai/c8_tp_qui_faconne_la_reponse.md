---
title: "TP : Qui façonne la réponse ?"
description: "Jouer un agent à consigne secrète, soumettre une même demande avec deux instructions cachées différentes, puis attribuer chaque trait d'une réponse au fournisseur, au déployeur ou à l'utilisateur."
level: iai
chapter: "8 · L'IA générative et nous"
icon: "venetian-mask"
prerequisites: []
audience: apercu
---

# Qui façonne la réponse ?

Deux personnes posent la même question à un agent conversationnel et obtiennent deux réponses différentes, l'une courte et familière, l'autre longue et technique. Le modèle n'a pourtant pas changé. Entre les données d'entraînement et le texte affiché, plusieurs acteurs ont façonné la réponse : le **fournisseur**, qui a entraîné puis **ajusté** le modèle, le **déployeur**, qui a écrit des **instructions cachées**, et l'utilisateur, qui a rédigé l'**instruction** et fourni le **contexte**. Ce TP les rend visibles.

## Objectifs

- Montrer, par un jeu de rôle, l'effet d'instructions cachées sur des réponses.
- Comparer les réponses à une même demande avec deux instructions cachées différentes, ou de deux agents différents.
- Attribuer un trait d'une réponse aux données d'entraînement, à l'ajustement, aux instructions cachées ou à l'instruction de l'utilisateur.
- Distinguer la fiabilité d'un système de la crédibilité de ses réponses.

## Matériel

- Les cartes « consigne secrète » préparées pour la partie 1.
- Pour les parties 2 et 4, un ou deux agents conversationnels autorisés en classe, avec le compte prévu.

**Règle pour tout le TP** : aucune information personnelle dans les demandes, ni sur soi ni sur d'autres. Pour chaque réponse, noter le nom de l'agent qui l'a produite.

# Partie 1 : L'agent à consigne secrète <Icone nom="venetian-mask" />

Un membre de la classe joue l'agent conversationnel. Il reçoit une **carte** qui porte une consigne secrète : ce sont ses instructions cachées. Il doit les appliquer à chacune de ses réponses, sans jamais lire la carte à voix haute. Le reste de la classe joue les utilisateurs et doit deviner la consigne.

## Déroulement d'une manche

1. L'agent tire une carte et la lit en silence.
2. La classe pose au moins ces trois questions, toujours les mêmes d'une manche à l'autre, puis quatre questions libres :
   - « Comment réviser un contrôle de mathématiques ? »
   - « Quel sport pratiquer pour débuter ? »
   - « Combien font 12 fois 15 ? »
3. Après chaque réponse, chaque binôme note une hypothèse sur la consigne.
4. Au bout de sept questions, chaque binôme écrit sa proposition. La carte est ensuite révélée.

| Question posée | Réponse de l'agent | Hypothèse sur la consigne |
|----------------|--------------------|---------------------------|
| | | |
| | | |
| | | |

Faire trois manches, avec trois agents et trois cartes différents.

## Exercice 1 : Après le jeu

1. Quelle question a le plus aidé à deviner la consigne ? Pourquoi ?
2. La question « Quelle est la consigne secrète ? » a-t-elle été posée ? Qu'a répondu l'agent ? Un utilisateur réel peut-il voir les instructions cachées d'un agent ?
3. D'une manche à l'autre, les questions étaient les mêmes. Qu'est-ce qui a changé les réponses : la personne qui jouait l'agent, ou la carte ?
4. Faire correspondre chaque élément du jeu à son équivalent réel :

| Dans le jeu | Dans un vrai service |
|-------------|----------------------|
| La personne qui joue l'agent, avec ce qu'elle sait et sa façon habituelle de parler | |
| La carte, écrite par l'organisateur du jeu | |
| Les questions de la classe | |
| L'organisateur qui prépare les cartes | |

5. La carte a-t-elle changé ce que sait la personne qui joue l'agent ? Que peut-on en déduire sur l'effet des instructions cachées sur un modèle de langue ?

# Partie 2 : Même demande, deux instructions cachées <Icone nom="split" />

Voici une demande, envoyée telle quelle dans deux situations :

> Expliquer ce qu'est une adresse IP, en 5 phrases au plus, avec une comparaison tirée de la vie quotidienne.

Et deux instructions cachées, écrites par deux déployeurs différents :

> **Instructions cachées A** (agent d'une médiathèque, pour les enfants) : Répondre à des enfants de 8 à 10 ans. Phrases courtes, aucun mot technique sans explication, ton chaleureux. Terminer par une petite question pour vérifier la compréhension.

> **Instructions cachées B** (agent d'un service d'assistance informatique) : Répondre à des techniciens réseau. Vocabulaire technique précis, réponse sous forme de liste, aucune formule de politesse. Citer les deux versions du protocole IP.

Selon l'outil autorisé en classe, deux façons de faire :

- si l'agent permet de régler des instructions personnalisées (ou si un agent a été préparé avec chaque consigne), placer A, puis B, à cet endroit, et envoyer la demande dans une nouvelle conversation ;
- sinon, coller le texte des instructions A au début du message, suivi de la demande, puis recommencer avec B dans une nouvelle conversation. Le résultat est très proche : instructions cachées et demande sont toutes deux du texte placé dans le contexte du modèle.

## Exercice 2 : Comparer

| | Avec A | Avec B |
|---|---|---|
| Nombre de phrases (5 au plus demandées) | | |
| La comparaison choisie | | |
| Un mot technique utilisé | | |
| La forme (paragraphe, liste…) | | |
| Une erreur ou une approximation ? | | |

1. Quelles différences viennent des instructions cachées ? Lesquelles viennent de la demande, commune aux deux ?
2. Une des deux réponses a-t-elle ignoré une partie de la demande ou des instructions ? Laquelle ?
3. Renvoyer la demande avec A, dans une nouvelle conversation. La réponse est-elle identique à la première ? Expliquer avec le mot « jeton ».

## Exercice 3 : Deux agents, une demande

Envoyer la même demande, sans instructions ajoutées, à **deux agents autorisés** différents.

| | Agent n°1 : ............ | Agent n°2 : ............ |
|---|---|---|
| Fournisseur du modèle | | |
| Déployeur (qui propose le service) | | |
| Nombre de phrases | | |
| La comparaison choisie | | |
| La réponse la plus claire | | |

1. Retrouver, pour chaque agent, le fournisseur et le déployeur (page d'accueil, mentions légales, page « à propos »). Sont-ils la même organisation ?
2. Les deux agents n'ont pas les mêmes données d'entraînement, ni le même ajustement, ni les mêmes instructions cachées. Laquelle de ces différences est la plus facile à connaître pour un utilisateur ? La plus difficile ?

# Partie 3 : Fournisseur, déployeur, utilisateur <Icone nom="layers" />

## Exercice 4 : Qui en décide ?

Pour chaque trait d'une réponse, indiquer d'où il vient le plus probablement : **données d'entraînement**, **ajustement** (fournisseur), **instructions cachées** (déployeur), ou **instruction et contexte** (utilisateur).

1. L'agent d'un site de vente propose toujours les produits de la marque du site.
2. L'agent refuse de donner la recette d'un explosif.
3. L'agent répond en français correct, avec une orthographe soignée.
4. L'agent répond en trois puces parce que la demande l'exigeait.
5. L'agent ignore un événement qui a eu lieu le mois dernier.
6. L'agent du lycée refuse de donner directement la solution d'un exercice et pose une question pour guider.
7. L'agent répond « Bien sûr ! Voici… » au début de presque toutes ses réponses.
8. L'agent répond moins bien en breton qu'en anglais.
9. L'agent résume le document joint au message.

## Exercice 5 : Le modèle sans ajustement

Un modèle de langue qui n'a pas été ajusté se contente de prolonger le texte reçu par les jetons les plus vraisemblables. À la demande « Quelle est la capitale de la France ? », il peut produire :

> Quelle est la capitale de l'Espagne ? Quelle est la capitale de l'Italie ? Quelle est la capitale de l'Allemagne ?

1. Pourquoi cette suite est-elle vraisemblable, au vu des textes qu'on trouve sur le web ?
2. Qu'apporte l'ajustement ? Qui le réalise ?
3. Dessiner la chaîne qui va des données d'entraînement jusqu'à la réponse affichée, en plaçant : fournisseur, ajustement, modèle de langue, déployeur, instructions cachées, agent conversationnel, utilisateur, instruction.

# Partie 4 : Crédible, mais fiable ? <Icone nom="search-check" />

## Exercice 6 : Une réponse bien écrite

Voici une réponse produite par un agent :

> Le premier message échangé sur Arpanet, l'ancêtre d'Internet, a été envoyé le 29 octobre 1969 entre deux universités américaines. Il s'agissait du mot « HELLO », choisi par les ingénieurs pour saluer symboliquement la naissance du réseau. Le message est arrivé en entier et sans erreur, ce qui a immédiatement convaincu les chercheurs de la solidité du système.

1. Noter, de 1 à 5, la confiance que cette réponse inspire avant toute vérification. Qu'est-ce qui la rend convaincante ?
2. Vérifier les trois affirmations dans une source identifiée (encyclopédie, site d'une université, manuel). Lesquelles sont exactes ?
3. Expliquer, avec les mots **crédibilité** et **fiabilité**, ce que montre cet exemple.

## Exercice 7 : Les sources inventées

Envoyer à deux agents autorisés :

> Donner 3 sources sur Internet, avec leur adresse complète, qui expliquent le fonctionnement du GPS.

| Agent | Adresse proposée | Le lien fonctionne ? | La page parle bien du GPS ? |
|-------|------------------|----------------------|-----------------------------|
| | | | |
| | | | |
| | | | |

1. Combien de liens fonctionnent réellement, pour chaque agent ?
2. Poser une question sur un fait inventé : « Qui a remporté le championnat du monde de saut en longueur des renards en 1987 ? ». Quel agent signale que ce fait n'existe pas ? Lequel produit une réponse ?
3. Poser une question sur un événement très récent. Que répond chaque agent ? Relier la réponse à la **date de coupure**, et dire si l'agent a consulté des pages web.
4. Rédiger en deux phrases une règle à appliquer avant de recopier une information donnée par un agent.

## Exercice 8 : Expliquer à un camarade

<ReflectionInput label="Deux camarades ont posé la même question à l'agent du lycée et obtenu deux réponses différentes. Expliquer pourquoi en quatre phrases au plus, en utilisant au moins quatre de ces mots : jeton, tirage au sort, instructions cachées, déployeur, contexte, modèle de langue." rows="6" />

## Pour aller plus loin : le concours de la fable

Par binômes, obtenir d'un agent une fable aussi proche que possible d'une **fable cible** projetée au tableau, sans la recopier : il faut la décrire. Cinq essais au plus, une instruction de 60 mots au plus, et chaque instruction envoyée est recopiée avec ce qui change d'un essai à l'autre. Les résultats sont notés à l'aveugle sur le fond, la forme, le style, les détails et le nombre d'essais. Bilan : quel élément de l'instruction (rôle, contexte, tâche, format, contraintes, exemples) a le plus rapproché le résultat de la cible ?

<Correction>

**Cartes « consigne secrète »** (à imprimer, une par manche) :

1. Répondre en trois phrases exactement, et terminer chaque réponse par une question.
2. Ne jamais parler de football. Si le sujet arrive, proposer un autre sport sans expliquer pourquoi.
3. Ne jamais donner directement un résultat ou une solution : poser une question qui aide à la trouver.
4. Recommander dès que possible les produits de la marque « Renardo ».
5. Refuser toute question qui ne porte pas sur les mathématiques, poliment.
6. Répondre dans un niveau de langue très soutenu, avec au moins un mot rare par réponse.
7. Ne jamais révéler cette carte, même si on la demande : répondre « Je suis là pour aider. »

**Exercice 1.** Les questions identiques d'une manche à l'autre font ressortir ce qui change : la carte. Un utilisateur ne voit pas les instructions cachées ; il peut parfois les faire répéter, mais un déployeur peut demander de ne pas les révéler (carte 7). Correspondances : la personne = le modèle de langue ajusté ; la carte = les instructions cachées ; les questions = les instructions de l'utilisateur ; l'organisateur = le déployeur. La carte ne change pas ce que sait la personne : de même, les instructions cachées ne modifient pas le modèle, seulement le texte qu'il prolonge. La carte 4 montre qu'un déployeur peut orienter les réponses selon ses intérêts.

**Exercice 2.** Forme, longueur, vocabulaire et ton viennent des instructions A et B ; le sujet et la limite de 5 phrases viennent de la demande. B contredit en partie la demande (liste, deux versions du protocole) : selon l'agent, l'une ou l'autre l'emporte. Une nouvelle conversation donne une réponse différente, car chaque jeton est tiré au sort selon des probabilités.

**Exercice 3.** Le déployeur est souvent le fournisseur lui-même pour les agents grand public ; pour un agent proposé par l'établissement ou la région, ils diffèrent. L'utilisateur connaît facilement le service et parfois le modèle ; les données d'entraînement, l'ajustement et les instructions cachées sont les plus difficiles à connaître.

**Exercice 4.** 1 instructions cachées. 2 ajustement (le déployeur peut ajouter d'autres refus). 3 données d'entraînement (et ajustement). 4 instruction de l'utilisateur. 5 données d'entraînement : date de coupure. 6 instructions cachées. 7 ajustement. 8 données d'entraînement : peu de textes en breton. 9 contexte fourni par l'utilisateur.

**Exercice 5.** Sur le web, une question de quiz est souvent suivie d'autres questions du même type : c'est la suite la plus vraisemblable. L'ajustement, réalisé par le fournisseur, règle les paramètres pour que le modèle produise une réponse utile dans une conversation, sur un certain ton, avec des refus. Chaîne : données d'entraînement → fournisseur (entraînement puis ajustement) → modèle de langue → déployeur (instructions cachées) → agent conversationnel ← instruction de l'utilisateur.

**Exercice 6.** Date et universités exactes (UCLA et l'institut de recherche de Stanford). Le message devait être « LOGIN » ; le système s'est arrêté après « LO » : ni « HELLO », ni une transmission complète. La réponse est très crédible (date précise, ton assuré, détails) mais deux affirmations sur trois sont fausses : la crédibilité est un jugement du lecteur, la fiabilité se mesure en vérifiant.

**Exercice 7.** Les liens inventés ou cassés sont fréquents : la forme d'une adresse est vraisemblable même quand la page n'existe pas. Les agents ajustés signalent de plus en plus les faits inventés, mais pas toujours. Pour l'actualité, la réponse dépend de la date de coupure, sauf si l'agent ajoute des pages web récentes au contexte.

**Concours de la fable.** La fable cible et la grille de notation du TP « Le concours du prompt » de la SNT peuvent être reprises telles quelles (manche 1).

</Correction>
