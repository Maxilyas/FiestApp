# Les décisions

> Pourquoi FiestApp est construite comme elle l'est : deux cents décisions structurantes, domaine par domaine, chacune avec son contexte, ce qui a été décidé et ce que cela implique aujourd'hui. Pour qui s'apprête à changer une règle et veut savoir ce qu'elle protège.

Le dépôt garde le *pourquoi* de chaque choix au plus près du code : dans ses commentaires, dans les règles de `.claude/rules/`, dans l'[historique](../contribuer/historique.md). Cette page les rassemble, à la manière des « Architecture Decision Records » : un contexte, une décision, ses conséquences, et les fichiers où elle vit. Les invariants de `CLAUDE.md` en sont la forme la plus courte — [la vue d'ensemble de l'architecture](vue-d-ensemble.md) les explique un par un.

**Dans cette page** : [L'ensemble](#lensemble) · [Le quiz](#le-quiz) · [La salle et le temps réel](#la-salle-et-le-temps-réel) · [La fin de soirée et les archives](#la-fin-de-soirée-et-les-archives) · [Les données et la mise en ligne](#les-données-et-la-mise-en-ligne) · [Les comptes, la sécurité et le QG](#les-comptes-la-sécurité-et-le-qg) · [La page](#la-page) · [L'expérience et les récompenses](#lexpérience-et-les-récompenses) · [Le profil](#le-profil) · [Les confettis et la boutique](#les-confettis-et-la-boutique) · [Les quiz](#les-quiz) · [Le quiz du jour](#le-quiz-du-jour) · [La campagne](#la-campagne) · [Les sentiers du savoir](#les-sentiers-du-savoir) · [Les duels](#les-duels) · [L'Expédition](#lexpédition) · [Le Cabinet de curiosités](#le-cabinet-de-curiosités) · [L'outillage](#loutillage)

## L'ensemble

Le détail : [la vue d'ensemble de l'architecture](../architecture/vue-d-ensemble.md).

### Un seul processus sert l'API, le temps réel et le client
**Contexte** : FiestApp s'héberge sur une instance gratuite, ou sur le PC d'une soirée, et chaque invité arrive par l'adresse d'un QR.

**Décision** : Express et Socket.io partagent un même serveur HTTP (`createServer(app)`), qui sert aussi le client compilé ; en développement seulement, Vite sert les pages et relaie le reste.

**Conséquence** : une seule chose à héberger et une seule origine : la politique de contenu n'ouvre le temps réel qu'à l'hôte demandé, et en ligne une connexion temps réel ou une écriture de l'API qui annonce une autre origine que l'origine publique est refusée.

*Fichiers : `server/src/server.ts`, `server/src/auth/http.ts`, `client/vite.config.ts`*

### La soirée en local, le reste dans une base permanente, un miroir entre les deux
**Contexte** : le disque de l'offre gratuite s'efface à chaque réveil, et une réponse d'invité ne doit jamais attendre une base distante.

**Décision** : la soirée en cours vit dans une base SQLite locale, jetable et synchrone ; tout ce qui doit survivre vit dans libSQL (Turso en ligne) ; chaque écriture de la soirée — sauf son nom, qui part sur-le-champ — rejoint une file par espace qui la recopie au miroir (`party_*`), et le démarrage recharge le miroir dans une base locale vide (`restoreInto`).

**Conséquence** : un réveil en pleine soirée la reprend ; la file insiste jusqu'au succès, et ses gains et réponses portent un `uid` tiré à l'écriture locale pour un rejeu sans doublon ; l'état d'une partie part avec ses gains, en une transaction ; la clôture efface le miroir avant la base locale ; jamais la même base Turso pour la production et la préproduction.

*Fichiers : `server/src/core/db.ts`, `server/src/core/backup.ts`, `server/src/core/distante.ts`*

### Un moteur sans règles, un module de jeu sans base ni réseau
**Contexte** : la bonne réponse ne doit jamais atteindre un téléphone avant la révélation, et une partie doit survivre à un redémarrage.

**Décision** : `GameEngine` route réponses, commandes et chronomètres, persiste l'état avec les échéances et rediffuse ; le module (`quizModule`) porte toutes les règles, n'agit que par le `GameContext` qu'on lui prête et ne rend que des vues filtrées (`playerView`, `hostView`).

**Conséquence** : une partie à la fois par espace ; les chronomètres se réarment au redémarrage (`restore`) ; le module promet `vueDependDesAutres: false`, et une simple réponse ne recalcule que la vue de son auteur et celle de l'écran commun.

*Fichiers : `server/src/core/engine.ts`, `server/src/core/types.ts`, `server/src/games/quiz.ts`*

### Tout se dérive des journaux, par des fonctions pures
**Contexte** : le souvenir, le bilan, le palmarès et l'expérience se lisent sur la soirée en cours comme sur les soirées passées, et un barème finit toujours par changer.

**Décision** : les journaux (gains, réponses) font foi, et tout le reste s'en dérive par des fonctions pures, dans `shared/` et `server/src/core/` ; la soirée en cours et une archive passent par les mêmes (`liveRecap` et `recapOfArchive` appellent `buildRecap`).

**Conséquence** : une amélioration profite aux soirées passées ; l'expérience de tout l'historique se recalcule au démarrage quand `VERSION_BAREME` monte ; ces règles se testent sans serveur.

*Fichiers : `server/src/core/recap.ts`, `server/src/core/review.ts`, `server/src/core/archive.ts`, `server/src/core/recalcul.ts`*

### Un compte est un espace, cloisonné par son identifiant
**Contexte** : plusieurs animateurs partagent un serveur, et aucun ne doit voir les soirées, les quiz ni les archives d'un autre.

**Décision** : l'identifiant d'un compte est le `space_id` de chaque ligne de la soirée, du miroir, de la bibliothèque et de l'historique ; une route d'animateur lit l'espace dans la session, jamais dans la requête — une page publique, dans son adresse ; une connexion temps réel s'attache à un espace une fois pour toutes ; la personne, elle, est un profil, dans une autre table.

**Conséquence** : un identifiant d'un autre espace vaut « introuvable », et le voisin n'en sait rien ; `accounts.id` ne bouge jamais, et comptes et profils ne se fusionnent pas (`accounts.profile_id` dit qui tient l'espace).

*Fichiers : `server/src/auth/store.ts`, `server/src/api.ts`, `server/src/sockets.ts`*

### Chaque réveil est un démarrage : démarrer vite, et sans tsx
**Contexte** : l'offre gratuite endort le service après un quart d'heure sans trafic, et le premier invité qui scanne le QR attend la fin du démarrage.

**Décision** : après les comptes, les magasins s'ouvrent de front (`deFront`, treize branches aujourd'hui) ; le serveur part en un seul fichier construit par esbuild (`server/dist/index.mjs`), lancé par `exec node` ; tout chemin se compte depuis `SERVEUR`.

**Conséquence** : soixante allers-retours en série (trois secondes) et la traduction du TypeScript par tsx (0,8 à 1 s de processeur, 40 Mo) disparaissent du réveil ; `SIGTERM` atteint le serveur, qui éteint ses chronomètres et vide son miroir ; un chemin compté depuis l'`import.meta.url` d'un module casserait le paquet sans une erreur.

*Fichiers : `server/src/server.ts`, `server/scripts/empaqueter.ts`, `server/src/racine.ts`, `render.yaml`*

### Rien ne tourne à heure fixe
**Contexte** : l'hébergeur gratuit dort la nuit et entre deux soirées : une tâche planifiée à minuit ne tournerait pas.

**Décision** : ce qui se fait à une heure se fait à la première demande qui suit — la nuit du quiz du jour (`clorePasses`), les semaines passées du défi, l'ajustement du modèle d'Automate quand il a vieilli ; seul le rappel du soir regarde l'heure, chaque minute, et il compte sur un service externe qui garde la production éveillée en journée en appelant `/healthz`.

**Conséquence** : aucun planificateur dans le dépôt ; `/healthz` répond toujours 200, sans quoi l'hébergeur redémarrerait l'instance, disque et file du miroir perdus.

*Fichiers : `server/src/core/jour.ts`, `server/src/core/rappels.ts`, `server/src/server.ts`*

### Une panne ne doit éteindre qu'elle-même
**Contexte** : toutes les soirées de tous les espaces vivent dans un seul processus, et une exception dans un écouteur Socket.io — un `player:action` sans charge, un `party:watch` sans accusé — l'arrêtait.

**Décision** : chaque message passe par `ecouter()` (la charge en objet, l'accusé en fonction, l'exception au journal avec un accusé de panne) ; un chronomètre attrape ses propres exceptions ; une fois le serveur prêt, le filet d'`index.ts` garde le processus en vie ; une erreur faite pour être lue est un `new Error('…')` nu, et toute autre devient une réponse neutre.

**Conséquence** : un message malformé ne coûte qu'un accusé de panne, une route en panne qu'un 500 sans pile ; un démarrage raté, lui, s'arrête net, code 1, pour que l'hébergeur le voie.

*Fichiers : `server/src/sockets.ts`, `server/src/core/engine.ts`, `server/src/core/http.ts`, `server/src/index.ts`*

## Le quiz

Le détail : [les questions](../produit/les-questions.md).

### Toute la logique au serveur, des vues filtrées
**Contexte** : la bonne réponse, l'anecdote, la photo de la révélation, les bonnes cases de « plusieurs » et le bon ordre trahissent une question s'ils arrivent au téléphone avant la révélation ; la note de l'animateur, l'extrait d'un blind test et le programme n'ont rien à faire chez les invités.

**Décision** : le module de jeu tient seul l'état de la partie ; chaque écran reçoit une vue calculée pour lui (`playerView`, `hostView`), et pendant une question celle d'un téléphone ne porte que sa propre réponse (`vueDependDesAutres: false`).

**Conséquence** : une réponse ne recalcule que deux vues — la sienne et celle de l'écran commun —, ce qui tient une salle de cinq cents ; un champ de plus dans une vue se décide au regard de l'invariant 1.

*Fichiers : `server/src/games/quiz.ts`, `shared/games/quiz.ts`, `server/src/core/engine.ts`*

### Le temps de lire est offert au QCM
**Contexte** : le bonus de rapidité fondait dès l'affichage, alors que toute la salle lit d'abord la question et ses réponses : ce temps-là coûtait des points, et davantage à qui lit moins vite ou joue loin de l'écran.

**Décision** : le bonus ne fond qu'après un temps de lecture — 1 s, plus 55 ms par caractère, plus 1,5 s pour une photo, jamais plus de la moitié du chrono — et une bonne réponse vaut de 100 à 200 points, la part de Kahoot.

**Conséquence** : la seconde moitié du chrono reste une course ; le quiz du jour paie avec la même formule ; un retardataire qui n'a plus le temps de lire joue à partir de la question suivante.

*Fichiers : `server/src/games/quiz.ts`, `server/src/core/jour.ts`*

### L'estimation se paie à la distance, à l'échelle de la salle
**Contexte** : au rang, à deux joueurs, le plus proche touchait 200 points et l'autre 30, qu'il ait tapé 8,2 ou 800 pour 8 ; en échelle linéaire, une seule faute de frappe (« 19940 » pour 1994) donnait le plein de points à toute la salle ; et la virgule flottante mettait 0,7 et 0,9 à des distances différentes de 0,8.

**Décision** : 30 points pour avoir proposé, plus 170 × 2^(−écart ÷ écart typique) ; l'écart typique est la médiane des écarts, jamais sous deux crans du dernier chiffre de la réponse ni au-dessus de la réponse ; l'écart se compte sur les nombres tapés (`ecartEstimation`).

**Conséquence** : la même distance vaut les mêmes points de part et d'autre de la réponse ; trois ans sur une date ne pèsent pas trois kilomètres ; la valeur d'une proposition aberrante ne déplace pas la médiane.

*Fichiers : `server/src/games/quiz.ts`, `shared/classement.ts`*

### Le dernier envoi fait foi, heure comprise
**Contexte** : un doigt qui glisse sur un téléphone tenu dans le noir ne doit pas coûter la question ; mais une première réponse tapée au hasard ne doit pas réserver le bonus de rapidité.

**Décision** : on change d'avis jusqu'à la révélation, et la dernière réponse compte avec son heure ; la même réponse renvoyée — un double appui, un accusé perdu — est confirmée sans rien réécrire.

**Conséquence** : se raviser coûte du bonus, ce qui est le compromis voulu ; retoucher une réponse perdue en route ne coûte rien.

*Fichiers : `server/src/games/quiz.ts`*

### La marge, le souffle, et la salle vide qui attend
**Contexte** : avec 400 ms de marge, les réponses de dernière seconde en 4G mouraient en route ; une révélation déclenchée à l'instant de la dernière réponse jetait celle d'un voisin arrivée une fraction après ; le 24 septembre 2026, une coupure a fait jouer trois questions et un podium à personne.

**Décision** : la question reste ouverte 1,5 s après l'échéance (`GRACE_MS`) ; la dernière réponse attendue révèle 0,7 s plus tard, délai relancé par un changement d'avis (`SETTLE_MS`) ; une question close d'elle-même sans une seule réponse suspend l'enchaînement (`autoNextSuspendu`), et un téléphone en veille reste attendu — seul l'animateur décide de ne plus attendre un téléphone mort (`dispenses`).

**Conséquence** : le chronomètre reste la borne qui tranche ; rien ne se révèle dans le dos d'un réseau qui hoquette, ni devant une salle vide.

*Fichiers : `server/src/games/quiz.ts`*

### Un geste dit ce qu'il visait
**Contexte** : « Suivant » se lisait selon la phase du moment : un « Révéler » parti juste avant la révélation automatique arrivait après elle et passait à la question suivante — la salle avait vu la bonne réponse 96 ms ; une annulation confirmée après que la partie avait avancé retirait les points de la question suivante.

**Décision** : `next`, `cancel`, `replay` et `cible` portent la phase, la question et le tour (`round`) que l'animateur avait sous les yeux, une réponse la question et le tour ; périmé, un geste est ignoré en silence, une réponse reçoit `too-late` ; un champ absent (une page d'avant) garde l'ancien comportement. La console ignore en plus les gestes une demi-seconde après chaque changement de phase (`GARDE_APRES_PHASE_MS`) : le second clic d'un double-clic vise bien l'écran qu'il a sous les yeux.

**Conséquence** : une commande de plus qui change la phase se range dans `perimee`, sinon un double clic la joue deux fois.

*Fichiers : `server/src/games/quiz.ts`, `shared/console.ts`, `client/src/games/quiz/HostView.tsx`*

### Les équipes à la moyenne, question par question, chaque ligne gardant son équipe
**Contexte** : diviser le total par les membres du moment faisait tomber une moyenne de 1 280 à 640 à l'arrivée d'Inès après le quiz, et donnait à l'autre équipe la victoire qu'on venait d'annoncer ; Malik, qui changeait d'équipe, emportait ses points ; les points au rang (6, 5, 4…) faisaient valoir 6 points à 1 400 de moyenne ; un prix à 100 points renversait la victoire au moment de la remise.

**Décision** : pour chaque question, la moyenne des lignes du journal écrites pour l'équipe — chaque ligne fige l'équipe de son joueur —, sommée puis arrondie à la fin ; les points d'équipe sont cette moyenne plus les prix, et un prix vaut 0 point d'office (`POINTS_D_UN_PRIX`, le 12 octobre 2026).

**Conséquence** : un retardataire ou un déménagement ne change plus un verdict ; la salle, le souvenir, le bilan et l'historique lisent la même règle, archives comprises.

*Fichiers : `shared/teams.ts`, `server/src/core/teams.ts`*

### Le retardataire ne compte jamais pour une question close
**Contexte** : compté pour une question révélée, en mesure, que toute la salle avait finie, ou qu'il n'avait pas le temps de lire, un invité qui arrivait entrait au journal d'une question jamais vue, baissait la moyenne de son équipe et lisait « Pas de réponse » au lieu de « Bienvenue » (l'arbitrage du 27 septembre 2026).

**Décision** : il joue à partir de la question suivante dès que la sienne est close (`playFrom`, `onPlayerJoin`) ; « Reposer » la lui rend ; tant qu'il n'a rien joué, il n'a pas de place au classement.

**Conséquence** : l'attente (`awaited`), le journal (`logQuestion`), le classement et les candidats d'un sondage appliquent tous le même filtre — un compte de plus qui l'oublierait ferait attendre la salle pour un fantôme.

*Fichiers : `server/src/games/quiz.ts`*

## La salle et le temps réel

Le détail : [le temps réel](../architecture/temps-reel.md).

### La fiche du serveur fait foi, et un jeton périmé n'est jamais recréé
**Contexte** : un téléphone qui se réveille renvoyait le prénom qu'il avait retenu, et le surnom que l'animateur venait de donner à « GrosLourd » retombait ; un jeton que la soirée ne connaissait plus recréait un invité en silence — l'exclu revenait, l'habitué d'avant la clôture atterrissait sans équipe ; et une tablette connectée au profil de celle qui jouait déjà sur son téléphone lui faisait une seconde fiche, l'expérience de l'une écrasant celle de l'autre (50 au lieu de 128).

**Décision** : un `player:join` qui porte un jeton reconnu est une re-présentation — prénom et avatar envoyés sont ignorés ; la fiche du profil présent ce soir l'emporte sur le jeton (un profil, une fiche par soirée) ; un jeton qui ne désigne plus personne est refusé (`unknown-token`), jamais recréé, et le téléphone repasse par l'entrée, pré-remplie.

**Conséquence** : le serveur doit savoir dire pourquoi un jeton ne vaut plus — il retient les fins de la dernière clôture (`soiree-close`) et les jetons effacés (exclusion, essai), et propose la dernière soirée close après un redémarrage (`derniere`) ; le prénom d'une fiche ne se redéclare jamais, pas même depuis le second appareil d'un profil.

*Fichiers : `server/src/sockets.ts`, `server/src/core/party.ts`, `client/src/views/PlayerApp.tsx`*

### Une place se rend par le code de l'animateur, avec un jeton neuf
**Contexte** : un téléphone mort emporte son jeton ; le nouveau ne pouvait qu'inscrire un second « Rachid », dont les points ne rejoignent jamais ceux du premier. Rendre la place sur parole — un prénom retapé — la donnerait à quiconque tape « Rachid ».

**Décision** : l'animateur, qui voit l'invité en face, fait paraître un code de six chiffres, valable trois minutes, une seule fois, et seulement après « Montrer le code » : sa console est peut-être projetée. La reprise donne un **jeton neuf** ; jamais de code pour une fiche à profil, que le téléphone recevrait ensuite avec son identifiant, son expérience et les récits de ses Divins — se connecter au profil la rend. Un code faux est refusé, jamais puni d'une coupure (coupée par le serveur, une connexion ne se reconnecte plus) ; les essais se comptent par connexion et par espace, et la console est prévenue d'une rafale.

**Conséquence** : l'ancien téléphone, rallumé, ne désigne plus personne ; le second Rachid s'efface s'il n'a rien joué, reste sinon avec ses points, et la reprise attend la révélation s'il a une réponse en suspens.

*Fichiers : `server/src/core/places.ts`, `server/src/sockets.ts`, `server/src/core/space.ts`, `client/src/components/Absents.tsx`*

### Deux instantanés, dédoublonnés et regroupés à la taille de la salle
**Contexte** : chaque veille d'écran basculait un `connected` et renvoyait la salle entière à chaque téléphone — un gigaoctet pour une vague d'arrivées à 300 invités ; chaque envoi aux téléphones coûte à proportion de la salle, et une vague d'arrivées une par une en faisait autant de diffusions.

**Décision** : deux versions de l'instantané — les téléphones sans `connected` (l'entrée compte les inscrits, un homonyme hors ligne se demande au serveur par `player:horsLigne`), les écrans d'animateur avec, plus le wifi, la santé du miroir, la scène, la télécommande, la fin en route ; chacune ne repart que si elle a changé, regroupée en 120 ms pour les écrans et 120 ms plus 2 ms par inscrit pour les téléphones ; l'auteur d'un geste reçoit la sienne sur-le-champ (à 500 invités, « tu entres à la prochaine question » restait une seconde en pleine question) ; un filet renvoie tout, forcé, toutes les cinq minutes.

**Conséquence** : un champ qui change à chaque tick n'entre jamais dans l'instantané (invariant 4), ce qui ne regarde que l'animateur va dans `enPlusPourLesEcrans`, et `sendSnapshot`, qui part sans attendre et annule le regroupement, reste réservé aux changements rares.

*Fichiers : `server/src/core/space.ts`, `server/src/sockets.ts`, `server/src/server.ts`*

### La scène des écrans de fin est tenue par le serveur
**Contexte** : le podium de la soirée, la remise des prix et l'écran de victoire étaient un état de la page : ouverte à la télécommande, la remise des prix ne passait pas à la télé ; et une autre console qui ouvrait le podium pendant une question le posait sur la télé, pendant que les téléphones répondaient à une question que la salle ne voyait plus.

**Décision** : `host:scene` pose la scène de tous les écrans d'animateur de l'espace, et elle voyage dans leur instantané ; le geste dit l'écran qu'il quittait (`depuis`) ; rien ne s'ouvre par-dessus une partie ouverte ; la clôture ne se pose que par la fin de soirée, et ne se quitte que vers la salle d'attente.

**Conséquence** : « Remise des prix », au podium d'un quiz, referme d'abord la partie (`host:endSession`) ; la scène vit en mémoire, et un redémarrage ramène la salle d'attente.

*Fichiers : `server/src/core/space.ts`, `server/src/sockets.ts`, `client/src/views/HostApp.tsx`*

### Deux liaisons pour le chef d'un salon
**Contexte** : le chef joue et anime sur le même téléphone ; une seule liaison recevrait les vues de partie en double, sans dire à quel rôle elles s'adressent, et une session d'animateur qui tombe couperait aussi le joueur.

**Décision** : la barre du chef ouvre une seconde liaison, celle de l'animateur, chargée à la demande sur le seul téléphone qui a ouvert le salon ; elle se présente par la session de son cookie et se déclare télécommande à chaque connexion ; de la vue d'animateur, elle ne lit rien de la question.

**Conséquence** : le serveur n'a rien à apprendre — deux poignées de main ; la télé branchée garde ses coulisses pour la barre. Ses gestes de partie — révéler, la suite, la pause — partent comme ceux de la console depuis le 9 novembre 2026 : un accusé, une sonde de sa liaison à elle, un renvoi (`commandeVers`, `sondeurDe`). Les autres — lancer, terminer, clore, les équipes — n'ont pas d'accusé au serveur et ne se renvoient pas.

*Fichiers : `client/src/socketDuChef.ts`, `client/src/components/BarreDuChef.tsx`, `client/src/chef.ts`*

### Le code du salon remplace le prénom dans l'adresse, et vit dans la base permanente
**Contexte** : chaque animateur ayant son salon, les adresses au prénom devenaient « chez-antoine-2 », un prénom s'écrivait dans une adresse publique, et le téléphone ouvrait le clavier des lettres.

**Décision** : un code de six chiffres, tiré à l'ouverture du salon, qu'on tape dans « Rejoindre une soirée » ou qu'on suit par `/<code>`, redirigé vers l'adresse de l'espace ; gardé dans la base permanente — l'hébergeur efface le disque à chaque réveil, et le code d'un salon ouvert doit survivre à un redémarrage en pleine soirée — et en mémoire ; valable encore trente minutes après la clôture ; vingt codes manqués par adresse, puis deux par minute.

**Conséquence** : six chiffres ne sont jamais le nom d'un espace (`isValidSlug`) ; un écran d'animateur qui se présente pendant le sursis rouvre le même code ; passé le sursis, la photo d'un QR de la veille ne mène plus nulle part.

*Fichiers : `server/src/core/salons.ts`, `server/src/server.ts`, `server/src/core/apercus.ts`, `shared/space.ts`*

### Une liaison muette se sonde avant qu'on renvoie
**Contexte** : avec les réglages par défaut, une liaison morte se voyait en 43,6 secondes — plus qu'une question entière ; un téléphone qui sort de veille garde souvent une liaison que socket.io croit vivante (un wifi sans internet), et ce qui s'y écrit se perd sans un mot ; renvoyé aussitôt, le message repartait dans la même liaison morte. Et socket.io rejoue ce qu'on a émis hors ligne avant l'événement `connect`, donc avant que la page se re-présente.

**Décision** : un battement de cœur de 10 + 8 secondes ; une sonde (`time:sync`, deux secondes) au retour au premier plan, au retour du réseau et quand un accusé tarde, qui rouvre la liaison muette ; la réponse sans accusé (4 s) et le geste de console (3 s) sont renvoyés une fois, après la sonde ; une réponse porte son espace et son jeton, et chaque geste d'animateur relit la session de la poignée de main.

**Conséquence** : un renvoi n'est sûr que parce que chaque geste dit ce qu'il vise et qu'une réponse identique est confirmée sans rien réécrire ; `demander` n'émet qu'une fois, sur une liaison et un réseau présents — confiée à une liaison coupée, une inscription partait deux fois, « Camille » et « Camille (2) ».

*Fichiers : `client/src/socket.ts`, `server/src/server.ts`, `server/src/sockets.ts`, `server/test/liaison-morte.test.ts`*

### Les chronomètres se lisent à l'heure du serveur, et l'horloge peut sauter
**Contexte** : les échéances sont des instants du serveur, et chaque écran les comparait à sa propre horloge ; un téléphone en retard de cinq secondes affichait du temps qui n'existait plus, et ses réponses arrivaient après la clôture — toujours les mêmes personnes. Au quiz du jour, un recalage de l'horloge de trente secondes fermait ensuite chaque question dès son affichage.

**Décision** : l'écart se mesure à chaque connexion, trois fois, et l'on garde la mesure à l'aller-retour le plus court ; mais deux mesures incompatibles — au-delà de la demi-somme de leurs allers-retours, plus 500 ms — disent que l'horloge a sauté, et la plus récente gagne, même plus lente (`bestSample`).

**Conséquence** : tout chronomètre lit `serverNow()`, jamais `Date.now()` (invariant 6) — la barre de temps, le décompte, la régie, les codes de la télé et de « Rendre sa place », et le renvoi d'une réponse.

*Fichiers : `shared/clock.ts`, `client/src/clock.ts`, `client/src/socket.ts`*

## La fin de soirée et les archives

Le détail : [après la soirée](../produit/apres-la-soiree.md).

### Une soirée archivée est une copie brute, relue avec le code du jour
**Contexte** : le souvenir, le bilan, les chiffres et les prix ne disent rien que les journaux ne disent déjà ; un précalcul figerait les erreurs du soir où il a été fait.

**Décision** : l'archive garde les invités, les équipes, les prix remis, les deux journaux (gains, réponses) et les quiz tels qu'ils ont été posés, sans rien de calculé ; chaque page se dérive à la lecture, par les mêmes fonctions pures que la soirée en cours (invariant 14).

**Conséquence** : une amélioration du bilan ou des prix profite aux soirées passées, et un prix redéfini change d'un coup le souvenir de toutes les soirées — l'étagère des profils, elle, ne suit qu'au prochain `VERSION_BAREME`. La liste de l'historique lit une fiche de faits bruts rangée à côté de l'archive, jamais l'archive entière.

*Fichiers : `server/src/core/archive.ts`, `server/src/core/recap.ts`, `server/src/core/review.ts`, `server/src/core/stats.ts`*

### Le nom d'une soirée se tire une fois, à sa première question jouée
**Contexte** : recalculé, le nom comptait l'expérience deux fois et dédoublait l'archive ; daté à l'arrivée d'un invité, il donnait à la soirée le jour où l'invitée revenait relire la veille, ou celui du QR testé la veille.

**Décision** : `soireeEnCours` le tire une fois, daté à l'heure de la révélation de la première réponse au journal (`soireeDesInvites`), avec une empreinte de l'espace (`archiveIdOf`) ; toute écriture permanente sous ce nom passe d'abord par `recopierSoiree` (invariant 11).

**Conséquence** : ni une exclusion ni un redémarrage ne le changent ; seules la clôture et l'essai effacé l'oublient (`viderSoiree`). Les soirées d'avant l'empreinte pouvant porter le même nom d'un espace à l'autre, toute soirée se désigne par `(espace, nom)` partout où l'on en compare plusieurs (`cleDeSoiree`).

*Fichiers : `server/src/core/archive.ts`, `server/src/core/space.ts`*

### Une seule fin à la fois, et rien ne s'efface avant d'être écrit au loin
**Contexte** : deux clôtures croisées recréditaient les profils, réannonçaient la soirée devant un podium vide et effaçaient l'invité entré entre les deux ; un miroir qui refusait d'effacer faisait lire « c'est fini » à une soirée qui continuait.

**Décision** : `finEnRoute` — un second « Clore » attend le premier et en reçoit l'issue, le geste contraire est refusé ; le miroir s'efface avant la base locale, et la fin de soirée ne part qu'une fois la soirée effacée (invariants 13 et 18). Toute porte de clôture passe par `cloreLaSoiree` — l'écran commun, la barre du chef, le QG.

**Conséquence** : un miroir muet laisse la soirée entière, et la console dit « Rien n'a été effacé : … » ; on réessaie. « Terminer le quiz » sur le dernier quiz d'un programme, que l'espace clôt de lui-même (`considererCloture`), passe par le même chemin depuis le 9 novembre 2026 (`SpaceDeps.clore`), et dit son refus aux écrans d'animateur.

*Fichiers : `server/src/sockets.ts`, `server/src/core/space.ts`, `server/src/core/backup.ts`*

### Ce qui ne se juge qu'une fois tout joué se décide à la clôture, en un seul lot
**Contexte** : le podium de la soirée changeait de mains d'un quiz à l'autre, l'expérience ne doit jamais redescendre en cours de soirée, et un prix change de lauréat quand un invité est exclu — ses réponses quittent le journal.

**Décision** : l'expérience d'un quiz se crédite à son verdict, ligne `(profil, soirée)` remplacée, jamais ajoutée ; à la clôture, le podium de la soirée et l'assiduité entrent dans cette ligne, puis prix, hauts faits, Divins et légendaires de saison sont remplacés en un seul lot (`remplacerRecompensesDeSoiree`), les paliers en dernier (`accorderPaliers`) — invariant 10.

**Conséquence** : recréditer ne paie jamais deux fois ; le recalcul du démarrage et le retrait d'une soirée passent par les mêmes lignes ; un invité exclu rend ce qu'il avait reçu.

*Fichiers : `server/src/core/space.ts`, `server/src/auth/profiles.ts`, `server/src/core/recalcul.ts`*

### Un prix se remet pour le plaisir
**Contexte** : un prix remis valait cent points ajoutés à la moyenne de l'équipe, et la remise renversait la victoire qu'on venait d'annoncer (le choix du propriétaire, le 12 octobre 2026).

**Décision** : un prix vaut d'office zéro point (`POINTS_D_UN_PRIX`), l'animateur peut lui en donner jusqu'à `PRIX_MAX`, en plus ou en moins, et la remise dit avant le clic ce qu'ils changeraient ; un prix ne rapporte jamais d'expérience (invariant 19) ; le palmarès se range sur l'étagère des profils à la clôture, remis ou non.

**Conséquence** : une animatrice qui épargne un prix à voix haute le retrouve au souvenir ; la console le dit (« Pour le plaisir : … »).

*Fichiers : `shared/teams.ts`, `server/src/core/stats.ts`, `client/src/views/HostApp.tsx`*

### Un seul lauréat par prix, et la carte dit comment il a été départagé
**Contexte** : départagés par le prénom seul, Alice à 3 sur 3 battait Zoé à 30 sur 30 parce que « A » vient avant « Z » ; sans départage, le prix changeait de mains à chaque rechargement.

**Décision** : à valeur égale, le volume (le prix tenu sur le plus de questions), puis l'ordre d'affichage commun (`ordreDAffichage`) ; les ex æquo départagés s'écrivent sur la carte (« Ex æquo avec Zoé — départagé par ordre alphabétique »).

**Conséquence** : le prix est stable d'une page à l'autre — une tension avec l'invariant 15 (« tous les ex æquo en tête gagnent »), notée dans le code, à arbitrer.

*Fichiers : `server/src/core/stats.ts`, `client/src/components/AwardsBoard.tsx`*

### Une estimation se juge au coup d'œil, et la précision ne compte que les QCM
**Contexte** : l'écart en pour cent mesurait la question plus que le joueur — trois ans sur 1994 font 0,15 %, trois sur 54 en font 6 % —, une faute de frappe triplait la moyenne d'une soirée, et compter les estimations au dénominateur faisait lire « 1/64 justes ».

**Décision** : le coup d'œil — la part de la salle qu'une estimation bat ou égale (`coupDOeil`) — juge les estimations ; la précision ne compte que les QCM et dit toujours sur combien (« 3 justes sur 4 QCM »).

**Conséquence** : les deux ne se fondent jamais en un seul chiffre ; Le Compas dans l'Œil se juge au coup d'œil, la fiche de carrière et la carte lisent le même.

*Fichiers : `server/src/core/journal.ts`, `server/src/core/stats.ts`, `client/src/format.ts`*

### Entre deux soirées, les pages de l'espace montrent la dernière close
**Contexte** : la clôture efface la soirée en cours, et l'invité qui rouvrait le lendemain le souvenir scanné au podium lisait « La soirée n'a pas encore commencé ».

**Décision** : tant que la suivante n'a rien joué, `recap.json` et `bilan.json` joignent la dernière soirée close et sa page (`derniere`), que le souvenir et le bilan montrent à sa place, sans redirection ; le téléphone, lui, rouvre sa fin au retour sur la page pendant douze heures et propose « La dernière soirée » sept jours.

**Conséquence** : le QR du podium mène encore à la soirée le lendemain, et la page revient d'elle-même à la suivante dès sa première question ; une base distante muette ne prive que de ce lien.

*Fichiers : `server/src/server.ts`, `shared/liens.ts`, `client/src/state.ts`*

## Les données et la mise en ligne

Le détail : [les données](../architecture/donnees.md).

### Deux bases : la soirée en local, tout le reste dans Turso
**Contexte** : l'offre gratuite de l'hébergeur efface le disque à chaque réveil, et le moteur d'une soirée doit écrire sans attendre le réseau au milieu d'une question.

**Décision** : la soirée en cours vit dans une base SQLite locale, synchrone et jetable ; tout ce qui doit survivre — comptes, profils, quiz, historique, quiz du jour, campagne — vit dans la base permanente (Turso), avec une copie de la soirée, le miroir.

**Conséquence** : un réveil sur disque effacé recharge la soirée du miroir, au démarrage, si la base locale est vide ; la clôture vide la base locale de l'espace ; en ligne, le serveur refuse de démarrer sans `QUIZ_DB_URL` — il démarrait sur un fichier local, et tout disparaissait au premier réveil.

*Fichiers : `server/src/core/db.ts`, `server/src/core/backup.ts`, `server/src/index.ts`*

### Le miroir ne perd rien tant que le processus vit
**Contexte** : le miroir abandonnait une écriture refusée après un avertissement — une panne pendant l'arrivée de Bob laissait, au réveil, Alice à zéro et Bob inconnu ; un identifiant tiré à l'envoi changeait à chaque recopie rejouée, et un gain comptait deux fois ; un processus tué entre une révélation et ses gains faisait payer la question deux fois.

**Décision** : une file par espace, ordonnée, qui réessaie jusqu'au succès ; l'`uid` de chaque gain et de chaque réponse tiré à l'écriture locale ; l'état de la partie envoyé dans la même transaction que ses gains et ses réponses (`ouvrirLot`, `fermerLot`) ; « Sauvegarde en retard » à l'écran commun après dix secondes d'échecs.

**Conséquence** : un rejeu ne double rien ; mais la file vit en mémoire — l'arrêt lui accorde dix secondes, et un arrêt net la perd.

*Fichiers : `server/src/core/backup.ts`, `server/src/core/scores.ts`, `server/src/core/answers.ts`, `server/src/core/engine.ts`*

### Effacer le miroir avant la base locale, et ne jamais effacer en resynchronisant
**Contexte** : la clôture vidait la base locale avant le miroir — un miroir qui refusait laissait l'écran dire « Rien n'a été effacé » devant une salle vide, et l'ancienne soirée ressuscitait au réveil ; et un PC de secours lancé sur de vieux essais, pointé sur la production, aurait vidé la vraie soirée par une resynchronisation qui efface.

**Décision** : la remise à zéro suspend la file, efface le miroir de l'espace, et ne laisse vider la base locale qu'une fois le miroir effacé ; la resynchronisation n'envoie que ce qui manque ou a changé, et n'efface jamais rien.

**Conséquence** : une clôture refusée par Turso laisse la soirée entière ; ce qu'un écart a laissé de trop au miroir y reste jusqu'à la clôture suivante.

*Fichiers : `server/src/core/backup.ts`, `server/src/core/space.ts`*

### `/healthz` répond toujours 200
**Contexte** : Render redémarre une instance dont la santé échoue, et un redémarrage, c'est le disque effacé et la file du miroir perdue ; sous `ulimit -n 64`, une simple mesure de la mémoire levait une exception.

**Décision** : `ok` reste vrai, la réponse est toujours un 200, et chaque mesure passe sous son propre filet ; la santé du miroir et la charge s'y lisent dans leurs blocs, agrégées, sans un nom ni une adresse, sans parcourir de journal ; la sonde de retard de boucle tourne à 100 ms de résolution, pour ne pas coûter le processeur qu'elle mesure.

**Conséquence** : la santé ne déclenche jamais de redémarrage ; c'est à qui la lit — la page « Le serveur » du QG, un humain — de juger ce qu'elle dit.

*Fichiers : `server/src/server.ts`, `server/src/core/pouls.ts`*

### Le serveur en un seul fichier, démarré par `exec node`
**Contexte** : chaque réveil de l'offre gratuite est un démarrage, et `tsx` y traduisait tout le TypeScript — 0,8 à 1 s de processeur et 40 Mo de plus sur un dixième de cœur ; lancé par `npm start`, le serveur ne recevait pas le signal d'arrêt de l'hébergeur, et l'arrêt propre ne vidait jamais le miroir.

**Décision** : `npm run build` construit aussi le serveur en un fichier (`server/dist/index.mjs`, esbuild, dépendances laissées dans `node_modules`) ; la commande de démarrage de Render est `cd server && exec node dist/index.mjs` ; tout chemin du serveur se compte depuis `SERVEUR`, jamais depuis l'emplacement d'un module.

**Conséquence** : un chemin compté depuis un module casserait dans le paquet sans une erreur — ni quiz livrés, ni modèles, ni réserve du jour — : `exploitation.test.ts` démarre le paquet ; `npm start` reste `tsx`, pour le développement et le repli.

*Fichiers : `server/scripts/empaqueter.ts`, `server/src/racine.ts`, `render.yaml`*

### Un délai de dix secondes sur la base permanente
**Contexte** : une base Turso muette faisait attendre plus de cinq minutes (301 s mesurées) : le démarrage restait suspendu, et vingt requêtes en attente gelaient tout, miroir compris.

**Décision** : chaque aller-retour vers la base permanente abandonne au bout de dix secondes (`DELAI_DISTANT_MS`), et se mesure ; une colonne ajoutée après coup lit le schéma au lieu de prendre tout refus pour « la colonne existe », et une panne pendant ce démarrage l'arrête.

**Conséquence** : une base qui hoquette fait échouer le démarrage — l'hébergeur le relance — au lieu de laisser une colonne absente ou une archive mal rattachée ; en marche, une requête échoue en dix secondes, et le miroir réessaie.

**Ajout du 19 octobre 2026** : le délai du `fetch` n'a pas suffi — en production, le 15 puis le 19 octobre, une lecture n'est jamais revenue, sans une erreur, et derrière un verrou (celui d'un profil, celui du tirage du défi) ou une lecture partagée (la mesure des difficultés de la campagne), elle figeait les duels, les épreuves des sentiers, les séries et le défi jusqu'au redémarrage — le 19, sur quatre démarrages de suite. Vers une base distante, chaque appel est donc borné de bout en bout, cinq secondes au-delà de son aller-retour (`clientBorne`, `MARGE_D_UN_APPEL_MS`) : il échoue comme une base muette, son verrou se libère, et l'appel suivant part d'un client neuf — le client libsql ne lance que vingt requêtes à la fois, et celle qui ne revient pas garderait sa place. Le début de la requête (jamais ses paramètres) part au journal et au relevé de l'heure : la cause, qu'on n'a pas su reproduire, se lira la prochaine fois.

*Fichiers : `server/src/core/distante.ts`*

### Un démarrage de front, et rien d'attendu après l'ouverture du port
**Contexte** : chaque réveil attendait soixante allers-retours en série avant d'ouvrir le port — trois secondes, pendant lesquelles le premier invité regardait une page blanche.

**Décision** : après les comptes, les magasins s'ouvrent ensemble, en treize branches aujourd'hui (`deFront`), et tous finissent avant qu'un échec remonte ; ce qui n'a pas à retarder la première page — l'écriture du démarrage au QG, la lecture de la base de la campagne — part une fois le port ouvert.

**Conséquence** : un magasin qui a besoin d'un autre s'ouvre après lui, dans la même branche ; ce qui relie deux magasins se branche après l'ouverture.

*Fichiers : `server/src/server.ts`*

### Le jeton de la routine : six routes, et pas une de plus
**Contexte** : le serveur ne détient aucune clé d'IA ; une routine Claude Code doit pouvoir lire une consigne et déposer des questions, sans être un animateur.

**Décision** : un seul jeton (`RESERVE_TOKEN`, trente-deux caractères au moins), comparé par empreinte en temps constant, vérifié avant la lecture du corps, ouvre la réserve du quiz du jour, son étiquetage et la base de la campagne ; il n'efface rien, n'ouvre aucune console, et chaque service a le sien.

**Conséquence** : l'étiquetage rend les questions à venir avec leur bonne réponse — le jeton se garde comme un mot de passe, et se change des deux côtés s'il fuit.

*Fichiers : `server/src/quizDuJour.ts`, `server/src/campagne.ts`, `server/src/index.ts`*

### La sauvegarde de chaque nuit : sur GitHub, chiffrée, par un jeton qui ne fait que lire
**Contexte** : la base permanente ne se sauvegardait qu'à la main (`npm run sauvegarde`), et l'historique de Turso ne remonte qu'un jour sur l'offre gratuite. Il fallait l'automatiser sans rien payer (« la sécurité avant tout », le propriétaire, le 18 novembre 2026). Les tâches planifiées de Render sont payantes ; le serveur lui-même a un disque qui s'efface à chaque réveil et un dixième de cœur que la lecture de toute la base gèlerait ; un PC ne sauvegarde que s'il est allumé. GitHub Actions est gratuit pour ce dépôt — mais il est public : tout compte GitHub lit le journal d'une exécution et télécharge ses fichiers, et la base porte les mots de passe hachés, les empreintes de session, la clé privée du rappel du soir et les abonnements des téléphones.

**Décision** : une tâche planifiée de GitHub (`.github/workflows/sauvegarde.yml`), chaque nuit et à la main, qui lance la même commande. Le fichier part compressé puis chiffré pour des clés publiques `age` — la clé privée ne va jamais sur GitHub —, gardé trente jours ; ce que la commande dit, qui nomme la base, part chiffré avec lui. Le jeton vit dans un environnement que GitHub ne donne qu'à `main`, n'est lu que par l'étape de la sauvegarde, et ne peut que lire la base et ajouter une ligne à `qg_sauvegardes` (droits fins de Turso) : la note ne crée plus la table quand elle existe. À côté de lui, rien qu'on n'a choisi : les actions de GitHub par l'empreinte de leur code, les paquets du fichier de verrouillage sans leurs scripts d'installation, aucun cache. Un chiffrement à clé publique plutôt qu'une phrase de passe dans les secrets : un compte GitHub compromis n'ouvre rien.

**Conséquence** : la règle « Sauvegarde ancienne » du QG devient le filet de la tâche — une semaine sans note, elle sonne. Ce qui reste public : l'heure d'une exécution, sa durée, son issue et la taille du fichier chiffré. Chaque sauvegarde lit la base à peu près deux fois au quota de Turso. Perdre la clé privée, c'est perdre toutes les sauvegardes : elle se garde en deux endroits, et une seconde paire peut servir de secours. Au-delà de trente jours, il ne reste que les copies faites chez soi.

*Fichiers : `.github/workflows/sauvegarde.yml`, `server/scripts/sauvegarde.ts`, `server/test/sauvegarde-automatique.test.ts`, `server/test/hrana.ts`*

## Les comptes, la sécurité et le QG

Le détail : [la sécurité](../architecture/securite.md).

### Un compte est un espace, un profil une personne
**Contexte** : un animateur joue aussi ; son espace porte la clé de partition de vingt-trois tables et de toutes les archives, et un même compte servait à la fois de porte et de cloison.

**Décision** : deux tables — `accounts` (l'espace, dont l'`id` ne bouge jamais) et `profiles` (la personne) —, reliées par `accounts.profile_id` ; chaque session de console retient le profil qui l'a ouverte (`auth_sessions.profile_id`), pour que se déconnecter, changer de mot de passe ou perdre l'espace ne ferme que ce que ce profil avait ouvert (invariant 16).

**Conséquence** : ne jamais fusionner les deux tables ; remplacer ou détacher le titulaire demande une preuve fraîche, et jamais depuis une télé branchée.

*Fichiers : `server/src/auth/store.ts`, `server/src/auth/routes.ts`*

### Chacun ouvre son salon depuis son profil
**Contexte** : l'administrateur créait un compte à chaque ami, qui tenait ensuite deux identités — un compte pour animer, un profil pour jouer.

**Décision** : un seul profil par personne ; son espace naît au premier « Créer un salon », sans mot de passe, à une adresse neutre (`s-…`) — les invités entrent par le code à six chiffres —, et les comptes d'avant ont reçu, une fois, un profil au même identifiant.

**Conséquence** : plus de page de création de compte au QG ; une réserve par adresse (cinq salons d'un coup, puis un toutes les six minutes) arrête un script qui remplirait la base d'espaces ; un identifiant déjà pris se rattache à la main (« Rattacher à un profil »).

*Fichiers : `server/src/auth/profilUnique.ts`, `server/src/auth/profileRoutes.ts`*

### Pas d'adresse e-mail : un code de secours
**Contexte** : un profil ne contient qu'un pseudo et de l'expérience ; garder des adresses e-mail, c'était héberger des données personnelles et un service d'envoi pour un jeu de fête.

**Décision** : un code de secours de seize signes, montré une fois à l'inscription, consommé et renouvelé à chaque usage — atomiquement — ; l'administrateur peut en tirer un neuf pour un joueur, jamais un mot de passe provisoire ni un lien.

**Conséquence** : qui perd son mot de passe et son code ne retrouve son profil que par l'administrateur ; le chemin sans compte reste ouvert.

*Fichiers : `server/src/auth/profileRoutes.ts`, `server/src/auth/profiles.ts`, `server/src/profilsAdmin.ts`*

### Une seule réserve d'essais, un verrou par secret
**Contexte** : une réserve par routeur donnait deux fois plus d'essais à qui alternait les portes ; lu avant scrypt et compté après, le verrou laissait passer vingt essais partis ensemble ; sous une seule clé, cinq codes de secours faux fermaient la connexion à qui tapait le bon mot de passe.

**Décision** : une réserve par serveur (`loginBudgetOf`) — vingt essais d'un coup par adresse, puis vingt par minute —, un verrou par secret visé (`compte:`, `joueur:`, `secours:`, `appairage:<session>`), cinq échecs pour un quart d'heure, et un essai en vol compté comme un échec jusqu'à son jugement.

**Conséquence** : une porte de plus qui vérifie un secret puise dans `loginBudgetOf(app)` et juge chaque essai accepté (`failed`, `succeeded`, `abandon`) ; un jeton de 256 bits n'a que la réserve de l'adresse — cinq liens périmés, sous une clé commune, fermaient toutes les activations du serveur.

*Fichiers : `server/src/auth/http.ts`, `server/test/securite.test.ts`*

### La télé se branche par un code court et un jeton secret
**Contexte** : animer depuis son téléphone demandait de taper deux adresses et un mot de passe accentué à la télécommande ; et la télé est souvent celle de quelqu'un d'autre.

**Décision** : la télé affiche six signes, qu'une console déjà ouverte valide ; elle récupère sa session avec un jeton de 256 bits qu'elle seule connaît ; la session dure 24 heures sans glisser, hérite du profil de la console qui l'a validée, et n'administre rien.

**Conséquence** : deviner le code ne rapporte que le droit de céder sa propre session ; « périmé » se dit dans une réponse, pas dans une erreur, pour qu'une coupure du wifi ne jette pas un code déjà validé ; un minuteur coupe la connexion de la télé à l'heure dite.

*Fichiers : `server/src/auth/appairage.ts`, `server/src/sockets.ts`*

### L'administration est gardée d'un bloc, et chaque geste se note
**Contexte** : chaque route posait son `requireAdmin`, et en retirer un ne faisait rougir aucune épreuve — n'importe quel animateur aurait masqué un joueur ou lu les questions à venir.

**Décision** : `requireAccount`, `requireAdmin` et `refuserLesTeles` posés une fois sur `/api/admin`, puis `journaliser`, qui note chaque geste accepté avec la phrase de sa route ; deux tests lisent la liste des routes dans le routeur.

**Conséquence** : une route d'administration de plus est gardée et journalisée d'office, mais doit dire sa phrase (`noterLeGeste`) et être jouée dans `server/test/journal.test.ts`.

*Fichiers : `server/src/api.ts`, `server/src/core/journalDesGestes.ts`, `server/test/admin-seulement.test.ts`*

### Des soirées des autres, le QG ne voit que des chiffres
**Contexte** : l'administrateur doit voir ce qui se joue sur son serveur ; les quiz, les questions, les prénoms des invités et les titres des soirées appartiennent à leurs animateurs.

**Décision** : le direct et le bilan des soirées ne portent que des chiffres (`SoireeDuQg`, `SoireeRangeeDuQg`) — le salon, où en est la soirée, combien d'invités, depuis quand —, et un seul geste sur la soirée d'un autre : clore celle laissée en plan depuis six heures, par le même chemin que l'écran commun (`cloreLaSoiree`).

**Conséquence** : un champ de plus dans ces réponses ne porte jamais de contenu — `server/test/qg.test.ts` et `server/test/qg-soirees.test.ts` relisent les réponses entières.

*Fichiers : `server/src/qg.ts`, `shared/qg.ts`*

### Au QG, un duel classé s'annule tant que l'adversaire ne l'a pas commencé
**Contexte** : la page des duels du QG (`/admin#duels`, choisie sur maquettes le 13 octobre 2026) montre, à côté des duels par jour, des ligues et du classement, les duels classés partis que l'adversaire n'a pas commencés, les plus près d'expirer d'abord : sans réponse, un duel attend sa fermeture, sept jours après son lancement. Le propriétaire y a choisi « Annuler un duel pas joué ».

**Décision** : « Annuler », sur chacun d'eux (`POST /api/admin/duels/:code/annuler`, `CampagneStore.annulerUnDuel`), le ferme tout de suite, comme à son expiration : il ne compte pour personne, et l'adversaire ne peut plus le relever. Le geste passe sous le verrou de l'adversaire, qui ne peut pas le commencer entre la vérification et la fermeture ; commencé de son côté, le duel compte déjà et ne s'annule plus. Ni rouvrir un duel, ni en défaire un joué : la cote se relit des duels joués, et l'administrateur n'en choisit aucun.

**Conséquence** : annuler, c'est poser `ferme_le` à l'instant, rien d'autre — la ligne reste, fermée comme à son expiration, et un duel fermé que l'adversaire n'a jamais commencé ne compte pour personne (`lectureDesDuels`) ; le geste se note au journal du QG sous le profil qui l'avait lancé (« Duel classé annulé avant d'être joué : … »).

*Fichiers : `server/src/core/campagne.ts`, `server/src/campagne.ts`, `client/src/components/AdminDuels.tsx`, `server/test/qg-duels.test.ts`*

### Le QG ne touche aux règles que par le mélange d'un palier
**Contexte** : le QG agit sur le contenu, sur les joueurs et sur l'animation du serveur. Mais l'administrateur voyait sur les vraies épreuves des paliers trop durs, et chaque retouche de `PALIERS` attendait une mise en ligne (« Est-ce que ça serait possible de régler la difficulté des paliers en fonction de ce que je vois ? », le 13 octobre 2026).

**Décision** : les barèmes restent dans le code, à une exception près : le mélange de chaque palier des sentiers, réglé au QG pour les douze sentiers ensemble — seize questions, jamais d'experte —, avec la chance d'un essai estimée sur ce que les joueurs de ce palier trouvent vraiment. Ni le seuil, qui reste dix partout, ni l'expérience, ni un prix.

**Conséquence** : seules les épreuves qui commencent tirent un mélange réglé — une épreuve en cours garde ses questions, un palier validé ne se reprend jamais —, et les joueurs lisent la difficulté d'un palier sur son mélange réglé. Un réglage vit dans `sentier_melanges`, lu au démarrage puis tenu en mémoire ; chacun se note au journal, et « Revenir au mélange d'origine » efface sa ligne.

*Fichiers : `shared/sentiers.ts`, `server/src/core/campagne.ts`, `client/src/components/AdminCampagne.tsx`*

### L'économie se lit au QG, elle ne s'y règle pas
**Contexte** : après les pages des modes, le plan du QG prévoyait celle de l'économie ; mais les confettis ne s'écrivent nulle part — un solde se relit à chaque lecture —, et les étoiles des sentiers comme les ligues des duels ne laissent aucune ligne.

**Décision** : une page à lire, sans un geste (`/admin#economie`, `GET /api/admin/economie`), choisie sur maquettes le 13 octobre 2026 : les confettis gagnés et dépensés, jour par jour, d'où ils viennent (`SOURCES_DE_CONFETTIS` — les dons de l'administrateur y sont une source, « Tes dons ») et où ils partent (`DEPENSES_DE_CONFETTIS`), ce qui circule, les meilleures ventes, les Éclats tombés et les légendaires portés. Chaque source se relit à ses règles — les étoiles datées à l'épreuve qui atteint la note, les ligues au lundi qui paie la semaine. Les prix, les seuils et les barèmes restent dans le code : un choix de produit, dit au propriétaire, jamais un réglage du QG.

**Conséquence** : rien ne s'écrit pour la page ; tous les soldes se relisent une fois par jour, et la page dit l'heure de la lecture ; leur somme vaut celle des soldes des fiches, au confetti près (`qg-economie.test.ts`) — une source ou une dépense de confettis de plus s'y ajoute donc aussi (`economieDepuis`, `partsDesSoldes`). Les légendaires portés ne comptent ni les Divins — le QG n'en dit rien, pas même un compte —, ni les portraits, ni les compagnons.

*Fichiers : `shared/qgEconomie.ts`, `server/src/economie.ts`, `client/src/components/QgEconomie.tsx`, `server/test/qg-economie.test.ts`*

### Les signalements se relisent sur une page, et chaque geste dit ce qu'il en a fait
**Contexte** : les questions signalées se relisaient en bas de deux pages du QG — celle du quiz du jour, qui ne savait que garder, annuler et retirer, et celle de la campagne —, et rien ne gardait ce qui en avait été fait (« Est-ce que j'ai une page de monitoring pour les signalements, me permettant de reclasser la question, la modifier, la supprimer ? », le 14 octobre 2026). Au quiz du jour, chaque joueur répond par la place d'une réponse : corriger le jour joué comme la suite aurait changé ce qu'il avait répondu.

**Décision** : une page, choisie sur maquettes (`/admin#signalements`, « Une page qui remplace les sections »), les deux modes ensemble, avec les mêmes gestes — corriger, reclasser (la catégorie, le sous-thème, la difficulté estimée), retirer, garder, et au quiz du jour annuler ses points pour tous. Corriger une question du jour change sa version de la réserve ; le jour qui l'a posée la prend aussi quand la bonne réponse ne change pas, à la même place (« Même réponse : partout ; autre réponse : pour la suite », `corrigeAussiLeJour`), et une autre bonne réponse règle le jour joué en annulant ses points, dans le même geste. Un reclassement ne vaut que pour la suite. Chaque geste écrit son issue sur les signalements qu'il referme (`issue`, `detail`), dans son propre lot : l'historique de trente jours la relit (« Oui, trente jours, avec l'issue »), et le joueur dont la remarque a servi en est remercié sur son accueil, une fois (« Remercier le joueur »).

**Conséquence** : une question signalée de nouveau revient à relire, sans son issue d'avant ; une issue vide est un signalement relu avant le 14 octobre 2026. Reclasser en campagne se range comme une correction sur place, sous le même identifiant : réponses passées et difficulté mesurée la suivent, et les écussons de chacun ne bougent pas. Le merci se lit dans le lot de l'accueil, par un index de chaque table : pas un aller-retour de plus. « Garder » ne remercie personne.

*Fichiers : `shared/qgSignalements.ts`, `server/src/core/jour.ts`, `server/src/core/campagne.ts`, `server/src/qg.ts`, `client/src/components/AdminSignalements.tsx`, `client/src/components/QgSignalements.tsx`, `server/test/qg-signalements.test.ts`*

### Une panne ne se raconte qu'au journal
**Contexte** : une erreur de base ou de code lue à l'écran parle de tables et de chemins du serveur — rien qui aide un invité, tout ce qui renseigne un curieux.

**Décision** : seul un `Error` nu, sans `code`, parle à l'utilisateur (400) ; tout le reste devient « Erreur serveur — réessaie dans un instant », à la route comme au toast de l'écran commun, et son détail part au journal du serveur et au relevé de l'heure du QG.

**Conséquence** : un message fait pour être lu se lève avec `new Error('…')`, court, en français, qui dit quoi faire ; un 404 ou un 409 se répond à la main.

*Fichiers : `server/src/core/http.ts`*

### Les erreurs se trient, et seule la panne d'un mode fait sonner un téléphone
**Contexte** : la page du serveur détaillait chaque erreur de la semaine, mais rien n'y disait « vue », « réglée » ou « sans gravité » : la même liste revenait à chaque visite, et l'alerte rouge de la vue d'ensemble sonnait pour chacune, un hoquet de Turso connu compris (« je trouve que je peux pas très bien manager les erreurs que je vois », le 19 octobre 2026). Le même jour, le quiz du jour et les défis ne s'ouvraient plus en production, et seul un joueur l'a dit : « Je veux bien une notification sur mon téléphone quand une erreur tombe — importante, c'est-à-dire l'indisponibilité d'un mode de jeu ».

**Décision** : une page à elles (`/admin#erreurs`), où chaque erreur se trie — à regarder, réglée, ignorée — et dont seules celles à regarder allument la vue d'ensemble ; le tri vit à part du relevé (`qg_erreurs`) et se relit sur les versions de l'erreur : réglée, elle revient d'elle-même sous une version qui ne l'avait pas vue. Une erreur seule ne sonne pas : une veille en mémoire (`core/veille.ts`) lit chaque route et chaque message du temps réel, et un mode tombe quand une de ses sources échoue trois fois en dix minutes, et plus souvent qu'elle ne réussit ; il est rétabli quand chacune a réussi de nouveau, sans un échec pendant un quart d'heure. La panne, puis le retour, sonnent sur les téléphones de l'administrateur — le Web Push du rappel du soir, sous ses clés, sur un abonnement à part (le service worker enregistré sous `/admin`). Les plantages du client et le courriel, proposés, n'ont pas été retenus.

**Conséquence** : une panne dite se garde jusqu'à son retour (`qg_pannes`) : la mise en ligne de la réparation est un redémarrage, et le serveur neuf dit « Rétabli ». Les modes tombés ensemble se disent dans une notification — une base muette les fait tous tomber —, sans un prénom ni un message d'erreur. Un téléphone se montre par son empreinte, jamais son adresse, et ne tient à aucune session : une session du QG qui expire ne fait pas taire une panne. Le rappel du soir reste la seule notification d'un joueur.

*Fichiers : `shared/triDesErreurs.ts`, `shared/pannes.ts`, `server/src/core/veille.ts`, `server/src/core/alertes.ts`, `server/src/erreursDuQg.ts`, `client/src/components/QgErreurs.tsx`, `client/src/alertesDuQg.ts`, `server/test/qg-erreurs.test.ts`*

## La page

Le détail : [le client](../architecture/client.md).

### Une adresse se lit une seule fois, des deux côtés
**Contexte** : le client choisissait sa page, le serveur son statut, chacun à sa façon — et l'un ouvrait ce que l'autre déclarait introuvable.

**Décision** : `parseRoute` (`shared/adresses.ts`) range toute adresse en cinq sortes ; le client y choisit sa page (`client/src/main.tsx`), le serveur son statut et ses balises (`decrirePage`). Pas de routeur : changer de page, c'est charger une page ; les écrans d'une page vivent dans le fragment.

**Conséquence** : une page de plus se déclare dans `ACCOUNT_PAGES`, que le typecheck propage à `ACCOUNT` et `TITRES` — mais pas à `RESERVED_SLUGS`, qu'un test y force (`server/test/portes.test.ts` : `duels` y a manqué jusqu'au 9 novembre 2026). Un dossier servi avant la page s'y tient encore à la main.

*Fichiers : `shared/adresses.ts`, `shared/space.ts`, `client/src/main.tsx`, `server/src/core/apercus.ts`*

### Le serveur habille la page, il ne la rend pas
**Contexte** : toutes les adresses rendaient le même HTML en 200 — un lien collé dans une messagerie ne montrait rien, une adresse inconnue passait pour une page, la seconde qui suit le scan disait « Chargement… » sur un écran noir, et la page attendait son code pour demander ses données.

**Décision** : `servirPage` pose le statut et les balises d'aperçu (`decrirePage`, `habillerPage`, jamais un prénom), le nom de la soirée (`pageDEntree`), les données de départ (`prechargerDonnees`) et l'attente déjà écrite (`ecrireAttente`) ; React prend la main sans rendu côté serveur.

**Conséquence** : rien de cela sous `npm run dev` ; et une donnée préchargée doit être demandée à l'ouverture, par tout visiteur, à l'adresse exacte — le navigateur rend la réponse préchargée sans regarder son âge.

*Fichiers : `server/src/server.ts`, `server/src/core/apercus.ts`, `server/src/core/page.ts`, `shared/depart.ts`*

### Pas de `lazy` : le code de la page avant le premier rendu, le reste à la demande
**Contexte** : un composant paresseux suspend au moins une fois, même son code déjà en cache, et React retient alors trois dixièmes de seconde ce qui sort de l'attente : un joueur qui revenait attendait 120 à 265 ms de plus, la grille du profil paraissait 350 ms plus tard.

**Décision** : `main.tsx` charge le code de la route avant un rendu unique ; ce qui ne sert qu'après le premier écran passe par `aLaDemande`, qui rend tout de suite un module déjà là.

**Conséquence** : chaque chemin doit rester léger — ce qu'il ne télécharge pas, `server/test/medaillons.test.ts` le vérifie, et un import statique de plus suffit à l'y remettre.

*Fichiers : `client/src/main.tsx`, `client/src/aLaDemande.ts`*

### L'entrée paraît avant la liaison temps réel
**Contexte** : la poignée de main et deux échanges coûtaient une demi-seconde en 4G, une seconde en 4G lente, sur la page que toute la salle ouvre en même temps ; et « Connexion perdue » clignotait sur chaque téléphone qui scannait.

**Décision** : `/s/<espace>/entree.json` sert ce que `party:watch` dirait, préchargé avec la page ; l'entrée s'en sert quand le téléphone n'a rien à reprendre (`entreeUtilisable`), et le bandeau de coupure attend la première liaison.

**Conséquence** : un jeton attend toujours sa re-présentation — la fiche du serveur fait foi (invariant 9) —, et une fin de soirée gardée passe d'abord.

*Fichiers : `shared/depart.ts`, `server/src/server.ts`, `client/src/views/PlayerApp.tsx`*

### L'entrée est un écran de connexion, mais passer est un bouton
**Contexte** : les champs en tête, puis « ou », puis le reste ne se comprenaient pas d'un coup d'œil ; trois champs à la création troublaient — lequel la salle verrait-elle ? — ; et le clavier ouvert d'office poussait le bouton hors de l'écran.

**Décision** : trois gros boutons de même taille, « Jouer sans compte » d'abord et en accent ; les champs ne viennent qu'avec le choix, sans `autoFocus` ; un profil naît d'un prénom et d'un mot de passe, l'identifiant s'en déduit (`IdentifiantDiscret`). Le prénom et l'avatar retenus sur un téléphone valent « entrée déjà vue » : un écran de connexion qu'on repousse deux fois devient un péage.

**Conséquence** : le chemin anonyme reste le premier ; `server/test/connexion-claire.test.ts` garde l'ordre et le format des boutons, « sans défiler en 360 × 640 » se regarde à l'écran.

*Fichiers : `client/src/components/Entree.tsx`, `client/src/components/ProfilForm.tsx`, `client/src/components/IdentifiantDiscret.tsx`, `client/src/state.ts`*

### Pas d'`Intl` avant le premier écran
**Contexte** : le premier formateur `Intl` d'une page charge les données du français — 94 ms au processeur d'un téléphone moyen, sur l'accueil d'un profil —, et, retiré d'un endroit, il passe au suivant.

**Décision** : un nombre s'écrit à la main (`formatNumber`, le texte même de `toLocaleString('fr-FR')`), l'accueil reçoit le jour de Paris du serveur, et les formateurs de `shared/jour.ts` ne naissent qu'à leur première lecture.

**Conséquence** : `server/test/typographie.test.ts` compare `formatNumber` à `toLocaleString` sur des milliers de nombres ; les dates des pages d'animateur (`client/src/format.ts`) peuvent garder `toLocaleDateString`.

*Fichiers : `shared/typographie.ts`, `shared/jour.ts`*

### Le service worker ne fait que la notification
**Contexte** : installé par l'application, un service worker couvre toute l'origine, onglets compris : un cache servirait une vieille application à toute une salle, un `fetch` qui échoue ferait une page blanche.

**Décision** : `client/public/sw.js`, écrit à la main hors du paquet, affiche le rappel du soir, ouvre sa page au toucher et rend au serveur l'abonnement que son service renouvelle — ni cache, ni requête interceptée —, inscrit seulement par l'application installée qui prépare le rappel.

**Conséquence** : pas de mode hors ligne ; l'application est toujours celle que le serveur sert, à jour à chaque ouverture.

*Fichiers : `client/public/sw.js`, `client/src/rappel.ts`*

### Le navigateur ne garde qu'une commodité, toujours sous try/catch
**Contexte** : des cookies bloqués, le navigateur intégré d'une messagerie, Safari en navigation privée lèvent une exception à la moindre écriture : un stockage refusé au chargement d'un module donnait une page de jeu noire, et « Rejoindre la soirée » restait grisé alors que le serveur avait inscrit l'invité.

**Décision** : tout ce qui compte est au serveur ; l'appareil ne garde que de quoi se re-présenter et des préférences, chaque accès sous `try/catch` (`writeSafe`), une clé par espace ou par profil quand elle en dépend.

**Conséquence** : un stockage refusé ne coûte que la mémoire : un rafraîchissement ramène à l'entrée ; rien ne le vérifie partout, une clé de plus se relit à la main et rejoint la table de `docs/architecture/client.md`.

*Fichiers : `client/src/state.ts`, `client/src/main.tsx`*

## L'expérience et les récompenses

Le détail : [les récompenses](../produit/les-recompenses.md).

### L'expérience se mérite, et ne redescend pas en cours de soirée
**Contexte** : cinquante points pour une question jouée faisaient presque la moitié d'une soirée ; sous des seuils de trois ou quatre joueurs, les petites tablées ne gagnaient rien ; et recalculée d'un quiz à l'autre, l'expérience redescendait en silence.

**Décision** : rien pour la présence, rien seul — tout se gagne dès deux joueurs, et ce sont des seuils de questions (cinq pour le podium d'un quiz, quinze pour celui de la soirée) et un podium à une marche de moins que la salle qui ferment les parties fabriquées ; ce qu'un quiz rapporte se crédite à son verdict et ne bouge plus, et le podium de la soirée, l'assiduité et les trophées — hauts faits, prix, étapes des pistes, ces dernières en dernier — ne se décident qu'à la clôture, en un lot ; la ligne `(profil, soirée)` est remplacée, jamais ajoutée.

**Conséquence** : on recrédite sans payer deux fois ; une soirée jouée seul reste dans l'historique mais ne compte ni pour la carrière, ni pour l'Éclat (`soireeQuiCompte`) — dix « soirées » d'une question faisaient un légendaire ; un prix ne rapporte jamais d'expérience, un podium si.

*Fichiers : `shared/profil.ts`, `server/src/core/progress.ts`, `server/src/core/space.ts`*

### Les récompenses se dérivent des journaux, et l'historique se relit
**Contexte** : un barème ou un haut fait qui change laissait les soirées passées sous l'ancien.

**Décision** : tout ce qu'une soirée rapporte se déduit de ses journaux par des fonctions pures, archives comprises ; `VERSION_BAREME` monte à chaque changement, et `recalculerHistorique` relit l'historique au démarrage, avant d'ouvrir le port. Une version s'écrit en entier — liée en flottant, elle n'était jamais « du jour » et tout se relisait à chaque réveil ; une base injoignable fait échouer le démarrage plutôt que de passer des archives pour illisibles.

**Conséquence** : une amélioration profite aux soirées passées — un durcissement aussi : il reprend ce qu'elles ne donnent plus, titre, vitrine et légendaire compris. Le quiz du jour et la campagne ont leurs propres versions, qui n'ajoutent que.

*Fichiers : `server/src/core/recalcul.ts`, `server/src/auth/profiles.ts`*

### Durcir un légendaire ou la courbe ne reprend rien
**Contexte** : légendaires et niveaux se relisent à chaque lecture : relever un seuil reprenait le légendaire qu'on portait, et durcir la courbe — à 25, le joueur médian passait niveau 10 en six soirées — faisait redescendre de niveau, finitions comprises.

**Décision** : une règle qui se durcit ajoute une entrée à `DURCISSEMENTS` ou à `COURBES_D_AVANT`, sous un drapeau neuf, et n'en modifie jamais une ; au démarrage, chacun retient ce qu'il avait (`profile_legendaires`, `profile_niveaux`) ; tout niveau passe par `niveauDuProfil`.

**Conséquence** : ce qui était gagné reste tant que la règle d'alors le donne — une soirée retirée l'emporte encore. Un niveau gardé au-dessus de la courbe gelait toute montée (2 500 points gardaient le niveau 11, le douzième en demandait 7 260) : un rattrapage unique a versé ce qui manquait, dans une ligne jamais recalculée.

*Fichiers : `server/src/auth/profiles.ts`, `shared/profil.ts`*

### Un légendaire se mérite sur la durée, et se mesure
**Contexte** : tombés d'un seul haut fait, la plupart se gagnaient au premier soir.

**Décision** : des hauts faits répétés sur des soirées, des jours ou des séries différents, ou les étapes d'une piste — une vingtaine de quiz au premier de la bande, mesurés par `calibrage.ts` sur des bandes d'amis simulées ; une seconde voie au quiz du jour pour neuf d'entre eux, une voie « toutes » pour deux. Ni achat ni accélération.

**Conséquence** : un seuil se change en mesurant d'abord, et en ajoutant une entrée à `DURCISSEMENTS` ; le calibrage ne simule que des soirées, et ce qui se gagne ailleurs s'estime.

*Fichiers : `shared/legendaires.ts`, `server/scripts/calibrage.ts`*

### La rareté se mesure, elle ne se décrète pas
**Contexte** : l'expérience disait mal la rareté — L'Oracle paie 50, et trois joueurs sur quatre l'ont —, et la rareté de l'étagère se tait sous dix profils.

**Décision** : la carte range ses trois plus beaux sur `PART_DES_JOUEURS`, la part mesurée par `calibrage.ts` en moyenne de trois formats — à deux quiz par soirée, le Triplé est impossible —, estimée pour le quiz du jour et la campagne ; l'étagère dit la part des profils non suspendus (`rareteDe`), qui bouge avec la population.

**Conséquence** : un haut fait de plus prend sa part dans `PART_DES_JOUEURS`, sinon il ne paraît jamais sur une carte (`hautsfaits.test.ts` la réclame).

*Fichiers : `shared/hautsfaits.ts`, `shared/badges.ts`*

### L'Éclat : la même chance pour tous, une fois par soirée
**Contexte** : il fallait une récompense où le premier et le dernier de la salle soient à égalité ; tiré à chaque crédit, chaque quiz aurait donné une chance de plus ; et sous un légendaire, il tombait sur l'emoji caché que personne ne voyait.

**Décision** : un tirage par soirée qui compte (1/40), par partie du jour finie (1/40), par tentative finie du défi de la semaine (1/20) — le calendrier y tient lieu de garde-fou, d'où ni séries, ni sentiers, ni duels — sur ce qu'on porte, l'emoji sous un Divin.

**Conséquence** : un Éclat est définitif et ne part qu'avec sa soirée ; un test qui compte l'expérience au point près neutralise `ProfileStore.tirageEclat`.

*Fichiers : `server/src/core/space.ts`, `shared/profil.ts`, `shared/legendaires.ts`*

### Les Divins se taisent
**Contexte** : un récit lu dans le code d'une page en dirait presque autant que la règle.

**Décision** : leurs règles et leurs récits vivent au serveur seul, dans `server/src/core/divins.ts` ; `shared/divins.ts` n'a que la clé et le nom ; ni jauge, ni progression, ni ligne d'étagère, ni compte de badges ; le récit ne va qu'au porteur.

**Conséquence** : `divins.test.ts` vérifie qu'aucun fichier de `client/` ou de `shared/` n'importe ce module ni ne recopie un récit, et que la documentation n'écrit pas leurs règles ; la documentation dit qu'ils existent, leurs noms et comment ils s'annoncent, rien de plus.

*Fichiers : `server/src/core/divins.ts`, `shared/divins.ts`, `server/test/divins.test.ts`*

### Les Divins quittent les soirées
**Contexte** : le 21 novembre 2026, aucun profil de la production n'en tenait un — quarante-deux profils, cinquante-quatre soirées, relevés en lecture seule. Cinq sur six ne descendaient qu'à la clôture d'une soirée, et leurs règles demandaient une salle que les soirées n'ont pas ; or la soirée est faite pour jouer ensemble, et l'essentiel du jeu se passe hors d'elle — le quiz du jour, le défi de la semaine, la campagne. Le propriétaire a posé deux bornes : aucune règle que quelqu'un tienne déjà, et rien qui dépende des autres — ni rang, ni salle.

**Décision** : les six gardent leur nom et leur bijou, et changent de règle : chacun descend sur une partie jouée seul, jugé sur ce que son joueur a fait lui-même, à un seuil posé juste au-dessus de ce que la production avait vu de mieux. Descendu, il se range une fois, sous la partie qui l'a fait descendre (`ProfileStore.ranger` : une seule ligne par Divin et par profil), et sa fin l'annonce par la même carte dans chaque mode (`DivinDescendu.tsx`). Plus rien d'eux ne se juge à la clôture d'une soirée ni au recalcul de l'historique.

**Conséquence** : `VERSION_BAREME` ne les connaît plus — durcir une règle de Divin ne reprend rien, sa ligne est rangée —, et une règle qui change vaut pour les parties à venir : le quiz du jour relit ses jours sous `VERSION_DES_JOURS`, le défi rattrape à sa clôture, un maître rejoué rattrape le sien. Personne n'en tenait : rien n'a été repris, et aucune version n'a monté. La clôture d'une soirée garde de quoi en annoncer un, qui ne sert plus.

*Fichiers : `server/src/core/divins.ts`, `server/src/core/jour.ts`, `server/src/core/campagne.ts`, `server/src/auth/profiles.ts`, `client/src/components/DivinDescendu.tsx`*

### Douze Divins de plus, leur règle avant leur bijou
**Contexte** : six Divins ne couvraient qu'une part des modes où l'on joue seul. Le propriétaire en a retenu douze de plus, triés avec lui sur une centaine d'idées (le 21 novembre 2026), sous les deux mêmes bornes : personne ne tient la règle le jour où elle arrive — chacune rejouée sur la production, en lecture seule, avec la vraie fonction du serveur —, et rien qui dépende des autres.

**Décision** : chaque règle est une fonction pure de `core/divins.ts`, à qui son mode apporte des faits — la fin d'une série, d'une révision, d'un duel, d'une épreuve, d'une traversée du Cabinet, d'une partie du jour. Ce qui se juge d'un mode à l'autre passe par le magasin des profils, seul à tout voir (`ProfileStore.divinsAuDela`) : la partie qui finit lui dit ce qu'elle vient de faire, et il ne relit le reste que si elle y ajoute quelque chose. Le Cabinet n'importe toujours ni la campagne ni les règles : il passe des faits par sa porte (`PorteDeLaCampagne.traverseeGagnee`), la campagne juge. Celui qui a lancé un duel classé n'en apprend l'issue qu'en ouvrant sa page : c'est cette première lecture qui juge ce qu'elle fait descendre, et la carte du verdict l'annonce. **Un Divin que le catalogue ne nomme pas ne se range pas** (`ProfileStore.divinAuCatalogue`) : sans nom ni bijou, il ne se montrerait nulle part. Les douze règles sont donc livrées endormies, et s'éveillent d'elles-mêmes le jour où leur bijou est peint et leur nom ajouté à `shared/divins.ts`.

**Conséquence** : une règle tenue pendant qu'elle dort ne perd rien — tenue encore à la partie suivante, elle descend alors ; un exploit d'une seule partie passé entre-temps, lui, n'est pas rattrapé. La page d'un duel écrivait déjà à sa première lecture (`vu_le`) : elle range aussi, et ne se précharge toujours pas. Chaque règle a son épreuve sur un serveur jetable (`divins-campagne.test.ts`, `divins-duels.test.ts`, `divins-au-dela.test.ts`, la section 4 de `divins.test.ts`) : jouées avant le réveil, elles ont trouvé cinq raccourcis ou oublis du câblage — le piège « Un juge de Divin se relit contre quatre raccourcis » (`.claude/rules/recompenses.md`).

**Le réveil** : les douze bijoux ont été peints le 22 novembre 2026 (0,92 $, le Panthéon deux fois), la planche validée par le propriétaire, et le catalogue en nomme dix-huit depuis. L'une des douze règles a changé avant de s'éveiller : celle d'abord retenue pour le Cabinet ne se pouvait pas telle quelle, et le propriétaire en a choisi une autre parmi quatre, mesurées sur les traversées de la production.

*Fichiers : `server/src/core/divins.ts`, `server/src/auth/profiles.ts`, `server/src/core/campagne.ts`, `server/src/core/jour.ts`, `server/src/core/cabinet/magasin.ts`, `server/src/core/porteDeLaCampagne.ts`*

### Les Divins s'habillent, à leur façon
**Contexte** : un Divin ne prenait ni finition ni bordure de ligue — « il a sa propre lumière ». Le propriétaire, les dix-huit peints (le 22 novembre 2026) : « C'est pas un peu dommage de ne pas pouvoir mettre les finitions / bordures etc. dessus ? ». Une maquette, rendue avec les vrais composants (`retours/2026-11-22/divins-habilles/`), a montré trois choses : la bordure telle quelle lui va, mais il ressemble alors à n'importe quel médaillon bordé ; la lumière d'une finition ajoutée à ses rayons se brouille ; et le halo d'un métal trace un cercle autour d'un bijou qui n'est pas rond. Dans un classement, sans rien autour, il était le plus petit avatar de la liste.

**Décision** : il s'habille, mais pas comme un emoji. Sous une bordure de ligue il est **en gloire** : ses rayons passent derrière elle et en sortent entre les feuilles, à sa couleur, et le bijou grandit un peu pour passer par-dessus son fil. Un métal — Argent, Or, Holo — **teinte sa lumière** au lieu de l'entourer. Une lumière du 15 au 50 **prend la place** de ses rayons. Et rien de tout cela ne s'impose : en « Auto », il garde sa propre lumière — seule une finition que son joueur a épinglée l'habille (`finitionSur`, une règle pure que lisent le serveur et l'essai de la loge). Ni Éclat ni matière : un filtre de couleur sur un bijou peint lui ferait perdre ses émaux. Pas de bordure réservée aux Divins : son métal dit la ligue, et cette information reste.

**Conséquence** : le serveur ne dit plus la plus belle finition d'un porteur de Divin, mais `mat` tant qu'il n'en a épinglé aucune — une finition épinglée avant que le Divin ne descende s'applique dès qu'il le porte ; la loge le montre, et « Auto » lui rend sa lumière. Personne ne tenait de Divin en production ce jour-là : rien n'a changé pour personne. Dans une liste, rien ne bouge : la bordure et le bijou, sans gloire. Sur l'Ivoire, sa lumière s'assombrit pour se lire ; les autres thèmes clairs ne sont pas traités, comme pour la lumière des finitions. L'invariant 21 dit désormais « ni Éclat ni matière ».

*Fichiers : `shared/profil.ts`, `client/src/components/Divin.tsx`, `client/src/components/Avatar.tsx`, `client/src/styles.css`, `server/src/auth/profiles.ts`, `shared/loge.ts`*

### La lumière d'une finition s'ajoute à celle d'un Divin
**Contexte** : le 1er décembre 2026, le propriétaire : « Les rayons lumineux du divin de Ben en prod n'apparaissent plus sur la carte du joueur, c'est normal ? ». Ben avait épinglé Orage avant que l'Arbre-Monde ne descende sur lui : la lumière prenait la place de sa gloire, et sous sa bordure des maîtres, Orage perdant son anneau électrique, il ne restait qu'un nuage bleu ; sur la carte, la lumière faisait aussi rapetisser l'avatar d'un tiers. « Je trouvais les lumières du divin vraiment jolies. » La planche de l'Arbre-Monde (`retours/2026-12-01/divins-et-lumieres/`) a montré quatre pistes : aujourd'hui, les deux, les deux à sa taille, la gloire teintée de la couleur de la lumière.

**Décision** : « les deux, à sa taille » — ses rayons, sa gloire et ses étincelles restent sous une lumière épinglée, qui s'ajoute à eux, et sur la carte la lumière ne le fait plus rapetisser. Le brouillage de la maquette du 22 novembre venait des rayons courts du bijou, sans bordure ni gloire ; en gloire, les deux se lisent. Écartée, la gloire teintée : propre, mais une lumière gagnée au niveau 35 n'y était plus qu'une couleur.

**Conséquence** : ce qui est chargé l'est un peu plus — sous Prisme, les Abysses ou le Disco, l'atmosphère de la lumière et la gloire se mêlent ; dans une liste, rien ne change (ni gloire ni rayons). « Auto » garde sa propre lumière seule.

*Fichiers : `client/src/components/Avatar.tsx`, `client/src/styles.css`*

### Un Divin dit son nom, et rien d'autre
**Contexte** : un Divin pas encore descendu ne disait rien de lui, pas même son nom — « Un Divin, inconnu » dans l'album, « Pas encore descendu » dans la salle du classement des collections. Son nom n'apparaissait que lorsque quelqu'un en tenait un ; personne n'en tenait en production (le 22 novembre 2026), et les joueurs ne voyaient que dix-huit voiles identiques : rien à désirer, rien à chercher.

**Décision** : chacun dit son nom sous son voile — sous sa case et en tête de sa fiche dans l'album, sous son voile dans la salle. Le propriétaire : « J'aime bien que le nom donne un indice justement. » Le nom est une énigme, pas une recette : il peut orienter, il ne dit ni où, ni combien. Tout le reste demeure caché — le bijou, le récit, le mode où il se gagne, toute jauge.

**Conséquence** : rien de neuf ne quitte le serveur — les noms étaient déjà dans le catalogue que la page télécharge (`shared/divins.ts`) et dans la documentation. L'invariant 21 ne change pas : les règles et les récits restent dans `core/divins.ts`. Un nom de plus se choisit donc en sachant qu'il sera lu avant que personne ne l'ait.

*Fichiers : `client/src/components/AlbumDesAvatars.tsx`, `client/src/views/Collectionneurs.tsx`, `client/src/components/Divin.tsx`, `client/src/styles.css`*

### Le Sphinx de l'accueil
**Contexte** : le propriétaire, le 24 novembre 2026 : que, parfois, quelqu'un vienne parler aux joueurs les plus actifs sur leur accueil, une énigme à résoudre qui fasse découvrir une partie de la phrase d'un Divin — « que les joueurs se disent ouaaah ! […] et qu'ils comprennent de quoi on parle, parce que pour la plupart les Divins ça ne veut rien dire ». Une maquette, quatre-vingt-quinze énigmes d'un recueil de 1858 (domaine public, transcrit sur Wikisource) résolues à l'aveugle par deux joueurs simulés, et un plan dont il a accepté chaque recommandation (`retours/2026-11-24/le-sphinx/`). Or la phrase d'un Divin, c'est sa légende : elle en dit presque autant que la règle, et l'invariant 21 la gardait au seul porteur.

**Décision** : **la légende quitte le serveur mot à mot.** Parfois — un habitué, quatre jours joués sur les sept derniers, une chance sur trois par jour, figée à la première lecture —, le Sphinx propose une énigme ; résolue, elle souffle un mot caché de la phrase du **Divin du moment**, le même pour tout le serveur : le premier d'un ordre écrit dans le code dont tous n'ont pas trouvé chaque mot, d'abord celui dont la règle se tente le plus facilement, pour qu'une phrase dévoilée fasse vite descendre un premier Divin. D'abord un mot que personne n'a encore. Chacun voit ses mots, la forme des autres — un trait par lettre —, les petits mots offerts — trois lettres ou moins, **jamais un nombre**, qui donnerait un seuil —, et combien tous en ont trouvé, jamais lesquels : pour lire la phrase entière, il faut se parler. Reconstituée par tous, elle se montre entière à chacun, et le Sphinx passe au Divin suivant. Les énigmes vivent au serveur (`server/content/sphinx/`), leur réponse ne part qu'une fois la visite close. Trois essais, une réponse qui brûle n'en coûte pas. Tout se dérive des visites (`profile_sphinx`) : rien d'écrit à côté, pas même le Divin du moment. Une page de plus dans la maintenance, née « bientôt » : ses testeurs d'abord. L'invariant 21, réécrit :

> **Les règles des Divins ne quittent jamais le serveur, et leurs légendes ne le quittent que mot à mot.** Elles vivent dans `core/divins.ts` ; ni `shared/` ni `client/` ne l'importent ni n'en recopient une ligne, la documentation non plus (`divins.test.ts` y veille). Le serveur envoie la légende entière au seul porteur du Divin ; à un profil, les mots que le Sphinx lui a soufflés, la forme de la phrase du Divin du moment (la longueur des mots cachés, les petits mots offerts, jamais un nombre), combien tous en ont trouvé — jamais lesquels — et la phrase que tous ont reconstituée. (Le même jour, plus bas : « et, s'il le demande, la phrase que tous ont reconstituée ».)

**Conséquence** : un mot est une connaissance, pas un avantage — ni expérience, ni confettis (invariant 8) ; pour les profils seulement. Le serveur d'abord, sans écran (l'étape 1 du plan), puis les écrans le même jour (l'étape 2) : la visite d'après la maquette validée, chargée à la demande avec sa police pixel et posée par-dessus l'accueil, muette d'office ; l'épingle à côté d'« Entre amis » ; la phrase du Divin du moment dans l'album, à tout profil (`docs/produit/le-sphinx.md`). Restent le QG et l'ouverture aux testeurs. Les photos des écrans ne montrent que des énigmes que le propriétaire a vues, et une phrase inventée à la place de chaque légende — une option du banc que la mise en ligne ne pose jamais. L'ordre des Divins dit son pourquoi dans `core/sphinx.ts`, jamais ici. Les énigmes que le propriétaire connaissait déjà comptent pour vues sur son profil, une fois. Une page qui ne s'écrit pas dans les pages servies (`DITES_PAR_LEUR_ROUTE`) : la ligne des missions (`MissionsDuJour.sphinx`, lue dans le même lot que le reste) et sa route disent seules s'il passe.

*Fichiers : `server/src/core/sphinx.ts`, `server/src/sphinx.ts`, `shared/sphinx.ts`, `server/src/core/divins.ts`, `server/content/sphinx/enigmes.json`, `server/src/core/missions.ts`, `server/src/auth/profiles.ts`, `shared/maintenance.ts`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`, `client/src/sphinx.ts`, `client/src/components/Sphinx.tsx`, `client/src/components/sphinx.css`, `client/src/components/PhraseDuDivin.tsx`, `server/test/sphinx-ecran.test.ts`, `server/scripts/rendu-sphinx.ts`*

### Une phrase retrouvée par tous ne s'impose plus, et s'annonce
**Contexte** : le même jour, le QG fait (« Le Sphinx de l'accueil », plus haut), le propriétaire : une joueuse veut avancer à son rythme. Une phrase reconstituée par tous se montrait entière à chaque profil, même à qui n'en avait trouvé que deux mots — la décision 2 du plan (« une phrase reconstituée par tous se montre-t-elle à tous ? ») restait ouverte, et son annonce à faire.

**Décision** : **la chasse reste commune, le dévoilement devient un choix.** Le texte des mots cachés qu'un profil n'a pas trouvés ne part vers lui que s'il porte le Divin, s'il a trouvé chaque mot lui-même, ou — la phrase reconstituée — s'il a choisi de la lire ; sinon ses mots, les petits mots offerts, la forme, le compte (« 8 sur 8 ») et qu'elle se dévoile à sa demande (`aDevoiler`). Le choix se garde au serveur, pour tous ses appareils et pour de bon — on ne « dé-voit » pas —, dans une ligne à part de ses visites (`lue:<Divin>`, comme une énigme comptée pour vue), que les mots de tous, ses énigmes vues et le Divin du moment ignorent. Le Divin du moment passe toujours au suivant. Le geste : « La phrase est retrouvée : la lire » dans l'album, confirmé, puis ses mots se retournent comme un mot gagné ; et dans la visite, quand le mot soufflé était le dernier qui manquait à tous, le Sphinx le dit et propose « La lire » ou « Pas maintenant ». **L'annonce**, la décision 2 adaptée : une fois, en tête de l'accueil de chaque profil — sa page du Sphinx ouverte pour lui —, « La phrase d'Osiris est retrouvée », grâce aux trois premiers à y avoir trouvé un mot, puis « et N autres » (leurs prénoms tels qu'on les lit, invariant 17), jamais un mot de la phrase ; elle mène à la fiche de l'album, où le choix l'attend. Ce qui a paru, le serveur le retient (`annonce:<Divin>`). L'invariant 21 dit désormais : « et, s'il le demande, la phrase que tous ont reconstituée ».

**Conséquence** : `reconstituees`, dans la réponse de `GET /api/joueur/sphinx`, passe par la même vue par profil : la légende n'arrive plus dans le navigateur de qui ne l'a pas choisie. L'annonce vit dans la carte de l'administrateur qu'on voit une fois (`AnnoncesDeLAdministrateur`), lue dans le même lot que le reste de l'accueil, ses crédits de la mémoire du Sphinx — sans un aller-retour de plus ; couchée en bandeau à la place d'« À la une » : en carte, l'accueil défilait de 190 px en 360 × 640. Elle ne paraît qu'une fois les mots de tous lus sur ce serveur — la ligne des missions, partie avec l'accueil, les lit —, et un mois au plus après la phrase retrouvée. (Depuis le 9 décembre 2026, elle reste jusqu'à ce qu'on la touche : « La phrase retrouvée reste sur l'accueil jusqu'à ce qu'on la touche », plus bas.)

*Fichiers : `server/src/core/sphinx.ts`, `server/src/sphinx.ts`, `server/src/auth/profiles.ts`, `server/src/auth/profileRoutes.ts`, `shared/sphinx.ts`, `shared/profil.ts`, `client/src/components/AlbumDesAvatars.tsx`, `client/src/components/Sphinx.tsx`, `client/src/components/PhraseDuDivin.tsx`, `client/src/components/CarteDeLAdministrateur.tsx`, `server/test/sphinx-annonce.test.ts`, `server/test/sphinx-accueil.test.ts`*

### Les mots des autres s'inscrivent, et l'on sait à qui les demander
**Contexte** : le premier retour de la production, le 24 novembre 2026, au premier jour du Sphinx : « Je vois nulle part où rentrer le mot des autres. » Le Sphinx disait « Comparez vos mots : à plusieurs, vous lirez la phrase entière », et rien dans l'application ne le permettait, ni ne disait avec qui. Le propriétaire : « rendre le truc un peu plus interactif et plus coopératif » — puis, sur deux propositions, « les deux recommandations me vont ».

**Décision** : **un mot qu'on t'a dit s'inscrit sur ton trait, et la phrase dit à qui le demander.** Dans l'album, chaque trait d'un mot caché se touche : on y tape le mot qu'un autre nous a donné. Juste **et déjà trouvé par quelqu'un**, il est appris — à lui pour de bon, en argent à côté de l'or des siens, et il compte pour lire la phrase entière : qui a tous les mots, trouvés ou appris, l'a gagnée en coopérant. Juste mais que personne n'a trouvé, c'est la réponse d'un faux : sans quoi les petits mots et les nombres se devineraient seuls, la forme de la phrase disant leur longueur, et le seuil d'une règle avec eux. Cinq erreurs par jour (`ERREURS_D_INSCRIPTION_PAR_JOUR`) : au-delà, on demande, on ne devine plus. Sous la phrase, ceux qui ont trouvé des mots et combien — jamais lesquels —, ses amis d'abord, un nom se touchant pour sa carte ; ni lui-même, ni un masqué, ni un suspendu. Pour tout profil, habitué ou non : un ami peut lui dire ses mots. Le Divin du moment et les phrases retrouvées seulement — à son rythme, une phrase retrouvée qu'il n'a pas choisi de lire se complète aussi mot à mot.

**Conséquence** : l'invariant 21 dit « ses mots — soufflés par le Sphinx ou inscrits justes ». Un mot appris n'est pas trouvé : une ligne à part (`appris`, son jour `appris:<Divin>:<place>`, sans `mot`), que ni les mots de tous, ni le Divin du moment, ni les crédits de l'annonce, ni la liste de ceux à qui demander ne comptent ; le Sphinx ne le lui souffle plus. Les erreurs d'un jour tiennent dans une autre (`inscrits:<jour>`). `POST /api/joueur/sphinx/inscrire`, sa porte avec la page.

*Fichiers : `server/src/core/sphinx.ts`, `server/src/sphinx.ts`, `server/src/auth/profiles.ts`, `server/src/core/campagne.ts`, `shared/sphinx.ts`, `client/src/components/PhraseDuDivin.tsx`, `client/src/components/AlbumDesAvatars.tsx`, `client/src/components/Sphinx.tsx`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-ecran.test.ts`*

### À qui demander : une ligne, une fenêtre, et ce qui te manque
**Contexte** : le 6 décembre 2026, le propriétaire : « dans la collection, on voit les noms des personnes qui ont des mots mais quand y'en a trop c'est pas du tout pratique, ça serait pas possible de faire plutôt une fenêtre qui s'ouvre pour voir les personnes et aussi en profiter pour ajouter un moyen de voir les personnes qui ont des mots que l'on a pas ? ». Huit noms en pastilles de 44 px prenaient 188 px en 360 × 640, poussaient le mot du Sphinx sous le menu, et « et 15 autres » ne s'ouvrait pas. La maquette (`retours/2026-12-06/qui-a-des-mots/`), puis « Je valide tes recommandations ».

**Décision** : **sous la phrase, une seule ligne ; touchée, une fenêtre qui les montre tous ; et pour chacun, combien de ses mots te manquent.** La ligne — trois visages, combien en ont, combien en ont que tu n'as pas — garde sa hauteur pour trois habitués ou cent ; la fenêtre a deux onglets, « Pour toi » d'office quand quelqu'un a un mot pour lui, et « Tous », qui garde ceux qui n'ont rien de neuf (« déjà à toi ») : on peut leur demander de l'aide. Un prénom se cherche dès dix noms. Préférée à l'entrée dans le mot du Sphinx, qui se lisait après lui et passait sous le menu.

**Conséquence** : le serveur garde les places de chaque trouveur, et n'en fait partir que des nombres — « ce qui te manque » est une différence de deux ensembles comptée chez lui, jamais lesquels (invariant 21). La page du Sphinx ne porte plus qu'un aperçu (`apercuDeQui`) ; la liste entière se lit à l'ouverture de la fenêtre (`GET /api/joueur/sphinx/qui`), et une inscription juste rend l'aperçu refait.

*Fichiers : `server/src/core/sphinx.ts`, `server/src/sphinx.ts`, `server/src/auth/profiles.ts`, `shared/sphinx.ts`, `client/src/components/QuiADesMots.tsx`, `client/src/components/AlbumDesAvatars.tsx`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-ecran.test.ts`*

### Un mot neuf par jour, à tout le serveur
**Contexte** : le 25 novembre 2026, au deuxième jour du Sphinx en production, le propriétaire — une quinzaine de joueurs actifs : « Je veux que ça soit quelque chose qui prenne du temps et pas que ça soit dévoilé rapidement ». Au rythme du plan, chaque habitué résolvant une énigme tous les trois jours environ, six fois sur dix, et chaque énigme résolue soufflant d'abord un mot que personne n'avait, quinze habitués trouvaient trois mots neufs par jour : une phrase de neuf mots en trois jours, les dix-huit en moins de deux mois — et plus vite à chaque joueur de plus.

**Décision** : **un seul mot neuf par jour, à tout le serveur** (`MOTS_NEUFS_PAR_JOUR`). Le premier qui résout son énigme reçoit le mot neuf du jour ; les suivants, un mot que d'autres ont déjà trouvé et qu'ils n'ont pas — le Sphinx le leur dit —, et celui qui les a déjà tous, un neuf quand même. Proposé avec « un tous les deux jours » ; un par jour retenu. Ni moins de visites ni d'énigmes plus dures : ce qu'on joue reste le même, seul le dévoilement ralentit.

**Conséquence** : une phrase prend autant de jours qu'elle a de mots cachés — neuf en moyenne, cinq mois et demi pour les dix-huit —, quel que soit le nombre d'habitués. Les mots neufs, rares, s'échangent : les mots inscrits (la décision précédente) y gagnent. Le compte vit en mémoire, sur le premier instant de chaque mot : deux serveurs d'une mise en ligne peuvent en souffler un de plus ce jour-là. Le premier du jour l'emportant toujours, le plus matinal les avait tous : le lendemain, la même chance pour chaque énigme résolue (« Le mot neuf à chance égale, et chacun finit sa phrase », plus bas).

*Fichiers : `server/src/core/sphinx.ts`, `shared/sphinx.ts`, `client/src/components/Sphinx.tsx`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-ecran.test.ts`*

### Une énigme attend sa fin, et ne surgit que chez qui a joué la précédente
**Contexte** : le même jour, le propriétaire : « si quelqu'un ne veut pas répondre à une énigme, peut-être qu'il n'a pas envie que tous les trois jours en moyenne ça interrompe son passage régulier […] Peut-être qu'il s'en fout de ça. Peut-être alors garder l'énigme pas uniquement la journée mais jusqu'à la résolution ? » Une énigme mourait à minuit : ignorée, elle comptait pour vue sans avoir été jouée — une de moins sur les quatre-vingt-six —, et le Sphinx surgissait de nouveau une ou deux fois par semaine chez qui n'en voulait pas.

**Décision** : **une énigme à la fois, qui attend sa fin**, de jour en jour, ses essais avec elle — résolue, perdue, ou la langue au chat (`visiteEnCours` : sa dernière visite, tant qu'elle n'est pas close, ou finie aujourd'hui) ; une neuve ne se tire qu'ensuite, à la même chance d'un jour sur trois. **La suivante ne surgit que s'il a joué celle d'avant** — une réponse au moins (`laSuivanteSurgit`) — : sinon elle s'épingle sans l'interpeller, relu à chaque lecture, rien d'écrit. La règle ajoutée à la proposition du propriétaire : sans elle, la langue au chat aurait servi à se débarrasser de l'énigme, et la suivante aurait resurgi trois jours plus tard. Et le mot d'une énigme qui a attendu vient du Divin du moment de sa fin (`divinVise`), rangé sous lui : la phrase de sa pose a pu être retrouvée entre-temps. Pas de réglage « Ne plus me proposer d'énigmes » : la règle le fait sans une option de plus.

**Conséquence** : qui n'en veut pas n'est interpellé qu'une fois, puis ne garde que l'épingle ; qui joue garde la surprise à chaque énigme, et peut réfléchir des jours, ou demander à un ami. Le rythme des phrases ne change pas : il tient au mot neuf du jour (la décision précédente), pas au nombre d'énigmes. Une visite d'avant restée ouverte sous la règle de minuit revient si c'est sa dernière, jamais si une autre l'a suivie. Le Sphinx ne promet plus d'heure (« Je reste là jusqu'à minuit » est devenu « touche-moi quand tu voudras l'entendre »), et le QG dit « la tienne, en cours ».

*Fichiers : `server/src/core/sphinx.ts`, `server/src/auth/profiles.ts`, `shared/sphinx.ts`, `shared/qgSphinx.ts`, `client/src/components/{Sphinx,QgSphinx}.tsx`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`, `server/test/qg-sphinx.test.ts`, `server/test/sphinx-ecran.test.ts`*

### Une visite sur cinq, un problème façon TED-Ed
**Contexte** : le 25 novembre 2026, le propriétaire : « Quelque chose que j'adorais c'est “Can you solve this Riddle” de TED-Ed […] Ça serait possible d'avoir ce genre de chose ? » Les vidéos ne se reprennent pas — leurs histoires et leurs textes sont à leurs auteurs —, mais les casse-tête qu'elles mettent en scène sont souvent des classiques bien plus anciens, et une idée n'appartient à personne. Le format de l'énigme ne s'y prêtait pas : une réponse de TED-Ed est souvent une stratégie, qu'un champ de texte ne juge pas. Une maquette, le même jour (`retours/2026-11-25/le-probleme-du-sphinx/`), sur le passeur, le loup, la chèvre et le chou, que tout le monde connaît ; puis ses choix : « Les deux selon problème », « Pas d'indice », « une bonne part et qu'il y en ait assez souvent (1/5 ça serait cool) ».

**Décision** : **une visite sur cinq pose un problème** (`PART_DES_PROBLEMES`), une sorte de pièce de plus dans la réserve (`problemes.json`, serveur seulement) : une petite histoire tirée d'un livre du domaine public et racontée avec nos mots, une **réponse fermée** — un nombre, en trois essais, ou un choix entre trois à cinq cartes, d'un seul toucher (`essaisDe`) —, **sans indice**, puis **sa solution pas à pas**, toujours, que le joueur ait trouvé ou non. Comme une énigme, il attend sa fin, souffle un mot, et sa réponse et sa solution ne partent qu'une fois la visite close. Chacun résolu à l'aveugle avant d'entrer dans la réserve.

**Conséquence** : le moteur, puis le contenu, en deux temps — sans problème dans la réserve, le tirage reste celui d'avant, au hasard près (`choisirLEnigme` ne tire la sorte que s'il y a un choix à faire). Une réponse d'un problème ne brûle jamais ; un mot qui n'est pas un nombre se redemande sans coûter d'essai. Le QG le nomme par son titre et montre son énoncé au toucher, jamais sa réponse. Le contenu : quarante problèmes écrits, puis résolus à l'aveugle par deux joueurs simulés, sans outils ni réponses — un fort, qui raisonne sur le papier et dit si une autre réponse tient, et un ordinaire, en deux ou trois minutes. Le fort les trouve tous ; quatre sont écartés pour une ambiguïté qu'un joueur y a signalée (le Sphinx refuserait peut-être une bonne réponse). **Trente-six retenus**, dix-sept à un nombre et dix-neuf à un choix. La difficulté se mesure comme celle des énigmes — facile quand les deux trouvent, difficile quand le joueur ordinaire se trompe avec assurance —, mais un problème laisse le temps de poser son raisonnement, et le joueur ordinaire n'en a manqué que cinq : l'échelle se serait arrêtée à deux marches. Un problème qu'il trouve et que son auteur jugeait difficile se dit donc moyen — vingt-six faciles, six moyens, quatre difficiles. Les épreuves au banc qui répondent par les réponses du livre posent les énigmes en vers seules : sur la vraie réserve, l'identifiant neuf de chaque profil leur aurait tiré un problème une fois sur cinq.

*Fichiers : `server/src/core/sphinx.ts`, `server/content/sphinx/problemes.json`, `shared/sphinx.ts`, `shared/qgSphinx.ts`, `client/src/components/{Sphinx,QgSphinx}.tsx`, `client/src/components/sphinx.css`, `server/test/passeur.ts`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`, `server/test/qg-sphinx.test.ts`, `server/test/sphinx-ecran.test.ts`*

### Le mot neuf à chance égale, et chacun finit sa phrase
**Contexte** : le 26 novembre 2026, le propriétaire : « le mot du jour tombe toujours quand c'est la première personne […] ça tombe toujours sur celui qui se lève le plus tôt. De plus, j'aimerais que les gens puissent finir tout seuls par dévoiler l'énigme en ayant tous les mots […] avoir le choix de continuer à avoir des mots sur un Divin même si ceux-ci ont déjà été découverts par quelqu'un d'autre. » Le mot neuf du jour (« Un mot neuf par jour, à tout le serveur », plus haut) allait au premier qui résolvait son énigme après minuit ; et une phrase retrouvée par tous, le Sphinx passé au suivant, ne se complétait plus qu'en inscrivant les mots des autres ou en choisissant de la lire. Sur une proposition, « Applique tes recommandations ».

**Décision** : **la même chance pour chaque énigme résolue sur le Divin du moment, à toute heure** (`chanceDuMotNeuf`) : un mot neuf par jour en moyenne, sur le rythme des énigmes résolues ces sept derniers jours (`JOURS_DU_RYTHME`) — cinq par jour, une chance sur cinq —, deux au plus par jour (`MOTS_NEUFS_PAR_JOUR_MAX`), tirée sur la graine de la visite. **Et chacun peut finir lui-même une phrase retrouvée** : « La finir avec le Sphinx » — dans l'album, ou dans la visite au dernier mot qui manquait à tous, à côté de « La lire » — fait souffler à ses énigmes suivantes les mots qu'il n'a pas de cette phrase, jusqu'au dernier ; puis le Sphinx revient de lui-même au Divin du moment, la chasse commune. D'office, le Divin du moment ; une phrase à finir à la fois ; « Revenir au Divin du moment » le défait. Et le Sphinx ne reste plus muet tant qu'une phrase manque : à qui porte le Divin du moment, ou quand toutes sont retrouvées, il finit avec lui la plus ancienne (`divinDuSouffle`) — la proposition disait « qui a déjà tous les mots du Divin du moment », mais les avoir tous, c'est l'avoir retrouvée, et le Sphinx est déjà passé au suivant.

**Conséquence** : sur deux mille jours simulés à cinq habitués résolvant de 7 h à 22 h, 0,98 mot neuf par jour, le quart au premier levé, le cinquième au dernier — le premier les avait tous ; le plafond seul garde un peu d'avance au matin. Les mots d'une phrase déjà retrouvée ne sont jamais neufs : ils ne comptent ni au plafond, ni au rythme, et la chasse commune ne va ni plus vite ni moins vite. Rien d'écrit à côté pour le rythme : les énigmes résolues de ces huit jours se lisent avec les mots de tous, une fois par processus, et se tiennent en mémoire. Le choix d'une phrase à finir est une ligne à part de ses visites (`fil`), effacée quand il revient au Divin du moment ; le verdict dit quand son mot était le dernier qui manquait à tous (`retrouvee`), que la visite ne devine plus. `neufDuJourParti` devient `pasLeMotNeuf`.

*Fichiers : `server/src/core/sphinx.ts`, `server/src/sphinx.ts`, `server/src/maintenance.ts`, `server/src/auth/profiles.ts`, `shared/sphinx.ts`, `client/src/api.ts`, `client/src/components/{Sphinx,AlbumDesAvatars}.tsx`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-ecran.test.ts`*

### Un problème sur trois redoutable
**Contexte** : le 26 novembre 2026, le propriétaire : « C'est possible d'avoir des riddles durs ? » La réserve n'en avait que quatre difficiles sur trente-six, et les problèmes se tiraient aux poids des énigmes en vers — une difficile sur cinq : un habitué en croisait un tous les deux mois et demi, quatre en tout. Sur une proposition, « C'est good ».

**Décision** : **les problèmes ont leurs poids à eux, un tiers de chaque difficulté** (`POIDS_DES_PROBLEMES`) — un redoutable tous les quarante-cinq jours environ chez un habitué ; ses premières visites restent faciles, et les énigmes en vers gardent une difficile sur cinq. **Vingt-six problèmes de plus**, écrits pour être redoutables — logique et déduction, calcul et stratégie, des classiques racontés avec nos mots —, chacun vérifié par un script qui en énumère tous les cas. **Un problème difficile se dit redoutable** dans sa visite (`redoutable`, sa difficulté et rien de sa réponse), et le Sphinx l'annonce à chaque ouverture : « Prends des jours s'il le faut : il t'attendra. »

**Conséquence** : la mesure à l'aveugle a changé de juge. Le joueur ordinaire, qui raisonne deux ou trois minutes, trouvait les vingt-six — les joueurs simulés reconnaissent les casse-tête classiques ; c'est un joueur pressé, une phrase de réflexion au plus, qui départage : il en rate vingt-deux. Redoutable, un problème que le pressé rate et que le joueur fort démontre sans l'avoir dénoué d'un coup : dix-sept ; les neuf autres, moyens. La réserve : soixante-deux problèmes, vingt et un redoutables.

*Fichiers : `server/src/core/sphinx.ts`, `server/content/sphinx/problemes.json`, `shared/sphinx.ts`, `client/src/components/Sphinx.tsx`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-ecran.test.ts`*

### Un Divin descendu se dévoile à tous
**Contexte** : le 6 décembre 2026, le propriétaire : « Quand quelqu'un a obtenu un divin ça ne le découvre pas dans la collection pour tous ? » Non : un Divin descendu ne se montrait peint qu'à son porteur, voilé dans l'album de tous les autres — « pas encore descendu », à l'oreille, alors qu'il l'était —, et seule la salle des Divins du classement des collections le montrait, six heures en retard au plus. Puis : « Si quelqu'un obtient un divin aléatoirement, ça affiche la phrase et l'image. Si via l'énigme on a juste la phrase, ça affiche la phrase. Pour l'avatar il faut que quelqu'un l'obtienne pour qu'il soit dévoilé […] il ne faut pas avoir une énigme sur un divin déjà dévoilé. » Le Sphinx, lui, continuait de faire chercher la phrase d'un Divin que son porteur connaissait déjà entière. Sur une proposition et ses recommandations : « Ok ».

**Décision** : **deux dévoilements.** La phrase retrouvée par l'énigme dévoile la phrase, à la demande — rien ne change. **Un Divin descendu dévoile son bijou et sa phrase** : dans la collection de chacun, peint, le premier qui le garde à son épaule et « Descendu chez Léa, Tom et 2 autres » dans sa fiche — le premier seul, depuis le même soir (« Un Divin ne nomme que le premier sur qui il est descendu », plus bas) ; sa légende à la demande (« Il est descendu : lire sa légende »), comme une phrase retrouvée — la même ligne `lue:<Divin>` —, la page du Sphinx fermée ou non. Il ne compte pas dans « 0 sur 19 », qui dit ce qui est à lui. **Sa première descente s'annonce une fois** sur l'accueil de chacun, à la place d'« À la une », jamais à son porteur ; les suivants ne s'annoncent pas. **Le Sphinx ne cherche plus un Divin dévoilé** : le Divin du moment saute un Divin descendu, et le Sphinx ne finit plus de lui-même la plus ancienne des phrases retrouvées — seulement celle qu'on choisit de finir. Jamais comment, ni où, ni quand : l'annonce dit le jour à minuit, aucun mode ; un masqué du classement ne se nomme pas (« sur un joueur »), un suspendu n'est plus porteur. L'invariant 21, réécrit : « Le serveur envoie la légende entière au porteur du Divin ; à un profil, […] et, s'il le demande, la phrase que tous ont reconstituée ou celle d'un Divin descendu. Des Divins, il envoie les descendus à tous — leur bijou, et chez qui — […] ».

**Conséquence** : sa légende lue, les autres peuvent viser sa règle : le premier a le prestige, les suivants l'ont plus facilement — dans l'esprit du Sphinx, qui ordonne déjà ses Divins pour qu'une phrase dévoilée en fasse descendre un. La liste des Divins descendus vit en mémoire chez les profils (`divinsDescendus`, ses seules lignes `dv:` par l'index des badges), lue du même lot que les mots de tous du Sphinx, tenue à chaque Divin rangé, relue au plus toutes les dix minutes : l'autre serveur d'une mise en ligne range aussi. Le classement des collections refait la fiche du porteur derrière sa descente : sa salle des Divins le montre dès la visite suivante. Trois routes hors de la porte du Sphinx (`/api/joueur/divins`, `/legende`, `/annonce`).

*Fichiers : `server/src/core/sphinx.ts`, `server/src/sphinx.ts`, `server/src/auth/profiles.ts`, `server/src/auth/profileRoutes.ts`, `server/src/core/collectionneurs.ts`, `server/src/server.ts`, `shared/divins.ts`, `shared/sphinx.ts`, `shared/profil.ts`, `client/src/components/AlbumDesAvatars.tsx`, `client/src/components/CarteDeLAdministrateur.tsx`, `client/src/components/AccueilDesRoles.tsx`, `client/src/api.ts`, `client/src/styles.css`, `server/test/voile-des-divins.test.ts`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`*

### Un Divin ne nomme que le premier sur qui il est descendu
**Contexte** : le même soir, le propriétaire : « Pour les endroits où il y a les divins, j'aimerais que ce soit uniquement le premier joueur qui l'a eu qui soit affiché notamment dans la collection mais aussi dans le classement des collections. On peut bien sûr laisser le nombre de divins / icône pour chaque joueur, je parle uniquement de montrer celui qui l'a débloqué. » L'album nommait jusqu'à trois porteurs, puis « et N autres » ; la salle des Divins du classement des collections montrait à l'épaule le mieux classé de ses porteurs — pas le premier —, puis « +N ». Sur une proposition : « Je valide ».

**Décision** : **le premier, lui seul**, partout où un Divin dit chez qui : dans l'album, son avatar à l'épaule et « Descendu d'abord chez 🦊 Léa » dans la fiche ; dans le bandeau et la salle du classement des collections, son avatar et « chez Léa », qui ouvre sa vitrine ; l'annonce de l'accueil le nommait déjà seul. Le premier, c'est la descente la plus ancienne (`divinsDescendus`, dans l'ordre de leur date) parmi les porteurs qui comptent encore : suspendu ou effacé, le suivant devient le premier ; masqué du classement, le Divin se montre peint sans nom (« sur un joueur ») — jamais le suivant à sa place, qui nommerait un deuxième. Sur sa propre fiche, à qui l'a aussi : « Descendu d'abord chez 🦊 Léa », ou « Tu es le premier sur qui il est descendu ». Combien de Divins chacun a — ses pastilles, sa vitrine, le face-à-face, « N descendus sur 19 » — ne change pas.

**Conséquence** : le prestige reste au premier — sa légende lue, les suivants l'ont plus facilement. La page ne reçoit plus les autres porteurs : `GET /api/joueur/divins` n'envoie que `premier` (et `premierCestLui`), le classement des collections un seul identifiant par Divin, qu'il lit de la liste des descentes — tenue en mémoire, à jour dès la descente — plutôt que des Divins de chaque fiche, que le relevé ne refait qu'à son heure. `PORTEURS_MONTRES` s'en va.

*Fichiers : `server/src/core/sphinx.ts`, `server/src/core/collectionneurs.ts`, `shared/divins.ts`, `shared/collectionneurs.ts`, `client/src/components/AlbumDesAvatars.tsx`, `client/src/views/Collectionneurs.tsx`, `client/src/styles.css`, `server/test/voile-des-divins.test.ts`, `server/test/collectionneurs-page.test.ts`, `server/test/collectionneurs-stable.test.ts`*

### La phrase retrouvée reste sur l'accueil jusqu'à ce qu'on la touche
**Contexte** : le 9 décembre 2026, un retour reçu par le propriétaire : l'annonce d'une phrase retrouvée grâce aux énigmes du Sphinx « n'est pas assez visible et devrait rester sur l'accueil tant que l'on n'a pas cliqué dessus ». Elle se retenait dès qu'elle avait paru (« L'annonce », plus haut, le 24 novembre) : sur le téléphone, et au serveur pour tous ses appareils — un accueil passé trop vite, ou une visite du Sphinx ouverte par-dessus, et la nouvelle était perdue. Sur trois questions : la phrase retrouvée seule ; une croix pour la fermer sans passer par l'album ; « étincelle, ça peut attirer l'œil ».

**Décision** : **elle revient à chaque accueil jusqu'à son geste** — « La voir », qui ouvre sa fiche dans l'album, ou sa croix, qui la ferme — sur le modèle de l'annonce de son année : le téléphone ne la retient plus (`seRetientIci`), seul le geste écrit sa ligne `annonce:<Divin>` (`POST /api/joueur/sphinx/annonce`, sous `keepalive` quand la page part derrière). Toujours un mois au plus après la phrase retrouvée. **Une à la fois, la plus récente d'abord** : deux bandeaux qui restent l'un sur l'autre feraient défiler l'accueil ; la suivante vient une fois la première touchée, comme les descentes. Son icône passe du point d'interrogation aux étincelles de « Nouveau », qui luisent (immobiles sous moins de mouvement), et son titre passe à la ligne plutôt que de perdre « retrouvée » à côté de la croix — l'accueil se resserre alors de deux pixels entre ses blocs, comme sous l'affiche d'une nouveauté. La descente d'un Divin, le puits descellé, son année : rien ne change.

**Conséquence** : tant qu'elle n'est pas touchée, elle garde la place d'« À la une », et la descente d'un Divin et son année, qui ne se posent jamais sur un autre bandeau, attendent derrière elle. Le nom d'un Divin à article se dit enfin « la phrase du Lotus Sacré », « de l'Arbre-Monde » (`duNom`, `shared/typographie.ts`) : `deNom`, fait pour les prénoms, écrivait « de Le Lotus Sacré ».

*Fichiers : `client/src/components/AccueilDesRoles.tsx`, `client/src/components/CarteDeLAdministrateur.tsx`, `client/src/components/AlbumDesAvatars.tsx`, `client/src/api.ts`, `client/src/styles.css`, `shared/typographie.ts`, `server/src/core/sphinx.ts`, `server/test/sphinx-annonce.test.ts`, `server/test/sphinx-ecran.test.ts`, `server/test/typographie.test.ts`, `server/scripts/rendu-accueil.ts`*

### Les trois énigmes : une manche pour tous, deux par énigme, un mot pour tous
**Contexte** : le 9 décembre 2026, le bilan de la production, en lecture seule : un noyau d'une dizaine d'habitués se partage sur WhatsApp les mots — 63 inscrits d'un autre contre 32 soufflés, un quart des mots de L'Ange Déchu inscrits moins de douze minutes après leur découverte — et les énigmes — douze posées à deux joueurs, trois résolues du premier coup par le second après que le premier les avait perdues. Le rythme fuyait : un joueur qui savait déjà tous les mots trouvés recevait un mot neuf sans tirage ni plafond, et L'Ange Déchu est tombé en moins de trois jours pour sept mots. Le propriétaire : « Je veux vraiment rendre le truc collaboratif […] à plusieurs on est bien plus fort ». Une première réponse, l'énigme déchirée — une seule énigme pour tous, un morceau chacun (`retours/2026-12-09/l-enigme-dechiree/`) —, a été construite mais jamais mise en ligne : le 12 décembre, le propriétaire a préféré « 3 énigmes et pas 3 morceaux pour avoir le mot à la fin. 2 personnes par énigme qui sont données. On sait qui a la même énigme que soi », un morceau seul ne se résolvant pas.

**Décision** : **une manche de trois énigmes entières pour tout le serveur**, des devinettes et des charades seulement — une facile, une moyenne, une difficile si la réserve le permet, jamais deux qui se donnent leur réponse. **Une énigme se confie à l'arrivée**, jamais d'avance, à tour de rôle : **deux membres le premier jour, un de plus chaque jour, quatre au plus** ; d'abord ceux qui ne sont dans aucune énigme de la manche, ceux qui ont déjà trouvé la leur après — sur une place ouverte depuis la veille —, jamais deux à la fois (le même soir, les places se sont mises à se tirer au sort la nuit : « Le tirage du soir », plus bas). **Trois jours** jusqu'à minuit (heure de Paris), ou tous ses membres à court de leurs trois essais, et le Sphinx la change — une plus facile, aux mêmes membres, sa réponse dite à eux seuls ; la deuxième remplaçante d'une place pas trouvée clôt la manche sans mot. **Les trois résolues, le même mot à tous ses membres**, et la suivante s'ouvre le lendemain. Toutes les énigmes se lisent de la manche, seuls leurs membres y répondent ; ce qu'ils ont tenté se voit, jamais qui a trouvé. Le Sphinx dit chaque nouvelle une fois, à l'accueil — jamais une notification du téléphone —, et la règle, la première fois, sans qu'on puisse passer. Le plan : `retours/2026-12-13/les-trois-enigmes/`, toutes les recommandations acceptées.

**Conséquence** : le rythme est celui des manches, un mot tous les deux à quatre jours ; le Sphinx ne pose plus rien seul à seul (celles encore ouvertes finissent sous leurs règles), et les problèmes quittent le Sphinx — à plusieurs et trois essais chacun, ceux à choisir s'essayaient tous. Deux tables, `sphinx_manches` et `sphinx_manche_enigmes` ; ce que chacun en tient vit dans ses lignes de `profile_sphinx`. Les pièces déjà posées, qui parcourent toutes les lignes du Sphinx, ne se lisent que pour en choisir. Allumées en ligne le 13 décembre 2026, leurs écrans et le rattrapage de l'album faits (`TROIS_ENIGMES_EN_LIGNE` ; le propriétaire : « Oui, allume les trois énigmes ») : le Sphinx ne pose plus de visite seul à seul, celle qui reste ouverte finit sous ses règles ; l'énigme déchirée, ses écrans et son test à l'aveugle sont partis avec elle.

*Fichiers : `server/src/core/troisEnigmes.ts`, `server/src/core/sphinx.ts`, `server/src/auth/profiles.ts`, `server/src/core/missions.ts`, `shared/sphinx.ts`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-pur.test.ts`*

### Deux faciles et une moyenne par manche
**Contexte** : le 14 décembre 2026, au lendemain de l'ouverture des trois énigmes, le propriétaire : « Est-ce que c'est possible d'ajouter plus d'énigmes faciles ? […] Je ne suis pas sûr que l'on soit très fort ». Une manche posait une facile, une moyenne et une difficile, et il fallait les trois pour le mot. Leur difficulté avait été mesurée par des joueurs simulés — facile quand l'ordinaire et le fort trouvent, moyenne quand seul le fort trouve —, et les visites seul à seul de la production disaient ce qu'en font les vrais joueurs : 28 faciles trouvées sur 38, 5 moyennes sur 11.

**Décision** : **deux faciles et une moyenne** par manche neuve (`MELANGE_D_UNE_MANCHE`) ; à court, les plus faciles qui restent — une difficile ne sort plus qu'à défaut des autres. La remplaçante d'une énigme pas trouvée reste plus facile si possible. Une manche ouverte garde ses énigmes. Avec, un lot de contenu à part : des devinettes plus simples, les *Devinettes populaires de la France* d'Eugène Rolland (1877), extraites, résolues à l'aveugle et jugées comme les autres.

**Conséquence** : il restait 64 faciles jamais posées, de quoi tenir une trentaine de manches à deux par manche — d'où les devinettes de Rolland (la décision suivante). Les difficiles ne servent plus guère.

*Fichiers : `server/src/core/troisEnigmes.ts`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`*

### Trouvée par un autre, on la cherche soi-même
**Contexte** : le 16 décembre 2026, le propriétaire : « Par rapport aux énigmes et les personnes qui sont dans la même équipe. J'aimerais que l'on propose soit de résoudre lui-même […] ou alors de révéler le mot à tout moment. Car quelqu'un qui résout une énigme laisse la personne avec elle sans avoir pu réfléchir. Encore plus accentué si c'était le matin et que l'autre n'a pas vu l'énigme. » Jusque-là, la bonne réponse d'un membre close l'énigme pour tous, et le Sphinx disait aussitôt sa réponse aux autres. Deux questions lui ont été posées : jusqu'à quand chercher — « Sans limite », ou tant que la manche est là, ce que la manche suivante, ouverte dès le lendemain matin, rendait court — et avec combien d'essais — ceux qui lui restent, trois neufs, ou sans limite ; il a choisi « Sans limite » et « Ce qu'il lui reste ».

**Décision** : **trouvée par un membre, l'énigme compte pour la manche, et sa réponse attend les autres** : le Sphinx leur dit qu'elle est trouvée — « avant même que tu la voies » s'ils ne l'avaient jamais entendue —, puis propose « La chercher moi-même » ou « Voir la réponse ». Chercher, c'est les essais qui lui restent : juste, il l'a trouvée à son tour ; trois fausses, sa réponse se dit ; « Voir la réponse » est toujours là. Sa part le retient (`trouvee-apres`, `perdue-apres`, `reponse-vue`, `APRES_UN_AUTRE`) ; jusque-là, elle reste telle que la bonne réponse l'a laissée (`saPartApresUnAutre`). **Sans limite** : le tableau tant que la manche est ouverte, puis l'album, sous la phrase du Divin dont sa manche a soufflé le mot, à côté du rattrapage. Rien ne s'y gagne de plus : le mot de la manche est déjà venu, et une réponse après coup ne change ni la manche ni ses comptes. **Une page d'avant reçoit la réponse comme avant** : la page neuve le dit au serveur (`?chercher`, `chercher: true`) — sans quoi une page restée ouverte depuis la mise en ligne lirait une annonce sans sa réponse.

**Conséquence** : trois états de plus pour une part, qui ne sont ni des visites ni des lignes à part ; une lecture de plus dans le lot de la page du Sphinx (ses énigmes à chercher des manches closes), aucun aller-retour de plus. Un menu peut désormais s'ouvrir sur une énigme montrée : le cadre du haut remonte au-dessus de lui (`.sx-en-enigme.sx-avec-menu`). Celui qui a deux énigmes à lui dans la même manche — tiré de nouveau après la sienne trouvée — joue l'ouverte d'abord ; l'autre reste sur sa carte, puis dans l'album.

*Fichiers : `server/src/core/troisEnigmes.ts`, `server/src/core/sphinx.ts`, `server/src/auth/profiles.ts`, `server/src/sphinx.ts`, `shared/sphinx.ts`, `client/src/api.ts`, `client/src/components/Sphinx.tsx`, `client/src/components/sphinx.css`, `client/src/components/RattrapageDuSphinx.tsx`, `client/src/components/AlbumDesAvatars.tsx`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-ecran.test.ts`, `server/scripts/rendu-sphinx.ts`*

### Une difficile de temps en temps, et le Sphinx l'annonce
**Contexte** : le 14 décembre 2026, la manche passée à deux faciles et une moyenne (la décision « Deux faciles et une moyenne par manche »), le propriétaire : « Ça serait possible que juste de temps en temps il y ait une difficile ? Je trouve dommage de ne pas utiliser aussi les difficiles mais je veux que ça soit rarement ». Quatre façons lui ont été proposées — une chance sur quatre, sur six ou sur dix à chaque manche, ou toutes les cinq manches —, annoncée ou en silence. Il a choisi une sur six, et l'annonce ; il demandait si la difficile prendrait la place d'une facile, « si tu penses que c'est trop dur alors on peut faire la moyenne devient difficile ».

**Décision** : **à l'ouverture d'une manche, une chance sur six qu'une difficile prenne la place de la moyenne** (`CHANCE_D_UNE_DIFFICILE`, `MELANGE_AVEC_UNE_DIFFICILE`) — la moyenne plutôt qu'une facile : une facile, une moyenne et une difficile, c'était le mélange qu'il trouvait trop dur la veille. Le tirage se fait sur la graine du rang de la manche (`tirageDeLaDifficile`) : deux serveurs tirent pareil. **Jamais deux manches de suite** : une manche dont la précédente posait une difficile à son ouverture ne tire pas (`avecUneDifficile`) — d'où une manche sur sept à peu près ; écartée, la règle « toutes les cinq manches », que les joueurs auraient vite devinée. Plus une difficile à poser, le mélange de toujours. **Il l'annonce** : sa carte et son énigme se disent « redoutable », à la braise de sa colère, et le Sphinx la nomme en donnant les énigmes — « Cette fois, la troisième est redoutable : je n'en pose qu'une de temps en temps », ou « Et la tienne est redoutable… » —, sa difficulté, rien de sa réponse. Pas trouvée en trois jours, elle est changée comme les autres, pour une plus facile.

**Conséquence** : la manche n° 1, ouverte avec l'ancien mélange, en pose une : la n° 2 n'en tirera pas. Les difficiles reviennent en jeu, une vingtaine jamais posées, de quoi tenir des années à ce rythme. Toute difficile d'une manche se dit redoutable, qu'elle vienne du tirage ou d'une réserve à court.

*Fichiers : `server/src/core/troisEnigmes.ts`, `server/src/core/sphinx.ts`, `shared/sphinx.ts`, `client/src/components/Sphinx.tsx`, `client/src/components/sphinx.css`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-ecran.test.ts`, `server/scripts/rendu-sphinx.ts`*

### Les devinettes de Rolland, et une réponse déjà dite ne revient pas
**Contexte** : le 14 décembre 2026, la manche passée à deux faciles et une moyenne, il restait 64 faciles jamais posées dans le livre de 1858. Le propriétaire avait choisi d'y ajouter des devinettes plus simples, en un lot de contenu à part : les *Devinettes ou énigmes populaires de la France* d'Eugène Rolland (1877), de tradition orale, que le puits lit déjà. Il ne les lit pas : il joue aussi.

**Décision** : **cinquante-deux devinettes de Rolland entrent dans la réserve**, qui passe à 254 pièces — 39 faciles, 13 moyennes. Le livre relu dans le texte de son fac-similé sur l'Internet Archive, 163 candidates extraites, 71 gardées au tri — la réponse du livre présente et juste, rien d'obscur, une langue d'aujourd'hui (une graphie ancienne modernisée) —, puis résolues à l'aveugle par quatre joueurs simulés, deux ordinaires et deux forts, et jugées : 19 écartées, ambiguës, trouvées par personne ou trop dures ; une réponse aussi juste que celle du livre, donnée par un fort, est acceptée. Chaque pièce porte son livre (`recueil` ; les autres prennent celui de la réserve) et son numéro chez Rolland, précédé d'un « R » (sa variante en lettre). Le Sphinx dit d'une devinette qu'elle « se disait déjà en 1877 » — Rolland l'a recueillie, personne ne l'a écrite —, et son fac-similé se lit sur l'Internet Archive. **Une réponse déjà dite ne revient pas** : vingt devinettes de Rolland répondent comme une pièce de 1858 (six paires dans le livre de 1858 seul) ; une pièce dont la réponse a été dite par une pièce vue de quiconque — une manche, une visite seul à seul, l'album — ne se pose plus, en manche neuve ni en remplaçante (`libresDe`), comme une pièce déjà vue.

**Conséquence** : une centaine de faciles jamais posées, de quoi tenir une cinquantaine de manches, un peu moins des sœurs de pièces déjà vues. Vingt de ces devinettes sont aussi au puits, comme trente pièces de 1858 : le propriétaire accepte les redites entre les deux (« ça fera pour tous les joueurs qui n'ont jamais eu le Sphinx »). Les feuilles du test à l'aveugle, les réponses des joueurs et le jugement pièce par pièce restent hors du dépôt, comme pour 1858.

*Fichiers : `server/content/sphinx/enigmes.json`, `server/src/core/sphinx.ts`, `server/src/core/troisEnigmes.ts`, `client/src/components/Sphinx.tsx`, `client/src/components/QgSphinx.tsx`, `server/test/sphinx-pur.test.ts`, `server/test/sphinx-ecran.test.ts`*

### Le tirage du soir : les places des trois énigmes tirées au sort chaque nuit
**Contexte** : le 13 décembre 2026, les trois énigmes allumées, le propriétaire : « On peut pas faire ça aléatoirement ? Pour qui sait qui reçoit l'énigme ? ». Les places allaient aux premiers habitués qui ouvraient leur accueil, à tour de rôle : deux par énigme le premier jour, et qui se levait tôt les prenait — l'avantage du lève-tôt, qu'il avait déjà refusé pour le mot neuf le 26 novembre (« ça tombe toujours sur celui qui se lève le plus tôt »). Trois façons lui ont été proposées : un tirage à chaque passage, un tirage du soir, un tirage à heure fixe ; il a choisi « Tirage du soir ».

**Décision** : **chaque habitué qui passe sur son accueil dans la journée est inscrit**, en silence — une ligne `candidat:<jour>` — ; **passé minuit, la première lecture du serveur, quel que soit le lecteur, tire la nuit d'hier** : une manche neuve si elle peut s'ouvrir et qu'il y a des inscrits, puis les places du jour, aux règles d'avant — deux par énigme le premier jour, une de plus chaque jour, quatre au plus, la moins tenue d'abord ; qui tient une énigme ouverte n'est pas tiré ; les nouveaux d'abord, ceux qui ont trouvé la leur ensuite (`tirerLesPlaces`). L'ordre se tire sur une graine — la manche, la nuit, le profil — : deux serveurs tirent pareil. **La nuit s'écrit une fois** (`sphinx_tirages`, `ON CONFLICT DO NOTHING`), même sans une place : le premier serveur qui la pose a tiré, et ses places seules s'écrivent, chacune recomptée dans la base. Le tiré découvre son énigme à sa visite suivante, le Sphinx surgissant pour elle comme avant. Écartés : le tirage à chaque passage — il garde l'avantage du premier arrivé sur les places du jour — et le tirage à heure fixe, qui demanderait un serveur éveillé à cette heure-là : l'hébergeur gratuit dort la nuit, et la première lecture d'après minuit n'a besoin d'aucune minuterie.

**Conséquence** : le premier jour après la mise en ligne, personne ne reçoit rien — il n'y a pas encore d'inscrits ; une manche ne s'ouvre plus à un passage, mais au tirage. Une ligne de plus par habitué et par jour dans `profile_sphinx`, que le tirage de la nuit suivante efface. Les mots du Sphinx ont changé (« Chaque nuit, je tire au sort qui les reçoit »), et le QG compte les inscrits de la nuit qui vient, jamais qui.

*Fichiers : `server/src/core/troisEnigmes.ts`, `server/src/core/sphinx.ts`, `server/src/auth/profiles.ts`, `server/src/server.ts`, `shared/qgSphinx.ts`, `client/src/components/Sphinx.tsx`, `client/src/components/QgSphinx.tsx`, `server/test/sphinx-accueil.test.ts`, `server/test/sphinx-pur.test.ts`, `server/test/qg-sphinx.test.ts`, `server/scripts/rendu-sphinx.ts`, `server/scripts/essayer-le-sphinx.ts`*

### Le puits du Sphinx : des énigmes qu'on joue, sur un puits sans fond
**Contexte** : le 28 novembre 2026, un joueur allait tenir ses douze maîtres des sentiers et n'avait plus rien à gagner. Le propriétaire voulait « un jeu unique », orienté énigmes — « c'est vraiment le but, avoir des énigmes retranscrites » —, « plutôt un puits sans fond », avec « beaucoup d'énigmes, plus ou moins difficiles, avec plein de jeux différents » et un jeu « modulaire », qu'on puisse tester et étendre. Deux maquettes le même jour (`retours/2026-11-28/`) : une pyramide à étages, dont la structure n'a pas convaincu, et le puits, validé — ce qu'il en aimait, l'énigme qu'on joue contre le Sphinx. Les sources de chaque énigme, et la règle du droit d'auteur : `retours/2026-11-28/le-puits/sources.md`.

**Décision** : **trois étages** (`shared/puits/`) — une énigme est une **fiche** (son récit, sa source, ses pièces : des données), un genre de jeu un **moule** (sa règle pure : partir d'une fiche, appliquer un coup, dire si c'est fini, et parfois fabriquer des énigmes d'une graine), un **socle** ce que des moules partagent et la façon dont on les vérifie. **Une partie n'est que la liste de ses gestes** : le téléphone joue sans attendre, avec la même règle ; le serveur la rejoue depuis le départ (`rejouer`) et lui seul dit la partie gagnée, ses étoiles — contre la meilleure façon possible, que le programme connaît — et sa chute (invariant 1). **Trois cordes par palier**, trois moules différents, du plus sage au plus dur : une énigme facile fait descendre d'un palier, une dure de trois, et le niveau monte d'un cran tous les six paliers ; la langue au chat ensable l'énigme et la solution se rejoue sous les yeux. **Deux portes** (`shared/puits/ouverture.ts`) : celle du déploiement (`PUITS_EN_PRODUCTION`, faux : en production, il n'existe pas — ni rangée, ni route) et celle du jeu — il naît **scellé**, s'ouvre à tous le jour où un joueur tient ses douze maîtres, un testeur de la page y entre avant, et le QG l'ouvre ou le referme à la main (« En hors prod prévoir un moyen pour moi de tester »). Sa place : sa page `/puits`, et sur l'accueil **une paire avec le Cabinet** dans la carte « Seul », sans une ligne de plus. Deux tables permanentes — le journal des parties, le résumé du profil —, posées dans le premier lot du réveil de la campagne ; l'accueil le lit de la mémoire seule.

**Les énigmes à secret** (le lendemain) : sept moules de la maquette — deviner un code, démêler qui ment, déchiffrer une lettre — portent leur réponse dans leur fiche. Ils vivent au serveur seul (`server/src/core/secretsDuPuits/`) ; le téléphone n'en reçoit que deux vues, que chaque moule écrit champ par champ, et chaque coup y part au serveur, qui le juge par la même route et le même rejeu que les autres. Écarté : les laisser dans le code partagé comme les énigmes à livre ouvert — leur réponse tient en un mot, lisible par qui ouvre la page, là où la solution d'une traversée reste à jouer.

**Deux retouches du propriétaire, le 29 novembre 2026** : scellé, le puits **n'a pas de bouton** sur l'accueil — « comme ça ça fait vraie surprise, et les gens ne se disent pas : c'est quoi ce bouton ? » ; un bouton éteint à côté du Cabinet annonçait ce qu'on ne pouvait pas ouvrir. Il paraît le jour où le puits s'ouvre ; un testeur et l'administrateur le voient avant. Et **« Quitter »** se dit en toutes lettres dans la salle, sous sa croix (« il faut un bouton quitter pendant les énigmes ») : sans « Quitter ? », puisque rien n'y est perdu, et le retour du téléphone remonte d'un écran au lieu de quitter la page.

**Conséquence** : un moule de plus s'écrit sans toucher aux autres — sa règle, une ligne au catalogue, un plateau — et se vérifie avant d'entrer : le programme résout chaque énigme écrite, et une énigme tirée à chaque graine. Les gestes partent par paquets (à la fin, en quittant, après vingt secondes de silence) pour ménager le quota de Turso. Écartés : un sentier de plus (le puits n'a pas de fond, un sentier si) ; une pyramide à étages, la première maquette ; copier des textes protégés — le domaine public est repris, le reste raconté avec nos mots, la mécanique seule. **Reste ouvert** : l'ouverture en production — et le barème des récompenses, arrêté le 29 novembre 2026 (« Ce que le puits rapporte », plus bas).

*Fichiers : `shared/puits/`, `server/src/core/puits.ts`, `server/src/puits.ts`, `client/src/views/PuitsApp.tsx`, `client/src/views/puits/`, `client/src/components/AccueilDesRoles.tsx`, `server/test/puits-{enigmes,routes,ecran}.test.ts`, `server/scripts/rendu-puits.ts`*

### Ce que le puits rapporte
**Contexte** : le puits n'avait, le 28 novembre 2026, que des étoiles et de la profondeur à donner — le barème « reste à décider avec le propriétaire ». Le 29 novembre 2026, il l'arrête, sur une première proposition : « J'aime bien ces récompenses, mais j'aimerais quelque chose qui récompense le fait de descendre de manière infinie. » Les énigmes écrites sont en nombre fini et le niveau des énigmes plafonne ; seule la profondeur n'a pas de fond. Et trois retouches : « la corde fait descendre » — celle que le Sphinx invente, la quatrième, comme les trois autres ; « une chance d'éclat pour une corde résolue c'est carrément trop — le quiz du jour est fait une seule fois par jour » ; « Je serais partant pour que le bouton quitter sorte de l'énigme sans que ça donne la solution : peut-être que l'on veut en faire une autre mais ne pas savoir la réponse à celle-ci. »

**Décision** : **une énigme écrite paie une fois, à sa meilleure note** — un progrès paie la différence —, en expérience (son niveau × ses étoiles) et, à deux et trois étoiles, en confettis ; **la profondeur paie sans fin** : de l'expérience à chaque palier, une prime de confettis tous les dix. Une énigme tirée ne paie qu'en faisant descendre, sauf cinq par jour à l'atelier, où elle ne fait pas descendre. **Voir la solution fige les gains** de l'énigme à sa note (vue avant de la résoudre : une étoile d'expérience, aucun confetti), et les énigmes dont la réponse se sait une fois trouvée — un coupable, un code, un mot — figent leur note à la première résolution : les refaire mieux ne prouverait rien. L'expérience tient sur **une ligne à part**, `#puits`, réécrite entière à chaque fin de partie (rejouer un crédit redonne la même somme) ; les confettis se **relisent** à chaque lecture du solde, de comptes tenus en mémoire (`puits_comptes`, relue au réveil dans le lot de la campagne) ; huit pistes de trophées et deux exploits, jugés à la fin d'une partie du puits. **L'Éclat se tire une fois par jour de Paris**, à la première corde du puits résolue (`CHANCE_ECLAT_DU_PUITS`). **Plusieurs énigmes attendent en route** — huit au plus —, chacune avec ses coups, et « Quitter » sort de l'énigme sans montrer sa solution ; la quatrième corde, « Le Sphinx en invente une », est une énigme tirée au niveau du palier, d'un moule que les trois autres n'ont pas pris.

**Conséquence** : un barème de plus se change sans reprendre à personne — les confettis se relisent, la ligne d'expérience se réécrit à la fin de partie suivante de chacun, un Éclat tiré ne se rejoue pas. Rien n'y donne d'avantage de jeu (invariant 8) et rien d'un Divin n'y passe (invariant 21). Écartés : une chance d'Éclat à chaque corde résolue (trop, de l'avis du propriétaire) ; un gain par coup joué ou au temps passé (les étoiles se comptent déjà contre la meilleure façon possible) ; faire grandir le compagnon avec les énigmes. **Fait depuis** : quatre fonds de carte, aux paliers 10, 25, 60 et 150 (`PALIERS_DES_FONDS_DU_PUITS`, « plusieurs fonds de carte à différents paliers », le propriétaire, le 29 novembre 2026 ; dix le lendemain, peints, un par strate — plus bas, « Les fonds du puits ») — dessinés en CSS, nommés ni comptés par aucune page tant que le puits reste scellé pour un joueur qui n'y a rien fait (`fondsMontres`) ; ouverts à la profondeur, ils se relisent à chaque affichage : relever un palier reprendrait le fond à qui le porte. **À venir, sans être fait** : deux thèmes à gagner à des paliers de profondeur, deux légendaires — Dédale au palier 100 —, un Divin, des générateurs pour d'autres moules d'énigmes. Aucun seuil n'en est écrit : le code n'en porte pas.

*Fichiers : `shared/puits/gains.ts`, `shared/puits/vues.ts`, `server/src/core/puits.ts`, `server/src/puits.ts`, `shared/hautsfaits.ts`, `client/src/views/puits/Margelle.tsx`, `client/src/views/PuitsApp.tsx`, `server/test/puits-{gains,gains-routes,trophees}.test.ts`*

*Le classement des plus profonds, fait le 29 novembre 2026 (« la profondeur sur la carte du joueur et un classement des plus profonds sur la margelle : c'est ce qui donne envie de continuer une fois tout gagné ») : `server/src/core/puitsClassement.ts`, `client/src/views/puits/Profonds.tsx`, `server/test/puits-classement.test.ts`.*

*Deux légendaires, deux thèmes et un Divin, faits le 29 novembre 2026 (le propriétaire : « 2 avatars légendaires et un Divin (condition d'obtention spécifique + palier bas) », « 2 thèmes », puis « C'est bon ») : Dédale au palier 100 et Œdipe à cinquante énigmes écrites à trois étoiles, **rangés** sous une voie `puits:…` par `accorderLesTropheesDuPuits` — un seuil relevé ne reprend rien (invariant 22) — ; Le Papyrus au palier 40 et La Nuit du Sphinx au palier 80, **relus** à chaque lecture comme les fonds du puits — un palier relevé les reprendrait ; Hadès, dont la règle vit dans `server/src/core/divins.ts` et nulle part ailleurs (invariant 21) : le magasin du puits n'apporte que les faits d'une corde résolue. « Rien d'un Divin n'y passe », écrit plus haut, ne vaut plus que pour les légendes que souffle le Sphinx de l'accueil. Tous suivent la règle de surprise, sauf le nom d'Hadès, qui se dit comme celui des autres Divins : `legendairesVisibles` et `taitA` (`shared/album.ts`), `themesMontres` (`shared/themes.ts`). Peints par la chaîne (0,78 $ : six images des légendaires, le bijou, deux marches du podium) ; la découpe d'Œdipe, refusée trois fois par le filtre de Google, est passée en décrivant ce qu'on voit sans nommer personne. `server/test/puits-{legendaires,themes}.test.ts`, `divins-puits.test.ts`.*

### La revue du puits : le risque à chaque palier, des outils pour jouer, des énigmes inventées partout
**Contexte** : le 29 novembre 2026, le propriétaire demande une revue de l'ergonomie du puits — « est-ce que ça ne fait pas trop ? Comment les joueurs peuvent interagir ? Uniquement avec une corde ou jeu créé par la machine, pas de difficulté choisie ? » —, avant d'y ajouter des énigmes, « surtout des énigmes qui peuvent se construire automatiquement et qui sont vachement sympa ». Puis : « Je te laisse être autonome. » Ce que la revue a trouvé, à l'écran (`rendu-puits.ts`, en 360 × 640) et dans le code : le choix du risque n'existait qu'entre les paliers 12 et 23 (la chute se lisait au niveau seul : « ↓ 1 » aux trois cordes du début, « ↓ 3 » au fond) ; le niveau d'une énigme inventée à l'atelier tournait au gré du compteur des répliques du Sphinx ; l'atelier faisait sept écrans ; « Vérifier » et « Conclure » passaient sous le Sphinx ; la margelle défilait de 26 px avec « Reprendre » ; rien entre chercher seul et la langue au chat ; aucun coup ne s'annulait ; recommencer un duel avant de perdre gardait les trois étoiles ; et dix catégories sur vingt et une n'inventaient rien, si bien qu'au fond, les énigmes écrites épuisées, la variété fondait.

**Décision** : **la chute se lit au rang** — un palier tend trois niveaux voisins et distincts, la plus sage fait descendre d'un, celle à sa mesure de deux, la plus dure de trois, de la margelle au fond (`niveauxDuPalier`, `chuteDe`) ; une énigme écrite n'est corde qu'à son niveau exact. **Des outils sous le plateau**, chacun son dessin et son mot : « Annuler » le dernier coup d'un chemin, « Du début », « Un indice » — le Sphinx joue le pas suivant d'un chemin, et la partie ne vaut plus que deux étoiles —, « Relire », « Langue au chat » ; le coût d'un geste se dit avant qu'on le confirme. Ce sont des **gestes que le serveur rejoue** comme les coups (`{ annule }`, `{ coup, indice }`) : la liste dit toujours ce que la partie a coûté. **L'atelier se replie par catégorie**, filtre « À résoudre », et **le niveau d'une énigme inventée se choisit**. **Toutes les catégories inventent**, et un **juge** commun (`puits-enigmes.test.ts`, `puits-moules.ts`) exige d'une énigme tirée qu'elle soit variée, jamais triviale, nommée pour tenir sur une corde, et plus longue au fond qu'en haut. Deux catégories neuves, entièrement inventées par le programme : les blocs du tombeau (un chemin) et les dessins cachés (une pose).

**Conséquence** : on descend plus vite au début — trois paliers d'un coup dès la margelle — et à son rythme au fond : les paliers des fonds, des thèmes et de Dédale arrivent plus tôt pour qui prend des risques. Un pas soufflé ne fige rien : rejouée seule, l'énigme peut gagner sa troisième étoile. Écartés : un « Quitter ? » de plus ; l'annulation dans un duel (on reprendrait son coup après la riposte) et dans une pose (elle se défait déjà pièce par pièce)  ; des récompenses de plus — le puits en avait déjà assez pour un mode que personne n'a encore joué.

*Fichiers : `shared/puits/socle.ts`, `shared/puits/moules/`, `server/src/core/puits.ts`, `client/src/views/puits/{Margelle,Salle}.tsx`, `client/src/views/PuitsApp.tsx`, `server/test/puits-{enigmes,routes,ecran}.test.ts`, `server/scripts/{rendu-puits,puits-moules}.ts`*

*Revenu sur l'annulation d'une pose le 30 novembre 2026, à la demande du propriétaire après la tablée du puits (`retours/2026-11-30/tablee-du-puits/synthese.md`, axe 9 : « les poses n'ont ni Annuler ni toujours Un indice, et une allumette prise ne se repose pas ») : une pose ne se défaisait pas toute pièce par pièce — un trait tracé restait tracé. « Annuler » y reprend le dernier coup, sans toucher à sa note, qui compte ses départs et non ses coups (`peutAnnuler`) ; « Un indice » souffle à l'échiquier, aux carrés et aux allumettes vers la façon de finir la plus proche de ce qu'on a posé, cherchée une fois par fiche sous une borne (`VISITES_POUR_UN_INDICE`) — pas au damier ni au trait, où il trahirait les énigmes impossibles ; l'allumette en main se repose d'un second toucher, et l'écran le dit. Toujours écartée : l'annulation dans un duel. `server/test/puits-{enigmes,routes,ecran}.test.ts`.*

### Les devinettes du puits : des centaines, écrites par des humains, mesurées à l'aveugle
**Contexte** : le 29 novembre 2026, le propriétaire demande « une catégorie d'énigmes / charades », « des centaines uniquement réalisées par des humains », prises « dans plein de sites différents / livres d'énigmes » et « catégorisées dans la catégorie » ; les redites avec le Sphinx de l'accueil ne le gênent pas (« ça fera pour tous les joueurs qui n'ont jamais eu le Sphinx »). Et : « Adapte le modèle au travail et coordonne le tout. »

**Décision** : un moule à secret de plus, `devinette` — sa réponse ne quitte pas le serveur —, à réponse tapée et jugée comme au Sphinx de l'accueil, sans `tirer` : **aucune devinette ne s'invente**. Cinq familles (`Moule.familles`), rangées repliées à l'atelier. Le Sphinx y souffle la forme du mot, puis une lettre (un moule à secret peut désormais souffler : `MouleASecret.souffle`). Les cordes tirent **la catégorie avant l'énigme**, sinon des centaines de devinettes auraient tenu chaque corde ; et les devinettes, qui ne s'inventent pas, ne sont qu'une catégorie parmi les candidates du moment — les écrites tant qu'il en reste à ce niveau, les tirées ensuite —, sans quoi, les autres énigmes écrites faites, elles auraient tenu une corde de chaque palier. La réserve se fait par une chaîne où **chaque travail a le modèle qui lui va** : des collecteurs (Sonnet) lisent les recueils du domaine public sur archive.org et Wikisource, et citent chaque devinette à la page près ; un script vérifie le format, les doublons, le titre qui trahirait la réponse ; deux joueurs simulés répondent **à l'aveugle** — Haiku en joueur ordinaire, Sonnet en joueur fort — et leur réussite mesure le niveau et révèle les autres lectures ; un relecteur (Opus) par famille ajoute les synonymes justes, retire l'ambigu et l'introuvable, corrige la langue et fixe le niveau pour un joueur humain — les joueurs simulés connaissent par cœur les énigmes célèbres. Les consignes : `retours/2026-11-29/les-devinettes/`.

**Conséquence** : une devinette de plus repasse par toute la chaîne (`server/scripts/puits-devinettes.ts`). Gallica refuse les robots et Gutenberg était fermé ce jour-là : la collecte a lu archive.org (par son chemin `/stream/`, les miroirs de téléchargement étant hors du réseau) et Wikisource. Écartés : des devinettes de sites modernes (leurs textes sont protégés) ; des devinettes inventées ; un « 5 » mesuré pris pour difficile sans relecture (souvent une réponse juste que la liste n'acceptait pas).

*Fichiers : `server/src/core/secretsDuPuits/devinette.ts`, `shared/puits/secrets/devinette.ts`, `server/content/puits/devinettes.json`, `server/scripts/puits-devinettes.ts`, `client/src/views/puits/plateaux/Devinette.tsx`, `server/test/puits-devinettes.test.ts`*


### Quatre genres venus des jeux sur ordinateur : le labyrinthe, le scarabée, les rayons, les pièges

**Contexte** (le 30 novembre 2026) : le propriétaire, « vu que dans le puits j'ai plein de jeux d'énigmes différents, en regardant sur internet aurais-tu des propositions pour rajouter des énigmes informatiques, ou plutôt des jeux d'énigmes sur ordinateur avec du visuel comme ce que l'on a ? ». Le puits en avait déjà cinq sans le dire (les lampes, les blocs, les dessins cachés, le code, les sarcophages). Sur une douzaine de propositions, il retient les quatre recommandées — « pas forcément besoin de faire un genre informatique, mais si visuellement c'est plus simple pour les catégoriser, tu peux ».

**Décision** : quatre catégories de plus, toutes inventées par le programme, **aucune écrite**, rangées dans les socles qui existent — pas de socle « informatique » : un socle de plus aurait demandé sa piste de trophées, son ordre à l'atelier, sa place dans l'album. **Le labyrinthe** (un chemin, `minotaure`) : la mécanique des labyrinthes logiques de Robert Abbott — le Minotaure fait deux pas quand on en fait un, de côté d'abord, et un mur l'arrête —, tirée à rebours depuis la porte, et jugée à sa **ruse** : les pas que le Minotaure impose de plus que le chemin qu'on prendrait seul. **Le scarabée** (un chemin, `scarabee`) : on grave un programme — avancer, tourner, allumer, et une formule qu'un signe fait réciter —, puis on le lance ; tiré d'un programme modèle, son plus court programme se cherche formule par formule. **Les rayons** (une sonde à secret, `rayons`) : Black Box d'Eric Solomon, des joyaux cachés qu'on devine aux rayons qui ressortent ; le Sphinx ne cache ses joyaux que là où l'ensemble des rayons les distingue de toute autre cachette, et sa garantie se calcule comme celle du code. **Les pièges** (une sonde à secret, `pieges`) : le démineur sans jamais deviner — une salle n'est armée que si la logique seule la finit, depuis le coin que le Sphinx ouvre —, trois essais pour descendre, et trois dalles sûres soufflées au plus.

**Conséquence** : le socle apprend à **mesurer un chemin autrement qu'à ses coups** (`Moule.mesure`, `mesureDe`) : au scarabée, graver, effacer et lancer sont des coups — « Annuler » efface le dernier signe —, mais c'est la longueur du programme qui fait les étoiles, l'en-tête et le bilan. Un lancer raté est un refus en mots, qui ne coûte rien. Le souffle d'une énigme à secret dit ce qu'il fait, genre par genre (`SOUFFLES_DITS`, `PuitsApp.tsx`) : « la forme du mot » ne voulait rien dire aux pièges. Le premier rendu en 360 × 640 a fait retailler trois genres : un labyrinthe de sept rangées, une salle de neuf, une chambre aux ouvertures rondes défilaient — six rangées, huit, et des fentes de 28 px sur toute la longueur de leur dalle. Écartés, sur les douze propositions : les tours de Lucas, les stèles à retourner (le tri des crêpes), la glissade, l'obélisque qui roule, les canaux, la crue, les pentaminos, les leviers et les cordes à démêler — à reprendre un par un, s'il le souhaite.

*Fichiers : `shared/puits/moules/{minotaure,scarabee}.ts`, `server/src/core/secretsDuPuits/{rayons,pieges}.ts`, `shared/puits/secrets/{rayons,pieges}.ts`, `shared/puits/{socle,dire,catalogue}.ts`, `client/src/views/puits/plateaux/{Minotaure,Scarabee,Rayons,Pieges}.tsx`, `client/src/views/PuitsApp.tsx`, `server/test/puits-enigmes.test.ts`*

### Sept mini-jeux de plus : le compte, la balance, les cadenas, le jour et la nuit, le fil d'Ariane, les jarres, les gardiens

**Contexte** (le 1er décembre 2026) : le propriétaire demande des mini-jeux « dans l'esprit du puits, faciles à faire », écarte une première liste (« je pense qu'il y a bien mieux à avoir, tu pourrais regarder sur internet »), puis retient, dans une liste cherchée parmi les casse-tête, les jeux du jour des journaux et des réseaux et les jeux de réflexion des téléphones : le compte est bon, la balance de Maât, le coffre, le jour et la nuit, le fil d'Ariane et les jarres de sable — et les gardiens du tombeau, « vachement rigolo, mais à faire uniquement après les autres ».

**Décision** : sept catégories de plus, toutes inventées par le programme, **aucune écrite**, dans les socles qui existent. **Trois chemins** : les jarres (`jarres`, le « tri des liquides » des téléphones), le compte est bon (`compte`, l'épreuve des chiffres de « Des chiffres et des lettres ») et les gardiens (`gardiens`, la mécanique de Hitman GO et de Lara Croft GO : on bouge, puis tout le monde bouge — fait en dernier, comme demandé). **Deux poses** : le jour et la nuit (`astres`, le Takuzu) et le fil d'Ariane (`ariane`, la mécanique de Zip). **Deux preuves à secret** : les cadenas (`cadenas`, l'énigme du cadenas « 682 » des réseaux — la combinaison est le secret) et la balance (`balance`, les « équations de fruits » — les poids sont le secret). Chacun est jugé à ce qui le rend sympa : une seule combinaison et chaque indice utile, des pesées qui ne disent la réponse qu'ensemble, un compte qu'on ne finit pas plus vite que son niveau, une grille qu'on résout sans deviner, un fil qui n'a qu'une façon de finir, des gardiens qui allongent vraiment le chemin.

**Conséquence** : des solveurs à leur mesure, parce que le parcours du socle ne tenait pas les 400 ms du banc d'essai. Les jarres tiennent deux états aux mêmes jarres dans un autre ordre pour un seul (`resoudreLesJarres`) : six sables coûtaient près d'une demi-seconde. Le compte se cherche par approfondissement, une même main une fois par profondeur (`plusCourtCompte`). Les cadenas tirent des indices faibles puis ôtent ceux qui ne servent à rien : choisis au mieux, deux ou trois indices ouvraient le coffre, et le choix prenait 1,4 s au niveau 5. La balance écarte une question qui se lit sur une seule pesée — un multiple de ce qu'elle porte —, que le premier tirage du niveau 3 posait. Les épreuves (`puits-enigmes.test.ts`) recomptent chaque garantie sans la règle du moule, et comparent les solveurs à leur mesure au parcours du socle sur les petits tirages. En 360 × 640, tout tient sans défiler, sauf le cadenas à quatre molettes et six indices : ses outils passent d'une quarantaine de pixels sous le Sphinx, mais « Ouvrir le coffre » reste collé en vue (`pz-geste`) — une preuve se lit, comme la grille et les sorites, et le banc le permet. Les autres propositions de la liste restent à reprendre, une à une, s'il le souhaite.

*Fichiers : `shared/puits/moules/{jarres,compte,gardiens,astres,ariane}.ts`, `server/src/core/secretsDuPuits/{cadenas,balance}.ts`, `shared/puits/secrets/{cadenas,balance}.ts`, `shared/puits/catalogue.ts`, `client/src/views/puits/plateaux/{Jarres,Compte,Gardiens,Astres,Ariane,Cadenas,Balance}.tsx`, `server/test/puits-enigmes.test.ts`*

### Chaque genre a sa chance dans les cordes, et le plus haut niveau a sa piste

**Contexte** (le 1er décembre 2026) : le propriétaire demande si tout est accessible dans les cordes, s'il faut une section « mini-jeux », si la difficulté inventée a un sens une fois qu'on connaît la logique d'une énigme, et s'il faut des trophées de plus. Une simulation — quarante joueurs, cent cinquante cordes chacun, le vrai tirage — montre que les cordes prenaient d'abord une énigme écrite tant qu'il en restait une à ce niveau : comme on ne joue qu'une corde sur trois, il en restait longtemps, et les treize genres sans énigme écrite ne paraissaient qu'à la vingtième corde (médiane), trois à quatorze fois moins souvent que les autres — jamais, pour un nouveau venu, dans ses trois cordes. Les pistes de socle comptent toute énigme résolue : rien ne donnait de raison de prendre la corde la plus dure.

**Décision** : **le genre d'abord, chacun la même chance**, puis une énigme écrite de ce genre à ce niveau s'il en reste une, sinon une tirée (`cordesDuPalier`). **Une piste de plus, Le Virtuose** : les énigmes du plus haut niveau résolues à trois étoiles, de tous les genres, écrites et tirées — 5, 25, 75. **Pas de section « mini-jeux »** ni de marque « Nouveau » à l'atelier (le choix du propriétaire) : les socles disent ce qu'on y fait et portent les pistes, et ce qui manquait aux nouveaux genres, c'était d'être tendus. Et pour les onze genres où le niveau rallonge sans durcir une fois l'astuce trouvée, le niveau changera la règle plutôt que la taille — des variantes, par lots, chacune un nouveau déclic.

**Conséquence** : les énigmes écrites se font moins vite par les cordes (l'atelier les garde toutes) ; une devinette tient une corde comme un genre parmi trente-cinq, plus une sur quatre paliers. Le compte du Virtuose a deux moitiés : ses écrites se relisent de ses énigmes faites (`ComptesDuPuits.cinq`, comme `trois`), ses tirées se comptent à chaque fin et se relisent au réveil (`tireesAuCinq`) — une tirée ne se retient pas, celles d'avant ce jour ne se retrouvent pas, et seuls le propriétaire et ses testeurs y jouaient. Changer le tirage des cordes refait les cordes tendues aux testeurs une fois ; une partie en route garde la sienne.

*Fichiers : `server/src/core/puits.ts`, `shared/puits/gains.ts`, `shared/hautsfaits.ts`, `shared/trophees.ts`, `server/test/{puits-enigmes,puits-recompenses,puits-trophees}.test.ts`*

### Le niveau change la règle : les lampes, les cruches, les sabliers, les dominos

**Contexte** (le 1er décembre 2026, la suite de la décision précédente) : « une fois que l'on connaît la logique d'une énigme, est-ce que la faire plus difficile change quelque chose ? » (le propriétaire). L'étude comptait onze genres où le niveau rallonge sans durcir. Le code en a corrigé sept : les cailloux changent déjà de poignée et de parité visée d'un tas à l'autre, les grenouilles de modèle et de portée du saut, les messages chiffrés de chiffre à chaque niveau, les sarcophages mentent au dernier, les traversées mêlent quatre familles aux règles différentes, le trait tend des pièges qu'Euler ne déjoue pas (un doigt parti du bon point n'arrive pas au bout une fois sur quatre au niveau 5), et les carrés magiques ont leurs suites de nombres. Restaient quatre genres où le niveau 5 était le déclic du niveau 1, en plus long.

**Décision** : pour ces quatre-là, le niveau change la règle. **Les lampes** : la croix du jouet aux deux premiers niveaux, puis ses voisines sans elle, elle et ses voisines en biais, tout le carré (`LAMPES_DU_NIVEAU`) — un petit dessin au-dessus de la grille montre ce qu'une touche bascule. **Les cruches**, dès le niveau 4 : plus de fontaine, le partage de Tartaglia — une jarre pleine, deux cruches vides, deux moitiés (`PARTAGE_DES_LE_NIVEAU`). **Les sabliers**, dès le niveau 4 : sans préparation — le sable ne coule qu'après « Je commence », et le tirage ne garde que les durées que la préparation aurait raccourcies (`SANS_PREPARATION_DES_LE_NIVEAU`). **Les dominos**, dès le niveau 4 : un damier impossible a autant de claires que de sombres, mais ses trous isolent une partie boiteuse — une case au niveau 4, trois au moins au 5 (`ISOLEE_DES_LE_NIVEAU`, `PARTIE_ISOLEE_DU_NIVEAU`). Chacune est un déclic neuf, pas une taille de plus ; la mesure des étoiles reste la même.

**Conséquence** : un tirage retouché refait d'autres énigmes des mêmes graines aux niveaux qui changent — le puits n'est pas en production, et seuls le propriétaire et ses testeurs y avaient des parties. Les niveaux qui ne changent pas tirent ce qu'ils tiraient, à la graine près, et les deux grilles de lampes de l'atelier, refaites jusque-là par `tirer`, sont écrites en dur : sans quoi elles auraient changé avec lui. La preuve d'un damier impossible se fait partie par partie quand le compte tombe juste (`verifier`, `partieBoiteuse`), et la langue au chat montre la partie. Le partage se cherche une fois par processus et par niveau (`candidatesDuNiveau`), la carte des sabliers une fois par paire et par règle.

*Fichiers : `shared/puits/moules/{lampes,cruches,sabliers,damier}.ts`, `client/src/views/puits/plateaux/{Lampes,Sabliers}.tsx`, `client/src/views/puits/puits.css`, `server/test/puits-enigmes.test.ts`*

### Le puits naît en production

**Contexte** (le 1er décembre 2026) : « sur la prod Ben a réussi les 12 maîtres mais rien ne s'est passé, pas de puits ouvert et d'annonce » (le propriétaire). Le puits avait deux portes (« Le puits du Sphinx ») : celle du jeu — scellé jusqu'au premier joueur qui tient ses douze maîtres — et celle du déploiement, `PUITS_EN_PRODUCTION`, restée fausse : en production, il n'existait pas du tout — ni page, ni route, ni descellement à constater.

**Décision** : le drapeau passe à vrai. En production, le puits naît scellé au premier démarrage du paquet déployé, et suit le chemin de partout ailleurs : un joueur qui tient déjà ses douze maîtres — Ben — le descelle à son accueil suivant, à la fin d'une épreuve de maître ou en ouvrant la page ; le nom du premier reste, et l'accueil de chacun l'annonce une quinzaine de jours. Rien n'est rattrapé à la main : ce que le serveur constate, il l'écrit comme pour n'importe qui. L'administrateur peut aussi l'ouvrir d'un geste (« Ouvrir à tous ») — personne n'est alors nommé.

**Conséquence** : ses tables naissent dans la base de la production, dans le lot du réveil de la campagne. Les choix faits « avant que le puits n'existe en production » (les récompenses aux strates, les tirages retouchés de ce jour) sont désormais tenus : un tirage ne se retouche plus en place — il ajoute un moule ou une version à la corde —, un fond ou un thème relevé se reprendrait à qui l'a. La production se déploie à la main : rien ne s'ouvre tant que ce paquet n'y tourne pas. Un serveur sans puits reste possible et éprouvé (`demarrer({ puits: false })`).

*Fichiers : `shared/puits/ouverture.ts`, `server/test/{puits-routes,puits-avis}.test.ts`*

### Les niveaux des cordes se tirent

**Contexte** (le 1er décembre 2026) : « pour le puits, dès que l'on descend un peu on a plus du tout d'énigme facile, c'est dommage. J'aimerais avoir de la variété à chaque fois. Tu as une idée de comment faire ? » (le propriétaire). Les trois cordes d'un palier tendaient trois niveaux voisins fixés par la profondeur — 1, 2, 3, puis 2, 3, 4, puis 3, 4, 5 pour toujours dès le palier 18 : passé le premier quart d'heure, plus jamais une énigme de niveau 1 ou 2 en corde, et tous les paliers se ressemblaient.

**Décision** (la première des trois pistes proposées, « Go pour ta recommandation ») : les niveaux se tirent, un tirage par palier. Les douze premiers paliers gardent 1, 2 et 3 — on apprend le puits ; plus bas, la plus sage entre 1 et 3, celle du milieu entre 2 et 4, la plus dure entre 3 et 5, toujours distinctes : dix façons de les ranger, chacune avec un poids en haut et un au fond (`NIVEAUX_DES_CORDES`), la profondeur passant de l'un à l'autre jusqu'au palier 250 (`PALIER_DES_CHANCES_DU_FOND`). Au fond, la plus sage est encore de niveau 1 ou 2 sept paliers sur dix, la plus dure de niveau 5 quatre sur cinq. Le risque reste au rang (`chuteDe`) : la plus sage fait descendre d'un palier, quel que soit son niveau. Le tirage est celui du palier, le même pour tous et à chaque visite : « D'autres cordes » change les énigmes, pas leurs niveaux — sinon on retirerait jusqu'à une plus dure de niveau 3. Et passé le palier 18, jamais deux paliers d'affilée sans une corde de niveau 5 (`PALIER_DU_CINQ_GARANTI`) : ce qui ne se gagne qu'au plus haut niveau — Le Virtuose — garde un passage à chaque pas de la descente, comme avant.

**Ce qu'on a écarté** : les deux autres pistes — une quatrième corde facile à côté des trois (une ligne de plus sur une margelle qui tient à 7 px en 360 × 640), et des niveaux qui varient d'une visite à l'autre (« D'autres cordes » deviendrait la façon de fuir la difficulté) ; et des niveaux tirés sans garantie — au fond, la plus dure manquait le niveau 5 un palier sur quatre, plus souvent en haut, et parfois plusieurs paliers de suite.

**Conséquence** : relus à chaque page et à chaque fin, les niveaux d'un palier changent pour tous d'un coup ; une partie en route fait descendre selon le rang de son niveau parmi ceux que son palier tend à sa fin — le puits n'est pas encore ouvert en production. Le niveau visé par la profondeur (`niveauDuPalier`) ne sert plus qu'à l'énigme inventée de l'atelier quand la page n'en demande pas. Une énigme de l'atelier reprise comme corde, d'un niveau que le palier ne tend pas, prend le rang le plus proche.

*Fichiers : `shared/puits/socle.ts`, `server/test/{puits-enigmes,divins-puits}.test.ts`*

### La borne des gestes ne compte que l'essai en cours

**Contexte** (le 5 décembre 2026, quatre jours après l'ouverture en production) : « Les astres du plafond, j'ai réussi mais il bugue : "trop de coups pour une seule énigme, recommence-la". Et lorsque je relance et je résous de nouveau, je retombe sur le même message » (un joueur). Une partie n'est que la liste de ses gestes, et le serveur en gardait 600 au plus, pour toute la partie : chaque toucher d'une grille (deux pour une lune), chaque « Annuler » et chaque « Du début » en est un. Arrivée à la borne, la partie refusait le lot suivant en entier — le coup de plus, la grille résolue, et « Du début » lui-même, un geste de plus dans la même liste. Reproduit sur un serveur jetable : rien n'en sortait que la langue au chat. Tous les genres à nombreux touchers y étaient exposés.

**Décision** (« go », le propriétaire) : la borne compte **l'essai en cours**, pas la partie. Ce qui précède le dernier départ — un « Du début », une défaite — ne compte plus que par ce qu'il a coûté : le serveur **tasse** une liste trop longue, son essai en cours sous un `{ report }` en tête (ses tours, ses défaites, ses pas soufflés au départ de l'essai, et combien de gestes le précédaient), et la rejoue comme avant — le même état, les mêmes étoiles, les mêmes ripostes d'un duel, tirées au rang du geste dans la partie. **Une énigme résolue ne se refuse jamais pour sa longueur** : elle finit, sa liste ne grandira plus. Le téléphone tient la borne avant le serveur — il prévient à cent gestes, refuse le geste de trop, jamais celui qui gagne — et ne tasse rien : il garde sa liste entière, et les deux se disent où ils en sont par un rang compté depuis le départ de la partie (`compteDe`), si bien qu'une page ouverte avant la mise en ligne continue de parler au serveur sans rien savoir du tassement. La borne passe de 600 à 1 500, dix-sept fois ce que demande au mieux la plus longue énigme : les parties restées bloquées se finissent d'où elles en étaient, sans coûter la troisième étoile d'un « Du début ».

**Ce qu'on a écarté** : relever seulement la borne — la même impasse, plus loin ; une ligne neuve à chaque « Du début » — elle oubliait ce que la partie a coûté (une pose recommencée retrouvait sa troisième étoile, un duel ses défaites) et salissait les comptes du QG d'une partie « laissée » ; garder dans le report l'état du plateau plutôt que ses comptes — un état écrit en base ne survit pas à un moule retouché, une liste de coups si ; tasser à chaque départ — une devinette y perdrait les réponses refusées qu'on peut encore contester.

**Conséquence** : un report ne vient que du serveur — venu d'un téléphone, il effacerait défaites et pas soufflés : la lecture d'un envoi n'en laisse passer aucun, celle de la base le relit à part, en tête seulement. Ce qu'une fin lisait dans les gestes se lit du rejeu (la première tentative cherchait ses « recommencer »). Une page d'avant qui rouvrirait une partie tassée ne saurait pas la rejouer avant d'être rechargée, et pendant une mise en ligne l'ancien serveur ne lit ni un report ni plus de 600 gestes : la partie lui paraît finie le temps qu'il s'arrête — rien n'en est perdu, mais revenir à la version d'avant laisserait ces parties illisibles.

*Fichiers : `shared/puits/{socle,dire,vues}.ts`, `server/src/core/puits.ts`, `server/src/puits.ts`, `client/src/views/puits/partie.ts`, `client/src/views/PuitsApp.tsx`, `server/test/puits-{enigmes,routes,ecran}.test.ts` ; les retours et le plan de la refonte : `retours/2026-12-05/le-puits-revu/plan.md`*

### Le Sphinx d'un duel peut se tromper, et une partie garde les règles de son départ

**Contexte** (le 5 décembre 2026, les premiers retours de la production) : « le seul moyen de gagner en commençant, c'est que l'adversaire fasse une erreur, et je crois bien que le PC est programmé pour ne pas en faire » ; « pareil pour les stèles, impossible à gagner ». Les trois duels — les cailloux, les dalles, la tablette — sont gagnables : le programme vérifie que qui commence peut gagner. Mais le Sphinx jouait sans faute à tous les niveaux : une seule erreur perdait la partie, sans rien dire de sa cause, sans indice ni « Annuler ». Mesuré : un joueur qui joue au hasard gagnait une partie sur vingt à « La petite tablette », affichée niveau 1, et trois sur mille au niveau 4.

**Décision** (les recommandations acceptées par le propriétaire : « applique tes recommandations ») : trois choses. **Le Sphinx se trompe aux petits niveaux** — quand il a un coup qui gagne, il joue autre chose six fois sur dix au niveau 1, quatre au 2, une sur quatre au 3, une sur dix au 4, jamais au 5 (`CHANCE_D_ERREUR_DU_SPHINX`, `riposteDuSphinx`) : une faute du joueur n'est plus toujours fatale, et le niveau redevient une difficulté. **Une défaite dit où elle a tourné** (`tournantDe`, `Moule.peutGagner`) : le dernier coup où le joueur pouvait encore gagner — où chercher, jamais quoi jouer. **« Un indice » souffle dans un duel** un coup qui gagne, contre la troisième étoile comme ailleurs, et ne dit rien d'une position perdue. Et pour que rien de tout cela ne change une partie déjà commencée : **les règles vivent dans la corde de la partie** (`Corde.regles`, `REGLES_DU_PUITS`). La page dit en commençant celles qu'elle sait jouer, le serveur les écrit, et les deux rejouent la partie sous elles (`ficheOuverte` rend la fiche sous ses règles — pour un duel, une copie marquée `faillible`).

**Ce qu'on a écarté** : dater la règle (une partie commencée après telle heure) — une page ouverte avant la mise en ligne aurait joué un Sphinx sans faute contre un serveur qui le rejoue faillible, et l'écran aurait conclu autrement que lui ; réétiqueter les niveaux des duels écrits — abaisser un niveau reprendrait de l'expérience à qui l'a résolu, et les chances d'erreur font le même travail sans rien reprendre ; « Annuler » dans un duel, toujours — on reprendrait son coup après avoir vu la riposte ; un Sphinx qui se trompe aussi au plus haut niveau — il lui faut un sommet.

**Conséquence** : mesuré sur des milliers de parties aux mêmes graines, un joueur au hasard gagne 43 % des parties de « La petite tablette » (5 % avant), 27 % des « Onze cailloux » (6 %), 10 % de « La grande tablette » (0,3 %), et rien ne change au niveau 5. Une partie en route, ou celle d'une page d'avant, garde son Sphinx sans faute jusqu'à sa fin. Une règle de plus qui change ce qu'un rejeu conclut — une riposte, un départ, un tirage — prend le numéro suivant et se lit de la corde, jamais la place d'une autre. Pendant une mise en ligne, l'ancien serveur ne lit pas les règles d'une corde : un duel commencé sur le neuf et rejoué par l'ancien peut y diverger, le temps qu'il s'arrête.

*Fichiers : `shared/puits/{socle,catalogue,dire}.ts`, `shared/puits/moules/{cailloux,dalles,tablette}.ts`, `server/src/core/puits.ts`, `client/src/views/puits/partie.ts`, `client/src/views/PuitsApp.tsx`, `server/test/puits-{enigmes,routes,ecran}.test.ts` ; le plan de la refonte : `retours/2026-12-05/le-puits-revu/plan.md`*

### « Montre-moi » : l'exemple joué d'un genre, les rayons d'abord

**Contexte** (le 5 décembre 2026, un retour de la production) : « J'ai pas compris comment fonctionnaient les gemmes, un exemple concret pourrait aider. » Aux rayons, la règle tient en une phrase du récit — un joyau de face boit le rayon, frôlé en biais il le détourne, deux le renvoient —, et rien ne la montre : les joyaux sont cachés, et l'on ne voit d'un rayon que son entrée et sa sortie.

**Décision** : un genre peut avoir son **exemple** (`EXEMPLES`, `client/src/views/puits/exemples/`) — quelques scènes, une réplique du Sphinx chacune, un toucher pour la suivante. Il montre **la règle en action dans une situation fabriquée pour lui**, où se voit ce que le jeu cache ; jamais une énigme du puits, ni la solution d'une petite. Le Sphinx le propose à la première énigme du genre sur ce téléphone, puis à qui relit le récit, et il se passe d'un toucher. Les rayons d'abord : une chambre aux joyaux visibles, cinq scènes, le trajet tracé dalle par dalle sous les marques mêmes du plateau. Ses scènes sont **des données écrites à la main** ; la règle reste au serveur, qui sait dire un trajet (`trajetDe`), et une épreuve compare chaque scène à ce qu'il en dit — un exemple qui montrerait autre chose que le jeu rougit.

**Ce qu'on a écarté** : faire jouer par le Sphinx une petite énigme du genre — dans un genre à astuce (une traversée, des cruches, un duel), l'exemple serait la solution, et le puits est fait pour qu'on la trouve ; un sixième outil sous le plateau — cinq y tiennent à peine en 360 de large, « Relire » le porte ; une copie de la règle des rayons dans le téléphone pour y tracer n'importe quel rayon — un moule à secret ne quitte pas le serveur, et cinq scènes écrites suffisent à dire la règle ; un exemple à chaque genre d'un coup — il se décide genre par genre, là où la règle ne se comprend pas (les pouces et les langues au chat du QG le diront).

**Conséquence** : la question se pose une fois par genre et par téléphone (`quizz.puits.exemples`), même le récit passé ou la partie reprise. Un genre de plus entre au registre avec sa scène ; s'il est à secret, sa scène ne montre rien d'une vraie partie.

*Fichiers : `client/src/views/puits/exemples/{index.ts,rayons.ts,Rayons.tsx}`, `client/src/views/PuitsApp.tsx`, `client/src/views/puits/puits.css`, `server/src/core/secretsDuPuits/rayons.ts` (`trajetDe`), `server/test/puits-ecran.test.ts`*

### Trois cordes, trois sortes : à deviner, à déduire, à manœuvrer

**Contexte** (le 5 décembre 2026) : « J'aimerais que les trois cordes, ça soit à chaque fois un thème, dont une est à chaque fois une énigme, les deux autres un concept. À toi de me dire comment on pourrait départager les deux » (le propriétaire). Depuis le 1er décembre, chaque genre avait la même chance de tenir une corde : sur trente-cinq, les devinettes — « l'essence du Sphinx » — en tenaient une sur vingt, et un palier pouvait tendre trois grilles ou trois chemins.

**Décision** (« c'est bien, mais je veux que dans deviner ça soit vraiment énigmes », la liste de chaque sorte relue par lui) : les trois cordes d'un palier sont **une de chaque sorte**, départagées par ce qu'on y fait (`sorteDeCorde`, `shared/puits/socle.ts`). À deviner : une énigme en mots, dont on tape la réponse — les devinettes, et elles seules. À déduire : une seule bonne réponse, qu'on prouve — les preuves, les sondes, les codes, et les poses qui sont des grilles de logique (dix-sept genres). À manœuvrer : une suite de gestes qui est la solution — les chemins, les duels, les allumettes et le trait (dix-sept genres). **Le risque tourne entre les trois** (`sortesDuPalier`) : tiré de la graine du palier, comme ses niveaux, le même pour tous — « D'autres cordes » ne le change pas. Dans sa sorte, chaque genre garde la même chance.

**Ce qu'on a écarté** : départager les deux « concepts » par la nouveauté (une énigme jamais vue, une à refaire) — il dépend de ce que le joueur a fait, pas de ce que la corde est, et se lit mal sur la margelle ; une sorte à risque fixe — la devinette serait toujours la sortie facile, ou toujours la corde qu'on évite ; une ligne de plus sur chaque corde pour dire sa sorte — la margelle tient à 7 px en 360 × 640 : elle se dit à l'oreille, le Sphinx l'annonce à sa présentation, et le nom de la catégorie la laisse lire. Trois genres sont à cheval — le compte est bon, les allumettes, les lampes — et restent à manœuvrer tant qu'il n'en décide pas autrement.

**Conséquence** : à la mise en ligne, les cordes de chacun changent d'un coup (leur tirage se lit à chaque page) ; une partie en route garde la sienne. Une devinette tient une corde de chaque palier : à ce rythme, les quatre cent vingt-neuf suffisent à des centaines de paliers, et leur niveau épuisé, la corde tend la plus proche qui reste. La quatrième corde, « Le Sphinx en invente une », ne change pas — son verrou vient avec celui des inventions (le plan de la refonte, `retours/2026-12-05/le-puits-revu/plan.md`).

*Fichiers : `shared/puits/socle.ts`, `shared/puits/vues.ts`, `server/src/core/puits.ts`, `client/src/views/puits/Margelle.tsx`, `client/src/views/PuitsApp.tsx`, `server/test/{puits-enigmes,puits-devinettes,divins-puits}.test.ts`, `server/scripts/rendu-puits.ts`*

### L'atelier fait descendre : un palier par énigme écrite, la première fois qu'on la trouve

**Contexte** (le 5 décembre 2026) : « J'aimerais aussi que l'atelier compte dans les paliers. Comment penses-tu qu'on doit gérer les énigmes que l'on ne réussit pas du premier coup ? Potentiellement je veux avoir la possibilité de collectionner l'intégralité » ; et, de l'atelier même : « il faudrait le réorganiser en toutes les énigmes d'origine, non inventées, puis une section d'inventions » (le propriétaire). Depuis le premier jour, l'atelier rejouait tout sans rien faire descendre : qui y résolvait une énigme écrite la perdait comme corde (une énigme faite n'est plus tendue) sans avoir avancé.

**Décision** (ses réponses du même jour : « une devinette, un palier : c'est mérité si on trouve » ; « Option A » — une énigme apprise compte pour finir un genre ; et « D'accord » aux trois points de l'atelier) : **une énigme écrite fait descendre d'un palier la première fois qu'on la trouve**, hors d'une corde de son palier — à l'atelier, ou reprise d'un palier quitté (`CHUTE_DE_L_ATELIER`, `chuteHorsDUneCorde`, `shared/puits/socle.ts` ; `promesseDe`, `core/puits.ts`). Un seul, quel que soit son niveau : en corde, la même en vaut jusqu'à trois — le risque se paie au puits, et l'atelier ne devient pas la meilleure façon de descendre. **Jamais faite seulement** : ni rejouée, ni apprise — donnée au chat, sa solution s'est montrée —, ni une énigme inventée, qu'il tire sans fin. Et **trouvée dans ses essais**, comme une corde : la règle du 30 novembre (accuser chaque suspect l'un après l'autre) vaut ici aussi, et l'en-tête les compte de même. **Trois états** pour collectionner le Livre : trouvée, apprise (elle finit son genre, sous une marque moins belle), à retenter. **Ce palier n'est pas une corde** : il paie comme un autre, mais ne fait ni la mission du jour — elle veut `origine = 'puits'`, et une corde d'un palier quitté s'écrit `atelier` à sa fin —, ni l'Éclat, ni Sans filet, et ne se présente à aucun Divin : on y choisit son énigme. **Le passé est rendu** : les énigmes écrites trouvées avant ce jour rendent leur palier, une fois, à la première visite de la page (`crediterLAtelier`, `ComptesDuPuits.atelierCredite`), et le Sphinx le dit. L'atelier s'ouvre en deux parties, « Le Livre » puis « Mes inventions ».

**Ce qu'on a écarté** : la chute de la corde à l'atelier (un à trois paliers) — choisir une énigme facile du plus haut niveau y vaudrait autant que la tirer au sort ; un palier pour les inventions — sans fin, et au niveau qu'on choisit, elles feraient descendre à volonté ; un palier pour une énigme apprise — retaper une réponse montrée ne prouve rien (elle garde son expérience d'une étoile) ; rejouer chaque partie d'avant pour savoir si elle avait été trouvée dans ses essais — le journal ne le dit pas sans la rejouer, et le doute profite au joueur ; un drapeau du rattrapage dans une table à lui — une ligne par profil pour toujours, quand `puits_comptes` se relit déjà au réveil.

**Conséquence** : le Livre vaut autant de paliers qu'il a d'énigmes — les quatre cent vingt-neuf devinettes comprises, le choix du propriétaire —, et Dédale (250) comme Le Minotaure (500) s'atteignent aussi en le finissant. Une énigme écrite résolue à l'atelier n'est plus tendue en corde : elle a valu un palier, pas trois. Un palier descendu à l'atelier change les cordes, comme une corde : une corde laissée en route à ce palier se finit alors comme à l'atelier. Pendant une mise en ligne, l'ancien serveur ne relit pas `atelierCredite` (`comptesLus` ne garde que ce qu'il connaît) : une fin de partie qu'il écrirait après le rattrapage d'un profil l'effacerait, et ce profil serait crédité une seconde fois — une fenêtre de quelques secondes, en faveur du joueur. L'index de la mission change de nom (`idx_puits_parties_descentes`) : il tient l'origine, celui d'avant est retiré au démarrage.

*Fichiers : `shared/puits/socle.ts`, `shared/puits/gains.ts`, `shared/puits/vues.ts`, `server/src/core/puits.ts`, `server/src/core/campagne.ts`, `client/src/views/puits/Margelle.tsx`, `client/src/views/PuitsApp.tsx`, `server/test/{puits-gains-routes,puits-routes,puits-devinettes,puits-mission,puits-recompenses,puits-ecran,divins-puits,qg-puits}.test.ts`, `server/scripts/rendu-puits.ts`*

### Le Livre complet : trois énigmes écrites pour chaque genre qui n'en avait aucune

**Contexte** (le 5 décembre 2026) : « Je voudrais que d'abord les gens finissent toutes les énigmes dans l'original avant de pouvoir inventer des difficultés » (le propriétaire). Treize des trente-cinq genres n'avaient aucune énigme écrite — le Sphinx les inventait toutes : rien à y finir, rien à y collectionner, et un verrou des inventions genre par genre (la phase suivante du plan) n'y aurait rien eu à verrouiller.

**Décision** (« D'accord » à la proposition : « en figer trois par genre, qui paient comme les soixante-douze actuelles ») : chacun des treize garde **trois énigmes écrites, aux niveaux 1, 2 et 3** — cent onze au Livre, devinettes à part. **Les trois premiers niveaux** : ce sont ceux que tendent les douze premiers paliers, où un nouveau venu rencontre ainsi chaque genre par une énigme du Livre ; et le jour où les inventions d'un genre se verrouilleront derrière son Livre, la plus douce — le niveau 1, celle où l'on apprend la règle — ne sera pas une invention fermée derrière des originaux plus durs. Dix genres : **choisies parmi ce que le tirage invente, puis écrites en dur** — de soixante graines, celle dont le plus court est la médiane de l'échantillon, ni la plus brève ni la plus longue —, leurs données dans le fichier du moule : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Les dessins cachés : **trois dessins faits à la main**, hors de la bibliothèque du tirage. Les pièges et les rayons, dont le secret se tire au départ : **un nom et des mesures**, le secret tiré du nom et du tour — le même pour tous à la première partie. **Et le serveur ne tend jamais une graine dont le tirage refait une énigme du Livre** (`graineHorsDuLivre`) : pour une corde, celle du Sphinx, une invention de l'atelier.

**Ce qu'on a écarté** : les niveaux 2, 3 et 4, essayés d'abord — le niveau 1 serait resté aux seules inventions ; les niveaux 1, 3 et 5 — une salle des rayons du plus haut niveau, qu'on ne peut pas « apprendre » (son secret change après une conclusion fausse), aurait fermé son genre à qui ne la trouve pas ; figer des dessins tirés — une invention du même motif, sa grille montrée après la langue au chat, aurait dit le dessin du Livre ; un dessin de huit cases de côté — la salle y défile en 360 × 640 ; laisser une invention retomber sur une énigme écrite — au niveau 1 les genres ont peu d'énigmes, et une graine sur trois mille refaisait une salle écrite du scarabée, mesuré ; garder le tirage lui-même (`tirer`) — il aurait changé sous les parties en route et sous les pages ouvertes : la garde vit là où le serveur choisit une graine, et le tirage ne bouge pas ; écrire trente-neuf énigmes à la main, « chacune une idée neuve » — le vœu du plan, qui reste pour la suite : elles se remplacent une à une.

**Conséquence** : le Livre paie trente-neuf énigmes de plus, au barème des autres — 2 340 points d'expérience et 975 confettis au plus, à trois étoiles partout —, et autant de paliers à l'atelier. Le Livre refermé en demande trente-neuf de plus à qui ne le tient pas ; rangé, il reste à qui l'a. Œdipe (cinquante énigmes écrites à trois étoiles) se gagne sur un Livre plus large. Sur les douze premiers paliers, chaque genre peut tenir une corde écrite. Une graine écartée par la garde ne change rien à une partie en route : sa corde est déjà écrite.

*Fichiers : `shared/puits/moules/{blocs,compte,gardiens,jarres,minotaure,scarabee,ariane,astres,dessins}.ts`, `server/src/core/secretsDuPuits/{balance,cadenas,pieges,rayons}.ts`, `server/src/core/puits.ts`, `server/test/{puits-enigmes,puits-secrets}.test.ts`, `server/scripts/rendu-puits.ts`*

### Le verrou des inventions : à l'atelier, un genre n'invente qu'une fois son Livre fini

**Contexte** (le 5 décembre 2026) : « Je voudrais que d'abord les gens finissent toutes les énigmes dans l'original avant de pouvoir inventer des difficultés », et « bloquer les inventions du Sphinx tant qu'on n'a pas un certain seuil » (le propriétaire). À l'atelier, chaque genre offrait ses cinq niveaux d'inventions dès la première visite : on pouvait jouer sans fin un genre dont on n'avait ouvert aucune énigme écrite.

**Décision** (« verrou par genre, c'est bien » ; « Option A » : une énigme apprise compte) : à l'atelier, le Sphinx n'invente dans un genre qu'une fois **toutes ses énigmes écrites résolues** — trouvées, ou apprises après la langue au chat (`genreFini`, `shared/puits/socle.ts`). Une seule règle, lue des deux côtés : le serveur la juge en commençant une invention (409, « Finis d'abord mes énigmes écrites de ce genre : elles sont au Livre ») — pour la page ouverte avant la mise en ligne —, la page s'en sert pour dessiner le verrou. Fermée, la ligne d'un genre reste **visible, avec ce qu'il lui reste** (« 1 sur 3 au Livre · à finir d'abord »), et son toucher mène à ses énigmes du Livre. Le verrou ne s'ouvre pas en silence : la fin de la dernière énigme du genre le dit (`FinDUnePartie.genreFini`), et le Sphinx l'annonce en revenant, sur deux lignes de sa boîte.

**Ce qu'on a écarté** : un seuil de profondeur — il aurait ouvert d'un coup des genres jamais joués ; ne compter que les énigmes trouvées — une seule énigme trop dure aurait fermé son genre pour toujours, et la langue au chat aurait coûté deux fois ; cacher les genres fermés — on ne saurait pas ce qui s'ouvre, ni où aller ; un drapeau par genre rangé en base — la règle se relit de ses énigmes faites, sans rien écrire de plus ; fermer aussi les parties d'inventions déjà en route — elles se rouvrent par leur partie, rien n'est repris.

**Conséquence** : à la mise en ligne, les inventions de l'atelier se ferment à qui n'a pas fini le genre — les treize genres qui viennent de recevoir leurs énigmes écrites sont fermés à tous, le temps d'en résoudre trois. Une énigme écrite ajoutée plus tard à un genre referme ses inventions à qui l'avait fini, jusqu'à ce qu'il la résolve. Les cordes de la margelle ont leur règle à elles, décidée le soir même (la décision suivante).

*Fichiers : `shared/puits/socle.ts` (`genreFini`), `shared/puits/dire.ts` (`ditLeGenreFini`, `ditLeGenreFerme`), `shared/puits/vues.ts`, `server/src/core/puits.ts`, `client/src/views/puits/Margelle.tsx`, `client/src/views/PuitsApp.tsx`, `client/src/views/puits/puits.css`, `server/test/puits-banc.ts`, `server/test/{puits-routes,puits-ecran}.test.ts`, `server/scripts/rendu-puits.ts`*

### Le verrou et les cordes : les originaux d'abord, et la quatrième corde parmi les genres finis

**Contexte** (le 5 décembre 2026 au soir) : le verrou des inventions fermait l'atelier, pas la margelle. Les trois cordes tendaient une invention dès qu'un genre n'avait pas d'énigme écrite au niveau de la corde, et la quatrième, « Le Sphinx en invente une », inventait dans tout genre dès le premier jour : on rencontrait des inventions avant d'avoir ouvert un seul original, ce que le propriétaire ne voulait pas.

**Décision** (« Pour les cordes et verrou je valide ta recommandation ») : deux règles, une par sorte de corde.
- **Les trois cordes : les originaux d'abord.** Dans sa sorte, une corde tend une énigme écrite à son niveau tant qu'il en reste une au joueur — le genre tiré parmi ceux qui en ont encore, chacun la même chance — ; elle n'invente que lorsqu'il n'en reste aucune, et alors dans tout genre qui invente (`cordesDuPalier`).
- **La quatrième corde : parmi les genres finis seulement.** Elle lit le verrou de l'atelier (`genreFini`, `cordeDuSphinx`) : absente de la margelle tant qu'aucun genre n'est fini, elle invente ensuite dans ceux qui le sont. C'est, au puits même, ce qu'un genre fini ouvre.

**Ce qu'on a écarté** : verrouiller aussi les trois cordes genre par genre — cinq genres seulement ont une énigme écrite de niveau 5 (dix-huit de niveau 4) : tant qu'ils ne seraient pas finis, les cordes du plus haut niveau auraient manqué, et avec elles les descentes de trois paliers, Sans filet et ce qui ne se gagne qu'au niveau 5 ; une corde vide, ou d'un autre niveau que le sien — la margelle promet trois risques ; ouvrir la quatrième corde à un palier donné — un seuil de profondeur n'aurait rien dit des originaux.

**Conséquence** : à la mise en ligne, les cordes de chacun changent d'un coup (une partie en route garde la sienne), et la quatrième disparaît pour qui n'a fini aucun genre — une page ouverte avant s'entend dire quoi faire (409). Tant qu'il reste des originaux à un niveau, les genres qui en ont à ce niveau tiennent seuls la corde : les genres à plus d'énigmes écrites reviennent un peu plus souvent, et une corde de niveau 5 « à déduire » tourne d'abord entre deux genres. Un joueur qui a fini le Livre retrouve le puits d'avant : des inventions, chaque genre la même chance.

*Fichiers : `server/src/core/puits.ts` (`cordesDuPalier`, `cordeDuSphinx`, `commencer`), `server/test/{puits-enigmes,puits-routes,puits-gains-routes}.test.ts`, `server/scripts/rendu-puits.ts`*

### Un duel perdu se dit d'un mot, et un duel gagné par l'indice dit pourquoi

**Contexte** (la tablée du 5 décembre 2026, quatre retours sur cinq) : un duel perdu se disait dans les seuls mots du genre (« c'est pair. L'impair est dans ma patte »), et un joueur au lecteur d'écran ne savait plus s'il avait gagné ; « Un indice » jouait le coup qui gagne sans rien expliquer — « l'indice m'a fait gagner, je n'ai rien appris pour la suivante ».

**Décision** (« Pour les duels je prends aussi ta recommandation ») : la phrase d'une défaite commence par « Perdu : », aux trois duels ; et après un duel **gagné par un coup soufflé**, le Sphinx propose « Tu veux savoir pourquoi ? » et dit sa stratégie en mots (l'`explication` de la fiche, celle qu'il dit déjà après la langue au chat). Une énigme écrite y fige sa note — la question le dit avant qu'on choisisse, et le serveur l'apprend avant que la stratégie se montre (`solutionVue`), comme pour « la plus courte » d'un chemin.

**Ce qu'on a écarté** : dire la stratégie après une défaite — « où chercher, jamais quoi jouer » reste la règle tant qu'on cherche ; la proposer après toute victoire — gagné sans indice, il a trouvé seul ; un indice qui explique son coup en le soufflant — il dirait la recette avant la fin, pour le prix d'une étoile.

**Conséquence** : la note d'un duel écrit dont on a demandé le pourquoi ne monte plus (deux étoiles au plus, il y avait eu un indice). Rien ne change à une partie en route : ce sont des phrases et une question de l'écran, pas une règle du rejeu.

*Fichiers : `shared/puits/moules/{cailloux,dalles,tablette}.ts`, `client/src/views/PuitsApp.tsx`, `server/test/puits-ecran.test.ts`*

### Les gardiens dans le noir : des règles qui se combinent s'écrivent, et l'un d'eux réagit

**Contexte** (le 6 décembre 2026) : la sixième phase de la refonte du puits proposait des variantes de règle tirées, genre par genre. Le propriétaire a demandé un avis franc — « je veux vraiment avoir quelque chose qui change, et devoir avoir plusieurs règles combinées intelligemment » —, et la réponse a été : pas comme proposé ; une variante tirée donne la même énigme en plus pénible, et des règles qui se combinent *intelligemment* ne sortent pas d'un tirage. D'où un essai sur un seul genre, jugé en maquette avant tout code (`retours/2026-12-06/essai-gardiens/`). La première maquette — une clé, un gardien qui voit toute sa rangée, tout affiché — : « tout est trop prévisible. Il faudrait qu'on ne voie pas la détection des gardiens, qu'ils aient des patterns plus compliqués. » La seconde, faite après avoir regardé comment s'y prennent les jeux du genre (Hitman GO, Lara Croft GO, Deus Ex GO) : « c'est plus sympa », « c'est plus de la stratégie », « le curieux se comprend » — avec deux demandes, une explication en images de chaque gardien, et plus de retour d'un pas en arrière (« je veux que les gens y arrivent d'un coup »). Puis : « applique tes recommandations et code ».

**Décision** : **six salles écrites pour le Livre**, à la suite des trois veilles, aux niveaux 2, 3, 3, 4, 4 et 5 — jamais tirées. **On n'y voit plus ni les rondes ni ce que les gardiens voient** (`FicheDesGardiens.noir`) : chacun montre son nez, tourné vers où il regarde. **Trois gardiens, une règle chacun** — de près, la case devant lui, tout gardien attrape : le rondier de toujours ; **la girouette**, sur place, un quart de tour à chaque tour vers sa droite, qui voit toute sa rangée ; **le curieux**, qui va voir là où il a aperçu le joueur, y regarde un tour, puis rentre — le seul qui *réagit*, et se montrer devient un geste. Un regard s'arrête à un pilier, au mur et à un autre gardien ; une salle peut sceller son escalier derrière une clé. Rien n'est tiré au sort : la mémoire du curieux est dans l'état, et une partie se rejoue toujours de la seule liste de ses gestes. Les trois recommandations appliquées : **(1) elles se réussissent d'une traite** (`Fiche.dUneTraite`, `ETOILES_APRES_UNE_PRISE`) — pris, le plateau figé montre en rouge ce qui a vu, on repart de l'entrée, et la troisième étoile de la partie s'envole ; observer (attendre, « Du début ») ne coûte rien ; **(2) les trois veilles gardent leur rouge et leurs pointillés** — on y apprend la règle en la voyant, puis la lumière s'éteint ; **(3) « Montre-moi »** présente chaque gardien la première fois qu'une salle le montre, dans une petite salle fabriquée pour lui dont les images sortent de la règle même, et « Relire » le ramène.

**Comment les salles ont été choisies** : par un solveur, parmi des centaines de milliers tirées sur une consigne par salle — une seule plus courte façon dans chacune ; dans les quatre qui ont un curieux, aucune issue si être aperçu de lui valait d'être pris (il faut se montrer) ; dans la dernière, la girouette, le rondier et la clé allongent chacun le chemin. Ces mesures disent qu'une salle exige l'idée qu'elle doit apprendre, pas qu'elle est agréable : c'est en jouant que le propriétaire l'a dit.

**Ce qu'on a écarté** : des variantes tirées pour les inventions (la proposition d'origine) ; des rondes simplement plus longues — plus d'attente, pas plus d'idée ; garder le rouge à l'écran — c'est lui qui rendait tout prévisible ; « Reprendre ce pas » après une prise (dans la maquette, retiré à sa demande) ; une prise sans prix — le rouge ne paraît qu'après une prise, et gratuite, se faire prendre exprès devenait la façon d'éclairer la salle ; passer les trois veilles dans le noir — elles seraient plus dures au même niveau, pour des joueurs qui les ont déjà faites ; faire inventer la girouette et le curieux au Sphinx — son tirage ne change pas, une partie en route s'y rejoue.

**Conséquence** : cent dix-sept énigmes au Livre. Ce que six énigmes écrites de plus déplacent, par les règles déjà en place : elles paient comme le Livre, une fois, à leur meilleure note ; **les inventions des gardiens se referment** à qui avait fini le genre, jusqu'aux six nouvelles, et la quatrième corde ne tire plus chez eux d'ici là — rien n'est repris, ni étoiles, ni or, ni profondeur — ; les cordes à manœuvrer tendent une énigme écrite de plus aux niveaux 2 à 5 ; Le Livre refermé en demande six de plus à qui ne le tient pas ; Œdipe se gagne sur un Livre plus large. Une salle sans rien de neuf — les trois veilles, toute salle inventée — se joue **exactement** comme avant : même état, champ pour champ, même verdict (l'épreuve la compare, pas à pas, à la règle d'avant) ; aucune règle neuve n'entre donc dans la corde (`REGLES_DU_PUITS`). Une page ouverte avant la mise en ligne ne connaît pas les six salles : elle s'entend dire de se recharger, comme pour toute énigme arrivée depuis.

*Fichiers : `shared/puits/moules/gardiens.ts`, `shared/puits/socle.ts` (`dUneTraite`, `etoilesDe`), `shared/puits/dire.ts`, `client/src/views/puits/plateaux/Gardiens.tsx`, `client/src/views/puits/exemples/`, `client/src/views/PuitsApp.tsx`, `server/test/{puits-enigmes,puits-ecran}.test.ts`, `server/scripts/rendu-puits.ts`*

### Les strates du puits : la profondeur qu'on montre, sans rien payer de plus

**Contexte** (le 29 novembre 2026 au soir) : le puits n'a pas de fond, mais toutes ses récompenses marquantes tombent avant le palier 150, et sa difficulté plafonne au palier 18 — au-delà, chaque palier ressemblait au précédent. Le propriétaire a retenu, parmi les idées proposées, les strates : « J'aime bien l'idée des strates ».

**Décision** : la descente traverse des strates de plus en plus épaisses (25, 25, 50, 50, 100, 100, puis 150 sans fin), sept nommées du Sable au Magma, puis sans nom ; chacune son nom sur la margelle, sa couleur en lueur et sur la pierre, une réplique du Sphinx au passage, et une **carotte de forage** — les strates traversées en couches colorées — sur la margelle et la carte du joueur. **Purement visuelles** (le choix du propriétaire, parmi « une contrainte par strate », « une porte pour entrer », « un fossile à collectionner ») : ni règle de jeu, ni gain, ni avantage (invariant 8). Une règle pure, partagée (`shared/puits/strates.ts`), lue de la profondeur que le serveur dit (invariant 1).

**Ce qu'on a écarté** : des strates régulières (toutes les 25 ou les 50 paliers) — vite banales, ou trop rares au début ; une ligne de plus à la margelle — elle tient en 360 × 640 à quelques pixels, la strate prend la place du sourcil et la carotte se pose dans le titre.
### Les récompenses du puits suivent les strates, et la descente sans fin a les siennes

**Contexte** (le 30 novembre 2026) : le propriétaire, « le puits n'étant pas ouvert mais que potentiellement on peut aller très vite dans les paliers, propose-moi des récompenses à rajouter », puis « fait tout ce qui te semble pertinent ». La corde la plus dure fait descendre de trois paliers : le Spéléologue d'or tombait en vingt cordes, Dédale en trente-quatre, le dernier fond en cinquante, puis plus rien ; les pistes de genre comptent les énigmes inventées, sans fin, et leur or tombait en une semaine — Le Stratège au huitième duel, ses seuils datant de quand seuls dix duels écrits existaient ; et les centaines de devinettes ne comptaient pour aucune piste.

**Décision** : tant que le puits n'existe pas en production, on recale sans rien reprendre — après, un fond ou un thème relevé se reprendrait à qui l'a. Tout ce qui tombe à la profondeur se pose à l'entrée d'une strate : le Spéléologue au Calcaire, à la Nappe et au Magma (25, 100, 350), La Descente à l'Argile, Le Papyrus à la Nappe, Le Labyrinthe au Granite, La Nuit du Sphinx et Dédale à l'Obsidienne, Sans fond et un légendaire de plus, Le Minotaure, à la huitième (500) — La Margelle reste au palier 10, le premier cadeau. Les pistes de genre passent à 10 · 40 · 120, Le Stratège à 5 · 20 · 60. Une piste de plus, L'Énigmiste, pour les devinettes trouvées sans en avoir vu la réponse. Cinq exploits : Sans filet (dix cordes d'affilée à la plus dure), Le Livre refermé (toutes les énigmes écrites), Une strate de plus — le seul qui se regagne, à chaque strate passé le Magma : la profondeur paie sans fin, sur l'étagère aussi —, et deux coups du sort, L'Entêté (né des essais sans fin du même jour) et Le Chat du Sphinx. Et une gerbe, Le sable, à l'or du Spéléologue, tue comme les fonds tant que le puits reste une surprise.

**Ce qu'on a écarté** : un titre au plus profond du classement — il pousserait à la course plutôt qu'au jeu ; un fond ou un thème de plus au fond — le légendaire et Une strate de plus suffisent ; des seuils mesurés sur le temps d'une corde — personne n'a encore joué au puits en production, on compte en cordes.

**Conséquence** : un seuil de profondeur de plus se pose à l'entrée d'une strate (`strateDe(p).debut === p`, que les épreuves vérifient), et les tranches du QG le suivent. En chemin, un bug d'avant : la relecture d'une ligne de comptes au réveil (`comptesLus`) laissait tomber les confettis des devinettes, qui sortaient du solde jusqu'à la partie suivante ; chaque champ s'y relit depuis.

*Fichiers : `shared/puits/gains.ts`, `shared/hautsfaits.ts`, `shared/fonds.ts`, `shared/themes.ts`, `shared/gerbes.ts`, `shared/legendaires.ts`, `shared/trophees.ts`, `shared/qgPuits.ts`, `server/src/core/puits.ts`, `server/src/auth/profiles.ts`, `server/scripts/anime/legendaires.ts`, `server/test/puits-recompenses.test.ts`*
### Les fonds du puits : un par strate, peints, et un dessiné de la profondeur

**Contexte** (le 30 novembre 2026) : le propriétaire, « est-ce que ça serait possible d'avoir des fonds de cartes supplémentaires et plus jolies ? », puis « je parle en récompense pour le puits ». Les quatre fonds du puits, dessinés en CSS la veille — une grille brune, des cercles, un bleu presque vide —, étaient les moins beaux de la collection, alors qu'ils se gagnent en descendant. Trois essais peints d'abord, jugés sur une vraie carte (la Margelle, la Nappe, le Sanctuaire) : « c'est top ; go ».

**Décision** : un fond peint par strate, à l'entrée de la sienne — La Margelle (10), La Grotte calcaire (25), La Descente (50, l'Argile), La Nappe (100), Le Labyrinthe (150, le Granite), L'Obsidienne (250), Le Magma (350), Sans fond (500) —, chacun sa palette, celle de sa strate ; Les Profondeurs à la neuvième (650), la première sans nom, **dessinées de la profondeur même** — ses neuf dernières strates en anneaux, la sienne au fond : le seul fond qui change encore en descendant, sans fin, la réponse en fond de carte à « récompenser le fait de descendre de manière infinie » ; et le Sanctuaire du Sphinx à l'exploit Le Livre refermé, le but de fin des énigmes écrites. Chaque voile se juge sur la carte (la Nappe plus claire, le Calcaire, le Sanctuaire et Sans fond plus épais), et la règle de surprise reste : rien ne les nomme à qui le puits est scellé et n'a rien fait.

**Ce qu'on a écarté** : garder les dessins en CSS et en ajouter d'autres — ils restaient les moins beaux ; un fond peint par strate sans nom — il en faudrait sans fin, et une image ne dirait pas où l'on en est ; Les Profondeurs en bandes plates — chaque strate passait derrière une ligne de la carte comme un fond de rangée. La décision de la veille écartait « un fond de plus au fond » : Les Profondeurs n'en sont pas un de plus à atteindre, mais le seul qui suit le joueur.

**Conséquence** : `Fond.puits` dit ce qui l'ouvre, un palier ou un exploit ; la carte pose Les Profondeurs en style de sa profondeur (`--profondeurs`), les vignettes, qui ne la savent pas, gardent celles de leur palier, recopiées dans la feuille et comparées par une épreuve. Les tranches du QG prennent la neuvième strate. Peints pour environ 1,30 $ (neuf images, `decors.ts --groupe=puits`).

*Fichiers : `shared/fonds.ts`, `shared/puits/strates.ts`, `shared/style.ts`, `shared/qgPuits.ts`, `client/src/styles.css`, `client/src/components/CarteJoueur.tsx`, `server/scripts/anime/decors.ts`, `server/scripts/rendu-carte.ts`, `server/test/puits-fonds.test.ts`*
### Le compagnon grandit partout ; la margelle annonce ce qui vient

**Contexte** (le 30 novembre 2026) : à « il manque des récompenses au puits ? », la réponse était non, mais trois manques — on ne voit pas venir les récompenses, le compagnon ne grandit pas au puits, et huit pistes sur neuf n'ouvrent rien. Le propriétaire : « Le compagnon devrait grandir dans tous les modes de jeu, cabinet et puits compris. Tu peux faire 1 et 2 ».

**Décision** : le compagnon de la niche grandit dans tous les modes qui paient des bonnes réponses — le Cabinet le faisait déjà (ses pièces jugées sont des réponses du journal de la campagne, sous le compagnon de la niche) ; au puits, chaque énigme que le joueur trouve lui-même : une écrite la première fois, une tirée à chaque fois au puits, à l'atelier tant qu'elle paie. Le Sphinx de l'accueil n'en est pas : il ne paie ni confettis ni expérience. La margelle dit, dans la ligne de sa profondeur, ce que le prochain palier qui ouvre quelque chose garde ; le Sphinx en nomme chaque cadeau au toucher.

**Ce qu'on a écarté** : une ligne de plus sur la margelle — elle tient à 7 px dans son pire cas ; tout compter à l'atelier, qui tire des énigmes sans fin ; nommer le puits dans « Comment ça marche » — il reste une surprise : « où que tu joues » ; une récompense pour les pistes de genre, en attendant que des testeurs disent si elles manquent d'enjeu.

**Conséquence** : un mode de plus qui paie des bonnes réponses les retient sous le compagnon de sa niche et rejoint `justesAvecEux`. Une récompense de plus à la profondeur s'annonce d'elle-même, si elle passe par les constantes que `prochainPalier` lit.

*Fichiers : `shared/puits/gains.ts`, `shared/puits/prochain.ts`, `shared/puits/vues.ts`, `server/src/core/puits.ts`, `server/src/auth/profiles.ts`, `client/src/views/puits/Margelle.tsx`, `client/src/views/PuitsApp.tsx`, `client/src/components/MonCompagnon.tsx`, `server/test/puits-recompenses.test.ts`*
### Les trophées se rangent par mode, et se disent avec les mêmes mots
**Contexte** : « très confus, les trophées que les gens gagnent » — dix lignes les rangeaient selon la logique du code (« Paliers des soirées », « Paliers de toujours »…), un même exploit tombait sous deux noms (Le Laurier et le palier du Champion du jour, aux mêmes seuils), et chaque fin de partie montrait ses gains à sa façon.

**Décision** : un album dans « Ma collection », une page par mode — pistes en bronze, argent, or, chaque étape disant ce qu'elle ouvre (`shared/pistes.ts`), puis exploits, coups du sort, palmarès, ligues, maîtres, écussons (`shared/trophees.ts`) ; un seul écran des gains à la fin de chaque mode (`shared/gains.ts`) ; et des mots fixés : un trophée, tout ce qui se gagne par un exploit ; bronze, argent, or, les étapes d'une piste ; des étoiles, la note d'une partie ; un palier, l'étape d'un sentier. Aucun barème ne change.

**Conséquence** : une « médaille » ou un « badge » de plus rendrait l'écran confus que ce lexique a remplacé ; Le Laurier se compte dans la piste du Champion du jour (`ABSORBES`) ; le code garde ses anciens noms (`HAUTS_FAITS_DE_CARRIERE`, `clePalier`, `XP_PALIER`).

*Fichiers : `shared/pistes.ts`, `shared/trophees.ts`, `shared/gains.ts`, `client/src/components/Gains.tsx`*

### Huit fêtes dans l'année, et un timbre par fête et par an
**Contexte** : le 1er novembre 2026, le propriétaire choisit, parmi les pistes proposées pour les joueurs, d'approfondir les fêtes : trois seulement — Halloween, Noël, le Nouvel An, d'octobre à janvier —, et rien de février à septembre. Le budget de peinture est de 4,25 € : de quoi peindre cinq légendaires, pas un décor par fête. Une maquette (des timbres dessinés en SVG, le carnet, la fin qui les montre) est validée : « C'est validé, vas-y, code les fêtes et peins les légendaires. »

**Décision** : cinq fêtes de plus, une tous les deux mois environ — la Saint-Valentin, Pâques (du vendredi saint au lundi, `paquesDe`), la Fête de la musique, l'été, la rentrée —, chacune son légendaire peint (la Rose, l'Œuf d'or, le Gramophone, le Coquillage, le Cartable) et sa gerbe, les trois d'avant aussi ; à partir de 2027 seulement (`depuis`), pour qu'aucun recalcul ne les ouvre aux soirées passées. Par les deux chemins qui ne coûtent rien de plus — quelques jours de quiz du jour, une soirée ces jours-là — : ni joker ni gardien, l'expédition et le Cabinet gardent les trois de leur saison. Et ce qui fait revenir chaque année, gratuit : **un timbre par fête et par an**, dessiné (`Timbre.tsx`), gagné par les mêmes chemins que le légendaire, rangé avec sa saison (`timbre:<fête>:<année>`), et le carnet des fêtes dans « Ma collection » (`shared/timbres.ts`).

**Conséquence** : un légendaire de fête ne se gagne qu'une fois, son timbre chaque année — la seule récompense qui se perd si l'on manque la fête (« Manqué », sans rattrapage), et rien de plus que de l'affichage (invariant 8). La peinture a coûté environ 1,12 $ en lot (Gemini, à moitié prix). `VERSION_BAREME` 8 et `VERSION_DES_JOURS` 2 ont rangé les timbres d'Halloween 2026 des saisons déjà gagnées ; une fête de plus prendra son `depuis` à l'année qui vient.

*Fichiers : `shared/saisons.ts`, `shared/timbres.ts`, `shared/legendaires.ts`, `shared/gerbes.ts`, `server/src/core/saisons.ts`, `server/src/core/jour.ts`, `server/src/auth/profiles.ts`, `client/src/components/{Timbre,CarnetDesFetes}.tsx`, `server/test/fetes.test.ts`*

## Le profil

Le détail : [le profil](../produit/le-profil.md).

### L'accueil, le profil et la boutique sont une seule page
**Contexte** : demander « quelle soirée ? » avant de savoir qui est là n'avait pas de sens pour qui revient ; mais la moitié d'une salle n'aura jamais de profil, et rien ne doit lui coûter un geste de plus.

**Décision** : `/`, `/profil` et `/boutique` sont la même page, qui lit son adresse ; sans profil, elle s'ouvre sur trois gros boutons du même format, « Jouer sans compte » d'abord, sans défiler en 360 × 640 ; `LandingApp`, malgré son nom, ne sert que les adresses inconnues.

**Conséquence** : les écrans du profil et leurs catalogues viennent à la demande, jamais sur l'accueil anonyme, qui partage le fichier.

*Fichiers : `client/src/views/ProfilApp.tsx`, `client/src/main.tsx`, `client/src/components/PanneauxDuProfil.tsx`*

### L'accueil d'un profil tient sur un écran, ses boutons en lignes
**Contexte** : « J'aimerais revoir la visualisation de l'accueil pour qu'elle soit plus compacte. Je ne veux pas revoir le style car je trouve cela bien mais j'aimerais que tout soit visible sans avoir à Scroll plus bas » (le propriétaire, le 9 novembre 2026). En 360 × 640, l'accueil d'une habituée faisait 1 096 pixels pour 575 visibles au-dessus de la barre du menu : le haut — soi, « À la une », les missions — en prenait 285 avant le premier bouton, et chaque gros bouton passait sur deux ou trois lignes de texte. Une maquette posée dans le vrai code proposait deux dispositions, les lignes ou les tuiles (`retours/2026-11-09/accueil-compact/`) ; le même jour : « Je valide les lignes, tu peux les implémenter. Suit tes recommandations ».

**Décision** : une carte par section, ses boutons en lignes, un filet entre eux, une seule ligne de texte sous chaque titre — les mêmes boutons, les mêmes noms, les mêmes adresses, dans le même ordre, et rien du style. Le quiz du jour et le défi de la semaine sont deux lignes, toutes deux visibles : la tuile à deux onglets du 19 octobre 2026 montrait le défi sans prendre un bouton de plus ; en lignes, les deux tiennent dans sa place, et elle s'en va. La ligne d'un bouton se dit en deux temps — l'essentiel, une trentaine de caractères, puis une suite dont la feuille ne montre que les morceaux qui tiennent entiers ; le lecteur d'écran lit toute la phrase. La page prend la hauteur de l'écran au-dessus du menu, et ses lignes, de 48 pixels au moins, se partagent ce qui reste, à trois pas de hauteur d'écran. Écartés : les tuiles deux par deux — des titres sur deux lignes en 360 de large, une pastille à une place nouvelle, et la disposition qui tient le moins bien au texte agrandi — ; une place au-dessus des boutons pour la ligne du lendemain et « Installer l'application », des lignes de passage, laissées dessous sur le petit téléphone.

**Conséquence** : tout tient à quelques pixels sur le petit téléphone — treize entre le dernier bouton et le menu. Un mode de plus est une ligne de 48 pixels qui passe dessous ; une ligne de plus dans la page se regarde aux quatre tailles (`server/scripts/rendu-accueil.ts`, qui sort en erreur si l'habituée, le débutant, l'Ivoire ou l'affiche d'une nouveauté défilent). Ce qu'il faut lire au téléphone ne va jamais dans la suite d'une ligne : à la suite de la ligue et de la cote, « · encore 3 duels pour ta récompense » ne paraissait que sur une tablette ou un ordinateur — la maquette croyait que la phrase tiendrait sur une rangée de 390 de large ; elle fait 58 caractères, une rangée de téléphone en montre 35 à 40. Depuis le 10 novembre 2026, tant qu'il reste des duels à jouer pour la récompense de lundi, c'est elle que la ligne des duels dit d'abord (« Encore 3 duels pour ta récompense »), la ligue et la cote à la suite ; la récompense acquise, « Ligue d'or · cote 1084 », puis ce que lundi versera. Sur un téléphone de moins de 720 pixels de haut, une soirée où revenir prend la place d'« À la une » ; et le texte agrandi à 130 % fait encore défiler la page, de 125 pixels au lieu de 835. Depuis le 10 novembre 2026 aussi, l'affiche d'une nouveauté se couche en bandeau sur un téléphone : en grand, à la place d'« À la une », elle faisait défiler l'accueil de 179 pixels en 360 × 640 et de 67 en 390 × 844 — le seul cas que la maquette n'avait pas photographié, et le dernier où un téléphone d'aujourd'hui défilait encore (le propriétaire, le 10 : « applique aussi tes recommandations »). Sous 940 pixels de haut ou 600 de large — tous les téléphones —, la même affiche, ses mots et son lien, tient sur une rangée — 64 pixels sur le petit téléphone, 96 sur un grand : sa scène et « Nouveau » à gauche, son titre et son geste à droite, « Plus tard » au coin, et le bandeau entier mène à la page. Sa phrase ne se montre qu'en grand, le lecteur d'écran la lit toujours ; un titre n'est jamais coupé, le plus long que le QG accepte prend une troisième ligne ; la page se resserre de deux pixels entre ses blocs quand le bandeau s'y montre. Au-delà — une tablette debout, un grand écran —, l'affiche garde sa place entière.

*Fichiers : `client/src/components/AccueilDesRoles.tsx`, `client/src/components/Pieces.tsx`, `client/src/components/AfficheDeLaNouveaute.tsx`, `client/src/styles.css`, `server/scripts/rendu-accueil.ts`, `server/test/accueil-compact.test.ts`, `server/test/affiches.test.ts`, `retours/2026-11-09/accueil-compact/README.md`*

### La loge essaie avant de porter
**Contexte** : six pages, une par pièce, enregistraient à chaque toucher — on portait pour de bon ce qu'on voulait seulement regarder, et l'on ne voyait pas le reste de sa tenue.

**Décision** : un toucher essaie, la carte en tête le montre, et « Porter » envoie tout l'essai d'un seul `PUT /api/joueur/moi`, que le serveur valide champ par champ avant d'écrire : tout passe, ou rien. Les règles de l'essai sont pures.

**Conséquence** : une pièce de plus se branche dans l'essai, la barre, le « Nouveau », la validation et l'annonce au lecteur d'écran (la recette « Ajouter une pièce à la loge »).

*Fichiers : `shared/loge.ts`, `client/src/components/Loge.tsx`, `server/src/auth/profiles.ts`, `server/test/loge.test.ts`*

### Ce qu'on porte se relit, il ne se fige pas
**Contexte** : jugé une fois au `player:join`, un emoji de collection restait à côté de « Niv. 1 » quand une soirée retirée faisait redescendre son porteur ; et l'archive ne gardait que l'emoji de l'inscription, si bien que le bilan montrait un emoji à qui portait un légendaire.

**Décision** : l'avatar se lit par `avatarPorte`, jamais dans la colonne ; la fiche d'une soirée se relit à chaque diffusion (`Party.relireAvatars`) ; ce que la salle voit d'un profil passe par une seule règle, `badgeDe`, lue en mémoire à chaque instantané et par les pages d'une soirée archivée.

**Conséquence** : un niveau perdu, un haut fait retiré, un fond plus mérité cessent de se voir sans rien réécrire, et reviennent avec ce qui les ouvrait.

*Fichiers : `server/src/auth/profiles.ts`, `server/src/core/party.ts`*

### Un seul avatar peint à la fois, dans une seule colonne
**Contexte** : légendaires, puis Divins, portraits du savoir et compagnons remplacent tous l'emoji.

**Décision** : une colonne, `profiles.legendaire`, dont la clé dit la sorte (`lg:`, `dv:`, `br:`, `cp:`) ; choisir un emoji l'ôte ; le serveur vérifie au choix, puis relit légendaires, Divins et formes de compagnon à chaque affichage, et croit les portraits ; ni un portrait ni une forme atteinte ne se perdent.

**Conséquence** : une sorte de plus se branche partout où la colonne se lit — la validation (`ProfileStore.update`), `legendairePorte`, la cible de l'Éclat, le chargement des dessins, `Avatar`, l'album, la grille et l'essai de la loge, l'annonce d'un choix ; c'est ce qu'ont demandé les compagnons.

*Fichiers : `server/src/auth/profiles.ts`, `shared/loge.ts`, `shared/album.ts`, `client/src/components/Avatar.tsx`*

### La métamorphose d'un compagnon est une forme de plus, qu'on choisit
**Contexte** : peintes le 13 octobre 2026, les métamorphoses de lumière que l'Éclat ouvre ne partaient pas — « quelqu'un a eu le loup compagnon en éclaté mais son avatar n'a pas changé ». Livrées d'abord à la place de la forme ultime éclatée, comme la version rare d'un légendaire, elles retiraient au joueur le loup des étoiles qu'il avait fait grandir : « je veux que ce soit un choix » (le propriétaire, le 19 octobre 2026).

**Décision** : chacune a sa clé (`cp:loup-tempete`, `Compagnon.lumiere`), hors des quatre formes où il grandit ; ouverte à sa forme ultime quand l'Éclat brille sur lui (`metamorphoseOuverte`), elle se porte comme une forme — une case de plus dans la loge — et se montre dans sa niche — `montree` à 4 —, deux choix séparés ; rien ne change d'office, et la loge comme « Décorer » (« Ma niche » jusqu'au 20 octobre 2026) la marquent neuve tant qu'il ne l'a pas vue. L'Éclat ne change le dessin d'aucune forme : ses paillettes les annoncent.

**Conséquence** : partout où une forme se lit, elle passe — l'album, la grille, l'essai, la validation (`verifierLaForme`), `legendairePorte`, qui la referme avec l'Éclat ; et ce qui compte les formes où il grandit (`FORMES_DES_COMPAGNONS`, `JUSTES_DES_FORMES`, `prochaineForme`) ne la voit pas.

*Fichiers : `shared/compagnons.ts`, `server/src/auth/profiles.ts`, `client/src/components/Niche.tsx`, `client/src/components/Ouverts.tsx`*

### La luciole se gagne, et ne se montre que dans la collection
**Contexte** : peinte le 18 octobre 2026 pour l'Expédition — « que certains hauts faits récompensent de nouveaux compagnons, comme la luciole » —, elle n'était branchée nulle part ; la maquette la montrait en silhouette en boutique, « à gagner en Expédition ». Le 20 octobre, le propriétaire : « que dans la collection pas boutique ».

**Décision** : un compagnon du catalogue comme les autres, qui dit où il se gagne (`Compagnon.gagne`) ; la boutique, son achat, le coffre, « À la une » et « Adopter » ne lisent que ceux qui se vendent (`COMPAGNONS_DE_LA_BOUTIQUE`), l'album les lit tous. La Première traversée l'offre — la première expédition menée au bout —, à prix nul comme un compagnon du coffre, dans une niche vide seulement (`ProfileStore.offrirUnCompagnon`, appelé par `garderUnGardien` avant de clore) ; qui avait déjà mené une expédition au bout l'a reçue une fois au démarrage. Pas de trophée de plus : la Première traversée nomme sa voie, sans expérience ni rareté à mesurer.

**Conséquence** : un compagnon de plus « à gagner » prend `gagne` et son lieu, et rien de la boutique ne le montre ; `Compagnon.lumiere` est facultatif, et `metamorphoseOuverte` lit le compagnon — celui qui n'en a pas ne promet rien. Le solde et les ventes du QG l'ignorent (prix nul).

*Fichiers : `shared/compagnons.ts`, `shared/album.ts`, `server/src/auth/profiles.ts`, `server/src/core/campagne.ts`, `client/src/components/Ouverts.tsx`*

### La carte : une règle, trois portes
**Contexte** : la carte ne s'ouvrait qu'en soirée, sur un nom ; chacun composait sa tenue sans jamais la voir, et la carte d'un autre, hors soirée, était réduite à deux gestes.

**Décision** : `carteDuProfil` calcule la moitié profil pour la carte d'un invité, la sienne et celle de tout profil non masqué ; la vitrine n'a qu'une règle, `vitrineDeLaCarte` ; la vitrine d'office ne montre jamais un coup du sort ni un prix du palmarès — la carte se montre à la salle, et elle rangeait six fois L'Éclair.

**Conséquence** : un champ de plus sur la carte s'ajoute là, pas dans une route ; aucune porte ne rend d'identifiant de connexion.

*Fichiers : `server/src/core/carte.ts`, `shared/carte.ts`, `server/src/auth/profileRoutes.ts`*

### La carte d'un joueur, une carte à collectionner
**Contexte** : le compagnon avait sa ligne sous l'avatar — « ça fait tout descendre » (le propriétaire, le 20 octobre 2026) : la carte d'une habituée faisait 1 036 pixels pour 427 visibles, et ses chiffres ne se lisaient qu'en défilant deux écrans. Sur trois maquettes, il a choisi la plus créative — « J'adore la carte à collectionner […] J'aime beaucoup retourner la carte » —, ses pastilles passées dans le tableau des chiffres, la croix « en bas », le cadre « de la ligue actuelle ».

**Décision** : deux faces dans la même case, la taille de la plus grande, jamais plus haute que les trois quarts de l'écran ; au recto, qui il est et ce qu'il fait ce soir — son avatar en grand dans l'illustration, son compagnon perché au coin ; au dos, un seul tableau, ses écussons, sa collection. Le cadre est celui de sa ligue actuelle aux duels (`cadreDeLaCarte`), aux métaux de sa bordure, sans duel classé celui de tous ; la croix et « Retourner la carte » sous elle, hors de ce qui défile. Son fond de carte tapisse les deux faces, comme la boutique le montre (« et le fond ne peut pas couvrir recto et verso ? », le même jour). La carte n'est plus un `.card` : ses faces ont leur sol, qu'aucun thème ne repeint.

**Conséquence** : ce qui s'ajoute à la carte choisit sa face ; un chiffre de plus va au tableau du dos (`cadransDuDos`), jamais en pastille ; un invité sans profil n'a pas de dos. Le compagnon s'ouvre en grand comme l'avatar, et ce qui précède l'illustration laisse sa place à la niche perchée.

*Fichiers : `client/src/components/CarteJoueur.tsx`, `client/src/styles.css`, `server/scripts/rendu-carte.ts`, `server/test/carte-a-collectionner.test.ts`*

### La carte en quatre faces : son savoir en radar, ses sentiers, et le doigt qui la retourne
**Contexte** : « J'aimerais ajouter une carte radar pour les joueurs où on peut voir les forces et faiblesses en fonction des catégories. Ça se rajouterait à la carte joueur que l'on pourrait swipe pour avoir plus d'info. Aussi de voir les paliers de la campagne / maître obtenu » (le propriétaire, le 31 octobre 2026). Sur la maquette (`retours/2026-10-31/carte-radar/`) : « Tout le monde voit les faiblesses ».

**Décision** : deux faces de plus après le dos, chacune s'il a de quoi la remplir — son savoir, un radar des douze catégories (sa part de bonnes réponses aux QCM, tous modes de jeu, dès dix QCM ; une forme quand les douze sont connues, des pétales sinon), ses forces et ce qui lui reste à conquérir ; ses sentiers commencés, en anneaux de douze crans autour de leur dernier avatar. Le serveur les pose de ce que la carte lisait déjà (`carteDuProfil` : la carrière et le savoir hors des soirées, les paliers des maîtres) ; la page les dérive par deux règles pures (`radarDuSavoir`, `sentiersDeLaCarte`). La carte se retourne de face en face : « Retourner la carte » montre la suivante, le doigt qui glisse de côté la suivante ou la précédente, avec le retournement aimé du dos ; une vraie carte n'ayant que deux côtés, la face montrée et celle qu'elle quitte se les partagent selon ses demi-tours (`placeDeLaFace`), les autres rangées à leur place. Des gemmes serties au pied du cadre disent où l'on en est. Puis, le même jour, « Ajoute aussi la comparaison avec la moyenne des joueurs » : la moyenne de leurs parts — le joueur moyen, pas le total de tous, où le plus assidu pèserait pour cent —, parmi ceux qui ont leurs dix QCM dans la catégorie, dès dix joueurs (`moyennesDuSavoir`), tous modes de jeu ensemble, comme le radar de chacun ; comptée en fond par le serveur — les soirées et le quiz du jour d'une lecture chacun, la campagne de son journal en mémoire —, gardée un jour en mémoire et dans `meta`, et jamais attendue (`ProfileStore.moyennesDesJoueurs`). Écartés : faire défiler les faces du dos en carrousel sans le retourner — le retournement était le geste aimé de la carte ; des onglets sur la carte, qui prenaient une ligne qu'aucune face n'avait en 360 × 640 ; la recompter à chaque réveil de l'hébergeur — sept par jour, chacun parcourant toutes les réponses du quiz du jour au quota de Turso — ou à chaque carte ; un bouton pour la montrer ou la cacher, une ligne de plus.

**Conséquence** : une face de plus s'ajoute à `facesDeLaCarte` et prend sa place dans la case ; chaque face d'une habituée tient en 360 × 640 (`rendu-carte.ts` le mesure, et y glisse du doigt). Les avatars des sentiers ne se demandent qu'une fois la carte retournée. Ce que la salle lit du savoir d'un joueur est ce que lit sa page.

*Fichiers : `shared/carte.ts`, `server/src/core/carte.ts`, `server/src/auth/profiles.ts`, `client/src/components/CarteJoueur.tsx`, `client/src/styles.css`, `server/scripts/rendu-carte.ts`, `server/test/carte-savoir.test.ts`*

### Un avatar touché sur la carte d'un autre dit comment il l'a eu
**Contexte** : « Quand on regarde la carte de quelqu'un, pouvoir cliquer sur les avatars qu'ils ont eus et que ça nous dise comment ils l'ont eu ? […] Plutôt que de devoir retenir la tête de l'avatar et fouiner […] je vois que Ben a eu 3 avatars (pas des divins) que je n'avais jamais vus ! » (le propriétaire, le 22 décembre 2026). Au dos, sa collection n'était que des dessins, leur nom dans une infobulle que le téléphone n'a pas ; et les légendaires secrets — un cadeau, un Grand Prix, l'Invasion, le puits — ne sont dans l'album que de qui les a : fouiner n'aurait rien donné.

**Décision** : chaque avatar de sa collection se touche et s'ouvre en grand sur la carte même, avec les mots de l'album : la voie que ce joueur tient, cochée, puis les autres. Le serveur dit laquelle (`profil.voies`), de ses récompenses déjà en mémoire. Les secrets s'y expliquent comme les autres : la carte les montrait déjà, et ils ne promettent rien à personne. Un Divin ne dit que son nom (invariant 21). L'avatar porté, touché, dit aussi le sien.

**Conséquence** : une façon de gagner de plus se dit une fois, dans `voiesDeLAvatar`, et vaut pour l'album comme pour la carte. Un légendaire gardé d'une voie disparue l'avoue (« Par une voie qui n'existe plus ») plutôt que d'en montrer une autre.

*Fichiers : `client/src/components/CommentIlLAEu.tsx`, `client/src/components/CarteJoueur.tsx`, `shared/album.ts`, `shared/legendaires.ts`, `shared/carte.ts`, `server/src/core/carte.ts`, `server/scripts/rendu-carte.ts`*

### Un seul album des avatars, rangé par rareté
**Contexte** : trois lignes — le savoir, les légendaires et les Divins, les emojis de collection — rendaient les gens « confus » : on ne savait ni ce qu'un portrait valait à côté d'un légendaire, ni où chercher le suivant.

**Décision** : un album, une page par rareté comme les thèmes, chaque avatar disant où il se gagne et par quelles voies ; une dérivation pure de ce que la page reçoit déjà ; les Divins à part, sans voie, ni lieu, ni jauge.

**Conséquence** : un avatar ajouté au catalogue entre de lui-même dans l'album et dans les comptes de « Ma collection », que les tests fixent.

*Fichiers : `shared/album.ts`, `shared/collection.ts`, `client/src/components/AlbumDesAvatars.tsx`*

### La loge se range comme la collection, et ne montre que ce qu'on a
**Contexte** : la loge rangeait les avatars en quatre familles — légendaires, portraits, compagnons, emojis — quand l'album les rangeait par rareté, et l'on ne se retrouvait pas d'un écran à l'autre ; au bout de ses rangées, des cadenas, des finitions et des bordures éteintes montraient ce qu'on n'avait pas — les éteintes se prenaient pour des siennes —, et le propriétaire ne voulait plus y voir que ce qu'on a. Dans « Ma collection », trois listes cochées disaient ce qui manquait du style sans dire où l'on en était, et les bordures, qu'on porte dans la loge, n'y avaient pas de ligne, quand le propriétaire voulait un ensemble « homogène, cohérent et design » (le 13 octobre 2026).

**Décision** : « M'habiller » range les avatars comme l'album, en gemmes — les offerts à tous d'abord, puis chaque rareté où l'on a quelque chose, ouverte sur celle de ce qu'on porte (`pagesDeLaLoge`, `pageDuPorte`) ; chaque pièce n'y montre que ce qu'on a, et le reste se compte vers sa ligne de « Ma collection » : « +3 à gagner » au bout des finitions et des bordures, « 13 avatars communs à gagner : où ? » sous les avatars — de même sous les titres, les fonds, les gerbes et les thèmes (`AGagner`). Dans la collection, les fonds, les gerbes, les finitions et les bordures de ligue ont chacun leur petit album, fait comme celui des trophées (`objetsDuStyle`) : en couleur ce qu'on a, éteint le reste, et la fiche de chacun dit comment l'avoir et où l'on en est — avec, s'il est à soi, « Essayer », qui ouvre la loge avec lui sur la carte.

**Conséquence** : on choisit dans la loge et l'on découvre dans la collection, un toucher plus loin ; une adresse d'essai n'essaie rien qu'on n'ait (`essaiDemande`) ; un avatar ou un objet ajouté au catalogue prend de lui-même sa gemme, sa case et ses comptes, des dérivations pures de ce que la page reçoit déjà. Sous les Divins, rien ne se compte : ils ne disent pas comment.

*Fichiers : `client/src/components/Apparence.tsx`, `client/src/components/LigneDeCollection.tsx`, `shared/style.ts`, `client/src/components/AlbumDuStyle.tsx`*

### Les dessins viennent à la demande, sorte par sorte
**Contexte** : importés par le composant de l'avatar, les dessins partaient chez chaque téléphone qui scannait le QR, même si personne n'en portait.

**Décision** : ils se chargent sorte par sorte — légendaires, Divins, lumière, bordures, compagnons, une branche de portraits —, seulement quand un avatar de la page en a besoin ; un échec vaut pour toute la page, et l'emoji tient la place.

**Conséquence** : un import statique d'un dessin sur le chemin de l'invité anonyme le lui ferait télécharger ; `medaillons.test.ts` y veille.

*Fichiers : `client/src/components/medaillons.ts`, `server/test/medaillons.test.ts`*

### Une image peinte ne se refait jamais à la main
**Contexte** : chaque image se paie, et chaque fichier est servi un an sans revalider.

**Décision** : chaque famille a sa chaîne — consigne, images payées, planche jugée à l'œil, livraison qui pose les fichiers sous leur empreinte et réécrit le module qui les cite ; les originaux restent hors du dépôt.

**Conséquence** : un dessin repeint change d'adresse, et aucun téléphone ne garde l'ancien ; les tests refusent un fichier que plus personne ne cite.

*Fichiers : `server/scripts/anime/`, `.claude/skills/peindre/SKILL.md`*

## Les confettis et la boutique

Le détail : [la boutique](../produit/la-boutique.md).

### Le thème suit la personne, l'écran commun garde Velours ou Ivoire
**Contexte** : chaque page du menu avait son habit, et l'on changeait d'habit d'un toucher à l'autre ; l'écran commun, lui, est regardé par toute la salle.

**Décision** : le thème d'un profil habille toutes ses pages, sur tout appareil où il est connecté — l'accueil, ses quiz, son compte, la soirée au téléphone, le quiz du jour, le souvenir, le QG — ; l'écran commun et la télé restent en Velours ou en Ivoire, les fiches imprimées du bilan en Ivoire, et l'aperçu de l'écran commun dans « Mes quiz » prend l'habit de la salle.

**Conséquence** : l'animateur qui a acheté la Licorne anime en Velours. Une page qui lit le profil porte son thème elle-même, les autres le demandent seul (`GET /api/joueur/theme`) ; l'appareil retient le dernier porté, pour ouvrir la page déjà habillée ; la feuille se charge avant que l'attribut `data-theme` ne se pose, sinon ses couleurs passaient un instant sur les polices et le décor du Velours.

*Fichiers : `client/src/themeJoueur.ts`, `client/src/main.tsx`, `client/src/theme.ts`*

### Une bonne réponse, un confetti
**Contexte** : comptés en points, les confettis auraient payé trois fois plus, à une finale « ×3 », ceux qui étaient là ce soir-là, et un téléphone lent aurait perdu son bonus de rapidité ; seul devant son propre quiz, on connaît les réponses, et deux cents questions lancées pour soi rempliraient la tirelire.

**Décision** : un confetti par bonne réponse — un QCM juste, une estimation dans le tiers le plus proche de la salle —, seulement dans une soirée qui compte (`soireeQuiCompte`) ; un par bonne réponse aussi au quiz du jour et dans tous les modes de la campagne.

**Conséquence** : la monnaie ne dépend ni du barème des points, ni du multiplicateur, ni du réseau. Les étoiles des sentiers, les ligues des duels et les dons de l'administrateur s'y sont ajoutés comme des sources à part, chacune sa constante.

*Fichiers : `shared/themes.ts`, `shared/profil.ts`, `server/src/core/campagne.ts`*

### Un solde dérivé, des achats écrits avec leur prix
**Contexte** : les gains se relisent des journaux, comme l'expérience, et une soirée peut quitter l'historique.

**Décision** : le solde n'est écrit nulle part — `ProfileStore.boutiqueEtDons` le recompte à chaque lecture, gains moins dépenses — ; chaque achat s'écrit sur sa ligne avec le prix payé, que rien ne modifie.

**Conséquence** : tout est rétroactif. Une source nouvelle crédite d'un coup tout le passé ; une soirée retirée ou un essai effacé reprend ses confettis, et le solde peut passer sous zéro — il bloque alors les achats, rien d'autre ; une règle de gain changée change le solde de tous, sans version ni drapeau. Un achat ne se reprend jamais, et un prix changé ne rembourse ni ne refait payer personne.

*Fichiers : `server/src/auth/profiles.ts`, `shared/themes.ts`*

### Un achat à la fois, compté au serveur
**Contexte** : deux onglets, ou un double toucher, lisaient le même solde et le dépensaient deux fois.

**Décision** : le serveur compte chaque achat contre le solde relu à l'instant, un seul à la fois par profil (`unAchatALaFois`), et la page affiche le solde qu'il rend — jamais une soustraction faite dans le téléphone.

**Conséquence** : deux achats partis ensemble pour un solde qui n'en paie qu'un : un seul passe, l'autre reçoit son refus en clair. Une dépense de plus passe par le même verrou.

*Fichiers : `server/src/auth/profiles.ts`, `server/src/auth/profileRoutes.ts`*

### Toucher n'achète pas, toucher n'enregistre pas
**Contexte** : un thème se portait d'un toucher — le doigt qui voulait seulement le regarder habillait déjà toutes les pages, pour de bon.

**Décision** : dans la boutique, un toucher ouvre la fiche, et « L'acheter » propose « Acheter et porter » ou « L'acheter seulement » ; dans la loge, un toucher essaie — le thème sur toute la page, le fond derrière la carte, la gerbe qui éclate — et « Porter » enregistre tout l'essai d'un seul `PUT /api/joueur/moi`, validé champ par champ avant d'écrire.

**Conséquence** : on achète un thème de saison avant qu'il ne parte sans quitter le sien ; quitter la loge rend le thème porté ; l'aperçu de l'écran commun passe devant l'essai, l'essai devant le thème porté.

*Fichiers : `client/src/components/Boutique.tsx`, `client/src/components/Loge.tsx`, `client/src/themeJoueur.ts`*

### Des fonds à vendre, un trésor qui ne se vend pas
**Contexte** : les fonds de carte se gagnaient sur une piste ou sortaient du coffre de la semaine ; la boutique n'en vendait aucun, et qui avait des confettis n'avait rien pour habiller sa carte. Vendre ceux du trésor aurait vidé le coffre de ce qu'il est seul à donner.

**Décision** (le 15 octobre 2026) : douze fonds neufs, peints, un par catégorie de questions — les fonds des savoirs —, tous au même prix (`PRIX_D_UN_FOND`, 250 : celui d'un thème peu commun, car un fond se voit moins qu'un thème), dans un rayon « Fonds » où chacun se montre sous sa propre carte. Le trésor ne se vend pas, et la boutique n'en dit rien : « Ma collection » dit d'où vient chaque fond, et sa fiche y mène.

**Conséquence** : les fonds des savoirs n'entrent pas au coffre, dont les chances restent au trésor ; un achat de plus, écrit avec son prix (`profile_fonds`) et compté au QG ; `savoir` seul ouvre la vente, et un fond qui se gagne refuse d'être acheté en disant comment il se gagne.

*Fichiers : `shared/fonds.ts`, `server/src/auth/profiles.ts`, `client/src/components/RayonDesFonds.tsx`*

### Les polices et les décors voyagent avec l'application
**Contexte** : une soirée peut se jouer sur le repli du wifi local, sans internet, et la politique de contenu du serveur n'ouvre que sa propre origine (`default-src 'self'`).

**Décision** : Cormorant Garamond et Figtree (67 Ko environ), les polices des thèmes et leurs licences, les décors peints sous empreinte : tout est livré dans `client/public/`, rien n'est demandé à un tiers.

**Conséquence** : une feuille de thème ne cite que ses polices (`/fonts/themes/…`) et ses décors (`/decors/…`), et `design.test.ts` refuse toute autre adresse ; une police n'est téléchargée que par qui porte le thème qui la déclare.

*Fichiers : `client/src/styles.css`, `client/public/fonts/themes/LICENCES.txt`, `server/src/server.ts`*

### Aucun emoji d'Unicode 13 et au-delà
**Contexte** : l'écran commun tourne sous Windows 10, qui dessine les emojis récents en carré vide, devant toute la salle — et les animateurs écrivent leurs quiz avec le clavier de leur téléphone, où ils sont partout.

**Décision** : le code et les quiz livrés n'en ont aucun ; l'éditeur et la liste collée signalent ceux d'un animateur sans les refuser ; un avatar récent devient l'avatar par défaut.

**Conséquence** : un emoji récent dont le code de `shared/` a besoin s'écrit en points de code échappés ; une particule de gerbe, un emoji dans un `content:` du CSS suivent la même règle.

*Fichiers : `shared/emojis.ts`, `shared/avatars.ts`, `server/test/emojis.test.ts`*

### La carte à fond reste nocturne
**Contexte** : le `.card` du thème Héros repeignait en blanc la carte d'un joueur, sous l'encre claire de son fond ; l'or du décor, recopié huit fois en dur, ne suivait rien.

**Décision** : `.carte-fond` reprend les jetons du Velours sous tous les thèmes, toute règle de thème qui la peindrait s'en écarte par `:where(:not(.carte-fond, .carte-fond *))`, et l'or du décor se lit dans `--fond-or`.

**Conséquence** : un fond se voit pareil chez tous ceux qui ouvrent la carte, quel que soit leur thème ; `fonds.test.ts` relit chaque feuille, Ivoire comprise.

*Fichiers : `client/src/styles.css`, `shared/fonds.ts`, `server/test/fonds.test.ts`*

## Les quiz

Le détail : [les quiz](../produit/les-quiz.md).

### L'éditeur n'envoie rien pendant qu'on écrit
**Contexte** : sur l'offre gratuite de l'hébergeur, le serveur s'endort sans visite, souvent sous les doigts de l'animateur. Le premier « Enregistrer » qui suivait échouait, le message poussait à recharger la page, et tout ce qu'on avait écrit partait.

**Décision** : seul « Enregistrer » envoie, et il attend le réveil jusqu'à deux minutes en rejouant son essai (`auReveil`, `ATTENTE_REVEIL_MS`) ; le navigateur garde un brouillon de tout ce qui n'est pas enregistré, relu comme le serveur relit (`normalizeQuestions`) ; une réponse arrivée après l'attente ne remplace l'éditeur que si rien n'a bougé depuis.

**Conséquence** : un onglet fermé ou une page rechargée ne perd rien — la liste le signale, le quiz rouvert propose de reprendre. La photo ou l'extrait joint depuis une carte part tout de suite, et rejoint sa question par son identifiant (`changerParId`) : par sa position, il tombait sur la voisine déplacée entre-temps.

*Fichiers : `client/src/views/EditorApp.tsx`, `client/src/api.ts`, `client/src/brouillon.ts`, `shared/brouillon.ts`, `shared/reveil.ts`*

### Un enregistrement dit d'où il part
**Contexte** : le même quiz ouvert sur deux appareils, le second « Enregistrer » écrasait le premier en silence ; et l'essai d'un clic rejoué au réveil, dont la première réponse s'était perdue, se prenait pour un conflit avec lui-même.

**Décision** : `PUT /api/quizzes/:id` porte la version d'où part l'éditeur (`base`), un `jeton` par clic et le numéro de l'essai (`essai`) ; le serveur répond 409 si le quiz a été enregistré ailleurs depuis, jamais à un essai de son propre clic, fait passer les enregistrements d'un même quiz l'un après l'autre (`unParUn`), et un essai plus ancien que le dernier écrit ne réécrit rien.

**Conséquence** : « Rien n'est écrasé : choisis la version à garder » — « Garder la mienne » ou « Prendre l'autre version ». Le dernier essai (`derniers`) ne vit qu'en mémoire : après un redémarrage, un faux conflit reste possible, que le brouillon rattrape. Une page d'avant, sans `base`, écrit comme avant, bornée en silence.

*Fichiers : `server/src/api.ts`, `server/src/core/quizStore.ts`, `client/src/views/EditorApp.tsx`*

### On partage une copie, jamais un quiz public
**Contexte** : n'importe quel profil peut animer. Vivant, un quiz partagé bougerait sous les pieds de ceux qui le jouent ; public, il livrerait ses réponses aux invités qui animent aussi.

**Décision** : un code de partage ou une proposition au catalogue prend un instantané au moment du geste ; la copie reçue recopie toutes ses pièces dans l'espace qui la reçoit (`copierPhotos`), sous un titre libre ; le catalogue ne publie qu'après la relecture de l'administrateur.

**Conséquence** : les retouches d'après ne suivent pas, et supprimer l'original n'emporte rien chez le destinataire. Un partage vivant protège ses pièces du ménage (`photosProtegees`) ; dix codes manqués par quart d'heure et par espace mettent la devinette hors de portée.

*Fichiers : `server/src/core/partages.ts`, `server/src/partages.ts`, `shared/partage.ts`*

### Une question emporte toutes ses pièces, et le ménage attend
**Contexte** : la photo de la révélation, oubliée par l'export et la copie d'un partage, restait l'adresse de l'autre espace et partait au premier ménage du sien ; supprimer un quiz joué effaçait les photos du bilan de sa soirée ; et une grâce comptée depuis l'envoi laissait « Garder la mienne », sur l'autre appareil, citer une photo effacée.

**Décision** : `PIECES_DE_QUESTION` dit les pièces — la photo, celle de la révélation, l'extrait —, et tout ce qui emporte ou vérifie une question les parcourt toutes. Le ménage, après un enregistrement ou une suppression de quiz, n'efface qu'une pièce orpheline depuis une heure (`orpheline_depuis`, `IMAGE_GRACE_MS`), que ne citent ni un quiz, ni une partie encore sur le disque, ni une soirée archivée, ni un partage vivant ; une lecture qui échoue n'efface rien.

**Conséquence** : une quatrième pièce rejoint cette liste, ou elle se perd en route ; le bilan d'une soirée passée garde ses photos.

*Fichiers : `shared/library.ts`, `server/src/core/quizStore.ts`, `shared/echange.ts`, `server/src/api.ts`*

### Une question incomplète s'enregistre, et ne se joue pas
**Contexte** : une liste collée sans étoile prenait la première réponse pour la bonne, et le quiz se disait prêt : la salle le découvrait à la révélation.

**Décision** : rien de coché (`SANS_BONNE_REPONSE`) survit à l'enregistrement ; une question sans bonne réponse, avec un trou de modèle (✏️, « [Prénom] ») ou une photo attendue s'enregistre telle quelle et reste « à compléter » — on ne perd jamais une saisie —, et c'est `toPlayable` qui décide au lancement.

**Conséquence** : la carte dit ce qui manque (`questionProblem`), « 2 à compléter ↓ » mène de l'une à l'autre, et la partie les saute ; un quiz sans question prête ne se lance pas.

*Fichiers : `shared/library.ts`, `client/src/views/EditorApp.tsx`*

### Les modèles restent des fichiers
**Contexte** : les quiz livrés n'allaient qu'à l'espace de l'administrateur, et chaque ami découvrait « Lancer un quiz » par un refus.

**Décision** : les onze modèles vivent dans `server/content/quiz/`, relus du disque à chaque demande (`lireModeles`), et chacun se copie dans l'espace qui le choisit — une copie à soi, qu'on retouche sans rien changer chez les autres ; seuls les deux marqués `"amorce": true` entrent, une fois par base (drapeau `seeded`), dans la bibliothèque de l'administrateur.

**Conséquence** : un modèle ajouté ou corrigé se propose dès la mise en ligne, sans migration ; les copies déjà faites ne bougent pas. Leur dossier se compte depuis `SERVEUR` : le serveur empaqueté le cherchait hors du dépôt, sans une erreur.

*Fichiers : `server/src/core/seed.ts`, `shared/modeles.ts`, `server/src/api.ts`*

### Le quiz tout prêt tire hors de la bibliothèque
**Contexte** : les soirées n'avaient que les onze quiz livrés quand la base de la campagne compte des milliers de questions ; un animateur sans le temps d'écrire rejouait les mêmes.

**Décision** : le serveur compose dans `CampagneStore.pourLesSoirees` — ni questions retirées, ni réserve du quiz du jour —, rien de ce que la bibliothèque contient, archivés compris, par l'identifiant et par l'intitulé (un import change les identifiants), les jamais posées d'abord ; le quiz se range comme une copie de modèle, et l'aperçu du même tirage dit d'avance ce que la base donnera.

**Conséquence** : chaque question garde l'identifiant de la base (`idDansLeQuiz`, `base-…`), que la mémoire suit ; sa marche vient de la mémoire du quiz ; « Une autre » tire une voisine sans rien écrire.

*Fichiers : `server/src/core/quizToutPret.ts`, `shared/quizToutPret.ts`, `server/src/api.ts`*

### La bibliothèque en mémoire : la dernière relecture partie gagne
**Contexte** : le moteur joue une copie en mémoire des quiz de chaque espace, relue après chaque écriture. Deux écritures lançaient deux relectures, qui reviennent de Turso à leur rythme : la plus ancienne, arrivée la dernière, remettait la version d'avant la correction, et « Lancer » la jouait.

**Décision** : chaque relecture prend un numéro, et seule la dernière partie pose ce qu'elle a lu (`derniereRelecture`) ; une partie lancée garde sa propre copie (`st.pack`).

**Conséquence** : le programme de ce soir passe par la même porte ; une route qui écrit la bibliothèque relit avant de répondre (`onLibraryChanged`).

*Fichiers : `server/src/server.ts`, `server/src/games/quiz.ts`, `server/src/api.ts`*

## Le quiz du jour

Le détail : [le quiz du jour](../produit/le-quiz-du-jour.md).

### Rien ne tourne à minuit
**Contexte** : l'hébergeur gratuit endort le serveur la nuit ; un minuteur de minuit ne partirait pas.

**Décision** : le tirage d'un jour se fait à sa première demande, et la nuit — la veille close, son podium payé, ses hauts faits décernés, les mois finis, puis le laurier passé — à la première demande du lendemain, chacun sous son verrou (`#tirage`, `#nuit`), une fois.

**Conséquence** : un jour sans visite n'a pas de tirage ; tout chemin qui lit le jour (sa page, l'accueil, le profil léger, le classement, la correction, les lauriers d'une soirée) déclenche `clorePasses` ; seul le rappel du soir a un minuteur.

*Fichiers : `server/src/core/jour.ts`, `server/src/auth/profileRoutes.ts`*

### Le chronomètre est au serveur, sans minuteur
**Contexte** : l'horloge d'un téléphone dérive, et une partie commencée sur un téléphone se reprend sur un autre ; servie avant les paliers et la vue, la première question voyait son compte à rebours courir pendant cinq lectures.

**Décision** : une question est datée en base quand elle est servie (`servie_le`), toujours au dernier aller-retour ; une réponse vaut jusqu'à l'échéance plus 1,5 s (`GRACE_MS`), et une question échue se compte sans réponse à la lecture suivante (`expirer`), que la page demande d'elle-même ; le téléphone recale son horloge sur chaque partie que le serveur lui renvoie (`maintenant`).

**Conséquence** : ni liaison temps réel ni minuteur ; un chemin de lecture neuf passe par `aJour`, ou il montrerait ouverte une question expirée ; la marge est recopiée côté client (`APRES_ECHEANCE_MS`).

*Fichiers : `server/src/core/jour.ts`, `client/src/views/JourApp.tsx`*

### Les questions des quiz livrés en dernier recours
**Contexte** : l'amorce remplit la réserve avec les quiz livrés, qu'une soirée peut aussi jouer : le profil qui en aurait lu la correction y connaîtrait les réponses, pas l'invité anonyme (invariant 8).

**Décision** : ces questions ne sortent qu'un jour où la réserve n'a plus rien d'autre à poser, pas même ses anciennes — l'arbitrage du 27 septembre 2026.

**Conséquence** : tant que la routine nourrit la réserve, elles dorment ; elles sauvent seulement un jour à sec, et le journal du serveur dit le jour qu'elles ne suffisent pas à remplir (`[jour] réserve à sec`).

*Fichiers : `server/src/core/jour.ts`*

### Une partie fige son expérience
**Contexte** : l'expérience d'une partie était de 75 au plus ; qui ne faisait que le quiz du jour gagnait une quarantaine de points par jour — au niveau 10, vingt-cinq parties pour un seul niveau. Le propriétaire a voulu le barème « bien plus généreux » le 6 octobre 2026.

**Décision** : chaque partie écrit son expérience (`jour_parties.xp`, `xp_serie`) et chaque podium la sienne (`jour_podiums.xp`) ; le nouveau barème s'est appliqué au passé une seule fois, au démarrage qui l'apportait, sous un drapeau (`bareme-du-solo-2026-10-06`).

**Conséquence** : changer `XP_MAX_DU_JOUR`, `XP_PODIUM_DU_JOUR` ou le bonus de série ne touche que ce qui s'écrit ensuite ; recompter le passé demande un drapeau neuf — ni `VERSION_BAREME` ni `VERSION_DES_JOURS` ne relisent la ligne `#jour`.

*Fichiers : `shared/jour.ts`, `server/src/core/baremeDuSolo.ts`, `server/src/core/jour.ts`*

### Une partie commencée compte
**Contexte** : décernés à la fin seulement, le troisième jour d'Halloween commencé puis laissé — le téléphone qui sonne, minuit qui passe — affichait « 3 jours sur 3 » sans jamais ouvrir la Citrouille.

**Décision** : dès le « Commencer », la partie compte pour la série et son bonus, L'Assidu, L'Infatigable, la saison, le Dernier Métro et la page du calendrier ; la fin de la partie ne fait que les fêter.

**Conséquence** : une partie laissée paie son bonus de série, puis son Courant d'air à la nuit ; un test qui compte l'expérience au point près le compte aussi.

*Fichiers : `server/src/core/jour.ts`, `shared/jour.ts`*

### L'Éclat se tire une fois, dans l'écriture qui finit la partie
**Contexte** : les récompenses du jour se relisent des journaux — `relireLesJours` rejoue la fin de chaque partie (`decernerALaFin`) ; un tirage au sort placé là aurait été retiré à chaque relecture.

**Décision** : l'Éclat, une chance sur quarante (`CHANCE_ECLAT_DU_JOUR`), se tire dans `enregistrer`, l'écriture qui finit la partie et ne passe qu'une fois, jamais dans `decernerALaFin`.

**Conséquence** : un Éclat ne se rejoue ni ne se perd ; le défi de la semaine suit la même règle (tiré dans sa dernière réponse, jamais dans ce que la relecture des séries rejoue).

*Fichiers : `server/src/core/jour.ts`, `shared/profil.ts`*

### Une routine hors du serveur, et un jeton qui vaut les réponses à venir
**Contexte** : la réserve doit se nourrir chaque jour sans confier de clé d'IA au serveur.

**Décision** : une routine Claude Code, sur l'abonnement de l'administrateur, lit la consigne et dépose ses questions derrière `RESERVE_TOKEN` — trente-deux caractères au moins, comparé par empreinte SHA-256 avant toute lecture du corps. La consigne rappelle les intitulés déjà prêts, pour que l'IA ne les réécrive pas — le jeton les vaut donc, ce que l'arbitrage du 27 septembre 2026 a gardé tel quel. L'étiquetage, venu ensuite, lui rend en plus les questions à décrire avec leur bonne réponse.

**Conséquence** : le jeton n'efface rien et ne lit aucun profil, mais il lit les questions à venir et leurs réponses, et ouvre aussi la base de la campagne : il se garde comme un mot de passe et, s'il fuit, se change des deux côtés.

*Fichiers : `server/src/quizDuJour.ts`, `server/src/core/consigne.ts`, `server/src/index.ts`*

### Un rappel de moins vaut mieux qu'un de trop
**Contexte** : une tournée peut croiser un redémarrage, ou le second serveur d'un déploiement ; et le propriétaire ne veut pas « que les gens reçoivent trop de notifications, uniquement le quiz du jour » (13 octobre 2026).

**Décision** : le rappel du soir est la seule notification d'un joueur — l'administrateur a, depuis le 19 octobre 2026, celle d'un mode en panne (« Les erreurs se trient… ») ; chaque téléphone est réservé en base (`dernier_jour`) avant l'envoi, rien ne part à partir de 22 h, et un rappel perdu en route ne se rattrape pas. Le Web Push s'écrit sans bibliothèque (`node:crypto` seul) et ne vise que les services de push connus.

**Conséquence** : ni un défi ni un duel ne sonnent ; un téléphone ne reçoit jamais deux rappels le même soir ; une adresse de push inconnue est refusée à l'abonnement ; le bilan de chaque soir se garde pour le QG (`jour_rappels_tournees`), une seconde tournée s'y ajoutant sans rien compter deux fois.

*Fichiers : `server/src/core/rappels.ts`, `server/src/core/pousser.ts`*

## La campagne

Le détail : [la campagne](../produit/la-campagne.md).

### La campagne a sa propre base, disjointe de la réserve du quiz du jour
**Contexte** : la campagne tirait d'abord ses questions de la réserve du quiz du jour. Elle reposait donc des questions que les joueurs avaient vues, et dont ils avaient lu la correction le matin même.

**Décision** : la campagne a sa propre base, écrite et étiquetée d'avance dans le dépôt. Les deux bases restent disjointes par l'intitulé, dans les deux sens : la campagne écarte les intitulés de la réserve, et la réserve refuse ceux de la base.

**Conséquence** : il y a deux bases à faire grandir, et la routine du matin écrit pour les deux. La base de la campagne sert aussi le quiz tout prêt des soirées.

*Fichiers : `server/src/core/baseCampagne.ts`, `server/src/core/jour.ts`, `server/src/core/quizToutPret.ts`*

### Les marches se mesurent sur les réponses, avec la difficulté estimée comme point de départ
**Contexte** : sans mesure, une question jamais jouée passait pour moyenne, et une série où presque rien n'était mesuré ne montait pas. Avec seulement dix réponses fictives, une seule vraie réponse suffisait à faire quitter l'expert à une question.

**Décision** : la difficulté estimée à l'écriture (de 1 à 5) donne une part de réussite attendue, comptée comme vingt réponses fictives et mêlée aux vraies réponses de campagne, hors révisions. Le modèle du savoir, plus fin, ne sert qu'à Automate. Les marches des séries, des sentiers et du quiz tout prêt gardent ce lissage, sur lequel les mélanges et les seuils des sentiers ont été calibrés.

**Conséquence** : la marche d'une question bouge avec les réponses de tous, relue toutes les dix minutes au plus. Changer l'a priori déplace d'un coup toutes les questions peu jouées.

*Fichiers : `shared/campagne.ts`, `server/src/core/modeleDuSavoir.ts`*

### Le tirage tient compte de la fraîcheur, fait tourner les catégories et écarte les jumelles
**Contexte** : un joueur revoyait le soir même les questions qu'il venait de rater. Une série tirée au hasard reflétait la base : après l'arrivée des faits de Wikidata, quatre expertes sur dix venaient de l'art ou du cinéma. Une série du petit écran posait cinq « Qui a créé la série… » en vingt questions.

**Décision** : chaque marche tire d'abord les questions jamais vues, puis celles vues il y a le plus longtemps ; celles des dernières 24 heures ne viennent qu'en dernier recours. À fraîcheur égale, les catégories puis les sous-thèmes passent à tour de rôle, et les marches partagent leurs comptes. Deux jumelles s'évitent tant que la marche a d'autres questions aussi fraîches, après la rotation des catégories et des sous-thèmes, qui passe d'abord.

**Conséquence** : chaque tirage passe toute la base au crible, et la liste des questions jouables est gardée tant que rien ne change. Une retouche du tirage se vérifie au même hasard contre l'ancien tirage.

*Fichiers : `server/src/core/campagne.ts`, `server/src/core/jumelles.ts`*

### Deux faces d'un même fait entrent toutes deux, et c'est le tirage qui les sépare
**Contexte** : le juge des faits refusait à l'écriture toute question qui posait un fait déjà dans la base, réponse chiffrée retournée comprise : « En quelle année Delacroix peint-il La Liberté guidant le peuple ? » quand la base demandait déjà le peintre de 1830. Chaque fait connu n'existait donc que sous une face, rarement celle qu'un jeu voulait : le premier acte du Filet, qui demande des années que chaque Français sait placer, a perdu 115 faits sur 129 le 12 novembre 2026. Les rédacteurs, à court, se rabattaient sur des faits moins connus et sur des gabarits répétés. Le risque que le juge gardait n'était pas que les deux questions existent, mais qu'un même joueur les croise de près : l'une souffle la réponse de l'autre, et la réponse donnée après la sœur ne mesure plus rien.

**Décision** : une réponse chiffrée que l'autre écrit dans son intitulé est une autre face du même fait, pas un doublon (`lienEntre`). Elle entre, liée à ses sœurs par leur identifiant (`faceDe`, posé par le rangement et par le dépôt de la routine, jamais par celui qui écrit). Le tirage garde le joueur : jamais deux faces d'un fait dans une partie, sauf en tout dernier recours ; une face vue compte pour vue chez ses sœurs, à la même heure ; et la mesure des difficultés écarte la première réponse de qui avait répondu à une sœur. Les sœurs d'une question sont celles qu'un lien nomme, dans les deux sens, jamais les sœurs de ses sœurs. Les autres doublons restent refusés, retournées comprises : le choix du propriétaire de commencer petit. Le lendemain, une retournée dont l'une des réponses est un nombre est devenue une face elle aussi : l'année d'un fait connu se demande en nommant ce fait, que l'autre question a souvent pour réponse, et le juge, qui les disait retournées avant de voir le nombre, refusait encore 22 des 83 années écrites pour l'acte I du Filet. La base livrée a lié ce jour-là les 343 paires qu'elle gardait, et le quiz du jour reste à part.

**Conséquence** : le juge ne coûte plus un fait célèbre à chaque nouvelle forme de jeu. En échange, le tirage a une contrainte de plus, et la base porte des liens à tenir : `retirer` les ôte de la ligne d'une sœur retirée, une correction les garde, et `campagne-base.test.ts` refuse une paire que le juge relie sans qu'elle soit liée (`base-campagne.ts faces` la lie). La mesure du modèle du savoir, elle, compte encore ces réponses.

*Fichiers : `server/src/core/faces.ts`, `server/src/core/memeFait.ts`, `server/src/core/jumelles.ts`, `server/src/core/journalDesReponses.ts`*

### Une spécialité passe une fois quand les autres passent trois fois
**Contexte** : un sous-thème par savoir donne à chacun un tour entier dans sa catégorie. Avec l'équitation et la plongée, onze sous-thèmes en Sport : une série de Sport posait l'une ou l'autre une fois sur six ; en Culture générale, l'anglais, l'espagnol et les métiers de la santé faisaient une question sur quatre. Ce sont des savoirs qu'on vient chercher, pas ceux qu'une salle attend d'un quiz de sport. Les sortir du tour, proposé d'abord, le propriétaire l'a refusé le 10 novembre 2026 — « une sorte de "pro rata" afin de garder quand même certaines questions ».

**Décision** : le tour des sous-thèmes est pondéré. Chaque sous-thème avance de son pas quand il sert, et le moins avancé de sa catégorie passe : un pour presque tous, trois pour une spécialité (`TOURS_D_UNE_SPECIALITE`), marquée dans le catalogue (`specialite`). Sept le sont — l'équitation, la plongée, l'anglais, l'espagnol, les métiers de la santé, les danses, le ballet ; la langue française et les bals gardent leur tour entier. Chaque spécialité tire, derrière le battage, le tour où elle entre : sans ce tirage, le pas ne pèserait rien dans une série de toutes les catégories, où aucun sous-thème ne repasse. Les catégories tournent comme avant, et le pas ne joue qu'entre les sous-thèmes d'une même catégorie. La série, le défi, les duels et le quiz tout prêt font ce tour ; les sentiers, dont les chapitres nomment leurs sous-thèmes, l'Expédition et le Cabinet gardent le leur.

**Conséquence** : 7 % d'équitation et de plongée dans une série de Sport au lieu de 17, 10 % de spécialités en Culture générale au lieu de 25, près de trois fois moins dans une série de toutes les catégories — et jamais zéro : une série de leur catégorie en pose toujours. Choisie pour elle-même, une spécialité n'a personne à laisser passer : sa rubrique et son thème restent les siens (dans « La danse », une question par série passe des danses à un autre sous-thème de la Musique, du thème lui aussi). La fraîcheur passe toujours devant : qui aurait tout vu d'une catégorie y verrait d'abord ses nouveautés, spécialités comprises. Une liste sans spécialité ne tire pas un nombre de plus, et sa série reste, au même hasard, celle d'avant ; le poids ne vaut que pour les parties tirées ensuite.

*Fichiers : `shared/sousThemes.ts`, `server/src/core/campagne.ts`, `server/src/core/quizToutPret.ts`, `server/test/tirage-pondere.test.ts`, `server/test/tirage-prepare.test.ts`*

*Mise à jour du 16 novembre 2026 : l'équitation, l'une de ces spécialités, a perdu ses courses hippiques à la demande du propriétaire (« enlever des questions sur les courses dans le thème équitation »). Le sous-thème s'appelle « Équitation » au lieu d'« Équitation et courses hippiques » ; la décision ci-dessus ne change pas.*

### Le carnet se recalcule à partir du journal des réponses, avec des rendez-vous espacés
**Contexte** : un joueur voulait « un mode qui incite à l'apprentissage, où l'on gagne toujours quelque chose ». La série, elle, punit l'erreur d'une vie en moins.

**Décision** : une question ratée revient le lendemain, trois jours après, puis une semaine après, jusqu'à être apprise. Rien n'est stocké à côté : le carnet se recalcule à partir du journal des réponses à chaque lecture. Une révision paie ses bonnes réponses comme une série, mais ne compte ni pour la mesure des difficultés, ni pour la précision, ni pour L'Érudit, puisqu'elle repose des questions dont on a lu la réponse la veille.

**Conséquence** : une règle changée vaut aussitôt pour tout le passé. Le défi et les duels contre quelqu'un n'entrent au carnet qu'à leur clôture, pour ne pas souffler les réponses à ceux qui jouent encore.

*Fichiers : `shared/revision.ts`, `server/src/core/campagne.ts`*

*Mise à jour du 15 décembre 2026 : une révision pose d'abord les questions qui ont déjà retrouvé un rendez-vous, les plus près d'être apprises en tête, puis les plus en retard (`passeAvantEnRevision`). Rangées au seul retard, elles repassaient derrière tout l'arriéré : chez un joueur qui rate plus qu'il ne révise, une question mettait plus d'un mois à devenir apprise au lieu de dix jours (« j'en ai tellement, c'est quasi impossible qu'elle revienne dans le temps imparti pour qu'elle passe en apprise »). Les rendez-vous ne changent pas, et une question en retard n'y perd rien.*

### Le défi se tire quand le premier joueur le relève, et se clôt à la première demande
**Contexte** : le serveur peut dormir la nuit, et rien n'y tourne à heure fixe. Le défi doit pourtant être la même série pour tous, du lundi au dimanche.

**Décision** : les questions sont tirées au premier `POST /api/campagne/defi` de la semaine, puis figées dans `campagne_defis` ; si deux serveurs tirent en même temps, le premier tirage écrit l'emporte. La semaine passée se clôt à la première demande de la suivante. Il n'y a de vainqueur qu'avec deux joueurs au moins (seul, on n'a battu personne) et au moins une bonne réponse.

**Conséquence** : une semaine sans joueur n'a pas de tirage, et un tirage raté faute de questions se retente au relevé suivant. Les tentatives laissées en route s'arrêtent à la clôture.

*Fichiers : `server/src/core/campagne.ts`, `shared/campagne.ts`*

### L'Éclat du défi se tire à la fin de la tentative, jamais dans la relecture
**Contexte** : les hauts faits de série se recalculent au démarrage, quand `relireLesSeries` rejoue `recompenserLaSerie`. Un tirage placé à cet endroit serait refait à chaque relecture. Par ailleurs, la série et les sentiers se rejouent à volonté.

**Décision** : une chance sur vingt quand la tentative finit par sa dernière réponse, tirée dans `repondre`. Ni la série, ni la révision, ni les sentiers ne tirent l'Éclat ; au défi, c'est le calendrier, une tentative par semaine, qui sert de garde-fou.

**Conséquence** : une tentative arrêtée par la clôture ne tire pas l'Éclat. Un test qui compte l'expérience d'un défi doit neutraliser le tirage.

*Fichiers : `server/src/core/campagne.ts`, `shared/profil.ts`*

### Une correction qui change la bonne réponse change aussi l'identifiant
**Contexte** : les mesures d'une question (ses réponses, sa marche) sont attachées à son identifiant. Si la bonne réponse change, ces mesures décrivent une autre question.

**Décision** : une correction qui garde la bonne réponse, comparée sans casse, accents ni ponctuation, garde l'identifiant. Si la bonne réponse change, la correction tire un identifiant neuf et retire l'ancienne question, que ce soit à la main (`retirer`, puis `ranger`) ou à l'administration. Dans ce dernier cas, la correction est rangée dans `campagne_corrections` et remplace la ligne du fichier sans déploiement.

**Conséquence** : les parties déjà tirées gardent la version qu'elles ont lue. La production et la préproduction n'ont plus tout à fait la même base. Une correction ne repasse pas par le contrôle du même fait : après une correction faite hors d'un lot, il faut lancer `voisines`.

*Fichiers : `shared/campagne.ts`, `server/src/core/campagne.ts`*

### La base grandit grâce à l'abonnement Claude et à deux agents, sans l'API d'Anthropic
**Contexte** : l'API d'Anthropic écrirait tout d'un coup, à moitié prix, mais elle se facture à part, et le propriétaire n'en veut pas.

**Décision** : deux agents du projet font le travail avec une réflexion basse. Le rédacteur (Sonnet) écrit un lot et le vérifie jusqu'à zéro refus ; le relecteur (Opus) le relit et retire au moindre doute. Le script `generer-campagne.ts` fait le plan et la paperasse d'une génération en nombre. Le script `faits-wikidata.ts` fournit des faits sûrs, pour deux fois moins de jetons. Chaque lot est relu.

**Conséquence** : le dépôt n'a ni clé ni SDK — une seule exception, hors du dépôt : le crédit offert du 13 octobre 2026, qui a relu la base et l'a doublée (`retours/2026-10-13/credit-api.md`). Chaque vague consomme les limites du forfait que partage la routine du matin, si bien qu'aucune vague ne se lance dans l'heure qui la précède.

*Fichiers : `server/scripts/generer-campagne.ts`, `server/scripts/faits-wikidata.ts`, `.claude/agents/redacteur-campagne.md`, `.claude/agents/relecteur-campagne.md`*

### Une question part de sa famille, pas de son estimation seule
**Contexte** : une question partait de vingt réponses fictives à la part que son estimation d'écriture promettait, et la production n'avait jamais montré une même question à plus de sept joueurs. Le 15 octobre 2026, sur 5 801 questions jouées, 39 avaient changé de marche et aucune moyenne n'était devenue difficile ; pourtant, les 3 qui se répondent par une année ne se trouvaient qu'à 33 %, et une 2 du sport à 66 %.

**Décision** : de la difficulté 1 à la 3, ces vingt réponses fictives partent de la part mesurée sur la famille de la question — sa catégorie et sa difficulté, ou, pour une année, un autre nombre, un vrai ou faux, sa forme toutes catégories ensemble. La famille se compte sur la première réponse de chacun, sans les réponses de la question elle-même, et sans qu'une question y pèse plus de vingt réponses. La mesure les porte, jouées ou non : les tirages n'en savent rien. Les 4 et les 5 gardent leur estimation, parce que seuls les forts les atteignent.

**Conséquence** : une question jamais jouée profite de ce que sa famille a appris, et les dates passent difficiles d'elles-mêmes — une 3 qui se répond par une année part à 36 %, Lincoln devient difficile. Calculé ce jour-là sur la production avec ce code, 1 668 questions changeaient de marche (7 % de la base) : 1 458 faciles devenaient moyennes, surtout des 2 du sport, de la musique, des arts, de la géographie et de l'histoire ; 169 moyennes devenaient difficiles, surtout des dates ; 41 moyennes devenaient faciles. Les mélanges des sentiers, calibrés sur des moyennes trouvées à 55 %, redeviennent vrais d'une catégorie à l'autre. Le calcul prend quelques millisecondes toutes les dix minutes, et la famille de chaque question se lit une fois par base.

*Fichiers : `shared/campagne.ts`, `server/src/core/campagne.ts`, `server/test/campagne-familles.test.ts`*

### Le journal des réponses se garde en mémoire et se lit par différence
**Contexte** : Turso compte au quota chaque ligne qu'une requête parcourt — 500 millions par mois pour toute l'offre gratuite —, et le 22 octobre 2026 la production en avait lu 333 millions en trois semaines, sur une base de vingt-quatre mille réponses de campagne. La mesure des difficultés relisait toutes les réponses deux fois toutes les dix minutes d'activité (172 000 lignes, 3,2 s chez Turso, sur le chemin du duel qui la trouvait périmée : « POST /api/campagne/duel 2.9s ») ; le modèle du savoir, 87 000 à chaque ajustement ; l'expérience d'un joueur assidu, 12 000 à chaque bonne réponse ; ce que chacun avait vu, ses premières réponses, ses écussons, ses missions, à chaque page ; son carnet, 14 000 à chaque accueil du plus assidu ; la page des duels, 150 000 par un mauvais index. Chaque coût grandissait avec l'histoire, celui de la journée avec son carré.

**Décision** : une réponse ne change jamais et son `rowid` ne fait que croître : le serveur lit une fois toutes les réponses — au réveil, par tranches — et garde en mémoire les dérivations mêmes que relisaient les requêtes d'avant, avec leurs filtres ; ensuite, il ne lit que ce qui est arrivé depuis le plus grand `rowid` lu, au bout du lot de la requête qui en a besoin, sans un aller-retour de plus. La mesure ne se fait plus attendre : qui la trouve périmée reçoit celle qu'il y a, et la suivante se relit en fond. L'Élite du quiz du jour se compte par profil jusqu'à la dernière nuit close, un masquage ou une suspension la faisant recompter. La base de production n'a pas de statistiques (`ANALYZE`) : les tentatives d'un duel se cherchent par le code du duel, le profil écarté de l'index (`PAR_SON_CODE`, la page des duels du plus fidèle passe de 150 000 lignes à 3 600), et le cercle d'amis part de ses propres défis (`CROSS JOIN`, de 1 226 à 279). Et le serveur compte ce que chaque réponse de Turso dit avoir lu, heure par heure, pour la page « Le serveur » du QG et une alerte dans « À traiter ».

**Conséquence** : le coût de chaque page ne dépend plus de l'histoire, mais de ce qui est arrivé depuis ; un réveil paie une lecture de toute l'histoire — un peu plus de deux lignes par réponse. Chaque dérivation se compare au SQL d'avant sur une base tirée au hasard (`journal-des-reponses.test.ts`), et le carnet garde la requête d'avant pour un joueur dont une réponse arrive dans le désordre. Ce que `oublierProfil` efface refait le journal entier.

*Fichiers : `server/src/core/journalDesReponses.ts`, `server/src/core/campagne.ts`, `server/src/core/jour.ts`, `server/src/core/quotaDeTurso.ts`, `server/test/journal-des-reponses.test.ts`, `server/test/duels-index.test.ts`, `server/test/quota-de-turso.test.ts`*

### Le réveil relit ses tranches, et les duels se gardent comme les réponses
**Contexte** : deux jours plus tard, la page « Le serveur » du QG nommait ce qui lisait encore le plus : 8,4 millions de lignes en un jour et demi, 30 % du quota au rythme du mois. Les bonnes réponses de chacun avec ses compagnons, relues à chaque fin de partie, chaque boutique, chaque niche (38 %) ; ses duels, relus à chaque dé, chaque page, chaque solde, et ceux de tous pour le classement (13 %) ; la première lecture du journal des réponses, à chaque réveil — sept par jour, 47 000 lignes chacun, deux fois plus à chaque doublement de l'histoire (6 %) ; l'étagère d'un profil, à chaque page (5 %) ; la somme des bonnes réponses de ses séries, pour ses confettis (3,5 %) ; la page des duels, en trois requêtes (3,3 %) ; ses compagnons au quiz du jour (2,4 %) ; une page de l'administration des sentiers, 150 000 lignes d'un coup.

**Décision** : ce que le journal des réponses sait déjà s'y lit — les compagnons, les bonnes réponses, les épreuves des sentiers. Les duels classés de tous se gardent en mémoire de même (`JournalDesDuels`) : lus une fois, puis par leur clé ce qu'une réponse vient de finir et ce que la fermeture d'un duel fait compter, par différence ce qui s'est écrit ailleurs — trente secondes plus tard au pire —, et tout, de nouveau, chaque heure, en fond. L'étagère d'un profil se garde tant que ses récompenses ne bougent pas, ses compagnons du quiz du jour jusqu'à sa bonne réponse suivante avec eux. La page des duels lit ses trois listes d'une requête (1 224 lignes au lieu de 3 630 pour le plus fidèle). Et les lectures du journal des réponses se gardent dans la base telles qu'elles sont parties, deux mille réponses par ligne (`campagne_tranches`) : un réveil les relit, puis la base pour ce qui suit la dernière ; une réponse ou une série effacée les efface toutes, par des déclencheurs, et les duels qu'elles disent ouverts se relisent.

**Conséquence** : un réveil coûte une ligne par deux mille réponses, plus ce qui suit la dernière tranche — moins de deux mille réponses —, quelle que soit l'histoire ; rien de ce qui reste ne relit l'histoire d'un joueur à chaque page. Chaque dérivation neuve se compare au SQL d'avant sur une base au hasard (`journal-des-reponses.test.ts`, `journal-des-duels.test.ts`). Une série de duel neuve, écrite par un autre serveur, se voit trente secondes plus tard au pire — par la plage de son `rowid` : sans statistiques, l'index du mode faisait parcourir tous les duels à chaque rattrapage, ce que la relecture du code a attrapé avant la mise en ligne ; une fin qu'il écrit sur une ligne d'avant, trois minutes après le démarrage, puis à l'heure ; ce qui a peut-être bougé ici sans être rangé — un lot sans réponse, une réponse écrite juste après la fermeture de son duel — se relit par sa clé à la lecture suivante. Une réponse effacée derrière le dos du serveur ne se voit qu'au réveil suivant, qui relit alors toute la base et refait les tranches. La sauvegarde n'en recopie que la table : la restauration renumérote les `rowid` qu'elles citent.

*Fichiers : `server/src/core/journalDesReponses.ts`, `server/src/core/journalDesDuels.ts`, `server/src/core/campagne.ts`, `server/src/core/jour.ts`, `server/src/auth/profiles.ts`, `server/scripts/sauvegarde.ts`, `server/test/journal-des-reponses.test.ts`, `server/test/journal-des-duels.test.ts`*

## Les sentiers du savoir

Le détail : [les sentiers du savoir](../produit/les-sentiers-du-savoir.md).

### Les sentiers sont le seul chemin des avatars du savoir
**Contexte** : les soirées et le quiz du jour ouvraient un portrait aux bonnes réponses d'une catégorie (à 3, 20, 40, 75, 130 puis 200), presque à chaque partie : ils ne disaient plus rien.

**Décision** : un sentier par branche, un portrait tous les deux paliers ; les soirées et le quiz du jour n'en ouvrent plus. Chacun a gardé les siens, repris une fois en paliers validés — deux par portrait, sans étoiles —, sous un drapeau.

**Conséquence** : un portrait se mérite par une épreuve. Aucune table ne retient les portraits ouverts : ils se relisent des paliers, si bien que repousser le palier d'un portrait le reprendrait (invariant 22).

*Fichiers : `shared/branches.ts`, `server/src/core/repriseDesPortraits.ts`*

### Dix sur seize partout : ce sont les questions qui durcissent
**Contexte** : à douze bonnes réponses sur seize, les vraies épreuves butaient du cinquième au huitième palier — 38, 21, 9 puis 4 chances sur cent du premier coup pour un joueur moyen, au calcul.

**Décision** : un seul seuil, dix (neuf sur seize expertes au maître), et des mélanges qui montent d'un palier à l'autre, calculés par `calibrage-sentiers.ts`. Aucune experte avant le maître : moins d'un joueur sur cinq la trouve, et un palier à portrait qui en dépendrait se gagnerait à l'usure. Pas de vrai ou faux dès le cinquième palier : une chance sur deux au hasard.

**Conséquence** : la règle se retient en une phrase. Le seuil se fige dans chaque épreuve à son départ, et un palier validé ne se reprend jamais : un seuil ou un mélange changé ne vaut que pour les épreuves qui commencent. L'administration mesure chaque palier sur les vraies épreuves, pour régler sur des faits.

*Fichiers : `shared/sentiers.ts`, `server/scripts/calibrage-sentiers.ts`, `client/src/components/AdminCampagne.tsx`*

### Une épreuve est une série d'un autre mode, et rien ne se compte à côté
**Contexte** : paliers, étoiles, vies et confettis auraient pu être des compteurs, qu'un hoquet de la base fausserait.

**Décision** : une épreuve est une ligne de `campagne_series` (`mode = 'sentier'`, sa branche, son palier, son seuil, `rejeu`, `issue`). Paliers, étoiles, vies et confettis se relisent du journal à chaque lecture (`sentiersLus`, `lectureDesEchecs`, `viesDe`) ; seuls s'écrivent à part les vies achetées (`profile_vies`) et les paliers repris (`sentier_acquis`).

**Conséquence** : l'expérience, les confettis, la mesure des difficultés, les écussons et le carnet comptent une épreuve sans rien en savoir. Une règle de lecture changée vaut aussitôt pour le passé : les confettis des étoiles sont rétroactifs, pour tous. Une vie perdue, c'est `rejeu = 0` et `issue = 'ratee'` : ce qui ne doit rien coûter reste hors de `'ratee'`.

*Fichiers : `server/src/core/campagne.ts`, `shared/sentiers.ts`*

### Partir est gratuit, abandonner coûte une vie, rejouer est libre
**Contexte** : un palier raté coûte une vie, douze par jour pour tous les sentiers, sans cumul, et une réserve s'achète en confettis. Restait à dire ce que coûte une épreuve qu'on quitte.

**Décision** : abandonner une épreuve en jeu la compte ratée — une vie —, sinon on quitterait juste avant la faute de trop pour ne jamais rien perdre. « ← Partir » garde l'épreuve en jeu, sans rien coûter : on la reprend où on l'avait laissée. Un rejeu ne risque rien. Validée, la même pilule devient « Arrêter là · voir mon palier » et mène à la fin.

**Conséquence** : une seule épreuve en jeu à la fois — le serveur refuse les autres, rejeu compris, et la fiche d'un palier mène à celle qui attend. Abandonnée, une épreuve validée sautait la révélation de son portrait, la récompense même des sentiers : d'où « Arrêter là », qui rend sa fin.

*Fichiers : `server/src/core/campagne.ts`, `client/src/views/Sentiers.tsx`*

### Un chapitre change ce qu'on lit, jamais la difficulté
**Contexte** : le propriétaire voulait des sentiers « beaucoup plus orientés sur un thème précis », sans compliquer la règle ni fausser les mélanges calculés.

**Décision** : les huit premiers paliers vont par deux, chaque paire un chapitre nommé, fait d'un à trois sous-thèmes de la catégorie, chaque sous-thème dans un seul chapitre ; ses questions passent devant le reste de la catégorie, à la même marche. Du neuvième palier au maître, toute la catégorie, chaque sous-thème à son tour.

**Conséquence** : au tirage, le thème passe devant la fraîcheur — une question du thème déjà vue passe devant une jamais vue d'ailleurs —, sauf celles vues ces dernières vingt-quatre heures.

*Fichiers : `shared/chapitres.ts`, `server/src/core/campagne.ts`*

### Le tirage ne repose ni la veille ni deux jumelles, et une marche reste sa marche
**Contexte** : qui usait ses vies sur un palier revoyait le soir même les questions qu'il venait de rater ; une épreuve de la forêt posait quatre « Comment appelle-t-on le petit de… », mêmes leurres.

**Décision** : une question vue ces dernières vingt-quatre heures ne revient qu'en dernier recours (`VUE_RECENTE_MS`) ; pas deux jumelles — même forme d'intitulé, ou deux réponses proposées en commun — quand la marche en a d'aussi fraîches et que le tour des sous-thèmes le permet ; une marche épuisée de jamais vues reprend ses déjà vues plutôt que d'emprunter à la voisine, ce qui changerait la difficulté mesurée, et n'emprunte que vide.

**Conséquence** : la série, le défi, les duels et le quiz tout prêt partagent la règle des jumelles. Une marche vide emprunte d'abord à sa voisine plus dure (`EMPRUNTS`) : une catégorie maigre en difficiles poserait une experte à un palier à portrait.

*Fichiers : `server/src/core/campagne.ts`, `server/src/core/jumelles.ts`*

### Les étoiles et le palier paient
**Contexte** : la deuxième et la troisième étoile se jouaient pour rien, et l'épreuve qui ouvrait un portrait ne rapportait pas un point de plus que la série d'à côté.

**Décision** : un palier validé en épreuve paie une fois 50 XP, 100 s'il ouvre un portrait, 250 au maître, dans la ligne d'expérience de la campagne ; la meilleure note de chaque palier paie 10 confettis à deux étoiles, 25 à trois — le prix d'une vie —, et un progrès la différence.

**Conséquence** : les confettis des étoiles se relisent à chaque lecture du solde, rétroactivement pour tous ; l'expérience d'un palier se recompte avec la ligne `#campagne`, réécrite à chaque bonne réponse ; un palier repris des portraits d'avant ne paie qu'une fois rejoué et validé.

*Fichiers : `shared/sentiers.ts`, `server/src/core/campagne.ts`, `server/src/core/baremeDuSolo.ts`*

### Les parcours de thème : apprendre sans rien risquer, hors des sentiers
**Contexte** : monter un sujet de la campagne — un thème, une époque, un fil rouge — comme un sentier, mais pour apprendre, sans rien perdre. Rangés sous les douze sentiers, les parcours se prenaient pour eux, alors qu'ils n'en ont ni les vies ni les avatars.

**Décision** : un parcours par sujet qui a soixante questions jouables, six étapes de dix, sept pour passer, sans vies, sans abandon ni récompense d'étape ; dans l'onglet « Apprendre », sous le carnet ; la page dit « parcours » et « étape ».

**Conséquence** : le code, les tables et l'API gardent leurs noms d'avant (`sujet`, `palier`, `mode = 'sujet'`) ; leurs étoiles ne paient pas, seul `mode = 'sentier'` se lit ; le refus partagé du tirage dit encore « Ce sentier… ».

*Fichiers : `shared/sentiersDeSujets.ts`, `client/src/views/Parcours.tsx`, `server/src/core/campagne.ts`*

### Les parcours de thème ont leur volet dans « Apprendre », et trois trophées
**Contexte** : sous le carnet, les parcours ne se voyaient pas — leur titre commençait 673 px plus bas qu'un écran haut de 640, la page faisait 3,9 écrans, et leurs quatre-vingt-dix-neuf lignes disaient toutes « à commencer · facile ». Le bouton « Les parcours » d'une mission du jour ouvrait le haut du carnet. Et un parcours accompli ne rapportait rien qui lui soit propre : une couronne sur sa ligne.

**Décision** (le 28 novembre 2026, sur maquette) : « Apprendre » a deux volets sous une barre fine, le carnet d'office — sa tuile intacte, frise comprise — et les parcours à leur adresse (`#parcours`). Leur volet tient sur un écran : une carte — l'étape à reprendre, deux parcours proposés avec leur raison, la recherche —, puis une entrée par famille ; tous les parcours dans une feuille, en tuiles. Trois pistes de trophées les comptent : les parcours accomplis, leurs étoiles, les familles où l'on en a accompli un. Écartés : un onglet de plus à côté des sentiers (la confusion que le 12 octobre avait défaite), un carnet ramassé (« Je ne veux pas perdre la frise du carnet »), une sélection de la semaine (« Je ne veux pas rajouter de choses à faire de la semaine »), un titre par parcours et des confettis pour leurs étoiles.

**Conséquence** : la barre prend 36 px au carnet — sur le plus petit téléphone, « Ce que j'ai appris » passe de 33 px sous l'écran. Le volet des parcours tient à 30 px sur le plus petit téléphone : une ligne de plus le fait défiler. Les pistes se comptent des étapes validées, par un index partiel à elles, et se donnent une fois à qui les tenait déjà (`VERSION_DES_PARCOURS`). L'or de L'Éclectique demande les cinq familles d'aujourd'hui.

*Fichiers : `client/src/views/Carnet.tsx`, `client/src/views/Parcours.tsx`, `shared/sentiersDeSujets.ts`, `shared/depart.ts`, `shared/hautsfaits.ts`, `server/src/core/campagne.ts`, `retours/2026-11-28/parcours-de-theme/README.md`*

## Les duels

Le détail : [les duels](../produit/les-duels.md).

### La cote se relit du journal, elle ne s'écrit pas
**Contexte** : la cote, les ligues de chaque semaine, les confettis qu'elles paient et les crans des bordures pourraient se tenir dans des colonnes, mises à jour à chaque duel.

**Décision** : rien de tout cela ne s'écrit ; tout se relit à chaque lecture dans le journal des duels finis, du plus ancien au plus récent (`releverLesDuels` sur `lectureDesDuels`), comme les confettis des soirées.

**Conséquence** : un hoquet de la base ne fausse rien, et une règle changée vaut aussitôt pour tout ce qui a été joué — pour tous, solde de confettis compris : changer la cote ou les ligues est un choix de produit à annoncer (CLAUDE.md). Un profil supprimé emporte ses duels du journal de ses adversaires, et chaque duel fini relit toutes les cotes pour dire sa place.

*Fichiers : `shared/duels.ts`, `server/src/core/campagne.ts`*

### Contre quelqu'un, on bouge contre sa cote figée, pas contre son score
**Contexte** : au dé, la force d'en face est la cote du score d'Automate. Contre un vrai joueur, un second profil qui rejouerait les questions en connaissant les réponses choisirait son score — et perdre exprès nourrirait l'autre profil.

**Décision** : chacun bouge contre la cote de l'autre au lancement, écrite avec le duel (`campagne_duels.cote_auteur`, `cote_adversaire`), depuis sa propre cote au moment où le duel compte ; rien ne passe d'un profil à l'autre.

**Conséquence** : battre un profil neuf ne rapporte que ce qu'une cote de 1 000 vaut ; l'enjeu dit au lancement peut différer de l'écart final si d'autres duels comptent entre-temps ; ces deux cotes sont les seules valeurs figées, qu'un changement de barème ne relit pas.

*Fichiers : `shared/duels.ts`, `server/src/core/campagne.ts`*

### Personne ne perd de points en dormant
**Contexte** : un duel asynchrone peut rester sans réponse, et l'on ne choisit pas qui vous défie.

**Décision** : un duel contre quelqu'un ne compte que si ses deux tentatives existent — finies des deux côtés, ou commencées des deux côtés à sa fermeture, sept jours après son lancement ; au dé, seule la cote de qui joue bouge.

**Conséquence** : un duel jamais relevé ne compte pour personne ; une rencontre laissée en route ne compte pas et ne ferme jamais, si bien que la quitter en perdant gèle la défaite tant qu'on ne la reprend pas — le dé la reprend avant tout autre.

*Fichiers : `server/src/core/campagne.ts`*

### Le score d'en face reste caché jusqu'à sa dernière réponse
**Contexte** : « à battre : 8 » se lisait avant la première question d'un duel reçu, et un duel gagné continuait jusqu'à la troisième erreur sous « −36 si tu perds ».

**Décision** : aucun champ ne porte le score de l'auteur d'un duel contre quelqu'un avant la dernière réponse de qui le relève (`DuelEntreAmis.aBattre`, `DuelContre.sesJustes`, `AdversaireEnJeu`…) ; la partie s'arrête dès que le score à battre est dépassé. Au dé, le score courant d'Automate se dit après chaque réponse, et son total n'arrive qu'à la fin.

**Conséquence** : un champ neuf qui porterait un score d'en face attend comme les autres ; `duels-contre.test.ts` et `duels-page.test.ts` le gardent.

*Fichiers : `server/src/core/campagne.ts`, `client/src/views/CampagneApp.tsx`, `client/src/views/Duel.tsx`*

### Le dé ne joue que contre Automate, tenu à deux bonnes réponses
**Contexte** : le dé rejouait la série finie d'un autre joueur. Sur un serveur de quelques amis, on les avait vite toutes affrontées, et la série d'un ami absent, sous son profil, « c'est trompeur ». Puis Automate, libre, s'écartait de quatre bonnes réponses ou plus un duel sur cinq : des défaites de dix réponses, des victoires sans partie.

**Décision** : un adversaire simulé, dit simulé, toujours disponible, qui joue comme le joueur — au niveau de campagne pendant son placement, à celui de sa cote ensuite —, ses réponses tirées au départ et son score tenu à `ECART_D_AUTOMATE` de ce qu'on attend de lui (jusqu'à 50 tirages, la plus proche gardée).

**Conséquence** : des parties serrées dès le premier duel ; à un seul d'écart, tous les duels se ressembleraient et l'enjeu trahirait son score ; les rencontres d'avant gardent les réponses de l'autre, recopiées.

*Fichiers : `server/src/core/campagne.ts`, `shared/duels.ts`*

### Le modèle du savoir, pas pour les marches
**Contexte** : la part de ceux qui trouvent une question ne dit pas qui l'a jouée : seuls les forts atteignent les expertes, qui passaient pour faciles, et Automate ne savait pas où un joueur est faible.

**Décision** : un modèle de Rasch avec un écart par catégorie et par joueur, ajusté sur la première réponse de chacun à chaque question, refait en fond au plus toutes les trente minutes et jamais sur le chemin du dé, rendant la main par tranches (`CHANCES_PAR_TRANCHE`) ; Automate le lit, puis la page des sentiers pour dire à chacun sa chance (décision suivante) — les marches des séries, des sentiers et du quiz tout prêt gardent `tauxLisse`, sur lequel leurs mélanges ont été calibrés.

**Conséquence** : mesuré avec `server/scripts/calibrage-automate.ts`, les issues bougent à peine (44/13/43 % puis 45/13/42 %), mais ses chances collent à celles du joueur et le niveau de placement tombe deux fois plus près du vrai ; `/healthz` dit son état, sans un nom.

*Fichiers : `server/src/core/modeleDuSavoir.ts`, `server/src/core/campagne.ts`, `server/scripts/calibrage-automate.ts`*

### Dire à chacun sa chance, plutôt qu'adoucir les paliers
**Contexte** : les sentiers semblaient trop durs pour un avatar, et le mur se trouvait au septième palier — seize moyennes, dont un tiers des joueurs ne passaient pas. Le propriétaire a refusé, le 15 octobre 2026, d'adoucir les paliers ou de baisser la ligne d'or à mesure des vies perdues : « on donne en quelque sorte la victoire ». Les questions difficiles restent ; certains domaines sont plus durs que d'autres pour chacun.

**Décision** : la page des sentiers dit à chacun sa chance de valider du premier coup le palier qui l'attend, sentier par sentier — en couleur de piste sur chaque tuile, en clair dans le bloc du haut et dans la fiche du palier —, et ce qu'elle valait il y a une semaine, lue par le modèle du savoir sur ses premières réponses (`chanceDeLEpreuve`). Mesurée d'abord sur les vraies épreuves, hors échantillon : le modèle ajusté avant le 8 octobre, jugé sur les 215 épreuves du 8 au 15, annonçait 7 % à des épreuves qui se validaient une fois sur trois, et 0 % au maître, validé un essai sur trois. Deux corrections : le modèle apprend ce que vaut chaque difficulté estimée, en bloc (`ECART_DES_ESTIMATIONS` — les 5 se trouvaient à 42 %, pas à 10 %), la 3 tenant l'échelle ; et la chance d'une épreuve intègre la forme du jour (`FORME_D_UNE_EPREUVE`, 0,7 logit), qui fait varier un même joueur d'une épreuve à l'autre.

**Conséquence** : sur les mêmes épreuves, la perte (log) passe de 0,71 à 0,56, et chaque tranche tient : annoncées 16, 32, 56 et 86 %, elles se validaient à 9, 36, 51 et 87 %. Rien ne change aux paliers ni aux marches ; Automate lit le même modèle, mieux ajusté. Sous vingt premières réponses, ou avant le premier ajustement, la page ne dit rien.

*Fichiers : `server/src/core/modeleDuSavoir.ts`, `server/src/core/campagne.ts`, `shared/sentiers.ts`, `client/src/views/Sentiers.tsx`, `server/test/sentiers-pour-toi.test.ts`*

### Des trophées pour les sentiers, comptés en épreuve

**Contexte** : la campagne avait peu de trophées à gagner, et un portrait tous les deux paliers ne suffisait pas à revenir sur des sentiers durs (le propriétaire, le 15 octobre 2026). La page des sentiers de l'album ne montrait que les douze maîtres, que presque personne n'atteint. Adoucir restait exclu (la décision d'avant).

**Décision** : trois pistes et deux exploits, sur la page « Sentiers » de l'album, mesurés sur la production avant d'être fixés. Les pistes comptent ce qui s'use à jouer — Le Randonneur, les paliers validés en épreuve (12, 48, 120) ; La Constellation, leurs étoiles (25, 100, 250) ; Le Cartographe, les sentiers validés jusqu'au palier 8, le dernier des chapitres (3, 6, 12) — : quatre joueurs sur seize auraient eu les deux premières au bronze, un à l'argent. Les exploits disent un moment : L'Impeccable, seize sur seize dès le cinquième palier (personne ne l'a encore fait), et Contre toute attente, un palier validé du premier coup que sa chance annonçait en piste noire (un premier essai noir sur huit a été validé). Tout se compte en épreuve : un palier repris d'un ancien portrait n'y entre qu'une fois rejoué et validé, comme son expérience. Contre toute attente se juge à la chance **gardée au départ** de l'épreuve (`campagne_series.chance`) : recalculée à la fin, elle aurait lu un autre modèle et des réponses que la page n'annonçait pas.

**Conséquence** : l'album passe de 180 à 191 trophées. Les pistes tombent avec celles de la campagne, qui compte les épreuves ; une relecture à part (`relireLesEpreuves`, `VERSION_DES_EPREUVES`) les a données à qui les tenait déjà — un passage par joueur des sentiers, quand monter `VERSION_DES_SERIES` aurait relu les cinq cents séries au démarrage que l'hébergeur attend. Une seule règle dit désormais où se gagne un trophée (`origineDe`) : quatre fichiers la recopiaient. Rien n'est adouci, et rien n'ouvre encore d'avatar : les surprises viendront après.

*Fichiers : `shared/hautsfaits.ts`, `shared/sentiers.ts`, `shared/trophees.ts`, `server/src/core/campagne.ts`, `server/test/sentiers-trophees.test.ts`*

### Des amis sans demande, un seul blocage, un « en ligne » réciproque
**Contexte** : le propriétaire voulait « une liste d'amis avec leur classement et leur ligue, et pouvoir ajouter des amis » ; un « en ligne » montré à tous dirait à un inconnu quand on se connecte.

**Décision** : sa liste à soi, comme un carnet d'adresses — ajouter sans demande ni acceptation ; être ami ne donne aucun droit de plus, tout profil non masqué se défie ; retirer est le seul blocage, et l'autre ne l'apprend pas (sa fin dit « Parti à » quand même) ; « en ligne » ne se montre qu'entre amis réciproques.

**Conséquence** : un inconnu ne guette pas quand on se connecte ; un duel lancé par un retiré est retenu, et arrive si on le rajoute ; on ne bloque pas qui n'est pas dans sa liste.

*Fichiers : `server/src/core/campagne.ts`, `server/src/auth/profiles.ts`, `client/src/components/GestesDuJoueur.tsx`*

### Rien ne sonne : l'accueil dit ce qui attend, et la page le montre
**Contexte** : les duels envoyaient des notifications ; seul le quiz du jour garde son rappel du soir.

**Décision** : aucune notification pour les duels ; leur ligne de l'accueil compte en rouge les résultats à voir et les duels à relever, une bannière annonce un résultat une fois, et ce que l'accueil compte, l'onglet « En cours » le montre — par la même règle (`sesDuelsContre`).

**Conséquence** : la page lit tous les duels en route, pas seulement les dix derniers (un duel plus ancien, compté en rouge, y était introuvable) ; la première lecture d'un résultat par son auteur l'écrit vu (`vu_le`), et la page d'un duel ne se précharge donc jamais.

*Fichiers : `client/src/components/AccueilDesRoles.tsx`, `server/src/core/campagne.ts`, `client/src/views/Duels.tsx`*

### Deux cotes : le niveau caché, la montée qu'on voit
**Contexte** : une joueuse qui lançait beaucoup de duels « ne faisait que reculer » ; le propriétaire, le 14 octobre 2026 : « je veux que tout le monde monte en Or s'il joue, même s'il n'est pas très bon ». Mesuré sur la production (`server/scripts/calibrage-duels.ts`, en lecture seule) : tout le monde en Bronze, les trois joueurs les plus actifs sous 1 000, une partie sur deux qui faisait reculer — l'ELO seul mesure un niveau, il ne récompense pas l'envie de jouer. Et l'échelle, posée sans mesure, mettait 1 000 à huit bonnes réponses quand la médiane des séries en fait sept.

**Décision** : deux cotes. La cachée, l'ELO d'avant, placement compris, dit le niveau et règle Automate. Celle qu'on voit — ligues, classement, bordures, confettis — suit la montée : sous l'Or, chaque duel rapporte cinq points et une défaite n'en coûte qu'un au plus ; dès l'Or, un point par duel, et l'enjeu suit l'écart (une défaite coûte 24 × E²) ; l'argent et l'or ne se perdent plus ; qui lance un défi gagne un point de plus. `SCORE_DE_REFERENCE` passe de 8 à 7. Des échelles plus larges (75 ou 100 points par bonne réponse), rejouées sur les vrais duels, ne changeaient presque rien : la montée l'emporte.

**Conséquence** : qui joue monte en Or, même en ne gagnant qu'un duel sur trois (`server/test/duels-montee.test.ts`), et au-dessus c'est le niveau qui parle ; Automate, réglé sur la cachée, ne se renforce pas avec la cote qu'on voit — réglé sur elle, on perdait la moitié des duels au lieu de quatre sur dix. La règle se relit du journal : le jour même, ceux qui avaient reculé l'ont regagné, et le duel d'avant la montée, qui n'a figé qu'une cote, sert aux deux. La cote cachée ne part jamais au téléphone. Depuis le 17 octobre 2026, la platine se garde aussi, et l'ELO commence à elle ([plus bas](#le-dé-à-chances-égales-sur-ce-quon-choisit--la-platine-où-lelo-commence)).

*Fichiers : `shared/duels.ts`, `server/src/core/campagne.ts`, `client/src/views/Duels.tsx`, `server/scripts/calibrage-duels.ts`*

### L'enjeu se dit partout où l'on choisit un adversaire, et le dé tire avant de demander
**Contexte** : l'échelle du classement ne disait que le gain (« +21 si tu gagnes ») ; la préparation d'un défi rangeait l'enjeu dans une phrase sous « Jouer le duel », hors de l'écran du téléphone, et le taisait sans sa propre cote — après une revanche ; le dé lançait la partie d'un toucher. Le propriétaire, le 14 octobre 2026 : « savoir aussi combien je perds si je défie quelqu'un et que je perds », « une confirmation avec le dé pour jouer contre l'automate : combien je gagne ou je perds si je joue », et « de manière globale, quand je lance un défi et que je choisis quelqu'un, voir ce que je gagne / perds ».

**Décision** : la victoire et la défaite, dites de la même règle que la cote (`enjeuContre`) et des mêmes pièces, là où l'on choisit : l'échelle du classement, la carte d'un joueur sous « Défier », deux jetons sous l'adversaire choisi d'une préparation — les deux cotes relues quand la sienne manque. Le dé tire d'abord la rencontre, puis une feuille dit son enjeu avant « Jouer le duel ».

**Conséquence** : l'enjeu du dé est exact — il se lit contre le score qu'Automate vient de jouer, quand une estimation d'avant le tirage aurait annoncé une autre valeur que la partie —, mais la rencontre existe dès le dé touché : fermée, la feuille la laisse dans « En cours », et le dé la reprend au lieu d'en tirer une autre — sinon on relancerait le dé jusqu'à un Automate plus faible. « Un autre duel », sous un verdict, passe par la même feuille. Depuis le 16 octobre 2026, l'enjeu du dé ne dépend plus du tirage, et le dé demande avant de tirer ([plus bas](#le-dé-à-chances-égales-sur-ce-quon-choisit--la-platine-où-lelo-commence)).

*Fichiers : `client/src/views/Rencontre.tsx`, `client/src/views/Duel.tsx`, `client/src/views/Duels.tsx`, `client/src/views/LancerUnDefi.tsx`, `client/src/components/GestesDuJoueur.tsx`*

### Un duel déjà ouvert se dit là où l'on choisit qui défier
**Contexte** : un seul duel classé ouvert par paire, et le serveur refusait le second — mais seulement à « Jouer le duel », au bout de la préparation. La carte d'un joueur disait « Défier » à qui l'on affrontait déjà, et le classement entier ne marquait personne. Le propriétaire, le 15 octobre 2026 : « on peut défier nos amis / global depuis la carte, mais potentiellement on a déjà un duel engagé et ça ne nous prévient pas » ; « dans le classement complet, c'est pareil : on n'a pas d'indication si on les combat ».

**Décision** : le refus et ce qu'on montre lisent la même règle (`duelOuvertEntre`), par la route qui dit un joueur touché (`FaceAFace.enCours`). Sa carte dit où en est le duel à la place de « Défier », et le rouvre s'il est à lui ; la préparation le dit sous l'adversaire choisi, et « Jouer le duel » attend ; le classement entier marque d'un sablier qui l'on affronte déjà, « Entre amis » et toute l'échelle disent « En cours ».

**Conséquence** : un duel lancé contre lui et pas encore parti se dit sur la carte, sans son code — `releverUnDuel` ne vérifie pas qu'un duel classé est parti, et ce code laisserait l'adversaire jouer d'abord ; le classement, qui lit « En cours », ne le marque pas : il n'existe pas encore pour lui. La préparation lit chaque adversaire qu'on y choisit, une requête de plus.

*Fichiers : `server/src/core/campagne.ts`, `shared/duels.ts`, `client/src/views/Rencontre.tsx`, `client/src/components/GestesDuJoueur.tsx`, `client/src/views/Duels.tsx`, `client/src/views/LancerUnDefi.tsx`*

### Le dé à chances égales, sur ce qu'on choisit ; la Platine, où l'ELO commence
**Contexte** : le propriétaire, le 16 octobre 2026, en ligue d'or, presque platine : « je veux jouer contre un automate, déjà ça lance le défi et il est toujours en cours même si j'ai pas lancé. Je peux pas choisir le thème. Et surtout je perds 17 pour gagner 4. C'est normal ? ». Mesuré sur la production (`server/scripts/calibrage-duels.ts`, en lecture seule) : les quatre joueurs en Or avaient une cote cachée de 969 à 1016 — six à sept bonnes réponses par série — pour une cote affichée de 1271 à 1298. Automate jouait à leur niveau (on le bat quatre fois sur dix), mais l'enjeu lisait son score contre la cote affichée : 85 à 88 % de chances pour la formule, « +4 / −17 », six points perdus par duel en moyenne, et cent duels ramenaient chacun au plancher de l'Or. Entre amis, cotes gonflées pareil, une défaite ne coûtait dès l'Or que 24 × E² : « +13 / −5 » à chances égales, et le haut montait de 2,3 points par duel. Les deux se contredisaient : les duels entre amis faisaient monter, Automate faisait redescendre.

**Décision** : quatre chemins proposés — l'enjeu sur les chances réelles, le niveau d'abord, rien qu'une phrase, des chances égales —, le propriétaire a choisi les chances égales. Sur la cote qu'on voit, Automate compte comme un adversaire de sa cote (`forceQuOnVoit`) : « +17 / +2 » sous l'Or, « +13 / −5 » en Or, « +13 / −11 » dès la Platine, quel que soit son score ; la cachée, elle, bouge toujours contre son score, et règle Automate. À chances égales, 24 × E² fait monter de quatre points par duel, et rien ne l'arrêtait : l'ELO dès l'Or, proposé le 16, rendait de 19 à 42 points aux joueurs en Or. Le propriétaire l'a refusé le 17 : « Je ne veux pas changer pour l'or la formule, je trouve que monter jusqu'en platine c'est bien comme ça. Je veux aussi ne pas pouvoir retomber en or en platine et à partir de platine c'est là que ça commence vraiment. » L'Or garde 24 × E², la Platine se garde (`LIGUES_GARDEES`), et l'ELO, 24 × E, ne commence qu'à elle (`LIGUE_DE_L_ELO`) : à ses vraies chances, un duel n'y rapporte plus que son point de participation. L'enjeu ne dépendant plus du tirage, le dé demande d'abord : sa feuille (`LeDe`, `FeuilleDuDe`) dit l'enjeu (`enjeuDuDe`) et sur quoi il jouera — la ligne du choix de la série, ses catégories ou un sujet, que `POST /api/campagne/rencontre` reçoit comme une série —, et ne tire qu'à « Jouer le duel ». Fermée, rien n'est tiré.

**Conséquence** : la règle se relit du journal, pour tous et pour le passé : le jour même, aucune cote de la production n'a baissé — trois joueurs en Platine ont gagné de 1 à 5 points, et celui qui en était retombé l'a retrouvée. Qui joue monte jusqu'en Platine, même en ne gagnant qu'un duel sur trois (`server/test/duels-montee.test.ts`) ; au-delà, le dé ne fait plus monter — on y gagne quatre duels sur dix, à « +13 / −11 » —, on monte en battant des joueurs. Relancer le dé ne choisit plus rien : on ne voit plus rien de la partie d'Automate avant de s'engager, et une rencontre tirée reprend, sans s'abandonner. Au dé, une victoire vaut autant contre un gros score que contre un petit : sous l'Or, cent points ne tiennent plus que six victoires, et seuls des duels contre plus faible sertissent les douze crans de l'argent (`server/scripts/duelsDEssai.ts`). Sur un thème, Automate se règle toujours sur une série de toutes les catégories : ses écarts de catégorie jouent, il est plus faible là où le joueur l'est. Ce qui précède — « le dé tire avant de demander » — ne vaut plus.

*Fichiers : `shared/duels.ts`, `server/src/core/campagne.ts`, `server/src/campagne.ts`, `client/src/views/Duel.tsx`, `client/src/views/Duels.tsx`, `client/src/views/CampagneApp.tsx`, `server/scripts/calibrage-duels.ts`, `server/test/duels-de.test.ts`, `server/test/duels-montee.test.ts`*

### Un adversaire plus bas compte à son plancher
**Contexte** : le propriétaire, le 17 octobre 2026 : « de jouer des joueurs qui jouent peu et qui sont en ligue bronze, ça fait perdre beaucoup à des platines, ça donne donc pas envie de jouer le duel. Comment on pourrait faire pour régler ce problème ? Ou c'est inévitable ? ». Sous la Platine, la cote qu'on voit dit surtout combien on a joué — la montée paie la participation —, mais la formule lisait l'écart comme un écart de niveau : à 1 330, un bronze à 1 030 laissait 85 % de chances au joueur en Platine, « +5 / −16 » sous 24 × E², « +5 / −19 » sous l'ELO. Mesuré sur la production, en lecture seule : 22 duels d'un joueur en Or contre un bronze, que la formule donnait gagnant à 75 % — 36 % gagnés, 14 % de nuls, 50 % perdus ; les cotes cachées disaient 49 %, les bronzes avaient le niveau des joueurs en Platine.

**Décision** : quatre chemins proposés — l'adversaire compté à son plancher, des chances égales contre plus bas, les vraies chances des cotes cachées, ne rien changer —, le propriétaire a choisi le premier. Sur la cote qu'on voit, un adversaire plus bas que les ligues qu'on garde compte à son plancher (`apresLeDuel`) : en Platine, un bronze vaut 1 300, la cote où chacun y entre — « +12 / −12 » à 1 330 ; en Or, « +11 / −7 ». La cote cachée, elle, bouge toujours contre la sienne.

**Conséquence** : en Or, une défaite ne coûte plus jamais plus qu'une victoire ne rapporte. Entre joueurs de la Platine, rien ne change ; un diamant à 1 450 reste favori contre qui vient d'y entrer (« +8 / −16 ») : battre des bronzes ne fait pas monter sans fin, comme des chances égales contre plus bas l'auraient permis. Les vraies chances, justes duel par duel, auraient fait de la cote au-dessus de la Platine un compte des duels joués — chacun y gagnant son point de participation en moyenne, fort ou pas —, et l'enjeu affiché aurait trahi les cotes cachées. Tout passe par `apresLeDuel` : le relevé, chaque enjeu dit (`enjeuContre`) et le rejeu de `calibrage-duels.ts`. Relue du journal, aucune cote de la production n'a baissé.

*Fichiers : `shared/duels.ts`, `client/src/views/Duels.tsx`, `server/test/duels-montee.test.ts`, `server/test/duels-page.test.ts`*

### Une victoire sertit aussi les bordures des ligues d'en dessous
**Contexte** : le propriétaire, le 10 novembre 2026 : « Comme on ne peut pas redescendre dans certaines ligues, on ne peut pas compléter l'entièreté de la bordure en gagnant dans cette ligue. » Un cran était une victoire jouée dans la ligue même — la règle du 12 octobre, deux jours avant la montée. Depuis elle, sous l'Or, une victoire rapporte de 14 à 17 points et une défaite en rapporte encore : cent points se traversent en six victoires au dé, sept au mieux contre quelqu'un, et l'argent, l'or et la platine atteints, on n'y revient pas. Simulé au dé avec la vraie formule (`apresLeDuel`, cinq mille carrières par profil) : le bronze et l'argent s'arrêtaient à cinq ou six crans sur douze pour tout le monde, quelle que soit la suite des duels ; l'or n'était serti que par huit joueurs sur dix qui gagnent quatre duels sur dix, un sur deux à la moitié, un sur six à six sur dix — plus on gagnait, moins on la finissait. Seuls la platine, le diamant et les maîtres, d'où l'on redescend, restaient à portée.

**Décision** : deux règles proposées. Le trop-plein — une victoire, un cran : chez soi d'abord, puis, sa ligue sertie, dans la bordure inachevée d'en dessous — gardait « un cran, une victoire », mais finissait le bronze en dernier, vers le 118ᵉ duel d'un joueur qui en gagne quatre sur dix. Le propriétaire a choisi l'autre : « une victoire compte aussi pour les ligues d'en dessous ». Les crans d'une bordure sont les duels gagnés dans sa ligue ou plus haut, douze au plus (`releverLesDuels`) : qui gagne en or aurait gagné en bronze. Un cran ne monte jamais : le diamant et les maîtres se gagnent chez eux.

**Conséquence** : pour le même joueur, le bronze est serti vers son 29ᵉ duel — sa douzième victoire, le rythme que la règle d'origine visait —, l'argent vers le 43ᵉ, l'or vers le 55ᵉ, la platine vers le 92ᵉ, comme avant ; et un maître n'a plus à redescendre pour finir son diamant. Une victoire peut sertir jusqu'à six crans, un par bordure : le bronze et l'argent deviennent des bordures d'assiduité, comme la montée fait monter qui joue. La règle se relit du journal, pour tous et pour le passé, et ne fait qu'ajouter : aucune bordure ne perd un cran, celles qu'elle vient de sertir se disent neuves dans la loge, et la valeur des collections monte d'autant (une bordure sertie y est un trophée) — leur relevé gardé se refait au premier passage (`VERSION_DU_RELEVE`). La loge et les albums disent où gagner ce qui manque, des mêmes mots : « en ligue d'or ou plus haut » (`ouSeGagnentSesCrans`).

*Fichiers : `shared/duels.ts`, `shared/trophees.ts`, `client/src/components/Apparence.tsx`, `client/src/components/AlbumDuStyle.tsx`, `server/src/core/collectionneurs.ts`, `server/test/bordures.test.ts`, `server/test/style.test.ts`*

### La bordure de ligue : une parure qui pousse, au métal de sa ligue
**Contexte** : le propriétaire, le 17 novembre 2026 : « Je trouve parfois que ce n'est pas très joli avec l'avatar. » La bordure était un bandeau cranté, large de près de la moitié de l'avatar, au métal de la finition (les alliages du 12 octobre), où un cran à gagner se dessinait en pointillé. Relevé en production, en lecture seule et sans un nom : dix-neuf joueurs en portaient une, quatorze pas serties — un coin de métal de travers sur une roue fantôme, l'état qu'on voyait le plus — ; treize autour d'un avatar peint, auquel le bandeau disputait l'œil ; onze en Holo, Prisme ou Aurore, un arc-en-ciel pastel où la ligue ne se lisait plus.

**Décision** : trois pistes sur une planche, posées sur ces dix-neuf tenues (`retours/2026-11-17/bordures/`) — les alliages sans pointillé, un jonc fin serti de douze pierres, une parure de feuilles. Le propriétaire a retenu la parure, au métal de la ligue : un fil toujours entier, l'insigne de la ligue en bas, un brin de feuilles par cran, qui montent du bas des deux côtés à la fois. Le jonc tenait mieux dans une ligne de classement mais ne montrait presque rien d'une victoire ; les alliages retouchés gardaient leur largeur.

**Conséquence** : la finition ne teint plus la bordure — elle garde le cercle du médaillon, son halo, sa lumière, et le sceau d'un légendaire, qui reste à son métal sur une bordure d'un autre. Trois noms ont changé avec le dessin (le Rameau, l'Olivier, les Feuilles d'or, à la place du Moletage, du Perlé et des Fleurons) ; rien en base ne les portait. Les rayons des maîtres ont laissé la place à un éclat qui fait le tour de leurs flammes, découpé à la forme du métal comme celui de l'argent et du diamant. Les crans se comptent comme avant, et les marges que les pages gardaient au bandeau n'ont pas bougé : la parure y tient avec de l'air.

*Fichiers : `client/src/components/dessinDesBordures.ts`, `client/src/components/Bordure.tsx`, `client/src/components/metaux.ts`, `client/src/styles.css`, `shared/duels.ts`, `server/test/bordures.test.ts`, `server/scripts/planche-bordures.ts`*

## L'Expédition

Le brief de la V1 : `retours/2026-10-17/expedition.md` ; ce qu'elle était et ce qu'il en reste : [l'historique](../contribuer/historique.md). **L'Expédition est effacée depuis le 31 octobre 2026** — le Cabinet de curiosités l'a remplacée (`EXPEDITION_REMPLACEE` ; « Deux drapeaux », dans la section du Cabinet) : aucune de ses routes n'est montée. Ces fiches, prises du 17 au 20 octobre 2026, disent pourquoi son code était fait comme il l'était ; leurs « conséquences » valaient tant qu'elle se jouait.

**Son code quitte le dépôt depuis le 16 novembre 2026**, lot par lot (le propriétaire : « c'est carrément quelque chose qui n'existe plus. S'il reste des choses il faut les supprimer ») : un fichier que ces fiches citent sans son chemin — `calibrage-rencontres.ts`, `rendu-expedition.ts`, puis, avec le serveur et les modules partagés, `expedition.ts`, `src/expedition.ts`, `rencontres.ts`, `codex.ts`, `jokers.ts`, `curiosites.ts`, `core/curiosites.ts`, le contenu `curiosites/` et les épreuves `expedition*.test.ts` et `codex.test.ts` — n'existe plus ; l'historique de git le garde. Sa règle d'agent (`expedition.md`) et sa page produit (`l-expedition.md`) sont parties avec, le même jour : ce que la règle disait encore d'un code qui existe est passé dans `campagne.md` et `cabinet.md`, et le récit de ce qu'était le mode dans l'historique. Ce que des joueurs y ont gagné reste à eux : ses parties (`mode = 'expedition'`) et leurs réponses se lisent comme toute partie de la campagne — expérience, confettis, précision, écussons, carnet, compagnon, la voie rangée d'un légendaire —, aux nombres mesurés sur le code d'avant (`server/test/apres-l-expedition.test.ts`). Trois choix de ce retrait : la table de ses gestes (`expedition_gestes`) ne se crée plus et dort en production, sans migration — les gestes d'un profil supprimé y restent, sans lien vers lui ; l'expédition restée en route n'est ni close ni migrée — elle ne bloque rien, chaque mode cherchant sa partie en cours par son mode ; et le Globe-trotter, qu'aucun profil de la production ne tenait, quitte le catalogue — une ligne restée dans une autre base se tait partout (`PREFIXES_DES_TROPHEES_PARTIS`, `shared/legendaires.ts`), comme les épreuves de maître du Cabinet.

### Ce qu'on a gagné sert enfin, mais seulement en expédition
**Contexte** : le propriétaire, le 17 octobre 2026 : « on fait que rajouter des choses mais on ne sait plus quoi choisir », et « les légendaires pourrait donner justement des pouvoirs pour aider à avancer ». Or un profil ne donnait aucun avantage de jeu (invariant 8) : en soirée, un niveau 30 et un invité arrivé ce soir jouent la même partie, et c'est ce qui laisse le chemin anonyme entier.

**Décision** : un mode à part, l'Expédition, où les légendaires se gagnent — au bout de l'acte 3, l'un des trois gardiens vaincus — et où ils servent, en jokers (l'étape 2). L'invariant 8 devient « aucun avantage de jeu face aux autres » : ni en soirée, ni au quiz du jour, ni au défi, ni en duel ; seule l'expédition, qu'on joue seul, fait servir ce qu'on a gagné, et ses jokers n'en sortent jamais. Elle n'a pas de classement. Les Divins n'ont ni joker ni gardien (invariant 21).

**Conséquence** : aucune route d'un autre mode n'accepte un joker. Chaque légendaire qui a son joker reçoit une voie de plus (`aussi`, `expedition:<légendaire>`), qui ne reprend rien à personne (invariant 22) ; ceux de saison n'en ont pas : ils ne se gagnent qu'à leur saison, par elle seule.

*Fichiers : `expedition.ts`, `jokers.ts`, `shared/legendaires.ts`, `CLAUDE.md`*

### Une expédition est une partie d'un autre mode, et son état le pli de son journal
**Contexte** : une expédition dure vingt à trente questions, se laisse et se reprend, et ses réponses doivent compter comme toutes les autres — l'expérience, les confettis, le carnet, « jamais vues d'abord ».

**Décision** : une ligne de `campagne_series` (`mode = 'expedition'`), qui garde son départ — ses trois cartes, la chance sur chaque escale, ses gardiens (`campagne_series.expedition`) —, ses réponses dans `campagne_reponses`, et ses gestes dans leur journal (`expedition_gestes`), chacun avec le rang qu'il suit. Rien d'autre ne s'écrit : l'état — l'acte, l'escale, les vies, le gardien, l'issue — se replie du départ, des gestes et des réponses (`pliDeLExpedition`), le même pour celle qu'on joue et pour une finie (invariant 14). Le hasard de la carte se rejoue de sa graine (`hasardDe`) ; seules les questions se tirent de la base, à chaque escale, dans le lot du geste qui y mène.

**Conséquence** : un double toucher, un second onglet ne jouent pas deux fois (invariant 12, porté au solo) ; recharger ne retire rien ; une retouche du générateur ne déplace pas une escale sous les pieds de qui joue. Toute requête des parties filtre son mode : l'expédition n'est ni une série — ni record, ni Grande Série, ni L'Alpiniste —, et Le Marathonien la compte.

*Fichiers : `expedition.ts`, `server/src/core/campagne.ts`, `src/expedition.ts`, `expedition-pli.test.ts`, `expedition.test.ts`*

### Une source est une révision : sa réponse ne mesure rien
**Contexte** : une source de l'expédition repose une question du carnet, déjà ratée, réponse lue. Les révisions sont écartées de la mesure des difficultés, des écussons et de L'Érudit pour cette raison : comptées, elles feraient passer pour faciles les questions que tout le monde rate une fois, et trois expertes ratées exprès feraient L'Érudit.

**Décision** : la question qu'une source reprend du carnet le dit (`QuestionDeSerie.carnet`), et un seul fragment l'écarte (`HORS_DU_CARNET`) — de L'Érudit, de la précision et des écussons, des catégories des missions ; la mesure lit d'un coup les quelques questions des expéditions plutôt qu'une série par réponse. Le carnet, lui, la compte : retrouvée, elle avance comme en révision.

**Conséquence** : une source paie comme toute bonne réponse — un confetti, l'expérience, Le Marathonien —, et ne dit rien du savoir. Les premières réponses, que lit le modèle du savoir, n'en ont pas besoin : une question du carnet a toujours la sienne avant.

*Fichiers : `server/src/core/campagne.ts`, `expedition.test.ts`*

### L'expédition s'ouvre en production avec ses jokers
**Contexte** : le brief découpe la V1 en quatre étapes, chacune sa PR. La simulation, puis le calibrage sur le vrai code (`calibrage-expedition.ts`), disent qu'au bout sans jokers le joueur moyen n'arrive que quatre fois sur cent : les jokers font le mode.

**Décision** : jusqu'aux jokers, ses routes répondaient 404 en production — en ligne et sans `APP_ENV` (`EXPEDITION_EN_PRODUCTION`, `expeditionOuverte`) ; la préproduction, `npm run dev` et les tests la jouaient. Sa voie ne se montrait nulle part (`voiesMontrees`), et l'accueil n'avait pas son bouton. Les jokers venus (l'étape 2, le 17 octobre 2026), la constante l'ouvre : ses routes, le bouton « L’Expédition » de l'accueil d'un profil, sous les duels, et sa voie dans l'album.

**Conséquence** : rien ne s'y est gagné en production avant que le mode soit entier. La refermer, c'est repasser la constante ; les légendaires gardés restent. La voie montrée, la phrase de l'album se dit voie par voie (`ouIlSeGagne`) : un seul mot pour tous ses lieux disait que la Chimère se gagnait « en soirée, au quiz du jour, en campagne ou en expédition », quand il lui faut les trois premiers ensemble, ou l'expédition.

*Fichiers : `jokers.ts`, `src/expedition.ts`, `shared/legendaires.ts`, `shared/album.ts`, `client/src/components/AccueilDesRoles.tsx`, `expedition-legendaires.test.ts`, `server/test/album-des-avatars.test.ts`*

### La main se garde, la défausse revient à l'acte suivant
**Contexte** : les maquettes tiraient deux jokers par question et jetaient ceux qu'on ne jouait pas : jouer ne coûtait rien, on jouait tout sans choisir, et un joker de carte, tiré devant une question, ne pouvait pas attendre la carte. Une défausse rendue dès le paquet vide laissait un seul Double chance repasser presque à chaque question : il portait le joueur moyen de 3 à 31 %, autant qu'une équipée entière.

**Décision** : un joker tiré par question, trois en main (`MAIN_MAX`) — quatre et deux tirés sous Trois têtes ; ce qu'on ne joue pas se garde. Un joker à jouer au plus par question ; joué, il va à la défausse, qui ne revient au paquet qu'à l'acte suivant ; un posé agit jusqu'au bout de l'acte. Le hasard — la pioche, les offres, la maison qu'on ouvre, les réponses effacées — vient de la graine et du rang du tirage, et le pli rejoue le tout (`pliDeLExpedition`).

**Conséquence** : chaque joker sert une fois par acte, et le paquet qui s'épuise avant le gardien est la tension du mode ; un paquet court tire plus souvent ses meilleurs — d'où le campement qui retire un joker, et l'offre qu'on peut laisser. Recharger ne retire ni une main ni une offre.

*Fichiers : `expedition.ts`, `jokers.ts`, `expedition-jokers.test.ts`*

### Un joker se joue en deux touchers, et une seule règle dit pourquoi pas
**Contexte** : un joker joué ne se reprend pas. Sur la maquette 4, toucher sa carte le jouait : un toucher perdu sous les réponses coûtait le meilleur joker de l'acte. Et un joker qui ne se joue pas — un second sur la même question, Sagesse sur un vrai ou faux, le Commandement face au gardien — se refusait sans dire pourquoi.

**Décision** : touchée, sa carte se lève — en grand, depuis le 18 octobre 2026 —, dit ce qu'il fait et le joue d'un bouton — ou dit pourquoi il ne se joue pas maintenant ; toucher à côté la repose. Ce pourquoi vient d'une seule règle pure (`refusDuJoker`) : le pli l'applique, le serveur la renvoie en refus, et la vue la porte pour chaque joker de la main (`JokersEnJeu.refus`) — la carte éteinte dans la main, la raison sur la carte levée. Un joker joué sur une question porte sa position : périmé, il est refusé, et le pli ne juge la question qu'après lui.

**Conséquence** : la page n'a aucune règle des jokers à recopier ; une règle changée vaut d'un coup pour le pli, le refus et l'écran.

*Fichiers : `expedition.ts`, `server/src/core/campagne.ts`, `ExpeditionApp.tsx`*

### Ce qu'un joker montre se calcule au serveur, et une réponse aidée ne mesure rien
**Contexte** : Coup d'œil efface une mauvaise réponse, l'Énigme dit le siècle, l'Oracle dit « plus haut » : tous lisent la bonne réponse. Et une question trouvée avec deux réponses barrées n'a plus la difficulté qu'on mesure ; comptée, elle ferait passer pour faciles les questions où l'on joue ses jokers, et L'Érudit se gagnerait à coups de Double chance.

**Décision** : ce que montre un joker se calcule dans la vue que le serveur envoie (`reponsesEffacees`, `indiceDeLEnigme`, `sensDeLOracle`) : le téléphone ne reçoit que ce qu'il montre (invariant 1). Une réponse aidée porte la clé de son joker (`campagne_reponses.joker`, `JOKERS_QUI_AIDENT`) : la mesure des difficultés, le modèle du savoir, les écussons, la précision et L'Érudit ne lisent que les réponses nues (`reponseNue`, le journal des réponses) ; juste, elle ne retrouve rien au carnet — une erreur aidée y entre. Échange et La mue posent une autre question, nue ; Deux visages ne l'est plus : on prend celle qu'on sait.

**Conséquence** : elle paie comme toute bonne réponse — un confetti, l'expérience, Le Marathonien. Aucune route d'un autre mode n'accepte un joker (invariant 8). Une lecture neuve de `campagne_reponses` qui mesure un savoir écarte les réponses aidées.

*Fichiers : `server/src/core/campagne.ts`, `expedition.ts`, `jokers.ts`, `expedition-mesure.test.ts`*

### Une cible approchée, pas tenue
**Contexte** : la cible retenue le 17 octobre 2026 — avec une équipée de deux, le joueur moyen au bout une fois sur trois, le fort huit fois sur dix — venait d'une simulation faite avant tout code. Le calibrage sur le vrai code, avec les jokers, la remesure : le joueur sait ou ne sait pas chaque question, et joue son meilleur joker quand il ne sait pas.

**Décision** : ouverte aux règles du brief. Avec la Chouette et le Phénix, le moyen arrive au bout 26 fois sur cent, le fort 67 ; s'il garde ses jokers rares et légendaires pour le gardien, 29 et 72 — avec Janus et le Serpent, 28 et 79. La main de quatre tiendrait la cible (33 et 74 %) : un choix de produit, laissé au propriétaire, comme un quatrième Coup d'œil au départ, qui n'y change rien de mesurable.

**Conséquence** : les vraies expéditions diront le reste ; le calibrage se rejoue (`--garder` pour le joueur soigneux), et une règle changée ne vaut que pour les expéditions qui partent ensuite.

*Fichiers : `calibrage-expedition.ts`, `jokers.ts`, `docs/reference/baremes.md`*

### L'expédition en route vit en mémoire, et le tirage d'une escale ne bat plus la base
**Contexte** : le propriétaire, le 17 octobre 2026 : « n'oublie pas le côté performance pour que ça soit rapide aussi niveau requête ». Une escale se jouait en trois allers-retours vers Turso l'un après l'autre — relire l'expédition, relire ce qu'il a vu, écrire —, une réponse en deux ou trois : 29 ms chacun sur une connexion gardée, 225 sur une connexion à rouvrir. Et le gardien battait les vingt-cinq mille questions de la base pour en prendre six : 15 ms de processeur, dix fois plus au dixième de cœur de l'hébergeur.

**Décision** : l'expédition en route se garde en mémoire après chaque écriture, avec ce que le joueur a vu, lu dans le lot du départ, sous le verrou du profil, comme la série en cours ; une écriture ratée l'oublie, et une réponse écrite ailleurs dans la campagne fait relire ce qu'il a vu (`vuAilleurs`). Le tirage d'une escale lit son tas dans un ordre tiré à mesure, et s'arrête à la première question qui ne peut être battue (`tirerPourUneEscale`).

**Conséquence** : partir coûte deux allers-retours, une escale, un joker ou une mauvaise réponse un, une bonne réponse deux, comme en série ; le gardien se tire en 0,1 ms. Une écriture neuve de l'expédition, ou une porte neuve qui écrit une réponse de campagne, tient la mémoire à jour — `expedition-charge.test.ts` compte.

*Fichiers : `server/src/core/campagne.ts`, `expedition-charge.test.ts`, `expedition-tirage.test.ts`*

### Les formes : le dévoilement s'écrit au fil des mots, et une autre forme ne mesure rien
**Contexte** : l'étape 3 du brief pose quatre formes — quatre choix, vrai ou faux, six choix, dévoilement. Un dévoilement envoyé entier, même caché par la page, donnerait l'intitulé au téléphone d'avance (invariant 1), et une heure lue au téléphone dériverait (invariant 6). Une question à six choix, en vrai ou faux tiré d'une autre ou lue à mi-mot n'a plus la difficulté qu'on mesure.

**Décision** : la forme se pose au serveur, au tirage (`aSaForme`) : six choix prend deux leurres de la question, un vrai ou faux propose une de ses réponses — la bonne une fois sur deux —, un dévoilement garde l'heure de son premier mot. Le dévoilement part par sa route, une réponse HTTP qui écrit chaque mot à son heure, celle du serveur ; la réponse lit les mots dits à l'heure où elle arrive. Arrêt sur image l'arrête cinq secondes ; Deux visages ne s'y joue pas. La réponse porte sa forme (`campagne_reponses.forme`) : ni la mesure, ni le modèle du savoir, ni la précision et les écussons, ni L'Érudit ne la lisent, et un vrai ou faux tiré d'une autre, trouvé, ne retrouve rien au carnet. Arrêt sur image, joker des offres, ne s'offre qu'aux expéditions parties depuis (`Joker.depuis`, le départ en version 3) : une offre se rejoue de la graine, et un joker de plus aurait changé celles d'avant.

**Conséquence** : la page ne reçoit d'un dévoilement que son compte de mots, puis ses mots, un à un ; rouverte, la route redit d'un coup ceux déjà dits. Une forme que le thème ne sait pas prendre se pose à quatre choix. Ce qui compare une question jouée à la base la lit à sa forme — un signalement en vrai ou faux n'est pas une version d'avant.

*Fichiers : `expedition.ts`, `jokers.ts`, `server/src/core/campagne.ts`, `src/expedition.ts`, `ExpeditionApp.tsx`, `expedition-formes.test.ts`*

### Les écus se comptent du journal, et l'inconnu ne part qu'une fois dévoilé
**Contexte** : l'étape 4 du brief donne sa monnaie à l'expédition : une escale trouvée paie selon la chance qu'elle annonçait, un dévoilement d'autant plus qu'on répond tôt, et l'échoppe dépense. Un solde tenu dans une colonne aurait coûté une écriture de plus à chaque réponse, et pu s'écarter du pli ; un achat relu au prix du jour aurait changé, à chaque retouche du barème, le solde des expéditions en route. Et l'inconnu — un marchand, un piège, un légendaire de passage — n'en serait plus un si la carte, envoyée entière au téléphone, le disait.

**Décision** : les écus ne s'écrivent nulle part : le pli les compte (`ecusDeLaReponse`), de la couleur de la chance annoncée — celle de la carte, ou du Commandement —, de la forme et du thème, et, au dévoilement, du mot où la réponse est arrivée, lu de l'heure que le serveur écrit déjà avec elle (`repondue_le`, `devoileA`). Un achat est un geste (`acheter`) qui écrit avec lui le prix payé, comme à la boutique. Ce que cache l'inconnu se tire de la graine (`contenuDeLInconnu`) et ne se garde pas sur la carte : la vue ne le dit qu'une fois dévoilé — par la boussole, par la lanterne pour les pièges, ou en y entrant (invariant 1). Les écus, Quitte ou double et les talismans ne valent que pour les expéditions parties depuis (le départ en version 4) : les offres se rejouent de la graine, et celles d'avant se rejouent sans écus.

**Conséquence** : ni colonne ni écriture de plus — une réponse coûte ce qu'elle coûtait, un achat un geste. Un prix changé ne vaut que pour les achats à venir. Les écus meurent avec l'expédition, et le solde de confettis n'en sait rien. Un piège peut finir l'expédition d'un geste : le serveur la clôt alors comme une réponse, ses gains compris.

*Fichiers : `expedition.ts`, `jokers.ts`, `server/src/core/campagne.ts`, `ExpeditionApp.tsx`, `expedition-ecus.test.ts`, `expedition-echoppe.test.ts`*

### Le passeport se relit du journal : un tampon par thème pointu trouvé
**Contexte** : la refonte des sujets de la campagne porte l'onglet des thèmes à quatre-vingt-douze sujets ; le propriétaire, le 18 octobre 2026 : « Est-ce que l'on ne peut pas faire quelque chose avec tous ces thèmes ? », puis, parmi quatre propositions, « Idée 1 2 stp ». Un passeport tenu dans une table à part aurait coûté une écriture de plus à chaque réponse, et pu s'écarter du journal.

**Décision** : la question tirée du tas d'un thème pointu le garde (`QuestionDeSerie.sujet`), et sa réponse l'écrit avec elle (`campagne_reponses.sujet`) — ni celle d'un Commandement, ni celle du tirage de secours dans toute la base, ni celle que La boucle repose. Le passeport est la liste des thèmes trouvés (`lectureDuPasseport`), lue dans le lot qui lit déjà l'expédition, la page ou le départ, puis tenue en mémoire avec l'expédition ; la vue signale sur la carte ce qui manque (`aTamponner`). Le Globe-trotter, une piste de la campagne, les compte dans le lot des paliers (`statsDe`) : bronze à dix, argent à quarante, or au passeport complet.

**Conséquence** : pas un aller-retour de plus. Un tampon ne donne aucun avantage de jeu (invariant 8) ; le Globe-trotter paie ses paliers comme les autres pistes — un barème de plus, dit (`docs/reference/baremes.md`). Un sujet ajouté à l'onglet arrive de lui-même sur les cartes et au passeport ; l'or reste à quatre-vingt-douze.

*Fichiers : `expedition.ts`, `shared/hautsfaits.ts`, `server/src/core/campagne.ts`, `ExpeditionApp.tsx`, `expedition-passeport.test.ts`*

### La saison d'une fête : sa fête sur les cartes, son légendaire à l'acte 3
**Contexte** : la Citrouille, le Sapin et le Bouquet final ne se gagnaient qu'au quiz du jour ou en soirée, à leur saison ; leurs jokers, eux, agissaient toute l'année. La seconde idée retenue le 18 octobre 2026 — Halloween à une semaine.

**Décision** : une expédition partie à la saison d'une fête voit sa fête tenir la moitié de ses thèmes pointus (`PART_DE_LA_FETE`), et son légendaire garder l'acte 3 s'il ne l'a pas — ni s'il est l'invité du jour (`gardiensDe`, `deSaison`). La voie de l'expédition s'ouvre aux légendaires de saison (`avecLExpedition`) : ils ne gardent qu'alors, elle ne sert donc qu'à leur saison. La saison se lit au jour de Paris du départ (`calendrierDesExpeditions`), et le départ la garde (`DepartDExpedition.saison`). Hors saison, le générateur ne tire rien de plus.

**Conséquence** : partie à temps, l'expédition se finit quand on veut. Le banc et le smoke ferment le calendrier des expéditions comme celui des soirées : sans quoi chaque test d'expédition aurait sa Citrouille à l'acte 3 une semaine par an. Ce qu'une voie neuve change aux Divins se vérifie dans `core/divins.ts`, et ne s'écrit nulle part ailleurs (invariant 21).

*Fichiers : `expedition.ts`, `shared/legendaires.ts`, `shared/album.ts`, `server/src/core/saisons.ts`, `server/src/core/campagne.ts`, `expedition-saison.test.ts`*

### La carte n'éclaire que l'escale où l'on est, et propose celles de devant
**Contexte** : la carte d'un acte dessinait le tracé le plus sûr jusqu'au campement — une dizaine d'escales et leurs liens dorés, l'escale où l'on était perdue parmi elles —, et chaque escale portait son nom et sa chance. Le propriétaire, le 18 octobre 2026 : « il faudrait uniquement illuminer la node sur laquelle on est et pas tout le chemin. Une fois vaincu ça nous proposerait uniquement les nodes de devant que l'on peut atteindre », et « le système de carte un peu fouillon et pas trop compréhensible. C'est pas très pratique non plus ».

**Décision** : seule l'escale où l'on est s'éclaire — le départ, au début. Les escales permises (`VueDeLExpedition.permises` : la suite de la sienne, ou ce qu'un joker de route ouvre) sont proposées, entourées, leur nom dessous et leur chance au-dessus ; le reste de la carte attend en retrait, plus petit, son emblème sans un mot, et dit dans le panneau ce qu'il cache quand on le touche. On touche une proposée — son trait se dore —, puis « Y aller » ; seule, elle l'est d'office (le gardien, au campement). Le tracé le plus sûr se compte encore, sans se dessiner : le panneau nomme la plus sûre des proposées, et son nom, touché, la choisit — deux proposées portent souvent le même. La légende passe dans une feuille, « La carte », qui dit aussi comment la lire ; le panneau dit l'escale touchée, sans les chances d'un tracé.

**Conséquence** : rien ne change au serveur ni au pli — ils ne vérifiaient déjà que le pas suivant. Un pas coûte deux touchers au lieu d'un : on choisit ce qu'on fait, au lieu de suivre ce qui s'allume. La chance d'arriver au gardien et le butin d'un tracé ne se lisent plus sur la carte ; le calibrage suit toujours le plus sûr, que le panneau conseille pas à pas.

*Fichiers : `ExpeditionApp.tsx`, `client/src/styles.css`, `rendu-expedition.ts`, `expedition-carte-ecran.test.ts`*

### L'acte en petit en haut, les escales et les jokers en vraies cartes en bas
**Contexte** : le même jour, la carte ne s'allumait plus que là où l'on était, mais ses escales restaient des ronds posés sur une carte qui défilait, que le panneau collé en bas couvrait à moitié ; la main, une ligne de noms dans le panneau, et sous une question des tuiles. Le propriétaire : « Je n'aime pas le design de comment sont matérialisé les cartes, ça serait possible que ce soit de vrais cartes en bas ? […] Pareil ma main c'est pas ouf ». Entre deux maquettes, il a choisi « la carte en haut, en petit et épurée, pour voir où tu es », les choix en vraies cartes en bas ; et les jokers en vraies cartes, au cadre de leur rareté, qui se lèvent quand on les touche.

**Décision** : l'écran de la carte tient en un écran. En haut, l'acte entier en petit, sans un mot — l'escale où l'on est, qui brille, les proposées entourées, la touchée en or —, ses rangées en pour cent de la hauteur qu'il lui reste ; touché, il s'ouvre en grand dans une feuille, où chaque escale dit ce qu'elle cache, avec la légende et « Abandonner l'expédition ». En bas, les escales proposées en cartes — sorte, emblème, nom, chance, ce qu'elles rapportent —, la plus sûre à son ruban ; une carte touchée se lève, puis « Y aller ». Les jokers sont des cartes au cadre de leur rareté, de la gemme de l'album (`gemmes.ts`) : posées au bas de l'écran sous une question, leur haut seul en vue, et en petit en tête du panneau sur la carte ; touchée, une carte se lève en grand, dit ce qu'elle fait, puis « Jouer » ou pourquoi pas. La pioche, au bout de la main, ouvre le paquet, la défausse, les posés et les talismans ; les posés se montrent aussi dans la barre du haut.

**Conséquence** : la page ne défile plus jusqu'à l'escale où l'on est — seule la carte en grand défile, dans sa feuille. Le panneau a un budget : ce qui le grandit rapetisse l'acte en petit, au moins 170 pixels ; posée au bas du panneau, la main en prenait 90, et elle vit en tête. La chance et les gains d'une escale se lisent sur sa carte, sa marche et à qui est la chance dans sa description. Une rareté n'a qu'une couleur dans toute l'application, et le maudit prend le pourpre de l'épique. Rien ne change au serveur ni au pli.

*Fichiers : `ExpeditionApp.tsx`, `client/src/styles.css`, `client/src/gemmes.ts`, `rendu-expedition.ts`, `expedition-carte-ecran.test.ts`*

### Un trophée que le serveur tait là où il ne se gagne pas
**Contexte** : le codex promettait le trophée L'Explorateur, une piste au niveau d'explorateur. Ce niveau ne se voit qu'en préproduction, où les rencontres s'ouvrent ; la production ne le montre nulle part, et le propriétaire ne veut pas l'ouvrir avant une semaine de jeu (le 19 octobre 2026). Or l'album bâtit ses pistes d'un catalogue fixe, et le même code sert les deux environnements : un drapeau du code, comme `voiesMontrees`, l'aurait caché en préproduction aussi.

**Décision** : le serveur décide, d'une seule source — `rencontresOuvertes`, calculée au démarrage. Là où les rencontres sont fermées, `statsDe` ne lit pas la renommée et le niveau vaut 0 (aucun palier ne tombe), et `hautsFaitsVus` ne cite pas le trophée ; l'album ne bâtit la case d'un trophée réservé (`montreParLeServeur`) que si le serveur la cite.

**Conséquence** : la collection d'un joueur de la production ne compte pas trois trophées d'un niveau qu'il ne voit pas, et la préproduction le montre et le décerne. La renommée, elle, s'écrit partout : le jour où les rencontres s'ouvriront, chacun aura ses paliers à sa partie suivante. Un trophée réservé de plus prend le même champ et passe par le même drapeau du serveur.

*Fichiers : `shared/hautsfaits.ts`, `shared/trophees.ts`, `server/src/core/campagne.ts`, `server/src/auth/profiles.ts`, `server/src/server.ts`, `expedition-codex.test.ts`, `server/test/trophees.test.ts`*

### L'Ascension du codex : des crans qu'on choisit, ouverts par les victoires
**Contexte** : au codex entier, le joueur fort allait au bout neuf fois sur dix, et plus rien ne restait à gagner pour qui gagne. Deux Ascensions étaient sur la table. Celle du brief de la V1 : un quatrième gardien, une seule vie, deux légendaires au bout, aucun ratée. Celle de la proposition du codex : des niveaux de difficulté après une première victoire. Le propriétaire a validé les recommandations du codex (« Go tout faire avec tes recommandations »), et veut attendre une semaine de jeu avant de durcir l'expédition de tous.

**Décision** : cinq crans, chacun ajouté à ceux d'en dessous — les adversaires ont 6 points de plus, ils frappent 3 de plus, le campement et la source rendent moitié moins de courage, 2 d'énergie à chaque question au lieu de 3, les gardiens moitié plus de points. La première expédition menée au bout ouvre le cran 1, une victoire à son plus haut cran le suivant ; les crans ouverts se relisent des bilans, comme la renommée, et les victoires d'avant comptent. On le choisit au départ parmi les siens, aucun d'office : l'Ascension ne durcit que qui la demande. Le départ le fige. Le serveur le borne à ceux qu'il a ouverts, sans refuser un départ. Ce qu'un cran change se dit d'une seule règle, que le pli applique et que la page annonce. L'Ascension du brief reste à trancher à côté.

**Conséquence** : mesuré au codex entier, le fort va au bout 93 fois sur cent sans cran, puis 88, 80, 75, 65 et 43 ; le moyen 56, puis 39, 23, 15, 7 et 0. Aux premiers chiffres, trois crans sur cinq ne retiraient presque rien au fort ; partir avec 30 de courage, rien du tout — le repos le remontait —, et ce cran est devenu une énergie de moins. Elle n'ouvre aucune carte et ne rapporte rien de plus que le cran suivant ; un cran de plus s'écrit dans `ASCENSION` et dans sa règle, et se mesure avant de se régler.

*Fichiers : `codex.ts`, `expedition.ts`, `server/src/core/campagne.ts`, `src/expedition.ts`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `calibrage-rencontres.ts`, `codex.test.ts`, `expedition-codex.test.ts`*

### Le jeu complet : une version du départ, et ce que chaque carte ajoute au verdict dit une seule fois
**Contexte** : le prototype n'avait que deux cartes par famille ; le propriétaire, le 19 octobre 2026 : « Il n'y a vraiment pas beaucoup de rare / épique dans le jeu comme carte, cela donne pas beaucoup de diversité. Tu pourrais pas donner un jeu complet ? », puis « on joue toute les cartes à tous les tours car ça coûte pas beaucoup d'énergie et du coup y'a aucune réflexion ». Quarante-deux cartes de plus touchent au pli de toutes parts — des écus et du courage sur une bonne réponse, une attaque de plus, un pari rendu, une riposte, ce qu'une bonne réponse laisse à la question suivante, des formes qui paient autrement —, et la carte levée doit promettre ce que le serveur fera. Les expéditions parties se rejouent de leur journal à chaque lecture : une carte de plus dans les offres changerait les leurs.

**Décision** : une version du départ, la 8. Chaque carte neuve porte `depuis` : les offres d'avant le codex ne la tirent pas, `refusDeLaCarte` la refuse à un départ d'avant elle, et l'énergie de chaque acte (2, puis 3) ne vaut que pour les départs du jeu complet. Ce que les cartes ajoutent au verdict se dit d'une seule fonction par effet — `siJuste`, `frappeEnPlus`, `pariPerdu`, `riposte`, `suiteDUneBonneReponse`, `enPlusDesPouvoirs`, `enPlusApresLaForme`, et `multiplicateurDeLaForme` qui reçoit les cartes —, que le pli et `apercuDuTour` appellent tous deux ; les cartes qui visent la question dès la préparation se rangent sur elle (`viseLaQuestion`), comme celles de pendant la question. Une rareté épique entre la rare et la légendaire, au pourpre de l'album ; la maudite, qui l'empruntait, prend un rouge à elle.

**Conséquence** : un test lève puis joue chacune des quarante-deux cartes, et compare la promesse de la page au pli. Une carte de plus s'écrit dans ces fonctions, jamais dans le pli seul ; une carte de plus au catalogue des offres monte la version. Le serveur ne lit que les versions qu'il connaît : la 8 oubliée dans `lireDepartDExpedition`, chaque départ du jeu complet se lisait illisible — un test des routes l'a trouvé. Une carte se mesure seule contre rien, ses offres isolées, avant d'entrer dans l'échelle : parmi soixante-cinq, une carte passait trop rarement pour qu'on lise ce qu'elle vaut. Mesurées ainsi, Représailles menait le joueur moyen au bout neuf fois sur dix, et la plupart des cartes à deux d'énergie ne valaient pas, à l'acte 1, Concentration et Prudence ensemble : retouchées avant la fusion, une version neuve n'ayant encore joué aucune expédition.

*Fichiers : `rencontres.ts`, `expedition.ts`, `codex.ts`, `server/src/core/campagne.ts`, `RencontresDExpedition.tsx`, `ExpeditionApp.tsx`, `client/src/gemmes.ts`, `server/scripts/anime/cartes.ts`, `calibrage-rencontres.ts`, `expedition-jeu-complet.test.ts`*

### Les cartes améliorées : une clé « + », et une seule façon de reconnaître une carte
**Contexte** : le propriétaire, le 19 octobre 2026 : « Est-ce que l'on pourrait pas aussi avoir un système d'amélioration des cartes ? ». Une carte améliorée vit dans tous les tas — le paquet, la main, la pioche, la défausse, les épuisées, les jouées, celles posées pour la rencontre —, et le pli, les refus, la carte levée et le serveur — la colonne `joker`, Double chance, ce qui vise la question — reconnaissaient chaque carte à sa clé, tas par tas. Rien n'est encore en production : le propriétaire teste seul la préproduction (« Ne prend pas en compte les joueurs »).

**Décision** : un exemplaire amélioré porte la clé de sa carte suivie de « + » (`concentration+`) : une carte à part entière — son nom, « Concentration+ », ses chiffres, son coût —, bâtie de sa carte et de son amélioration (`AMELIORATIONS`), absente du codex et des offres de base. Une règle reconnaît une carte par `baseDe` ou `parmi`, et lit ses chiffres améliorés sur la carte (`amelioree`) ; un test relit le code pour qu'aucune clé qui s'améliore n'y soit plus cherchée seule. Les améliorations viennent avec la version 8, sans en ouvrir une autre : le jeu complet ne se joue encore qu'en préproduction, par lui seul. Une offre les tire sur son propre fil (`graine:amelioree:rang`) : les cartes offertes restent celles qu'elle tirait. Le campement propose trois choix exclusifs — le repos, une carte retirée, une carte améliorée —, l'échoppe un article de plus, et une seule règle dit pourquoi une carte ne s'améliore pas (`refusDeLAmelioration`), que le pli, le serveur et la page lisent.

**Conséquence** : le geste du journal ne change pas de forme — `jouer` porte la clé « + » —, et une carte améliorée se joue partout où sa carte se joue. Un test lève puis joue chacune des soixante et une, compare ce qu'elle annonce à ce que le pli fait, et vérifie qu'aucune ne fait moins que sa carte. Mesurées, six cents expéditions par case, elles rendent l'expédition plus facile : le joueur moyen va au bout 53 fois sur cent au niveau 1 et 89 au niveau 3, contre 47 et 66 au jeu complet d'avant elles ; le fort reste entre 95 et 99. Rien n'en est durci : la décision attend une semaine de jeu, comme celle du codex. Une carte de plus qui s'améliore prend son entrée dans `AMELIORATIONS` ; une amélioration retouchée une fois les rencontres ouvertes garderait ses chiffres d'avant, comme les cartes retouchées par le codex.

*Fichiers : `rencontres.ts`, `expedition.ts`, `server/src/core/campagne.ts`, `RencontresDExpedition.tsx`, `ExpeditionApp.tsx`, `calibrage-rencontres.ts`, `expedition-ameliorations.test.ts`, `expedition-journal.ts`*

### Le plan fondu dans l'écran : ses escales se touchent sur place, plus de feuille
**Contexte** : l'écran d'un acte montrait le plan en petit, un dessin sans un mot, et ses escales permises en cartes ; touché, le plan s'ouvrait en grand dans une feuille, la seule où une escale disait ce qu'elle cachait — un mélange, ses catégories. Le propriétaire, le 19 octobre 2026 : « est-ce que l'on pourrait pas avoir une fusion entre carte et l'interface, car là le zoom est séparé », et « lorsque l'on clique sur une des escales que l'on veut aller sans le mode carte, on ne peut pas voir le mélange ».

**Décision** : le plan reste en petit, tout l'acte d'un coup d'œil, et ses escales deviennent des boutons : touchée, une escale permise se choisit comme sa carte, une autre s'entoure de gris, et la ligne sous les cartes dit ce que cache la dernière touchée, sur le plan ou en carte — sans sa chance ni ses écus, que sa carte montre. Un mélange montre les emblèmes de ses catégories sur sa carte, et la ligne les nomme. La feuille du plan disparaît : sa légende rejoint le « ? », « Abandonner l'expédition » reste au départ. Le plan en grand, qui défilait, ne revient pas en place : l'écran tient en un écran, et le plan en petit, qui grandit avec la hauteur de l'écran, suffit à voir où l'on va.

**Conséquence** : une rangée d'escales fait une vingtaine de pixels en 360 × 640 : leur cible déborde de côté, où les voisines sont à quatre-vingts pixels. La ligne de l'escale touchée garde deux lignes, trois au plus, pour que le plan ne saute pas d'un toucher à l'autre. Les jokers de la production partagent l'écran : leur plan se touche de même.

*Fichiers : `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `client/src/styles.css`, `expedition-carte-ecran.test.ts`, `rendu-rencontres.ts`, `rendu-expedition.ts`*

### Les rencontres, le jeu : le départ ne les demande plus, et le drapeau reste
**Contexte** : les rencontres étaient un prototype de la préproduction, que le départ proposait d'un interrupteur, « prototype » à côté, retenu sur le téléphone — coupées, l'expédition partait aux jokers. Le propriétaire, le 19 octobre 2026 : « je pense que l'on part sur ça donc ne plus demander ça, c'est vraiment le jeu maintenant ». Rien n'est encore déployé en production, où il teste seul.

**Décision** : le départ ne demande plus rien — l'interrupteur, sa pastille et le choix retenu (`quizz.expedition.rencontres`) s'en vont, et un « non » d'avant ne coupe plus rien ; ne reste que la catégorie fétiche, une fois son niveau atteint. Leur drapeau (`RENCONTRES_EN_PRODUCTION`) passe à `true` : elles partent en production aussi. Il reste, plutôt que d'être retiré avec ses chemins : repassé à `false`, la production repartirait aux jokers d'une ligne — un filet tant qu'elles n'y ont pas été jouées. Le serveur les calcule une fois (`rencontresOuvertes`) et les donne à ses routes comme à L'Explorateur ; une option du serveur les ferme (`rencontres: false`), pour le test de ce filet et pour photographier les jokers.

**Conséquence** : les jokers ne partent plus que d'un serveur aux rencontres fermées : leur rendu (`rendu-expedition.ts`) démarre le sien ainsi, et une expédition aux jokers déjà partie finit à ses règles. Le code des jokers reste — il rejoue les expéditions d'avant (invariant 14). La préparation coûte encore un aller-retour par carte jouée, en production comme ailleurs : la regrouper avec le pari, en un seul geste, reste à faire avant d'y inviter du monde.

*Fichiers : `rencontres.ts`, `server/src/server.ts`, `server/src/api.ts`, `src/expedition.ts`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `rendu-expedition.ts`, `expedition-rencontres-routes.test.ts`, `expedition-codex.test.ts`*

### Un style choisi au départ, et l'échelle qui ouvre la variété d'abord
**Contexte** : « Pour les cartes il faut vraiment plus de gameplay différents. Quitte à rajouter des communes aussi. Là aujourd'hui j'ai l'impression de piocher tout le temps la même chose et de pas avoir à choisir de style de jeu » (le propriétaire, le 19 octobre 2026). Au niveau 1, les offres tiraient parmi huit cartes, presque toutes neutres ; les familles n'arrivaient qu'aux niveaux 5 à 10 ; le paquet de départ, huit cartes de base sur dix, était le même pour tous ; et seul le poids des familles dans les offres laissait deviner, après coup, quelle façon de gagner on jouait.

**Décision** : un style se choisit au départ — une famille parmi celles que son niveau ouvre, retenue sur le téléphone. Ses deux cartes prennent la place de deux cartes de base de même nature — une attaque d'une Concentration, une protection d'une Prudence —, et chaque offre en propose une, une que le paquet n'a pas encore s'il en reste ; les deux autres viennent de partout, au même poids : le poids des familles du paquet s'efface avec le style. L'échelle ouvre la variété d'abord : trois styles entiers à leurs communes au niveau 1, un de plus avec sa règle à chacun des trois suivants ; la catégorie fétiche va avec l'Érudit, dès le niveau 1. Lancée et Échauffement partent avec l'Élan : leurs exploits ouvrent Génie et Inarrêtable. Le style est un champ neuf du départ, sans version : un départ d'avant lui se rejoue tel qu'il s'est joué, ses offres tirant leur hasard dans le même ordre.

**Conséquence** : mesuré (`calibrage-rencontres.ts --styles`), le style ne pèse rien sur qui choisit ses cartes — à dix points près du départ sans style —, mais suivi à la lettre, il sépare les familles : au niveau 10, le joueur moyen va au bout 94 fois sur cent avec le Rempart, 35 avec le Flambeur, 80 sans style. Les cartes qui ne font qu'attaquer valent moins que les boucliers ; les règles le disent (« un paquet qui ne fait qu'attaquer tombe vite »), et les aiguiser — une retouche de leurs chiffres, sous une version neuve du départ — attend la semaine de jeu. Le paquet d'un style se relit à chaque pli : changer ses cartes de départ changerait celui d'une expédition en route, et monte donc la version.

*Fichiers : `rencontres.ts`, `codex.ts`, `expedition.ts`, `server/src/core/campagne.ts`, `src/expedition.ts`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `calibrage-rencontres.ts`, `expedition-styles.test.ts`*

### Les huit familles : le doute et le courage qu'on paie, chacun d'une seule règle
**Contexte** : « Ton style » donnait six styles, qui gagnaient tous de la même façon — frapper plus fort sur une bonne réponse, ou se protéger d'une mauvaise. Le propriétaire, le même 19 octobre 2026 : « Pour les cartes il faut vraiment plus de gameplay différents. Quitte à rajouter des communes aussi. » Deux mécaniques neuves touchent au verdict : un dégât qui ne dépend pas de la réponse, et un prix payé en courage — et la carte levée doit promettre ce que le serveur fera.

**Décision** : deux familles de plus, le Sophiste et le Téméraire, huit cartes chacune, sous une version neuve du départ, la 9 (`VERSION_DES_HUIT_FAMILLES`, `depuis`). Le doute est un état de la rencontre (`RencontreEnCours.doute`) : les cartes le sèment par leurs chiffres (`chiffresApresLaCarte`) ; le verdict le prend aux points de l'adversaire avant de juger la réponse (`rongeDuDoute`), puis le fait retomber — sauf sous Paranoïa — ou en sème pour la question suivante (`douteApresLaQuestion`, `douteDUneErreur`) ; le pli et `apercuDuTour` lisent les mêmes fonctions, et le coup porte le doute à part des points brisés (`CoupDeRencontre.doute`). Tombé de son doute, l'adversaire n'attaque pas. Le courage qu'une carte coûte se dit d'une seule fonction (`courageDeLaCarte`) : le pli le prend à la carte jouée, `refusDeLaCarte` refuse celle qui l'achèverait, la carte levée le dit ; ce qui frappe de ce qui manque lit le courage dans le contexte des chiffres (`ContexteDesChiffres.courage`). Les deux styles entrent dans l'échelle aux niveaux 5 et 6.

**Conséquence** : un dégât sûr vaut bien plus qu'un « +N si juste ». Aux premiers chiffres, le doute baissait de 1 par question et s'additionnait : mesurée seule, Insinuation menait le joueur moyen au bout neuf fois sur dix contre une sur deux. Il ne dure plus que sous Paranoïa, et ses chiffres partent du plus bas — 2, 1 par erreur, 1 par question —, pour six à huit points de plus par carte. Suivi à la lettre, le Téméraire est le style le plus risqué ; par qui choisit ses cartes, à dix points du départ sans style, comme les autres — parti avec deux cartes qui se paient, il laissait le joueur faible treize points derrière. L'en-tête de la révélation relisait les points de la vue d'avant moins les seuls points brisés, et gardait ce que le doute avait pris : une seule fonction relit désormais ce que la réponse a laissé (`adversaireALaRevelation`), et un test la rend. Les seize cartes se sont peintes au modèle Nano Banana 2, deux fois moins cher : 0,55 $.

*Fichiers : `rencontres.ts`, `expedition.ts`, `codex.ts`, `server/src/core/campagne.ts`, `RencontresDExpedition.tsx`, `ExpeditionApp.tsx`, `client/src/components/Onglets.tsx`, `server/scripts/anime/cartes.ts`, `server/scripts/anime/gemini.ts`, `calibrage-rencontres.ts`, `rendu-rencontres.ts`, `expedition-huit-familles.test.ts`*

### Les cartes jouées sur place : la page applique la règle du pli, le serveur la rejoue en lot
**Contexte** : la phase d'optimisation de l'Expédition (le 19 octobre 2026 : « On peut peut être partir sur une phase d'optimisation des performances alors sur ce mode de jeu. Que ce soit chargement des images / requêtes etc ? »). Mesurée par une expédition jouée de bout en bout par l'API, chaque question coûtait 4,5 requêtes : chaque carte de préparation partait seule, et attendait le réseau du téléphone — 165 ms en 4G — puis une écriture de Turso. Les réponses pesaient 1,3 Ko compressées et le serveur y passait 7 à 10 ms : c'étaient les allers-retours qui coûtaient, pas leur poids.

**Décision** : une carte dont tout l'effet se lit de la vue — ni tirage, ni question reposée, ni courage rendu (`seJoueSurPlace`) — se joue dans la page, par les règles mêmes du pli (`jouerSurPlace`, `vueApresLaCarte` : ses chiffres, son courage, les refus de la main et des mises, l'annonce, l'aperçu), et part avec le geste suivant (`GesteAvecSesCartes.avant`). Le serveur la rejoue, une carte après l'autre, sur l'état que laisse la précédente, et écrit toutes les lignes du journal d'un lot, ou aucune. La vue en préparation porte ce que les règles des cartes lisent de la question qui attend (`questionDuTour`) — jamais son texte ni sa réponse. Écartés : laisser le serveur deviner la suite (un geste spéculatif rejoué au retour), qui aurait écrit au journal ce que le joueur n'avait pas encore choisi ; et envoyer tout le tour d'un coup à « Voir la question », qui aurait obligé la page à recopier aussi les cartes qui tirent.

**Conséquence** : 2,6 requêtes par question au lieu de 4,5 — « voir » et la réponse restent : la question ne part qu'une fois vue (invariant 1). Le journal ne change pas de format, aucune version du départ ne monte, et une expédition se rejoue comme avant. Mais la page applique une règle du serveur : une carte neuve qui touche la vue autrement que par ses chiffres doit l'y suivre, et `expedition-sur-place.test.ts` le garde — chaque carte jouée sur place, puis des expéditions entières au hasard, contre la vue que le pli rend ; il a trouvé L'écholocation, qui ôtait la chance de l'annonce sans le dire au calcul de la page. Les petites peintures du paquet se demandent d'avance, la grande d'une carte levée tout de suite, sur la petite.

*Fichiers : `expedition.ts`, `server/src/core/campagne.ts`, `src/expedition.ts`, `client/src/api.ts`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `expedition-sur-place.test.ts`*

### La réponse à composer : des tuiles, et le serveur seul sait l'ordre
**Contexte** : l'étape 3 de « La question au centre » (le 19 octobre 2026), après un testeur : « des lettres présentes dans la réponse […] comme un pendu ». Une question sans choix doit pourtant se répondre au téléphone, sans clavier — il pousserait les boutons hors de l'écran —, et sa réponse ne doit jamais partir avant le verdict (invariant 1). Le propriétaire : « Jusqu'à deux mots, 12 lettres ».

**Décision** : une forme de plus, `lettres`, sous une version neuve du départ, la 11 (`VERSION_DES_COUPS_DE_POUCE`) : une escale sur cinq dès l'étage 2 (`POIDS_DES_FORMES_A_COMPOSER` — le même tirage que la version 10, seule la forme change). Ne se compose qu'une bonne réponse de deux mots au plus et de quatre à douze lettres, A à Z après ses accents, dont l'intitulé ne parle pas de ses choix (`seCompose`, `shared/lettres.ts`) ; le trait d'union, l'apostrophe et l'article de tête se posent d'office. Ses tuiles — ses lettres et trois de trop qu'elle n'a pas, jamais dans l'ordre de la réponse — se tirent au tirage de la question et se gardent avec elle (`QuestionDeSerie.tuiles`, `enTrop`) ; la vue n'envoie que les cases et les tuiles qui restent (`questionAComposer`), la page envoie ses lettres dans l'ordre de ses cases, et le serveur compare. Les cartes qui effacent y retirent les lettres de trop, au hasard de la graine et du rang (`effaceesDuTour`, `forme`) ; L'initiale et La lettre posent la leur (`casesPosees`). La réponse écrit sa composition (`campagne_reponses.composee`), et son `choix` vaut la bonne réponse si elle est juste, −1 sinon : les lectures qui comptent les réponses données la comptent sans rien en savoir. Écartés : un clavier ; un seul mot de dix lettres (un quart de la base au lieu de six sur dix) ; des tuiles tirées de la graine à chaque lecture, qui auraient lié leur ordre au code du jour.

**Conséquence** : la forme est plus dure — un sur dix de hasard au lieu d'un sur quatre (`chanceSelonLaForme`) — et rapporte deux crans, comme six choix : mesurées, les deux se compensent, et le joueur moyen va au bout comme en version 10. Une réponse composée ne mesure rien (`campagne_reponses.forme`), une aidée non plus (`campagne_reponses.joker`). Les trois coups de pouce lisent la bonne réponse : le serveur seul les calcule (`ceQueDitLInitiale`, `ceQueDitLaLettre`, `ceQueDitLeRepere`), et la vue les envoie en phrases (`pouces`). Le repère sans époque à dire efface, comme le Sphinx : ne dire que le domaine de la question, que l'escale dit déjà, le laissait mort six fois sur dix dans la main, et mesuré seul, il faisait perdre des points (`calibrage-rencontres.ts --cartes`). Une expédition de la version 10 finit à ses règles : ses cartes, gardées, n'ont aucune escale à composer, son codex figé aucune des trois cartes.

*Fichiers : `shared/lettres.ts`, `rencontres.ts`, `expedition.ts`, `codex.ts`, `server/src/core/campagne.ts`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `calibrage-rencontres.ts`, `expedition-coups-de-pouce.test.ts`*

### Les curiosités : tirées sur leur propre fil, et un rébus qui n'est pas une question de la base
**Contexte** : l'étape 4 de « La question au centre » (le 19 octobre 2026), après le même testeur : « des trucs bonus sur le chemin qui te filent des récompenses cool » — l'origine d'un plat, « 4 images 1 mot ». Le propriétaire : le rébus à composer, cent plats écrits pour elle, une récompense au choix, une par acte. Une escale de plus au tirage des sortes (`POIDS_DES_ESCALES_DES_RENCONTRES`) aurait déplacé toutes les escales d'après sur chaque plan ; et un rébus n'a ni leurres, ni catégorie, ni difficulté mesurée : la base de la campagne n'en voudrait pas — `verifier` le refuserait, le carnet le reposerait, la mesure le lirait comme une question de culture.

**Décision** : une version neuve du départ, la 12 (`VERSION_DES_CURIOSITES`). Le plan se fait comme en version 11, puis une de ses escales à question des étages 2 à 6 devient une curiosité, tirée sur son propre fil (`graine:curiosite:acte`, `poserLaCuriosite`) : aucune autre escale ne bouge. Le plat est une question de la base, prise parmi ceux qu'une liste tenue à la main retient (`curiosites/plats.json` : ce que les « D'où vient… ? » de la cuisine ne disent pas d'eux-mêmes — un fromage, une sauce, une marque, l'origine d'un nom — se décide à l'œil). Le rébus vit à part (`curiosites/rebus.json`, `core/curiosites.ts`) : sa question se fabrique au tirage, à composer, et sa réponse s'écrit au journal sous `rebus:<id>` avec la forme `lettres` — l'expérience et les confettis la comptent comme une autre, la mesure l'écarte par sa forme, le carnet par son identifiant, en SQL (`suivisDe`), et le signalement la refuse. La récompense est une offre à part (`offre.curiosite`) : des rares de son codex (`RARETES_D_UNE_CURIOSITE`), la fiole et le talisman à leur règle, une seule place à prendre, du hasard de la graine et du rang de l'offre ; ni L'horizon, ni les écus d'un coffre laissé.

**Conséquence** : mesurée (`calibrage-rencontres.ts --version 12`), la curiosité fait gagner au joueur moyen quatre à six points d'aller au bout aux niveaux 1, 3 et 10 — un adversaire de moins sur les chemins qui passent par elle, une rare de plus en main —, et ne change presque rien au fort : le cadeau voulu. Un identifiant de `campagne_reponses` n'est plus toujours une question de la base : une lecture neuve qui joint la base, ou reprend une réponse pour la reposer, écarte `rebus:` (`PREFIXE_DU_REBUS`). Les rébus se relisent par un test, un à un — des emojis d'avant Unicode 13, sans drapeau, ni liant, ni couleur de peau, une réponse qui se compose —, et un rébus qui ne se pose pas est écarté au chargement (`refusDuRebus`). La liste des plats ne grandit pas d'elle-même : un plat neuf de la base n'est une curiosité qu'ajouté à la main.

*Fichiers : `curiosites.ts`, `rencontres.ts`, `expedition.ts`, `core/curiosites.ts`, `server/src/core/campagne.ts`, `curiosites/plats.json`, `curiosites/rebus.json`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `client/src/components/SerieCorrigee.tsx`, `calibrage-rencontres.ts`, `expedition-curiosites.test.ts`*

### La frise : des questions datées de la base, récrites en une ligne, et l'ordre du temps au serveur
**Contexte** : l'étape 5 de « La question au centre » (le 20 octobre 2026), après le même testeur : « des événements à remettre dans l'ordre ». Le propriétaire, la nuit même : « je te laisse continuer les étapes et appliquer tes recommandations » — les choix qui suivent sont des recommandations, appliquées en son absence (le brief, `retours/2026-10-20/la-frise.md`). Une frise demande des événements sûrs de leur année : six cents écrits de mémoire, dates comprises, auraient demandé une relecture de chaque date ; et l'ordre du temps ne doit pas partir avant le verdict (invariant 1).

**Décision** : une forme de plus, `frise`, sous une version neuve du départ, la 13 (`VERSION_DE_LA_FRISE`) : une escale sur dix dès l'étage 2, prise aux quatre choix (`POIDS_DES_FORMES_A_LA_FRISE` — le même tirage que la version 11, seule la forme change). Ses événements sont des questions de la base datées à l'année près, récrites chacune en une ligne qui ne dit jamais quand (`server/content/frises/evenements.json`, `refusDuLibelle`) : l'année vient de la question, déjà relue par la chaîne de la base, et seule la ligne se relit. Le serveur tire quatre événements du thème de l'escale, à l'écart de sa marche (`ECART_DE_LA_FRISE`, `choisirLaFrise`), jamais rangés dans une frise d'abord, et un ordre où les montrer qui n'est jamais le bon (`ordreMontre`) ; il les garde avec la question (`QuestionDeSerie.frise`). La vue n'envoie que les lignes, dans cet ordre, et l'année de celles qu'une carte a datées (`friseMontree`) ; la page renvoie les cartes dans l'ordre où elle les a posées, et le serveur seul juge, en entier. La réponse s'écrit sous `frise:` suivi des identifiants de ses questions, dans l'ordre du temps — ce qu'il a déjà rangé s'y relit (`evenementsVus`) —, avec la forme `frise` et l'ordre donné en rangs dans le temps (`composee`). Les cartes qui effacent datent (`effaceesDuTour`, deux au plus) ; celles qui n'ont pas de sens sans choix ni lettres s'y refusent (`refusDeLaCarte`). Écartés : une escale bonus (trois par acte avec les curiosités, rien de neuf au combat) ; des événements écrits de mémoire ; un ordre montré tiré de la graine à chaque lecture, qui aurait lié la frise au code du jour.

**Conséquence** : la forme est plus dure — un sur vingt-quatre de hasard — et rapporte deux crans : mesurée (`calibrage-rencontres.ts --version 13`), elle ne déplace rien que le bruit de trois cents expéditions. Comme le rébus, une frise n'est pas une question de la base : la mesure l'écarte par sa forme, le carnet par son préfixe, en SQL, le signalement la refuse, et une lecture neuve de `campagne_reponses` qui joint la base écarte `frise:` (`PREFIXE_DE_LA_FRISE`). Une question retirée de la base emporte son événement ; une correction de fond, qui lui tire un identifiant neuf, le laisse à récrire. Une expédition de la version 12 finit à ses règles : ses plans, gardés, n'ont aucune frise. Le détail — un tableau reconnu d'un détail — attend ses images : le conteneur de travail ne joint pas `upload.wikimedia.org`.

*Fichiers : `shared/frise.ts`, `rencontres.ts`, `expedition.ts`, `shared/campagne.ts`, `server/src/core/frises.ts`, `server/src/core/campagne.ts`, `server/content/frises/evenements.json`, `server/scripts/frises.ts`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `client/src/components/FriseRangee.tsx`, `client/src/components/SerieCorrigee.tsx`, `calibrage-rencontres.ts`, `expedition-frise.test.ts`*

### Les familles en façons de répondre : le second essai au journal des gestes, et chaque carte mesurée seule
**Contexte** : l'étape 6 de « La question au centre » (le 20 octobre 2026). La version 10 avait traduit chaque carte en crans, et la plupart des familles y étaient devenues la même carte sous cinq conditions ; mesuré (`calibrage-rencontres.ts --styles --version 13`), choisir un style faisait aller le joueur moyen moins souvent au bout, jusqu'à vingt points de moins pour le Flambeur au niveau 10. Le propriétaire, le même matin, à chaque recommandation : le Rempart revient avec un second essai, le Flambeur mise la question sous les yeux, l'Érudit fait venir sa catégorie fétiche, six styles (`retours/2026-10-20/les-familles.md`). Un second essai répond deux fois à la même question, et la clé de `campagne_reponses` (`serie_id`, `position`) n'a de place que pour une réponse.

**Décision** : une version neuve du départ, la 14 (`VERSION_DES_FAMILLES`). Les cartes reprises sont celles que la version 10 avait retirées, sous leur nom et leur peinture livrée, avec un effet neuf ; les retouchées gardent leurs mots d'avant pour une expédition d'avant (`EN_FAMILLES`, lu par `carteALaVersion(cle, 14)`). La première réponse d'un second essai s'écrit au journal des gestes (`{ quoi: 'essai', position, choix? }`), par le serveur seul — une page qui l'enverrait est refusée —, et la seconde dans les réponses, aidée par la carte de l'essai (colonne `joker`). La réponse d'un essai ne dit rien de la bonne (`bonne` −1, ni anecdote ni coup, invariant 1) ; la vue efface la réponse ratée, que les refus, les chiffres et l'aperçu comptent parmi les effacées (`effaceesAvecLEssai`). Une seule règle dit qui donne l'essai (`secondEssaiDuTour`) : le pli, le serveur, l'aperçu et le calibrage la lisent. Chaque carte des familles se mesure seule contre ne rien prendre (`--cartes`) avant d'entrer, et celles qui s'y mesuraient mortes sont retouchées — un pouvoir qui n'aide que plus tard prend la carte de sa question dans des rencontres de deux à quatre crans. Écartés : une colonne de plus pour la première réponse, qui aurait changé la clé d'une table que toute la campagne lit ; un second essai sur un vrai ou faux, qui répondrait à la place du joueur ; le pari ouvert après la question, contraire au choix du propriétaire.

**Conséquence** : une question trouvée au second essai n'entrait pas au carnet — une bonne réponse aidée n'y retrouve rien, et le carnet ne lit pas les gestes —, un écart au brief, qui l'y voulait retrouvée ou non ; la version 15 l'y fait entrer, par la carte de l'essai (plus bas, « Le détail »). Mesurer chaque carte seule a déplacé la moitié de leurs mots, en cinq passes : une carte qui frappe vaut peu dans une rencontre de deux à quatre crans, une aide qui revient beaucoup — et le joueur simulé doit jouer une carte comme on la jouerait (Inarrêtable, posé quand il savait, se mesurait mort). Les styles n'en sont plus qu'à huit points au plus du départ sans style, l'Élan mis à part, et l'expédition est devenue plus facile pour le joueur moyen : les crans des adversaires, intouchés, restent le levier. Ce que valent les cartes et les styles est dans le brief et dans les barèmes (`docs/reference/baremes.md`, « Les familles ») ; une expédition de la version 13 finit à ses règles — ses cartes gardent leurs mots, son codex figé ne nomme aucune reprise, le Rempart n'y est pas.

*Fichiers : `rencontres.ts`, `expedition.ts`, `codex.ts`, `server/src/core/campagne.ts`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `calibrage-rencontres.ts`, `rendu-familles.ts`, `expedition-familles.test.ts`*

### Le détail : une question de la base montrée en image, chaque cadrage servi à son heure — et un gardien expert
**Contexte** : le 20 octobre 2026, le propriétaire, aux questions laissées par la version 14 : « Je veux quelque chose de bien plus difficile, aussi met un offset car tu as tendance à sous estimer la difficulté. Fait la forme du détail. Les autres suit tes recommandations » (`retours/2026-10-20/le-detail.md`). Les cent tableaux et leurs quatre cadrages étaient livrés hors de `client/public` (invariant 1) ; la version 14 menait le fort au bout presque toujours, le moyen plus d'une fois sur deux.

**Décision** : une version neuve du départ, la 15 (`VERSION_DU_DETAIL`). Le détail est une **question de la base** — celle qui demande le peintre du tableau (`demandeLePeintre`) —, posée à la forme `detail` : son intitulé, qui nomme le tableau, ne part pas (`QUESTION_DU_DETAIL`), le tableau se garde avec la question (`QuestionDeSerie.detail`) et la vue n'envoie que l'heure de son premier cadrage. Chaque cadrage se demande à sa route et ne se sert qu'à son heure, compté comme les mots d'un dévoilement (`cadragesMontres`, `instantDuCadrage`, Arrêt sur image compris) ; tous une fois la réponse jugée. Sa réponse s'écrit sous l'identifiant de sa question : elle entre au carnet ratée, comme le voulait le brief. « Quel est ce tableau ? » écarté : sa réponse ne serait aucune question de la base. La difficulté : l'acte 3 pose **ses hauts étages et son gardien en experte** (`MARCHES_PLUS_DURES`), un choix de produit qui rompt « jamais d'experte » — de tous les leviers mesurés (les crans, l'attaque, une marche de plus à l'acte 2), le seul qui retienne le fort ; les crans et l'attaque restent ceux de la version 14. L'Élan aide et revient (`EN_DETAIL`). Le carnet tient pour ratée une réponse juste aidée par une carte de second essai (`CARTES_DU_SECOND_ESSAI`), plutôt que de lire le journal des gestes.

**Conséquence** : la cible a changé en route — le propriétaire, relayé par la session qui avait lancé la version : « Je veux qu'avec les cartes plus rares, et du coup le fait de jouer, ça aide vraiment à gagner. Je suis d'accord pour avoir un faible pourcentage de victoire au début » ; les marches n'y suffisaient plus. Ce qui ne dépend pas des cartes s'est durci d'abord — le soin rendu à moitié (`SOIN_DU_DETAIL`) —, puis la rareté s'est fait sentir : **une rare jouée sur la question pare la moitié de l'attaque d'une erreur, une épique toute** (`PARADE_DE_LA_RARETE`). Des crans de plus à l'épique, deux réponses effacées, une épique jouée en plus de la carte de la question, plus d'épiques dans les offres : sans effet mesurable, retirés. Mesuré (`calibrage-rencontres.ts --version 15`, cinq cents expéditions par case), le faible, le moyen et le fort vont au bout 1, 6 et 30 fois sur cent au niveau 1, 3, 17 et 50 au 3, 4, 22 et 59 au 6 et au 10 ; sans prendre une carte, au niveau 10, 1, 5 et 26. Le niveau 3 reste un peu au-dessus de la cible, le fort du niveau 10 six à onze points en dessous : passé le niveau 3, une carte de plus aide moins — une par question, et le joueur en a déjà une qui sert. Cinq rares et épiques n'y valent pas encore clairement plus qu'une commune, à retoucher (le brief). Le joueur simulé doit prendre les cartes dans l'ordre de leur mesure à la version mesurée : avec l'ordre de la version 14, l'acte 3 « difficile en haut » semblait suffire, et le joueur remis à jour y allait au bout huit fois sur dix. Une expédition de la version 14 finit à ses règles : ses plans n'ont aucun détail, ses marches, son soin, son Élan restent les siens, et ses rares ne parent rien. Une lecture de `campagne_reponses` qui veut savoir si une question a été ratée lit aussi la colonne `joker` : une carte d'essai y dit une première réponse fausse.

*Fichiers : `expedition.ts`, `rencontres.ts`, `shared/campagne.ts`, `server/src/core/details.ts`, `server/src/core/campagne.ts`, `src/expedition.ts`, `TableauDuDetail.tsx`, `client/src/components/TableauEntier.tsx`, `ExpeditionApp.tsx`, `RencontresDExpedition.tsx`, `calibrage-rencontres.ts`, `rendu-detail.ts`, `expedition-detail.test.ts`*

## Le Cabinet de curiosités

Le détail : [le Cabinet de curiosités](../produit/le-cabinet.md), et la proposition validée avec sa maquette, `retours/2026-10-24/le-cabinet.md`. D'abord les quatre questions que la proposition laissait au propriétaire, tranchées le 24 octobre 2026 — « Suit tes recommandations pour les 4 » ; puis les choix qui structurent sa construction, pris en comparant trois conceptions (la sobriété, le jeu, l'intégration) jugées l'une contre l'autre ; enfin les sept choix de produit que la conception laissait ouverts, que le propriétaire a délégués le 25 octobre 2026 : chacun a pris son défaut — et celui que la relecture du premier lot a trouvé, tranché le même jour sous la même délégation, comme les barèmes que le calibrage a fait retoucher. Ces fiches se lisent dans l'ordre où elles ont été prises, et les premières datent : le Cabinet s'est construit en préproduction, fermé en production, jusqu'à son ouverture le 31 octobre 2026 (« Deux drapeaux », plus bas) ; le soir même, la traversée a remplacé le musée sur sa page (« La traversée : trois actes, trois gardiens, un légendaire au bout », plus bas), et l'Expédition a été effacée. Les fiches d'avant gardent leur date et leurs mots : celles du musée disent ce que le serveur sert encore sans qu'aucun écran y mène, et une ligne « Depuis le 31 octobre 2026 », sous celles que la suite a dépassées, dit ce qui vaut aujourd'hui.

### La poussière d'or, monnaie propre au Cabinet, n'en sort jamais
**Contexte** : la proposition demandait de quoi acheter une œuvre précise ou un cadre doré : des confettis, ou une monnaie à part ? Les confettis achètent les thèmes et les compagnons de la boutique ; un achat d'œuvre les mettrait en concurrence.

**Décision** : la poussière d'or, gagnée et dépensée au seul Cabinet — ni confettis, ni écus. Elle ne rejoint ni la boutique, ni les sources et dépenses de confettis que le QG lit. Les manches réussies, elles, paient comme toute bonne réponse de campagne : leurs confettis comptent sous la campagne.

**Conséquence** : l'économie de la boutique ne bouge pas ; le solde de poussière se lit à part, des parties et des achats. Changer d'avis demanderait une conversion, à décider : rien n'y est prêt.

*Fichiers : `shared/cabinet/bareme.ts`, `retours/2026-10-24/le-cabinet.md`*

### Les gardiens de saison ne s'éveillent qu'à leur fête
**Contexte** : la Citrouille, le Sapin et le Bouquet se réveillent à la première œuvre gagnée pendant leur fête. Un joueur arrivé en février attendrait dix mois la Citrouille : fallait-il un rattrapage, par un défi ?

**Décision** : leur fête seulement, aux dates de toutes les saisons de FiestApp (`shared/saisons.ts` : Halloween du 25 octobre au 1ᵉʳ novembre, Noël du 20 au 26 décembre, le Nouvel An du 30 décembre au 2 janvier) — pas celles, plus larges, de la maquette. Une œuvre gagnée **en jouant** : un achat ou une dorure n'en réveillent aucun.

**Conséquence** : une fête qui revient chaque année est une bonne raison de revenir. Le banc et le smoke ferment le calendrier du Cabinet, comme ceux des soirées et des expéditions : sans quoi, du 25 octobre au 1ᵉʳ novembre, chaque test qui gagne une œuvre réveillerait la Citrouille.

**Depuis le 31 octobre 2026** : la page ne montre plus le musée, et plus une œuvre ne s'y gagne. Dans la traversée, seule la Citrouille garde un acte — l'acte I, une fois sur deux, d'une traversée commencée pendant Halloween par qui ne l'a pas (`choisirLesGardiens`) —, et se choisit au bout comme un autre gardien ; le Sapin et le Bouquet final n'en gardent aucun.

*Fichiers : `shared/cabinet/salles.ts`, `shared/saisons.ts`, `server/src/core/saisons.ts`*

### L'Épingle joue la France en V1
**Contexte** : « J'aime beaucoup l'idée de deviner / mettre sur une carte où se trouve une anecdote » (le propriétaire, le 24 octobre 2026). La France seulement, ou le monde ?

**Décision** : la France métropolitaine et la Corse, sur une carte dessinée sans bibliothèque de cartographie : un cadre (`DANS_LA_FRANCE`), une distance à vol d'oiseau, la projection de la maquette. Le monde attend une V2 : le même jeu, une autre carte, des lieux d'ailleurs.

**Conséquence** : quatre-vingt-dix lieux datés suffisent à ouvrir le jeu ; une épingle hors du cadre se refuse en le disant. La carte au lecteur d'écran reste à améliorer (les flèches et la ville repère la plus proche, en V1).

*Fichiers : `shared/cabinet/france.ts`, `shared/cabinet/bareme.ts`*

### « Le Cabinet de curiosités » remplacera « L'Expédition » sur l'accueil
**Contexte** : la refonte remplace un mode : le gros bouton de l'accueil d'un profil devait-il garder le nom de l'Expédition ?

**Décision** : il prend le nom du Cabinet, à l'ouverture, et l'Expédition disparaît de l'accueil ; ses routes restent servies pour qui a une expédition en route.

**Conséquence** : « L'Expédition » ne se lit plus que dans les expéditions qui finissent et dans la voie de leurs légendaires. Le test de navigation de l'accueil change de règle à l'ouverture, par cette décision, et le dit.

**Depuis le 31 octobre 2026** : fait, et au-delà de ce qui était décidé ici. Le gros bouton de l'accueil est celui du Cabinet ; mais les routes de l'Expédition ne sont plus servies à personne — le propriétaire l'a voulue « effacée et plus accessible, uniquement le Cabinet visible » (`EXPEDITION_REMPLACEE`, « Deux drapeaux », plus bas). Une expédition en route ne se finit pas, `/expedition` mène au Cabinet, dont la page ne dit plus « Ton expédition t'attend », et l'album tait la voie de ses légendaires, qui restent à qui les a.

*Fichiers : `client/src/components/AccueilDesRoles.tsx`, `retours/2026-10-24/le-cabinet.md`*

### Le bouton de l'accueil ne lit le musée qu'en mémoire
**Contexte** : la conception promet sur le bouton « Ton musée : 27 œuvres sur 84 » et la pastille « À jouer » tant que la visite du jour n'est pas faite. Le dire de chaque profil, c'est lire son musée à chaque accueil : un lot froid par profil et par réveil de l'hébergeur, au quota de Turso, pour des profils dont la plupart n'ouvrent jamais le Cabinet. L'accueil ne devait coûter aucun aller-retour de plus (`jour-charge.test.ts`, `profil-charge.test.ts`).

**Décision** : prise pendant la construction, le 25 octobre 2026, pour la sobriété — à confirmer par le propriétaire. Le serveur ne dit le musée que s'il l'a en mémoire (`CabinetStore.accueil`, `accueilDuCabinet`, `ProfilDAccueil.cabinet`) ; sinon, le bouton garde sa ligne de toujours — « Un musée à remplir, des œuvres à gagner en jouant » alors ; depuis l'accueil en lignes du 9 novembre 2026, « Un légendaire au bout », et « · trois actes, trois gardiens » là où sa ligne a la place (`boutonDuCabinet`). Le musée parti de la page, il dit de même, de la mémoire seule, la traversée en route : son acte, ses cœurs, « En route ». La pastille suivait la règle même du musée (`visiteAJouer`, que le code n'a plus).

**Conséquence** : la production dort chaque nuit, la préproduction dès qu'on la laisse : après chaque réveil, le bouton se tait jusqu'à la première page du Cabinet, et le premier passage du jour à l'accueil — celui où le rappel servirait le plus — n'a pas son « À jouer » ; le texte du bouton change d'un passage à l'autre pour un même musée. Si la pastille compte plus que l'aller-retour, l'accueil peut ajouter à ses lectures de front une lecture minimale du Cabinet (le compte de ses œuvres et ses parties du jour) : une décision du propriétaire, qui réécrit l'épreuve « pas un aller-retour de plus » de `cabinet-charge.test.ts`.

*Fichiers : `server/src/core/cabinet/magasin.ts`, `server/src/auth/profileRoutes.ts`, `client/src/components/AccueilDesRoles.tsx`, `server/test/cabinet-charge.test.ts`*

### Une partie est une série de la campagne, et ses pièces jugées s'ajoutent à son journal
**Contexte** : les réponses du Cabinet doivent compter comme toutes les autres — l'expérience, les confettis, le compagnon, les missions, le carnet, « jamais vues d'abord » —, et le signalement lit la question d'une réponse à sa position dans sa série.

**Décision** : une partie est une ligne de `campagne_series` (`mode = 'cabinet'`) ; son départ s'y fige — le plan des trois manches et de leurs rechanges, réponses comprises —, ses gestes vivent dans leur journal, et chaque pièce jugée s'ajoute au bout de ses questions et de ses réponses. Une pièce n'entre aux questions qu'à son verdict : la position d'une réponse reste celle de sa pièce. Les lectures des séries ne parcourent plus le mode (`SERIES = "mode = 'serie'"`) : dix parties par jour et par joueur alourdiraient le record et les statistiques de tous.

**Conséquence** : le journal des réponses compte le Cabinet sans en savoir rien — pas une ligne de plus dans ses dérivations. Une réponse ne change jamais : aucune modification ni suppression de `campagne_reponses`, dont les déclencheurs effaceraient tout le journal gardé.

*Fichiers : `shared/cabinet/pieces.ts`, `server/src/core/campagne.ts`*

### L'état d'une partie est le pli de son départ et de ses gestes, et chaque geste s'écrit avant sa réponse
**Contexte** : le serveur redémarre souvent — la production dort la nuit, la préproduction dès qu'on la laisse, une mise en ligne fait vivre deux serveurs un instant. Une manche montrée ne doit jamais se rouvrir avec un chrono neuf, ni rendre les essais ou les indices déjà vus.

**Décision** : l'état d'une partie se replie, pur, de son départ et de ses gestes, gardé en mémoire et refait à la relecture ; tout geste reçu s'écrit avant que sa réponse parte, l'ouverture de chaque manche comprise (invariants 5, 12 et 14). Aucune minuterie au serveur : une manche expirée se juge au geste suivant.

**Conséquence** : un aller-retour par geste, et un redémarrage qui reprend chaque manche à son échéance. La partie en cours et une partie finie passent par le même pli : une amélioration de la révélation profite aux parties d'avant.

*Fichiers : `shared/cabinet/bareme.ts`, `retours/2026-10-24/le-cabinet.md`*

### Une pièce par verdict, juste dès deux étoiles naturelles
**Contexte** : chaque ligne juste du journal paie un confetti, l'expérience d'une bonne réponse et un pas du compagnon, sans plafond. Une manche de la Frise ou de l'Éclair juge plusieurs choses à la fois.

**Décision** : une pièce est ce qu'un verdict juge d'un coup — une par manche, deux au Pari parié. Elle est juste dès deux étoiles naturelles (`ETOILES_D_UNE_JUSTE`, « il a su ») — jamais les étoiles après les pouvoirs ; au Pari, à sa bonne réponse.

**Conséquence** : trois confettis au plus par partie, six au Pari, quel que soit le jeu ; Protéger, qui porte une manche de ★ à ★★, ne paie pas un confetti de plus.

*Fichiers : `shared/cabinet/jeux/regle.ts`, `shared/cabinet/bareme.ts`*

### Seule la première réponse du Pari, nue, mesure le savoir
**Contexte** : la mesure des difficultés, le modèle du savoir, les écussons, la précision et L'Érudit ne lisent que les réponses nues. La seconde question du Pari n'est répondue que par ceux qui parient : un échantillon de joueurs sûrs d'eux.

**Décision** : seule une réponse du Pari à sa première question, donnée dans les temps, sans Éclairer ni temps en plus, dans une manche que « Changer » n'a pas touchée, est nue. Toute autre pièce porte sa forme — la clé de son jeu.

**Conséquence** : le Cabinet n'apprend rien de faux à la mesure ; une manche expirée, qui compterait fausse, ne la touche pas.

*Fichiers : `shared/cabinet/pieces.ts`*

### Un seul préfixe pour ce qui n'est pas une question de la base : `cab:` — et ce qu'il montre de la base compte vu partout
**Contexte** : le rébus et la frise de l'Expédition ont chacun leur préfixe, que trois endroits du serveur recopient — le carnet en mémoire, le carnet en SQL, le signalement. Cinq préfixes neufs en auraient fait quinze à tenir. Or trois pièces du Cabinet montrent des questions de la base sous leur composé : les cinq d'une manche de l'Éclair, dont la révélation dit chaque bonne réponse ; le tableau du Détail, nommé avec son peintre et son année — ce que demandent les questions qui le nomment ; les nouveaux venus d'une frise d'un sujet, datés. La conception ne les dépliait que pour la fraîcheur du Cabinet — « la série ne déplie pas : une question récrite par l'Éclair peut y revenir, sans danger, la série ne reprend pas ce que l'Éclair a récrit ». La prémisse était fausse : l'Éclair montre l'intitulé même de la base. Rangées sous leur seul composé, ces questions restaient jamais vues pour la série, le défi, le dé et le duel classé — qui tire ce que ni l'un ni l'autre n'a vu : une partie libre de l'Éclair, illimitée, en révélait quinze que le duel posait ensuite comme neuves (la tablée du 25 octobre 2026, axe 9 ; l'invariant 8 veut que rien ne sorte du Cabinet).

**Décision** : un seul préfixe, `PREFIXE_DU_CABINET` — le lieu, la fiche, la réplique, le tableau, l'Éclair, la frise —, dans une seule liste des préfixes hors de la base que ces trois lecteurs liront. Ce qu'une pièce a montré de la base compte vu pour toute la campagne, à son heure : le journal des réponses déplie l'Éclair et la frise d'un sujet en leurs questions (`deplier`, pur) et un tableau du Détail en les questions qui le nomment (`questionsDuTableau`, la fiche du serveur), dans ce qu'il a vu (`JournalDesReponses.vuesDe`) — jamais dans ses premières réponses (le 26 octobre 2026). La deuxième tablée, le même jour, a trouvé deux chemins restés ouverts — les trois leurres du Détail, montrés avec leur peintre, et toute manche remplacée par « Changer », qui ne laissait rien : la pièce du verdict porte aussi ce que sa manche a montré de plus qu'elle (`PieceDuCabinet.cabinet.montre` — un champ de la pièce plutôt qu'un composé, parce qu'une question de la base remplacée au Pari garde son identifiant), déplié de même ; tes murs n'en lisent rien (`jugeesDe`), et une pièce que « Changer » a touchée n'est plus nue — sa rechange se joue sur l'échéance de la manche remplacée.

**Conséquence** : ni carnet, ni signalement, ni mesure pour un contenu `cab:`. Ce qu'une manche a révélé passe après ce qu'il n'a jamais vu, au Cabinet comme en série, à l'épreuve, au défi, au dé et en duel — comme une question qu'il aurait répondue. Une manche de l'Éclair n'est la première réponse d'aucune de ses questions : la mesure, le modèle du savoir et la chance des sentiers ne lisent que celles qu'il a données. `journal-des-reponses.test.ts` compare ce qu'il a vu au SQL d'avant, déplié, et ses premières réponses au SQL d'avant tel quel.

*Fichiers : `shared/cabinet/pieces.ts`, `shared/cabinet/partie.ts`, `shared/cabinet/jeux/detail.ts`, `shared/frise.ts`, `curiosites.ts`, `server/src/core/journalDesReponses.ts`, `server/src/core/details.ts`, `server/test/cabinet-hors-des-vues.test.ts`*

### La colonne `joker` porte un pouvoir, jamais la clé d'une carte
**Contexte** : une réponse aidée porte de quoi l'aider dans `campagne_reponses.joker`, que la mesure écarte. Or Bastion et Cuirasse sont aussi des cartes du second essai de l'Expédition : écrite en clé, une juste du Cabinet passerait pour ratée au carnet.

**Décision** : `pouvoir:eclairer` si Éclairer a servi sur la pièce, sinon `pouvoir:temps` si le verdict est arrivé dans le temps en plus, sinon rien. Changer, Protéger et Miser ne marquent pas la ligne : Changer pose une autre question, sans joker — sa pièce porte la forme de son jeu ; les deux autres ne changent que les étoiles.

**Conséquence** : le carnet et la mesure lisent juste sans connaître le Cabinet.

*Fichiers : `shared/cabinet/pieces.ts`, `rencontres.ts`*

### Trois tables neuves, et aucune lecture qui grandisse avec l'histoire
**Contexte** : le quota de Turso compte les lignes parcourues — 333 millions lues au 22 octobre 2026. Une somme relue sur toutes les parties à chaque page grandirait avec chaque joueur fidèle.

**Décision** : une ligne par profil pour ce qui se résume — la poussière gagnée, la série, les visites figées, la partie en cours —, tenue à jour dans les lots qui la changent ; ses œuvres (84 lignes au plus) avec leurs prix payés ; les gestes de chaque partie. La page froide se lit d'un lot, environ cent cinquante lignes au pire ; chaude, rien.

**Conséquence** : rien ne se relit au démarrage. Une règle de gardien qui change vaut à la lecture froide suivante de chaque musée — une fois par réveil et par joueur —, qui réconcilie ses gardiens sans rien reprendre : elle tient lieu de relecture. La conception promettait une version du Cabinet (`VERSION_DU_CABINET`) qui relirait chaque profil et vérifierait la poussière contre ses bilans ; elle est partie avec la migration (« Pas de migration : chacun commence son Cabinet à zéro », plus bas) — le reflet de la poussière, tenu dans les lots gardés de chaque partie, ne se revérifie pas.

*Fichiers : `server/src/core/cabinet/tables.ts`, `server/src/core/cabinet/gardiens.ts`*

### La poussière gagnée se fige dans le bilan ; un achat vérifie le solde dans son instruction même
**Contexte** : un barème de poussière changé ne doit valoir que pour la suite, et un achat ne doit jamais mettre le solde sous zéro, même lancé deux fois par deux onglets.

**Décision** : ce qu'une partie rapporte s'écrit dans son bilan, et le reflet du profil s'incrémente dans le lot qui la clôt. Un achat s'insère seulement si le solde suffit, vérifié par la base dans l'instruction même ; rien inséré, le refus part en mots (« Il te manque 120 poussières d'or »), un 400. Aucune contrainte `CHECK` sur le solde : son échec serait un 500, compté aux erreurs du QG.

**Conséquence** : rejoué, un achat ne fait rien — il peut se rejouer au réveil du serveur. Le solde se lit d'une ligne et de 84 au plus.

*Fichiers : `shared/cabinet/bareme.ts`*

### Chaque lot d'écriture est gardé par son geste
**Contexte** : deux onglets, deux serveurs pendant une mise en ligne, une réponse perdue puis rejouée : rien ne doit compter deux fois.

**Décision** : le geste s'insère à son rang avec une marque tirée par le serveur pour ce lot, sans écraser ; chaque autre instruction du lot n'agit que si ce geste-là est en base. Le départ ne pose une partie que si le profil n'en a aucune en cours et s'il a encore le droit du jour, recompté par la base. Au moindre échec, et à toute garde qui n'a rien écrit, la mémoire s'oublie : la base fait foi.

**Conséquence** : le perdant d'une course relit et rejoue une fois sur l'état vrai — il réussit, se refuse en mots, ou rend la vue de ce qui était déjà fait.

*Fichiers : `retours/2026-10-24/le-cabinet.md`*

### Recharger reprend la partie ; Quitter la compte, après une pause bornée et voilée
**Contexte** : « On ne relance pas jusqu'à tomber sur des questions faciles » (la proposition) ; la maquette clôturait la partie au rechargement, et un téléphone qui s'endort coûtait une partie.

**Décision** : le contenu se tire au départ et le chrono court au serveur : recharger reprend la partie au même instant de son chrono. Quitter la compte avec ses étoiles, après une confirmation qui met le chrono en pause — dix secondes au plus par manche, la manche voilée (`PAUSE_MAX_MS` ; trente jusqu'au 26 octobre 2026, qui vendaient du temps de recherche : plus bas, « Les arbitrages de l'équilibre »). Une partie d'un jour d'avant se clôt à la première page qui la trouve.

**Conséquence** : rien ne se gagne à recharger ni à hésiter sur « Quitter ? » ; une case de visite ne se perd jamais sans l'avoir voulu — commencer une autre partie se refuse en mots tant que la première attend. Sous la confirmation, seule la réponse passe : laissée ouverte au-delà de ses secondes, la manche reprend sous le voile, et la réponse que la page envoie d'elle-même à l'échéance ferme la pause et se juge sur ce qu'elle porte — refusée, l'épingle partie à l'heure aurait compté pour rien (la relecture du lot B3, le 25 octobre 2026). « Quitter » sur une partie que le temps a déjà finie la laisse jouée, à l'heure de sa dernière échéance.

*Fichiers : `shared/cabinet/bareme.ts`, `shared/cabinet/partie.ts`, `server/test/cabinet-chronos.test.ts`*

### La graine d'une partie est un secret du serveur ; quitter compte zéro, sauf les étoiles gardées du Pari
**Contexte** : la conception faisait la graine du hasard d'Éclairer du profil et de la partie (`${profileId}:${serieId}`), que la page connaît : elle aurait rejoué Éclairer et lu, de la mauvaise réponse effacée, où est la bonne. Et les jeux, écrits par trois lots, ne quittaient pas de la même façon : le Mot mystère quitté comptait ses essais pour une réponse fausse, l'Épingle ou les Indices quittés n'en comptaient aucune (décisions du 25 octobre 2026, en construisant les jeux).

**Décision** : la graine se tire au départ, au serveur (`randomUUID`), se garde dans le départ figé et ne part dans aucune vue ; l'Épingle et la Réplique figent en plus l'effet d'Éclairer dans leur tirage — les deux remèdes se cumulent —, et le hasard des tirages vient du tireur, jamais d'elle. Une manche quittée compte zéro, sans réponse, partout — sauf le Pari juste au premier coup, laissé au choix, qui garde ses étoiles (`ETOILES_DU_PARI.garder`) ; une manche expirée garde ce que le serveur savait.

**Conséquence** : la même graine redonne le même effet à chaque rechargement, sans que rien ne s'en devine ; une manche quittée n'entre au carnet que comme une question laissée. La graine de la visite du jour suit la même règle (« La visite du jour se dérive, puis se fige au premier départ »).

*Fichiers : `shared/cabinet/partie.ts`, `shared/cabinet/jeux/outils.ts`, `server/test/cabinet-regles.test.ts`*

### Le chrono se fige au départ ; une version de départ ne quitte jamais la liste
**Contexte** : le cartel d'une œuvre et « Mes réponses » repassent par le départ et les gestes d'une partie finie, aussi vieille soit-elle (invariant 14). Relue aux durées du jour, une partie aurait changé d'échéance : un geste arrivé à l'heure passait en retard, et la révélation ne disait plus ce que le journal avait écrit. Et une liste des versions lues dérivée de la dernière (`[VERSION_DU_DEPART]`) cessait, à la première montée, de relire toutes les parties d'avant — le piège de la v8 oubliée de l'Expédition, cette fois automatique (la relecture du lot B3, le 25 octobre 2026).

**Décision** : le départ fige son chrono comme son seuil — la durée de chaque étape, le temps en plus de sa carte, la grâce, la pause (`DepartDUnePartie.chrono`, `chronoDuDepart`) : un chiffre du chrono changé ne vaut que pour les parties qui commencent, sans version. Les versions qui se relisent s'écrivent en dur (`VERSIONS_DU_DEPART`, `VERSIONS_DU_BILAN_DU_CABINET`) et chaque relecture garde la sienne. Ce que le pli juge au barème du code — un barème de manche, ce que fait un pouvoir — se fige de préférence dans le tirage, comme le décalage de l'Épingle ; sinon la version monte, la règle d'avant se garde sous la sienne (une entrée par version, comme `COURBES_D_AVANT`), le pli la choisit par `d.v`, et une partie en route finit à la sienne. Un départ, un geste écrit et un bilan se relisent à leur forme, jamais aux chiffres du jour : un bilan à des bornes figées avec sa version (`BORNES_DES_BILANS`), que le barème du jour doit tenir.

**Conséquence** : une durée se règle sans rien relire ; un départ et un bilan de chaque version, écrits en dur, se relisent à chaque test ; la piste du Filet se juge au tirage, plus à la relecture.

*Fichiers : `shared/cabinet/partie.ts`, `shared/cabinet/lecture.ts`, `shared/cabinet/chrono.ts`, `server/test/cabinet-regles.test.ts`*

### Les gardiens se rangent sous une clé fixe, réconciliés du musée
**Contexte** : un gardien réveillé est un légendaire gagné, une ligne de l'étagère ; une ligne rangée ne se reprend jamais (invariant 22), et un rangement doit pouvoir se rejouer sans doublon, d'où qu'il vienne — une partie, un achat, une dorure, un musée relu à froid.

**Décision** : les vingt gardiens qui ne sont pas de saison gagnent une voie `cabinet:<clé>` ; les trois de saison rangent leur condition principale, `saison:<clé>`. Tous sous une clé fixe, jamais sous une soirée, et réconciliés par une fonction pure à chaque changement du musée : ce qui est dû, moins ce qui est rangé. La voie de l'Expédition reste pour toujours.

**Conséquence** : un rangement raté se rattrape à la page suivante ; un légendaire déjà à lui par une autre voie est un gardien réveillé, sans cérémonie. Les vingt-trois gardiens sont exactement les légendaires à joker, jamais un Divin (`cabinet-catalogue.test.ts`).

*Fichiers : `shared/cabinet/salles.ts`, `shared/legendaires.ts`, `jokers.ts`, `server/test/cabinet-catalogue.test.ts`*

### Le Cabinet vit hors de la campagne, derrière une porte étroite ; un module pur par jeu
**Contexte** : `server/src/core/campagne.ts` fait près de onze mille lignes, et ses règles en chargent 170 Ko ; oublier une étape du rituel d'une réponse de campagne est un piège documenté.

**Décision** : le Cabinet vit à part, côté serveur derrière une interface typée qui porte en une fonction le rituel d'écriture d'une réponse ; côté règles, dans `shared/cabinet/`, un module pur par jeu, rassemblés par un registre typé par `CleDeJeu` — un jeu de plus qui oublie une pièce ne compile pas (`RegleDuJeu`). Les quatre pouvoirs autres qu'Éclairer s'appliquent autour du jugement, sans que le jeu en sache rien.

**Conséquence** : un agent qui touche au Cabinet ne charge que sa règle, courte. Un jeu de plus, c'est un module, son tireur, son écran et ses tests.

*Fichiers : `shared/cabinet/jeux/regle.ts`, `shared/cabinet/pouvoirs.ts`, `.claude/rules/cabinet.md`*

### Deux drapeaux : l'un ouvre le Cabinet, l'autre ne ferme que le départ de l'Expédition
**Contexte** : tirer la fermeture de l'Expédition de l'ouverture du Cabinet l'aurait fermée partout hors production dès le premier lot, et aurait cassé les vingt-trois fichiers de tests qui partent en expédition.

**Décision** : `CABINET_EN_PRODUCTION` ouvre le Cabinet en production (`cabinetOuvert`, le gabarit de l'Expédition) ; un second drapeau, `EXPEDITION_REMPLACEE` — posé à non, prêt, le 25 octobre 2026 —, à l'ouverture, fermera le seul départ de l'Expédition, partout, la préproduction comprise : le serveur le lit une fois (`QuizServerOptions.expeditionRemplacee`), et le banc d'essai le garde ouvert à ses tests. Fermé, `POST /api/expedition` se refuse en mots (`DEPART_FERME`), après « Ton expédition t'attend » ; sa page le dit (`departFerme`) et mène au Cabinet ; l'accueil perd son bouton, l'album tait sa voie. La page apprend du serveur si le Cabinet est ouvert : une constante ne sait pas la préproduction — le départ fermé, lui, est le même partout, et l'accueil lit son drapeau.

**Conséquence** : tout se construit en préproduction, sans rien changer à la production ; les expéditions en route se finissent à leurs règles, par toutes leurs autres routes. `cabinet-ouverture.test.ts` ferme le départ par l'option du banc ; les fichiers qui partent en expédition ne changent pas.

**Depuis le 31 octobre 2026** : les deux drapeaux sont à oui, et le second fait plus que ce titre ne dit. À la demande du propriétaire — « l'Expédition doit être effacée et plus accessible, uniquement le Cabinet visible » —, il ne ferme pas le seul départ : aucune route de l'Expédition n'est montée (`server/src/api.ts` : `/api/expedition` répond 404 à tous), `/expedition` renvoie au Cabinet, et une expédition en route ne se finit pas — ce qu'elle avait donné reste. Le refus du départ décrit ici (`DEPART_FERME`, `departFerme`) reste dans le code, sans serveur qui le prenne. Le banc garde le drapeau à non (`expeditionRemplacee: false`) : les fichiers qui partent en expédition tournent encore, et `cabinet-ouverture.test.ts` le passe à oui pour garder l'effacement.

*Fichiers : `shared/cabinet/ouverture.ts`, `jokers.ts`, `src/expedition.ts`, `server/test/banc.ts`*

### Pas de migration : chacun commence son Cabinet à zéro
**Contexte** : « les joueurs actuels ne perdent rien », disait la proposition : toute carte que leur codex de l'Expédition leur avait ouverte devait devenir une œuvre possédée, « Rapportée de l'Expédition ». La conception en faisait une passe de fond, une fois, sur l'union des codex figés de chaque départ — le codex d'aujourd'hui n'ouvre que 59 des 84 cartes, quand celui d'un joueur d'une version d'avant en ouvrait 81 —, puis chaque expédition finie rapportait encore ce qu'elle ouvrait, par un crochet de la campagne ; une version du Cabinet relirait les profils au démarrage, et la migration se mesurerait à blanc sur la production avant l'ouverture.

**Décision** : le propriétaire l'a abandonnée le 25 octobre 2026, avant que sa passe soit écrite : « La gestion de la migration de l'expédition n'est pas nécessaire car ce n'est qu'une fonctionnalité en test et je veux que tous les joueurs repartent à zéro. » Tout le monde commence le Cabinet avec les quatre œuvres de départ, et rien ne se rapporte de l'Expédition. Ce qui l'attendait, posé d'avance, s'en va avec elle : l'origine `expedition` d'une œuvre et son cartel, la `CHECK` de `cabinet_oeuvres` resserrée sans rien migrer — la table n'avait servi que sur des bases jetables —, la lecture du codex de la porte de la campagne, le crochet de la fin d'une expédition qui rapportait ses œuvres, et `VERSION_DU_CABINET` avec la relecture qu'elle promettait : la réconciliation des gardiens à la lecture froide de chaque musée en tient lieu. Seul reste un mot de la campagne quand une expédition part ou finit (`expeditionChange`) : en mémoire, il ne lit ni n'écrit rien, et tient à jour la ligne « Ton expédition t'attend » de la page du Cabinet — sans lui, une expédition finie la laissait jusqu'au réveil suivant, et, le départ fermé, elle menait à une page qui renvoie au Cabinet.

**Conséquence** : ce que l'Expédition a déjà donné reste sur le profil (invariant 22) — les légendaires gardés (leur voie `expedition:<clé>`), la luciole, les trophées ; un gardien qu'il a déjà par là se montre « il veillait déjà », sans cérémonie, et ne rapporte aucune œuvre. L'Expédition se ferme comme prévu (le drapeau plus haut) : son départ fermé, les expéditions en route se finissent, sans rien rapporter au Cabinet. Plus rien à mesurer sur la production avant l'ouverture, et le calibrage du Cabinet ne fait plus arriver d'explorateur avec ses œuvres.

**Depuis le 31 octobre 2026** : l'Expédition n'est pas seulement fermée au départ, elle est effacée — une expédition en route ne se finit plus (« Deux drapeaux », plus haut), et la ligne « Ton expédition t'attend » a quitté la page du Cabinet avec elle. Ce qu'elle avait donné reste, comme ici.

*Fichiers : `server/src/core/cabinet/tables.ts`, `server/src/core/porteDeLaCampagne.ts`, `shared/cabinet/musee.ts`, `server/scripts/calibrage-cabinet.ts`*

### Toutes les parties libres s'écrivent ; les cinq premières paient ; trente départs par heure
**Contexte** : une partie libre qui ne s'écrirait pas mentirait au carnet, aux sept jours sans redite et aux murs ; une partie libre qui paierait sans fin se trairait.

**Décision** : un seul chemin de code — toute partie s'écrit, libres comprises. Les cinq premières libres du jour paient la poussière (`LIBRES_QUI_PAIENT`), les suivantes non. Au-delà de trente départs par heure (`DEPARTS_PAR_HEURE`), un départ se refuse.

**Conséquence** : ses manches réussies paient les confettis et l'expérience comme les autres, trois au plus par partie : le calibrage le mesurera avant l'ouverture (plus bas, les sept choix délégués).

*Fichiers : `shared/cabinet/bareme.ts`*

### La visite du jour se dérive, puis se fige au premier départ
**Contexte** : la visite doit être la même toute la journée, ne rien coûter à qui ne vient pas, et faire passer après les autres les jeux des deux derniers jours — ceux qui ont vraiment été joués, échange compris.

**Décision** : elle se dérive d'une graine et du musée de minuit, et se fige dans le reflet du profil au premier lot du jour qui écrit — un départ, un échange ; depuis le 26 octobre 2026, la première dépense du jour et la fin d'une partie d'un jour d'avant aussi, qui font entrer une œuvre que minuit n'avait pas (plus bas, « Les arbitrages de l'équilibre », le sixième). La graine est un secret du serveur, comme celle d'une partie : faite du profil et du jour, que la page connaît, elle aurait laissé la page refaire le tirage et lire l'œuvre visée de chaque case. Elle vaut `HMAC-SHA256(secret du Cabinet, profileId)` ; le secret se tire une fois, se range dans `campagne_meta` (`INSERT … ON CONFLICT DO NOTHING`, puis relu, dans le premier lot d'`init` — le gabarit de `jour_rappels_cles`), jamais dans une variable d'environnement ni en mémoire seule (le lot C1 l'écrit, la relecture du lot B3 l'a tranché le 25 octobre 2026).

**Conséquence** : un jeu livré dans la journée ne change pas la visite d'un joueur qui l'a commencée ; rien ne s'écrit pour un jour où il ne joue pas. La visite d'un profil qui n'a pas encore joué, écrite nulle part, reste la même d'un réveil à l'autre — la production dort chaque nuit — et sur deux serveurs pendant une mise en ligne : tirée d'un secret neuf à chaque démarrage, elle aurait changé entre deux pages.

*Fichiers : `shared/cabinet/bareme.ts`, `shared/cabinet/musee.ts`*

### Le préfixe `cab-`, et les mots de l'écran : jamais « carte » seule
**Contexte** : `.fond-cabinet` et `.fond-musee` existent déjà dans la feuille de style ; et « carte » a déjà forcé l'Expédition à rebaptiser « le plan » la carte d'un acte, que le même mot confondait avec les cartes de la main.

**Décision** : les classes du Cabinet portent le préfixe `cab-` ; l'écran dit « œuvre », « carte-bonus », « carte de France », jamais « carte » seule.

**Conséquence** : `cabinet-catalogue.test.ts` relit les textes du catalogue ; les écrans le feront à leur tour.

*Fichiers : `shared/cabinet/jeux/regle.ts`, `server/test/cabinet-catalogue.test.ts`*

### Les œuvres recopient les cartes des rencontres ; le jeu de chacune est une table gelée
**Contexte** : la page du musée lit les 84 œuvres ; le catalogue des rencontres fait 4 782 lignes et partira avec l'Expédition. La maquette tirait le jeu d'une œuvre d'un hachage de sa clé : trois œuvres d'une salle tombaient au même jeu, et un dixième jeu aurait déplacé toutes les œuvres.

**Décision** : une copie légère (`OEUVRES` : clé, nom, salle, rareté), que le test relit carte par carte contre les rencontres et les peintures. Le jeu de chaque œuvre est une table écrite (`JEU_DE_L_OEUVRE`) : chaque famille saute un jeu, à tour de rôle, la rareté tournant avec ; le Vestibule complète chaque jeu à neuf ou dix œuvres, des communes aux épiques. Tous les chiffres du Cabinet vivent dans un fichier, `shared/cabinet/bareme.ts`, la grâce et la pause du chrono comprises, et les bornes du contenu neuf : chacun a sa ligne dans les barèmes, et le test refuse celui qui n'en a pas. Les neuf barèmes que l'annonce dit se composent de ces chiffres, aucun n'est écrit en dur.

**Conséquence** : la table est gelée, et écrite en entier dans le test : changer le jeu d'une œuvre déplace la chasse de qui la cherche, un choix à dire. Les quatre œuvres de départ, possédées par règle, se gèlent de même (invariant 22).

*Fichiers : `shared/cabinet/oeuvres.ts`, `shared/cabinet/bareme.ts`, `server/test/cabinet-catalogue.test.ts`*

### Les sept choix laissés au propriétaire : les défauts, pris le 25 octobre 2026
**Contexte** : la conception laissait sept choix de produit hors de la proposition, chacun avec un défaut codé ; le propriétaire les a délégués le 25 octobre 2026.

**Décision** : chacun prend son défaut.
1. **Le Globe-trotter**, dont les tampons du passeport ne monteront plus, est figé : montré, ses paliers gardés, sa jauge arrêtée. L'autre voie — le relire aux lieux de l'Épingle — attend qu'ils soient plus de cent : 90 n'atteindraient pas son dernier palier. **Retouché le 10 novembre 2026**, à la demande du propriétaire (« Applique tes recommandations ») : l'Expédition effacée le 31 octobre — plus seulement son départ fermé —, plus personne ne peut gagner un tampon, et l'album le montrait encore à tous, « 0 sur 3 », sous « Jouer une série », qui n'en a jamais tamponné un. Il ne se montre plus qu'à qui en a déjà un palier, là où l'Expédition ne répond plus (`enExpedition`, `montreParLeServeur`, `ProfileStore.expedition`) — la règle de L'Explorateur là où le Cabinet est fermé. Ses paliers gardés et sa jauge arrêtée ne changent pas ; ses seuils non plus, et rien ne se reprend. Pour revenir au défaut : retirer ses deux drapeaux (`shared/hautsfaits.ts`).
2. **Le fond « Cabinet de curiosités »** de la boutique, qui se lirait comme venu du mode, garde son nom et sa clé : rien ne se reprend.
3. **Les parties libres paient** confettis et expérience, trois au plus par partie, trente parties par heure au plus ; le calibrage le mesure avant l'ouverture, et si leur débit dépasse celui d'une série, la juste y passera à zéro au-delà de la cinquième libre du jour. Mesuré le 25 octobre 2026, le débit la dépassait de 8 % au mieux : la parade n'est pas posée (plus bas, « Le calibrage retouche cinq barèmes ; la parade des parties libres n'est pas posée »). Au modèle corrigé et au barème du 26, plus aucun joueur ne la dépasse avec son meilleur gardien, sauf le joueur au hasard — de 0,13 confetti la minute, 8 à l'heure — et le joueur « tablée », plus fort que tout joueur ; la parade reste en réserve.
4. **Le Mot mystère se joue sans dictionnaire**, noms propres compris : un essai qui n'est pas un mot se dépense. Mesuré en tablée.
5. **La pause de « Quitter ? »** que la proposition voulait se borne à trente secondes par manche, la manche voilée (`PAUSE_MAX_MS`) : elle ne vend pas le temps que « Prendre son temps » vend. La tablée du lendemain a montré qu'elle le vendait encore — 25 secondes en devenaient 55 à la Réplique, et rien ne marquait la réponse : dix secondes depuis le 26 octobre 2026, le temps de lire la confirmation (plus bas, « Les arbitrages de l'équilibre »).
6. **La luciole** — la Première traversée, qui rejoignait qui menait une expédition au bout — rejoint qui complète sa première salle du Cabinet.
7. **Les erreurs de l'Éclair n'entrent pas au carnet** — sa pièce est un composé de cinq questions récrites —, et l'écran le dit.

**Conséquence** : aucun ne reprend rien à personne. Le troisième se tranche sur les chiffres du calibrage, datés dans les barèmes ; le quatrième et le cinquième, en tablée.

*Fichiers : `shared/cabinet/bareme.ts`, `shared/hautsfaits.ts`, `shared/fonds.ts`, `shared/compagnons.ts`*

### Éclairer laisse toujours deux propositions
**Contexte** : au Détail, au Pari et à la Réplique, Éclairer efface une mauvaise proposition, deux au plus par étape (`EFFACES_AU_PLUS`) — « trois sur quatre répondraient à la place du joueur ». Mais la seconde étape de la Réplique n'a que trois personnes : une carte-bonus de force 2 ou 3 y effaçait deux noms, et laissait la réponse seule. La relecture du premier lot l'a relevé le 25 octobre 2026, avant qu'un jeu soit écrit.

**Décision** : Éclairer n'efface jamais au point de laisser moins de deux propositions (`PROPOSITIONS_LAISSEES`). Une seule règle le dit pour les trois jeux (`effacablesAuPlus`) : quatre titres, quatre réponses ou quatre mots en perdent deux ; les trois personnes de la Réplique, une. C'est l'intention de la conception, tenue partout : le propriétaire ayant délégué ces choix, le défaut pris est celui qui la respecte.

**Conséquence** : une étape éclairée laisse toujours un choix à faire ; un éclairage de plus, sur une étape qui n'a plus rien à effacer, se refuse (« Plus rien à éclairer dans cette manche », et au Pari et à la Réplique « à cette question » — « Ce jeu n'a plus rien à éclairer » jusqu'au 26 octobre 2026, qui se lisait sous « Éclairer · encore 2 » comme une contradiction : le refus vaut pour l'étape, la seconde question d'une manche du Pari ou de la Réplique s'éclaire encore, et le compteur vaut pour la partie) et ne se dépense pas. Rien de joué n'en change : aucun jeu n'était livré.

*Fichiers : `shared/cabinet/bareme.ts`, `shared/cabinet/pouvoirs.ts`*

### La Frise : les ancres jugent d'abord, puis les voisins ; un oubli compte deux erreurs
**Contexte** : la conception dit « un nouveau venu est faux si un voisin le contredit ; pas posé, il est une erreur ». La maquette comparait chaque nouveau venu à tout ce qui l'entoure : bien posé entre deux ancres, il tombait parce qu'un autre s'égarait au loin (`[1950, 1800, 1850, 1900, 2000]` : deux erreurs pour un seul égaré). Le premier jet du lot ne regardait que les deux voisins immédiats, et la relecture du 25 octobre 2026 l'a pris en défaut : deux nouveaux venus collés au bout de la frise, dans leur ordre, s'y couvraient l'un l'autre — une erreur au plus, ★★ et une pièce juste aux manches 2 et 3 sans rien savoir des ancres. Et laisser de côté celui dont on doute valait mieux que le poser : deux échangés font deux erreurs, un oubli une seule ; un jeton posé seul à la première manche rapportait ★ sans rien ranger. Un joueur qui ne savait rien faisait au moins cinq étoiles sur neuf à chaque partie, deux pièces justes.

**Décision** : les ancres jugent d'abord, de n'importe quel côté — elles sont la vérité affichée, leur année dite : un nouveau venu qu'une ancre contredit n'est pas entre les bonnes. Puis, entre les mêmes ancres, ses voisins, l'égaré mis de côté : deux échangés sont faux tous deux, un égaré collé à un nouveau venu bien posé ne le fait pas tomber. Un nouveau venu laissé de côté compte deux erreurs (`ERREURS_D_UN_OUBLI`), autant que la pire place — la sienne, et celle du voisin qu'il contredit : poser n'est jamais pire que s'abstenir. Le compter un seul ne se pouvait pas sans changer l'autre règle : si un oubli coûte une erreur et que poser ne doit jamais coûter plus, insérer `b` devant `a` dans `a, c` bien rangés ne coûte qu'une erreur — et deux voisins échangés n'en font plus qu'une, ce qui rend la première manche presque toujours juste au hasard. Rien de posé reste une manche sans réponse, `composee` NULL. La révélation dit à part les faux et les pas posés (« 1 erreur, 1 pas posé ») : « 2 erreurs » sous un seul événement marqué tromperait.

**Conséquence** : sans faute si et seulement si la frise est dans l'ordre ; un joueur qui ne sait rien fait de deux à six étoiles, 0,7 pièce juste par partie (4 000 parties simulées). Il reste ce que le barème de la conception implique : avec des vagues de deux et « deux erreurs ★ », une manche où les deux nouveaux venus sont posés ne descend jamais sous ★, et un joueur qui range au hasard fait cinq étoiles sur neuf plus d'une partie sur quatre — à trancher avant l'ouverture, comme un choix de produit, ce que le calibrage a fait le même jour : deux erreurs ne valent plus une étoile (plus bas). Aucune partie n'était jouée : rien ne se reprend.

*Fichiers : `shared/cabinet/jeux/frise.ts`, `shared/cabinet/bareme.ts`, `server/test/cabinet-jeux-images.test.ts`*

### La Frise : un ordre montré au hasard, et Éclairer qui laisse toujours un nouveau venu à placer
**Contexte** : la conception montrait les nouveaux venus d'une vague dans l'ordre de l'Expédition (`ordreMontre`, « jamais le bon »), et Éclairer y dévoilait l'année « du premier pas encore dévoilé ».

**Décision** : l'ordre montré est celui du battage, au hasard : sur une vague de deux, « jamais le bon », c'est toujours à rebours, et l'ordre se lirait sans rien savoir. Éclairer date tous les nouveaux venus d'une manche sauf un : datés parmi des ancres datées, ils se rangeraient seuls — comme le Mot mystère garde toujours une lettre à trouver, et Éclairer deux propositions ailleurs. Une manche qui n'en a plus qu'un à dater refuse l'éclairage, par la seule règle des refus.

**Conséquence** : un éclairage de plus se refuse sans se dépenser ; une vague d'un seul ne s'éclairerait pas, ce que la ligne des vagues dit dans les barèmes.

*Fichiers : `shared/cabinet/jeux/frise.ts`*

### Le calibrage retouche cinq barèmes ; la parade des parties libres n'est pas posée
**Contexte** : le calibrage sur le vrai code (`server/scripts/calibrage-cabinet.ts`, le 25 octobre 2026), au barème de la maquette, a trouvé neuf jeux qui ne se valaient pas : le Pari presque fermé à l'occasionnel (une commune 3,1 fois sur cent : trois manches gardées ne font que trois étoiles), la Frise près de deux fois plus généreuse que les autres à qui range au hasard (28,2 %), les Indices durs à l'occasionnel (21,2 %), l'Éclair qui le prenait de court à une manche sur neuf (11,1 %), et tout doré en trente jours au complétionniste, quand la maquette le voulait en mois. Il a mesuré aussi la condition du troisième choix délégué (plus haut) : avec son meilleur gardien, le complétionniste passait une série de 8 % à la minute, onze confettis à l'heure, le joueur au hasard de 13 %, huit — des chiffres du modèle d'avant, que la tablée du lendemain a trouvé faux : au modèle corrigé et au barème du 26 octobre 2026, le complétionniste reste 8 % sous la série (2,28 confettis la minute contre 2,48), et seul le joueur au hasard la passe, de 0,13 (« Les arbitrages de l'équilibre », plus bas ; les chiffres datés, [le calibrage du Cabinet](../reference/baremes.md#le-calibrage-du-cabinet)). Et aucune partie ne s'était encore jouée hors des bases jetables : la branche du Cabinet n'était pas fusionnée, le mode fermé en production.

**Décision** : cinq retouches, tranchées le même jour sous la délégation du propriétaire. Garder vaut deux étoiles au Pari (`ETOILES_DU_PARI`), et ses mots le disent au nombre du barème (« Étoiles gardées »), d'une seule source qui les accorde, que l'annonce, le jeu et les boutons de la page lisent (`MOTS_DU_PARI`, `shared/cabinet/jeux/regle.ts`) : l'accord se décidait à deux endroits, et la conception dictait encore « Garder ★ » à l'écran. Deux erreurs ne valent plus une étoile à la Frise (`ERREURS_DE_LA_FRISE` à 0, 1 et 1), et l'annonce tait le palier que plus rien n'atteint (« sans faute ★★★ · une erreur ★★ », jamais « deux à une ★ »). À la première manche, sans ancre, une seule erreur ne se peut pas — deux voisins dans le désordre sont faux tous deux, un oubli en compte deux — : elle se joue tout ou rien, et deux voisins échangés, qui y valaient ★, n'y valent plus rien ; ★★ ne s'atteint qu'aux manches 2 et 3, parmi des ancres. C'est la manche que le hasard réussissait le mieux, et les chiffres du calibrage, qui joue le vrai pli, en tiennent compte. Un indice de plus à chaque étoile des Indices (`INDICES_DES_ETOILES` à 3 et 4). L'Éclair à 55 secondes. Les dorures doublées, le double divisé par deux. **La parade des parties libres** — la juste à zéro au-delà de la cinquième libre du jour — **n'est pas posée** : une bonne réponse entrerait au carnet comme une erreur, les missions de bonnes réponses la perdraient, et tout cela pour un surplus que les trente départs à l'heure bornent, mesuré sur des temps de geste posés sans mesure. **La version du départ reste la première** (`VERSION_DU_DEPART`) : aucune partie ne la portait hors des bases jetables, rien n'était à relire sous l'ancienne règle ; la version 1 se fige à la première mise en préproduction, et les départs écrits en dur des tests suivent la règle neuve.

**Conséquence** : à l'occasionnel, les neuf jeux ouvrent une commune de 24,6 % (le Pari) à 86,7 % (la Frise) ; au hasard, aucun ne passe le Détail (15,9 %), et la Frise tombe à 12,2 %. Tout dorer prend 41,5 jours au complétionniste, 61 au moyen, 193 à l'occasionnel ; tout posséder ne bouge qu'à deux jours près, sauf au joueur au hasard, que la Frise ne nourrit plus (95 jours, 70,5 avant). Aucun confetti de plus au Pari : qui joue pour eux parie toujours, et des étoiles gardées ne sont pas une pièce. Les Indices, eux, paient plus : leur pièce juste (★★) passe de trois à quatre au compte — un indice puis une erreur la font désormais —, 1,24 pièce juste par partie à l'occasionnel au lieu de 0,81, 1,81 au complétionniste au lieu de 1,13, soit 0,44 et 0,96 confetti la minute au lieu de 0,27 et 0,61 : toujours le moins payant des neuf jeux. Le meilleur jeu de chacun ne change pas (le Pari, le Détail au hasard), ni donc la condition du troisième choix délégué ; au musée, le moyen, le bon et le complétionniste gagnent un confetti de plus par jour (26, 13 et 28). La parade se revoit après la tablée, si elle mesure le surplus plus fort ; la première manche de la Frise, tout ou rien, aussi, si elle s'y sent trop dure. Dès la préproduction, un barème de manche retouché monte la version du départ et garde l'ancienne règle sous la sienne (« Le chrono se fige au départ ; une version de départ ne quitte jamais la liste »). Les chiffres, avant et après : [le calibrage du Cabinet](../reference/baremes.md#le-calibrage-du-cabinet).

*Fichiers : `shared/cabinet/bareme.ts`, `shared/cabinet/jeux/regle.ts`, `shared/cabinet/jeux/pari.ts`, `server/scripts/calibrage-cabinet.ts`, `server/test/cabinet-jeux-images.test.ts`*

### Les leurres du Détail : la fenêtre la moins vue de quatre tableaux qui se suivent dans le temps, et le bon au hasard parmi eux
**Contexte** : la tablée du 25 octobre 2026 (axe 9) a mesuré un Détail qui se gagnait sans regarder l'image. Les trois leurres se tiraient parmi les cinq plus proches voisins en années du bon : il était le seul des quatre dont les voisins contenaient toujours les trois autres — qui savait les années du catalogue, que chaque révélation dit, répondait juste une fois sur deux, et quatre fois sur dix aux seules années des quatre titres, le plus au centre. Et le bon se tirait jamais vu d'abord, puis le plus anciennement vu, quand seul lui s'écrit vu : qui se souvenait des tableaux nommés répondait juste 78 fois sur cent à sa trentième partie. Une première correction — une fenêtre de quatre autour du bon, prise dans les tableaux de sa fraîcheur — n'a tenu qu'un tour du catalogue (la relecture du 26 octobre 2026) : les cent révélés, le bon restait le plus anciennement vu des quatre, et qui notait l'ordre de ses révélations répondait juste à coup sûr dès sa trente-quatrième partie ; la file des jamais vus fondait, ses bouts désignaient le bon (41 % aux dernières parties du premier tour) et ses quatre titres s'écartaient d'un siècle et demi ; un titre déjà proposé dans la partie y revenait en leurre, jamais en réponse.

**Décision** : la fenêtre d'abord, le bon ensuite, au hasard (le 26 octobre 2026). Les quatre titres sont quatre tableaux consécutifs dans l'ordre du temps, pris dans tout le catalogue hors des titres que la partie a déjà proposés (`fenetresDuDetail`) ; la fraîcheur choisit la fenêtre — la jamais vue d'abord, puis la plus anciennement vue, une fenêtre étant vue à la dernière fois que l'un de ses quatre l'a été (`tirerUnDetail`) — ; le bon se tire parmi ses quatre (`detailDUneFenetre`). `VOISINS_EN_ANNEES`, que plus rien ne lisait, a quitté le barème et sa ligne des barèmes le même jour.

**Conséquence** : chacun des quatre est le bon une fois sur quatre, quoi qu'on sache d'eux — leurs années, ce qu'on en a vu et quand, ce que la partie a déjà proposé. Sur le vrai tireur, cent parties de suite, chaque joueur sans savoir des deux tablées et de la relecture retombe entre 23,7 et 26,5 %, au premier tour du catalogue comme aux suivants (`cabinet-jeux-images.test.ts` les rejoue). Les époques restent voisines d'un bout à l'autre : quinze ans en moyenne entre le plus ancien et le plus récent des quatre — douze avec la règle d'avant —, plus d'un siècle deux fois sur cent, dans le creux du XVIIIᵉ siècle, où le catalogue n'a que quatre tableaux.

Le prix, que le propriétaire peut trancher autrement : la découverte. Le bon n'est plus le jamais vu, il ne l'est qu'avec ses trois voisins. Après trente-trois parties, soixante-douze tableaux ont été la réponse (quatre-vingt-dix-neuf avec la règle d'avant), quatre-vingt-douze après soixante-six ; un tableau revient comme réponse soixante-neuf manches après d'ordinaire, vingt-six au plus tôt sur deux cents joueurs de cent parties, et rien de vu ces sept jours tant qu'une fenêtre n'en a pas. Les deux bouts du temps, qui tiennent dans moins de fenêtres, sont la réponse deux fois moins souvent : les Époux Arnolfini (1434) et American Gothic (1930) le sont pour la première fois vers la cent soixantième manche — en leurre bien avant. L'autre voie, mesurée : la fenêtre prise dans une réserve des cinquante tableaux les moins vus en fait découvrir quatre-vingt-six en trente-trois parties, mais écarte les époques — dix-huit ans d'écart médian, plus d'un demi-siècle une fois sur six, contre neuf ans et une fois sur quatorze — et demande un barème de plus. Le plan figé d'une partie garde ses titres, et le pli ne relit pas la règle : aucune version du départ ne monte. Miser, dont la loterie des épiques venait de ces leurres au Détail, se tranche ensuite (`BONUS_DE_MISE`).

*Fichiers : `shared/cabinet/jeux/detail.ts`, `server/src/core/cabinet/tirages/detail.ts`, `server/test/cabinet-jeux-images.test.ts`*

### Les arbitrages de l'équilibre : une partie ne compte que ce qu'il a répondu, la marche suit l'enjeu, et la version du départ ne monte pas
**Contexte** : la tablée du 25 octobre 2026 (`retours/2026-10-25/synthese.md`, axes 9 à 11) et le calibrage corrigé le lendemain ont laissé des tensions au propriétaire, qui a donné carte blanche à l'orchestrateur le 26. Quitter rapportait : une partie quittée d'emblée payait ses quatre poussières (`POUSSIERE_MIN`), Protéger relevait la manche quittée — une étoile sous Prudence, quand « Quitter ? » promettait les étoiles déjà gagnées —, et une visite commencée puis quittée chaque jour tenait la série jusqu'au Scarabée. La pause de « Quitter ? » vendait trente secondes de recherche par manche. Une épique tirait les marches et les frises d'une commune, et 47 % de la base n'apparaissait jamais au Pari, à l'Éclair, au Mot mystère ni au Filet ; le leurre de l'Éclair, tiré au hasard, se voyait faux (29 sur 29 à la tablée) ; les Indices, élargis la veille sur un modèle faux, se faisaient à 8,75 étoiles sur neuf. Miser à la force 3 faisait d'une manche parfaite du Détail les sept étoiles d'une épique, une loterie que ses leurres corrigés n'avaient pas fermée. Trois zones d'Éclairer gagnaient une commune 91 fois sur cent à l'Épingle sans rien savoir. Et la visite remplissait les neuf salles à la fois : l'occasionnel attendait son premier gardien au 33ᵉ jour et demi.

**Décision** : sept arbitrages, le 26 octobre 2026.
1. **La pause de « Quitter ? »** à dix secondes par manche (`PAUSE_MAX_MS`), le temps de lire la confirmation ; le voile reste. Figée au départ avec le chrono : une partie commencée garde les siennes.
2. **Une partie ne compte que ce qu'il a répondu** — une pièce dont le choix n'est pas nul (`pieceRepondue`, `laPartieARepondu`). Protéger ne relève qu'une manche tranchée par une réponse, ou expirée après une réponse, jamais une manche quittée ni expirée sans réponse (`mancheProtegee`) ; le plancher de la poussière ne se paie qu'à une partie répondue ; la série — et le Scarabée — ne compte une visite ou une chasse qu'à sa première manche répondue, au jour de son départ, écrite par le lot du geste qui la tranche (`lotDuGeste`, `jourCompte` ; la même règle en mémoire, `serieApresUnJour`), plus par celui du départ. Le Filet laissé sans un geste ne se lance pas (tranché le 26 octobre 2026, après la seconde tablée) : la page ne lance à l'échéance que ce qu'il a formé — un cran, un grand pas, le curseur glissé, la taille du filet (`LocalDuFilet.touche`) —, et sinon n'envoie que la réponse vide, comme l'Épingle sans épingle ; le pli la juge « Pas de lancer », pas « répondue », et la révélation dit pourquoi (« Le temps a filé sans que tu touches à ton filet : il n'est pas parti. ») — la règle d'avant le lançait, et qui laissait le curseur là où il croyait la réponse l'aurait appris sans qu'on le lui dise. Le lancer du milieu, qu'elle envoyait d'elle-même, comptait « répondu » : une chasse laissée ouverte une manche puis quittée tenait la série et payait son plancher, et trente jours ainsi réveillaient le Scarabée sans une réponse choisie ; la page fermée, le même joueur n'avait rien — ce que la partie rapportait dépendait de l'écran resté allumé. Page ouverte et page fermée donnent désormais la même partie, sans rien changer au serveur. « Lancer le filet » touché d'emblée reste un lancer — un choix, comme un toucher au hasard à chaque jeu, que la règle ne ferme pas : elle ferme le « Quitter » d'emblée et l'attente.
3. **La marche suit l'enjeu** (`MARCHES_DES_ENJEUX`) : une épique et une partie pour dorer ajoutent le difficile à la première question du Pari, à l'Éclair, au Mot mystère et au Filet ; une commune, une rare, une maudite, une partie libre restent faciles ou moyennes. La question du pari reste plus haute que la première — experte après une difficile —, sans quoi « une question plus difficile » mentait. Une épique tire une Frise serrée (`ECART_D_UNE_FRISE_EPIQUE`, `estUneFriseSerree`) avant toute autre. Le leurre d'une affirmation fausse est la mauvaise que la campagne choisit le plus (`JournalDesReponses.leurresChoisis`, sur les réponses que la mesure lit), au hasard sans rien de choisi. Les Indices à deux et quatre (`INDICES_DES_ETOILES`). Le Pari et le Mot gardent leurs règles.
4. **Miser** à +3 à la force 3 (`BONUS_DE_MISE` `{ 1: 2, 2: 3, 3: 3 }`) : la manche misée parfaite ne fait plus seule une épique.
5. **Éclairer à l'Épingle** : le centre de la zone à 120-294 km du lieu, la zone de 300 km, son rayon figé dans le tirage avec le décalage (`DecalageDeLaZone.rayonKm`) — sur le calibrage dont le joueur sans savoir lit la terre et la couronne.
6. **Chaque jour, une case de la visite vise la salle du prochain gardien** tant qu'il en reste un : la dernière, si aucune autre ne l'a fait, au même tirage sur moins d'œuvres (`visiteDuJour`). Le prochain gardien s'y lit à minuit — un premier gardien qu'une salle complétée depuis a réveillé dormait encore. Mais d'un gardien qui veille sur une salle complétée depuis minuit, la règle ne sait pas s'il dormait à minuit ou veillait déjà, venu d'ailleurs : la relecture du même jour a trouvé que l'achat de la dernière œuvre du Rempart, le Phénix d'une expédition en main, faisait passer la dernière case vers elle — une case qui promettait une œuvre neuve devenait « pour dorer » celle qu'il venait d'acheter. La visite se fige donc aussi à la première dépense du jour et à la fin d'une partie d'un jour d'avant, sous le même aller-retour (`instructionQuiFigeLaVisite`) : tout lot qui fait entrer une œuvre après minuit la fige d'abord. Reste qu'un légendaire venu d'ailleurs dans la journée, avant tout lot — un palier —, la change encore : la case qui visait sa salle ne lui servait déjà plus.
7. **Aucune version de départ ne monte** (`VERSION_DU_DEPART` reste 1) : rien ne s'était joué hors des bases jetables, et la version 1 se fige à la première mise en préproduction. Les départs écrits en dur des tests suivent la règle neuve ; un départ de l'Épingle sans rayon ne se relit plus, ce qu'aucune partie hors des bases jetables ne portait. Les bases des tablées sont jetables, comme celles des tests : les deux tablées des 25 et 26 octobre n'ont joué que sur elles, et la branche du Cabinet n'était fusionnée nulle part (la relecture des régressions du 26 l'a vérifié) — une partie v1 écrite avant l'ouverture n'existe pas ailleurs, et ne se relira jamais. Dès la première mise en préproduction, la v1 est figée : toute retouche du pli ou de la lecture monte `VERSIONS_DU_DEPART` et garde la règle d'avant sous la sienne (« Le chrono se fige au départ ; une version de départ ne quitte jamais la liste »). Les retouches de Protéger du 26 octobre 2026 — la manche ratée, la manche gardée (plus bas) — sont les dernières à s'en passer.

**Conséquence** : quitter d'emblée ne rapporte rien — ni étoile, ni poussière, ni jour de série — et « Quitter ? » le dit (`siTuQuittes`) ; rien ne change à qui répond. Au calibrage ([le calibrage du Cabinet](../reference/baremes.md#le-calibrage-du-cabinet)) : l'occasionnel gagne toujours ses communes, de 21,2 % (les Indices) à 85 % (la Frise) ; les épiques et les parties parfaites des quatre jeux de la base se font plus rares au fort (l'Éclair vers l'épique, 52,6 % au complétionniste contre 83,2) ; qui ne sait rien et éclaire trois fois gagne une commune 31,9 fois sur cent à l'Épingle, et la zone le rapproche d'une étoile par manche ; le premier gardien de l'occasionnel arrive au 21ᵉ jour, au 7ᵉ au complétionniste ; seul le joueur au hasard passe encore la série, de 0,13 confetti la minute. Le modèle ne joue ni la pause, ni une partie quittée, ni le leurre, ni la Frise serrée — il range les années à une erreur proportionnée à l'étendue de la frise : la tablée suivante en jugera (elle l'a jugé le soir même : plus bas, « Protéger relève une manche ratée d'une étoile, jamais une manche gardée »). La lecture du journal des réponses porte désormais le texte d'une mauvaise réponse choisie : ses tranches gardées d'avant ne se relisent plus, et le premier réveil relit le journal en entier, une fois (`VERSION_DES_TRANCHES`, règle `campagne.md`). Le calibrage retente une visite manquée par sa case, comme la page : la forme qui nommait l'œuvre (`RetenteDuCalibrage`) est partie, et la règle des départs ne lit plus que ce que la page peut envoyer.

*Fichiers : `shared/cabinet/bareme.ts`, `shared/cabinet/partie.ts`, `shared/cabinet/pouvoirs.ts`, `shared/cabinet/musee.ts`, `shared/cabinet/jeux/{eclair,epingle,frise,pari}.ts`, `server/src/core/cabinet/{ecriture,magasin}.ts`, `server/src/core/cabinet/tirages/`, `server/src/core/journalDesReponses.ts`, `server/scripts/calibrage-cabinet.ts`*

### Protéger relève une manche ratée d'une étoile, jamais une manche gardée ; le calibrage situe une année en années, et déduit le mot dès le deuxième essai
**Contexte** : la seconde tablée, le 26 octobre 2026 (`retours/2026-10-26/synthese.md`, axes 5, 6 et 9), et le calibrage du même jour. Protéger à la force 3 relevait une manche ratée de deux étoiles : avec une manche juste au hasard, elle faisait les cinq d'une commune, et le joueur au hasard gagnait sous le Phénix une commune du Détail 57,8 fois sur cent au calcul, 42,7 à la Réplique, 32,8 à l'Éclair — au-delà de la borne d'une sur trois qui venait de fermer Éclairer 3 à l'Épingle et Miser 3 au Détail ; et une carte Protéger de force 3 s'obtient sans rien savoir, le Scarabée au trentième jour de série. Prudence relevait une manche gardée au Pari à trois étoiles : trois manches gardées faisaient les sept d'une épique sans un seul pari, et dans la manche où elle servait, garder battait parier. La page disait de Protéger « Ta première manche imparfaite gagne des étoiles, si tu y as répondu » — une première manche laissée au chrono semblait faire perdre la carte, quand le pli relevait la suivante —, de Prendre son temps « +10 s à chaque question » — l'Éclair n'en donne que dix pour ses cinq affirmations —, et sous « Éclairer · encore 2 », « Ce jeu n'a plus rien à éclairer ». À la Frise, Échange emporté, l'annonce disait « Changer ne sert pas à la Frise », puis « T'en servir ôte le cadre doré ». Et le modèle du calibrage se trompait deux fois : il situait une année inconnue à un quart de l'étendue de la frise — une frise serrée y devenait plus facile, et celle d'une épique n'y avait aucune prise —, et ne déduisait jamais le Mot avant le troisième essai, ni jamais au hasard, quand les six manches jouées sans savoir à la tablée l'ont toutes trouvé, l'une au deuxième essai.

**Décision** : une manche ratée ne gagne qu'une étoile, à toute force, jamais plus qu'une manche imparfaite (`BONUS_D_UNE_MANCHE_RATEE`) ; imparfaite, elle garde le bonus de sa force. Le pli dit à Protéger les manches gardées comme il lui dit les répondues — une manche tranchée dont l'état est resté au choix, le moule laissant l'état d'avant le geste qui tranche (`gardee`, `etoilesDesManches`) — : Protéger relève la première manche imparfaite, répondue et pas gardée ; Garder est un choix, pas une manche imparfaite. La phrase de Protéger est la règle du pli prise au mot : « Ta première manche imparfaite où tu as répondu gagne des étoiles ; au Pari, une manche gardée ne compte pas » — les règles et la fiche d'une œuvre ou d'un gardien la lisent, qui ne savent pas à quel jeu on joue ; l'annonce d'un jeu la dit sans ce qui ne vaut qu'à un autre (`ditALAnnonce`), et la ligne de sa force dit ce qu'il fait là : au Phénix, « +2 étoiles, une seule à une manche ratée » ; au Pari, à toute force, « +1 étoile à une manche ratée ; une manche gardée ne compte pas » — une manche du Pari vaut zéro, deux — gardée — ou trois : il n'y relève qu'une ratée, et l'annonce du Pari promettait au Phénix deux étoiles qu'aucune partie ne donne. Prendre son temps dit « par manche », ou « à chacune de ses deux questions » au Pari et à la Réplique (`JEUX[jeu].etapes`, écrit à la main pour que la page ne tire pas les règles, relu contre elles) ; sa phrase le redit partout, sauf à l'annonce. Le refus d'Éclairer nomme l'étape : « Plus rien à éclairer dans cette manche », et au Pari et à la Réplique « à cette question » — au Pari, il se lisait au moment de choisir entre garder et parier, quand la question du pari s'éclaire encore. Une carte-bonus qui ne sert pas à ce jeu (`sertA`) ne dit ni ce qu'elle ferait, ni ce qu'elle ôterait. Aucune version du départ ne monte (l'arbitrage 7, plus haut : les bases des tablées sont jetables) — c'est la dernière fois. Au calibrage, une année inconnue se situe à vingt-cinq ans près au joueur moyen (× e^(−0,3θ) selon sa force), quelle que soit la frise ; le mot se déduit du deuxième au cinquième essai, et le joueur au hasard le déduit à la chance du moyen, puisqu'il lit les couleurs.

**Conséquence** : au hasard, Protéger 3 ne gagne plus une commune du Détail que 22 fois sur cent, autant que sans carte (62 avant), de la Réplique 36 (45 ; 32,3 % au calcul), de l'Éclair 18 (32) ; Prudence n'en bouge pas, et un pari perdu sous le Phénix revaut une étoile : le pari retrouve son risque. Une manche gardée ne se relève plus : l'épique du Pari de l'occasionnel, avec les œuvres de départ, passe de 2,9 à 1,9 %, sa commune de 62,8 à 62. Le modèle relu fait la frise ordinaire plus généreuse encore (90,1 % de communes à l'occasionnel, 85 avant ; 41,9 % de parties parfaites, 16,9 avant), la serrée d'une épique plus dure — 13,8 % de parties parfaites à l'occasionnel, 21,2 au moyen, contre 41,9 et 47,8 sur toute frise —, et ne change rien à la tablée ni au hasard : une frise serrée à tout enjeu, tirée au départ sans version, ramènerait la commune de l'occasionnel à 80,5 %. C'est un choix laissé au propriétaire, qui demande d'abord assez de frises serrées pour sept jours sans redite. Au Mot, le joueur au hasard fait une commune 10,7 fois sur cent (zéro au modèle d'avant) ; le barème du Mot ne bouge pas tant que la préproduction n'a pas mesuré la déduction (`ESSAIS_DES_ETOILES` à 1, 3 et 5 si elle confirme deux étoiles pour qui ne sait pas, sous une version du départ). Reste une loterie, à l'épique, que ce soir n'a pas ouverte et ne ferme pas : au Détail, deux tableaux devinés au premier coup d'œil et une ratée relevée font sept étoiles — le joueur au hasard gagne une épique 15 fois sur cent sous Protéger, à toute force, Prudence comprise, une œuvre de départ, contre 1 sans carte ; plus que Miser 3 (11), dont la loterie a été fermée, et le double de l'occasionnel sans carte (7). La fermer, ce serait ne plus relever une ratée — et au Pari, où Protéger ne relève plus qu'une ratée, la carte ne servirait plus. Une tension laissée au propriétaire ; d'ici là, `cabinet-calibrage.test.ts` la borne à ce que la même chance fait sans carte, une commune. Les chiffres : [le calibrage du Cabinet](../reference/baremes.md#le-calibrage-du-cabinet).

*Fichiers : `shared/cabinet/bareme.ts`, `shared/cabinet/pouvoirs.ts`, `shared/cabinet/partie.ts`, `shared/cabinet/jeux/regle.ts`, l'annonce d'une partie (retirée avec la traversée), `server/scripts/calibrage-cabinet.ts`, `server/test/cabinet-pouvoirs.test.ts`, `server/test/cabinet-calibrage-modele.test.ts`*

### L'Explorateur compte les salles complètes du Cabinet
**Contexte** : le trophée L'Explorateur comptait le niveau d'explorateur de l'Expédition (4, 7, 10), relu à chaque page du profil et chaque fin de partie de la renommée de toutes ses expéditions — quatre lectures qui grandissaient avec elles —, et s'est gagné en production dès le 19 octobre 2026, avec les rencontres. Le départ de l'Expédition se fermant à l'ouverture du Cabinet (`EXPEDITION_REMPLACEE`, qui vaut encore `false`), il n'y monterait plus ; la proposition du Cabinet voulait ses paliers « relus aux salles complètes (une, trois, six) », et ses détenteurs gardés.

**Décision** : le 26 octobre 2026, sa clé reste, sa mesure change : les salles complètes du Cabinet, toutes leurs œuvres à lui, celles de départ comprises (`StatsDeCampagne.salles`), à 1, 3 et 6. Le Cabinet les tire de ses œuvres dans le lot même des paliers de la campagne (le crochet `statsEnPlus` de sa porte, `ChampsDuCabinet`), jamais de sa mémoire, que la fin d'une partie n'a pas encore mise à jour quand les paliers se rangent ; la renommée sort de ce lot. Il ne se compte et ne se décerne que là où le Cabinet s'ouvre (`ProfileStore.cabinet`, posé par le serveur comme `rencontres` l'était) : un serveur fermé ne branche pas le crochet. Il ne s'y cite qu'à qui en a un palier rangé : ses paliers gagnés au niveau d'explorateur restent, partout, et sa piste les montre acquis au-dessus de sa jauge — un palier validé ne se perd jamais, ni de vue. Sa fiche mène au Cabinet, pas à une série — et nulle part là où le Cabinet est fermé (`cabinetIci`). Rien ne se convertit : ce qu'il a, il le garde, et ce qu'il gagnera vient des salles, comme chacun repart à zéro au Cabinet (la décision du propriétaire, plus haut).

**Conséquence** : une lecture de quatre-vingt-quatre lignes au plus, par la clé du profil, à la place de quatre qui grandissaient. `VERSION_BAREME` ne bouge pas : une mesure changée ne durcit ni un légendaire ni la courbe, et ne paie rien de soirée. Un achat qui complète une salle ne range pas le palier sur-le-champ — la porte de la campagne ne range ses paliers qu'à la fin d'une partie — : il tombe à la fin de la partie suivante, de la campagne ou du Cabinet. Livré en production avant l'ouverture du Cabinet, ses détenteurs le gardent sous les yeux, à son métal ; mais d'ici l'ouverture, personne ne l'y fait plus monter — ni les expéditions, dont le départ y reste ouvert, ni le Cabinet, qui n'y répond pas. Mieux vaut donc l'y livrer avec l'ouverture, ou après ; `expedition-codex.test.ts` démarre la production telle que le code la démarre, et garde les deux cas.

**Depuis le 31 octobre 2026** : `EXPEDITION_REMPLACEE` vaut oui — l'Expédition effacée, le Cabinet ouvert en production le même jour. Et la piste a encore changé de mesure le 1er novembre 2026 : la traversée avait remplacé le musée, plus une salle ne se complétait, et L'Explorateur compte les traversées gagnées, à 1, 5 et 15 (« La page « Cabinet » de l'album, et L'Explorateur aux traversées gagnées », plus bas). Sa clé reste, ses paliers d'avant aussi.

*Fichiers : `shared/hautsfaits.ts`, `shared/profil.ts`, `shared/trophees.ts`, `client/src/components/AlbumDesTrophees.tsx`, `server/src/core/campagne.ts`, `server/src/core/porteDeLaCampagne.ts`, `server/src/core/cabinet/{tables,magasin}.ts`, `server/src/auth/profiles.ts`, `server/src/server.ts`*

### La tour : une montée d'étage en étage, faite des parties du Cabinet, en 3D
**Contexte** : le jour de l'ouverture, le propriétaire rapporte les retours des premiers joueurs : « à partir du moment où ça dépasse d'un écran, il faudrait mettre certains éléments dans des pages annexes, notamment l'accueil » ; « on aime bien tous les mini-jeux, mais il manque le monde aventure — garder une progression et monter étage en étage » ; « l'essentiel de pourquoi le faire, qu'est-ce qu'on gagne, n'y est pas ». Il demande d'itérer sur le Cabinet, pas de le refaire. Trois maquettes jouables le même jour — une carte à étoiles, une montée à portes et à cœurs, puis la même en 3D sur les vraies peintures — ; à la dernière, « une seule question par étage, ça ne fait pas beaucoup », d'où trois manches par porte ; puis « on peut passer au code ».

**Décision** : le 31 octobre 2026, l'entrée du Cabinet devient la tour (`shared/cabinet/montee.ts`, `Tour.tsx`) : neuf étages, un par salle, une porte à choisir à chacun, et derrière elle **une partie du Cabinet telle qu'elle existe** — neuf jeux, trois manches, la carte-bonus, le seuil figé —, sous une origine de plus (`montee`, la version 2 du départ). Une porte ouverte au seuil donne ce qu'elle montre : son œuvre — gagnée par la fin même d'une partie, sans une ligne de plus —, un cœur, ou les étoiles de l'étage doublées ; fermée, elle coûte un cœur, sur trois. La montée ne s'écrit pas : elle se relit des parties du jour, chacune son étage figé dans son départ, comme la visite se relit du musée ; seul le record s'écrit (`cabinet_records`), à la fin de la partie qui le bat. Les portes se tirent de la graine secrète de la visite, et montrent l'œuvre qu'elles gardent, peinte et nommée : le cadre vide du musée la tait toujours, la porte répond à « qu'est-ce qu'on gagne ? ». La tour se dessine en 3D (three.js, la dépendance que le propriétaire a acceptée — « quitte à ajouter des dépendances » —, chargée à la demande), et tient en 360 × 640 ; le musée d'avant, la visite, les chasses, les jeux libres et la poussière d'or restent, sur leur page à part (`#musee`).

**Conséquence** : une porte ne paie pas de poussière ; la tour paie en œuvres, jusqu'à neuf par montée, sans plafond de montées par jour hors de celui des départs (`DEPARTS_PAR_HEURE`) — à mesurer, avec le calibrage, si le musée se remplit trop vite. Une montée vit un jour : minuit la clôt, et la suivante repart du premier étage. Les amis et leurs records, que la maquette montrait, ne sont pas construits : ils demandent une liste d'amis que le Cabinet n'a pas. Le second gardien de chaque salle se réveille toujours aux cadres dorés, que seule la page du musée sait encore donner.

*Fichiers : `shared/cabinet/{montee,musee,partie,lecture,vues,bareme}.ts`, `server/src/core/cabinet/{magasin,tables,ecriture,vue}.ts`, `client/src/views/cabinet/{Tour.tsx,TourEn3D.ts,Annonce.tsx,ecrans.ts}`, `client/src/views/CabinetApp.tsx`, `server/test/cabinet-{montee,tour}.test.ts`*

### Le Cabinet en quatre pièces, et moins de texte
**Contexte** : la tour en ligne, le propriétaire y revient le même jour : le compte des œuvres, posé sur la scène, passait sur le nom d'un étage ; « est-ce qu'on pourrait avoir une barre de menu en bas comme on a à l'accueil ? » ; « je trouve ton musée incompréhensible, pareil pour les gardiens. Et on ne sait pas à quoi sert le jeu. Il y a trop de texte partout » — avec la permission de « déconstruire certaines choses faites en design ».

**Décision** : une barre de quatre pièces au bas de chaque écran du Cabinet, comme celle de l'accueil — la tour, ton musée, les gardiens, « Jouer » (`Barre.tsx`) —, jamais sous une partie. La tour d'un bord à l'autre, son titre sur la nuit et rien d'autre, et à l'arrivée le but en trois images : ouvre une porte, gagne l'œuvre qu'elle garde, réveille le gardien de sa salle, « ton avatar légendaire ». Ton musée ne dit plus que ce qu'il possède — deux chiffres en grand, le prochain gardien, et chaque salle en cimaise, ses peintures et ses cadres vides, dans l'ordre des étages de la tour ; la visite, les jeux libres, tes murs, la série, les chasses et les règles passent sous « Jouer ». Les gardiens se rangent par salle, ses deux côte à côte, ce qui réveille chacun en trois mots ; la phrase entière reste sur sa fiche. La bienvenue s'est tue : le but de la tour la remplace.

**Conséquence** : la page a une adresse de plus (`#jouer`), et la fin d'une partie de la visite ou d'une partie libre ramène toujours au musée, où sa peinture paraît — la visite est à un toucher, sous « Jouer ». Rien ne change au serveur ni aux règles. La caméra de la tour regarde sous le titre (`setViewOffset`), et le nom d'un étage s'y efface : ce qui s'ajoute à la scène va dans le panneau, sous elle.

*Fichiers : `client/src/views/cabinet/{Barre,Jouer,Musee,Gardiens,Tour}.tsx`, `client/src/views/cabinet/{TourEn3D,ecrans}.ts`, `client/src/views/CabinetApp.tsx`, `client/src/styles.css`, `server/test/cabinet-{ecran,tour}.test.ts`*

### La traversée : trois actes, trois gardiens, un légendaire au bout
**Contexte** : le 31 octobre 2026, le soir même de la tour et des quatre pièces, le propriétaire : « ça fait plusieurs semaines que l'on est sur le Cabinet des curiosités / Expédition et que ça ne me convient pas ». Il veut « faire des parties, chacune différente », sur une carte en 3D où l'on choisit son chemin — des jeux et des thèmes différents —, en trois actes et contre trois gardiens, trois cartes choisies parmi dix au départ, de l'or pour les bonnes réponses, des marchands, des cœurs à racheter, et un légendaire à choisir au bout ; « on enlève le trop-plein de toutes les cartes, la collection etc. C'est trop pour l'utilisateur, il faut que l'on revienne à quelque chose de très simple » — sans nouveau mode : le Cabinet, modifié. Un état des lieux, puis une maquette jouable (`retours/2026-10-31/la-partie.md`) ; sur elle, « il ne faut pas choisir de carte pendant le jeu, uniquement améliorer les cartes que l'on a choisies au début ».

**Décision** : la page du Cabinet n'est plus que la traversée (`shared/cabinet/traversee.ts`, `client/src/views/cabinet/Traversee.tsx`) : ses trois gardiens tirés au départ, trois cartes à choisir parmi dix — les seules du voyage, que le coffre, le gardien vaincu et le marchand améliorent —, puis la carte des trois actes, tirée une fois et figée, chaque chemin un jeu sur un thème. Chaque étape se joue en **une partie du Cabinet telle qu'elle existe** — neuf jeux, trois manches, son pli, son chrono, ses pouvoirs —, sous une origine de plus (`traversee`, la version 3 du départ), ses cartes à la place de la carte-bonus. La traversée ne juge aucune manche : le serveur écrit à son journal les étoiles naturelles de l'épreuve finie (`conclure`), et elle en tire l'or, les cœurs perdus, les coups au gardien. Son état est un pli pur de son départ et de ses gestes (`etatDeLaTraversee`), comme une partie ; deux tables à elle (`cabinet_traversees`, `cabinet_traversee_gestes`), chaque geste un lot gardé (D9). Le légendaire choisi parmi les gardiens vaincus se range sous `#cabinet`, la voie de son gardien, comme un gardien réveillé au musée (invariant 22). Le musée, la tour, la barre, la visite, les chasses, la poussière et leurs écrans quittent la page ; la carte en 3D reprend three.js, chargé à la demande.

**Conséquence** : rien ne s'efface : les routes du musée répondent encore, ses tables et son étagère restent — un gardien réveillé l'est toujours. Une partie du musée qui attendait encore se quitte à la première épreuve : une à la fois. L'accueil dit la traversée en route, de la mémoire seule, comme il disait le musée. Ses chiffres vivent dans `shared/cabinet/bareme.ts`, chacun sa ligne des barèmes ; une traversée se relit à la version de son départ (`VERSIONS_DE_LA_TRAVERSEE`). Effacer le code et les tables du musée, comme l'Expédition, reste un lot à part, à décider avec le propriétaire.

*Fichiers : `shared/cabinet/{traversee,partie,lecture,pouvoirs,bareme,vues}.ts`, `server/src/core/cabinet/{magasin,tables,ecriture,vue}.ts`, `server/src/cabinet.ts`, `client/src/views/cabinet/{Traversee.tsx,TraverseeEn3D.ts,Monnaies.tsx,Partie.tsx}`, `client/src/views/CabinetApp.tsx`, `server/test/cabinet-traversee.test.ts`, `server/test/cabinet-traversee-routes.test.ts`*

### Le Quiz : des questions classiques, sur tous les thèmes de la base
**Contexte** : le 1er novembre 2026, le lendemain de la traversée, le propriétaire : « j'aimerais aussi avoir des questions classiques sur des thèmes type QCM, mais avec tous les thèmes disponibles que l'on a — voir aussi les catégories etc. — pour donner de la diversité ». Les neuf jeux tiraient la base sur ses douze catégories ; ses sujets (les animaux, les années 80, Harry Potter, le Japon…) et ses rubriques (le football, les desserts) ne se jouaient qu'en campagne.

**Décision** : un dixième jeu, le Quiz (`shared/cabinet/jeux/quiz.ts`) — quatre QCM d'un même thème par manche, quatre justes ★★★, trois ★★, deux ★, en 80 secondes —, qui joue comme l'Éclair : les questions arrivent ensemble, la page les envoie ensemble, et une seule pièce composée (`cab:quiz:…`) garde la manche, le pli n'en écrivant qu'une par verdict et par étape. Ses épreuves promettent une catégorie, un sujet ou une rubrique, tirés **famille par famille** (les catégories, les thèmes, les époques, les pays, les univers, les fêtes, les fils rouges, les rubriques) : d'un seul tas, la centaine de rubriques aurait fait presque toutes les épreuves. Seuls les sujets qui ont leurs QCM du Cabinet se promettent (`QCM_D_UN_THEME_DU_QUIZ`), lus par le serveur à chaque traversée qui commence (`themesDuQuiz`) ; l'étape garde la clé du sujet, que le tireur vise d'abord. Trois gardiens qui posent des questions le jouent aussi — la Chouette, le Sphinx, le Kraken —, sur les catégories : un assaut lit les jeux de son gardien à son heure, et une traversée en route y passe à l'assaut d'après.

**Conséquence** : ses questions ne vont ni au carnet ni au signalement — l'écran le dit, comme à l'Éclair ; un jour, une pièce par question demanderait au pli de situer plusieurs pièces dans une même étape. Le musée qui dort n'a aucune œuvre au Quiz, et aucune n'a bougé pour lui. Une traversée commencée avant lui garde sa carte, sans Quiz.

**Le même jour, trois thèmes au choix** : « C'est possible que les QCM, ce soit des nodes où on doit choisir entre plusieurs thèmes ? » (le propriétaire). Une épreuve du Quiz propose désormais trois thèmes, chacun d'une autre famille tant qu'il en reste (`THEMES_AU_CHOIX_DU_QUIZ`, `EtapeDeLaCarte.choix`), et n'a plus de thème à elle. On choisit le sien à l'annonce, et « Commencer » l'attend. Le choix part avec le geste (`aller`, son rang parmi les thèmes) ; le serveur le refuse en mots s'il manque (`refusDuTheme`, `CHOISIS_TON_THEME`), puis l'écrit avec la partie qu'il commence (`epreuve`). La traversée le relit (`OuEnEst.theme`), le tirage le vise (`viseeDeLEtape`), la tête de l'épreuve et son bilan le disent (`BilanDEpreuve.theme`). Un geste `epreuve` sans rang prend le premier thème : une carte écrite à la main se joue encore. Aucune version : une carte se relit à sa forme, et celle d'avant n'a pas de thèmes au choix. Les trois thèmes sont réservés dès la carte, jamais deux fois dans une traversée : les douze catégories et les sujets de la base y suffisent largement.

**Le 10 décembre 2026, chaque famille pèse ses thèmes** : « toujours les mêmes thèmes quand on doit choisir entre trois thèmes, toujours autour de la fête » (un joueur, rapporté par le propriétaire). Tirées à parts égales, les huit familles se valaient, quelle que soit leur taille : les cinq fêtes (Noël, le Nouvel An, Halloween, l'amour, les anniversaires) pesaient autant que les quatre-vingts rubriques, chacune revenait cinq fois plus que n'importe quel autre thème, et 40 % des épreuves du Quiz proposaient une fête ou « Autour de la fête » (1 500 traversées tirées sur la base du jour). Chaque famille pèse désormais ses thèmes encore libres, plafonnés (`POIDS_D_UNE_FAMILLE_MAX`, 25) : chaque thème a à peu près la même chance — aucun au-delà de 0,93 % des propositions, 14 % des épreuves avec une fête —, et les rubriques, des morceaux de catégorie, restent sous le plafond, autour de 0,2 % chacune. Proportionnel sans plafond, elles auraient fait presque toutes les épreuves, ce que la famille par famille évitait ; une racine carrée des tailles laissait encore chaque fête à 2,4 fois un thème ordinaire. Aucune version : la carte d'une traversée en route garde ses thèmes.

*Fichiers : `shared/cabinet/jeux/{quiz,regle,index,outils}.ts`, `shared/cabinet/{traversee,lecture,pieces,bareme,ouverture}.ts`, `server/src/core/cabinet/tirages/{quiz,tas,index,communs}.ts`, `server/src/core/cabinet/magasin.ts`, `client/src/views/cabinet/jeux/Quiz.tsx`, `client/src/views/cabinet/Traversee.tsx`, `server/test/cabinet-quiz.test.ts`*

### La traversée, version 2 : l'équilibre sans toucher aux cartes
**Contexte** : le 1er novembre 2026, le propriétaire : « Les cartes sont aussi très fortes. Il faudrait vérifier pour voir si le jeu ne devient pas trop facile. Attention, je ne veux pas qu'on rende les cartes inutiles ou tous les mêmes. Donc il faut plutôt trouver un autre moyen d'équilibrer. On arrive aussi beaucoup à l'amélioration maximum des cartes ». Les chiffres de la traversée étaient ceux de la maquette, jamais mesurés. Le calibrage en joue désormais des traversées entières (`calibrage-cabinet.ts --sections traversee`) : le moyen en gagnait quatre sur cinq, le fort presque toutes, le joueur au hasard une sur neuf. Le coffre et les gardiens offraient cinq des six améliorations d'une traversée, et les trois cartes étaient au plus haut dès le deuxième gardien. Des centaines de pièces restaient dans la bourse, faute de rien à acheter.

**Décision** : une version 2 de la traversée, qui d'abord ne touche à aucune carte. Quatre cœurs au départ (cinq), quatre pièces l'étoile (cinq), des gardiens plus solides (6, 8, 10 avant), et **la carte ++ ne s'achète plus que chez le marchand**, à 150 pièces (`NIVEAU_OFFERT`) : le coffre et le gardien vaincu montent une carte jusqu'à la carte +, et paient en or quand aucune ne la prend plus. Puis la Parade, la seule carte touchée, avec l'accord du propriétaire (plus bas) : les gardiens des actes II et III restent à 13 et 20 points de vie. Le moyen gagne une traversée sur trois et le fort huit sur dix, la cible du brief de l'Expédition. Ses trois cartes au plus haut se méritent au dernier gardien : une fois sur quatre chez le moyen, une sur deux chez le fort, presque jamais avant. Le gardien vaincu rend toujours tous ses cœurs, et le cœur reste à 25 pièces : les rendre en partie ou plus cher ne changeait presque rien, l'or les rachetait. La version 1 garde ses chiffres, écrits en dur dans `traversee.ts` (`BAREMES_DES_VERSIONS`) : relue à ceux d'aujourd'hui, une traversée en route aurait pu se perdre après coup, un cœur de moins au départ, ou voir son achat d'hier refusé.

**La Parade, le même jour.** Le calibrage la trouvait souveraine : le moyen qui l'emportait gagnait 77 traversées sur cent, 41 points de plus que la moyenne — sans elle, 17 sur cent. Elle en avait déjà 19 de plus à la version 1, masqués par des traversées presque toutes gagnées. Elle parait une manche ratée à chaque épreuve et, dès la Parade +, à chaque assaut d'un gardien : son effet grandissait avec chaque épreuve jouée, et aucun réglage hors des cartes ne la ramenait dans le rang. « Tu peux toucher la parade si tu le souhaites pour affaiblir un peu la carte » (le propriétaire). Elle ne pare plus les gardiens qu'à la Parade ++, que le marchand seul vend, et la Parade + pare deux manches par épreuve, pour que chaque niveau compte (`ERREURS_PAREES` 1, 2, 2 ; `PARADE_CONTRE_LES_GARDIENS`). Elle reste la meilleure défense, 20 points au-dessus de la moyenne, la Panacée et le Second souffle à 10. Ne parer que le premier assaut d'un gardien la rendait banale (+2), ne jamais parer, inutile (−3). La version 1 garde sa Parade, comme le reste de ses chiffres, et chaque carte dit sa phrase au barème de la version de sa traversée.

**Conséquence** : une traversée gagnée dure davantage au joueur moyen, 26 minutes en médiane (21 avant), 20 au fort, et toute traversée une vingtaine de minutes, la carte à part. Les points de vie au-delà de dix se dessinent en jauge. La vue dit sa version et le prix de chaque carte chez le marchand ; la page compose ses phrases du barème de la version.

*Fichiers : `shared/cabinet/{bareme,traversee,vues}.ts`, `server/src/core/cabinet/vue.ts`, `client/src/views/cabinet/{Traversee.tsx,Monnaies.tsx}`, `client/src/views/CabinetApp.tsx`, `client/src/styles.css`, `server/scripts/calibrage-cabinet.ts`, `server/test/cabinet-traversee.test.ts`, `server/test/cabinet-traversee-routes.test.ts`*

### La traversée, version 3 : la Parade plafonnée par acte
**Contexte** : le soir du 1er novembre 2026, le propriétaire : « J'aimerais que sur parade il y ait un maximum de parade sur l'ensemble d'un acte car sinon c'est trop fort ». À la version 2, la Parade repartait à chaque épreuve : plus on jouait d'épreuves, plus elle parait, et le moyen qui l'emportait gagnait encore 49 traversées sur cent, 17 points de plus que toutes — la plus forte des dix.

**Décision** : sur tout un acte, gardien compris, elle pare au plus 2, 3 ou 4 manches selon son niveau (`PARADES_PAR_ACTE`), en plus de ses 1, 2, 2 par épreuve ; le compte repart à zéro à l'acte suivant (`EtatDeLaTraversee.pareesDeLActe`). Mesurés : 1, 2, 3 la rendait inutile (±0 chez le moyen), 2, 4, 5 laissait +7, 2, 3, 4 laisse +4 — un niveau, une manche de plus. Ce qui lui reste se dit sous sa carte (« Encore 2 dans l'acte ») et à l'annonce d'une épreuve (`VueDeLaTraversee.parades`, `paradesDeLActe`) : sans lui, une manche ratée qui coûte un cœur sous la Parade ne se comprendrait pas. C'est une version neuve, la 3 : relue au plafond, une traversée de la 2 en route aurait perdu après coup les cœurs que sa Parade lui avait gardés — la 2 garde ses chiffres, écrits en dur.

**Conséquence** : la traversée durcit pour qui l'emporte — le moyen en gagne une sur quatre (32 sur cent à la version 2, 25 à la 3), l'occasionnel 6 (11), le fort 84 (85). La Panacée (+13) et le Second souffle (+11) deviennent les plus fortes. Rendre au moyen une traversée sur trois se mesure : des gardiens à 11 et 17 points de vie aux actes II et III (33 sur cent), au prix d'une Panacée et d'un Second souffle encore plus hauts (+15, +13) — à décider par le propriétaire.

*Fichiers : `shared/cabinet/{bareme,traversee,vues}.ts`, `server/src/core/cabinet/vue.ts`, `client/src/views/cabinet/Traversee.tsx`, `server/test/cabinet-traversee.test.ts`*

### Les gardiens : tous les jeux, tirés au départ
**Contexte** : le 3 novembre 2026, les retours de l'ouverture : « sur les boss, comment sont pris les mini-jeux ? On me dit que y'a jamais la peinture ou presque ». Chaque gardien avait trois jeux fixes, joués à tour de rôle ; le Détail n'était dans la liste que de six gardiens sur vingt et un, en tête chez trois — et le premier assaut décide presque tout : le gardien de l'acte I tombe au premier six fois sur sept. Le propriétaire : « est-ce que l'on ne mettrait pas tous les jeux ? » — tirage égal, devises réécrites.

**Décision** : au départ, chaque traversée bat pour chaque acte tous les jeux livrés, sauf la Frise (`JEUX_SANS_GARDIEN` : elle se construit sur trois manches, et c'est le jeu le plus généreux du calibrage), et les fige sur la carte (`tirerLesAssauts`, `ActeDeLaCarte.assauts`) : un jeu par assaut, aucun deux fois avant que tous soient passés, jamais le même premier jeu chez deux gardiens. Les devises disent le caractère du gardien, jamais un jeu (« Il ment avec aplomb. Ne le crois pas sur parole. »).

**Conséquence** : chaque jeu ouvre un combat une fois sur neuf ; un gardien n'a plus de jeux à lui, et l'écran du gardien dit toujours celui qui vient. Pas de version de plus : le tirage est un champ du départ, absent d'une traversée tracée avant, qui garde les trois jeux de ses gardiens (`jeuxDAvant`) jusqu'au bout. Le hasard des assauts se tire après celui des étapes : une carte d'essai garde son dessin.

*Fichiers : `shared/cabinet/traversee.ts`, `client/src/views/cabinet/Traversee.tsx`, `server/test/cabinet-traversee.test.ts`, `cabinet-traversee-routes.test.ts`*

### La page « Cabinet » de l'album, et L'Explorateur aux traversées gagnées
**Contexte** : le soir du 1er novembre 2026, le propriétaire : « est-ce que l'on voit quelque part dans la collection, album des trophées, une section cabinets ? ». Non : les défis des cartes et les épreuves de maître ne se voyaient qu'au Cabinet, au choix des cartes et sous les gardiens ; et L'Explorateur, rangé en campagne, comptait les salles complètes d'un musée que la traversée avait remplacé — plus une salle ne se complétait, la piste ne montait plus.

**Décision** : une page « Cabinet » dans l'album des trophées, entre les sentiers et « Partout » : L'Explorateur ; « Les défis de tes cartes », une case par carte — sa peinture, éteinte tant que le Bronze manque —, ses trois métaux, et dans sa fiche chaque rang, ce qu'il demande et ce qu'il rapporte ; « Les épreuves de maître », le médaillon de chaque gardien, acte par acte, la Citrouille avec l'acte I. L'Explorateur compte désormais les traversées gagnées, à 1, 5 et 15 — sa clé reste, ses paliers d'avant aussi (invariant 22). Son palier tombe au choix du légendaire qui gagne la traversée, rangé sous elle, par la porte de la campagne (`accorderLesPaliers`) : la campagne ne juge ses paliers qu'à la fin d'une partie, et la traversée finit hors de toute partie. La page lit ce que le profil tient dans sa page (`PublicProfileDetail.defisDuCabinet`, les clés de son étagère) et ses textes d'un module léger (`shared/cabinet/sceaux.ts`), pour que l'album ne tire pas la traversée.

**Conséquence** : cinquante et un trophées de plus à gagner dans la collection — trente rangs de défis, vingt et une épreuves —, et la jauge de « Ma collection » recule d'autant. La page ne paraît que là où le Cabinet s'ouvre, ou à qui y a déjà gagné quelque chose : ailleurs, la collection ne compte pas ce qui ne s'y gagne pas. Le compte de L'Explorateur coûte un `COUNT` par l'index des traversées du profil, à la place des œuvres relues. Aux taux de la version 3, le moyen a le bronze vers sa quatrième traversée, l'argent vers la vingtième, l'or vers la soixantième.

*Fichiers : `shared/{pagesDesTrophees,trophees,hautsfaits,profil}.ts`, `shared/cabinet/{sceaux,defis}.ts`, `server/src/core/{porteDeLaCampagne,campagne}.ts`, `server/src/core/cabinet/{magasin,tables}.ts`, `server/src/auth/profiles.ts`, `client/src/components/AlbumDesTrophees.tsx`, `server/test/{trophees,cabinet-defis,porte-de-la-campagne}.test.ts`*

### Les trophées du Cabinet : des pistes de fond, des exploits qui se regagnent, plus d'épreuves de maître
**Contexte** : le 4 novembre 2026, le propriétaire : « je trouve que les trophées dans le cabinet ne sont pas très bien et peu nombreux en expérience. Pour moi les épreuves de maître c'est inutile, il faut enlever ça. On pourrait rajouter des choses dans les pistes, le nombre de fois qu'un jeu est joué, gagner de l'expérience + niveau de rareté. Des exploits ? » — certains « des tâches de fond, c'est à force de jouer », d'autres « des exploits, donc challengeants ». Seule L'Explorateur rapportait de l'expérience au Cabinet ; les défis des cartes, des confettis ; les épreuves de maître, un légendaire.

**Décision** (la proposition, validée le même jour, ses trois questions tranchées) : les épreuves de maître partent — plus rien ne les juge ni ne les montre ; leurs lignes rangées se taisent, et le légendaire qu'elles ont donné reste, sa voie ayant sa propre ligne. Dix-sept pistes au Cabinet, toutes sur sa page de l'album : L'Explorateur, une par jeu (« les dix pistes », la recommandation retenue, plutôt qu'une seule qui compterait les jeux), et six de fond — les épreuves, les gardiens vaincus, les gardiens différents, l'or rapporté, les épreuves parfaites, les victoires d'affilée. Cinq exploits, qui se regagnent « à chaque fois, pour que ce soit homogène avec les autres trophées », une traversée au plus chacun, jugés au coup qui abat le dernier gardien, rangés sous la traversée et payés chaque fois selon leur rareté (`XP_DES_EXPLOITS_DU_CABINET` : 50 à 400). « Si un exploit est vraiment trop facile, le passer en piste » : l'épreuve parfaite — une par traversée au joueur moyen du calibrage — et trois victoires d'affilée — que le fort enchaîne — sont devenues des pistes. Les défis des cartes gardent leurs confettis (« les confettis c'est bien, ça change »). Les seuils viennent du calibrage de la traversée, sa carrière de deux cents traversées par joueur (`calibrage-cabinet.ts --carriere`) : Touche-à-tout à dix jeux (à sept, toute victoire le tenait), Crésus à mille pièces (à 900, le fort une traversée sur cinq).

**Conséquence** : ce que les pistes comptent se lit d'une ligne par traversée finie — le compte compact de son résumé, version 2 (`ResumeDeLaTraversee.compte`, `json_extract`), à la place du `COUNT` des gagnées —, dans le lot des paliers de la campagne : pas un aller-retour de plus, et jamais ses gestes. Les paliers tombent à chaque fin de traversée, gagnée, perdue ou abandonnée, et La Légende derrière, que cette expérience de plus fait juger. Les traversées d'avant ont reçu les leurs au démarrage qui les a apportés (`VERSION_DES_DEFIS` 2) : leur résumé refait, leurs exploits rangés, leurs paliers jugés. Un gardien ne se gagne plus qu'au bout d'une traversée. Au QG, la page du Cabinet compte les exploits de chaque joueur à la place de ses épreuves de maître.

*Fichiers : `shared/cabinet/{exploits,resume,defis,sceaux,bareme,traversee,vues}.ts`, `shared/{hautsfaits,profil,trophees,pagesDesTrophees,qgCabinet}.ts`, `server/src/core/cabinet/{magasin,tables,vue,gardiens}.ts`, `server/src/core/{porteDeLaCampagne,campagne}.ts`, `server/src/auth/profiles.ts`, `server/src/cabinetDuQg.ts`, `client/src/views/cabinet/Traversee.tsx`, `client/src/components/{AlbumDesTrophees,QgCabinet}.tsx`, `server/scripts/calibrage-cabinet.ts`, `server/test/{cabinet-trophees,cabinet-defis,trophees,qg-cabinet}.test.ts`*

### Le sceau des légendaires : le Cabinet donne le gardien, son exploit donne son sceau
**Contexte** : le 9 novembre 2026, le propriétaire : « Dans le cabinet, on peut avoir les légendaires alors que certains sont super durs à avoir. Pourrais-tu réfléchir pour avoir quand même envie de débloquer aussi via les autres conditions d'obtention ? ». Chaque traversée gagnée donne un légendaire, choisi parmi ses trois gardiens vaincus, tirés parmi ceux qui lui manquent : le joueur fort les a tous en vingt-cinq traversées environ, le moyen en quatre-vingt-cinq, et le gardien de l'acte III — la Comète, l'Ouroboros, la Chimère — est le plus dur ailleurs. Une fois le légendaire en main, sa voie d'origine ne rapportait plus rien (`retours/2026-11-09/legendaires-du-cabinet.md`).

**Décision** : le Cabinet garde ce qu'il promet — retenir le légendaire, ou en donner moins, punissait ses joueurs sans rendre le reste plus désirable. Sa voie d'origine donne en plus son **sceau** : l'étoile du zénith, sertie au sommet du cercle, dans le métal de la finition portée, que toute la salle voit (`Sceau.tsx`). Choisie par le propriétaire sur une planche rendue par les vrais avatars — chaque finition et sa lumière, l'Éclat, les matières, les bordures de ligue (`retours/2026-11-09/sceau/`) : « parfait » ; une légende gravée autour du médaillon, une décoration au ruban et trois premiers sceaux posés en coin avaient été écartés, illisibles en petit ou noyés sous une tenue chargée. Seuls se scellent les légendaires qu'un raccourci donne aussi (`estScellable`) ; le sceau se dérive des récompenses rangées (`estScelle`) — rien n'est repris, et qui tenait déjà sa voie l'a d'emblée. Il se montre d'office et se masque dans la loge (`profiles.sceau`), comme la version d'origine d'un avatar éclaté. Dans l'album, un légendaire gagné au Cabinet garde la jauge de son exploit sous « Son sceau ».

**Conséquence** : un champ de plus voyage avec l'avatar (`Distinctions.sceau`), et chaque écran qui montre un joueur le passe à `Avatar` (`un-seul-avatar.test.ts`). La palette des métaux est partagée par la bordure et le sceau (`metaux.ts`) — chacun le sien depuis le 17 novembre 2026 : la bordure celui de sa ligue, le sceau celui de la finition. Restent à décider, proposés dans la même page : une piste qui compterait les légendaires scellés, ses seuils à mesurer d'abord.

*Fichiers : `shared/{legendaires,profil,loge,types,jour,duels,campagne}.ts`, `server/src/auth/{profiles,profileRoutes}.ts`, `server/src/core/{party,jour,campagne}.ts`, `client/src/components/{Sceau.tsx,metaux.ts,dessinDesBordures.ts,Avatar.tsx,Legendaire.tsx,medaillons.ts,Apparence.tsx,Loge.tsx,AlbumDesAvatars.tsx,choix.ts}`, `client/src/styles.css`, `server/test/sceau.test.ts`*

### Le contenu au rythme de la traversée : trois cents tableaux, et un jeu sans neuf quitte la carte
**Contexte** : le 11 novembre 2026, après la revue du Cabinet depuis son ouverture, le propriétaire : « Fais le contenu pour le noyau qui joue encore. » Le contenu écrit à la main avait été dimensionné au rythme du musée ; la traversée, qui l'a remplacé, joue quatre à cinq manches de chaque jeu, et ses joueurs les plus assidus en enchaînent trois par jour. Du 1er au 10 novembre, en production, les trois plus assidus avaient vu 100, 84 et 72 des cent tableaux du Détail — chaque manche compte vus ses quatre titres — ; quatre de ses manches sur dix étaient des redites, réussies à 71 % contre 44 % sur un tableau neuf : un jeu de mémoire. Le premier avait aussi vu les soixante-six fiches des Indices (`retours/2026-11-11/le-contenu-du-cabinet.md`).

**Décision** : trois gestes, dans cet ordre. **Du contenu** : les Indices passent de 66 à 138 fiches, des personnages que tout Français connaît ; le Détail de 100 à 309 tableaux — la chaîne ne prenait que ceux que la base pose, elle prend aussi les plus célèbres de Wikidata, choisis à la main dans la liste, et un tableau sans question dans la base se joue quand même, sa révélation sans « Le savais-tu ? ». **Une mesure** : le contenu neuf doit tenir sept jours sans redite à une traversée par jour, cinq manches de chaque jeu, le Détail joué par son vrai tireur (`cabinet-contenu.test.ts`) — pas aux trois traversées des plus grosses journées, que seuls les Indices tiennent. **Une garde, pour ce qui ne tient pas** : au départ d'une traversée, le Détail ne se promet sur la carte et chez les gardiens qu'à qui il reste six fenêtres neuves, deux épreuves (`FENETRES_POUR_PROMETTRE_LE_DETAIL`, `leDetailSePromet`) ; sinon un autre jeu prend sa place, et il revient de lui-même quand ses tableaux ont passé sept jours. Écarté : laisser le tireur reposer le moins récemment vu, comme avant — c'est ce qui faisait le jeu de mémoire — ; et une garde dans le tireur, qui aurait refusé une épreuve que la carte avait promise.

**Conséquence** : rejoué par le vrai tireur sous la garde, quatre semaines, plus aucune manche redite à une, deux ou trois traversées par jour ; à deux, une traversée sur huit n'a pas de Détail, à trois, quatre sur dix passé le quatrième jour (`retours/2026-11-11/reproductions/le-detail-au-rythme.mts`). La garde se lit de la carte que le journal des réponses tient déjà, sans un aller-retour, et se fige dans la carte tracée : une traversée en route garde la sienne. Le dépôt porte 28 Mo d'images de plus (41 Mo, 1 236 fichiers de 40 ko au plus). La Réplique et l'Épingle, à 60 et 67 vus sur 66 et 90 chez le plus assidu, ont doublé le même jour (137 répliques, 171 lieux) : avec les Indices, elles tiennent la semaine même à trois traversées par jour, sans garde. Rien de cela ne répond au décrochage de ceux qui n'ont jamais gagné une traversée : le contenu sert ceux qui restent.

*Fichiers : `server/content/details/`, `server/content/cabinet/{indices,repliques,lieux}.json`, `server/scripts/details.ts`, `shared/cabinet/bareme.ts`, `server/src/core/cabinet/{magasin,tirages/detail}.ts`, `server/src/core/details.ts`, `server/test/{cabinet-contenu,cabinet-detail-promis,details,cabinet-jeux-images,cabinet-hors-des-vues,expedition-detail}.test.ts`*

### Les indices de l'Épingle : demandés, pas minutés, et des faits à déduire
**Contexte** : le 11 novembre 2026, le propriétaire : « on m'a aussi fait remonter que l'épingle était aussi trop dur, c'est parfois des choses qu'on arrive pas à savoir. J'avais une idée d'avoir une sorte de texte qui se déroule au fur à mesure et les étoiles baisse mais qui donne de plus en plus d'indice précis sur la localisation ? Aussi, est ce que l'on reste uniquement sur la france ? » La production disait la même chose : du 1er au 8 novembre, un tiers de ses manches justes, 28 % à zéro étoile — un cœur perdu chaque fois —, et le jeu le plus évité après la Frise (pris 19 fois sur cent quand la carte le proposait). Deux causes : des lieux pointus (la maison d'un écrivain, une abbaye), et rien à faire quand on ne sait pas.

**Décision** : deux indices par lieu, que le joueur **demande** — son bouton au pied, « Indice −★ » —, chacun contre une étoile de ce que la manche met en jeu (★★★, ★★, ★), la distance décidant dessous. Jamais zéro au dernier : un indice coûte une étoile, pas la manche. Ce sont **des faits de l'endroit, écrits avec le lieu, que le joueur doit déduire** : ce qui s'y est passé, ce qu'on y trouve d'autre, ce qu'on y fabrique, qui en vient. Le premier pour qui réfléchit, sans nommer ni région, ni massif, ni mer (pour l'Hôtel-Dieu de Beaune : « Le duc en question régnait jusqu'en Flandre, mais sa capitale était la ville de la moutarde. ») ; le second pour presque tous, qui se suffit (« La ville se dit capitale des vins de Bourgogne, au milieu de vignes de grands crus. »). **Jamais une adresse.** La première version, le matin même, disait le coin de France (« En Bourgogne, à mi-chemin entre Paris et Lyon. »), puis **calculait** la place du lieu depuis une ville de la carte, dans les mots où la page dit celle de l'épingle (« À 140 km au nord de Lyon. ») : il ne restait qu'à mener l'une sur l'autre. Le propriétaire, en la voyant : « Les indices doivent être beaucoup plus subtils, et soit relater un fait où se situe le point, ou alors même son histoire. Par exemple, c'est ici que la tour Eiffel se trouve — en bien plus élaboré et pas trop direct bien sûr. Je trouve dommage d'avoir des "à 100 km de Paris" : il n'y a plus aucune réflexion. » Le juge du contenu refuse donc dans un indice toute distance, toute durée de trajet et toute direction (`refusDuLieu`), avec la commune et le département. Écartés : **des indices qui tombent d'eux-mêmes avec le temps** — l'idée d'origine, à la lettre — : un indice qui arrive seul prend une étoile à qui vise encore, et un plafond qui baisse avec le temps veut un chrono par indice tenu par le serveur (invariant 6), quand une manche de l'Épingle n'a qu'une étape ; **un indice calculé**, quel qu'il soit — sûr d'être vrai, mais il ne donne rien à penser ; **des indices dessinés** (des zones qui se resserrent) : c'est déjà ce que fait Éclairer, la carte-bonus, et l'idée était un texte. **La France seule, encore** : la carte, sa projection, ses sept villes et ses seuils (40, 120, 300 km) sont à son échelle — sur une carte du monde large de 360 pixels, un pixel fait cent kilomètres —, et la difficulté venait des lieux, pas du pays. Le contenu a donc doublé avec des lieux que tout Français connaît (le Mont-Saint-Michel, Versailles, Roland-Garros, Camembert…). Le monde reste une autre carte, avec ses seuils à elle, à décider quand celle-ci aura été mesurée.

**Conséquence** : la manche passe de 45 à 60 s. Les indices voyagent avec le lieu et se figent dans le tirage, leur barème avec eux (`Lieu.indices`, `EpingleTiree.etoilesAuxIndices`) : une partie d'avant se rejoue sans, aucune version du départ ne monte, et rien d'un indice ne part avant sa demande (invariant 1). À l'écran, le dernier indice se colle sous la question — en 360 × 640, la carte amenée à l'écran, c'est tout ce qui se lit —, seul : le second remplace le premier, et la carte se resserre de trois lignes au plus au toucher du bouton, jamais sous le doigt qui vise. **Un indice écrit peut être faux**, ce qu'un indice calculé ne pouvait pas : les 342 ont été écrits par lots, chaque lot relu par un autre agent que son rédacteur — les faits datés, chiffrés ou superlatifs vérifiés par une recherche —, puis relus un à un à la main ; et un programme ne juge ni qu'un fait est vrai, ni qu'il mène quelque part. La relecture a surtout réécrit des indices vrais qui n'aidaient pas à poser l'épingle : « En 843, un traité y partage l'empire de Charlemagne » ne dit pas où est Verdun à qui le sait déjà, « ses dragées sont aussi célèbres que la quiche et la mirabelle » le met sur la voie. **Pas encore mesuré** : le calibrage de la traversée joue l'Épingle sans indice, et ce que des indices plus subtils font au taux de victoire se relèvera sur les vraies manches — le barème tient en une constante (`ETOILES_AUX_INDICES_DE_L_EPINGLE`).

*Fichiers : `shared/cabinet/{bareme,contenu,lecture}.ts`, `shared/cabinet/jeux/{epingle,regle}.ts`, `server/src/core/cabinet/{contenu,tirages/epingle}.ts`, `server/content/cabinet/lieux.json`, `client/src/views/cabinet/jeux/Epingle.tsx`, `client/src/styles.css`, `server/test/{cabinet-epingle-indices,cabinet-ecran-neufs,cabinet-contenu,cabinet-jeux-neufs}.test.ts`*

### Le Filet en deux étapes : l'époque pour de bon, puis la valeur dans la bonne
**Contexte** : le 17 novembre 2026, le propriétaire : « J'ai toujours des retours négatifs à propos du filet. Maintenant c'est, si tu choisis la mauvaise époque, tu as automatiquement faux. Est-ce que l'on ne pourrait pas découper alors le jeu en deux parties, trouver la tranche de l'époque puis la date exacte dedans ? » Depuis le 9 novembre, le Filet se jouait en deux temps mais d'un seul lancer : l'époque touchée ouvrait sa piste, le curseur y vivait, et le lancer portait les deux. La distance jugeait d'abord — ★★★ et ★★ dans les anneaux —, sinon ★ pour la bonne époque : dans une mauvaise époque, la réponse était hors de la piste, et la manche valait zéro, un cœur de moins, sauf à tomber du bon côté d'une borne. Les décalages du 12 et du 13 novembre avaient rendu les questions plus faciles, pas ce mécanisme.

**Décision** : deux étapes, chacune jugée à part, comme le mot puis « Qui l'a dit ? » à la Réplique. **L'époque d'abord, pour de bon** : une ligne touchée est jouée — un geste de plus (`epoque`), que le serveur juge —, et la bonne vaut une étoile. **Puis la valeur, dans la bonne époque** : l'écran dit la bonne à tous — trouvée, ou laquelle c'était et ce qui reste à prendre —, ouvre sa piste, et la valeur visée dans le grand anneau ajoute une étoile, dans le petit deux (`ETOILES_DES_ETAPES_DU_FILET`). Une étoile par chose réussie : qui sait l'époque gagne ce qu'il gagnait, qui la rate garde jusqu'à deux étoiles. **Un chrono par étape**, soixante secondes chacune : l'échéance de la première ne coûte que l'époque, et la valeur s'ouvre quand même. Les deux aides mènent à l'époque et ne se prennent qu'avant de la jouer ; elles retirent toujours une étoile de ce que la manche valait, jamais un cœur. Écarté : garder un seul lancer et laisser le curseur sortir de l'époque choisie — la piste de quatre époques redevenait celle du Filet d'avant, jouée au milieu sans lire la question — ; un seul chrono pour les deux étapes — le temps mis à choisir l'époque, et à lire son verdict, aurait été pris à celui de viser — ; un bouton « Valider » sous l'époque — partout ailleurs une réponse touchée est jouée, et il coûtait un geste et une ligne sur un écran déjà plein — ; redire l'indice à la seconde étape — il mène à l'époque, pas plus près.

**Conséquence** : le moule portait déjà les deux étapes (`RegleDuJeu.etapes`, l'état qui dit `etape`, le pli qui tient un chrono par étape et joue la réponse vide à l'échéance) : le Filet les prend sans que le pli change. Ce que vaut chaque étape se fige dans le tirage (`FiletEnDeuxTempsTire.parEtape`), qui dit par là comment il se joue : une manche tirée avant garde sa règle d'un seul lancer, ses écrans et sa révélation, sans version du départ. **La bonne époque ne part au téléphone qu'une fois la sienne jouée, ou perdue** (invariant 1), et rien ne la trahit avant : un lancer d'emblée se refuse dans les mêmes mots pour la bonne piste et pour une autre, jamais à la lecture pour l'une seulement. Le chrono figé d'une partie du Filet porte deux durées ; « Prendre son temps » s'y ajoute à chacune, et le refus d'Éclairer y dit toujours « dans cette manche » — il ne sert qu'à la première étape. Au calibrage, sans aide payée, le joueur moyen garde son cœur à 84 manches sur cent à l'acte III au lieu de 70 et gagne 45,9 traversées sur cent au lieu de 42,7 ; avec l'aide, rien ne bouge. **Ce que la découpe coûte** : deux chances d'une étoile au lieu d'une, et le Filet se joue de nouveau un peu au hasard — sans rien savoir, six manches sur dix gardent leur cœur au lieu de quatre, le curseur laissé au milieu de la bonne époque tombant dans le grand anneau une fois sur deux ; aucune traversée de plus pour le joueur au hasard ([le calibrage du Cabinet](../reference/baremes.md#le-calibrage-du-cabinet)). Rien n'en a été joué par une tablée ni par de vrais joueurs : leurs manches diront si le grand anneau doit se mériter, et c'est au propriétaire d'en décider.

*Fichiers : `shared/cabinet/{bareme,partie,lecture,pouvoirs}.ts`, `shared/cabinet/jeux/{filetEnDeuxTemps,filets,regle}.ts`, `client/src/views/cabinet/jeux/FiletEnDeuxTemps.tsx`, `client/src/styles.css`, `server/scripts/calibrage-cabinet.ts`, `server/test/{cabinet-filet-en-deux-etapes,cabinet-filet-en-deux-temps,cabinet-ecran-filet,cabinet-secret}.test.ts`, `retours/2026-11-17/`*

### La première manche de la Frise n'est plus tout ou rien
**Contexte** : le 2 janvier 2027, un joueur demande pourquoi, à la Frise, un élément juste ne vaut pas une étoile, et ce qui sépare une étoile de deux. Il n'y en avait jamais une : sans faute ★★★, une erreur ★★, au-delà rien, depuis le calibrage du 25 octobre 2026. Et à la première manche, trois événements sans ancre, une seule erreur ne se peut pas — deux voisins échangés sont faux tous deux — : elle se jouait ★★★ ou zéro. En production, 245 manches de quatorze joueurs : 60 % de zéros à la première manche, 28 et 30 aux deux suivantes ; 43 de ces 51 zéros n'avaient que deux erreurs, un événement à sa place. La Frise était, avec le Pari, le jeu aux plus nombreux zéros (40 %), et de loin le moins choisi sur la carte : 12 fois sur cent, 23 pour le Filet (`retours/2027-01-02/la-frise.md`).

**Décision** : à la première manche, deux erreurs gardent une étoile (`ERREURS_DE_LA_PREMIERE_VAGUE`), et l'annonce le dit : « sans faute ★★★ · une erreur ★★ · deux erreurs à la première manche ★ ». Aux manches 2 et 3, rien ne change. Écartés : **une étoile par élément juste, à la lettre** — les manches 2 et 3 n'ont que deux événements à poser, et n'auraient plus donné que deux étoiles — ; **le barème d'avant le 25 octobre**, deux erreurs à une étoile partout — aux vagues de deux, une manche toute posée ne descendait jamais sous ★, même rien à sa place, et c'est ce que le calibrage avait retiré.

**Conséquence** : rejouées à cette règle, les mêmes 245 manches passent de 40 à 22 % de zéros, et la première de 60 à 9 %. Le prix est à la première manche, qui ne coûte presque plus de cœur : rangée au hasard, elle le garde cinq fois sur six au lieu d'une. Au calibrage, la traversée n'en bouge pas — 44,4 gagnées sur cent au moyen, 44,1 avant. Ce qu'une manche tolère se fige au tirage (`FriseTiree.tolerees`), comme l'étoile du pari perdu : une frise tirée avant se juge à sa règle, en dur, sans version du départ. Une étoile ne fait toujours pas une pièce juste. Que la Frise soit plus choisie, rien ne le dit : son rejet peut tenir à l'écran ou au thème, et se relira sur la carte (`reproductions/la-frise-en-production.mts`).

*Fichiers : `shared/cabinet/{bareme,lecture}.ts`, `shared/cabinet/jeux/{frise,regle}.ts`, `server/test/{cabinet-jeux-images,cabinet-regles,cabinet-catalogue}.test.ts`, `retours/2027-01-02/`*

## L'Invasion

### Une saison commune, dérivée des réponses de chacun
**Contexte** : le 6 décembre 2026, le propriétaire voulait un mode où « tout le serveur peut participer », contre une invasion, sur une carte du monde à thèmes et à difficultés, avec des essais limités. Tout ce qui se joue seul avait déjà ses journaux ; rien ne se jouait à plusieurs hors d'une soirée.

**Décision** : un assaut est une partie de la campagne (`mode = 'invasion'`), ses réponses vont au journal des réponses comme les autres, et la carte n'est jamais écrite : un pli pur (`etatDeLaSaison`) la refait de tous les assauts et appels de la saison, triés par l'instant de chaque réponse (invariant 14). Les bonus ne s'additionnent pas — le plus fort compte —, pour qu'aucune combinaison n'écrase la carte. L'emprise de chaque anneau se règle au QG sur les joueurs actifs, mesurée par un calibrage qui joue des saisons inventées ; elle s'écrit entière à la programmation.

**Conséquence** : rien ne se désaccorde — un assaut effacé, une réponse retirée, et la carte suit ; quelques milliers de réponses par saison se replient à chaque changement du journal, la carte gardée entre deux. Deux réponses au même instant se départagent par l'identifiant de leur assaut : un banc à horloge figée le voit changer d'une fois à l'autre. À dix joueurs par jour, le vaisseau-mère tombe une saison sur cinq ; à sept, personne n'atteint le compagnon ; à treize, il tombe presque toujours.

*Fichiers : `shared/invasion.ts`, `server/src/core/invasion.ts`, `server/scripts/calibrage-invasion.ts`, `server/test/{invasion,invasion-regles}.test.ts`*

### Le butin se range, et se tait à qui ne l'a pas
**Contexte** : « Compagnon extraterrestre, thème et fond me plaise bien et peut être un avatar aussi », puis « Je ne veux pas rajouter de drapeaux ou choses comme ça dans la collection » (le propriétaire). Quatre objets gagnés ensemble, pour qui a aidé, sans rien montrer de plus aux autres.

**Décision** : chaque objet se gagne par une voie rangée (`invasion:<objet>`, sous `#invasion:<saison>`), rangée en fond chez qui a mené cinq assauts dès qu'un palier est atteint — jamais un trophée, jamais repris (invariant 22). Chaque catalogue lit sa clé (le fond, le thème par `gagne.par`, l'avatar par sa condition) ; le compagnon se donne en plus. Les quatre se taisent à qui ne les a pas — un drapeau dans chaque catalogue, filtré par la seule porte qui énumère le catalogue pour un joueur (`fondsMontres`, `themesMontres`, `compagnonMontre`, l'avatar secret) —, et leurs refus disent qu'ils n'existent pas, jamais leur règle. Écarté : les montrer à gagner, en silhouette — c'était ajouter à la collection ce que le propriétaire refusait.

**Conséquence** : une nouvelle saison redonne le même butin sans rien dédoubler (la base écrit sans doublon). Peints par leurs chaînes, pour 4,22 $ en tout : l'avatar 0,42, le fond 0,14, la marche du thème 0,29, le compagnon 3,37 ; leurs originaux sont gardés sous `retours/2026-12-06/l-invasion/peintures/`.

*Fichiers : `server/src/core/invasion.ts`, `shared/{fonds,themes,compagnons,legendaires,album,style}.ts`, `server/src/auth/profiles.ts`, `retours/2026-12-06/l-invasion/peintures/README.md`*

## L'outillage

Le détail : [les tests](../contribuer/tests.md).

### Un serveur jetable par fichier de test, et un smoke qui ne s'allonge plus
**Contexte** : le smoke rejoue une soirée entière dans un seul scénario. Une soirée jouée au milieu faussait tout ce qui suivait — statistiques, bilan, archives —, et le symptôme ne désignait jamais la section fautive : un chronomètre qui sonnait après la fermeture d'un serveur disait seulement « The database connection is not open ».

**Décision** : un nouveau comportement arrive avec son test dans `server/test/`, qui échoue avant la correction, sur un serveur à lui (le banc) ; le smoke garde le chemin normal.

**Conséquence** : rien n'est partagé, et `node --test` lance les fichiers en parallèle ; les sections 24 à 29 du smoke sont devenues des fichiers ; un fichier a deux minutes en tout et se coupe par thème quand il approche la minute et demie.

*Fichiers : `server/test/banc.ts`, `server/scripts/smoke.ts`, `server/scripts/tests.mjs`*

### Huit fichiers à la fois, et la CI en quatre tranches
**Contexte** : le 1er novembre 2026, une exécution de la CI prenait 14 min 46, dont 12 min 20 de tests, et sa borne de quinze minutes a coupé le smoke d'une PR qui ajoutait des tests. Le propriétaire demande de « réduire drastiquement le temps des tests tout en gardant l'entièreté ». Mesurée fichier par fichier sur quatre cœurs : 334 fichiers, 36 min de temps cumulé pour 21 min de processeur. Les 16 min restantes sont de l'attente : l'ouverture d'une question, le calme avant sa révélation, la grâce. Les fichiers des soirées attendent 80 à 87 % de leur temps (`cloture.test.ts` : 79 s, dont 10 s de calcul), et trois fichiers à la fois — le défaut de Node, un de moins que de cœurs — laissaient le processeur occupé à 43 %.

**Décision** : `scripts/tests.mjs` lance deux fichiers à la fois par cœur, seize au plus — huit sur quatre cœurs : 6 min 21 au lieu de 12 min 05, tout passé, près du plancher de ce processeur. La CI répartit les fichiers sur quatre machines (`--tranche=2/4` : le fichier de rang i à la tranche i modulo 4, sans fichier de durées à tenir à jour) et fait le typecheck, le build et le smoke sur une cinquième. `verifier`, la vérification d'avant, garde son nom, attend les cinq et ne passe que s'ils sont tous passés. Un découpage équilibré par durée gagnait une demi-minute de plus, contre un fichier à tenir à jour : écarté. Raccourcir les délais du jeu au banc toucherait au code du serveur et aux tests qui les mesurent : écarté aussi.

**Conséquence** : rien n'est retiré, ni une épreuve ni le smoke. `npm run verify` passe d'environ quatorze minutes et demie à neuf (8 min 51), et la CI de quinze à environ trois. `tranches-des-tests.test.ts` garde l'entièreté : chaque fichier dans une tranche et une seule, chaque tranche lancée, `verifier` rouge dès qu'une tranche l'est. Un fichier lent pèse sur sa seule tranche, et il a toujours deux minutes en tout — ce qui calcule seul ralentit quand le processeur se partage : le modèle du calibrage du Cabinet passait de 64 à 117 s, et s'est coupé en trois sur ses thèmes (`cabinet-calibrage-modele`, `-cartes`, `-parties`). Et `tests.mjs` ne sort plus par `process.exit()` : sous la charge, sa liste s'arrêtait au milieu.

*Fichiers : `server/scripts/tests.mjs`, `.github/workflows/ci.yml`, `server/test/tranches-des-tests.test.ts`, `server/test/cabinet-calibrage-{modele,cartes,parties}.test.ts`*

### Compter plutôt que chronométrer
**Contexte** : la suite tourne sur des machines partagées et chargées — trois fichiers à la fois chez soi, une CI plus lente — où un test qui mesure des millisecondes échouerait au hasard.

**Décision** : ce qui coûte se compte — les vues, les écritures, les messages, les allers-retours vers le fichier qui tient lieu de Turso. Les rares bornes de temps sont larges : le coût d'un calcul, pris au meilleur de trois essais, ou un délai qui doit tomber.

**Conséquence** : une régression de performance se voit comme un compte qui monte, pas comme un test qui clignote ; ce qui se mesure vraiment en temps passe par `npm run mesure`, avant et après une retouche.

*Fichiers : `server/test/grande-salle.test.ts`, `server/test/jour-charge.test.ts`, `server/test/protocole.test.ts`*

### Un compte rendu en points sous Claude Code
**Contexte** : d'une commande qui échoue, Claude Code ne rend que 10 000 caractères pris dans les 30 000 premiers ; le compte rendu TAP de toute la suite faisait 500 Ko, et l'épreuve en échec n'y était jamais — il fallait relancer neuf minutes de tests pour la trouver.

**Décision** : quand `CLAUDECODE` est posé, `tests.mjs` passe au compte rendu `dot` : un point par épreuve, les échecs en entier à la fin.

**Conséquence** : un terminal et la CI gardent le compte rendu de Node ; pour les journaux d'un fichier, on le relance seul avec `--test-reporter=spec`.

*Fichiers : `server/scripts/tests.mjs`*

### Une mémoire en deux étages pour Claude
**Contexte** : le 6 octobre 2026, `CLAUDE.md` faisait 126 Ko, relus à chaque requête de chaque session et de chaque agent ; la documentation de Claude Code vise moins de 200 lignes, au-delà desquelles il suit moins bien ses consignes.

**Décision** : une racine courte — commandes, invariants, conventions de tout le dépôt — et une règle par domaine dans `.claude/rules/`, chargée quand Claude ouvre un fichier que désigne son en-tête `paths:`.

**Conséquence** : le code se lit par l'outil Read, par où les règles arrivent ; une connaissance nouvelle va dans la règle de son domaine ; un test borne la racine et refuse un en-tête illisible — qui ferait charger la règle partout — ou un motif qui ne désigne plus rien.

*Fichiers : `CLAUDE.md`, `.claude/rules/`, `server/test/notes-pour-claude.test.ts`*

### Les agents du projet sans `CLAUDE.md`
**Contexte** : lancé en `general-purpose`, chaque convive de la tablée recevait tout `CLAUDE.md` — 122 000 caractères début octobre ; le 24 septembre, trente-cinq agents en parallèle avaient vidé en vingt-cinq minutes la réserve d'usage de cinq heures. Un personnage, de toute façon, ne doit pas connaître le code.

**Décision** : les agents du projet — le convive, le rédacteur et le relecteur de la campagne — s'en dispensent (`omitClaudeMd: true`), lisent leurs seules consignes, et les invités jouent sur un modèle rapide ; les experts du code, eux, gardent la mémoire.

**Conséquence** : tout ce qu'un convive doit savoir tient dans ses consignes et sa fiche ; les audits de code se lancent sept au plus à la fois.

*Fichiers : `.claude/agents/convive.md`, `.claude/agents/redacteur-campagne.md`, `.claude/skills/tablee/SKILL.md`*

### La tablée : de vrais navigateurs, des retours vérifiés
**Contexte** : les tests disent si le code fait ce qu'on a voulu, pas si la grand-mère trouve « Jouer sans compte », ni ce que devient l'écran d'un téléphone quand le clavier s'ouvre.

**Décision** : des agents jouent une soirée entière, chacun sur son appareil, dans un vrai Chromium, sur un vrai serveur aux bases jetables ; chaque bug annoncé se rejoue et se recoupe avec le journal avant d'entrer dans la synthèse, et un retour qui contredit un parti pris se note comme une tension.

**Conséquence** : la régie lit l'écran par ses classes et ses gestes visent des textes : un bouton renommé casse une consigne sans que le typecheck le voie ; la première tablée a écarté un « bug » qui venait du banc.

*Fichiers : `server/scripts/tablee/regie.ts`, `server/scripts/tablee/pilote.mjs`, `.claude/skills/tablee/SKILL.md`*

### Le pilote en JavaScript nu
**Contexte** : un agent répond à une question chronométrée geste après geste, et chaque geste est une commande.

**Décision** : le pilote est un module `.mjs` sans `tsx` qui ne fait que porter le geste à la régie par une porte HTTP locale ; la régie, elle, garde les navigateurs ouverts.

**Conséquence** : aucun geste ne paie une compilation ; un geste se dit à trois endroits — son cas dans la régie, l'aide du pilote, les consignes qui l'emploient.

*Fichiers : `server/scripts/tablee/pilote.mjs`, `server/scripts/tablee/regie.ts`*

### Les rendus et la mesure ne sont pas des tests
**Contexte** : plusieurs bugs n'étaient visibles qu'à l'écran ; mais une photo ne s'affirme pas, et un temps de chargement qui bouge de 10 % d'une fois à l'autre n'est pas une régression.

**Décision** : des scripts qui photographient (`rendu-*`, les planches) et mesurent (`mesure-pages.ts`) sur un serveur jetable, lancés à la main avant et après une retouche, Playwright pris parmi les modules globaux plutôt que dans les dépendances.

**Conséquence** : ni la suite ni la CI ne lancent de navigateur ; le client doit être construit avant un rendu ; la skill `regarder-le-rendu` dit quand regarder et à quelles tailles.

*Fichiers : `server/scripts/rendu-ecran.ts`, `server/scripts/mesure-pages.ts`, `.claude/skills/regarder-le-rendu/SKILL.md`*

## Pour aller plus loin

- [La vue d'ensemble de l'architecture](vue-d-ensemble.md) — les invariants, expliqués un par un
- [L'historique](../contribuer/historique.md) — quand chaque décision a été prise, lot après lot
- [Les recettes](../contribuer/recettes.md) — ce que ces décisions demandent quand on fait évoluer le code
