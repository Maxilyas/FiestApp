# Les tests

> Comment le dépôt se vérifie — `npm run verify`, `npm test`, `npm run smoke` —, les trois aides des tests (le banc, la salle, le relais), comment écrire une épreuve et ce qui la fait trébucher ; puis chaque fichier de `server/test/`, rangé par thème. Pour qui touche au code.

**Dans cette page** : [deux suites](#deux-suites-et-un-filet) · [lancer les tests](#lancer-les-tests) · [le smoke](#le-test-de-bout-en-bout) · [les trois aides](#les-trois-aides) · [écrire une épreuve](#écrire-une-épreuve) · [les pièges](#les-pièges) · [les fichiers par thème](#les-fichiers-de-test-par-thème)

## Deux suites et un filet

- **`npm run smoke`** démarre de vrais serveurs sur des bases jetables et rejoue une soirée entière : la référence du chemin normal.
- **`npm test`** lance les fichiers de `server/test/` : ce qu'une soirée rejouée ne provoque jamais — pannes, courses, messages malformés, redémarrages — et les règles pures, les écrans rendus en HTML. Chaque fichier qui a besoin d'un serveur démarre le sien, jetable : aucun ne partage rien avec un autre.

**Un nouveau comportement arrive avec son test dans `server/test/`, qui échoue avant la correction ; le smoke ne s'allonge plus.** C'est un seul scénario : une soirée jouée au milieu fausse tout ce qui suit, et le symptôme ne désigne jamais la section fautive. **Et jamais une assertion supprimée ou désactivée pour la faire passer** (`CLAUDE.md`) : aucun fichier n'a de `skip`, de `only` ni de `todo`.

Aucune dépendance de plus (`node:test`, `node:assert`), ni linter, ni formateur, ni mesure de couverture. Aucun test ne lance de navigateur : regarder un écran est le travail des [scripts de rendu](../reference/commandes.md#photographier-lapplication).

## Lancer les tests

### `npm run verify`

`npm run check && npm run test && npm run build && npm run smoke`, arrêté à la première étape qui échoue — **avant chaque commit**. Environ neuf minutes sur quatre cœurs (8 min 51 le 1er novembre 2026), dont six et demie de tests, 70 s de smoke, 20 à 45 s de typecheck, 5 à 20 s de build ; c'est `server/test/` qui grandit. Il en prenait quatorze et demie, dont 12 min 05 de tests, avant que les tests passent à huit fichiers à la fois (le même jour).

La CI (`.github/workflows/ci.yml`, « Vérification ») ne tenait plus sur une machine : de 8 min (5 octobre 2026) à 14 min 46 (1er novembre), dont 12 min 20 de tests, et sa borne de quinze minutes a coupé le smoke d'une PR qui ajoutait des tests. Depuis le 1er novembre 2026, elle se répartit sur cinq machines à la fois, après un `npm ci`, sur Node 22 :

- **quatre tranches de tests** (`tests 1/4` … `tests 4/4`, `node scripts/tests.mjs --tranche=2/4`), deux à trois minutes chacune : chaque fichier dans une tranche et une seule ; une tranche qui échoue laisse les autres finir ;
- **le typecheck, le build et le smoke** à la suite sur la cinquième (`typecheck, build et smoke`) ;
- **`verifier`**, la vérification d'avant, qui garde son nom : elle attend les cinq, et ne passe que s'ils sont tous passés — jugée même quand l'une échoue ou est annulée (`if: always()`), car une vérification sautée passe pour réussie aux yeux de GitHub (`server/test/tranches-des-tests.test.ts`).

Chacune a quinze minutes au plus, un filet contre l'exécution qui pend. Elle tourne à chaque poussée sur `main`, à chaque PR, ou à la main, et une exécution plus récente de la même branche annule la précédente. Le dépôt est public : ces machines ne coûtent rien.

### `npm test`

`server/scripts/tests.mjs`, lancé depuis `server/` :

- **la liste** : tous les `test/*.test.ts`, triés par nom — faite par le script, car Node 20 ne développe pas le motif ;
- **un seul `node --test`** (`--import tsx`) : chaque fichier dans son processus, **deux à la fois par cœur**, seize au plus (`--test-concurrency`, depuis Node 20.10) — près de la moitié de la suite attend de vraies minuteries sans rien calculer (l'ouverture d'une question, le calme avant sa révélation, la grâce) : le 1er novembre 2026, sur quatre cœurs, trois fichiers à la fois (le défaut de Node, un de moins que de cœurs) prenaient 12 min 05 pour 21 min de processeur, huit à la fois 6 min 21, près du plancher de ce processeur ;
- **`--tranche=2/4`** ne lance que la deuxième tranche sur quatre — le fichier de rang i, dans l'ordre des noms, va à la tranche i modulo 4 —, et **`--liste`** écrit les fichiers qu'il lancerait, sans en lancer aucun : la CI s'en sert ;
- **120 s au plus par épreuve — et, en Node 22, par fichier entier** (`--test-timeout=120000`) : un fichier qui approche la minute et demie se coupe par thème, comme `server/test/credits.test.ts` est né de `server/test/cloture.test.ts` ;
- **un point par épreuve** (`--test-reporter=dot`) quand `CLAUDECODE` est posé — Claude Code le pose, et d'une commande qui échoue il ne lit que 10 000 caractères des 30 000 premiers : le TAP de toute la suite faisait 500 Ko, l'épreuve en échec n'y était jamais. Un terminal et la CI gardent le compte rendu de Node ;
- **en CI, les échecs redits à la fin** (`CI` posé) : le TAP reste, et un second compte rendu, en points, redit après le décompte chaque épreuve en échec, en entier — GitHub ne rend que les cinq mille dernières lignes d'un journal, et le TAP de la suite en fait quinze mille : le 17 octobre 2026, deux exécutions rouges n'ont pas pu dire quelle épreuve avait échoué (`server/test/compte-rendu-des-tests.test.ts`) ;
- **son code de sortie** est celui de `node --test` ; tué par un signal, 1.

Un seul fichier, ou une seule épreuve, depuis `server/` :

```bash
node scripts/tests.mjs test/miroir.test.ts                                  # les délais de npm test
node --import tsx --test --test-reporter=spec test/miroir.test.ts           # tous les journaux, sans délai : peut pendre
node --import tsx --test --test-name-pattern="panne" test/miroir.test.ts    # les épreuves dont le titre correspond
```

### Le test de bout en bout

`npm run smoke` lance `server/scripts/smoke.ts` : un seul `try`, et la première assertion fausse écrit `❌` et sort en code 1 — rien de ce qui suit n'est joué. Au bout, « ✅ Smoke test OK — 41 étapes ». Il neutralise l'Éclat, ferme les calendriers de saison (des soirées, des expéditions, du Cabinet), démarre huit serveurs (administrateur `antoine` / `smoke-pass-1`, espace `smoke`) et laisse ses dossiers `quizz-smoke-*` et `quizz-legacy-*` dans le dossier temporaire du système.

| § | Ce qu'elle joue |
|---|---|
| 0 à 0 ter | La liste collée, l'écart d'horloge (`bestSample`), niveaux et finitions, déplacer et insérer des questions |
| 1, 1 bis | L'écran commun : mauvais mot de passe, écriture sans l'en-tête maison, socket sans session ; cinq présentations refusées coupent la connexion ; trois identités par connexion |
| 2 à 8 | Deux invités, un quiz, les réponses et la rapidité, le classement ; la question suivante, l'accusé (`invalid`, `no-party`), le souffle et `too-late` ; la reconnexion par le jeton ; la fin du quiz |
| 9 à 10 bis | L'API derrière la session ; les comptes ; deux espaces qui ne se voient pas ; les photos ; la suppression d'un compte |
| 11 à 15 bis | Brouillon, quiz créé, joué, supprimé ; l'estimation, le retardataire, l'estimation absurde |
| 16 à 20 | La pause, le changement d'avis, le ×2, l'annulation, l'enchaînement ; renommer, exclure ; un prix de caractère ; le ménage des photos ; la photo à mémoriser |
| 21 à 23 | Les équipes à la moyenne ; statistiques et prix ; le bilan et l'export ; un redémarrage sur disque effacé, deux parties en cours |
| 30 | L'historique : ranger, renommer, « Nouvelle soirée », exporter, retirer |
| 31 à 35 | Chacune son serveur : une base d'avant les comptes ; la marge réseau et `time:sync` ; les profils jusqu'à « Clore la soirée » ; l'entrée et les homonymes ; une seule porte pour la console |

Les sections 24 à 29 sont devenues des fichiers de `server/test/`.

## Les trois aides

Trois modules de `server/test/` ne sont pas des tests et servent à tous. D'autres servent un seul thème, chacun sa ligne [plus bas](#les-fichiers-de-test-par-thème) : `server/test/push.ts`, `server/test/garde-des-connexions.ts`, `server/test/chemin-des-imports.ts`, `server/test/teintes.ts`, et ceux du Cabinet de curiosités — `server/test/cabinet-banc.ts`, `server/test/cabinet-plans.ts`, `server/test/calibrage-du-cabinet.ts`, `server/test/cartes-des-rencontres.ts`.

### Le banc

`server/test/banc.ts` démarre **un vrai serveur sur deux bases jetables** — un dossier `quizz-banc-*` avec `locale.db` et `permanente.db`, un fichier `file:` qui tient le rôle de Turso — et donne de quoi lui parler.

- `demarrer(options)` passe ses options au serveur (`QuizServerOptions`, `server/src/server.ts` : `clientDist`, `baseDeLaCampagne`, `horlogeDuJour`, `miroir`, `rappels`…) et rend `{ url, server, dir, dbPath, quizDbUrl, redemarrer, close }`. `redemarrer({ disqueEfface: true })` rejoue le réveil de l'hébergeur — la base locale effacée, la permanente gardée, le même port ; `close()`, dans un `after()`, ferme tout et efface le dossier.
- Parler : `connecter`, `instantane` (le dernier instantané reçu qui convient, ou le prochain), `emitAck` (l'accusé, 5 s au plus), `attendre` (un événement, 8 s au plus), `ecrire` (avec l'en-tête `X-Requested-With: quizz`), `cookieDe`, `connexionAnimateur`, `inscrireProfil`.
- Préparer : `qcm`, `estimation`, `creerQuiz`, `ecranCommun`, `invite` (anonyme, profil, jeton qui se re-présente, hors classement), `lancerQuiz` (la première question trois secondes après), `patienter`, et `baseDEssai(n, …)`, une petite base de campagne valide.
- Son administrateur : `antoine` / `banc-pass-1`, espace `banc`. Il ferme les calendriers de saison dès son import — des soirées, des expéditions, du Cabinet ; il ne touche pas à l'Éclat.

Les scripts de rendu et `server/scripts/mesure-pages.ts` démarrent leur serveur par lui.

### La salle à horloge manuelle

`server/test/salle.ts` joue **le moteur seul** : le vrai `GameEngine`, le vrai module du quiz, les vrais registres sur une base SQLite en mémoire, une diffusion qui retient tout ce qui part, et une horloge qu'on avance à la main (`horloge()`, les `mock.timers` de `node:test`). Pour viser un instant qu'un vrai serveur ne laisse pas choisir — le souffle avant la révélation, une pause, un intertitre. Ses gestes : `inscrire`, `rejoindre`, `deconnecter`, `exclure`, `lancer`, `commande`, `visee`, `repondre`, `vueDe`, `vueHote`, `fermer`. `server/test/moteur.test.ts` s'en sert.

### Le relais

`server/test/relais.ts` est un relais TCP devant le serveur ; `trouNoir()` gèle les connexions ouvertes dans les deux sens, fermeture comprise, et laisse passer les suivantes. C'est le téléphone sur un wifi sans internet, qui se croit relié jusqu'au battement de cœur manqué (dix secondes plus huit). `server/test/liaison-morte.test.ts` s'en sert, devant le vrai module du client (`client/src/socket.ts`) chargé dans Node.

## Écrire une épreuve

1. **Trouve le fichier de son thème** ([la liste](#les-fichiers-de-test-par-thème)) ; un thème neuf a le sien.
2. **Choisis l'aide** : le serveur entier (routes, temps réel, bases, redémarrage) → le banc ; un instant du moteur → la salle ; une liaison morte → le relais ; une règle pure (`shared/`, une dérivation de `server/src/core/`) → un appel direct ; un écran → son composant rendu en HTML.
3. **Vois-la échouer** sur le code d'avant la correction. Son titre dit ce qui doit tenir ; le commentaire de tête du fichier dit pourquoi — le bug évité, la décision.
4. **Lance le fichier seul**, puis `npm run verify`.

Sur un serveur jetable, la forme de `server/test/banc.test.ts` :

```ts
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { attendre, connexionAnimateur, creerQuiz, demarrer, ecranCommun, emitAck, invite, lancerQuiz, qcm, type Banc } from './banc'

let banc: Banc
before(async () => {
  banc = await demarrer()
})
after(() => banc.close())

test('la réponse d’Alice est accusée, puis révélée', async () => {
  const cookie = await connexionAnimateur(banc.url)
  const quiz = await creerQuiz(banc.url, cookie, [qcm('On y est ?')])
  const host = await ecranCommun(banc.url, cookie)
  const alice = await invite(banc.url, 'Alice')

  const sessionId = await lancerQuiz(host, quiz)
  await attendre(alice.socket, 'session:view', (p: any) => p.view.phase === 'question', 'la question')
  const ack = await emitAck<any>(alice.socket, 'player:action', { sessionId, action: { type: 'answer', choice: 0 } })
  assert.equal(ack.ok, true, 'toute réponse reçoit un accusé')

  // Seule, sa réponse déclenche la révélation après le souffle.
  const revelee = await attendre<any>(alice.socket, 'session:view', p => p.view.phase === 'reveal', 'la révélation')
  assert.ok(revelee.view.yourPoints > 0)
})
```

Sur le moteur seul, la forme de `server/test/moteur.test.ts` :

```ts
import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { horloge, qcm, salle } from './salle'

let h: ReturnType<typeof horloge> | null = null
afterEach(() => {
  h?.arreter()
  h = null
})

test('la révélation attend le souffle', () => {
  h = horloge()
  const s = salle([{ id: 'q', title: 'Le moteur', questions: [qcm('Un ?')] }])
  s.inscrire('Alice')
  s.lancer(h.avancer)
  s.repondre('Alice', { type: 'answer', choice: 0 })
  h.avancer(699)
  assert.equal(s.st.phase, 'question')
  h.avancer(1)
  assert.equal(s.st.phase, 'reveal')
  s.fermer()
})
```

Un écran se teste rendu : pose `React` sur `globalThis` avant d'importer le composant (`await import(…)`) — sous `tsx`, le JSX du client appelle un `React` global —, puis `renderToStaticMarkup` (`react-dom/server`), et lis le HTML.

## Les pièges

- **`npm test` passe avant le build** : `client/dist/` n'existe pas encore (CI) ou date d'avant la retouche. Un test qui lit une page servie donne `clientDist` à son banc (`server/test/portes.test.ts`, `server/test/page.test.ts`).
- **Deux minutes par fichier**, pas seulement par épreuve. La commande `spec`, sans délai, peut pendre.
- **Un processus par fichier** : une affectation statique (`ProfileStore.tirageEclat`) ne fuit pas d'un fichier à l'autre, mais d'une épreuve à l'autre du même fichier si elle n'est pas rendue.
- **On compte, on ne chronomètre pas** : une machine chargée ferait échouer qui mesure des millisecondes. `server/test/grande-salle.test.ts` compte vues, écritures et messages, `server/test/jour-charge.test.ts` les allers-retours vers le fichier qui tient lieu de Turso ; les bornes de temps qui restent sont larges — un calcul (`server/test/protocole.test.ts`, au meilleur de trois essais) ou un délai qui doit tomber (`server/test/liaison-morte.test.ts`).
- **L'instantané arrive juste derrière l'accusé** de `host:hello` ou de `party:watch`, souvent dans le même paquet : un écouteur posé après l'accusé le rate. Lis-le par `instantane()`.
- **L'Éclat est un tirage** (`CHANCE_ECLAT`, et ses cousins du jour et du défi) dont le premier fait tomber un palier : un test qui compte l'expérience au point près neutralise `ProfileStore.tirageEclat`, ou il échoue une fois sur quarante. Le smoke le fait, pas le banc.
- **Le calendrier aussi** : close pendant une fête, une soirée ouvrait son légendaire de saison — et le timbre de son année depuis le 1er novembre 2026 —, et la CI aurait rougi dix-neuf jours par an avec Halloween, Noël et le Nouvel An, soixante et onze à partir de 2027 avec les cinq fêtes de plus. Le banc et le smoke ferment chaque calendrier de `server/src/core/saisons.ts` — des soirées (`calendrierDesSoirees`) et du Cabinet (`calendrierDuCabinet`, né le 25 octobre 2026, premier jour d'Halloween : la première œuvre gagnée pendant la fête réveille son gardien ; celui des expéditions est parti avec elles le 16 novembre 2026) ; `server/test/saisons.test.ts`, `server/test/fetes.test.ts` et `server/test/cabinet-saisons.test.ts` rouvrent le leur. Le quiz du jour n'a pas de calendrier : un test qui le joue pendant une fête date ses parties (`horlogeDuJour`). Un calendrier de plus — tout objet `{ periodeDu }` que le module exporte, quel que soit son nom — se ferme aux deux bouts, au smoke avant son premier serveur, ce que `server/test/calendrier.test.ts` vérifie.
- **Un joueur seul ne rapporte rien** : un figurant au moins pour de l'expérience, quatre joueurs pour des hauts faits. Deux bonnes réponses font un réflexe au plus rapide, à la milliseconde : qui compte au point près fait se tromper l'autre.
- **Un banc qui vit plus de vingt secondes lit la vraie base de la campagne** en fond, sauf `baseDeLaCampagne` (souvent `baseDEssai(…)`), que toute épreuve de la campagne donne : celle du dépôt grandit à chaque lot.
- **Simuler une panne** : un déclencheur `RAISE(ABORT)` sur le fichier de la base permanente (`server/test/miroir.test.ts`, `server/test/retrait.test.ts`) ; un démarrage, un SIGTERM ou le paquet construit, en processus enfant (`server/test/exploitation.test.ts`) ; un SIGKILL après une révélation (`server/test/miroir.test.ts`) ; une liaison morte, par le relais.
- **Des invités hors de l'adresse locale** passent par la réserve d'inscriptions (`server/src/core/inscriptions.ts`) : soixante d'un coup par adresse et par espace, puis soixante par minute. L'adresse locale n'a pas de limite.

## Les fichiers de test, par thème

Plus de trois cents fichiers au 26 octobre 2026, quelque trois mille épreuves ; plus de deux cents démarrent un serveur — le banc, ou celui du Cabinet, qui passe par lui. Chaque ligne résume le commentaire de tête du fichier, qui dit le reste — souvent le bug qui l'a fait naître. Un fichier neuf y prend sa ligne dans le commit qui le crée : `server/test/liste-des-tests.test.ts` rougit tant qu'il ne l'a pas.

### L'outillage, la mémoire de Claude, la documentation

- `server/test/banc.test.ts` — le banc lui-même : une question jouée, un réveil sur disque effacé qui ne perd rien.
- `server/test/notes-pour-claude.test.ts` — `CLAUDE.md` sous 200 lignes et 24 000 caractères, l'en-tête `paths:` de chaque règle, la carte, les fichiers cités.
- `server/test/documentation.test.ts` — `README.md` et `docs/` relus contre le code : fichiers cités, liens, sommaire, `npm run`, et la référence des routes, événements, variables, tables, adresses et barèmes.
- `server/test/liste-des-tests.test.ts` — chaque fichier de `server/test/` a sa ligne ici, sous son thème, une seule ; seules les trois aides de tous s'en passent. Le 26 octobre 2026, quatre-vingt-dix-huit n'avaient pas la leur.
- `server/test/compte-rendu-des-tests.test.ts` — le compte rendu de `npm test` en CI : le TAP tel quel, puis chaque épreuve en échec redite en entier après le décompte, là où GitHub la montre encore.
- `server/test/tranches-des-tests.test.ts` — la CI en quatre tranches ne perd rien : chaque fichier de `server/test/` dans une tranche et une seule (`--tranche`, `--liste`), chaque tranche lancée par la CI, et `verifier` rouge dès qu'une tranche ou le bout en bout l'est.
- `server/test/vitrine.test.ts` — la vitrine publiée telle quelle sur GitHub Pages : chaque image et chaque lien dans le site, et l'aperçu d'un lien partagé publié avec la page, à la taille dite, sous 300 Ko.
- `server/test/calendrier.test.ts` — la suite ne dépend pas du jour où elle tourne : chaque calendrier de saison fermé au banc et au smoke, ouvert partout ailleurs.
- `server/test/emojis.test.ts` — aucun emoji postérieur à Unicode 12 dans le client, `shared/`, `server/src/` et `server/content/`.
- `server/test/divins.test.ts` — les Divins rares, jugés sur ce que leur joueur a fait seul ; leurs règles hors du navigateur, des réponses d'API, de l'étagère et de la documentation ; au quiz du jour, sur un serveur jetable : annoncés à leur seul joueur, rangés une fois, jamais redescendus. Ceux du défi et des sentiers se jouent avec leurs parties (`campagne-defi.test.ts`, `sentiers-trophees.test.ts`). Les douze dont la règle attend son bijou se jouent la porte du catalogue ouverte (`ProfileStore.divinAuCatalogue`) : au quiz du jour ici même, et dans les trois fichiers qui suivent.
- `server/test/divins-campagne.test.ts` — les Divins de la campagne solo, la porte du catalogue ouverte, sur un serveur jetable : à la fin d'une série, d'une révision du carnet, d'une journée de campagne, d'une épreuve de sentier ; annoncés à part des trophées, rangés sous leur partie, une seule fois ; rien à qui ne tient pas la règle, ni par un raccourci.
- `server/test/divins-duels.test.ts` — ceux des duels : à la fin d'un duel classé ou au dé, et sur la page du duel pour celui qui l'a lancé, à sa première lecture seulement ; rien avant la dernière réponse, rien pour le battu ; une tentative que la fermeture du duel arrête range ce qu'elle tenait, sans annonce.
- `server/test/divins-au-dela.test.ts` — celui du Cabinet, à la fin d'une traversée, et ceux qui se jugent d'un mode à l'autre (`ProfileStore.divinsAuDela`) : quelle que soit la partie qui finit, jamais deux fois.
- `server/test/divins-puits.test.ts` — celui du puits du Sphinx (le 29 novembre 2026) : sa règle en dérivation pure, puis par les routes du puits sur un serveur jetable — il descend dans la fin de la corde qui le mérite, avec son récit, rangé sous elle, à part de ses trophées ; jamais à l'atelier ; et il ne redescend pas.
- `server/test/tablee.test.ts` — le banc des agents : `toucher --a` là où l'on vise (une décimale à la française refusée), un curseur qui ne se tape pas, la lettre seule qui vise sa touche et jamais « Quitter » (`nomDUnSigneSeul`), la photo qui attend les images qu'elle montre — la page entière, ses paresseuses comprises, éprouvée sur de fausses images —, la fenêtre ouverte par-dessus une question, que `question` nomme et que `repondre` refuse (éprouvée sur de fausses fenêtres), le dé et ses tirages au journal, ce que la régie en branche, la chronologie des dés ; chaque geste de la régie dit dans l'aide du pilote et dans les consignes ; les personnages du Cabinet qui ignorent des choses, leur domaine lu au sujet quand la manche tait sa catégorie ; la marche de chaque chose à savoir, lue au plan figé d'une partie jouée sur un vrai serveur (`bancDuCabinet`) — l'acte de sa question au nouveau Filet ; les seuils du dé recalculés du modèle du calibrage — ceux des consignes au joueur « tablée », ceux d'Ophélie à l'occasionnel.

### La soirée : le moteur, le quiz, les équipes

- `server/test/moteur.test.ts` — le moteur horloge à la main : arrivées, absents, pauses, enchaînement, intertitres.
- `server/test/bareme.test.ts` — le barème d'une réponse : l'estimation à l'écart, le bonus de rapidité.
- `server/test/variantes.test.ts` — « plusieurs », l'ordre, « Qui dans la salle ? », l'estimation en direct.
- `server/test/hasard.test.ts` — les réponses mélangées une fois, la copie jouée fait foi.
- `server/test/programme.test.ts` — le programme de la soirée et sa finale ×2.
- `server/test/enchainement.test.ts` — l'enchaînement réglé, d'un quiz à l'autre.
- `server/test/equipes.test.ts` — une seule règle de verdict des équipes, la moyenne par question.
- `server/test/equipes-choisies.test.ts` — de deux à six équipes d'un coup ; le retardataire compte dès le podium.
- `server/test/classement-en-cours.test.ts` — sa place au fil du quiz, ses voisins, sans coût pour la salle.
- `server/test/gestes.test.ts` — les petits gestes de la gestion des quiz.
- `server/test/regie.test.ts` — la télécommande du chef ; jamais la bonne réponse avant la salle.
- `server/test/chef-hors-classement.test.ts` — « J'anime seulement » : rien du chef ne compte.
- `server/test/resultats.test.ts` — qui gagne, qui reçoit quel prix.
- `server/test/scene.test.ts` — la scène des écrans d'animateur, tenue par le serveur.

### La salle : le temps réel, les invités, le chef

- `server/test/protocole.test.ts` — les gestes disent ce qu'ils visent ; le coût des diffusions à trois cents invités.
- `server/test/gel-en-fin-de-question.test.ts` — un gel de la boucle à la fin d'une question : la réponse partie à temps, arrivée pendant le gel, compte ; le chronomètre en retard passe un tour de boucle, et une pause arrivée pendant ce tour l'éteint.
- `server/test/temps-reel.test.ts` — messages malformés, identité périmée, exclusion en pleine question, une salle derrière une box.
- `server/test/garde-fous.test.ts` — aucune commande `host:*` d'un téléphone ou d'un autre espace ; chronomètres réarmés.
- `server/test/poignee-de-main.test.ts` — un geste d'animateur relit la session de sa poignée de main.
- `server/test/grande-salle.test.ts` — le coût d'une réponse, d'une veille, d'une arrivée, compté.
- `server/test/au-geste.test.ts` — qui fait le geste se voit tout de suite.
- `server/test/salle-des-telephones.test.ts` — les téléphones ne reçoivent que ce qui change de la salle, et chacun retombe exactement sur celle de l'écran commun, même celui qui vient de recevoir la sienne ; pendant un quiz, les points de la soirée attendent son podium.
- `server/test/liaison-morte.test.ts` — un geste dans une liaison morte : sonde, réouverture, renvoi.
- `server/test/rafales.test.ts` — les verrous des portes de connexion sous une rafale d'essais.
- `server/test/remise.test.ts` — un prix remis une fois, même cliqué deux fois.
- `server/test/reprise-rafale.test.ts` — « Rendre sa place » en rafale.
- `server/test/telephone-perdu.test.ts` — le téléphone mort : ne plus l'attendre, rendre sa place.
- `server/test/salle-attente.test.ts` — les puces de la salle d'attente ne se redessinent que si elles changent.
- `server/test/salle-vide.test.ts` — une question close sans réponse n'enchaîne pas seule.
- `server/test/salons.test.ts` — le salon d'un profil et son code à six chiffres.
- `server/test/barre-du-chef.test.ts` — la barre du chef qui joue, par une seconde liaison.
- `server/test/chef-entree.test.ts` — le chef entre sans « Entrer dans la soirée ».
- `server/test/equipes-du-chef.test.ts` — les équipes au téléphone du chef.
- `server/test/equipes-preparees.test.ts` — les équipes préparées avant d'ouvrir le salon.
- `server/test/fin-de-quiz-chef.test.ts` — « Le podium » puis « Quiz suivant ».
- `server/test/tele-salle.test.ts` — la télé branchée par un code, pur écran de salle.
- `server/test/homonymes.test.ts` — « Camille (2) » compare l'avatar qu'on voit — le légendaire, le portrait, le compagnon ou le Divin porté, sinon l'emoji —, jamais la finition, l'Éclat ni la bordure.

### L'écran commun et ce que voient les téléphones

- `server/test/ecran.test.ts` — la taille des réponses, les marches du podium, la feuille de style.
- `server/test/petit-ecran.test.ts` — le téléphone à 320 px et au texte agrandi.
- `server/test/son.test.ts` — le premier geste ouvre le son de la télé.
- `server/test/console.test.ts` — les chiffres de la console.
- `server/test/accessibilite.test.ts` — ce qu'entend un lecteur d'écran.
- `server/test/toucher.test.ts` — la réponse se prend au lever du doigt.
- `server/test/entourage.test.ts` — anecdote, note, photo de révélation, intertitre : rien aux téléphones avant l'heure.

### La fin de soirée et les archives

- `server/test/cloture.test.ts` — « Clore la soirée », « C'était un essai », ce que l'historique garde.
- `server/test/credits.test.ts` — ce qu'une soirée crédite, la relecture de l'historique.
- `server/test/cloture-auto.test.ts` — la fin du programme : « Terminer la soirée ».
- `server/test/cloture-reprise.test.ts` — une clôture refusée puis reprise.
- `server/test/une-fin.test.ts` — une fin de soirée à la fois.
- `server/test/fin-allegee.test.ts` — la fin de soirée épurée, sans rien perdre, au format de toutes les fins : le tableau de bord, « Ce que tu gagnes », les trophées, deux boutons, « Plus ».
- `server/test/fin-de-soiree.test.ts` — record battu, objectifs proches, prix dans la collection.
- `server/test/fin-gardee.test.ts` — la fin gardée par le téléphone, jamais le récit d'un Divin.
- `server/test/entre-deux-soirees.test.ts` — la fin ne se rouvre qu'au retour sur la page.
- `server/test/pages-de-soiree.test.ts` — souvenir, bilan, historique public et leur flèche.
- `server/test/historique-compte.test.ts` — l'historique dans « Mon compte ».
- `server/test/liens.test.ts` — les liens d'une archive ne changent jamais.
- `server/test/retrait.test.ts` — retirer une soirée reprend ses crédits, même si la base hoquette.
- `server/test/soiree.test.ts` — le nom d'une soirée tiré une fois, les prix décidés à la clôture.

### Les journaux, le miroir, le démarrage

- `server/test/miroir.test.ts` — panne de Turso, processus tué après une révélation, effacement distant raté.
- `server/test/demarrage.test.ts` — les allers-retours du réveil, comptés.
- `server/test/relecture.test.ts` — les constats de la relecture des quarante-quatre commits.
- `server/test/enregistrement.test.ts` — deux appareils sur un même quiz : un 409 au lieu d'écraser.
- `server/test/categories.test.ts` — la catégorie d'une question, de l'éditeur à la fiche du joueur.
- `server/test/appels-en-route.test.ts` — un appel à la base distante qui ne revient jamais (`clientBorne`) : borné de bout en bout, le suivant part d'un client neuf, et plus rien ne fige ce qui l'attendait.
- `server/test/connexions-de-la-base.test.ts` — les connexions vers Turso comptées — ouvertes, refermées par la base, tombées en route —, l'entretien qui les garde chaudes (`QUIZ_DB_KEEPWARM`) et la garde à l'heure de Node après un gel de la boucle, par le `fetch` de Node.
- `server/test/garde-des-connexions.ts` — pas un fichier de tests : ce que tout transport vers la base permanente doit tenir, déclaré pour un transport (`testerLesConnexions`), que le fichier précédent et le suivant jouent.
- `server/test/transport-leger.test.ts` — le transport léger (`QUIZ_DB_TRANSPORT=leger`) : la garde des connexions entière, puis ce qui lui est propre.
- `server/test/patience-des-connexions.test.ts` — la patience des connexions (`QUIZ_DB_PATIENCE_MS`, le transport léger) : une rafale sur une connexion gardée l'attend au lieu d'en ouvrir une chacun, rien à attendre à froid, une connexion longtemps occupée ne retient personne au-delà de la patience, deux attentes au plus par connexion ; la variable lue, et `/healthz` qui la dit.
- `server/test/hrana.ts` — pas un fichier de tests : un faux Turso dans le processus du test, le protocole Hrana 2 en JSON adossé à un fichier SQLite — l'exécution, les lots et leurs conditions, le SQL rangé d'avance — et ses réponses retenues jusqu'à ce qu'on les relâche (`retenir`), pour compter ce qui est en vol quelle que soit la charge de la machine ; et les droits d'un jeton (`droits`), à la façon des droits fins de Turso, ce qu'ils refusent noté (`refusees`).
- `server/test/client-minimal.test.ts` — le client minimal (`QUIZ_DB_CLIENT=minimal`) comparé à libsql, chacun sur son faux Turso : chaque sorte de valeur liée et relue, les erreurs de la base, les lots et leur rang qui échoue, ce qui part sur le fil, vingt allers-retours en vol au plus, sa requête partie déjà prête par le transport léger — sans un `Request` fabriqué —, et la variable qui le choisit.
- `server/test/gels.test.ts` — ce qui gèle la boucle (`core/gels.ts`) : un gel provoqué se relève avec ce qui tournait pendant — ni ce qui avait fini, ni ce qui attendait en pause —, le relevé de l'heure les range, la page les dit sur la semaine, et chaque porte du serveur — une route, un message du temps réel, un chronomètre — se nomme sans un identifiant.
- `server/test/gels-nommes.test.ts` — ce qui tournait sans nom se nomme (`sousLeNom`, `pendant`) : les étapes lourdes d'une traversée du Cabinet — ses tas, le tirage d'une épreuve, la fin de sa partie, sa conclusion, ses trophées —, les tas préparés derrière sa page, le tour du flux du QG, le relevé du serveur, la tournée du rappel du soir et le point du matin.

### L'exploitation

- `server/test/exploitation.test.ts` — le démarrage en processus enfant : le paquet, le SIGTERM, la sauvegarde.
- `server/test/sauvegarde-automatique.test.ts` — la sauvegarde de chaque nuit sur GitHub (`.github/workflows/sauvegarde.yml`), dans un dépôt public : un jeton qui ne peut que lire et noter sa sauvegarde suffit (un faux Turso à ses droits, `test/hrana.ts`), et le fichier tient ses promesses — la nuit ou à la main depuis `main` seulement, les actions par leur empreinte, ni cache ni scripts d'installation, les secrets dans une seule étape, ce que dit la commande hors du journal public, seuls des fichiers chiffrés qui partent.
- `server/test/portes.test.ts` — le statut, l'aperçu et l'indexation d'une adresse.
- `server/test/petites-portes.test.ts` — les petites portes du téléphone et de la console.
- `server/test/ressenti.test.ts` — ce que `/healthz` dit du ressenti.
- `server/test/base-preparee.test.ts` — la base de la campagne vérifiée une fois au build et relue telle quelle au réveil, le dossier relu quand elle ne le dit plus ; ce que le build a calculé de chaque question — ses sujets, sa famille, les cribles du Cabinet — relu avec elle, et repris par chaque lecteur au lieu d'être refait.
- `server/test/ramasse-miettes.test.ts` — le ramasse-miettes réglé par la commande de démarrage, que `NODE_OPTIONS` refuse, et `/healthz` qui dit s'il a pris.
- `server/test/bilan-de-la-production.test.ts` — le bilan de la production (`server/scripts/bilan-de-la-production.ts`) sur des heures inventées : chaque moment lent de cinq minutes avec ce qui y coïncidait — le gel et son nom, Turso, les connexions neuves, l'attente lassée —, les routes les plus lentes sur assez d'appels, les attentes de plus de deux secondes même rares, rien hors de la fenêtre, la patience, l'arrêt net, et le message d'une erreur seulement à la demande.

### Le client : chargement, entrée, navigation, mots

- `server/test/chargement.test.ts` — les fichiers du paquet servis déjà compressés ; un téléchargement abandonné en route n'est pas une erreur serveur.
- `server/test/client.test.ts` — ce que le téléphone dit quand un appel échoue.
- `server/test/connexion-claire.test.ts` — trois gros boutons, « Jouer sans compte » d'abord ; un profil qui naît, et chaque refus sous le champ qu'il vise ; un titre de premier niveau à chaque écran de connexion.
- `server/test/depart.test.ts` — ce que la page demande dès son arrivée.
- `server/test/accueil-au-reveil.test.ts` — l'accueil d'un profil au réveil du serveur : sa première lecture et la console attendent le réveil, puis un échec se dit, « Réessayer » dessous — jamais l'accueil d'un invité.
- `server/test/navigation.test.ts` — le liant entre les pages.
- `server/test/page.test.ts` — la page nommée par le serveur avant tout script.
- `server/test/medaillons.test.ts` — les dessins chargés à la demande.
- `server/test/mots.test.ts` — les noms des prix et leurs clés.
- `server/test/chiffres.test.ts` — la précision des QCM, le coup d'œil des estimations.
- `server/test/design.test.ts` — le système de design.
- `server/test/feuilles.test.ts` — une feuille, une carte ou un dialogue ouvert : la page de dessous ne défile plus, rien ne clignote à l’ouverture, rien ne se lit au travers, sous aucun thème, et le décor du thème se retire le temps qu’elle reste ouverte ; une feuille est une vraie fenêtre (le focus dedans, gardé quand on appuie sur son voile, le reste inerte, Échap).
- `server/test/hauteur-des-pages.test.ts` — une page prend l'écran, pas plus : la coquille retranche la barre du menu et le bandeau du service de sa hauteur — une page à menu défilait toujours d'une barre, même à moitié vide, et toute page de la hauteur du bandeau — ; ce qu'elle retranche est le retrait même que le corps se pose, et la barre du menu le pose avant que la page ne se dessine ; une hauteur qui lit une variable se replie sous `@supports`, jamais en seconde déclaration ; l'accueil, le carrefour du profil, une question et le QG gardent la main ; et sous le bandeau, le temps du chargement, rien ne bouge quand la page le reprend. Ce qui défile se mesure au navigateur (`server/scripts/rendu-carrefour.ts`).
- `server/test/marge-du-bout.test.ts` — la marge du bas d'une coquille se resserre : une page dont le contenu tient ne défile plus pour elle — la révélation d'une soirée, « Pas cette fois », une étape de parcours défilaient de 20 à 28 pixels de vide. Ses deux pièces, sous `@supports` — le ressort, qui reprend la marge et la rend quand la colonne a de la place ; la rallonge, qui la rend au bout d'une page plus longue que l'écran — ; ce que chaque marge rend, moins l'encoche et la barre du chef ; l'écart de chaque colonne, que le ressort reprend à la même valeur et dans le même ordre ; les coquilles qui gardent leur marge telle quelle (une question, le pied du Cabinet, l'accueil, le carrefour du profil…) ; et toute règle de plus qui pose la marge du bas ou la hauteur d'une coquille. Ce qui défile se mesure au navigateur (la sonde de `retours/2026-11-10/ecrans/reproductions/`).
- `server/test/calques-des-listes.test.ts` — dans une liste, rien ne garde un calque de la carte graphique : une ligne de classement rend le sien une fois entrée, un légendaire ne penche que là où on le prend en main — au téléphone, sous un thème peint, la ligne d'un joueur ne se dessinait plus.
- `server/test/sans-lissage.test.ts` — le point sans lissage d'un avatar dessiné, qui fait peindre son calque sans multi-échantillonnage — sur un téléphone Android, le classement du jour partait en friture —, et les essais `?sans=…` qui ôtent une pièce des avatars d'une liste le temps d'une page.
- `server/test/typographie.test.ts` — élision, rang, espaces insécables ; les milliers d'un nombre écrit dans un texte, collés sans coller une année, une suite ni un téléphone, et chaque texte du contenu livré relu.
- `server/test/chemin-des-imports.ts` — pas un fichier de tests : ce qu'une page télécharge avec elle, ses imports statiques de proche en proche, que partagent ceux qui gardent un chemin léger.
- `server/test/teintes.ts` — pas un fichier de tests : les couleurs de chaque thème lues dans sa feuille et le contraste qu'on en tire, une seule copie pour `server/test/design.test.ts` et `server/test/cabinet-ecran.test.ts`.

### Les comptes, l'administration, le QG

- `server/test/admin-seulement.test.ts` — toute route d'administration refuse l'animateur et la télé.
- `server/test/administration.test.ts` — l'administration devenue le QG.
- `server/test/appairage.test.ts` — brancher la télé par un code.
- `server/test/emprunts.test.ts` — ce qu'une session d'emprunt ne peut pas faire.
- `server/test/espaces.test.ts` — ce que les espaces partagent sans le savoir.
- `server/test/profil-unique.test.ts` — un seul profil par personne.
- `server/test/profils-admin.test.ts` — chercher, supprimer un profil.
- `server/test/securite.test.ts` — retour après connexion, essais ratés, politique de contenu.
- `server/test/qg.test.ts` — le direct et la vue d'ensemble du QG ; ses chiffres un compte par tranche, les mêmes qu'en un bloc (`chiffresDeLaVue`) ; l'état du service en voyants (`etatDuService`) ; le poste de commande rendu.
- `server/test/qg-periodes.test.ts` — les périodes du poste de commande : leurs seaux — le jour de vingt-cinq heures compris —, leurs totaux, la période d'avant arrêtée au même instant, l'écart qui se dit en chiffre sous vingt ; et tout l'historique — un seau par jour, puis par semaine depuis le lundi, puis par mois, une personne une fois sur plusieurs jours, les trente jours sans mémoire dits comme « 30 j », un jour de la mémoire lu comme le même jour des journaux.
- `server/test/journal.test.ts` — le journal des gestes de l'administrateur.
- `server/test/qg-soirees.test.ts` — les soirées au QG.
- `server/test/qg-serveur.test.ts` — la santé du serveur sur sept jours.
- `server/test/qg-serveur-semaine.test.ts` — la semaine du serveur gardée : lue une fois, six heures par six en rendant la main, sans perdre ni doubler une heure, puis seulement les lignes récrites depuis — marge comprise —, ce que la base rend compté ; une remise à jour en route attendue, les versions des règles des alertes et le quota des alertes lus sans la page, et la relecture entière d'un rendu qui écrit sa semaine sous le serveur.
- `server/test/qg-serveur-routes.test.ts` — le serveur sur une heure, un jour ou une semaine : chaque route relevée heure par heure et les tranches de cinq minutes, la table des routes et ses centiles pondérés, les versions comparées et les routes qu'elles ralentissent, au banc.
- `server/test/qg-joueurs.test.ts` — la page des joueurs : les actifs du jour, de la semaine et du mois, la fidélité, les segments, les cohortes, quand on joue et d'où viennent les profils — les dérivations pures, puis au banc la mémoire longue écrite une fois par jour fini, ses lectures comptées et leurs plans par index, un redémarrage, une version qui monte, un profil supprimé.
- `server/test/qg-memoire.test.ts` — la mémoire longue complétée (la version 2) : le serveur d'un jour et ce que ses démarrages couvrent, les confettis jour par jour, chaque jour d'une plage — soirées et nouveaux salons, naissances et lendemain, missions, questions, confettis, serveur —, une ligne d'avant qui se lit sans eux ; puis au banc le rattrapage qui l'écrit, sans un salon dans la page des joueurs, et une version neuve qui garde le serveur des jours. Et le point du matin : sa dérivation — la veille face à son habitude, ce qui s'écarte le plus, la notification de nombres sans un salon, le lundi la semaine face aux quatre d'avant —, son réglage, et au banc l'horloge à la main : rien avant l'heure, la mémoire de la veille écrite par son passage, une notification par jour même après un redémarrage, « Hier, en bref » lu une fois puis gardé, coupé il écrit sans sonner. Enfin la mémoire gardée au-delà d'un an, et tout l'historique du poste de commande qui la lit — d'un aller-retour, une fois, relue quand ce serveur l'a réécrite — sans jamais l'écrire ni la rattraper.
- `server/test/qg-animateurs.test.ts` — les animateurs au QG : le rythme d'un salon au calendrier de Paris (le changement d'heure, deux soirées le même soir, la médiane), son état — sans soirée, une seule, ses premières, à son rythme ou au-delà —, l'entonnoir et ceux qu'il ne juge pas encore, les profils nés en soirée et les premiers pas de la page des joueurs, le carnet et ses segments des annonces ; au banc, la page, ce qu'elle ne dit pas — ni titre ni prénom d'invité —, ce qu'elle lit — les soirées des jours finis une fois par jour, par l'index de leur date —, la fiche d'un titulaire, « Leur écrire » aux seuls titulaires d'un état, l'origine de chaque quiz, et « Les salons » qui dit la dernière soirée plutôt que la dernière console.
- `server/test/qg-temps-reel.test.ts` — l'onglet « Temps réel » de la page du serveur : chaque message relevé sous son nom jusqu'à son accusé, ses refus, ses « trop tard » et ses pannes, les liaisons ouvertes et les chronomètres en retard, une période fondue comme la table des routes, les mots de chaque message du contrat, et au banc une réponse trop tard et une hors partie dites sans un prénom.
- `server/test/qg-telephones.test.ts` — ce que vivent les téléphones des joueurs : la page lue au serveur dans l'adresse (un salon se dit une soirée, le QG ne se mesure pas), une mesure bornée, des heures fondues en une période, au banc l'envoi sans cookie et la page du serveur qui le dit sans un nom, et le code de la mesure jamais dans l'entrée.
- `server/test/qg-alertes.test.ts` — les alertes du QG : seize règles, leurs seuils relus dans leurs bornes, chacune ouverte sur ce qu'elle guette, les incidents ouverts à la première minute et refermés après cinq de calme — redémarrage compris —, le téléphone pour celles qu'on choisit, le soir silencieux, et la page au banc ; la sauvegarde ancienne (jamais faite comprise) et les heures de l'hébergeur — chaque démarrage de son départ à sa fin, le mois au rythme de la semaine, la part de la préproduction d'office hors de la production —, relues une fois l'heure, une lecture tombée gardant la précédente ; la réserve du quiz du jour au plus toutes les dix minutes, et chaque tour nommé pour la sonde des gels.
- `server/test/qg-direct.test.ts` — le direct du QG : les pas de dix secondes en mémoire, la présence des modes sans un nom, le fil des soirées et des routes, le flux au banc — son premier message, ce qui arrive, sa fermeture avec le serveur.
- `server/test/quota-de-turso.test.ts` — le quota de Turso : ce que chaque réponse de Turso dit avoir lu, compté heure par heure par les deux transports, projeté sur trente jours, ses requêtes lourdes nommées, et l'alerte de « À traiter ».
- `server/test/qg-erreurs.test.ts` — les erreurs au QG : le tri relu sur les versions — réglée, revenue, ignorée —, l'alerte qui ne compte que celles à regarder, et la panne d'un mode qui sonne sur le téléphone de l'administrateur, puis son retour, redémarrage compris.
- `server/test/veille.test.ts` — la veille des modes de jeu, l'horloge à la main : quand un mode tombe, quand il est rétabli, ce que la notification dit.
- `server/test/qg-charge.test.ts` — ce que les listes du QG coûtent à Turso : les quiz de tous les espaces d'une seule lecture ; les trente jours de séries et de parties du jour de la vue d'ensemble, une ligne par lecture — le client de Turso décode chaque ligne ; et la vue d'ensemble gardée une minute, partagée par deux onglets, oubliée au premier geste du QG — et pendant une question de soirée au-delà de sa minute, dix au plus, sans jamais retenir la requête ; et la page du puits du Sphinx, d'un lot, un compte par groupe, par l'index qui tient tout ce qu'elle lit — jamais les gestes d'une partie.
- `server/test/qg-jour.test.ts` — le quiz du jour au QG : le tirage question par question, le classement du mois, les séries, le rappel du soir.
- `server/test/qg-effets.test.ts` — l'effet de ce que le QG envoie et les repères de ses courbes : une annonce face à l'habitude de la même audience — à tous, à un segment selon sa règle, en cours, sans mémoire —, une affiche et ses visiteurs revenus, la boutique par ses achats, les repères tirés des gestes et des démarrages, l'avant / après d'un repère — une semaine creuse, un jour sans mémoire, le jour de vingt-cinq heures —, le fil du journal ; au banc, les quatre routes sans un nom et ce qui est fini lu une fois par jour, et « joué après le rappel » compté une fois le soir fini, jamais recompté.
- `server/test/campagne-contredites.test.ts` — ce que les réponses contredisent, au QG : les plus nettes d'abord, et « Reclasser » à la difficulté qu'elles disent.
- `server/test/qg-campagne.test.ts` — la campagne au QG : le mélange d'un palier réglé pour les épreuves qui commencent, jamais celles en cours ; les paliers du jour, le défi sans jamais le tirer, les parcours, les vies.
- `server/test/qg-cabinet.test.ts` — le Cabinet de curiosités au QG : la page dérivée des traversées — leurs issues jour par jour, l'entonnoir, où l'on tombe, les jeux, les cartes, les gardiens, le contenu le plus raté —, le résumé d'une traversée écrit à sa fin ou fait une fois pour celles d'avant, la page et sa garde au banc, « Rendre une traversée bloquée » et ses refus, et les plans de requête de ses lectures.
- `server/test/qg-signalements.test.ts` — la page des signalements : corriger une question du jour — le jour qui l'a posée compris quand la bonne réponse ne change pas, ses points annulés dans le même geste —, reclasser au quiz du jour et en campagne — et les deux partis ensemble, chaque requête attendant son tour de boucle comme une réponse de Turso —, l'issue de chaque geste, l'historique, le merci sur l'accueil du joueur.
- `server/test/qg-contenu.test.ts` — le contenu au QG : les questions jouées de la campagne — leur marche de tirage, ce que la mesure contredit, les leurres posés à la place des leurs — et du quiz du jour — leurs jours fondus par le texte des réponses —, le filtre de l'adresse, le tri et la recherche en tranches à l'ordre d'un tri d'une traite, la carte de la base et le contenu du Cabinet ; au banc, les deux routes — jamais une question de soirée, aucun prénom —, un geste qui les fait relire, et ce qu'elles coûtent : une minute gardée, les jours clos du quiz du jour lus une fois.
- `server/test/fiche-joueur.test.ts` — la fiche d'un joueur et ses gestes.
- `server/test/qg-activite.test.ts` — l'activité au QG, devenue les modes côte à côte : les questions jouées et les parties, mode par mode et jour par jour, et ce que chaque profil a joué ; la page rendue, une ligne de table et une carte par mode ; des soirées des autres, rien que des chiffres.
- `server/test/qg-modes.test.ts` — les modes au QG 2 : côte à côte — la réussite aux seuls QCM, chaque mode de série dit en QCM ou non, la médiane d'une partie finie, le retour à J+7 sur les jours de Paris, le 25 octobre et ses vingt-cinq heures compris, un jour sans joueur, un mode sans partie —, en tranches ; l'entonnoir de chaque mode et les parties finies de chaque période ; au banc, les mêmes lignes que la vue d'ensemble, une question du jour annulée ôtée ; tout l'historique — un jour de la mémoire v3 compté comme le même jour des journaux, sa soirée créditée après minuit comprise, la médiane sur toutes les durées, le retour à J+7 sur tous les jours, une ligne d'avant dite —, puis au banc, la mémoire écrite par son rattrapage et relue par la page ; le gabarit d'un mode rendu, et celui du Cabinet sans ses tuiles.
- `server/test/qg-duels.test.ts` — les duels au QG : jour par jour, les ligues et le classement tels que les joueurs les voient, ceux qui attendent leur adversaire, et « Annuler » un duel qu'il n'a pas commencé.
- `server/test/qg-economie.test.ts` — l'économie au QG : les confettis gagnés et dépensés source par source, ceux qui circulent — égaux aux soldes des profils, au confetti près —, les meilleures ventes, les Éclats et les légendaires portés.
- `server/test/maintenance.test.ts` — le bandeau rouge et les pages fermées le temps d'une réparation, puis bientôt disponibles à leurs seuls testeurs ; chaque porte relue dans le routeur.
- `server/test/annonces.test.ts` — les annonces à tous : un message lu une fois en haut de chaque accueil, des confettis pour chacun en un seul lot, une question à poser, une réponse par profil.
- `server/test/affiches.test.ts` — l'affiche des nouveautés : posée au QG, une par page, montrée sur chaque accueil et « Nouveau » sur le bouton de sa page jusqu'à la visite — notée quand le serveur sert la page, ses confettis offerts une fois, même après un redémarrage —, « Plus tard » qui la range, sa fin, son retrait, une page fermée qui ne compte pas, le Cabinet là où il ne s'ouvre pas, un profil supprimé ; l'affiche et les pastilles rendues, la même affiche sous ses deux formes ; et ce que la feuille ne doit pas perdre en la couchant en bandeau sur un téléphone — le bandeau entier qui mène à sa page, sa phrase encore lue, un titre jamais coupé, ses confettis en morceaux entiers.

### Les profils et la collection

- `server/test/profil.test.ts` — ce que la page du profil relit.
- `server/test/profil-atlas.test.ts` — les écrans du profil.
- `server/test/loge.test.ts` — la loge : essayer, puis « Porter » ; et la loge tenue sur un écran, ou presque, sans rien déplacer : l'ordre de ses blocs, ce que la bordure et le sceau disent sous leur rangée, en deux temps — l'essentiel en 46 caractères au plus, la phrase d'avant mot pour mot —, et la feuille : ses mesures en variables posées sur sa page, à deux pas de hauteur d'écran qui ne font que resserrer, un grand écran aux mesures d'avant, ce qu'un écran court tait caché à l'œil seulement, la carte laissée sous la niche, la barre de l'essai à la hauteur du menu. Ce qui tient se mesure au navigateur (`server/scripts/rendu-loge.ts`).
- `server/test/tenues.test.ts` — les calques de la pièce « Avatar » (le calque qui s'ouvre, celui qui a du neuf) et les tenues : le look qu'elles gardent, celle qu'il porte, ce qui se tait quand il ne l'a plus, les trois routes — six au plus, sans doublon, relues après un réveil —, le paquet de cartes de la loge et son glissé.
- `server/test/grille-avatars.test.ts` — la grille des avatars.
- `server/test/album-des-avatars.test.ts` — l'album rangé par rareté.
- `server/test/ma-collection.test.ts` — tout ce qui se gagne : trois familles, les albums des avatars, des trophées et des thèmes, les adresses d'avant ; et le carrefour en lignes — la phrase de chaque ligne en deux temps, la note sous les listes, la feuille à quatre pas de hauteur.
- `server/test/trophees.test.ts` — l'album des trophées : une page par mode, chaque piste et ce que chaque étape ouvre, relus contre les règles des fonds, des gerbes, des thèmes et des légendaires ; la page du Cabinet — ses pistes, ses dix jeux, ses exploits payés selon leur rareté, le défi de chaque carte en trois métaux —, là seulement où le serveur la dit, et rendue : la peinture de chaque carte, éteinte tant qu'il ne la tient pas, et plus aucune épreuve de maître.
- `server/test/collection.test.ts` — les emojis de collection, réservés aux profils.
- `server/test/carte.test.ts` — la carte d'un joueur.
- `server/test/carte-du-solo.test.ts` — la carte de qui ne joue qu'en solo.
- `server/test/carte-a-collectionner.test.ts` — la carte à collectionner : le cadre de sa ligue, le tableau de son dos, son retournement de face en face, son fond sur chaque face, son compagnon perché et en grand.
- `server/test/carte-savoir.test.ts` — ses faces de plus : le radar de son savoir (dix QCM par catégorie, ses forces, ce qui lui reste à conquérir) et la moyenne des joueurs, ses sentiers, le retournement d'une face à l'autre, les deux faces rendues, et le serveur qui les remplit.
- `server/test/avatars-des-pages.test.ts` — l'avatar porté dans le souvenir et le bilan.
- `server/test/proches.test.ts` — « Les plus proches ».
- `server/test/premier-haut-fait.test.ts` — le titre et la vitrine d'un débutant.
- `server/test/menu.test.ts` — la barre du menu.
- `server/test/accueil-compact.test.ts` — l'accueil d'un profil tenu sur un écran : une carte par section, ses boutons en lignes, le quiz du jour et le défi de la semaine tous les deux sous les yeux, sans onglets ; la ligne de chaque bouton, l'essentiel en une trentaine de caractères et sa suite là où la rangée a la place ; la feuille — la page entre le haut de l'écran et la barre du menu, des lignes de 48 px au moins qui se partagent le reste, trois pas de hauteur, la place gardée du haut. Ce qui passe sous le menu se mesure au navigateur (`server/scripts/rendu-accueil.ts`).
- `server/test/sous-le-pouce.test.ts` — le geste principal d'un écran plus long que le téléphone reste sous le pouce (`SousLePouce`) : la pièce, sa feuille — collé au bas de l'écran, sans marge ni fond à sa place, son voile une fois collé —, et chaque écran qui le tient : « Question suivante » après une réponse, « Jouer le duel », « Ouvrir le salon », le geste qui suit une fin de partie. Ce qui se voit à l'écran se mesure par les scripts de rendu.
- `server/test/profil-carrefour.test.ts` — « Mon profil » tenu sur un écran : ses cinq gros boutons — six avec un compagnon — en lignes dans une carte, les mêmes noms, les mêmes gestes, dans le même ordre ; la ligne de chacun, l'essentiel puis sa suite à ses jointures ; la feuille — la page entre le haut de l'écran et la barre du menu, des lignes de 48 px au moins qui se partagent le reste, un plafond par ligne, trois pas de hauteur — ; et ses règles, qui ne visent que lui. Ce qui passe sous le menu se mesure au navigateur (`server/scripts/rendu-carrefour.ts`).
- `server/test/mots-du-solo.test.ts` — les mots du jeu solo.
- `server/test/compagnons.test.ts` — les compagnons de la boutique.
- `server/test/nouveautes.test.ts` — la pastille rouge des nouveautés : ce que le serveur retient qu'un profil a vu dans sa loge, pour tous ses appareils, et chaque nouveauté de la pièce « Avatar » marquée jusqu'à sa case.
- `server/test/profil-charge.test.ts` — ce que la page du profil, la pastille de « Profil » et la page des duels coûtent à la base permanente, allers-retours comptés.
- `server/test/lectures-gardees.test.ts` — ce qu'une page garde d'un joueur entre deux visites : la règle seule, horloge à la main — sa fraîcheur, ce qu'une écriture oublie, une lecture partie avant elle, la borne —, puis le vrai serveur à la fraîcheur de la production : ses épreuves validées et ses bonnes réponses du jour lues une fois par l'accueil, son savoir du jour par sa carte, ses catégories du jour par ses missions, relus après sa réponse — et après une question annulée pour tous ; puis, d'une question du jour à l'autre, sa série gardée jusqu'au sablier qu'il achète — et chaque soirée créditée, remise au barème ou retirée qui la fait relire —, et le classement du jour qui suit les autres joueurs en mémoire, sa place, le nombre de joueurs et l'écart comparés à la base.
- `server/test/style.test.ts` — le style de « Ma collection » en albums — fonds, gerbes, finitions, bordures —, et la loge qui ne montre que ce qu'on a.
- `server/test/un-seul-avatar.test.ts` — un joueur n'a qu'un avatar : partout où il se montre, celui qu'il porte ; chaque composant relu.
- `server/test/niche.test.ts` — la niche du compagnon en haut de chaque page du téléphone : c'est lui qui grandit, porté ou non ; la toucher ouvre sa fiche.
- `server/test/ma-niche.test.ts` — sa gestion, chez lui : l'adoption l'installe sans le faire porter, son nom, la forme qu'il montre, celui qui y vit — et ce qu'on porte ne la fait plus bouger ; et sa page tenue sur un écran, ou presque — l'ordre d'avant, ses boutons par leur nom, ses mesures posées sur la coquille dès qu'on y est, la ligne de son cadeau en morceaux ; la feuille — chaque mesure le long d'une pente, du plus serré à celle d'avant, sur la hauteur utile de l'écran, sa scène qui se rogne sans le rapetisser, ses cibles de doigt, ce qui n'est caché qu'à l'œil. Ce qui tient au-dessus du menu se mesure au navigateur (`server/scripts/rendu-compagnon.ts`, la passe `tailles`).
- `server/test/niche-paliers.test.ts` — sa niche qui s'embellit après sa forme ultime, chaque palier gardé, et la carte qui montre le compagnon de sa niche avec son nom.
- `server/test/niche-reactions.test.ts` — ses réactions à la révélation, une règle pure, et chaque écran de révélation qui les lui dit — le Cabinet compris, par sa seule partie.
- `server/test/ornements-peints.test.ts` — les ornements de la niche, peints : leurs fichiers sous empreinte, chacun à son plan, et le choix de le montrer peint, dessiné ou caché.
- `server/test/jardin.test.ts` — les règles pures du soin et du jardin : trente trouvailles, le cadeau tiré à ses chances, les deux légendaires par exploit, le terrain qui grandit.
- `server/test/soins.test.ts` — s'occuper de son compagnon sur un serveur jetable : trois envies par jour, le cadeau tiré une fois, la cueillette, le jardin vérifié place par place, rien qui reste d'un profil supprimé.
- `server/test/luciole.test.ts` — la luciole, en boutique depuis le 31 octobre 2026 : elle s'achète comme les autres, et le coffre et « À la une » la proposent ; ce qui la donnait avant — la Première traversée de l'Expédition, partie le 16 novembre 2026, et la première salle complète du musée du Cabinet — ; offerte, installée dans une niche vide, jamais à la place d'un autre, et jamais redonnée au démarrage.
- `server/test/collectionneurs.test.ts` — la valeur d'une collection en carats : le barème (un Divin, huit légendaires), ses trois familles, une matière comptée comme un Éclat et jamais comme un avatar, l'Opale qui ne coûte rien, un Divin sans Éclat ; le classement de chaque catégorie — les ex æquo, qui n'a rien pas classé —, celui à passer, les rangs d'une collection, les pièces maîtresses, le face-à-face sans les thèmes — ses trophées et son style compris.
- `server/test/collectionneurs-page.test.ts` — les collectionneurs sur un serveur jetable : le premier relevé en fond, ni masqué ni suspendu, la suite d'un classement à la demande, les comptes du style dans la fiche — jamais lesquels —, la vitrine, ni le récit d'un Divin ni le soir où il est descendu, la page rouverte qui ne relit rien et sa fiche d'un aller-retour, le relevé gardé dans la base et repris au réveil, puis refait en fond quand il vieillit.
- `server/test/collectionneurs-fond.test.ts` — le relevé de tous en fond : une tranche par tour de boucle, rien pendant qu'une question attend ses réponses, un relevé à la fois ; la suite d'un classement, paquet par paquet, chacun une fois et dans l'ordre.
- `server/test/collectionneurs-index.test.ts` — les épreuves validées de tous, lues par leur index partiel, sous des statistiques de production.
- `server/test/collectionneurs-stable.test.ts` — rien ne bouge quand on navigue dans le classement des collections : sa place écrite d'avance dans chaque catégorie et chaque cercle, toutes dans la même case ; une carte du podium à la taille de son rang, la pastille de ses Divins hors du flux ; des lignes qui ne rejouent pas leur entrée ; une vitrine qui s'ouvre sur son nom, sa collection d'un bloc, dans une feuille à hauteur fixe ; la vue de la page, pure — la suite lue, ses amis reclassés, et personne deux fois : onzième, le dixième n'est plus parmi ses voisins. Et le premier écran, depuis le 10 novembre 2026 : ses mesures en variables posées sur la page seule, à cinq pas de hauteur d'écran — les marges d'avant ne reviennent qu'à 1000 px —, les sept puces en deux rangées sur un téléphone, une puce qui se touche sur 44 px sans mordre sur sa voisine, et ce qu'un petit écran tait — le surtitre, « pour passer … » — caché à l'œil seulement.

### Les récompenses

- `server/test/experience.test.ts` — le barème de l'expérience.
- `server/test/hautsfaits.test.ts` — hauts faits, paliers, légendaires.
- `server/test/legendaires.test.ts` — durcir un légendaire ne reprend rien.
- `server/test/legendaire-offert.test.ts` — un légendaire offert du QG : secret, sa seule voie le cadeau, jamais le prix d'un Grand Prix ; offert avec un mot, dit sur l'accueil, porté par lui seul et gardé au réveil ; un seul exemplaire, jamais à soi ni à un suspendu, et de nouveau offrable une fois son profil supprimé.
- `server/test/sceau.test.ts` — le sceau d'un légendaire : seul se scelle ce qu'un raccourci donne aussi, par son exploit ; la carte, le profil et la salle le voient, la loge le masque.
- `server/test/niveaux.test.ts` — personne ne redescend de niveau.
- `server/test/pierres.test.ts` — dès le niveau 30, la pastille et la gemme de la carte prennent la pierre de leur dizaine ; leur chiffre se lit, aucun thème ne la repeint.
- `server/test/eclat.test.ts` — ce qui éclate.
- `server/test/eclat-hors-soiree.test.ts` — l'Éclat au quiz du jour et au défi.
- `server/test/eclat-reserve.test.ts` — l'Éclat tombé sur un avatar déjà éclaté attend en réserve, puis se dépense pour toujours sur un autre avatar à lui, jamais un Divin.
- `server/test/matieres.test.ts` — les matières de l'Éclat : un Éclat en réserve taille un avatar éclaté en porcelaine, corail, jade ou obsidienne, une fois chacune, jamais un Divin ni un compagnon ; les quatre ouvrent l'Opale, qu'une soirée retirée reprend ; chacune compte pour La Pluie d'Éclats comme un avatar qui éclate ; la matière portée se voit partout, sa gemme en liste, et s'essaie dans la loge.
- `server/test/ecussons.test.ts` — les écussons de savoir.
- `server/test/recalcul.test.ts` — relire l'historique une fois, jamais sur une base qui hoquette.
- `server/test/saisons.test.ts` — les légendaires de saison.
- `server/test/saisons-relues.test.ts` — les saisons des soirées déjà rangées.
- `server/test/fetes.test.ts` — les huit fêtes (Pâques et ses dates, rien avant 2027 pour les cinq du 1er novembre 2026, jamais deux le même jour), leur légendaire et leur gerbe, les timbres et le carnet, au quiz du jour et en soirée, et les deux relectures qui rangent ceux d'Halloween 2026.
- `server/test/sphinx.test.ts` — le Sphinx, le légendaire du quiz du jour (celui de l'accueil : `sphinx-accueil.test.ts`).
- `server/test/recompenses-montrees.test.ts` — ce que les récompenses montrent.
- `server/test/gains.test.ts` — l'écran des gains de toutes les fins : une ligne par piste, les plus rares d'abord, « À porter » et son « Essayer », les étoiles du quiz du jour ; chaque fin passe par les mêmes pièces.

### Les dessins

- `server/test/avatar-en-grand.test.ts` — l'avatar de la carte, en grand.
- `server/test/branches.test.ts` — les avatars du savoir.
- `server/test/compagnons-peints.test.ts` — les compagnons peints.
- `server/test/finitions.test.ts` — ex æquo, coupures, export, prêt : les suites de la première vague.
- `server/test/lumieres.test.ts` — la lumière des trois dernières finitions.
- `server/test/medaillons-peints.test.ts` — légendaires et Divins peints.
- `server/test/bordures.test.ts` — les bordures de ligue.
- `server/test/motifs.test.ts` — les motifs des bordures : chaque motif dessiné, « Accordée » qui suit l’avatar, ce qui les ouvre, la boutique et la saison, le coffre, l’achat et ses refus.
- `server/test/cartes-peintes.test.ts` — les cartes peintes de l'Expédition, sous empreinte et d'un poids qu'un téléphone porte ; l'œuvre peinte, sortie d'elles pour le Cabinet de curiosités, son cadre doré et son chemin sans rien de l'Expédition.
- `server/test/journal-des-couts.test.ts` — le journal des coûts des chaînes de peinture : chaque image payée comptée au tarif de son modèle, et le budget relu avant la suivante.

### Les thèmes et la boutique

- `server/test/a-la-une.test.ts` — « À la une » : un compagnon, un thème, un fond, et le bandeau qui se glisse.
- `server/test/boutique.test.ts` — la boutique en grilles : la rangée des rayons, les quatre rayons et leur ligne (`shared/rayons.ts`), leurs adresses, le présentoir de chaque sorte d'article, l'achat en deux touchers (`gestesDuPresentoir`), son envie en tête, la barre de l'essai (`shared/panier.ts`), « Tes confettis » — et « À la une », qui l'a quittée.
- `server/test/decors-peints.test.ts` — les décors peints.
- `server/test/envie.test.ts` — « Mon envie », l'article de la boutique pour lequel on économise : ses règles pures (`shared/envie.ts`), puis au banc la poser, la remplacer, la retirer, ses refus, et la boutique qui ne la rend plus une fois achetée ou hors de sa saison.
- `server/test/fonds.test.ts` — les fonds de carte.
- `server/test/fonds-des-savoirs.test.ts` — les fonds des savoirs : l'achat, ses refus, le QG, la suppression.
- `server/test/gerbes.test.ts` — les gerbes.
- `server/test/heros.test.ts` — les pages phares.
- `server/test/plaques.test.ts` — les plaques de nom, la part d'un thème que les autres voient : ses règles pures (`shared/plaques.ts` — une par thème sauf Velours, sans choix celle du thème porté), qui monte sur le podium (`surLePodium` : les trois premiers, ex æquo compris, pas de scène sous trois joueurs ni au-delà de trois marches), l'écrin et le podium rendus, la feuille (chaque plaque aux jetons de son thème, lisible à 4,5:1 ; l'emblème en filigrane seulement, jamais sous un prénom ; le rang lisible sur chaque marche, son ombre et son filigrane compris), chaque liste qui pose l'écrin et chaque classement son podium, les emblèmes à jour de leur script et leurs deux tons, l'essai dans la loge ; la grande plaque des duels (les deux écrans, la lisibilité de chaque texte sur le semis, le reflet et le socle) ; puis au banc : la choisir parmi ses thèmes, ses refus, sa clé sur la ligne du classement du jour, et un duel classé joué — la plaque de chacun chez l'autre, à la fin, au verdict, en cours, au classement entier, à portée, dans la recherche et aux collections, jamais d'un masqué.
- `server/test/themes.test.ts` — les thèmes et leurs confettis.

### Les missions du jour et le coffre de la semaine

- `server/test/missions.test.ts` — trois missions par jour, ce qui est fait retenu une fois, le coffre du lundi.
- `server/test/missions-compensation.test.ts` — les missions d’étoiles d’avant rattrapées d’une partie finie, leur tampon, le coffre de compensation une fois, le coffre que l’administrateur offre, l’Éclat acheté puis dépensé.
- `server/test/missions-page.test.ts` — ce que la page sait de ses missions : une lecture partagée, le refus d'un invité.
- `server/test/missions-charge.test.ts` — ce que la ligne de l'accueil attend de Turso — si le Sphinx passe compris, sans un aller-retour de plus.
- `server/test/sphinx-pur.test.ts` — le Sphinx de l'accueil, en dérivations pures : la réponse lue sans accents ni article, l'habitué, le tirage de la visite, l'énigme jamais revue, la forme d'une phrase (jamais un nombre offert), le mot soufflé, le Divin du moment, trois essais.
- `server/test/sphinx-accueil.test.ts` — le Sphinx de l'accueil sur un serveur jetable : « bientôt » au départ et ses testeurs, seul un habitué visité une fois par jour, la réponse jamais avant la fin, seuls ses mots, le mot neuf d'abord, la phrase reconstituée et le Divin suivant, les énigmes déjà vues du propriétaire, un profil supprimé.
- `server/test/sphinx-ecran.test.ts` — le Sphinx de l'accueil, côté écran, ce qui ne se voit qu'en lisant le code : chargé à la demande (ni l'accueil, ni la soirée, ni l'entrée ne l'emportent), épinglé seulement quand une soirée attend, sa police pixel venue avec lui, muet par défaut, la réplique entière au lecteur d'écran et d'un coup sous moins de mouvement, aucun `autoFocus` sur le champ, l'épingle à côté d'« Entre amis », la phrase dans l'album et le mot du Sphinx à qui n'est pas habitué, la phrase inventée des photos jamais posée en ligne, ses ailes en fondu sur sa toile. Ce qui se voit : `server/scripts/rendu-sphinx.ts`.
- `server/test/passeur.ts` — le problème du banc, le passeur, le loup, la chèvre et le chou, en ses deux formes de réponse (un nombre, un choix) : celui de la maquette des problèmes du Sphinx, que tout le monde connaît — les épreuves et les photos le posent sans rien gâcher au propriétaire, qui joue aussi ; jamais dans la réserve livrée.
- `server/test/sphinx-annonce.test.ts` — une phrase retrouvée par tous, annoncée une fois en tête de l'accueil : son Divin, les trois premiers à y avoir trouvé un mot — l'homonyme marqué — et combien d'autres, jamais un mot de la phrase ; vue, retenue au serveur ; ni une visite ni un mot ; pas pour une phrase pas retrouvée, ni sa page fermée, ni un mois après. Le choix de la lire, lui : `sphinx-accueil.test.ts`.
- `server/test/qg-sphinx.test.ts` — le Sphinx de l'accueil au QG : la page compte tout — le Divin du moment, l'audience, jour par jour, énigme par énigme — sans une réponse ni un mot caché des vraies légendes ; « Voir la réponse » la rend, la range pour vue sur le profil de l'administrateur — le Sphinx ne la lui propose plus —, se refuse sans profil et sur celle qu'il lui pose aujourd'hui, et le journal la nomme par son numéro, jamais sa réponse ; ni un animateur ni un joueur n'y entrent ; la ligne de la maintenance ouverte à ses testeurs, puis à tous. Ce qui se voit : `server/scripts/rendu-sphinx-qg.ts`.
- `server/test/missions-decouvertes.test.ts` — les découvertes du 1er novembre 2026 : un duel à lancer sur un thème à qui a quelqu'un à défier, aussi souvent que les autres — ni les sentiers ni le Cabinet, qui ont l'aventure depuis le 10 ; ce que l'épreuve du sentier d'une catégorie, le Cabinet et le duel lisent de la journée, leur lecture, ce que la page en dit, et chacun fait par les routes de son mode — une épreuve ratée, un duel lancé (pas celui qu'on relève), la première réponse d'une épreuve de la traversée, puis ses manches à deux étoiles, une à une.
- `server/test/missions-aventure.test.ts` — l'aventure du 10 novembre 2026 : chaque jour les sentiers ou le Cabinet, un jour l'un, le lendemain l'autre, sous six objectifs dont le dernier ne revient pas ; les sentiers seuls là où le Cabinet ne se joue pas ; la troisième mission, un savoir deux jours sur cinq, sinon une découverte, jamais celle d'hier ; ce que les aventures lisent de la journée, ce que la page en dit, une mission de catégorie qui mène à son sentier ; et dix bonnes réponses sur les sentiers comptées une à une, par les routes.
- `server/test/coffre-du-mois.test.ts` — le coffre du mois : la place au classement du quiz du jour fait son rang, et il s'ouvre une fois, comme celui de la semaine.

### La bibliothèque de quiz

- `server/test/bibliotheque.test.ts` — retrouver, ranger, tout emporter.
- `server/test/brouillon.test.ts` — l'éditeur face à l'hébergeur qui s'endort.
- `server/test/console-tout-pret.test.ts` — le quiz tout prêt depuis la console.
- `server/test/echange.test.ts` — un quiz qui voyage, photos comprises.
- `server/test/editeur.test.ts` — une question neuve reprend sa voisine.
- `server/test/editeur-allers-retours.test.ts` — ce qu'un quiz perdait en voyageant.
- `server/test/editeur-pertes.test.ts` — ce que l'éditeur perdait sans le dire.
- `server/test/editeur-telephone.test.ts` — l'éditeur d'un quiz au téléphone : la carte d'une question rendue telle qu'un téléphone et un ordinateur la reçoivent — ce qu'on écrit d'abord, ses gestes au pied, chacun à son nom d'avant —, ses réglages rares sous « Plus de réglages », ouvert dès que l'un est posé, « Anecdote, note, intertitre » replié même rempli ; une seule rangée entre l'en-tête et la première question ; et la feuille — sous la classe de la page, des rangées de 44 px, rien d'écrit trop petit, ce qui se tait caché à l'œil seulement, le cache qui tient le titre sous l'encoche d'un iPhone, « Régler tout le quiz » sous ses noms. Ce que l'écran montre se mesure au navigateur (`server/scripts/rendu-editeur.ts`).
- `server/test/liste.test.ts` — la liste collée et son format.
- `server/test/memoire.test.ts` — la mémoire des quiz.
- `server/test/mes-quiz.test.ts` — « Mes quiz » au pouce.
- `server/test/nombres.test.ts` — un nombre tapé se lit d'une seule façon.
- `server/test/partage.test.ts` — partager un quiz.
- `server/test/quiz-tout-pret.test.ts` — un quiz tout prêt ; sa composition rend la main une tranche de la base à la fois, et compose le même quiz au même hasard.
- `server/test/quiz-tout-pret-apercu.test.ts` — sa feuille dit ce qu'il composera.
- `server/test/une-autre-question.test.ts` — « Une autre » dans l'éditeur.

### Le quiz du jour

- `server/test/jour.test.ts` — ses règles pures.
- `server/test/jour-partie.test.ts` — joué de bout en bout, minuit passé.
- `server/test/jour-justesse.test.ts` — juste jusqu'au bout.
- `server/test/jour-charge.test.ts` — ce qu'une visite coûte à Turso.
- `server/test/jour-departage.test.ts` — à points égaux, le plus rapide passe devant : le classement, la nuit, le laurier, hier, les jours joués et le mois ; au dixième de seconde ; une annulation qui recompte le temps ; les jours d'avant la règle, qui gardent leurs ex æquo, et sa date posée une fois.
- `server/test/jour-mois.test.ts` — la partie et le mois.
- `server/test/jour-nuit.test.ts` — ce que la nuit décerne.
- `server/test/jour-paliers.test.ts` — ses paliers.
- `server/test/jour-telephone.test.ts` — quand le réseau, le doigt ou l'horloge trahissent ; et le jour joué, qu'on retrouve en revenant — sa place, ses bonnes réponses, la plume pour tous.
- `server/test/jour-reserve.test.ts` — la réserve et sa porte.
- `server/test/jour-propositions.test.ts` — les questions du public, de la plume au QG : la carte qui conseille ce que le serveur refuse, son anecdote — nettoyée, sans emoji, refusée trop longue, reçue par le QG et gardée à l'acceptation —, la moyenne de l'auteur en chiffres, proposer, accepter — dans la réserve, signée, à part des jours d'avance, dans la file du QG —, refuser et son motif, trois en relecture au plus, l'accueil qui le dit, un profil supprimé.
- `server/test/jour-question-du-public.test.ts` — une question du public au quiz du jour : une par jour, la plus anciennement acceptée d'abord ; ce qu'elle lui rapporte — ses confettis, acceptée puis jouée, comptés par l'économie du QG, La Plume · Bronze, rien refusée. Et les jours tirés comme avant le 8 novembre 2026, la question parmi les dix (`commeAvant`, qui réécrit le tirage puis redémarre le banc) : signée aux autres, sauf masqué ; montrée à son auteur sans se jouer, sa moyenne en points et en bonnes réponses, la correction, le sans-faute, les annulations qui la recomptent ; annulée pour tous, ni ses confettis du jour ni La Plume, et l'accueil qui le dit ; l'accueil qui dit qu'elle a été jouée.
- `server/test/jour-auteurs-de-confiance.test.ts` — la confiance aux auteurs connus : la catégorie choisie au téléphone, relue aux mêmes règles, et la confiance de trois instants (`estDeConfiance`) ; la première question se relit, les suivantes passent d'office, closes dans la file du QG — « La lire » en fait le relecteur, qui ne la joue pas, celle qu'il n'a pas lue se joue ; une page d'avant sans catégorie, une question que la réserve a déjà, repassent par la relecture sans rien en dire ; le plafond de sa part de la file ; retirer de la file — son motif, ses confettis d'acceptée gardés, sa confiance perdue puis rendue par le QG, une question déjà posée qui ne se retire plus ; annuler la question bonus pour tous — ses confettis et son expérience repartis, une réponse en route qui n'écrit rien, plus servie, plus de pouce, son auteur rendu à la relecture, ni dosage ni bilan, l'économie du QG au confetti près, le jour clos qui ne s'annule plus, la correction qui le dit.
- `server/test/jour-question-bonus.test.ts` — la question bonus : à part des dix dans le tirage, signée et sans son intitulé avant la fin de la partie ; servie après les dix seulement, à son échéance, sans sa bonne réponse ni son anecdote ; trouvée, ses confettis et son expérience une fois, rien aux points, au classement ni aux étoiles ; ratée, laissée au temps, trop tard ; son auteur et l'administrateur qui l'a relue ne la jouent pas, et leurs dix comptent pleinement ; le pouce, jusqu'à minuit, au QG et dans « Tes questions » ; le défi de l'auteur — bien dosée à la nuit, ses confettis, son bilan sur l'accueil, l'économie du QG au confetti près ; trop facile, rien de plus — ; la correction, jamais avant qu'il ait pu la jouer ; masqué, plus de signature.
- `server/test/etiquetage.test.ts` — les métadonnées d'une question, sa difficulté mesurée.
- `server/test/corrige.test.ts` — le corrigé d'une question.
- `server/test/laurier.test.ts` — le laurier du vainqueur d'hier.
- `server/test/soiree-et-jour.test.ts` — la soirée et le quiz du jour se parlent.
- `server/test/rappel.test.ts` — le rappel du soir, seule notification d'un joueur — et le service worker sous `/admin`, celui des alertes du QG.
- `server/test/push.ts` — pas un fichier de tests : un service de push sur la machine, et les téléphones qui s'y abonnent, qui déchiffrent ce qu'ils reçoivent comme un vrai ; le rappel du soir et les alertes du QG (`server/test/qg-erreurs.test.ts`) s'en servent.
- `server/test/installation.test.ts` — installer l'application.

### La campagne et sa base

- `server/test/campagne.test.ts` — la série : sa base à elle, les jamais vues d'abord, trois vies comptées au serveur.
- `server/test/campagne-abandon.test.ts` — abandonner une série décerne ce qu'elle a joué.
- `server/test/campagne-carnet.test.ts` — le carnet de révision, relu du journal des réponses ; le carnet, ses faits appris et une révision ne refont pas la table des questions à chaque lecture (chaque question compte les lectures de son identifiant).
- `server/test/campagne-charge.test.ts` — ce qu'une réponse de campagne coûte à Turso.
- `server/test/journal-des-reponses.test.ts` — le journal des réponses gardé en mémoire : chaque dérivation — la mesure, le modèle, l'expérience, les vues (dépliées de ce qu'une pièce du Cabinet a montré de la base, les premières réponses telles quelles), les écussons, les missions, le carnet, les compagnons, les épreuves des sentiers, ce qu'il a placé au nouveau Filet sans aide — comparée au SQL d'avant sur une base au hasard, lue par tranches, en double et en retard, des rébus, des frises et des pièces du Cabinet (`cab:`) compris, qu'aucun carnet ne garde ; puis ses tranches gardées (`campagne_tranches`) : un réveil qui les relit au lieu de toute la base, un duel annulé depuis, une tranche égarée, illisible ou d'avant, une réponse effacée ou modifiée et une série effacée, qui les effacent ; et, le journal retenu au réveil, l'accueil et les missions lus de la base sans l'attendre, qui disent ce qu'il dit chargé.
- `server/test/hors-de-la-base.test.ts` — ce qui n'est pas une question de la base, d'une seule liste (`shared/horsDeLaBase.ts`) : le rébus, la frise et le Cabinet, chacun sa phrase au signalement ; le même partage en SQL qu'en mémoire ; une garde qui relit le code du serveur et de `shared/` — pas ses commentaires — pour qu'aucun filtre ni aucun refus n'y soit recopié ; puis, par les routes, une partie du Cabinet ratée : sa question de la base entre au carnet et se signale, le reste non.
- `server/test/cabinet-hors-des-vues.test.ts` — ce que le Cabinet révèle de la base compte vu pour toute la campagne : les cinq questions d'une manche de l'Éclair, celles qui nomment le tableau du Détail, les nouveaux venus d'une frise d'un sujet — que la série lit vues —, jamais comme ses premières réponses ; et ce qu'une manche a montré de plus que sa pièce (`cabinet.montre`) : les trois leurres du Détail, ce que « Changer » remplace au Détail, au Pari et à l'Épingle — la rechange, qui n'est plus nue —, jamais sur tes murs (`jugeesDe`).
- `server/test/journal-des-duels.test.ts` — le journal des duels gardé en mémoire, comparé joueur par joueur à la lecture d'avant (`lectureDesDuels`) sur une base au hasard : lu une fois, puis ce qui ferme sans rien écrire, ce qui finit sous ses yeux, ce qui s'écrit sans lui, et une fin écrite ailleurs, que la relecture du démarrage voit ; puis ce que ses relectures ne perdent pas en route — un lot de fin de partie sans réponse, une réponse écrite juste après la fermeture de son duel, une relecture ratée, une lue avant le départ d'un profil —, l'horloge à la main et les réponses retenues par une porte.
- `server/test/campagne-defi.test.ts` — le défi de la semaine, son vainqueur, le laurier d'argent ; le Divin qu'une tentative fait descendre, annoncé à sa fin, rattrapé à la clôture, une seule fois.
- `server/test/campagne-en-tete.test.ts` — les bonnes réponses sous le numéro de la question.
- `server/test/campagne-ouverture.test.ts` — la page s'ouvre avant la réponse du serveur.
- `server/test/campagne-recompenses.test.ts` — hauts faits de série, paliers, légendaires, records par catégorie.
- `server/test/campagne-sujets.test.ts` — une série sur un sujet qui traverse les catégories.
- `server/test/campagne-variete.test.ts` — catégories et sous-thèmes à tour de rôle.
- `server/test/campagne-familles.test.ts` — une question part de la part que trouve sa famille : sa catégorie et sa difficulté, ou, pour une année, un nombre, un vrai ou faux, sa forme.
- `server/test/rang-de-la-bonne.test.ts` — une bonne réponse qui se range (année, nombre, jour) se tire à son rang, ses leurres pris parmi les siens : la répartition et la plus proche de la moyenne relues sur la base livrée, le quiz tout prêt et l'époque de son titre, le signalement qui n'y voit pas une version d'avant, la consigne qui demande des leurres de part et d'autre.
- `server/test/bareme-du-solo.test.ts` — le barème du solo et son recompte au démarrage.
- `server/test/tirage-sans-redite.test.ts` — pas deux jumelles dans une épreuve ou un duel.
- `server/test/tirage-a-la-piece.test.ts` — le tirage à la pièce, sorti de `core/campagne.ts` (`core/tirageALaPiece.ts`) : comparé au code d'avant, gardé dans le test, au même hasard — l'escale, le battage d'une question, la moins vue ; puis ce qu'il apprend pour le Cabinet : la fenêtre de sept jours, deux marches qui se valent, cinq QCM d'un coup pour l'Éclair ; et la frise de sept, jamais sous l'écart (`choisirLaFriseSansRepli`) — sur des tas serrés, contre toutes les suites possibles.
- `server/test/porte-de-la-campagne.test.ts` — la porte du Cabinet de curiosités vers la campagne (`core/porteDeLaCampagne.ts`), sur le magasin même, ses allers-retours comptés : le réveil, qui pose ses tables, sa colonne et son secret sans un aller-retour de plus ; le secret, tiré une fois pour deux serveurs et un redémarrage ; le rituel d'une réponse (le journal qui se sait en retard) ; la fin d'une partie — l'expérience créditée une fois, au rang de chaque juste dans son jour de Paris, minuit compris, ses gardiens, ses paliers, le compagnon, dans cet ordre —, rien de refait quand le geste qui garde le lot était déjà pris, et rien qui fasse échouer une fin écrite ; un lot refusé ; ce que le Cabinet ajoute aux paliers — ses traversées gagnées —, sans un compte de la campagne, et ces paliers jugés hors d'une fin de partie (`accorderLesPaliers`) ; la base gardée, et le verrou du profil, dans les deux sens.
- `server/test/campagne-modes.test.ts` — le mode d'une partie lu dans une seule liste (`MODES_DE_SERIE`) : son type, sa lecture, le lieu d'un signalement ; une partie du Cabinet que les routes de la série refusent, sinon pour signaler une question de la base, et que le QG compte à part ; chaque insertion d'une partie relue dans le code du serveur.
- `server/test/campagne-index.test.ts` — les lectures des séries ne parcourent que les séries, et la partie en cours de chaque mode se cherche par le profil et le mode : le plan de chaque lecture, sans statistiques comme la production, puis sous des statistiques qui préféreraient le mauvais index.
- `server/test/statistiques.ts` — pas un fichier de tests : une base neuve au schéma du serveur sous des statistiques qui égareraient SQLite (`sousCesStatistiques`, `DE_LA_PRODUCTION`, `UN_DUEL_DE_CINQUANTE`), pour `server/test/campagne-index.test.ts` et `server/test/duels-index.test.ts`. Sans statistiques, son choix d'index tient à l'ordre où chaque base les a créés : un plan qui passe au banc peut tout relire en production (le 2 novembre 2026).
- `server/test/campagne-mesure.test.ts` — la mesure des difficultés qui ne se fait jamais attendre, sa série de référence et son décodage comparés au code d'avant, gardé dans le test.
- `server/test/tirage-prepare.test.ts` — le tirage d'une série préparé une fois par liste de jouables et par mesure, comparé question pour question au tirage d'avant, au même hasard.
- `server/test/tirage-pondere.test.ts` — le tour pondéré des sous-thèmes : les sept spécialités, une fois quand les autres passent trois fois — au compte près sur une base d'essai, en parts sur la base livrée face au tour égal —, la série d'une spécialité choisie pour elle-même, et le quiz tout prêt.
- `server/test/travail-de-fond.test.ts` — le travail de fond rend la main une étape à la fois : les tours de boucle comptés, jamais deux étapes lourdes dans le même ; chaque question de la base dit le tour où on la lit, et la mesure neuve, sa préparation du tirage, sa série de référence et la base refaite après un reclassement n'en lisent jamais plus d'une tranche par tour ; il laisse passer la question d'une soirée — trois minutes au plus —, et se nomme pour les gels ; au réveil, ses étapes passent l'une après l'autre, le journal des réponses d'abord ; une correction du QG refait en fond la base, ses sujets et ses tirages, puis les tas du Cabinet, et deux corrections et un retrait arrivés pendant ne la font repasser qu'une fois.
- `server/test/calculs-en-tranches.test.ts` — les calculs en tranches (`shared/tranches.ts`) : une tranche par tour de boucle, et menés en tranches ou d'une traite, la mesure en famille, la préparation du tirage, la série de référence et la base rendent ce qu'elles rendaient d'un bloc ; le tirage d'une épreuve, une place par tranche et pas plus de `CANDIDATES_PAR_TRANCHE` candidates d'une traite ; le contenu neuf du Cabinet et les tableaux du Détail, lus en tranches, les mêmes.
- `server/test/campagne-base.test.ts` — la base livrée : rien de défectueux n'y entre, elle ne recule jamais, et chaque paire que le juge des faits y relie est liée.
- `server/test/campagne-routine.test.ts` — le dépôt du matin, relu par le juge, plafonné ; une autre face d'un fait déjà là entre, liée à lui.
- `server/test/campagne-signalements.test.ts` — les signalements : garder, retirer, corriger.
- `server/test/signalement-en-points.test.ts` — un signalement en plusieurs points, composé au téléphone : la phrase, l'ordre des points, la correction montrée dans le texte même — chaque retouche à sa place —, le texte relu après le geste, pas sous le doigt, rien quand rien ne change, la coupe à 280 caractères qui épargne les corrections.
- `server/test/signalement-des-solos.test.ts` — la série, le quiz du jour, les sentiers et les parcours de thème signalent par cette feuille à points, jamais par la modale où l'on tape une phrase : chaque vue relue, et la marche d'une question dite pareil dans les trois vues de la campagne (`QUESTION_A_LA_MARCHE`).
- `server/test/meme-fait.test.ts` — le même fait sous deux intitulés : posé deux fois, retourné, une réponse chiffrée écrite dans l'intitulé d'une autre, la même grandeur dans une autre unité.
- `server/test/faces.test.ts` — les faces d'un même fait (`server/src/core/faces.ts`) : le lien relu et écrit au bout de sa ligne, les sœurs dans les deux sens ; jamais deux faces dans une série, une épreuve, une escale du Cabinet, un quiz tout prêt ou « Une autre » ; une face vue compte pour vue chez ses sœurs ; le juge et le rangement d'un lot, qui lient au lieu de refuser ; la mesure, qui écarte ce que la sœur avait soufflé.
- `server/test/generer-campagne.test.ts` — la génération en nombre : vagues, dédoublonnage, relecture rejouée.
- `server/test/inventaires.test.ts` — les inventaires de la danse, de la santé, de la langue française, de l'anglais, de l'espagnol, de l'équitation et de la plongée : la consigne qui les donne, la commande famille par famille, la couverture et ce qui reste sans question.
- `server/test/faits-wikidata.test.ts` — les faits de Wikidata, sans réseau.
- `server/test/reponses-soufflees.test.ts` — les réponses soufflées par leur racine.
- `server/test/univers-nommes.test.ts` — une question d'univers nomme son univers (`server/src/core/universNommes.ts`) : une neuve qui ne le nomme pas se refuse, un repère, un titre d'œuvre ou la réponse elle-même suffisent, jamais le titre d'un épisode ; la base livrée n'en garde aucune, chaque univers du catalogue a ses repères, et une ligne relue ne se juge pas.

### Les sentiers du savoir et les parcours de thème

- `server/test/sentiers.test.ts` — les paliers, le seuil, les portraits, les vies.
- `server/test/sentiers-chapitres.test.ts` — les huit premiers paliers deux par deux, un thème chacun.
- `server/test/sentiers-par-coeur.test.ts` — ce qui s'apprend par cœur (une année, le réalisateur d'un film) : aucune question avant le cinquième palier, deux au plus ensuite, sans redite ni sortie du chapitre ; une personne mesurée dans sa famille ; le sentier du cinéma de la base livrée.
- `server/test/sentiers-panorama.test.ts` — le haut des sentiers en un seul bloc.
- `server/test/sentiers-reprise.test.ts` — les portraits d'avant les sentiers, repris en paliers.
- `server/test/sentiers-sujets.test.ts` — les sentiers à thème, sans vies ; et leurs trois trophées (L'Incollable, Le Firmament, L'Éclectique) : ce qu'ils comptent, la sixième étape qui les fait tomber, un second parcours d'une autre famille, le rattrapage du démarrage sans doublon.
- `server/test/sentiers-une-epreuve.test.ts` — une épreuve à la fois, dite à l'écran.
- `server/test/sentiers-vies.test.ts` — les vies du jour, celles qu'on achète, l'administration des paliers.
- `server/test/sentiers-pour-toi.test.ts` — sa chance sur chaque sentier, en couleur de piste, et ce qu'elle valait il y a une semaine.
- `server/test/force-tenue.test.ts` — sa force sur les sentiers tenue à jour de ses seules réponses nouvelles : la même, au bit près, que relue de toutes ses premières réponses, à chaque lecture du journal — revues, aidées, hors de la base, en retard —, sans relire les anciennes.
- `server/test/parcours.test.ts` — les parcours de thème, dans leur volet d'« Apprendre » : les deux volets et leurs adresses, la carte, les parcours proposés et leur raison, la recherche, la feuille en tuiles, la fiche, la fin d'une étape.
- `server/test/sentiers-trophees.test.ts` — les trophées des sentiers : Le Randonneur, La Constellation, Le Cartographe, L'Impeccable et Contre toute attente ; les paliers repris des portraits d'avant n'y comptent qu'une fois rejoués ; le Divin qu'une épreuve de maître fait descendre, annoncé à sa fin, rattrapé par un rejeu, une seule fois.

### Les duels et les amis

- `server/test/duels.test.ts` — la cote relue du journal, les ligues du lundi, le dé contre Automate.
- `server/test/duels-attente.test.ts` — ce que « Défier » et le dé font attendre.
- `server/test/duels-index.test.ts` — le plan de chaque requête qui joint les tentatives d'un duel — par le code du duel ou d'un envoi —, sur une base sans statistiques comme la production, puis sous des statistiques qui égareraient : par le code du duel, jamais par le profil, et jamais toutes les tentatives du serveur pour les duels d'un seul joueur ; et le rattrapage du journal des duels, qui part du `rowid` de la dernière série vue.
- `server/test/duels-contre.test.ts` — défier quelqu'un en particulier.
- `server/test/duels-historique.test.ts` — bilan, records, face-à-face, courbe de la cote.
- `server/test/duels-page.test.ts` — le score d'en face jamais écrit avant l'heure.
- `server/test/duels-place.test.ts` — sa place au classement des duels.
- `server/test/campagne-amis.test.ts` — les amis noués par les défis.
- `server/test/campagne-duel.test.ts` — le défi entre amis d'avant.
- `server/test/campagne-rencontre.test.ts` — le dé : Automate, tout de suite.
- `server/test/amis.test.ts` — la feuille des amis, qui est en ligne.
- `server/test/amis-feuille.test.ts` — la feuille des amis et la page des duels, rendues.
- `server/test/joueurs-croises.test.ts` — les joueurs croisés, à défier ou à ajouter.
- `server/test/modele-du-savoir.test.ts` — le modèle du savoir, qu'Automate et la page des sentiers lisent : ce que vaut chaque difficulté estimée, appris en bloc ; ajusté en fond, chaque passe sur la base en tranches, le même modèle qu'ajusté d'une traite ; gardé dans la base au bit près, repris tel quel au réveil, réajusté de lui une fois vieilli, effacé avec un profil supprimé.
- `server/test/duels-montee.test.ts` — la montée : deux cotes, la cachée qui règle Automate et celle qu'on voit, qui avance pour qui joue ; l'ELO dès la Platine, et l'adversaire sous ses ligues gardées compté à son plancher.
- `server/test/duels-de.test.ts` — le dé à chances égales, sur ce qu'on a choisi : Automate compte comme un adversaire de sa cote.
- `server/test/duels-enjeu.test.ts` — ce qu'un duel met en jeu, dit avant de le jouer, partout où l'on choisit un adversaire, et la feuille du dé qui s'ouvre avant de tirer.
- `server/test/calibrage-duels.test.ts` — le script qui mesure les duels sur une vraie base, éprouvé ici sur une base jetable au vrai schéma : il relit le journal que la cote relit, n'écrit rien et ne nomme personne.

### L'Expédition

L'Expédition est effacée depuis le 31 octobre 2026 — le Cabinet de curiosités l'a remplacée —, et son code a quitté le dépôt le 16 novembre 2026, ses trente fichiers d'épreuves avec lui. Ses parties restent dans les bases (`mode = 'expedition'`) et se lisent comme avant : ce qui suit garde ce qu'elle a laissé — ses lignes, et le code né pour elle que le Cabinet lit encore.

- `server/test/apres-l-expedition.test.ts` — rien n'est repris : une expédition finie, une autre restée en route et leurs réponses écrites à la main, lues par les routes aux nombres mesurés sur le code d'avant (expérience, confettis, précision, écussons, carnet, compagnon, la voie rangée d'un légendaire, la correction de chaque forme, le signalement et la mesure au QG) ; l'expédition en route qui ne bloque rien, ses adresses en 404 « Introuvable » et `/expedition` vers le Cabinet ; la table des gestes qui ne se crée plus ; une ligne du Globe-trotter qui se tait ; aucun joker hors d'elle.
- `server/test/tirage-d-une-escale.test.ts` — le tirage d'une escale, par lequel le Cabinet tire ses questions : ce qu'il lit, compté, et ses règles.
- `server/test/lettres.test.ts` — ce qui se compose d'une réponse, que le Mot mystère lit : le gabarit, la règle sur la vraie base, ce qu'on en a composé.
- `server/test/frise.test.ts` — la frise : ce qu'une ligne d'événement doit être, ce que le téléphone envoie et ce que le serveur relit d'une frise jouée, les événements livrés relus contre la base, de quoi tirer une frise du Cabinet dans chaque catégorie.
- `server/test/details.test.ts` — les images du détail, que le Détail du Cabinet montre : quatre cadrages emboîtés par tableau, 40 Ko au plus chacun, un peintre mort depuis soixante-dix ans révolus, chaque tableau demandé par une question de la base, et sa question « Qui a peint… ? ».
- `server/test/explorateur.test.ts` — L'Explorateur, la piste née au niveau d'explorateur de l'Expédition : aux traversées gagnées du Cabinet, ses paliers d'avant gardés et cités à leurs détenteurs, tu et jamais décerné là où le Cabinet est fermé.

### Le Cabinet de curiosités

Une partie est une série de la campagne (`mode = 'cabinet'`), qui n'y touche que par sa porte : la porte elle-même (`server/test/porte-de-la-campagne.test.ts`), le tirage à la pièce, ce qui n'est pas une question de la base, ce que ses manches font compter vu, le journal des réponses et le mode d'une partie ont leur ligne [avec la campagne](#la-campagne-et-sa-base). Ce que le produit en dit : [le Cabinet de curiosités](../produit/le-cabinet.md) — la traversée, depuis le soir du 31 octobre 2026 ; les fichiers qui gardent le musée d'avant (ses mots, sa poussière, sa visite, sa tour, ses gardiens réveillés) gardent ce que le serveur sert encore, sans écran. Ses épreuves partent du banc du Cabinet (`server/test/cabinet-banc.ts`) — sa base d'essai, ses magasins seuls, ou un vrai serveur — ou des plans d'essai (`server/test/cabinet-plans.ts`) pour les règles pures ; le calendrier du Cabinet y est fermé, sauf dans `server/test/cabinet-saisons.test.ts`.

- `server/test/cabinet-banc.ts` — pas un fichier de tests : une base d'essai du Cabinet et ses magasins sur un fichier `file:` — plusieurs « serveurs » sur la même —, un vrai serveur (`bancDuCabinet`) et de quoi y jouer par les routes, les réponses lues dans le plan figé en base.
- `server/test/cabinet-plans.ts` — pas un fichier de tests : un contenu tiré de chacun des dix jeux, petit et lisible, un départ, et une partie jouée geste à geste comme le serveur la jouera, l'heure d'arrivée de chaque geste à la main.
- `server/test/cabinet-regles.test.ts` — une partie jouée en pur, de son départ à son bilan : le pli des gestes, les pièces qu'il range, les étoiles après les pouvoirs, le cadre doré, l'issue, la poussière, la lecture d'un départ, d'un geste et d'un bilan — chaque version écrite en dur —, le musée : la visite, la série, les gardiens dus, les refus.
- `server/test/cabinet-chronos.test.ts` — le chrono, pur : figé au départ, la grâce, l'échéance, la pause, les deux étapes du Pari et de la Réplique, Prendre son temps ; puis par les routes, à l'horloge du banc ; et jamais l'horloge de la machine dans le code du Cabinet.
- `server/test/cabinet-jeux-base.test.ts` — le Pari, l'Éclair, le Mot mystère et le Filet, les quatre jeux qui posent une question de la base : leurs règles pures — au Pari, ce qu'un pari perdu laisse, figé au tirage (`unPari`), une étoile depuis le 12 novembre 2026, rien pour un tirage d'avant ni pour une manche quittée —, leur tireur au serveur, une partie entière par les routes.
- `server/test/cabinet-filet-en-deux-temps.test.ts` — le nouveau Filet par sa règle pure (le 9 novembre 2026, `retours/2026-11-09/le-nouveau-filet.md`) : quatre époques aux bornes rondes qui ne passent jamais dans l'avenir, des ordres de grandeur où une réponse pile sur une borne est des deux tranches, une piste régulière où chaque « + » change la valeur jusqu'au bout, la distance qui juge d'abord de part et d'autre d'une borne et l'écart d'une grandeur lu au dixième, les deux aides — une étoile chacune, jamais le cœur ; offerte par Éclairer, rien —, rien au téléphone qui dise où est la réponse, les repères — un par époque, aucun si le sujet de la question en vide une —, la place de la réponse tirée avec des poids ; puis son branchement — le registre qui choisit la règle par la forme du tirage, une épreuve jouée au pli, son départ et ses gestes relus à leur forme ; puis son tireur, sur de vraies questions de son contenu (`vraiesQuestionsDuFilet`, `cabinet-banc.ts`) — l'acte de l'épreuve (`sePoseALActe` : l'acte II pose aussi ce que l'acte I pose, depuis le décalage du 12 novembre 2026), l'indice jugé, les repères de la même unité, jamais deux fois la même valeur, les autres actes quand le sien n'a rien, le Filet d'avant quand le serveur ne tire pas en deux temps —, une partie libre jouée par les routes, et une épreuve de l'acte II d'une traversée écrite à la main, tirée à l'acte II, sa note (« −1 : ton aide ») ; le tracé, qui ne promet au Filet qu'une catégorie où son acte a de quoi tirer — sa règle pure, la carte d'avant sans liste, et des traversées commencées par les routes ; ses repères à soi — une année placée sans aide revient, marquée sienne, à la partie suivante, et jamais celle qu'une aide a placée. Le cœur qu'une aide ne prend jamais se joue dans `server/test/cabinet-traversee.test.ts`, son secret par les routes dans `server/test/cabinet-secret.test.ts`.
- `server/test/cabinet-filet-en-deux-etapes.test.ts` — le Filet en deux étapes (le 17 novembre 2026 : « si tu choisis la mauvaise époque, tu as automatiquement faux ») : une mauvaise époque ne prend rien à ce que la valeur rapporte ; l'époque se choisit pour de bon, et la bonne ne part au téléphone qu'ensuite ; aucun refus ne la trahit avant — un lancer d'emblée se refuse dans les mêmes mots, dans la bonne piste comme dans une autre — ; une grandeur pile sur une borne ouvre la piste de la tranche choisie ; une aide payée ne prend que ce que la manche valait ; chaque étape a son chrono, l'échéance de la première ne coûte que l'époque, celle de la seconde garde l'époque trouvée ; un téléphone éteint laisse les deux expirer à leur heure. Par la règle pure, par le pli, puis par les routes. Les écrans : `cabinet-ecran-filet.test.ts` ; la règle d'un seul lancer, qui juge encore les manches tirées avant : `cabinet-filet-en-deux-temps.test.ts`.
- `server/test/cabinet-ecran-filet.test.ts` — l'écran du nouveau Filet, une décision par écran depuis le 12 novembre 2026 (`retours/2026-11-12/le-filet-en-deux-ecrans.md`), rendu en HTML sur les vues qu'un vrai serveur rend à une joueuse qui joue par les routes : l'écran des époques — quatre lignes qui disent leurs bornes et leur repère, les aides au pied collé et leur phrase, la carte qui éclaire sans bouton à elle, rien de la réponse ni de l'indice —, une époque touchée, l'écran de la valeur — l'époque choisie et de quoi en changer, le nombre entre ses deux crans, la piste, son repère écrit, les deux anneaux en étoiles dessinées, les grands pas, « Lancer le filet » seul au pied —, ce qui reste après « Deux époques de moins », l'indice offert sous la question, la révélation — la bonne et son choix écrits, d'où viennent les étoiles, ce que l'aide a pris —, un lancer à côté et une manche laissée au temps ; ce que la page tient — ses deux écrans, « changer d'époque », la phrase des aides — et ce qui part à l'échéance ; l'aiguillage des deux Filets (`FILETS`), qui laisse au Filet d'avant son écran, le bouton de sa carte et aucun pied ; ce que l'écran importe de sa règle, et ses classes à lui (`.cab-epoques`, la Frise ayant `.cab-frise`).
- `server/test/cabinet-jeux-images.test.ts` — le Détail et la Frise : leurs règles, leur tirage sur la base livrée, la route des cadrages — rien avant d'être atteint, l'adresse d'un tirage, jamais celle d'une manche —, une partie de chacun par les routes.
- `server/test/cabinet-jeux-neufs.test.ts` — l'Épingle, les Indices et la Réplique, les trois jeux du contenu neuf : leurs règles, leur tirage sur le contenu livré — le jamais vu d'abord —, une partie de chacun par les routes, et tes murs.
- `server/test/cabinet-quiz.test.ts` — le Quiz, le dixième jeu : sa règle pure — quatre questions jugées ensemble, Éclairer question par question, rien de la bonne réponse avant le verdict, une seule pièce hors de la base —, son tireur sur une base d'essai — le sujet promis d'abord, sinon la catégorie, sinon une autre —, les thèmes que la carte peut promettre, famille par famille, et une épreuve du Quiz jouée par les routes d'une traversée.
- `server/test/cabinet-pouvoirs.test.ts` — les cinq pouvoirs des cartes-bonus par les routes : ce que chacun fait, combien de fois, ses refus mot pour mot ; ce qu'en disent la manche, le bilan et l'annonce ; la carte-bonus figée au départ — jamais une qu'il n'a pas, ni un Divin, ni un joker de l'Expédition.
- `server/test/cabinet-contenu.test.ts` — le contenu neuf livré — les lieux, les fiches, les répliques, les frises à thème — et ses juges, une seule copie ; ce qu'il doit tenir, au rythme du musée et à celui de la traversée, le Détail joué par son vrai tireur.
- `server/test/cabinet-epingle-indices.test.ts` — les indices de l'Épingle : un indice se demande sans rien trancher, la manche met en jeu une étoile de moins à chacun, la distance décide dessous ; rien que les indices demandés dans la vue ; le lieu, ses indices et leur barème relus tels quels d'un tirage, un tirage d'avant sans ; un indice raconte un fait — le juge refuse une distance, une durée de trajet, une direction, la commune, le département — ; chaque lieu livré a les deux siens ; puis par les routes.
- `server/test/cabinet-detail-promis.test.ts` — le Détail ne se promet qu'à qui a du neuf : les fenêtres neuves comptées, le seuil, les tableaux livrés, puis par les routes — la carte et les assauts d'une traversée sans Détail pour qui a tout vu de la semaine.
- `server/test/cartes-des-rencontres.ts` — pas un fichier de tests : le catalogue des cartes peintes des rencontres et leurs familles, figés le 16 novembre 2026, contre lesquels le suivant relit les œuvres — comparé aux rencontres elles-mêmes jusqu'à leur départ, le même jour.
- `server/test/cabinet-catalogue.test.ts` — le catalogue relu contre les rencontres (figées), les peintures, les légendaires et les saisons ; les tables gelées écrites en entier ; chaque constante de `shared/cabinet/bareme.ts` contre sa ligne des [barèmes](../reference/baremes.md), les jeux livrés contre `JEUX_PRETS` ; les imports des modules légers, et ceux du serveur du Cabinet, qui ne tirent ni la campagne, ni le quiz du jour, ni les Divins.
- `server/test/cabinet-secret.test.ts` — l'invariant 1, jeu par jeu : rien de ce qui juge avant le verdict de sa manche, ni une rechange de « Changer », ni la graine de la partie, ni celle de la visite, ni l'œuvre visée d'une case ; chaque réponse lue en entier, pour qu'un champ neuf s'y voie.
- `server/test/cabinet-journal.test.ts` — ce que le Cabinet écrit au journal des réponses : une ligne par pièce, juste dès deux étoiles naturelles, sa forme, le pouvoir qui l'a aidée (`joker`), `cab:` devant ce qui n'est pas une question de la base ; l'expérience créditée une fois, à la fin ; aucune réponse modifiée ni effacée.
- `server/test/cabinet-montee.test.ts` — la tour : le pli d'une montée relue de ses parties du jour (une porte ouverte à son seuil figé, fermée elle coûte un cœur, le sommet, deux parties au même étage), les portes tirées de la graine (les mêmes à chaque page ; l'œuvre de la salle au jeu où elle se trouve, le coffre, une salle complète, un musée plein), le départ d'une porte (refusée si elle a changé, la carte-bonus de toute la montée), le record ; puis une montée jouée par les routes — l'œuvre d'une porte ouverte qui entre au musée, sans poussière, les portes fermées jusqu'au dernier cœur, le record relu après un redémarrage.
- `server/test/cabinet-routes.test.ts` — la page, commencer en visite, en chasse ou en libre, un geste à son rang, la reprise après un redémarrage, la partie d'hier close à la page du lendemain, la suppression d'un profil avec des lignes dans les trois tables, le plafond des départs.
- `server/test/cabinet-traversee.test.ts` — la traversée en trois actes jouée en pur (`shared/cabinet/traversee.ts`) : les dix cartes et leur phrase à chaque niveau, les gardiens (des légendaires du Cabinet, rangeables, leur devise sans un mot de jeu) et les jeux de leurs assauts (tous sauf la Frise, à tirage égal, jamais le même premier jeu, relus avec le départ ; une traversée d'avant garde les trois de son gardien), la carte des trois actes — trois chemins, un coffre, le marchand, le gardien, des diagonales qui ne se croisent jamais, un thème du contenu jamais deux fois —, l'or de chaque étoile et le cœur de chaque manche ratée, quitter qui ne fuit rien, la Cagnotte, la Parade, Quitte ou double, le Second souffle, le coffre et le marchand, les assauts contre un gardien jusqu'à sa chute, l'acte suivant, le légendaire au bout ; les marches d'une épreuve et d'un assaut — le Filet et la première question du Pari un cran sous les autres jeux, la question du pari toujours difficile ou experte — ; ce qui se relit, l'épreuve vue comme une partie du Cabinet (la version 3 du départ, deux mises au plus haut), et les chemins d'ici qui mènent à une étape lointaine (`cheminsVers`)
- `server/test/cabinet-traversee-routes.test.ts` — la traversée par ses routes : un profil seulement, trois cartes pour partir, une seule en route ; aller vers une épreuve y entre — sa partie, ses cartes, ce qu'elle vaut déjà —, quittée elle se conclut et coûte ses cœurs ; le gardien à terre avant la dernière manche, l'épreuve quittée et conclue par la lecture suivante, sans plus rien à reprendre ; le rang, les refus en mots, le cloisonnement, la relecture après un redémarrage, l'abandon ; s'en aller en plein assaut d'un gardien, d'un geste — l'assaut quitté comme « Quitter », conclu, puis la traversée abandonnée, ou perdue si son dernier cœur tombe ; le geste répété, d'avant ou sur un assaut déjà fini, sans effet ni double peine ; le légendaire choisi au bout, rangé sur l'étagère
- `server/test/cabinet-defis.test.ts` — les défis de tes cartes : leur catalogue — dix défis à trois rangs, et ce que le module léger de l'album en recopie (le nom des cartes) —, plus une épreuve de maître qui tombe, et le légendaire qu'elle avait donné qui reste, ce qu'une traversée gagnée ou perdue fait tomber épreuve par épreuve — un rang donne ceux d'en dessous, une épreuve conclue sans ce qui y a servi ne prouve aucun « sans » —, la lecture de ce qui a servi sur `conclure`, ce qui se range une seule fois sous `#cabinet`, la relecture du démarrage sur une vraie partie quittée, et ce qu'ils rapportent : les confettis au solde, le titre de l'Or porté, la gerbe des cartes, le Djinn ; et L'Explorateur, qui tombe au choix du légendaire d'une traversée gagnée, rangé sous elle.
- `server/test/cabinet-trophees.test.ts` — les trophées du Cabinet (le 4 novembre 2026) : leur catalogue — un exploit par condition, payé selon sa rareté, une piste par jeu à l'emoji de son jeu, leurs seuils écrits en toutes lettres —, le résumé de la version 2 et ce qu'il compte (les épreuves menées au bout, les parfaites, l'or rapporté, les cœurs du coup final), chaque exploit sur une traversée gagnée et elle seule, ce que les pistes comptent de toutes ses traversées (les gardiens différents, les victoires d'affilée qu'une rendue ne coupe pas) ; puis au serveur : une traversée gagnée par la route — ses exploits rangés sous elle et payés, ses pistes comptées et leurs paliers tombés à sa fin —, une deuxième qui repaie l'exploit, une abandonnée qui compte sans exploit, la relecture du démarrage — résumé refait, exploits rangés, paliers jugés, une fois —, et une épreuve de maître d'avant qui se tait, son légendaire gardé.
- `server/test/cabinet-charge.test.ts` — deux serveurs sur la même base, une écriture refusée, la suppression d'un profil sous un départ, les tas d'une liste neuve tour par tour — ce que le disque donne lu en tranches —, les allers-retours de chaque route comptés, et l'accueil qui dit le musée sans un de plus.
- `server/test/cabinet-index.test.ts` — le plan de chaque lecture du lot froid et de chaque garde des lots d'écriture, sans statistiques comme la production : jamais le parcours d'une table qui grandit avec l'histoire.
- `server/test/cabinet-poussiere.test.ts` — la poussière d'or par les routes : acheter une œuvre, dorer un cadre, changer un jeu de la visite, le cartel, « Mes réponses » ; le solde vérifié dans l'instruction même, même par deux serveurs ; rien pendant qu'une partie attend ; « Retenter » et les cinq libres payées ; rien de la poussière hors du Cabinet.
- `server/test/cabinet-gardiens.test.ts` — les gardiens : ce que le musée doit comparé à l'étagère, seul ce qui manque rangé sous `#cabinet` ; leur annonce à la fin d'une partie, à un achat, à une dorure, à la page qui suit la partie d'hier ; la luciole à la première salle complète — et plus L'Explorateur, qui compte les traversées gagnées depuis le 1er novembre 2026 ; un rangement raté rattrapé ; jamais un Divin.
- `server/test/cabinet-saisons.test.ts` — les gardiens de saison, à leur seule fête : la première œuvre gagnée en jouant pendant Halloween range `saison:halloween` sous `#cabinet` ; ni un achat, ni une dorure ; le seul fichier qui rouvre le calendrier du Cabinet.
- `server/test/cabinet-ouverture.test.ts` — où le Cabinet répond : hors de la production toujours, en production sous son drapeau, la balise du Cabinet fermé, ses routes en 404 dites en mots ; la maintenance qui ferme le départ d'une traversée (depuis le 10 novembre 2026) et, du musée, le départ d'une partie, ses achats, ses dorures et son échange — jamais un geste : la traversée en route va au bout ; puis l'Expédition partie — plus un drapeau ni une option au serveur, chacune de ses adresses en 404 « Introuvable », `/expedition` qui mène au Cabinet, la page du Cabinet qui ne dit rien d'une expédition restée en route, l'album sans sa voie, qui donne toujours son légendaire.
- `server/test/cabinet-ecran.test.ts` — la page rendue en HTML sur ce qu'un vrai serveur rend : son code et sa donnée de départ, ce qu'elle ne télécharge pas, l'épreuve par-dessus la carte et son entrée d'historique, le titre de l'onglet ; le musée qui dort (ses cimaises, une salle, le cartel, la visite, les jeux libres) ; des parties des six premiers jeux jouées par les routes et chaque écran de leurs vues ; `api.cabinet` contre un faux `fetch` puis par les routes ; le bouton de l'accueil ; chaque taille et chaque contraste de sa feuille de style ; le choix des cartes de la traversée, qui tient sur un écran — ses dix lignes, ce qu'elles disent à l'œil et à l'oreille, trois cartes prises, les pas de hauteur de sa feuille, et ses deux lignes de description que la page mesure avant de les garder.
- `server/test/cabinet-ecran-neufs.test.ts` — de même pour l'Épingle, les Indices et la Réplique : la carte de France, ses calculs et ses gestes, jamais le lieu hors du dessin ; les pas de l'Épingle retenus au profil ; ses indices à l'écran — le bouton au pied, l'indice sous la question, leurs mots pris au barème — ; le souffle des noms ; la Réplique quittée au bon mot ; tes murs, que leur route rend encore.
- `server/test/cabinet-toile.test.ts` — ce que la carte en 3D de la traversée écrit sur ses toiles 2D (`client/src/views/cabinet/toile.ts`), là où un iPhone ne dessine pas comme Chromium : l'emoji d'une médaille écrit d'une encre pleine, jamais du dégradé de son disque (« Icône noire sauf pour le coffre », le 16 novembre 2026) ; la pastille d'une étiquette tracée sans `roundRect` ; et le client relu — aucun `fillText` ni `roundRect` hors de ce module.
- `server/test/cabinet-mots-du-musee.test.ts` — chaque phrase que la tablée du 26 octobre 2026 a lue de travers, rendue sur ce que le serveur rend : le cartel d'une œuvre gagnée à un autre jeu que le sien, et d'une doublée ; deux cadres vides qui ne portent plus le même nom à l'oreille ; le carnet de l'Éclair ; le Scarabée ; le musée qui ne promet plus deux minutes ; le titre de l'œuvre au bilan ; et les mots de la documentation.
- `server/test/cabinet-calibrage.test.ts` — le calibrage (`server/scripts/calibrage-cabinet.ts`) joue les règles du code : ses planchers, une mesure stable, son plafond, et ce que fait un joueur au hasard au Filet d'avant, au Détail et au Mot.
- `server/test/cabinet-calibrage-modele.test.ts` — le modèle du calibrage, corrigé après la tablée du 25 octobre 2026 — ce que le joueur sait : le rang selon la force aux Indices, la marche au Filet d'avant, le temps du Pari, la zone d'Éclairer à l'Épingle, le joueur « tablée », la Frise en années ; et au nouveau Filet, l'acte de l'épreuve, et l'indice pris qui garde le cœur.
- `server/test/cabinet-calibrage-cartes.test.ts` — le même modèle, ses cartes-bonus : la mise au Détail sans rien savoir, Changer qui paie sa lecture à chaque jeu — aux trois Filets — et ne lit pas l'avenir, Miser jamais pire que sans carte.
- `server/test/cabinet-calibrage-parties.test.ts` — le même modèle et ses parties : les quatre œuvres de départ au tableau des jeux, jamais plus de parties parfaites qu'à sept étoiles. Les trois se coupent sur leurs thèmes : en un seul fichier, 117 s à huit fichiers à la fois (le 1er novembre 2026).
- `server/test/cabinet-calibrer-le-musee.test.ts` — le même modèle et le musée : le chasseur qui éveille son gardien avant l'occasionnel, le musée qui se remplit jour après jour. Coupé de `cabinet-calibrage-parties.test.ts` le 18 novembre 2026 : 25 s seul, il y avait passé les deux minutes d'un fichier sur une machine lente de la CI. Son nom le range après `cabinet-calibrage.test.ts` : nommé `cabinet-calibrage-musee`, il décalait ce dernier, le plus lourd, dans la tranche de `cabinet-calibrage-cartes.test.ts`, qui a passé ses deux minutes à son tour. Le musée qui se remplit venait de `cabinet-calibrage.test.ts` (le 9 novembre 2026), qui les avait passées de même : son script lisait toute la base à chaque lancement, quatorze fois (`themesDuContenu`, à la première carte tracée désormais).
- `server/test/calibrage-du-cabinet.ts` — pas un fichier de tests : le calibrage lancé et lu comme ses deux fichiers d'épreuves le font — un seul en durait plus d'une minute.

### Le Grand Prix

- `server/test/grand-prix.test.ts` — les règles pures : une barre ou un refus à quatre points, le chrono plafonné à l'obstacle, ceux qui l'ont battu — dans l'ordre d'arrivée, à quel essai, de combien —, qui bat qui, le parcours — les thèmes à tour de rôle, le jamais couru d'abord, le déjà vu en campagne en dernier —, le rythme du fantôme, les légendaires secrets et leurs voies rangées, les flots ; puis une journée au banc, l'horloge au jour du Grand Prix : l'aperçu du fantôme — ses thèmes du plus joué au moins joué, les trois cochés d'office —, le QG qui le programme — un fantôme qui n'a pas assez joué, un terrain vide, trop large ou d'un thème qu'il n'a pas joué, un avatar hors de la liste, un second le même jour, refusés ; le quiz du jour hors du vivier —, une course gagnée obstacle par obstacle, le thème au-dessus de chaque question, une question que le coureur a déjà jouée hors de sa première course, une réponse renvoyée qui rend la même révélation, une réponse trop tard, un obstacle laissé au temps, un abandon, Pégase portable par qui l'a gagné seulement, le bilan et le flot d'honneur de la fêtée, le carnet et le profil qui le dit, puis le lendemain.

### Le puits du Sphinx

- `server/test/puits-enigmes.test.ts` — chaque énigme à livre ouvert, résolue par le programme avant d'entrer : son nom qui n'est qu'à elle, son moule, sa source et son récit ; sa solution rejouée coup par coup par le chemin même du joueur (`rejouer`), qui vaut trois étoiles ; les nombres des auteurs retrouvés par le programme, énigme par énigme (jamais écrits ici : le propriétaire joue aussi) ; une énigme tirée, la même à chaque graine, résolue sur vingt-cinq, et plus longue plus bas ; une défaite qui fait repartir l'énigme, un coup refusé qui arrête la partie, « Recommencer » qui ne compte qu'un tour ; une charge mal formée, un refus et jamais une exception ; la chute d'une énigme par son niveau, et le puits qui durcit tous les six paliers.
- `server/test/puits-routes.test.ts` — le puits du Sphinx par ses routes, sur un serveur jetable : scellé au départ (la page dit les maîtres qu'on tient, ses portes répondent 423, sans profil 401), descellé pour tous par le premier qui tient ses douze maîtres — son nom y reste, un second n'efface pas le sien —, ouvert d'avance à un testeur ; une partie de l'atelier jugée par le rejeu de ses gestes, jamais par la parole du téléphone (deux envois, un réseau qui bégaie ne compte rien deux fois, une partie finie ne reprend plus de gestes) ; une corde qui fait descendre de sa chute et change les cordes du palier suivant, la profondeur dite par l'accueil sans relire la base ; un coup refusé qui arrête la liste là ; la langue au chat, qui ne reprend jamais l'or ; une charge mal formée, la partie d'un autre ; en production, tant qu'il n'y est pas, ni route ni rangée sur l'accueil ; un profil supprimé qui emporte ses parties et son résumé.
- `server/test/puits-ecran.test.ts` — le puits du Sphinx côté téléphone, ce qui ne se voit qu'en lisant le code ou en rendant ses écrans dans Node : chaque moule du catalogue a son plateau et son dessin (une corde que le serveur propose se joue à l'écran) ; un coup du téléphone mène où le serveur conclura — refusé, il ne s'ajoute pas ; un malheur se montre puis l'énigme repart ; la solution gagne ; la margelle dit la profondeur et tend ses trois cordes, l'atelier range chaque énigme sous son socle ; la salle pose le plateau de son moule, compte ses coups, et ne garde plus d'issue quand on regarde la solution ; sur l'accueil, le puits partage la rangée du Cabinet sans une ligne de plus, leur nom entier à l'oreille, et scellé il dit ce qui l'ouvrira — sans puits sur ce serveur, rien ne change ; la page ne fait venir ses feuilles qu'à la demande (aucun composant n'en importe une), la feuille ne vise que ses classes `pz-` et aucun texte n'y passe sous onze pixels ; sans profil, l'écran dit comment entrer. Ce qui tient à l'écran se mesure à `rendu-puits.ts`.
- `server/test/puits-trophees.test.ts` — ce que le puits du Sphinx rapporte aux profils (le 29 novembre 2026), sur un magasin de profils à fichier, les crochets `puitsDuProfil` et `puitsOuvert` posés à la main : le catalogue (huit pistes aux trois paliers croissants, deux exploits, chacun sa part et sa page « Puits »), aucun palier du puits jugé par une soirée, la page de l'album qui se tait tant que le puits est scellé et qu'on n'y a rien fait (et qui paraît sinon, après le Cabinet), `accorderLesTropheesDuPuits` qui range une fois — un exploit redit ne se compte pas deux fois —, `ecrireXpDuPuits` qui réécrit sa ligne `#puits` sans rien doubler, le terme de confettis du solde et le cadran de la carte
- `server/test/puits-fonds.test.ts` — les quatre fonds de carte du puits du Sphinx (le 29 novembre 2026), le magasin des profils à fichier et ses crochets `puitsDuProfil` et `puitsOuvert` posés à la main : chaque fond s'ouvre à son palier et pas un palier avant (la règle pure), `fondsOuvertsDe` lit la profondeur, un fond ne se porte pas sans son palier (le refus de `update`, derrière `PUT /api/joueur/moi`) et se porte avec, le refus qui ne dit pas la règle d'un fond du puits scellé, le catalogue montré (`fondsMontres`) qui se tait tant que le puits est scellé et qu'on n'y a rien fait — la collection et l'album du style ne le comptent pas — et se montre dès qu'il est ouvert ou qu'on y a descendu, un fond possédé toujours, et la feuille de style qui a un décor pour chaque clé, sans or écrit en dur ni mouvement
- `server/test/puits-themes.test.ts` — les deux thèmes du puits du Sphinx, Le Papyrus (palier 40) et La Nuit du Sphinx (palier 80) (le 29 novembre 2026), sur le magasin des profils à fichier, ses crochets `puitsDuProfil` et `puitsOuvert` posés à la main : chaque thème s'ouvre à son palier et pas un palier avant (`themeGagne`, la règle pure, et un palier relevé qui le reprendrait), jamais en boutique ni à l'envie ni achetable, il se porte avec son palier (`PUT /api/joueur/moi`, sa plaque aussi) et se refuse avant — le refus qui dit « n'existe pas » plutôt que sa règle tant que le puits est scellé —, la profondeur qui s'efface le reprend, le catalogue montré (`themesMontres`) qui se tait tant que le puits est scellé et qu'on n'y a rien fait — le compte de la collection ne bouge pas — et se montre dès qu'il est ouvert ou qu'on y a descendu (leur lieu mène à `/puits`), un thème possédé toujours, et leur feuille, sans image ni police venue d'ailleurs
- `server/test/puits-legendaires.test.ts` — Dédale (palier 100) et Œdipe (cinquante énigmes écrites à trois étoiles), les deux légendaires du puits du Sphinx (le 29 novembre 2026) : le catalogue (une seule voie chacun, `puits:dedale` et `puits:oedipe`, voies rangées qui ne sont pas des trophées) ; Dédale qui tombe à 100 et pas à 99, Œdipe à 50 et pas à 49, une seule fois, rangés sous `#puits:<partie>` par `accorderLesTropheesDuPuits` et annoncés comme légendaires, jamais comme trophées ; un seuil relevé qui ne reprend rien (la ligne rangée donne le légendaire quelles que soient les statistiques, même au redémarrage) ; la surprise — scellé et rien fait, absents de l'album, de ses comptes, de ses lieux et du « plus proche » ; ouvert ou joué, présents ; possédés, toujours (`legendairesVisibles`, `puitsMontre`) ; et, sur un serveur jetable, la fin d'une partie qui annonce Dédale et le refus de le porter avant de l'avoir gagné
- `server/test/puits-classement.test.ts` — « Les plus profonds », par sa route sur un serveur jetable, les profondeurs écrites à la main dans `puits_comptes` puis relues au réveil : l'ordre et les rangs partagés, un profil sans profondeur absent, un masqué du quiz du jour absent pour les autres et présent pour lui, un suspendu absent, deux homonymes marqués à l'affichage et jamais en base, une réponse qui ne porte que les champs d'une ligne de classement (ni identifiant de connexion, ni rien d'une énigme), sa propre ligne à part au-delà des cinquante, et la route fermée comme la page (scellée, en maintenance, sans profil)
- `server/test/puits-strates.test.ts` — les strates du puits (le 29 novembre 2026 au soir), purement visuelles : leur règle pure — de plus en plus épaisses, nommées jusqu'au Magma puis par leur rang, chacune où finit la précédente, une réplique du Sphinx en italique et sur deux lignes au plus, sans emoji —, une strate franchie une fois et jamais deux d'un coup, la carotte (six couches au plus, la sienne remplie de ce qu'il y a descendu), la margelle qui la dit sans une ligne de plus, l'écran de fin et le Sphinx qui l'annoncent de la profondeur que le serveur a dite, ses styles dans la feuille de toute l'application, et la carte d'un joueur qui la montre au cadran « Le puits », en soirée comme seul
- `server/test/puits-secrets.test.ts` — les énigmes à secret du puits (un code caché, le nom du menteur, une lettre en clair), dont la réponse ne part jamais au téléphone avant la fin : les huit moules et leurs champs secrets nommés ; leur règle au serveur seul (ni `shared/` ni `client/` n'importent leur dossier, et les types partagés de leurs vues ne déclarent aucun champ secret) ; aucune vue ne porte un champ secret ni l'explication, à aucune profondeur, au départ comme après chaque coup, pour les énigmes écrites et tirées ; et par les routes, la partie, la page relue, un refus et un coup ne disent rien de ce qui se révèle à la fin — gagnée ou ensablée, elle se révèle alors, avec son bilan. Et leur nom ne quitte pas le serveur : le téléphone n'en connaît qu'une clé opaque (`nomAuTelephone`), une par énigme, la même à chaque lecture, qui n'est le nom d'aucune et que le serveur relit (`nomDuJour`), une énigme à livre ouvert gardant le sien ; par les routes, aucune réponse — la page, l'atelier, la partie commencée par sa clé, puis rouverte par son nom de code, un coup, la page d'une énigme en route, la fin, celle d'une énigme faite — ne porte le nom d'une énigme à secret.
- `server/test/puits-devinettes.test.ts` — les devinettes du puits (le 29 novembre 2026), une catégorie à secret écrite par des humains : une réponse jugée comme au Sphinx de l'accueil (sans casse, accents ni article, ses synonymes acceptés) ; une réponse qui brûle, un refus sans essai perdu ; une fausse qui coûte un essai sur trois ; les charges tordues, des refus et jamais une exception ; le souffle — la forme du mot, sa première lettre, sa dernière, qui survit à une réponse fausse et laisse deux étoiles au plus ; la réserve (`server/content/puits/devinettes.json`) — assez de devinettes, chaque famille et chaque niveau, chacune vérifiée, aucun titre ni aucune vue qui dise sa réponse, ce qui brûle jamais juste ; aucun nom de code qui la dise (`nomQuiTrahit`, comparé par `normaliser`, lettres seules — treize s'appelaient « auteur-année-réponse » : le message dit une famille et un niveau, jamais un nom), et les noms quittés retenus par leur seule empreinte (`renommees`), chacune vers une devinette de la réserve ; une partie et un résumé écrits sous un nom quitté, posés à la main dans la base, qui retrouvent leur devinette par les routes — l'or d'une faite (la meilleure de ses deux lignes) dans la page et les comptes, une partie en route reprise et gagnée, le résumé réécrit sous les noms neufs, le QG qui compte la partie d'avant ; les cordes, qui tirent la catégorie avant l'énigme (les devinettes ne les accaparent pas, même les autres énigmes écrites faites : la plus dure reste parfois une tirée) ; et par les routes, l'atelier qui range les familles, un pas soufflé, une réponse qui brûle, une fausse puis la bonne, jugées par le serveur.
- `server/test/puits-gains.test.ts` — ce que le puits rapporte, dit par ses fonctions pures (`shared/puits/gains.ts`, le barème du 29 novembre 2026) : ce qu'une énigme écrite paie (ses étoiles, sa note figée, une étoile sans confetti si sa solution a précédé), le progrès qui paie la différence, un socle « à réponse » qui fige sa note à la première résolution, l'or qui ne se reprend jamais, les comptes relus des énigmes faites, l'expérience et les confettis (les constantes du barème, plus un cas chiffré à la main) et les statistiques des trophées. Les attendus s'écrivent avec les constantes : un barème changé ne fait pas rougir cette épreuve, c'est `docs/reference/baremes.md` qui le dit
- `server/test/puits-gains-routes.test.ts` — le même barème par les routes, sur un serveur jetable : l'expérience et les confettis de chaque fin de partie, l'énigme rejouée à la même note qui ne rapporte rien, la quatrième corde (« Le Sphinx en invente une »), plusieurs énigmes en route avec leurs coups — une n'est « en route » qu'une fois un coup gardé, la neuvième fait oublier la plus ancienne —, une énigme de l'atelier reprise comme corde, la solution vue qui fige la note, l'Éclat une fois par jour (le tirage neutralisé), l'atelier qui paie cinq énigmes tirées par jour, le réveil qui relit `puits_comptes`, et le rattrapage d'un profil d'avant le barème
- `server/test/puits-mission.test.ts` — la mission du jour du puits (« Résous une corde du puits », le 29 novembre 2026) et la contrainte du propriétaire, « il faut que le puits soit ouvert pour donner ce genre de missions, et pas avant » : le tirage et le jugement en pur (jamais sans porte ouverte, les tirages d'avant intacts, jamais deux jours de suite, une corde résolue qui a fait descendre), puis sur un serveur jetable le puits scellé ou en maintenance qui ne la tire jamais ni ne se nomme, un testeur qui la reçoit, le puits ouvert qui la donne, l'atelier qui ne la fait pas et la corde du palier qui la fait, le puits fermé après le tirage qui ne retient ni les trois missions ni le tampon, et pas un aller-retour de plus (l'index partiel qui tient ses cordes).
- `server/test/qg-puits.test.ts` — le puits du Sphinx au QG (`/admin#puits`, le 29 novembre 2026), sur un serveur jetable : la page compte juste ce que les vraies routes ont joué — une énigme écrite résolue, une donnée au chat (le joueur lit « ensablée », le journal `chat`), une devinette ensablée, une énigme tirée, une corde du puits qui fait descendre, une énigme en route —, jour par jour, genre par genre (les familles des devinettes), énigme écrite par énigme écrite, la profondeur de tous et les plus profonds ; elle ne porte que les champs qu'elle a le droit de porter, et aucune solution — ni réponse de devinette, ni champ secret d'un moule à secret, ni explication ; scellée, puis descellée par le premier aux douze maîtres, elle le nomme ; en production, elle dit que le puits n'existe pas sans rien lire ; ni un animateur ni un joueur n'y entrent ; et les dérivations pures — les jours de Paris à l'heure près, les tranches, la médiane, les plus profonds au rang partagé, la réussite sur les parties closes. Ce qu'elle coûte à la base : `qg-charge.test.ts` ; ce qui se voit : `server/scripts/rendu-puits-qg.ts`.

## Pour aller plus loin

- [Les commandes](../reference/commandes.md) — chaque script npm et chaque script de `server/scripts/`
- [Démarrer dans le code](demarrer.md) — installer, lancer, le cycle d'une modification
- [Les conventions](conventions.md) — les commentaires qui disent pourquoi, les erreurs, les dépendances
- [Travailler avec Claude](outillage-claude.md) — la tablée, qui montre ce que les tests ne disent pas
