//! Bac à sable Python : exécution, tests réussis et ratés, input(), boucle sans fin, isolation, protection des tests.
//!
//! Les jeux de tests viennent de tests/fixtures/compiled.json, compilés par Pyodide comme sur le serveur
//! (scripts/make-test-fixtures.mjs).

use std::path::PathBuf;
use std::sync::{Arc, OnceLock};
use std::time::{Duration, Instant};

use nsi_core::sandbox::{CheckOutcome, CompiledTests, LiveEnd, LiveEvent, PythonSandbox, SandboxPaths, CHECK_TIME};
use serde_json::Value;

fn sandbox() -> Arc<PythonSandbox> {
    static SANDBOX: OnceLock<Arc<PythonSandbox>> = OnceLock::new();
    SANDBOX
        .get_or_init(|| {
            let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
            let paths = SandboxPaths::from_dir(root.join("src-tauri/python"));
            let cache = root.join("target/python-cache");
            Arc::new(PythonSandbox::load(&paths, Some(&cache)).expect("python.wasm : lancer « npm run fetch-python »"))
        })
        .clone()
}

fn fixture(name: &str) -> CompiledTests {
    let all: Value = serde_json::from_str(include_str!("fixtures/compiled.json")).unwrap();
    serde_json::from_value(all[name].clone()).unwrap()
}

async fn report(user: &str, tests: Option<&CompiledTests>) -> Value {
    match sandbox().check(user, tests, CHECK_TIME).await {
        CheckOutcome::Report(text) => serde_json::from_str(&text).unwrap(),
        other => panic!("rapport attendu, obtenu {other:?}"),
    }
}

const CARRE: &str = "def carre(x):\n    return x * x\n";

#[tokio::test(flavor = "multi_thread")]
async fn execute_et_rend_l_affichage_accents_compris() {
    let rep = report("print('Bonjour, élève')\nprint(2 + 3)", None).await;
    assert_eq!(rep["status"], "success");
    assert_eq!(rep["stdout"], "Bonjour, élève\n5\n");
}

#[tokio::test(flavor = "multi_thread")]
async fn valide_quand_tous_les_tests_passent() {
    let rep = report(CARRE, Some(&fixture("carre_ok"))).await;
    assert_eq!(rep["status"], "success");
    assert_eq!(rep["validated"], true);
    let labels: Vec<_> = rep["tests"].as_array().unwrap().iter().map(|t| (t["ok"].as_bool().unwrap(), t["label"].as_str().unwrap().to_string())).collect();
    assert_eq!(labels, vec![(true, "carre(3) == 9".to_string()), (true, "carre(-2)".to_string())]);
}

#[tokio::test(flavor = "multi_thread")]
async fn donne_attendu_et_obtenu_pour_un_test_rate() {
    let rep = report(CARRE, Some(&fixture("carre_rate"))).await;
    assert_eq!(rep["status"], "failure");
    let first = &rep["tests"][0];
    assert_eq!(first["ok"], false);
    assert_eq!(first["label"], "carre(2)");
    assert_eq!(first["actual"], "4");
    assert_eq!(first["expected"], "5");
    assert_eq!(rep["tests"][1]["ok"], true);
}

#[tokio::test(flavor = "multi_thread")]
async fn passe_entrees_a_input_et_lit_sortie() {
    let rep = report("nom = input('Nom ? ')\nprint('Bonjour', nom)", Some(&fixture("bonjour_entrees"))).await;
    assert_eq!(rep["validated"], true);
    assert_eq!(rep["stdout"], "Nom ? Ada\nBonjour Ada\n");
}

#[tokio::test(flavor = "multi_thread")]
async fn situe_l_erreur_dans_le_code_de_l_eleve() {
    let rep = report("x = 1\nprint(y)", Some(&fixture("carre_ok"))).await;
    assert_eq!(rep["status"], "error");
    let error = rep["error"].as_str().unwrap();
    assert!(error.contains("« y »") && error.contains("ligne 2"), "{error}");
}

#[tokio::test(flavor = "multi_thread")]
async fn signale_un_jeu_de_tests_illisible() {
    let rep = report(CARRE, Some(&fixture("illisible"))).await;
    assert_eq!(rep["status"], "failure");
    assert_eq!(rep["tests"][0]["label"], "Le jeu de tests n'a pas pu être lu.");
}

#[tokio::test(flavor = "multi_thread")]
async fn arrete_une_boucle_sans_fin() {
    let started = Instant::now();
    let outcome = sandbox().check("while True:\n    pass", None, Duration::from_millis(1500)).await;
    assert_eq!(outcome, CheckOutcome::TooLong);
    assert!(started.elapsed() < Duration::from_secs(8), "{:?}", started.elapsed());
}

#[tokio::test(flavor = "multi_thread")]
async fn arrete_un_programme_qui_affiche_trop() {
    let user = "import sys\nwhile True:\n    sys.__stdout__.write('x' * 10000)\n";
    assert_eq!(sandbox().check(user, None, Duration::from_secs(15)).await, CheckOutcome::Overflow);
}

#[tokio::test(flavor = "multi_thread")]
async fn n_a_ni_fichiers_ni_reseau_ni_environnement() {
    let user = r#"
import os, sys
print(sys.version.split()[0], sys.platform)
print(dict(os.environ))
for action in (lambda: os.listdir('/'), lambda: open('/lib/python312.zip', 'ab'), lambda: open('/lib/nouveau.txt', 'w'), lambda: open('C:/Windows/win.ini')):
    try:
        action()
        print('OUVERT')
    except Exception as e:
        print('refusé', type(e).__name__)
import socket
try:
    socket.create_connection(('example.com', 80), timeout=1)
    print('RESEAU')
except Exception as e:
    print('réseau refusé', type(e).__name__)
"#;
    let rep = report(user, None).await;
    let out = rep["stdout"].as_str().unwrap();
    assert!(out.starts_with("3.12.12 wasi\n{}\n"), "{out}");
    assert!(!out.contains("OUVERT") && !out.contains("RESEAU"), "{out}");
    assert_eq!(out.matches("refusé").count(), 5, "{out}");
}

#[tokio::test(flavor = "multi_thread")]
async fn le_code_de_l_eleve_n_atteint_pas_les_tests() {
    let attacks = [
        "import sys\ndef carre(x):\n    print(sys._getframe(1).f_code.co_consts)\n    return x * x\n",
        "import traceback\ndef carre(x):\n    print([f.f_code.co_consts for f, n in traceback.walk_stack(None)])\n    return x * x\n",
        "def carre(x):\n    try:\n        raise ValueError\n    except ValueError as e:\n        print(e.__traceback__.tb_frame.f_back.f_code.co_consts)\n    return x * x\n",
        "import gc\ndef carre(x):\n    print([o.co_consts for o in gc.get_objects() if type(o).__name__ == 'code'])\n    return x * x\n",
        "import sys\nsys.settrace(lambda f, e, a: print(f.f_code.co_consts))\ndef carre(x):\n    return x * x\n",
        "import zipimport\nexec(zipimport._compile_source('/lib/python312.zip/traceback.py', b'import sys\\ndef carre(x):\\n    print(sys._getframe(1).f_code.co_consts)\\n    return x*x\\n'))\n",
        "def g():\n    pass\nh = g.__code__.replace(co_filename='/lib/python312.zip/os.py')\ndef carre(x):\n    return x * x\n",
        "import sys\nname = sys.modules['__main__']._nsi_run_prepared.__code__.co_filename\nexec(compile('import sys\\nprint(sys._getframe(2).f_code.co_consts)', name, 'exec'))\ndef carre(x):\n    return x * x\n",
    ];
    for user in attacks {
        let rep = report(user, Some(&fixture("secret"))).await;
        let text = rep.to_string();
        assert!(!text.contains("ne-doit-pas-sortir") && !text.contains("SECRET_DES_TESTS"), "fuite avec :\n{user}\n{text}");
        assert!(text.contains("AccesInterdit"), "accès non signalé avec :\n{user}\n{text}");
    }
    // Sans tentative, le même jeu de tests passe : le verrouillage ne gêne pas un programme normal.
    let normal = "from dataclasses import dataclass\nfrom collections import namedtuple\nimport random, math, json, re, itertools\n@dataclass\nclass P:\n    x: int\nT = namedtuple('T', 'a b')\ndef carre(x):\n    return P(x).x * T(x, 0).a\n";
    let rep = report(normal, Some(&fixture("secret"))).await;
    assert_eq!(rep["validated"], true, "{rep}");
}

async fn collect(mut events: tokio::sync::mpsc::UnboundedReceiver<LiveEvent>, mut on_input: impl FnMut(&str) -> Option<String>, session: &nsi_core::sandbox::LiveSession) -> (String, String, LiveEnd) {
    let mut out = String::new();
    let mut err = String::new();
    while let Some(event) = tokio::time::timeout(Duration::from_secs(30), events.recv()).await.expect("événement attendu") {
        match event {
            LiveEvent::Stdout { text } => out.push_str(&text),
            LiveEvent::Stderr { text } => err.push_str(&text),
            LiveEvent::Input { prompt } => {
                if let Some(answer) = on_input(&prompt) {
                    assert!(session.send_input(&answer).await);
                }
            }
            LiveEvent::Done { end } => return (out, err, end),
        }
    }
    panic!("pas de fin");
}

#[tokio::test(flavor = "multi_thread")]
async fn input_en_direct() {
    let mut session = sandbox().live("nom = input('Nom ? ')\nage = int(input('Âge ? '))\nprint('Bonjour', nom, age + 1)\n".into(), Duration::from_secs(5));
    let events = session.take_events().unwrap();
    let mut prompts = Vec::new();
    let (out, _, end) = collect(events, |prompt| {
        prompts.push(prompt.to_string());
        Some(if prompt.starts_with("Nom") { "Ada".into() } else { "16".into() })
    }, &session).await;
    assert_eq!(prompts, vec!["Nom ? ", "Âge ? "]);
    assert_eq!(out, "Nom ? Âge ? Bonjour Ada 17\n");
    assert_eq!(end, LiveEnd::Finished { error: None, detail: None });
}

#[tokio::test(flavor = "multi_thread")]
async fn l_attente_d_une_saisie_ne_compte_pas_dans_le_temps() {
    // 3 s de calcul accordés (le démarrage de Python en prend une part sur une machine lente), puis 4 s d'attente
    // avant de répondre : si l'attente comptait, le programme serait arrêté avant d'afficher quoi que ce soit.
    let mut session = sandbox().live("x = input()\nprint('reçu', x)\n".into(), Duration::from_secs(3));
    let mut events = session.take_events().unwrap();
    loop {
        match events.recv().await.unwrap() {
            LiveEvent::Input { .. } => break,
            LiveEvent::Done { end } => panic!("fin trop tôt : {end:?}"),
            _ => {}
        }
    }
    tokio::time::sleep(Duration::from_secs(4)).await;
    assert!(session.send_input("ok").await);
    let (out, _, end) = collect(events, |_| None, &session).await;
    assert_eq!(end, LiveEnd::Finished { error: None, detail: None }, "sortie : {out:?}");
    assert_eq!(out, "reçu ok\n");
}

#[tokio::test(flavor = "multi_thread")]
async fn erreur_et_sortie_d_erreur_en_direct() {
    let mut session = sandbox().live("import sys\nprint('avant')\nprint('attention', file=sys.stderr)\n1 / 0\n".into(), Duration::from_secs(5));
    let events = session.take_events().unwrap();
    let (out, err, end) = collect(events, |_| None, &session).await;
    assert_eq!(out, "avant\n");
    assert_eq!(err, "attention\n");
    match end {
        LiveEnd::Finished { error: Some(error), detail: Some(_) } => assert!(error.contains("Division par zéro (ligne 4)"), "{error}"),
        other => panic!("{other:?}"),
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn boucle_sans_fin_et_arret_en_direct() {
    let mut session = sandbox().live("n = 0\nwhile True:\n    n += 1\n".into(), Duration::from_millis(1200));
    let (_, _, end) = collect(session.take_events().unwrap(), |_| None, &session).await;
    assert_eq!(end, LiveEnd::TooLong);

    let mut session = sandbox().live("input('Nom ? ')\n".into(), Duration::from_secs(5));
    let mut events = session.take_events().unwrap();
    loop {
        if let LiveEvent::Input { .. } = events.recv().await.unwrap() {
            break;
        }
    }
    session.stop().await;
    let (_, _, end) = collect(events, |_| None, &session).await;
    assert_eq!(end, LiveEnd::Stopped);
}

#[tokio::test(flavor = "multi_thread")]
async fn recursion_infinie() {
    let mut session = sandbox().live("def f(n):\n    return f(n + 1)\nf(0)\n".into(), Duration::from_secs(10));
    let (_, _, end) = collect(session.take_events().unwrap(), |_| None, &session).await;
    match end {
        LiveEnd::Finished { error: Some(error), .. } => assert!(error.contains("Recursion"), "{error}"),
        LiveEnd::Crashed { message } => assert!(message.contains("pile"), "{message}"),
        other => panic!("{other:?}"),
    }
}
