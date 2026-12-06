---
paths:
  - "shared/invasion.ts"
  - "server/src/invasion.ts"
  - "server/src/core/invasion.ts"
  - "client/src/views/Invasion.tsx"
  - "client/src/components/QgInvasion.tsx"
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
- `client/src/views/Invasion.tsx` — le volet de la campagne, la carte, un territoire, l'assaut, sa fin, l'appel ; `client/src/components/QgInvasion.tsx`, le QG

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
