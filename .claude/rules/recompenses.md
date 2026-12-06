---
paths:
  - "server/src/core/{hautsfaits,recalcul,divins,saisons,progress}.ts"
  - "shared/{hautsfaits,legendaires,divins,saisons,badges,ecussons,profil,pistes,gains,pierres}.ts"
  - "server/src/auth/profiles.ts"
  - "server/scripts/calibrage.ts"
  - "client/src/components/{Ecusson,Trophees,Trophies,Carriere,CarriereAtlas,Niveau,Gains,Etoiles}.tsx"
  - "client/src/niveauVu.ts"
  - "server/test/{hautsfaits,legendaires,divins,eclat,eclat-hors-soiree,experience,niveaux,recalcul,saisons,saisons-relues,sphinx,ecussons,bareme,recompenses-montrees,gains,pierres,sceau}.test.ts"
---

# L'expérience, les hauts faits, les légendaires, les Divins, le recalcul

## Les fichiers

- `core/hautsfaits.ts` — les hauts faits d'une soirée, invité par invité — dérivation pure, jouée à la clôture et sur les archives
- `core/recalcul.ts` — au démarrage, relit l'historique au barème du jour (`VERSION_BAREME`) : expérience, prix, hauts faits, saisons, paliers — plus aucun Divin depuis le 21 novembre 2026
- `shared/hautsfaits.ts` `shared/legendaires.ts` — le catalogue des hauts faits (soirée, carrière en trois paliers — ceux du quiz du jour, `duJour`, et de la campagne, `deCampagne` — ceux des sentiers aussi, `surLesSentiers`, et depuis le 28 novembre 2026 les trois des parcours de thème, sur la page de la campagne (règle `sentiers.md`) —, que la clôture d'une soirée ne décerne pas ; et ceux qui se regagnent hors des soirées, `HAUTS_FAITS_DU_JOUR`, `HAUTS_FAITS_DE_CAMPAGNE` et `HAUTS_FAITS_DES_SENTIERS`, payés depuis le 6 octobre 2026 dans la ligne des paliers (`xpHorsDesSoirees`), rangés sous leur jour, leur série, leur épreuve ou leur semaine ; où se gagne chacun, une seule règle : `origineDe`, que lisent la page de l'album, les lieux des avatars et du style, et la page du profil) et les avatars légendaires qui s'en débloquent — sur la durée : une vingtaine de quiz au premier qui en décroche un ; le Sphinx, treizième, au quiz du jour, par l'une de ses deux voies (`aussi`), et huit de saison (`saison` — trois depuis octobre 2026, cinq depuis le 1er novembre 2026, à leurs fêtes de 2027, sans joker ni gardien) ; puis dix du quiz du jour et de la campagne (l'Aigle, l'Ouroboros, le Scarabée, le Coq, la Chauve-souris, la Salamandre, l'Éléphant, le Serpent, et la Chimère et Janus, qui demandent tout un ensemble — `toutes`), et neuf légendaires des soirées qu'un haut fait du jour ouvre aussi (`aussi`, `voiesDe` : la page montre la voie la plus avancée) ; et depuis le 17 octobre 2026, ceux qui ont leur joker se gagnent aussi en les gardant au bout de l'expédition — vingt d'abord, vingt-trois depuis le 18 octobre 2026 : les trois de saison y gardent l'acte 3 à leur saison seulement (`avecLExpedition`, sur la liste des vingt-trois écrite en dur, `LEGENDAIRES_DE_L_EXPEDITION` — dérivée des jokers jusqu'au 16 novembre 2026, figée pour leur survivre : la ligne `expedition:<clé>` rangée donne son légendaire pour toujours, invariant 22, `legendaires.test.ts` ; `voiesMontrees` la tait toujours : l'Expédition est effacée depuis le 31 octobre 2026, son code parti le 16 novembre ; ses parties se lisent encore, règle `campagne.md`) — ; et depuis le 25 octobre 2026, vingt d'entre eux au Cabinet de curiosités — en réveillant leur gardien au musée d'abord, en le choisissant au bout d'une traversée gagnée depuis le soir du 31 octobre 2026 (`avecLeCabinet`, `LEGENDAIRES_DU_CABINET`, la ligne `cabinet:<clé>` rangée sous `#cabinet`, `RANGEMENT_DU_CABINET` — règle `cabinet.md`), une voie que l'album dit depuis que le Cabinet est ouvert en production, le même jour (`voiesMontrees` : son drapeau repassé à non, elle se tairait) — un légendaire ou une voie de plus ne reprend rien à personne ; ce qui touche aux Divins se lit dans `core/divins.ts`, et nulle part ailleurs (invariant 21) ; et la rareté mesurée de chaque haut fait (`PART_DES_JOUEURS`), qui choisit les trois plus beaux de la carte (`plusBeaux`)
- `shared/saisons.ts` · `core/saisons.ts` — les huit fêtes (Halloween, Noël, le Nouvel An ; depuis le 1er novembre 2026, la Saint-Valentin, Pâques — qui suit la lune, `paquesDe`, `autourDePaques` —, la Fête de la musique, l'été et la rentrée, à partir de 2027 : `depuis`, `fetee`), à la date de Paris (`periodeDu`, `bornesDe`), leur légendaire et leur gerbe (`par: { fete }`, `shared/gerbes.ts`) : quelques jours de quiz du jour dans la période (`JourStore.accorderSaison`), ou une soirée qui compte ces jours-là, datée à sa première question (`laureatsDeSaison`, à la clôture comme au recalcul) ; rangées `saison:…`, hors de l'étagère et du compte des badges — et depuis le 18 octobre 2026, une expédition partie ces jours-là, qui le fait garder l'acte 3 : gardé au bout, il tombe par sa voie d'expédition, pas par un `saison:…` (jusqu'au 31 octobre 2026 ; son calendrier est parti avec elle) ; et depuis le 25 octobre 2026, la première œuvre gagnée en jouant au Cabinet de curiosités pendant la fête, qui range la saison même sous `#cabinet` (`calendrierDuCabinet`, au jour du départ de la partie ; ni un achat, ni une dorure, ni une œuvre de départ) — deux chemins que plus aucun écran n'ouvre depuis le 31 octobre 2026, l'Expédition effacée et le musée hors de la page : dans la traversée, seule la Citrouille garde un acte, l'acte I d'une traversée commencée pendant Halloween, une fois sur deux, et range la même saison quand on la choisit au bout (`choisirLesGardiens`, `GARDIEN_D_HALLOWEEN`, `shared/cabinet/traversee.ts` ; l'album ne promet le Cabinet qu'à elle depuis le 10 novembre 2026, `GARDE_A_SA_FETE`, `shared/album.ts`) — l'expédition et le Cabinet pour les trois d'octobre seulement, les fêtes à joker- `shared/timbres.ts` · `client/src/components/Timbre.tsx` · `CarnetDesFetes.tsx` — les timbres (le 1er novembre 2026) : un par fête et par année (`timbre:<fête>:<année>`, l'année de la fin de sa période, `millesimeDe` — le réveillon de 2026 donne le Nouvel An 2027), par les deux mêmes chemins que sa saison, rangé avec elle et sous la même clé (`accorderSaison` sous le jour qui l'ouvre, `laureatsDeSaison` sous la soirée) — jamais par l'expédition ni le Cabinet ; dessinés, sans image (`Timbre`) ; la fin d'une partie ou d'une soirée qui le fait tomber le montre (`PartieDuJour.timbre`, `FinDeSoiree.profil.timbre`, `TimbreGagne`) ; « Ma collection » les range dans le carnet des fêtes, à côté de l'album des trophées (`carnetDesFetes`, `compteDuCarnet`, `PublicProfileDetail.carnet`, une page par année depuis Halloween 2026, `DEBUT_DU_CARNET`) ; l'accueil le rappelle pendant la fête tant que celui de l'année manque (`ProfilDAccueil.fete`, `AccueilDesRoles`)
- `shared/ecussons.ts` · `client/src/components/Ecusson.tsx` — les écussons de savoir : les bonnes réponses d'une catégorie dans tous les modes de jeu — soirées (`Carriere.categories`), quiz du jour (`JourStore.savoirDe`), campagne : tous ses modes sauf les révisions du carnet — séries, épreuves, parcours, défis, duels (`CampagneStore.savoirDe`, la catégorie que la série a gardée de sa question) —, au bronze, à l'argent, à l'or (`SEUILS_ECUSSON`) — dérivation pure, sans expérience ; ce que chaque mode sait (`Savoir` : ses catégories, et la base de sa précision — ses QCM répondus, classés ou non), lu en une requête par mode (`savoirDesLignes`), et la part hors des soirées d'un coup (`ProfileStore.savoirHorsSoirees`) par la page du profil et par la carte ; « Ma carrière » par catégorie (`additionnerCategories`, `PublicProfileDetail.categories`) et la précision de la fiche (`ficheDe(carriere, ailleurs)` — le réflexe et le flair gardent la base des soirées) font la même addition ; les trois plus hauts sur la carte (`plusBeauxEcussons`), les douze sur la page du profil
- `shared/pierres.ts` — la pierre du niveau (le 1er novembre 2026) : dès le 30, la pastille de niveau (`Niveau.tsx`, partout où le niveau se montre, l'écran commun et sa clôture compris) et la gemme de la carte (`carte-gemme-pierre`, sertie dans le métal du cadre) prennent celle de leur dizaine — saphir, améthyste au 40, ambre au 50, les couleurs des raretés de l'album (`PIERRES_DU_NIVEAU`) ; la fin qui fait passer une dizaine la montre (`pierreGagnee`, `Gains.tsx`). Une convention qu'aucun thème ne repeint (`:root body .niveau.pierre`, plus fort que leurs `:root[data-theme] .niveau`) ; dérivée du niveau à chaque affichage, rien en base ; un fichier sans import, que la soirée télécharge avec sa pastille (`pierres.test.ts`)
- `shared/divins.ts` · `core/divins.ts` · `client/src/components/DivinDescendu.tsx` — les dix-neuf Divins (six d'origine, douze depuis le 22 novembre 2026, et Hadès, celui du puits du Sphinx, le 29 : son juge, `divinsDuPuits`, reçoit les faits d'une corde résolue du magasin du puits, règle `puits.md`, `divins-puits.test.ts`) : le nom, public ; les règles et les légendes, **secrètes**, côté serveur seulement — une légende n'en sort que mot à mot, par le Sphinx de l'accueil (`legendeDe`, le seul accès hors du module ; règle `sphinx.md`, invariant 21 réécrit le 24 novembre 2026). Depuis le 21 novembre 2026, plus aucun ne descend sur une soirée (personne n'en tenait un en production ; la décision « Les Divins quittent les soirées ») : chacun se juge sur ce que son joueur a fait seul, jamais sur un rang ni sur une salle, là où sa partie se joue — le début et la fin d'une partie du jour (`JourStore.decernerAuDebut`, `decernerALaFin`), la fin d'une tentative du défi et sa clôture, qui rattrape (`recompenserLaSerie`, `cloreLeDefi`), la fin d'une épreuve de maître, rejeu compris (`divinsDeLEpreuve`). Chaque juge appelle une fonction pure de `core/divins.ts` et lui passe des faits — jamais un seuil recopié chez lui. Un Divin ne se range qu'une fois par profil (`ProfileStore.ranger`, son `INSERT … WHERE NOT EXISTS` : sa condition tenue le reste, et chaque partie d'après l'aurait annoncé de nouveau), sous la partie qui l'a fait descendre ; sa fin l'annonce à part de ses trophées (`divins`, à côté de `recompenses` : `PartieDuJour`, `ReponseDeCampagne`, `FinDeSerie`, `ReponseDEpreuve`), par la même carte partout (`DivinDescendu`). Un mode de plus où l'un d'eux descend fait de même : sa fonction pure, son rangement sous la partie, `divins` dans sa fin, la carte — et son épreuve sur un serveur jetable, « ne redescend pas » comprise. **Douze de plus ont leur règle depuis le même jour, et ont dormi jusqu'à leur bijou, peint le lendemain** (la décision « Douze Divins de plus, leur règle avant leur bijou ») : `ProfileStore.ranger` écarte un Divin que le catalogue ne nomme pas (`divinAuCatalogue` ; `divins.test.ts` y endort Athéna le temps d'une épreuve), et un Divin de plus dormira de même jusqu'au jour où `shared/divins.ts` le nomme, son bijou livré (`divins-peints.ts`, `THEMES` de `Divin.tsx`) — sa règle se rejoue d'abord sur la production, en lecture seule : personne ne doit la tenir le jour où elle arrive. Leurs juges sont partout où une partie jouée seul finit (`divins-campagne.test.ts`, `divins-duels.test.ts`, `divins-au-dela.test.ts`) : la série, le défi, un duel — et la page du duel, à sa première lecture, pour celui qui l'a lancé (`divinsDeSaVictoire`, `DuelEntreAmis.divins`) —, une révision (`recompenserLaRevision`), une épreuve et une étape de parcours, la traversée du Cabinet (par la porte, `traverseeGagnee` : le Cabinet passe des faits, la campagne juge ; `VueDeLaTraversee.divins`), le quiz du jour. Ce qui se lit de plusieurs modes à la fois se juge au magasin des profils (`ProfileStore.divinsAuDela`), appelé à chaque fin avec ce qu'elle vient de faire (`acquis`) — sans lui, il ne relit rien : une fin qui n'y ajoute rien ne coûte pas un aller-retour. Descendus, ils comptent dans la valeur d'une collection, huit légendaires chacun, et s'y montrent avec le premier sur qui chacun est descendu, lui seul depuis le 6 décembre 2026 (le choix du propriétaire du 9 novembre 2026, les collectionneurs : règle `profil.md`) — jamais comment ni quand. **Depuis le 6 décembre 2026, un Divin descendu se dévoile à tous** : peint dans l'album de chacun, chez qui, sa légende à la demande, sa première descente annoncée sur l'accueil, et le Sphinx ne le cherche plus (règle `sphinx.md`). La liste vit chez les profils (`ProfileStore.divinsDescendus`, ses seules lignes `dv:` par l'index des badges, sans les suspendus) : tenue par `ranger` à chaque Divin neuf — qui prévient aussi le classement des collections (`divinDescendu`, `Collectionneurs.refaireLaFiche`) —, oubliée quand une soirée se retire ou qu'un profil s'en va, se suspend ou revient (`oublierLesDescentes`), relue au plus toutes les dix minutes (`DESCENTES_GARDEES_MS` : l'autre serveur d'une mise en ligne range aussi). Une écriture de plus qui retire une ligne `dv:` l'oublie de même
- `server/scripts/calibrage.ts` — combien de quiz demande chaque légendaire, combien de soirées chaque niveau, et la rareté de chaque haut fait (que `PART_DES_JOUEURS` recopie) : des bandes d'amis inventées jouent des soirées entières sur le vrai code des hauts faits et de l'expérience (`npx tsx scripts/calibrage.ts`, format réglable) — les soirées seulement : ce qui se gagne au quiz du jour, en campagne ou à sa saison n'y est pas simulé, et sa part dans `PART_DES_JOUEURS` est estimée
- `shared/pistes.ts` — les pistes : un trophée de carrière, ses trois métaux, et ce que chaque étape ouvre en chemin — laurier, gerbe, fond, thème, légendaire (`etapesDeLaPiste`, `ceQuIlOuvre`, `ditLaRecompense`) ; les maîtres des sentiers et les pages du calendrier ont la leur (`PisteAPart`). Une dérivation des règles qui ouvrent chaque chose — les gerbes, les thèmes et les légendaires disent les leurs ; les fonds n'ont qu'une fonction, leur étape est écrite ici (`ETAPES_DES_FONDS`), et `trophees.test.ts` la vérifie contre `fondsOuverts`. Une victoire au quiz du jour faisait tomber Le Laurier et un palier du Champion du jour, aux mêmes seuils sous deux noms : la piste l'absorbe (`ABSORBES`), une seule ligne partout. Rien n'y change au barème : on montre autrement ce qui existe (l'album : règle `profil.md`)
- `shared/gains.ts` · `client/src/components/Gains.tsx` — l'écran des gains, le même à la fin de chaque mode (l'écran A choisi par le propriétaire le 13 octobre 2026) — la soirée (`FinDeSoiree`, règle `cloture-et-archives.md`), le quiz du jour, la série, la révision, le défi, le duel, l'épreuve d'un sentier, l'étape d'un parcours, la traversée du Cabinet : « Ce que tu gagnes » (`CeQueTuGagnes`) — l'expérience en un total, ses parts quand il y en a plusieurs (`partsDeLXp` : « ta partie +124 · ta série de 7 jours +70 · tes trophées +175 » ; jamais un « +0 »), les confettis, le niveau, relu après la partie (`useNiveauRelu`, la barre seulement quand le serveur dit où il en est) et comparé à celui que la page a retenu en lisant le profil (`retenirLeNiveau`, `client/src/niveauVu.ts`, hors de l'écran des gains : le musée du Cabinet le retient sans le télécharger ; une page qui l'oublie tait la montée de sa première fin), sa nouvelle finition —, « Nouveaux trophées » (`NouveauxTrophees`, `tropheesTombes`) — trois au plus (`TROPHEES_MONTRES`), les exploits avant les coups du sort, les plus rares d'abord, les métaux d'une piste fondus (« L'Alpiniste · Bronze → Or »), chacun menant à sa page de l'album —, et « À porter » (`APorter`, `aPorterDesTrophees`, `emojisAPorter`) : ce que ses paliers ouvrent et les emojis de collection d'un niveau gagné, chacun son « Essayer », qui ouvre la loge avec l'objet essayé (`/profil?essayer=<clé>#<pièce>`, `essaiDemande`, `shared/loge.ts` : rien qu'il n'ait). Seul un palier dit à coup sûr ce qu'il ouvre — un exploit qui se regagne ouvre à un compte que la fin ne connaît pas. Les duels gardent leur carte du verdict : « Ce que tu gagnes » n'y paraît qu'à un niveau gagné (`GainsDeCampagne` `duel`, règle `duels.md`) ; la fin de chaque quiz d'une soirée, son expérience seule (invariant 10). `gains.test.ts` rend chaque fin et vérifie qu'elle passe par ces pièces

- `Legendaire.offert` · `LEGENDAIRES_OFFERTS` · `cleDuCadeau` (`shared/legendaires.ts`) — **les légendaires offerts** (le 26 novembre 2026 : « je voulais lui donner uniquement un légendaire en cadeau », le propriétaire, le Grand Prix gardé pour une autre) : ils ne se gagnent pas, l'administrateur les offre de la fiche d'un joueur (`POST /api/admin/profils/:id/legendaire`, `ProfileStore.offrirUnLegendaire`) — sa voie `cadeau:<clé>` rangée sous `#cadeau:<id>` (`PREFIXES_DES_VOIES_RANGEES`, son étiquette dans `etiquetteDe`, son lieu `cadeau` dans l'album), son mot dans `profile_legendaires_offerts` (pas `profile_cadeaux`, les cadeaux des compagnons), dit une fois en tête de son accueil (`AnnonceDeLAdministrateur` `legendaire`). Toujours `secret` : personne d'autre ne le voit à gagner ; jamais le prix d'un Grand Prix (`PRIX_DES_GRANDS_PRIX` l'écarte). **Un seul exemplaire** : la route refuse le second, et l'offrir à soi — essayé sur son propre profil, il ne s'offrirait plus ; le profil supprimé emporte sa voie, et il peut s'offrir de nouveau. Les trois premiers, plongée et mythologie nordique, choisis sur trois essais et tous gardés : Jörmungandr, la Baleine runique, le Dragon du drakkar — chacun sa version rare, ses matières, sa finition et son motif accordé (`motifAccorde`), comme tout légendaire (`legendaire-offert.test.ts`)

## Les pièges

- **Les mots des récompenses sont fixés, partout** (le 13 octobre 2026, avec
  l'album et l'écran des gains) : un **trophée**, tout ce qui se gagne par
  un exploit — hauts faits, paliers, prix, maîtres, ligues ; **Bronze ·
  Argent · Or**, les étapes d'une piste, et rien d'autre ; **★ ★★ ★★★**, la
  note d'une partie — le quiz du jour (`ETOILES_DE_LA_MEDAILLE`,
  `NOM_DE_LA_NOTE`, `phraseDesEtoiles` ; sa « médaille d'or » se lisait
  comme un palier d'or), les sentiers, les parcours (`Etoiles.tsx`) ; un
  **palier**, à l'écran, l'étape d'un sentier — le code garde `palierDe` et
  `clePalier` pour les métaux d'une piste. Une « médaille » ou un « badge »
  de plus rendrait l'écran confus que ce lexique a remplacé.
- **Un haut fait ou un prix de plus a sa place ailleurs.** Un haut fait
  prend sa rareté dans `PART_DES_JOUEURS` (mesurée par `calibrage.ts`) :
  sans elle, il passerait pour le plus courant de tous et ne paraîtrait
  jamais sur une carte (`hautsfaits.test.ts` la réclame). Un prix qu'une
  personne peut remporter rejoint `PRIX_INDIVIDUELS` (`core/stats.ts`) :
  sans lui, la collection mentirait (« 14 sur 20 ») — `fin-de-soiree.test.ts`
  relit les clés du calcul.
- **Un Éclat tombé sur un avatar déjà éclaté attend en réserve** (le 20 octobre
  2026) — **et d'office sous un Divin porté ou sur l'avatar par défaut**
  (🎉, `DEFAULT_AVATAR` : un compte d'avant, un emoji de collection
  redescendu — jamais choisi, la loge ne le propose pas ; le choix du
  propriétaire du 24 novembre 2026). Une seule règle,
  `eclatEnReserveDOffice` (`shared/legendaires.ts`), que lisent le tirage
  (`cibleEclatDe` rend `null`), l'aperçu de la boutique (`avatarQuiEclate`)
  et la carte de fin, qui le dit autrement (`EclatTombe`) ; `cibleEclat`,
  que lisent les écrans, rend toujours l'emoji sous un Divin. La réserve
  tient en une ligne de `profile_eclats` sous `reserve:<uuid>`
  (`PREFIXE_DE_LA_RESERVE`), tenue à part des Éclats éclatés
  (`ProfileStore.reserves`, `reserveOf`) — `eclats` ne compte, ne montre et ne
  fait briller que ce qui a éclaté, et `eclatsHors` écarte la réserve : elle
  ne compte pour La Pluie d'Éclats qu'une fois dépensée. Tout tirage passe par
  `donnerUnEclat` (la soirée comme `tirerUnEclat`), jamais par `grantEclat`
  seul, qui rend faux et perdait l'Éclat. La dépense (`PUT /api/joueur/moi`
  `eclatDeReserve`, `depenserUnEclat`) prend la mémoire avant la base, d'un
  seul tenant, et remplace la clé par l'avatar : la ligne garde sa soirée, un
  essai effacé la reprend. Définitive, donc jamais un essai de la loge ; ni
  Divin, ni avatar qu'il n'a pas (`eclat-reserve.test.ts`). Elle se choisit
  à vue : « Choisir un avatar » montre chaque case déjà éclatée, et la
  toucher ouvre l'avatar d'aujourd'hui et sa version éclatée côte à côte,
  avant « Faire éclater » (`PageDAvatars`, `Apparence.tsx` ; le souhait du
  propriétaire du 31 octobre 2026). Un Éclat s'achète aussi, cher
  (`PRIX_D_UN_ECLAT`, `acheterUnEclat`), en réserve sous `#achat:`, que
  l'économie du QG écarte des Éclats tirés comme `#don:`. Un champ qui lit
  `profile_eclats` ligne à ligne doit écarter `estEnReserve`.
- **Une réserve se dépense aussi en matière** (le 3 novembre 2026, la maquette
  « Les matières de l'Éclat » : porcelaine, corail, jade, obsidienne,
  `MATIERES_A_TAILLER`, `shared/matieres.ts` ; les quatre réunies sur un
  avatar ouvrent l'Opale, `matieresOuvertes`, qui ne se taille pas).
  `PUT /api/joueur/moi` `matiereDeReserve` renomme la ligne de la réserve en
  `matiere:<matière>:<avatar>` (`cleDeMatiere`), qui garde sa soirée : un
  essai effacé la reprend, l'Opale avec si c'était la quatrième. La matière
  portée vit dans la colonne `matiere` de la ligne de l'avatar éclaté, à côté
  d'`eteint`, et ne se croit que tant qu'il l'a (`eclatChez`, la même règle au
  serveur et au client — sinon sa version rare). Un avatar éclaté seulement,
  chaque matière une fois, jamais un Divin ni un compagnon (`peutSeTailler` :
  son Éclat ouvre sa métamorphose). Elle compte pour La Pluie d'Éclats comme
  un avatar qui éclate (le choix du propriétaire, le même jour : sa mesure
  dit « Éclats sur tes avatars ») — un seul compte, `eclatsPosesOf`, que la
  carrière, la fiche du profil et `eclatsHors` (une soirée en cours écartée,
  en base) lisent, et sa taille fait juger la piste comme un avatar qu'une
  réserve fait éclater (`depenserUnEclat`) ; `eclats` (`eclatsOf`) reste la
  liste des avatars éclatés, qu'elle ne rejoint pas — un champ qui lit
  `profile_eclats` ligne à ligne pour les avatars écarte donc
  `estUneLigneDeMatiere`, et l'Opale, qu'aucun Éclat ne paie, ne compte
  jamais. L'Éclat
  d'un joueur voyage tel quel dans le champ `eclat` — `true` ou sa matière
  (`EclatPorte`) : un `{ eclat: true }` recopié la perdait en route
  (`matieres.test.ts` relit les sources).
- **Une voie rangée n'est pas un trophée, et se filtre par une seule liste**
  (`PREFIXES_DES_VOIES_RANGEES` — `saison:`, `expedition:`, `cabinet:`,
  `timbre:` depuis le 1er novembre 2026, `puits:` depuis le 29 novembre 2026 : Dédale et
  Œdipe, règle `puits.md` —, `invasion:` depuis le 6 décembre 2026 : le butin d'une saison de
  l'Invasion, rangé sous `#invasion:<saison>` à qui a mené cinq assauts (`CLES_DU_BUTIN`,
  `InvasionStore.distribuer`) —, `estUneVoieRangee`,
  `sqlHorsDesVoiesRangees`, le 25 octobre 2026) :
  l'étagère, le compte des badges, les pistes et « le plus proche » la
  lisent. Chacun recopiait `saison:` et `expedition:` : la voie du Cabinet
  oubliée d'un seul, sa ligne serait passée pour un trophée à l'étagère, ou
  pour une piste à ouvrir. Sa tenue se lit des légendaires qu'il a, jamais
  des hauts faits que la page reçoit, qui ne la portent pas (`shared/album.ts`).
  Un préfixe de plus s'y ajoute, avec son étiquette (`etiquetteDe`) et son
  lieu dans l'album (`lieuDuHautFait`, `shared/album.ts`) : oubliée là, la
  voie du Cabinet se disait « En soirée : « cabinet:phenix » ». L'album dit ce
  que le Cabinet demande, sans jauge, d'une seule phrase pour les vingt
  (`AU_BOUT_D_UNE_TRAVERSEE` : « Au Cabinet : le choisir au bout d'une
  traversée », sans dire l'acte — le choix du propriétaire, le 10 novembre
  2026) ; jusque-là il disait le musée, que plus aucun écran ne montre
  (« compléter la salle du Rempart », « dorer… », la poussière d'or). Un
  gardien de saison n'y a pas de voie : seul celui qui garde un acte à sa fête
  dit le Cabinet, dans sa règle et parmi ses lieux — la Citrouille
  (`GARDE_A_SA_FETE`, écrit dans l'album pour ne pas tirer toute la traversée
  avec lui ; `album-des-avatars.test.ts` le compare à `GARDIENS_DE_LA_TRAVERSEE`),
  ni le Sapin ni le Bouquet final. Un gardien de plus à la traversée, ou un
  légendaire de plus à `LEGENDAIRES_DU_CABINET`, fait rougir cette épreuve
  tant que l'album et la traversée ne disent pas la même liste.
- **Un trophée réservé à certains serveurs se tait aux deux bouts**
  (`montreParLeServeur` — L'Explorateur, là où le Cabinet de curiosités
  s'ouvre depuis le 26 octobre 2026 ; là où les rencontres de l'expédition
  s'ouvraient, du 19 au 26) : ce qu'il compte vaut 0 ailleurs, il n'y tombe
  donc pas ; `hautsFaitsVus` ne le cite pas — sauf à qui en a un palier
  rangé : gagné en production au niveau d'explorateur, il s'y serait caché à
  ses détenteurs tant que le Cabinet y était fermé — jusqu'au 31 octobre
  2026 —, leur étagère le montrant
  encore (`explorateur.test.ts` démarre la production telle que le code
  la démarre) ; leur fiche ne mène alors nulle part (`ouJouer(…, cabinet)`,
  `cabinetIci`) ; l'album ne lui fait de case
  que cité (`albumDesTrophees`), sans quoi chaque collection de la
  production le compterait « 0 sur 3 ». Un drapeau du code
  (`voiesMontrees`) ne suffit pas quand la préproduction doit le montrer :
  elle sert le même code — c'est le serveur qui sait (`cabinetOuvert`, posé
  au démarrage sur `ProfileStore.cabinet` ; le crochet `statsEnPlus` de la
  porte de la campagne, qui compte ses traversées, n'est branché que là). Les
  dix-sept pistes du Cabinet en sont toutes, depuis le 4 novembre 2026
  (`auCabinet`) ; ses cinq exploits n'ont pas de jauge : l'album ne les montre
  qu'avec ses pistes, ou à qui en tient un.
- **Une piste qui change de mesure garde sa clé** (L'Explorateur, du niveau
  d'explorateur aux salles complètes du Cabinet, le 26 octobre 2026, puis
  aux traversées gagnées, 1, 5 et 15, le 1er novembre 2026 : la traversée
  avait remplacé le musée, et plus une salle ne se complétait) : ses paliers
  rangés restent à leurs détenteurs (invariant 22), et l'album les montre
  acquis au-dessus de la jauge (`etapesVues` lit les métaux rangés, pas
  seulement la valeur). Ses traversées se lisent de la base dans le lot de
  `statsDe` (`lectureDesComptesDuCabinet` : le compte du résumé de chaque
  traversée finie, que toutes les pistes du Cabinet lisent), jamais de la
  mémoire du Cabinet : l'autre serveur d'une mise en ligne a pu en finir une.
  Une traversée se gagne au choix de son légendaire, hors de toute partie :
  ses paliers tombent à ce geste — et à toute fin qu'il joue, perdue ou
  abandonnée ; rendue au QG, à sa fin suivante —, rangés sous elle (`porte.accorderLesPaliers`,
  `cleDeSerie(<traversée>)`) — sans quoi ils attendaient la fin d'une partie
  suivante ; ratés, la fin d'une partie les rattrape. Ni `VERSION_BAREME` ni
  `DURCISSEMENTS` : rien de soirée, ni légendaire ni courbe. Il vit sur la
  page « Cabinet » de l'album, avec les autres pistes du Cabinet, ses dix
  jeux, ses exploits et les défis des cartes (`PISTES_DU_CABINET`,
  `shared/pagesDesTrophees.ts`), et sa fiche mène au Cabinet, pas à une
  série (`ouJouer`, `shared/trophees.ts`).
- **Les trophées du puits du Sphinx ont leur origine, `'puits'`, et leur page de l'album** (le 29 novembre 2026, règle `puits.md`) : dix pistes (`auPuits`, lues de `Carriere.puits` — `StatsDuPuits`, que le serveur tient en mémoire par `ProfileStore.puitsDuProfil` ; L'Énigmiste et ses devinettes depuis le 30 novembre 2026, Le Virtuose et le plus haut niveau à trois étoiles depuis le 1er décembre) et sept exploits (`HAUTS_FAITS_DU_PUITS` — cinq exploits et deux coups du sort, que sa page range à part comme au quiz du jour —, une seule fois chacun, sauf Une strate de plus, rangé une fois par strate), décernés à la fin d'une partie du puits (`accorderLesTropheesDuPuits`, qui juge aussi La Légende : sa ligne d'expérience `#puits`, `LIGNE_PUITS`, une ligne à part que `ecrireXpDuPuits` réécrit entière) — jamais à la clôture d'une soirée (`paliersAtteints` les écarte). La page « Puits » de l'album, après le Cabinet, ne paraît que si le serveur cite ses trophées : le puits ouvert (`puitsOuvert`), ou déjà joué par ce profil, ou un palier rangé — scellé et jamais joué, il reste une surprise, et en production il n'existe pas (`hautsFaitsVusDe`, la mécanique du Cabinet fermé). Aucun texte que tout joueur lit ne le nomme. Leurs trophées n'ouvrent qu'une chose, la gerbe du Sable à l'or du Spéléologue (tue comme ses fonds, `gerbesMontrees`) ; et le puits donne trois légendaires, Dédale (palier 250), Œdipe (cinquante énigmes écrites à trois étoiles) et Le Minotaure (palier 500, le 30 novembre 2026), par leur voie rangée `puits:…` et leur lieu « Au puits » (`LieuDAvatar`, `shared/album.ts`) — tus à qui le puits reste une surprise (`legendairesVisibles`, `taitA`, règle `puits.md`).
- **Un trophée qu'on ne peut plus gagner se tait à qui ne l'a pas, jamais à
  ses détenteurs** (le Globe-trotter, le 10 novembre 2026, le choix du
  propriétaire) : il compte les tampons du passeport de l'Expédition, effacée
  le 31 octobre — l'album le montrait encore à tous, « 0 sur 3 », sous
  « Jouer une série », qui n'a jamais tamponné un passeport. Du 10 au
  16 novembre, le serveur ne le citait qu'à qui en avait un palier rangé
  (`montreParLeServeur`, `hautsFaitsVus`, invariant 22) ; un mode qu'on
  efface relit ses trophées de la même façon. **Puis il a quitté le
  catalogue**, avec le code de l'Expédition (le 16 novembre 2026) : aucun
  profil de la production n'en tenait un palier, compté ce jour-là — sans
  quoi il serait resté cité. Une ligne `hf:globe-trotter:<n>` restée dans
  une autre base est une tombe muette (`PREFIXES_DES_TROPHEES_PARTIS`,
  `shared/legendaires.ts`, que lisent l'étagère et le compte des badges avec
  les voies rangées) : sans son catalogue, elle se lisait à moitié — sur
  l'étagère et au compte des badges, dans aucune page de l'album —, et ne
  rapporte plus rien à sa ligne des paliers (`xpHorsDesSoirees` ne la
  connaît plus). **Retirer un trophée que quelqu'un tient reprend** son
  titre, sa vitrine, son expérience : compte d'abord ses détenteurs, et
  garde-le cité s'il y en a (`apres-l-expedition.test.ts`,
  `trophees.test.ts`).
- **Le sceau d'un légendaire se dérive, il ne se range pas** (le 9 novembre
  2026, `retours/2026-11-09/legendaires-du-cabinet.md` et la planche
  `sceau/`) : le Cabinet donnait vingt et un légendaires, un par traversée
  gagnée, et leur voie d'origine ne valait plus rien une fois le légendaire en
  main. Un légendaire qu'un raccourci donne aussi — un gardien vaincu au
  Cabinet, gardé au bout de l'Expédition — se scelle par l'une de ses autres
  voies (`estScellable`, `voiesDuSceau`, `estScelle`, `legendairesScelles`,
  `shared/legendaires.ts`) ; pas ceux de saison, dont le Cabinet range la
  condition même, ni ceux qui n'ont qu'une voie. Une règle durcie garde le
  sceau de qui l'avait gagné par son exploit (`acquis`, invariant 22), jamais
  par le raccourci. Rien en base que le réglage du profil (`profiles.sceau` :
  NULL, montré ; `cache`, masqué dans la loge — l'essai `sceau`, `shared/loge.ts`) :
  `apparenceDe` pose `sceau` sur le légendaire porté, et il voyage avec
  l'avatar (`Distinctions.sceau`, `ApparenceDeLAvatar`, `SonApparence`, les
  lignes des classements du jour, du défi et des duels) ; une page qui lit le
  profil lui-même passe par `sceauVisible` (`PublicProfile.scelles`,
  `sceauMasque`, toujours dit). L'album dit « Scellé », ou garde la jauge de
  son exploit sous « Son sceau » (`AlbumDesAvatars.tsx`). Le dessin : règle
  `medaillons.md`.
- **Durcir la règle d'un haut fait de soirée ou d'un prix, puis
  monter `VERSION_BAREME`, reprend le passé** : le recalcul remplace les
  lignes de chaque soirée (`remplacerRecompensesDeSoiree`), et ce que la
  règle neuve ne donne plus tombe — le titre, la vitrine et le légendaire
  qui en dépendaient avec. `DURCISSEMENTS` ne garde que la règle d'un
  légendaire : retiens d'abord ce que chacun avait. Les paliers, eux, ne se
  reprennent qu'avec leur soirée. Un Divin n'en est plus : rangé sous une
  partie jouée seul, il ne se relit pas, et durcir sa règle ne reprend rien
  — une ligne `dv:` restée sous une soirée d'avant le 21 novembre 2026
  (aucune en production) tomberait, elle, au prochain recalcul.
- **Une règle de Divin qui s'adoucit ne rattrape pas partout** : le quiz du
  jour relit ses jours sous `VERSION_DES_JOURS` (`relireLesJours` rejoue
  `decernerAuDebut` et `decernerALaFin`), mais rien ne relit les défis clos
  ni les épreuves — leur seul filet est la clôture de la semaine en cours
  et un maître rejoué. Adoucie, elle ne vaut donc là que pour les parties à
  venir, sauf relecture écrite pour elle.
- **Un juge de Divin se relit contre quatre raccourcis** — chacun trouvé
  en jouant les douze règles sur un serveur jetable, le 21 novembre 2026,
  et gardé par une épreuve (`divins-campagne.test.ts`,
  `divins-duels.test.ts`, `divins-au-dela.test.ts`). **Le jour d'un fait
  est celui où il s'est produit**, jamais celui où on l'apprend ni celui où
  la partie finit : un résultat lu le lendemain, une partie commencée avant
  minuit et finie après, une journée dont la dernière partie reste en route
  ne se rejugeaient plus. **Ce qui se rejoue à volonté ne prouve rien** : un
  juge ne compte que ce que son mode tient lui-même pour une preuve. **Une
  partie que personne ne finit se juge quand même** — refermée par la
  suivante, arrêtée par une clôture ou une fermeture : elle range en
  silence, sous elle. **Et ce qui s'annonce plus tard ne se range pas
  avant** : rangé en silence, un Divin ne s'annoncerait plus (il ne se range
  qu'une fois) — ce qui dépend d'un résultat attend la lecture qui le
  montre.
- **Une source d'expérience de plus doit faire juger La Légende**
  (`paliersDuNiveau`) : la clôture d'une soirée, le quiz du jour
  (`accorderPaliersDuJour`) et, depuis le 4 novembre 2026, les trophées
  d'une traversée du Cabinet (`accorderLesPaliers` et `rangerDesExploits` de
  la porte, quand ils rangent du neuf) le font ; la campagne non — qui n'y
  joue qu'elle passe le niveau 10 sans son palier jusqu'à sa prochaine
  partie du jour ou soirée close.
- **Une fête de plus prend son `depuis`, à l'année qui vient** (`shared/saisons.ts`,
  le 1er novembre 2026) : sans lui, le recalcul de l'historique — une
  `VERSION_BAREME` qui monte — l'aurait ouverte à chaque soirée passée à ses
  dates, et `relireLesJours` aux jours joués. `periodeDu` ne rend une fête
  qu'à partir de son millésime (`fetee`), et deux fêtes ne se chevauchent
  jamais (`fetes.test.ts`, vingt ans de dates, Pâques compris). Sa gerbe
  (`par: { fete }`) n'est ni une piste ni une étape (`shared/pistes.ts` l'écarte) ;
  la fin qui ouvre son légendaire la propose à essayer (`aPorterDesFetes`).
  Sans joker (`LEGENDAIRES_DE_L_EXPEDITION`, figé), son légendaire n'a ni voie d'expédition ni gardien
  (`fetes.test.ts`, `cabinet-catalogue.test.ts`).
- **Un timbre se range avec sa saison, sous la même clé, d'un seul lot**
  (`accorderSaison`, `laureatsDeSaison`) : le légendaire se gagne une fois,
  le timbre chaque année, et le jour qui ouvre la saison compte aussi ses jours
  jusqu'à lui seulement (`joursDeSaison`) — relus après coup, les jours
  d'après le faisaient tomber sous le premier. Une saison gagnée avant les
  timbres a reçu le sien au démarrage qui les a apportés (`VERSION_BAREME` 8
  pour les soirées, `VERSION_DES_JOURS` 2 pour le quiz du jour, qui relit
  maintenant les saisons de chaque jour joué).

## L'invariant 19, en entier

19. **L'expérience se mérite, et ne redescend jamais en cours de soirée.**
    En soirée, rien pour la présence, rien seul : tout se gagne dès deux
    joueurs, un podium de quiz à cinq questions, celui de la soirée à quinze
    (`SEUILS`), et un podium a toujours une marche de moins que la salle — le
    quiz du jour, lui, se joue seul, et sa partie s'arrête à 200, plus son
    bonus de série, son podium et ses hauts faits.
    L'animateur qui joue chez lui gagne comme tout le monde. Les hauts faits
    gardent leur salle de quatre (`salleHautsFaits`). Les gains d'un quiz sont
    définitifs : ce qui peut se renverser d'un quiz à l'autre attend la
    clôture. Une soirée jouée seul reste dans l'historique mais ne compte
    pas (`soireeQuiCompte`) : ni tirage de l'Éclat, ni rien de la carrière
    — écussons, fiche, paliers (`carriereDe`) —, ni soirée pour L'Habitué
    — dix « soirées » d'une question faisaient le Renard Lunaire. **Un prix
    ne rapporte jamais d'expérience** : ni ceux du palmarès (une ligne
    d'étagère, rien de plus), ni ceux remis à l'écran, prix libres compris
    (des points d'équipe, jamais le score d'un joueur) — l'un se juge sur
    une seule soirée, l'autre se donne à la main.

## L'invariant 20, en entier

20. **Les récompenses sont des dérivations des journaux**, comme le
    souvenir : quand le barème ou un haut fait de soirée change, incrémente
    `VERSION_BAREME` (ceux du quiz du jour, de la campagne et des sentiers se
    relisent sous `VERSION_DES_JOURS`, `VERSION_DES_SERIES` et
    `VERSION_DES_EPREUVES`) — au démarrage, `recalculerHistorique` relit toutes les
    soirées de l'historique avec les règles du jour, et remet à la version
    du jour les lignes qu'il ne sait pas relire (la soirée en cours, les
    paliers, le quiz du jour, la campagne, le rattrapage) : sinon il
    relirait tout à chaque démarrage. `decodeDetail`
    reconnaît le format à `v ≥ 2`, jamais à la version du jour. Une version
    s'écrit en entier (`CAST(? AS INTEGER)` dans un `json_set`) : liée en
    flottant, `{"v":6.0,…}` n'était jamais « du jour », et tout l'historique
    se relisait à chaque réveil. Et une base qui hoquette pendant la
    relecture fait échouer le démarrage — l'hébergeur le relance — au lieu
    de passer une archive pour illisible et d'en remettre les lignes au
    barème sans les avoir relues.

## L'invariant 22, en entier

22. **Durcir un légendaire, la courbe des niveaux ou le palier d'un
    portrait ne reprend rien à personne.** Les légendaires et les niveaux se dérivent à chaque lecture :
    relever un seuil suffisait à reprendre le légendaire qu'on portait, et
    ce qui en dépendait, et durcir la courbe à faire redescendre de niveau,
    finitions comprises. Une règle qui se durcit ajoute donc une entrée —
    à `DURCISSEMENTS` pour un légendaire, à `COURBES_D_AVANT` pour la courbe
    (`auth/profiles.ts`), avec un drapeau neuf dans `meta` — et n'en modifie
    jamais une : au démarrage, chaque profil retient ce qu'il avait
    (`profile_legendaires`, `profile_niveaux`), et le garde tant que la
    règle d'alors le lui donne. Une soirée retirée de l'historique emporte
    donc encore ce qu'elle avait fait tomber. Les portraits des branches se
    dérivent des paliers des sentiers (`PALIER_DU_PORTRAIT`) : monter le
    palier d'un portrait, ou durcir le seuil d'un palier qui donne un
    portrait, demande d'abord de retenir ce que chacun avait, comme
    `profile_legendaires` — et un palier validé, lui, ne se perd jamais. Et **tout
    niveau d'un profil passe par `niveauDuProfil`** (`ProfileStore.niveauOf`, `gardesOf`) : un
    seul `niveauPour(profil.xp)` oublié, et le mur afficherait un autre
    niveau que sa page.
