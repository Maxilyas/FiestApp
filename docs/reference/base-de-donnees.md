# La base de données

> Chaque table des deux bases de FiestApp : ce qu'elle garde, ses colonnes
> clés, si elle porte l'espace, qui l'écrit, qui la lit, et ce qui l'efface.
> Pour un développeur qui touche au stockage, ou qui cherche où vit une
> donnée.

**Dans cette page** : [Les deux bases](#les-deux-bases) ·
[Ce qui vide les bases](#ce-qui-vide-les-bases) ·
[La base locale](#la-base-locale) ·
[La base permanente](#la-base-permanente)

## Les deux bases

| | La base locale | La base permanente |
|---|---|---|
| Moteur | SQLite (better-sqlite3), en mode WAL | libSQL : Turso en ligne, un fichier `quizzes.db` chez soi |
| Adresse | `DB_PATH` (`server/data/quizz.db` par défaut) | `QUIZ_DB_URL` (et `QUIZ_DB_TOKEN`) |
| Ce qu'elle garde | la soirée en cours de chaque espace, et rien d'autre | tout ce qui doit survivre — comptes, profils, quiz, historique, quiz du jour, campagne, QG — et le **miroir** de la soirée |
| Sa durée de vie | **jetable** : le disque de l'hébergeur gratuit s'efface à chaque réveil | permanente |
| Qui l'ouvre | `initDb` (`server/src/core/db.ts`), une seule connexion synchrone | chaque magasin ouvre son client (`clientDistant`, `server/src/core/distante.ts`), avec un délai de dix secondes par aller-retour |
| Ses tables | 7 | 82, plus `soirees_v2`, qui ne vit que le temps d'une migration |

Chaque table se crée au démarrage, dans le magasin qui la possède
(`CREATE TABLE IF NOT EXISTS`) ; une colonne venue après coup s'ajoute par
`addColumn` dans la base locale (`server/src/core/db.ts`) et par
`ajouterColonne` dans la permanente (`server/src/core/distante.ts`), qui lit
le schéma au lieu de deviner, et dont l'échec arrête le démarrage. `meta` est
créée par trois magasins, d'où quatre-vingt-douze `CREATE TABLE` pour
quatre-vingt-dix tables.

**L'espace.** Un compte d'animateur **est** un espace : `accounts.id` sert de
`space_id` à tout ce qui appartient à une soirée ou à une bibliothèque. Ce
qui appartient à une personne — son profil, son quiz du jour, sa campagne —
se range par `profile_id`, sans espace. Le pourquoi :
[Les données](../architecture/donnees.md).

## Ce qui vide les bases

« Nouvelle soirée » n'existe plus comme geste : l'ancien message
`host:resetParty` mène à la clôture. Voici, geste par geste, ce qui s'efface.

| Le geste | La base locale (cet espace) | Le miroir (`party_*`, cet espace) | Le reste de la base permanente |
|---|---|---|---|
| « Clore la soirée » — à l'écran commun, à la barre du chef, depuis le QG pour une soirée laissée en plan, ou « Terminer le quiz » sur le dernier quiz du programme | les sept tables, **après** le miroir | effacé **d'abord** ; s'il refuse, rien ne bouge | la soirée reste dans `soirees`, ses crédits restent ; le code du salon se ferme (`salons.ferme_le`) |
| « C'était un essai » (et une clôture sans rien de joué) | les sept tables, après le miroir | effacé d'abord | l'archive (`soirees`) et tout ce qu'elle avait crédité aux profils (`profile_xp`, `profile_badges`, `profile_eclats`) |
| Retirer une soirée de l'historique (« Mon compte ») | — | — | la ligne de `soirees` et ses crédits, comme un essai |
| Exclure un invité | sa fiche (`players`), ses gains (`score_entries`), ses réponses (`answer_log`) | les mêmes lignes | sa ligne d'expérience de la soirée et l'Éclat tiré ce soir-là |
| « Reposer » une question, « Annuler les points » | les réponses de la question (`answer_log`) ; les gains, en ajout seul, ne s'effacent pas | les mêmes réponses | — |
| Retirer un prix remis, une équipe | sa ligne (`team_bonus`, `teams`) | la même ligne | — |
| Supprimer un espace (« Les salons », au QG) | tout ce que l'espace avait (`wipeSpace`) | tout ce que l'espace avait | ses quiz, ses photos, ses programmes, ses partages, son entrée au catalogue, son code de salon, son historique, ses sessions et liens d'activation, son compte — et, si l'administrateur le choisit, ce que ses soirées avaient crédité |
| Supprimer un profil (« Les profils », au QG) | — | — | sa fiche et ses sessions, son expérience, son étagère, ses Éclats, ses achats, les dons reçus, ses missions du jour et ses coffres, ses parties du quiz du jour et ses podiums, ses signalements, son masque, ses rappels du soir, ses séries de campagne et leurs réponses — et, avec elles, les tranches gardées du journal des réponses de tous (`campagne_tranches`), que le réveil suivant refait —, ses paliers repris, ses envois et ses listes d'amis |

Et ce qui s'efface tout seul : au démarrage, les sessions et les liens
d'activation expirés, les sessions de profil expirées, les codes de salon
fermés depuis plus d'une demi-heure ; au relevé de la santé du serveur, ce qui
a plus de huit jours (`qg_sante`, `qg_demarrages`) ; au ménage des photos, une
photo que plus rien ne cite depuis une heure.

## La base locale

Sept tables, toutes rangées par `space_id` (un index chacune,
`idx_<table>_space`) — sauf `soiree`, dont c'est la clé. Ce sont les
**journaux** et les registres de la soirée en cours : le moteur y écrit de
façon synchrone, et chaque écriture rejoint aussitôt la file du miroir de son
espace (`server/src/core/backup.ts`). Au réveil sur un disque effacé, elles se
rechargent du miroir — seulement si aucune n'a d'invité ni d'équipe, tous
espaces confondus.

### `players`

Les invités de la soirée en cours, une ligne par fiche.

- **Colonnes clés** : `id`, `name`, `avatar`, `token` (unique : le jeton que garde le téléphone), `team_id`, `profile_id` (vide pour un invité sans compte), `created_at`.
- **Espace** : oui.
- **Écrite par** : `Party` (`server/src/core/party.ts`) — l'inscription, un jeton renouvelé, le rattachement à un profil, un renommage, une équipe, l'avatar relu — et la restauration du miroir.
- **Lue par** : `Party` ; `server/src/server.ts` (les soirées pas encore closes d'un profil) ; le QG (`server/src/qg.ts`) ; la resynchronisation du miroir, et la restauration, qui la compte.
- **Effacée par** : la clôture, l'essai effacé, l'exclusion d'un invité, la suppression de l'espace.

### `teams`

Les équipes de la soirée.

- **Colonnes clés** : `id`, `name`, `emoji`, `position`, `created_at`.
- **Espace** : oui.
- **Écrite par** : `Teams` (`server/src/core/teams.ts`), et la restauration.
- **Lue par** : `Teams` ; la resynchronisation ; la restauration, qui la compte.
- **Effacée par** : une équipe retirée, la clôture, l'essai effacé, la suppression de l'espace.

### `team_bonus`

Les prix remis aux équipes à l'écran, prix libres compris.

- **Colonnes clés** : `id`, `team_id`, `points`, `reason`, `created_at`.
- **Espace** : oui.
- **Écrite par** : `Teams` ; la restauration.
- **Lue par** : `Teams` ; la resynchronisation.
- **Effacée par** : un prix retiré, la clôture, l'essai effacé, la suppression de l'espace.

### `answer_log`

Le journal des réponses : une ligne par invité et par question posée, **y
compris sans réponse**. Le souvenir, le bilan, les statistiques, les hauts
faits et l'expérience s'en dérivent.

- **Colonnes clés** : `id` (auto-incrément), `uid` (unique, tiré à l'écriture locale : l'identifiant de la ligne au miroir), `session_id`, `quiz_title`, `q_index`, `kind`, `player_id`, `answered`, `correct`, `choice`, `value`, `target`, `ms`, `changes`, `points`, `duration_ms`, `observed`, `created_at`, `category`, `team_id` (l'équipe au moment de la réponse ; `''` sans équipe, vide pour une ligne d'avant la colonne), `compagnon` (celui de sa niche — jusqu'au 18 octobre 2026, celui qu'il portait).
- **Espace** : oui.
- **Écrite par** : `AnswerLog` (`server/src/core/answers.ts`), à la révélation de chaque question ; la restauration.
- **Lue par** : `AnswerLog` (et toutes les dérivations de la soirée) ; le QG ; la resynchronisation.
- **Effacée par** : « Reposer » et « Annuler les points » (les lignes de la question, `dropQuestion`) ; l'exclusion d'un invité ; la clôture, l'essai effacé, la suppression de l'espace.

### `score_entries`

Le journal des gains, **en ajout seul** : on n'écrase jamais un total, chaque
gain est une ligne ; une annulation s'écrit en lignes de plus.

- **Colonnes clés** : `id` (auto-incrément), `uid` (unique, tiré à l'écriture locale), `player_id`, `session_id`, `points`, `reason`, `created_at`.
- **Espace** : oui.
- **Écrite par** : `ScoreLedger` (`server/src/core/scores.ts`, `award`) ; la restauration.
- **Lue par** : `ScoreLedger`, qui en tient les totaux en mémoire ; la resynchronisation.
- **Effacée par** : l'exclusion d'un invité ; la clôture, l'essai effacé, la suppression de l'espace.

### `sessions`

Les parties de la soirée : celle en cours et celles qui sont finies.

- **Colonnes clés** : `id`, `status` (`running` ou `ended`), `participant_ids` (JSON), `state` (JSON : tout l'état de la partie, dont la **copie exacte** du quiz joué), `timers` (JSON : l'échéance de chaque chronomètre), `created_at`, `updated_at`.
- **Espace** : oui.
- **Écrite par** : `GameEngine` (`server/src/core/engine.ts`), à chaque changement de la partie — l'état d'une simple réponse à la fin du tour de boucle ; sa copie au miroir part tout de suite à un changement de phase ou de chronomètre, sinon au plus toutes les deux secondes ; la restauration.
- **Lue par** : le moteur, qui reprend la partie et réarme ses chronomètres au redémarrage ; `SpaceRegistry.wakeRunning` (`server/src/core/space.ts`), qui réveille les espaces dont une partie tournait ; `server/src/server.ts` (les photos encore en jeu) ; le QG ; la resynchronisation.
- **Effacée par** : la clôture, l'essai effacé, la suppression de l'espace.

### `soiree`

Le nom de la soirée en cours, tiré une seule fois : une ligne par espace.

- **Colonnes clés** : `space_id` (la clé), `id` (le nom, qui porte une empreinte de l'espace), `held_at` (l'heure de la première question jouée).
- **Espace** : c'est sa clé.
- **Écrite par** : `SpaceRuntime` (`server/src/core/space.ts`, au premier besoin d'écrire sous ce nom) ; la restauration.
- **Lue par** : `SpaceRuntime` ; `server/src/server.ts` (le recalcul au démarrage laisse de côté les soirées en cours) ; le QG ; la resynchronisation.
- **Effacée par** : la clôture et l'essai effacé — les seuls gestes qui oublient un nom ; la suppression de l'espace.

## La base permanente

Quatre-vingt-deux tables, rangées ici par famille, plus une table de migration. La
plupart des magasins gardent ce qu'ils lisent en mémoire et écrivent d'abord
en base ; chaque écriture qui doit tenir ensemble part en une transaction
(`batch(…, 'write')`).

**Les comptes** (`server/src/auth/store.ts`) — un compte est un espace.

### `accounts`

Les comptes d'animateur, c'est-à-dire les espaces : salons ouverts par un
profil, et comptes à mot de passe d'avant.

- **Colonnes clés** : `id` (le `space_id` de tout le reste, qui ne change jamais), `login` (unique), `name`, `slug` (unique : l'adresse de l'espace), `role` (`admin` ou `host`), `password_hash` (vide : pas de mot de passe), `disabled_at`, `created_at`, `last_login_at`, `settings` (JSON : les réglages de l'espace, dont « Invités au plus »), `profile_id` (le profil qui tient l'espace).
- **Espace** : c'est lui.
- **Écrite par** : `AuthStore` — le premier démarrage (l'administrateur), l'ouverture d'un salon, les réglages, le rattachement d'un profil, la désactivation.
- **Lue par** : `AuthStore`, qui tient tout en mémoire ; `server/src/core/export.ts` (l'export lu dans la base).
- **Effacée par** : la suppression de l'espace, en tout dernier.

### `auth_sessions`

Les sessions d'animateur : écrans communs, consoles, télés branchées.

- **Colonnes clés** : `id` (l'empreinte SHA-256 du jeton, jamais le jeton), `account_id`, `created_at`, `expires_at` (glissante), `last_seen_at`, `user_agent`, `profile_id` (le profil qui l'a ouverte), `fin_max` (le plafond d'une télé branchée).
- **Espace** : par `account_id`.
- **Écrite par** : `AuthStore` (connexion, appairage d'une télé, glissement de l'échéance).
- **Lue par** : `AuthStore`.
- **Effacée par** : la déconnexion, un changement de mot de passe ou de titulaire, la désactivation ou la suppression de l'espace ; les sessions expirées, au démarrage.

### `activations`

Les liens d'activation d'un compte à mot de passe : sept jours, un seul usage.

- **Colonnes clés** : `id` (l'empreinte du jeton), `account_id`, `created_at`, `expires_at`, `used_at`.
- **Espace** : par `account_id`.
- **Écrite par** : `AuthStore`.
- **Lue par** : `AuthStore`.
- **Effacée par** : un lien neuf pour le même compte ; au démarrage, ceux qui ont servi ou expiré ; la suppression de l'espace.

### `meta`

Les drapeaux de la base : une migration faite une fois pour toutes, et
quelques réglages du serveur. Une table que partagent trois magasins.

- **Colonnes clés** : `key`, `value`. Clés : `default_space` (l'espace de l'administrateur, `AuthStore`), `sessions_profil` (`AuthStore`), `seeded` (les quiz d'amorce copiés, `QuizStore`), et les drapeaux des reprises et des durcissements, que pose `ProfileStore` : `profil-unique-2026-10-03`, `sentiers-du-savoir-2026-10-05`, `bareme-du-solo-2026-10-06`, `legendaires_durcis`, `courbe_durcie`, `niches_installees` (les niches jamais choisies, figées sur ce qu'elles montraient : `ProfileStore.installerLesNiches`) ; et `moyennes_du_savoir`, la moyenne des joueurs catégorie par catégorie que le radar de la carte montre, en JSON avec l'heure de son compte (`{ le, parts }`) — recomptée au plus une fois par jour et reprise au réveil (`ProfileStore.moyennesDesJoueurs`, `MOYENNES_GARDEES_MS`) ; et `collectionneurs`, le dernier relevé de tous les collectionneurs — la fiche et les pièces maîtresses de chacun qui a quelque chose à classer, en JSON avec sa forme, l'empreinte du barème qui l'a compté et son heure (`{ v, bareme, le, entrees }`) —, refait en fond au plus toutes les six heures et repris au réveil ; d'une autre forme ou d'un autre barème, il se refait au premier passage (`server/src/core/collectionneurs.ts`, `RELEVE_GARDE_MS`).
- **Espace** : non.
- **Écrite par** : `AuthStore`, `QuizStore` (`server/src/core/quizStore.ts`), `ProfileStore` (`server/src/auth/profiles.ts`) ; `npm run migrate` pose `seeded` à destination.
- **Lue par** : les mêmes ; `server/src/core/export.ts`.
- **Effacée par** : rien. Un drapeau effacé referait sa reprise au démarrage suivant.

**Les profils** (`server/src/auth/profiles.ts`) — une personne, avec son
cookie à elle. Tout s'y range par `profile_id` ; `ProfileStore` tient en
mémoire ce qu'il a lu.

### `profiles`

Les profils de joueur.

- **Colonnes clés** : `id`, `login` (unique), `name`, `avatar`, `finition`, `password_hash`, `recovery_hash` (le code de secours, haché), `xp` (le total), `created_at`, `last_seen_at`, `disabled_at` (suspendu), et ce qu'il porte : `legendaire`, `titre`, `vitrine` (JSON), `fond`, `theme`, `gerbe`, `bordure` ; `motif`, le motif de sa bordure de ligue (`shared/motifs.ts`, le 26 novembre 2026 — NULL : accordé à l'avatar qu'il porte, `motifAccorde` ; sinon la clé d'un motif qu'il tient, vérifiée à l'écriture puis crue : ce qui ouvre un motif ne se reprend pas) ; `tenues`, ses tenues (`shared/tenues.ts`, le 26 novembre 2026 — du JSON, six au plus : `{ id, nom, look }`, le look étant ce que sa carte montrait quand il l'a gardée — ou ce qu'il porte depuis : la tenue qu'il réglait suit ce qu'il porte, le 5 décembre 2026 —, l'avatar et ses calques, le fond ; NULL : aucune), écrite par `ProfileStore.garderUneTenue`, `renommerUneTenue`, `retirerUneTenue` (`/api/joueur/tenues`) et par `ProfileStore.update` quand une tenue suit (`PUT /api/joueur/moi` `tenue`, `tenuesQuiSuivent`), et lue avec sa fiche (`lireLesTenues`, une ligne illisible se tait) — rien ne s'y revérifie : ce qu'une tenue remet passe par `PUT /api/joueur/moi`, qui revérifie tout ; `sceau`, le sceau de ses légendaires (NULL : il se montre, d'office ; `cache` : masqué dans la loge — le légendaire reste scellé, seule la salle ne le voit plus) ; `plaque`, la plaque de son nom aux classements (`shared/plaques.ts` — NULL : celle du thème qu'il porte, d'office ; `aucune` ; ou la clé d'un thème qu'il possédait en la choisissant, vérifiée à l'écriture puis crue, comme `theme`) ; `camp`, son camp sous un thème qui en a deux (`Theme.camps`, les Deux Bannières : `clans`, `royaume` — NULL : le premier, d'office), gardé sous un autre thème, qui teinte son thème et que sa plaque porte aux classements (`plaqueAvecSonCamp`, `bannieres-royaume`) ; `rotation`, ses thèmes au fil des jours (le 1er décembre 2026 — du JSON, `{ themes, fetes }`, `RotationDesThemes`, `shared/themes.ts` : les thèmes qu'il a cochés et s'il suit les fêtes ; NULL : jamais rien coché), vérifiée à l'écriture puis crue, et portée quand `theme` vaut `au-fil-des-jours` (`AU_FIL_DES_JOURS`) — le thème de chaque jour se lit alors à la lecture (`themeDuJour`, au jour de Paris), jamais écrit ; porter un thème remplace `theme` et garde la sélection ; `niche`, le compagnon qu'il a installé dans sa niche (NULL : celui que la règle désigne, `compagnonDeLaNiche` — le plus grand des siens ; les niches jamais choisies se sont figées une fois, le 19 octobre 2026, sur ce qu'elles montraient, drapeau `niches_installees`, et une adoption ou un coffre écrit la sienne) ; `envie`, l'article de la boutique pour lequel il économise, tel qu'il s'écrit (`theme:aurore`, `compagnon:loup`, `fond:jazz`, `objet:sablier` — `ecrireEnvie`, `shared/envie.ts` ; NULL : aucune), une à la fois, écrite par `ProfileStore.poserEnvie` (`PUT /api/joueur/envie`) et relue à chaque lecture de sa boutique (`envieTenue`) : achetée ou sortie de sa saison, elle reste dans la colonne et ne se montre plus — sans rapport avec `profile_envies`, les envies du jour de ses compagnons ; ainsi que `renomme_le` ; `origine`, l'écran où il est né (`ORIGINES_D_UN_PROFIL`, `shared/origines.ts` : l'entrée d'une soirée, la soirée, sa fin, l'accueil, le quiz du jour, la campagne, les duels, le Cabinet, le salon, un compte d'avant — `compte`, l'adoption aussi ; `inconnue` d'une page qui ne le disait pas), écrite à l'inscription et jamais après — NULL pour un profil né avant le 4 novembre 2026, que rien ne devine (la page des joueurs le dit « d'avant »).
- **Espace** : non.
- **Écrite par** : `ProfileStore` — l'inscription, l'adoption d'un compte d'avant, la loge, la boutique (son envie), les mots de passe, les crédits, l'administration.
- **Lue par** : `ProfileStore` ; `JourStore` (`server/src/core/jour.ts` : les classements, qui écartent les profils suspendus).
- **Effacée par** : la suppression du profil, en dernier.

### `profile_sessions`

Les sessions de profil (le cookie de joueur, un an).

- **Colonnes clés** : `id` (l'empreinte du jeton), `profile_id`, `created_at`, `expires_at`, `last_seen_at`, `user_agent`.
- **Espace** : non.
- **Écrite par** : `ProfileStore` (connexion, inscription, glissement).
- **Lue par** : `ProfileStore`.
- **Effacée par** : la déconnexion, un changement de mot de passe, le code de secours, la suspension, la suppression du profil ; les sessions expirées, au démarrage.

### `profile_xp`

L'expérience, une ligne par profil et par soirée — **remplacée** à chaque
crédit, jamais ajoutée —, plus cinq lignes à part : `#paliers` (paliers et
hauts faits hors des soirées), `#jour`, `#campagne`, `#rattrapage`,
`#missions` (les missions du jour faites et leurs bonus, recomptés de
`profile_missions`).

- **Colonnes clés** : `profile_id` et `soiree_id` (la clé), `space_id`, `xp`, `detail` (JSON versionné : `{ v, gain, releve }`), `created_at`, `joueur_id` (sa fiche dans la soirée).
- **Espace** : oui pour une soirée ; vide pour les lignes à part.
- **Écrite par** : `ProfileStore` — les crédits d'après chaque quiz et de la clôture, le quiz du jour, la campagne, le recalcul au démarrage.
- **Lue par** : `ProfileStore` (total, niveau, historique) ; `JourStore` (une soirée jouée compte un jour de la série du jour) ; le QG (les participations, l'économie).
- **Effacée par** : l'essai effacé, une soirée retirée de l'historique, l'exclusion (sa ligne de la soirée), l'espace supprimé « en reprenant », la suppression du profil.

### `profile_badges`

L'étagère : prix du palmarès, hauts faits, paliers de carrière, Divins,
saisons, titres et pages du mois — et les légendaires gardés au bout d'une
expédition (`expedition:<légendaire>`, que plus rien n'écrit depuis le
16 novembre 2026 et qui donnent toujours leur légendaire), comme les saisons
hors de l'étagère et du compte des badges ; les paliers du Globe-trotter
restés dans une base (`hf:globe-trotter:<n>`, parti du catalogue le même
jour) s'y taisent de même (`PREFIXES_DES_TROPHEES_PARTIS`) ; les gardiens réveillés au Cabinet de curiosités
aussi (`cabinet:<légendaire>`, et `saison:<clé>` pour ceux de saison), rangés
sous la clé fixe `#cabinet` (`RANGEMENT_DU_CABINET`) — jamais une soirée, que
le remplacement des récompenses ou le retrait d'une soirée toucherait : la clé
primaire rend chaque rangement idempotent, d'où qu'il vienne. Et les timbres
du carnet des fêtes (`timbre:<fête>:<année>`, `shared/timbres.ts`), rangés
avec leur saison — sous le jour qui l'ouvre ou sous la soirée. Une voie rangée
se filtre par une seule liste (`PREFIXES_DES_VOIES_RANGEES`,
`sqlHorsDesVoiesRangees`, `shared/legendaires.ts`).

- **Colonnes clés** : `profile_id`, `badge`, `soiree_id` (la clé à trois ; `soiree_id` vaut le nom de la soirée, ou `#jour:…`, `#mois:…`, `#campagne:…`, `#defi:…`, `#cabinet` hors des soirées — une expédition range son légendaire sous `#campagne:<son id>`, le Cabinet ses gardiens sous `#cabinet`), `space_id`, `emoji`, `title`, `created_at`.
- **Espace** : oui pour une soirée.
- **Écrite par** : `ProfileStore` — la clôture (`remplacerRecompensesDeSoiree`, remplacée en un lot), les paliers, le quiz du jour, la campagne, le Cabinet (ses gardiens, `core/cabinet/gardiens.ts` par `ranger`), le recalcul.
- **Lue par** : `ProfileStore` ; `JourStore` ; le lot froid du musée du Cabinet (`lecturesDuMusee`, `core/cabinet/tables.ts`), ses seules saisons sous `#cabinet`, par la clé : tenue sous une soirée, une saison s'en irait avec elle.
- **Effacée par** : le remplacement des récompenses d'une soirée, l'essai effacé, une soirée retirée, la suppression du profil.

### `profile_eclats`

Les Éclats : la version rare d'un avatar, une ligne par profil et par avatar.

- **Colonnes clés** : `profile_id` et `avatar` (la clé), `soiree_id` (la soirée, ou le jour, ou la semaine du défi, qui l'a fait tomber), `created_at` (indexée : le QG compte les Éclats tombés ces trente jours), `eteint` (porté dans sa version d'origine), `matiere` (la matière qu'il en porte, quand ce n'est pas sa version rare — `porcelaine`, `corail`, `jade`, `obsidienne` ou `opale` ; NULL, la version rare).
- **Un Éclat en réserve** : tombé sur un avatar déjà éclaté, il se range ici sous la clé `reserve:<uuid>` (`PREFIXE_DE_LA_RESERVE`, `shared/legendaires.ts`) — ni compté, ni montré comme un avatar éclaté ; le dépenser remplace cette clé par l'avatar choisi, la ligne gardant sa soirée et sa date.
- **Une matière taillée** (depuis le 3 novembre 2026, `shared/matieres.ts`) : un Éclat en réserve dépensé dans un avatar déjà éclaté ; sa ligne prend la clé `matiere:<matière>:<avatar>` (`cleDeMatiere`, `matiere:jade:lg:phenix`), garde sa soirée et sa date, et suit leur sort. Pas un avatar éclaté, mais un Éclat sur ses avatars, que La Pluie d'Éclats compte comme lui (`eclatsPosesOf`, `eclatsHors`) ; l'Opale ne s'y range jamais : les quatre la font.
- **Espace** : non.
- **Écrite par** : `ProfileStore` (le tirage, la loge).
- **Lue par** : `ProfileStore` ; la page de l'économie du QG (`economieDepuis`).
- **Effacée par** : l'essai effacé, une soirée retirée, l'exclusion, la suppression du profil.

### `profile_niveaux`

Les niveaux qu'un profil a atteints sous une courbe d'avant, gardés quand la
courbe s'est durcie (`COURBES_D_AVANT`) : un niveau ne redescend jamais.

- **Colonnes clés** : `profile_id` et `pas` (la clé), `niveau`, `created_at`.
- **Espace** : non.
- **Écrite par** : `ProfileStore`, au démarrage qui apporte le durcissement.
- **Lue par** : `ProfileStore` (`niveauDuProfil`).
- **Effacée par** : la suppression du profil.

### `profile_legendaires`

Les légendaires acquis sous une règle d'avant, gardés quand elle s'est durcie
(`DURCISSEMENTS`), avec la règle d'alors.

- **Colonnes clés** : `profile_id` et `legendaire` (la clé), `regle` (JSON), `created_at`.
- **Espace** : non.
- **Écrite par** : `ProfileStore`, au démarrage qui apporte le durcissement.
- **Lue par** : `ProfileStore`.
- **Effacée par** : la suppression du profil.

### `profile_achats`

Les thèmes achetés en confettis, au prix payé.

- **Colonnes clés** : `profile_id` et `theme` (la clé), `prix`, `created_at` (indexée : la page de l'économie du QG lit les achats par date).
- **Espace** : non.
- **Écrite par** : `ProfileStore` (la boutique).
- **Lue par** : `ProfileStore` (le solde se relit : ce qu'on a gagné, moins ce qu'on a payé) ; la page de l'économie du QG (`economieDepuis`, `ventesDepuis`).
- **Effacée par** : la suppression du profil.

### `profile_vies`

Les vies des sentiers du savoir achetées en confettis.

- **Colonnes clés** : `id`, `profile_id`, `nombre`, `prix`, `created_at` (indexée : le QG lit les achats jour par jour).
- **Espace** : non.
- **Écrite par** : `ProfileStore` (`acheterVies`), jamais modifiée.
- **Lue par** : `ProfileStore`, la campagne ; le QG (la page de la campagne, l'économie).
- **Effacée par** : la suppression du profil.

### `profile_sabliers`

Les sabliers qui protègent la série du quiz du jour, une ligne par sablier.

- **Colonnes clés** : `id`, `profile_id`, `prix`, `created_at` (indexée : le QG compte ceux du mois).
- **Espace** : non.
- **Écrite par** : `ProfileStore` (`acheterSablier`), jamais modifiée.
- **Lue par** : `ProfileStore` ; `JourStore` (la série, le QG) ; l'économie du QG.
- **Effacée par** : la suppression du profil.

### `profile_assauts`

Les assauts de l'Invasion achetés en confettis (`PRIX_D_UN_ASSAUT`, le 12 décembre 2026), une ligne par assaut : il ne se stocke pas, il part avec son achat.

- **Colonnes clés** : `id`, `profile_id`, `saison`, `prix`, `created_at` — indexées par profil et date (le quota du jour compte ceux d'aujourd'hui) et par date (l'économie du QG).
- **Espace** : non.
- **Écrite par** : `ProfileStore.acheterUnAssaut`, sous le verrou des achats, dans le lot même qui écrit l'assaut (`CampagneStore.commencerUnAssaut`) : jamais un achat sans son assaut ; jamais modifiée.
- **Lue par** : `ProfileStore` (le solde, `achatsDe`, `partsDesSoldes`, `assautsDuJourDe`) ; l'économie du QG (`economieDepuis`), l'activité (`activiteDepuis`, `activiteEntre`) ; l'année (`core/annee.ts`).
- **Effacée par** : la suppression du profil.

### `profile_eclats_achetes`

Les Éclats achetés en boutique (`PRIX_D_UN_ECLAT`), une ligne par achat : l'Éclat lui-même attend dans `profile_eclats`, en réserve, rangé sous `#achat:`.

- **Colonnes clés** : `id`, `profile_id` (indexée), `prix`, `created_at` (indexée : l'économie du QG).
- **Espace** : non.
- **Écrite par** : `ProfileStore.acheterUnEclat` (`POST /api/joueur/eclat`), dans le même lot que la ligne de réserve, jamais modifiée.
- **Lue par** : `ProfileStore` (le solde, `achatsDe`, `partsDesSoldes`) ; l'économie du QG (`economieDepuis`) et l'activité (`activiteDepuis`).
- **Effacée par** : la suppression du profil.

### `profile_compagnons`

Les compagnons achetés — la luciole comprise, en boutique depuis le 31 octobre 2026 — ou offerts à prix nul : tirés d'un coffre, ou la luciole d'avant, que la Première traversée de l'Expédition amenait, puis la première salle complète du musée du Cabinet (`core/cabinet/gardiens.ts`, que le serveur joue encore sans qu'une page complète une salle) —, la plus haute forme que chacun a atteinte, les paliers de sa niche, et ce qu'il en a réglé depuis sa niche.

- **Colonnes clés** : `profile_id` et `compagnon` (la clé), `prix`, `rang` (ne fait que monter), `created_at` (indexée : la page de l'économie du QG lit les achats par date) ; `nom`, le nom qu'il lui a donné (NULL : aucun ; l'instantané de la salle ne le dit jamais, la carte qu'on ouvre en touchant son nom, si — depuis le 19 octobre 2026), et `montree`, le rang de la forme qu'il montre dans sa niche quand ce n'est pas la plus haute, ou 4 pour sa métamorphose (`MONTREE_DE_LA_METAMORPHOSE` : relu à sa forme ultime, montré tant que l'Éclat brille sur lui) (NULL : la plus haute, qui suit sa croissance — une forme atteinte la remet à NULL) ; `paliers`, les paliers de sa niche atteints avec lui après sa forme ultime, de 0 à 4 (`PALIERS_DE_LA_NICHE`, NULL vaut 0 : ne fait que monter, comme `rang`, et ne remet pas `montree` à NULL), et `ornements`, ce qu'il a réglé de ses ornements quand ce n'est pas le style d'office, en JSON (`{"guirlande":"cache","lierre":"dessin"}` : caché, ou dessiné comme sur la maquette ; NULL : tous montrés, peints — le Féerique, `STYLE_D_OFFICE`, depuis le 20 octobre 2026 ; un style inconnu s'y lit comme celui d'office) ; `jardin`, son jardin autour de sa niche, en JSON — la trouvaille de chaque place occupée (`{"s1":"lanterne","s5":"cerfvolant"}`, `shared/trouvailles.ts` ; NULL : rien de posé), lu par sa page seule (`GET /api/joueur/soins`), jamais avec le profil, et relu à sa complicité du jour (`jardinMontre`).
- **Espace** : non.
- **Écrite par** : `ProfileStore` (l'achat — qui l'installe aussi dans sa niche, `profiles.niche`, sauf `installer: false` —, le coffre, `offrirUnCompagnon` — la luciole, du temps où elle ne s'achetait pas : à la fin d'une expédition menée au bout et au rattrapage du démarrage, ou à la première salle complète du musée du Cabinet (`core/cabinet/gardiens.ts`), dans une niche vide seulement ; l'Expédition effacée et le musée hors de la page depuis le 31 octobre 2026, aucun écran ne mène plus une expédition au bout ni ne complète une salle —, la croissance et les paliers, `reglerCompagnon` pour `nom`, `montree` et `ornements`, `ecrireLeJardin` pour `jardin`, vérifié par `core/soins.ts`).
- **Lue par** : `ProfileStore` ; la page de l'économie du QG (`economieDepuis`, `ventesDepuis`) ; les soins (`lignesDesSoins`).
- **Effacée par** : la suppression du profil.

### `profile_motifs`

Les motifs de bordure achetés (`shared/motifs.ts`, depuis le 26 novembre 2026) : ceux de la boutique, toute l'année, et ceux de saison, à leur fête — un par profil et par motif. Ceux du coffre de la semaine n'y sont pas — ils vivent dans `profile_coffres` (`motif:<clé>`) —, ni ceux qui se gagnent en duel, qui se relisent de ses duels (`motifsTenus`).

- **Colonnes clés** : `profile_id` et `motif` (la clé), `prix` (celui qu'il a payé), `created_at` (indexée : la page de l'économie du QG lit les achats par date).
- **Espace** : non.
- **Écrite par** : `ProfileStore.acheterMotif` (`POST /api/joueur/motifs`), jamais modifiée.
- **Lue par** : `ProfileStore` — avec le profil (`byIds` : les motifs qu'il tient, `motifsTenusDe`), le solde (`achatsDe`) ; la page de l'économie du QG (`economieDepuis`, `partsDesSoldes`, `ventesDepuis`).
- **Effacée par** : la suppression du profil.

### `profile_fonds`

Les fonds des savoirs achetés en boutique (`shared/fonds.ts`), un par profil et par fond. Les fonds qui se gagnent n'y sont pas — ils se relisent à chaque affichage —, ni ceux du trésor, dans `profile_coffres`.

- **Colonnes clés** : `profile_id` et `fond` (la clé), `prix` (celui qu'il a payé), `created_at` (indexée : la page de l'économie du QG lit les achats par date).
- **Espace** : non.
- **Écrite par** : `ProfileStore.acheterFond` (`POST /api/joueur/fonds`), jamais modifiée.
- **Lue par** : `ProfileStore` — avec le profil (`byIds` : les fonds qu'il peut porter, `fondsOuverts`), le solde (`achatsDe`) ; la page de l'économie du QG (`economieDepuis`, `partsDesSoldes`, `ventesDepuis`).
- **Effacée par** : la suppression du profil.

### `profile_dons`

Les confettis offerts par l'administrateur, avec leur mot — et ceux d'une annonce à tous, un don par profil.

- **Colonnes clés** : `id` (celui d'un don d'annonce se déduit d'elle et du profil — `annonce:<annonce>:<profil>` ; celui d'une réponse à sa question, `annonce-reponse:<annonce>:<profil>` : rejoués, ils ne donnent pas deux fois, et l'accueil ne les redit pas en don ; celui de la première visite d'une page à l'affiche, `affiche:<affiche>:<profil>`, que l'accueil dit en don, avec son mot), `profile_id`, `confettis`, `mot` (vide sous une annonce : son message vit dans `qg_annonces` ; « Pour ta première visite au Cabinet de curiosités » sous une affiche), `created_at` (indexée : la page de l'économie du QG lit les dons par date).
- **Espace** : non.
- **Écrite par** : `ProfileStore` (`offrirDesConfettis`, depuis la fiche d'un joueur au QG ; `annoncerATous`, depuis la page des annonces, dans le lot de l'annonce ; `repondreALAnnonce`, dans le lot de la réponse ; `noterUneVisite`, dans le lot de la visite d'une page à l'affiche), jamais modifiée.
- **Lue par** : `ProfileStore` (le solde, l'annonce sur l'accueil) ; la page de l'économie du QG (`economieDepuis`, « Tes dons »).
- **Effacée par** : la suppression du profil.

### `profile_legendaires_offerts`

Les légendaires offerts par l'administrateur (`Legendaire.offert`), un par ligne, avec leur mot. Le légendaire lui-même vient de sa voie, rangée dans `profile_badges` (`cadeau:<clé>`, sous `#cadeau:<id>`) : cette table ne garde que ce que l'accueil dit.

- **Colonnes clés** : `id` (celui du rangement de sa voie), `profile_id` (indexée), `legendaire` (`lg:jormungandr`), `mot`, `created_at`.
- **Espace** : non.
- **Écrite par** : `ProfileStore.offrirUnLegendaire` (`POST /api/admin/profils/:id/legendaire`), après sa voie, jamais modifiée.
- **Lue par** : `ProfileStore` (l'annonce sur l'accueil, dans le lot de ses dons — `achatsDe`, `annoncesDe` —, ce dernier mois).
- **Effacée par** : la suppression du profil, avec sa voie : le légendaire peut s'offrir de nouveau.

### `profile_loge_vus`

Ce que chaque profil a déjà vu dans sa loge, pièce par pièce : la pastille rouge de « Profil », de « M'habiller » et des pièces compte ce qu'il a et qui n'y est pas.

- **Colonnes clés** : `profile_id` (la clé), `vus` (`VusDeLaLoge` en JSON, réduit par `lireLesVus`), `retenu_le`.
- **Espace** : non.
- **Écrite par** : `ProfileStore.retenirLesVusDeLaLoge` — la loge à chaque pièce regardée (`PUT /api/joueur/vus`), et `GET /api/joueur/nouveautes` la première fois, tout ce qu'il a vu d'un coup ; la ligne d'avant se remplace.
- **Lue par** : `ProfileStore.vusDeLaLoge` (le détail du profil, le compte des nouveautés).
- **Effacée par** : la suppression du profil.

### `profile_missions`

Les missions du jour de chaque profil (`shared/missions.ts`) : les trois
tirées à sa première visite du jour, figées, et la ligne des trois — celle
qui fait le tampon de la semaine.

- **Colonnes clés** : `profile_id`, `jour` et `rang` (la clé à trois ; `rang` 0 à 2 pour les missions, 3 pour la ligne des trois), `mission` (JSON : `{ sorte, cible, categorie?, sujet?, nomDuSujet? }` — la catégorie d'une mission de savoir ou du sentier d'une épreuve, le sujet d'un duel à lancer et son nom tel qu'il a été tiré ; `{}` pour la ligne des trois), `tiree_le`, `faite_le` (indexée : la page de l'économie du QG lit les missions faites par date).
- **Espace** : non.
- **Écrite par** : `ProfileStore` — `tirerLesMissions` à la première lecture du jour (`GET /api/joueur/missions`), `accomplirDesMissions` quand ses journaux disent une mission faite, jamais reprise.
- **Lue par** : `ProfileStore` (le solde : quinze confettis par mission faite et par ligne des trois, `gainsDesMissions` ; la ligne d'expérience `#missions` ; les tampons et les coffres qui attendent) ; la page de l'économie du QG (`economieDepuis`, `partsDesSoldes`).
- **Effacée par** : la suppression du profil.

### `profile_coffres`

Les coffres ouverts (`shared/coffre.ts`), un par profil et par semaine ou par mois :
le tirage, fait une fois, et ce qu'il a donné.

- **Colonnes clés** : `profile_id` et `semaine` (la clé ; le lundi de la semaine dont les tampons l'ont rempli, ou le mois « 2026-10 » du coffre du mois), `tampons` (pour un coffre du mois : sa place au classement), `rang` (`bois`, `argent`, `or`, `royal`), `rarete`, `objet` (`fond:dragon`, `gerbe:papillons`, `theme:jungle`, `compagnon:loup`, `confettis`), `confettis`, `ouvert_le` (indexée : la page de l'économie du QG).
- **Espace** : non.
- **Écrite par** : `ProfileStore.ouvrirUnCoffre` (`POST /api/joueur/coffre`), jamais modifiée — un thème ou un compagnon tiré s'écrit aussi dans `profile_achats` ou `profile_compagnons`, à prix nul.
- **Lue par** : `ProfileStore` — avec le profil (`byIds` : les fonds et les gerbes du trésor qu'il porte, `tresorsOf`), le solde (ses confettis), un coffre rouvert (`coffreDe`) ; la page de l'économie du QG.
- **Effacée par** : la suppression du profil.

### `profile_coffres_offerts`

Les coffres offerts (`PREFIXE_D_UN_COFFRE_OFFERT`, `shared/coffre.ts`) : par l'administrateur, depuis la fiche d'un joueur, ou la compensation du 31 octobre 2026 (`COFFRE_DE_COMPENSATION`), à chaque profil d'alors. Il attend ici ; ouvert, sa clé rejoint `profile_coffres`.

- **Colonnes clés** : `profile_id` et `cle` (la clé, `offert-…`), `rang` (`bois`, `argent`, `or`, `royal`), `mot` (facultatif, 140 caractères au plus), `offert_le`.
- **Espace** : non.
- **Écrite par** : `ProfileStore.offrirUnCoffre` (`POST /api/admin/profils/:id/coffre`) ; `ProfileStore.offrirLaCompensation`, une fois, au démarrage (drapeau `coffre_de_compensation_2026_10`). Jamais modifiée.
- **Lue par** : `Missions.duJour` (les coffres qui attendent, `coffresOfferts`) ; `Missions.ouvrirLeCoffre` (son rang).
- **Effacée par** : la suppression du profil.

### `profile_sphinx`

Les visites du Sphinx de l'accueil (`server/src/core/sphinx.ts`) : une par jour au plus, figée à la première lecture qui la tire ; une seule ouverte à la fois, la dernière, qui attend sa fin de jour en jour (`visiteEnCours`). Ses mots, ses énigmes vues et les mots trouvés par tous s'en dérivent — le Divin du moment aussi : aucune table ne le retient.

- **Colonnes clés** : `profile_id` et `jour` (la clé ; le jour de Paris, ou `vue:<numéro>` pour une énigme comptée pour vue sans visite ; les autres lignes à part, `lue:<Divin>`, `annonce:<Divin>` (et `annonce:puits`, l'annonce du descellement du puits, qui n'est celle d'aucun Divin ; `annonce:descendu:<Divin>`, celle de la première descente d'un Divin, depuis le 6 décembre 2026), `appris:<Divin>:<place>` pour un mot appris d'un autre — sans `mot` : appris n'est pas trouvé —, `inscrits:<jour>` pour ses erreurs d'inscription du jour, leur nombre dans `essais`, `fil` pour la phrase retrouvée qu'il a choisi de finir avec le Sphinx, son Divin dans `divin`, `candidat:<jour>` pour son inscription au tirage du soir des trois énigmes, ce jour-là), `enigme` (son numéro dans le recueil), `divin` (le Divin dont elle souffle un mot — celui du moment à sa pose, réécrit à sa résolution par le Divin du mot gagné, quand la phrase de sa pose a été retrouvée entre-temps ; vide pour une énigme comptée pour vue), `etat` (`proposee`, `plus-tard`, `resolue`, `perdue`, `abandonnee` ; `vue`, `lue`, `annoncee`, `appris`, `inscrits`, `fil`, `candidat` pour les lignes à part), `essais`, `reponses` (JSON : ses réponses fausses, lues comme le Sphinx les lit — redite, la même ne coûte pas un second essai), `mot` (le mot gagné : sa place dans la légende de son Divin ; nul sinon — un index partiel le lit, `idx_profile_sphinx_mot`), `proposee_le`, `ecoutee_le` (le premier instant où le Sphinx lui a parlé — son arrivée sur l'accueil, son énigme écoutée ou répondue : posé, une visite pas encore close ne surgit plus, elle s'épingle), `close_le` (finie aujourd'hui, même posée avant, elle reste la visite du jour : aucune autre ne vient avant demain).
- **Espace** : non.
- **Écrite par** : `ProfileStore` — `poserUneVisiteDuSphinx` à la lecture qui la tire (`GET /api/joueur/sphinx`, ou la ligne des missions, `ON CONFLICT DO NOTHING`), `ecrireUnGesteDuSphinx` à chaque geste (`POST /api/joueur/sphinx`, si la visite est encore telle qu'il l'a lue), `compterDesEnigmesPourVues` une fois au démarrage (les énigmes que le propriétaire connaissait, sur le profil de l'administrateur, drapeau `sphinx_vues_du_proprietaire`), `compterUneEnigmePourVue` à chaque « Voir la réponse » du QG (`POST /api/admin/sphinx/enigmes/:numero/reponse`, sur le profil que tient le compte d'administration) ; `retenirUnePhraseDuSphinx`, une ligne à part par phrase dévoilée — `lue:<Divin>` (`etat` = `lue`) quand il choisit de la lire (`POST /api/joueur/sphinx/phrase`, ou `POST /api/joueur/divins/legende` pour un Divin descendu), `annonce:<Divin>` (`annoncee`) quand l'accueil la lui a annoncée (`POST /api/joueur/sphinx/annonce`), `annonce:descendu:<Divin>` pour la première descente d'un Divin (`POST /api/joueur/divins/annonce`) ; `choisirLaPhraseAFinir`, la ligne `fil` — posée, remplacée ou effacée par « La finir avec le Sphinx » et « Revenir au Divin du moment » (`POST /api/joueur/sphinx/finir`). Les lignes à part (`vue`, `lue`, `annoncee`, `appris`, `inscrits`, `fil`, `candidat` : `LIGNES_A_PART_DU_SPHINX`) ne sont pas des visites : ni ses premières visites faciles, ni la visite du jour, ni les comptes du QG ne les lisent.
- **Les trois énigmes** (le plan du 13 décembre 2026, `server/src/core/troisEnigmes.ts`) : sa part d'une énigme de la manche, `part:<manche>:<id>` — `enigme` le numéro de sa pièce, `divin` le Divin du moment quand il l'a reçue, `etat` `proposee` puis `resolue` ou `changee` pour toutes les parts d'un coup — puis, d'une énigme qu'un autre membre a trouvée (le choix du propriétaire du 16 décembre 2026 : il la cherche à son tour, ou demande sa réponse), `trouvee-apres`, `perdue-apres` (ses essais finis) ou `reponse-vue` (`chercherApresUnAutreDuSphinx`, si sa part est encore telle qu'il l'a lue) —, `essais` ses réponses fausses, `reponses` (JSON : ce qu'il a tenté — son texte, sa lecture, `faux` ou `brulant`, son instant —, que toute la manche lit), `proposee_le` quand il l'a reçue, `ecoutee_le` la dernière fois que le Sphinx lui en a parlé (une fin plus récente reste à lui dire), `close_le` — ; et sa ligne de la manche, `manche:<rang>` (`enigme` vide ; `etat` `proposee` puis `resolue` ou `abandonnee`, `mot` et `divin` le mot soufflé à tous ses membres, `ecoutee_le` sa fin entendue) ; et une énigme d'une manche résolue qu'il rattrape dans l'album sans en avoir été, `rattrapage:<manche>:<place>` (sa place de 0 à 2 ; `enigme` sa pièce, `divin` celui du mot de la manche, `etat` `proposee` puis `resolue` ou `perdue`, `essais` et `reponses` — ses réponses fausses, lues par `normaliser` — comme une visite, `close_le`), posée à sa première réponse et changée si elle est encore telle qu'il l'a lue (`rattraperUneEnigmeDuSphinx`, qui pose dans le même lot le mot appris, `appris:<Divin>:<place>`, ses trois énigmes closes), lue par `rattrapageDuSphinx`. Et son inscription au tirage du soir (le choix du propriétaire du 13 décembre 2026, « Tirage du soir »), `candidat:<jour>` (`enigme` et `divin` vides, `etat` `candidat`, `proposee_le` son premier passage du jour) : posée par la première lecture de son accueil du jour, habitué (`ON CONFLICT DO NOTHING`), lue pour tous par `candidatsDuSphinx` la nuit d'après — sans les suspendus —, effacée quand la nuit suivante se tire ; le QG en compte celles du jour (`lecturesDuSphinxAuQg`). L'index `idx_profile_sphinx_jour` lit les parts et les inscrits pour tous par leur jour. Ni une part, ni une ligne de manche, ni une énigme rattrapée, ni une inscription ne sont des visites (`estDesTroisEnigmes`, `HORS_DES_VISITES`). Écrites par `poserLaMancheDuSphinx` (les parts et les lignes de la manche des places tirées la nuit, chacune si son énigme est encore ouverte, une place libre — compte fait dans la base — et le profil pas suspendu, sous le tirage de ce serveur seulement ; son inscription ; les parts d'une remplaçante, une par membre de celle qu'elle remplace, ses essais neufs ; `changee` et `abandonnee` d'un coup), `entendreLaMancheDuSphinx` (toutes ses lignes des trois énigmes entendues), `tenterLaMancheDuSphinx` (une réponse fausse ou qui brûle, si sa part est encore telle qu'il l'a lue), `resoudreLaMancheDuSphinx` (la part de chaque membre ; à la troisième, le même mot sur la ligne de la manche de chacun), `chercherApresUnAutreDuSphinx` (sa part d'une énigme qu'un autre a trouvée : sa réponse après coup, ou sa réponse demandée) ; lues par `mancheDuSphinx`, `saPartDUneEnigmeDuSphinx` (sa part, son énigme et sa manche, d'un lot), et ses énigmes à chercher des manches closes avec ses visites (`lecturesDuSphinx`, `lectureDesEnigmesAChercher` : sa part jointe à son énigme par l'identifiant au bout de son jour).
- **Lue par** : `ProfileStore.lecturesDesMissions` (dans son lot, sa page ouverte), `lecturesDuSphinx`, `visitesDuSphinx` ; `motsDuSphinx` (les mots trouvés par tous, le premier instant de chacun et ceux qui y ont trouvé un mot — leur prénom et leur visage, par `profiles` —, et les énigmes résolues de ces huit derniers jours, le rythme que suit la chance du mot neuf, d'un lot, une fois par processus, puis tenus en mémoire par `Sphinx`) ; `achatsDe` (les phrases retrouvées déjà annoncées à ce profil, dans le lot de l'accueil) ; `lecturesDuSphinxAuQg` (la page du QG, d'un lot : des comptes par énigme, par jour et par issue, le premier instant de chaque mot trouvé, les profils visités aujourd'hui, les lignes de l'administrateur).
- **Effacée par** : la suppression du profil (et ses mots quittent le compte de tous).

### `sphinx_manches`

Les trois énigmes du Sphinx (le plan du 13 décembre 2026, `server/src/core/troisEnigmes.ts`) : une manche de trois énigmes à la fois pour tout le serveur. Une ligne par manche, la dernière en cours ; ses énigmes dans `sphinx_manche_enigmes`, ce que chaque membre en tient dans ses lignes de `profile_sphinx`.

- **Colonnes clés** : `rang` (la clé, de 1 en 1), `ouverte` (le jour de Paris de son ouverture), `ouverte_le`, `close_le`, `issue` (`resolue`, ou `abandonnee` : la deuxième remplaçante d'une place pas trouvée), `divin` et `mot` (le mot soufflé à tous ses membres : son Divin et sa place dans la légende).
- **Espace** : non.
- **Écrite par** : `ProfileStore.poserLaMancheDuSphinx` — ouverte par le tirage d'une nuit qui a des inscrits, le lendemain de la fin de la précédente (`ON CONFLICT(rang) DO NOTHING` : deux serveurs ouvrent la même), close sans mot par la lecture qui s'aperçoit de la fin (à l'instant de la fin, jamais à celui de la lecture) — ; `resoudreLaMancheDuSphinx`, une fois, par la troisième bonne réponse (`WHERE close_le IS NULL`, ses trois énigmes résolues). Allumée en ligne depuis le 13 décembre 2026 (`TROIS_ENIGMES_EN_LIGNE`).
- **Lue par** : `ProfileStore.mancheDuSphinx` (la dernière, ses énigmes et les parts de ses membres, d'un lot, puis tenue en mémoire par `Sphinx`, relue au plus toutes les minutes) ; `poseesDuSphinx` (avec `sphinx_manche_enigmes`, les pièces déjà posées — seulement pour en choisir, au plus toutes les dix minutes) ; `lecturesDuSphinxAuQg` (toutes, dans le lot de la page du Sphinx au QG — son mot reste au serveur).
- **Effacée par** : jamais.

### `sphinx_manche_enigmes`

Les énigmes d'une manche, une ligne par pièce posée, remplaçantes comprises.

- **Colonnes clés** : `id` (la clé : sa manche × 100 + sa place × 10 + sa génération, `idDeLEnigme` — deux serveurs écrivent le même), `manche` (index `idx_sphinx_manche_enigmes_manche`), `place` (de 0 à 2), `generation` (0, puis 1 et 2 pour ses remplaçantes), `enigme` (le numéro de sa pièce dans la réserve), `recue` et `recue_le` (le jour de Paris et l'instant où son premier membre l'a reçue — d'une remplaçante, où elle a pris la place : ses trois jours en partent), `close_le`, `issue` (`resolue`, ou `changee` : trois jours sans réponse, ou ses membres à court d'essais), `par` (le profil qui l'a dite au Sphinx : le serveur seul le lit, aucune page ne le reçoit).
- **Espace** : non.
- **Écrite par** : `ProfileStore.poserLaMancheDuSphinx` (les trois d'une manche neuve ; `recue` au premier membre ; changée, et sa remplaçante, si celle qu'elle remplace l'est à cet instant), `resoudreLaMancheDuSphinx` (`WHERE issue IS NULL`).
- **Lue par** : `ProfileStore.mancheDuSphinx`, `poseesDuSphinx`, `lecturesDuSphinxAuQg` (toutes, pour la page du Sphinx au QG).
- **Effacée par** : jamais.

### `sphinx_tirages`

Le tirage du soir des trois énigmes (le choix du propriétaire du 13 décembre 2026, « Tirage du soir ») : une ligne par nuit tirée. Les places allaient aux premiers habitués qui ouvraient leur accueil ; elles se tirent au sort parmi ceux passés la veille, à la première lecture d'après minuit, quel que soit le lecteur.

- **Colonnes clés** : `jour` (la clé : le jour de Paris de ses inscrits, `candidat:<jour>` dans `profile_sphinx`), `tire_le` (l'instant du tirage — celui du serveur qui l'a posé le premier), `tires` (combien de places il a tirées ; zéro, une nuit sans inscrit ou sans place libre).
- **Espace** : non.
- **Écrite par** : `ProfileStore.poserLaMancheDuSphinx`, une fois par nuit (`ON CONFLICT(jour) DO NOTHING`) : l'autre serveur d'une mise en ligne qui tire la même nuit n'écrit rien — ses places ne s'écrivent que sous son `tire_le`.
- **Lue par** : `ProfileStore.mancheDuSphinx`, `poserLaMancheDuSphinx` et `resoudreLaMancheDuSphinx` (le jour du dernier tirage, dans leur lot : la nuit d'hier est-elle tirée ?).
- **Effacée par** : jamais.

### `puits_profils`

Le résumé du puits du Sphinx d'un profil (`server/src/core/puits.ts`) : où il en est, tenu à jour dans le lot même qui finit une partie — aucune lecture ne grandit avec l'histoire.

- **Colonnes clés** : `profile_id` (la clé), `profondeur` (les paliers descendus), `tirages` (combien de fois ses cordes ont été retirées : la graine du prochain tirage), `faites` (JSON : les énigmes écrites déjà faites — `or` avec ses meilleures étoiles, ou `sable` —, et pour une énigme d'or `gel`, la note à laquelle ses gains se sont figés : parce que sa solution lui a été montrée, ou que sa réponse se sait ; une énigme tirée ne s'y retient pas). Chaque énigme sous son nom de code ; un nom qu'une devinette a quitté se relit sous le neuf (`nomDuJour`, par l'empreinte que la réserve retient, `renommees`), et le résumé se réécrit sous les noms neufs à la fin de partie suivante.
- **Espace** : non.
- **Écrite par** : `PuitsStore` — la fin d'une partie (`POST /api/puits/parties/:id/gestes`, `.../abandon`), `ON CONFLICT DO UPDATE`, sous la condition que la partie vienne de se finir ici (`SI_ELLE_VIENT_DE_FINIR`) ; « D'autres cordes » (`POST /api/puits/cordes`, `tirages` seul) ; « Tu veux voir la plus courte ? » (`POST /api/puits/solutions`, `faites` seul) ; « Voir les réponses proposées » au QG (`POST /api/admin/puits/contestations/:enigme/reponses`, `faites` seul, sur le profil que tient le compte d'administration : la devinette figée à sa note, ou ensablée).
- **Lue par** : `PuitsStore.page` et ses gestes, d'un lot avec les parties en route ; l'accueil n'en lit rien, il garde la profondeur en mémoire.
- **Effacée par** : la suppression du profil (`PuitsStore.oublierProfil`).

### `puits_parties`

Le journal du puits : une ligne par partie, ses gestes dedans. Le serveur la rejoue pour la juger (`rejouer`) ; la parole du téléphone ne compte pas.

- **Colonnes clés** : `id`, `profile_id`, `corde` (JSON : une énigme écrite ou une énigme tirée et sa graine, et les règles sous lesquelles la partie a commencé — `regles`, depuis le 5 décembre 2026, absent d'une partie d'avant : elle se rejoue sous elles pour toujours), `enigme` (son nom de code, jamais la clé que le téléphone en connaît ; une ligne écrite sous un nom qu'une devinette a quitté se relit sous le neuf, `nomDuJour` — les parties en route comme les comptes du QG — et n'est pas réécrite), `origine` (`puits` — une corde du palier, qui fait descendre de sa chute —, ou `atelier` : une énigme écrite ou tirée, jouée hors d'une corde ; depuis le 5 décembre 2026, une énigme écrite y fait descendre d'un palier la première fois qu'on la trouve, et une corde prise à un palier quitté depuis, qui se finit comme à l'atelier, s'y écrit `atelier` à sa fin — `puits` avec une `chute` ne dit donc qu'une vraie corde de son palier), `palier` (la profondeur au départ), `graine`, `gestes` (JSON, au plus `GESTES_MAX` tant qu'elle est en route ; passé la borne, le serveur la tasse — son essai en cours, sous un report en tête, `{ report: { avant, tours, defaites, indices } }` : combien de gestes le précédaient et ce qu'ils ont coûté, que le serveur seul écrit — ; une partie résolue garde la liste qui l'a finie, même plus longue), `issue` (nulle tant qu'elle est en cours ; `gagnee` ; `ensablee`, ses essais épuisés ; `chat`, la langue au chat — depuis le 29 novembre 2026, avant quoi elle s'écrivait `ensablee` : le joueur lit la même fin, le QG les distingue ; `laissee` quand une autre commence), `etoiles`, `chute`, `commencee_le`, `finie_le`. Un index partiel (`idx_puits_parties_en_cours`) ne tient que les parties en cours ; un autre (`idx_puits_parties_descentes`, partiel — les parties gagnées qui ont fait descendre —, sur `profile_id`, `finie_le`, `issue`, `chute`, `origine`) tient les cordes que lit la mission du jour du puits, dans le lot de la campagne — `origine` y est depuis le 5 décembre 2026, quand l'atelier s'est mis à faire descendre sans faire la mission ; il remplace `idx_puits_parties_resolues`, qui ne la tenait pas et que le démarrage retire (`DROP INDEX IF EXISTS`) — ; un autre (`idx_puits_parties_qg`, sur `commencee_le`, `issue`, `origine`, `etoiles`, `profile_id`, `corde`) tient tout ce que lit la page du QG, qui ne touche jamais la table ni ses gestes ; un autre (`idx_puits_parties_journal`, sur `commencee_le`, `profile_id`, `issue`, `finie_le` — le 1er décembre 2026) tient ce que le reste du QG en lit, le puits étant l'un de ses modes : qui, quand, et la fin des parties finies d'elles-mêmes. Aucun index ne commence par `profile_id` hors des partiels : sans statistiques, SQLite le prenait pour compter les joueurs de la page et parcourait toutes les parties de tout temps. Plusieurs par profil, `ENIGMES_EN_ROUTE_MAX` (huit) au plus — une énigme garde ses coups quand on en commence une autre, et la neuvième ligne fait passer la plus ancienne à `laissee`. Une partie sans geste n'est pas « en route » pour la page : elle a sa ligne, mais n'a rien gardé.
- **Espace** : non.
- **Écrite par** : `PuitsStore` — `commencer` (`POST /api/puits/parties`, qui ne ferme plus la précédente ; il remonte la corde d'une énigme déjà en route à ce palier), `jouer` (les gestes gardés, `POST .../gestes`), `abandonner`.
- **Lue par** : `PuitsStore` — les parties en cours d'un profil, par l'index partiel, ou une seule d'elles quand il en joue une, avec leur départ (`commencee_le` : une devinette se juge aux réponses acceptées avant lui) ; une de ses parties, en route ou finie, quand il conteste une réponse (ses gestes) ou lève son pouce (sa corde et son issue) ; `PuitsStore.auQg`, la page du QG (`GET /api/admin/puits`), d'un lot, par l'index de la page et celui du journal : ses joueurs et ses parties heure par heure sur trente jours, et ses parties de tout temps comptées par énigme écrite ou par genre tiré, par origine et par issue — des comptes, jamais une partie ; `PuitsStore.partiesDepuis` et `partiesEntre` (le 1er décembre 2026, le puits sixième mode du QG), par l'index du journal, en un seul texte JSON — qui, quand, et la fin des parties résolues, ensablées ou données au chat (`null` pour une laissée ou une en route) : le poste de commande et les modes côte à côte sur trente jours (`GET /api/admin/qg`, `GET /api/admin/activite`), la fiche d'un joueur (ses trente jours, ceux de tous filtrés par l'index), et la mémoire du QG, qui écrit chaque jour fini une fois.
- **Effacée par** : la suppression du profil (`PuitsStore.oublierProfil`).

### `puits_comptes`

Ce qui se compte du puits d'un joueur (`ComptesDuPuits`, `shared/puits/gains.ts`) : une ligne courte, écrite avec chaque fin de partie, que le solde, la carte, les trophées et le classement des plus profonds lisent de la mémoire du serveur. À part de `puits_profils`, dont les énigmes faites pèsent cent fois plus ; et **une table plutôt qu'une colonne**, parce que le lot du réveil de la campagne la relit tout entière au démarrage (`CeQueLeReveilAjoute.lecturesEnPlus`) : une colonne ajoutée à une table plus ancienne n'existe pas encore dans ce lot-là.

- **Colonnes clés** : `profile_id` (la clé), `profondeur` (les paliers descendus, copie de celle du résumé : la ligne se lit seule), `comptes` (JSON, `ComptesDuPuits` : `resolues`, `trois` — énigmes écrites payées trois étoiles —, `points` — niveau × étoiles payées, sommé —, `deux`, `ecrites` et `tirees` — résolues moule par moule —, `payees`, `jour` et `duJour` — les énigmes tirées que l'atelier a payées en tout, et ce jour de Paris —, `eclat` — le dernier jour où l'Éclat a été tiré —, `exploits` — chacun sous la partie qui l'a donné —, `atelierCredite` — vrai une fois que ses énigmes écrites trouvées avant le 5 décembre 2026, quand l'atelier ne faisait pas descendre, lui ont rendu leur palier, ou qu'il n'en avait aucune : le rattrapage ne passe qu'une fois, `PuitsStore.crediterLAtelier`). Des comptes, jamais des montants : une constante du barème changée vaut pour tous à la lecture suivante.
- **Espace** : non.
- **Écrite par** : `PuitsStore.finir` — dans le lot même qui finit la partie, sous la même condition que le résumé (`SI_ELLE_VIENT_DE_FINIR`) ; `PuitsStore.rattraper`, une fois, pour un profil qui avait joué avant le barème (`ON CONFLICT DO NOTHING`).
- **Lue par** : le réveil de la campagne, une fois (`PuitsStore.lectureDuReveil`, tenue ensuite en mémoire) ; `PuitsStore.lireUne`, dans le lot d'une écriture — jamais de la mémoire, qui ne connaît pas encore ce que l'autre serveur d'une mise en ligne a écrit.
- **Effacée par** : la suppression du profil (`PuitsStore.oublierProfil`).

### `puits_contestations`

« Ma réponse était juste ? » (le 29 novembre 2026) : une réponse qu'une devinette du puits a refusée, contestée par le joueur pour que le QG la relise (`server/src/core/puits.ts`).

- **Colonnes clés** : `partie_id` et `cle` (la clé : une contestation par réponse et par partie ; `cle`, la réponse lue comme le Sphinx la juge, `cleDUneReponse`), `profile_id`, `enigme` (la devinette, sous son nom de code — jamais la clé que le téléphone connaît ; un nom qu'elle a quitté se relit sous le neuf, `nomDuJour`), `reponse` (telle que la partie l'a gardée dans ses gestes, jamais telle que le téléphone l'a redite, 40 caractères au plus), `jour` (le jour de Paris : le plafond, `CONTESTATIONS_PAR_JOUR`), `proposee_le`, `issue` (nulle tant que le QG ne l'a pas tranchée ; `acceptee`, `refusee`), `traitee_le`. Un index `(profile_id, jour)` compte le plafond ; un index partiel (`idx_puits_contestations_a_relire`, sur `enigme`, `proposee_le` et `issue`, `WHERE issue IS NULL`) tient tout ce que la page du QG en compte.
- **Espace** : non.
- **Écrite par** : `PuitsStore.contester` (`POST /api/puits/parties/:id/contestation`, `ON CONFLICT DO NOTHING`, le plafond du jour relu dans l'insertion même) ; `PuitsStore.trancher` (`POST /api/admin/puits/contestations/:enigme/accepter`, `.../refuser` : `issue` et `traitee_le`, toutes celles d'une même réponse d'un lot).
- **Lue par** : `PuitsStore.contester` (le plafond et la contestation déjà faite, dans le lot qui lit la partie) ; `PuitsStore.auQg` (combien attendent, par devinette, et la plus récente — jamais une réponse) ; `PuitsStore.aRelireAuQg` (« À traiter » au poste de commande : combien de devinettes et de réponses attendent, par la même requête) ; `PuitsStore.reponsesContestees` et `trancher` (celles qui attendent, par l'index partiel).
- **Effacée par** : la suppression du profil (`PuitsStore.oublierProfil`).

### `puits_acceptees`

Les réponses que le QG a acceptées après une contestation : justes pour les parties qui commencent ensuite — une partie se juge aux réponses acceptées avant son départ (`PuitsStore.jugee`), et son rejeu ne change jamais. À part des contestations : un profil supprimé emporte les siennes, pas ce qui est devenu le contenu.

- **Colonnes clés** : `enigme` et `cle` (la clé), `reponse` (sa forme tapée en dernier), `acceptee_le`.
- **Espace** : non.
- **Écrite par** : `PuitsStore.trancher` (`POST /api/admin/puits/contestations/:enigme/accepter`, `ON CONFLICT DO NOTHING`).
- **Lue par** : le réveil de la campagne, une fois (`PuitsStore.lectureDesAcceptees`, `CeQueLeReveilAjoute.lecturesEnPlus`), puis tenue en mémoire — chaque acceptation faite ici s'y ajoute ; l'autre serveur d'une mise en ligne l'apprend à son réveil. Jamais au téléphone.
- **Effacée par** : rien.

### `puits_avis`

Le pouce d'un profil sur une énigme du puits (le 29 novembre 2026) : levé ou baissé, une voix par énigme écrite, par genre pour une énigme inventée — il y en a sans fin.

- **Colonnes clés** : `profile_id`, `moule` et `enigme` (la clé ; `enigme`, l'énigme écrite sous son nom de code, vide pour une inventée), `pouce` (1 levé, -1 baissé ; retiré, la ligne s'efface), `le`. Un index `(moule, enigme, pouce)` tient tout ce que la page du QG en compte.
- **Espace** : non.
- **Écrite par** : `PuitsStore.donnerSonPouce` (`POST /api/puits/parties/:id/pouce`, `ON CONFLICT DO UPDATE`, ou `DELETE`).
- **Lue par** : `PuitsStore.finir`, dans le lot qui finit une partie (sa voix sur l'énigme, que la fin redit) ; `PuitsStore.auQg` (les pouces par énigme et par genre, par l'index — jamais une voix).
- **Effacée par** : la suppression du profil (`PuitsStore.oublierProfil`).

### `profile_envies`

Les envies du jour de son compagnon comblées (`shared/soins.ts`) : une ligne par envie, par jour et par compagnon. Seul s'écrit ce qui est fait, comme une mission.

- **Colonnes clés** : `profile_id`, `compagnon`, `jour` (le jour de Paris) et `envie` (`gouter`, `calin`, `jeu` — la clé à quatre), `faite_le`.
- **Espace** : non.
- **Écrite par** : `ProfileStore` — `comblerUneEnvie` (`POST /api/joueur/compagnons/:cle/envie`, le goûter et le câlin), `ecrireLaCueillette` (`jeu`, la première partie du jour) ; jamais modifiée.
- **Lue par** : `ProfileStore.lignesDesSoins` (les envies du jour lu, `GET /api/joueur/soins`).
- **Effacée par** : la suppression du profil.

### `profile_cadeaux`

Les cadeaux de son compagnon ouverts, un par jour et par compagnon : le tirage, fait une fois. Sa complicité les compte, et ses trouvailles s'en relisent (`shared/trouvailles.ts`, `inventaire`) — rien ne se compte à côté.

- **Colonnes clés** : `profile_id`, `compagnon` et `jour` (la clé), `objet` (la trouvaille tirée : `lanterne`, `gamelle`…), `grand` (1 pour le grand cadeau, tous les sept jours de complicité), `ouvert_le`.
- **Espace** : non.
- **Écrite par** : `ProfileStore.ecrireLeCadeau` (`POST /api/joueur/compagnons/:cle/cadeau`, `ON CONFLICT DO NOTHING` : deux ouvertures parties ensemble n'en écrivent qu'un), jamais modifiée.
- **Lue par** : `ProfileStore.lignesDesSoins` — tous ses cadeaux, pour la complicité de chacun, ses trouvailles et l'exploit des cent jours.
- **Effacée par** : la suppression du profil.

### `profile_cueillettes`

Ses parties de cueillette, le jeu de son compagnon, une ligne chacune.

- **Colonnes clés** : `profile_id` et `jouee_le` (la clé), `compagnon`, `score`.
- **Espace** : non.
- **Écrite par** : `ProfileStore.ecrireLaCueillette` (`POST /api/joueur/compagnons/:cle/cueillette`), avec l'envie de jouer du jour ; jamais modifiée.
- **Lue par** : `ProfileStore.lignesDesSoins` — son record avec chaque compagnon, ses parties à trois étoiles (l'étoile filante en demande dix, `EXPLOITS_DU_JARDIN`), l'heure de la dernière (`ECART_ENTRE_DEUX_CUEILLETTES_MS`).
- **Effacée par** : la suppression du profil.

**Le miroir de la soirée** (`server/src/core/backup.ts`) — la copie, dans la
base permanente, des sept tables locales. Il n'existe que pour survivre à un
disque effacé : rien ne le lit en marche normale. Toutes ses écritures passent
par la file de leur espace, sauf le nom de la soirée.

### `party_players`

La copie de `players`.

- **Colonnes clés** : celles de `players`, sauf la contrainte d'unicité du jeton.
- **Espace** : oui.
- **Écrite par** : `PartyBackup`, à chaque écriture locale et à la resynchronisation.
- **Lue par** : la restauration au démarrage (`restoreInto`) ; la resynchronisation, qui compare ; `npm run export -- --db` (`server/src/core/export.ts`).
- **Effacée par** : l'exclusion d'un invité ; la remise à zéro de l'espace — clôture, essai effacé, espace supprimé —, avant la base locale.

### `party_teams`

La copie de `teams`.

- **Colonnes clés** : celles de `teams`.
- **Espace** : oui.
- **Écrite par** : `PartyBackup`.
- **Lue par** : la restauration, la resynchronisation, l'export lu dans la base.
- **Effacée par** : une équipe retirée ; la remise à zéro de l'espace.

### `party_bonus`

La copie de `team_bonus`.

- **Colonnes clés** : celles de `team_bonus`.
- **Espace** : oui.
- **Écrite par** : `PartyBackup`.
- **Lue par** : la restauration, la resynchronisation, l'export lu dans la base.
- **Effacée par** : un prix retiré ; la remise à zéro de l'espace.

### `party_answers`

La copie de `answer_log`.

- **Colonnes clés** : `id` (l'`uid` de la ligne locale : une recopie rejouée tombe sur la même ligne), puis les colonnes de `answer_log`.
- **Espace** : oui.
- **Écrite par** : `PartyBackup`, dans le lot du passage du moteur qui l'a écrite.
- **Lue par** : la restauration, la resynchronisation, l'export lu dans la base.
- **Effacée par** : « Reposer », « Annuler les points », l'exclusion ; la remise à zéro de l'espace.

### `party_scores`

La copie de `score_entries`.

- **Colonnes clés** : `id` (l'`uid` de la ligne locale), `player_id`, `session_id`, `points`, `reason`, `created_at`.
- **Espace** : oui.
- **Écrite par** : `PartyBackup`, dans le même lot que l'état de la partie qui l'a payée.
- **Lue par** : la restauration, la resynchronisation, l'export lu dans la base.
- **Effacée par** : l'exclusion ; la remise à zéro de l'espace.

### `party_sessions`

La copie de `sessions`, état et chronomètres compris.

- **Colonnes clés** : celles de `sessions`.
- **Espace** : oui.
- **Écrite par** : `PartyBackup` — un état seul remplace les états seuls qui attendaient dans la file.
- **Lue par** : la restauration (la partie en cours repart d'elle) ; la resynchronisation ; l'export lu dans la base.
- **Effacée par** : la remise à zéro de l'espace.

### `party_soiree`

La copie de `soiree` : le nom de la soirée en cours.

- **Colonnes clés** : `space_id` (la clé), `id`, `held_at`.
- **Espace** : c'est sa clé.
- **Écrite par** : `PartyBackup.saveSoiree`, **hors de la file**, tout de suite : son appelant l'attend avant d'écrire sous ce nom ; refusée, elle repasse par la file.
- **Lue par** : la restauration ; la resynchronisation.
- **Effacée par** : la remise à zéro de l'espace.

**La bibliothèque** — les quiz de chaque espace, leurs photos, leurs
programmes et leurs partages.

### `quizzes`

Les quiz de chaque espace, brouillons compris.

- **Colonnes clés** : `id`, `title`, `questions` (JSON), `created_at`, `updated_at`, `space_id`, `reglages` (JSON : réponses mélangées, ordre, tirage), `archived_at`, `origine` (d'où il est né, écrit à sa création et jamais ensuite : `editeur`, `liste`, `import` — ce que la page dit —, `modele`, `tout-pret`, `partage`, `catalogue` — ce que la route sait —, `inconnue` pour une page d'avant qui ne dit rien ; une copie et un quiz rattaché d'un espace à l'autre gardent celle de l'original ; nulle avant le 4 novembre 2026, ajoutée par `ajouterColonne`).
- **Espace** : oui.
- **Écrite par** : `QuizStore` (`server/src/core/quizStore.ts`) — l'éditeur, les imports, les modèles, la copie des quiz d'amorce au premier démarrage (`seedLibrary`, `server/src/core/seed.ts`, des modèles) ; `npm run migrate`, qui n'emporte pas l'origine.
- **Lue par** : `QuizStore`, qui recharge la bibliothèque jouable d'un espace après chaque écriture, et garde en mémoire l'origine et la naissance de chaque quiz (`quizDesEspaces`) — le carnet des animateurs du QG les compte sans rien relire ; les routes de l'éditeur.
- **Effacée par** : la suppression d'un quiz ; la suppression de l'espace.

### `quiz_images`

Les photos des quiz, servies par `/media/image/<id>` : l'identifiant, tiré au
hasard, est la permission.

- **Colonnes clés** : `id` (UUID), `mime`, `bytes` (le fichier), `data` (l'ancienne forme en base64, vide aujourd'hui), `created_at`, `space_id`, `orpheline_depuis` (depuis quand plus aucun quiz ne la cite).
- **Espace** : oui.
- **Écrite par** : `QuizStore` (l'envoi d'une photo) ; `npm run migrate`, qui ne l'écrase jamais.
- **Lue par** : `QuizStore`, qui en garde une partie en mémoire.
- **Effacée par** : le ménage des photos (`pruneImages`) — une photo qu'aucun quiz, aucune archive, aucune partie encore sur le disque ni aucun partage vivant ne cite, après une heure de grâce (`IMAGE_GRACE_MS`) ; la suppression de l'espace.

### `programmes`

Le programme de la soirée : les quiz de ce soir, dans l'ordre.

- **Colonnes clés** : `id`, `space_id`, `titre`, `entrees` (JSON), `actif`, `created_at`, `updated_at`.
- **Espace** : oui.
- **Écrite par** : `ProgrammeStore` (`server/src/core/programmes.ts`).
- **Lue par** : `ProgrammeStore`, qui recharge le programme actif de l'espace en mémoire.
- **Effacée par** : la suppression d'un programme ; la suppression de l'espace.

### `partages`

Les codes de partage d'un quiz entre animateurs.

- **Colonnes clés** : `code`, `space_id`, `quiz_id`, `snapshot` (le quiz figé au partage), `created_at`, `expires_at`, `revoked_at`, `recus`.
- **Espace** : oui, celui qui partage.
- **Écrite par** : `PartageStore` (`server/src/core/partages.ts`).
- **Lue par** : `PartageStore`.
- **Effacée par** : la suppression de l'espace ; un code révoqué ou expiré reste, et ne mène plus à rien.

### `catalogue`

Les quiz proposés au catalogue du serveur, et leur statut.

- **Colonnes clés** : `id`, `space_id`, `quiz_id`, `auteur`, `titre`, `description`, `questions` (leur nombre), `snapshot`, `statut` (`propose`, `publie`, `refuse`, `retire`), `created_at`, `updated_at`.
- **Espace** : oui, celui qui propose.
- **Écrite par** : `PartageStore` (la proposition, la décision de l'administrateur).
- **Lue par** : `PartageStore`.
- **Effacée par** : la suppression de l'espace.

**Les salons** (`server/src/core/salons.ts`)

### `salons`

Le code à six chiffres de chaque salon ouvert, que les invités tapent ou
scannent.

- **Colonnes clés** : `code` (la clé), `space_id` (unique), `ouvert_le`, `ferme_le` (vide tant que le salon est ouvert), `auto` (un salon ouvert depuis un téléphone, par « Créer un salon » : sa fin suit son programme — le dernier quiz joué, la barre du chef propose « Terminer la soirée »).
- **Espace** : oui.
- **Écrite par** : `SalonStore` — l'ouverture (par un écran d'animateur ou « Ouvrir le salon »), la fermeture à la clôture.
- **Lue par** : `SalonStore`, qui tient les codes en mémoire et mène `/<code>` à l'adresse de l'espace.
- **Effacée par** : un nouveau code pour le même espace ; au démarrage, les codes fermés depuis plus d'une demi-heure (`SURSIS_APRES_CLOTURE_MS`) ; la suppression de l'espace.

**L'historique** (`server/src/core/archive.ts`)

### `soirees`

Les soirées rangées : une ligne par soirée et par espace, réécrite après
chaque quiz et à la clôture.

- **Colonnes clés** : `space_id` et `id` (la clé ; `id` est le nom de la soirée), `title`, `held_at` (indexée : le QG lit les soirées par date), `archived_at`, `summary` (JSON : la fiche, relue par les listes), `data` (JSON : l'archive entière — invités, équipes, prix, journaux, et la copie de chaque quiz joué).
- **Espace** : oui.
- **Écrite par** : `ArchiveStore` — le rangement d'après chaque quiz (`apresQuiz`) et de la clôture, un renommage.
- **Lue par** : `ArchiveStore` — l'historique, le souvenir et le bilan d'une archive, la mémoire des questions déjà posées ; le recalcul au démarrage ; le QG ; le ménage des photos.
- **Effacée par** : « C'était un essai », une soirée retirée de l'historique, la suppression de l'espace.

### `soirees_v2`

La table de passage d'une migration : quand `soirees` date d'avant les
espaces (sans `space_id`), le démarrage la reconstruit sous ce nom, y recopie
chaque soirée rattachée à l'espace par défaut, efface l'ancienne et renomme
celle-ci `soirees` — le tout en une transaction. Elle n'existe jamais en
dehors.

- **Colonnes clés** : celles de `soirees`.
- **Espace** : oui.
- **Écrite par** : `ArchiveStore.init`, une seule fois.
- **Lue par** : personne.
- **Effacée par** : son renommage, dans la même transaction.

**Le quiz du jour** (`server/src/core/jour.ts`, `JourStore`) — tout s'y
range par profil ou par jour (de Paris), sans espace.

### `jour_reserve`

La réserve de questions du quiz du jour.

- **Colonnes clés** : `id`, `question` (JSON), `empreinte` (unique : l'intitulé normalisé, contre les doublons), `categorie`, `source` (`livre`, `liste`, `ia` ou `public`), `ajoutee_le`, `posee_le` (le jour qui l'a tirée), `retiree_le`, `metadonnees` (JSON, l'étiquetage), `etiquetee_le`, `auteur` (le profil qui l'a proposée, pour une question du public ; vidé quand son profil est supprimé), `relecteur` (le profil de l'administrateur qui l'a acceptée, depuis le 8 novembre 2026 — ou lue dans la file, passée d'office : la question bonus ne se joue pas pour lui ; vidé de même), `d_office` (1 : acceptée d'office, son auteur de confiance, sans relecture — le 9 novembre 2026 ; 0 sinon).
- **Espace** : non.
- **Écrite par** : `JourStore` — l'amorce des quiz livrés au premier démarrage, « Coller une liste » au QG, le dépôt de la routine, une question du public acceptée — au QG, ou d'office —, le tirage, un retrait — celui d'une question du public retirée de la file comprise, `retiree_le` gardant l'instant qui rend son auteur à la relecture —, l'étiquetage ; « La lire » dans la file (`relecteur`) ; « Corriger » et « Reclasser » à la page des signalements (la question, son empreinte, sa catégorie, ses métadonnées). Les questions du public ont leur file : le tirage en pose une par jour au plus, la plus anciennement acceptée d'abord — en question bonus depuis le 8 novembre 2026 (`jour_bonus`), parmi les dix avant —, et elles ne comptent pas dans les jours d'avance.
- **Lue par** : `JourStore` (le tirage, la consigne de la routine, le QG — la page des signalements lit la version d'une question signalée, et ses métadonnées) ; la campagne, qui écarte ses intitulés.
- **Effacée par** : rien : une question retirée garde sa ligne (`retiree_le`).

### `jour_apports`

Le journal des apports à la réserve : qui a ajouté quoi, et ce qui a été
écarté.

- **Colonnes clés** : `id`, `quand`, `source`, `ajoutees`, `ecartees` (JSON).
- **Espace** : non.
- **Écrite par** : `JourStore`, à chaque apport.
- **Lue par** : `JourStore` (le QG ; `/healthz`, la date du dernier apport).
- **Effacée par** : rien.

### `jour_tirages`

Les dix questions de chaque jour, tirées à la première demande et figées.

- **Colonnes clés** : `jour` (la clé), `questions` (JSON : la copie jouée), `annulees` (JSON), `tire_le`.
- **Espace** : non.
- **Écrite par** : `JourStore` (le tirage, l'annulation d'une question).
- **Lue par** : `JourStore`, qui garde le tirage en mémoire.
- **Effacée par** : rien.

### `jour_bonus`

La question bonus de chaque jour (le 8 novembre 2026) : la question du public, tirée avec le jour et figée comme lui, mais à part des dix — ni dans leurs points, ni dans leurs index.

- **Colonnes clés** : `jour` (la clé), `reserve_id` (sa ligne de la réserve), `question` (JSON : la copie jouée — ses réponses mélangées, son chrono allongé, `auteur` et `relecteur` ; `annulee`, l'instant où le QG l'a annulée pour tous, depuis le 9 novembre 2026).
- **Espace** : non.
- **Écrite par** : `JourStore`, dans le lot du tirage (`INSERT OR IGNORE`, jamais sans lui) ; « Annuler pour tous » y pose `annulee` (`annulerLeBonus`, le jour même) ; la suppression d'un profil en retire son `auteur` et son `relecteur`.
- **Lue par** : `JourStore`, avec le tirage (une jointure) : la partie, la correction, le suivi du QG, les confettis de son auteur — jouée, puis bien dosée (`BIEN_DOSEE`), ni l'une ni l'autre annulée (`ANNULEE_POUR_TOUS`) —, et la confiance de son auteur (`lectureDeLaConfiance`).
- **Effacée par** : rien.

### `jour_parties`

La partie de chaque profil, chaque jour.

- **Colonnes clés** : `profile_id` et `jour` (la clé), `commencee_le`, `question`, `servie_le`, `points`, `justes`, `finie_le`, `xp`, `xp_serie` (le bonus de série, payé dès le début) ; son départage, depuis le 19 novembre 2026 : `temps_des_justes` (le temps de ses bonnes réponses chronométrées d'une question qui compte, en ms) et `justes_chronometrees` (leur nombre) — leur moyenne départage les ex æquo (`tempsMoyen`), écrits avec les points, recomptés avec eux à une annulation, relus de `jour_reponses` au premier démarrage pour les parties de son mois (`poserLeDepartage`) ; sa question bonus, depuis le 8 novembre 2026 : `bonus_servie_le` (montrée : son chrono part), `bonus_le` (jouée — trouvée, ratée ou laissée au temps), `bonus_choix`, `bonus_juste` (ses confettis s'en relisent), `xp_bonus` (son expérience, figée), `bonus_vote` (son pouce : `1`, `-1`).
- **Espace** : non.
- **Écrite par** : `JourStore`.
- **Lue par** : `JourStore` (classements, séries, carrière, QG).
- **Effacée par** : la suppression du profil.

### `jour_reponses`

Ses réponses, question par question.

- **Colonnes clés** : `profile_id`, `jour`, `question` (la clé à trois), `choix`, `ms`, `juste`, `points`, `repondue_le`, `compagnon`.
- **Espace** : non.
- **Écrite par** : `JourStore`.
- **Lue par** : `JourStore` (la correction, la difficulté mesurée, le savoir) ; la croissance des compagnons.
- **Effacée par** : la suppression du profil.

### `jour_clotures`

La nuit de chaque jour clos : combien de joueurs, et quand.

- **Colonnes clés** : `jour` (la clé), `joueurs`, `close_le`.
- **Espace** : non.
- **Écrite par** : `JourStore`, à la première demande du lendemain.
- **Lue par** : `JourStore`.
- **Effacée par** : rien.

### `jour_podiums`

Le podium de chaque jour clos, et l'expérience qu'il a payée.

- **Colonnes clés** : `jour` et `profile_id` (la clé), `rang`, `points`, `xp`.
- **Espace** : non.
- **Écrite par** : `JourStore`, à la clôture du jour.
- **Lue par** : `JourStore`.
- **Effacée par** : la suppression du profil.

### `jour_coffres_du_mois`

Le coffre du mois de chaque joueur classé, figé à la clôture du mois (`shared/coffre.ts`).

- **Colonnes clés** : `mois` (« 2026-10 ») et `profile_id` (la clé), `place` (sa place au classement du mois, rang partagé ; onze au mieux pour une partie à zéro point), `points`. Index `profile_id`.
- **Espace** : non.
- **Écrite par** : `JourStore.poserLesCoffresDuMois`, à la clôture du mois (`INSERT OR IGNORE`), jamais modifiée — un mois à un seul joueur, un profil masqué ou un mois d'avant octobre 2026 n'en ont pas.
- **Lue par** : `JourStore.coffresDuMois`, pour les missions (la ligne des missions et sa feuille) et l'ouverture du coffre.
- **Effacée par** : la suppression du profil.

### `jour_signalements`

Les questions du jour signalées par les joueurs.

- **Colonnes clés** : `jour`, `question`, `profile_id` (la clé à trois), `texte`, `cree_le`, `traite_le`, `issue` (ce qu'un geste du QG en a fait : `gardee`, `corrigee`, `reclassee`, `retiree`, `annulee` ; vide pour un signalement relu avant le 14 octobre 2026), `detail` (comment, pour l'historique : « nouvelle bonne réponse : 1997 »). Signalée de nouveau, la ligne repart sans `traite_le`, `issue` ni `detail`. Index `(profile_id, traite_le)`, pour le merci de l'accueil.
- **Espace** : non.
- **Écrite par** : `JourStore` (le signalement ; au QG, chaque geste — garder, corriger, reclasser, retirer, annuler — dans son propre lot).
- **Lue par** : `JourStore` (la page des signalements du QG, son historique de trente jours, le merci sur l'accueil du joueur).
- **Effacée par** : la suppression du profil.

### `jour_propositions`

Les questions que les joueurs proposent au quiz du jour (`shared/propositions.ts`).

- **Colonnes clés** : `id`, `profile_id` (son auteur), `question` (JSON : l'intitulé, les quatre réponses, l'index de la bonne, son anecdote s'il en a écrit une, sa catégorie s'il l'a choisie — depuis le 9 novembre 2026 —, telles qu'il les a écrites), `proposee_le`, `statut` (`en-relecture`, `acceptee`, `refusee`, `retiree` — acceptée, puis ôtée de la file avant son jour), `motif` (le refus ou le retrait, en une phrase), `relue_le` (l'instant de son acceptation — qu'un retrait ne réécrit pas : il a payé ses confettis — ou de son refus), `reserve_id` (la question de la réserve qu'elle est devenue, acceptée). Index `(profile_id, proposee_le)` — « Tes questions », son accueil, sa confiance — et `(statut, proposee_le)` — le QG.
- **Espace** : non.
- **Écrite par** : `JourStore` — la proposition (trois en relecture au plus par profil, comptées dans l'instruction qui l'écrit ; d'un auteur de confiance, acceptée d'office dans le lot qui l'ajoute à la réserve), puis au QG l'acceptation, dans le lot qui l'ajoute à la réserve, le refus, ou le retrait de la file, dans le lot qui la retire de la réserve.
- **Lue par** : `JourStore` (« Tes questions », la page du quiz du jour au QG et son « À traiter », la confiance de son auteur, l'accueil de son auteur, qui lui dit une fois ce qu'elle est devenue — acceptée, d'office ou non, jouée, refusée, retirée).
- **Effacée par** : la suppression du profil.

### `jour_masques`

Les profils masqués du classement du quiz du jour.

- **Colonnes clés** : `profile_id` (la clé), `masque_le`.
- **Espace** : non.
- **Écrite par** : `JourStore` (le QG).
- **Lue par** : `JourStore`, et tout ce qui liste des joueurs.
- **Effacée par** : le démasquage ; la suppression du profil.

### `jour_meta`

Les drapeaux du quiz du jour.

- **Colonnes clés** : `cle`, `valeur` — `amorcee` (la réserve a pris les quiz livrés), `relecture_des_jours` (la `VERSION_DES_JOURS` déjà relue), `mois_clos:AAAA-MM`, `departage_au_temps` (le premier jour départagé au temps, écrit une fois au premier démarrage qui connaît la règle : les jours d'avant gardent leurs ex æquo).
- **Espace** : non.
- **Écrite par** : `JourStore`.
- **Lue par** : `JourStore`.
- **Effacée par** : rien.

**Le rappel du soir** (`server/src/core/rappels.ts`, `RappelStore`)

### `jour_rappels`

Les téléphones abonnés au rappel du soir.

- **Colonnes clés** : `endpoint` (la clé : l'adresse du service de push), `profile_id`, `session_id` (la session qui l'a demandé), `p256dh`, `auth`, `vu_le`, `dernier_jour` (réservé en base avant l'envoi : un redémarrage ne renvoie pas le rappel du jour), `soir`.
- **Espace** : non.
- **Écrite par** : `RappelStore` (la cloche, la page du jour qui le rattache, la tournée).
- **Lue par** : `RappelStore` (la tournée de 18 h, le QG).
- **Effacée par** : la cloche coupée ; un abonnement que le service de push dit mort, ou dont la session s'est fermée ; au-delà de cinq téléphones par profil ; la suppression du profil.

### `jour_rappels_cles`

Les clés VAPID du serveur, tirées au premier démarrage : une seule ligne. Un
secret, que la sauvegarde emporte.

- **Colonnes clés** : `id` (toujours 1), `publique`, `privee`, `cree_le`.
- **Espace** : non.
- **Écrite par** : `RappelStore.init`, une fois.
- **Lue par** : `RappelStore`.
- **Effacée par** : rien.

### `jour_rappels_tournees`

Le bilan de chaque soir de rappel : des nombres, jamais un nom.

- **Colonnes clés** : `jour` (la clé), `envoyes`, `finis` (ceux qui avaient déjà joué), `retires` (abonnements défaits), `echecs`, `ouverts` (les rappels touchés sur le téléphone, depuis le 4 novembre 2026 ; jamais plus que `envoyes`), `joues` (les téléphones prévenus dont le profil a commencé ou repris sa partie après la tournée, ce jour-là ; nul tant que le soir n'est pas compté — un soir d'avant le 4 novembre 2026 le reste ; jamais plus que `envoyes`), `faite_le` (à l'heure du quiz du jour, celle qui date ses parties). Une seconde tournée le même soir — un redémarrage, un second serveur — s'y ajoute ; `finis` garde le plus grand des deux comptes.
- **Espace** : non.
- **Écrite par** : `RappelStore`, à la fin de chaque tournée qui avait quelqu'un à prévenir ; `ouverts`, à chaque rappel touché (`RappelStore.ouvert`, `POST /api/jour/rappel/ouvert`, que le service worker envoie) ; `joues`, une fois, sur le plus récent des soirs finis — à la première lecture du QG qui le trouve fini, avant l'heure du rappel, ou au départ de la tournée suivante, avant que ses réservations n'écrasent `jour_rappels.dernier_jour` (`RappelStore.compterLesJoues`).
- **Lue par** : `RappelStore.suivi`, pour la page du quiz du jour au QG (les sept derniers soirs).
- **Effacée par** : rien.

**La campagne, les sentiers et les duels** (`server/src/core/campagne.ts`,
`CampagneStore`) — par profil, sans espace.

### `campagne_series`

Toutes les parties de la campagne, quel que soit leur mode : série, épreuve
de sentier, parcours de thème, révision, défi de la semaine, duel, rencontre,
expédition, partie du Cabinet de curiosités — connu du serveur avant qu'il
en écrive une.

- **Colonnes clés** : `id`, `profile_id`, `questions` (JSON : les questions telles que la partie les a lues — d'une expédition d'avant le 16 novembre 2026, chacune avec son escale et son acte, et `carnet` quand une source l'avait reprise du carnet : ni la mesure, ni les écussons, ni L'Érudit ne comptent alors sa réponse ; d'une partie du Cabinet, ses pièces jugées — `PieceDuCabinet`, `shared/cabinet/pieces.ts` —, chacune avec sa manche et son tirage dans le plan, et, depuis le 26 octobre 2026, ce que sa manche a montré de plus qu'elle — `cabinet.montre` : les trois leurres d'un Détail, ce que « Changer » a remplacé —, que le journal des réponses lit avec la catégorie et la marche et compte vu, rien de plus), `position`, `vies`, `justes`, `commencee_le`, `finie_le`, `mode` (`NOT NULL DEFAULT 'serie'` depuis qu'il existe, le 4 octobre 2026 avec les sentiers — aucune ligne n'en est privée : `serie`, `sentier`, `sujet` pour un parcours de thème, `revision`, `defi`, `duel` — un défi entre amis ou un duel classé —, `rencontre`, `expedition`, `cabinet`, `invasion` — un assaut de l'Invasion, depuis le 6 décembre 2026 ; une seule liste, `MODES_DE_SERIE` dans `shared/campagne.ts`, qu'un mode neuf rejoint avant sa première partie, sinon il se lirait en série ; les lectures des séries d'un profil filtrent `mode = 'serie'`, et la partie en cours de chaque mode se cherche par son mode, par un index du profil et du mode (plus bas), sans parcourir ses autres parties), et selon le mode `branche`, `palier`, `seuil`, `rejeu`, `issue`, `chance` (une épreuve en jeu : la chance de la valider que la page des sentiers annonçait à son départ, que Contre toute attente relit ; NULL sans annonce), `categories`, `sujet`, `semaine`, `duel`, `adversaire`, `expedition` (d'une expédition d'avant le 16 novembre 2026 : son départ en JSON versionné — sa graine, son numéro, ses trois gardiens, ses trois cartes et la chance sur chaque escale, de la version 1 à la 15 —, d'où son état se repliait avec ses gestes ; la colonne reste, plus rien ne la lit ni ne l'écrit, et une expédition restée en route y garde `finie_le` NULL pour toujours, sans rien bloquer — les lectures de chaque mode filtrent le leur ; `issue` y vaut `legendaire`, `perdue` ou `abandonnee`), `bilan` (d'une expédition finie, du 18 octobre au 16 novembre 2026 : ce qu'elle avait fait, en JSON à sa version, d'où se relisait la renommée de son codex ; la colonne reste, plus rien ne la lit ; NULL ailleurs), `cabinet` (d'une partie du Cabinet de curiosités : son départ figé, en JSON versionné — `DepartDUnePartie`, `shared/cabinet/partie.ts` : son jeu, son origine, sa case de la visite, l'œuvre en jeu, le seuil, la carte-bonus et son chrono, ses trois manches et leurs rechanges, réponses comprises — la Frise, ses trois vagues d'une même frise et jamais de rechange —, le thème d'une frise, et sa graine, que rien n'envoie à la page —, écrit au départ et jamais réécrit ; ajoutée au réveil de la campagne par `ajouterColonne`, qui garde le schéma déjà lu pour ses colonnes : pas un aller-retour de plus au réveil, un `ALTER` au premier ; NULL ailleurs), `saison`, `territoire` et `breche` (d'un assaut de l'Invasion : sa saison, son territoire — son front dans `sujet`, son anneau dans `palier` —, et 1 s'il a ouvert une brèche, écrit à sa fin ; le journal des réponses les lit avec chaque réponse, pour refaire la carte ; NULL et 0 ailleurs). Une charge de l'Invasion (depuis le 14 décembre 2026) est une partie du même mode à l'anneau 0 (`palier = 0`, qu'aucun territoire n'a) : le thème de la bataille dans `sujet`, son lieu dans `territoire`, `seuil` NULL, ses vies dans `vies` (trois au départ) ; le journal lit `palier` avec la série pour la reconnaître, et le quota des assauts du jour ne compte que `palier <> 0`. Aucune colonne de plus.
- **Espace** : non.
- **Écrite par** : `CampagneStore` (commencer, répondre, abandonner, clore un défi ou un duel ; l'administrateur qui libère une épreuve) ; le Cabinet de curiosités, sur le client de la campagne que sa porte lui donne (`CampagneStore.porte()`, `server/src/core/porteDeLaCampagne.ts`).
- **Lue par** : `CampagneStore` — records, carnet, sentiers, duels, écussons, expérience, QG.
- **Index** : `(profile_id, commencee_le)` — les parties d'un profil par date, celles du Cabinet du jour comprises (`partiesDuJour`, `+mode`) ; `(commencee_le)` — le QG, jour par jour ; `(profile_id, mode, branche, palier)` — les épreuves d'un sentier, par sa branche et son palier ; `(profile_id, branche, palier, justes, seuil) WHERE mode = 'sentier' AND issue = 'validee'` (`idx_campagne_series_validees`, partiel, le 3 novembre 2026) — ses seules épreuves validées, ses paliers et ses étoiles sans aller dans la table : la ligne d'expérience les relit à chaque bonne réponse, et par l'index des sentiers elle relisait aussi ses épreuves ratées ; `(profile_id, sujet, palier, justes, seuil) WHERE mode = 'sujet' AND issue = 'validee'` (`idx_campagne_series_etapes`, partiel, le 28 novembre 2026) — les étapes validées de ses parcours de thème, de même : leur volet les lit à chaque ouverture, leurs trois pistes dans le lot de `statsDe`, à chaque fin de partie et à chaque page du profil ; `(profile_id, mode, commencee_le)` (`idx_campagne_series_profil_mode`, le 26 octobre 2026) — les parties d'un mode d'un profil, par date : la partie en cours de chaque mode (`LA_PLUS_RECENTE`), ses dernières rencontres (`rencontresEtDuels`, qui s'y arrête aux plus récentes), ses rencontres finies et ses tentatives de duel, toutes, par son profil et le mode (`lectureDesAdversaires`), ses parties des modes que les missions comptent depuis sa semaine (`activiteDepuis`, `MODES_QUE_LES_MISSIONS_COMPTENT`, `shared/missions.ts`) — sans lui, la lecture des missions relisait aussi les parties du Cabinet, toutes du jour, et la page des duels d'un joueur sans rencontre toutes ses parties ; `(mode, semaine)` — les tentatives d'une semaine du défi, que son classement et l'accueil comptent ; la sienne seule se cherche parmi ses défis, par son profil et le mode (`+semaine`, `+commencee_le`, `SA_TENTATIVE_AU_DEFI`) : une semaine en a des centaines, ses défis à lui un par semaine ; `(mode, duel)` — les tentatives d'un duel, celle d'un joueur comprise (`tentativeDuDuel`, `+profile_id`). La base de production n'a pas de statistiques : chaque recherche triée y lit son plan, sans elles et sous des statistiques qui préféreraient le mauvais index (`campagne-index.test.ts`, `duels-index.test.ts`, `cabinet-index.test.ts`).
- **Effacée par** : la suppression du profil.

### `campagne_reponses`

Les réponses de chaque partie.

- **Colonnes clés** : `serie_id` et `position` (la clé), `reserve_id` (l'identifiant de la question dans la base de la campagne ; un rébus de l'Expédition, `rebus:<id>` — l'identifiant d'un rébus de son contenu, parti avec elle le 16 novembre 2026, qui n'est pas une question de la base : le carnet l'écarte, la mesure aussi, par sa forme `lettres` ; une frise de l'Expédition, `frise:` suivi des identifiants de ses quatre questions, dans l'ordre du temps, joints par `+` — le carnet l'écarte par son préfixe, la mesure par sa forme `frise`, et le Cabinet y relit les événements qu'il a déjà rangés (`vuesDuCabinet`) ; ce qu'un jeu du Cabinet ne tire pas de la base, `cab:` — un lieu, une fiche, une réplique, un tableau, les cinq affirmations de l'Éclair, les quatre questions d'une manche du Quiz, une frise —, les questions de la base qu'il pose gardant leur identifiant. Les trois préfixes forment une seule liste, `PREFIXES_HORS_DE_LA_BASE` (`shared/horsDeLaBase.ts`), que lisent le carnet, en mémoire comme en SQL, et le signalement : ni carnet, ni signalement), `choix` (à composer, la bonne réponse de la base si sa composition est juste, sinon −1 ; une frise, 0 rangée juste, sinon −1 : les lectures qui comptent les réponses données, `choix IS NOT NULL`, la comptent ; au Cabinet, l'index choisi au Pari, ailleurs 0 juste et −1 fausse — une manche expirée qui gardait une réponse comprise —, NULL quand rien n'a été répondu, une manche quittée comprise : elle compte aux vues, pas aux réponses données), `juste`, `repondue_le`, `compagnon`, `joker` (d'une réponse d'expédition d'avant le 16 novembre 2026, la clé du joker ou de la carte qui avait aidé à répondre — Coup d'œil, Double chance, Passe-muraille, `loupe`, un coup de pouce (`initiale`, `repere`, `lettre`), une carte des familles (`astrolabe`, `prisme`, `rythme`, `troisieme-oeil`), ou celle d'un second essai — `parade`, `second-souffle`, `bastion`, `cuirasse` (`CARTES_DU_SECOND_ESSAI`, `server/src/core/journalDesReponses.ts`) : la réponse d'après l'essai raté, que le carnet tient encore pour ratée ; ces lignes se lisent comme avant, plus rien n'en écrit ; au Cabinet, le pouvoir qui a aidé la pièce — `pouvoir:eclairer`, `pouvoir:temps` (`JOKER_D_ECLAIRER`, `JOKER_DU_TEMPS`, `shared/cabinet/pieces.ts`), le second seulement si la réponse est arrivée dans le temps en plus —, jamais la clé d'une carte-bonus : Bastion et Cuirasse y sont aussi des cartes, et le carnet tiendrait pour ratée une juste qui en porterait la clé ; Changer, Protéger et Miser ne la marquent pas ; NULL : une réponse sans aide), `forme` (la forme où l'Expédition l'avait posée, quand ce n'était pas celle de la base — `six`, `vrai-faux`, `devoilement`, `lettres`, `frise`, `detail` ; au Cabinet, la clé de son jeu — `pari`, `eclair`… —, sauf la première question du Pari répondue dans les temps et sans aide, dans une manche que « Changer » n'a pas touchée, nue : la seule pièce du Cabinet que la mesure lise ; NULL : telle que la base l'a écrite, un vrai ou faux né tel compris), `composee` (une question à composer de l'Expédition : les lettres qu'il avait posées, de A à Z, sans espace ni signe — « VICTORHUGO » ; une frise de l'Expédition, l'ordre qu'il avait donné, place par place, en rangs dans le temps — « 1032 » : à la première place l'événement le deuxième dans le temps, « 0123 » rangée juste ; à l'Éclair du Cabinet, une lettre par affirmation dans l'ordre montré — `V` vrai, `F` faux, `.` sans réponse, « VFV.F » —, NULL s'il n'a rien répondu ; au Quiz, la place de sa réponse à chaque question, parmi ses réponses mélangées — « 02.1 », `.` sans réponse —, NULL s'il n'a rien répondu ; au Détail, le cadrage atteint puis le titre choisi, par sa place parmi les quatre — « 2|1 », « 3|. » sans réponse ; à la Frise du Cabinet, ce qu'il a posé jusqu'à cette manche, en rangs dans le temps — « 0213 » —, NULL s'il n'a rien posé ; NULL ailleurs), `sujet` (le thème pointu de l'escale où une expédition l'avait tirée, du 18 octobre au 16 novembre 2026 : trouvée, elle tamponnait son passeport ; la colonne reste, plus rien ne la lit ni ne l'écrit ; NULL ailleurs).
- **Espace** : non.
- **Écrite par** : `CampagneStore` ; celles du Cabinet de curiosités, par sa porte (`PorteDeLaCampagne.ecrireDesReponses`), qui tient le rituel de toute réponse de campagne en une fonction — la réponse numérotée pour le journal, puis, si le lot a écrit la fin de la partie (la ligne de son geste), l'expérience créditée une fois, ses gardiens, ses paliers, le compagnon.
- **Lue par** : `CampagneStore` (le carnet, la difficulté mesurée, le modèle du savoir, les confettis). La mesure, le modèle du savoir, les écussons, la précision et L'Érudit n'en lisent que les réponses nues — ni joker ni autre forme (`reponseNue`, le journal des réponses) —, et une bonne réponse aidée, ou trouvée en vrai ou faux tiré d'une question à quatre choix, ne retrouve rien au carnet ; une erreur aidée y entre.
- **Effacée par** : la suppression du profil, avec ses parties.

### `campagne_tranches`

Les lectures du journal des réponses (`server/src/core/journalDesReponses.ts`),
gardées telles qu'elles sont parties : un réveil les relit au lieu de toute
l'histoire. Le 23 octobre 2026, la relecture de chaque démarrage parcourait
47 000 lignes au quota de Turso, sept fois par jour, et deux fois plus à
chaque doublement des réponses ; ses tranches en coûtent une chacune. Une
copie, que le serveur refait seul.

- **Colonnes clés** : `version` et `debut` (la clé : l'empreinte du texte de la lecture qui l'a écrite, `VERSION_DES_TRANCHES` — une lecture qui change de forme ne relit pas les tranches d'avant, qui s'effacent au démarrage —, et le `rowid` de `campagne_reponses` d'où elle part), `jusqua` (le plus grand qu'elle lit : la tranche suivante part de là), `lues` (deux mille : seule une tranche pleine s'écrit), `lignes` (le texte JSON même que rend `lectureDuJournal` — 412 Ko pour deux mille réponses, en production), `ecrite_le`.
- **Déclencheurs** : `campagne_tranches_reponse_effacee` et `campagne_tranches_reponse_changee` (une ligne de `campagne_reponses` effacée ou modifiée), `campagne_tranches_serie_effacee` (une ligne de `campagne_series` effacée) les effacent toutes, dans la même transaction : elles ne diraient plus ce que dit la base. Seule la fermeture d'un duel, que ses lignes citent, peut avancer sans elles (`annulerUnDuel`) : les duels qu'elles disent ouverts se relisent au réveil.
- **Espace** : non.
- **Écrite par** : `CampagneStore.garderLesTranches`, en fond, dès que le journal a lu deux mille réponses au-delà de la dernière tranche — par la base elle-même (`INSERT … SELECT`, `ecritureDUneTranche`) : le texte ne fait pas le voyage.
- **Lue par** : `CampagneStore.reprendreLesTranches`, à la première lecture du journal après un démarrage, quatre par aller-retour ; la base ne relit que ce qui suit la dernière, moins de deux mille réponses.
- **Effacée par** : ses déclencheurs ; au réveil qui la trouve, une tranche hors du chemin — illisible, après un trou, écrite pour un journal d'avant — et celles qui la suivent. La sauvegarde en garde la table, pas les lignes (`server/scripts/sauvegarde.ts`) : la restauration renumérote les `rowid` qu'elles citent.

**La table des gestes de l'Expédition dort en production, et ne se crée
plus** (le 16 novembre 2026). `expedition_gestes` gardait le journal des gestes
d'une expédition — `serie_id` et `rang` (la clé), `geste` (JSON), `fait_le` —,
d'où son état se repliait. L'Expédition effacée le 31 octobre 2026, puis son
code retiré le 16 novembre, plus rien ne la crée, ne l'écrit, ne la lit ni ne
l'efface : une base neuve ne l'a pas, la production la garde telle quelle (528
lignes ce jour-là, dix expéditions, dont une restée en route), sans migration.
Elle n'a pas de `profile_id` : les gestes d'un profil supprimé y restent, sans
lien vers lui — ses parties et leurs réponses, elles, s'effacent
(`apres-l-expedition.test.ts`). Les parties elles-mêmes vivent toujours dans
`campagne_series` (`mode = 'expedition'`) et leurs réponses dans
`campagne_reponses` : elles se lisent comme toute partie, rien ne s'en reprend.

### `campagne_signalements`

Les questions de la campagne signalées par les joueurs.

- **Colonnes clés** : `question_id` et `profile_id` (la clé), `serie_id`, `texte`, `cree_le`, `traite_le`, `issue` et `detail` (comme `jour_signalements`, sans `annulee`). Index `(profile_id, traite_le)`, pour le merci de l'accueil.
- **Espace** : non.
- **Écrite par** : `CampagneStore` (le signalement ; garder, corriger, reclasser ou retirer, au QG).
- **Lue par** : `CampagneStore` (la page des signalements du QG, son historique de trente jours, le merci sur l'accueil du joueur).
- **Effacée par** : la suppression du profil.

### `campagne_retraits`

Les questions de la base de la campagne retirées pour tous.

- **Colonnes clés** : `question_id` (la clé), `retiree_le`.
- **Espace** : non.
- **Écrite par** : `CampagneStore` (« Retirer » au QG ; une correction qui change la bonne réponse).
- **Lue par** : `CampagneStore`, au démarrage, puis tenue en mémoire : chaque tirage écarte ses questions.
- **Effacée par** : rien.

### `campagne_ajouts`

Les questions que la routine du matin a déposées : elles s'ajoutent à la base
livrée et se jouent sans déploiement — une fois la routine finie (sa commande
du jour remplie), ou dix minutes après son dernier dépôt
(`PUBLICATION_DES_AJOUTS_MS`) : la base ne se refait qu'une fois pour toute la
matinée. Au réveil, toutes celles qu'elle garde se jouent.

- **Colonnes clés** : `id`, `categorie`, `entree` (JSON), `ajoutee_le`.
- **Espace** : non.
- **Écrite par** : `CampagneStore.deposer` (`POST /api/campagne/base`).
- **Lue par** : `CampagneStore` (la base jouable ; le QG ; `/healthz`, le dernier apport).
- **Effacée par** : rien ; un retrait l'écarte.

### `campagne_corrections`

Les questions corrigées ou reclassées par l'administrateur.

- **Colonnes clés** : `question_id` (la question d'origine), `entree` (JSON : la version corrigée, ou reclassée — sa catégorie, son sous-thème, sa difficulté estimée —, sous le même identifiant), `corrigee_le`.
- **Espace** : non.
- **Écrite par** : `CampagneStore.corriger`, `CampagneStore.reclasser`.
- **Lue par** : `CampagneStore`, au démarrage.
- **Effacée par** : rien.

### `campagne_meta`

Les drapeaux de la campagne, et le secret du Cabinet de curiosités.

- **Colonnes clés** : `cle`, `valeur` — `relecture_des_series` (la `VERSION_DES_SERIES` déjà relue), `relecture_des_epreuves` (la `VERSION_DES_EPREUVES`), `relecture_des_parcours` (la `VERSION_DES_PARCOURS` : les pistes des parcours de thème données à qui les tenait déjà, `relireLesParcours`), `relecture_des_defis` (la `VERSION_DES_DEFIS` des défis du Cabinet déjà relue, au démarrage : `CabinetStore.relireLesDefis`), `premieres_traversees` (une clé d'avant : la luciole rendue une fois, au démarrage, à qui avait déjà mené une expédition au bout — ce rattrapage est parti avec le code de l'Expédition le 16 novembre 2026, la clé reste dans les bases qui l'ont vu passer et plus rien ne la lit), `secret_du_cabinet` (64 chiffres hexadécimaux, tirés au premier réveil qui l'apporte : la graine de la visite du jour d'un profil en dérive, au serveur seul — `HMAC-SHA256(secret, profileId)` ; faite du seul profil, la page l'aurait refaite et lu l'œuvre visée de chaque case. Chaque réveil en propose un neuf, que la base ne prend que si elle n'en a pas — `INSERT … ON CONFLICT DO NOTHING`, puis sa lecture, dans le premier lot de la campagne : deux serveurs pendant une mise en ligne, un redémarrage relisent le même, sans un aller-retour de plus. Jamais une variable d'environnement : un secret, que la sauvegarde emporte), `modele_du_savoir` (le dernier ajustement du modèle du savoir, `ModeleGarde` en texte — les identifiants des questions et des profils, leurs nombres en flottants en base64, `modeleEnTexte` — : un réveil le reprend tel quel s'il a moins de six heures, `MODELE_GARDE_MS`, sinon l'ajustement en repart ; de zéro, il tenait le dixième de cœur 28,5 s à chaque démarrage).
- **Espace** : non.
- **Écrite par** : `CampagneStore` — ses drapeaux ; le secret, une fois, à son réveil (`init`, `REVEIL_DU_CABINET`) ; le modèle du savoir, après chaque ajustement (`garderLeModele`).
- **Lue par** : `CampagneStore` ; le secret, à chaque réveil, que le Cabinet lit par sa porte (`secretDuCabinet`) ; le modèle du savoir, au premier ajustement d'un processus (`reprendreLeModele`).
- **Effacée par** : la suppression d'un profil efface le modèle du savoir gardé, qui disait sa force (`oublierProfil`) ; rien d'autre.

### `campagne_defis`

Le défi de chaque semaine : la même série pour tous, tirée au premier qui la
relève.

- **Colonnes clés** : `semaine` (le lundi, la clé), `questions` (JSON, figé), `tire_le`, `clos_le`, `vainqueurs` (JSON).
- **Espace** : non.
- **Écrite par** : `CampagneStore` (le tirage, la clôture de la semaine).
- **Lue par** : `CampagneStore`.
- **Effacée par** : rien.

### `sentier_acquis`

Les paliers des sentiers que chacun tenait de ses portraits d'avant les
sentiers, repris une fois.

- **Colonnes clés** : `profile_id` et `branche` (la clé), `paliers`, `retenu_le`.
- **Espace** : non.
- **Écrite par** : la reprise des portraits (`server/src/core/repriseDesPortraits.ts`), une fois, sous son drapeau.
- **Lue par** : `CampagneStore` (les sentiers).
- **Effacée par** : la suppression du profil.

### `sentier_melanges`

Les mélanges réglés au QG : un par palier réglé, pour les douze sentiers
ensemble. Un palier sans ligne tire celui du code (`PALIERS`).

- **Colonnes clés** : `palier` (la clé), `melange` (JSON : combien de questions de chaque marche), `regle_le`.
- **Espace** : non.
- **Écrite par** : `CampagneStore.reglerLeMelange` (`POST /api/admin/campagne/paliers/:n/melange`).
- **Lue par** : `CampagneStore`, au démarrage, puis gardée en mémoire. Un mélange que les règles du jour refusent se tait.
- **Effacée par** : le retour d'un palier à son mélange d'origine, qui efface sa ligne.

### `campagne_duels`

Les duels lancés : contre quelqu'un (classés), ou entre amis (d'avant).

- **Colonnes clés** : `code` (la clé), `auteur`, `questions`, `categories`, `sujet`, `cree_le` (indexé : le QG lit les duels par leur date de lancement), `ferme_le`, `clos_le`, `adversaire` (vide pour un défi entre amis), `cote_auteur` et `cote_adversaire` (les cotes qu'on voit, figées au lancement), `cote_cachee_auteur` et `cote_cachee_adversaire` (les cotes cachées, figées avec elles depuis la montée du 14 octobre 2026 — vides avant : la cachée bouge alors contre la seule cote figée), `vu_le` (le résultat vu par qui l'a lancé).
- **Espace** : non.
- **Écrite par** : `CampagneStore` (lancer, fermer, retenir le résultat vu ; l'administrateur qui annule un duel classé pas encore commencé, `annulerUnDuel`, qui pose `ferme_le` à l'instant).
- **Lue par** : `CampagneStore` (la page des duels, la cote relue du journal ; le QG, `suiviDesDuelsAuQg` : les duels classés lancés, ceux qui attendent leur adversaire).
- **Effacée par** : rien ; les parties d'un profil supprimé partent, et son duel ne compte plus.

### `campagne_envois`

À qui un duel a été envoyé.

- **Colonnes clés** : `code` et `profile_id` (la clé), `envoye_le`.
- **Espace** : non.
- **Écrite par** : `CampagneStore`.
- **Lue par** : `CampagneStore` (les défis reçus, les duels en attente du QG).
- **Effacée par** : la suppression du profil, d'un côté ou de l'autre.

### `campagne_envois_prevus`

Les envois prévus d'un duel, partis à la fin de la partie de qui l'a lancé.

- **Colonnes clés** : `code` et `profile_id` (la clé).
- **Espace** : non.
- **Écrite par** : `CampagneStore` (le lancement).
- **Lue par** : `CampagneStore`.
- **Effacée par** : l'envoi ; la suppression du profil.

### `campagne_amis_ajoutes`

Les amis qu'un profil a ajoutés.

- **Colonnes clés** : `profile_id` et `ami` (la clé), `ajoute_le`.
- **Espace** : non.
- **Écrite par** : `CampagneStore`.
- **Lue par** : `CampagneStore` (le cercle d'amis).
- **Effacée par** : la suppression du profil, d'un côté ou de l'autre.

### `campagne_amis_retires`

Les joueurs qu'un profil a retirés de ses amis : ils ne lui font plus rien
parvenir.

- **Colonnes clés** : `profile_id` et `ami` (la clé), `retire_le`.
- **Espace** : non.
- **Écrite par** : `CampagneStore`.
- **Lue par** : `CampagneStore`.
- **Effacée par** : un nouvel ajout du même ami ; la suppression du profil, d'un côté ou de l'autre.

**Le Cabinet de curiosités** (`server/src/core/cabinet/`) — par profil, sans
espace. Une partie — une épreuve de la traversée, ou une partie du musée
d'avant — est une série de la campagne (`campagne_series`, `mode =
'cabinet'`) : son départ figé dans sa colonne `cabinet`, ses pièces jugées dans
`questions`, leurs réponses dans `campagne_reponses`. Ses six tables à lui
gardent ce que la campagne n'a pas, borné par profil — aucune lecture qui
grandisse avec l'histoire : les gestes d'une partie (`cabinet_gestes`) et la
ligne du profil (`cabinet_profils`), que la traversée partage avec le musée ;
la traversée et ses gestes (`cabinet_traversees`,
`cabinet_traversee_gestes`), ce que la page joue depuis le soir du 31 octobre
2026 ; et ce qui n'est plus qu'au musée, hors de la page depuis ce soir-là et
encore servi — ses œuvres (`cabinet_oeuvres`), le record de sa tour
(`cabinet_records`), et, dans la ligne du profil, la poussière, la série et
les visites ([ce que le musée laisse](../produit/le-cabinet.md#ce-que-le-musée-laisse)).
Elles naissent au réveil de la campagne, dans son
premier lot (`REVEIL_DU_CABINET`, `server/src/core/cabinet/tables.ts`) : le
Cabinet n'a pas d'`init` à lui, et un réveil n'attend pas un aller-retour de
plus. Son magasin (`CabinetStore`, `server/src/core/cabinet/magasin.ts`) les
lit en un lot froid par profil et par réveil (`lecturesDuMusee`, `tables.ts`),
et les écrit dans des lots gardés (`server/src/core/cabinet/ecriture.ts`) : un
départ par sa ligne de `cabinet_profils`, un geste par son rang — chaque autre
instruction du lot n'agit que si ce geste-là est en base. Construit en
préproduction, ouvert en production depuis le 31 octobre 2026
(`CABINET_EN_PRODUCTION`).

### `cabinet_gestes`

Les gestes d'une partie du Cabinet, dans l'ordre : ouvrir une manche, la
pause de « Quitter ? », Éclairer, Changer, un essai, reculer, un indice, un
nom, garder, parier, le mot, répondre, quitter — et la clôture du lendemain,
écrite par le serveur seul. L'état d'une manche — son chrono, ses essais, ses
indices — ne s'écrit nulle part : il se replie du départ et de ces gestes
(`pliDeLaPartie`, `shared/cabinet/partie.ts`), et une manche reprend après un
redémarrage où elle en était.

- **Colonnes clés** : `serie_id` et `rang` (la clé : un geste dit le rang qu'il croit suivre, un second au même rang — un double toucher, l'autre serveur d'une mise en ligne — n'entre pas), `geste` (JSON `GesteDuCabinet`, tel que relu par `lireUnGeste`), `fait_le` (l'heure du serveur à l'arrivée de la requête, prise avant le verrou du profil ; l'ouverture de la première manche, écrite par le départ, à l'heure où son lot part, le plan tiré — le zéro de son chrono), `uid` (tiré par le serveur pour le lot qui l'écrit : chaque autre instruction du lot n'agit que si ce geste-là est en base).
- **Espace** : non ; pas de `profile_id`.
- **Écrite par** : `CabinetStore`, un geste par requête, en tête du lot qui le juge (`lotDuGeste`, `INSERT … ON CONFLICT DO NOTHING`) — l'ouverture de la première manche dans le lot du départ (`lotDuDepart`) ; la clôture d'une partie de la veille, à la page du lendemain.
- **Lue par** : `CabinetStore` — la partie en cours dans le lot froid du profil, une partie qu'on lui nomme par sa clé (`lecturesDeLaPartie`) ; les gestes de chaque autre instruction de leur lot, par sa clé (`gesteEcrit`).
- **Effacée par** : la suppression du profil (`CabinetStore.oublierProfil`, `lotDeLOubli`), par la sous-requête de ses parties (`serie_id IN (SELECT id FROM campagne_series WHERE profile_id = ?)`), avant que la campagne efface les séries — sans `profile_id`, la relecture des tables d'un profil supprimé (`profils-admin.test.ts`) ne la voit pas. Sous le verrou du profil, pour les trois tables du Cabinet : un départ ou un geste déjà en route finit d'abord, et ce qu'il a écrit s'efface avec le reste.

### `cabinet_profils`

Le Cabinet d'un profil, une ligne : ce qui se résume de ses parties, tenu à
jour dans les lots qui le changent — jamais la somme relue à chaque page (le
quota de Turso, le 22 octobre 2026).

- **Colonnes clés** : `profile_id` (la clé), `poussiere` (la poussière d'or gagnée, la somme des bilans de ses parties : le solde en retire ce que ses œuvres ont coûté), `serie`, `serie_jour` et `serie_record` (ses jours de visite ou de chasse d'affilée — un jour compte à la première manche répondue d'une partie, au jour de son départ —, le dernier compté, la plus longue), `visites` (JSON : les visites figées de ses trois derniers jours, échange compris), `partie` (celle en cours, NULL sinon : une partie à la fois), `cree_le`, `maj_le`. Pas de version de ces reflets, ni de relecture au démarrage : les gardiens dus se réconcilient à la lecture froide de chaque musée.
- **Espace** : non.
- **Écrite par** : `CabinetStore` — au départ d'une partie, son instruction gardée (`partie IS NULL`, les chasses et la case de la visite recomptées par la base, la case d'une visite déjà figée à son jeu figé : échangée par l'autre serveur d'une mise en ligne, elle ne part pas au jeu d'avant) ; au geste qui tranche la première manche répondue d'une visite ou d'une chasse, sous ce seul geste, la série au jour du départ (`lotDuGeste`, `jourCompte` — au départ jusqu'au 26 octobre 2026 : une partie quittée d'emblée la tenait), seulement pour un jour plus récent que le dernier compté (`serie_jour`) : un jour déjà compté ne réécrit rien ; à sa fin, sous le seul geste qui la finit, la poussière de son bilan, et `partie` remise à NULL si la ligne la nomme encore ; une partie que la ligne dit en cours et que le serveur ne relit pas — un départ d'une version qu'il ne connaît pas, des gestes troués —, `partie` rendue à NULL et dite au journal du serveur (`rendreLaPartieIllisible`), pour que le profil ne reste pas bloqué derrière elle ; à l'échange d'un jeu de la visite (`lotDeLEchange`), la visite du jour figée si elle ne l'était pas — la ligne naît au besoin —, puis la case à son jeu neuf et `echange` posé, sous la base même : la visite du jour pas encore échangée, la case à son jeu d'avant, aucune partie commencée sur elle aujourd'hui ; à la première dépense du jour — un achat, une dorure, dans leur aller-retour, sous la ligne d'œuvre qu'elle vient d'écrire (`depenseEcrite` : refusée, elle ne fige rien) —, et sous le seul geste qui finit une partie d'un jour d'avant — la page du matin qui la clôt, un geste joué par-delà minuit —, la visite du jour figée si elle ne l'était pas, rien d'écrit sinon (`instructionQuiFigeLaVisite`, depuis le 26 octobre 2026) : l'œuvre qui entre n'était pas à lui à minuit, et la case du prochain gardien, qui se lit à minuit, aurait pu changer.
- **Lue par** : `CabinetStore`, une fois par réveil et par profil, dans son lot froid ; la partie en cours par sa clé, dans la garde du lot qui la crée ; dans l'instruction d'un achat ou d'une dorure, sa poussière (le solde) et `partie` (rien ne se dépense pendant qu'une partie attend), par la clé ; dans le lot d'un échange et la garde d'un départ en visite, sa visite du jour (le jour, l'échange pris, le jeu de la case) ; dans l'instruction qui la fige ailleurs, son jour seul, par la clé.
- **Effacée par** : la suppression du profil (`CabinetStore.oublierProfil`).

### `cabinet_traversees`

Les traversées d'un profil — trois actes, trois gardiens, une partie d'une vingtaine de minutes qui se reprend où on l'a laissée : leur départ figé, et leur fin. Une seule en route par profil.

- **Colonnes clés** : `id` (la clé), `profile_id`, `depart` (JSON versionné, `DepartDeLaTraversee` : la carte des trois actes — chemins, jeux, thèmes, gardiens —, tirée une fois au départ ; ses trois cartes se choisissent ensuite, d'un geste), `commencee_le`, `finie_le` (NULL tant qu'elle est en route), `issue` (`gagnee`, `perdue` ou `abandonnee` ; NULL sur une traversée finie : rendue au QG, ni gagnée ni perdue), `legendaire` (celui qu'il a choisi au bout), `resume` (depuis le 4 novembre 2026, JSON versionné, `ResumeDeLaTraversee`, `shared/cabinet/resume.ts` : ce que son pli dit d'elle — l'acte atteint, ses gardiens et ceux vaincus, ses cartes, son or, ses cœurs, chaque épreuve conclue, son jeu, ses étoiles, ce qui y a servi, le temps de ses manches, ses cœurs perdus — pour la page du Cabinet au QG ; et depuis sa version 2, le même jour, son compte (`compte` : ses épreuves menées au bout jeu par jeu, ses épreuves parfaites, l'or gagné), que lisent les pistes du Cabinet ; un reflet, que le pli refait — une traversée finie sous une autre version se résume de nouveau au démarrage qui relit les défis). Index `(profile_id, commencee_le)` : la dernière d'un profil, jamais un parcours de la table ; et `finie_le` (`cabinet_traversees_finie`) : celles en route (`IS NULL`) et celles finies d'une période, pour le QG.
- **Espace** : non.
- **Écrite par** : `CabinetStore` — au départ (`lotDeLaTraverseeQuiCommence`), seulement si le profil n'en a aucune en route, recompté par l'instruction même ; à sa fin, sous le seul geste qui la décide (`lotDuGesteDeTraversee` : la dernière manche d'un dernier cœur, « abandonner », le légendaire choisi), son résumé avec ; « Rendre une traversée bloquée » au QG (`lotDeLaTraverseeRendue` : sa fin et son résumé sous le geste `rendre` qu'il écrit, la traversée encore en route) ; le résumé d'une traversée finie avant la colonne, ou sous une autre version du résumé, écrit une fois par la première page du QG qui la lit (`ecritureDuResume`). La colonne naît dans le premier lot du réveil quand elle manque (`colonnesDeSesTables`, `pragma_table_info`).
- **Lue par** : `CabinetStore`, à la première page de la traversée d'un réveil, la dernière du profil avec ses gestes (`lecturesDeLaTraversee`), par l'index ; au démarrage qui relit les défis, toutes, une fois par version (`relireLesDefis`, `relecture_des_defis`) ; et `CampagneStore.statsDe`, par la porte de la campagne (`CabinetStore.statsEnPlus`, `lectureDesComptesDuCabinet`) — à chaque fin de partie de la campagne, à chaque page du profil et à chaque fin de traversée (`accorderLesPaliers`) : ses traversées finies, une ligne chacune par l'index du profil — leur issue, et du résumé le seul compte qu'en lisent les pistes du Cabinet et ses gardiens vaincus (`json_extract`), là seulement où le Cabinet s'ouvre ; la page du Cabinet au QG (`server/src/cabinetDuQg.ts`), par l'index de sa fin, sans les gestes : les traversées finies avant minuit une fois par jour, leur ligne et leur résumé ; à chaque page, celles finies depuis minuit et celles en route — dont les gestes ne se relisent que si leur dernier rang a bougé ; et la fiche d'un joueur, sa traversée en route, par l'index du profil.
- **Effacée par** : la suppression du profil (`CabinetStore.oublierProfil`).

### `cabinet_traversee_gestes`

Les gestes d'une traversée, dans l'ordre, comme ceux d'une partie : son pli les relit (`etatDeLaTraversee`, `shared/cabinet/traversee.ts`) — l'or, les cœurs, les cartes et leur niveau, les gardiens vaincus ne s'écrivent nulle part ailleurs.

- **Colonnes clés** : `traversee_id` et `rang` (la clé), `geste` (JSON : `cartes`, `aller`, `ameliorer`, `acheter`, `legendaire`, `abandonner` — ce que la page envoie ; parti en pleine épreuve, l'abandon s'écrit nu, après la conclusion de l'épreuve quittée —, et ce que le serveur écrit seul : `epreuve`, la partie qu'une étape commence, `conclure`, les étoiles de sa partie finie — et depuis le 4 novembre 2026 le temps de jeu de chaque manche et son « Quitter ? », `durees`, `quittee` —, `rendre`, la traversée rendue au QG), `fait_le`, `uid` (tiré pour le lot : chaque autre instruction ne vaut que sous ce geste-là).
- **Espace** : non (pas de `profile_id`, comme `cabinet_gestes` : la suppression d'un profil les efface par ses traversées).
- **Écrite par** : `CabinetStore`, chaque geste en première instruction de son lot (`ON CONFLICT DO NOTHING`, seulement sur une traversée en route) ; l'entrée dans une épreuve (`lotDeLEpreuve`) l'écrit seulement si le profil n'a aucune autre partie en cours, puis la partie sous lui.
- **Lue par** : `CabinetStore`, avec la traversée, par la clé.
- **Effacée par** : la suppression du profil (`CabinetStore.oublierProfil`).

### `cabinet_records`

Le record de la tour d'un profil, une ligne : sa plus haute montée — l'étage atteint, ses étoiles pour départager — et la partie qui l'a établi. Une montée se relit de ses parties du jour (`monteeDesParties`, `shared/cabinet/montee.ts`), qui ne disent rien des jours d'avant : seul le record survit au jour.

- **Colonnes clés** : `profile_id` (la clé), `etage` (le dernier étage joué jusqu'au bout, neuf au sommet), `etoiles`, `serie_id` (la partie qui l'a battu), `bat_le`.
- **Espace** : non.
- **Écrite par** : `CabinetStore`, sous le seul geste qui finit une partie de la tour, quand la montée qu'elle laisse bat le record que la mémoire connaît (`lotDuGeste`) : la base ne garde que le plus haut — un étage de plus, ou autant d'étages et plus d'étoiles —, même si l'autre serveur d'une mise en ligne en a écrit un meilleur entre-temps. Il ne redescend jamais.
- **Lue par** : `CabinetStore`, dans son lot froid, par la clé.
- **Effacée par** : la suppression du profil (`CabinetStore.oublierProfil`).

### `cabinet_oeuvres`

Les œuvres d'un profil : une ligne par œuvre entrée — 84 au plus —, jamais
retirée hors de la suppression du profil. Ce qu'elle a coûté s'écrit avec
elle, au prix du jour : un achat garde le prix payé. Les quatre œuvres de
départ sont à tous sans ligne ; la leur ne s'écrit que pour un cartel ou un
cadre doré.

- **Colonnes clés** : `profile_id` et `oeuvre` (la clé), `origine` (`partie`, `achat` ou `depart` ; rien ne se rapporte de l'Expédition — la décision du propriétaire du 25 octobre 2026, chacun commence à zéro : la `CHECK` s'est resserrée sans rien migrer, la table n'ayant servi que sur des bases jetables), `gagnee_le`, `saison` (la fête du jour de Paris où a commencé la partie qui l'a fait entrer, au calendrier du Cabinet — même close à la page du lendemain, comme sa case et sa poussière ; NULL sinon), `serie_id` (la partie dont son cartel garde une manche), `prix` (la poussière payée pour l'acheter), `doree_le`, `dorure` (`partie` ou `poussiere`), `prix_dorure`, `serie_doree`. Aucune `CHECK` sur le solde : un achat le vérifie dans son instruction même, et son refus se dit en mots.
- **Espace** : non.
- **Écrite par** : `CabinetStore`, dans le lot du geste qui finit la partie — une œuvre gagnée, son cartel, un cadre doré en jouant (`ON CONFLICT … COALESCE` : un cartel ou une dorure écrits ne se réécrivent pas) ; l'achat (`instructionDeLAchat` : la ligne `origine = 'achat'` et son prix, seulement si le solde relu dans l'instruction la paie et qu'aucune partie n'attend, `ON CONFLICT DO NOTHING` — rejoué, il ne paie rien) ; la dorure à la poussière (`instructionDeLaDorure` : `doree_le`, `dorure = 'poussiere'`, `prix_dorure`, sous le même solde, sans partie qui attende, et un cadre pas encore doré ; une œuvre de départ sans ligne en prend une, `origine = 'depart'`).
- **Lue par** : `CabinetStore`, dans son lot froid (le musée, le solde) ; dans l'instruction d'un achat ou d'une dorure, le solde — la somme des prix payés, par la clé du profil ; dans l'instruction qui fige la visite après une dépense, la ligne qu'elle vient d'écrire, à son heure, par la clé de l'œuvre (`depenseEcrite`) . `CampagneStore.statsDe` les lisait aussi, du 26 octobre au 1er novembre 2026, pour les salles complètes de L'Explorateur, qui compte depuis les traversées gagnées (`cabinet_traversees`).
- **Effacée par** : la suppression du profil (`CabinetStore.oublierProfil`).

**Le Grand Prix** — un jour d'événement, programmé au QG : on court dix obstacles contre le fantôme d'un joueur, ses vraies réponses rejouées (`server/src/core/grandPrix.ts`, `shared/grandPrix.ts`).

### `grand_prix`

Un Grand Prix : un fantôme, un jour, et ce que le QG en a dit.

- **Colonnes clés** : `id` (la clé), `fantome` (le profil dont le fantôme court), `jour` (indexé ; un seul Grand Prix par jour), `titre`, `ruban` (la couleur du flot, `RUBANS`), `mot` (pour la personne fêtée seule), `prix` et `prix_fete` (un avatar de `PRIX_DES_GRANDS_PRIX`, ou rien), `apparence` (l'avatar du fantôme figé le jour venu : un flot garde le visage de son jour), `terrain` (le JSON de ses thèmes, trois au plus, avec leurs comptes du jour où le QG les a choisis — `ThemeDuTerrain` : clé, nom, réponses, part de bonnes), `cree_le`, `modifie_le`, `retire_le`.
- **Espace** : non.
- **Écrite par** : `GrandPrixStore.programmer` (le QG ; reprogrammé tant que son jour n'est pas venu), `retirer` (avant son jour seulement : `retire_le`), `ouvrirLeJour` (`apparence`, une fois).
- **Lue par** : `GrandPrixStore`, tout entière au démarrage, puis de mémoire.
- **Effacée par** : rien : un Grand Prix couru reste, avec ses flots.

### `grand_prix_questions`

Le vivier du fantôme, figé à la programmation : chaque question de son terrain telle qu'il l'a lue en campagne, et sa réponse — rien ne se relit à la campagne le jour de la course. Le quiz du jour n'y entre plus (le 19 novembre 2026) : on n'en garde que ses temps, pour son rythme.

- **Colonnes clés** : `grand_prix_id` et `rang` (la clé), `source` (`campagne` ; `jour` reste lisible), `question` (le JSON de la question, sa bonne réponse comprise — elle ne part au téléphone qu'à la révélation —, avec `theme`, le thème du terrain d'où elle vient, et `reserveId`, la question de la réserve, pour reconnaître celles qu'un coureur a déjà jouées), `choix`, `juste`, `ms` (le temps qu'il a mis), `mesure` (`rythme` : un temps tiré de ses temps du quiz du jour au même verdict, la campagne n'en gardant pas ; `reelle` reste lisible).
- **Espace** : non.
- **Écrite par** : `GrandPrixStore.programmer`, d'un lot (600 questions au plus, à parts égales entre les thèmes), réécrite à chaque reprogrammation.
- **Lue par** : `GrandPrixStore` (le parcours d'une course, chaque révélation).
- **Effacée par** : la reprogrammation d'un Grand Prix pas encore couru, qui la réécrit.

### `grand_prix_courses`

Une course : ses dix obstacles, où elle en est, et ce qu'elle a valu.

- **Colonnes clés** : `id` (la clé), `grand_prix_id` et `profile_id` (indexés ensemble ; `profile_id` et `battu` aussi, pour le carnet), `obstacles` (le JSON des rangs du vivier), `position`, `servie_le` (quand l'obstacle en cours s'est montré : son chrono part de là, à l'horloge du serveur), `commencee_le`, `finie_le`, `points`, `temps_ms`, `battu` (1 s'il a battu le fantôme), `essai` (l'essai de l'administrateur au QG : hors classement, sans flot), `abandonnee`.
- **Espace** : non.
- **Écrite par** : `GrandPrixStore` (`depart`, `suivante`, chaque saut, l'expiration d'un obstacle laissé au temps relevée à la lecture suivante, `abandon`).
- **Lue par** : `GrandPrixStore` (la course, le classement du jour, le bilan du fantôme, le carnet).
- **Effacée par** : la suppression du profil (`GrandPrixStore.oublierProfil`).

### `grand_prix_reponses`

Ses sauts, un par obstacle : le journal d'où la course se relit.

- **Colonnes clés** : `course_id` et `position` (la clé : une réponse renvoyée ne s'écrit pas deux fois), `rang`, `choix` (NULL : un refus, l'obstacle laissé au temps), `juste`, `ms`, `repondue_le`.
- **Espace** : non.
- **Écrite par** : `GrandPrixStore` (un saut ; un refus, à l'expiration).
- **Lue par** : `GrandPrixStore` (la course en route, sa grille à l'arrivée).
- **Effacée par** : la suppression du profil (`GrandPrixStore.oublierProfil`), avec ses courses.

**L'Invasion** — une saison programmée au QG, où tout le serveur repousse ensemble une invasion sur une carte du monde (`server/src/core/invasion.ts`, `shared/invasion.ts`). Ses assauts et ses charges sont des parties de la campagne (`campagne_series`, `mode = 'invasion'`, leurs colonnes `saison`, `territoire` et `breche` ; une charge à `palier = 0`), et la carte se refait de leurs réponses dans le journal en mémoire : rien ne se compte à côté.

### `invasion_saisons`

Une saison : ses dates, l'emprise de ses anneaux, et sa plaque une fois close.

- **Colonnes clés** : `id` (la clé), `jour` et `jours` (le premier jour de Paris et la durée, comme le QG les a écrits), `debut` et `fin` (les minuits de Paris qui l'ouvrent et la ferment), `emprise` (le JSON de l'emprise réglée par anneau, celle d'office ailleurs), `cree_le`, `modifie_le`, `retire_le`, `plaque` (le JSON de ce que dit la saison close — `PlaqueDeLaSaison` : combien de territoires libérés, le vaisseau tombé ou non, le dernier libéré, celui du front qui a le moins tenu —, écrit une fois, à la première demande après sa fin).
- **Espace** : non.
- **Écrite par** : `InvasionStore.programmer` (le QG ; avant son début tout se règle, pendant seule l'emprise d'un anneau que le front n'a pas atteint), `retirer` (avant son début seulement : `retire_le`), la clôture (`plaque`, une fois).
- **Lue par** : `InvasionStore`, tout entière au démarrage, puis de mémoire.
- **Effacée par** : rien : une saison close garde sa plaque.

### `invasion_voix`

Les voix pour la bataille d'un jour (le 13 décembre 2026) : la veille, chaque profil qui a commencé un assaut dans la saison pose la sienne sur un sujet du catalogue — proposer, c'est poser la première voix sur un sujet ; rallier, la poser sur un sujet déjà proposé.

- **Colonnes clés** : `saison`, `jour` (le jour de Paris de la bataille visée, pas celui du vote) et `profile_id` (la clé : une voix par profil et par jour), `sujet`, `pose_le` — l'instant où elle s'est posée sur ce sujet : déplacée, elle prend l'instant du déplacement ; posée de nouveau sur le même, elle garde le sien. C'est lui qui départage deux sujets à égalité, et qui fait le Général du jour.
- **Espace** : non.
- **Écrite par** : `InvasionStore.voter` (`POST /api/campagne/invasion/voix`), jusqu'au minuit qui ouvre le jour visé — calculé au serveur, à son horloge, relu sous le verrou des batailles juste avant d'écrire : une voix à la fois, jamais pendant un figeage, et rien passé minuit.
- **Lue par** : `InvasionStore`, tout entière au démarrage — une ligne par votant et par jour —, puis de mémoire.
- **Effacée par** : la suppression du profil (`InvasionStore.oublierProfil`) : ses voix partent avec lui ; une bataille déjà figée n'en bouge pas.

### `invasion_batailles`

Les batailles du jour, figées (le 13 décembre 2026) : à la première lecture après le minuit qui ouvre leur jour, d'après les voix de la veille ; celle du premier jour, l'ouverture, à la programmation de la saison. Leur lieu n'y est pas — le pli le fixe à minuit, sur l'ennemi le plus fort du front —, sauf celui que le QG a choisi pour l'ouverture.

- **Colonnes clés** : `saison` et `jour` (la clé : une bataille par jour), `sujet`, `general` (le profil de la plus ancienne voix encore posée sur le sujet gagnant ; NULL pour l'ouverture, ou vidé à la suppression de son profil), `voix`, `objectif` (le JSON de l'objectif par tête de chaque anneau, celui du jour où elle s'est figée — `OBJECTIF_PAR_TETE`), `bonus` (`BATAILLE`, de même), `territoire` (l'ouverture seulement : un voisin de la France ; NULL sinon), `fige_le`.
- **Espace** : non.
- **Écrite par** : `InvasionStore.figerLesBatailles`, une fois — votée, ou tirée au sort un jour sans voix (`sujetTireAuSort` : `general` NULL, `voix` 0, reconnue sans colonne par `estTireeAuSort`) — (`ON CONFLICT DO NOTHING`, relue dans le même lot : deux lectures de front n'en écrivent qu'une, et gardent la même) ; `InvasionStore.programmer` pour l'ouverture, réécrite avec la saison tant qu'elle n'a pas commencé.
- **Lue par** : `InvasionStore`, tout entière au démarrage, puis de mémoire ; le pli (`etatDeLaSaison`) en tire le lieu, la jauge et l'issue de chacune.
- **Effacée par** : la reprogrammation d'une saison pas encore commencée (son ouverture se réécrit) ; rien d'autre : un réglage de constantes ne rejoue pas une bataille passée ; un profil supprimé y vide `general`, son thème et son compte de voix restent — et ses assauts, gardés sans son nom (`invasion_partis`), en gardent la jauge et l'issue.

### `invasion_partis`

Les assauts et les charges d'un profil supprimé (le 17 décembre 2026), gardés pour que la carte ne recule pas : partis avec sa campagne, ils faisaient rejouer la saison sans eux — un territoire qu'il avait achevé redevenait envahi, et les coups portés au-delà par les autres, sur un front qui n'existait plus, ne comptaient plus. Sans son identifiant.

- **Colonnes clés** : `saison` et `assaut` (la clé : l'identifiant de la partie, que le pli range comme avant), `qui` (un nom tiré au hasard à la suppression, `parti:…` — `PREFIXE_D_UN_PARTI` —, le même pour tous ses assauts : une escouade, un tir groupé et l'objectif d'une bataille comptent des résistants différents), `donnees` (le JSON de l'assaut tel que le pli le lit : territoire, front, début, réponses — leur instant, juste ou non, leur marche —, brèche, fin, charge), `parti_le`.
- **Espace** : non.
- **Écrite par** : `InvasionStore.oublierProfil`, à la suppression d'un profil, avant que la campagne n'efface ses parties (`supprimerProfil`, `server.ts`) — `ON CONFLICT DO NOTHING` : une suppression rejouée ne garde rien deux fois.
- **Lue par** : `InvasionStore`, tout entière au démarrage, puis de mémoire : le pli les relit avec le journal (`assautsDuPli` — un assaut que le journal tient encore passe par lui). Ses coups se disent « Un résistant » ; comme un masqué, il ne prend la place de personne aux héros ni au tableau d'honneur, et le butin ne se range pas chez lui.
- **Effacée par** : rien.

**La table des appels du Général est retirée au réveil** (le 13 décembre 2026). `invasion_appels` gardait les appels des Généraux — `saison`, `jour` et `territoire` (la clé), `general` (le profil qui l'avait posé), `pose_le`. L'appel parti avant la première saison, elle était vide en production ; elle ne dort pas comme les gestes de l'Expédition (`expedition_gestes`), qui n'ont pas de profil : celle-ci en portait un, et en préproduction, où les saisons s'essaient, elle aurait gardé l'identifiant d'un profil supprimé ensuite. Le premier lot du réveil de l'Invasion la retire (`DROP TABLE IF EXISTS`), comme le démarrage retire un index dont on ne veut plus — pas un aller-retour de plus.

### `invasion_arrivees`

L'arrivée des Amnésiens — l'animation qui présente l'Invasion — vue par un profil, saison par saison : l'accueil la joue une fois, à sa première ouverture pendant la saison ouverte, et plus jamais d'elle-même, sur aucun de ses appareils. Une saison qui revient la rejoue.

- **Colonnes clés** : `saison` et `profile_id` (la clé), `vue_le`.
- **Espace** : non.
- **Écrite par** : `InvasionStore.voirLArrivee` (`POST /api/campagne/invasion/arrivee`), dès que l'animation commence, dans la saison ouverte seulement, une fois (`ON CONFLICT DO NOTHING`).
- **Lue par** : `InvasionStore`, tout entière au démarrage — une ligne par joueur et par saison —, puis de mémoire (`InvasionEnVue.arriveeVue`).
- **Effacée par** : la suppression du profil (`InvasionStore.oublierProfil`).

### `invasion_tutoriels`

Le tutoriel en six images vu (ou passé) par un profil, saison par saison : il ne se rouvre plus de lui-même sur aucun de ses appareils, et l'annonce de l'accueil s'efface. Une saison qui revient se raconte de nouveau.

- **Colonnes clés** : `saison` et `profile_id` (la clé), `vu_le`.
- **Espace** : non.
- **Écrite par** : `InvasionStore.voirLeTutoriel` (`POST /api/campagne/invasion/tutoriel`), dans les jours de la saison seulement, une fois (`ON CONFLICT DO NOTHING`).
- **Lue par** : `InvasionStore`, tout entière au démarrage — une ligne par joueur et par saison —, puis de mémoire.
- **Effacée par** : la suppression du profil (`InvasionStore.oublierProfil`).

**Le QG** — ce que l'administrateur a fait, et la santé du serveur.

### `qg_gestes`

Le journal des gestes de l'administrateur : une ligne par geste qui a changé
quelque chose, jamais modifiée.

- **Colonnes clés** : `id`, `quand` (indexée), `qui` (l'espace de l'administrateur), `sorte`, `route`, `resume` (la phrase), `cible` (indexée avec `quand` : le profil, l'espace ou la question visés).
- **Espace** : non (`qui` le nomme).
- **Écrite par** : `JournalDesGestes` (`server/src/core/journalDesGestes.ts`), après la réponse de chaque route d'administration qui écrit.
- **Lue par** : `JournalDesGestes` (la page « Journal et repères », la fiche d'un joueur) ; les repères des courbes du QG, les gestes qui en posent un, par leur route et l'index de leur date (`desRoutes`, `EffetsDuQg` : ceux d'avant aujourd'hui une fois par jour).
- **Effacée par** : rien — il garde même le nom d'un profil supprimé.

### `qg_sante`

Le relevé de la santé du serveur, heure par heure et par démarrage.

- **Colonnes clés** : `heure` et `demarrage` (la clé), `releve` (JSON : appels et temps des routes, allers-retours vers la base, charge, erreurs par source et, depuis le 17 octobre 2026, en détail — douze au plus par heure : sorte, code, message nettoyé, pile ramenée aux fichiers du dépôt —, invités ; depuis le 4 novembre 2026, chaque route sous son modèle — appels, médiane, 95ᵉ centile, pire, temps cumulé, refus et erreurs, `parRoute` — et les douze tranches de cinq minutes de l'heure, `tranches` ; et ce que les téléphones des joueurs ont mesuré, page par page — vues, 75ᵉ centiles de l'affichage, de la réponse au doigt et des sauts, erreurs du client —, les appareils et l'application installée, `telephones`, sans un nom ni une adresse ; et le temps réel — chaque message des clients sous son nom, comme une route, jusqu'à son accusé, ses refus et ses pannes, les « trop tard », les liaisons ouvertes, les chronomètres sonnés et en retard, `tempsReel`, jamais ce qu'un message porte), `maj_le` (l'instant de l'écriture : la semaine gardée ne relit que les lignes récrites depuis sa lecture d'avant).
- **Espace** : non.
- **Écrite par** : `SanteDuServeur` (`server/src/core/santeDuServeur.ts`), toutes les dix minutes (`RELEVE_MS`).
- **Lue par** : `SanteDuServeur`, qui en garde la semaine en mémoire — lue une fois, six heures par six, puis seulement les lignes récrites — : les pages « Le serveur » et « La base et le miroir » du QG (une heure, un jour ou sept jours), les versions que les règles des alertes jugent une fois l'heure, le quota des alertes.
- **Effacée par** : le relevé, au plus une fois l'heure : ce qui a plus de huit jours (`SANTE_GARDEE_MS`).

### `qg_demarrages`

Chaque démarrage du serveur, et son extinction propre.

- **Colonnes clés** : `id`, `demarre_le` (indexée), `pret_en_ms`, `version`, `env`, `vu_le` (le dernier signe de vie, indexé), `arrete_le` (l'extinction propre ; vide : arrêt net, ou toujours debout).
- **Espace** : non.
- **Écrite par** : `SanteDuServeur` — une fois le port ouvert, puis à chaque relevé, et à l'arrêt.
- **Lue par** : `SanteDuServeur` (la raison de chaque démarrage : réveil, mise en ligne, relance, redémarrage après un arrêt net ; l'alerte d'arrêt net ; les mises en ligne et les arrêts nets posés en repères sur les courbes du QG, au plus toutes les dix minutes — `demarragesDesReperes`).
- **Effacée par** : le relevé : ce qui n'a plus donné signe de vie depuis huit jours.

### `qg_erreurs`

Le tri des erreurs serveur (`/admin#erreurs`) : ce que l'administrateur a dit de chacune — une ligne par erreur triée, les mêmes fondues (`cleDeLErreur`) ; sans ligne, elle est à regarder.

- **Colonnes clés** : `cle` (la clé : sa source, sa sorte, son message sans ses nombres), `etat` (`reglee` ou `ignoree`), `note` (le mot qui l'accompagne, 80 caractères au plus), `depuis`, `versions` (JSON : les versions qui l'avaient vue tomber quand on l'a réglée — y retomber n'est pas revenir).
- **Espace** : non — le serveur est le même pour tous.
- **Écrite par** : `SanteDuServeur` (`trier`), à chaque geste de la page des erreurs.
- **Lue par** : `SanteDuServeur`, une fois au démarrage, puis tenue en mémoire : la page des erreurs, et l'alerte de la vue d'ensemble, qui ne compte que celles à regarder.
- **Effacée par** : « Remettre à regarder » efface sa ligne. Elle survit aux huit jours du relevé : une erreur ignorée qui retombe dans un mois le reste.

### `qg_reglages`

Les réglages des alertes du QG (`/admin#alertes`) : une ligne par règle réglée — son seuil, son téléphone —, et celle du point du matin — son heure, sa notification —, ce qui vaut d'office n'y est pas. Un réglage d'exploitation, jamais un barème du jeu.

- **Colonnes clés** : `cle` (la clé : celle de la règle, `CLES_DES_REGLES`, ou `point-du-matin`, `CLE_DU_POINT`), `valeur` (JSON : `{ seuil?, telephone? }` ; pour le point, `{ actif?, minutes? }`), `maj_le`.
- **Espace** : non — le serveur est le même pour tous.
- **Écrite par** : `ReglesDuQg.regler` et `reglerLePoint` (`server/src/core/regles.ts`), à chaque réglage ; revenu au défaut, la ligne s'efface.
- **Lue par** : `ReglesDuQg`, une fois au démarrage, puis tenue en mémoire : chaque règle s'y juge, la santé du serveur y prend ses seuils (Turso lent, la mémoire, le quota), « À traiter » celui de la réserve, le point du matin son heure et sa notification.
- **Effacée par** : le retour au défaut. Un réglage que le code a resserré depuis se tait à la lecture.

### `qg_incidents`

Les incidents des alertes du QG : une règle ouverte, de sa première minute à cinq minutes de calme.

- **Colonnes clés** : `id`, `regle`, `gravite`, `debut` (indexée), `fin` (vide tant qu'il dure), `cause` (une phrase : une route, un mode, un chiffre — jamais un joueur), `mot` (celui de l'administrateur, 120 caractères au plus).
- **Espace** : non.
- **Écrite par** : `ReglesDuQg.tour`, chaque minute — une écriture à l'ouverture, une à la fermeture — et `noterUnMot`.
- **Lue par** : `ReglesDuQg` — au démarrage, ceux encore ouverts (le serveur suivant les continue) ; la page des alertes, les trente derniers jours par leur index ; le point du matin, ceux qui ont couru la veille, nés au plus une semaine avant, par le même index (`incidentsEntre`), une fois par jour.
- **Effacée par** : rien — quelques lignes par semaine.

### `qg_points`

Le point du matin (la revue d'expert du 4 novembre 2026, P1.4) : une ligne par jour où il est passé — sa réservation, écrite avant l'envoi, comme celle du rappel du soir (`jour_rappels.dernier_jour`) : un redémarrage, ou l'autre serveur d'une mise en ligne, ne renvoie pas la notification.

- **Colonnes clés** : `jour` (clé primaire, le jour de Paris du point), `reserve_le`, `envoye_le` (vide : rien n'est parti — coupé, passé midi, ou la mémoire ne savait rien de la veille), `telephones` (ceux qui l'ont reçue), `corps` (le texte de la notification : des nombres, jamais un nom).
- **Espace** : non.
- **Écrite par** : `LePointDuMatin` (`server/src/core/pointDuMatin.ts`), à son heure : la réservation (`INSERT … ON CONFLICT DO NOTHING`), puis l'envoi noté ; une panne avant l'envoi rend la réservation, et le point se refait cinq minutes plus tard.
- **Lue par** : la page des alertes, la dernière ligne, par la clé (`etat`).
- **Effacée par** : ce qui a deux mois, à chaque réservation (`JOURS_DES_POINTS`).

### `qg_sauvegardes`

Les sauvegardes de la base permanente (`npm run sauvegarde`), une ligne chacune : la page « Base et miroir » du QG dit à quand remonte la dernière — rien ne le disait.

- **Colonnes clés** : `faite_le`, `tables`, `lignes` (celles copiées), `octets` (la taille du fichier SQL), `duree_ms`.
- **Espace** : non — la base est la même pour tous.
- **Écrite par** : `server/scripts/sauvegarde.ts`, à la fin d'une sauvegarde réussie — à la main, ou chaque nuit par `.github/workflows/sauvegarde.yml`. La table, `SanteDuServeur` la crée au démarrage ; le script ne la crée que si elle manque, sinon il n'y ajoute qu'une ligne : un jeton qui ne peut que tout lire et ajouter à cette table (`-p all:data_read -p qg_sauvegardes:data_add`) suffit — un `CREATE TABLE IF NOT EXISTS`, même sans effet, lui serait refusé. Un jeton en lecture seule ne l'écrit pas, la sauvegarde est faite quand même.
- **Lue par** : `SanteDuServeur.sauvegardes`, les dix dernières par leur index (`idx_qg_sauvegardes_le`), à l'ouverture de la page.
- **Effacée par** : rien — une ligne par sauvegarde, quelques dizaines par an.

### `qg_alertes_telephones`

Les téléphones de l'administrateur que la panne d'un mode de jeu fait sonner (`core/alertes.ts`).

- **Colonnes clés** : `endpoint` (la clé : l'adresse d'abonnement que son service de push lui a donnée — jamais rendue au QG, qui ne voit que son empreinte), `p256dh`, `auth` (ses clés de chiffrement), `depuis`, `vu_le` (son dernier abonnement : les cinq plus récents restent).
- **Espace** : non — ni une session : une session du QG qui expire ne doit pas faire taire une panne.
- **Écrite par** : `AlertesDuQg` (`abonner`), depuis la page des erreurs ou le service worker qui renouvelle son abonnement.
- **Lue par** : `AlertesDuQg` — à chaque panne, à chaque retour, à l'essai.
- **Effacée par** : « Retirer » au QG ; un service de push qui le dit désabonné (404, 410) ; un sixième, qui remplace le plus ancien.

### `qg_pannes`

Les modes de jeu en panne, dits au téléphone de l'administrateur et pas encore rétablis.

- **Colonnes clés** : `mode` (la clé : `jour`, `campagne`, `defi`, `duels`, `cabinet`, `puits` — depuis le 1er décembre 2026 —, `soirees`, `boutique`, `accueil` — `MODES_SURVEILLES` ; une ligne `expedition` d'avant le 16 novembre 2026 se tait à la lecture), `depuis`, `echecs`, `dernier_echec`, `source` (la route qui l'a fait tomber).
- **Espace** : non.
- **Écrite par** : `AlertesDuQg` (`garderLesPannes`), quand la veille dit une panne (`core/veille.ts`).
- **Lue par** : `AlertesDuQg`, au démarrage : la veille du serveur neuf les hérite, déjà dites — la réparation se met en ligne par un redémarrage, et son retour doit se dire.
- **Effacée par** : le retour du mode (`oublierLesPannes`).

### `qg_maintenance`

Ce que l'administrateur pose au QG (`/admin#maintenance`) : le bandeau rouge, les pages en maintenance et celles bientôt disponibles — une ligne par chose posée, la table vide sinon.

- **Colonnes clés** : `cle` (la clé : `bandeau`, ou la page fermée — `jour`, `campagne`, `defi`, `duels`, `cabinet`, `boutique`, `sphinx` — posée `bientot` une fois, au premier démarrage qui le connaît, drapeau `sphinx_bientot_pose` ; une ligne `expedition` d'avant le 1er novembre 2026 se tait à la lecture, comme ses testeurs), `texte` (celui du bandeau ; pour une page, `bientot` si elle est bientôt disponible, vide en maintenance — ce qu'une version d'après y écrirait se lit fermé), `depuis`. Une page qui s'ouvre à tous perd sa ligne et note l'instant dans `meta` (`<page>_ouverte_le`, dans le même lot : `Maintenance.ouverteLe`) — l'accueil s'en sert pour annoncer le puits du Sphinx une quinzaine de jours.
- **Espace** : non — elles valent pour tout le serveur.
- **Écrite par** : `Maintenance` (`server/src/core/maintenance.ts`), à chaque geste de la page du QG, l'un après l'autre.
- **Lue par** : `Maintenance`, une fois au démarrage, puis tenue en mémoire : chaque page servie et chaque route qui commence une partie la lisent sans un aller-retour.
- **Effacée par** : le geste contraire — retirer le bandeau, rouvrir la page à tous — efface sa ligne.

### `qg_testeurs`

Les testeurs d'une page bientôt disponible : un profil par ligne, qui y entre avant tout le monde — rien ne les montre aux autres joueurs.

- **Colonnes clés** : `page`, `profile_id` (la clé, ensemble), `depuis`.
- **Espace** : non — un profil va d'un espace à l'autre, et la page vaut pour tout le serveur.
- **Écrite par** : `Maintenance` (`ajouterUnTesteur`), depuis la page du QG.
- **Lue par** : `Maintenance`, une fois au démarrage, puis tenue en mémoire avec l'état des pages.
- **Effacée par** : le testeur retiré au QG ; un profil supprimé emporte les siennes (`oublierProfil`, dans `supprimerProfil`). La page rouverte à tous les garde, pour une prochaine fois.

### `qg_annonces`

Les annonces de l'administrateur à tous les profils (`/admin#annonces`) : un message que chacun lit une fois sur son accueil, et ce qu'il offre à chacun.

- **Colonnes clés** : `id` (tiré par la page qui l'envoie : le même envoi refait ne repart pas), `message`, `confettis` (par profil ; 0, un message seul), `destinataires` (les profils qui l'ont reçue : ceux d'alors, sans les suspendus), `created_at` (indexée : l'accueil lit celles du dernier mois), `retiree_le`.
- **Espace** : non — elle parle à tout le serveur.
- **Écrite par** : `ProfileStore` (`annoncerATous`, dans le même lot que ses dons de `profile_dons` ; `retirerLAnnonce`, qui pose `retiree_le`).
- **Lue par** : `ProfileStore` — l'accueil de chaque profil, dans le lot de ses dons (`achatsDe`), celles du dernier mois faites après son inscription ; la page du QG (`annoncesAuQg`).
- **Effacée par** : rien — retirée, elle se tait ; ses confettis restent offerts.

### `qg_annonce_questions`

La question qu'une annonce peut poser (`/admin#annonces`) : un vote, une note ou un mot libre. Le message de l'annonce est la question.

- **Colonnes clés** : `annonce_id` (clé primaire : une question par annonce), `sorte` (`vote`, `note` ou `mot`), `choix` (JSON : les choix d'un vote, vide sinon), `recompense` (les confettis de chaque réponse ; 0, aucune), `close_le`.
- **Espace** : non — comme l'annonce.
- **Écrite par** : `ProfileStore` (`annoncerATous`, dans le lot de l'annonce, et seulement pour l'annonce née dans ce lot ; `cloreLaQuestion`, qui pose `close_le`).
- **Lue par** : `ProfileStore` — l'accueil de chaque profil, dans le lot de ses dons (`achatsDe`), tant qu'elle est ouverte et qu'il n'a pas répondu ; la page du QG (`questionsDuQg`).
- **Effacée par** : rien.

### `qg_annonce_reponses`

Les réponses des profils aux questions des annonces.

- **Colonnes clés** : `annonce_id` et `profile_id` (clé primaire : une réponse par profil et par annonce), `reponse` (l'indice du choix, la note ou le mot), `created_at`.
- **Espace** : non.
- **Écrite par** : `ProfileStore` (`repondreALAnnonce`), avec la récompense : un don de `profile_dons` d'identifiant `annonce-reponse:<annonce>:<profil>`, dans le même lot ; rejouée, elle ne donne pas deux fois. Jamais modifiée.
- **Lue par** : `ProfileStore` — les résultats du QG (`questionsDuQg`), la carte de l'accueil (a-t-il répondu ?).
- **Effacée par** : un profil supprimé emporte les siennes (`supprimer`).

### `qg_annonce_segments`

Le segment de la page des joueurs — ou des animateurs — auquel une annonce a été écrite (`/admin#annonces`, le 4 novembre 2026) : une ligne par annonce qui ne parle pas à tous.

- **Colonnes clés** : `annonce_id` (clé primaire), `segment` (`nouveaux`, `reguliers`, `occasionnels`, `a-risque`, `endormis` ou `perdus` — `SEGMENTS`, `shared/qgJoueurs.ts` — ; ou `animateurs`, les titulaires de tous les salons ouverts, et `animateurs:a-lancer`, `animateurs:nouveau`, `animateurs:fidele`, `animateurs:en-retard`, `animateurs:parti`, ceux d'un état du carnet — `SEGMENTS_DES_ANIMATEURS`, `shared/qgAnimateurs.ts`).
- **Espace** : non — comme l'annonce.
- **Écrite par** : `ProfileStore` (`annoncerATous`, dans le lot de l'annonce, et seulement pour l'annonce née dans ce lot : rejouée, une annonce à tous ne devient pas celle d'un segment). Une table à part plutôt qu'une colonne de `qg_annonces` : chaque réveil y aurait relu le schéma de la table pour l'ajouter.
- **Lue par** : `ProfileStore` — la page du QG (le nom du segment, `COLONNES_D_UNE_ANNONCE`), l'accueil (`achatsDe` : une annonce à un segment ne se lit que par ses destinataires), ses dons et sa question.
- **Effacée par** : rien.

### `qg_annonce_destinataires`

Les profils d'un segment à l'envoi de son annonce : eux seuls la lisent, reçoivent ses confettis et répondent à sa question.

- **Colonnes clés** : `annonce_id` et `profile_id` (clé primaire) ; `profile_id` indexé, pour l'accueil et la suppression d'un profil.
- **Espace** : non.
- **Écrite par** : `ProfileStore` (`annoncerATous`), dans le même lot que l'annonce et ses dons — les membres du segment comptés à l'instant par la page des joueurs (`profilsDuSegment`, `server/src/joueursDuQg.ts`), ou les titulaires d'un état du carnet des animateurs (`titulairesDuSegment`, `server/src/animateursDuQg.ts`), sans les suspendus. Jamais modifiée.
- **Lue par** : `ProfileStore` — l'accueil de chaque profil, dans le lot de ses dons (`achatsDe`) ; l'instruction même des dons de l'annonce ; la réponse à sa question (`repondreALAnnonce` : 404 à qui n'en est pas). `EffetsDuQg` — l'effet de chaque annonce à un segment, une fois par jour, en un seul texte JSON.
- **Effacée par** : un profil supprimé emporte les siennes (`supprimer`).

### `qg_presences`

La feuille de présence de la page des joueurs (`/admin#joueurs`, le 4 novembre 2026, `shared/qgJoueurs.ts`) : une ligne par profil et par jour de Paris où il a joué — une partie du jour, de campagne, du Cabinet, un duel, une énigme du puits (depuis la version 4 de la mémoire, le 1er décembre 2026), une soirée. Une dérivation des journaux, recalculable : jamais un invité sans profil.

- **Colonnes clés** : `jour` et `profile_id` (clé primaire, le jour d'abord : la page lit les feuilles depuis un jour), `modes` (les modes du jour en un nombre, un bit chacun — `BIT_DU_MODE` : soirée 1, campagne 2, Cabinet 4, quiz du jour 8, duels 16, puits 32), `premiere` (les minutes de son minuit de Paris à sa première partie : aujourd'hui se compare à la même heure) ; `profile_id` indexé (`idx_qg_presences_profil`), pour la suppression d'un profil.
- **Espace** : non — un profil va d'un espace à l'autre.
- **Écrite par** : `MemoireDuQg` (`server/src/core/memoireDuQg.ts`), au passage du point du matin (8 h 40 d'office, `LePointDuMatin`), ou avant lui au premier passage de la page des joueurs, de ses comptes ou d'une annonce à un segment après minuit : les jours finis qui manquent jusqu'à hier, rattrapés un mois de journaux à la fois, d'un lot par mois — la première fois, aussi loin que les journaux remontent. Un jour écrit ne se relit plus des journaux ; aujourd'hui ne s'écrit jamais. Le poste de commande ne l'écrit jamais : il la lit.
- **Lue par** : `MemoireDuQg` — la page des joueurs, une fois par jour, ses soixante derniers jours et les semaines des cohortes, en un seul texte JSON (`presencesEntre`) ; l'effet des annonces et des affiches (`EffetsDuQg`), une fois par jour, de trente-huit jours avant la plus ancienne d'entre elles, un an au plus (`JOURS_DES_EFFETS`) ; tout l'historique du poste de commande et des modes côte à côte, les jours d'avant leurs trente — leur retour à J+7 aussi —, une fois par jour et quand ce serveur l'a réécrite (`toutAvant`, avec `qg_jours`, d'un aller-retour).
- **Effacée par** : rien de ce qui passe le temps — elle se garde depuis toujours depuis le 24 novembre 2026 (elle s'effaçait au bout d'un an) ; tout, quand la version des dérivations monte (`VERSION_DE_LA_MEMOIRE`), puis réécrit des journaux ; un profil supprimé emporte les siennes (`oublierProfil`, dans `supprimerProfil`).

### `qg_jours`

La mémoire longue du QG : les chiffres de chaque jour fini, figés à son premier passage d'après minuit et gardés depuis toujours — quatre-vingt-dix jours de joueurs se lisent en quatre-vingt-dix lignes, sans relire les journaux ; une année, en moins de quatre cents, moins d'un kilo-octet chacune.

- **Colonnes clés** : `jour` (clé primaire), `chiffres` (JSON, `ChiffresDUnJour` : `v`, la version des dérivations ; les joueurs, ceux de chaque mode, les participations, les nouveaux profils, les achats, les profils du jour, de ses sept jours et de ses trente, les invités sans profil, les participations heure par heure — et depuis la version 2, le 4 novembre 2026 : ses soirées, chacune l'identifiant de son salon, ses invités et ceux venus avec un profil (`soirees`), les salons qui y ont joué leur toute première soirée (`nouveauxSalons`), les profils nés par écran de naissance (`naissances`, `avant` pour ceux d'avant la colonne), ceux nés la veille qui y ont joué (`lendemain`), les missions faites, leurs profils et les lignes des trois (`missions`), les questions jouées de chaque mode (`questions`), les confettis gagnés source par source et dépensés puits par puits (`confettis`), le serveur — ses heures éveillées au dixième et ses mises en ligne (`serveur`, null quand ses démarrages n'étaient plus gardés : jamais zéro) ; et depuis la version 3, le 25 novembre 2026, pour les modes côte à côte sur tout l'historique : la réussite de chaque mode qui pose des QCM — ses bonnes réponses, sur combien (`reussite` ; en soirée, les lignes d'expérience comptées avec leur soirée, une soirée de 23 h 50 créditée après minuit comprise) —, la durée de chaque partie finie, à la seconde et triée, mode par mode (`durees` : une médiane ne s'additionne pas d'un jour à l'autre), et les quiz de chaque soirée (`soirees[].quiz`) ; et depuis la version 4, le 1er décembre 2026, le puits du Sphinx parmi les modes — ses joueurs, ses parties, ses questions jouées (une par énigme), ses durées, jamais une réussite : ce n'est pas un QCM. Une ligne d'avant n'a pas ces champs : ils se lisent absents), `ecrit_le`. Des chiffres et des identifiants de salon, jamais un nom ni un titre : la page nomme le salon à la lecture.
- **Espace** : non.
- **Écrite par** : `MemoireDuQg`, dans le lot des feuilles de présence des mêmes jours.
- **Lue par** : `MemoireDuQg` — la page des joueurs, une fois par jour : ses quatre-vingt-neuf derniers jours et le premier jour qu'elle sait (`joursDepuis`) ; le point du matin, ses trente-cinq derniers jours, une fois par jour, et « Hier, en bref » au poste de commande, gardés jusqu'à minuit ; le dernier jour écrit et sa version, à chaque rattrapage (`dernierJour`) ; les heures éveillées des jours du mois, une fois l'heure, pour la règle « Heures de l'hébergeur » (`heuresDesJours`) ; le serveur de chaque jour, avant qu'une version neuve n'efface tout — les démarrages ne se gardent que huit jours, le rattrapage le reprend (`serveursDesJours`) ; l'effet d'une affiche de la boutique et l'avant / après d'un repère (`EffetsDuQg`), un an de jours, une fois par jour ; tout l'historique du poste de commande et des modes côte à côte — la même lecture, partagée —, les jours d'avant leurs trente, une fois par jour et quand ce serveur l'a réécrite (`toutAvant`) ; « Télécharger la mémoire », tous ses jours, à la demande.
- **Effacée par** : rien de ce qui passe le temps — gardée depuis toujours depuis le 24 novembre 2026 ; tout, quand la version des dérivations monte. Les chiffres d'un jour restent quand un profil est supprimé : ils ne le nomment pas.

### `qg_affiches`

Les affiches des nouveautés (`/admin#affiches`, `shared/affiches.ts`) : une page mise en avant en haut de l'accueil de chaque profil, et « Nouveau » sur son bouton, jusqu'à ce qu'il y aille.

- **Colonnes clés** : `id` (tiré par la page qui la pose : le même envoi refait ne repart pas), `page` (`cabinet`, `campagne`, `jour`, `duels`, `boutique` ou `collectionneurs`), `titre`, `phrase`, `confettis` (ce que la première visite rapporte à chaque profil ; 0, rien), `created_at`, `fin` (indexée : l'accueil lit celles en cours), `retiree_le`.
- **Espace** : non — elle parle à tout le serveur.
- **Écrite par** : `ProfileStore` (`mettreALAffiche` : une seule en cours par page, l'instruction le vérifie ; `retirerLAffiche`, qui pose `retiree_le`).
- **Lue par** : `ProfileStore` — l'accueil de chaque profil, et sa page de profil (le « Nouveau » des collectionneurs), dans le lot de ses dons (`achatsDe`), celles en cours ; la visite d'une page, une fois par réveil puis en mémoire (`affichesALaVisite`) ; la page du QG (`affichesAuQg`).
- **Effacée par** : rien — passée ou retirée, elle se tait ; ses confettis restent offerts.

### `profile_affiches`

Ce que chaque profil a fait d'une affiche : allé sur sa page — l'affiche et sa pastille se taisent —, ou rangée par « Plus tard » — l'affiche seule.

- **Colonnes clés** : `affiche_id` et `profile_id` (clé primaire, l'affiche d'abord : le QG compte les siens, l'accueil lit la ligne d'un profil), `ouverte_le`, `rangee_le` ; `profile_id` indexé, pour la suppression d'un profil.
- **Espace** : non.
- **Écrite par** : `ProfileStore` — `noterUneVisite`, quand le serveur sert la page d'une affiche en cours à ce profil (`servirPage`, `server.ts`), dans le lot du don de sa première visite ; `rangerLAffiche` (`POST /api/joueur/affiches/:id/ranger`).
- **Lue par** : `ProfileStore` — l'accueil, dans le lot de ses dons (`achatsDe`) ; la page du QG (`affichesAuQg` : `ouvertes`, `rangees`). `EffetsDuQg` — les visites de chaque affiche, pour ses visiteurs revenus, une fois par jour, en un seul texte JSON.
- **Effacée par** : un profil supprimé emporte les siennes (`supprimer`).

## Pour aller plus loin

- [Les données](../architecture/donnees.md) — pourquoi deux bases, comment le miroir tient, le démarrage et l'arrêt
- [Exploiter](../exploitation/exploiter.md) — sauvegarder, restaurer et exporter ces tables
- [La configuration](configuration.md) — `DB_PATH`, `QUIZ_DB_URL`, `QUIZ_DB_TOKEN`
- [Administrer](../guides/administrer.md) — les gestes du QG qui effacent un profil ou un espace
