# Le puits revu : les retours de la production, et le plan

Le 5 décembre 2026, quatre jours après l'ouverture du puits en production, le
propriétaire demande d'en revoir la conception, avec les retours de joueurs qui
ont trouvé des jeux « infaisables ». Ce fichier garde ce qui a été vérifié, ce
qu'il a décidé, et le plan en sept phases. Aucune solution d'énigme n'y est
écrite (le secret du Sphinx, règle `puits.md`).

## Ce que les joueurs ont dit

- « Le jeu des pierres dans le puits (celui qui en a un nombre impair à la fin) :
  le seul moyen de gagner en commençant, c'est que l'adversaire fasse une
  erreur, et je crois bien que le PC est programmé pour ne pas en faire. »
- « Le problème de la tablette empoisonnée, je crois que c'est la même. »
- « J'ai pas compris comment fonctionnaient les gemmes, un exemple concret
  pourrait aider. »
- « Pareil pour les stèles, impossible à gagner. »
- « Les astres du plafond, j'ai réussi mais il bugue : "trop de coups pour une
  seule énigme, recommence-la". Et lorsque je relance et je résous de nouveau,
  je retombe sur le même message. »

## Ce qui a été vérifié

- **Les astres : un vrai bug, reproduit sur un serveur jetable.** La borne des
  gestes (600) comptait toute la partie, « Annuler » et « Du début » compris :
  arrivée à la borne, une partie refusait pour toujours le coup suivant, résolue
  ou recommencée. Tous les genres à nombreux touchers y étaient exposés.
  **Corrigé le 5 décembre 2026** (la phase 0, plus bas).
- **Les cailloux, la tablette, les dalles : gagnables, mais injustes.** Qui
  commence peut toujours gagner (le programme le vérifie), mais le Sphinx joue
  parfaitement : une seule erreur perd la partie, sans indice, sans « Annuler »,
  sans savoir quel coup était le mauvais. Ce qu'un joueur qui joue au hasard
  gagne, sur les duels écrits :

  | Duel | Niveaux affichés | Parties gagnées au hasard |
  |---|---|---|
  | Les cailloux (7, 11, 15) | 2, 3, 4 | 13 %, 6 %, 2 % |
  | Les dalles (6, 10, 14) | 2, 3, 4 | 20 %, 5 %, 1,7 % |
  | La tablette (les quatre) | 1, 3, 4, 5 | 5 %, 1,6 %, 0,3 %, 0,3 % |

  « La petite tablette » est affichée niveau 1 et se perd dix-neuf fois sur vingt.
- **Les rayons (les « gemmes ») : une règle sans exemple.** Trois comportements
  du rayon dits en une phrase, aucun exemple joué.
- **Les niveaux ne durcissent pas partout** : les trois cailloux écrits se
  gagnent par la même idée, les trois dalles aussi, et une grille du jour et de
  la nuit ne fait que grandir.
- **Le catalogue** : 35 genres, 429 devinettes et 72 autres énigmes écrites ;
  13 genres n'ont aucune énigme écrite (le Sphinx les invente toutes).

## Ce que le propriétaire a décidé

1. **Trois cordes à thème** : une « à deviner », une « à déduire », une « à
   manœuvrer ». « À deviner » ne contient que de vraies énigmes en mots, où l'on
   tape la réponse : les 429 devinettes (énigmes anciennes, devinettes des
   veillées, énigmes en vers, devinettes du monde, charades).
   - À déduire (17 genres) : les menteurs, les sorites, qui fait quoi, les
     cadenas, la balance, le code, les sarcophages, les rayons, les pièges, les
     messages chiffrés, les sommes codées, le jour et la nuit, les dessins
     cachés, les carrés magiques, l'échiquier, les dominos, le fil d'Ariane.
   - À manœuvrer (17 genres) : les traversées, les cruches, les sabliers, les
     lampes, les grenouilles, les pièces qui glissent, les blocs, le labyrinthe,
     le scarabée, les jarres, le compte est bon, les gardiens, les cailloux, les
     dalles, la tablette, les allumettes, d'un seul trait.
   - Le risque (un, deux, trois paliers) tourne entre les trois à chaque palier :
     sinon la devinette serait toujours la sortie facile.
2. **« Fini » inclut une énigme apprise** : résolue après la langue au chat,
   elle compte pour finir un genre et pour la collection, sous une marque moins
   belle. Trois états : trouvée (une à trois étoiles), apprise, à retenter.
3. **Le Sphinx se trompe aux petits niveaux** des duels, jamais au plus haut.
4. **Une devinette, un palier**, à l'atelier comme en corde (« c'est l'essence
   du Sphinx », « c'est mérité si on trouve »). Un original résolu à l'atelier
   fait descendre d'un palier, une seule fois ; une invention n'y fait jamais
   descendre. Confirmé le même jour (« D'accord ») : seule une énigme trouvée
   sans en avoir vu la réponse fait descendre ; la mission du jour « Résous
   une corde » continue d'exiger une vraie corde ; les originaux déjà résolus à
   l'atelier sont crédités rétroactivement d'un palier chacun.
5. **Le verrou des inventions se fait genre par genre** : le Sphinx n'invente
   dans un genre qu'une fois ses originaux finis.
6. **Le Livre complet** (« D'accord ») : trois originaux figés pour chacun des
   treize genres qui n'en ont aucun — trente-neuf de plus, qui paient comme les
   soixante-douze d'aujourd'hui.
7. **Le verrou et les cordes** (« je valide ta recommandation », le soir du
   5 décembre) : sur les trois cordes, **les originaux d'abord** — une énigme
   écrite de la sorte au niveau de la corde tant qu'il en reste une au joueur,
   une invention ensuite, dans tout genre : les verrouiller genre par genre
   aurait tari le plus haut niveau, où cinq genres seulement ont une énigme
   écrite (dix-huit au niveau 4) — ; **la quatrième corde parmi les genres
   finis seulement**, absente tant qu'aucun ne l'est.
8. **Les duels** (« je prends aussi ta recommandation », après la tablée) : une
   défaite se dit d'un mot (« Perdu : »), et un duel gagné par un coup soufflé
   propose « Tu veux savoir pourquoi ? » — sa stratégie en mots, la note d'une
   énigme écrite figée là.

## Le plan

0. **Le correctif des astres** — fait le 5 décembre 2026 : la borne ne compte
   que l'essai en cours (1 500 gestes), « Du début » repart vraiment, une énigme
   résolue ne se refuse jamais pour sa longueur, le téléphone prévient à cent
   gestes et refuse le geste de trop avant le serveur ; les parties bloquées se
   finissent d'où elles en étaient.
1. **Des duels jouables, et des exemples.**
   - Les duels — faits le 5 décembre 2026 (« applique tes recommandations ») :
     le Sphinx se trompe aux petits niveaux (six fois sur dix au niveau 1, quatre
     au 2, une sur quatre au 3, une sur dix au 4, jamais au 5), une défaite dit à
     quel coup elle a tourné, et « Un indice » souffle un coup qui gagne. Un
     joueur au hasard gagne désormais 43 % des parties de « La petite tablette »
     (5 % avant), 27 % des « Onze cailloux » (6 %), 10 % de « La grande
     tablette » (0,3 %). Une partie garde les règles de son départ
     (`REGLES_DU_PUITS`, dans sa corde).
   - **Écarté : réétiqueter les niveaux des duels écrits.** Abaisser un niveau
     reprendrait de l'expérience à qui l'a résolu ; les chances d'erreur font le
     même travail sans rien reprendre.
   - « Montre-moi » — fait pour les rayons le 5 décembre 2026 : une chambre aux
     joyaux visibles, cinq scènes, le trajet du rayon tracé ; proposé à la
     première énigme du genre, puis à « Relire ». Il montre la règle, jamais
     une solution : les autres genres se décident un par un, là où la règle ne
     se comprend pas (les pouces et les langues au chat du QG le diront).
2. **Le Livre complet** — sa première moitié faite le 5 décembre 2026
   (« D'accord ») : chacun des treize genres sans énigme écrite en garde trois,
   aux niveaux 1, 2 et 3 — ceux des douze premiers paliers, et la plus douce
   d'un genre ne sera pas une invention verrouillée derrière des originaux plus
   durs — : cent onze au Livre. Dix genres : choisies parmi ce que le tirage
   invente (la médiane de soixante graines), puis écrites en dur ; les
   dessins : trois faits à la main ; les pièges et les rayons : un nom et des
   mesures. Le serveur ne tend plus de graine dont le tirage refait une énigme
   du Livre (une sur trois mille refaisait une salle du scarabée). **Reste** : des originaux à « idée neuve » plutôt qu'une
   taille de plus, et le remplacement de ceux qui se gagnent par la même idée
   (les trois cailloux, les trois dalles) — à écrire à la main, un genre à la
   fois.
3. **Les cordes à thème** — faites le 5 décembre 2026 : une à deviner, une à
   déduire, une à manœuvrer à chaque palier, le risque tournant entre les
   trois, chaque genre la même chance dans sa sorte. La sorte ne s'écrit pas
   encore sur la corde (la margelle tient à 7 px) : elle se dit à l'oreille, et
   le Sphinx l'annonce à sa présentation — à maquetter si elle doit se voir.
4. **L'atelier refondu** — fait le 5 décembre 2026 (« D'accord » aux trois
   points) : une énigme écrite y fait descendre d'un palier la première fois
   qu'on la trouve — trouvée dans ses essais, jamais rejouée ni apprise, jamais
   une invention — ; ce palier ne fait ni la mission du jour, ni l'Éclat, ni
   Sans filet, et ne passe la porte d'aucun Divin ; les énigmes trouvées avant
   ce jour ont rendu le leur, une fois, et le Sphinx le dit. L'atelier s'ouvre
   en deux parties, « Le Livre » puis « Mes inventions », et une énigme écrite y
   a trois états : trouvée, apprise, à retenter. Le verrou des inventions
   (« visibles, verrouillées avec leur compte ») attend la phase 5.
5. **Le verrou des inventions** par genre — sa moitié décidée faite le
   5 décembre 2026, **à l'atelier** : un genre n'y invente qu'une fois toutes
   ses énigmes écrites résolues, trouvées ou apprises (de deux à huit par
   genre) ; fermé, il reste visible avec ce qu'il lui reste (« 1 sur 3 au
   Livre · à finir d'abord ») et son toucher mène à ses énigmes du Livre ; le
   serveur tient le même verrou ; la dernière énigme d'un genre résolue, le
   Sphinx l'annonce. **Les cordes, faites le même soir** (« je valide ta
   recommandation ») : les trois cordes tendent les originaux d'abord — une
   énigme écrite de la sorte à ce niveau tant qu'il en reste une au joueur,
   une invention ensuite — ; la quatrième n'invente que dans un genre fini, et
   n'existe pas tant qu'aucun ne l'est.
6. **Des inventions à variantes de règle**, genre par genre, à la place des
   niveaux qui ne font que grandir — **la proposition est écrite, à valider
   avant de coder** : `phase-6.md`, à côté de ce fichier (l'état des lieux des
   34 genres, le principe, les variantes en trois vagues, six points à
   trancher). **Réorientée le 6 décembre 2026**, à sa demande d'un avis franc
   (« je veux vraiment avoir quelque chose qui change, et devoir avoir
   plusieurs règles combinées intelligemment ») : des règles qui se combinent
   ne se tirent pas, elles s'écrivent — une suite de salles au Livre, sur un
   seul genre d'abord. **L'essai des gardiens**, à valider en jouant avant de
   coder : `retours/2026-12-06/essai-gardiens/`. Sa première maquette (la clé
   et le veilleur, tout affiché) a été jugée le jour même « trop prévisible » ;
   la deuxième cache ce que les gardiens voient et en fait réagir un au joueur
   (le rondier, la girouette, le curieux), d'après ce que font les jeux du
   genre. **Codée le 6 décembre 2026** (« c'est plus sympa », « applique tes
   recommandations et code ») : six salles « dans le noir » au Livre, à réussir
   d'une traite — la décision « Les gardiens dans le noir ». Les autres genres
   attendent ce que les joueurs en diront.

Deux garde-fous pour toutes les phases : une partie en route se juge aux règles
de son départ, et rien n'est repris à personne (profondeur, étoiles, or). Une
tablée après les phases 1 et 4 — jouée le soir du 5 décembre 2026, sur de plus
petits modèles : `retours/2026-12-05/tablee-du-puits/synthese.md`.

## Ce qui reste à trancher

- Les charades restent-elles dans la corde « à deviner » ?
- Trois genres à cheval : le compte est bon, les allumettes, les lampes.
- **La phase 6** : l'essai des gardiens est codé
  (`retours/2026-12-06/essai-gardiens/README.md`). Reste à dire s'il s'étend :
  quel genre ensuite, par la même méthode — une ou deux règles neuves, une
  suite de salles écrites pour elles, une maquette jouée avant de coder. Les
  six points de `phase-6.md` (des variantes tirées) sont écartés avec elle.
- **Les essais à l'atelier** : une énigme à essais (une devinette en a trois)
  n'y fait descendre que trouvée dans ses essais, comme en corde — sans quoi
  accuser chaque suspect des menteurs l'un après l'autre serait un palier
  gratuit. Pour les devinettes seules, où l'on ne peut pas tout essayer, la
  règle pourrait se lever : à dire.
- Les étoiles perdues d'une énigme apprise ou figée se rachètent-elles sur une
  « jumelle » inventée du même genre ?

## Vu en chemin, hors du plan

Deux défauts d'écran que le rendu a montrés en photographiant les nouvelles
fiches, et qui existaient avant elles (les énigmes inventées des mêmes mesures
les ont) :

- un dessin caché de huit cases de côté (les inventions des niveaux 4 et 5)
  fait défiler la salle en 360 × 640 — 8 px avec une seule rangée de nombres
  au-dessus, davantage avec deux ;
- une salle des pièges de huit rangées défile de 10 px quand son titre passe
  sur deux lignes dans l'en-tête, à côté de « 3 essais pour descendre » — ce
  qui arrive aux titres longs des salles inventées.

Les fiches du Livre les évitent (sept cases au plus, des titres courts).

Un troisième, que les cordes à thème rendent plus fréquent — une devinette
tient désormais une corde à chaque palier : **onze titres de devinettes sur
429 prennent quatre lignes sur une corde**, qui n'en montre que trois (ils s'y
lisent coupés d'un « … »). Mesuré sur la vraie margelle en 360 × 640, en
posant chacun des 540 titres écrits sur une corde ; les 111 autres énigmes
tiennent toutes. Ce sont : « Il vole en oiseau et chante en crapaud », « Deux
qui fuient, deux qui poursuivent », « Trois demoiselles dans une assiette »,
« Vingt marmites, vingt couvercles », « Un chanteur de mai, son propre
Homère », « Un gros animal qu'on avale sans peine », « Une embuscade aux
filets légers », « Plus élevé qu'aucun, j'obéis à chacun », « Ma baguette
rassemble vivants et morts », « Une langue qui ne parle qu'en mouvement »,
« Mère de milliers d'enfants écrasés ». `rendu-puits.ts` le dit quand son pire
cas tombe sur l'une d'elles (« coupé sur une corde »), une fois sur quelques
exécutions. À raccourcir par le rangement des devinettes
(`puits-devinettes.ts`, une décision de relecture par titre), pas à la main
dans la réserve, qu'un rangement referait.
