# Les gardiens : l'essai

Le 6 décembre 2026. **Rien de ceci n'est dans l'application** : deux règles, six
salles et une maquette à jouer, à valider par le propriétaire avant la moindre
ligne de code du puits.

## D'où il vient

La phase 6 du plan (`retours/2026-12-05/le-puits-revu/phase-6.md`) proposait des
variantes de règle pour les inventions, genre par genre. Le propriétaire a
demandé un avis franc : « Est-ce que les variantes amènent quelque chose de fun
et différent, ou c'est plus difficile sans vraiment un challenge ou une logique
différente ? Je veux vraiment avoir quelque chose qui change, et devoir avoir
plusieurs règles combinées intelligemment. »

La réponse donnée : pas comme proposé. Une variante tirée au hasard par genre
donne surtout « la même énigme, en plus pénible ». Ce qu'il décrit — des règles
qui se combinent **intelligemment** — ne sort pas d'un tirage : ça s'écrit, salle
par salle, dans le Livre, comme une suite qui apprend une règle, puis l'autre,
puis les croise. D'où cet essai sur **un seul genre**, les gardiens, à juger en
jouant avant de l'étendre (« Oui parfait, fais cela »).

Les gardiens ont été choisis parce que leur règle est courte, qu'elle se lit
sur le plateau, et que leurs trois énigmes écrites ne diffèrent que par la
taille de la salle et le nombre de rondes.

## La règle d'aujourd'hui

Un tour : tu fais un pas (ou tu attends), puis chaque gardien fait un pas de sa
ronde, toujours la même. Tu es pris si un gardien est sur ta case, s'il regarde
ta case — **il voit la case où il va** —, ou si vous échangez vos places.
Atteindre l'escalier gagne avant tout le reste. Pris, on repart de l'entrée.

## Les deux règles à l'essai

**La clé.** Une case porte une clé, et l'escalier est scellé. Passer sur la
case de la clé la prend ; tant qu'on ne l'a pas, monter sur l'escalier est
refusé en mots (« L'escalier est scellé : il te faut la clé. »), sans pas
compté ni défaite. Pris, on repart de l'entrée sans la clé.

Ce qu'elle change : la salle n'est plus une traversée mais un aller, un détour
et un retour — on passe la même ronde deux fois, à deux moments de son cycle,
et le chemin le plus droit vers l'escalier ne sert à rien.

**Le veilleur.** Un gardien d'une autre sorte, dessiné avec un œil. Il marche
comme les autres, mais il voit **toute sa rangée devant lui** — chaque case
dans le sens de sa marche — jusqu'à un pilier ou au mur. Derrière lui, il ne
voit rien, et il se retourne au bout de sa ronde.

Ce qu'il change : un gardien ordinaire se contourne ; un veilleur coupe la
salle en deux, et on ne passe sa rangée qu'**à l'abri d'un pilier** ou **dans
son dos**, en le suivant. Les piliers, jusque-là des obstacles, deviennent des
abris.

**Ensemble.** La clé au bout de la rangée d'un veilleur : il faut la prendre
pendant qu'il s'éloigne, s'abriter quand il revient, repasser derrière lui.
Aucune des deux règles ne suffit à elle seule à lire la salle.

Les deux règles se lisent sur le plateau sans une ligne de texte de plus : la
clé et l'escalier barré se voient, et les cases que le veilleur regarde sont
teintées du même rouge que celle d'un gardien — il y en a seulement plusieurs.

## Les six salles

Elles iraient au Livre, à la suite des trois énigmes écrites du genre
(niveaux 1, 2 et 3). Aucune solution ici ni dans la maquette (le secret du
Sphinx) : seulement ce que chacune apprend.

| | La salle | Niveau | Ce qu'elle apprend |
|---|---|---|---|
| 1 | La clé d'Anubis | 2 | La clé, seule : un gardien, et sa ronde entre la clé et l'escalier |
| 2 | La clé sous la ronde | 3 | La clé posée **sur** la ronde d'un gardien : la prendre quand il a le dos tourné |
| 3 | L'œil du veilleur | 3 | Le veilleur, seul, dans un couloir : ce qu'il voit, et ce qu'un pilier cache |
| 4 | Dans son dos | 4 | Un veilleur et un gardien : le plus court chemin n'est pas le plus droit |
| 5 | La clé dans la niche | 4 | Les deux règles ensemble, pour la première fois : une niche abrite la clé — et celui qui s'y tient |
| 6 | La dernière veille | 5 | Tout : un veilleur, deux gardiens, la clé au bout de la rangée du veilleur |

Leurs mesures tiennent dans celles du genre (`SALLES_DES_GARDIENS`) : de cinq
cases sur cinq à sept sur six, la plus grande salle déjà jouée en 360 × 640.

## Comment elles ont été choisies

Pas à la main, et pas au hasard : des dizaines de milliers de salles tirées
pour chaque ligne du tableau, résolues par un solveur, et triées sur ce qui se
mesure d'une bonne salle.

- **La règle neuve doit coûter.** Chaque salle est résolue deux fois, avec et
  sans sa règle (la clé ôtée, le veilleur rendu gardien ordinaire) : n'est
  gardée que celle où la règle allonge vraiment le chemin — de deux pas pour la
  plus douce à quatorze pour la dernière. Une clé posée sur le chemin qu'on
  aurait pris de toute façon est une décoration.
- **Une seule belle façon, ou presque.** Cinq salles sur six n'ont qu'un plus
  court chemin ; la dernière en a trois. Les trois étoiles demandent de l'avoir
  vu.
- **Du rythme.** Des pas en arrière et des pas « dans le dos » d'un gardien
  plutôt que de longues attentes : jamais plus de deux attentes de suite sur le
  plus court chemin.
- **Rien d'inutile.** Chaque salle retenue est élaguée : un pilier qui ne
  change ni son plus court chemin ni ce que la règle y coûte est retiré. Ceux
  qui restent comptent.

Ces critères disent qu'une salle n'est ni triviale ni un piétinement. Ils ne
disent pas qu'elle est **agréable** : ça, seule une partie le dit — d'où la
maquette.

Les scripts de recherche sont restés hors du dépôt : ils calculent les
solutions. Si l'essai est validé, la recherche se refait sur le vrai moule, par
un script de `server/scripts/` qui ne les imprime pas.

## La maquette

`maquette.html`, à côté de ce fichier : une page seule, sans serveur, à ouvrir
au téléphone. La première veille du Livre en rappel, puis les six salles, dans
l'ordre.

Ce qu'elle fait comme le puits : les flèches et « Attendre », le toucher d'une
case voisine, « Annuler », « Du début », le compteur « N pas · M au mieux »
(calculé à l'ouverture, écrit nulle part), les cases regardées en rouge, les
rondes en pointillés, le retour à l'entrée quand on est pris, les étoiles
(trois au plus court sans s'être fait prendre, deux à trois pas près, une
sinon — son barème à elle, pas celui du puits).

Ce qu'elle ne fait pas : ni indice, ni langue au chat, ni gains ; ce qu'on y
réussit ne se retient que dans le navigateur. Ses couleurs approchent la scène
du Sphinx sans être sa feuille de style.

Vérifiée au navigateur en 360 × 640 : les sept salles se gagnent à trois
étoiles par le chemin du solveur, « au mieux » dit ce que le solveur dit, rien
ne déborde, aucune erreur de page.

## Si l'essai est validé : ce que coder demande

Une seule livraison, sans toucher au tirage.

- **La règle** (`shared/puits/moules/gardiens.ts`) : `cle` sur la fiche,
  `veille` sur un gardien, la clé dans l'état ; le regard d'un gardien devient
  une liste de cases ; le refus de l'escalier scellé. Le solveur retient la clé
  en plus de la case et du tour (l'indice passe par lui). Une fiche sans `cle`
  ni `veille` se joue **exactement** comme aujourd'hui : les trois énigmes
  écrites, les inventions et les parties en route ne changent pas, et aucune
  règle neuve n'entre dans la corde (`REGLES_DU_PUITS`).
- **Le plateau** (`plateaux/Gardiens.tsx`, `puits.css`) : la clé, l'escalier
  scellé, le veilleur et sa rangée — et leurs mots pour le lecteur d'écran
  (« le veilleur regarde cette case », « l'escalier, scellé »). La phrase sous
  la croix dit la règle de la salle.
- **Six fiches écrites**, en dur, avec leur récit ; le banc d'essai
  (`puits-moules.ts`, 400 ms), `puits-enigmes.test.ts` (chacune résolue, sa
  solution rejouée, les charges tordues), `puits-ecran.test.ts`, et le rendu en
  360 × 640.
- **La doc** dans le même commit : `docs/produit/le-puits.md`,
  `docs/reference/baremes.md`, une décision, la règle `puits.md`.

À vérifier en codant : ce que voit une page ouverte avant la mise en ligne, qui
ne connaît pas les six fiches (le Livre complet en a ajouté trente-neuf de la
même façon).

## Ce que six énigmes écrites de plus déplacent

Ce sont les règles déjà en place, appliquées à un genre de plus.

- **Elles paient comme le Livre** : une fois, à leur meilleure note
  (expérience, confettis), et un palier à l'atelier la première fois qu'on en
  trouve une.
- **Les inventions des gardiens se referment** à qui avait fini le genre,
  jusqu'aux six nouvelles (le verrou par genre) ; la quatrième corde ne tire
  plus chez eux pendant ce temps. Rien n'est repris : ni étoiles, ni or, ni
  profondeur.
- **Les cordes** : les gardiens tendent désormais une énigme écrite aux niveaux
  4 et 5 — le niveau 5, où cinq genres seulement en avaient une.
- **Le Livre refermé** en demande six de plus à qui ne le tient pas (rangé, il
  reste à qui l'a) ; Œdipe se gagne sur un Livre plus large.
- **Les inventions gardent la règle d'aujourd'hui.** Le Sphinx n'invente ni clé
  ni veilleur : c'est le sens de l'essai — les règles combinées s'écrivent.
  Si, plus tard, il doit en inventer, le tirage prend un numéro de règle neuf,
  jamais une retouche en place.

## Ce qu'il faut dire

1. **Est-ce que ça change vraiment ?** Après les six salles : la clé et le
   veilleur donnent-ils autre chose à chercher, ou la même chose en plus long ?
   C'est la seule question de l'essai.
2. **La pente** : la marche entre la 4 et la 5 (les deux règles ensemble pour
   la première fois), puis la 6 — trop raide, trop douce ?
3. **Le veilleur se comprend-il sans explication** ? Sinon, il lui faut un
   « Montre-moi », comme aux rayons.
4. **Les niveaux** (2, 3, 3, 4, 4, 5) : ils décident des cordes où ces salles
   paraissent et de ce qu'elles font descendre.
5. **On code ?** Et si oui : quel genre ensuite — même méthode, une ou deux
   règles neuves et une suite écrite pour elles —, ou d'abord voir ce que les
   joueurs en disent (les pouces du QG) ?
