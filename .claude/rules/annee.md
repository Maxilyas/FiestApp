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
- Le second lot, au serveur (le 7 décembre 2026, après la première version) : **dans le relevé**, le niveau
  façon Kaamelott — la marche de chaque QCM de campagne et de duel lue dans le même regroupement que leurs
  catégories (`$[pos].niveau`), l'attendu de chaque marche sur tous, `scoreDeSavoir` de chacun, `savoirs`
  triés —, les records — les achats et les Éclats de l'année d'une requête groupée chacun (les Éclats sans
  `#don:` ni `#achat:` ; une réserve ou une matière, tombée aussi, compte), et les soldes de tous aux règles de
  la circulation du QG (`soldesDeTous`, `soldeDesParts`, `server/src/economie.ts` : une seule règle, ou l'une
  oublierait une source) —, et les réponses de tous (`reponsesDeTous`). **Dans son lot à lui** : ses QCM de la
  base par sous-thème (`$[pos].sousTheme`, sinon la base en mémoire par la question, `sousThemesDesLignes`,
  `CampagneStore.baseDeLAnnee`) et les questions distinctes qu'il a vues de toujours, comptées sur la base
  jouable. Le jumeau et les détenteurs se choisissent sur le relevé (`jumeauxDe`, `detenteursDe`), puis se
  nomment par la même lecture des fiches que le rival et l'acolyte ; **les exclus** — masqués du classement,
  suspendus que le solde de tous dit — ne tiennent rien et ne comptent nulle part, sauf pour eux-mêmes, qui se
  voient comme dans tout classement (`EntreeDeLAnnee.exclus`). À égalité en tête d'un record, le lecteur passe
  devant : il se voit détenteur.
- **Tous les modes, une seule source, pour tout ce qui compare** (le propriétaire, le 7 décembre 2026, après le
  second lot). Les niches additionnent, sous la clé `categorie|sousTheme` du catalogue (`sousThemesDesLignes`), la
  campagne et ses duels, le Pari et le Mot mystère du Cabinet (lus au jeu que la pièce garde, `$[pos].cabinet.jeu`),
  le quiz du jour (le sous-thème de la réserve, s'il est de sa catégorie — comme `reclasser`), les QCM de soirée
  tirés de la base (`base-…`, `lectureDeLaBaseEnSoiree` : ses soirées de toujours lues dans leurs archives par
  `profile_xp`, ses réponses jointes à la question de leur partie, rien ne voyage ; l'année et les soirées qui
  comptent filtrées au serveur, `lignesDeSoireeALaBase`) et le Grand Prix (`reserveId` du vivier, ni la source
  `jour` ni les essais du QG). Elles ne se jugent que parmi ses sous-thèmes les plus joués (`seuilDesNiches` : la
  médiane, et `NICHE_QUESTIONS_MIN`, 15, au moins) et au regard de leur nombre (`borneDeWilson`) ; un angle mort
  mieux réussi que la niche se tait. **Dans le relevé** : les catégories (reine, bête noire, jumeau, personnalités)
  comptent aussi le Pari et le Mot mystère sans pouvoir (`nue`) ; le niveau façon Kaamelott range chaque réponse
  sous `source|marche` (`cleDuNiveau` : `campagne` — duels compris —, `cabinet`, `jour`, sa difficulté estimée
  ramenée par `niveauDeQuestion`, lue une fois par question tirée de l'année, jamais par réponse). Les soirées n'y
  entrent pas : la marche de leurs questions ne se lit que dans leurs archives. `base.vues` : la campagne et le
  Cabinet (`deplier`), les soirées et le Grand Prix, de toujours (`vuesDeLaBase`). **Une estimation n'entre
  nulle part** — le Filet, une estimation de soirée (`kind = 'choice'`, et le juge de chaque soirée ne range
  que ses QCM dans ses catégories).
- `client/src/views/AnneeApp.tsx` — la page (`/annee`) : l'année lue, fermée
  (`MaintenanceApp`), sans profil, puis le lecteur d'histoires (`Histoires`) —
  les barres en tête, l'écran qui avance seul (`DUREE_D_UN_ECRAN_MS`), toucher
  à droite ou à gauche, glisser, les flèches, la pause à l'appui et son bouton,
  « Fermer » vers l'accueil —, le récap et l'affiche (`Recap`) ; elle dit au
  serveur qu'il a vu son année au premier écran (`api.joueur.anneeVue`).
  `client/src/views/annee/` : `recit.ts` (pur : les écrans qui existent,
  `ecransDe`, et combien de temps chacun reste, `dureeDeLEcran`, les phrases
  et les nombres, le calendrier, la barre et sa descente, `planDeLaDescente`,
  les effets, `effetsDe`, la montée de Kaamelott, `planDeLaMontee`, ses
  emojis, `EMOJIS_DE_KAAMELOTT`, le jumeau, `forcesEtFaiblesses`, les records,
  `RECORDS`, `saPlace`, les chiffres de l'affiche), `Ecrans.tsx` (un composant
  par écran du premier lot, `Calme`, `Compteur`, `SonAvatar`), `Savoir.tsx`
  (la base, les niches, le jumeau), `Kaamelott.tsx`, `Records.tsx`,
  `Personnalite.tsx` (la révélation), `affiche.ts` (le `canvas` 1080 × 1920,
  puis `navigator.share({ files })` ou un téléchargement), `annee.css`
  (préfixe `an-`), chargée avec la page (`lesFeuillesDeLAnnee`,
  `client/src/annee.ts`, qui tient aussi le lien de la carrière, `versTonAnnee`)
- Les dix-sept écrans d'une année pleine, chacun seulement si sa section a de
  quoi le remplir : l'ouverture, le grand chiffre, la base, les soirées, le
  réflexe, les catégories, les niches, le génie, Kaamelott, le calendrier, le
  rival, l'acolyte, le jumeau, la collection, les records, la personnalité, le
  récap. Ceux du second lot suivent l'écran dont ils prolongent le propos.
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
- **L'affiche dessine la peinture d'un légendaire** (`IMAGES`, rare sous son
  Éclat) et écrit tout par `ecrire` (`views/cabinet/toile.ts`,
  `cabinet-toile.test.ts`) ; un portrait, un compagnon ou un Divin, sans
  peinture simple à charger, prend l'initiale de son prénom — jamais l'emoji
  d'en dessous (un seul avatar).
- **Kaamelott : leurs noms et nos mots, rien d'autre** — aucune image de la
  série, aucune réplique (protégées) ; un emoji d'avant Unicode 13 par marche,
  rangé par rang (`EMOJIS_DE_KAAMELOTT`) : une marche de plus à l'échelle en
  demande un de plus, `annee-ecran.test.ts` compte. Treize marches tiennent
  en 360 × 640 à 24 px chacune, la colonne à la largeur de son plus long nom
  (« Roparzh et Guethenoc ») ; la phrase se lit sous l'échelle, sur toute la
  largeur. La part s'écrit « Tu dépasses 51 % », jamais « Plus savant que ».
  La montée d'Arthur prend quatre secondes et demie : l'écran attend que le
  personnage ait paru et se soit lu (`dureeDeLEcran`).
- **`.an-niche` est la niche du compagnon** (l'écran de la collection) : les
  cartes des sous-thèmes s'appellent `.an-recoin` — sous l'autre nom, ses
  60 px de large les écrasaient. Et un `Compteur` écrit dans un `span` : une
  légende posée en `span` à côté se vise par `> span`, sinon elle rapetisse le
  nombre.
