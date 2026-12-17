---
title: "Le coût du numérique"
description: "Cycle de vie des équipements, impacts directs et indirects, empreinte carbone, obsolescence, efficacité, sobriété et ressources mobilisées par l'IA."
level: iai
chapter: "9 · Le coût du numérique"
icon: "book-open"
prerequisites: []
audience: apercu
---

# Le coût du numérique

On parle du « nuage », de services « dématérialisés », d'une IA « dans le cloud ». Les mots suggèrent que le numérique ne pèse rien. Toute l'année a pourtant montré le contraire : une photo est un fichier de plusieurs millions d'octets (chapitre 1), elle voyage par des câbles et des routeurs jusqu'à un centre de données où elle est copiée plusieurs fois (chapitre 3), chaque traitement demande des opérations (chapitre 4), et un modèle d'IA est réglé par des calculs sur d'immenses quantités de données (chapitres 7 et 8). Tout cela repose sur des objets fabriqués, alimentés en électricité, refroidis, puis jetés.

Ce dernier chapitre fait **le bilan de l'année** : que coûte le numérique à l'environnement, comment le mesurer, et que peut-on y changer ?

## 1. Le cycle de vie d'un équipement

> **Définition**
> Le **cycle de vie** d'un équipement regroupe toutes les étapes de son existence : l'extraction des matières premières, la fabrication des composants, l'assemblage, le transport, l'utilisation, puis la fin de vie (réemploi, recyclage ou déchet).

Un téléphone suit un long parcours avant d'arriver dans une poche, et un autre après l'avoir quittée.

![Cycle de vie d'un téléphone en cinq étapes : extraction, fabrication, transport, utilisation, fin de vie](/content/iai/c9-cycle-de-vie.png)

*Les cinq grandes étapes du cycle de vie d'un téléphone. Illustration générée par IA pour ce cours.*

| Étape | Ce qui s'y passe | Exemples d'impacts |
|---|---|---|
| **Extraction** | Des mines fournissent les métaux : cuivre, or, étain, cobalt et lithium pour la batterie, terres rares pour les aimants du haut-parleur et du vibreur. | Énergie des engins, eau, pollution des sols, conditions de travail |
| **Fabrication** | Les puces sont gravées dans des usines spécialisées, l'écran et la batterie sont produits à part, puis tout est assemblé. | Beaucoup d'électricité, eau très pure, produits chimiques, gaz à fort effet de serre |
| **Transport** | Les composants font plusieurs fois le tour du monde avant l'assemblage, puis l'appareil est livré. | Carburant des navires, des avions, des camions |
| **Utilisation** | L'appareil consomme de l'électricité, ainsi que les réseaux et les centres de données qu'il sollicite. | Électricité, refroidissement des centres de données |
| **Fin de vie** | L'appareil est réparé, revendu, reconditionné, recyclé, ou oublié au fond d'un tiroir. | Déchets électroniques ; le recyclage ne récupère qu'une partie des métaux |

Pour comparer ces impacts, on utilise **plusieurs indicateurs**, chacun avec son unité :

- l'**énergie** consommée, en kilowattheures (kWh) ;
- l'**eau** prélevée, en litres ;
- les **ressources minérales** extraites, en kilogrammes de matières ;
- l'**empreinte carbone**, en kilogrammes d'équivalent CO₂ (voir plus bas).

Un seul indicateur ne suffit pas. Un appareil peut émettre peu de gaz à effet de serre mais demander beaucoup de métaux rares, ou l'inverse. Réduire un impact en en augmentant un autre s'appelle un **transfert d'impact**.

Deux ordres de grandeur, à titre d'exemple, souvent cités par l'ADEME (l'agence publique française de la transition écologique) :

- un téléphone de 200 grammes demande l'extraction de **plusieurs dizaines de kilogrammes** de matières ;
- pour un téléphone utilisé en France, **la majeure partie** de l'empreinte carbone vient de sa **fabrication**, pas de son utilisation.

![Gradins d'une immense mine de cuivre à ciel ouvert, avec des camions minuscules](/content/iai/c9-mine-chuquicamata.jpg)

*La mine de cuivre à ciel ouvert de Chuquicamata, au Chili, l'une des plus grandes du monde : les camions, en bas, paraissent minuscules. Le cuivre se retrouve dans les circuits, les câbles et les chargeurs des appareils. Photo : Diego Delso, CC BY-SA 4.0 (Wikimedia Commons), recadrée.*

La seconde affirmation surprend souvent. Elle s'explique par deux raisons : la fabrication des puces et des écrans demande énormément d'énergie, souvent produite à partir de charbon dans les pays où ont lieu ces étapes, alors que l'électricité française, en grande partie d'origine nucléaire et renouvelable, émet peu de gaz à effet de serre. Le premier levier pour réduire l'impact d'un équipement est donc de **le faire durer**.

Le comparateur ci-dessous met côte à côte deux équipements, fabrication et utilisation comprises, selon quatre indicateurs. Les valeurs sont des estimations d'exemple, arrondies : elles servent à comparer des ordres de grandeur, pas à faire un bilan précis.

<ComparateurImpacts gauche="telephone" droite="telephone-recond" />

## 2. L'empreinte carbone

> **Définition**
> L'**empreinte carbone** d'un objet ou d'un service est la quantité totale de gaz à effet de serre émise sur tout son cycle de vie. Elle s'exprime en **kilogrammes d'équivalent CO₂** (kg CO₂e) : chaque gaz est compté comme la quantité de dioxyde de carbone qui réchaufferait autant le climat.

Le dioxyde de carbone (CO₂) n'est pas le seul gaz émis. La fabrication des puces utilise par exemple des gaz fluorés, dont l'effet sur le climat est des milliers de fois plus fort que celui du CO₂ à masse égale. L'équivalent CO₂ permet de tout additionner dans une seule unité.

Aucun calcul d'empreinte carbone n'est attendu : les valeurs sont fournies par des études. Il faut en revanche savoir les **lire** et les **comparer**, en gardant en tête que ce sont des **estimations**. Deux études sérieuses peuvent donner des valeurs différentes pour le même appareil, selon le modèle étudié, la durée d'utilisation supposée ou ce qui est compté.

Quelques ordres de grandeur, à titre d'exemple :

- en France, d'après les études menées par l'ADEME et l'Arcep (l'autorité de régulation des télécommunications), le numérique représente **quelques pour cent** de l'empreinte carbone du pays, et ce sont les **équipements des utilisateurs** (écrans, ordinateurs, téléphones, télévisions) qui en pèsent la plus grande part ;
- dans le monde, selon l'Agence internationale de l'énergie, les centres de données consomment **de l'ordre de 1 à 2 %** de l'électricité produite, une part qui augmente vite avec le développement de l'IA.

<Quiz
  question="Pour un téléphone utilisé en France, d'où vient la plus grande part de l'empreinte carbone, d'après les estimations publiques ?"
  options={["De la recharge quotidienne de la batterie", "De la fabrication de l'appareil", "Du recyclage en fin de vie", "Des applications installées"]}
  answer={1}
  explanation="La fabrication (extraction des métaux, gravure des puces, écran, assemblage) demande beaucoup d'énergie, souvent produite à partir de charbon. L'électricité française émet peu : la recharge pèse donc peu dans le bilan."
/>

## 3. Impacts directs et impacts indirects

> **Définition**
> Les **impacts directs** d'un service numérique sont ceux du **cycle de vie** des équipements qu'il mobilise : terminaux, réseaux, centres de données, de leur fabrication à leur fin de vie, électricité d'utilisation comprise.
> Les **impacts indirects** sont les conséquences de l'**utilisation** du service sur d'autres activités. Ils peuvent être **positifs** (un impact évité ailleurs) ou **négatifs** (un impact ajouté ailleurs).

Prenons la vidéo à la demande.

| Impact | Direct ou indirect ? |
|---|---|
| Fabrication du téléviseur et de la box | Direct |
| Électricité des serveurs qui stockent et envoient les vidéos | Direct |
| Métaux extraits pour les câbles et les antennes du réseau | Direct |
| Une soirée film à la maison plutôt qu'un trajet en voiture jusqu'au cinéma | Indirect, positif |
| Les publicités affichées avant la vidéo poussent à acheter des objets | Indirect, négatif |
| Le désir d'un écran plus grand pour mieux profiter des séries | Indirect, négatif |

Les impacts indirects sont souvent les plus difficiles à mesurer, et ce sont eux qui alimentent les débats. Une visioconférence qui remplace un aller-retour en avion évite bien plus d'émissions qu'elle n'en produit. Une application de livraison qui multiplie les commandes en ajoute. Le même outil peut avoir des impacts indirects positifs ou négatifs selon **l'usage** qui en est fait.

<Quiz
  question="Un service de cartographie propose un itinéraire plus court et évite un détour en voiture. De quel type d'impact s'agit-il ?"
  options={["Un impact direct négatif", "Un impact direct positif", "Un impact indirect positif", "Ce n'est pas un impact environnemental"]}
  answer={2}
  explanation="Le carburant économisé ne fait pas partie du cycle de vie du téléphone ni des serveurs : c'est une conséquence de l'utilisation du service sur une autre activité, ici favorable."
/>

## 4. L'obsolescence

> **Définition**
> Un équipement devient **obsolète** quand il est remplacé alors qu'il pourrait encore servir, ou qu'il ne peut plus rendre le service attendu.

L'obsolescence prend plusieurs formes :

- **matérielle** : une pièce tombe en panne et la réparation est impossible ou trop chère (batterie collée, écran introuvable) ;
- **logicielle** : le système n'est plus mis à jour, les applications ne s'installent plus, l'appareil devient lent ou dangereux à utiliser ;
- **culturelle** : l'appareil fonctionne, mais un modèle plus récent, plus fin ou plus à la mode donne envie de le remplacer.

> **Définition**
> L'**obsolescence programmée** désigne les techniques par lesquelles un fabricant réduit volontairement la durée de vie d'un produit pour pousser à son remplacement. En France, elle est un **délit** depuis 2015.

La frontière entre obsolescence programmée et simple mauvaise conception est souvent difficile à prouver. Plusieurs mesures cherchent à allonger la durée de vie des appareils : un indice de réparabilité affiché en magasin, l'obligation de proposer des pièces détachées pendant plusieurs années, un chargeur commun (USB-C) dans l'Union européenne.

Puisque la fabrication pèse le plus, garder un appareil plus longtemps, le faire réparer ou acheter un appareil **reconditionné** (réparé, vérifié et remis en vente) réduit fortement ses impacts.

![Sol couvert de cartes électroniques et de débris d'appareils](/content/iai/c9-dechets-electroniques.jpg)

*Déchets électroniques à Agbogbloshie, à Accra (Ghana). Des appareils usagés, venus en partie d'Europe, y étaient démontés et brûlés à l'air libre pour en récupérer les métaux, au prix d'une forte pollution ; le site a été démantelé en 2021. Photo : Muntaka Chasant, CC BY-SA 4.0 (Wikimedia Commons).*

## 5. Efficacité, sobriété et effet rebond

> **Définition**
> L'**efficacité** consiste à rendre **le même service avec un impact moindre** : un processeur qui consomme moins pour le même calcul, un format de vidéo qui compresse mieux, un centre de données mieux refroidi.
> La **sobriété** consiste à **réduire les impacts dans l'absolu**, en changeant les usages ou les besoins : moins d'appareils, gardés plus longtemps, des vidéos en définition plus basse sur un petit écran, renoncer à un usage peu utile.

L'efficacité est une affaire d'ingénieurs : elle améliore les objets et les programmes. La sobriété est une affaire de **choix**, individuels (garder son téléphone, désactiver la lecture automatique des vidéos) ou **collectifs** (lois sur la réparabilité, règles d'achat d'un établissement, conception de services moins gourmands).

Les gains d'efficacité ne suffisent pas toujours, à cause de l'**effet rebond**.

> **Définition**
> L'**effet rebond** désigne la hausse de l'utilisation qui suit un gain d'efficacité, et qui annule tout ou partie de ce gain, parfois davantage.

Les écrans plats consomment beaucoup moins par centimètre carré que les anciens téléviseurs à tube. Mais ils sont devenus plus grands, plus nombreux dans chaque foyer, et allumés plus longtemps. De même, les réseaux plus rapides ont rendu la vidéo en haute définition banale sur téléphone. L'économiste William Stanley Jevons faisait déjà ce constat au XIXᵉ siècle : des machines à vapeur plus économes en charbon avaient fait augmenter la consommation totale de charbon, parce qu'on en installait partout.

<Quiz
  question="Un nouveau format de compression divise par deux la taille des vidéos à qualité égale. Une plateforme en profite pour passer toutes ses vidéos en très haute définition. De quoi s'agit-il ?"
  options={["D'une mesure de sobriété", "D'un effet rebond", "D'un impact indirect positif", "D'obsolescence programmée"]}
  answer={1}
  explanation="La compression est un gain d'efficacité ; la hausse de la définition consomme le gain réalisé, et peut-être davantage : c'est un effet rebond."
/>

## 6. Les ressources mobilisées par un système d'IA

Un système d'IA mobilise des ressources à deux moments.

**L'entraînement.** Les paramètres d'un grand modèle de langue sont réglés à partir de données pendant des semaines, sur des milliers de processeurs spécialisés installés dans des centres de données. Pour les grands modèles dont l'entraînement a été estimé publiquement il y a quelques années, l'électricité consommée était de l'ordre de la consommation annuelle de **plusieurs centaines de foyers** ; les modèles plus récents, plus grands, en demandent davantage, et les fournisseurs publient rarement ces chiffres. S'y ajoutent l'eau utilisée pour refroidir les serveurs et produire l'électricité, et les métaux des puces, renouvelées au bout de quelques années.

**L'utilisation.** Chaque demande à un agent conversationnel fait calculer le modèle : la réponse est produite **jeton par jeton**, et chaque jeton demande un très grand nombre d'opérations (chapitre 8). Une demande coûte donc davantage qu'une recherche classique dans un moteur de recherche, plusieurs fois plus selon la plupart des estimations, avec de grands écarts selon le modèle et la longueur de la réponse. Une image générée, une vidéo ou une réponse avec un long raisonnement coûtent encore plus. Prise seule, une demande pèse peu ; mais des centaines de millions de personnes en envoient chaque jour, si bien qu'au total l'utilisation peut dépasser l'entraînement.

L'IA peut aussi avoir des **impacts indirects positifs** : optimiser la consommation d'un réseau électrique, repérer des fuites d'eau, accélérer certaines recherches scientifiques. Et des **impacts indirects négatifs** : rendre plus efficace la publicité ciblée, ou faciliter la production de contenus en masse.

Le comparateur permet de confronter quelques services courants, avec des fourchettes d'estimations publiques. Les écarts entre le bas et le haut de chaque fourchette rappellent à quel point ces chiffres sont incertains.

<ComparateurImpacts jeu="services" gauche="recherche" droite="agent-court" />

Les deux leviers s'appliquent :

| | Efficacité | Sobriété |
|---|---|---|
| Côté **fournisseur** | Modèles plus petits pour les tâches simples, puces plus économes, centres de données mieux refroidis | Ne pas intégrer un agent conversationnel dans chaque service par défaut |
| Côté **utilisateur** | Une demande précise du premier coup plutôt que dix essais au hasard | Utiliser une recherche classique, une calculatrice ou un dictionnaire quand ils suffisent ; renoncer aux générations inutiles |

L'effet rebond guette aussi l'IA : si chaque demande devient moins coûteuse, les usages se multiplient, et la consommation totale peut augmenter malgré les progrès.

<Quiz
  question="Pour vérifier l'orthographe d'un mot, quel choix relève de la sobriété ?"
  options={["Poser la question à un agent conversationnel plus récent et plus efficace", "Ouvrir un dictionnaire ou faire une recherche classique", "Poser la question trois fois pour comparer les réponses", "Générer une image du mot bien écrit"]}
  answer={1}
  explanation="Le service rendu est le même, mais avec un outil qui mobilise beaucoup moins de calcul. Un modèle plus efficace réduirait l'impact de chaque demande sans remettre en cause l'usage : ce serait de l'efficacité."
/>

## À retenir

- Le **cycle de vie** d'un équipement va de la mine au recyclage. Ses impacts se mesurent avec **plusieurs indicateurs** : énergie, eau, ressources minérales, empreinte carbone.
- L'**empreinte carbone** s'exprime en **kg d'équivalent CO₂**. Les valeurs sont des **estimations** à lire avec prudence.
- Pour un téléphone utilisé en France, la **fabrication** pèse le plus : le faire durer est le premier levier.
- Les **impacts directs** viennent du cycle de vie des équipements ; les **impacts indirects**, positifs ou négatifs, de l'utilisation du service.
- L'**obsolescence** (matérielle, logicielle, culturelle) raccourcit la durée de vie des appareils ; l'**obsolescence programmée** est un délit en France.
- L'**efficacité** réduit l'impact à service égal ; la **sobriété** réduit les impacts dans l'absolu. L'**effet rebond** peut annuler un gain d'efficacité.
- Un système d'IA mobilise des ressources pour son **entraînement** et à chaque **utilisation**.

## Pour pratiquer

- [Activité : De la mine au recyclage](/cours/iai/c9_activite_cycle_de_vie) : le cycle de vie d'un téléphone sur une carte du monde, puis des impacts à classer en directs et indirects.
- [TP : Comparer deux équipements ou deux usages](/cours/iai/c9_tp_comparer_impacts) : des estimations à comparer selon plusieurs indicateurs, dont une demande à un agent conversationnel face à une recherche classique.
- [TP : Le bilan de l'année](/cours/iai/c9_tp_bilan_annee) : le coût de chaque chapitre, une mesure et son effet rebond, un débat entre efficacité et sobriété.
- [Fiche d'exercices : Le coût du numérique](/cours/iai/c9_exercices) : six exercices courts, surtout écrits.
