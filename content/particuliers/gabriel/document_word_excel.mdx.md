---
title: 'Exercices : maîtriser LibreOffice Writer et Calc'
description: 'Mise en forme de texte, reproduction de documents et formules de calcul essentielles.'
icon: "file-spreadsheet"
chapter: Bureautique
level: particuliers
---

Cette fiche sert à acquérir les automatismes de base sur **LibreOffice Writer** (traitement de texte) et **LibreOffice Calc** (tableur). Les exercices sont progressifs : tu commenceras par manipuler les outils de mise en forme simples, puis tu reproduiras des documents complets à partir d'un modèle, et enfin tu automatiseras des calculs dans des tableaux.

Chaque exercice précise l'objectif, le matériel de départ et les étapes à suivre. Les encadrés **Post-it** te rappellent les raccourcis et fonctions utiles. À la fin de chaque exercice, utilise la **liste de vérification** pour contrôler ton travail avant de passer à la suite.

---

## Rappel : les raccourcis et formules indispensables

### Sur LibreOffice Writer (Mise en forme)
* **Gras** : sélectionner le texte puis `Ctrl + B` (ou bouton **Gras**)
* **Italique** : sélectionner le texte puis `Ctrl + I` (ou bouton **Italique**)
* **Souligné** : sélectionner le texte puis `Ctrl + U` (ou bouton **Souligné**)
* **Alignement** : à gauche, centré, à droite ou justifié (dans la barre d'outils ou le menu *Format → Alignement*)

### Sur LibreOffice Calc (Calculs)
Une formule commence **toujours** par le signe `=`.
* **Additionner une plage** : `=SOMME(A1:A10)`
* **Calculer une moyenne** : `=MOYENNE(A1:A10)`
* **Trouver la valeur la plus petite / grande** : `=MIN(A1:A10)` et `=MAX(A1:A10)`
* **Recopier une formule** : cliquer sur le petit carré noir en bas à droite de la cellule sélectionnée (la poignée de recopie) et glisser vers le bas ou la droite.

---

## Partie 1 : Traitement de texte (LibreOffice Writer)

### 1.1 [Introduction] - La boîte à outils de mise en forme

**Objectif :** Apprendre à mettre en valeur un texte brut en utilisant les styles de police, les couleurs et les alignements.

**Consigne :**
1. Ouvre un nouveau document Writer vierge et enregistre-le sous le nom `Exercice_1_1_Gabriel.odt`.
2. Recopie le texte brut ci-dessous sans aucune mise en forme :

> Règlement intérieur du club d'échecs
> Article 1 : Les séances ont lieu tous les mercredis de 14h à 16h en salle B12.
> Article 2 : Le matériel (échiquiers et pendules) doit être rangé à la fin de chaque partie.
> Article 3 : Tout retard répété ou manque de fair-play pourra entraîner une exclusion temporaire.
> Important : Le tournoi de fin d'année aura lieu le samedi 15 juin. Inscription obligatoire auprès de M. Dupont.

3. Applique les consignes de mise en forme suivantes :
   * **Titre** (« Règlement intérieur du club d'échecs ») : centré, taille **18**, en **gras**, couleur **bleu foncé**.
   * **Les mots « Article 1 : », « Article 2 : » et « Article 3 : »** : en **gras** et **soulignés**.
   * **Les horaires et le lieu** (« mercredis de 14h à 16h en salle B12 ») : en *italique*.
   * **La sanction** (« exclusion temporaire ») : en **gras** et couleur **rouge**.
   * **Le dernier paragraphe** (« Important : ... ») : aligné à droite, texte en *italique*, et le mot « Important : » en **gras** et **orange**.

> **Post-it :**
> * Pour changer la couleur du texte, utilise l'icône **Couleur de police** (le **A** avec une barre de couleur en dessous). Ne confonds pas avec **Couleur d'arrière-plan** (le pot de peinture).
> * Double-clique sur un mot pour le sélectionner rapidement ; clique trois fois pour sélectionner toute la phrase ou le paragraphe.

**Points de vérification :**
- [ ] Le titre est bien centré et en bleu foncé.
- [ ] Aucun texte n'a été oublié lors de la recopie.
- [ ] Le dernier paragraphe est bien aligné à droite.

---

### 1.2 [Facile] - Listes et mise en page d'une recette

**Objectif :** Structurer un document avec des listes à puces, des listes numérotées et un arrière-plan de paragraphe.

**Consigne :**
1. Crée un nouveau document `Exercice_1_2_Gabriel.odt`.
2. Rédige la fiche recette suivante en respectant la structure :
   * **Titre principal** : *Pâte à crêpes traditionnelle* (Taille 20, Gras, Centré, couleur marron ou bordeaux).
   * **Sous-titre 1** : *Ingrédients (pour 4 personnes)* (Taille 14, Gras, Souligné).
   * Crée une **liste à puces** avec : 250g de farine, 4 œufs, 50cl de lait, 1 pincée de sel, 50g de beurre fondu. Mets les **quantités** (ex: *250g*, *4*, *50cl*) en **gras**.
   * **Sous-titre 2** : *Préparation* (Taille 14, Gras, Souligné).
   * Crée une **liste numérotée** (1, 2, 3) avec les étapes suivantes :
     1. Verser la farine et le sel dans un saladier, puis creuser un puits au centre.
     2. Ajouter les œufs entiers et mélanger doucement en incorporant le lait petit à petit.
     3. Laisser reposer la pâte 1 heure au frais avant de faire cuire les crêpes dans une poêle chaude.
   * **Astuce du chef** (en bas de page) : Écris *« Astuce : Ajoutez une cuillère à soupe de fleur d'oranger pour parfumer la pâte. »* en *italique*, couleur gris foncé, avec une **couleur d'arrière-plan** jaune pâle sur le paragraphe.

> **Post-it :**
> * Les boutons **Activer/Désactiver la liste à puces** (`Maj + F12`) et **Activer/Désactiver la liste numérotée** (`F12`) se trouvent dans la barre d'outils.
> * Pour colorer l'arrière-plan d'un paragraphe entier, clique dedans puis utilise l'icône **Couleur d'arrière-plan** (ou *Format → Paragraphe → Zone*).

**Points de vérification :**
- [ ] Les ingrédients utilisent des puces et la préparation utilise des chiffres (1, 2, 3).
- [ ] Toutes les quantités d'ingrédients sont en gras.
- [ ] La phrase d'astuce possède un fond coloré.

---

### 1.3 [Moyen] - Document à refaire à l'identique (Affiche d'événement)

**Objectif :** Reproduire fidèlement la mise en page d'un document modèle en combinant polices, tailles, couleurs, alignements et bordures.

**Consigne :**
Crée un document `Exercice_1_3_Gabriel.odt` et reproduis le modèle ci-dessous **à l'identique** (respecte les retours à la ligne, les alignements, les gras, les italiques, les majuscules et les couleurs) :

---
*(Début du modèle à reproduire)*

<div align="center">

**ASSOCIATION SPORTIVE DU LYCÉE** *(Taille 11, Gris, Majuscules)*

# **TOURNOI DE BADMINTON** *(Taille 24, Gras, Bleu roi)*
### *Édition de Printemps* *(Taille 16, Italique, Bleu clair)*

</div>

---

Le bureau des sports a le plaisir de vous convier au grand tournoi annuel ouvert à tous les élèves, **débutants comme confirmés**. *(Justifié, Taille 12)*

**Informations pratiques :** *(Taille 13, Gras, Souligné, Bleu roi)*
* **Date :** Mercredi 22 avril *(Le mot "Date :" en gras, le reste normal)*
* **Horaires :** De *13h30* à *17h30* *(Les heures en italique)*
* **Lieu :** Gymnase Jean Moulin *(Normal)*
* **Tarif :** **Gratuit** pour les licenciés *(Le mot "Gratuit" en gras et en vert)*

<div align="center">

> **ATTENTION : NOMBRE DE PLACES LIMITÉ À 32 JOUEURS !**
> *Inscrivez-vous avant le vendredi 17 avril à la vie scolaire.*
*(Ce bloc doit être centré, encadré par une bordure rouge, avec le texte du haut en gras rouge et celui du bas en italique noir)*

</div>

*(Fin du modèle à reproduire)*

---

> **Post-it :**
> * Pour ajouter une bordure autour d'un ou plusieurs paragraphes, sélectionne-les puis passe par **Format → Paragraphe → Bordures** (tu peux y choisir la couleur rouge, l'épaisseur et l'espacement avec le texte).

**Points de vérification :**
- [ ] Le bloc du haut est centré et le bloc du bas est encadré en rouge.
- [ ] Le texte d'introduction est bien **justifié** (bords gauche et droit alignés).
- [ ] Toutes les couleurs demandées (bleu roi, bleu clair, vert, rouge, gris) sont appliquées aux bons mots.

---

## Partie 2 : Tableur et calculs (LibreOffice Calc)

### 2.1 [Introduction] - Bulletin de notes et premières formules

**Objectif :** Saisir des données dans un tableau, mettre en forme les cellules et utiliser les fonctions `SOMME`, `MOYENNE`, `MIN` et `MAX`.

**Consigne :**
1. Ouvre un nouveau classeur Calc et enregistre-le sous le nom `Exercice_2_1_Gabriel.ods`.
2. Reproduis le tableau suivant à partir de la cellule **A1** :

| | A | B | C | D | E |
|---|---|---|---|---|---|
| **1** | **Matière** | **Note 1** | **Note 2** | **Note 3** | **Moyenne** |
| **2** | Mathématiques | 14 | 16 | 12 | |
| **3** | Français | 11 | 13 | 12,5 | |
| **4** | Histoire-Géo | 15 | 14,5 | 16 | |
| **5** | Anglais | 17 | 18 | 16,5 | |
| **6** | Physique-Chimie | 9,5 | 11 | 13 | |
| **7** | **Moyenne générale** | | | | |
| **8** | **Note la plus basse** | | | | |
| **9** | **Note la plus haute** | | | | |

3. **Mise en forme :**
   * Mets la ligne 1 en **gras**, texte **centré**, avec une couleur d'arrière-plan **bleu clair**.
   * Mets la colonne A (Matières) en **gras**.
   * Ajoute **toutes les bordures** sur l'ensemble du tableau (de A1 à E9) via l'icône **Bordures** de la barre d'outils.
4. **Formules à écrire :**
   * En **E2**, écris `=MOYENNE(B2:D2)` pour calculer la moyenne des trois notes de Mathématiques, puis étire la formule jusqu'en **E6**.
   * En **B7**, écris `=MOYENNE(B2:B6)` pour calculer la moyenne de la *Note 1*, puis étire jusqu'en **E7** (pour obtenir aussi la moyenne générale en E7).
   * En **B8**, écris `=MIN(B2:B6)` pour trouver la note la plus basse, puis étire jusqu'en **D8**.
   * En **B9**, écris `=MAX(B2:B6)` pour trouver la note la plus haute, puis étire jusqu'en **D9**.
   * Règle l'affichage des moyennes à **2 décimales** (`Clic droit → Formater les cellules → Nombres`).

> **Post-it :**
> * Dans Calc, les décimales se saisissent bien avec une virgule `,` (ex: `12,5`), et les plages de cellules s'écrivent avec deux-points `:` (ex: `B2:D2`).
> * Si une formule affiche `Err:` ou `#VALEUR!`, vérifie que tu n'as pas oublié le signe `=` au début.

**Points de vérification :**
- [ ] La moyenne générale en E7 affiche `13,87`.
- [ ] Toutes les cellules de résultats contiennent une formule commençant par `=`.
- [ ] Toutes les cellules du tableau ont des bordures visibles.

---

### 2.2 [Facile] - Gestion d'un budget mensuel

**Objectif :** Utiliser la fonction `SOMME`, effectuer des soustractions simples et formater des cellules en monnaie (€).

**Consigne :**
1. Crée un nouveau classeur `Exercice_2_2_Gabriel.ods`.
2. Reproduis ce tableau de suivi de budget :

| | A | B | C | D |
|---|---|---|---|---|
| **1** | **Poste de dépense** | **Budget prévu** | **Dépense réelle** | **Écart** |
| **2** | Loyer | 550 | 550 | |
| **3** | Courses alimentaires | 220 | 245,50 | |
| **4** | Transports | 60 | 52 | |
| **5** | Internet & Mobile | 45 | 45 | |
| **6** | Loisirs & Sorties | 100 | 128,90 | |
| **7** | Épargne | 150 | 100 | |
| **8** | **TOTAL** | | | |

3. **Formules et calculs :**
   * En **B8**, calcule la somme du *Budget prévu* avec `=SOMME(B2:B7)`. Étire la formule en **C8** et **D8**.
   * En **D2**, calcule l'**Écart** entre ce qui était prévu et ce qui a été réellement dépensé : `=B2-C2` (un nombre positif signifie une économie, un nombre négatif signifie un dépassement). Étire jusqu'en **D7**.
4. **Mise en forme :**
   * Sélectionne toutes les cellules contenant des montants (de **B2** à **D8**) et clique sur l'icône **Formater comme devise** (`€`) dans la barre d'outils.
   * Mets la ligne **8 (TOTAL)** en **gras** avec un fond **gris clair** et une bordure supérieure marquée.
   * Mets en **rouge** et en **gras** les dépassements (montants négatifs de la colonne *Écart*) et en **vert** les économies (montants positifs).

> **Post-it :**
> * Dans Calc, tu peux aussi formater une plage en euros via `Clic droit → Formater les cellules → Catégorie : Monétaire`.

**Points de vérification :**
- [ ] Tous les montants affichent le symbole `€` automatiquement.
- [ ] Le total prévu (B8) est de `1 125,00 €` et le total réel (C8) est de `1 121,40 €`.
- [ ] L'écart total en D8 est positif (`3,60 €`).

---

### 2.3 [Moyen] - Tableur à refaire : Bilan des ventes d'une boutique

**Objectif :** Reproduire un tableau complet de suivi commercial, écrire des formules de multiplication, de somme, de moyenne et d'analyse (`MIN`, `MAX`).

**Consigne :**
Reproduis le tableau ci-dessous dans un fichier `Exercice_2_3_Gabriel.ods` en respectant scrupuleusement la disposition des cellules, les fusionnements, les couleurs et les formats :

| | A | B | C | D | E |
|---|---|---|---|---|---|
| **1** | **BILAN DES VENTES - SEMAINE 14** *(Cellules A1 à E1 fusionnées, Taille 14, Gras, Blanc sur fond Bleu foncé)* | | | | |
| **2** | | | | | |
| **3** | **Produit** | **Prix unitaire** | **Quantité vendue** | **Chiffre d'affaires** | **Part des ventes** |
| **4** | Clavier mécanique | 79,90 € | 12 | *(Formule)* | *(Formule)* |
| **5** | Souris sans fil | 34,50 € | 25 | *(Formule)* | *(Formule)* |
| **6** | Écran 24 pouces | 149,00 € | 8 | *(Formule)* | *(Formule)* |
| **7** | Casque audio | 59,00 € | 15 | *(Formule)* | *(Formule)* |
| **8** | Tapis de souris | 14,90 € | 30 | *(Formule)* | *(Formule)* |
| **9** | **TOTAL GÉNÉRAL** | — | *(Formule)* | *(Formule)* | *(Formule)* |
| **10** | | | | | |
| **11** | **Indicateurs clés** *(Gras, fond bleu clair)* | **Valeur** *(Gras, fond bleu clair)* | | | |
| **12** | Chiffre d'affaires moyen par produit | *(Formule)* | | | |
| **13** | Meilleur chiffre d'affaires (Max) | *(Formule)* | | | |
| **14** | Plus faible chiffre d'affaires (Min) | *(Formule)* | | | |

**Détail des formules et mises en forme attendues :**
1. **Titre (Ligne 1)** : Sélectionne de `A1` à `E1` et clique sur **Fusionner les cellules** (dans la barre d'outils ou *Format → Fusionner les cellules*). Applique un fond bleu foncé et une écriture blanche en gras.
2. **Chiffre d'affaires (Colonne D)** : Pour chaque produit, le chiffre d'affaires vaut `Prix unitaire * Quantité vendue` (en D4 : `=B4*C4`, puis étire vers le bas).
3. **Totaux (Ligne 9)** :
   * En **C9** : somme des quantités vendues (`=SOMME(C4:C8)`).
   * En **D9** : somme du chiffre d'affaires (`=SOMME(D4:D8)`).
4. **Part des ventes (Colonne E)** :
   * Calcule le pourcentage que représente chaque produit dans le chiffre d'affaires total : `=D4/$D$9` (les signes `$` bloquent la cellule du total `D9` pour pouvoir étirer la formule vers le bas sans erreur).
   * Clique sur **Formater comme pourcentage** (`%`) sur **E4:E9**, et affiche **1 décimale**.
   * En **E9**, fais la somme de la colonne (`=SOMME(E4:E8)`) : tu dois obtenir `100,0 %`.
5. **Tableau des indicateurs (Lignes 11 à 14)** :
   * En **B12** : moyenne des chiffres d'affaires (`=MOYENNE(D4:D8)`).
   * En **B13** : chiffre d'affaires maximal (`=MAX(D4:D8)`).
   * En **B14** : chiffre d'affaires minimal (`=MIN(D4:D8)`).
   * Formate ces trois cellules en **Monétaire (€)**.
6. Ajuste la largeur de toutes les colonnes pour qu'aucun texte ne soit coupé et qu'aucun `###` n'apparaisse (`Double-clique` sur la limite droite de l'en-tête de colonne).

> **Post-it :**
> * **L'astuce du dollar `$` (Référence absolue)** : Quand tu écris `=D4/$D$9` et que tu étires la formule vers le bas, `D4` devient `D5`, `D6`..., mais `$D$9` reste bloqué sur le Total ! Tu peux ajouter les `$` automatiquement avec le raccourci `Maj + F4` dans Calc.

**Points de vérification :**
- [ ] Le titre de la ligne 1 est bien fusionné et centré sur les 5 colonnes.
- [ ] Le chiffre d'affaires total en **D9** est exactement de `4 345,30 €`.
- [ ] La colonne E affiche des pourcentages et son total en **E9** vaut `100,0 %`.
- [ ] La moyenne en **B12** est de `869,06 €`.