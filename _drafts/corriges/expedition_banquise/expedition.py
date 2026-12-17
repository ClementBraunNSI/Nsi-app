"""
Expédition Banquise : corrigé complet (Terminale NSI).

Toutes les classes et fonctions du projet, dans l'ordre des exercices.
Lancer `python3 expedition.py` affiche ce que chaque exercice doit produire.
"""

# ======================================================================
# Données
# ======================================================================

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

TRAVERSEE = [
    "C###~~~~~~~~",
    "~~#~~####~~~",
    "~###~#~~#~~~",
    "~#~~##~~###~",
    "~####~~~~~#~",
    "~~~~~~~~~~#B",
]

LAGUNE = [
    "C#######",
    "#~~~~~~#",
    "#~~~~~~#",
    "##B#####",
]

DIRECTIONS = [(-1, 0), (0, 1), (1, 0), (0, -1)]  # nord, est, sud, ouest


# ======================================================================
# 1. L'équipage (POO)
# ======================================================================

# ---------- 1.1 Les explorateurs ----------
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


# ---------- 1.2 Caisses et traîneaux ----------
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


# ---------- 1.3 Répartir le chargement ----------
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


# ======================================================================
# 2. La cale du brise-glace (Pile)
# ======================================================================

# ---------- 2.1 La classe Pile ----------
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


# ---------- 2.2 Charger la cale ----------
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


# ---------- 2.3 Fouiller la cale ----------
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


# ---------- 2.4 Les traces dans la neige ----------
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


# ======================================================================
# 3. La radio et la garde (File)
# ======================================================================

# ---------- 3.1 Une file avec deux piles ----------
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


# ---------- 3.2 Le tour de garde ----------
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


# ---------- 3.3 Les messages radio ----------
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


# ======================================================================
# 4. La banquise (récursivité)
# ======================================================================

# ---------- 4.1 Compter la glace ----------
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


# ---------- 4.2 Mesurer un bloc ----------
def mesurer(carte, l, c):
    if l < 0 or l >= len(carte) or c < 0 or c >= len(carte[0]):
        return 0
    if carte[l][c] != "#":
        return 0
    carte[l][c] = "x"
    return 1 + mesurer(carte, l - 1, c) + mesurer(carte, l + 1, c) + mesurer(carte, l, c - 1) + mesurer(carte, l, c + 1)


# ---------- 4.3 Les blocs de la banquise ----------
def blocs(lignes):
    carte = [list(ligne) for ligne in lignes]
    tailles = []
    for l in range(len(carte)):
        for c in range(len(carte[l])):
            if carte[l][c] == "#":
                tailles.append(mesurer(carte, l, c))
    return tailles


# ---------- 4.4 Déménager le camp ----------
def demenager(n, depart, arrivee, relais):
    if n == 0:
        return 0
    avant = demenager(n - 1, depart, relais, arrivee)
    arrivee.empiler(depart.depiler())
    apres = demenager(n - 1, relais, arrivee, depart)
    return avant + 1 + apres


# ======================================================================
# 5. Le grand départ
# ======================================================================

# ---------- 5.1 Explorer la banquise ----------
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


# ---------- 5.2 La feuille de route ----------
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


# ======================================================================
# Pour aller plus loin
# ======================================================================

# ---------- 6.1 Dessiner le trajet ----------
def dessiner(lignes, chemin):
    carte = [list(ligne) for ligne in lignes]
    for l, c in chemin:
        if carte[l][c] == "#":
            carte[l][c] = "*"
    return ["".join(ligne) for ligne in carte]


# ---------- 6.2 Le trajet le plus court ----------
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


# ======================================================================
# Démonstration : ce que chaque exercice affiche
# ======================================================================

if __name__ == "__main__":
    print("--- 1.1")
    aurore = Explorateur("Aurore", "guide")
    aurore.fatiguer(45)
    print(aurore)                                   # Aurore (guide, 55)

    print("--- 1.2")
    comete = Traineau("Comète", 100)
    print(comete.charger(Caisse("vivres", 60)), comete.charger(Caisse("tente", 50)), comete.charge())

    print("--- 1.3")
    chargement = [Caisse("tente", 35), Caisse("vivres", 40), Caisse("réchaud", 15), Caisse("carottier", 50),
                  Caisse("radio", 10), Caisse("combustible", 45), Caisse("sondes", 20)]
    traineaux = [Traineau("Comète", 100), Traineau("Étoile", 80)]
    print("Reste à quai :", repartir(chargement, traineaux))
    for t in traineaux:
        print(t.nom, t.caisses, t.charge(), "kg")

    print("--- 2.2")
    cale = charger_cale([Caisse("tente", 35), Caisse("réchaud", 15), Caisse("vivres", 40), Caisse("radio", 10)])
    print(inventaire(cale), cale.taille())

    print("--- 2.3")
    cale = charger_cale([Caisse("tente", 35), Caisse("vivres", 40), Caisse("sondes", 20), Caisse("radio", 10)])
    print(extraire(cale, "sondes"), inventaire(cale))

    print("--- 2.4")
    print(chemin_retour(simplifier(["N", "N", "E", "O", "N", "E", "S", "N", "E"])))

    print("--- 3.1")
    f = File()
    for m in ["A", "B", "C"]:
        f.enfiler(m)
    print(f.defiler())
    f.enfiler("D")
    print(f.defiler(), f.defiler(), f.defiler(), f.est_vide())

    print("--- 3.2")
    equipe = [Explorateur("Aurore", "guide"), Explorateur("Frimas", "cartographe"), Explorateur("Grésil", "radio")]
    equipe[2].fatiguer(30)
    print(tour_de_garde(equipe, 10))
    print(equipe)

    print("--- 3.3")
    journee = [["météo", "position"], [], ["alerte", "relève", "ravitaillement"]]
    print(simuler_radio(journee, 1))
    print(simuler_radio(journee, 2))

    print("--- 4.1")
    print(glace(BANQUISE[0]), glace_carte(BANQUISE))

    print("--- 4.2")
    carte = [list(ligne) for ligne in BANQUISE]
    print(mesurer(carte, 0, 0), mesurer(carte, 6, 3))
    for ligne in carte:
        print("".join(ligne))

    print("--- 4.3")
    t = blocs(BANQUISE)
    print(len(t), "blocs :", t, "- le plus grand :", max(t))

    print("--- 4.4")
    a, b, c = Pile(), Pile(), Pile()
    for poids in [50, 40, 30, 20, 10]:
        a.empiler(poids)
    print(demenager(5, a, c, b), "déplacements", c.elements)

    print("--- 5.1")
    carte = [list(ligne) for ligne in TRAVERSEE]
    traces = Pile()
    print(explorer(carte, 0, 0, traces), traces.taille())
    for ligne in carte:
        print("".join(ligne))

    print("--- 5.2")
    route = feuille_de_route(trajet(TRAVERSEE))
    print(len(route), "pas :", " ".join(route))

    print("--- 6.1")
    for ligne in dessiner(LAGUNE, trajet(LAGUNE)):
        print(ligne)

    print("--- 6.2")
    print(distance(LAGUNE), "pas au lieu de", len(trajet(LAGUNE)) - 1)
