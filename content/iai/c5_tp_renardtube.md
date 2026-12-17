---
title: "TP : les règles de RenardTube"
description: "Appliquer à la main deux règles de recommandation, les vérifier avec un simulateur, puis les modifier dans un programme Python fourni."
level: iai
chapter: "5 · Recommandation et attention"
icon: "shuffle"
prerequisites: []
audience: apercu
---

# Les règles de RenardTube

RenardTube est la plateforme vidéo fictive du [cours](/cours/iai/c5_cours_recommandation_attention). Ce TP fait jouer le rôle du programme qui remplit sa page d'accueil : appliquer les deux règles de recommandation à la main, vérifier avec un simulateur, puis modifier les règles dans un programme Python fourni. La dernière partie fait passer de l'autre côté : quelle règle l'entreprise a-t-elle intérêt à choisir ?

**Matériel :** une feuille pour les calculs à la main. Le tableau de goûts et les deux règles sont rappelés ci-dessous.

| Vidéo | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 |
|-------|----|----|----|----|----|----|----|----|----|-----|
| **Thème** | Nature | Nature | Nature | Code | Code | Jeux | Jeux | Cuisine | Cuisine | Sport |
| **Minutes regardées** | 4 | 6 | 5 | 12 | 5 | 15 | 9 | 3 | 7 | 18 |

| Utilisateur | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 |
|-------------|----|----|----|----|----|----|----|----|----|-----|
| Alix | x | x | | x | | | | | | |
| Bilal | x | x | x | | | | | x | | |
| Chloé | | | | x | x | x | | | | |
| Dimitri | | | | | x | x | x | | | |
| Emma | | | | | | x | x | | | x |
| Farah | | x | x | | | | | | x | |
| Gabin | | | | | | | | x | x | x |
| Hugo | | | | x | | x | x | | | x |

> **Règle 1 : les goûts en commun**
> Repérer le ou les utilisateurs qui ont le plus de vidéos aimées en commun avec la personne. Proposer les vidéos qu'ils ont aimées et qu'elle n'a pas encore aimées.

> **Règle 2 : les contenus proches**
> Proposer les vidéos non encore aimées dont le thème est celui d'au moins une vidéo déjà aimée.

## Partie 1 : appliquer les règles à la main

1. Appliquer la **règle 1** à **Gabin** : pour chaque autre utilisateur, noter le nombre de vidéos en commun avec lui, puis la liste des vidéos proposées. Que remarque-t-on sur la longueur de cette liste ? Pourquoi ?
2. Appliquer la **règle 1** à **Hugo**. La règle ne propose rien : expliquer pourquoi en comparant les goûts de Hugo et ceux de l'utilisateur le plus proche de lui.
3. Appliquer la **règle 2** à **Dimitri**, puis à **Gabin**. Pourquoi Gabin ne reçoit-il aucune proposition ?
4. Pour **Alix**, la règle 1 propose V3 et V8, la règle 2 propose V3 et V5 (voir le cours). Laquelle des deux règles peut faire découvrir à Alix un thème nouveau ? D'où vient ce thème ?

<ReflectionInput label="Réponses de la partie 1" rows={6} />

**Variante en classe :** chacun note anonymement, sur un papier, s'il aime ou non dix titres connus de tous (films, chansons, jeux). Le tableau de la classe remplace celui de RenardTube, et la règle 1 s'applique de la même façon.

## Partie 2 : vérifier avec le simulateur

Le simulateur ci-dessous contient le même tableau. Cliquer sur un prénom pour choisir l'utilisateur, puis sur une règle : les vidéos proposées s'affichent, et les cases correspondantes sont marquées d'un point d'interrogation.

<Recommandeur />

1. Vérifier les réponses de la partie 1. Corriger les erreurs éventuelles et noter d'où elles venaient.
2. **Prévoir, puis vérifier.** Si Alix aime aussi V9, que proposera la règle 1 ? Et la règle 2 ? Écrire la prévision, puis cliquer sur la case V9 de la ligne d'Alix pour vérifier.
3. Revenir au tableau de départ. Ouvrir **la visibilité des vidéos** pour la règle 1. Quelle vidéo n'est proposée à personne ? Faire de même pour la règle 2. Que peut faire la créatrice de « Le binaire en 5 minutes » pour que sa vidéo soit vue ?
4. **La bulle.** Choisir Alix et la règle « Contenus proches ». Cliquer trois fois sur « Regarder et aimer la 1re proposition », en notant à chaque tour la vidéo ajoutée. Quels thèmes Alix a-t-elle aimés à la fin ? Quels thèmes ne lui ont jamais été proposés ? Relier ce constat à la notion de bulle de filtres.

<ReflectionInput label="Réponses de la partie 2" rows={6} />

## Partie 3 : modifier les règles dans un programme

Le programme ci-dessous applique les deux règles. Les goûts sont rangés dans un **dictionnaire** : `gouts["Alix"]` est la liste des vidéos aimées par Alix, `themes["V4"]` est le thème de la vidéo V4.

1. **Lire.** Repérer la fonction qui applique la règle 1 et celle qui applique la règle 2. Dans `regle_communs`, à quoi sert la première boucle ? la seconde ?
2. **Prédire, puis exécuter.** Écrire ce que le programme va afficher, puis cliquer sur Exécuter.
3. **Modifier une donnée.** Remplacer `"Alix"` par `"Chloé"`, prévoir l'affichage, puis exécuter. Faire de même avec `"Hugo"`.
4. **Modifier la règle 1.** Une nouvelle version de la règle retient **tous les utilisateurs qui ont au moins 2 vidéos en commun** avec la personne, et non plus seulement les plus proches. Pour la programmer, il suffit de modifier la seconde boucle de `regle_communs` : remplacer `en_commun(nom, autre) == meilleur` par `en_commun(nom, autre) >= 2`. Prévoir d'abord ce que reçoit Hugo, puis Gabin, puis vérifier.
5. **Modifier la règle 2.** Dans `regle_proches`, remplacer `themes[v] in themes_aimes` par `themes[v] not in themes_aimes`. Que propose désormais la règle à Alix ? Comment pourrait-on appeler cette nouvelle règle ?

<PythonPlayground height="560px" initialCode={"themes = {\n    \"V1\": \"Nature\", \"V2\": \"Nature\", \"V3\": \"Nature\",\n    \"V4\": \"Code\", \"V5\": \"Code\",\n    \"V6\": \"Jeux\", \"V7\": \"Jeux\",\n    \"V8\": \"Cuisine\", \"V9\": \"Cuisine\",\n    \"V10\": \"Sport\",\n}\ngouts = {\n    \"Alix\": [\"V1\", \"V2\", \"V4\"],\n    \"Bilal\": [\"V1\", \"V2\", \"V3\", \"V8\"],\n    \"Chloé\": [\"V4\", \"V5\", \"V6\"],\n    \"Dimitri\": [\"V5\", \"V6\", \"V7\"],\n    \"Emma\": [\"V6\", \"V7\", \"V10\"],\n    \"Farah\": [\"V2\", \"V3\", \"V9\"],\n    \"Gabin\": [\"V8\", \"V9\", \"V10\"],\n    \"Hugo\": [\"V4\", \"V6\", \"V7\", \"V10\"],\n}\n\ndef en_commun(a, b):\n    # nombre de vidéos aimées à la fois par a et par b\n    n = 0\n    for v in gouts[a]:\n        if v in gouts[b]:\n            n = n + 1\n    return n\n\ndef regle_communs(nom):\n    # règle 1 : ce qu'ont aimé les utilisateurs les plus proches\n    meilleur = 0\n    for autre in gouts:\n        if autre != nom and en_commun(nom, autre) > meilleur:\n            meilleur = en_commun(nom, autre)\n    propositions = []\n    for autre in gouts:\n        if autre != nom and en_commun(nom, autre) == meilleur:\n            for v in gouts[autre]:\n                if v not in gouts[nom] and v not in propositions:\n                    propositions.append(v)\n    return propositions\n\ndef regle_proches(nom):\n    # règle 2 : les vidéos non vues des thèmes déjà aimés\n    themes_aimes = []\n    for v in gouts[nom]:\n        themes_aimes.append(themes[v])\n    propositions = []\n    for v in themes:\n        if v not in gouts[nom] and themes[v] in themes_aimes:\n            propositions.append(v)\n    return propositions\n\nnom = \"Alix\"\nprint(\"Règle 1 pour\", nom, \":\", regle_communs(nom))\nprint(\"Règle 2 pour\", nom, \":\", regle_proches(nom))"} />

<ReflectionInput label="Prévisions et constats de la partie 3" rows={6} />

## Partie 4 : diversité ou temps passé ?

RenardTube est financée par la publicité : une annonce est affichée toutes les 5 minutes de visionnage. L'entreprise hésite entre deux nouvelles règles.

> **Règle « temps passé »**
> Proposer les 3 vidéos non encore aimées que les utilisateurs regardent le plus longtemps en moyenne.

> **Règle « diversité »**
> Pour chaque thème jamais aimé par la personne, proposer la première vidéo de ce thème dans le catalogue.

1. **À la main.** Appliquer les deux règles à Alix. Pour chaque liste, calculer le nombre total de minutes et le nombre de thèmes différents.
2. **Avec le simulateur.** Vérifier avec le simulateur ci-dessous, qui propose les quatre règles. Comparer la visibilité des vidéos pour la règle « Temps passé » et pour la règle « Diversité » : quelles vidéos ne sont jamais proposées dans chaque cas ?

<Recommandeur regles="communs,proches,temps,diversite" regle="temps" />

3. **Avec le programme.** Exécuter le programme ci-dessous : il affiche, pour chaque utilisateur, les deux listes et leur bilan (minutes, nombre de thèmes), puis le total des minutes sur tous les utilisateurs. Quelle règle fait passer le plus de temps sur RenardTube ? Combien d'annonces de plus cela représente-t-il pour ces 8 utilisateurs ?
4. **Modifier.** Dans `regle_temps`, remplacer `[:3]` par `[:5]`. Prévoir l'effet sur le total des minutes, puis vérifier. Cette modification est-elle dans l'intérêt de l'utilisateur, de l'entreprise, ou des deux ?
5. **Prendre la place de l'entreprise.** Écrire en français une règle qui ferait un compromis entre les deux (par exemple : deux vidéos de la règle « temps passé », puis une vidéo de la règle « diversité »). À qui profite chacune des trois règles ?

<PythonPlayground height="560px" initialCode={"themes = {\n    \"V1\": \"Nature\", \"V2\": \"Nature\", \"V3\": \"Nature\",\n    \"V4\": \"Code\", \"V5\": \"Code\",\n    \"V6\": \"Jeux\", \"V7\": \"Jeux\",\n    \"V8\": \"Cuisine\", \"V9\": \"Cuisine\",\n    \"V10\": \"Sport\",\n}\nminutes = {\"V1\": 4, \"V2\": 6, \"V3\": 5, \"V4\": 12, \"V5\": 5,\n           \"V6\": 15, \"V7\": 9, \"V8\": 3, \"V9\": 7, \"V10\": 18}\ngouts = {\n    \"Alix\": [\"V1\", \"V2\", \"V4\"],\n    \"Bilal\": [\"V1\", \"V2\", \"V3\", \"V8\"],\n    \"Chloé\": [\"V4\", \"V5\", \"V6\"],\n    \"Dimitri\": [\"V5\", \"V6\", \"V7\"],\n    \"Emma\": [\"V6\", \"V7\", \"V10\"],\n    \"Farah\": [\"V2\", \"V3\", \"V9\"],\n    \"Gabin\": [\"V8\", \"V9\", \"V10\"],\n    \"Hugo\": [\"V4\", \"V6\", \"V7\", \"V10\"],\n}\n\ndef regle_temps(nom):\n    # les vidéos non vues, de la plus regardée à la moins regardée\n    candidats = []\n    for v in themes:\n        if v not in gouts[nom]:\n            candidats.append(v)\n    candidats.sort(key=minutes.get, reverse=True)\n    return candidats[:3]\n\ndef regle_diversite(nom):\n    # une vidéo de chaque thème jamais aimé\n    themes_vus = []\n    for v in gouts[nom]:\n        themes_vus.append(themes[v])\n    propositions = []\n    for v in themes:\n        if v not in gouts[nom] and themes[v] not in themes_vus:\n            propositions.append(v)\n            themes_vus.append(themes[v])\n    return propositions\n\ndef bilan(propositions):\n    # (minutes au total, nombre de thèmes différents)\n    total = 0\n    differents = []\n    for v in propositions:\n        total = total + minutes[v]\n        if themes[v] not in differents:\n            differents.append(themes[v])\n    return total, len(differents)\n\ntotal_temps = 0\ntotal_diversite = 0\nfor nom in gouts:\n    t = regle_temps(nom)\n    d = regle_diversite(nom)\n    print(nom, \"- temps passé :\", t, bilan(t), \"- diversité :\", d, bilan(d))\n    total_temps = total_temps + bilan(t)[0]\n    total_diversite = total_diversite + bilan(d)[0]\nprint(\"Minutes au total : temps passé\", total_temps, \"- diversité\", total_diversite)"} />

<ReflectionInput label="Bilan : quelle règle choisir, et pour qui ?" rows={6} />

> **À retenir**
> Une règle de recommandation s'applique à la main sur un tableau de goûts, et une petite modification de son texte ou des données change les contenus proposés et leur visibilité. Le choix d'une règle n'est pas neutre : une plateforme financée par la publicité a intérêt à la règle qui maximise le temps passé, qui n'est pas forcément celle qui fait découvrir le plus de contenus.
