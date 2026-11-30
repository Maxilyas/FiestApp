# Le puits du Sphinx

> Un mode solo pour les profils : **un puits sans fond**. À chaque palier, le Sphinx tend trois cordes — trois énigmes de catégories différentes, de la plus sage à la plus dure — et on choisit la sienne ; une quatrième, « Le Sphinx en invente une », tire une énigme neuve. Des énigmes **qu'on joue** sur un plateau (faire traverser une rivière, verser de l'eau d'une cruche dans l'autre), pas auxquelles on répond. Résolue, elle rapporte de une à trois étoiles, de l'expérience, des confettis, des trophées ; la profondeur aussi, sans fin. Pas encore ouvert à tous : la page s'ouvre le jour où un joueur tient ses douze maîtres des sentiers.

Le souhait du propriétaire, le 28 novembre 2026 : qu'un joueur qui tient ses douze maîtres ait encore quelque chose à faire, avec « un jeu unique », « orienté énigme, c'est vraiment le but », « plutôt un puits sans fond », « beaucoup d'énigmes, plus ou moins difficiles, avec plein de jeux différents » et « modulaire ». La maquette validée et les sources de chaque énigme : `retours/2026-11-28/le-puits/` ; la décision : « Le puits du Sphinx » (`docs/architecture/decisions.md`).

**Dans cette page** : [En bref](#en-bref) · [Qui y entre, et quand](#qui-y-entre-et-quand) · [Le puits](#le-puits) · [Une énigme](#une-énigme) · [Les étoiles](#les-étoiles) · [La langue au chat](#la-langue-au-chat) · [Ce que le joueur en dit](#ce-que-le-joueur-en-dit) · [L'atelier](#latelier) · [Les énigmes d'aujourd'hui](#les-énigmes-daujourdhui) · [Ce qu'on y gagne](#ce-quon-y-gagne)

## En bref

- **Un palier, trois cordes** : trois énigmes de catégories différentes, à trois niveaux voisins — la plus sage, une à la mesure du palier, la plus dure. On choisit sa corde — et son risque.
- **La plus sage fait descendre d'un palier, celle à ta mesure de deux, la plus dure de trois** — à chaque palier, de la margelle au fond. Le puits n'a pas de fond : ses niveaux montent d'un cran tous les six paliers.
- **Des énigmes qu'on joue**, sur un plateau : on touche, la règle répond, et le Sphinx commente en bas de l'écran, dans la boîte de dialogue de l'accueil. Dans un chemin, un coup s'annule, et le Sphinx peut souffler le pas suivant — contre la troisième étoile.
- **Du Sphinx, pas de tricherie** : les étoiles se comptent contre la meilleure façon possible, que le programme connaît.
- **Beaucoup d'énigmes, et jamais à court** : les énigmes écrites viennent d'abord ; quand il n'y en a plus à la mesure du palier, chaque catégorie en invente de neuves, à l'infini — et à l'atelier, au niveau qu'on choisit.
- **Seul, gratuit** : un seul classement, celui des plus profonds (plus bas). Ce qu'on y fait ne donne aucun avantage face aux autres (l'invariant 8), et un invité anonyme n'en voit rien — l'accueil d'un profil y mène.
- **Il paie** (le barème du 29 novembre 2026) : de l'expérience et des confettis pour chaque énigme écrite, à sa meilleure note, et pour chaque palier ; des trophées ; une chance d'Éclat par jour. Voir [Ce qu'on y gagne](#ce-quon-y-gagne).
- **Plusieurs énigmes peuvent attendre en route**, et on peut quitter l'une sans voir sa solution.

## Qui y entre, et quand

Sa page est `/puits`, et son bouton sur l'accueil d'un profil, dans la carte « Seul » : **à côté du Cabinet**, en une paire, sans une ligne de plus — l'accueil tient toujours sur un écran.

Le puits naît **scellé**, et tant qu'il l'est **son bouton ne se montre pas** sur l'accueil : il y paraît le jour où le puits s'ouvre (le choix du propriétaire, le 29 novembre 2026 : « comme ça ça fait vraie surprise, et les gens ne se disent pas : c'est quoi ce bouton ? »). Qui taperait son adresse lirait l'écran d'une page pas encore ouverte, qui dit ce qu'elle attend. **Il s'ouvre à tout le monde le jour où un joueur tient ses douze maîtres des sentiers du savoir** (le choix du propriétaire, le 28 novembre 2026 : « la page s'ouvre à tout le monde une fois qu'une personne ait réussi les 12 maîtres »). Le serveur le constate là où les maîtres sont lus de toute façon — l'accueil du joueur, la fin d'une épreuve de maître, la page du puits — et le nom du premier y reste, affiché sur la margelle (« Descellé par Léa, le premier à tenir ses douze maîtres ») : un second joueur qui tient ses douze maîtres ne l'efface pas. **Le jour où il s'ouvre, chaque joueur le lit une fois, en tête de son accueil** (le même souhait : « vraie surprise ») : un bandeau « Le puits du Sphinx est descellé », avec le prénom de celui qui l'a descellé — « Descellé par Léa, avec ses douze maîtres » — et un geste, « Descendre », qui mène à la page ; celui qui l'a descellé lit sa phrase à lui (« C'est toi qui l'as descellé, avec tes douze maîtres »), et descellé par l'administrateur, le bandeau ne nomme personne. Il prend la place d'« À la une » le temps qu'il se montre, ne revient plus une fois vu, et ne se montre qu'une quinzaine de jours après l'ouverture : qui arrive trois mois plus tard n'apprend pas qu'il « vient d'être » descellé. Rien de tout cela là où le puits n'existe pas, ni tant qu'il est scellé ou en maintenance. Il se lit sur la margelle même, avant le premier palier ; plus bas, la ligne de la profondeur tient sa place — les deux ensemble, la margelle ne tenait plus sur un petit téléphone (le 29 novembre 2026).

Deux portes s'ouvrent avant :

- **Un testeur de la page** y entre sans attendre, comme pour les autres pages « bientôt disponibles ».
- **Le QG** l'ouvre ou le referme à la main (`/admin#maintenance`, [administrer](../guides/administrer.md#le-puits-du-sphinx)) : c'est ainsi que le propriétaire l'essaie, hors production. Sa page au QG (`/admin#puits`) le surveille — son état, ses parties, la profondeur de tous, chaque énigme écrite —, sans jamais montrer une solution.

**En production, il n'existe pas encore** : ni rangée sur l'accueil, ni route, tant que son drapeau de déploiement n'est pas passé à vrai (`PUITS_EN_PRODUCTION`) ; passé à vrai, il y naît scellé, comme partout.

## Le puits

La **margelle** est l'écran du puits : sa profondeur (« Palier 3 » — « La margelle » avant la première descente, avec ce que coûte chaque risque : « La plus sage descend d'un palier, la plus dure de trois »), et les cordes. Chacune des trois premières dit sa catégorie, son titre, sa difficulté en cinq losanges et de combien de paliers elle fait descendre — d'un or plus vif à mesure que le risque monte. Ses trois niveaux sont toujours distincts : 1, 2 et 3 jusqu'au palier 11, puis 2, 3 et 4, puis 3, 4 et 5 à partir du palier 18 (le choix de la revue du 29 novembre 2026 : jusque-là, la chute se lisait au niveau seul, et les trois cordes des douze premiers paliers disaient toutes « ↓ 1 »).

- **« Classement », en haut à droite, sur la ligne d'« Accueil »** : « Les plus profonds », les profils rangés par profondeur (palier et mètres), cinquante au plus, sa propre ligne à part s'il est plus bas. Les ex æquo partagent leur rang ; un profil masqué du quiz du jour n'y paraît qu'à lui-même, un suspendu nulle part ; un nom touché ouvre la carte du joueur.
- **La quatrième corde, « Le Sphinx en invente une »** : une énigme tirée à la mesure du palier — elle fait descendre de deux —, d'une catégorie que les trois autres n'ont pas prise. Elle ne dit ni sa catégorie ni son titre — c'est sa surprise. C'est par elle que le puits n'a pas de fond dès le premier jour.
- **Plusieurs énigmes en route** : chaque énigme garde ses coups quand on en commence une autre, jusqu'à huit ; la neuvième fait oublier la plus ancienne. Une énigme n'est « en route » qu'une fois un coup joué : seulement regardée, elle n'encombre pas la margelle. Avec une seule, « Reprendre : son titre » ; avec plusieurs, « Reprendre · N énigmes en route », qui ouvre l'atelier, où une section « En route » les range en tête.
- **« D'autres cordes »** tire de nouvelles cordes — et une nouvelle quatrième —, sans rien coûter.
- **Un palier ne se descend qu'une fois** : une corde résolue plus tard, quand une autre a déjà fait descendre, ne fait pas descendre une seconde fois.
- **Les mêmes cordes à chaque visite** : elles se tirent du profil, de sa profondeur et du nombre de fois où il en a demandé d'autres — recharger la page ne les change pas.
- **Le seuil** : la première fois, le Sphinx se présente. Sur ce téléphone, une seule fois ; quittée en route, la présentation revient à la visite suivante avec « Passer la présentation ».

**Les strates** (le choix du propriétaire du 29 novembre 2026 au soir) : la descente traverse des couches de terre, de plus en plus épaisses — Le Sable jusqu'au palier 24, puis Le Calcaire (25), L'Argile (50), La Nappe (100), Le Granite (150), L'Obsidienne (250), Le Magma (350), et passé 500 des strates sans nom, une tous les 150 paliers (« La 8ᵉ strate »…), de plus en plus sombres, sans fin. Elles sont **purement visuelles** : ni le jeu ni les gains n'en dépendent.

- Sur la margelle, le nom de sa strate prend la place de « Le puits du Sphinx », sa couleur monte en lueur derrière les cordes et teinte la pierre de la margelle, et sa **carotte de forage** se pose à côté du palier : les strates traversées en couches colorées, la sienne en bas, qui se remplit à mesure.
- Une corde qui fait entrer dans une strate le dit à sa fin (« Tu entres dans le Calcaire »), et le Sphinx l'annonce en revenant au puits, d'une réplique à elle.
- La carte d'un joueur montre sa carotte au cadran « Le puits », à côté de ses paliers.

## Une énigme

On choisit sa corde, le Sphinx **raconte** (phrase par phrase, comme dans sa boîte de l'accueil — quand il attend, **« Suite »**, au bas de sa boîte, le fait avancer, comme un toucher sur la boîte : le ▼ seul ne disait pas qu'il fallait la toucher, et le lecteur d'écran n'avait rien à toucher), puis le plateau se pose : le nom de l'énigme, ce qu'elle compte (« 3 traversées »), la règle en une ligne, le plateau, et en bas la boîte du Sphinx, plus basse pour laisser la place.

- **Le téléphone joue sans attendre** : un coup se voit tout de suite. Le serveur, lui, rejoue la partie depuis le départ et c'est lui, seul, qui la dit gagnée, avec ses étoiles : l'écran n'affiche une fin qu'il a rendue.
- **Un coup refusé** se dit dans la boîte du Sphinx, et ne compte pas.
- **Un malheur** — la chèvre mangée, la lanterne éteinte — se montre le temps de le constater, puis l'énigme repart.
- **Ses outils**, sous le plateau, chacun son dessin et son mot : **« Annuler »** reprend le dernier coup d'un chemin ou d'une pose — un trait tracé, une reine posée, une allumette déplacée — (un coup annulé ne compte plus, et il ne coûte rien : une pose ne perd sa troisième étoile qu'à recommencer, ou dans l'impasse d'un trait, qui ne s'annule pas ; dans un duel, on reprendrait son coup après avoir vu la riposte : il n'y est pas) ; **« Du début »** recommence l'énigme (son nom entier, à l'oreille : « Recommencer du début ») — gratuit dans un chemin, il coûte la troisième étoile d'une pose et la partie en cours d'un duel, et le Sphinx le dit avant qu'on confirme ; **« Un indice »**, dans un chemin et dans les poses où le Sphinx sait le trouver — l'échiquier, les carrés magiques, les allumettes, les dessins cachés —, et il joue le pas suivant à ta place — la première fois, il dit que la troisième étoile s'envole. Dans une pose, il défait d'abord une pièce mal posée, puis pose la suivante, vers la façon de finir la plus proche de ce que tu as déjà posé. Les dominos et « D'un seul trait » n'en ont pas : certaines de leurs énigmes sont impossibles, et un indice sur les unes et pas sur les autres dirait lesquelles. **« Relire »** et **« Langue au chat »**. Un plateau plus haut que l'écran garde son geste principal (« Vérifier », « Conclure ») collé en bas, sous le pouce. **« Quitter »**, la croix en haut à gauche, la quitte sans la perdre et **sans montrer sa solution** (le souhait du propriétaire du 29 novembre 2026 : « peut-être que l'on veut en faire une autre mais ne pas savoir la réponse à celle-ci ») : elle attend au puits, avec ses coups, et « Reprendre » la rouvre où elle en était. Le retour du téléphone fait de même — il remonte d'un écran, de l'énigme à l'atelier ou au puits, et ne quitte la page que depuis le puits.
- **Rien ne se perd** : les coups partent au serveur par paquets — à la fin, en quittant la page, après vingt secondes de silence.

## Les étoiles

Résolue, une énigme vaut **une à trois étoiles**, contre la meilleure façon possible : trois étoiles, c'est jouer au mieux ; moins, c'est y être arrivé par un détour. Chaque famille d'énigmes se juge à sa manière — les coups d'un chemin (un coup annulé n'y compte plus), les fois où l'on a dû recommencer une pose (annuler n'en est pas une), les parties perdues d'un duel contre le Sphinx (un duel commencé qu'on recommence en est une). Un pas soufflé, et la partie ne vaut plus que deux étoiles ; rejouée seul, l'énigme peut encore gagner sa troisième.

À la fin, l'écran dit ce qu'elle rapporte, et « Continuer » mène plus loin — un toucher n'importe où aussi.

**L'or d'une énigme ne se reprend pas** : la rejouer en moins bien ne baisse pas ses étoiles, la rejouer mieux les relève — et ce qu'elle rapporte ne grandit que de la différence.

À la fin d'une énigme résolue, l'écran liste ce qu'elle rapporte. Une fois résolue, « Tu veux voir la plus courte ? » montre la solution : **les gains de cette énigme s'arrêtent alors à la note qu'elle avait**, et le Sphinx le dit avant. Pour les énigmes dont la réponse se sait une fois trouvée — un coupable, un code, un mot —, la note se fige dès la première résolution : les refaire mieux ne prouverait rien.

## La langue au chat

« Je donne ma langue au chat » **ensable** l'énigme : le sable la recouvre, les cordes du puits changent, rien ne descend. La solution se joue alors **sous les yeux** : le Sphinx la montre coup après coup — et **« Passer »**, à la place de la croix, la pose d'un coup (à un niveau 5, des dizaines de coups défilaient un à un). Ce qu'on avait déjà résolu de cette énigme reste à l'or.

**Rien d'autre ne fait tomber le sable** (le choix du propriétaire du 30 novembre 2026 : « avoir le nombre d'essais que l'on veut, et pouvoir aussi sortir […] sans en dévoiler le résultat »). Une énigme à réponse — une devinette, un message chiffré, une somme codée, une grille, un sorite, les menteurs — se cherche **autant qu'on veut** : une mauvaise réponse ne dévoile rien, et « Quitter » la garde en route pour la reprendre plus tard. Ses essais — trois, un seul aux menteurs — disent **jusqu'où une corde fait descendre** : le compteur dit « 2 essais pour descendre », puis, passés, « 4ᵉ essai » ; trouvée au-delà, elle est résolue — une étoile, ce qu'elle rapporte —, mais on reste au palier, et la fin le dit. Sans quoi des essais sans fin feraient descendre à coup sûr : accuser chaque suspect l'un après l'autre. À l'atelier, où rien ne descend, le compteur dit seulement l'essai où l'on en est. Une partie ensablée par ses essais avant ce jour le reste.

## Ce que le joueur en dit

Deux retours, demandés par le propriétaire le 29 novembre 2026.

**« Ma réponse était juste ? »** Les réponses qu'une devinette accepte ont été établies par nous, et une bonne réponse refusée est le moment le plus frustrant du mode. Juste après une réponse que le Sphinx dit fausse — un essai perdu —, un lien discret sous les outils permet de le dire ; et à la fin d'une devinette ensablée aussi, sur l'écran de fin puis sous la solution pas à pas, là où l'on voit si sa réponse valait la sienne (plusieurs refusées : « Laquelle ? », chacune d'un toucher). Un merci court suit (« Merci : on va la relire. »). Le serveur retrouve la réponse dans les coups de la partie — jamais sur la parole du téléphone —, une seule fois par réponse et par partie, et dix contestations au plus par jour (`CONTESTATIONS_PAR_JOUR`).

Au QG, la page du puits les liste par devinette — son titre, combien, et la plus récente —, sans une réponse : le propriétaire joue aussi, et une réponse proposée juste lui dirait la solution. **« Voir les réponses proposées »**, confirmé, compte d'abord la devinette pour vue sur son profil — comme « Voir la réponse » du Sphinx : le puits ne la lui tend plus, et il ne pourra plus la chercher lui-même —, puis montre ses vers, sa réponse, celles que le Sphinx accepte déjà, et chaque réponse proposée. **« L'accepter »** la rend juste **pour les parties qui commencent ensuite** — une partie en route garde les règles de son départ — ; **« La refuser »** la clôt. Une réponse acceptée ne part jamais au téléphone ; chaque geste se note au journal du QG par le titre de la devinette, jamais par la réponse.

**Le pouce.** Sur l'écran de fin de toute énigme, gagnée ou ensablée, écrite ou inventée, deux ronds discrets à côté de « Continuer » — 👍 et 👎 — disent si elle a plu. Une seule voix par énigme, qu'on change d'un toucher ou qu'on retire en touchant de nouveau la sienne ; rejouée, l'énigme montre la voix déjà donnée. Une énigme inventée — il y en a sans fin — se juge par sa catégorie : c'est son générateur qu'on juge. Au QG, les pouces se lisent énigme écrite par énigme écrite — la table se trie sur eux, « Les moins aimées » d'abord — et genre par genre, ceux des énigmes inventées à part.

## L'atelier

Toutes les **énigmes écrites** — **les devinettes en tête**, sous « À deviner », juste après ce qu'on a laissé en route (rangées sous La Lettre, le dernier socle, elles arrivaient après vingt-trois catégories) ; puis le reste, par socle et par catégorie : on les rejoue dans l'ordre qu'on veut, **sans descendre**. Chaque catégorie tient sur une ligne — son nom, combien on en a résolu — et se déplie d'un toucher ; dépliées toutes, elles faisaient sept écrans à faire défiler (la revue du 29 novembre 2026). « Toutes » ou « À résoudre » choisit ce qu'on y voit, et l'atelier se souvient de ce qu'on a déplié ; revenu d'une énigme, il déplie sa catégorie. Chaque énigme dit ses étoiles, ou son sable. Une catégorie qui en invente propose, dépliée, « Je t'en invente une, de niveau : » et cinq boutons, un par niveau : une énigme neuve, sans fin, à la difficulté qu'on choisit. C'est le terrain d'entraînement, et la preuve que le puits n'a pas de fond.

## Les énigmes d'aujourd'hui

**Vingt-quatre genres de jeu** — les vingt et un de la maquette, deux nés de la revue du 29 novembre 2026, les blocs du tombeau et les dessins cachés, et les devinettes — et soixante-douze énigmes écrites, plus quatre cent vingt-neuf devinettes. **Tous en inventent de neuves, sans fin, sauf les devinettes**, écrites par des humains (onze seulement inventaient avant la revue) : le puits ne fond pas une fois les énigmes écrites épuisées. Une énigme inventée est jugée avant d'être tendue — juste, variée, jamais triviale, plus longue au fond qu'en haut — et chaque genre a ce qui le rend sympa : un duel où presque tout coup gagne est écarté, une pose n'a qu'une solution, les dangers d'une traversée doivent l'allonger. Elle dit de quel modèle elle est tirée, et n'est jamais une énigme écrite ni une variante qui en trahirait la solution. L'atelier les range par ce qu'on y fait :

**Les chemins** — une suite de coups, jusqu'au but ; trois étoiles pour le chemin le plus court.

- **Les traversées** — mener tout le monde sur l'autre rive, dans une barque trop petite, sans jamais laisser ensemble ceux qui ne doivent pas l'être. La plus vieille famille d'énigmes qu'on sache dater : Alcuin en pose trois vers l'an 800. Inventées : le berger et ses bêtes, les moines et les ogres, les maris jaloux, deux marchands et un voleur.
- **Les cruches** — mesurer une quantité qu'aucun récipient ne mesure, en versant de l'un dans l'autre, jamais « un peu ». Tartaglia, Bachet, Dudeney.
- **Les lampes** — en toucher une la bascule, et ses voisines avec elle : les rallumer toutes.
- **Les sabliers** — mesurer une durée qu'aucun sablier ne mesure, en les retournant.
- **Les grenouilles** — faire changer de rive deux rangées qui se croisent, d'un pas ou d'un saut ; inventées, des rangées inégales.
- **Les pièces qui glissent** — ranger une boîte où une seule case est libre.
- **Les blocs du tombeau** — pousser des blocs de pierre sur les dalles marquées d'or, dans une petite salle vue de dessus : on pousse, jamais on ne tire, un bloc à la fois. Un toucher sur une case voisine, ou la croix de flèches. **Aucune n'est écrite** : le Sphinx les invente toutes, à rebours depuis les blocs posés — chacune est donc faisable —, et n'en garde que celles où il faut contourner un bloc ou revenir à un autre. Le genre est générique ; ses salles sont à nous.

**Les poses** — poser, tracer ou déplacer jusqu'à ce que tout tienne ; trois étoiles sans avoir recommencé.

- **L'échiquier** — des reines, des fous qui ne se menacent pas, ou qui gardent tout l'échiquier ; inventé, le Sphinx en pose lui-même quelques-uns, sur fond d'or, et il n'y a qu'une façon de finir.
- **Les dominos** — couvrir un damier troué.
- **Les carrés magiques** — des nombres dont chaque ligne fait la même somme.
- **D'un seul trait** — tracer une figure sans lever la plume ni repasser. Au lecteur d'écran, la figure se dit en mots (quel point est relié auxquels), chaque point dit où il mène encore, et chaque trait tracé se dit.
- **Les allumettes** — en déplacer une pour rendre une égalité juste. Celle qu'on tient se repose d'un second toucher — sur elle, au pied du plateau, ou sur sa place d'origine —, et le pied le dit.
- **Les dessins cachés** — une grille de papyrus, et pour chaque ligne et colonne la longueur de ses blocs de cases noires : on noircit à l'encre, on marque d'une croix ce qu'on sait blanc, et le dessin paraît — un scarabée, une croix ansée, une barque… Le titre nomme sans dire, et à la fin le dessin reste à l'écran : c'est la récompense. **Aucune n'est écrite** : le Sphinx les invente toutes, et n'en garde que celles que la logique seule résout, ligne par ligne — jamais à deviner. « Un indice » y efface d'abord une case noircie à tort. Le genre des grilles à colorier par les nombres est générique ; ses dessins sont à nous.

**Les duels** — on joue contre le Sphinx, qui répond à chaque coup ; trois étoiles en le battant du premier coup.

- **Les dalles**, **les cailloux**, **la tablette empoisonnée** — trois jeux à deux où celui qui joue le dernier coup gagne, ou perd. Inventés, ils se durcissent par la part des premiers coups qui gagnent : au fond, un seul. Après la langue au chat, le Sphinx dit sa stratégie.

Certaines énigmes **n'ont pas de solution**, et il faut le dire : « C'est impossible » est un coup comme un autre, proposé à chaque énigme de son genre — juste, il la résout ; faux, le Sphinx le dit.

**Le droit d'auteur** : les énigmes du domaine public sont reprises ; un texte protégé n'est jamais copié — on en raconte la mécanique, avec nos mots. Chaque énigme dit sa source. Les sources et ce qu'on en a pris : `retours/2026-11-28/le-puits/sources.md`.

**Les sondes** — le Sphinx cache quelque chose : on le questionne, il répond ; trois étoiles en trouvant sans une question de trop.

- **Le code** — deviner une suite de signes, d'après ce qu'il dit de chaque proposition.
- **Les sarcophages** — trouver sous quelle dalle il repose : chaque dalle touchée dit à combien de pas il est.

**Les preuves** — des indices, une seule conclusion ; trois étoiles en répondant juste du premier coup, et autant d'essais qu'on veut — ceux d'une corde comptés pour descendre.

- **Les menteurs** — des témoins qui se contredisent : qui dit vrai ?
- **Les sorites**, de Lewis Carroll — une chaîne de phrases dont il faut tirer la conclusion.
- **Qui fait quoi** — une grille logique et ses indices : à chacun ce qui lui revient.

**Les lettres** — des mots, des chiffres, des codes.

- **Les messages chiffrés** — remettre en clair un message : un décalage, un miroir, des nombres pour des lettres.
- **Les sommes codées** — une addition où chaque lettre cache un chiffre.

**Les devinettes** — des devinettes, des charades, des énigmes en vers : on lit, on tape sa réponse. **Toutes écrites par des humains** (le souhait du propriétaire du 29 novembre 2026 : « des centaines uniquement réalisées par des humains »), tirées de trente-huit livres du domaine public — recueils de folkloristes, almanachs, poètes, auteurs de l'Antiquité et du Moyen Âge —, chacune citant sa source à la page près (le bilan de la collecte : `retours/2026-11-29/les-devinettes/README.md`) ; une devinette étrangère est traduite avec nos mots. Aucune ne s'invente. Elles se rangent en cinq familles, que l'atelier déplie l'une après l'autre :

- **Les devinettes des veillées** — notées dans les campagnes de France au XIXe siècle (Rolland, Sébillot, Bladé, *Mélusine*…) ;
- **Les devinettes du monde** — d'autres langues et d'autres veillées, traduites ;
- **Les charades** — mon premier, mon second, mon tout (et quelques logogriphes) ;
- **Les énigmes en vers** — des poètes et des almanachs des XVIIe-XIXe siècles ;
- **Les énigmes anciennes** — le Sphinx, Samson, Symphosius, Aldhelm, le *Livre d'Exeter*…

Une réponse se juge comme au Sphinx de l'accueil : sans casse, accents, ponctuation ni article de tête, et les synonymes justes acceptés. Une réponse **qui brûle** — voisine mais pas juste — se dit sans coûter d'essai ; une fausse en coûte un : la troisième étoile au premier, la deuxième au second, et la descente d'une corde au troisième — on peut chercher encore. **Une faute de frappe se pardonne**, comme aux Indices du Cabinet (depuis le 30 novembre 2026) : une lettre changée, oubliée ou ajoutée, ou deux voisines inversées, dans une réponse d'au moins cinq lettres — la fin dit la réponse telle qu'elle s'écrit. Jamais ce qui sonne pareil sans s'écrire pareil : une devinette joue souvent là-dessus. « Un indice » souffle la forme du mot (une case par lettre), puis sa première lettre, puis sa dernière ; la troisième étoile s'envole au premier. À la fin, le Sphinx dit la réponse, le découpage d'une charade et le pourquoi de chaque image. Le niveau de chacune a été mesuré à l'aveugle — deux joueurs y ont répondu sans la réponse —, puis relu. **Le Sphinx de l'accueil puise au même livre de 1858** : les redites sont rares, et acceptées (« ça fera pour tous les joueurs qui n'ont jamais eu le Sphinx »).

Ces huit-là sont **à secret** : leur réponse ne part jamais au téléphone avant la fin. On y joue de la même façon, mais chaque coup est jugé par le serveur, qui ne montre que ce qu'il a répondu ; la solution et son pourquoi se disent une fois l'énigme résolue ou ensablée.

## Ce qu'on y gagne

- **Des étoiles** par énigme, et la **profondeur** : la somme des chutes de ses énigmes résolues au puits.
- **De l'expérience**, sur une ligne à part : pour chaque énigme écrite, son niveau × ses étoiles ; pour chaque palier descendu, sans plafond — « la profondeur paie sans fin » ; et un peu pour les énigmes tirées de l'atelier, cinq par jour au plus (ailleurs, une énigme tirée ne paie qu'en faisant descendre). Une énigme écrite paie une fois, à sa meilleure note. **Les devinettes paient léger** — des centaines, vite faites : la moitié de l'expérience, 5 confettis à trois étoiles seulement, et elles ne comptent ni pour Œdipe ni pour L'Orfèvre ou Le Déchiffreur, seulement pour leur genre.
- **Des confettis** : pour une énigme écrite à deux étoiles ou à trois, et une prime tous les dix paliers. Une solution vue avant d'avoir résolu l'énigme ne paie qu'une étoile d'expérience, aucun confetti. Ils se lisent dans le solde, comme les autres. Les nombres : [les barèmes](../reference/baremes.md#le-puits-du-sphinx).
- **Des trophées**, dans la page « Puits » de l'album : neuf pistes — Le Spéléologue (la profondeur), L'Orfèvre (les énigmes écrites à trois étoiles), Le Passeur (le Chemin), Le Géomètre (la Pose), Le Stratège (les duels), Le Limier (la Sonde), Le Logicien (la Preuve), Le Déchiffreur (la Lettre) et, depuis le 30 novembre 2026, L'Énigmiste (les devinettes trouvées sans en avoir vu la réponse) —, cinq exploits et deux coups du sort. Les exploits : « Du premier regard » (une énigme du plus haut niveau à trois étoiles, dès la première tentative), « Le Maître des clés » (une énigme résolue dans chaque genre), « Sans filet » (dix cordes d'affilée prises à la plus dure, chacune trouvée dans ses essais), « Le Livre refermé » (toutes les énigmes écrites, devinettes à part, trouvées sans avoir vu leur solution) et « Une strate de plus », qui revient à chaque strate où l'on entre passé le Magma — la descente sans fin le dit sur l'étagère. Les coups du sort, pour rire : « L'Entêté » (une énigme résolue après dix essais manqués) et « Le Chat du Sphinx » (dix langues au chat). La page de l'album se tait tant que le puits est scellé et qu'on n'y a rien fait. La carte d'un joueur a son cadran « Le puits ». Les seuils : [les récompenses](les-recompenses.md#les-pistes).
- **Une mission du jour**, depuis le 29 novembre 2026 : « Résous une corde du puits », une découverte parmi les autres, 15 confettis et 25 points d'expérience comme toutes les missions. Elle ne se tire que si le puits est ouvert pour le joueur à l'instant du tirage — jamais scellé ni en maintenance — ; fermé ensuite, le même jour, elle ne le retient pas. Détail : [les missions du jour](les-missions.md).
- **Une chance d'Éclat par jour**, tirée à la première corde du puits résolue — pas à chaque corde (le propriétaire : « une chance d'éclat pour une corde résolue c'est carrément trop — le quiz du jour est fait une seule fois par jour »).
- **Aucun avantage de jeu** : rien du puits ne passe dans une soirée, et rien des légendes du Sphinx de l'accueil n'y entre.
- **Un Divin**, depuis le 29 novembre 2026 : **Hadès**, le maître d'en bas. Comme tous les Divins, il ne dit pas comment il descend — son nom est son seul indice —, et sa règle ne quitte pas le serveur ; descendu, la fin de la partie l'annonce avec son récit, et il se porte comme les autres.
- **La profondeur se récompense à l'entrée des strates** (depuis le 30 novembre 2026, avant que le puits n'existe en production) : la corde la plus dure fait descendre de trois paliers, et tout ce qui se gagnait à la profondeur tombait en cinquante cordes, au palier 150, puis plus rien. Le Spéléologue s'ouvre à l'entrée du Calcaire, de la Nappe et du Magma (25, 100, 350) ; chaque strate, de la deuxième à la neuvième, a son fond de carte à son entrée ; Le Papyrus à celle de la Nappe (100), La Nuit du Sphinx et Dédale de l'Obsidienne (250), Le Minotaure de la huitième strate (500) ; La Margelle reste au palier 10, le premier cadeau du premier soir. Au-delà, Une strate de plus revient à chaque strate, et Les Profondeurs prennent un anneau de plus.
- **Dix fonds de carte**, depuis le 30 novembre 2026 (quatre dessinés en CSS la veille, les moins beaux de la collection ; le propriétaire : « des fonds de cartes supplémentaires et plus jolies […] en récompense pour le puits ») — on les choisit comme les autres fonds, dans la loge :
  - **un par strate, peints**, à gagner en descendant : La Margelle (palier 10, la margelle au crépuscule, le Sphinx au loin), La Grotte calcaire (25), La Descente (50, l'escalier taillé dans l'argile), La Nappe (100, le lac souterrain), Le Labyrinthe (150, de granite), L'Obsidienne (250, la caverne de verre noir), Le Magma (350, la rivière de lave), Sans fond (500, le puits sans fin, ses strates en anneaux) ;
  - **Les Profondeurs**, à la neuvième strate (650), la première qui n'a plus de nom : un fond dessiné de la profondeur même, ses dernières strates traversées en anneaux autour du fond, la sienne au pied de la carte — le seul qui change encore en descendant, sans fin ;
  - **Le Sanctuaire du Sphinx**, peint — la salle où il garde ses énigmes —, à qui referme son livre : l'exploit Le Livre refermé, toutes les énigmes écrites résolues sans avoir vu leur solution. La profondeur ne l'ouvre pas.

  Tant que le puits est scellé pour un joueur qui n'y a rien fait, aucune page ne les nomme ni ne les compte : le puits reste une surprise. Les paliers : [les barèmes](../reference/baremes.md#le-puits-du-sphinx).
- **Deux thèmes**, à gagner en descendant et jamais vendus — **Le Papyrus** (palier 100), le rouleau du scribe, clair, encre brune et lapis-lazuli ; **La Nuit du Sphinx** (palier 250), le bleu-noir et l'or de la scène du Sphinx, sombre, sous un ciel d'étoiles. On les porte comme les autres, dans la loge ; chacun vient avec son podium. Tant que le puits est scellé pour un joueur qui n'y a rien fait, aucune page ne les nomme ni ne les compte : le puits reste une surprise. Les paliers : [les barèmes](../reference/baremes.md#le-puits-du-sphinx).
- **Trois avatars légendaires**, à gagner en descendant : **Dédale**, l'inventeur du labyrinthe, au palier 250 ; **Œdipe**, celui qui a répondu au Sphinx, à cinquante énigmes écrites résolues de la plus belle façon (trois étoiles, sans avoir vu la solution) ; et, depuis le 30 novembre 2026, **Le Minotaure**, qui attend au cœur du labyrinthe, au palier 500. La fin de la partie qui l'ouvre le fête, on le porte d'un toucher. Une fois gagnés, ils sont à toi pour toujours, même si les seuils changent. Ils ont leur lieu dans l'album des avatars, « Au puits » ; tant que le puits est scellé pour un joueur qui n'y a rien fait, aucune page ne les nomme ni ne les compte. Les nombres : [les barèmes](../reference/baremes.md#le-puits-du-sphinx).
- **Une gerbe, Le sable** — sabliers, jarres, clés et rouleaux qui tombent —, à l'or du Spéléologue (palier 350), depuis le 30 novembre 2026 : la seule chose qu'une piste du puits ouvre. Comme ses fonds et ses thèmes, rien ne la nomme ni ne la compte tant que le puits est scellé pour un joueur qui n'y a rien fait.
- **Sur l'accueil**, le bouton dit où l'on en est : « Palier 3 · trois cordes », ou « Énigme en cours » quand une énigme attend.

Ce que le propriétaire verra ensuite : les nombres — [les barèmes](../reference/baremes.md#le-puits-du-sphinx) —, les routes — [l'API](../reference/api-http.md) — et les tables — [la base](../reference/base-de-donnees.md).
