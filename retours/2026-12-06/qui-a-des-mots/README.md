# À qui demander ses mots : la maquette

Le 6 décembre 2026. Le souhait du propriétaire : « Pour les énigmes du sphinx
pour dévoiler les divins, je trouve que dans la collection, on voit les noms
des personnes qui ont des mots mais quand y'en a trop c'est pas du tout
pratique, ça serait pas possible de faire plutôt une fenêtre qui s'ouvre pour
voir les personnes et aussi en profiter pour ajouter un moyen de voir les
personnes qui ont des mots que l'on a pas ? Fait moi une maquette stp ».
**Rien n'est codé** : la maquette attend son verdict.

- `maquette.html` : à ouvrir dans un navigateur, à toucher. Le premier
  téléphone montre la proposition, le second la fiche d'aujourd'hui. On y
  choisit le cas (23 habitués, trois seulement, tu as déjà tous leurs mots)
  et l'entrée (A ou B). `?ouvert`, `&onglet=tous`, `&cas=tout`, `&entree=B`
  l'ouvrent dans un état donné.
- `au-telephone.jpg` : aujourd'hui, la ligne, puis la fenêtre sur ses deux
  onglets, en 360 × 640.

La phrase est la phrase inventée de la maquette du Sphinx
(`retours/2026-11-24/le-sphinx/`), sous le même Divin : rien de vrai ne s'y
lit.

## Aujourd'hui

Sous la phrase du Divin du moment, dans l'album, `QuiADesMotsDeLaPhrase`
(`client/src/components/PhraseDuDivin.tsx`) pose un nom par pastille de
44 px, avec combien de mots il a, ses amis d'abord. Il en montre huit
(`QUI_A_DES_MOTS_MONTRES`), puis « et 15 autres ». Avec 23 habitués, la liste
prend 188 px en 360 × 640 sur quatre rangées, le mot du Sphinx passe sous le
menu, et quinze joueurs ne sont jamais nommés : on ne peut pas les ouvrir.
Rien ne dit non plus lesquels ont des mots qu'on n'a pas.

## Ce qu'elle propose

- **Dans la fiche, une seule ligne** (60 px, quel que soit le nombre) : trois
  visages, ses amis d'abord, puis « 23 habitués ont des mots » et, en or,
  « 12 en ont que tu n'as pas » (« Tu as déjà tous leurs mots » sinon).
- **Touchée, une feuille monte du bas** : la `Feuille` de l'application,
  « Fermer » en haut, à hauteur fixe (son contenu change sous le doigt). Elle
  montre **tout le monde**.
- **Deux onglets** : « Pour toi », ceux qui ont au moins un mot que tu n'as ni
  trouvé ni inscrit, ouvert d'office s'il y en a, et « Tous ». Chaque ligne
  montre l'avatar porté, le prénom tel qu'on le lit (« Camille (2) »), combien
  de mots il a trouvés et, en or, combien sont neufs pour toi
  (« 2 pour toi » ; dans « Tous », « déjà à toi » sinon).
- **Ses amis en tête**, puis ceux qui ont le plus de mots pour toi. Un prénom
  se cherche dès dix noms, sans focus d'office.
- **Un nom touché ouvre sa carte**, comme aujourd'hui.
- L'entrée B met la ligne dans le mot du Sphinx, en bouton : un bloc de moins,
  mais elle se lit après lui et passe sous le menu en 360 × 640.

## Ce que « pour toi » dit, et ce qu'il tait

Un nombre par personne, **jamais lesquels** (invariant 21). Aucune place de la
phrase ne part, aucun mot, et rien que la forme ne dise déjà. Tout ce qu'on
peut en déduire, c'est combien de ses mots on a déjà : Hugo a cinq mots, trois
sont neufs pour toi, donc tu as deux des siens. Un mot inscrit compte comme
le sien : l'ami qui l'a dit ne le propose plus.

## Ce qu'il faudrait au serveur, si elle est retenue

- Le Sphinx garde en mémoire les places de chaque trouveur, pas seulement leur
  compte (`trouveurs`, `motsDuSphinx`), et compte les mots neufs pour chacun :
  ses places, moins les mots du profil et ses appris (`quiADesMotsPour`).
- `QuiADesMots` gagne ce compte et l'apparence de l'avatar porté
  (`ApparenceDeLAvatar` : la convention « un seul avatar »).
- L'album ne reçoit plus que l'aperçu (trois visages, deux nombres). La liste
  entière arrive quand la fenêtre s'ouvre, par sa propre route derrière la
  porte du Sphinx : sinon la page grossirait avec le nombre d'habitués.
  `QUI_A_DES_MOTS_MONTRES` s'en va.
- Rien ne change sur le reste : jamais lui-même, jamais un masqué ni un
  suspendu, les homonymes marqués sur la liste entière (`nomsAffiches`).
- La même ligne sous une phrase dévoilée qu'il finit avec le Sphinx.

## À trancher

1. L'entrée : **A** (une ligne sous le compte, recommandée) ou B (dans le mot
   du Sphinx) ?
2. « Pour toi » ouvert d'office quand il y a quelqu'un ? (Recommandé : oui.)
3. Dans « Tous », ceux qui n'ont rien de neuf pour lui restent-ils, avec
   « déjà à toi » ?
4. La recherche dès dix noms, ou jamais ?

## Le verdict, et codé le 6 décembre

« Je valide tes recommandations. Go » : l'entrée A, « Pour toi » ouvert d'office,
« Tous » qui garde ceux qui n'ont rien de neuf (« déjà à toi »), un prénom à
chercher dès dix noms. Codé le même jour (la décision « À qui demander : une
ligne, une fenêtre, et ce qui te manque », `docs/architecture/decisions.md`).

Un écart avec la maquette, vu au rendu : dans la fiche de l'album, plus
étroite que le téléphone de la maquette, « 21 habitués ont des mots » et
« 7 en ont que tu n'as pas » passaient sur deux lignes — la ligne faisait
96 px en 360 × 640 au lieu de 60. Elle dit maintenant « 21 ont des mots » et
« 7 en ont pour toi », les mots des onglets de la feuille, une ligne de texte
chacun ; le lecteur d'écran entend la phrase entière. Le rendu :
`server/scripts/rendu-sphinx.ts`, les cas `inscrire` et `nombreux` (vingt
habitués de plus, deux amis).
