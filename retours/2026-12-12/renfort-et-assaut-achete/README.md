# Le renfort et l'assaut acheté — le rendu

Le 12 décembre 2026, la décision du propriétaire : « Le renfort c'est bien, et aussi de pouvoir acheter un assaut
avec des confettis, mais ça doit coûter cher genre 200 confettis. Ça permettra aux gens forts, si à la fin il manque,
ils peuvent épuiser leur réserve pour ça. » La conception : `../renforts-et-batailles.md` (A1, et A3 pour l'achat).

Photographié par `server/scripts/rendu-invasion.ts` (client construit d'abord), en 360 × 640, le deuxième jour de la
saison de Noël, sous le Velours :

- `17-pions-renfort.png` — ses trois missions du jour faites : un quatrième pion, d'or, en losange — jamais une case
  grise pour un renfort pas encore gagné ; ses trois faits sans tampon, la ligne dit « Renfort aux missions » et mène
  à la feuille des missions.
- `18-fiche-achat-confirmer.png` — ses assauts du jour faits, renfort compris : le geste de la fiche devient « Un
  assaut de plus · 🎊 200 », puis « Annuler » et « Confirmer · 🎊 200 » côte à côte. La fiche garde ses 380 px.
- `18-fiche-manque.png` — sans de quoi le payer, le geste éteint dit ce qui manque (« Il te manque 193 confettis »).

Ce que le script vérifie : la fiche ne défile pas et reste à 380 px dans les trois états de l'achat, « Confirmer »
tient dans son bouton, la ligne des assauts tient sur une ligne (avec le losange et « +1 »). Trois retouches en sont
sorties : une phrase sous le bouton d'achat (406 px, retirée), « Assauts faits · à minuit » sur deux lignes (« Faits ·
à minuit »), « Confirmer · 🎊 200 » qui débordait de son bouton à parts égales avec « Annuler ».

Le calibrage (`calibrage-invasion.ts`, dix joueurs par jour, quarante saisons) : à l'emprise d'avant (200 / 320 / 400
/ 480 / 1 200), le vaisseau tombait 23 % des saisons, 43 % si la moitié de ceux qui mènent leurs trois gagnent leur
renfort ; à l'emprise relevée de 10 % (220 / 352 / 440 / 528 / 1 320), 3 % sans renfort, 25 % pour la moitié, 43 %
pour tous. Les assauts achetés n'y sont pas : personne ne sait combien en achèteront.
