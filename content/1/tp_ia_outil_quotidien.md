---
title: "TP : Créer son outil du quotidien avec une IA"
description: "Écrire dans Plume les prompts qui font construire, version après version, un petit outil pour organiser son quotidien : liste de tâches, planning de révisions, minuteur…"
level: seconde
chapter: "Intelligence artificielle"
icon: "wrench"
prerequisites:
  - Cours_IA_prompting
  - tp_ia_markdown_plume
audience: public
groupe: ia-prompting
groupeTitre: "Prompter une IA"
---

# Créer son outil du quotidien avec une IA

Une IA générative n'écrit pas seulement des textes et des images : elle écrit aussi des programmes. À partir d'une description en français, elle peut produire une petite application complète, qui s'ouvre dans un navigateur. Il n'est pas nécessaire de savoir programmer pour l'obtenir. Il faut en revanche savoir **ce que l'on veut**, le **décrire précisément**, puis **vérifier** que le résultat fait vraiment ce qui était demandé.

Dans ce TP, le rôle est celui d'un chef de projet. L'IA écrit le code ; le chef de projet décide de ce que l'outil doit faire, rédige les demandes, teste chaque version et demande les corrections. Les prompts sont écrits en Markdown dans Plume, puis envoyés à l'IA.

L'outil se construit **petit à petit**. La première version ne fait presque rien, mais elle fonctionne. Chaque prompt suivant ajoute une seule fonctionnalité, qui est testée avant de passer à la suivante. Demander tout l'outil d'un coup donne un code long, difficile à vérifier, où une erreur est difficile à retrouver.

> **Définition**
> Le **cahier des charges** est le document qui décrit ce qu'un outil doit faire, pour qui et sous quelles contraintes, avant qu'il ne soit fabriqué.

## Objectifs

- Rédiger un cahier des charges et un prompt structuré pour faire créer un outil par une IA.
- Construire un outil version après version : une fonctionnalité de plus à chaque prompt.
- Écrire des prompts de modification précis, avec ce qui est observé et ce qui est attendu.
- Tester un programme produit par une IA au lieu de croire ce qu'elle annonce.
- Garder une trace de chaque version dans un journal de bord.

## Matériel

- **Plume**, pour écrire les prompts, le cahier des charges et le journal de bord. Plume se télécharge sur la page [Applications](/applications#plume).
- Une **IA générative** parmi celles indiquées en classe.
- Un **navigateur** (Firefox, Chrome, Edge…), pour ouvrir et tester l'outil.
- Un **éditeur de texte simple** : le Bloc-notes sous Windows, l'Éditeur de texte sous Linux. Il sert à enregistrer le code produit par l'IA dans un fichier `.html`.

Créer un dossier `TP-Outil` dans son espace personnel : tous les fichiers du TP y seront enregistrés.

## Le trajet d'un outil, du prompt au navigateur

L'IA répond avec un **fichier HTML**, une page web qui contient trois langages : le HTML pour le contenu (titres, champs, boutons), le CSS pour l'apparence (couleurs, tailles, disposition) et le JavaScript pour les actions (ajouter, supprimer, calculer, enregistrer).

1. Écrire le prompt dans Plume et l'enregistrer.
2. Le copier entièrement (Ctrl+A puis Ctrl+C dans la partie Écriture), puis le coller dans l'IA.
3. Dans la réponse, copier le code avec le bouton « Copier » du bloc de code.
4. Le coller dans l'éditeur de texte, puis l'enregistrer dans `TP-Outil` sous un nom qui finit par `.html`, avec le numéro de version : `taches-v1.html`, `taches-v2.html`…
5. Ouvrir ce fichier d'un double clic : il s'affiche dans le navigateur.
6. Tester, noter ce qui ne va pas, et écrire le prompt suivant.

<details>
<summary>Aide : enregistrer un fichier .html avec le Bloc-notes</summary>

Dans « Enregistrer sous », choisir « Type : Tous les fichiers (\*.\*) » et « Encodage : UTF-8 », puis écrire le nom avec `.html` à la fin. Sinon, le Bloc-notes ajoute `.txt` et le fichier s'ouvre comme du texte au lieu de s'afficher comme une page.

Si les accents s'affichent mal (`Ã©` au lieu de `é`), l'encodage n'est pas UTF-8, ou la ligne `<meta charset="UTF-8">` manque au début du code.

</details>

Chaque version est gardée dans son propre fichier. Si une modification casse ce qui fonctionnait, il suffit de revenir à la version précédente.

# Partie 1 : Construire une liste de tâches, pas à pas

Tout le monde construit d'abord le même outil, une liste de tâches, pour apprendre la méthode.

## Exercice 1 : Version 1, le strict minimum

La première version fait une seule chose : écrire une tâche et l'ajouter à la liste. Pas de suppression, pas d'enregistrement, pas de couleurs choisies.

1. Dans Plume, cliquer sur **Modèles**, puis « Utiliser » sur **Prompt pour une IA**. Enregistrer le document dans `TP-Outil` sous le nom `prompt-taches-v1.md`.
2. Compléter chaque partie du modèle :
   - **Rôle** : qui doit répondre ;
   - **Contexte** : à quoi servira l'outil, qui l'utilisera, et le fait que l'utilisateur ne sait pas programmer ;
   - **Tâche** : une page avec un titre, un champ de texte et un bouton « Ajouter » qui ajoute la tâche écrite à une liste, sous le champ. Rien d'autre ;
   - **Contraintes** : recopier la liste ci-dessous ;
   - **Format de la réponse** : le fichier complet dans un seul bloc de code, puis une explication de trois lignes au plus ;
   - **Exemple** : dans le bloc de code, dessiner la page attendue avec du texte, comme ci-dessous.

Les contraintes techniques, à recopier dans la partie Contraintes :

```markdown
- un seul fichier HTML, qui contient aussi le CSS et le JavaScript
- la ligne <meta charset="UTF-8"> au début, pour que les accents s'affichent
- aucune bibliothèque externe, aucune connexion à Internet
- interface en français, lisible sur un écran d'ordinateur et de téléphone
- code commenté en français
```

Un dessin de la page, pour la partie Exemple :

```text
Mes tâches

[ Nouvelle tâche ............ ]  [ Ajouter ]

- Réviser le contrôle de maths
- Rendre le livre au CDI
```

3. Envoyer le prompt à l'IA. Enregistrer le code reçu sous le nom `taches-v1.html`, puis l'ouvrir.
4. Tester : ajouter trois tâches, cliquer sur « Ajouter » avec le champ vide, puis recharger la page (F5). Noter ce qui se passe.
5. Ouvrir `taches-v1.html` avec l'éditeur de texte. Retrouver les trois langages : entre quelles balises se trouve le CSS ? Et le JavaScript ?
6. Choisir deux des contraintes techniques et expliquer, pour chacune, ce qui se passerait sans elle.

## Exercice 2 : Version 2, supprimer une tâche

Pour la suite, la conversation continue avec la même IA : elle connaît déjà l'outil, il est inutile de recoller le code. Un prompt de modification est donc plus court que le premier. Il contient quatre parties :

| Partie | Ce qu'elle dit |
|--------|----------------|
| **Problème constaté** | Ce que l'on observe en utilisant l'outil |
| **Modification demandée** | Ce que l'on veut voir à la place, de façon vérifiable |
| **À ne pas changer** | Ce qui fonctionne et doit rester tel quel |
| **Réponse attendue** | Le fichier complet, dans un seul bloc de code |

Demander le fichier **complet**, et pas seulement les lignes modifiées : il suffit alors de tout remplacer, sans chercher où coller chaque morceau.

1. Dans Plume, cliquer sur **Nouveau** et enregistrer le document sous le nom `journal-taches.md`. C'est le **journal de bord** : chaque version y a sa partie, avec le prompt envoyé et les tests.
2. Recopier ce début de journal et le compléter.

````markdown
# Journal de bord : liste de tâches

## Version 2 : supprimer une tâche

### Prompt envoyé

**Problème constaté :** une tâche ajoutée par erreur ne peut pas être enlevée.

**Modification demandée :** …

**À ne pas changer :** …

**Réponse attendue :** le fichier complet, dans un seul bloc de code.

### Test

| Action | Résultat attendu | Résultat obtenu | Réussi |
| --- | --- | --- | --- |
| Supprimer la deuxième tâche d'une liste de trois | | | |
| Ajouter une tâche après une suppression | | | |
````

3. Remplir la colonne « Résultat attendu » **avant** d'envoyer le prompt.
4. Copier le prompt dans l'IA, enregistrer le code reçu sous le nom `taches-v2.html`, faire les tests et remplir les deux dernières colonnes.

## Exercice 3 : Version 3, garder les tâches

Les tâches disparaissent quand la page est rechargée ou fermée : l'outil est inutilisable au quotidien.

1. Dans le journal, ajouter une partie `## Version 3 : garder les tâches`. Écrire le prompt qui demande d'enregistrer les tâches dans le navigateur, pour les retrouver à chaque ouverture.
2. Écrire les tests : recharger la page, fermer le navigateur puis rouvrir le fichier, supprimer une tâche puis recharger.
3. Ajouter aussi les tests de la version 2. Une modification casse parfois ce qui marchait avant : refaire les anciens tests le vérifie.
4. Envoyer le prompt, enregistrer `taches-v3.html` et faire tous les tests.
5. Demander à l'IA : « Explique en cinq lignes au plus, pour un élève qui ne programme pas, où et comment l'outil enregistre les tâches. » Résumer sa réponse en une phrase dans le journal.
6. Les tâches sont-elles envoyées sur Internet ? Une autre personne qui utilise le même ordinateur et le même navigateur peut-elle les voir ?

## Exercice 4 : Petit à petit, ou tout d'un coup ?

Voici deux prompts envoyés pour améliorer la liste de tâches.

> **Prompt A** : Améliore l'outil : ajoute des cases à cocher, des priorités, des dates limites, un compteur, un mode sombre, des catégories et un bouton pour tout effacer. Rends-le aussi plus beau.

> **Prompt B** : Quand je clique sur une tâche, rien ne se passe. Je voudrais une case à cocher devant chaque tâche : une fois cochée, la tâche est barrée et grisée, et elle reste cochée quand je recharge la page. Ne change rien d'autre. Renvoie le fichier complet dans un seul bloc de code.

1. Après le prompt A, une tâche ne s'enregistre plus. Quelle modification en est la cause ? Pourquoi est-ce difficile à savoir ?
2. Combien de tests faudrait-il faire pour vérifier le prompt A ? Et le prompt B ?
3. Avec le prompt A, comment savoir si l'outil est « plus beau » comme voulu ?
4. Dans le prompt B, retrouver les quatre parties d'un prompt de modification.

## Exercice 5 : Versions 4, 5 et 6

Faire trois nouvelles versions de la liste de tâches, chacune avec **une seule** fonctionnalité, choisie dans la liste ci-dessous ou inventée. Pour chaque version : écrire le prompt et les tests dans le journal, envoyer le prompt, enregistrer `taches-v4.html`, `taches-v5.html`…, puis faire les nouveaux tests et les anciens.

- cocher une tâche terminée (prompt B) ;
- refuser une tâche vide ;
- afficher en haut le nombre de tâches qui restent ;
- donner une priorité à chaque tâche (haute, moyenne, basse), avec une couleur pour chacune ;
- ajouter une date limite, et afficher en rouge les tâches en retard ;
- un bouton « Effacer les tâches terminées ».

<details>
<summary>Aide : quand une version ne fonctionne pas</summary>

Écrire un prompt de correction avec ce qui a été fait, ce qui se passe et ce qui était attendu : « J'ai ajouté une tâche avec une date passée. Elle s'affiche en noir. J'attendais qu'elle s'affiche en rouge. » Décrire ce que l'on voit, pas ce que l'on suppose : « le compteur affiche 0 » plutôt que « le compteur est cassé ».

Si la page reste blanche ou qu'un bouton ne réagit pas, appuyer sur F12 et ouvrir l'onglet **Console** : un message en rouge explique souvent l'erreur. Le copier dans le prompt, dans un bloc de code.

Si l'IA tourne en rond après deux corrections, revenir à la dernière version qui fonctionnait et reformuler la demande, ou la découper en étapes plus petites.

</details>

## Exercice 6 : Modifier sans l'IA

Un petit changement ne mérite pas toujours un prompt.

1. Ouvrir la dernière version de la liste de tâches avec l'éditeur de texte.
2. Chercher le titre de la page (Ctrl+F) et le remplacer par un titre personnel.
3. Dans la partie CSS, trouver la couleur d'un élément, écrite sous la forme `#` suivi de six chiffres ou lettres, et la remplacer par `#1d4ed8`. Enregistrer, puis recharger la page dans le navigateur. Quel élément a changé de couleur ?
4. Dans quels cas est-il plus rapide de modifier le code soi-même que d'écrire un prompt ?

# Partie 2 : Construire son propre outil

## Exercice 7 : Choisir un besoin

Choisir un outil qui simplifierait une tâche de son quotidien. Les étoiles indiquent la difficulté.

| Outil | À quoi il sert | Difficulté |
|-------|----------------|------------|
| **Minuteur de travail** | Alterner 25 minutes de travail et 5 minutes de pause, avec un son et le nombre de cycles faits | ★ |
| **Cahier de textes** | Noter les devoirs par matière et par date, les trier, voir en rouge ceux pour le lendemain | ★★ |
| **Planning de révisions** | Lister les contrôles à venir, afficher le nombre de jours restants, cocher les chapitres révisés | ★★ |
| **Calculateur de moyenne** | Saisir des notes avec leurs coefficients, obtenir la moyenne par matière et la moyenne générale | ★★ |
| **Liste de courses avec budget** | Articles, quantités et prix, total qui se met à jour, alerte quand le budget est dépassé | ★★ |
| **Suivi d'habitudes** | Cocher chaque jour une habitude (lire, boire de l'eau, faire du sport) et voir la série de jours réussis | ★★ |
| **Argent de poche** | Noter les entrées et les dépenses par catégorie, afficher le solde et la plus grosse dépense | ★★★ |
| **Tâches de la maison** | Répartir des tâches entre plusieurs personnes, avec une rotation chaque semaine | ★★★ |

Un autre outil est possible, après accord du professeur. Il doit tenir dans une seule page, sans compte ni connexion à Internet.

## Exercice 8 : Le cahier des charges

Dans Plume, cliquer sur **Nouveau** et enregistrer le document dans `TP-Outil` sous le nom `cahier-des-charges.md`. Le rédiger avec les parties suivantes.

| Partie | Ce qu'elle contient |
|--------|---------------------|
| `# Nom de l'outil` | Un nom court, puis une phrase qui dit à quoi il sert |
| `## Le problème` | La situation du quotidien qui pose problème aujourd'hui, en deux ou trois phrases |
| `## Fonctionnalités, dans l'ordre de construction` | Une liste de tâches `- [ ]`, de la plus simple à la plus avancée |
| `## Données à retenir` | Ce que l'outil doit garder d'une ouverture à l'autre |
| `## Apparence` | La disposition de la page (ce qui est en haut, au milieu, en bas), les couleurs, le style |

La liste des fonctionnalités est le plan de construction : une ligne, une version. La première est le strict minimum qui rend l'outil utilisable, comme ajouter une tâche à la liste dans la partie 1. Chaque fonctionnalité doit pouvoir être testée seule.

Voici le début du cahier des charges de la liste de tâches de la partie 1.

```markdown
# Mes tâches

Une liste pour ne rien oublier de ce qu'il reste à faire.

## Le problème

Les choses à faire sont notées sur des bouts de papier, ou pas notées du tout.
Certaines sont oubliées, et il est difficile de voir ce qui est urgent.

## Fonctionnalités, dans l'ordre de construction

- [x] écrire une tâche et l'ajouter à la liste
- [x] supprimer une tâche
- [x] garder les tâches après la fermeture de la page
- [ ] cocher une tâche terminée
- [ ] donner une priorité à chaque tâche
```

Les cases à cocher servent de tableau de bord : à chaque version qui fonctionne, cocher la fonctionnalité ajoutée.

Aucune donnée personnelle dans le cahier des charges ni dans les prompts : pour un outil qui utilise des noms, écrire « Personne 1 », « Personne 2 » ou des prénoms inventés.

## Exercice 9 : La version 1

1. Dans Plume, ouvrir le modèle **Prompt pour une IA** et l'enregistrer sous le nom `prompt-v1.md`.
2. Le compléter comme à l'exercice 1. La tâche ne demande que la **première fonctionnalité** du cahier des charges, et la partie Exemple dessine la page attendue.
3. Ajouter à la fin du prompt : « Avant d'écrire le code, pose-moi les questions dont tu as besoin. » Envoyer le prompt, répondre aux questions de l'IA, puis enregistrer le code reçu sous le nom `outil-v1.html`.
4. Dans le cahier des charges, préciser ce qui manquait d'après les questions posées par l'IA : ce qu'elle a demandé, c'est ce qui n'était pas assez précis.
5. Dans Plume, créer `journal.md`, le journal de bord de son outil, sur le modèle de celui de la partie 1. Dans la partie « Version 1 », écrire les tests et les faire.

## Exercice 10 : Une fonctionnalité par version

Ajouter les fonctionnalités du cahier des charges **une par une, dans l'ordre**. Pour chaque version, dans le journal :

1. écrire le prompt de modification, avec ses quatre parties ;
2. écrire les tests de la nouvelle fonctionnalité, avec le résultat attendu, **avant** d'envoyer le prompt ;
3. envoyer le prompt et enregistrer `outil-v2.html`, `outil-v3.html`… ;
4. faire les nouveaux tests **et** les anciens ;
5. si tout est réussi, cocher la fonctionnalité dans le cahier des charges et passer à la suivante. Sinon, écrire un prompt de correction, qui donne une nouvelle version.

Au moins deux tests de tout l'outil portent sur des **cas limites**, où l'utilisateur fait quelque chose d'inattendu.

| Cas limite | Exemple |
|------------|---------|
| Champ vide | Cliquer sur « Ajouter » sans rien écrire |
| Valeur impossible | Une note de 25 sur 20, un prix négatif, une date passée |
| Texte très long | Une tâche de trois lignes : la mise en page tient-elle ? |
| Écran étroit | Réduire la fenêtre du navigateur à la largeur d'un téléphone |
| Beaucoup de données | Ajouter vingt éléments |

L'IA annonce souvent que tout fonctionne. Seul un test le prouve.

Une fois toutes les fonctionnalités construites, une dernière version peut améliorer l'apparence ou la facilité d'utilisation.

<details>
<summary>Aide : décrire une modification d'apparence</summary>

Reprendre la méthode du cours pour décrire une image : nommer la position, la taille, la couleur, le style. « Le bouton Ajouter est collé au champ. Je voudrais un espace entre les deux, un bouton orange aux coins arrondis, et le texte en blanc. »

</details>

# Partie 3 : Rendre et prendre du recul

## Bilan

À la fin de `journal.md`, ajouter une partie `## Bilan` qui répond aux questions suivantes.

1. Quel prompt a donné le meilleur résultat ? Lequel a donné le moins bon ? Expliquer la différence.
2. Une nouvelle version a-t-elle cassé une fonctionnalité qui marchait ? Comment cela a-t-il été repéré, puis corrigé ?
3. L'IA a-t-elle annoncé une modification qui ne fonctionnait pas, ou modifié quelque chose qui n'était pas demandé ? Décrire ce qui s'est passé.
4. Qui est l'auteur de cet outil ? Dire ce qui vient de l'IA et ce qui vient de soi.
5. Où sont enregistrées les données de l'outil ? Qu'est-ce qui, au contraire, a été envoyé à l'entreprise qui fait fonctionner l'IA ?
6. Que faudrait-il ajouter pour retrouver ses données à la fois sur son téléphone et sur l'ordinateur ? Pourquoi une IA ne peut-elle pas le faire avec un seul fichier HTML ?

## Rendre le travail

1. Dans le cahier des charges, vérifier que les fonctionnalités terminées sont cochées.
2. Dans Plume, exporter `journal.md` en page web avec **Exporter**.
3. Déposer à l'endroit indiqué en classe : `journal-taches.md`, `cahier-des-charges.md`, `prompt-v1.md`, `journal.md`, `journal.html` et la dernière version de son outil.

## Grille d'auto-vérification

| Critère | Comment le vérifier | Fait |
|---------|---------------------|------|
| **Un cahier des charges complet** | Les cinq parties sont présentes, avec les fonctionnalités en liste de tâches, dans l'ordre de construction | |
| **Une version 1 minimale** | `prompt-v1.md` suit le modèle et ne demande que la première fonctionnalité | |
| **Une fonctionnalité par version** | Chaque prompt de modification ajoute ou corrige une seule chose | |
| **Un prompt par version** | Chaque version a sa partie dans le journal, avec le prompt envoyé en entier | |
| **Des tests écrits à l'avance** | Chaque version a un tableau de test, avec le résultat attendu et le résultat obtenu | |
| **Les anciens tests refaits** | Chaque tableau reprend les tests des versions précédentes | |
| **Des cas limites** | Au moins deux tests où l'utilisateur fait quelque chose d'inattendu | |
| **Un outil qui fonctionne** | La dernière version fait tout ce qui est coché dans le cahier des charges | |
| **Aucune donnée personnelle** | Ni nom réel, ni adresse, ni numéro dans les prompts | |
| **Un bilan honnête** | Les six questions ont une réponse, y compris sur ce qui n'a pas marché | |

<Correction>
**Exercice 1.** Exemple de prompt pour la version 1 :

````markdown
# Rôle

Développeur web qui explique simplement.

# Contexte

Un élève de seconde veut une liste de tâches pour organiser son travail.
Il ne sait pas programmer : il copiera le code dans un fichier et l'ouvrira dans son navigateur.

# Tâche

Créer une page avec un titre, un champ de texte et un bouton « Ajouter ».
Un clic sur le bouton ajoute la tâche écrite à une liste, sous le champ. Rien d'autre.

# Contraintes

- un seul fichier HTML, qui contient aussi le CSS et le JavaScript
- la ligne <meta charset="UTF-8"> au début, pour que les accents s'affichent
- aucune bibliothèque externe, aucune connexion à Internet
- interface en français, lisible sur un écran d'ordinateur et de téléphone
- code commenté en français

# Format de la réponse

Le fichier complet dans un seul bloc de code, puis trois lignes au plus pour expliquer comment l'utiliser.

# Exemple

```text
Mes tâches

[ Nouvelle tâche ............ ]  [ Ajouter ]

- Réviser le contrôle de maths
- Rendre le livre au CDI
```
````

Tests : les tâches s'ajoutent ; selon l'IA, une tâche vide est ajoutée ou refusée ; au rechargement, toutes les tâches disparaissent. Le CSS est entre `<style>` et `</style>`, le JavaScript entre `<script>` et `</script>`.

Contraintes : sans fichier unique, plusieurs fichiers à créer et à relier, source d'erreurs ; sans `meta charset`, des accents illisibles ; avec une bibliothèque externe, l'outil ne marche plus sans Internet, ou plus du tout si le lien change ; sans commentaires en français, le code est plus difficile à modifier soi-même.

**Exercice 2.** Modification demandée : un bouton « Supprimer » à droite de chaque tâche, qui l'enlève de la liste. À ne pas changer : l'ajout de tâches et l'apparence de la page. Résultats attendus : la deuxième tâche disparaît, les deux autres restent dans l'ordre ; la nouvelle tâche s'ajoute à la fin.

**Exercice 3.** L'IA utilise en général `localStorage` : les tâches sont enregistrées à chaque ajout ou suppression, et relues à l'ouverture de la page. Elles restent dans le navigateur de cet ordinateur et ne sont pas envoyées sur Internet. Une autre personne qui utilise le même navigateur sur le même ordinateur, avec la même session, les voit ; un autre navigateur ou un autre ordinateur ne les voit pas.

**Exercice 4.** Avec le prompt A, sept changements arrivent en même temps : impossible de savoir lequel a cassé l'enregistrement sans tout relire ou tout retester, et l'IA a pu réécrire une grande partie du code. Il faudrait au moins un test par fonctionnalité, soit sept ou plus, et refaire tous les anciens ; pour le prompt B, deux tests (cocher, recharger) plus les anciens. « Plus beau » n'est pas vérifiable : l'IA choisit seule. Parties du prompt B : problème constaté, « quand je clique sur une tâche, rien ne se passe » ; modification demandée, « une case à cocher… elle reste cochée » ; à ne pas changer, « ne change rien d'autre » ; réponse attendue, « renvoie le fichier complet ».

**Exercice 6.** Modifier soi-même est plus rapide pour un texte, une couleur, une taille : le changement est connu et ne touche qu'une ligne. Un prompt est utile quand il faut ajouter un comportement.

**Bilan, question 6.** Il faudrait un serveur qui garde les données en ligne, et un compte pour savoir à qui elles appartiennent. Un fichier HTML ouvert sur un ordinateur n'enregistre que dans le navigateur de cet ordinateur.

**Barème indicatif (sur 20).** Partie 1, exercices 1 à 6 : 6. Cahier des charges avec des fonctionnalités ordonnées : 3. Version 1 minimale et prompt structuré : 2. Prompts de modification, une fonctionnalité par version : 3. Tests écrits à l'avance, anciens tests refaits, cas limites : 3. Outil final conforme au cahier des charges : 1. Bilan : 2.
</Correction>
