# Ton année 2026 — la rétrospective d'un joueur : la maquette

Le 7 décembre 2026. Le propriétaire : « J'aimerais réaliser pour chaque
joueur une rétrospective de l'année, un peu comme ce qu'on voit sur Spotify.
Je veux que ce soit très visuel et avec pleins de métriques fun. Ça serait
possible ? »

Ce dossier est une maquette : rien de `client/` ni de `server/` ne bouge.
`maquette.html` s'ouvre tel quel dans un navigateur — un téléphone de
360 × 640 qui joue les douze écrans en histoires : toucher à droite avance, à
gauche revient, appuyer met en pause, les flèches du clavier aussi. Avec
`?planche`, les douze côte à côte, à leur état final (`planche.jpg`). Les
chiffres sont ceux de Léa, l'habituée des maquettes, posés à la main ; les
images, les vraies peintures de `client/public/`.

## Les douze écrans, et d'où viendrait chaque chiffre

Tout ce qui suit se lit déjà dans la base permanente, daté, rattaché au
profil : aucune migration. Aucune lecture d'aujourd'hui ne prend de période —
toutes portent sur tout l'historique — mais leurs dérivations sont pures et
acceptent un sous-ensemble filtré sur l'année (`carriereDe`,
`shared/profil.ts` ; `plusLongueSerie`, `shared/jour.ts` ;
`bilanDesDuels`, `shared/duels.ts`).

| Écran | Ce qu'il dit | D'où |
|---|---|---|
| 1 · L'ouverture | l'avatar porté, depuis quand, combien de jours joués | `profiles.created_at` ; les jours actifs, tous modes, de `qg_presences` |
| 2 · Le grand chiffre | les questions répondues, mode par mode, la place parmi tous, la 1 000ᵉ bonne réponse | les relevés de `profile_xp`, `jour_reponses`, `campagne_reponses` (séries par `mode`) |
| 3 · Tes soirées | soirées, quiz gagnés, podiums, mois par mois, « ton QG » (l'hôte le plus fréquent), la plus grande | `profile_xp` (une ligne par soirée, son relevé dans `detail.releve`) ; le nombre d'invités dans la fiche de l'archive (`summary`) |
| 4 · Ton réflexe | la réponse juste la plus rapide et sa question, le réflexe moyen, la courbe seconde par seconde | `meilleurTempsMs` des relevés, `jour_reponses.ms` ; la question exacte, dans l'archive de la soirée. La campagne n'a pas de chrono : elle n'y entre pas |
| 5 · Ta reine, ta bête noire | la catégorie la plus et la moins réussie aux QCM, son écusson, le progrès d'un mois à l'autre | les catégories des relevés, du quiz du jour et de la campagne, comme le radar de la carte |
| 6 · Ton coup de génie | la question qu'il a trouvée quand presque toute la salle a raté, et l'inverse | le « seul juste » des relevés, puis l'archive de cette soirée-là (les réponses de la salle) |
| 7 · Ton calendrier | le quiz du jour en carte de chaleur, la plus longue série, l'heure et le jour préférés, les sabliers | `jour_parties` (jour, `commencee_le`), `jour_podiums`, `qg_presences.premiere` |
| 8 · Ton rival | l'adversaire de duel le plus fréquent et le score, la ligue de départ et d'arrivée, la plus haute cote | `bilanDesDuels` (`faceAFace`), `pageDeLHistoire` (la courbe de cote, qui prend un `depuis`) |
| 9 · Ton acolyte | le profil croisé le plus souvent en soirée, leurs podiums, qui devant qui | `profile_xp` joint sur `(soiree_id, space_id)` (`idx_profile_xp_soiree`) — `compagnonsDeSoiree` ne regarde aujourd'hui que les cinq dernières |
| 10 · Ta collection | les avatars gagnés dans l'année, les légendaires, le compagnon, les confettis dépensés et le plus bel achat | `profile_badges` (par `soiree_id` pour une soirée : leur `created_at` se réécrit à chaque recalcul), `profile_compagnons`, `profile_achats`… |
| 11 · Ta personnalité | un archétype tiré de ses traits, et la part des joueurs qui l'ont | une fonction pure de ses chiffres (plus bas) |
| 12 · Ton récap | l'affiche à partager | tout ce qui précède |

Chaque écran n'existe que s'il a de quoi se remplir, comme les faces de la
carte : pas de rival sans duel, pas d'acolyte sans soirée à plusieurs, pas de
calendrier sans quiz du jour. Une joueuse du seul quiz du jour a cinq écrans,
pas douze écrans à zéro.

**Les personnalités** — huit, chacune deux traits dominants parmi le réflexe,
l'assiduité, la soirée contre le solo, la spécialité contre l'éventail des
catégories, l'heure de jeu, les estimations : la Chouette érudite (nocturne et
précise), l'Éclair (le réflexe), le Fidèle (la série), le Fêtard (les
soirées), le Duelliste, l'Explorateur (toutes les catégories), le Stratège
(lent mais juste), l'Oracle (les estimations). « 7 % des joueurs sont des
Chouettes érudites » se compte sur tous les profils de l'année.

## Ce qu'elle ne dira jamais

- **Rien pour un invité anonyme** (invariant 8) : seule une personne qui a un
  profil a une année. L'acolyte ne se cherche qu'entre profils — un prénom
  d'invité ne se suit pas d'une soirée à l'autre, et « Camille » de mardi
  n'est pas forcément celle de samedi.
- **Rien sur un Divin** (invariant 21) : ni quand, ni comment, ni progression.
  L'écran de la collection compte les légendaires, jamais les Divins.
- **Aucun avantage de jeu** : la rétrospective montre, elle ne donne rien.
- **Pas de confettis gagnés** : le solde se recalcule à chaque lecture, il n'y
  a pas de journal daté des gains — seulement des dépenses.
- **Une année courte** : les profils existent depuis le 19 septembre 2026, les
  duels depuis le 10 octobre, le Cabinet depuis le 31 : celle de 2026 couvre
  trois mois et demi au plus. Elle peut le dire (« ta première saison »).

## Comment elle se construirait

- **Une dérivation pure** (`shared/annee.ts`) : des lectures de l'année, mode
  par mode, aux écrans et à la personnalité — testée sans base, comme le
  souvenir et le bilan.
- **Lue une fois** : elle touche une dizaine de tables et quelques archives de
  soirée entières (le coup de génie, le réflexe) ; recalculée à chaque
  ouverture, elle pèserait sur le quota de lectures de Turso. Calculée à la
  première ouverture du jour, gardée en mémoire, figée au 1er janvier dans une
  table à elle (`profile_annees` : profil, année, version, données).
- **Les « plus que N % des joueurs »** : un passage sur tous les profils, une
  fois par nuit tant que l'année court, puis figé avec le reste.
- **Une page à elle**, `/annee/2026`, ouverte par l'affiche d'une nouveauté sur
  l'accueil et un bouton « Mon année » au profil, en plein écran, sur le modèle
  du tutoriel de l'Invasion (`TutorielDeLInvasion.tsx` : glisser, le clavier,
  « moins de mouvement »).
- **L'image à partager dessinée par la page**, sur un `canvas`, sans
  dépendance, puis `navigator.share({ files })` — enregistrée sur un appareil
  qui ne partage pas de fichier. Aujourd'hui l'application ne partage que des
  adresses.

## Les questions ouvertes

1. Quand s'ouvre-t-elle ? Spotify ouvre la sienne début décembre ; ici, à la
   mi-décembre, figée au 1er janvier et visible tout janvier ?
2. L'année ou « ta première saison » pour 2026 ?
3. Une personnalité « pour rire », ou rien qui classe les gens ?
4. Un petit souvenir à garder (un timbre au carnet des fêtes, une gerbe), ou
   rien du tout — ce serait une récompense, donc un choix de produit ?
5. La version de l'animateur : « l'année de ton salon » (les soirées tenues,
   les invités, le quiz le plus joué), plus tard ?
