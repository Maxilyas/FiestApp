// La porte de la campagne : le seul passage du Cabinet de curiosités vers
// `CampagneStore` (la conception du Cabinet, D12 — `docs/architecture/decisions.md`).
//
// Le magasin de la campagne fait près de onze mille lignes, et ses pièges se paient
// sans un bruit : sans
// `reponseEcrite`, une lecture du journal partie avant elle passait pour
// fraîche ; sans `crediter`, la bonne réponse ne payait son expérience qu'à la
// suivante. Le Cabinet ne l'importe donc pas : il reçoit cette porte
// (`CampagneStore.porte()`), des fermetures sur ses privés, où le rituel d'une
// réponse tient en une fonction (`ecrireDesReponses`). Et la campagne ne
// connaît du Cabinet que trois crochets, déclarés ici : ce qu'il ajoute à son
// réveil et à ses paliers, et la base prête (`baseRenouvelee`). Un autre, parti
// le 16 novembre 2026 avec l'Expédition, disait à sa page qu'une expédition
// partait ou finissait ; rien ne s'en rapportait — la migration des œuvres, le
// propriétaire l'a abandonnée le 25 octobre 2026 (chacun commence son musée à
// zéro). Ce fichier n'importe que des types : le Cabinet le lit sans tirer la
// campagne.
import type { InStatement, ResultSet, Row } from '@libsql/client'
import type { Client } from './distante'
import type { QuestionDeLaBase } from './baseCampagne'
import type { JournalDesReponses } from './journalDesReponses'
import type { Recompenses } from './campagne'
import type { MesureDUneQuestion } from '../../../shared/campagne'
import type { Categorie } from '../../../shared/categories'
import type { DivinDescendu } from '../../../shared/divins'
import type { EvenementDeLaFrise } from '../../../shared/frise'
import type { RIEN_DU_CABINET, StatsDeCampagne } from '../../../shared/profil'

export interface PorteDeLaCampagne {
  /** La base permanente, le client de la campagne : un geste du Cabinet qui ne juge rien s'y écrit seul, d'un lot. */
  readonly client: Client
  /** L'heure de la campagne — `maintenantDuJour`, que le banc règle : jamais `Date.now()` au Cabinet (invariant 6). */
  maintenant(): number
  /**
   * Le verrou du profil, celui de toute la campagne : un geste du Cabinet et
   * une réponse de série ne se croisent jamais. Le Cabinet le prend pour tout
   * son geste ; rien d'autre de la porte ne le prend — sous lui, on
   * l'attendrait soi-même.
   */
  avecVerrou<T>(profileId: string, travail: () => Promise<T>): Promise<T>
  /** Les questions que la campagne peut poser, gardées par identité : les tas du Cabinet s'y accrochent (`WeakMap`). */
  jouables(): Promise<readonly QuestionDeLaBase[]>
  /** La mesure des difficultés qu'il y a, même périmée : seule la première du réveil s'attend (règle `campagne.md`). */
  mesures(): Promise<ReadonlyMap<string, MesureDUneQuestion>>
  /** Chaque jouable par son identifiant, rangée une fois par liste. */
  parIdDe(jouables: readonly QuestionDeLaBase[]): ReadonlyMap<string, QuestionDeLaBase>
  /** Les jouables d'une catégorie, rangées une fois par liste. */
  deLaCategorie(jouables: readonly QuestionDeLaBase[], categorie: Categorie): readonly QuestionDeLaBase[]
  /**
   * Ces deux tables d'une liste neuve rangées en tranches, une par tour de boucle : les tas du Cabinet les demandent
   * avant leur première étape, qui les rangeait d'une traite (`CampagneStore.preparerLesTables`). Ne rejette pas.
   */
  preparerLesTables(jouables: readonly QuestionDeLaBase[]): Promise<void>
  /** Les événements des frises que ces jouables datent (`evenementsDeLaBase`), gardés avec elles. */
  evenementsDe(jouables: readonly QuestionDeLaBase[]): readonly EvenementDeLaFrise[]
  /**
   * Un lot de lectures, et le journal des réponses rattrapé au bout, dans le
   * même aller-retour. Sans lecture, le journal seul : rien à relire si une
   * lecture est partie après la dernière réponse que ce serveur a écrite — le
   * tirage d'un départ ne paie alors rien —, un aller-retour sinon.
   */
  lireAvecLeJournal(lot: InStatement[]): Promise<{ lus: ResultSet[]; journal: JournalDesReponses }>
  /**
   * Le rituel d'une réponse de campagne, dans l'ordre de `repondre` : le lot
   * — et au bout, à la fin d'une
   * partie qui a des justes, les lectures de son expérience —, la réponse
   * écrite numérotée (`reponseEcrite`) ; puis, à la fin seulement et si le lot
   * l'a écrite (`FinDUnePartie.ecrite`), son expérience créditée une fois pour
   * toute la partie, ce que le Cabinet y range avant les paliers (ses gardiens,
   * `avantLesPaliers`), ses paliers de la campagne (`recompenser` : Le
   * Marathonien…), le compagnon qui grandit. Sous le verrou du profil, que le
   * Cabinet tient. Un lot refusé remonte tel quel : écrit ou non, on ne le sait
   * pas — le Cabinet oublie sa partie gardée, la base fait foi, et le journal
   * se relira. Ce qui suit le lot ne fait jamais échouer la réponse, déjà
   * rangée : chaque pas qui tombe se dit au journal du serveur, et le suivant
   * passe quand même.
   */
  ecrireDesReponses(profileId: string, lot: readonly InStatement[], fin?: FinDUnePartie): Promise<ReponsesEcrites>
  /** Le compagnon de sa niche, que la ligne d'une réponse retient (`campagne_reponses.compagnon`) ; null sans compagnon. */
  compagnonDeLaNiche(profileId: string): string | null
  /**
   * Les paliers de la campagne qu'il vient d'atteindre hors d'une fin de partie
   * — une traversée qui finit, que L'Explorateur et les pistes de fond du
   * Cabinet comptent (le 1er et le 4 novembre 2026) —, rangés sous elle
   * (`cleDeSerie`) comme ceux d'une fin de partie, de la même règle (`statsDe`,
   * ses champs du Cabinet compris), puis La Légende, que leur expérience fait
   * juger. Rend les clés neuves. Sans elle, son palier attendait la fin de la
   * partie suivante : la traversée se gagne au choix du légendaire, après sa
   * dernière épreuve, et se perd à la conclusion de l'épreuve qui la décide.
   */
  accorderLesPaliers(profileId: string, sous: string): Promise<string[]>
  /**
   * Les exploits d'une traversée (le 4 novembre 2026), rangés sous elle (`cleDeSerie`) comme ses paliers — un haut
   * fait qui se regagne, une traversée au plus chacun : la clé de son rangement le garde —, payés dans la ligne des
   * paliers, puis La Légende jugée. Rend les clés neuves. La clé d'un rangement de campagne vit chez la campagne :
   * le Cabinet ne la recopie pas.
   */
  rangerDesExploits(profileId: string, sous: string, cles: readonly string[], quand: number): Promise<string[]>
  /**
   * Une traversée vient d'être gagnée (le 21 novembre 2026) : le Cabinet en dit des faits (`TraverseeGagnee`), et ce
   * qu'elle fait descendre se juge de l'autre côté — les règles des Divins vivent dans `core/divins.ts`, que le Cabinet
   * ne tire pas, même de proche en proche (`cabinet-catalogue.test.ts`). Rangé sous elle (`cleDeSerie`), une fois par
   * profil ; rend ce qui vient de descendre, avec son récit, pour son seul joueur — l'écran de sa fin le lui dit.
   */
  traverseeGagnee(profileId: string, sous: string, faits: TraverseeGagnee, quand: number): Promise<DivinDescendu[]>
  /** La base, ses mesures, ses tirages et le journal lus en fond, une fois par processus : la page du Cabinet la lance comme l'accueil. */
  prechauffer(): void
  /**
   * Le secret du Cabinet, tiré au premier réveil et relu à chacun dans le
   * premier lot de la campagne (`CeQueLeReveilAjoute.secret`) : la graine de la
   * visite du jour en dérive, au serveur seul. Une campagne ouverte sans lui le
   * refuse — une erreur de branchement, pas un refus à dire au joueur.
   */
  secretDuCabinet(): string
}

/**
 * Ce que le Cabinet dit d'une traversée gagnée : des faits, sans un seuil ni une règle. Combien de traversées il a
 * gagnées ce jour de Paris, celle-ci comprise.
 */
export interface TraverseeGagnee {
  gagneesCeJour: number
}

/** La fin d'une partie, pour le rituel (`ecrireDesReponses`) : ce qu'il faut créditer et ranger une fois les réponses écrites. */
export interface FinDUnePartie {
  /** La partie (`campagne_series.id`) : ses paliers se rangent sous elle (`cleDeSerie`). */
  serieId: string
  /** L'heure de sa fin, celle des paliers rangés. */
  quand: number
  /**
   * L'heure de chacune de ses pièces justes (`repondue_le`), dans l'ordre :
   * ce que chacune rapporte se lit au rang qu'elle a dans son jour de Paris
   * (double parmi les vingt premières). Vide, rien à créditer : la ligne
   * d'expérience ne change pas, et ne coûte pas un aller-retour.
   */
  justes: readonly number[]
  /**
   * Le lot a-t-il écrit la fin ? Lu sur ce qu'il a rendu (`lus`) — la ligne du
   * geste qui le garde (D9), son `rowsAffected` —, que la porte ne sait pas
   * lire : elle ne connaît pas le lot. Faux, le rang était déjà pris — l'autre
   * serveur d'une mise en ligne qui tenait encore la partie, un double
   * toucher — et rien ne s'est écrit : rien ne se crédite, ne se range ni ne
   * grandit, la fin écrite ailleurs l'a fait. Sans cette question, le serveur
   * qui perd réécrivait la ligne d'expérience, relisait `statsDe` et rangeait
   * des paliers qu'il annonçait dans une réponse que le Cabinet jette.
   */
  ecrite(lus: readonly ResultSet[]): boolean
  /**
   * Ce que le Cabinet range entre l'expérience et les paliers : la
   * réconciliation de ses gardiens, la saison, la luciole (sa conception,
   * § 2.6). Ici et pas après la porte : le compagnon grandit en dernier, et la
   * campagne ne connaît pas les gardiens. Ce qui y tombe se dit au journal
   * sans faire tomber la fin : la page suivante réconcilie.
   */
  avantLesPaliers?(): Promise<void>
}

export interface ReponsesEcrites {
  /** Ce que le lot a lu, une entrée par instruction, dans son ordre — sans les lectures de l'expérience. */
  lus: ResultSet[]
  /**
   * L'expérience de chaque pièce juste, dans l'ordre de `FinDUnePartie.justes` ;
   * vide hors de la fin et quand le lot ne l'a pas écrite, zéro si la base a
   * refusé la ligne — la bonne réponse suivante la réécrira.
   */
  xp: number[]
  /** Ce que la fin fait tomber — les paliers de la campagne — et les légendaires que ça ouvre ; vide hors de la fin, ou si elle ne s'est pas écrite. */
  recompenses: Recompenses
}

/**
 * Ce que le Cabinet ajoute au réveil de la campagne (`CampagneStore.init`),
 * dans son **premier** lot : un réveil de l'hébergeur ne paie pas un
 * aller-retour de plus pour lui (`porte-de-la-campagne.test.ts`,
 * `demarrage.test.ts`).
 */
export interface CeQueLeReveilAjoute {
  /** Ses tables (`CREATE TABLE IF NOT EXISTS`), créées avec celles de la campagne. */
  tablesEnPlus?: readonly string[]
  /**
   * Ce qu'un magasin relit de ses propres tables au réveil, dans ce même lot,
   * après leur création : le puits y reprend sa mémoire (`puits_comptes`), sans
   * un aller-retour de plus avant que le port s'ouvre. Chaque lecture ne nomme
   * que des colonnes nées avec sa table — une colonne venue après n'existe pas
   * encore dans ce lot, et le ferait échouer tout entier.
   */
  lecturesEnPlus?: readonly { sql: string; recevoir: (lignes: readonly Row[]) => void }[]
  /**
   * Ses colonnes de `campagne_series`, ajoutées par `ajouterColonne` après
   * celles de la campagne, dont le schéma de la table est déjà lu (`schemaDe`,
   * gardé par client) : un réveil ordinaire n'en paie rien, le premier son
   * seul `ALTER`.
   */
  colonnesEnPlus?: readonly (readonly [colonne: string, type: string])[]
  /**
   * Ses colonnes venues après ses propres tables (`cabinet_traversees.resume`, le 4 novembre 2026) : leur schéma se lit
   * dans le premier lot (`pragma_table_info`), et seul le réveil qui ne les y trouve pas paie l'`ALTER`
   * (`ajouterColonne`). Lu par `ajouterColonne` seul, le schéma d'une table que la campagne ne lit pas coûtait un
   * aller-retour de plus à chaque réveil (`porte-de-la-campagne.test.ts`).
   */
  colonnesDeSesTables?: readonly (readonly [table: string, colonne: string, type: string])[]
  /**
   * La clé, dans `campagne_meta`, d'un secret que le premier réveil tire et
   * que chacun relit (`INSERT … ON CONFLICT DO NOTHING`, puis sa lecture) :
   * deux serveurs pendant une mise en ligne, un redémarrage, le même secret.
   */
  secret?: string
}

/**
 * Les champs de `StatsDeCampagne` que le Cabinet compte, et que la campagne ne
 * compte pas : ses traversées gagnées, que L'Explorateur lit depuis le
 * 1er novembre 2026 (ses salles complètes, du 26 octobre jusque-là), et depuis
 * le 4 novembre 2026 ce que ses pistes de fond comptent — ses épreuves jeu par
 * jeu, ses gardiens, son or, ses épreuves parfaites, ses victoires d'affilée
 * (`RIEN_DU_CABINET`). `statsDe` leur pose leur défaut avant de les étaler : un
 * serveur où le Cabinet est fermé ne branche pas le crochet, et n'en compte
 * aucune.
 */
export type ChampsDuCabinet = keyof typeof RIEN_DU_CABINET

/**
 * Ce que le Cabinet tire de ses lectures pour les paliers : ses champs, jamais
 * un de ceux que la campagne compte. Rendus par erreur, un `justes` ou des
 * `expertes` changeraient en silence Le Marathonien ou L'Érudit de tout
 * le monde : le typage les refuse, et `statsDe` étale ses comptes par-dessus.
 */
export type StatsDuCabinet = Partial<Pick<StatsDeCampagne, ChampsDuCabinet>> & { readonly [K in Exclude<keyof StatsDeCampagne, ChampsDuCabinet>]?: never }

/**
 * Ce que le Cabinet ajoute aux paliers de la campagne (`statsDe`, lu à chaque
 * fin de partie et à chaque page du profil) : ses lectures dans le même lot,
 * jamais une requête à part, et ce qu'il en tire.
 */
export interface StatsEnPlus {
  lectures(profileId: string): InStatement[]
  /** Ce que disent ses lectures, dans leur ordre : ses champs, ajoutés à ce que la campagne a compté. */
  lire(lus: readonly ResultSet[]): StatsDuCabinet
}

