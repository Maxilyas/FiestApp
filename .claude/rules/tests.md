---
paths:
  - "server/test/**"
  - "server/scripts/{smoke.ts,tests.mjs}"
  - "server/scripts/{load-test,fake-player,login,qa-host}.mjs"
  - ".github/workflows/ci.yml"
---

# Écrire et lancer les tests

## Les fichiers

- `server/scripts/tests.mjs` — `npm test` : tous les `test/*.test.ts` en un `node --test`, deux fichiers à la fois par cœur, seize au plus (huit sur quatre cœurs, le 1er novembre 2026 : près de la moitié de la suite attend de vraies minuteries, et trois à la fois prenaient 12 min 05 contre 6 min 21), 120 s, `dot` sous Claude Code ; `node scripts/tests.mjs test/<fichier>.test.ts` (depuis `server/`) en lance un sous les mêmes délais — la commande `spec` de `CLAUDE.md` n'en a aucun. En CI (`CI` posé), le TAP, puis les épreuves en échec redites en entier après le décompte : GitHub ne rend que les cinq mille dernières lignes d'un journal, et l'échec était au milieu de quinze mille (`compte-rendu-des-tests.test.ts`). La CI les répartit sur quatre machines (`--tranche=2/4` : le fichier de rang i à la tranche i modulo 4 ; `--liste` les écrit sans les lancer), le typecheck, le build et le smoke sur une cinquième, et `verifier` attend tout (`.github/workflows/ci.yml`, `tranches-des-tests.test.ts`) : un job de plus entre dans ses `needs` et sa vérification, sinon il passerait sans la garder
- `server/test/banc.ts` — un vrai serveur sur deux bases jetables, redémarrable sur disque effacé, et de quoi lui parler (les rendus et `mesure-pages.ts` s'en servent aussi) ; ce qu'il fait en fond après sa réponse — la mesure des difficultés, refaite derrière la requête qui l'a trouvée périmée et que personne n'attend (règle `campagne.md`) — se relit jusqu'à l'avoir (`relireJusqua`), jamais derrière une pause fixe · `salle.ts` — le moteur seul, horloge à la main · `relais.ts` — une liaison qu'on gèle · `teintes.ts` — les couleurs de chaque thème lues dans sa feuille, et le contraste WCAG qu'on en tire (`design.test.ts`, `cabinet-ecran.test.ts`) · `statistiques.ts` — une base neuve au schéma du serveur sous des statistiques qui égareraient SQLite (`sousCesStatistiques`) : sans elles, son choix d'index tient à l'ordre où chaque base les a créés, et un plan qui passe au banc peut lire tout en production (`duels-index.test.ts`, `campagne-index.test.ts`)
- `server/scripts/smoke.ts` — sections 0 à 35 (24 à 29 sont devenues des fichiers de `server/test/`) ; la première assertion fausse arrête tout
- `server/scripts/load-test.mjs` · `fake-player.mjs` · `qa-host.mjs` — une salle, un invité, un écran commun simulés contre un serveur qui tourne ; l'animateur par `ADMIN_LOGIN` / `ADMIN_PASSWORD` (`login.mjs`, `antoine` / `demo` par défaut)

## Les pièges

- **`smoke.ts` est stateful de bout en bout.** Une soirée jouée insérée au
  milieu casse les assertions d'après (statistiques, bilan, archives). C'est
  pourquoi les nouveaux tests vont dans `server/test/`, un serveur jetable par
  fichier ou par épreuve ; les sections 31 à 35, en fin de smoke, ont chacune
  le leur.
- **Un fichier de tests a deux minutes, pas seulement une épreuve** : sous
  Node 22, `--test-timeout` (120 s) vaut aussi pour le fichier entier, et la
  CI est plus lente qu'ici. Dix-sept épreuves à serveur jetable dans
  `cloture.test.ts` l'ont dépassé (« test timed out after 120000ms » sur le
  fichier) : un fichier qui approche la minute et demie se coupe par thème
  (`credits.test.ts`), sans rien changer à ses épreuves. Huit fichiers à la
  fois sur quatre cœurs le ralentissent encore : c'est sur ce pied-là qu'il
  se mesure — et une machine de la CI va parfois une fois et demie moins
  vite : un fichier à 75 s sur ce pied a passé les 120 (le 9 novembre 2026).
  Un script que ses épreuves lancent à part paie son chargement à chaque
  lancement : `calibrage-cabinet.ts` s'était mis à lire toute la base en se
  chargeant — les catégories du nouveau Filet, une seconde et demie —,
  quatorze fois dans `cabinet-calibrage.test.ts`, passé de 51 à 75 s. Ce
  qu'un tel script ne joue pas toujours, il le calcule à son premier usage
  (`themesDuContenu`). **Un fichier de plus décale d'une tranche tous ceux
  qui le suivent** (la CI les répartit par leur rang, `--tranche`) : coupé le
  18 novembre 2026, `cabinet-calibrage-parties.test.ts` a donné un fichier
  rangé juste avant `cabinet-calibrage.test.ts`, le plus lourd des
  calibrages, qui est tombé dans la tranche de
  `cabinet-calibrage-cartes.test.ts`, lancé avec lui — et celui-ci, 24 s
  seul, a passé ses deux minutes. Le fichier coupé a pris un nom qui le range
  après (`cabinet-calibrer-le-musee`). Un fichier lourd de plus regarde où
  tombent les autres (`node scripts/tests.mjs --tranche=1/4 --liste`, chaque
  tranche) : deux calibrages du Cabinet lourds dans la même, c'est le risque.
  Le 30 novembre 2026, `cabinet-calibrage-cartes.test.ts` (61 s sur un run
  vert) a passé ses deux minutes, lancé en même temps que
  `cabinet-calibrer-le-musee.test.ts`, de sa tranche : chacun deux fois plus
  lent, quand le reste du run allait à son pas (le rapport médian des
  épreuves, 0,96). Sa carte Miser est partie dans
  `une-mise-vers-le-seuil.test.ts`, **un nom choisi pour son rang** : chaque
  tranche a déjà son calibrage du Cabinet, un nom en `cabinet-calibr…`
  décalait les quelque quatre cents fichiers d'après — la mise tombait dans
  la tranche de `cabinet-calibrage.test.ts` —, et rangée parmi les derniers,
  elle rejoint le plus léger (`cabinet-calibrage-modele.test.ts`) et ne
  décale que quatre fichiers légers. Le poids de chaque fichier se lit dans
  les journaux de la CI : chaque épreuve y dit sa durée (`duration_ms`), son
  nom retrouve son fichier (`test('…'`), et la tranche d'un fichier est son
  rang modulo quatre — on simule l'ajout avant de nommer.
  Et ce qui tenait par hasard à côté de fichiers légers cède à côté d'un
  lourd : trois fichiers de plus (`divins-*`, le 21 novembre 2026) ont rangé
  `tablee.test.ts` dans la tranche de `cabinet-calibrage.test.ts`, et une
  course de 40 ms y a rougi en CI — une échéance jamais retirée, que la
  boucle retenue servait avant les décodages de l'appel suivant (rejouée en
  retenant la boucle ; une seconde depuis, et une durée à lui pour l'appel
  dont l'échéance doit tomber).
- **Une épreuve qui attend un tirage du serveur tire jusqu'à l'avoir**,
  jamais un nombre fixe de fois, et compte sa chance avant de l'écrire.
  « Une traversée ne promet au Filet qu'une catégorie où il a de quoi
  tirer » traçait quatre cartes et voulait un Filet à l'acte I : « il en
  manque une fois sur trente-cinq », disait son commentaire ; avec dix jeux
  pour les huit épreuves d'un acte, une fois sur cinq — les quatre cartes
  sans Filet une fois sur 625, tirée par la CI le 9 novembre 2026. Elle
  trace désormais jusqu'à huit Filets promis (soixante cartes au plus), ce
  qui la rend aussi plus sévère : une seule promesse tombait par hasard dans
  les catégories permises une fois sur six.
- **Ce qui a tourné se relève en route, pas à la réponse** : la sonde des
  gels oublie une tâche finie depuis plus de cinq secondes
  (`FINIES_GARDEES_MS`, `core/gels.ts`), et sur la CI, plus lente, le
  premier départ d'une série durait davantage — « campagne · ce qu'il a
  vu », fini dès son début, n'y était plus quand l'épreuve relisait ce qui
  avait tourné (la tranche 3/4, le 16 décembre 2026). `pendantLe`
  (`gels-nommes.test.ts`) relève toutes les 50 ms pendant le geste ; une
  mémoire de la sonde ramenée à 200 ms rejoue l'échec d'avant.
- **Un script qui écrit ne sort pas par `process.exit()`** : vers un tuyau,
  ce qu'il venait d'écrire n'était pas toujours parti — sous la charge, la
  liste de `tests.mjs --liste` s'arrêtait une fois sur trois au milieu, code
  0 (le 1er novembre 2026), et le récapitulatif des échecs de la CI, écrit
  juste avant de sortir, risquait le même sort. Il pose `process.exitCode`
  et laisse Node finir (`tranches-des-tests.test.ts`).
- **`npm test` passe avant le build** — dans `npm run verify` comme en CI :
  `client/dist` n'existe pas encore (CI) ou date d'avant (chez soi). Un test
  qui lit une page servie démarre son banc avec `clientDist`
  (`portes.test.ts`, `page.test.ts`).
- **On compte, on ne chronomètre pas** : une machine chargée ferait échouer
  un test qui mesure des millisecondes. `grande-salle.test.ts` compte les
  vues, les écritures et les messages, `jour-charge.test.ts` et
  `profil-charge.test.ts` les allers-retours sur le fichier `file:` qui
  tient lieu de Turso — chaque aller-retour coûte aussi du processeur au
  serveur, règle `journaux-et-miroir.md`. Les bornes
  de temps qui restent sont larges : un calcul (`protocole.test.ts`, le
  podium au meilleur de trois essais ; `temps-reel.test.ts`) ou un délai qui
  doit tomber (`liaison-morte.test.ts`, `miroir.test.ts`). Et ce qu'un faux
  serveur fait à son heure s'attend (`quand`, `garde-des-connexions.ts`),
  jamais derrière une pause fixe : il tourne dans la boucle du test, et
  gelée une demi-seconde — une CI chargée —, sa minuterie et la pause
  sonnent au même tour ; le test conclut avant d'avoir lu ce qu'il vient
  d'envoyer (reproduit le 19 octobre 2026, en gelant la boucle). Et une
  épreuve qui ne rougit qu'en CI se rejoue d'abord sous la version de Node
  de la CI — la dernière 22.x, quand on en a une plus ancienne : la garde de
  l'agent de Node 22.23 n'existait pas en 22.22 (règle
  `journaux-et-miroir.md`).
- **Le serveur envoie l'instantané juste derrière l'accusé** de `host:hello`
  ou de `party:watch`, souvent dans le même paquet : un écouteur posé après
  avoir attendu l'accusé le rate. `banc.ts` retient le dernier pour ça
  (`instantane()`).
- **L'Éclat est un tirage** (une chance sur quarante, une sur vingt au
  défi) et le premier fait tomber un palier de carrière : un test qui compte
  l'expérience au point près après une clôture, une partie du quiz du jour
  ou un défi neutralise `ProfileStore.tirageEclat` — le banc ne le fait pas,
  le smoke si —, sinon il échoue une fois sur quarante. Il compte aussi ce
  qui paie sans se voir : le bonus de série d'une partie du jour, versé dès
  qu'elle commence (`xpDeSerie`) — laissée en route, elle a son Courant
  d'air —, Le Laurier à la nuit, le Lève-tôt avant 8 h, et en campagne les
  vingt premières bonnes réponses du jour, au double (`xpDeLaBonneReponse`).
  Ses Éclats hors d'une soirée ne comptent pour La Pluie d'Éclats que sans
  ceux des soirées qui se jouent encore (`ProfileStore.soireesEnCours`,
  branché par `server.ts`), comme à une clôture (`eclat-hors-soiree.test.ts`).
  **Le calendrier aussi** : une soirée se date à l'horloge de la machine, et
  close pendant Halloween, Noël ou le Nouvel An, elle ouvrait son légendaire
  de saison — la CI rougissait dix-neuf jours par an. `banc.ts` et
  `smoke.ts` ferment donc chaque calendrier de `core/saisons.ts` : celui des
  soirées (`calendrierDesSoirees`) et celui du Cabinet (`calendrierDuCabinet`,
  né le 25 octobre 2026, premier jour d'Halloween : la première œuvre gagnée
  pendant la fête réveille son gardien ; celui des expéditions est parti avec
  elles le 16 novembre 2026). Un test qui date ses parties
  lui-même rouvre le sien (`saisons.test.ts`, `cabinet-saisons.test.ts`) ;
  un calendrier de plus — tout objet `{ periodeDu }` que le module exporte,
  quel que soit son nom — se ferme aux deux bouts, une ligne chacun, celle du
  smoke avant son premier serveur, ce que `calendrier.test.ts` vérifie — et
  qu'il reste ouvert hors du banc.
- **Les journaux en mémoire ne relisent que ce qui arrive.** Le banc lit
  les duels sans délai (`fraicheurDesDuelsMs: 0`, `banc.ts`) : une série
  écrite à la main y paraît à la lecture suivante, comme une réponse au
  journal des réponses. Un test qui compte les allers-retours démarre le
  sien à la fraîcheur de la production (`fraicheurDesDuelsMs: 3_600_000`,
  `duels-attente.test.ts`, `profil-charge.test.ts`), sinon chaque lecture
  des duels en compte un de plus. Ce que l'accueil, la carte et les
  missions gardent d'un joueur entre deux visites aussi
  (`fraicheurDesLecturesMs: 0` au banc, `core/lecturesGardees.ts`) : une
  épreuve validée ou une réponse du jour écrite à la main paraît à la
  lecture suivante ; `lectures-gardees.test.ts` démarre le sien à la
  fraîcheur de la production (`LECTURES_GARDEES_MS`). Un magasin construit
  à la main garde, lui, comme en ligne. Ce qu'un test efface ou modifie derrière
  le dos du serveur — une réponse, une série — ne se voit qu'après
  `banc.redemarrer()` ; au réveil, les tranches gardées du journal des
  réponses se sont effacées d'elles-mêmes, par leurs déclencheurs (règle
  `campagne.md`).
- **Un joueur seul ne rapporte rien.** Un test qui veut de l'expérience
  invite un figurant au moins (`figurants()`, `faux()` dans
  `soiree.test.ts`) ; un test de hauts faits, quatre joueurs au moins. Et
  deux bonnes réponses font un réflexe au plus rapide, à la milliseconde
  près : un test qui compte l'expérience au point près fait se tromper
  l'autre.
- **Simuler une panne** : un déclencheur `RAISE(ABORT)` sur le fichier `file:`
  qui tient lieu de Turso (`miroir.test.ts`, `retrait.test.ts`) ; un vrai
  démarrage ou un SIGTERM, en lançant `src/index.ts` dans un processus enfant
  (`exploitation.test.ts`), et le SIGKILL juste après une révélation
  (`miroir.test.ts`) ; une liaison morte que socket.io croit vivante — le
  wifi sans internet —, par le relais de `relais.ts`, devant le vrai module
  du client chargé dans Node (`liaison-morte.test.ts`).
- **Simuler des invités hors de l'adresse locale** passe par la réserve
  d'inscriptions : soixante d'un coup par adresse et par soirée, puis
  soixante par minute (`core/inscriptions.ts`) ; l'adresse locale n'a pas
  de limite. Le test de charge ne répond qu'aux QCM simples et aux
  estimations, le fantôme aussi à « plusieurs » et « ordre ».
