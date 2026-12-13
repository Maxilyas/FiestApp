---
paths:
  - "shared/invasion.ts"
  - "server/src/invasion.ts"
  - "server/src/core/invasion.ts"
  - "client/src/views/{Invasion,InvasionApp,TutorielDeLInvasion}.tsx"
  - "client/src/components/{QgInvasion,BandeauDeLInvasion,FigureDeLInvasion,MondeDeLInvasion,ArriveeDesAmnesiens,RevoirLArrivee}.tsx"
  - "client/src/components/{invasion-peinte,monde-de-l-invasion,arrivee-des-amnesiens}.ts"
  - "client/src/components/arrivee.css"
  - "client/src/{regardSurLeMonde,brumeDuMonde,arrivee}.ts"
  - "server/scripts/anime/{croquis-de-l-invasion,monde-de-l-invasion}.ts"
  - "server/test/{invasion,invasion-regles,vue-du-monde,vortex-des-amnesiens}.test.ts"
  - "server/scripts/{rendu-invasion,calibrage-invasion}.ts"
---

# L'Invasion

Tout le serveur ensemble contre les Amnésiens, qui dévorent le savoir du
monde : une carte de vingt-cinq pays autour de la France, puis le
vaisseau-mère, à reprendre en assauts de dix questions, une saison
programmée au QG (`/admin#invasion`). Sur sa page (`/invasion`), une carte
plein écran où l'on se promène, aux profils seulement, qu'une épingle de
l'accueil ouvre. La page produit :
`docs/produit/l-invasion.md` ; la maquette, le plan et les décisions du
propriétaire : `retours/2026-12-06/l-invasion/`.

## Les fichiers

- `shared/invasion.ts` — les règles pures : la carte (`TERRITOIRES`, `ROUTES_DE_LA_CARTE`, les anneaux), un assaut (`ASSAUTS_PAR_JOUR`, le renfort `ASSAUTS_DE_RENFORT`, l'assaut acheté `PRIX_D_UN_ASSAUT`, le quota d'un jour `assautsPermis`, `QUESTIONS_PAR_ASSAUT`, `SEUIL_D_UN_ASSAUT`, `DEGATS` par niveau, `ASSAUT_REUSSI`), les bonus qui ne s'additionnent pas — le plus fort compte : la brèche d'un maître (`BRECHE`), l'appel du Général (`APPEL`, celui qui tient les douze maîtres), l'escouade complète d'un bastion (`ESCOUADE`) — et le tir groupé du jour (`TIR_GROUPE`), la riposte de la nuit (`RIPOSTE`), le vaisseau à vingt territoires (`VAISSEAU_A`), l'emprise de chaque anneau (`EMPRISE_PAR_ANNEAU`, mesurée par `calibrage-invasion.ts`), le butin (`PALIERS_DU_BUTIN`, `CLES_DU_BUTIN`, `NOMS_DU_BUTIN`, `ASSAUTS_POUR_AVOIR_AIDE`) ; et le pli (`etatDeLaSaison`), qui refait toute la saison de ses assauts et de ses appels
- `server/src/core/invasion.ts` — `InvasionStore` : les saisons (programmer, « Commencer maintenant », arrêter), la carte gardée tant que le journal ne bouge pas, les assauts (des séries de la campagne au mode `invasion`), les appels, la chronique et les héros, la plaque d'une saison close, la distribution du butin ; `server/src/invasion.ts`, ses routes
- `client/src/views/InvasionApp.tsx` · `Invasion.tsx` — sa page (`PageDeLInvasion`) posée sur la carte plein écran (`CarteEnGrand`) : sa tête (`TeteDeLaCarte`), le tableau de bord du bas (`TableauDeBord`), la fiche d'un territoire touché (`FicheDuTerritoire`, son tableau d'honneur), les feuilles — les fronts (`LesFronts`), la chronique, les héros, la saison (`LaSaison` : le butin, la plaque) —, puis l'assaut, sa fin, l'appel ; `client/src/components/QgInvasion.tsx`, le QG
- `client/src/components/MondeDeLInvasion.tsx` · `client/src/regardSurLeMonde.ts` · `client/src/brumeDuMonde.ts` — la carte plein écran (le 10 décembre 2026) : le monde sous une transformation, les gestes, les repères à taille constante, le brouillard et la lumière ; le regard (pur : borner, zoomer autour d'un point, cadrer, l'envol, l'élan) ; le flou et la composition des deux calques (purs)
- `server/scripts/anime/monde-de-l-invasion.ts` · `client/src/components/monde-de-l-invasion.ts` — le monde aux vrais contours, que le script écrit : Natural Earth projeté autour de la France (`projeter`), les pays de chaque territoire (`PAYS`), ses ancres ; et le croquis que `decors.ts` peint (`croquisDuMonde`)
- `client/src/views/TutorielDeLInvasion.tsx` — le tutoriel en six images, plein écran, une phrase chacune, animé en CSS seul (`.inv-tuto`, `.tuto-*`) ; `client/src/components/BandeauDeLInvasion.tsx`, l'annonce et l'épingle de l'accueil (`EpingleDeLInvasion`)
- `client/src/components/ArriveeDesAmnesiens.tsx` · `arrivee-des-amnesiens.ts` · `arrivee.css` · `client/src/arrivee.ts` · `components/RevoirLArrivee.tsx` — l'arrivée des Amnésiens (le 12 décembre 2026, la maquette validée : `retours/2026-12-12/l-arrivee-des-amnesiens/`, ce qu'elle est devenue dans l'application : `dans-l-application/`) : sa trame, une fonction pure du temps (`poser`) ; le composant qui l'applique image par image ; sa feuille ; ce que l'accueil en sait sans la charger (`arriveeAJouer`, `lArrivee`) ; son rond sur la carte, qui la rejoue
- `client/src/components/FigureDeLInvasion.tsx` · `invasion-peinte.ts` · `server/scripts/anime/croquis-de-l-invasion.ts` — les figures de l'ennemi (l'Amnésien, le Colosse d'un bastion, le vaisseau-mère), le monde de nuit de la carte plein écran (`monde`) et la carte d'avant, que le tutoriel garde, peints ; `invasion-peinte.ts` est écrit par `decors.ts --livrer`, chaque carte se peint sur son croquis

## Les pièges

- **La saison est une dérivation des journaux** (invariant 14) : rien
  n'est écrit de la carte, tout se replie des assauts de la saison
  (`assautsDeLaSaison`, du journal des réponses de la campagne en mémoire)
  et de ses appels, triés par l'instant de chaque réponse, puis par
  l'identifiant de l'assaut, puis par son rang. **Deux réponses au même
  instant se départagent par un identifiant tiré au hasard** : une épreuve
  ou un rendu qui fige son horloge voit le dernier coup sur un territoire
  aller à l'un puis à l'autre — leur horloge avance d'une milliseconde à
  chaque lecture (`horlogeDuJour: () => ++horloge.t`).
- **L'emprise d'une saison s'écrit entière à sa programmation**, chaque
  anneau compris : gardée par écart au code, un calibrage de
  `EMPRISE_PAR_ANNEAU` aurait changé une saison déjà en cours.
- **Trois assauts, le renfort, puis l'achat** (le propriétaire, le
  12 décembre 2026 : « Le renfort c'est bien, et aussi de pouvoir acheter un
  assaut avec des confettis, mais ça doit coûter cher genre 200 confettis.
  Ça permettra aux gens forts, si à la fin il manque, ils peuvent épuiser
  leur réserve pour ça. » — la conception :
  `retours/2026-12-12/renforts-et-batailles.md`, A1 et A3 ; « sans cumul ni
  achat » jusque-là). Le quota d'un jour (`assautsPermis`) : trois, un de
  plus si le tampon de ses trois missions est posé **ce jour de Paris-là**
  (`ProfileStore.assautsDuJourDe` : la ligne `RANG_DES_TROIS` de
  `profile_missions`, `faite_le` posé, et les achats depuis minuit, d'un
  aller-retour), plus ceux achetés ce jour-là — un renfort gagné après un
  achat reste dû. **Le quota n'est pas dans le pli** : il se juge au départ,
  sous le verrou de la campagne (`commencerUnAssaut`, `parJour`) ; le
  changer ne rejoue rien. **Le tampon ne s'écrit qu'à une lecture des
  missions** : la carte les relit à son ouverture (`relireLesMissions`) et se
  relit si le renfort vient d'arriver — sinon « j'ai fini mes missions, où
  est mon renfort ? ». **L'achat et l'assaut s'écrivent d'un même lot** :
  sous le verrou des achats (`ProfileStore.acheterUnAssaut`, `unAchatALaFois`
  : le solde relu, puis le quota relu — un achat parti juste avant compte
  déjà), la ligne de `profile_assauts` passe à `commencerUnAssaut`
  (`DemandeDAssaut.achat`), qui l'écrit avec la série ; ce que la campagne
  refuse — un assaut gratuit qui reste (« Il te reste un assaut du jour »),
  un autre en route —, ou une reprise, n'écrit rien : jamais un achat sans
  son assaut, ni l'inverse (`invasion.test.ts` fait tomber l'écriture de
  l'assaut par un déclencheur, et lance deux achats de front). Hors saison
  ouverte, rien ne s'achète. Un achat de plus du même genre touche ce que
  `themes.md` dit d'un achat (la table, `achatsDe`, `boutiqueEtDons`,
  `unAchatALaFois`, `supprimer`), et aussi `economieDepuis`,
  `partsDesSoldes`, `activiteDepuis`, `activiteEntre`, `DEPENSES_DE_CONFETTIS`
  et l'année (`TABLES_DES_ACHATS`, `nomDUnAchat`). **Un assaut acheté pèse
  aux héros comme un autre** — la conception le notait (A3) : un vétéran
  peut s'y offrir le Bélier ; le propriétaire l'assume. Ni le calibrage ni
  l'emprise d'office ne comptent les achats (`calibrage-invasion.ts
  --renfort` mesure le renfort seul) : le QG règle le vaisseau sur ce qui
  arrive. L'emprise d'office a été relevée de 10 % pour le renfort.
- **L'écran ne montre que ce qu'il a** : les pions du jour (`PionsDuJour`)
  — trois, le renfort en losange d'or une fois gagné, jamais une case grise
  pour un renfort pas encore gagné (invariant 8), les achetés en « +2 » à la
  suite ; ses trois faits sans tampon, la ligne dit « Renfort aux
  missions » et mène à `/#missions` ; le renfort pris, « Faits · à minuit »
  — « Assauts faits · à minuit » passait sur deux lignes à côté du losange
  et des achetés (`mesurerLaLigneDesAssauts`). **Le geste de la fiche
  devient l'achat**, sans ligne de plus — une phrase sous le bouton la
  portait à 406 px : elle reste à 380 en 360 × 640 (`mesurerLaFiche`, sa
  hauteur bornée, mesure l'achat, sa confirmation et le solde court) :
  « Un assaut de plus · 🎊 200 », puis « Annuler » et « Confirmer · 🎊 200 »
  côte à côte (`.inv-achat`) — deux touchers, comme à la boutique ; sans le
  solde, le bouton éteint dit « Il te manque 45 confettis » — la vue porte
  `solde` seulement quand plus rien ne reste à lancer sans payer
  (`VueDeLInvasion.assautsDuJour`). Le point d'or de l'accueil compte le
  renfort que la carte a lu (`quotasLus`), jamais un achat possible.
- **La bonne réponse ne part qu'avec la révélation** (invariant 1) : la
  question d'un assaut n'a pas de `bonne`. Un assaut sans une bonne réponse
  n'a pas de détail à sa fin (`parAssaut` ne le connaît pas) : la page le
  tait.
- **Le butin est une voie rangée, jamais un trophée** : `invasion:terre`,
  `invasion:signal`, `invasion:transfuge`, `invasion:memoire`, sous
  `#invasion:<saison>` (`rangementDeLInvasion`), le préfixe `invasion:` dans
  `PREFIXES_DES_VOIES_RANGEES`. Il se range chez qui a mené cinq assauts dans
  la saison, à chaque palier atteint (`InvasionStore.distribuer`) — à la
  lecture de la carte, à la fin d'un assaut, à la plaque —, en fond, un tour
  à la fois, une fois (`donnes`, puis `ON CONFLICT DO NOTHING` en base) ;
  jamais repris (invariant 22). Le Transfuge se donne en plus
  (`offrirUnCompagnon`) : une ligne `invasion:transfuge` rangée avant que le
  compagnon n'existe ne l'amènerait plus — cela n'a pu arriver qu'en essai.
- **Les quatre objets se taisent à qui ne les a pas** (« Je ne veux pas
  rajouter de drapeaux ou choses comme ça dans la collection », le
  propriétaire) : le fond (`Fond.invasion`, `fondsMontres`), le thème
  (`Theme.invasion`, `themesMontres`), le compagnon (`Compagnon.invasion`,
  `compagnonMontre`, hors de `COMPAGNONS_DE_LA_BOUTIQUE`), l'avatar
  (`Legendaire.invasion`, secret, hors de `PRIX_DES_GRANDS_PRIX`). Chacun de
  leurs refus dit qu'il « n'existe pas », jamais sa règle ; leur lieu, à qui
  les a, est « Dans l'Invasion » (`'invasion'`, `shared/album.ts`,
  `shared/style.ts`). Leurs clés s'écrivent aussi dans leur catalogue
  (`CLE_DE_LA_TERRE`, `CLE_DU_SIGNAL`, `CLE_DE_LA_MEMOIRE`) — ces modules
  partent dans chaque page, `shared/invasion.ts` porte toute la carte — et
  `invasion-regles.test.ts` les compare. Les paliers s'y disent en toutes
  lettres (« sept », « treize », « dix-neuf territoires repris ») : un
  calibrage qui les bouge réécrit ces phrases, l'épreuve des paliers le
  rappelle.
- **L'Invasion ne se montre que dans ses jours** (`saisonEnVue`,
  `JOURS_APRES_LA_SAISON` : de la première minute de sa saison à trois jours
  après sa fin ; le choix du propriétaire du 6 décembre 2026 — une surprise,
  « un évènement en saison qui revient quand je le lance »). Une saison
  programmée ne se dit à personne : `VueDeLInvasion.saison` est null avant,
  `ProfilDAccueil.invasion` absent (`InvasionStore.enVuePour`). Close, elle
  se montre trois jours, la carte figée à sa fin (`etatDe` s'arrête à
  `fin`), et ses gestes disent « La saison est finie », jamais « pas
  commencé » (`refusHorsSaison`). Hors de ses jours, `/invasion` dit « Hors
  saison » et ramène à l'accueil (`HorsDeSesJours`), la chronique et les
  héros répondent 404. `rendu-invasion.ts` sort en erreur si l'épingle paraît
  la veille ou passé trois jours.
- **Sa page vit à part, pas dans les sentiers** (le choix du propriétaire du
  7 décembre 2026 : « Ce que je ne veux pas c'est surcharger l'accueil »).
  Elle a vécu un jour en second volet des sentiers, sous une barre de volets
  retenue sur le téléphone ; `/campagne#invasion` mène à `/invasion` avant
  tout rendu (`main.tsx`, `ANCIENNE_ADRESSE_DE_L_INVASION`), et la page des
  sentiers ne lit plus rien de l'Invasion. Elle se ferme avec la campagne
  (`pageDeLAdresse`, `'invasion'` → `'campagne'`). La chronique et les
  héros ont leur adresse (`#chronique`, `#heros`, `ADRESSES_DES_VOLETS`), et
  ce qu'on ouvre sur la carte — une fiche, une feuille, l'appel — pousse une
  seule entrée d'historique (`empiler`), que le geste retour referme.
- **L'épingle de l'accueil ne lui prend pas une ligne** (`EpingleDeLInvasion`,
  à droite du titre « Seul », `AccueilDesRoles.epingleSeul`) : 44 × 44, son
  haut remonte de l'écart de la section (`--accueil-ecart`), et le titre
  « Seul » prend juste la hauteur qui reste ; avec l'annonce en plus,
  l'accueil resserre ses écarts (le bloc de l'épingle, `styles.css`).
  `rendu-invasion.ts` la mesure en 360 × 640, 360 × 740, 390 × 844 et
  412 × 915, avec et sans l'annonce : il sort en erreur si elle couvre un
  bouton ou si l'accueil défile.
- **L'accueil lit l'Invasion de mémoire, son point d'or compris**
  (`enVuePour`, synchrone) : l'accueil se lit d'un lot par magasin (règle
  `profil.md`). Le point se tire du journal en mémoire (`pointDeMemoire` :
  un assaut laissé en route, ou moins de `assautsPermis` commencés
  aujourd'hui — le renfort compté s'il a été lu par une carte ce jour-là) ; tant qu'aucune carte n'a lu le journal depuis le démarrage,
  il s'allume — la page dira le reste. Son annonce (`BandeauDeLInvasion`)
  prend la place de l'affiche d'une nouveauté — le Grand Prix passe devant
  —, tant que la saison tourne et qu'il n'a pas vu le tutoriel.
- **Qui a aidé se nomme, à son rang partagé** (le propriétaire, le
  7 décembre 2026 : « mettre en valeur justement les actions des gens qui
  aident à l'effort de guerre ») : le pli compte la part de chacun
  (`PartDUnResistant`, `reprisSur`) et la chronique (`evenements`) ; le
  tableau d'honneur d'un territoire, les héros et la plaque passent par
  `tableauDHonneur`, donc `classer` (invariant 15), l'emprise lue à l'unité
  (`repriseMontree` : jamais 0 pour qui en a repris). Les ex æquo se rangent
  sur le **nom affiché**, qu'on ne connaît qu'une fois les profils lus : on
  lit tous ceux qui atteignent la valeur du dernier montré, jamais les N
  premiers par identifiant. Un masqué (`JourStore.estMasque`) n'y prend la
  place de personne et se dit « Un résistant » 👤 aux autres, jamais à
  lui-même (`masquePour`) ; les homonymes se marquent dans l'ordre d'arrivée
  de la saison (`etat.parts.keys()`), la même marque sur toute la page
  (`resistantsDe`, gardés dix minutes). Rien n'y rapporte rien : ni trophée,
  ni objet de collection (invariant 8). **La plaque nomme ses héros à la
  lecture**, du pli figé à la fin (`plaqueVue`, `vaisseauDeLaSaison`) : la
  plaque écrite en base ne garde que jusqu'où le front est allé — le QG la
  lit —, et une saison close avant les héros les a aussi.
- **Les héros sont un classement comme les autres** (le 10 décembre 2026 :
  « si par exemple il y a 20 personnes ») : le podium peint des trois
  premiers (`surLePodium`, `PodiumDuClassement`), chacun dans son écrin —
  la plaque d'un résistant vient avec lui (`ResistantVu.plaque`,
  `ProfileStore.plaqueDe`, lue par `resistants` dans `server.ts`) —, et
  `plaques.test.ts` les compte. La liste n'en reçoit que dix : ce qu'elle
  tait se compte au serveur (`combien`), et la place du dixième entière
  (`derniers`, `aLaPlaceDuDernier`) — au Fidèle, au début d'une saison,
  vingt à un jour, la ligne des ex æquo (`ExAequoDesHeros`, dès quatre)
  disait « et 6 autres » sous dix reçus, puis « Et 12 autres y ont aidé ».
  Sa propre ligne rejoint la foule de sa place plutôt que de se poser seule
  dessous (`toi`). `rendu-invasion.ts` les photographie à une vingtaine, son
  podium départagé par un assaut d'Hugo : à deux pour la troisième place, la
  scène s'effaçait.
- **Le tutoriel vu se retient par saison, au serveur** (`invasion_tutoriels`,
  `voirLeTutoriel`, `POST /api/campagne/invasion/tutoriel`) : il s'ouvre de
  lui-même à la première visite d'une saison ouverte, sur aucun autre
  appareil ensuite, et efface l'annonce ; une saison qui revient se raconte de
  nouveau. Ses scènes posent chaque figure à son état final et l'animent depuis
  l'état d'avant (`backwards`) : sous « moins de mouvement », chacune est sa
  dernière image. Le cadre d'une scène a la proportion de la carte (358 × 300)
  — ses figures se posent aux places de `TERRITOIRES`. Un voile plein, modal,
  qui retire le décor du thème (`.inv-tuto-voile`, règle `css.md`).
- **L'arrivée des Amnésiens se joue une fois par saison et par profil,
  retenue au serveur dès qu'elle commence** (`invasion_arrivees`,
  `voirLArrivee`, `POST /api/campagne/invasion/arrivee`,
  `InvasionEnVue.arriveeVue`) — pas à sa fin : une page qui plante en route
  ne la rejoue pas en boucle ; pas sur le téléphone : elle ne rejoue sur aucun
  autre appareil. Rien ne se retient hors de la saison ouverte. L'accueil la
  décide **une fois par page**, ses missions lues (elles disent si le Sphinx
  passe), puis la tient (`arriveeAJouer`, l'état `arrivee` de `ProfilApp`) :
  une annonce de l'administrateur se retient vue dans un effet juste après sa
  première image, et une décision relue l'aurait fait partir par-dessus elle.
  Jamais par-dessus une soirée, le Sphinx, la fête d'un Grand Prix, une
  annonce pas lue ou une fenêtre ouverte : elle attend l'accueil suivant.
  Sans l'épingle (la campagne fermée), rien à aspirer, rien ne joue ; sans ses
  poses (`INVASION_PEINTE.arrivee`), non plus. Son code, sa feuille et ses
  images ne partent que si elle joue (`lArrivee`, `vortex-des-amnesiens.test.ts`
  relit le chemin des imports) : 23 Ko de script (8 compressés), 8 Ko de
  feuille, ses dix poses et le monde peint, décodés avant la première image
  (six secondes au plus). Ce qui reste sur l'accueil — la décision — pèse
  0,7 Ko de plus au morceau de `ProfilApp` (0,3 compressé) ; mesuré le
  12 décembre 2026 (`npm run mesure --pages=accueil`, 4G, cinq essais, en
  séries entrelacées avec le client d'avant, `--client`) : l'écran utile à
  1 155–1 174 ms contre 1 134–1 175 à froid, 564–565 contre 599–615 à chaud,
  les mêmes requêtes — rien de mesurable.
- **L'arrivée est une fonction pure du temps, appliquée à la main** — comme
  les repères de la carte, jamais par React : `poser(t, blocs)` rend l'état de
  chaque pièce, le composant le pose à chaque image. Le repère est celui de la
  maquette (360 × 640), mis à l'échelle de l'écran (`--k`, la plus petite des
  deux échelles) et **posé en bas** de sa colonne : les figures ont les pieds
  au sol en 412 × 915 ; la jauge, le lieu et « Passer » restent en haut, à
  leur taille. Sur un grand écran, une colonne de 430 px au plus, centrée
  (`--w`). Les rendus la figent à l'instant voulu par `window.__arrivee`,
  posé seulement sous un navigateur piloté (`navigator.webdriver`).
- **C'est le vrai accueil qui est aspiré, pas une capture** (« comme si même
  l'application du savoir se faisait absorber », le propriétaire) : ses
  blocs — sa tête, l'annonce, « À la une », les missions, chaque titre de
  section, chaque ligne des cartes, le menu — se lisent dans la page
  (`blocsDeLaPage` : les cadres `.jouer-carte`, `.jouer-paire` se parcourent,
  leurs lignes partent seules) et se mesurent au début du vortex, l'accueil
  reposé, par rapport à l'épingle. Leur brouillage est le même que celui des
  bandes de la maquette, bloc par bloc. **Une ligne qui part emporte son
  morceau de la carte** : le fond de la carte passe sur elle, et le cadre se
  tait (sans quoi une carte vide restait derrière les lignes envolées).
  **Tout ce qu'elle pose sur l'accueil, elle le rend** : chaque propriété
  empruntée (`emprunter`, `rendre`) — transformée, son opacité, son filtre,
  sa transition coupée, le fond prêté — retrouve sa valeur, ou s'en va si
  elle n'y était pas, à « Passer », à Échap, à la fin comme au démontage :
  aucun calque ne reste. Le débordement de côté est coupé le temps de
  l'animation (`overflow-x: clip` sur `.accueil`, rendu aussi) : un bloc qui
  saute de 23 px ou tourne en partant élargissait la page (règle `css.md`) ;
  le menu, fixe, ne compte pas. L'épingle qui avale n'est pas déplacée : la
  même pièce (`.inv-epingle-rond`) est posée sur elle dans le voile, et
  c'est elle qui grossit. `rendu-invasion.ts` sort en erreur si la page
  déborde à un instant, ou si « Passer » laisse un style sur l'accueil.
- **Rejouée depuis la carte** (`RevoirLArrivee`, un rond à côté de « Revoir
  le tuto »), elle aspire la tête et le tableau de bord de la carte vers la
  place de l'épingle de la maquette, et « Défendre la Terre » rend la carte ;
  rien ne se retient. Elle est portée au corps de la page (`createPortal`),
  et le profil léger se lit au toucher, pour le halo. **Avec un compagnon, la
  tête de la carte a quatre pièces dans 300 px** (la niche en prend 60) :
  son titre passe de 169 à 132 px, et « Saison en cours · jour 2 sur 16 »
  sur deux lignes — rien sous la niche (`rendu-invasion.ts` le mesure et
  sort en erreur sinon). Une pièce de plus dans cette tête ne tiendrait pas.
- **Ce qu'elle a changé à la maquette**
  (`retours/2026-12-12/l-arrivee-des-amnesiens/dans-l-application/README.md`) :
  « Passer » se touche sur 44 px (36 sur la maquette) et revient avec le
  bouton de la fin — sans lui, qui ne veut pas défendre la Terre tout de
  suite n'avait qu'Échap ; la carte qui s'ouvre est le monde peint cadré sur
  la France, sa lumière dessus, pas la capture de la page de l'Invasion, et
  le voile de la chute en est plus léger ; son avatar est celui qu'il porte
  (`Avatar`, sa finition et son Éclat), pas le 🦊 de Léa ; sous « moins de
  mouvement », une seule image (`ArriveeFixe`) : le chef, trois répliques
  mot pour mot — « Nous allons voler tout votre… », « Savoir, chef. »,
  « Voilà ! Tout votre SAVOIR ! » —, le halo, la chute, le bouton.
- **Les fronts ont trois places** (le 13 décembre 2026, avant la première
  saison) : **le pays**, toujours, en premier ; **le thème natif**, seulement
  quand le lien se comprend en une seconde (« j'aimerais que les thèmes soient
  bien en rapport avec le pays », le propriétaire — la révision de la veille
  gardait la santé aux Pays-Bas, Lost en Asie du Sud-Est) ; **le front de la
  saison**, le dernier (« Comme c'est un event de Noël, j'aimerais avoir tous
  les thèmes de Noël » : les douze de Noël et de l'hiver y sont). Deux ou
  trois fronts, donc (`t(cle, …, natif | null, deLaSaison, …)`) — une saison
  d'été ne changerait que la troisième place ; le vaisseau-mère garde ses
  trois fronts de l'espace, sans pays. **Un thème sert plusieurs
  territoires** (la danse en Autriche et en Russie, Noël sur quatre) : « un
  thème ne sert qu'une fois » est tombé par décision de produit. Ce qui borne
  la carte : chaque front est une clé de `SUJETS`, pas deux fois le même sur
  un territoire, et **la réserve d'un front partagé tient le mélange de
  chacun de ses territoires, deux fois chacun** — la somme, marche par
  marche, de 2 × le mélange de l'anneau de chaque territoire où il sert
  (`invasion-regles.test.ts`). Un univers sans expertes (Friends) ne tient
  pas un anneau 4 ; `noel-monde` sur quatre territoires (le Japon et
  l'Australie en plus) n'en tenait que 26 difficiles pour 36 : ils sont sur
  `noel` jusqu'à ce que la base en ait assez. Un front change sans rien rejouer tant que la saison n'a pas commencé ; en cours de
  saison, les assauts menés sur l'ancien front le citent encore.
- **La carte plein écran : on est dans la carte** (le propriétaire, le
  10 décembre 2026 : « lorsque l'on clique sur l'invasion on soit vraiment
  dans la carte, et que l'on bouge pour voir les pays », puis, parmi les
  propositions : carte plein écran, vrais contours resserrés, brouillard qui
  cache l'inconnu, lumière qui gagne animée, une fiche qui monte du bas, un
  fond peint sous des contours du code). Ce qui la tient :
  **une projection cylindrique, pas azimutale** — une azimutale centrée sur
  Paris aurait mis le Japon au-dessus de la Chine — : Miller, puis les
  distances à la France resserrées en puissance (`resserrer`, `P`, `R0` :
  essayé à 0,6 et 0,7, l'Europe y était petite). L'Alaska, les outre-mer et
  Svalbard n'y sont pas ; l'Extrême-Orient russe passe le 180e à droite
  (déroulé pour la Russie seule : déroulé partout, l'Alaska traversait le
  monde). **Un arc fermé se coupe avant Douglas-Peucker** : simplifié
  d'un bout à l'autre, il tombait entier (le Japon et l'Australie avaient
  disparu). **Les ancres** sont le point le plus loin des côtes, sauf celles
  qu'on choisit (`PAYS_DE_L_ANCRE`, `ANCRE_EN_DEGRES`) : la Russie au pôle
  tombait en Sibérie, et le cadrage d'ouverture ne tenait plus l'Europe et
  elle ensemble. **Le monde se pose sous une seule transformation**
  (`transformationDuMonde`), son calque gardé le temps d'un geste seulement
  (`.en-mouvement`) : gardé, il resterait flou au zoom. **Le brouillard et la
  lumière sont deux petites images** (`FINESSE`, un pixel pour huit unités),
  floutées en JavaScript — le `filter` des canvas manque à Safari — et
  étirées : un calque du monde à la définition de l'écran pèserait des
  dizaines de mégaoctets au plus près (règle `css.md`). **Les repères sont
  posés à la main à chaque image** (`poser`), jamais par React, et se serrent
  par priorité quand ils se couvrent (`prioriteDuRepere`, `.serre`) — la
  largeur de leur nom lue une fois par rendu, jamais en plein glissé. **La
  carte capture le doigt** : un repère ne reçoit pas le clic, la carte trouve
  ce qu'il y a dessous (`toucher`, `elementsFromPoint`, puis
  `isPointInPath`) ; un repère n'ouvre au clic que du clavier
  (`detail === 0`) ; et ses propres boutons — zoomer, « Revenir au front » —
  sont hors du geste, sinon la capture leur prenait le clic. **Elle vole au
  territoire une fois sa fiche posée** (`CarteEnGrand`, l'effet sur `choisi`
  et `marges.bas`) : avant, elle ne savait pas ce que la fiche couvrirait.
  **La fiche d'un front tient sans défiler** (le propriétaire, le soir même :
  « les fronts et lancer l'assaut tienne sans avoir besoin de Scroll […] un
  petit bouton "i" […] les gens ne lisent pas ») : la figure et le nom,
  l'emprise en une barre, des pastilles (`PastillesDuTerritoire`), les trois
  fronts à l'icône de leur sujet (`iconeDuFront`) et le bouton — 380 px en
  360 × 640, 196 de carte au-dessus ; tout le texte derrière le « i »
  (`InfosDuTerritoire`), qu'une pastille touchée ouvre aussi. Une ligne de
  plus à l'œil la ferait défiler : elle va derrière le « i ». Son bouton collé
  y prend `bottom: 0` — à 12 px, Chromium le comptait depuis le haut de la
  marge intérieure, et il mordait sur le troisième front.
  **L'ouverture cadre la France et les fronts les plus proches** jusqu'à
  l'échelle d'ouverture (`ECHELLE_D_OUVERTURE`), ce qui a été libéré depuis
  sa visite compris (`regardDuFront(true)`) : c'est là que l'avancée se
  rejoue. Le coin haut droit reste à la niche (`.inv-hud-tete`). La liste des
  fronts (`LesFronts`) reste le chemin du clavier et du lecteur d'écran.
  `rendu-invasion.ts` sort en erreur si la carte défile ou déborde, ou si la
  fiche d'un front défile (`mesurerLaFiche` : une brèche, le plus long nom de
  front, un bastion et son escouade, l'appel et le tir groupé), et dit
  quels repères la tête ou le bas couvrent ; `vue-du-monde.test.ts` garde
  le monde, le regard et le brouillard — un nom choisi pour son rang, le
  dernier de la suite : `invasion-carte` décalait d'une tranche tous les
  fichiers d'après, et la mise et la tablée tombaient avec deux calibrages
  du Cabinet (règle `tests.md`).
- **Chaque carte se peint sur son croquis, jamais d'après des mots.** Le
  monde de la carte plein écran, sur le croquis de ses vrais contours
  (`croquisDuMonde`, l'image `invasion-monde`, 3:2, 4K) : ses côtes doivent
  tomber sous les traits que la page redessine — qu'on vérifie en les
  superposant. Le monde redessiné (`monde-de-l-invasion.ts` relancé) le
  redemande : `decors.ts --repeindre=invasion-monde`. La carte d'avant, que
  le tutoriel garde, n'est pas un planisphère : ses terres sont tracées
  autour des points de `TERRITOIRES` (`croquis-de-l-invasion.ts`, `TERRES`) ;
  un territoire déplacé là redemande sa peinture
  (`--repeindre=invasion-carte`). La carte et ses figures sont un objet peint
  qu'aucun thème ne repeint (le bloc « La carte plein écran » de
  `styles.css`).
- **La préproduction essaie une saison à l'instant** : « Commencer
  maintenant » au QG la fait partir aujourd'hui, « Arrêter » la clôt sur
  l'heure (sa plaque, son butin). Une saison de la production se programme
  au plus tôt pour le lendemain.
- **Ses peintures** passent par leurs chaînes (skill `peindre`) : la
  Mémoire du monde par `legendaires.ts`, la Terre rallumée, la marche du
  Signal, les figures et les deux cartes par `decors.ts` (son groupe
  `invasion` : `invasion-monde`, 0,25 $, le 10 décembre 2026), le Transfuge par
  `compagnons.ts transfuge --style=lumineux` — sa métamorphose de l'Éclat,
  le transfuge-nébuleuse, par `--eclat=nebuleuse`, son cristal et son
  éclipse essayés et gardés de côté (`ecartee`) — ; leurs originaux, gardés sous
  `retours/2026-12-06/l-invasion/peintures/`, se recopient dans `export/`
  avant de rien repeindre.
- `server/scripts/rendu-invasion.ts` photographie chaque écran, le QG
  compris ; `calibrage-invasion.ts` joue des saisons de joueurs inventés
  (`--joueurs`, `--jours`, `--emprise`, `--chercher`, `--renfort` — la part
  de ceux qui mènent leurs trois qui gagnent leur renfort ; sans l'option, la
  saison se rejoue au tirage près d'avant) : avec dix joueurs par jour et la
  moitié des assidus à leur renfort, le vaisseau tombe une saison sur quatre
  (25 % ; 3 % sans aucun renfort, 43 % pour tous — le 12 décembre 2026).
