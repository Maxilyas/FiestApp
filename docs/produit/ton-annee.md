# Ton année

> La rétrospective de l'année d'un joueur, à la façon de Spotify : des écrans
> en histoires au téléphone, ses chiffres de toute l'année dans tous les
> modes, et sa personnalité de joueur, révélée avec la part des joueurs qui
> l'ont. Pour tout le monde ; le code n'arrive qu'en fin de page.

## Pour qui, et quand

Pour chaque joueur qui a un profil : un invité anonyme n'a pas d'année. La
page, `/annee`, **s'ouvre quand l'administrateur le décide** : elle naît
« bientôt disponible » dans la maintenance du QG, l'administrateur et ses
testeurs la voient en avant-première, puis il l'ouvre à tous, et la referme
une fois l'année passée ([Administrer](../guides/administrer.md)). Du
1er décembre au 31 janvier, elle montre l'année de décembre.

**Annoncée, puis discrète** : tant qu'il ne l'a pas ouverte, l'accueil de
chaque joueur l'annonce en bandeau, à la place d'« À la une » — « Ton année
2026 est prête », « Voir mon année ». Une fois vue, sur n'importe lequel de
ses appareils, le bandeau ne revient plus : un lien « Revoir ton année »
reste en tête de « Ma carrière ».

## Les écrans

Une histoire par écran, qui avance seule ; toucher à droite avance, à gauche
revient, appuyer met en pause, glisser et les flèches du clavier aussi. Un
écran n'existe que s'il a de quoi se remplir : une joueuse du seul quiz du
jour en a cinq, pas douze écrans à zéro.

| L'écran | Ce qu'il dit |
|---|---|
| L'ouverture | son avatar, depuis quand il joue, combien de jours |
| Le grand chiffre | les questions répondues dans l'année, mode par mode, la part des joueurs qui en ont répondu moins, et la plus grosse borne ronde de bonnes réponses franchie |
| Tes soirées | combien, mois par mois, les quiz gagnés et les podiums, « ton QG » — l'hôte chez qui il a le plus joué —, la plus grande |
| Ton réflexe | sa bonne réponse la plus rapide et sa question, son réflexe moyen, ses réponses seconde par seconde |
| Ta reine, ta bête noire | la catégorie la plus et la moins réussie aux QCM, et le progrès de l'une d'un mois à l'autre |
| Ton coup de génie | la question qu'il a trouvée quand presque toute la salle l'a ratée — et le piège de l'année, l'inverse |
| Ton quiz du jour | ses jours joués en carte de chaleur, sa plus longue série, son heure et son jour préférés |
| Ton adversaire | l'adversaire de duel le plus fréquent, le score, et sa plus haute cote |
| Ton acolyte | le joueur à profil croisé le plus souvent en soirée, leurs podiums côte à côte |
| Ta collection | ses avatars et ses légendaires, son compagnon, ses confettis dépensés et son plus bel achat |
| Ta personnalité | plus bas |
| Le récap | l'affiche à partager |

Une précision ne compte que les QCM ; rien n'y dit un Divin.

## La personnalité

Trente-cinq personnalités, chacune une chose ou une bête — La Chouette pour
qui joue la nuit, L'Éclair pour le réflexe, Le Métronome pour la série, La
Licorne pour les coups de génie, Le Parchemin pour l'Histoire… — : son trait
le plus fort donne le nom, le suivant un adjectif (« La Chouette
foudroyante »), plusieurs centaines de combinaisons. Quatre traits très forts
à la fois font une Comète ; sans trait qui ressorte, un Caméléon, ou une Jeune
Pousse pour qui commence. Aucune ne dit le genre de qui la porte.

**Combien de joueurs te ressemblent ?** Une barre part de 100 % et descend,
de plus en plus lentement, en allumant au passage les paliers — Commune,
Peu commune, Rare, Épique, Légendaire —, et s'arrête sur la part des joueurs
de l'année qui ont la même. La rareté tombe alors, et ses effets grandissent
avec elle : une lueur, un reflet, des paillettes d'or, un reflet
holographique, des rayons et des confettis, et pour la seule personne qui
l'a, une couronne — « Unique ». Sous dix joueurs dans l'année, rien ne se
compare. Sous « moins de mouvement », tout est posé d'emblée.

## L'affiche à partager

Le dernier écran dessine une image au format d'une story — son avatar, son
année, sa personnalité et sa rareté, six chiffres — et la partage comme une
image, ou l'enregistre là où le téléphone ne partage pas de fichier.

## Ce qu'elle ne fait pas

Elle ne rapporte rien — ni expérience, ni confettis, ni trophée — et n'a pas
de version pour l'animateur (les choix du propriétaire, le 7 décembre 2026).

## Comment c'est construit

Le contrat et les personnalités sont purs, dans `shared/annee.ts`. Le serveur
(`server/src/core/annee.ts`, ses routes dans `server/src/annee.ts`) lit les
traits de tous les joueurs de l'année en quelques lectures groupées, à la
demande et gardées six heures, puis l'année d'un joueur pour lui seul ; rien
ne s'écrit en base, sauf l'annonce vue. La page vit dans
`client/src/views/AnneeApp.tsx` et `client/src/views/annee/`. La maquette, les
choix et le plan : `retours/2026-12-07/retrospective/`. Les seuils des
personnalités et de la rareté : [Les barèmes](../reference/baremes.md).
