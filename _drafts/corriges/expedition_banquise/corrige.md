# Expédition Banquise : corrigé enseignant

TP projet de Terminale NSI, 4 heures au maximum. Il reprend la **POO**, les **piles et files** et la **récursivité**.

- Page élève : `content/3/projet_expedition_banquise.md`
- Corrigé exécutable : `expedition.py`, dans ce dossier. `python3 expedition.py` affiche la sortie attendue de chaque exercice.

Ce dossier n'est pas affiché par le site, qui ne rend que `content/`. En revanche, **le dépôt GitHub est public** : une fois commité, ce fichier y est lisible. Les corrections figurent de toute façon déjà dans la page élève (blocs `<Correction>`, retirés par le site mais présents dans le dépôt).

---

## Vue d'ensemble

| Étape | Exercices | Notion | Durée | Points de vigilance |
|---|---|---|---|---|
| Avant de partir | lecture | — | 10 min | faire lire la partie sur la bibliothèque |
| 1. L'équipage | 1.1 à 1.3 | classes, attributs, méthodes, objets dans des listes | 35 min | `self`, bornes avec `min`/`max`, `break` |
| 2. La cale | 2.1 à 2.4 | Pile, uniquement par son interface | 40 min | pile de réserve, ordre inversé deux fois |
| 3. Radio et garde | 3.1 à 3.3 | File faite de deux piles, simulations | 40 min | ne basculer que si `sortie` est vide |
| 4. La banquise | 4.1 à 4.4 | récursivité : chaînes, grille, Hanoï | 50 min | cas de base, fanion avant les appels |
| 5. Le grand départ | 5.1 et 5.2 | retour en arrière avec une pile | 35 min | dépiler en cas d'impasse |
| Pour aller plus loin | 6.1 et 6.2 | parcours en largeur avec une file | bonus | fanion au moment d'enfiler |

Le cœur du TP dure environ 3 h 20. Il reste donc une marge pour les élèves plus lents.

### Ce qui est « déguisé »

Le mot « graphe » n'apparaît jamais dans la page élève. Si vous voulez faire le lien en fin de séance :

| Dans le TP | En réalité |
|---|---|
| la carte : cases de glace voisines | un graphe dont les sommets sont les cases et les arêtes relient les voisines |
| 4.2 `mesurer` (fanions) | un parcours en profondeur récursif |
| 4.3 `blocs` | le calcul des composantes connexes |
| 5.1 `explorer` | un parcours en profondeur avec retour en arrière, le chemin gardé dans une pile |
| 6.2 `distance` (« par vagues ») | un parcours en largeur : plus court chemin dans un graphe non pondéré |
| 4.4 `demenager` | les tours de Hanoï |
| 3.1 la file à deux piles | l'implémentation classique d'une file avec deux piles, en $O(1)$ amorti |

### La bibliothèque `expedition.py`

- Chaque exercice réussi ajoute ses classes et fonctions à la bibliothèque. Les exercices suivants commencent par `from expedition import *`.
- **Un exercice non validé** est remplacé par une fonction qui lève `NotImplementedError` avec le nom de l'exercice à refaire. Si un élève voit « … n'est pas encore dans ta bibliothèque : réussir d'abord l'exercice … », il a sauté un exercice : il faut le renvoyer en arrière.
- La bibliothèque contient **le code de l'élève** : une `Pile` mal écrite en 2.1 mais validée de justesse peut faire échouer des exercices plus loin. En cas d'erreur bizarre aux étapes 3 à 5, regarder l'onglet `expedition.py`.
- Les constantes en MAJUSCULES (`BANQUISE`, `TRAVERSEE`, `DIRECTIONS`, `OPPOSE`) passent aussi dans la bibliothèque.

---

## Avant de partir (10 min)

Rien à coder. Vérifier que les élèves ont compris trois choses :

1. **`carte[l][c]`** : la ligne d'abord, puis la colonne. Le nord diminue `l`, l'est augmente `c`.
2. **Les exercices se font dans l'ordre**, à cause de la bibliothèque.
3. **Une chaîne ne se modifie pas** : `"abc"[0] = "x"` est une erreur. C'est pour cela qu'aux étapes 4 et 5 la carte est convertie en liste de listes avec `[list(ligne) for ligne in lignes]`.

---

## 1. L'équipage (35 min)

### 1.1 Les explorateurs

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
```

**À faire dire :** `energie` n'est pas un paramètre du constructeur. Tous les explorateurs commencent à 100.

**Erreurs fréquentes :**
- `energie = 100` sans `self.` : la variable reste locale au constructeur, et on obtient `AttributeError: 'Explorateur' object has no attribute 'energie'`.
- Oublier `self` dans les paramètres d'une méthode (`def fatiguer(n):`), ce qui donne « takes 1 positional argument but 2 were given ».
- `__repr__` qui **affiche** au lieu de **renvoyer** (`print(...)` dans la méthode) : on obtient `TypeError: __repr__ returned non-string`.
- Concaténer un entier : `", " + self.energie` donne une `TypeError`. Il faut `str(...)`. Une f-string est acceptée aussi.
- `if self.energie - n < 0: self.energie = 0 else: ...` est correct, mais `max(0, …)` est plus court.

**Coup de pouce :** « Que vaut `max(0, -25)` ? Et `max(0, 55)` ? »

### 1.2 Caisses et traîneaux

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
```

**À faire dire :** un objet (`Traineau`) contient une liste d'autres objets (`Caisse`). Dans `charge`, `caisse.poids` lit l'attribut d'un **autre** objet.

**Erreurs fréquentes :**
- La liste partagée : écrire `def __init__(self, nom, charge_max, caisses=[])`. Tous les traîneaux partagent alors **la même** liste, et un test le détecte. C'est l'occasion de rappeler le piège des valeurs par défaut mutables.
- Ajouter la caisse **avant** de tester, puis oublier de la retirer.
- `>=` au lieu de `>` : on refuse alors une charge exactement égale au maximum, et le test « jusqu'à 100 kg exactement » échoue.
- `self.charge` sans parenthèses : on additionne une méthode, ce qui donne une `TypeError`.

### 1.3 Répartir le chargement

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
```

Sortie attendue : `Reste à quai : [combustible (45 kg)]`, Comète à 100 kg et Étoile à 70 kg.

**Erreur fréquente : l'oubli du `break`.** `charger` **modifie** le traîneau. Sans `break`, la caisse est chargée sur **chaque** traîneau qui peut la prendre, donc plusieurs fois. C'est l'erreur la plus intéressante de l'étape : une méthode qui renvoie un booléen **et** a un effet. À faire expliquer.

**Variante acceptée :** une fonction auxiliaire qui fait `return True` dès qu'un traîneau accepte la caisse, ou une boucle `while i < len(traineaux) and not traineaux[i].charger(caisse)`.

**Pour les rapides :** c'est un algorithme glouton. Il n'est pas optimal : en triant les caisses par poids décroissant, le combustible trouve-t-il une place ? Réponse : non, 215 kg ne tiennent pas dans 180 kg, mais d'autres jeux de données donnent des écarts.

---

## 2. La cale du brise-glace (40 min)

**Règle de l'étape :** une pile ne se manipule **que par ses méthodes**. Les tests le contrôlent : ils passent une pile de test (`_PileFermee`) qui n'a **pas** d'attribut `elements`. Un élève qui écrit `cale.elements[...]` obtient `AttributeError: '_PileFermee' object has no attribute 'elements'`. C'est volontaire, et c'est le moment de reparler de **type abstrait** et d'**interface**.

### 2.1 La classe Pile

C'est le code du cours, recopié ou réécrit (5 min). Voir `expedition.py`.

**Erreur fréquente :** `pop(0)` ou `insert(0, x)`. Cela fonctionne, mais le sommet se retrouve au début de la liste, en $O(n)$. À signaler sans bloquer.

### 2.2 Charger la cale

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
```

**À faire dire :** pour que la première caisse sorte en premier, il faut l'empiler **en dernier**. Dans `inventaire`, l'ordre s'inverse deux fois (cale → réserve → cale) : la cale revient intacte.

**Erreurs fréquentes :**
- `caisses.reverse()` : cela marche, mais **modifie la liste reçue**. Un test le refuse. Solutions : `for c in reversed(caisses)`, `caisses[::-1]` ou la boucle sur les indices.
- Oublier de remettre les caisses : `inventaire` est juste, mais la cale est vide après.
- Ajouter la `Caisse` au lieu de `caisse.contenu`.
- Remettre les caisses avec une boucle `for c in contenus`. On recrée alors des objets, ou on remet des chaînes à la place des caisses.

### 2.3 Fouiller la cale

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
```

**Erreurs fréquentes :**
- Ne pas s'arrêter à la première caisse trouvée. Avec deux caisses de vivres, les deux disparaissent, ou c'est celle du fond qui est renvoyée.
- Faire un `return caisse` **dans** la boucle : les caisses de la réserve ne sont jamais remises.
- Un test dépile la cale vide quand la caisse est absente : il faut tester `cale.est_vide()` dans la condition de boucle.

**Coup de pouce :** « Mime la scène avec trois trousses empilées. Où poses-tu celles du dessus ? »

### 2.4 Les traces dans la neige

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
```

Exemple : `["N","N","E","O","N","E","S","N","E"]` donne `['O', 'O', 'S', 'S', 'S']`.

**À faire dire :** c'est exactement l'algorithme du **parenthésage** vu en cours. N et S jouent le rôle de `(` et `)`. Un pas ne s'annule qu'avec celui **du sommet** : `N E S` ne se simplifie pas.

**Erreurs fréquentes :**
- Tester `traces.sommet()` sans vérifier `est_vide()` d'abord : erreur « pile vide » au premier pas.
- Simplifier « globalement » en comptant les N et les S. C'est faux, car l'ordre compte.
- `chemin_retour` qui renvoie les directions sans les inverser.

---

## 3. La radio et la garde (40 min)

### 3.1 Une file avec deux piles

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
```

**À faire dire :** pourquoi ne basculer **que si `sortie` est vide** ? Sinon, D (arrivé après B et C) passerait au-dessus d'eux dans `sortie` et sortirait avant eux. Les tests vérifient précisément ce cas : D doit attendre dans `entree`.

**Complexité (à faire chercher) :** chaque élément est empilé deux fois et dépilé deux fois au plus, donc le coût est en $O(1)$ **en moyenne** (amorti), même si une bascule isolée coûte $O(n)$.

**Erreurs fréquentes :**
- Basculer à chaque `defiler`, même quand `sortie` n'est pas vide.
- Rebasculer `sortie` vers `entree` après chaque défilement. Cela fonctionne, mais en $O(n)$ à chaque opération.
- `est_vide` qui ne teste qu'une des deux piles.
- `self.entree = []` : une liste et non une `Pile`. Un test vérifie `isinstance(f.entree, Pile)`.

**Coup de pouce :** dessiner au tableau le schéma de l'énoncé avec deux colonnes.

### 3.2 Le tour de garde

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
```

Trace pour l'équipe de l'énoncé (Grésil part à 70) :

| Quart | Garde | Énergie après | File après |
|---|---|---|---|
| 1 | Aurore | 60 | Frimas, Grésil, Aurore |
| 2 | Frimas | 60 | Grésil, Aurore, Frimas |
| 3 | Grésil | 30 | Aurore, Frimas, Grésil |
| 4 | Aurore | 20 | Frimas, Grésil, Aurore |
| 5 | Frimas | 20 | Grésil, Aurore, Frimas |
| 6 | Grésil | 0, va dormir | Aurore, Frimas |
| 7 | Aurore | 0, va dormir | Frimas |
| 8 | Frimas | 0, va dormir | (vide) : fin de la nuit |

**À faire dire :** c'est le **tourniquet** (*round robin*) de l'ordonnancement des processus, vu dans le chapitre sur les systèmes d'exploitation.

**Erreurs fréquentes :**
- `for quart in range(nb_quarts)` sans tester la file vide : erreur « file vide » au 9ᵉ quart.
- Renvoyer les objets au lieu des noms.
- Renfiler le garde **avant** de le fatiguer ou de tester s'il est épuisé.

### 3.3 Les messages radio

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
```

**Erreurs fréquentes :**
- `for minute in range(len(arrivees))` : la simulation s'arrête trop tôt : avec un débit de 1, la relève et le ravitaillement ne sont jamais traités. C'est le piège principal. Faire remarquer que des messages peuvent rester dans la file après la dernière arrivée.
- `arrivees[minute]` sans tester `minute < len(arrivees)` : `IndexError` après la dernière minute.
- Traiter **avant** d'enfiler les arrivées de la minute : les messages sont alors traités une minute trop tard.

**Pour les rapides :** calculer le temps d'attente maximal d'un message, ou la taille maximale de la file au cours de la journée.

---

## 4. La banquise (50 min)

Les tests vérifient par analyse du code (module `ast`) que les fonctions demandées **s'appellent elles-mêmes**. En 4.1, ils vérifient aussi l'absence de `for`, `while`, de compréhension et de `count`.

### 4.1 Compter la glace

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
```

Résultats : 5 pour la première ligne, 46 pour toute la banquise.

**Erreurs fréquentes :**
- Pas de cas de base : `RecursionError`, ou `IndexError` sur `ligne[0]` avec une chaîne vide.
- `glace(ligne[1:])` calculé mais pas renvoyé : la fonction renvoie `None`, puis `TypeError: unsupported operand type(s) for +: 'int' and 'NoneType'`.
- Une boucle à l'intérieur : refusée par les tests.

**Variante acceptée :** `return (ligne[0] == "#") + glace(ligne[1:])`, puisque `True` vaut 1.

### 4.2 Mesurer un bloc

```python
def mesurer(carte, l, c):
    if l < 0 or l >= len(carte) or c < 0 or c >= len(carte[0]):
        return 0
    if carte[l][c] != "#":
        return 0
    carte[l][c] = "x"
    return 1 + mesurer(carte, l - 1, c) + mesurer(carte, l + 1, c) + mesurer(carte, l, c - 1) + mesurer(carte, l, c + 1)
```

`mesurer(carte, 0, 0)` vaut 7, puis `mesurer(carte, 6, 3)` vaut 9.

**C'est l'exercice clé du TP.** Points à faire verbaliser :
1. **L'ordre des tests de base :** les bornes d'abord. `carte[-1][0]` ne provoque pas d'erreur en Python (indice négatif) mais lit la dernière ligne : un élève qui teste la case avant les bornes obtient des blocs faux sans aucun message d'erreur.
2. **Le fanion avant les appels :** sans lui, deux cases voisines s'appellent l'une l'autre sans fin (`RecursionError`).
3. **Pas de diagonale :** quatre appels, pas huit.

**Erreurs fréquentes :**
- Planter le fanion **après** les appels récursifs : `RecursionError`.
- `carte[l][c] == "~"` comme cas de base : les cases `"x"` sont alors recomptées, ce qui boucle sans fin.
- Passer `BANQUISE` (une liste de chaînes) au lieu de la copie en listes : `TypeError: 'str' object does not support item assignment`.

**Coup de pouce :** sur papier, une carte 2×2 pleine. Faire dérouler les appels à la main avec les fanions.

### 4.3 Les blocs de la banquise

```python
def blocs(lignes):
    carte = [list(ligne) for ligne in lignes]
    tailles = []
    for l in range(len(carte)):
        for c in range(len(carte[l])):
            if carte[l][c] == "#":
                tailles.append(mesurer(carte, l, c))
    return tailles
```

Résultat : `[7, 9, 6, 3, 9, 8, 4]`, soit 7 blocs, dont deux de 9 cases.

**Erreurs fréquentes :**
- Appeler `mesurer` sur toutes les cases et ajouter toutes les tailles, ce qui donne des 0 dans la liste. Il faut ne garder que les tailles non nulles, ou tester `"#"` avant l'appel.
- Copier avec `list(lignes)` : la copie est superficielle et contient encore des chaînes, donc impossible à modifier.

### 4.4 Déménager le camp (Hanoï)

```python
def demenager(n, depart, arrivee, relais):
    if n == 0:
        return 0
    avant = demenager(n - 1, depart, relais, arrivee)
    arrivee.empiler(depart.depiler())
    apres = demenager(n - 1, relais, arrivee, depart)
    return avant + 1 + apres
```

Pour 5 caisses, on obtient 31 déplacements. En général, $2^n - 1$.

**À faire dire :** on ne « voit » pas la suite des déplacements. On fait **confiance** à l'appel récursif pour déplacer `n - 1` caisses, et c'est tout l'intérêt de la récursivité. Les tests surveillent chaque `empiler` et refusent toute caisse posée sur une plus légère.

**Erreurs fréquentes :**
- Mélanger l'ordre des arguments dans les appels récursifs. Les tests signalent alors une faute de règle ou des caisses restées sur B. Le mieux est de faire relire les trois étapes de l'énoncé et de souligner le rôle de chaque plaque.
- Renvoyer `2 ** n - 1` sans déplacer les caisses : refusé, car les caisses doivent arriver sur C.
- Cas de base `n == 1` sans traiter `n == 0` : `demenager(0, ...)` ne s'arrête jamais.

**Pour les rapides :** démontrer par récurrence que le nombre de coups vaut $2^n - 1$, avec la relation $u_n = 2u_{n-1} + 1$.

---

## 5. Le grand départ (35 min)

### 5.1 Explorer la banquise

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
```

Sur `TRAVERSEE`, la fonction renvoie `True` et le chemin compte 25 cases. Carte obtenue : les fanions marquent aussi les deux impasses, (0, 3) et (2, 3), visitées puis abandonnées.

```text
xxxx~~~~~~~~
~~x~~xxxx~~~
~xxx~x~~x~~~
~x~~xx~~xxx~
~xxxx~~~~~x~
~~~~~~~~~~xB
```

**À faire dire :** c'est `mesurer` (4.2) plus une pile. On **empile** en entrant dans une case, on **dépile** en ressortant d'une impasse. La pile contient donc toujours le chemin entre le camp et la case courante. Faire le lien avec la **pile d'appels** : la pile `traces` suit exactement les appels en cours.

**Erreurs fréquentes :**
- Oublier `traces.depiler()` avant `return False`. La fonction trouve la balise, mais le chemin contient les impasses. Le test « case voisine après case voisine » échoue, et le message cite les impasses (0, 3) et (2, 3).
- `explorer(...)` appelé dans la boucle sans tester son résultat : la recherche continue après avoir trouvé la balise.
- `return explorer(...)` dans la boucle : seule la première direction est essayée.
- Oublier `"C"` dans le test : la fonction renvoie `False` dès la case de départ.
- Marquer la balise d'un fanion, puis ne plus la reconnaître.

**Coup de pouce :** reprendre la correction de `mesurer` et demander « qu'est-ce qui change ? ». Trois choses : la balise, la pile, et l'arrêt dès que c'est trouvé.

### 5.2 La feuille de route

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
```

Feuille de route de la traversée, en 24 pas : `E E S S O S S E E E N E N N E E E S S E E S S E`.

**Erreurs fréquentes :**
- Oublier `reverse()` : le chemin va de la balise au camp.
- Écrire `chemin = chemin.reverse()` : `reverse` renvoie `None`. C'est un grand classique.
- Confondre lignes et colonnes, et donc N/S avec E/O.
- `range(len(chemin))` au lieu de `len(chemin) - 1` : `IndexError` sur `chemin[i + 1]`.

---

## Pour aller plus loin (bonus)

### 6.1 Dessiner le trajet

```python
def dessiner(lignes, chemin):
    carte = [list(ligne) for ligne in lignes]
    for l, c in chemin:
        if carte[l][c] == "#":
            carte[l][c] = "*"
    return ["".join(ligne) for ligne in carte]
```

### 6.2 Le trajet le plus court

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
```

Sur `LAGUNE`, `distance` donne 5 pas, alors que `explorer` en trouve 15 en partant vers l'est.

**À faire dire :**
- **Pile ou file :** avec une pile, on obtient un parcours en profondeur, qui trouve **un** chemin. Avec une file, un parcours en largeur, qui trouve **le plus court**. Remplacer `File` par `Pile` dans `distance` et observer le résultat est une bonne expérience.
- **Pourquoi planter le fanion à l'enfilage et non au défilement :** sinon, une case peut entrer plusieurs fois dans la file. Le résultat reste juste, mais le travail est inutile.

**Pour aller encore plus loin (oral) :** c'est le moment de lever le déguisement. La carte est un graphe, et ces deux fonctions sont les parcours en profondeur et en largeur du programme.

---

## Évaluation possible

Chaque exercice validé apparaît dans le suivi. Une grille simple :

| Niveau | Étapes validées |
|---|---|
| Insuffisant | étape 1 incomplète |
| Fragile | étapes 1 et 2 |
| Satisfaisant | étapes 1 à 3, et 4.1 à 4.3 |
| Très bien | étapes 1 à 5 |
| Excellent | étapes 1 à 5 et au moins un bonus |

Questions orales rapides en fin de séance, ou au début de la suivante :
1. Pourquoi `inventaire` utilise-t-elle une deuxième pile ?
2. Dans la file à deux piles, pourquoi ne bascule-t-on que si `sortie` est vide ?
3. Que se passe-t-il si on retire le fanion dans `mesurer` ?
4. Combien de déplacements pour 10 caisses à Hanoï ? (1023)
5. Pourquoi `explorer` ne trouve-t-elle pas forcément le chemin le plus court ?
