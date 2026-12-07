"""
FoxMon : les règles du jeu.

Coller ici les fonctions écrites dans les parties 1 à 6 et dans la partie « La carte »,
à la place de chaque `pass`. Le numéro de l'exercice est indiqué au-dessus de chaque fonction.
Les fonctions marquées (jeu) sont utilisées par le moteur pygame : elles sont indispensables.
"""
import csv
import random



# Exercice 1.2 (jeu)
def charger_foxdex(nom_fichier):
    pass


# Exercice 1.3 (jeu)
def chercher_foxmon(foxdex, nom):
    pass


# Exercice 1.4
def foxmons_du_type(foxdex, type_cherche):
    pass


# Exercice 1.5
def compter_par_type(foxdex):
    pass


# Exercice 1.6
def meilleur(foxdex, stat):
    pass


# Exercice 1.7
def moyenne(foxdex, stat):
    pass


# Exercice 1.7
def legendaires(foxdex):
    pass


# Exercice 1.8
def chaine_evolution(foxdex, nom):
    pass


# Exercice 1.9
def afficher_fiche(fiche):
    pass


# Exercice 2.1 (jeu)
def charger_attaques(nom_fichier):
    pass


# Exercice 2.2
def attaques_du_type(attaques, type_cherche):
    pass


# Exercice 2.2
def plus_puissante(attaques):
    pass


# Exercice 2.3 (jeu)
def charger_types(nom_fichier):
    pass


# Exercice 2.4 (jeu)
def efficacite(table, type_attaque, type_defenseur):
    pass


# Exercice 2.5
def faiblesses(table, type_defenseur):
    pass


# Exercice 2.5
def immunites(table, type_defenseur):
    pass


# Exercice 2.6 (jeu)
def calculer_degats(attaquant, defenseur, nom_attaque, attaques, table):
    pass


# Exercice 2.7 (jeu)
def message_efficacite(multiplicateur):
    pass


# Exercice 3.1 (jeu)
def stat_au_niveau(base, niveau):
    pass


# Exercice 3.1 (jeu)
def pv_au_niveau(base, niveau):
    pass


# Exercice 3.2 (jeu)
def creer_foxmon(foxdex, nom, niveau):
    pass


# Exercice 3.5 (jeu)
def est_ko(foxmon):
    pass


# Exercice 3.3
def attaquer(attaquant, defenseur, nom_attaque, attaques, table):
    pass


# Exercice 3.4 (jeu)
def choisir_attaque_ordi(foxmon):
    pass


# Exercice 3.4
def choisir_attaque_joueur(foxmon):
    pass


# Exercice 3.5 (jeu)
def premier_a_jouer(f1, f2):
    pass


# Exercice 3.6
def duel(f1, f2, attaques, table):
    pass


# Exercice 4.1 (jeu)
def xp_gagnee(vaincu):
    pass


# Exercice 4.1 (jeu)
def xp_necessaire(niveau):
    pass


# Exercice 4.2 (jeu)
def mettre_a_jour_stats(foxmon, foxdex):
    pass


# Exercice 4.3 (jeu)
def gagner_xp(foxmon, quantite, foxdex):
    pass


# Exercice 4.4 (jeu)
def peut_evoluer(foxmon, foxdex):
    pass


# Exercice 4.4 (jeu)
def evoluer(foxmon, foxdex):
    pass


# Exercice 5.1 (jeu)
def creer_joueur(nom):
    pass


# Exercice 5.1 (jeu)
def ajouter_foxmon(joueur, foxmon):
    pass


# Exercice 5.2 (jeu)
def premier_valide(equipe):
    pass


# Exercice 5.2 (jeu)
def soigner_equipe(equipe):
    pass


# Exercice 5.3 (jeu)
def proba_capture(sauvage, foxdex):
    pass


# Exercice 5.3
def tenter_capture(joueur, sauvage, foxdex):
    pass


# Exercice 5.4 (jeu)
def tirer_sauvage(foxdex, habitat, niveau_min, niveau_max):
    pass


# Exercice 5.5
def combat_sauvage(joueur, sauvage, attaques, table, foxdex):
    pass


# Exercice 6.1 (jeu)
def sauvegarder_equipe(joueur, nom_fichier):
    pass


# Exercice 6.2 (jeu)
def charger_equipe(nom_fichier, foxdex):
    pass


# Exercice 7.3 : donné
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


# Exercice 7.4 (jeu) : à compléter
DIRECTIONS = {}


# Exercice 7.1 (jeu)
def charger_carte(nom_fichier):
    pass


# Exercice 7.2 (jeu)
def trouver(carte, symbole):
    pass


# Exercice 7.3 (jeu)
def case_libre(carte, ligne, colonne):
    pass


# Exercice 7.4 (jeu)
def deplacer(position, direction, carte):
    pass


# Exercice 7.5 (jeu)
def rencontre(carte, position, proba):
    pass


# Exercice 7.6
def index_noms(foxdex):
    pass


# Exercice 7.6 (jeu)
def chemin_sprite(numero):
    pass
