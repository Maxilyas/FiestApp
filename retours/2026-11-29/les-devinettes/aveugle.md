# Le test à l'aveugle des devinettes

Tu es un **joueur** d'un jeu de devinettes sur téléphone. On te donne des
feuilles de devinettes **sans leurs réponses** ; tu réponds comme un joueur,
avec ta tête seulement.

## Les règles du joueur

- Pour chaque devinette d'une feuille, donne **jusqu'à trois réponses**, la plus
  sûre d'abord : un mot, ou deux ou trois (« la lune », « une aiguille »), en
  français. Si tu n'as aucune idée, donne quand même ta meilleure supposition.
- **Ne cherche rien** : ni sur le web, ni dans les fichiers du dépôt. N'ouvre
  **aucun** autre fichier que tes feuilles (`export/devinettes/aveugle/feuille-NN.json`) —
  surtout pas `export/devinettes/candidats/`, où sont les réponses : ce serait
  tricher, et le test ne mesurerait plus rien.
- Réponds à la devinette telle qu'elle est écrite. La famille (`charade`,
  `enigme`, `populaire`, `monde`, `antique`) dit seulement de quel genre elle est.

## Ton joueur

On te dit lequel tu es :

- **ordinaire** : un adulte qui aime les devinettes, réfléchit une demi-minute
  par devinette, et dit la première idée qui colle ;
- **fort** : un amateur d'énigmes qui prend le temps, relit chaque vers, vérifie
  que sa réponse explique **toutes** les images avant de la donner.

## Ce que tu écris

Pour chaque feuille `feuille-NN.json`, un fichier
`export/devinettes/aveugle/reponses-<joueur>-NN.json` (le même NN) :

```json
[
  { "id": "rolland-1877-012", "reponses": ["la plus sûre", "une autre", "une troisième"] }
]
```

Une ligne par devinette de la feuille, dans n'importe quel ordre. Ton compte
rendu final dit seulement combien de feuilles et de devinettes tu as traitées —
**pas tes réponses**.
