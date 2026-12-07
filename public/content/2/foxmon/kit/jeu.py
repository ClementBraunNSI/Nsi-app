"""
FoxMon : le moteur du jeu avec pygame.

Écrire ce fichier étape par étape, en suivant la partie « Pour aller plus loin » du projet.
Sur l'ordinateur, le lancer depuis le dossier foxmon_kit, pour que donnees/ et images/ soient trouvés.

La boucle de jeu est dans la fonction async main() : à chaque image, await asyncio.sleep(1 / 30)
rend la main 30 fois par seconde. Ainsi le même programme tourne sur l'ordinateur et dans la page du site.
"""
import asyncio
import os
import random

import pygame

from foxmon_regles import *

TAILLE = 40                      # côté d'une case en pixels
LARGEUR, HAUTEUR = 24 * TAILLE, 15 * TAILLE + 60

# Couleur de l'étiquette de chaque type, pour l'écran de combat.
COULEURS_TYPES = {"Normal": (168, 167, 122), "Feu": (238, 129, 48), "Eau": (99, 144, 240),
                  "Plante": (122, 199, 76), "Électrik": (247, 208, 44), "Glace": (150, 217, 214),
                  "Combat": (194, 46, 40), "Poison": (163, 62, 161), "Sol": (226, 191, 101),
                  "Vol": (169, 143, 243), "Psy": (249, 85, 135), "Insecte": (166, 185, 26),
                  "Roche": (182, 161, 54), "Spectre": (115, 87, 151), "Dragon": (111, 53, 252),
                  "Ténèbres": (112, 87, 70), "Acier": (183, 183, 206), "Fée": (214, 133, 173)}


async def main():
    # Étape 1 : la fenêtre et la boucle de jeu
    # Étape 2 : dessiner la carte (dictionnaires SOL et DECOR)
    # Étape 3 : le renard se déplace
    # Étape 4 : rencontres dans les hautes herbes et centre de soin
    # Étape 5 : l'écran de combat
    # Étape 6 : premier FoxMon, sanctuaires, défaite, sauvegarde
    pass


asyncio.run(main())
