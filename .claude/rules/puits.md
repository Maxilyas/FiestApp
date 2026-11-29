---
paths:
  - "shared/puits/**"
  - "server/src/core/puits.ts"
  - "server/src/core/secretsDuPuits/**"
  - "server/src/puits.ts"
  - "client/src/views/PuitsApp.tsx"
  - "client/src/views/puits/**"
  - "client/src/puits.ts"
  - "server/test/puits-*.test.ts"
  - "server/scripts/rendu-puits.ts"
  - "server/scripts/puits-moules.ts"
---

# Le puits du Sphinx

Un mode solo d'énigmes qu'on **joue** : à chaque palier, trois cordes — trois
énigmes de moules différents, de la plus sage à la plus dure —, une énigme facile
fait descendre d'un palier, une dure de trois. Résolue : une à trois étoiles,
contre la meilleure façon possible que le programme connaît ; « langue au chat » :
elle s'ensable, la solution se rejoue sous les yeux. L'atelier rejoue toutes les
énigmes écrites sans descendre. Une énigme est une **fiche** (des données), un
**moule** une façon de jouer (règle pure), un **socle** ce que des moules
partagent. Une partie n'est que la liste de ses gestes : le téléphone joue sans
attendre, le serveur rejoue depuis le départ et lui seul dit la partie gagnée, ses
étoiles et sa chute (invariant 1). **Pour l'instant il ne paie que des étoiles et
de la profondeur** — ni expérience, ni confettis, ni avatar : un barème reste à
décider avec le propriétaire, et aucun avantage de jeu (invariant 8). Rien d'un
Divin n'y passe (invariant 21). La maquette validée et les sources de chaque
énigme : `retours/2026-11-28/le-puits/` (`README.md`, `sources.md`) ; la décision :
« Le puits du Sphinx » (`docs/architecture/decisions.md`) ; ce que le joueur voit :
`docs/produit/le-puits.md`. **Le secret du Sphinx** : le propriétaire joue aussi —
ni un compte rendu, ni la doc, ni un commit, ni une photo ne disent la solution
d'une énigme (la suite des coups, ou un nombre de coups présenté comme la réponse) ;
on nomme les énigmes et leurs sources, pas plus. **Le droit d'auteur** : le domaine
public est repris, un texte protégé se raconte avec nos mots — la mécanique seule.

## Les fichiers

- `shared/puits/ouverture.ts` — sans rien importer, pour que l'accueil, la page servie et le serveur la lisent sans faire venir une énigme : les deux portes. `PUITS_EN_PRODUCTION` (faux : en production il n'existe pas — ni rangée, ni route ; vrai, il y naît scellé), `puitsIci` (hors ligne et hors production, toujours), `MAITRES_POUR_LE_PUITS` (douze, pour tous)
- `shared/puits/socle.ts` — la fiche (`Fiche`), le moule (`Moule`), les six socles, le hasard d'une graine (`alea`, `hasardDuCoup`), la résolution (`plusCourt`, `verifier`), le rejeu (`rejouer`, `Geste`), et ce qui se compte (`etoilesDe`, `chuteDe`, `niveauDuPalier`, `PALIERS_PAR_NIVEAU`, `METRES_PAR_PALIER`). Tout y est pur
- `shared/puits/catalogue.ts` — les énigmes à livre ouvert : `MOULES_OUVERTS`, `FICHES_OUVERTES`, la `Corde` (le nom d'une fiche écrite, ou la graine d'une énigme tirée) et `ficheOuverte`. Les moules à secret n'y sont pas : ils vivront au serveur seul
- `shared/puits/moules/` — un fichier par moule, sa règle et ses fiches ; quatorze le 28 novembre 2026 : six chemins (`traversee`, `cruches`, `lampes`, `sabliers`, `grenouilles`, `glisser`), cinq poses (`echiquier`, `damier`, `carre`, `trait`, `allumettes`), trois duels (`dalles`, `cailloux`, `tablette`). Leur en-tête dit d'où vient l'énigme 
- `server/src/core/secretsDuPuits/` — **les sept moules à secret**, au serveur seul : deux sondes (`code`, `sarcophage`), trois preuves (`menteurs`, `sorite`, `grille`), deux lettres (`chiffre`, `cryptarithme`) ; leur registre (`index.ts` : `MOULES_A_SECRET`, `FICHES_A_SECRET`). Leur fiche, ou l'état qu'elle tire, porte la réponse ; chacun écrit ses deux vues (`vue`, `voir`), ce qu'il révèle à la fin (`reveler`) et nomme ses champs secrets (`secrets`) — `MouleASecret`, `shared/puits/socle.ts`
- `shared/puits/secrets/` — ce que le téléphone partage d'un moule à secret : les types de ses deux vues et de son coup, jamais une réponse ni une énigme
- `shared/puits/dire.ts` — ce qu'on dit d'une partie (`compteurDe`, `bilanDe`, `resteDit`) : le téléphone le dit des énigmes qu'il rejoue, le serveur de celles à secret
- `server/scripts/puits-moules.ts` — le banc d'essai : ce qu'un moule doit tenir avant d'entrer (chaque énigme résolue et sa solution rejouée, les charges tordues refusées, les tirages refaits à l'identique, la riposte du Sphinx toujours permise, le plateau rendu) ; sans argument, tout le catalogue
- `shared/puits/vues.ts` — ce que la page reçoit, des types seulement (`PageDuPuits`, `PartieDuPuits`, `EnigmeProposee`, `IssueDesGestes`, `FinDUnePartie`, `PuitsFerme`, `PuitsDAccueil`, et `VueDuSecret` : la fiche vue, l'état vu et le compteur d'une énigme à secret) et `GESTES_MAX`
- `server/src/core/puits.ts` — `PuitsStore` : les cordes d'un palier (`cordesDuPalier`), la partie (`commencer`, `jouer`, `abandonner`, `autresCordes`), son jugement (le rejeu, jamais la parole du téléphone), la mémoire de l'accueil (`accueil`), le descellement noté (`ouvertPar`, `noterLOuverture`, `meta` `puits_ouvert_par`) et `TABLES_DU_PUITS` : `puits_parties` (le journal, une ligne par partie, ses gestes dedans) et `puits_profils` (son résumé : profondeur, tirages, énigmes écrites faites), tenu à jour dans le lot même qui finit une partie
- `server/src/puits.ts` — les cinq routes (`GET /api/puits`, `POST /api/puits/parties`, `.../parties/:id/gestes`, `.../parties/:id/abandon`, `POST /api/puits/cordes`), `puitsFermePour`, et `descellerLePuits` (appelée là où ses maîtres sont lus de toute façon : l'accueil, la fin d'une épreuve de maître, la page)
- `client/src/views/PuitsApp.tsx` — la page (`/puits`) : une scène, comme la visite du Sphinx, et son scénario qui attend chaque toucher ; les gestes partent par paquets (à la fin, en quittant, après vingt secondes de silence). `client/src/views/puits/` : `Margelle.tsx` (le puits et l'atelier), `Salle.tsx` (l'énigme qu'on joue), `partie.ts` (ce qu'un coup fait à la liste des gestes, sans React), `Pieces.tsx` (glyphes, losanges, étoiles), `plateaux/` (un plateau et un dessin par moule), `puits.css`
- `client/src/puits.ts` — ce que la page charge à part, `lesFeuillesDuPuits` : la feuille du Sphinx et la sienne
- L'accueil (`components/AccueilDesRoles.tsx`) : `boutonDuPuits`, et la paire « Le Cabinet / Le puits » dans `AccueilJouer` (`.jouer-paire`, `styles.css`) ; `ProfilDAccueil.puits` (`shared/profil.ts`), posé par `profileRoutes.ts` de la mémoire de `PuitsStore.accueil`
- La maintenance (règle `qg.md`) : `puits` dans `PAGES_EN_MAINTENANCE`, ses quatre portes (`PORTES_DES_PAGES.puits`, 423 : commencer, rendre des gestes, abandonner, d'autres cordes) ; le puits y naît « bientôt »
- `server/test/puits-enigmes.test.ts` (chaque énigme résolue avant d'entrer, le rejeu, les charges malformées) · `puits-routes.test.ts` (les routes, sur un serveur jetable) · `puits-ecran.test.ts` (ce qui ne se voit qu'en lisant le code) · `puits-secrets.test.ts` (aucune réponse dans ce qui part avant la fin) ; `server/scripts/rendu-puits.ts` photographie la page (règle de la skill `regarder-le-rendu`)

## Les pièges

- **Un moule de plus entre à trois endroits**, et passe d'abord le banc d'essai
  (`puits-moules.ts`) : sa règle dans `shared/puits/moules/`
  et une ligne au catalogue (`MOULES_OUVERTS`, `FICHES_OUVERTES`), son plateau
  dans `client/src/views/puits/plateaux/` (`PLATEAUX`, `index.ts`) et son dessin
  à côté (`GLYPHES`, `glyphes.tsx` — à part du registre : un plateau qui dessine
  son moule l'importerait en rond) ; ses règles CSS dans `puits.css`, sous son
  préfixe (`pz-<xx>-`).
  `puits-ecran.test.ts` refuse un moule du catalogue sans plateau — sans lui, le
  serveur proposerait une corde que l'écran ne saurait pas jouer.
- **Un moule à secret ne quitte pas le serveur** (invariant 1) : une énigme dont
  la réponse se lit dans sa fiche — un code caché, le nom du menteur, une lettre
  en clair — vit dans `server/src/core/secretsDuPuits/`, jamais au catalogue
  partagé ; ni `shared/` ni `client/` n'importent ce dossier, même un type
  (`puits-secrets.test.ts`). Le téléphone n'en reçoit que **deux vues**, que le
  moule écrit champ par champ (`vue`, `voir` — jamais `{ ...f }` moins un
  champ : un champ ajouté plus tard partirait avec), et **chaque coup part au
  serveur**, qui le juge par la même route que les autres et rend la vue d'après
  (`IssueDesGestes.secret`, `perdu`) ; le téléphone ne rejoue rien
  (`PuitsApp.auServeur`). Ce qui se révèle — la réponse, son pourquoi — ne part
  qu'avec la fin (`FinDUnePartie.revele`, et son `bilan`, que le téléphone ne
  sait pas compter). Chaque moule nomme ses champs secrets (`secrets`) : le banc
  d'essai et l'épreuve les cherchent dans ses vues à toute profondeur, avec
  `explication`. Le secret d'une sonde se tire au départ, de la fiche et du tour
  (`depart(f, tour)`) : il change après une défaite. Son plateau dessine les
  vues, jamais la fiche ; ce qui doit survivre à un coup — les notes d'une
  grille, un brouillon de lettres — vit dans une mémoire de son module, par
  énigme : la salle remonte le plateau à chaque coup accepté, et une réponse
  fausse effacerait le brouillon.
- **La règle ne voit que de vrais coups.** Ce qu'on tient en main — qui embarque,
  quelle cruche on a touchée — vit dans le plateau, en état de composant, et la
  salle le remonte à chaque coup joué (`key={rang}`) : ce choix repart de rien.
  Un choix de l'écran dans la règle rendrait la partie impossible à rejouer
  d'après la seule liste de ses coups.
- **Le hasard d'un duel vient de la graine de la partie** (`hasardDuCoup`),
  jamais de `Math.random` : le téléphone et le serveur rejouent la même partie
  coup pour coup, et un autre hasard les ferait conclure autrement. Seules la
  graine d'une partie et celle d'une énigme tirée se tirent au hasard — à sa
  création, une fois, puis elles sont écrites (`commencer`).
- **L'écran n'affiche une fin que le serveur a rendue** (invariant 1) : le
  téléphone sait déjà qu'il a gagné, il le montre à peine, mais les étoiles, la
  chute et la profondeur sont celles de `IssueDesGestes.fin`. Un envoi perdu ne
  bloque pas la sortie ; des gestes déjà reçus ne se comptent pas deux fois
  (`depuis`), et ce que le serveur refuse arrête la liste là.
- **Un coup venu du téléphone se lit avec méfiance** : la règle reçoit n'importe
  quoi. `cruches.jouer` teste sa charge (`typeof`, un entier dans la plage), et
  `lireDesGestes` ne laisse passer que des objets (`coup`, ou `recommence`) ;
  `puits-enigmes.test.ts` (« une charge mal formée est un refus, jamais une
  exception ») les nourrit de charges tordues. Un moule de plus s'y ajoute : une
  exception dans un rejeu serait un 500, jamais un refus que le joueur lit.
- **Aucun composant n'importe une feuille de style** : les épreuves rendent les
  composants dans Node, où l'import d'une feuille lève. `lesFeuillesDuPuits`
  (`client/src/puits.ts`) les fait venir avec la page, avant sa scène — sinon la
  boîte paraîtrait nue. La page n'est jamais importée statiquement par l'accueil.
- **La scène reprend celle du Sphinx** (`.sx-scene`, sa boîte, ses `--sx-*`) :
  sa nuit et son or, sous tous les thèmes. Les classes du puits sont à lui,
  `pz-` (celles d'un plateau, `pz-<moule>-`), et **aucun texte ne passe sous
  0,6875 rem** (onze pixels), aucune taille en pixels : le texte agrandi agrandit
  le puits (`puits-ecran.test.ts`).
- **Les tables entrent dans le lot du réveil de la campagne**
  (`REVEIL_DU_CABINET.tablesEnPlus`, `server.ts`), jamais dans un `init` à elles :
  un aller-retour de plus avant que le port s'ouvre. Elles ne se posent que là où
  le puits existe (`puitsIci`). Le résumé (`puits_profils`) s'écrit **dans le
  même lot** que la fin de la partie : l'un sans l'autre, la profondeur et le
  journal divergeraient. Aucune lecture ne grandit avec l'histoire : la page lit
  deux lignes (le résumé et l'index partiel des parties en cours).
- **L'accueil lit `PuitsStore.accueil`, de la mémoire seule** : un profil qui
  n'a pas ouvert la page sur ce serveur n'a ni profondeur ni énigme en cours
  (`Partial<PuitsDAccueil>`, vide). Un aller-retour de plus à l'accueil coûte à
  chaque ouverture (`profil-charge.test.ts` compte ceux de l'accueil).
- **La page n'ouvre pas partout, et c'est le serveur qui le dit** :
  `ProfilDAccueil.puits` présent ou non, les routes en 404 quand le puits
  n'existe pas — **jamais un drapeau lu par le client** : la préproduction sert
  le même code que la production, le client ne sait pas où il est. Scellée, la
  page répond `{ fermee: 'bientot', maitres, pour }` ; en maintenance,
  `{ fermee: 'maintenance' }`. Fermée, ses quatre routes d'écriture répondent 423
  avant d'atteindre le magasin ; la page se dit fermée elle-même.
- **Le descellement n'écrit qu'une fois et garde le nom du premier**
  (`puits_ouvert_par` dans `meta`, `ON CONFLICT DO NOTHING`) : deux joueurs qui
  tiennent leurs douze maîtres au même instant, ou un second qui arrive après,
  n'effacent pas le nom. Seul un puits scellé (`bientot`) s'ouvre ainsi : un
  puits en maintenance ou déjà ouvert ne bouge pas. Un profil supprimé emporte
  ses parties et son résumé (`oublierProfil`), pas la page ouverte.
- **Sur l'accueil, la paire tient en une rangée de la hauteur d'une ligne**
  (`.jouer-paire`) : il reste 13 px en 360 × 640. Le puits ne passe pas
  sous le Cabinet, il se met à côté ; une ligne de plus à l'accueil se relance
  avec `rendu-accueil.ts`. Leur nom entier se dit à l'oreille.
- **Scellé, le puits n'a pas de bouton sur l'accueil** (le choix du propriétaire
  du 29 novembre 2026 : « ça fait vraie surprise, et les gens ne se disent pas :
  c'est quoi ce bouton ? ») : `AccueilJouer` ne le pose pas tant que sa page est
  « bientôt » pour lui (`etats.puits`), et l'accueil est alors celui d'un
  serveur sans puits, au caractère près (`puits-ecran.test.ts`). Un testeur et
  l'administrateur le voient (« En avant-première ») ; une fois ouvert, une
  maintenance l'éteint sans le retirer. Ne remets pas un bouton éteint « pour
  annoncer » : c'est ce qui a été refusé.
- **On quitte une énigme d'un toucher, sans « Quitter ? »** (`Salle`, la croix
  et son mot en haut à gauche — « il faut un bouton quitter pendant les
  énigmes », le même jour) : rien n'y est perdu, la partie attend et
  « Reprendre » la rouvre. **Le retour du téléphone remonte d'un écran** — de
  l'énigme à là d'où l'on venait, de l'atelier au puits — par une entrée
  d'historique marquée (`ENTREE_DU_PUITS`, `PuitsApp.tsx`) que la page pose dès
  qu'on quitte le puits et retire quand on y revient par un bouton ; rechargée
  sur une entrée marquée, elle la retire aussi. Sans elle, le geste du pouce en
  pleine énigme ramenait à l'accueil.
- **Une énigme tirée ne se retient pas dans `faites`** : il y en a sans fin, et
  le résumé grossirait à chaque partie. Elle se refait de sa graine (`Corde`), et
  l'or d'une énigme écrite ne se reprend jamais (le meilleur compte). Une corde
  ne fait descendre que du palier où on l'a prise.
- **Une énigme sans solution se gagne en le disant** (`Fiche.impossible`) :
  « C'est impossible » est un vrai coup (`{ impossible: true }`), que le serveur
  rejoue comme les autres, et la seule solution de son verdict
  (`puits-enigmes.test.ts`). Son bouton paraît sur **chaque** énigme de son moule,
  possible ou non — sinon il la trahirait —, et l'en-tête d'une énigme
  impossible ne dit pas son compte (`compteurDe` : « sur 1 » dirait qu'il n'y a
  rien à poser). Sa solution se dit en mots (`explication`).
- **Un duel** : `jouer` sert aux deux camps (l'état dit à qui c'est le tour),
  `riposte` rend un coup que `jouer` accepte, et `rejouer` les enchaîne. À
  l'écran, le coup du joueur se voit d'abord, plateau figé, puis celui du Sphinx
  (`apresUnCoup` : `avantLaRiposte`, et le plateau d'une défaite refait au hasard
  même du rejeu, `hasardDuCoup` au rang du geste). Un duel n'a pas de solution à
  rejouer : après la langue au chat, sa stratégie se dit en mots (`explication`).
  Une épreuve qui veut une corde à rejouer en demande d'autres jusqu'à en avoir
  une (`puits-routes.test.ts`).
- **Une case de plateau peut descendre sous 44 px, pas sous 36** : neuf pierres en rang, ou un échiquier
  de huit cases n'en a pas 44 dans un téléphone de 360 (`rendu-puits.ts` le
  mesure). Tout autre bouton garde ses 44 px.
- **Les photos et les textes ne disent aucune solution** : `rendu-puits.ts` joue
  la solution des énigmes pour la photographier — elle ne se montre jamais dans un
  compte rendu, un commit, ni la doc. Il ne lit rien de `server/content/sphinx/`.
