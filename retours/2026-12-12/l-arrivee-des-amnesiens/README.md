# L'arrivée des Amnésiens : l'animation qui les présente

Le 12 décembre 2026, une semaine avant la saison 1 (du 19 décembre au 3 janvier).

## Ce que le propriétaire a demandé

- « créer une animation pour les extraterrestres, d'avoir un peu les amnésiens
  qui viennent et qui disent "Mouahaha, nous allons voler tout votre savoir"
  un peu sur le ton humoristique. Et j'aimerais que l'on crée ensemble une
  petite animation / vidéo qui les introduit. »
- Le format : « Les deux » — une animation dans l'application, et la même en
  vidéo à partager.
- Sur les trois scénarios (`scenarios.md`) : « La A je trouve ça quand même
  vachement bien ! et rigolo ! Peut-être pas Marignan. Mais le gag peut être
  sympa. À voir, on peut peut-être avoir un recoupement A et B. »
- « Pas de souci pour faire de la peinture, mais est-ce que l'on pourrait pas
  faire de l'animation carrément ? pas forcément en ayant à peindre le tout. »
  — et, sur les peintures en plus : « Avec peintures si ça amène un vrai plus. »
- « Son coupé par défaut. »
- « J'aimerais bien que l'appli soit aspirée par un vortex à la fin dans
  l'icône que l'on a mise pour la campagne. » — l'épingle de l'Invasion sur
  l'accueil, à droite de « Seul » (confirmé : « L'icône du vortex c'est bien
  l'épingle de l'invasion oui. J'aimerais que ça fasse un peu comme si même
  l'application du savoir se faisait absorber. »).
- Après la première maquette : « Pour la fin, j'aimerais que le serviteur
  fasse une référence à Astérix et Obélix. "Un village peuplé d'irréductibles
  Gaulois résiste encore et toujours à l'envahisseur" » ; et « Elle se lance
  au déclenchement de la saison, passable. »

## Ce qui en est sorti

- `scenarios.md` — le document de travail d'un agent scénariste : trois
  directions plan par plan (A « L'Ultimatum », B « Le Grand Casse », C
  « L'Interro surprise »), une banque de vingt-deux répliques, où l'animation
  se joue, comment elle devient une vidéo.
- **La trame retenue pour la première maquette : A + B.** Le signal pirate
  brouille l'accueil ; le chef rit, menace, et **oublie le mot de sa propre
  menace** (« Nous allons voler tout votre… votre… euh… » — « Savoir, chef. » —
  « Voilà ! Tout votre SAVOIR ! ») : le gag de A, sans Marignan, sur la
  phrase même du propriétaire et sur le nom de l'ennemi ; puis le casse de B
  en quatre coupes, la jauge « Emprise des Amnésiens » qui monte (Pythagore,
  la pâte à crêpes, les rennes du père Noël, où tu as mis tes clés) ; « Chef…
  quelqu'un sait encore ! » — « QUOI ?! » — « Ce quelqu'un, c'est toi. » ;
  puis l'accueil s'engouffre en spirale dans l'épingle, et la carte s'ouvre.
- **De l'animation sans tout peindre** : huit poses clés peintes d'après les
  deux figures existantes (le chef : rire, menace, oubli, stupeur ; son
  second : qui souffle, chapardeur, surpris, qui rit — 1,27 $,
  `retours/2026-12-06/l-invasion/peintures/arrivee/`), que la page enchaîne ;
  les rebonds, les tremblements et les glissés sont du code. La clé Google du
  dépôt ne donne accès à aucun modèle vidéo (relevé le 12 décembre 2026 :
  des modèles d'image, de voix et de musique seulement).
- **La deuxième maquette (37 s), après ses retours** : trois prises au lieu
  de quatre (la pâte à crêpes retirée, pour la durée) ; le second, pris sur
  le fait, dit le clin d'œil à Astérix en deux bulles (« Chef… un village
  peuplé d'irréductibles Gaulois… » / « …résiste encore et toujours à
  l'envahisseur ! ») — une phrase, dite par le personnage, rien d'autre
  d'Astérix : ni nom, ni image — ; « QUOI ?! » ; le chef, le doigt vers nous :
  « Alors aspirez leur appli du savoir ! » ; l'accueil tremble puis
  s'engouffre **morceau par morceau** dans l'épingle (sa tête, ses bandeaux,
  chaque bouton, son menu, les plus proches d'abord) ; la carte s'ouvre
  depuis l'épingle, et « L'irréductible, c'est toi. », son avatar dans un
  halo d'or, « Défendre la Terre ».
- `maquette/` — la maquette animée (sa deuxième version), sans son : une page seule
  (`index.html`, `arrivee.js`) dont **une fonction du temps pose tout**
  (`poser(t)`), comme le montage de la vidéo de promotion — la même seconde
  donne la même image —, et `filmer.cjs`, qui la photographie trente fois par
  seconde vers ffmpeg. Elle lit, à côté d'elle, une capture de l'accueil
  (`accueil.png`), une de la carte (`carte.png`), les poses livrées (`*.webp`,
  copiées de `client/public/decors/` sans leur empreinte), le monde de nuit
  (`monde.webp`), le vaisseau et les deux polices de l'application — non
  gardés ici : `rendu-invasion.ts` refait les captures.

## Ce qui reste à décider avec lui

- La trame, à la vue de la deuxième maquette : le rythme (37 s), les
  répliques, le prénom dans la chute.
- Décidé : elle se joue sur l'accueil, à la première ouverture pendant la
  saison, passable d'un toucher.
- Le son, coupé par défaut : des voix de synthèse et une musique pour la
  vidéo à partager — elle est tournée sans son (ci-dessous).

## La vidéo à partager

Le 13 décembre 2026 : `server/scripts/film-de-l-arrivee.ts` filme la vraie
animation de l’accueil, image par image — elle est une fonction du temps,
chaque image se pose à son instant exact —, et `ffmpeg` la monte : 39,5 s,
1080 × 1920, trente images par seconde, un MP4 (H.264) de 13 Mo, sans son,
« Passer » non filmé, la dernière image tenue deux secondes et demie. La
figurante est Léa 🦊. Le fichier n’est pas gardé dans le dépôt : le script
le refait (`export/invasion/l-arrivee-des-amnesiens.mp4`).
