# La Frise : sa première manche se jouait tout ou rien — le 2 janvier 2027

Un joueur, rapporté par le propriétaire : pourquoi, à la Frise, un élément juste
n'est-il pas une étoile, deux éléments deux, trois éléments trois ? Et quelle est
la différence entre une et deux étoiles ? Puis le propriétaire : « est-ce que ça
serait pas mieux de faire comme elle dit ? Le taux de réussite est assez bas ».

## Ce que la règle disait

Sans faute ★★★, une erreur ★★, au-delà zéro : **une étoile n'existait pas**
(`ERREURS_DE_LA_FRISE`, depuis le calibrage du 25 octobre 2026). Et à la première
manche, trois événements sans aucun repère daté, une seule erreur ne se peut pas :
deux voisins échangés se contredisent, faux tous deux. Elle valait donc trois
étoiles ou zéro, même avec un événement « À sa place » à l'écran.

## Ce que la production disait

En lecture seule, des totaux sans un nom
(`reproductions/la-frise-en-production.mts`), depuis l'ouverture du Cabinet :
245 manches, 14 joueurs.

| Manche | Zéro étoile |
|---|---|
| La première | **60 %** (51 sur 85) |
| La deuxième | 28 % (23 sur 81) |
| La troisième | 30 % (24 sur 79) |

Les 85 premières manches, rejouées de l'ordre posé : 34 sans faute, **43 à deux
erreurs — un seul événement à sa place, ou deux bien rangés et le troisième laissé
de côté —**, 7 à plus de deux, 1 où rien n'était posé.

Les dix jeux, aux traversées finies :

| Jeu | Manches | Zéro ★ | ★ | ★★ | ★★★ |
|---|---|---|---|---|---|
| **Frise** | 239 | **40 %** | 0 % | 27 % | 33 % |
| Pari | 848 | 40 % | 14 % | 38 % | 9 % |
| Quiz | 842 | 35 % | 26 % | 24 % | 15 % |
| Détail | 1012 | 33 % | 14 % | 25 % | 29 % |
| Filet | 786 | 29 % | 25 % | 28 % | 19 % |
| Mot mystère | 985 | 27 % | 8 % | 16 % | 48 % |
| Indices | 894 | 26 % | 23 % | 33 % | 18 % |
| Épingle | 822 | 26 % | 31 % | 28 % | 15 % |
| Éclair | 939 | 24 % | 29 % | 28 % | 18 % |
| Réplique | 1053 | 11 % | 11 % | 24 % | 54 % |

Le Pari et le Filet y mêlent leurs manches d'avant et d'après leurs retouches de
novembre.

- **La Frise n'est pas trop dure, elle est tout ou rien** : 60 % de ses manches
  valent deux ou trois étoiles, le troisième jeu le mieux réussi.
- **Elle est la moins choisie** : 12 fois sur cent quand la carte la propose
  (38 sur 306), 23 pour le Filet, l'avant-dernier.
- Elle a coûté 63 cœurs en 277 traversées finies.

## Ce qui change

À la première manche, deux erreurs gardent une étoile
(`ERREURS_DE_LA_PREMIERE_VAGUE`) ; rien ne bouge aux deux autres. Les mêmes
manches, à cette règle : **40 → 22 %** de zéros en tout, **60 → 9 %** à la
première. Une trentaine de cœurs de moins sur les 63, un toutes les dix
traversées.

« Un élément juste, une étoile » à la lettre aurait rendu les manches 2 et 3 plus
dures : deux événements à poser, deux étoiles au plus. Et le barème d'avant le 25
octobre — deux erreurs à ★ partout — payait ces manches-là même quand rien n'était
à sa place.

**Le prix** : la première manche ne coûte presque plus de cœur. Rangée au hasard,
elle le garde cinq fois sur six, une seule avant. Au calibrage, la traversée n'en
bouge pas (`docs/reference/baremes.md`, « Le calibrage du Cabinet »).

## Ce qui reste à voir

- Le joueur modèle du calibrage range bien mieux que les vrais : 21 à 27 % de
  zéros à sa première manche, 60 en production. À recaler (`MODELE.friseSait`,
  `MODELE.friseFlouAns`) avant de lui demander autre chose sur la Frise.
- Rien ne dit que la Frise sera plus choisie : son rejet peut tenir à l'écran, aux
  thèmes, à sa durée. Le script `choix` du 8 novembre
  (`../2026-11-08/reproductions/le-cabinet-en-production.ts`) le redira.
