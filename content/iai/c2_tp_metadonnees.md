---
title: "TP : enquête sur les métadonnées d'une photo"
description: "Retrouver où, quand et avec quel appareil des photos ont été prises, à partir de leurs seules métadonnées, puis les effacer."
level: iai
chapter: "2 · Fichiers et tables"
icon: "camera"
prerequisites: []
audience: apercu
---

# TP : enquête sur les métadonnées d'une photo

Une photo ne contient pas seulement une grille de pixels. L'appareil qui l'a prise y a écrit des **métadonnées** au format **EXIF** : date et heure, marque et modèle, réglages, et parfois les coordonnées GPS du lieu. Ces informations voyagent avec le fichier quand il est copié ou envoyé.

Ce TP part de trois photos réelles. Le but est de retrouver, sans regarder les images, ce qu'elles révèlent sur leur prise de vue.

## 1. Lire les métadonnées

Télécharger les trois photos (clic droit sur le lien, « Enregistrer le lien sous ») :

- [Photo A : japan-katsura-river.jpg](/content/1/japan-katsura-river.jpg)
- [Photo B : Nikon_COOLPIX_P1.jpg](/content/1/Nikon_COOLPIX_P1.jpg)
- [Photo C : IMG_0716.jpeg](/content/1/IMG_0716.jpeg)

Pour afficher les métadonnées :

- **Windows** : clic droit sur le fichier, **Propriétés**, onglet **Détails**.
- **macOS** : ouvrir la photo dans Aperçu, menu **Outils**, **Afficher l'inspecteur**, onglet EXIF (et GPS s'il existe).
- **Linux** : clic droit, **Propriétés**, onglet **Image** ; ou la commande `exiftool photo.jpg`.

> **Attention**
> Des sites proposent de lire les métadonnées en ligne. Déposer une photo sur un tel site en envoie une copie, avec toutes ses métadonnées, sur un serveur inconnu. Les outils de l'ordinateur suffisent.

Repérer d'abord deux dates différentes dans les propriétés de la photo A : la **date de modification** du fichier, gérée par le système, et la **date de prise de vue**, écrite dans le fichier par l'appareil.

<Quiz question="La date de modification affichée par le système pour la photo A est celle d'aujourd'hui. Pourquoi ?" options={["L'appareil photo s'est trompé de date", "Le téléchargement a créé une nouvelle copie du fichier sur l'ordinateur : c'est la date de cette copie", "Les métadonnées EXIF ont été effacées", "La photo a été prise aujourd'hui"]} answer={1} explanation="La date de modification est une métadonnée du système : elle change à chaque copie. La date de prise de vue, écrite dans le fichier, ne change pas." />

## 2. Enquête sur la photo A

Relever, dans les métadonnées de la photo A : la date et l'heure de la prise de vue, la marque et le modèle de l'appareil, la taille du fichier, les dimensions de l'image, la latitude et la longitude.

<ReflectionInput label="Relevé de la photo A" placeholder="Date, heure, appareil, taille, dimensions, latitude, longitude…" rows={5} />

### Placer la photo sur une carte

Les coordonnées GPS sont données en **degrés, minutes, secondes** : 35 ; 0 ; 51,7572 signifie 35 degrés, 0 minute et 51,7572 secondes. Une carte attend des **degrés décimaux**. Une minute vaut 1/60 de degré et une seconde 1/3 600 de degré :

```text
degrés décimaux = degrés + minutes / 60 + secondes / 3600
```

1. Calculer la latitude et la longitude en degrés décimaux (quatre chiffres après la virgule suffisent).
2. Les taper dans la barre de recherche de [OpenStreetMap](https://www.openstreetmap.org), sous la forme `latitude, longitude` avec des points : par exemple `48.5818, 7.7509`.

<Quiz question="Dans quelle ville la photo A a-t-elle été prise ?" options={["Tokyo", "Osaka", "Kyoto", "Séoul"]} answer={2} explanation="35,0144 N et 135,6690 E tombent dans le quartier d'Arashiyama, à l'ouest de Kyoto, au bord de la rivière Katsura : le nom du fichier le laissait deviner." />

### Deux indices de plus

Les métadonnées GPS contiennent aussi une **heure GPS**, toujours donnée en temps universel (l'heure de Greenwich) : 07:13:15 pour cette photo.

<Quiz question="La photo A a été prise à 16:13 heure locale, et l'heure GPS indique 07:13. Que peut-on en déduire ?" options={["L'horloge du téléphone était déréglée", "Le lieu de la prise de vue a 9 heures d'avance sur le temps universel, ce qui correspond au Japon", "La photo a été prise de nuit", "La photo a été envoyée 9 heures après avoir été prise"]} answer={1} explanation="16 h − 7 h = 9 h : le fuseau horaire du Japon est le temps universel + 9 heures. Deux métadonnées indépendantes confirment le lieu." />

Comparer ensuite les **dimensions de l'image** (affichées par le système, 1 600 × 1 200 pixels) et les dimensions enregistrées dans les données EXIF par l'appareil (4 608 × 3 456 pixels).

<ReflectionInput label="Que s'est-il passé entre la prise de vue et la mise en ligne de cette photo ?" rows={3} />

## 3. Enquête sur la photo B

La photo B ne contient pas de coordonnées GPS. Ses métadonnées racontent pourtant une histoire.

Relever : la date de prise de vue, le modèle de l'appareil, le **programme** (ou logiciel) indiqué, la taille du fichier et les dimensions de l'image.

<Quiz question="La photo B a été prise le 7 mars 2008, avec un appareil Nikon. Le champ « Programme » indique GIMP 2.4.5 et une date de modification au 31 juillet 2008. Que montrent ces métadonnées ?" options={["Que la photo est un faux", "Que la photo a été ouverte et modifiée dans un logiciel de retouche, près de cinq mois après la prise de vue", "Que l'appareil Nikon fonctionne avec GIMP", "Rien : ces champs sont remplis au hasard"]} answer={1} explanation="Le logiciel qui enregistre le fichier écrit son nom et la date. L'image ne mesure plus que 100 × 75 pixels pour 7 ko : elle a été fortement réduite lors de cette retouche." />

## 4. Enquête sur la photo C

La photo C a été prise avec un téléphone, sans localisation.

<ReflectionInput label="Ce que révèle la photo C malgré l'absence de GPS" placeholder="Modèle du téléphone, version du système, date, heure, décalage horaire, réglages (sensibilité ISO, flash)…" rows={4} />

Comparer enfin la taille des trois fichiers. La photo C pèse près de 3 Mo, la photo A environ 856 ko, la photo B 7 ko : plus une image a de pixels, plus son fichier est lourd, à compression comparable.

## 5. Les métadonnées d'un document

Les photos ne sont pas les seuls fichiers concernés.

1. Créer un document de quelques lignes dans un traitement de texte, l'enregistrer, le fermer, puis le rouvrir et ajouter une phrase.
2. Afficher ses propriétés depuis l'application : dans LibreOffice Writer, **Fichier**, **Propriétés**, onglets **Général** et **Description** ; dans Word, **Fichier**, **Informations**.
3. Relever l'auteur, la date de création, la date de modification, la durée totale d'édition et le nombre de modifications enregistrées.

<ReflectionInput label="Métadonnées du document" placeholder="Auteur, création, modification, durée d'édition…" rows={4} />

Un document envoyé à quelqu'un emporte ces informations : nom du compte qui l'a créé, temps passé à l'écrire, parfois le nom de la personne qui l'a modifié en dernier.

## 6. Défi : effacer les métadonnées

Produire une copie de la photo A **sans** ses coordonnées GPS, puis vérifier le résultat dans les propriétés de la copie.

<Indices>
<Indice>

Sous Windows, l'onglet **Détails** des propriétés contient en bas un lien **Supprimer les propriétés et les informations personnelles**. L'option **Créer une copie en supprimant toutes les propriétés possibles** laisse l'original intact.

</Indice>
<Indice>

Une capture d'écran de la photo affichée produit un nouveau fichier : il porte les métadonnées de la capture (date, logiciel), pas celles de l'appareil d'origine. La qualité baisse, en revanche.

</Indice>
<Indice>

Pour ne plus produire de photos localisées, il suffit de désactiver la localisation dans les réglages de l'application appareil photo du téléphone. Pour les documents, LibreOffice propose **Outils**, **Options**, **Sécurité**, **Options**, « Supprimer les informations personnelles lors de l'enregistrement ».

</Indice>
</Indices>

## Bilan

<ReflectionInput label="Avant de publier une photo prise chez soi, quelles vérifications faire, et pourquoi ?" rows={4} />

> **À retenir**
> Les métadonnées d'un fichier sont des données sur ce fichier. Certaines sont gérées par le système (nom, taille, date de modification) ; d'autres sont écrites dans le fichier par l'appareil ou l'application (EXIF d'une photo, auteur d'un document) et le suivent partout. Elles peuvent révéler un lieu, une date, un appareil ou une identité : les vérifier, et les effacer si besoin, avant de partager.
