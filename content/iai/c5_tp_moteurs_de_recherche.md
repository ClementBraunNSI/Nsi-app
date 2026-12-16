---
title: "TP : deux moteurs, une recherche"
description: "Comparer les premiers résultats d'une même recherche sur deux moteurs, repérer les résultats sponsorisés et relier le classement au modèle économique."
level: iai
chapter: "5 · Recommandation et attention"
icon: "search"
prerequisites: []
audience: apercu
---

# Deux moteurs, une recherche

Un moteur de recherche ne montre pas « le Web » : il montre une dizaine de résultats choisis et classés par ses propres règles, entourés de résultats payés par des annonceurs. Ce TP compare ce que deux moteurs différents répondent à la même question, et cherche ce qui explique les différences. Les notions de moteur de recherche et de résultat sponsorisé sont définies dans le [cours](/cours/iai/c5_cours_recommandation_attention).

**Matériel :** un navigateur, deux moteurs de recherche parmi ceux indiqués en classe (par exemple Google, Bing, Qwant, Ecosia ou DuckDuckGo). Les recherches se font sans être connecté à un compte, de préférence dans une fenêtre de navigation privée.

## Partie 1 : repérer les résultats sponsorisés

Voici le début d'une page de résultats fictive, décrite en texte, pour la recherche `chaussures de randonnée`.

1. **Sponsorisé** · Terrier Sport · « Chaussures de rando -40 % · Livraison offerte »
2. **Sponsorisé** · GoupilShop · « Les meilleures chaussures de randonnée 2026 »
3. Un bloc « Produits » avec quatre photos de chaussures, leur prix et le nom de la boutique, sous la mention discrète « Annonces »
4. Un article d'un magazine de montagne : « Bien choisir ses chaussures de randonnée »
5. Une page d'un forum de randonneurs : « Vos avis sur vos chaussures après 500 km »
6. La page d'un fabricant : « Notre gamme randonnée »

Questions :

1. Quels résultats sont sponsorisés ? À quoi les reconnaît-on ?
2. À quelle position apparaît le premier résultat **non** sponsorisé ? Sur un écran de téléphone, qui affiche environ trois résultats, le voit-on sans faire défiler ?
3. Pourquoi l'article de magazine peut-il être plus utile qu'un résultat sponsorisé, alors qu'il apparaît plus bas ?

<Quiz
  question="Pourquoi le résultat « Terrier Sport » est-il en première position ?"
  options={["Parce que c'est la page la plus citée par les autres sites", "Parce que Terrier Sport a payé pour apparaître en tête de cette recherche", "Parce que c'est la page la plus récente", "Parce que le moteur a vérifié que c'était le meilleur prix"]}
  answer={1}
  explanation="La mention « Sponsorisé » indique un emplacement payé par l'annonceur. Sa position ne dit rien de la pertinence ou de la qualité de la page."
/>

## Partie 2 : la même recherche sur deux moteurs

Choisir **une** recherche parmi les suivantes, ou une autre validée en classe : `renard roux alimentation`, `meilleur forfait téléphone`, `réchauffement climatique causes`, `apprendre Python`.

Lancer exactement la même recherche sur les deux moteurs, puis compléter le tableau pour les **cinq premiers résultats non sponsorisés**.

| Position | Moteur 1 : ............ (site) | Moteur 2 : ............ (site) |
|----------|-------------------------------|-------------------------------|
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |

| | Moteur 1 | Moteur 2 |
|---|---|---|
| Nombre de résultats sponsorisés avant le premier résultat non sponsorisé | | |
| Autres blocs (vidéos, produits, cartes, réponse générée…) avant les résultats | | |
| Nombre de sites présents dans les deux listes | | |

1. Les deux listes sont-elles identiques ? Combien de sites sont communs aux cinq premiers résultats ?
2. Un site présent dans les deux listes est-il à la même position ? Proposer une explication à partir du cours : chaque moteur a ses propres critères de classement.
3. Pour la recherche `meilleur forfait téléphone`, il y a en général plus de résultats sponsorisés que pour `renard roux alimentation`. Pourquoi les annonceurs paient-ils davantage pour certaines recherches ?

<ReflectionInput label="Constats de la partie 2" rows={5} />

## Partie 3 : le modèle économique des moteurs

1. Chercher comment chacun des deux moteurs gagne de l'argent (page « À propos » ou « Publicité »). Placer chacun dans un ou plusieurs des trois modèles : abonnement, publicité, exploitation des données.
2. Certains moteurs annoncent ne pas conserver l'historique des recherches. Quel modèle économique cela exclut-il en partie ? Comment ces moteurs se financent-ils alors ?
3. Un moteur financé par la publicité gagne de l'argent quand un résultat sponsorisé est cliqué. Expliquer pourquoi il a intérêt à ce que ces résultats ressemblent le plus possible aux autres. Relier ce constat à la notion d'interface trompeuse.

<ReflectionInput label="Réponses de la partie 3" rows={5} />

## Pour aller plus loin : le classement par les liens

Le principe de départ de Google, PageRank, considère chaque lien comme un vote pour la page qu'il désigne. Dans le simulateur ci-dessous, observer quelle page obtient le meilleur score, puis chercher pourquoi un site pourrait avoir intérêt à obtenir artificiellement beaucoup de liens vers ses pages.

<PageRankVisualizer />

> **À retenir**
> Deux moteurs ne donnent pas les mêmes résultats, ni dans le même ordre, car chacun applique ses propres critères de classement. Les premiers emplacements sont souvent occupés par des résultats sponsorisés, payés par des annonceurs et signalés par une mention discrète. Repérer cette mention et comparer plusieurs moteurs permet de ne pas confondre ce qui est pertinent et ce qui est payé.
