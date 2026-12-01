# L'Almanach, en maquette — le 1er décembre 2026

La demande d'un joueur, relayée par le propriétaire : « un thème qui change non
pas selon l'heure, comme tu as déjà fait, mais selon le mois ou la saison […]
avec des éléments de décor selon les mois (Noël pour décembre, Halloween…) ».
À acheter en boutique. La recommandation suivie : une maquette de deux mois,
à valider avant de peindre les douze.

## Première maquette : le village (`village/`), écartée

Une place de village vue d'une terrasse fleurie, en peinture de livre
d'images : avril à Pâques, puis décembre à Noël repeint sur la même
composition (`avril-et-decembre.jpg`, `maquette-au-telephone.jpg`). 0,28 $.

Le verdict du propriétaire : « je ne suis pas fan, j'aurais plutôt vu un style
futuriste, j'en ai peu » (le catalogue n'a que le Néon, une borne d'arcade, et
le Cosmos, l'espace). Ce qu'il a validé, en revanche, et qui vaut pour la
suite :

- **L'habillage suit la saison** : clair aux beaux jours (de mars à octobre),
  sombre l'hiver (de novembre à février), le voile suivant le ciel du mois.
- **Les fêtes habillent tout leur mois** : Noël en décembre, Halloween en
  octobre, Pâques en avril…

## Deuxième maquette : trois pistes du futur (`futur/`)

Chacune peinte en avril à Pâques, puis repeinte en décembre à Noël sur la même
composition (`trois-pistes.jpg` : avril en haut, décembre en bas). Chacune a
un cœur que chaque mois habillera — c'est lui qui porte la fête.

1. **La cité-jardin** (`jardins`) — la nature et la technique ensemble : des
   tours blanches couvertes de jardins suspendus, des serres en dôme, des
   éoliennes, un monorail de verre, un canal ; au cœur, un arbre géant (des
   œufs de lumière en avril, guirlandes et étoile en décembre).
2. **La mégapole de verre** (`verre`) — la haute technologie : des tours de
   verre et d'argent reliées par des passerelles, des véhicules qui volent, un
   train magnétique ; au cœur, une flèche de lumière (devenue sapin de
   lumière en décembre).
3. **Le futur d'antan** (`retro`) — la ville de demain telle qu'on la rêvait
   vers 1960, en illustration pastel : maisons-bulles sur pilotis, toits en
   boomerang, lampadaires en étoile, monorail ; au cœur, une tour à soucoupe.

`au-telephone.jpg` : une question posée sur chacune, avril en habillage clair
puis décembre en sombre, chaque piste avec ses polices (Comfortaa et Nunito ;
Exo 2 et Chakra Petch ; Righteous et Josefin Sans, déjà dans
`client/public/fonts/themes`).

Ce que la maquette a coûté : 0,84 $ (six images), 1,12 $ avec le village.

## Le choix : la cité-jardin

« Je choisis tes recommandations », le propriétaire : la cité-jardin, parce
que ses jardins disent la saison — dans le verre et l'argent, les mois se
seraient ressemblé ; le futur d'antan, le plus original, faisait illustration
plate à côté des autres thèmes peints Légendaires.

Peinte ensuite pour les douze mois (`douze.jpg` ; les originaux sous `douze/`, Pâques et Noël sous `futur/`), chacun repeint d'après
Pâques, sa fête tout le mois : le Nouvel An, la Saint-Valentin, le printemps
de mars, Pâques, mai, la Fête de la musique, l'été, août, la rentrée,
Halloween, novembre, Noël. Pâques suit la lune : l'année où elle tombe en
mars, c'est mars qui prend ses œufs (`shared/almanach.ts`). Mars est sorti
d'abord presque Pâques sans ses œufs, l'arbre déjà feuillu : repeint, l'arbre
nu et ses bourgeons. Les pages claires de mars à septembre, Halloween ouvrant
l'hiver au crépuscule.

`douze-au-telephone.jpg` : dans l'application, l'accueil d'avril (habit clair),
une question en juin, à Halloween, l'accueil du Nouvel An, une question à la
Saint-Valentin, le quiz du jour en juillet. Mesurés mois par mois
(`rendu-themes.ts almanach --contraste`, `CALME=1`, une date par mois) : rien
sous le seuil de ce qui se voit — restent « La campagne solo », le « XP » du
glossaire fermé et une ligne d'un repli fermé des records, que la mesure lit
sans qu'on les voie. Pour y arriver : la neige pâlie (un flocon derrière
« Question 1 / 2 » le faisait tomber à 2,3:1), les deux voiles épaissis au
milieu (le prix d'un compagnon sous le soleil d'août, à 4,25:1), le vert du
texte clair assombri d'un cran (une feuille de septembre derrière « les
porter », à 4,3:1).

Ce que l'Almanach a coûté en tout : 2,82 $ — les deux maquettes (1,12 $), les
dix mois et le repeint de mars (1,55 $), la marche du podium (0,15 $).

Une machine neuve reprend les douze sans rien repayer : recopier chaque
`almanach-<page>` (et `almanach-jardins-04`, `-12`, les mêmes que Pâques et
Noël) dans `export/decors/originaux/`, puis `decors.ts --livrer`.
