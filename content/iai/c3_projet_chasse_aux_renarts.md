---
title: "Projet : la Chasse aux Ren'Arts"
description: "Le projet de site web de la SNT, rattaché au chapitre 3 par quatre consignes : formats et poids, prévision du code, hébergement, HTTPS."
level: iai
chapter: "3 · Le voyage d'une donnée"
icon: "flame"
prerequisites: []
audience: apercu
---

# <Renard /> Projet : la Chasse aux Ren'Arts

Le projet consiste à créer la page web d'un tableau « renardifié » : remplir une maquette HTML, retirer les bordures de repérage, puis choisir le fond, la couleur du texte et la police. Son déroulé ne change pas : il se suit sur la page du projet.

**[Ouvrir le projet Chasse aux Ren'Arts](/cours/snt/Projet_Chasse_aux_ren_arts)**

## Le lien avec le chapitre

Le HTML et le CSS ne sont pas au programme, mais le projet sert de terrain à plusieurs notions qui le sont :

- **lire et modifier du code** en prévoyant l'effet d'une modification (chapitre 4) ;
- **formats ouverts** et fichiers en texte brut (chapitre 2) ;
- **poids et compression** des images (chapitre 1) ;
- **hébergement**, copies et trajet d'une page jusqu'au navigateur d'un visiteur (ce chapitre).

Quatre consignes courtes s'ajoutent au projet. Les réponses sont rendues avec l'archive du site.

## Consigne 1 : la carte d'identité du site

Avant de rendre l'archive, remplir la carte d'identité du site.

| Fichier | Format | Ouvert ou non ? | Poids avant compression | Poids après compression |
|---|---|---|---|---|
| `index.html` | | | | |
| `style.css` | | | | |
| `images/…` | | | | |
| **Total du dossier** | | | | |

1. Ouvrir `index.html` et `style.css` dans un simple éditeur de texte. Que montre ce test sur leur format ?
2. Relever le poids de chaque image (clic droit, **Propriétés**). Laquelle pèse le plus ? Quelle part du poids total représentent les images ?
3. Réduire l'image la plus lourde (dimensions ou qualité JPEG), noter son nouveau poids et vérifier à l'écran que la perte de qualité reste acceptable.
4. Combien de temps faut-il pour télécharger le site entier avec un débit de 10 Mbit/s, avant et après compression ?

## Consigne 2 : prévoir avant de recharger

À chaque modification du CSS (étapes 2 et 3 du projet), **écrire d'abord** ce qui va changer à l'écran, puis enregistrer, recharger la page et comparer.

| Modification faite | Effet prévu | Effet observé | Prévision juste ? |
|---|---|---|---|
| | | | |

Au moins cinq lignes. Quand la prévision est fausse, expliquer en une phrase ce qui avait été mal compris.

## Consigne 3 : où vit le site ?

Une fois le site rendu, puis publié dans la [galerie des éditions](/projets/chasse-aux-renards), répondre :

1. Sur quelles machines le site existe-t-il maintenant ? Lister toutes les copies : ordinateur, clé USB, archive déposée sur l'espace de vie scolaire, serveur de la galerie, navigateur de chaque visiteur…
2. Classer ces copies : copie de **transit**, **réplication**, **sauvegarde**, ou copie faite par une personne.
3. À l'aide des [mentions légales](/mentions-legales) de ce site, indiquer quelle organisation héberge la galerie, dans quel pays, et quel droit s'applique donc aux pages publiées.
4. Si le dossier du site est supprimé de l'ordinateur qui a servi à le créer, le site disparaît-il ? Quelles copies restent ?
5. Dessiner le trajet d'une page du site jusqu'au navigateur d'un visiteur : DNS, routeurs, serveur, centre de données.

## Consigne 4 : que protège le cadenas ?

L'adresse de la galerie commence par `https://`. Le simulateur montre ce qu'un intermédiaire placé sur le chemin (sur le même Wi-Fi, par exemple) peut lire, avec et sans chiffrement.

<HttpsSimulator />

1. Sans le S de HTTPS, qu'un intermédiaire peut-il lire ? Et avec ?
2. Le cadenas empêche-t-il le serveur de la galerie de garder une copie de la page ? Empêche-t-il un visiteur de faire une capture d'écran ?
3. En une phrase : contre quoi HTTPS protège-t-il, et contre quoi ne protège-t-il pas ?

<ReflectionInput label="Réponses aux consignes 3 et 4" rows="8" />
