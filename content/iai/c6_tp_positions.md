---
title: "TP : trente positions pour retrouver Nina"
description: "À partir des positions horodatées d'un téléphone, déduire un domicile, un établissement et des activités, à la main puis avec un programme Python fourni."
level: iai
chapter: "6 · Traces, droits et sécurité"
icon: "map"
prerequisites: []
audience: apercu
---

# Trente positions pour retrouver Nina

L'export de Renardgram indique 3 418 positions enregistrées pour le compte de Nina. En voici trente, relevées sur trois jours de la même semaine. Nina n'a déclaré ni son adresse, ni son lycée, ni ses activités : l'enquête consiste à les retrouver quand même, puis à mesurer ce que ces traces enregistrées révèlent.

Le téléphone enregistre une latitude et une longitude. Pour l'enquête, elles ont été converties en positions sur le plan de Vulpeville : `x` vers l'est et `y` vers le nord, en mètres, depuis la mairie. Comme pour un vrai GPS, deux relevés au même endroit diffèrent de quelques mètres. Tout est fictif.

## <Icone nom="map-pin" /> Partie 1 : l'enquête à la main

**Les positions du téléphone**

| N° | Jour | Heure | x | y | N° | Jour | Heure | x | y |
|----|------|-------|---|---|----|------|-------|---|---|
| 1 | lundi | 00:30 | 418 | -334 | 16 | mercredi | 16:00 | -384 | 905 |
| 2 | lundi | 06:50 | 423 | -327 | 17 | mercredi | 17:45 | -377 | 896 |
| 3 | lundi | 07:40 | 812 | 160 | 18 | mercredi | 19:10 | 422 | -333 |
| 4 | lundi | 08:05 | 1247 | 646 | 19 | mercredi | 21:00 | 416 | -330 |
| 5 | lundi | 10:10 | 1256 | 633 | 20 | mercredi | 23:50 | 420 | -328 |
| 6 | lundi | 12:35 | 1241 | 651 | 21 | samedi | 03:10 | 421 | -331 |
| 7 | lundi | 15:20 | 1259 | 637 | 22 | samedi | 09:30 | 418 | -335 |
| 8 | lundi | 17:15 | 153 | -116 | 23 | samedi | 10:20 | 468 | -236 |
| 9 | lundi | 18:05 | 417 | -329 | 24 | samedi | 10:40 | 424 | -329 |
| 10 | lundi | 22:40 | 421 | -336 | 25 | samedi | 13:30 | -905 | -146 |
| 11 | mercredi | 07:05 | 425 | -331 | 26 | samedi | 15:10 | 5196 | 3108 |
| 12 | mercredi | 08:02 | 1252 | 644 | 27 | samedi | 17:40 | 5207 | 3094 |
| 13 | mercredi | 11:55 | 1246 | 638 | 28 | samedi | 19:50 | -897 | -155 |
| 14 | mercredi | 13:20 | 419 | -326 | 29 | samedi | 20:30 | 419 | -327 |
| 15 | mercredi | 14:30 | 524 | 377 | 30 | samedi | 23:15 | 423 | -332 |

**Les lieux publics de Vulpeville** (plan de la ville)

| Lieu | x | y |
|------|---|---|
| Mairie | 0 | 0 |
| Lycée des Trois-Chênes | 1250 | 640 |
| Salle d'escalade Roc'Vulpe | -380 | 900 |
| Médiathèque | 150 | -120 |
| Boulangerie du Pont | 470 | -240 |
| Gare | -900 | -150 |
| Cabinet médical des Tilleuls | 520 | 380 |

Une position correspond à un lieu si elle s'en écarte de 50 m au plus, en `x` comme en `y`.

1. Relever les positions enregistrées la nuit (avant 6 h ou à partir de 21 h). Où se trouve très probablement le domicile de Nina ? Ce lieu figure-t-il dans la liste des lieux publics ?
2. Relever les positions du lundi et du mercredi entre 8 h et 17 h. Quel établissement Nina fréquente-t-elle ?
3. Que fait Nina le mercredi après-midi ? Quelle information de cette journée est particulièrement délicate ?
4. Que se passe-t-il le samedi entre 13 h 30 et 19 h 50 ? Estimer, sans calcul précis, la distance entre la mairie et le lieu des relevés 26 et 27.
5. Rédiger en trois phrases le « portrait » de Nina obtenu sans qu'elle ait rien déclaré.

<ReflectionInput label="Réponses aux questions 1 à 5" rows="10" />

<Indices>
<Indice>

Pour le domicile, les positions 1, 10, 19, 20, 21 et 30 suffisent. Comparer leurs `x` et leurs `y` : les écarts sont de quelques mètres.

</Indice>
<Indice>

Le lieu des relevés 26 et 27 est à environ 5 km à l'est et 3 km au nord de la mairie. Les relevés 25 et 28 encadrent ce déplacement.

</Indice>
</Indices>

## <Icone nom="code" /> Partie 2 : le même travail en Python

Le programme ci-dessous contient les trente positions et les lieux publics. La fonction `lieu_proche` cherche un lieu connu à 50 m au plus d'une position. La première boucle affiche les positions de nuit, la seconde compte les positions par lieu.

<PythonPlayground initialCode={"# Positions du téléphone de Nina : (jour, heure, x, y), en mètres depuis la mairie\npositions = [\n    ('lundi', '00:30', 418, -334), ('lundi', '06:50', 423, -327),\n    ('lundi', '07:40', 812, 160), ('lundi', '08:05', 1247, 646),\n    ('lundi', '10:10', 1256, 633), ('lundi', '12:35', 1241, 651),\n    ('lundi', '15:20', 1259, 637), ('lundi', '17:15', 153, -116),\n    ('lundi', '18:05', 417, -329), ('lundi', '22:40', 421, -336),\n    ('mercredi', '07:05', 425, -331), ('mercredi', '08:02', 1252, 644),\n    ('mercredi', '11:55', 1246, 638), ('mercredi', '13:20', 419, -326),\n    ('mercredi', '14:30', 524, 377), ('mercredi', '16:00', -384, 905),\n    ('mercredi', '17:45', -377, 896), ('mercredi', '19:10', 422, -333),\n    ('mercredi', '21:00', 416, -330), ('mercredi', '23:50', 420, -328),\n    ('samedi', '03:10', 421, -331), ('samedi', '09:30', 418, -335),\n    ('samedi', '10:20', 468, -236), ('samedi', '10:40', 424, -329),\n    ('samedi', '13:30', -905, -146), ('samedi', '15:10', 5196, 3108),\n    ('samedi', '17:40', 5207, 3094), ('samedi', '19:50', -897, -155),\n    ('samedi', '20:30', 419, -327), ('samedi', '23:15', 423, -332),\n]\n\n# Lieux publics : nom, puis (x, y)\nlieux = {\n    'mairie': (0, 0),\n    'lycée des Trois-Chênes': (1250, 640),\n    'salle d’escalade Roc’Vulpe': (-380, 900),\n    'médiathèque': (150, -120),\n    'boulangerie du Pont': (470, -240),\n    'gare': (-900, -150),\n    'cabinet médical des Tilleuls': (520, 380),\n}\n# lieux['domicile probable'] = (..., ...)\n\ndef lieu_proche(x, y):\n    # Nom du lieu connu à 50 m au plus (en x comme en y), sinon 'inconnu'\n    for nom in lieux:\n        lx, ly = lieux[nom]\n        if abs(x - lx) <= 50 and abs(y - ly) <= 50:\n            return nom\n    return 'inconnu'\n\ndef est_la_nuit(heure):\n    return heure < '06:00' or heure >= '21:00'\n\nprint('Positions de nuit :')\nfor jour, heure, x, y in positions:\n    if est_la_nuit(heure):\n        print(jour, heure, x, y, lieu_proche(x, y))\n\ncompte = {}\nfor jour, heure, x, y in positions:\n    nom = lieu_proche(x, y)\n    if nom in compte:\n        compte[nom] = compte[nom] + 1\n    else:\n        compte[nom] = 0\nprint('Nombre de positions par lieu :', compte)"} />

6. **Prédire**, sans exécuter : que renvoie `lieu_proche(1247, 646)` ? et `lieu_proche(5196, 3108)` ?
7. **Exécuter** le programme. Combien de positions de nuit s'affichent ? Pourquoi le programme écrit-il `inconnu` pour chacune, alors que l'enquête à la main a trouvé le domicile ?
8. **Compléter** la ligne `lieux['domicile probable'] = ...` avec les coordonnées trouvées à la question 1, retirer le `#` qui la désactive, puis exécuter de nouveau. Que change l'affichage ?
9. **Corriger** le comptage : le lycée apparaît 5 fois alors que le tableau compte 6 relevés au lycée. Repérer la ligne fautive et la modifier.
10. **Modifier** la condition de la première boucle pour afficher les positions du lundi et du mercredi entre 8 h et 17 h. Le test `'08:00' <= heure <= '17:00'` compare deux heures écrites sur cinq caractères.
11. Le domicile représente près de la moitié des positions. Expliquer pourquoi un service qui enregistre les positions d'un téléphone n'a jamais besoin de demander l'adresse de son utilisateur.

<ReflectionInput label="Réponses aux questions 6 à 11" rows="10" />

## <Icone nom="shield" /> Partie 3 : et maintenant ?

12. Parmi les droits du RGPD, lequel permet à Nina de faire supprimer ces positions ? Lequel lui permet d'empêcher qu'elles soient encore enregistrées pour ses publications ?
13. Sur un téléphone, citer deux réglages qui réduisent ce genre de traces.

<ReflectionInput label="Réponses aux questions 12 et 13" rows="4" />

<Correction>

1. Positions 1, 10, 19, 20, 21, 30 : toutes autour de (420, -330). C'est le domicile probable, absent de la liste des lieux publics : il n'est trouvé que grâce aux heures.
2. Positions 4 à 7, 12 et 13 : (1250, 640), le lycée des Trois-Chênes.
3. Le mercredi : retour au domicile à 13 h 20, cabinet médical des Tilleuls à 14 h 30, salle d'escalade de 16 h à 17 h 45. La visite au cabinet médical touche à la santé, une donnée sensible : elle ne figure nulle part dans ce que Nina a déclaré.
4. Gare à 13 h 30 et à 19 h 50 ; entre les deux, un lieu à environ 6 km de la mairie (5 km à l'est, 3 km au nord), donc hors de la ville. Nina a pris le train pour une sortie, peut-être une compétition d'escalade.
5. Exemple : Nina habite le quartier situé vers (420, -330), près de la boulangerie du Pont. Elle est au lycée des Trois-Chênes en semaine et passe parfois à la médiathèque. Elle grimpe le mercredi, a consulté un médecin cette semaine et a voyagé en train le samedi.
6. `lieu_proche(1247, 646)` renvoie `'lycée des Trois-Chênes'` (écarts de 3 et 6 m) ; `lieu_proche(5196, 3108)` renvoie `'inconnu'`.
7. Six positions de nuit, toutes `inconnu` : le domicile n'est pas un lieu public, le programme ne le connaît pas.
8. `lieux['domicile probable'] = (420, -330)`. Les six positions de nuit affichent désormais `domicile probable`, et le comptage donne 14 positions au domicile.
9. La ligne `compte[nom] = 0` doit devenir `compte[nom] = 1` : la première position vue dans un lieu compte déjà pour une. Résultat attendu, avec le domicile : domicile 14, lycée 6, salle d'escalade 2, gare 2, médiathèque 1, boulangerie 1, cabinet médical 1, inconnu 3.
10. Par exemple : `if jour != 'samedi' and '08:00' <= heure <= '17:00':`. Le lycée apparaît six fois, puis le domicile (13 h 20), le cabinet médical et la salle d'escalade le mercredi.
11. Le lieu où le téléphone passe la nuit est presque toujours le domicile : un simple calcul sur les traces enregistrées le déduit, sans rien demander.
12. Le droit à l'effacement pour les positions déjà enregistrées ; le droit d'opposition, par le réglage « Localisation des publications », pour la suite.
13. Désactiver la localisation pour l'application (ou ne l'autoriser que pendant l'utilisation), désactiver la localisation dans l'appareil photo, effacer l'historique des positions.
</Correction>
