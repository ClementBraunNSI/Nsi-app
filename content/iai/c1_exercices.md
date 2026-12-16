---
title: "Fiche d'exercices : coder le monde"
description: "Questions écrites et programmes Python à lire, prédire et modifier sur les bits, les unités, le codage du texte, des images et des mesures."
level: iai
chapter: "1 · Coder le monde"
icon: "binary"
prerequisites: []
audience: apercu
---

Les exercices vont de **Introduction** à **Moyen**. Ils alternent questions écrites et programmes Python déjà écrits, chargés dans l'éditeur : les lire, **prédire** ce qu'ils affichent, les exécuter, puis les modifier ou les compléter.
Chaque exercice Python propose des indices à ouvrir un par un : le dernier donne le pseudo-code du programme attendu.
Les noms de variables et de fonctions demandés servent aux tests du bouton **Vérifier** : les garder tels quels.

<ExerciseTabs courseId="iai-c1-exercices" courseTitle="Coder le monde">

<ExerciseSection id="iai-c1-1-1" label="1.1 [Introduction] - Information ou donnée ?" type="lecture">
<Enonce>
### Information ou donnée ?

Pour chaque élément, dire s'il s'agit d'une **information** ou d'une **donnée**, et justifier en une phrase.

1. « Il fait froid ce matin. »
2. Le nombre 19 enregistré dans la mémoire d'un thermomètre connecté.
3. La suite `01010010` stockée dans la mémoire d'un ordinateur.
4. La couleur du pelage d'un renard.
5. Le triplet `(200, 90, 30)` écrit dans un fichier image.

Citer ensuite une **règle de codage** de la vie courante, sans rapport avec l'informatique.

<PostIt>

- information : ce que l'on veut conserver ou transmettre
- donnée : sa représentation sous une forme qu'une machine enregistre et traite
- coder : associer des symboles à une information selon une règle fixée à l'avance

</PostIt>

<Correction>

1. Information : un fait exprimé pour un humain, pas encore représenté pour une machine.
2. Donnée : la température est représentée par un nombre enregistré par une machine.
3. Donnée : des bits en mémoire (ici le code de la lettre R).
4. Information : une couleur perçue, pas encore codée.
5. Donnée : la couleur est représentée par trois nombres selon le codage RVB.

Règles de codage courantes : le morse, les couleurs d'un feu tricolore, la notation des notes de musique sur une portée, les gestes d'un arbitre.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c1-1-2" label="1.2 [Introduction] - Bits, octets et unités" type="lecture">
<Enonce>
### Bits, octets et unités

1. Combien de bits contiennent 3 octets ?
2. Combien de cas différents peut-on coder avec 4 bits ? Avec un octet ?
3. Convertir : 2 500 000 octets en ko, puis en Mo ; 0,5 Go en Mo ; 3 To en Go.
4. Une clé USB a une capacité de 32 Go. Combien de photos de 4 Mo peut-elle contenir, environ ?

<PostIt>

- 1 octet = 8 bits
- chaque bit ajouté double le nombre de cas : 2, 4, 8, 16…
- 1 ko = 1 000 octets, 1 Mo = 1 000 ko, 1 Go = 1 000 Mo, 1 To = 1 000 Go
- passer à l'unité au-dessus : diviser par 1 000

</PostIt>

<Correction>

1. 3 × 8 = 24 bits.
2. 4 bits : 2 × 2 × 2 × 2 = 16 cas. Un octet (8 bits) : 256 cas.
3. 2 500 000 octets = 2 500 ko = 2,5 Mo. 0,5 Go = 500 Mo. 3 To = 3 000 Go.
4. 32 Go = 32 000 Mo ; 32 000 ÷ 4 = 8 000 photos environ.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c1-1-3" label="1.3 [Introduction] - Le numéro de chaque lettre" type="python">
<Enonce>
### Le numéro de chaque lettre

Le programme chargé dans l'éditeur affiche, pour chaque lettre d'un message, son numéro dans la table et l'octet correspondant.

1. **Prédire** la première ligne affichée à l'aide de la table du cours (R vaut 82), puis exécuter.
2. **Modifier** le message pour coder `TANIERE`.
3. **Ajouter** à la fin une variable `nombre_octets` qui contient la taille du message en octets, calculée avec `len`, et l'afficher.

<PostIt>

- `ord('A')` : le numéro du caractère A dans la table, ici 65
- `format(65, '08b')` : ce numéro écrit sur 8 bits, `'01000001'`
- `len(message)` : le nombre de caractères du message
- un caractère de la table ASCII occupe un octet

</PostIt>

<Indices>
<Indice>

Seule la première ligne change pour coder un autre message : la boucle s'applique à n'importe quel texte.

</Indice>
<Indice>

Avec un octet par caractère, la taille en octets est le nombre de caractères : `len(message)`.

</Indice>
<Indice>

```text
message ← "TANIERE"
POUR CHAQUE lettre DE message
    AFFICHER lettre, son numéro, son octet
FIN POUR
nombre_octets ← longueur de message
AFFICHER nombre_octets
```

</Indice>
</Indices>

<Correction>

```python
# Prédiction : R 82 01010010
message = 'TANIERE'
for lettre in message:
    numero = ord(lettre)
    print(lettre, numero, format(numero, '08b'))
nombre_octets = len(message)
print(nombre_octets, 'octets')
```

</Correction>
</Enonce>
<CodeDepart>

```python
message = 'RENARD'
for lettre in message:
    numero = ord(lettre)
    print(lettre, numero, format(numero, '08b'))
```

</CodeDepart>
<Verification>

```python
assert message == "TANIERE", "Le message à coder est TANIERE."
assert "T 84 01010100" in SORTIE, "La première ligne affichée est « T 84 01010100 »."
assert "R 82 01010010" in SORTIE, "La lettre R apparaît avec son octet 01010010."
assert nombre_octets == 7, "TANIERE compte 7 caractères, donc 7 octets."
assert "len(" in PROGRAMME, "La taille se calcule avec len."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c1-1-4" label="1.4 [Introduction] - Exact ou approché ?" type="lecture">
<Enonce>
### Exact ou approché ?

Pour chaque situation, dire si la représentation numérique est **exacte** ou **approchée**, et justifier.

1. Le texte d'un SMS.
2. Une photo de coucher de soleil prise avec un téléphone.
3. Un logo de 16 × 16 pixels dessiné pixel par pixel sur ordinateur.
4. Un message vocal.
5. Le nombre d'élèves d'une classe.
6. La température relevée chaque heure par une station météo.

<PostIt>

- exact : le décodage redonne exactement l'information de départ
- approché : la donnée ne retient qu'une partie de la grandeur réelle (échantillons, valeurs arrondies)
- une grandeur physique captée par un capteur est toujours numérisée, donc approchée

</PostIt>

<Correction>

1. Exact : chaque caractère est codé par une table, le décodage redonne le même texte.
2. Approché : chaque pixel ne retient qu'une couleur moyenne d'une petite zone de la scène réelle.
3. Exact : l'image n'existe que sous forme de pixels, rien n'est perdu.
4. Approché : le son est échantillonné et chaque mesure est arrondie.
5. Exact : un nombre entier se code sans perte.
6. Approché : on ignore ce qui se passe entre deux relevés, et chaque mesure est arrondie.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c1-2-1" label="2.1 [Facile] - Coder et décoder avec la table" type="lecture">
<Enonce>
### Coder et décoder avec la table

Extrait de la table ASCII :

| Car. | F | I | N | O | T | U | X | r |
|---|---|---|---|---|---|---|---|---|
| Octet | `01000110` | `01001001` | `01001110` | `01001111` | `01010100` | `01010101` | `01011000` | `01110010` |

1. Décoder : `01000110 01001111 01011000`.
2. Coder le mot `NUIT`. Combien de bits faut-il ?
3. Le R majuscule s'écrit `01010010`. Comparer avec le r minuscule. Que doit-on en conclure sur la table ?
4. Un élève décode un message avec une table différente de celle qui a servi à le coder. Que se passe-t-il ?

<PostIt>

- un octet par caractère, toujours dans le même ordre
- décoder : chercher chaque octet dans la table
- majuscule et minuscule sont deux caractères différents

</PostIt>

<Correction>

1. FOX.
2. `01001110 01010101 01001001 01010100` : 4 octets, soit 32 bits.
3. Les deux octets diffèrent (seul le troisième bit change) : la table distingue majuscules et minuscules, ce sont deux caractères différents.
4. Il obtient d'autres caractères que ceux du message : un message codé n'a de sens qu'avec sa règle. C'est ce qui produit les « Ã© » à la place des « é » sur certaines pages.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c1-2-2" label="2.2 [Facile] - Décoder une liste de numéros" type="python">
<Enonce>
### Décoder une liste de numéros

Le programme chargé dans l'éditeur doit reconstituer un mot à partir des numéros de ses lettres, mais une ligne est incomplète.

1. **Compléter** la ligne avec `...` pour ajouter à `texte` le caractère qui porte le numéro `code`. Exécuter : le programme doit afficher `FOX`.
2. **Modifier** la liste `codes` pour décoder le message `[82, 79, 85, 88]`. Quel mot obtient-on ?

<PostIt>

- `chr(70)` : le caractère qui porte le numéro 70, ici `'F'`
- `chr` fait l'inverse de `ord`
- `texte + 'A'` : le texte suivi de la lettre A
- `for code in codes:` : `code` prend chaque numéro de la liste à son tour

</PostIt>

<Indices>
<Indice>

À chaque tour de boucle, le mot s'allonge d'un caractère : celui dont le numéro est `code`.

</Indice>
<Indice>

La ligne complète est de la forme `texte = texte + chr(...)`.

</Indice>
<Indice>

```text
codes ← [82, 79, 85, 88]
texte ← ""
POUR CHAQUE code DE codes
    texte ← texte suivi du caractère numéro code
FIN POUR
AFFICHER texte
```

</Indice>
</Indices>

<Correction>

```python
codes = [82, 79, 85, 88]
texte = ''
for code in codes:
    texte = texte + chr(code)
print(texte)
# Avec [70, 79, 88] : FOX. Avec [82, 79, 85, 88] : ROUX.
```

</Correction>
</Enonce>
<CodeDepart>

```python
codes = [70, 79, 88]
texte = ''
for code in codes:
    texte = texte + ...
print(texte)
```

</CodeDepart>
<Verification>

```python
assert codes == [82, 79, 85, 88], "La liste codes contient le message 82, 79, 85, 88."
assert texte == "ROUX", "Le message décodé est ROUX."
assert "chr(" in PROGRAMME, "Chaque numéro est décodé avec chr."
assert "ROUX" in SORTIE, "Le programme affiche le mot décodé."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c1-2-3" label="2.3 [Facile] - Définition, poids et résolution" type="lecture">
<Enonce>
### Définition, poids et résolution

1. Un écran affiche 1 920 × 1 080 pixels. Quelle est sa définition, en nombre de pixels ? Quel est le poids non compressé d'une image de cette taille en RVB ?
2. Une photo de 4 000 × 3 000 pixels est enregistrée en niveaux de gris, sur 1 octet par pixel. Quel est son poids non compressé ? Et en RVB ?
3. Une image de 8 × 8 pixels en noir et blanc, sur 1 bit par pixel, occupe combien d'octets ?
4. Une image de 3 000 pixels de large est imprimée sur 10 pouces de large, puis sur 30 pouces. Calculer la résolution dans chaque cas. Sur quel tirage les pixels risquent-ils de se voir ?

<PostIt>

- définition = largeur × hauteur, en pixels
- poids non compressé = nombre de pixels × octets par pixel
- RVB : 3 octets par pixel ; gris : 1 octet ; noir et blanc : 1 bit
- résolution = pixels sur une ligne ÷ longueur de la ligne (en pouces : ppp)

</PostIt>

<Correction>

1. 1 920 × 1 080 = 2 073 600 pixels. En RVB : 2 073 600 × 3 = 6 220 800 octets, soit environ 6,2 Mo.
2. 12 000 000 pixels × 1 octet = 12 Mo. En RVB : 36 Mo, trois fois plus.
3. 64 pixels × 1 bit = 64 bits = 8 octets.
4. 3 000 ÷ 10 = 300 ppp ; 3 000 ÷ 30 = 100 ppp. Les pixels risquent de se voir sur le grand tirage : même nombre de pixels, étalés sur une surface plus grande.

</Correction>
</Enonce>
</ExerciseSection>

<ExerciseSection id="iai-c1-2-4" label="2.4 [Facile] - Le poids d'une image" type="python">
<Enonce>
### Le poids d'une image

Le programme chargé dans l'éditeur contient deux fonctions. `en_mo` convertit un nombre d'octets en mégaoctets ; `poids_octets` doit calculer le poids non compressé d'une image, mais elle est incomplète.

1. **Compléter** la fonction `poids_octets` pour qu'elle renvoie le poids de l'image en octets. Exécuter : la photo doit peser 36 Mo.
2. **Ajouter** une variable `ecran` qui contient le poids d'une image RVB de 1 920 × 1 080 pixels, calculé avec `poids_octets`, et l'afficher en Mo avec `en_mo`.

<PostIt>

- `def f(a, b):` puis `return ...` : la fonction renvoie un résultat
- `poids_octets(4000, 3000, 3)` : appelle la fonction avec ces trois valeurs
- poids = largeur × hauteur × octets par pixel
- 1 Mo = 1 000 000 octets

</PostIt>

<Indices>
<Indice>

Le poids d'une image non compressée est le nombre de pixels multiplié par le nombre d'octets de chaque pixel.

</Indice>
<Indice>

`return largeur * hauteur * octets_par_pixel`, puis `ecran = poids_octets(1920, 1080, 3)`.

</Indice>
<Indice>

```text
FONCTION poids_octets(largeur, hauteur, octets_par_pixel)
    RENVOYER largeur × hauteur × octets_par_pixel
FIN FONCTION
ecran ← poids_octets(1920, 1080, 3)
AFFICHER en_mo(ecran)
```

</Indice>
</Indices>

<Correction>

```python
def poids_octets(largeur, hauteur, octets_par_pixel):
    return largeur * hauteur * octets_par_pixel

def en_mo(octets):
    return octets / 1000000

photo = poids_octets(4000, 3000, 3)
print(photo, 'octets, soit', en_mo(photo), 'Mo')
ecran = poids_octets(1920, 1080, 3)
print(en_mo(ecran), 'Mo')
```

</Correction>
</Enonce>
<CodeDepart>

```python
def poids_octets(largeur, hauteur, octets_par_pixel):
    return ...

def en_mo(octets):
    return octets / 1000000

photo = poids_octets(4000, 3000, 3)
print(photo, 'octets, soit', en_mo(photo), 'Mo')
```

</CodeDepart>
<Verification>

```python
assert poids_octets(4000, 3000, 3) == 36000000, "Une photo de 4 000 × 3 000 pixels en RVB pèse 36 000 000 octets."
assert poids_octets(8, 8, 1) == 64, "8 × 8 pixels sur 1 octet : 64 octets."
assert poids_octets(10, 20, 3) == 600, "10 × 20 pixels sur 3 octets : 600 octets."
assert ecran == 6220800, "ecran vaut 1 920 × 1 080 × 3 = 6 220 800 octets."
assert "6.2208" in SORTIE, "Le poids de l'image d'écran s'affiche en Mo : 6.2208."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c1-3-1" label="3.1 [Moyen] - Le bug des unités" type="python">
<Enonce>
### Le bug des unités

La fonction `taille_lisible` doit écrire une taille avec l'unité adaptée : octets, ko, Mo ou Go. Pour 2 500 000 octets, elle devrait afficher `2.5 Mo`.

1. **Exécuter** le programme. Qu'affiche-t-il ?
2. **Trouver** l'erreur : quelle convention d'unités la fonction utilise-t-elle ?
3. **Corriger** la fonction pour qu'elle utilise les multiples en puissances de 10.

<PostIt>

- 1 ko = 1 000 octets, 1 Mo = 1 000 000 octets, 1 Go = 1 000 000 000 octets
- 1 024 = 2¹⁰ : l'ancienne convention en puissances de 2
- `str(2.5) + ' Mo'` donne `'2.5 Mo'`
- les tests sont vérifiés du plus grand au plus petit : Go, puis Mo, puis ko

</PostIt>

<Indices>
<Indice>

Le programme affiche `2.384185791015625 Mo` : il divise par 1 024 × 1 024 au lieu de 1 000 000.

</Indice>
<Indice>

Remplacer chaque `1024` par `1000`. La structure de la fonction ne change pas.

</Indice>
<Indice>

```text
FONCTION taille_lisible(octets)
    SI octets ≥ 1 000 000 000 ALORS RENVOYER octets ÷ 1 000 000 000 suivi de " Go"
    SINON SI octets ≥ 1 000 000 ALORS RENVOYER octets ÷ 1 000 000 suivi de " Mo"
    SINON SI octets ≥ 1 000 ALORS RENVOYER octets ÷ 1 000 suivi de " ko"
    SINON RENVOYER octets suivi de " octets"
FIN FONCTION
```

</Indice>
</Indices>

<Correction>

```python
# Avant correction : 2.384185791015625 Mo (puissances de 2 : 1 024)
def taille_lisible(octets):
    if octets >= 1000 * 1000 * 1000:
        return str(octets / (1000 * 1000 * 1000)) + ' Go'
    elif octets >= 1000 * 1000:
        return str(octets / (1000 * 1000)) + ' Mo'
    elif octets >= 1000:
        return str(octets / 1000) + ' ko'
    else:
        return str(octets) + ' octets'

print(taille_lisible(2500000))
```

</Correction>
</Enonce>
<CodeDepart>

```python
def taille_lisible(octets):
    if octets >= 1024 * 1024 * 1024:
        return str(octets / (1024 * 1024 * 1024)) + ' Go'
    elif octets >= 1024 * 1024:
        return str(octets / (1024 * 1024)) + ' Mo'
    elif octets >= 1024:
        return str(octets / 1024) + ' ko'
    else:
        return str(octets) + ' octets'

print(taille_lisible(2500000))
```

</CodeDepart>
<Verification>

```python
assert taille_lisible(2500000) == "2.5 Mo", "2 500 000 octets s'écrivent 2.5 Mo."
assert taille_lisible(3000) == "3.0 ko", "3 000 octets s'écrivent 3.0 ko."
assert taille_lisible(500) == "500 octets", "En dessous de 1 000, la taille reste en octets."
assert taille_lisible(2000000000) == "2.0 Go", "2 000 000 000 octets s'écrivent 2.0 Go."
assert taille_lisible(1000) == "1.0 ko", "1 000 octets font exactement 1 ko."
assert "1024" not in PROGRAMME, "Plus aucune puissance de 2 : 1 ko vaut 1 000 octets."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c1-3-2" label="3.2 [Moyen] - Relever moins souvent" type="python">
<Enonce>
### Relever moins souvent

La liste `temperatures` contient la température relevée à chaque heure d'une journée, de 0 h à 24 h : `temperatures[16]` est la température à 16 h. Le programme ne garde qu'un relevé toutes les `pas` heures.

1. Avec `pas = 1`, **prédire** le nombre de mesures affiché, puis exécuter.
2. **Modifier** le programme pour ne garder qu'un relevé toutes les 6 heures. Prédire d'abord la liste `releves` obtenue.
3. **Ajouter** une variable `perte` qui contient l'écart entre le vrai maximum de la journée (`max(temperatures)`) et le maximum relevé, et l'afficher.

<PostIt>

- `range(0, 25, 6)` : 0, 6, 12, 18, 24
- `liste.append(x)` : ajoute `x` à la fin de la liste
- `max(liste)` : la plus grande valeur de la liste
- `temperatures[h]` : la valeur d'indice `h`, ici la température à `h` heures

</PostIt>

<Indices>
<Indice>

De 0 à 24 h, il y a 25 heures pleines. Avec `pas = 6`, seules les heures 0, 6, 12, 18 et 24 sont gardées.

</Indice>
<Indice>

Seule la valeur de `pas` change. Ensuite, `perte = max(temperatures) - max(releves)`.

</Indice>
<Indice>

```text
pas ← 6
releves ← liste vide
POUR heure ALLANT DE 0 À 24 PAR PAS DE pas
    ajouter temperatures[heure] à releves
FIN POUR
perte ← maximum de temperatures − maximum de releves
AFFICHER perte
```

</Indice>
</Indices>

<Correction>

```python
# Avec pas = 1 : 25 mesures.
temperatures = [9.5, 8.7, 8.2, 8.0, 8.2, 8.7, 9.5, 10.5, 11.7, 13.0, 14.3, 15.5, 16.5,
                17.3, 17.8, 16.5, 10.8, 15.9, 16.5, 15.5, 14.3, 13.0, 11.7, 10.5, 9.5]
pas = 6
releves = []
for heure in range(0, 25, pas):
    releves.append(temperatures[heure])
print(len(releves), 'mesures :', releves)
print('Maximum relevé :', max(releves))
perte = max(temperatures) - max(releves)
print('Écart avec le vrai maximum :', round(perte, 1))
# releves = [9.5, 9.5, 16.5, 16.5, 9.5] : le maximum de 17,8 °C à 14 h et l'averse de 16 h sont manqués.
```

</Correction>
</Enonce>
<CodeDepart>

```python
temperatures = [9.5, 8.7, 8.2, 8.0, 8.2, 8.7, 9.5, 10.5, 11.7, 13.0, 14.3, 15.5, 16.5,
                17.3, 17.8, 16.5, 10.8, 15.9, 16.5, 15.5, 14.3, 13.0, 11.7, 10.5, 9.5]
pas = 1
releves = []
for heure in range(0, 25, pas):
    releves.append(temperatures[heure])
print(len(releves), 'mesures :', releves)
print('Maximum relevé :', max(releves))
```

</CodeDepart>
<Verification>

```python
assert pas == 6, "Un relevé toutes les 6 heures : pas vaut 6."
assert releves == [9.5, 9.5, 16.5, 16.5, 9.5], "Les relevés de 0 h, 6 h, 12 h, 18 h et 24 h."
assert len(temperatures) == 25 and temperatures[16] == 10.8, "La liste temperatures reste inchangée."
assert abs(perte - 1.3) < 1e-9, "Le vrai maximum (17,8) dépasse le maximum relevé (16,5) de 1,3 °C."
assert "5 mesures" in SORTIE, "Le programme affiche 5 mesures."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c1-3-3" label="3.3 [Moyen] - Un filtre sur les pixels" type="python">
<Enonce>
### Un filtre sur les pixels

Une image est représentée par une liste de lignes ; chaque ligne est une liste de pixels `(rouge, vert, bleu)`. Le programme chargé dans l'éditeur fabrique le négatif de l'image dans `resultat`, sans modifier `image`.

1. **Prédire** le premier pixel de `resultat`, puis exécuter.
2. **Modifier** le programme pour que `resultat` soit l'image en **niveaux de gris** : chaque pixel devient `(g, g, g)`, où `g = (r + v + b) // 3` est la moyenne entière des trois composantes.
3. Quel gris obtient-on pour le pelage `(200, 90, 30)` ? Que devient un pixel déjà gris, comme `(20, 20, 20)` ?

<PostIt>

- `for (r, v, b) in ligne:` : `r`, `v`, `b` prennent les trois composantes de chaque pixel
- `(r + v + b) // 3` : la moyenne, arrondie à l'entier inférieur
- un gris a ses trois composantes égales
- un filtre applique le même calcul à chaque pixel

</PostIt>

<Indices>
<Indice>

Négatif du premier pixel : 255 − 200, 255 − 90, 255 − 30.

</Indice>
<Indice>

Seul le calcul du nouveau pixel change : calculer `g`, puis ajouter `(g, g, g)` à `nouvelle`.

</Indice>
<Indice>

```text
resultat ← liste vide
POUR CHAQUE ligne DE image
    nouvelle ← liste vide
    POUR CHAQUE pixel (r, v, b) DE ligne
        g ← (r + v + b) // 3
        ajouter (g, g, g) à nouvelle
    FIN POUR
    ajouter nouvelle à resultat
FIN POUR
AFFICHER resultat
```

</Indice>
</Indices>

<Correction>

```python
# Négatif du premier pixel : (55, 165, 225)
image = [
    [(200, 90, 30), (255, 255, 255)],
    [(20, 20, 20), (200, 90, 30)],
]
resultat = []
for ligne in image:
    nouvelle = []
    for (r, v, b) in ligne:
        g = (r + v + b) // 3
        nouvelle.append((g, g, g))
    resultat.append(nouvelle)
print(resultat)
# Le pelage devient (106, 106, 106) ; (20, 20, 20) reste (20, 20, 20).
```

</Correction>
</Enonce>
<CodeDepart>

```python
image = [
    [(200, 90, 30), (255, 255, 255)],
    [(20, 20, 20), (200, 90, 30)],
]
resultat = []
for ligne in image:
    nouvelle = []
    for (r, v, b) in ligne:
        nouvelle.append((255 - r, 255 - v, 255 - b))
    resultat.append(nouvelle)
print(resultat)
```

</CodeDepart>
<Verification>

```python
assert image == [[(200, 90, 30), (255, 255, 255)], [(20, 20, 20), (200, 90, 30)]], "L'image d'origine ne change pas."
assert resultat[0][0] == (106, 106, 106), "Le pelage (200, 90, 30) devient (106, 106, 106)."
assert resultat[0][1] == (255, 255, 255), "Le blanc reste blanc."
assert resultat[1][0] == (20, 20, 20), "Un pixel déjà gris ne change pas."
assert resultat == [[(106, 106, 106), (255, 255, 255)], [(20, 20, 20), (106, 106, 106)]], "Toute l'image passe en niveaux de gris."
```

</Verification>
</ExerciseSection>

<ExerciseSection id="iai-c1-3-4" label="3.4 [Moyen] - Précision, volume et compression" type="lecture">
<Enonce>
### Précision, volume et compression

1. Une station météo mesure la température toutes les heures, sur 10 bits par mesure. Une autre la mesure toutes les minutes, avec la même précision. Combien de données chacune produit-elle par jour ? Quel avantage et quel inconvénient a la seconde ?
2. Pour chaque situation, dire s'il faut une compression **sans perte** ou si une compression **avec perte** est acceptable, et justifier :
   a. envoyer un programme Python à un camarade ;
   b. publier une photo de vacances sur un réseau social ;
   c. archiver une radio médicale qui servira à un diagnostic ;
   d. écouter de la musique en ligne dans le bus.
3. Une photo JPEG est ouverte, retouchée, réenregistrée en JPEG, et cela dix fois de suite. Que risque-t-il de se passer ?
4. Une photo a été compressée en JPEG avec une qualité très basse. Peut-on retrouver la photo d'origine en la réenregistrant en PNG ? Pourquoi ?

<PostIt>

- plus de mesures ou plus de bits : plus fidèle, plus de données
- sans perte : la décompression redonne exactement les données
- avec perte : des détails disparaissent définitivement
- 1 jour = 24 heures = 1 440 minutes

</PostIt>

<Correction>

1. Toutes les heures : 24 × 10 = 240 bits, soit 30 octets par jour. Toutes les minutes : 1 440 × 10 = 14 400 bits, soit 1 800 octets (1,8 ko) par jour, 60 fois plus. La seconde station voit les variations rapides (une averse, un coup de vent) qui passent entre deux relevés horaires, mais elle produit 60 fois plus de données à stocker et à transmettre.
2. a. Sans perte : un seul caractère changé et le programme ne fonctionne plus. b. Avec perte acceptable : la perte passe inaperçue à l'écran et le fichier est bien plus léger. c. Sans perte : un détail supprimé pourrait fausser le diagnostic. d. Avec perte acceptable : la différence est inaudible dans le bruit du bus et le volume de données est beaucoup plus faible.
3. Chaque enregistrement en JPEG supprime de nouveaux détails : les pertes s'accumulent et des défauts (blocs, halos autour des contours) apparaissent.
4. Non. Le PNG conserve exactement ce qu'on lui donne, c'est-à-dire l'image déjà dégradée. Les détails supprimés par la compression avec perte ne peuvent pas être retrouvés.

</Correction>
</Enonce>
</ExerciseSection>

</ExerciseTabs>
