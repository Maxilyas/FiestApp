# Les peintures du butin de l'Invasion

Les originaux payés, gardés ici : la chaîne les range dans `export/`, hors du
dépôt, sur la machine qui les a peints — un conteneur qu'on rend. Recopiés
dans `export/…/production/`, ils évitent de repayer une version rare ou une
découpe (skill `peindre`). Le budget validé : 9 à 11 $ pour les quatre objets ; dépensé : 7,43 $, la carte habitée, le monde de la carte plein écran et les poses de l'arrivée compris.

## L'avatar, « La Mémoire du monde » (`lg:memoire`) — 0,42 $

`server/scripts/anime/legendaires.ts`, en direct (`gemini-3-pro-image`, 1K),
le 6 décembre 2026 : l'illustration, sa version rare et la découpe, du
premier coup — la découpe alignée sans ⚠ (74 % transparent, écart 19). Une
raie manta de lumière, ses ailes couvertes des signes de toutes les
écritures, au-dessus de la Terre qui se rallume, le vaisseau-mère brisé au
loin ; la rare, de marbre et d'argent dans une nébuleuse violette. Elle sort
tout entière du cercle (`entier`). Recopier `legendaire/` dans
`export/legendaires/production/` avant de la repeindre.

## Le fond, « La Terre rallumée » (`terre-rallumee`) — 0,14 $

`server/scripts/anime/decors.ts --groupe=invasion`, en direct (2K, 2:3), le
6 décembre 2026, du premier coup : la face nocturne de la Terre qui se
rallume ville après ville, le vaisseau-mère en morceaux au loin, l'espace
calme en haut, où s'écrit le prénom. Regardé sur la carte de l'habituée,
recto et dos (`FONDS_A_L_ESSAI=../export/decors/app rendu-carte.ts … essai`).
Recopier `fond/` dans `export/decors/originaux/` avant de le repeindre.

## Le thème, « Le Signal » (`lesignal`) — 0,29 $

Dessiné en CSS (la console de nuit d'une balise : ses ondes depuis le coin
haut, la ligne d'un oscilloscope au-dessus du menu), seule sa marche du podium
est peinte : `decors.ts --seulement=marche-lesignal`, en direct, deux fois le
6 décembre 2026 — le premier essai (`marche-lesignal-premier-essai.jpg`) avait
un pylône deux fois plus haut que sa case et une frange magenta ; le second,
livré, une balise basse et un micro de laiton, sans ⚠. `theme/` se recopie
dans `export/decors/originaux/` avant de la repeindre.

## Le compagnon, « Le Transfuge » (`transfuge`) — 3,37 $

`server/scripts/anime/compagnons.ts transfuge --style=lumineux` (le style de la
luciole), en direct, le 6 décembre 2026, en trois temps pour juger avant de
payer : la planche de modèle seule (`--seulement=feuille-lumineux
--exactement`), puis les quatre formes (`--seulement=eclos,jeune,adulte,etoiles
--exactement`), puis le reste — décors, découpes, trois humeurs par forme — et
le monde vivant de la forme ultime, ses petites lunes (24 images, rien de
repeint). Un petit Amnésien passé de notre côté : le vert d'eau des
envahisseurs, l'or de la mémoire rendue, des branchies d'axolotl ; découpé sur
le magenta (sa peau est verte), ses branchies de nébuleuse rendues opaques.
Livré par `livrer-compagnons.ts transfuge` ; regardé dans sa niche sur chaque
page (`COMPAGNON=transfuge rendu-niche.ts`). Pas de bond. `compagnon/` est ce
que la chaîne attend dans `export/compagnons/transfuge/` (son dossier `app`,
les illustrations, les consignes et le journal) : recopié là, elle reprend
sans rien repayer.

## Sa métamorphose de l'Éclat, « Le transfuge-nébuleuse » — 1,12 $

Le même jour, à la demande du propriétaire (« Je veux bien la métamorphose de
l'éclat ») : trois essayées d'après la forme ultime (0,42 $) — la nébuleuse,
le cristal, l'éclipse (`eclat-*.jpg`) —, la nébuleuse choisie (« J'aime bien la
nébuleuse pour l'éclat »), puis achevée par `--eclat=nebuleuse` : son décor
seul, sa découpe sur le vert (elle n'a plus rien de vert), ses trois humeurs
(0,70 $). Son décor garde la forme des branchies en nuages : l'animal les
recouvre exactement. Le cristal et l'éclipse sont gardés de côté (`ecartee`
dans la chaîne) : le propriétaire a demandé s'ils pouvaient devenir des
matières du Transfuge, comme celles des légendaires — faisable, mais une
règle de plus (les compagnons ne se taillent pas, et une matière est un filtre
de couleur, pas une peinture) —, puis a préféré s'en tenir là pour l'instant
(« restons sur ce que l'on a »).

## La carte habitée — 0,57 $

Le même soir (« la carte, on ne sait pas trop ce que l'on fait et ce n'est pas
assez "habité" […] j'aimerais pouvoir me projeter sur qui je combats ! ») :
`decors.ts --seulement=invasion-carte,invasion-amnesien,invasion-colosse,invasion-vaisseau`,
en direct, les quatre du premier coup. La carte se peint sur son croquis
(`croquis-carte-de-l-invasion.png`, tracé par `croquis-de-l-invasion.ts` autour
des points des territoires : la carte n'est pas un planisphère, et une carte du
monde peinte d'après des mots aurait mis ses terres ailleurs) — une nuit
d'hiver, la neige au nord, des côtes d'or. Les trois figures, sur le magenta :
l'Amnésien, de l'espèce du Transfuge mais hostile, un souvenir d'or volé dans la
griffe ; le Colosse des bastions, sur ses flèches de cristal ; le vaisseau-mère.
`carte/` se recopie dans `export/decors/originaux/` avant d'en repeindre une.

## Le monde de la carte plein écran — 0,25 $

Le 10 décembre 2026 (« lorsque l'on clique sur l'invasion on soit vraiment dans
la carte, et que l'on bouge pour voir les pays », puis, parmi les propositions,
« vrais contours » et « les deux mêlés » : un fond peint sous des contours
tracés par le code) : `decors.ts --seulement=invasion-monde`, en direct, 4K,
3:2, du premier coup. Il se peint sur le croquis des vrais contours
(`croquis-monde-de-l-invasion.png`, tracé par `monde-de-l-invasion.ts` d'après
Natural Earth) — les contours que la page redessine par-dessus tombent sur ses
côtes, vérifié en les superposant. Une nuit satellite : les déserts plus
chauds, la neige au nord, de rares lumières. Gardé ici en WebP (qualité 90,
`invasion-monde.webp`) plutôt qu'en JPEG de 6,6 Mo : la chaîne lit l'un comme
l'autre. Livré en 2560 de large.

## Les poses de l'arrivée des Amnésiens — 1,27 $

Le 12 décembre 2026, pour l'animation qui présente l'ennemi (le propriétaire :
« les amnésiens qui viennent et qui disent "Mouahaha, nous allons voler tout
votre savoir" un peu sur le ton humoristique », puis « est ce que l'on pourrait
pas faire de l'animation carrément ? pas forcément en ayant à peindre le
tout ») : huit poses clés, que la page enchaîne — le reste est du code.
`decors.ts --seulement=invasion-chef-rire,…`, en direct, 1K, chacune repeinte
D'APRÈS la figure livrée (`source` : le Colosse pour le chef, l'Amnésien pour
son second), à la même place dans la toile — elles se superposent sans sauter.

- Le chef (d'après `invasion-colosse`) : `chef-rire` (les poings levés),
  `chef-menace` (le doigt pointé vers nous), `chef-oubli` (il se gratte le
  casque, les branchies tombantes), `chef-stupeur` (les mains en l'air).
- Son second (d'après `invasion-amnesien`) : `second-souffle` (la griffe en
  cornet), `second-chapardeur` (de profil, la boule d'or sous le bras),
  `second-surpris` (les yeux ronds), `second-rire`.

Du premier coup pour sept ; le chapardeur repeint une fois : « on tiptoe » lui
avait donné deux jambes de grenouille (`invasion-second-chapardeur.essai-1.jpg`),
la consigne dit depuis qu'il n'a ni jambes ni pieds. Ce que le modèle ne tient
pas tout à fait : « sans bouche » (le surpris a un petit « o », le chapardeur un
sourire en coin — gardés, ils servent l'expression) et « sans traits de
mouvement » (quelques frémissements autour du second qui rit). Livrées en 512,
détourées, jamais rognées (27 à 51 Ko, 385 Ko les dix avec les deux figures au
repos) ; `invasion-peinte.ts` les cite sous `arrivee`. Recopier `arrivee/` dans
`export/decors/originaux/` avant d'en repeindre une.

Les peintures de l'Invasion font 7,43 $ en tout.
