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

- `shared/invasion.ts` — les règles pures : la carte (`TERRITOIRES`, `ROUTES_DE_LA_CARTE`, les anneaux), un assaut (`ASSAUTS_PAR_JOUR`, le renfort `ASSAUTS_DE_RENFORT`, l'assaut acheté `PRIX_D_UN_ASSAUT`, le quota d'un jour `assautsPermis`, `QUESTIONS_PAR_ASSAUT`, `SEUIL_D_UN_ASSAUT`, `DEGATS` par niveau, `ASSAUT_REUSSI`), les bonus qui ne s'additionnent pas — le plus fort compte : la brèche d'un assaut réussi (`BRECHE`, `CHANCE_DE_BRECHE`), la bataille du jour gagnée (`BATAILLE`), l'escouade complète d'un bastion (`ESCOUADE`) — et le tir groupé du jour (`TIR_GROUPE`), la riposte de la nuit (`RIPOSTE`), le vaisseau à vingt territoires (`VAISSEAU_A`), l'emprise de chaque anneau (`EMPRISE_PAR_ANNEAU`, mesurée par `calibrage-invasion.ts`), la bataille du jour et sa charge (`OBJECTIF_PAR_TETE`, `TETES_D_UNE_BATAILLE`, `RESISTANTS_D_UNE_BATAILLE`, `ECHELLE_DE_LA_CHARGE`, `QUESTIONS_D_UNE_CHARGE`, `VIES_D_UNE_CHARGE`, `etatDeLaCharge`, `RESERVE_D_UNE_BATAILLE`, `tientUneBataille`, `issueDuVote`), le butin (`PALIERS_DU_BUTIN`, `CLES_DU_BUTIN`, `NOMS_DU_BUTIN`, `ASSAUTS_POUR_AVOIR_AIDE`) ; et le pli (`etatDeLaSaison`), qui refait toute la saison de ses assauts et de ses batailles figées — le lieu de chacune, sa jauge, son issue
- `server/src/core/invasion.ts` — `InvasionStore` : les saisons (programmer, « Commencer maintenant », arrêter), la carte gardée tant que le journal ne bouge pas, les assauts (des séries de la campagne au mode `invasion`), la charge (`commencerLaCharge`, sa partie dans `CampagneStore.commencerUneCharge`), les voix et les batailles figées (`voter`, `batailleDeDemain`, `figerLesBatailles`, l'ouverture à la programmation), la chronique et les héros, la plaque d'une saison close, la distribution du butin ; `server/src/invasion.ts`, ses routes
- `client/src/views/InvasionApp.tsx` · `Invasion.tsx` — sa page (`PageDeLInvasion`) posée sur la carte plein écran (`CarteEnGrand`) : sa tête (`TeteDeLaCarte`), le tableau de bord du bas (`TableauDeBord`), la fiche d'un territoire touché (`FicheDuTerritoire`, son tableau d'honneur), les feuilles — les fronts (`LesFronts`), la chronique, les héros, la saison (`LaSaison` : le butin, la plaque), la bataille de demain (`FeuilleDeLaBataille`, qui cède la place à la feuille du choix, `FeuilleDuChoix` `seulementLesSujets`) —, la ligne de la bataille du tableau de bord (`LigneDeLaBataille`), puis l'assaut, sa fin ; `client/src/components/QgInvasion.tsx`, le QG ; `server/test/pliDAvantLesBatailles.ts`, le pli d'avant les batailles, gardé mot pour mot pour l'épreuve qui les compare
- `client/src/components/MondeDeLInvasion.tsx` · `client/src/regardSurLeMonde.ts` · `client/src/brumeDuMonde.ts` — la carte plein écran (le 10 décembre 2026) : le monde sous une transformation, les gestes, les repères à taille constante, le brouillard et la lumière ; le regard (pur : borner, zoomer autour d'un point, cadrer, l'envol, l'élan) ; le flou et la composition des deux calques (purs)
- `server/scripts/anime/monde-de-l-invasion.ts` · `client/src/components/monde-de-l-invasion.ts` — le monde aux vrais contours, que le script écrit : Natural Earth projeté autour de la France (`projeter`), les pays de chaque territoire (`PAYS`), ses ancres ; et le croquis que `decors.ts` peint (`croquisDuMonde`)
- `client/src/views/TutorielDeLInvasion.tsx` — le tutoriel en six images, plein écran, une phrase chacune, animé en CSS seul (`.inv-tuto`, `.tuto-*`) ; `client/src/components/BandeauDeLInvasion.tsx`, l'annonce et l'épingle de l'accueil (`EpingleDeLInvasion`)
- `client/src/components/ArriveeDesAmnesiens.tsx` · `arrivee-des-amnesiens.ts` · `arrivee.css` · `client/src/arrivee.ts` · `components/RevoirLArrivee.tsx` — l'arrivée des Amnésiens (le 12 décembre 2026, la maquette validée : `retours/2026-12-12/l-arrivee-des-amnesiens/`, ce qu'elle est devenue dans l'application : `dans-l-application/`) : sa trame, une fonction pure du temps (`poser`) ; le composant qui l'applique image par image ; sa feuille ; ce que l'accueil en sait sans la charger (`arriveeAJouer`, `lArrivee`) ; son rond sur la carte, qui la rejoue
- `client/src/components/FigureDeLInvasion.tsx` · `invasion-peinte.ts` · `server/scripts/anime/croquis-de-l-invasion.ts` — les figures de l'ennemi (l'Amnésien, le Colosse d'un bastion, le vaisseau-mère), le monde de nuit de la carte plein écran (`monde`) et la carte d'avant, que le tutoriel garde, peints ; `invasion-peinte.ts` est écrit par `decors.ts --livrer`, chaque carte se peint sur son croquis

## Les pièges

- **La saison est une dérivation des journaux** (invariant 14) : rien
  n'est écrit de la carte, tout se replie des assauts de la saison
  (`assautsDeLaSaison`, du journal des réponses de la campagne en mémoire)
  et de ses batailles figées, triés par l'instant de chaque réponse, puis par
  l'identifiant de l'assaut, puis par son rang. **Deux réponses au même
  instant se départagent par un identifiant tiré au hasard** : une épreuve
  ou un rendu qui fige son horloge voit le dernier coup sur un territoire
  aller à l'un puis à l'autre — leur horloge avance d'une milliseconde à
  chaque lecture (`horlogeDuJour: () => ++horloge.t`). **Le pli se refait
  d'un seul tenant à chaque réponse d'assaut de n'importe qui**
  (`etatDe` : la carte gardée tombe dès que le journal bouge) : en fin de
  saison, à dix joueurs, 8 000 réponses, 12,5 ms sur un vrai cœur — 36 ms
  jusqu'au 17 décembre 2026, quand chaque réponse refaisait la recherche du
  minuit de Paris (`prochainMinuitDeBataille`, `passerLesNuits` : gardés
  depuis, `minuitGarde`, `debutDuLendemain`), le tiers du pli — et dix fois
  plus au dixième de cœur de l'hébergeur, en pleines soirées de Noël. Ce
  qui se fait par réponse dans la boucle du pli se garde d'une réponse à
  l'autre ; une retouche se vérifie au bit près contre le pli d'avant sur
  des saisons au hasard (l'épreuve de `pliDAvantLesBatailles`, ou une
  empreinte du résultat avant et après).
- **N'importe qui ouvre une brèche, une fois sur trois** (le choix du
  propriétaire, le 22 décembre 2026 : « autoriser tout le monde à
  potentiellement créer une brèche (aléatoirement) si quelqu'un réussit
  l'assaut ») : il fallait être maître du sentier de la catégorie du front, et
  deux joueurs sur treize avaient ouvert trente-cinq des quarante et une
  brèches. `CampagneStore.tirageDeBreche`, tiré une fois à la fin d'un assaut
  réussi — jamais une charge — et écrit avec elle : le pli n'a rien à tirer, et
  celles d'avant restent. Sa fin le dit en une ligne (`.inv-fin-breche`) :
  personne ne la devine, et une carte de plus passait le vote de demain sous
  le pouce. **Un test ou un rendu qui joue des assauts tait ce tirage**, sinon
  un assaut réussi sur trois double ce que le suivant reprend
  (`brechesTirees`, `invasion.test.ts`).
- **Une escouade qui libère son bastion partage ce qui tombe** (le 22 décembre
  2026) : ses coups tombaient l'un après l'autre, les premiers gardés
  prenaient toute l'emprise, et qui l'avait complétée d'un 10 sur 10 lisait
  « −0 d'emprise reprise », la libération donnée dans la chronique à qui
  avait raté son assaut avant lui (rejoué sur la carte de production du jour
  4). `fairePasser` donne à chacun sa part à proportion et le dernier coup au
  dernier porté ; tant que rien ne déborde, le pli d'avant, au bit près. La
  carte n'en change pas, les parts si : l'épreuve du pli d'avant ne compare
  les parts d'un bastion libéré qu'à leur total (`sansLesParts`). **La saison
  finie, ce que gardent les escouades ouvertes tombe aussi**, sans leur bonus,
  avant le dernier dénouement : leur échéance ne venait plus, et le
  vaisseau-mère, un bastion, ne perdait rien des assauts de ses deux derniers
  jours.
- **Un profil supprimé ne fait pas reculer la carte** (le 17 décembre 2026) :
  ses assauts partaient avec sa campagne, et le pli rejouait la saison sans
  eux — un territoire qu'il avait achevé redevenait envahi, et les coups des
  autres portés au-delà, sur un front qui n'existait plus, ne comptaient
  plus : une saison simulée à six joueurs passait de neuf territoires
  libérés à aucun quand le plus assidu s'en allait. `InvasionStore.oublierProfil`,
  appelé avant la campagne (`supprimerProfil`, `server.ts`), les garde
  d'abord, sans son identifiant (`invasion_partis`) : un nom tiré au hasard
  (`PREFIXE_D_UN_PARTI`, `estUnParti`), **le même pour tous ses assauts** —
  une escouade, un tir groupé, l'objectif d'une bataille comptent des
  résistants différents : un nom par assaut changerait le pli. Le pli les
  relit avec le journal (`assautsDuPli` : un assaut que le journal tient
  encore passe par lui — une suppression tombée en route ne compte rien
  deux fois). Ses coups se disent « Un résistant » 👤 (`resistantsDe` ne lit
  aucune fiche pour eux), il ne prend la place de personne aux héros, au
  tableau d'honneur ni à la plaque — comme un masqué, pour tous
  (`masquePour`) —, et le butin ne se range jamais chez lui
  (`distribuer`). Une porte neuve qui range quelque chose chez chaque
  résistant de la saison écarte `estUnParti`.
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
  achat reste dû. **La charge n'y compte pas** (le 14 décembre 2026) : le
  quota ne lit que `palier <> 0` (`DU_JOUR_ET_SA_CHARGE`), et `assautsDuJour`
  écarte `AssautLu.charge`. **Le quota n'est pas dans le pli** : il se juge au départ,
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
  jamais repris (invariant 22). **La lecture de la carte le redonne la
  saison close aussi**, ses trois jours durant (le 17 décembre 2026) : la
  plaque ne le donnait qu'une fois, et une distribution déjà en route à cet
  instant, ou un rangement tombé, le perdaient pour qui avait aidé dans les
  dernières minutes — une distribution qui trouve tout rangé ne coûte que
  la mémoire (`invasion.test.ts` fait tomber le rangement à la plaque). Le Transfuge se donne en plus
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
  commencé » (`refusHorsSaison`). **Un assaut en route à la fin s'arrête
  là** (le 17 décembre 2026) : ses réponses passaient encore, payées et
  dites « −3 d'emprise », quand la carte figée n'en comptait plus une. Sa
  saison finie — à son minuit, ou arrêtée au QG —, la réponse se refuse
  (« La saison est finie : ton assaut s'arrête là ») et l'assaut se
  referme, comme une charge à minuit : la campagne le juge sous son verrou,
  l'heure de la fin passée par l'Invasion (`repondreALAssaut`,
  `finDeLaSaison`) ; la page le dit à la place de « Ton assaut est allé au
  bout » (`DIT_DE_LA_FIN.saison`). Hors de ses jours, `/invasion` dit « Hors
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
  ce qu'on ouvre sur la carte — une fiche, une feuille — pousse une
  seule entrée d'historique (`empiler`), que le geste retour referme.
- **La page se relit d'elle-même** (le 17 décembre 2026) : elle ne se
  relisait qu'à l'ouverture et après un geste, et restée ouverte d'un jour à
  l'autre — un téléphone rallumé le matin —, elle montrait la bataille
  d'hier à mener, ses assauts faits, la surprise d'hier, chaque geste
  refusé ; rendue par le retour du navigateur depuis son cache, après
  « Renfort aux missions », elle taisait le renfort gagné. Elle se relit,
  missions comprises, au retour sur elle (`visibilitychange`, `pageshow`
  persistée — pas plus d'une fois en quinze secondes,
  `RELUE_AU_PLUS_TOUTES_LES_MS`), et au minuit de Paris qui suit **l'heure
  que le serveur lui a dite** (`minuitApres(vue.maintenant)`, invariant 6),
  quelques secondes après et un peu au hasard (`APRES_MINUIT_MS` : la
  première lecture d'après minuit fige la bataille). **Une réponse refusée
  ou perdue en route se recale** : écrite au serveur sans que son accusé
  revienne, chaque nouveau toucher recevait « Cette question est passée »,
  sans autre sortie que « ← Partir ». La page relit la carte, et son assaut
  en route dit la suite (`recalageDeLAssaut`) : la question d'après, la
  même — l'erreur se dit —, ou plus rien à jouer, la carte et « Ton assaut
  est allé au bout » ; « ← Partir » dit de même une charge que minuit a
  finie, au lieu de « Ta charge t'attend jusqu'à minuit »
  (`invasion-regles.test.ts` relit la page).
- **Un geste qui coûte ne part pas d'un toucher destiné au bouton d'avant**
  (le 17 décembre 2026). « Confirmer · 🎊 200 » paraît sous le doigt qui
  vient de toucher « Un assaut de plus », et la fin d'un assaut prend la
  place de la dernière question : un double toucher achetait sans
  confirmation, ou relançait un assaut — un du jour. « Annuler »,
  « Confirmer » et « Relancer l'assaut » ignorent la demi-seconde qui suit
  leur apparition (`gesteAccepte`, la garde de la console, du quiz du jour
  et du Cabinet : `confirmationTouchee`, `relancerDepuis`) ; « Retour à la
  carte », qui ne coûte rien, passe tout de suite — `rendu-invasion.ts` le
  touche dès la fin parue. **Un assaut fini quitte la carte qu'on tient**
  (`vueApresLaFin` : plus en route, une charge menée) sans attendre la carte
  relue : sa fin disait « Retour à la carte », puis « Relancer l'assaut »
  sous le doigt à son arrivée ; relue en vain, le tableau de bord gardait
  « Reprendre l'assaut », qui en lançait un neuf.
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
  aujourd'hui — le renfort compté s'il a été lu par une carte ce jour-là ;
  jamais la charge d'hier laissée en route, finie à minuit ; et sa charge du
  jour, tant qu'une bataille est figée aujourd'hui et qu'aucune charge de
  lui n'est au journal ce jour-là) ; tant qu'aucune carte n'a lu le journal depuis le démarrage,
  il s'allume — la page dira le reste. Son annonce (`BandeauDeLInvasion`)
  prend la place de l'affiche d'une nouveauté — le Grand Prix passe devant
  —, tant que la saison tourne et qu'il n'a pas vu le tutoriel ; puis, le
  jour d'une bataille et tant que le point d'or est allumé, « Bataille
  aujourd'hui : la Grèce » (`InvasionEnVue.bataille`, `batailleDeMemoire`) :
  de mémoire aussi — figée par une carte lue depuis minuit, son lieu tiré de
  la dernière carte lue **ce jour-là** (jamais d'une carte d'hier), sinon
  celui de l'ouverture, sinon son thème seul. Ses mots viennent du serveur
  (« la Grèce », « en double ») : le bandeau n'importe pas la carte.
  `rendu-invasion.ts` la mesure aux quatre tailles, l'épingle à côté.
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
  (`resistantsDe`, gardés dix minutes). **`resistantsDe` ne marque que dans
  l'ensemble qu'on lui passe** : le Général du jour et qui propose un thème
  se lisent avec la carte (`territoiresVus`, `autres`) — lus seuls, le
  second « Camille » sous le même renard s'y disait « Camille » quand la
  fiche le disait « Camille (2) » (invariant 17). Rien n'y rapporte rien : ni trophée,
  ni objet de collection (invariant 8). **La plaque nomme ses héros à la
  lecture**, du pli figé à la fin (`plaqueVue`, `vaisseauDeLaSaison`) : la
  plaque écrite en base ne garde que jusqu'où le front est allé — le QG la
  lit —, et une saison close avant les héros les a aussi. Ses batailles de
  même (`PlaqueVue.batailles`, « 5 batailles gagnées sur 8 » : livrées, celles
  qui ont eu un lieu ; une plaque d'un serveur d'avant tait la ligne).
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
  territoires** (la danse en Autriche et en Russie, « Noël autour du monde »
  sur quatre) : « un
  thème ne sert qu'une fois » est tombé par décision de produit. Ce qui borne
  la carte : chaque front est une clé de `SUJETS`, pas deux fois le même sur
  un territoire, et **la réserve d'un front partagé tient le mélange de
  chacun de ses territoires, deux fois chacun** — la somme, marche par
  marche, de 2 × le mélange de l'anneau de chaque territoire où il sert
  (`invasion-regles.test.ts`). Un univers sans expertes (Friends) ne tient
  pas un anneau 4 ; `noel-monde` sur quatre territoires (l'Afrique, le
  Mexique, le Japon, l'Australie) n'en tenait que 26 difficiles pour 36 :
  cinquante-sept questions hors d'Europe l'ont porté à 46 le jour même
  (règle `campagne-base.md`). Un front change sans rien rejouer tant que la saison n'a pas commencé ; en cours de
  saison, les assauts menés sur l'ancien front le citent encore.
- **Le thème surprise du jour** (le souhait du propriétaire, le 13 décembre
  2026 : « Pour les pays qui n'ont pas 3 thèmes propres, peut-être mettre un
  thème aléatoire ? car 2 c'est un peu pauvre ») : les trois territoires sans
  thème natif — les Pays-Bas, l'Amérique du Sud, l'Inde
  (`TERRITOIRES_A_SURPRISE`) — reçoivent un troisième front tiré au sort
  (`surpriseDuJour`), **le même pour tous, changé à chaque minuit de Paris**
  (`JOURS_D_UNE_SURPRISE`, le choix du propriétaire, le même jour — « avec
  le tirage quotidien » : fixe, il ressemblerait au lien arbitraire retiré la
  veille ; à seize, il le devient). Une fonction pure, sans table ni
  figeage : les candidats (`CANDIDATS_DE_LA_SURPRISE` — thèmes, univers,
  époques, fils rouges, moins les fronts fixes de la carte et les écartés,
  `ECARTES_DE_LA_SURPRISE`, chacun sa raison) mélangés une fois par saison,
  semés par son identifiant, puis distribués par (rang du jour, rang du
  territoire) — trois différents chaque jour, aucun deux fois en seize jours
  tant que la liste le permet. Chaque candidat tient quatre fois le mélange
  des anneaux 1, 3 et 4 sur la base livrée (`invasion-regles.test.ts`) ;
  celui qui ne tient pas s'écarte, le seuil ne baisse pas. La difficulté
  reste celle de l'anneau, le pli ne la connaît pas. **Un catalogue changé
  en cours de saison rebat le mélange** : les surprises du jour et des
  jours à venir changent, un assaut laissé sur l'ancienne se reprend.
  **Le serveur la tire à son horloge** (`InvasionStore.surpriseDe`, la
  saison ouverte seulement) : `commencer` l'accepte parmi les fronts du jour
  (`frontsOfferts`, qui la range en troisième, puis la bataille — le même
  thème une seule fois, en front de bataille) ; passé minuit, celle d'hier
  se refuse, sauf l'assaut laissé dessus (`reprise`) ; la vue la porte
  (`TerritoireVu.surprise`), la page ne la recalcule jamais (invariant 6).
  Sa brèche, comme celle d'une bataille, se tait le lendemain.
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
  **Le « i » dit trois lignes au plus** (`LIGNES_DU_I`, le 22 décembre 2026 :
  « il y a vraiment beaucoup trop de textes ») : la plus pressante d'abord,
  l'escouade d'un bastion en tête — une ligne de plus en pousse une autre
  dehors. Il disait « Un assaut ordinaire y tombe tout de suite » d'une
  bataille sur un bastion, où il attend son escouade. Celle-ci a sa ligne à
  elle sur la fiche (`LigneDeLEscouade`), et ce qu'elle garde se voit, rayé,
  au bout de la barre — jamais avec la jauge de la bataille : deux ors ne se
  liraient plus. La fiche d'un bastion en prend 403 px un jour de bataille
  (`BASTION_AU_PLUS`, 410) et 434 sans, trois fronts en grand, en 360 × 640 ;
  les autres restent sous 380, et aucune ne défile.
  **L'ouverture cadre la France et les fronts les plus proches** jusqu'à
  l'échelle d'ouverture (`ECHELLE_D_OUVERTURE`), ce qui a été libéré depuis
  sa visite compris (`regardDuFront(true)`) : c'est là que l'avancée se
  rejoue. Le coin haut droit reste à la niche (`.inv-hud-tete`). La liste des
  fronts (`LesFronts`) reste le chemin du clavier et du lecteur d'écran.
  `rendu-invasion.ts` sort en erreur si la carte défile ou déborde, ou si la
  fiche d'un front défile (`mesurerLaFiche` : une brèche, le plus long nom de
  front, un bastion et son escouade, le tir groupé, les Pays-Bas et leur
  surprise du jour, la bataille sur un bastion à trois fronts et l'achat, la
  surprise un jour de bataille chez elle et l'assaut laissé sur celle
  d'hier), et dit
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
- **Le réglage du troisième jour, prêt au QG** (le souhait du propriétaire,
  le 13 décembre 2026 : « Je garderais aussi un réglage prêt pour le
  troisième jour : l'emprise par anneau se change au QG en cours de saison,
  si la carte avance trop lentement ») : `lectureDeLaSaison`, pure, tirée du
  pli, que le serveur envoie avec la saison en cours (`SaisonAuQg.lecture`)
  — jour k sur n, emprise reprise et par jour, chaque palier du butin tombé
  ou projeté à ce rythme (jamais un jour passé ; « après la fin »), et, dès
  `JOUR_DU_REGLAGE`, un facteur pour les anneaux que le front n'a pas
  atteints (les seuls que `programmer` laisse changer). **Il se règle sur un
  rythme de référence, pas sur une ligne droite** : le rythme lu rapporté à
  `REPRISE_DE_REFERENCE_PAR_JOUR` (625 depuis la charge, 432 avant — la
  médiane d'une saison qui tient sa mesure au quatrième matin) ; dans `MARGE_DU_REGLAGE` (±25 %, le bruit d'une
  saison à l'autre à dix joueurs : −14 % à +29 % avant la charge, −32 % à +46 % depuis — gardée : remesuré le 15 décembre 2026 sur le code qui part, cinq réglages proposés sur quarante saisons à dix joueurs et 0,7, presque tous pour alourdir, sans les gâter), rien. **Il freine à peine une saison où tout le monde mène sa charge** : son rythme au quatrième matin, 778, reste le plus souvent dans la marge — huit saisons alourdies sur quarante —, et le vaisseau y tombe encore 83 % des saisons — à l'administrateur d'alourdir à la main s'il veut le garder rare. Projeté en ligne
  droite vers le jour 14, il proposait d'alourdir de moitié une saison sur
  deux qui allait bien (le compagnon 98 % → 90 %, le vaisseau 30 % → 20 %).
  **Le levier est court** : au troisième jour, l'anneau 2 est presque
  toujours atteint, seul l'anneau 3 porte le réglage pour le compagnon, et
  tout écart hors de la marge touche une borne (`BORNES_DU_REGLAGE`,
  0,5–1,5). **Il vise une emprise, il ne multiplie pas celle du jour** : ce
  que la saison peut porter pour le compagnon (le besoin d'une saison
  d'office, à proportion de son rythme), moins ce que les anneaux atteints
  prennent déjà, réparti sur les anneaux encore réglables à proportion de
  leur emprise d'office — les bornes se comptent d'elle. Calculé de
  l'emprise du jour, il se proposait de nouveau après chaque « Régler »,
  tant que le front n'avait pas atteint l'anneau : 440, 220, 110, 60 en
  quatre visites, des bornes qui ne bornaient rien. Appliqué, la lecture
  suivante dit « déjà réglé » (`pourquoi: 'deja-regle'`) ; et **jamais à
  rebours** — une carte qui traîne n'alourdit rien, une carte qui file
  n'allège rien : une saison programmée à dessein loin de l'emprise d'office
  n'y est pas ramenée. `calibrage-invasion.ts --reglage 4 --chaque-matin`
  l'applique à chaque visite : aucune saison réglée deux fois. **Rien ne
  change tout seul** : « Préparer ce réglage » ouvre
  « Régler » avec les valeurs proposées écrites, l'administrateur confirme.
  `rendu-invasion.ts` le photographie, la réponse du serveur retouchée — la
  saison d'essai a déjà atteint les anneaux du compagnon — et sort en
  erreur si le formulaire ne porte pas l'emprise proposée. Ses mesures :
  `docs/reference/baremes.md`, « Le réglage du troisième jour ».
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
  `--batailles` y met une bataille chaque jour et ses charges (`--part`,
  `--objectif`, `--bonus`) : ses mesures du 14 décembre 2026 sont plus bas,
  à « La charge mesurée ».
- **L'appel du Général est parti, la bataille du jour a pris ses places**
  (le 13 décembre 2026, avant la première saison : une seule personne
  tenait les douze maîtres en production — l'appel aurait été sa décision
  seize jours durant). `APPEL`, `APPELS_PAR_JOUR`, `AppelLu`,
  `MAITRES_D_UN_GENERAL`, `estGeneral`, sa route et ses écrans sont partis ;
  sa route répond 404, comme celles de l'Expédition (sans quoi la porte des
  animateurs répondait « Connexion requise » à un joueur). **Sa table est
  retirée au réveil** (`DROP TABLE IF EXISTS invasion_appels`, dans le
  premier lot) : vide en production, elle portait un profil (`general`),
  et laissée dormir comme `expedition_gestes`, elle aurait gardé en
  préproduction l'identifiant d'un profil supprimé ensuite. Ce qui a pris ses places : la ligne du tableau
  de bord (la bataille, ou le vote de demain), le bouton des feuilles (« Demain »,
  le jour d'une bataille), la pastille de la fiche, l'anneau d'or du repère,
  l'image 5 du tutoriel.
- **La bataille du jour** (le souhait du propriétaire, le 12 décembre 2026 :
  « je veux mettre en jeu une sorte de bataille que l'on peut activer où on
  peut choisir un thème de notre choix. Je trouve dommage de ne pas avoir à
  disposition tout ce que l'application peut procurer », « un truc un peu
  épique où tout le monde peut rejoindre », « J'aimerais que l'on ait tout
  le 19, bataille y compris » ; la conception :
  `retours/2026-12-12/renforts-et-batailles.md`, B1 — les règles validées le
  13 s'en écartent : le thème se vote la veille, le lieu se fixe seul). **Le
  vote** : la veille, une voix par profil qui a commencé un assaut dans la
  saison (`aUneVoix` : le journal, ou un assaut du jour, ou en route, ou sa
  charge du jour — une charge est un assaut pour la voix), posée sur un
  sujet de `SUJETS` que la base tient à la réserve d'une bataille
  (`RESERVE_D_UNE_BATAILLE` : douze faciles, douze moyennes, douze
  difficiles, six expertes ; `tientUneBataille`, `CampagneStore.marchesDesSujets` : à la
  mesure du jour, en tranches, gardé par liste et par mesure) et qui n'a pas
  déjà fait une bataille de la saison ; déplaçable jusqu'à minuit — sur le
  même sujet, elle garde son instant (`invasion_voix`). **Le jour visé se
  calcule au serveur** (`jourVote`, invariant 6). **À minuit**, `issueDuVote` :
  le plus rallié, puis la plus ancienne voix encore posée — elle fait le
  Général du jour. **Le résultat se fige à la première lecture d'après**
  (`figerLesBatailles`, dans `etatDe`), sous le verrou des batailles
  (`sousLeVerrouDesBatailles`), `ON CONFLICT DO NOTHING` puis relu dans le
  même lot — deux lectures de front gardent la même. **Une voix s'écrit sous
  le même verrou**, une à la fois et jamais pendant un figeage, le jour et
  l'heure relus juste avant d'écrire : passé minuit, « Trop tard : la
  bataille de demain vient de se décider », rien d'écrit — la mesure des
  sujets (`marchesDesSujets`) prend du temps, et une voix partie à 23 h 59
  s'écrivait pour un jour déjà figé, la route répondant `200 null` la
  dernière nuit. La mémoire se tient par (jour, profil), la réponse se
  construit au même instant que l'écriture. Une figée porte sa règle du jour
  (l'objectif par tête de chaque anneau, le bonus) : un réglage plus tard ne
  rejoue pas une bataille passée. Un profil supprimé emporte ses voix des
  jours pas encore figés et vide `general` d'une figée (comme l'auteur d'une
  question du public) — son thème et ses voix restent, et ses assauts,
  gardés sans son nom (`invasion_partis`, plus haut), en gardent la jauge et
  l'issue (`oublierProfil`).
  **La carte gardée ne traverse jamais minuit** (`etatDe` : même jour de
  Paris, et jamais au-delà de la fin) : gardée trente secondes de part et
  d'autre, la bataille d'hier restait « en cours », son front accepté, son
  dénouement pas montré.
  **Sans une voix, la bataille est tirée au sort, sans Général** (le choix
  du propriétaire, le 13 décembre 2026 — aucune notification, rien hors de
  la page) : chaque jour du deuxième au dernier qui arrive à son figeage
  sans voix tire un sujet (`sujetTireAuSort`, semé par la saison et le jour,
  le même hasard semé que la surprise) parmi les admis à une bataille
  (`sujetsDeBataille`), moins les déjà joués, les pays et **les thèmes de
  passionné** (`candidatsAuTirage`, `HORS_DU_TIRAGE` : un thème qui tient
  une spécialité de sa catégorie — l'équitation, la plongée, la danse, la
  salsa, la santé, l'anglais, l'espagnol ; personne ne l'a choisie et tout le
  serveur la joue ; au vote, ils restent proposables) : quatre-vingt-trois
  candidats sur la base livrée ; figé comme une bataille votée (`general`
  NULL, `voix` 0) — une base qui change ensuite ne le rebat pas. Les sujets ne se mesurent que s'il faut tirer ; un jour
  sans candidat se retient (`sansTirage`), sans quoi chaque lecture
  reprendrait le verrou. Plusieurs jours sans lecture : chacun reçoit la
  sienne à la première, dans l'ordre (deux jours ne tirent pas le même) ;
  personne n'y est venu, elles sont tenues, et la plaque les compte.
  **Tirée ou ouverture : une dérivation, pas une colonne** (`estTireeAuSort`
  : ni Général ni voix, un autre jour que le premier ; `BatailleMenee.tiree`,
  porté par la vue, la chronique, le dénouement et le QG) — une votée dont
  le Général a supprimé son profil garde ses voix. La page dit « tirée au
  sort » là où elle nommerait le Général, le dé à la place de son avatar ;
  jamais pour l'ouverture.
  **L'ouverture** — le premier jour, personne n'a pu voter — s'écrit à la
  programmation (`invasion_batailles`, `general` NULL, `voix` 0, son
  territoire s'il est choisi parmi les voisins de la France), réécrite avec
  la saison tant qu'elle n'a pas commencé ; « Commencer maintenant » de
  même.
- **Le lieu n'est jamais écrit** (sauf celui de l'ouverture) : le pli le
  fixe au passage de la nuit qui ouvre le jour, après la riposte — un
  bastion du front, le plus tenu, sinon le territoire qui garde le plus
  d'emprise, l'ordre de `TERRITOIRES` à égalité (`lieuDeLaBataille`). Le
  vaisseau ouvert est un bastion. Ce jour-là, **seules les charges font la
  bataille** (`EnBataille`, `chargeurs`) : une charge (`AssautLu.charge`) sur
  son lieu et son thème, ce jour-là, attend minuit, et la jauge compte ses
  bonnes réponses. **Le lieu tombé dans la journée** sous les assauts
  ordinaires (le 15 décembre 2026 — avant la charge, tout y attendait, il ne
  tombait jamais en journée) : la bataille continue jusqu'à minuit — la
  charge reste offerte, acceptée et comptée (`deLaBataille` passe avant
  `auFront`), la fiche du territoire libre la propose (`TerritoireLibre`) —,
  et à minuit le coup tombe sur l'ennemi le plus fort du front à cet
  instant, la règle même du lieu sans ouverture (`lieuDeLaBataille({
  territoire: null })`), ses parts là-bas (`tomber(…, sur)`, le tir groupé
  du jour où il a été porté) ; plus aucun front, il se perd. La bataille
  garde son lieu ; `BatailleMenee.tombeSur` dit où il est tombé (null :
  perdu), et le dénouement et la chronique le disent en une ligne ; ceux qui y étaient
  (`resistants`) sont ceux qui ont mené leur charge, même sans une bonne
  réponse. **Un assaut ordinaire sur son lieu est ordinaire** : il tombe tout
  de suite, ne compte pas à la jauge, ne prend pas le ×2 ; sur un bastion,
  l'escouade s'ouvre et se complète comme un autre jour. **Le dénouement**
  (`denouer`) à minuit, avant la riposte, et à la fin de la saison —
  `maintenant >= saison.fin`, arrêtée au QG comprise : gagnée (la jauge et
  trois charges menées), ce que les charges ont repris tombe au bonus
  (`BATAILLE`, ×2), le tir groupé par-dessus ; tenue, tel quel. Une charge
  n'a ni brèche ni prime de réussite : le ×2 de la bataille est le sien. **Les escouades n'échoient pas par-dessus un minuit de
  bataille** (`prochainMinuitDeBataille`) : échue juste après minuit, elle
  serait tombée avant que la bataille ne la prenne. Sans bataille, ce
  minuit-là n'existe pas, et le pli garde l'ordre d'avant elles :
  `invasion-regles.test.ts` compare des saisons au hasard au pli d'avant,
  gardé mot pour mot (`server/test/pliDAvantLesBatailles.ts` — ne le corrige
  pas, c'est la référence).
- **La charge** (le choix du propriétaire, le 14 décembre 2026 : « le
  front est jouable une unique fois et ne compte pas comme un assaut, et ce
  n'est pas un nombre fixe de réponses mais comme les séries, où le principe
  est d'aller le plus loin possible pour infliger le plus de dégâts. On a
  aussi 3 vies. ») — **jusque-là, la bataille se jouait en assauts** : un
  front de plus, facile à moyen, sur lequel tout ce qui tombait attendait
  minuit, quel que soit le front ; il aimantait les assauts du jour vers
  l'ennemi le plus fort. **Une partie de l'Invasion à l'anneau 0**
  (`palier = 0`, qu'aucun territoire n'a ; `seuil` NULL, ses vies dans
  `vies`) : le journal lit `palier` avec la série (`lireLAssaut`, le tuple de
  l'Invasion — d'où un relu entier du journal au premier réveil d'après).
  `POST /api/campagne/invasion/charge` (`commencerLaCharge`) : la saison
  ouverte, une bataille ce jour-là, sur son lieu ; son thème quel qu'il
  soit. **Une par jour de Paris**, hors du quota dans les deux sens —
  gratuite ses assauts faits, ses trois assauts intacts après elle, ouverte
  à qui n'en a mené aucun —, jamais l'achat à sa place. Ses questions montent
  l'échelle dans l'ordre (`ECHELLE_DE_LA_CHARGE`, tirée comme une épreuve
  puis remise marche par marche), trois vies, vingt-quatre au plus, sans
  chronomètre (`etatDeLaCharge`, `repondreALAssaut`). **Laissée, elle se
  reprend jusqu'à minuit** et retient un assaut, comme un assaut laissé
  retient la charge (« Ta charge t'attend : finis-la d'abord ») ; **passé
  minuit, elle est finie** (`chargeFinie`, `Serie.commenceeLe`) : ni en
  cours (`assautEnCours`, `sesAssauts`), ni à reprendre, elle ne retient
  rien, et sa réponse se refuse en la refermant (« Ta charge a pris fin à
  minuit, avec sa bataille »). Pour tout le reste, c'est un assaut : la
  voix, le butin (`ASSAUTS_POUR_AVOIR_AIDE`), les héros, les résistants du
  jour et le tir groupé, les venus de la veille de l'objectif, l'expérience,
  les confettis, les missions. **Le thème de la bataille n'est plus un front
  d'assaut ce jour-là sur son lieu** (`frontsOfferts`), même s'il en est un
  d'ordinaire : il n'y paraît qu'une fois, en charge ; ailleurs, il reste un
  front. Un assaut ordinaire laissé hier sur ce thème se reprend en assaut.
  **La brèche d'un front parti se tait** : une brèche dure vingt-quatre
  heures, plus que le front qui l'a vue s'ouvrir (la surprise d'hier, un
  thème qui n'est plus qu'une charge) ; la vue ne dit que celles des fronts
  offerts ce jour-là (`frontsOfferts`, `territoiresVus`), et la fiche ne
  choisit d'office qu'une brèche d'un front qu'elle montre — elle choisissait
  `t.breches[0]`, et « Lancer l'assaut » se voyait refuser « Ce front n'est
  pas sur ce territoire ». Le pli paie toujours la brèche d'un assaut repris
  sur ce front. La phrase d'une défaite est « Les Amnésiens ont tenu la
  Grèce » — jamais le nom de qui l'a proposée ; rien de personnel ne s'y
  gagne (invariant 8). **Aucune compatibilité avec la bataille d'avant** :
  aucune saison de production ne l'a jouée ; la saison d'essai de la
  préproduction se relance.
- **Ses écrans prennent la place d'un autre, aucune ligne de plus.** La
  ligne de l'appel du tableau de bord porte la bataille du jour —
  « Bataille · Chine · Le sapin, la crèche et les marchés · 33 / 28 »,
  l'avatar du Général du jour (`AvatarEnLigne`), le thème coupé au bout,
  l'espace de son « · » insécable (en fin d'élément de boîte souple, une
  espace ordinaire disparaît) — qui vole au territoire ; sans bataille, le
  vote (« Propose le thème de demain », « Demain : 3 thèmes proposés ») ; le
  jour d'une bataille, le vote passe au quatrième bouton des feuilles
  (« Demain »). **La ligne n'est d'or que gagnée d'avance** — la jauge
  pleine et trois résistants (`ceQuiManqueALaBataille`) ; la jauge pleine
  sans eux, elle dit ce qui manque (« encore un résistant ») à la place du
  compte : à deux, elle passait en or et la bataille tombait sans son bonus
  (`rendu-invasion.ts` la photographie ainsi, et sort en erreur sinon).
  **Le bonus se dit d'un seul endroit** : `bonusDit` (« ×2 », « +50 % ») et
  `tombeAuBonus` (« en double ») — la pastille, son front, la ligne des
  fronts, les détails, la chronique, la feuille du vote, la fin d'un assaut
  et le tutoriel ; « +50 % » écrit en dur restait sur six écrans le jour où
  `BATAILLE` passait à 2. La fin d'un assaut nomme le bonus d'après la
  bataille de son départ (`Ecran.bataille`) : lancé à 23 h 58 sur son lieu,
  fini à 0 h 03, il disait « L'escouade complète ×1,5 ».
  **La fiche de son territoire** : la jauge d'or sur la barre
  d'emprise, la pastille « Bataille ×2 · 33/28 », la charge en grand, en
  premier, choisie d'office tant qu'elle reste à mener — « Ta charge ·
  une fois, gratuite » sous son nom, « Mener la charge » sous le pouce,
  jamais l'achat à sa place (`chargeChoisie`) ; menée, son front dit « Ta
  charge : 14 bonnes réponses », ne se choisit plus, et un front d'assaut
  l'est d'office (`vue.charge`, `ChargeDuJour`) —, les fronts d'assaut serrés sur une rangée
  (`.inv-choix-serres` : un pays s'y dit court ; le nom sous son icône, sur
  deux lignes — sur une seule, on lisait « États… », « Disney e… ») — **326 px en 360 × 640**
  (359 avant que les serrés ne tiennent sur une rangée sans leur article) sur
  un bastion à trois fronts, une brèche, le plus long nom de front et
  l'achat (380 sans bataille, les Pays-Bas et leur surprise compris ; 326
  la bataille chez eux, trois serrés ; 322 l'assaut laissé sur la surprise
  d'hier) ; l'escouade d'un bastion s'y dit, comme un autre jour. **La surprise sur la fiche** :
  sous son vrai nom, en troisième (`frontsDeLaFiche`, la seule qui range
  les fronts), sa pastille « Surprise » au dé ; serrée, le dé prend la place
  de son icône — une pastille de plus ne lui laissait qu'une lettre — et le
  lecteur d'écran l'entend (« surprise : un thème tiré au sort, qui change à
  minuit ») ; ses détails le disent en une ligne. La liste des fronts
  (`LigneDeFront`) ne la dit pas : sa ligne passait sur une ligne de plus. **La charge à l'écran** : ses trois vies
  à la place de la barre (`Vies`), « Chine · Charge · question 7 » sans
  total, la marche de la question ; sa fin dit « Charge menée », jusqu'où elle
  est allée (« jusqu'aux difficiles »), ce qui « tombera à minuit, en double
  si la bataille est gagnée », la jauge et ce qui lui manque encore (« encore
  3 bonnes réponses et un résistant »), au lieu de « −0 » ; sous le pouce,
  « Retour à la carte » — elle ne se relance pas. Un assaut ordinaire sur le
  lieu de la bataille, lui, dit ce qu'il a repris tout de suite. **Le tableau
  de bord** : tant qu'elle reste à mener, la ligne de la bataille porte le
  point d'or du vote, sous sa classe à elle (`PastilleDeLaCharge`,
  `.inv-pastille-de-la-charge` : le signal du vote se tait la feuille
  ouverte, pas celui-ci) ; ses assauts faits, le gros bouton dit « Mener la
  charge » et vole au lieu ; laissée, « Reprendre la charge ».
  **Le lendemain, la carte du dénouement** (`DenouementDeLaBataille`,
  `VueDeLInvasion.hier`, `DenouementVu`) : à la première visite du jour,
  après le tutoriel, la carte au repos — jamais par-dessus un assaut ou une
  fiche, ni une feuille ouverte par son adresse —, sur le voile du tutoriel
  (`.inv-tuto-voile`, qui retire le décor du thème ; sous « moins de
  mouvement », sa dernière image). Le coup qu'elle montre est l'emprise que
  le dénouement a fait tomber, lue sur l'emprise même (`BatailleMenee.tombe`,
  dans le pli) ; ceux qui y étaient — ceux qui ont mené leur charge —, dix au plus (`PRESENTS_MONTRES`), se
  lisent avec la carte (`territoiresVus`, `autres`) — leur marque est la
  sienne. **Retenue sur le téléphone** (`invasion:denouement-vu`, sous
  try/catch), pas au serveur comme le tutoriel : un dénouement par jour, et
  le redire sur un autre appareil ne coûte rien. `rendu-invasion.ts` la
  photographie, sort en erreur si elle défile en 360 × 640 ou revient une
  fois refermée ; puis il la rejoue **au pire** — dix présents aux prénoms
  longs, « et 14 autres », un Général, un titre sur deux lignes, gagnée et
  tenue —, la réponse du serveur retouchée en route, en 360 × 640 et en
  320 × 568 : centrée dans une boîte qui ne défile pas, elle s'y coupait en
  haut et en bas, le Général du jour sous le bouton. Un écran bas serre sa
  scène (`max-height: 600px`) ; et si elle déborde encore — un texte
  agrandi —, elle commence en haut et défile (`safe center`, et
  `touch-action: pan-y` sur la carte : le voile retient le doigt). La feuille du vote ouvre la feuille du choix de la campagne
  réduite aux sujets admis, à sa place — jamais deux voiles.
- **Le vote de demain se signale, sans rien imposer** (le souhait du
  propriétaire, le 14 décembre 2026 : « aider les utilisateurs à voir cela
  sans que ça soit obligé de le faire » ; parmi cinq propositions, ces deux-là
  — une bulle, un bandeau en haut de la carte et l'annonce de l'accueil
  écartés : la tête de la carte n'a plus de place, un texte permanent ne se
  lit plus au bout de deux jours). **À qui il reste à voter** (`resteAVoter`
  : une voix, pas encore posée), le bouton des feuilles dit « Voter » au
  lieu de « Demain » ; **tant que sa feuille n'a pas été ouverte**
  (`voteASignaler`), une pastille d'or sur le coin de son icône
  (`PastilleDuVote`, le point de l'épingle de l'accueil, trois battements
  puis fixe ; la ligne du vote d'un jour sans bataille la porte aussi), et à
  la fin d'un assaut, sous le résultat et avant les gains, une ligne à
  toucher — « Choisir le thème de demain » (`.inv-fin-vote`) — qui rend la
  carte avec la feuille du vote dessus (`versLeVote` : l'entrée
  d'historique de l'assaut devient celle de la feuille, jamais deux). **La
  feuille ouverte une fois, voté ou non, le signal se tait jusqu'au vote du
  lendemain** : retenu sur le téléphone (`invasion:vote-vu`, la clé
  `saison|jour` de `cleDuVote`, sous try/catch), comme le dénouement —
  personne n'est relancé toute la journée. **Qui n'a pas de voix ne voit
  rien** : ni « Voter », ni pastille (invariant 8) — et **sa feuille
  ouverte sans voix n'éteint rien** (`voteVuApresLaFeuille`) : lue par
  curiosité avant son premier assaut (« Mène ta charge ou un assaut pour voter »), elle
  aurait privé la fin de cet assaut-là du geste, au moment même où il gagne
  sa voix. Rien ne bloque, rien ne
  sort de la page. Plus bas dans la fin d'un assaut, personne ne le verrait
  sans défiler : `rendu-invasion.ts` sort en erreur s'il passe sous le
  bouton du pouce en 360 × 640, si la pastille reste après la feuille ou
  le vote, ou si elle paraît à qui n'a pas mené d'assaut.
- **La charge mesurée** (`calibrage-invasion.ts --batailles`, le 14 décembre
  2026 : `--part` est la chance que chaque joueur venu mène sa charge, 0,7
  d'office, en plus de ses assauts, qui vont où ils iraient sans bataille ;
  la bataille se jouait en assauts avant, et ses mesures du 13 — `BATAILLE`
  à ×2, le front facile, « 20 % sur son lieu » — ne valent plus). Une
  charge fait 12,7 bonnes réponses en 15,6 questions. **`OBJECTIF_PAR_TETE`
  vaut 8 à chaque anneau** (l'échelle ne dépend pas de l'anneau) : à dix
  joueurs, 71 % des batailles gagnées à 0,7, 14 % à 0,4 — **6 depuis le
  22 décembre 2026** (le propriétaire) : une vraie charge fait 6,6 bonnes
  réponses, et deux batailles de suite étaient tenues ; une bataille déjà
  figée garde le sien. **`EMPRISE_PAR_ANNEAU`
  a été relevée de 45 %** (320, 510, 640, 770 ; 1 910) — confirmée par le propriétaire le 15 décembre 2026
  (« 45 % », plutôt que × 1,6) — : les charges s'ajoutent aux assauts, et à l'emprise
  d'avant le compagnon tombait vers le jour 10 et le vaisseau toutes les
  saisons ; à celle-ci, le compagnon vers le jour 13 (95 %), le vaisseau
  45 % — 33 % avant que le lieu libéré dans la journée ne garde son coup
  (le 15 décembre) ; 80 % à 85 charges sur 100, 90 % si tous la mènent.
  × 1,6 mesuré aussi (le vaisseau 28, 53 et 78 %), écarté : à sept joueurs
  le compagnon y tombe de 75 à 45 % des saisons. Le tableau par nombre de
  joueurs et par part :
  `docs/reference/baremes.md`, « La charge ». `REPRISE_DE_REFERENCE_PAR_JOUR`
  se remesure avec elle (`--reglage 4 --lire`).
