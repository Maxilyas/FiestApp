# Le 12 décembre 2026 : avant la saison 1 de l'Invasion

Une semaine avant l'ouverture (le 19 décembre), le propriétaire a demandé
quatre chantiers, chacun confié à un agent en lecture seule avant toute
construction : une animation qui présente les Amnésiens ; les thèmes à
attacher à chaque pays, d'après ce que les joueurs aiment ; une grande base
de questions jamais vues, séparée de la campagne ; un moyen de mener plus de
trois assauts pour les assidus, et des batailles que les joueurs déclarent.

## Les rapports

- `l-arrivee-des-amnesiens/` — l'animation : les scénarios, les choix du
  propriétaire, la maquette animée (son `README.md`).
- `fronts-par-pays.md` — l'inventaire des 78 fronts sur la base livrée
  (29 171 questions) : les questions par niveau, les assauts différents que
  chaque front tient, les fronts fragiles (44 sous seize assauts ;
  l'Autriche à 3, la plongée à 4), la cohérence de chaque paire pays-thème,
  les sujets libres, deux pistes de réattribution, et les assertions de
  `invasion-regles.test.ts` et `invasion.test.ts` qu'un changement touche.
- `renforts-et-batailles.md` — la conception des assauts en plus et des
  batailles, mesurée sur des saisons simulées (`reproductions/sim-renforts.ts`,
  les règles pures de `shared/invasion.ts` ; ses autres scripts jetables
  n'ont pas été gardés) : trois options chacune, la recommandation (le
  renfort après les trois missions du jour ; la Bataille déclarée la veille,
  jouée avec les assauts du jour, dénouée à minuit), et ce que chaque option
  fait à la chute du vaisseau-mère.
- `sources-de-fans.md` — où trouver de la matière de fans et sous quelle
  licence. **Limite** : le réseau de la session ne laissait passer que
  Wikidata et Wikipédia (Fandom, Sporcle, Open Trivia DB refusés par le
  proxy) : presque tout y vient d'extraits de recherche, marqués [S], ou de
  mémoire, [M]. Sa conclusion tient quand même : aucun jeu de questions de
  fans francophone sous licence ouverte ; on lit les faits (Wikidata, CC0 ;
  Wikipédia et les wikis de fans, CC BY-SA) et on écrit ses propres questions.

## Les goûts des joueurs, lus en production

Le rapport complet n'est pas gardé ici (des chiffres de la production, dans
un dépôt public) ; ce qui sert aux décisions, en agrégats, lu le 12 décembre
2026 par un jeton en lecture seule (environ 60 000 lignes parcourues) :

- 36 profils et 8 344 parties depuis le 4 octobre 2026, 26 profils actifs
  sur trente jours : des tendances, pas des certitudes.
- Quand ils choisissent un sujet, les joueurs prennent des thèmes et des
  univers (78 % des parties à sujet), presque jamais des pays (3 %, zéro sur
  les trente derniers jours) ni des époques — la base ne dit pas si c'est le
  goût ou la place à l'écran.
- En tête : les animaux, mythes et légendes, Disney, puis le Seigneur des
  anneaux, l'anglais, le français, les inventions, la santé, Volcans et
  océans, la danse, Harry Potter. Montent : la santé, Pokémon,
  l'informatique, l'équitation, les maths, Disney.
- Sur les 78 fronts, 30 n'ont jamais été choisis comme sujet : presque tous
  des fronts « pays » ou « époque ». Très joués et front d'aucun territoire :
  le Seigneur des anneaux, le français, l'équitation, les maths (une
  rubrique), Kaamelott.
- Forts en sciences, cinéma, nature, cuisine (autour de 70 % de bonnes
  réponses) ; plus bas en arts et lettres, musique, histoire (autour de 57 %).
