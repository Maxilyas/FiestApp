---
paths:
  - "shared/puits/**"
  - "server/src/core/puits.ts"
  - "server/src/core/secretsDuPuits/**"
  - "server/src/{puits,puitsDuQg}.ts"
  - "shared/qgPuits.ts"
  - "client/src/views/PuitsApp.tsx"
  - "client/src/views/puits/**"
  - "client/src/puits.ts"
  - "server/test/puits-*.test.ts"
  - "server/scripts/rendu-puits.ts"
  - "server/scripts/puits-moules.ts"
  - "server/scripts/puits-devinettes.ts"
  - "server/content/puits/**"
---

# Le puits du Sphinx

Un mode solo d'énigmes qu'on **joue** : à chaque palier, trois cordes — une à
deviner, une à déduire, une à manœuvrer, de la plus sage à la plus dure —, une
énigme facile fait descendre d'un palier, une dure de trois. Résolue : une à trois étoiles,
contre la meilleure façon possible que le programme connaît ; « langue au chat » :
elle s'ensable, la solution se rejoue sous les yeux — rien d'autre ne l'ensable :
on cherche autant qu'on veut (plus bas). L'atelier tient toutes les
énigmes écrites — chacune y fait descendre d'un palier la première fois qu'on la
trouve (le 5 décembre 2026, plus bas) —, puis les inventions, qui n'y font pas
descendre et ne s'ouvrent, genre par genre, qu'une fois son Livre fini. Une énigme est une **fiche** (des données), un
**moule** une façon de jouer (règle pure), un **socle** ce que des moules
partagent. Une partie n'est que la liste de ses gestes : le téléphone joue sans
attendre, le serveur rejoue depuis le départ et lui seul dit la partie gagnée, ses
étoiles et sa chute (invariant 1). Une quatrième corde, « Le Sphinx en invente
une », est une énigme tirée qui fait descendre comme les autres — d'un genre
dont on a fini le Livre, et absente tant qu'on n'en a fini aucun ; plusieurs
énigmes attendent en route (huit au plus), chacune avec ses coups. **Il paie
depuis le 29 novembre 2026** (`shared/puits/gains.ts`, le barème arrêté avec le
propriétaire, `docs/reference/baremes.md`) : une ligne d'expérience à part,
`#puits`, des confettis relus au solde, dix pistes de trophées, cinq
exploits et deux coups du sort (le 30 novembre 2026 : L'Énigmiste et cinq de
plus, plus bas ; le 1er décembre, Le Virtuose — le plus haut niveau à trois
étoiles, `ComptesDuPuits.cinq` relu de ses écrites, `tireesAuCinq` compté à chaque
fin et relu au réveil), un Éclat par jour — et aucun avantage de jeu (invariant 8). Une
énigme écrite paie une fois, à sa meilleure note ; la profondeur paie sans fin.
Un Divin y descend depuis le même jour, jugé au serveur seul (invariant 21 ; plus bas). La maquette validée et les sources de chaque
énigme : `retours/2026-11-28/le-puits/` (`README.md`, `sources.md`) ; la décision :
« Le puits du Sphinx » (`docs/architecture/decisions.md`) ; ce que le joueur voit :
`docs/produit/le-puits.md`. **Une refonte est en cours** depuis les premiers retours
de la production (le 5 décembre 2026 : trois cordes à thème, les originaux avant
les inventions, l'atelier qui fait descendre) : ce que le propriétaire a décidé et
le plan par phases, `retours/2026-12-05/le-puits-revu/plan.md`. **Le secret du Sphinx** : le propriétaire joue aussi —
ni un compte rendu, ni la doc, ni un commit, ni une photo ne disent la solution
d'une énigme (la suite des coups, ou un nombre de coups présenté comme la réponse) ;
on nomme les énigmes et leurs sources, pas plus. **Le droit d'auteur** : le domaine
public est repris, un texte protégé se raconte avec nos mots — la mécanique seule.

## Les fichiers

- `shared/puits/ouverture.ts` — sans rien importer, pour que l'accueil, la page servie et le serveur la lisent sans faire venir une énigme : les deux portes. `PUITS_EN_PRODUCTION` (vrai depuis le 1er décembre 2026 : il naît scellé en production aussi, et le premier qui y tient ses douze maîtres le descelle — Ben les tenait, et rien ne s'était passé tant qu'il était faux : ni rangée, ni route), `puitsIci` (partout ; faux seulement si le drapeau retombe, en production en ligne — `demarrer({ puits: false })` simule un serveur sans puits), `MAITRES_POUR_LE_PUITS` (douze, pour tous)
- `shared/puits/socle.ts` — la fiche (`Fiche`), le moule (`Moule`), les six socles, le hasard d'une graine (`alea`, `hasardDuCoup`), la résolution (`plusCourt`, `plusCourtDepuis`, `verifier`), le rejeu (`rejouer`, `Geste`, `peutAnnuler`), la liste tassée et ses rangs (`tasser`, `Report`, `compteDe`, `depuisLeRang`, `jusquAuRang`), le pas soufflé (`indiceDe`, `peutSouffler`, et la borne d'une pose qui cherche ses façons de finir : `Visites`, `visiter`, `VISITES_POUR_UN_INDICE`), et ce qui se compte (`etoilesDe`, `chuteDe`, `niveauDuPalier`, `niveauxDuPalier`, `NIVEAUX_DES_CORDES`, `PALIERS_DU_PREMIER_SOUFFLE`, `PALIER_DES_CHANCES_DU_FOND`, `PALIER_DU_CINQ_GARANTI`, `PALIERS_PAR_NIVEAU`, `METRES_PAR_PALIER`). Tout y est pur
- `shared/puits/catalogue.ts` — les énigmes à livre ouvert : `MOULES_OUVERTS`, `FICHES_OUVERTES`, la `Corde` (le nom d'une fiche écrite, ou la graine d'une énigme tirée — et les règles de son départ, `regles`, `REGLES_DU_PUITS`) et `ficheOuverte`, qui rend la fiche sous ces règles. Les moules à secret n'y sont pas : ils vivront au serveur seul
- `shared/puits/moules/` — un fichier par moule, sa règle, ses fiches et son tirage ; vingt-trois le 1er décembre 2026, et **tous tirent** : douze chemins (`traversee`, `cruches`, `lampes`, `sabliers`, `grenouilles`, `glisser`, `blocs`, `minotaure`, `scarabee`, `jarres`, `compte`, `gardiens`), huit poses (`echiquier`, `damier`, `carre`, `trait`, `allumettes`, `dessins`, `astres`, `ariane`), trois duels (`dalles`, `cailloux`, `tablette`). `blocs`, `dessins`, `minotaure`, `scarabee` et les sept du 1er décembre 2026, que le programme inventait seuls, gardent trois fiches écrites chacun depuis le 5 décembre 2026 (plus bas : « Chaque genre a ses énigmes au Livre ») — les gardiens, neuf depuis le 6 : six salles « dans le noir » (plus bas). Leur en-tête dit d'où vient l'énigme, ou de quel genre elle est tirée. Six poses soufflent (`indice`) : `dessins`, depuis le 30 novembre 2026 `echiquier` (`faconsDeFinirLEchiquier`), `carre` (`grillesFiniesDuCarre`) et `allumettes`, depuis le 1er décembre `astres` et `ariane` (qui rembobine d'abord le fil jusqu'à sa dernière case juste) — pas `damier` ni `trait` (plus bas) ; des chemins, `jarres` et `compte` soufflent par leur solveur à eux. Une catégorie dont la récompense est ce que l'énigme cache garde son plateau figé à l'écran de fin (`MONTRES_A_LA_FIN`, `client/src/views/puits/plateaux/index.ts` : les dessins) 
- `server/src/core/secretsDuPuits/` — **les douze moules à secret**, au serveur seul : quatre sondes (`code`, `sarcophage`, `rayons`, `pieges` — ces deux-là du 30 novembre 2026), cinq preuves (`menteurs`, `sorite`, `grille`, et depuis le 1er décembre 2026 `cadenas` et `balance` — ces quatre derniers venus gardent trois fiches écrites chacun depuis le 5 décembre), trois lettres (`chiffre`, `cryptarithme`, `devinette`) ; leur registre (`index.ts` : `MOULES_A_SECRET`, `FICHES_A_SECRET`). Leur fiche, ou l'état qu'elle tire, porte la réponse ; chacun écrit ses deux vues (`vue`, `voir`), ce qu'il révèle à la fin (`reveler`) et nomme ses champs secrets (`secrets`) — `MouleASecret`, `shared/puits/socle.ts`
- `shared/puits/secrets/` — ce que le téléphone partage d'un moule à secret : les types de ses deux vues et de son coup, jamais une réponse ni une énigme
- `shared/puits/strates.ts` — les strates (le 29 novembre 2026 au soir) : `strateDe`, `strateDeRang`, `strateFranchie`, `carotteDe`, `EPAISSEURS_DES_STRATES`, `EPAISSEUR_DES_STRATES_SUIVANTES`, `REPLIQUE_D_UNE_STRATE_MAX` — pures ; `client/src/components/Carotte.tsx` (`Carotte`, `dansLaPhrase`), ses styles dans `styles.css`, pas dans `puits.css` : la carte d'un joueur la montre hors du puits
- `shared/puits/dire.ts` — ce qu'on dit d'une partie (`compteurDe`, `bilanDe`, `resteDit`) : le téléphone le dit des énigmes qu'il rejoue, le serveur de celles à secret ; et la borne d'un essai, que les deux tiennent (`TROP_DE_COUPS`, `essaiPlein`, `resteAvantLaBorne`, `ditAvantLaBorne`)
- `server/scripts/puits-moules.ts` — le banc d'essai : ce qu'un moule doit tenir avant d'entrer (chaque énigme résolue et sa solution rejouée, les charges tordues refusées, les tirages refaits à l'identique, la riposte du Sphinx toujours permise, le plateau rendu) ; sans argument, tout le catalogue
- `shared/puits/vues.ts` — ce que la page reçoit, des types seulement (`PageDuPuits`, `PartieDuPuits`, `EnigmeProposee`, `IssueDesGestes`, `FinDUnePartie`, `PuitsFerme`, `PuitsDAccueil`, `EnigmeEnRoute`, `CordeDuSphinx`, et `VueDuSecret` : la fiche vue, l'état vu et le compteur d'une énigme à secret), `GESTES_MAX`, `GESTES_AVANT_DE_PREVENIR` et `ENIGMES_EN_ROUTE_MAX`
- `shared/puits/gains.ts` — ce que le puits rapporte : les constantes du barème et des fonctions pures (`etoilesPayees`, `apresUnePartie`, `apresLaSolution`, `comptesRelus`, `xpDuPuits`, `confettisDuPuits`, `statsDuPuits`), `ComptesDuPuits` (ce qui se compte, jamais des montants), `EnigmeFaite` et son `gel`, `GainsDuPuits`. Le serveur seul les applique ; la page n'y lit que des types
- `server/src/core/puits.ts` — `PuitsStore` : les cordes d'un palier (`cordesDuPalier`) et celle du Sphinx (`cordeDuSphinx`), la partie (`commencer`, `jouer`, `abandonner`, `autresCordes`, `voirLaSolution`), son jugement (le rejeu, jamais la parole du téléphone, aux réponses acceptées à son départ : `jugee`), ce qu'elle rapporte (`finir`, `payer`, `rattraper`), la mémoire des comptes de tous (`lectureDuReveil`, `resumeDe`, `profondeursDeTous`), la mémoire de l'accueil (`accueil`), le descellement noté (`ouvertPar`, `noterLOuverture`, `meta` `puits_ouvert_par`), les noms d'une énigme (`nomAuTelephone`, `nomDuJour`, `NOMS_QUITTES` ; plus bas), ce que le joueur en dit (`contester`, `donnerSonPouce`) et ce que le QG en fait (`reponsesContestees`, `trancher`, les réponses acceptées en mémoire : `lectureDesAcceptees`), `ProfilsDuPuits` (ce que le puits demande à `ProfileStore`) et `TABLES_DU_PUITS` : `puits_parties` (le journal, une ligne par partie, ses gestes dedans ; plusieurs en route par profil), `puits_profils` (son résumé : profondeur, tirages, énigmes écrites faites) et `puits_comptes` (ses comptes), tenus à jour dans le lot même qui finit une partie ; `puits_contestations` (une réponse refusée, contestée), `puits_acceptees` (celles que le QG a rendues justes) et `puits_avis` (les pouces)
- `server/src/core/puitsClassement.ts` — « Les plus profonds » (`ClassementDesProfonds`), qui reçoit la profondeur de tous, les profils et le masque par ses arguments (`PuitsStore` n'importe pas `ProfileStore`) : rang partagé par `classer`, masqués du quiz du jour écartés sauf pour eux-mêmes, suspendus écartés, homonymes marqués dans l'ordre des identifiants (faute de date d'arrivée), chaque ligne portant ce que le joueur porte — celle de `LigneDuDefi`, sans le score (`LigneDuClassementDuPuits`, `shared/puits/vues.ts`, `LIGNES_DU_CLASSEMENT_DU_PUITS`). Branché dans `api.ts` là où `duPuits` se construit
- `server/src/puits.ts` — les dix routes (`GET /api/puits/classement`, fermée comme la page, `GET /api/puits`, `POST /api/puits/parties`, `.../parties/:id/gestes`, `.../parties/:id/abandon`, `POST /api/puits/cordes`, `POST /api/puits/solutions`, `POST /api/puits/annonce`, et ce que le joueur dit d'une énigme, le 29 novembre 2026 : `.../parties/:id/contestation`, `.../parties/:id/pouce`), `puitsFermePour`, `descellerLePuits` (appelée là où ses maîtres sont lus de toute façon : l'accueil, la fin d'une épreuve de maître, la page) et `annonceDuPuits` (la carte de l'accueil, plus bas)
- `client/src/views/PuitsApp.tsx` — la page (`/puits`) : une scène, comme la visite du Sphinx, et son scénario qui attend chaque toucher ; les gestes partent par paquets (à la fin, en quittant, après vingt secondes de silence). `client/src/views/puits/` : `Margelle.tsx` (le puits et l'atelier), `Profonds.tsx` (« Les plus profonds » : une `Vue` de plus de la scène, remontée par le retour du téléphone comme l'atelier), `Salle.tsx` (l'énigme qu'on joue, et ses outils : Annuler, Recommencer, Un indice, Relire, Langue au chat ; ce qui se dit sous eux, `sous`), `Avis.tsx` (ce que le joueur dit d'une énigme : `PoucesDeLaFin`, à côté de « Continuer », et `MaReponseEtaitJuste`, sous les outils d'une devinette après une réponse refusée, sous sa fin ensablée et sous sa solution pas à pas), `partie.ts` (ce qu'un coup ou une annulation fait à la liste des gestes, sans React), `exemples/` (« Montre-moi » : `EXEMPLES`, l'exemple joué d'un genre — les rayons, leurs scènes en données et leur dessin ; les gardiens du noir, une scène par gardien — et `exempleDe`, ce que la page en propose pour une énigme), `Pieces.tsx` (glyphes, losanges, étoiles, le geste collé au bas du cadre), `plateaux/` (un plateau et un dessin par moule ; `Allumettes.tsx` sort ce qu'il dessine d'après l'allumette tenue, `TableDAllumettes`, et ce qu'un toucher fait, `apresUnToucher`, sans état), `puits.css`
- `client/src/puits.ts` — ce que la page charge à part, `lesFeuillesDuPuits` : la feuille du Sphinx et la sienne
- L'accueil (`components/AccueilDesRoles.tsx`) : `boutonDuPuits`, et la paire « Le Cabinet / Le puits » dans `AccueilJouer` (`.jouer-paire`, `styles.css`) ; `ProfilDAccueil.puits` (`shared/profil.ts`), posé par `profileRoutes.ts` de la mémoire de `PuitsStore.accueil`
- Le QG (`/admin#puits`, « Puits » sous « Modes », après le Sphinx, le 29 novembre 2026 ; règle `qg.md`) : `shared/qgPuits.ts` — ce que la page reçoit, des comptes et des noms (`PageDuPuitsAuQg`, `ISSUES_DU_PUITS`, `issueLue`, `partiesParJour`, `profondeurDeTous`, `lesPlusProfonds`, `reussiteAuPuits`, les pouces `PoucesAuQg`, les devinettes contestées `ContesteeAuQg`, et ce que rend leur geste, `ReponsesContesteesAuQg`) — ; `server/src/puitsDuQg.ts` — `GET /api/admin/puits`, et les trois gestes des réponses contestées (`POST /api/admin/puits/contestations/:enigme/reponses`, `.../accepter`, `.../refuser`) — ; dans `PuitsStore`, `auQg` (la lecture d'un lot, `idx_puits_parties_qg`, `idx_puits_contestations_a_relire`, `idx_puits_avis_qg`) et `aRelireAuQg` (« À traiter » au poste de commande : combien de devinettes et de réponses contestées attendent, en nombres, sa ligne vers `/admin#puits` — `ATraiterDuQg.puits`, `lesChosesATraiter` ; branché par `api.ts` là seulement où le puits existe) ; `client/src/components/QgPuits.tsx` (« Réponses contestées », `FeuilleDesReponsesContestees`, et en tête le gabarit des modes) ; `server/test/qg-puits.test.ts` ; `server/scripts/rendu-puits-qg.ts` la photographie. Depuis le 1er décembre 2026, le puits est aussi le sixième mode du QG — poste de commande, direct, côte à côte, mémoire, veille des pannes —, ses parties lues par `partiesDepuis` et `partiesEntre` (`idx_puits_parties_journal`) : règle `qg.md`, « Le puits, sixième mode du QG ». Une colonne de `puits_parties` que le QG lirait de plus entre dans cet index, ou chaque partie relirait sa ligne et ses gestes
- La mission du jour (le 29 novembre 2026, règle `missions.md`) : « Résous une corde du puits », jamais tirée porte fermée pour le joueur (`puitsFermePour`, passée à `Missions.duJour` par `mountMissions`), jugée de `puits_parties` par l'index partiel `idx_puits_parties_descentes` dans le lot de la campagne — une vraie corde seulement (`origine = 'puits'`, `chute > 0`) : le palier de l'atelier ne la fait pas — ; `server/test/puits-mission.test.ts`
- La maintenance (règle `qg.md`) : `puits` dans `PAGES_EN_MAINTENANCE`, ses sept portes (`PORTES_DES_PAGES.puits`, 423 : commencer, rendre des gestes, abandonner, d'autres cordes, voir la solution, contester une réponse, lever son pouce) ; le puits y naît « bientôt »
- `server/test/puits-annonce.test.ts` (l'annonce du descellement sur l'accueil) · `puits-enigmes.test.ts` (chaque énigme résolue avant d'entrer, le rejeu, Annuler et l'indice — d'une pose aussi, ses visites comptées —, les charges malformées) · `puits-strates.test.ts` (les strates, la carotte, la margelle et la carte) · `puits-routes.test.ts` (les routes, sur un serveur jetable) · `puits-ecran.test.ts` (ce qui ne se voit qu'en lisant le code) · `puits-secrets.test.ts` (aucune réponse dans ce qui part avant la fin, ni le nom d'une énigme à secret) · `puits-devinettes.test.ts` (le jugement d'une réponse tapée, le souffle, la réserve, les noms de code et les noms quittés, les cordes) · `puits-gains.test.ts` (le barème, en pur) · `puits-gains-routes.test.ts` (ce que chaque fin rapporte, par les routes) · `puits-trophees.test.ts` (les trophées et le solde) · `puits-legendaires.test.ts` (Dédale et Œdipe) · `puits-classement.test.ts` (les plus profonds) · `puits-avis.test.ts` (« Ma réponse était juste ? », son QG, et le pouce, par les routes) ; `server/scripts/rendu-puits.ts` photographie la page (règle de la skill `regarder-le-rendu`)

## Les pièges

- **Un moule de plus entre à trois endroits**, et passe d'abord le banc d'essai
  (`puits-moules.ts`) : sa règle dans `shared/puits/moules/`
  et une ligne au catalogue (`MOULES_OUVERTS`, `FICHES_OUVERTES`), son plateau
  dans `client/src/views/puits/plateaux/` (`PLATEAUX`, `index.ts`) et son dessin
  à côté (`GLYPHES`, `glyphes.tsx` — à part du registre : un plateau qui dessine
  son moule l'importerait en rond) ; ses règles CSS dans `puits.css`, sous son
  préfixe (`pz-<xx>-`).
  `puits-ecran.test.ts` refuse un moule du catalogue sans plateau — sans lui, le
  serveur proposerait une corde que l'écran ne saurait pas jouer.
- **Un moule à secret ne quitte pas le serveur** (invariant 1) : une énigme dont
  la réponse se lit dans sa fiche — un code caché, le nom du menteur, une lettre
  en clair — vit dans `server/src/core/secretsDuPuits/`, jamais au catalogue
  partagé ; ni `shared/` ni `client/` n'importent ce dossier, même un type
  (`puits-secrets.test.ts`). Le téléphone n'en reçoit que **deux vues**, que le
  moule écrit champ par champ (`vue`, `voir` — jamais `{ ...f }` moins un
  champ : un champ ajouté plus tard partirait avec), et **chaque coup part au
  serveur**, qui le juge par la même route que les autres et rend la vue d'après
  (`IssueDesGestes.secret`, `perdu`) ; le téléphone ne rejoue rien
  (`PuitsApp.auServeur`). Ce qui se révèle — la réponse, son pourquoi — ne part
  qu'avec la fin (`FinDUnePartie.revele`, et son `bilan`, que le téléphone ne
  sait pas compter). Chaque moule nomme ses champs secrets (`secrets`) : le banc
  d'essai et l'épreuve les cherchent dans ses vues à toute profondeur, avec
  `explication`. Le secret d'une sonde se tire au départ, de la fiche et du tour
  (`depart(f, tour)`) : il change après une défaite. Son plateau dessine les
  vues, jamais la fiche ; ce qui doit survivre à un coup — les notes d'une
  grille, un brouillon de lettres — vit dans une mémoire de son module, par
  énigme : la salle remonte le plateau à chaque coup accepté, et une réponse
  fausse effacerait le brouillon.
- **Des passagers de même nom se distinguent par leur groupe** : aux
  traversées, chaque rive et la barque sont un groupe à son nom (`role="group"`,
  « Le départ », « L'autre rive », « À bord ») — trois « Un moine » de suite ne
  disaient pas où ils étaient (la tablée du 30 novembre 2026) —, et le nom d'un
  passager ne change pas quand il embarque (`aria-pressed`).
- **Un plateau qui se lit au doigt se dit aussi en mots** : « D'un seul trait »
  décrit sa figure à son groupe (`figureEnMots`, `aria-describedby` : quel point
  est relié auxquels), chaque point dit où il mène encore (`pointEnMots`), et le
  trait tracé se dit dans une région vivante qui naît vide et se remplit après
  (`dernierTraitEnMots` — le plateau se remonte à chaque coup) : Hugo
  n'entendait que « Point 1 » à « Point 5 » (la tablée du 30 novembre 2026).
  Rien de la solution : la figure est celle que l'œil voit.
- **La boîte du Sphinx se touche par un vrai bouton** : la page qui attend un
  toucher passe `onSuite` à `BoiteDuSphinx` (`components/Sphinx.tsx`), qui pose
  « Suite » à cheval sur le filet du bas, à la place du ▼ — visible à l'attente
  ou sous le focus du clavier, toujours monté : qui l'enchaîne au clavier ne le
  perd pas pendant qu'une réplique s'écrit. Quatre joueurs sur cinq ne voyaient
  pas qu'il fallait toucher la boîte, et le lecteur d'écran n'avait rien à
  toucher (la tablée du 30 novembre 2026). Le clic sur la scène ignore les
  boutons (`auToucher`) : le bouton appelle `avancer` lui-même. Le Sphinx de
  l'accueil ne le passe pas : il garde son ▼. **La présentation se retient
  commencée** (`quizz.puits.seuil` à `0`, puis `1` une fois finie) : commencée
  à une visite d'avant, « Passer la présentation » la saute (`passerLeSeuil`).
- **La solution rejouée se passe** (`Salle` `onPasser`, « Passer » à la place
  de la croix) : l'attente d'un coup s'interrompt et l'état final se pose d'un
  coup, **dans le même scénario** — un `jouer` neuf aurait coupé la boucle de
  `montrerLaSolution` et le retour au puits avec (`Coupe`).
- **La règle ne voit que de vrais coups.** Ce qu'on tient en main — qui embarque,
  quelle cruche on a touchée — vit dans le plateau, en état de composant, et la
  salle le remonte à chaque coup joué (`key={rang}`) : ce choix repart de rien.
  Un choix de l'écran dans la règle rendrait la partie impossible à rejouer
  d'après la seule liste de ses coups. **Ce qu'on tient se repose d'un second
  toucher, et l'écran le dit** (la tablée du 30 novembre 2026, aux allumettes) :
  comme un passager à bord (`aria-pressed`), l'allumette en main est un bouton
  enfoncé, « Reposer l'allumette », sa place d'origine se dit « Sa place
  d'origine : la reposer », et le pied le dit — un geste du plateau, jamais un
  coup (`apresUnToucher`). Ce qu'un plateau dessine d'après ce qu'il tient vit à
  part, sans état (`TableDAllumettes`) : l'épreuve le rend dans Node, où un
  toucher ne se joue pas (`puits-ecran.test.ts`).
- **Le hasard d'un duel vient de la graine de la partie** (`hasardDuCoup`),
  jamais de `Math.random` : le téléphone et le serveur rejouent la même partie
  coup pour coup, et un autre hasard les ferait conclure autrement. Seules la
  graine d'une partie et celle d'une énigme tirée se tirent au hasard — à sa
  création, une fois, puis elles sont écrites (`commencer`).
- **L'écran n'affiche une fin que le serveur a rendue** (invariant 1) : le
  téléphone sait déjà qu'il a gagné, il le montre à peine, mais les étoiles, la
  chute et la profondeur sont celles de `IssueDesGestes.fin`. Un envoi perdu ne
  bloque pas la sortie ; des gestes déjà reçus ne se comptent pas deux fois
  (`depuis`), et ce que le serveur refuse arrête la liste là.
- **Un coup venu du téléphone se lit avec méfiance** : la règle reçoit n'importe
  quoi. `cruches.jouer` teste sa charge (`typeof`, un entier dans la plage), et
  `lireDesGestes` ne laisse passer que des objets (`coup`, ou `recommence`) ;
  `puits-enigmes.test.ts` (« une charge mal formée est un refus, jamais une
  exception ») les nourrit de charges tordues. Un moule de plus s'y ajoute : une
  exception dans un rejeu serait un 500, jamais un refus que le joueur lit.
- **Aucun composant n'importe une feuille de style** : les épreuves rendent les
  composants dans Node, où l'import d'une feuille lève. `lesFeuillesDuPuits`
  (`client/src/puits.ts`) les fait venir avec la page, avant sa scène — sinon la
  boîte paraîtrait nue. La page n'est jamais importée statiquement par l'accueil.
- **La scène reprend celle du Sphinx** (`.sx-scene`, sa boîte, ses `--sx-*`) :
  sa nuit et son or, sous tous les thèmes. Les classes du puits sont à lui,
  `pz-` (celles d'un plateau, `pz-<moule>-`), et **aucun texte ne passe sous
  0,6875 rem** (onze pixels), aucune taille en pixels : le texte agrandi agrandit
  le puits (`puits-ecran.test.ts`).
- **Les tables entrent dans le lot du réveil de la campagne**
  (`REVEIL_DU_CABINET.tablesEnPlus`, `server.ts`), jamais dans un `init` à elles :
  un aller-retour de plus avant que le port s'ouvre. Elles ne se posent que là où
  le puits existe (`puitsIci`). Le résumé (`puits_profils`) s'écrit **dans le
  même lot** que la fin de la partie : l'un sans l'autre, la profondeur et le
  journal divergeraient. Aucune lecture ne grandit avec l'histoire : la page lit
  le résumé et l'index partiel des parties en cours (huit au plus).
- **L'accueil lit `PuitsStore.accueil`, de la mémoire seule** : un profil qui
  n'a pas ouvert la page sur ce serveur n'a ni profondeur ni énigme en cours
  (`Partial<PuitsDAccueil>`, vide). Un aller-retour de plus à l'accueil coûte à
  chaque ouverture (`profil-charge.test.ts` compte ceux de l'accueil).
- **La page n'ouvre pas partout, et c'est le serveur qui le dit** :
  `ProfilDAccueil.puits` présent ou non, les routes en 404 quand le puits
  n'existe pas — **jamais un drapeau lu par le client** : la préproduction sert
  le même code que la production, le client ne sait pas où il est. Scellée, la
  page répond `{ fermee: 'bientot', maitres, pour }` ; en maintenance,
  `{ fermee: 'maintenance' }`. Fermée, ses cinq routes d'écriture répondent 423
  avant d'atteindre le magasin ; la page se dit fermée elle-même.
- **Le descellement n'écrit qu'une fois et garde le nom du premier**
  (`puits_ouvert_par` dans `meta`, `ON CONFLICT DO NOTHING`) : deux joueurs qui
  tiennent leurs douze maîtres au même instant, ou un second qui arrive après,
  n'effacent pas le nom. Seul un puits scellé (`bientot`) s'ouvre ainsi : un
  puits en maintenance ou déjà ouvert ne bouge pas. Un profil supprimé emporte
  ses parties et son résumé (`oublierProfil`), pas la page ouverte.
- **Sur l'accueil, la paire tient en une rangée de la hauteur d'une ligne**
  (`.jouer-paire`) : il reste 13 px en 360 × 640. Le puits ne passe pas
  sous le Cabinet, il se met à côté ; une ligne de plus à l'accueil se relance
  avec `rendu-accueil.ts`. Leur nom entier se dit à l'oreille.
- **Scellé, le puits n'a pas de bouton sur l'accueil** (le choix du propriétaire
  du 29 novembre 2026 : « ça fait vraie surprise, et les gens ne se disent pas :
  c'est quoi ce bouton ? ») : `AccueilJouer` ne le pose pas tant que sa page est
  « bientôt » pour lui (`etats.puits`), et l'accueil est alors celui d'un
  serveur sans puits, au caractère près (`puits-ecran.test.ts`). Un testeur et
  l'administrateur le voient (« En avant-première ») ; une fois ouvert, une
  maintenance l'éteint sans le retirer. Ne remets pas un bouton éteint « pour
  annoncer » : c'est ce qui a été refusé.
- **L'ouverture s'annonce, une fois, sur l'accueil** (le même souhait, « vraie
  surprise » : le bouton ne paraît qu'avec l'annonce) : une carte de
  l'administrateur de sorte `puits` (`AnnonceDeLAdministrateur`, le modèle de
  l'annonce d'une phrase retrouvée, règle `sphinx.md`), couchée en bandeau à
  la place d'« À la une » (`AnnonceDuPuits`, `.annonce-phrase` : en carte,
  l'accueil défilait) — « Le puits du Sphinx est descellé », qui l'a descellé,
  « Descendre » vers `/puits`. **Le serveur la décide** (`annonceDuPuits`,
  `server/src/puits.ts`, appelée par `accueilDe` *après* `descellerLePuits` : qui
  vient de desceller lit sa phrase à lui, `toi`) et ne la décide que là où le
  puits est **ouvert à tous** (`etatDe('puits') === 'ouverte'` : ni scellé, ni
  en maintenance, ni testeur d'un puits scellé) **et** existe (`ici`, `puitsIci`) ;
  jamais un drapeau lu par le client. **Une quinzaine de jours après l'ouverture**
  (`JOURS_DE_L_ANNONCE_DU_PUITS`, `docs/reference/baremes.md`), la date venant de
  `Maintenance.ouverteLe` — chaque ouverture, du QG ou d'un joueur, l'écrit dans
  `meta` (`puits_ouverte_le`) dans le lot qui rouvre la page : une ouverture
  d'avant cette ligne n'annonce rien. **Pas un aller-retour de plus** : qui l'a
  descellé se lit au réveil, dans le même lot que les comptes
  (`lectureDeLOuvertureAuReveil`, `ouvertureEnMemoire`), et ce qu'elle a déjà
  vu du lot de l'accueil (ligne `annoncee` de `profile_sphinx`, clé
  `CLE_DE_L_ANNONCE_DU_PUITS`, que la route `POST /api/puits/annonce` écrit —
  jamais fermée) ; seul le prénom d'un descelleur pas encore en mémoire coûte
  une lecture, une fois par processus. Son prénom se lit comme partout
  (`nomsAffiches` avec le lecteur : un homonyme se marque « (2) », invariant 17) ;
  un profil supprimé ou suspendu n'est plus nommé, et descellé par le QG,
  personne ne l'est. **Elle paraît dès la première image de l'accueil** : les
  annonces de l'administrateur se lisent pendant le rendu (`annoncesPasVues`,
  `AnnoncesDeLAdministrateur`), et seul l'effet qui suit les retient comme vues
  (`retenirCommeVues`) — lues dans l'effet, elles arrivaient une image après le
  reste, et les boutons sautaient de 4 px en 360 × 640, de 48 dès 844 px de haut
  (le 30 novembre 2026). **Son titre passe à la ligne plutôt que de se couper**
  (`.annonce-puits .annonce-phrase-texte b`) : au texte agrandi, Jeanne lisait
  « Le puits du Sphinx e… » ; à 100 %, il tient sur une ligne dès 360 de large.
  `puits-annonce.test.ts` ; `rendu-accueil.ts`, les cas `puits` et
  `agrandi-puits` (qui défile, comme `agrandi`).
- **On quitte une énigme d'un toucher, sans « Quitter ? »** (`Salle`, la croix
  et son mot en haut à gauche — « il faut un bouton quitter pendant les
  énigmes », le même jour) : rien n'y est perdu, la partie attend et
  « Reprendre » la rouvre. **Le retour du téléphone remonte d'un écran** — de
  l'énigme à là d'où l'on venait, de l'atelier au puits — par une entrée
  d'historique marquée (`ENTREE_DU_PUITS`, `PuitsApp.tsx`) que la page pose dès
  qu'on quitte le puits et retire quand on y revient par un bouton ; rechargée
  sur une entrée marquée, elle la retire aussi. Sans elle, le geste du pouce en
  pleine énigme ramenait à l'accueil.
- **Les devinettes sont écrites par des humains, jamais tirées** (le souhait du
  propriétaire du 29 novembre 2026 : « des centaines uniquement réalisées par des
  humains », « catégorisées dans la catégorie ») : `devinette.ts` n'a pas de
  `tirer`, et sa réserve, `server/content/puits/devinettes.json`, ne se lit qu'au
  serveur (une ligne par devinette, sa source à la page près). Elle se remplit
  par `server/scripts/puits-devinettes.ts` : des collecteurs suivent la consigne
  (`retours/2026-11-29/les-devinettes/consigne.md`), `verifier`
  dit ce qui manque et les doublons, `aveugle` écrit les feuilles du test à
  l'aveugle (les vers, jamais la réponse), deux joueurs simulés y répondent — un
  ordinaire et un fort —, `juger` en tire le niveau (trouvée du premier coup par
  l'ordinaire : 1 ; par personne : 5) et les autres lectures possibles, une
  relecture décide, `ranger` écrit la réserve ; `renommer` y donne un nom neutre
  à qui dit sa réponse (plus bas). Une devinette de plus repasse par
  le test à l'aveugle. **Le Sphinx de l'accueil puise au même livre de 1858** :
  le propriétaire accepte les redites (« ça fera pour tous les joueurs qui n'ont
  jamais eu le Sphinx »), mais la collecte préfère ce qu'il ne pose pas
  (`recoupe.mjs`).
- **Le nom d'une énigme à secret ne quitte pas le serveur** (`nomAuTelephone`,
  `core/puits.ts`) : le téléphone n'en connaît qu'une clé opaque tirée de son
  nom — dans l'atelier et les cordes (`EnigmeProposee.enigme`, sa `corde`), la
  partie et sa fiche vue (`VueDuSecret.fiche.id`), la corde du Sphinx, les
  énigmes en route et les énigmes faites —, la même sur chaque serveur, et il la
  renvoie telle quelle (`{ enigme }`). Une énigme à livre ouvert garde son nom :
  sa fiche, nom compris, est déjà dans le paquet du téléphone (`ficheOuverte`).
  Tout nom qui arrive, du téléphone ou de la base, passe par `nomDuJour` : la
  clé, le nom de code (une page ouverte avant la clé) ou un nom quitté. Treize
  devinettes s'appelaient « auteur-année-réponse » et la donnaient dans la
  réponse de la page (trouvé en écrivant la page du QG, le 29 novembre 2026) :
  la clé garde le secret même d'un nom mal choisi plus tard. Un champ de plus
  qui part au téléphone avec une énigme passe par `nomAuTelephone`
  (`puits-secrets.test.ts` cherche chaque nom d'énigme à secret dans chaque
  réponse).
- **Un nom de code ne dit pas sa réponse, et un nom quitté ne se retient que par
  son empreinte** : une devinette se nomme d'après sa source et un numéro
  (`rtp-1886-n01`) ; `nomQuiTrahit` (`devinette.ts` — `normaliser`, lettres
  seules, la réponse entière d'au moins trois lettres) la refuse au rangement,
  et `puits-devinettes.test.ts` relit la réserve, sans écrire le nom fautif, qui
  la dirait. Le script renomme lui-même — `renommer` dans la réserve, `ranger`
  pour un candidat d'un fichier d'avant — et retient l'empreinte de l'ancien
  nom, jamais le nom (`renommees`, `empreinteDuNom`) ; le serveur relit par
  elle ce qui s'était écrit avant (`NOMS_QUITTES`, `nomDuJour`, dans
  `lireUneCorde`, `partieLue`, `profilLu` et `auQg`) : une partie en route se
  reprend, une énigme faite garde son or — lue sous l'ancien nom, `comptesRelus`
  l'écartait comme retirée, et son or partait à la fin de partie suivante —, et
  le QG compte ses parties. Relu plutôt que réécrit au démarrage : pas un
  aller-retour de plus avant que le port s'ouvre, et ce que l'autre serveur
  d'une mise en ligne écrit encore sous l'ancien nom se relit aussi ; le résumé
  se réécrit sous les noms neufs à la fin de partie suivante (deux lignes pour
  une même énigme : la meilleure, `laMeilleure`). Un nom se change par le
  script, jamais à la main — à la main, l'empreinte ne se retient pas —, et un
  nom donné ne se redonne jamais à une autre devinette (`nomNeutre`) : des
  parties d'avant le désignent. Les feuilles à l'aveugle portent le nom du
  candidat : `aveugle` n'y met que ceux que `refusDe` laisse passer.
- **Une réponse tapée se juge comme au Sphinx de l'accueil** (`normaliser`,
  `core/sphinx.ts`) : sans casse, accents, ponctuation, espaces ni article de
  tête ; une réponse **qui brûle** (`presque`) est un refus en mots, sans essai
  perdu et sans rien écrire ; une fausse coûte un essai sur trois. **Une faute
  de frappe se pardonne, comme aux Indices du Cabinet** (le 30 novembre 2026,
  « prends exemple sur le Cabinet », le propriétaire — Camille perdait un essai
  pour une lettre doublée oubliée) : une lettre changée, oubliée, ajoutée ou
  deux voisines inversées, dans une réponse d'au moins
  `LETTRES_POUR_UNE_FAUTE_AUX_DEVINETTES` lettres, la règle même du Cabinet
  (`uneFauteAuPlus`, sortie dans `shared/fautesDeFrappe.ts`, que les Indices
  importent). L'ordre compte (`juger`) : ce qui s'écrit juste, puis ce qui
  brûle tel quel, puis juste à une faute près, puis brûlant à une faute près —
  une réponse qui brûle, tapée telle quelle, brûle même à une lettre d'une
  juste. **Jamais à l'oreille**, que le Cabinet tolère pour un nom propre : une
  devinette joue sur ce qui sonne pareil. **Une partie se juge aux règles de
  son départ** : la fiche jugée porte `fautes` si elle a commencé depuis
  `FAUTES_PARDONNEES_DEPUIS` (`telleQueLaPartieLaJuge`, que `PuitsStore.jugee`
  appelle avec les réponses acceptées par le QG) — son rejeu ne change jamais ;
  une copie, jamais au téléphone (`vue` recopie champ par champ). Un seuil
  changé se date de même.
- **Un moule à secret peut souffler** (`MouleASecret.souffle`) : le téléphone
  n'a pas sa règle, il envoie le coup `{ souffle: true }` marqué `indice` — compté
  par le rejeu (`Rejeu.indices`, deux étoiles au plus) —, et le serveur passe ce
  compte à `voir(f, e, souffles)` : ce qui est révélé survit à une réponse fausse,
  qui fait repartir l'état. La vue dit combien il en a soufflé
  (`VueDuSecret.souffle`). Une devinette souffle la forme de son mot, puis sa
  première lettre, puis sa dernière (`formeDe`, `SOUFFLES_DES_DEVINETTES`).
  La forme se dit **en mots au lecteur d'écran**, dans le paragraphe même
  (`.sr-only`) : un `aria-label` sur un simple paragraphe ne se lit pas, et ses
  cases cachées le laissaient vide (Hugo, la tablée du 30 novembre 2026,
  `retours/2026-11-30/tablee-du-puits/synthese.md`). Et le bilan d'une énigme
  soufflée dit son indice (`bilanDe` : « Du premier coup, avec un indice. ») —
  seul, « Du premier coup » sous deux étoiles se lisait comme un faux compte.
- **Une catégorie à familles** (`Moule.familles`, `Fiche.famille`) se range à
  l'atelier en familles repliées sous sa ligne.
- **Les trois cordes d'un palier sont une de chaque sorte** (le choix du
  propriétaire du 5 décembre 2026, « que les trois cordes, ça soit à chaque fois
  un thème, dont une est à chaque fois une énigme » ; la décision « Trois cordes,
  trois sortes », `docs/architecture/decisions.md`) : une **à deviner** — les
  devinettes, et elles seules —, une **à déduire** — les preuves, les sondes,
  les codes, et les poses qui sont des grilles de logique —, une **à
  manœuvrer** — les chemins, les duels, les allumettes, le trait
  (`sorteDeCorde`, `SORTES_DE_CORDES`, `shared/puits/socle.ts` ; la liste de
  chaque sorte, qu'il a relue, se tient dans `puits-enigmes.test.ts` : un genre
  de plus y entre exprès). **Le risque tourne entre les trois**
  (`sortesDuPalier`) : tiré de la graine du palier, comme ses niveaux — jamais du
  profil ni de `tirages`, « D'autres cordes » ne le change pas. **Dans sa
  sorte, les cordes tirent le genre avant l'énigme** (`cordesDuPalier`), chacun
  la même chance (son choix du 1er décembre 2026) — tirées parmi toutes les
  énigmes écrites, les genres à beaucoup d'énigmes auraient tenu presque chaque
  corde —, **et les originaux d'abord** (le 5 décembre au soir, « je valide ta
  recommandation » ; la décision « Le verrou et les cordes ») : en lice, les
  seuls genres à qui il reste une énigme écrite à ce niveau, tant qu'il y en
  a ; quand il n'en reste aucune dans la sorte, tout genre qui invente, et la
  corde s'invente. Jamais un verrou genre par genre sur ces trois-là : cinq
  genres seulement ont une énigme écrite de niveau 5, et les cordes du plus
  haut niveau auraient manqué. Une épreuve qui compte la part de chaque genre
  dit de quel joueur elle parle — un nouveau venu (les genres au Livre à ce
  niveau) ou qui a fini le Livre (tous ceux qui inventent) —, sur un millier de
  tirages : à quatre cents, un genre sur douze sortait à 57 pour 33. **Les devinettes ne s'inventent pas** : leur niveau
  épuisé, la corde tend la plus proche qui reste ; toutes trouvées, une énigme
  inventée d'un autre genre tient sa corde. La sorte ne s'écrit pas sur la
  corde — la margelle tient à 7 px — : elle se dit à l'oreille (`.sr-only`), le
  Sphinx l'annonce à sa présentation, et la page la reçoit avec chaque moule
  (`MouleDuPuits.sorte`). Une épreuve qui veut une corde précise à un palier lit
  d'abord la sorte de sa corde (`sortesDuPalier`) : près des portes d'Hadès, la
  plus dure est souvent une devinette (`divins-puits.test.ts` les résout par la
  réponse du serveur), et `rendu-puits.ts` cherche sa devinette au niveau de la
  corde à deviner. `puits-devinettes.test.ts` tient qu'une corde de chaque
  palier en est une, et une seule.
- **Chaque genre a ses énigmes au Livre, et une énigme écrite ne se refait pas de son tirage** (le 5 décembre 2026,
  « que d'abord les gens finissent toutes les énigmes dans l'original avant de pouvoir inventer » ; la décision « Le
  Livre complet », `docs/architecture/decisions.md`). Les treize genres que le Sphinx inventait seuls en gardent trois,
  **aux niveaux 1, 2 et 3** — ceux des douze premiers paliers, et la plus douce d'un genre n'est pas une invention que
  le verrou à venir fermerait derrière des originaux plus durs — : cent onze énigmes écrites, devinettes à part (cent
  dix-sept le lendemain, avec les six salles des gardiens dans le noir, plus bas). Dix
  sont **choisies parmi ce que le tirage invente, puis écrites en dur** (de soixante graines, celle dont le plus court
  est la médiane ; leurs données dans le fichier du moule) : jamais un appel à `tirer` au chargement, qui changerait
  sous elles. Les trois dessins sont **faits à la main, hors de la bibliothèque du tirage** (`dessine`), sept cases de
  côté au plus — à huit, la salle défile en 360 × 640. Les salles des deux sondes — les pièges, les rayons — sont
  **leur nom et leurs mesures** : leur secret se tire de leur nom et du tour (`armer`, `depart`), le même pour tous à
  la première partie ; **ce nom ne change jamais**, et leur titre tient sur une ligne de l'en-tête (à côté de
  « 3 essais pour descendre », deux lignes faisaient défiler une salle de huit rangées). **Le serveur ne tend jamais
  une graine dont le tirage refait une énigme du Livre** (`graineHorsDuLivre`, `core/puits.ts` : une corde, celle du
  Sphinx, une invention de l'atelier) — une invention identique, sa solution montrée après la langue au chat, dirait
  celle du Livre ; au niveau 1 les genres ont peu d'énigmes, et une graine sur trois mille refaisait une salle du
  scarabée. **La garde est là où une graine se choisit, jamais dans `tirer`** : le tirage ne change pas sous une partie
  en route ni sous une page ouverte. Une sonde n'en a pas besoin : son énigme est son nom. Une porte de plus qui
  choisit une graine passe par elle (`puits-enigmes.test.ts` tient des graines qui refont une écrite). Ce que le Livre
  complet déplace : Le Livre refermé en demande trente-neuf de plus à qui ne le tient pas (rangé, il reste à qui l'a),
  Œdipe se gagne sur un Livre plus large, et chaque genre peut tenir une corde écrite sur les douze premiers paliers.
- **Un tirage retouché change ce que ses graines refont.** Une partie ne retient
  d'une énigme tirée que sa corde (`{ moule, graine, niveau }`) : changer le
  `tirer` d'un moule — son barème, l'ordre de ses candidats, un appel au hasard de
  plus — refait une autre énigme de la même graine, et les gestes d'une partie en
  route ne s'y rejouent plus (« Le puits ne compte pas comme toi »). Scellé, le
  puits n'a que les essais du propriétaire et de ses testeurs à perdre ; ouvert,
  un tirage se retouche en ajoutant un moule ou une version à la corde, jamais en
  place — la corde porte les règles de son départ depuis le 5 décembre 2026
  (`Corde.regles`, plus bas : « Le Sphinx d'un duel peut se tromper »). Le
  barème de chaque tirage : `docs/reference/baremes.md` (`GESTES_DU_NIVEAU`…).
- **Un tirage se juge, pas seulement se vérifie** (`puits-enigmes.test.ts`, « le
  juge des énigmes tirées », et le relevé du banc d'essai niveau par niveau) :
  vingt graines donnent au moins cinq énigmes différentes à chaque niveau, un
  chemin tiré demande deux coups au moins, un titre tient sur une corde (40
  caractères), le récit a deux phrases, et un chemin s'allonge du niveau 1 au 5.
  Ce qui rend chacun **sympa** est à son moule, dit dans son barème : la part des
  premiers coups gagnants d'un duel, une seule solution pour une pose, les
  dangers qui doivent allonger une traversée, un joueur au hasard qui ne gagne pas
  une fois sur deux aux grenouilles. Un tirage n'est jamais celui d'une énigme
  écrite, ni une variante dont la solution trahirait une écrite.
- **Une énigme tirée ne se retient pas dans `faites`** : il y en a sans fin, et
  le résumé grossirait à chaque partie. Elle se refait de sa graine (`Corde`), et
  l'or d'une énigme écrite ne se reprend jamais (le meilleur compte). Une corde
  ne fait descendre que du palier où on l'a prise.
- **La chute se lit au rang, pas au niveau** (la revue du 29 novembre 2026) : un
  palier tend trois niveaux toujours distincts (`niveauxDuPalier`), et
  `chuteDe(niveau, palier)` rend 1, 2 ou 3 selon le rang — un niveau que le palier
  ne tend pas (une énigme de l'atelier reprise comme corde) prend le rang le plus
  proche, le plus sage à égale distance. Lue au niveau seul, les trois cordes des
  douze premiers paliers disaient « ↓ 1 », celles d'après vingt-quatre « ↓ 3 ».
  Une énigme écrite n'est corde qu'**à son niveau exact** — à un cran près, deux
  cordes tombaient au même niveau pour deux risques ; « Le Sphinx en invente une »
  est au niveau du milieu. `puits-enigmes.test.ts` tire les cordes de plusieurs
  paliers et l'exige.
- **Les niveaux des cordes se tirent, un tirage par palier** (le 1er décembre 2026,
  le propriétaire : « dès que l'on descend un peu on a plus du tout d'énigme facile ») :
  1, 2 et 3 sur les douze premiers paliers (`PALIERS_DU_PREMIER_SOUFFLE`), puis la
  plus sage entre 1 et 3, celle du milieu entre 2 et 4, la plus dure entre 3 et 5,
  aux poids de `NIVEAUX_DES_CORDES` — la profondeur les déplace jusqu'au palier 250
  (`PALIER_DES_CHANCES_DU_FOND`), elle ne ferme aucun niveau. Ce qui le tient : **le
  tirage vient de la graine du palier** (`niveaux des cordes|<palier>`), jamais du
  profil ni de `tirages` — « D'autres cordes » qui retirerait les niveaux deviendrait
  la façon de fuir la difficulté, et l'écran de chaque joueur dit les mêmes risques ;
  **passé le palier 18, jamais deux paliers d'affilée sans un niveau 5**
  (`PALIER_DU_CINQ_GARANTI`) : ce qui ne se gagne qu'au plus haut niveau garde un
  passage à chaque pas (`puits-enigmes.test.ts`, jusqu'au palier 5000). Une épreuve qui veut une corde
  de niveau 5 cherche un palier qui en tend une (`unPalierAuCinq`), jamais
  `palier - chuteDe(5, palier)` : la chute de 5 à un palier ne dit rien du palier
  d'avant. Un poids changé change les cordes de tous d'un coup, et la chute d'une
  partie en route se relit à sa fin, au rang de son niveau parmi ceux de son palier.
- **Annuler, souffler, recommencer : des gestes que le serveur rejoue.** `{ annule:
  true }` reprend le dernier coup d'un **chemin ou d'une pose** (`peutAnnuler` ; la
  pose depuis la tablée du 30 novembre 2026 — un trait tracé ne se défaisait pas, une
  allumette ne revenait qu'en refaisant son déplacement à l'envers), jamais d'un duel,
  qui reprendrait son coup après la riposte, ni d'un secret (`vue`), qui a appris ce
  qu'il a demandé ; le coup annulé ne compte plus. **Une pose garde sa note** : ses
  étoiles comptent ses départs, pas ses coups ; une défaite (l'impasse d'un trait)
  fait repartir l'énigme et vide ce qui s'annule, et « C'est impossible » finit la
  partie. `{ coup, indice: true }` est un pas soufflé (`indiceDe` : `Moule.indice`
  s'il existe, sinon le pas suivant de la solution connue, sinon le plus court chemin
  d'ici, borné à `ETATS_POUR_UN_INDICE`) — `Rejeu.indices`, deux étoiles au plus, et
  ni « Du premier regard » ni la première tentative d'un Divin. Recommencer un duel
  commencé compte une partie perdue. `lireDesGestes` recopie chaque geste champ
  par champ. Un moule qui sait souffler autrement qu'en parcourant (une pose, un
  secret au serveur) écrit son `indice` : la page offre alors « Un indice »
  (`peutSouffler`). **Une pose souffle vers la façon de finir la plus proche de ce
  qu'on a posé** — l'échiquier, les carrés, les allumettes (le 30 novembre 2026), les
  dessins : d'abord défaire une pièce qui n'en est pas, sinon poser la suivante. Une
  fiche écrite se finit de bien des façons (des milliers à l'échiquier), et viser la
  première venue ferait ôter des pièces bien posées. Ses façons de finir se cherchent
  une fois par fiche, au premier indice (`faconsDeFinirLEchiquier`,
  `grillesFiniesDuCarre`, une `WeakMap`), sous `VISITES_POUR_UN_INDICE` : la fiche
  écrite la plus vaste en visite les quatre cinquièmes, à peu près ce que `verifier`
  y parcourt déjà en ouvrant l'énigme ; passée, la recherche garde ce qu'elle a
  trouvé, vers quoi l'indice mène encore. **Le damier et le trait ne soufflent pas** :
  un indice offert à leurs énigmes possibles et refusé aux impossibles dirait
  lesquelles le sont — s'ils en ont un un jour, toutes leurs fiches l'ont.
  `puits-enigmes.test.ts` suit l'indice de chaque pose, du départ et d'un plateau
  abîmé, jusqu'au but, et compte les visites. La page dit le coût avant : la
  troisième étoile d'un pas soufflé, d'une pose recommencée, la partie d'un duel
  recommencé.
- **La borne des gestes ne compte que l'essai en cours, et les rangs se comptent
  depuis le départ de la partie** (le 5 décembre 2026 ; `GESTES_MAX`, `tasser`,
  `compteDe`, `shared/puits/socle.ts`). Jusque-là, la borne — 600 — comptait
  toute la partie : « Du début » n'était qu'un geste de plus, et une partie
  arrivée à la borne refusait pour toujours le coup suivant, résolue ou
  recommencée (le retour d'un joueur, sur une grille du jour et de la nuit).
  Ce qui le tient : **le serveur tasse ce qui dépasse** — l'essai en cours sous
  un `{ report }` en tête : ce que les essais d'avant ont coûté (tours,
  défaites, pas soufflés au départ de l'essai) et combien de gestes le
  précédaient (`avant` : la riposte d'un duel se tire au rang du geste dans la
  partie, le secret d'une sonde à son tour) ; **le téléphone ne tasse jamais** :
  il garde sa liste entière, et `depuis`, `IssueDesGestes.gestes`,
  `Jeu.envoyes` et `EnigmeEnRoute.gestes` sont des rangs depuis le départ
  (`compteDe`, `depuisLeRang`, `jusquAuRang`), jamais la longueur d'une liste —
  une partie rouverte arrive tassée ; **un report ne vient que du serveur** :
  `lireDesGestes`, qui lit les téléphones, n'en laisse passer aucun, et
  `gestesGardes` le relit de la base à part, en tête seulement — venu d'un
  téléphone, il effacerait défaites et pas soufflés ; **une énigme résolue ne
  se refuse jamais pour sa longueur**, et le téléphone refuse le geste de trop
  avant le serveur (`essaiPlein`, dans `apresUnCoup` et `apresUneAnnulation`),
  sauf le coup qui gagne ; il prévient à `GESTES_AVANT_DE_PREVENIR` gestes de
  la borne (`ditAvantLaBorne`). Ce qu'une fin lirait dans les gestes d'une
  partie se lit du rejeu (`tours`, `defaites`, `indices`) : `premiereTentative`
  y cherchait ses « recommencer », qu'une liste tassée ne garde plus. Une
  réponse contestée se cherche toujours dans les gestes gardés : il faudrait
  mille cinq cents réponses fausses pour qu'une devinette se tasse. La place
  d'un envoi suit la borne (`desGestes`, 160 Ko, `server/src/puits.ts`).
  Pendant une mise en ligne, l'ancien serveur ne lit ni un report ni une liste
  de plus de 600 gestes : la partie lui paraît finie (409) le temps qu'il
  s'arrête, rien n'en est perdu. `puits-enigmes.test.ts` tasse une partie de
  chaque genre à chaque geste (« une liste tassée se rejoue comme la liste
  entière », ripostes et secrets compris) ; `puits-routes.test.ts` et
  `puits-ecran.test.ts` tiennent la borne des deux côtés.
- **L'atelier fait descendre : un palier par énigme écrite, la première fois
  qu'on la trouve** (le 5 décembre 2026, « j'aimerais que l'atelier compte dans
  les paliers » ; la décision du même nom, `docs/architecture/decisions.md`).
  **Une seule règle dit ce qu'une partie ferait descendre** (`promesseDe`,
  `core/puits.ts`) : la chute de sa corde, prise à son palier d'aujourd'hui ;
  sinon — à l'atelier, ou une corde d'un palier quitté — `CHUTE_DE_L_ATELIER`
  pour une énigme écrite **jamais faite** (`chuteHorsDUneCorde` : ni trouvée, ni
  ensablée — la langue au chat montre sa solution), rien pour une inventée. La
  fin (`finir`), le compteur des essais et la phrase d'une défaite la lisent
  toutes trois : à trois endroits, l'un aurait promis une descente que la fin ne
  donne pas. Elle part au téléphone avec la partie (`PartieDuPuits.chute`), qui
  y lit « les essais pour descendre » (`feraitDescendre`, `PuitsApp.tsx` — un
  serveur d'avant ne le dit pas : seule une corde y descendait), et la liste de
  l'atelier porte ce qu'une énigme y vaut (`EnigmeProposee.chute`), que la page
  ne montre qu'à celles que `faites` ne connaît pas. **Trouvée dans ses essais**,
  comme une corde (`peutDescendre`). **Ce palier n'est pas une corde** : il paie
  comme un autre, mais la mission du jour veut `origine = 'puits'` — et une
  corde d'un palier quitté s'écrit `atelier` à sa fin (`origineEcrite`), sans
  quoi elle la ferait —, l'Éclat et Sans filet ne le voient pas, et `finir` ne
  le présente à aucun Divin (`deSonPalier`) : on y choisit son énigme. **Le
  passé se rend une fois** (`crediterLAtelier`, à la page, sous le verrou du
  profil) : ses énigmes écrites trouvées (`trouvee`, `gel` différent de 0)
  dont aucune partie n'a fait descendre lui rendent leur palier, sa ligne
  d'expérience et ses trophées refaits (`payer`, sous `#puits:atelier`), et la
  réponse le dit (`PageDuPuits.rattrape`, que le Sphinx annonce). Son drapeau,
  `ComptesDuPuits.atelierCredite`, se relit au réveil (`comptesLus`) et garde
  les deux écritures du lot ; `finir` le pose à qui n'a rien à rattraper. Une
  épreuve qui résout une énigme écrite à l'atelier descend d'un palier : celles
  qui posent ensuite une corde « de son palier » en base lisent d'abord la
  profondeur (`puits-recompenses.test.ts`, `puits-devinettes.test.ts`).
- **À l'atelier, un genre n'invente qu'une fois son Livre fini** (le 5 décembre 2026, « que d'abord les gens
  finissent toutes les énigmes dans l'original avant de pouvoir inventer », « verrou par genre, c'est bien » ; la
  décision « Le verrou des inventions », `docs/architecture/decisions.md`). **Une seule règle, des deux côtés**
  (`genreFini`, `shared/puits/socle.ts`) : toutes les énigmes écrites du genre résolues — trouvées **ou apprises**
  (`e` à `or`, son « Option A ») ; une ensablée reste à retenter. Le serveur la juge en commençant une invention
  (`commencer`, `{ moule, niveau }` : 409, pour la page d'avant la mise en ligne), la page la lit pour dessiner le
  verrou (`invention`, `Margelle.tsx` : `pz-ligne-fermee`, « 1 sur 3 au Livre · à finir d'abord », un cadenas — un
  vrai bouton, qui mène à sa catégorie du Livre, `versLeLivre`, `idAuLivre`, **et le Sphinx dit pourquoi**,
  `onFerme`, `ditLeGenreFerme` : sans un mot, quatre joueurs sur cinq ne savaient pas « si c'est verrouillé ou
  cassé », ni où ils étaient arrivés — la tablée du 5 décembre 2026). **Le verrou ne s'ouvre pas en
  silence** : la fin de la dernière énigme du genre le dit (`FinDUnePartie.genreFini`, jamais pour un genre qui
  n'invente pas), et le Sphinx l'annonce en revenant (`ditLeGenreFini`, `shared/puits/dire.ts` — deux lignes de sa
  boîte sous le nom de genre le plus long, `puits-ecran.test.ts` ; `revenir` déplie alors sa catégorie et ses
  inventions). Rien ne s'écrit pour lui : il se relit de `faites`. **Une invention déjà en route se rouvre
  toujours** (par sa partie). **La quatrième corde le lit aussi** (`cordeDuSphinx`, le même soir) : elle n'invente
  que dans un genre fini, et **n'existe pas tant qu'aucun ne l'est** — `PageDuPuits.inventee` à `null`, la margelle
  une ligne de moins, `{ invente: true }` en 409 pour la page d'avant ; les trois cordes, elles, tendent les
  originaux d'abord (plus haut). Une épreuve ou un script qui veut la quatrième corde, ou une
  énigme inventée à l'atelier, tient d'abord son genre pour fini (`tenirLeLivrePourFini`, `server/test/puits-banc.ts` :
  ses écrites apprises, sans palier à rendre — mais l'expérience d'une étoile chacune dans la ligne du puits) ; une
  énigme écrite de plus dans un genre referme ses inventions à qui l'avait fini.
- **L'atelier a deux parties, se replie par catégorie, et s'en souvient**
  (`ATELIER_VU`, `Margelle.tsx`) : « Le Livre » — les énigmes écrites, par
  socle — puis « Mes inventions » (le souhait du propriétaire du 5 décembre
  2026). Une catégorie qui a des écrites et en invente y est **deux fois**, sous
  deux clés (`cleDesInventions`) : l'une ne déplie pas l'autre, et un script qui
  cherche une catégorie par son nom dit laquelle (`deplier(…, inventions)`,
  `rendu-puits.ts`). Une énigme écrite y a trois états, lus de `faites` :
  trouvée (`pz-ligne-or`), apprise (`gel` à 0 : `pz-ligne-apprise`, ses étoiles
  éteintes — elle finit sa catégorie), à retenter (`pz-ligne-sable`). Il se
  démonte à chaque énigme ouverte, et la page lui fait
  déplier celle qu'on quitte (`ouvrir`). Ce qui ne se voit pas ne se rend pas
  (règle `client.md`) : une catégorie repliée ne rend que sa ligne. Le niveau d'une
  énigme inventée se choisit (cinq boutons, `.pz-niveaux`) : il tournait au gré
  du compteur des répliques du Sphinx. **Les devinettes sont en tête**, sous
  « En route », dans une section à elles (« À deviner », `EN_TETE_DE_L_ATELIER`),
  et plus sous leur socle : sous La Lettre, le dernier, elles arrivaient après
  vingt-trois catégories (Jeanne, la tablée du 30 novembre 2026). Une recherche
  par titre aurait demandé le clavier, qui cache la moitié de l'écran.
- **Un plateau plus haut que l'écran garde son geste principal collé en bas**
  (`.pz-geste`, `position: sticky` dans `.pz-haut` — la pièce `SousLePouce` des
  autres pages) : enfant direct du plateau, ou le bloc qui le porte avec ce qu'il
  faut voir en le touchant (la phrase composée d'un sorite). « Vérifier » de la
  grille et « Conclure » des sorites passaient sous le Sphinx en 360 × 640.
- **La fin d'une énigme tient sous le Sphinx, et « Continuer » ne la quitte pas**
  (le 29 novembre 2026 : la source d'une devinette, six lignes, la faisait
  défiler de 10 px en 360 × 640, `25-strate-franchie`). Sa source y tient en
  deux lignes (`.pz-gain .pz-source`, `line-clamp`) — le récit l'a montrée
  entière ; ses gains et un Divin ne se bornent pas : « Continuer » se colle au
  bas du cadre quand la fin le dépasse (`GesteColle`, `views/puits/Pieces.tsx`),
  et ne prend son voile qu'alors — la veille d'un `IntersectionObserver` sur le
  cadre, qui défile, pas sur l'écran ; sa marge du bas le sépare de sa ligne de
  collage une fois la fin déroulée. Un écran centré (`.pz-centre` : le seuil, le
  récit, la fin) l'est en `safe center` : centré, ce qui débordait se coupait
  moitié en haut, hors d'atteinte, et le cadre ne disait défiler que de l'autre
  moitié. `rendu-puits.ts` joue au palier 24 la devinette à la plus longue
  source, puis celle au plus long titre chargée d'un Éclat, d'un trophée et d'un
  Divin (`25-strate-franchie-pire`, qui défile, son geste entier dans le
  cadre) : il cherche le tirage qui les tend (`cordesDuPalier`) et l'écrit en
  base — tirées au hasard, le défaut ne paraissait qu'une exécution sur
  quelques-unes.
- **Une corde tient sa hauteur** : deux lignes de catégorie et trois de titre au
  plus (`line-clamp`), et le nom d'une catégorie reste court — « Les sorites »,
  « Les sommes codées », « Les sarcophages » : en capitales sur une corde, les longs
  prenaient trois lignes et la margelle défilait sous le Sphinx (`22-reprendre`,
  26 px) ; coupés, ils se lisaient « Le sarcophage… ». En capitales, un mot de plus
  de douze lettres ne tient pas à côté d'un article sur les 93 px d'une corde.
  `rendu-puits.ts` dit chaque corde coupée (« coupé sur une corde »), et photographie
  une corde à 2 + 3 lignes à chaque banc (`26-pire-*`, plus bas).
- **Une énigme sans solution se gagne en le disant** (`Fiche.impossible`) :
  « C'est impossible » est un vrai coup (`{ impossible: true }`), que le serveur
  rejoue comme les autres, et la seule solution de son verdict
  (`puits-enigmes.test.ts`). Son bouton paraît sur **chaque** énigme de son moule,
  possible ou non — sinon il la trahirait ; « Un indice » de même, que le damier et
  le trait n'ont donc sur aucune —, et l'en-tête d'une énigme
  impossible ne dit pas son compte (`compteurDe` : « sur 1 » dirait qu'il n'y a
  rien à poser). Sa solution se dit en mots (`explication`).
- **Un duel** : `jouer` sert aux deux camps (l'état dit à qui c'est le tour),
  `riposte` rend un coup que `jouer` accepte, et `rejouer` les enchaîne. À
  l'écran, le coup du joueur se voit d'abord, plateau figé, puis celui du Sphinx
  (`apresUnCoup` : `avantLaRiposte`, et le plateau d'une défaite refait au hasard
  même du rejeu, `hasardDuCoup` au rang du geste). Un duel n'a pas de solution à
  rejouer : après la langue au chat, sa stratégie se dit en mots (`explication`).
  Une épreuve qui veut une corde à rejouer en demande d'autres jusqu'à en avoir
  une (`puits-routes.test.ts`).
- **« Montre-moi » : l'exemple d'un genre montre sa règle, jamais une
  solution** (le 5 décembre 2026, « j'ai pas compris comment fonctionnaient
  les gemmes, un exemple concret pourrait aider » ; `EXEMPLES`,
  `client/src/views/puits/exemples/index.ts`). Quelques scènes, une réplique du
  Sphinx chacune (deux lignes de sa boîte au plus), un toucher pour la
  suivante : une situation **fabriquée pour lui**, où se voit ce que le jeu
  cache — jamais une énigme du puits, ni une petite que le Sphinx résoudrait
  (dans un genre à astuce, ce serait la solution). La page le propose à la
  première énigme du genre sur ce téléphone, même le récit passé ou la partie
  reprise (`raconterPuisJouer`, `quizz.puits.exemples`, sous try/catch), puis
  à qui touche « Relire » : pas de sixième outil, cinq tiennent à peine. Les
  rayons : une chambre aux joyaux visibles et le trajet d'un rayon, **des
  données écrites à la main** (`client/src/views/puits/exemples/rayons.ts`) —
  la règle reste au
  serveur, qui dit un trajet (`trajetDe`,
  `server/src/core/secretsDuPuits/rayons.ts`), et `puits-ecran.test.ts` compare
  chaque scène à ce qu'il en dit. L'exemple d'un genre à secret ne montre rien
  d'une vraie partie, et ne recopie pas sa règle dans le téléphone. Un genre
  de plus entre au registre avec sa scène (un composant sans rien à toucher,
  sous `pz-ex-`), et se regarde en 360 × 640 : il prend la place du plateau,
  sous la boîte basse du Sphinx. **Ce que la page propose pour une énigme se
  demande à `exempleDe`** (`client/src/views/puits/exemples/index.ts`), jamais
  à `EXEMPLES` : un genre
  se propose une fois par téléphone, les gardiens du noir **gardien par
  gardien** (plus bas).
- **Les gardiens dans le noir : des règles qui se combinent s'écrivent, et la
  salle ne montre plus rien** (le 6 décembre 2026 ; la décision du même nom,
  `docs/architecture/decisions.md` ; l'essai et ses deux maquettes,
  `retours/2026-12-06/essai-gardiens/`). Le propriétaire avait jugé une première
  maquette « trop prévisible » — rondes et regards affichés, il ne restait qu'un
  minutage — et gardé la seconde (« c'est plus de la stratégie »). Six salles
  **écrites** au Livre (`DANS_LE_NOIR`, `shared/puits/moules/gardiens.ts`,
  niveaux 2 à 5), jamais tirées : le Sphinx n'invente ni girouette ni curieux,
  et `tirer` n'a pas bougé. Ce qui le tient. **Trois gardiens, une règle
  chacun** — de près, la case devant lui, tout gardien attrape : le rondier
  (`gardiens`, sa ronde), la girouette (`girouettes` : sur place, un quart de
  tour à chaque tour vers sa droite, toute sa rangée devant elle — pris), le
  curieux (`curieux` : s'il aperçoit le joueur sur sa rangée, il y va tout
  droit, y regarde un tour, rentre et reprend son poste). Un regard s'arrête à
  un pilier, au mur **et à un autre gardien** (`rangeeDevant`) ; `cle` scelle
  l'escalier, et y monter sans elle est un refus, jamais un pas ni une prise.
  **Rien n'est tiré au sort** : la mémoire du curieux est dans l'état
  (`EtatDuCurieux`), la signature la retient avec la clé — pas `avant` ni `de`,
  qui ne jugent qu'un croisement au tour même. **Une salle sans rien de neuf
  garde l'état de toujours, champ pour champ** (`{ ici, t, avant }`) et le même
  verdict : les trois veilles et toute salle inventée se rejouent telles
  quelles, d'où aucune règle neuve dans la corde ; `puits-enigmes.test.ts` la
  compare pas à pas à la règle d'avant, recopiée dans l'épreuve. **L'ordre du
  tour** : le joueur ; puis chaque curieux bouge selon ce qu'il savait ; puis il
  regarde, les autres gardiens à leur place d'après — s'il voit, il ira au tour
  suivant (`jouer`) ; la prise, elle, se lit de l'état seul (`priseDe`, que
  `fini` appelle) : qui, comment, et **par où** (`Prise.vues`). **Le plateau ne
  montre que le nez de chacun** (`FicheDesGardiens.noir`, `GardienVuDeDessus`) :
  ni pointillés ni rouge, à l'œil comme à l'oreille — une case voisine s'offre
  même sous un regard, la retenir dirait ce que la salle cache. Le rouge n'y
  paraît qu'**une fois pris**, sur `Prise.vues`, le temps que la salle montre
  le malheur figé (`fige`, le mécanisme de toute défaite) ; un gardien touché
  fait redire sa règle au Sphinx (`REGLES_DES_GARDIENS`, deux lignes). Les
  trois veilles gardent leur chacal, leurs pointillés et leur rouge : on y
  apprend la règle en la voyant. **D'une traite** (`Fiche.dUneTraite`,
  `ETOILES_APRES_UNE_PRISE`, `shared/puits/socle.ts`) : une défaite dans la
  partie coûte la troisième étoile — « je veux que les gens y arrivent d'un
  coup » ; gratuite, une prise devenait la façon d'éclairer la salle. Observer
  ne l'est pas, une défaite : attendre, puis « Du début ». Le Sphinx le dit à
  la première prise (`UNE_ETOILE_DE_MOINS`, ajouté par la page : avec la phrase
  de la prise, deux lignes — d'où des phrases courtes, « Pris : juste devant le
  curieux. »), et `bilanDe` à la fin. **« Montre-moi » gardien par gardien**
  (`client/src/views/puits/exemples/gardiens.ts` et son composant, à côté) :
  une petite salle fabriquée pour
  chacun, en boucle, **dont les images sortent de la règle même**
  (`imagesDe`, `ceQuIlsVoient`) — elle est à livre ouvert ; c'est le seul
  endroit où se voient, pour ces salles, ce qui prend (rouge) et ce qui fait
  venir le curieux (mauve). La page ne propose que les gardiens de la salle que
  ce téléphone n'a pas vus (`gardiens:<sorte>` dans `quizz.puits.exemples`),
  rien pour une salle où tout se voit ; « Relire » les ramène tous ; sous
  « moins de mouvement », rien n'y bouge seul, un bouton passe au tour suivant.
  Une salle de plus se choisit comme celles-là : une seule plus courte façon,
  et l'idée de la salle nécessaire pour la résoudre — l'épreuve compte les
  premières et cherche une issue sans se montrer au curieux, sans jamais écrire
  un nombre de pas. `rendu-puits.ts` (`MOULES=gardiens`) photographie les neuf
  salles, la règle redite, une prise et son rouge, et les scènes.
- **Le Sphinx d'un duel peut se tromper, et une partie garde les règles de son
  départ** (le 5 décembre 2026, les premiers retours de la production : « le PC
  est programmé pour ne pas faire d'erreur », « impossible à gagner » ; la
  décision du même nom, `docs/architecture/decisions.md`). Quand il a un coup
  qui gagne, il joue parfois autre chose (`riposteDuSphinx`,
  `CHANCE_D_ERREUR_DU_SPHINX` : de six fois sur dix au niveau 1 à jamais au 5) ;
  une défaite dit à quel coup elle a tourné, le plateau reparti (`tournantDe`,
  `Moule.peutGagner`, `ditLeTournant` — où chercher, **jamais quoi jouer**, et
  seulement si le joueur n'a ni rejoué ni rien demandé depuis : une réplique
  neuve couperait sa question) ; et « Un indice » y souffle un coup qui gagne
  (`Moule.indice` des trois duels), rien d'une position perdue. **Et la
  défaite se dit d'un mot, la victoire soufflée dit pourquoi** (la tablée du
  5 décembre 2026, quatre retours ; « je prends aussi ta recommandation ») :
  la phrase d'un duel perdu commence par « Perdu : » dans ses trois moules —
  deux lignes de la boîte, `puits-ecran.test.ts` —, et après un duel **gagné
  par un coup soufflé**, la fin propose « Tu veux savoir pourquoi ? » et dit
  l'`explication` de la fiche (`montrerLaFin`, `PuitsApp.tsx`) — sa note figée
  d'abord au serveur pour une énigme écrite (`solutionVue`), comme « la plus
  courte » d'un chemin. Jamais après une défaite, ni après une victoire sans
  indice. Ce qui le tient : **une règle qui change ce qu'un rejeu conclut se lit de la corde de
  la partie** (`Corde.regles`, `REGLES_DU_PUITS`, `shared/puits/catalogue.ts`) —
  la page dit en commençant les règles qu'elle sait jouer
  (`api.puits.commencer`, depuis `PuitsApp` : `api.ts` ne fait pas venir le
  catalogue), le serveur les écrit dans la corde d'une partie neuve
  (`commencer`, `lireUneCorde`, `cordeVue`), et les deux la rejouent sous elles
  (`ficheOuverte` rend la fiche sous ses règles : pour un duel, **une copie**
  marquée `faillible`, une seule par fiche — ses caches la retrouvent, la fiche
  écrite ne change jamais). Datée plutôt que versionnée, la règle aurait fait
  jouer à une page ouverte avant la mise en ligne un Sphinx sans faute contre un
  serveur qui le rejoue faillible. Une riposte, un départ ou un tirage de plus
  qui change prend **le numéro suivant** ; un duel de plus écrit sa `riposte`
  par `riposteDuSphinx` — `bons` fait des mêmes objets que `tous`, et un seul
  appel au hasard sans `faillible` : une partie d'avant se rejoue telle quelle
  (`puits-enigmes.test.ts`). Une épreuve qui appelle le serveur sans `regles`
  joue le Sphinx sans faute, comme une page d'avant.
- **Une case de plateau peut descendre sous 44 px, pas sous 36** : neuf pierres en rang, ou un échiquier
  de huit cases n'en a pas 44 dans un téléphone de 360 (`rendu-puits.ts` le
  mesure). Tout autre bouton garde ses 44 px.
- **Les comptes se relisent de la base dans le lot qui finit une partie, jamais
  de la mémoire** : pendant une mise en ligne deux serveurs tournent, et la
  mémoire de l'un ne sait pas ce que l'autre a écrit (`lireUne` lit le résumé,
  les comptes et la partie d'un seul aller-retour). Le lot écrit le journal, le
  résumé et les comptes sous `SI_ELLE_VIENT_DE_FINIR` : finie ailleurs entre-temps,
  rien ne s'écrit et rien ne se paie deux fois.
- **`puits_comptes` est une table, pas une colonne de `puits_profils`** : le lot
  du réveil de la campagne la relit tout entière (`lectureDuReveil`,
  `CeQueLeReveilAjoute.lecturesEnPlus`), et une colonne née après sa table
  n'existe pas encore dans ce lot-là. **Une lecture de plus du réveil ne nomme que
  des colonnes nées avec sa table** — et n'ajoute pas d'aller-retour.
- **Les montants ne s'écrivent jamais, les comptes si** (`ComptesDuPuits`) : une
  constante changée vaut pour tous à la lecture suivante, et la ligne d'expérience
  `#puits` se réécrit entière (`xpDuPuits`) à la fin de partie suivante de chacun.
  Une énigme écrite paie à sa note (`etoilesPayees`) : sa solution vue ou une
  réponse qui se sait (`SOCLES_A_REPONSE`) la fige (`gel`) — `apresUnePartie` et
  `apresLaSolution` sont les seuls à écrire `gel`.
- **Une catégorie en centaines paie léger** (`MOULES_A_PAIE_LEGERE` : les
  devinettes ; le choix du propriétaire du 29 novembre 2026 au soir) : ses énigmes
  se comptent à part (`ComptesDuPuits.legers`, ses points et ses trois étoiles),
  à `XP_PAR_ETOILE_A_PAIE_LEGERE` et `CONFETTIS_A_PAIE_LEGERE` ; elles comptent
  pour leur genre, jamais pour `trois` (L'Orfèvre, Œdipe) ni pour la piste de
  leur socle (`statsDuPuits`). Au barème des autres, les 429 devinettes payaient
  six fois les énigmes du livre. Une réserve de plus en centaines la rejoint.
- **L'Éclat se retient dans le lot avant de se tirer** (`comptes.eclat`, le jour
  de Paris) : une panne entre les deux perd le tirage du jour, jamais deux. Une fois
  par jour, à la première corde du puits résolue (`CHANCE_ECLAT_DU_PUITS`), jamais à
  l'atelier. Les pas de `payer` (expérience, trophées, Éclat) ont chacun leur filet :
  une panne se dit au journal, la partie reste gagnée, la fin suivante refait la ligne
  et les trophées.
- **Ce qui se range du puits l'est sous `#puits:…`** — `#puits:<partie>` pour les
  trophées d'une partie, `#puits:<jour>` pour l'Éclat, `#puits:rattrapage` pour un
  profil d'avant le barème —, **jamais sous le nom d'une soirée** : une soirée
  retirée n'emporterait rien du puits (invariant 11).
- **Une énigme n'est « en route » qu'à son premier coup gardé** (`aDesCoups`) :
  seulement regardée, elle a sa ligne mais ni « Reprendre » ni place dans
  `enRoute`. Huit au plus (`ENIGMES_EN_ROUTE_MAX`), la neuvième ligne passe la plus
  ancienne à `laissee` ; `commencer` n'en ferme plus aucune. Une énigme de l'atelier
  déjà en route, prise comme corde, devient de ce palier et fera descendre.
- **Un Divin descend au puits, et le puits n'en sait rien** (Hadès, le 29 novembre 2026 ;
  invariant 21) : `finir` apporte les faits d'une corde de son palier qui a fait descendre — jamais le palier de l'atelier —
  (`CordeDuDivin` : sa profondeur avant et après, son niveau, ses étoiles, sa première
  tentative), `divinsDuPuits` (`core/divins.ts`) juge, et `ProfilsDuPuits.ranger` le range
  une fois, sous `#puits:<partie>` ; la fin l'annonce à part de ses gains
  (`FinDUnePartie.divins`, `.pz-divin`). Jamais un seuil recopié ici, ni dans `shared/`, ni
  dans la doc ; son nom, lui, se dit à tous comme celui des autres Divins — il ne nomme pas
  le puits. Un fait de plus qu'un Divin lirait s'ajoute à `CordeDuDivin`, pas une règle au
  magasin (`divins-puits.test.ts`).
- **Le compagnon de la niche grandit au puits** (le 30 novembre 2026, « dans tous les
  modes de jeu, cabinet et puits compris », le propriétaire) : à la fin d'une partie,
  `enigmesQuiNourrissent` (`shared/puits/gains.ts`) compte ce qu'elle nourrit — une écrite
  dont les `trouvees` montent, une tirée résolue au puits, et à l'atelier tant que `payees`
  monte : l'atelier en tire sans fin —, retenu sous le compagnon de sa niche
  (`ProfilsDuPuits.compagnonDeLaNicheDe`) dans `ComptesDuPuits.compagnons`, dans le lot
  même de la fin ; puis `faireGrandir`, sous son filet. **Ce compteur ne se refait pas de
  ses énigmes** — la niche d'un jour passé ne se retient qu'ici : `comptesLus` le relit au
  réveil ; perdu, il ne reprendrait aucune forme (une forme ne se perd jamais), mais
  retarderait la suivante. `ProfileStore.justesAvecEux` le lit de la mémoire
  (`ResumeDuPuits.compagnons`, `puitsDuProfil`). Aucun texte que tout joueur lit ne nomme
  le puits : la niche dit « où que tu joues » (`CommentCaMarche`, `niche.test.ts`).
- **Les dix fonds de carte du puits suivent la même règle de surprise** (le 30 novembre
  2026 : un par strate, peints, de La Margelle au palier 10 à Sans fond au 500, chacun à
  l'entrée de la sienne ; Les Profondeurs au 650, dessinées de la profondeur même,
  `fondDesProfondeurs` ; le Sanctuaire du Sphinx à l'exploit Le Livre refermé,
  `EXPLOIT_DU_SANCTUAIRE` — `Fond.puits`, `{ palier }` ou `{ exploit }` ; `shared/fonds.ts`,
  règle `themes.md`) — la gerbe du Sable aussi (`gerbesMontrees`, `Gerbe.puits`, son refus
  « n'existe pas ») : le serveur dit si le puits se montre à un profil
  (`PublicProfileDetail.puitsMontre`) et chaque liste de fonds passe par `fondsMontres` —
  jamais par `FONDS` directement. Un exploit de plus qui ouvrirait un fond le lit dans
  `recompensesOf`, rangé une fois : jamais repris, même si une énigme de plus rouvre le
  livre.
- **Trois légendaires se gagnent au puits** (Dédale et Œdipe le 29 novembre 2026, Le
  Minotaure le 30, peint par la chaîne pour 0,42 $) : Dédale au palier
  `PALIER_DE_DEDALE` (250), Le Minotaure à `PALIER_DU_MINOTAURE` (500), Œdipe à
  `TROIS_ETOILES_POUR_OEDIPE` (50) énigmes écrites à trois étoiles
  (`shared/puits/gains.ts`, `docs/reference/baremes.md`). **Rangés, jamais
  dérivés à la lecture** (invariant 22) : `accorderLesTropheesDuPuits` range
  `puits:dedale`, `puits:oedipe` et `puits:minotaure` (`cleDuPuits`, `Legendaire.puits`) sous `#puits:<partie>`,
  une fois — il vérifie `recompensesOf` avant, la même clé sous une autre partie se
  doublerait —, et un seuil relevé ne reprend rien. La clé est une voie rangée
  (`PREFIXES_DES_VOIES_RANGEES`) : jamais dans `recompenses`, mais son légendaire dans
  `legendaires` (`GainsDuPuits.legendaires`, que la page montre par `LegendaireOuvert`).
  **La surprise** : tant que le puits est scellé pour un joueur qui n'y a rien fait,
  aucun texte ne les nomme ni ne les compte — `legendairesVisibles(siens, puitsMontre)`
  et `taitA` (`shared/album.ts`) les écartent comme les fonds de carte (`fondsMontres`),
  le lieu « Au puits » avec eux ; le serveur dit `puitsMontre`, jamais le client. Un
  nouveau lecteur qui énumère les légendaires pour un joueur passe par là
  (`puits-legendaires.test.ts`). L'album n'a pas de jauge pour eux : il ne reçoit pas les
  statistiques du puits.
- **Les deux thèmes du puits suivent la même règle de surprise** (paliers 100 et 250 : Le Papyrus, La Nuit du Sphinx ; `shared/themes.ts`, règle `themes.md`) : chaque liste de thèmes qu'un joueur lit passe par `themesMontres`, jamais par `THEMES` directement, et le refus d'un thème scellé dit « n'existe pas ».
- **La profondeur se récompense à l'entrée des strates** (le 30 novembre 2026, avant
  que le puits n'existe en production, `PUITS_EN_PRODUCTION`) : la corde la plus dure
  fait descendre de trois paliers et les énigmes s'inventent sans fin — tout ce qui
  tombait à la profondeur était gagné en cinquante cordes, au palier 150, et les pistes
  de genre à l'or en une semaine. Le Spéléologue (25, 100, 350), les fonds — un par
  strate, de la deuxième à la neuvième ; La Margelle reste à 10 —, les thèmes, Dédale et
  Le Minotaure sont au premier palier d'une strate
  (`strateDe(p).debut === p`, que `puits-fonds.test.ts`, `puits-themes.test.ts` et
  `puits-recompenses.test.ts` vérifient), et les tranches du QG les suivent
  (`TRANCHES_DE_PROFONDEUR`, `qg-puits.test.ts`). Une strate de plus déplacée, ou un seuil
  de plus, garde cette règle — et se décide avant l'ouverture : un fond ou un thème relevé
  ensuite se reprendrait à qui l'a (ils se relisent à chaque lecture).
- **Les exploits du 30 novembre 2026 se jugent dans `finir`, sur des compteurs de la
  ligne de comptes** : Sans filet sur `filet` (les cordes de son palier, `filetApres` ;
  une énigme de l'atelier ou d'un palier d'avant n'y touche pas), Le Chat du Sphinx sur
  `chats`, Le Livre refermé sur `trouvees` (les écrites résolues sans solution vue avant,
  `gel` différent de 0 ; le livre, `LIVRE`, compté des fiches), L'Entêté sur le rejeu
  (`r.defaites`). Un exploit neuf se paie à sa fin même sans victoire (`exploitNeuf` fait
  appeler `payer`) : Le Chat du Sphinx tombe à une langue au chat. Une strate de plus,
  lui, se juge au magasin des profils (`accorderLesTropheesDuPuits`), une ligne par strate
  sous `#puits:strate:<rang>` — le seul exploit du puits qui se regagne. **Tout champ de
  `ComptesDuPuits` se relit dans `comptesLus`** : jusqu'au 30 novembre 2026, `legers` n'y
  était pas, et au réveil les confettis des devinettes sortaient du solde jusqu'à la partie
  suivante ; un compteur oublié là repartirait de zéro à chaque réveil
  (`puits-recompenses.test.ts` redémarre au milieu).
- **Rien du puits ne se nomme dans un texte que lit un joueur pour qui il est
  scellé** : la page « Puits » de l'album se tait tant qu'il l'est et qu'il n'y a
  rien fait (règle `recompenses.md`), et la quatrième corde ne dit ni son moule ni
  son titre (`CordeDuSphinx`) — c'est sa surprise.
- **Le classement lit des fiches gardées cinq minutes, jamais la base à chaque
  ouverture** (`FICHES_DU_PUITS_GARDEES_MS`) : `byIds` va à la base pour tout
  profil que ce serveur n'a pas chargé, et la profondeur de tous, elle, est déjà
  en mémoire. Ce qui se refait à chaque lecture — rang, homonymes, masqués — est
  du calcul : gardé pour un autre, un classement ferait fuir un masqué. « Classement »
  est sur la ligne d'« Accueil » (`.pz-barre`), pas dessous : une ligne de plus, et la
  margelle défile (`rendu-puits.ts`).
- **La margelle tient en 360 × 640 à quelques pixels, au pire de ses cas** : à un
  palier, la ligne du fond (« N m sous le sable »), « Reprendre » sur deux lignes, une
  corde à deux lignes de catégorie et trois de titre, la quatrième corde et les portes ;
  sur la margelle même, « Descellé par » à la place du fond. Le 29 novembre 2026, ce
  pire cas défilait de 45 px au palier (13 à 17 px sur la margelle, le relevé de
  `22-reprendre` et `16-margelle-apres`) et de 71 avec « Descellé par » dessous — les
  portes passaient sous le Sphinx, et le banc ne le voyait qu'une fois sur quelques-unes :
  les cordes se tirent sur l'identifiant du profil, neuf à chaque banc, et il ne
  photographiait aucun palier avec une énigme en route. Depuis, tout s'y resserre sans une
  ligne de moins ni un texte plus petit (`puits.css`, en tête de la margelle : des écarts
  de 8 px, le titre à 4 px de son sourcil et de son fond, la barre dans la marge du cadre,
  la corde dessinée de 20 px, « Reprendre » à 44 px, le dessin d'un moule à 27 px — trois
  par case de sa grille), et **« Descellé par » ne se lit que sur la margelle même**
  (`!page.profondeur`, `puits-ecran.test.ts`) : à un palier, avec la ligne du fond, ils ne
  tiendraient pas ensemble. `rendu-puits.ts` cherche le pire cas — il redemande « D'autres
  cordes » jusqu'à ce que la page montre une corde à 2 + 3 lignes (`AU_PIRE`, quelques
  tirages, `CORDES_POUR_LE_PIRE` au plus) — et le photographie au palier et sur la
  margelle, le puits descellé par Léa dans la base (`26-pire-palier`, `26-pire-margelle`) ;
  à chaque photo de la margelle, il dit ce qu'il lui reste (« il reste 7 px à la
  margelle »). Une ligne de plus sur la margelle se paie ailleurs, ou la fait défiler.
- **La prochaine récompense se dit dans la ligne du fond, et le Sphinx la détaille** (le
  30 novembre 2026, « on ne voit pas venir les récompenses ») : à un palier, « N m sous le
  sable · 3 récompenses au palier 250 » — un lien (`.pz-prochain`, `ditLeProchain`) à la
  place de « N énigmes résolues », que l'atelier compte déjà —, et au toucher le Sphinx dit
  chaque cadeau, une réplique chacun (`phrasesDuProchain`, deux lignes de sa boîte au plus,
  `REPLIQUE_D_UNE_STRATE_MAX`). Pas une ligne de plus : le pire cas reste à 7 px. Sa
  cible de doigt est un halo de 13 px de chaque côté (`::before`, `inset: -13px`) :
  `rendu-puits.ts` mesure le halo sur son plus petit débord. Le calcul lit les catalogues
  (`prochainPalier`, `shared/puits/prochain.ts`) : **au serveur seulement**, la page n'en
  reçoit que le résultat (`PageDuPuits.prochain`) — le type et les phrases vivent dans
  `vues.ts`, léger. Une dérivation des règles qui ouvrent chaque chose à la profondeur,
  jamais une liste recopiée : un fond, un thème, un légendaire ou un seuil de plus à la
  profondeur s'y annonce de lui-même s'il passe par leurs constantes — sauf une piste
  neuve qui mesure la profondeur, que la fonction ne lit que pour Le Spéléologue. Rien
  d'un Divin, ni la prime de confettis des dix paliers ; sur la margelle même, la ligne
  garde le risque des cordes. `rendu-puits.ts` photographie le toucher (`24-prochain`).
- **La page du QG ne montre jamais une solution, et une énigme écrite n'y part que champ par champ** (`PuitsStore.auQg`) :
  son titre, son genre, sa famille, son niveau, son rang dans le catalogue (`n`) — **pas son nom de code**, qui disait la
  réponse de treize devinettes —, ni sa source, ni rien de sa fiche. `qg-puits.test.ts` tient la liste des clés que la
  réponse a le droit de porter, et cherche dans ses valeurs — hors titres, et hors ce qu'il compare mot pour mot : le
  nom d'un genre ou d'une famille — chaque réponse de devinette, chaque champ secret des moules à secret, chaque
  explication, et en entier chaque secret qui ne s'écrit qu'en nombres. Un champ de plus de la page entre dans cette
  liste, ou l'épreuve rougit. **Une devinette contestée n'y part que comptée** (`ContesteeAuQg` : sa clé opaque — celle
  du téléphone —, son titre, combien, la plus récente) ; ses réponses proposées, la sienne et celles que le Sphinx
  accepte n'arrivent que par « Voir les réponses proposées », qui la compte **d'abord** pour vue sur le profil que tient
  le compte d'administration — le modèle de « Voir la réponse » du Sphinx (règle `sphinx.md`) : faite, sa note se fige
  (`apresLaSolution`) ; jamais faite, elle s'ensable sur son profil (comme après la langue au chat), et le puits ne la
  lui tend plus en corde. Sans profil tenu, 409 ; celle qu'il joue en ce moment, 409 aussi — il la finirait en la
  sachant. Le journal la nomme par son titre, jamais par une réponse (`puits-avis.test.ts`).
- **Une réponse contestée se lit dans les gestes de la partie, jamais sur la parole du téléphone** (`contester`) : le
  téléphone désigne une réponse, le serveur la cherche parmi les `repond` que la partie a gardés et ne la prend que si
  le Sphinx l'a refusée — une juste aurait fini la partie, une qui brûle ne s'écrit pas. Elle se garde sous sa forme
  lue comme le Sphinx juge (`cleDUneReponse` : une par réponse et par partie, « Le Soleil » et « soleil » ne font
  qu'une), `CONTESTATIONS_PAR_JOUR` par jour de Paris, relu dans l'insertion même — l'autre serveur d'une mise en ligne
  a pu en écrire une entre la lecture et l'écriture. Une devinette ensablée se conteste encore : c'est sa fin qui le
  propose aussi.
- **Une réponse acceptée vaut pour les parties à venir, jamais derrière une partie en route** (`jugee`, `commencee_le`
  lu avec chaque partie) : une partie se juge aux réponses que le QG avait acceptées à son départ, et son rejeu ne
  change jamais — comme une graine retouchée, une réponse rendue juste sous une partie en route l'aurait gagnée à
  l'envoi suivant, par une réponse que le Sphinx avait refusée sous ses yeux, et l'écran aurait conclu autrement que
  le serveur. Les acceptées se relisent au réveil
  (`lectureDesAcceptees`, dans le lot de la campagne) et se tiennent en mémoire ; jamais au téléphone : `vue` recopie
  la fiche champ par champ, sans `acceptees`, et la fiche jugée est une copie (`avecLesAcceptees`) — la réserve, et le
  banc d'à côté, ne l'apprennent pas par la mémoire d'un module. Seule une réponse qui attend d'être relue se tranche :
  le QG n'invente pas une réponse.
- **Le pouce et la contestation ne parlent pas par la boîte du Sphinx** (`Avis.tsx`) : une réplique neuve coupe le
  scénario en cours (`ecrire`, `Coupe`), et la fin qui attend un toucher s'arrêterait là — ni solution, ni retour au
  puits. Leur merci et leurs refus se disent à leur place, sous eux (`.pz-contester-merci`, `.pz-avis-erreur`). Le
  pouce est **après** « Continuer » dans `GesteColle`, sur sa ligne (`.pz-gain > .pz-geste`, une rangée) : la fin ne
  grandit pas, et `puits-ecran.test.ts` lit toujours « Continuer » en tête de sa pièce. Il se cache avec lui le temps
  d'une question du Sphinx (`!choix`) — sa voix vit dans la vue de la fin (`FinDUnePartie.pouce`), pas dans le
  composant, qui se remonte. Une voix se range sous l'énigme écrite, sous son genre pour une inventée
  (`ouSeRangeLePouce`) ; la fin la redit, lue dans le lot qui la finit. Une voix donnée sous le nom qu'une devinette a
  quitté puis redonnée sous le neuf compterait deux fois au QG : un renommage par le script (`renommer`) se fait avant
  l'ouverture, ou réécrit `puits_avis` avec lui.
- **Des essais épuisés n'ensablent plus** (le 30 novembre 2026, le choix du propriétaire : « avoir le nombre d'essais
  que l'on veut, et pouvoir aussi sortir […] sans en dévoiler le résultat ») : `rejouer` fait repartir l'énigme à chaque
  défaite, essais comptés ou non, et seule la langue au chat la finit sans victoire. `Fiche.essais` dit désormais
  jusqu'où une corde fait descendre (`peutDescendre`, `shared/puits/socle.ts`) : trouvée au-delà, elle est résolue —
  ses étoiles (une), ses gains, sa mission, son Éclat — mais `chute` vaut 0 et la fin le dit (`FinDUnePartie.horsDesEssais`,
  « Trouvée après tes essais : tu restes à ce palier. »). Sans ce garde-fou, des essais sans fin faisaient descendre à
  coup sûr — accuser chaque suspect des menteurs l'un après l'autre. Le compteur d'une corde dit ce qu'il reste pour
  descendre (`compteurDe(…, corde)`, « 2 essais pour descendre »), puis l'essai où l'on en est (« 4ᵉ essai ») ; la
  défaite d'une corde le dit au Sphinx (`resteDit`, que le serveur ajoute au `perdu` d'une énigme à secret — une fois
  passé, sans suffixe). Les étoiles n'ont pas bougé : trois au premier essai, deux au deuxième, une ensuite.
- **Le journal distingue la langue au chat des essais épuisés** (`issue` : `chat`, depuis le 29 novembre 2026) : le
  joueur lit la même fin, `ensablee` (`FinDUnePartie.issue`), mais le QG y lit une énigme qu'on abandonne d'une qu'on
  rate. Une partie d'avant ce jour s'y compte ensablée ; depuis le 30 novembre 2026, des essais épuisés n'écrivent plus
  `ensablee` (plus haut) — le QG lit encore celles d'avant. Une issue de plus passe par `issueLue` (`shared/qgPuits.ts`) :
  une valeur inconnue ne se compte nulle part, et `SI_ELLE_VIENT_DE_FINIR` relit l'issue écrite, pas celle dite au joueur.
- **La page du QG lit d'un lot, sans jamais toucher la table** : ses trois comptes passent par l'index qui tient tout ce
  qu'ils lisent (`idx_puits_parties_qg`, `COVERING INDEX` — `qg-charge.test.ts` lit leurs plans) ; sans lui, compter de
  tout temps chaque énigme écrite aurait lu les gestes de toutes les parties. Ses jours se comptent à l'heure dans la base
  et se rangent au jour de Paris dans `partiesParJour` (Paris est à un nombre entier d'heures du temps universel) ; ses
  énigmes de tout temps se rangent par la corde (`$.id`, `$.moule`), jamais par `enigme`, qui porte la graine d'une tirée.
  Une colonne de plus qu'elle lirait rejoint l'index. Là où le puits n'existe pas, elle ne lit rien : ses tables n'y sont pas.
- **Les strates sont purement visuelles** (le choix du propriétaire du 29 novembre
  2026 au soir) : ni règle de jeu ni gain n'en dépendent — une contrainte, une porte
  ou un fossile par strate ont été proposés et écartés. Elles se lisent de la
  profondeur que le serveur dit (`strateFranchie` sur `FinDUnePartie`), jamais
  devinées. **Rien d'une strate n'ajoute de ligne à la margelle** : son nom prend
  la place du sourcil, sa carotte se pose dans le titre (en `vertical-align:
  middle` : une boîte en flex sans texte prend la ligne de base de sa première
  couche, et la carotte pendait sous le titre), sa lueur s'éteint avant les bords
  (`closest-side` : poussée jusqu'en bas, elle dessinait une boîte), et sa
  réplique tient sur deux lignes de la boîte du Sphinx
  (`REPLIQUE_D_UNE_STRATE_MAX` : sur trois, la margelle défilait de 11 px).
  `rendu-puits.ts` les photographie (`24-strate-*`, `25-strate-*`), sa profondeur
  écrite en base. Une couche vide se voyait mal sur la nuit : la sienne garde un
  mince remplissage, et la carotte un liseré clair en plus du sombre.
- **Un chemin peut se compter autrement qu'à ses coups** (`Moule.mesure`, `mesureDe`,
  `shared/puits/socle.ts` ; le scarabée, le 30 novembre 2026) : graver un signe, l'effacer, lancer
  sont des coups — « Annuler » efface le dernier signe, le serveur rejoue tout —, mais c'est la
  longueur du programme que les étoiles, l'en-tête (`compteurDe`), le bilan (`bilanDe`) et le banc
  d'essai comparent au plus court. Un moule de plus qui mesure passe par `mesureDe`, jamais par
  `r.coups`. Un lancer raté est un **refus** en mots (`executer`, sa `panne`) : il ne coûte rien et
  la liste ne le garde pas — le plateau le déroule d'abord à l'écran, image par image, puis l'envoie
  une fois (`agirTenu` : relu à chaque rendu, `agir` neuf relançait le minuteur, et le lancer).
- **Les quatre genres du 30 novembre 2026 se sont retaillés au premier rendu en 360 × 640** : un
  labyrinthe de sept rangées, une salle de pièges de neuf, des ouvertures de rayons rondes de la
  taille d'une dalle faisaient défiler la salle de 9 à 78 px. D'où six rangées au plus au labyrinthe
  (`LABYRINTHES_DU_NIVEAU`), huit aux pièges, des ouvertures en fentes de 28 px sur toute la longueur
  de leur dalle (36 px au moins sous le doigt, le plancher d'une case de plateau), le compte des
  marques des pièges dans « Marquer », et, au scarabée, des dalles de 28 px — **elles ne se touchent
  pas** : seules les cases de la tablette et la palette sont des cibles. Une rangée de plus se
  rephotographie avant d'entrer.
- **Une salle des pièges s'arme une fois par tour, et se garde** (`armer`, `ARMEES`, une centaine
  de salles) : le serveur rejoue la partie entière à chaque envoi, et la réarmer coûterait chaque
  fois son tirage. **La table d'une chambre des rayons se calcule une fois par processus**
  (`chambreDe`, `CHAMBRES`) : toutes les cachettes et ce que chaque rayon y fait — de quoi tirer
  parmi les seules cachettes que l'ensemble des rayons distingue, et dire la garantie du Sphinx.
  70 ms pour quatre joyaux en cinq sur cinq ; en six sur six, une demi-seconde du serveur bloqué à
  la première partie : une chambre de plus se mesure avant d'entrer.
- **Le souffle d'une énigme à secret se dit genre par genre** (`SOUFFLES_DITS`, `PuitsApp.tsx`) : sa
  question et ce qu'il fait à chaque souffle — la forme du mot d'une devinette, une dalle sûre des
  pièges. Un moule à secret de plus qui souffle y entre ; sans quoi il parlerait d'un mot. Le serveur
  borne les souffles des pièges par tour (`EtatDePieges.souffles`) ; la page, par partie
  (`Rejeu.indices`).
- **Les sept genres du 1er décembre 2026 ont chacun leur solveur, et le banc les tient à 400 ms**
  (`docs/architecture/decisions.md`, « Sept mini-jeux de plus ») : le parcours du socle ne passait pas. Les jarres
  tiennent deux états aux mêmes jarres dans un autre ordre pour un seul (`resoudreLesJarres` ; une
  jarre s'écrit du fond vers le haut, la dernière lettre est la couche du dessus) ; le compte se
  cherche par approfondissement (`plusCourtCompte`), et un tirage n'est gardé que si son plus court
  a **exactement** les opérations de son niveau ; les gardiens passent par `plusCourt` borné, leur
  signature ne retient que la case et le tour — `avant`, la case d'où l'on vient, ne sert qu'à juger
  un croisement au tour même, et ne change pas l'avenir. Les cadenas tirent des indices faibles puis
  ôtent ceux qui ne servent à rien (`CANDIDATS`, `CADENAS_ESSAYES`) : un indice choisi au mieux
  ouvrait le coffre en deux lectures, et le choix prenait 1,4 s au niveau 5. La balance écarte une
  question qui se lit sur une seule pesée (`luDUnRegard`) et, au niveau 5, une suite de pesées qui
  se lit de proche en proche (`deProcheEnProche`). **Leurs champs secrets** — `combinaison`, `poids`
  — ne se déclarent dans aucun type de `shared/puits/secrets/` (`puits-secrets.test.ts` les cherche
  dans les vues) : l'indice d'un cadenas nomme la combinaison essayée `tente`. Les épreuves
  (`puits-enigmes.test.ts`) recomptent chaque garantie sans la règle du moule — les combinaisons
  une à une, les poids par force brute — et comparent les solveurs à leur mesure au parcours du
  socle sur les petits tirages : un solveur plus rapide qui se tromperait de plus court fausserait
  les étoiles. **Deux pièges de mise en page** : la grille du jour et la nuit pose ses pistes en
  ligne (`gridTemplateColumns`, le côté vient de la fiche, avec la piste de 4 px des liens entre
  deux cases), et le compte est bon préfixe ses classes `pz-co2-` — `pz-co-` est au code.
- **Au fond, le niveau change la règle plutôt que la taille** (le 1er décembre 2026,
  `docs/architecture/decisions.md`, « Le niveau change la règle ») : les lampes changent de
  voisinage (`LAMPES_DU_NIVEAU`, `Voisinage`), les cruches passent au partage sans fontaine
  (`PARTAGE_DES_LE_NIVEAU`), les sabliers se jouent sans préparation (`sansPreparation`,
  `SANS_PREPARATION_DES_LE_NIVEAU`), et un damier impossible des dominos garde ses couleurs justes
  mais isole une partie boiteuse (`ISOLEE_DES_LE_NIVEAU`, `partieBoiteuse`). Ce qu'ils tiennent :
  **une énigme écrite ne se refait jamais de `tirer`** — les deux grilles de lampes de l'atelier
  l'étaient, et auraient changé de voisinage avec lui : elles sont écrites en dur (`fige`) ; **un
  niveau qui ne change pas tire ce qu'il tirait**, les mêmes appels au hasard dans le même ordre
  (une partie en route s'y rejoue) ; **la preuve d'un impossible se recompte partie par partie**
  quand le compte des couleurs tombe juste (`verifier`, et la langue au chat nomme la partie, sa
  première case comme le plateau la dit, `nomDeCase`) ; **ce qu'une règle change se cherche sous
  elle** — la carte des sabliers par paire et par règle, le partage par niveau, une fois par
  processus. Le plateau dit la règle neuve d'un coup d'œil : le dessin de ce qu'une touche bascule
  (`.pz-la-voisinage` ; enveloppée dans sa colonne, la grille perdait sa largeur et ses lampes
  tombaient à 32 px : `.pz-la-salle > .pz-la { width: 100% }`), « Laisser couler » éteint avant
  « Je commence ». Les autres genres « à astuce » changeaient déjà de règle — les cailloux, les
  grenouilles, les messages chiffrés, les sarcophages, les traversées — ou tendent des pièges qui
  demandent plus que l'astuce (le trait) : un genre de plus où le niveau 5 serait le déclic du
  niveau 1 en plus long rejoint cette liste.
- **Les photos et les textes ne disent aucune solution** : `rendu-puits.ts` joue
  la solution des énigmes pour la photographier — elle ne se montre jamais dans un
  compte rendu, un commit, ni la doc. Il ne lit rien de `server/content/sphinx/`.
