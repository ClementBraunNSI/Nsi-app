---
title: 'Dictionnaires : FoxMon'
description: Créer un jeu de créatures renards en Python, du FoxDex au moteur pygame
level: premiere
chapter: Projets
icon: "gamepad-2"
badgeId: premiere_foxmon
prerequisites:
  - projet_jeux_video
audience: public
bibliotheque: foxmon_regles
---

# <Icone nom="gamepad-2" /> Projet - FoxMon

Le but de ce projet est de programmer **FoxMon**, un jeu de capture de créatures dans l'univers du renard. Le monde de FoxMon compte **60 créatures**, toutes cousines du renard, dont **4 légendaires**. Chacune a un type (Feu, Eau, Plante… 18 types en tout), des statistiques, des attaques et parfois une évolution.

Le projet fait travailler les **listes** et les **dictionnaires** à chaque étape :

| Partie | Ce qu'on construit | Structure de données |
|---|---|---|
| 1. Le FoxDex | lire les 60 fiches, chercher, filtrer, compter | liste de dictionnaires |
| 2. Attaques et types | les dégâts selon les types | dictionnaire de dictionnaires |
| 3. Le combat | créer un FoxMon, attaquer, un duel complet | dictionnaires modifiés en place |
| 4. Expérience et évolution | monter de niveau, évoluer | boucle `while` sur un dictionnaire |
| 5. Équipe et capture | l'équipe du joueur, les Fox'Balls, le combat sauvage | listes dans un dictionnaire |
| 6. Sauvegarde | écrire et relire la partie | fichier CSV |
| Pour aller plus loin | la carte, les hautes herbes et le moteur du jeu avec pygame | liste de listes, dictionnaires de tuiles |

Les parties 1 à 6 se font dans l'éditeur du site. Chaque fonction réussie est rangée dans un fichier `foxmon_regles.py`, la bibliothèque du projet : les exercices suivants l'importent avec `from foxmon_regles import *`, au lieu de recopier tout le code, et l'onglet `foxmon_regles.py` à côté de `main.py` montre son contenu. Une fonction pas encore réussie y est remplacée par un message qui renvoie vers son exercice. La dernière partie construit le vrai jeu avec pygame, en réutilisant toutes les fonctions écrites avant : directement dans la page, ou sur l'ordinateur.

<div className="course-gallery">
  <figure><img src="/content/2/foxmon/kit/images/sprites/001.png" alt="Herbenard" width="120" height="120" /><figcaption>Herbenard · Plante</figcaption></figure>
  <figure><img src="/content/2/foxmon/kit/images/sprites/004.png" alt="Braisinard" width="120" height="120" /><figcaption>Braisinard · Feu</figcaption></figure>
  <figure><img src="/content/2/foxmon/kit/images/sprites/007.png" alt="Goutenard" width="120" height="120" /><figcaption>Goutenard · Eau</figcaption></figure>
  <figure><img src="/content/2/foxmon/kit/images/sprites/057.png" alt="Givralis" width="120" height="120" /><figcaption>Givralis · légendaire</figcaption></figure>
  <figure><img src="/content/2/foxmon/kit/images/sprites/058.png" alt="Fulgurex" width="120" height="120" /><figcaption>Fulgurex · légendaire</figcaption></figure>
  <figure><img src="/content/2/foxmon/kit/images/sprites/059.png" alt="Pyroxis" width="120" height="120" /><figcaption>Pyroxis · légendaire</figcaption></figure>
  <figure><img src="/content/2/foxmon/kit/images/sprites/060.png" alt="Kitsunea" width="120" height="120" /><figcaption>Kitsunea · légendaire</figcaption></figure>
</div>

## Les données du jeu <Icone nom="database" />

Le jeu lit trois fichiers CSV. Dans l'éditeur, ils s'affichent dans des onglets à côté de `main.py` quand un exercice en a besoin.

**`foxdex.csv`** : une ligne par créature.

```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```

| Colonne | Contenu | Type Python voulu |
|---|---|---|
| `numero` | numéro dans le FoxDex, de 1 à 60 | `int` |
| `nom` | nom de la créature | `str` |
| `type` | un des 18 types | `str` |
| `pv`, `atq`, `def`, `vit` | statistiques de base : points de vie, attaque, défense, vitesse | `int` |
| `attaques` | de 2 à 4 attaques séparées par `;` | `list` de `str` |
| `evolution` | nom de l'évolution, vide si la créature n'évolue pas | `str` |
| `niveau_evolution` | niveau à atteindre pour évoluer, `0` sans évolution | `int` |
| `habitat` | prairie, foret, lac, grotte, montagne, ruines ou sanctuaire | `str` |
| `legendaire` | `oui` ou `non` | `bool` |

**`attaques.csv`** : 75 attaques, chacune avec un type et une puissance.

```csv
nom,type,puissance
Charge,Normal,35
Flammeche,Feu,40
Tonnerre,Électrik,90
```

**`types.csv`** : la table des types. Une ligne dit combien une attaque d'un type multiplie les dégâts contre une créature d'un autre type. Seuls les multiplicateurs différents de 1 sont écrits : les 204 autres paires valent 1.

```csv
attaquant,defenseur,multiplicateur
Feu,Plante,2.0
Feu,Eau,0.5
Normal,Spectre,0
```

Les 18 types : Normal, Feu, Eau, Électrik, Plante, Glace, Combat, Poison, Sol, Vol, Psy, Insecte, Roche, Spectre, Dragon, Ténèbres, Acier, Fée.

## 1. Le FoxDex <Icone nom="book-open" />

Le FoxDex est la liste de toutes les créatures. Chaque créature y est un **dictionnaire** : une **fiche**. Les clés sont les noms des colonnes du CSV.

<ExerciseTabs courseId="proj_foxmon_dex" courseTitle="FoxMon : le FoxDex">

<ExerciseSection id="1nsi-foxmon-dex-1" label="1.1 Une fiche à la main" type="python">
<Enonce>
### Une fiche à la main

Avant de lire le fichier, écrire une fiche à la main. Voici la ligne de Herbenard dans `foxdex.csv` :

```csv
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
```

1. Créer le dictionnaire `herbenard` avec les 12 clés du tableau des colonnes, dans le bon type Python : les nombres en `int`, les attaques dans une liste `["Charge", "Liane"]`, `legendaire` à `False`.
2. Afficher la phrase `Herbenard est de type Plante et connaît 2 attaques.` en lisant les valeurs dans le dictionnaire, sans les recopier.

<PostIt>

- `fiche = {"cle": valeur, ...}` : un dictionnaire
- `fiche["cle"]` : la valeur associée à une clé
- `len(liste)` : le nombre d'éléments
- `str(5)` donne `"5"`, pour coller un nombre dans une phrase

</PostIt>

<Indices>
<Indice>

Les clés sont des chaînes : `"numero"`, `"nom"`, `"type"`, `"pv"`… La clé `"def"` s'écrit entre guillemets, comme les autres.

</Indice>
<Indice>

La phrase se construit avec `herbenard["nom"]`, `herbenard["type"]` et `len(herbenard["attaques"])`.

</Indice>
</Indices>

<Correction>

```python
herbenard = {
    "numero": 1,
    "nom": "Herbenard",
    "type": "Plante",
    "pv": 45,
    "atq": 49,
    "def": 49,
    "vit": 45,
    "attaques": ["Charge", "Liane"],
    "evolution": "Feuillenard",
    "niveau_evolution": 16,
    "habitat": "prairie",
    "legendaire": False,
}
print(herbenard["nom"] + " est de type " + herbenard["type"] + " et connaît " + str(len(herbenard["attaques"])) + " attaques.")
```

</Correction>
</Enonce>
<Verification>

```python
assert 'herbenard' in globals() and isinstance(herbenard, dict), "Le dictionnaire s'appelle herbenard."
cles = {"numero", "nom", "type", "pv", "atq", "def", "vit", "attaques", "evolution", "niveau_evolution", "habitat", "legendaire"}
assert set(herbenard) == cles, "La fiche a exactement les 12 clés du CSV."
assert herbenard["numero"] == 1 and herbenard["nom"] == "Herbenard" and herbenard["type"] == "Plante", "Numéro, nom et type."
assert (herbenard["pv"], herbenard["atq"], herbenard["def"], herbenard["vit"]) == (45, 49, 49, 45), "Les quatre statistiques sont des int : 45, 49, 49, 45."
assert herbenard["attaques"] == ["Charge", "Liane"], "Les attaques forment une liste de deux chaînes."
assert herbenard["evolution"] == "Feuillenard" and herbenard["niveau_evolution"] == 16, "Évolution en Feuillenard au niveau 16 (un int)."
assert herbenard["habitat"] == "prairie" and herbenard["legendaire"] is False, "Habitat prairie, legendaire vaut False."
assert "Herbenard est de type Plante et connaît 2 attaques." in SORTIE, "La phrase est affichée."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-dex-2" label="1.2 Lire le FoxDex" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Lire le FoxDex

Écrire la fonction `charger_foxdex(nom_fichier)` qui lit le fichier CSV et renvoie la **liste** des 60 fiches, dans l'ordre du fichier. Chaque fiche est un dictionnaire comme `herbenard` à l'exercice précédent.

Tout ce qui sort d'un CSV est une chaîne : il faut convertir.

- `numero`, `pv`, `atq`, `def`, `vit` et `niveau_evolution` en `int` ;
- `attaques` en liste, avec `split(";")` ;
- `legendaire` en booléen : `True` si la colonne vaut `"oui"`, `False` sinon.

Tester avec `foxdex = charger_foxdex("foxdex.csv")`, puis afficher `len(foxdex)` et la première fiche.

<PostIt>

- `import csv` puis `csv.DictReader(f)` : chaque ligne devient un dictionnaire de chaînes
- `with open(nom_fichier, encoding="utf-8") as f:`
- `"Charge;Liane".split(";")` donne `["Charge", "Liane"]`
- `ligne["legendaire"] == "oui"` est déjà un booléen

</PostIt>

<Indices>
<Indice>

`csv.DictReader` donne pour chaque ligne un dictionnaire dont les clés sont les noms des colonnes, mais toutes les valeurs sont des chaînes : `ligne["pv"]` vaut `"45"`, pas `45`.

</Indice>
<Indice>

Dans la boucle, construire un nouveau dictionnaire avec les valeurs converties, puis l'ajouter à la liste avec `append`.

</Indice>
<Indice>

```text
FONCTION charger_foxdex(nom_fichier)
    foxdex ← liste vide
    POUR chaque ligne du fichier CSV
        fiche ← dictionnaire construit à partir de ligne, valeurs converties
        ajouter fiche à foxdex
    RENVOYER foxdex
```

</Indice>
</Indices>

<Correction>

```python
import csv

def charger_foxdex(nom_fichier):
    foxdex = []
    with open(nom_fichier, encoding="utf-8") as f:
        for ligne in csv.DictReader(f):
            foxdex.append({
                "numero": int(ligne["numero"]),
                "nom": ligne["nom"],
                "type": ligne["type"],
                "pv": int(ligne["pv"]),
                "atq": int(ligne["atq"]),
                "def": int(ligne["def"]),
                "vit": int(ligne["vit"]),
                "attaques": ligne["attaques"].split(";"),
                "evolution": ligne["evolution"],
                "niveau_evolution": int(ligne["niveau_evolution"]),
                "habitat": ligne["habitat"],
                "legendaire": ligne["legendaire"] == "oui",
            })
    return foxdex

foxdex = charger_foxdex("foxdex.csv")
print(len(foxdex))
print(foxdex[0])
```

</Correction>
</Enonce>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
assert isinstance(fd, list) and len(fd) == 60, "charger_foxdex renvoie une liste de 60 fiches."
premiere = {"numero": 1, "nom": "Herbenard", "type": "Plante", "pv": 45, "atq": 49, "def": 49, "vit": 45, "attaques": ["Charge", "Liane"], "evolution": "Feuillenard", "niveau_evolution": 16, "habitat": "prairie", "legendaire": False}
assert fd[0] == premiere, "La première fiche est celle de Herbenard, avec les bons types."
assert fd[59]["nom"] == "Kitsunea" and fd[59]["legendaire"] is True, "La dernière fiche est Kitsunea, légendaire (True)."
assert fd[2]["evolution"] == "" and fd[2]["niveau_evolution"] == 0, "Sylvagoupil n'évolue pas : chaîne vide et 0."
assert all(isinstance(f["pv"], int) and isinstance(f["vit"], int) for f in fd), "Toutes les statistiques sont converties en int."
assert sum(1 for f in fd if f["legendaire"]) == 4, "Il y a 4 légendaires."
with open("mini.csv", "w", encoding="utf-8") as __f:
    __f.write("numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire\n7,Testinard,Eau,1,2,3,4,Ecume,,0,lac,non\n")
assert charger_foxdex("mini.csv") == [{"numero": 7, "nom": "Testinard", "type": "Eau", "pv": 1, "atq": 2, "def": 3, "vit": 4, "attaques": ["Ecume"], "evolution": "", "niveau_evolution": 0, "habitat": "lac", "legendaire": False}], "La fonction lit le fichier dont on lui donne le nom."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-dex-3" label="1.3 Chercher une fiche" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Chercher une fiche

Écrire la fonction `chercher_foxmon(foxdex, nom)` qui parcourt le FoxDex et renvoie **la fiche** (le dictionnaire) de la créature qui porte ce nom. Si aucune créature ne porte ce nom, la fonction renvoie `None`.

Tester avec `"Goupil"` puis avec `"Pikachu"`, qui n'existe pas dans le monde de FoxMon.

<PostIt>

- `for fiche in foxdex:` parcourt la liste
- `return` arrête la fonction tout de suite
- `return None` après la boucle : rien n'a été trouvé

</PostIt>

<Indices>
<Indice>

Comparer `fiche["nom"]` au nom cherché. Dès que c'est le bon, renvoyer `fiche`.

</Indice>
<Indice>

```text
FONCTION chercher_foxmon(foxdex, nom)
    POUR chaque fiche de foxdex
        SI fiche["nom"] = nom ALORS RENVOYER fiche
    RENVOYER None
```

</Indice>
</Indices>

<Correction>

```python
def chercher_foxmon(foxdex, nom):
    for fiche in foxdex:
        if fiche["nom"] == nom:
            return fiche
    return None

print(chercher_foxmon(foxdex, "Goupil"))
print(chercher_foxmon(foxdex, "Pikachu"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
assert chercher_foxmon(fd, "Goupil") is fd[10], "chercher_foxmon renvoie la fiche de Goupil, celle qui est dans la liste."
assert chercher_foxmon(fd, "Kitsunea")["numero"] == 60, "La dernière créature est trouvée aussi."
assert chercher_foxmon(fd, "Pikachu") is None, "Un nom absent : None."
assert chercher_foxmon(fd, "goupil") is None, "La comparaison est exacte, majuscules comprises."
assert chercher_foxmon([{"nom": "A"}, {"nom": "B"}], "B") == {"nom": "B"}, "La fonction cherche dans la liste qu'on lui donne."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-dex-4" label="1.4 Filtrer par type" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Filtrer par type

Écrire la fonction `foxmons_du_type(foxdex, type_cherche)` qui renvoie la **liste des noms** des créatures de ce type, dans l'ordre du FoxDex.

Exemple : `foxmons_du_type(foxdex, "Dragon")` renvoie `['Dracenard', 'Draconard', 'Wyvernard']`. Un type sans créature donne une liste vide.

Écrire la fonction de deux façons, d'abord avec une boucle et `append`, puis avec une liste en compréhension. Garder la version préférée.

<PostIt>

- `resultat.append(x)` ajoute à la fin
- liste en compréhension : `[f["nom"] for f in foxdex if condition]`

</PostIt>

<Indices>
<Indice>

On ajoute `fiche["nom"]` à la liste, pas la fiche entière.

</Indice>
<Indice>

```text
FONCTION foxmons_du_type(foxdex, type_cherche)
    noms ← liste vide
    POUR chaque fiche de foxdex
        SI fiche["type"] = type_cherche ALORS ajouter fiche["nom"] à noms
    RENVOYER noms
```

</Indice>
</Indices>

<Correction>

```python
def foxmons_du_type(foxdex, type_cherche):
    return [fiche["nom"] for fiche in foxdex if fiche["type"] == type_cherche]

print(foxmons_du_type(foxdex, "Feu"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
assert foxmons_du_type(fd, "Feu") == ['Braisinard', 'Flamrenard', 'Infernard', 'Lanternard', 'Pyroxis'], "Les 5 créatures Feu, dans l'ordre du FoxDex."
assert foxmons_du_type(fd, "Dragon") == ['Dracenard', 'Draconard', 'Wyvernard'], "Les 3 créatures Dragon."
assert foxmons_du_type(fd, "Lumière") == [], "Un type inconnu : liste vide."
assert foxmons_du_type([{"nom": "X", "type": "Eau"}], "Eau") == ["X"], "La fonction filtre la liste qu'on lui donne."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-dex-5" label="1.5 Compter les types" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Compter les types

Écrire la fonction `compter_par_type(foxdex)` qui renvoie un **dictionnaire** : chaque clé est un type, sa valeur est le nombre de créatures de ce type.

```python
>>> compter_par_type(foxdex)
{'Plante': 5, 'Feu': 5, 'Eau': 5, 'Normal': 4, ...}
```

Afficher ensuite chaque type et son nombre, une ligne par type, sous la forme `Plante : 5`.

<PostIt>

- `if cle in dico:` teste si la clé existe déjà
- `dico[cle] += 1` augmente une valeur existante
- `dico[cle] = 1` crée la clé
- `for cle, valeur in dico.items():` parcourt les paires

</PostIt>

<Indices>
<Indice>

C'est le compteur classique : on part d'un dictionnaire vide. Pour chaque fiche, si son type est déjà une clé, on ajoute 1 ; sinon on crée la clé avec la valeur 1.

</Indice>
<Indice>

```text
FONCTION compter_par_type(foxdex)
    compteur ← dictionnaire vide
    POUR chaque fiche de foxdex
        t ← fiche["type"]
        SI t est une clé de compteur ALORS compteur[t] ← compteur[t] + 1
        SINON compteur[t] ← 1
    RENVOYER compteur
```

</Indice>
</Indices>

<Correction>

```python
def compter_par_type(foxdex):
    compteur = {}
    for fiche in foxdex:
        t = fiche["type"]
        if t in compteur:
            compteur[t] += 1
        else:
            compteur[t] = 1
    return compteur

for t, nombre in compter_par_type(foxdex).items():
    print(t + " : " + str(nombre))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
c = compter_par_type(fd)
assert isinstance(c, dict) and len(c) == 18, "Les 18 types sont des clés du dictionnaire."
assert sum(c.values()) == 60, "Le total fait 60 créatures."
assert c["Eau"] == 5 and c["Dragon"] == 3 and c["Poison"] == 2, "Eau : 5, Dragon : 3, Poison : 2."
assert compter_par_type([{"type": "Feu"}, {"type": "Feu"}, {"type": "Eau"}]) == {"Feu": 2, "Eau": 1}, "Le compteur marche sur une autre liste."
assert "Plante : 5" in SORTIE and "Ténèbres : 2" in SORTIE, "Chaque type est affiché sous la forme Plante : 5."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-dex-6" label="1.6 Le meilleur" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Le meilleur dans une statistique

Écrire la fonction `meilleur(foxdex, stat)` qui renvoie la **fiche** de la créature qui a la plus grande valeur pour la statistique `stat` (`"pv"`, `"atq"`, `"def"` ou `"vit"`). En cas d'égalité, la première dans l'ordre du FoxDex gagne.

La fonction ne doit pas trier ni modifier le FoxDex, et ne pas utiliser `max`.

Afficher le nom de la créature la plus rapide, puis celui de la plus résistante (`"def"`).

<PostIt>

- `fiche[stat]` : la clé est dans une variable
- garder le champion dans une variable et le remplacer quand on trouve mieux
- `>` strict : en cas d'égalité, le premier reste

</PostIt>

<Indices>
<Indice>

Le champion de départ est la première fiche, `foxdex[0]`. On parcourt toutes les fiches et on compare `fiche[stat]` à `champion[stat]`.

</Indice>
<Indice>

```text
FONCTION meilleur(foxdex, stat)
    champion ← foxdex[0]
    POUR chaque fiche de foxdex
        SI fiche[stat] > champion[stat] ALORS champion ← fiche
    RENVOYER champion
```

</Indice>
</Indices>

<Correction>

```python
def meilleur(foxdex, stat):
    champion = foxdex[0]
    for fiche in foxdex:
        if fiche[stat] > champion[stat]:
            champion = fiche
    return champion

print(meilleur(foxdex, "vit")["nom"])
print(meilleur(foxdex, "def")["nom"])
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
noms = [f["nom"] for f in fd]
assert meilleur(fd, "vit")["nom"] == "Kitsunea", "La plus rapide : Kitsunea (130)."
assert meilleur(fd, "def")["nom"] == "Acierenard", "La meilleure défense : Acierenard (140)."
assert meilleur(fd, "atq")["nom"] == "Wyvernard" and meilleur(fd, "pv")["nom"] == "Dormenard", "Attaque : Wyvernard, PV : Dormenard."
assert meilleur(fd, "pv") is fd[48], "La fonction renvoie la fiche du FoxDex elle-même."
assert [f["nom"] for f in fd] == noms, "Le FoxDex garde son ordre : pas de tri."
assert meilleur([{"nom": "A", "vit": 5}, {"nom": "B", "vit": 5}], "vit")["nom"] == "A", "En cas d'égalité, la première fiche gagne."
assert "max(" not in PROGRAMME.replace("max(0", ""), "Sans la fonction max."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-dex-7" label="1.7 Moyennes et légendaires" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Moyennes et légendaires

1. Écrire la fonction `moyenne(foxdex, stat)` qui renvoie la moyenne de la statistique `stat` sur toutes les fiches, arrondie à un chiffre après la virgule avec `round(valeur, 1)`.
2. Écrire la fonction `legendaires(foxdex)` qui renvoie la liste des noms des créatures légendaires, avec une liste en compréhension.

Afficher la vitesse moyenne et la liste des légendaires.

<PostIt>

- moyenne = somme ÷ nombre de valeurs
- `round(69.75, 1)` donne `69.8`
- `fiche["legendaire"]` est déjà un booléen : `if fiche["legendaire"]`

</PostIt>

<Correction>

```python
def moyenne(foxdex, stat):
    total = 0
    for fiche in foxdex:
        total += fiche[stat]
    return round(total / len(foxdex), 1)


def legendaires(foxdex):
    return [fiche["nom"] for fiche in foxdex if fiche["legendaire"]]

print(moyenne(foxdex, "vit"))
print(legendaires(foxdex))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
assert moyenne(fd, "vit") == 69.8, "Vitesse moyenne : 69.8."
assert moyenne(fd, "pv") == 60.1 and moyenne(fd, "def") == 67.4, "PV moyens : 60.1, défense moyenne : 67.4."
assert moyenne([{"atq": 1}, {"atq": 2}], "atq") == 1.5, "La moyenne marche sur une autre liste."
assert legendaires(fd) == ['Givralis', 'Fulgurex', 'Pyroxis', 'Kitsunea'], "Les 4 légendaires, dans l'ordre."
assert legendaires([{"nom": "A", "legendaire": False}]) == [], "Aucune légende : liste vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-dex-8" label="1.8 Chaîne d'évolution" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Chaîne d'évolution

Herbenard évolue en Feuillenard, qui évolue en Sylvagoupil, qui n'évolue plus. Écrire la fonction `chaine_evolution(foxdex, nom)` qui renvoie la liste des noms de toute la chaîne, en partant de `nom`.

```python
>>> chaine_evolution(foxdex, "Herbenard")
['Herbenard', 'Feuillenard', 'Sylvagoupil']
>>> chaine_evolution(foxdex, "Draconard")
['Draconard', 'Wyvernard']
>>> chaine_evolution(foxdex, "Marenard")
['Marenard']
```

On suppose que `nom` existe dans le FoxDex. On ne sait pas à l'avance combien de fois on va évoluer : c'est une boucle `while`.

<PostIt>

- `while condition:` répète tant que la condition est vraie
- une fiche sans évolution a `"evolution"` égal à `""`
- `chercher_foxmon` est déjà écrite

</PostIt>

<Indices>
<Indice>

On part de la fiche de `nom`. Tant que sa clé `"evolution"` n'est pas vide, on ajoute ce nom à la chaîne, puis on passe à la fiche de l'évolution.

</Indice>
<Indice>

```text
FONCTION chaine_evolution(foxdex, nom)
    chaine ← [nom]
    fiche ← chercher_foxmon(foxdex, nom)
    TANT QUE fiche["evolution"] ≠ ""
        ajouter fiche["evolution"] à chaine
        fiche ← chercher_foxmon(foxdex, fiche["evolution"])
    RENVOYER chaine
```

</Indice>
</Indices>

<Correction>

```python
def chaine_evolution(foxdex, nom):
    chaine = [nom]
    fiche = chercher_foxmon(foxdex, nom)
    while fiche["evolution"] != "":
        chaine.append(fiche["evolution"])
        fiche = chercher_foxmon(foxdex, fiche["evolution"])
    return chaine

print(chaine_evolution(foxdex, "Larvenard"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
assert chaine_evolution(fd, "Herbenard") == ['Herbenard', 'Feuillenard', 'Sylvagoupil'], "Herbenard : trois stades."
assert chaine_evolution(fd, "Larvenard") == ['Larvenard', 'Cocoonard', 'Papillenard'], "Larvenard : trois stades."
assert chaine_evolution(fd, "Draconard") == ['Draconard', 'Wyvernard'], "On part du nom donné, pas du premier stade."
assert chaine_evolution(fd, "Marenard") == ['Marenard'], "Une créature sans évolution : une chaîne d'un seul nom."
mini = [{"nom": "A", "evolution": "B"}, {"nom": "B", "evolution": "C"}, {"nom": "C", "evolution": "D"}, {"nom": "D", "evolution": ""}]
assert chaine_evolution(mini, "A") == ["A", "B", "C", "D"], "Une chaîne de quatre stades marche aussi."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-dex-9" label="1.9 La fiche du FoxDex" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### La fiche du FoxDex

Écrire la procédure `afficher_fiche(fiche)` qui affiche une fiche sur quatre lignes, exactement comme ceci :

```text
#001 Herbenard (Plante)
PV 45 | ATQ 49 | DEF 49 | VIT 45
Attaques : Charge, Liane
Évolue en Feuillenard au niveau 16
```

- Le numéro s'écrit sur trois chiffres : `#001`, `#045`, `#060`.
- Les attaques sont séparées par une virgule et une espace.
- La dernière ligne vaut `Évolue en … au niveau …` si la créature évolue, `Forme finale (légendaire)` pour un légendaire, et `Forme finale` sinon.

Afficher les fiches de Herbenard, Marenard et Kitsunea.

<PostIt>

- `str(7).zfill(3)` donne `"007"`
- `", ".join(["Charge", "Liane"])` donne `"Charge, Liane"`
- `if … elif … else`

</PostIt>

<Indices>
<Indice>

La première ligne est `"#" + numéro sur 3 chiffres + " " + nom + " (" + type + ")"`.

</Indice>
<Indice>

Pour la dernière ligne, tester d'abord `fiche["evolution"] != ""`, puis `fiche["legendaire"]`.

</Indice>
</Indices>

<Correction>

```python
def afficher_fiche(fiche):
    print("#" + str(fiche["numero"]).zfill(3) + " " + fiche["nom"] + " (" + fiche["type"] + ")")
    print("PV " + str(fiche["pv"]) + " | ATQ " + str(fiche["atq"]) + " | DEF " + str(fiche["def"]) + " | VIT " + str(fiche["vit"]))
    print("Attaques : " + ", ".join(fiche["attaques"]))
    if fiche["evolution"] != "":
        print("Évolue en " + fiche["evolution"] + " au niveau " + str(fiche["niveau_evolution"]))
    elif fiche["legendaire"]:
        print("Forme finale (légendaire)")
    else:
        print("Forme finale")

afficher_fiche(chercher_foxmon(foxdex, "Herbenard"))
afficher_fiche(chercher_foxmon(foxdex, "Marenard"))
afficher_fiche(chercher_foxmon(foxdex, "Kitsunea"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
import io, contextlib
def _sortie(fonction, *arguments):
    tampon = io.StringIO()
    with contextlib.redirect_stdout(tampon):
        fonction(*arguments)
    return tampon.getvalue().strip().splitlines()
fd = charger_foxdex("foxdex.csv")
lignes = _sortie(afficher_fiche, fd[0])
assert lignes[0] == "#001 Herbenard (Plante)", "Première ligne : #001 Herbenard (Plante)"
assert lignes[1] == "PV 45 | ATQ 49 | DEF 49 | VIT 45", "Deuxième ligne : les quatre statistiques."
assert lignes[2] == "Attaques : Charge, Liane", "Troisième ligne : les attaques séparées par des virgules."
assert lignes[3] == "Évolue en Feuillenard au niveau 16", "Quatrième ligne : l'évolution."
assert len(lignes) == 4, "La fiche tient sur quatre lignes."
assert _sortie(afficher_fiche, fd[44])[3] == "Forme finale", "Marenard : Forme finale."
assert _sortie(afficher_fiche, fd[44])[0] == "#045 Marenard (Eau)", "Le numéro 45 s'écrit #045."
assert _sortie(afficher_fiche, fd[59])[3] == "Forme finale (légendaire)", "Kitsunea : Forme finale (légendaire)."
assert _sortie(afficher_fiche, fd[59])[2] == "Attaques : Psyko, Rafale Psy, Eclat Magique, Ball'Ombre", "Quatre attaques séparées par des virgules."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## 2. Attaques et types <Icone nom="zap" />

Une attaque a un type et une puissance. Les dégâts dépendent du type de l'attaque face au type de la cible : une attaque Feu fait deux fois plus mal à une créature Plante, deux fois moins à une créature Eau, et une attaque Normal ne touche pas du tout un Spectre.

Pour retrouver une attaque par son nom sans parcourir une liste, on range les attaques dans un **dictionnaire** dont les clés sont les noms. La table des types devient un **dictionnaire de dictionnaires** : `table["Feu"]["Plante"]` vaut `2.0`.

<ExerciseTabs courseId="proj_foxmon_types" courseTitle="FoxMon : attaques et types">

<ExerciseSection id="1nsi-foxmon-types-1" label="2.1 Le dictionnaire des attaques" type="python">
<Fichier nom="attaques.csv">
```csv
nom,type,puissance
Charge,Normal,35
Griffe,Normal,40
Vive-Attaque,Normal,40
Ecras'Face,Normal,40
Coupe,Normal,50
Croc Fatal,Normal,65
Coup d'Boule,Normal,70
Hyper Croc,Normal,80
Coupe-Vent,Normal,80
Souplesse,Normal,80
Force,Normal,80
Plaquage,Normal,85
Bombe Oeuf,Normal,100
Mega-Pied,Normal,120
Ultralaser,Normal,150
Double Pied,Combat,30
Poing Karate,Combat,50
Balayage,Combat,50
Pied Saute,Combat,70
Pied Voltige,Combat,85
Flammeche,Feu,40
Danse Flamme,Feu,35
Poing De Feu,Feu,75
Lance-Flammes,Feu,90
Deflagration,Feu,110
Ecume,Eau,40
Pistolet a O,Eau,40
Bulle d'O,Eau,40
Surf,Eau,90
Hydro Canon,Eau,110
Liane,Plante,35
Fouet Lianes,Plante,45
Tranch'Herbe,Plante,55
Danse-Fleur,Plante,70
Lance-Soleil,Plante,120
Eclair,Électrik,40
Onde de Choc,Électrik,60
Poing Eclair,Électrik,75
Tonnerre,Électrik,90
Fatal-Foudre,Électrik,110
Vent Glace,Glace,55
Poing Glace,Glace,75
Laser Glace,Glace,90
Blizzard,Glace,110
Dard-Venin,Poison,15
Detritus,Poison,65
Bombe Beurk,Poison,90
Tir de Boue,Sol,55
Osmerang,Sol,50
Seisme,Sol,100
Tornade,Vol,40
Cru-Aile,Vol,60
Aeropique,Vol,60
Lame d'Air,Vol,75
Vol,Vol,90
Choc Mental,Psy,50
Rafale Psy,Psy,65
Psyko,Psy,90
Dard-Nuee,Insecte,14
Piqure,Insecte,15
Double-Dard,Insecte,25
Plaie-Croix,Insecte,80
Jet-Pierres,Roche,50
Rayon Gemme,Roche,70
Eboulement,Roche,75
Lechouille,Spectre,30
Ball'Ombre,Spectre,80
Draco-Souffle,Dragon,60
Draco-Griffe,Dragon,80
Morsure,Ténèbres,60
Croc de Mort,Ténèbres,80
Griffe Acier,Acier,50
Tete de Fer,Acier,80
Vent Feerique,Fée,40
Eclat Magique,Fée,80
```
</Fichier>
<Enonce>
### Le dictionnaire des attaques

Écrire la fonction `charger_attaques(nom_fichier)` qui lit `attaques.csv` et renvoie un dictionnaire :

- la clé est le nom de l'attaque ;
- la valeur est un petit dictionnaire `{"type": ..., "puissance": ...}`, la puissance en `int`.

```python
>>> attaques = charger_attaques("attaques.csv")
>>> attaques["Tonnerre"]
{'type': 'Électrik', 'puissance': 90}
>>> attaques["Tonnerre"]["puissance"]
90
```

<PostIt>

- `dico[cle] = valeur` ajoute une paire
- une valeur peut elle-même être un dictionnaire
- `dico[cle1][cle2]` lit dans le dictionnaire intérieur

</PostIt>

<Indices>
<Indice>

On part d'un dictionnaire vide. Pour chaque ligne du CSV : `attaques[ligne["nom"]] = {"type": ligne["type"], "puissance": int(ligne["puissance"])}`.

</Indice>
</Indices>

<Correction>

```python
import csv

def charger_attaques(nom_fichier):
    attaques = {}
    with open(nom_fichier, encoding="utf-8") as f:
        for ligne in csv.DictReader(f):
            attaques[ligne["nom"]] = {"type": ligne["type"], "puissance": int(ligne["puissance"])}
    return attaques

attaques = charger_attaques("attaques.csv")
print(attaques["Tonnerre"])
```

</Correction>
</Enonce>
<Verification>

```python
at = charger_attaques("attaques.csv")
assert isinstance(at, dict) and len(at) == 75, "Un dictionnaire de 75 attaques."
assert at["Tonnerre"] == {"type": "Électrik", "puissance": 90}, "Tonnerre : type Électrik, puissance 90."
assert at["Charge"]["puissance"] == 35 and at["Charge"]["type"] == "Normal", "Charge : Normal, 35."
assert all(isinstance(a["puissance"], int) for a in at.values()), "Toutes les puissances sont des int."
with open("mini.csv", "w", encoding="utf-8") as __f:
    __f.write("nom,type,puissance\nSouffle,Vol,12\n")
assert charger_attaques("mini.csv") == {"Souffle": {"type": "Vol", "puissance": 12}}, "La fonction lit le fichier dont on lui donne le nom."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-types-2" label="2.2 Parcourir les attaques" type="python">
<Fichier nom="attaques.csv">
```csv
nom,type,puissance
Charge,Normal,35
Griffe,Normal,40
Vive-Attaque,Normal,40
Ecras'Face,Normal,40
Coupe,Normal,50
Croc Fatal,Normal,65
Coup d'Boule,Normal,70
Hyper Croc,Normal,80
Coupe-Vent,Normal,80
Souplesse,Normal,80
Force,Normal,80
Plaquage,Normal,85
Bombe Oeuf,Normal,100
Mega-Pied,Normal,120
Ultralaser,Normal,150
Double Pied,Combat,30
Poing Karate,Combat,50
Balayage,Combat,50
Pied Saute,Combat,70
Pied Voltige,Combat,85
Flammeche,Feu,40
Danse Flamme,Feu,35
Poing De Feu,Feu,75
Lance-Flammes,Feu,90
Deflagration,Feu,110
Ecume,Eau,40
Pistolet a O,Eau,40
Bulle d'O,Eau,40
Surf,Eau,90
Hydro Canon,Eau,110
Liane,Plante,35
Fouet Lianes,Plante,45
Tranch'Herbe,Plante,55
Danse-Fleur,Plante,70
Lance-Soleil,Plante,120
Eclair,Électrik,40
Onde de Choc,Électrik,60
Poing Eclair,Électrik,75
Tonnerre,Électrik,90
Fatal-Foudre,Électrik,110
Vent Glace,Glace,55
Poing Glace,Glace,75
Laser Glace,Glace,90
Blizzard,Glace,110
Dard-Venin,Poison,15
Detritus,Poison,65
Bombe Beurk,Poison,90
Tir de Boue,Sol,55
Osmerang,Sol,50
Seisme,Sol,100
Tornade,Vol,40
Cru-Aile,Vol,60
Aeropique,Vol,60
Lame d'Air,Vol,75
Vol,Vol,90
Choc Mental,Psy,50
Rafale Psy,Psy,65
Psyko,Psy,90
Dard-Nuee,Insecte,14
Piqure,Insecte,15
Double-Dard,Insecte,25
Plaie-Croix,Insecte,80
Jet-Pierres,Roche,50
Rayon Gemme,Roche,70
Eboulement,Roche,75
Lechouille,Spectre,30
Ball'Ombre,Spectre,80
Draco-Souffle,Dragon,60
Draco-Griffe,Dragon,80
Morsure,Ténèbres,60
Croc de Mort,Ténèbres,80
Griffe Acier,Acier,50
Tete de Fer,Acier,80
Vent Feerique,Fée,40
Eclat Magique,Fée,80
```
</Fichier>
<Enonce>
### Parcourir les attaques

1. Écrire la fonction `attaques_du_type(attaques, type_cherche)` qui renvoie la liste des noms des attaques de ce type, dans l'ordre du dictionnaire.
2. Écrire la fonction `plus_puissante(attaques)` qui renvoie le **nom** de l'attaque la plus puissante.

Les deux fonctions parcourent le dictionnaire avec `.items()`, qui donne à chaque tour la clé et la valeur.

<PostIt>

- `for nom, attaque in attaques.items():`
- `nom` : la clé, `attaque` : le dictionnaire `{"type": ..., "puissance": ...}`
- `attaque["type"]`, `attaque["puissance"]`

</PostIt>

<Indices>
<Indice>

Pour `plus_puissante`, garder le nom de la meilleure attaque trouvée jusque-là. Au départ, on peut prendre `None` et remplacer dès le premier tour.

</Indice>
<Indice>

```text
FONCTION plus_puissante(attaques)
    meilleure ← None
    POUR chaque (nom, attaque) de attaques
        SI meilleure = None OU attaque["puissance"] > attaques[meilleure]["puissance"]
            meilleure ← nom
    RENVOYER meilleure
```

</Indice>
</Indices>

<Correction>

```python
def attaques_du_type(attaques, type_cherche):
    return [nom for nom, attaque in attaques.items() if attaque["type"] == type_cherche]


def plus_puissante(attaques):
    meilleure = None
    for nom, attaque in attaques.items():
        if meilleure is None or attaque["puissance"] > attaques[meilleure]["puissance"]:
            meilleure = nom
    return meilleure

print(attaques_du_type(attaques, "Dragon"))
print(plus_puissante(attaques))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

attaques = charger_attaques("attaques.csv")
```

</CodeDepart>
<Verification>

```python
at = charger_attaques("attaques.csv")
assert attaques_du_type(at, "Dragon") == ["Draco-Souffle", "Draco-Griffe"], "Les deux attaques Dragon, dans l'ordre."
assert attaques_du_type(at, "Fée") == ["Vent Feerique", "Eclat Magique"], "Les deux attaques Fée."
assert attaques_du_type(at, "Lumière") == [], "Un type sans attaque : liste vide."
assert plus_puissante(at) == "Ultralaser", "L'attaque la plus puissante est Ultralaser (150)."
assert plus_puissante({"A": {"type": "Eau", "puissance": 3}, "B": {"type": "Feu", "puissance": 9}}) == "B", "plus_puissante renvoie un nom."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-types-3" label="2.3 La table des types" type="python">
<Fichier nom="types.csv">
```csv
attaquant,defenseur,multiplicateur
Normal,Roche,0.5
Normal,Acier,0.5
Normal,Spectre,0
Feu,Feu,0.5
Feu,Eau,0.5
Feu,Plante,2
Feu,Glace,2
Feu,Insecte,2
Feu,Roche,0.5
Feu,Dragon,0.5
Feu,Acier,2
Eau,Feu,2
Eau,Eau,0.5
Eau,Plante,0.5
Eau,Sol,2
Eau,Roche,2
Eau,Dragon,0.5
Électrik,Eau,2
Électrik,Électrik,0.5
Électrik,Plante,0.5
Électrik,Sol,0
Électrik,Vol,2
Électrik,Dragon,0.5
Plante,Feu,0.5
Plante,Eau,2
Plante,Plante,0.5
Plante,Poison,0.5
Plante,Sol,2
Plante,Vol,0.5
Plante,Insecte,0.5
Plante,Roche,2
Plante,Dragon,0.5
Plante,Acier,0.5
Glace,Feu,0.5
Glace,Eau,0.5
Glace,Plante,2
Glace,Glace,0.5
Glace,Sol,2
Glace,Vol,2
Glace,Dragon,2
Glace,Acier,0.5
Combat,Normal,2
Combat,Glace,2
Combat,Poison,0.5
Combat,Vol,0.5
Combat,Psy,0.5
Combat,Insecte,0.5
Combat,Roche,2
Combat,Spectre,0
Combat,Ténèbres,2
Combat,Acier,2
Combat,Fée,0.5
Poison,Plante,2
Poison,Poison,0.5
Poison,Sol,0.5
Poison,Roche,0.5
Poison,Spectre,0.5
Poison,Acier,0
Poison,Fée,2
Sol,Feu,2
Sol,Électrik,2
Sol,Plante,0.5
Sol,Poison,2
Sol,Vol,0
Sol,Insecte,0.5
Sol,Roche,2
Sol,Acier,2
Vol,Électrik,0.5
Vol,Plante,2
Vol,Combat,2
Vol,Insecte,2
Vol,Roche,0.5
Vol,Acier,0.5
Psy,Combat,2
Psy,Poison,2
Psy,Psy,0.5
Psy,Ténèbres,0
Psy,Acier,0.5
Insecte,Feu,0.5
Insecte,Plante,2
Insecte,Combat,0.5
Insecte,Poison,0.5
Insecte,Vol,0.5
Insecte,Psy,2
Insecte,Spectre,0.5
Insecte,Ténèbres,2
Insecte,Acier,0.5
Insecte,Fée,0.5
Roche,Feu,2
Roche,Glace,2
Roche,Combat,0.5
Roche,Sol,0.5
Roche,Vol,2
Roche,Insecte,2
Roche,Acier,0.5
Spectre,Normal,0
Spectre,Psy,2
Spectre,Spectre,2
Spectre,Ténèbres,0.5
Dragon,Dragon,2
Dragon,Acier,0.5
Dragon,Fée,0
Ténèbres,Combat,0.5
Ténèbres,Psy,2
Ténèbres,Spectre,2
Ténèbres,Ténèbres,0.5
Ténèbres,Fée,0.5
Acier,Feu,0.5
Acier,Eau,0.5
Acier,Électrik,0.5
Acier,Glace,2
Acier,Roche,2
Acier,Acier,0.5
Acier,Fée,2
Fée,Feu,0.5
Fée,Combat,2
Fée,Poison,0.5
Fée,Dragon,2
Fée,Ténèbres,2
Fée,Acier,0.5
```
</Fichier>
<Enonce>
### La table des types

Écrire la fonction `charger_types(nom_fichier)` qui lit `types.csv` et renvoie un dictionnaire de dictionnaires :

```python
>>> table = charger_types("types.csv")
>>> table["Feu"]
{'Feu': 0.5, 'Eau': 0.5, 'Plante': 2.0, 'Glace': 2.0, 'Insecte': 2.0, 'Roche': 0.5, 'Dragon': 0.5, 'Acier': 2.0}
>>> table["Feu"]["Plante"]
2.0
```

La première fois qu'un type attaquant apparaît, il faut créer son dictionnaire intérieur vide avant d'y ranger quoi que ce soit. Les multiplicateurs sont des `float`.

<PostIt>

- `if cle not in dico: dico[cle] = {}`
- `table[att][dfs] = valeur` range dans le dictionnaire intérieur
- `float("0.5")` donne `0.5`

</PostIt>

<Indices>
<Indice>

Écrire `table[ligne["attaquant"]][ligne["defenseur"]] = …` sans avoir créé `table[ligne["attaquant"]]` provoque une `KeyError`.

</Indice>
<Indice>

```text
FONCTION charger_types(nom_fichier)
    table ← dictionnaire vide
    POUR chaque ligne du CSV
        att ← ligne["attaquant"]
        SI att n'est pas une clé de table ALORS table[att] ← dictionnaire vide
        table[att][ligne["defenseur"]] ← float(ligne["multiplicateur"])
    RENVOYER table
```

</Indice>
</Indices>

<Correction>

```python
import csv

def charger_types(nom_fichier):
    table = {}
    with open(nom_fichier, encoding="utf-8") as f:
        for ligne in csv.DictReader(f):
            attaquant = ligne["attaquant"]
            if attaquant not in table:
                table[attaquant] = {}
            table[attaquant][ligne["defenseur"]] = float(ligne["multiplicateur"])
    return table

table = charger_types("types.csv")
print(table["Feu"])
```

</Correction>
</Enonce>
<Verification>

```python
tb = charger_types("types.csv")
assert isinstance(tb, dict) and len(tb) == 18, "Les 18 types attaquants sont des clés."
assert tb["Feu"]["Plante"] == 2.0 and tb["Feu"]["Eau"] == 0.5, "Feu contre Plante : 2.0, contre Eau : 0.5."
assert tb["Normal"]["Spectre"] == 0 and isinstance(tb["Normal"]["Spectre"], float), "Normal contre Spectre : 0.0, un float."
assert "Plante" not in tb["Normal"], "Seuls les multiplicateurs écrits dans le fichier sont rangés."
assert sum(len(d) for d in tb.values()) == 120, "Le fichier contient 120 multiplicateurs."
with open("mini.csv", "w", encoding="utf-8") as __f:
    __f.write("attaquant,defenseur,multiplicateur\nEau,Feu,2\nEau,Plante,0.5\n")
assert charger_types("mini.csv") == {"Eau": {"Feu": 2.0, "Plante": 0.5}}, "La fonction lit le fichier dont on lui donne le nom."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-types-4" label="2.4 L'efficacité" type="python">
<Fichier nom="types.csv">
```csv
attaquant,defenseur,multiplicateur
Normal,Roche,0.5
Normal,Acier,0.5
Normal,Spectre,0
Feu,Feu,0.5
Feu,Eau,0.5
Feu,Plante,2
Feu,Glace,2
Feu,Insecte,2
Feu,Roche,0.5
Feu,Dragon,0.5
Feu,Acier,2
Eau,Feu,2
Eau,Eau,0.5
Eau,Plante,0.5
Eau,Sol,2
Eau,Roche,2
Eau,Dragon,0.5
Électrik,Eau,2
Électrik,Électrik,0.5
Électrik,Plante,0.5
Électrik,Sol,0
Électrik,Vol,2
Électrik,Dragon,0.5
Plante,Feu,0.5
Plante,Eau,2
Plante,Plante,0.5
Plante,Poison,0.5
Plante,Sol,2
Plante,Vol,0.5
Plante,Insecte,0.5
Plante,Roche,2
Plante,Dragon,0.5
Plante,Acier,0.5
Glace,Feu,0.5
Glace,Eau,0.5
Glace,Plante,2
Glace,Glace,0.5
Glace,Sol,2
Glace,Vol,2
Glace,Dragon,2
Glace,Acier,0.5
Combat,Normal,2
Combat,Glace,2
Combat,Poison,0.5
Combat,Vol,0.5
Combat,Psy,0.5
Combat,Insecte,0.5
Combat,Roche,2
Combat,Spectre,0
Combat,Ténèbres,2
Combat,Acier,2
Combat,Fée,0.5
Poison,Plante,2
Poison,Poison,0.5
Poison,Sol,0.5
Poison,Roche,0.5
Poison,Spectre,0.5
Poison,Acier,0
Poison,Fée,2
Sol,Feu,2
Sol,Électrik,2
Sol,Plante,0.5
Sol,Poison,2
Sol,Vol,0
Sol,Insecte,0.5
Sol,Roche,2
Sol,Acier,2
Vol,Électrik,0.5
Vol,Plante,2
Vol,Combat,2
Vol,Insecte,2
Vol,Roche,0.5
Vol,Acier,0.5
Psy,Combat,2
Psy,Poison,2
Psy,Psy,0.5
Psy,Ténèbres,0
Psy,Acier,0.5
Insecte,Feu,0.5
Insecte,Plante,2
Insecte,Combat,0.5
Insecte,Poison,0.5
Insecte,Vol,0.5
Insecte,Psy,2
Insecte,Spectre,0.5
Insecte,Ténèbres,2
Insecte,Acier,0.5
Insecte,Fée,0.5
Roche,Feu,2
Roche,Glace,2
Roche,Combat,0.5
Roche,Sol,0.5
Roche,Vol,2
Roche,Insecte,2
Roche,Acier,0.5
Spectre,Normal,0
Spectre,Psy,2
Spectre,Spectre,2
Spectre,Ténèbres,0.5
Dragon,Dragon,2
Dragon,Acier,0.5
Dragon,Fée,0
Ténèbres,Combat,0.5
Ténèbres,Psy,2
Ténèbres,Spectre,2
Ténèbres,Ténèbres,0.5
Ténèbres,Fée,0.5
Acier,Feu,0.5
Acier,Eau,0.5
Acier,Électrik,0.5
Acier,Glace,2
Acier,Roche,2
Acier,Acier,0.5
Acier,Fée,2
Fée,Feu,0.5
Fée,Combat,2
Fée,Poison,0.5
Fée,Dragon,2
Fée,Ténèbres,2
Fée,Acier,0.5
```
</Fichier>
<Enonce>
### L'efficacité

Écrire la fonction `efficacite(table, type_attaque, type_defenseur)` qui renvoie le multiplicateur d'une attaque de type `type_attaque` contre une créature de type `type_defenseur`.

Quand la paire n'est pas dans la table, le multiplicateur vaut `1.0`. Ce cas est le plus fréquent : la fonction ne doit jamais provoquer de `KeyError`, même pour un type attaquant absent de la table.

```python
>>> efficacite(table, "Feu", "Plante")
2.0
>>> efficacite(table, "Feu", "Normal")
1.0
```

<PostIt>

- `dico.get(cle, defaut)` : la valeur, ou `defaut` si la clé est absente
- `dico.get(cle, {})` donne un dictionnaire vide quand la clé manque
- les deux s'enchaînent : `table.get(a, {}).get(b, 1.0)`

</PostIt>

<Indices>
<Indice>

Avec des `if` : si `type_attaque` est une clé de `table` et si `type_defenseur` est une clé de `table[type_attaque]`, renvoyer la valeur ; sinon renvoyer `1.0`.

</Indice>
</Indices>

<Correction>

```python
def efficacite(table, type_attaque, type_defenseur):
    return table.get(type_attaque, {}).get(type_defenseur, 1.0)

print(efficacite(table, "Feu", "Plante"))
print(efficacite(table, "Feu", "Normal"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

table = charger_types("types.csv")
```

</CodeDepart>
<Verification>

```python
tb = charger_types("types.csv")
assert efficacite(tb, "Feu", "Plante") == 2.0, "Feu contre Plante : 2.0."
assert efficacite(tb, "Eau", "Eau") == 0.5, "Eau contre Eau : 0.5."
assert efficacite(tb, "Électrik", "Sol") == 0, "Électrik contre Sol : 0."
assert efficacite(tb, "Feu", "Normal") == 1.0, "Une paire absente de la table : 1.0."
assert efficacite(tb, "Lumière", "Feu") == 1.0, "Un type attaquant absent : 1.0, sans KeyError."
avant = sum(len(d) for d in tb.values())
efficacite(tb, "Feu", "Normal")
assert sum(len(d) for d in tb.values()) == avant and "Lumière" not in tb, "La fonction ne modifie pas la table."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-types-5" label="2.5 Faiblesses et immunités" type="python">
<Fichier nom="types.csv">
```csv
attaquant,defenseur,multiplicateur
Normal,Roche,0.5
Normal,Acier,0.5
Normal,Spectre,0
Feu,Feu,0.5
Feu,Eau,0.5
Feu,Plante,2
Feu,Glace,2
Feu,Insecte,2
Feu,Roche,0.5
Feu,Dragon,0.5
Feu,Acier,2
Eau,Feu,2
Eau,Eau,0.5
Eau,Plante,0.5
Eau,Sol,2
Eau,Roche,2
Eau,Dragon,0.5
Électrik,Eau,2
Électrik,Électrik,0.5
Électrik,Plante,0.5
Électrik,Sol,0
Électrik,Vol,2
Électrik,Dragon,0.5
Plante,Feu,0.5
Plante,Eau,2
Plante,Plante,0.5
Plante,Poison,0.5
Plante,Sol,2
Plante,Vol,0.5
Plante,Insecte,0.5
Plante,Roche,2
Plante,Dragon,0.5
Plante,Acier,0.5
Glace,Feu,0.5
Glace,Eau,0.5
Glace,Plante,2
Glace,Glace,0.5
Glace,Sol,2
Glace,Vol,2
Glace,Dragon,2
Glace,Acier,0.5
Combat,Normal,2
Combat,Glace,2
Combat,Poison,0.5
Combat,Vol,0.5
Combat,Psy,0.5
Combat,Insecte,0.5
Combat,Roche,2
Combat,Spectre,0
Combat,Ténèbres,2
Combat,Acier,2
Combat,Fée,0.5
Poison,Plante,2
Poison,Poison,0.5
Poison,Sol,0.5
Poison,Roche,0.5
Poison,Spectre,0.5
Poison,Acier,0
Poison,Fée,2
Sol,Feu,2
Sol,Électrik,2
Sol,Plante,0.5
Sol,Poison,2
Sol,Vol,0
Sol,Insecte,0.5
Sol,Roche,2
Sol,Acier,2
Vol,Électrik,0.5
Vol,Plante,2
Vol,Combat,2
Vol,Insecte,2
Vol,Roche,0.5
Vol,Acier,0.5
Psy,Combat,2
Psy,Poison,2
Psy,Psy,0.5
Psy,Ténèbres,0
Psy,Acier,0.5
Insecte,Feu,0.5
Insecte,Plante,2
Insecte,Combat,0.5
Insecte,Poison,0.5
Insecte,Vol,0.5
Insecte,Psy,2
Insecte,Spectre,0.5
Insecte,Ténèbres,2
Insecte,Acier,0.5
Insecte,Fée,0.5
Roche,Feu,2
Roche,Glace,2
Roche,Combat,0.5
Roche,Sol,0.5
Roche,Vol,2
Roche,Insecte,2
Roche,Acier,0.5
Spectre,Normal,0
Spectre,Psy,2
Spectre,Spectre,2
Spectre,Ténèbres,0.5
Dragon,Dragon,2
Dragon,Acier,0.5
Dragon,Fée,0
Ténèbres,Combat,0.5
Ténèbres,Psy,2
Ténèbres,Spectre,2
Ténèbres,Ténèbres,0.5
Ténèbres,Fée,0.5
Acier,Feu,0.5
Acier,Eau,0.5
Acier,Électrik,0.5
Acier,Glace,2
Acier,Roche,2
Acier,Acier,0.5
Acier,Fée,2
Fée,Feu,0.5
Fée,Combat,2
Fée,Poison,0.5
Fée,Dragon,2
Fée,Ténèbres,2
Fée,Acier,0.5
```
</Fichier>
<Enonce>
### Faiblesses et immunités

La table est rangée par type **attaquant**. Pour connaître les faiblesses d'un type **défenseur**, il faut regarder dans tous les dictionnaires intérieurs.

1. Écrire la fonction `faiblesses(table, type_defenseur)` qui renvoie la liste des types d'attaque qui font **2 fois** plus de dégâts à ce type, dans l'ordre de la table.
2. Écrire la fonction `immunites(table, type_defenseur)` qui renvoie la liste des types d'attaque qui ne lui font **aucun** dégât (multiplicateur 0).

```python
>>> faiblesses(table, "Plante")
['Feu', 'Glace', 'Poison', 'Vol', 'Insecte']
>>> immunites(table, "Spectre")
['Normal', 'Combat']
```

<PostIt>

- `for type_attaque, multiplicateurs in table.items():`
- `multiplicateurs` est le dictionnaire intérieur d'un type attaquant
- `multiplicateurs.get(type_defenseur, 1.0)`

</PostIt>

<Indices>
<Indice>

Pour chaque type attaquant, lire le multiplicateur contre `type_defenseur` (1.0 s'il n'est pas écrit) et garder le type attaquant si ce multiplicateur vaut 2.

</Indice>
</Indices>

<Correction>

```python
def faiblesses(table, type_defenseur):
    resultat = []
    for type_attaque, multiplicateurs in table.items():
        if multiplicateurs.get(type_defenseur, 1.0) == 2:
            resultat.append(type_attaque)
    return resultat


def immunites(table, type_defenseur):
    resultat = []
    for type_attaque, multiplicateurs in table.items():
        if multiplicateurs.get(type_defenseur, 1.0) == 0:
            resultat.append(type_attaque)
    return resultat

print(faiblesses(table, "Plante"))
print(immunites(table, "Spectre"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

table = charger_types("types.csv")
```

</CodeDepart>
<Verification>

```python
tb = charger_types("types.csv")
assert faiblesses(tb, "Plante") == ['Feu', 'Glace', 'Poison', 'Vol', 'Insecte'], "Plante craint Feu, Glace, Poison, Vol et Insecte."
assert faiblesses(tb, "Normal") == ['Combat'], "Normal ne craint que Combat."
assert faiblesses(tb, "Dragon") == ['Glace', 'Dragon', 'Fée'], "Dragon craint Glace, Dragon et Fée."
assert immunites(tb, "Spectre") == ['Normal', 'Combat'], "Normal et Combat ne touchent pas un Spectre."
assert immunites(tb, "Vol") == ['Sol'], "Sol ne touche pas un Vol."
assert immunites(tb, "Feu") == [], "Feu n'a aucune immunité."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-types-6" label="2.6 La formule des dégâts" type="python">
<Fichier nom="attaques.csv">
```csv
nom,type,puissance
Charge,Normal,35
Griffe,Normal,40
Vive-Attaque,Normal,40
Ecras'Face,Normal,40
Coupe,Normal,50
Croc Fatal,Normal,65
Coup d'Boule,Normal,70
Hyper Croc,Normal,80
Coupe-Vent,Normal,80
Souplesse,Normal,80
Force,Normal,80
Plaquage,Normal,85
Bombe Oeuf,Normal,100
Mega-Pied,Normal,120
Ultralaser,Normal,150
Double Pied,Combat,30
Poing Karate,Combat,50
Balayage,Combat,50
Pied Saute,Combat,70
Pied Voltige,Combat,85
Flammeche,Feu,40
Danse Flamme,Feu,35
Poing De Feu,Feu,75
Lance-Flammes,Feu,90
Deflagration,Feu,110
Ecume,Eau,40
Pistolet a O,Eau,40
Bulle d'O,Eau,40
Surf,Eau,90
Hydro Canon,Eau,110
Liane,Plante,35
Fouet Lianes,Plante,45
Tranch'Herbe,Plante,55
Danse-Fleur,Plante,70
Lance-Soleil,Plante,120
Eclair,Électrik,40
Onde de Choc,Électrik,60
Poing Eclair,Électrik,75
Tonnerre,Électrik,90
Fatal-Foudre,Électrik,110
Vent Glace,Glace,55
Poing Glace,Glace,75
Laser Glace,Glace,90
Blizzard,Glace,110
Dard-Venin,Poison,15
Detritus,Poison,65
Bombe Beurk,Poison,90
Tir de Boue,Sol,55
Osmerang,Sol,50
Seisme,Sol,100
Tornade,Vol,40
Cru-Aile,Vol,60
Aeropique,Vol,60
Lame d'Air,Vol,75
Vol,Vol,90
Choc Mental,Psy,50
Rafale Psy,Psy,65
Psyko,Psy,90
Dard-Nuee,Insecte,14
Piqure,Insecte,15
Double-Dard,Insecte,25
Plaie-Croix,Insecte,80
Jet-Pierres,Roche,50
Rayon Gemme,Roche,70
Eboulement,Roche,75
Lechouille,Spectre,30
Ball'Ombre,Spectre,80
Draco-Souffle,Dragon,60
Draco-Griffe,Dragon,80
Morsure,Ténèbres,60
Croc de Mort,Ténèbres,80
Griffe Acier,Acier,50
Tete de Fer,Acier,80
Vent Feerique,Fée,40
Eclat Magique,Fée,80
```
</Fichier>
<Fichier nom="types.csv">
```csv
attaquant,defenseur,multiplicateur
Normal,Roche,0.5
Normal,Acier,0.5
Normal,Spectre,0
Feu,Feu,0.5
Feu,Eau,0.5
Feu,Plante,2
Feu,Glace,2
Feu,Insecte,2
Feu,Roche,0.5
Feu,Dragon,0.5
Feu,Acier,2
Eau,Feu,2
Eau,Eau,0.5
Eau,Plante,0.5
Eau,Sol,2
Eau,Roche,2
Eau,Dragon,0.5
Électrik,Eau,2
Électrik,Électrik,0.5
Électrik,Plante,0.5
Électrik,Sol,0
Électrik,Vol,2
Électrik,Dragon,0.5
Plante,Feu,0.5
Plante,Eau,2
Plante,Plante,0.5
Plante,Poison,0.5
Plante,Sol,2
Plante,Vol,0.5
Plante,Insecte,0.5
Plante,Roche,2
Plante,Dragon,0.5
Plante,Acier,0.5
Glace,Feu,0.5
Glace,Eau,0.5
Glace,Plante,2
Glace,Glace,0.5
Glace,Sol,2
Glace,Vol,2
Glace,Dragon,2
Glace,Acier,0.5
Combat,Normal,2
Combat,Glace,2
Combat,Poison,0.5
Combat,Vol,0.5
Combat,Psy,0.5
Combat,Insecte,0.5
Combat,Roche,2
Combat,Spectre,0
Combat,Ténèbres,2
Combat,Acier,2
Combat,Fée,0.5
Poison,Plante,2
Poison,Poison,0.5
Poison,Sol,0.5
Poison,Roche,0.5
Poison,Spectre,0.5
Poison,Acier,0
Poison,Fée,2
Sol,Feu,2
Sol,Électrik,2
Sol,Plante,0.5
Sol,Poison,2
Sol,Vol,0
Sol,Insecte,0.5
Sol,Roche,2
Sol,Acier,2
Vol,Électrik,0.5
Vol,Plante,2
Vol,Combat,2
Vol,Insecte,2
Vol,Roche,0.5
Vol,Acier,0.5
Psy,Combat,2
Psy,Poison,2
Psy,Psy,0.5
Psy,Ténèbres,0
Psy,Acier,0.5
Insecte,Feu,0.5
Insecte,Plante,2
Insecte,Combat,0.5
Insecte,Poison,0.5
Insecte,Vol,0.5
Insecte,Psy,2
Insecte,Spectre,0.5
Insecte,Ténèbres,2
Insecte,Acier,0.5
Insecte,Fée,0.5
Roche,Feu,2
Roche,Glace,2
Roche,Combat,0.5
Roche,Sol,0.5
Roche,Vol,2
Roche,Insecte,2
Roche,Acier,0.5
Spectre,Normal,0
Spectre,Psy,2
Spectre,Spectre,2
Spectre,Ténèbres,0.5
Dragon,Dragon,2
Dragon,Acier,0.5
Dragon,Fée,0
Ténèbres,Combat,0.5
Ténèbres,Psy,2
Ténèbres,Spectre,2
Ténèbres,Ténèbres,0.5
Ténèbres,Fée,0.5
Acier,Feu,0.5
Acier,Eau,0.5
Acier,Électrik,0.5
Acier,Glace,2
Acier,Roche,2
Acier,Acier,0.5
Acier,Fée,2
Fée,Feu,0.5
Fée,Combat,2
Fée,Poison,0.5
Fée,Dragon,2
Fée,Ténèbres,2
Fée,Acier,0.5
```
</Fichier>
<Enonce>
### La formule des dégâts

En combat, une créature n'est plus une fiche du FoxDex mais un **FoxMon** : un dictionnaire avec son niveau et ses statistiques actuelles. La partie 3 explique comment on le crée ; voici deux exemples :

```python
braisinard = {"nom": "Braisinard", "type": "Feu", "niveau": 10, "xp": 0, "pv_max": 27, "pv": 27,
              "atq": 15, "def": 13, "vit": 18, "attaques": ["Griffe", "Flammeche"]}
herbenard = {"nom": "Herbenard", "type": "Plante", "niveau": 10, "xp": 0, "pv_max": 29, "pv": 29,
             "atq": 14, "def": 14, "vit": 14, "attaques": ["Charge", "Liane"]}
```

Les dégâts se calculent en trois temps :

$$
\texttt{base} = \frac{(N \times 0.4 + 2) \times \texttt{Atq} \times \texttt{Puissance}}{\texttt{Def} \times 50} + 2
$$

1. $N$ et $Atq$ sont le niveau et l'attaque de l'attaquant, $Puissance$ celle de l'attaque, $Def$ la défense du défenseur.
2. Si l'attaque est du **même type que l'attaquant**, la base est multipliée par 1,5 (une créature Feu maîtrise mieux les attaques Feu).
3. On multiplie par l'efficacité du type de l'attaque contre le type du défenseur, puis on garde la partie entière avec `int`.

Écrire la fonction `calculer_degats(attaquant, defenseur, nom_attaque, attaques, table)`. Avec les deux exemples, `Flammeche` de Braisinard sur Herbenard fait 21 dégâts et `Griffe` en fait 7.

<PostIt>

- `attaques[nom_attaque]["puissance"]`, `attaques[nom_attaque]["type"]`
- `efficacite(table, type_attaque, type_defenseur)` est déjà écrite
- `int(21.7)` donne `21`

</PostIt>

<Indices>
<Indice>

Commencer par récupérer le dictionnaire de l'attaque : `attaque = attaques[nom_attaque]`.

</Indice>
<Indice>

```text
FONCTION calculer_degats(attaquant, defenseur, nom_attaque, attaques, table)
    attaque ← attaques[nom_attaque]
    base ← ((attaquant["niveau"] × 0.4 + 2) × attaquant["atq"] × attaque["puissance"]) / (defenseur["def"] × 50) + 2
    SI attaque["type"] = attaquant["type"] ALORS base ← base × 1.5
    RENVOYER partie entière de (base × efficacite(table, attaque["type"], defenseur["type"]))
```

</Indice>
</Indices>

<Correction>

```python
def calculer_degats(attaquant, defenseur, nom_attaque, attaques, table):
    attaque = attaques[nom_attaque]
    base = ((attaquant["niveau"] * 0.4 + 2) * attaquant["atq"] * attaque["puissance"]) / (defenseur["def"] * 50) + 2
    if attaque["type"] == attaquant["type"]:
        base = base * 1.5
    return int(base * efficacite(table, attaque["type"], defenseur["type"]))

braisinard = {"nom": "Braisinard", "type": "Feu", "niveau": 10, "xp": 0, "pv_max": 27, "pv": 27,
              "atq": 15, "def": 13, "vit": 18, "attaques": ["Griffe", "Flammeche"]}
herbenard = {"nom": "Herbenard", "type": "Plante", "niveau": 10, "xp": 0, "pv_max": 29, "pv": 29,
             "atq": 14, "def": 14, "vit": 14, "attaques": ["Charge", "Liane"]}
print(calculer_degats(braisinard, herbenard, "Flammeche", attaques, table))
print(calculer_degats(braisinard, herbenard, "Griffe", attaques, table))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

attaques = charger_attaques("attaques.csv")
table = charger_types("types.csv")
```

</CodeDepart>
<Verification>

```python
at = charger_attaques("attaques.csv")
tb = charger_types("types.csv")
b = {"nom": "Braisinard", "type": "Feu", "niveau": 10, "xp": 0, "pv_max": 27, "pv": 27, "atq": 15, "def": 13, "vit": 18, "attaques": ["Griffe", "Flammeche"]}
h = {"nom": "Herbenard", "type": "Plante", "niveau": 10, "xp": 0, "pv_max": 29, "pv": 29, "atq": 14, "def": 14, "vit": 14, "attaques": ["Charge", "Liane"]}
e = {"nom": "Ectonard", "type": "Spectre", "niveau": 10, "xp": 0, "pv_max": 26, "pv": 26, "atq": 12, "def": 11, "vit": 21, "attaques": ["Lechouille", "Morsure"]}
g = {"nom": "Goutenard", "type": "Eau", "niveau": 12, "xp": 0, "pv_max": 32, "pv": 32, "atq": 16, "def": 20, "vit": 15, "attaques": ["Charge", "Ecume"]}
assert calculer_degats(b, h, "Griffe", at, tb) == 7, "Griffe (Normal) de Braisinard sur Herbenard : 7 dégâts, sans bonus."
assert calculer_degats(b, h, "Flammeche", at, tb) == 21, "Flammeche : bonus de type ×1,5 et super efficace ×2, 21 dégâts."
assert calculer_degats(b, e, "Griffe", at, tb) == 0, "Une attaque Normal sur un Spectre : 0 dégât."
assert calculer_degats(g, b, "Ecume", at, tb) == 26, "Ecume de Goutenard sur Braisinard : 26 dégâts."
assert calculer_degats(b, g, "Flammeche", at, tb) == 4, "Flammeche sur Goutenard : pas très efficace, 4 dégâts."
assert isinstance(calculer_degats(b, h, "Griffe", at, tb), int), "Les dégâts sont un int."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-types-7" label="2.7 Le message d'efficacité" type="python">
<Enonce>
### Le message d'efficacité

Écrire la fonction `message_efficacite(multiplicateur)` qui renvoie le message affiché en combat :

| Multiplicateur | Message |
|---|---|
| 0 | `Ça n'a aucun effet...` |
| plus grand que 1 | `C'est super efficace !` |
| entre 0 et 1 (exclus) | `Ce n'est pas très efficace...` |
| 1 | chaîne vide `""` |

<PostIt>

- tester d'abord le cas 0, puis > 1, puis < 1
- `return ""` pour le cas neutre

</PostIt>

<Correction>

```python
def message_efficacite(multiplicateur):
    if multiplicateur == 0:
        return "Ça n'a aucun effet..."
    if multiplicateur > 1:
        return "C'est super efficace !"
    if multiplicateur < 1:
        return "Ce n'est pas très efficace..."
    return ""

print(message_efficacite(2.0))
```

</Correction>
</Enonce>
<Verification>

```python
assert message_efficacite(2.0) == "C'est super efficace !", "2.0 : super efficace."
assert message_efficacite(4) == "C'est super efficace !", "Plus grand que 1 : super efficace."
assert message_efficacite(0.5) == "Ce n'est pas très efficace...", "0.5 : pas très efficace."
assert message_efficacite(0) == "Ça n'a aucun effet...", "0 : aucun effet."
assert message_efficacite(1.0) == "", "1 : chaîne vide."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>


## 3. Le combat <Icone nom="swords" />

Une fiche du FoxDex décrit une **espèce**. En jeu, on manipule des **FoxMon** : des individus, avec un niveau, des points de vie qui baissent, de l'expérience. Deux Goupil sauvages sont deux dictionnaires différents, créés à partir de la même fiche.

Un FoxMon est un dictionnaire de 10 clés :

```python
{"nom": "Herbenard", "type": "Plante", "niveau": 5, "xp": 0, "pv_max": 19, "pv": 19,
 "atq": 9, "def": 9, "vit": 9, "attaques": ["Charge", "Liane"]}
```

<ExerciseTabs courseId="proj_foxmon_combat" courseTitle="FoxMon : le combat">

<ExerciseSection id="1nsi-foxmon-combat-1" label="3.1 Statistiques au niveau" type="python">
<Enonce>
### Statistiques au niveau

Les statistiques d'un FoxMon grandissent avec son niveau. À partir de la statistique de base de la fiche :

- attaque, défense et vitesse : $\texttt{stat} = \lfloor \texttt{base} \times 2 \times \texttt{niveau} / 100 \rfloor + 5$
- points de vie : $\texttt{pv} = \lfloor \texttt{base} \times 2 \times \texttt{niveau} / 100 \rfloor + \texttt{niveau} + 10$

Les crochets $\lfloor \; \rfloor$ désignent la partie entière : en Python, la division entière `//`.

Écrire les fonctions `stat_au_niveau(base, niveau)` et `pv_au_niveau(base, niveau)`. Pour Herbenard au niveau 5 : attaque `stat_au_niveau(49, 5)` vaut 9 et `pv_au_niveau(45, 5)` vaut 19.

<PostIt>

- `17 // 5` donne `3` (division entière)
- calculer `base * 2 * niveau` avant de diviser

</PostIt>

<Correction>

```python
def stat_au_niveau(base, niveau):
    return base * 2 * niveau // 100 + 5


def pv_au_niveau(base, niveau):
    return base * 2 * niveau // 100 + niveau + 10

print(stat_au_niveau(49, 5), pv_au_niveau(45, 5))
```

</Correction>
</Enonce>
<Verification>

```python
assert stat_au_niveau(49, 5) == 9, "Attaque de base 49 au niveau 5 : 9."
assert pv_au_niveau(45, 5) == 19, "PV de base 45 au niveau 5 : 19."
assert stat_au_niveau(130, 50) == 135, "Base 130 au niveau 50 : 135."
assert pv_au_niveau(106, 40) == 134, "PV de base 106 au niveau 40 : 134."
assert stat_au_niveau(45, 1) == 5 and pv_au_niveau(45, 1) == 11, "Au niveau 1 : 5 et 11 (division entière)."
assert isinstance(stat_au_niveau(49, 7), int), "Le résultat est un int."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-combat-2" label="3.2 Créer un FoxMon" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Créer un FoxMon

Écrire la fonction `creer_foxmon(foxdex, nom, niveau)` qui renvoie un **nouveau** FoxMon de ce nom à ce niveau :

- `nom`, `type` : ceux de la fiche ;
- `niveau` : le niveau demandé, `xp` : 0 ;
- `pv_max` et `pv` : `pv_au_niveau` de la base de PV ;
- `atq`, `def`, `vit` : `stat_au_niveau` des bases ;
- `attaques` : **une copie** de la liste de la fiche.

Si le nom n'existe pas, la fonction renvoie `None`.

**Le piège des références.** Une liste n'est jamais copiée par une simple affectation : `foxmon["attaques"] = fiche["attaques"]` donne au FoxMon **la même liste** que la fiche. Si un FoxMon apprend une attaque plus tard, toute l'espèce l'apprendrait aussi ! `list(fiche["attaques"])` crée une nouvelle liste avec les mêmes éléments.

```python
>>> a = ["Charge", "Liane"]
>>> b = a              # b et a désignent la même liste
>>> b.append("Coupe")
>>> a
['Charge', 'Liane', 'Coupe']
>>> c = list(a)        # c est une copie
```

<PostIt>

- `chercher_foxmon(foxdex, nom)` est déjà écrite
- `list(liste)` ou `liste.copy()` : une copie
- un dictionnaire `{...}` écrit dans la fonction est neuf à chaque appel

</PostIt>

<Indices>
<Indice>

Chercher d'abord la fiche. Si elle vaut `None`, renvoyer `None`. Sinon, construire et renvoyer le dictionnaire.

</Indice>
<Indice>

Les PV se calculent une fois et servent deux fois : `pv_max` et `pv` valent la même chose à la création.

</Indice>
</Indices>

<Correction>

```python
def creer_foxmon(foxdex, nom, niveau):
    fiche = chercher_foxmon(foxdex, nom)
    if fiche is None:
        return None
    pv = pv_au_niveau(fiche["pv"], niveau)
    return {
        "nom": nom,
        "type": fiche["type"],
        "niveau": niveau,
        "xp": 0,
        "pv_max": pv,
        "pv": pv,
        "atq": stat_au_niveau(fiche["atq"], niveau),
        "def": stat_au_niveau(fiche["def"], niveau),
        "vit": stat_au_niveau(fiche["vit"], niveau),
        "attaques": list(fiche["attaques"]),
    }

herbenard = creer_foxmon(foxdex, "Herbenard", 5)
print(herbenard)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
h = creer_foxmon(fd, "Herbenard", 5)
attendu = {"nom": "Herbenard", "type": "Plante", "niveau": 5, "xp": 0, "pv_max": 19, "pv": 19, "atq": 9, "def": 9, "vit": 9, "attaques": ["Charge", "Liane"]}
assert h == attendu, "Herbenard niveau 5 : les 10 clés et les bonnes valeurs."
b = creer_foxmon(fd, "Braisinard", 10)
assert (b["pv_max"], b["atq"], b["def"], b["vit"]) == (27, 15, 13, 18), "Braisinard niveau 10 : 27 PV, 15, 13, 18."
h["attaques"].append("Coupe")
assert fd[0]["attaques"] == ["Charge", "Liane"], "La liste d'attaques est une copie : la fiche du FoxDex ne change pas."
h2 = creer_foxmon(fd, "Herbenard", 5)
assert h2["attaques"] == ["Charge", "Liane"] and h2 is not h, "Deux créations donnent deux FoxMon indépendants."
assert fd[0]["pv"] == 45, "La fiche de base n'est pas modifiée."
assert creer_foxmon(fd, "Pikachu", 5) is None, "Un nom inconnu : None."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-combat-3" label="3.3 Attaquer" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Fichier nom="attaques.csv">
```csv
nom,type,puissance
Charge,Normal,35
Griffe,Normal,40
Vive-Attaque,Normal,40
Ecras'Face,Normal,40
Coupe,Normal,50
Croc Fatal,Normal,65
Coup d'Boule,Normal,70
Hyper Croc,Normal,80
Coupe-Vent,Normal,80
Souplesse,Normal,80
Force,Normal,80
Plaquage,Normal,85
Bombe Oeuf,Normal,100
Mega-Pied,Normal,120
Ultralaser,Normal,150
Double Pied,Combat,30
Poing Karate,Combat,50
Balayage,Combat,50
Pied Saute,Combat,70
Pied Voltige,Combat,85
Flammeche,Feu,40
Danse Flamme,Feu,35
Poing De Feu,Feu,75
Lance-Flammes,Feu,90
Deflagration,Feu,110
Ecume,Eau,40
Pistolet a O,Eau,40
Bulle d'O,Eau,40
Surf,Eau,90
Hydro Canon,Eau,110
Liane,Plante,35
Fouet Lianes,Plante,45
Tranch'Herbe,Plante,55
Danse-Fleur,Plante,70
Lance-Soleil,Plante,120
Eclair,Électrik,40
Onde de Choc,Électrik,60
Poing Eclair,Électrik,75
Tonnerre,Électrik,90
Fatal-Foudre,Électrik,110
Vent Glace,Glace,55
Poing Glace,Glace,75
Laser Glace,Glace,90
Blizzard,Glace,110
Dard-Venin,Poison,15
Detritus,Poison,65
Bombe Beurk,Poison,90
Tir de Boue,Sol,55
Osmerang,Sol,50
Seisme,Sol,100
Tornade,Vol,40
Cru-Aile,Vol,60
Aeropique,Vol,60
Lame d'Air,Vol,75
Vol,Vol,90
Choc Mental,Psy,50
Rafale Psy,Psy,65
Psyko,Psy,90
Dard-Nuee,Insecte,14
Piqure,Insecte,15
Double-Dard,Insecte,25
Plaie-Croix,Insecte,80
Jet-Pierres,Roche,50
Rayon Gemme,Roche,70
Eboulement,Roche,75
Lechouille,Spectre,30
Ball'Ombre,Spectre,80
Draco-Souffle,Dragon,60
Draco-Griffe,Dragon,80
Morsure,Ténèbres,60
Croc de Mort,Ténèbres,80
Griffe Acier,Acier,50
Tete de Fer,Acier,80
Vent Feerique,Fée,40
Eclat Magique,Fée,80
```
</Fichier>
<Fichier nom="types.csv">
```csv
attaquant,defenseur,multiplicateur
Normal,Roche,0.5
Normal,Acier,0.5
Normal,Spectre,0
Feu,Feu,0.5
Feu,Eau,0.5
Feu,Plante,2
Feu,Glace,2
Feu,Insecte,2
Feu,Roche,0.5
Feu,Dragon,0.5
Feu,Acier,2
Eau,Feu,2
Eau,Eau,0.5
Eau,Plante,0.5
Eau,Sol,2
Eau,Roche,2
Eau,Dragon,0.5
Électrik,Eau,2
Électrik,Électrik,0.5
Électrik,Plante,0.5
Électrik,Sol,0
Électrik,Vol,2
Électrik,Dragon,0.5
Plante,Feu,0.5
Plante,Eau,2
Plante,Plante,0.5
Plante,Poison,0.5
Plante,Sol,2
Plante,Vol,0.5
Plante,Insecte,0.5
Plante,Roche,2
Plante,Dragon,0.5
Plante,Acier,0.5
Glace,Feu,0.5
Glace,Eau,0.5
Glace,Plante,2
Glace,Glace,0.5
Glace,Sol,2
Glace,Vol,2
Glace,Dragon,2
Glace,Acier,0.5
Combat,Normal,2
Combat,Glace,2
Combat,Poison,0.5
Combat,Vol,0.5
Combat,Psy,0.5
Combat,Insecte,0.5
Combat,Roche,2
Combat,Spectre,0
Combat,Ténèbres,2
Combat,Acier,2
Combat,Fée,0.5
Poison,Plante,2
Poison,Poison,0.5
Poison,Sol,0.5
Poison,Roche,0.5
Poison,Spectre,0.5
Poison,Acier,0
Poison,Fée,2
Sol,Feu,2
Sol,Électrik,2
Sol,Plante,0.5
Sol,Poison,2
Sol,Vol,0
Sol,Insecte,0.5
Sol,Roche,2
Sol,Acier,2
Vol,Électrik,0.5
Vol,Plante,2
Vol,Combat,2
Vol,Insecte,2
Vol,Roche,0.5
Vol,Acier,0.5
Psy,Combat,2
Psy,Poison,2
Psy,Psy,0.5
Psy,Ténèbres,0
Psy,Acier,0.5
Insecte,Feu,0.5
Insecte,Plante,2
Insecte,Combat,0.5
Insecte,Poison,0.5
Insecte,Vol,0.5
Insecte,Psy,2
Insecte,Spectre,0.5
Insecte,Ténèbres,2
Insecte,Acier,0.5
Insecte,Fée,0.5
Roche,Feu,2
Roche,Glace,2
Roche,Combat,0.5
Roche,Sol,0.5
Roche,Vol,2
Roche,Insecte,2
Roche,Acier,0.5
Spectre,Normal,0
Spectre,Psy,2
Spectre,Spectre,2
Spectre,Ténèbres,0.5
Dragon,Dragon,2
Dragon,Acier,0.5
Dragon,Fée,0
Ténèbres,Combat,0.5
Ténèbres,Psy,2
Ténèbres,Spectre,2
Ténèbres,Ténèbres,0.5
Ténèbres,Fée,0.5
Acier,Feu,0.5
Acier,Eau,0.5
Acier,Électrik,0.5
Acier,Glace,2
Acier,Roche,2
Acier,Acier,0.5
Acier,Fée,2
Fée,Feu,0.5
Fée,Combat,2
Fée,Poison,0.5
Fée,Dragon,2
Fée,Ténèbres,2
Fée,Acier,0.5
```
</Fichier>
<Enonce>
### Attaquer

Écrire la fonction `attaquer(attaquant, defenseur, nom_attaque, attaques, table)` qui :

1. calcule les dégâts avec `calculer_degats` ;
2. les retire aux `pv` du défenseur, sans descendre sous 0 ;
3. affiche le déroulé, deux ou trois lignes :

```text
Braisinard utilise Flammeche !
C'est super efficace !
Herbenard perd 21 PV.
```

La ligne du milieu est le message de `message_efficacite`, et n'est affichée que si ce message n'est pas vide.

4. renvoie les dégâts.

<PostIt>

- `max(0, x)` : jamais en dessous de 0
- `defenseur["pv"] = ...` modifie le dictionnaire reçu
- `efficacite(table, attaques[nom_attaque]["type"], defenseur["type"])`

</PostIt>

<Indices>
<Indice>

La fonction ne renvoie pas un nouveau défenseur : elle modifie celui qu'on lui donne. Après l'appel, `herbenard["pv"]` a baissé.

</Indice>
<Indice>

```text
FONCTION attaquer(attaquant, defenseur, nom_attaque, attaques, table)
    degats ← calculer_degats(attaquant, defenseur, nom_attaque, attaques, table)
    defenseur["pv"] ← max(0, defenseur["pv"] - degats)
    AFFICHER attaquant["nom"] + " utilise " + nom_attaque + " !"
    message ← message_efficacite(efficacité de l'attaque contre le défenseur)
    SI message ≠ "" ALORS AFFICHER message
    AFFICHER defenseur["nom"] + " perd " + degats + " PV."
    RENVOYER degats
```

</Indice>
</Indices>

<Correction>

```python
def attaquer(attaquant, defenseur, nom_attaque, attaques, table):
    degats = calculer_degats(attaquant, defenseur, nom_attaque, attaques, table)
    defenseur["pv"] = max(0, defenseur["pv"] - degats)
    print(attaquant["nom"] + " utilise " + nom_attaque + " !")
    message = message_efficacite(efficacite(table, attaques[nom_attaque]["type"], defenseur["type"]))
    if message != "":
        print(message)
    print(defenseur["nom"] + " perd " + str(degats) + " PV.")
    return degats

braisinard = creer_foxmon(foxdex, "Braisinard", 10)
herbenard = creer_foxmon(foxdex, "Herbenard", 10)
attaquer(braisinard, herbenard, "Flammeche", attaques, table)
print(herbenard["pv"])
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
attaques = charger_attaques("attaques.csv")
table = charger_types("types.csv")
```

</CodeDepart>
<Verification>

```python
import io, contextlib
def _sortie(fonction, *arguments):
    tampon = io.StringIO()
    with contextlib.redirect_stdout(tampon):
        valeur = fonction(*arguments)
    return valeur, tampon.getvalue().strip().splitlines()
fd = charger_foxdex("foxdex.csv")
at = charger_attaques("attaques.csv")
tb = charger_types("types.csv")
b = creer_foxmon(fd, "Braisinard", 10)
h = creer_foxmon(fd, "Herbenard", 10)
d, lignes = _sortie(attaquer, b, h, "Flammeche", at, tb)
assert d == 21 and h["pv"] == 29 - 21, "Flammeche retire 21 PV à Herbenard (29 → 8) et renvoie 21."
assert lignes == ["Braisinard utilise Flammeche !", "C'est super efficace !", "Herbenard perd 21 PV."], "Les trois lignes du déroulé."
d, lignes = _sortie(attaquer, b, h, "Griffe", at, tb)
assert h["pv"] == 1 and lignes == ["Braisinard utilise Griffe !", "Herbenard perd 7 PV."], "Sans message d'efficacité : deux lignes seulement."
_sortie(attaquer, b, h, "Flammeche", at, tb)
assert h["pv"] == 0, "Les PV ne descendent jamais sous 0."
assert b["pv"] == 27, "L'attaquant ne perd pas de PV."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-combat-4" label="3.4 Choisir une attaque" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Choisir une attaque

1. Écrire la fonction `choisir_attaque_ordi(foxmon)` qui renvoie une attaque du FoxMon tirée au hasard.
2. Écrire la fonction `choisir_attaque_joueur(foxmon)` qui affiche les attaques numérotées à partir de 1, demande un choix avec `input("Ton choix : ")` et renvoie le nom de l'attaque choisie. Tant que la réponse n'est pas un numéro valide, elle redemande avec `input("Choix invalide, recommence : ")`.

```text
1 - Charge
2 - Liane
Ton choix : 3
Choix invalide, recommence : deux
Choix invalide, recommence : 2
```

Ici la fonction renvoie `"Liane"`.

<PostIt>

- `import random` puis `random.choice(liste)`
- `"12".isdigit()` vaut `True`, `"deux".isdigit()` vaut `False`
- `int("2")` donne `2` ; l'indice est `2 - 1`
- `while not valide:` redemande

</PostIt>

<Indices>
<Indice>

Une réponse est valide si elle est faite de chiffres **et** si le nombre est entre 1 et le nombre d'attaques. Tester `isdigit()` avant `int()` : `int("deux")` provoque une erreur.

</Indice>
<Indice>

```text
FONCTION choisir_attaque_joueur(foxmon)
    POUR i de 0 à longueur(foxmon["attaques"]) - 1
        AFFICHER (i + 1) + " - " + foxmon["attaques"][i]
    choix ← saisie "Ton choix : "
    TANT QUE choix n'est pas un nombre entre 1 et longueur(foxmon["attaques"])
        choix ← saisie "Choix invalide, recommence : "
    RENVOYER foxmon["attaques"][int(choix) - 1]
```

</Indice>
</Indices>

<Correction>

```python
import random

def choisir_attaque_ordi(foxmon):
    return random.choice(foxmon["attaques"])


def choisir_attaque_joueur(foxmon):
    for i in range(len(foxmon["attaques"])):
        print(str(i + 1) + " - " + foxmon["attaques"][i])
    choix = input("Ton choix : ")
    while not (choix.isdigit() and 1 <= int(choix) <= len(foxmon["attaques"])):
        choix = input("Choix invalide, recommence : ")
    return foxmon["attaques"][int(choix) - 1]

goupil = creer_foxmon(foxdex, "Goupil", 20)
print(choisir_attaque_ordi(goupil))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
ENTREES = ["1", "1", "1", "1", "1", "1", "1", "1", "1", "1"]
import io, contextlib
def _avec_saisies(saisies, fonction, *arguments):
    global input
    reponses = list(saisies)
    ancien = input
    input = lambda message="": reponses.pop(0)
    tampon = io.StringIO()
    try:
        with contextlib.redirect_stdout(tampon):
            valeur = fonction(*arguments)
    finally:
        input = ancien
    return valeur, tampon.getvalue()
fd = charger_foxdex("foxdex.csv")
g = creer_foxmon(fd, "Goupil", 20)
tirages = {choisir_attaque_ordi(g) for _ in range(200)}
assert tirages <= set(g["attaques"]), "L'ordinateur choisit toujours une attaque du FoxMon."
assert len(tirages) >= 3, "L'ordinateur choisit au hasard : plusieurs attaques sortent."
h = creer_foxmon(fd, "Herbenard", 5)
choix, texte = _avec_saisies(["2"], choisir_attaque_joueur, h)
assert choix == "Liane", "Le choix 2 donne Liane."
assert "1 - Charge" in texte and "2 - Liane" in texte, "Les attaques sont affichées numérotées à partir de 1."
choix, _ = _avec_saisies(["3", "deux", "0", "1"], choisir_attaque_joueur, h)
assert choix == "Charge", "3, deux et 0 sont refusés ; 1 donne Charge."
assert choisir_attaque_joueur is not None and _avec_saisies(["4"], choisir_attaque_joueur, g)[0] == "Plaquage", "Avec quatre attaques, 4 est valide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-combat-5" label="3.5 Qui commence ?" type="python">
<Enonce>
### Qui commence ?

1. Écrire la fonction `est_ko(foxmon)` qui renvoie `True` si le FoxMon n'a plus de PV.
2. Écrire la fonction `premier_a_jouer(f1, f2)` qui renvoie le FoxMon le plus rapide (la plus grande `vit`). En cas d'égalité, `f1` commence.

<PostIt>

- une fonction peut renvoyer directement une comparaison : `return a <= b`
- `premier_a_jouer` renvoie le dictionnaire lui-même, pas son nom

</PostIt>

<Correction>

```python
def est_ko(foxmon):
    return foxmon["pv"] <= 0


def premier_a_jouer(f1, f2):
    if f1["vit"] >= f2["vit"]:
        return f1
    return f2
```

</Correction>
</Enonce>
<Verification>

```python
a = {"nom": "A", "pv": 0, "vit": 10}
b = {"nom": "B", "pv": 12, "vit": 30}
assert est_ko(a) is True and est_ko(b) is False, "0 PV : K.O. ; 12 PV : pas K.O."
assert premier_a_jouer(a, b) is b and premier_a_jouer(b, a) is b, "Le plus rapide commence, quel que soit l'ordre."
c = {"nom": "C", "pv": 5, "vit": 30}
assert premier_a_jouer(c, b) is c and premier_a_jouer(b, c) is b, "En cas d'égalité, le premier paramètre commence."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-combat-6" label="3.6 Le duel" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Fichier nom="attaques.csv">
```csv
nom,type,puissance
Charge,Normal,35
Griffe,Normal,40
Vive-Attaque,Normal,40
Ecras'Face,Normal,40
Coupe,Normal,50
Croc Fatal,Normal,65
Coup d'Boule,Normal,70
Hyper Croc,Normal,80
Coupe-Vent,Normal,80
Souplesse,Normal,80
Force,Normal,80
Plaquage,Normal,85
Bombe Oeuf,Normal,100
Mega-Pied,Normal,120
Ultralaser,Normal,150
Double Pied,Combat,30
Poing Karate,Combat,50
Balayage,Combat,50
Pied Saute,Combat,70
Pied Voltige,Combat,85
Flammeche,Feu,40
Danse Flamme,Feu,35
Poing De Feu,Feu,75
Lance-Flammes,Feu,90
Deflagration,Feu,110
Ecume,Eau,40
Pistolet a O,Eau,40
Bulle d'O,Eau,40
Surf,Eau,90
Hydro Canon,Eau,110
Liane,Plante,35
Fouet Lianes,Plante,45
Tranch'Herbe,Plante,55
Danse-Fleur,Plante,70
Lance-Soleil,Plante,120
Eclair,Électrik,40
Onde de Choc,Électrik,60
Poing Eclair,Électrik,75
Tonnerre,Électrik,90
Fatal-Foudre,Électrik,110
Vent Glace,Glace,55
Poing Glace,Glace,75
Laser Glace,Glace,90
Blizzard,Glace,110
Dard-Venin,Poison,15
Detritus,Poison,65
Bombe Beurk,Poison,90
Tir de Boue,Sol,55
Osmerang,Sol,50
Seisme,Sol,100
Tornade,Vol,40
Cru-Aile,Vol,60
Aeropique,Vol,60
Lame d'Air,Vol,75
Vol,Vol,90
Choc Mental,Psy,50
Rafale Psy,Psy,65
Psyko,Psy,90
Dard-Nuee,Insecte,14
Piqure,Insecte,15
Double-Dard,Insecte,25
Plaie-Croix,Insecte,80
Jet-Pierres,Roche,50
Rayon Gemme,Roche,70
Eboulement,Roche,75
Lechouille,Spectre,30
Ball'Ombre,Spectre,80
Draco-Souffle,Dragon,60
Draco-Griffe,Dragon,80
Morsure,Ténèbres,60
Croc de Mort,Ténèbres,80
Griffe Acier,Acier,50
Tete de Fer,Acier,80
Vent Feerique,Fée,40
Eclat Magique,Fée,80
```
</Fichier>
<Fichier nom="types.csv">
```csv
attaquant,defenseur,multiplicateur
Normal,Roche,0.5
Normal,Acier,0.5
Normal,Spectre,0
Feu,Feu,0.5
Feu,Eau,0.5
Feu,Plante,2
Feu,Glace,2
Feu,Insecte,2
Feu,Roche,0.5
Feu,Dragon,0.5
Feu,Acier,2
Eau,Feu,2
Eau,Eau,0.5
Eau,Plante,0.5
Eau,Sol,2
Eau,Roche,2
Eau,Dragon,0.5
Électrik,Eau,2
Électrik,Électrik,0.5
Électrik,Plante,0.5
Électrik,Sol,0
Électrik,Vol,2
Électrik,Dragon,0.5
Plante,Feu,0.5
Plante,Eau,2
Plante,Plante,0.5
Plante,Poison,0.5
Plante,Sol,2
Plante,Vol,0.5
Plante,Insecte,0.5
Plante,Roche,2
Plante,Dragon,0.5
Plante,Acier,0.5
Glace,Feu,0.5
Glace,Eau,0.5
Glace,Plante,2
Glace,Glace,0.5
Glace,Sol,2
Glace,Vol,2
Glace,Dragon,2
Glace,Acier,0.5
Combat,Normal,2
Combat,Glace,2
Combat,Poison,0.5
Combat,Vol,0.5
Combat,Psy,0.5
Combat,Insecte,0.5
Combat,Roche,2
Combat,Spectre,0
Combat,Ténèbres,2
Combat,Acier,2
Combat,Fée,0.5
Poison,Plante,2
Poison,Poison,0.5
Poison,Sol,0.5
Poison,Roche,0.5
Poison,Spectre,0.5
Poison,Acier,0
Poison,Fée,2
Sol,Feu,2
Sol,Électrik,2
Sol,Plante,0.5
Sol,Poison,2
Sol,Vol,0
Sol,Insecte,0.5
Sol,Roche,2
Sol,Acier,2
Vol,Électrik,0.5
Vol,Plante,2
Vol,Combat,2
Vol,Insecte,2
Vol,Roche,0.5
Vol,Acier,0.5
Psy,Combat,2
Psy,Poison,2
Psy,Psy,0.5
Psy,Ténèbres,0
Psy,Acier,0.5
Insecte,Feu,0.5
Insecte,Plante,2
Insecte,Combat,0.5
Insecte,Poison,0.5
Insecte,Vol,0.5
Insecte,Psy,2
Insecte,Spectre,0.5
Insecte,Ténèbres,2
Insecte,Acier,0.5
Insecte,Fée,0.5
Roche,Feu,2
Roche,Glace,2
Roche,Combat,0.5
Roche,Sol,0.5
Roche,Vol,2
Roche,Insecte,2
Roche,Acier,0.5
Spectre,Normal,0
Spectre,Psy,2
Spectre,Spectre,2
Spectre,Ténèbres,0.5
Dragon,Dragon,2
Dragon,Acier,0.5
Dragon,Fée,0
Ténèbres,Combat,0.5
Ténèbres,Psy,2
Ténèbres,Spectre,2
Ténèbres,Ténèbres,0.5
Ténèbres,Fée,0.5
Acier,Feu,0.5
Acier,Eau,0.5
Acier,Électrik,0.5
Acier,Glace,2
Acier,Roche,2
Acier,Acier,0.5
Acier,Fée,2
Fée,Feu,0.5
Fée,Combat,2
Fée,Poison,0.5
Fée,Dragon,2
Fée,Ténèbres,2
Fée,Acier,0.5
```
</Fichier>
<Enonce>
### Le duel

Écrire la fonction `duel(f1, f2, attaques, table)` qui fait combattre deux FoxMon contrôlés par l'ordinateur et renvoie le **nom** du vainqueur.

- Le plus rapide attaque en premier (`premier_a_jouer`), l'autre ensuite, et ainsi de suite.
- Chaque attaque est tirée au hasard (`choisir_attaque_ordi`).
- Dès qu'un FoxMon est K.O., on affiche `… est K.O. !` et le combat s'arrête : le FoxMon K.O. ne riposte pas.

Organiser un duel entre un Braisinard et un Herbenard de niveau 10.

<PostIt>

- `while True:` puis `return` dans la boucle pour l'arrêter
- garder dans deux variables `premier` et `second` qui attaque d'abord
- `attaquer` affiche déjà le déroulé de chaque attaque

</PostIt>

<Indices>
<Indice>

Une fois `premier` déterminé, `second` est l'autre FoxMon. Pour comparer des dictionnaires « en tant qu'objets », utiliser `is` : `if premier is f1`.

</Indice>
<Indice>

```text
FONCTION duel(f1, f2, attaques, table)
    premier ← premier_a_jouer(f1, f2)
    second ← l'autre FoxMon
    RÉPÉTER
        premier attaque second
        SI second est K.O. ALORS AFFICHER … ; RENVOYER premier["nom"]
        second attaque premier
        SI premier est K.O. ALORS AFFICHER … ; RENVOYER second["nom"]
```

</Indice>
</Indices>

<Correction>

```python
def duel(f1, f2, attaques, table):
    premier = premier_a_jouer(f1, f2)
    if premier is f1:
        second = f2
    else:
        second = f1
    while True:
        attaquer(premier, second, choisir_attaque_ordi(premier), attaques, table)
        if est_ko(second):
            print(second["nom"] + " est K.O. !")
            return premier["nom"]
        attaquer(second, premier, choisir_attaque_ordi(second), attaques, table)
        if est_ko(premier):
            print(premier["nom"] + " est K.O. !")
            return second["nom"]

braisinard = creer_foxmon(foxdex, "Braisinard", 10)
herbenard = creer_foxmon(foxdex, "Herbenard", 10)
print("Vainqueur :", duel(braisinard, herbenard, attaques, table))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
attaques = charger_attaques("attaques.csv")
table = charger_types("types.csv")
```

</CodeDepart>
<Verification>

```python
import io, contextlib
def _sortie(fonction, *arguments):
    tampon = io.StringIO()
    with contextlib.redirect_stdout(tampon):
        valeur = fonction(*arguments)
    return valeur, tampon.getvalue()
fd = charger_foxdex("foxdex.csv")
at = charger_attaques("attaques.csv")
tb = charger_types("types.csv")
for _ in range(5):
    b = creer_foxmon(fd, "Braisinard", 10)
    h = creer_foxmon(fd, "Herbenard", 10)
    gagnant, texte = _sortie(duel, b, h, at, tb)
    assert gagnant in ("Braisinard", "Herbenard"), "duel renvoie le nom du vainqueur."
    vainqueur, perdant = (b, h) if gagnant == "Braisinard" else (h, b)
    assert perdant["pv"] == 0 and vainqueur["pv"] > 0, "Le perdant finit à 0 PV, le vainqueur est encore debout."
    assert perdant["nom"] + " est K.O. !" in texte, "Le K.O. est annoncé."
    assert texte.strip().splitlines()[-1] == perdant["nom"] + " est K.O. !", "Le combat s'arrête au K.O. : le perdant ne riposte pas."
fort = creer_foxmon(fd, "Wyvernard", 60)
faible = creer_foxmon(fd, "Larvenard", 2)
gagnant, texte = _sortie(duel, faible, fort, at, tb)
assert gagnant == "Wyvernard" and texte.strip().splitlines()[0].startswith("Wyvernard utilise"), "Le plus rapide (Wyvernard) attaque en premier et gagne."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## 4. Expérience et évolution <Icone nom="trending-up" />

Un FoxMon qui gagne un combat reçoit de l'expérience. Quand son expérience atteint un seuil, il monte de niveau, ses statistiques sont recalculées, et il peut évoluer.

<ExerciseTabs courseId="proj_foxmon_xp" courseTitle="FoxMon : expérience et évolution">

<ExerciseSection id="1nsi-foxmon-xp-1" label="4.1 Points d'expérience" type="python">
<Enonce>
### Points d'expérience

1. Écrire la fonction `xp_gagnee(vaincu)` qui renvoie l'expérience gagnée en battant le FoxMon `vaincu` : 10 fois son niveau.
2. Écrire la fonction `xp_necessaire(niveau)` qui renvoie l'expérience nécessaire pour passer du niveau `niveau` au suivant : $2 \times (\texttt{niveau} + 1)^2$.

Afficher l'expérience nécessaire pour chaque niveau de 1 à 10, sous la forme `Niveau 1 : 8 points`.

<PostIt>

- `x ** 2` : le carré
- `for niveau in range(1, 11):` va de 1 à 10

</PostIt>

<Correction>

```python
def xp_gagnee(vaincu):
    return vaincu["niveau"] * 10


def xp_necessaire(niveau):
    return 2 * (niveau + 1) ** 2

for niveau in range(1, 11):
    print("Niveau " + str(niveau) + " : " + str(xp_necessaire(niveau)) + " points")
```

</Correction>
</Enonce>
<Verification>

```python
assert xp_gagnee({"nom": "Goupil", "niveau": 7}) == 70, "Battre un niveau 7 rapporte 70 points."
assert xp_necessaire(1) == 8 and xp_necessaire(5) == 72 and xp_necessaire(15) == 512, "Seuils : 8, 72, 512."
assert "Niveau 1 : 8 points" in SORTIE and "Niveau 10 : 242 points" in SORTIE, "La liste des seuils est affichée de 1 à 10."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-xp-2" label="4.2 Recalculer les statistiques" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Recalculer les statistiques

Écrire la procédure `mettre_a_jour_stats(foxmon, foxdex)` qui recalcule `pv_max`, `atq`, `def` et `vit` à partir de la fiche de son espèce et de son niveau actuel, avec `stat_au_niveau` et `pv_au_niveau`.

Les PV actuels augmentent d'autant que `pv_max` : un FoxMon à 10 PV sur 19 qui passe à 21 PV maximum se retrouve à 12 PV.

<PostIt>

- garder l'ancien `pv_max` dans une variable avant de le changer
- `foxmon["pv"] = foxmon["pv"] + nouveau - ancien`

</PostIt>

<Correction>

```python
def mettre_a_jour_stats(foxmon, foxdex):
    fiche = chercher_foxmon(foxdex, foxmon["nom"])
    ancien_pv_max = foxmon["pv_max"]
    foxmon["pv_max"] = pv_au_niveau(fiche["pv"], foxmon["niveau"])
    foxmon["pv"] = foxmon["pv"] + foxmon["pv_max"] - ancien_pv_max
    foxmon["atq"] = stat_au_niveau(fiche["atq"], foxmon["niveau"])
    foxmon["def"] = stat_au_niveau(fiche["def"], foxmon["niveau"])
    foxmon["vit"] = stat_au_niveau(fiche["vit"], foxmon["niveau"])

herbenard = creer_foxmon(foxdex, "Herbenard", 5)
herbenard["pv"] = 10
herbenard["niveau"] = 6
mettre_a_jour_stats(herbenard, foxdex)
print(herbenard)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
h = creer_foxmon(fd, "Herbenard", 5)
h["pv"] = 10
h["niveau"] = 6
resultat = mettre_a_jour_stats(h, fd)
assert h["pv_max"] == 21 and h["pv"] == 12, "Niveau 6 : 21 PV maximum, et 10 PV deviennent 12."
assert (h["atq"], h["def"], h["vit"]) == (10, 10, 10), "Attaque, défense et vitesse recalculées : 10."
h["niveau"] = 30
mettre_a_jour_stats(h, fd)
assert h["atq"] == 34 and h["pv_max"] == 67, "Niveau 30 : attaque 34, 67 PV maximum."
assert fd[0]["atq"] == 49, "La fiche du FoxDex ne change pas."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-xp-3" label="4.3 Monter de niveau" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Monter de niveau

Écrire la fonction `gagner_xp(foxmon, quantite, foxdex)` :

1. ajoute `quantite` à l'expérience du FoxMon ;
2. **tant que** son expérience atteint `xp_necessaire(niveau)`, retire ce seuil de l'expérience, augmente le niveau de 1, met à jour les statistiques et affiche `Herbenard passe au niveau 6 !` ;
3. renvoie le nombre de niveaux gagnés.

Un gros gain peut faire monter de plusieurs niveaux d'un coup : avec 200 points, un Herbenard niveau 5 passe niveau 6 (72 points), puis niveau 7 (98 points), et garde 30 points.

<PostIt>

- `while` : on ne sait pas combien de niveaux on va gagner
- le seuil se calcule avec le niveau **actuel**, à chaque tour

</PostIt>

<Indices>
<Indice>

```text
FONCTION gagner_xp(foxmon, quantite, foxdex)
    foxmon["xp"] ← foxmon["xp"] + quantite
    niveaux ← 0
    TANT QUE foxmon["xp"] ≥ xp_necessaire(foxmon["niveau"])
        foxmon["xp"] ← foxmon["xp"] - xp_necessaire(foxmon["niveau"])
        foxmon["niveau"] ← foxmon["niveau"] + 1
        niveaux ← niveaux + 1
        mettre_a_jour_stats(foxmon, foxdex)
        AFFICHER le message
    RENVOYER niveaux
```

</Indice>
</Indices>

<Correction>

```python
def gagner_xp(foxmon, quantite, foxdex):
    foxmon["xp"] += quantite
    niveaux = 0
    while foxmon["xp"] >= xp_necessaire(foxmon["niveau"]):
        foxmon["xp"] -= xp_necessaire(foxmon["niveau"])
        foxmon["niveau"] += 1
        niveaux += 1
        mettre_a_jour_stats(foxmon, foxdex)
        print(foxmon["nom"] + " passe au niveau " + str(foxmon["niveau"]) + " !")
    return niveaux

herbenard = creer_foxmon(foxdex, "Herbenard", 5)
print(gagner_xp(herbenard, 200, foxdex))
print(herbenard)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
import io, contextlib
def _sortie(fonction, *arguments):
    tampon = io.StringIO()
    with contextlib.redirect_stdout(tampon):
        valeur = fonction(*arguments)
    return valeur, tampon.getvalue()
fd = charger_foxdex("foxdex.csv")
h = creer_foxmon(fd, "Herbenard", 5)
n, texte = _sortie(gagner_xp, h, 200, fd)
assert n == 2 and h["niveau"] == 7 and h["xp"] == 30, "200 points : deux niveaux (5 → 7), il reste 30 points."
assert h["pv_max"] == 23 and h["atq"] == 11, "Les statistiques sont recalculées au niveau 7."
assert "Herbenard passe au niveau 6 !" in texte and "Herbenard passe au niveau 7 !" in texte, "Chaque niveau gagné est annoncé."
n, texte = _sortie(gagner_xp, h, 10, fd)
assert n == 0 and h["xp"] == 40 and h["niveau"] == 7, "10 points de plus : pas de nouveau niveau, 40 points."
h["xp"] = 0
n, _ = _sortie(gagner_xp, h, xp_necessaire(7), fd)
assert n == 1 and h["xp"] == 0, "Atteindre le seuil exactement suffit pour monter."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-xp-4" label="4.4 Évoluer" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Évoluer

1. Écrire la fonction `peut_evoluer(foxmon, foxdex)` qui renvoie `True` si l'espèce du FoxMon a une évolution **et** si son niveau atteint le niveau d'évolution de la fiche.
2. Écrire la fonction `evoluer(foxmon, foxdex)` qui, si le FoxMon peut évoluer, le transforme et renvoie `True`, et sinon renvoie `False` sans rien changer. Évoluer, c'est :
    - prendre le `nom`, le `type` et **une copie** des `attaques` de la fiche de l'évolution ;
    - garder le niveau et l'expérience ;
    - recalculer les statistiques avec `mettre_a_jour_stats` (qui lit maintenant la fiche de la nouvelle espèce) ;
    - afficher `Herbenard évolue en Feuillenard !`.

<PostIt>

- la fiche de l'espèce actuelle : `chercher_foxmon(foxdex, foxmon["nom"])`
- son évolution : `fiche["evolution"]`, puis chercher cette fiche
- garder l'ancien nom avant de le changer, pour le message

</PostIt>

<Indices>
<Indice>

Dans `evoluer`, l'ordre compte : changer d'abord le `nom`, puis appeler `mettre_a_jour_stats`, sinon les statistiques seraient recalculées avec l'ancienne espèce.

</Indice>
</Indices>

<Correction>

```python
def peut_evoluer(foxmon, foxdex):
    fiche = chercher_foxmon(foxdex, foxmon["nom"])
    return fiche["evolution"] != "" and foxmon["niveau"] >= fiche["niveau_evolution"]


def evoluer(foxmon, foxdex):
    if not peut_evoluer(foxmon, foxdex):
        return False
    ancien = foxmon["nom"]
    nouvelle = chercher_foxmon(foxdex, chercher_foxmon(foxdex, ancien)["evolution"])
    foxmon["nom"] = nouvelle["nom"]
    foxmon["type"] = nouvelle["type"]
    foxmon["attaques"] = list(nouvelle["attaques"])
    mettre_a_jour_stats(foxmon, foxdex)
    print(ancien + " évolue en " + foxmon["nom"] + " !")
    return True

herbenard = creer_foxmon(foxdex, "Herbenard", 16)
evoluer(herbenard, foxdex)
print(herbenard)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
import io, contextlib
def _sortie(fonction, *arguments):
    tampon = io.StringIO()
    with contextlib.redirect_stdout(tampon):
        valeur = fonction(*arguments)
    return valeur, tampon.getvalue()
fd = charger_foxdex("foxdex.csv")
assert peut_evoluer(creer_foxmon(fd, "Herbenard", 16), fd) is True, "Herbenard niveau 16 peut évoluer."
assert peut_evoluer(creer_foxmon(fd, "Herbenard", 15), fd) is False, "Niveau 15 : trop tôt."
assert peut_evoluer(creer_foxmon(fd, "Marenard", 90), fd) is False, "Marenard n'a pas d'évolution."
h = creer_foxmon(fd, "Herbenard", 16)
h["xp"] = 12
ok, texte = _sortie(evoluer, h, fd)
assert ok is True and h["nom"] == "Feuillenard" and h["type"] == "Plante", "Herbenard devient Feuillenard."
assert h["attaques"] == ["Charge", "Liane", "Tranch'Herbe"], "Feuillenard prend les attaques de sa fiche."
h["attaques"].append("Coupe")
assert fd[1]["attaques"] == ["Charge", "Liane", "Tranch'Herbe"], "Les attaques sont une copie de la fiche."
assert h["niveau"] == 16 and h["xp"] == 12 and h["pv_max"] == 45 and h["atq"] == 24, "Niveau et expérience gardés, statistiques de Feuillenard niveau 16."
assert "Herbenard évolue en Feuillenard !" in texte, "L'évolution est annoncée."
m = creer_foxmon(fd, "Marenard", 50)
ok, texte = _sortie(evoluer, m, fd)
assert ok is False and m["nom"] == "Marenard" and texte == "", "Sans évolution possible : False, rien ne change, rien n'est affiché."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## 5. L'équipe et la capture <Icone nom="users" />

Le joueur est un dictionnaire qui contient des **listes** de FoxMon : son équipe (6 au plus) et sa réserve. Il possède aussi des Fox'Balls pour capturer les créatures sauvages.

```python
joueur = {"nom": "Renard", "equipe": [], "reserve": [], "foxballs": 5}
```

<ExerciseTabs courseId="proj_foxmon_equipe" courseTitle="FoxMon : équipe et capture">

<ExerciseSection id="1nsi-foxmon-equipe-1" label="5.1 Le joueur" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Le joueur

1. Écrire la fonction `creer_joueur(nom)` qui renvoie un nouveau joueur : équipe et réserve vides, 5 Fox'Balls.
2. Écrire la fonction `ajouter_foxmon(joueur, foxmon)` qui ajoute le FoxMon à l'équipe si elle compte moins de 6 FoxMon, sinon à la réserve. Elle renvoie `"equipe"` ou `"reserve"` selon l'endroit.

Créer un joueur, lui ajouter 7 FoxMon et afficher la taille de son équipe et de sa réserve.

<PostIt>

- `joueur["equipe"].append(foxmon)` modifie la liste rangée dans le dictionnaire
- `len(joueur["equipe"]) < 6`

</PostIt>

<Correction>

```python
def creer_joueur(nom):
    return {"nom": nom, "equipe": [], "reserve": [], "foxballs": 5}


def ajouter_foxmon(joueur, foxmon):
    if len(joueur["equipe"]) < 6:
        joueur["equipe"].append(foxmon)
        return "equipe"
    joueur["reserve"].append(foxmon)
    return "reserve"

joueur = creer_joueur("Renard")
for nom in ["Herbenard", "Goupil", "Voltinard", "Plumenard", "Givrenard", "Pixinard", "Ombrenard"]:
    print(ajouter_foxmon(joueur, creer_foxmon(foxdex, nom, 5)))
print(len(joueur["equipe"]), len(joueur["reserve"]))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
j = creer_joueur("Alex")
assert j == {"nom": "Alex", "equipe": [], "reserve": [], "foxballs": 5}, "Un nouveau joueur : équipe et réserve vides, 5 Fox'Balls."
j2 = creer_joueur("Sam")
j2["equipe"].append(1)
assert creer_joueur("Alex")["equipe"] == [], "Chaque joueur a ses propres listes."
lieux = [ajouter_foxmon(j, creer_foxmon(fd, "Goupil", 5)) for _ in range(6)]
assert lieux == ["equipe"] * 6 and len(j["equipe"]) == 6, "Les 6 premiers FoxMon vont dans l'équipe."
f = creer_foxmon(fd, "Herbenard", 5)
assert ajouter_foxmon(j, f) == "reserve" and j["reserve"] == [f], "Le septième va dans la réserve."
assert len(j["equipe"]) == 6, "L'équipe ne dépasse jamais 6 FoxMon."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-equipe-2" label="5.2 Relais et soins" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Relais et soins

1. Écrire la fonction `premier_valide(equipe)` qui renvoie le premier FoxMon de l'équipe qui n'est pas K.O., ou `None` si toute l'équipe est K.O. C'est lui qui entre en combat.
2. Écrire la procédure `soigner_equipe(equipe)` qui remet chaque FoxMon de l'équipe à ses PV maximum. C'est le rôle du centre de soin.

<PostIt>

- `est_ko(foxmon)` est déjà écrite
- `for foxmon in equipe:` donne les dictionnaires eux-mêmes : les modifier modifie l'équipe

</PostIt>

<Correction>

```python
def premier_valide(equipe):
    for foxmon in equipe:
        if not est_ko(foxmon):
            return foxmon
    return None


def soigner_equipe(equipe):
    for foxmon in equipe:
        foxmon["pv"] = foxmon["pv_max"]
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
a, b, c = creer_foxmon(fd, "Goupil", 5), creer_foxmon(fd, "Herbenard", 5), creer_foxmon(fd, "Voltinard", 5)
equipe = [a, b, c]
assert premier_valide(equipe) is a, "Personne n'est K.O. : le premier entre."
a["pv"] = 0
assert premier_valide(equipe) is b, "Le premier est K.O. : le deuxième entre."
b["pv"] = 0
c["pv"] = 0
assert premier_valide(equipe) is None, "Toute l'équipe est K.O. : None."
assert premier_valide([]) is None, "Une équipe vide : None."
c["pv"] = 3
soigner_equipe(equipe)
assert [f["pv"] for f in equipe] == [f["pv_max"] for f in equipe], "Après les soins, chaque FoxMon a ses PV maximum."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-equipe-3" label="5.3 Capturer" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Capturer

Plus un FoxMon sauvage est affaibli, plus il est facile à capturer. Les légendaires résistent beaucoup plus.

1. Écrire la fonction `proba_capture(sauvage, foxdex)` qui renvoie la probabilité de capture :
    $$\texttt{taux} \times \left(1 - \frac{\texttt{pv}}{\texttt{pv\_max}}\right)$$
    avec un taux de 0,8, ou de 0,1 si l'espèce est légendaire. La probabilité ne descend jamais sous 0,05.
2. Écrire la fonction `tenter_capture(joueur, sauvage, foxdex)` :
    - s'il ne reste aucune Fox'Ball, afficher `Plus de Fox'Ball !` et renvoyer `False` ;
    - sinon, retirer une Fox'Ball, puis tirer `random.random()` (un nombre entre 0 et 1) : s'il est plus petit que la probabilité, ajouter le sauvage avec `ajouter_foxmon`, afficher `Goupil est capturé !` et renvoyer `True` ; sinon afficher `Goupil s'est échappé !` et renvoyer `False`.

Utiliser `random.random()` écrit ainsi, avec le module devant : la vérification remplace le hasard pour tester les deux cas.

<PostIt>

- `max(0.05, p)` : au moins 0,05
- `chercher_foxmon(foxdex, sauvage["nom"])["legendaire"]`
- `random.random() < p` est vrai avec la probabilité `p`

</PostIt>

<Correction>

```python
import random

def proba_capture(sauvage, foxdex):
    if chercher_foxmon(foxdex, sauvage["nom"])["legendaire"]:
        taux = 0.1
    else:
        taux = 0.8
    return max(0.05, taux * (1 - sauvage["pv"] / sauvage["pv_max"]))


def tenter_capture(joueur, sauvage, foxdex):
    if joueur["foxballs"] == 0:
        print("Plus de Fox'Ball !")
        return False
    joueur["foxballs"] -= 1
    if random.random() < proba_capture(sauvage, foxdex):
        ajouter_foxmon(joueur, sauvage)
        print(sauvage["nom"] + " est capturé !")
        return True
    print(sauvage["nom"] + " s'est échappé !")
    return False

joueur = creer_joueur("Renard")
goupil = creer_foxmon(foxdex, "Goupil", 5)
goupil["pv"] = 2
print(proba_capture(goupil, foxdex))
print(tenter_capture(joueur, goupil, foxdex))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
import io, contextlib, random
def _sortie(fonction, *arguments):
    tampon = io.StringIO()
    with contextlib.redirect_stdout(tampon):
        valeur = fonction(*arguments)
    return valeur, tampon.getvalue()
fd = charger_foxdex("foxdex.csv")
g = creer_foxmon(fd, "Goupil", 10)
assert proba_capture(g, fd) == 0.05, "PV au maximum : la probabilité plancher, 0.05."
g["pv"] = g["pv_max"] // 2
assert abs(proba_capture(g, fd) - 0.8 * (1 - g["pv"] / g["pv_max"])) < 1e-9, "Goupil à moitié de ses PV : 0.8 × (1 - pv / pv_max)."
k = creer_foxmon(fd, "Kitsunea", 40)
k["pv"] = 1
assert abs(proba_capture(k, fd) - 0.1 * (1 - 1 / k["pv_max"])) < 1e-9, "Un légendaire a un taux de 0.1."
vrai_random = random.random
try:
    j = creer_joueur("Alex")
    random.random = lambda: 0.0
    ok, texte = _sortie(tenter_capture, j, g, fd)
    assert ok is True and j["equipe"] == [g] and j["foxballs"] == 4, "Capture réussie : le sauvage rejoint l'équipe, une Fox'Ball en moins."
    assert "Goupil est capturé !" in texte, "La capture est annoncée."
    random.random = lambda: 0.99
    h = creer_foxmon(fd, "Herbenard", 5)
    ok, texte = _sortie(tenter_capture, j, h, fd)
    assert ok is False and len(j["equipe"]) == 1 and j["foxballs"] == 3, "Capture ratée : la Fox'Ball est perdue."
    assert "Herbenard s'est échappé !" in texte, "L'échec est annoncé."
    j["foxballs"] = 0
    random.random = lambda: 0.0
    ok, texte = _sortie(tenter_capture, j, h, fd)
    assert ok is False and j["foxballs"] == 0 and "Plus de Fox'Ball !" in texte, "Sans Fox'Ball : False et le message."
finally:
    random.random = vrai_random
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-equipe-4" label="5.4 Une rencontre sauvage" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Une rencontre sauvage

Écrire la fonction `tirer_sauvage(foxdex, habitat, niveau_min, niveau_max)` qui crée le FoxMon sauvage d'une rencontre :

1. les candidats sont les noms des créatures **non légendaires** qui vivent dans cet habitat ;
2. s'il n'y a aucun candidat, la fonction renvoie `None` ;
3. sinon elle tire un nom au hasard, un niveau au hasard entre `niveau_min` et `niveau_max` inclus, et renvoie `creer_foxmon` de ce nom à ce niveau.

Les légendaires ne se rencontrent jamais dans les hautes herbes : ils attendent dans leur sanctuaire.

<PostIt>

- `random.choice(liste)`
- `random.randint(a, b)` : un entier entre `a` et `b`, **les deux inclus**
- `[f["nom"] for f in foxdex if … and not f["legendaire"]]`

</PostIt>

<Correction>

```python
import random

def tirer_sauvage(foxdex, habitat, niveau_min, niveau_max):
    candidats = [fiche["nom"] for fiche in foxdex if fiche["habitat"] == habitat and not fiche["legendaire"]]
    if candidats == []:
        return None
    return creer_foxmon(foxdex, random.choice(candidats), random.randint(niveau_min, niveau_max))

for _ in range(5):
    sauvage = tirer_sauvage(foxdex, "lac", 5, 10)
    print(sauvage["nom"], sauvage["niveau"])
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
lac = {"Goutenard", "Vaguenard", "Abyssenard", "Dracenard", "Marenard", "Ruisselard"}
tirages = [tirer_sauvage(fd, "lac", 5, 10) for _ in range(300)]
assert all(t["nom"] in lac for t in tirages), "Au lac, on ne rencontre que les créatures du lac."
assert len({t["nom"] for t in tirages}) >= 5, "Le nom est tiré au hasard."
assert {t["niveau"] for t in tirages} == set(range(5, 11)), "Les niveaux vont de 5 à 10, les deux inclus."
assert all(t["pv"] == t["pv_max"] and t["xp"] == 0 for t in tirages), "Le sauvage est créé avec creer_foxmon."
assert tirer_sauvage(fd, "sanctuaire", 30, 40) is None, "Au sanctuaire, que des légendaires : None."
assert tirer_sauvage(fd, "plage", 1, 2) is None, "Un habitat inconnu : None."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-equipe-5" label="5.5 Le combat sauvage" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Fichier nom="attaques.csv">
```csv
nom,type,puissance
Charge,Normal,35
Griffe,Normal,40
Vive-Attaque,Normal,40
Ecras'Face,Normal,40
Coupe,Normal,50
Croc Fatal,Normal,65
Coup d'Boule,Normal,70
Hyper Croc,Normal,80
Coupe-Vent,Normal,80
Souplesse,Normal,80
Force,Normal,80
Plaquage,Normal,85
Bombe Oeuf,Normal,100
Mega-Pied,Normal,120
Ultralaser,Normal,150
Double Pied,Combat,30
Poing Karate,Combat,50
Balayage,Combat,50
Pied Saute,Combat,70
Pied Voltige,Combat,85
Flammeche,Feu,40
Danse Flamme,Feu,35
Poing De Feu,Feu,75
Lance-Flammes,Feu,90
Deflagration,Feu,110
Ecume,Eau,40
Pistolet a O,Eau,40
Bulle d'O,Eau,40
Surf,Eau,90
Hydro Canon,Eau,110
Liane,Plante,35
Fouet Lianes,Plante,45
Tranch'Herbe,Plante,55
Danse-Fleur,Plante,70
Lance-Soleil,Plante,120
Eclair,Électrik,40
Onde de Choc,Électrik,60
Poing Eclair,Électrik,75
Tonnerre,Électrik,90
Fatal-Foudre,Électrik,110
Vent Glace,Glace,55
Poing Glace,Glace,75
Laser Glace,Glace,90
Blizzard,Glace,110
Dard-Venin,Poison,15
Detritus,Poison,65
Bombe Beurk,Poison,90
Tir de Boue,Sol,55
Osmerang,Sol,50
Seisme,Sol,100
Tornade,Vol,40
Cru-Aile,Vol,60
Aeropique,Vol,60
Lame d'Air,Vol,75
Vol,Vol,90
Choc Mental,Psy,50
Rafale Psy,Psy,65
Psyko,Psy,90
Dard-Nuee,Insecte,14
Piqure,Insecte,15
Double-Dard,Insecte,25
Plaie-Croix,Insecte,80
Jet-Pierres,Roche,50
Rayon Gemme,Roche,70
Eboulement,Roche,75
Lechouille,Spectre,30
Ball'Ombre,Spectre,80
Draco-Souffle,Dragon,60
Draco-Griffe,Dragon,80
Morsure,Ténèbres,60
Croc de Mort,Ténèbres,80
Griffe Acier,Acier,50
Tete de Fer,Acier,80
Vent Feerique,Fée,40
Eclat Magique,Fée,80
```
</Fichier>
<Fichier nom="types.csv">
```csv
attaquant,defenseur,multiplicateur
Normal,Roche,0.5
Normal,Acier,0.5
Normal,Spectre,0
Feu,Feu,0.5
Feu,Eau,0.5
Feu,Plante,2
Feu,Glace,2
Feu,Insecte,2
Feu,Roche,0.5
Feu,Dragon,0.5
Feu,Acier,2
Eau,Feu,2
Eau,Eau,0.5
Eau,Plante,0.5
Eau,Sol,2
Eau,Roche,2
Eau,Dragon,0.5
Électrik,Eau,2
Électrik,Électrik,0.5
Électrik,Plante,0.5
Électrik,Sol,0
Électrik,Vol,2
Électrik,Dragon,0.5
Plante,Feu,0.5
Plante,Eau,2
Plante,Plante,0.5
Plante,Poison,0.5
Plante,Sol,2
Plante,Vol,0.5
Plante,Insecte,0.5
Plante,Roche,2
Plante,Dragon,0.5
Plante,Acier,0.5
Glace,Feu,0.5
Glace,Eau,0.5
Glace,Plante,2
Glace,Glace,0.5
Glace,Sol,2
Glace,Vol,2
Glace,Dragon,2
Glace,Acier,0.5
Combat,Normal,2
Combat,Glace,2
Combat,Poison,0.5
Combat,Vol,0.5
Combat,Psy,0.5
Combat,Insecte,0.5
Combat,Roche,2
Combat,Spectre,0
Combat,Ténèbres,2
Combat,Acier,2
Combat,Fée,0.5
Poison,Plante,2
Poison,Poison,0.5
Poison,Sol,0.5
Poison,Roche,0.5
Poison,Spectre,0.5
Poison,Acier,0
Poison,Fée,2
Sol,Feu,2
Sol,Électrik,2
Sol,Plante,0.5
Sol,Poison,2
Sol,Vol,0
Sol,Insecte,0.5
Sol,Roche,2
Sol,Acier,2
Vol,Électrik,0.5
Vol,Plante,2
Vol,Combat,2
Vol,Insecte,2
Vol,Roche,0.5
Vol,Acier,0.5
Psy,Combat,2
Psy,Poison,2
Psy,Psy,0.5
Psy,Ténèbres,0
Psy,Acier,0.5
Insecte,Feu,0.5
Insecte,Plante,2
Insecte,Combat,0.5
Insecte,Poison,0.5
Insecte,Vol,0.5
Insecte,Psy,2
Insecte,Spectre,0.5
Insecte,Ténèbres,2
Insecte,Acier,0.5
Insecte,Fée,0.5
Roche,Feu,2
Roche,Glace,2
Roche,Combat,0.5
Roche,Sol,0.5
Roche,Vol,2
Roche,Insecte,2
Roche,Acier,0.5
Spectre,Normal,0
Spectre,Psy,2
Spectre,Spectre,2
Spectre,Ténèbres,0.5
Dragon,Dragon,2
Dragon,Acier,0.5
Dragon,Fée,0
Ténèbres,Combat,0.5
Ténèbres,Psy,2
Ténèbres,Spectre,2
Ténèbres,Ténèbres,0.5
Ténèbres,Fée,0.5
Acier,Feu,0.5
Acier,Eau,0.5
Acier,Électrik,0.5
Acier,Glace,2
Acier,Roche,2
Acier,Acier,0.5
Acier,Fée,2
Fée,Feu,0.5
Fée,Combat,2
Fée,Poison,0.5
Fée,Dragon,2
Fée,Ténèbres,2
Fée,Acier,0.5
```
</Fichier>
<Enonce>
### Le combat sauvage

Toutes les pièces sont prêtes. Écrire la fonction `combat_sauvage(joueur, sauvage, attaques, table, foxdex)` qui joue un combat entre l'équipe du joueur et un FoxMon sauvage, et renvoie comment il s'est terminé : `"victoire"`, `"defaite"`, `"capture"` ou `"fuite"`.

Le FoxMon actif du joueur est `premier_valide(joueur["equipe"])`. À chaque tour, la fonction affiche les PV des deux FoxMon puis demande `input("1 Attaquer  2 Capturer  3 Fuir : ")`.

- **3** : le joueur fuit, le combat est fini.
- **2** : `tenter_capture`. Si la capture réussit, le combat est fini ; sinon le sauvage attaque.
- **1** : le joueur choisit son attaque avec `choisir_attaque_joueur`, puis les deux FoxMon attaquent dans l'ordre de vitesse. Le second n'attaque que s'il n'est pas K.O.
- Toute autre réponse : on redemande, sans que personne n'attaque.

Après chaque attaque :

- si le sauvage est K.O. : le FoxMon actif gagne `xp_gagnee(sauvage)` points d'expérience, tente d'évoluer, et c'est la victoire ;
- si le FoxMon actif est K.O. : le suivant prend le relais (`premier_valide`) ; s'il n'y en a plus, c'est la défaite.

<PostIt>

- `while True:` et un `return` pour chaque fin
- toutes les fonctions des parties 3, 4 et 5 sont déjà écrites
- `actif = premier_valide(joueur["equipe"])` après un K.O.

</PostIt>

<Indices>
<Indice>

Écrire d'abord une version qui gère seulement la fuite et l'attaque, sans relais : le joueur attaque puis le sauvage riposte. Ajouter ensuite l'ordre de vitesse, puis la capture, puis le relais.

</Indice>
<Indice>

Le même bloc revient plusieurs fois (« si l'actif est K.O., passer au suivant ou perdre »). Il peut devenir une petite fonction, ou être placé une seule fois à la fin du tour.

</Indice>
<Indice>

```text
FONCTION combat_sauvage(joueur, sauvage, attaques, table, foxdex)
    actif ← premier_valide(joueur["equipe"])
    RÉPÉTER
        AFFICHER les PV des deux FoxMon
        action ← saisie
        SI action = "3" ALORS RENVOYER "fuite"
        SI action = "2"
            SI tenter_capture(...) ALORS RENVOYER "capture"
            le sauvage attaque actif
        SINON SI action = "1"
            attaque ← choisir_attaque_joueur(actif)
            les deux attaquent dans l'ordre de vitesse
            SI sauvage K.O. ALORS gagner_xp, evoluer, RENVOYER "victoire"
        SINON recommencer le tour
        SI actif K.O.
            actif ← premier_valide(joueur["equipe"])
            SI actif = None ALORS RENVOYER "defaite"
```

</Indice>
</Indices>

<Correction>

```python
def combat_sauvage(joueur, sauvage, attaques, table, foxdex):
    print("Un " + sauvage["nom"] + " sauvage apparaît !")
    actif = premier_valide(joueur["equipe"])
    while True:
        print(actif["nom"] + " : " + str(actif["pv"]) + "/" + str(actif["pv_max"]) + " PV | "
              + sauvage["nom"] + " : " + str(sauvage["pv"]) + "/" + str(sauvage["pv_max"]) + " PV")
        action = input("1 Attaquer  2 Capturer  3 Fuir : ")
        if action == "3":
            print("Tu prends la fuite.")
            return "fuite"
        if action == "2":
            if tenter_capture(joueur, sauvage, foxdex):
                return "capture"
        elif action == "1":
            attaque = choisir_attaque_joueur(actif)
            if premier_a_jouer(actif, sauvage) is actif:
                attaquer(actif, sauvage, attaque, attaques, table)
                if est_ko(sauvage):
                    print(sauvage["nom"] + " est K.O. !")
                    gagner_xp(actif, xp_gagnee(sauvage), foxdex)
                    evoluer(actif, foxdex)
                    return "victoire"
                attaquer(sauvage, actif, choisir_attaque_ordi(sauvage), attaques, table)
            else:
                attaquer(sauvage, actif, choisir_attaque_ordi(sauvage), attaques, table)
                if not est_ko(actif):
                    attaquer(actif, sauvage, attaque, attaques, table)
                    if est_ko(sauvage):
                        print(sauvage["nom"] + " est K.O. !")
                        gagner_xp(actif, xp_gagnee(sauvage), foxdex)
                        evoluer(actif, foxdex)
                        return "victoire"
            if est_ko(actif):
                print(actif["nom"] + " est K.O. !")
                actif = premier_valide(joueur["equipe"])
                if actif is None:
                    print("Toute ton équipe est K.O.")
                    return "defaite"
                print("En avant, " + actif["nom"] + " !")
            continue
        else:
            continue
        # Capture ratée : le sauvage attaque.
        attaquer(sauvage, actif, choisir_attaque_ordi(sauvage), attaques, table)
        if est_ko(actif):
            print(actif["nom"] + " est K.O. !")
            actif = premier_valide(joueur["equipe"])
            if actif is None:
                print("Toute ton équipe est K.O.")
                return "defaite"
            print("En avant, " + actif["nom"] + " !")

joueur = creer_joueur("Renard")
ajouter_foxmon(joueur, creer_foxmon(foxdex, "Braisinard", 8))
print(combat_sauvage(joueur, tirer_sauvage(foxdex, "prairie", 3, 5), attaques, table, foxdex))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
attaques = charger_attaques("attaques.csv")
table = charger_types("types.csv")
```

</CodeDepart>
<Verification>

```python
ENTREES = ["3", "3", "3", "3", "3", "3", "3", "3", "3", "3"]
import io, contextlib, random
def _jouer(saisies, *arguments):
    global input
    reponses = list(saisies)
    ancien = input
    input = lambda message="": reponses.pop(0)
    tampon = io.StringIO()
    try:
        with contextlib.redirect_stdout(tampon):
            valeur = combat_sauvage(*arguments)
    finally:
        input = ancien
    return valeur, tampon.getvalue(), reponses
fd = charger_foxdex("foxdex.csv")
at = charger_attaques("attaques.csv")
tb = charger_types("types.csv")
j = creer_joueur("Alex")
b = creer_foxmon(fd, "Braisinard", 20)
ajouter_foxmon(j, b)
s = creer_foxmon(fd, "Herbenard", 5)
fin, texte, reste = _jouer(["3"], j, s, at, tb, fd)
assert fin == "fuite" and reste == [], "3 : fuite immédiate."
s["pv"] = 1
fin, texte, reste = _jouer(["9", "1", "2"], j, s, at, tb, fd)
assert fin == "victoire" and reste == [], "9 est ignoré, puis 1 et l'attaque 2 : victoire en un coup."
assert s["pv"] == 0 and b["xp"] == 50, "Le sauvage est K.O. et Braisinard gagne 10 × 5 = 50 points."
vrai_random = random.random
try:
    random.random = lambda: 0.0
    s2 = creer_foxmon(fd, "Goupil", 5)
    fin, texte, reste = _jouer(["2"], j, s2, at, tb, fd)
    assert fin == "capture" and s2 in j["equipe"], "2 avec une capture réussie : le sauvage rejoint l'équipe."
finally:
    random.random = vrai_random
j2 = creer_joueur("Sam")
f1 = creer_foxmon(fd, "Larvenard", 2)
f2 = creer_foxmon(fd, "Cocoonard", 2)
ajouter_foxmon(j2, f1)
ajouter_foxmon(j2, f2)
monstre = creer_foxmon(fd, "Wyvernard", 70)
fin, texte, reste = _jouer(["1", "1", "1", "1"], j2, monstre, at, tb, fd)
assert fin == "defaite" and f1["pv"] == 0 and f2["pv"] == 0, "Deux FoxMon battus l'un après l'autre : défaite."
assert reste == [], "Le second FoxMon prend le relais avant la défaite."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## 6. La sauvegarde <Icone nom="save" />

Une partie qui s'arrête doit pouvoir reprendre. On sauvegarde l'équipe dans un fichier CSV, une ligne par FoxMon, avec juste ce qui ne se retrouve pas dans le FoxDex : le nom, le niveau, l'expérience et les PV.

<ExerciseTabs courseId="proj_foxmon_sauvegarde" courseTitle="FoxMon : la sauvegarde">

<ExerciseSection id="1nsi-foxmon-sauvegarde-1" label="6.1 Écrire la sauvegarde" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Écrire la sauvegarde

Écrire la procédure `sauvegarder_equipe(joueur, nom_fichier)` qui écrit l'équipe du joueur dans un fichier CSV : une ligne d'en-tête `nom,niveau,xp,pv`, puis une ligne par FoxMon de l'équipe.

```csv
nom,niveau,xp,pv
Braisinard,12,40,25
Goupil,8,0,31
```

<PostIt>

- `with open(nom_fichier, "w", encoding="utf-8") as f:`
- `f.write(texte)` n'ajoute pas de retour à la ligne : finir par `"\n"`
- `str(nombre)` pour écrire un nombre

</PostIt>

<Correction>

```python
def sauvegarder_equipe(joueur, nom_fichier):
    with open(nom_fichier, "w", encoding="utf-8") as f:
        f.write("nom,niveau,xp,pv\n")
        for foxmon in joueur["equipe"]:
            f.write(foxmon["nom"] + "," + str(foxmon["niveau"]) + "," + str(foxmon["xp"]) + "," + str(foxmon["pv"]) + "\n")

joueur = creer_joueur("Renard")
ajouter_foxmon(joueur, creer_foxmon(foxdex, "Braisinard", 12))
ajouter_foxmon(joueur, creer_foxmon(foxdex, "Goupil", 8))
sauvegarder_equipe(joueur, "sauvegarde.csv")
with open("sauvegarde.csv", encoding="utf-8") as f:
    print(f.read())
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
j = creer_joueur("Alex")
b = creer_foxmon(fd, "Braisinard", 12)
b["xp"] = 40
b["pv"] = 25
ajouter_foxmon(j, b)
ajouter_foxmon(j, creer_foxmon(fd, "Goupil", 8))
j["reserve"].append(creer_foxmon(fd, "Herbenard", 3))
sauvegarder_equipe(j, "test_sauvegarde.csv")
with open("test_sauvegarde.csv", encoding="utf-8") as __f:
    lignes = __f.read().strip().splitlines()
assert lignes[0] == "nom,niveau,xp,pv", "La première ligne est l'en-tête nom,niveau,xp,pv."
assert lignes[1] == "Braisinard,12,40,25", "Une ligne par FoxMon : Braisinard,12,40,25."
assert lignes[2] == "Goupil,8,0," + str(j["equipe"][1]["pv"]), "Deuxième FoxMon : Goupil."
assert len(lignes) == 3, "Seule l'équipe est sauvegardée, pas la réserve."
sauvegarder_equipe(creer_joueur("Vide"), "test_sauvegarde.csv")
with open("test_sauvegarde.csv", encoding="utf-8") as __f:
    assert __f.read().strip() == "nom,niveau,xp,pv", "Une équipe vide : l'en-tête seul, l'ancien contenu est remplacé."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-sauvegarde-2" label="6.2 Reprendre la partie" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Fichier nom="sauvegarde.csv">
```csv
nom,niveau,xp,pv
Flamrenard,18,120,30
Goupil,15,0,40
Pixinard,9,10,0
```
</Fichier>
<Enonce>
### Reprendre la partie

Écrire la fonction `charger_equipe(nom_fichier, foxdex)` qui lit une sauvegarde et renvoie la liste des FoxMon de l'équipe. Pour chaque ligne, recréer le FoxMon avec `creer_foxmon` (qui retrouve type, attaques et statistiques), puis remettre son expérience et ses PV.

Charger `sauvegarde.csv`, fourni dans l'onglet à côté, et afficher le nom, le niveau et les PV de chaque FoxMon.

<PostIt>

- `csv.DictReader` : les valeurs sont des chaînes
- `int(ligne["niveau"])`
- modifier le dictionnaire renvoyé par `creer_foxmon` avant de l'ajouter

</PostIt>

<Correction>

```python
import csv

def charger_equipe(nom_fichier, foxdex):
    equipe = []
    with open(nom_fichier, encoding="utf-8") as f:
        for ligne in csv.DictReader(f):
            foxmon = creer_foxmon(foxdex, ligne["nom"], int(ligne["niveau"]))
            foxmon["xp"] = int(ligne["xp"])
            foxmon["pv"] = int(ligne["pv"])
            equipe.append(foxmon)
    return equipe

for foxmon in charger_equipe("sauvegarde.csv", foxdex):
    print(foxmon["nom"], foxmon["niveau"], foxmon["pv"], "/", foxmon["pv_max"])
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
eq = charger_equipe("sauvegarde.csv", fd)
assert isinstance(eq, list) and len(eq) == 3, "La sauvegarde fournie contient 3 FoxMon."
assert eq[0]["nom"] == "Flamrenard" and eq[0]["niveau"] == 18 and eq[0]["xp"] == 120 and eq[0]["pv"] == 30, "Flamrenard niveau 18, 120 points, 30 PV."
assert eq[0]["pv_max"] == 48 and eq[0]["attaques"] == ["Griffe", "Flammeche", "Danse Flamme"], "Le reste vient du FoxDex : 48 PV maximum et ses attaques."
assert eq[2]["nom"] == "Pixinard" and eq[2]["pv"] == 0, "Un FoxMon K.O. reste K.O. après le chargement."
with open("autre.csv", "w", encoding="utf-8") as __f:
    __f.write("nom,niveau,xp,pv\nGoupil,10,5,7\n")
autre = charger_equipe("autre.csv", fd)
assert len(autre) == 1 and autre[0]["nom"] == "Goupil" and autre[0]["xp"] == 5 and autre[0]["pv"] == 7, "La fonction lit le fichier dont on lui donne le nom."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>


## Pour aller plus loin : le jeu avec pygame <Icone nom="map" />

Les règles du jeu sont prêtes. Il reste à leur donner un monde : une carte vue du dessus, des hautes herbes où se cachent les créatures, un centre de soin, des sanctuaires où dorment les légendaires, et un écran de combat. Cette partie utilise la bibliothèque **pygame**, qui dessine des jeux en 2D.

<div className="course-gallery is-wide">
  <figure><img src="/content/2/foxmon/apercu_carte.png" alt="La carte de FoxMon : hautes herbes, forêt, lac, montagne et sanctuaires" width="480" height="330" /><figcaption>La carte</figcaption></figure>
  <figure><img src="/content/2/foxmon/apercu_combat.png" alt="Un combat entre Braisinard et un Herbenard sauvage" width="480" height="330" /><figcaption>Un combat</figcaption></figure>
</div>

### Dans la page ou sur l'ordinateur

Deux façons de travailler, au choix :

- **Dans la page**, sans rien installer : le lecteur pygame de la partie « Le moteur du jeu » contient deux fichiers modifiables, `jeu.py` et `foxmon_regles.py`. Le travail est gardé dans ce navigateur ; le bouton « Télécharger » en fait une copie.
- **Sur l'ordinateur**, avec le kit : [télécharger le kit FoxMon (foxmon_kit.zip)](/content/2/foxmon/foxmon_kit.zip).

```text
foxmon_kit/
├── jeu.py              le moteur du jeu, à écrire étape par étape
├── foxmon_regles.py    les fonctions des parties 1 à 6, à compléter
├── carte.txt           la carte du monde
├── donnees/            foxdex.csv, attaques.csv, types.csv
└── images/
    ├── sprites/        001.png … 060.png : les 60 créatures
    ├── decor/          arbre, rocher, herbes, fougères, centre, sanctuaire, joueur…
    └── tuiles/         herbe, foret, sable, eau, eboulis, grotte, ruines
```

Sur l'ordinateur :

1. Décompresser le kit et ouvrir le dossier `foxmon_kit` dans Thonny, VS Code ou l'éditeur habituel. Les programmes doivent être lancés **depuis ce dossier**, sinon les chemins `donnees/…` et `images/…` ne seront pas trouvés.
2. Installer pygame : dans Thonny, menu *Outils → Gérer les paquets*, chercher `pygame` puis *Installer* ; ailleurs, dans un terminal : `pip install pygame`.

Dans les deux cas, `foxmon_regles.py` doit contenir les fonctions écrites dans les parties 1 à 6 et dans la partie « La carte » ci-dessous. Dans la page, le bouton « Mes fonctions réussies » du lecteur le remplit avec la bibliothèque du projet : les fonctions des exercices réussis, sans rien recopier. Sur l'ordinateur, le même bouton suivi de « Télécharger » donne le fichier à mettre dans le dossier du kit.

### La carte en Python

La carte est un fichier texte : un caractère par case.

```text
########################
#J...HHHHH.....LL~~~~~~#
#....HHHHH.....LL~~~~~~#
#.C..HHHHH......L~~~~~~#
```

Chargée en mémoire, c'est une **liste de listes** : `carte[i][j]` est la case de la ligne `i`, colonne `j`. Ce que fait chaque symbole est rangé dans un dictionnaire de dictionnaires, `TUILES` :

| Symbole | Case | Bloque le passage | Habitat des rencontres |
|---|---|---|---|
| `.` | herbe rase | non | aucune rencontre |
| `H` | hautes herbes | non | prairie |
| `F` | fougères | non | foret |
| `L` | roseaux | non | lac |
| `G` | sol de grotte | non | grotte |
| `M` | éboulis | non | montagne |
| `U` | ruines | non | ruines |
| `#` | arbre | oui | |
| `R` | rocher | oui | |
| `~` | eau | oui | |
| `C` | centre de soin | non | |
| `S` | sanctuaire | non | |

`J` marque le départ du joueur : une fois sa position trouvée, la case redevient de l'herbe rase.

Ces fonctions ne dépendent pas de pygame : elles se testent dans l'éditeur du site.

<ExerciseTabs courseId="proj_foxmon_carte" courseTitle="FoxMon : la carte">

<ExerciseSection id="1nsi-foxmon-carte-1" label="7.1 Lire la carte" type="python">
<Fichier nom="carte.txt">
```text
########################
#J...HHHHH.....LL~~~~~~#
#....HHHHH.....LL~~~~~~#
#.C..HHHHH......L~~~~~~#
#..............LL~~~S~~#
#HHH....###.........LL.#
#HHH...#FFFF#..........#
#......#FFFF#...RMRRRRR#
##.....#FFFF#...RMMMMMR#
#F......FFFF....RMMMSMR#
#FF.....FFF.....RMMRRRR#
#FFF....#.#.....RMMRGGG#
#UUU.......RRR..RRRRGGG#
#UUS.......RRR.....GGSG#
########################
```
</Fichier>
<Enonce>
### Lire la carte

Écrire la fonction `charger_carte(nom_fichier)` qui lit le fichier texte et renvoie la carte sous forme de liste de listes de caractères. Les lignes vides sont ignorées.

```python
>>> carte = charger_carte("carte.txt")
>>> carte[1][:6]
['#', 'J', '.', '.', '.', 'H']
>>> len(carte), len(carte[0])
(15, 24)
```

<PostIt>

- `for ligne in f:` lit le fichier ligne par ligne
- `ligne.rstrip("\n")` enlève le retour à la ligne
- `list("abc")` donne `['a', 'b', 'c']`

</PostIt>

<Indices>
<Indice>

Chaque ligne lue se termine par `"\n"` (sauf peut-être la dernière). Il faut l'enlever avant de transformer la ligne en liste, sinon chaque ligne aurait une case de trop.

</Indice>
</Indices>

<Correction>

```python
def charger_carte(nom_fichier):
    carte = []
    with open(nom_fichier, encoding="utf-8") as f:
        for ligne in f:
            ligne = ligne.rstrip("\n")
            if ligne != "":
                carte.append(list(ligne))
    return carte

carte = charger_carte("carte.txt")
print(len(carte), len(carte[0]))
print(carte[1])
```

</Correction>
</Enonce>
<Verification>

```python
c = charger_carte("carte.txt")
assert isinstance(c, list) and len(c) == 15, "La carte a 15 lignes."
assert all(isinstance(l, list) and len(l) == 24 for l in c), "Chaque ligne est une liste de 24 caractères, sans le retour à la ligne."
assert c[1][:6] == ['#', 'J', '.', '.', '.', 'H'], "La ligne 1 commence par #, J, puis trois cases d'herbe rase."
assert c[3][2] == "C", "Le centre de soin est ligne 3, colonne 2."
with open("mini.txt", "w", encoding="utf-8") as __f:
    __f.write("#.#\n\n#J#\n")
assert charger_carte("mini.txt") == [["#", ".", "#"], ["#", "J", "#"]], "Les lignes vides sont ignorées, et la fonction lit le fichier donné."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-carte-2" label="7.2 Trouver une case" type="python">
<Fichier nom="carte.txt">
```text
########################
#J...HHHHH.....LL~~~~~~#
#....HHHHH.....LL~~~~~~#
#.C..HHHHH......L~~~~~~#
#..............LL~~~S~~#
#HHH....###.........LL.#
#HHH...#FFFF#..........#
#......#FFFF#...RMRRRRR#
##.....#FFFF#...RMMMMMR#
#F......FFFF....RMMMSMR#
#FF.....FFF.....RMMRRRR#
#FFF....#.#.....RMMRGGG#
#UUU.......RRR..RRRRGGG#
#UUS.......RRR.....GGSG#
########################
```
</Fichier>
<Enonce>
### Trouver une case

Écrire la fonction `trouver(carte, symbole)` qui renvoie la position `(ligne, colonne)` de la première case qui contient `symbole`, en lisant la carte ligne par ligne, de gauche à droite. Si le symbole n'est nulle part, elle renvoie `None`.

```python
>>> trouver(carte, "J")
(1, 1)
>>> trouver(carte, "C")
(3, 2)
```

Une position est un **tuple** de deux entiers : il ne change pas une fois créé.

<PostIt>

- deux boucles imbriquées : `for i in range(len(carte)):` puis `for j in range(len(carte[i])):`
- `return (i, j)` renvoie un tuple

</PostIt>

<Correction>

```python
def trouver(carte, symbole):
    for i in range(len(carte)):
        for j in range(len(carte[i])):
            if carte[i][j] == symbole:
                return (i, j)
    return None

print(trouver(carte, "J"), trouver(carte, "S"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

carte = charger_carte("carte.txt")
```

</CodeDepart>
<Verification>

```python
c = charger_carte("carte.txt")
assert trouver(c, "J") == (1, 1), "Le départ J est en (1, 1)."
assert trouver(c, "C") == (3, 2), "Le centre C est en (3, 2)."
assert trouver(c, "S") == (4, 20), "Le premier sanctuaire en lisant ligne par ligne est en (4, 20)."
assert trouver(c, "Z") is None, "Un symbole absent : None."
assert trouver([["a", "b"], ["b", "a"]], "b") == (0, 1), "La première occurrence, ligne par ligne."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-carte-3" label="7.3 Peut-on marcher ici ?" type="python">
<Fichier nom="carte.txt">
```text
########################
#J...HHHHH.....LL~~~~~~#
#....HHHHH.....LL~~~~~~#
#.C..HHHHH......L~~~~~~#
#..............LL~~~S~~#
#HHH....###.........LL.#
#HHH...#FFFF#..........#
#......#FFFF#...RMRRRRR#
##.....#FFFF#...RMMMMMR#
#F......FFFF....RMMMSMR#
#FF.....FFF.....RMMRRRR#
#FFF....#.#.....RMMRGGG#
#UUU.......RRR..RRRRGGG#
#UUS.......RRR.....GGSG#
########################
```
</Fichier>
<Enonce>
### Peut-on marcher ici ?

Le dictionnaire `TUILES` est déjà écrit dans l'éditeur. Par exemple `TUILES["#"]["bloquant"]` vaut `True` et `TUILES["H"]["habitat"]` vaut `"prairie"`.

Écrire la fonction `case_libre(carte, ligne, colonne)` qui renvoie `True` si on peut marcher sur cette case : elle doit être **dans la carte** et sa tuile ne doit pas être bloquante.

Les positions hors de la carte (ligne ou colonne négative, ou trop grande) renvoient `False` sans provoquer d'erreur. Attention : en Python, `carte[-1]` ne provoque pas d'erreur, il donne la dernière ligne !

<PostIt>

- tester les bornes **avant** de lire `carte[ligne][colonne]`
- `0 <= ligne < len(carte)`
- `not TUILES[symbole]["bloquant"]`

</PostIt>

<Correction>

```python
def case_libre(carte, ligne, colonne):
    if ligne < 0 or ligne >= len(carte) or colonne < 0 or colonne >= len(carte[ligne]):
        return False
    return not TUILES[carte[ligne][colonne]]["bloquant"]

print(case_libre(carte, 1, 2), case_libre(carte, 0, 0), case_libre(carte, -1, 3))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

TUILES = {
    ".": {"nom": "herbe rase", "bloquant": False, "habitat": None},
    "H": {"nom": "hautes herbes", "bloquant": False, "habitat": "prairie"},
    "F": {"nom": "fougères", "bloquant": False, "habitat": "foret"},
    "L": {"nom": "roseaux", "bloquant": False, "habitat": "lac"},
    "G": {"nom": "sol de grotte", "bloquant": False, "habitat": "grotte"},
    "M": {"nom": "éboulis", "bloquant": False, "habitat": "montagne"},
    "U": {"nom": "ruines", "bloquant": False, "habitat": "ruines"},
    "#": {"nom": "arbre", "bloquant": True, "habitat": None},
    "R": {"nom": "rocher", "bloquant": True, "habitat": None},
    "~": {"nom": "eau", "bloquant": True, "habitat": None},
    "C": {"nom": "centre de soin", "bloquant": False, "habitat": None},
    "S": {"nom": "sanctuaire", "bloquant": False, "habitat": None},
}

carte = charger_carte("carte.txt")
```

</CodeDepart>
<Verification>

```python
c = charger_carte("carte.txt")
c[1][1] = "."
assert case_libre(c, 1, 2) is True, "L'herbe rase est libre."
assert case_libre(c, 1, 5) is True, "Les hautes herbes sont libres."
assert case_libre(c, 0, 0) is False, "Un arbre bloque."
assert case_libre(c, 1, 20) is False, "L'eau bloque."
assert case_libre(c, 7, 16) is False, "Un rocher bloque."
assert case_libre(c, 3, 2) is True, "On peut entrer dans le centre de soin."
assert case_libre(c, -1, 3) is False and case_libre(c, 3, -1) is False, "Une position négative est hors de la carte."
assert case_libre(c, 15, 3) is False and case_libre(c, 3, 24) is False, "Une position trop grande est hors de la carte, sans erreur."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-carte-4" label="7.4 Se déplacer" type="python">
<Fichier nom="carte.txt">
```text
########################
#J...HHHHH.....LL~~~~~~#
#....HHHHH.....LL~~~~~~#
#.C..HHHHH......L~~~~~~#
#..............LL~~~S~~#
#HHH....###.........LL.#
#HHH...#FFFF#..........#
#......#FFFF#...RMRRRRR#
##.....#FFFF#...RMMMMMR#
#F......FFFF....RMMMSMR#
#FF.....FFF.....RMMRRRR#
#FFF....#.#.....RMMRGGG#
#UUU.......RRR..RRRRGGG#
#UUS.......RRR.....GGSG#
########################
```
</Fichier>
<Enonce>
### Se déplacer

1. Créer le dictionnaire `DIRECTIONS` qui associe à chaque direction le décalage `(décalage de ligne, décalage de colonne)` :
    `"haut"` → `(-1, 0)`, `"bas"` → `(1, 0)`, `"gauche"` → `(0, -1)`, `"droite"` → `(0, 1)`.
2. Écrire la fonction `deplacer(position, direction, carte)` qui renvoie la nouvelle position après un pas dans cette direction. Si la case visée n'est pas libre, le joueur ne bouge pas : la fonction renvoie la position de départ.

```python
>>> deplacer((1, 1), "droite", carte)
(1, 2)
>>> deplacer((1, 1), "haut", carte)     # un arbre au-dessus
(1, 1)
```

<PostIt>

- `di, dj = DIRECTIONS[direction]` : on « déballe » le tuple
- `position[0]` : la ligne, `position[1]` : la colonne
- `case_libre` est déjà écrite

</PostIt>

<Correction>

```python
DIRECTIONS = {"haut": (-1, 0), "bas": (1, 0), "gauche": (0, -1), "droite": (0, 1)}

def deplacer(position, direction, carte):
    di, dj = DIRECTIONS[direction]
    i, j = position[0] + di, position[1] + dj
    if case_libre(carte, i, j):
        return (i, j)
    return position

print(deplacer((1, 1), "droite", carte))
print(deplacer((1, 1), "haut", carte))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

carte = charger_carte("carte.txt")
```

</CodeDepart>
<Verification>

```python
assert DIRECTIONS == {"haut": (-1, 0), "bas": (1, 0), "gauche": (0, -1), "droite": (0, 1)}, "Les quatre directions et leurs décalages."
c = charger_carte("carte.txt")
c[1][1] = "."
assert deplacer((1, 1), "droite", c) == (1, 2), "Un pas à droite."
assert deplacer((1, 1), "bas", c) == (2, 1), "Un pas vers le bas."
assert deplacer((1, 1), "haut", c) == (1, 1), "Un arbre au-dessus : on ne bouge pas."
assert deplacer((1, 1), "gauche", c) == (1, 1), "Un arbre à gauche : on ne bouge pas."
assert deplacer((1, 15), "droite", c) == (1, 16) and deplacer((1, 16), "droite", c) == (1, 16), "On marche dans les roseaux, mais pas dans l'eau."
assert isinstance(deplacer((1, 1), "droite", c), tuple), "Une position est un tuple."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-carte-5" label="7.5 Les hautes herbes" type="python">
<Fichier nom="carte.txt">
```text
########################
#J...HHHHH.....LL~~~~~~#
#....HHHHH.....LL~~~~~~#
#.C..HHHHH......L~~~~~~#
#..............LL~~~S~~#
#HHH....###.........LL.#
#HHH...#FFFF#..........#
#......#FFFF#...RMRRRRR#
##.....#FFFF#...RMMMMMR#
#F......FFFF....RMMMSMR#
#FF.....FFF.....RMMRRRR#
#FFF....#.#.....RMMRGGG#
#UUU.......RRR..RRRRGGG#
#UUS.......RRR.....GGSG#
########################
```
</Fichier>
<Enonce>
### Les hautes herbes

Écrire la fonction `rencontre(carte, position, proba)` appelée après chaque pas du joueur :

- si la case n'a pas d'habitat (`TUILES[…]["habitat"]` vaut `None`), elle renvoie `None` ;
- sinon elle tire `random.random()` : s'il est plus petit que `proba`, une créature surgit et la fonction renvoie l'**habitat** de la case (`"prairie"`, `"foret"`…) ; sinon elle renvoie `None`.

Le jeu appellera ensuite `tirer_sauvage(foxdex, habitat, …)` avec cet habitat.

<PostIt>

- `import random` puis `random.random()`
- `symbole = carte[position[0]][position[1]]`
- `x is None` teste la valeur `None`

</PostIt>

<Correction>

```python
import random

def rencontre(carte, position, proba):
    habitat = TUILES[carte[position[0]][position[1]]]["habitat"]
    if habitat is None:
        return None
    if random.random() < proba:
        return habitat
    return None

for _ in range(10):
    print(rencontre(carte, (1, 5), 0.3))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

carte = charger_carte("carte.txt")
```

</CodeDepart>
<Verification>

```python
import random
c = charger_carte("carte.txt")
vrai_random = random.random
try:
    random.random = lambda: 0.0
    assert rencontre(c, (1, 5), 0.1) == "prairie", "Hautes herbes et tirage favorable : une rencontre de la prairie."
    assert rencontre(c, (6, 8), 0.1) == "foret", "Dans les fougères : une rencontre de la forêt."
    assert rencontre(c, (11, 21), 0.1) == "grotte", "Dans la grotte : une rencontre de la grotte."
    assert rencontre(c, (1, 2), 0.1) is None, "Sur l'herbe rase, jamais de rencontre."
    assert rencontre(c, (3, 2), 0.1) is None, "Dans le centre de soin, jamais de rencontre."
    random.random = lambda: 0.5
    assert rencontre(c, (1, 5), 0.1) is None, "Tirage 0.5 avec une probabilité de 0.1 : pas de rencontre."
    assert rencontre(c, (1, 5), 0.6) == "prairie", "Tirage 0.5 avec une probabilité de 0.6 : rencontre."
finally:
    random.random = vrai_random
```

</Verification>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-carte-6" label="7.6 Les images des créatures" type="python">
<Fichier nom="foxdex.csv">
```csv
numero,nom,type,pv,atq,def,vit,attaques,evolution,niveau_evolution,habitat,legendaire
1,Herbenard,Plante,45,49,49,45,Charge;Liane,Feuillenard,16,prairie,non
2,Feuillenard,Plante,60,62,63,60,Charge;Liane;Tranch'Herbe,Sylvagoupil,32,foret,non
3,Sylvagoupil,Plante,80,82,83,80,Fouet Lianes;Tranch'Herbe;Danse-Fleur;Lance-Soleil,,0,foret,non
4,Braisinard,Feu,39,52,43,65,Griffe;Flammeche,Flamrenard,16,prairie,non
5,Flamrenard,Feu,58,64,58,80,Griffe;Flammeche;Danse Flamme,Infernard,36,montagne,non
6,Infernard,Feu,78,84,78,100,Lance-Flammes;Poing De Feu;Deflagration;Coupe-Vent,,0,montagne,non
7,Goutenard,Eau,44,48,65,43,Charge;Ecume,Vaguenard,16,lac,non
8,Vaguenard,Eau,59,63,80,58,Charge;Pistolet a O;Bulle d'O,Abyssenard,36,lac,non
9,Abyssenard,Eau,79,83,100,78,Surf;Hydro Canon;Coup d'Boule;Laser Glace,,0,lac,non
10,Renardeau,Normal,40,45,40,56,Charge;Vive-Attaque,Goupil,18,prairie,non
11,Goupil,Normal,63,70,60,91,Vive-Attaque;Croc Fatal;Hyper Croc;Plaquage,,0,prairie,non
12,Voltinard,Électrik,35,55,40,90,Eclair;Vive-Attaque,Fulminard,22,prairie,non
13,Fulminard,Électrik,60,90,55,110,Tonnerre;Poing Eclair;Onde de Choc;Fatal-Foudre,,0,prairie,non
14,Plumenard,Vol,40,45,40,56,Tornade;Vive-Attaque,Envolard,18,foret,non
15,Envolard,Vol,63,60,55,71,Tornade;Cru-Aile;Aeropique,Cielrenard,36,montagne,non
16,Cielrenard,Vol,83,80,75,101,Cru-Aile;Lame d'Air;Vol;Coupe-Vent,,0,montagne,non
17,Larvenard,Insecte,40,35,30,45,Charge;Piqure,Cocoonard,7,foret,non
18,Cocoonard,Insecte,50,25,55,30,Charge;Double-Dard,Papillenard,10,foret,non
19,Papillenard,Insecte,60,45,50,70,Dard-Nuee;Plaie-Croix;Rafale Psy;Tornade,,0,foret,non
20,Toxinard,Poison,35,60,44,55,Dard-Venin;Morsure,Venimard,22,grotte,non
21,Venimard,Poison,60,85,69,80,Detritus;Bombe Beurk;Morsure;Croc de Mort,,0,grotte,non
22,Fouinard,Sol,50,75,85,40,Griffe;Tir de Boue,Terrenard,22,grotte,non
23,Terrenard,Sol,75,100,110,65,Osmerang;Seisme;Griffe Acier;Tir de Boue,,0,grotte,non
24,Caillenard,Roche,40,80,100,20,Charge;Jet-Pierres,Rochenard,25,montagne,non
25,Rochenard,Roche,55,95,115,35,Jet-Pierres;Rayon Gemme;Coup d'Boule,Granigoupil,40,montagne,non
26,Granigoupil,Roche,80,110,130,45,Eboulement;Rayon Gemme;Seisme;Plaquage,,0,montagne,non
27,Boxenard,Combat,50,80,50,50,Poing Karate;Double Pied,Judonard,28,montagne,non
28,Judonard,Combat,70,115,70,75,Pied Voltige;Pied Saute;Balayage;Mega-Pied,,0,montagne,non
29,Psynard,Psy,25,20,15,90,Choc Mental;Charge,Mentalnard,16,ruines,non
30,Mentalnard,Psy,40,35,30,105,Choc Mental;Rafale Psy,Hypnogoupil,36,ruines,non
31,Hypnogoupil,Psy,55,50,45,120,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,ruines,non
32,Ectonard,Spectre,30,35,30,80,Lechouille;Morsure,Spectrenard,25,ruines,non
33,Spectrenard,Spectre,60,65,60,110,Ball'Ombre;Lechouille;Psyko;Croc de Mort,,0,ruines,non
34,Givrenard,Glace,50,55,55,50,Vent Glace;Charge,Blizzenard,30,montagne,non
35,Blizzenard,Glace,80,85,85,70,Laser Glace;Blizzard;Poing Glace;Vent Glace,,0,montagne,non
36,Pixinard,Fée,45,40,50,60,Vent Feerique;Charge,Fabulenard,26,foret,non
37,Fabulenard,Fée,75,70,80,80,Eclat Magique;Vent Feerique;Psyko;Plaquage,,0,foret,non
38,Ombrenard,Ténèbres,45,60,40,70,Morsure;Griffe,Nocturnard,28,foret,non
39,Nocturnard,Ténèbres,70,90,65,95,Croc de Mort;Morsure;Ball'Ombre;Hyper Croc,,0,foret,non
40,Ferrenard,Acier,50,70,100,30,Griffe Acier;Charge,Acierenard,30,grotte,non
41,Acierenard,Acier,70,90,140,50,Tete de Fer;Griffe Acier;Seisme;Coup d'Boule,,0,grotte,non
42,Dracenard,Dragon,41,64,45,50,Draco-Souffle;Griffe,Draconard,30,lac,non
43,Draconard,Dragon,61,84,65,70,Draco-Souffle;Draco-Griffe;Vive-Attaque,Wyvernard,55,montagne,non
44,Wyvernard,Dragon,91,134,95,80,Draco-Griffe;Lance-Flammes;Vol;Ultralaser,,0,montagne,non
45,Marenard,Eau,65,60,70,60,Surf;Bulle d'O;Laser Glace,,0,lac,non
46,Sablinard,Sol,40,55,45,60,Tir de Boue;Griffe,Fennedune,24,grotte,non
47,Fennedune,Sol,70,85,70,95,Osmerang;Seisme;Croc Fatal;Tir de Boue,,0,grotte,non
48,Lanternard,Feu,60,70,60,75,Danse Flamme;Lance-Flammes;Ball'Ombre,,0,ruines,non
49,Dormenard,Normal,110,90,65,30,Plaquage;Coup d'Boule;Ultralaser,,0,prairie,non
50,Gloutonard,Normal,70,65,55,65,Bombe Oeuf;Ecras'Face;Hyper Croc,,0,prairie,non
51,Dynamonard,Électrik,60,75,70,85,Onde de Choc;Tonnerre;Tete de Fer,,0,grotte,non
52,Champinard,Plante,35,70,55,25,Liane;Piqure,Mycorenard,24,foret,non
53,Mycorenard,Plante,60,95,80,30,Tranch'Herbe;Plaie-Croix;Bombe Beurk;Lance-Soleil,,0,foret,non
54,Ruisselard,Eau,50,65,50,70,Pistolet a O;Ecume;Vive-Attaque,,0,lac,non
55,Scarabenard,Insecte,65,125,100,85,Plaie-Croix;Souplesse;Force;Balayage,,0,foret,non
56,Rapacenard,Vol,65,90,65,100,Aeropique;Lame d'Air;Croc Fatal,,0,montagne,non
57,Givralis,Glace,90,85,100,85,Blizzard;Laser Glace;Vol;Psyko,,0,sanctuaire,oui
58,Fulgurex,Électrik,90,90,85,100,Fatal-Foudre;Tonnerre;Lame d'Air;Eclat Magique,,0,sanctuaire,oui
59,Pyroxis,Feu,90,100,90,90,Deflagration;Lance-Flammes;Vol;Seisme,,0,sanctuaire,oui
60,Kitsunea,Psy,106,110,90,130,Psyko;Rafale Psy;Eclat Magique;Ball'Ombre,,0,sanctuaire,oui
```
</Fichier>
<Enonce>
### Les images des créatures

Les images des créatures sont rangées par numéro : `images/sprites/001.png` pour Herbenard, `images/sprites/060.png` pour Kitsunea.

1. Écrire la fonction `chemin_sprite(numero)` qui renvoie le chemin de l'image à partir du dossier `images` : `chemin_sprite(1)` vaut `"sprites/001.png"`.
2. Écrire la fonction `index_noms(foxdex)` qui renvoie un dictionnaire nom → numéro, avec un **dictionnaire en compréhension**. Le jeu l'utilise pour retrouver l'image d'une créature à partir de son nom, sans parcourir le FoxDex à chaque image.

```python
>>> index = index_noms(foxdex)
>>> index["Goupil"]
11
>>> chemin_sprite(index["Goupil"])
'sprites/011.png'
```

<PostIt>

- `str(7).zfill(3)` donne `"007"`
- dictionnaire en compréhension : `{cle: valeur for f in liste}`

</PostIt>

<Correction>

```python
def index_noms(foxdex):
    return {fiche["nom"]: fiche["numero"] for fiche in foxdex}


def chemin_sprite(numero):
    return "sprites/" + str(numero).zfill(3) + ".png"

index = index_noms(foxdex)
print(chemin_sprite(index["Goupil"]))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from foxmon_regles import *  # tes fonctions déjà réussies : voir l'onglet foxmon_regles.py

foxdex = charger_foxdex("foxdex.csv")
```

</CodeDepart>
<Verification>

```python
fd = charger_foxdex("foxdex.csv")
assert chemin_sprite(1) == "sprites/001.png" and chemin_sprite(45) == "sprites/045.png" and chemin_sprite(60) == "sprites/060.png", "Le numéro s'écrit sur trois chiffres."
idx = index_noms(fd)
assert isinstance(idx, dict) and len(idx) == 60, "Un dictionnaire de 60 noms."
assert idx["Goupil"] == 11 and idx["Kitsunea"] == 60 and idx["Herbenard"] == 1, "Goupil : 11, Kitsunea : 60."
assert index_noms([{"nom": "A", "numero": 4}]) == {"A": 4}, "La fonction marche sur un autre FoxDex."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

### Le moteur du jeu

Un jeu pygame est une **boucle** qui tourne une trentaine de fois par seconde. À chaque tour, elle lit les événements (touches, fermeture de la fenêtre), met à jour l'état du jeu, puis redessine tout l'écran.

```text
TANT QUE le jeu tourne
    lire les événements      →  une touche ? la fenêtre fermée ?
    mettre à jour            →  déplacer le joueur, lancer un combat…
    dessiner                 →  la carte et le joueur, ou l'écran de combat
    attendre 1/30 de seconde →  et rendre la main au navigateur
```

Dans la page, le jeu partage le navigateur avec le reste du site : la boucle doit lui **rendre la main** à chaque image, sinon la page se figerait. C'est le rôle de `await asyncio.sleep(1 / 30)`, qui attend un trentième de seconde. Le mot `await` n'est permis que dans une fonction déclarée avec `async def` : la boucle se place donc dans `async def main()`, et le programme se termine par `asyncio.run(main())`. Sur l'ordinateur, le même programme fonctionne sans changement.

```python
import asyncio
import pygame


async def main():
    pygame.init()
    ...
    while en_cours:
        ...
        pygame.display.flip()
        await asyncio.sleep(1 / 30)


asyncio.run(main())
```

Le jeu a deux **états** : sur la carte, ou en combat. Une variable `etat` vaut `"carte"` ou `"combat"`, et la boucle fait des choses différentes selon sa valeur. Les étapes ci-dessous construisent `jeu.py` pas à pas ; chaque étape se lance et se teste avant de passer à la suivante. Le bouton « Jouer à la démo » lance le jeu terminé, pour voir où l'on va.

<PygamePlayground kit="/content/2/foxmon/kit" demo="/content/2/foxmon/demo.json" bibliotheque="foxmon_regles" titre="FoxMon" />

<ExerciseTabs courseId="proj_foxmon_pygame" courseTitle="FoxMon : le moteur pygame">

<ExerciseSection id="1nsi-foxmon-pygame-1" label="8.1 Une fenêtre" type="autre">
<Enonce>
### Une fenêtre

Dans `jeu.py`, ouvrir une fenêtre de 960 × 660 pixels (24 cases de 40 pixels de large, 15 cases de haut, plus un bandeau de 60 pixels en bas) titrée `FoxMon`, et écrire la boucle de jeu : elle s'arrête quand on ferme la fenêtre, et remplit l'écran de vert à chaque tour.

<PostIt>

- `pygame.init()` puis `ecran = pygame.display.set_mode((largeur, hauteur))`
- `for evenement in pygame.event.get():` et `evenement.type == pygame.QUIT`
- `ecran.fill((r, v, b))` puis `pygame.display.flip()` pour afficher
- `await asyncio.sleep(1 / 30)` à la fin de chaque tour de boucle

</PostIt>

<Correction>

```python
import asyncio

import pygame

TAILLE = 40
LARGEUR, HAUTEUR = 24 * TAILLE, 15 * TAILLE + 60


async def main():
    pygame.init()
    ecran = pygame.display.set_mode((LARGEUR, HAUTEUR))
    pygame.display.set_caption("FoxMon")
    en_cours = True
    while en_cours:
        for evenement in pygame.event.get():
            if evenement.type == pygame.QUIT:
                en_cours = False
        ecran.fill((122, 176, 84))
        pygame.display.flip()
        await asyncio.sleep(1 / 30)
    pygame.quit()


asyncio.run(main())
```

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-pygame-2" label="8.2 Dessiner la carte" type="autre">
<Enonce>
### Dessiner la carte

Chaque case se dessine en deux couches : d'abord le **sol** (une tuile de `images/tuiles/`), puis éventuellement un **décor** par-dessus (une image de `images/decor/`). Deux dictionnaires disent quoi dessiner pour chaque symbole :

```python
SOL = {".": "herbe", "H": "herbe", "F": "foret", "L": "sable", "G": "grotte",
       "M": "eboulis", "U": "ruines", "#": "herbe", "R": "eboulis", "~": "eau",
       "C": "herbe", "S": "ruines"}
DECOR = {"H": "herbes", "F": "fougeres", "L": "herbes", "#": "arbre", "R": "rocher",
         "C": "centre", "S": "sanctuaire"}
```

1. Écrire `charger_image(chemin, taille)` qui charge une image avec sa transparence et la met à la taille voulue.
2. Écrire `charger_tuiles()` qui renvoie deux dictionnaires : nom de sol → image, et nom de décor → image. Chaque image n'est chargée **qu'une fois**, au lancement : la recharger à chaque dessin ralentirait tout.
3. Écrire `dessiner_carte(ecran, carte, tuiles, decors)` : la case `carte[i][j]` se dessine au pixel `(j * TAILLE, i * TAILLE)` (la colonne donne le x, la ligne donne le y).
4. Dans `main` : charger la carte (`from foxmon_regles import *` en haut du fichier), remplacer le `J` par `.` après avoir noté la position de départ, et dessiner la carte à chaque tour de boucle.

<PostIt>

- `pygame.image.load(chemin).convert_alpha()` garde la transparence
- `pygame.transform.smoothscale(image, (l, h))`
- `ecran.blit(image, (x, y))` colle une image
- `set(SOL.values())` : chaque nom une seule fois

</PostIt>

<Correction>

```python
import asyncio

import pygame

from foxmon_regles import *

TAILLE = 40
LARGEUR, HAUTEUR = 24 * TAILLE, 15 * TAILLE + 60
SOL = {".": "herbe", "H": "herbe", "F": "foret", "L": "sable", "G": "grotte",
       "M": "eboulis", "U": "ruines", "#": "herbe", "R": "eboulis", "~": "eau",
       "C": "herbe", "S": "ruines"}
DECOR = {"H": "herbes", "F": "fougeres", "L": "herbes", "#": "arbre", "R": "rocher",
         "C": "centre", "S": "sanctuaire"}


def charger_image(chemin, taille=None):
    image = pygame.image.load(chemin).convert_alpha()
    if taille is not None:
        image = pygame.transform.smoothscale(image, taille)
    return image


def charger_tuiles():
    tuiles = {}
    for nom in set(SOL.values()):
        tuiles[nom] = charger_image("images/tuiles/" + nom + ".png", (TAILLE, TAILLE))
    decors = {}
    for nom in set(DECOR.values()):
        decors[nom] = charger_image("images/decor/" + nom + ".png", (TAILLE, TAILLE))
    return tuiles, decors


def dessiner_carte(ecran, carte, tuiles, decors):
    for i in range(len(carte)):
        for j in range(len(carte[i])):
            symbole = carte[i][j]
            ecran.blit(tuiles[SOL[symbole]], (j * TAILLE, i * TAILLE))
            if symbole in DECOR:
                ecran.blit(decors[DECOR[symbole]], (j * TAILLE, i * TAILLE))


async def main():
    pygame.init()
    ecran = pygame.display.set_mode((LARGEUR, HAUTEUR))
    pygame.display.set_caption("FoxMon")
    carte = charger_carte("carte.txt")
    tuiles, decors = charger_tuiles()
    position = trouver(carte, "J")
    carte[position[0]][position[1]] = "."
    en_cours = True
    while en_cours:
        for evenement in pygame.event.get():
            if evenement.type == pygame.QUIT:
                en_cours = False
        dessiner_carte(ecran, carte, tuiles, decors)
        pygame.display.flip()
        await asyncio.sleep(1 / 30)
    pygame.quit()


asyncio.run(main())
```

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-pygame-3" label="8.3 Le renard se déplace" type="autre">
<Enonce>
### Le renard se déplace

1. Charger les trois vues du joueur dans un dictionnaire `vues` : `"bas"` → `joueur.png`, `"haut"` → `joueur_dos.png`, `"gauche"` → `joueur_profil.png`, et `"droite"` → la vue de gauche retournée avec `pygame.transform.flip(image, True, False)`.
2. Quand une flèche est enfoncée, appeler `deplacer(position, direction, carte)` et retenir la direction pour choisir la vue.
3. Dessiner le joueur par-dessus la carte, à sa position.

Un dictionnaire traduit les touches en directions, ce qui évite quatre `if` :

```python
directions = {pygame.K_UP: "haut", pygame.K_DOWN: "bas",
              pygame.K_LEFT: "gauche", pygame.K_RIGHT: "droite"}
```

Avec `pygame.key.set_repeat(180, 110)`, garder une flèche enfoncée fait marcher le renard en continu.

<PostIt>

- `evenement.type == pygame.KEYDOWN` puis `evenement.key`
- `if evenement.key in directions:`
- le joueur se dessine **après** la carte, sinon la carte le recouvre

</PostIt>

<Correction>

```python
async def main():
    ...
    # Dans main, avant la boucle
    pygame.key.set_repeat(180, 110)
    vues = {"bas": charger_image("images/decor/joueur.png", (TAILLE, TAILLE)),
            "haut": charger_image("images/decor/joueur_dos.png", (TAILLE, TAILLE)),
            "gauche": charger_image("images/decor/joueur_profil.png", (TAILLE, TAILLE))}
    vues["droite"] = pygame.transform.flip(vues["gauche"], True, False)
    vue = "bas"

    # La boucle de main
    en_cours = True
    while en_cours:
        for evenement in pygame.event.get():
            if evenement.type == pygame.QUIT:
                en_cours = False
            elif evenement.type == pygame.KEYDOWN:
                directions = {pygame.K_UP: "haut", pygame.K_DOWN: "bas",
                              pygame.K_LEFT: "gauche", pygame.K_RIGHT: "droite"}
                if evenement.key in directions:
                    vue = directions[evenement.key]
                    position = deplacer(position, vue, carte)
        dessiner_carte(ecran, carte, tuiles, decors)
        ecran.blit(vues[vue], (position[1] * TAILLE, position[0] * TAILLE - 8))
        pygame.display.flip()
        await asyncio.sleep(1 / 30)
```

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-pygame-4" label="8.4 Rencontres et centre de soin" type="autre">
<Enonce>
### Rencontres et centre de soin

1. Charger le FoxDex, les attaques et la table des types. Créer le joueur avec `creer_joueur`, et lui donner un premier FoxMon niveau 5.
2. Ajouter la variable `etat`, qui vaut `"carte"` au départ. Les flèches ne déplacent le joueur que dans l'état `"carte"`.
3. Après chaque pas réussi (la position a changé) :
    - sur un centre de soin `C`, soigner l'équipe avec `soigner_equipe` et afficher le message `Ton équipe est soignée !` ;
    - sinon, appeler `rencontre(carte, position, 0.12)`. Si elle renvoie un habitat, tirer un sauvage avec `tirer_sauvage` et passer dans l'état `"combat"`. Le niveau des sauvages dépend de l'habitat :

```python
NIVEAUX = {"prairie": (2, 5), "foret": (4, 8), "lac": (5, 10),
           "grotte": (8, 14), "montagne": (12, 20), "ruines": (15, 25)}
```

4. Dessiner en bas de l'écran un bandeau : l'équipe (nom, niveau, PV) et le dernier message. Pour l'instant, l'état `"combat"` affiche juste un écran uni avec le nom du sauvage, et la touche Échap revient sur la carte.

<PostIt>

- `police = pygame.font.SysFont("arial", 22)`
- `ecran.blit(police.render(texte, True, couleur), (x, y))`
- `bas, haut = NIVEAUX[habitat]`
- `pygame.draw.rect(ecran, couleur, (x, y, largeur, hauteur))`

</PostIt>

<Correction>

```python
PROBA_RENCONTRE = 0.12
NIVEAUX = {"prairie": (2, 5), "foret": (4, 8), "lac": (5, 10),
           "grotte": (8, 14), "montagne": (12, 20), "ruines": (15, 25)}


def texte(ecran, police, message, x, y, couleur=(30, 30, 40)):
    ecran.blit(police.render(message, True, couleur), (x, y))


def dessiner_bandeau(ecran, police, joueur, message):
    pygame.draw.rect(ecran, (250, 246, 227), (0, HAUTEUR - 60, LARGEUR, 60))
    equipe = " | ".join(f["nom"] + " N" + str(f["niveau"]) + " " + str(f["pv"]) + "/" + str(f["pv_max"])
                        for f in joueur["equipe"])
    texte(ecran, police, equipe, 10, HAUTEUR - 54)
    texte(ecran, police, "Fox'Balls : " + str(joueur["foxballs"]) + "   " + message, 10, HAUTEUR - 28, (120, 60, 30))


async def main():
    ...
    # Dans main, avant la boucle
    police = pygame.font.SysFont("arial", 22)
    foxdex = charger_foxdex("donnees/foxdex.csv")
    attaques = charger_attaques("donnees/attaques.csv")
    table = charger_types("donnees/types.csv")
    joueur = creer_joueur("Renard")
    ajouter_foxmon(joueur, creer_foxmon(foxdex, "Braisinard", 5))
    etat = "carte"
    message = ""
    sauvage = None

    # La boucle de main
    en_cours = True
    while en_cours:
        for evenement in pygame.event.get():
            if evenement.type == pygame.QUIT:
                en_cours = False
            elif evenement.type == pygame.KEYDOWN and etat == "carte":
                directions = {pygame.K_UP: "haut", pygame.K_DOWN: "bas",
                              pygame.K_LEFT: "gauche", pygame.K_RIGHT: "droite"}
                if evenement.key in directions:
                    vue = directions[evenement.key]
                    nouvelle = deplacer(position, vue, carte)
                    if nouvelle != position:
                        position = nouvelle
                        message = ""
                        if carte[position[0]][position[1]] == "C":
                            soigner_equipe(joueur["equipe"])
                            message = "Ton équipe est soignée !"
                        else:
                            habitat = rencontre(carte, position, PROBA_RENCONTRE)
                            if habitat is not None:
                                bas, haut = NIVEAUX[habitat]
                                sauvage = tirer_sauvage(foxdex, habitat, bas, haut)
                                etat = "combat"
            elif evenement.type == pygame.KEYDOWN and etat == "combat":
                if evenement.key == pygame.K_ESCAPE:
                    etat = "carte"
        if etat == "carte":
            dessiner_carte(ecran, carte, tuiles, decors)
            ecran.blit(vues[vue], (position[1] * TAILLE, position[0] * TAILLE - 8))
            dessiner_bandeau(ecran, police, joueur, message)
        else:
            ecran.fill((205, 230, 245))
            texte(ecran, police, "Un " + sauvage["nom"] + " sauvage apparaît ! (Échap)", 300, 300)
        pygame.display.flip()
        await asyncio.sleep(1 / 30)
```

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-pygame-5" label="8.5 L'écran de combat" type="autre">
<Enonce>
### L'écran de combat

Le combat de la partie 5 utilisait `print` et `input` : dans une fenêtre pygame, il faut tout redessiner à chaque tour de boucle. Le combat devient un **dictionnaire d'état** :

```python
combat = {"sauvage": sauvage, "actif": premier_valide(joueur["equipe"]), "equipe": joueur["equipe"],
          "menu": "principal", "choix": 0,
          "messages": ["Un Goupil sauvage apparaît !"], "fin": None}
```

- `messages` est une **file** : les messages s'affichent un par un, la touche Espace enlève le premier (`pop(0)`). Tant qu'il reste des messages, le menu n'apparaît pas.
- `menu` vaut `"principal"` (Attaquer, Fox'Ball, Changer, Fuir), `"attaques"` (les attaques du FoxMon actif) ou `"equipe"` (les FoxMon de l'équipe, pour l'échange). `choix` est l'option surlignée, déplacée avec les flèches ; Échap revient au menu principal.
- **Changer** ouvre le menu `"equipe"` : une ligne par FoxMon (nom, niveau, PV), dans l'ordre de l'équipe, si bien que l'option `k` désigne `equipe[k]`. Valider un FoxMon K.O. ou celui qui est déjà au combat affiche un message et ne change rien. Sinon, il devient l'actif (`Reviens, Braisinard ! En avant, Goupil !`) et le sauvage attaque aussitôt : changer coûte un tour. Si aucun autre FoxMon ne peut se battre, le menu ne s'ouvre pas et un message le dit.
- Quand une option est validée, les fonctions des parties 3 à 5 font le travail, mais au lieu d'afficher, elles **ajoutent leurs phrases** à `combat["messages"]`.
- `fin` passe à `"victoire"`, `"defaite"`, `"capture"` ou `"fuite"` ; quand le dernier message est lu, on revient sur la carte.

À dessiner : les deux créatures (celle du joueur retournée, en bas à gauche), leur nom, niveau, type et une **barre de PV** dont la longueur est proportionnelle aux PV restants, puis en bas soit le premier message, soit le menu.

Les images des créatures se chargent à la demande et se rangent dans un dictionnaire `images` : la deuxième fois qu'on croise un Goupil, son image est déjà prête.

<PostIt>

- barre de PV : largeur `int(200 * pv / pv_max)`
- `combat["messages"].append(texte)` et `combat["messages"].pop(0)`
- `(combat["choix"] + 1) % len(options)` : on revient au début après la dernière option
- comparer deux FoxMon avec `is`, pas `==` : deux Goupil de même niveau et mêmes PV sont égaux, mais ce sont deux créatures
- l'image d'une créature : `"images/" + chemin_sprite(numero)`

</PostIt>

<Correction>

```python
def sprite(foxdex, images, nom, taille=192):
    """Image d'un FoxMon, chargée une seule fois puis gardée dans le dictionnaire images."""
    if nom not in images:
        numero = chercher_foxmon(foxdex, nom)["numero"]
        images[nom] = charger_image("images/" + chemin_sprite(numero), (taille, taille))
    return images[nom]


def barre_pv(ecran, x, y, foxmon):
    pygame.draw.rect(ecran, (60, 60, 60), (x, y, 200, 12), border_radius=6)
    ratio = foxmon["pv"] / foxmon["pv_max"]
    couleur = (80, 200, 90) if ratio > 0.5 else (240, 180, 40) if ratio > 0.2 else (220, 60, 50)
    pygame.draw.rect(ecran, couleur, (x, y, int(200 * ratio), 12), border_radius=6)


def frapper(attaquant, defenseur, nom_attaque, attaques, table, messages):
    """Comme attaquer, mais les phrases vont dans la file de messages."""
    degats = calculer_degats(attaquant, defenseur, nom_attaque, attaques, table)
    defenseur["pv"] = max(0, defenseur["pv"] - degats)
    messages.append(attaquant["nom"] + " utilise " + nom_attaque + " !")
    message = message_efficacite(efficacite(table, attaques[nom_attaque]["type"], defenseur["type"]))
    if message != "":
        messages.append(message)
    messages.append(defenseur["nom"] + " perd " + str(degats) + " PV.")


def menu_options(combat):
    if combat["menu"] == "principal":
        return ["Attaquer", "Fox'Ball", "Changer", "Fuir"]
    if combat["menu"] == "attaques":
        return combat["actif"]["attaques"]
    lignes = []
    for foxmon in combat["equipe"]:
        ligne = foxmon["nom"] + " N" + str(foxmon["niveau"]) + "  " + str(foxmon["pv"]) + "/" + str(foxmon["pv_max"]) + " PV"
        if foxmon is combat["actif"]:
            ligne += " (au combat)"
        elif est_ko(foxmon):
            ligne += " (K.O.)"
        lignes.append(ligne)
    return lignes


def changer_actif(combat, joueur, candidat, attaques, table):
    """Échange choisi par le joueur : le FoxMon rappelé rentre, le nouveau entre, puis le sauvage attaque."""
    if candidat is combat["actif"]:
        combat["messages"].append(candidat["nom"] + " est déjà au combat !")
    elif est_ko(candidat):
        combat["messages"].append(candidat["nom"] + " est K.O. : il ne peut pas se battre.")
    else:
        ancien = combat["actif"]
        combat["actif"] = candidat
        combat["menu"], combat["choix"] = "principal", 0
        combat["messages"].append("Reviens, " + ancien["nom"] + " ! En avant, " + candidat["nom"] + " !")
        riposte(combat, joueur, attaques, table)

# Les fonctions tour, riposte, victoire, lancer_foxball, peut_changer,
# valider_combat et dessiner_combat sont dans la correction complète (étape suivante).
```

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-pygame-6" label="8.6 Le jeu complet" type="autre">
<Enonce>
### Le jeu complet

Dernières pièces pour un vrai jeu :

1. **Le premier FoxMon** : au lancement, un écran présente Herbenard, Braisinard et Goutenard ; les flèches choisissent, Entrée valide.
2. **Les sanctuaires** : chaque case `S` garde un des 4 légendaires, niveau 40. Un dictionnaire dont les clés sont des **positions** (des tuples) fait le lien : `sanctuaires[(4, 20)]` vaut `"Givralis"`. Marcher sur un sanctuaire lance le combat contre son légendaire, sans fuite possible. Une fois battu ou capturé, il est retiré du dictionnaire.
3. **La défaite** : si toute l'équipe tombe, elle est soignée et le joueur revient devant le centre de soin.
4. **La sauvegarde** : la touche S sur la carte appelle `sauvegarder_equipe` ; au lancement, si `sauvegarde.csv` existe (`os.path.exists`), l'équipe est rechargée avec `charger_equipe` au lieu de proposer un premier FoxMon.

La correction ci-dessous est le moteur complet.

<PostIt>

- une clé de dictionnaire peut être un tuple : `d[(i, j)]`, mais pas une liste
- `for cle in list(d):` permet de supprimer des clés pendant le parcours
- `del d[cle]` supprime une clé

</PostIt>

<Correction>

```python
"""
FoxMon : le moteur du jeu avec pygame.

Flèches : se déplacer / choisir. Entrée ou Espace : valider. Échap : revenir.
Touche S sur la carte : sauvegarder l'équipe.

La boucle de jeu est dans une fonction async : `await asyncio.sleep(1 / 30)` rend la main
30 fois par seconde. Le même programme tourne sur l'ordinateur et dans la page du site.
"""
import asyncio
import os
import random

import pygame

from foxmon_regles import *

TAILLE = 40                      # côté d'une case en pixels
LARGEUR, HAUTEUR = 24 * TAILLE, 15 * TAILLE + 60
PROBA_RENCONTRE = 0.12
NIVEAUX = {"prairie": (2, 5), "foret": (4, 8), "lac": (5, 10),
           "grotte": (8, 14), "montagne": (12, 20), "ruines": (15, 25)}
SOL = {".": "herbe", "H": "herbe", "F": "foret", "L": "sable", "G": "grotte",
       "M": "eboulis", "U": "ruines", "#": "herbe", "R": "eboulis", "~": "eau",
       "C": "herbe", "S": "ruines"}
DECOR = {"H": "herbes", "F": "fougeres", "L": "herbes", "#": "arbre", "R": "rocher",
         "C": "centre", "S": "sanctuaire"}
COULEURS_TYPES = {"Normal": (168, 167, 122), "Feu": (238, 129, 48), "Eau": (99, 144, 240),
                  "Plante": (122, 199, 76), "Électrik": (247, 208, 44), "Glace": (150, 217, 214),
                  "Combat": (194, 46, 40), "Poison": (163, 62, 161), "Sol": (226, 191, 101),
                  "Vol": (169, 143, 243), "Psy": (249, 85, 135), "Insecte": (166, 185, 26),
                  "Roche": (182, 161, 54), "Spectre": (115, 87, 151), "Dragon": (111, 53, 252),
                  "Ténèbres": (112, 87, 70), "Acier": (183, 183, 206), "Fée": (214, 133, 173)}


# ---------- Chargement ----------

def charger_image(chemin, taille=None):
    image = pygame.image.load(chemin).convert_alpha()
    if taille is not None:
        image = pygame.transform.smoothscale(image, taille)
    return image


def charger_tuiles():
    tuiles = {}
    for nom in set(SOL.values()):
        tuiles[nom] = charger_image("images/tuiles/" + nom + ".png", (TAILLE, TAILLE))
    decors = {}
    for nom in set(DECOR.values()):
        decors[nom] = charger_image("images/decor/" + nom + ".png", (TAILLE, TAILLE))
    return tuiles, decors


def sprite(foxdex, images, nom, taille=192):
    """Image d'un FoxMon, chargée une seule fois puis gardée dans le dictionnaire images."""
    if nom not in images:
        numero = chercher_foxmon(foxdex, nom)["numero"]
        images[nom] = charger_image("images/" + chemin_sprite(numero), (taille, taille))
    return images[nom]


# ---------- Dessin ----------

def texte(ecran, police, message, x, y, couleur=(30, 30, 40)):
    ecran.blit(police.render(message, True, couleur), (x, y))


def dessiner_carte(ecran, carte, tuiles, decors):
    for i in range(len(carte)):
        for j in range(len(carte[i])):
            symbole = carte[i][j]
            ecran.blit(tuiles[SOL[symbole]], (j * TAILLE, i * TAILLE))
            if symbole in DECOR:
                ecran.blit(decors[DECOR[symbole]], (j * TAILLE, i * TAILLE))


def dessiner_joueur(ecran, position, image):
    ecran.blit(image, (position[1] * TAILLE, position[0] * TAILLE - 8))


def dessiner_bandeau(ecran, police, joueur, message):
    pygame.draw.rect(ecran, (250, 246, 227), (0, HAUTEUR - 60, LARGEUR, 60))
    equipe = " | ".join(f["nom"] + " N" + str(f["niveau"]) + " " + str(f["pv"]) + "/" + str(f["pv_max"])
                        for f in joueur["equipe"])
    texte(ecran, police, equipe, 10, HAUTEUR - 54)
    texte(ecran, police, "Fox'Balls : " + str(joueur["foxballs"]) + "   " + message, 10, HAUTEUR - 28, (120, 60, 30))


def barre_pv(ecran, x, y, foxmon):
    pygame.draw.rect(ecran, (60, 60, 60), (x, y, 200, 12), border_radius=6)
    ratio = foxmon["pv"] / foxmon["pv_max"]
    couleur = (80, 200, 90) if ratio > 0.5 else (240, 180, 40) if ratio > 0.2 else (220, 60, 50)
    pygame.draw.rect(ecran, couleur, (x, y, int(200 * ratio), 12), border_radius=6)


def carte_foxmon(ecran, police, x, y, foxmon):
    pygame.draw.rect(ecran, (250, 246, 227), (x, y, 260, 74), border_radius=10)
    texte(ecran, police, foxmon["nom"] + "  N" + str(foxmon["niveau"]), x + 12, y + 8)
    etiquette = police.render(foxmon["type"], True, (255, 255, 255))
    largeur = etiquette.get_width() + 16
    pygame.draw.rect(ecran, COULEURS_TYPES[foxmon["type"]], (x + 250 - largeur, y + 8, largeur, 26), border_radius=10)
    ecran.blit(etiquette, (x + 258 - largeur, y + 9))
    barre_pv(ecran, x + 12, y + 36, foxmon)
    texte(ecran, police, str(foxmon["pv"]) + "/" + str(foxmon["pv_max"]) + " PV", x + 12, y + 50)


def dessiner_combat(ecran, police, combat, foxdex, images):
    ecran.fill((205, 230, 245))
    pygame.draw.ellipse(ecran, (150, 196, 110), (540, 230, 300, 70))
    pygame.draw.ellipse(ecran, (150, 196, 110), (80, 420, 340, 80))
    ecran.blit(sprite(foxdex, images, combat["sauvage"]["nom"]), (590, 70))
    dos = pygame.transform.flip(sprite(foxdex, images, combat["actif"]["nom"]), True, False)
    ecran.blit(dos, (150, 250))
    carte_foxmon(ecran, police, 60, 40, combat["sauvage"])
    carte_foxmon(ecran, police, 560, 360, combat["actif"])
    pygame.draw.rect(ecran, (40, 44, 60), (0, HAUTEUR - 150, LARGEUR, 150))
    if combat["messages"]:
        texte(ecran, police, combat["messages"][0], 30, HAUTEUR - 120, (255, 255, 255))
        texte(ecran, police, "Espace pour continuer", LARGEUR - 230, HAUTEUR - 36, (170, 170, 190))
        return
    options = menu_options(combat)
    for k in range(len(options)):
        couleur = (255, 200, 90) if k == combat["choix"] else (255, 255, 255)
        prefixe = "> " if k == combat["choix"] else "  "
        texte(ecran, police, prefixe + options[k], 30 + (k % 2) * 420, HAUTEUR - 130 + (k // 2) * 50, couleur)
    if combat["menu"] != "principal":
        texte(ecran, police, "Échap : retour", LARGEUR - 170, HAUTEUR - 36, (170, 170, 190))


# ---------- Combat ----------

def nouveau_combat(joueur, sauvage, legendaire):
    return {"sauvage": sauvage, "actif": premier_valide(joueur["equipe"]), "equipe": joueur["equipe"],
            "menu": "principal", "choix": 0, "messages": ["Un " + sauvage["nom"] + " sauvage apparaît !"],
            "fin": None, "legendaire": legendaire}


def menu_options(combat):
    if combat["menu"] == "principal":
        return ["Attaquer", "Fox'Ball", "Changer", "Fuir"]
    if combat["menu"] == "attaques":
        return combat["actif"]["attaques"]
    if combat["menu"] == "equipe":
        # Une ligne par FoxMon de l'équipe, dans l'ordre de l'équipe : choix k = equipe[k].
        lignes = []
        for foxmon in combat["equipe"]:
            ligne = foxmon["nom"] + " N" + str(foxmon["niveau"]) + "  " + str(foxmon["pv"]) + "/" + str(foxmon["pv_max"]) + " PV"
            if foxmon is combat["actif"]:
                ligne += " (au combat)"
            elif est_ko(foxmon):
                ligne += " (K.O.)"
            lignes.append(ligne)
        return lignes
    return []


def frapper(attaquant, defenseur, nom_attaque, attaques, table, messages):
    degats = calculer_degats(attaquant, defenseur, nom_attaque, attaques, table)
    defenseur["pv"] = max(0, defenseur["pv"] - degats)
    messages.append(attaquant["nom"] + " utilise " + nom_attaque + " !")
    message = message_efficacite(efficacite(table, attaques[nom_attaque]["type"], defenseur["type"]))
    if message != "":
        messages.append(message)
    messages.append(defenseur["nom"] + " perd " + str(degats) + " PV.")


def victoire(combat, foxdex):
    actif, sauvage = combat["actif"], combat["sauvage"]
    combat["messages"].append(sauvage["nom"] + " est K.O. !")
    xp = xp_gagnee(sauvage)
    combat["messages"].append(actif["nom"] + " gagne " + str(xp) + " points d'expérience.")
    if gagner_xp(actif, xp, foxdex) > 0:
        combat["messages"].append(actif["nom"] + " passe au niveau " + str(actif["niveau"]) + " !")
    ancien = actif["nom"]
    if evoluer(actif, foxdex):
        combat["messages"].append(ancien + " évolue en " + actif["nom"] + " !")
    combat["fin"] = "victoire"


def riposte(combat, joueur, attaques, table):
    """Le FoxMon sauvage attaque ; si le FoxMon actif tombe, le suivant prend le relais."""
    actif, sauvage = combat["actif"], combat["sauvage"]
    frapper(sauvage, actif, choisir_attaque_ordi(sauvage), attaques, table, combat["messages"])
    if est_ko(actif):
        combat["messages"].append(actif["nom"] + " est K.O. !")
        suivant = premier_valide(joueur["equipe"])
        if suivant is None:
            combat["messages"].append("Toute ton équipe est K.O. Retour au centre de soin...")
            combat["fin"] = "defaite"
        else:
            combat["actif"] = suivant
            combat["messages"].append("En avant, " + suivant["nom"] + " !")


def tour(combat, joueur, nom_attaque, attaques, table, foxdex):
    actif, sauvage = combat["actif"], combat["sauvage"]
    if premier_a_jouer(actif, sauvage) is actif:
        frapper(actif, sauvage, nom_attaque, attaques, table, combat["messages"])
        if est_ko(sauvage):
            victoire(combat, foxdex)
        else:
            riposte(combat, joueur, attaques, table)
    else:
        riposte(combat, joueur, attaques, table)
        if combat["fin"] is None and combat["actif"] is actif:
            frapper(actif, sauvage, nom_attaque, attaques, table, combat["messages"])
            if est_ko(sauvage):
                victoire(combat, foxdex)


def lancer_foxball(combat, joueur, attaques, table, foxdex):
    sauvage = combat["sauvage"]
    if joueur["foxballs"] == 0:
        combat["messages"].append("Tu n'as plus de Fox'Ball !")
        return
    joueur["foxballs"] -= 1
    combat["messages"].append("Tu lances une Fox'Ball...")
    if random.random() < proba_capture(sauvage, foxdex):
        endroit = ajouter_foxmon(joueur, sauvage)
        if endroit == "equipe":
            combat["messages"].append(sauvage["nom"] + " est capturé ! Il rejoint ton équipe.")
        else:
            combat["messages"].append(sauvage["nom"] + " est capturé ! Ton équipe est complète : il va dans ta réserve.")
        combat["fin"] = "capture"
    else:
        combat["messages"].append(sauvage["nom"] + " s'est échappé !")
        riposte(combat, joueur, attaques, table)


def peut_changer(combat):
    """Vrai si un autre FoxMon de l'équipe que l'actif peut se battre (comparaison avec is : deux FoxMon égaux restent distincts)."""
    for foxmon in combat["equipe"]:
        if foxmon is not combat["actif"] and not est_ko(foxmon):
            return True
    return False


def changer_actif(combat, joueur, candidat, attaques, table):
    """Échange choisi par le joueur : le FoxMon rappelé rentre, le nouveau entre, puis le sauvage attaque."""
    if candidat is combat["actif"]:
        combat["messages"].append(candidat["nom"] + " est déjà au combat !")
    elif est_ko(candidat):
        combat["messages"].append(candidat["nom"] + " est K.O. : il ne peut pas se battre.")
    else:
        ancien = combat["actif"]
        combat["actif"] = candidat
        combat["menu"], combat["choix"] = "principal", 0
        combat["messages"].append("Reviens, " + ancien["nom"] + " ! En avant, " + candidat["nom"] + " !")
        riposte(combat, joueur, attaques, table)


def valider_combat(combat, joueur, attaques, table, foxdex):
    option = menu_options(combat)[combat["choix"]]
    if combat["menu"] == "attaques":
        combat["menu"], combat["choix"] = "principal", 0
        tour(combat, joueur, option, attaques, table, foxdex)
    elif combat["menu"] == "equipe":
        changer_actif(combat, joueur, combat["equipe"][combat["choix"]], attaques, table)
    elif option == "Attaquer":
        combat["menu"], combat["choix"] = "attaques", 0
    elif option == "Fox'Ball":
        lancer_foxball(combat, joueur, attaques, table, foxdex)
    elif option == "Changer":
        if peut_changer(combat):
            combat["menu"], combat["choix"] = "equipe", 0
        else:
            combat["messages"].append("Aucun autre FoxMon ne peut se battre.")
    elif combat["legendaire"]:
        combat["messages"].append("Impossible de fuir un FoxMon légendaire !")
    else:
        combat["messages"].append("Tu prends la fuite.")
        combat["fin"] = "fuite"


# ---------- Choix du premier FoxMon ----------

async def choisir_starter(ecran, police, foxdex, images):
    starters = ["Herbenard", "Braisinard", "Goutenard"]
    choix = 0
    while True:
        for evenement in pygame.event.get():
            if evenement.type == pygame.QUIT:
                return None
            if evenement.type == pygame.KEYDOWN:
                if evenement.key == pygame.K_LEFT:
                    choix = (choix - 1) % 3
                elif evenement.key == pygame.K_RIGHT:
                    choix = (choix + 1) % 3
                elif evenement.key in (pygame.K_RETURN, pygame.K_SPACE):
                    return starters[choix]
        ecran.fill((250, 246, 227))
        texte(ecran, police, "Choisis ton premier FoxMon (flèches puis Entrée)", 240, 60)
        for k in range(3):
            x = 60 + k * 300
            if k == choix:
                pygame.draw.rect(ecran, (251, 232, 184), (x, 160, 240, 300), border_radius=16)
            ecran.blit(sprite(foxdex, images, starters[k]), (x + 24, 190))
            fiche = chercher_foxmon(foxdex, starters[k])
            texte(ecran, police, starters[k] + " (" + fiche["type"] + ")", x + 40, 400)
        pygame.display.flip()
        await asyncio.sleep(1 / 30)


# ---------- Programme principal ----------

async def main():
    pygame.init()
    ecran = pygame.display.set_mode((LARGEUR, HAUTEUR))
    pygame.display.set_caption("FoxMon")
    police = pygame.font.SysFont("arial", 22)
    pygame.key.set_repeat(180, 110)

    foxdex = charger_foxdex("donnees/foxdex.csv")
    attaques = charger_attaques("donnees/attaques.csv")
    table = charger_types("donnees/types.csv")
    carte = charger_carte("carte.txt")
    tuiles, decors = charger_tuiles()
    images = {}
    vues = {"bas": charger_image("images/decor/joueur.png", (TAILLE, TAILLE)),
            "haut": charger_image("images/decor/joueur_dos.png", (TAILLE, TAILLE)),
            "gauche": charger_image("images/decor/joueur_profil.png", (TAILLE, TAILLE))}
    vues["droite"] = pygame.transform.flip(vues["gauche"], True, False)

    position = trouver(carte, "J")
    carte[position[0]][position[1]] = "."
    depart = position
    centre = trouver(carte, "C")
    # Sanctuaires : chaque case S garde un légendaire (clé : la position, un tuple).
    legendaires = [fiche["nom"] for fiche in foxdex if fiche["legendaire"]]
    sanctuaires = {}
    for i in range(len(carte)):
        for j in range(len(carte[i])):
            if carte[i][j] == "S" and legendaires:
                sanctuaires[(i, j)] = legendaires.pop(0)

    joueur = creer_joueur("Renard")
    joueur["foxballs"] = 10
    if os.path.exists("sauvegarde.csv"):
        joueur["equipe"] = charger_equipe("sauvegarde.csv", foxdex)
        message = "Partie chargée."
    else:
        starter = await choisir_starter(ecran, police, foxdex, images)
        if starter is None:
            pygame.quit()
            return
        ajouter_foxmon(joueur, creer_foxmon(foxdex, starter, 5))
        message = "Bonne aventure avec " + starter + " !"

    etat = "carte"
    vue = "bas"
    combat = None
    en_cours = True
    while en_cours:
        for evenement in pygame.event.get():
            if evenement.type == pygame.QUIT:
                en_cours = False
            elif evenement.type == pygame.KEYDOWN and etat == "carte":
                directions = {pygame.K_UP: "haut", pygame.K_DOWN: "bas",
                              pygame.K_LEFT: "gauche", pygame.K_RIGHT: "droite"}
                if evenement.key in directions:
                    vue = directions[evenement.key]
                    nouvelle = deplacer(position, vue, carte)
                    if nouvelle != position:
                        position = nouvelle
                        message = ""
                        case = carte[position[0]][position[1]]
                        if case == "C":
                            soigner_equipe(joueur["equipe"])
                            joueur["foxballs"] = max(joueur["foxballs"], 5)
                            message = "Ton équipe est soignée !"
                        elif case == "S" and position in sanctuaires:
                            nom = sanctuaires[position]
                            combat = nouveau_combat(joueur, creer_foxmon(foxdex, nom, 40), True)
                            etat = "combat"
                        else:
                            habitat = rencontre(carte, position, PROBA_RENCONTRE)
                            if habitat is not None:
                                bas, haut = NIVEAUX[habitat]
                                sauvage = tirer_sauvage(foxdex, habitat, bas, haut)
                                combat = nouveau_combat(joueur, sauvage, False)
                                etat = "combat"
                elif evenement.key == pygame.K_s:
                    sauvegarder_equipe(joueur, "sauvegarde.csv")
                    message = "Partie sauvegardée."
            elif evenement.type == pygame.KEYDOWN and etat == "combat":
                if combat["messages"]:
                    if evenement.key in (pygame.K_SPACE, pygame.K_RETURN):
                        combat["messages"].pop(0)
                        if not combat["messages"] and combat["fin"] is not None:
                            if combat["fin"] == "defaite":
                                soigner_equipe(joueur["equipe"])
                                position = (centre[0] + 1, centre[1]) if centre else depart
                            if combat["legendaire"] and combat["fin"] in ("victoire", "capture"):
                                for cle in list(sanctuaires):
                                    if sanctuaires[cle] == combat["sauvage"]["nom"]:
                                        del sanctuaires[cle]
                            message = {"victoire": "Victoire !", "capture": "Capture réussie !",
                                       "fuite": "", "defaite": "Ton équipe a été soignée."}[combat["fin"]]
                            etat = "carte"
                else:
                    options = menu_options(combat)
                    if evenement.key == pygame.K_LEFT:
                        combat["choix"] = (combat["choix"] - 1) % len(options)
                    elif evenement.key == pygame.K_RIGHT:
                        combat["choix"] = (combat["choix"] + 1) % len(options)
                    elif evenement.key == pygame.K_UP:
                        combat["choix"] = (combat["choix"] - 2) % len(options)
                    elif evenement.key == pygame.K_DOWN:
                        combat["choix"] = (combat["choix"] + 2) % len(options)
                    elif evenement.key == pygame.K_ESCAPE:
                        combat["menu"], combat["choix"] = "principal", 0
                    elif evenement.key in (pygame.K_SPACE, pygame.K_RETURN):
                        valider_combat(combat, joueur, attaques, table, foxdex)

        if etat == "carte":
            dessiner_carte(ecran, carte, tuiles, decors)
            dessiner_joueur(ecran, position, vues[vue])
            dessiner_bandeau(ecran, police, joueur, message)
        else:
            dessiner_combat(ecran, police, combat, foxdex, images)
        pygame.display.flip()
        await asyncio.sleep(1 / 30)
    pygame.quit()


if __name__ == "__main__":
    asyncio.run(main())
```

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="1nsi-foxmon-pygame-7" label="8.7 À toi de créer" type="autre">
<Enonce>
### À toi de créer

Le moteur est prêt : il reste à faire de FoxMon **son** jeu. Quelques pistes, de la plus simple à la plus ambitieuse :

- **Sa propre carte** : modifier `carte.txt`, ou en écrire une nouvelle (attention, toutes les lignes doivent avoir la même longueur). Ajouter des zones de lac, une deuxième grotte, un village.
- **Une nouvelle tuile** : par exemple `P` pour un pont sur l'eau. Il suffit d'ajouter une entrée dans `TUILES`, `SOL` et `DECOR`.
- **Le FoxDex à l'écran** : la touche D ouvre une page qui montre les créatures déjà rencontrées (un **ensemble** `vus`) et capturées, avec leur image.
- **Des dresseurs** : des personnages sur la carte (un dictionnaire position → équipe) qui lancent un combat quand on passe devant eux.
- **Les objets** : une potion qui rend 20 PV, achetée au centre de soin. Le sac du joueur est un dictionnaire objet → quantité.
- **Les apparitions par zone** : remplacer `tirer_sauvage` par des tirages pondérés, où certaines créatures sont plus rares que d'autres.
- **Des animations et des sons** : faire clignoter la créature touchée, jouer un son avec `pygame.mixer.Sound`.

Décrire ici les ajouts réalisés, et joindre une capture d'écran du jeu.

</Enonce>
</ExerciseSection>

</ExerciseTabs>
