# Babel, repeint en tour — le 1er décembre 2026

La demande du propriétaire : « je m'attendais à quelque chose de plus grandiose
pour le thème Babel que tu débloques quand tu as les 12 maîtres, plus liés à la
tour de Babel […] Est-ce que l'on pourrait faire un truc vraiment
exceptionnel, même si ça coûte plus cher ? » — un joueur venait d'avoir ses
douze maîtres, et le thème « n'a pas l'air super ».

Avant : la bibliothèque de Borges, dessinée en CSS — du cuir, une lampe verte,
une rangée de reliures au bas de l'écran, à 35 % d'opacité. Au téléphone, un
fond brun presque uni (`avant-apres.jpg`, les deux de gauche).

Après : un thème peint, le cinquième de ceux qui se gagnent.

- **La tour au-dessus des nuages** (`babel-tour.webp`, l'original retenu) :
  une ziggurat de Babylone enroulée jusqu'au ciel, qui sort d'une mer de
  nuages au soleil couchant, Babylone qui scintille au fond des trouées, son
  feu au sommet. Choisie sur trois essais (`trois-essais.jpg`, dans l'ordre) :
  une tour sage au milieu de sa ville, une colossale, celle-ci.
- **Le feu du sommet** respire et tourne lentement ses rayons, derrière
  l'en-tête et la question.
- **Les lettres de douze écritures** montent autour d'elle — le cunéiforme de
  Babylone, le grec, l'hébreu, l'arabe, le devanagari, le chinois, le
  japonais, le coréen, le géorgien, le thaï, le cyrillique, le latin : une par
  sentier, la confusion des langues. Des contours tirés des polices Noto
  (OFL), pas du texte : elles se dessinent pareil sur tous les téléphones.
- **La frise des portes de Babylone** au sommet des cartes et de la barre du
  menu : le lapis des briques émaillées, une rosette d'or tous les neuf pixels.
- **Le podium** : un étage de la tour (`marche-babel.webp`) — le grès, les
  arches éclairées, le bandeau de lapis et ses rosettes, une petite ziggurat
  et un brasero aux coins. Repeint deux fois : son premier médaillon faisait
  la moitié de la face.
- **L'emblème** de sa plaque : la tour en cinq étages et son feu (c'était un
  livre ouvert).

Ce que ça a coûté : 0,72 $ d'images (trois essais de la tour, deux de la
marche), au journal de `export/decors/`.

Une machine neuve reprend les deux originaux sans rien repayer : les
recopier dans `export/decors/originaux/` sous leur nom (`babel-tour.webp`,
`marche-babel.webp`), puis `decors.ts --livrer`.
