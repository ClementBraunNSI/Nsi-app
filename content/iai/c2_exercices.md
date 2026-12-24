---
title: "Fiche d'exercices : fichiers et tables"
description: "Caractériser des fichiers et des formats, puis construire, filtrer et trier des tables, sur papier et en Python."
level: iai
chapter: "2 · Fichiers et tables"
icon: "clipboard-list"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Moyen**. Les questions écrites se rédigent directement sur le site ; les exercices Python partent d'un programme déjà écrit, chargé dans l'éditeur, à lire, exécuter, puis modifier ou compléter.
Chaque exercice propose des indices à ouvrir un par un ; pour les exercices Python, le dernier donne le pseudo-code du programme attendu.
Les noms de variables demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="iai-c2-exercices" courseTitle="Fichiers et tables">

<ExerciseSection id="iai-c2-1-1" label="1.1 [Introduction] - Fiche d'identité d'une photo" type="autre">
<Enonce>
### Fiche d'identité d'une photo

Voici les propriétés d'un fichier, affichées par l'Explorateur de Windows. Le lecteur `E:` est une clé USB.

```text
Nom :            sortie_scolaire.jpg
Type :           Fichier JPG
Emplacement :    E:\Photos\2026
Taille :         2,48 Mo (2 483 200 octets)
Créé le :        15 décembre 2026, 09:12
Modifié le :     3 octobre 2026, 14:37
Prise de vue :   3 octobre 2026, 14:37
Fabricant :      Samsung
Modèle :         Galaxy A54
Latitude :       48; 34; 54.5
Longitude :      7; 45; 3.2
```

1. Donner l'extension et le format de ce fichier.
2. Donner sa taille en kilooctets (1 ko = 1 000 octets).
3. Sur quel support de stockage se trouve-t-il ?
4. Citer deux métadonnées gérées par le système et deux métadonnées écrites dans le fichier par l'appareil.
5. Le fichier a été « créé » après avoir été « modifié ». Proposer une explication.
6. Quel risque présente la publication de cette photo telle quelle sur un site public ?

<PostIt>

- extension : la fin du nom, après le dernier point
- 1 ko = 1 000 octets, 1 Mo = 1 000 ko
- métadonnée : une donnée qui en décrit une autre (date, taille, auteur, lieu…)
- EXIF : les métadonnées qu'un appareil photo écrit dans l'image

</PostIt>

<Indices>
<Indice>

L'appareil photo écrit des métadonnées EXIF au moment de la prise de vue : fabricant, modèle, date, coordonnées.

</Indice>
<Indice>

Quand un fichier est copié sur une clé, Windows date la création de la copie au jour de la copie, mais garde la date de dernière modification du contenu.

</Indice>
</Indices>

<Correction>

1. Extension `.jpg`, format JPEG (image compressée avec perte).
2. 2 483 200 octets = 2 483,2 ko.
3. Une clé USB (lecteur `E:`).
4. Système : nom, taille, dates de création et de modification. Appareil (EXIF) : date de prise de vue, fabricant, modèle, latitude, longitude.
5. Le fichier a été copié sur la clé le 15 décembre : la copie est « créée » ce jour-là, mais son contenu n'a pas changé depuis le 3 octobre.
6. Les coordonnées GPS donnent le lieu exact de la prise de vue (ici le centre de Strasbourg) ; avec la date, elles renseignent sur les déplacements de la personne. Il faut effacer ces métadonnées avant de publier.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-1-2" label="1.2 [Introduction] - Extensions et applications" type="autre">
<Enonce>
### Extensions et applications

1. Pour chaque fichier, indiquer le type de contenu probable et une application capable de l'ouvrir.

| Fichier | Type de contenu | Une application |
|---------|-----------------|-----------------|
| `rapport.pdf` | | |
| `chanson.mp3` | | |
| `releves.csv` | | |
| `logo.png` | | |
| `jeu.py` | | |
| `index.html` | | |

2. Le fichier `devoir.odt` est renommé `devoir.mp3`, puis ouvert par un double-clic. Que se passe-t-il ? Pourquoi ?
3. Citer deux applications différentes capables d'ouvrir `releves.csv`, et dire ce que chacune affiche.

<PostIt>

- l'extension indique le format au système, qui choisit l'application à lancer
- changer l'extension ne convertit pas le contenu du fichier
- fichier texte : lisible tel quel dans un éditeur de texte

</PostIt>

<Indices>
<Indice>

L'extension sert au système à choisir l'application à lancer ; elle ne change rien aux données.

</Indice>
<Indice>

Un fichier CSV est du texte brut : un éditeur de texte l'affiche tel quel, un tableur le range en colonnes.

</Indice>
</Indices>

<Correction>

1. `rapport.pdf` : document mis en page, lecteur PDF ou navigateur. `chanson.mp3` : son compressé, lecteur multimédia. `releves.csv` : table de données, tableur ou éditeur de texte. `logo.png` : image, visionneuse, navigateur ou logiciel de dessin. `jeu.py` : programme Python, éditeur de code ou Thonny. `index.html` : page web, navigateur ou éditeur de texte.
2. Le système lance le lecteur audio, qui échoue : les données sont toujours celles d'un document OpenDocument, seule l'extension a changé.
3. Un tableur affiche les valeurs en colonnes ; un éditeur de texte (Bloc-notes) montre les lignes avec leurs séparateurs. Un programme Python peut aussi le lire.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-1-3" label="1.3 [Introduction] - Ordres de grandeur" type="autre">
<Enonce>
### Ordres de grandeur

On utilise les multiples en puissances de 10 : 1 ko = 1 000 octets, 1 Mo = 1 000 ko, 1 Go = 1 000 Mo.

1. Ranger ces fichiers du plus léger au plus lourd : une photo de téléphone (3 Mo), un SMS (140 octets), un film en haute définition (2 Go), une page de roman en texte brut (2 ko), une chanson MP3 (4 Mo).
2. Exprimer la taille de la photo en kilooctets, puis celle du film en mégaoctets.
3. Combien de photos de 3 Mo peut-on ranger, au maximum, sur une clé USB de 32 Go ? Donner un ordre de grandeur.
4. Le fichier `classe.csv` du chapitre pèse 695 octets. Combien de fichiers comme celui-ci tiendraient dans la place d'une seule photo de 3 Mo ?

<PostIt>

- 1 Mo = 1 000 ko = 1 000 000 octets
- 1 Go = 1 000 Mo
- comparer deux tailles : les écrire d'abord dans la même unité
- combien de fichiers : diviser la place disponible par la taille d'un fichier

</PostIt>

<Indices>
<Indice>

Convertir toutes les tailles dans la même unité, par exemple en kilooctets, avant de comparer.

</Indice>
<Indice>

32 Go = 32 000 Mo. Il reste à diviser par la taille d'une photo.

</Indice>
</Indices>

<Correction>

1. SMS (0,14 ko) ; page de roman (2 ko) ; photo (3 000 ko) ; chanson (4 000 ko) ; film (2 000 000 ko).
2. 3 Mo = 3 000 ko ; 2 Go = 2 000 Mo.
3. 32 000 Mo ÷ 3 Mo ≈ 10 667 : environ 10 000 photos.
4. 3 000 000 ÷ 695 ≈ 4 317 : plus de 4 000 fichiers de ce type.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-1-4" label="1.4 [Introduction] - Vocabulaire des tables" type="autre">
<Enonce>
### Vocabulaire des tables

Un fichier CSV décrit les animaux d'un refuge :

```csv
nom;espece;habitat;poids_kg;longueur_cm
Rusty;Renard roux;Forêt tempérée;6,5;58
Luna;Chouette hulotte;Forêt mixte;0,8;35
Max;Sanglier;Forêt dense;85;120
Bella;Biche;Clairière;45;95
```

1. Combien la table compte-t-elle d'enregistrements ? de descripteurs ?
2. Nommer les descripteurs.
3. Quelle est la valeur du descripteur `habitat` pour l'enregistrement de Luna ?
4. Pourquoi le séparateur est-il un point-virgule et non une virgule ?
5. Écrire la ligne à ajouter pour un écureuil nommé Noisette, de l'espèce « Écureuil roux », vivant en « Forêt de conifères », pesant 0,3 kg et mesurant 20 cm.

<PostIt>

- descripteur : le nom d'une colonne
- enregistrement : une ligne de valeurs, qui décrit un seul élément
- séparateur : le caractère placé entre deux valeurs
- dans un CSV, la première ligne donne souvent les descripteurs

</PostIt>

<Indices>
<Indice>

La première ligne donne les descripteurs ; chaque ligne suivante est un enregistrement.

</Indice>
<Indice>

Les nombres décimaux de la table s'écrivent avec une virgule.

</Indice>
</Indices>

<Correction>

1. 4 enregistrements, 5 descripteurs.
2. `nom`, `espece`, `habitat`, `poids_kg`, `longueur_cm`.
3. Forêt mixte.
4. La virgule sert déjà à écrire les nombres décimaux (6,5) : elle ne peut pas aussi séparer les valeurs.
5. `Noisette;Écureuil roux;Forêt de conifères;0,3;20`

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-2-1" label="2.1 [Facile] - Ouvert ou propriétaire ?" type="autre">
<Enonce>
### Ouvert ou propriétaire ?

1. Classer ces formats en deux colonnes, « ouvert » et « propriétaire » : `.odt`, `.pages`, `.csv`, `.psd`, `.html`, `.png`, `.txt`, `.xls`.
2. Un devoir est rendu au format `.pages`. Il ne s'ouvre pas sur les ordinateurs du lycée. Expliquer pourquoi et proposer une solution.
3. Une mairie publie la liste de ses équipements sportifs pour que chacun puisse la réutiliser. Quel format choisir, et pourquoi ?
4. Donner deux raisons de préférer un format ouvert pour archiver un document pendant trente ans.

<PostIt>

- format ouvert : sa description est publique, tout logiciel peut l'utiliser
- format propriétaire : une entreprise le contrôle
- exporter : enregistrer une copie dans un autre format

</PostIt>

<Indices>
<Indice>

Un format ouvert a une description publique : n'importe quel logiciel peut le lire et l'écrire sans autorisation.

</Indice>
<Indice>

`.pages` est le format du traitement de texte d'Apple, `.psd` celui de Photoshop (Adobe), `.xls` celui des anciennes versions d'Excel (Microsoft).

</Indice>
</Indices>

<Correction>

1. Ouverts : `.odt`, `.csv`, `.html`, `.png`, `.txt`. Propriétaires : `.pages`, `.psd`, `.xls`.
2. Le format `.pages` est propriétaire : seul le logiciel d'Apple l'exploite pleinement, et il n'est pas installé au lycée. Solution : exporter le devoir en `.odt` ou en `.pdf`.
3. Un fichier CSV : format ouvert, en texte brut, lisible par tous les tableurs et tous les langages de programmation.
4. La description du format reste publique même si le logiciel d'origine disparaît ; plusieurs logiciels savent le lire, on ne dépend pas d'une seule entreprise.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-2-2" label="2.2 [Facile] - Modifiable ou figé ?" type="autre">
<Enonce>
### Modifiable ou figé ?

Pour chaque situation, choisir un format parmi `.odt`, `.pdf`, `.png`, `.xcf` (format ouvert du logiciel GIMP, qui garde les calques) et `.csv`, puis justifier en une phrase.

1. Envoyer un CV à une entreprise : la mise en page ne doit pas bouger.
2. Écrire un exposé à trois, sur plusieurs semaines.
3. Reprendre demain une affiche commencée aujourd'hui, avec ses calques.
4. Publier l'affiche terminée sur le site du lycée.
5. Transmettre les réponses du questionnaire de la classe à une autre classe qui veut les analyser.

<PostIt>

- format modifiable : garde la structure du contenu, pour continuer le travail
- format figé : garde l'apparence finale, identique partout
- calques : les couches superposées d'une image en cours de création

</PostIt>

<Indices>
<Indice>

Un format modifiable garde la structure du contenu (paragraphes, calques, valeurs) ; un format figé garde seulement l'apparence finale.

</Indice>
</Indices>

<Correction>

1. `.pdf` : il fige la mise en page, identique sur tous les écrans et à l'impression.
2. `.odt` : format modifiable et ouvert, chacun peut le retravailler avec le logiciel de son choix.
3. `.xcf` : il conserve les calques pour continuer le travail.
4. `.png` : image aux calques fusionnés, que tous les navigateurs affichent.
5. `.csv` : format ouvert de table, que l'autre classe peut filtrer et trier dans un tableur.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-2-3" label="2.3 [Facile] - Application ou plateforme ?" type="autre">
<Enonce>
### Application ou plateforme ?

1. Pour chacun de ces logiciels, dire s'il s'agit d'une plateforme ou seulement d'une application, et justifier : un tableur installé sur l'ordinateur ; un site de vente d'objets d'occasion entre particuliers ; un service de covoiturage ; un lecteur vidéo installé ; un service de partage de vidéos ; la calculatrice du téléphone.
2. Une vidéo est déposée sur un service de partage de vidéos. Sur quel support se trouve-t-elle ensuite ? Qui contrôle ce support ?

<PostIt>

- application : un logiciel qui rend un service à son utilisateur
- plateforme : un service en ligne qui met des utilisateurs en relation
- serveur : un ordinateur qui stocke des données et les envoie à la demande

</PostIt>

<Indices>
<Indice>

Une plateforme est une application en ligne qui **met en relation** des utilisateurs.

</Indice>
</Indices>

<Correction>

1. Plateformes : le site de vente entre particuliers (vendeurs et acheteurs), le service de covoiturage (conducteurs et passagers), le service de partage de vidéos (vidéastes et spectateurs). Applications seulement : le tableur, le lecteur vidéo et la calculatrice, qui ne mettent personne en relation.
2. Une copie de la vidéo est enregistrée sur les disques des serveurs de l'entreprise qui exploite la plateforme, dans ses centres de données : c'est cette entreprise qui contrôle le support.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-2-4" label="2.4 [Facile] - Lire la table de la clé USB" type="python">
<Fichier nom="cle_usb.csv">
```csv
nom;extension;type;taille_ko;annee
expose_renards;odt;texte;48;2026
photo_classe;jpg;image;3200;2025
concert_fin_annee;mp4;vidéo;185000;2025
notes_svt;txt;texte;6;2026
releves_meteo;csv;tableau;22;2026
affiche_club;png;image;1450;2026
podcast_episode1;mp3;son;28000;2024
cv_stage;pdf;texte;310;2025
budget_sortie;ods;tableau;18;2024
tuto_montage;mp4;vidéo;96000;2024
```
</Fichier>
<Fichier nom="outils_table.py">
```python
"""Outils pour lire et manipuler une table enregistrée dans un fichier CSV."""
import csv


def convertir(texte):
    """Transforme "150" en 150 et "8,5" en 8.5 ; un autre texte reste un texte."""
    try:
        return int(texte)
    except ValueError:
        pass
    try:
        return float(texte.replace(",", "."))
    except ValueError:
        return texte


def charger(nom_fichier):
    """Lit un fichier CSV (séparateur ;) et renvoie la table : une liste d'enregistrements."""
    table = []
    with open(nom_fichier, encoding="utf-8") as fichier:
        for ligne in csv.DictReader(fichier, delimiter=";"):
            enregistrement = {}
            for descripteur, valeur in ligne.items():
                enregistrement[descripteur] = convertir(valeur)
            table.append(enregistrement)
    return table


def afficher(table, nb_lignes=None):
    """Affiche la table en colonnes ; nb_lignes limite l'affichage aux premières lignes."""
    if len(table) == 0:
        print("(table vide)")
        return
    descripteurs = list(table[0])
    lignes = table if nb_lignes is None else table[:nb_lignes]
    largeurs = []
    for d in descripteurs:
        largeurs.append(max([len(d)] + [len(str(e[d])) for e in lignes]))
    print(" | ".join(d.ljust(l) for d, l in zip(descripteurs, largeurs)))
    print("-+-".join("-" * l for l in largeurs))
    for e in lignes:
        print(" | ".join(str(e[d]).ljust(l) for d, l in zip(descripteurs, largeurs)))
    print(len(lignes), "enregistrement(s) affiché(s) sur", len(table))


def trier(table, descripteur, decroissant=False):
    """Renvoie une copie de la table triée selon un descripteur."""
    return sorted(table, key=lambda e: e[descripteur], reverse=decroissant)


def moyenne(table, descripteur):
    """Moyenne des valeurs d'un descripteur numérique, arrondie au centième."""
    valeurs = [e[descripteur] for e in table]
    return round(sum(valeurs) / len(valeurs), 2)
```
</Fichier>
<Enonce>
### Lire la table de la clé USB

Le fichier `cle_usb.csv` décrit les fichiers rangés sur une clé USB : un enregistrement par fichier. Le programme le charge et l'affiche.

1. **Prédire** ce qu'affichent les deux lignes `print`, puis exécuter le programme pour vérifier.
2. Compléter les deux lignes : `nb_fichiers` doit contenir le nombre d'enregistrements de la table, et `nb_descripteurs` le nombre de descripteurs.

<PostIt>

- `len(table)` : nombre d'enregistrements
- `table[0]` : premier enregistrement (la numérotation commence à 0)
- `table[0]["nom"]` : valeur du descripteur `nom` du premier enregistrement
- `len(descripteurs)` : nombre d'éléments de la liste

</PostIt>

<Indices>
<Indice>

`table[2]` est le **troisième** enregistrement de la table.

</Indice>
<Indice>

`descripteurs` contient déjà la liste des descripteurs : il reste à la compter.

</Indice>
<Indice>

```text
table ← charger("cle_usb.csv")
nb_fichiers ← nombre d'enregistrements de table
descripteurs ← liste des descripteurs du premier enregistrement
nb_descripteurs ← nombre d'éléments de descripteurs
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher

table = charger("cle_usb.csv")
afficher(table)

print(table[0]["nom"])
print(table[2]["taille_ko"])

nb_fichiers = len(table)
descripteurs = list(table[0])
nb_descripteurs = len(descripteurs)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher

table = charger("cle_usb.csv")
afficher(table)

print(table[0]["nom"])
print(table[2]["taille_ko"])

nb_fichiers = ...
descripteurs = list(table[0])
nb_descripteurs = ...
```

</CodeDepart>
<Verification>

```python
assert nb_fichiers == 10, "nb_fichiers : la table compte 10 enregistrements, len(table) les compte."
assert nb_descripteurs == 5, "nb_descripteurs : il y a 5 descripteurs (nom, extension, type, taille_ko, annee)."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-3-1" label="3.1 [Moyen] - Construire une table" type="autre">
<Enonce>
### Construire une table

Quatre élèves ont décrit la mémoire de leur téléphone :

```text
A : « Mon téléphone a 128 Go, il en reste 33 de libres, j'ai environ 2 400 photos. »
B : « 64 Go, presque plein : 4 Go libres. 900 photos. »
C : « 256 Go, 180 Go de libre. Photos : 5 100. »
D : « 128 Go et j'en utilise 60. 1 500 photos. »
```

1. Choisir quatre descripteurs, avec leur unité, pour ranger ces réponses dans une table. Les noms des élèves ne doivent pas y figurer.
2. Écrire la table au format CSV, avec un point-virgule comme séparateur. Attention à la réponse D.
3. Quels téléphones ont moins de 40 Go libres ? Préciser le filtre utilisé.
4. Trier la table par nombre de photos décroissant et donner l'ordre obtenu.
5. Une photo pèse environ 3 Mo. Estimer la place occupée par les photos du téléphone A, en gigaoctets.

<Indices>
<Indice>

Un descripteur ne contient qu'une seule information, toujours dans la même unité. La réponse D donne l'espace **utilisé**, pas l'espace libre.

</Indice>
<Indice>

Un numéro suffit pour distinguer les enregistrements sans nommer personne.

</Indice>
</Indices>

<Correction>

1. `numero`, `capacite_go` (Go), `libre_go` (Go), `nb_photos` (nombre).
2.

```csv
numero;capacite_go;libre_go;nb_photos
1;128;33;2400
2;64;4;900
3;256;180;5100
4;128;68;1500
```

Pour D : 128 − 60 = 68 Go libres.

3. Filtre `libre_go` inférieur à 40 : téléphones 1 et 2.
4. Tri par `nb_photos` décroissant : 3 (5 100), 1 (2 400), 4 (1 500), 2 (900).
5. 2 400 × 3 Mo = 7 200 Mo = 7,2 Go.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-3-2" label="3.2 [Moyen] - Les gros fichiers" type="python">
<Fichier nom="cle_usb.csv">
```csv
nom;extension;type;taille_ko;annee
expose_renards;odt;texte;48;2026
photo_classe;jpg;image;3200;2025
concert_fin_annee;mp4;vidéo;185000;2025
notes_svt;txt;texte;6;2026
releves_meteo;csv;tableau;22;2026
affiche_club;png;image;1450;2026
podcast_episode1;mp3;son;28000;2024
cv_stage;pdf;texte;310;2025
budget_sortie;ods;tableau;18;2024
tuto_montage;mp4;vidéo;96000;2024
```
</Fichier>
<Fichier nom="outils_table.py">
```python
"""Outils pour lire et manipuler une table enregistrée dans un fichier CSV."""
import csv


def convertir(texte):
    """Transforme "150" en 150 et "8,5" en 8.5 ; un autre texte reste un texte."""
    try:
        return int(texte)
    except ValueError:
        pass
    try:
        return float(texte.replace(",", "."))
    except ValueError:
        return texte


def charger(nom_fichier):
    """Lit un fichier CSV (séparateur ;) et renvoie la table : une liste d'enregistrements."""
    table = []
    with open(nom_fichier, encoding="utf-8") as fichier:
        for ligne in csv.DictReader(fichier, delimiter=";"):
            enregistrement = {}
            for descripteur, valeur in ligne.items():
                enregistrement[descripteur] = convertir(valeur)
            table.append(enregistrement)
    return table


def afficher(table, nb_lignes=None):
    """Affiche la table en colonnes ; nb_lignes limite l'affichage aux premières lignes."""
    if len(table) == 0:
        print("(table vide)")
        return
    descripteurs = list(table[0])
    lignes = table if nb_lignes is None else table[:nb_lignes]
    largeurs = []
    for d in descripteurs:
        largeurs.append(max([len(d)] + [len(str(e[d])) for e in lignes]))
    print(" | ".join(d.ljust(l) for d, l in zip(descripteurs, largeurs)))
    print("-+-".join("-" * l for l in largeurs))
    for e in lignes:
        print(" | ".join(str(e[d]).ljust(l) for d, l in zip(descripteurs, largeurs)))
    print(len(lignes), "enregistrement(s) affiché(s) sur", len(table))


def trier(table, descripteur, decroissant=False):
    """Renvoie une copie de la table triée selon un descripteur."""
    return sorted(table, key=lambda e: e[descripteur], reverse=decroissant)


def moyenne(table, descripteur):
    """Moyenne des valeurs d'un descripteur numérique, arrondie au centième."""
    valeurs = [e[descripteur] for e in table]
    return round(sum(valeurs) / len(valeurs), 2)
```
</Fichier>
<Enonce>
### Les gros fichiers

La clé USB est presque pleine. Le programme garde dans `selection` les fichiers d'un certain type.

1. **Prédire** les noms des fichiers gardés, puis exécuter.
2. Modifier la condition pour garder les fichiers de **plus de 1 000 ko** (plus de 1 Mo).

<PostIt>

- `>` supérieur strictement, `>=` supérieur ou égal
- un nombre s'écrit sans guillemets : `1000`
- seule la ligne du `if` change

</PostIt>

<Indices>
<Indice>

Le descripteur utile est `taille_ko`.

</Indice>
<Indice>

```text
selection ← liste vide
POUR chaque fichier DE table
    SI fichier["taille_ko"] > 1000 ALORS
        ajouter fichier à selection
    FIN SI
FIN POUR
AFFICHER selection
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher

table = charger("cle_usb.csv")

selection = []
for fichier in table:
    if fichier["taille_ko"] > 1000:
        selection.append(fichier)

afficher(selection)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher

table = charger("cle_usb.csv")

selection = []
for fichier in table:
    if fichier["type"] == "image":
        selection.append(fichier)

afficher(selection)
```

</CodeDepart>
<Verification>

```python
noms = [f["nom"] for f in selection]
assert noms == ["photo_classe", "concert_fin_annee", "affiche_club", "podcast_episode1", "tuto_montage"], "selection doit contenir les 5 fichiers de plus de 1 000 ko, dans l'ordre de la table."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-3-3" label="3.3 [Moyen] - Le podium des plus lourds" type="python">
<Fichier nom="cle_usb.csv">
```csv
nom;extension;type;taille_ko;annee
expose_renards;odt;texte;48;2026
photo_classe;jpg;image;3200;2025
concert_fin_annee;mp4;vidéo;185000;2025
notes_svt;txt;texte;6;2026
releves_meteo;csv;tableau;22;2026
affiche_club;png;image;1450;2026
podcast_episode1;mp3;son;28000;2024
cv_stage;pdf;texte;310;2025
budget_sortie;ods;tableau;18;2024
tuto_montage;mp4;vidéo;96000;2024
```
</Fichier>
<Fichier nom="outils_table.py">
```python
"""Outils pour lire et manipuler une table enregistrée dans un fichier CSV."""
import csv


def convertir(texte):
    """Transforme "150" en 150 et "8,5" en 8.5 ; un autre texte reste un texte."""
    try:
        return int(texte)
    except ValueError:
        pass
    try:
        return float(texte.replace(",", "."))
    except ValueError:
        return texte


def charger(nom_fichier):
    """Lit un fichier CSV (séparateur ;) et renvoie la table : une liste d'enregistrements."""
    table = []
    with open(nom_fichier, encoding="utf-8") as fichier:
        for ligne in csv.DictReader(fichier, delimiter=";"):
            enregistrement = {}
            for descripteur, valeur in ligne.items():
                enregistrement[descripteur] = convertir(valeur)
            table.append(enregistrement)
    return table


def afficher(table, nb_lignes=None):
    """Affiche la table en colonnes ; nb_lignes limite l'affichage aux premières lignes."""
    if len(table) == 0:
        print("(table vide)")
        return
    descripteurs = list(table[0])
    lignes = table if nb_lignes is None else table[:nb_lignes]
    largeurs = []
    for d in descripteurs:
        largeurs.append(max([len(d)] + [len(str(e[d])) for e in lignes]))
    print(" | ".join(d.ljust(l) for d, l in zip(descripteurs, largeurs)))
    print("-+-".join("-" * l for l in largeurs))
    for e in lignes:
        print(" | ".join(str(e[d]).ljust(l) for d, l in zip(descripteurs, largeurs)))
    print(len(lignes), "enregistrement(s) affiché(s) sur", len(table))


def trier(table, descripteur, decroissant=False):
    """Renvoie une copie de la table triée selon un descripteur."""
    return sorted(table, key=lambda e: e[descripteur], reverse=decroissant)


def moyenne(table, descripteur):
    """Moyenne des valeurs d'un descripteur numérique, arrondie au centième."""
    valeurs = [e[descripteur] for e in table]
    return round(sum(valeurs) / len(valeurs), 2)
```
</Fichier>
<Enonce>
### Le podium des plus lourds

Le programme trie la table, puis garde les trois premiers enregistrements dans `podium`.

1. **Prédire** les trois noms affichés, puis exécuter.
2. Modifier le tri pour que `podium` contienne les **trois fichiers les plus lourds**, du plus lourd au moins lourd.

<PostIt>

- `trier(table, "descripteur")` : ordre croissant (alphabétique pour un texte)
- `trier(table, "descripteur", decroissant=True)` : ordre décroissant
- `classement[0:3]` : les trois premiers enregistrements

</PostIt>

<Indices>
<Indice>

Le tri doit porter sur `taille_ko`, et le plus lourd doit venir en premier.

</Indice>
<Indice>

```text
classement ← table triée selon taille_ko, ordre décroissant
podium ← les 3 premiers enregistrements de classement
AFFICHER podium
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher, trier

table = charger("cle_usb.csv")

classement = trier(table, "taille_ko", decroissant=True)
podium = classement[0:3]
afficher(podium)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher, trier

table = charger("cle_usb.csv")

classement = trier(table, "nom")
podium = classement[0:3]
afficher(podium)
```

</CodeDepart>
<Verification>

```python
noms = [f["nom"] for f in podium]
assert noms == ["concert_fin_annee", "tuto_montage", "podcast_episode1"], "podium doit contenir les trois fichiers les plus lourds, du plus lourd au moins lourd."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-3-4" label="3.4 [Moyen] - Le plus lourd de 2026" type="python">
<Fichier nom="cle_usb.csv">
```csv
nom;extension;type;taille_ko;annee
expose_renards;odt;texte;48;2026
photo_classe;jpg;image;3200;2025
concert_fin_annee;mp4;vidéo;185000;2025
notes_svt;txt;texte;6;2026
releves_meteo;csv;tableau;22;2026
affiche_club;png;image;1450;2026
podcast_episode1;mp3;son;28000;2024
cv_stage;pdf;texte;310;2025
budget_sortie;ods;tableau;18;2024
tuto_montage;mp4;vidéo;96000;2024
```
</Fichier>
<Fichier nom="outils_table.py">
```python
"""Outils pour lire et manipuler une table enregistrée dans un fichier CSV."""
import csv


def convertir(texte):
    """Transforme "150" en 150 et "8,5" en 8.5 ; un autre texte reste un texte."""
    try:
        return int(texte)
    except ValueError:
        pass
    try:
        return float(texte.replace(",", "."))
    except ValueError:
        return texte


def charger(nom_fichier):
    """Lit un fichier CSV (séparateur ;) et renvoie la table : une liste d'enregistrements."""
    table = []
    with open(nom_fichier, encoding="utf-8") as fichier:
        for ligne in csv.DictReader(fichier, delimiter=";"):
            enregistrement = {}
            for descripteur, valeur in ligne.items():
                enregistrement[descripteur] = convertir(valeur)
            table.append(enregistrement)
    return table


def afficher(table, nb_lignes=None):
    """Affiche la table en colonnes ; nb_lignes limite l'affichage aux premières lignes."""
    if len(table) == 0:
        print("(table vide)")
        return
    descripteurs = list(table[0])
    lignes = table if nb_lignes is None else table[:nb_lignes]
    largeurs = []
    for d in descripteurs:
        largeurs.append(max([len(d)] + [len(str(e[d])) for e in lignes]))
    print(" | ".join(d.ljust(l) for d, l in zip(descripteurs, largeurs)))
    print("-+-".join("-" * l for l in largeurs))
    for e in lignes:
        print(" | ".join(str(e[d]).ljust(l) for d, l in zip(descripteurs, largeurs)))
    print(len(lignes), "enregistrement(s) affiché(s) sur", len(table))


def trier(table, descripteur, decroissant=False):
    """Renvoie une copie de la table triée selon un descripteur."""
    return sorted(table, key=lambda e: e[descripteur], reverse=decroissant)


def moyenne(table, descripteur):
    """Moyenne des valeurs d'un descripteur numérique, arrondie au centième."""
    valeurs = [e[descripteur] for e in table]
    return round(sum(valeurs) / len(valeurs), 2)
```
</Fichier>
<Enonce>
### Le plus lourd de 2026

Question : **parmi les fichiers de 2026, lequel est le plus lourd ?**

Remplacer les deux `...` pour que la variable `reponse` contienne le nom de ce fichier.

<PostIt>

- d'abord filtrer, puis trier le résultat du filtre
- `classement[0]["nom"]` : nom du premier enregistrement du classement

</PostIt>

<Indices>
<Indice>

La condition du `if` porte sur le descripteur `annee` ; une année est un nombre, sans guillemets.

</Indice>
<Indice>

Le tri porte sur `taille_ko`, en ordre décroissant.

</Indice>
<Indice>

```text
selection ← liste vide
POUR chaque fichier DE table
    SI fichier["annee"] = 2026 ALORS
        ajouter fichier à selection
    FIN SI
FIN POUR
classement ← selection triée selon taille_ko, ordre décroissant
reponse ← nom du premier enregistrement de classement
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher, trier

table = charger("cle_usb.csv")

selection = []
for fichier in table:
    if fichier["annee"] == 2026:
        selection.append(fichier)

classement = trier(selection, "taille_ko", decroissant=True)
afficher(classement)

reponse = classement[0]["nom"]
print("Réponse :", reponse)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher, trier

table = charger("cle_usb.csv")

selection = []
for fichier in table:
    if ...:
        selection.append(fichier)

classement = trier(selection, ..., decroissant=True)
afficher(classement)

reponse = classement[0]["nom"]
print("Réponse :", reponse)
```

</CodeDepart>
<Verification>

```python
assert len(selection) == 4 and all(f["annee"] == 2026 for f in selection), "selection doit contenir les 4 fichiers de 2026."
assert [f["nom"] for f in classement] == ["affiche_club", "expose_renards", "releves_meteo", "notes_svt"], "classement doit ranger ces fichiers du plus lourd au plus léger."
assert reponse == "affiche_club", "La réponse est le nom du premier fichier du classement."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
