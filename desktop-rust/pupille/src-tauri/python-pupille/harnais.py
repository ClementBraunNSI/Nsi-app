# Pupille : applique un filtre écrit en Python à une image, dans le bac à sable de l'application.
#
# Entrée (après la ligne d'amorce) : une ligne JSON {"mode", "code", "parametres", "largeur", "hauteur"}, puis
# les pixels de l'image, 4 octets par pixel (rouge, vert, bleu, opacité), ligne par ligne.
# Sortie : une ligne JSON (description du filtre, ou erreur), puis les pixels du résultat au même format.
#
# Un filtre est un fichier Python qui définit :
# - soit filtre(r, g, b), appelée pour chaque pixel, qui renvoie la nouvelle couleur (r, g, b) ;
#   filtre(r, g, b, x, y) reçoit aussi la position du pixel ;
# - soit filtre_image(image), qui reçoit toute l'image (comme avec PIL : getpixel, putpixel, size…) et la modifie,
#   ou renvoie une nouvelle image.
# NOM, DESCRIPTION et PARAMETRES = {"nom": (minimum, maximum, valeur par défaut)} sont facultatifs : chaque
# paramètre devient un curseur dans Pupille, et une variable du même nom dans le filtre.

import io
import json
import sys
import types

_ENTREE = sys.stdin.buffer
_SORTIE = sys.stdout.buffer
_FICHIER = "filtre.py"


def _limiter(valeur):
    if isinstance(valeur, bool):
        valeur = int(valeur)
    if isinstance(valeur, float):
        valeur = round(valeur)
    if not isinstance(valeur, int):
        raise TypeError(f"une composante de couleur doit être un nombre, pas {type(valeur).__name__} ({valeur!r})")
    return 0 if valeur < 0 else 255 if valeur > 255 else valeur


# --- Une petite partie de PIL, pour réutiliser le code écrit en classe ------------------------------------------------

class _Acces:
    """Ce que renvoie image.load() : pixels[x, y] pour lire, pixels[x, y] = (r, g, b) pour écrire."""

    def __init__(self, image):
        self._image = image

    def __getitem__(self, position):
        return self._image.getpixel(position)

    def __setitem__(self, position, valeur):
        self._image.putpixel(position, valeur)


class Image:
    """Image en mémoire, en mode "RGB" (couleur) ou "L" (niveaux de gris), comme les images de PIL."""

    def __init__(self, mode, largeur, hauteur, donnees=None):
        if mode not in ("RGB", "L"):
            raise ValueError(f'mode d\'image inconnu : {mode!r} (Pupille connaît "RGB" et "L")')
        self.mode = mode
        self.width = int(largeur)
        self.height = int(hauteur)
        self._canaux = 3 if mode == "RGB" else 1
        taille = self.width * self.height * self._canaux
        self._octets = donnees if donnees is not None else bytearray(taille)

    @property
    def size(self):
        return (self.width, self.height)

    # Noms français, pour qui préfère.
    @property
    def largeur(self):
        return self.width

    @property
    def hauteur(self):
        return self.height

    def _indice(self, position, y=None):
        if y is not None:
            x = position
        else:
            try:
                x, y = position
            except (TypeError, ValueError):
                raise TypeError(f"la position d'un pixel s'écrit (x, y), pas {position!r}") from None
        if isinstance(x, float) and x.is_integer():
            x = int(x)
        if isinstance(y, float) and y.is_integer():
            y = int(y)
        if not isinstance(x, int) or not isinstance(y, int):
            raise TypeError(f"les coordonnées d'un pixel sont des entiers, pas ({x!r}, {y!r})")
        if not (0 <= x < self.width and 0 <= y < self.height):
            raise IndexError(
                f"le pixel ({x}, {y}) est en dehors de l'image : x va de 0 à {self.width - 1}, y de 0 à {self.height - 1}"
            )
        return (y * self.width + x) * self._canaux

    def getpixel(self, position, y=None):
        i = self._indice(position, y)
        o = self._octets
        if self._canaux == 1:
            return o[i]
        return (o[i], o[i + 1], o[i + 2])

    def putpixel(self, position, valeur, y=None):
        # putpixel((x, y), couleur) comme PIL, ou putpixel(x, y, couleur).
        if y is not None:
            position, valeur = (position, valeur), y
        i = self._indice(position)
        o = self._octets
        if self._canaux == 1:
            if isinstance(valeur, (tuple, list)):
                valeur = round(sum(valeur[:3]) / 3)
            o[i] = _limiter(valeur)
            return
        if isinstance(valeur, (int, float)) and not isinstance(valeur, bool):
            valeur = (valeur, valeur, valeur)
        if not isinstance(valeur, (tuple, list)) or len(valeur) < 3:
            raise TypeError(f"une couleur s'écrit (rouge, vert, bleu), pas {valeur!r}")
        o[i] = _limiter(valeur[0])
        o[i + 1] = _limiter(valeur[1])
        o[i + 2] = _limiter(valeur[2])

    def load(self):
        return _Acces(self)

    def copy(self):
        return Image(self.mode, self.width, self.height, bytearray(self._octets))

    def convert(self, mode):
        if mode == self.mode:
            return self.copy()
        if mode == "L":
            o = self._octets
            gris = bytearray(self.width * self.height)
            for p in range(self.width * self.height):
                r, g, b = o[3 * p], o[3 * p + 1], o[3 * p + 2]
                gris[p] = (r * 299 + g * 587 + b * 114 + 500) // 1000
            return Image("L", self.width, self.height, gris)
        if mode == "RGB":
            couleur = bytearray(self.width * self.height * 3)
            for p, v in enumerate(self._octets):
                couleur[3 * p] = couleur[3 * p + 1] = couleur[3 * p + 2] = v
            return Image("RGB", self.width, self.height, couleur)
        raise ValueError(f'mode d\'image inconnu : {mode!r} (Pupille connaît "RGB" et "L")')

    def crop(self, boite):
        gauche, haut, droite, bas = (int(v) for v in boite)
        resultat = Image.new(self.mode, (max(0, droite - gauche), max(0, bas - haut)))
        for y in range(resultat.height):
            for x in range(resultat.width):
                if 0 <= gauche + x < self.width and 0 <= haut + y < self.height:
                    resultat.putpixel((x, y), self.getpixel((gauche + x, haut + y)))
        return resultat

    def resize(self, taille):
        largeur, hauteur = (int(v) for v in taille)
        if largeur <= 0 or hauteur <= 0:
            raise ValueError(f"taille impossible : {taille!r}")
        resultat = Image.new(self.mode, (largeur, hauteur))
        for y in range(hauteur):
            sy = y * self.height // hauteur
            for x in range(largeur):
                resultat.putpixel((x, y), self.getpixel((x * self.width // largeur, sy)))
        return resultat

    def show(self):
        pass

    @staticmethod
    def new(mode, taille, couleur=0):
        largeur, hauteur = taille
        image = Image(mode, largeur, hauteur)
        if couleur:
            if mode == "L":
                image._octets = bytearray([_limiter(couleur if not isinstance(couleur, (tuple, list)) else round(sum(couleur[:3]) / 3))]) * (image.width * image.height)
            else:
                if isinstance(couleur, (int, float)):
                    couleur = (couleur, couleur, couleur)
                image._octets = bytearray([_limiter(couleur[0]), _limiter(couleur[1]), _limiter(couleur[2])]) * (image.width * image.height)
        return image

    @staticmethod
    def open(*_args, **_kwargs):
        raise RuntimeError(
            "dans Pupille, l'image est déjà ouverte : écrire une fonction filtre_image(image) qui la reçoit, au lieu d'Image.open"
        )


def _installer_pil():
    pil = types.ModuleType("PIL")
    module = types.ModuleType("PIL.Image")
    module.Image = Image
    module.new = Image.new
    module.open = Image.open
    pil.Image = module
    sys.modules["PIL"] = pil
    sys.modules["PIL.Image"] = module


# --- Messages d'erreur en français ----------------------------------------------------------------------------------

_EXPLICATIONS = {
    "NameError": "Un nom est utilisé sans avoir été défini (variable mal écrite, ou paramètre absent de PARAMETRES ?).",
    "TypeError": "Une opération reçoit une valeur du mauvais type.",
    "ValueError": "Une valeur ne convient pas.",
    "IndexError": "Une position est en dehors de l'image ou de la liste.",
    "ZeroDivisionError": "Division par zéro.",
    "SyntaxError": "Le code Python est mal écrit (parenthèse, deux-points, indentation…).",
    "IndentationError": "L'indentation (le décalage des lignes) n'est pas correcte.",
    "AttributeError": "Cet objet n'a pas l'attribut ou la méthode demandée.",
    "KeyError": "Cette clé n'existe pas dans le dictionnaire.",
    "RecursionError": "Trop d'appels de fonction imbriqués.",
    "MemoryError": "Le filtre demande trop de mémoire.",
    "ModuleNotFoundError": "Ce module n'est pas disponible dans Pupille (seuls la bibliothèque standard et PIL.Image le sont).",
}


class _ErreurFiltre(Exception):
    pass


def _erreur(exception):
    nom = type(exception).__name__
    ligne = None
    texte = ""
    if isinstance(exception, SyntaxError) and exception.filename == _FICHIER:
        ligne = exception.lineno
        texte = (exception.text or "").strip()
        message = exception.msg
    else:
        message = str(exception)
        trace = exception.__traceback__
        while trace is not None:
            if trace.tb_frame.f_code.co_filename == _FICHIER:
                ligne = trace.tb_lineno
            trace = trace.tb_next
    if ligne is not None and not texte:
        lignes = _CODE.splitlines()
        if 0 < ligne <= len(lignes):
            texte = lignes[ligne - 1].strip()
    return {"type": nom, "message": message, "explication": _EXPLICATIONS.get(nom, ""), "ligne": ligne, "texte": texte}


# --- Lecture du filtre -----------------------------------------------------------------------------------------------

def _parametres(espace):
    brut = espace.get("PARAMETRES", {})
    if not isinstance(brut, dict):
        raise _ErreurFiltre('PARAMETRES doit être un dictionnaire : {"nom": (minimum, maximum, valeur par défaut)}')
    liste = []
    for nom, valeurs in brut.items():
        if not isinstance(nom, str) or not nom.isidentifier():
            raise _ErreurFiltre(f"le paramètre {nom!r} doit avoir un nom de variable Python")
        if not isinstance(valeurs, (tuple, list)) or len(valeurs) not in (3, 4):
            raise _ErreurFiltre(f'le paramètre "{nom}" s\'écrit (minimum, maximum, valeur par défaut)')
        if not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in valeurs):
            raise _ErreurFiltre(f'les valeurs du paramètre "{nom}" doivent être des nombres')
        minimum, maximum, defaut = valeurs[:3]
        entier = all(isinstance(v, int) for v in valeurs)
        pas = valeurs[3] if len(valeurs) == 4 else (1 if entier else (maximum - minimum) / 100)
        if not minimum <= defaut <= maximum:
            raise _ErreurFiltre(f'la valeur par défaut du paramètre "{nom}" doit être entre {minimum} et {maximum}')
        liste.append({"nom": nom, "min": minimum, "max": maximum, "defaut": defaut, "pas": pas, "entier": entier})
    return liste


def _charger(code):
    _installer_pil()
    espace = {"__name__": "filtre", "Image": Image}
    exec(compile(code, _FICHIER, "exec"), espace)
    if callable(espace.get("filtre_image")):
        sorte = "image"
    elif callable(espace.get("filtre")):
        sorte = "pixel"
        arguments = espace["filtre"].__code__.co_argcount
        if arguments not in (3, 5):
            raise _ErreurFiltre("filtre doit recevoir (r, g, b), ou (r, g, b, x, y) pour connaître aussi la position du pixel")
    else:
        raise _ErreurFiltre("le fichier doit définir une fonction filtre(r, g, b) ou filtre_image(image)")
    description = {
        "nom": str(espace.get("NOM", "")),
        "description": str(espace.get("DESCRIPTION", "")),
        "type": sorte,
        "parametres": _parametres(espace),
    }
    return espace, description


# --- Application -----------------------------------------------------------------------------------------------------

def _couleur(resultat):
    if isinstance(resultat, (int, float)) and not isinstance(resultat, bool):
        v = _limiter(resultat)
        return v, v, v
    if not isinstance(resultat, (tuple, list)) or len(resultat) < 3:
        raise TypeError(f"filtre doit renvoyer une couleur (r, g, b), pas {resultat!r}")
    return _limiter(resultat[0]), _limiter(resultat[1]), _limiter(resultat[2])


def _par_pixel(espace, code, pixels, largeur, hauteur):
    f = espace["filtre"]
    sortie = bytearray(pixels)
    n = largeur * hauteur * 4
    if f.__code__.co_argcount == 5:
        i = 0
        for y in range(hauteur):
            for x in range(largeur):
                sortie[i], sortie[i + 1], sortie[i + 2] = _couleur(f(pixels[i], pixels[i + 1], pixels[i + 2], x, y))
                i += 4
        return sortie
    # Même couleur, même résultat : chaque couleur différente n'est calculée qu'une fois (sauf hasard).
    memoire = None if "random" in code else {}
    for i in range(0, n, 4):
        cle = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
        if memoire is not None:
            couleur = memoire.get(cle)
            if couleur is None:
                couleur = memoire[cle] = _couleur(f(pixels[i], pixels[i + 1], pixels[i + 2]))
        else:
            couleur = _couleur(f(pixels[i], pixels[i + 1], pixels[i + 2]))
        sortie[i], sortie[i + 1], sortie[i + 2] = couleur
    return sortie


def _image_entiere(espace, pixels, largeur, hauteur):
    rgb = bytearray(largeur * hauteur * 3)
    rgb[0::3] = pixels[0::4]
    rgb[1::3] = pixels[1::4]
    rgb[2::3] = pixels[2::4]
    image = Image("RGB", largeur, hauteur, rgb)
    resultat = espace["filtre_image"](image)
    if resultat is None:
        resultat = image
    if not isinstance(resultat, Image):
        raise TypeError(f"filtre_image doit modifier l'image reçue ou renvoyer une image, pas {type(resultat).__name__}")
    if resultat.mode == "L":
        resultat = resultat.convert("RGB")
    w, h = resultat.width, resultat.height
    sortie = bytearray(w * h * 4)
    sortie[0::4] = resultat._octets[0::3]
    sortie[1::4] = resultat._octets[1::3]
    sortie[2::4] = resultat._octets[2::3]
    if (w, h) == (largeur, hauteur):
        sortie[3::4] = pixels[3::4]
    else:
        sortie[3::4] = b"\xff" * (w * h)
    return sortie, w, h


def _lire(n):
    morceaux = []
    reste = n
    while reste > 0:
        bloc = _ENTREE.read(reste)
        if not bloc:
            break
        morceaux.append(bloc)
        reste -= len(bloc)
    return b"".join(morceaux)


_demande = json.loads(_ENTREE.readline())
_CODE = _demande["code"]
_affichage = io.StringIO()
sys.stdout = _affichage
_entete = {}
_resultat = b""
try:
    _espace, _description = _charger(_CODE)
    _entete.update(_description)
    if _demande["mode"] == "appliquer":
        for _p in _description["parametres"]:
            _valeur = _demande.get("parametres", {}).get(_p["nom"], _p["defaut"])
            _espace[_p["nom"]] = int(_valeur) if _p["entier"] else float(_valeur)
        _largeur, _hauteur = int(_demande["largeur"]), int(_demande["hauteur"])
        _pixels = _lire(_largeur * _hauteur * 4)
        if _description["type"] == "pixel":
            _resultat = _par_pixel(_espace, _CODE, _pixels, _largeur, _hauteur)
        else:
            _resultat, _largeur, _hauteur = _image_entiere(_espace, _pixels, _largeur, _hauteur)
        _entete.update({"largeur": _largeur, "hauteur": _hauteur})
    _entete["ok"] = True
except _ErreurFiltre as _e:
    _entete = {"ok": False, "erreur": {"type": "Filtre", "message": str(_e), "explication": "", "ligne": None, "texte": ""}}
    _resultat = b""
except BaseException as _e:  # noqa: BLE001 : toute erreur du filtre est rapportée à l'élève
    _entete = {"ok": False, "erreur": _erreur(_e)}
    _resultat = b""
sys.stdout = sys.__stdout__
_entete["affichage"] = _affichage.getvalue()[-20000:]
_SORTIE.write(json.dumps(_entete, ensure_ascii=False).encode("utf-8") + b"\n")
_SORTIE.write(_resultat)
_SORTIE.flush()
