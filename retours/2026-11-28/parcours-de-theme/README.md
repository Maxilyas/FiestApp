# Les parcours de thème sortent du bas d'« Apprendre » — la maquette (28 novembre 2026)

« Je trouve que dans la campagne l'onglet apprendre, carnet de révision
c'est top mais les parcours de thème qu'il y a en dessous ça fait un peu
délaissé car déjà ça fait scroller. Est ce que tu aurais une idée pour que
ça soit plus visible, ergonomique et facilement utilisable pour les
joueurs ? Aujourd'hui y'a vraiment trop de thème de proposé. D'un point de
vue récompense, qu'est ce qu'on y gagne ? » (le propriétaire).

## La décision

« Je valide tout, je veux bien les trophées avec ce chantier » (le
propriétaire, le même jour, devant la seconde planche). C'est fait, dans le
même lot :

1. **Un sous-menu dans « Apprendre »**, deux volets sous une barre fine :
   « Carnet », d'office, et « Parcours de thème », à son adresse
   (`/campagne#parcours`).
2. **La tuile du carnet intacte** — son titre, son chiffre, la frise de ses
   rendez-vous, sa ligne de gains.
3. **Le volet des parcours sur un écran** : une carte — l'étape à reprendre,
   deux parcours proposés avec leur raison, la recherche —, puis une entrée
   par famille ; tous les parcours dans une feuille, en tuiles.
4. **Un point d'or** sur « Parcours de thème » quand une étape attend.
5. **Trois sujets de trois familles, tirés au hasard**, à qui n'a rien joué.
6. **Trois trophées** : L'Incollable (les parcours accomplis : 1, 5, 15), Le
   Firmament (leurs étoiles : 25, 100, 250), L'Éclectique (les familles où
   l'on en a accompli un : 2, 3, 5).

Où vit le code : `client/src/views/Carnet.tsx` (les volets),
`client/src/views/Parcours.tsx` (la carte, la feuille),
`shared/sentiersDeSujets.ts` (`parcoursPourToi`, `statsDesParcours`),
`shared/sujets.ts` (`sujetsTrouves`), `shared/hautsfaits.ts` (les trois
pistes), `server/src/core/campagne.ts` (`statsDe`, `relireLesParcours`). La
règle `.claude/rules/sentiers.md` en garde le détail et les pièges ; la
décision, `docs/architecture/decisions.md` (« Les parcours de thème ont leur
volet dans « Apprendre », et trois trophées »).

## L'état des lieux

Mesuré sur la vraie base, au téléphone (360 × 640), pour une habituée qui a
des questions à revoir :

| Mesure | Avant |
|---|---|
| Les parcours proposés | 99 : 28 thèmes, 15 univers, 25 pays, 17 époques, 14 fils rouges |
| Où commence leur titre | 673 px, sur un écran haut de 640 (526 avec un carnet vide, la première ligne à 665) |
| La page, l'onglet « Thèmes » ouvert | 2 509 px, 3,9 écrans |
| Ce que leurs lignes disent | 99 fois « à commencer · facile » ; ni recherche, ni suggestion |
| La mission « Réussis une étape d'un parcours » | son bouton « Les parcours » ouvrait le haut du carnet |
| Ce qu'un parcours rapporte en propre | rien : chaque bonne réponse paie comme en série, les étoiles et les étapes ne paient pas, un parcours accompli laisse une couronne sur sa ligne |

## Ce qui a été proposé, et écarté

La première planche montrait trois dispositions :

- **Deux cartes sur un écran** : le carnet ramassé, la carte des parcours
  dessous. Écartée pour son carnet — « Je ne veux pas perdre la frise du
  carnet. Je veux que cela reste intacte (toute la tuile) » —, mais sa carte
  des parcours a plu : « J'aime bien la carte du parcours de thèmes de la
  proposition 1 ».
- **Un onglet « Parcours »**, le quatrième, avec un rayon par famille : le
  plus visible, mais « Sentiers » et « Parcours » côte à côte rouvraient la
  confusion que le déménagement du 12 octobre avait défaite, et la page
  défilait encore de 2,1 écrans.
- **Les parcours de la semaine**, cinq à l'affiche du lundi au dimanche :
  « Je ne veux pas rajouter de choses à faire de la semaine donc parcours de
  la semaine n'est pas une option ».

D'où la seconde, retenue : « On pourrait peut être imaginer un sous menu
sobre et stylisé avec soit carnet soit parcours de thème réglé par défaut
sur le carnet. »

Pour les récompenses, cinq pistes : un titre par parcours accompli
(« Incollable · Harry Potter »), trois trophées à paliers, de l'expérience
par étape validée, des confettis pour les étoiles — aux tarifs des
sentiers, 14 850 confettis pour les 99 parcours, quinze thèmes
légendaires —, un bonus pour l'affiche de la semaine. Seuls les trophées
sont retenus.

## Ce qui est livré, mesuré

Sur la vraie base, la page construite, aux six tailles de téléphone
(360 × 640, 390 × 664, 360 × 740, 412 × 800, 390 × 844, 412 × 915) :

| Écran | Ce qui tient |
|---|---|
| Le carnet, d'office | la barre des volets de 126 à 164 px ; la tuile, 259 px de haut comme avant, 36 px plus bas ; « Réviser » finit à 509 px, la ligne du choix à 584 ; « Ce que j'ai appris » garde son titre visible en 360 × 640 et passe de 33 px sous l'écran ; tout tient dès 390 × 664. La page fait 701 px au lieu de 2 509 |
| Les parcours, une habituée | la carte de 174 à 481 px, les entrées des familles jusqu'à 610 : rien ne défile, à aucune taille |
| Les parcours, qui n'a rien joué | la carte jusqu'à 464 px, les entrées jusqu'à 594 |

La planche (privée) garde les photos des deux tours :
<https://claude.ai/artifact/DkkeXTcq9RThoucAboUxcE>. Elles se refont par
`server/scripts/rendu-campagne.ts` (les états `15-…` à `20-…`), le client
construit d'abord.

## Ce qui reste ouvert

- **Les parts de joueurs des trois trophées sont estimées**
  (`PART_DES_JOUEURS`) : à mesurer sur la production une fois leur volet
  ouvert — la page « Campagne » du QG dit les parcours commencés et les plus
  suivis.
- **Le titre par parcours et l'expérience d'étape** n'ont pas été retenus ce
  jour-là, pas refusés : à reproposer si les trophées ne suffisent pas à
  faire finir un parcours.
- **Le carnet sur le plus petit téléphone** : 33 px de « Ce que j'ai
  appris » sous l'écran, le prix de la barre — la tuile ne se ramasse pas.
