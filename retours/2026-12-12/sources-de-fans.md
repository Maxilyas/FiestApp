# Sources de matière de fans pour un quiz francophone — rapport

## Limites de l'enquête (à lire d'abord)
Le réseau de la session ne résout que quelques hôtes. Une seule page a pu être ouverte en direct : https://www.wikidata.org/wiki/Wikidata:Licensing. Tous les autres hôtes visés ont échoué (ENOTFOUND) : opentdb.com, the-trivia-api.com, fandom.com, en.wikipedia.org, musicbrainz.org, huggingface.co, jetpunk.com, sporcle.com, creativecommons.org, themoviedb.org. Je n'ai rien contourné. Aucun échantillon de 20 questions n'a donc pu être lu.
Le reste vient de la recherche web, qui ne rend que des extraits résumés (citations de pages, pas les pages). Légende : **[V]** = lu en direct ; **[S]** = vu dans un extrait de recherche, à re-lire à la source ; **[M]** = de mémoire, non vérifié. Aucune conclusion ci-dessous n'est un avis juridique.
Pour aller plus loin il faudrait autoriser : opentdb.com, the-trivia-api.com, *.fandom.com, fr.wikipedia.org, query.wikidata.org, musicbrainz.org, huggingface.co, github.com, themoviedb.org, anilist.co, sporcle.com, jetpunk.com.

## A. Jeux de questions sous licence ouverte

| Source | Adresse | Langue / volume | Licence (statut) | Ce qu'elle impose | Qualité |
|---|---|---|---|---|---|
| Open Trivia Database | opentdb.com/api_config.php | Anglais surtout ; ~4 000-5 000 questions validées, 24 catégories [M] ; API JSON | CC BY-SA 4.0, « toutes les données de l'API » [S, via la page api_config] | Attribution + partage à l'identique des adaptations | Non échantillonnée. Culture générale anglo-saxonne, peu de fans francophones. Peu de pop-culture fine [M] |
| The Trivia API | the-trivia-api.com | Anglais ; ~10 000+ [M] | CC BY-NC 4.0 selon la FAQ officielle [S] ; offre commerciale payante selon un annuaire tiers [S] | Attribution, pas d'usage commercial | Non échantillonnée |
| OpenQuizzDB (francophone) | non retrouvé | Ma recherche ne l'a localisé nulle part | **Inconnue** | Je n'ai pas pu confirmer qu'il existe sous ce nom ni sa licence. Ne pas le supposer | — |
| Open-trivia-database (el-cms) | github.com/el-cms/Open-trivia-database | Dossiers par langue, JSON, processus de validation [S] | Non lue | À lire dans le dépôt | Inconnue |
| Questions civiques (data.gouv.fr) | data.gouv.fr/datasets/69b829417a44a07a367ef799 | Français, QCM officiels du carte de résident, JSON | Licence Ouverte 2.0 Etalab [S] : attribution exigée, réutilisation libre | Attribution | Hors sujet fan, utile comme modèle de licence |
| Jeux sur Hugging Face / Kaggle | huggingface.co/datasets, kaggle.com | Aucun jeu francophone de pop-culture identifié | Non lu | — | Souvent traduits automatiquement ou scrapés de sites propriétaires : licence déclarée non fiable [M] |

Constat : je n'ai trouvé aucun grand jeu de questions francophone de fans réellement sous licence ouverte. La famille A est pauvre pour ce besoin. Les jeux anglais (CC BY-SA ou BY-NC) exigent traduction et vérification, et la contamination par des sources protégées est possible [M].

## B. Sources de faits sous licence ouverte

| Source | Licence / conditions | Accès | Richesse « fan » |
|---|---|---|---|
| Wikidata | **CC0** pour données structurées (principal, propriétés, lexèmes, schémas) ; autres espaces de noms CC BY-SA 4.0 [V : wikidata.org/wiki/Wikidata:Licensing] | Dump JSON complet, SPARQL (query.wikidata.org, limites de temps), API | Excellent pour dates, réalisateurs, casts, personnages, pays, titres traduits. Faible en répliques et anecdotes. Libellés français inégaux [M] |
| Wikipédia (fr) | Texte CC BY-SA et GFDL ; reprise : mention de licence + lien, adaptations sous CC BY-SA [S : extraits de la politique de réutilisation] ; images à part | Dumps, API REST | Très riche : intrigues, personnages secondaires, tournage, accueil. Fiable mais à reformuler |
| Wikis Fandom (Disney, Marvel, HP, One Piece, Naruto, Zelda, Pokémon…) | Texte CC BY-SA 3.0 par défaut ; quelques wikis rachetés ont gardé CC BY-NC ; **médias présumés protégés** ; discussions et chat exclus [S : fandom.com/Licensing, community.fandom.com/wiki/Help:Licensing] | Pages web, API MediaWiki par wiki, dumps par wiki (« Statistiques » du wiki) [M] | Le plus riche en détails de fan : répliques, épisodes, chapitres, objets. Licence à vérifier wiki par wiki |
| Autres wikis de fans (Wikia indépendants, Gamepedia/Fandom, wikis auto-hébergés) | Variable : à lire sur chaque wiki | MediaWiki | Souvent excellents (Zelda Wiki, Bulbapedia : CC BY-NC-SA [M]) |
| TMDB | **Pas d'usage commercial sans accord écrit** ; usage non commercial gratuit avec mention « This product uses the TMDB API but is not endorsed or certified by TMDB » ; restrictions sur la mise en cache [S : themoviedb.org/api-terms-of-use, developer.themoviedb.org/docs/faq] | API (clé) | Synopsis, casts, tagline en fr. Pas de répliques |
| IMDb | Jeux de données « non commerciaux » seulement [M, non vérifié] | TSV | Titres, notes, équipes. Peu de contenu |
| MusicBrainz | Données de base en CC0, données supplémentaires en CC BY-NC-SA [M, page non ouverte] | Dumps, API | Discographies, dates : très bon pour la musique |
| IGDB | Conditions Twitch, API gratuite sous conditions [M] | API | Jeux : dates, plateformes, séries |
| AniList / MyAnimeList | Non vérifié. API publiques avec conditions propres [M] | GraphQL / API | Animés et mangas : épisodes, personnages |
| TVmaze | Données CC BY-SA [M] | API | Séries : épisodes, casts |

Règle pratique : un fait (date, nom, résultat) n'est pas protégeable en lui-même [M, principe général, pas un avis]. Prendre le fait, écrire sa propre question, évite d'hériter du partage à l'identique. Citer la source reste de bon ton.

## C. Sites de quiz communautaires propriétaires

| Site | Conditions sur la réutilisation | Ce qu'on peut en tirer sans copier |
|---|---|---|
| Sporcle | Copie, redistribution ou œuvre dérivée de son contenu interdite sans accord écrit (CGU du 5 sept. 2024) [S : sporcle.com/privacy] | Classement de popularité : rubrique Harry Potter ≈ 18 329 quiz et 146 069 573 parties [S : sporcle.com/games/subcategory/harrypotter] |
| JetPunk | Les quiz appartiennent à leurs auteurs ; un article du blog décrit des copies retirées ailleurs [S]. CGU non lues | Nombre de tentatives et score moyen par quiz (ex. un quiz HP : 136 tentatives, 73,3 %) [S]. Beaucoup de quiz en français (HP, Poudlard, etc.) |
| FunTrivia | CGU présentes, non lues [S] | Nombre de parties et score moyen par quiz |
| quizz.biz, Quizity, Kahoot, Quizlet, forums | **Non vérifiés** : la recherche n'a rien rendu pour quizz.biz ; autres hôtes bloqués | — |

Usage prudent : lire les titres, les volumes de parties et les scores moyens pour mesurer l'appétit et la difficulté. Ne pas recopier de questions, même reformulées de près.

## Classement des thèmes par appétit francophone (30)
Je n'ai trouvé de chiffres que pour Harry Potter (Sporcle, mondial et anglophone). Le classement ci-dessous est donc **une estimation, non appuyée par des chiffres francophones** : il demande un relevé sur Sporcle/JetPunk/quizz.biz une fois ces hôtes accessibles.
1 Harry Potter (seul chiffre trouvé : 18 329 quiz Sporcle) · 2 Disney · 3 Pixar · 4 Marvel/MCU · 5 Star Wars · 6 Pokémon · 7 One Piece · 8 Naruto · 9 Dragon Ball · 10 Seigneur des anneaux · 11 Mario/Nintendo · 12 Zelda · 13 Friends · 14 Game of Thrones · 15 Cinéma français (comédies cultes) · 16 Séries françaises/téléréalité · 17 Musique (chanson française, pop) · 18 Football · 19 Jeux vidéo généralistes (Minecraft, Fortnite) · 20 Rap français · 21 Studio Ghibli · 22 L'Attaque des Titans/My Hero Academia · 23 The Simpsons/animation adulte · 24 Netflix (Stranger Things, Squid Game) · 25 Cinéma d'horreur/Hitchcock · 26 Harry Potter spin-offs / Animaux fantastiques · 27 Eurovision · 28 Jeux olympiques · 29 Cuisine/marques · 30 Histoire pop (rois, Révolution) 
Ordre fondé sur mon jugement, pas sur des mesures. Seul Harry Potter est étayé.

## Fiche des 15 thèmes les plus prometteurs
Estimations prudentes, sans comptage réel. « Questions » = ce qu'une chaîne de rédaction à partir des faits pourrait raisonnablement produire.

| Thème | Meilleure source de faits | Jeu ouvert | Estimation |
|---|---|---|---|
| Harry Potter | Wiki Fandom HP (CC BY-SA), Wikipédia fr | Aucun connu | 2-4 000 |
| Disney | Wikidata (films, dates, doubleurs), Wikipédia fr, Fandom Disney | Aucun | 2-3 000 |
| Pixar | Wikidata, Wikipédia fr, Fandom Pixar | Aucun | 500-1 000 |
| Marvel/MCU | Fandom Marvel / MCU, Wikidata | Aucun | 2-4 000 |
| Star Wars | Wookieepedia (Fandom), Wikidata | Aucun | 2-4 000 |
| Pokémon | Bulbapedia (licence à lire, [M] BY-NC-SA), Wikidata (espèces), Poképédia | Aucun | 2-5 000 |
| One Piece | Wiki Fandom One Piece, AniList | Aucun | 2-4 000 |
| Naruto | Fandom Naruto | Aucun | 1-3 000 |
| Dragon Ball | Fandom Dragon Ball | Aucun | 1-2 000 |
| Seigneur des anneaux | Wiki Tolkien Gateway / Fandom, Wikipédia | Aucun | 1-2 000 |
| Mario/Nintendo | Mario Wiki (licence à lire), Wikidata | Aucun | 1-2 000 |
| Zelda | Zelda Wiki (licence à lire), Wikidata | Aucun | 1-2 000 |
| Séries télé | TVmaze (BY-SA [M]), Wikidata, Wikipédia fr | Aucun | 3-6 000 |
| Cinéma | Wikidata, Wikipédia fr, TMDB (non commercial seulement) | Aucun | 5-10 000 |
| Musique | MusicBrainz (à relire), Wikidata | Aucun | 3-6 000 |

Le facteur limitant est le temps de rédaction et de relecture, pas la matière.

## Pièges
- **Traduction automatique** : les jeux anglais traduits donnent des noms de personnages faux (noms français officiels différents : Poudlard, Dumbledore) et des jeux de mots détruits [M].
- **Erreurs fréquentes** : réponses discutables, orthographes de noms propres, questions « qui a dit » mal attribuées, canon vs. non-canon (Star Wars Légendes) [M].
- **Contenu daté** : sorties récentes, records sportifs, « dernier film » périmés ; prévoir une date d'établissement par question.
- **Doublons** : les mêmes questions classiques circulent entre sources ; dédoublonner avant import.
- **Partage à l'identique (CC BY-SA)** : une adaptation de contenu BY-SA doit être redistribuée sous BY-SA avec attribution. Pour une application auto-hébergée qui redistribue les questions (partage de quiz entre animateurs, export), cela signifie que les questions dérivées d'un texte BY-SA devraient rester sous BY-SA et que l'attribution doit voyager avec elles. Un fait pris seul puis reformulé dans une question propre n'est plus une copie du texte, ce qui évite la question ; ceci est un constat sur le texte des licences et non un avis. Les licences BY-NC (Trivia API, certains wikis, TMDB) sont incompatibles avec un usage commercial.
- **Licence « page web » ≠ licence « média »** : Fandom présume protégés les images et vidéos ; ne pas importer d'images.
- **Citations de répliques** : les répliques de films et séries restent protégées par le droit d'auteur de l'œuvre ; une question qui cite une phrase très courte est plus prudente que celle qui recopie un dialogue [M].

## Conclusion
Voie la plus sûre et productive : (1) Wikidata (CC0) pour les faits structurés, en bloc, sans contrainte de partage ; (2) Wikipédia fr et les wikis de fans Fandom pour le détail, en lisant les faits et en écrivant ses propres questions (le dépôt dispose déjà de la voie Wikidata, `server/scripts/faits-wikidata.ts`) ; (3) jouer les sites propriétaires comme thermomètre de popularité seulement ; (4) ne pas compter sur les jeux de questions ouverts, rares, anglophones et sous BY-SA ou BY-NC. Prochaine étape : autoriser les hôtes cités plus haut pour vérifier à la source les licences marquées [S] et [M], et relever de vrais chiffres de popularité francophone.
