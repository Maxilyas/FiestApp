# La tablée du puits du Sphinx — le 30 novembre 2026

Sa première tablée. Cinq personnages ont joué seuls au puits, chacun sur son
téléphone, dans un vrai navigateur, le puits ouvert à tous par le QG :

- Jeanne, la grand-mère au petit téléphone, texte à 130 %, qui crée son profil ;
- Théo, le complétionniste, posé au palier 22 ;
- Hugo, au lecteur d'écran ;
- Lucas, l'ado qui cherche la faille ;
- Camille, daltonienne, dans le métro.

Les personnages tournaient sur Sonnet, avec une réflexion légère (le choix du
propriétaire : « ne pas griller tous les tokens »). En tout, 1 106 gestes, dont
40 ratés. Un dé, à chaque énigme, disait si le personnage la trouvait
(`consignes-puits.md`).

**Les retours bruts restent hors du dépôt** (`export/tablee/2026-11-30-00h45/`) :
ils citent les réponses que les joueurs ont tapées, et le propriétaire joue
aussi. Cette synthèse n'en cite aucune.

## Ce qui a été corrigé dans la foulée

1. **L'indice d'une devinette était muet au lecteur d'écran** (Hugo, bug
   confirmé dans le code). La forme du mot se disait par un `aria-label` posé
   sur un simple paragraphe, qui ne se lit pas, et ses cases étaient cachées :
   le paragraphe sonnait vide. Elle se dit désormais en mots, dans le
   paragraphe même (« Le mot, 5 lettres : A, une cachée, … »).
2. **« Du premier coup. » sous deux étoiles** (Camille). Ce n'était pas un faux
   compte : sa devinette tenait en deux gestes, un indice puis la bonne réponse
   (rejouée depuis la base de la tablée), et sa réponse « fausse » brûlait, ce
   qui ne coûte pas d'essai. Mais la phrase trompait. Le bilan dit maintenant
   l'indice : « Du premier coup, avec un indice. »
3. **Aux traversées, trois « Un moine » de suite** (Théo, Hugo). Chaque rive, et
   la barque, est désormais un groupe à son nom (« Le départ », « L'autre
   rive », « À bord ») ; le nom du passager ne change toujours pas quand il
   embarque. Le blocage de Théo vient aussi du banc : le pilote touchait le
   premier bouton du nom, souvent sur la mauvaise rive.

## Les axes, du plus important au moins important

1. **Rien ne dit qu'il faut toucher la boîte du Sphinx** — Jeanne, Lucas,
   Camille et Hugo, quatre sur cinq.
   - **Ce qui se passe** : l'introduction demande quatre touchers avant les
     cordes, et seule une petite flèche le suggère. Au lecteur d'écran, la
     parole du Sphinx ne se découvre qu'en touchant son texte, sans bouton.
   - **Ce que ça coûte** : la première minute du mode, pour chacun.
   - **La piste** : une invite visible dans la boîte (« Touche pour la
     suite »), ou un vrai bouton « Suite » que le lecteur d'écran annonce ; et
     « Passer » à l'introduction dès la deuxième visite.
   - **Statut** : friction confirmée.
2. **La solution rejouée après la langue au chat est longue, sans « Passer »** —
   Théo, Lucas.
   - **Ce qui se passe** : à un niveau 5, des dizaines de coups se rejouent un
     à un.
   - **La piste** : un bouton « Passer » qui pose l'état final et rend la main.
   - **Statut** : friction. Lucas a cru la solution figée : c'est très
     probablement un artefact du banc, sa photo étant prise avant le premier
     coup rejoué.
3. **« D'un seul trait » ne se joue pas au lecteur d'écran** — Hugo.
   - **Ce qui se passe** : la figure se lit « Point 1 » à « Point 5 », sans
     dire quels points sont reliés.
   - **La piste** : décrire la figure en mots, cachés à l'œil (« le point 1
     est relié aux points 2 et 4 »), et dire chaque trait tracé.
   - **Statut** : accessibilité, confirmé par le retour, pas encore corrigé.
4. **La boîte du Sphinx couvre le bas des plateaux** — Jeanne, petit téléphone,
   texte à 130 %.
   - **Ce qui se passe** : le départ des traversées et les noms des outils des
     messages chiffrés passent dessous.
   - **La piste** : réduire la boîte pendant le jeu, et ajouter le zoom 130 %
     aux mesures de `rendu-puits.ts`, qui ne regarde qu'à 100 %.
   - **Statut** : friction, à mesurer au navigateur.
5. **Une faute de frappe fait perdre un essai** — Camille.
   - **Ce qui se passe** : une lettre doublée oubliée coûte un essai ;
     « Ma réponse était juste ? » ne fait que remercier.
   - **La piste** : accepter une lettre de différence sur les mots longs,
     comme « ça brûle » plutôt qu'un essai perdu. C'est un choix de produit.
     La contestation, elle, remonte bien au QG, comme voulu.
   - **Statut** : friction ; tension avec la justesse du jugement.
6. **Les mots du puits** — Jeanne.
   - **Ce qui se passe** : « corde », « palier », « atelier », « s'ensable »,
     « langue au chat » ne se comprennent qu'à l'usage.
   - **La piste** : une ligne d'aide au premier passage, ou un « ? » sur la
     margelle.
   - **Statut** : friction.
7. **Trouver le puits** — Jeanne.
   - **Ce qui se passe** : il est au bas de la liste « Seul » de l'accueil.
     L'annonce du descellement, vue par les cinq, y mène bien, mais son titre
     se coupe sur le petit téléphone à 130 % (« Le puits du Sphinx e… »).
   - **La piste** : un titre qui passe sur deux lignes au texte agrandi.
   - **Statut** : friction, mineure.
8. **Les missions du jour** — Lucas, Camille.
   - **Ce qui se passe** : aucune ne parlait du puits, et elles restaient à
     0 sur 3 après trois énigmes.
   - **Pourquoi** : c'est le tirage. La mission du puits n'est qu'une des
     découvertes possibles en troisième mission, et les autres visent d'autres
     modes.
   - **Statut** : voulu. Les barres des missions sont jugées à peine visibles
     (Camille).
9. **Annuler, indice, une allumette en main** — Théo, Lucas.
   - **Ce qui se passe** : les poses (échiquier, carrés, allumettes) n'ont ni
     « Annuler » ni toujours « Un indice », et une allumette prise ne se
     repose pas.
   - **La piste** : rendre la pièce en main d'un second toucher, comme on
     ôte un passager de la barque.
   - **Statut** : un choix de produit pour Annuler (une pose se défait pièce
     par pièce) ; une friction pour l'allumette.
10. **Les devinettes, enfouies dans l'atelier** — Jeanne.
    - **Ce qui se passe** : elles arrivent après vingt-trois genres.
    - **La piste** : les monter, ou une recherche par titre.
    - **Statut** : friction.
11. **Une énigme laissée n'est pas marquée** — Camille.
    - **Pourquoi** : elle n'est « en route » qu'à son premier coup gardé.
    - **Statut** : voulu, mais surprenant pour qui l'a seulement ouverte.

## Ce qui plaît, à ne pas casser

- **Les nouveautés jouent leur rôle** :
  - l'annonce du descellement a été vue par les cinq, et y menait ;
  - Lucas n'a rien cassé, malgré ses réponses en rafale, ses contestations,
    ses rechargements, la veille et le réseau coupé ;
  - le pouce et « Ma réponse était juste ? » ont été trouvés et compris.
- **La margelle** est claire, les cordes lisibles.
- **Le Sphinx** a du charme ; Jeanne a aimé les devinettes.
- **Les pièces se distinguent par leur forme**, pas seulement par leur couleur
  (Camille, deutéranope).
- **Le classement et les trophées** donnent envie de descendre (Théo, premier
  au palier 24).

## Les limites de cette tablée

- **Un agent sait les énigmes** ; le dé corrige, imparfaitement. Jeanne a tapé
  une fois la bonne réponse contre son dé : cette énigme est écartée.
- **La difficulté ne se juge pas ici** : Théo n'a résolu que 2 énigmes sur 13
  au palier 22, et ses niveaux 5 sont restés durs. Le dé et la lenteur d'un
  agent ne la mesurent pas.
- **Le pilote touche le premier bouton d'un nom** : des noms identiques le
  trompent plus qu'un humain.
- **Ni Safari, ni vraie encoche, ni vrai lecteur d'écran** : celui de Hugo est
  la lecture du pilote.
