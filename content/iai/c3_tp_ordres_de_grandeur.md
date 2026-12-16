---
title: "TP : estimer les volumes de données"
description: "Estimer en ordre de grandeur le volume des photos publiées en un jour sur un grand réseau social, puis celui des données d'un modèle de langue, à la main puis avec un programme à modifier."
level: iai
chapter: "3 · Le voyage d'une donnée"
icon: "ruler"
prerequisites: []
audience: apercu
---

Combien de place occupent les photos publiées en un seul jour sur un grand réseau social ? Un disque dur ? Une salle entière ? Ce TP apprend à répondre en **ordre de grandeur** : un résultat juste à un facteur 10 près, obtenu à partir d'hypothèses écrites et arrondies.

## Objectifs

- Utiliser les unités en puissances de 10 (ko, Mo, Go, To, Po).
- Estimer en ordre de grandeur la taille des données à stocker et à traiter par des centres de données, pour une application très utilisée puis pour un système d'IA.
- Lire un programme de calcul, prédire ce qu'il affiche, puis modifier ses hypothèses.

## Rappel des unités

| Unité | Valeur |
|---|---|
| 1 ko | 10³ octets |
| 1 Mo | 10⁶ octets = 1 000 ko |
| 1 Go | 10⁹ octets = 1 000 Mo |
| 1 To | 10¹² octets = 1 000 Go |
| 1 Po | 10¹⁵ octets = 1 000 To |

Pour multiplier deux puissances de 10, on ajoute les exposants : 10⁸ × 10⁶ = 10¹⁴.

## Partie 1 : au jugé

Avant tout calcul, noter une estimation au jugé, sans réfléchir longtemps. Elle sera comparée au résultat à la fin.

<ReflectionInput label="Estimation au jugé : volume des photos publiées en un jour sur un grand réseau social" placeholder="Par exemple : 1 Go ? 1 To ? 1 Po ?" rows="2" />

## Partie 2 : les photos d'un jour, à la main

### Les hypothèses

Les valeurs sont arrondies, pour l'exercice.

| Hypothèse | Valeur |
|---|---|
| Utilisateurs actifs chaque jour | 2 milliards = 2 × 10⁹ |
| Part des utilisateurs qui publient une photo dans la journée | 1 sur 20 |
| Taille d'une photo publiée, toutes tailles comprises (originale, grand écran, vignette…) | 1 Mo |
| Nombre d'exemplaires gardés (réplication) | 3 |
| Capacité d'un disque dur | 10 To |

### Questions

1. Combien de photos sont publiées en un jour ? Donner le résultat sous la forme d'une puissance de 10.
2. Quel volume, en octets, ces photos occupent-elles en un seul exemplaire ? Puis avec la réplication ? Convertir en To.
3. Combien de disques de 10 To faut-il remplir chaque jour ? Et en un an ?
4. Comparer à l'estimation au jugé de la partie 1 : à quel facteur de 10 près était-elle juste ?

<ReflectionInput label="Calculs des questions 1 à 4" rows="6" />

<Indices>
<Indice>

Photos par jour : 2 × 10⁹ ÷ 20 = 10⁸, soit 100 millions.

</Indice>
<Indice>

Un exemplaire : 10⁸ × 10⁶ octets = 10¹⁴ octets = 100 To. Avec trois exemplaires : 300 To par jour.

</Indice>
<Indice>

300 To ÷ 10 To = 30 disques par jour, soit environ 30 × 365 ≈ 11 000 disques par an, pour un peu plus de 100 Po.

</Indice>
</Indices>

## Partie 3 : le même calcul en Python

Le programme ci-dessous fait le calcul de la partie 2.

1. **Lire** le programme et **prédire**, sur papier, les quatre lignes qu'il affiche.
2. L'**exécuter** et comparer à la prédiction.
3. **Modifier** les hypothèses pour étudier les vidéos au lieu des photos : une personne sur 100 publie chaque jour une vidéo d'une minute, qui occupe 100 Mo toutes tailles comprises. Prédire d'abord le nouveau volume par jour, puis vérifier.
4. **Modifier** encore : que devient le volume par an si le réseau social garde 5 exemplaires au lieu de 3 ? Quelle ligne suffit-il de changer ?

<PythonPlayground initialCode={"# Volume des photos publiées en un jour (ordres de grandeur)\nutilisateurs = 2 * 10**9    # utilisateurs actifs par jour\npublient = 1 / 20           # part des utilisateurs qui publient une photo\ntaille_mo = 1               # taille d'une photo, en Mo, toutes tailles comprises\nexemplaires = 3             # réplication\n\nphotos_par_jour = utilisateurs * publient\nvolume_jour_to = photos_par_jour * taille_mo * exemplaires / 10**6   # 1 To = 10**6 Mo\nvolume_an_po = volume_jour_to * 365 / 1000                           # 1 Po = 1000 To\n\nprint('Photos par jour :', photos_par_jour)\nprint('Volume par jour :', volume_jour_to, 'To')\nprint('Volume par an :', volume_an_po, 'Po')\nprint('Disques de 10 To par jour :', volume_jour_to / 10)"} />

<ReflectionInput label="Prédictions, résultats obtenus et lignes modifiées" rows="6" />

<Indices>
<Indice>

Pour les vidéos, seules deux lignes changent : `publient = 1 / 100` et `taille_mo = 100`.

</Indice>
<Indice>

Vidéos : 2 × 10⁹ ÷ 100 = 2 × 10⁷ vidéos, × 100 Mo × 3 = 6 × 10⁹ Mo, soit 6 000 To = 6 Po **par jour** : vingt fois plus que les photos.

</Indice>
</Indices>

## Partie 4 : les données d'un système d'IA

Un **modèle de langue** est un programme dont les paramètres sont réglés à partir d'une très grande quantité de textes, découpés en **jetons** (des morceaux de mots). Le chapitre 8 y revient ; ici, seuls les volumes comptent.

| Hypothèse | Valeur |
|---|---|
| Nombre de jetons dans les textes d'entraînement | 10 000 milliards = 10¹³ |
| Place occupée par un jeton | environ 4 octets |
| Taille d'un roman de 300 pages | environ 1 Mo |
| Nombre de paramètres du modèle | 100 milliards = 10¹¹ |
| Place occupée par un paramètre | 2 octets |

5. Quel volume de texte a servi à régler les paramètres ? Le convertir en To, puis en nombre de romans.
6. Quelle place occupe le modèle lui-même, une fois ses paramètres réglés ? Tiendrait-il sur un téléphone de 128 Go ?
7. Pour répondre à des millions de personnes en même temps, le fournisseur copie le modèle sur 1 000 serveurs. Quel volume cela représente-t-il ? Quelle sorte de copie est-ce, au sens du cours ?

<ReflectionInput label="Calculs des questions 5 à 7" rows="6" />

<Indices>
<Indice>

Textes : 10¹³ × 4 octets = 4 × 10¹³ octets = 40 To, soit 4 × 10⁷ romans de 1 Mo : 40 millions de romans.

</Indice>
<Indice>

Modèle : 10¹¹ × 2 octets = 2 × 10¹¹ octets = 200 Go, plus que le téléphone. Sur 1 000 serveurs : 200 To. Ce sont des répliques : la même donnée gardée à plusieurs endroits, ici pour répartir le travail et résister aux pannes.

</Indice>
</Indices>

## Partie 5 : à l'échelle d'un centre de données

Un serveur de stockage contient environ 100 To. Un grand centre de données compte des dizaines de milliers à des centaines de milliers de serveurs.

8. Combien de serveurs de stockage faut-il pour garder une année de photos, calculée en partie 2 ?
9. Ce nombre est petit devant la taille d'un grand centre de données. À quoi servent tous les autres serveurs ? Penser à ce qui se passe chaque fois qu'une photo est affichée, recommandée ou analysée.

<ReflectionInput label="Réponses aux questions 8 et 9" />

<Indices>
<Indice>

Une année de photos ≈ 110 Po = 110 000 To, soit 110 000 ÷ 100 ≈ 1 100 serveurs.

</Indice>
</Indices>
