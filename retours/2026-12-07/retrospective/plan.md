# Ton année : le plan de construction

Le 7 décembre 2026, après la maquette (`maquette.html`, `README.md`). Les
choix du propriétaire :

1. « J'aimerais avoir la main dessus, et il faut que ce soit discret pour
   l'ouvrir une fois que l'utilisateur l'a vu une fois. »
2. « Ton année ».
3. « J'adore la personnalité des joueurs ! Je verrais même une petite barre
   qui montre le % de gens qui ont cette personnalité avec du suspense et
   justement plus on est unique plus c'est rare et il y a des effets visuels
   stylés. J'aimerais pleins de genres différents. »
4. Aucune récompense.
5. Pas de version pour l'animateur.

## Le contrat

`shared/annee.ts` est le contrat, déjà écrit : `TraitsDeLAnnee`,
`personnaliteDe` (trente-cinq personnalités, l'adjectif d'un second trait),
`rareteDe`, `PALIERS_DE_RARETE`, `JOUEURS_POUR_COMPARER`, `positionSurLaBarre`,
et `AnneeDUnJoueur`, ce que la page reçoit — chaque section `null` quand il
n'y a rien à dire.

Déjà posé dans `shared/` : la page `annee` (`ACCOUNT_PAGES`, `RESERVED_SLUGS`,
`PAGES_EN_MAINTENANCE`, `PAGES_FERMABLES`, `pageDeLAdresse`, `qgEffets.ts`,
l'icône de `QgMaintenance.tsx`) et l'annonce de l'accueil
(`AnnonceDeLAdministrateur`, sorte `annee`, `shared/profil.ts`).

## La main de l'administrateur

- **La maintenance des pages est l'interrupteur.** `annee` naît « bientôt »
  une fois par base (un drapeau dans `meta`, comme le puits :
  `server/src/core/maintenance.ts`, `DRAPEAU_DU_PUITS`) : l'administrateur
  et ses testeurs la voient en avant-première (`fermeePour`), puis il l'ouvre
  à tous au QG (« Maintenance »), et la referme quand l'année est passée.
- `PORTES_DES_PAGES.annee` : `POST /api/joueur/annee/vue` (423 fermée).
- `GET /api/joueur/annee` se garde lui-même, comme `GET /api/puits`
  (`puitsFermePour`) : fermée pour lui, `{ fermee: 'bientot' | 'maintenance' }`.

## Les routes

- `GET /api/joueur/annee` — profil connecté (401 sinon : un anonyme n'a pas
  d'année, invariant 8) ; `{ fermee }` ; sinon `AnneeDUnJoueur` de l'année en
  cours (`annee` = l'année de Paris d'aujourd'hui ; en janvier, l'année
  passée — `anneeMontree(jourDeParis)` : du 1er décembre au 31 janvier, celle
  de décembre).
- `POST /api/joueur/annee/vue` — retient qu'il l'a vue :
  `profiles.retenirUnePhraseDuSphinx(id, 'annee:<année>', 'annoncee', now)`
  (la clé de l'annonce, comme `CLE_DE_L_ANNONCE_DU_PUITS`), `{ accuse: true }`.
  La page l'appelle dès qu'elle a montré le premier écran.

## L'annonce, puis la discrétion

- L'accueil (`accueilDe`, `server/src/auth/profileRoutes.ts`) ajoute
  `{ id: 'annee:<année>', sorte: 'annee', annee }` aux annonces **tant que**
  la clé n'est pas dans `lue.phrasesAnnoncees` et que la page s'ouvre à lui
  (`fermeePour` null) — sans un aller-retour de plus : les phrases annoncées
  sont déjà dans le lot (`profil-charge.test.ts` compte).
- La page cliente la montre en bandeau à la place d'« À la une », comme celle
  du puits (`AnnonceDuPuits`, `CarteDeLAdministrateur.tsx`) — « Ton année
  2026 est prête », « Voir mon année » vers `/annee` — et **ne la retient pas
  comme vue sur le téléphone** : elle revient à chaque accueil jusqu'à ce que
  la page `/annee` ait été ouverte (le serveur le sait par la route `vue`).
- Ensuite, l'accès est discret : un lien sous « Ma carrière »
  (`CarriereAtlas.tsx`) — « Revoir ton année 2026 » —, seulement quand la
  page s'ouvre à lui (`fermeePourMoi('annee')` null).

## Le serveur : `server/src/core/annee.ts`

Un magasin à part (`AnneeStore`), qui lit ce qu'il lui faut et passe tout aux
fonctions pures de `shared/annee.ts`. Rien de neuf en base : aucune table.

**Le relevé de tous** (`releveDeLAnnee(annee)`), pour les personnalités et les
« plus que N % » : quelques lectures groupées, gardées en mémoire six heures
au plus et faites seulement quand quelqu'un ouvre sa page (une à la fois,
`suivre('fond · relevé de l'année')` comme les collectionneurs), jamais au
démarrage :

| Ce qu'il lit | D'où |
|---|---|
| les soirées | `profile_xp` où `soiree_id >= 'AAAA-01-01' AND soiree_id < 'AAAA+1-01-01'` (le `soiree_id` commence par sa date : écarte aussi les lignes `#…`), `decodeDetail` → `releve` (`ReleveSoiree`, `shared/profil.ts`) ; une soirée compte si `soireeQuiCompte` |
| l'acolyte | les mêmes lignes, regroupées par `(soiree_id, space_id)` |
| le quiz du jour | `jour_parties` (jour, `commencee_le`) et `jour_reponses` (ms, juste) joints à `jour_tirages` pour la catégorie et la sorte de la question (`json_extract`), sans les annulées |
| la campagne | `campagne_series` ⋈ `campagne_reponses` (mode, juste, `repondue_le`, catégorie), comme la requête de `campagne.ts` vers la ligne 3817, regroupé en SQL par profil, mode, catégorie et moitié d'année |
| les duels | le nombre de duels de l'année (séries `mode IN ('duel','rencontre')`) |
| le Cabinet | `cabinet_traversees` finies dans l'année, par profil |
| les jours et les heures | `qg_presences` (`presencesEntre`) : jours actifs, week-end, `premiere` |

Les QCM seuls comptent pour une précision (convention du dépôt) : une
estimation n'est jamais « juste ».

**L'année d'un joueur** : ses traits tirés du relevé, puis ce que le relevé
ne garde pas, lu pour lui seul et gardé quelques minutes :
la question de son record de vitesse et celle de son coup de génie (les
archives de ses soirées de l'année, `ArchiveStore.get`, quelques-unes au
plus), l'hôte de chaque soirée (`espaceDe`, « chez Hugo »), ses duels
(`etatDesDuels` : le rival, `faceAFace`, et la cote), sa collection
(légendaires sans Divins — `legendairesOf` —, son compagnon,
`profile_compagnons`, ce qu'il a dépensé : thèmes, compagnons, fonds,
motifs, vies, sabliers, Éclats achetés). Les prénoms d'un rival ou d'un
acolyte se lisent comme partout (`nomsAffiches` avec le lecteur, invariant
17) ; un profil supprimé ou suspendu ne se nomme pas.

**Ce qu'elle ne dit jamais** : rien d'un Divin (invariant 21) ; rien d'un
anonyme ; aucun avantage de jeu (invariant 8) ; aucun nom d'un autre
espace qu'on ne lise déjà dans « Mes soirées » (« chez … »).

## La page : `client/src/views/AnneeApp.tsx`

Les écrans de la maquette, en histoires plein écran (sur le modèle de
`TutorielDeLInvasion.tsx` : glisser, le clavier, « moins de mouvement »),
chacun seulement si sa section existe : l'ouverture, le grand chiffre, les
soirées, le réflexe, la reine et la bête noire, le coup de génie, le
calendrier, le rival (et les duels), l'acolyte, la collection, la
personnalité, le récap à partager.

**La personnalité, avec du suspense** : la carte paraît (son emoji, son nom
entier, sa phrase, ses traits), puis « Combien de joueurs te ressemblent ? » :
une barre qui part de 100 % et descend, de plus en plus lentement, sur
l'échelle de `positionSurLaBarre`, en allumant au passage les paliers
(Commune 20 %, Peu commune 10 %, Rare 5 %, Épique 2 %, Légendaire), le
pourcentage qui décompte ; elle s'arrête sur la part, et la rareté tombe —
avec des effets qui grandissent avec elle :

| Rareté | L'effet |
|---|---|
| Commune | une lueur douce |
| Peu commune | un reflet qui balaie la carte |
| Rare | des paillettes d'or |
| Épique | un reflet holographique arc-en-ciel et des particules |
| Légendaire | des rayons de lumière, une pluie de confettis, la carte qui vibre |
| Unique | tout cela, et « Toi seul » couronné |

Sous `JOUEURS_POUR_COMPARER` joueurs dans l'année, pas de barre : « Trop peu
de joueurs cette année pour comparer. » Sous « moins de mouvement », l'état
final d'emblée. L'écran n'avance pas seul avant la fin de la révélation.

**L'affiche à partager** : dessinée par la page sur un `canvas`, sans
dépendance, puis `navigator.share({ files })` — enregistrée là où le partage
de fichier n'existe pas.
