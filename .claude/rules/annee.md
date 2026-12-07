---
paths:
  - "shared/annee.ts"
---

# Ton année : la rétrospective d'un joueur

La rétrospective annuelle d'un profil, à la façon de Spotify (le souhait du
propriétaire du 7 décembre 2026 : « très visuel et avec pleins de métriques
fun ») : des écrans en histoires au téléphone, des chiffres de toute l'année
dans tous les modes, et sa **personnalité de joueur**, révélée avec la part
des joueurs qui l'ont. La maquette, ses choix et le plan :
`retours/2026-12-07/retrospective/` (`README.md`, `plan.md`).

## Les fichiers

- `shared/annee.ts` — le contrat, pur : ce qu'on retient d'une année pour la
  personnalité (`TraitsDeLAnnee`), les trente-cinq personnalités
  (`PERSONNALITES`, `personnaliteDe` : le trait le plus fort donne le nom, le
  suivant l'adjectif, accordé au **nom**, jamais au joueur), leurs seuils
  (`SEUILS_DES_PERSONNALITES`), la rareté (`rareteDe`, `PALIERS_DE_RARETE`,
  `JOUEURS_POUR_COMPARER`), l'échelle de la barre (`positionSurLaBarre`) et ce
  que la page reçoit (`AnneeDUnJoueur`)

## Les décisions (le 7 décembre 2026)

- **L'administrateur a la main** : la page `annee` est une page de la
  maintenance, née « bientôt » une fois par base ; lui et ses testeurs la
  voient en avant-première, il l'ouvre à tous au QG et la referme ensuite.
- **Annoncée tant qu'elle n'a pas été ouverte, discrète ensuite** : l'annonce
  `annee` de l'accueil revient jusqu'à ce que la page ait rendu l'année (le
  serveur la retient, jamais le téléphone) ; ensuite, un lien sous « Ma
  carrière ».
- **Aucune récompense**, pas de version pour l'animateur.

## Les pièges

- **Une personnalité ne dit rien du genre de qui la porte** : son nom est une
  chose ou une bête (« La Chouette », « L'Éclair »), sa phrase tutoie sans
  accord, son adjectif s'accorde au nom. Une personnalité de plus garde ces
  trois règles, un emoji d'avant Unicode 13, et passe par `personnaliteDe` :
  les parts se comptent sur tous les joueurs, par la même règle.
- **Les traits se lisent en lectures groupées, jamais dans une archive** :
  sinon les parts se compteraient sur une poignée de joueurs, et le relevé
  relirait toutes les soirées de l'année.
- **Une précision ne compte que les QCM** ; une estimation se juge au coup
  d'œil (conventions du dépôt).
- **Rien d'un Divin** (invariant 21) : ni dans la collection de l'année, ni
  dans un trait.
- **`CLAUDE.md` est à six caractères de sa borne** (24 000) : la ligne de
  cette règle y a pris la place d'un exemple de nom.
