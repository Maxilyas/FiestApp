# Un Divin sous la lumière d'une finition : la maquette

Le 1er décembre 2026. Le propriétaire : « Les rayons lumineux du divin de Ben
en prod n'apparaissent plus sur la carte du joueur, c'est normal ? », puis,
une fois la cause trouvée : « Je trouvais les lumières du divin vraiment
jolies, donc je veux bien que l'on reregarde la règle et faire une planche de
l'arbre monde stp avec le cas de ben ».

## Le cas de Ben

Relu en production le même jour, en lecture seule (`PROD_LECTURE_URL`) :
l'Arbre-Monde, descendu le matin sur une partie de campagne ; la finition
Orage épinglée (niveau 38) ; la bordure des maîtres, sertie de ses douze
crans, au motif des feuilles de la Platine ; le fond du dragon.

Depuis le 22 novembre 2026 (`../../2026-11-22/divins-habilles/`), une lumière
épinglée, du 15 au 50, prend la place des rayons d'un Divin et de sa gloire
(`finitionSur`, `Avatar.tsx`). Ben a vu les rayons à la descente de son Divin
(`DivinDescendu`, qui le dessine sans finition), puis plus jamais. Deux choses
aggravent ce que montre sa carte :

- **sous une bordure, Orage perd son anneau électrique** (`anneau`,
  `Lumiere.tsx`) : il ne reste qu'un nuage bleu, quelques crépitements et un
  éclair de temps en temps ;
- **la lumière fait rapetisser l'avatar sur la carte** : 27 cqh au lieu de
  40 (`.carte-illustration .carte-avatar.av-lumiere`), place gardée à une
  lumière qui déborde jusqu'à 2,8 em.

## Les pistes

Rendues avec les vrais composants et la vraie feuille de style
(`planche.ts`) ; « Auto » et A par le vrai `Avatar`, les autres en
recomposant son JSX, leurs règles préfixées `mq-`.

- **A · Aujourd'hui** : la lumière remplace ses rayons et sa gloire.
- **B · Les deux** : sa gloire, puis la lumière entière par-dessus — ce qui
  avait été écarté le 22 novembre (« elle se brouille »), mais c'était alors
  sous les rayons courts du bijou, sans bordure ni gloire.
- **C · Les deux, à sa taille** : B, sans que la lumière le fasse rapetisser
  sur la carte ; ce qui déborde se perd au bord de l'illustration, comme sa
  gloire en « Auto ».
- **D · La gloire teintée** : rien de la lumière derrière lui — sa gloire en
  prend la couleur (un bleu d'orage, le turquoise des abysses ; le Holo pour
  le Prisme et le Disco, un vert-violet pour l'Aurore), et ses petites
  figures volent devant. À sa taille.

## Le choix

Le même jour, devant les planches et le film : « ok applique tes
recommandation » — **C, les deux, à sa taille**. Dans `Avatar.tsx` (la gloire
posée sous une lumière aussi) et `styles.css` (ses rayons et ses étincelles ne
s'effacent plus ; `.carte-illustration .carte-avatar.av-lumiere:not(.av-divin)`)
depuis le commit suivant ; le pourquoi dans `docs/architecture/decisions.md`
(« La lumière d'une finition s'ajoute à celle d'un Divin »). `planche.ts` ne se
rejoue tel quel qu'au commit de la maquette : depuis, A n'est plus
« aujourd'hui ».

## Les fichiers

- `planche-1-ben.jpg` — les cinq cartes de Ben, à la taille du téléphone.
- `planche-2-huit-lumieres.jpg` — toute la planche : le cas de Ben, puis
  l'Arbre-Monde sous les huit lumières, une rangée par piste, puis sans
  bordure (Orage, Singularité). Figée dans la pose de repos de chaque
  lumière (« réduire les animations »).
- `ben-en-mouvement.mp4` — les cinq cartes de Ben, sept secondes en
  mouvement : le brouillage se juge là.

```
cd server && npx tsx ../retours/2026-12-01/divins-et-lumieres/planche.ts <dossier>
```

## Ce que la mise en œuvre de B ou C toucherait

- `Avatar.tsx` : la gloire posée aussi sous une lumière (`gloire = … && !lumiere`).
- `styles.css` : `.av-divin.av-lumiere .dv-peint > .dv-rayons` et
  `.dv-etincelles` ne s'effacent plus ; pour C, la carte (et ce qui pose un
  avatar en grand : le podium, le bilan, la loupe) garde sa taille sous un
  Divin (`.carte-avatar.av-lumiere:not(.av-divin)`).
- Les épreuves qui tiennent la règle d'aujourd'hui : `bordures.test.ts`
  (« jamais les deux ensemble »), `lumieres.test.ts` ; la règle
  `medaillons.md`, les commentaires de `Divin.tsx`, `Avatar.tsx` et
  `shared/profil.ts` (`finitionSur`).
