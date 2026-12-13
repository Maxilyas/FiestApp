# L'arrivée des Amnésiens, dans l'application

La maquette validée le 12 décembre 2026 (« Maquette parfaite ! », `../maquette/`),
portée dans l'application : `client/src/components/ArriveeDesAmnesiens.tsx`, sa
trame en fonction pure du temps (`arrivee-des-amnesiens.ts` — la table des
temps, les bulles et les prises de la maquette, ligne pour ligne), sa feuille
(`arrivee.css`). Les photos sortent de `server/scripts/rendu-invasion.ts`
(`SEULEMENT=arrivee` pour elle seule), qui fige chaque instant par la même
fonction du temps.

## Les photos

- `maquette-et-application-1.jpg` à `-3.jpg` — quinze instants, la maquette
  en haut, l'application en dessous, en 360 × 640 : le brouillage (1,2 s), la
  transmission (3 ; 8,5 ; 10,5 ; 12,5), le casse (15 ; 19), le clin d'œil à
  Astérix (24,5), « QUOI ?! » (26,8), l'ordre du chef (29), le vortex (31 ;
  32 ; 33), la carte qui s'ouvre (34), la chute (36,9).
- `en-412x915.jpg` — six instants sur un grand téléphone.
- `moins-de-mouvement-360x640.jpg`, `moins-de-mouvement-412x915.jpg` — la
  version fixe.
- `accueil-apres-passer.jpg` — l'accueil après « Passer » : rendu tel qu'avant.
- `revue-depuis-la-carte.jpg` — la tête de la carte et son rond (la fusée, à
  côté de « Revoir le tuto »), puis l'arrivée rejouée de là : le vortex et la
  chute.

## Ce qui est pareil

Les temps (37 s), les répliques mot pour mot, la référence à Astérix dite par
le second en deux bulles, les poses peintes, les rebonds, les tremblements,
les coupes du casse et la jauge, la spirale et l'épingle qui avale, la carte
qui s'ouvre en cercle depuis l'épingle, la chute et son bouton. Sans un son.
`vortex-des-amnesiens.test.ts` relit la table des temps et les répliques
contre `../maquette/arrivee.js` et `index.html`.

## Ce qui diffère de la maquette, et pourquoi

- **C'est le vrai accueil qui est brouillé, puis aspiré** — pas une capture
  découpée en quatorze bandes et en treize morceaux. Ses blocs se lisent dans
  la page : sa tête, l'annonce, « À la une », les missions, le titre de
  chaque section, chaque ligne des cartes, le menu ; une ligne qui part
  emporte son morceau de la carte (le fond de la carte passe sur elle). Chez
  Léa, treize blocs, comme les treize morceaux de la maquette — l'annonce de
  l'Invasion y tient la place d'« À la une » ; un accueil qui en a plus (une
  soirée en cours, « Installer l'application ») resserre leur écart pour que
  tout soit avalé avant que la carte ne s'ouvre (0,15 s jusqu'à treize, un
  peu moins au-delà). Ce que l'accueil montre après coup — « À la une », ses
  missions, venus à la demande — se relit au début du vortex et part avec le
  reste. L'épingle qui avale est la même pièce que celle de l'accueil, posée
  sur elle.
- **« Passer » se touche sur 44 px** (36 sur la maquette), et **revient avec
  le bouton de la fin** : la maquette le taisait du vortex jusqu'au bout, et
  qui ne voulait pas défendre la Terre tout de suite n'avait plus que la
  touche Échap pour sortir. Il se tait toujours le temps du vortex.
- **La carte qui s'ouvre est le monde peint de l'Invasion, cadré sur la
  France, sa lumière dessus** — la maquette montrait une capture de la page
  de l'Invasion, ses repères et son tableau de bord. La rendre pour de vrai
  ferait télécharger toute la page de l'Invasion avec l'animation. Le voile
  de la chute en est plus léger (0,7 au centre au lieu de 0,88) : la capture
  était claire, le monde peint est une nuit, et la France doit encore luire
  derrière « L'irréductible, c'est toi. ».
- **Son avatar est celui qu'il porte** — son emoji, son légendaire, sa
  finition, son Éclat (`Avatar`) —, pas le 🦊 de la maquette.
- **Sur un téléphone plus haut que 640**, le repère de la maquette grandit à
  l'échelle de l'écran et se pose en bas : les figures ont les pieds au sol,
  le haut prend le fond de la scène ; la jauge, le lieu et « Passer » restent
  en haut, à leur taille. Sur un grand écran, une colonne de la largeur d'un
  téléphone, centrée.
- **Sous « moins de mouvement »**, une seule image, que la maquette n'avait
  pas : le chef, trois répliques mot pour mot (« Nous allons voler tout
  votre… », « Savoir, chef. », « Voilà ! Tout votre SAVOIR ! » — la menace
  et le gag), la riposte — son avatar, « L'irréductible, c'est toi. » — et
  le bouton. Rien de l'accueil n'y bouge.
- **Rejouée depuis la page de l'Invasion**, il n'y a pas d'accueil : ce sont
  la tête et le tableau de bord de la carte qui s'engouffrent, vers la place
  de l'épingle de la maquette, et « Défendre la Terre » rend la carte.
