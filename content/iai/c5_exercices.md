---
title: "Fiche d'exercices : recommandation et attention"
description: "Appliquer à la main les règles de RenardTube, prévoir l'effet d'une modification, compléter des fonctions de recommandation et reconnaître les pièges d'une interface."
level: iai
chapter: "5 · Recommandation et attention"
icon: "clipboard-list"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Moyen**. Certains sont des questions écrites : la réponse se range dans les variables déjà présentes dans l'éditeur, en la calculant à la main sur le tableau de goûts. Les autres partent d'un programme déjà écrit, à lire, exécuter, puis modifier ou compléter.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne la méthode ou le pseudo-code attendu.
Les noms de variables et de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

Le tableau de goûts de RenardTube, utilisé dans toute la fiche :

| Utilisateur | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 |
|-------------|----|----|----|----|----|----|----|----|----|-----|
| **Thème** | Nature | Nature | Nature | Code | Code | Jeux | Jeux | Cuisine | Cuisine | Sport |
| **Minutes regardées** | 4 | 6 | 5 | 12 | 5 | 15 | 9 | 3 | 7 | 18 |
| Alix | x | x | | x | | | | | | |
| Bilal | x | x | x | | | | | x | | |
| Chloé | | | | x | x | x | | | | |
| Dimitri | | | | | x | x | x | | | |
| Emma | | | | | | x | x | | | x |
| Farah | | x | x | | | | | | x | |
| Gabin | | | | | | | | x | x | x |
| Hugo | | | | x | | x | x | | | x |

<ExerciseTabs courseId="iai-c5-exercices" courseTitle="Recommandation et attention">

<ExerciseSection id="iai-c5-1-1" label="1.1 [Introduction] - Lire le tableau de goûts" type="python">
<Enonce>
### Lire le tableau de goûts

Question écrite : répondre en lisant le tableau de goûts, puis ranger chaque réponse dans la variable prévue.

1. `nb_bilal` : le nombre de vidéos aimées par Bilal.
2. `fans_v6` : la liste des utilisateurs qui ont aimé V6, par exemple `["Alix", "Bilal"]`.
3. `commun_alix_bilal` : le nombre de vidéos aimées à la fois par Alix et par Bilal.

<PostIt>

- une croix : l'utilisateur a aimé la vidéo
- une **liste** s'écrit entre crochets : `["Alix", "Bilal"]`
- un texte s'écrit entre guillemets : `"Chloé"`, avec l'accent
- `x = 3` : range la valeur 3 dans la variable `x`

</PostIt>

<Indices>
<Indice>

Pour Bilal, compter les croix de sa ligne. Pour V6, lire la colonne V6 de haut en bas.

</Indice>
<Indice>

Une vidéo en commun est une colonne où les lignes d'Alix et de Bilal ont toutes les deux une croix.

</Indice>
<Indice>

```text
nb_bilal ← nombre de croix sur la ligne de Bilal
fans_v6 ← liste des prénoms qui ont une croix dans la colonne V6
commun_alix_bilal ← nombre de colonnes avec une croix pour Alix ET pour Bilal
```

</Indice>
</Indices>

<Correction>

```python
nb_bilal = 4
fans_v6 = ["Chloé", "Dimitri", "Emma", "Hugo"]
commun_alix_bilal = 2
```

</Correction>
</Enonce>
<CodeDepart>

```python
nb_bilal = 0
fans_v6 = []
commun_alix_bilal = 0
```

</CodeDepart>
<Verification>

```python
assert nb_bilal == 4, "Bilal a aimé quatre vidéos : compter les croix de sa ligne."
assert isinstance(fans_v6, list), "fans_v6 est une liste de prénoms, entre crochets."
assert sorted(fans_v6) == ["Chloé", "Dimitri", "Emma", "Hugo"], "Relire la colonne V6 : quatre utilisateurs l'ont aimée (attention à l'accent de Chloé)."
assert commun_alix_bilal == 2, "Alix et Bilal ont deux vidéos en commun."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-1-2" label="1.2 [Introduction] - La règle 1 pour Emma" type="python">
<Enonce>
### La règle 1 pour Emma

Question écrite : appliquer à la main la règle des goûts en commun à **Emma**.

> Repérer le ou les utilisateurs qui ont le plus de vidéos aimées en commun avec la personne. Proposer les vidéos qu'ils ont aimées et qu'elle n'a pas encore aimées.

1. Compléter le dictionnaire `communs_emma` : pour chaque autre utilisateur, le nombre de vidéos qu'il a en commun avec Emma.
2. `plus_proche` : le prénom de l'utilisateur le plus proche d'Emma.
3. `propositions_emma` : la liste des vidéos proposées à Emma.

<PostIt>

- Emma aime V6, V7 et V10
- un **dictionnaire** associe une clé à une valeur : `{"Alix": 0, "Bilal": 1}`
- la valeur se change entre les accolades, après les deux-points
- une liste vide s'écrit `[]`

</PostIt>

<Indices>
<Indice>

Pour chaque utilisateur, regarder seulement les colonnes V6, V7 et V10 de sa ligne, et compter ses croix.

</Indice>
<Indice>

Un utilisateur a 3 vidéos en commun avec Emma : toutes celles d'Emma. Il a aussi aimé une vidéo de plus qu'elle.

</Indice>
<Indice>

```text
POUR chaque autre utilisateur u
    communs_emma[u] ← nombre de vidéos parmi V6, V7, V10 aimées par u
plus_proche ← l'utilisateur dont le nombre est le plus grand
propositions_emma ← vidéos aimées par plus_proche et pas par Emma
```

</Indice>
</Indices>

<Correction>

```python
communs_emma = {"Alix": 0, "Bilal": 0, "Chloé": 1, "Dimitri": 2, "Farah": 0, "Gabin": 1, "Hugo": 3}
plus_proche = "Hugo"
propositions_emma = ["V4"]
```

</Correction>
</Enonce>
<CodeDepart>

```python
communs_emma = {"Alix": 0, "Bilal": 0, "Chloé": 0, "Dimitri": 0, "Farah": 0, "Gabin": 0, "Hugo": 0}
plus_proche = ""
propositions_emma = []
```

</CodeDepart>
<Verification>

```python
attendu = {"Alix": 0, "Bilal": 0, "Chloé": 1, "Dimitri": 2, "Farah": 0, "Gabin": 1, "Hugo": 3}
assert isinstance(communs_emma, dict) and set(communs_emma) == set(attendu), "Garder les sept prénoms du dictionnaire communs_emma."
for u in attendu:
    assert communs_emma[u] == attendu[u], f"Le nombre de vidéos en commun entre Emma et {u} n'est pas le bon."
assert plus_proche == "Hugo", "L'utilisateur le plus proche d'Emma est celui qui a le plus grand nombre."
assert list(propositions_emma) == ["V4"], "Une seule vidéo est proposée : celle que le plus proche a aimée et pas Emma."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-1-3" label="1.3 [Introduction] - Prédire puis modifier" type="python">
<Enonce>
### Prédire puis modifier

Le programme de l'éditeur contient le tableau de goûts et une fonction `en_commun(a, b)`, qui compte les vidéos aimées à la fois par `a` et par `b`.

1. **Prédire** ce qu'affiche le programme, puis l'**exécuter** pour vérifier.
2. **Modifier** la ligne `n = en_commun("Alix", "Bilal")` pour que `n` contienne le nombre de vidéos en commun entre **Hugo** et **Emma**. Prédire la valeur avant d'exécuter.

<PostIt>

- `def en_commun(a, b):` définit une fonction ; elle ne s'exécute que lorsqu'elle est appelée
- `en_commun("Alix", "Bilal")` appelle la fonction avec `a = "Alix"` et `b = "Bilal"`
- `return n` renvoie le résultat à l'endroit de l'appel
- `gouts["Alix"]` : la liste des vidéos aimées par Alix

</PostIt>

<Indices>
<Indice>

La boucle parcourt les vidéos de `a` et ajoute 1 à `n` chaque fois que la vidéo est aussi dans la liste de `b`.

</Indice>
<Indice>

Hugo aime V4, V6, V7, V10 ; Emma aime V6, V7, V10.

</Indice>
<Indice>

```text
(seule la ligne de l'appel change)
n ← en_commun("Hugo", "Emma")
AFFICHER n
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction du programme d'origine : 2 (V1 et V2)
gouts = {
    "Alix": ["V1", "V2", "V4"],
    "Bilal": ["V1", "V2", "V3", "V8"],
    "Chloé": ["V4", "V5", "V6"],
    "Dimitri": ["V5", "V6", "V7"],
    "Emma": ["V6", "V7", "V10"],
    "Farah": ["V2", "V3", "V9"],
    "Gabin": ["V8", "V9", "V10"],
    "Hugo": ["V4", "V6", "V7", "V10"],
}

def en_commun(a, b):
    n = 0
    for v in gouts[a]:
        if v in gouts[b]:
            n = n + 1
    return n

n = en_commun("Hugo", "Emma")
print(n)
```

</Correction>
</Enonce>
<CodeDepart>

```python
gouts = {
    "Alix": ["V1", "V2", "V4"],
    "Bilal": ["V1", "V2", "V3", "V8"],
    "Chloé": ["V4", "V5", "V6"],
    "Dimitri": ["V5", "V6", "V7"],
    "Emma": ["V6", "V7", "V10"],
    "Farah": ["V2", "V3", "V9"],
    "Gabin": ["V8", "V9", "V10"],
    "Hugo": ["V4", "V6", "V7", "V10"],
}

def en_commun(a, b):
    n = 0
    for v in gouts[a]:
        if v in gouts[b]:
            n = n + 1
    return n

n = en_commun("Alix", "Bilal")
print(n)
```

</CodeDepart>
<Verification>

```python
import re
assert n == 3, "Hugo et Emma ont trois vidéos en commun."
appel = re.search(r"n\s*=\s*en_commun\(\s*[\"'](\w+)[\"']\s*,\s*[\"'](\w+)[\"']\s*\)", PROGRAMME)
assert appel and {appel.group(1), appel.group(2)} == {"Hugo", "Emma"}, "La ligne n = en_commun(...) compare Hugo et Emma."
assert "3" in SORTIE, "Le programme affiche le résultat."
assert en_commun("Alix", "Bilal") == 2 and en_commun("Dimitri", "Emma") == 2, "La fonction en_commun ne change pas."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-2-1" label="2.1 [Facile] - La règle 2 à la main" type="python">
<Enonce>
### La règle 2 à la main

Question écrite : appliquer la règle des contenus proches.

> Proposer les vidéos non encore aimées dont le thème est celui d'au moins une vidéo déjà aimée.

1. `themes_farah` : la liste des thèmes des vidéos aimées par Farah, sans doublon.
2. `proposes_farah` : les vidéos proposées à Farah, dans l'ordre du catalogue.
3. `proposes_gabin` : les vidéos proposées à Gabin.

<PostIt>

- Farah aime V2, V3, V9 ; Gabin aime V8, V9, V10
- chaque thème n'est écrit qu'une fois dans `themes_farah`
- l'ordre du catalogue : V1, V2, …, V10
- une liste vide s'écrit `[]`

</PostIt>

<Indices>
<Indice>

V2 et V3 sont des vidéos Nature, V9 est une vidéo Cuisine.

</Indice>
<Indice>

Pour Gabin, chercher les vidéos Cuisine et Sport qu'il n'a pas encore aimées : il les a toutes aimées.

</Indice>
<Indice>

```text
themes ← thèmes des vidéos aimées (sans doublon)
POUR chaque vidéo v du catalogue, de V1 à V10
    SI v n'est pas aimée ET le thème de v est dans themes
        ajouter v aux propositions
```

</Indice>
</Indices>

<Correction>

```python
themes_farah = ["Nature", "Cuisine"]
proposes_farah = ["V1", "V8"]
proposes_gabin = []
```

</Correction>
</Enonce>
<CodeDepart>

```python
themes_farah = []
proposes_farah = []
proposes_gabin = ["?"]
```

</CodeDepart>
<Verification>

```python
assert sorted(themes_farah) == ["Cuisine", "Nature"], "Farah a aimé des vidéos de deux thèmes, chacun écrit une fois."
assert list(proposes_farah) == ["V1", "V8"], "Deux vidéos sont proposées à Farah, dans l'ordre du catalogue."
assert list(proposes_gabin) == [], "Gabin a déjà aimé toutes les vidéos de ses thèmes : la règle ne lui propose rien."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-2-2" label="2.2 [Facile] - Les vidéos non vues" type="python">
<Enonce>
### Les vidéos non vues

Toutes les règles commencent par écarter les vidéos déjà aimées. La fonction `non_vues(nom)` doit renvoyer la liste des vidéos du catalogue que `nom` n'a pas aimées, dans l'ordre du catalogue.

Dans l'éditeur, la condition de la fonction est `if False:` : aucune vidéo n'est jamais ajoutée. **Modifier uniquement cette condition**, puis vérifier que `non_vues("Hugo")` renvoie `['V1', 'V2', 'V3', 'V5', 'V8', 'V9']`.

<PostIt>

- `for v in themes:` : `v` prend chaque clé du dictionnaire, de `"V1"` à `"V10"`
- `v in liste` vaut `True` si `v` est dans la liste
- `v not in liste` vaut `True` si `v` n'y est pas
- `resultat.append(v)` ajoute `v` à la fin de la liste

</PostIt>

<Indices>
<Indice>

La liste des vidéos aimées par `nom` est `gouts[nom]`.

</Indice>
<Indice>

La vidéo doit être ajoutée lorsqu'elle n'est **pas** dans cette liste.

</Indice>
<Indice>

```text
FONCTION non_vues(nom)
    resultat ← liste vide
    POUR chaque vidéo v du catalogue
        SI v n'est pas dans gouts[nom]
            ajouter v à resultat
    RENVOYER resultat
```

</Indice>
</Indices>

<Correction>

```python
themes = {"V1": "Nature", "V2": "Nature", "V3": "Nature", "V4": "Code", "V5": "Code",
          "V6": "Jeux", "V7": "Jeux", "V8": "Cuisine", "V9": "Cuisine", "V10": "Sport"}
gouts = {
    "Alix": ["V1", "V2", "V4"],
    "Bilal": ["V1", "V2", "V3", "V8"],
    "Chloé": ["V4", "V5", "V6"],
    "Dimitri": ["V5", "V6", "V7"],
    "Emma": ["V6", "V7", "V10"],
    "Farah": ["V2", "V3", "V9"],
    "Gabin": ["V8", "V9", "V10"],
    "Hugo": ["V4", "V6", "V7", "V10"],
}

def non_vues(nom):
    resultat = []
    for v in themes:
        if v not in gouts[nom]:
            resultat.append(v)
    return resultat

print(non_vues("Hugo"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
themes = {"V1": "Nature", "V2": "Nature", "V3": "Nature", "V4": "Code", "V5": "Code",
          "V6": "Jeux", "V7": "Jeux", "V8": "Cuisine", "V9": "Cuisine", "V10": "Sport"}
gouts = {
    "Alix": ["V1", "V2", "V4"],
    "Bilal": ["V1", "V2", "V3", "V8"],
    "Chloé": ["V4", "V5", "V6"],
    "Dimitri": ["V5", "V6", "V7"],
    "Emma": ["V6", "V7", "V10"],
    "Farah": ["V2", "V3", "V9"],
    "Gabin": ["V8", "V9", "V10"],
    "Hugo": ["V4", "V6", "V7", "V10"],
}

def non_vues(nom):
    resultat = []
    for v in themes:
        if False:
            resultat.append(v)
    return resultat

print(non_vues("Hugo"))
```

</CodeDepart>
<Verification>

```python
assert non_vues("Hugo") == ["V1", "V2", "V3", "V5", "V8", "V9"], "Pour Hugo : V1, V2, V3, V5, V8, V9."
assert non_vues("Alix") == ["V3", "V5", "V6", "V7", "V8", "V9", "V10"], "Pour Alix : toutes les vidéos sauf V1, V2 et V4."
gouts["Test"] = []
assert len(non_vues("Test")) == 10, "Un utilisateur qui n'a rien aimé n'a vu aucune vidéo : les dix sont renvoyées."
gouts["Test"] = list(themes)
assert non_vues("Test") == [], "Un utilisateur qui a tout aimé n'a plus de vidéo non vue."
del gouts["Test"]
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-2-3" label="2.3 [Facile] - De la règle 2 à la découverte" type="python">
<Enonce>
### De la règle 2 à la découverte

La fonction `regle_decouverte(nom)` a été copiée de la règle des contenus proches et n'a pas encore été modifiée. Elle doit devenir une règle de **découverte** : proposer les vidéos non vues dont le thème n'a **jamais** été aimé par la personne.

1. **Prédire** ce que la fonction actuelle renvoie pour Alix, puis exécuter.
2. **Modifier une seule condition** pour obtenir la règle de découverte. Pour Alix, elle doit renvoyer `['V6', 'V7', 'V8', 'V9', 'V10']`.

<PostIt>

- `themes["V4"]` : le thème de la vidéo V4, ici `"Code"`
- `themes_aimes` : la liste des thèmes des vidéos déjà aimées
- `x in liste` / `x not in liste` : présent / absent de la liste
- `and` : les deux conditions doivent être vraies

</PostIt>

<Indices>
<Indice>

La condition contient deux parties reliées par `and`. La première écarte les vidéos déjà aimées : elle ne change pas.

</Indice>
<Indice>

La seconde partie teste si le thème est parmi les thèmes aimés. La règle de découverte veut l'inverse.

</Indice>
<Indice>

```text
POUR chaque vidéo v du catalogue
    SI v n'est pas aimée ET le thème de v n'est PAS dans themes_aimes
        ajouter v aux propositions
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction de la fonction d'origine pour Alix : ['V3', 'V5']
themes = {"V1": "Nature", "V2": "Nature", "V3": "Nature", "V4": "Code", "V5": "Code",
          "V6": "Jeux", "V7": "Jeux", "V8": "Cuisine", "V9": "Cuisine", "V10": "Sport"}
gouts = {
    "Alix": ["V1", "V2", "V4"],
    "Bilal": ["V1", "V2", "V3", "V8"],
    "Chloé": ["V4", "V5", "V6"],
    "Dimitri": ["V5", "V6", "V7"],
    "Emma": ["V6", "V7", "V10"],
    "Farah": ["V2", "V3", "V9"],
    "Gabin": ["V8", "V9", "V10"],
    "Hugo": ["V4", "V6", "V7", "V10"],
}

def regle_decouverte(nom):
    themes_aimes = []
    for v in gouts[nom]:
        themes_aimes.append(themes[v])
    propositions = []
    for v in themes:
        if v not in gouts[nom] and themes[v] not in themes_aimes:
            propositions.append(v)
    return propositions

print(regle_decouverte("Alix"))
```

</Correction>
</Enonce>
<CodeDepart>

```python
themes = {"V1": "Nature", "V2": "Nature", "V3": "Nature", "V4": "Code", "V5": "Code",
          "V6": "Jeux", "V7": "Jeux", "V8": "Cuisine", "V9": "Cuisine", "V10": "Sport"}
gouts = {
    "Alix": ["V1", "V2", "V4"],
    "Bilal": ["V1", "V2", "V3", "V8"],
    "Chloé": ["V4", "V5", "V6"],
    "Dimitri": ["V5", "V6", "V7"],
    "Emma": ["V6", "V7", "V10"],
    "Farah": ["V2", "V3", "V9"],
    "Gabin": ["V8", "V9", "V10"],
    "Hugo": ["V4", "V6", "V7", "V10"],
}

def regle_decouverte(nom):
    themes_aimes = []
    for v in gouts[nom]:
        themes_aimes.append(themes[v])
    propositions = []
    for v in themes:
        if v not in gouts[nom] and themes[v] in themes_aimes:
            propositions.append(v)
    return propositions

print(regle_decouverte("Alix"))
```

</CodeDepart>
<Verification>

```python
assert regle_decouverte("Alix") == ["V6", "V7", "V8", "V9", "V10"], "Pour Alix : les vidéos Jeux, Cuisine et Sport."
assert regle_decouverte("Gabin") == ["V1", "V2", "V3", "V4", "V5", "V6", "V7"], "Pour Gabin : toutes les vidéos Nature, Code et Jeux."
assert regle_decouverte("Hugo") == ["V1", "V2", "V3", "V8", "V9"], "Pour Hugo : les vidéos Nature et Cuisine."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-2-4" label="2.4 [Facile] - Qui paie ?" type="python">
<Enonce>
### Qui paie ?

Question écrite : pour chacune des quatre applications fictives, ranger dans la variable le **modèle économique** principal, écrit exactement comme dans la liste `MODELES`.

- `modele_a` : **Terrier Musique** est gratuite avec des annonces audio entre les morceaux ; les annonceurs paient pour chaque écoute de leur annonce.
- `modele_b` : **Goupil Cartes** coûte 4 € par mois ; sans paiement, l'application ne s'ouvre pas.
- `modele_c` : **Météo Renard** est gratuite et sans aucune annonce ; elle revend la position de ses utilisateurs, heure par heure, à des entreprises qui étudient les trajets.
- `modele_d` : **RenardTube** est gratuite ; une annonce s'affiche toutes les 5 minutes de vidéo.

Enfin, `utilisateur_client` : la lettre de l'application dont l'utilisateur est vraiment le client, c'est-à-dire celui qui paie.

<PostIt>

- **abonnement** : l'utilisateur paie pour accéder au service
- **publicité** : les annonceurs paient pour être vus des utilisateurs
- **exploitation des données** : des entreprises paient pour des informations sur les utilisateurs
- recopier le texte exact de `MODELES`, avec les accents

</PostIt>

<Indices>
<Indice>

Se demander chaque fois : qui verse de l'argent, et en échange de quoi ?

</Indice>
<Indice>

Météo Renard n'affiche pas d'annonce : ce n'est pas l'attention qui est vendue, mais des informations.

</Indice>
<Indice>

```text
POUR chaque application
    SI l'utilisateur paie ALORS "abonnement"
    SINON SI des annonceurs paient pour être vus ALORS "publicité"
    SINON SI des entreprises paient pour des informations ALORS "exploitation des données"
```

</Indice>
</Indices>

<Correction>

```python
MODELES = ["abonnement", "publicité", "exploitation des données"]
modele_a = "publicité"
modele_b = "abonnement"
modele_c = "exploitation des données"
modele_d = "publicité"
utilisateur_client = "b"
```

</Correction>
</Enonce>
<CodeDepart>

```python
MODELES = ["abonnement", "publicité", "exploitation des données"]
modele_a = ""
modele_b = ""
modele_c = ""
modele_d = ""
utilisateur_client = ""
```

</CodeDepart>
<Verification>

```python
def net(t):
    return str(t).strip().lower()
for nom, valeur in [("modele_a", modele_a), ("modele_b", modele_b), ("modele_c", modele_c), ("modele_d", modele_d)]:
    assert net(valeur) in MODELES, f"{nom} doit être l'un des textes de MODELES, recopié exactement."
assert net(modele_a) == "publicité", "Terrier Musique : ce sont les annonceurs qui paient."
assert net(modele_b) == "abonnement", "Goupil Cartes : l'utilisateur paie chaque mois."
assert net(modele_c) == "exploitation des données", "Météo Renard : des informations sur les utilisateurs sont vendues."
assert net(modele_d) == "publicité", "RenardTube : les annonces financent le service."
assert net(utilisateur_client) == "b", "Une seule application est payée par ses utilisateurs."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-3-1" label="3.1 [Moyen] - Prévoir l'effet d'un j'aime" type="python">
<Enonce>
### Prévoir l'effet d'un j'aime

Question écrite : Alix aime désormais aussi **V6** (Jeux). Ses goûts deviennent V1, V2, V4, V6 ; ceux des autres ne changent pas.

1. `regle1_alix` : les vidéos que propose maintenant la règle des goûts en commun à Alix.
2. `regle2_alix` : les vidéos que propose maintenant la règle des contenus proches à Alix.
3. `nouveau_theme` : le thème qu'Alix ne recevait par aucune des deux règles avant ce j'aime, et qu'elle reçoit maintenant par la règle 2.

L'ordre des vidéos dans les listes n'est pas vérifié.

<Indices>
<Indice>

Recompter les vidéos en commun avec Alix : V6 ajoute un point à chaque utilisateur qui l'a aimée.

</Indice>
<Indice>

Trois utilisateurs sont à égalité avec 2 vidéos en commun : la règle 1 retient les trois.

</Indice>
<Indice>

```text
POUR chaque autre utilisateur u : compter les vidéos de u parmi V1, V2, V4, V6
regle1 ← vidéos des utilisateurs au plus grand nombre, non aimées par Alix
themes ← Nature, Code, Jeux
regle2 ← vidéos non aimées de ces thèmes
```

</Indice>
</Indices>

<Correction>

```python
regle1_alix = ["V3", "V8", "V5", "V7", "V10"]
regle2_alix = ["V3", "V5", "V7"]
nouveau_theme = "Jeux"
```

</Correction>
</Enonce>
<CodeDepart>

```python
regle1_alix = []
regle2_alix = []
nouveau_theme = ""
```

</CodeDepart>
<Verification>

```python
assert len(regle1_alix) == len(set(regle1_alix)), "Chaque vidéo n'apparaît qu'une fois."
assert set(regle1_alix) == {"V3", "V8", "V5", "V7", "V10"}, "Règle 1 : Bilal, Chloé et Hugo ont 2 vidéos en commun avec Alix ; réunir leurs vidéos qu'elle n'a pas aimées."
assert set(regle2_alix) == {"V3", "V5", "V7"}, "Règle 2 : une vidéo non aimée par thème parmi Nature, Code et Jeux."
assert str(nouveau_theme).strip().lower() == "jeux", "Le thème nouveau est celui de V6."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-3-2" label="3.2 [Moyen] - Une règle avec un seuil" type="python">
<Enonce>
### Une règle avec un seuil

La fonction `regle_seuil(nom, seuil)` part de la règle des goûts en commun. Elle doit retenir **tous** les utilisateurs qui ont **au moins `seuil`** vidéos en commun avec `nom`, et non plus seulement les plus proches, puis proposer leurs vidéos que `nom` n'a pas aimées, sans doublon.

Dans l'éditeur, la fonction calcule encore le plus grand nombre de vidéos en commun dans `meilleur` et compare à cette valeur. **Modifier** la fonction pour qu'elle utilise `seuil` ; la première boucle devient alors inutile et peut être supprimée.

1. **Prévoir** avant d'exécuter : que reçoit Hugo avec un seuil de 2 ? Gabin ?
2. Vérifier en exécutant.

<Indices>
<Indice>

Seule la comparaison de la seconde boucle compte : `en_commun(nom, autre) == meilleur` doit devenir une comparaison avec `seuil`.

</Indice>
<Indice>

« Au moins `seuil` » s'écrit `>= seuil`.

</Indice>
<Indice>

```text
FONCTION regle_seuil(nom, seuil)
    propositions ← liste vide
    POUR chaque autre utilisateur autre
        SI en_commun(nom, autre) ≥ seuil
            POUR chaque vidéo v aimée par autre
                SI v n'est pas aimée par nom ET v n'est pas dans propositions
                    ajouter v à propositions
    RENVOYER propositions
```

</Indice>
</Indices>

<Correction>

```python
gouts = {
    "Alix": ["V1", "V2", "V4"],
    "Bilal": ["V1", "V2", "V3", "V8"],
    "Chloé": ["V4", "V5", "V6"],
    "Dimitri": ["V5", "V6", "V7"],
    "Emma": ["V6", "V7", "V10"],
    "Farah": ["V2", "V3", "V9"],
    "Gabin": ["V8", "V9", "V10"],
    "Hugo": ["V4", "V6", "V7", "V10"],
}

def en_commun(a, b):
    n = 0
    for v in gouts[a]:
        if v in gouts[b]:
            n = n + 1
    return n

def regle_seuil(nom, seuil):
    propositions = []
    for autre in gouts:
        if autre != nom and en_commun(nom, autre) >= seuil:
            for v in gouts[autre]:
                if v not in gouts[nom] and v not in propositions:
                    propositions.append(v)
    return propositions

print(regle_seuil("Hugo", 2))
print(regle_seuil("Gabin", 2))
```

</Correction>
</Enonce>
<CodeDepart>

```python
gouts = {
    "Alix": ["V1", "V2", "V4"],
    "Bilal": ["V1", "V2", "V3", "V8"],
    "Chloé": ["V4", "V5", "V6"],
    "Dimitri": ["V5", "V6", "V7"],
    "Emma": ["V6", "V7", "V10"],
    "Farah": ["V2", "V3", "V9"],
    "Gabin": ["V8", "V9", "V10"],
    "Hugo": ["V4", "V6", "V7", "V10"],
}

def en_commun(a, b):
    n = 0
    for v in gouts[a]:
        if v in gouts[b]:
            n = n + 1
    return n

def regle_seuil(nom, seuil):
    meilleur = 0
    for autre in gouts:
        if autre != nom and en_commun(nom, autre) > meilleur:
            meilleur = en_commun(nom, autre)
    propositions = []
    for autre in gouts:
        if autre != nom and en_commun(nom, autre) == meilleur:
            for v in gouts[autre]:
                if v not in gouts[nom] and v not in propositions:
                    propositions.append(v)
    return propositions

print(regle_seuil("Hugo", 2))
print(regle_seuil("Gabin", 2))
```

</CodeDepart>
<Verification>

```python
assert regle_seuil("Hugo", 2) == ["V5"], "Hugo, seuil 2 : Chloé, Dimitri et Emma sont retenus ; seule V5 est nouvelle pour lui."
assert regle_seuil("Gabin", 2) == [], "Gabin, seuil 2 : personne n'a deux vidéos en commun avec lui."
assert regle_seuil("Alix", 2) == ["V3", "V8"], "Alix, seuil 2 : seul Bilal est retenu."
r = regle_seuil("Alix", 1)
assert len(r) == len(set(r)), "Pas de doublon dans les propositions."
assert set(r) == {"V3", "V8", "V5", "V6", "V9", "V7", "V10"}, "Alix, seuil 1 : Bilal, Chloé, Farah et Hugo sont retenus."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-3-3" label="3.3 [Moyen] - Temps passé ou diversité" type="python">
<Enonce>
### Temps passé ou diversité

Pour comparer deux règles, RenardTube mesure chaque liste de propositions par deux nombres : le total des minutes regardées et le nombre de thèmes différents. Compléter la fonction `bilan(propositions)`, qui renvoie ces deux nombres, dans cet ordre.

Pour Alix, la règle « temps passé » propose `["V10", "V6", "V7"]` et la règle « diversité » `["V6", "V8", "V10"]`. Le programme affiche le bilan des deux listes.

1. **Prédire** les deux bilans à la main, avec le tableau.
2. **Compléter** la fonction, puis vérifier.
3. Laquelle des deux règles rapporte le plus à une plateforme qui affiche une annonce toutes les 5 minutes ?

<Indices>
<Indice>

Dans la boucle, `minutes[v]` est le temps moyen regardé de la vidéo `v` : l'ajouter à `total`.

</Indice>
<Indice>

Un thème n'est ajouté à `differents` que s'il n'y est pas déjà : `if themes[v] not in differents:`.

</Indice>
<Indice>

```text
FONCTION bilan(propositions)
    total ← 0
    differents ← liste vide
    POUR chaque vidéo v de propositions
        total ← total + minutes[v]
        SI le thème de v n'est pas dans differents
            ajouter le thème de v à differents
    RENVOYER total, nombre d'éléments de differents
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction : (42, 2) pour le temps passé, (36, 3) pour la diversité
themes = {"V1": "Nature", "V2": "Nature", "V3": "Nature", "V4": "Code", "V5": "Code",
          "V6": "Jeux", "V7": "Jeux", "V8": "Cuisine", "V9": "Cuisine", "V10": "Sport"}
minutes = {"V1": 4, "V2": 6, "V3": 5, "V4": 12, "V5": 5,
           "V6": 15, "V7": 9, "V8": 3, "V9": 7, "V10": 18}

def bilan(propositions):
    total = 0
    differents = []
    for v in propositions:
        total = total + minutes[v]
        if themes[v] not in differents:
            differents.append(themes[v])
    return total, len(differents)

print("Temps passé :", bilan(["V10", "V6", "V7"]))
print("Diversité :", bilan(["V6", "V8", "V10"]))
```

</Correction>
</Enonce>
<CodeDepart>

```python
themes = {"V1": "Nature", "V2": "Nature", "V3": "Nature", "V4": "Code", "V5": "Code",
          "V6": "Jeux", "V7": "Jeux", "V8": "Cuisine", "V9": "Cuisine", "V10": "Sport"}
minutes = {"V1": 4, "V2": 6, "V3": 5, "V4": 12, "V5": 5,
           "V6": 15, "V7": 9, "V8": 3, "V9": 7, "V10": 18}

def bilan(propositions):
    total = 0
    differents = []
    for v in propositions:
        pass  # à compléter
    return total, len(differents)

print("Temps passé :", bilan(["V10", "V6", "V7"]))
print("Diversité :", bilan(["V6", "V8", "V10"]))
```

</CodeDepart>
<Verification>

```python
assert tuple(bilan(["V10", "V6", "V7"])) == (42, 2), "Temps passé pour Alix : 18 + 15 + 9 minutes, thèmes Sport et Jeux."
assert tuple(bilan(["V6", "V8", "V10"])) == (36, 3), "Diversité pour Alix : 15 + 3 + 18 minutes, trois thèmes."
assert tuple(bilan([])) == (0, 0), "Une liste vide : 0 minute, 0 thème."
assert tuple(bilan(["V1", "V2", "V3"])) == (15, 1), "Trois vidéos Nature : un seul thème."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c5-3-4" label="3.4 [Moyen] - La planche des pièges" type="python">
<Enonce>
### La planche des pièges

Question écrite : pour chaque écran décrit, ranger dans la variable le **procédé** utilisé, écrit exactement comme dans la liste `PROCEDES`.

- `ecran_1` : pour refuser les cookies d'un site, il faut cliquer sur un petit lien gris « Plus d'options », puis décocher douze cases une à une ; le bouton « Tout accepter » est grand et coloré.
- `ecran_2` : à l'inscription, la case « Partager mon activité avec nos partenaires » est déjà cochée.
- `ecran_3` : « Plus que 2 places à ce prix, l'offre expire dans 04:59 » ; le compteur repart à 05:00 à chaque rechargement de la page.
- `ecran_4` : le bouton pour fermer l'offre affiche « Non, je préfère payer plus cher ».
- `ecran_5` : l'abonnement se prend en un clic ; la résiliation demande six écrans, dont un questionnaire obligatoire.
- `ecran_6` : le fil de vidéos n'a pas de fin : de nouvelles vidéos se chargent tant que l'on fait défiler, sans rien cacher ni promettre.

Enfin, `trompeuse` : la liste des numéros des écrans qui présentent une **interface trompeuse**.

<Indices>
<Indice>

Un seul écran ne trompe pas l'utilisateur : il rend seulement l'arrêt plus difficile. C'est un procédé de conception persuasive.

</Indice>
<Indice>

Le compteur qui repart à zéro ment sur la durée de l'offre ; le bouton qui fait honte joue sur la formulation.

</Indice>
<Indice>

```text
POUR chaque écran
    SI refuser est bien plus difficile qu'accepter ALORS "refus caché"
    SI le choix est fait à l'avance ALORS "case pré-cochée"
    SI une urgence est inventée ALORS "compte à rebours artificiel"
    SI le refus est rendu honteux ALORS "formulation culpabilisante"
    SI sortir est bien plus long qu'entrer ALORS "désinscription en labyrinthe"
    SINON, sans tromperie, "conception persuasive"
trompeuse ← numéros des écrans qui ne sont pas « conception persuasive »
```

</Indice>
</Indices>

<Correction>

```python
PROCEDES = ["refus caché", "case pré-cochée", "compte à rebours artificiel",
            "formulation culpabilisante", "désinscription en labyrinthe", "conception persuasive"]
ecran_1 = "refus caché"
ecran_2 = "case pré-cochée"
ecran_3 = "compte à rebours artificiel"
ecran_4 = "formulation culpabilisante"
ecran_5 = "désinscription en labyrinthe"
ecran_6 = "conception persuasive"
trompeuse = [1, 2, 3, 4, 5]
```

</Correction>
</Enonce>
<CodeDepart>

```python
PROCEDES = ["refus caché", "case pré-cochée", "compte à rebours artificiel",
            "formulation culpabilisante", "désinscription en labyrinthe", "conception persuasive"]
ecran_1 = ""
ecran_2 = ""
ecran_3 = ""
ecran_4 = ""
ecran_5 = ""
ecran_6 = ""
trompeuse = []
```

</CodeDepart>
<Verification>

```python
def net(t):
    return str(t).strip().lower()
reponses = [ecran_1, ecran_2, ecran_3, ecran_4, ecran_5, ecran_6]
for i, r in enumerate(reponses, 1):
    assert net(r) in PROCEDES, f"ecran_{i} doit être l'un des textes de PROCEDES, recopié exactement."
assert net(ecran_1) == "refus caché", "Écran 1 : accepter tient en un clic, refuser est caché."
assert net(ecran_2) == "case pré-cochée", "Écran 2 : le choix a été fait à la place de l'utilisateur."
assert net(ecran_3) == "compte à rebours artificiel", "Écran 3 : l'urgence est inventée."
assert net(ecran_4) == "formulation culpabilisante", "Écran 4 : le refus est rendu honteux."
assert net(ecran_5) == "désinscription en labyrinthe", "Écran 5 : sortir est bien plus long qu'entrer."
assert net(ecran_6) == "conception persuasive", "Écran 6 : rien n'est caché, mais rien n'invite à s'arrêter."
assert sorted(int(n) for n in trompeuse) == [1, 2, 3, 4, 5], "Cinq écrans trompent l'utilisateur ; le défilement infini n'en fait pas partie."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
