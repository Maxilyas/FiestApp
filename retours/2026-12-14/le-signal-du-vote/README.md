# Le signal du vote de demain — les écrans, le 14 décembre 2026

Le souhait du propriétaire : « aider les utilisateurs à voir cela sans que ça soit obligé de le faire » — le thème de la
bataille du lendemain se vote la veille, derrière un bouton que rien ne signalait. Cinq propositions lui ont été
faites ; il a retenu les deux recommandées : la pastille sur le bouton du vote, et le geste à la fin d'un assaut. Écartés :
une bulle au-dessus du bouton, un bandeau en haut de la carte (sa tête n'a plus de place avec la niche du compagnon, et
un texte permanent ne se lit plus au bout de deux jours), l'annonce de l'accueil (plus tard, si les votes restent rares).

Photographiés par `server/scripts/rendu-invasion.ts` (client construit d'abord), au téléphone en 360 × 640. Les règles :
`.claude/rules/invasion.md`, « Le vote de demain se signale, sans rien imposer ».

| Photo | Ce qu'elle montre |
|---|---|
| `30-bord-vote.png` | Un jour de bataille, il lui reste à voter : le bouton des feuilles dit « Voter · 3 », sa pastille d'or sur le coin de l'icône |
| `43-bord-vote-vu.png` | Sa feuille ouverte puis refermée sans voter : « Voter » toujours, la pastille s'est tue — jusqu'au vote du lendemain, retenu sur le téléphone |
| `43-bord-vote-pose.png` | Sa voix posée : « Demain · 3 », sans pastille |
| `43-ligne-du-vote.png` | Un jour sans bataille (le premier, sans ouverture) : la ligne « Propose le thème de demain » porte la pastille |
| `10-fin-de-l-assaut.png` | La fin d'un assaut : sous le résultat, « Choisir le thème de demain », au-dessus du bouton sous le pouce |
| `33-fin-bataille.png` | La même, un jour de bataille : le résultat est plus long, la ligne tient juste au-dessus du bouton |
| `43-fin-vers-le-vote.png` | Touchée : la carte revient, la feuille « La bataille de demain » dessus |

Ce que le rendu garde : il sort en erreur si la ligne de la fin d'un assaut passe sous le bouton du pouce, si la pastille
reste après la feuille ouverte ou la voix posée, si elle manque à qui n'a pas voté — sur le bouton comme sur la ligne
d'un jour sans bataille —, ou si elle paraît à qui n'a pas mené d'assaut.

Ce qui n'a pas été essayé : un vrai téléphone ; un texte agrandi, où la ligne de la fin d'un assaut d'un jour de
bataille peut demander de défiler.
