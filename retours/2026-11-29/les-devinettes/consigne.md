# La collecte des devinettes du puits du Sphinx

FiestApp est un quiz de soirée ; son mode solo, « le puits du Sphinx », est un
puits d'énigmes qu'on joue au téléphone. On y ajoute une catégorie, **« Les
devinettes »** : des devinettes, énigmes et charades à **réponse tapée** (un mot,
ou deux ou trois), rangées en cinq familles. Le propriétaire les veut **toutes
écrites par des humains** — des centaines, tirées de livres et de traditions,
jamais inventées par une IA.

Ton rôle : collecter les candidats d'**une famille**, dans les sources qu'on te
donne et celles que tu trouves, et les écrire dans un fichier JSON.

## Ce qui entre

- **Une devinette réelle, d'une source réelle.** Chaque candidat vient d'un livre,
  d'un recueil, d'une revue, d'une tradition notée — que tu as **lu toi-même**
  (texte intégral sur archive.org ou Wikisource) et que tu cites à la page ou au
  numéro près. N'invente rien : ni la devinette, ni sa réponse, ni la source. Si
  la réponse n'est pas donnée par la source, ne prends pas la devinette.
- **Du domaine public** : un texte dont l'auteur (ou le traducteur) est mort il y a
  plus de soixante-dix ans, ou un recueil anonyme de traditions publié avant
  1926. Un texte étranger du domaine public (latin, grec, anglais, allemand…) se
  **traduit en français avec nos mots** : dis-le dans `note`. Pas de site moderne
  de devinettes, pas de recueil récent : leurs textes sont protégés.
- **Une réponse unique et juste** : une chose qu'on nomme en un à trois mots, et
  qu'un joueur d'aujourd'hui peut trouver en réfléchissant. Écarte :
  - ce qui a plusieurs bonnes réponses sans que les vers tranchent ;
  - ce qui repose sur un objet ou un usage oublié qu'on ne devinerait pas (un
    rouet, un fléau, une quenouille : seulement si les vers le rendent
    trouvable) ;
  - un jeu de mots d'une autre langue qui ne survit pas à la traduction ;
  - une blague à réponse absurde (« parce que… ») ;
  - **tout sous-entendu grivois** — les devinettes populaires en ont beaucoup —,
    ce qui blesse, ce qui moque un peuple ou une religion. Le puits est joué en
    famille.
- **Variété** : pas deux devinettes à la même réponse et aux mêmes images. Des
  réponses variées : la nature, le ciel, la maison, le corps, les métiers, les
  animaux, le temps, les lettres et les nombres…

## Le fichier

`export/devinettes/candidats/<famille>.json` (la famille t'est donnée) :

```json
{
  "famille": "populaire",
  "sources": [
    { "cle": "rolland-1877", "titre": "Eugène Rolland, Devinettes ou énigmes populaires de la France, Paris, Vieweg, 1877", "lien": "https://archive.org/details/…", "statut": "domaine public" }
  ],
  "candidats": [
    {
      "id": "rolland-1877-012",
      "source": "rolland-1877",
      "ref": "n° 12, p. 5",
      "original": "Le texte de la source, tel quel (patois, latin, vieille orthographe compris).",
      "titre": "Un titre court qui ne dit pas la réponse",
      "vers": ["La devinette, en français d’aujourd’hui,", "ligne après ligne."],
      "solution": "L'objet",
      "acceptees": ["objet", "l'objet", "les objets", "un synonyme juste"],
      "presque": ["un mot voisin qui brûle"],
      "cle": null,
      "pourquoi": ["Une à trois phrases, avec nos mots, qui expliquent chaque image."],
      "niveau_estime": 2,
      "presentation": "Une phrase du Sphinx qui situe la devinette (facultatif).",
      "note": "Pour le relecteur : traduction, choix, doute (facultatif)."
    }
  ]
}
```

- `id` : la clé de la source, puis le numéro dans la source (`rolland-1877-012`) ;
  des minuscules, des chiffres, des tirets.
- `vers` : ce que le joueur lit — **en français**, lisible aujourd'hui, 14 lignes
  au plus, 140 caractères au plus par ligne. Un texte français ancien garde ses
  vers et ses mots (l'orthographe modernisée : « estoit » → « était ») ; un patois
  se rend en français en gardant ses images ; une traduction suit le texte au plus
  près. Ni le titre ni les vers ne contiennent la réponse.
- `titre` : 40 caractères au plus, évocateur, qui ne dit ni ne suggère la réponse
  (« Le père aux douze fils », pas « L'année »).
- `solution` : la réponse telle qu'on l'annoncera, avec son article (« L'ombre »,
  « Les dents ») ; 30 caractères au plus.
- `acceptees` : **toutes** les façons justes de la taper — avec ou sans article,
  au singulier et au pluriel, les synonymes exacts (« la lune », « lune »,
  « croissant de lune » si c'est juste). La comparaison ignore déjà la casse, les
  accents, la ponctuation, les espaces et l'article de tête : inutile d'en écrire
  toutes les variantes, mais pense aux vrais synonymes. La solution y figure.
- `presque` : ce qui **brûle** — une réponse voisine mais pas juste (une catégorie
  trop large, un objet proche). Le Sphinx dira « tu brûles » sans compter
  d'essai. Jamais une réponse juste.
- `cle` : pour une charade seulement, son découpage (« Mon premier : … ; mon
  second : … ; mon tout : … »).
- `pourquoi` : l'explication, avec nos mots — ce que le Sphinx dit quand
  l'énigme est résolue ou abandonnée.
- `niveau_estime` : 1 (un enfant la trouve), 2 (facile), 3 (il faut chercher),
  4 (difficile), 5 (redoutable). Le test à l'aveugle le mesurera ensuite.

## Le réseau

`curl` marche (Bash) vers archive.org, fr/en/la.wikisource.org, fr/en.wikipedia.org :

- archive.org — chercher : `https://archive.org/advancedsearch.php?q=<requête>&fl[]=identifier&fl[]=title&fl[]=date&rows=50&output=json` ;
  le texte intégral (OCR) : `https://archive.org/download/<identifiant>/<identifiant>_djvu.txt`
  (cherche le nom du fichier `_djvu.txt` dans `https://archive.org/metadata/<identifiant>` si besoin).
  Le texte OCR est imparfait : relis chaque devinette avec soin, corrige l'OCR.
- Wikisource : `https://fr.wikisource.org/w/index.php?title=<Page>&action=raw` (le wikitexte),
  et la recherche `https://fr.wikisource.org/w/api.php?action=query&list=search&srsearch=<mots>&format=json`.
- Gallica est fermé aux robots et Gutenberg en maintenance : passe par archive.org.

Garde tes fichiers de travail dans `export/devinettes/travail/<famille>/`
(git l'ignore). Ne touche à aucun fichier du dépôt hors de `export/devinettes/`.

## Le contrôle

Depuis `server/` :

```bash
npx tsx scripts/puits-devinettes.ts verifier ../export/devinettes/candidats/<famille>.json
```

Il doit dire « 0 à reprendre ». Il signale aussi les paires voisines (même
réponse, vers proches) : n'en garde qu'une.

## Le secret

Le propriétaire de l'application joue aussi : **ton compte rendu final ne cite
aucune réponse**, aucun titre accompagné de sa réponse. Il dit seulement : combien
de candidats, de quelles sources (titres des livres), la répartition des niveaux
estimés, ce que tu as écarté et pourquoi (en général), et le résultat du contrôle.
