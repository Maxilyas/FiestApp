# Les devinettes du puits — le bilan de la collecte

Le souhait du propriétaire, le 29 novembre 2026 : une catégorie d'énigmes et de
charades, « des centaines uniquement réalisées par des humains », prises
« dans plein de sites différents, de livres d'énigmes », et « catégorisées
dans la catégorie ». Ce dossier garde la façon dont elles ont été réunies ;
la réserve est `server/content/puits/devinettes.json`, la règle `puits.md`.

Aucune réponse n'est écrite ici (le secret du Sphinx : le propriétaire joue
aussi).

## Ce qui est entré

**429 devinettes, tirées de 38 livres du domaine public**, chacune avec sa
source à la page près et son lien quand le livre est numérisé.

| Famille | Devinettes | Niveaux 1 · 2 · 3 · 4 · 5 |
|---|---|---|
| Les devinettes des veillées | 89 | 14 · 24 · 27 · 17 · 7 |
| Les devinettes du monde | 88 | 13 · 26 · 29 · 16 · 4 |
| Les charades | 74 | 9 · 20 · 25 · 14 · 6 |
| Les énigmes en vers | 88 | 13 · 22 · 26 · 19 · 8 |
| Les énigmes anciennes | 90 | 14 · 33 · 25 · 13 · 5 |

Les livres, par famille :

- **Les veillées** — Eugène Rolland, *Devinettes ou énigmes populaires de la
  France* (1877) ; Paul Sébillot, *Littérature orale de la Haute-Bretagne*
  (1881) et *de l'Auvergne* (1898) ; Jean-François Bladé, *Proverbes et
  devinettes populaires recueillis dans l'Armagnac et l'Agenais* ; *Mélusine* ;
  la *Revue des traditions populaires* (Bresse, Picardie, Bretagne) ; Jean
  Fleury, *Littérature orale de la Basse-Normandie* ; Alphonse Roque-Ferrier,
  *Énigmes populaires en langue d'oc*.
- **Le monde** — d'Irlande (Douglas Hyde), du Lancashire (Harland et
  Wilkinson), des comptines anglaises (Charles Welsh, *Gammer Gurton's
  Garland*), de Lituanie (August Schleicher), de Suède (Eva Wigström), de
  Russie (Sadovnikov), de Pologne et de Turquie (Tadeusz Kowalski), de Malte
  (Hans Stumme), d'Espagne (Fernán Caballero), du Chili (Eliodoro Flores et
  Rodolfo Lenz), de l'île Maurice (Charles Baissac), du Cachemire (J. Hinton
  Knowles), des Philippines (Frederick Starr), du Tibet chinois (James
  Hutson) — traduites avec nos mots.
- **Les charades** — Félix Mouttet, *Le livre des jeux d'esprit* (1852) ;
  Hilaire Le Gai, *Un million d'énigmes, charades et logogriphes* (1858) ; *La
  Muse fugitive, ou le Charadiste breton* (1824) ; Alfred Canel, *Recherches
  sur les jeux d'esprit*.
- **Les énigmes en vers** — Mouttet et Le Gai encore, la *Sphinxiana* de
  Lille, et la *Turandot* de Sabilla Novello.
- **Les énigmes anciennes** — Symphosius, Aldhelm de Malmesbury, l'*Anthologie
  grecque* (livre XIV), la *Hervarar saga*, le *Livre d'Exeter* (éd. Tupper),
  le Livre des Juges.

Le livre de 1858 est aussi celui du Sphinx de l'accueil : les redites sont
acceptées par le propriétaire, la collecte a préféré ce qu'il ne pose pas.

## Comment

Un modèle par tâche :

1. **La collecte** — cinq collecteurs (un par famille, un second pour le
   monde), qui lisent les livres numérisés (archive.org, Wikisource) et suivent
   la consigne (`consigne.md`) : le texte d'origine et sa référence, une mise en
   forme fidèle, les réponses acceptées, ce qui « brûle », le pourquoi.
   `server/scripts/puits-devinettes.ts verifier` refuse ce qui manque à une
   fiche, un titre ou des vers qui disent la réponse, un emoji, et signale les
   doublons d'une famille à l'autre.
2. **Le test à l'aveugle** — `aveugle` écrit des feuilles sans les réponses
   (`aveugle.md`) ; deux joueurs simulés y répondent, un ordinaire et un fort,
   trois réponses chacun ; `juger` en tire le niveau mesuré et les autres
   lectures que les deux ont trouvées.
3. **La relecture** — un relecteur par famille (`relecture.md`) : les
   synonymes justes ajoutés, les réponses voisines mises à « brûle », les
   devinettes ambiguës, introuvables ou déplacées retirées, la langue
   corrigée, et le niveau qu'un joueur humain y trouverait — les joueurs
   simulés savent par cœur Symphosius et les classiques des veillées, la moitié
   des énigmes anciennes leur paraissaient « niveau 1 ». Une dernière relecture
   croisée a retiré deux doublons d'une famille à l'autre.
4. **Le rangement** — `ranger` applique les décisions, refait chaque contrôle
   sur la fiche corrigée, pose les apostrophes typographiques, et écrit une
   ligne par devinette.

Les feuilles, les réponses à l'aveugle et les décisions de relecture restent
dans `export/devinettes/` (non versé : elles disent les réponses). Une
devinette de plus repasse par les quatre étapes.
