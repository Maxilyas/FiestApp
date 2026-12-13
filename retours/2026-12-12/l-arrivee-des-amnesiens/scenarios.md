# L'arrivée des Amnésiens : la petite animation qui les présente

*Document de travail, 12 décembre 2026, à annoter. La saison 1 ouvre le samedi 19 décembre : il reste sept jours.*

La commande : « les amnésiens qui viennent et qui disent "Mouahaha, nous allons voler tout votre savoir", un peu sur le ton humoristique », dans une petite animation ou vidéo qui les présente.

Lu avant d'écrire : `docs/produit/l-invasion.md`, `.claude/rules/invasion.md`, `retours/2026-12-06/l-invasion/README.md`, le tutoriel (`TutorielDeLInvasion.tsx` et ses `.tuto-*`), les figures peintes et leurs consignes (`decors.ts`, `retours/2026-12-06/l-invasion/peintures/carte/`), la chaîne vidéo (`video-promo.ts`, `video/montage.ts`, `montage.html`) et la visite du Sphinx, seul précédent d'un personnage qui parle dans l'application.

---

## 0. Ce qui vaut pour les trois directions

### Ce qu'on a déjà, et ce que ça vaut à l'écran

| Image | Fichier livré | Poids | Ce qu'on y voit |
|---|---|---|---|
| L'Amnésien | `invasion-amnesien-320…webp` (320 px de large) | 28 Ko | Une créature vert d'eau aux branchies d'axolotl en ailes déchirées, de grands yeux cyan sans pupille, une queue de brume. Dans sa griffe, **une boule d'or : un souvenir volé**. Trois quarts face, menaçant, sans bouche visible. |
| Le Colosse | `invasion-colosse-320…webp` | 38 Ko | Un seigneur en armure noire à coutures cyan, les bras croisés, sur un socle de cristaux. Imposant, figé. |
| Le vaisseau-mère | `invasion-vaisseau-320…webp` | 15 Ko | Une soucoupe anguleuse couronnée de pointes, un gros œil cyan dessous. |
| Le monde de nuit | `invasion-monde-2560…webp` | 78 Ko | La carte plein écran. **Elle est déjà chargée** quand l'animation se joue sur `/invasion` : elle ne coûte rien de plus. |
| La carte d'avant | `invasion-carte-1074…webp` | 47 Ko | La carte stylisée que gardent les scènes du tutoriel. |

Les originaux en 1024 × 1024, sur fond magenta, sont gardés dans `retours/2026-12-06/l-invasion/peintures/carte/`. **Piège à retenir** : les figures ne sont livrées qu'en 320 px de large. Un gros plan de 250 px CSS sur un téléphone à densité 3 en demande 750. On a deux façons de rester net : garder l'Amnésien à 160 px CSS au plus (net à densité 2, un peu doux à 3), ou faire sortir à `decors.ts --livrer` une taille 640 tirée de l'original. Cette seconde voie ne demande aucune peinture, seulement une ligne de plus dans la chaîne, et pèse environ 60 à 80 Ko par figure.

Le comique tient donc d'abord au texte, au mouvement et au minutage. Le style peint reste celui de la carte, avec un ennemi un peu inquiétant. Rendre une créature inquiétante ridicule, c'est le ressort du dessin animé : on n'a pas besoin de la repeindre en mignonne.

### Les bulles

- **Deux voix seulement.**
  - **La bulle des Amnésiens** : fond nuit `#0b1630`, liseré vert d'eau `#35a58f`, texte crème `#f3ece2` en Figtree 800, 18 px, avec une pointe vers celui qui parle.
  - **Le cartouche du narrateur** : pas de bulle, la serif or du tutoriel (`#fbe7b5`, comme `.inv-tuto h2`).
  - Le joueur ne parle jamais : il agit.
- **Une ou deux lignes, 48 caractères au plus.** Sur 360 px de large, une bulle de 300 px tient environ 30 caractères par ligne. Le texte s'écrit avec l'espace fine avant `! ?` (`espacesFines`, `shared/typographie.ts`).
- **Une règle de lecture** : une bulle reste au moins **0,8 s + 70 ms par caractère** à l'écran, soit environ 14 caractères par seconde, le rythme d'une grand-mère ou d'un enfant de huit ans. Une bulle qu'une image montre déjà (« La pâte à crêpes ! » sur une boule où l'on voit une crêpe) peut descendre à **1,8 s**. Tous les minutages ci-dessous respectent cette règle ; la colonne « car. » permet de la vérifier.
- **La bulle paraît entière d'un coup**, avec un petit rebond (de 0,6 à 1 en 180 ms), sans frappe lettre à lettre. Celle du Sphinx (`Frappe`) se règle par minuterie : la vidéo ne pourrait pas la rejouer image par image (voir le §3), et un lecteur lent la subit.

### Le joueur garde la main

- **« Passer »** en haut à droite, 44 px, à la même place et du même style que celui du tutoriel. Il mène au tutoriel.
- **Un toucher sur la scène fait passer au plan suivant.** On ne coupe pas tout d'un geste maladroit, mais personne n'attend.
- Au clavier : → pour le plan suivant, Échap pour passer (`useModale`, comme le tutoriel).
- **Les bulles sont du vrai texte**, dans une zone `aria-live="polite"`. Un lecteur d'écran lit l'histoire.

### Moins de mouvement

Chaque direction a une **version en vignettes** : quatre images fixes, toutes leurs bulles posées, qu'on fait passer d'un toucher, avec un fondu permis (c'est la règle du coffre : « pas de charge, un fondu »). Elles sont décrites sous chaque direction.

### Le son, en plus

- Le son est coupé par défaut, et un bouton 🔈 l'allume, comme chez le Sphinx. On le retient sous try/catch, par exemple dans `quizz.invasion.son`.
- Les sons sont faits sur place en WebAudio, sans fichier :
  - le rire : trois notes qui descendent, en dents de scie, avec un vibrato large ;
  - le « bloup » d'une chute ;
  - le « slurp » d'une boule aspirée : un bruit filtré qui monte ;
  - le grésillement d'un signal.
- Rien ne dépend du son.

### Les garde-fous

- **Le butin reste un secret** (« qui ne les a pas ne les voit nulle part ») : l'animation ne montre jamais **le Transfuge** (le petit Amnésien passé de notre côté), ni la Mémoire du monde, ni le Signal, ni la Terre rallumée, et elle ne dit aucun palier.
- **Pas de vrai joueur dans la vidéo** : des figurants, comme les 🦊 🐼 🦉 du tutoriel. Dans l'application, « toi » se montre par `Avatar` (« un joueur n'a qu'un avatar »), jamais par son emoji seul.
- **Les emojis utilisés sont tous antérieurs à Unicode 13** : 🥞 (Unicode 9), 🦌 (9), 🔑 (6), 📐 (6), ⚔️ (4.1), 💧 (6), ❗ (5.2), 📡 (6), 🔈 (6). En revanche, 🪄 (Unicode 13) est interdit. `emojis.test.ts` relira le code.
- **On ne copie rien.** « Mouahaha » est un rire générique. On évite :
  - le « Bwaaah » des lapins d'Ubisoft ;
  - le culte du « Grappin » des petits extraterrestres de Pixar ;
  - le « Exterminer » des Daleks ;
  - le « Ack ack » de *Mars Attacks* ;
  - le « village d'irréductibles qui résiste encore » d'Astérix, qui vient vite à l'esprit pour la France restée libre : la direction B dit « quelqu'un sait encore », pas autre chose ;
  - toute paire de méchants à la façon des Minions.
- **Le tableau des plans doit être une donnée qu'on peut tester.** Une épreuve (dans `server/test/`, comme le veut le dépôt) vérifierait chaque bulle : 48 caractères au plus, et une durée au moins égale à la règle de lecture. Une bulle qu'on allonge en annotant ce document se ferait alors refuser d'elle-même si son plan reste trop court.

---

## 1. Les trois directions

### A. « L'Ultimatum » : le chef qui oublie son propre discours

**L'idée.** Le chef des Amnésiens pirate ton téléphone pour lancer son grand ultimatum, face caméra. Mais ce sont des *Amnésiens* : au beau milieu de sa menace, il oublie la date de Marignan qu'il vient de voler, et son second doit la lui souffler.

- **Le ressort** : le méchant pompeux trahi par sa propre nature. Le nom de l'ennemi devient le gag.
- **Le rythme** : un comique lent qui s'installe et s'effondre. On prend le temps d'installer la menace, puis on la casse.
- **Le point de vue** : face caméra. Il te parle, dans ton téléphone.
- **Les personnages** : le Chef, qui est le Colosse existant, et le Second, l'Amnésien.

| # | Début → fin | Durée | Ce qu'on voit | Ce qui bouge | Bulle, texte exact | car. | Son (option) |
|---|---|---|---|---|---|---|---|
| A1 | 0,0 → 2,6 | 2,6 s | Le monde de nuit cadré sur l'Europe, les lumières d'or des villes. | Lent zoom avant (de 1 à 1,06), les lumières scintillent. | Cartouche : **Tout est calme sur Terre…** | 25 | Un silence, un souffle de vent. |
| A2 | 2,6 → 4,0 | 1,4 s | L'image se brouille : trois bandes horizontales décalées, une teinte vert d'eau, des lignes de balayage. Un tampon clignote au centre. | Les bandes glissent de ±12 px toutes les 80 ms ; le tampon clignote deux fois. | Tampon : **📡 SIGNAL INCONNU** | 14 | Un grésillement. |
| A3 | 4,0 → 7,6 | 3,6 s | Une « transmission » : le fond est le vaisseau en très grand et flou, avec des lignes de balayage. Le Chef monte du bas, en buste. | Il monte (translateY de 30 % à 0), puis se penche vers nous (de 1 à 1,1). Il tremble de rire sur « Mouahaha ». | **Mouahaha ! Terriens, écoutez-moi bien !** | 39 | Le rire. |
| A4 | 7,6 → 11,0 | 3,4 s | Le même cadre. Derrière lui, la Terre dans un hublot rond (un rond du monde de nuit) : des boules d'or en montent. | Cinq boules d'or montent du hublot vers le haut du cadre, à 0,4 s d'écart. Le Chef s'incline de −4°, triomphant. | **Nous allons voler tout votre savoir !** | 37 | Un « slurp » par boule. |
| A5 | 11,0 → 14,7 | 3,7 s | Le Chef énumère. Trois boules d'or paraissent au-dessus de sa tête : « 7×8 », 🥞, ⚔️. | Chaque boule surgit (de 0 à 1 en 0,25 s), à 1 s d'écart, au rythme des mots. | **Votre table de 7… vos crêpes… Marignan !** | 40 | Trois « ding ». |
| A6 | 14,7 → 17,3 | 2,6 s | Il se fige. La boule ⚔️ se vide de son or et devient grise. Une goutte 💧 glisse sur son casque. | **Tout s'arrête 0,4 s** (le silence comique), puis seule la goutte glisse. | **Marignan, c'était en… en…** | 25 | Un grillon. |
| A7 | 17,3 → 19,9 | 2,6 s | Le Second (l'Amnésien) entre en bas à droite, penché vers le Chef. Sa bulle est plus petite. | Il glisse de la droite (translateX de 120 % à 0), se penche de 10°. | **Chef… on l'a déjà volée.** | 24 | Un petit « psst ». |
| A8 | 19,9 → 21,9 | 2,0 s | Le Chef, furieux. Le signal se coupe comme un vieux téléviseur. | Il est secoué (±6 px), puis l'image s'écrase en une ligne blanche (scaleY à 0,01), puis en un point, en 0,4 s. | **Coupez ! COUPEZ !** | 17 | Le grésillement, puis « tchok ». |
| A9 | 21,9 → 24,9 | 3,0 s | Retour à la carte. La France s'allume d'or (la lumière qui gagne). | Le halo d'or part de la France ; le bouton monte du bas à 23,4 s. | Cartouche : **Eux oublient. Toi, tu sais.** | 27 | Un accord d'or. |

**La chute.** « Eux oublient. Toi, tu sais. », puis le bouton **« Les repousser »**, qui mène au tutoriel. La phrase est la règle du jeu (« on les bat en sachant »), dite comme une réplique.

**Moins de mouvement, en quatre vignettes :**
1. Le Chef et ses deux bulles A3 et A4, l'une sous l'autre.
2. Les trois boules et A5.
3. Le Chef, le Second, A6 et A7.
4. La France d'or, A9 et le bouton.

**Les images à peindre en plus.** Toutes partent de la figure existante (`source:` dans `decors.ts`, comme le coffre ouvert repeint d'après le fermé), sur le préfixe commun du §1-bis.

| Image | D'après | Consigne d'une ligne |
|---|---|---|
| **Le Chef hilare** | `invasion-colosse` | *…but now throwing its head back in a huge theatrical laugh, both armoured arms raised and fists shaking, pompous and comical, never scary.* |
| **Le Chef qui a oublié** | `invasion-colosse` | *…but now frozen and confused, one clawed hand scratching the side of its helmet, eyes wide and blank, its frills drooping.* |
| **Le Second qui chuchote** | `invasion-amnesien` | *…but now sheepish, leaning sideways, one claw cupped beside its head as if whispering a secret, the golden orb hidden behind its back.* |
| *En option : la passerelle* (un décor en 9:16, 2K) | rien | *The empty bridge of a dark alien mothership seen from inside, glowing teal consoles, a large round window on the night side of the Earth, calm space in front for a character; no characters, no text, 9:16.* |

**La fabrication.**
- Tout se fait en scènes CSS dans l'application, comme le tutoriel. Le brouillage tient en quelques lignes : `clip-path` par bande, `repeating-linear-gradient` pour le balayage. Pas de vidéo dans l'application.
- **Le poids** :
  - sans peinture : le Colosse (38 Ko), plus le code et la feuille (environ 5 Ko compressés) ;
  - avec les trois figures : environ +210 Ko, car **le Chef en gros plan exige la taille 640** ;
  - avec la passerelle : environ +100 Ko de plus.
- C'est la direction qui **perd le plus sans peinture** : le gag de l'oubli se joue sur un visage, et le Colosse a les bras croisés pour toujours.

---

### B. « Le Grand Casse » : l'inventaire du cambriolage

**L'idée.** Un film de cambriolage en accéléré. Les Amnésiens pillent la Terre pays par pays et crient ce qu'ils emportent, du plus noble au plus ridicule : Pythagore, la pâte à crêpes, les rennes du père Noël, où tu as mis tes clés. La jauge de leur emprise monte à 97 %… mais il reste une lumière qu'ils n'ont pas eue.

- **Le ressort** : l'accumulation qui dérape, une liste qui descend du sublime au dérisoire. Puis le retournement final : **le dernier qui sait, c'est toi**.
- **Le rythme** : nerveux, des coupes de 2 s, des boules d'or qui filent. On ralentit pour la chute.
- **Le point de vue** : celui d'un témoin. On regarde le casse se faire, puis la caméra se tourne vers le joueur.

La jauge du haut est **celle du jeu** : « Emprise des Amnésiens », vert d'eau, qui **monte** ici. Le joueur la verra **descendre** à chaque bonne réponse (tutoriel, image 3), puis pendant l'assaut. On apprend le langage du jeu sans une phrase.

| # | Début → fin | Durée | Ce qu'on voit | Ce qui bouge | Bulle, texte exact | car. | Son (option) |
|---|---|---|---|---|---|---|---|
| B1 | 0,0 → 1,6 | 1,6 s | Le monde de nuit cadré comme à l'ouverture de la carte (l'Europe, l'Afrique). Les lumières d'or des territoires. En haut, la jauge vide : **Emprise des Amnésiens · 0 %**. | Le vaisseau entre par le haut à droite et se cale à sa place (le coin du vaisseau-mère). Il oscille à chaque « ha » (±3°, trois fois). | Du vaisseau : **Mouahaha !** | 10 | Le rire. |
| B2 | 1,6 → 5,0 | 3,4 s | Plan large. Six Amnésiens tombent sur l'Allemagne, l'Italie, la Grèce, les pays nordiques, l'Égypte et la Pologne (les places de `TERRITOIRES`). Celui de l'Italie est plus grand, et parle. | Ils tombent en rebond (`tuto-tombe`, à 0,2 s d'écart). Sous chacun, la lumière s'éteint et une boule d'or monte en courbe vers le vaisseau (0,6 s). La jauge passe de 0 à 30 %. | **Nous allons voler tout votre savoir !** | 37 | Un « bloup » par chute, un « slurp » par boule. |
| B3 | 5,0 → 7,2 | 2,2 s | Coupe, plan serré sur la Grèce (zoom ×2,2 sur la carte). Une étiquette de lieu en haut à gauche, comme un film de casse : **Grèce**. Un Amnésien file avec une boule d'or marquée **a² + b²**. | Il traverse de gauche à droite (translateX de −60 % à +20 %), penché de 8°. La jauge passe à 45 %. | **Le théorème de Pythagore !** | 26 | Un « tsik » de coupe, un « ding » de jauge. |
| B4 | 7,2 → 9,0 | 1,8 s | Coupe. Étiquette : **Pays-Bas** (un clin d'œil à leurs crêpes). Boule 🥞. | Le même Amnésien, en miroir (scaleX(−1)) : il traverse de droite à gauche. C'est le ping-pong des coupes. La jauge passe à 60 %. | **La pâte à crêpes !** | 18 | « tsik », « ding ». |
| B5 | 9,0 → 11,2 | 2,2 s | Coupe. Étiquette : **Pays nordiques**. Deux Amnésiens portent à deux une grosse boule 🦌. | Ils traversent en tandem, décalés de 6 px en hauteur, et peinent (un léger tangage). La jauge passe à 80 %. | **Les rennes du père Noël !** | 25 | « tsik », « ding ». |
| B6 | 11,2 → 13,6 | 2,4 s | Coupe. Étiquette : **Chez toi**. Un tout petit Amnésien (à 40 % de sa taille) avec une boule 🔑. | Il traverse sur la pointe… de sa brume, en trois petits bonds. La jauge passe à 97 %. | **Et où tu as mis tes clés !** | 26 | « tsik », « ding ». |
| B7 | 13,6 → 17,1 | 3,5 s | Retour au plan large. Le vaisseau est gorgé d'or ; la carte est toute éteinte. En bas à gauche, un médaillon rond, comme un visiophone : le Chef (le Colosse). **Une seule lumière reste, la France**, qui palpite à peine. | Le vaisseau gonfle (de 1 à 1,15) et ses feux passent à l'or. Le Chef tremble de rire. La jauge, bloquée à 97 %, clignote. | Le Chef : **Mouahaha ! Plus personne ne sait rien !** | 39 | Un long rire. |
| B8 | 17,1 → 19,9 | 2,8 s | Lent zoom sur la France (de 1 à 2,4). Les Amnésiens se retournent vers elle, un ❗ au-dessus de chacun. | Ils se retournent (scaleX), font un sursaut (−6 px). **La jauge recule d'un cran, à 96 %** : leur premier recul. | Le plus proche : **Chef… quelqu'un sait encore !** | 29 | Deux notes qui montent : « ?! ». |
| B9 | 19,9 → 22,7 | 2,8 s | La lumière de la France grossit en un rond d'or au centre, et dedans paraît **l'avatar du joueur** (un figurant dans la vidéo). | Le rond s'ouvre (de 0,2 à 1, 0,5 s), les Amnésiens reculent d'un pas, et le bouton monte du bas à 21,6 s. | Cartouche : **Ce quelqu'un, c'est toi.** | 24 | L'accord d'or. |

*Dans l'application, B9 peut porter le prénom : **« Ce quelqu'un, c'est toi, Léa. »** (30 car., toujours dans la règle). L'Invasion n'est ouverte qu'aux profils : on a toujours un prénom.*

**La chute.** Le seul qui sait encore, c'est toi, puis le bouton **« Défendre la Terre »**, qui mène au tutoriel. Il s'enchaîne sans couture sur son image 2, « Choisis un pays au front », dont la scène est justement la France allumée et ses voisins (voir le §3).

**Moins de mouvement, en quatre vignettes :**
1. Les six Amnésiens posés, le vaisseau, B1 et B2.
2. Une planche de quatre cases à la manière d'une BD : Grèce, Pays-Bas, nordiques, chez toi, chacune sa boule et sa bulle (B3 à B6), la jauge à 97 %.
3. Le Chef, la France seule allumée, B7 et B8.
4. Le rond d'or, l'avatar, B9 et le bouton.

**Les images à peindre en plus** (préfixe commun du §1-bis) :

| Image | D'après | Consigne d'une ligne | Où elle sert ensuite dans le jeu |
|---|---|---|---|
| **Le chapardeur** | `invasion-amnesien` | *…but now seen in profile, darting sideways like a sneaky burglar, hunched low, the golden orb tucked under its arm, a sly grin.* | La riposte de la nuit (« ils sont revenus en douce »). |
| **Le Chef hilare** | `invasion-colosse` | La même consigne que A. | Un assaut raté sur un bastion. |
| **Le surpris** | `invasion-amnesien` | *…but now frozen mid-flight, its head turned sharply toward the viewer, eyes huge and round with surprise, frills standing straight up.* | L'ennemi en petit pendant l'assaut, à une bonne réponse. |
| *En option : le goinfre* | `invasion-amnesien` | *…but now with its arms overflowing with a wobbling pile of golden orbs, one about to fall, greedy and delighted.* | B7 à la place du vaisseau qui gonfle. |

**La fabrication.**
- Tout se fait en scènes CSS. Les boules d'or sont un `radial-gradient` or avec leur contenu dedans, comme les lumières `.tuto-lumiere`. La jauge est un `width` animé.
- **C'est la direction qui vit le mieux sans peinture** : une seule image d'Amnésien, chargée une fois, sert sept fois. Le miroir, l'échelle et l'inclinaison font les poses. La boule CSS se pose **sur la boule peinte** que la figure tient déjà (à environ 31 % de sa largeur et 51 % de sa hauteur) : il tient vraiment ce qu'on lit.
- **Le poids** :
  - sans peinture : le Colosse (38 Ko ; il n'est peut-être pas encore chargé si aucun bastion n'est sorti du brouillard), plus environ 5 Ko de code et de feuille, tout le reste étant déjà là ;
  - avec les trois figures en 320 : environ +90 Ko. Elles restent petites dans le cadre, sauf le surpris de B8, qui gagne à passer en 640.

---

### C. « L'Interro surprise » : le méchant fait passer un contrôle, et perd

**L'idée.** Un Amnésien vient se vanter d'avoir vidé ta mémoire, puis, sûr de lui, te pose une question pour le prouver : « 7 × 8 ? ». Tu réponds, et c'est **ta réponse qui le frappe**. Le cœur du jeu (« chaque bonne réponse les repousse ») se joue avant même le tutoriel.

- **Le ressort** : l'arroseur arrosé, le méchant pris à son propre piège. Et si tu te trompes, il lâche la réponse sans le vouloir : un second gag.
- **Le rythme** : une mise en place rapide, **une pause où c'est toi qui joues**, puis la récompense.
- **Le point de vue** : toi, en jeu, à la seconde personne. Il te regarde, il t'interroge, il prend ton savoir… du bas de ton écran.

| # | Début → fin | Durée | Ce qu'on voit | Ce qui bouge | Bulle, texte exact | car. | Son (option) |
|---|---|---|---|---|---|---|---|
| C1 | 0,0 → 2,8 | 2,8 s | La scène 1 du tutoriel en plein écran : le vaisseau, la carte, les Amnésiens qui tombent. | La même animation, accélérée (1,8 s), et les lumières qui s'éteignent. | Cartouche : **Les Amnésiens ont débarqué.** | 27 | Des « bloups ». |
| C2 | 2,8 → 4,4 | 1,6 s | Coupe : un Amnésien jaillit en gros plan du bas de l'écran, si près qu'il déborde du cadre. | Il monte (translateY de 60 % à 0) avec un rebond, à l'échelle 1,4. | **Mouahaha !** | 10 | Le rire. |
| C3 | 4,4 → 7,8 | 3,4 s | Il tend la griffe vers le bas de l'écran, vers nous. Des boules d'or **sortent du bas du téléphone** et filent dans sa griffe. | Cinq boules à 0,3 s d'écart, en courbe ; il grossit un peu à chacune (de 1,4 à 1,5). | **Nous allons voler tout votre savoir !** | 37 | Un « slurp » par boule. |
| C4 | 7,8 → 10,2 | 2,4 s | Il se penche, narquois. Quatre cases de réponse montent du bas, **aux quatre formes et couleurs des réponses du quiz** : 54 · 56 · 63 · 48. | Il s'incline de 6° et passe à l'échelle 1,1 ; les cases montent à 0,1 s d'écart. | **Voyons voir… 7 × 8 ?** | 20 | Deux notes interrogatives. |
| C5 | 10,2 → 12,6 | 2,4 s dans la vidéo ; dans l'application, **jusqu'au toucher** | L'attente. | Il flotte (une sinusoïde lente). À 5 s sans toucher, un halo pulse autour **des quatre cases** (pas sur la bonne). À 10 s, ou au toucher ailleurs que sur une case, on passe à la branche « faux ». Dans la vidéo, le doigt du tutoriel touche 56 à 11,6 s. | **Hé hé… Oublié, hein ?** | 21 | Un tic-tac léger. |
| C6 juste | 12,6 → 15,6 | 3,0 s | 56 passe au vert ✓ (comme `.tuto-juste`). Une boule d'or repart de sa griffe vers le bas, vers toi. **−3** flotte. | Il est projeté en arrière (`tuto-recule`, en plus fort), et sa queue de brume tremble. | **AÏE ! Tu… tu t'en souviens ?!** | 29 | Un « bonk ». |
| C6 faux | 12,6 → 16,4 | 3,8 s | La case touchée se grise et 56 s'allume en vert. Il ricane, puis se plaque une griffe sur la bouche ; une boule d'or lui échappe et repart vers toi. | Il est secoué de rire, se fige, puis la boule tombe. | **Mouahaha ! C'était 56… Zut, je l'ai dit !** | 41 | Le rire, coupé net. |
| C7 | → +3,3 | 3,3 s | Il file vers le vaisseau, en haut à droite, en agitant les bras. | Il monte en diagonale, inclinaison alternée de ±12° (la panique). | **Chef ! Ils savent encore des trucs !** | 36 | Un sifflet de fuite. |
| C8 | → +3,2 | 3,2 s | La carte : une boule d'or retombe sur la France, qui s'allume ; la barre d'un front voisin recule d'un cran. | Le halo d'or, la barre qui recule ; le bouton monte à la fin. | Cartouche : **Chaque bonne réponse les repousse.** | 34 | L'accord d'or. |

Durée totale : **22,1 s** pour la branche juste, **22,9 s** pour la fausse, dans la vidéo. Dans l'application, ajouter le temps de réflexion du joueur.

**La chute.** « Chaque bonne réponse les repousse. », puis **« À l'assaut ! »**, qui mène au tutoriel à partir de son image 2. Son image 3 dit la même chose que C6 : après C, on peut la sauter (à décider).

**Moins de mouvement.** Les vignettes C2 et C3, puis la question (C4 et C5, toujours jouable : rien n'y bouge), puis C6 dans sa branche, puis C8 et le bouton.

**Les images à peindre en plus** (préfixe commun du §1-bis) :

| Image | D'après | Consigne d'une ligne | Où elle sert ensuite |
|---|---|---|---|
| **Le rieur** | `invasion-amnesien` | *…but now throwing its head back in a big evil laugh, mouth wide open and toothless, both arms raised, the golden orb held high.* | La pastille de l'accueil un jour d'annonce, un assaut raté. |
| **Le narquois** | `invasion-amnesien` | *…but now leaning close toward the viewer with a smug sly grin, one claw raised like a teacher asking a question.* | La fiche d'un territoire. |
| **Le sonné** | `invasion-amnesien` | *…but now knocked backwards, eyes squeezed shut, frills flattened, dizzy, a cartoonish recoil, comical and unhurt, the orb slipping from its claw.* | **L'ennemi en petit pendant l'assaut**, à chaque bonne réponse. C'est la plus rentable des neuf. |
| *En option : le fuyard* | `invasion-amnesien` | *…but now seen from behind, flying away upward in a panic, arms flailing.* | La fin d'un assaut qui libère. |

**La fabrication.**
- Tout se fait en scènes CSS, plus un petit état React : la branche juste ou fausse, et l'attente.
- Les cases reprennent les formes des réponses du quiz. **Le gros plan exige la taille 640** de l'Amnésien, même sans peinture (environ +70 Ko).
- **Le poids** : environ 75 Ko sans peinture, environ 290 Ko avec les trois figures en 640.
- C'est la plus **fragile** :
  - une branche, une attente, un joueur qui ne comprend pas qu'il faut toucher ;
  - et dans la vidéo, il faut simuler le toucher.

---

### 1-bis. Le préfixe commun des consignes de peinture

Il suit la forme de `COFFRE_OUVERT` dans `decors.ts`. Chaque image se peint **d'après la figure livrée** (`source:`), et non d'après des mots : sinon le modèle inventerait un autre Amnésien.

> *Edit the attached image: keep exactly the same creature — the same species, the same dark teal-green skin, the same tattered axolotl-like frills, the same glowing pale-cyan pupil-less eyes, the same painted matte style and strong cyan rim light, the same size in the canvas — [consigne d'une ligne]. Comical, expressive, cartoon-timing body language, still painted in the same style; never gory, never scary for a child. Keep the background a single perfectly flat, uniform chroma-key magenta (#FF00FF) filling the entire canvas edge to edge; no pink, magenta or violet on the subject. No text, no letters. Output one square image (1:1 aspect ratio).*

- **Le coût** : 0,14 $ l'image en 1K au prix plein, 0,07 $ en lot (`coutDUneImage`, `gemini.ts`). Le détourage sur magenta ne se paie pas une seconde fois.
  - trois figures : environ **0,42 $**, ou **0,85 $** en comptant un essai raté sur deux ;
  - une option de décor en 2K : environ 0,14 à 0,25 $.
- **Avant de repeindre** : recopier `retours/2026-12-06/l-invasion/peintures/carte/` dans `export/decors/originaux/` (la règle de l'Invasion).
- **Deux risques connus** :
  - la figure n'a pas de bouche, et le modèle en inventera une : il faut la nommer (« toothless »), ou s'en passer et faire rire par le corps ;
  - « cute » ferait dériver vers le Transfuge, qui doit rester secret : on ne l'écrit jamais.

---

## 2. La banque de répliques

Elles ont toutes 60 caractères au plus (deux lignes de téléphone). Les étiquettes disent où chacune peut servir ailleurs que dans l'animation. **Une à la fois, et rarement** (« pas trop de texte ») : une bulle par fin d'assaut au plus, jamais dans la chronique, qui reste factuelle.

**Ce qu'ils volent**

| # | Réplique | car. | Sert aussi |
|---|---|---|---|
| 1 | **Mouahaha ! Nous allons voler tout votre savoir !** | 48 | La réplique mère. La bannière de l'accueil, au jour 1. |
| 2 | **Votre table de 7 ? Confisquée. Et celle de 8 aussi.** | 51 | |
| 3 | **La recette de la pâte à crêpes ? À nous ! Mouahaha !** | 52 | |
| 4 | **Marignan, c'était en… euh… Peu importe, c'est à nous !** | 54 | |
| 5 | **La capitale de l'Australie ? Volée. Et non, pas Sydney.** | 56 | Le bastion d'Australie. |
| 6 | **Les chants de Noël ? Il ne vous reste que « la la la ».** | 55 | La saison de Noël. |
| 7 | **Le nom des rennes du père Noël ? Envolé. Mouahaha !** | 51 | La saison de Noël, les pays nordiques. |
| 8 | **Où tu as mis tes clés ? Ça aussi, on l'a pris.** | 46 | |
| 9 | **Le mode d'emploi de la télécommande ? Volé. Bon courage.** | 57 | |

**Leurs vantardises et leurs ratés**

| # | Réplique | car. | Sert aussi |
|---|---|---|---|
| 10 | **Tremblez ! Nous sommes les génies de la galaxie. Je crois.** | 58 | |
| 11 | **Mouahaha ! Mouaha… C'était quoi, la suite, déjà ?** | 49 | |
| 12 | **Moi, le Grand… le Grand… Quelqu'un se souvient de mon nom ?** | 59 | Le Colosse d'un bastion. Le Chef n'a pas de nom, et c'est le gag. |
| 13 | **Rendez-nous notre savoir ! … Non, attendez. C'est l'inverse.** | 60 | |
| 14 | **On a volé la carte de la Terre ! … Euh, on est où, là ?** | 55 | La carte, un territoire dans le brouillard. |

**Ailleurs dans le jeu**

| # | Réplique | car. | Où |
|---|---|---|---|
| 15 | **AÏE ! Comment tu savais ça ?!** | 29 | Un assaut réussi. |
| 16 | **Repli ! Ils savent des choses ! Plein de choses !** | 49 | Un assaut réussi avec 9 ou 10 bonnes. |
| 17 | **Mouahaha ! C'était 56… Zut, je l'ai dit !** | 41 | Le gag de C, ou une bonne réponse révélée. |
| 18 | **Ce pays se souvient de tout. C'est insupportable !** | 50 | **Un territoire libéré** (la fin de l'assaut qui libère). |
| 19 | **Pendant que tu dormais, on est revenus. Un tout petit peu.** | 58 | **La riposte de la nuit**, sur la fiche du front qui a regagné. |
| 20 | **Mouahaha ! Presque ! Retente ta chance… si tu t'en souviens.** | 60 | **Un assaut raté** (moins de 7 bonnes). Jamais moqueur sur le joueur : il se moque de lui-même. |
| 21 | **Il en faudra trois comme toi. Au moins.** | 39 | **Le Colosse d'un bastion** : la règle de l'escouade dite en réplique. |
| 22 | **Personne n'entre dans le vaisseau ! … Qui a laissé ouvert ?** | 60 | **L'ouverture du vaisseau-mère**, à vingt territoires. |

Pour la saison suivante, la bulle des « vols » de Noël (6, 7, B5) se change par saison. Le reste ne vieillit pas.

---

## 3. Où elle se joue, et comment elle devient une vidéo

### Dans l'application

```
Accueil : « L'Invasion a commencé » (le bandeau)  ─┐
Épingle de l'Invasion ─────────────────────────────┤
                                                   ▼
          /invasion, première visite de la saison (vue.tutorielVu = false)
                                                   │
            ┌──────────────────────────────────────┘
            ▼
   L'ARRIVÉE (plein écran, dans le même voile que le tutoriel)
            │  « Passer », ou le bouton de la chute
            ▼
   Le TUTORIEL, ouvert à son image 2 (« Choisis un pays au front »)
            │  « À l'assaut ! » ou « Passer »  →  POST …/invasion/tutoriel (déjà existant)
            ▼
   La carte
```

- **Elle se joue avant le tutoriel, dans son voile** (`.inv-tuto-voile` : plein, modal, qui retire le décor du thème).
  - On ne crée **aucune table** : elle fait partie du tutoriel, que le serveur retient déjà par saison (`invasion_tutoriels`). Vue ou passée, elle ne revient plus, sur aucun appareil, et elle revient à la saison suivante, comme lui.
  - « Passer » pendant l'arrivée mène au tutoriel, pas à la carte : passer l'histoire ne doit pas faire passer les règles.
- **Elle remplace l'image 1 du tutoriel**, qui disait la même chose (« Les Amnésiens ont envahi la Terre »).
  - L'image 1 devient **l'affiche de l'arrivée** : sa dernière image forte (B7 : le vaisseau gorgé d'or, la jauge à 97 %, le Chef), avec le même titre et la même phrase, et un bouton **▶ « Revoir l'arrivée »** dans son cadre.
  - À la première visite, le tutoriel s'ouvre directement à l'image 2. Les points du bas en montrent six, le premier déjà fait : « 2 sur 6 » est honnête.
- **Pour la rejouer**, « Revoir le tuto » (en tête de la carte, déjà là) ouvre le tutoriel à l'image 1, avec son ▶. **Aucun bouton de plus sur la carte** : sa tête est déjà pleine, et le coin haut droit est à la niche.
- **Le bandeau de l'accueil, en option** : une bulle « Mouahaha ! » à côté de son Amnésien, posée en `position: absolute` dans la scène du bandeau, sans hauteur ajoutée. `rendu-invasion.ts` mesure l'accueil en 360 × 640 et sort en erreur s'il défile : à refaire passer.
- **Le chargement se fait à la demande**, comme le Sphinx : `import()` de son code et de sa feuille au moment de jouer, rien dans l'accueil. Les images sont celles que la carte a déjà chargées.

### La vidéo à partager, faite des mêmes scènes

**Le principe.** L'animation de l'application est **une seule ligne de temps CSS**.
- Tous ses éléments sont posés dès le départ, chacun avec l'`animation-delay` du début de son plan. Aucune minuterie JavaScript ne fait avancer l'histoire. Seule la branche de C attend un geste.
- Une ligne de temps CSS se met en pause et se règle à la milliseconde : `document.getAnimations().forEach(a => { a.pause(); a.currentTime = t })`.
- Le geste « plan suivant » de l'application utilise ce même mécanisme : il avance chaque animation au début du plan d'après.

**Le tournage**, un script frère de `video-promo.ts`, par exemple `server/scripts/video-invasion.ts` :
1. Un serveur jetable (`banc.ts`), le client construit, un profil figurant et une saison partie à l'instant, comme le fait déjà `rendu-invasion.ts`.
2. On ouvre `/invasion` en **360 × 640 à densité 3, soit 1080 × 1920** : l'arrivée s'ouvre d'elle-même.
3. On met tout en pause. Pour chaque image (30 par seconde), on règle `currentTime`, on photographie, et on pousse vers ffmpeg avec l'encodeur de `video/montage.ts`. C'est la même règle que le montage : « la même seconde donne toujours la même image ».
4. Pour C, Playwright touche 56 à 11,6 s.

**Les formats.**
- **9:16 d'abord** : c'est le format d'un message à la famille, et le cadre même du téléphone.
- **16:9 en option** pour une télé : les images verticales posées au centre sur le monde de nuit flouté, comme le montage pose son téléphone.

**Le son.** Les sons WebAudio ne se photographient pas. La même liste d'indices (l'instant de chaque son) se rend hors ligne par `OfflineAudioContext` dans un WAV, qui passe sous la vidéo comme `--musique`. Une musique faite pour l'occasion peut s'y ajouter.

**La carte de fin, vidéo seulement (+3 s), sans rien du butin** :

> **L'Invasion a commencé**
> Du 19 décembre au 3 janvier, tous ensemble contre les Amnésiens.
> Connecte-toi à FiestApp : la Terre a besoin de toi.

« Connecte-toi » parce que l'Invasion n'est ouverte qu'aux profils. Quelqu'un de la famille qui joue sans compte ne la verrait pas : autant le lui dire.

**Le poids.** Environ 3 à 6 Mo en 1080 × 1920 sur 25 s (H.264, CRF 23), et environ 1,5 à 3 Mo en 720 × 1280 pour une messagerie.

**La surprise est préservée.**
- La vidéo se tourne en avance, sur le banc, sans toucher la production ni la préproduction.
- Le propriétaire l'envoie lui-même à la première minute du 19.
- Si l'on veut un bouton « Partager l'arrivée », il va dans la feuille de la saison (`LaSaison`), visible seulement dans ses jours. Il ferait `navigator.share({ files })` du fichier en 720p, téléchargé seulement au toucher, comme l'affiche de l'année (`AnneeApp.tsx`, `canShare`). Ce n'est pas nécessaire pour le 19.

---

## 4. La recommandation

### La direction : B, « Le Grand Casse »

1. **C'est celle qui se lit sans lire.** Chaque coupe est une image : une boule d'or, ce qu'il y a dedans, un Amnésien qui file. Les bulles doublent l'image au lieu de la porter, et on comprend tout le téléphone en silencieux. C'est la consigne du propriétaire (« très visuel », « les gens ne lisent pas »).
2. **Elle tient sans rien peindre.** Une seule figure, chargée une fois, joue sept rôles par le miroir, l'échelle et l'inclinaison. A perd son gag sans le visage du Chef ; C exige un gros plan net.
3. **Elle apprend le jeu sans le dire** : la jauge d'emprise qui monte (on la verra descendre), la France qui reste libre (la base), « quelqu'un sait encore » (on les bat en sachant). Sa chute pose le joueur au centre, puis s'enchaîne **sans couture** sur l'image 2 du tutoriel, qui est la France allumée.
4. **C'est la meilleure vidéo à partager** : un rythme de bande-annonce, et une chute qui s'adresse à qui la regarde, « c'est toi ».
5. **On y reprend le meilleur des autres directions** : le gag « Zut, je l'ai dit ! » de C et le « Marignan, c'était en… en… » de A vont à la banque (17 et 4), pour les fins d'assaut.

### La version minimale, livrable avant le 19 décembre, sans rien peindre

- **Les images** : le monde de nuit (déjà chargé), le vaisseau, l'Amnésien (une figure, sept rôles) et le Colosse en médaillon (B7). On garde l'Amnésien à 160 px CSS au plus partout, et le surpris de B8 se fait par le miroir, un sursaut et le ❗.
- **Le code** :
  - un composant `client/src/views/ArriveeDesAmnesiens.tsx`, qui exporte son tableau des plans (`PLANS` : le début, la durée, la bulle, qui parle) pour que l'épreuve de lecture le relise ;
  - un bloc de règles `.inv-arrivee` dans `styles.css` ;
  - le branchement dans `Invasion.tsx` (l'arrivée, puis le tutoriel à l'image 2) ;
  - l'image 1 du tutoriel avec son ▶.
- **Les épreuves** : la règle de lecture sur `PLANS`, et `emojis.test.ts`, qui relit déjà le client.
- **Le rendu** : `rendu-invasion.ts` gagne une photo par plan en 360 × 640, 390 × 844 et 412 × 915, plus la version « moins de mouvement » (skill `regarder-le-rendu`).
- **Le calendrier** (aujourd'hui, le 12 décembre) :
  - les 13 et 14 : le composant, les plans, la version en vignettes, les photos ;
  - le 15 : le propriétaire la regarde en préproduction (« Commencer maintenant » au QG) et annote ce document ;
  - le 16 : les retouches, puis le script de tournage et la vidéo 9:16 ;
  - les 17 et 18 : les peintures si elles sont validées, puis le gel ;
  - le 19 : l'ouverture, et la vidéo envoyée à la famille.
- **Le poids sur un téléphone** : environ 5 Ko de code et de feuille (compressés), plus 38 Ko si le Colosse n'est pas déjà chargé. Rien d'autre.

### Ce qu'ajoutent deux ou trois peintures (environ 0,45 $, 0,85 $ avec les essais)

| Peinture | Ce qu'elle change dans l'animation | Ce qu'elle rapporte ensuite |
|---|---|---|
| **Le chapardeur** (l'Amnésien de profil, la boule sous le bras) | B3 à B6 deviennent un vrai casse : un voleur qui *file*, au lieu d'une figure de face qui glisse de côté. C'est le plus gros gain de lisibilité. | Il peut porter la riposte de la nuit (réplique 19). |
| **Le surpris** (la tête tournée vers nous, les yeux ronds) | B8, le pivot de la chute : on *voit* qu'ils découvrent quelqu'un, ce que le miroir et le ❗ ne font que suggérer. En 640. | L'ennemi en petit pendant l'assaut, à chaque bonne réponse. |
| **Le Chef hilare** (le Colosse, la tête renversée, les poings levés) | B7 : le « Mouahaha » se voit enfin. Le Colosse aux bras croisés n'a qu'une humeur. | Un assaut raté sur un bastion (réplique 20). |

Si l'on n'en peint qu'une, c'est **le chapardeur** : il sert quatre plans sur neuf.

---

## 5. Les questions pour le propriétaire

1. **La direction** : B, comme recommandé, ou A ou C ?
2. **« Chez toi »** (B6) : l'étiquette te va-t-elle, alors que la France reste libre jusqu'à la fin ? L'autre choix serait **« Partout »**.
3. **Le prénom** dans la chute de l'application (« Ce quelqu'un, c'est toi, Léa. ») : oui ou non ?
4. **L'image 1 du tutoriel** remplacée par l'affiche de l'arrivée et son ▶ : d'accord ?
5. **Le son** : coupé par défaut avec un 🔈, comme le Sphinx, ou allumé ?
6. **La bulle « Mouahaha ! »** sur le bandeau de l'accueil : oui, à condition que l'accueil tienne toujours en 360 × 640 ?
7. **Le Chef** n'a pas de nom, et c'est un gag (réplique 12) : le garder ainsi ?
