
# ---------------------------------------------------------------------------------------------------------------
# Application de bureau : suite de runner.py (programme du site, copié par scripts/copy-runner.mjs).
#
# Exécuté par CPython 3.12 compilé pour WASI, dans wasmtime : ni fichiers (sauf la bibliothèque standard en lecture),
# ni réseau, ni variables d'environnement. Entrée standard :
#   ligne 1 : {"program": <runner.py + ce fichier>, "filename": <nom unique du programme>}  (lue par l'amorce)
#   ligne 2 : la demande {"mode": "check" | "live", "user": <code de l'élève>, ...}
#   ensuite : en mode "live", les réponses à input(), une par ligne.
# Sortie d'erreur : messages de contrôle encadrés (\x1e NSI <type> <json> \x1f), et ce que l'élève écrit sur stderr.
# Mode "check" : le rapport JSON du runner, sur la sortie standard, après le repère donné dans la demande.
# ---------------------------------------------------------------------------------------------------------------

_NSI_FRAME_START = "\x1eNSI "
_NSI_FRAME_END = "\x1f"


def _nsi_control(kind, data):
    sys.__stderr__.write(_NSI_FRAME_START + kind + " " + json.dumps(data, ensure_ascii=False) + _NSI_FRAME_END)
    sys.__stderr__.flush()


class _NsiStderr:
    """sys.stderr de l'élève : son texte passe dans un message de contrôle, distinct des messages de l'application."""

    encoding = "utf-8"
    errors = "replace"

    def write(self, text):
        text = str(text)
        if text:
            _nsi_control("err", text)
        return len(text)

    def flush(self):
        pass

    def isatty(self):
        return False


# --- Verrouillage pendant la vérification ------------------------------------------------------------------------
#
# Les tests tournent dans le même interpréteur que le code de l'élève. Le crochet d'audit ci-dessous (impossible à
# retirer une fois posé) empêche le code de l'élève d'atteindre le code compilé des tests :
# - pas d'accès aux cadres d'exécution (sys._getframe, tb_frame, gi_frame, f_code...) depuis le code de l'élève ;
# - pas de traçage (settrace, setprofile, sys.monitoring), pas de parcours du ramasse-miettes (gc) ;
# - pas de fabrication de code (code.replace, marshal) ni de faux noms de fichier pour se faire passer
#   pour le programme de vérification ou la bibliothèque standard.
# Le programme de vérification et la bibliothèque standard qu'il appelle gardent ces accès : pour situer une erreur
# dans le code de l'élève, par exemple. Qui demande est connu en remontant les cadres : le premier cadre qui n'est ni
# la bibliothèque standard ni l'import de modules décide.

_NSI_STDLIB = "/lib/python312.zip/"
_NSI_ALWAYS_BLOCKED = {
    "sys._current_frames", "sys._current_exceptions", "sys.settrace", "sys.setprofile",
    "sys.monitoring.register_callback", "sys.monitoring.use_tool_id", "gc.get_objects", "gc.get_referrers",
    "gc.get_referents", "code.__new__", "function.__new__", "marshal.load", "marshal.loads", "marshal.dumps",
    "builtins.breakpoint", "sys.addaudithook", "cpython.run_command", "cpython.run_file",
}
_NSI_FRAME_ATTRS = {"tb_frame", "gi_frame", "cr_frame", "ag_frame", "f_code", "f_back", "f_globals", "f_locals", "f_builtins", "gi_code", "cr_code", "ag_code"}


class AccesInterdit(RuntimeError):
    """Nom affiché à l'élève quand son code tente un accès bloqué pendant la vérification."""


def _nsi_lockdown(runner_filename):
    busy = [False]
    getframe = sys._getframe

    def trusted_caller():
        # Remonte depuis l'opération auditée : la bibliothèque standard et l'import sont transparents,
        # le premier autre cadre décide (le programme de vérification : oui ; tout le reste : non).
        frame = getframe(2)
        while frame is not None:
            name = frame.f_code.co_filename
            if name.startswith(_NSI_STDLIB) or name.startswith("<frozen "):
                frame = frame.f_back
                continue
            return name == runner_filename
        return False

    # Un module de la bibliothèque standard se compile au premier import. Le nom « /lib/python312.zip/... » n'est
    # accepté que pour le texte exact du fichier de l'archive : du code de l'élève ne peut pas s'en servir pour se
    # faire passer pour la bibliothèque standard (code.replace, marshal et les fonctions qui fabriquent du code
    # étant bloqués par ailleurs).
    import zipfile
    archive = zipfile.ZipFile(_NSI_STDLIB.rstrip("/"))
    members = set(archive.namelist())

    def normalized(data):
        return bytes(data).replace(b"\r\n", b"\n").replace(b"\r", b"\n")

    def genuine_stdlib(source, name):
        member = name[len(_NSI_STDLIB):] if name.startswith(_NSI_STDLIB) else None
        if member not in members:
            return False
        if isinstance(source, str):
            source = source.encode("utf-8")
        if not isinstance(source, (bytes, bytearray)):
            return False
        return normalized(source) == normalized(archive.read(member))

    def refuse(what):
        raise AccesInterdit("indisponible pendant la vérification (" + what + ")")

    def hook(event, args):
        if busy[0]:
            return
        if event in _NSI_ALWAYS_BLOCKED:
            refuse(event)
        if event == "compile" and len(args) > 1:
            name = str(args[1])
            if name == runner_filename or name.startswith("<frozen"):
                refuse("nom de fichier réservé")
            if not name.startswith("/lib/"):
                return
            source = args[0]

            def check():
                return genuine_stdlib(source, name)
        elif event == "sys._getframe" or (event == "object.__getattr__" and len(args) > 1 and args[1] in _NSI_FRAME_ATTRS):
            check = trusted_caller
        else:
            return
        busy[0] = True
        try:
            allowed = check()
        finally:
            busy[0] = False
        if not allowed:
            refuse(event if event != "object.__getattr__" else str(args[1]))

    sys.addaudithook(hook)


# --- Exécution libre, avec saisie en direct --------------------------------------------------------------------------

def _nsi_live(user_code):
    ns = {"__name__": "__main__", "__builtins__": __builtins__}

    def _input(prompt=""):
        prompt = "" if prompt is None else str(prompt)
        if prompt:
            sys.stdout.write(prompt)
        sys.stdout.flush()
        _nsi_control("input", {"prompt": prompt})
        line = sys.stdin.readline()
        if not line:
            raise EOFError("Le programme a été arrêté pendant qu'il attendait une saisie.")
        return line[:-1] if line.endswith("\n") else line

    ns["input"] = _input
    error = None
    try:
        exec(compile(user_code, "<programme>", "exec"), ns)
    except SystemExit:
        pass
    except BaseException as exc:
        if isinstance(exc, KeyboardInterrupt):
            raise
        error = exc
    sys.stdout.flush()
    if error is None:
        return {"status": "success"}
    return {
        "status": "error",
        "error": _one_line(_french(error, "<programme>"), 400),
        "errorDetail": _clip("".join(traceback.format_exception(type(error), error, error.__traceback__)), 2500),
    }


def _nsi_desktop_main():
    filename = globals().pop("__nsi_boot")["filename"]
    request = json.loads(sys.stdin.buffer.readline().decode("utf-8"))
    mode = request.get("mode")
    user = str(request.get("user") or "")
    if mode == "live":
        sys.stdout.reconfigure(line_buffering=True)
        sys.stderr = _NsiStderr()
        report = _nsi_live(user)
        _nsi_control("done", report)
        return
    marker = str(request.get("marker") or "")
    prepared = None
    if request.get("hasTests"):
        import base64
        import marshal
        blob = request.pop("testsCode", None)
        compiled = marshal.loads(base64.b64decode(blob)) if blob else None
        blob = None
        planned = request.pop("planned", None)
        broken = request.pop("broken", None)
        prepared = [compiled, planned if isinstance(planned, list) else None, broken if isinstance(broken, str) else None]
        compiled = None
    request = None
    _nsi_lockdown(filename)
    report = _nsi_run_prepared(user, tuple(prepared) if prepared is not None else None)
    prepared = None
    sys.__stdout__.write("\n" + marker + "\n" + json.dumps(report, ensure_ascii=False))
    sys.__stdout__.flush()


_nsi_desktop_main()
