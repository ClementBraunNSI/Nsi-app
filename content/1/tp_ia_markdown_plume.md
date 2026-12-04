---
title: "TP : Rédiger en Markdown avec Plume"
description: "Apprendre la syntaxe Markdown dans Plume, le format des réponses des assistants d'IA, puis rédiger une fiche sur un thème de l'IA."
level: seconde
chapter: "Intelligence artificielle"
icon: "notebook-pen"
prerequisites:
  - Cours_IA_prompting
audience: public
---

# Rédiger en Markdown avec Plume

Les réponses d'un assistant d'IA arrivent avec des titres, du gras, des listes et parfois des tableaux. Le modèle ne produit pourtant que du texte, caractère après caractère. La mise en forme est écrite avec quelques symboles : <code className="not-prose">\#</code> pour un titre, <code className="not-prose">\*\*</code> autour d'un mot en gras, <code className="not-prose">\-</code> en début de ligne pour une liste. L'application de discussion lit ces symboles et affiche le texte mis en forme. Ce format s'appelle le **Markdown**. Une réponse copiée dans un champ de texte simple laisse d'ailleurs souvent voir ces symboles.

Le Markdown sert aussi dans l'autre sens. Un prompt découpé en parties titrées, avec les contraintes en liste, est plus clair pour l'IA comme pour la personne qui le relit. Un texte structuré se lit bien par un humain et se traite facilement par un programme, qui sait où commence chaque partie.

> **Définition**
> Le **Markdown** est une façon d'écrire la mise en forme d'un texte avec de simples caractères du clavier. Le texte reste lisible tel quel, et un logiciel le transforme en document mis en forme : c'est le **rendu**.

## Objectifs

- Écrire les principaux éléments du Markdown : titres, paragraphes, gras et italique, listes, liens, images, tableaux, citations, code.
- Comprendre pourquoi les assistants d'IA écrivent leurs réponses en Markdown.
- Rédiger une fiche structurée sur un thème de l'intelligence artificielle.

## Matériel

Le TP se fait dans **Plume**, l'application de La tanière du code pour écrire en Markdown. Elle est gratuite et se télécharge sur la page [Applications](/applications#plume) du site, pour Windows, macOS et Linux.

Créer un dossier <code className="not-prose">TP\-Markdown</code> dans son espace personnel : tous les fichiers du TP y seront enregistrés.

## Découvrir Plume

| Zone | Ce qu'elle contient |
|------|---------------------|
| **Barre du haut** | **Nouveau**, **Ouvrir**, **Enregistrer**, **Exporter** ; puis **Guide**, **Défis** et **Modèles** ; à droite, le bouton du thème clair ou sombre |
| **Barre de mise en forme** | Un bouton par élément : T1, T2, T3 pour les titres, gras, italique, barré, listes, citation, lien, image, code, tableau, séparateur. Chaque bouton écrit la syntaxe dans le texte, et son info-bulle la rappelle. |
| **À gauche : Écriture** | Le texte en Markdown |
| **À droite : Rendu** | Le document mis en forme, mis à jour pendant la frappe |
| **En bas** | Le nombre de mots, de caractères et de lignes, et l'état du document (enregistré ou non) |

Le **Guide** présente chaque notion avec un exemple. Le bouton « Essayer dans l'éditeur » ajoute cet exemple à l'endroit du curseur. L'**Aide-mémoire**, en haut du Guide, résume toute la syntaxe.

Les **Défis** demandent de reproduire un rendu attendu, affiché à droite au-dessus du rendu obtenu. Le bouton **Vérifier** compare les deux et explique la première différence. Le bouton **Indice** donne la syntaxe à utiliser. Pendant un défi, le document en cours est mis de côté. Il revient avec « Quitter le défi ».

Quelques raccourcis : **Ctrl+S** pour enregistrer, **Ctrl+B** pour le gras, **Ctrl+I** pour l'italique, **Ctrl+K** pour un lien.

# Partie 1 : Lire du Markdown

## Exercice 1 : Ce qui se cache derrière une réponse d'IA

Voici le texte brut d'une réponse d'assistant, tel que le modèle l'a produit.

```markdown
## Les IA génératives

Une **IA générative** produit un contenu *nouveau* à partir d'une consigne.

### Trois exemples

1. un assistant qui écrit du texte ;
2. un générateur d'images ;
3. un outil qui complète du code.

> Ce qu'elle produit doit toujours être vérifié.
```

1. Dans Plume, cliquer sur **Nouveau**, puis copier ce texte dans la partie Écriture.
2. Comparer l'écriture et le rendu. Recopier et compléter le tableau.

| Symbole écrit | Effet dans le rendu |
|---------------|---------------------|
| <code className="not-prose">\#\#</code> en début de ligne | |
| <code className="not-prose">\#\#\#</code> en début de ligne | |
| <code className="not-prose">\*\*</code> autour d'un mot | |
| <code className="not-prose">\*</code> autour d'un mot | |
| <code className="not-prose">1\.</code> en début de ligne | |
| <code className="not-prose">\></code> en début de ligne | |

3. Sous la phrase « Une **IA générative**… », revenir à la ligne et écrire une deuxième phrase, sans laisser de ligne vide. Que se passe-t-il dans le rendu ? Comment obtenir deux paragraphes séparés ?
4. Expliquer en deux phrases pourquoi un assistant d'IA écrit ses réponses en Markdown plutôt qu'en texte sans mise en forme.

# Partie 2 : Écrire du Markdown, étape par étape

Chaque étape commence par un ou plusieurs défis de Plume, puis un exercice dans un document. Ouvrir le Guide à la notion correspondante en cas de doute.

Pour les exercices, cliquer sur **Nouveau**, puis **Enregistrer** et nommer le fichier <code className="not-prose">entrainement\.md</code> dans le dossier <code className="not-prose">TP\-Markdown</code>. Chaque exercice s'ajoute à la suite du précédent, dans ce même fichier.

## Étape 1 : Titres et paragraphes

Un titre commence par un ou plusieurs <code className="not-prose">\#</code> suivis d'une espace : <code className="not-prose">\#</code> pour le titre principal, unique dans le document, <code className="not-prose">\#\#</code> pour une partie, <code className="not-prose">\#\#\#</code> pour une sous-partie, et ainsi de suite jusqu'à six <code className="not-prose">\#</code>. Deux paragraphes sont séparés par une ligne vide.

**Défis :** « Un titre, un paragraphe » et « Trois niveaux de titres ».

**Exercice 2.** Dans <code className="not-prose">entrainement\.md</code>, écrire le plan d'une fiche sur les IA génératives : le titre principal « Les IA génératives », deux parties « Ce qu'elles savent faire » et « Leurs limites », et dans la seconde partie une sous-partie « Les hallucinations ». Sous chaque titre, écrire un paragraphe d'une ou deux phrases.

<details>
<summary>Aide</summary>

Trois niveaux : <code className="not-prose">\#</code> pour le titre principal, <code className="not-prose">\#\#</code> pour les deux parties, <code className="not-prose">\#\#\#</code> pour la sous-partie.

Une hallucination est une réponse fausse donnée avec assurance par une IA. Le cours sur l'IA générative en donne des exemples.

</details>

## Étape 2 : Gras et italique

Un mot entre deux astérisques, <code className="not-prose">\*mot\*</code>, s'affiche en italique ; entre deux paires d'astérisques, <code className="not-prose">\*\*mot\*\*</code>, en gras. Deux tildes de chaque côté, <code className="not-prose">\~\~mot\~\~</code>, barrent le texte.

**Défi :** « Gras et italique ».

**Exercice 3.** Dans les paragraphes de l'exercice 2, mettre en gras les deux ou trois mots les plus importants, et en italique un mot ou une expression à nuancer. Le gras doit rester rare : s'il y en a partout, plus rien ne ressort.

## Étape 3 : Listes

Chaque élément d'une liste à puces commence par un tiret suivi d'une espace, <code className="not-prose">\- élément</code>, et chaque élément d'une liste numérotée par un nombre, un point et une espace, <code className="not-prose">1\. élément</code>. Une ligne décalée de deux espaces se range sous l'élément du dessus et forme une sous-liste. Dans une liste, <code className="not-prose">\[ \]</code> après le tiret donne une case à cocher vide, <code className="not-prose">\[x\]</code> une case cochée.

**Défis :** « Une liste à puces », « Des étapes dans l'ordre », « Une liste dans une liste » et « Une liste de tâches ».

**Exercice 4.** Dans la partie « Ce qu'elles savent faire », ajouter une liste à puces de trois types de contenus produits par une IA générative. Sous l'un d'eux, ajouter une sous-liste de deux outils qui le produisent.

Dans la partie « Leurs limites », ajouter une liste numérotée des trois étapes pour vérifier une réponse d'IA.

## Étape 4 : Liens et images

Un lien s'écrit <code className="not-prose">\[texte du lien\]\(https\:\/\/adresse\)</code> : le texte entre crochets, l'adresse entre parenthèses, collés l'un à l'autre. Une image s'écrit de la même façon, précédée d'un point d'exclamation : <code className="not-prose">\!\[description\]\(renard\.png\)</code>. La description sert aux personnes qui ne voient pas l'image, elle ne reste donc jamais vide.

**Défi :** « Un lien et une image ».

**Exercice 5.**

1. À la fin de la partie « Leurs limites », ajouter une phrase avec un lien vers la page de la CNIL sur l'intelligence artificielle : <code className="not-prose">https\:\/\/www\.cnil\.fr\/fr\/intelligence\-artificielle</code>.
2. Faire un clic droit sur l'image du renard ci-dessous, choisir « Enregistrer l'image sous… », l'enregistrer dans le dossier <code className="not-prose">TP\-Markdown</code> sous le nom <code className="not-prose">renard\.png</code>.
3. Sous le titre principal du document, afficher cette image avec une description.

![Un renard roux assis, la mascotte de La tanière du code](/images/fox_1.png)

Plume affiche les images qui se trouvent dans le même dossier que le document. Si l'image ne s'affiche pas, vérifier que le document est bien enregistré dans <code className="not-prose">TP\-Markdown</code> et que le nom écrit est exactement <code className="not-prose">renard\.png</code>. Une image en ligne, dont l'adresse commence par <code className="not-prose">https\:\/\/</code>, s'affiche aussi.

Les liens du rendu s'ouvrent dans le navigateur de l'ordinateur : cliquer sur le lien pour le tester.

## Étape 5 : Tableaux

Les colonnes d'un tableau sont séparées par <code className="not-prose">\|</code>. Sous la ligne d'en-tête, une ligne de tirets, <code className="not-prose">\| \-\-\- \| \-\-\- \|</code>, la sépare du reste du tableau. Le bouton Tableau de la barre de mise en forme écrit un petit tableau à compléter.

**Défi :** « Un tableau ».

**Exercice 6.** Ajouter une partie « Comparer deux assistants » avec un tableau de trois colonnes (Assistant, Entreprise, Pays) et deux lignes : Le Chat de Mistral AI et ChatGPT d'OpenAI.

## Étape 6 : Citations et code

Une ligne qui commence par <code className="not-prose">\></code> est une citation. Dans une phrase, un mot de code s'écrit entre accents graves : <code className="not-prose">\`print\`</code>. Un programme entier s'entoure de deux lignes de trois accents graves, avec le nom du langage après les trois premiers.

**Défis :** « Du code dans le texte » et « Une citation ».

**Exercice 7.** Terminer la partie « Leurs limites » par une citation qui donne le conseil le plus important de la fiche. Ajouter ensuite une phrase qui explique que la fonction <code className="not-prose">print</code> de Python affiche un texte, avec <code className="not-prose">print</code> écrit comme du code.

## Étape 7 : Réparer et structurer

**Défis :** « Réparer un compte rendu » puis « Un prompt bien construit ».

Le second défi reprend la structure d'un bon prompt vue en cours : rôle, tâche, contraintes, format de la réponse.

**Exercice 8.**

1. Cliquer sur **Modèles**, puis « Utiliser » sur le modèle **Prompt pour une IA**. Un nouveau document s'ouvre, déjà découpé en parties.
2. Le compléter pour demander à une IA une explication de ce qu'est un deepfake, adaptée à un élève de Seconde, en dix lignes au plus, avec un exemple et un conseil pour en repérer un.
3. L'enregistrer sous le nom <code className="not-prose">prompt\.md</code> dans le dossier <code className="not-prose">TP\-Markdown</code>.
4. Avec une IA indiquée en classe, envoyer ce prompt. Observer la réponse : quels éléments de Markdown contient-elle ?

**Pour aller plus loin :** le défi « Le README complet » rassemble toutes les notions. Le README est le fichier qui présente un projet informatique, écrit en Markdown.

# Partie 3 : Production finale

## Une fiche sur un thème de l'IA

Rédiger une fiche de présentation sur **un** des thèmes suivants :

- les deepfakes : comment ils sont fabriqués et comment les repérer ;
- les biais des IA : pourquoi une IA peut reproduire des inégalités ;
- la consommation d'énergie des IA ;
- la reconnaissance d'images et ses usages ;
- l'IA dans les jeux vidéo ;
- les hallucinations des assistants d'IA.

Cliquer sur **Nouveau**, puis enregistrer le document dans <code className="not-prose">TP\-Markdown</code> sous le nom <code className="not-prose">fiche\-ia\.md</code>.

**La fiche doit contenir :**

- un titre principal et au moins trois parties, dont une avec une sous-partie ;
- des paragraphes séparés par des lignes vides ;
- du gras pour les mots importants, et de l'italique au moins une fois ;
- une liste à puces et une liste numérotée ;
- un tableau d'au moins deux colonnes et trois lignes ;
- une image avec sa description ;
- une citation ;
- une partie « Sources » avec au moins deux liens vers les pages consultées.

La fiche compte entre 250 et 500 mots : le nombre s'affiche en bas de la fenêtre de Plume.

Le texte est rédigé avec ses propres mots. Si une IA a servi à trouver des idées, l'indiquer dans la partie « Sources », et vérifier chaque information dans une autre source.

## Rendre le travail

1. Enregistrer une dernière fois la fiche (Ctrl+S).
2. Cliquer sur **Exporter** : Plume enregistre le rendu en page web (<code className="not-prose">fiche\-ia\.html</code>), lisible dans n'importe quel navigateur.
3. Déposer <code className="not-prose">fiche\-ia\.md</code> et <code className="not-prose">fiche\-ia\.html</code> à l'endroit indiqué en classe. Si la fiche contient une image enregistrée dans le dossier, la déposer aussi.
4. Copier tout le texte de <code className="not-prose">fiche\-ia\.md</code> dans Plume (Ctrl+A puis Ctrl+C), le coller dans la réponse ci-dessous et la rendre. Une fois la fiche validée par l'enseignant, le badge du TP est débloqué.

<ExerciseTabs courseId="snt_tp_ia_markdown" courseTitle="Rédiger en Markdown avec Plume">
  <ExerciseSection id="snt-tp-ia-markdown-fiche" label="Rendre la fiche sur un thème de l'IA" type="lecture">
    <Enonce>
Coller ici le texte complet de `fiche-ia.md`, avec ses symboles Markdown, tel qu'il apparaît dans la zone **Écriture** de Plume. L'enseignant relit la fiche avec la grille ci-dessous, puis la valide ou la renvoie avec un commentaire.
    </Enonce>
  </ExerciseSection>
</ExerciseTabs>

## Grille d'auto-vérification

Avant de rendre la fiche, vérifier chaque point et cocher la dernière colonne.

| Critère | Comment le vérifier | Fait |
|---------|---------------------|------|
| **Un seul titre principal** | Une seule ligne commence par <code className="not-prose">\# </code> | |
| **Au moins trois parties** | Au moins trois lignes commencent par <code className="not-prose">\#\# </code> | |
| **Une sous-partie** | Au moins une ligne commence par <code className="not-prose">\#\#\# </code> | |
| **Des paragraphes séparés** | Dans le rendu, les paragraphes ne sont pas collés en un seul bloc | |
| **Gras et italique utiles** | Le gras marque quelques mots importants, pas des phrases entières | |
| **Deux sortes de listes** | Le rendu montre des puces et des numéros | |
| **Un tableau lisible** | Le rendu montre un vrai tableau, pas des lignes avec des <code className="not-prose">\|</code> | |
| **Une image décrite** | L'image s'affiche, et le texte entre crochets la décrit | |
| **Une citation** | Le rendu montre la citation dans un encadré, avec une barre colorée à gauche | |
| **Des sources cliquables** | Chaque lien de la partie « Sources » ouvre la bonne page | |
| **La bonne longueur** | Entre 250 et 500 mots d'après le compteur de Plume | |
| **Aucun symbole visible** | Aucun <code className="not-prose">\#</code>, <code className="not-prose">\*</code> ou <code className="not-prose">\></code> ne reste affiché dans le rendu | |
| **Les fichiers à rendre** | <code className="not-prose">fiche\-ia\.md</code> et <code className="not-prose">fiche\-ia\.html</code> sont dans <code className="not-prose">TP\-Markdown</code> | |

<Correction>
**Exercice 1.**

| Symbole écrit | Effet dans le rendu |
|---------------|---------------------|
| <code className="not-prose">\#\#</code> en début de ligne | titre de niveau 2 (une partie) |
| <code className="not-prose">\#\#\#</code> en début de ligne | titre de niveau 3 (une sous-partie) |
| <code className="not-prose">\*\*</code> autour d'un mot | gras |
| <code className="not-prose">\*</code> autour d'un mot | italique |
| <code className="not-prose">1\.</code> en début de ligne | élément d'une liste numérotée |
| <code className="not-prose">\></code> en début de ligne | citation |

Question 3 : les deux phrases se suivent dans le même paragraphe, comme si le retour à la ligne n'existait pas. Pour deux paragraphes, laisser une ligne vide entre les deux. Pour revenir à la ligne sans changer de paragraphe, terminer la première ligne par une barre oblique inversée <code className="not-prose">\\</code>.

Question 4 : le modèle ne produit que du texte ; le Markdown lui permet d'indiquer titres, listes et gras avec de simples caractères, que l'application affiche ensuite mis en forme. Une réponse structurée se lit plus vite.

**Exercice 8.** La réponse contient en général un titre, du gras et une liste : l'IA reprend souvent la forme du prompt qui lui est envoyé.

**Barème indicatif de la production finale (sur 20).** Structure (titres, parties, sous-partie) : 4. Éléments demandés présents et corrects dans le rendu : 8, soit 1 par élément de la liste. Contenu exact et rédigé avec ses mots : 5. Sources présentes et cliquables : 2. Longueur respectée : 1.
</Correction>
