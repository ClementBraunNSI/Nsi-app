---
title: "Fiche d'exercices : traces, droits et sécurité"
description: "Classer des traces, reconnaître une donnée personnelle, choisir le bon droit et la bonne parade, repérer un faux message, et lire deux courts programmes Python."
level: iai
chapter: "6 · Traces, droits et sécurité"
icon: "clipboard-list"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Moyen**. La plupart se font par écrit : la réponse se rédige dans la zone prévue, puis elle est relue et validée. Deux exercices partent d'un programme Python déjà écrit, à lire, à exécuter puis à modifier ou à compléter.
Chaque exercice propose des indices à ouvrir un par un.
Dans les exercices Python, les noms de variables demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="iai-c6-exercices" courseTitle="Traces, droits et sécurité">

<ExerciseSection id="iai-c6-1-1" label="1.1 [Introduction] - Les traces de RenaRun" type="lecture">
<Enonce>
### Les traces de RenaRun

RenaRun est une application fictive de course à pied. Pour chaque information qu'elle conserve, indiquer s'il s'agit d'une trace **déclarée**, **enregistrée** ou **déduite**.

1. Le prénom et le poids saisis à l'inscription.
2. Le tracé GPS de chaque sortie.
3. L'heure de début et de fin de chaque sortie.
4. « Coureuse régulière du dimanche matin ».
5. Le commentaire « Trop dur, la côte ! » écrit après une course.
6. Le rythme cardiaque mesuré par la montre connectée.
7. « Habite probablement près du parc des Saules ».
8. « Niveau estimé : débutante, en progrès ».

<PostIt>

- **déclarée** : saisie par l'utilisateur (formulaire, texte, photo publiée)
- **enregistrée** : collectée automatiquement (position, heure, clic, capteur)
- **déduite** : calculée par le service à partir des autres traces

</PostIt>

<Indices>
<Indice>

Se demander pour chaque ligne : l'utilisatrice a-t-elle tapé quelque chose ? Sinon, un capteur ou l'application l'a-t-il mesuré directement ?

</Indice>
<Indice>

Une phrase qui commence par « probablement », « estimé » ou qui résume une habitude est le résultat d'un calcul.

</Indice>
</Indices>

<Correction>

1. Déclarée. 2. Enregistrée. 3. Enregistrée. 4. Déduite (des heures des sorties). 5. Déclarée. 6. Enregistrée (capteur de la montre). 7. Déduite (des points de départ des tracés). 8. Déduite (des rythmes et des distances).

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-1-2" label="1.2 [Introduction] - Personnelle ou non ?" type="lecture">
<Enonce>
### Personnelle ou non ?

Pour chaque information, dire s'il s'agit d'une **donnée personnelle**, et justifier en une phrase.

1. La température moyenne à Vulpeville en novembre.
2. Le numéro d'immatriculation d'une voiture.
3. L'adresse IP d'une box Internet familiale.
4. Le nombre d'élèves du lycée des Trois-Chênes.
5. Une photo de classe publiée sur un réseau social.
6. Le pseudo `nina_grimpe`.
7. Une liste de positions horodatées d'un téléphone, sans aucun nom.
8. La recette du gâteau aux noix de la cantine.

<PostIt>

- **donnée personnelle** : se rapporte à une personne identifiée ou identifiable
- directement : nom, photo du visage
- indirectement : numéro, identifiant, adresse IP, recoupement de plusieurs informations

</PostIt>

<Indices>
<Indice>

La question n'est pas « y a-t-il un nom ? », mais « peut-on remonter à une personne précise ? ».

</Indice>
<Indice>

Une suite de positions montre où dort le téléphone : le domicile désigne très peu de personnes.

</Indice>
</Indices>

<Correction>

1. Non : elle ne concerne aucune personne. 2. Oui : le fichier des immatriculations relie le numéro au propriétaire. 3. Oui : le fournisseur d'accès sait quel abonnement l'utilisait. 4. Non : c'est un total, qui ne désigne personne. 5. Oui : les visages identifient directement les élèves. 6. Oui : il désigne un compte, donc une personne. 7. Oui : le recoupement (domicile, établissement) identifie la personne. 8. Non.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-1-3" label="1.3 [Introduction] - Quel droit exercer ?" type="lecture">
<Enonce>
### Quel droit exercer ?

Pour chaque situation, indiquer le droit du RGPD à exercer : **accès**, **rectification**, **opposition** ou **effacement**.

1. Le site de la médiathèque a mal orthographié le nom de Nina sur sa carte.
2. Nina veut savoir tout ce qu'une application de jeux conserve sur elle.
3. Un magasin envoie chaque semaine des publicités par SMS ; Nina n'en veut plus, mais garde sa carte de fidélité.
4. Nina n'utilise plus un ancien forum et veut que ses messages disparaissent.
5. Une application de musique affiche la date de naissance 2001 au lieu de 2011.
6. Nina veut obtenir la liste des positions enregistrées par une application de cartes.

<PostIt>

- **accès** : savoir quelles données sont détenues, en obtenir une copie
- **rectification** : faire corriger une donnée fausse
- **opposition** : refuser un usage précis (publicité, par exemple)
- **effacement** : faire supprimer des données

</PostIt>

<Indices>
<Indice>

Repérer le verbe de la situation : savoir, corriger, refuser, supprimer.

</Indice>
<Indice>

En situation 3, Nina ne veut rien supprimer : elle refuse seulement un usage de son numéro.

</Indice>
</Indices>

<Correction>

1. Rectification. 2. Accès. 3. Opposition (à la prospection commerciale). 4. Effacement. 5. Rectification. 6. Accès.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-1-4" label="1.4 [Introduction] - Stockée ou en circulation ?" type="lecture">
<Enonce>
### Stockée ou en circulation ?

Pour chaque donnée, dire s'il s'agit d'une **donnée stockée** ou d'un **flux**.

1. Un fichier de cours enregistré sur une clé USB.
2. Une vidéo en train d'être regardée en ligne.
3. Les messages conservés dans la mémoire d'un téléphone.
4. Un courriel en cours d'envoi.
5. Les photos rangées sur le serveur d'un service en ligne.
6. Le numéro de carte bancaire saisi sur un site marchand, au moment où il part vers le serveur.

Puis répondre : lequel de ces cas le cadenas de HTTPS protège-t-il ?

<PostIt>

- **donnée stockée** : enregistrée sur un support (mémoire, disque, serveur)
- **flux** : donnée en train de circuler sur un réseau
- HTTPS chiffre les flux entre le navigateur et le serveur

</PostIt>

<Indices>
<Indice>

Se demander si la donnée est « posée quelque part » ou « en train de voyager ».

</Indice>
<Indice>

Une donnée qui circule devient stockée en arrivant : les photos du cas 5 ont voyagé, mais elles sont maintenant rangées sur le serveur.

</Indice>
</Indices>

<Correction>

1. Stockée. 2. Flux. 3. Stockée. 4. Flux. 5. Stockée. 6. Flux.
Le cadenas HTTPS protège les cas 2 et 6 (ainsi que le cas 4 si la messagerie utilise une connexion chiffrée) : il chiffre les données pendant leur trajet entre le navigateur et le serveur.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-2-1" label="2.1 [Facile] - Une parade par menace" type="lecture">
<Enonce>
### Une parade par menace

Pour chaque situation, choisir la parade qui protège et justifier en une phrase : **sauvegarde**, **chiffrement des données stockées**, **double authentification** ou **chiffrement des flux**.

1. Le disque dur de l'ordinateur familial tombe en panne.
2. Un pirate a trouvé le mot de passe du compte de messagerie de Nina dans une fuite de données.
3. Nina consulte ses notes depuis le Wi-Fi gratuit d'une gare.
4. L'ordinateur portable de Nina est volé dans le bus.
5. Un logiciel malveillant rend illisibles tous les fichiers et réclame de l'argent.
6. Quelqu'un essaie de se connecter au compte ENT de Nina en devinant son mot de passe.

<PostIt>

- perte des fichiers → **sauvegarde**
- vol de l'appareil → **chiffrement des données stockées**
- prise de contrôle d'un compte → **double authentification**
- interception pendant le trajet → **chiffrement des flux**

</PostIt>

<Indices>
<Indice>

Se demander d'abord ce qui est atteint : les fichiers eux-mêmes, l'appareil, le compte ou le trajet.

</Indice>
<Indice>

Dans la situation 5, les fichiers ne sont pas volés mais rendus inutilisables : c'est une perte.

</Indice>
</Indices>

<Correction>

1. Sauvegarde : les fichiers sont perdus, seule une copie les rend. 2. Double authentification : le mot de passe seul ne suffit plus. 3. Chiffrement des flux : ce qui circule sur ce Wi-Fi partagé reste illisible. 4. Chiffrement des données stockées : le voleur ne peut pas lire le disque. 5. Sauvegarde, faite avant l'attaque et rangée à part. 6. Double authentification : même deviné, le mot de passe ne suffit pas.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-2-2" label="2.2 [Facile] - Les témoins d'une visite" type="python">
<Enonce>
### Les témoins d'une visite

Après une visite sur le site fictif `vulpesport.example`, le navigateur contient ces témoins de connexion. Le programme chargé dans l'éditeur compte ceux qui ont été déposés par un **tiers**, c'est-à-dire par un autre domaine que le site visité.

```python
site = 'vulpesport.example'
temoins = [
    ('panier', 'vulpesport.example'),
    ('session', 'vulpesport.example'),
    ('id_pub', 'pubtrack.example'),
    ('langue', 'vulpesport.example'),
    ('visiteur', 'mesure-audience.example'),
    ('interets', 'pubtrack.example'),
]
tiers = 0
for nom, domaine in temoins:
    if domaine != site:
        print('Témoin tiers :', nom, 'déposé par', domaine)
        tiers = tiers + 1
print(tiers, 'témoins tiers sur', len(temoins))
```

1. **Prédire** sur papier ce que le programme affiche.
2. **Exécuter** pour vérifier.
3. **Modifier** le programme pour qu'il compte aussi, dans une variable `internes`, les témoins déposés par le site visité, et qu'il affiche à la fin une ligne de la forme `3 témoins internes`.

<PostIt>

- `for nom, domaine in temoins:` : chaque couple de la liste, l'un après l'autre
- `!=` : différent de ; `==` : égal à
- `else:` : ce qui se fait quand la condition du `if` est fausse
- un compteur part de 0 **avant** la boucle et augmente de 1 dans la boucle

</PostIt>

<Indices>
<Indice>

Un témoin est interne quand son domaine est le site visité : c'est exactement le cas où le `if` est faux.

</Indice>
<Indice>

Créer `internes = 0` à côté de `tiers = 0`, puis ajouter un `else:` dans la boucle.

</Indice>
<Indice>

```text
internes ← 0
tiers ← 0
POUR CHAQUE (nom, domaine) DANS temoins
    SI domaine ≠ site
        AFFICHER "Témoin tiers :", nom, "déposé par", domaine
        tiers ← tiers + 1
    SINON
        internes ← internes + 1
FIN POUR
AFFICHER tiers, "témoins tiers sur", nombre de témoins
AFFICHER internes, "témoins internes"
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction : trois lignes « Témoin tiers » (id_pub, visiteur, interets), puis « 3 témoins tiers sur 6 »
site = 'vulpesport.example'
temoins = [
    ('panier', 'vulpesport.example'),
    ('session', 'vulpesport.example'),
    ('id_pub', 'pubtrack.example'),
    ('langue', 'vulpesport.example'),
    ('visiteur', 'mesure-audience.example'),
    ('interets', 'pubtrack.example'),
]
tiers = 0
internes = 0
for nom, domaine in temoins:
    if domaine != site:
        print('Témoin tiers :', nom, 'déposé par', domaine)
        tiers = tiers + 1
    else:
        internes = internes + 1
print(tiers, 'témoins tiers sur', len(temoins))
print(internes, 'témoins internes')
```

</Correction>
</Enonce>
<CodeDepart>

```python
site = 'vulpesport.example'
temoins = [
    ('panier', 'vulpesport.example'),
    ('session', 'vulpesport.example'),
    ('id_pub', 'pubtrack.example'),
    ('langue', 'vulpesport.example'),
    ('visiteur', 'mesure-audience.example'),
    ('interets', 'pubtrack.example'),
]
tiers = 0
for nom, domaine in temoins:
    if domaine != site:
        print('Témoin tiers :', nom, 'déposé par', domaine)
        tiers = tiers + 1
print(tiers, 'témoins tiers sur', len(temoins))
```

</CodeDepart>
<Verification>

```python
assert tiers == 3, "Le compteur tiers vaut toujours 3."
assert internes == 3, "La variable internes compte les 3 témoins déposés par vulpesport.example."
assert "3 témoins tiers sur 6" in SORTIE, "La ligne « 3 témoins tiers sur 6 » s'affiche toujours."
assert "3 témoins internes" in SORTIE, "Une ligne « 3 témoins internes » s'affiche à la fin."
assert SORTIE.count("Témoin tiers :") == 3, "Seuls les trois témoins tiers sont détaillés."
assert len(temoins) == 6, "La liste des témoins reste la même."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c6-2-3" label="2.3 [Facile] - Une demande à compléter" type="lecture">
<Enonce>
### Une demande à compléter

Compléter la demande ci-dessous en choisissant, pour chaque trou, un mot ou une expression de la liste : **responsable de traitement**, **effacement**, **17**, **un mois**, **CNIL**, **mineure**, **positions**, **pseudo**.

> Objet : demande d'(1) de données personnelles
>
> À l'attention du (2) de l'application VulpeMusique.
>
> Mon (3) est nina_grimpe. En application de l'article (4) du RGPD, je demande l'effacement de l'historique de mes (5) et de mes écoutes. J'étais (6) lors de leur collecte.
>
> Merci de confirmer l'effacement par écrit dans le délai d'(7) prévu par le règlement.

Puis répondre : vers quel organisme Nina peut-elle se tourner si VulpeMusique ne répond pas ? C'est le mot (8).

<PostIt>

- le **responsable de traitement** décide pourquoi et comment les données sont utilisées
- droit à l'effacement : article 17 du RGPD
- réponse attendue sous un mois ; sinon, plainte auprès de la CNIL

</PostIt>

<Indices>
<Indice>

Les trous 2 et 3 désignent des personnes ou des comptes : l'organisme qui reçoit la demande, et le moyen de retrouver le compte de Nina.

</Indice>
<Indice>

Le trou 6 rappelle une règle renforcée du droit à l'effacement en France.

</Indice>
</Indices>

<Correction>

(1) effacement ; (2) responsable de traitement ; (3) pseudo ; (4) 17 ; (5) positions ; (6) mineure ; (7) un mois ; (8) CNIL.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-2-4" label="2.4 [Facile] - Un SMS trop généreux" type="lecture">
<Enonce>
### Un SMS trop généreux

Nina reçoit ce SMS. La carte et la ville sont fictives.

> De : +33 6 00 00 00 77
>
> Carte Jeunes Vulpeville : vos 50 € de crédit culture expirent CE SOIR. Pour les conserver, mettez a jour vos coordonnées bancaires ici : `cartejeunes-vulpeville.credit-maj.com`

1. Relever au moins quatre indices d'hameçonnage.
2. Que cherche à obtenir l'auteur du message ?
3. Que faire de ce SMS ?

<PostIt>

- indices : expéditeur, lien, urgence, demande inhabituelle, offre trop belle, forme
- l'adresse réelle d'un lien se lit **avant** de l'ouvrir
- un SMS frauduleux se signale en le transférant au 33700

</PostIt>

<Indices>
<Indice>

Lire l'adresse du lien de droite à gauche : le domaine qui compte est celui juste avant `.com`.

</Indice>
<Indice>

Un organisme qui verse un crédit n'a aucune raison de demander des coordonnées bancaires par SMS.

</Indice>
</Indices>

<Correction>

1. Numéro inconnu ; lien vers `credit-maj.com`, qui n'est pas le site de la ville ; urgence (« CE SOIR », majuscules) ; demande de coordonnées bancaires ; gain mis en avant (50 €) ; faute (« a jour »). 2. Les coordonnées bancaires de Nina. 3. Ne pas cliquer ; le signaler en le transférant au 33700, puis le supprimer ; en cas de doute, vérifier son crédit en allant soi-même sur le site officiel de la carte.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-3-1" label="3.1 [Moyen] - Ce que sait l'application météo" type="lecture">
<Enonce>
### Ce que sait l'application météo

Une application météo gratuite et fictive, MétéoRenard, a l'autorisation de localiser le téléphone en permanence. Elle enregistre une position toutes les 15 minutes, l'heure à laquelle l'application est ouverte et le modèle du téléphone. L'utilisateur n'a rien saisi.

1. Classer ces trois informations parmi les traces déclarées, enregistrées ou déduites.
2. Proposer trois traces **déduites** que MétéoRenard peut calculer à partir d'elles, en expliquant chaque calcul.
3. Pourquoi une application météo a-t-elle intérêt à conserver ces données, alors qu'elle est gratuite ?
4. Quel réglage du téléphone limite ces traces sans empêcher d'obtenir la météo ?

<Indices>
<Indice>

Une position toutes les 15 minutes, c'est près de 100 positions par jour : de quoi repérer la nuit, la semaine, les week-ends.

</Indice>
<Indice>

Pour la question 3, penser à qui achète de l'information sur les habitudes des personnes.

</Indice>
</Indices>

<Correction>

1. Les trois sont des traces enregistrées. 2. Exemples : le domicile (lieu des positions de nuit), le lieu d'études ou de travail (positions en semaine, en journée), les trajets habituels et les moyens de transport (vitesse entre deux positions), les heures de réveil (première ouverture de l'application), le niveau de revenu supposé (modèle du téléphone, quartier). 3. Ces traces ont une valeur commerciale : elles permettent de cibler la publicité, ou peuvent être vendues à des partenaires. 4. N'autoriser la localisation que pendant l'utilisation de l'application, ou choisir une ville à la main au lieu de la position.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-3-2" label="3.2 [Moyen] - Le domicile probable" type="python">
<Enonce>
### Le domicile probable

Le programme chargé dans l'éditeur calcule le domicile probable d'un téléphone : la moyenne des positions enregistrées la nuit. Les positions sont données en mètres sur le plan de Vulpeville.

```python
positions = [
    ('22:40', 421, -336), ('08:05', 1247, 646), ('00:30', 418, -334),
    ('12:35', 1241, 651), ('23:50', 420, -328), ('17:15', 153, -116),
    ('03:10', 422, -330),
]

def est_la_nuit(heure):
    return heure < '06:00'

nuit = []
for heure, x, y in positions:
    if est_la_nuit(heure):
        nuit.append((x, y))

somme_x = 0
somme_y = 0
for x, y in nuit:
    somme_x = somme_x + x
    somme_y = somme_y + y
domicile = (round(somme_x / len(nuit)), round(somme_y / len(nuit)))
print('Positions de nuit :', len(nuit))
print('Domicile probable :', domicile)
```

1. **Prédire** les deux lignes affichées.
2. **Exécuter** pour vérifier.
3. **Compléter** la fonction `est_la_nuit` : la nuit commence à 21 h et finit à 6 h. Exécuter de nouveau : combien de positions de nuit, et quel domicile ?
4. Le domicile change-t-il beaucoup ? Que montre ce résultat sur le nombre de positions nécessaires pour trouver un domicile ? (Répondre en commentaire dans le programme.)

<Indices>
<Indice>

Les heures sont des textes de cinq caractères : `'21:00' <= '22:40'` est vrai, comme pour des nombres.

</Indice>
<Indice>

Une heure est « de nuit » si elle est avant 6 h **ou** à partir de 21 h : les deux tests se relient par `or`.

</Indice>
<Indice>

```text
FONCTION est_la_nuit(heure)
    RENVOYER (heure < "06:00") OU (heure ≥ "21:00")
FIN FONCTION
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction du programme d'origine : 2 positions de nuit, domicile (420, -332)
# Après correction : 4 positions de nuit, domicile (420, -332) ; deux positions de nuit suffisaient déjà.
positions = [
    ('22:40', 421, -336), ('08:05', 1247, 646), ('00:30', 418, -334),
    ('12:35', 1241, 651), ('23:50', 420, -328), ('17:15', 153, -116),
    ('03:10', 422, -330),
]

def est_la_nuit(heure):
    return heure < '06:00' or heure >= '21:00'

nuit = []
for heure, x, y in positions:
    if est_la_nuit(heure):
        nuit.append((x, y))

somme_x = 0
somme_y = 0
for x, y in nuit:
    somme_x = somme_x + x
    somme_y = somme_y + y
domicile = (round(somme_x / len(nuit)), round(somme_y / len(nuit)))
print('Positions de nuit :', len(nuit))
print('Domicile probable :', domicile)
```

</Correction>
</Enonce>
<CodeDepart>

```python
positions = [
    ('22:40', 421, -336), ('08:05', 1247, 646), ('00:30', 418, -334),
    ('12:35', 1241, 651), ('23:50', 420, -328), ('17:15', 153, -116),
    ('03:10', 422, -330),
]

def est_la_nuit(heure):
    return heure < '06:00'

nuit = []
for heure, x, y in positions:
    if est_la_nuit(heure):
        nuit.append((x, y))

somme_x = 0
somme_y = 0
for x, y in nuit:
    somme_x = somme_x + x
    somme_y = somme_y + y
domicile = (round(somme_x / len(nuit)), round(somme_y / len(nuit)))
print('Positions de nuit :', len(nuit))
print('Domicile probable :', domicile)
```

</CodeDepart>
<Verification>

```python
assert est_la_nuit('22:40') and est_la_nuit('21:00') and est_la_nuit('00:30') and est_la_nuit('05:59'), "21 h, 22 h 40, minuit et demi et 5 h 59 sont des heures de nuit."
assert not est_la_nuit('06:00') and not est_la_nuit('12:35') and not est_la_nuit('20:59'), "6 h, midi et 20 h 59 ne sont pas des heures de nuit."
assert len(nuit) == 4, "Quatre positions sont enregistrées la nuit."
assert domicile == (420, -332), "Le domicile probable est (420, -332)."
assert "Positions de nuit : 4" in SORTIE, "Le programme affiche « Positions de nuit : 4 »."
assert len(positions) == 7, "La liste des positions reste la même."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c6-3-3" label="3.3 [Moyen] - Le plan de protection" type="lecture">
<Enonce>
### Le plan de protection

La famille de Nina possède : un ordinateur familial avec dix ans de photos, jamais sauvegardé ; le téléphone de Nina, sans code de verrouillage ; un compte de messagerie protégé par le mot de passe `renard2011`, utilisé aussi sur trois autres sites ; une habitude, faire ses achats en ligne depuis le Wi-Fi de la gare.

1. Pour chacun de ces quatre points, nommer la menace principale et la parade qui y répond.
2. Classer ces quatre mesures de la plus urgente à la moins urgente pour cette famille, en justifiant le premier choix.
3. Le père de Nina affirme : « Avec un bon antivirus et HTTPS, tout est protégé. » Donner deux situations de la liste où ce n'est pas le cas.

<Indices>
<Indice>

Un mot de passe réutilisé sur plusieurs sites tombe dès que l'un d'eux se fait pirater : penser à ce qui empêche alors la connexion.

</Indice>
<Indice>

Pour l'urgence, se demander quelle perte serait impossible à réparer.

</Indice>
</Indices>

<Correction>

1. Ordinateur familial : perte (panne, vol, logiciel malveillant) → sauvegarde sur un autre support, rangé ailleurs. Téléphone : vol → code de verrouillage, qui active le chiffrement des données stockées. Messagerie : prise de contrôle du compte → double authentification (et un mot de passe différent pour chaque site). Achats depuis le Wi-Fi de la gare : interception → chiffrement des flux, vérifier le cadenas HTTPS, ou attendre une connexion sûre.
2. Exemple : la sauvegarde d'abord, car dix ans de photos perdues ne se récupèrent jamais ; puis la double authentification, car la messagerie sert à réinitialiser les autres comptes ; puis le code du téléphone ; puis l'attention au cadenas.
3. HTTPS ne rend pas les photos si le disque tombe en panne ; il n'empêche pas non plus la connexion d'un pirate qui a trouvé `renard2011` dans une fuite. Un antivirus ne protège ni contre la perte d'un téléphone non sauvegardé, ni contre la lecture d'un téléphone volé sans code.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c6-3-4" label="3.4 [Moyen] - Réglage ou demande écrite ?" type="lecture">
<Enonce>
### Réglage ou demande écrite ?

L'application fictive VulpeMusique propose ces réglages : « Télécharger mes données », « Modifier mon profil », « Publicité personnalisée : activée », « Supprimer mon compte ».

1. Pour chaque situation, dire si un réglage suffit (lequel ?) ou s'il faut une demande écrite au responsable de traitement.
   - a. Nina veut une copie de tout ce que VulpeMusique conserve sur elle.
   - b. Nina ne veut plus de publicités choisies d'après ses écoutes.
   - c. Nina garde son compte, mais veut faire supprimer le profil « humeur : souvent triste le soir » calculé d'après ses écoutes.
   - d. Nina quitte définitivement le service.
2. Expliquer pourquoi le profil de la situation c est particulièrement délicat.
3. Rédiger, en cinq lignes au plus, la demande de la situation c.

<Indices>
<Indice>

Les réglages couvrent rarement les traces déduites : elles n'apparaissent pas à l'écran.

</Indice>
<Indice>

Une demande complète précise l'identité, le droit et son article, les données visées, et demande une confirmation sous un mois.

</Indice>
</Indices>

<Correction>

1. a. Réglage « Télécharger mes données » (accès). b. Réglage « Publicité personnalisée » à désactiver (opposition). c. Demande écrite : aucun réglage ne permet d'effacer un profil calculé. d. Réglage « Supprimer mon compte » (effacement).
2. C'est une trace déduite qui touche à l'état psychologique, proche d'une donnée de santé : elle peut être fausse, et pourrait servir à cibler des publicités au moment où la personne est fragile.
3. Exemple : « À l'attention du responsable de traitement de VulpeMusique. Titulaire du compte nina_grimpe, je demande, en application de l'article 17 du RGPD, l'effacement du profil "humeur" calculé à partir de mes écoutes, ainsi que de toute donnée qui en découle. Je conserve mon compte. Merci de me confirmer cet effacement par écrit dans un délai d'un mois. Nina, le 2 décembre 2026. »

</Correction>
</Enonce>
</ExerciseSection>

</ExerciseTabs>
