# L'Invasion : les fronts, pays par pays (base livrée)

Mesuré par `/tmp/claude-0/s/079497784116/scratchpad/agents/fronts.ts` (sortie brute : `out.txt`), relancé depuis `server/` avec `npx tsx`. Base lue par `lireLaBase()` : 29 171 questions, 0 refusée. Comptage de `invasion-regles.test.ts` : `niveauDeQuestion(difficulte)` (sans la mesure des réponses), `sujetsDe(meta)`, une question comptée dans chaque sujet qu'elle porte.

Lecture des colonnes : **questions** = facile / moyen / difficile / expert ; **assauts** = min sur les niveaux de (disponibles / demandées par assaut), arrondi bas, avec le mélange de l'anneau (A1 : 5 facile + 5 moyen ; A2 : 2/5/3 facile/moyen/difficile ; A3 : 4 moyen + 5 difficile + 1 expert ; A4 : 2 moyen + 5 difficile + 3 expert ; A5 : 4 difficile + 6 expert). Le serveur écarte en plus les questions à deux réponses (vrai/faux) à partir de l'anneau 2 (`sansVraiFaux`, `campagne.ts:10947`) : j'ai compté aussi ce cas, l'écart est de 0 à 2 questions par niveau et ne change AUCUN nombre d'assauts, sauf « L'insolite » (Turquie : 30 -> 23 assauts). Les nombres ci-dessous sont donc ceux du test, sauf mention.

Cohérence : **E** évidente, **D** défendable, **A** arbitraire.

## Anneau 1 (11 territoires)

| Territoire | Front | Questions | Assauts | Cohérence |
|---|---|---|---|---|
| Irlande | Irlande | 28/33/33/24 | 5 | pays |
| | Halloween | 69/70/72/64 | 13 | E (Samhain) |
| | Années 90 | 240/354/367/239 | 48 | A |
| Royaume-Uni | Royaume-Uni | 166/234/265/167 | 33 | pays |
| | Harry Potter | 46/48/53/39 | 9 | E |
| | James Bond | 26/30/32/23 | 5 | E |
| Pays nordiques | Pays nordiques | 37/67/120/66 | 7 | pays |
| | Noël | 91/75/79/57 | 15 | D (Laponie, le Père Noël) |
| | Années 70 | 129/203/283/202 | 25 | A |
| Pays-Bas | Pays-Bas | 30/31/33/25 | 6 | pays |
| | Le Grand Siècle | 67/62/72/72 | 12 | D/A (le Siècle d'or est néerlandais, mais « Grand Siècle » se lit Louis XIV) |
| | La santé | 321/295/237/117 | 59 | A |
| Allemagne | Allemagne | 65/104/132/69 | 13 | pays |
| | 2e Guerre mondiale | 67/72/75/56 | 13 | E |
| | Les marques | 113/106/85/50 | 21 | D (BMW, Adidas, Haribo) |
| Pologne | Pologne | 26/30/33/23 | 5 | pays |
| | Pionnières | 159/237/347/245 | 31 | D (Marie Curie) |
| | 1919-1938 | 111/132/179/170 | 22 | D/A (l'indépendance retrouvée) |
| Autriche | Autriche | 18/35/46/27 | 3 | pays |
| | Les Lumières | 60/88/107/81 | 12 | D/A (Marie-Antoinette, Mozart) |
| | Le XIXe | 225/359/408/312 | 45 | D (Sissi, l'Empire) |
| Espagne | Espagne | 64/82/70/38 | 12 | pays |
| | L'espagnol | 100/78/51/28 | 15 | E |
| | Monuments | 155/162/134/82 | 31 | D (Alhambra, Sagrada Familia) |
| Portugal | Portugal | 26/32/31/22 | 5 | pays |
| | La mer et les marins | 52/62/60/47 | 10 | E |
| | Les premières fois | 128/163/174/157 | 25 | D (les Découvertes) |
| Italie | Italie | 126/179/195/135 | 25 | pays |
| | Renaissance | 41/56/80/63 | 8 | E |
| | Moyen Âge | 28/28/53/56 | 5 | D |
| Grèce | Grèce | 58/55/49/31 | 11 | pays |
| | Mythes et légendes | 167/156/161/115 | 31 | E |
| | Grands rendez-vous du sport | 134/162/162/104 | 26 | D (les JO) |

## Anneau 2 (4 territoires, la Russie est un bastion)

| Territoire | Front | Questions | Assauts | Cohérence |
|---|---|---|---|---|
| Russie | Russie | 40/68/68/49 | 13 | pays |
| | La danse | 264/292/285/169 | 58 | D (le Bolchoï, mais « danse » est aussi tango et salsa) |
| | Années 50 | 159/192/202/140 | 38 | D (guerre froide, Spoutnik) |
| Turquie | Turquie | 25/32/32/23 | 6 | pays |
| | L'Antiquité | 34/30/48/26 | 6 | D (Troie, Éphèse) |
| | L'insolite | 68/152/225/460 (sans vrai/faux : 47/117/188/408) | 30 (sans vrai/faux : 23) | A |
| Égypte | Égypte | 43/27/28/20 | 5 | pays |
| | Mystères et trésors | 30/31/32/23 | 6 | E |
| | Tintin | 32/32/34/26 | 6 | D (Les Cigares du pharaon) |
| Afrique | Afrique | 49/120/154/107 | 24 | pays |
| | Les animaux | 487/383/354/268 | 76 | E |
| | La francophonie | 126/136/155/94 | 27 | E |

## Anneau 3 (4 territoires, les États-Unis sont un bastion)

| Territoire | Front | Questions | Assauts | Cohérence |
|---|---|---|---|---|
| Canada | Canada | 36/38/46/35 | 9 | pays |
| | L'anglais | 97/90/58/28 | 11 | D (pays bilingue) |
| | Années 80 | 179/285/293/219 | 58 | A |
| États-Unis | États-Unis | 270/292/337/212 | 67 | pays |
| | Marvel | 42/48/51/37 | 10 | E |
| | Le petit écran | 274/325/289/175 | 57 | E |
| Mexique | Mexique | 30/33/34/23 | 6 | pays |
| | Volcans et océans | 183/189/214/141 | 42 | D (Popocatépetl, mais le thème est mondial) |
| | Le calcul mental | 35/62/45/38 | 9 | A |
| Amérique du Sud | Amérique du Sud | 61/99/120/74 | 24 | pays |
| | Dinosaures | 57/75/97/62 | 18 | D (Patagonie) |
| | L'aviation | 34/32/32/23 | 6 | A (Santos-Dumont) |

## Anneau 4 (6 territoires, la Chine et l'Australie sont des bastions)

| Territoire | Front | Questions | Assauts | Cohérence |
|---|---|---|---|---|
| Chine | Chine | 50/59/39/32 | 7 | pays |
| | Les inventions | 67/98/134/104 | 26 | E (poudre, papier, boussole) |
| | Années 2010 | 206/303/335/189 | 63 | A |
| Corée | Corée | 28/29/33/23 | 6 | pays |
| | Jeux vidéo | 113/127/136/88 | 27 | D (e-sport) |
| | Depuis 2020 | 67/103/104/58 | 19 | D/A (Squid Game, K-pop, vaguement) |
| Japon | Japon | 73/76/98/58 | 19 | pays |
| | Pokémon | 30/34/35/20 | 6 | E |
| | Nintendo | 39/36/36/25 | 7 | E |
| Inde | Inde | 33/33/35/24 | 7 | pays |
| | Informatique | 91/99/99/72 | 19 | D (Bangalore) |
| | 1939-1949 | 118/144/183/145 | 36 | D (l'indépendance, 1947) |
| Asie du Sud-Est | Asie du Sud-Est | 11/49/62/36 | 12 | pays |
| | Plongée | 40/47/33/13 | 4 | D (Thaïlande, Bali) |
| | Années 60 | 144/206/282/224 | 56 | D (la guerre du Vietnam) |
| Australie | Australie | 26/24/57/24 | 8 | pays |
| | Les records | 73/118/163/157 | 32 | D/A (Ayers Rock, Grande Barrière) |
| | Disney et Pixar | 116/86/56/40 | 11 | A |

## Anneau 5 (le vaisseau-mère, bastion)

| Territoire | Front | Questions | Assauts | Cohérence |
|---|---|---|---|---|
| Vaisseau-mère | Astronomie | 89/96/98/69 | 11 | E |
| | Star Wars | 48/52/52/39 | 6 | E |
| | Stargate | 54/47/41/34 | 5 | E |

## Les fronts fragiles

Un joueur assidu fait 48 assauts (3 par jour, 16 jours). Sur 78 fronts, 44 offrent moins de 16 assauts différents (un par jour de saison), et en pratique les joueurs se répartissent. Le tirage sert les questions les moins récemment vues d'abord, donc les redites commencent au-delà du nombre d'assauts du tableau, sans disparaître d'un coup. Je classe donc par seuil de gêne.

Critiques (au plus 5 assauts différents ; la redite arrive en une semaine pour qui s'y acharne) :
- **Autriche (pays) : 3** (facile : 18 questions, il en faut 5 par assaut). Le plus fragile de la carte.
- **Plongée (A4) : 4** (expert : 13 pour 3 demandées par assaut). Presque un niveau qui manque.
- **Irlande 5, Pologne 5, Portugal 5, Égypte 5** (pays) ; **James Bond 5** (A1) ; **Moyen Âge 5** (Italie, A1) ; **Stargate 5** (A5).

Tendus (6 à 7) : Pays-Bas 6, Turquie 6, Mexique 6, Corée 6, Antiquité 6 (A2), Mystères 6, Tintin 6, Pokémon 6, L'aviation 6, Star Wars 6 (A5), Pays nordiques 7, Inde 7, Chine 7, Nintendo 7.

Niveau qui manque presque : Autriche facile (18), Plongée expert (13), Égypte moyen/difficile (27/28 pour 5 et 3 par assaut), Asie du Sud-Est facile (11 : sans effet, l'anneau 4 n'en demande pas), Chine difficile (39 pour 5 : 7 assauts). Au vaisseau, l'expert est le niveau le plus mince (Stargate 34 pour 6 : 5 assauts).

Par territoire, la somme des trois fronts reste confortable presque partout (somme des trois fronts, la plus basse : Égypte 17, vaisseau-mère 22, Japon 32, Turquie 35, Italie 38, Portugal 40 ; tous les autres dépassent 45) : le risque est le joueur qui revient sur UN front, pas le territoire, et la fiche affiche les trois sur le même plan.

Avertissements de mesure : c'est le nombre d'assauts SANS redite ; le tirage peut emprunter un niveau voisin (`EMPRUNTS`) quand un niveau s'épuise, donc ce minimum est une borne basse. Une même question peut aussi servir deux fronts (une question « Harry Potter » est aussi « Années 2000 »).

## Les sujets du catalogue qui ne sont le front d'aucun territoire

Colonnes : questions facile/moyen/difficile/expert, puis assauts possibles A1 / A2 / A3 / A4 / A5 (calculés par `cand.ts`).

Univers et pop culture :
| Sujet | Questions | A1 | A2 | A3 | A4 | A5 |
|---|---|---|---|---|---|---|
| Astérix | 43/31/31/19 | 6 | 6 | 6 | 6 | 3 |
| Friends | 45/39/24/9 | 7 | 7 | 4 | 3 | 1 |
| Game of Thrones | 40/47/23/9 | 8 | 7 | 4 | 3 | 1 |
| Kaamelott | 35/42/55/34 | 7 | 8 | 10 | 11 | 5 |
| Lost | 50/44/41/42 | 8 | 8 | 8 | 8 | 7 |
| Le Seigneur des anneaux | 44/51/51/38 | 8 | 10 | 10 | 10 | 6 |
(Pour mémoire, déjà front : Disney 17/17/11/11/6, Marvel 8/9/10/10/6, Star Wars 9/10/10/10/6.)
Verdict : le Seigneur des anneaux, Lost et Kaamelott tiennent de A1 à A4 (jusqu'à 5-7 à A5) ; Astérix tient jusqu'à A4 à 6 assauts ; **Friends et Game of Thrones n'ont pas d'experts (9)** : corrects en A1/A2 (7-8), à 3-4 assauts dès A3, inutilisables au vaisseau.

Fêtes, époques et fils rouges profonds (pas d'« univers ») :
| Sujet | Questions | A1 | A2 | A3 | A4 | A5 |
|---|---|---|---|---|---|---|
| La BD et le manga | 163/149/149/108 | 29 | 29 | 29 | 29 | 18 |
| La langue française | 197/183/146/86 | 36 | 36 | 29 | 28 | 14 |
| Nouvel An | 69/65/70/61 | 13 | 13 | 14 | 14 | 10 |
| L'amour | 56/61/78/59 | 11 | 12 | 15 | 15 | 9 |
| Anniversaires | 71/63/69/50 | 12 | 12 | 13 | 13 | 8 |
| Années 2000 | 268/357/365/236 | 53 | 71 | 73 | 73 | 39 |
| 1900-1918 | 92/119/144/122 | 18 | 23 | 28 | 28 | 20 |
| Paris | 96/112/97/68 | 19 | 22 | 19 | 19 | 11 |
| Les pièges | 47/201/303/657 | 9 | 23 | 50 | 60 | 75 |
| Surnoms | 160/181/184/117 | 32 | 36 | 36 | 36 | 19 |
| Mots | 117/210/223/195 | 23 | 42 | 44 | 44 | 32 |
| Souvenirs d'enfance | 336/91/38/12 | 18 | 12 | 7 | 4 | 2 |
| Rois de France, Révolution et Empire, Présidents, Polar, Citations, Outre-mer | 100 à 190 chacun | 5 à 10 | 6 à 12 | 6 à 10 | 6 à 10 | 3 à 5 |

Aussi libre : L'équitation (77/87/48/15 : 15/16/9/5/2).

**Cinéma, séries, musique, cuisine, football ne sont pas des sujets du catalogue** (`SUJETS`), seulement des catégories (« Cinéma & séries », « Musique », « Cuisine », « Sport ») et leurs rubriques (`RUBRIQUES`, famille « rubrique »). Un front doit aujourd'hui être dans `SUJETS` (`invasion-regles.test.ts:100-113`). Rubriques mesurées (comptage direct par `categorie`/`sousTheme`, `rub.ts`), assauts A1 / A3 / A4 / A5 :
- Séries 217/248/213/127 : 43 / 42 / 42 / 21. Sagas et super-héros : 34 / 42 / 42 / 21. Cinéma du monde : 29 / 20 / 20 / 12. Animation : 18 / 16 / 16 / 10. Répliques cultes : 17 / 22 / 22 / 16.
- Football 89/75/44/33 : 15 / 8 / 8 / 5 (expert mince). Rugby : 11 / 12 / 12 / 7. Tennis : 9 / 14 / 11 / 5.
- Musique : Chanson française 14 / 16 / 12 / 6 ; Pop et rock 15 / 15 / 11 / 5 ; Rap et électro 13 / 15 / 15 / 9 ; Classique 15 / 15 / 13 / 6.
- Cuisine : Cuisines du monde 15 / 17 / 17 / 10 ; Spécialités françaises 12 / 15 / 11 / 5 ; Fromages 8 / 11 / 11 / 8 ; Desserts 13 / 12 / 12 / 6.
Les catégories entières sont très profondes (Cinéma & séries 943/1004/980/698, Musique 585/649/654/434, Cuisine 467/503/526/360, Sport 638/702/635/415), mais ce ne sont pas des fronts possibles sans changer le modèle (`Territoire.fronts` = clés de sujet). Je n'ai pas mesuré si le client (icône `iconeDuSujet`, couleur de piste) et `categorieDuSujet` prennent proprement une rubrique ; `sujetParCle` les connaît, donc le serveur le fera sans doute, mais c'est à vérifier avant d'en promettre.

## Pistes de carte

Règles tenues : pays d'abord, deux thèmes, un thème une seule fois, difficulté suivant l'anneau, paires évidentes d'abord. Toute piste a un prix : les pays sont minces (110 à 130 questions), les univers aussi. Remplacer un thème profond par un univers populaire fait gagner en cohérence et perdre en profondeur (indiqué à chaque ligne).

### Piste A : retouches (6 changements, toutes les paires deviennent au moins défendables)
| Territoire | Avant -> après | Pourquoi | Assauts |
|---|---|---|---|
| Irlande | Années 90 -> **Game of Thrones** | Winterfell se tourne en Irlande du Nord ; l'arbitraire part. Perte de profondeur. | 48 -> 8 (A1) |
| Italie | Moyen Âge -> **Astérix** | Romains et Rome ; Astérix plus aimé que le Moyen Âge ; une marche de plus. | 5 -> 6 |
| Turquie | Antiquité -> **Moyen Âge** | Byzance, les Ottomans ; libère l'Antiquité pour l'Égypte. | 6 -> 5 (A2) |
| Égypte | Mystères -> **Antiquité** | Pharaons : plus évident encore qu'« Mystères ». | 6 -> 6 |
| Mexique | Calcul mental -> **Mystères et trésors** | Mayas, Aztèques, trésors ; l'arbitraire part. | 9 -> 6 (A3) |
| Chine | Années 2010 -> **Nouvel An** | Le Nouvel An chinois ; l'arbitraire part. Perte de profondeur. | 63 -> 14 (A4) |
Résultat : plus aucune paire arbitraire sauf Pays-Bas/Santé, Pays nordiques/Années 70, Turquie/Insolite, Canada/Années 80, Amérique du Sud/Aviation, Australie/Disney (pas de candidat libre sûr). Fragilité : le bas passe de 5 à 6 assauts presque partout, Turquie et Égypte restent à 5-6 (le plancher de la carte reste l'Autriche, 3, que seule de nouvelles questions règlent).

### Piste B : pop-culture en avant (A, plus 4 changements)
| Territoire | Avant -> après | Pourquoi | Assauts |
|---|---|---|---|
| États-Unis | Petit écran -> **Disney et Pixar** | Hollywood : Marvel + Disney, les deux grandes marques américaines ; libère le petit écran. | 57 -> 11 (A3) |
| Corée | Depuis 2020 -> **Le petit écran** | Séries coréennes mondiales (Squid Game) ; garde 57 assauts. | 19 -> 57 (A4) |
| Australie | Disney et Pixar -> **Lost** | Le vol Oceanic part de Sydney ; sort Disney d'un endroit arbitraire. | 11 -> 8 (A4) |
| Pays nordiques | Années 70 -> **Le Seigneur des anneaux** | Tolkien puise dans les mythes nordiques. | 25 -> 8 (A1) |
Friends et Game of Thrones n'ont pas d'expert : à éviter à partir de l'anneau 3. Kaamelott (7/8/10/11) est le meilleur candidat non placé mais n'a aucun pays évident (la France est la base). La Piste B laisse libres Années 2010, Depuis 2020, Années 70, Années 90 : ils étaient arbitraires.

Contrôle `invasion-regles.test.ts` « base livrée, deux fois » : chacune de ces affectations a au moins 2 x les questions demandées à chaque niveau de son anneau (vérifié sur les chiffres ci-dessus), donc l'épreuve passerait ; je n'ai PAS lancé les tests, ce serait modifier `shared/invasion.ts`.

## Contraintes à rappeler

- **Calendrier** : un front changé après le 19 décembre 2026 déplacerait les assauts en cours (le pli lit le front de chaque assaut ; `emprise` par territoire). Tout changement de `TERRITOIRES` doit entrer avant l'ouverture. Aujourd'hui : 12 décembre.
- **`server/test/invasion-regles.test.ts`**, ce qu'une réattribution touche :
  - L184 : `assaut('malik', 'irlande', …, { front: 'annees-90' })` — « sur un autre front du même territoire », à changer si Années 90 quitte l'Irlande (le pli n'a pas l'air de vérifier le front, à confirmer, mais le test perd son sens). L182-183 utilisent `halloween` à l'Irlande : à garder.
  - « la carte » (L100-113) : pays en premier, sujets du catalogue, un seul emploi ; une rubrique comme front la ferait échouer.
  - « la base livrée » (L117-135) : 2 x le mélange à chaque niveau de chaque front ; c'est la garantie de profondeur : un front de moins de 10 par niveau d'un anneau 1, etc. échoue.
  - La carte à 26 territoires, les routes et les voisins ne dépendent pas des thèmes.
- **`server/test/invasion.test.ts`** : L170 (`royaume-uni` + `halloween` -> « pas sur ce territoire », il faut que Halloween ne devienne pas un front du Royaume-Uni) et L209 (`irlande` + `halloween`) ; le reste n'emploie que les pays.
- Hors test : `server/scripts/rendu-qg.ts:782` cite `antiquite` (sans rapport avec l'Invasion), `docs/` ne liste pas les fronts. Le plus long nom de front règle la fiche (`mesurerLaFiche` dans `rendu-invasion.ts` : « le plus long nom de front ») : un nouveau nom plus long demande de relancer ce rendu. Le tutoriel et la peinture de la carte ne dépendent pas des thèmes.
- Un thème qui s'ajoute à une carte déjà écrite n'a pas besoin de `VERSION_BAREME` ; ce n'est pas un barème.

## Ce que je n'ai pas pu mesurer

- Les niveaux sont ceux de l'a priori de la base (`niveauDeQuestion` sans `mesure`), comme le test ; en production, les réponses de campagne en déplacent (une question « facile » mal réussie devient moyenne), donc les comptes par niveau bougent.
- Les « jouables » du serveur retirent encore la réserve du quiz du jour et les questions retirées par le QG (`jouables`, état de la base en ligne) : non mesuré ici.
- Le nombre d'assauts est une borne basse (emprunts de niveau possibles) et ne dit rien de la similarité entre questions (jumelles, mêmes faits sous plusieurs faces, `faces.ts`) que le tirage rétrograde.
- Je n'ai pas lancé `invasion-regles.test.ts` sur les pistes (lecture seule).
- Je n'ai pas vérifié l'affichage client d'une rubrique comme front.
