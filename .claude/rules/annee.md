---
paths:
  - "shared/annee.ts"
  - "client/src/annee.ts"
  - "client/src/views/AnneeApp.tsx"
  - "client/src/views/annee/**"
  - "server/test/annee-ecran.test.ts"
  - "server/scripts/rendu-annee.ts"
  - "server/src/annee.ts"
  - "server/src/core/annee.ts"
  - "server/test/annee.test.ts"
  - "server/test/annee-personnalites.test.ts"
---

# Ton année : la rétrospective d'un joueur

La rétrospective annuelle d'un profil, à la façon de Spotify (le souhait du
propriétaire du 7 décembre 2026 : « très visuel et avec pleins de métriques
fun ») : des écrans en histoires au téléphone, des chiffres de toute l'année
dans tous les modes, et sa **personnalité de joueur**, révélée avec la part
des joueurs qui l'ont. La maquette, ses choix et le plan :
`retours/2026-12-07/retrospective/` (`README.md`, `plan.md`).

## Les fichiers

- `shared/annee.ts` — le contrat, pur : ce qu'on retient d'une année pour la
  personnalité (`TraitsDeLAnnee`), les trente-cinq personnalités
  (`PERSONNALITES`, `personnaliteDe` : le trait le plus fort donne le nom, le
  suivant l'adjectif, accordé au **nom**, jamais au joueur), leurs seuils
  (`SEUILS_DES_PERSONNALITES`), la rareté (`rareteDe`, `PALIERS_DE_RARETE`,
  `JOUEURS_POUR_COMPARER`), l'échelle de la barre (`positionSurLaBarre`) et ce
  que la page reçoit (`AnneeDUnJoueur`)
- `server/src/core/annee.ts` — `AnneeStore` : le relevé de tous (`releveDeLAnnee`, des lectures groupées
  d'un lot, fait à la demande, une lecture à la fois, gardé `RELEVE_DE_L_ANNEE_GARDE_MS`) et l'année d'un
  joueur (`anneeDe`, pure sur ses lignes ; son lot à lui, gardé quelques minutes — le record, le coup de génie
  et le piège lus dans ses archives par `json_each`, sans les transférer). `server/src/annee.ts` — ses deux
  routes (`GET /api/joueur/annee`, `POST /api/joueur/annee/vue`), `anneeFermeePour` et `annonceDeLAnnee`,
  que `accueilDe` appelle (`profileRoutes.ts`) sans un aller-retour de plus. `server/test/annee.test.ts`,
  `annee-personnalites.test.ts`
- `client/src/views/AnneeApp.tsx` — la page (`/annee`) : l'année lue, fermée
  (`MaintenanceApp`), sans profil, puis le lecteur d'histoires (`Histoires`) —
  les barres en tête, l'écran qui avance seul (`DUREE_D_UN_ECRAN_MS`), toucher
  à droite ou à gauche, glisser, les flèches, la pause à l'appui et son bouton,
  « Fermer » vers l'accueil —, le récap et l'affiche (`Recap`) ; elle dit au
  serveur qu'il a vu son année au premier écran (`api.joueur.anneeVue`).
  `client/src/views/annee/` : `recit.ts` (pur : les écrans qui existent,
  `ecransDe`, les phrases et les nombres, le calendrier, la barre et sa
  descente, `planDeLaDescente`, les effets, `effetsDe`, les chiffres de
  l'affiche), `Ecrans.tsx` (un composant par écran, `Calme`, `Compteur`,
  `SonAvatar`), `Personnalite.tsx` (la révélation), `affiche.ts` (le `canvas`
  1080 × 1920, puis `navigator.share({ files })` ou un téléchargement),
  `annee.css` (préfixe `an-`), chargée avec la page (`lesFeuillesDeLAnnee`,
  `client/src/annee.ts`, qui tient aussi le lien de la carrière, `versTonAnnee`)
- L'accueil : `AnnonceDeLAnnee` (`CarteDeLAdministrateur.tsx`), en bandeau à
  la place d'« À la une » ; le lien `VersTonAnnee` en tête de « Ma carrière »
  (`CarriereAtlas.tsx`). `server/test/annee-ecran.test.ts` ;
  `server/scripts/rendu-annee.ts` la photographie, `rendu-accueil.ts` son
  annonce (le cas `annee`)

## Les décisions (le 7 décembre 2026)

- **L'administrateur a la main** : la page `annee` est une page de la
  maintenance, née « bientôt » une fois par base ; lui et ses testeurs la
  voient en avant-première, il l'ouvre à tous au QG et la referme ensuite.
- **Annoncée tant qu'elle n'a pas été ouverte, discrète ensuite** : l'annonce
  `annee` de l'accueil revient jusqu'à ce que la page ait rendu l'année (le
  serveur la retient, jamais le téléphone) ; ensuite, un lien sous « Ma
  carrière ».
- **Aucune récompense**, pas de version pour l'animateur.

## Les pièges

- **Une personnalité ne dit rien du genre de qui la porte** : son nom est une
  chose ou une bête (« La Chouette », « L'Éclair »), sa phrase tutoie sans
  accord, son adjectif s'accorde au nom. Une personnalité de plus garde ces
  trois règles, un emoji d'avant Unicode 13, et passe par `personnaliteDe` :
  les parts se comptent sur tous les joueurs, par la même règle.
- **Les traits se lisent en lectures groupées, jamais dans une archive** :
  sinon les parts se compteraient sur une poignée de joueurs, et le relevé
  relirait toutes les soirées de l'année.
- **Une précision ne compte que les QCM** ; une estimation se juge au coup
  d'œil (conventions du dépôt).
- **Rien d'un Divin** (invariant 21) : ni dans la collection de l'année, ni
  dans un trait.
- **`CLAUDE.md` est à six caractères de sa borne** (24 000) : la ligne de
  cette règle y a pris la place d'un exemple de nom.
- **La page ne dit pas le genre de qui la lit** : « Ton adversaire », « Plus
  rapide que », « personne d'autre n'a trouvé », « Personne d'autre que toi »
  (l'Unique, à la place du « Toi seul » du plan). Une phrase de plus se relit
  pour une joueuse.
- **La révélation ne trahit rien avant la barre** : les effets se posent sous
  leur classe (`an-fx-…`), qui ne vient qu'au verdict, jamais sous celle de la
  rareté (`an-r-…`), présente dès la carte (`annee-ecran.test.ts`). Ce qui
  bouge à chaque image — la barre, son pourcentage — s'écrit par références,
  jamais par l'état ; un toucher pendant la révélation la mène au verdict, pas
  à l'écran suivant (`poserLaRetenue`).
- **Sous « moins de mouvement », rien ne bouge ni n'avance seul** : la feuille
  commune ramène les durées à rien mais garde les retards — chaque entrée
  restait invisible le temps de son `--d` : `annee.css` ôte toute animation, la
  page ne lance pas son minuteur, les compteurs posent leur nombre, et la
  personnalité est d'emblée à son verdict, ses effets immobiles.
- **L'hôte arrive nu** (« Hugo ») : la page écrit « chez » (`chezQui`) ; le
  progrès de la bête noire est un écart de parts (0,3 : +30 points).
- **L'affiche ne dessine pas un médaillon peint** : l'initiale de son prénom
  tient la place — jamais l'emoji d'en dessous (un seul avatar).
