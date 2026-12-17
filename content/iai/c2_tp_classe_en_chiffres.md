---
title: "TP : la classe en chiffres"
description: "Construire la table d'un questionnaire de classe, puis la filtrer et la trier dans un tableur et en Python pour répondre à des questions."
level: iai
chapter: "2 · Fichiers et tables"
icon: "table"
prerequisites: []
audience: apercu
---

# TP : la classe en chiffres

Une classe de Seconde a répondu à un questionnaire anonyme. Ce TP transforme ces réponses en table, puis interroge la table pour répondre à des questions précises : d'abord dans un tableur, ensuite avec un programme Python fourni, à lire et à modifier.

Le questionnaire peut aussi être passé dans la classe, sur papier et sans nom : la table obtenue remplace alors la table fictive utilisée ici.

## 1. Le questionnaire

1. Temps passé chaque jour devant un écran, en dehors des cours.
2. Nombre d'heures de sommeil par nuit, en semaine.
3. Application préférée.
4. Moyen de transport pour venir au lycée.
5. Durée du trajet jusqu'au lycée.

## 2. Des réponses à la table

Les réponses arrivent rarement sous une forme directement utilisable. Voici quatre fiches telles qu'elles ont été remplies :

```text
Fiche 25 : « 2h30 à peu près », « 8h », « YouTube », « Bus », « 25 min »
Fiche 26 : « 90 minutes », « 9 heures », « spotify », « à pied », « 10 minutes »
Fiche 27 : « 4 h », « 7h30 », « TikTok », « le bus », « une demi-heure »
Fiche 28 : « beaucoup », « 6h », « Instagram », « vélo », « 15 »
```

La table de la classe utilise six **descripteurs** : `numero`, `ecran_min` (minutes par jour), `sommeil_h` (heures, nombre décimal), `appli`, `transport` (en minuscules : bus, vélo, à pied, voiture, train) et `trajet_min` (minutes).

<ReflectionInput label="Écrire les quatre enregistrements correspondants, une ligne par fiche, valeurs séparées par des points-virgules. Signaler la valeur qui ne peut pas être saisie et proposer une solution." placeholder="25;150;8;YouTube;bus;25" rows={6} />

<Quiz question="Pourquoi écrire « bus » et non « Bus » ou « le bus » dans la colonne transport ?" options={["Pour gagner de la place", "Parce qu'un tableur ou un programme compare les valeurs caractère par caractère : trois écritures différentes seraient comptées comme trois transports différents", "Parce que les majuscules sont interdites dans un fichier CSV", "Pour respecter l'anonymat"]} answer={1} explanation="Filtrer sur « bus » ne retrouverait pas « Bus ». Une table utile emploie une seule écriture par valeur, et une seule unité par descripteur." />

## 3. Ouvrir la table dans un tableur

Voici les 24 réponses de la classe, au format CSV :

```csv
numero;ecran_min;sommeil_h;appli;transport;trajet_min
1;150;8,5;YouTube;bus;25
2;320;6,5;TikTok;vélo;10
3;90;9;Spotify;à pied;8
4;210;7,5;Snapchat;bus;35
5;275;7;TikTok;voiture;15
6;60;8,5;WhatsApp;à pied;5
7;185;8;YouTube;train;50
8;400;6;TikTok;bus;20
9;130;8;Instagram;vélo;12
10;245;7;Snapchat;bus;30
11;110;9;YouTube;voiture;20
12;300;7,5;Instagram;train;45
13;75;8,5;Spotify;à pied;6
14;230;6,5;TikTok;bus;25
15;165;8;Snapchat;vélo;15
16;350;7;YouTube;bus;40
17;95;8,5;WhatsApp;voiture;10
18;260;8;Instagram;à pied;7
19;200;7,5;YouTube;train;55
20;140;7;Snapchat;bus;30
21;285;6,5;TikTok;voiture;18
22;120;9,5;Spotify;vélo;14
23;190;8;Instagram;bus;28
24;225;7,5;YouTube;à pied;9
```

1. Copier ce texte (bouton de copie du bloc) dans le Bloc-notes, puis l'enregistrer sous le nom `classe.csv` : type « Tous les fichiers », encodage **UTF-8**.
2. Ouvrir `classe.csv` avec le tableur (LibreOffice Calc : clic droit, **Ouvrir avec**). Dans la fenêtre d'import, choisir le jeu de caractères **Unicode (UTF-8)** et le séparateur **Point-virgule**.
3. Vérifier que la table compte 24 enregistrements et 6 descripteurs, et que les accents de « vélo » et « à pied » s'affichent correctement.

<Quiz question="Le fichier classe.csv pèse moins de 1 ko. Une fois enregistré au format du tableur (.ods), il pèse plusieurs kilooctets. Pourquoi ?" options={["Le tableur a ajouté des enregistrements", "Le format .ods est une archive qui contient, en plus des valeurs, des styles, des métadonnées et des réglages d'affichage", "Le CSV est compressé avec perte", "Le tableur a converti les nombres en texte"]} answer={1} explanation="Le CSV ne contient que les valeurs et les séparateurs. Un format de tableur enregistre aussi la mise en forme, les formules et des métadonnées." />

## 4. Filtrer et trier dans le tableur

- **Filtrer** : cliquer dans la cellule A1, puis **Données**, **Autofiltre**. Une flèche apparaît sur chaque en-tête. Pour une condition sur un nombre (« inférieur à 8 »), choisir **Filtre standard** dans le menu de la flèche.
- **Trier** : sélectionner toute la table, puis **Données**, **Trier**, choisir le descripteur et l'ordre (croissant ou décroissant).
- **Revenir à la table complète** : **Données**, **Autofiltre** à nouveau, ou **Supprimer le filtre**.

Répondre aux questions suivantes. Pour chacune, noter le filtre et le tri utilisés.

<Quiz question="Combien d'élèves dorment moins de 8 heures par nuit ?" options={["8", "10", "12", "14"]} answer={2} explanation="Filtre standard : sommeil_h inférieur à 8. Il reste 12 enregistrements." />

<Quiz question="Quel élève passe le plus de temps devant un écran ?" options={["L'élève n° 2, avec 320 minutes", "L'élève n° 8, avec 400 minutes", "L'élève n° 16, avec 350 minutes", "L'élève n° 12, avec 300 minutes"]} answer={1} explanation="Tri par ecran_min décroissant : la première ligne est l'élève n° 8, avec 400 minutes, soit 6 h 40." />

<Quiz question="Parmi les élèves qui viennent à vélo, lequel dort le plus ?" options={["L'élève n° 2", "L'élève n° 9", "L'élève n° 15", "L'élève n° 22"]} answer={3} explanation="Filtre : transport égal à vélo (4 élèves). Tri par sommeil_h décroissant : l'élève n° 22, avec 9,5 heures." />

<Quiz question="Parmi les élèves qui passent 240 minutes (4 heures) ou plus devant un écran, quelle application est la plus citée ?" options={["YouTube", "TikTok", "Instagram", "Snapchat"]} answer={1} explanation="Filtre : ecran_min supérieur ou égal à 240 (8 élèves). TikTok y apparaît 4 fois. Sur toute la classe, c'est YouTube qui est la plus citée (6 fois) : la réponse dépend du filtre." />

## 5. Une question qui compte

Question : **les élèves qui passent 4 heures ou plus devant un écran dorment-ils moins que les autres ?**

1. Trier la table par `ecran_min` décroissant. Les élèves à 240 minutes ou plus occupent maintenant les premières lignes.
2. Repérer la dernière ligne de ce groupe, puis calculer la moyenne de `sommeil_h` pour chacun des deux groupes, avec la fonction `MOYENNE`. Par exemple, si le premier groupe occupe les lignes 2 à 9 : `=MOYENNE(C2:C9)` et `=MOYENNE(C10:C25)`.

<ReflectionInput label="Les deux moyennes obtenues et la réponse à la question" rows={3} />

<Quiz question="Le groupe « 4 heures ou plus » dort en moyenne un peu moins de 7 heures, l'autre groupe un peu plus de 8 heures. Quelle conclusion est correcte ?" options={["Les écrans font dormir moins : c'est prouvé", "Dans cette classe, les élèves qui déclarent beaucoup d'écran déclarent aussi moins de sommeil ; la table montre un lien, pas une cause, et 24 réponses ne valent pas pour tous les lycéens", "Il n'y a aucun lien entre les deux", "Il faudrait trier par numéro pour conclure"]} answer={1} explanation="Le lien peut avoir d'autres explications (se coucher tard laisse plus de temps d'écran, par exemple). Les réponses sont déclarées, et l'échantillon est petit." />

<ReflectionInput label="Poser une autre question à la table, indiquer le filtre et le tri nécessaires, puis donner la réponse obtenue" rows={4} />

## 6. La même table en Python

Les exercices ci-dessous font les mêmes opérations avec un programme. Aucune connaissance préalable de Python n'est nécessaire : chaque programme est fourni, il s'agit de le lire, de prédire ce qu'il fait, de l'exécuter, puis de le modifier ou de le compléter.

<ExerciseTabs courseId="iai-c2-tp-classe" courseTitle="La classe en chiffres en Python">

<ExerciseSection id="iai-c2-tp-0" label="Avant de commencer" type="lecture">
<Enonce>
### Avant de commencer

L'éditeur contient deux fichiers en plus du programme :

- `classe.csv` : la table de la classe, au format CSV ;
- `outils_table.py` : quelques fonctions déjà écrites pour lire et manipuler la table.

Dans le programme, la table est une **liste d'enregistrements**. Chaque enregistrement associe à chaque descripteur sa valeur :

```python
{"numero": 4, "ecran_min": 210, "sommeil_h": 7.5, "appli": "Snapchat", "transport": "bus", "trajet_min": 35}
```

En Python, un nombre décimal s'écrit avec un point : `7.5`. La fonction `charger` fait la conversion.

| Écriture | Ce qu'elle fait |
|----------|-----------------|
| `table = charger("classe.csv")` | lit le fichier et range la table dans `table` |
| `afficher(table, 5)` | affiche les 5 premiers enregistrements (tous si le nombre est omis) |
| `len(table)` | donne le nombre d'enregistrements |
| `table[0]` | donne le premier enregistrement : la numérotation commence à 0 |
| `eleve["sommeil_h"]` | donne la valeur du descripteur `sommeil_h` pour l'enregistrement `eleve` |
| `trier(table, "trajet_min", decroissant=True)` | renvoie la table triée selon un descripteur |
| `moyenne(table, "sommeil_h")` | calcule la moyenne d'un descripteur |

Les noms de variables demandés servent aux tests du bouton **Vérifier** : les garder tels quels.
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c2-tp-1" label="1 - Charger la table" type="python">
<Fichier nom="classe.csv">
```csv
numero;ecran_min;sommeil_h;appli;transport;trajet_min
1;150;8,5;YouTube;bus;25
2;320;6,5;TikTok;vélo;10
3;90;9;Spotify;à pied;8
4;210;7,5;Snapchat;bus;35
5;275;7;TikTok;voiture;15
6;60;8,5;WhatsApp;à pied;5
7;185;8;YouTube;train;50
8;400;6;TikTok;bus;20
9;130;8;Instagram;vélo;12
10;245;7;Snapchat;bus;30
11;110;9;YouTube;voiture;20
12;300;7,5;Instagram;train;45
13;75;8,5;Spotify;à pied;6
14;230;6,5;TikTok;bus;25
15;165;8;Snapchat;vélo;15
16;350;7;YouTube;bus;40
17;95;8,5;WhatsApp;voiture;10
18;260;8;Instagram;à pied;7
19;200;7,5;YouTube;train;55
20;140;7;Snapchat;bus;30
21;285;6,5;TikTok;voiture;18
22;120;9,5;Spotify;vélo;14
23;190;8;Instagram;bus;28
24;225;7,5;YouTube;à pied;9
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
### Charger la table

Le programme lit le fichier `classe.csv` et affiche les premiers enregistrements.

1. **Prédire** ce qu'affiche la ligne `print(table[1]["numero"])`, puis exécuter le programme pour vérifier.
2. Modifier l'appel à `afficher` pour voir les **10** premiers enregistrements.
3. Compléter les deux dernières lignes : `nb_enregistrements` doit contenir le nombre d'enregistrements de la table, et `fiche_7` l'enregistrement de l'élève n° 7.

<PostIt>

- `len(table)` : nombre d'enregistrements
- `table[0]` : premier enregistrement, `table[1]` : deuxième…
- `afficher(table, n)` : affiche les `n` premiers

</PostIt>

<Indices>
<Indice>

Les enregistrements sont numérotés à partir de 0 : `table[1]` est le **deuxième** enregistrement.

</Indice>
<Indice>

L'élève n° 7 est le septième enregistrement : sa position est 6.

</Indice>
<Indice>

```text
table ← charger("classe.csv")
AFFICHER les 10 premiers enregistrements
nb_enregistrements ← nombre d'enregistrements de table
fiche_7 ← enregistrement en position 6
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher

table = charger("classe.csv")
afficher(table, 10)

print(table[1]["numero"])

nb_enregistrements = len(table)
fiche_7 = table[6]
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher

table = charger("classe.csv")
afficher(table, 5)

print(table[1]["numero"])

nb_enregistrements = ...
fiche_7 = ...
```

</CodeDepart>
<Verification>

```python
assert "10 enregistrement(s) affiché(s) sur 24" in SORTIE, "afficher doit montrer les 10 premiers enregistrements."
assert nb_enregistrements == 24, "nb_enregistrements : la table compte 24 enregistrements, len(table) les compte."
assert isinstance(fiche_7, dict) and fiche_7.get("numero") == 7, "fiche_7 doit être l'enregistrement de l'élève n° 7, en position 6."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-tp-2" label="2 - Filtrer selon un nombre" type="python">
<Fichier nom="classe.csv">
```csv
numero;ecran_min;sommeil_h;appli;transport;trajet_min
1;150;8,5;YouTube;bus;25
2;320;6,5;TikTok;vélo;10
3;90;9;Spotify;à pied;8
4;210;7,5;Snapchat;bus;35
5;275;7;TikTok;voiture;15
6;60;8,5;WhatsApp;à pied;5
7;185;8;YouTube;train;50
8;400;6;TikTok;bus;20
9;130;8;Instagram;vélo;12
10;245;7;Snapchat;bus;30
11;110;9;YouTube;voiture;20
12;300;7,5;Instagram;train;45
13;75;8,5;Spotify;à pied;6
14;230;6,5;TikTok;bus;25
15;165;8;Snapchat;vélo;15
16;350;7;YouTube;bus;40
17;95;8,5;WhatsApp;voiture;10
18;260;8;Instagram;à pied;7
19;200;7,5;YouTube;train;55
20;140;7;Snapchat;bus;30
21;285;6,5;TikTok;voiture;18
22;120;9,5;Spotify;vélo;14
23;190;8;Instagram;bus;28
24;225;7,5;YouTube;à pied;9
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
### Filtrer selon un nombre

Le programme parcourt la table, enregistrement par enregistrement, et garde dans `selection` ceux qui vérifient la condition écrite après `if`.

1. **Prédire** : quels élèves se retrouvent dans `selection` ? Exécuter pour vérifier, et relever leur nombre.
2. Modifier la condition pour garder les élèves qui passent **240 minutes ou plus** devant un écran.

<PostIt>

- `<` inférieur, `<=` inférieur ou égal
- `>` supérieur, `>=` supérieur ou égal
- `==` égal, `!=` différent
- seule la ligne du `if` change

</PostIt>

<Indices>
<Indice>

Le descripteur utile est `ecran_min`, et « 240 ou plus » s'écrit `>= 240`.

</Indice>
<Indice>

```text
selection ← liste vide
POUR chaque eleve DE table
    SI eleve["ecran_min"] ≥ 240 ALORS
        ajouter eleve à selection
    FIN SI
FIN POUR
AFFICHER selection
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher

table = charger("classe.csv")

selection = []
for eleve in table:
    if eleve["ecran_min"] >= 240:
        selection.append(eleve)

afficher(selection)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher

table = charger("classe.csv")

selection = []
for eleve in table:
    if eleve["sommeil_h"] < 8:
        selection.append(eleve)

afficher(selection)
```

</CodeDepart>
<Verification>

```python
numeros = [e["numero"] for e in selection]
assert numeros == [2, 5, 8, 10, 12, 16, 18, 21], "selection doit contenir les 8 élèves à 240 minutes ou plus (vérifier le descripteur et le signe >=)."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-tp-3" label="3 - Filtrer selon un texte" type="python">
<Fichier nom="classe.csv">
```csv
numero;ecran_min;sommeil_h;appli;transport;trajet_min
1;150;8,5;YouTube;bus;25
2;320;6,5;TikTok;vélo;10
3;90;9;Spotify;à pied;8
4;210;7,5;Snapchat;bus;35
5;275;7;TikTok;voiture;15
6;60;8,5;WhatsApp;à pied;5
7;185;8;YouTube;train;50
8;400;6;TikTok;bus;20
9;130;8;Instagram;vélo;12
10;245;7;Snapchat;bus;30
11;110;9;YouTube;voiture;20
12;300;7,5;Instagram;train;45
13;75;8,5;Spotify;à pied;6
14;230;6,5;TikTok;bus;25
15;165;8;Snapchat;vélo;15
16;350;7;YouTube;bus;40
17;95;8,5;WhatsApp;voiture;10
18;260;8;Instagram;à pied;7
19;200;7,5;YouTube;train;55
20;140;7;Snapchat;bus;30
21;285;6,5;TikTok;voiture;18
22;120;9,5;Spotify;vélo;14
23;190;8;Instagram;bus;28
24;225;7,5;YouTube;à pied;9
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
### Filtrer selon un texte

Cette fois, la condition compare un texte.

1. **Prédire** le nombre d'élèves gardés, puis exécuter.
2. Modifier le programme pour garder les élèves qui viennent **à vélo**.

<PostIt>

- un texte s'écrit entre guillemets : `"vélo"`
- `==` compare deux valeurs : majuscules et accents comptent

</PostIt>

<Indices>
<Indice>

Le descripteur change (`transport` au lieu de `appli`), la valeur aussi.

</Indice>
<Indice>

`"velo"` sans accent ne correspond à aucune valeur de la table : écrire `"vélo"`.

</Indice>
<Indice>

```text
selection ← liste vide
POUR chaque eleve DE table
    SI eleve["transport"] = "vélo" ALORS
        ajouter eleve à selection
    FIN SI
FIN POUR
AFFICHER selection
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher

table = charger("classe.csv")

selection = []
for eleve in table:
    if eleve["transport"] == "vélo":
        selection.append(eleve)

afficher(selection)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher

table = charger("classe.csv")

selection = []
for eleve in table:
    if eleve["appli"] == "TikTok":
        selection.append(eleve)

afficher(selection)
```

</CodeDepart>
<Verification>

```python
numeros = [e["numero"] for e in selection]
assert numeros == [2, 9, 15, 22], "selection doit contenir les 4 élèves qui viennent à vélo (attention à l'accent)."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-tp-4" label="4 - Trier" type="python">
<Fichier nom="classe.csv">
```csv
numero;ecran_min;sommeil_h;appli;transport;trajet_min
1;150;8,5;YouTube;bus;25
2;320;6,5;TikTok;vélo;10
3;90;9;Spotify;à pied;8
4;210;7,5;Snapchat;bus;35
5;275;7;TikTok;voiture;15
6;60;8,5;WhatsApp;à pied;5
7;185;8;YouTube;train;50
8;400;6;TikTok;bus;20
9;130;8;Instagram;vélo;12
10;245;7;Snapchat;bus;30
11;110;9;YouTube;voiture;20
12;300;7,5;Instagram;train;45
13;75;8,5;Spotify;à pied;6
14;230;6,5;TikTok;bus;25
15;165;8;Snapchat;vélo;15
16;350;7;YouTube;bus;40
17;95;8,5;WhatsApp;voiture;10
18;260;8;Instagram;à pied;7
19;200;7,5;YouTube;train;55
20;140;7;Snapchat;bus;30
21;285;6,5;TikTok;voiture;18
22;120;9,5;Spotify;vélo;14
23;190;8;Instagram;bus;28
24;225;7,5;YouTube;à pied;9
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
### Trier

La fonction `trier` renvoie une copie de la table rangée selon un descripteur, dans l'ordre croissant par défaut.

1. **Prédire** le numéro de l'élève affiché en premier, puis exécuter.
2. Modifier le programme pour afficher les **5 élèves qui passent le plus de temps devant un écran**, du plus grand temps au plus petit.

<PostIt>

- `trier(table, "descripteur")` : ordre croissant
- `trier(table, "descripteur", decroissant=True)` : ordre décroissant
- la table d'origine n'est pas modifiée

</PostIt>

<Indices>
<Indice>

Le tri se fait sur `ecran_min`, et le plus grand doit venir en premier : ordre décroissant.

</Indice>
<Indice>

```text
classement ← table triée selon ecran_min, ordre décroissant
AFFICHER les 5 premiers enregistrements de classement
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher, trier

table = charger("classe.csv")

classement = trier(table, "ecran_min", decroissant=True)
afficher(classement, 5)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher, trier

table = charger("classe.csv")

classement = trier(table, "trajet_min")
afficher(classement, 5)
```

</CodeDepart>
<Verification>

```python
assert len(classement) == 24, "classement doit contenir toute la table, triée."
assert [e["numero"] for e in classement[:5]] == [8, 16, 2, 12, 21], "classement doit être trié par ecran_min, du plus grand au plus petit."
assert "5 enregistrement(s) affiché(s)" in SORTIE, "Afficher les 5 premiers enregistrements du classement."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-tp-5" label="5 - Filtrer puis trier" type="python">
<Fichier nom="classe.csv">
```csv
numero;ecran_min;sommeil_h;appli;transport;trajet_min
1;150;8,5;YouTube;bus;25
2;320;6,5;TikTok;vélo;10
3;90;9;Spotify;à pied;8
4;210;7,5;Snapchat;bus;35
5;275;7;TikTok;voiture;15
6;60;8,5;WhatsApp;à pied;5
7;185;8;YouTube;train;50
8;400;6;TikTok;bus;20
9;130;8;Instagram;vélo;12
10;245;7;Snapchat;bus;30
11;110;9;YouTube;voiture;20
12;300;7,5;Instagram;train;45
13;75;8,5;Spotify;à pied;6
14;230;6,5;TikTok;bus;25
15;165;8;Snapchat;vélo;15
16;350;7;YouTube;bus;40
17;95;8,5;WhatsApp;voiture;10
18;260;8;Instagram;à pied;7
19;200;7,5;YouTube;train;55
20;140;7;Snapchat;bus;30
21;285;6,5;TikTok;voiture;18
22;120;9,5;Spotify;vélo;14
23;190;8;Instagram;bus;28
24;225;7,5;YouTube;à pied;9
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
### Filtrer puis trier

Question : **parmi les élèves qui viennent à pied, lequel a le plus de temps d'écran ?**

Le programme est presque écrit : remplacer les deux `...` pour répondre à la question. La variable `reponse` contient alors le numéro de l'élève.

<PostIt>

- d'abord filtrer, puis trier le résultat du filtre
- `classement[0]` : premier enregistrement du classement

</PostIt>

<Indices>
<Indice>

La condition du `if` porte sur `transport` et la valeur `"à pied"`.

</Indice>
<Indice>

Le tri porte sur `ecran_min`, en ordre décroissant pour que le plus grand temps arrive en première ligne.

</Indice>
<Indice>

```text
selection ← liste vide
POUR chaque eleve DE table
    SI eleve["transport"] = "à pied" ALORS
        ajouter eleve à selection
    FIN SI
FIN POUR
classement ← selection triée selon ecran_min, ordre décroissant
reponse ← numero du premier enregistrement de classement
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, afficher, trier

table = charger("classe.csv")

selection = []
for eleve in table:
    if eleve["transport"] == "à pied":
        selection.append(eleve)

classement = trier(selection, "ecran_min", decroissant=True)
afficher(classement)

reponse = classement[0]["numero"]
print("Réponse : élève n°", reponse)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, afficher, trier

table = charger("classe.csv")

selection = []
for eleve in table:
    if ...:
        selection.append(eleve)

classement = trier(selection, ..., decroissant=True)
afficher(classement)

reponse = classement[0]["numero"]
print("Réponse : élève n°", reponse)
```

</CodeDepart>
<Verification>

```python
assert len(selection) == 5 and all(e["transport"] == "à pied" for e in selection), "selection doit contenir les 5 élèves qui viennent à pied."
assert [e["numero"] for e in classement] == [18, 24, 3, 13, 6], "classement doit ranger ces élèves par ecran_min décroissant."
assert reponse == 18, "La réponse est le numéro du premier élève du classement."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-tp-6" label="6 - Comparer deux groupes" type="python">
<Fichier nom="classe.csv">
```csv
numero;ecran_min;sommeil_h;appli;transport;trajet_min
1;150;8,5;YouTube;bus;25
2;320;6,5;TikTok;vélo;10
3;90;9;Spotify;à pied;8
4;210;7,5;Snapchat;bus;35
5;275;7;TikTok;voiture;15
6;60;8,5;WhatsApp;à pied;5
7;185;8;YouTube;train;50
8;400;6;TikTok;bus;20
9;130;8;Instagram;vélo;12
10;245;7;Snapchat;bus;30
11;110;9;YouTube;voiture;20
12;300;7,5;Instagram;train;45
13;75;8,5;Spotify;à pied;6
14;230;6,5;TikTok;bus;25
15;165;8;Snapchat;vélo;15
16;350;7;YouTube;bus;40
17;95;8,5;WhatsApp;voiture;10
18;260;8;Instagram;à pied;7
19;200;7,5;YouTube;train;55
20;140;7;Snapchat;bus;30
21;285;6,5;TikTok;voiture;18
22;120;9,5;Spotify;vélo;14
23;190;8;Instagram;bus;28
24;225;7,5;YouTube;à pied;9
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
### Comparer deux groupes

Le programme répartit les élèves en deux groupes selon leur temps d'écran, puis calcule le sommeil moyen de chaque groupe. Le `else` (« sinon ») traite les élèves qui ne vérifient pas la condition.

1. **Prédire** dans quel groupe se trouve l'élève n° 1 (150 minutes d'écran), puis exécuter et relever les deux moyennes : ce sont celles calculées dans le tableur.
2. Le seuil de 240 minutes est arbitraire. Modifier le programme pour placer le seuil à **180 minutes** (3 heures), puis relever les nouvelles moyennes. L'écart entre les deux groupes change-t-il beaucoup ?

<PostIt>

- `if condition:` … `else:` … : deux cas qui se complètent
- `moyenne(groupe, "descripteur")` : moyenne arrondie au centième
- seul le seuil change

</PostIt>

<Indices>
<Indice>

Le seuil apparaît une seule fois, dans la ligne du `if`.

</Indice>
<Indice>

```text
POUR chaque eleve DE table
    SI eleve["ecran_min"] ≥ 180 ALORS
        ajouter eleve à beaucoup
    SINON
        ajouter eleve à peu
    FIN SI
FIN POUR
AFFICHER les moyennes de sommeil_h des deux groupes
```

</Indice>
</Indices>

<Correction>

```python
from outils_table import charger, moyenne

table = charger("classe.csv")

beaucoup = []
peu = []
for eleve in table:
    if eleve["ecran_min"] >= 180:
        beaucoup.append(eleve)
    else:
        peu.append(eleve)

moy_beaucoup = moyenne(beaucoup, "sommeil_h")
moy_peu = moyenne(peu, "sommeil_h")
print(len(beaucoup), "élèves au-dessus du seuil : sommeil moyen", moy_beaucoup, "h")
print(len(peu), "élèves en dessous du seuil : sommeil moyen", moy_peu, "h")
```

</Correction>
</Enonce>
<CodeDepart>

```python
from outils_table import charger, moyenne

table = charger("classe.csv")

beaucoup = []
peu = []
for eleve in table:
    if eleve["ecran_min"] >= 240:
        beaucoup.append(eleve)
    else:
        peu.append(eleve)

moy_beaucoup = moyenne(beaucoup, "sommeil_h")
moy_peu = moyenne(peu, "sommeil_h")
print(len(beaucoup), "élèves au-dessus du seuil : sommeil moyen", moy_beaucoup, "h")
print(len(peu), "élèves en dessous du seuil : sommeil moyen", moy_peu, "h")
```

</CodeDepart>
<Verification>

```python
assert len(beaucoup) == 14 and len(peu) == 10, "Avec un seuil à 180 minutes, 14 élèves sont au-dessus et 10 en dessous."
assert moy_beaucoup == 7.18 and moy_peu == 8.45, "Les moyennes doivent être recalculées avec le seuil à 180."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c2-tp-7" label="7 - Conclure" type="autre">
<Enonce>
### Conclure

Rédiger en quatre à six phrases la réponse à la question « les élèves qui passent beaucoup de temps devant un écran dorment-ils moins ? », pour cette classe :

- citer les deux moyennes obtenues avec le seuil de 240 minutes, puis avec le seuil de 180 minutes ;
- indiquer les filtres utilisés ;
- préciser au moins deux limites de cette conclusion (taille de l'échantillon, réponses déclarées, lien ou cause…).

<Correction>

Avec un seuil de 240 minutes, les 8 élèves au-dessus dorment en moyenne 6,94 h, contre 8,09 h pour les 16 autres. Avec un seuil de 180 minutes, 14 élèves dorment en moyenne 7,18 h, contre 8,45 h pour les 10 autres. Dans les deux cas, le groupe qui déclare le plus de temps d'écran déclare environ une heure de sommeil en moins. Limites : 24 réponses d'une seule classe ; réponses déclarées, pas mesurées ; la table montre un lien, pas une cause (se coucher tard peut aussi expliquer le temps d'écran) ; le seuil choisi modifie les chiffres.

</Correction>
</Enonce>
</ExerciseSection>

</ExerciseTabs>

## Pour s'entraîner : le détective CSV

La même démarche (filtres successifs sur des descripteurs) sert à retrouver un suspect parmi une centaine d'enregistrements. Suivre les étapes de l'enquête.

<CsvDetective />

> **À retenir**
> Une table se construit avec des descripteurs bien définis : une seule information, une seule unité et une seule écriture par descripteur. Pour répondre à une question, on repère les descripteurs utiles, on filtre, on trie, puis on compte ou on calcule une moyenne. La réponse vaut pour les données de la table, et un lien entre deux descripteurs ne prouve pas une cause.
