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
  l'icône que l'on a mise pour la campagne. » — lu comme l'épingle de
  l'Invasion sur l'accueil, à droite de « Seul » ; à confirmer.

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
- `maquette/` — la première maquette animée, 34 s, sans son : une page seule
  (`index.html`, `arrivee.js`) dont **une fonction du temps pose tout**
  (`poser(t)`), comme le montage de la vidéo de promotion — la même seconde
  donne la même image —, et `filmer.cjs`, qui la photographie trente fois par
  seconde vers ffmpeg. Elle lit, à côté d'elle, une capture de l'accueil
  (`accueil.png`), une de la carte (`carte.png`), les poses livrées (`*.webp`,
  copiées de `client/public/decors/` sans leur empreinte), le monde de nuit
  (`monde.webp`), le vaisseau et les deux polices de l'application — non
  gardés ici : `rendu-invasion.ts` refait les captures.

## Ce qui reste à décider avec lui

- La trame, à la vue de la maquette : le rythme (34 s, c'est long : trois
  prises au lieu de quatre ? sans le « QUOI ?! » ?), les répliques, le
  prénom dans la chute.
- Où elle se joue : sur l'accueil, à la première ouverture pendant la saison
  (le vortex le suppose), passable d'un toucher — ou seulement au toucher de
  l'annonce.
- Le son, coupé par défaut : des voix de synthèse et une musique pour la
  vidéo à partager.
