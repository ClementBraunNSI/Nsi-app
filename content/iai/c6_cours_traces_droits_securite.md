---
title: "Traces, droits et sécurité"
description: "Les traces qu'une application recueille, les droits de chacun sur ses données personnelles et les parades contre les principales menaces."
level: iai
chapter: "6 · Traces, droits et sécurité"
icon: "shield"
prerequisites: []
audience: apercu
---

# Traces, droits et sécurité

Renardgram est un réseau social de partage de photos, inventé pour ce chapitre. Un fichier a fuité : l'export complet du compte de Nina, 15 ans, en Seconde à Vulpeville, une ville tout aussi fictive. On y trouve ce qu'elle a écrit, mais aussi ce que l'application a noté sans le lui demander, et même ce qu'elle a calculé à son sujet.

Ce chapitre suit l'enquête en trois temps : comprendre d'où viennent ces informations, faire valoir les droits de Nina sur ses données, puis protéger ce qui peut l'être.

## Les traces numériques

> **Définition : trace numérique**
> Une **trace numérique** est une information laissée, volontairement ou non, lors de l'utilisation d'un appareil ou d'un service numérique, et conservée par ce service.

Toutes les traces ne naissent pas de la même façon. On en distingue trois sortes.

> **Définition : traces déclarées, enregistrées, déduites**
> Une trace **déclarée** est saisie par l'utilisateur lui-même : un nom, une date de naissance, une publication. Une trace **enregistrée** est collectée automatiquement pendant l'utilisation : une position, une heure de connexion, un clic, une durée de visionnage. Une trace **déduite** est calculée par le service à partir des autres : un domicile probable, des centres d'intérêt, des habitudes.

| Sorte de trace | Qui la produit ? | Exemples dans l'export de Nina |
|----------------|------------------|--------------------------------|
| **Déclarée** | L'utilisatrice, en remplissant un champ | Pseudo, date de naissance, biographie, texte des publications |
| **Enregistrée** | L'application, automatiquement | Heures de connexion, positions, vidéos regardées et durée, recherches |
| **Déduite** | Un calcul du service | Domicile probable, lycée probable, centres d'intérêt, tranche d'âge estimée |

Les traces déclarées sont connues de l'utilisateur, puisqu'il les a saisies. Les traces enregistrées passent souvent inaperçues. Les traces déduites n'apparaissent presque jamais à l'écran : elles ne sont visibles que dans un export du compte. Une déduction peut être fausse. Dans l'export de Nina, la tranche d'âge estimée est « 18-24 ans », alors qu'elle a déclaré sa date de naissance. Le service s'en sert pourtant pour choisir les publicités qu'il lui montre.

### Les témoins de connexion (cookies)

> **Définition : témoin de connexion (cookie)**
> Un **témoin de connexion**, ou **cookie**, est un petit fichier texte déposé sur l'appareil par un site visité. Il permet de garder une information d'une page à l'autre, comme le contenu d'un panier, une connexion ou une préférence de langue.

Tous les témoins ne servent pas le site consulté. Certains, déposés par des tiers (régies publicitaires, outils de mesure d'audience), suivent l'internaute de site en site pour construire un profil publicitaire. C'est pour cela qu'une paire de chaussures poursuit l'internaute après une visite sur un site de sport.

Le témoin lui-même est une trace **enregistrée** : l'internaute n'a rien saisi. Le profil construit à partir des sites visités (« intéressé par le sport et les voyages ») est une trace **déduite**. En Europe, les témoins qui ne sont pas indispensables au fonctionnement du site ne peuvent être déposés qu'avec l'accord de l'internaute, et refuser doit être aussi simple qu'accepter.

Dans le simulateur ci-dessous, visiter quelques sites puis observer les témoins qui s'accumulent et ce qu'ils révèlent.

<CookieManager />

### La géolocalisation

Un téléphone se géolocalise plusieurs fois par jour, souvent sans qu'on le lui demande : par GPS, mais aussi grâce aux réseaux Wi-Fi et aux antennes de téléphonie qui l'entourent. Chaque position, associée à une date et une heure, est une trace **enregistrée**. Une photo en contient souvent une aussi : ses métadonnées gardent les coordonnées du lieu de la prise de vue, sauf si la localisation de l'appareil photo est désactivée.

Une position isolée dit peu de choses. Une suite de positions horodatées en dit beaucoup. Le lieu où le téléphone passe la nuit est très probablement le domicile. Celui où il reste en semaine, de 8 h à 17 h, est l'établissement scolaire ou le lieu de travail. Les lieux qui reviennent le même jour chaque semaine révèlent une activité. Ces conclusions sont des traces **déduites**, obtenues sans que la personne ait rien déclaré.

![Plan d'une ville avec trois lieux horodatés : une maison de 23 h à 7 h, un lycée de 8 h à 17 h, une salle d'escalade le mercredi à 14 h](/content/iai/c6-traces-geolocalisation.png)

*Trois lieux qui reviennent, avec leurs horaires, suffisent à déduire le domicile, le lycée et l'activité du mercredi. Illustration générée par IA pour ce cours.*

### À quoi servent ces traces ?

Ces données ont une **valeur commerciale**. Un service gratuit gagne en général de l'argent en vendant à des annonceurs l'attention de ses utilisateurs, et les traces permettent de cibler la publicité : montrer des chaussons d'escalade à une grimpeuse rapporte plus qu'une publicité au hasard. Les mêmes traces alimentent les algorithmes de recommandation vus au chapitre précédent.

Elles posent aussi un **risque de surveillance**. Rassemblées, elles décrivent les habitudes d'une personne : où elle dort, où elle étudie, à quelle heure elle sort. Une entreprise peut les conserver longtemps, une fuite peut les rendre publiques, un proche malveillant peut s'en servir pour suivre quelqu'un à la trace.

## Données personnelles et droits

> **Définition : donnée personnelle**
> Une **donnée personnelle** est une information qui se rapporte à une personne physique identifiée ou identifiable, directement (nom, photo du visage) ou indirectement (numéro de téléphone, adresse IP, identifiant de compte, suite de positions).

Une information qui ne contient aucun nom peut donc être personnelle. « Élève de Seconde au lycée des Trois-Chênes, grimpe le mercredi à la salle Roc'Vulpe, habite le quartier des Tilleuls » : très peu de personnes correspondent à cette description. Le recoupement suffit à identifier quelqu'un. Certaines données, comme celles qui concernent la santé, les opinions ou la religion, sont dites **sensibles** et sont encore plus protégées.

### Le RGPD

> **Définition : RGPD**
> Le **règlement général sur la protection des données** (RGPD) s'applique depuis 2018 dans toute l'Union européenne. Il encadre la collecte et l'usage des données personnelles, et donne des droits aux personnes concernées. En France, il complète la loi Informatique et libertés de 1978.

Le règlement s'impose à tout organisme qui traite les données de personnes situées dans l'Union européenne, même si cet organisme est installé ailleurs. Il n'interdit pas de collecter des données, mais il en fixe les conditions : collecter seulement ce qui est nécessaire, pour un but annoncé, pendant une durée limitée, et demander l'accord de la personne pour certains usages comme la publicité ciblée. En France, un mineur peut donner seul cet accord à partir de 15 ans, l'âge de la **majorité numérique**. Avant, l'accord d'un parent est nécessaire.

> **Définition : responsable de traitement**
> Le **responsable de traitement** est l'organisme qui décide pourquoi et comment des données personnelles sont collectées et utilisées. Pour les données de Nina, c'est la société qui édite Renardgram. C'est à lui que s'adressent les demandes.

### Quatre droits à connaître

| Droit | Ce qu'il permet | Exemple pour Nina |
|-------|-----------------|-------------------|
| **Accès** | Savoir quelles données un organisme détient sur soi, et en obtenir une copie | L'export du compte, demandé dans les réglages |
| **Rectification** | Faire corriger une donnée inexacte ou incomplète | La tranche d'âge « 18-24 ans » est fausse |
| **Opposition** | Refuser qu'une donnée serve à un usage précis ; pour la publicité, sans avoir à se justifier | Refuser le profilage publicitaire |
| **Effacement** | Faire supprimer des données, par exemple quand elles ne sont plus nécessaires ou que l'accord est retiré | Faire supprimer l'historique des positions et le domicile probable |

Le droit à l'effacement est renforcé pour les données collectées quand la personne était mineure : en France, le responsable de traitement doit alors les effacer dans les meilleurs délais.

Le schéma ci-dessous reprend ces droits, avec un exemple pour chacun. Il présente aussi le droit à la portabilité, qui permet de récupérer ses données pour les transférer vers un autre service.

<RgpdRights />

### Exercer ses droits

Il existe deux chemins.

Le premier passe par les **réglages de l'application** : la plupart des services proposent de télécharger ses informations (droit d'accès), de modifier son profil (rectification), de désactiver la publicité personnalisée ou la localisation (opposition), de supprimer un historique ou le compte entier (effacement). C'est le plus rapide, mais les réglages ne couvrent pas tout. Une trace déduite, par exemple, n'y apparaît presque jamais.

Le second est une **demande écrite au responsable de traitement**, par courrier, par courriel ou par le formulaire indiqué dans la politique de confidentialité du service. La demande précise l'identité de la personne, le droit exercé, les données visées, et demande une confirmation. Le responsable doit répondre dans un délai d'un mois, prolongeable de deux mois si la demande est complexe. Sans réponse, ou en cas de refus injustifié, il est possible de porter plainte auprès de la **CNIL** (Commission nationale de l'informatique et des libertés), l'autorité française chargée de faire respecter ces règles.

## Protéger ses données : menaces et parades

Il n'existe pas de protection universelle. Pour choisir la bonne mesure, il faut d'abord savoir ce qui est menacé : les fichiers eux-mêmes, l'appareil, le compte, ou les données pendant leur trajet sur le réseau.

> **Définition : données stockées et flux**
> Les **données stockées** sont enregistrées sur un support : la mémoire d'un téléphone, le disque d'un ordinateur, un serveur. Les **flux** sont des données en train de circuler sur un réseau, entre un appareil et un serveur par exemple.

> **Définition : chiffrement**
> Le **chiffrement** transforme des données en une suite illisible pour qui ne possède pas la clé. Seul le détenteur de la clé peut retrouver les données d'origine : on dit qu'il les **déchiffre**. Le détail des calculs n'est pas étudié ici.

![Machine Enigma dans sa boîte en bois, avec son clavier et ses lampes](/content/iai/c6-enigma.jpg)

*La machine Enigma, utilisée par l'armée allemande pendant la Seconde Guerre mondiale pour chiffrer ses messages. Sa clé changeait chaque jour ; des mathématiciens polonais, puis l'équipe britannique de Bletchley Park, dont Alan Turing, sont parvenus à déchiffrer une grande partie des messages. Photo : gouvernement des États-Unis, domaine public (Wikimedia Commons).*

### Le chiffrement des données stockées

Les téléphones récents chiffrent leur mémoire dès qu'un code de verrouillage est défini, et la plupart des ordinateurs proposent de chiffrer leur disque. Si l'appareil est volé, le voleur a l'objet, mais pas les photos ni les messages : sans le code, ils restent illisibles. Le chiffrement ne rend pas les fichiers pour autant : un téléphone perdu reste perdu, avec tout ce qu'il contient.

### Le chiffrement des flux

En HTTP, les données circulent en clair. Quelqu'un placé sur le chemin, sur le même Wi-Fi par exemple, peut les lire. **HTTPS** ajoute un chiffrement (le S signifie *secure*), si bien que seuls le client et le serveur peuvent lire le contenu. Le cadenas dans la barre d'adresse signale cette protection. Certaines messageries vont plus loin et chiffrent les messages **de bout en bout** : seuls les appareils de l'expéditeur et du destinataire ont la clé, pas même le serveur qui les transmet.

Le simulateur ci-dessous montre ce qu'un intermédiaire peut voir selon que le cadenas est là ou non. On appelle ce genre d'écoute une attaque de l'homme du milieu.

<HttpsSimulator />

Le chiffrement des flux protège le trajet, pas l'arrivée : une fois sur le serveur, les données sont déchiffrées. Tant que le cadenas n'apparaît pas, il ne faut saisir ni mot de passe ni numéro de carte.

### La double authentification

> **Définition : authentification à deux facteurs**
> L'**authentification à deux facteurs**, ou **double authentification**, demande de prouver son identité avec deux éléments de natures différentes : quelque chose que l'on sait (un mot de passe), quelque chose que l'on possède (un téléphone, une clé de sécurité) ou quelque chose que l'on est (une empreinte digitale).

Un mot de passe peut être deviné, réutilisé sur un site qui se fait pirater, ou saisi sur une fausse page. Le simulateur ci-dessous montre qu'un mot de passe court est trouvé en essayant toutes les combinaisons.

<PasswordCracker />

Avec la double authentification, le mot de passe ne suffit plus : il faut aussi un code à usage unique, reçu par SMS ou affiché par une application sur le téléphone du titulaire. Un attaquant qui a volé le mot de passe reste bloqué. Ce code ne se communique jamais, à personne : un service sérieux ne le demande pas.

### La sauvegarde

> **Définition : sauvegarde**
> Une **sauvegarde** est une copie des données, faite régulièrement sur un autre support ou dans un autre lieu, qui permet de les retrouver (les **restaurer**) si l'original disparaît.

La sauvegarde est la seule parade contre la **perte** : panne, chute dans l'eau, vol, logiciel malveillant qui rend les fichiers illisibles. Elle doit être faite avant l'incident et rangée ailleurs : un disque de sauvegarde transporté dans le même sac que l'ordinateur disparaît avec lui.

### À chaque menace sa parade

| Menace | Ce qui est atteint | Parade |
|--------|--------------------|--------|
| Perte, panne ou destruction de l'appareil | Les fichiers eux-mêmes | **Sauvegarde** |
| Vol de l'appareil | Les données stockées dedans | **Chiffrement des données stockées** |
| Prise de contrôle d'un compte | Le compte en ligne | **Double authentification** |
| Interception sur le réseau | Les données pendant le trajet | **Chiffrement des flux** |

Chaque parade ne protège que contre sa menace. Un téléphone chiffré mais jamais sauvegardé garde ses photos secrètes… jusqu'au jour où il tombe dans une rivière. Les mesures se complètent.

<MenaceParade />

## L'hameçonnage

> **Définition : hameçonnage**
> L'**hameçonnage** (en anglais *phishing*) est une attaque qui utilise un faux message, courriel, SMS ou message privé, imitant un organisme connu, pour pousser la victime à cliquer sur un lien, à saisir un mot de passe ou des coordonnées bancaires, ou à payer.

L'hameçonnage n'exploite pas une faille technique, mais une **erreur humaine**. Le chiffrement n'y peut rien, puisque la victime donne elle-même l'information au bon destinataire… qui est l'attaquant. La double authentification limite les dégâts, tant que le code reçu n'est pas transmis lui aussi.

Plusieurs indices permettent de repérer un faux message. Aucun ne suffit seul, mais leur accumulation doit alerter.

| Indice | Ce qu'il faut regarder |
|--------|------------------------|
| **L'expéditeur** | L'adresse ou le numéro réel, pas seulement le nom affiché : `ent-troischenes.verif-compte.net` n'est pas le site du lycée |
| **Le lien** | L'adresse vers laquelle il mène, visible en survolant le lien ou par un appui long, sans l'ouvrir |
| **L'urgence ou la menace** | « dans les 24 heures », « compte suspendu », « dernier rappel » : la pression empêche de réfléchir |
| **La demande** | Mot de passe, code reçu par SMS, coordonnées bancaires, petit paiement : un service sérieux ne les demande pas ainsi |
| **L'offre trop belle** | Un gain à un concours auquel on n'a pas participé |
| **La forme** | Formule impersonnelle (« Cher utilisateur »), fautes, logo approximatif ; un message soigné peut toutefois être faux |

![Faux SMS sur un téléphone : « Votre colis est bloqué. Payez 1,99 € avant 24 h », suivi d'un lien pris dans un hameçon](/content/iai/c6-hameconnage.png)

*Un faux SMS typique : numéro inconnu, urgence (« avant 24 h »), petit paiement demandé et lien vers un site qui imite un transporteur. Illustration générée par IA pour ce cours.*

Face à un message douteux, quelques réflexes suffisent : ne pas cliquer, ouvrir soi-même l'application ou le site officiel pour vérifier, ne jamais communiquer un code de double authentification. Un SMS frauduleux se signale en le transférant au **33700**. Si un mot de passe a été saisi, il faut le changer tout de suite et activer la double authentification. Le site `cybermalveillance.gouv.fr` aide les victimes.

## À retenir

- Une application recueille des traces **déclarées** (saisies), **enregistrées** (positions, heures, clics, témoins de connexion) et **déduites** par calcul (domicile, habitudes, centres d'intérêt). Ces traces ont une valeur commerciale et posent un risque de surveillance.
- Une **donnée personnelle** se rapporte à une personne identifiée ou identifiable, même sans son nom. Le **RGPD** donne des droits d'**accès**, de **rectification**, d'**opposition** et d'**effacement**, qui s'exercent par les réglages de l'application ou par une demande écrite au **responsable de traitement**, tenu de répondre sous un mois.
- À chaque menace sa parade : **sauvegarde** contre la perte, **chiffrement des données stockées** contre le vol d'un appareil, **double authentification** contre la prise de contrôle d'un compte, **chiffrement des flux** contre l'interception.
- L'**hameçonnage** exploite une erreur humaine. Expéditeur, lien, urgence, demande inhabituelle : les indices se relèvent avant de cliquer.

## Pour s'entraîner

- [TP : l'enquête sur Renardgram](/cours/iai/c6_tp_enquete_renardgram) : classer les traces d'un export de compte et rédiger une demande d'effacement.
- [TP : trente positions pour retrouver Nina](/cours/iai/c6_tp_positions) : déduire un domicile et des habitudes à partir de positions horodatées.
- [TP : menaces, parades et hameçonnage](/cours/iai/c6_tp_menaces_hameconnage) : choisir la bonne protection et déjouer des faux messages.
- [Fiche d'exercices : traces, droits et sécurité](/cours/iai/c6_exercices)
