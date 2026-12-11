"""Images des applications de bureau de la suite (« La tanière du code », Plume, Pelage, Terrier, Goupil), dessinées avec les renards
du site (public/images).

- Windows (NSIS) : panneau des pages d'accueil et de fin, image du bandeau des autres pages, en BMP 24 bits
  et en quatre tailles (affichage à 100, 125, 150 et 200 %). L'installateur prend la plus proche de la taille
  réelle à l'écran (installer/taniere.nsh). La bande du panneau prend la couleur de l'application.
- macOS : fond de la fenêtre de l'image disque (.dmg), avec la flèche vers le dossier Applications.
- Plume, Pelage, Terrier et Goupil : logo de la fenêtre et renards de l'interface (<app>/ui/public).

Relancer après un changement : python desktop-rust/scripts/installer-art.py [application…] (Python 3 et Pillow),
par exemple `python desktop-rust/scripts/installer-art.py pelage` pour une seule application.
Les textes du fond de l'image disque utilisent Segoe UI, police de Windows ; ailleurs, Arial la remplace.
"""

import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / "public" / "images"
BUREAU = ROOT / "desktop-rust"

# Couleurs du site, thème clair (app/globals.css).
FOND = (247, 244, 239)  # --bg
SURFACE = (255, 252, 248)  # --surface : fond des pages de l'installateur (MUI_BGCOLOR)
SURFACE_2 = (241, 236, 228)  # --surface-2
TEXTE = (20, 17, 14)  # --fg
DISCRET = (92, 86, 78)  # --muted
ORANGE = (234, 88, 12)  # --accent
BLEU_ENCRE = (37, 99, 235)  # bande de l'icône de Plume
SAUGE = (133, 191, 143)  # fond de l’icône de Pelage
SARCELLE = (31, 138, 138)  # fond de l’icône de Terrier
<<<<<<< HEAD
VERT_FORET = (46, 125, 80)  # fond de l’icône de Goupil
=======
MIEL = (233, 162, 59)  # fond de l’icône de Goupil
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b

# Une entrée par application : dossier des images de l'installateur, nom affiché, couleur de la bande.
APPLICATIONS = {
    "taniere": {"dossier": BUREAU / "src-tauri" / "installer", "titre": "La tanière du code", "bande": ORANGE},
    "plume": {"dossier": BUREAU / "plume" / "src-tauri" / "installer", "titre": "Plume", "bande": BLEU_ENCRE},
    "pelage": {"dossier": BUREAU / "pelage" / "src-tauri" / "installer", "titre": "Pelage", "bande": SAUGE},
    "terrier": {"dossier": BUREAU / "terrier" / "src-tauri" / "installer", "titre": "Terrier", "bande": SARCELLE},
<<<<<<< HEAD
    "goupil": {"dossier": BUREAU / "goupil" / "src-tauri" / "installer", "titre": "Goupil", "bande": VERT_FORET},
=======
    "goupil": {"dossier": BUREAU / "goupil" / "src-tauri" / "installer", "titre": "Goupil", "bande": MIEL},
>>>>>>> 27bdd0da5afc343b2b4ed1e6a90e23f9a0938c9b
}
# Polices de remplacement hors de Windows (macOS), pour Segoe UI et Segoe UI Semibold.
REMPLACEMENTS = {
    "segoeui.ttf": "/System/Library/Fonts/Supplemental/Arial.ttf",
    "seguisb.ttf": "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
}

# Tailles à 100 %, mesurées dans l'installateur (police Segoe UI 9) : contrôles de Modern UI de 109 x 193 et
# 100 x 38 unités de dialogue.
ECHELLES = {"100": 1.0, "125": 1.25, "150": 1.5, "200": 2.0}
PANNEAU = (191, 362)
BANDEAU = (175, 71)
DMG = (660, 400)
SURECHANTILLON = 4


def renard(nom: str) -> Image.Image:
    image = Image.open(IMAGES / f"{nom}.png").convert("RGBA")
    return image.crop(image.getchannel("A").getbbox())


def _points_du_chemin(d: str) -> list[tuple[float, float]]:
    """Chemin SVG en coordonnées absolues (M, L, Q, Z), courbes découpées en segments."""
    jetons = re.findall(r"[MLQZ]|-?\d+(?:\.\d+)?", d)
    points: list[tuple[float, float]] = []
    courant = (0.0, 0.0)
    i = 0
    while i < len(jetons):
        commande = jetons[i]
        i += 1
        if commande in ("M", "L"):
            courant = (float(jetons[i]), float(jetons[i + 1]))
            points.append(courant)
            i += 2
        elif commande == "Q":
            cx, cy, x, y = (float(v) for v in jetons[i : i + 4])
            x0, y0 = courant
            for k in range(1, 25):
                t = k / 24
                points.append(
                    (
                        (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t**2 * x,
                        (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t**2 * y,
                    )
                )
            courant = (x, y)
            i += 4
        elif commande != "Z":
            raise ValueError(f"commande SVG inattendue : {commande}")
    return points


def tete_de_renard(hauteur: int) -> Image.Image:
    """public/images/fox_head.svg (polygones et chemins simples), dessiné sans navigateur."""
    texte = (IMAGES / "fox_head.svg").read_text(encoding="utf-8")
    x0, y0, largeur, haut = (float(v) for v in re.search(r'viewBox="([^"]+)"', texte).group(1).split())
    echelle = hauteur * SURECHANTILLON / haut
    image = Image.new("RGBA", (round(largeur * echelle), round(haut * echelle)), (0, 0, 0, 0))
    dessin = ImageDraw.Draw(image)
    for genre, attributs in re.findall(r"<(path|polygon)\s+([^>]*)/>", texte):
        couleur = re.search(r'fill="(#[0-9A-Fa-f]{6})"', attributs).group(1)
        if genre == "polygon":
            brut = re.search(r'points="([^"]+)"', attributs).group(1).split()
            points = [tuple(float(v) for v in paire.split(",")) for paire in brut]
        else:
            points = _points_du_chemin(re.search(r'd="([^"]+)"', attributs).group(1))
        dessin.polygon([((x - x0) * echelle, (y - y0) * echelle) for x, y in points], fill=couleur)
    return image.resize((round(largeur * hauteur / haut), hauteur), Image.LANCZOS)


def coller(fond: Image.Image, motif: Image.Image, largeur: int, x: int, bas: int) -> None:
    """Colle `motif` réduit à `largeur`, centré sur `x`, le bas de l'image sur la ligne `bas`."""
    hauteur = round(motif.height * largeur / motif.width)
    motif = motif.resize((largeur, hauteur), Image.LANCZOS)
    fond.paste(motif, (x - largeur // 2, bas - hauteur), motif)


def panneau(taille: tuple[int, int], nom: str, largeur_renard: float, bande: tuple[int, int, int]) -> Image.Image:
    """Panneau de gauche des pages d'accueil et de fin : renard du site sur une bande inclinée."""
    w, h = (v * SURECHANTILLON for v in taille)
    image = Image.new("RGB", (w, h), SURFACE_2)
    dessin = ImageDraw.Draw(image)
    dessin.polygon([(0, round(h * 0.80)), (w, round(h * 0.71)), (w, h), (0, h)], fill=bande)
    coller(image, renard(nom), round(w * largeur_renard), w // 2, round(h * 0.785))
    return image.resize(taille, Image.LANCZOS)


def bandeau(taille: tuple[int, int]) -> Image.Image:
    """Image du bandeau des pages intérieures (à droite) : la tête de renard sur le fond des pages."""
    w, h = (v * SURECHANTILLON for v in taille)
    image = Image.new("RGB", (w, h), SURFACE)
    tete = tete_de_renard(round(h * 0.62))
    image.paste(tete, (w - tete.width - round(h * 0.28), (h - tete.height) // 2), tete)
    return image.resize(taille, Image.LANCZOS)


def police(nom: str, taille: int) -> ImageFont.FreeTypeFont:
    for fichier in (nom, REMPLACEMENTS.get(nom)):
        try:
            return ImageFont.truetype(fichier, taille)
        except (OSError, TypeError):
            continue
    sys.exit(f"Police {nom} introuvable : lancer ce script sous Windows.")


def fond_dmg(titre: str) -> Image.Image:
    """Fond de la fenêtre de l'image disque macOS : icônes placées par tauri.conf.json (bundle.macOS.dmg)."""
    s = SURECHANTILLON
    w, h = DMG
    image = Image.new("RGB", (w * s, h * s), FOND)
    dessin = ImageDraw.Draw(image)

    tete = tete_de_renard(40 * s)
    police_titre = police("seguisb.ttf", 26 * s)
    largeur_titre = dessin.textlength(titre, font=police_titre)
    gauche = round((w * s - (tete.width + 14 * s + largeur_titre)) / 2)
    image.paste(tete, (gauche, 40 * s), tete)
    dessin.text((gauche + tete.width + 14 * s, 60 * s), titre, font=police_titre, fill=TEXTE, anchor="lm")

    # Flèche de l'application (x = 180) vers Applications (x = 480), à la hauteur des icônes (y = 190).
    y = 190 * s
    dessin.polygon(
        [
            (268 * s, y - 7 * s),
            (370 * s, y - 7 * s),
            (370 * s, y - 20 * s),
            (398 * s, y),
            (370 * s, y + 20 * s),
            (370 * s, y + 7 * s),
            (268 * s, y + 7 * s),
        ],
        fill=ORANGE,
    )

    legende = "Glisser l’application dans le dossier Applications"
    dessin.text((w * s // 2, 318 * s), legende, font=police("segoeui.ttf", 15 * s), fill=DISCRET, anchor="mm")
    coller(image, renard("fox_3"), 118 * s, 584 * s, 392 * s)
    return image.resize(DMG, Image.LANCZOS)


def illustrations(application: str) -> None:
    """Logo de la fenêtre de Plume, Pelage, Terrier ou Goupil (son icône) et renards du site réduits pour l'interface."""
    public = BUREAU / application / "ui" / "public"
    (public / "renards").mkdir(parents=True, exist_ok=True)
    Image.open(BUREAU / application / "src-tauri" / "icons" / "128x128@2x.png").save(public / f"{application}.png", optimize=True)
    for nom, fichier, largeur in [
        ("fox_1", "renard-assis", 360),
        ("fox_2", "renard-face", 240),
        ("fox_4", "renard-saut", 240),
    ]:
        image = renard(nom)
        image.resize((largeur, round(image.height * largeur / image.width)), Image.LANCZOS).save(public / "renards" / f"{fichier}.png", optimize=True)


def main() -> None:
    choisies = sys.argv[1:] or list(APPLICATIONS)
    for nom in choisies:
        application = APPLICATIONS[nom]
        dossier = application["dossier"]
        dossier.mkdir(parents=True, exist_ok=True)
        for cle, echelle in ECHELLES.items():
            taille_panneau = tuple(round(v * echelle) for v in PANNEAU)
            panneau(taille_panneau, "fox_2", 0.80, application["bande"]).save(dossier / f"accueil-{cle}.bmp")
            panneau(taille_panneau, "fox_4", 0.92, application["bande"]).save(dossier / f"fin-{cle}.bmp")
            bandeau(tuple(round(v * echelle) for v in BANDEAU)).save(dossier / f"bandeau-{cle}.bmp")
        fond_dmg(application["titre"]).save(dossier / "fond-dmg.png", optimize=True)
        print(f"Images écrites dans {dossier.relative_to(ROOT)}")
        if nom != "taniere":
            illustrations(nom)
            print(f"Illustrations de {application['titre']} écrites dans desktop-rust/{nom}/ui/public")


if __name__ == "__main__":
    main()
