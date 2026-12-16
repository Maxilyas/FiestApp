---
paths:
  - "shared/{sphinx,qgSphinx}.ts"
  - "server/src/{sphinx,sphinxDuQg}.ts"
  - "server/src/core/{sphinx,troisEnigmes}.ts"
  - "server/content/sphinx/{enigmes,problemes}.json"
  - "server/test/{sphinx-pur,sphinx-accueil,sphinx-ecran,sphinx-annonce,qg-sphinx,voile-des-divins}.test.ts"
  - "server/test/passeur.ts"
  - "client/src/sphinx.ts"
  - "client/src/components/{Sphinx,PhraseDuDivin,QuiADesMots,QgSphinx}.tsx"
  - "client/src/components/sphinx.css"
  - "server/scripts/{rendu-sphinx,rendu-sphinx-qg,essayer-le-sphinx}.ts"
---

# Le Sphinx de l'accueil

Parfois, sur l'accueil d'un habitué, le Sphinx propose une énigme de 1858 ;
résolue, elle lui souffle un mot de la phrase du **Divin du moment** — sa
légende, le même Divin pour tout le serveur. Chacun voit ses mots, et combien
tous en ont trouvé, jamais lesquels. Le plan, la maquette et les énigmes
relues à l'aveugle : `retours/2026-11-24/le-sphinx/` (`plan.md` fait foi, ses
recommandations acceptées ; la maquette validée, `sphinx.html`, fait foi pour
le rendu et les mots) ; la décision : « Le Sphinx de l'accueil »
(`docs/architecture/decisions.md`) ; ce que le joueur voit :
`docs/produit/le-sphinx.md`. **Les trois étapes, le 24 novembre 2026 : le
serveur, les écrans** — la visite, l'épingle, l'album, la police pixel, le
haut-parleur — **puis le QG** (`/admin#sphinx`). L'ouverture est au
propriétaire : testeurs en préproduction, puis en production, puis tous — les
étapes et ce qu'il vérifie, `docs/guides/administrer.md` (« Le Sphinx de
l'accueil »). Le même jour, une phrase retrouvée par tous ne s'impose plus :
chacun la lit s'il le choisit, et l'accueil l'annonce — jusqu'à ce qu'on la
touche, depuis le 9 décembre 2026 (plus bas).

## Les fichiers

- `server/content/sphinx/enigmes.json` — la réserve : les 254 pièces retenues (178 énigmes, 76 charades — 86 le 24 novembre 2026, puis 116 le 13 décembre, le livre de 1858 relu en entier et résolu à l'aveugle par quatre joueurs simulés, `retours/2026-12-13/les-trois-enigmes/plan.md`, puis 52 devinettes de Rolland, 1877, le 14 décembre, des faciles et des moyennes, la décision « Les devinettes de Rolland, et une réponse déjà dite ne revient pas » : numérotées « R », chacune son livre — `recueil`, lu par `recueilDe` partout où part la source ; les autres prennent celui de la réserve —, leur fac-similé sur l'Internet Archive, que la page nomme par son lien, `leSite` ; le Sphinx dit qu'une devinette « se disait » en 1877, `DIT.ecoute` ; vingt sont aussi au puits, redites acceptées), sans les traces du test à l'aveugle, chacune ses vers, sa solution (la clé du livre ; `cle`, son découpage pour une charade), ses réponses acceptées et celles qui brûlent (sans accents ni article), sa difficulté mesurée à l'aveugle, sa page et le lien de son fac-similé. **Serveur seulement** : jamais lue par `shared/` ni `client/` — ni importée, ni citée par son chemin (`divins.test.ts`). Une pièce de plus se relit à l'aveugle d'abord (le `README.md` du dossier dit comment)
- `server/content/sphinx/problemes.json` — les soixante-deux problèmes retenus (trente et un à un nombre, trente et un à un choix ; vingt et un redoutables ; leur passage à l'aveugle et les quatre écartés, `retours/2026-11-25/le-probleme-du-sphinx/` — `problemes-candidats.json`, puis `problemes-redoutables-candidats.json`), une visite sur cinq. Un redoutable se mesure par trois joueurs à l'aveugle : le fort le démontre, l'ordinaire, qui raisonne deux ou trois minutes, ne départage rien — les joueurs simulés reconnaissent les casse-tête classiques —, et c'est le pressé, une phrase de réflexion au plus, qui doit s'y tromper (le souhait du propriétaire du 25 novembre 2026, sur les « Can you solve this riddle? » de TED-Ed ; la maquette, `retours/2026-11-25/le-probleme-du-sphinx/`) : chacun son numéro (`p…`), son titre — avec son article, « Le passeur » : la page dit « Le problème du passeur » (`nomDuProbleme`) —, son récit, sa question, ce qui la précise (`aide`), sa figure, sa réponse — un nombre (`valeur`) ou un choix (`propositions`, `bonne`) —, sa solution en mots, sa solution pas à pas (`explication`, `dit` et `etat`), sa source (un livre du domaine public, raconté avec nos mots), sa difficulté mesurée à l'aveugle. **Serveur seulement**, comme les énigmes ; lu champ par champ (`lireUnProbleme`) : un problème mal formé ne se pose pas, un fichier absent n'en pose aucun. Le banc pose le passeur de la maquette (`server/test/passeur.ts`, ses deux formes), que tout le monde connaît : les épreuves et les photos le montrent sans rien gâcher — jamais dans la réserve livrée
- **Les trois énigmes** (le plan du 13 décembre 2026, `retours/2026-12-13/les-trois-enigmes/plan.md`, toutes ses recommandations acceptées ; il remplace l'énigme déchirée, `retours/2026-12-09/l-enigme-dechiree/`, construite et jamais mise en ligne — son code est parti) : une manche de trois énigmes entières pour tout le serveur. `server/src/core/troisEnigmes.ts` — ses dérivations pures : l'identifiant d'une énigme (`idDeLEnigme` : sa manche, sa place, sa génération) et les jours de ses lignes (`jourDeLaPart`, `jourDeLaManche`) ; ses trois jours (`echeanceDe`, minuit de Paris, jamais l'heure de la lecture : deux serveurs l'écrivent pareil ; `JOURS_D_UNE_ENIGME`) ; ses places (`placesOuvertes` : deux le premier jour de sa place, une de plus par jour, quatre au plus — une remplaçante garde le compte de sa place, `debutDeLaPlace`) ; les pièces d'une manche neuve (`choisirLesEnigmesDeLaManche` : des devinettes et des charades jamais vues, deux faciles et une moyenne — `MELANGE_D_UNE_MANCHE`, le choix du propriétaire du 14 décembre 2026, une facile, une moyenne, une difficile jusque-là ; à court, les plus faciles qui restent ; **de temps en temps une difficile à la place de la moyenne**, une chance sur six sur la graine de son rang (`CHANCE_D_UNE_DIFFICILE`, `tirageDeLaDifficile`, `MELANGE_AVEC_UNE_DIFFICILE`), jamais si la précédente en posait une à son ouverture (`avecUneDifficile`, lue par `tirerLaNuit` sur les pièces de départ de la manche finie, que l'état porte encore ; le banc fixe le tirage, `tirageDeLaDifficileDuSphinx`, que `index.ts` ne passe jamais) —, mêlées, jamais deux qui se répondent, `seRessemblent` ; jamais une dont la réponse a été dite par une pièce vue de quiconque, `libresDe` — vingt devinettes de Rolland répondent comme une pièce de 1858) et d'une remplaçante (`choisirUneRemplacante` : plus facile si possible) ; le temps qui passe (`avancer` : changée à minuit au bout de trois jours ou dès que tous ses membres ont épuisé leurs essais, `changeeLe` ; la remplaçante aux mêmes membres, leurs essais neufs ; la deuxième remplaçante ratée clôt la manche sans mot, `REMPLACEMENTS_AU_PLUS`) ; quand une neuve s'ouvre (`uneMancheNeuvePeutSOuvrir` : le lendemain de la fin) ; **le tirage du soir** (le choix du propriétaire du 13 décembre 2026, « Tirage du soir » — les places allaient aux premiers qui ouvraient leur accueil) : la nuit d'hier à tirer (`tirageDu`), et les places du jour tirées parmi ses inscrits (`tirerLesPlaces` : dans l'ordre tiré, la moins tenue puis la première ; qui tient une énigme ouverte n'est pas tiré ; les nouveaux d'abord, qui a trouvé la sienne après — jamais deux à la fois, ni deux fois la même place), son inscription (`jourDuCandidat`) ; le mot de tous (`motDeLaManche`) ; **trouvée par un autre, on la cherche soi-même** (le choix du propriétaire du 16 décembre 2026, « sans limite » et « ce qu'il lui reste ») : où il en est d'une énigme qu'un autre membre a trouvée (`saPartApresUnAutre` : à chercher, trouvée à son tour, perdue, vue — sa part la retient, `APRES_UN_AUTRE`, `trouvee-apres`, `perdue-apres`, `reponse-vue`) et ce qu'une réponse après coup y change (`chercherApresUnAutre`). Les tables `sphinx_manches`, `sphinx_manche_enigmes` et `sphinx_tirages` (une ligne par nuit tirée), et ses lignes de `profile_sphinx` — ses parts, `part:<manche>:<id>`, lues pour tous par `idx_profile_sphinx_jour`, et sa ligne de la manche, `manche:<rang>`, qui porte le mot — : `ProfileStore.mancheDuSphinx`, `poseesDuSphinx`, `candidatsDuSphinx`, `poserLaMancheDuSphinx`, `entendreLaMancheDuSphinx`, `tenterLaMancheDuSphinx`, `resoudreLaMancheDuSphinx`. Dans `Sphinx` : l'état de tous en mémoire (`manche`, lu par `pret` de front avec les mots de tous, relu au plus toutes les minutes, `MANCHE_GARDEE_MS`), les pièces posées à part (`posees`, `poseesPretes`, plus bas), les inscrits de la nuit à tirer (`candidats`, `candidatsPrets` : lus une fois par jour, seulement quand elle est à tirer), la décision de l'accueil (`deciderLaManche` — elle passe après une visite seul à seul encore ouverte, qui finit sous ses règles ; elle l'inscrit, `aInscrire`, et tire la nuit à la première lecture d'après minuit, quel que soit le lecteur, `tirerLaNuit`, `aTirer`), son écriture (`appliquer`, `ecrireLaPose`, que la ligne des missions appelle aussi), ce qu'il en voit (`vueDeLaManche`, `MancheDuSphinx`) et ce qu'il reste à lui dire (`nouvelles`, `annoncesDe`, `AnnonceDeLaManche`), ses gestes (`gesteDeLaManche`, sous `#manche` derrière son verrou ; `resoudreLaManche`, `ajouterLeMotDeTous` ; la réponse après coup et `voir` d'une énigme qu'un autre a trouvée, de la manche du moment comme d'une close, `chercherApres` — sa part lue de la base d'un lot, `saPartDUneEnigmeDuSphinx`, écrite si elle est encore telle qu'il l'a lue, `chercherApresUnAutreDuSphinx` —, ses énigmes à chercher des manches closes pour l'album, `enigmesAChercher`, `enigmeCherchee`, lues dans le lot de la page, `lectureDesEnigmesAChercher`). **Ses écrans**, dans `Sphinx.tsx` (la maquette validée le 13 décembre 2026) : le tableau de la manche (`TableauDeLaManche` — le compte en losanges, les trois cartes, la sienne en or, leurs membres, « toi » pour lui, `HabitueDuSphinx.toi` ; une carte touchée ouvre l'énigme d'un autre, sans champ), son énigme (`ParcheminDeLaManche` : « avec Tom », ses vers, ses essais, le champ, « Plus tard », jamais la langue au chat ; close, sa réponse à ses membres ; dessous `TentativesDeLaManche`), **une difficile se dit redoutable** (`EnigmeDeLaManche.redoutable`, le choix du propriétaire du 14 décembre 2026, « Il l'annonce » — sa difficulté, rien de sa réponse) : sur sa carte et son énigme, à la braise de la colère (`.sx-carte-redoutable`), et le Sphinx la nomme en donnant les énigmes, à la règle comme à la nouvelle (`direLaRedoutable`, `DIT.redoutable` ; `rendu-sphinx.ts`, le cas `longue`, dont la troisième est difficile, la photographie) ; **trouvée par un autre** (`aChercher`, à la page qui le dit) : « À chercher » sur sa carte (`.sx-a-chercher`), son champ, « Plus tard » et « Voir la réponse » sous ses vers (`onVoir`, `.sx-voir`), et dans les nouvelles le choix du Sphinx — « La chercher moi-même » ou « Voir la réponse » (`DIT.trouveeAChercher`, `voirLaReponseDe`) —, celle qu'il choisit de chercher jouée après elles (`aChercherEnsuite`, `jouerSaManche(moi, id)`, l'énigme jouée tenue par `enJeu`, `laJouee`) ; l'album, sous la phrase du Divin de sa manche (`AChercherDeLaPhrase`, `FeuilleAChercher`, `RattrapageDuSphinx.tsx`, par le contexte `ouvrirAChercher`) ; et son scénario dans `SceneDuSphinx` (`laManche` : la règle la première fois — en colère à qui connaît déjà le Sphinx, `colere`, `.sx-colere`, sans « Passer », puis il s'apaise ; à qui ne l'a jamais vu, la présentation des Divins d'abord, `presenterLesDivins` —, sinon une réplique courte ; les nouvelles, `direLesNouvelles` ; puis sa propre énigme, `jouerSaManche`, `repondreALaManche`, `plusTardALaManche`, `victoireDeLaManche` ; le mot de tous vole comme celui d'une visite, `voler`). Le geste part par `api.joueur.gesteDeLaManche` ; `ecouter` seulement au bout de ce qu'il avait à entendre. Leurs jours se comptent au serveur (`joursRestants`). **Le rouge de la colère est fait d'effets sur le tableau d'aujourd'hui** (le choix du propriétaire du 13 décembre 2026, « les effets sur le tableau actuel ») : le sable, le voile, les rayons, un halo de braise, la boîte — rien de repeint. `rendu-sphinx.ts`, le cas `manche`, la joue de bout en bout. **Le rattrapage, dans l'album** (le choix du propriétaire du 13 décembre 2026, « la ligne discrète sous la phrase ») : qui n'était pas d'une manche résolue — habitué ou non — rattrape son mot. Les manches résolues se lisent avec la manche du moment, dans ses lots (`LECTURE_DES_MANCHES_RESOLUES`, `EtatDeLaManche.resolues`, `MancheResolue`) ; celles dont le mot ne se lit pas sur sa phrase (`manchesManquees`, `rattrapagesDe` — ni une phrase dévoilée qu'il n'a pas lue) partent dans `SphinxOuvert.rattrapages`, la manche et son Divin, jamais le mot. `Sphinx.rattraper`, `POST /api/joueur/sphinx/rattrapage` (sa porte avec la page) : `ouvrir` ses trois énigmes trouvées (`rattrapageDuSphinx`), `repondre` à l'une — trois essais, une ligne `rattrapage:<manche>:<place>` chacune (`jourDuRattrapage`, `rattraperUneEnigmeDuSphinx`), écrite si elle est encore telle qu'il l'a lue —, ou `voir` le mot ; ses trois closes, ou vu, le mot est appris (`appris:<Divin>:<place>`, la ligne d'un mot inscrit — jamais un `mot`). L'écran : `client/src/components/RattrapageDuSphinx.tsx` — la ligne sous le compte de la phrase (`RattrapageDeLaPhrase`, `ceQueDitLeRattrapage`, jamais sur un trait), la feuille (`FeuilleDuRattrapage` : le choix, puis ses énigmes, `EnigmeDuRattrapage`, puis le mot, en argent) —, posée par l'album (`ouvrirLeRattrapage`, `apresLeRattrapage`, `LeSphinxDeLAlbum`) ; ses règles `.rattrapage-*` dans `styles.css`. **Allumées en ligne le 13 décembre 2026** (`TROIS_ENIGMES_EN_LIGNE`, le choix du propriétaire, leurs écrans et l'album faits) : le Sphinx ne pose plus de visite seul à seul — celle qui reste ouverte finit sous ses règles, puis vient la manche (`sphinx-accueil.test.ts`, « allumées en ligne », démarre sans le réglage, comme `index.ts`). Le banc les éteint d'office (`troisEnigmes: false`, `banc.ts`) — les épreuves des visites les jouent encore ; celles de la manche les allument. Au QG, la manche a sa section (plus bas, « Le QG »)
- `shared/sphinx.ts` — ce que la page reçoit, sans un secret : les types (`LeSphinx`, `VisiteDuSphinx`, `PhraseDuSphinx`, `VerdictDuSphinx`), les gestes, les états, et les barèmes que la page dira (`JOURS_DE_L_HABITUE`, `FENETRE_DE_L_HABITUE`, `ESSAIS_DU_SPHINX`)
- `server/src/core/sphinx.ts` — tout ce qui se décide : les dérivations pures d'abord — la réponse lue (`normaliser`, `jugerLaReponse`), l'habitué (`joursJoues`, sur `ActiviteDuJour.joue`, `shared/missions.ts`), la visite (`tirageDeLaVisite`, la graine `profil|jour`), l'énigme (`choisirLEnigme`), la phrase (`motsDeLaLegende`, `estUnNombre`, `phraseVue`), le mot (`choisirLeMot`), le Divin du moment (`ORDRE_DU_SPHINX`, `divinDuMoment`, `phrasesReconstituees`), le verdict (`appliquerLeGeste`) — puis la classe `Sphinx` : les mots de tous en mémoire (`pret`, `oublier`), la décision que lisent ses missions et sa route (`decider`, `poser`), `lire`, `geste`, une écriture à la fois par profil (`unALaFois`), et les énigmes que le propriétaire connaissait (`compterLesVuesDuProprietaire`, au démarrage)
- `server/src/sphinx.ts` — `GET` et `POST /api/joueur/sphinx`, pour les profils ; `sphinxFermePour`, que la ligne des missions lit aussi
- `ProfileStore` (`auth/profiles.ts`) — sa table, `profile_sphinx` : une ligne par visite (clé `profile_id`, `jour`), et une ligne `vue` par énigme comptée pour vue sans visite (son jour `vue:<numéro>`) ; ses lectures (`lecturesDuSphinx`, `visitesDuSphinx`, `motsDuSphinx`, et dans le lot de `lecturesDesMissions`), ses écritures (`poserUneVisiteDuSphinx`, `ecrireUnGesteDuSphinx`, `compterDesEnigmesPourVues`) ; un profil supprimé emporte ses lignes, et `server.ts` fait oublier les mots de tous (`sphinx.oublier`)
- `core/missions.ts` — `MissionsDuJour.sphinx` (`attend`, `epingle`), décidé dans la même lecture que les missions : ses visites dans le lot du profil, les mots de tous lus de front, la visite tirée posée de front avec le tirage des missions (`missions-charge.test.ts`)
- La maintenance (règle `qg.md`) : `sphinx` dans `PAGES_EN_MAINTENANCE`, sa porte `POST /api/joueur/sphinx` ; posée « bientôt » une fois sur une base qui ne la connaît pas (`Maintenance.init`, drapeau `sphinx_bientot_pose`) ; jamais écrite dans les pages servies (`DITES_PAR_LEUR_ROUTE`) — fermée pour lui, sa route dit `{ fermee }` et ses missions se taisent
- `client/src/sphinx.ts` — ce que l'accueil en sait sans le faire venir, léger (l'accueil anonyme l'importe) : s'il surgit ou s'épingle (`ceQueMontreLeSphinx`, sur `MissionsDuJour.sphinx` et les soirées où revenir), son chargement (`leSphinx`, `aLaDemande` : son code **et** sa feuille, `import('./components/sphinx.css')`), et ce qu'il retient sous try/catch — le son (`quizz.sphinx.son`, muet sans lui), sa présentation jouée ce jour-là (`quizz.sphinx.presente`), ce qu'il laisse à l'album en y menant (`quizz.sphinx.album`, la session : la fiche à ouvrir, le mot à retourner)
- `client/src/components/Sphinx.tsx` · `sphinx.css` — la visite (`VisiteDuSphinx` : elle lit `GET /api/joueur/sphinx`, attend une seconde et demie que l'accueil soit à lui — rien d'ouvert par-dessus —, puis la scène, `SceneDuSphinx`, un scénario qui attend chaque toucher, choix et issue, et dit chaque geste au serveur), la boîte (`BoiteDuSphinx`, `Frappe`), l'énigme (`ParcheminDeLEnigme`), l'épingle (`EpingleDuSphinx`), le sable et la mosaïque sur deux toiles, les sons en WebAudio. Ses répliques sont celles de la maquette (`DIT`), le prénom à la place de Léa ; ses classes commencent par `sx-`, et sa feuille porte la police pixel — Pixelify Sans, OFL, hébergée dans `client/public/fonts/` (le latin, le latin étendu, sa licence)
- `client/src/components/PhraseDuDivin.tsx` — la phrase d'un Divin mot à mot (un trait par lettre, les petits mots offerts, ses mots en or), ce que tous en ont trouvé et sa jauge, le mot du Sphinx dans l'album (`ConseilDuSphinx` : à qui n'est pas habitué, `JOURS_DE_L_HABITUE` sur `FENETRE_DE_L_HABITUE`) ; ses règles dans `styles.css`, aux jetons du thème — la visite les repose à ses couleurs de nuit. La visite et l'album la partagent : l'album l'importe sans faire venir la visite
- `client/src/components/QuiADesMots.tsx` — à qui demander ses mots, dans l'album seul (la maquette validée le 6 décembre 2026, `retours/2026-12-06/qui-a-des-mots/`) : la ligne sous la phrase (`QuiADesMotsDeLaPhrase`, `ceQueDitLaLigne`), la feuille « À qui demander » (`FeuilleDeQuiADesMots`, qui lit la liste à son ouverture) et sa liste sans état (`ListeDeQuiADesMots`, que `sphinx-ecran.test.ts` rend dans Node) ; ses règles `.qui-*` dans `styles.css`, ses lignes celles de la feuille des amis (`.ligne-joueur`, `.joueurs-trouves`)
- L'accueil (`ProfilApp.tsx`) : ses missions lues par `useMissionsDuJour`, ce que la visite devient gardé à côté (`sphinxIci` : un geste ne relit pas les missions), l'épingle passée à `AccueilJouer` (`epingle`, posée à côté du nom d'« Entre amis »), la visite rendue après la barre du menu. L'album (`AlbumDesAvatars.tsx`) : sa page des Divins lit le Sphinx en s'ouvrant, allume la case du Divin du moment (`album-moment`) et passe la phrase à ses fiches par un contexte (`LeSphinxDeLAlbum`, `SaPhrase`)
- `server/scripts/rendu-sphinx.ts` — la visite pas à pas et ses cas, mesurée à chaque photo (règle de la skill `regarder-le-rendu`) ; `server/test/sphinx-ecran.test.ts`, ce qui ne se voit qu'en lisant le code
- `server/scripts/essayer-le-sphinx.ts` — le bac à sable des trois énigmes, pour les jouer soi-même sans attendre quatre jours (le souhait du propriétaire du 10 décembre 2026 : « comment je peux tester en hors prod ? ») : un vrai serveur jetable sur un port fixe, six habitués prêts (`rendreHabitues` : leurs cinq derniers jours écrits au quiz du jour, réécrits à chaque saut de l'horloge, puis le serveur redémarré — ce qui s'écrit derrière son dos ne se lit qu'ainsi), neuf pièces inventées et la phrase inventée ; `demain` et `trois` dans son terminal. Une préproduction ne le permet pas : il faut y être habitué, quatre jours de jeu
- Le QG (`/admin#sphinx`, « Sphinx » sous « Modes », après le Cabinet ; règle `qg.md`) : `shared/qgSphinx.ts` — ce que la page reçoit, des comptes (`PageDuSphinxAuQg`, `EnigmeAuQg`, `ReponseDuSphinxAuQg`, `ISSUES_DES_VISITES`, `visitesParJour`, `reussiteDe`) — ; `server/src/sphinxDuQg.ts` — `GET /api/admin/sphinx` et « Voir la réponse », `POST /api/admin/sphinx/enigmes/:numero/reponse`, noté au journal des gestes (sorte `profil`, sa cible le profil de l'administrateur) — ; dans `Sphinx` (`core/sphinx.ts`), `auQg` (la page, d'un lot, `ProfileStore.lecturesDuSphinxAuQg`), `reponseAuQg` (`compterUneEnigmePourVue`, une ligne `vue:<numéro>`) et les habitués du jour en mémoire (`noterLHabitue`, que `decider` et la ligne des missions appellent, sa page ouverte ou non) ; `client/src/components/QgSphinx.tsx` — le Divin du moment, les phrases reconstituées, les trois énigmes (`LesTroisEnigmes` : la manche du moment place par place, `LaManche`, puis toutes les manches, `LesManches`), l'audience, jour par jour (`GrapheDuTemps`, aux couleurs d'état des traversées du Cabinet, `.qg-sphinx-*`), énigme par énigme (la table des questions, `qg-jouees-table` — « manche 4 », « en jeu » sur la ligne d'une pièce posée en manche ; triée par son numéro, `rangDuNumero` : 1858, puis Rolland, puis les problèmes), la feuille d'une énigme et « Voir la réponse », la porte de la maintenance ; `server/test/qg-sphinx.test.ts` ; `server/scripts/rendu-sphinx-qg.ts` la photographie, l'énigme n° 32 seule ouverte, puis deux manches inventées écrites en base. **La manche au QG** (le 13 décembre 2026, « Fais le QG de la manche ») : ses manches, ses énigmes et les lignes de ses membres partent dans le lot de la page (`lecturesDuSphinxAuQg` — ces lignes comptées par la base, jour par jour et état par état, `LignesDesManchesAuQg` : une ligne de plus dans `profile_sphinx`, `qg-charge.test.ts` en compte huit), dérivées par `manchesPourLeQg` (`core/troisEnigmes.ts`, pure) en `MancheAuQg` : des comptes, jamais qui (la page ne nomme personne), ni une réponse, ni le mot qu'une manche a soufflé — son Divin seulement, son `mot` lu reste au serveur. **« Voir la réponse » se refuse pour une énigme qui se joue encore** (`enJeu`, relu de la base au geste, pas de la mémoire d'une minute) : même pas la sienne, le propriétaire pourrait la recevoir demain, ses places s'ouvrant chaque jour ; ni pour une qu'il rattrape dans son album ; « la tienne, en cours » se lit aussi sur sa part d'une énigme en jeu

## Les pièges

- **Une ligne des trois énigmes n'est pas une visite** : une part
  (`part:<manche>:<id>`) prend les états d'une visite (`proposee`,
  `resolue`) et se rangerait après chaque jour daté (`p` passe après `2`) —
  `visiteEnCours` l'aurait prise pour la dernière visite. `estUneVisite`
  l'écarte (`estDesTroisEnigmes`, la ligne `manche:<rang>` aussi, et une
  énigme rattrapée dans l'album, `rattrapage:<manche>:<place>`, qui prend
  `resolue` et `perdue` : comptée pour visite, elle aurait dit le Sphinx déjà
  apparu à qui ne l'a jamais vu, `dejaApparu`), les comptes du QG de même
  (`HORS_DES_VISITES`) ; une sorte de ligne de plus pour la manche commence
  par l'un de ces trois préfixes, ou rejoint `LIGNES_A_PART_DU_SPHINX`.
- **Le rattrapage ne dit pas lequel** : la ligne de l'album vit sous la
  phrase, jamais sur un trait (invariant 21 : combien tous ont trouvé, jamais
  lesquels — `sphinx-ecran.test.ts` le garde), et `rattrapages` ne porte que
  la manche et son Divin. Le mot ne part qu'à lui devenu sien, appris : un
  `mot` le compterait dans les mots de tous, déjà comptés par ses membres.
  La feuille se tient telle qu'il l'a ouverte (`rattrapage`, l'album) : le
  mot à lui, la manche sort de la liste, et la relire de la liste aurait fermé
  la feuille au moment de le lui dire.
- **Répondre n'est pas entendre, et arriver non plus** : seuls `ecouter` et
  `plus-tard` écrivent `ecoutee_le`, sur toutes ses lignes des trois
  énigmes d'un coup (`entendreLaMancheDuSphinx`) — une nouvelle se dit à qui
  ne l'a pas entendue depuis (`nouvelles` : sa part plus ancienne que la
  fin de son énigme, sa ligne de la manche plus ancienne que la fin de la
  manche). Une tentative qui l'écrivait, au même instant qu'une bonne
  réponse d'un autre, la lui taisait pour toujours. Et `surgir` n'écrit
  rien : la première fois, la règle se dit jusqu'au bout, sans qu'on puisse
  passer (le choix du propriétaire du 13 décembre 2026) — l'application
  fermée en route, elle revient (`regle`, tant qu'aucune ligne de manche
  n'est entendue). **L'horloge du banc ne bouge pas seule** : un membre qui
  écoute et un autre qui répond au même instant tombent à la même
  milliseconde, et la nouvelle passe pour entendue (`>` strict : celui qui
  trouve s'entend à l'instant de sa réponse) — les épreuves avancent d'une
  minute entre eux.
- **Un seul mot pour tous** : la troisième bonne réponse souffle un mot du
  Divin du moment, le même sur la ligne de la manche de chaque membre —
  « La finir avec le Sphinx » (`fil`) n'y change rien, une phrase dévoilée
  se lit (`lirePhrase`). Et une pièce déjà vue de quelqu'un — seul à seul,
  dans une manche, comptée pour vue — ne se pose jamais dans une manche : il
  en saurait la réponse.
- **Les pièces posées ne se lisent que pour choisir** (`poseesDuSphinx`,
  `aChoisir`, `poseesPretes`) : elles parcourent toutes les lignes du
  Sphinx, et relues avec la manche à chaque minute, elles l'auraient fait à
  chaque minute où quelqu'un joue, au quota de Turso. Lues quand une manche
  neuve peut s'ouvrir ou qu'une énigme doit changer, gardées dix minutes
  (`POSEES_GARDEES_MS`), tenues de chaque pièce que ce serveur pose. **Sans
  elles, le temps ne passe pas** (`avancee`) : changer une énigme sans
  savoir ce qui est posé reposerait une pièce vue, ou closerait la manche
  faute de remplaçante — la lecture suivante les lira, et changera alors.
- **Une place se recompte dans la base, et une nuit ne se tire qu'une
  fois** : deux serveurs d'une mise en ligne tirent la même nuit sur la même
  mémoire ; le premier qui pose sa ligne de `sphinx_tirages` a tiré, et
  chaque part ne s'écrit que sous son `tire_le`, si les membres de l'énigme
  sont moins que ses places, l'énigme encore ouverte et le profil pas
  suspendu (`poserLaMancheDuSphinx`) ; le premier membre seul pose `recue` —
  ses trois jours en partent. Une nuit se tire même sans une place, pour ne
  pas se refaire ; sans ses inscrits lus, ou sans les pièces posées quand il
  faut en choisir, elle attend la lecture suivante. Le premier jour d'un
  serveur neuf, personne ne reçoit rien : la nuit d'avant n'a pas
  d'inscrits. **L'inscription n'est pas une visite** : sa ligne
  `candidat:<jour>` rejoint `LIGNES_A_PART_DU_SPHINX`, et la nuit suivante
  tirée l'efface. Le banc fixe l'ordre du tirage (`ordreDuTirageDuSphinx`) ;
  une épreuve de la manche fait passer les habitués la veille, puis minuit
  (`uneNuit`, `sphinx-accueil.test.ts`). Une remplaçante n'entre que si
  l'énigme qu'elle remplace est changée à l'instant dit : une bonne réponse
  arrivée juste avant l'en garde.
- **Trouvée par un autre, sa réponse n'attend que la page qui le sait** :
  la page neuve le dit (`GET /api/joueur/sphinx?chercher`, `chercher: true`
  dans chaque geste sur la manche, `client/src/api.ts`) ; une page d'avant,
  restée ouverte depuis la mise en ligne, reçoit l'annonce avec sa réponse
  comme avant — sans la pièce, elle s'arrêtait sur `laSolutionDe`. Les
  épreuves des visites et de la manche lisent sans le dire : celle de
  `sphinx-accueil.test.ts`, « sa réponse attend », le dit. **Une part
  `resolue` n'est pas trouvée par lui** : à la bonne réponse, toutes les
  parts passent `resolue` (`resoudreLaMancheDuSphinx`) ; c'est l'énigme qui
  sait qui (`par`, au serveur seul), et sa part ce qu'il en a fait depuis.
  **Un menu sur une énigme montrée** (« La chercher moi-même ») : le cadre
  du haut remonte au-dessus de lui (`.sx-en-enigme.sx-avec-menu`) — à 74 px
  au-dessus de la boîte, ce qu'ils ont tenté passait de 23 px sous le menu
  (`rendu-sphinx.ts`, le cas `manche`, Manon : `manon-le-choix`,
  `manon-la-cherche`, `manon-a-chercher-dans-l-album`).
- **Une réponse ne s'écrit jamais dans un message d'épreuve** : une
  comparaison de solution qui échoue l'afficherait, et le propriétaire joue
  aussi — `sphinx-accueil.test.ts` compare `solution === …` et dit `true`,
  `sphinx-pur.test.ts` ne dit que le numéro de la pièce.

- **Une légende ne part que mot à mot** (invariant 21) : un champ de plus qui
  part vers la page passe par `phraseVue` — les mots qu'il a gagnés, les
  petits mots offerts, la forme du reste, entière à son porteur, à qui en a
  trouvé chaque mot, ou reconstituée par tous et choisie (plus bas).
  `sphinx-accueil.test.ts` cherche dans chaque réponse
  un mot caché qu'il n'a pas gagné. Ni une règle ni une légende ne s'écrit
  ici, dans `docs/`, `shared/`, `client/` ou un message de commit : l'ordre
  des Divins dit son pourquoi dans `core/sphinx.ts` seulement.
- **Un nombre n'est jamais offert**, quelle que soit sa longueur : un de ses
  morceaux suffit (`estUnNombre` — « vingt-cinq », « l'un », un chiffre).
  Quatorze petits mots des légendes en sont : offerts, ils donneraient le
  seuil d'une règle.
- **La réponse ne part qu'une fois la visite close** (`visiteDe`) : ni la
  solution ni la clé avant, ni jamais les réponses acceptées ou qui brûlent.
  **Ni rien qui y mène** : le numéro de la pièce, sa page et le lien de son
  fac-similé (celui du livre d'un problème aussi, `problemeVu`) partent avec
  la solution (le 9 décembre 2026 — les joueurs se partagent les énigmes, et
  le lien menait au livre, qui a sa clé). Le recueil se dit toujours. Une
  épreuve qui veut la pièce d'une visite ouverte la retrouve par ses vers
  (`laPieceDe`, `server/test/passeur.ts`), jamais par `enigme.numero`.
  Les deux côtés se lisent par `normaliser`, sans espaces (`jugerLaReponse`) :
  « pente-côte » et « pentecôte » sont la même réponse. Une acceptée qui
  brûle aussi est juste.
- **Rien ne s'écrit à côté des visites** : ses mots, ses énigmes vues, les
  mots de tous et le Divin du moment s'en dérivent. Les mots de tous se
  gardent en mémoire, lus une fois par processus et tenus à chaque mot gagné :
  une écriture de plus dans `profile_sphinx` qui pose ou retire un mot les
  fait oublier (`oublier`), sinon le Divin du moment resterait en retard.
- **Une visite se fige à la première lecture qui la tire**, la ligne des
  missions comme sa route (`ON CONFLICT DO NOTHING`) : deux serveurs tirent la
  même (la graine), le Divin du moment s'écrit avec elle. Un geste n'écrit que
  si la visite est encore telle qu'il l'a lue (son état et ses essais).
- **Le mot se tire au verdict, jamais avant** (`choisirLeMot`, sa graine
  `profil|jour|mot`) : d'abord un que personne n'a ; deux joueurs qui
  résolvent ensemble le dernier inconnu reçoivent l'un ce mot, l'autre un mot
  déjà trouvé. **Un mot neuf par jour en moyenne, la même chance pour chaque
  énigme résolue sur le Divin du moment, à toute heure** (`MOTS_NEUFS_PAR_JOUR`,
  le choix du propriétaire du 25 novembre 2026 ; `chanceDuMotNeuf`, celui du 26
  — le premier résolu du jour l'emportait, « ça tombe toujours sur celui qui
  se lève le plus tôt ») : un sur les énigmes résolues par jour, à leur rythme
  des derniers jours (`JOURS_DU_RYTHME`, `resolues` : lues avec les mots de
  tous, tenues en mémoire — une énigme d'une phrase déjà retrouvée n'y compte
  pas), deux au plus par jour (`MOTS_NEUFS_PAR_JOUR_MAX`, compté sur le premier
  instant de chaque mot, `premiers`, `motsNeufsDuJour`), tiré sur la graine
  `profil|jour|neuf` ; pas cette fois, `neufPermis: false`, un mot déjà trouvé
  qu'il n'a pas, et s'il les a tous, un neuf quand même ; le verdict le dit
  (`pasLeMotNeuf`), la visite aussi (`DIT.pasLeNeuf`). Rien ne s'écrit à
  côté : deux serveurs d'une mise en ligne, ou deux joueurs au même instant,
  peuvent en souffler un de plus ce jour-là. `sphinx-pur.test.ts` rejoue deux
  mille jours à cinq habitués de 7 h à 22 h : changer la règle se mesure là.
- **D'où le Sphinx souffle : une seule règle, `divinDuSouffle`** (le choix du
  propriétaire du 26 novembre 2026 : « que les gens puissent finir tout
  seuls ») — la phrase dévoilée qu'il a choisi de finir (sa ligne à part
  `fil`, `sonFil`), sinon le Divin du moment, et rien d'autre : jusqu'au
  6 décembre 2026, il finissait de lui-même la plus ancienne des retrouvées
  qu'il ne connaissait pas — une énigme sur un Divin déjà dévoilé, que le
  propriétaire ne veut plus. Connaître une phrase : en porter le Divin,
  l'avoir lue, ou en savoir chaque mot. `decider`, `divinVise` et `vue`
  (`aFinir`) la lisent : un lecteur de plus du Divin d'une visite passe par
  `souffle`, jamais par `divinDuMoment` seul — il oublierait la phrase qu'on
  finit.
- **Un Divin descendu est dévoilé** (le choix du propriétaire du 6 décembre
  2026 ; la décision « Un Divin descendu se dévoile à tous ») : le Divin du
  moment le saute (`divinDuMoment`, son `descendus` ; `moment()` dans la
  classe, que toute lecture du Divin du moment emprunte — le QG compris), et
  sa phrase se dévoile comme une reconstituée (`phrasesDevoilees`,
  `phraseVue` `descendu`, `devoile`) : à lire (`lirePhrase`), à finir
  (`finir`), à compléter mot à mot (`inscrire`) — jamais annoncée comme
  « retrouvée » (`annoncesDeLAccueil` lit `phrasesReconstituees`, les mots de
  tous seuls). La liste vient des profils (`descentesEnMemoire`), lue du même lot
  que les mots de tous (`motsDuSphinx`) puis relue seule à son heure
  (`divinsDescendus`, par `pret`) : en parallèle, elle ajoutait un
  aller-retour à la première lecture de la page du QG (`qg-charge.test.ts`). Hors de la porte du
  Sphinx, la collection et l'accueil : `GET /api/joueur/divins`
  (`divinsDeTous` — chez qui : **le premier sur qui il est descendu, lui
  seul** (`premier`, le choix du propriétaire du même soir ; la décision
  « Un Divin ne nomme que le premier sur qui il est descendu »), nommé par
  `nomsAffiches`, ni lui (`premierCestLui`) ni un masqué — le Divin se
  montre alors sans nom, jamais le suivant à sa place, qui en nommerait un
  deuxième ; suspendu ou effacé, il n'est plus porteur et le suivant
  devient le premier ; la légende à qui le porte ou l'a lue), `POST /api/joueur/divins/legende`
  (`lireLaLegende`, la même ligne `lue:<Divin>`) et la première descente de
  chacun sur l'accueil, une fois, jamais à son porteur, sa page ouverte ou
  non (`annoncesDesDescentes`, sorte `divin` ; retenue sous
  `annonce:descendu:<Divin>`, `cleDeLaDescente`, `POST
  /api/joueur/divins/annonce`) — le jour à minuit, aucun mode : l'heure d'une
  descente dirait sa règle. `voile-des-divins.test.ts`. Le verdict dit
  quand son mot était le dernier qui manquait à tous (`retrouvee`) : une
  phrase qu'on finit est retrouvée elle aussi, et la visite, qui le devinait
  de `apres.reconstituee`, aurait crié « tous ensemble, vous l'avez
  reconstituée ! » à chaque mot de la suite.
- **Le banc fixe le tirage** (`tirageDuSphinx`, `QuizServerOptions`) et peut
  poser sa réserve (`enigmesDuSphinx`) — ce qu'il fait d'office dans
  `sphinx-accueil.test.ts` et `qg-sphinx.test.ts` : les énigmes en vers seules
  (`EN_VERS`). Le tirage ne fixe que la venue ; la pièce se tire sur
  l'identifiant du profil, neuf à chaque banc, et sur la vraie réserve une
  épreuve qui répond par `acceptees[0]` tombait une fois sur cinq sur un
  problème, qui n'en a pas. Une épreuve de plus sur un problème pose le passeur ; sa page démarre « bientôt » sur
  chaque base neuve : une épreuve l'ouvre (`PUT
  /api/admin/maintenance/pages/sphinx`) ou fait de son profil un testeur.
- **Un Divin de plus prend sa place dans `ORDRE_DU_SPHINX`**
  (`sphinx-pur.test.ts` compare l'ordre au catalogue) ; un Divin pas encore
  au catalogue ne se tire pas.
- **Les photos ne montrent ni une vraie légende ni une énigme que le
  propriétaire n'a pas vue** : il joue aussi. Le banc lit une phrase inventée
  à la place de **chaque** légende (`phraseInventeeDuSphinx`, `phraseInventee`
  dans `DepsDuSphinx`, la phrase de la maquette) — celle du seul Divin du
  moment ne suffisait pas : reconstituée, la phrase fait passer au suivant,
  dont la vraie forme et les petits mots se seraient montrés —, et ne pose que
  les trois énigmes de la maquette (`enigmesDuSphinx`). Jamais en ligne :
  `index.ts` ne passe aucune des trois options (`sphinx-ecran.test.ts`). Un
  compte rendu, un commit, la doc ne citent ni une réponse ni une légende.
- **Le Sphinx part à la demande, sa feuille avec lui** (`leSphinx`,
  `client/src/sphinx.ts`) : ni l'accueil, ni la soirée, ni l'entrée ne
  l'importent statiquement (`sphinx-ecran.test.ts`, par `importsStatiques`).
  Aucun composant n'importe `sphinx.css` : les épreuves rendent les composants
  dans Node, où l'import d'une feuille lève — c'est le chargeur qui la fait
  venir, et Vite la pose avant que le module ne se résolve. Sa police n'est
  nommée qu'ici : ni `styles.css`, ni la page servie, ni un thème.
- **Ce que le Sphinx montre au-dessus de lui ne prend de place que montré**
  (`.sx-vitrine`, `.sx-focus`, `.sx-parchemin`, `.sx-mot-vole` : `display:
  none` hors de `.sx-montre`, un fondu à l'entrée). Seulement cachés, ils
  partageaient la case de la grille du haut : l'énigme, plus haute, faisait
  défiler le Divin du moment et le décentrait — et un `display: grid` posé
  sur `.sx-focus` lui-même l'avait remis à l'écran par-dessus l'énigme, dont
  le champ ne se touchait plus (le rendu du 24 novembre 2026). Le haut se
  centre par les marges de ses enfants, pas par la grille : plus haut que son
  cadre, il part du haut et défile, rien n'est coupé ; le voile du Divin
  rétrécit d'abord (`--sx-divin`, `ajusterLeVoile`, à chaque taille de boîte
  ou de ce qu'il montre — une police arrivée après coup — et quand le menu
  s'ouvre, qui garde un peu d'air au-dessus de lui, `sx-avec-menu`), et le
  haut revient à son début à chaque vue. Les vraies légendes comptent de dix à
  vingt et un mots : `rendu-sphinx.ts` en essaie une inventée de vingt et un
  (`LONGUE=1`) — elle tient en 360 × 640 ; au texte agrandi à 130 %, le cadre
  défile.
- **Le cadre du haut reçoit le doigt, et une énigme longue s'y suit d'elle-même**
  (le retour du 13 décembre 2026, la capture d'un iPhone : une charade de
  treize vers coupée au bord du cadre, ni champ ni « Plus tard », quand le
  même jour Android la jouait sans peine). `.sx-haut` portait
  `pointer-events: none`, ses enfants `auto` : Chrome fait défiler le cadre
  de l'enfant touché, Safari sur iPhone non — un cadre qui refuse les gestes
  n'y défile plus au doigt. Il les reçoit donc (`pointer-events: auto`, dit
  en clair : son parent `.sx-cadre` les refuse) ; rien ne vit sous lui — le
  Sphinx, la boîte, le menu passent devant —, et un toucher dans son vide
  remonte à la scène comme avant. **Aucun cadre qui défile ne refuse les
  gestes** : `sphinx-ecran.test.ts` relit les deux feuilles. Et la scène ne
  compte plus sur le doigt pour montrer le champ (`amener`, `Sphinx.tsx`) :
  le vers qui paraît reste dans le cadre, puis le champ et ses sorties y
  viennent quand le Sphinx dit « Écris ta réponse en haut » — d'une visite
  comme de la manche —, et la réponse d'une énigme close quand il la dit ;
  par le cadre lui-même (`scrollTo`), jamais `scrollIntoView`. Les photos se
  font dans Chromium : ce que Safari fait au doigt ne s'y rejoue pas —
  `rendu-sphinx.ts`, le cas `longue` (quatorze vers inventés, en 390 × 664
  et 360 × 640), mesure que le champ arrive et que le doigt remonte au
  premier vers ; sur un iPhone, cela se vérifie à la main.
- **Moins de mouvement coupe les transitions, il ne les abrège pas**
  (`transition: none`, `sphinx.css`) : une durée d'un centième sans propriété
  nommée vaut pour toutes, et le cadre du haut glissait vers sa hauteur avec
  le menu ouvert — la mesure du voile lisait l'ancienne, et le Divin du moment
  défilait de deux pixels (le rendu `calme`, le 24 novembre 2026).
- **Les boutons de la scène ont leur règle à eux** : la règle commune n'a
  aucune force (`:where(.sx-scene) button`) — à `.sx-scene button`, elle
  passait devant « Je donne ma langue au chat » et l'écrivait en blanc, en
  grand.
- **L'épingle ne passe sur aucun bouton** : à droite du nom d'« Entre amis »,
  de la carte du dessus à celle du dessous, sa cible (44 px) posée sur leur
  filet. Le nom grandit de ce qu'il faut (`min-height`, d'après
  `--accueil-ecart` et `--accueil-serre`), et l'accueil rend ces pixels
  ailleurs quand elle est là — sa marge du bas, deux pixels entre « À la une »
  et les missions —, sans quoi il défilait de 7 px en 360 × 640. Une ligne de
  plus à l'accueil se relance avec `rendu-sphinx.ts` (`tom`, `sofia`), qui
  mesure l'épingle sur les boutons, sous la niche et l'accueil qui défile.
- **Il ne surgit qu'une fois par visite** (le retour du propriétaire du
  24 novembre 2026 : « il devrait interpeller qu'une seule fois, puis c'est à
  l'utilisateur d'ouvrir l'énigme quand il le souhaite ») : la page dit son
  arrivée au serveur une fois le Sphinx à l'écran (`surgir`, après `arriver`
  — dite avant, une page fermée pendant son attente l'aurait épinglé sans
  qu'il ait parlé), qui pose `ecoutee_le` ; écoutée ou répondue, de même. Dès
  lors, `decider` dit `epingle` pour une visite pas encore close, plus
  jamais `attend`. Avant, il surgissait à chaque accueil tant qu'on ne
  l'avait pas remise à plus tard. `ecoutee_le` existait sans lecteur : le
  reprendre a évité une colonne, et la lecture de son schéma à chaque réveil
  (`ajouterColonne`). Une ligne de visite lue passe par `lignesDuSphinxLues`,
  qui le porte (`ecouteeLe`).
- **La présentation se passe à qui le Sphinx est déjà apparu** (le souhait du
  propriétaire du 1er décembre 2026 : « à partir de la seconde visite, passer
  rapidement le texte ») : le serveur le dit (`dejaApparu`, `lire` — une
  visite, celle-ci comprise, surgie, écoutée ou jouée : `ecouteeLe`, ou plus
  seulement `proposee` ; jamais une ligne à part), sur tous ses téléphones, là
  où `quizz.sphinx.presente` ne retient que celle de ce téléphone. Le bouton
  (`.sx-passer`, en haut à droite : le haut commence 48 px plus bas, et la
  boîte, qu'on touche pour avancer, est loin) paraît avant « Psst » et part
  une fois le Divin du moment nommé. Passée, la présentation change de tour
  (`tour`) — le scénario qui la disait s'arrête à sa prochaine attente, son
  `toucher` attendu rendu à null —, se retient comme dite
  (`retenirLaPresentation`) et va droit au menu d'une réplique (`DIT.passee`).
  Le geste vit dans une référence (`passer`) rendue à null au premier toucher :
  deux touchers d'une même image lanceraient deux menus. `rendu-sphinx.ts`, le
  cas `passer` ; la toute première visite (`lea`) ne doit pas le montrer.
- **Une visite qui attend ne surgit pas sur « Revenir chez … »**
  (`ceQueMontreLeSphinx`) : elle s'épingle, sans rien écrire au serveur. Une
  visite remise à plus tard, ou déjà présentée ce jour-là sur ce téléphone,
  va droit à son menu (« Te revoilà ») ; Échap la remet à plus tard
  (`plus-tard`, si elle était proposée). Un téléphone n'a pas d'Échap :
  l'énigme ouverte a son « Plus tard », à côté de la langue au chat (le
  retour du propriétaire du 24 novembre 2026, `ParcheminDeLEnigme`
  `onPlusTard`) — écrit au serveur avant que le Sphinx s'épingle, ses essais
  et ses réponses gardés (`appliquerLeGeste`) ; une issue touchée pendant
  les vers les arrête (`issue.current` rendu à null). Le menu dit « Plus
  tard », plus « Pas aujourd'hui » (la maquette) : le Sphinx reste épinglé
  jusqu'à sa fin, ce n'est pas un refus. Et la fin d'une énigme perdue ou
  abandonnée ne promet pas le lendemain (`autreJour`) : une visite ne vient
  qu'un jour sur trois.
- **Une énigme attend sa fin, une seule à la fois** (le choix du propriétaire
  du 25 novembre 2026 : « garder l'énigme pas uniquement la journée mais
  jusqu'à la résolution » ; la décision « Une énigme attend sa fin, et ne
  surgit que chez qui a joué la précédente ») : la visite en cours est sa
  dernière, tant qu'elle n'est pas close, ou finie aujourd'hui
  (`visiteEnCours`, que `decider`, `vue`, `geste`, `auQg` et `reponseAuQg`
  lisent — jamais « la ligne du jour » : la clé `jour` est celui de sa pose).
  Finie, aucune autre ne vient avant demain (`close_le`, lu dans
  `LigneDuSphinx.closeLe`). Une neuve ne se tire que la dernière close : une
  visite d'avant, restée ouverte sous la règle de minuit et qu'une autre a
  suivie, ne revient donc jamais. **La suivante ne surgit que s'il a joué
  celle d'avant** (`laSuivanteSurgit`, ses `essais` : une réponse qui brûle ne
  s'écrit pas, elle ne compte pas) — sinon `epingle`, relu à chaque lecture,
  rien d'écrit : sans elle, la langue au chat servait à se débarrasser de
  l'énigme, et la suivante resurgissait trois jours plus tard. **Le mot d'une
  énigme qui a attendu vient du Divin du moment de sa fin** (`divinVise`, que
  la visite montre déjà), rangé sous lui (`ecrireUnGesteDuSphinx` réécrit
  `divin`, sans quoi ses mots, ceux de tous et les crédits le liraient sous
  la phrase de sa pose, retrouvée entre-temps). Le Sphinx ne promet plus
  d'heure : `sphinx-ecran.test.ts` cherche « minuit » dans `Sphinx.tsx`.
  La présentation retenue sur le téléphone se nomme par le jour de la visite
  (`dejaPresente(v.jour)`) : rouverte un autre jour, elle va droit au but.
- **Une visite sur cinq, un problème** (`PART_DES_PROBLEMES`, la décision « Une visite sur cinq, un problème façon TED-Ed ») : `choisirLEnigme` tire la sorte d'abord — et seulement s'il y a un choix à faire, un problème et une énigme à voir : une réserve sans problème garde ses tirages d'avant, au hasard près (`sphinx-pur.test.ts`) —, puis la difficulté, à ses poids : ceux d'un problème à lui, un tiers chacune (`POIDS_DES_PROBLEMES`, « des riddles durs », le 26 novembre 2026), ceux d'une énigme en vers, une difficile sur cinq. Un problème difficile se dit `redoutable` dans sa visite — sa difficulté, rien de sa réponse —, et le Sphinx l'annonce (`DIT.ecouteRedoutable`). **Rien de sa réponse ne part avant la fin** : `problemeVu` ôte le nombre et la bonne carte, et `visiteDe` n'ajoute `solution`, `explication` et `bonne` qu'une fois la visite close (`sphinx-accueil.test.ts` cherche ces champs dans la visite ouverte). **Une réponse se lit selon sa pièce** (`lireLaReponse`) : une énigme par `normaliser` ; un nombre par `nombreTape` — `lireNombre`, la convention du dépôt, puis les petits nombres en lettres —, gardé en chiffres dans `reponses` (« cinq » redit « 5 ») ; un choix par sa place. Illisible, un refus en 400, sans essai perdu ; rien n'y brûle. **Les essais d'une pièce** passent par `essaisDe` (`shared/sphinx.ts`), au serveur comme à la page : trois, un seul pour un problème à choisir — `ESSAIS_DU_SPHINX` seul ne dit plus le compte. **L'écran** (`ParcheminDuProbleme`, `SolutionDuProbleme`) : le récit paragraphe par paragraphe, puis la page descend jusqu'à la question ; un nombre au clavier des chiffres (`inputMode="numeric"`, jamais de focus d'office), des cartes d'un seul toucher ; pas d'indice — le choix du propriétaire, et `sphinx-ecran.test.ts` le garde. Sa solution se joue toujours après une défaite, se propose après le mot d'une victoire (`laSolutionSIlVeut`, après ce que le Sphinx dit du mot : la récompense d'abord), étape par étape (`expliquer`, la vue `solution`). Ses répliques disent « mon problème » (`laPiece`). Au QG, son titre, son énoncé au toucher (`enonceDe`) et, derrière « Voir la réponse », le nombre ou la bonne carte (`accepteesAuQg`). Plus long qu'une énigme, il défile dans le haut sur un petit téléphone : `rendu-sphinx.ts` juge ce qui sort de l'écran sur la part visible du cadre qui défile (les cas `probleme` et `probleme-choix`). **L'étape dite reste dans le cadre, et à la dernière, la réponse sous elle** (`montrerLEtape`) — redite chaque fois que la boîte change de hauteur : la dernière réplique, plus longue, relevait le bas du cadre après coup, et la réponse finissait 36 px dessous en 360 × 640 (le 26 novembre 2026, sur le passeur comme sur les vrais problèmes) ; `rendu-sphinx.ts` le mesure à chaque photo de la solution (`etapeCachee`).
- **La solution se dit entre guillemets** (`laSolution`) : la clé du livre
  s'écrit sans article, avec une majuscule, et nue dans la phrase du Sphinx
  elle se lisait de travers. Une charade y ajoute son découpage.
- **L'appel de la fiche de l'album reste celui de toujours** —
  `grille-avatars.test.ts` le relit tel quel — : la phrase lui arrive par un
  contexte (`LeSphinxDeLAlbum`), et elle ne se montre qu'à un Divin qui n'est
  pas à lui (le sien raconte déjà sa légende). Descendu sur un autre, ce qu'en
  disent les Divins de tous arrive par un second contexte (`LesDivinsDeTous`,
  lu à l'ouverture de la page des Divins, le Sphinx fermé ou non) : peint,
  le premier chez qui il est descendu, puis la phrase du Sphinx s'il est ouvert, sinon sa légende lue ou
  « Il est descendu : lire sa légende ». Ouverte par la visite, sa fiche
  reprend le focus sans l'anneau du clavier (`focusVisible: false`).
- **Ses ailes partent en fondu par un masque sur sa toile, jamais repeintes**
  (`.sx-sphinx canvas`, le 24 novembre 2026) : son dessin touche son propre
  cadre en haut, à gauche et à droite, et découpé à `[0, 0, 256, 172]`, le
  haut des ailes et leurs côtés finissaient coupés net. Quatre couches, dans
  cet ordre — le bas entier, la tête entière (une ellipse autour de sa
  coiffe), le haut fondu croisé aux côtés fondus — et leur composition, avec
  et sans `-webkit-` (Safari) : mesuré sur la découpe, rien d'opaque au bord
  au-delà de 2 %, le corps, la tête et les pattes à 100 %. Sur la toile, il
  vaut pour la mosaïque comme pour le dessin, et sous « moins de mouvement »
  (`sphinx-ecran.test.ts`). Un dessin repeint se remesure : sa tête ailleurs,
  l'ellipse la couperait.
- **La page du QG ne dévoile rien au propriétaire, qui joue aussi** : du
  Divin du moment, son nom et un compte — ni ses mots, ni leur forme, ni
  lesquels sont trouvés ; d'une phrase reconstituée, son Divin et sa date ;
  d'une énigme, ses vers (montrés au toucher de sa ligne) et ses comptes.
  `qg-sphinx.test.ts` cherche dans la page chaque réponse de la réserve et
  chaque mot caché des vraies légendes — dans ses valeurs, ni ses vers ni ses
  codes : un mot ordinaire d'un refus peut être la réponse d'une énigme, et
  un refus se compare mot pour mot. **La réponse n'arrive que par son geste,
  qui la range d'abord** pour vue sur le profil que tient le compte
  d'administration (`accounts.profile_id`) : sans lui, rien où la ranger, 409 ;
  celle que le Sphinx lui pose en ce moment (`visiteEnCours`, de quelque jour
  qu'elle date ; « la tienne, en cours », `aToi` `en-cours`), 409 aussi — il
  y répondrait en la sachant. Le journal la nomme par son numéro, jamais par
  sa réponse.
- **Une phrase retrouvée par tous ne s'impose plus** (la décision du
  propriétaire du 24 novembre 2026, « Une phrase retrouvée par tous ne
  s'impose plus, et s'annonce », `docs/architecture/decisions.md`) : le texte
  d'un mot caché qu'il n'a pas trouvé ne part que s'il porte le Divin, s'il a
  trouvé chaque mot, ou s'il l'a choisie (`lue`, `phraseVue` : `legende` et
  `aDevoiler`). `reconstituees` passe par la même vue par profil : la légende
  n'arrive plus dans le navigateur de qui ne l'a pas choisie. Le choix
  (`POST /api/joueur/sphinx/phrase`, sa porte avec la page) et l'annonce touchée
  (`POST /api/joueur/sphinx/annonce`) vivent dans `profile_sphinx`, en lignes
  à part (`lue:<Divin>`, `annonce:<Divin>`, `LIGNES_A_PART_DU_SPHINX` avec
  `vue`) : une ligne de plus qui n'est pas une visite rejoint cette liste, que
  `estUneVisite`, `visiteDuJour` et les comptes du QG lisent — sans elle, elle
  compterait parmi ses premières visites faciles, ou au QG.
- **Les mots des autres s'inscrivent, juste et déjà trouvés** (le premier
  retour de la production, le 24 novembre 2026 : « Je vois nulle part où
  rentrer le mot des autres » ; la décision « Les mots des autres
  s'inscrivent, et l'on sait à qui les demander ») : `Sphinx.inscrire`,
  `POST /api/joueur/sphinx/inscrire`, sa porte avec la page. Un mot juste
  **que personne n'a trouvé est un faux** — la même réponse, la même erreur :
  sinon les petits mots et les nombres se devineraient seuls, leur longueur
  dite par la forme. Cinq erreurs par jour (`ERREURS_D_INSCRIPTION_PAR_JOUR`,
  la ligne à part `inscrits:<jour>`, bornée dans son `UPSERT`) ; à zéro, plus
  rien ne s'inscrit, même juste (429). Appris (`appris:<Divin>:<place>`),
  **jamais un `mot`** : les mots de tous, le Divin du moment, les crédits de
  l'annonce et ceux à qui demander ne lisent que `mot IS NOT NULL` — un mot
  appris y compterait pour trouvé. Il se montre à lui (`phraseVue` `appris`,
  `sesAppris`), compte pour la lire entière, et le Sphinx ne le lui souffle
  plus (`cequIlSait`, dans `decider` et `geste`). La comparaison
  (`motsEgaux`) : lettres et chiffres seuls, sans casse ni accents, l'élision
  permise. Ses tests ne tapent que les mots de la phrase inventée
  (`sphinx-accueil.test.ts`, `phraseInventeeDuSphinx`) : une vraie légende
  dans un test, c'est un mot de plus dans le dépôt.
- **À qui demander, de mémoire** (`quiADesMotsPour`) : les trouveurs de la
  mémoire du Sphinx (`trouveurs`, leurs places — `GROUP_CONCAT(DISTINCT mot)`
  dans `motsDuSphinx`, tenues à chaque mot gagné), sans lui, sans un masqué
  (`masque`, branché par `server.ts` sur `JourStore.estMasque`), les
  suspendus jamais lus ; ses amis d'abord (`CampagneStore.amisDe`, lu de front
  dans `lire` — une lecture qui tombe ne coûte que leur ordre). **Les places
  restent au serveur** : elles comptent ce qui lui manque de chacun
  (`pourToi` — les places d'un trouveur moins ce qu'il lit sur sa phrase,
  `quiLus` : trouvé, appris, ou toute la phrase à qui la connaît), et seuls
  des nombres partent (invariant 21) ; `sphinx-accueil.test.ts` cherche les
  mots cachés et `places` dans la liste. **La page du Sphinx n'en porte
  qu'un aperçu** (`apercuDeQui` : combien, combien pour lui, trois visages —
  `visagesDe`, `pourToiDAbord`, `shared/sphinx.ts`, la même règle à la
  page), ses visages d'un `byIds` pour toutes ses phrases ; **la liste
  entière vient à l'ouverture de la fenêtre** (`GET /api/joueur/sphinx/qui`,
  `Sphinx.quiADesMots`, ses fiches d'un `byIds`, nommés sur toute la liste
  par `nomsAffiches`) — dans la page, elle grossirait avec le nombre
  d'habitués. Une inscription juste rend l'aperçu refait (ce qui lui manque
  a changé), un verdict non ; la liste lue refait la ligne de sa fiche
  (`apercuDe`). L'aperçu a pris un nom neuf : une page d'avant lisait
  `quiADesMots`, une liste, et se serait arrêtée sur un objet. Dans l'album,
  un nom ouvre sa carte par un crochet à lui (`useCarteDeQuiADesMots`) :
  `useCarteDUnProfil` importe `state.ts`, qui lit sa fenêtre au chargement,
  et l'album se rend dans Node (`grille-avatars.test.ts`). **La feuille se
  rend avant la carte** (`AlbumDesAvatars`, `quiOuvert`) : deux voiles fixes
  au même étage, la carte doit venir après pour passer devant.
- **L'annonce d'une phrase retrouvée est une carte de l'administrateur**
  (sorte `phrase` d'`AnnonceDeLAdministrateur`), couchée en bandeau à la place
  d'« À la une » (`AnnonceDeLaPhrase`, `.annonce-phrase`) : en carte, l'accueil
  défilait de 190 px en 360 × 640. Ses crédits viennent de la mémoire du
  Sphinx, lue d'un lot avec les mots de tous (`motsDuSphinx` : les premiers
  instants, les trouveurs, leur prénom et leur visage — `nomsAffiches`,
  invariant 17), ses annonces déjà vues du lot de l'accueil (`achatsDe`,
  `phrasesAnnoncees`) : pas un aller-retour de plus. Les mots de tous pas
  encore lus sur ce serveur, rien ne s'annonce — la ligne des missions,
  partie avec l'accueil, les lit ; l'accueil suivant la dit. Un mot gagné
  tient ces crédits à jour (`trouveurs`, `premiers`, dans `geste`). Le
  descellement du puits s'annonce par la même carte, sa sorte `puits`
  (règle `puits.md`) : il prend la même place, et sa ligne `annoncee` porte
  la clé `puits`, qui n'est celle d'aucun Divin.
- **La phrase retrouvée reste jusqu'à son geste** (le retour du 9 décembre
  2026 : montrée une fois, retenue dès qu'elle paraissait, elle passait
  inaperçue ; la décision « La phrase retrouvée reste sur l'accueil jusqu'à
  ce qu'on la touche ») : le téléphone ne la retient jamais (`seRetientIci`,
  `AccueilDesRoles.tsx`, comme son année), et seuls « La voir » — sous
  `keepalive`, la page part derrière — et sa croix (`onFermer`,
  `.annonce-phrase-fermer`, un second bouton à côté de la ligne, jamais
  dedans) écrivent sa ligne `annoncee`. **Une à la fois, la plus récente
  d'abord** (`annoncesDeLAccueil`) : deux bandeaux qui restent feraient
  défiler l'accueil. Ses étincelles luisent (`.annonce-retrouvee`,
  `affiche-etincelle`, immobiles sous moins de mouvement), et son titre passe
  à la ligne : à côté de la croix, il perdait « retrouvée » dès 360 de large,
  quel que soit le Divin ; l'accueil se resserre alors comme sous l'affiche
  d'une nouveauté (`.accueil:has(.annonce-retrouvee)`) — sans quoi il
  défilait de 6 px en 360 × 640. `rendu-accueil.ts` le mesure (les cas
  `phrase`, `phrase-courte`, qui doivent tenir, la croix touchée comprise).
  Un nom de Divin à article passe par `duNom`, jamais `deNom` (« de Le Lotus
  Sacré »).
- **Les habitués du QG sont ceux que le Sphinx a vus aujourd'hui**, en
  mémoire (`noterLHabitue`) — la ligne des missions juge leurs jours de toute
  façon, sa page fermée pour eux comprise : ils se comptent avant l'ouverture —
  et ceux qu'il a visités, lus dans leurs lignes : compter tous les profils
  d'après leurs jours joués relirait les journaux de tous les modes. Un
  redémarrage oublie les premiers jusqu'à leur accueil suivant.
