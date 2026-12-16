---
title: "TP : La machine à fables"
description: "Construire à la main le tableau des mots suivants d'un petit corpus, générer des phrases en tirant les mots au sort, puis comparer plusieurs corpus avec le widget Bigramme."
level: iai
chapter: "8 · L'IA générative et nous"
icon: "dices"
prerequisites: []
audience: apercu
---

# La machine à fables

Un agent conversationnel produit sa réponse **jeton par jeton** : à chaque étape, un jeton est tiré au sort parmi les jetons possibles, selon des probabilités. Ce TP fabrique une version minuscule de ce mécanisme, le **modèle bigramme**, d'abord sur papier, puis avec un widget. Les textes obtenus sont souvent absurdes, et c'est justement ce qui rend le mécanisme visible.

## Objectifs

- Construire le tableau « mot → mots suivants avec leur nombre d'apparitions » d'un corpus.
- Générer des phrases en tirant au sort chaque mot d'après le mot précédent.
- Constater qu'une même demande (le même premier mot) peut donner des textes différents, et expliquer pourquoi.
- Comparer les textes produits à partir de corpus différents.
- Relier le modèle bigramme au fonctionnement d'un modèle de langue, avec le vocabulaire officiel.

## Matériel

- Une feuille, un crayon, des petits papiers et des enveloppes (ou un dé à six faces).
- Un ordinateur pour la partie 2.

# Partie 1 : Sur papier <Icone nom="pencil" />

Le corpus est un texte de cinq phrases :

> Le renard mange une poule. Le renard dort dans sa tanière. Une poule mange du grain. Le chien dort dans la ferme. Le chien voit le renard.

Règles du découpage : chaque mot est un **jeton**, les majuscules sont ignorées, et le point est un jeton à part, qui marque la fin d'une phrase.

## Exercice 1 : Le tableau des mots suivants

Recopier et compléter le tableau. Pour chaque mot, noter les mots qui le suivent dans le corpus et le nombre de fois où chacun le suit. La ligne « (début) » donne les mots qui commencent une phrase.

| Mot | Mots suivants (nombre d'apparitions) |
|-----|--------------------------------------|
| (début) | le (4), une (1) |
| le | |
| renard | |
| mange | |
| une | |
| poule | |
| dort | |
| dans | |
| sa | |
| tanière | |
| du | |
| grain | |
| chien | |
| la | |
| ferme | |
| voit | |

1. Combien de mots différents peuvent suivre « renard » ? Et « dort » ?
2. Après « le », quelle est la proportion de « renard » ? Celle de « chien » ?
3. Que vaut la somme des nombres d'une ligne ? À quoi correspond-elle dans le corpus ?

## Exercice 2 : Préparer le tirage au sort

Pour tirer un mot au sort **en respectant les fréquences**, deux méthodes au choix.

- **Les enveloppes** : une enveloppe par mot du tableau, avec un papier par apparition d'un mot suivant. L'enveloppe « le » contient donc trois papiers « renard » et deux papiers « chien ».
- **Le dé** : pour chaque mot, attribuer des faces du dé à chaque mot suivant. Pour « le » : faces 1, 2, 3 pour « renard », faces 4 et 5 pour « chien », et la face 6 fait relancer le dé.

1. Pourquoi faut-il trois papiers « renard » et pas un seul ?
2. Pour « dans », quelles faces du dé proposer ?

## Exercice 3 : Générer des phrases

En groupe de trois ou quatre, chaque membre génère une phrase :

1. partir du mot « le » ;
2. tirer au sort le mot suivant dans l'enveloppe (ou avec le dé) du dernier mot écrit, puis **remettre le papier** dans l'enveloppe ;
3. recommencer jusqu'à tirer un point.

Comparer les phrases du groupe.

1. Les phrases sont-elles identiques ? Qu'est-ce qui les rend différentes, alors que tout le monde est parti du même mot et du même tableau ?
2. Une phrase générée contient-elle une paire de mots consécutifs qui n'existe pas dans le corpus ? Pourquoi ?
3. Recopier la phrase la plus absurde du groupe. Pourquoi chaque morceau de deux mots semble-t-il correct, alors que la phrase entière ne l'est pas ?

## Exercice 4 : Possible ou impossible ?

Sans tirer au sort, dire si le modèle peut produire chacune de ces phrases. Justifier par une paire de mots.

1. « Le chien voit le renard dort dans sa tanière. »
2. « Une poule mange une poule mange du grain. »
3. « Le renard voit la poule. »
4. « Une poule dort dans la ferme. »

# Partie 2 : Avec le widget <Icone nom="monitor" />

## Exercice 5 : Vérifier le tableau

Le widget ci-dessous est chargé avec le corpus de la partie 1 (corpus A).

<Bigramme corpus="Le renard mange une poule. Le renard dort dans sa tanière. Une poule mange du grain. Le chien dort dans la ferme. Le chien voit le renard." />

1. Comparer le tableau du widget avec celui de l'exercice 1 et corriger les erreurs éventuelles.
2. Choisir « le » comme premier mot, puis cliquer plusieurs fois sur **Mot suivant**. Pour chaque tirage, la barre colorée montre la part de chaque mot possible. Noter un tirage où le mot le moins probable est sorti.
3. Cliquer cinq fois sur **Générer tout** avec le même premier mot. Combien de phrases différentes sont obtenues ?
4. Cocher **Sans hasard : toujours le mot le plus fréquent**, puis générer trois fois. Que se passe-t-il ? Quel est l'intérêt de laisser une part de hasard ?

## Exercice 6 : La fable et le bulletin météo

Le widget suivant contient une fable sur un renard (corpus A) et un bulletin météo de la forêt (corpus B).

<Bigramme />

1. Générer cinq phrases avec le corpus A, puis cinq avec le corpus B. Les recopier.
2. Dans la zone **Comparer les deux corpus**, taper « le », puis « la ». Pour chacun, noter les mots qui suivent dans A et dans B.
3. Une phrase du corpus B pourrait-elle parler d'un renard ? Pourquoi ?
4. Compléter la phrase : « Un modèle de langue ne peut produire que des enchaînements proches de ceux de ses … ».

## Exercice 7 : Le corpus de la classe

1. Dans le corpus B, remplacer le bulletin météo par un texte choisi avec la classe : un extrait d'un texte étudié en français, une fable connue, les paroles d'une chanson (une dizaine de phrases au moins).
2. Générer plusieurs phrases. Retrouve-t-on le style du texte d'origine ? Ses mots les plus fréquents ?
3. Ajouter au corpus deux phrases qui contiennent un mot déjà présent, puis observer sa ligne dans le tableau. Que change l'ajout de données ?
4. Raccourcir le corpus à deux phrases. Pourquoi les textes générés deviennent-ils presque des copies du corpus ?

# Partie 3 : Du bigramme au modèle de langue <Icone nom="bot" />

## Exercice 8 : Ce que le modèle bigramme ne fait pas

Pour chaque affirmation, dire si elle est vraie pour le modèle bigramme, pour un modèle de langue, pour les deux, ou pour aucun.

1. Le jeton suivant est choisi en partie au hasard, selon des probabilités.
2. Le jeton suivant dépend seulement du jeton précédent.
3. Les probabilités viennent des textes qui ont servi à le construire.
4. Une étape du calcul vérifie que le texte produit est vrai.
5. Il peut produire une phrase vraisemblable mais fausse.

## Exercice 9 : Réécrire une explication

Ce paragraphe, extrait d'un ancien cours, décrit un agent conversationnel :

> Ce modèle a été entraîné sur des milliards de phrases tirées de livres, de sites et d'articles. Il n'a pas mémorisé une liste de faits : il a appris quels mots ont l'habitude de se suivre. Quand une question lui est posée, il calcule le mot le plus probable pour commencer sa réponse, puis le suivant, puis encore le suivant.

1. Relever les expressions qui prêtent au modèle des capacités humaines.
2. Relever l'erreur sur la façon de choisir le mot suivant, à la lumière de l'exercice 5.
3. Réécrire le paragraphe en trois phrases au plus, avec les mots **modèle de langue**, **jeton**, **paramètres**, **données d'entraînement**, **tiré au sort**, sans « apprendre », « savoir » ni « comprendre ».

<ReflectionInput label="Paragraphe réécrit :" placeholder="Un modèle de langue…" rows="5" />

## Pour aller plus loin

La [fiche d'exercices : la machine à fables](/cours/iai/c8_exercices) construit le même modèle bigramme en Python : compter les mots suivants, calculer leurs probabilités, puis compléter les fonctions qui tirent au sort et génèrent une phrase.

<Correction>

**Exercice 1.** le : renard (3), chien (2). renard : mange (1), dort (1), « . » (1). mange : une (1), du (1). une : poule (2). poule : « . » (1), mange (1). dort : dans (2). dans : sa (1), la (1). sa : tanière (1). tanière : « . » (1). du : grain (1). grain : « . » (1). chien : dort (1), voit (1). la : ferme (1). ferme : « . » (1). voit : le (1).
Trois mots peuvent suivre « renard », un seul « dort ». Après « le » : renard 3 sur 5, chien 2 sur 5. La somme d'une ligne est le nombre d'apparitions du mot dans le corpus (hors dernier jeton).

**Exercice 2.** Trois papiers pour que « renard » ait 3 chances sur 5 de sortir, comme dans le corpus. Pour « dans » : faces 1, 2, 3 pour « sa », 4, 5, 6 pour « la ».

**Exercice 3.** Les phrases diffèrent à cause du tirage au sort : même point de départ, même tableau, résultats différents. Aucune paire absente du corpus ne peut apparaître : on ne tire que des mots observés après le mot précédent. Chaque paire est correcte parce qu'elle vient du corpus, mais le modèle ne regarde qu'un mot en arrière : rien n'assure la cohérence de la phrase.

**Exercice 4.** 1 possible (toutes les paires existent, la phrase est absurde). 2 possible. 3 impossible : « renard voit » n'existe pas. 4 impossible : « poule dort » n'existe pas.

**Exercice 5.** Sans hasard, la phrase est toujours la même (« Le renard mange une poule. ») : la part de hasard donne des textes variés et évite les répétitions ; c'est aussi elle qui fait qu'une même demande donne des réponses différentes.

**Exercice 6.** Après « le », A donne surtout renard et chien, B ciel, vent, soir, matin, soleil. Le corpus B ne contient pas « renard » : aucun texte généré à partir de B ne peut le contenir. Un modèle de langue ne produit que des enchaînements proches de ceux de ses **données d'entraînement**.

**Exercice 7.** Le style et le vocabulaire du texte se retrouvent. Ajouter des données ajoute des mots suivants possibles et change les proportions. Avec très peu de données, chaque mot n'a souvent qu'un seul suivant : le modèle recopie le corpus.

**Exercice 8.** 1 : les deux. 2 : bigramme seulement (un modèle de langue tient compte de milliers de jetons précédents). 3 : les deux. 4 : aucun. 5 : les deux.

**Exercice 9.** « Il a appris » et « il n'a pas mémorisé » prêtent au modèle un apprentissage et une mémoire comme ceux d'une personne ; « entraîné » est le terme correct. Erreur : le mot n'est pas toujours le plus probable, il est tiré au sort selon les probabilités. Proposition : « Un modèle de langue a des paramètres réglés à partir de très grandes quantités de textes, ses données d'entraînement. Pour une suite de jetons, il calcule la probabilité de chaque jeton qui pourrait suivre. Un jeton est tiré au sort selon ces probabilités, ajouté au texte, et le calcul recommence. »

</Correction>
