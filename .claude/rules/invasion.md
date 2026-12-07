---
paths:
  - "shared/invasion.ts"
  - "server/src/invasion.ts"
  - "server/src/core/invasion.ts"
  - "client/src/views/{Invasion,TutorielDeLInvasion}.tsx"
  - "client/src/components/{QgInvasion,BandeauDeLInvasion,FigureDeLInvasion}.tsx"
  - "client/src/components/invasion-peinte.ts"
  - "client/src/invasionEnVue.ts"
  - "server/scripts/anime/croquis-de-l-invasion.ts"
  - "server/test/{invasion,invasion-regles}.test.ts"
  - "server/scripts/{rendu-invasion,calibrage-invasion}.ts"
---

# L'Invasion

Tout le serveur ensemble contre les Amnésiens, qui dévorent le savoir du
monde : une carte de vingt-cinq pays autour de la France, puis le
vaisseau-mère, à reprendre en assauts de dix questions, une saison
programmée au QG (`/admin#invasion`). Dans l'onglet des sentiers de la
campagne (`/campagne#invasion`), aux profils seulement. La page produit :
`docs/produit/l-invasion.md` ; la maquette, le plan et les décisions du
propriétaire : `retours/2026-12-06/l-invasion/`.

## Les fichiers

- `shared/invasion.ts` — les règles pures : la carte (`TERRITOIRES`, `ROUTES_DE_LA_CARTE`, les anneaux), un assaut (`ASSAUTS_PAR_JOUR`, `QUESTIONS_PAR_ASSAUT`, `SEUIL_D_UN_ASSAUT`, `DEGATS` par niveau, `ASSAUT_REUSSI`), les bonus qui ne s'additionnent pas — le plus fort compte : la brèche d'un maître (`BRECHE`), l'appel du Général (`APPEL`, celui qui tient les douze maîtres), l'escouade complète d'un bastion (`ESCOUADE`) — et le tir groupé du jour (`TIR_GROUPE`), la riposte de la nuit (`RIPOSTE`), le vaisseau à vingt territoires (`VAISSEAU_A`), l'emprise de chaque anneau (`EMPRISE_PAR_ANNEAU`, mesurée par `calibrage-invasion.ts`), le butin (`PALIERS_DU_BUTIN`, `CLES_DU_BUTIN`, `NOMS_DU_BUTIN`, `ASSAUTS_POUR_AVOIR_AIDE`) ; et le pli (`etatDeLaSaison`), qui refait toute la saison de ses assauts et de ses appels
- `server/src/core/invasion.ts` — `InvasionStore` : les saisons (programmer, « Commencer maintenant », arrêter), la carte gardée tant que le journal ne bouge pas, les assauts (des séries de la campagne au mode `invasion`), les appels, la plaque d'une saison close, la distribution du butin ; `server/src/invasion.ts`, ses routes
- `client/src/views/Invasion.tsx` — le volet de la campagne, la carte habitée, un territoire, l'assaut, sa fin, l'appel ; `client/src/components/QgInvasion.tsx`, le QG
- `client/src/views/TutorielDeLInvasion.tsx` — le tutoriel en cinq images, plein écran, une phrase chacune, animé en CSS seul (`.inv-tuto`, `.tuto-*`) ; `client/src/components/BandeauDeLInvasion.tsx`, l'annonce de l'accueil ; `client/src/invasionEnVue.ts`, l'onglet retenu sur ce téléphone
- `client/src/components/FigureDeLInvasion.tsx` · `invasion-peinte.ts` · `server/scripts/anime/croquis-de-l-invasion.ts` — les figures de l'ennemi (l'Amnésien, le Colosse d'un bastion, le vaisseau-mère) et la carte de nuit, peintes ; `invasion-peinte.ts` est écrit par `decors.ts --livrer`, la carte se peint sur son croquis

## Les pièges

- **La saison est une dérivation des journaux** (invariant 14) : rien
  n'est écrit de la carte, tout se replie des assauts de la saison
  (`assautsDeLaSaison`, du journal des réponses de la campagne en mémoire)
  et de ses appels, triés par l'instant de chaque réponse, puis par
  l'identifiant de l'assaut, puis par son rang. **Deux réponses au même
  instant se départagent par un identifiant tiré au hasard** : une épreuve
  ou un rendu qui fige son horloge voit le dernier coup sur un territoire
  aller à l'un puis à l'autre — leur horloge avance d'une milliseconde à
  chaque lecture (`horlogeDuJour: () => ++horloge.t`).
- **L'emprise d'une saison s'écrit entière à sa programmation**, chaque
  anneau compris : gardée par écart au code, un calibrage de
  `EMPRISE_PAR_ANNEAU` aurait changé une saison déjà en cours.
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
  jamais repris (invariant 22). Le Transfuge se donne en plus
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
  `EtatDesSentiers.invasion` et `ProfilDAccueil.invasion` absents
  (`InvasionStore.enVuePour`). Close, elle se montre trois jours, la carte
  figée à sa fin (`etatDe` s'arrête à `fin`), et ses gestes disent « La
  saison est finie », jamais « pas commencé » (`refusHorsSaison`). La page des
  sentiers n'a la barre des volets que si l'Invasion se montre — retenue sur
  le téléphone pour ne pas sauter (`invasionEnVue.ts`, que l'accueil écrit
  aussi) —, et `#invasion` hors de ses jours ramène aux sentiers.
  `rendu-invasion.ts` sort en erreur si l'onglet paraît la veille ou passé
  trois jours.
- **L'accueil lit l'Invasion de mémoire, sans son point d'or**
  (`enVuePour(id, { sansLePoint: true })`) : l'accueil se lit d'un lot par
  magasin (règle `profil.md`), et ses assauts du jour en seraient un de plus.
  Son annonce (`BandeauDeLInvasion`) prend la place de l'affiche d'une
  nouveauté — le Grand Prix passe devant —, tant que la saison tourne et
  qu'il n'a pas vu le tutoriel.
- **Le tutoriel vu se retient par saison, au serveur** (`invasion_tutoriels`,
  `voirLeTutoriel`, `POST /api/campagne/invasion/tutoriel`) : il s'ouvre de
  lui-même à la première visite d'une saison ouverte, sur aucun autre
  appareil ensuite, et efface l'annonce ; une saison qui revient se raconte de
  nouveau. Ses scènes posent chaque figure à son état final et l'animent depuis
  l'état d'avant (`backwards`) : sous « moins de mouvement », chacune est sa
  dernière image. Le cadre d'une scène a la proportion de la carte (358 × 300)
  — ses figures se posent aux places de `TERRITOIRES`. Un voile plein, modal,
  qui retire le décor du thème (`.inv-tuto-voile`, règle `css.md`).
- **La carte se peint sur son croquis, jamais d'après des mots** : elle n'est
  pas un planisphère — l'Europe au milieu, les Amériques serrées à gauche —, et
  ses terres sont tracées autour des points des territoires
  (`croquis-de-l-invasion.ts`, `TERRES`, qui refuse un territoire en mer). Un
  territoire déplacé dans `TERRITOIRES` redemande la carte : le croquis, puis
  `decors.ts --repeindre=invasion-carte`. La carte et ses figures sont un objet
  peint qu'aucun thème ne repeint (le bloc « La carte habitée » de
  `styles.css`). Toucher la carte prend le territoire le plus proche
  (`PORTEE_DU_DOIGT`) ; la liste des fronts reste le chemin du clavier et du
  lecteur d'écran.
- **La préproduction essaie une saison à l'instant** : « Commencer
  maintenant » au QG la fait partir aujourd'hui, « Arrêter » la clôt sur
  l'heure (sa plaque, son butin). Une saison de la production se programme
  au plus tôt pour le lendemain.
- **Ses peintures** passent par leurs chaînes (skill `peindre`) : la
  Mémoire du monde par `legendaires.ts`, la Terre rallumée et la marche du
  Signal par `decors.ts` (son groupe `invasion`), le Transfuge par
  `compagnons.ts transfuge --style=lumineux` — sa métamorphose de l'Éclat,
  le transfuge-nébuleuse, par `--eclat=nebuleuse`, son cristal et son
  éclipse essayés et gardés de côté (`ecartee`) — ; leurs originaux, gardés sous
  `retours/2026-12-06/l-invasion/peintures/`, se recopient dans `export/`
  avant de rien repeindre.
- `server/scripts/rendu-invasion.ts` photographie chaque écran, le QG
  compris ; `calibrage-invasion.ts` joue des saisons de joueurs inventés
  (`--joueurs`, `--jours`, `--emprise`, `--chercher`) : avec dix joueurs par
  jour, le vaisseau tombe une saison sur cinq.
