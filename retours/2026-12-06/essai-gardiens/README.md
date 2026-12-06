# Les gardiens : l'essai

Le 6 décembre 2026. Des règles, des salles et deux maquettes à jouer, jugées par
le propriétaire avant la moindre ligne de code du puits. **La seconde est
codée depuis le même jour** (« applique tes recommandations et code ») : six
salles « dans le noir » au Livre, à la suite des trois veilles — ce qui a été
fait et tranché est dit en bas, « Codé le 6 décembre », et la décision est au
registre (`docs/architecture/decisions.md`, « Les gardiens dans le noir »).

- `maquette.html` — la première : la clé et le veilleur. **Jugée le jour même :
  « tout est trop prévisible ».**
- `maquette-2.html` — la deuxième, faite après avoir regardé comment les jeux du
  genre s'y prennent : on ne voit plus ce que les gardiens voient, et l'un d'eux
  réagit au joueur. **Jugée le même jour : « c'est plus sympa », « c'est plus
  de la stratégie », « le curieux se comprend »** — avec deux retouches, faites
  (plus bas : « Ce qu'il en a dit »).

## D'où il vient

La phase 6 du plan (`retours/2026-12-05/le-puits-revu/phase-6.md`) proposait des
variantes de règle pour les inventions, genre par genre. Le propriétaire a
demandé un avis franc : « Je veux vraiment avoir quelque chose qui change, et
devoir avoir plusieurs règles combinées intelligemment. » La réponse donnée :
des règles qui se combinent ne se tirent pas, elles s'écrivent — une suite de
salles au Livre, sur **un seul genre** d'abord, à juger en jouant.

## Le verdict sur la première maquette

« Tout est trop prévisible. Il faudrait qu'on ne voie pas la détection des
gardiens, qu'ils aient des patterns plus compliqués. »

Il a raison, et la cause est dans ce que la salle montre : les rondes en
pointillés, les cases regardées en rouge, des cycles de quatre à huit pas. Tout
est sous les yeux ; il ne reste qu'un calcul de minutage. La clé et le veilleur
allongeaient ce calcul sans le changer.

## Ce que font les jeux du genre

Regardé le 6 décembre 2026 : les puzzles d'infiltration au tour par tour
(Hitman GO, Lara Croft GO, Deus Ex GO), Invisible, Inc., et ce que leurs auteurs
et la critique en disent. Les pages n'ont pas pu être ouvertes depuis cette
session (le réseau ne les laisse pas passer) : ce qui suit vient des résumés
de recherche et de la connaissance de ces jeux, à recouper avant de le citer
ailleurs.

1. **Ils ne dessinent pas ce que le garde voit : ils montrent où il regarde.**
   Dans Hitman GO, chaque garde a une règle simple, lisible à son costume et à
   son orientation — celui qui ne bouge pas et regarde droit devant, celui qui
   fait des allers-retours, celui qui pivote d'un demi-tour à chaque tour, le
   chien qui te flaire à deux cases, le tireur qui voit toute sa ligne (et qu'un
   autre garde peut masquer). Le joueur déduit ; rien n'est peint au sol.
2. **Ils ne rallongent pas les rondes : leurs gardes réagissent.** Dans Deus Ex
   GO, un garde qui t'aperçoit fonce vers toi, et retourne à son poste quand tu
   sors de sa ligne — on l'attire loin pour passer. Dans Lara Croft GO, on
   attire une salamandre jusque sous une scie. Dans Hitman GO, un caillou lancé
   déplace les gardes. Être vu n'est plus une faute : c'est un outil. La
   difficulté vient de ce qu'on leur fait faire, pas de ce qu'on mémorise.
3. **Plus de règles ne fait pas plus d'intérêt.** Le reproche d'une critique de
   Hitman GO, traduit : ses nouveaux gardes rendent les puzzles « plus
   compliqués, pas plus intéressants ». Une ronde plus longue, c'est plus
   d'attente ; un garde qui réagit, c'est une idée de plus.
4. **Ce qu'on cache doit rester juste.** Le concepteur de Mark of the Ninja
   demande que la logique du jeu soit transparente, pour ne pas tâtonner, et que
   l'échec coûte peu. Les jeux de tactique (Shadow Tactics, Desperados III) ne
   montrent le cône de vision qu'à la demande. D'où, ici : le rouge ne paraît
   qu'**après** avoir été pris — ce qui t'a vu, jamais ce qui te verrait —, et
   chaque gardien s'explique en images, hors de la salle.

Sources : la fiche de Hitman GO chez
[Giant Bomb](https://www.giantbomb.com/wd/3030-46020), sa critique chez
[Game Informer](https://www.gameinformer.com/games/hitman_go/b/ios/archive/2016/02/23/hitman-go-review-game-informer.aspx)
et [PC Gamer](https://www.pcgamer.com/hitman-go-definitive-edition-review) ;
Deus Ex GO ([Wikipédia](https://en.wikipedia.org/wiki/Deus_Ex_Go),
[Android Central](https://www.androidcentral.com/beginners-guide-how-play-deus-ex-go)) ;
Lara Croft GO ([Wikipédia](https://en.wikipedia.org/wiki/Lara_Croft_Go),
[Pocket Gamer](https://www.pocketgamer.com/articles/067192/lara-croft-go-one-of-the-best-puzzle-games-this-year/)) ;
les règles de Mark of the Ninja
([PC Gamer](https://pcgamer.com/stealth-game-design-mark-of-the-ninja),
[Game Developer](https://gamedeveloper.com/design/-i-mark-of-the-ninja-i-s-five-stealth-design-rules)) ;
Invisible, Inc.
([Game Developer](https://www.gamedeveloper.com/design/lesson-the-problems-of-modern-stealth-design-and-how-invisible-inc-solves-them)) ;
le cône à la demande de Shadow Tactics
([Game Developer](https://gamedeveloper.com/design/game-design-deep-dive-dynamic-detection-in-i-shadow-tactics-i-)) ;
« subir ou agir » en infiltration
([Game Developer](https://www.gamedeveloper.com/design/reactive-vs-active-stealth-in-game-design)).

## La deuxième maquette

### Ce qu'on voit

Plus de rondes au sol, plus de cases rouges. Chaque gardien est dessiné vu de
dessus, **son nez tourné vers où il regarde** : c'est tout ce qu'on sait de lui.
Un « ! » paraît sur le curieux quand il a vu quelque chose.

**« Qui sont-ils ? »** — l'explication en images, toujours à portée : la
légende sous la salle, un gardien qu'on touche, un bouton sur la liste. Une
fiche par gardien de la salle, chacun **montré en train de faire ce qu'il
fait** dans une petite salle fabriquée pour lui, en boucle : le rondier et la
case devant lui, la girouette et sa rangée qui tourne, le curieux qui voit,
vient, regarde et rentre, et « l'un cache l'autre ». C'est le seul endroit où
se voient le rouge (pris) et le mauve (le curieux vient voir). Ses images
sortent de la règle même, pas d'un dessin à part ; la partie attend où elle en
est.

### Trois gardiens, une règle chacun

De près — la case juste devant lui —, **tout gardien attrape**. Ils diffèrent
par ce qu'ils font et par ce qu'ils voient au loin.

| | Ce qu'il fait | Ce qu'il voit au loin |
|---|---|---|
| **Le rondier** | Sa ronde, toujours la même — une boucle, une ligne ou un coude, de quatre à douze pas, qu'on ne voit plus | Rien |
| **La girouette** | Ne bouge pas : un quart de tour à chaque tour, vers sa droite | Toute sa rangée : **pris** |
| **Le curieux** | Garde son poste, tant que rien ne l'intrigue | Toute sa rangée : **il vient voir** là où il t'a vu, y regarde un tour, puis rentre |

Deux règles pour tous : un pilier arrête un regard, et **un gardien ne voit pas
à travers un autre**. La clé de la première maquette reste (l'escalier scellé).

Un tour : toi d'abord ; puis chaque gardien bouge selon ce qu'il savait ; puis
chacun regarde. Tout est déterminé — pas un tirage —, et la partie se rejoue de
la liste de ses gestes comme aujourd'hui.

Ce que le curieux change : il est le seul qui **réagit**. Se montrer devient un
geste — l'attirer hors de son poste, le faire passer devant la girouette pour
qu'il la masque, lui faire quitter la clé. Et ce qu'il fera ne se lit pas d'une
ronde : il faut le prévoir.

### Être pris

Le plateau se fige sur ce qui a vu le joueur, en rouge, et le Sphinx dit qui et
comment ; puis **on repart de l'entrée**. La maquette proposait d'abord
« Reprendre ce pas » (revenir juste avant) : retiré à sa demande — « je veux
que les gens y arrivent d'un coup ». Les étoiles restent celles d'un chemin du
puits : les pas de la fois réussie, contre le plus court. Observer, c'est
attendre et regarder, puis repartir du début.

### Les six salles

Aucune solution ici ni dans la maquette (le secret du Sphinx) : seulement ce que
chacune apprend.

| | La salle | Niveau | Ce qu'elle apprend |
|---|---|---|---|
| 1 | Dans le noir | 2 | Deux rondiers dont on ne voit plus les rondes : observer avant d'y aller |
| 2 | La girouette | 3 | La girouette, et un rondier au long cours : lire où elle regardera |
| 3 | Le curieux | 3 | Le curieux, seul : se montrer n'est pas toujours une faute |
| 4 | La clé sous son nez | 4 | Le curieux garde la clé, un rondier à côté |
| 5 | L'un cache l'autre | 4 | La girouette et le curieux : un gardien ne voit pas à travers un autre |
| 6 | Le grand jeu | 5 | Les trois, et la clé |

### Comment elles ont été choisies

Comme pour la première : des centaines de milliers de salles tirées par
consigne, résolues par un solveur, triées sur ce qui se mesure. Le solveur lit
la règle dans la page même de la maquette — une seule source.

- **Une seule plus courte façon** dans chacune des six.
- **Se montrer est nécessaire** dans les salles 3 à 6 : si être vu du curieux
  valait d'être pris, elles n'auraient pas de solution. Dans la 3 et la 4, un
  curieux qui ne bougerait pas les rendrait impossibles : il faut le faire
  sortir de son poste.
- **L'écran est nécessaire** dans les salles 4 et 5 : si les gardiens voyaient
  à travers les autres, elles n'auraient pas de solution.
- **Dans la dernière, chaque règle pèse** : la girouette, le rondier et la clé
  y allongent chacun le chemin de huit pas au moins, on n'y passe pas sans se
  montrer, et le plus court se sert d'un écran.
- **Pas d'attente en chaîne** : jamais deux attentes de suite sur le plus court
  chemin.

Ces critères disent qu'une salle exige bien l'idée qu'elle doit apprendre. Ils
ne disent pas qu'elle est **agréable** : seule une partie le dit.

Jouée au navigateur en 360 × 640 : les six salles se gagnent à trois étoiles
par le chemin du solveur, « au mieux » dit ce que le solveur dit, être pris fige
le plateau puis renvoie à l'entrée, l'explication s'ouvre des trois endroits,
s'anime et rend la partie où elle en était, rien ne déborde, aucune erreur de
page. Les scripts de recherche sont restés hors du dépôt : ils calculent les
solutions.

## Ce qu'il en a dit

Le 6 décembre 2026, après avoir joué la dernière salle :

- « C'est plus sympa. » « C'est plus de la stratégie. »
- « Le curieux se comprend. »
- « Il faudrait juste une explication disponible sur les différents types, que
  ce soit visuel. » — **fait** : « Qui sont-ils ? » (plus haut).
- « Il faut enlever "reprendre ce pas", je veux que les gens y arrivent d'un
  coup. » — **fait** : pris, on repart de l'entrée.

## Ce qui reste à dire

Trois points étaient ouverts — l'étoile d'une prise, le rouge des trois veilles,
coder ou non : ils sont tranchés plus bas (« Codé le 6 décembre »). Il reste :

1. **Les rondes cachées** : en regarder une de douze pas avant de jouer, est-ce
   du jeu ou de l'attente ? À lire dans les pouces et les langues au chat du QG.
2. **Quel genre ensuite**, par la même méthode — ou d'abord voir ce que les
   joueurs disent de celui-ci ?

## Ce que coder demandait

Écrit avant de coder, et tenu depuis (« Codé le 6 décembre », plus bas). Plus
que la première maquette, parce que le curieux a une mémoire.

- **La règle** (`shared/puits/moules/gardiens.ts`) : trois sortes de gardiens
  sur la fiche ; l'état porte, par curieux, sa case, son regard, ce qu'il fait
  et où il va ; le solveur le retient avec la case, le tour et la clé (les
  salles de la maquette se résolvent en quelques dizaines de millisecondes).
  Une fiche sans rien de neuf se joue **exactement** comme aujourd'hui : les
  trois énigmes écrites, les inventions et les parties en route ne changent
  pas.
- **Le plateau** (`plateaux/Gardiens.tsx`, `puits.css`) : le regard dessiné sur
  chaque gardien à la place du rouge, le « ! », et leurs mots pour le lecteur
  d'écran. Pris, le plateau reste figé sur ce qui a vu le joueur avant de
  repartir — la règle du rejeu ne change pas : une défaite fait déjà repartir
  l'énigme.
- **« Qui sont-ils ? »** : c'est le « Montre-moi » du genre (`EXEMPLES`,
  `client/src/views/puits/exemples/`), une scène par gardien, proposé à la
  première salle qui le montre puis à la demande. Ses scènes peuvent ici sortir
  de la règle même : elle est à livre ouvert, dans `shared/`.
- **Les fiches, les épreuves, la doc** : comme prévu pour la première — et ce
  que six énigmes écrites de plus déplacent reste vrai (elles paient comme le
  Livre, les inventions des gardiens se referment à qui avait fini le genre,
  les cordes des niveaux 4 et 5 en tendent, Le Livre refermé en demande six de
  plus à qui ne le tient pas).
- **Les inventions gardent la règle d'aujourd'hui** : le Sphinx n'invente ni
  girouette ni curieux.

## Codé le 6 décembre

« Applique tes recommandations et code. » Les trois points qui restaient,
tranchés ainsi :

1. **Être pris coûte la troisième étoile**, dans les six salles du noir
   seulement (`Fiche.dUneTraite`). C'est ce que « y arriver d'un coup » demande :
   le rouge ne paraît qu'après une prise, et gratuite, se faire prendre exprès
   devenait la façon d'éclairer la salle. Observer reste gratuit — attendre,
   puis « Du début », n'est pas une prise —, et la salle rejouée sans faute
   gagne ses trois étoiles. Le Sphinx le dit à la première prise.
2. **Les trois veilles gardent leur rouge et leurs pointillés.** On y apprend
   la règle en la voyant, puis la lumière s'éteint ; les passer dans le noir les
   aurait durcies au même niveau, pour des joueurs qui les ont déjà faites.
3. **Les six salles sont au Livre**, avec « Qui sont-ils ? » : dans
   l'application, c'est « Montre-moi » — chaque gardien présenté la première
   fois qu'une salle le montre, « Relire » pour y revenir, et un gardien touché
   fait redire sa règle au Sphinx.

Ce qui diffère de la maquette : pris, le plateau reste figé un instant sur ce
qui a vu, puis l'énigme repart d'elle-même (le mécanisme de toute défaite du
puits), sans bouton ; « Annuler » reprend un pas, comme dans tout chemin, mais
jamais une prise. La règle de l'application a été comparée à celle de la
maquette sur les six salles : même plus court chemin, mêmes positions pas à
pas.

## La première maquette, pour mémoire

Deux règles ajoutées à celle du Livre, tout restant affiché (rondes en
pointillés, cases regardées en rouge) :

- **La clé** : l'escalier est scellé tant qu'on n'est pas passé sur la case de
  la clé — un aller, un détour, un retour.
- **Le veilleur** : un gardien qui voit toute sa rangée devant lui, jusqu'à un
  pilier ou au mur.

Six salles (La clé d'Anubis, La clé sous la ronde, L'œil du veilleur, Dans son
dos, La clé dans la niche, La dernière veille), choisies par le même solveur :
la règle neuve devait y allonger le chemin, une seule plus courte façon ou
presque. Elles tenaient leurs mesures ; elles restaient un minutage à lire —
d'où le verdict.
