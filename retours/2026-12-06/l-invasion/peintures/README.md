# Les peintures du butin de l'Invasion

Les originaux payés, gardés ici : la chaîne les range dans `export/`, hors du
dépôt, sur la machine qui les a peints — un conteneur qu'on rend. Recopiés
dans `export/…/production/`, ils évitent de repayer une version rare ou une
découpe (skill `peindre`). Le budget validé : 9 à 11 $ pour les quatre objets ; dépensé : 4,22 $.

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
page (`COMPAGNON=transfuge rendu-niche.ts`). Ni métamorphose de l'Éclat ni
bond pour l'instant. `compagnon/` est ce que la chaîne attend dans
`export/compagnons/transfuge/` (son dossier `app` et les cinq illustrations,
les consignes et le journal) : recopié là, elle reprend sans rien repayer.
