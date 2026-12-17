---
title: "Fichiers et tables"
description: "Ce qu'un fichier contient vraiment, ce que son format permet, et comment une table filtrée et triée répond à une question."
level: iai
chapter: "2 · Fichiers et tables"
icon: "book-open"
prerequisites: []
audience: apercu
---

# Fichiers et tables

Une classe de Seconde répond à un questionnaire anonyme : temps passé chaque jour devant un écran, heures de sommeil, application préférée, moyen de transport et durée du trajet jusqu'au lycée. Ce sera le fil rouge du chapitre, « La classe en chiffres ».

Les réponses ne restent pas sur papier. Elles sont saisies, enregistrées dans un **fichier**, copiées sur une clé ou envoyées sur un serveur, puis rangées en **table** pour être interrogées : qui dort le moins, qui a le trajet le plus long, les gros utilisateurs d'écrans dorment-ils moins que les autres ? Ce chapitre décrit ce qu'est un fichier, ce que son format permet ou interdit, et comment une table répond à une question.

## 1. Le fichier

> **Définition : fichier**
> Un **fichier** est un ensemble de données enregistré sous un nom sur un support de stockage. Il stocke ces données selon un **format**, qui définit leur organisation.

Le **format** est la règle d'organisation des données à l'intérieur du fichier : où commence le texte, comment une couleur de pixel est codée, comment les colonnes d'un tableau sont séparées. Une application ne peut exploiter un fichier que si elle connaît son format.

L'**extension** est la fin du nom du fichier, après le point : `.txt`, `.jpg`, `.csv`, `.pdf`. Elle **indique** le format, sans le garantir. Renommer `photo.jpg` en `photo.txt` ne transforme pas la photo en texte : les données ne changent pas, seule l'étiquette change, et le Bloc-notes affichera une suite de caractères incompréhensibles. Pour changer réellement de format, il faut une application qui relit les données et les réécrit selon l'autre règle (« Enregistrer sous », « Exporter »).

La **taille** d'un fichier est la quantité de données qu'il contient, mesurée en octets. On utilise les multiples en puissances de 10 :

| Unité | Valeur | Ordre de grandeur |
|-------|--------|-------------------|
| 1 ko (kilooctet) | 1 000 octets | une page de texte brut |
| 1 Mo (mégaoctet) | 1 000 000 octets | une photo compressée, une minute de musique |
| 1 Go (gigaoctet) | 1 000 000 000 octets | un film compressé |
| 1 To (téraoctet) | 1 000 000 000 000 octets | le disque d'un ordinateur |

Le fichier des réponses de la classe, 24 lignes de texte, pèse moins de 1 ko. La photo de classe prise le même jour pèse plusieurs mégaoctets.

> **Définition : support de stockage**
> Le **support de stockage** est le matériel qui conserve le fichier : disque dur ou SSD d'un ordinateur, clé USB, carte mémoire, mémoire d'un téléphone, disque d'un serveur distant.

Un fichier « dans le nuage » est lui aussi enregistré sur un support : le disque d'un serveur, dans un centre de données, qui appartient à une entreprise. Le chapitre 3 suit ce voyage.

![Mécanisme du disque dur IBM 350 avec sa pile de plateaux](/content/iai/c2-disque-ramac.jpg)

*Le mécanisme du disque IBM 350 (1956), le premier disque dur commercialisé : 50 plateaux de 61 cm de diamètre pour environ 3,75 Mo, à peine la taille d'une photo de téléphone. L'ensemble pesait environ une tonne. Photo : Arnold Reinhold, CC BY-SA 3.0 (Wikimedia Commons).*

> **Définition : métadonnées**
> Les **métadonnées** sont des données qui décrivent le fichier lui-même : son nom, sa taille, ses dates de création et de modification, son auteur, l'appareil qui l'a produit, parfois le lieu.

Certaines métadonnées sont gérées par le système de l'ordinateur (nom, taille, date de modification). D'autres sont écrites **à l'intérieur** du fichier par l'application qui l'a créé, et voyagent avec lui. Une photo de téléphone contient ainsi des données **EXIF** : date et heure de la prise de vue, modèle de l'appareil, réglages, et coordonnées GPS si la localisation était activée. Un document de traitement de texte garde le nom de son auteur, la date de création, parfois la durée totale d'édition.

Ces informations en disent parfois plus que le contenu : une photo de jardin peut révéler l'adresse exacte d'un domicile. Avant de partager un fichier, il est utile de vérifier ses métadonnées, et de les effacer si besoin.

![Une photo de jardin et ses métadonnées : date, appareil et coordonnées GPS qui situent la maison sur une carte](/content/iai/c2-metadonnees.png)

*Les métadonnées d'une photo de jardin : la date, l'appareil et les coordonnées GPS suffisent à situer la maison sur une carte. Illustration générée par IA pour ce cours.*

Un fichier se caractérise donc par une petite fiche d'identité :

| Caractéristique | Exemple : les réponses de la classe |
|-----------------|-------------------------------------|
| Nom et extension | `classe.csv` |
| Format | CSV : texte, une ligne par réponse, valeurs séparées par des points-virgules |
| Taille | 695 octets, soit environ 0,7 ko |
| Métadonnées | créé le 12 janvier, modifié le 14 janvier, propriétaire : compte du lycée |
| Support | clé USB, puis disque du serveur de l'espace numérique de travail |

<Quiz question="Le fichier vacances.png est renommé en vacances.pdf. Que se passe-t-il ?" options={["Le fichier devient un document PDF", "Les données ne changent pas : seule l'extension change, et un lecteur de PDF ne saura pas l'ouvrir", "L'image est compressée avec perte", "Les métadonnées sont effacées"]} answer={1} explanation="L'extension n'est qu'une indication. Pour obtenir un vrai PDF, il faut exporter l'image depuis une application qui sait écrire ce format." />

## 2. Formats ouverts, formats propriétaires

Tous les formats ne se valent pas : certains peuvent être lus par n'importe quel logiciel, d'autres dépendent d'une seule entreprise.

> **Définition : format ouvert**
> Un **format ouvert** est un format dont la description complète est publique et librement utilisable : n'importe qui peut écrire un logiciel qui le lit et l'écrit, sans autorisation ni paiement.

> **Définition : format propriétaire**
> Un **format propriétaire** est un format contrôlé par une entreprise. Sa description est secrète, incomplète ou soumise à conditions ; en pratique, seuls les logiciels de cette entreprise l'exploitent pleinement.

| Format ouvert | Usage | Format propriétaire | Usage |
|---------------|-------|---------------------|-------|
| `.txt`, `.md` | texte brut | `.pages` (Apple) | traitement de texte |
| `.odt`, `.ods` (OpenDocument) | traitement de texte, tableur | `.psd` (Adobe Photoshop) | image avec calques |
| `.csv` | table de données | `.xls` (ancien Excel) | tableur |
| `.html` | page web | | |
| `.png`, `.jpg`, `.svg` | images | | |
| `.pdf` | document mis en page | | |

Le format `.docx` de Microsoft est un cas intermédiaire : sa description a été publiée et normalisée, mais il reste piloté par une entreprise, et les autres logiciels ne l'affichent pas toujours exactement comme Word.

Choisir un format ouvert a des conséquences concrètes. Un devoir rendu en `.pages` ne s'ouvre pas sur les ordinateurs du lycée, qui n'ont pas le logiciel d'Apple ; le même texte en `.odt` ou en `.pdf` s'ouvre partout. Un format ouvert pourra encore être lu dans trente ans, même si le logiciel qui l'a créé a disparu. Il permet aussi de changer de logiciel sans perdre ses fichiers, ce qui évite de dépendre d'une seule entreprise.

Une autre distinction compte : le format garde-t-il de quoi **modifier** le contenu ?

> **Définition : format modifiable ou non**
> Un format **modifiable** conserve la structure du contenu (paragraphes, styles, formules, calques) pour qu'il soit retravaillé. Un format **non modifiable** fige l'apparence finale : il est fait pour être lu ou imprimé tel quel.

Le `.odt` et le `.docx` sont modifiables : on y retrouve les paragraphes et les titres. Le `.pdf` fige la mise en page, identique sur tous les écrans et à l'impression, mais il se modifie mal. Un CV envoyé à une entreprise part donc en `.pdf` ; un texte écrit à plusieurs reste en `.odt` tant qu'il n'est pas terminé. De même, une image retouchée se garde en `.psd` ou `.xcf` (calques conservés) et se diffuse en `.png` ou `.jpg` (calques fusionnés).

## 3. Applications et plateformes

> **Définition : application**
> Une **application** est un logiciel qui permet d'exploiter des fichiers ou de rendre un service : traitement de texte, tableur, lecteur vidéo, navigateur, éditeur de code.

Le format d'un fichier détermine les applications capables de l'ouvrir. Le fichier `classe.csv` s'ouvre dans un tableur (affichage en colonnes), dans le Bloc-notes (texte brut, points-virgules visibles) ou dans un programme Python. Une photo `.jpg` s'ouvre dans une visionneuse, un navigateur, un logiciel de retouche. Un fichier `.psd` ne s'ouvre correctement que dans Photoshop.

Une application peut être **installée** sur l'appareil ou **en ligne**, utilisée dans le navigateur. Dans le second cas, les fichiers sont souvent stockés sur les serveurs de l'entreprise qui la fournit.

> **Définition : plateforme**
> Une **plateforme** est une application en ligne qui met en relation des utilisateurs : vendeurs et acheteurs, vidéastes et spectateurs, conducteurs et passagers.

Un site de vente entre particuliers, un service de partage de vidéos ou un service de covoiturage sont des plateformes. Un tableur installé sur l'ordinateur n'en est pas une : il ne met personne en relation. Un fichier déposé sur une plateforme est copié sur ses serveurs ; certaines effacent les métadonnées des photos publiées, d'autres les conservent pour leur propre usage.

## 4. Les données en table

Les réponses de la classe ont toutes la même forme : chaque élève donne les mêmes informations. On les range dans une **table**.

> **Définition : table, enregistrement, descripteur**
> Une **table** range des données en lignes et en colonnes.
> Chaque ligne est un **enregistrement** : l'ensemble des informations sur un même objet (ici, un élève).
> Chaque colonne correspond à un **descripteur** : une caractéristique décrite pour tous les enregistrements (ici, le temps d'écran ou le moyen de transport). La première ligne donne le nom des descripteurs.
> À l'intersection se trouve une **valeur**.

Extrait de la table de la classe :

| numero | ecran_min | sommeil_h | appli | transport | trajet_min |
|--------|-----------|-----------|-------|-----------|------------|
| 1 | 150 | 8,5 | YouTube | bus | 25 |
| 2 | 320 | 6,5 | TikTok | vélo | 10 |
| 3 | 90 | 9 | Spotify | à pied | 8 |
| 4 | 210 | 7,5 | Snapchat | bus | 35 |
| 5 | 275 | 7 | TikTok | voiture | 15 |

La table compte 24 enregistrements et 6 descripteurs. L'enregistrement n° 4 décrit un élève qui passe 210 minutes par jour devant un écran et met 35 minutes en bus pour venir au lycée.

![Tabulatrice de Herman Hollerith : un meuble en bois surmonté de cadrans compteurs](/content/iai/c2-tabulatrice-hollerith.jpg)

*Une tabulatrice de Herman Hollerith, conçue pour le recensement des États-Unis de 1900 (une première version avait servi en 1890). Chaque habitant était une carte perforée, donc un enregistrement ; la position de chaque trou codait la valeur d'un descripteur (âge, sexe, profession…). La machine comptait les cartes sur ses cadrans. Photo : Erik Pitti, CC BY 2.0 (Wikimedia Commons).*

Construire une table demande quelques choix :

- **une information par descripteur**, toujours dans la même unité : `ecran_min` est en minutes, sans mélanger « 2h30 » et « 150 » ;
- **des valeurs écrites de la même façon** : « bus » et « Bus » seraient comptés comme deux transports différents ;
- **pas de nom quand l'anonymat est promis** : un numéro suffit pour distinguer les enregistrements.

### Le format CSV

Une table s'enregistre souvent au format **CSV** (*Comma-Separated Values*, valeurs séparées par des virgules). C'est un format ouvert, en texte brut : une ligne par enregistrement, la première ligne pour les descripteurs, un séparateur entre les valeurs. En France, la virgule sert déjà à écrire les nombres décimaux (8,5) : le séparateur est donc souvent le point-virgule.

```csv
numero;ecran_min;sommeil_h;appli;transport;trajet_min
1;150;8,5;YouTube;bus;25
2;320;6,5;TikTok;vélo;10
3;90;9;Spotify;à pied;8
4;210;7,5;Snapchat;bus;35
5;275;7;TikTok;voiture;15
```

Ce fichier s'ouvre dans n'importe quel tableur, éditeur de texte ou langage de programmation : c'est le format d'échange le plus courant pour les données ouvertes publiées par les administrations.

## 5. Filtrer et trier pour répondre à une question

Une table de 24 lignes se lit encore à l'œil ; une table de 24 000 lignes, non. On l'interroge avec deux opérations.

> **Définition : filtrer**
> **Filtrer** une table, c'est ne garder que les enregistrements qui vérifient une condition sur un ou plusieurs descripteurs. Exemple : les élèves dont `transport` vaut « bus ».

> **Définition : trier**
> **Trier** une table, c'est ranger ses enregistrements selon les valeurs d'un descripteur, dans l'ordre croissant ou décroissant. Exemple : du trajet le plus long au plus court.

Ces deux opérations ne modifient pas les données : elles changent ce qui est affiché et dans quel ordre. On les combine souvent, puis on compte les enregistrements restants ou on calcule une moyenne.

La démarche part toujours d'une **question posée à l'avance** :

1. Formuler la question : « Parmi les élèves qui viennent en bus, qui a le trajet le plus long ? »
2. Repérer les descripteurs utiles : `transport` et `trajet_min`.
3. Filtrer : ne garder que les enregistrements où `transport` vaut « bus » (8 élèves).
4. Trier ces enregistrements par `trajet_min` décroissant.
5. Lire la réponse sur la première ligne : l'élève n° 16, avec 40 minutes.

Une réponse tirée d'une table a des limites. Elle ne vaut que pour les données présentes : 24 élèves d'une classe ne représentent pas tous les lycéens. Les réponses à un questionnaire sont déclarées, pas mesurées. Enfin, si les élèves qui passent le plus de temps devant un écran dorment moins, la table montre un **lien** entre les deux descripteurs, pas que l'un est la **cause** de l'autre.

La table ci-dessous se manipule directement (une base de monstres, cette fois). Essayer un filtre, puis un tri, et observer ce qui reste.

<DataProcessor />

<Quiz question="Dans la table de la classe, que désigne la colonne trajet_min ?" options={["Un enregistrement", "Un descripteur", "Un format", "Une métadonnée"]} answer={1} explanation="Une colonne correspond à un descripteur : la même caractéristique, renseignée pour chaque élève. Une ligne est un enregistrement." />

<Quiz question="Pour savoir quelle application est la plus citée par les élèves qui dorment moins de 7 heures, quelle démarche convient ?" options={["Trier par appli, puis lire la première ligne", "Filtrer sur sommeil_h inférieur à 7, puis compter les valeurs de appli", "Filtrer sur appli, puis trier par numero", "Trier par sommeil_h et lire la dernière ligne"]} answer={1} explanation="Le filtre isole les élèves concernés ; il reste à compter combien de fois chaque application apparaît parmi eux." />

## À retenir

- Un **fichier** stocke des données selon un **format** ; l'**extension** l'indique sans le garantir. Il a une **taille** (en ko, Mo, Go), des **métadonnées** et se trouve sur un **support de stockage**.
- Un format **ouvert** a une description publique et libre ; un format **propriétaire** dépend d'une entreprise. Un format **modifiable** garde la structure du contenu, un format **non modifiable** fige son apparence.
- Une **application** exploite des fichiers ; une **plateforme** est une application en ligne qui met des utilisateurs en relation.
- Une **table** range des **enregistrements** (lignes) décrits par des **descripteurs** (colonnes). **Filtrer** et **trier** une table répondent à une question posée à l'avance, dans les limites des données disponibles.

## Pour continuer

- [TP : enquête sur les métadonnées d'une photo](/cours/iai/c2_tp_metadonnees)
- [TP : un même texte, plusieurs formats](/cours/iai/c2_tp_formats)
- [TP : la classe en chiffres](/cours/iai/c2_tp_classe_en_chiffres)
- [Fiche d'exercices : fichiers et tables](/cours/iai/c2_exercices)
