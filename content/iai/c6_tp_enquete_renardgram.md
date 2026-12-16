---
title: "TP : l'enquête sur Renardgram"
description: "Classer les traces d'un export de compte fictif, repérer ce que les réglages permettent, puis rédiger une demande d'effacement."
level: iai
chapter: "6 · Traces, droits et sécurité"
icon: "file-text"
prerequisites: []
audience: apercu
---

# L'enquête sur Renardgram

Renardgram, le réseau social fictif du cours, a laissé fuiter l'export du compte de Nina, 15 ans, élève de Seconde à Vulpeville. Un export est le fichier qu'un service fournit quand un utilisateur exerce son **droit d'accès** : il contient, en principe, tout ce que le service conserve sur lui. L'enquête consiste à comprendre d'où vient chaque information, puis à aider Nina à faire effacer ce qui doit l'être.

Tout est inventé : Nina, Vulpeville, Renardgram, les adresses et les identifiants.

## <Icone nom="file-text" /> Partie 1 : lire l'export

Voici l'export, au format JSON (le format vu au chapitre 2) :

```json
{
  "compte": {
    "pseudo": "nina_grimpe",
    "prenom": "Nina",
    "date_naissance": "2011-03-14",
    "email": "nina.grimpe@courriel.example",
    "telephone": "06 .. .. .. 41",
    "bio": "Escalade, mangas et thé glacé",
    "interets_choisis": ["escalade", "dessin"],
    "date_creation": "2025-09-02 18:41"
  },
  "publications": [
    {
      "date": "2026-11-18 17:32",
      "texte": "Nouvelle voie validée !",
      "photo": "IMG_2231.jpg",
      "lieu_photo": "salle d'escalade Roc'Vulpe, Vulpeville",
      "mentions_j_aime_recues": 48
    }
  ],
  "activite": {
    "connexions": [
      { "date": "2026-11-20 21:14", "adresse_ip": "203.0.113.24", "appareil": "téléphone RV-12" },
      { "date": "2026-11-21 23:02", "adresse_ip": "203.0.113.24", "appareil": "téléphone RV-12" }
    ],
    "videos_regardees": [
      { "titre": "Grimper en dévers : 5 conseils", "vue": "4 min 50 s sur 5 min" },
      { "titre": "Trois jours à Kyoto", "vue": "12 min sur 12 min" }
    ],
    "recherches": ["chaussons escalade", "ramen Vulpeville"],
    "publicites_cliquees": 37,
    "contacts_importes": 212,
    "positions_enregistrees": 3418
  },
  "profil_calcule": {
    "centres_interet": ["escalade", "voyages au Japon", "cuisine asiatique"],
    "tranche_age_estimee": "18-24 ans",
    "domicile_probable": "quartier des Tilleuls, Vulpeville",
    "etablissement_probable": "lycée des Trois-Chênes",
    "heures_actives": "21 h - 23 h 30",
    "profil_annonceurs": "sportive, sensible aux promotions"
  },
  "temoins_partenaires": ["pubtrack.example", "mesure-audience.example"]
}
```

1. Combien de rubriques principales compte cet export ? Laquelle n'apparaît jamais dans l'application elle-même ?
2. Combien de positions de Nina Renardgram a-t-il enregistrées ? Que signifie la ligne `"contacts_importes": 212` pour les amis de Nina, qui n'ont rien demandé ?

<ReflectionInput label="Réponses aux questions 1 et 2" rows="4" />

## <Icone nom="tag" /> Partie 2 : classer chaque trace

Pour chaque information, indiquer s'il s'agit d'une trace **déclarée** (saisie par Nina), **enregistrée** (collectée automatiquement pendant l'utilisation) ou **déduite** (calculée par Renardgram), et préciser d'où elle vient.

| Information | Déclarée, enregistrée ou déduite ? | D'où vient-elle ? |
|-------------|------------------------------------|-------------------|
| `pseudo`, `prenom`, `date_naissance` | | |
| `bio`, `interets_choisis` | | |
| `texte` d'une publication | | |
| `lieu_photo` | | |
| `connexions` (date, adresse IP, appareil) | | |
| `videos_regardees` et durée vue | | |
| `recherches` | | |
| `publicites_cliquees` | | |
| `positions_enregistrees` | | |
| `temoins_partenaires` | | |
| `centres_interet` | | |
| `tranche_age_estimee` | | |
| `domicile_probable` | | |
| `etablissement_probable` | | |
| `heures_actives` | | |
| `profil_annonceurs` | | |

3. Pour quatre traces déduites au choix, retrouver dans l'export les traces enregistrées qui ont pu servir au calcul.
4. `interets_choisis` et `centres_interet` contiennent tous deux « escalade ». Pourquoi ne sont-ils pas de la même sorte ?
5. La tranche d'âge estimée contredit la date de naissance déclarée. Que montre cette erreur sur les traces déduites ? Pourquoi est-elle tout de même gênante pour Nina ?

<ReflectionInput label="Réponses aux questions 3, 4 et 5" rows="7" />

<Indices>
<Indice>

Une trace déclarée suppose que Nina a rempli un champ ou écrit un texte. Si l'application a noté l'information sans qu'elle tape rien, la trace est enregistrée.

</Indice>
<Indice>

Tout ce qui se trouve dans la rubrique `profil_calcule` résulte d'un calcul. Pour le domicile, chercher où le téléphone se trouve la nuit ; pour les heures actives, regarder les heures de connexion.

</Indice>
</Indices>

## <Icone nom="user" /> Partie 3 : des données personnelles ?

6. L'adresse IP `203.0.113.24` ne contient pas le nom de Nina. Est-ce une donnée personnelle ? Justifier à l'aide de la définition du cours.
7. Le `domicile_probable` donne un quartier, pas une adresse. Montrer qu'en le combinant avec deux autres informations de l'export, Nina devient facilement identifiable.

<ReflectionInput label="Réponses aux questions 6 et 7" rows="4" />

## <Icone nom="settings" /> Partie 4 : ce que permettent les réglages

Voici les réglages de confidentialité de Renardgram :

| Chemin dans l'application | État |
|---------------------------|------|
| Paramètres › Compte › Modifier le profil | |
| Paramètres › Confidentialité › Télécharger mes informations | |
| Paramètres › Confidentialité › Localisation des publications | Activée |
| Paramètres › Publicité › Publicité personnalisée | Activée |
| Paramètres › Activité › Effacer l'historique des recherches | |
| Paramètres › Compte › Supprimer mon compte | |

8. Pour chaque réglage, indiquer le droit du RGPD qu'il permet d'exercer : accès, rectification, opposition ou effacement.
9. Nina veut garder son compte. Quelles informations de l'export aucun réglage ne permet-il de corriger ou de supprimer ? Pour celles-là, quel autre chemin reste-t-il ?

<ReflectionInput label="Réponses aux questions 8 et 9" rows="6" />

## <Icone nom="mail" /> Partie 5 : la demande d'effacement

Nina garde son compte, mais veut faire effacer l'historique de ses positions, le lieu de ses photos et tout le profil calculé. Elle s'oppose aussi au profilage publicitaire, et veut faire corriger sa tranche d'âge si elle n'est pas effacée.

Coordonnées du responsable de traitement, indiquées dans la politique de confidentialité :

> Renardgram SAS – Délégué à la protection des données
>
> 12 rue du Terrier, Vulpeville
>
> Courriel : `dpo@renardgram.example`

10. Rédiger, au nom de Nina, la demande adressée au responsable de traitement. Elle doit contenir :

| Élément | Présent ? |
|---------|-----------|
| Le destinataire : le responsable de traitement | |
| L'identité de Nina et le moyen de retrouver son compte (pseudo, adresse électronique) | |
| Le droit exercé, avec son article : effacement (article 17 du RGPD) | |
| La liste précise des données à effacer | |
| L'opposition au profilage publicitaire (article 21) | |
| Le rappel que Nina était mineure lors de la collecte | |
| La demande d'une confirmation écrite dans le délai d'un mois | |
| La date et la signature | |

<ReflectionInput label="Demande d'effacement de Nina" placeholder="Objet : demande d'effacement de données personnelles" rows="16" />

11. Échanger sa demande avec un voisin et vérifier, à l'aide du tableau, qu'aucun élément ne manque. Que faire si Renardgram ne répond pas au bout d'un mois ?

<ReflectionInput label="Réponse à la question 11" rows="3" />

## <Icone nom="lightbulb" /> Pour aller plus loin

La plupart des réseaux sociaux et des messageries proposent, dans leurs réglages, de télécharger ses informations. Chercher où se trouve ce réglage dans une application connue, sans forcément lancer la demande ni partager son contenu. L'export arrive parfois après plusieurs jours : le nombre de rubriques étonne souvent.

<Correction>

**Partie 1.** 1. Quatre rubriques principales (`compte`, `publications`, `activite`, `profil_calcule`), plus la liste `temoins_partenaires`. Le `profil_calcule` n'est jamais affiché dans l'application. 2. 3 418 positions. Les 212 contacts importés viennent du carnet d'adresses du téléphone de Nina : Renardgram détient le nom et le numéro de personnes qui n'ont jamais accepté ses conditions, et peut même les relier entre elles.

**Partie 2.**

| Information | Sorte | Origine |
|-------------|-------|---------|
| `pseudo`, `prenom`, `date_naissance` | Déclarée | Formulaire d'inscription |
| `bio`, `interets_choisis` | Déclarée | Profil rempli par Nina |
| `texte` d'une publication | Déclarée | Écrit par Nina |
| `lieu_photo` | Enregistrée | Géolocalisation du téléphone, ou métadonnées de la photo |
| `connexions` | Enregistrée | Notées par le serveur à chaque connexion |
| `videos_regardees` et durée | Enregistrée | Mesurée par l'application pendant le visionnage |
| `recherches` | Enregistrée | Tapées par Nina, mais conservées automatiquement : elle ne les a pas publiées. On peut défendre « déclarée » si on le justifie |
| `publicites_cliquees` | Enregistrée | Clics comptés |
| `positions_enregistrees` | Enregistrée | Géolocalisation |
| `temoins_partenaires` | Enregistrée | Témoins de connexion déposés par des tiers |
| `centres_interet` | Déduite | Vidéos regardées en entier, recherches, publications |
| `tranche_age_estimee` | Déduite | Comportement comparé à celui d'autres comptes |
| `domicile_probable` | Déduite | Positions de nuit |
| `etablissement_probable` | Déduite | Positions en semaine, en journée |
| `heures_actives` | Déduite | Heures de connexion |
| `profil_annonceurs` | Déduite | Publicités cliquées, centres d'intérêt |

3. Exemples : `domicile_probable` vient des positions de nuit ; `etablissement_probable` des positions en semaine de 8 h à 17 h ; `heures_actives` des dates de connexion (21 h 14, 23 h 02) ; « voyages au Japon » et « cuisine asiatique » de la vidéo sur Kyoto regardée jusqu'au bout et de la recherche « ramen Vulpeville » ; « sensible aux promotions » des 37 publicités cliquées.
4. `interets_choisis` a été coché par Nina à l'inscription : trace déclarée. `centres_interet` a été calculé par Renardgram : trace déduite, même quand le résultat coïncide.
5. Une trace déduite est une estimation, qui peut être fausse. Elle est pourtant utilisée : Nina reçoit des publicités prévues pour des adultes, et ce profil erroné peut être conservé ou partagé. Une donnée inexacte peut faire l'objet d'une demande de rectification.

**Partie 3.** 6. Oui : l'adresse IP permet, avec l'aide du fournisseur d'accès, de retrouver l'abonnement utilisé, donc une personne identifiable indirectement. 7. Quartier des Tilleuls, lycée des Trois-Chênes, salle Roc'Vulpe le mercredi, 15 ans : très peu de personnes réunissent ces critères ; le prénom et la photo achèvent l'identification.

**Partie 4.** 8. Modifier le profil : rectification. Télécharger mes informations : accès. Localisation des publications et publicité personnalisée : opposition (désactiver). Effacer l'historique des recherches et supprimer le compte : effacement. 9. Aucun réglage n'efface les positions déjà enregistrées, le profil calculé, les contacts importés ni ne corrige la tranche d'âge estimée. Il reste la demande écrite au responsable de traitement.

**Partie 5.** Exemple de demande :

> Nina, pseudo nina_grimpe, adresse du compte : nina.grimpe@courriel.example
>
> À l'attention du délégué à la protection des données, Renardgram SAS, 12 rue du Terrier, Vulpeville
>
> Objet : demande d'effacement de données personnelles (article 17 du RGPD)
>
> En application de l'article 17 du RGPD, je demande l'effacement des données suivantes, liées à mon compte : l'historique complet de mes positions, le lieu associé à mes photos, et l'ensemble du profil calculé à mon sujet (centres d'intérêt, tranche d'âge estimée, domicile probable, établissement probable, heures actives, profil annonceurs). J'étais mineure lors de leur collecte.
>
> En application de l'article 21, je m'oppose également à toute utilisation de mes données à des fins de profilage publicitaire. Si la tranche d'âge n'était pas effacée, je demande sa rectification (article 16) : je suis née en 2011.
>
> Je souhaite conserver mon compte. Merci de confirmer par écrit l'effacement de ces données dans le délai d'un mois prévu par le RGPD.
>
> Fait à Vulpeville, le 23 novembre 2026. Nina

11. Sans réponse au bout d'un mois, ou en cas de refus non justifié, porter plainte auprès de la CNIL.
</Correction>
