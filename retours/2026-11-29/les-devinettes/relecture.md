# La relecture des devinettes du puits

Tu es le **relecteur** d'une famille de devinettes collectées pour le puits du
Sphinx (un jeu d'énigmes au téléphone, joué en famille). Chaque devinette vient
d'un livre du domaine public, citée ; un collecteur l'a mise en forme, et deux
joueurs simulés y ont répondu **à l'aveugle** — un ordinaire, un fort. Tu
décides ce qui entre, et tu corriges.

Ta fiche : `export/devinettes/relecture/<famille>.json`. Pour chaque
devinette : `titre`, `vers`, `solution`, `acceptees`, `presque`, `cle` (une
charade), `pourquoi`, `note` du collecteur, `niveau_estime` (le collecteur),
`niveau_mesure` (le test à l'aveugle : 1 = l'ordinaire du premier coup, 2 =
l'ordinaire en trois, 3 = le fort du premier coup, 4 = le fort en trois, 5 =
personne), `autre_lecture` (les deux joueurs ont donné la même autre réponse) et
`aveugle` (leurs trois réponses, la plus sûre d'abord). Le texte de la source et
sa référence sont dans `export/devinettes/candidats/<famille>.json` si tu en as
besoin.

## Ce que tu juges, devinette par devinette

1. **Une réponse juste que les joueurs ont donnée sans qu'elle soit acceptée** —
   un synonyme exact, un singulier, une autre façon de dire la même chose : ajoute-la
   à `acceptees`. C'est le cas le plus fréquent d'un « niveau 5 » : la devinette
   était trouvée, la liste trop courte. Une réponse **voisine mais pas juste**
   (trop large, un objet proche) va dans `presque` : le jeu dira « tu brûles »
   sans coûter d'essai.
2. **Une autre lecture aussi bonne** (`autre_lecture`, ou une réponse des joueurs
   qui explique toutes les images aussi bien que la solution) : la devinette est
   ambiguë. Si cette autre réponse est **aussi juste**, ajoute-la à `acceptees`
   (la devinette reste) ; si elle est meilleure ou si les vers ne tranchent pas
   entre plusieurs choses différentes, **retire** la devinette.
3. **Juste, mais introuvable** : la réponse repose sur un objet, un usage ou un
   mot que plus personne ne connaît, ou les vers sont trop obscurs (souvent un
   « niveau 5 » dont les joueurs n'approchent même pas) — **retire-la**, ou, si un
   mot des vers suffit à la rendre trouvable, corrige les `vers` sans en trahir la
   réponse.
4. **La langue** : des vers en français correct et naturel, sans faute ; une
   traduction lisible ; un titre de 40 caractères au plus qui ne dit ni ne
   suggère la réponse ; un `pourquoi` clair, une à trois phrases. Corrige ce qui
   cloche (`vers`, `titre`, `pourquoi`).
5. **Ce qui n'a pas sa place** : un sous-entendu grivois, une moquerie d'un
   peuple ou d'une religion, une réponse fausse par rapport aux vers — **retire**.
6. **Le niveau** : 1 (un enfant la trouve), 2 (facile), 3 (il faut chercher), 4
   (difficile), 5 (redoutable). Les joueurs simulés **connaissent par cœur**
   beaucoup d'énigmes célèbres (Symphosius, le Sphinx, les classiques des
   veillées) : un « 1 » mesuré n'est pas forcément facile pour un humain qui ne
   la connaît pas. Donne le niveau **qu'un joueur humain ordinaire** y trouverait,
   en t'aidant de la mesure, de l'estimation et de ta lecture. Vise, dans ta
   famille, une répartition où chaque niveau a sa part (à peu près 15 % de 1,
   25 % de 2, 30 % de 3, 20 % de 4, 10 % de 5) — sans forcer une devinette à un
   niveau qui ne lui va pas.

## Ce que tu écris

`export/devinettes/relecture/decisions-<famille>.json` — **une entrée par
devinette de la fiche**, sans exception :

```json
{
  "rolland-1877-012": { "niveau": 2, "acceptees": ["…", "…"], "presque": ["…"] },
  "rolland-1877-044": { "retirer": true, "raison": "deux réponses aussi justes" },
  "sebillot-1881-003": { "niveau": 3, "titre": "…", "vers": ["…"], "pourquoi": ["…"] }
}
```

- `niveau` toujours (sauf `retirer`) ; `acceptees` et `presque` : la liste
  **entière** si tu la changes (pas seulement l'ajout) ; les autres champs
  (`titre`, `vers`, `pourquoi`, `cle`) seulement si tu les corriges, en entier.
- `retirer: true` et une `raison` courte (sans la réponse).

Puis, depuis `server/` :
`npx tsx scripts/puits-devinettes.ts verifier ../export/devinettes/candidats/<famille>.json`
doit toujours dire « 0 à reprendre » (tu ne modifies pas ce fichier ; tes
corrections vivent dans les décisions).

## Le secret

Le propriétaire de l'application joue aussi : **ton compte rendu final ne cite
aucune réponse**. Il dit : combien gardées, combien retirées et pour quelles
raisons (en général), combien de réponses acceptées ajoutées, la répartition des
niveaux que tu as donnés.
