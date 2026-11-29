# Suite de runner.py pour l'application de bureau. Les deux fichiers sont envoyés ensemble sur l'entrée
# standard (voir run.js) et exécutés dans __main__, où __nsi_payload contient déjà la demande de la page.

import importlib.util as __nsi_importlib_util

# Nom pip -> nom d'import, pour les modules des fiches qui diffèrent.
__NSI_IMPORT_NAMES = {"pillow": "PIL", "scikit-learn": "sklearn", "beautifulsoup4": "bs4"}


def __nsi_missing_packages(names):
    missing = []
    for name in names:
        module = __NSI_IMPORT_NAMES.get(str(name).lower(), str(name))
        try:
            found = __nsi_importlib_util.find_spec(module) is not None
        except (ImportError, ValueError):
            found = False
        if not found:
            missing.append(str(name))
    return missing


__nsi_missing = __nsi_missing_packages(__nsi_payload.get("packages") or [])
if __nsi_missing:
    __nsi_report = {"missingPackages": __nsi_missing}
else:
    __nsi_report = _nsi_entry(__nsi_payload)

# Le rapport suit un repère : ce que le programme a pu écrire directement sur la sortie standard reste avant.
sys.__stdout__.write("\n" + __nsi_payload["marker"] + "\n" + json.dumps(__nsi_report, ensure_ascii=False))
sys.__stdout__.flush()
