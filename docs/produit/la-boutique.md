# La boutique

> Les confettis et ce qu'ils achètent, pour qui joue avec un profil : comment on les gagne et les dépense, le solde qui se relit, puis le catalogue — trente-six thèmes, trente-cinq fonds de carte, vingt-six gerbes, cinq compagnons — et l'identité visuelle de FiestApp.

**Dans cette page** : [gagner des confettis](#gagner-des-confettis) · [les dépenser](#les-dépenser) · [un solde qui se relit](#un-solde-qui-se-relit) · [la boutique et ses rayons](#la-boutique-et-ses-rayons) · [essayer et porter](#essayer-et-porter) · [les plaques de nom](#les-plaques-de-nom) · [les thèmes](#les-thèmes) · [les fonds de carte](#les-fonds-de-carte) · [les gerbes](#les-gerbes) · [les compagnons](#les-compagnons) · [l'identité visuelle](#lidentité-visuelle) · [comment c'est construit](#comment-cest-construit)

Les confettis sont la monnaie des profils, et leur règle tient dans la phrase que l'application répète partout : « Une bonne réponse, un confetti ». Ils n'achètent que de l'habit — un thème pour tes pages, un compagnon pour ton avatar, un fond pour ta carte — et deux objets pour le jeu solo : rien de ce qui s'achète ou se gagne ici ne rapporte un point en soirée. L'invité sans profil joue en Velours, sans gerbe ni confettis, et rien ne lui montre ce qui lui manque : tout se joue sans compte. Chaque valeur citée a sa ligne dans [les barèmes](../reference/baremes.md).

## Gagner des confettis

Ton solde se lit au bout de ta ligne d'expérience (« 🎊 820 »), sur l'accueil, ton profil et la loge, et en tête de la boutique. Chaque fin qui en rapporte le dit sous « Ce que tu gagnes » — « 🎊 +7 confettis » au quiz du jour ; sur les sentiers, « 🎊 +14 confettis », puis « Dont 10 confettis pour tes étoiles. » —, et la fin de soirée ajoute, sous « Plus », à quoi ils servent : « Tu en as 820 : 1 thème à ta portée, et plus que 180 pour le thème Aurore boréale. »

| D'où | Ce qui paie | Combien |
|---|---|---|
| Une soirée qui compte | chaque QCM juste — « plusieurs » et « ordre » trouvés en entier — et chaque estimation dans le tiers le plus proche de la salle | un confetti chacun, sans bonus de rapidité ni multiplicateur |
| Le quiz du jour | chaque bonne réponse, partie en cours comprise | un confetti chacune |
| Une question du public | ta question acceptée au QG, puis jouée au quiz du jour ([les questions du public](le-quiz-du-jour.md#les-questions-du-public)) | 25 à son acceptation, 25 de plus le jour où elle est jouée (`CONFETTIS_D_UNE_QUESTION_ACCEPTEE`, `CONFETTIS_D_UNE_QUESTION_JOUEE`), 25 de plus si la nuit la juge bien dosée (`CONFETTIS_D_UNE_QUESTION_BIEN_DOSEE`) ; rien refusée, et rien de son jour annulée pour tous |
| La question bonus | la question d'un joueur, trouvée après tes dix au quiz du jour | 10 (`CONFETTIS_DE_LA_QUESTION_BONUS`), et 20 XP ; rien ratée |
| La campagne | chaque bonne réponse, dans tous ses modes : séries, épreuves des sentiers, parcours de thème, révisions du carnet, défi de la semaine, duels | un confetti chacune |
| Les étoiles des sentiers | la meilleure note de chaque palier des douze sentiers (pas celles des parcours de thème) | deux étoiles 10, trois étoiles 25 (`CONFETTIS_DES_ETOILES`) ; une meilleure note paie la différence |
| Les ligues des duels | chaque semaine close où tu as joué trois duels (`DUELS_POUR_LA_RECOMPENSE`) paie ta meilleure ligue de la semaine | bronze 10, argent 20, or 30, platine 40, diamant 50, maîtres 60 (`LIGUES`) ; la semaine en cours paie le lundi |
| Les défis de tes cartes | au Cabinet de curiosités, chaque rang d'un défi la première fois qu'il tombe ([le Cabinet](le-cabinet.md#les-défis-de-tes-cartes)) | Bronze 25, Argent 75 (`CONFETTIS_D_UN_RANG`) ; l'Or fait porter un titre |
| L'administrateur | un don, depuis ta fiche au QG, avec un mot s'il le veut ; ou une annonce à tous — après une panne, pour une fête —, un don par profil | de 1 à 500 (`CONFETTIS_PAR_DON_MAX`), annoncé une fois sur ton accueil ; de 0 à 500 sous une annonce, à chacun des profils d'alors |
| Les missions du jour | chaque mission faite, et les trois le même jour ([les missions](les-missions.md)) | 15 chacune, 15 de plus pour les trois — 60 au plus par jour |
| Le coffre de la semaine | sa rareté commune, ou quand tu as déjà tout le reste | 60, 90, 120 ou 150 selon le coffre (`CONFETTIS_DU_COFFRE`) |

**Une soirée compte** dès que tu y as répondu à une question posée à deux joueurs au moins : seul devant ton propre quiz, tu connais les réponses. Ses confettis tombent dès le podium de chaque quiz, comme l'expérience.

> [!NOTE]
> **Des bonnes réponses, pas des points.** Une finale « ×3 » paie trois fois plus de points à ceux qui sont là ce soir-là, et un téléphone lent perd son bonus de rapidité : comptés en points, les confettis auraient hérité des deux.

## Les dépenser

| Ce qui s'achète | Prix | Où | Combien |
|---|---|---|---|
| Un thème | de 150 à 1 000 selon sa rareté (`PRIX_DES_THEMES`) | la boutique, rayon « Thèmes » | une fois chacun ; un thème de saison, pendant sa saison |
| Un compagnon | 1 000 (`PRIX_D_UN_COMPAGNON`) | rayon « Compagnons » | une fois chacun |
| Un fond des savoirs | 250 (`PRIX_D_UN_FOND`) | rayon « Fonds » | une fois chacun |
| Un motif de bordure | 400 (`PRIX_D_UN_MOTIF`) ; 250 un motif de saison, à sa fête (`PRIX_D_UN_MOTIF_DE_SAISON`) | rayon « Bordures » | une fois chacun |
| Une vie des sentiers | 25 (`PRIX_D_UNE_VIE`) | rayon « Objets », ou « Plus de vies » sur les sentiers | de 1 à 10 par achat (`VIES_PAR_ACHAT_MAX`), dans une réserve qui ne périme pas |
| Un sablier | 50 (`PRIX_D_UN_SABLIER`) | rayon « Objets » ; le quiz du jour y mène | un ou deux à la fois, deux au plus en réserve (`SABLIERS_MAX`) |
| Un Éclat | 3 000 (`PRIX_D_UN_ECLAT`) | rayon « Objets » | un à la fois ; il attend en réserve dans la loge, qui le dépense sur l'avatar choisi |

Le serveur compte chaque achat contre ton solde relu à l'instant, **un seul à la fois par profil** — deux onglets ou un double toucher liraient le même solde —, et la page affiche le solde qu'il rend, jamais une soustraction faite dans le téléphone. Un refus se dit en clair, là où tu as touché : « Il te manque 150 confettis pour le thème Cahier d'écolier », « Le thème Halloween revient en boutique du 25 octobre au 1er novembre ». Les gerbes, les cinq thèmes qui se gagnent et les fonds qui se gagnent ou sortent du coffre ne s'achètent pas ; rien ne se rembourse, ne se revend ni ne se donne entre joueurs.

## Un solde qui se relit

Ton solde n'est écrit nulle part. À chaque lecture — l'accueil, ton profil, la boutique, un achat, la fin d'une soirée —, le serveur recompte tout ce que tu as gagné et retranche ce que tu as dépensé, chaque achat au prix écrit avec lui.

```mermaid
flowchart LR
  S["Soirées qui comptent"] --> G["Gagnés"]
  J["Quiz du jour"] --> G
  C["Campagne : bonnes réponses,<br/>étoiles, ligues"] --> G
  D["Dons de l'administrateur"] --> G
  A["Thèmes, compagnons, fonds,<br/>vies, sabliers, Éclats"] --> P["Dépensés"]
  G --> R["Solde = gagnés − dépensés"]
  P --> R
```

- **Tout est rétroactif.** Une soirée retirée de l'historique — ou un essai effacé — reprend ses confettis, et ton solde peut passer sous zéro ; la boutique dit alors « Une soirée retirée de l'historique a repris ses confettis. Ce que tu as acheté te reste. » Un solde négatif bloque les achats, rien d'autre : ce que tu as acheté reste à toi, un thème porté reste porté.
- **Une règle qui change change le solde de tout le monde, d'un coup.** Ni version ni drapeau, contrairement à l'expérience : quand les étoiles des sentiers se sont mises à payer, elles ont payé toutes celles déjà gagnées. Toucher à `CONFETTIS_DES_ETOILES`, à `LIGUES` ou à la règle d'une soirée est un choix de produit qui déplace tous les soldes, passé compris.
- **Un prix qui change ne touche à aucun achat** : chacun garde le prix qu'il a payé. Changer `PRIX_DES_THEMES` ne rembourse personne et ne fait repayer personne. Un achat ne se reprend jamais, un don non plus.

## La boutique et ses rayons

La boutique (`/boutique`) est dans la barre du menu, entre « Profil » et « Compte ». Elle tient sur une seule page qu'on fait défiler, **en grilles** depuis le 10 novembre 2026 (la maquette validée par le propriétaire : « J'ai l'impression que les utilisateurs ont du mal et ne voient pas grand-chose sur leur téléphone ») : en tête, « Boutique » et ton solde, qui se touche ; un sélecteur collé en haut, qui descend à chaque rayon — ses cinq rayons en entier, ta niche à côté ; ton envie, si tu en as posé une ; puis les cinq rayons à la suite, chacun à son adresse — « Thèmes » (`/boutique`), « Compagnons » (`/boutique#compagnons`), « Fonds » (`/boutique#fonds`), « Bordures » (`/boutique#bordures`, depuis le 26 novembre 2026), « Objets » (`/boutique#objets`). Chaque rayon dit en une ligne ce qu'on vient y chercher : « 22, dont 9 à ta portée », « 1000 chacun · 1 à toi ». Un prix se lit à l'or quand ton solde le paie, en gris sinon.

La boutique du 1er novembre — « À la une » en grandes cartes, une étagère par rareté qu'on faisait glisser, tes fonds sur une grande carte — montrait un article entier à l'arrivée sur un petit téléphone, et faisait six écrans de haut. Celle-ci en montre neuf, en moins de quatre écrans, et rien n'y glisse de côté. « À la une » reste à l'accueil, d'où elle amène ici.

**Ton solde se touche** : « Tes confettis » dit d'où ils viennent — le quiz du jour, jusqu'à 10 par jour ; la campagne, les sentiers, les duels et une soirée entre amis, 1 par bonne réponse ; les missions du jour, jusqu'à 60 par jour ; le coffre de la semaine — et mène au quiz du jour.

### Le présentoir : essayer, acheter, porter

Toucher un article — un thème, un compagnon, un fond, un motif de bordure, un objet — ouvre **son présentoir**, une feuille qui monte du bas, la même pour les cinq rayons : son image à gauche, ce qu'il est et son prix à droite (« Il t'en restera 🎊 170 », ou « Encore 🎊 580 à gagner »), ses gestes au pied, sous le pouce. En haut, deux flèches le feuillettent dans son rayon sans refermer la feuille (« 3 sur 22 »), et une étoile en fait ton envie.

- **Un achat se fait en deux touchers, au même endroit** : « L'acheter · 🎊 250 », qui ne dépense rien, devient « Confirmer · 🎊 250 » ; « Annuler » revient. Puis, acheté : « Le porter » ou « Plus tard ». Acheter sans porter, c'est prendre un thème de saison avant qu'il ne parte, ou compléter son album, sans quitter celui qu'on aime. Jusqu'au 10 novembre 2026, un dialogue posait la question avant l'achat — « Acheter et porter », « L'acheter seulement », « Plus tard » : trois boutons à lire avant d'avoir rien acheté.
- **Trop cher, « J'en ai envie » prend la place de l'achat** : c'est ce que tu peux faire de ta visite.
- **Ce qui ne se vend pas le dit** : un thème hors de sa saison (« En boutique du 25 octobre au 1er novembre seulement »), un thème qui se gagne, un troisième sablier.

### Ton envie

La plupart des visites se font sans de quoi acheter : un confetti par bonne réponse, des thèmes de 150 à 1000. **Ton envie** est l'article pour lequel tu économises — un à la fois, de n'importe quel rayon. Posée par l'étoile de son présentoir ou par « J'en ai envie », elle se suit en tête de la boutique : son nom, sa jauge, « encore 🎊 170 » — puis « À ta portée ». Sa tuile la marque d'une étoile. Elle ne réserve rien et ne donne rien ; achetée, ou sortie de sa saison, elle ne se montre plus (une envie de saison jamais achetée revient avec sa saison). Le serveur la refuse en clair pour ce que tu as déjà, ce qui ne se vend pas, un thème hors de sa saison.

### L'essai

**Ce qui s'y prête s'essaie avant de s'acheter**, sans rien enregistrer : un thème habille toute la page, un compagnon ta niche — un de chaque sorte. Un fond ne s'essaie pas à part : son présentoir montre déjà ta carte posée dessus. Ce que tu essaies et qui s'achète attend dans une barre, juste au-dessus du menu : sa vignette, « À l'essai · 🎊 1000 » et son nom, la croix qui le retire, et « Garder », qui ouvre son présentoir sur « Confirmer ». Avec deux essais, « Voir » ouvre « Ce que tu essaies » : chaque ligne et sa croix, le total, ce qui manque, « Tout retirer » ou « Tout garder » — qui achète l'un après l'autre, comme deux achats — le serveur n'en compte qu'un à la fois —, les porte, et s'arrête au premier refus, qu'il dit. Quitter la boutique rend la page et ta niche d'avant. La fin d'une soirée y mène par « La boutique des thèmes », le quiz du jour par « Un sablier à la boutique · 50 confettis ». Sans profil, `/boutique` ouvre l'accueil et ses trois gros boutons, « Jouer sans compte » d'abord.

### Les cinq rayons

**Le rayon « Thèmes »** ne montre que ce que tu n'as pas et que la date permet — ni les offerts, ni ceux qui se gagnent, ni un thème hors de sa saison —, dans une seule grille, trois par rangée sur un téléphone, du moins cher au plus cher. Chaque thème y est une tuile : le haut de son aperçu — l'écran d'une question photographié sous ce thème —, son nom entier, la gemme de sa rareté devant son prix ; « à l'essai » s'il habille la page, une étoile s'il est ton envie, « de saison » s'il ne reste que quelques jours.

- **Toucher une tuile ouvre son présentoir, jamais un achat** : son aperçu, son humeur, son prix, et au pied « L'essayer » — toute la page le porte — et « L'acheter · 🎊 250 » ; trop cher, « L'essayer » et « J'en ai envie ».
- Acheté et porté, il habille tes pages ; gardé pour plus tard, son présentoir dit « À toi : le porter quand tu veux. »
- Au pied du rayon, « 3 thèmes déjà à toi · les porter » mène à la loge.

**Le rayon « Compagnons »** montre les cinq sur une seule rangée, chacun dans son médaillon, à ses couleurs : celui qu'on adopte — ou sa forme du moment s'il est à toi —, son nom en un mot, son prix ou « ✓ à toi ». Toucher un médaillon ouvre son présentoir : lui en plus grand, qui flotte — touché, il bondit et des cœurs s'envolent —, sa forme et sa rareté, puis ses quatre formes en couleur, chacune avec ce qu'elle demande (« Achat », 100, 300, 500) ; toucher une forme la montre à sa place. Au pied, « L'essayer » : il paraît dans ta niche à sa première forme, le temps de ta visite, à la place de celui qui y vit, ou dans une niche qui n'existait pas encore ; et « L'adopter · 🎊 1000 », puis « Confirmer ». Adopté, il s'installe dans ta niche, et rien de plus — il ne devient pas ton avatar (le 19 octobre 2026 : « ça le met sur notre avatar et dans la niche. Ça serait mieux que dans la niche », le propriétaire). Si un autre y vit déjà, celui-ci attend son tour — celui qui y vit la garde, et continue de grandir — et tu choisis ensuite : « L'installer » ou « Plus tard ». Trop cher, « Encore 🎊 180 à gagner » et « J'en ai envie » ; à toi, s'il est dans ta niche — sinon « L'installer dans ma niche » —, sa jauge — après sa forme ultime, celle du palier suivant de sa niche —, les formes atteintes cochées, « Le porter en avatar », qui ouvre la loge avec lui à l'essai, et « Gérer ma niche », qui ouvre son écran du profil ([les compagnons](#les-compagnons)). `/boutique#compagnon-tortue` ouvre son présentoir : « À la une » de l'accueil et la collection y mènent.

**Le rayon « Fonds »** vend les douze fonds des savoirs sur ta propre carte : chaque tuile est une petite carte, ton avatar posé sur le décor, le savoir qu'il habille dessous, quatre par rangée ; ceux que tu as déjà n'y sont plus. Toucher une tuile ouvre son présentoir (`/boutique#fond-jazz` ouvre celui-là) : ta carte posée dessus, ton prénom, « Il t'en restera 🎊 170 » et « L'acheter · 🎊 250 », puis « Le poser » ou « Plus tard » ; trop cher, « J'en ai envie » ; à toi, « le porter » ouvre la loge, l'essai en place. Au pied du rayon, « 1 fond déjà à toi · le porter » mène à la loge. Les fonds du trésor n'y paraissent pas : seul le coffre de la semaine les donne, et « Ma collection » le dit ([les fonds de carte](#les-fonds-de-carte)).

**Le rayon « Bordures »** (depuis le 26 novembre 2026) vend les motifs de ta bordure de ligue — ce qui pousse à chaque victoire autour de ton avatar : chaque tuile est ton avatar, entouré du motif à ta ligue et à tes crans (sans bordure encore, un bronze serti en aperçu), trois par rangée. Douze toute l'année, 400 confettis chacun — les Étoiles, les Écailles, les Vagues, les Rayons, les Fleurs, les Plumes, les Serpentins, les Notes, les Pixels, la Grecque, les Épines, les Nuages —, et deux de saison, 250 à leur fête — les Cœurs à la Saint-Valentin, le Houx à Noël. Acheter un motif n'achète ni la ligue ni un cran : il se dessine au métal de ta ligue, et ne pousse qu'à chaque victoire — « 400 chacune · la ligue reste à gagner », dit sa ligne. Son présentoir (`/boutique#motif-vagues`) le montre autour de ton avatar ; acheté, « Le porter », ou plus tard dans la loge. Ceux qui se gagnent — en duel, par une bordure sertie, au coffre de la semaine — n'y sont jamais : « Ma collection » dit où ([les duels](les-duels.md#les-ligues-et-leurs-bordures)).

**Le comptoir** — le rayon « Objets » — tient en trois lignes dans une carte : son dessin, son nom, ce qu'il change pour toi (« Un jour manqué ne casse plus ta série. ») et ce que tu en as — « Tu en as 1 sur 2. » pour les sabliers, ta réserve pour les vies —, son prix. Son présentoir (`/boutique#objet-vie`, `/boutique#objet-sablier`) dit ce qu'il fait, puis la quantité (− et +), le total, « Acheter » puis « Confirmer », ou « Il te manque 30 confettis » ; celui de l'Éclat montre ton avatar tel qu'il est, puis éclaté. La vie sert après celles du jour ([les sentiers du savoir](les-sentiers-du-savoir.md)) ; le sablier garde ta série un jour manqué ([le quiz du jour](le-quiz-du-jour.md)). L'Éclat (`/boutique#objet-eclat`, depuis le 31 octobre 2026 : « pour ceux qui n'ont pas de chance », le propriétaire) s'achète un à un, 3 000 confettis : il attend en réserve, et la loge, pièce « Avatar », le dépense — « Choisir un avatar » montre chacun des tiens déjà éclaté, et le toucher l'ouvre en grand, aujourd'hui et éclaté côte à côte, avant « Faire éclater » : c'est pour toujours. Cher exprès : le tirage de chaque soirée et de chaque partie du jour reste la voie de tous.

## Essayer et porter

![La loge au téléphone : la carte de Léa en tête, les points de ses tenues à son coin, puis les six pièces — Avatar, Titre, Vitrine et Fond sous « La salle voit », Thème et Gerbe sous « Toi seul » — et le rail des calques de son avatar](../vitrine/captures/telephone-loge.jpg)

Ce que tu as se porte dans **la loge**, « M'habiller » sur ton profil ([le profil](le-profil.md)) : la pièce « Fond », sous « La salle voit », puis « Thème » et « Gerbe », sous « Toi seul ». Chaque pièce ne montre que ce que tu as, et compte dessous ce qui reste — « 13 fonds à gagner : où ? », vers « Ma collection » ; sous « Thème » et « Fond », « N autres à la boutique » aussi. **Un toucher essaie, rien ne s'enregistre** : un thème touché habille toute la page, un fond s'essaie derrière ta carte, une gerbe éclate. Une barre prend la place du menu — ce que tu essaies, « Annuler », « Porter » — et « Porter » enregistre tout l'essai d'un coup ; quitter la loge rend le thème que tu portais. Quand un toucher portait pour de bon, le doigt qui voulait seulement regarder un thème en habillait déjà toutes ses pages. La fin d'une partie qui vient de t'ouvrir un fond, une gerbe ou un thème le range sous « À porter » : « Essayer » ouvre la loge sur sa pièce, l'essai déjà en place — rien ne s'enregistre avant « Porter ».

**Au fil des jours** (le 1er décembre 2026 : « c'est dommage de devoir choisir entre tous ces thèmes trop bien », un joueur) : la première vignette de « Mes thèmes », une mosaïque de ceux que tu as cochés. La toucher passe la grille au fil des jours — un toucher coche ou décoche un thème — et l'application en change **chaque jour, à minuit à Paris**, le même sur ton téléphone et ta tablette, dans l'ordre du catalogue, en boucle. **« Les fêtes »**, à côté, si tu as un thème de saison : il ne se porte alors que pendant sa saison, et passe devant les autres ces jours-là — Babel toute l'année, la Neige à Noël. La barre dit le thème d'aujourd'hui — ou ce qui manque, deux thèmes qui tournent —, et « Porter » garde le tout ; ton podium, s'il suit ton thème, change avec lui. Retoucher « Au fil des jours » revient à un seul thème ; porter un thème garde ta sélection, pour la retrouver.

**« Ma collection »** montre tout ce qui se gagne, en trois familles — les avatars, les trophées, puis le style. Dans le style, les thèmes en album, une page par rareté — en couleur ceux qui sont à toi, en gris les autres —, puis les fonds, les gerbes, les finitions et les bordures de ligue en petits albums : une case chacun, éteinte s'il reste à gagner, et sa fiche dit comment l'avoir et où tu en es — à toi et pas porté, « Essayer » ouvre la loge, l'essai déjà sur ta carte. Elle ne vend ni ne porte : la fiche d'un thème à gagner dit « Il ne se vend pas : il se gagne avec cinquante victoires au quiz du jour. » et mène au quiz du jour ; celle d'un fond des savoirs, son prix et ce que tu en as déjà (« 🎊 120 sur 250 »), et « Le voir en boutique » ouvre sa fiche dans le rayon ; celle d'un objet du trésor, sa rareté au coffre (« Fond de carte · Légendaire ») et tes missions du jour, qui le remplissent. Une gerbe y éclate au toucher, même à gagner. Et l'album des trophées dit, sous chaque étape d'une piste, le fond, la gerbe ou le thème qu'elle ouvre.

## Les plaques de nom

Un thème n'habillait que ton propre téléphone : personne d'autre ne savait que tu portais le Kintsugi. **La plaque est la part d'un thème que les autres voient**, aux couleurs d'un thème que tu possèdes. **Partout où les autres te voient hors d'une soirée** — les classements du quiz du jour, du défi de la semaine, des duels et des collections, ceux à ta portée, tes duels en cours et joués, les amis, la recherche —, ton avatar se pose sur **ton écrin** : une petite tuile à ses couleurs, un double filet, et l'emblème du thème en filigrane — un dessin par thème, la flamme des Braises, la fêlure d'or du Kintsugi, la guirlande de la Guinguette. Ton prénom, ton niveau et ton score restent ceux de tous. **En tête d'un classement**, les trois premiers sortent de la liste et montent sur **le podium** : chaque marche est une peinture du thème de sa plaque — la pierre moussue et ses oiseaux de la Jungle, la borne d'arcade et sa ville de néons, la céramique fêlée d'or du Kintsugi, le zodiaque d'or de l'Horloge —, chacun debout dessus, son prénom et son score au-dessus de lui, son rang sur une pièce d'or, d'argent ou de bronze sertie dans le médaillon de sa marche. Plus un thème est dur à obtenir, plus sa marche est belle : simple pour un thème commun, sertie de gemmes pour un épique, un chef-d'œuvre pour un légendaire, cernée d'or pour un thème qui se gagne. Sans plaque, la marche de la maison, drapée de velours : personne n'y a l'air d'avoir moins. Le classement des collections garde son podium en cartes : l'illustration de chaque carte y est son écrin. **Dans un duel classé**, à un contre un, elle prend la place qu'un classement n'a pas : le duel à relever montre deux cartes, chacune habillée de la plaque de son joueur — son fond, un double filet, son emblème en semis, le « ? » à son or, et le nom d'en face écrit sur sa plaque —, et au verdict chacun monte sur son socle à ses couleurs, son nom sur sa plaque. Automate n'en a pas : son côté reste celui de tous. Chaque thème vient avec la sienne, au même prix : rien de plus à acheter, rien de plus à compter dans la collection. Velours, le thème de tous, n'en a pas — sa ligne est celle de toujours —, et l'Ivoire, offert, donne la sienne à tout le monde.

**À l'écran, elle s'appelle « le podium »** depuis le 24 novembre 2026 — « la plaque n'est pas représentative de ce que ça donne vraiment, un skin de podium », le propriétaire : ce que les autres en voient d'abord, c'est ta marche peinte. Le code, la base et l'API gardent le mot « plaque ».

Sans rien choisir, **ton podium suit le thème que tu portes**. Dans la loge, la pièce « Thème » s'ouvre sur deux onglets, « Mes thèmes » et « Mon podium » — celui-ci en petit échantillon sur son onglet, avec un œil : les autres le voient. Sous « Mon podium », tu peux en décider autrement : « Comme mon thème », « Classique » — la marche de la maison, drapée de velours, et un écrin vide, ce que tous ont sans plaque —, ou le podium de n'importe quel thème à toi — on peut jouer sous le Ciel du jour et se montrer en Kintsugi, et chaque thème que tu as garde une raison d'être, même rangé. **L'aperçu** s'y montre une fois, au-dessus des choix : toi debout sur la première marche, peinte au thème essayé, ta pièce d'or dans son médaillon — la vraie pièce des classements, sans prénom ni score —, et à côté ta ligne de classement, ton avatar dans son écrin ; puis chaque choix en petite plaque, ses couleurs et son emblème ; un toucher l'essaie, et l'aperçu change avec lui ; « Porter » l'enregistre. Jusqu'au 17 novembre 2026, elle vivait sous la liste des thèmes, une ligne entière par choix : 1180 px plus bas que le haut de la page d'une habituée, personne ne savait qu'elle existait ; jusqu'au 24 novembre, l'aperçu ne montrait que la ligne, et la marche ne se découvrait qu'au classement. À la boutique, la fiche d'un thème montre le même aperçu sous sa plaque, « Son podium » et un œil au-dessus de ta ligne.

Une plaque ne suit jamais le thème de celui qui regarde : elle porte les couleurs de son thème à elle. Son emblème ne passe jamais sous un prénom — en filigrane sous l'avatar. Jusqu'au 18 novembre 2026, toute ligne avait sa plaque entière : dix plaques sur les dix premières du mois faisaient une mosaïque où l'on ne lisait plus les scores ; puis, le temps d'une journée, la ligne entière au podium et un trait de plume sous le prénom plus bas — encore une mosaïque là où l'œil arrive, et un trait qui se lisait comme un lien. Le propriétaire a retenu l'écrin et le podium, parmi trois propositions reparties de zéro. Elle ne paraît ni en soirée, ni sur l'écran commun, ni chez un joueur masqué, et ne donne aucun avantage : c'est une tenue. Le pourquoi : en novembre 2026, il s'était vendu six thèmes pour seize compagnons, et trente-deux profils sur quarante et un jouaient encore en Velours — on achète ce que les autres voient.

## Les thèmes

Un thème habille **toutes tes pages, sur tout appareil où ton profil est connecté** — l'accueil, ton profil, la boutique, tes quiz, ton compte, ton salon, la soirée sur ton téléphone, le quiz du jour, la campagne, les duels, le souvenir, le bilan, le QG —, jusqu'à la barre du navigateur, et ton téléphone retient le dernier porté : la page s'ouvre déjà habillée. Il n'habille jamais **l'écran commun ni la télé** : la salle les regarde, et l'animateur qui a acheté la Licorne anime en Velours, ou en Ivoire. L'aperçu de l'écran commun, dans « Mes quiz », prend de même l'habit de la salle, et les fiches imprimées du bilan sont en Ivoire.

### Le catalogue

Trente-huit thèmes : deux offerts à tous les profils, trente et un à vendre — dont six de saison — et cinq qui se gagnent. La rareté ne se mesure pas, elle se décrète avec le prix : Commune 150, Peu commune 250, Rare 400, Épique 650, Légendaire 1 000 (`PRIX_DES_THEMES`). Dans la colonne du décor, « clair » dit un fond clair, que la page annonce au navigateur ; « animé », un décor qui bouge et s'arrête si ton téléphone demande moins de mouvement ; « peint », un tableau pour décor.

| Thème | Rareté | Prix ou condition | Saison | Décor |
|---|---|---|---|---|
| Velours | Offert | offert | — | sombre |
| Ivoire | Offert | offert | — | clair |
| Cahier d'écolier | Commune | 150 | — | clair |
| Carnet de voyage | Commune | 150 | — | clair |
| Guinguette | Commune | 150 | — | sombre, animé |
| Pyjama | Commune | 150 | — | sombre, animé |
| Stade | Commune | 150 | — | sombre |
| Jungle | Peu commune | 250 | — | sombre, animé |
| Océan | Peu commune | 250 | — | sombre, animé |
| Pâtisserie | Peu commune | 250 | — | clair |
| Game Boy | Peu commune | 250 | — | clair |
| Forêt rousse | Peu commune | 250 | — | clair, animé |
| Carnaval | Peu commune | 250 | en février | clair, animé |
| Plage | Peu commune | 250 | en juillet et en août | clair, animé |
| Licorne | Rare | 400 | — | clair, animé |
| Héros | Rare | 400 | — | clair |
| Grimoire | Rare | 400 | — | clair |
| Film noir | Rare | 400 | — | sombre, animé |
| Disco | Rare | 400 | — | sombre, animé |
| Halloween | Rare | 400 | du 25 octobre au 1er novembre | sombre, animé |
| Neige | Rare | 400 | du 20 au 26 décembre | sombre, animé |
| Cerisiers | Rare | 400 | en avril | clair, animé |
| Néon | Épique | 650 | — | sombre, animé |
| Olympe | Épique | 650 | — | clair |
| Braises | Épique | 650 | — | sombre, animé |
| Cosmos | Épique | 650 | — | sombre, animé |
| Feu d'artifice | Épique | 650 | du 30 décembre au 2 janvier | sombre, animé |
| Aurore boréale | Légendaire | 1 000 | — | sombre, animé |
| Kintsugi | Légendaire | 1 000 | — | sombre, animé |
| Grand théâtre | Légendaire | 1 000 | — | sombre |
| Les Deux Bannières | Légendaire | 1 000 | — | sombre, peint, animé |
| Le Grand Bleu | Légendaire | 1 000 | — | sombre, peint, animé |
| L'Almanach | Légendaire | 1 000 | — | clair de mars à septembre, sombre d'octobre à février ; peint, animé |
| Babel | Légendaire | se gagne : les douze paliers de maître des sentiers du savoir | — | sombre, peint, animé |
| L'Horloge astronomique | Légendaire | se gagne : cinquante victoires au quiz du jour | — | sombre, peint, animé |
| Le Ciel du jour | Légendaire | se gagne : trente jours d'affilée au quiz du jour (L'Infatigable · Argent) | — | sombre, peint, animé |
| Les Très Riches Heures | Légendaire | se gagne : les douze pages du calendrier du quiz du jour | — | clair, peint, animé |
| Le Sommet | Légendaire | se gagne : une série de vingt en campagne (L'Alpiniste · Or) | — | sombre, peint, animé |

**Les Deux Bannières** (le 19 novembre 2026) : la frontière au crépuscule, deux factions d'un monde de légende face à face — les Clans de la Braise, leurs camps de guerre et leur hure de sanglier, et le Royaume d'Azur, ses tours blanches et son lion dressé —, toutes deux inventées. On porte un camp : dans la loge, pièce « Thème », deux boutons au-dessus de tes thèmes, chacun son emblème — un toucher l'essaie, « Porter » le garde. Les Clans d'office. Ton camp teinte tes pages — la braise et l'orange des braseros, ou la nuit bleue et l'or —, et ta plaque le dit aux autres : une plaque par camp, son emblème et sa marche du podium.

**Le Grand Bleu** (le 1er décembre 2026 : « un thème sur la plongée, genre requin baleine », un joueur) : la pleine eau en plein jour — les rayons de la surface qui ondulent, une baleine à bosse et son petit, une raie manta, une tortue, un banc de poissons, le récif de corail sur les bords —, et un requin-baleine qui traverse la page de temps en temps, puis se fait attendre. Des bulles montent ; le corail du récif tient lieu d'or. L'Océan, à côté, garde ses abysses de nuit. Son podium est un mur de verre bleu, un hublot de laiton pour médaillon, la queue d'une baleine et un corail sur ses coins.

**L'Almanach** (le 1er décembre 2026 : « un thème qui change […] selon le mois ou la saison, avec des éléments de décor selon les mois — Noël pour décembre, Halloween… », le même joueur) : une cité-jardin du futur — des tours blanches couvertes de jardins suspendus, des serres en dôme, un monorail de verre, un canal, et un arbre géant au milieu de sa place —, peinte douze fois, de la même terrasse. Chaque mois a sa page, et sa fête l'habille tout le mois : le Nouvel An et ses feux d'artifice, la Saint-Valentin et ses lanternes en cœur, le printemps de mars, l'arbre encore nu, Pâques et ses œufs de lumière, le muguet de mai, la Fête de la musique et sa scène au pied de l'arbre, l'été et sa plage sur le canal, le soir doré d'août, la rentrée et ses cerfs-volants, Halloween et ses citrouilles sous la pleine lune, la pluie de novembre, Noël et son marché. Pâques suit la lune : l'année où elle tombe en mars, mars prend ses œufs et avril le printemps. Ses pages s'habillent comme leur ciel — claires de mars à septembre, sombres d'octobre à février, Halloween se fêtant au crépuscule —, et ce que la saison fait tomber passe doucement sur l'écran : la neige, des pétales, des aigrettes au soleil, des feuilles. Son podium est un mur de céramique blanche, un arbre aux quatre saisons dans son médaillon, un arbre en fleurs et un arbre de neige sur ses coins. Choisie sur deux maquettes : un village en livre d'images, puis trois pistes du futur — la cité-jardin, la mégapole de verre, le futur d'antan.

**Babel** (repeint le 1er décembre 2026), le plus dur à gagner : la tour au-dessus des nuages, une ziggurat de Babylone enroulée jusqu'au ciel, Babylone qui scintille au fond des trouées. Le feu de son sommet respire et tourne ses rayons derrière l'en-tête, et autour d'elle montent, lentement, les lettres de douze écritures — le cunéiforme de Babylone, le grec, l'hébreu, l'arabe, le devanagari, le chinois, le japonais, le coréen, le géorgien, le thaï, le cyrillique et le latin : une par sentier, la confusion des langues. Ses cartes portent à leur sommet une frise de briques émaillées, le lapis et l'or des portes de Babylone ; son podium, un étage de la tour, et son emblème, la tour et son feu. Jusque-là, c'était la bibliothèque de Borges, du cuir et une lampe verte, qui ne se voyait presque pas.

Quatre thèmes peints suivent l'heure de Paris, quelle que soit celle du téléphone : les aiguilles de l'Horloge, l'aube, le jour, le crépuscule et la nuit du Ciel du jour, la page du mois des Très Riches Heures et celle de l'Almanach.

**Les saisons.** Un thème de saison n'est en boutique que pendant sa période, bornes comprises, au jour de Paris — le Feu d'artifice enjambe le Nouvel An, et février compte son 29 —, et, acheté, il se garde toute l'année. Halloween, Neige et Feu d'artifice reprennent les dates des légendaires de saison ([les récompenses](les-recompenses.md)).

**Les cinq qui se gagnent** ne paraissent jamais en boutique : « Ma collection » les montre et mène où les gagner. Ils se relisent à chaque lecture de ton profil, et ce qui les ouvre ne se perd pas — un palier de maître, une victoire, l'étape d'une piste, une page du calendrier : gagné, un thème reste à toi.

## Les fonds de carte

![La boutique au téléphone, rayon « Fonds » : « Un fond par savoir · 250 chacun », puis les cartes de Léa posées sur le Musée de nuit (Culture générale), le Temple d'Égypte (Histoire), la Carte des navigateurs et le Laboratoire de la foudre, chacune avec son prix](../vitrine/captures/telephone-fonds.jpg)

Un fond se voit **derrière ta carte** quand quelqu'un l'ouvre en touchant ton nom, et sur la carte en tête de ta loge ; rien d'autre ne change, ni l'écran commun ni les classements. Sans fond choisi, ta carte reste en Velours. Trente-cinq fonds, de quatre façons :

- **Sept se gagnent**, et se relisent à chaque affichage — celui que tu ne mérites plus (une soirée retirée qui te fait redescendre sous le niveau 20) cesse de se voir sans que rien ne soit réécrit, et revient avec ce qui l'avait ouvert.
- **Douze s'achètent**, les fonds des savoirs : un par catégorie de questions, tous peints, tous au même prix — 250 confettis (`PRIX_D_UN_FOND`), celui d'un thème peu commun : un fond se voit moins qu'un thème, qui habille toutes tes pages. Acheté, il est à toi pour de bon. Ils ne sortent pas du coffre de la semaine, dont les chances restent au trésor.
- **Six sortent du coffre de la semaine**, le trésor, à sa rareté — et de nulle part ailleurs : ils ne se vendent pas ([les missions](les-missions.md)).
- **Dix se gagnent au [puits du Sphinx](le-puits.md)** : un par strate en descendant, peints — La Margelle au palier 10, puis chacun à l'entrée de sa strate, du Calcaire (25) à Sans fond (500, la huitième) (`PALIERS_DES_FONDS_DU_PUITS`) —, Les Profondeurs à la neuvième strate (650), la première sans nom, dessinées de ta profondeur même : le seul fond qui change encore quand tu descends, un anneau par strate traversée ; et le Sanctuaire du Sphinx, peint, à qui referme son livre (l'exploit Le Livre refermé). Relus à chaque affichage comme les sept premiers. Aucune page ne les nomme tant que le puits est scellé pour un joueur qui n'y a rien fait — ni la loge, ni « Ma collection », ni la boutique.

| Fond | Il s'obtient avec | Décor |
|---|---|---|
| Nuit étoilée | 30 jours joués au quiz du jour | dessiné |
| Aurore boréale | le niveau 20 | dessiné |
| Kintsugi | 10 victoires au quiz du jour | dessiné |
| Grand théâtre | 25 soirées (L'Habitué · Or) | dessiné |
| Cabinet de curiosités | 3 paliers de maître des sentiers (`MAITRES_DU_CABINET`) — sans lien avec le [Cabinet de curiosités](le-cabinet.md), le mode venu après lui : il garde son nom et sa clé, rien ne se reprend | dessiné |
| Le Triomphe | un titre de champion du mois au quiz du jour | peint |
| Le Cadran solaire | 50 jours dans le premier quart du quiz du jour (L'Élite · Argent) | peint |
| Le Musée de nuit | 250 confettis en boutique — Culture générale | peint, des savoirs |
| Le Temple d'Égypte | 250 confettis en boutique — Histoire | peint, des savoirs |
| La Carte des navigateurs | 250 confettis en boutique — Géographie | peint, des savoirs |
| Le Laboratoire de la foudre | 250 confettis en boutique — Sciences | peint, des savoirs |
| La Savane au crépuscule | 250 confettis en boutique — Nature | peint, des savoirs |
| La Salle obscure | 250 confettis en boutique — Cinéma & séries | peint, des savoirs |
| Le Club de jazz | 250 confettis en boutique — Musique | peint, des savoirs |
| Le Vitrail | 250 confettis en boutique — Arts & lettres | peint, des savoirs |
| La Terre battue | 250 confettis en boutique — Sport | peint, des savoirs |
| Le Marché aux épices | 250 confettis en boutique — Cuisine | peint, des savoirs |
| La Table de jeux | 250 confettis en boutique — Jeux & pop culture | peint, des savoirs |
| Les Années folles | 250 confettis en boutique — Autour de la fête | peint, des savoirs |
| La Margelle | le palier 10 du puits du Sphinx | peint, du puits |
| La Grotte calcaire | le palier 25 du puits du Sphinx — le Calcaire | peint, du puits |
| La Descente | le palier 50 du puits du Sphinx — l'Argile | peint, du puits |
| La Nappe | le palier 100 du puits du Sphinx — la Nappe | peint, du puits |
| Le Labyrinthe | le palier 150 du puits du Sphinx — le Granite | peint, du puits |
| L'Obsidienne | le palier 250 du puits du Sphinx — l'Obsidienne | peint, du puits |
| Le Magma | le palier 350 du puits du Sphinx — le Magma | peint, du puits |
| Sans fond | le palier 500 du puits du Sphinx — la huitième strate | peint, du puits |
| Les Profondeurs | le palier 650 du puits du Sphinx — la neuvième strate | dessiné de ta profondeur, du puits |
| Le Sanctuaire du Sphinx | Le Livre refermé, au puits du Sphinx | peint, du puits |
| La Voie lactée | le coffre de la semaine — rare | peint, du trésor |
| Le Jardin des lanternes | le coffre de la semaine — rare | peint, du trésor |
| Les Abysses | le coffre de la semaine — épique | peint, du trésor |
| La Bibliothèque enchantée | le coffre de la semaine — épique | peint, du trésor |
| Le Dragon d'or | le coffre de la semaine — légendaire | peint, du trésor |
| La Cité céleste | le coffre de la semaine — légendaire | peint, du trésor |

Les six du trésor ne se trouvent nulle part ailleurs : seul le coffre de la semaine les donne, à sa rareté ([les missions](les-missions.md)), et ce qu'il a donné reste à toi. La boutique ne les montre pas, pas même en vitrine : « Ma collection » dit d'où ils viennent.

Sous tous les thèmes — le tien comme celui de qui regarde —, une carte à fond garde les couleurs du Velours : le décor d'un fond est nocturne, et le thème Héros, qui la repeignait en blanc, y laissait une encre claire illisible.

## Les gerbes

Une gerbe éclate **sur ton téléphone, à chaque bonne réponse**, et sur le tien seulement : ni la salle ni l'écran commun n'en savent rien. En soirée : un QCM juste, « plusieurs » ou « ordre » trouvés en entier, une estimation pile-poil — pas une estimation seulement proche, qui paie pourtant son confetti. Puis au quiz du jour, en campagne — série, défi, duel —, aux épreuves des sentiers et aux parcours de thème. Elle se tait si ton téléphone demande moins de mouvement.

Sans choix, ce sont les confettis ; « Aucune », dans la loge, les éteint. Dix autres s'ouvrent par un haut fait ou l'étape d'une piste ([les récompenses](les-recompenses.md)) — celle du puits, Le sable, depuis le 30 novembre 2026 : une étape plus haute garde la gerbe de l'étape d'en dessous, et une gerbe choisie que tu ne mérites plus redevient les confettis. Huit, une par fête, s'ouvrent avec le légendaire de sa saison — depuis le 1er novembre 2026, [les saisons](les-recompenses.md#les-saisons) — ; ni l'étagère ni les pistes ne les disent, la fin de la partie qui l'ouvre les propose à essayer. Les six du trésor, seul le coffre de la semaine les donne ([les missions](les-missions.md)). Chacune a son allure — un ballon flotte, une étincelle file.

| Gerbe | Elle se gagne avec | Ses particules | Mouvement |
|---|---|---|---|
| Les confettis | un profil | 🎊 🎉 | jaillit |
| La pluie d'étoiles | Le Sans-Faute, au quiz du jour | ⭐ 🌟 ✨ | tombe |
| Les étincelles | l'Éclair du jour | ⚡ ✨ | jaillit |
| Les ballons | une victoire au quiz du jour | 🎈 | monte |
| Les pétales | sept jours de série (L'Infatigable) | 🌸 💮 | tombe |
| Les feuilles d'automne | dix bonnes réponses dans une série (L'Alpiniste) | 🍂 🍁 | tombe |
| Les pixels | 250 bonnes réponses en campagne (Le Marathonien) | 👾 🟨 🟦 🟥 | jaillit |
| Les colombes | le Funambule, en campagne | 🕊️ | monte |
| Les flammes | trente jours de série (L'Infatigable · Argent) | 🔥 | monte |
| Les trophées | le défi de la semaine, gagné | 🏆 🥇 | jaillit |
| Le sable | trois cent cinquante paliers descendus au puits (Le Spéléologue · Or), depuis le 30 novembre 2026 — tue tant que le puits reste une surprise ([le puits](le-puits.md#ce-quon-y-gagne)) | ⏳ 🏺 🗝️ 📜 | tombe |
| Les cartes | cinq défis du Cabinet tenus à l'Argent ([le Cabinet](le-cabinet.md#les-défis-de-tes-cartes)) | 🃏 ♠️ ♥️ ♦️ ♣️ | jaillit |
| Les fusées | le Nouvel An, au quiz du jour ou en soirée | 🎆 🎇 ✨ | monte |
| Les roses | la Saint-Valentin, au quiz du jour ou en soirée | 🌹 💌 💕 | tombe |
| Le printemps | Pâques, au quiz du jour ou en soirée | 🐣 🌷 🥚 🐰 | jaillit |
| Les notes | la Fête de la musique, au quiz du jour ou en soirée | 🎵 🎶 🎸 | monte |
| Les vacances | l'été, au quiz du jour ou en soirée | 🌞 🍉 🌊 🐚 | jaillit |
| L'école | la rentrée, au quiz du jour ou en soirée | ✏️ 📚 🍎 | jaillit |
| Les citrouilles | Halloween, au quiz du jour ou en soirée | 🎃 🦇 👻 | monte |
| Les cadeaux | Noël, au quiz du jour ou en soirée | 🎁 🎄 ⛄ | tombe |
| Les flocons | le coffre de la semaine — peu commune | ❄️ | tombe |
| Les cœurs | le coffre de la semaine — peu commune | 💖 💗 💕 | monte |
| Les papillons | le coffre de la semaine — rare | 🦋 | monte |
| Les étoiles filantes | le coffre de la semaine — rare | 🌠 ✨ | tombe |
| Les diamants | le coffre de la semaine — épique | 💎 ✨ | jaillit |
| Le trésor | le coffre de la semaine — légendaire | 👑 💎 💰 ✨ | jaillit |

## Les compagnons

![La boutique au téléphone, rayon « Compagnons » : le Loup sur sa scène, sous sa forme ultime touchée — le loup des étoiles, légendaire —, ses quatre formes en couleur — Achat, 100, 300, 500 —, son prix, 1000 confettis, à côté de « L'adopter », et les points de la vitrine](../vitrine/captures/telephone-compagnons.jpg)

Cinq compagnons, des animaux peints, s'achètent **1 000 confettis** à leur première forme (`PRIX_D_UN_COMPAGNON`). Adopté, il s'installe dans **ta niche**, la petite fenêtre en haut à droite de chaque page de ton téléphone ([le profil](le-profil.md)), et grandit avec les bonnes réponses que tu donnes **avec lui** — celui de ta niche, que tu le portes ou non ; jusqu'au 18 octobre 2026, celui que tu portais —, comptées depuis l'achat : celles qui rapportent un confetti, en soirée, au quiz du jour et en campagne — le [Cabinet de curiosités](le-cabinet.md) compris, ses pièces jugées s'écrivant comme des réponses de la campagne — ; les étoiles et les ligues, qui paient sans être des réponses, n'y comptent pas. Et depuis le 30 novembre 2026 (« le compagnon devrait grandir dans tous les modes de jeu, cabinet et puits compris », le propriétaire), au [puits du Sphinx](le-puits.md) : chaque énigme que tu y trouves toi-même — une énigme écrite la première fois, sans en avoir vu la solution ; une énigme tirée à chaque fois au puits, et à l'atelier tant qu'elle paie. L'écran « Comment ça marche » de ta niche dit « où que tu joues » sans nommer le puits, qui reste une surprise. Une deuxième forme à 100, une troisième à 300, la forme ultime à 500 (`JUSTES_DES_FORMES`), de rareté montante : commune, rare, épique, légendaire. **Une forme atteinte ne se perd jamais**, même si une soirée retirée fait redescendre tes bonnes réponses. Après sa forme ultime, sa niche s'embellit : un ornement à 1 500, 4 000, 10 000 et 25 000 bonnes réponses avec lui (`PALIERS_DE_LA_NICHE`), gardé lui aussi pour toujours ([le profil](le-profil.md)).

| Compagnon | À l'achat | À 100 | À 300 | À 500, la forme ultime |
|---|---|---|---|---|
| Le Loup 🐺 | Le louveteau | Le jeune loup | Le loup adulte | Le loup des étoiles |
| Le Chat des lanternes 🐱 | Le chaton | Le jeune chat | Le chat des lanternes | L'esprit des lanternes |
| La Tortue-île 🐢 | La petite tortue | La jeune tortue | La tortue-bosquet | La tortue-île |
| Le Panda roux 🐼 | Le bébé panda roux | Le jeune panda roux | Le panda roux adulte | Le panda des érables |
| La Luciole ✨ | La petite luciole | La jeune luciole | La luciole des sentiers | La luciole-constellation |

**La luciole** s'achète comme eux depuis le 31 octobre 2026 (le choix du propriétaire, l'[Expédition](../contribuer/historique.md) effacée) : elle rejoignait qui menait une expédition au bout — la Première traversée —, et ne se montrait ni au rayon, ni au coffre, ni « À la une ». Qui l'a la garde. Le musée du [Cabinet de curiosités](le-cabinet.md) l'offrait aussi à qui complétait sa première salle, du 25 au 31 octobre 2026 — une fois, dans sa niche si elle était vide, sinon elle attendait son tour dans « Tes compagnons » — : la page ne montre plus le musée, et plus une salle ne se complète. Elle grandit comme les autres — la petite luciole, la jeune luciole, la luciole des sentiers, la luciole-constellation —, et l'Éclat lui ouvre à sa forme ultime sa métamorphose, la luciole-aurore.

Chacune de ses formes atteintes se porte aussi comme un légendaire, si tu le choisis, dans la loge, pièce « Avatar » ; porté, il remplace ton avatar dans la salle où tu joues — porter un médaillon ne fait grandir personne : c'est la niche qui compte. À sa forme ultime, l'Éclat lui ouvre une forme de plus, **sa métamorphose de lumière** — le loup-tempête, le chat-soleil, l'île en fleurs, la luciole-aurore, le panda des cerisiers —, qui ne remplace rien : elle se porte et se montre dans sa niche en la choisissant. Dans sa niche, il réagit à la révélation — ravi, dépité avec toi, des cœurs quand peu l'ont trouvée — et sort au podium, sans jamais te donner d'avantage. Toucher ta niche ouvre sa fiche, une bulle : le caresser, où il en est, ses envies du jour ; « Mon compagnon », au profil, est chez lui : lui donner un nom, que ta carte montre, choisir la forme qu'il y montre et les ornements de sa niche, y installer un autre des tiens. Sa jauge, ses réactions, sa gestion, ses formes dans la collection et son Éclat : [le profil](le-profil.md).

## L'identité visuelle

**Velours** est l'habit de FiestApp : « un noir chaud, du champagne, une serif : la soirée habillée, pas décorée », pensé pour l'écran commun, vu de loin, dans le noir — le contraste et la taille d'abord, sans lueur, flou ni dégradé décoratif. L'invité sans profil reste en Velours : le noir ménage les yeux, dans le noir.

**Ivoire**, le Velours passé sur papier, sert le vidéoprojecteur qui délave les noirs : dans une salle éclairée, le Velours devient un rectangle gris. Le bouton « Fond clair » de la console y fait passer l'écran commun, sans toucher aux téléphones des invités ; ce sont aussi les teintes des fiches imprimées du bilan.

**Deux polices**, livrées avec l'application et jamais demandées à un tiers — le repli sur le wifi local marche hors ligne : Cormorant Garamond, la serif des titres et des nombres qu'on lit seuls, et Figtree pour le texte. Les thèmes apportent les leurs, téléchargées seulement par qui porte le thème.

**Les formes des réponses** — ▲ rose, ◆ champagne, ● lavande, ■ sauge — portent la couleur, le texte reste à l'encre : pour qui distingue mal les couleurs, la forme suffit.

**Les emojis** sont tous antérieurs à Unicode 13 : l'écran commun tourne sous Windows 10, qui dessine les plus récents en carré vide, devant toute la salle. L'éditeur et la liste collée signalent un emoji trop récent sans le refuser ; un avatar trop récent devient l'avatar par défaut.

**Un thème change**, sur tes écrans seulement, les couleurs — les teintes des formes comprises —, les polices, le décor et la barre du navigateur. **Il ne change pas** l'écran commun, les téléphones des autres, une carte à fond, les règles du jeu, ni les conventions : le compteur des gros boutons reste blanc sur rouge.

Les jetons du CSS, les couches d'un décor et ce que les tests en gardent : [les conventions](../contribuer/conventions.md) et [le client](../architecture/client.md).

## Comment c'est construit

- **Les catalogues sont purs** : `shared/themes.ts` — les thèmes, leurs prix et leurs saisons, ceux qui se gagnent, les confettis d'une soirée (`THEMES`, `PRIX_DES_THEMES`, `enBoutique`, `themeGagne`, `confettisDeSoiree`) —, `shared/fonds.ts`, `shared/gerbes.ts`, `shared/compagnons.ts` ; les albums des fonds et des gerbes dans « Ma collection », `shared/style.ts`.
- **Chaque thème a sa feuille** dans `client/src/themes/` — Velours et Ivoire vivent dans `client/src/styles.css` —, chargée seulement quand on le porte ou l'essaie, avec ses polices (`client/public/fonts/themes/`). Ses aperçus (`client/src/themes/apercus/`) sont l'application photographiée par `server/scripts/apercus-themes.ts`, jamais une maquette. Le thème d'un profil se pose par `client/src/themeJoueur.ts`, celui de l'écran commun par `client/src/theme.ts`.
- **Les achats vivent dans la base permanente**, une ligne par achat avec le prix payé, que rien ne modifie — sauf la forme atteinte d'un compagnon, qui ne fait que monter : `profile_achats`, `profile_compagnons`, `profile_fonds`, `profile_vies`, `profile_sabliers`, `profile_eclats_achetes`, `profile_assauts` (un assaut de l'Invasion, acheté en le lançant, hors de la boutique), et les dons dans `profile_dons`. La base locale jetable n'en sait rien.
- **Le solde se dérive** : `ProfileStore.boutiqueEtDons` (`server/src/auth/profiles.ts`) lit d'un seul aller-retour tes achats et tes dons, et en même temps tes soirées, ton quiz du jour (`JourStore.justesDe`) et ta campagne (`CampagneStore.duProfil` : bonnes réponses, étoiles, ligues — et, de la même lecture, tes paliers et ta cote, que ta page partage). Chaque achat passe par `unAchatALaFois` ; les routes sont dans [la référence](../reference/api-http.md).

Les deux bases et les journaux d'où se relisent les gains : [les données](../architecture/donnees.md).

## Pour aller plus loin

- [Le profil](le-profil.md) — la loge, la collection, la carte, la croissance des compagnons
- [Les récompenses](les-recompenses.md) — les hauts faits et les pistes qui ouvrent gerbes, fonds et thèmes
- [Le quiz du jour](le-quiz-du-jour.md) — le sablier, l'Horloge, le Ciel du jour, les Très Riches Heures
- [Les sentiers du savoir](les-sentiers-du-savoir.md) — les vies, les étoiles, Babel et le Cabinet de curiosités
- [Les duels](les-duels.md) — les ligues et leurs confettis du lundi
- [Les barèmes](../reference/baremes.md) — chaque prix, chaque seuil, et ce que les changer implique
- [Les recettes](../contribuer/recettes.md) — ajouter un thème, une gerbe, un achat
