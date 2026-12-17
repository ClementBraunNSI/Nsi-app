---
title: 'Projet : Expédition Banquise'
description: Préparer une expédition de renards polaires avec des classes, des piles, des files et des fonctions récursives
level: TNSI
chapter: Projets
icon: "snowflake"
badgeId: terminale_expedition_banquise
prerequisites:
audience: public
bibliotheque: expedition
---

# <Icone nom="snowflake" /> Projet - Expédition Banquise

Une équipe de renards polaires part étudier la banquise pendant l'hiver. Il faut tout préparer : l'équipage et les traîneaux, le chargement du brise-glace, la radio et les tours de garde, la carte des blocs de glace, puis le trajet jusqu'à la balise scientifique. Le projet consiste à écrire le logiciel de l'expédition.

Chaque étape reprend un chapitre de l'année :

| Étape | Ce qu'on construit | Notion | Durée conseillée |
|---|---|---|---|
| 1. L'équipage | explorateurs, caisses, traîneaux | classes et objets | 35 min |
| 2. La cale du brise-glace | charger, fouiller, revenir sur ses pas | pile | 40 min |
| 3. La radio et la garde | une file avec deux piles, les tours de garde, les messages | file | 40 min |
| 4. La banquise | compter la glace, mesurer les blocs, déménager le camp | récursivité | 50 min |
| 5. Le grand départ | trouver le chemin de la balise, la feuille de route | les trois ensemble | 35 min |
| Pour aller plus loin | dessiner le trajet, le trajet le plus court | file | bonus |

Le projet tient en **4 heures**, temps de lecture compris. Les durées sont indicatives : l'étape « Pour aller plus loin » est réservée à qui a terminé.

## Avant de partir <Icone nom="compass" />

### L'équipage

Cinq renards polaires partent en expédition :

| Nom | Rôle |
|---|---|
| Aurore | guide |
| Frimas | cartographe |
| Grésil | radio |
| Névé | mécanicien |
| Hermine | glaciologue |

### La bibliothèque du projet

Chaque classe et chaque fonction réussie est rangée dans un fichier `expedition.py`, la **bibliothèque du projet**. Les exercices suivants commencent par `from expedition import *` : la classe `Pile` écrite à l'étape 2 sert ainsi à l'étape 3 pour construire une file, puis aux étapes 4 et 5, sans être recopiée.

L'onglet `expedition.py`, à côté de `main.py`, montre son contenu. Une classe ou une fonction pas encore réussie y est remplacée par un message qui renvoie vers son exercice : il vaut donc mieux faire les exercices **dans l'ordre**.

### Les cartes

Le drone de l'expédition photographie la banquise. Une carte est une liste de chaînes, une chaîne par ligne :

| Caractère | Signification |
|---|---|
| `#` | glace solide, on peut y marcher |
| `~` | eau libre |
| `C` | le camp, posé sur la glace |
| `B` | la balise scientifique à atteindre |

```python
BANQUISE = [
    "##~~~~###~~~~~",
    "###~~####~~##~",
    "~##~~~~##~~###",
    "~~~~##~~~~~~#~",
    "~###~#~~###~~~",
    "~#~~~~~~#~#~##",
    "~#####~~###~##",
    "~~~~~~~~~~~~~~",
]
```

La case de la ligne `l` et de la colonne `c` est `carte[l][c]`. La ligne 0 est en haut, la colonne 0 à gauche : aller vers le **nord** diminue `l`, aller vers l'**est** augmente `c`.

## 1. L'équipage <Icone nom="users" />

*Durée conseillée : 35 min.*

Chaque membre de l'équipage, chaque caisse et chaque traîneau devient un **objet**. Une classe décrit ce que tous les objets d'une même sorte ont en commun : leurs attributs et leurs méthodes.

<ExerciseTabs courseId="proj_banquise_equipage" courseTitle="Expédition Banquise : l'équipage">

<ExerciseSection id="tnsi-banquise-equipage-1" label="1.1 Les explorateurs" type="python">
<Enonce>
### Les explorateurs

Écrire la classe `Explorateur` :

- `__init__(self, nom, role)` crée les attributs `nom`, `role` et `energie`, qui vaut 100 au départ ;
- `fatiguer(self, n)` retire `n` points d'énergie, sans descendre en dessous de 0 ;
- `reposer(self)` rend 30 points d'énergie, sans dépasser 100 ;
- `est_epuise(self)` renvoie `True` si l'énergie vaut 0, `False` sinon ;
- `__repr__(self)` renvoie le texte `"Aurore (guide, 100)"` : le nom, puis le rôle et l'énergie entre parenthèses.

```python
>>> aurore = Explorateur("Aurore", "guide")
>>> aurore.fatiguer(45)
>>> aurore
Aurore (guide, 55)
```

<PostIt>

- `self.energie = 100` : un attribut, propre à chaque objet
- `min(a, b)` et `max(a, b)` : le plus petit, le plus grand
- `__repr__` renvoie le texte que `print(objet)` affiche
- `str(55)` donne `"55"`

</PostIt>

<Indices>
<Indice>

Pour ne pas descendre sous 0 : `self.energie = max(0, self.energie - n)`. Le même principe avec `min` borne l'énergie à 100.

</Indice>
<Indice>

`__repr__` construit une chaîne : `self.nom + " (" + self.role + ", " + str(self.energie) + ")"`.

</Indice>
</Indices>

<Correction>

```python
class Explorateur:
    def __init__(self, nom, role):
        self.nom = nom
        self.role = role
        self.energie = 100

    def fatiguer(self, n):
        self.energie = max(0, self.energie - n)

    def reposer(self):
        self.energie = min(100, self.energie + 30)

    def est_epuise(self):
        return self.energie == 0

    def __repr__(self):
        return self.nom + " (" + self.role + ", " + str(self.energie) + ")"


aurore = Explorateur("Aurore", "guide")
aurore.fatiguer(45)
print(aurore)
```

</Correction>
</Enonce>
<Verification>

```python
a = Explorateur("Aurore", "guide")
assert (a.nom, a.role, a.energie) == ("Aurore", "guide", 100), "Un nouvel explorateur : son nom, son rôle et 100 d'énergie."
a.fatiguer(45)
assert a.energie == 55, "fatiguer(45) : 100 - 45 = 55."
assert a.est_epuise() is False, "À 55 d'énergie, l'explorateur n'est pas épuisé."
a.fatiguer(80)
assert a.energie == 0, "L'énergie ne descend pas en dessous de 0."
assert a.est_epuise() is True, "À 0 d'énergie, l'explorateur est épuisé."
a.reposer()
assert a.energie == 30 and a.est_epuise() is False, "reposer() rend 30 points."
for _ in range(5):
    a.reposer()
assert a.energie == 100, "L'énergie ne dépasse pas 100."
b = Explorateur("Frimas", "cartographe")
b.fatiguer(10)
assert a.energie == 100 and b.energie == 90, "Chaque objet a sa propre énergie."
assert repr(b) == "Frimas (cartographe, 90)", "repr d'un explorateur : Frimas (cartographe, 90)."
assert str(a) == "Aurore (guide, 100)", "print affiche Aurore (guide, 100)."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-equipage-2" label="1.2 Caisses et traîneaux" type="python">
<Enonce>
### Caisses et traîneaux

Le matériel voyage dans des caisses, et les caisses sur des traîneaux. Un traîneau ne peut pas porter plus que sa charge maximale.

1. Écrire la classe `Caisse` : `__init__(self, contenu, poids)` crée les attributs `contenu` (une chaîne) et `poids` (en kg). `__repr__` renvoie `"vivres (20 kg)"`.
2. Écrire la classe `Traineau` : `__init__(self, nom, charge_max)` crée les attributs `nom`, `charge_max` et `caisses`, une liste vide au départ. Ses méthodes :
   - `charge(self)` renvoie le poids total des caisses chargées ;
   - `charger(self, caisse)` ajoute la caisse et renvoie `True` si la charge totale ne dépasse pas `charge_max` une fois la caisse ajoutée ; sinon, elle ne l'ajoute pas et renvoie `False`.

```python
>>> comete = Traineau("Comète", 100)
>>> comete.charger(Caisse("vivres", 60))
True
>>> comete.charger(Caisse("tente", 50))
False
>>> comete.charge()
60
```

<PostIt>

- les classes de l'exercice précédent sont dans `expedition.py`
- `self.caisses.append(caisse)` : ajouter à la liste de l'objet
- `caisse.poids` : l'attribut d'un autre objet

</PostIt>

<Indices>
<Indice>

`charge` parcourt `self.caisses` et additionne `caisse.poids`.

</Indice>
<Indice>

Dans `charger`, tester d'abord `self.charge() + caisse.poids > self.charge_max` : dans ce cas, renvoyer `False` sans rien ajouter.

</Indice>
</Indices>

<Correction>

```python
class Caisse:
    def __init__(self, contenu, poids):
        self.contenu = contenu
        self.poids = poids

    def __repr__(self):
        return self.contenu + " (" + str(self.poids) + " kg)"


class Traineau:
    def __init__(self, nom, charge_max):
        self.nom = nom
        self.charge_max = charge_max
        self.caisses = []

    def charge(self):
        total = 0
        for caisse in self.caisses:
            total = total + caisse.poids
        return total

    def charger(self, caisse):
        if self.charge() + caisse.poids > self.charge_max:
            return False
        self.caisses.append(caisse)
        return True


comete = Traineau("Comète", 100)
print(comete.charger(Caisse("vivres", 60)), comete.charger(Caisse("tente", 50)), comete.charge())
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py
```

</CodeDepart>
<Verification>

```python
c = Caisse("vivres", 20)
assert (c.contenu, c.poids) == ("vivres", 20), "Une caisse : son contenu et son poids."
assert repr(c) == "vivres (20 kg)", "repr d'une caisse : vivres (20 kg)."
t = Traineau("Comète", 100)
assert (t.nom, t.charge_max, t.caisses) == ("Comète", 100, []), "Un traîneau neuf : nom, charge maximale et liste vide."
assert t.charge() == 0, "Un traîneau vide a une charge de 0."
assert t.charger(Caisse("vivres", 60)) is True, "60 kg sur un traîneau de 100 kg : True."
assert t.charger(Caisse("tente", 50)) is False, "60 + 50 dépasse 100 : False."
assert t.charge() == 60 and len(t.caisses) == 1, "La tente refusée n'est pas ajoutée."
assert t.charger(Caisse("réchaud", 40)) is True and t.charge() == 100, "On peut charger jusqu'à 100 kg exactement."
t2 = Traineau("Étoile", 50)
assert t2.caisses == [] and t2.caisses is not t.caisses, "Chaque traîneau a sa propre liste de caisses."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-equipage-3" label="1.3 Répartir le chargement" type="python">
<Enonce>
### Répartir le chargement

Écrire la fonction `repartir(caisses, traineaux)`. Elle prend les caisses **dans l'ordre** de la liste et place chacune sur le **premier** traîneau qui l'accepte. Elle renvoie la liste des caisses qui n'ont trouvé de place sur aucun traîneau.

Avec le chargement de l'éditeur, seul le combustible reste à quai : Comète emporte la tente, les vivres, le réchaud et la radio ; Étoile emporte le carottier et les sondes.

<PostIt>

- `traineau.charger(caisse)` ajoute la caisse si elle tient, et dit si c'est fait
- `break` sort de la boucle la plus proche

</PostIt>

<Indices>
<Indice>

Pour chaque caisse, une variable `placee = False`. On parcourt les traîneaux : dès que `traineau.charger(caisse)` renvoie `True`, on note `placee = True` et on arrête de chercher.

</Indice>
<Indice>

Attention : appeler `charger` sur un traîneau **après** avoir placé la caisse la chargerait une deuxième fois. D'où le `break`.

</Indice>
</Indices>

<Correction>

```python
def repartir(caisses, traineaux):
    refusees = []
    for caisse in caisses:
        placee = False
        for traineau in traineaux:
            if traineau.charger(caisse):
                placee = True
                break
        if not placee:
            refusees.append(caisse)
    return refusees


print("Reste à quai :", repartir(chargement, traineaux))
for traineau in traineaux:
    print(traineau.nom, traineau.caisses, traineau.charge(), "kg")
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

chargement = [Caisse("tente", 35), Caisse("vivres", 40), Caisse("réchaud", 15), Caisse("carottier", 50),
              Caisse("radio", 10), Caisse("combustible", 45), Caisse("sondes", 20)]
traineaux = [Traineau("Comète", 100), Traineau("Étoile", 80)]
```

</CodeDepart>
<Verification>

```python
cs = [Caisse("tente", 35), Caisse("vivres", 40), Caisse("réchaud", 15), Caisse("carottier", 50),
      Caisse("radio", 10), Caisse("combustible", 45), Caisse("sondes", 20)]
ts = [Traineau("Comète", 100), Traineau("Étoile", 80)]
r = repartir(cs, ts)
assert [c.contenu for c in r] == ["combustible"], "Seul le combustible ne trouve pas de place."
assert r[0] is cs[5], "La liste renvoyée contient les objets Caisse eux-mêmes."
assert [c.contenu for c in ts[0].caisses] == ["tente", "vivres", "réchaud", "radio"], "Comète : tente, vivres, réchaud, radio."
assert [c.contenu for c in ts[1].caisses] == ["carottier", "sondes"], "Étoile : carottier, sondes."
assert repartir([], [Traineau("A", 10)]) == [], "Aucune caisse : rien n'est refusé."
r2 = repartir([Caisse("bloc", 30)], [Traineau("A", 10), Traineau("B", 20)])
assert [c.contenu for c in r2] == ["bloc"], "Une caisse trop lourde pour tous les traîneaux est refusée."
r3 = repartir([Caisse("x", 5)], [])
assert len(r3) == 1, "Sans traîneau, tout est refusé."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## 2. La cale du brise-glace <Icone nom="ship" />

*Durée conseillée : 40 min.*

Le brise-glace emmène l'expédition jusqu'à la banquise. Sa cale est un puits étroit : les caisses y sont posées les unes sur les autres, et seule celle du dessus est accessible. La cale est une **pile**.

Dans cette étape, une pile ne se manipule **que par ses méthodes** : `est_vide`, `empiler`, `depiler`, `sommet` et `taille`. Pas question de lire la liste cachée à l'intérieur de l'objet : les vérifications utilisent parfois une autre pile, qui n'a pas d'attribut `elements`.

<ExerciseTabs courseId="proj_banquise_cale" courseTitle="Expédition Banquise : la cale">

<ExerciseSection id="tnsi-banquise-cale-1" label="2.1 La classe Pile" type="python">
<Enonce>
### La classe Pile

Écrire la classe `Pile` du cours, avec une liste Python dont la fin est le sommet :

| Méthode | Rôle |
|---|---|
| `est_vide(self)` | renvoie `True` si la pile est vide |
| `empiler(self, x)` | place `x` au sommet |
| `depiler(self)` | retire le sommet d'une pile non vide et le renvoie |
| `sommet(self)` | renvoie le sommet d'une pile non vide, sans le retirer |
| `taille(self)` | renvoie le nombre d'éléments |

`depiler` et `sommet` commencent par `assert not self.est_vide(), "pile vide"`.

<PostIt>

- `liste.append(x)` : ajoute à la fin
- `liste.pop()` : retire et renvoie le dernier élément
- `liste[-1]` : le dernier élément

</PostIt>

<Correction>

```python
class Pile:
    def __init__(self):
        self.elements = []

    def est_vide(self):
        return len(self.elements) == 0

    def empiler(self, x):
        self.elements.append(x)

    def depiler(self):
        assert not self.est_vide(), "pile vide"
        return self.elements.pop()

    def sommet(self):
        assert not self.est_vide(), "pile vide"
        return self.elements[-1]

    def taille(self):
        return len(self.elements)


cale = Pile()
cale.empiler("tente")
cale.empiler("vivres")
print(cale.depiler(), cale.sommet(), cale.taille())
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py
```

</CodeDepart>
<Verification>

```python
p = Pile()
assert p.est_vide() is True and p.taille() == 0, "Une pile neuve est vide."
p.empiler("tente")
p.empiler("vivres")
assert p.est_vide() is False and p.taille() == 2, "Deux éléments empilés : taille 2."
assert p.sommet() == "vivres" and p.taille() == 2, "sommet() lit le dessus sans le retirer."
assert p.depiler() == "vivres", "Le dernier élément empilé sort le premier."
assert p.depiler() == "tente" and p.est_vide(), "Puis la tente, et la pile est vide."
q = Pile()
q.empiler(1)
assert p.est_vide() and q.taille() == 1, "Chaque pile a son propre contenu."
try:
    Pile().depiler()
    _erreur = False
except Exception:
    _erreur = True
assert _erreur, "Dépiler une pile vide provoque une erreur."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-cale-2" label="2.2 Charger la cale" type="python">
<Enonce>
### Charger la cale

À l'arrivée, les caisses doivent sortir de la cale dans l'ordre où l'expédition en a besoin. La liste `besoins` de l'éditeur est rangée dans cet ordre : la tente d'abord, la radio en dernier.

1. Écrire la fonction `charger_cale(caisses)` qui renvoie une nouvelle pile contenant les caisses de la liste, rangées pour que la **première** caisse de la liste soit au **sommet**. La liste n'est pas modifiée.
2. Écrire la fonction `inventaire(cale)` qui renvoie la liste des **contenus** des caisses, du sommet vers le fond. Elle n'utilise que les méthodes de la pile et, à la fin, la cale doit être **exactement** comme au départ.

```python
>>> cale = charger_cale(besoins)
>>> inventaire(cale)
['tente', 'réchaud', 'vivres', 'radio']
>>> cale.taille()
4
```

<PostIt>

- `range(len(l) - 1, -1, -1)` : les indices de la fin vers le début
- une pile ne se lit qu'en dépilant
- une deuxième pile, la **réserve**, garde ce qu'on a sorti

</PostIt>

<Indices>
<Indice>

Pour que la première caisse soit au sommet, il faut l'empiler **en dernier** : parcourir la liste à l'envers.

</Indice>
<Indice>

`inventaire` vide la cale dans une pile `reserve` en notant chaque contenu, puis vide la réserve dans la cale. Les caisses y retrouvent leur ordre : l'ordre s'inverse deux fois.

</Indice>
</Indices>

<Correction>

```python
def charger_cale(caisses):
    cale = Pile()
    for i in range(len(caisses) - 1, -1, -1):
        cale.empiler(caisses[i])
    return cale


def inventaire(cale):
    contenus = []
    reserve = Pile()
    while not cale.est_vide():
        caisse = cale.depiler()
        contenus.append(caisse.contenu)
        reserve.empiler(caisse)
    while not reserve.est_vide():
        cale.empiler(reserve.depiler())
    return contenus


cale = charger_cale(besoins)
print(inventaire(cale), cale.taille())
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

besoins = [Caisse("tente", 35), Caisse("réchaud", 15), Caisse("vivres", 40), Caisse("radio", 10)]
```

</CodeDepart>
<Verification>

```python
class _PileFermee:
    def __init__(self):
        self._cachees = []
    def est_vide(self):
        return len(self._cachees) == 0
    def empiler(self, x):
        self._cachees.append(x)
    def depiler(self):
        return self._cachees.pop()
    def sommet(self):
        return self._cachees[-1]
    def taille(self):
        return len(self._cachees)
cs = [Caisse("tente", 35), Caisse("réchaud", 15), Caisse("vivres", 40), Caisse("radio", 10)]
cale = charger_cale(cs)
assert cale.taille() == 4, "La cale contient les 4 caisses."
assert cale.sommet() is cs[0], "La première caisse de la liste est au sommet."
assert [cale.depiler().contenu for _ in range(4)] == ["tente", "réchaud", "vivres", "radio"], "Les caisses sortent dans l'ordre de la liste."
assert [c.contenu for c in cs] == ["tente", "réchaud", "vivres", "radio"], "La liste de départ n'est pas modifiée."
assert charger_cale([]).est_vide(), "Une liste vide donne une cale vide."
f = _PileFermee()
for nom in ["radio", "vivres", "tente"]:
    f.empiler(Caisse(nom, 10))
assert inventaire(f) == ["tente", "vivres", "radio"], "inventaire : du sommet vers le fond, avec les seules méthodes de la pile."
assert f.taille() == 3 and [f.depiler().contenu for _ in range(3)] == ["tente", "vivres", "radio"], "Après l'inventaire, la cale est intacte, dans le même ordre."
assert inventaire(_PileFermee()) == [], "Une cale vide : inventaire vide."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-cale-3" label="2.3 Fouiller la cale" type="python">
<Enonce>
### Fouiller la cale

En pleine traversée, Névé a besoin des sondes, rangées au milieu de la cale. Il faut sortir les caisses du dessus, prendre les sondes, puis remettre les autres caisses **dans le même ordre**.

Écrire la fonction `extraire(cale, contenu)` :

- elle retire de la cale la première caisse, en partant du sommet, qui a ce contenu, et la renvoie ;
- les caisses qui étaient au-dessus sont remises à leur place, dans le même ordre ;
- si aucune caisse n'a ce contenu, elle renvoie `None` et la cale est intacte.

```python
>>> extraire(cale, "sondes")
sondes (20 kg)
>>> inventaire(cale)
['tente', 'vivres', 'radio']
```

<PostIt>

- `charger_cale` et `inventaire` sont dans `expedition.py`
- une pile `reserve` pour les caisses du dessus
- `None` : « rien trouvé »

</PostIt>

<Indices>
<Indice>

Dépiler tant que la cale n'est pas vide **et** que la caisse n'est pas trouvée. Une caisse qui n'est pas la bonne va dans la réserve.

</Indice>
<Indice>

Dans tous les cas, trouvée ou non, on termine en vidant la réserve dans la cale.

</Indice>
</Indices>

<Correction>

```python
def extraire(cale, contenu):
    reserve = Pile()
    trouvee = None
    while trouvee is None and not cale.est_vide():
        caisse = cale.depiler()
        if caisse.contenu == contenu:
            trouvee = caisse
        else:
            reserve.empiler(caisse)
    while not reserve.est_vide():
        cale.empiler(reserve.depiler())
    return trouvee


print(extraire(cale, "sondes"))
print(inventaire(cale))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

cale = charger_cale([Caisse("tente", 35), Caisse("vivres", 40), Caisse("sondes", 20), Caisse("radio", 10)])
```

</CodeDepart>
<Verification>

```python
class _PileFermee:
    def __init__(self):
        self._cachees = []
    def est_vide(self):
        return len(self._cachees) == 0
    def empiler(self, x):
        self._cachees.append(x)
    def depiler(self):
        return self._cachees.pop()
    def sommet(self):
        return self._cachees[-1]
    def taille(self):
        return len(self._cachees)
def _cale(*caisses):
    p = _PileFermee()
    for c in caisses:
        p.empiler(c)
    return p
def _vider(p):
    return [p.depiler().contenu for _ in range(p.taille())]
sondes = Caisse("sondes", 20)
p = _cale(Caisse("radio", 10), sondes, Caisse("vivres", 40), Caisse("tente", 35))
assert extraire(p, "sondes") is sondes, "extraire renvoie l'objet Caisse des sondes."
assert _vider(p) == ["tente", "vivres", "radio"], "Les autres caisses restent, dans le même ordre."
haut, bas = Caisse("vivres", 40), Caisse("vivres", 25)
p = _cale(bas, Caisse("radio", 10), haut, Caisse("tente", 35))
assert extraire(p, "vivres") is haut, "Deux caisses de vivres : on prend celle qui est la plus haute."
assert _vider(p) == ["tente", "radio", "vivres"], "La caisse de vivres du fond reste en place."
p = _cale(Caisse("radio", 10), Caisse("tente", 35))
assert extraire(p, "sondes") is None, "Aucune caisse de sondes : None."
assert _vider(p) == ["tente", "radio"], "Rien trouvé : la cale est intacte."
p = _cale(Caisse("tente", 35))
assert extraire(p, "tente").contenu == "tente" and p.est_vide(), "La seule caisse est extraite : la cale est vide."
assert extraire(_PileFermee(), "tente") is None, "Une cale vide : None."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-cale-4" label="2.4 Les traces dans la neige" type="python">
<Enonce>
### Les traces dans la neige

À l'escale, Grésil part en reconnaissance autour du brise-glace. Chaque pas est noté par une direction : `"N"`, `"S"`, `"E"` ou `"O"`. Pour revenir, il suffit de reprendre ses traces à l'envers : le dernier pas fait est le premier à défaire. Les traces forment une **pile**.

Grésil hésite parfois : un pas vers l'est suivi d'un pas vers l'ouest ne mène nulle part, et ces deux pas s'annulent.

1. Écrire la constante `OPPOSE`, un dictionnaire qui associe à chaque direction la direction opposée.
2. Écrire la fonction `simplifier(pas)` : `pas` est la liste des pas, dans l'ordre. Elle renvoie une pile de traces où chaque pas qui annule le pas au sommet le fait disparaître, au lieu d'être empilé.
3. Écrire la fonction `chemin_retour(traces)` qui vide la pile `traces` et renvoie la liste des directions à suivre pour revenir au navire.

```python
>>> chemin_retour(simplifier(["N", "N", "E", "O", "N", "E", "S", "N", "E"]))
['O', 'O', 'S', 'S', 'S']
```

Les pas `"E"`, `"O"` s'annulent, puis `"S"`, `"N"` : il reste `N N N E E`, et le retour défait ces cinq pas en commençant par le dernier.

<PostIt>

- `OPPOSE["N"]` doit valoir `"S"`
- une pile s'annule par le haut, comme des parenthèses : `( )` disparaît
- le dernier pas fait est au sommet

</PostIt>

<Indices>
<Indice>

Dans `simplifier` : pour chaque pas `p`, si la pile n'est pas vide et que son sommet vaut `OPPOSE[p]`, on dépile. Sinon, on empile `p`.

</Indice>
<Indice>

Dans `chemin_retour` : tant que la pile n'est pas vide, on dépile un pas et on ajoute son opposé à la liste.

</Indice>
</Indices>

<Correction>

```python
OPPOSE = {"N": "S", "S": "N", "E": "O", "O": "E"}


def simplifier(pas):
    traces = Pile()
    for p in pas:
        if not traces.est_vide() and traces.sommet() == OPPOSE[p]:
            traces.depiler()
        else:
            traces.empiler(p)
    return traces


def chemin_retour(traces):
    retour = []
    while not traces.est_vide():
        retour.append(OPPOSE[traces.depiler()])
    return retour


print(chemin_retour(simplifier(["N", "N", "E", "O", "N", "E", "S", "N", "E"])))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py
```

</CodeDepart>
<Verification>

```python
class _PileFermee:
    def __init__(self):
        self._cachees = []
    def est_vide(self):
        return len(self._cachees) == 0
    def empiler(self, x):
        self._cachees.append(x)
    def depiler(self):
        return self._cachees.pop()
    def sommet(self):
        return self._cachees[-1]
    def taille(self):
        return len(self._cachees)
def _vider(p):
    return [p.depiler() for _ in range(p.taille())]
assert OPPOSE == {"N": "S", "S": "N", "E": "O", "O": "E"}, "OPPOSE associe N et S, E et O, dans les deux sens."
t = simplifier(["N", "N", "E", "O", "N", "E", "S", "N", "E"])
assert t.taille() == 5 and _vider(t) == ["E", "E", "N", "N", "N"], "Il reste N N N E E, le dernier pas au sommet."
assert simplifier(["N", "S"]).est_vide(), "N puis S s'annulent."
assert simplifier(["E", "N", "S", "O"]).est_vide(), "E N S O : N S s'annulent, puis E O."
assert _vider(simplifier(["N", "E", "S"])) == ["S", "E", "N"], "N E S : rien ne s'annule, le E sépare N et S."
assert simplifier([]).est_vide(), "Aucun pas : pile vide."
f = _PileFermee()
for d in ["N", "N", "E"]:
    f.empiler(d)
assert chemin_retour(f) == ["O", "S", "S"], "Traces N N E : retour O, S, S."
assert f.est_vide(), "chemin_retour vide la pile."
assert chemin_retour(_PileFermee()) == [], "Aucune trace : rien à faire."
assert chemin_retour(simplifier(["N", "N", "E", "O", "N", "E", "S", "N", "E"])) == ["O", "O", "S", "S", "S"], "L'exemple de l'énoncé."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## 3. La radio et la garde <Icone nom="radio" />

*Durée conseillée : 40 min.*

Au camp, tout se fait chacun son tour : les explorateurs montent la garde l'un après l'autre, et l'opérateur radio traite les messages dans leur ordre d'arrivée. Premier arrivé, premier servi : c'est une **file**.

Le cours a montré qu'une file faite d'une liste Python défile en $O(n)$, à cause de `pop(0)`. On construit ici une file avec **deux piles**, dont toutes les opérations coûtent $O(1)$ en moyenne.

<ExerciseTabs courseId="proj_banquise_radio" courseTitle="Expédition Banquise : la radio et la garde">

<ExerciseSection id="tnsi-banquise-radio-1" label="3.1 Une file avec deux piles" type="python">
<Enonce>
### Une file avec deux piles

Une file peut se construire avec deux piles :

- on **enfile** toujours sur la pile `entree` ;
- on **défile** toujours depuis la pile `sortie` ;
- quand `sortie` est vide et qu'on veut défiler, on **bascule** : on dépile tout `entree` pour l'empiler dans `sortie`. L'ordre s'inverse, et le plus ancien élément arrive au sommet de `sortie`.

```text
enfiler A, B, C        entree : A B C      sortie : (vide)
defiler                entree : (vide)     sortie : C B A   -> A sort
enfiler D              entree : D          sortie : C B
defiler                entree : D          sortie : C       -> B sort
```

Écrire la classe `File`, avec les attributs `entree` et `sortie`, deux objets `Pile`, et les méthodes :

| Méthode | Rôle |
|---|---|
| `est_vide(self)` | renvoie `True` si la file est vide |
| `enfiler(self, x)` | place `x` en queue de file |
| `basculer(self)` | si `sortie` est vide, y fait passer tout le contenu de `entree` |
| `defiler(self)` | retire et renvoie la tête d'une file non vide |
| `premier(self)` | renvoie la tête d'une file non vide, sans la retirer |
| `taille(self)` | renvoie le nombre d'éléments |

<PostIt>

- la classe `Pile` est dans `expedition.py`
- `self.entree = Pile()` : un objet comme attribut d'un autre objet
- dans une méthode, `self.basculer()` appelle une autre méthode

</PostIt>

<Indices>
<Indice>

La file est vide quand ses **deux** piles sont vides. Sa taille est la somme des deux tailles.

</Indice>
<Indice>

`defiler` et `premier` commencent par `self.basculer()`, puis utilisent `self.sortie.depiler()` ou `self.sortie.sommet()`. Ne basculer que si `sortie` est vide : sinon, des éléments récents passeraient devant des plus anciens.

</Indice>
</Indices>

<Correction>

```python
class File:
    def __init__(self):
        self.entree = Pile()
        self.sortie = Pile()

    def est_vide(self):
        return self.entree.est_vide() and self.sortie.est_vide()

    def enfiler(self, x):
        self.entree.empiler(x)

    def basculer(self):
        if self.sortie.est_vide():
            while not self.entree.est_vide():
                self.sortie.empiler(self.entree.depiler())

    def defiler(self):
        assert not self.est_vide(), "file vide"
        self.basculer()
        return self.sortie.depiler()

    def premier(self):
        assert not self.est_vide(), "file vide"
        self.basculer()
        return self.sortie.sommet()

    def taille(self):
        return self.entree.taille() + self.sortie.taille()


f = File()
for message in ["A", "B", "C"]:
    f.enfiler(message)
print(f.defiler())
f.enfiler("D")
print(f.defiler(), f.defiler(), f.defiler(), f.est_vide())
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py
```

</CodeDepart>
<Verification>

```python
f = File()
assert f.est_vide() is True and f.taille() == 0, "Une file neuve est vide."
assert isinstance(f.entree, Pile) and isinstance(f.sortie, Pile), "Les attributs entree et sortie sont deux objets Pile."
for x in ["A", "B", "C"]:
    f.enfiler(x)
assert f.taille() == 3 and f.entree.taille() == 3 and f.sortie.est_vide(), "enfiler n'utilise que la pile entree."
assert f.premier() == "A" and f.taille() == 3, "premier() : A, sans le retirer."
assert f.entree.est_vide() and f.sortie.taille() == 3, "La bascule a fait passer A, B, C dans sortie."
assert f.defiler() == "A", "Le premier arrivé sort le premier."
f.enfiler("D")
assert f.entree.taille() == 1 and f.sortie.taille() == 2, "D attend dans entree : sortie n'était pas vide, pas de bascule."
assert f.defiler() == "B" and f.defiler() == "C", "Puis B et C."
assert f.defiler() == "D" and f.est_vide(), "D sort en dernier, et la file est vide."
g = File()
for i in range(10):
    g.enfiler(i)
    if i % 3 == 2:
        g.defiler()
assert [g.defiler() for _ in range(g.taille())] == [3, 4, 5, 6, 7, 8, 9], "Enfiler et défiler mélangés : l'ordre d'arrivée est respecté."
assert File().est_vide() and f.taille() == 0, "Chaque file a ses propres piles."
try:
    File().defiler()
    _erreur = False
except Exception:
    _erreur = True
assert _erreur, "Défiler une file vide provoque une erreur."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-radio-2" label="3.2 Le tour de garde" type="python">
<Enonce>
### Le tour de garde

La nuit, quelqu'un doit veiller sur le camp. La nuit est découpée en **quarts** et l'équipage attend son tour dans une file :

- à chaque quart, le premier de la file monte la garde, ce qui lui coûte 40 points d'énergie ;
- s'il n'est pas épuisé, il retourne au bout de la file ; s'il est épuisé, il va dormir et quitte la file ;
- si la file est vide, plus personne ne peut monter la garde : la nuit s'arrête là.

Écrire la fonction `tour_de_garde(equipe, nb_quarts)`. `equipe` est une liste d'objets `Explorateur`, dans l'ordre de passage. La fonction renvoie la liste des **noms** de ceux qui montent la garde, quart après quart.

Avec l'équipe de l'éditeur, où Grésil a déjà perdu 30 points d'énergie :

```python
>>> tour_de_garde(equipe, 10)
['Aurore', 'Frimas', 'Grésil', 'Aurore', 'Frimas', 'Grésil', 'Aurore', 'Frimas']
```

Au 6ᵉ quart, Grésil tombe à 0 et va dormir ; au 7ᵉ, c'est le tour d'Aurore, puis de Frimas au 8ᵉ. Après le 8ᵉ quart, toute l'équipe est épuisée : la nuit s'arrête avant le 10ᵉ quart.

<PostIt>

- `File` et `Explorateur` sont dans `expedition.py`
- `garde.fatiguer(40)`, `garde.est_epuise()`
- la boucle continue tant qu'il reste des quarts **et** des explorateurs dans la file

</PostIt>

<Indices>
<Indice>

Commencer par enfiler tous les explorateurs de la liste. Puis une boucle `while quart < nb_quarts and not file.est_vide():`.

</Indice>
<Indice>

Dans la boucle : défiler le garde, le fatiguer, noter son nom, le renfiler s'il n'est pas épuisé, et avancer le compteur de quarts.

</Indice>
</Indices>

<Correction>

```python
def tour_de_garde(equipe, nb_quarts):
    file = File()
    for explorateur in equipe:
        file.enfiler(explorateur)
    gardes = []
    quart = 0
    while quart < nb_quarts and not file.est_vide():
        garde = file.defiler()
        garde.fatiguer(40)
        gardes.append(garde.nom)
        if not garde.est_epuise():
            file.enfiler(garde)
        quart = quart + 1
    return gardes


print(tour_de_garde(equipe, 10))
print(equipe)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

equipe = [Explorateur("Aurore", "guide"), Explorateur("Frimas", "cartographe"), Explorateur("Grésil", "radio")]
equipe[2].fatiguer(30)
```

</CodeDepart>
<Verification>

```python
def _equipe():
    e = [Explorateur("Aurore", "guide"), Explorateur("Frimas", "cartographe"), Explorateur("Grésil", "radio")]
    e[2].fatiguer(30)
    return e
e = _equipe()
assert tour_de_garde(e, 4) == ["Aurore", "Frimas", "Grésil", "Aurore"], "4 quarts : Aurore, Frimas, Grésil, Aurore."
assert [x.energie for x in e] == [20, 60, 30], "Après 4 quarts : Aurore 20, Frimas 60, Grésil 30."
e = _equipe()
assert tour_de_garde(e, 7) == ["Aurore", "Frimas", "Grésil", "Aurore", "Frimas", "Grésil", "Aurore"], "7 quarts : Grésil s'endort au 6ᵉ, Aurore au 7ᵉ."
e = _equipe()
assert tour_de_garde(e, 10) == ["Aurore", "Frimas", "Grésil", "Aurore", "Frimas", "Grésil", "Aurore", "Frimas"], "Toute l'équipe épuisée après 8 quarts : la nuit s'arrête."
assert all(x.est_epuise() for x in e), "À la fin, les trois explorateurs sont épuisés."
assert tour_de_garde([], 5) == [], "Personne pour monter la garde : liste vide."
assert tour_de_garde(_equipe(), 0) == [], "Aucun quart : liste vide."
solo = Explorateur("Névé", "mécanicien")
assert tour_de_garde([solo], 5) == ["Névé", "Névé", "Névé"], "Seul, Névé tient trois quarts (100, 60, 20, puis 0)."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-radio-3" label="3.3 Les messages radio" type="python">
<Enonce>
### Les messages radio

Grésil, l'opératrice radio, reçoit des messages et les traite dans leur ordre d'arrivée, mais elle ne peut en traiter que `debit` par minute. Les messages en trop attendent dans une file.

`arrivees` est une liste : `arrivees[m]` est la liste des messages qui arrivent à la minute `m`. Chaque minute, en commençant à la minute 0 :

1. les messages qui arrivent à cette minute sont enfilés ;
2. Grésil traite jusqu'à `debit` messages, en les défilant.

La simulation continue après la dernière minute de `arrivees` tant que la file n'est pas vide.

Écrire la fonction `simuler_radio(arrivees, debit)` qui renvoie la liste des couples `(message, minute)` : chaque message avec la minute où il est traité, dans l'ordre de traitement.

```python
>>> simuler_radio([["météo", "position"], [], ["alerte", "relève", "ravitaillement"]], 1)
[('météo', 0), ('position', 1), ('alerte', 2), ('relève', 3), ('ravitaillement', 4)]
```

<PostIt>

- `File` est dans `expedition.py`
- `(message, minute)` : un tuple
- une boucle tant que : `minute < len(arrivees) or not file.est_vide()`

</PostIt>

<Indices>
<Indice>

Une boucle `while` sur les minutes. Au début de chaque minute, si `minute < len(arrivees)`, on enfile tous les messages de `arrivees[minute]`.

</Indice>
<Indice>

Puis une deuxième boucle traite au plus `debit` messages : elle s'arrête plus tôt si la file est vide.

</Indice>
</Indices>

<Correction>

```python
def simuler_radio(arrivees, debit):
    file = File()
    traites = []
    minute = 0
    while minute < len(arrivees) or not file.est_vide():
        if minute < len(arrivees):
            for message in arrivees[minute]:
                file.enfiler(message)
        n = 0
        while n < debit and not file.est_vide():
            traites.append((file.defiler(), minute))
            n = n + 1
        minute = minute + 1
    return traites


print(simuler_radio(journee, 1))
print(simuler_radio(journee, 2))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

journee = [["météo", "position"], [], ["alerte", "relève", "ravitaillement"]]
```

</CodeDepart>
<Verification>

```python
j = [["météo", "position"], [], ["alerte", "relève", "ravitaillement"]]
assert simuler_radio(j, 1) == [("météo", 0), ("position", 1), ("alerte", 2), ("relève", 3), ("ravitaillement", 4)], "Débit 1 : un message par minute, la file se vide à la minute 4."
assert simuler_radio(j, 2) == [("météo", 0), ("position", 0), ("alerte", 2), ("relève", 2), ("ravitaillement", 3)], "Débit 2 : deux messages par minute au plus."
assert simuler_radio(j, 5) == [("météo", 0), ("position", 0), ("alerte", 2), ("relève", 2), ("ravitaillement", 2)], "Débit 5 : chaque message est traité dès son arrivée."
assert simuler_radio([], 1) == [], "Aucune minute : aucun message."
assert simuler_radio([[], [], ["fin"]], 1) == [("fin", 2)], "Un message arrivé à la minute 2 est traité à la minute 2."
r = simuler_radio([["a", "b", "c", "d"], ["e"]], 2)
assert r == [("a", 0), ("b", 0), ("c", 1), ("d", 1), ("e", 2)], "Le message e arrive à la minute 1 mais attend derrière c et d."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## 4. La banquise <Icone nom="snowflake" />

*Durée conseillée : 50 min.*

Le brise-glace a déposé l'expédition. Le drone a photographié la banquise : c'est la carte `BANQUISE` de l'étape « Avant de partir ». Avant d'installer le camp, Frimas, la cartographe, veut savoir combien il y a de glace, et surtout comment elle se découpe en **blocs** séparés par l'eau.

Toutes les fonctions de cette étape sont **récursives** : elles s'appellent elles-mêmes. Chacune a un **cas de base**, qui répond sans nouvel appel, et des appels récursifs sur un problème plus petit.

<ExerciseTabs courseId="proj_banquise_glace" courseTitle="Expédition Banquise : la banquise">

<ExerciseSection id="tnsi-banquise-glace-1" label="4.1 Compter la glace" type="python">
<Enonce>
### Compter la glace

Sans boucle `for` ni `while`, et sans la méthode `count` :

1. Écrire la fonction récursive `glace(ligne)` qui renvoie le nombre de caractères `"#"` d'une chaîne.
2. Écrire la fonction récursive `glace_carte(carte)` qui renvoie le nombre de `"#"` d'une carte, une liste de chaînes. Elle utilise `glace` pour chaque ligne.

```python
>>> glace("##~~~~###~~~~~")
5
>>> glace_carte(BANQUISE)
46
```

<PostIt>

- `ligne[0]` : le premier caractère ; `ligne[1:]` : tout le reste
- `carte[0]` : la première ligne ; `carte[1:]` : les autres lignes
- cas de base : une chaîne vide, une liste vide

</PostIt>

<Indices>
<Indice>

Une chaîne vide ne contient aucun `"#"` : `glace("")` vaut 0. Sinon, le nombre de `"#"` de la ligne est celui du premier caractère (0 ou 1) plus celui du reste.

</Indice>
<Indice>

Pour `glace_carte` : une carte sans ligne contient 0 `"#"`. Sinon, `glace(carte[0]) + glace_carte(carte[1:])`.

</Indice>
</Indices>

<Correction>

```python
def glace(ligne):
    if ligne == "":
        return 0
    if ligne[0] == "#":
        return 1 + glace(ligne[1:])
    return glace(ligne[1:])


def glace_carte(carte):
    if len(carte) == 0:
        return 0
    return glace(carte[0]) + glace_carte(carte[1:])


print(glace(BANQUISE[0]), glace_carte(BANQUISE))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

BANQUISE = [
    "##~~~~###~~~~~",
    "###~~####~~##~",
    "~##~~~~##~~###",
    "~~~~##~~~~~~#~",
    "~###~#~~###~~~",
    "~#~~~~~~#~#~##",
    "~#####~~###~##",
    "~~~~~~~~~~~~~~",
]
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _sans_boucle(nom):
    f = _fonction(nom)
    return f is not None and not any(isinstance(n, (ast.For, ast.While, ast.comprehension)) or getattr(n, "attr", None) == "count" for n in ast.walk(f))
assert glace("") == 0, "Une ligne vide ne contient pas de glace."
assert glace("~~~") == 0 and glace("#") == 1, "glace('~~~') vaut 0, glace('#') vaut 1."
assert glace("##~~~~###~~~~~") == 5, "La première ligne de la banquise : 5."
assert glace("#~#~#~#") == 4, "glace('#~#~#~#') vaut 4."
assert glace_carte([]) == 0, "Une carte vide : 0."
assert glace_carte(["#~", "~#", "##"]) == 4, "Une petite carte : 4."
assert glace_carte(["##~~~~###~~~~~", "###~~####~~##~", "~##~~~~##~~###", "~~~~##~~~~~~#~", "~###~#~~###~~~", "~#~~~~~~#~#~##", "~#####~~###~##", "~~~~~~~~~~~~~~"]) == 46, "La banquise compte 46 cases de glace."
assert _recursive("glace") and _sans_boucle("glace"), "glace est récursive, sans boucle ni count."
assert _recursive("glace_carte") and _sans_boucle("glace_carte"), "glace_carte est récursive, sans boucle ni count."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-glace-2" label="4.2 Mesurer un bloc" type="python">
<Enonce>
### Mesurer un bloc

Un **bloc** de glace est un ensemble de cases `"#"` qui se touchent par un côté : on peut aller de l'une à l'autre en marchant vers le nord, le sud, l'est ou l'ouest, sans traverser l'eau. Deux cases qui se touchent seulement par un coin ne sont pas dans le même bloc.

Frimas mesure un bloc ainsi : elle se place sur une case de glace, y plante un **fanion** `"x"`, puis mesure de la même manière à partir des quatre cases voisines. Le fanion évite de compter deux fois la même case, et de faire des allers-retours sans fin entre deux cases voisines.

Pour planter les fanions, la carte doit être modifiable : c'est ici une **liste de listes** de caractères, et la case de la ligne `l`, colonne `c` est `carte[l][c]`.

#### Les quatre voisines d'une case

Les voisines de la case `(l, c)` sont les quatre cases qui la touchent par un côté : au **nord**, au **sud**, à l'**ouest** et à l'**est**. Les lignes sont numérotées de haut en bas et les colonnes de gauche à droite :

```text
                 nord
              (l - 1, c)

  ouest         (l, c)          est
(l, c - 1)                  (l, c + 1)

                 sud
              (l + 1, c)
```

| Voisine | Où est-elle ? | Sa position | Son caractère dans la carte |
|---|---|---|---|
| nord | sur la ligne du dessus, même colonne | `(l - 1, c)` | `carte[l - 1][c]` |
| sud | sur la ligne du dessous, même colonne | `(l + 1, c)` | `carte[l + 1][c]` |
| ouest | sur la même ligne, colonne de gauche | `(l, c - 1)` | `carte[l][c - 1]` |
| est | sur la même ligne, colonne de droite | `(l, c + 1)` | `carte[l][c + 1]` |

Par exemple, dans la banquise, la case `(2, 2)` est de la glace. Sa voisine nord `carte[1][2]` est de la glace, sa voisine sud `carte[3][2]` de l'eau, sa voisine ouest `carte[2][1]` de la glace et sa voisine est `carte[2][3]` de l'eau.

**Attention au bord de la carte.** La case `(0, 0)` n'a pas de voisine au nord : sa position serait `(-1, 0)`. Or Python accepte `carte[-1]`, qui désigne la **dernière** ligne ! Sans erreur ni avertissement, on lirait une case à l'autre bout de la carte. Il faut donc toujours vérifier qu'une position est dans la carte, avec `0 <= l < len(carte)` et `0 <= c < len(carte[0])`, **avant** de lire `carte[l][c]`.

#### La fonction

Écrire la fonction récursive `mesurer(carte, l, c)` qui renvoie le nombre de cases du bloc qui contient la case `(l, c)` :

- si `(l, c)` est hors de la carte, ou si la case n'est pas `"#"`, elle renvoie 0 ;
- sinon, elle remplace la case par `"x"` et renvoie 1, plus la mesure à partir de chacune des quatre cases voisines.

```python
>>> carte = [list(ligne) for ligne in BANQUISE]
>>> mesurer(carte, 0, 0)
7
>>> "".join(carte[0])
'xx~~~~###~~~~~'
```

<PostIt>

- `list("#~#")` donne `['#', '~', '#']`
- les voisines de `(l, c)` : `(l - 1, c)`, `(l + 1, c)`, `(l, c - 1)`, `(l, c + 1)`
- `len(carte)` lignes, `len(carte[0])` colonnes

</PostIt>

<Indices>
<Indice>

Le cas de base regroupe les deux cas où l'on renvoie 0 : `l < 0 or l >= len(carte) or c < 0 or c >= len(carte[0])`, puis `carte[l][c] != "#"`. Tester d'abord les bornes : `carte[l][c]` provoquerait une erreur hors de la carte.

</Indice>
<Indice>

Planter le fanion **avant** les appels récursifs : la case voisine, en mesurant à son tour, retombera sur ce `"x"` et renverra 0 au lieu de revenir.

</Indice>
</Indices>

<Correction>

```python
def mesurer(carte, l, c):
    if l < 0 or l >= len(carte) or c < 0 or c >= len(carte[0]):
        return 0
    if carte[l][c] != "#":
        return 0
    carte[l][c] = "x"
    return 1 + mesurer(carte, l - 1, c) + mesurer(carte, l + 1, c) + mesurer(carte, l, c - 1) + mesurer(carte, l, c + 1)


carte = [list(ligne) for ligne in BANQUISE]
print(mesurer(carte, 0, 0), mesurer(carte, 6, 3))
for ligne in carte:
    print("".join(ligne))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

BANQUISE = [
    "##~~~~###~~~~~",
    "###~~####~~##~",
    "~##~~~~##~~###",
    "~~~~##~~~~~~#~",
    "~###~#~~###~~~",
    "~#~~~~~~#~#~##",
    "~#####~~###~##",
    "~~~~~~~~~~~~~~",
]
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
B = ["##~~~~###~~~~~", "###~~####~~##~", "~##~~~~##~~###", "~~~~##~~~~~~#~", "~###~#~~###~~~", "~#~~~~~~#~#~##", "~#####~~###~##", "~~~~~~~~~~~~~~"]
g = [list(x) for x in B]
assert mesurer(g, 0, 0) == 7, "Le bloc en haut à gauche compte 7 cases."
assert "".join(g[0]) == "xx~~~~###~~~~~" and "".join(g[2]) == "~xx~~~~##~~###", "Les 7 cases du bloc portent un fanion x, et seulement elles."
assert mesurer(g, 0, 0) == 0, "Un bloc déjà mesuré : les fanions donnent 0."
assert mesurer(g, 0, 6) == 9, "Le bloc qui commence en (0, 6) compte 9 cases."
assert mesurer(g, 6, 3) == 9, "Le bloc du bas à gauche compte 9 cases."
assert mesurer(g, 2, 12) == 6, "Le bloc de droite qui contient (2, 12) compte 6 cases."
assert mesurer(g, 0, 3) == 0, "Une case d'eau : 0."
assert mesurer(g, -1, 0) == 0 and mesurer(g, 0, 14) == 0 and mesurer(g, 8, 0) == 0, "Hors de la carte : 0, sans erreur."
coins = [list("#~"), list("~#")]
assert mesurer(coins, 0, 0) == 1, "Deux cases qui se touchent par un coin ne sont pas dans le même bloc."
plein = [list("###"), list("###"), list("###")]
assert mesurer(plein, 1, 1) == 9 and all(x == "x" for ligne in plein for x in ligne), "Un carré plein de 3 sur 3 : 9 cases, toutes marquées."
assert _recursive("mesurer"), "mesurer est récursive."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-glace-3" label="4.3 Les blocs de la banquise" type="python">
<Enonce>
### Les blocs de la banquise

Écrire la fonction `blocs(lignes)` qui reçoit une carte sous forme de **liste de chaînes** et renvoie la liste des tailles de tous ses blocs de glace. Les blocs sont rangés dans l'ordre où l'on rencontre leur première case en lisant la carte ligne par ligne, de gauche à droite.

La fonction travaille sur une copie en liste de listes : la carte reçue n'est pas modifiée. Elle parcourt toutes les cases ; chaque fois qu'elle trouve un `"#"`, c'est un bloc pas encore mesuré : elle le mesure, ce qui plante des fanions sur tout le bloc.

```python
>>> blocs(BANQUISE)
[7, 9, 6, 3, 9, 8, 4]
```

La banquise compte donc 7 blocs, et le camp s'installera sur l'un des deux plus grands, de 9 cases.

<PostIt>

- `mesurer` est dans `expedition.py`
- `[list(ligne) for ligne in lignes]` : une copie modifiable
- `len(blocs(BANQUISE))` : le nombre de blocs

</PostIt>

<Indices>
<Indice>

Deux boucles imbriquées, `for l in range(len(carte))` et `for c in range(len(carte[l]))`.

</Indice>
<Indice>

Quand `carte[l][c] == "#"`, ajouter `mesurer(carte, l, c)` à la liste des tailles. Les cases déjà mesurées valent `"x"` : elles ne relancent pas une nouvelle mesure.

</Indice>
</Indices>

<Correction>

```python
def blocs(lignes):
    carte = [list(ligne) for ligne in lignes]
    tailles = []
    for l in range(len(carte)):
        for c in range(len(carte[l])):
            if carte[l][c] == "#":
                tailles.append(mesurer(carte, l, c))
    return tailles


t = blocs(BANQUISE)
print(len(t), "blocs :", t, "- le plus grand :", max(t))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

BANQUISE = [
    "##~~~~###~~~~~",
    "###~~####~~##~",
    "~##~~~~##~~###",
    "~~~~##~~~~~~#~",
    "~###~#~~###~~~",
    "~#~~~~~~#~#~##",
    "~#####~~###~##",
    "~~~~~~~~~~~~~~",
]
```

</CodeDepart>
<Verification>

```python
B = ["##~~~~###~~~~~", "###~~####~~##~", "~##~~~~##~~###", "~~~~##~~~~~~#~", "~###~#~~###~~~", "~#~~~~~~#~#~##", "~#####~~###~##", "~~~~~~~~~~~~~~"]
copie = list(B)
assert blocs(B) == [7, 9, 6, 3, 9, 8, 4], "La banquise : 7 blocs de 7, 9, 6, 3, 9, 8 et 4 cases."
assert B == copie, "La carte reçue n'est pas modifiée."
assert blocs(["~~~", "~~~"]) == [], "Que de l'eau : aucun bloc."
assert blocs(["###", "###"]) == [6], "Que de la glace : un seul bloc."
assert blocs(["#~#", "~#~", "#~#"]) == [1, 1, 1, 1, 1], "Des cases qui se touchent par les coins : 5 blocs d'une case."
assert blocs(["#~~#", "#~~#", "####"]) == [8], "Un U : un seul bloc de 8 cases."
assert blocs([]) == [], "Une carte vide : aucun bloc."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-glace-4" label="4.4 Déménager le camp" type="python">
<Enonce>
### Déménager le camp

Une fissure traverse le bloc du camp : il faut déménager les caisses empilées sur la plaque A vers la plaque C, en passant si besoin par la plaque B. Les caisses sont repérées par leur poids, et la glace impose trois règles :

- on ne déplace qu'**une caisse à la fois** ;
- on ne prend que la caisse du **dessus** d'une plaque ;
- on ne pose **jamais** une caisse sur une caisse plus légère : elle l'écraserait.

Chaque plaque est une `Pile` de poids, des entiers. Au départ, la plaque A porte les caisses de la plus lourde, au fond, à la plus légère, au sommet. Dans l'éditeur, `a` porte 5 caisses de 50, 40, 30, 20 et 10 kg ; `b` et `c` sont vides. Un **déplacement** consiste à dépiler une caisse d'une plaque pour l'empiler sur une autre : `c.empiler(a.depiler())` déplace la caisse du dessus de A vers C.

#### Avec une, puis deux caisses

**Une caisse** : un seul déplacement, de A vers C.

**Deux caisses** (20 kg au fond, 10 kg dessus) : la caisse de 20 kg ne peut pas aller sur C tant que la caisse de 10 kg est sur elle. On range donc d'abord la petite sur la plaque B, qui sert de **relais**. Les plaques sont notées du fond vers le sommet :

| Déplacement | A | B | C |
|---|---|---|---|
| départ | 20, 10 | | |
| 10 kg de A vers B | 20 | 10 | |
| 20 kg de A vers C | | 10 | 20 |
| 10 kg de B vers C | | | 20, 10 |

Il faut 3 déplacements.

#### Avec trois caisses

Trois caisses de 30, 20 et 10 kg. La caisse de 30 kg doit aller sur C, mais deux caisses sont posées sur elle. Il faut les mettre de côté sur B, ce qui revient à **déménager deux caisses** de A vers B : c'est le problème précédent, avec C comme relais.

| Phase | Déplacement | A | B | C |
|---|---|---|---|---|
| | départ | 30, 20, 10 | | |
| 1. les 2 caisses du dessus de A vers B (relais : C) | 10 kg de A vers C | 30, 20 | | 10 |
| | 20 kg de A vers B | 30 | 20 | 10 |
| | 10 kg de C vers B | 30 | 20, 10 | |
| 2. la plus lourde de A vers C | 30 kg de A vers C | | 20, 10 | 30 |
| 3. les 2 caisses de B vers C (relais : A) | 10 kg de B vers A | 10 | 20 | 30 |
| | 20 kg de B vers C | 10 | | 30, 20 |
| | 10 kg de A vers C | | | 30, 20, 10 |

Les phases 1 et 3 sont toutes les deux un déménagement de **deux** caisses, déjà résolu plus haut, mais pas entre les mêmes plaques. En tout : 3 + 1 + 3 = 7 déplacements.

#### L'idée récursive

Pour déplacer `n` caisses de la plaque `depart` vers la plaque `arrivee`, en s'aidant de la plaque `relais` :

1. on déplace les `n - 1` caisses du dessus de `depart` vers `relais`, en se servant de `arrivee` comme relais ;
2. on déplace la plus lourde, restée seule sur `depart`, vers `arrivee` : c'est un seul déplacement ;
3. on déplace les `n - 1` caisses de `relais` vers `arrivee`, en se servant de `depart` comme relais.

Les phases 1 et 3 sont le **même problème avec une caisse de moins** : ce sont les appels récursifs. On n'a pas besoin de savoir comment ils s'y prennent. Il suffit de leur faire confiance, comme on a fait confiance au déménagement de deux caisses dans le tableau précédent. À chaque phase, les trois plaques **changent de rôle** :

| Phase | Plaque de départ | Plaque d'arrivée | Plaque relais | Nombre de caisses |
|---|---|---|---|---|
| 1 | `depart` | `relais` | `arrivee` | `n - 1` |
| 2 | `depart` | `arrivee` | — | 1 |
| 3 | `relais` | `arrivee` | `depart` | `n - 1` |

Quand il n'y a aucune caisse à déplacer (`n == 0`), il n'y a rien à faire : c'est le cas de base.

Le nombre de déplacements s'obtient de la même manière : celui de la phase 1, plus 1, plus celui de la phase 3. Avec 0, 1, 2, 3 caisses, on trouve 0, 1, 3, 7 déplacements ; avec 5 caisses, 31.

#### La fonction

Écrire la fonction récursive `demenager(n, depart, arrivee, relais)` qui déplace les `n` caisses du dessus de `depart` vers `arrivee`, en respectant les règles, et renvoie le **nombre de déplacements** effectués. `depart`, `arrivee` et `relais` sont des objets `Pile`.

L'appel `demenager(5, a, c, b)` du programme déplace les 5 caisses de A vers C en se servant de B : il renvoie 31, et à la fin `c` porte les caisses de 50 kg au fond à 10 kg au sommet.

<PostIt>

- `arrivee.empiler(depart.depiler())` : un déplacement
- cas de base : `n == 0`, rien à déplacer
- le nombre de déplacements : celui de l'étape 1, plus 1, plus celui de l'étape 3

</PostIt>

<Indices>
<Indice>

Si `n == 0`, renvoyer 0. Sinon, `avant = demenager(n - 1, depart, relais, arrivee)`.

</Indice>
<Indice>

Après le déplacement de la plus lourde : `apres = demenager(n - 1, relais, arrivee, depart)`, puis renvoyer `avant + 1 + apres`.

</Indice>
</Indices>

<Correction>

```python
def demenager(n, depart, arrivee, relais):
    if n == 0:
        return 0
    avant = demenager(n - 1, depart, relais, arrivee)
    arrivee.empiler(depart.depiler())
    apres = demenager(n - 1, relais, arrivee, depart)
    return avant + 1 + apres


print(demenager(5, a, c, b), "déplacements")
print(a.taille(), b.taille(), c.taille())
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

a = Pile()
for poids in [50, 40, 30, 20, 10]:
    a.empiler(poids)
b = Pile()
c = Pile()
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
_fautes = []
_mouvements = [0]
class _Plaque:
    def __init__(self, poids=()):
        self._c = list(poids)
    def est_vide(self):
        return len(self._c) == 0
    def empiler(self, x):
        if self._c and self._c[-1] < x:
            _fautes.append((x, self._c[-1]))
        _mouvements[0] += 1
        self._c.append(x)
    def depiler(self):
        return self._c.pop()
    def sommet(self):
        return self._c[-1]
    def taille(self):
        return len(self._c)
def _essai(n):
    del _fautes[:]
    _mouvements[0] = 0
    a, b, c = _Plaque(range(10 * n, 0, -10)), _Plaque(), _Plaque()
    r = demenager(n, a, c, b)
    return r, a._c, b._c, c._c
r, a_, b_, c_ = _essai(1)
assert r == 1 and c_ == [10] and a_ == [], "Une caisse : un déplacement, de A vers C."
r, a_, b_, c_ = _essai(3)
assert c_ == [30, 20, 10] and a_ == [] and b_ == [], "Trois caisses : toutes sur C, la plus lourde au fond."
assert _fautes == [], "Aucune caisse n'est posée sur une plus légère."
assert r == 7 and _mouvements[0] == 7, "Trois caisses : 7 déplacements, et la fonction renvoie bien 7."
r, a_, b_, c_ = _essai(5)
assert r == 31 and c_ == [50, 40, 30, 20, 10] and _fautes == [], "Cinq caisses : 31 déplacements, sans faute."
r, a_, b_, c_ = _essai(8)
assert r == 255 and _mouvements[0] == 255 and _fautes == [] and len(c_) == 8, "Huit caisses : 255 déplacements."
assert _essai(0)[0] == 0, "Aucune caisse : aucun déplacement."
grosse = _Plaque([100, 30, 20, 10])
c2, b2 = _Plaque(), _Plaque()
del _fautes[:]
assert demenager(3, grosse, c2, b2) == 7 and grosse._c == [100] and c2._c == [30, 20, 10] and _fautes == [], "Seules les n caisses du dessus bougent."
assert _recursive("demenager"), "demenager est récursive."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## 5. Le grand départ <Icone nom="flag" />

*Durée conseillée : 35 min.*

Le camp est installé, et la balise scientifique attend de l'autre côté de la banquise. Entre les deux, des chenaux d'eau libre et des impasses. Voici la carte de la traversée, avec le camp `C` en haut à gauche et la balise `B` en bas à droite :

```python
TRAVERSEE = [
    "C###~~~~~~~~",
    "~~#~~####~~~",
    "~###~#~~#~~~",
    "~#~~##~~###~",
    "~####~~~~~#~",
    "~~~~~~~~~~#B",
]
```

Pour trouver un chemin, on reprend l'idée des fanions de l'étape 4, avec une pile qui garde la trace du chemin suivi. Quand une direction mène dans une impasse, on **revient sur ses pas** : on dépile.

<ExerciseTabs courseId="proj_banquise_depart" courseTitle="Expédition Banquise : le grand départ">

<ExerciseSection id="tnsi-banquise-depart-1" label="5.1 Explorer la banquise" type="python">
<Enonce>
### Explorer la banquise

Écrire la fonction récursive `explorer(carte, l, c, traces)`. `carte` est une liste de listes de caractères, `traces` une pile de positions `(l, c)`. La fonction renvoie `True` si l'on peut atteindre la balise depuis la case `(l, c)`, `False` sinon :

- hors de la carte : `False` ;
- sur la balise `"B"` : on empile la position et on renvoie `True` ;
- sur une case qui n'est ni `"#"` ni `"C"` (de l'eau, ou un fanion `"x"` déjà planté) : `False` ;
- sinon, on plante un fanion `"x"`, on empile la position, puis on essaie les quatre directions de `DIRECTIONS`, dans l'ordre. Dès qu'un appel récursif renvoie `True`, on renvoie `True`. Si aucune direction ne marche, c'est une impasse : on **dépile** la position et on renvoie `False`.

À la fin, si la balise est atteinte, la pile contient le chemin : le camp au fond, la balise au sommet. Si elle ne l'est pas, la pile est vide.

```python
>>> carte = [list(ligne) for ligne in TRAVERSEE]
>>> traces = Pile()
>>> explorer(carte, 0, 0, traces)
True
>>> traces.taille()
25
```

<PostIt>

- `DIRECTIONS` : nord, est, sud, ouest, sous forme de décalages `(dl, dc)`
- `for dl, dc in DIRECTIONS:` puis `explorer(carte, l + dl, c + dc, traces)`
- un `return True` dans la boucle arrête tout dès que la balise est trouvée

</PostIt>

<Indices>
<Indice>

Les trois premiers cas sont des cas de base. Tester d'abord les bornes de la carte, puis la balise, puis `carte[l][c] != "#" and carte[l][c] != "C"`.

</Indice>
<Indice>

Après la boucle `for`, on sait qu'aucune direction n'a mené à la balise : `traces.depiler()`, puis `return False`. Le fanion reste planté : inutile de repasser par une impasse.

</Indice>
</Indices>

<Correction>

```python
def explorer(carte, l, c, traces):
    if l < 0 or l >= len(carte) or c < 0 or c >= len(carte[0]):
        return False
    if carte[l][c] == "B":
        traces.empiler((l, c))
        return True
    if carte[l][c] != "#" and carte[l][c] != "C":
        return False
    carte[l][c] = "x"
    traces.empiler((l, c))
    for dl, dc in DIRECTIONS:
        if explorer(carte, l + dl, c + dc, traces):
            return True
    traces.depiler()
    return False


carte = [list(ligne) for ligne in TRAVERSEE]
traces = Pile()
print(explorer(carte, 0, 0, traces), traces.taille())
for ligne in carte:
    print("".join(ligne))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

DIRECTIONS = [(-1, 0), (0, 1), (1, 0), (0, -1)]  # nord, est, sud, ouest

TRAVERSEE = [
    "C###~~~~~~~~",
    "~~#~~####~~~",
    "~###~#~~#~~~",
    "~#~~##~~###~",
    "~####~~~~~#~",
    "~~~~~~~~~~#B",
]
```

</CodeDepart>
<Verification>

```python
import ast
def _fonction(nom):
    for noeud in ast.walk(ast.parse(PROGRAMME)):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom:
            return noeud
def _recursive(nom):
    f = _fonction(nom)
    return f is not None and any(isinstance(n, ast.Call) and getattr(n.func, "id", None) == nom for n in ast.walk(f))
def _chemin(p):
    pos = [p.depiler() for _ in range(p.taille())]
    pos.reverse()
    return pos
def _valide(lignes, chemin):
    if not chemin or lignes[chemin[0][0]][chemin[0][1]] != "C" or lignes[chemin[-1][0]][chemin[-1][1]] != "B":
        return False
    if len(set(chemin)) != len(chemin):
        return False
    for (l1, c1), (l2, c2) in zip(chemin, chemin[1:]):
        if abs(l1 - l2) + abs(c1 - c2) != 1:
            return False
    return all(lignes[l][c] == "#" for l, c in chemin[1:-1])
T = ["C###~~~~~~~~", "~~#~~####~~~", "~###~#~~#~~~", "~#~~##~~###~", "~####~~~~~#~", "~~~~~~~~~~#B"]
g = [list(x) for x in T]
p = Pile()
assert explorer(g, 0, 0, p) is True, "La balise est atteignable depuis le camp."
ch = _chemin(p)
assert _valide(T, ch), "La pile contient un chemin valide : du camp à la balise, case voisine après case voisine, sur la glace."
assert len(ch) == 25, "Le chemin de la traversée passe par 25 cases, impasses retirées."
assert (0, 3) not in ch and (2, 3) not in ch, "Les impasses (0, 3) et (2, 3) ont été dépilées."
petite = ["C##", "#~~", "##B"]
p = Pile()
assert explorer([list(x) for x in petite], 0, 0, p) is True and _chemin(p) == [(0, 0), (1, 0), (2, 0), (2, 1), (2, 2)], "Une impasse vers l'est, puis le bon chemin par le sud."
coupee = ["C#~", "##~", "~~B"]
p = Pile()
assert explorer([list(x) for x in coupee], 0, 0, p) is False and p.est_vide(), "Balise inaccessible : False, et la pile est vide."
p = Pile()
assert explorer([list("CB")], 0, 0, p) is True and _chemin(p) == [(0, 0), (0, 1)], "Balise juste à côté du camp."
assert _recursive("explorer"), "explorer est récursive."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-depart-2" label="5.2 La feuille de route" type="python">
<Enonce>
### La feuille de route

Il reste à donner à l'équipage une feuille de route lisible.

1. Écrire la fonction `trajet(lignes)` qui reçoit une carte sous forme de liste de chaînes. Elle cherche la case du camp `"C"`, lance `explorer` depuis cette case sur une copie modifiable de la carte, puis renvoie le chemin sous forme de **liste** de positions, du camp à la balise. Si la balise est inaccessible, elle renvoie `None`.
2. Écrire la fonction `feuille_de_route(chemin)` qui transforme une liste de positions en liste de directions : `"N"`, `"S"`, `"E"` ou `"O"`, un pas par direction.

```python
>>> feuille_de_route([(0, 0), (0, 1), (1, 1), (1, 0)])
['E', 'S', 'O']
>>> feuille_de_route(trajet(TRAVERSEE))[:6]
['E', 'E', 'S', 'S', 'O', 'S']
```

<PostIt>

- `explorer`, `Pile` et `DIRECTIONS` sont dans `expedition.py`
- la pile se vide du sommet (la balise) vers le fond (le camp) : il faut retourner la liste
- `liste.reverse()` retourne une liste sur place

</PostIt>

<Indices>
<Indice>

Pour trouver le camp : deux boucles sur `l` et `c`, et on garde la position où `lignes[l][c] == "C"`.

</Indice>
<Indice>

Pour `feuille_de_route`, comparer chaque position avec la suivante : si la ligne augmente de 1, c'est `"S"` ; si elle diminue, `"N"` ; si la colonne augmente, `"E"` ; sinon `"O"`.

</Indice>
</Indices>

<Correction>

```python
def trajet(lignes):
    camp = None
    for l in range(len(lignes)):
        for c in range(len(lignes[l])):
            if lignes[l][c] == "C":
                camp = (l, c)
    carte = [list(ligne) for ligne in lignes]
    traces = Pile()
    if camp is None or not explorer(carte, camp[0], camp[1], traces):
        return None
    chemin = []
    while not traces.est_vide():
        chemin.append(traces.depiler())
    chemin.reverse()
    return chemin


def feuille_de_route(chemin):
    directions = []
    for i in range(len(chemin) - 1):
        l1, c1 = chemin[i]
        l2, c2 = chemin[i + 1]
        if l2 == l1 + 1:
            directions.append("S")
        elif l2 == l1 - 1:
            directions.append("N")
        elif c2 == c1 + 1:
            directions.append("E")
        else:
            directions.append("O")
    return directions


route = feuille_de_route(trajet(TRAVERSEE))
print(len(route), "pas :", " ".join(route))
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

TRAVERSEE = [
    "C###~~~~~~~~",
    "~~#~~####~~~",
    "~###~#~~#~~~",
    "~#~~##~~###~",
    "~####~~~~~#~",
    "~~~~~~~~~~#B",
]
```

</CodeDepart>
<Verification>

```python
T = ["C###~~~~~~~~", "~~#~~####~~~", "~###~#~~#~~~", "~#~~##~~###~", "~####~~~~~#~", "~~~~~~~~~~#B"]
copie = list(T)
ch = trajet(T)
assert isinstance(ch, list) and len(ch) == 25, "trajet renvoie une liste de 25 positions."
assert ch[0] == (0, 0) and ch[-1] == (5, 11), "Le chemin va du camp (0, 0) à la balise (5, 11)."
assert ch[:5] == [(0, 0), (0, 1), (0, 2), (1, 2), (2, 2)], "Le chemin commence par le camp et suit l'ordre nord, est, sud, ouest."
assert T == copie, "La carte reçue n'est pas modifiée."
assert trajet(["~#C", "~##", "B~~"]) is None, "Balise inaccessible : None."
assert trajet(["~~~", "#C#", "~B~"]) == [(1, 1), (2, 1)], "Le camp n'est pas toujours en haut à gauche."
assert feuille_de_route([(0, 0), (0, 1), (1, 1), (1, 0)]) == ["E", "S", "O"], "Est, sud, ouest."
assert feuille_de_route([(3, 3), (2, 3), (2, 2)]) == ["N", "O"], "Nord, ouest."
assert feuille_de_route([(0, 0)]) == [], "Une seule position : aucun pas."
route = feuille_de_route(ch)
assert len(route) == 24 and route[:6] == ["E", "E", "S", "S", "O", "S"] and route[-1] == "E", "La traversée : 24 pas, de E E S S O S… jusqu'au dernier pas vers l'est."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>

## Pour aller plus loin <Icone nom="rocket" />

Ces deux exercices sont pour qui a terminé les cinq étapes.

Le chemin trouvé par `explorer` n'est pas toujours le plus court : la fonction suit la première direction qui marche, quitte à faire un grand détour. Sur la carte `LAGUNE`, elle part vers l'est et fait le tour de la lagune en 15 pas, alors que 5 pas vers le sud suffisaient.

```python
LAGUNE = [
    "C#######",
    "#~~~~~~#",
    "#~~~~~~#",
    "##B#####",
]
```

Pour trouver le trajet le plus court, on avance par **vagues** : d'abord toutes les cases à 1 pas du camp, puis toutes celles à 2 pas, et ainsi de suite. La première vague qui touche la balise donne la distance. Les cases en attente d'être visitées forment une **file** : les plus proches du camp passent en premier.

<ExerciseTabs courseId="proj_banquise_bonus" courseTitle="Expédition Banquise : pour aller plus loin">

<ExerciseSection id="tnsi-banquise-bonus-1" label="6.1 Dessiner le trajet" type="python">
<Enonce>
### Dessiner le trajet

Écrire la fonction `dessiner(lignes, chemin)` qui renvoie une nouvelle carte, liste de chaînes, où chaque case du chemin est remplacée par `"*"`, sauf le camp `"C"` et la balise `"B"` qui restent visibles. La carte reçue n'est pas modifiée.

```python
>>> for ligne in dessiner(LAGUNE, trajet(LAGUNE)):
...     print(ligne)
C*******
#~~~~~~*
#~~~~~~*
##B*****
```

<PostIt>

- `trajet` est dans `expedition.py`
- `"".join(liste)` : une chaîne à partir d'une liste de caractères

</PostIt>

<Correction>

```python
def dessiner(lignes, chemin):
    carte = [list(ligne) for ligne in lignes]
    for l, c in chemin:
        if carte[l][c] == "#":
            carte[l][c] = "*"
    return ["".join(ligne) for ligne in carte]


for ligne in dessiner(LAGUNE, trajet(LAGUNE)):
    print(ligne)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

LAGUNE = [
    "C#######",
    "#~~~~~~#",
    "#~~~~~~#",
    "##B#####",
]
```

</CodeDepart>
<Verification>

```python
L = ["C#######", "#~~~~~~#", "#~~~~~~#", "##B#####"]
copie = list(L)
d = dessiner(L, [(0, 0), (1, 0), (2, 0), (3, 0), (3, 1), (3, 2)])
assert d == ["C#######", "*~~~~~~#", "*~~~~~~#", "**B#####"], "Le chemin par le sud : des * de (1, 0) à (3, 1)."
assert L == copie, "La carte reçue n'est pas modifiée."
assert dessiner(["CB"], [(0, 0), (0, 1)]) == ["CB"], "Le camp et la balise restent visibles."
assert dessiner(L, []) == L, "Un chemin vide ne change rien."
assert all(isinstance(x, str) for x in d), "La carte renvoyée est une liste de chaînes."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="tnsi-banquise-bonus-2" label="6.2 Le trajet le plus court" type="python">
<Enonce>
### Le trajet le plus court

Écrire la fonction `distance(lignes)` qui renvoie le nombre minimal de pas pour aller du camp à la balise, ou `-1` si la balise est inaccessible. Elle n'est **pas** récursive : elle utilise une `File`.

1. Trouver le camp. Planter un fanion sur sa case (sur une copie modifiable de la carte) et enfiler le couple `((l, c), 0)` : la position du camp et sa distance, 0.
2. Tant que la file n'est pas vide : défiler une position et sa distance `d`. Pour chacune des quatre cases voisines, dans la carte :
   - si c'est la balise, renvoyer `d + 1` ;
   - si c'est de la glace `"#"`, y planter un fanion et l'enfiler avec la distance `d + 1`.
3. Si la file se vide sans trouver la balise, renvoyer `-1`.

```python
>>> distance(LAGUNE)
5
>>> distance(TRAVERSEE)
24
```

Comme la file fait passer les cases dans l'ordre de leur distance, la première fois qu'on touche la balise, c'est par le plus court chemin.

<PostIt>

- `File` et `DIRECTIONS` sont dans `expedition.py`
- `(pos, d) = file.defiler()` puis `l, c = pos`
- le fanion se plante au moment où l'on **enfile** : une case n'entre qu'une fois dans la file

</PostIt>

<Indices>
<Indice>

Pour une voisine `(nl, nc) = (l + dl, c + dc)`, vérifier d'abord qu'elle est dans la carte : `0 <= nl < len(carte) and 0 <= nc < len(carte[0])`.

</Indice>
</Indices>

<Correction>

```python
def distance(lignes):
    carte = [list(ligne) for ligne in lignes]
    file = File()
    for l in range(len(carte)):
        for c in range(len(carte[l])):
            if carte[l][c] == "C":
                carte[l][c] = "x"
                file.enfiler(((l, c), 0))
    while not file.est_vide():
        (l, c), d = file.defiler()
        for dl, dc in DIRECTIONS:
            nl, nc = l + dl, c + dc
            if 0 <= nl < len(carte) and 0 <= nc < len(carte[0]):
                if carte[nl][nc] == "B":
                    return d + 1
                if carte[nl][nc] == "#":
                    carte[nl][nc] = "x"
                    file.enfiler(((nl, nc), d + 1))
    return -1


print(distance(LAGUNE), "pas au lieu de", len(trajet(LAGUNE)) - 1)
```

</Correction>
</Enonce>
<CodeDepart>

```python
from expedition import *  # tes classes déjà réussies : voir l'onglet expedition.py

LAGUNE = [
    "C#######",
    "#~~~~~~#",
    "#~~~~~~#",
    "##B#####",
]
```

</CodeDepart>
<Verification>

```python
L = ["C#######", "#~~~~~~#", "#~~~~~~#", "##B#####"]
T = ["C###~~~~~~~~", "~~#~~####~~~", "~###~#~~#~~~", "~#~~##~~###~", "~####~~~~~#~", "~~~~~~~~~~#B"]
copie = list(L)
assert distance(L) == 5, "La lagune : 5 pas par le sud, pas 15 par l'est."
assert L == copie, "La carte reçue n'est pas modifiée."
assert distance(T) == 24, "La traversée : 24 pas."
assert distance(["CB"]) == 1, "Balise voisine du camp : 1 pas."
assert distance(["C#~", "##~", "~~B"]) == -1, "Balise inaccessible : -1."
assert distance(["#####", "#~~~#", "C~B~#", "#~#~#", "###~~"]) == 6, "Une carte avec deux détours : 6 pas au plus court."
```

</Verification>
</ExerciseSection>

</ExerciseTabs>
