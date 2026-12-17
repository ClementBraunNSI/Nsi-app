---
title: "TP : un même texte, plusieurs formats"
description: "Enregistrer un même texte dans six formats, comparer tailles, applications et possibilités de modification, puis ouvrir un .docx comme une archive."
level: iai
chapter: "2 · Fichiers et tables"
icon: "file-text"
prerequisites: []
audience: apercu
---

# TP : un même texte, plusieurs formats

Le compte rendu du questionnaire « La classe en chiffres » doit être envoyé à plusieurs personnes : une collègue qui utilise Word, un parent qui ne lit que sur téléphone, le site du lycée, et les archives de la classe. Le même texte peut être enregistré dans de nombreux formats. Ce TP compare ce que chacun conserve, ce qu'il pèse et qui peut l'ouvrir.

## 1. Afficher les extensions

Par défaut, Windows masque souvent les extensions. Pour les afficher : dans l'Explorateur de fichiers, menu **Affichage**, **Afficher**, cocher **Extensions de noms de fichiers**. Sous macOS : Finder, **Réglages**, **Avancés**, cocher **Afficher toutes les extensions**.

## 2. Enregistrer le même texte dans six formats

Copier ce texte dans un traitement de texte (LibreOffice Writer de préférence), mettre le titre en style **Titre 1** et les mots « 24 réponses » en gras :

```text
La classe en chiffres

Le questionnaire a recueilli 24 réponses anonymes.
Les élèves passent en moyenne 200 minutes par jour devant un écran
et dorment en moyenne 7,7 heures par nuit.
Huit élèves viennent en bus ; le trajet le plus long dure 55 minutes.
```

Créer un dossier `formats`, puis y enregistrer le texte :

1. au format **OpenDocument** : `compte_rendu.odt` (**Fichier**, **Enregistrer sous**) ;
2. au format **Word** : `compte_rendu.docx` (**Enregistrer sous**, type « Word 2007-365 ») ;
3. au format **PDF** : `compte_rendu.pdf` (**Fichier**, **Exporter au format PDF**) ;
4. en **texte brut** : `compte_rendu.txt` (**Enregistrer sous**, type « Texte ») ;
5. en **page web** : `compte_rendu.html` (**Enregistrer sous**, type « Document HTML ») ;
6. en **Markdown** avec Plume : `compte_rendu.md`, en écrivant `# La classe en chiffres` pour le titre et `**24 réponses**` pour le gras.

À chaque format qui ne garde pas tout, l'application prévient : noter ces avertissements.

## 3. Comparer les six fichiers

Pour chaque fichier, relever la taille exacte en octets (clic droit, **Propriétés**), puis essayer de l'ouvrir avec trois applications : le **Bloc-notes** (ou TextEdit), le **navigateur** (glisser le fichier dans une fenêtre) et le **traitement de texte**.

| Fichier | Taille (octets) | Ouvert ou propriétaire | Modifiable ou figé | S'ouvre dans… | Ce qui est perdu |
|---------|-----------------|------------------------|--------------------|---------------|------------------|
| `.odt` | | | | | |
| `.docx` | | | | | |
| `.pdf` | | | | | |
| `.txt` | | | | | |
| `.html` | | | | | |
| `.md` | | | | | |

<ReflectionInput label="Tableau complété et observations" placeholder="Le plus léger, le plus lourd, ce que perd le .txt, ce qu'affiche le navigateur…" rows={6} />

<Quiz question="Le fichier .txt a perdu le gras et le style du titre. Pourquoi ?" options={["Le Bloc-notes ne sait pas afficher le gras", "Le format texte brut ne contient que les caractères : il n'a aucune règle pour décrire une mise en forme", "Le fichier est trop petit pour contenir du gras", "Le gras a été compressé avec perte"]} answer={1} explanation="Le format décide de ce qui peut être enregistré. Le Markdown et le HTML décrivent le gras avec des caractères ordinaires (** ou une balise), le texte brut n'a rien de tel." />

## 4. Regarder à l'intérieur

Ouvrir chaque fichier dans le Bloc-notes, même ceux qui ne sont pas faits pour cela.

- Le `.txt`, le `.md` et le `.html` sont lisibles : ce sont des **formats texte**. Dans le `.html`, le texte est entouré de balises ; dans le `.md`, de dièses et d'astérisques.
- Le `.pdf` commence par `%PDF-` suivi d'un numéro de version, puis devient illisible : le contenu des pages est compressé.
- Le `.odt` et le `.docx` commencent tous deux par les lettres `PK`, puis ne sont plus qu'une suite de symboles.

`PK` est la signature des **archives ZIP** : les initiales de Phil Katz, l'auteur de ce format de compression. Un fichier `.docx` ou `.odt` est donc une archive qui contient d'autres fichiers.

## 5. Ouvrir un .docx comme une archive

1. Ajouter une image quelconque dans le document du traitement de texte, puis l'enregistrer à nouveau en `.docx`.
2. Faire une **copie** de `compte_rendu.docx` et la renommer `compte_rendu.zip`. Accepter l'avertissement sur le changement d'extension.
3. Ouvrir `compte_rendu.zip` (double-clic sous Windows et macOS) et explorer les dossiers.

On y trouve notamment :

| Élément de l'archive | Contenu |
|----------------------|---------|
| `word/document.xml` | le texte du document, entouré de balises |
| `word/styles.xml` | la description des styles (Titre 1, Normal…) |
| `word/media/` | les images insérées, dans leur format d'origine |
| `docProps/core.xml` | des métadonnées : auteur, dernier modificateur, dates de création et de modification |
| `docProps/app.xml` | d'autres métadonnées : application utilisée, nombre de mots, temps total d'édition |

4. Extraire `word/document.xml` et l'ouvrir dans le navigateur. Retrouver la phrase « Huit élèves viennent en bus » : chaque morceau de texte se trouve entre des balises `w:t`, et le gras est signalé par une balise `w:b`.
5. Ouvrir `docProps/core.xml` et relever l'auteur et les dates.

<Quiz question="Après le renommage en .zip, l'archive s'ouvre sans problème. Qu'est-ce que cela montre ?" options={["Que le renommage a converti le document en archive", "Que le format .docx est, à l'intérieur, une archive ZIP de fichiers XML : l'extension .docx indique seulement à quelle application le confier", "Que le document est endommagé", "Que Word compresse les fichiers avec perte"]} answer={1} explanation="Le renommage ne change aucune donnée. Le format .docx est défini comme une archive ZIP organisée d'une certaine façon : un logiciel de décompression sait donc la lire." />

6. Faire la même expérience avec une copie de `compte_rendu.odt`. Repérer `content.xml` (le texte), `meta.xml` (les métadonnées, dont la durée d'édition) et le dossier `Pictures/` (les images).

<ReflectionInput label="Ce que contient un .docx, ce que contient un .odt, et ce qui les distingue" rows={4} />

## 6. Bilan : choisir un format

<ReflectionInput label="Pour chaque situation, choisir un format et justifier : envoyer un CV qui ne doit pas bouger ; écrire un exposé à trois ; publier les réponses du questionnaire pour qu'elles soient réutilisées ; archiver le compte rendu pour qu'il soit lisible dans trente ans." rows={6} />

<Quiz question="Un devoir rendu au format .pages (logiciel d'Apple) ne s'ouvre pas sur les ordinateurs du lycée. Quelle explication est la bonne ?" options={["Le fichier est trop lourd", "Le format .pages est propriétaire : seul le logiciel d'Apple l'exploite pleinement, et il n'est pas installé au lycée", "Le fichier a perdu ses métadonnées", "L'extension .pages est mal écrite"]} answer={1} explanation="Un format propriétaire lie le fichier au logiciel d'une entreprise. Exporté en .odt ou en .pdf, formats ouverts, le même devoir s'ouvre partout." />

> **À retenir**
> Un même contenu peut être enregistré dans plusieurs formats. Le format décide de ce qui est conservé (mise en forme, images, métadonnées), de la taille du fichier, des applications capables de l'ouvrir et de la possibilité de le modifier. Un `.docx` ou un `.odt` est une archive ZIP qui rassemble le texte, les styles, les images et des métadonnées.
