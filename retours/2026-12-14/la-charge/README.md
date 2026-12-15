# La charge — les écrans (le 14 décembre 2026)

La bataille du jour devient « la charge » (le choix du propriétaire, le 14 décembre 2026). Photographiés par
`server/scripts/rendu-invasion.ts` en 360 × 640, sur un serveur jetable, l'horloge à la main, des figurants inventés.
Seuls les écrans de la bataille et de la charge sont gardés ici ; le script photographie toute l'Invasion.

| Photo | Ce qu'elle montre |
|---|---|
| `50-fiche-charge-a-mener.png` | La fiche du lieu de la bataille (l'Allemagne, tirée au sort) : la charge en grand, choisie d'office, « Ta charge · une fois, gratuite », « Mener la charge » — 323 px |
| `50-fiche-charge-sans-assaut.png` | La même, ses assauts du jour faits : la charge, jamais l'achat à sa place |
| `18-fiche-achat.png`, `18-fiche-manque.png` | Un front d'assaut touché : le geste devient l'achat, ou dit ce qui manque |
| `31-bord-bataille.png` | Le tableau de bord, la charge à mener : le point d'or sur la ligne de la bataille |
| `31-bord-bataille-un-de-moins.png` | La jauge pleine à deux charges : « encore un résistant », pas d'or (la réponse du serveur retouchée) |
| `32-fiche-bataille.png`, `32-fiche-bataille-details.png` | La Chine, un bastion à trois fronts : la charge, les fronts d'assaut serrés, l'escouade de nouveau dite — 373 px ; ses détails |
| `33-charge-question-1.png`, `33-charge-question-7.png` | La charge : trois vies, « Chine · Charge · question 7 » sans total, la marche de la question |
| `33-charge-troisieme-erreur.png` | La troisième erreur : la charge finit |
| `33-fin-bataille.png`, `33-fin-bataille-entiere.png` | Sa fin : « Charge menée », jusqu'où elle est allée, ce qui tombera à minuit, la jauge, le geste du vote, « Retour à la carte » |
| `34-fiche-charge-menee.png` | Menée : son front dit « Ta charge : 13 bonnes réponses », ne se choisit plus, un front d'assaut l'est d'office |
| `34-fiche-bataille-achat.png`, `34-fiche-bataille-confirmer.png` | La charge menée, ses assauts faits : l'achat d'un assaut, sa confirmation — 373 px |
| `37-bord-mener-la-charge.png` | Ses assauts faits, la charge reste : le gros bouton dit « Mener la charge » |
| `38-bord-reprendre-la-charge.png` | La charge laissée en route : « Reprendre la charge », jusqu'à minuit |
| `38-lendemain-sans-reprise.png` | Le lendemain : la charge d'hier est finie, plus rien à reprendre |
| `35-fronts-bataille.png`, `36-chronique-bataille.png`, `39-denouement-gagnee.png` | La liste des fronts, la chronique et le dénouement : ceux qui y étaient sont ceux qui ont chargé |
| `51-lieu-libre-charge.png` | Le lieu de la bataille libéré dans la journée (le 15 décembre 2026) : sa fiche de territoire libre offre encore la charge, le coup tombera sur le front le plus tenu (la réponse du serveur retouchée) |
| `02-tuto-5.png` | L'image 5 du tutoriel : « La veille, votez son thème ; le jour venu, menez votre charge » |
| `30-vote-demain.png`, `40-accueil-bataille.png` | La feuille du vote et l'annonce de l'accueil |

Le script sort en erreur si la fiche défile ou dépasse 380 px, si l'achat est proposé à la place d'une charge
gratuite, si « Reprendre » paraît pour la charge d'hier, si la tête de la charge porte un total ou perd ses vies, si sa
fin propose « Relancer », si la fiche du lieu libéré n'offre plus la charge, et si la ligne de la bataille perd le point d'or de la charge qui reste ; les gardes du signal
du vote passent toujours — le point de la charge a sa classe à lui (`.inv-pastille-de-la-charge`).
