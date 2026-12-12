# L'Invasion — renforts et batailles

Conception du 12 décembre 2026, une semaine avant la saison 1 (19 décembre 2026 – 3 janvier 2027, seize jours).
Lecture seule : rien n'a été modifié ni committé dans le dépôt. Les mesures viennent du calibrage du dépôt
(`server/scripts/calibrage-invasion.ts`) et d'un script jetable qui rejoue ses joueurs inventés avec le vrai pli
(`etatDeLaSaison`, importé tel quel de `shared/invasion.ts`) — voir l'annexe.

Les deux demandes du propriétaire :

- **A** — « avoir un petit [plus] pour les joueurs qui jouent beaucoup, d'avoir un moyen de participer un peu plus que
  3 fois aux assauts » ;
- **B** — « que les gens puissent déclarer des batailles sur un thème qu'ils ont choisi […] un truc un peu épique où
  tout le monde peut rejoindre pour essayer de repousser l'ennemi ».

## 0. En bref

| | Recommandé | Taille | Quand | Ce que ça fait à l'équilibre |
|---|---|---|---|---|
| **A** | **A1 — Le renfort** : ses trois missions du jour faites, un quatrième assaut | petit | avant le 19 | +9 % d'assauts si la moitié de ceux qui mènent leurs trois le gagnent : le vaisseau passe de 23 % à 45 % des saisons → emprise × 1,10 à la programmation |
| **B** | **B1 — La Bataille** : déclarée la veille par un résistant, sur un territoire et un thème ; un jour de Paris, une jauge commune, le coup tombe à minuit, +50 % si elle est pleine | moyen | en surprise de mi-saison (le 26 décembre), sinon à la saison 2 | prise sur les assauts du jour et à +50 % : neutre à toutes les tailles de serveur (17 à 20 % contre 21 à 25 %) → aucune retouche |

La corde commune est très tendue : à dix joueurs par jour, **+9 % d'assauts font passer le vaisseau de 23 % à 45 %**,
+17 % à 73 %, +25 % à 93 %. Tout ce qui ajoute des assauts se paie en emprise, et l'emprise d'une saison s'écrit à sa
programmation : A se décide donc **avant** de programmer la saison 1. B, elle, peut être conçue pour ne rien ajouter —
c'est ce que je recommande.

## 1. Ce qui contraint

Ce que le propriétaire a déjà décidé, mot pour mot, et que A ou B touchent :

- « **3 assauts de 10 questions par jour, sans cumul ni achat** » (`retours/2026-12-06/l-invasion/README.md`, une
  recommandation retenue par « Sinon les recommandations me vont »). Le commentaire de `ASSAUTS_PAR_JOUR` :
  « Un assaut par repas, sans plus : assez pour revenir chaque jour, pas assez pour qu'un seul fasse tout. »
- « **Je ne veux pas rajouter de drapeaux ou choses comme ça dans la collection** » — rien de ce qui suit ne donne un
  objet, un trophée ni une case.
- « je veux **mettre en valeur justement les actions des gens qui aident** à l'effort de guerre » — une bataille
  nomme qui l'a déclarée et qui l'a menée, dans la chronique et sur la plaque ; elle ne rapporte rien.
- « que l'onglet "L'Invasion" ne soit pas visible **pour permettre la surprise** […] C'est un évènement en saison
  qui revient quand je le lance » — rien ne s'annonce avant la première minute de la saison.
- Le tutoriel : « simplement et très visuel […] **Il faut pas qu'il y ait trop de texte** ».
- « Ce que je ne veux pas c'est **surcharger l'accueil** » — l'épingle ne prend pas une ligne.
- La fiche d'un territoire : « que les fronts et lancer l'assaut tienne **sans avoir besoin de Scroll** […] les gens
  ne lisent pas » — 380 px en 360 × 640, une ligne de plus la fait défiler (`rendu-invasion.ts`, `mesurerLaFiche`).
- « je ne veux pas que les gens reçoivent trop de notifications, **uniquement le quiz du jour** » (le 13 octobre
  2026, règle `rappel-et-installation.md`) — une bataille ne sonne sur aucun téléphone.
- « un territoire libéré ne se perd jamais : une saison ne recule pas pendant les vacances » (`RIPOSTE`).
- Les Généraux : « c'est le palier d'après les maîtres » — leur appel reste à eux.
- Dans le plan, « Plus tard : une mission du jour sur l'Invasion ; un quiz de soirée qui compterait comme l'assaut
  de la salle ».

Et ce que le code impose :

- **Invariant 14** — la carte est un pli des journaux (`etatDeLaSaison`), rien n'en est écrit. Un nombre du pli
  changé en cours de saison rejoue toute la saison, « jusqu'à défaire une libération » (`docs/reference/baremes.md`).
- **Le quota n'est pas dans le pli** : les trois assauts se jugent au départ d'un assaut
  (`InvasionStore.commencer` passe `parJour` à `CampagneStore.commencerUnAssaut`). Le changer ne rejoue rien.
- **L'emprise d'une saison s'écrit entière à sa programmation**, et le QG ne règle ensuite que les anneaux que le
  front n'a pas atteints. Mesuré (vingt saisons à dix joueurs par jour) : l'anneau 3 est atteint le **jour 1** (le
  Canada, derrière l'Irlande), l'anneau 2 le **jour 3**, l'anneau 4 le **jour 7**, le vaisseau le **jour 14**. À
  mi-saison, seul le vaisseau se règle encore.
- **Invariant 8** — aucun avantage face aux autres ; l'absence plutôt que l'infériorité : une chose qu'on n'a pas ne
  se montre pas en gris.
- **Invariant 15** — les héros sont des classements (`classer`) : un assaut de plus y pèse.

## 2. Le calibrage aujourd'hui

`npx tsx scripts/calibrage-invasion.ts --joueurs N`, quarante saisons de seize jours, l'emprise d'office
(200 / 320 / 400 / 480, 1 200 au vaisseau). Le jour d'un palier : la médiane, puis la moyenne entre parenthèses.

| Joueurs par jour | Territoires libérés | Fond (7) | Thème (13) | Compagnon (19) | Vaisseau tombé | L'emprise qui le fait tomber 1 saison sur 5 |
|---|---|---|---|---|---|---|
| 5 | 12 (9 à 13) | j 9 (9,1) | 25 % des saisons, j 16 | jamais | 0 % | × 0,42 → 83 / 133 / 166 / 200 / 499 |
| 7 | 16 (14 à 19) | j 6 | j 12 | 3 % | 0 % | — |
| **10** | 21 (20 à 23) | j 4 (4,5) | j 9 (8,7) | j 13 (13,1) | **23 %**, j 16 (15,7) | × 1,01 (l'emprise d'office) |
| 13 | 25 (21 à 25) | j 4 | j 7 | j 10 | 93 %, j 13 | — |
| 20 | 25 | j 3 (2,6) | j 5 (4,7) | j 7 (6,8) | 100 %, j 9 (9,3) | × 2,08 → 415 / 664 / 830 / 996 / 2 490 |
| 40 | 25 | j 1 | j 2 | j 3 | 100 %, j 5 | × 4,39 → 878 / 1 405 / 1 756 / 2 108 / 5 269 |

Trois lectures :

1. **L'activité commande tout.** De sept à treize joueurs par jour — l'activité de novembre —, la saison passe de
   « personne n'atteint le compagnon » à « le vaisseau tombe presque toujours ». A et B pèsent moins que cette
   incertitude : le réglage au QG sur les vrais venus reste le premier levier.
2. **L'emprise suit le nombre de joueurs, un peu plus que proportionnellement** (× 0,42 à cinq, × 4,39 à quarante) :
   à plusieurs, le tir groupé et les escouades tombent plus souvent.
3. Une fois l'emprise réglée sur sa taille, **chaque serveur vit la même saison** : le fond vers le jour 5, le thème
   vers le 9, le compagnon vers le 13, le vaisseau une fois sur cinq au dernier jour. C'est cette saison-là qu'il
   faut garder.

Dans le modèle, 30 % des venus mènent un assaut, 35 % deux, 35 % trois : 20,5 assauts par jour à dix joueurs. Ce
sont ces 35 % — ceux qui vont au bout de leurs trois — que A vise.

## 3. A — participer plus de trois fois

Trois options, classées. Les chiffres sont à dix joueurs par jour et à l'emprise d'office, sauf mention.

### A1 — Le renfort (recommandé)

1. **La règle** : « Tes trois missions du jour faites : un assaut de renfort. »
   **À l'écran** : sur le tableau de bord de la carte, les trois pions des assauts (`.inv-pions`) ; un quatrième,
   d'or, n'y paraît qu'une fois gagné — jamais une case grise (zéro mot). Les trois assauts faits et le tampon pas
   encore posé, la ligne « Assauts faits · à minuit » devient « Assauts faits · un renfort t'attend aux missions »
   (sept mots, à la place, et elle mène à la feuille des missions) : seuls ceux qui vont au bout de leurs trois la
   lisent. Le tutoriel ne change pas — « Trois assauts par jour chacun » reste vrai pour tous.
2. **Comment ça se gagne, ses limites** : le tampon du jour (les trois missions faites, la ligne
   `RANG_DES_TROIS` de `profile_missions`, `faite_le` posé) le jour de Paris même. Un seul par jour, perdu à minuit,
   jamais acheté. Les missions se font surtout ailleurs (le quiz du jour, les sentiers ou le Cabinet, une
   découverte) : c'est bien « ceux qui jouent beaucoup ». Un joueur seul plafonne à quatre assauts, 60 à 80
   d'emprise par jour contre 200 à 480 par territoire : il ne fait rien tomber seul. Les deux horloges sont déjà le
   jour de Paris au serveur (`jourDe`, `minuitDe`) : pas de fuseau, pas d'heure de téléphone. Le cas limite — une
   mission finie à 23 h 58, l'assaut lancé à 0 h 01 — est perdu : la ligne dit « jusqu'à minuit ».
   Variante plus large : le quiz du jour joué suffit (presque tous les actifs l'auraient : c'est le cas « tous » du
   tableau).
3. **L'équilibre, mesuré** :

   | Qui gagne son renfort, parmi ceux qui mènent leurs trois | Assauts par jour | Thème | Compagnon | Vaisseau | L'emprise pour 1 sur 5 |
   |---|---|---|---|---|---|
   | personne (aujourd'hui) | 20,5 | j 9 (8,7) | j 13 (13,1) | 23 %, j 16 (15,7) | × 1,01 |
   | la moitié | 22,4 (+9 %) | j 8 (7,9) | j 12 (12,0) | **45 %**, j 15 (15,1) | **× 1,09** → 219 / 350 / 438 / 525 / 1 313 |
   | tous | 23,9 (+17 %) | j 7 (7,4) | j 11 (11,2) | **73 %**, j 15 (14,8) | **× 1,17** → 234 / 374 / 468 / 561 / 1 403 |

   Aux autres tailles, la moitié qui le gagne, chaque serveur à son emprise « 1 sur 5 » : 28 % à cinq joueurs (20 %
   sans), 70 % à vingt (25 %), 75 % à quarante (21 %) ; il faut **+9 à +13 % d'emprise** pour revenir à une saison
   sur cinq. À cinq joueurs et à l'emprise d'office, le renfort ne change presque rien (12 → 13 territoires).
   **À retoucher** : `EMPRISE_PAR_ANNEAU` × 1,10 (220 / 352 / 440 / 528 / 1 320), avant de programmer la saison.
4. **Ce qu'elle demande** :
   - *Données* : rien de neuf. Le tampon est déjà une ligne écrite une fois, jamais reprise ; le pli ne change pas —
     il ne connaît pas le quota. La trace d'un renfort est l'assaut lui-même (`campagne_series`, mode `invasion`).
   - *Serveur* : `InvasionStore.commencer` passe `parJour: ASSAUTS_PAR_JOUR + (tampon ? ASSAUTS_DE_RENFORT : 0)` à
     `commencerUnAssaut`, qui juge déjà `demande.parJour` ; `vueDuJoueur` rend `assautsDuJour: { faits, parJour,
     renfort }` — une lecture du tampon, de front avec `estGeneral`. Aucune route de plus.
   - *Écrans* : `TableauDeBord` et l'autre ligne des pions (`client/src/views/Invasion.tsx`, vers les lignes 714 et
     1525 — elles dessinent déjà `parJour` pions) ; la phrase du QG « chaque profil mènera 3 assauts par jour »
     (`QgInvasion.tsx`) ; en saison, « + 1 assaut de renfort » à la fin de la partie qui pose le tampon
     (`MissionsDeLaFin`).
   - *Tests* : dans `invasion.test.ts` — le quatrième refusé sans tampon, accepté avec, le cinquième refusé, le
     tampon d'hier qui ne vaut pas aujourd'hui ; `documentation.test.ts` (`ASSAUTS_DE_RENFORT` aux barèmes, le champ
     dans l'API) ; `rendu-invasion.ts` (quatre pions en 360 de large) ; `--renfort` au calibrage.
   - *Taille* : **petit** — une journée, rendus compris.
5. **Ses risques** :
   - *Occasionnels* : ils ne voient rien de plus (l'absence). Chez les héros, le Bélier d'un assidu prend jusqu'à
     un tiers d'avance — c'est déjà vrai entre un et trois assauts, et les héros ne rapportent rien.
   - *Un renfort gagné mais pas là* : le tampon ne s'écrit qu'à une lecture des missions (`GET /api/joueur/missions`).
     La carte doit les relire à son ouverture (`relireLesMissions`), sinon « j'ai fini mes missions, où est mon
     renfort ? ».
   - *Surprise, lisibilité* : rien avant la saison, rien dans le tutoriel, zéro ligne de plus sur la fiche.
   - *Ce qu'elle contredit* : la lettre de « 3 assauts de 10 questions par jour » et le « sans plus » du commentaire
     de `ASSAUTS_PAR_JOUR` ; elle garde « **sans cumul ni achat** ».
6. **Quand** : **avant le 19 décembre, sans danger** — à condition de monter l'emprise avant de programmer la
   saison. En cours de saison aussi (le pli ne change pas, le passé non plus), mais alors l'emprise des anneaux 1 à
   3 ne se règle plus : sans retouche, le vaisseau tombe 45 % des saisons au lieu de 23 %.

### A2 — La relève

1. **La règle** : « Les assauts que les autres n'ont pas menés hier sont à prendre : deux au plus chacun. »
   **À l'écran** : sur le tableau de bord, une fois ses trois faits, « Relève : 7 » et un bouton (un mot, un nombre).
2. **Ses limites** : la réserve du jour = pour chaque résistant venu hier, trois moins ses assauts d'hier ; elle
   baisse d'un à chaque assaut pris au-delà de trois. Deux par joueur et par jour. Le serveur ne mène donc jamais
   plus de trois assauts par tête de la veille : c'est **borné par construction**. La course de 0 h 01 (Paris)
   avantage les couche-tard : la relève ne s'ouvrirait qu'à midi.
3. **L'équilibre, mesuré** : la moitié de la réserve prise, 23,4 assauts par jour (+14 %), compagnon j 11 (11,6),
   vaisseau **73 %** ; toute la réserve prise, 25,4 (+24 %), compagnon j 10 (10,5), vaisseau **90 %**, j 14.
   À retoucher : × 1,15 à × 1,25 environ (estimé du surcroît d'assauts, non recherché).
4. **Ce qu'elle demande** : aucune table — la réserve se relit des `campagne_series` d'hier et d'aujourd'hui
   (invariant 14) ; un verrou commun à tous les profils au départ d'un assaut (deux joueurs sur le dernier) ; un
   champ dans la vue, un bouton ; des épreuves de course. **Moyen**.
5. **Ses risques** : un nombre de plus à comprendre ; la course ; elle s'éteint quand le serveur va bien — plus
   chacun joue ses trois, moins il reste à prendre : le « petit plus » des assidus dépend de l'absence des autres.
   Elle contredit « **sans cumul** » : c'est un cumul, à l'échelle du serveur.
6. **Quand** : en cours de saison sans toucher au passé ; avant le 19, le verrou commun est un risque de trop.

### A3 — La solde

1. **La règle** : « Un assaut de plus : 25 confettis. Deux par jour. » **À l'écran** : un bouton sous les pions,
   après le troisième assaut.
2. **Ses limites** : le prix d'une vie des sentiers (`PRIX_D_UNE_VIE`), deux par jour, sans cumul.
3. **L'équilibre, mesuré** : si 30 % de ceux qui mènent leurs trois en achètent un et 20 % deux, 23,0 assauts par
   jour (+12 %), vaisseau **65 %** ; si tous en achètent deux, 25,6 (+25 %), compagnon j 10 (9,8), vaisseau
   **93 %**, j 14 (13,5). À retoucher : × 1,12 à × 1,25 environ (estimé, non recherché), sans savoir d'avance où
   l'on tombera — cela dépend des soldes.
4. **Ce qu'elle demande** : une table d'achats (profil, saison, jour, prix — un achat garde le prix payé, comme
   `profile_vies`), le solde relu (`achatsDe`), la page Économie du QG et `qg-economie.test.ts`, une route d'achat
   sous `unAchatALaFois`. **Moyen**.
5. **Ses risques** : elle contredit mot pour mot « **sans cumul ni achat** ». Elle froisse l'invariant 8 : un
   vétéran à 3 000 confettis s'offre le Bélier pour 800 sur la saison, un nouveau venu non — un avantage acheté dans
   un classement, même sans récompense. Un assaut rend environ sept confettis : on paie pour jouer.
6. **Quand** : techniquement en cours de saison ; déconseillée.

Écartées sans les mesurer : le **cumul personnel** (ses assauts non menés reportés au lendemain — il sert
l'irrégulier, pas celui qui joue beaucoup, et contredit « sans cumul ») ; le **renfort au mérite** (un quatrième
assaut pour trois réussis — il donne plus à ceux qui frappent déjà le plus fort).

## 4. B — déclarer une bataille

Trois options, classées. Toutes tirent leurs questions du catalogue (`shared/sujets.ts`) ; la base à venir est au
bout de la section.

### B1 — La Bataille (recommandée)

1. **La règle** : « Demain, bataille en Grèce sur Harry Potter : remplissez la jauge avant minuit, tout ce qui y
   tombe frappe 50 % plus fort. »
   **À l'écran** (aucune ligne de plus nulle part : chaque élément prend la place d'un autre) :
   - *La veille*, dès la déclaration : sur la carte, le repère du territoire porte deux épées ; sur le tableau de
     bord, à la place de la ligne de l'appel du Général, l'avatar de qui l'a déclarée et « Demain : bataille · Grèce
     · Harry Potter » (cinq mots) ; dans la chronique, « Léa déclare la bataille de Grèce ».
   - *Le jour* : sur l'accueil, l'épingle change de point (deux épées au lieu du point d'or) et l'annonce reprend
     l'emplacement de « L'Invasion a commencé » : « Bataille aujourd'hui : la Grèce » jusqu'à sa visite. Sur la
     carte, la même ligne du tableau de bord devient la jauge : « Bataille de Grèce · 37 / 90 · jusqu'à minuit », et
     le geste du moment « Rejoindre la bataille ». Sur la fiche du territoire, la barre d'emprise porte la jauge ;
     une pastille « Bataille +50 % » prend la place de celle de l'appel ; le front de la bataille — le thème déclaré
     — se pose en premier, choisi d'office.
   - *Le lendemain*, à la première visite : une carte plein écran dans le style du tutoriel, une phrase — « Bataille
     de Grèce : gagnée ! » ou « Les Amnésiens ont tenu la Grèce » —, le coup qui tombe sur la barre, les avatars de
     ceux qui y étaient, « déclarée par Léa » ; puis la carte rejoue ce qui a été libéré, comme aujourd'hui (« Repris
     depuis ta visite »).
2. **Comment ça se déclenche, ses limites** :
   - **Qui** : tout résistant qui « a aidé » — cinq assauts dans la saison, le seuil du butin, déjà connu. **Une
     bataille par résistant et par saison**, **une par jour pour tout le serveur** (la première déclarée vaut, comme
     les appels : `PRIMARY KEY (saison, jour)`).
   - **Où** : un territoire au front qui garde plus de la moitié de son emprise — on ne gèle pas un territoire qui
     allait tomber. Bastions et vaisseau compris : ce jour-là, la bataille tient lieu d'escouade.
   - **Sur quel thème** : un sujet du catalogue, par la feuille du choix qui existe (`ChoixDuTheme.tsx`), réduite
     par le serveur à ceux qui tiennent l'anneau. Mesuré sur la base livrée (29 171 questions) : **98 à 102 sujets
     sur 104** ont vingt questions à chaque marche de chaque anneau ; **26 ne sont sur aucun front** — Astérix,
     Friends, Kaamelott, Le Seigneur des anneaux, Game of Thrones, la BD et le manga, le polar, les rois de France,
     Paris, les années 2000… Un thème ne sert qu'une fois par saison. Pas de thème libre : il faudrait écrire les
     questions et modérer le texte.
   - **Quand** : déclarée le jour J, jusqu'à 23 h 59 (Paris), pour le jour J + 1 — tout le monde la voit venir.
     Elle dure le jour de Paris entier, de minuit à minuit : chaque fuseau y a des heures d'éveil, et tout se lit à
     l'horloge du serveur (`VueDeLInvasion.maintenant`). Pas de déclaration la dernière nuit (« La saison finit
     cette nuit »), ni avant le jour 2 (cinq assauts) : la première bataille possible est au jour 3.
   - **La rejoindre** : jouer ce jour-là un de ses assauts sur ce territoire — le front de la bataille ou l'un des
     trois autres. **Pas d'assaut de plus** : elle se prend sur les trois du jour (et sur le renfort).
   - **La jauge** : les bonnes réponses données ce jour-là sur le territoire. L'objectif se fixe à minuit, de la
     veille : 9 bonnes réponses par résistant venu la veille à l'anneau 1, 7 à l'anneau 2, 5, 4, puis 2,5 au
     vaisseau (trois têtes au moins) — les valeurs de la mesure, à refaire sur les vraies réponses. À dix venus, 90 en Europe : dix assauts honnêtes, la moitié des forces du jour. Un plus
     faible la fait monter comme un autre ; personne ne la fait baisser.
   - **Le dénouement** : tout ce qui tombe ce jour-là sur le territoire **attend minuit** (les dégâts « en
     attente », que les bastions font déjà connaître). À minuit, il tombe d'un coup — à **+50 %** si la jauge est
     pleine et que trois résistants différents y ont joué, tel quel sinon. Le plus fort bonus compte : un appel n'y
     ajoute rien, une brèche (× 2) reste devant.
   - **La victoire** : un seul coup, visible — à dix joueurs, une dizaine d'assauts tenus, environ 150 d'emprise,
     225 avec le bonus : plus qu'un territoire d'Europe, la moitié d'un territoire d'Asie. Le territoire tombé garde « Bataille de Léa » sur sa fiche ; la chronique et
     la plaque les comptent (« 5 batailles gagnées sur 8 »).
   - **La défaite** : rien ne se perd — « une bonne réponse compte toujours », comme une escouade échue — et rien
     ne se reprend. Elle coûte pourtant, sans règle punitive : les forces du jour ont attendu minuit sur un
     territoire au lieu d'en finir d'autres. Mesuré : **si toutes les batailles étaient perdues, le vaisseau ne
     tomberait jamais** (0 % contre 23 %) et le compagnon ne viendrait que 88 % des saisons, au jour 14 (14,5).
   - **L'abus** : un par jour et par serveur, un par personne, pour le lendemain, sur un thème du catalogue. Un
     joueur seul ne la gagne pas (trois résistants). Le propriétaire peut en retirer une au QG (journal des gestes).
     Un territoire libéré avant minuit : la bataille n'a pas lieu, la déclaration est rendue.
3. **L'équilibre, mesuré** (une bataille par jour dès le jour 3, sur le front le plus tenu deux fois sur trois) :

   | À dix joueurs, emprise d'office | Batailles gagnées | Fond | Thème | Compagnon | Vaisseau |
   |---|---|---|---|---|---|
   | sans bataille | — | j 4 (4,5) | j 9 (8,7) | j 13 (13,1) | 23 %, j 16 |
   | +50 %, 30 % des assauts du jour la rejoignent | 23 % | j 5 (5,1) | j 9 (9,3) | j 14 (13,7) | 18 % |
   | **+50 %, la moitié la rejoignent** | 72 % | j 5 (5,0) | j 9 (9,0) | j 14 (13,4) | **18 %** |
   | +50 %, 70 % la rejoignent | 96 % | j 5 (5,1) | j 9 (9,5) | j 14 (14,3) | 3 % |
   | doublé, la moitié la rejoignent | 72 % | j 5 (4,8) | j 9 (8,9) | j 13 (12,9) | 23 % |
   | doublé, une bataille tous les deux jours | 79 % | j 5 (4,9) | j 9 (8,8) | j 13 (12,8) | 38 % |
   | doublé, dès le jour 8 seulement | 76 % | j 4 (4,5) | j 9 (8,9) | j 13 (13,0) | 23 % |
   | variante : un assaut **de plus** pour chacun, le coup à l'instant, doublé | 35 % | j 4 (4,1) | j 7 (7,3) | j 10 (10,4) | **98 %**, j 14 → emprise × 1,41 |

   Et à chaque taille, chacune à son emprise « 1 sur 5 », la moitié des assauts dans la bataille :

   | Joueurs par jour | Sans bataille | Bataille à +50 % | Bataille doublée | L'emprise pour 1 sur 5, doublée |
   |---|---|---|---|---|
   | 5 | 20 % | — | 20 % (65 % gagnées) | × 0,43 (+2 %) |
   | 10 | 23 % | 18 % | 23 % (72 %) | × 1,04 (+3 %) |
   | 20 | 25 % | 20 % | **60 %** (78 %) | × 2,33 (+12 %) |
   | 40 | 21 % | 17 % | **63 %** (84 %) | × 4,95 (+13 %) |

   **Ce que ça dit** : prise sur les assauts du jour, la bataille n'ajoute pas un assaut ; son bonus paie ce que la
   concentration coûte. **À +50 %, elle est neutre à toutes les tailles** — aucune retouche de
   `EMPRISE_PAR_ANNEAU`. Doublée, elle est neutre jusqu'à dix joueurs (le coup déborde un territoire d'Europe à
   200, et le surplus se perd) mais pèse +12 à +13 % d'emprise à vingt et quarante. +50 % est aussi le nombre que
   les joueurs connaissent déjà : l'appel, l'escouade. Elle se gagne quand environ 40 % des assauts du jour y vont
   (23 % gagnées à 30 %, 72 % à la moitié, 96 % à 70 %) : gagnable, perdable. Trop de monde y gaspille des coups à
   l'anneau 1 (3 % à 70 %) — l'objectif atteint doit se voir, pour que les suivants aillent ailleurs.
   L'**assaut de plus pour tous**, lui, casse la saison (98 %) : il demande × 1,41 d'emprise, et à l'instant plutôt
   qu'à minuit **la moitié des batailles finissent avant que tous leurs volontaires aient joué** (52 %, contre 2 à
   3 % quand le coup attend minuit).
4. **Ce qu'elle demande** :
   - *Données* (la base permanente) : `invasion_batailles` (saison, jour — la clé —, territoire, sujet, déclarant,
     `declaree_le`, et l'objectif par tête et le bonus **du jour de la déclaration** : une bataille déclarée garde sa
     règle, comme une saison garde son emprise — sans quoi régler l'objectif en cours de saison rejouerait les
     batailles passées). C'est le journal des déclarations, le pendant d'`invasion_appels`. Les assauts d'une
     bataille sont des assauts : leur territoire et leur jour suffisent à les reconnaître, sans colonne de plus.
   - *Le pli* (`shared/invasion.ts`) : un quatrième argument, `batailles` — sans bataille, il se replie comme
     avant. Les contributions d'un territoire en bataille attendent (le mécanisme de l'escouade, `enAttente`) et se
     dénouent au passage de la nuit (`passerLesNuits`, avant la riposte), et à la fin de la saison. Trois faits de
     chronique (déclarée, gagnée, tenue), `EtatDUnTerritoire.bataille`, `BATAILLE = 1.5`, `OBJECTIF_PAR_TETE`.
   - *Serveur* : `InvasionStore.declarer`, `POST /api/campagne/invasion/bataille` ; `commencer` accepte le thème de
     la bataille comme front ce jour-là ; la vue porte la bataille du jour, celle de demain et les sujets
     déclarables ; `InvasionEnVue.bataille` pour l'accueil, de mémoire comme les appels ; au QG, retirer une
     bataille.
   - *Écrans* : la feuille « Déclarer » (territoire, puis thème), le tableau de bord, le repère (une priorité de
     plus dans `prioriteDuRepere`), la fiche (jauge, pastille, front), la fin d'un assaut (« tombera à minuit »), la
     carte du dénouement, la chronique, la plaque, l'épingle et l'annonce de l'accueil.
   - *Tests* : dans `invasion-regles.test.ts` — une saison sans bataille se replie à l'identique ; tenue, gagnée,
     perdue, annulée, sur un bastion, la dernière nuit, l'objectif figé ; dans `invasion.test.ts` — qui déclare,
     une par jour, une par saison, pour le lendemain, le thème refusé, la bonne réponse jamais avant ;
     `rendu-invasion.ts` (`mesurerLaFiche` avec une bataille sur un bastion appelé, l'accueil en 360 × 640) ;
     `documentation.test.ts` (route, table, barèmes) ; `--batailles` au calibrage. Pas de nouveau fichier de test :
     il décalerait les tranches de la CI (règle `tests.md`).
   - *Taille* : **moyen** — quatre à cinq jours, le pli et la fiche étant les deux endroits délicats.
5. **Ses risques** :
   - *Lisibilité* : c'est une sixième mécanique (brèche, appel, tir groupé, escouade, riposte). Elle tient si elle
     reprend deux choses connues — « +50 % » et « en attente » — et une seule nouvelle, la jauge.
   - *La fiche* : le front de la bataille est un quatrième front, et la fiche tient à trois. Le jour de la
     bataille, les trois autres devront se serrer en une rangée d'icônes — à mesurer avant tout
     (`mesurerLaFiche`), c'est le point qui peut faire échouer l'écran.
   - *Occasionnels* : ils la rejoignent avec leurs assauts ordinaires et font monter la jauge quoi qu'ils
     trouvent. Arrivés tard, la bataille les attend jusqu'à minuit.
   - *Celui qui déclare et perd* : son nom est sur une défaite. La phrase est « Les Amnésiens ont tenu la Grèce »,
     jamais « la bataille de Léa est perdue ».
   - *Sans notification* : seuls l'accueil et la carte l'annoncent (« uniquement le quiz du jour ») — d'où la
     déclaration la veille et la journée entière.
   - *La surprise* : aucune trace avant la saison ; arrivée en cours de saison, c'en est une seconde.
   - *Ce qu'elle contredit* : rien mot pour mot. Elle frôle « c'est le palier d'après les maîtres » — tout
     résistant y gagne un geste voisin de l'appel du Général ; son appel reste le seul bonus sûr, sur deux pays.
6. **Quand** : **pas avant le 19** — le pli et six écrans en six jours, avec la tablée les 16 et 17 et la mise en
   ligne le 18, c'est trop. **En cours de saison, oui** : la branche neuve du pli ne lit que des batailles
   déclarées après la mise en ligne, le passé se replie comme avant (à prouver par une épreuve) ; à +50 % elle ne
   demande aucune retouche d'emprise — c'est ce qui la rend possible quand seul le vaisseau se règle encore.
   Sinon à la saison 2.

### B2 — Le Siège, en direct

1. **La règle** : « Ce soir à 21 h, tous ensemble : les mêmes dix questions, en même temps. » **À l'écran** : une
   salle comme en soirée — la question, le chrono, les avatars des présents, la jauge qui monte à chaque révélation.
2. **Ses limites** : deux à quatre par saison, à dates dites dès leur annonce ; lancé du QG ou par un résistant ;
   le thème voté la veille parmi trois. Quinze minutes à 21 h (Paris). Gagné : une percée, 40 % de l'emprise du
   territoire d'un coup. Perdu : rien.
3. **L'équilibre, mesuré** (quatre sièges, la moitié des venus du jour présents, une séance en plus des assauts) :
   63 % gagnés, thème j 8 (8,4), compagnon j 12 (12,1), vaisseau **60 %** → emprise × 1,15 environ (estimé, non recherché).
4. **Ce qu'elle demande** : une salle en temps réel hors d'un espace d'animateur (le moteur des soirées est par
   espace et par animateur ; les chronomètres persistés, `serverNow()`, les accusés, `ecouter()` — invariants 5, 6,
   7, 12) ; des questions que personne n'a vues ; une épreuve de charge. **Gros**.
5. **Ses risques** : une heure fixe écarte ceux qui travaillent, dînent en famille le 24 ou vivent ailleurs ; sans
   notification, il faut s'en souvenir ; à quelques dizaines de joueurs, une salle à quatre est triste, pas épique.
   Elle va dans le sens du plan (« un quiz de soirée qui compterait comme l'assaut de la salle »).
6. **Quand** : **saison 2 au plus tôt**.

### B3 — L'Étendard

1. **La règle** : « Plante ton étendard : demain, ton thème s'ouvre sur ce pays, +50 % pour tous. » **À l'écran** :
   un drapeau sur le repère, une pastille « +50 % » avec son avatar.
2. **Ses limites** : une fois par saison et par résistant qui a aidé, un par jour pour le serveur, pour le
   lendemain. Ni jauge, ni dénouement : c'est l'appel du Général ouvert à tous, avec un thème.
3. **L'équilibre, mesuré** (un étendard par jour dès le jour 3, la moitié des assauts le suivent) : thème j 8
   (8,4), compagnon j 12 (12,6), vaisseau **38 %** → emprise × 1,05 à × 1,10 (estimé, non recherché).
4. **Ce qu'elle demande** : une sorte de plus dans `invasion_appels` — le pli applique déjà `APPEL` —, le thème en
   front du jour, une feuille. **Petit à moyen**.
5. **Ses risques** : rien d'épique — pas de jauge, rien à gagner ni à perdre. Elle prend au Général ce qui le
   distingue (« c'est le palier d'après les maîtres »). Même quatrième front sur la fiche.
6. **Quand** : la seule qui tiendrait avant le 19 ; je ne la retiens pas — elle ne répond pas à « épique ».

### La base « jamais vues », plus tard

Aujourd'hui, un assaut tire dans la base de la campagne, sur son front (`jouablesDuSujet`), en écartant ce que le
joueur a déjà vu (`vuesPar`). Pour une bataille, cela suffit : presque tous les sujets tiennent. Mais à quarante
joueurs le même jour, seuls **10 à 19 sujets** par anneau (6 au vaisseau) ont assez de questions pour que deux
joueurs n'en reçoivent jamais une en commun ; à dix joueurs, 61 à 69.

Une grande base séparée s'y brancherait sur le modèle de la réserve du quiz du jour (`jour_reserve`) :

- une **réserve de bataille**, par sujet, que la campagne ne sert jamais, remplie par la chaîne qui existe
  (`generer-campagne.ts preparer --theme=<clé>`, la skill `base-campagne`, la relecture) ;
- une bataille y tire **d'abord**, chacun ses dix questions (invariant 1 : chacun les siennes, la bonne réponse avec
  la sienne), et retombe sur la campagne quand la réserve est vide ;
- la feuille de déclaration dit ce qui est neuf : « Astérix · 60 inédites » ;
- **après la bataille, ses questions rejoignent la campagne avec leur vraie difficulté** : tout le serveur vient
  d'y répondre en un jour, ce que les mesures de la campagne mettent des semaines à obtenir ;
- le **thème libre** devient possible avec un délai : un résistant propose un thème, le propriétaire le valide au
  QG, la routine écrit soixante questions, le thème entre au catalogue et se déclare. Le serveur ne détient aucune
  clé d'IA : cela passe par le propriétaire, donc par la saison 2.

## 5. A et B ensemble — le budget d'emprise

| À dix joueurs par jour | Vaisseau, emprise d'office | L'emprise pour 1 sur 5 |
|---|---|---|
| aujourd'hui | 23 % | × 1,01 |
| A1, la moitié le gagnent | 45 % | × 1,09 |
| A1, tous | 73 % | × 1,17 |
| B1 à +50 % | 18 % | — (neutre) |
| B1 doublée | 23 % | × 1,04 |
| A1 (moitié) + B1 doublée | 55 % | × 1,13 |
| A1 (tous) + B1 doublée | 70 % | × 1,24 |
| A1 (moitié) dès le jour 1 + B1 à +50 % dès le jour 8, **sans retouche** | 45 % | — |
| B1 avec un assaut de plus pour tous | 98 % | × 1,41 |

**La combinaison recommandée** — A1 et B1 à +50 % —, chaque serveur à son emprise « 1 sur 5 » d'aujourd'hui montée
de 10 à 12 % :

| Joueurs par jour | Emprise | Fond | Thème | Compagnon | Vaisseau | Batailles gagnées |
|---|---|---|---|---|---|---|
| 5 | × 0,44 → 88 / 141 / 176 / 211 / 528 | j 5 (4,8) | j 9 (9,0) | j 13 (13,2) | 18 % | 66 % |
| 10 | × 1,10 → **220 / 352 / 440 / 528 / 1 320** | j 5 (4,9) | j 9 (9,3) | j 14 (13,5) | 13 % | 78 % |
| 10, batailles dès le jour 8 | idem | j 4 (4,5) | j 9 (9,1) | j 13 (13,4) | **23 %** | 83 % |
| 10, batailles dès le jour 8, tous gagnent leur renfort | idem | j 4 (4,3) | j 8 (8,4) | j 13 (12,7) | 38 % | 89 % |
| 20 | × 2,31 → 462 / 739 / 924 / 1 109 / 2 772 | j 5 (5,0) | j 9 (8,8) | j 13 (13,2) | 30 % | 86 % |
| 20, batailles dès le jour 8 | idem | j 5 (4,8) | j 9 (9,2) | j 13 (13,7) | 23 % | 92 % |
| 40 | × 4,92 → 984 / 1 574 / 1 968 / 2 362 / 5 904 | j 5 (5,3) | j 9 (9,0) | j 13 (13,2) | 21 % | 90 % |

La saison reste celle d'aujourd'hui : le fond au jour 5, le thème au 9, le compagnon au 13, le vaisseau une fois
sur cinq. Et l'activité commande toujours : à 220 / 352 / 440 / 528 / 1 320, sept joueurs par jour n'atteignent
pas le compagnon (3 %), treize font tomber le vaisseau 85 % des saisons. Le QG garde la main sur le vaisseau
jusqu'au jour 14 environ.

## 6. Recommandation

**A : A1, le renfort. B : B1, la bataille — à +50 %, prise sur les assauts du jour, dénouée à minuit.**

Pourquoi ces deux-là ensemble : le renfort est le seul des trois A qui tient « sans cumul ni achat », et la
bataille, sans assaut de plus, ne tire pas sur la corde — toute la marge va à A. L'assidu a alors son quatrième
assaut, qu'il peut porter à la bataille ; l'occasionnel la rejoint avec ce qu'il a.

**L'ordre, vu la date** :

1. **Avant le 18 décembre** — A1 seul (une journée), et l'emprise d'office à 220 / 352 / 440 / 528 / 1 320 **avant
   de programmer la saison**. Si la saison de production est déjà programmée, la reprogrammer avant le 19 — ensuite
   les anneaux 1 à 3 ne se règlent plus.
2. **Du 19 au 25** — regarder au QG les vrais venus et la part de ceux qui gagnent leur renfort ; relancer le
   calibrage avec ces chiffres ; régler le vaisseau (il n'est atteint que vers le jour 14). Construire B1 en
   préproduction (« Commencer maintenant », une tablée).
3. **Le samedi 26 décembre, jour 8** — B1 en surprise de mi-saison : premières déclarations le 26, première
   bataille le 27, huit au plus jusqu'au 3 janvier. La première semaine donne les vrais nombres pour fixer
   l'objectif par tête (bonnes réponses par assaut et par anneau), que le modèle ne fait qu'estimer.
4. **Si la semaine du 19 ne suffit pas** — B1 à la saison 2, avec la réserve de bataille ; B2 seulement si le
   serveur a grandi.

**Les trois questions au propriétaire, avant de construire** :

1. **Le renfort se mérite-t-il hors de l'Invasion ?** Les trois missions du jour (ma proposition : c'est jouer
   beaucoup, et pas payer), le quiz du jour seul (presque tout le monde l'aurait : +17 % d'assauts au lieu de +9 %),
   ou un geste dans l'Invasion même ? Et acceptes-tu que « trois par jour » devienne « trois, plus un mérité » ?
2. **La bataille se joue-t-elle avec les assauts du jour ou offre-t-elle un assaut de plus à chacun ?** Avec les
   assauts du jour, l'équilibre ne bouge pas et elle peut entrer le 26. Avec un assaut de plus, elle est plus
   généreuse, mais demande 41 % d'emprise en plus — impossible en saison 1 une fois lancée.
3. **Qui déclare, et quand tombe le coup ?** Tout résistant qui a aidé, une fois par saison, pour le lendemain, et
   le dénouement à minuit (ma proposition : personne n'arrive après la bataille) — ou réservée à quelques-uns, ou
   le coup dès que la jauge est pleine (plus vif, mais la moitié des batailles finissent avant le soir) ? Et la
   veux-tu en surprise le 26 décembre, ou gardée pour la saison 2 ?

## 7. Annexe — les mesures

- **Le calibrage du dépôt**, tel quel : `cd server && npx tsx scripts/calibrage-invasion.ts --joueurs 5|7|10|13|20|40`.
- **Le script jetable** : `/tmp/claude-0/s/079497784116/scratchpad/agents/sim-renforts.ts`. Mêmes joueurs inventés,
  même hasard, même pli importé de `shared/invasion.ts` ; sans option, il rend les chiffres du script du dépôt
  (vérifié à cinq et à dix joueurs). Les options : `--renfort q` (A1), `--releve cap,u` (A2), `--achat p1,p2` (A3),
  `--tenue --bataille periode,part,debut --cible … --bonus 1.5` (B1), `--bataille … ` sans `--tenue` (l'assaut de
  plus, le coup à l'instant), `--victoire percee:0.4` (B2), `--etendard` (B3), `--facteur`, `--chercher`.
  Les lots : `lancer.sh`, `lancer2.sh`, `lancer3.sh` ; les sorties : `final/` ; le tableau : `lire.py`.
- **Autres jetables** : `sujets-de-bataille.ts` (les sujets qui tiennent une bataille), `hors-fronts.ts` (les 26
  sujets sans front), `anneaux-atteints.ts` (le jour où le front atteint chaque anneau).
- **Ce que le modèle ne sait pas** :
  - Quarante saisons par mesure (vingt-quatre à quarante joueurs) : une part de saisons se lit à ±13 points près.
    23 %, 18 % et 13 % ne se distinguent pas ; 23 % et 45 % si.
  - À vingt et quarante joueurs, la carte n'est relue qu'un assaut sur deux ou sur quatre (le temps de calcul) :
    les jours des paliers y sont justes à un jour près.
  - Les joueurs inventés ne se concertent pas, ne suivent ni brèche ni appel, et viennent au même nombre chaque
    jour. La part qui gagne son renfort et celle qui rejoint une bataille sont des hypothèses, données en
    fourchette ; **la part des batailles gagnées dépend d'abord de l'affluence**, que seul le vrai serveur dira.
  - La bataille y est approchée sans toucher au pli : ses assauts sont versés au journal à 23 h 59, et son bonus
    par des assauts fictifs de même valeur. Les autres assauts du jour sur le même territoire tombent à l'instant,
    alors que la règle proposée les tient aussi.
  - Les niveaux des questions y sont ceux de `TAUX_DU_CALIBRAGE` ; le compte des sujets lit la difficulté écrite,
    sans les mesures de la production.
