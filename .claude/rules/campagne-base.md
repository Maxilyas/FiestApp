---
paths:
  - "server/src/core/{baseCampagne,consigneCampagne,memeFait,inventaires,faces,universNommes}.ts"
  - "server/scripts/{base-campagne,generer-campagne,lots-campagne,faits-wikidata}.ts"
  - "server/content/campagne/**"
  - "client/src/components/{AdminCampagne,QgSignalements}.tsx"
  - "server/test/{campagne-base,base-preparee,campagne-routine,campagne-signalements,meme-fait,faces,generer-campagne,faits-wikidata,reponses-soufflees,inventaires,univers-nommes}.test.ts"
  - ".claude/agents/{redacteur-campagne,relecteur-campagne}.md"
  - ".claude/skills/base-campagne/SKILL.md"
---

# La base de questions de la campagne

Pour agrandir la base (un lot, sa relecture, son rangement — ou des milliers de questions d'un coup), suis la skill `base-campagne`.

## Les fichiers

- `core/baseCampagne.ts` · `server/scripts/base-campagne.ts` · `server/content/campagne/` — la base de la campagne : des milliers de QCM écrits et étiquetés d'avance, une catégorie par fichier, une question par ligne, ses métadonnées au format de l'étiquetage (`MetadonneesDeQuestion`) et relues par le même juge (`lireEtiquetage`, sous `lireQuestionDeLaBase`, qui refuse au premier défaut : confiance sous 3, fait à revoir, emoji, réponse dans l'intitulé — ou, quand la réponse est une personne de ses entités, son nom de famille : « …plus connu sous le nom de *La Mère de Whistler* » passait le 10 octobre 2026, et la base avait « l'album *Mingus Ah Um* » ; ni un titre, « Claude de France », ni un nom de règne, Napoléon II, ne comptent (`nomDeFamille`)…). La réponse soufflée par sa racine, elle, n'est pas un refus — « Qui a peint *Les Deux Fridas* ? → Frida Kahlo », « la reine d'Égypte → L'Égypte », mais aussi les étymologies voulues, « une strophe de quatre vers → Un quatrain » : une racine de cinq lettres que la bonne réponse partage avec l'intitulé et qu'aucun leurre ne partage, hors le nom que la question demande (« Quel studio… ? → Studio Ghibli ») et quelques racines sans parenté (`RACINES_SANS_INDICE` : « roi de France » et François Ier) — ; lue avec la question (`QuestionDeLaBase.soufflee`, `souffleeParSaRacine` : sur toute la base, 50 ms qu'un tirage ne doit pas faire attendre), `verifier` l'avertit, `racines` les liste, à relire — 270 le 13 octobre 2026 (l'expert du quiz tout prêt, le 11 octobre 2026 ; `reponses-soufflees.test.ts`), et le quiz tout prêt ne la prend qu'en dernier recours. Lue une fois par processus, en fond vingt secondes après le démarrage (`PRECHAUFFAGE_CAMPAGNE_MS`, `CampagneStore.prechauffer`) — à la première série, elle faisait attendre 3,5 s le premier joueur après un déploiement —, ou dès qu'un profil ouvre son accueil, la page servie (`prechauffageAuProfil`, que le banc ferme ; le 20 octobre 2026 : réveillé, le premier départ en expédition — le Cabinet a pris sa suite — partait presque toujours avant le délai, et payait la lecture, les sujets et les tirages — une seconde de processeur, une dizaine au dixième de cœur), par tranches qui rendent la main (`lireLaBaseSansBloquer`) : d'un bloc, elle figeait 0,4 s toutes les soirées du serveur. Le serveur empaqueté, lui, la relit vérifiée au build : `npm run build` la passe au juge une fois et la range à côté du paquet, une question par ligne (`preparerLaBase`, `server/dist/index.campagne.ndjson` — le paquet en connaît le nom, `__BASE_PREPAREE__`, `BASE_PREPAREE` ; sous tsx, aucun) ; il la relit telle quelle, au fil du fichier (`lireLaBasePreparee`) — le juge prenait 1,3 s de processeur à chaque réveil, treize secondes au dixième de cœur, le 16 octobre 2026 —, et l'écarte, le journal le dit, quand elle ne dit plus le dossier : sa signature, chaque fichier avec sa taille et sa date, ou son format (`VERSION_DE_LA_BASE_PREPAREE`, à monter quand ce qu'on y range change) — le dossier se relit alors et se vérifie (`base-preparee.test.ts`). Depuis le 3 novembre 2026 (la version 2), le build y range aussi ce qu'il calcule de chaque question, par les règles mêmes du serveur (`preparationDeLaQuestion`, `core/preparationDeLaBase.ts`, le seul module qui tire à la fois la campagne et le Cabinet) : ses sujets, sa famille, les trois cribles du Cabinet, et depuis la version 3, le même soir, la signature de ses jumelles — sa forme, et ses réponses nettes quand ce ne sont pas ses réponses en minuscules (`signeAPreparer`, `core/jumelles.ts`) — et ce qui s'apprend par cœur (`parCoeurCalcule`) — en colonnes, une ligne devant chaque bloc de deux mille questions (les ensembles de sujets, les familles et les formes une fois chacun, les cribles et le par-cœur en un chiffre par question : rangé à côté de chaque question, il grossissait la base de 2,5 Mo et sa lecture de 150 ms ; d'une seule ligne, les colonnes de toute la base pesaient 2,2 Mo, un `JSON.parse` de 13 ms d'un bloc sur un vrai cœur — `QUESTIONS_PAR_COLONNES`). Relu, il se garde par la question même (`retenirLaPreparation`, `preparationDe`, `core/preparees.ts`, qui n'importe rien), et ses lecteurs le prennent avant de rien calculer — `sujetsDeLaQuestion`, `famillesEnTranches`, `verdictDe` et `rangerLesSujets` au Cabinet, `signeDe` et `parCoeurDe` au tirage : les cribles seuls tenaient un vrai cœur 0,8 s à chaque réveil où le Cabinet se préparait, dix au dixième de cœur ; les signatures et le par-cœur, 260 ms par processus au premier tirage de chaque catégorie — la moitié du départ d'une épreuve à froid —, pour une trentaine de millisecondes de lecture en plus et 1,6 Mo de base. Ce qu'un tirage lit doit valoir le calcul au bit près, ou les épreuves changeraient : `base-preparee.test.ts` compare chaque question de la base relue à elle-même sans préparation. Une question corrigée au QG, un ajout de la routine sont des objets neufs, sans préparation : ils se calculent comme avant. Une règle de plus qui ne dépend que de la question s'y range de même, sa colonne et son lecteur ensemble. Une règle du juge qui change ne vaut donc, en ligne, qu'au build suivant : celui du déploiement qui l'apporte. Elle grandit par son script : `consigne` (ce qu'on donne à une IA pour un lot, avec les intitulés que ses sous-thèmes ont déjà ; `--nombres`, des questions à nombre qui se joueront aussi en estimation au quiz tout prêt, que `verifier --nombres` juge par la règle même du tirage, `lireLEstimation`), `verifier` (ce que le rangement refuserait), `fiche` et `appliquer` (la relecture des faits : une fiche compacte, puis ses décisions — retirer, ou corriger une phrase), `ranger` (les identifiants, les doublons écartés — la base, les quiz livrés), `voisines`, `retirer`, `stats`. Un doublon, c'est le même intitulé (l'empreinte) ou le même fait sous un autre (`core/memeFait.ts`, `IndexDesFaits`) : la même bonne réponse et une entité commune hors elle, ou l'essentiel des mots — sauf deux intitulés dont les nombres diffèrent tous (la Coupe du monde 1998 et celle de 2018), et jamais pour une réponse chiffrée, qui ne se juge que par ses entités —, ou deux questions retournées, la réponse de chacune étant le sujet de l'autre (Charlot et Charlie Chaplin) ou écrite dans l'intitulé de l'autre quand elles parlent de la même chose (le dragon du drapeau du Bhoutan, en culture générale, et le Bhoutan au dragon, en géographie : la première génération en nombre les a écrites le même jour, et seul leur correcteur, qui les avait sur la même fiche, les a vues — l'index range aussi les questions par entité) ; ou, dans un seul sens, une réponse chiffrée retournée (`chiffreeEcrite`, le 10 novembre 2026) : la réponse chiffrée de l'une écrite dans l'intitulé de l'autre — entière (« 1830 », « 18 ans », « le 14 juillet »), ou ses seuls chiffres, en mots entiers, quand elle en a trois de suite (« 330 m » pour « 330 mètres ») ou que l'autre a pour réponse ce dont elle demande le nombre (« les noces d'or → 50 » et « les 50 ans de mariage → les noces d'or ») —, et ce dont elles parlent toutes deux : une entité commune, ou la réponse de l'autre parmi ses entités, jamais une entité qui porte ce nombre dans son nom (« Coupe du monde de football 2018 ») ; et deux réponses chiffrées de même grandeur sont la même réponse (`grandeurDe`, sur `meta.valeur` : « 50 ans » et « 50 », « 40 h » et « 40 heures », « 33 cl » et « 330 ml » — longueurs, volumes et masses se convertissent, pas les durées). `verifier`, `ranger` et le dépôt de la routine le refusent, d'une catégorie à l'autre, en citant la question qui le pose — sauf, depuis le 12 novembre 2026, la réponse chiffrée retournée, qui n'est plus un doublon mais une autre face du même fait (`lienEntre` rend `'face'`, `IndexDesFaits.relever`) : elle entre, liée à ses sœurs (`faceDe`, plus bas, piège « Deux faces d'un fait ») ; `voisines` montre en plus les intitulés presque pareils d'un sous-thème, que rien ne refuse — sauf deux qui ne partagent aucun nombre, deux faits comme pour le même fait (`presquePareils` : les vainqueurs des grands tours, année par année, y faisaient mille paires) — (le choix du 10 octobre 2026 : la base en avait trente-huit, retirés, puis deux retournées — Lacoste et son crocodile, Chichén Itzá —, retirées aussi — `campagne-base.test.ts` dit pourquoi son plancher a baissé ; les paires qu'elle garde, `voisines` les montre : douze le 13 octobre 2026, qui posent deux faits — sauf le tonnelier, une redite qu'une correction a faite, piège plus bas — ; 343 depuis le 10 novembre 2026, avec les 330 réponses chiffrées retournées que la base avait déjà et qu'elle garde, piège plus bas). Deux agents du projet font ce travail sobrement (`.claude/agents/`) : `redacteur-campagne` (Sonnet, réflexion basse) écrit un lot, `relecteur-campagne` (Opus, réflexion basse) en relit la fiche — la première vague, au niveau de réflexion hérité de la session, coûtait quatre mille jetons de sortie par question. Elle grandit aussi chaque matin, sans déploiement : la routine de la réserve du quiz du jour, avec le même jeton (`Authorization: Bearer`, `porteDeLaReserve` : sans jeton posé, la porte n'existe pas — un 404), demande ce qui manque (`GET /api/campagne/base` : cinq questions par catégorie et par jour, là où sous-thèmes et difficultés manquent le plus — `commandeDeLaCategorie` —, la consigne commune une fois, `consigneCommune` — recopiée dans chaque catégorie, elle faisait les trois quarts des 250 000 caractères que la routine lisait chaque matin —, puis la part de chacune, `partDeLaCategorie` : la même consigne que celle du script, `core/consigneCampagne.ts`) puis dépose (`POST`, une catégorie par envoi, quarante entrées au plus — `DEPOT_MAX` —, dix par catégorie et par jour — `PLAFOND_PAR_CATEGORIE_ET_PAR_JOUR`), chaque entrée relue par le même juge, chaque refus rendu avec son motif — la routine n'a pas le dépôt, ni `verifier` ni ses agents : sa consigne ne lui fait rien lancer (`TravailDUnLot`) ; rangée dans `campagne_ajouts`, jouable une fois la routine finie — sa commande du jour remplie, chaque catégorie ses questions (`commandeRemplie`) — ou `PUBLICATION_DES_AJOUTS_MS` (dix minutes) après son dernier dépôt (`publierLesAjouts`, `ajoutsPublies` ; le banc, tout de suite : `publicationDesAjoutsMs: 0`) : chaque dépôt publié refaisait la base entière, ses sujets, ses tirages et les tas du Cabinet — trente-trois fois entre 7 h et 7 h 45 le 5 novembre 2026, et 8,3 s pour le premier départ du Cabinet (`retours/2026-11-06/`) ; publiée, la base se refait en fond une fois, ses sujets et ses tirages derrière elle (`preparerEnFond`), le Cabinet ses tas (`baseRenouvelee`) — comme après une correction, un reclassement ou un retrait du QG (`renouvelerEnFond`, règle `campagne.md`) ; l'index des faits de la base, bâti une fois par processus, se lance en fond dès la commande du jour, que la routine demande avant d'écrire (`indexDesFaits`, le 8 novembre 2026 : bâti à son premier dépôt, il la faisait attendre 9,1 s au premier dépôt d'un réveil) ; ce qui attend sa publication compte déjà pour le dépôt suivant et la commande (un intitulé, un identifiant, un fait), et au réveil tout se publie (`CampagneStore.base`), relisible et retirable au QG, sur « Réserves et base » (`/admin#reserves`, depuis le QG 2, lot 7 — `/admin#campagne` jusque-là ; `campagne-routine.test.ts`)
- `server/scripts/generer-campagne.ts` · `server/scripts/lots-campagne.ts` — la base par centaines ou par milliers, sur l'abonnement Claude : le script fait le plan et la paperasse, une session Claude Code lance les deux agents en nombre — rien ne se paie en plus, chaque vague consomme les limites du forfait ; `preparer --sentiers` commande ce qui manque aux sentiers pour se monter deux fois sans quitter leurs thèmes, chaque chapitre à la marche de ses paliers (`commandeDesSentiers`, le choix du 11 octobre 2026 : la commande à parts égales visait les difficultés 4 et 5, quand il manquait 620 faciles et moyennes dans quarante chapitres sur quarante-huit), et `preparer --theme=<clé>` ce qui manque à un thème de `shared/sujets.ts` pour se monter deux fois en sentier à thème et faire une série, dans ses sous-thèmes — ses étiquettes comptent, mais ne se commandent pas (`commandeDuTheme`) (le choix du 10 octobre 2026 : l'API d'Anthropic, qui écrirait tout d'un coup à moitié prix, se facture à part ; le propriétaire n'en veut pas, et le dépôt n'en a ni clé ni SDK). `preparer` fait le plan — la commande de la routine pour chaque catégorie (`commandeDeLaCategorie`), en lots de trente au plus rangés le plus gros d'abord (pris dans l'ordre du catalogue, ils laissaient des lots de sept questions, un agent chacun), en vagues où deux lots ne partagent jamais un sous-thème : écrits en même temps, ils ne se verraient pas et poseraient les mêmes faits — et les consignes de la première vague, un fichier par agent (`TravailDUnLot` `fichier`). `suite` recueille chaque vague écrite avec le juge et le dédoublonnage du rangement — entre ses lots aussi : chaque agent n'a vérifié que le sien —, écrit les consignes de la suivante, qui savent ce que la précédente a écrit, et les fiches de relecture, applique les décisions à partir des lots recueillis (`recueillis/` : rejouée, la relecture ne retire pas deux fois, et chaque vague garde ses comptes, refaits au lieu d'ajoutés), puis dit les missions à lancer ; `--forcer` compte pour vide un lot que personne n'a rendu, et met de côté les lots d'une fiche que personne n'a relue (`a-relire/`, hors de portée de `ranger <nom>-*.json`). Une génération à la fois : deux viseraient les mêmes sous-thèmes. Le juge des lots (`TriDesEntrees`), la fiche et l'application des décisions sont ceux de `verifier`, `ranger`, `fiche` et `appliquer` : deux copies de ces règles diraient deux choses. Une correction se lit aussi sous les noms que le correcteur lit sur la fiche, « intitulé » et « difficulté » — la première génération en nombre en a écrit dix ainsi, qui passaient pour faites et n'avaient rien changé —, et une correction qui ne nomme aucun champ corrigeable se dit à part (`ignorees`), jamais comptée pour faite (`generer-campagne.test.ts`)
- `core/inventaires.ts` — l'inventaire d'un sous-thème : tout ce qu'il doit couvrir, famille par famille, chaque sujet avec les racines qui le retrouvent dans une question — la danse (Musique › danses : la salsa et ses danses cubaines, la rumba, l'afro et chacun des orishas… ; Arts & lettres › ballet ; Autour de la fête › bal) et les métiers de la santé (Culture générale › sante, Sciences › medecine), le souhait du propriétaire du 15 octobre 2026 : « couvrir toutes les danses et tous les métiers » ; puis la langue française (Culture générale › francais : l'orthographe et les accords, la grammaire, les expressions, l'argot, les jeux de mots… — le 17 octobre 2026, l'étymologie pesant le moins : les questions reprises à `langue` en étaient aux deux tiers), l'anglais et l'espagnol (Culture générale › anglais, › espagnol : le vocabulaire, les verbes, les faux amis, les expressions, les variantes du monde — le même jour) ; puis l'équitation et la plongée (Sport › equitation, › plongee, le 9 novembre 2026 : deux sous-thèmes neufs, six familles chacun — cinq pour l'équitation depuis le 16 novembre 2026, ses courses hippiques ôtées —, dont les poids font les cent trente questions de leur commande). Un sous-thème par famille aurait pris à sa catégorie une part de ses séries, de ses sentiers et de ses défis : les familles vivent ici, sans rien changer au tirage. La part d'un sous-thème qui en a un le donne (`partDeLaCategorie` — les familles visées, ou toutes pour la routine du matin) ; `generer-campagne.ts preparer --inventaire=<clé> --questions=<n>` commande famille par famille à proportion de leurs poids (`repartirLesFamilles`, `commandeDeLInventaire`) — deux familles d'un sous-thème se partagent une vague, deux morceaux d'une famille jamais ; `--inventaire=danse,sante`, deux thèmes dans les mêmes vagues, une génération à la fois les aurait mis en file —, `--manques` une question par sujet resté sans question (`commandeDesManques`, `couverture` : une racine au début d'un mot, un sigle de quatre lettres en mot entier, jamais un leurre) ; `base-campagne.ts inventaire <clé>` le met en clair, `couverture <clé>` dit ce qui manque, `reclasser` y range sous leur identifiant les questions que la base avait déjà (249 le 15 octobre 2026). Le mot « programme » était pris : c'est celui d'une soirée (`inventaires.test.ts`)
- `generer-campagne.ts preparer --sujet=<clé>[,<clé>…] --questions=<n>` — n questions de plus pour un sujet de « Sur quoi ? » déjà là, thème, époque ou fil rouge (`commandeDuSujet`) : réparties comme ses questions le sont entre catégories et sous-thèmes, à la difficulté où il est le plus en retard sur `CIBLE_DES_DIFFICULTES` — les premières fois n'avaient que 8 très faciles sur 395, quand un parcours s'ouvre sur des étapes faciles. Hors de ses sous-thèmes, la ligne porte sa `contrainte` (« chacune étiquetée « surnom » (Les surnoms) », « chacune datée de 1950 à 1959 »), à la lettre de `sujetsDe` ; deux sujets d'un même sous-thème se partagent une vague, comme deux familles. Le souhait du propriétaire du 15 octobre 2026 : étoffer les plus petits thèmes. Chacun peut avoir son nombre après ses deux-points (`--sujet=harry-potter:40,james-bond:75`, le 17 octobre 2026 : sept sujets de 39 à 93 questions ne demandaient pas tous autant pour atteindre leurs cent)
- `server/scripts/faits-wikidata.ts` — des faits sûrs tirés de Wikidata (CC0) : la bonne réponse, les leurres, la date, les entités, la source et une difficulté a priori ; le rédacteur n'écrit plus que l'intitulé, l'anecdote et l'explication (le choix du 10 octobre 2026, après un pilote : trente questions de peinture sur faits fournis ont coûté 19 458 jetons au rédacteur, contre 53 505 pour trente écrites de mémoire, sans un refus ni une retirée, et en difficultés 4 et 5 ; de mémoire, deux rédacteurs retombaient déjà sur les mêmes faits célèbres ; puis trois cents, le même soir : 1 140 jetons par question relecture comprise, 650 à écrire et 490 à relire, la moitié d'une question écrite de mémoire et relue). `extraire` interroge Wikidata en deux temps — les sujets, puis leurs détails par lots : le service coupe à soixante secondes ; les propriétés d'une réponse arrivent en une requête (`proprietes`), le service n'en acceptant qu'une par minute pendant sa panne du 11 octobre 2026 — et lit les vues de Wikipédia en français dans l'index de `vues-des-dumps`, à lancer d'abord : les fichiers quotidiens de Wikimedia, dix jours sur trente, lus au fil de l'eau (l'API REST des vues, un article par requête, renvoyait alors chaque requête à une minute) ; un article presque sans lecteurs demande à Wikipédia où il mène. Tout se garde dans `.faits-wikidata/`, que git ignore — les réponses de Wikidata sans date (`cache/`, la clé est la requête : relancer une famille ne relit Wikidata que pour des requêtes neuves ; pour la relire à neuf, vide `cache/`), les vues trente jours —, et dans le cloud `fetch` ne suit le proxy que sous `NODE_USE_ENV_PROXY=1`. Les familles se déclarent dans `FAMILLES` — tableaux, films, films français, romans, théâtre, animation, séries, musiques de films, opéras, sculptures, grands tours, et quatre palmarès, le Goncourt, le Nobel de littérature, le Ballon d'or et la Palme d'or (`laureats`) : un seul auteur, sans réserve (« attribué à »), et admis — « La Genèse » avait Moïse pour auteur, d'où les écrivains de métier ; un vivier de leurres tiré des auteurs des sujets eux-mêmes — « métier : peintre » y mettait Johan Huizinga, historien, et balayer toute la classe dépassait les soixante secondes du service ; sans titre qu'une autre œuvre connue d'un autre auteur porte (`titresAmbigus` : « La Naissance de Vénus » sortait sous Bouguereau ; compter toutes les copies écartait la Joconde) ; le nom affiché, celui de l'article de Wikipédia en français — Michel-Ange s'appelait « Michel-Ange Buronarroti » sur Wikidata ; quelques fiches au plus par réponse ; des leurres du même vivier, à l'année près, du même pays d'abord, jamais du nom de famille de la réponse (`choisirLeurres`) ; une difficulté lue dans les vues françaises du moins connu du sujet et de la réponse — le Pentagone est célèbre, son architecte non (`difficulteAPriori` : les langues de Wikidata n'y suffisent pas, corrélées à 0,59 aux vues françaises sur cent trois tableaux) —, celles d'un jour ordinaire, la médiane de trente jours (`mediane` : lu treize mille fois par jour à partir du 1er octobre 2026, au lieu de trois cents, « À l'est d'Éden » devenait en moyenne un livre que tout le monde connaît) ; le musée d'aujourd'hui, pas ceux de l'histoire du tableau (`valeurActuelle` : Wikidata donne à « La Madeleine à la veilleuse » Cologne en 1941, Munich en 1946 et le Louvre depuis 1949, et le rédacteur en avait tiré « une version à Cologne ») ; pas un fait de l'année, que le correcteur ne connaît pas encore (les vainqueurs 2026 des trois grands tours, écrits pour rien, ont été retirés) ; les guillemets d'un titre avec leurs espaces, même collés par le rédacteur (`guillemets`) ; une réponse qu'on peut connaître (`reponseVuesMin`, trente lecteurs par jour : « Qui a créé la série Night Shift ? » ne se gagnait qu'au hasard) ; un film français par sa langue, pas par ses coproducteurs (`estFrancais` : la France coproduit « Babel » et « Bridget Jones Baby ») ; un livre aussi, par la langue où il est écrit (P407 : Wikidata donne la nationalité française à Oscar Wilde et à James Joyce, la France pour pays à « Lolita », parue d'abord à Paris, et le royaume de France pour seule nationalité à Voltaire, que l'ancienne règle mettait au monde ; « Mirèio », en provençal, et les traités latins de Descartes y partent aussi) ; une pièce ou un poème, rangé au théâtre et à la poésie par sa première représentation ou son genre « poésie » (`sousThemeDUnLivre` : en remontant les parents des genres, « Gatsby le Magnifique » finissait au théâtre) ; des personnes pour leurres d'une personne (« non attribué », vainqueur des Tours retirés à Armstrong, s'affichait parmi les réponses) ; un palmarès demandé par millésime, « le lauréat du prix Goncourt 2006 » — le Nobel 2018 a été remis en 2019 —, et la Palme d'or en 1955-1963 et depuis 1975 seulement (`anneeDUnePalme` : le « Grand Prix du Festival » sinon). Pas d'édifices : « architecte » y nomme souvent l'auteur d'une partie — Viollet-le-Duc pour la statue de la Liberté, Stéphen Sauvestre pour la tour Eiffel —, des faits qui trompent, essayés et écartés le 10 octobre 2026. Ni d'albums : leurs leurres ignoraient le genre — Metallica avait Eminem et Lady Gaga —, essayés et écartés le 11 octobre 2026. `lots` choisit ce que le juge du rangement accepte sous l'intitulé du gabarit — rien de la base, des lots en attente, ni des fiches d'une génération pas encore écrite —, en lots d'une seule famille, avec une consigne courte (`consigneDesFaits`, sans la liste des intitulés déjà écrits : le fait est neuf), et la part de chaque famille (`--familles=films:150,goncourt:50`), prise parmi les plus lues : la deuxième vague, le 11 octobre 2026, a pris de quoi doubler à peu près chaque catégorie touchée, pas davantage — cent Goncourt année par année feraient la moitié de la littérature française, et mille « Qui a réalisé ce film ? » noieraient le cinéma ; le reste attend dans `.faits-wikidata/`. `fusionner`, le vérificateur que la consigne donne au rédacteur, en fait un lot ordinaire, `<nom>-NN.json`, que `fiche`, `appliquer`, `voisines` et `ranger` prennent tels quels ; une fiche que le rédacteur juge fausse ou ambiguë s'écarte avec son motif (`"t": null`). **Chaque lot se relit**, comme tout lot : au pilote de trois cents, le correcteur en a corrigé quatorze dans les quatre familles — sept phrases écrites de mémoire, dont deux sur la foi d'une description de Wikidata (« réalisatrice et scénariste » : Patty Jenkins n'a pas écrit « Wonder Woman »), trois dates fausses sur Wikidata (« Métro 2033 » en 2007, paru en 2005), un musée d'avant, trois difficultés —, et un lot sur trois relu en aurait laissé passer les deux tiers. Les deux vagues du 11 octobre 2026 l'ont confirmé : 266 écrites, 20 corrigées et 8 retirées, puis 788 écrites, 48 corrigées — surtout des anecdotes de mémoire (Jean Reno dans « Les Anges gardiens », les rôles du « Tatoué » inversés) et des dates — et 8 retirées : quatre créateurs de séries ou d'émissions que Wikidata confond avec un producteur (Luc Besson pour la série « Le Transporteur », Ryan Murphy pour « American Crime Story »), deux musiques de films données à l'auteur des chansons (Brian May pour « Bohemian Rhapsody »), un superviseur pris pour le réalisateur (« Interstella 5555 ») et un titre trop vague (une « Cariatide » de Modigliani). La consigne prévient donc que l'année d'un livre ou d'un tableau et les descriptions ne prouvent rien. Wikidata couvre mal la culture française du quotidien — 97 communes de plus de 10 000 habitants sur 1 100 y ont leur gentilé — : elle reste aux rédacteurs de mémoire (`faits-wikidata.test.ts`)

## Les pièges

- **Une question d'univers nomme son univers, et le juge ne le demande
  qu'à ce qui entre** (le 26 novembre 2026, `core/universNommes.ts`,
  `univers-nommes.test.ts` ; le retour du propriétaire : « on ne sait pas
  de quelle série on parle »). Hors de son thème — une série de toutes les
  catégories, le défi, le quiz tout prêt —, l'intitulé est tout ce qu'on en
  lit : 391 des 2 426 questions d'univers ne nommaient rien, Lost,
  Stargate et Kaamelott surtout (Game of Thrones et Friends, écrits après la
  section « CE LOT EN PARTICULIER » du 10 novembre, une seule). Un repère
  (`REPERES_DES_UNIVERS`) dit l'univers à qui ne le connaît pas : son nom,
  ses œuvres, ce que tout le monde y rattache (Gandalf, Poudlard, Pikachu) —
  pas Kanto ni les Goa'uld ; un titre d'œuvre aussi, sauf pour une série,
  dont les titres sont ceux de ses épisodes ; Kaamelott n'a que son nom, la
  légende ayant les mêmes personnages et d'autres réponses. Le juge refuse
  une entrée sans identifiant (`sansId` : un lot, un dépôt de la routine,
  une décision appliquée), « Corriger » au QG et `corriger` à la main — pas
  une ligne relue : un dépôt d'avant de la routine sortirait du jeu sans que
  personne l'ait décidé ; la base livrée, son test la tient. Un univers neuf
  prend ses repères, ou le test rougit. 377 se sont récrites sous leur
  identifiant (`univers`, la fiche ; six `relecteur-campagne` sur une
  mission à part — récrire, pas relire —, 160 000 jetons ;
  `corriger`), « Dans « Lost », … » ; dix-sept qui ne se gagnaient que par
  cœur, même nommées — le titre de « l'épisode 12 de la saison 6 » —, sont
  sorties ; les « Dans quel épisode… » qu'une description laisse deviner
  sont restées. Ce qu'on en a appris : un correcteur qui met le nom en tête
  écrit « Dans « Lost », dans quel pays… » — à reprendre à la main, le nom
  au milieu (« Sayid Jarrah, de « Lost », ») ; il ajoute parfois une année
  (« le film « Stargate » (1994) ») qui ferme la réponse d'une autre
  question, une face que `voisines` montre ; et des intitulés nommés de même
  font paraître les redites que la base gardait sans les voir (Bohort,
  Juliet Burke) — `voisines` avant et après, toujours. La consigne commune
  le dit, routine comprise.
- **Deux faces d'un fait entrent toutes deux, liées, et c'est le tirage qui
  les sépare** (le 12 novembre 2026, le choix du propriétaire ;
  `core/faces.ts`, `retours/2026-11-12/acte-i-du-filet.md`). Une réponse
  chiffrée que l'autre écrit dans son intitulé — l'année d'une œuvre quand
  l'autre demande son auteur — n'est plus refusée : le juge la relève comme
  une face (`lienEntre`, `relever`), et elle se range en nommant ses sœurs
  (`QuestionDeLaBase.faceDe`, au bout de sa ligne, que `entreeDeLaBase` écrit
  seulement quand il y en a). Le rangement d'un lot (`TriDesEntrees`) et le
  dépôt de la routine posent ce lien eux-mêmes — un `faceDe` écrit dans une
  entrée, d'un lot ou de la routine, ne compte pas ; deux faces dans les mêmes lots ne se
  rangent pas du même coup, la seconde n'ayant pas d'identifiant à nommer
  (« une autre face du fait de… pas encore rangée »). La base, lue, en tire
  les sœurs de chaque question dans les deux sens, jamais les sœurs de ses
  sœurs (`soeursDesLiees` : de proche en proche, une grappe de la base en
  comptait onze), et les retient par la question même (`retenirLesSoeurs`,
  comme `preparationDe`) : chaque tirage les lit (`soeursDe`, `vueDuFait`,
  `DejaPrises.memeFait`, règle `campagne.md`). Une face le reste quand
  chacune écrit la réponse de l'autre — l'année de l'alunissage nomme la
  Lune, que l'autre demande — et quand ce dont elles parlent porte le nombre
  dans son nom (les « Jeux olympiques d'été de 1936 » de Jesse Owens et de la
  télévision de Berlin) : jugées retournées d'abord, 22 des 83 années de
  l'acte I se refusaient encore le lendemain (`sujetsRetournes`, puis
  `chiffreeEcrite`, puis `intitulesRetournes`). Les autres doublons restent
  refusés, retournées sans nombre comprises (Charlot et Chaplin, le dragon
  du Bhoutan) — commencer petit.
  **La base livrée a lié ses 343 paires le même jour** (`base-campagne.ts
  faces` : 333 de réponses différentes — les réponses chiffrées retournées
  gardées le 10 novembre, et trois retournées par l'intitulé —, et dix de
  même réponse que la relecture avait jugées deux faits, le tonnelier
  compris) — 329 lignes, chacune son `faceDe` ajouté au bout, rien d'autre ;
  `campagne-base.test.ts` refuse désormais une paire que le juge relie sans
  qu'elle soit liée, et un lien vers une question absente : `retirer` ôte la
  retirée des lignes qui la nommaient, et une correction (QG, `appliquer`)
  garde le lien, puisqu'elle repart de `entreeDeLaBase`. Une paire qui entre
  autrement qu'au rangement — un intitulé corrigé qui écrit une année — se
  lie par `faces` ; `voisines` ne montre plus les paires liées, il les
  compte. La base préparée range le lien avec la question
  (`VERSION_DE_LA_BASE_PREPAREE` 4).
- **Les leurres d'une réponse qui se range l'entourent** (le 1er novembre
  2026) : une année, un nombre, un jour — le tirage choisit le rang de la
  bonne et ses trois leurres parmi `meta.leurres` (`reponsesAuRangTire`,
  règle `campagne.md`). Écrits tous du même côté, la bonne ne peut pas être
  la plus petite, ou la plus grande, et sa place la trahit encore : la
  consigne demande trois leurres plus petits et trois plus grands quand la
  grandeur le permet, et la bonne pas d'office au milieu des quatre (la
  base l'y avait 97 fois sur cent pour les années) ; `verifier` avertit
  (`rangsPossibles`). Les questions d'avant ne se réécrivent pas : le tirage
  fait avec ce qu'elles ont, et la répartition se mesure sur la base livrée
  (`rang-de-la-bonne.test.ts`). Un leurre ajouté plus tard à une question
  qui se range se montre aussi en jeu — il doit être faux à coup sûr.
- **Une question de la base de la campagne garde son identifiant** : ses
  réponses, ses signalements et son retrait s'y rattachent. Une coquille se
  corrige dans son fichier, l'identifiant ne bouge pas ; une correction de
  fond — la bonne réponse change — la retire et en range une neuve, sous un
  identifiant neuf (`ranger`), pour que les mesures d'avant ne la suivent
  pas. « Corriger », à `/admin#signalements`, suit la même règle sans
  toucher au dépôt : la version corrigée se range dans Turso
  (`campagne_corrections`, sous l'identifiant de la question corrigée),
  relue par le juge de la base, ses leurres refaits (`leurresApres`), et
  l'emporte sur la ligne de son fichier (`appliquerLesCorrections`) ; une
  autre bonne réponse (`bonneReponseChange`, la même règle à l'écran et au
  serveur) lui tire un identifiant neuf et retire l'ancienne. « Reclasser »
  — sa catégorie, son sous-thème, sa difficulté estimée — se range de même,
  sous son identifiant, relu par le même juge (`CampagneStore.reclasser`,
  le 14 octobre 2026). Les séries déjà tirées, le défi de la semaine
  compris, gardent la version qu'elles ont lue. Un lot se
  vérifie avant d'entrer (`verifier`), et une épreuve qui joue la campagne
  donne sa base (`baseDEssai`, `banc.ts`) : celle du dépôt grandit à chaque
  lot rangé.
- **Une correction ne repasse pas par l'index des faits.** `appliquer` ne
  relit que le juge de la base (`appliquerLesDecisions`), « Corriger » à
  l'administration que l'intitulé exact : un intitulé récrit peut poser le
  fait d'une autre question. La seconde relecture du 13 octobre 2026 a fait
  de « Quel artisan fabriquait les tonneaux ? » (`jvo8gvrf`, Histoire, qui
  soufflait sa réponse) « … les fûts et les barriques ? », le fait de
  `48udq4ya` en culture générale — `voisines` le montre. Une correction
  appliquée hors d'un lot se suit d'un `voisines`. Et deux « retirer » :
  `base-campagne.ts retirer` sort une question des fichiers ; « Retirer » au
  QG — une question signalée à `/admin#signalements`, une question jouée à
  `/admin#questions`, un ajout de la routine à `/admin#reserves` — la marque
  dans Turso (`campagne_retraits`), pour toujours, sans toucher au dépôt.
- **La base a été relue en entier une seconde fois**, classement compris, le
  13 octobre 2026, par Opus et sur le crédit de l'API (une fois, jamais
  d'autre ; `retours/2026-10-13/credit-api.md`, et chaque décision dans ses
  journaux) : 22 retirées, 528 corrigées sous leur identifiant, 521
  reclassées à la lettre des règles de partage et des définitions des
  étiquettes — « etymologie » ne vaut que pour une question qui demande
  l'origine d'un mot, pas pour une anecdote qui la raconte (148 retirées,
  « L'origine des mots » passée de 420 à 272) —, puis agrandie de 904
  questions à nombre et de 9 946 neuves, jusqu'à 21 887. Ce qu'elle a
  appris : une question à nombre se note sur ce que la plupart approchent, et
  un correcteur qui la juge comme un QCM au chiffre près la relève de deux
  crans (21, laissées à leur difficulté) ; une correction se relit comme une
  question — « du Pas-de-Calais » écrivait sa réponse dans l'intitulé, et le
  juge retire alors la question ; et passé vingt mille questions, le
  rédacteur retombe sur un fait déjà posé une fois sur seize (de 77 à 180
  refus par tranche de trois mille), et chaque correction se paie.
- **La danse et les métiers de la santé** (15 octobre 2026) : six cents
  questions neuves par thème, écrites famille par famille de leurs
  inventaires, puis une par sujet resté sans question, et vingt de plus pour
  finir les six cents — 1 209 rangées, jusqu'à 23 096 —, puis le bal et le
  ballet remis au niveau des autres sous-thèmes de leur catégorie (277, jusqu'à
  23 373). Ce qu'on en a appris :
  entre familles voisines d'une même vague, les rédacteurs posent le même
  fait (les maracas, les bongos et le güiro de la salsa et de la rumba) — le
  recueil en refuse la plupart, la relecture rattrape le reste ; une liste de
  sujets se sépare par un point médian, jamais par une virgule (un sujet en
  porte : Guillaume Diop est resté sans question) ; et un rédacteur range ses
  scripts dans son dossier à lui — un `g.py` commun dans `/tmp` a réécrit le
  lot d'un voisin.
- **Les quatre plus petits thèmes** (15 octobre 2026 encore) : les mythes,
  les premières fois, les surnoms et les années 50, deux cents questions de
  plus chacun (`preparer --sujet`) — 758 rangées sur 800, jusqu'à 24 131, de
  190 à 198 par thème. Ce qu'on en a appris : une ligne « chacune
  étiquetée… » ou « chacune datée… » se tient — toutes les questions gardées
  sont entrées dans leur thème — ; un thème dont l'essentiel vit dans un seul
  sous-thème s'y écrit un lot par vague (les mythes : trois vagues de plus
  pour eux seuls) ; et la relecture laisse passer ce que le juge ne voit
  pas, une réponse qui se calcule depuis l'intitulé (« lancé en 1951 »,
  pour le pastis « 51 ») ou deux choix que l'intitulé élimine (« roi de
  Navarre », quand deux leurres ne l'étaient pas) — un coup d'œil sur les
  lots avant de ranger les attrape.
- **Des questions sur les œuvres, sans date ni créateur** (le 1er novembre
  2026, après le plafond des questions par cœur des sentiers, règle
  `sentiers.md`) : le cinéma du monde n'avait plus que 14 % de questions qui
  ne demandaient ni une date ni une personne, la littérature du monde 11 %.
  Une section ajoutée au bout de la consigne de chaque lot (« CE LOT EN
  PARTICULIER », qui l'emporte sur la répartition des difficultés) a
  suffi : pas de date, pas de nombre, pas de cinéaste, d'auteur, de peintre
  ni de compositeur en réponse — un nom peut se lire dans l'intitulé —, et
  l'histoire, un personnage, un lieu, une réplique à la place ; dix lots
  de trente l'ont tenue (deux réponses seulement étaient une personne,
  Romy Schneider pour Sissi et Youssou N'Dour pour Kirikou). Un sous-thème
  par lot et par vague, comme `generer-campagne.ts` : la consigne de la
  vague suivante liste les lots en attente. Mais une même œuvre vit dans
  deux catégories — le livre et le film —, et deux lots de deux catégories
  posent alors le même fait (le crocodile de Peter Pan, Alceste du Petit
  Nicolas) : `verifier` ne les voit pas, lot par lot ; `voisines` sur tous
  les lots ensemble, si. Un rédacteur à qui l'on dicte la répartition des
  difficultés y ajuste ses notes ; le relecteur, prévenu, n'en a trouvé
  aucune à deux crans. 295 rangées sur 300.
- **Une étiquette neuve se pose sur la base par des relecteurs, pas par des
  mots-clés** (les pays, le 17 octobre 2026) : les mots-clés d'un pays —
  ses noms, ses villes, ses spécialités, dans l'intitulé, la bonne réponse
  et les entités, les sous-thèmes de langue écartés d'emblée — ont donné
  6 600 candidates ; trente agents (Sonnet), chacun un lot de trois cents
  au plus et la règle de la famille avec ses exemples, en ont gardé
  4 614 — de 52 % pour la Grèce, dont la mythologie est aux mythes, à 81 %
  pour les États-Unis — ; `reclasser` (`ajouter`) les a posées sous leur
  identifiant, 4 354 pour les onze pays retenus. Les mots-clés seuls
  auraient mis les chiffres romains à l'Italie, la crème anglaise au
  Royaume-Uni, Valence la Drômoise à l'Espagne et les Indiens d'Amérique à
  l'Inde. Un agent ne rend que les identifiants qu'il garde : tout autre
  identifiant que ceux de son lot s'écarte avant `reclasser` (aucun ce
  jour-là), et une question qui a déjà trois étiquettes n'en reçoit pas de
  quatrième (onze).
- **Un univers écrit pour lui reste centré sur lui** (Stargate, Kaamelott et
  Lost, les 1er et 2 novembre 2026) : leurs lots de coulisses demandaient
  « ce que les acteurs ont joué ailleurs », et les rédacteurs en ont fait
  des questions dont la réponse est une autre œuvre — Khal Drogo, Kratos,
  *Ratatouille*, *HPI* — ou la vie d'un acteur, sa ville natale, sa femme.
  Le propriétaire : « je veux que ce soit centré sur Stargate ». Elles ont
  perdu l'étiquette de l'univers (47 en tout, `reclasser` `etiquettes`),
  pas leur place dans la base : justes, elles se jouent en cinéma. Une
  question garde l'étiquette quand sa réponse est de l'univers — l'acteur
  d'un rôle de la saga, même avec un indice venu d'ailleurs (« Quel
  comédien, ensuite Khal Drogo, joue Ronon Dex ? »). La section « CE LOT
  EN PARTICULIER » d'un prochain lot d'univers le dit d'emblée : la réponse
  est de l'univers, toujours.
- **L'équitation et la plongée, deux sous-thèmes partis de rien** (le
  9 novembre 2026) : 260 questions en douze lots d'une vague, un par
  famille (`--inventaire=equitation,plongee --questions=130`), 4 refusées
  entre lots, 9 retirées et 20 corrigées à la relecture, 5 retirées au coup
  d'œil — 242 rangées —, puis un complément de 30, 29 rangées : 135 et 136
  questions, jusqu'à 27 815. Ce qu'on en a appris : `--inventaire` dose les
  difficultés pour la base, pas pour un parcours qui naît
  (`PALIERS_DES_SUJETS` : 42 faciles, 48 moyennes et 30 difficiles pour le
  monter deux fois) — une section « CE LOT EN PARTICULIER » au bout de
  chaque consigne a dit combien de chaque difficulté, tenue à une question
  près par onze rédacteurs sur douze (les cavaliers de légende n'ont pas de
  question très facile). Et les faits simples d'un savoir étroit sont peu
  nombreux, chaque famille les repose : le mot « apnée » demandé cinq fois
  par quatre lots, les palmes et le rouge que l'eau absorbe deux fois ; le
  juge n'en refuse qu'une partie — une réponse d'un mot, sans entité —, un
  relecteur ne voit que ceux de sa fiche. Avant de ranger un sous-thème
  neuf, lis tous ses lots ensemble, bonne réponse par bonne réponse ; les
  faciles qui manquent alors s'écrivent en un lot de plus, une fois le
  reste rangé (`base-campagne.ts consigne`, qui liste le déjà écrit) : zéro
  doublon sur trente. La relecture a aussi rattrapé un fait qui venait de
  bouger (les Preakness Stakes, hors de Pimlico en 2026) et deux palmarès
  faux (le cheval d'Anky van Grunsven en 2000, l'or de Rio en concours
  complet aussi). **Les courses hippiques en sont sorties le 16 novembre
  2026** (« enlever des questions sur les courses dans le thème équitation ») :
  25 des 133 retirées (`retirer`) — le turf : paris, hippodromes, grandes
  courses, jockeys et drivers, chevaux de course célèbres, mots des
  hippodromes (paddock, yearling) —, 108 gardées, de 133 : l'équitation
  proprement dite, les allures et les races (le pur-sang, Darley Arabian, le
  quarter horse compris), le polo, l'endurance et le barrel racing. Trois
  des retirées posaient le Filet (Red Rum, Secretariat, le quinté+) : leur
  ligne a quitté `vivier-du-filet.json` et `filet.json` s'est refait. Pour que
  rien n'en revienne, le sous-thème s'appelle « Équitation » (plus
  « … et courses hippiques »), son inventaire a perdu sa famille « Courses
  hippiques » — ses 26 répartis sur les cinq autres, 30, 28, 25, 25 et 22 :
  cinq lots, toujours cent trente questions —, son périmètre dit que le turf
  ne s'écrit plus ici (le pur-sang anglais n'y est que comme race), et la
  règle de partage de la consigne (`consigneCampagne.ts`, donc la routine du
  matin aussi) n'y envoie plus une course, un jockey ni un pari. La consigne
  d'étiquetage de la réserve du quiz du jour (`etiquetage.ts`) garde, elle,
  « une course hippique, un jockey » sous `equitation` : sa liste est
  fermée, aucun autre sous-thème de Sport ne reçoit le turf, et elle ne sert
  qu'à décrire des questions déjà écrites, pas la base de la campagne. Le
  juge, lui, ne refuse pas une question de courses que quelqu'un écrirait
  quand même sous `equitation` : la consigne et l'inventaire sont la seule
  barrière. Un lot de trente les a remplacées le même jour
  (`consigne Sport equitation:30`, sa section « CE LOT EN PARTICULIER » :
  aucune course, les difficultés qui manquaient au parcours, d'abord les
  vingt et un sujets de l'inventaire restés sans question) : trente
  rangées, zéro refus, 138 questions d'équitation — 44 faciles, 51 moyennes
  et 34 difficiles, pour 42, 48 et 30 au « monter deux fois » —, la base à
  28 799. Ce qu'on en a appris : le relecteur, qui ne lit que la fiche et
  répond de mémoire, a confirmé un palmarès faux qu'on lui avait pourtant
  nommé (le « bronze » d'Astier Nicolas à Rio, qui est l'argent) ; un coup
  d'œil sur le lot, puis l'article de Wikipédia en français de chaque nom
  propre, en ont trouvé trois — avec « le » Kür, qui est féminin, et le
  cheval « monté » du ski-joëring, que le skieur mène aux longues rênes. Une
  réponse se corrige à la main dans le lot avant `ranger` : `appliquer` n'y
  touche jamais. **Le 10 décembre 2026, l'équitation s'est recentrée** sur
  le retour d'un joueur : « se fier aux questions de la partie théorique des
  Galops », et pour le sport, l'international, « équitation classique et
  actuelle (> 1980) ». Son inventaire suit les modules du programme officiel
  des Galops 1 à 7 (FFE, version du 31 juillet 2012, toujours en vigueur ;
  lu sur ffe.com, que l'environnement « FiestApp » autorise depuis) —
  connaître le cheval, sa vie, s'en occuper, à cheval —, plus le sport
  depuis 1980, et le Galop y dose la difficulté (1-2, 3, 4-5). « Classique »
  s'est lu comme l'équitation de tradition européenne codifiée par la FEI
  et les grandes écoles, par opposition au western et aux traditions
  d'ailleurs : le Cadre noir, l'École espagnole et les airs relevés sont
  restés. Ce qui sortait du périmètre n'a pas été retiré mais **reclassé
  sous son identifiant** (`reclasser`, vingt-huit questions) : les Jeux et
  les champions d'avant 1980 en `olympisme` (le record de Huaso aux
  records), les maîtres écuyers en Histoire (`personnages`), le polo et le
  horse-ball en `equipes`, le ski-joëring en `glisse`, les cowboys, gauchos,
  fantasia, bouzkachi et Mounties en Géographie (`peuples`), Zingaro en
  Arts & lettres (`poesie-theatre`), la Garde républicaine aux `symboles`,
  le bardot à la nature, l'équithérapie à la `sante`, le jeu vidéo
  d'Alexandra Ledermann aux `jeux-video` ; seules deux questions de western
  (le barrel racing, le reining), sans place nulle part, sont sorties. La
  règle de partage de la consigne (`consigneCampagne.ts`, la routine du matin
  aussi) le dit, et une épreuve équestre des Jeux d'avant 1980 va désormais
  en `olympisme`. 108 questions sont restées. Puis cinq lots à la main, un
  par famille (`consigne Sport equitation:N --lot=…`), dosés sur ce que
  `couverture` disait sans question — la vie du cheval n'avait que 4 sujets
  sur 14 — plutôt qu'à proportion des poids : 108 sur les Galops, 12 de
  sport. Chaque consigne portait sa section « CE LOT EN PARTICULIER » (les
  cinq familles et ce que chacune laisse aux autres, le Galop qui dose la
  difficulté) et un fichier de faits, le programme résumé, rangé dans le
  dossier des lots. Rédacteurs Sonnet en effort
  bas, le lot du sport en Opus à effort moyen ; relecteurs Opus ; le lot du
  sport vérifié nom propre par nom propre sur Wikipédia par un agent à part
  (deux anecdotes corrigées, Rodrigo Pessoa né à Neuilly). 120 écrites, une
  retirée (la robe souris donnée comme un bai), 119 rangées : 227 questions,
  71 sujets sur 72 abordés, 28 897. Ce qu'on en a appris : « la difficulté
  suit le Galop » a fait noter par les relecteurs « un cheval qui boite a mal
  à un membre » en 4 (Galop 6) — la difficulté se juge pour le public d'un
  quiz, le Galop ne dit que l'ordre d'apprentissage ; quatre ont été
  ramenées à la main, et une consigne à venir le dit.
- **Quatre licences étoffées, quatre univers ouverts** (le 10 novembre
  2026, « des thèmes que les gens ont envie de tester ») : Harry Potter,
  Star Wars, Marvel et le Seigneur des anneaux, 80 de plus chacun
  (`--sujet=harry-potter:80,…`, deux vagues), 304 rangées sur 320 ; puis
  Astérix, Tintin, Pokémon, Mario et Nintendo — leur étiquette posée par un
  tri (468 candidates de mots-clés, 269 posées : nintendo en gardait 112
  sur 283), puis `--sujet=asterix:65,tintin:80,pokemon:90,nintendo:25`,
  trois vagues, 235 rangées sur 260 —, jusqu'à 28 336. Ce qu'on en a
  appris : une question d'univers se joue aussi hors de son thème, et son
  intitulé nomme sa saga ou un personnage que tout le monde y rattache —
  « le gorille géant de L'Île noire » ne dit Tintin à personne ; les
  relecteurs, prévenus, en ont corrigé une quinzaine, un contrôle par
  mots-repères trente de plus : la section « CE LOT EN PARTICULIER » d'un
  lot d'univers le demande désormais d'emblée. Un intitulé corrigé pour
  nommer sa saga peut retomber sur un fait de la base (deux formules de
  Harry Potter) : `verifier` après chaque `appliquer`. À la troisième
  vague d'un univers, un rédacteur à court retombe sur un gabarit — huit
  « dans les traductions anglaises, comment s'appelle… », huit « dans
  quelle ville de Kanto… », quatre numéros de Pokédex — : les cinq
  premiers mots de chaque intitulé, comptés sur tous les lots, les
  montrent (14 retirées). Et le juge des faits ne voit pas une redite
  écrite d'autres mots quand ses entités diffèrent : « Quelle formule
  allume une lumière au bout de la baguette ? » passait à côté de « quel
  sortilège fait jaillir de la lumière… », Lumos dans les deux — 22
  questions rangées puis retirées (`retirer`), et 5 de l'équitation et de
  la plongée de la veille, que la géographie et la nature posaient déjà
  (le département de Deauville, le parc des Calanques) : 28 309 ; puis
  le juge des réponses chiffrées retournées, arrivé de `main` le même jour
  (plus bas), en a relevé trois à la fusion — deux années déjà écrites dans
  un intitulé de la base, retirées, un « (2001) » ôté d'un intitulé : 28 307.
  Une branche qui range des questions relance `voisines` après avoir
  fusionné `main` : le juge a pu apprendre entre-temps. Avant de
  ranger un lot écrit pour un sujet qui a déjà ses questions, compare
  chaque bonne réponse neuve à celles que la base porte sous la même
  étiquette, et relis les paires : la moitié posent deux faits (Yoda et
  deux répliques), l'autre le même. Enfin la fiche de relecture ne montre
  pas les étiquettes : un relecteur a cru qu'elles manquaient.
- **Un univers en une seule vague : une facette et un fichier de faits par
  lot** (Friends et Game of Thrones, le 10 novembre 2026, 213 écrites, 182
  rangées). `--sujet` suit la répartition d'un sujet : presque tout dans
  `series`, donc un lot par vague, quatre vagues. À la place, des lots à la
  main (`base-campagne.ts consigne "Cinéma & séries" series:21 --lot=fr2`),
  tous écrits ensemble, chacun sa facette — qui est qui, un groupe de
  saisons, les coulisses, les romans — et, au bout de sa consigne, la
  section « CE LOT EN PARTICULIER » : l'étiquette de l'univers, la facette et
  celles des autres, les difficultés, ce que la base pose déjà sous
  l'étiquette, et un fichier de faits à lire en entier, le seul hors de la
  consigne (`.lots-campagne/sources/lot-<nom>.txt`). Les faits viennent de
  Wikipédia en français, en texte brut (`index.php?title=…&action=raw`, une
  demande toutes les trois secondes : plus vite, un 429 ; dans le cloud,
  la Wikipédia en anglais n'est pas joignable), nettoyés et coupés à 60–85 Ko
  par lot : la page des personnages, une page par saison — titre, invités et
  résumé de chaque épisode —, l'article de la série sans sa distribution.
  Douze rédacteurs, zéro refus chacun ; les relecteurs, à qui la mission
  donne le même fichier, ont retiré 3 questions et récrit une vingtaine
  d'anecdotes ou d'intitulés (cinq intitulés d'un lot ne nommaient pas la
  série). Ce qu'on en a appris : les facettes se recoupent sur les
  personnages qui reviennent — Gunther, Janice, Mélisandre, Olenna, le
  Silure, la Banque de Fer —, plus de vingt des vingt-huit questions
  retirées à la lecture de tous les lots ; la prochaine fois, la section des lots de
  saisons dit de laisser « qui est qui » à son lot. `verifier` sur tous les
  lots ensemble en montre la moitié avant la relecture : dans un univers,
  toutes les questions partagent l'entité de la série, et deux questions de
  même réponse y passent pour le même fait (Brienne, deux fois ; un canard,
  deux fois) — une réponse ne sert qu'une fois par univers. Les autres ne se
  voient qu'à l'œil, réponse par réponse : la même chanson sous son titre
  français et son titre original, deux pages qui nomment un feuilleton de
  deux façons, une question qui contient sa réponse. Un relecteur rend sa
  fiche en vingt secondes et ne cherche que ce qu'on lui nomme : la règle
  sur les révélations de l'intrigue (ni mort d'un personnage principal, ni
  traître, ni fin) se dit dans la consigne **et** dans la mission de
  relecture, et se relit quand même (deux de plus retirées).
- **L'architecture a quitté la sculpture, et son thème la géographie** (le
  10 décembre 2026 ; le retour d'une joueuse : « plus de questions sur les
  sculpteurs que sur les bâtiments », « moins de quelle hauteur fait telle
  tour »). Un parcours de thème tire ses sous-thèmes à tour de rôle (règle
  `sentiers.md`) : lu sur deux sous-thèmes, il en prend la moitié de chacun,
  quoi qu'ils pèsent — mesure ce qu'un sous-thème pose vraiment avant de le
  donner à un thème (les sites : 242 « Dans quelle ville… ? » sur 291). Le
  sous-thème neuf `architecture` a repris sous leur identifiant 259
  questions de `sculpture-archi` (`reclasser`, triées une à une : une
  gargouille, une cariatide, le stuc sont de l'architecture), qui garde sa
  clé — les rubriques retenues la citent — sous le nom « Sculpture ». Les
  vingt questions chiffrées sont restées en Arts & lettres : le Filet du
  Cabinet les pose et compte ses valeurs par catégorie
  (`cabinet-filet-en-deux-temps.test.ts`). Puis 300 écrites d'après
  l'inventaire (`--inventaire=monuments`), 274 rangées, 29 054. Ce qu'on en
  a appris : le périmètre d'un inventaire suffit à tenir un interdit (aucun
  « où », aucune mesure, aucun sculpteur sur 300), mais pas la redite entre
  familles d'une même vague — les tuyaux du Centre Pompidou trois fois, les
  haubans de Millau deux, les muqarnas deux, chacune posée par le style, le
  chef-d'œuvre et la technique ; le recueil n'en refuse que six sur
  quatorze, le reste se lit bonne réponse par bonne réponse, lots de la
  vague et base ensemble, avant chaque relecture — les relecteurs, prévenus,
  n'en voient qu'une partie, et retirent parfois l'autre moitié de la
  paire : fusionne ses retraits aux leurs plutôt qu'à la place. La section
  « CE LOT EN PARTICULIER » s'ajoute à chaque consigne d'une vague après
  `preparer` et après chaque `suite`, qui écrit celles de la suivante. Une
  famille de personnes (les architectes) sort plus dure que demandé : leurs
  faits faciles sont déjà dans la base.
- **Un sous-thème sans thème s'étoffe par familles, à la main** (« Langues
  et écritures du monde », le même jour : 55 questions, 150 écrites, 137
  rangées, 192). `--inventaire` ne commande que l'inventaire d'un thème
  (`inventairesDuTheme`, `inventaires.test.ts`), et ce sous-thème n'en a
  pas : six lots `consigne "Culture générale" langue:25`, une famille
  chacun dans sa section — qui parle quoi, les familles de langues, les
  alphabets d'aujourd'hui, les écritures anciennes, les codes et les
  signes, les mots des autres langues —, avec ses sujets, ce qu'elle laisse
  aux sous-thèmes voisins (les langues de France au français, le ñ à
  l'espagnol, l'ASCII à `techno`) et ses difficultés : le sous-thème
  n'avait que douze faciles. Un seul refus entre lots (le yiddish). Les
  relecteurs ont retiré ce qui revenait au français (le picard, le breton) ;
  le coup d'œil, un gabarit — sept « Quelle langue parle-t-on à… ? » dans un
  lot, malgré « pas plus de trois » — et deux faits posés par deux familles.
- **Une réponse chiffrée retournée se refusait, et la base gardait les
  siennes** — jusqu'au 12 novembre 2026 : c'est depuis une autre face du
  même fait, qui entre liée (le premier piège ; ce qui suit dit pourquoi la
  règle était née, et ce qu'elle a appris) (les 9 et 10 novembre 2026, des lots pour le premier acte du nouveau
  Filet — des années et des grandeurs que la plupart des Français placent,
  en Nature, en Cuisine, en Arts & lettres et en Géographie ; règle
  `cabinet.md`) : « En quelle année Delacroix peint-il La Liberté guidant le
  peuple ? » quand la base a « Quel peintre a représenté la révolution de
  Juillet 1830 dans La Liberté guidant le peuple ? » — `memeFait` ne
  retournait deux questions que si chacune écrit la réponse entière de
  l'autre, et « Eugène Delacroix » n'est pas écrit. 37 des 140 premières
  questions en étaient, rattrapées par un contrôle à part, relu à la main :
  par nom propre commun, il rapprochait aussi la tour Montparnasse du « Tour
  de France 1973 ». Le juge les refuse depuis le lendemain
  (`chiffreeEcrite`), par l'entité entière, quelle que soit celle des deux
  qui arrive la première. Les faits connus de tous sont presque tous dans
  la base, la date d'une œuvre souvent dans l'intitulé qui demande son
  auteur — la consigne veut qu'un fait daté se date dans l'intitulé — : une
  question « En quelle année… ? » rangée ferme donc son année aux intitulés
  qui parlent de son sujet, et leur motif dit de retirer le nombre plutôt
  que de changer de fait. Ce que sa mesure sur la base a appris avant de
  l'écrire (27 815 questions) : 332 paires pour 218 questions à nombre,
  neuf sur dix de vraies redites, le reste la même personne, la même année
  et un autre fait (le moonwalk et « Billie Jean », en 1983 — ni les mots
  communs des deux intitulés ni leurs autres entités ne les séparent sans
  perdre de vraies redites) ; un petit nombre se croise par hasard quand
  seule une entité est commune (vingt-quatre épisodes et « le 24 mai » : une
  trentaine de paires, autant de fausses que de vraies) ; une entité qui
  porte le nombre dans son nom n'est que la réponse (« Pièce de 2 euros »,
  et toute question sur la Coupe du monde 2018 écrit 2018) ; et deux réponses
  de même grandeur ne se comparaient pas (« 50 ans » et « 50 » : dix-neuf
  paires).
  **La base garde ses réponses chiffrées retournées** (le choix du
  propriétaire du 10 novembre 2026 : la règle ne vaut que pour les questions
  neuves) : 176 des 218 servent au nouveau Filet, 39 à son acte I. Des
  dix-neuf paires de même grandeur, dix-huit étaient de vrais doublons, dont
  une question est sortie — celle que le Filet ne pose pas, sinon la moins
  bien notée de son panel ; la dix-neuvième, le quinquennat et le mandat du
  président, pose deux faits. **Avant de retirer une question, cherche son
  identifiant dans `server/content/`** : le Filet la pose peut-être — sa
  ligne quitte alors son vivier (`retours/2026-11-09/vivier-du-filet.json`)
  et le contenu se refait (`contenu-du-filet.mts` ; douze lignes du vivier
  et dix du contenu ce jour-là), sinon `cabinet-contenu.test.ts` rougit —,
  et une frise la date peut-être (`server/content/frises/evenements.json` :
  le lancement de Twitter, celui du bitcoin — c'est leur jumelle qui est
  sortie). À court, un rédacteur retombe sur un seul gabarit (vingt « En
  quelle année meurt… », dix « apports de référence » des étiquettes), que
  le rangement réduit à quelques-unes. Et la section « CE LOT EN
  PARTICULIER » dit ce
  qu'elle renverse de la consigne `--nombres` (« jamais un nombre que tout
  le monde sait par cœur », « un tiers d'années au plus », « préfère les
  faits moins courus »), sans rien lâcher de ce qu'elle garde : un petit
  entier facile ne se joue pas au plus près (`lireLEstimation`), et une
  question d'alcool (`aRelire: ["sensible"]`) n'entre pas au Cabinet.
- **Dix thèmes ouverts en une journée, un lot par facette** (Noël et
  l'hiver, le 12 décembre 2026, « toutes les thématiques autour de Noël »,
  le propriétaire ; 1 384 questions rangées ce jour-là, pays et Disney
  compris, 30 555). L'ordre qui a tenu : **les étiquettes d'abord**
  (`ETIQUETTES`, « Noël et l'hiver »), posées sur ce que la base avait déjà
  par un tri — des candidates de mots-clés, un agent par fichier de 150 à
  260 lignes, qui rend `{ id, poser }`, puis `reclasser` ; une question qui
  porte déjà trois étiquettes garde les siennes — ; **puis les lots**, à la
  main, un par facette et par catégorie (`base-campagne.ts consigne`),
  chacun sa section « CE LOT EN PARTICULIER » ; **puis la mesure**, étiquette
  par étiquette, et des compléments pour celles sous cent questions ; **le
  sujet en dernier** (`shared/sujets.ts`), quand la base le tient. Ce qu'on
  en a appris :
  - **Les difficultés se tiennent quand la section les compte.** « 5 de
    difficulté 1, 8 de 2, 8 de 3, 6 de 4, 3 de 5 » et « si le vérificateur
    refuse un fait facile, remplace-le par un autre aussi facile, pas par un
    fait pointu » : presque tous les lots ont rendu la répartition demandée,
    quand la vague des pays, le même jour, sans cette phrase, rendait
    181 faciles sur 727.
  - **Un complément rappelle tout ce que la base pose sous l'étiquette**, au
    bas de sa section (une centaine de lignes « intitulé → réponse ») : la
    consigne ne rappelle que les intitulés de ses sous-thèmes, et une facette
    en traverse plusieurs. Sans la liste, huit refus sur vingt-cinq.
  - **Les faits : `index.php?action=raw`, une page toutes les trois
    secondes**, pas l'API (`api.php` répond 429 dès la deuxième demande
    depuis le cloud, une page ou cinquante). Coupée à 75 Ko par lot ; la
    seconde moitié des mêmes pages nourrit les compléments sans rien
    redemander. Un rédacteur à qui le fichier ne dit pas un fait l'écrit de
    mémoire et le dit dans son bilan : ces lignes vont dans un fichier de
    notes que la mission du relecteur nomme.
  - **Un relecteur qui n'ouvre pas le fichier de faits retire ce dont il
    doute — à raison presque toujours** (les « trois couleurs de Noël »,
    l'arbre des Celtes, le premier timbre de Noël, un hymne abrogé en 2021),
    **à tort parfois** : les « cardes » du gros souper provençal sont bien
    des cardons. Relis ses retraits avant `appliquer`.
  - **Un thème mince fait déborder ses rédacteurs.** À court de contes
    d'hiver, ils ont écrit l'igloo, les Samis, le Sasquatch, « La Belle au
    bois dormant ». La mission du relecteur demande, dans son rapport, la
    liste des questions hors du thème : elles perdent l'étiquette (dans le
    lot, avant `appliquer` — les références comptent sur l'ordre d'origine)
    ou sortent du lot.
  - **Une étiquette qui tient à un mot de l'intitulé se revérifie après la
    relecture** : « cadeaux » veut que la question dise qu'on l'offre, et le
    relecteur, qui ne voit pas les étiquettes, avait ôté « offert à Noël »
    de trois intitulés faute de preuve.
  - **Le forfait a coupé deux fois** (la limite de cinq heures) : un
    rédacteur arrêté laisse son lot écrit, pas vérifié. `verifier` sur chaque
    lot dit qui a fini ; les autres se reprennent par un message qui nomme
    leurs refus (`SendMessage`), sans relire la consigne.
  - **La phrase d'un sujet commence par des mots** : des guillemets en tête
    prennent leur espace fine à l'affichage, et la phrase affichée ne
    commence plus comme elle s'écrit (`quiz-tout-pret-apercu.test.ts`).
    **Une facette d'une fête vit dans sa fête** : un thème dont la fête lit
    toutes les étiquettes passe la règle des recoupements
    (`campagne-sujets.test.ts`), comme un univers dans son thème ; une
    facette dit sa fête à elle seule — `noel` à côté de `noel-films` prendrait
    une des trois étiquettes pour rien.
  - **Un complément lointain rend la moitié de sa commande** (le 13 décembre
    2026 : « Noël autour du monde » hors d’Europe, le front de Noël des pays
    lointains de l’Invasion). Wikipédia en français dit peu des Noëls d’Asie,
    d’Afrique et des Amériques : la page d’un pays coupée à ses premiers
    signes n’en disait rien — le fichier de faits garde, d’une page générale,
    son chapeau et ses seuls paragraphes qui nomment la fête. La consigne dit
    que le fichier est mince et qu’un lot court vaut mieux qu’un fait
    incertain : 87 écrites sur 104, et la mission du relecteur, plus sévère
    (deux questions par coutume au plus, pas d’année qu’on ne peut estimer,
    pas un mot que seul un habitant connaît), en a retiré 30 — 57 rangées.
    Commande le double de ce qu’il faut. Et Wikipédia freine désormais dès
    la cinquième page lue à trois secondes d’écart (429, une minute
    d’attente) : quatre-vingts pages ont pris vingt minutes.
  - **Un thème de passionné s’écrit d’après une fiche faite à la main, pas
    d’après Wikipédia seule** (la salsa, le 13 décembre 2026 : « un thème
    centré uniquement sur la salsa et tout ce qui en découle », pour une
    bataille de l’Invasion ; son sous-thème en Musique, son inventaire en dix
    familles, 550 commandées en deux temps, 101 retirées à la relecture, 446
    rangées, 559 dans le thème). Wikipédia en français avance sans source —
    une « quatrième rumba », la variante d’une figure, une étymologie, un
    record —, et mêle le Brésil, Haïti et le Nigeria aux orishas de Cuba : les
    rédacteurs le recopient, et les relecteurs en ont retiré une question sur
    cinq. Ce qui a tenu : une page écrite à la main par famille sensible — les
    orishas tels qu’on les donne à Cuba, la rumba cubaine et ses trois styles,
    ce que tous les cours de danse enseignent —, donnée dans la section du lot
    comme passant avant Wikipédia, et à son relecteur comme faisant foi : au
    complément, aucune question de ces familles n’a été retirée pour un fait
    faux. Pour remplir les faciles d’un thème pointu, un rédacteur dérive vers
    la biographie et la géographie (un mariage, une université, un accident de
    bus, « dans quel pays se trouve Harlem ? », quatre questions sur un même
    film) : la section du lot l’interdit en donnant ces exemples-là, la mission
    du relecteur les nomme comme motifs de retrait, et un lot qui dérive se
    reprend par un message à son rédacteur, qui liste les intitulés à
    remplacer et leurs difficultés, sans réécrire le lot. Un complément sur les
    sujets restés sans question penche vers le difficile : les faits faciles
    sont pris. Les pages se tirent de l’archive « multistream » de Wikipédia
    en français (dumps.wikimedia.org, le fichier des articles et son index de
    64 Mo) : l’index donne le décalage du morceau bz2 qui tient chaque titre,
    une demande partielle le ramène, cent pages par morceau — deux cents pages
    en deux minutes, redirections suivies, là où la lecture page à page
    recevait un 429 à la cinquième. Et un sous-thème de spécialité de plus
    dans une catégorie change la part des spécialités d’une série :
    `tirage-pondere.test.ts` garde leur liste et leurs fourchettes, à relever
    avec lui.
