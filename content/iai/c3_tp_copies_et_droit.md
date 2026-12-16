---
title: "TP : copies, suppression et droit applicable"
description: "Lister les copies d'une photo partagée, repérer celles qui restent après une demande de suppression, puis déterminer à quel droit sont soumises les données de plusieurs applications."
level: iai
chapter: "3 · Le voyage d'une donnée"
icon: "scale"
prerequisites: []
audience: apercu
---

La photo du renard est arrivée dans le centre de données. Trois jours plus tard, Léa regrette de l'avoir publiée et la supprime. Ce TP cherche ce qui reste vraiment, puis se demande à quelles règles obéissent les copies restantes : celles du pays où elles sont stockées, celles du pays de l'entreprise qui les contrôle, ou les deux.

## Objectifs

- Lister les copies potentielles d'une donnée partagée sur un réseau social.
- Repérer celles qui peuvent subsister malgré une demande de suppression, et expliquer pourquoi.
- Déterminer quel droit s'applique aux données d'une application à partir de leur lieu d'hébergement et de l'organisation qui les contrôle.

## Partie 1 : la photo supprimée

### La chronologie

Le réseau social « Terrier » est imaginaire, mais son fonctionnement est celui des grands réseaux sociaux.

| Heure | Ce qui se passe |
|---|---|
| Lundi 18 h 00 | Léa prend la photo. Le téléphone l'enregistre et l'envoie automatiquement vers le service de sauvegarde en ligne du fabricant du téléphone. |
| 18 h 02 | Léa publie la photo sur Terrier. Terrier la stocke en **quatre tailles** (originale, grand écran, petit écran, vignette), en **trois exemplaires**, dans trois centres de données différents. |
| 18 h 03 | Les abonnés de Léa affichent la photo. Pour aller plus vite, des serveurs de **cache** proches de chez eux en gardent une copie. Chaque téléphone qui l'affiche la garde aussi un moment dans sa mémoire. |
| 18 h 05 | Sam télécharge la photo. Inès en fait une capture d'écran et l'envoie dans un groupe de messagerie de douze personnes. |
| Lundi 23 h 00 | Terrier fait sa **sauvegarde** quotidienne de toutes les publications. |
| Jeudi 10 h 00 | Léa supprime la publication et demande à Terrier d'effacer la photo. |

Extrait de la politique de confidentialité de Terrier :

> **Suppression des contenus**
> Les publications supprimées sont effacées des serveurs principaux sous 48 heures et de leurs répliques sous 7 jours. Les copies en cache expirent sous 24 heures. Les sauvegardes sont conservées 30 jours, puis effacées.

### Questions

1. Recopier et compléter le tableau ci-dessous en listant **toutes** les copies de la photo qui ont existé, au moins dix lignes. Pour chacune, indiquer qui la contrôle, sa sorte (transit, réplication, sauvegarde, ou copie faite par une personne) et ce qu'elle devient après la demande de Léa.

| Copie | Où se trouve-t-elle ? | Qui la contrôle ? | Sorte de copie | Après la demande de suppression |
|---|---|---|---|---|
| Photo d'origine | Téléphone de Léa | Léa | (copie d'origine) | Reste, sauf si Léa l'efface elle-même |
| | | | | |

2. Le jeudi suivant, une semaine après la demande, quelles copies existent encore ? Et un mois et demi après ?
3. Quelles copies la demande adressée à Terrier ne peut-elle **jamais** atteindre ? Pourquoi ?
4. Pourquoi Terrier garde-t-il des sauvegardes 30 jours, alors que Léa demande l'effacement ? Citer un cas où cette sauvegarde rend service à Léa.
5. Une application promet des messages « éphémères », qui disparaissent après lecture. Le message disparaît-il vraiment ? Justifier à l'aide du tableau.

<ReflectionInput label="Réponses aux questions 2 à 5" placeholder="2. … 3. … 4. … 5. …" />

<Indices>
<Indice>

Penser aux trois sortes de copies du cours : **transit** (cache, mémoire des téléphones qui affichent la photo), **réplication** (les trois exemplaires), **sauvegarde** (la copie de 23 h, et celle du fabricant du téléphone). Puis aux copies faites par des personnes : téléchargement, capture, groupe de messagerie.

</Indice>
<Indice>

Chez Terrier : 4 tailles × 3 exemplaires = 12 copies sur les serveurs, plus les caches et la sauvegarde. Hors de Terrier : la sauvegarde du fabricant, la copie de Sam, la capture d'Inès et les douze copies du groupe de messagerie.

</Indice>
<Indice>

Exemple de réponse à la question 3 : la copie de Sam, la capture d'Inès, les copies du groupe de messagerie et la sauvegarde automatique du téléphone sont contrôlées par d'autres personnes ou d'autres entreprises que Terrier. Une demande adressée à Terrier ne les concerne pas : il faudrait s'adresser à chacune d'elles, et les captures d'écran échappent à tout contrôle.

</Indice>
</Indices>

## Partie 2 : à quel droit obéissent les données ?

Deux questions décident du droit applicable :

- **Où** les données sont-elles hébergées ? Le droit du pays où se trouvent les machines s'applique.
- **Qui** les contrôle ? L'organisation doit respecter le droit du pays dont elle relève, même pour des données stockées ailleurs.

Pour toutes les applications utilisées en Europe, le **RGPD** s'applique aux données des personnes qui se trouvent dans l'Union européenne. Une loi américaine, le *Cloud Act*, permet aux autorités des États-Unis de demander des données à une entreprise américaine, même si ces données sont stockées hors des États-Unis.

### Trois fiches d'applications

Les applications sont imaginaires.

| | Carnet de route | Terrier | Pixel Express |
|---|---|---|---|
| Usage | Agenda et cahier de textes | Réseau social de photos | Retouche de photos en ligne |
| Organisation qui contrôle les données | Entreprise française, siège à Lyon | Entreprise américaine, siège en Californie | Entreprise d'un pays hors de l'Union européenne, appelé ici « pays X » |
| Lieu d'hébergement | Centre de données à Roubaix (France), chez un hébergeur français | Centre de données à Dublin (Irlande) pour les utilisateurs européens | Centre de données dans le pays X |
| Utilisateurs | Élèves et familles en France | Monde entier | Monde entier |

6. Pour chaque application, indiquer quels droits peuvent s'appliquer aux données d'un utilisateur français, en justifiant par le lieu d'hébergement et par l'organisation.
7. Pour laquelle de ces applications un utilisateur français aurait-il le plus de mal à faire respecter une demande de suppression ? Pourquoi ?
8. Reprendre le schéma du TP précédent : les centres de données CD1 et CD2 sont à Paris et à Francfort. Quel droit s'applique si le réseau social est contrôlé par une entreprise française ? Par une entreprise américaine ?

<ReflectionInput label="Réponses aux questions 6 à 8" />

<Indices>
<Indice>

Carnet de route : un seul pays en jeu, la France, dans l'Union européenne. Terrier : les machines sont en Irlande, mais l'entreprise est américaine. Pixel Express : ni les machines ni l'entreprise ne sont dans l'Union européenne.

</Indice>
<Indice>

Exemple de réponse pour Terrier : les données sont hébergées en Irlande, donc soumises au droit irlandais et au RGPD ; l'entreprise est américaine, donc les autorités américaines peuvent lui demander ces données. Deux droits s'appliquent en même temps.

</Indice>
</Indices>

## Partie 3 : où vivent les outils de la classe ?

Les **mentions légales** et la **politique de confidentialité** d'un service indiquent qui le contrôle et, souvent, où il est hébergé. Exemple : d'après ses [mentions légales](/mentions-legales), ce site est servi par des entreprises américaines, et les comptes et travaux sont hébergés en Irlande, sur l'infrastructure d'Amazon.

9. Choisir trois outils utilisés au lycée ou dans la classe (espace numérique de travail, vie scolaire, messagerie, outil de visioconférence, ce site…). Pour chacun, chercher dans ses mentions légales l'organisation qui le contrôle et le lieu d'hébergement, puis compléter :

| Outil | Organisation | Pays de l'organisation | Lieu d'hébergement | Droits applicables |
|---|---|---|---|---|
| Ce site (comptes et travaux) | | | Irlande | |
| | | | | |

Quand une information est introuvable, l'écrire : c'est déjà une réponse.

## Partie 4 : et si l'accès était coupé ?

Scénario : demain, l'entreprise qui héberge les photos de Léa coupe l'accès depuis l'Europe, à la suite d'un conflit commercial.

10. Qu'est-ce qui s'arrête pour Léa ? Pour ses abonnés ? Pour un lycée qui utiliserait ce service pour ses photos de classe ?
11. Quelles précautions auraient limité les dégâts ? Penser aux copies locales, aux formats ouverts du chapitre 2 et au choix de l'hébergeur.
12. Expliquer en deux phrases, avec cet exemple, ce que signifient **souveraineté numérique** et **dépendance**.

<ReflectionInput label="Réponses aux questions 10 à 12" />
