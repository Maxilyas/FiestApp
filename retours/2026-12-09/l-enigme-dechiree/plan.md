# L'énigme déchirée : le plan

> **Remplacé le 12 décembre 2026, avant toute mise en ligne**, par « les trois
> énigmes » : trois énigmes entières, deux joueurs chacune, le mot quand les
> trois sont résolues (`retours/2026-12-13/les-trois-enigmes/plan.md`). Ce qui
> suit reste le récit de ce qui a été construit et pourquoi.

Le 9 décembre 2026. Rien n'est codé de la mécanique : ce plan et la maquette
(`maquette.html`) attendent le verdict du propriétaire. Seul le lot 0 est fait,
dans la même branche : le numéro et le lien d'une énigme ne partent plus
qu'avec sa solution.

## Ce que le propriétaire a demandé

Après le bilan de la production du jour (plus bas) :

> « Je veux vraiment rendre le truc collaboratif. En plus, comme c'est mêmes
> les énigmes qu'on partage, on peut potentiellement les avoir ce qui casse un
> peu le sphinx. […] Sachant aussi qu'à plusieurs on est bien plus fort. »

> « Et si on divisait les énigmes en morceaux et on en donnait qu'un bout à
> chacun. Faire une intro en mode : je sais que vous trichez et que vous
> partagez les devinettes, puisque c'est comme ça vous serez obligé de
> collaborer. Ça a comme conséquence aussi d'avoir un nombre d'énigmes plus
> grand et aussi que les énigmes sont les mêmes pour tous car ils vont se les
> partager pour réussir. »

Puis, sur la recommandation qui suit (la première version, le morceau d'or et
le faux témoin ensuite, la source cachée tout de suite) : « Oui je valide, go ».

## Ce que la production a montré (du 24 novembre au 9 décembre 2026)

Lu par le jeton en lecture seule, des comptes seulement — ni un mot, ni une
légende, ni une réponse.

- **Un noyau d'une dizaine** : 12 profils ont reçu une visite (51 profils
  actifs), 10 en ont résolu une, 8 inscrivent des mots appris d'un autre.
  49 visites : 32 résolues, 10 perdues, 5 abandonnées, 2 remises à plus tard.
- **Le partage tient déjà le jeu** : 63 mots inscrits (`appris`) contre 32
  soufflés par le Sphinx. Entre la découverte d'un mot et son inscription par
  un autre, la médiane est passée de 53 h (Osiris) à 8 h (L'Ange Déchu), et un
  quart des mots de L'Ange Déchu se sont inscrits moins de douze minutes après
  leur découverte.
- **Le rythme a fui** : Osiris, onze mots en onze jours — le rythme voulu
  (`MOTS_NEUFS_PAR_JOUR`). L'Ange Déchu, sept mots en moins de trois jours.
  Trois des dix-huit mots neufs ont été forcés : le joueur savait déjà tous
  les mots trouvés, appris des autres, et `choisirLeMot` lui donnait un neuf
  sans le tirage ni le plafond (« s'il les a tous, un neuf quand même »),
  dont un troisième mot neuf le même jour. Plus le groupe se synchronise vite,
  plus la fuite grandit : à la limite, chaque énigme résolue souffle un mot
  neuf.
- **Les énigmes passent de l'un à l'autre** : 37 pièces pour 49 visites,
  12 posées à deux joueurs — les trois premières visites ne tirent que des
  faciles. Trois fois, le premier a perdu ou abandonné, puis le second a résolu
  du premier coup en une ou deux minutes. Et l'énigme ouverte montrait son
  numéro et le lien vers sa page du livre, qui a sa clé (le lot 0).
- **La promesse tient** : Osiris est descendu sur quelqu'un dix minutes après
  que sa phrase a été retrouvée.

Le Sphinx parlait à des joueurs seuls ; ils jouent en groupe. On part du
groupe.

## Ce qu'on construit

**Une seule énigme à la fois, la même pour tous les habitués, déchirée en
morceaux.** Chacun n'en reçoit qu'un ; seul, on n'en fait rien. Le groupe la
rassemble — sur WhatsApp, et dans l'appli, qui dit qui tient quel morceau et
ce que chacun a tenté. Résolue, elle souffle **un mot neuf de la phrase du
Divin du moment, le même, à tous ceux qui en tenaient un morceau**. La
suivante vient le lendemain.

Ce que ça règle d'un coup :

- **La triche devient la règle** : partager l'énigme, c'est le jeu. Il n'y a
  plus de réponse qui fuit d'un joueur au suivant : personne ne l'a eue avant.
- **Le rythme se règle par construction** : une énigme par jour au plus, un mot
  par énigme. Le tirage du mot neuf (`chanceDuMotNeuf`, `MOTS_NEUFS_PAR_JOUR`,
  `MOTS_NEUFS_PAR_JOUR_MAX`) et sa fuite disparaissent.
- **La réserve dure** : une pièce par jour pour tout le serveur, au lieu
  d'environ trois. Celles qui se découpent — les 65 pièces en vers de quatre
  vers ou plus et les 62 problèmes — tiennent quatre mois, l'ordre des 152
  mots cachés qui restent ; les devinettes du puits, ou des pièces de plus,
  prendront la suite.
- **Des énigmes plus dures** : à plusieurs on est plus fort. L'énigme commune
  se tire aussi parmi les difficiles et les problèmes redoutables (vingt et
  un), qu'un joueur seul rate presque toujours.

Pour les profils seulement, comme aujourd'hui (invariant 8). Aucun avantage de
jeu : un morceau, un mot sont des connaissances.

## Ce qui ne change pas

- **L'invariant 21** : une légende ne part que mot à mot (`phraseVue`). Un mot
  soufflé à plusieurs reste un mot.
- **La phrase et le Divin du moment** : la même chasse, le même ordre
  (`ORDRE_DU_SPHINX`), les phrases dévoilées, « La finir avec le Sphinx », les
  mots inscrits (`inscrire`), « À qui demander », l'annonce d'une phrase
  retrouvée, le QG qui ne dévoile rien.
- **Le secret de la réponse** : rien d'elle ne part avant la fin — ni la
  solution, ni la clé, ni le numéro, ni le lien du livre (le lot 0) —, et
  jamais les réponses acceptées ou qui brûlent.
- **L'habitué** : quatre jours joués sur sept (`JOURS_DE_L_HABITUE`) — à
  revoir sur mesure (la question 5).

## Le déroulé, côté joueur

**1. L'intro, une fois.** La première visite après le passage, le Sphinx le
dit — dans le ton de ses répliques (`DIT`), le prénom à la place de Léa :

> … Psst. *Léa*.
> Je sais tout. Vos petits messages. Mes énigmes qui passent de main en main…
> et mes réponses avec.
> Tu croyais que le Sphinx ne voyait rien ?
> Fort bien. Puisque vous aimez tant partager, je ne vous poserai plus
> qu'*une* énigme. La même pour tous.
> Et je l'ai *déchirée*.
> Voici ton morceau. Les autres sont chez les autres habitués. Seul, tu n'en
> feras rien.
> Rassemblez-la, et je vous soufflerai un mot. À vous tous.

Ensuite, d'une réplique : *« Ton morceau du jour. Les autres t'attendent
quelque part… »* La présentation se passe comme aujourd'hui (`dejaApparu`).

**2. Son morceau.** Le parchemin, déchiré : son morceau en clair (« Morceau 2
sur 4 »), les autres en bandes déchirées, chacune ce qu'on en sait —
« chez Tom et Inès », « chez 3 habitués », « personne encore » —, des prénoms
par `nomsAffiches`, ses amis d'abord, comme « À qui demander ». Dessous : le
champ, « Répondre », ses essais, « Envoyer mon morceau », « Plus tard ».

**3. Ce que le groupe a tenté.** Sous le parchemin, les réponses de chacun,
la plus récente d'abord : « Tom · *la lune* · non », « Inès · *le tonnerre* ·
ça brûle ». Une réponse fausse n'est pas un secret, et elle évite au suivant
de la redire ; « ça brûle » dit au groupe qu'il est près.

**4. Une charade se résout aussi morceau par morceau.** Celui qui tient « mon
premier » peut en donner la syllabe : juste, elle s'écrit sur sa bande, pour
tous (« Mon premier — *chat* — trouvé par Tom »). Le « tout » reste à trouver
ensemble. Les syllabes viennent de la clé du livre (`cle`, « Cher-cher »),
relues à l'aveugle comme les réponses.

**5. La fin, pour tous.** « Exact. » chez qui a répondu ; chez les autres, à
leur prochain accueil, une fois : « Inès l'a dit au Sphinx. Vous étiez 6 :
chacun reçoit le mot. » Le mot vole dans la phrase comme aujourd'hui. La
source, le numéro et le lien du livre paraissent avec la solution.

**6. Le filet.** Chaque jour où il passe sur l'accueil, un habitué reçoit un
morceau de plus, s'il en reste qu'il n'a pas. Seul, il tient toute l'énigme en
trois ou quatre jours ; à plusieurs, dès le premier. « À plusieurs on est plus
fort » se lit dans le temps, et personne n'est bloqué par un absent.

**7. Le parchemin à partager.** « Envoyer mon morceau » ouvre le partage du
téléphone (`navigator.share`) avec une image du morceau — le parchemin, le
Sphinx, « Morceau 2 sur 4 », sans numéro ni source — et le lien de l'appli.
Sans partage possible, « Copier ». Ils le partageront de toute façon :
autant que ce soit beau, et que le lien ramène chez nous.

## Les règles, côté serveur

**L'énigme du moment.** Une à la fois pour tout le serveur, tirée sur une
graine (`commune|<rang>`) parmi les pièces découpées que personne n'a vues en
commun : deux serveurs d'une mise en ligne tirent la même. Elle s'ouvre le
jour qui suit la résolution de la précédente (jour de Paris), et attend sa
fin.

**Les morceaux.** Chaque pièce découpée porte ses morceaux dans la réserve
(`morceaux` : les vers de chacun ; d'une charade, ses définitions ; d'un
problème, ses paragraphes et sa question), écrits à la main et relus à
l'aveugle. Le premier morceau d'un habitué est le moins distribué — à égalité,
sa graine `profil|énigme` — : chaque morceau finit chez plusieurs joueurs. Puis
un de plus chaque jour où il passe.

**Le jugement.** Toute réponse passe par `lireLaReponse` et `jugerLaReponse`,
comme aujourd'hui. Seul qui tient un morceau peut répondre : il a rencontré le
Sphinx. Ses essais : la question 1.

**Le mot.** Résolue, l'énigme choisit **un** mot que personne n'a encore dans
la phrase du Divin du moment — `choisirLeMot` sans le tirage, sur la graine de
l'énigme —, et chaque visite de cette énigme le reçoit (`mot`, le même index).
Les mots de tous, les crédits de l'annonce et « À qui demander » le lisent
tels quels : chaque visite qui le porte est un trouveur. Celui qui le savait
déjà, appris d'un autre, le reçoit aussi : il devient le sien.

**Rien de plus qu'il ne faut à côté des visites.** La visite reste une ligne
de `profile_sphinx` par profil et par énigme (sa clé `jour` devient
`commune:<numéro>`), ses morceaux des lignes à part (`morceau:<numéro>:<rang>`,
rejoignant `LIGNES_A_PART_DU_SPHINX`), ses syllabes de charade de même. L'état
de l'énigme du moment — ouverte quand, résolue quand, par qui — se dérive de
ces lignes et de la graine, comme le Divin du moment se dérive des mots : pas
de colonne neuve (elle coûterait la lecture du schéma à chaque réveil,
`ajouterColonne`). Si la dérivation coûte un aller-retour de plus à l'accueil
(`profil-charge.test.ts`, `missions-charge.test.ts`), une table à elle, écrite
d'un lot avec la visite qui la résout.

**Deux qui répondent juste au même instant** : la première écriture
conditionnelle gagne (`UPDATE … WHERE` l'énigme est encore ouverte) ; l'autre
reçoit la fin comme les autres, sans un mot de plus. Le mot est le même pour
tous : il n'y a rien à départager.

**Les visites d'avant.** Celles encore ouvertes au passage finissent sous leurs
règles (2 en production, remises à plus tard) ; aucune visite seule ne se
pose plus. Le code qui les juge part une fois la dernière close.

## Le découpage de la réserve (le contenu)

- **Les charades (31)** : un morceau par définition (« mon premier »,
  « mon second »…, « mon tout »).
- **Les énigmes en vers** : des 86 pièces en vers, charades comprises, 65 ont
  quatre vers ou plus, 29 en ont six ou plus. Trois ou quatre morceaux d'un ou
  deux vers ; celles qu'un vers suffit à résoudre restent hors du jeu commun.
- **Les problèmes (62)** : le récit en témoignages, la question à part — celui
  qui tient la question sait ce qu'on cherche, les autres ont les données.

**Chaque découpage se juge à l'aveugle** (la chaîne des devinettes du puits,
`server/scripts/puits-devinettes.ts`, son pas `aveugle`) : un joueur simulé
reçoit un morceau seul — il doit échouer —, puis tous — il doit y arriver.
Un découpage qu'un morceau seul résout se refait ou sort.

**Google.** Le texte du recueil de 1858 est sur Wikisource : un vers tapé dans
un moteur de recherche peut retrouver l'énigme entière. À essayer sur une
dizaine de pièces avant de choisir : l'accepter (« le Sphinx sait aussi que vous
fouillez les vieux livres »), ou retoucher la lettre des vers sans leur sens.
Les problèmes, racontés avec nos mots, ne s'y retrouvent pas.

## Les lots

0. **Fait** : le numéro, la page et le lien du livre partent avec la solution
   (`visiteDe`, `problemeVu` ; `sphinx-accueil.test.ts`).
1. **Le contenu** : le découpage de la réserve, son test à l'aveugle, l'essai
   des moteurs de recherche. Aucun code joueur.
2. **Le serveur** : l'énigme du moment, les morceaux, le jugement, le mot à
   tous, la fin dite à chacun ; ses dérivations pures d'abord
   (`sphinx-pur.test.ts` rejoue des mois de jeu, partage compris), puis les
   routes (`sphinx-accueil.test.ts`) ; le QG compte les énigmes communes, leurs
   morceaux et leurs participants.
3. **Les écrans** : l'intro, le parchemin déchiré, ce que le groupe a tenté,
   la fin collective, l'épingle ; `rendu-sphinx.ts` aux tailles de la règle.
4. **Les charades morceau par morceau, et le parchemin à partager.**
5. **Ensuite, si ça prend** : le morceau d'or (un seul l'a), le faux témoin
   (un morceau ment, pour les difficiles), puis les morceaux chiffrés.

Chaque lot met à jour la règle `sphinx.md`, `docs/produit/le-sphinx.md`, la
référence de l'API et `docs/reference/baremes.md` (les mots neufs par jour
cèdent la place aux énigmes par jour) ; la décision s'écrit dans
`docs/architecture/decisions.md` (« L'énigme déchirée »).

## Ce qu'on regardera, un mois après

Les mots par jour, le temps d'une énigme de son ouverture à sa fin, combien
de joueurs par énigme (tenu un morceau, tenté, résolu), qui la résout seul
grâce au filet, si les inscriptions de mots continuent, et si le noyau
grandit.

## Les décisions du propriétaire (le 9 décembre 2026)

« D'accord pour toutes tes recommandations. La 6 on accepte, on part du
principe que les gens vont jouer le jeu. » Donc : trois essais par personne et
par énigme ; chaque réponse fausse visible de tous, avec son prénom ; une
énigme que personne ne résout en sept jours, le Sphinx la reprend et dit sa
réponse, sans mot ce jour-là ; trois morceaux pour une charade et un problème,
trois ou quatre pour une énigme en vers ; les habitués seuls, comme
aujourd'hui ; et les vers restent ceux du livre, même s'ils se retrouvent en
ligne.

## Ce que la construction a précisé

- **Un problème à choisir ne se pose pas en commun** : trois essais chacun,
  à plusieurs, essaieraient toutes ses propositions. Seuls les problèmes à
  nombre se déchirent.
- **Le test à l'aveugle** (lot 1, le 9 décembre 2026) : 107 pièces
  déchirées, 38 qu'un morceau seul résout ; 69 restent en commun, 52 en vers
  et 17 problèmes — moins celles déjà vues de quelqu'un en production.
  Quelques semaines à un ou deux mois de réserve : le livre de 1858 compte
  des centaines de pièces plus longues, qui se déchirent mieux, à ajouter
  ensuite.
- **Un seul mot pour tous** : « La finir avec le Sphinx » ne change plus
  le mot de personne ; une phrase dévoilée se lit (« La lire »).
- **Éteinte en ligne jusqu'au lot 3** (`ENIGME_DECHIREE_EN_LIGNE`) : le
  serveur est prêt et joué au banc, les écrans viennent ensuite.
- **Le lot 3, les écrans, l'allume** : l'intro, le parchemin déchiré, ce que
  le groupe a tenté, la fin dite à chacun, la reprise, l'épingle, et
  « Envoyer mon morceau » en texte (son image reste au lot 4, avec les
  charades morceau par morceau). Regardés au téléphone sur deux pièces
  inventées (`rendu-sphinx.ts`, le cas `dechiree`) : le livre de l'énigme ne
  paraît qu'une fois close — ses deux lignes poussaient les gestes sous le
  Sphinx en 360 × 640. Le Sphinx dit « Inès me l'a dite » plutôt que
  « l'a dit au Sphinx » : c'est lui qui parle.
- **Reste à faire** : le QG ne montre pas encore les énigmes communes (leurs
  morceaux, leurs participants, leur issue) — ses comptes les écartent des
  visites ; l'image du morceau ; plus de pièces du livre à déchirer.

## Les questions au propriétaire

Chacune avec ma recommandation — la maquette la montre.

1. **Les essais** : trois par personne et par énigme (*recommandé* — le jeu
   qu'ils connaissent, et plus on est, plus le groupe en a), ou un compte
   commun à tout le groupe ?
2. **Ce que le groupe a tenté** : chaque réponse fausse visible de tous, avec
   son prénom (*recommandé*), ou seulement leur nombre ?
3. **Une énigme qui résiste** : au bout de sept jours sans être résolue, le
   Sphinx la reprend, dit sa réponse à tous, et pas de mot ce jour-là
   (*recommandé*), ou elle attend sans fin ?
4. **Le nombre de morceaux** : trois pour une charade et un problème, trois ou
   quatre pour une énigme en vers selon ses vers (*recommandé*), ou toujours
   autant que de joueurs actifs ?
5. **Qui reçoit un morceau** : les habitués, quatre jours sur sept, comme
   aujourd'hui (*recommandé* pour la première version, puis mesurer), ou plus
   large — à plusieurs on est plus fort ?
6. **Google** : retoucher la lettre des vers s'ils se retrouvent en ligne, ou
   l'accepter ?
