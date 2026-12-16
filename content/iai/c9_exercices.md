---
title: "Fiche d'exercices : Le coût du numérique"
description: "Classer des impacts, lire des estimations, reconnaître l'obsolescence, distinguer efficacité et sobriété, et lire un court programme sur la durée de vie d'un téléphone."
level: iai
chapter: "9 · Le coût du numérique"
icon: "clipboard-list"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Moyen**. La plupart demandent une réponse écrite, en quelques lignes ; un seul exercice utilise Python, pour lire, exécuter et compléter un programme déjà écrit.
Chaque exercice propose des indices à ouvrir un par un : le dernier donne la méthode (ou le pseudo-code) qui mène à la réponse.
Toutes les valeurs chiffrées sont des **estimations fournies à titre d'exemple**, arrondies : aucun calcul d'empreinte n'est demandé.

<ExerciseTabs courseId="iai-c9-exercices" courseTitle="Le coût du numérique">

<ExerciseSection id="iai-c9-1-1" label="1.1 [Introduction] - Directs ou indirects ?" type="autre">
<Enonce>
### Directs ou indirects ?

Un service de visioconférence est utilisé par un lycée. Classer chacun des six impacts en **direct**, **indirect positif** ou **indirect négatif**.

1. Les serveurs qui transmettent les images consomment de l'électricité.
2. Une réunion de parents se fait à distance : vingt trajets en voiture sont évités.
3. Des casques et des webcams sont fabriqués pour équiper les salles.
4. Le refroidissement du centre de données consomme de l'eau.
5. Une conférence à l'autre bout du monde, suivie à distance, évite un aller-retour en avion.
6. Les réunions à distance étant faciles à organiser, leur nombre double, et chacun achète un deuxième écran.

<PostIt>

- **impact direct** : cycle de vie des équipements mobilisés (fabrication, électricité d'utilisation, fin de vie)
- **impact indirect** : conséquence de l'utilisation sur une **autre** activité
- un impact indirect peut être **positif** (impact évité) ou **négatif** (impact ajouté)

</PostIt>

<Indices>
<Indice>

Se demander pour chaque phrase : parle-t-elle d'un **équipement** du service (serveur, casque, câble) ou d'une **autre activité** (trajet, achat) ?

</Indice>
<Indice>

Pour un impact indirect, se demander si l'utilisation du service **évite** quelque chose ou en **ajoute**.

</Indice>
<Indice>

```text
POUR chaque impact
    SI il concerne la fabrication, l'électricité ou la fin de vie d'un équipement du service
        ALORS direct
    SINON SI il évite un impact ailleurs
        ALORS indirect positif
    SINON
        indirect négatif
FIN POUR
```

</Indice>
</Indices>

<Correction>

Directs : 1, 3, 4. Indirects positifs : 2, 5. Indirect négatif : 6 (c'est aussi un effet rebond : le service, plus facile, est davantage utilisé, et des équipements s'ajoutent).

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c9-1-2" label="1.2 [Introduction] - Quelle obsolescence ?" type="autre">
<Enonce>
### Quelle obsolescence ?

Pour chaque situation, indiquer le type d'obsolescence : **matérielle**, **logicielle** ou **culturelle**. Préciser si l'une d'elles pourrait relever de l'**obsolescence programmée**, et à quelle condition.

1. Une tablette de six ans fonctionne, mais l'application de la banque refuse désormais de s'installer.
2. Un téléphone de deux ans est remplacé parce qu'un nouveau modèle a trois capteurs photo au lieu de deux.
3. La batterie d'un ordinateur portable ne tient plus qu'une demi-heure ; elle est collée et ne peut pas être changée.
4. Une imprimante affiche « cartouche vide » et refuse d'imprimer alors qu'il reste de l'encre.

<PostIt>

- **matérielle** : une pièce tombe en panne et ne se répare pas
- **logicielle** : plus de mises à jour, les applications ne s'installent plus
- **culturelle** : l'appareil marche, mais un modèle plus récent donne envie de changer
- **obsolescence programmée** : réduction **volontaire** de la durée de vie par le fabricant ; un délit en France depuis 2015

</PostIt>

<Indices>
<Indice>

L'appareil fonctionne-t-il encore ? Si oui, l'obsolescence n'est pas matérielle.

</Indice>
<Indice>

Pour parler d'obsolescence programmée, il faut une **intention** du fabricant de raccourcir la durée de vie, et pouvoir la prouver.

</Indice>
<Indice>

```text
SI une pièce est en panne et ne se répare pas
    ALORS matérielle
SINON SI c'est un logiciel qui empêche l'usage
    ALORS logicielle
SINON
    culturelle
SI le fabricant a voulu ce blocage ou cette panne
    ALORS obsolescence programmée (à prouver)
```

</Indice>
</Indices>

<Correction>

1. Logicielle.
2. Culturelle.
3. Matérielle ; une batterie collée rend la réparation difficile, ce qui raccourcit la durée de vie.
4. Logicielle, puisque c'est le programme de l'imprimante qui bloque. Si le fabricant a volontairement réglé ce blocage pour faire acheter des cartouches plus tôt, ce serait de l'obsolescence programmée, à condition de pouvoir le prouver.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c9-2-1" label="2.1 [Facile] - Lire un tableau d'estimations" type="autre">
<Enonce>
### Lire un tableau d'estimations

Voici des estimations fournies à titre d'exemple, pour la **fabrication** de deux équipements.

| Indicateur | Ordinateur portable | Tablette |
|---|---|---|
| Énergie (kWh) | 800 | 300 |
| Matières extraites (kg) | 300 | 100 |
| Empreinte carbone (kg CO₂e) | 150 | 60 |

1. Pour chaque indicateur, lequel des deux équipements a l'impact le plus faible ?
2. Une affirmation circule : « La tablette est meilleure pour l'environnement, donc il faut toujours choisir une tablette. » Donner deux raisons pour lesquelles cette conclusion va trop loin.
3. Que signifie l'unité « kg CO₂e » ?

<PostIt>

- comparer **indicateur par indicateur**, sans en oublier
- vérifier que les deux équipements rendent **le même service**
- une estimation n'est pas une mesure exacte
- **kg CO₂e** : kilogrammes d'équivalent CO₂

</PostIt>

<Indices>
<Indice>

Pour la question 2, penser à ce que permet un ordinateur et pas une tablette, et à ce que le tableau ne contient pas.

</Indice>
<Indice>

Le tableau ne compte que la fabrication : que se passe-t-il si la tablette est remplacée deux fois plus souvent ?

</Indice>
<Indice>

```text
POUR chaque indicateur
    NOTER l'équipement dont la valeur est la plus petite
FIN POUR
CRITIQUER la conclusion :
    - le service rendu est-il le même ?
    - quelles étapes ou quels indicateurs manquent ?
    - la durée d'utilisation est-elle la même ?
```

</Indice>
</Indices>

<Correction>

1. La tablette a l'impact le plus faible pour les trois indicateurs.
2. Les deux appareils ne rendent pas le même service (clavier, logiciels, travail long) ; le tableau ne compte que la fabrication, ni l'utilisation ni la durée de vie : une tablette remplacée deux fois plus souvent peut peser autant ; l'eau n'est pas indiquée ; ce sont des estimations, qui varient selon les modèles.
3. Kilogrammes d'équivalent CO₂ : tous les gaz à effet de serre émis, comptés comme la quantité de dioxyde de carbone qui réchaufferait autant le climat.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c9-2-2" label="2.2 [Facile] - Efficacité ou sobriété ?" type="autre">
<Enonce>
### Efficacité ou sobriété ?

Classer chaque mesure en **efficacité** ou **sobriété**.

1. Un centre de données installe un refroidissement qui consomme deux fois moins d'électricité.
2. Une famille décide de ne garder qu'un téléviseur au lieu de deux.
3. Un fournisseur répond aux questions simples avec un modèle de langue plus petit, qui calcule moins pour une réponse de même qualité.
4. Un lycée garde ses ordinateurs huit ans au lieu de cinq.
5. Une plateforme vidéo adopte un format qui compresse mieux, à qualité égale.
6. Avant de poser une question à un agent conversationnel, vérifier si un dictionnaire ou une recherche classique suffit.

Choisir ensuite **deux mesures d'efficacité** de la liste et proposer, pour chacune, un **effet rebond** possible.

<PostIt>

- **efficacité** : le **même service**, avec un impact moindre
- **sobriété** : réduire les impacts **dans l'absolu**, en changeant les usages ou les besoins
- **effet rebond** : la hausse de l'utilisation qui suit un gain d'efficacité et l'annule en partie, ou plus

</PostIt>

<Indices>
<Indice>

Le service rendu reste-t-il exactement le même ? Si oui, il s'agit plutôt d'efficacité.

</Indice>
<Indice>

Pour un effet rebond, se demander : si ce service devient moins coûteux ou plus facile, va-t-on l'utiliser davantage ?

</Indice>
<Indice>

```text
POUR chaque mesure
    SI le service est identique et l'outil consomme moins
        ALORS efficacité
    SINON SI on change l'usage ou le besoin
        ALORS sobriété
FIN POUR
POUR deux mesures d'efficacité
    IMAGINER ce qui augmente quand le service coûte moins
FIN POUR
```

</Indice>
</Indices>

<Correction>

Efficacité : 1, 3, 5. Sobriété : 2, 4, 6.

Effets rebond possibles : 1, le centre de données, moins cher à faire fonctionner, accueille davantage de serveurs ; 3, les demandes coûtant moins, l'agent est intégré partout et les demandes se multiplient ; 5, la plateforme profite du gain pour passer ses vidéos en définition plus haute.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c9-3-1" label="3.1 [Moyen] - Garder son téléphone plus longtemps" type="python">
<Enonce>
### Garder son téléphone plus longtemps

Le programme chargé dans l'éditeur répartit l'empreinte carbone d'un smartphone neuf sur sa durée d'utilisation. Les valeurs sont des estimations d'exemple : 40 kg CO₂e pour la fabrication, 0,3 kg CO₂e par année d'utilisation en France.

```python
fabrication = 40
usage = 0.3
annees = 2
par_an = (fabrication + usage * annees) / annees
print("Gardé", annees, "an(s) :", round(par_an, 1), "kg CO2e par an")
```

1. **Prédire** sur papier ce qu'affiche le programme, puis l'exécuter pour vérifier.
2. **Compléter** le programme pour qu'il affiche une ligne pour chaque durée de **1 à 6 ans**, à l'aide d'une boucle `for`. Garder les noms `fabrication`, `usage` et `par_an`.
3. Comment évolue l'empreinte par année quand la durée augmente ? Quelle partie du calcul explique cette baisse ? Répondre en commentaire à la fin du programme.

<PostIt>

- `range(a, b)` : les entiers de `a` à `b - 1`
- le bloc répété est décalé sous le `for`
```python
for annees in range(..., ...):
    ...
```

</PostIt>

<Indices>
<Indice>

La ligne `annees = 2` disparaît : c'est la boucle qui donne ses valeurs à `annees`.

</Indice>
<Indice>

Pour aller de 1 à 6, la fin du `range` doit être `7`. Le calcul de `par_an` et le `print` sont décalés sous le `for`.

</Indice>
<Indice>

```text
fabrication ← 40
usage ← 0,3
POUR annees ALLANT DE 1 À 6
    par_an ← (fabrication + usage × annees) / annees
    AFFICHER "Gardé", annees, "an(s) :", par_an arrondi au dixième, "kg CO2e par an"
FIN POUR
```

</Indice>
</Indices>

<Correction>

```python
fabrication = 40
usage = 0.3
for annees in range(1, 7):
    par_an = (fabrication + usage * annees) / annees
    print("Gardé", annees, "an(s) :", round(par_an, 1), "kg CO2e par an")
# L'empreinte par année baisse fortement : de 40,3 pour 1 an à 7 pour 6 ans.
# La fabrication n'est comptée qu'une fois : elle se partage sur plus d'années,
# alors que l'utilisation n'ajoute que 0,3 par an.
```

Prédiction de la question 1 : `Gardé 2 an(s) : 20.3 kg CO2e par an`.

</Correction>
</Enonce>
<CodeDepart>

```python
fabrication = 40
usage = 0.3
annees = 2
par_an = (fabrication + usage * annees) / annees
print("Gardé", annees, "an(s) :", round(par_an, 1), "kg CO2e par an")
```

</CodeDepart>
<Verification>

```python
lignes = [l.strip() for l in SORTIE.strip().splitlines() if l.strip()]
assert len(lignes) == 6, "Six lignes s'affichent, une par durée de 1 à 6 ans."
valeurs = [float(l.split(":")[1].split("kg")[0]) for l in lignes]
assert valeurs == [40.3, 20.3, 13.6, 10.3, 8.3, 7.0], "Les valeurs par an vont de 40.3 (1 an) à 7.0 (6 ans)."
assert lignes[0].startswith("Gardé 1 an") and lignes[-1].startswith("Gardé 6 an"), "Les durées vont de 1 à 6 ans, dans l'ordre."
assert "for" in PROGRAMME, "Une boucle for répète le calcul."
assert fabrication == 40 and usage == 0.3, "Les estimations de départ restent les mêmes."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c9-3-2" label="3.2 [Moyen] - Une demande ou une recherche ?" type="autre">
<Enonce>
### Une demande ou une recherche ?

Voici des fourchettes d'estimations, fournies à titre d'exemple, pour l'électricité consommée pendant l'usage.

| Usage (une fois) | Énergie (Wh) |
|---|---|
| Une recherche sur un moteur de recherche | 0,03 à 0,3 |
| Une demande à un agent conversationnel, réponse courte | 0,3 à 3 |
| Une demande à un agent conversationnel, réponse longue avec raisonnement détaillé | 3 à 30 |

1. D'après ces fourchettes, une demande courte à un agent consomme de l'ordre de combien de recherches classiques ?
2. Pourquoi une réponse longue consomme-t-elle davantage ? Utiliser le mot **jeton**.
3. Ces fourchettes ne comptent ni l'**entraînement** du modèle ni la **fabrication** des serveurs. Expliquer ce que ces deux étapes mobilisent.
4. Rédiger un conseil d'usage de deux phrases : l'une relevant de l'**efficacité**, l'autre de la **sobriété**.

<PostIt>

- un système d'IA mobilise des ressources pour son **entraînement** et à chaque **utilisation**
- la réponse est produite **jeton par jeton**, et chaque jeton demande un très grand nombre d'opérations
- comparer les bornes basses entre elles, et les bornes hautes entre elles

</PostIt>

<Indices>
<Indice>

Comparer 0,03 et 0,3, puis 0,3 et 3 : par combien faut-il multiplier ?

</Indice>
<Indice>

L'entraînement se fait une fois, mais pendant des semaines, sur des milliers de processeurs spécialisés, dans des centres de données.

</Indice>
<Indice>

```text
COMPARER les bornes de la recherche et de la demande courte
EXPLIQUER le lien entre longueur de la réponse, nombre de jetons et calcul
CITER pour l'entraînement et la fabrication : énergie, eau de refroidissement, métaux des puces
ÉCRIRE un conseil d'efficacité (même service, moins d'impact) et un conseil de sobriété (moins d'usages)
```

</Indice>
</Indices>

<Correction>

1. De l'ordre de **dix** recherches : chaque borne est multipliée par 10. Ce rapport reste une estimation, très incertaine.
2. La réponse est produite jeton par jeton, et chaque jeton demande un très grand nombre d'opérations : plus la réponse a de jetons, plus le modèle calcule.
3. L'entraînement mobilise de l'électricité pendant des semaines, de l'eau pour refroidir les serveurs, et des processeurs spécialisés. La fabrication des serveurs et des puces mobilise des métaux, de l'eau très pure et beaucoup d'énergie.
4. Exemple : « Rédiger une demande précise du premier coup plutôt que de multiplier les essais (efficacité). Pour une date, une définition ou un calcul, utiliser une recherche classique, un dictionnaire ou une calculatrice (sobriété). »

</Correction>
</Enonce>
</ExerciseSection>

</ExerciseTabs>
