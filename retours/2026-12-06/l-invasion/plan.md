# L'Invasion — le plan (6 décembre 2026)

La maquette et les décisions : `README.md`. Ce plan dit comment le mode se
construit, dans quel ordre, et ce qui part le samedi 19 décembre 2026. Les
noms de code : le mode de série `invasion`, l'adresse `/campagne#invasion`,
le préfixe des voies rangées `invasion:`, la règle `.claude/rules/invasion.md`.

## Le calendrier

| Quand | Quoi |
|---|---|
| dim. 6 – mar. 8 déc. | Lot 1 : les règles pures et leurs tests |
| mar. 8 – jeu. 10 | Lot 2 : le serveur — la saison, l'assaut, la carte, les appels, le QG |
| ven. 11 – dim. 13 | Lot 3 : les écrans — le volet, la carte, l'assaut, l'escouade, l'appel, le QG |
| lun. 14 – mar. 15 | Lot 4 : le butin (catalogues et peintures), le calibrage, la documentation |
| mer. 16 – jeu. 17 | En préproduction : une tablée, l'essai du propriétaire, les corrections |
| ven. 18 | La mise en ligne (à la main, par le propriétaire), la saison programmée au QG |
| sam. 19 déc. – dim. 3 janv. | La saison 1 |

Si le temps manque, ce qui peut glisser sans rien casser : la couleur de piste
des fronts (la difficulté en mots la remplace), la riposte, puis la peinture
de l'avatar — il n'arrive qu'à la chute du vaisseau-mère, qui s'ouvre à vingt
territoires. Le cœur — la carte, les assauts, l'emprise, les appels, les
escouades, le butin — part le 19.

## Lot 1 — les règles pures (`shared/invasion.ts`)

Tout ce qui se calcule, sans base ni horloge : le client et le serveur le
lisent, les tests le jouent à la main (invariant 14).

- **La carte** (`TERRITOIRES`) : vingt-cinq territoires, chacun la clé de son
  sujet de pays (`famille: 'pays'`), son nom, son anneau, ses voisins, ses
  trois fronts, sa place sur la carte (en pourcentages, comme le panorama des
  sentiers) et s'il est un bastion ; la France pour base, le vaisseau-mère au
  bout. Les fronts, mesurés le 6 décembre 2026 sur la base livrée — chacun a au
  moins vingt questions à chaque marche, et aucun thème ne sert deux fois :

  | Anneau | Territoire | Ses deux thèmes |
  |---|---|---|
  | 1 | Irlande | Halloween · Les années 90 |
  | 1 | Royaume-Uni | Harry Potter · James Bond |
  | 1 | Pays nordiques | Noël · Les années 70 |
  | 1 | Pays-Bas | Le Grand Siècle · La santé |
  | 1 | Allemagne | La Seconde Guerre mondiale · Les marques |
  | 1 | Pologne | Pionnières · 1919 à 1938 |
  | 1 | Autriche | Les Lumières · Le XIXe siècle |
  | 1 | Espagne | L'espagnol · Monuments et architecture |
  | 1 | Portugal | La mer et les marins · Les premières fois |
  | 1 | Italie | La Renaissance · Le Moyen Âge |
  | 1 | Grèce | Mythes et légendes · Les grands rendez-vous du sport |
  | 2 | Russie (bastion) | La danse · Les années 50 |
  | 2 | Turquie | L'Antiquité · L'insolite |
  | 2 | Égypte | Mystères et trésors · Tintin |
  | 2 | Afrique | Les animaux · La francophonie |
  | 3 | Canada | L'anglais · Les années 80 |
  | 3 | États-Unis (bastion) | Marvel · Le petit écran |
  | 3 | Mexique | Volcans et océans · Le calcul mental |
  | 3 | Amérique du Sud | Les dinosaures · L'aviation |
  | 4 | Chine (bastion) | Les inventions · Les années 2010 |
  | 4 | Corée | Les jeux vidéo · Depuis 2020 |
  | 4 | Japon | Pokémon · Mario et Nintendo |
  | 4 | Inde | L'informatique · 1939 à 1949 |
  | 4 | Asie du Sud-Est | La plongée · Les années 60 |
  | 4 | Australie (bastion) | Les records · Disney et Pixar |
  | 5 | Vaisseau-mère | L'astronomie · Star Wars · Stargate |

- **Les anneaux** (`ANNEAUX`) : dix questions, sept pour réussir l'assaut, un
  mélange par anneau dans la forme d'une règle de palier (`RegleDuPalier`,
  que `tirerUneEpreuveEnTranches` lit telle quelle) — des faciles et moyennes
  en Europe aux difficiles et expertes en Asie, des expertes au vaisseau ; sans
  vrai ou faux dès l'anneau 2. L'emprise de chaque anneau, réglée au QG, avant
  la saison ou pour un anneau que le front n'a pas encore atteint — jamais
  sous les pieds de qui y joue.
- **Les dégâts** (`DEGATS`) : 1, 2, 3, 5 pour une facile, une moyenne, une
  difficile, une experte ; +5 à la septième bonne réponse (`ASSAUT_REUSSI`).
- **Les bonus** : ceux d'un front ne s'additionnent pas, le plus fort compte
  — la brèche (×2, vingt-quatre heures), l'appel du Général (×1,5, le jour
  dit), l'escouade complète (×1,5) ; le tir groupé (×1,25, trois résistants le
  même jour sur un territoire) s'y ajoute, pour leurs assauts du jour, même
  ceux d'avant le troisième.
- **L'escouade** : sur un bastion, les dégâts attendent ; trois résistants
  différents qui réussissent leur assaut en quarante-huit heures les font tomber
  d'un coup, ×1,5 ; sinon ils tombent à l'échéance, sans bonus.
- **La riposte** : à minuit (Paris), un territoire du front que personne n'a
  touché depuis quarante-huit heures regagne 5 % de son emprise ; un
  territoire libéré ne se perd jamais.
- **Le vaisseau-mère** s'ouvre à vingt territoires libérés.
- **Le butin** (`PALIERS_DU_BUTIN`) : le fond à 7 territoires, le thème à 13,
  le compagnon à 19, l'avatar au vaisseau tombé — à qui a mené cinq assauts
  (`ASSAUTS_POUR_AVOIR_AIDE`).
- **La dérivation** (`etatDeLaSaison`) : un pli sur les assauts de la saison
  et leurs réponses, dans l'ordre du temps, qui rend l'emprise de chaque
  territoire, ce qui est libéré (quand, par qui, le dernier coup), le front,
  les brèches, les escouades ouvertes, le tir groupé du jour, le butin atteint.
  Une bonne réponse retire son emprise à l'instant où elle est donnée : la barre
  baisse pendant l'assaut. Quelques milliers de réponses par saison : le pli
  entier se refait quand le journal change, sans rien compter à côté.
- **Les tests** (`server/test/invasion-regles.test.ts`) : la carte (voisins
  symétriques, tout territoire atteignable, chaque front un sujet de la base
  avec ses marches), puis le pli, une règle à la fois — les dégâts, le plus fort
  bonus, le tir groupé rétroactif, l'escouade complète et l'escouade échue, la
  riposte, la libération (le surplus perdu), le vaisseau à vingt, le butin.

## Lot 2 — le serveur

- **Le mode** : `invasion` au bout de `MODES_DE_SERIE` (son bit, `bitDuMode`),
  et ce que le typage force — `SE_JOUE_EN_QCM`, `LIEUX` des signalements —,
  `SOUS_MODES_DE_CAMPAGNE` au QG. Les routes de la série le refusent déjà
  (`repondre` ne prend que ses modes). Il paie comme une série : un confetti et
  l'expérience d'une bonne réponse, le carnet, Le Marathonien — sans rien
  écrire de plus. Il reste hors de `MODES_QUE_LES_MISSIONS_COMPTENT` tant
  qu'aucune mission ne le compte.
- **Ses colonnes** : `campagne_series.saison` et `.territoire` (`ajouterColonne`),
  le front dans `sujet`, l'anneau dans `palier`, `seuil` et `issue` comme une
  épreuve ; `breche`, posé à la fin d'un assaut réussi par un maître du sentier
  de la catégorie du front (la catégorie qui tient le plus de ses questions) :
  un fait de l'assaut, écrit une fois. Un index partiel des assauts d'une saison.
- **Ses tables** (la base permanente) : `invasion_saisons` (début, fin, emprise
  par anneau, réglages, la plaque à la clôture) et `invasion_appels` (saison,
  jour, territoire, Général, posé le).
- **L'assaut** (`InvasionStore`, `server/src/core/invasion.ts`) : le chemin
  d'une épreuve des sentiers, recopié — `commencerUnAssaut` (le territoire est
  au front, la saison est ouverte, moins de trois assauts commencés ce jour de
  Paris, compté comme les parties du Cabinet ; une seule partie à la fois, et
  celle qui attend se reprend), le tirage sur les seules questions du front
  (`duSujet`) au mélange de l'anneau, `repondreALAssaut` dans un lot avec la
  ligne d'expérience, `reponseEcrite()` après lui. La bonne réponse ne part
  qu'avec la sienne (invariant 1, `questionMontree`).
- **La carte en mémoire** : les assauts de la saison lus une fois au réveil, leurs
  réponses tenues par le journal (une table par série, comme les épreuves des
  sentiers dans `une()`), l'état recalculé quand le journal ou les appels
  changent (comme `toutesLesCotes`).
- **Les Généraux** : ceux qui tiennent les douze maîtres ; deux appels par jour en
  tout, posés pour le lendemain, les deux premiers valent.
- **Le butin** — fait au lot 4, avec ses objets (le lot 2 calcule seulement ce
  qui est atteint et qui a aidé, `PALIERS_DU_BUTIN`, `aAide`) : une voie rangée
  `invasion:<objet>` sous `#invasion:<saison>` (`ranger`, jamais repris), au
  passage d'un palier pour tous ceux qui ont déjà aidé, et à la fin de son
  cinquième assaut pour qui vient d'aider — tout ce qui est déjà atteint ; le
  compagnon par `offrirUnCompagnon`. Le préfixe rejoint
  `PREFIXES_DES_VOIES_RANGEES`, `etiquetteDe` et `lieuDuHautFait`, sans quoi il
  passerait pour un trophée.
- **La clôture** : à la première demande après la fin, la plaque s'écrit une fois
  (jusqu'où, combien de territoires) ; le volet la montre ensuite.
- **Les routes** (`server/src/invasion.ts`) : `GET /api/campagne/invasion`,
  `POST /api/campagne/invasion/assaut`, `POST /api/campagne/invasion/assaut/:id/reponse`,
  `POST /api/campagne/invasion/appel` ; au QG, `GET`, `POST` et `DELETE
  /api/admin/invasion`, notés au journal des gestes. Le départ d'un assaut
  rejoint `PORTES_DES_PAGES` (la maintenance).
- **Les tests** : `invasion.test.ts` sur un banc, l'horloge à la main — un assaut
  joué, la bonne réponse jamais avant, la reprise, le quatrième refusé, hors du
  front refusé, sans saison refusé, sans profil 401 ; l'emprise qui baisse, un
  territoire libéré, ses voisins ouverts ; un Général et ses appels, un appel
  refusé à qui n'a pas les douze maîtres ; la brèche ; le butin rangé à qui a
  aidé, rien à qui n'a mené que quatre assauts ; `invasion-qg.test.ts`. Et ceux
  qui relisent les listes : `campagne-modes`, `qg-contenu`, `maintenance`,
  `journal`, `admin-seulement`, `campagne-index`.

## Lot 3 — les écrans

- **Le volet** : dans l'onglet Sentiers, la barre fine d'« Apprendre »
  recopiée (`Onglets`, `onglets-fins volets-sentiers`), « Les sentiers » et
  « L'Invasion », l'adresse `#invasion` (`versLesSentiers`,
  `donneesDuFragment`, `depart.test.ts`), le changement de volet sans
  empiler (`replaceState`). Le point d'or sur l'onglet quand la saison tourne
  et qu'il lui reste des assauts ; rien de plus à l'accueil.
- **Les écrans de la maquette** (`client/src/views/Invasion.tsx`,
  `client/src/views/invasion/`) : la carte, un territoire et ses fronts,
  l'assaut, sa fin, l'escouade, la libération, l'appel du Général, le butin, la
  fin de saison. La carte se dessine par le code, comme dans la maquette ; le
  bouton « Choisir un territoire » ouvre la liste des fronts, sans viser un
  point de huit pixels.
- **Un joueur nommé porte son avatar** (`ApparenceDeLAvatar`,
  `un-seul-avatar.test.ts`) : les résistants du jour, l'escouade, ceux qui ont
  libéré.
- **Au QG** : une page dans « Animer » (`QgInvasion.tsx`, `AdminApp.tsx`) —
  programmer la saison, l'emprise des anneaux, la suivre jour par jour.
- **Les photos** : `server/scripts/rendu-invasion.ts`, en 360 × 640, chaque
  écran, l'horloge à la main (skill `regarder-le-rendu`).

## Lot 4 — le butin, le calibrage, la documentation

- **Les quatre objets**, chacun dans son catalogue, jamais en boutique, montrés
  à qui les a et tus aux autres (« rien de plus dans la collection ») :
  - le fond « La Terre rallumée » (`shared/fonds.ts`, sa règle par la voie
    rangée, sa branche dans `shared/style.ts`) ;
  - le thème « Le Signal » (`shared/themes.ts`, `gagne: { par: { cle } }`, sa
    feuille, sa plaque, sa marche du podium ; `trophees.test.ts` l'écarte des
    pistes, comme les thèmes du puits) ;
  - le compagnon « Le Transfuge » (`shared/compagnons.ts`, hors de
    `COMPAGNONS_DE_LA_BOUTIQUE`, `acheterCompagnon` le refuse, sa venue dans
    l'album ; ses tables d'allure, de ciel et de niche) ;
  - l'avatar « La Mémoire du monde » (`shared/legendaires.ts`, secret, hors des
    prix du Grand Prix).
- **Les peintures** (skill `peindre`), à faire valider avant de payer :
  le fond (environ 0,15 $), le thème — son décor et sa marche (environ 1 $) —,
  le compagnon — ses quatre formes, leurs humeurs (environ 6 à 8 $, le plus
  long) —, l'avatar (environ 1 $). Les Amnésiens de la carte se dessinent par
  le code.
- **Le calibrage** (`server/scripts/calibrage-invasion.ts`) : une saison simulée
  avec les vraies formules, à 7, 13 et 20 joueurs par jour, aux taux de bonnes
  réponses mesurés par marche (`TAUX_DU_CALIBRAGE`) — l'emprise des anneaux pour
  que le vaisseau tombe une saison sur cinq environ à l'activité de novembre.
- **La documentation** : `docs/produit/l-invasion.md` (et son lien dans
  `docs/README.md`), les routes (`docs/reference/api-http.md`), les tables
  (`docs/reference/base-de-donnees.md`), les choix de produit
  (`docs/reference/baremes.md`), l'adresse (`docs/reference/adresses.md`), la
  décision (`docs/architecture/decisions.md`), le guide de l'administrateur
  (`docs/guides/administrer.md`), les tests (`docs/contribuer/tests.md`) ; la
  règle `.claude/rules/invasion.md` et sa ligne dans la carte de `CLAUDE.md` —
  qui est à sa limite de 24 000 caractères : la ligne se paie en resserrant
  ailleurs.

## En préproduction

`npm run verify`, puis une tablée (skill `tablee`) jouée sur une saison
d'essai programmée au QG, l'horloge avancée ; les écrans photographiés en
360 × 640. Le propriétaire y joue avant la mise en ligne du vendredi 18.

## Ce qui reste ouvert

- Les noms du butin (« La Terre rallumée », « Le Signal », « Le Transfuge »,
  « La Mémoire du monde ») sont ceux de la maquette.
- Le budget des peintures, environ 9 à 11 $ en tout.
