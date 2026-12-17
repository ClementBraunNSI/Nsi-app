---
title: "TP : menaces, parades et hameçonnage"
description: "Associer chaque menace à sa parade, distinguer données stockées et flux, puis relever les indices d'hameçonnage dans des messages fictifs."
level: iai
chapter: "6 · Traces, droits et sécurité"
icon: "lock-keyhole"
prerequisites: []
audience: apercu
---

# Menaces, parades et hameçonnage

Après la fuite de son export, Nina décide de protéger ce qui peut l'être : ses photos, son ordinateur, son compte Renardgram et ses messages. Il reste à choisir, pour chaque menace, la mesure qui protège vraiment, puis à déjouer les faux messages qui arrivent déjà dans sa boîte de réception.

## <Icone nom="hard-drive" /> Partie 1 : stockées ou en circulation ?

Pour chaque donnée, indiquer s'il s'agit d'une **donnée stockée** ou d'un **flux**, puis la sorte de chiffrement qui la protège.

| Donnée | Stockée ou flux ? | Chiffrement qui la protège |
|--------|-------------------|----------------------------|
| Les photos dans la mémoire du téléphone de Nina | | |
| Un message en cours d'envoi depuis le Wi-Fi du café | | |
| Le mot de passe tapé sur la page de connexion de Renardgram | | |
| Les cours enregistrés sur le disque de l'ordinateur portable | | |
| La copie des photos sur un disque de sauvegarde | | |
| La page d'un site de vente qui se charge dans le navigateur | | |

<ReflectionInput label="Réponses de la partie 1 (une ligne par donnée)" rows="6" />

Le simulateur ci-dessous montre ce que voit une personne placée sur le chemin, avec et sans HTTPS. Envoyer un même message dans les deux cas.

<HttpsSimulator />

1. Le chiffrement des flux protège-t-il le message une fois arrivé sur le serveur de Renardgram ? Justifier.

<ReflectionInput label="Réponse à la question 1" rows="3" />

## <Icone nom="shield-check" /> Partie 2 : le jeu des menaces et des parades

Associer d'abord les quatre menaces du cours à leur parade.

<MenaceParade />

Les mêmes parades s'appliquent maintenant à des situations concrètes vécues par Nina. Plusieurs situations peuvent appeler la même parade.

<MenaceParade jeu="situations" titre="Les mésaventures de Nina" consigne="Pour chaque situation, choisir la parade qui aurait protégé Nina, puis vérifier." />

2. Choisir deux situations du jeu. Pour chacune, expliquer pourquoi **les trois autres parades** n'auraient pas suffi.
3. Le téléphone de Nina est chiffré, mais elle ne l'a jamais sauvegardé. Il tombe dans une rivière. Qu'a-t-elle perdu ? Qu'est-ce qui reste protégé ?

<ReflectionInput label="Réponses aux questions 2 et 3" rows="8" />

## <Icone nom="key-round" /> Partie 3 : pourquoi un second facteur ?

Tester quelques mots de passe dans le simulateur : un prénom, quatre chiffres, puis un mélange de lettres et de chiffres.

<PasswordCracker />

4. Que montre le simulateur sur les mots de passe courts ?
5. Un mot de passe long peut-il être volé malgré tout ? Citer deux façons.

Démonstration projetée au tableau : activation de la double authentification sur un compte de démonstration. Les étapes sont presque les mêmes partout :

1. Ouvrir les paramètres de sécurité du compte.
2. Choisir « Double authentification » (ou « Validation en deux étapes »).
3. Choisir le second facteur : code par SMS, application d'authentification ou clé de sécurité.
4. Saisir le code reçu pour confirmer.
5. Noter et ranger en lieu sûr les **codes de secours**, qui servent si le téléphone est perdu.

6. Pourquoi les codes de secours sont-ils indispensables ? Où ne faut-il surtout pas les ranger ?
7. Un ami de Nina reçoit le message « Envoie-moi le code que tu viens de recevoir, c'est pour un concours ». Que se passe-t-il s'il l'envoie ?

<ReflectionInput label="Réponses aux questions 4 à 7" rows="8" />

## <Icone nom="inbox" /> Partie 4 : le piège dans la boîte de réception

Voici cinq messages reçus par Nina en une semaine. Quatre sont des tentatives d'hameçonnage, un est légitime. Les marques, adresses et numéros sont inventés. Aucun lien ne doit être ouvert : l'enquête se fait en lisant.

**Message A : un SMS**

> De : +33 7 00 00 00 13
>
> Coliterrier : votre colis n° 8F21-XK n'a pas pu etre livré. Des frais de réexpédition de 1,99 € sont nécessaires. Réglez avant ce soir 23h59 : `coliterrier-relivraison.info/k8`

**Message B : un courriel**

> De : ENT Lycée des Trois-Chênes, `support@ent-troischenes-securite.com`
>
> Objet : URGENT votre compte sera désactivé dans 24 h
>
> Cher utilisateur, suite a une mise à jour de sécurité, votre compte ENT sera supprimé si vous ne confirmé pas vos identifiants. Cliquez sur le bouton ci-dessous.
>
> Bouton « Confirmer mon compte », qui mène à `ent-troischenes.verif-compte.net/login`

**Message C : un message privé sur Renardgram**

> De : `@renardgram.cadeaux.officiel` (compte créé il y a 2 jours, 12 abonnés)
>
> Félicitations Nina !! Tu as été tirée au sort parmi 10 000 abonnés pour gagner une console de jeu. Pour recevoir ton lot, envoie-nous le code à 6 chiffres que tu vas recevoir par SMS. Offre valable 1 heure seulement.

**Message D : une fenêtre qui s'ouvre dans le navigateur**

> ALERTE SÉCURITÉ – SYSTÈME TERRIER
>
> Votre ordinateur est infecté par 3 virus. Vos photos et vos mots de passe sont en danger. Ne fermez pas cette page et n'éteignez pas l'ordinateur. Appelez immédiatement le support technique au 09 00 00 00 00.

**Message E : un courriel**

> De : Renardgram, `securite@renardgram.example`
>
> Objet : nouvelle connexion à ton compte
>
> Bonjour nina_grimpe, une connexion à ton compte a eu lieu le 23 novembre à 21 h 14, depuis un téléphone RV-12, à Vulpeville. Si c'est toi, aucune action n'est nécessaire. Sinon, ouvre l'application Renardgram et va dans Paramètres › Sécurité pour changer ton mot de passe.

8. Pour chaque message, remplir une ligne de la grille : mettre une croix pour chaque indice présent, puis donner le verdict.

| Message | Expéditeur suspect | Lien ou numéro suspect | Urgence ou menace | Demande inhabituelle | Offre trop belle | Forme (fautes, formule vague) | Verdict |
|---------|----|----|----|----|----|----|----|
| A | | | | | | | |
| B | | | | | | | |
| C | | | | | | | |
| D | | | | | | | |
| E | | | | | | | |

9. Quel message est légitime ? Relever deux éléments qui le distinguent des autres.
10. Pour chaque faux message, indiquer ce que l'attaquant cherche à obtenir : un mot de passe, un code de double authentification, un paiement, ou un appel.
11. Nina a cliqué sur le lien du message B et saisi son mot de passe. Écrire, dans l'ordre, ce qu'elle doit faire.
12. Rédiger une liste de trois réflexes à afficher dans la classe, en une ligne chacun.

<ReflectionInput label="Réponses aux questions 8 à 12" rows="12" />

Ce tri des messages en « légitime » ou « hameçonnage » s'est fait à la main, en appliquant des indices. Au chapitre suivant, une machine fera le même travail, à partir d'exemples étiquetés.

<Correction>

**Partie 1.** Photos du téléphone : stockées, chiffrement des données stockées (code de verrouillage). Message depuis le café : flux, chiffrement des flux. Mot de passe tapé : flux pendant l'envoi, chiffrement des flux (HTTPS). Cours sur le disque : stockées, chiffrement du disque. Copie de sauvegarde : stockées, chiffrement du disque de sauvegarde. Page qui se charge : flux, HTTPS.

1. Non : le chiffrement des flux protège le trajet. Le serveur déchiffre le message pour le traiter ; une fois arrivé, il est protégé (ou non) par les mesures du serveur, pas par HTTPS.

**Partie 2.** 2. Exemple : téléphone tombé dans la rivière. Le chiffrement des données stockées ne rend pas les photos, la double authentification protège le compte et non les fichiers du téléphone, le chiffrement des flux protège le trajet des données. Seule la sauvegarde rend les photos. Exemple : mot de passe saisi sur une fausse page. La sauvegarde ne bloque pas une connexion, le chiffrement des données stockées concerne l'appareil, et le chiffrement des flux n'empêche pas d'envoyer soi-même le mot de passe à l'attaquant (la fausse page peut même afficher un cadenas). 3. Toutes les photos sont perdues ; seul reste protégé ce qui ne se trouve plus dans le téléphone (le compte, grâce au mot de passe et à la double authentification). Le chiffrement aurait servi en cas de vol, pas de perte.

**Partie 3.** 4. Un mot de passe court est trouvé en quelques secondes en essayant toutes les combinaisons ; chaque caractère supplémentaire multiplie le nombre d'essais. 5. Fuite d'un site où il est réutilisé, saisie sur une fausse page, logiciel espion, regard par-dessus l'épaule. 6. Sans eux, la perte du téléphone bloque l'accès au compte. Ils ne se rangent ni dans le téléphone lui-même, ni dans une note non protégée du même compte. 7. L'attaquant, qui a déjà le mot de passe, obtient le second facteur et prend le contrôle du compte de l'ami.

**Partie 4.** 8 et 10.

| Message | Indices principaux | Verdict | Ce que cherche l'attaquant |
|---------|-------------------|---------|-----------------------------|
| A | Numéro inconnu, adresse `coliterrier-relivraison.info` qui n'est pas celle du transporteur, urgence (« avant ce soir »), petit paiement, faute (« etre ») | Hameçonnage | Coordonnées bancaires, via un faux paiement |
| B | Adresse d'expéditeur qui n'est pas celle du lycée, lien vers `verif-compte.net`, urgence (24 h, menace de suppression), demande d'identifiants, « Cher utilisateur », fautes | Hameçonnage | Mot de passe de l'ENT |
| C | Compte récent au nom imité, gain à un tirage jamais joué, urgence (1 heure), demande du code reçu par SMS | Hameçonnage | Code de double authentification |
| D | Alerte alarmante, interdiction de fermer la page, numéro à appeler, majuscules | Hameçonnage (faux support technique) | Un appel, puis un paiement ou l'accès à distance à l'ordinateur |
| E | Aucun lien, aucune demande d'information, renvoie vers l'application elle-même, informations précises et vérifiables | Légitime | Rien |

9. Le message E : il ne contient aucun lien et ne demande rien ; en cas de doute, il invite à ouvrir soi-même l'application. Il cite le pseudo exact et des détails vérifiables.
11. Ouvrir soi-même le site officiel de l'ENT (sans le lien) et changer le mot de passe ; le changer aussi partout où il était réutilisé ; activer la double authentification si elle existe ; prévenir l'établissement ; signaler le message.
12. Exemple : ne jamais cliquer sur un lien reçu, ouvrir soi-même l'application ou le site ; ne jamais transmettre un code reçu par SMS ; une urgence ou un gain inattendu est un signal d'alerte.
</Correction>
