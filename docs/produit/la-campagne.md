# La campagne

> La campagne solo telle que tu la joues sur ton téléphone : la série à trois vies, le carnet de révision, le défi de la semaine, avec leurs règles et ce qu'ils rapportent. Puis la base de questions qui la nourrit et comment elle grandit ; ces deux dernières parties s'adressent surtout à ceux qui maintiennent l'application.

**Dans cette page** : [En bref](#en-bref) · [Une partie](#une-partie) · [La série à trois vies](#la-série-à-trois-vies) · [Ce que la campagne rapporte](#ce-que-la-campagne-rapporte) · [Le carnet de révision](#le-carnet-de-révision) · [Le défi de la semaine](#le-défi-de-la-semaine) · [Les hauts faits et les pistes](#les-hauts-faits-et-les-pistes) · [Signaler une erreur](#signaler-une-erreur) · [La base de questions](#la-base-de-questions) · [Comment c'est construit](#comment-cest-construit)

## En bref

La campagne se joue seul, à ton rythme, sans chronomètre ni animateur. Elle vit à `/campagne`, en trois onglets :

| Onglet | Adresse | Ce que tu y fais |
|---|---|---|
| « La série » | `/campagne` | Une série à trois vies qui monte de marche en marche |
| « Les sentiers » | `/campagne#sentiers` | Les sentiers du savoir ([leur page](les-sentiers-du-savoir.md)) |
| « Apprendre » | `/campagne#carnet`, `/campagne#parcours` | Deux volets : le carnet de révision, d'office, et les parcours de thème ([leur section](les-sentiers-du-savoir.md#les-parcours-de-thème)) |

Le défi de la semaine — la même série pour tous, une tentative par semaine — a sa page à lui, `/campagne#defi`, sans ces onglets : on y vient de l'accueil, où il a sa ligne, sous celle du quiz du jour ([plus bas](#le-défi-de-la-semaine)).

Les sentiers font monter une catégorie en douze paliers, puis un palier de maître, et ouvrent les portraits des avatars du savoir. Les parcours de thème font monter un sujet en six étapes. Les duels, contre Automate ou contre quelqu'un, ont leur page, `/duels` (voir [les duels](les-duels.md)). Tous ces modes puisent dans la même base de questions, rapportent la même chose par bonne réponse et remplissent le même carnet.

> [!NOTE]
> La campagne demande un profil : c'est lui qui garde tes records, ton carnet et tes confettis. Sans profil, `/campagne` l'explique et propose « Me connecter » ou « Créer mon profil ». Une soirée, elle, se joue de bout en bout sans compte.

Chaque valeur citée ici a sa ligne dans [les barèmes](../reference/baremes.md), avec sa constante et ce que la changer implique.

## Une partie

**À l'accueil**, la ligne de la campagne te mène d'abord à une épreuve de sentier laissée en route (« Épreuve en cours »), puis aux questions de ton carnet à revoir aujourd'hui (« 7 questions de ton carnet », « À revoir »), et enfin au sentier que tu avances (« Palier 5 de la forêt · 12 vies ») ; tant que tu n'en avances aucun, elle dit les deux modes, « Une série sans fin, des portraits ». Le défi de la semaine n'y est plus : il a sa ligne, sous celle du quiz du jour.

**L'onglet « La série »** montre ton record. Sous « Commencer une série », une ligne dit sur quoi tu joues (« Sur Toutes les catégories », « Histoire et Sport », un sujet). « Changer › » ouvre la feuille « Sur quoi ? » : toutes les catégories, une ou plusieurs des douze, ou, dans l'onglet « Thèmes », un sujet — les thèmes en tuiles, chacun son emblème, les époques sur une frise, dans l'ordre du temps, et les fils rouges en pastilles. Une catégorie choisie seule s'affine : sa case s'ouvre comme un onglet sur un panneau où sont incrustées ses **rubriques**, chacun de ses sous-thèmes (« Sport », puis « Football »), « Toute la catégorie » en tête. Ton choix est retenu sur ce téléphone. Les règles se lisent dans le panneau du haut, sous le record — trois vies, sans chrono, un confetti et 5 XP par bonne réponse —, et aucun bloc ne s'ajoute à l'écran : il se resserre sur un téléphone, et la ligne du choix ne grandit plus avec son texte (ce qu'elle dit sous le nom tient sur une ligne). Pour qui n'a jamais joué comme pour une habituée, tout se voit sans défiler, « Mes records par catégorie » compris, du petit téléphone (360 × 640) au grand ; une série à reprendre, le gros bouton et la ligne du choix se voient partout (`server/scripts/rendu-serie.ts` le mesure).

**Une question** affiche sa marche et son numéro (« Moyen · question 10 »), tes bonnes réponses (« 7 bonnes réponses ») et tes vies, puis l'intitulé et quatre réponses, ou « Vrai » et « Faux ». Après ta réponse, tu lis « Bien joué ! +10 XP » et ta gerbe éclate, ou bien « Raté… plus que 2 vies ». Viennent ensuite la bonne réponse et l'anecdote, que le serveur ne t'envoie qu'après ta réponse. « ← Partir » te ramène à l'onglet sans rien perdre. « Recommencer », en bas, arrête la série : elle finit comme si tu l'avais perdue, et ton record et tes hauts faits comptent ce qu'elle a joué.

**La fin** affiche tes bonnes réponses, la marche atteinte et ton record (« Record battu : 23 · l'ancien était de 18 », ou « Ton record : 18 »), et rappelle que tes erreurs reviendront demain dans ton carnet. Puis l'écran des gains, le même à la fin de chaque mode — une série, une révision, un défi, une épreuve des sentiers, l'étape d'un parcours, comme au quiz du jour et en soirée :

- **« Ce que tu gagnes »** : l'expérience en un total, et ce qui la fait quand elle vient de plusieurs côtés (« ta série +60 · tes trophées +100 ») ; tes confettis ; ton niveau, relu après la partie, et « Niveau 12 ! » s'il monte ;
- en grand, l'Éclat du défi et les légendaires ;
- **« Nouveaux trophées »** : trois au plus, les plus rares d'abord — les étapes d'une même piste sur une ligne, « L'Alpiniste · Bronze → Or » —, chacun menant à sa page de l'album des trophées ;
- **« À porter »** : ce que leurs étapes de piste viennent d'ouvrir — un fond, une gerbe, un thème — et l'emoji de collection d'un niveau gagné ; « Essayer » ouvre la loge, l'essai déjà sur ta carte.

Viennent enfin « Rejouer » (« Rejouer · Histoire et Sport »), « Changer de catégorie » (« Changer de sujet » après un sujet), « Mes réponses » (la correction, avec la bonne réponse centrée et la tienne barrée dessous) et « Accueil ».

## La série à trois vies

| Règle | Valeur |
|---|---|
| Vies | 3 (`VIES`) : la troisième erreur finit la série |
| Longueur | 60 questions au plus (`QUESTIONS_PAR_SERIE`) |
| Montée | 5 faciles, 5 moyennes, 5 difficiles, 5 expertes (`QUESTIONS_PAR_MARCHE`), puis le reste au plus dur |
| Pour jouer | 10 questions jouables au moins sur ton choix (`QUESTIONS_POUR_JOUER`) |
| Une à la fois | « Une nouvelle série » referme celle laissée en route et lui décerne ce qu'elle a joué. Une révision ou un défi en cours restent ouverts |
| Record | Ta meilleure série finie, sujets compris. Le défi, les duels et les révisions n'y comptent pas |

Les **catégories** sont douze : Culture générale, Histoire, Géographie, Sciences, Nature, Cinéma & séries, Musique, Arts & lettres, Sport, Cuisine, Jeux & pop culture, Autour de la fête. Un **sujet** est un choix qui traverse les catégories (`shared/sujets.ts`). Il y en a cent quatre, en six familles :

| Famille | Sujets | Ce qui range une question dans le sujet |
|---|---|---|
| Une fête | Noël, Le Nouvel An, Halloween, L'amour, Les anniversaires | Son sous-thème d'« Autour de la fête », et l'étiquette qui la nomme ailleurs (la Saint-Valentin pour l'amour) |
| Un thème | Les animaux, Les dinosaures, Les inventions, Mythes et légendes, Volcans et océans, Les grands rendez-vous du sport, L'équitation, La plongée, Le petit écran, La danse, La salsa, La santé, L'informatique, L'astronomie, Les jeux vidéo, La BD et le manga, L'architecture, Les rois et reines de France, La Révolution et l'Empire, Les présidents de la République, La mer et les marins, L'aviation, Le polar et les détectives, Mystères et trésors, Les marques, La Seconde Guerre mondiale, La langue française, L'anglais, L'espagnol | Ses sous-thèmes, son étiquette, ou les deux |
| Un univers | Astérix, Disney et Pixar, Friends, Game of Thrones, Harry Potter, James Bond, Kaamelott, Lost, Mario et Nintendo, Marvel, Pokémon, Le Seigneur des anneaux, Star Wars, Stargate, Tintin | Son étiquette, de la famille « Les univers » |
| Un pays | L'Afrique (sans l'Égypte), L'Allemagne, L'Amérique du Sud, L'Asie du Sud-Est, L'Australie, L'Autriche, Le Canada, La Chine, La Corée, L'Égypte, L'Espagne, Les États-Unis, La Grèce, L'Inde, L'Irlande, L'Italie, Le Japon, Le Mexique, Les pays nordiques, Les Pays-Bas, La Pologne, Le Portugal, Le Royaume-Uni, La Russie, La Turquie | Son étiquette, de la famille « Les pays » |
| Une époque | L'Antiquité, Le Moyen Âge, La Renaissance, Le Grand Siècle, Les Lumières, Le XIXe siècle, 1900 à 1918, 1919 à 1938, 1939 à 1949, les années 50 à 2010 (une par décennie), Depuis 2020 | Sa date. Une date connue seulement « au siècle près » ne compte pour aucune époque |
| Un fil rouge | La France, La francophonie, L'outre-mer, Paris, Pionnières, Les pièges, Les premières fois, Les records, Les surnoms, Les citations, L'origine des mots, Le calcul mental, L'insolite, Souvenirs d'enfance | Ses étiquettes, ou sa portée |

Les pays sont arrivés le 17 octobre 2026. Une question est d'un pays quand elle parle de lui : ses villes, son histoire (l'antique comprise), sa cuisine, ses traditions, ses sports. Ce qui en vient compte aussi quand la question le dit (« écrivain japonais ») ou que le pays est la réponse. Sa mythologie n'en est pas (elle est aux mythes), ni sa langue seule, ni ce qui s'y passe par hasard (un film américain tourné à Rome). Les 25 529 questions de la base ont été relues ainsi, candidate par candidate : 4 614 en ont reçu un. L'Égypte, l'Inde et le Mexique, entre 83 et 93 questions, ont reçu à l'écriture ce qui leur manquait pour leurs cent. La France, la Belgique et la Suisse ont leurs fils rouges ; le Québec est de la francophonie, et du Canada depuis qu'il a le sien. Les questions neuves reçoivent leur pays à l'écriture : la consigne des rédacteurs et de la routine du matin connaît la famille.

Les **univers**, le même soir, sont les sagas qui traversent les livres, les films, les jeux et les chansons : Disney et Pixar, Harry Potter, James Bond, Marvel, le Seigneur des anneaux et Star Wars, en tuiles après les thèmes. Leur étiquette a été posée de la même façon — 629 questions de la base en ont reçu un —, et l'écriture a complété ceux qui n'avaient pas leurs cent questions. Astérix, Tintin, Nintendo et Pokémon n'en étaient pas ce jour-là : les trois quarts de leurs questions vivaient déjà dans « La BD et le manga » ou « Les jeux vidéo », et deux sujets ne se recoupent pas. Stargate les a rejoints le 1er novembre 2026 — le film de 1994, SG-1, Atlantis et Universe — : la base n'en posait rien, ses deux cents questions ont été écrites pour lui, presque toutes au cinéma et aux séries.

Le 10 novembre 2026, « des thèmes que les gens ont envie de tester ». Les quatre licences les plus connues étaient aussi les plus maigres — Harry Potter, Star Wars, Marvel et le Seigneur des anneaux avaient de 110 à 116 questions, quand Lost, Stargate et Kaamelott en avaient de 171 à 191 : 283 questions écrites pour elles les portent à 185, 190, 178 et 184. Et quatre univers s'ouvrent, que le zoom dans un thème permet depuis le 1er novembre : Astérix (123 questions), Tintin (124), Pokémon (119), Mario et Nintendo (135). Leur étiquette a été posée sur 269 questions que la base avait déjà — 468 candidates de mots-clés, triées une à une : « Mario » ramenait Vargas Llosa, « link » le Maillon faible —, puis 232 questions ont été écrites pour eux. Pokémon n'entre pas dans Nintendo : deux univers ne se contiennent pas. Une question d'univers se joue aussi hors de son thème, dans sa catégorie : son intitulé nomme toujours sa saga, ou un personnage que tout le monde y rattache.

Le 26 novembre 2026, le propriétaire l'a vu en jouant : « il manque le contexte, on a juste "Qui est mort dans l'épisode 4 ?" mais on ne sait pas de quelle série on parle ». La base avait 391 questions d'univers sur 2 426 qui ne nommaient rien — Lost, Stargate et Kaamelott surtout, écrits avant la règle : « Que construit Hugo « Hurley » Reyes sur l'île pour se distraire ? », « Quel lien de parenté unit Yvain à Guenièvre ? » (la réponse de Kaamelott n'est pas celle de la légende). Toutes nomment désormais leur univers — « Dans « Lost », … » —, sous le même identifiant : 377 intitulés récrits. Dix-sept qui ne se gagnaient que par cœur, même nommées — le titre d'un épisode donné par son seul numéro —, sont sorties, et deux redites que les intitulés nommés ont rendues visibles. Le juge refuse désormais toute question neuve d'un univers qui ne le nomme pas, de la routine du matin comme d'un lot, et une correction au QG aussi.

Le même jour, deux séries parmi les plus connues, validées avec ces lots : Friends (117 questions) et Game of Thrones (119, les romans du Trône de fer et « House of the Dragon » compris). La base en posait 25 et 29 ; les autres sont écrites à partir de faits relevés sur Wikipédia en français — les personnages, chaque saison, les coulisses —, un rédacteur par facette, chacun son fichier de faits, puis relues contre ces mêmes fichiers. Comme Lost ou Kaamelott, elles vivent presque toutes dans les séries du petit écran : un zoom sur lui. Celles de Game of Thrones écrites ce jour-là ne révèlent ni la mort d'un personnage principal, ni un traître, ni la fin : elles se posent aussi à qui n'a pas fini la série.

Le même soir encore, neuf sujets que la base posait sans qu'on puisse les choisir, mesurés sur elle. Les citations, le calcul mental et l'outre-mer avaient déjà leur étiquette. Paris, les rois et reines de France, la mer et les marins, le Canada (le Québec compris), l'Afrique et l'Amérique du Sud ont reçu la leur à la relecture, comme les pays : 2 561 candidates relues, 1 575 gardées. Un pays qui a son sujet n'entre pas dans celui de son continent : l'Afrique ne prend pas l'Égypte, ni l'Amérique du Sud le Mexique. L'outre-mer, à 92 questions, a reçu à l'écriture ce qui lui manquait. Les îles n'en sont pas : l'outre-mer et les pays-îles s'y seraient retrouvés.

Puis un second lot, écriture comprise : huit pays de plus (l'Asie du Sud-Est, l'Autriche, la Corée, l'Irlande, les Pays-Bas, la Pologne, le Portugal, la Turquie), et des thèmes de leur seule étiquette : les rois et reines de France, la Révolution et l'Empire, les présidents de la République, la mer et les marins, l'aviation, le polar et les détectives, mystères et trésors, les marques. Un sujet d'histoire ou un genre vit dans quelques catégories : c'est un thème, pas un fil rouge, qui doit en traverser sept. 2 270 candidates relues, 1 357 étiquettes posées, puis 432 questions écrites et relues pour les dix qui n'avaient pas leurs cent. Les dinosaures ont quitté les animaux, qui en tenaient les quatre cinquièmes, pour leur thème. DC Comics n'en est pas : l'écriture suit la répartition d'un sujet, il serait resté à moitié dans la BD ; les sports d'hiver non plus, à 39 % dans les grands rendez-vous du sport.

Le 1er novembre 2026, la Seconde Guerre mondiale, thème de sa seule étiquette comme la Révolution et l'Empire : posée sur les questions de la base qui la racontent — l'histoire, mais aussi les films, les livres et les chansons qu'elle a laissés —, 125 gardées sur 523 candidates de mots-clés, puis des questions neuves là où elle vit déjà. L'époque « 1939 à 1949 » la date, ce thème la raconte : une question où la guerre n'est qu'une année n'en est pas.

Le 9 novembre 2026, l'équitation et la plongée, deux disciplines que la base ne posait pas : une seule question sur les épreuves équestres des Jeux de 1956, aucune sur la plongée. Chacune a pris un sous-thème neuf en Sport, « Équitation » et « Plongée et apnée », dont son thème tient la rubrique : on la choisit dans l'onglet « Thèmes » ou sous Sport, et elle a son parcours. Elles n'ont pas d'étiquette : une épreuve équestre des Jeux se range chez l'équitation, « Le Grand Bleu » reste un film, l'apnée est de la plongée et le plongeon reste aux Jeux olympiques. Leurs questions ont été écrites pour elles, d'après un inventaire de six familles chacune. Pour l'équitation : le dressage, le saut d'obstacles et le concours complet ; les cavaliers et les chevaux de légende ; les courses hippiques ; les allures, les aides et le harnachement ; les races et les robes ; les autres disciplines, les écoles et les traditions — les courses hippiques en sont sorties depuis (plus bas). Pour la plongée : le matériel et son histoire ; la physique et la physiologie du plongeur ; l'apnée et ses champions ; les pionniers ; la pratique et les organismes ; les sites et les épaves. 290 questions écrites, 271 rangées après le dédoublonnage et la relecture, puis 5 retirées le lendemain — des faits que la géographie ou la nature posaient déjà : 133 d'équitation, 133 de plongée, de quoi monter près de deux fois chaque parcours. **Le 16 novembre 2026, à la demande du propriétaire, l'équitation a perdu ses courses hippiques** : le turf (les courses de plat, d'obstacles et de trot, les hippodromes, les grandes épreuves, les jockeys et les drivers, les paris, les chevaux de course célèbres) ne s'y pose plus. 25 questions ont été retirées, il en reste 108 ; le sous-thème s'appelle « Équitation », son inventaire n'a plus que cinq familles (la famille des courses a rendu ses questions aux autres, à proportion), et le pur-sang n'y reste que comme race. Ni la consigne des rédacteurs ni celle de la routine du matin n'en demandent plus. Le Sport passe de neuf à onze sous-thèmes : à tour égal, une série de Sport leur donnait deux tours sur onze — depuis le lendemain, ce sont des spécialités, qui passent une fois quand les autres passent trois fois (« Les spécialités », plus bas) —, et le sentier du stade les monte dans ses chapitres « Olympisme, tennis et équitation » et « Moteurs, glisse, plongée et combat ». **Le 10 décembre 2026, l'équitation s'est recentrée** sur le retour d'un joueur : le savoir que demande la partie théorique des Galops 1 à 7 de la FFE — connaître le cheval, sa vie, s'en occuper, le travail à cheval, d'après le programme officiel —, et le sport équestre international depuis 1980, saut d'obstacles, dressage et concours complet d'abord. Ce qui en sortait n'a pas quitté la base : 28 questions sont passées, sous leur identifiant, là où elles vont désormais — les Jeux et les champions d'avant 1980 aux Jeux olympiques, les maîtres écuyers en Histoire, le polo et le horse-ball dans les sports d'équipe, les gauchos, la fantasia et les Mounties en Géographie, Zingaro en Arts & lettres — ; deux questions d'équitation western sont sorties. Puis 119 questions neuves, écrites famille par famille sur ce qui manquait (la vie du cheval, ses soins, le travail à cheval surtout) et relues, le sport vérifié sur Wikipédia : 227 questions d'équitation.

Le 10 décembre 2026, « Monuments et architecture » est devenu « L'architecture ». Une joueuse trouvait son parcours plein de « Dans quelle ville se trouve… ? », de hauteurs de tours et de sculpteurs : il tirait à tour de rôle dans les sites de la géographie — 242 de leurs 291 questions demandaient où est un monument — et dans « Sculpture et architecture », à un tiers de sculpture. L'architecture a pris un sous-thème à elle en Arts & lettres, « Architecture », qui a repris les questions d'un édifice ; la sculpture garde le sien. Le thème ne lit plus que lui, et tient sa rubrique. Ce qu'elle demandait — « les réalisations d'archi connues, leur philosophie, les courants architecturaux, le vocabulaire » — a été écrit d'après un inventaire de six familles : les courants et les styles, les architectes et leurs idées, les chefs-d'œuvre et ce qui les rend célèbres, le vocabulaire des édifices, les matériaux et les techniques, l'habitat, les jardins et les villes ; 274 questions rangées, jamais où est un édifice ni ce qu'il mesure.

Les époques ont été redécoupées le 17 octobre 2026. « Avant 1800 » mêlait les pharaons et Voltaire : elle est devenue cinq époques, de l'Antiquité aux Lumières (le Grand Siècle finit avec Louis XIV, en 1715). « 1900 à 1949 » est devenue trois époques, « Depuis 2010 » les années 2010 et « Depuis 2020 ». Chacune a ses cent questions, de sept catégories au moins. Les trois anciennes ne se proposent plus nulle part, mais leur parcours reste à qui l'avait commencé, qui le finit avec ses étapes validées (`SUJETS_REMPLACES`).

Les fêtes ouvrent l'onglet « Thèmes », de la plus proche à la plus lointaine : en octobre, Halloween d'abord, en décembre Noël ; les anniversaires, sans jour, au bout. Comme une rubrique, une fête n'a pas de parcours : le sentier de la fête monte déjà ses sous-thèmes, chapitre par chapitre (« Noël et Nouvel An », « Halloween et anniversaires »).

Une **rubrique** est un sous-thème seul, dans sa catégorie : « Football » en sport, « Spécialités françaises » en cuisine, « Drapeaux » en géographie. La feuille les range sous leur catégorie, pas dans l'onglet « Thèmes ». Une rubrique se joue comme un sujet — en série, en révision, en duel, au quiz tout prêt d'une soirée —, mais n'a pas de parcours : le sentier de sa catégorie monte déjà chaque sous-thème, chapitre par chapitre.

Un sujet qui ne lit qu'un sous-thème **tient sa rubrique** : sous « Jeux & pop culture », c'est « Les jeux vidéo » qu'on touche, à la place de « Jeux vidéo ». Les deux posaient les mêmes questions et se suivaient au carnet. Vingt sujets en tiennent une : l'informatique, l'astronomie et les inventions en sciences ; la langue française, l'anglais, l'espagnol, mythes et légendes et les records en culture générale ; les dinosaures en nature ; l'équitation et la plongée en sport ; les jeux vidéo ; la BD et le manga, et l'architecture, en arts et lettres ; la salsa en musique ; les cinq fêtes. Il reste un seul sujet, avec deux portes : sa tuile dans l'onglet « Thèmes » et sa pastille sous sa catégorie. La feuille le rouvre là où on l'a touché. Les quatre-vingt-un autres sous-thèmes ont chacun leur rubrique.

Deux thèmes ne se contiennent pas non plus. Le 17 octobre 2026, les inventions ont laissé l'informatique à son thème. La Terre et l'espace a laissé l'espace à l'astronomie et s'appelle maintenant « Volcans et océans ». Les contes et légendes ne sont plus qu'aux mythes, et les souvenirs d'enfance gardent les dessins animés, les jouets et les livres. Les métiers de la santé s'appellent « La santé », pour ne pas se confondre avec leur rubrique de la culture générale. `campagne-sujets.test.ts` le vérifie sur la base livrée : un sujet qui partage les quatre cinquièmes de ses questions avec une rubrique doit la tenir, et un thème ne contient jamais la moitié d'un autre.

La feuille ne propose un sujet que s'il a au moins dix questions jouables, et une rubrique que si elle en a cent (`QUESTIONS_POUR_UNE_RUBRIQUE`) : toutes les ont depuis le 10 novembre 2026. « Langues et écritures du monde », la dernière, n'avait que cinquante-cinq questions depuis que le français, l'anglais et l'espagnol avaient pris les leurs : cent trente-sept écrites pour elle, famille par famille — qui parle quoi, les familles de langues, les alphabets d'aujourd'hui, les écritures anciennes, les codes et les signes, les mots des autres langues —, la portent à cent quatre-vingt-douze. Une série sur un sujet ou une rubrique compte pour ton record, mais pas pour tes records par catégorie ni pour la Grande Série.

**Les marches.** Une question est facile si au moins 70 % des joueurs la trouvent, moyenne à partir de 40 %, difficile à partir de 20 %, et experte en dessous. Avant toute réponse, la difficulté estimée à l'écriture, de 1 à 5, fixe une part de réussite attendue : 90, 80, 55, 30 ou 10 % (`TAUX_A_PRIORI`). Cette estimation pèse autant que vingt réponses (`REPONSES_FICTIVES`), et les vraies réponses de campagne la remplacent peu à peu. Les révisions ne comptent pas dans cette mesure.

**Les familles.** De la difficulté 1 à la 3 (`DIFFICULTES_EN_FAMILLE`), ces vingt réponses fictives ne partent pas de l'estimation seule, mais de la part mesurée sur la famille de la question : les questions de sa catégorie et de sa difficulté, ou, quand sa réponse est une année, un autre nombre ou un vrai ou faux, toutes celles de cette forme et de cette difficulté, toutes catégories ensemble. Depuis le 1er novembre 2026, une réponse qui est une personne (« Qui a réalisé… ») a sa famille dans sa catégorie, à part des autres mots : sur les 3, une personne se trouvait à 51 %, le reste à 62 % — au cinéma, 49 % contre 62. Ce jour-là, 514 questions ont changé de marche. Une question n'a que quelques réponses, sa famille des centaines : une question jamais jouée dont la famille est ratée part déjà difficile. Ses propres réponses ne comptent pas pour sa famille, et aucune question n'y pèse plus de vingt réponses, pour qu'une question piège n'emporte pas les autres. Mesuré le 15 octobre 2026, avant les familles : une 3 qui se répond par une année se trouvait à 33 %, une 2 du sport à 66 %, une 2 des sciences à 82 % ; et sur 5 801 questions jouées, aucune moyenne n'était jamais devenue difficile. Les 4 et les 5 gardent leur estimation : seuls les joueurs les plus forts les atteignent, et leur part mesurée dirait qui les a jouées plus que ce qu'elles valent.

**Le tirage.** Chaque marche te pose d'abord ce que tu n'as jamais vu, puis ce que tu as vu il y a le plus longtemps. Une question vue ces dernières vingt-quatre heures ne revient qu'en dernier recours (`VUE_RECENTE_MS`). À fraîcheur égale, les catégories et les sous-thèmes passent à tour de rôle. Le tirage évite aussi deux questions **jumelles**, c'est-à-dire de même forme d'intitulé ou avec deux réponses en commun (`server/src/core/jumelles.ts`) — et, plus fort encore, deux **faces d'un même fait** : l'année d'un tableau et son peintre ne tombent jamais dans la même partie, et une face que tu as vue compte pour vue chez l'autre (`server/src/core/faces.ts`, plus bas).

**Les spécialités.** Huit sous-thèmes sont des savoirs qu'on vient chercher : l'équitation, la plongée, l'anglais, l'espagnol, les métiers de la santé, les danses, la salsa et le ballet. À tour égal, une série de Sport posait de l'équitation ou de la plongée une fois sur six, une série de Culture générale une langue étrangère ou un métier de la santé une fois sur quatre. Depuis le 10 novembre 2026, une spécialité passe une fois quand les autres sous-thèmes de sa catégorie passent trois fois (`TOURS_D_UNE_SPECIALITE`, `shared/sousThemes.ts`) : 7 % d'une série de Sport, 10 % d'une série de Culture générale, 5 % d'une série de Musique ou d'Arts & lettres, et près de trois fois moins qu'avant dans une série de toutes les catégories. Elles ne sortent jamais du tour — une série de leur catégorie en pose toujours —, et rien ne change pour qui les choisit : une série sur « L'équitation » ou sur la rubrique d'une spécialité reste tout entière la sienne. Le défi, les duels et le quiz tout prêt des soirées font le même tour ; les sentiers et le Cabinet gardent le leur. Une partie déjà tirée garde ses questions.

**La place de la bonne réponse.** Les réponses d'une question se mélangent à chaque partie. Quand elles se rangent — des années, des nombres, des jours de l'année —, leur ordre comptait aussi : les rédacteurs écrivent « quatre années proches » autour de la bonne, qui était la deuxième ou la troisième des quatre, rangées, 97 fois sur cent pour les années (91 pour les nombres, 84 pour les jours) ; écarter les deux extrêmes suffisait à jouer à pile ou face. Depuis le 1er novembre 2026, le tirage choisit le rang de la bonne, puis ses trois leurres parmi ceux que la question porte, de part et d'autre (`reponsesAuRangTire`, `server/src/core/rangDeLaBonne.ts`, `POIDS_DES_RANGS`) : 26, 25, 24 et 25 %. Rien ne s'invente — une année fabriquée à côté de la bonne pourrait être juste aussi. Les séries, les épreuves, le défi, les duels, les révisions, le Cabinet et le quiz tout prêt des soirées (où ces réponses s'affichent rangées) tirent de même ; un signalement compare la question jouée à ses leurres, pas à ses quatre réponses écrites.

## Ce que la campagne rapporte

| Quoi | Combien |
|---|---|
| Expérience | 5 XP par bonne réponse (`XP_PAR_JUSTE`), 10 pour les 20 premières de la journée, à l'heure de Paris (`JUSTES_DOUBLEES_PAR_JOUR`). Sans plafond, dans tous les modes |
| Confettis | 1 par bonne réponse, dans tous les modes |
| Hauts faits et étapes des pistes | À la fin d'une partie (voir [plus bas](#les-hauts-faits-et-les-pistes)) |
| Éclat | 1 chance sur 20 (`CHANCE_ECLAT_DU_DEFI`), au défi de la semaine seulement |

Revenir chaque jour rapporte donc plus qu'enchaîner les séries d'un coup, et c'est voulu. L'onglet affiche ce que la journée t'a déjà rapporté, sous son panneau (« Aujourd'hui : +60 XP · encore 14 bonnes réponses au double » ; sur un écran très court, « encore 14 bonnes réponses au double » ne s'y montre que s'il tient sur la ligne). Une bonne réponse compte aussi pour l'écusson de sa catégorie, sauf en révision. Tu dépenses tes confettis à [la boutique](la-boutique.md), et ton expérience fait monter ton niveau (voir [les récompenses](les-recompenses.md)).

## Le carnet de révision

Dans l'onglet « Apprendre », le carnet transforme chaque erreur en rendez-vous.

- **Ce qui y entre** : toute question ratée en campagne, que ce soit en série, sur un sentier, dans un parcours, en révision ou en duel contre Automate. Une question ratée au défi de la semaine, ou dans un duel encore ouvert, n'y entre qu'à la clôture : plus tôt, le carnet soufflerait la réponse à ceux qui jouent encore.
- **Les rendez-vous** : le lendemain, trois jours après, puis une semaine après (`INTERVALLES_DE_REVISION`), comptés en jours de Paris. Une question retrouvée aux trois rendez-vous est **apprise**. Ratée à nouveau, elle repart au premier rendez-vous, même si elle était apprise. Une bonne réponse ne compte qu'à la date du rendez-vous ou après.
- **Une révision** pose au plus dix questions (`QUESTIONS_PAR_REVISION`), les plus en retard d'abord, sans vies. Après chaque réponse, elle dit où en est la question (« Encore 2 rendez-vous : elle revient dans 3 jours. »). Une révision laissée en route se reprend, et « Recommencer une révision » en tire une neuve.
- **Quand rien n'est à revoir**, « Tout revoir » repasse le carnet dix questions à la fois : celles qui attendent leur rendez-vous, puis les apprises. Une question retrouvée en avance garde son rendez-vous.
- **Viser une catégorie ou un thème** : sous le gros bouton, une ligne dit ce que la révision vise — « Tout le carnet » d'office — et, dessous, ce qui est à revoir dans chaque catégorie, la plus chargée d'abord (« Histoire 3 · Nature 3 · Géographie 1 »). « Changer › » ouvre la feuille « Sur quoi ? » de la série, chaque case disant ce qui y attend : « 3 à revoir », ou « 5 au carnet » quand rien n'y est dû aujourd'hui ; l'onglet « Thèmes » fait de même pour les thèmes, les époques et les fils rouges. Une catégorie choisie, la révision ne pose que ses questions dues ; sans question due, « Tout revoir » la reprend en avance. Recommencée, une révision vise ce que visait l'autre, et sa fin propose d'en revoir encore sur le même choix, tant qu'il y reste à revoir.
- **Ce que la révision rapporte** : un confetti et l'expérience par bonne réponse, et elle compte pour Le Marathonien. Elle ne compte pas pour le record, les hauts faits de série, L'Érudit, les écussons ni la mesure des difficultés, puisqu'elle repose des questions dont tu as lu la réponse la veille.
- **« Ce que j'ai appris »** affiche tes cent derniers faits appris, et jamais ce qui reste à revoir.

## Le défi de la semaine

Un même défi pour tout le serveur, du lundi au dimanche minuit, heure de Paris : une série à trois vies, sans chronomètre, et **une seule tentative**. Laissée en route, la tentative se reprend, mais elle ne s'abandonne pas.

**Où le trouver.** Sur l'accueil, dans la carte « Seul », il a sa ligne, sous celle du quiz du jour : les deux se voient d'un coup d'œil. Il a quitté le troisième onglet de la campagne le 19 octobre 2026 — beaucoup ne savaient pas qu'il existait — pour une tuile à deux onglets, partagée avec le quiz du jour et ouverte sur lui ; depuis le 9 novembre 2026, l'accueil range ses boutons en lignes, et il n'y a plus d'onglet à toucher pour le voir ([l'accueil](le-profil.md#laccueil)). Sa ligne dit combien l'ont relevé (« 9 joueurs l'ont relevé », « À relever » — « À toi d'ouvrir le bal » tant que personne ne l'a fait), tes bonnes réponses s'il t'attend (« 4 bonnes réponses : reprends-le », « À finir »), puis ta place une fois relevé (« Relevé · 4ᵉ place sur 10 ») ; là où elle a la place, sur une tablette ou un ordinateur, elle ajoute « · jusqu'à dimanche », ou tes bonnes réponses après ta place. Elle ouvre sa page, `/campagne#defi`, « ← Accueil » en tête : ses règles, « Relever le défi », son classement et la semaine dernière. Ce que dit la ligne se compte comme le classement de la page, aux mêmes règles.

| Règle | Ce qu'il en est |
|---|---|
| Ses questions | Tirées pour le premier joueur qui le relève (« Relever le défi »), pas à l'ouverture de la page. Le tirage se fait comme pour une série sur toutes les catégories, sans privilégier les questions jamais vues, puis il reste figé pour la semaine |
| Le classement | Selon les bonnes réponses, les ex æquo au même rang. Y figure qui a répondu au moins une fois, avec « · en cours » tant qu'il joue. Il montre cinquante lignes, puis la tienne. Toucher un nom ouvre la carte du joueur |
| La clôture | Rien ne se déclenche le lundi à minuit : la première demande de la semaine suivante clôt la précédente, et une tentative laissée en route s'arrête là |
| La correction | Disponible à la clôture seulement : plus tôt, elle soufflerait les réponses |
| Ce qu'il compte | Ton expérience, tes confettis, tes hauts faits de série et tes pistes, mais pas ton record |

**Le Vainqueur du défi.** À la clôture, le premier reçoit le haut fait « Le Vainqueur du défi » ; en cas d'égalité, tous les premiers le reçoivent. Il porte aussi **le laurier d'argent** à côté de son prénom pendant toute la semaine suivante, y compris en soirée ; si le joueur a aussi le laurier du quiz du jour, c'est celui-ci qui s'affiche. Pour qu'il y ait un vainqueur, il faut au moins deux joueurs (`JOUEURS_POUR_LE_DEFI` : seul, on n'a battu personne) et au moins une bonne réponse. Un profil que l'administrateur a masqué des classements n'y apparaît que pour lui-même, et ne peut pas gagner. La semaine suivante, sa page le dit sous « La semaine dernière » : les vainqueurs et leur laurier, ta place, ce que la clôture t'a décerné — en lignes de trophées, comme à la fin d'une partie, chacune menant à l'album — et « La correction du défi ».

**L'Éclat.** Une tentative finie par sa dernière réponse tire l'Éclat, avec une chance sur vingt (`CHANCE_ECLAT_DU_DEFI`). Une tentative arrêtée par la clôture n'en tire pas. La série, la révision et les sentiers n'en tirent jamais, parce qu'on peut les rejouer à volonté ; au défi, c'est le calendrier qui sert de garde-fou. Ce qu'est l'Éclat est expliqué dans [les récompenses](les-recompenses.md).

## Les hauts faits et les pistes

| Haut fait | Ce qu'il demande | XP |
|---|---|---|
| 🎪 Le Funambule | Neuf bonnes réponses d'affilée sur ta dernière vie (`FUNAMBULE`) | 100 |
| 💠 Sans une égratignure | Atteindre les questions expertes d'une série sans perdre une vie | 100 |
| 🏔️ La Grande Série | Trente bonnes réponses dans une série de toutes les catégories, sans sujet (`GRANDE_SERIE`) | 150 |
| 🌍 Le Tour du monde | Un record d'au moins dix (`RECORD_DU_TOUR_DU_MONDE`) dans une série d'une seule catégorie, pour chacune des douze. Il ne tombe qu'une fois | 250 |
| ⚔️ Le Vainqueur du défi | Finir en tête du défi de la semaine, à deux joueurs au moins | 150 |

Les quatre premiers tombent à la fin d'une série (même arrêtée), d'un défi ou d'un duel, au plus une fois chacun par partie. Le Vainqueur du défi tombe à la clôture du défi.

Trois pistes avancent elles aussi, et leurs étapes tombent à la fin de chaque partie : bronze, argent, or, qui rapportent 50, 100 puis 200 XP, une fois chacune (`XP_PALIER`) :

| Piste | Bronze · Argent · Or | Ce qu'elle compte |
|---|---|---|
| 🧗 L'Alpiniste | 10 · 15 · 20 | Ton record de série |
| 🎓 L'Érudit | 25 · 100 · 300 | Les questions expertes trouvées, sauf en révision |
| 👟 Le Marathonien | 250 · 1 000 · 2 000 | Toutes tes bonnes réponses de campagne, y compris en révision |

Ils ouvrent quatre légendaires : la Salamandre (le Funambule), le Serpent à plumes (la Grande Série), l'Éléphant (Le Marathonien · Or) et la Chimère (L'Alpiniste · Or, avec L'Habitué du Podium et Le Champion du jour). Ils ouvrent aussi le thème Le Sommet (L'Alpiniste · Or) et quatre gerbes. Dans « Ma collection », la page « Campagne » de l'album des trophées montre ces pistes en échelle, chaque étape disant ce qu'elle ouvre, puis les exploits, chacun compté autant de fois qu'il est tombé. Ce qui est commun à toutes les récompenses est dans [les récompenses](les-recompenses.md).

Les épreuves des sentiers ont leurs propres trophées — Le Randonneur, La Constellation, Le Cartographe, L'Impeccable et Contre toute attente —, rangés sur la page « Sentiers » de l'album : voir [les sentiers du savoir](les-sentiers-du-savoir.md#les-trophées-des-sentiers).

## Signaler une erreur

Après ta réponse, le lien « Signaler une erreur dans cette question » ouvre une feuille : tu coches tout ce qui cloche — la bonne réponse, une faute, le classement, autre chose —, puis tu corriges chaque point à sa place, sur la même page — choisir la bonne réponse, récrire le mot fautif, dire « trop dure pour une facile » —, et la feuille compte ce qui change. Tout part d'un seul envoi, en une phrase de 280 caractères au plus (`SIGNALEMENT_MAX`), tes corrections d'abord. Ainsi en série, au défi, en duel, aux épreuves des sentiers, aux parcours et au Cabinet — au Pari, chacune de ses questions ; au Mot mystère et au Filet, la question sur sa seule réponse, celle que la révélation t'a montrée. Tu as droit à un signalement par question : si tu en renvoies un, il remplace le précédent.

L'administrateur relit chaque signalement à `/admin#signalements`, avec ceux du quiz du jour, ce que le joueur a répondu et ce que disent toutes les réponses à la question. Il a ensuite quatre gestes :
- « Garder » laisse la question en jeu et referme ses signalements.
- « Corriger » reprend l'intitulé, les réponses, la bonne réponse et l'anecdote. Si la bonne réponse reste la même, la question garde son identifiant et ses mesures. Si elle change, la question corrigée devient une question neuve, avec un identifiant neuf, et l'ancienne est retirée.
- « Reclasser » change sa catégorie, son sous-thème et sa difficulté estimée : elle rejoint les séries, les sentiers et le défi de sa nouvelle catégorie dès le prochain tirage. Les réponses déjà données gardent la leur, et tes écussons ne bougent pas.
- « Retirer de la campagne » la retire pour tous et pour toujours.

Les parties déjà tirées, y compris le défi de la semaine, gardent la version qu'elles ont lue. Quand ta remarque a servi — la question corrigée, reclassée ou retirée —, ton accueil te remercie, une fois ; « Garder » ne dit rien. Pour le détail côté administration, voir [administrer](../guides/administrer.md#les-signalements).

## La base de questions

Tout ce que pose la campagne, et aussi le quiz tout prêt des soirées, vient d'une base qui lui est propre : des QCM écrits et étiquetés à l'avance, rangés dans `server/content/campagne/`, avec un fichier par catégorie et une question par ligne. Cette base ne partage aucune question avec la réserve du quiz du jour ; sinon, la campagne reposerait des questions vues le matin même.

- **Sa taille** : 25 529 questions au 17 octobre 2026, de 1 692 à 3 208 par catégorie, et au moins 200 par sous-thème — sauf les langues et écritures du monde (55), que le français, l'anglais et l'espagnol ont quittées ce jour-là. Pour le compte du jour, lance `npx tsx scripts/base-campagne.ts stats` depuis `server/`. Chaque question a une difficulté estimée de 1 à 5, avec une répartition visée de 8, 17, 27, 28 et 20 % (`CIBLE_DES_DIFFICULTES`).
- **L'identifiant** : huit caractères, qui ne changent jamais. Les réponses, les signalements et le retrait d'une question s'y rattachent.
- **Le juge** : toute question passe par le même contrôle (`lireQuestionDeLaBase`, `server/src/core/baseCampagne.ts`), qu'elle vienne du dépôt, d'un lot ou de la routine. Il la refuse au premier défaut : intitulé négatif, bonne réponse écrite dans l'intitulé (ou nom de famille de la personne qui répond), emoji, réponse en double, fait incertain… — et, pour une question neuve, un univers en étiquette que l'intitulé ne nomme pas (`server/src/core/universNommes.ts`). Une réponse que l'intitulé laisse deviner par sa racine (« Qui a peint *Les Deux Fridas* ? ») est acceptée, mais la commande `racines` la liste, et le quiz tout prêt ne la pose qu'en dernier recours.
- **Pas de doublon** : le rangement d'un lot et le dépôt de la routine refusent le même intitulé, mais aussi **le même fait** sous un autre intitulé (`server/src/core/memeFait.ts`). C'est le cas quand deux questions ont la même bonne réponse et une entité ou l'essentiel de leurs mots en commun, ou quand chacune répond à l'autre (Charlot et Charlie Chaplin). Le refus cite la question qui pose déjà le fait. Une réponse chiffrée que l'autre écrit, elle, entre : c'est une autre face du fait (plus bas).
  - **Deux réponses chiffrées de même grandeur** sont la même réponse : « 50 ans » et « 50 », « 40 h » et « 40 heures », « 33 cl » et « 330 ml ». Les longueurs, les volumes et les masses se convertissent ; les durées non (168 heures et 7 jours répondent à deux questions).
- **Deux faces d'un même fait** : une réponse chiffrée (une année, un nombre) déjà écrite dans l'intitulé d'une autre question qui parle de la même chose n'est pas un doublon, mais **une autre face du même fait** (`server/src/core/faces.ts`). « En quelle année Delacroix peint-il La Liberté guidant le peuple ? » quand la base a « Quel peintre a représenté la révolution de Juillet 1830 dans La Liberté guidant le peuple ? » : les deux se posent — l'année au Filet du Cabinet, par exemple, et le peintre en série —, jamais ensemble. « Parler de la même chose », c'est avoir une entité en commun, ou avoir pour entité la réponse de l'autre — l'entité entière, jamais un mot : la tour Montparnasse (1973) n'a rien à voir avec le Tour de France 1973. Une face le reste quand chacune écrit la réponse de l'autre : l'année d'un fait se demande en le nommant — « En quelle année Neil Armstrong fait-il le premier pas sur la Lune ? » quand la base demande l'astre de juillet 1969. Seules les questions retournées sans nombre restent des doublons (le dragon du drapeau du Bhoutan).
  - **Le rangement les lie** : la question qui arrive nomme celle que la base a déjà (`faceDe`, une liste d'identifiants au bout de sa ligne), au rangement d'un lot comme au dépôt de la routine. Deux faces d'un fait écrites dans les mêmes lots ne se rangent pas du même coup : la seconde attend le rangement suivant, où elle entre liée à la première.
  - **Le tirage les garde l'une de l'autre** : jamais deux faces d'un fait dans une même partie, une série, une épreuve, un duel, une manche du Cabinet ou un quiz tout prêt — elles ne passent qu'en tout dernier recours —, et une face vue compte pour vue chez ses sœurs, à la même heure : dans la fenêtre d'un tirage (24 heures, sept jours au Cabinet), sa sœur ne revient qu'en dernier recours ; au-delà, elle passe après tout ce que le joueur n'a jamais vu.
  - **La mesure les sépare** : la première réponse d'un joueur qui avait déjà répondu à une autre face du fait ne compte pas dans la difficulté mesurée ; il avait lu la réponse.
  - Jusqu'au 12 novembre 2026, le juge les refusait comme le même fait. Chaque fait connu n'existait alors que sous une face, et le premier acte du Filet, qui demande des années que chaque Français sait placer, en perdait 115 sur 129 — la date d'une œuvre est presque toujours dans l'intitulé qui demande son auteur. La base livrée gardait 343 paires que le juge relie (les réponses chiffrées retournées d'avant la règle, et dix paires de même réponse que la relecture avait jugées deux faits) : elles sont liées depuis ce jour-là (`npx tsx scripts/base-campagne.ts faces`), et `server/test/campagne-base.test.ts` veille à ce qu'une paire non liée n'y entre plus.

### Comment elle grandit

| Chemin | Comment |
|---|---|
| La routine du matin | La routine Claude Code de la réserve du quiz du jour utilise le même jeton (`RESERVE_TOKEN`). Elle demande ce qui manque (`GET /api/campagne/base` : cinq questions par catégorie et par jour), puis dépose ses questions (`POST`). Chaque refus revient avec son motif. Les questions acceptées se jouent aussitôt, sans déploiement |
| Un lot à la main | La skill `base-campagne` : l'agent `redacteur-campagne` écrit le lot, `relecteur-campagne` le relit, puis le lot est rangé dans le dépôt (voir le schéma ci-dessous) |
| En nombre | `server/scripts/generer-campagne.ts` : des lots de trente questions au plus, écrits par vagues où deux lots ne partagent jamais un sous-thème, avec les mêmes agents |
| Par l'inventaire d'un thème | La danse, la salsa, les métiers de la santé, la langue française, l'anglais, l'espagnol, l'équitation, la plongée et l'architecture ont un inventaire (`server/src/core/inventaires.ts`) : tout ce que leurs sous-thèmes doivent couvrir, famille par famille — les rumbas, les orishas, la rééducation, les urgences, l'accord du participe, le verlan, les verbes irréguliers, les faux amis, les cavaliers de légende, l'apnée, les courants de l'architecture… La consigne le donne à qui écrit pour eux, la routine comprise ; `generer-campagne.ts preparer --inventaire=<clé>` commande famille par famille, deux familles s'écrivant en même temps, et `base-campagne.ts couverture <clé>` dit les sujets restés sans question |
| Pour étoffer un thème | `generer-campagne.ts preparer --sujet=<clé> --questions=<n>` : n questions de plus pour un thème, une époque ou un fil rouge, là où il vit déjà — les surnoms au cyclisme et chez les rois — et aux difficultés qui lui manquent ; hors de ses sous-thèmes, chaque ligne de la consigne dit son étiquette ou ses années |
| Depuis Wikidata | `server/scripts/faits-wikidata.ts` : des faits sûrs pour quinze familles (tableaux, films, prix Goncourt…). Le rédacteur n'écrit que les phrases, ce qui coûte deux fois moins cher, et chaque lot est relu |

Le chemin d'un lot, de la consigne au commit :

```mermaid
flowchart LR
  S["stats : ce qui manque"] --> C["consigne du lot"]
  C --> R["redacteur-campagne écrit"]
  R --> V["verifier, jusqu'à zéro refus"]
  V --> N["voisines"]
  N --> F["fiche de relecture"]
  F --> L["relecteur-campagne : retirer ou corriger"]
  L --> A["appliquer"]
  A --> G["verifier, puis ranger"]
  G --> D["commit de server/content/campagne"]
```

Les lots en cours vivent dans `.lots-campagne/`, un dossier que git ignore ; seul `server/content/campagne/` est commité. Le détail est dans la skill (`.claude/skills/base-campagne/SKILL.md`) et dans [les commandes](../reference/commandes.md). Tout passe par l'abonnement Claude et ses agents : le dépôt n'a ni clé ni SDK de l'API d'Anthropic, qui se paie à part. La routine du matin utilise le même abonnement : une génération en nombre ne doit donc pas se lancer dans l'heure qui la précède.

**La relecture.** Le correcteur vérifie la bonne réponse (exacte, unique, et qui le restera), chaque nom, chiffre et date, et la difficulté. Au moindre doute, il retire la question (« la base est grande »). Il ne corrige jamais une réponse : une réponse fausse fait retirer la question.

**Corriger après coup.** Une coquille se corrige dans son fichier, sous le même identifiant ; si la bonne réponse change, il faut ranger une question neuve. À l'administration, « Corriger » et « Retirer » écrivent dans la base permanente, sans toucher aux fichiers du dépôt, comme les dépôts de la routine. La production et la préproduction ayant chacune leur base permanente, leurs bases de campagne ne sont donc pas tout à fait les mêmes.

> [!WARNING]
> Une correction ne repasse pas par le contrôle du même fait, ni à la relecture d'un lot, ni à l'administration : un intitulé réécrit peut poser le même fait qu'une autre question. Après une correction faite hors d'un lot, lance la commande `voisines` — et `faces`, si elle montre deux faces d'un fait à garder toutes deux.

## Comment c'est construit

**La logique est au serveur.** `server/src/core/campagne.ts` (`CampagneStore`) tire les questions, compte les vies, juge les réponses, crédite l'expérience et décerne les récompenses. `server/src/campagne.ts` ouvre les routes ; celles des joueurs exigent une session de profil. Les règles pures sont dans `shared/campagne.ts`, `shared/revision.ts` et `shared/sujets.ts`. Le téléphone (`client/src/views/CampagneApp.tsx`, `client/src/views/Defi.tsx`, `client/src/views/Carnet.tsx`) ne reçoit la bonne réponse qu'après avoir répondu ; chaque fin passe par l'écran des gains de tous les modes (`GainsDeCampagne`, sur `client/src/components/Gains.tsx` et `shared/gains.ts`). La campagne n'utilise pas le temps réel, seulement des requêtes HTTP (voir [l'API](../reference/api-http.md)).

**Les données.** Le serveur lit la base de questions du dépôt une fois par processus : en arrière-plan, par tranches, pour ne pas bloquer les soirées — dès qu'un profil ouvre son accueil ou le Cabinet de curiosités, sinon vingt secondes après le démarrage. Il y ajoute les dépôts de la routine et les corrections. Tout le reste vit dans la base permanente (Turso), et rien dans la base locale :
- chaque partie, quel que soit son mode, est une ligne de `campagne_series` ;
- chaque réponse est une ligne de `campagne_reponses`, le journal dont tout se recalcule ;
- le défi figé de chaque semaine est une ligne de `campagne_defis`.

Le détail est dans [la base de données](../reference/base-de-donnees.md).

| Ce qui se recalcule | À partir de quoi | Quand |
|---|---|---|
| Le carnet | Les réponses de campagne | À chaque lecture : une règle changée vaut aussitôt pour tout le passé |
| La marche d'une question | Ses réponses et celles de sa famille, révisions exclues | Toutes les dix minutes au plus, et dès que la base change |
| Les confettis de campagne | Les bonnes réponses, les étoiles des sentiers, les ligues des duels | À chaque lecture du solde |
| L'expérience de campagne | Les bonnes réponses jour par jour, les paliers de sentier | Réécrite en entier (ligne `#campagne`) à chaque bonne réponse |
| Les hauts faits et les étapes des pistes | Les parties finies | À chaque fin de partie, puis au démarrage, une fois par version (`VERSION_DES_SERIES`) |

> [!IMPORTANT]
> Au démarrage, les hauts faits ne sont recalculés que sur les séries à trois vies (mode `serie`), les étapes des pistes sur toutes les parties, et rien n'est jamais enlevé : un haut fait gagné au défi ou en duel n'est pas recalculé, et durcir un seuil ne reprend rien à personne. Si le barème du solo change (`XP_PAR_JUSTE`, `JUSTES_DOUBLEES_PAR_JOUR`), un joueur n'en voit l'effet qu'à sa bonne réponse suivante. Pour l'appliquer à tous d'un coup, il faut un drapeau neuf, comme `bareme-du-solo-2026-10-06` (`server/src/core/baremeDuSolo.ts`), qui recompte tout une fois au démarrage.

Les raisons de ces choix sont dans [les décisions](../architecture/decisions.md), et le fonctionnement des journaux dans [les données](../architecture/donnees.md).

## Pour aller plus loin

- [Les sentiers du savoir](les-sentiers-du-savoir.md) et [les duels](les-duels.md) : les autres modes de la campagne
- [Les récompenses](les-recompenses.md) : l'expérience, les niveaux, l'Éclat, les légendaires
- [Le quiz du jour](le-quiz-du-jour.md) : l'autre jeu solo, et son laurier
- [Administrer](../guides/administrer.md) : relire les signalements
- [Les barèmes](../reference/baremes.md), [l'API HTTP](../reference/api-http.md), [la base de données](../reference/base-de-donnees.md), [les commandes](../reference/commandes.md)
- [L'outillage de Claude](../contribuer/outillage-claude.md) : la skill `base-campagne` et ses deux agents
- [La mise en ligne](../exploitation/mise-en-ligne.md) : brancher la routine du matin
