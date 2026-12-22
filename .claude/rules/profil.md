---
paths:
  - "shared/{carte,collection,album,avatars,proches,profil,loge,piecesDeLaLoge,compagnons,ornements,trophees,pagesDesTrophees,style,soins,trouvailles,collectionneurs}.ts"
  - "server/src/core/{carte,soins,collectionneurs}.ts"
  - "server/src/{soins,collectionneurs}.ts"
  - "server/src/auth/{profiles,profileRoutes}.ts"
  - "client/src/views/{ProfilApp,Collectionneurs}.tsx"
  - "client/src/components/{AccueilDesRoles,Pieces,Apparence,Trophees,Collection,AlbumDesTrophees,AlbumDuStyle,Gemmes,LigneDeCollection,PanneauxDuProfil,CarteJoueur,CommentIlLAEu,Identite,Atlas,AlbumDesAvatars,ProfilForm,Loge,LogeTete,RayonDesCompagnons,Niche,NicheHost,Ornements,MonCompagnon,Jardin,Trouvaille,Decorer,GalerieDesCompagnons,Cueillette,CadeauDuCompagnon}.tsx"
  - "client/src/components/{choix,ornements-peints,jardin}.ts"
  - "server/scripts/rendu-loge.ts"
  - "client/src/{nouveautes,niche}.ts"
  - "server/scripts/{rendu-niche,rendu-compagnon,rendu-accueil,rendu-carrefour}.ts"
  - "server/test/{profil,profil-atlas,profil-carrefour,profil-charge,accueil-compact,collection,ma-collection,album-des-avatars,carte,carte-du-solo,carte-savoir,carte-a-collectionner,proches,premier-haut-fait,avatars-des-pages,menu,mots-du-solo,loge,grille-avatars,compagnons,niche,ma-niche,niche-paliers,ornements-peints,trophees,style,nouveautes,jardin,soins,collectionneurs,collectionneurs-page,collectionneurs-fond,collectionneurs-index,collectionneurs-stable}.test.ts"
---

# Le profil : l'accueil, ce qu'on porte, la carte, la collection

## Les fichiers

- `client/src/views/ProfilApp.tsx` · `components/AccueilDesRoles.tsx` · `components/Pieces.tsx` — l'accueil (`/`), le profil (`/profil`) et la boutique (`/boutique`) : la même page, qui lit son adresse (`VUE`) — `LandingApp.tsx` n'est pas l'accueil : il ne sert qu'aux adresses qui ne mènent nulle part (`main.tsx`). L'accueil : un titre caché, « Accueil », le seul `h1` de la page (Hugo, la tablée du 26 octobre 2026 : l'accueil connecté n'en avait aucun ; sans profil, celui du formulaire, `titreDeLaPage` — règle `client.md` ; `connexion-claire.test.ts` relit qu'aucun autre ne s'y ajoute), puis qui l'on est en une ligne — ses confettis au bout ; touchée, elle ouvre sa carte, comme au profil (le souhait du propriétaire du 14 octobre 2026 : elle menait au profil, que le menu ouvre déjà), sans l'œil (`sansOeil` : deux ronds au bout de la ligne passaient « N XP → niv. N+1 » sur deux lignes en 360), son code venu en fond (`precharger` : les écrans du profil ne l'apportent pas) ; et « Amis » à côté, qui ouvre la feuille des amis par-dessus l'accueil (`BoutonDesAmis`, chargée en fond une fois l'accueil montré — règle `duels.md`) —, lu en léger (`/api/joueur/moi?accueil`, `ProfilDAccueil` : l'en-tête, sa série, son solde, ses sentiers — ses vies et celui qu'il avance —, d'un lot par magasin, de front : sa boutique avec ses soirées et ses vies achetées (`achatsDeLAccueil`), le quiz du jour (`JourStore.accueilDe`), la campagne (`CampagneStore.accueilDe` : son solde, ses sentiers, le défi, les duels, les mercis), chacun passant à l'autre ce qu'il a lu pour lui — treize allers-retours, et un derrière, jusqu'au 2 novembre 2026 (`profil-charge.test.ts`) ; le détail reste au profil et à la boutique, `jour-charge.test.ts`), sous elle ce que l'administrateur a fait pour lui — des confettis offerts et leur mot, son prénom changé, un merci quand une question qu'il avait signalée a servi (`phraseDuMerci`), ce qu'il a annoncé à tous et les confettis qu'elle lui a offerts —, dit une fois par téléphone (`AnnoncesDeLAdministrateur`, une carte chacune, `CarteDeLAdministrateur` ; `ProfilDAccueil.annonces`, règle `qg.md`), puis l'affiche d'une nouveauté tant qu'il n'est pas allé sur sa page ni ne l'a rangée (`AfficheDeLaNouveaute`, `ProfilDAccueil.affiches` ; depuis le 10 novembre 2026, couchée en bandeau sous 940 px de haut ou 600 de large — tous les téléphones —, entière au-delà, une tablette debout, un grand écran : `forme`, `ECRAN_COURT`, `.affiche-bandeau` — et « Nouveau » sur le gros bouton de sa page, `PastilleNouveau` ; règle `qg.md`), puis « À la une » — l'affiche montrée, elle en prend la place — et la ligne des missions du jour, à la demande, leur place gardée (`HautDeLAccueil`, règle `missions.md`), puis ce qu'on vient faire, **en lignes, tout sur un écran** (`AccueilJouer` ; le propriétaire, le 9 novembre 2026 : « J'aimerais revoir la visualisation de l'accueil pour qu'elle soit plus compacte. Je ne veux pas revoir le style car je trouve cela bien mais j'aimerais que tout soit visible sans avoir à Scroll plus bas », puis, devant la maquette et ses deux dispositions, les lignes ou les tuiles (`retours/2026-11-09/accueil-compact/`) : « Je valide les lignes, tu peux les implémenter. Suit tes recommandations ») : une carte par section (`.jouer-carte`), ses boutons dedans, un filet entre eux, une seule ligne de texte sous chaque titre — empilés, chacun sur deux ou trois lignes de texte en 360 de large, les gros boutons portaient l'accueil d'une habituée à 1096 px de haut en 360 × 640, pour 575 visibles au-dessus du menu — le quiz du jour à moitié, les duels, le Cabinet et tout « Entre amis » restaient dessous — ; il en fait 562. Rien du style n'a changé, ni un bouton, ni un nom, ni une adresse, ni leur ordre — la tablée, les rendus et les épreuves les touchent par leur nom — : chaque ligne garde la forme d'un gros bouton (`GrosBouton` — sa pastille, « À jouer » ou « À relever », prend la place du chevron : les deux serraient le titre, et « Le quiz du jour » laissait « jour » seul sur sa ligne en 360). Une soirée où l'on joue déjà d'abord, hors des cartes (« Revenir chez Hugo » ; sur un téléphone de moins de 720 px de haut, elle prend la place d'« À la une » le temps de la soirée, `.accueil:has(.gros-principal) .une-cadre` : avec elle, 39 px passaient sous le menu en 360 × 640, et l'on revient là pour retourner jouer, pas pour la boutique — elle y prend de même la place de l'affiche d'une nouveauté, depuis le 10 novembre 2026, `.accueil:has(.gros-principal) .affiche` : la pastille « Nouveau » de son bouton reste, et l'affiche revient après la soirée) ; puis, sous « Seul », la campagne (`boutonDeLaCampagne` : le sentier qu'il avance, puis ses vies ; il ouvre la campagne sur ses sentiers, jamais un sentier seul — sauf quand son carnet a des questions à revoir : elles passent devant, pastille « À revoir », et le bouton ouvre le carnet (`SentiersDAccueil.aRevoir`) ; une épreuve laissée en route passe encore devant elles), le quiz du jour (`boutonDuJour` : sa série d'abord, « Série de 12 jours » — c'est elle qu'on vient tenir, et sa pastille dit déjà « À jouer » —, sans série « Dix questions pour tous », joué « Joué · série de 13 jours », sans pastille ; pendant une fête dont le timbre de l'année lui manque, « 🎃 Un timbre à gagner », règle `recompenses.md`) et le défi de la semaine (`boutonDuDefi`, lu dans `ProfilDAccueil.defi`, que `CampagneStore.defiDAccueil` remplit pour tout profil, compté comme son classement — règle `campagne.md` : combien l'ont relevé, « À relever », ses bonnes réponses, « À finir », sa place une fois relevé ; il ouvre sa page) — **deux lignes de la carte, toutes deux sous les yeux, chacune sa pastille** : au troisième onglet de la campagne, beaucoup ne savaient pas que le défi existait (le propriétaire, le 19 octobre 2026), et une tuile à deux onglets fins l'a montré à côté du quiz du jour, sans prendre un bouton de plus, jusqu'au 9 novembre 2026 (`JourEtDefi`, la maquette `retours/2026-10-19/jour-et-defi/` : le quiz du jour ouvert d'office, un point d'or sur l'onglet de ce qui attendait) ; en lignes, les deux tiennent dans la place de la tuile, et le défi se voit sans onglet à toucher — la décision du 19 octobre, tenue autrement. La tuile s'en est allée, ses règles avec elle (`.jour-defi`), et le point d'or d'un onglet (`point`, `Onglets.tsx`), qui n'avait pas d'autre lecteur ; le bouton de la campagne ne parle plus du défi —, les duels sous eux (`boutonDesDuels` : un duel qu'il a lancé et que l'autre vient de jouer passe devant tout — sa ligne s'allume d'or, pastille « Résultat » (`GrosBouton` `allume` : dans la carte, son or sans son halo, qui mordrait sur ses voisines), et une bannière tombe une fois en haut de l'accueil (`BanniereDuResultat`) —, puis un défi qu'un ami lui a envoyé — qui le défie, et combien l'attendent, blanc sur rouge, comme des messages (`GrosBouton` `compteur`, le souhait du propriétaire du 12 octobre 2026 : la pastille dorée « 3 défis » se fondait parmi « À relever » et « À jouer » ; à cheval sur le coin en haut à droite d'un gros bouton, il se pose dans la carte sur l'épaule de la pastille ronde, comme celui de « Profil » dans le menu : au coin, il passerait sur la ligne du dessus) —, puis son duel laissé en route, sinon ce que sa semaine attend encore de lui, tant qu'il lui reste des duels à jouer pour sa récompense de lundi — « Encore 3 duels pour ta récompense » —, sa ligue et sa cote à la suite ; sa récompense acquise, sa ligue et sa cote, et à la suite ce que lundi lui versera ; son blason dès son premier duel — règle `duels.md`), le Cabinet de curiosités là où le serveur l'ouvre (`cabinetIci()`) — sa traversée en route, « Acte 2 sur 3 · 4 cœurs » et « En route », sinon ce qu'on y gagne, « Un légendaire au bout » (`boutonDuCabinet`, `ProfilDAccueil.cabinet`, `CabinetStore.accueil` puis `accueilDuCabinet`), de la mémoire seule : pas un aller-retour de plus, et une traversée pas lue depuis le réveil n'en dit rien (règle `cabinet.md`) — ; puis, sous « Entre amis », une carte coupée en deux (`.jouer-carte.jouer-duo`) : « Créer un salon » et « Rejoindre une soirée » côte à côte, leur nom seul sous 720 px de haut — leur ligne cachée à l'œil, encore lue par le lecteur d'écran, qui dit le même bouton à toutes les tailles —, leur ligne au-delà. Pas de « J'anime » pour un profil — « Créer un salon », puis « Mes quiz » et « Compte » au menu, en tiennent lieu : seule une console ouverte ici sans profil le garde (`JAnime`, au-dessus de « Me connecter »). **La ligne d'un bouton se dit en deux temps** (`LigneDuBouton` ; `GrosBouton` `suite`) : `detail`, l'essentiel — ce qui l'attend là, en une trentaine de caractères, qui tiennent à côté d'une pastille en 360 de large — ; `suite`, ce que la phrase ajoute, morceau par morceau, chacun avec sa ponctuation. Sur l'accueil, la feuille ne montre que les morceaux qui tiennent **entiers** sur la ligne — une rangée `flex-wrap` haute d'une seule ligne (`.gros-a-suite`, `.gros-essentiel`, `.gros-suite`) : jamais une phrase coupée au milieu d'un mot —, et le lecteur d'écran lit toute la phrase ; au carrefour du profil de même (`.profil-boutons`) ; ailleurs — le Cabinet —, elle passe à la ligne comme avant. Une phrase d'avant dont le début disait déjà l'essentiel est restée, coupée à ses jointures (« Ligue d'or · cote 1084 » | « · +30 confettis lundi », sa récompense de la semaine acquise ; « 9 joueurs l'ont relevé » | « · jusqu'à dimanche » ; « Défie qui tu veux » | « , ou Automate » | « : monte de ligue » ; un bouton fermé, « En maintenance » | « : reviens un peu plus tard ») — sauf celle des duels tant qu'il reste des duels à jouer pour la récompense de lundi, retournée le 10 novembre 2026 : « Encore 3 duels pour ta récompense » | « · ligue d'or » | « · cote 1084 » (à la suite de la ligue et de la cote, la relance ne se lisait sur aucun téléphone : le piège, plus bas) ; les autres ont pris les mots de la maquette : la campagne, « Palier 5 de la forêt » | « · 12 vies » (« Vers le palier 5 de la forêt · 12 vies » avant), « Une série sans fin, des portraits » | « à gagner », une épreuve laissée, « Épreuve en cours » | « · 12 vies » | « · palier 5 de la forêt » ; le défi relevé, « Relevé · 4ᵉ place sur 10 » | « · 8 bonnes réponses », que personne n'a encore relevé, « À toi d'ouvrir le bal » | « · jusqu'à dimanche » ; le Cabinet, « Un légendaire au bout » | « · trois actes, trois gardiens » ; « Tu lances les quiz » | « : tu joues, ou tu animes » ; « Code ou QR de l'hôte ». **Tout se règle par des variables posées sur `.accueil`** (`client/src/styles.css`, le bloc « L'accueil compact », en fin de feuille : ses règles départagent à égalité celles qu'elles resserrent ; seul l'accueil d'un profil porte `.accueil`, et les gros boutons du Cabinet gardent leurs mesures, et le carrefour du profil a son propre bloc, aux mêmes mesures (`.profil-carrefour`)) : `--accueil-rang`, la hauteur minimale d'une ligne — 48 px, une cible de doigt —, `--accueil-icone`, `--accueil-titre`, `--accueil-detail`, `--accueil-plafond`…, à trois pas de hauteur d'écran : le petit téléphone, un écran moyen (`min-height: 720px`), un grand (`820px`), où le haut — soi, « À la une », les missions — reprend ses tailles d'avant, sauf quand quelque chose s'ajoute à la page (`:has(.gros-principal, .lendemain, .installer, .annonces-admin, .affiche)` : il reste moyen — chaque pixel qu'il reprendrait pousserait d'autant « Entre amis » vers le menu). L'affiche d'une nouveauté, couchée en bandeau, est un peu plus haute qu'« À la une » dont elle prend la place : quand elle s'y montre, la page se resserre de deux pixels entre ses blocs plutôt que de défiler (`.accueil:has(.affiche-bandeau)` : `--accueil-ecart`, `--accueil-serre`, sous 820 px de haut — un grand écran a la place) ; et « Nouveau », sur la ligne d'une page à l'affiche, perd son étincelle sous 412 px de large (`.accueil-gestes .pastille-nouveaute .icon`) : avec elle, « Le Cabinet de curiosités » passait sur deux lignes à côté de sa pastille, et sa rangée, plus haute que les autres, poussait « Entre amis » sous le menu. La page prend la hauteur de l'écran au-dessus de la barre du menu (`body.avec-menu .accueil`, `min-height: min(calc(100svh - 72px - env(safe-area-inset-bottom) - var(--haut-du-bandeau, 0px)), var(--accueil-plafond))` : `min-height: 100dvh`, sous le retrait que la barre pose sur le corps, la faisait toujours défiler de la hauteur de la barre ; `svh`, pas `dvh` — la barre d'adresse du navigateur dépliée, tout tient encore ; passé le plafond, 800 px, les lignes seraient plus hautes que les gros boutons d'avant : la page s'arrête là, le fond continue), et ses lignes, élastiques, se partagent ce qui reste : `flex: 1 0 auto` à partir de leur minimum, chaque section prenant la part de ses lignes (`--jouer-part`, posée en style par `AccueilJouer` : une par ligne, 1,2 pour « Entre amis »). Ce qui s'ajoute les resserre d'abord ; la page ne défile que si leur minimum même ne tient plus. La place gardée du haut (`.haut-en-chemin`, règle `missions.md`) lit les mêmes variables que « À la une » et la ligne des missions : rien ne saute quand elles arrivent, à aucun pas ; et la ligne de soi garde d'avance la hauteur de son avatar bordé (`.accueil-tete`, 1,9 em d'avatar : lui et ses deux marges) — la bordure de ligue se pose après la page, et la ligne grandissait sous le doigt, de 8 px sur un grand écran, où rien d'autre ne la tient. Ce qui tient ne se voit qu'au navigateur : `server/scripts/rendu-accueil.ts` le mesure — et suit, image par image, où tombe la première section pendant que la page se charge (« LES BOUTONS ONT SAUTÉ ») —, `accueil-compact.test.ts` garde la structure, les mots et la feuille (les pièges, plus bas). Le profil (le choix du 5 octobre 2026, du 11, puis du 12 octobre), épuré (le souhait du propriétaire du 12 octobre 2026 : « un bouton pour s'habiller, collection, soirée et carrière ») : soi-même en tête — la ligne de l'accueil (`IdentiteLigne`), qui ouvre sa carte comme la salle l'ouvre en touchant son nom (`onCarte`, `/api/joueur/carte`), l'œil au bout —, puis quatre gros boutons (`GrosBouton`, celui des lignes de l'accueil, ici aussi en lignes dans une carte depuis le 10 novembre 2026 — empilés à leurs mesures d'origine, ils faisaient un écran et demi : le piège « Le carrefour du profil », plus bas) : « M'habiller » (le compteur rouge de ce que la loge a de neuf depuis son dernier passage, `compteur`, `nouveautesDuProfil` — la loge s'ouvre alors sur la première pièce qui en a, `premierePieceNeuve`), « Ma collection » (sa jauge et son compte, `jauge`, `compte`), « Mes soirées », « Ma carrière ». Ni carte, ni thème, ni gerbe sur la page : un vestiaire les y étalait, puis la loge y fut posée le même jour, et sa grille d'avatars repoussait la collection de plusieurs écrans. « M'habiller » ouvre **la loge** sur son écran (`components/Loge.tsx`, la maquette 1 validée le 12 octobre 2026 ; « ← Mon profil », son titre) : tout ce qu'on porte au même endroit — sa carte collée en tête (`.loge-collante`), telle que la salle la voit, son fond porté la tapisse, et, dessous, son niveau suivant et ses confettis (`XpMince`) —, puis les six pièces en onglets sur une rangée, « La salle voit » — l'avatar (`#avatar`, d'office : le rail de ses calques — l'avatar, sa version, sa finition, sa bordure et son motif, son sceau —, puis la grille du calque ouvert, ses avatars d'office, ceux qu'il a seulement), le titre (`#titre`), la vitrine (`#vitrine`), le fond (`#fond`) — puis « Toi seul » — le thème (`#theme`), la gerbe (`#gerbe`) —, les petits titres au-dessus disant qui les voit (`PIECES_DE_LA_LOGE`, `shared/piecesDeLaLoge.ts` ; une ligne sous la rangée le redisait pour chaque pièce, l'œil devant — `QuiLaVoit` —, jusqu'au 17 novembre 2026 : « pas besoin de mettre du texte à chaque fois, ça doit être compréhensible et intuitif. Ça fait perdre de la place pour rien. Ça vaut pour tous », le propriétaire ; la plaque, que les autres voient sous « Toi seul », a son œil sur son onglet), et le panneau de la pièce ouverte. Une pièce n'est pas un écran à elle : son adresse (`#titre`) ouvre la loge sur elle. Sa tête — la carte, la rangée, qui le voit — vit à part (`components/LogeTete.tsx`, qui n'importe que les six pièces, jamais `shared/loge.ts` ni un panneau) : l'écran la montre dès qu'il a le profil, à la place exacte où la loge la reprend (`LogeEnChemin`), et seul le panneau attend son code (`profil-atlas.test.ts` compare les deux cartes). Un toucher **essaie**, rien ne s'enregistre : la carte montre l'essai (« Aperçu »), la case essayée a son pointillé, la portée sa coche, et une barre prend la place du menu — ce qu'on essaie, « Annuler », « Porter » (`BarreDEssai`) —, qui envoie tout l'essai d'un seul `PUT /api/joueur/moi` : le serveur valide chaque champ avant d'écrire, tout passe ou rien, et son refus se dit dans la barre (`loge.test.ts`). La barre partie, le focus revient au panneau. Sa carte se touche (le retour d'un joueur du 14 octobre 2026 : « cliquer sur la carte pour l'afficher en grand ») : un bouton tendu sur elle, le bouton de ses tenues au-dessus (`.loge-carte-ouvrir`, `.loge-tenues` ; « Version rare » jusqu'au 26 novembre 2026), ouvre sa carte entière (`CarteJoueur`, à la demande), retouchée de l'essai et de rien d'autre (`carteAvecLEssai`, `shared/loge.ts` : l'avatar, sa finition, son Éclat, sa bordure, le titre, la vitrine, le fond ; sous un Divin, sa bordure aussi depuis le 22 novembre 2026, et la finition telle que le serveur la lirait — sa propre lumière en « Auto », `finitionSur`, règle `medaillons.md`) — « Aperçu de ta carte », « Porter » à son pied (`retouche`, `pied`) ; avant ses panneaux, la page ouvre la carte portée (`LogeEnChemin` `onOuvrir`), et les deux têtes restent identiques au pixel (`profil-atlas.test.ts`). Un essai pas porté ne se perd plus en silence (le même retour) : la loge pose sa garde sur la page (`GardeDeLaLoge`, `components/choix.ts` — la page n'importe rien de `Loge.tsx` ; `gardeDeLEssai`), qui la demande avant chaque sortie — « ← Mon profil » et les liens vers ailleurs (`quitter`, `surLaLoge`, `suivreUnLien` ; vers une autre pièce, l'essai suit), le retour du navigateur (la loge reste à l'écran le temps de la question, son entrée d'historique revient si l'on reste : `entreeDeLaLoge`) : « Porter avant de partir ? » — « Porter », « Partir sans », « Rester » ; recharger ou fermer l'onglet, `beforeunload`. Les règles de l'essai sont pures (`shared/loge.ts` : `essayer` — un emoji ôte le légendaire, toucher ce qu'on porte retire l'essai —, `avecLEssai` pour la carte, `lignesDeLEssai` pour la barre) ; le thème essayé habille toute la page (`essayerTheme`, `finirLEssai` : règle `themes.md`). « Nouveau » : ce que chaque pièce a gagné depuis le dernier passage (`ceQuIlAPorter`, `nouveautes`, `retenirLesVus`), retenu par le serveur pour tous ses appareils (`profile_loge_vus`, `PublicProfileDetail.vusDeLaLoge`, `PUT /api/joueur/vus` ; sur le téléphone jusqu'au 14 octobre 2026 : vu sur l'ordinateur, il se redisait nouveau sur le téléphone, et seule la page du profil savait le compter) — la première fois qu'un profil paraît, tout ce qu'il a est déjà vu (`retenirLesPremiersVus`, aussi depuis la boutique, et `GET /api/joueur/nouveautes`) ; la page garde ce que la loge vient de retenir (`onVus`), et rien ne repart quand rien n'a changé (`memesVus` : sans cette garde, chaque profil rendu renverrait la même retenue). Le neuf se compte en rouge, blanc sur rouge comme les défis reçus (le souhait du propriétaire du 14 octobre 2026 : « un petit indicateur rouge, un peu comme les notifications de duels ») — un haut fait neuf, titre et vitrine à la fois, une fois (`compteDesNouveautes`, `shared/piecesDeLaLoge.ts`, sans catalogue) : sur « Profil » dans la barre du menu de chaque page qui l'a (`MenuBarre` `nouveautes`, `.menu-compteur` — le profil et la boutique le recomptent sur leur détail, l'accueil, « Mes quiz » et « Compte » le demandent au serveur une fois montrés — le QG n'a plus cette barre —, `useNouveautesDuMenu`, `client/src/nouveautes.ts`, le dernier compte de l'onglet en attendant), sur « M'habiller », et d'un point rouge sur la pièce qui a du neuf (`.loge-neuf`, « , du nouveau » au lecteur d'écran), qui s'éteint dès qu'on l'a regardée — la pièce ouverte en arrivant est regardée —, ses cases restent marquées le temps de la visite ; la tête d'avant ses panneaux n'en montre aucune : elle ne sait pas encore ce qu'il a vu. **Ce qui se compte en rouge se trouve en suivant le rouge**, jusqu'à sa case (le retour du propriétaire du 15 octobre 2026 : un nouvel avatar, la pastille sur « Profil », sur « M'habiller » et sur l'avatar — pas sur sa rareté, et la grille s'ouvre sur la page de ce qu'il porte : « plus de pastille à suivre ») : dans la pièce « Avatar », la gemme d'une page qui garde un avatar neuf a son point, tant qu'on n'y est pas (`Gemmes` `neuve`, `.gemme-neuf`, « , du nouveau ») — quittée, la page le reprend, ses cases étant toujours marquées ; un Éclat neuf (`eclat:🐸`) marque l'avatar où il est tombé, toutes les formes d'un compagnon (`avatarsNeufs`, `shared/loge.ts`) ; une bordure sertie (`bordure:or:sertie`) marque sa ligue (`bordureNeuve`) — les deux se comptaient sans rien marquer ; et la finition, la bordure, le point des cases, tout est du même rouge (en or, il se fondait dans l'anneau d'or de la pastille montrée). Une nouveauté de plus dans `ceQuIlAPorter` a sa marque dans son panneau, et sa page sa gemme : `nouveautes.test.ts` essaie chaque clé de la pièce « Avatar » d'un profil qui a tout. Six pages, une par pièce, chacune sa carte en tête, l'avaient précédée (le 11 octobre 2026) : on n'y voyait pas le reste de la tenue, et chaque toucher enregistrait — on essayait pour de bon ; avant elles, trois tuiles rangeaient ce qu'on porte par écran, et l'on devinait laquelle changeait son titre. Chaque panneau dit ce qu'il range (« Mes titres », « Mes trophées » — « Mes hauts faits » jusqu'au 13 octobre 2026, le mot de l'album et des fins de partie depuis —, « Mes fonds », « Mes gerbes ») ; la vitrine d'office y est une option, en tête de la liste, comme « Aucun » parmi les titres : un bouton qui ne paraissait qu'une vitrine choisie partait sous le doigt qui le touchait. « Ma collection » (`#collection`, une ligne à son adresse, `#collection-themes`), « Mes soirées » et « Ma carrière » ont chacun leur écran, « Mon profil » en tête. Les écrans où l'on choisit ne montrent que ce qu'on a — finitions, fonds et gerbes compris : fermés au milieu des siens, ils mêlaient le profil et la collection (le 11 octobre 2026) —, puis « N autres à gagner » vers leur ligne de la collection — le même lien sous chaque pièce, « N à gagner : où ? » (`AGagner`, `components/LigneDeCollection.tsx` ; le titre y mène à l'album des trophées, le thème aux thèmes qui ne se vendent pas) ; la collection tout le reste et où le gagner — on n'y porte rien, et ses gerbes y éclatent au toucher, même à gagner (`AlbumDuStyle`). `ANCIENNES` mène les adresses d'avant (`#avatars`, `#style-…`, `#carte-…`, `#trophees`) à la page qui les a reprises — `#carte` et `#style`, au profil, où la carte se touche ; « ← » revient à l'écran d'où l'on vient (`DEPUIS`), et un lien d'un écran vers un autre passe par la même porte (`suivreUnLien`). Les écrans, la boutique, les panneaux de la loge, le total de la collection et le compteur rouge de « M'habiller » sur leurs boutons (`apercusDesTuiles`) viennent à la demande (`PanneauxDuProfil`) : leurs catalogues alourdissaient l'accueil anonyme, qui partage ce fichier. Sur la page du profil — ses écrans, le compte de sa collection — et la boutique, ils partent dès que `ProfilApp.tsx` s'exécute, sans attendre la réponse du profil — sur un appareil neuf, elle les faisait attendre un aller-retour de plus. L'accueil d'un profil ne les fait venir qu'en fond, une fois montré, avec la campagne et le quiz du jour (`precharger`) : demandés dès le profil lu — ou dès la page, sur un téléphone qui en avait déjà montré un —, leurs douze morceaux passaient devant son premier écran, qui n'en montre rien. Les faire partir avec le code de la page, pour la boutique et les écrans (`main.tsx`), essayé le même jour : ils arrivaient 190 ms plus tôt, et l'écran utile ne gagnait rien — ces écrans attendent le processeur (exécuter les panneaux, dessiner leurs listes), pas le réseau. Sans profil ni console, un refus de connexion propose la porte des comptes d'avant (« Un ancien compte d'animateur ? Connecte-toi ici », `/connexion?next=/compte`). Un profil qui naît ou se connecte sur l'accueil le trouve en haut (`window.scrollTo(0, 0)` dans le `onDone` de `ProfilForm`, comme `ouvrir` et `revenir`) : le formulaire et l'accueil sont la même page, qui gardait le défilement du code de secours — en 360 × 640 à 130 %, après « C'est noté », l'accueil s'ouvrait au milieu, sa ligne au-dessus du bord (la tablée du 25 octobre 2026, `connexion-claire.test.ts`). La barre du menu (`MenuBarre` : Accueil · Mes quiz · Profil · Boutique · Compte — rien ne passe dessous, pas même la fiche que la page fait défiler jusqu'à soi : `scroll-padding-bottom`) sur ces pages, « Mes quiz » et « Compte » — qui s'ouvrent par le profil (`ouvrirParLeProfil`), et dont le Compte parle du profil quand l'espace est le sien (`parLeProfil`)
- `client/src/components/Apparence.tsx` · `Trophees.tsx` · `shared/proches.ts` — ce qu'on porte, dans les panneaux de la loge : ses avatars (`MesAvatars`, la maquette 1 validée le 12 octobre 2026, et « pas reprendre ce qu'on a déjà », le propriétaire) — les gemmes de l'album de « Ma collection », les mêmes (`Gemmes`, `components/Gemmes.tsx`, que l'album partage) : les offerts — les emojis de l'inscription, à tous, une pierre grise —, puis chaque rareté où il a quelque chose, chacune son compte (`pagesDeLaLoge`, `sesPagesDeLAlbum`), aucune quand il n'a qu'une page — un nouveau venu, ses offerts : « Offerts 24 », seule, ne choisissait rien et prenait 62 px, et sa grille se nomme alors elle-même (le 26 novembre 2026) —, une rangée jusqu'à cinq, deux au-delà — trois et trois, quatre et trois (`.gemmes.gemmes-loge` : à classe seule, la règle de `.gemmes`, plus bas dans la feuille, l'emportait, et la sixième restait seule dessous) —, ouvertes sur la page de ce qu'il porte (`pageDuPorte`) — quatre familles (légendaires, portraits, compagnons, emojis) les rangeaient quand l'album les rangeait en raretés, et l'on ne se retrouvait pas d'un écran à l'autre (le 13 octobre 2026) —, puis la grille de ce qu'il a sur la page (`PageDAvatars`, sans état) : chaque case dessinée par `Avatar`, sans finition ni emoji dessous en attendant son dessin ; un toucher essaie, rien d'autre — ni fiche, ni « Le porter » : la carte en tête le montre, la case a son halo d'or (`essaye`), celle qu'il porte garde sa coche (`porte`), et les cases restent où elles sont, le focus avec ; ni cadenas ni fantômes — des cadenas rayés finissaient chaque rangée jusqu'au 13 octobre 2026 : ce qui reste sur la même page de l'album se compte sous la grille, « 13 avatars communs à gagner : où ? », qui y mène (`#collection-avatars-commune` ; les offerts, à tout l'album ; rien sous les Divins, qui ne disent pas comment). Trois onglets à titres, l'accordéon des branches et une fiche sous chaque case l'avaient précédée : on lisait des titres avant de voir un avatar ; les fiches — un avatar en grand, le reflet au doigt, et comment l'obtenir — vivent dans l'album de « Ma collection », qui ne fait que montrer (`AlbumDesAvatars` : il importe `Legendaire` et `Divin`, que l'accueil anonyme ne télécharge pas — la collection vient à la demande). Au-dessus, **le rail de ses calques** (le 26 novembre 2026, la maquette `retours/2026-11-26/la-piece-avatar/` : « calques + tenues c'est le top », le propriétaire ; `RailDesCalques`, `PieceDeLAvatar`, `Apparence.tsx` ; ses règles pures dans `shared/loge.ts` : `calquesDe`, `calqueDeLEssai`, `calquesNeufs`, `calqueDOuverture`) : Avatar, Version (dès son premier Éclat — éteint, pas parti, sur un avatar qui n'a pas éclaté : le rail ne saute pas sous le doigt), Finition, Bordure, Sceau (dès un légendaire scellé — éteint de même sur un avatar qui n'a pas son sceau, `sceauARegler`, `shared/loge.ts` : il montrait alors le premier de ses scellés, le Phénix à côté d'une Comète sur la carte — « le sceau ça garde le légendaire précédent », le propriétaire, le 5 décembre 2026 ; ouvert sur un tel avatar, la pièce rend la grille des avatars, `PieceDeLAvatar`) — chacun l'aperçu de ce qu'il porte — « Avatar » et « Sceau », l'avatar de la carte tel quel, dans sa version (`sonAvatar` : d'origine, le Phénix orange sous le Phénix de glace de la carte se lisait comme un autre avatar, le retour du même soir ; un aperçu de plus qui montre un avatar passe par lui, jamais par un légendaire choisi à part), « Version » en gemme de l'Éclat, celle de la boutique (`.loge-gemme-eclat` : ses couleurs rares, grise d'origine, celles de sa matière taillée) —, l'étincelle d'or de ce que l'application choisit pour lui (« Auto », « Accordé »), le pointillé de l'essai, le point rouge du neuf — une pastille à la fois au même coin, le neuf d'abord : l'une sur l'autre, elles faisaient une tache ; un seul arrêt de Tab, les flèches passent au voisin. Un calque touché, sa grille seule dessous (`.calque-grille`, des `CaseDeCalque` : la case d'un avatar, son nom dessous, sous la même règle d'état — `classesDUnAvatar`, `ceQueDitLaCase`). Jusque-là, la pièce empilait une rangée de pastilles par réglage, chacune montrant tout ce qu'il avait — chez une collectionneuse, vingt-deux motifs sur quatre lignes et ses gemmes 192 px sous le menu en 360 × 640 (« il ne faut pas afficher toutes les bordures que l'on a mais uniquement celle sélectionnée », le propriétaire). La loge tient le calque ouvert (`Loge.tsx`) : il s'ouvre sur celui qu'un lien « Essayer » demande (un motif, « Bordure »), sinon sur le premier qui a du neuf, sinon sur « Avatar ». **Finition** (`MesFinitions`) : « Auto » — sous un Divin, sa propre lumière, dite à l'oreille —, celles qu'il a, chacune portée par son avatar (`finitionSur` : comme le serveur la lirait), sa teinte devant son nom (`CaseDeCalque` `teinte` : sur un avatar peint, Mat, Argent et Or se ressemblaient ; « Auto », celle de la plus belle), et ce qui reste compté en dernière case, « +8 à gagner » (`CaseAGagner`), vers sa ligne de la collection, chacune son niveau — les restantes s'y montraient éteintes (le 12 octobre 2026), et le lendemain le propriétaire ne voulait plus voir dans la loge ce qu'il n'avait pas ; en pastilles de couleur jusqu'au 26 novembre 2026 (la maquette 3 : `rangee-courte`, `rangee-longue`). La grille ne fait bouger que la case montrée et la survolée (`.calque-grille .calque-case:not(.selected):not(:hover)`, `medaillons.test.ts`) : une lumière par case repartait sinon toute ensemble. **Bordure** : sa ligue sur une rangée de pastilles sous son petit titre, « Ligue » (`MesBordures`, règle `duels.md`) — « Auto », la plus haute, d'office ; « Sans » ; chaque ligue atteinte en petit avatar bordé, celui qu'il porte, légendaire ou Divin compris (`sonAvatar`, règle `medaillons.md`) ; les autres comptées, « +4 », vers leur ligne de la collection —, puis son motif en grille, « Motif » (`MesMotifs`, plus bas) ; rien sous la ligue depuis le 17 novembre 2026 (ses crans se lisent dans « Ma collection ») ; sans duel classé, comment l'ouvrir, sur toutes ses lignes, et pas de motif. Elle s'essaie sur la carte comme le reste (`essai.bordure`). **Sceau** (`MonSceau`) : « Montré », « Masqué », en deux cases, sur l'avatar de la carte — rien sur un avatar sans sceau. Là où la bordure est le sujet — le rail, la grille des motifs —, ce qui sort d'un médaillon se tait (`.calque-sujet` : les ailes d'un Phénix éclaté couvraient le haut du motif, et chaque case ressemblait à sa voisine). Un avatar éclaté s'essaie dans sa version rare ou d'origine dans le calque **Version** (`MaVersion` ; « Version rare » se touchait sur la carte, à côté de lui, 30 px sous le doigt, jusqu'au 26 novembre 2026) (`essai.eclat`, `cibleDeLEclat` : rien sous un Divin ; un compagnon, depuis son ciel rare du 3 novembre 2026, pour toutes ses formes, sur l'Éclat de la forme où il est tombé — `cibleDeLEclat(montre, eclats)`, que le serveur retrouve aussi d'une autre forme ; rien sous sa métamorphose, qui n'a qu'une version) — sous la grille, il aurait fait sauter les cases sous le doigt — : l'Éclat reste à lui et compte partout, seule l'apparence lit le choix (`brilleChez`, la même règle au serveur et au client ; `eclatsEteints`, la colonne `eteint` de `profile_eclats`) ; taillé dans une matière (le 3 novembre 2026, règle `recompenses.md`), chaque matière y a sa case — d'origine, rare, chaque matière taillée, l'Opale aux quatre ; une feuille, « Sa version », que le bouton de la carte ouvrait, les tenait jusqu'au 26 novembre 2026 — l'essai porte sa matière (`essai.eclat.matiere`), toute page qui montre l'avatar d'un profil la lit par `eclatChez` (la colonne `matiere` de `profile_eclats` ; `recompenses-montrees.test.ts` relit chaque `<Avatar>` porté), et la fiche de l'album la dit (`ChoixDeLEclat`) ; l'Éclat en réserve, lui, allume en pointillé l'avatar éclaté qui peut encore prendre une matière (`taillable`), et le toucher montre sa version rare et les matières qui lui restent, côte à côte, avant « Tailler en jade » (`ApercuDeLaMatiere`, `Apparence.tsx`) ; plus rien ne s'enregistre d'un toucher (`grille-avatars.test.ts`) —, le titre ; la vitrine de la carte, qu'on choisit dans la loge ; les hauts faits les plus proches (`lesPlusProches`, dérivation pure) et la collection de prix (`CATALOGUE_DES_PRIX`, `core/stats.ts`), eux, se lisent dans « Ma collection ». À qui n'a encore aucun haut fait, « Mon titre » et « Ma vitrine » disent le plus proche, sa jauge comprise (`lePremierHautFait` — un premier palier de carrière, seul à se commencer —, `PremierHautFait`), sinon le plus simple pour commencer, L'Alpiniste : « Aucun · 53 titres à gagner » ne disait pas comment gagner le premier (l'experte du jeu solo, le 11 octobre 2026 ; `premier-haut-fait.test.ts`). Un titre — un haut fait gagné (`hautsFaitsGagnes`), un palier de maître (`maitre:<branche>`, jamais repris) ou un titre de champion du mois (`mois:…`) — et une vitrine — des hauts faits gagnés, trois au plus — se relisent à chaque affichage (`titrePorte`, `vitrineChoisie`) : une soirée retirée emporte ses hauts faits
- `MesMotifs` (`Apparence.tsx`, sous `MesBordures` dans le calque « Bordure ») · les motifs de la ligne « Bordures » de « Ma collection » (`shared/style.ts`, `shared/collection.ts` ; une ligne à eux, la neuvième, passait sous le menu : fondus le soir même, `#collection-motifs` ouvre les bordures sur eux, `FONDUES`, `Collection.tsx`) — le motif de sa bordure (le 26 novembre 2026, `shared/motifs.ts`, règles `duels.md` et `medaillons.md`) : « Accordé » d'office — le motif qui va à l'avatar porté —, puis ceux qu'il tient (`PublicProfileDetail.motifs`, que la page du profil lit de ses duels, de ses achats et de ses coffres : `ProfileStore.motifsTenusDe`), chacun en case, son avatar à sa bordure du moment, et ce qui reste compté en dernière case, vers `#collection-motifs` — une grille sous la rangée des ligues depuis les calques du 26 novembre 2026 (une rangée de pastilles avant, qui en faisait quatre chez une collectionneuse). Un bloc à part de la rangée des ligues — ses épreuves comptent les pastilles de celle-ci (`style.test.ts`, `un-seul-avatar.test.ts`). Il s'essaie sur la carte comme la bordure (`essai.motif`, `avecLEssai` — `vu.motifChoisi` —, `lignesDeLEssai` : « Motif »), et `?essayer=motif:<clé>#avatar` l'ouvre à l'essai (`essaiDemande`, que le coffre, la boutique et l'album du style suivent). Dans sa grille, ce qui sort d'un médaillon se tait (`.calque-sujet`)
- `shared/tenues.ts` · les tenues de `shared/loge.ts` (`lookPorte`, `essaiDeLaTenue`, `nomDUneTenue`) · `ListeDesTenues` (`Loge.tsx`) · le paquet de `LogeTete.tsx` (`PaquetDeTenues`, `paquetDe`, `CarteQuiGlisse`) — **ses tenues** (le 26 novembre 2026, la maquette `retours/2026-11-26/la-piece-avatar/` et le choix du propriétaire : « calques + tenues c'est le top », puis, devant le paquet, « Je valide ») : **le look, pas le palmarès** — l'avatar et ses calques (sa version, sa finition, sa bordure et son motif, son sceau) et le fond de sa carte ; ni le titre ni la vitrine, qui le suivent d'une tenue à l'autre (« tu penses qu'il faut tout ou juste l'avatar qui change ? » : glisser une carte entière pour qu'un petit rond change était un geste trop grand, et un palmarès gardé six fois serait à refaire à chaque trophée), ni le thème ni la gerbe, qui ne sont pas sur la carte. La colonne `profiles.tenues` (du JSON, `TENUES_MAX`, six ; `lireLesTenues` : une ligne illisible se tait), toujours dite dans le détail du profil (`PublicProfileDetail.tenues`, de sa fiche, sans rien lire de plus). **Une tenue de plus prend sa fiche, jamais la page** (`ProfileStore.garderUneTenue`, `POST /api/joueur/tenues`, « Nouvelle tenue ») : ce qu'il porte, déjà vérifié quand il l'a porté — sauf le nom, celui de son avatar d'office (« Le Kraken ») ; la page porte d'abord un essai en cours, sans toucher à aucune de ses tenues (`porterAvec(null)`), puis la crée, un toucher à la fois (`enCreation`). Une tenue au même look qu'une autre ne se refuse plus (« Tu la gardes déjà », jusqu'au 5 décembre 2026) : la nouvelle est celle qu'il porte (`laTenuePortee`, la dernière au même look), et c'est elle qui suit ensuite. **La tenue suit ce qu'il porte** (le 5 décembre 2026 ; le propriétaire : « par défaut il faudrait que ça sauvegarde automatiquement sur la tenue que l'on a de base. Si vraiment on veut sauvegarder avec une nouvelle tenue il faudrait cliquer […] là c'est pas du tout intuitif ce truc de tenue » — une tenue était une photo : porter autre chose la quittait, plus un point allumé sur la carte, et ce qu'on venait de régler n'était gardé nulle part) : `PUT /api/joueur/moi` `tenue` — `true`, celle qu'il portait avant l'écriture, ce que `api.joueur.enregistrer` envoie d'office (une fin de partie, la boutique) ; un identifiant, celle que la loge montrait (`tenues[montree]`, `porter`) ; absent — une page d'avant — ou `null`, aucune ne bouge. Tout écrit, si ce qu'il porte n'est déjà l'une de ses tenues, celle-là prend son look, son nom d'office avec — un nom qu'il lui a donné reste — (`tenuesQuiSuivent`, `shared/loge.ts`, pure ; `ProfileStore.update`), et la réponse rend ses tenues, que la page fond dans le profil (`ProfilApp.enregistrer`). **Pas de pointeur en base** : la tenue portée se dérive toujours du look (`laTenuePortee`) ; qui ne porte aucune des siennes n'en fait suivre aucune. Un écran de plus qui change ce qu'il porte passe par `api.joueur.enregistrer` — écrit autrement, sa tenue se quitterait en silence. Renommer, retirer (`PUT`, `DELETE /api/joueur/tenues/:id`) : chaque réponse rend la liste entière, que la page fond dans le profil (`onTenues`). **Porter une tenue passe par `PUT /api/joueur/moi`**, comme tout essai : `essaiDeLaTenue` ne garde que ce qu'il a encore — un légendaire repris avec une soirée retirée, un motif, une finition, un fond se taisent, la tenue se porte sans eux —, et le serveur revérifie tout. **Les tenues sont des cartes** : derrière celle de la loge, la tranche des autres (`.loge-paquet`, deux cartes à 4 et 8 px, dans la marge de la page) ; à son coin, là où était « Version rare », un bouton, le cintre et un point par tenue (`.loge-tenues`, sa pilule de 30 px dans une cible de 44 : des points-boutons auraient fait des cibles de 13 px — la liste les a ; sans tenue, le cintre et son nom, « Tenues » : seul dans son rond, il ne disait pas à quoi il sert) — la montrée s'allonge en or, la portée garde son anneau (`laTenuePortee`, léger : la tête de la loge le lit avant ses panneaux, sans la cible de l'Éclat). Le doigt glisse la carte (`CarteQuiGlisse`, à part de `CarteDeLaLoge`, que des épreuves appellent telle quelle) : à gauche la suivante, à droite la précédente, comme la carte d'un joueur ; jamais à la souris, jamais depuis le bord de l'écran — un tiroir latéral, sur la maquette, cachait la moitié de la carte, et le bord est au « Retour » d'Android ; la carte suit le doigt de douze pixels au plus (`SUIT_LE_DOIGT` : la page ne s'élargit pas) et le clic qui suit ne l'ouvre pas en grand. La tenue vient devant, à l'essai : son look remplace celui de l'essai, le reste — un titre, un thème — reste (`sansLeLook`) ; son nom prend la place d'« Aperçu » et titre la barre (`tenueMontree`, `BarreDEssai` `titre`) ; toucher un calque ne la quitte plus — c'est elle qu'il règle, et elle qui suivra à « Porter » —, et la loge la retient par son identifiant : un rang glisserait sur la voisine quand une tenue s'en va, et « Porter » en réécrirait une autre. Le cintre ouvre « Mes tenues » (une `Feuille`) : chacune sur son fond, un toucher la montre sur la carte, la renommer (`promptDialog`), la retirer (`confirmDialog`) ; « Nouvelle tenue » au pied, « 3 sur 6 », ou le refus du serveur. `tenues.test.ts` ; `rendu-loge.ts`, le cas `tenues`
- `shared/collection.ts` · `client/src/components/Collection.tsx` · `LigneDeCollection.tsx` — « Ma collection » (`/profil#collection`) : tout ce qui se gagne, ce qu'on a et ce qui reste, et où le gagner — on n'y règle rien, chaque ligne dit l'écran qui porte ce qu'on a. Trois familles comptées par une seule règle (`compteDeLaCollection`, que lit aussi la tuile), dans cet ordre : les avatars (un album, ci-dessous — pas les emojis de l'inscription, à tout le monde), les trophées (un album, plus bas — et depuis le 1er novembre 2026, le carnet des fêtes à côté de lui : un timbre par fête et par an, une page par année, gagné, en cours, à venir ou manqué, `CarnetDesFetes`, `compteDuCarnet`, `#collection-timbres`, règle `recompenses.md` ; un serveur d'avant ne le dit pas, pas de ligne), le style (thèmes, fonds, gerbes, finitions, bordures de ligue — ce qu'un serveur d'avant ne dit pas ne se compte pas ; les bordures, si, que le serveur tait jusqu'au premier duel classé : zéro sur six). Les trophées s'y rangent en un album (`shared/trophees.ts` · `pagesDesTrophees.ts` · `components/AlbumDesTrophees.tsx`, la maquette 1 choisie par le propriétaire le 13 octobre 2026, après un retour : « très confus, les trophées que les gens gagnent » — dix collections rangées par où elles se gagnent, en tableaux de pastilles, ne disaient ni ce qu'un trophée ouvrait, ni pourquoi Le Laurier et le Champion du jour montaient ensemble) : « Les plus proches » en tête, d'où qu'ils viennent, puis une page par mode, en onglets qui comptent ce qu'on a (`PAGES_DES_TROPHEES` : la soirée, le quiz du jour, la campagne, les duels, les sentiers, le Cabinet — depuis le 1er novembre 2026, L'Explorateur et les défis des cartes, et depuis le 4 novembre ses pistes de fond, ses dix jeux et ses exploits à la place des épreuves de maître, là où le serveur les dit (règle `cabinet.md`) —, partout — `pageDuTrophee` dit où vit chaque clé, `pagesDesTrophees.ts` reste léger pour la page du jour ; celle du Cabinet ne paraît qu'avec une section) ; dans chaque page, ses sections (`albumDesTrophees`, pure) — les pistes en échelle de trois métaux, ce que chaque étape ouvre écrit sous elle et la jauge vers la prochaine (`ouIlEnEst`, règle `recompenses.md`), les exploits et les coups du sort en cases — en couleur, ×N, s'il l'a, en silhouette sinon —, le palmarès, le calendrier des Heures, les ligues et les bordures des duels (même sans duel : le serveur les tait jusqu'au premier), les maîtres des sentiers — après leurs pistes et leurs exploits —, les écussons et le niveau. Toucher une case ouvre sa fiche sous sa rangée (`FicheDuTrophee`) : sa règle, sa piste ou ses métaux, « Ce qu'il ouvre », et le chemin de l'écran où le gagner (`OU_JOUER`). Le Laurier n'y a plus de case : la piste du Champion du jour le compte (`ABSORBES`), et sa fiche dit combien de fois il est tombé. L'album s'ouvre sur la page où il en a le plus (`pageDuDebutDesTrophees`) ; la page choisie s'écrit dans l'adresse (`#collection-trophees-jour`), et les adresses des lignes d'avant y mènent (`ma-collection.test.ts`, `trophees.test.ts`). Comptés comme ils se montrent (`compteDesTrophees`). Les avatars s'y rangent en un seul album (`shared/album.ts` · `components/AlbumDesAvatars.tsx`, la maquette 1 du 13 octobre 2026) : trois lignes — le savoir en atlas, les légendaires et les Divins, les emojis de collection — rendaient les gens « confus » (un retour reçu par le propriétaire) ; une page par rareté, six gemmes comptées (`pagesDeLAlbum`), les Divins à part — commune : le visage de chaque sentier et les emojis des premiers niveaux (sous `COLLECTION_HAUTE`) ; peu commune : le deuxième portrait et les emojis suivants ; rare : les troisième et quatrième ; épique : le cinquième ; légendaire : les trente-deux légendaires et la forme ultime de chaque sentier. Ce qu'on a d'abord, en couleur ; le reste en silhouette dorée, une pastille qui dit où il se gagne (`lieux` : en soirée, au quiz du jour, en campagne, sur les sentiers, à sa saison, au Cabinet — que l'album dit depuis qu'il est ouvert en production, le 31 octobre 2026 (`CABINET_EN_PRODUCTION`) : chaque lecture de l'album prend le drapeau, `cabinet` (jusqu'à `AlbumDesAvatars`), et une épreuve qui le veut fermé le lui passe, en le disant ; « en expédition » ne s'y dit plus depuis le même jour, l'Expédition effacée (`voiesMontrees`) ; un emoji dit son niveau sur l'anneau), et la case le dit à l'oreille (`ouIlSeGagne`). Il s'ouvre sur la page de ce qu'on porte, sinon sur la première où il reste à gagner (`pageDuDebut`) ; la page choisie s'écrit dans l'adresse (`#collection-avatars-rare`), et les adresses des trois lignes d'avant y mènent. Toucher une case ouvre sa fiche sous sa rangée (`FicheDeLAvatar`) : en grand, sa gemme, ce qu'il raconte, puis « Comment l'obtenir » — ses voies, « ou » entre elles, « et » entre les étapes d'une voie (la Chimère), chacune son lieu, sa règle et où il en est (`voiesDeLAvatar`, pure : la même règle que les légendaires) — et le chemin de l'écran où le gagner (le quiz du jour, la campagne, le sentier ; rien pour une soirée, qu'on rejoint par son code). Un Divin n'y a ni voie, ni lieu, ni jauge : descendu sur lui, son récit ; **descendu sur un autre** (le choix du propriétaire du 6 décembre 2026 : « il serait donc visible par tous dans la collection »), son bijou peint — le premier sur qui il est descendu à son épaule (`.album-porteur`), « Descendu d'abord chez 🦊 Léa » — lui seul, jamais les suivants (le choix du propriétaire du même soir : `DivinDeTous.premier`, `DescenduChez`, `chezQui` ; sur sa propre fiche, « Tu es le premier sur qui il est descendu » ou celui d'avant lui ; masqué, « Descendu sur un joueur ») —, « Comment il descend ne se dit pas », sa légende à la demande (`LesDivinsDeTous`, `GET /api/joueur/divins`, lu à l'ouverture de la page des Divins ; règle `sphinx.md`) —, jamais compté dans « 0 sur 19 », qui dit ce qui est à lui ; sur personne, son voile, son mystère et son nom (invariant 21) — son nom sous chaque case de la page « Divin » (`.album-divins`, `.album-nom`, jamais plus large que sa colonne) et en tête de sa fiche, depuis le 22 novembre 2026 : « Un Divin, inconnu » dix-sept fois ne donnait rien à chercher (le propriétaire : « J'aime bien que le nom donne un indice justement »). Les compagnons y ont leurs quatre formes, chacune à la page de sa rareté — la première, qu'on achète, commune ; la deuxième rare, la troisième épique, la forme ultime légendaire —, « en boutique » sur leur case, et leur fiche dit les deux étapes de leur voie : l'acheter, puis tant de bonnes réponses en le portant, sa jauge dès qu'il est acheté — pleine à une forme atteinte, même si ses bonnes réponses ont redescendu. Les thèmes s'y montrent en album (`ThemesDeLaCollection`) : une page par rareté, sa gemme et son compte en titre, chaque thème en vignette — l'aperçu seul, huit par rangée au téléphone — à sa place du catalogue, en couleur s'il est à lui, en gris sinon (`VignetteDeTheme`) ; deux lignes de texte disaient ce qu'il avait sans le montrer, puis les cartes de la boutique prenaient quatre écrans. Toucher une vignette ouvre sa fiche (`DetailTheme`, sans `onPorter` ni `onAcheter`), qui mène à l'écran qui le porte, le vend ou le donne. Une ligne ouverte s'écrit dans l'adresse (`#collection-themes`, sans entrée de plus) : « Mon thème » y mène, ouverte sur ses thèmes (`ma-collection.test.ts`). Le reste du style — les fonds, les gerbes, les finitions et les bordures de ligue — s'y montre en petits albums faits comme celui des trophées (`shared/style.ts` · `components/AlbumDuStyle.tsx`, le 13 octobre 2026 : trois listes cochées ne disaient ni où l'on en était, ni comment l'essayer, et les bordures, qu'on porte dans la loge, n'avaient pas de ligne) : une case chacun — un fond en vignette de carte, une gerbe en sa première particule, une finition et une bordure autour de l'avatar qu'il porte, légendaire ou Divin compris (`sonAvatar` : chaque finition telle qu'un Divin la porterait épinglée) —, en couleur s'il est à lui, éteint sinon, ce qu'il faut sous sa case (« niv. 20 », « 30 jours », « cote 1300 ») ; toucher une case ouvre sa fiche sous sa rangée (`FicheDuStyle`) — ce qu'il habille, comment l'avoir et où il en est (`objetsDuStyle` : l'étape de sa piste, `etapeDuFond`, la règle de sa gerbe, son niveau, sa ligue ; un fond des savoirs, son prix et ce qu'il a déjà, `lieu: 'boutique'` ; un objet du trésor, sa rareté au coffre, `rarete`), le chemin de l'écran qui le donne — « Le voir en boutique » pour un fond des savoirs, sa fiche dépliée dans le rayon (`/boutique#fond-<clé>`) —, et, à lui, « Essayer » (`?essayer=finition:or#avatar`), que `suivreUnLien` suit sans recharger la page et que la loge lit en s'ouvrant (`essaiDemande`) ; la fiche d'un avatar de l'album a le même. Une gerbe touchée éclate, même à gagner (`style.test.ts`)
- `shared/carte.ts` · `core/carte.ts` — la carte d'un joueur, ouverte en touchant son nom (`/s/<espace>/joueurs/<id>.json`) — et la sienne, depuis sa ligne en tête de l'accueil et du profil (`/api/joueur/carte`, sans « ce soir »), et celle d'un autre profil hors soirée (le classement du jour, les duels, ses amis : `/api/joueur/carte/:id`, réservée à qui a un profil, jamais celle d'un masqué) : son titre, sa vitrine — celle qu'il a choisie, sinon ses trois plus beaux hauts faits (`vitrineDeLaCarte`, la règle que lisent aussi la carte de la loge et sa pièce « Vitrine ») —, ses trois écussons les plus hauts, sa collection de prix, son quiz du jour en une ligne. La moitié profil se calcule par une seule règle pour les trois (`carteDuProfil`). Au téléphone (`CarteJoueur.tsx`), une carte à collectionner (le choix du propriétaire du 20 octobre 2026, la maquette `retours/2026-10-20/carte-du-joueur/` : « J'adore la carte à collectionner […] J'aime beaucoup retourner la carte ») : son cadre est celui de sa ligue actuelle aux duels — « de la ligue actuelle », le même jour —, aux métaux de sa bordure (`cadreDeLaCarte`, `.cadre-<ligue>`), sans duel classé ni profil celui de tous, le champagne du thème ; elle s'incline sous le doigt, son reflet le suit, et le mouvement réduit la laisse droite et la retourne d'un coup. Au recto, son niveau en gemme, son nom et son titre, son avatar en grand dans l'illustration, qui laisse voir son fond de carte — il tapisse les deux faces (règle `themes.md`) —, le blason de sa ligue au coin, son compagnon perché en haut à droite, sa plaque dessous (plus bas) — ce qui précède l'illustration s'arrête avant la niche (`.carte-surnom`) —, sa soirée en bandeau, ses plus beaux hauts faits comme les pouvoirs d'une carte. « Retourner la carte » (un nom fixe, sans `aria-pressed` depuis qu'elle a plus de deux faces : la face où elle s'arrête se dit à l'oreille, une ligne `aria-live` sous elle) montre la face suivante, en boucle, toute autre face inerte : au dos, ses chiffres en un seul tableau, trois par rangée — ceux des soirées qu'il a jouées, ou, sans aucune soirée, ceux du solo : son record de série, les paliers validés de ses sentiers, ses bonnes réponses de campagne, chacun s'il a quelque chose à dire (`cadransDeLaCarte`, `CarteDeJoueur.profil.campagne`, lue par `statsDeCampagne`) : « Soirées 0 · Quiz gagnés 0 · Coup d'œil — » disaient à qui ne joue qu'en solo, sur la carte qu'on ouvre depuis le classement du défi, ce qu'il n'avait jamais fait (l'experte du jeu solo, le 11 octobre 2026 ; `carte-du-solo.test.ts`) —, puis ses prix, son quiz du jour, ses duels et son record de campagne, des pastilles devenues cadrans, chacun l'icône de la sienne et sa précision (`cadransDuDos` ; le propriétaire, le même jour : « pas très jolies, limite plus dans le tableau avec les précisions »), un cadran seul sur la dernière rangée couché sur toute sa largeur ; ses écussons, chacun le tiers de la rangée ; sa collection tout au bout, et ses mots. Un invité sans profil n'a pas de dos : ses mots se disent au recto. Deux faces de plus depuis le 31 octobre 2026 (le souhait du propriétaire : « une carte radar […] forces et faiblesses en fonction des catégories […] que l'on pourrait swipe […] Aussi de voir les paliers de la campagne / maître obtenu » ; la maquette `retours/2026-10-31/carte-radar/`), chacune s'il a de quoi la remplir (`facesDeLaCarte`) : **son savoir** — un radar de ses douze catégories, sa part de bonnes réponses aux QCM, tous modes de jeu ensemble comme ses écussons (`CarteDeJoueur.profil.savoir`, l'addition de « Ma carrière », `radarDuSavoir`), une catégorie dès `QCM_POUR_LE_RADAR` ; ses douze connues font une forme, sinon des pétales — relier deux rayons par-dessus un inconnu dessinerait une part qu'il n'a pas —, la pierre de son écusson au bout de chaque rayon ; une catégorie touchée dit sa part et sur combien, son écusson, son sentier ; puis ses trois forces et deux catégories « À conquérir », dès cinq connues, que **tout le monde voit** (le choix du propriétaire, le même jour), rangées en entiers (invariant 15) ; **la moyenne des joueurs** en pointillé bleu sur le radar, son trait sur la jauge de la catégorie touchée et l'écart dit (« Ajoute aussi la comparaison avec la moyenne des joueurs », le même jour) : la moyenne de leurs parts — le joueur moyen —, chacun à ses dix QCM, dès `JOUEURS_POUR_LA_MOYENNE` (`moyennesDuSavoir`), profils non suspendus, tous modes de jeu ensemble (`profil.moyennes`) ; le serveur la compte en fond — les soirées (`profile_xp`) et le quiz du jour (`JourStore.savoirsDeTous`) d'une lecture chacun, la campagne de son journal en mémoire (`CampagneStore.savoirsDeTous`) — et la garde un jour en mémoire et dans `meta` (`ProfileStore.moyennesDesJoueurs`, `MOYENNES_GARDEES_MS`) : recomptée à chaque réveil de l'hébergeur, elle aurait parcouru sept fois par jour tout le quiz du jour au quota de Turso ; jamais attendue, la première carte part sans elle — et **ses sentiers** : ceux qu'il a commencés (`profil.sentiers`, les `Paliers` déjà lus pour ses maîtres, `sentiersDeLaCarte`), un anneau de douze crans à la lueur de sa branche (`LUEUR`) autour du dernier avatar qu'il y a gagné, ses maîtres couronnés, ses paliers et ses avatars en cadrans ; ses avatars ne se dessinent que la carte retournée une fois (`Tour.faits`) : la salle qui ouvre une carte sans la tourner ne télécharge pas douze branches. Elle se retourne de face en face : chaque face prend un demi-tour (`tourDApres`) ; une vraie carte n'a que deux côtés, la face montrée se pose à l'endroit ou à l'envers selon ses demi-tours, celle qu'elle quitte de l'autre côté, le temps de tourner, et les autres sont rangées — invisibles, à leur place (`placeDeLaFace`, `.carte-envers`, `.carte-face-rangee` ; `.carte-rangee` était déjà pris par les rangées du dos). Le doigt qui glisse de côté la retourne dans son sens — à gauche la suivante, à droite la précédente —, elle le suit un peu (`--glisse`, jamais le quart de tour qui montrerait son envers), et le clic qui le suit ne touche rien ; le doigt qui monte fait défiler la face (`touch-action: pan-y pinch-zoom` sur ce qui défile : sans lui, le navigateur annulait le geste) ; la souris n'a que le bouton, le clavier les flèches. Des gemmes serties dans le pied du cadre disent où l'on en est (`Gemmes`), dans ses sept pixels : épaissi pour elles, le cadre faisait défiler le dos d'une habituée. Ses faces tiennent la même case, la taille de la plus grande (`.carte-pivot`, jamais plus haute que les trois quarts de l'écran), et chacune défile dans son cadre ; la croix et « Retourner la carte » sont sous elle, hors de ce qui défile, sous le pouce, sur un sol plein (« en bas », le même jour : au coin haut droit, la croix tombait sur la niche de la page), et les gestes d'une carte de profil dessous. Chaque face d'une habituée tient en 360 × 640 — le dos ses mots compris, son savoir ses douze rayons, ses sentiers ses douze anneaux (`server/scripts/rendu-carte.ts`, qui les photographie et glisse du doigt ; `carte-a-collectionner.test.ts`, `carte-savoir.test.ts`). Son avatar se touche : il s'ouvre en grand à la place de ce qu'elle raconte (`AvatarEnGrand` — `Avatar` en `grand` : les grands fichiers des dessins, le reflet d'un légendaire au doigt, finition, lumière et Éclat entiers dans leur case ; son nom dessous, rien pour l'anonyme), qu'un nouveau toucher ou Échap rendent sans fermer la carte (`avatar-en-grand.test.ts`) ; son compagnon de même (`CompagnonEnGrand`), et le focus revient à ce qui l'avait ouverte
- `client/src/components/CommentIlLAEu.tsx` · `voiesDeSaCarte` (`shared/album.ts`) · `voiesTenues`, `cleDeLaVoie` (`shared/legendaires.ts`) — **comment il l'a eu, sur sa carte** (le 22 décembre 2026 ; le propriétaire : « pouvoir cliquer sur les avatars qu'ils ont eus et que ça nous dise comment ils l'ont eu […] plutôt que de devoir retenir la tête de l'avatar et fouiner ») : au dos, chaque légendaire et chaque Divin de « Sa collection » est un bouton (32 px à l'œil, 44 sous le doigt), qui l'ouvre en grand à la place de ce que la carte raconte (`PieceEnGrand`) — son nom, sa phrase, « Comment Ben l'a eu », la voie qu'il tient cochée, puis « Il se gagne aussi », les autres. Ils n'étaient que des dessins muets, leur nom dans un `title` que le doigt ne voit jamais — et **un légendaire secret n'était nulle part ailleurs** : un cadeau, un Grand Prix, l'Invasion, le puits, que l'album tait à qui ne les a pas (`taitA`), se voyaient sur la carte d'un autre sans que rien ne les explique. Ici ils se disent : la carte les montre déjà, et qui tient un légendaire du puits y a déjà son cadran « Le puits ». Les mots sont ceux de l'album (`voiesDeLAvatar`), sans jauge ; ce qu'il tient vient du serveur (`CarteDeJoueur.profil.voies`, de ses récompenses en mémoire — pas une lecture de plus). Aucune voie montrée parmi les siennes — l'Expédition, une règle durcie depuis — : « Par une voie qui n'existe plus ». L'avatar qu'il porte, touché, le dit aussi, sa voie seule (`AvatarEnGrand`, `saitDire` ; un portrait, un compagnon, un emoji de collection n'en ont qu'une), sa case resserrée sur un petit écran (`.carte-loupe-dite`) ; un emoji de l'inscription et un Divin porté, rien. **Un Divin ne dit que son nom** : ni sa légende, ni comment il descend (invariant 21). Un lieu de plus (`LieuDAvatar`) prend son icône dans `ICONE_DU_LIEU`, que l'album partage. Ce qui s'ouvre en grand ne se resserre jamais (`.carte-loupe`, `flex: none`) : plus long que la face et centré, il coupait le haut du dessin, hors d'atteinte du défilement. `album-des-avatars.test.ts`, `carte-a-collectionner.test.ts`, `carte.test.ts` ; `rendu-carte.ts`, les états `13-collection` et `14-porte-…`
- `shared/avatars.ts` — les avatars de l'inscription et le nettoyage de ce qui arrive du téléphone (`cleanAvatar`, `cleanName`, `tronquer`) ; et les trente-huit emojis de collection (`COLLECTION`), un par niveau sans finition jusqu'au 49, réservés aux profils — rares du 31 au 39, épiques du 41 au 49 dans l'album (`rareteDeLEmoji`, la couleur de la pierre de leur dizaine) ; un emoji ne se déplace jamais vers un niveau plus haut : il serait repris à qui l'a — `niveauRequis` lit le niveau qu'un avatar demande, doublé ou suivi d'un sélecteur de variante compris
- `shared/compagnons.ts` · `client/src/components/RayonDesCompagnons.tsx` — les compagnons (le choix du 13 octobre 2026 : « un avatar que l'on a payé cher récompense les utilisateurs qui sont assidus », le propriétaire) : le Loup, le Chat des lanternes, la Tortue-île et le Panda roux (le 20 octobre 2026, le dernier venu : sa métamorphose est le panda des cerisiers, choisi parmi quatre thèmes, celle des Nuages peinte et gardée sans emploi) — et la luciole, en boutique elle aussi depuis le 31 octobre 2026 (plus bas) —, des avatars peints (leur dessin : règle `medaillons.md`) qu'on achète au rayon « Compagnons » de la boutique (`/boutique#compagnons`, `POST /api/joueur/compagnons`) — les cinq sur une rangée, chacun dans son médaillon, et la fiche de chacun dans le présentoir de la boutique (depuis le 10 novembre 2026, règle `themes.md` ; une étagère de cartes et une scène en grand jusque-là) : sa forme dans son médaillon, qui bondit au toucher, ses quatre formes en couleur, chacune montrée à sa place au toucher (`FicheDuCompagnon`, `Presentoir.tsx` ; le choix du 15 octobre 2026 : en silhouettes, on ne voyait pas ce qu'on achetait), `#compagnon-<clé>` ouvre la sienne (`compagnonDeLAdresse`) ; « L'essayer » l'y fait paraître, à sa première forme, le temps de la visite (le 1er novembre 2026, règle `themes.md` : `essayerNiche` — la niche montre l'essai, `nicheMontree`, la page lit toujours la sienne, `nicheActuelle` ; rien ne se retient, et l'essai n'a pas de fiche : touché, il sautille, dans le pointillé de l'essai, `.niche-essai`) —, à leur première forme, 1000 confettis (`PRIX_D_UN_COMPAGNON`, une ligne de `profile_compagnons`, que le solde retranche comme un thème) — il s'installe dans sa niche, et rien de plus : il ne devient pas son avatar (le 19 octobre 2026, le propriétaire : « ça le met sur notre avatar et dans la niche. Ça serait mieux que dans la niche ») ; quand un autre y vit, il attend son tour (`installer: false`), et « L'installer », au pied du présentoir une fois l'achat confirmé, l'y met — « L'adopter seulement », dans un dialogue, jusqu'au 10 novembre 2026 — ; le `porter` d'une page d'avant ne fait plus rien. Ils grandissent avec les bonnes réponses données avec eux (`avecLui`) — celles qui rapportent un confetti : un QCM juste, une estimation parmi les plus proches, en soirée qui compte (`soireeQuiCompte`), au quiz du jour, en campagne (séries, duels, défis, épreuves — et le Cabinet, ses pièces jugées écrites au journal des réponses de la campagne, sous le compagnon de la niche), et depuis le 30 novembre 2026 au puits (« le compagnon devrait grandir dans tous les modes de jeu, cabinet et puits compris », le propriétaire : ses énigmes trouvées, `enigmesQuiNourrissent`, retenues sous le compagnon de sa niche dans ses comptes du puits, `ComptesDuPuits.compagnons`, lues de la mémoire du puits par `puitsDuProfil` ; règle `puits.md`) — ; un mode de plus qui paie des bonnes réponses les retient de même, sous le compagnon de la niche, et rejoint `justesAvecEux` (`ProfileStore`) — : 100, 300 puis 500 depuis l'achat (`JUSTES_DES_FORMES`, des choix de produit), quatre formes de rareté montante. Ils se portent comme un légendaire (la colonne `legendaire` du profil, `cp:loup-jeune`) : le serveur ne laisse porter qu'une forme atteinte, et refuse les autres en clair. **C'est celui de sa niche qui grandit** (le choix du 18 octobre 2026, `retours/2026-10-16/compagnon/principe.md` : « porter un médaillon ne fait grandir personne ») : celui qu'il y a installé (la colonne `niche` du profil — l'achat l'y installe, « L'installer dans ma niche » dans sa fiche de la boutique, `PUT /api/joueur/moi` `niche`, un compagnon à lui, `null` le rend à la règle), sinon le plus grand des siens (`compagnonDeLaNiche`, pure, `ProfileStore.compagnonDeLaNiche`, `PublicProfile.niche`). **Ce qu'il porte n'y compte plus** (le 19 octobre 2026) : la règle donnait à qui n'avait jamais choisi celui qu'il portait, et ôter son avatar faisait déménager — et grandir un autre — son compagnon ; ces niches se sont figées une fois, sur ce qu'elles montraient (`installerLesNiches`, au démarrage, drapeau `niches_installees`), et toute acquisition écrit la sienne — l'adoption, un coffre dans une niche vide (`ouvrirUnCoffre` : laissée vide, un second compagnon premier du catalogue l'aurait prise à forme égale). Chaque réponse retient le compagnon de sa niche (la colonne `compagnon` de ses journaux, règle `journaux-et-miroir.md` ; en soirée, `Party.compagnonDe`, lu par `nicheOf` à côté de `badgeOf` : la salle n'en voit rien) : sa croissance se relit d'eux (`ProfileStore.compagnonsDe`), à la fin d'un quiz — la salle voit la nouvelle forme, s'il la porte —, d'une partie du jour, d'une série ou d'une épreuve (`faireGrandir`), et à chaque lecture de la boutique ; jamais pendant une question. **La niche** (`components/Niche.tsx`, la maquette validée le 18 octobre 2026 : « je préfère la niche au médaillon […] je veux garder cette continuité ») : une fenêtre en arche de 54 × 62, au coin haut droit de la colonne du téléphone (`.player-shell`, 560 pixels au plus — 760 pendant une question, sur une tablette : elle et sa fiche lisent un seul coin, `--coin-de-la-niche`, que la colonne élargie redit ; déplacée seule, la niche laissait sa fiche cent pixels plus loin), sur chaque page qui lit le profil (`LISENT_LE_PROFIL`, `main.tsx`) ; le décor peint de sa forme — celui de son avatar (`disque`), un ciel à ses couleurs à la première (`niche-ciel-<compagnon>`) — et lui en buste, son dessin « perso » cadré forme par forme (`CADRAGES`, rapportés de la maquette au carré du dessin livré : un compagnon livré de plus prend sa ligne), retourné pour regarder la page (la tortue la regarde déjà). Calme : rien ne bouge de soi-même — il ne réagit qu'à la révélation (le 19 octobre 2026, `principe.md` § 2) : ses humeurs peintes (`DessinDeCompagnon.humeurs` — ravi, dépité, triomphe, repeintes sur la même découpe) s'y échangent en fondu, jamais avant d'être chargées (elles viennent à la première réponse de la page : l'accueil, le profil, la boutique n'en téléchargent rien). Les pages de jeu le lui disent (`client/src/niche.ts`, sans catalogue : la soirée l'importe) : une réponse touchée — il retient son souffle (`nicheRetientSonSouffle`, dans chaque gestionnaire de réponse) —, le verdict — un composant posé dans le bandeau, comme la gerbe (`NicheALaRevelation`, `components/NicheReagit.tsx`), qui le rend au calme en s'en allant —, la fin d'un quiz de soirée (`NicheALaFin`). Ce qu'il en fait est une règle pure (`shared/niche.ts` : `reactionDeLaSoiree`, `reactionDuSolo`) : ravi d'une bonne réponse, qui le nourrit — des étincelles de ses points jusqu'à lui, « +1 », sa jauge sur le rebord le temps du repas (ses bonnes réponses lues à la première réponse de la page, `GET /api/joueur/niche`, puis comptées) — ; dépité avec lui d'une ratée, il pleut chez lui ; une bulle de cœurs quand peu l'ont trouvée (`bonneReponseRare` : le quart au plus de quatre réponses au moins ; au quiz du jour `trouveePar`, en campagne une experte) ; rien sans réponse, ni pour un sondage, ni pour le chef qui anime seulement ; seul dans la salle, ravi sans « +1 ». Une estimation n'est jamais fausse : du tiers le plus proche, elle le nourrit — le serveur le dit à chacun à la révélation (`QuizPlayerView.parmiLesProches`, le tiers de `progress.ts`), le rang des autres ne part pas —, pile-poil des cœurs, sinon rien. Au podium d'un quiz (`yourPodiumIndex`), ou quand une forme est atteinte pendant la partie (le profil relu — `player:profil` en soirée, `useNiveauRelu` aux fins de partie en solo — porte un rang plus haut : `porterNiche` le voit), il sort de sa niche, une fois par quiz au plus, après l'expérience (`.celebration` partie) : il vole jusqu'en bas de l'écran, près du pouce, entier et triomphant (`SILHOUETTES` : où l'animal est dans son dessin), se caresse — ravi, il sautille, des cœurs —, puis rentre ; la niche garde son décor pendant ce temps (`Dehors`, sa scène coupe ce qui sortirait de côté). Le mouvement réduit, ses humeurs changent encore et rien ne bouge — il triomphe chez lui. Les pages la posent comme la gerbe (`porterNiche`, `client/src/niche.ts`), retenue sur le téléphone (`quizz.niche`) pour lui garder son coin dès le premier rendu (`poserNicheRetenue`, `body.avec-niche`) ; son code et ses peintures viennent à la demande (`NicheHost`, à la racine de chaque page, `medaillons.test.ts`). Elle se fait petite quand la page défile (`.repliee`), et s'efface sous une tête collée — la carte de la loge, la tête d'un sentier. La toucher ouvre sa fiche (`FicheDeLaNiche`, le 20 octobre 2026 : « un truc plus soft avec les actions pour le caresser et rediriger vers l'onglet compagnon […] uniquement pouvoir interagir avec lui ? Et de savoir où il en est », le propriétaire) : une bulle qui sort d'elle, la page sous un voile léger — la niche se déplie et passe au-dessus du voile (`.niche.ouverte`), inerte : la toucher touche le voile, qui referme la bulle ; un objet peint, sa nuit et son or, qu'aucun thème ne repeint. Lui en grand, qu'on caresse en le touchant ou par « Le caresser » — un saut et des cœurs, un tour sur deux s'il en sait (`gesteDeLaCaresse`, comme chez lui), rien de plus ; caressé, il est réveillé pour le jour (`retenirLeReveil`, `client/src/niche.ts` : chez lui, il dormait volets fermés l'instant d'après) — ; son nom, sa forme, le titre de leur amitié ; où il en est (`ouIlEnEst`, `GET /api/joueur/niche`, lu à l'ouverture — une forme atteinte ou un réglage fait ailleurs passe aussitôt dans la niche) ; ses envies du jour, sans un reproche (`sonJour`, `GET /api/joueur/soins`) ; « Chez lui », sa page, d'or quand son cadeau l'y attend — un lien : sur le profil, seule l'adresse change (`#compagnon`, lu au `popstate` de la page). **Rien ne s'y règle** : elle ouvrait « Ma niche », sa gestion, du 19 octobre 2026 (« il n'y a pas d'interface de gestion de compagnon quand on clique dessus ? Pouvoir choisir son compagnon, le customiser », le propriétaire) au lendemain — un second endroit pour ce que sa page règle. Son nom (`profile_compagnons.nom`, seize caractères, `NOM_D_UN_COMPAGNON_MAX` — sa carte le montre, depuis le 19 octobre 2026 : « Le compagnon sur la carte doit avoir son nom », le propriétaire ; l'instantané de la salle, jamais) se donne sur sa plaque, chez lui ; la forme qu'il montre dans la niche, parmi celles qu'il a atteintes, dans « Décorer » (`SesFormes`, `profile_compagnons.montree`, `formeDansLaNiche` — null, la plus haute, qui grandit sous ses yeux ; une forme atteinte la remet à null, `grandir`) ; celui des siens qui y vit, dans « Tes compagnons » (`TesCompagnons`, `PUT /api/joueur/moi` `niche`) ; les autres, dans la galerie, qui les adopte sur place — « Le porter en avatar » en est parti le 20 octobre 2026 (« Tu peux enlever le lien vers mon avatar », le propriétaire) : il se porte depuis la loge. Chaque geste passe par `PUT /api/joueur/compagnons/:cle` ou `PUT /api/joueur/moi`, et le profil rendu passe aussitôt dans la niche (`porterNiche`, qui retient aussi `montree` et `nom`) ; la boutique lit sa niche au même magasin (`nicheActuelle`), et suit une adresse de la boutique ouverte sur elle-même (`hashchange`). Seulement ce qu'il a, comme la loge. Sans compagnon, pas de niche (invariant 8). **« Mon compagnon »** ouvre sa page, chez lui (plus bas ; `/profil#compagnon`, le 19 octobre 2026 : « où est-ce que cela se fait ? Il manque des fonctionnalités simples et pratiques pour accéder à cela », le propriétaire) — un cinquième gros bouton, juste après « M'habiller », pour qui a un compagnon : sa niche en petit (`NicheEnMiniature`), son nom et sa forme, la jauge de son prochain but (`ceQueDitSonBouton`, ses bonnes réponses lues dans `boutique.compagnons`) ; le code de la niche, qu'ils partagent avec elle et la carte, vient à la demande (`laNiche`, `NicheHost`), jamais à l'accueil anonyme. La boutique y mène (« Gérer ma niche », sous chacun des siens), et les premières fois, sur l'accueil, le profil et la boutique, une bulle « Touche-moi ! » sort de la niche — trois fois au plus, plus jamais une fois sa gestion ouverte, et le doigt la traverse (`prendreLAppel`, `nicheTouchee`, `quizz.niche.appel`, `appelerAuToucher`). **Sur la durée, sa niche s'embellit** (`shared/ornements.ts`, le choix du 19 octobre 2026, `principe.md` § 4) : après sa forme ultime, un ornement par palier de bonnes réponses avec lui — 1 500, 4 000, 10 000, 25 000 (`PALIERS_DE_LA_NICHE`) : une guirlande de petites lampes, du lierre et des fleurs, l'arche dorée et son étoile, un halo et son ciel qui scintille —, à chaque compagnon les siens (`profile_compagnons.paliers`, qui ne fait que monter : `compagnonsDe`, `grandir` — un palier seul ne remet pas `montree` à null et ne touche pas à ce qu'il porte : sa métamorphose portée serait devenue sa forme ultime au premier palier). Chacun se montre d'office, peint — le Féerique (`STYLE_D_OFFICE`, `STYLES_PEINTS`, le style que le propriétaire a choisi le 20 octobre 2026 sur la planche de l'essai) — ; dans « Sa niche s'embellit », chacun a ses trois choix, Féerique, Dessin, Caché, chacun son aperçu (`ApercuDOrnement` ; un nom fixe, l'état par `aria-pressed`), et `profile_compagnons.ornements` ne retient que ce qui s'écarte du style d'office (`{ guirlande: 'cache', lierre: 'dessin' }`, `PUT /api/joueur/compagnons/:cle` `ornements`, refusé en clair avant son palier ; un style inconnu s'y lit d'office, `styleDeLOrnement`) ; le titre de leur amitié se lit sous son nom (`titreDeLAmitie`). Peints par la chaîne des ornements (`server/scripts/anime/ornements.ts`, skill `peindre`) et livrés sous empreinte (`client/public/ornements`, servis un an ; `ornements-peints.ts`, écrit par `--livrer`, un style entier ou rien) ; dessinés d'après la maquette (`components/Ornements.tsx`) : les uns et les autres dans le repère d'une niche de 54 × 62 (ils suivent `--l`), dans des SVG à sa taille qui débordent sans rien élargir — une image à la taille de son calque, posée de travers, aurait élargi la feuille qui défile —, chaque calque peint à son plan (`DerriereLaNiche`, `DevantLaNiche`) : le halo au fond et le lierre derrière elle, posés avant son cadre ; l'or de l'arche sur le cadre, qui garde le sien (`orne-or`) ; la guirlande devant, puis l'étoile de l'arche, découpée de son cadre, devant tout. Ses grands fichiers au coin de la page et dans sa fiche (`grand`, comme le dessin de son compagnon), ses petits ailleurs ; son ciel scintille, peint ou dessiné ; rien ne bouge si le téléphone demande moins de mouvement. Peinte, sa niche déborde de partout : dans sa fiche et sur « Mon compagnon », elle passe au-dessus de son nom (`.niche-fiche-tete:has(.orne-peint)`), et la carte, où elle est perchée, écarte ce qui précède l'illustration — sa tête, son laurier, son surnom : le lierre passait sur son nom, et un laurier sur deux lignes sous la niche. La jauge vise sa forme suivante, puis le palier suivant (`prochainSeuil`, `prochainOrnement`) — sur le rebord, dans sa gestion, au profil, à la boutique — et ne s'arrête qu'à la légende ; un palier atteint pendant la partie le fait sortir de sa niche, comme une forme (`porterNiche`). Sa carte montre le compagnon de sa niche (`CarteDeJoueur.profil.compagnon`, `carteDuProfil`), perché au coin de l'illustration (`SonCompagnon` — sur sa ligne, sous l'avatar, « ça fait tout descendre », le propriétaire, le 20 octobre 2026) : sa niche en petit — sa forme, ses ornements —, sa plaque dessous, son nom et le titre de leur amitié (`PlaqueDuCompagnon`) ; touché, il s'ouvre en grand, sa niche et ses ornements en grands fichiers (`NicheEnMiniature` `grand`), ce qu'il est et sa forme dessous (`CompagnonEnGrand`) ; elle attend le code de la niche comme ses dessins, aussi peu (`niche-paliers.test.ts`). `server/test/niche.test.ts`, `ma-niche.test.ts` ; `server/scripts/rendu-niche.ts` la photographie sur chaque page et dit ce qui passe dessous. Une forme atteinte ne se perd jamais (`profile_compagnons.rang` ne fait que monter, même si une soirée retirée fait redescendre ses bonnes réponses), et qui portait sa plus haute forme porte la nouvelle. L'Éclat tombe sur la forme portée et brille sur toutes celles du même compagnon (`clesQuiBrillent`) — son ciel rare (règle `medaillons.md`), en version rare ou d'origine au choix, comme tout avatar éclaté —, sans jamais le tailler dans une matière (`peutSeTailler`), et à sa forme ultime lui ouvre sa métamorphose de lumière — le loup-tempête, le chat-soleil, l'île en fleurs, la luciole-aurore, le panda des cerisiers (`Compagnon.lumiere`, `METAMORPHOSES`, `metamorphoseOuverte` ; livrées le 19 octobre 2026 : peintes le 13, elles ne partaient pas, et un loup éclaté ne gagnait que ses quatre paillettes — « son avatar n'a pas changé ») : **une forme de plus, qui ne remplace rien** (le propriétaire, le même jour : « je veux que ce soit un choix »). Rien ne change d'office ; elle se porte comme une forme, une case de plus dans la loge (`formesOuvertes`), et se montre dans sa niche, une petite niche de plus dans « Décorer » (`montree` à 4, `MONTREE_DE_LA_METAMORPHOSE`, `formeDansLaNiche`) : deux choix séparés. Le serveur la vérifie à la porter comme à la montrer (`verifierLaForme`), la croit tant qu'il a l'Éclat (`aLEclat`, `legendairePorte` : la soirée retirée qui l'emporte la referme, et sa niche reprend sa forme ultime ; ses formes portées en version d'origine, jamais — `brilleChez` dirait faux, et la refermait), et garde son `montree` au réveil (`lireCompagnon`). Neuve, elle se dit en rouge dans la loge (une clé de plus de `ceQuIlAPorter`) comme dans « Décorer » (`GET /api/joueur/niche` `neuves` : ce que la loge n'a pas vu ; `metamorphosesNeuves`) ; montrée dans sa niche, elle se retient vue (`voirDansLaLoge`). La carte de l'Éclat tombé sur sa forme ultime la montre, « Le porter » dessous (`MetamorphoseOuverte`, `Ouverts.tsx`) ; plus jeune, une phrase l'annonce. L'album l'a sur sa page légendaire, après sa forme ultime, et sa voie — l'acheter, sa forme ultime, l'Éclat (`lieu: 'eclat'`, sans jauge : un tirage). La niche ne lit pas les Éclats : le serveur dit le sien de chaque compagnon (`CompagnonPossede.eclat`, `compagnonsOf`), au profil comme à `GET /api/joueur/niche`, et la niche le retient (`NicheVue.eclat` — sans lui, le téléphone ne relit pas `montree` à 4). La loge ne propose pas de version sous elle (`cibleDeLEclat`), et le serveur la refuse en clair : elle n'a qu'une version, déjà rare. Un compagnon se dit à son genre (`le`, `enLePortant` : « en la portant », pour la tortue). L'ombre (cent mauvaises réponses en le portant) est peinte, pas livrée : elle attend sa règle. **La luciole** (le 20 octobre 2026, `COMPAGNON_DE_L_EXPEDITION`) **s'achète en boutique depuis le 31 octobre 2026** (le choix du propriétaire, l'Expédition effacée : `Compagnon.gagne` retiré, aucun compagnon ne le porte plus, et la galerie, l'album, « Tes compagnons » et les refus la disent comme les autres — le chemin qui suit ne vaudrait que pour un compagnon qui se gagnerait). Avant, elle ne s'achetait pas : la Première traversée — la première expédition menée au bout (partie le 16 novembre 2026) — et, depuis le 25 octobre 2026, la première salle complète du Cabinet de curiosités (la réconciliation de ses gardiens, `core/cabinet/gardiens.ts`, règle `cabinet.md` : l'Expédition, son départ fermé, ne l'amènerait plus à personne de neuf) l'offrent à prix nul, comme un coffre (`ProfileStore.offrirUnCompagnon` : une niche vide l'accueille, jamais à la place de celui qui y vit ; rend vrai s'il est neuf), et l'écran de fin le dit (`CompagnonRejoint`, `Ouverts.tsx`). « Que dans la collection, pas boutique » (le propriétaire) : la boutique, son achat, le coffre et « À la une » ne lisent que `COMPAGNONS_DE_LA_BOUTIQUE`, et la galerie la montre sans l'adopter (« Expédition », `Compagnon.gagne` — « Cabinet » et son chemin, le Cabinet ouvert : l'Expédition ferme son départ le même jour, `GalerieDesCompagnons` `cabinet` ; « Tes compagnons » de même, `venuesDeLaLuciole` — ces branches, et la prop `cabinet` de la galerie et de « Tes compagnons », que plus rien n'atteignait, sont parties le 16 novembre 2026) ; l'album la montrait, sa voie « En expédition : la Première traversée » (`voiesDeLAvatar`) — et, le Cabinet ouvert, « Au Cabinet : compléter une salle » d'abord, une voie chacune, que sa niche suit ; ce chemin de l'album, que plus rien n'atteignait, est parti le 10 novembre 2026 (`SA_VENUE`, `shared/album.ts` : la boutique pour tous, et un compagnon qui se gagnerait y écrit sa voie, `album-des-avatars.test.ts`) — celle de l'expédition tant que l'album dit la voie de l'Expédition aux légendaires (`voiesMontrees`, que l'album et la galerie relisent) : écrite en dur, elle se serait dite le jour où son départ ferme. Chaque refus dit où l'obtenir (`pourLAvoir` : « s'achète d'abord, à la boutique », pour tout compagnon). Le chemin de la luciole, qui disait la Première traversée ou la salle du Cabinet selon leurs drapeaux, est parti avec le code de l'Expédition, le 16 novembre 2026, avec son rattrapage du démarrage (qui avait mené une expédition au bout l'avait reçue une fois) : sa ligne offerte à prix nul reste à qui l'a (`luciole.test.ts`, `apres-l-expedition.test.ts`), et `ProfileStore.offrirUnCompagnon`, que le musée du Cabinet appelle encore. Sa métamorphose, la luciole-aurore (peinte le 20 octobre 2026, « peins-la ici »), s'ouvre comme les autres — sa forme ultime et l'Éclat —, sa voie partie de l'expédition (`voiesDeLAvatar`), son cadrage dans la niche essayé sur une maquette contre celui de la constellation (`CADRAGES`). `Compagnon.lumiere` reste facultatif, et `metamorphoseOuverte` lit le compagnon : un compagnon de plus sans lumière ne promet rien (`compagnons.test.ts`)
- `client/src/components/MonCompagnon.tsx` · `Jardin.tsx` · `jardin.ts` · `Trouvaille.tsx` · `Decorer.tsx` · `GalerieDesCompagnons.tsx` · `Cueillette.tsx` · `CadeauDuCompagnon.tsx` · `shared/soins.ts` · `shared/trouvailles.ts` · `core/soins.ts` · `server/src/soins.ts` — **« Mon compagnon », chez lui** (`/profil#compagnon`, la maquette validée par le propriétaire le 20 octobre 2026, `retours/2026-10-20/mon-compagnon/` : « trop de texte et pas assez visuel », « un mini jeu de s'occuper de son compagnon […] qu'à la fin on puisse avoir des choses supplémentaires ») : sa page, à la demande (`chezLui`, `ProfilApp.tsx` — la page du profil n'en télécharge rien), qui pose sa propre tête (« Comment ça marche » au bout du titre, les règles qui faisaient le mur de texte, `CommentCaMarche`) ; sur elle, la niche du coin s'efface (`body:has(.chez-lui)`) : il est là en grand. **La scène** : sa niche (`Arche`, ses volets dans son cadre quand il dort, `dansLeCadre`) au milieu de son jardin, dans le repère de la maquette — une cour de 358 sur 280, la niche au milieu, où chaque place se pose (`POSITIONS`, `jardin.ts`) — que l'échelle de la scène multiplie (`useEchelle`, `--k`) ; sa plaque, son nom, qui se touche pour le changer ; sa forme en gemme ; une seule pastille de geste en bas (« Décorer », sa friandise, la jauge du câlin) — les gros boutons « Le caresser » et « Le porter en avatar » de l'écran d'avant étaient « gros et pas jolis ». On le caresse en touchant sa niche ; les tours qu'il a appris (`TOURS` : la pirouette à 3 jours de complicité, le salut à 10, la danse à 20, le grand saut à 40) passent une caresse sur deux (`GESTES`, `Niche.tsx`). Au premier passage du jour sur ce téléphone il dort, volets fermés (`quizz.compagnon.reveil`), jamais s'il a déjà fait quelque chose aujourd'hui. **Ses trois envies du jour**, par compagnon (`profile_envies`) : le goûter — sa friandise s'envole jusqu'à lui (`FRIANDISES`, un os, un poisson, une fraise, une goutte de miel) —, le câlin — chaque trait du doigt sur sa niche remplit la jauge — (`POST /api/joueur/compagnons/:cle/envie`), et une partie de **cueillette** (`Cueillette.tsx`) : trente secondes, le doigt le guide, une friandise vaut un, une étoile trois, un nuage le mouille ; jouée au téléphone, son score s'écrit à la fin (`POST …/cueillette`, `lireLeScore` : deux cents au plus, vingt-cinq secondes entre deux parties, `ECART_ENTRE_DEUX_CUEILLETTES_MS`), la première du jour comble l'envie de jouer, trois étoiles à 10, 20 et 30, un record par compagnon. Les trois comblées, **son cadeau** (`POST …/cadeau`) : une trouvaille tirée une fois au serveur (`tirerUneTrouvaille`, la graine du profil, du compagnon et du jour ; `CHANCES_DU_CADEAU`, une trouvaille qu'il n'a pas pèse `POIDS_D_UNE_NEUVE`), jamais redonnée — rouvert, il redit ce qu'il a donné ; tous les sept jours de complicité, le grand, une rare ou une épique (`prochainCadeauGrand`). **La complicité est le compte de ses cadeaux ouverts** (`profile_cadeaux`), à chaque compagnon : un jour manqué ne retire rien (il ne boude jamais, `retours/2026-10-16/compagnon/principe.md`). **Ses trouvailles** — trente, en cinq raretés (`TROUVAILLES`) — se relisent des cadeaux, doubles comptés, pour le profil entier (`inventaire`) ; les deux légendaires sont des exploits dérivés (`exploitsAtteints` : la fontaine à cent jours de complicité avec l'un d'eux, l'étoile filante à dix cueillettes à trois étoiles), jamais un tirage. **Son jardin**, à chaque compagnon (`profile_compagnons.jardin`, du JSON), s'agrandit avec sa complicité (`TERRAINS` : le petit coin, la cour à 7 jours, le jardin à 25, le domaine à 60 — trois, cinq, sept, dix places, `PLACES_DU_JARDIN`, chacune sa sorte : un grand objet, le sol, le ciel) ; le serveur vérifie chaque place (`verifierLeJardin` : ouverte, à sa sorte, autant de copies qu'il en a — `PUT …/jardin`), et la lecture ne montre que ce qui vaut encore (`jardinMontre`). Plus large que l'écran, le jardin défile dans sa scène, deux flèches le disent. **« Décorer »** (`Decorer.tsx`) : son jardin — chaque place se touche, le terrain qui vient dans la brume — et ses trouvailles par rareté, celles qui manquent en silhouette ; l'onglet « Sa niche », sa forme et ses ornements (`SesFormes`, `SaNicheSEmbellit`). **Son chemin** : ses formes, sa métamorphose, les ornements de sa niche, sur un seul fil, l'or jusqu'où ses bonnes réponses l'ont mené ; une étape touchée se montre dans sa niche le temps d'un regard. **« Tes compagnons »** (`TesCompagnons`) : les siens d'abord, celui de la niche pressé, les autres installés d'un toucher — le profil les montre en attendant leur lecture : sans lui, ils passaient un instant pour des compagnons à adopter —, puis ceux qu'il n'a pas, leur prix — ou, pour un compagnon qui se gagnerait (aucun depuis le 31 octobre 2026 : la luciole a son prix), « Expédition » — « Cabinet », le Cabinet ouvert, comme la galerie (`venuesDeLaLuciole`, parti le 16 novembre 2026 avec cette branche, que plus rien n'atteignait) : la rangée disait « Expédition » quand la fiche qu'elle ouvre disait « Cabinet » ; sans l'arche de la galerie, qui touchait le « C » dans ses 53 pixels —, qui ouvrent la galerie. **« Tous les voir »** (`GalerieDesCompagnons.tsx`) : tous, la luciole comprise (à son prix depuis le 31 octobre 2026 ; « Expédition », puis « Cabinet », tant qu'elle se gagnait), sans passer par la boutique — chacun sa fiche, ses formes et comment l'avoir —, adoptés sur place (`confirmDialog`, `choixDialog` quand un autre vit dans la niche), puis accueillis, un nom à leur donner ; sans compagnon, la page les montre tous les quatre. Rien n'y rapporte de confettis ni d'expérience, rien n'y donne d'avantage (invariant 8), et les trouvailles ne se voient que chez lui. `jardin.test.ts` (les règles pures), `soins.test.ts` (au banc : un jour, huit jours, un jardin refusé puis relu après un redémarrage, les légendaires, un profil supprimé) ; `server/scripts/rendu-compagnon.ts` en fait le tour au téléphone

- `shared/collectionneurs.ts` · `core/collectionneurs.ts` · `server/src/collectionneurs.ts` · `client/src/views/Collectionneurs.tsx` — **les collectionneurs** (`/collectionneurs`, la maquette retenue le 9 novembre 2026, `retours/2026-11-09/classement-des-collections/` — « c'est parfait », le propriétaire ; « Classement des collections » — son nom partout où il se lit, `TITRE_DES_COLLECTIONNEURS` (`client/src/titres.ts`), « Les collectionneurs » jusqu'au 9 novembre 2026 —, le gros bouton de « Mon profil » sous « Ma collection », qui dit sa place et sa valeur au dernier relevé, `PublicProfileDetail.collectionneur`) : la valeur d'une collection en carats — chaque avatar de l'album à sa gemme, un Divin à 200 (huit légendaires), un Éclat posé et un maître au prix d'un légendaire, l'étoile du zénith d'un légendaire scellé — sa voie d'origine tenue, masquée ou non (`legendairesScelles`, `ReleveDeCollection.scelles` : `sceaux` y est aux défis du Cabinet) — au prix de deux, les sceaux du Cabinet à leur métal, les autres trophées et les timbres, le style ; les barèmes : `docs/reference/baremes.md` —, et la place de chacun dans sept catégories (la collection, le niveau dès le deuxième, les maîtres, les sceaux d'or, les légendaires, les scellés — sur `LEGENDAIRES_SCELLABLES`, que `collectionneurs.test.ts` recompte —, les Éclats), par la règle de tous les classements (`classerLesCollectionneurs`, invariant 15) ; qui n'a rien de ce qu'on classe n'y est pas. Sa place en tête, les Divins en bandeau puis leur salle — **ils comptent et se montrent** (le choix du propriétaire, le même jour : « en avoir un devrait être vraiment mis en avant »), seul leur chemin reste secret (invariant 21) ; dans leur salle, chacun dit son nom, descendu ou sous son voile (le 22 novembre 2026 — « Pas encore descendu », jusque-là) ; **descendu, le premier sur qui il est descendu, lui seul** (le 6 décembre 2026 : « uniquement le premier joueur qui l'a eu », le propriétaire) — son avatar au bandeau, « chez Léa » dans la salle, qui ouvre sa vitrine, sans « +N » ; masqué, « sur un joueur », jamais le suivant à sa place —, lu de la liste des descentes (`divinsDescendus`, dans l'ordre de leur date ; `ClassementDesCollections.divins`, `premier`) et non plus des Divins de chaque fiche, dont l'ordre était celui du classement : le bandeau montrait le mieux classé ; les pastilles de chacun, sa vitrine, le face-à-face et « N descendus sur 19 » comptent toujours tous les siens ; un Divin qui descend refait la fiche de son porteur dans le relevé (`refaireLaFiche`, depuis le 6 décembre 2026) : la salle le montre dès la visite suivante, comme l'album, sans attendre le relevé d'après —, les puces, « Tous · Mes amis » (ses amis reclassés par la page), le podium en cartes au cadre de leur ligue, la liste jusqu'au dixième (`TETE_DU_CLASSEMENT`) puis « Voir la suite », un paquet à la fois (`GET /api/collectionneurs/suite/:categorie?depuis=`, `Collectionneurs.suite`, `PAQUET_DE_LA_SUITE` : « j'aimerais voir tout le monde », le propriétaire, le 9 novembre 2026 — tout envoyer ferait grossir chaque visite avec le nombre de profils ; la page tient la suite au relevé qu'elle prolonge, et les fiches de sa visite l'emportent sur celles de la suite), la vitrine d'un joueur (`GET /api/collectionneurs/:id` : ses trois pièces maîtresses, ses Divins d'abord ; famille par famille, puis ses trophées et son style en vignettes, `TropheesEtStyle` — la fiche porte les comptes de son style, `FicheDeCollectionneur.style`, combien et jamais lesquels, `piecesDuStyle`) et le face-à-face du palmarès (`lignesDuFaceAFace` : jamais les thèmes, qui s'achètent). Le barème, replié sous le classement, se montre plutôt qu'il ne se lit (« pas un gros pavé », le propriétaire, le 9 novembre 2026 ; `LeBareme`, rendu seulement ouvert) : l'escalier des gemmes, puis une gemme d'or par légendaire — l'Éclat et chaque matière, le maître, l'étoile du zénith, le Divin —, que `enLegendaires` ne dessine que s'il tombe juste, puis les trophées et le style en vignettes ; chaque pièce se dit entière à l'oreille (`.sr-only`), et une valeur de barème qui change s'y lit d'elle-même. Ce que « Ma collection » compte, la valeur le lit aux mêmes règles (`ProfileStore.collectionDe` reprend les champs de `toDetail`, puis `releveDeLaCollection` l'album des avatars et celui des trophées) — sans les écussons, qui relisent toutes les réponses de tous les modes. **Le relevé de tous ne se fait jamais sur le chemin d'une requête** (« attention à la performance pour ne pas geler le serveur », le propriétaire) : absent ou vieilli (`RELEVE_GARDE_MS`), il se refait en fond derrière la réponse, un à la fois (`relever`), les profils lus par paquets (`PROFILS_PAR_PAQUET`, `byIds`), comptés par tranches qui rendent la main (`PROFILS_PAR_TRANCHE`, `rendreLaMain`) et laissent passer la question d'une soirée (`laisserPasserLaSalle`), sous le nom « fond · collectionneurs » ; les épreuves validées de tous d'un lot (`CampagneStore.paliersDeTous`, par l'index partiel : `collectionneurs-index.test.ts`), les thèmes achetés (`ProfileStore.themesAchetes`) et le quiz du jour (`JourStore.resumesDeTous`), chacun en un seul texte JSON ; les ligues de la mémoire des duels (`liguesDeTous`). Gardé dans `meta` (`collectionneurs`, l'empreinte du barème avec : un barème changé le refait), un réveil le reprend sans rien relire. La page lit la mémoire ; sa fiche seule se refait à sa visite — ses paliers et ses amis d'un lot (`collectionneurDe`), ses thèmes, son quiz du jour, de front —, gardée une minute (`FICHE_GARDEE_MS`) : un aller-retour en tout (`collectionneurs-page.test.ts` le compte). Les masqués et les suspendus ne s'y classent pas, sauf pour eux-mêmes, et le rangement se refait quand l'un d'eux change (`JourStore.versionDesExclus`) ; les homonymes s'y marquent dans l'ordre d'arrivée (invariant 17). Sa carte dit la valeur et la place du dernier relevé (`CarteDeJoueur.profil.collection`, par `ProfileStore.resumeDuCollectionneur`, que `server.ts` branche sur `Collectionneurs.resume` : de mémoire, la carte ne l'attend ni ne le refait), un cartouche sous l'illustration (`CartoucheDeCollection`, `.carte-collection`) qui mène aux collectionneurs hors d'une soirée — à sa vitrine pour la carte d'un autre (`#vitrine-<id>`, que la page ouvre puis efface) —, jamais en salle, dans la loge, ni sur la page même. La page peut être à l'affiche du QG — la première qui ne s'y ferme pas (`pageALAfficheDeLAdresse`, règle `qg.md`) — : son gros bouton dit « Nouveau » jusqu'à la visite (`PublicProfileDetail.affiches`, lues dans le lot de sa boutique, `nouvelle`). **Rien n'y bouge quand on navigue dedans** (« ça a l'air de bouger […] on dirait que c'est instable », le propriétaire, le 9 novembre 2026 ; `collectionneurs-stable.test.ts`, et la passe `24-ce-qui-bouge` de `rendu-collectionneurs.ts`, qui filme la page image par image et doit dire zéro partout) : ce que la page montre d'une catégorie et d'un cercle est une fonction pure (`vueDuClassement`, `vuesDuClassement` pour les quatorze) ; sa place s'écrit d'avance dans chacune, toutes dans la même case, une seule montrée (`SaPlace`, `.cl-sa-place-cases` — écrite seule, elle faisait de 74 à 107 pixels d'une puce à l'autre, et les puces sautaient de 33 pixels sous le doigt ; Chrome le rattrape en faisant défiler la page, sauf en haut, Safari jamais) ; une carte du podium a la taille de son rang, la pastille de ses Divins à cheval sur son pied, hors du flux (sous sa valeur, elle la grandissait de 26 pixels : le troisième plus haut que le deuxième, la liste poussée d'autant) ; ses lignes n'entrent pas en glissant (`.cl-liste .lb-row` : d'une catégorie à l'autre, seules celles que la page déplaçait rejouaient leur entrée, deux sur sept) ; et la vitrine s'ouvre sur son nom, sa collection d'un bloc quand elle arrive, dans une feuille à hauteur fixe (`VitrineOuverte`, `.cl-vitrine-feuille` : ses tableaux écrits d'abord, ses pièces maîtresses les poussaient de 228 pixels en arrivant). Ce qui s'ajoute au-dessus des puces garde une hauteur qui ne dépend pas de la puce choisie ; ce qui arrive après coup dans une feuille ne se pose jamais au-dessus de ce qu'on lit ; et ce qui s'y resserre ne se règle que sur la page (`.cl-page`), jamais sur une vue — depuis le 10 novembre 2026, son podium se voit sans défiler, à des pas de hauteur d'écran (le piège « Le classement des collections montre son podium sans défiler », plus bas). Ses voisins (`autour`) ne sont que ceux que la liste ne montre pas : onzième, le dixième s'écrivait deux fois

## Les pièges

- **Le Sphinx de l'accueil se pose par-dessus l'accueil, jamais dedans**
  (règle `sphinx.md`) : sa visite est une fenêtre fixe, rendue après la barre
  du menu ; seule son épingle vit dans la page, à droite du nom d'« Entre
  amis » (`AccueilJouer` `epingle`), entre deux cartes — et l'accueil lui rend
  ailleurs les pixels qu'elle prend, pour tenir encore en 360 × 640.

- **Une pièce de plus à la collection se compte aussi dans sa valeur.** Une
  famille, une ligne ou un objet neuf de « Ma collection » — un album, une
  section de l'album des trophées — entre dans `ProfileStore.collectionDe`
  et dans `releveDeLaCollection` (`core/collectionneurs.ts`), qui le compte à
  sa gemme ou le range parmi les sections à part (`SECTIONS_A_PART`), avec sa
  ligne de barème ; sans quoi le classement des collectionneurs l'ignore
  sans le dire. Une règle de compte qui change monte `VERSION_DU_RELEVE` :
  le relevé gardé d'avant se refait au premier passage.

- **Le classement des collections montre son podium sans défiler — et sur
  le petit téléphone, il y tient à quelques pixels** (le 10 novembre 2026 ;
  le propriétaire : « j'aimerais bien que tu regardes les écrans, m'habiller,
  mon compagnon, classement des collections. Dans la mesure du possible
  j'aimerais que l'on puisse avoir tout sur le même écran ou presque »). Un
  classement défile par nature — sa liste est son contenu — : le « presque »,
  ici, c'est sa place, les Divins, les puces et le podium au-dessus de la
  barre du menu, et la liste dès qu'il reste de la place. Avant, le podium
  finissait sous le menu partout, sauf sur le plus grand téléphone : de
  289 px en 360 × 640, de 230 en 390 × 664, de 189 en 360 × 740, de 82 en
  412 × 800, de 50 en 390 × 844 — le titre sur deux lignes en 360 de large
  (334 px à 2 rem, pour 320), sa place (107 px), les Divins (118), trois
  rangées de puces (120), le podium (161), et de 26 à 40 px entre chacun.
  Rien n'a changé de place, ni un nom, ni un geste, ni leur ordre. **Ses
  mesures sont des variables posées sur `.cl-page`** (le bloc « Le premier
  écran », en tête de la section des collectionneurs de `styles.css` :
  `--cl-haut`, `--cl-ecart`, `--cl-titre`, `--cl-place`…, et deux échelles,
  `--cl-divins` et `--cl-podium`, qui ne réduisent que ce qui se regarde —
  la rangée des six, l'illustration d'une carte —, jamais un texte), à cinq
  pas de hauteur d'écran : le petit téléphone ; 720 px ; 820 px, où chaque
  bloc reprend sa taille ; 900 px, où les puces reprennent leurs trois
  rangées ; 1000 px — une tablette, un ordinateur —, où reviennent les
  marges d'avant (`--cl-air`). Chaque pas est le plus large qui montre le
  podium à sa plus petite hauteur, et dès 820 px sous l'encoche d'un
  iPhone : l'application installée y perd 51 px, sans changer de pas. Ce
  qu'un téléphone y change : **les sept puces en deux rangées** sous 900 px
  de haut — la valeur et ce que chacun a fait (Collection, Niveau, Maîtres,
  Cabinet), puis ses avatars (Légendaires, Scellés, Éclats) : les mêmes,
  dans le même ordre, sur vingt-quatre colonnes pour que la première rangée
  suive la largeur de ses noms (« Collection » y tient encore au texte
  agrandi à 130 %) ; et sous 720 px, **le surtitre « Profil » se tait à
  l'œil** — « ← Mon profil », juste au-dessus, le dit —, et **ce qui manque
  pour passer le suivant tient sur une ligne** : « Encore 2 légendaires
  scellés », puis « pour passer Hugo » s'il tient entier à sa suite
  (`SaPlaceDans`, `.cl-sa-place-manque`, comme la `suite` d'un gros
  bouton) — sur deux lignes dans une seule des quatorze vues, il donnait sa
  hauteur au bloc dans toutes, 97 px pour 85. Cachés à l'œil seulement,
  jamais par `display: none` : le lecteur d'écran lit le surtitre et la
  phrase entière à toutes les tailles, et la phrase reprend ses deux lignes
  dès 720 px. **Une puce se touche sur 44 px sans grandir** : sa cible
  déborde d'elle (`::after` — une puce fait 36 px de haut, « Tous · Mes
  amis » 32 ; comptée de l'intérieur de son bord, d'où 5 et 7 px de part et
  d'autre), les rangées se suivent à 44 px, dix pixels au moins de « Tous ·
  Mes amis » aux puces ; le titre du barème se touche sur toute sa boîte
  (28 px avant), et « ← Mon profil » passe devant le titre remonté sous
  lui — l'écart resserré, 38 px de ses 44 se touchaient encore. Mesuré ce
  jour-là (`server/scripts/rendu-collectionneurs.ts`, les états `25-…`, le
  client construit d'abord, depuis `server/` : `npx tsx
  scripts/rendu-collectionneurs.ts ../export/collectionneurs 25-`) : le
  podium à 21 px au-dessus du menu en 360 × 640 — les pastilles de ses
  Divins à 9 —, 45 en 390 × 664, 39 en 360 × 740, 112 en 412 × 800, où la
  première ligne de la liste se voit entière, 86 en 390 × 844 — 35 sous
  l'encoche (`ENCOCHE=47`) —, 113 en 412 × 915, une ligne entière aussi ;
  pour un nouveau venu classé nulle part (« Pas encore au classement »,
  sans avatar), de 30 à 122 px ; sans aucun Divin descendu, les mêmes. Ce
  qui le ferait repasser sous le menu du petit téléphone : quoi que ce soit
  de plus au-dessus du podium, une huitième puce si elle ouvre une
  troisième rangée (44 px), un titre repassé sur deux lignes. **Sous un
  thème à police large, il y repasse** : en 360 × 640, son titre prend deux
  lignes et le podium finit sous le menu — de 11 px sous le Carnet, de 24
  sous l'Olympe, de 55 sous la Game Boy, dont la police grandit aussi sa
  place ; il tient en 390 × 844 sous les trois (27 à 44 px), et sous la
  Pâtisserie dès 360 × 640 (13 px — un thème qui borde ses onglets prend
  8 px). Mesuré une fois, le thème porté par Léa le temps d'un essai :
  `THEME` ne pose que l'Ivoire, les autres feuilles viennent à la demande.
  **Rien n'y bouge davantage** : une variable ne se pose que
  sur la page, jamais sur une vue ; le script mesure les quatorze vues de
  chaque taille — un profil classé, un nouveau venu, sans Divin — et sort
  en erreur si un bloc change de place de l'une à l'autre, si le podium
  passe sous le menu, si un geste se touche sur moins de 44 px (mesuré au
  point touché, `elementFromPoint` : la boîte d'une puce ne dit pas sa
  cible), si un texte passe sous `--t-label`, si une puce est plus étroite
  que son nom ou si la page déborde de côté ; il dit aussi ce que chaque
  écran tait à l'œil. `collectionneurs-stable.test.ts` garde les pas, les
  deux rangées, les cibles et ce qui n'est caché qu'à l'œil. La page ne lit
  pas le profil : la niche du compagnon n'y vient pas.

- **Un modificateur de classe court se cherche dans la feuille avant d'être
  posé.** `styles.css` a des règles à une seule classe, posées pour toute
  l'application : `.invite` (l'invitation de l'écran commun, en colonne),
  `.niche` (la niche du coin, en position fixe), `.fait` — `.expedition`
  aussi, jusqu'au 16 novembre 2026, partie avec la page de l'Expédition. La
  plaque de son nom, `chez-plaque invite`, passait sur deux lignes, et la
  pastille « Dans ta niche » de la galerie, `galerie-condition niche`,
  partait se cacher au coin de l'écran. Les composants de sa page ont pris
  des noms à eux (`sans-nom`, `dans-la-niche`, `passe` ; `en-expedition`,
  parti le 16 novembre 2026 avec la branche qui le posait).

- **« Mon compagnon » tient sur un écran, ou presque — et ses mesures
  suivent une pente, pas des pas** (le 10 novembre 2026 ; le propriétaire :
  « J'aimerais bien que tu regardes les écrans, m'habiller, mon compagnon,
  classement des collections. Dans la mesure du possible j'aimerais que l'on
  puisse avoir tout sur le même écran ou presque »). Sa page faisait 951 px
  en 360 × 640 pour 575 visibles au-dessus du menu — sa scène, ses envies
  coupées de 4 px, son chemin et « Tes compagnons » dessous, 407 px à faire
  défiler — et 973 en 412 × 915 pour 850. **Rien n'y a changé de place, rien
  ne s'y est ajouté ni renommé** : sa tête et « Comment ça marche », sa
  scène, ses envies, son chemin, ses compagnons, les mêmes boutons. La place
  se gagne sur ses mesures, des variables posées sur sa page (`.chez-page`,
  le bloc « Tout chez lui sur un écran, ou presque » de `styles.css` ; la
  coquille que `ProfilApp.tsx` pose dès que l'écran est le sien, avant même
  que son code n'arrive et sans compagnon aussi : posées par `.chez-lui`, sa
  tête aurait bougé à son arrivée). Chacune s'écrit « le plus serré, plus ce
  qu'elle reprend au bout de la pente » —
  `calc(5px + var(--chez-aise) * 9 / 280)` : un écart de 5 px sur un
  téléphone, de 14 comme avant sur un grand écran — : `--chez-aise` est ce
  que l'écran a de hauteur **utile** au-delà
  de 800 px, jusqu'à 280 de plus (`100svh` moins l'encoche et la barre du
  bas). **Une pente, pas des pas de `min-height`** : un iPhone en application
  installée perd 81 px à son encoche et à sa barre, que `min-height` ne voit
  pas — au pas de 820 px, il prenait en 390 × 844 les mesures d'un écran plus
  grand que lui, et « Tes compagnons » passait de 40 px sous le menu (mesuré,
  `ENCOCHE=47`). Au plus serré : 2 px au-dessus de « ← Mon profil », dont la
  boîte de 44 px laisse le titre remonter sous son texte (le lien passe
  devant, pour garder ses 44 px sous le doigt) ; « Mon profil », au-dessus du
  titre, caché à l'œil seulement sous 1080 px de haut — le lien d'au-dessus
  le dit déjà — ; un titre de 1,4 rem, 5 px entre ses blocs, des cartes à
  7 px de marge, le rond d'une envie de 42 px (le bouton entier, son nom
  dessous, reste une cible de doigt), une étape de 44, le fil de son chemin
  remonté de 6 px dans l'écart de sa carte, « Tous les voir » sur une ligne
  de 22 px, sa cible à 46. La pastille de leur complicité s'écrit à la taille
  d'une étiquette sur un téléphone : en 360 de large, à côté d'elle, « Ses
  envies du jour » passait sur deux lignes, 18 px de plus avant ses envies.
  **La ligne de son cadeau se dit en morceaux** sous 1080 px de haut
  (`CE_QUE_DIT_LE_GRAND_CADEAU`, `ceQueDitLeCadeau`, `.chez-cadeau-detail`,
  comme la ligne d'un gros bouton) : l'essentiel — « Sept jours de
  complicité », « Ses trois envies sont comblées » —, puis ceux de ses
  morceaux qui tiennent entiers ; sur deux lignes sous un titre déjà sur
  deux, elle faisait 16 px de plus que ses trois envies, et tout descendait
  le jour du cadeau. Le lecteur d'écran lit la phrase entière, un grand écran
  la montre, « Comment ça marche » et la légende de « Décorer » la redisent.
  **Sa scène ne rapetisse jamais : elle se rogne** (`.chez-scene`,
  `max-height`) — l'échelle de sa cour (`--k`, `useEchelle`) reste celle de
  sa largeur, et son cadre, haut de 280 à cette échelle, s'arrête à ce que
  l'écran lui laisse au-dessus du menu, le reste de sa page compté
  (`--chez-reste`) : il perd de la pelouse par le bas, et la pastille de ses
  gestes, posée sur son bord, remonte avec lui. Jamais sous son plancher —
  sa niche, sa plaque, 8 px d'air, la pastille : `--k` × 180,6 + 88 px. En
  360 de large, sa cour y est déjà (248 px) ; en 390, elle rend 9 px dans
  Safari ; en 412, jusqu'à 14. Une pièce de plus au pied de sa niche, ou une
  pastille plus haute, bouge ce plancher. Mesuré ce jour-là
  (`server/scripts/rendu-compagnon.ts`, la passe `tailles`, le client
  construit d'abord, depuis `server/` :
  `SEULEMENT=tailles npx tsx scripts/rendu-compagnon.ts ../export/compagnon` ;
  `ETATS=chez,cadeau` pour quelques états), ses trois envies à combler : en
  360 × 640, sa scène, ses
  envies, son chemin (41 px de libre) et le titre de « Tes compagnons »
  au-dessus du menu, sa rangée dessous — la page défile de 99 px ; en
  390 × 664, un iPhone dans Safari, de même (50 px de libre, 90 à défiler) ;
  en 360 × 740, toute sa page, 8 px de libre, sans défiler ; en 412 × 800,
  28 ; en 390 × 844, 51 — 16 sous l'encoche, où le chemin passait de 30 px
  sous le menu — ; en 412 × 915, 44. De même quand il dort, pendant le
  goûter et le câlin, une forme regardée, son grand cadeau prêt (un nom de
  seize lettres : 7 px de libre en 360 × 740), tout fait pour aujourd'hui,
  un domaine qui défile ; sans compagnon, ceux qu'on peut adopter tiennent
  partout. Sur une tablette (768 × 1024), tout tient, 33 px de libre —
  « Tes compagnons » y passait de 75 px sous le menu ; passé 1080 px de haut,
  la page d'avant, au pixel (photos comparées en 412 × 1100 et 768 × 1100 —
  seul bouge l'anticrénelage d'un deux-points, dans la ligne du cadeau, que
  ses morceaux posent autrement). **Sur le petit téléphone, « Tes
  compagnons » ne peut pas tenir** : sa scène ne se rogne pas en 360 de
  large, et tout le
  reste est à son minimum — il faudrait le rapetisser. **Sa marge du bas
  se dit au ressort des marges** (`--chez-bas`, de rien sur un téléphone :
  `body.avec-menu .player-shell.chez-page { --marge-du-bout }`, le bloc « La
  marge du bout se resserre », règle `css.md`) — sans quoi il lui reprend
  les 24 px d'une page à menu, et ce qui dépasse l'écran passe derrière le
  menu sans que la page défile. Ce qui la ferait
  défiler de nouveau : quoi que ce soit de plus sur sa page — une ligne, un
  bloc, un état de ses envies plus haut que ses trois ronds (103 px de carte
  au plus serré) —, en 360 × 740 d'abord, où elle tient à 8 px, et un pixel
  près pour ne pas défiler. **Un vétéran a 13 px de plus** : son chemin dit un
  titre sur deux lignes (« Amis pour la vie », dans une colonne de 66 px — le
  fil se trace à pas fixe, `PAS`, une colonne ne s'élargit pas pour son
  titre). Ses trois envies à combler (l'état `veteran` du script), tout
  tient à partir de 412 × 800 (15 px de libre ; 38 en 390 × 844, 3 sous
  l'encoche) ; en 360 × 740, le cadre de « Tes compagnons » passe de 5 px
  sous le menu, sans une ligne de texte, et la page défile de 12 ; en
  360 × 640, son titre passe de 7 px dessous. Sous le bandeau du service
  (58 px, une panne que l'administrateur annonce), tout tient encore en
  390 × 844 et 412 × 915, à 2 et 1 px ; il manque 16 px en 412 × 800, 49 en
  360 × 740. Le texte agrandi à 130 %, la page défile de 29 à 171 px selon
  l'écran : ses titres grandissent avec lui, c'est voulu. Le script sort en
  erreur si ce qui doit tenir ne tient plus — sa scène, ses envies, son
  chemin et le titre de « Tes compagnons » partout, toute sa page dès 740 px
  de haut, sans défiler dès 800 —, si la pastille de ses gestes touche sa
  plaque, si son jardin a de quoi défiler de haut en bas dans sa scène
  (rognée, son terrain s'arrête avec elle : `.chez-scene .jardin-terrain`),
  si l'essentiel de la ligne de son cadeau se coupe au bout, si son titre
  bouge pendant que la page se charge, pour une cible de doigt sous 44 px ou
  un texte sous 11 : il sonde chaque bouton au demi-pixel
  (`elementFromPoint`), et la plaque de son nom (34 px), les flèches de son
  jardin (34), ses places libres (41) et « Tous les voir » (40) n'y étaient
  pas — chacune a pris sa boîte de toucher, sans rien changer à l'œil, sur
  sa page seulement : « Décorer » garde les siennes
  (`.chez-plaque b::before`, `.chez-scene .jardin-fleche::before`,
  `.chez-scene .jardin-libre::before`, `.chez-lien::before`).
  `ma-niche.test.ts` garde l'ordre de sa page, la pente — chaque mesure, du
  plus serré à celle d'avant —, le plancher de sa scène et ce qui n'est
  caché qu'à l'œil.
  Relevé en passant, laissé : sur une tablette, où son échelle plafonne
  (1,25), sa cour reste calée à gauche d'une scène plus large qu'elle.

- **Une tête de page de plus laisse son coin à la niche.** La niche est
  posée par-dessus la page, en position fixe : rien ne la pousse, c'est la
  page qui s'arrête avant elle (`body.avec-niche`, le bloc « Sa place, page
  par page » de `styles.css` : 60 pixels à droite de la première ligne, sa
  hauteur quand la rangée suivante passerait dessous). Une page du téléphone
  de plus, ou une première ligne neuve — un bouton au bout de la barre du
  haut —, s'y range, puis `server/scripts/rendu-niche.ts` (client construit
  d'abord), aux deux tailles : il doit dire « rien sous la niche » partout.
  Un bouton s'arrête avant elle boîte comprise (`margin-right`, pas
  `padding-right`) : sa boîte passait dessous. Et une page qui colle sa tête
  en haut rejoint `body:has(.loge-collante, .sentier-tete)` : repliée, la
  niche couvrait le coin de la carte de la loge — sauf la boutique, où l'on
  essaie un compagnon dans la niche : elle y reste en vue, et ses rayons
  collés, un sélecteur segmenté, s'arrêtent avant elle par leur marge
  (`.boutique-rayons-defile`) — la place de la niche repliée
  (`--niche-repliee`, 40), la seule qu'une tête collée croise, pas celle de
  la niche dépliée (`--niche-place`, 60) ; un `padding-right` sur la bande
  ne gardait que la fin de ce qui défile, et « Fonds », « Objets » passaient
  sous elle, puis les 60 pixels cachaient « Objets » derrière la marge (les
  retours du 2 novembre 2026). Les cinq tiennent en 360 de large, mesurés
  au navigateur — le cinquième, « Bordures » (le 26 novembre 2026), y avait
  poussé « Objets » au-delà du cadre, sous la niche : ce qui tient se règle
  sur la place du cadre, pas sur l'écran (`@container rayons` : 12 px et
  2 px de marge au plancher dans les 272 px qu'il garde en 360 à côté
  d'elle, 13 px ailleurs ; règle `themes.md`). Le script ne mesure qu'en haut de page : une
  tête collée se regarde aussi défilée. **Le script ne voit que ce
  qu'il visite** : un écran qu'on n'atteint qu'en jouant y entre avec sa
  photo. Les fins d'un duel n'y étaient pas, et la croix du verdict, posée en
  absolu au coin, dormait sous la niche — la toucher ouvrait « Ma niche » (un
  retour du 19 octobre 2026). Une croix seule au coin passe au coin d'en face
  (`.duels-fermer`) : collée à la niche, on la prenait pour la sienne. Et
  l'encoche se regarde (`ENCOCHE=47`) : la niche descend avec elle, une page
  pas toujours d'autant.
- **Un écran de révélation de plus le dit à la niche** : `NicheALaRevelation`
  dans son bandeau, `nicheRetientSonSouffle()` dans le geste qui envoie la
  réponse, et sa règle (`reactionDuSolo`, sa part rare s'il en a une) ; le
  quiz du jour répond par l'écran des soirées, dont le QCM retient déjà le
  souffle. Sans eux, le compagnon
  reste de marbre sur ce mode, et grandit en silence :
  `niche-reactions.test.ts` compte les écrans qui le font. Une réponse qui
  revient sans verdict — l'essai du Mot mystère qui ne trouve pas encore, le
  nom refusé des Indices — rend le souffle (`nicheRelacheSonSouffle()`,
  `client/src/niche.ts`) : retenu d'un essai à l'autre, il assombrissait la
  niche deux minutes. Et rien de
  `client/src/niche.ts`, de `NicheReagit.tsx` ni de `shared/niche.ts`
  n'importe le catalogue ou les dessins : la soirée les télécharge pour
  chaque invité, l'anonyme compris.
- **L'avatar d'un profil se lit par `avatarPorte`**, jamais par
  `profil.avatar` : un emoji de collection au-dessus de son niveau (une
  soirée retirée l'a fait redescendre) ne se montre pas. Et un avatar
  n'entre dans une soirée que par `player:join`, qui demande
  `peutPorter` sur l'avatar **nettoyé** (`cleanAvatar` : ni demi-paire, ni
  emoji d'Unicode 13) : l'invité anonyme n'y porte aucun emoji de
  collection. La fiche de la soirée se relit ensuite à chaque diffusion
  (`Party.relireAvatars`) : un niveau qui redescend en pleine soirée lui
  rend l'avatar du profil, marques d'homonymie refaites. Ce que la salle
  voit de lui — légendaire, finition, Éclat — passe par une seule règle,
  `ProfileStore.badgeDe`, que l'instantané lit en mémoire et que les pages
  d'une soirée archivée lisent aussi, leurs profils chargés d'un coup
  (`byIds`) : l'archive ne garde que l'emoji de l'inscription, et le bilan
  montrait un emoji à qui portait un légendaire. Le souvenir et le bilan
  n'en recopient que l'avatar (`apparenceDeLAvatar`) : ni niveau, ni
  laurier, qui mentirait sur une soirée d'il y a un mois.
- **`PUT /api/joueur/moi` rend le profil léger** (`toPublic`), que la page
  fond dans le détail qu'elle tient (`ProfilApp.enregistrer`) : ce que seul
  le détail porte — le fond de carte (`fondPorte`) — s'y recopie de l'essai
  envoyé, sinon la carte de la loge garderait l'ancien. Une pièce de plus
  qui ne vivrait que dans `PublicProfileDetail` suit le même chemin.
- **La carte de la loge se colle sans bande** : `.loge-collante` ne peint
  rien, c'est la carte, opaque sur sa seule forme, qui cache ce qui défile
  dessous (`background-color: var(--bg)`, à part de ses dégradés, qu'un
  téléphone sans `color-mix` laisse tomber). Le fond uni de la bande posait
  un rectangle à angles droits sous ses coins arrondis — plus sombre que le
  halo, coupant net le décor d'un thème : « un rectangle noir en dessous
  de la carte » (le propriétaire, le 14 octobre 2026). Un calque de fond posé
  par-dessus le contenu de la carte en grand (le lambrequin du théâtre,
  `z-index: 1`) passe dessous sur elle, à la taille de la vignette : il
  cachait le prénom (`loge.test.ts`).
- **La loge tient sur un écran, ou presque — par ses mesures, sans rien
  déplacer** (le 10 novembre 2026 ; le propriétaire : « j'aimerais bien que
  tu regardes les écrans, m'habiller, mon compagnon, classement des
  collections. Dans la mesure du possible j'aimerais que l'on puisse avoir
  tout sur le même écran ou presque »). La pièce « Avatar » d'une habituée
  — sa finition, sa bordure, son sceau — ne montrait pas un seul de ses
  avatars sans défiler, sur aucun téléphone : ses gemmes finissaient à
  802 px et la première rangée de sa grille à 886, pour 575 visibles
  au-dessus du menu en 360 × 640, 779 en 390 × 844, 850 en 412 × 915. Rien
  n'a changé de place, ni un nom, ni un geste, et aucun bloc ne s'est
  ajouté — le même jour, il avait fait remettre les règles d'une série dans
  leur panneau : « un bloc en plus […] ça encombre l'écran » (règle
  `campagne.md`). **Ses mesures sont des variables posées sur sa page**
  (`.loge-page`, le bloc « La loge » de `client/src/styles.css`, dans sa
  section et pas en fin de feuille : `--loge-ecart` entre ses blocs,
  `--loge-bloc` entre ceux du panneau, `--loge-serre` et `--loge-fin` dans un
  bloc, `--loge-avatar`, `--loge-carte-rang`, `--loge-carte-ecart` et
  `--loge-carte-pied` pour sa carte, `--loge-rond`, `--loge-pastille`,
  `--loge-case`, `--loge-gemme`), à deux pas de hauteur d'écran. Sous 940 px
  — tous les téléphones —, les écarts se resserrent, le rond d'une pièce
  passe à 38 px (sa cible reste le bouton entier, son nom compris), l'avatar
  de la carte à 2,4 rem, une case à 64 px (50 pour un emoji), et les noms
  sous les ronds et les pastilles prennent leur hauteur de lettres. Sous
  760 — le petit téléphone, un iPhone dans Safari —, un cran de plus : la
  carte tait son niveau suivant et ses confettis (`XpMince`, cachés à l'œil
  seulement, les déclarations de `.sr-only` : l'accueil et « Mon profil »
  les disent en tête, et la carte, collée en haut, les gardait sous chaque
  pièce), son prénom et sa vitrine rapetissent un peu, les pastilles
  passent à 28 px, le rond à 36, et les écarts entre les blocs perdent
  encore deux pixels (4 et 6 px). Un grand écran — une tablette debout,
  940 px et plus — garde les mesures d'avant (photographié avant et après :
  38 pixels de différence sur trois millions, au raccord de deux morceaux
  d'une phrase). **Un réglage ne dit plus de phrase sous sa rangée**
  (le 17 novembre 2026 ; le propriétaire : « pas besoin de mettre du texte
  à chaque fois […] Ça vaut pour tous », puis « pour l'avatar tu peux aussi
  enlever les deux lignes de texte ») : la bordure disait ses crans (« Les
  Feuilles d'or · 7 crans sur 12 : encore 5 victoires… »), le sceau ce qu'il
  tenait (« Le Phénix est scellé : … »), en deux temps (`PhraseDuReglage`,
  `.loge-a-suite`, du 10 au 17 novembre 2026, et 38 px avant la grille
  sur une ligne). Ce qu'elles disaient se lit dans « Ma collection » — la
  fiche d'une bordure dit ses crans, celle d'un légendaire son sceau —, et
  la gemme de la page des avatars remonte d'autant : à 513 px en
  360 × 640 et 390 × 664, 567 en 412 × 915 ; une rangée entière d'avatars
  en 390 × 664, aucune encore en 360 × 640, où elle finit 6 px sous le menu.
  Sans duel classé, l'explication
  de la bordure reste entière, son lien « Jouer un duel » au bout : un
  nouveau venu la lit sur ses trois lignes. **Avec un compagnon, sa carte
  reste à 86 px du haut**, sous sa niche (82 px) : le haut de la page ne
  remonte que sans lui (`body:not(.avec-niche) .loge-page`), et aucun pas
  ne touche à `.loge-tete` ni à `.loge-collante` — une règle plus précise
  qui oublie la niche ferait passer la carte dessous. Mesuré ce jour-là
  (`server/scripts/rendu-loge.ts`, six tailles, le client construit
  d'abord, depuis `server/` :
  `npx tsx scripts/rendu-loge.ts ../export/loge` ;
  `SEULEMENT=avatar,pieces` pour quelques cas, `ENCOCHE=47` pour un iPhone
  installé, `--client=<dossier>` pour le client d'avant) — l'habituée et
  son compagnon, ses trois réglages : tout ce qui précède sa grille tient à
  chaque taille, ses gemmes à 573 px puis 628 — 2 px de libre au-dessus du
  menu en 360 × 640 (227 px dessous avant ; 20 de libre sans compagnon), 26
  en 390 × 664 (203 dessous avant) —, puis une rangée de ses avatars en
  360 × 740 et en 412 × 800, deux en 390 × 844 — une sous l'encoche d'un
  iPhone installé —, trois en 412 × 915 ; aucune, nulle part, avant. Le
  « presque » : en 360 × 640 et en 390 × 664, sa grille reste sous le menu
  — elle commence à 577 px, et il lui faudrait 42 px de plus en 390 × 664
  pour une rangée. Sa carte : 142 px, puis 126, puis 90 — ce qu'elle laisse
  à la grille une fois la page défilée passe de 433 à 485 px en 360 × 640.
  Un nouveau venu : deux rangées de ses emojis en 360 × 640, cinq en
  412 × 915 (aucune et trois). Les cinq autres pièces : ce qu'elles disent
  avant leur grille et une rangée au moins, partout — « Titre », ses trois
  titres, ne défile plus ; « Fond », « Thème » et « Gerbe » coupaient leur
  première rangée de 6 à 24 px en 360 × 640. Tout au plus long — les douze
  finitions du niveau 50 sur deux lignes, un Éclat en réserve, sept pages
  d'avatars — ne tient sur aucun téléphone : ses gemmes finissent 3 px sous
  le menu en 412 × 915 (209 avant). **Depuis les calques** (le 26 novembre
  2026), les trois réglages empilés sont un rail d'une ligne (66 px) : les
  gemmes de l'habituée finissent à 379 px en 360 × 640 (573 avant), 361
  sans compagnon — la place de deux rangées d'avatars sur le petit
  téléphone, trois en 390 × 664, quatre dès 740 px de haut, cinq en
  412 × 915 ; un nouveau venu — une seule page, sans gemme —, quatre en
  360 × 640, ses cinq dès 664 ; tout au
  plus long, un Éclat en réserve et sept pages, 11 px sous le menu en
  360 × 640 ; ses tenues gardées, la tranche du paquet descend tout de 8 px
  (le cas `tenues`). **Ce qui la ferait repasser sous le menu** — il reste
  196 px en 360 × 640 — : un réglage remis au-dessus de la grille plutôt
  que dans son calque (une rangée de pastilles, 47 à 49 px, son petit
  titre, 33), une ligne de plus sur la carte, un bloc de plus au-dessus
  du panneau, une phrase qui reviendrait sous une rangée. Le
  script sort en erreur si, dans un cas qui doit tenir, un bloc d'avant la
  grille passe sous le menu, à n'importe quelle taille, si la grille montre
  moins de rangées qu'attendu (`DOIT_TENIR`), si une cible de doigt descend
  sous 44 px ou un texte sous 11, si
  quelque chose passe sous la niche, ou si la barre de l'essai monte plus
  haut que le menu ; `loge.test.ts` garde l'ordre des blocs, l'absence de
  phrase sous la bordure et le sceau, et la feuille. **La barre de l'essai a la hauteur du menu, comptée comme
  lui** — ses rangées de 58 px, son filet, son pied, six pixels ou la barre
  d'accueil d'un iPhone (`.loge-barre`, `min-height`) : à 65 px plus la
  barre d'accueil, elle montait six pixels plus haut que lui
  (`ENCOCHE=47`). **Sauf sous un titre essayé**, où elle dit d'où il vient
  (le 30 novembre 2026, le propriétaire : « quand on clique sur Titre,
  j'aimerais bien voir comment on l'a obtenu, là où ça s'affiche porter ») :
  une rangée de toute sa largeur sous son nom et ses boutons, deux lignes au
  plus (`dOuVientLeTitre`, `shared/sentiers.ts` — la règle d'un trophée, le
  seuil et le métal de sa piste, le mois, le défi du Cabinet, le sentier —,
  `LigneDEssai.dOu`, `dOuDuTitre`, `.loge-barre-dou`) — seul titre à l'essai,
  ou dans la pièce « Titre ». **Le titre porté le dit aussi** (le même jour) :
  le toucher ne l'essaie pas (`essayer` l'ôte de l'essai), et la barre se
  taisait. Touché sans autre titre à l'essai, il ouvre la même barre, au même
  endroit — son nom, « Titre porté », d'où il vient, « Fermer », rien à porter
  (`BarreDuTitrePorte`) — ; à côté d'un autre essai, la barre garde ses
  boutons et dit d'où il vient dessous. La loge retient seulement qu'il a été
  touché (`porteTouche`) : retouché quand la barre ne parle que de lui, il la
  referme ; une autre pièce, « Fermer », et tout essai qui change autrement
  que par un titre — « Annuler », « Porter », une tenue glissée — l'oublient
  (`titreTouche`, un effet sur l'essai : `porter` et « Annuler », que
  `loge.test.ts` relit mot pour mot, n'ont pas à le savoir). Sinon, un titre
  porté juste après son essai se serait redit « porté ». Le lecteur d'écran
  l'entend dans l'annonce de la barre (`annonceDeLaBarre`), son nom devant la
  phrase quand la barre ne le dit pas. Elle fait alors 80 px, 97 sur deux lignes, et
  la page lui rend deux lignes — son retrait et ce que sa coquille
  retranche ensemble (`body.avec-menu:has(.loge-barre.avec-dou)`) : l'un sans
  l'autre, le bas d'une page longue restait dessous, ou une page courte
  défilait de vide. À la place de « Titre », à côté des boutons, la phrase
  n'avait que 157 px en 360 de large. La plus longue règle (92 caractères,
  Le Livre refermé) tient sur deux lignes en 360 × 640. `rendu-loge.ts`
  n'essaie qu'une finition : il ne mesure pas cette barre-là.
  Plus aucune cible d'avant ne reste sous 44 px
  (`D_AVANT`, vide) : « Version rare », sur la carte (30 px), est devenue le
  calque « Version » le 26 novembre 2026 (`MaVersion`, plus haut), et un titre de
  la pièce « Titre » en faisait 34 jusqu'au 17 novembre 2026, ses cellules 44
  depuis.
- **Les cinq pièces d'après l'avatar parlent sa langue : un en-tête d'une
  ligne, des vignettes, un pied — et pas une phrase de plus** (le
  17 novembre 2026 ; le propriétaire : « je trouve l'onglet titre, vitrine,
  fond, thème et gerbe pas pratique et peu lisible. Soit on est obligé de
  Scroll trop mais aussi la présentation ne donne pas trop envie. Aussi il y
  a dans theme, la plaque des thèmes qui est caché tout en bas », puis, sur
  la première refonte : « pas besoin de mettre du texte à chaque fois, ça
  doit être compréhensible et intuitif. Ça fait perdre de la place pour
  rien. Ça vaut pour tous »). Chacune posait une carte, son titre en grand,
  son icône et une phrase de deux ou trois lignes — 110 px avant la première
  chose à toucher —, puis de grosses cases à trois par rangée (un fond
  127 px, une gerbe 145, un thème 175), ou une ligne de 65 px par trophée ;
  la plaque, sous tous les thèmes, une ligne de classement entière par
  choix ; et la ligne de l'œil sous la rangée (`QuiLaVoit`) redisait où
  chaque pièce se voit. **La structure, que `rendu-loge.ts` lit** :
  `EnteteDeLaPiece` (`LigneDeCollection.tsx` — un `h3` en petites capitales,
  `.loge-entete-titre`, son compte en or ; sa `consigne` n'a plus de lecteur
  dans la loge, et n'en reprend pas), puis un conteneur `.loge-vignettes`
  dont les enfants directs sont les choix — un bouton, ou le `li` qui le
  tient —, puis `PiedDeLaPiece` (`VersLaBoutique` à côté d'`AGagner`, sur
  une ligne, chacun seulement s'il a quelque chose à dire). **Une seule
  règle d'état pour les cinq** (`classesDeLaVignette`, `ceQueDitLaVignette`,
  `LigneDeCollection.tsx`) : le cadre d'or (`selected`), ce que la carte
  montre ; son halo (`essaye`), montré sans être porté ; la coche (`porte`),
  dès qu'il le porte ; le point rouge (`neuve`) — et à l'oreille « , à
  l'essai », « , porté », « , nouveau ». Deux jeux d'aides divergeaient le
  premier jour (au Fond, le Velours porté avait son cadre sans sa coche, et
  « porté » ne se disait plus dans l'état d'arrivée) ; la grille des avatars
  garde la sienne (`ceQueDitLaCase`). Aucun mot d'état n'est écrit sous une
  vignette, ni aucune consigne : ce qui a quitté l'œil se dit à l'oreille
  (`aria-label`, `.sr-only`, et la règle d'un trophée par `aria-describedby`
  vers un bloc `hidden` **hors du bouton** — dedans, elle entrait dans son
  nom et se lisait deux fois). Pièce par pièce : **Titre**, du texte aligné
  sans bulle ni cadre ni fond (`.loge-titres`, `.loge-titre`,
  `.loge-titre-nom`), sur deux colonnes, chaque cellule de 44 px où le nom
  passe sur deux lignes sans faire grandir la rangée, sans filet entre les
  rangées (essayé : il redessinait une grille) ; l'emoji de ce qui l'a ouvert
  devant son nom en italique (`emojiDUnTitre`, `Apparence.tsx` : le trophée,
  celui du sentier d'un maître — `EMOJI_DES_MAITRES` —, 👑 un champion du
  mois, 🃏 un défi du Cabinet) ; montré, à l'or derrière un trait d'or ;
  porté, sa coche après lui (« ça prend trop de place, c'est brouillon […]
  ne pas mettre les sortes de bulles autour des titres », le propriétaire,
  sur des pastilles de 44 px : une colonne faisait défiler le vétéran de
  2020 px, deux de 917) ; **Vitrine**, « Sur ta carte », ses trois places
  numérotées (`.loge-emplacements`, `.loge-emplacement`, `.vide`,
  `.d-office` — une ✨ au lieu du numéro —, `.vient` quand une place se
  remplit), où l'on voit ce que le geste a fait (« Pour la vitrine est ce
  que l'on sait sur quoi on clique ? », le propriétaire) — une place pleine
  touchée se vide ; trois boutons fixes, rangés par numéro : vidée, la
  place reste sous le doigt et le focus avec ; puis les médailles à quatre
  par rangée (`.loge-medailles`), l'emoji dans son rond **à l'anneau de sa
  rareté** — la gemme de l'album, mesurée sur la part des joueurs
  (`rareteMesuree`, `.loge-medaille-gemme`, `--gemme` posée par la page ;
  une épique et une légendaire luisent ; dite aussi à l'oreille, après son
  nom) : « que dans la vitrine, le cercle des trophées soit à la couleur de
  la rareté de ceux ci, ce qui permettrait de direct identifier ceux qui
  sont plus dur à obtenir » (le propriétaire, le même jour) ; le métal d'une
  piste, qui tenait l'anneau, en pastille au pied du rond
  (`.loge-medaille-metal`, `.loge-metal-1` à `3`) ; la fiche reprend l'anneau
  ; son rang en pastille d'or au coin haut droit, la coche au
  coin haut gauche, « Les plus durs » le premier `li`, qui choisit d'un
  toucher la vitrine d'office. **On choisit par l'exploit** (« il faut que
  je sache ce que font les trophées de manière élégante. Sinon on choisit
  plus par l'exploit mais juste par l'icône et c'est nul », le propriétaire,
  le même jour) : toucher une médaille ne la pose plus sur la carte, il
  ouvre sa fiche sous sa rangée, comme l'album des trophées de « Ma
  collection » (`MaVitrine` tient la fiche ouverte, `LaVitrine` rend sans
  état, `FicheDeLaMedaille`, `.loge-fiche`, sa pointe sous la médaille,
  `--loge-fiche-colonne`, et `grid-auto-flow: dense` pour que ses voisines
  restent dans leur rangée) — la médaille en grand, son nom, son métal, sa
  rareté sans chiffre (`PART_DES_JOUEURS`), ce qu'il a fallu en une phrase,
  et un seul geste, le bouton d'or : « Sur ma carte », qui prend la première
  place libre, ou « Retirer de ma carte » ; carte pleine, il s'éteint et
  fait frémir les places et la vitrine de la carte collée, sans phrase. Une
  fiche à la fois, retouchée elle se referme ; elle prend le focus sur son
  nom (`useFiche`). La médaille est un bouton qui ouvre sa fiche
  (`aria-expanded`, `aria-controls`, plus d'`aria-pressed`), son état et son
  rang toujours dits ; la règle d'un trophée par `aria-describedby` ne vaut
  plus que pour les places. Une fiche fait 180 px : en 360 × 640, la page
  défile d'elle-même de 50 px pour amener le bouton à 7 px au-dessus du
  menu ; rien ne bouge au-dessus d'elle (`ficheDeLaVitrine`, `rendu-loge.ts`,
  qui sort en erreur sinon). Pas de « N trophées à gagner » (compté comme
  l'album, il disait 277 à côté des « 78 titres à gagner » de la pièce
  voisine, qui mène au même album) ;
  **Fond**, une petite carte (`fond-apercu carte-fond`, le
  Velours au halo de la carte d'office), trois par rangée ; **Thème**, deux
  onglets (`OngletsDuTheme` : « Mes thèmes », d'office, et « Mon podium » —
  « Ma plaque » jusqu'au 24 novembre 2026 —, son échantillon et un œil dessus,
  l'aperçu de sa marche au-dessus de ses choix — règle `themes.md`), un thème en vignette
  (`CaseDeTheme` : le haut de son aperçu, sa gemme, son nom), sans fiche
  dessous ; **Gerbe**, un bouquet de ses trois premières particules à une
  seule taille de police, l'éventail par `transform` (`.gerbe-bouquet`,
  règle `css.md`), quatre par rangée. Mesuré ce jour-là (`rendu-loge.ts`,
  `SEULEMENT=pieces,pleines` — `pleines`, un vétéran, `PLEIN` : soixante et
  un titres, quarante-deux trophées, tout le reste —, `--pieces=titre` pour
  quelques pièces), l'habituée et son loup : aucune des cinq ne défile plus,
  à aucune taille — sa vitrine défilait de 202 px en 360 × 640, ses thèmes
  de 549 —, le pied le plus bas celui de « Thème », 28 px au-dessus du menu
  en 360 × 640 ; la ligne de l'œil partie, la pièce « Avatar » y a gagné
  ses 21 px, puis 38 de plus sans les phrases de sa bordure et de son sceau
  (ses gemmes finissent à 513, 62 px au-dessus du menu). Le
  vétéran, en 360 × 640 puis 412 × 915 : 12 titres entiers puis 24 (4 et 23
  avant), 8 trophées puis 16 (2 et 5), 6 fonds puis 15, 6 thèmes puis 12, 9
  plaques puis 21 — 3 puis 12 depuis l'aperçu du podium au-dessus d'elles, le
  24 novembre 2026 (règle `themes.md`) —, 12 gerbes puis 20 ; en 360 × 640, sa vitrine défile de
  961 px (3536 avant), ses titres de 917 (1734). **Ce qui la casserait** :
  un choix qui ne serait pas un enfant direct de `.loge-vignettes` (le
  script ne le compterait pas), une phrase qui revient au-dessus d'une
  grille ou sous une vignette, une bulle autour d'un titre, une ligne de
  plus au-dessus des onglets du thème.
- **La pastille de « Profil » ne refait pas la page.** `GET
  /api/joueur/nouveautes` lit ce que la loge compte et rien d'autre
  (`ProfileStore.ceQueLaLogeLit`, le type `CeQueLaLogeLit` de
  `shared/loge.ts`) : elle refaisait tout le détail — seize allers-retours
  en quatre vagues — à chaque accueil, chaque « Mes quiz », chaque
  « Compte » (le banc du 16 octobre 2026, `retours/2026-10-16/`). Chaque
  champ vient du même endroit que dans la page (`ouvertsDe`, `etagereDe`,
  `themesPossedes`, `campagneDuProfil`) ; un champ de plus que
  `ceQuIlAPorter` lit s'ajoute au type, et `ToutDonne` oblige le serveur à
  le remplir. `profil-charge.test.ts` compare le compte de la pastille à
  celui de la page, et compte ses allers-retours — trois, ce qu'il a déjà vu
  de sa loge parti dans le lot de sa boutique (`achatsDe` `vus`), quatre
  jusqu'au 2 novembre 2026. La page du profil, elle,
  partage une seule lecture de la campagne (`CampagneStore.duProfil` :
  confettis, paliers, cote) entre sa boutique, ses portraits, ses fonds et
  ses bordures — qu'une panne dit à chacun là où il la lit, sous peine
  d'une promesse rejetée que personne n'attend.
- **L'accueil se lit d'un lot par magasin** (le banc du 2 novembre 2026,
  au dixième de cœur de l'hébergeur : chaque aller-retour y coûte au serveur
  dix à vingt millisecondes de processeur, et l'accueil en faisait treize de
  front, puis un derrière). Le profil (`achatsDeLAccueil` : sa boutique, ses
  dons et ses annonces, ses soirées, ses vies achetées), le quiz du jour
  (`JourStore.accueilDe` : sa carrière, ses trente derniers jours cherchés
  dans la base même, ses bonnes réponses, ses mercis) et la campagne
  (`CampagneStore.accueilDe` : son solde, ses sentiers lus une fois, le
  défi, les duels, ses mercis, le journal au bout) partent de front, et
  chacun passe à l'autre ce qu'il a lu pour lui en promesse, sans
  l'attendre — les vies achetées au bouton de la campagne, son solde de
  campagne et ses bonnes réponses du jour à la boutique (`boutiqueEtDons`
  `deja`). Une lecture de plus pour l'accueil rejoint le lot de son magasin,
  jamais un aller-retour à côté (`profil-charge.test.ts` en compte trois).
  Ses deux plus grosses lectures — ses épreuves validées, ses bonnes
  réponses du quiz du jour sur trente jours, 14 % de ce que la production
  lisait au quota de Turso le 3 novembre 2026 — se gardent d'une visite à
  l'autre, jusqu'à la réponse qui les change (`core/lecturesGardees.ts`,
  règles `sentiers.md` et `jour.md`) : tenues, elles cèdent leur place dans
  le lot à une instruction qui ne lit rien (`SELECT 1 WHERE 0`), et ses
  voisines gardent leur rang.
  Chaque part se rend à part, et la route rattrape chacune : ce qui tombe en
  la lisant n'ôte qu'elle ; un lot qui tombe les ôte toutes, comme une base
  qui se tait. Les missions de même, un lot par magasin
  (`ProfileStore.lecturesDesMissions`, règle `missions.md`). Au réveil, la
  campagne n'attend pas son journal des réponses : elle compte ses bonnes
  réponses dans son lot (`lireAuReveil`, règle `campagne.md`) — le premier
  accueil d'un réveil attendait le journal entier, 27,8 et 29,3 s en
  production les 6 et 7 novembre 2026.
- **La ligne d'un bouton de l'accueil dit l'essentiel en une trentaine de
  caractères, et le reste en `suite`** (`LigneDuBouton`, l'accueil en
  lignes du 9 novembre 2026). Une rangée n'a qu'une ligne sous son titre :
  `detail` doit tenir à côté d'une pastille en 360 de large — 33 caractères
  au plus, la borne d'`accueil-compact.test.ts`, qui essaie les plus longs
  (un palier 12, une série de 365 jours, 128 joueurs au défi) ; au-delà, il
  se coupe au bout sur le petit téléphone. Ce que la phrase ajoute va dans
  `suite`, coupé à ses jointures, chaque morceau avec sa ponctuation
  (« · 12 vies », « : reprends-le »), dans l'ordre où l'on accepte de le
  perdre — la feuille ne montre que ceux qui tiennent entiers : les vies
  avant le palier d'une épreuve laissée, « plus de vie » avant « avant
  minuit ». **Ce qui doit se lire au téléphone n'est jamais dans la
  suite** : la rangée des duels disait « Ligue d'or · cote 1084 », puis
  « · encore 3 duels pour ta récompense » à la suite — la phrase entière
  fait 58 caractères, une rangée de téléphone en montre 35 à 40 —, et la
  relance ne paraissait que sur une tablette ou un ordinateur : la
  maquette de l'accueil en lignes croyait qu'elle tiendrait sur une rangée
  de 390 de large. Le 10 novembre 2026, le propriétaire a fait appliquer
  la correction (`boutonDesDuels`) : tant qu'il lui reste des duels à
  jouer pour sa récompense de lundi, c'est elle que sa ligne dit d'abord —
  « Encore 3 duels pour ta récompense », 33 caractères, la borne même —,
  sa ligue et sa cote à la suite, « · ligue d'or », « · cote 1084 » : son
  blason dit déjà sa ligue ; sa récompense acquise, sa ligue et sa cote
  reprennent la ligne, « · +30 confettis lundi » à la suite. « · jusqu'à
  dimanche » et « · trois actes, trois gardiens » restent des suites qu'un
  téléphone ne montre pas. Ce qui tient se mesure, ne se devine pas :
  `server/scripts/rendu-accueil.ts` dit, taille par taille, ce qui est
  coupé au bout et les suites montrées. Et la phrase reste une phrase : le
  lecteur d'écran lit l'essentiel et ses suites d'un trait, et hors de
  l'accueil — le profil, le Cabinet — elle passe à la ligne, entière.
- **Ce que l'accueil resserre se resserre sous `.accueil-gestes`, pas sous
  `.accueil`.** Une feuille ouverte sur l'accueil — ses amis, les missions —
  est rendue dans `.accueil` : une règle écrite sous `.accueil` descend
  jusqu'à elle, et ce qu'elle pose des mêmes pièces prendrait les mesures
  resserrées — une ligne de choix porte les classes d'un gros bouton
  (`Choix`, `components/Pieces.tsx` : `.gros-icone`, `.gros-texte`,
  `.gros-detail`), et sa ligne se couperait au bout. Les règles des boutons
  visent donc `.accueil-gestes`, la colonne des boutons ; celles de la
  tête, l'enfant direct (`.accueil-tete > .identite-ligne` : la feuille des
  amis s'ouvre dans cette tête) ; seuls « À la une », la ligne des missions
  et leur place gardée, que rien d'autre ne pose là, se règlent sous
  `.accueil`. Une règle de plus de ce bloc se demande d'abord ce qu'une
  feuille ouverte par-dessus en hériterait.
- **Une ligne de plus dans l'accueil se regarde aux quatre tailles**
  (`server/scripts/rendu-accueil.ts`, le client construit d'abord, depuis
  `server/` : `npx tsx scripts/rendu-accueil.ts ../export/accueil` ;
  `SEULEMENT=habituee,chargee` pour quelques cas). Tout y tient à quelques
  pixels : en 360 × 640, les lignes sont à leur minimum (48-49 px) et il
  reste 13 px au-dessus du menu. Un mode de plus, c'est une ligne de 48 px
  qui passe dessous — un mode qui reviendrait à côté du Cabinet — ;
  ce qui s'ajoute au-dessus des boutons, une bannière, une annonce, de
  même. Mesuré le 9 novembre 2026 : l'habituée, 0 px sous le menu en
  360 × 640, en 360 × 740 (des lignes de 57-58 px), en 390 × 844 (65-66) et
  en 412 × 915 (70-71, la page à son plafond) ; le débutant et l'Ivoire,
  0 ; une journée chargée — une soirée en cours, un duel joué, le carnet,
  le défi commencé, le Cabinet en route —, 0 en 360 × 640 et en
  390 × 844 ; dans un navigateur au lendemain d'une soirée, 78 px en
  360 × 640 — la ligne du lendemain et « Installer l'application »,
  laissées sous les boutons : des lignes de passage, sept jours pour l'une,
  jusqu'à l'installation pour l'autre —, 0 en 390 × 844 ; le texte agrandi
  à 130 %, 125 px (835 avant). L'affiche d'une nouveauté, en grand à la
  place d'« À la une », faisait encore défiler 179 px en 360 × 640 et 67
  en 390 × 844 — le dernier cas où un téléphone d'aujourd'hui défilait —,
  et à côté de sa pastille « Nouveau », « Le Cabinet de curiosités »
  passait sur deux lignes : depuis le 10 novembre 2026, elle se couche en
  bandeau sur un téléphone (règle `qg.md`), la page se resserre de deux
  pixels entre ses blocs, et la pastille perd son étincelle sous 412 px de
  large. Mesuré ce jour-là, l'affiche du Cabinet telle que le QG la
  propose — son titre de 41 caractères, 50 confettis — : un bandeau de
  64 px en 360 × 640 (des lignes de 48-49 px, « · +50 confettis » à la
  suite de son geste), de 93 px en 360 × 740 (54-55, « +50 confettis à ta
  première visite » dans son bouton d'or, sous son nom), de 96 px en
  390 × 844 (65-66) et en 412 × 915 (69-70), 0 px sous le menu aux quatre
  tailles ; celle des
  duels, sans peinture ni confettis, 64 px en 360 × 640 et 87 en
  390 × 844 ; la plus longue qu'on puisse écrire — un titre de
  48 caractères en lettres larges, 500 confettis —, 64 px en 360 × 640 et
  118 en 390 × 844, son titre sur trois lignes, 0 px sous le menu encore ;
  en grand, 237 px en 768 × 1024, où il reste 132 px au-dessus du menu —
  en 360 × 940, haut mais étroit, c'est encore le bandeau.
  Le script sort en erreur si un cas qui doit
  tenir — l'habituée, le débutant, l'Ivoire, l'affiche d'une nouveauté
  (`affiche`, `affiche-duels`, `affiche-longue`, `affiche-entiere`) —
  défile ou déborde en largeur.
  Il ne voit ni la barre d'adresse d'un navigateur ni l'encoche — Chromium
  sans écran n'en a pas — : les pas de hauteur (`min-height` : 720, 820) et
  `100svh` se regardent aussi sur un vrai téléphone, dans le navigateur et
  dans l'application installée.
  Un mode de plus compte aussi dans la part de sa section (`--jouer-part`,
  `AccueilJouer`), et ce qui s'ajoute à la page rejoint le `:has()` du grand
  pas (`.gros-principal`, `.lendemain`, `.installer`, `.annonces-admin`,
  `.affiche`) : sans lui, le haut y reprendrait ses grandes tailles et
  pousserait d'autant « Entre amis » vers le menu.
- **Des lignes élastiques gardent `flex: 1 0 auto`** — sur l'accueil, la
  colonne des boutons, ses sections (`flex: var(--jouer-part, 1) 0 auto`),
  leurs cartes et leurs lignes (`.jouer-carte > .gros-bouton`). Leur base
  reste leur contenu (`auto`) et elles ne rétrécissent pas (`0`) : elles
  partent de leur minimum et ne font que grandir. À zéro (`flex: 1`), dans
  une colonne qui s'étire, une ligne dont le contenu dépasse sa part — le
  texte agrandi, un titre passé sur deux lignes — serait écrasée dessous,
  au lieu de laisser la page défiler. Et ce qui n'est pas une ligne ne
  s'étire pas (`flex: none` : la tête, « À la une », les missions, les
  titres des sections, ce qui s'ajoute dessous).
- **Le carrefour de « Mon profil » tient sur un écran, ses gros boutons en
  lignes — et il y tient à quelques pixels** (la revue des écrans du
  10 novembre 2026, au lendemain de l'accueil en lignes ; le propriétaire :
  « que tu modifies ceux que tu trouves trop longs / ou ça serait logique
  de tout voir sans scroller »). Les mêmes boutons qu'empilés — leurs noms,
  leurs gestes, leur ordre, le compteur rouge de « M'habiller », la jauge et
  le compte de « Ma collection » et de « Mon compagnon », sa niche en petit,
  « Nouveau » sur le classement des collections —, dans une carte
  (`profil-boutons jouer-carte`, celle des sections de l'accueil), une seule
  ligne de texte sous chaque titre, dite en deux temps comme à l'accueil
  (`GrosBouton` `detail`, puis `suite`, dont la feuille ne montre que les
  morceaux qui tiennent entiers) : « Avatar, titre, vitrine » | « , fond » |
  « , thème » | « , gerbe » ; « Croc » | « , le loup adulte »
  (`ceQueDitSonBouton`, `components/Niche.tsx`) ; « Avatars, thèmes,
  trophées » | « — et où gagner le reste » ; « 4ᵉ sur 87 » | « · 579
  carats » (`ligneDesCollectionneurs` — « 4ᵉ sur 87 · ta collection vaut
  579 carats » avant : 41 caractères, dont un téléphone n'aurait montré
  que la place) ; « 12 soirées » | « , jouées ou animées » ; « Précision
  64 % » | « · tes courbes ». Empilés, chacun sur deux ou trois lignes de
  texte, ils faisaient 630 px en 360 × 640 et la page 829, pour 575
  visibles au-dessus du menu : « Mes soirées » et « Ma carrière » restaient
  dessous. **Ses règles ont leur cadre et leurs variables, en fin de
  feuille** (le bloc « Le carrefour du profil », `client/src/styles.css` :
  `--carrefour-rang`, 48 px au moins, `--carrefour-icone`,
  `--carrefour-titre`, `--carrefour-detail`…, aux trois pas de hauteur de
  l'accueil) : la page (`.profil-carrefour`) par ses enfants directs, les
  boutons sous la carte (`.profil-boutons`) — jamais sous la page, où
  s'ouvre sa carte de joueur, ni sous `.accueil-gestes`, que seul l'accueil
  porte. Elle prend l'écran au-dessus du menu et sous le bandeau du service
  (`body.avec-menu .profil-carrefour`, en `svh`), jusqu'à un plafond qui
  compte ses lignes (`--carrefour-lignes`, que la page pose : cinq, six avec
  un compagnon ; 72 px par ligne — au-delà, elles seraient plus hautes que
  les gros boutons d'avant), et ses lignes, élastiques, se partagent ce qui
  reste. Mesuré ce jour-là (`server/scripts/rendu-carrefour.ts`, le client
  construit d'abord, depuis `server/` :
  `npx tsx scripts/rendu-carrefour.ts ../export/carrefour` ;
  `SEULEMENT=habituee,tout` pour quelques cas) :
  l'habituée — six boutons, sa bordure de ligue —, 13 px de libre au-dessus
  du menu en 360 × 640 (des lignes de 59 à 75 px, les plus hautes celles
  qui ont une jauge), 61 en 360 × 740 (67-84, la page déjà à son plafond),
  165 en 390 × 844 (66-82) et 236 en 412 × 915 ; le débutant, cinq boutons,
  33 et 237 ; tout à la fois — le laurier d'hier, le compteur rouge,
  « Nouveau », un compagnon au nom de seize lettres —, 13 en 360 × 640, des
  lignes de 51 à 72 px ; sous le bandeau du service, 13 (50-66) ; le texte
  agrandi à 130 %, 42 px de défilement (478 avant). Ce qui le ferait
  défiler sur le petit téléphone : un bouton de plus (48 px), une ligne de
  plus au-dessus de la carte, un titre plus long — « Classement des
  collections », le plus long, passe déjà sur deux lignes à côté de
  « Nouveau » sous 402 px de large, sa pastille sans son étincelle (sous
  430 px), et sa ligne prend leur hauteur. **Rien n'y bouge pendant le
  chargement** : la ligne de soi garde d'avance la hauteur de son avatar
  bordé (`.profil-carrefour > .identite-ligne` — la bordure de ligue se
  pose après la page), la jauge sa hauteur avant son compte, et la barre du
  menu pose sa classe avant que la page ne se dessine (`MenuBarre`,
  `useLayoutEffect`, règle `css.md`) — posée après, la page prenait tout
  l'écran le temps d'une image, ses lignes de 68 px hautes de 123 en
  390 × 844. Le script suit la carte image par image (« LA CARTE A BOUGÉ »)
  et sort en erreur pour elle, comme pour un cas qui doit tenir et défile
  (l'habituée, le débutant, tout à la fois, le bandeau, l'Ivoire) ;
  `profil-carrefour.test.ts` garde la structure, les lignes et la feuille.
  Sur un navigateur neuf, « Mon compagnon » n'arrive encore qu'une image
  après les autres (sa niche se pose dans un effet, `porterNiche`) : c'est
  d'avant, et le script ne le compte pas.
- **Le carrefour de « Ma collection » tient sur un écran, ses huit lignes
  repliées** (la suite de la même revue, le 10 novembre 2026 : la première
  des pistes proposées au propriétaire, « Enchaîne sur 1 et 2 »). **Une
  collection de plus entre dans une ligne qui existe** : les motifs de
  bordure en avaient pris une neuvième le 26 novembre 2026, qui passait
  sous le menu à toutes les tailles de téléphone (12 à 39 px) sans qu'une
  épreuve le voie — le profil de `ma-collection.test.ts` n'avait pas de
  motifs ; ils comptent depuis dans « Bordures », sous leur petit titre,
  et l'épreuve compte huit lignes à un profil qui a tout. Les mêmes
  lignes — leurs noms, leurs
  adresses, leur ordre, leur compte et leur jauge, chacune se déplie sur
  place —, plus basses : leur nom passait sur deux lignes et leur
  description sur trois, elles faisaient de 84 à 125 px en 360 de large, et
  la dernière finissait à 1162 px pour 575 visibles au-dessus du menu. Leur
  phrase se dit en deux temps, comme la ligne d'un gros bouton
  (`LigneDeCollection` `detail`, puis `suite` : « Légendaires, portraits » |
  « , compagnons » | « , emojis » | « : par rareté » ; « Ils habillent » |
  « toutes tes pages »…) : la phrase d'avant mot pour mot, coupée à ses
  jointures, l'essentiel en 24 caractères au plus — ce qui tient à côté du
  compte —, et la feuille ne montre que les morceaux qui tiennent entiers
  (`.trophee-detail`, une rangée `flex-wrap` haute d'une ligne). **Ses
  mesures sont des variables posées sur `.collection`**
  (`--collection-rang`, `--collection-embleme`, `--collection-ecart`…, le
  bloc « Ma collection, en lignes » de `styles.css`), à quatre pas de
  hauteur d'écran : le petit téléphone — des lignes de 44 px, le total sur
  la ligne de sa jauge, les familles sans titre, trois cartes — ; 720 px —
  46 px, les familles de plusieurs lignes reprennent leur titre (celle
  d'une seule ligne le tait : sa ligne le redit, avec le même compte) — ;
  820 px — 52 px, le total en grand chiffre, tous les titres, et la phrase
  de chaque ligne — ; 900 px, 58 px. Ce qu'un écran court tait n'est caché
  qu'à l'œil, comme `.sr-only` : le lecteur d'écran lit la phrase et les
  titres à toutes les tailles. La phrase d'explication (« Touche une
  ligne… », `.collection-note`) a quitté la tête pour le dessous des
  listes : ses trois lignes prenaient 56 px avant la première ligne à
  toucher. Mesuré ce jour-là (`rendu-carrefour.ts`, les cas `collection` et
  `collection-debutant`, qui sortent en erreur si une ligne passe sous le
  menu, descend sous 44 px ou coupe son nom) : 9 px au-dessus du menu en
  360 × 640, 35 en 360 × 740, 14 en 390 × 844, 29 en 412 × 915 ; le texte
  agrandi à 130 %, la dernière ligne 8 px sous le menu. Ce qui le ferait
  défiler sur le petit téléphone : une ligne de plus (44 px) — une
  collection neuve, plus bas dans ce fichier « Une pièce de plus à la
  collection » —, ou quoi que ce soit au-dessus des listes. Une ligne
  ouverte déplie son album : la page défile alors de ce qu'il montre, par
  nature. `ma-collection.test.ts` garde les phrases, la note et la feuille.
