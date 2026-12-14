import { createHash } from 'node:crypto'
import type { InStatement } from '@libsql/client'
import { lancerDeLaComposee } from '../../../shared/cabinet/jeux/filetEnDeuxTemps'
import { deplier, estDuCabinet, idDuTableau } from '../../../shared/cabinet/pieces'
import { deplieePourLeCabinet, vuesDuCabinet } from '../../../shared/cabinet/vues'
import { NIVEAUX, bitDuMode, type Niveau } from '../../../shared/campagne'
import type { AssautLu, ReponseDeLAssaut } from '../../../shared/invasion'
import { horsDeLaBase } from '../../../shared/horsDeLaBase'
import { jourDe } from '../../../shared/jour'
import { apresUnPassage, type SuiviDeRevision } from '../../../shared/revision'
import { QUESTIONS_D_UNE_TRANCHE, type CalculEnTranches } from '../../../shared/tranches'
import { questionsDuTableau } from './details'

// Le journal des réponses de campagne, gardé en mémoire et lu par différence.
//
// Turso compte au quota chaque ligne qu'une requête parcourt, pas celles
// qu'elle rend : 500 millions par mois, 333 déjà lus le 22 octobre 2026, sur
// une base de vingt-deux mille réponses. Chaque lecture relisait toute une
// histoire — la mesure des difficultés, 172 000 lignes toutes les dix minutes
// d'activité (et 3,2 s chez Turso, sur le chemin du duel qui la trouvait
// périmée) ; le modèle du savoir, 87 000 à chaque ajustement ; l'expérience
// d'un fidèle, 12 000 à chaque bonne réponse ; ses écussons, ce qu'il a vu,
// ses premières réponses, ses missions, à chaque page ; son carnet, 14 000 à
// chaque accueil du plus assidu. Le coût de chaque page grandissait avec
// l'histoire, et celui de la journée avec son carré.
//
// Une réponse ne change jamais — `oublierProfil` seul en efface —, et son
// `rowid` ne fait que croître : le journal lit une fois ce qui est écrit,
// puis seulement ce qui est arrivé depuis le plus grand qu'il a lu
// (`lectureDuJournal`), dans le lot de la requête qui en a besoin. Ce qu'il
// garde sont les dérivations mêmes que relisaient les requêtes d'avant —
// chacune avec ses filtres, `journal-des-reponses.test.ts` les compare au
// SQL d'avant sur une base au hasard —, sauf ce qu'il a vu, qui y ajoute les
// questions de la base qu'une pièce du Cabinet a montrées (`vuesDe`) : le
// même test le compare au SQL d'avant, déplié. Rien de ce qu'il en tire ne s'écrit :
// il se relit en entier au démarrage — de ses tranches gardées, plus bas —,
// et une règle changée vaut toujours pour tout ce qui a été joué.

const HEURE_MS = 3600_000

/**
 * Ce que le journal garde des réponses récentes, une à une : de quoi juger
 * les missions (`activiteDepuis`), qui remontent au lundi d'il y a deux
 * semaines — treize jours et demi au plus. Au-delà, la requête d'avant.
 */
export const FENETRE_DES_RECENTES_MS = 16 * 24 * HEURE_MS

/**
 * Combien de réponses une lecture du journal rapporte au plus : la première
 * le relit par tranches, chacune décodée à son tour de boucle — deux mille
 * réponses font 300 Ko de texte, quelques millisecondes à décoder.
 */
export const REPONSES_PAR_LECTURE = 2000

/** Une réponse telle que le journal la lit : ce que chaque lecture d'avant prenait dans sa ligne et dans sa série. */
export interface ReponseDuJournal {
  /** Son `rowid` : la lecture suivante part du plus grand lu. */
  n: number
  /** Le profil de sa série ; null quand la série n'existe plus (une réponse écrite à la main, dans un test). */
  qui: string | null
  serie: string
  question: string
  juste: boolean
  le: number
  /** Un choix donné (`choix IS NOT NULL`) : sans, le temps a fini la question. */
  repondue: boolean
  /** Un joker de l'expédition l'a aidée, ou une autre forme l'a posée (`joker`, `forme`). */
  aidee: boolean
  /** Lesquels : le carnet tient pour ratée une réponse qu'une carte du second essai a aidée, et écarte un vrai ou faux trouvé. */
  joker: string | null
  forme: string | null
  mode: string | null
  commencee: number | null
  /** Le défi de sa série, et le duel avec sa fermeture : ouverts, ils tiennent sa réponse hors du carnet (`suivisDe`). */
  semaine: string | null
  duel: string | null
  fermeLe: number | null
  /** Ce que sa série a gardé de la question : reprise du carnet (`HORS_DU_CARNET`), catégorie, marche. */
  carnet: unknown
  categorie: string | null
  niveau: string | null
  /**
   * Ce que sa pièce du Cabinet a montré de plus qu'elle (`PieceDuCabinet.cabinet.montre`) : les leurres d'un Détail,
   * ce que « Changer » a remplacé. Vu à son heure, rien d'autre — ni réponse, ni carnet, ni mesure. Null sans rien.
   */
  montre: readonly string[] | null
  /** Le compagnon de sa niche quand il a répondu (`campagne_reponses.compagnon`) : une bonne réponse le fait grandir. */
  compagnon: string | null
  /** Son épreuve d'un sentier (`mode = 'sentier'`) : son palier, sa branche, et si c'est un rejeu ; null hors des sentiers. */
  epreuve: { palier: number; branche: string | null; rejeu: boolean } | null
  /**
   * La mauvaise réponse qu'il a choisie, en texte, telle que sa série l'a
   * posée — un index ne dit rien d'une série à l'autre, chacune bat ses
   * réponses ; null pour une juste, une question laissée, un composé du
   * Cabinet (`choix` −1). Les leurres de l'Éclair la lisent (`leurresChoisis`).
   */
  choisie: string | null
  /**
   * La pièce composée d'un lancer juste du Filet — « 1962|1 » au nouveau, ses aides au bout (« 1962|1|e ») ; « 1852|moyen »
   * à celui d'avant —, et rien d'autre : ses repères à soi la lisent (`placesAuFiletDe`).
   */
  composee: string | null
  /**
   * Son assaut de l'Invasion (`mode = 'invasion'`) : sa saison, son territoire, son front, et, lus avec sa série telle
   * qu'elle est quand la réponse se lit, la brèche et la fin qu'il a — la dernière réponse d'un assaut se lit toujours
   * après sa fin, écrite dans le même lot. Null hors de l'Invasion.
   */
  invasion: { saison: string; territoire: string; front: string; breche: boolean; fin: number | null; charge: boolean } | null
}

/**
 * Ce qui est arrivé depuis `depuis`, en un seul texte JSON — une ligne par
 * réponse se décodait à coups de `defineProperty` (règle `campagne.md`). Le
 * `rowid` mène la lecture (`LEFT JOIN` : la réponse d'abord, sa série par sa
 * clé, le duel de sa série par la sienne) : Turso ne parcourt que les
 * réponses neuves, leurs séries et leurs duels. Ce que la série a gardé de
 * chaque question, d'un seul `json_extract` à quatre chemins — la reprise du
 * carnet, la catégorie, la marche et, d'une pièce du Cabinet, ce qu'elle a
 * montré de plus qu'elle (`cabinet.montre`) —, sous `json_valid` : la lecture
 * part aussi dans le lot qui écrit une réponse, et un JSON illisible n'y doit
 * rien faire échouer. D'une épreuve des sentiers, son palier, sa branche et
 * son rejeu (`reponsesDesEpreuves`). D'une réponse
 * fausse, le texte qu'il a choisi (`choisie`), sous la même garde et sous
 * `choix >= 0` : un chemin `[-1]` est une erreur de SQLite, pas un NULL, et
 * ferait échouer toute la lecture. D'un lancer juste du Filet, sa pièce
 * composée (`composee`, « 1962|1 », ses aides au bout) : ses repères à soi
 * la lisent (`placesAuFiletDe`) — seule la pièce juste, pour que la lecture
 * ne grossisse que de ce qui sert.
 */
export function lectureDuJournal(depuis: number, limite = REPONSES_PAR_LECTURE): InStatement {
  return { sql: LECTURE_DU_JOURNAL, args: [depuis, limite] }
}

const LECTURE_DU_JOURNAL = `SELECT COUNT(*) AS lues, MAX(n) AS jusqua,
                 json_group_array(json_array(n, qui, serie, question, juste, le, repondue, joker, forme, mode, commencee, semaine, duel, ferme, json(detail), compagnon, json(epreuve), choisie, composee, json(invasion))) AS lignes
          FROM (SELECT r.rowid AS n, s.profile_id AS qui, r.serie_id AS serie, r.reserve_id AS question, r.juste AS juste, r.repondue_le AS le,
                       r.choix IS NOT NULL AS repondue, r.joker AS joker, r.forme AS forme, r.compagnon AS compagnon, s.mode AS mode, s.commencee_le AS commencee,
                       CASE WHEN r.forme = 'filet' AND r.juste = 1 THEN r.composee END AS composee,
                       s.semaine AS semaine, s.duel AS duel, d.ferme_le AS ferme,
                       CASE WHEN json_valid(s.questions)
                            THEN json_extract(s.questions, '$[' || r.position || '].carnet', '$[' || r.position || '].categorie', '$[' || r.position || '].niveau', '$[' || r.position || '].cabinet.montre')
                       END AS detail,
                       CASE WHEN s.mode = 'sentier' THEN json_array(s.palier, s.branche, s.rejeu) END AS epreuve,
                       CASE WHEN s.mode = 'invasion' THEN json_array(s.saison, s.territoire, s.sujet, s.breche, s.finie_le, s.palier) END AS invasion,
                       CASE WHEN r.juste = 0 AND r.choix >= 0 AND json_valid(s.questions)
                            THEN json_extract(s.questions, '$[' || r.position || '].reponses[' || r.choix || ']')
                       END AS choisie
                FROM campagne_reponses r LEFT JOIN campagne_series s ON s.id = r.serie_id LEFT JOIN campagne_duels d ON d.code = s.duel
                WHERE r.rowid > ? ORDER BY r.rowid LIMIT ?)`

// ── Les tranches gardées ─────────────────────────────────────────────────
//
// Le journal se relisait en entier à chaque démarrage : 47 000 lignes au
// quota de Turso pour vingt-deux mille réponses, sept réveils par jour le 23
// octobre 2026 — 6 % du quota à lui seul, et deux fois plus à chaque
// doublement de l'histoire. Ses lectures se gardent donc dans la base telles
// qu'elles sont parties (`campagne_tranches`) : deux mille réponses par
// ligne, le texte même que `lectureDuJournal` rend, rangé sous le `rowid`
// d'où elle partait. Un réveil relit ses tranches — une ligne chacune —, puis
// seulement ce qui est arrivé après la dernière, moins de deux mille
// réponses ; ce que le journal relit ensuite se range à son tour en fond,
// deux mille réponses à la fois (`CampagneStore.garderLesTranches`).
//
// Ce qu'une tranche dit ne bouge pas, tant que rien ne s'efface : une
// réponse ne change jamais — et une réponse effacée ou modifiée, ou une
// série effacée, efface toutes les tranches (`DECLENCHEURS_DES_TRANCHES`,
// quoi qu'il l'efface : `oublierProfil`, un test, une main). Seule la
// fermeture d'un duel se lit dans sa ligne et peut avancer depuis
// (`annulerUnDuel`) : les duels que les tranches disent ouverts se relisent
// au réveil. Une lecture qui change de forme n'en relit pas une d'avant
// (`VERSION_DES_TRANCHES`). Et des tranches qu'on ne peut relire ne coûtent
// que la relecture d'avant elles : la base relit tout ce qui les suit.

/**
 * La version des tranches : l'empreinte du texte de la lecture qui les a
 * écrites. Une colonne de plus, un chemin de plus, et les tranches d'avant
 * ne se relisent plus — rien à penser à monter.
 */
export const VERSION_DES_TRANCHES = createHash('sha256').update(LECTURE_DU_JOURNAL).digest('hex').slice(0, 16)

/**
 * Combien de tranches un aller-retour rapporte au plus : quatre, moins de
 * deux mégaoctets — une réponse de Turso a sa limite, la sauvegarde lit par
 * pages de deux (`PAGE_OCTETS`, `scripts/sauvegarde.ts`).
 */
export const TRANCHES_PAR_LECTURE = 4

/**
 * Une réponse effacée, une réponse qui change ou une série effacée : les
 * tranches ne disent plus ce que dirait la base, elles s'effacent toutes, dans
 * la même transaction.
 */
export const DECLENCHEURS_DES_TRANCHES = [
  'CREATE TRIGGER IF NOT EXISTS campagne_tranches_reponse_effacee AFTER DELETE ON campagne_reponses BEGIN DELETE FROM campagne_tranches; END',
  'CREATE TRIGGER IF NOT EXISTS campagne_tranches_reponse_changee AFTER UPDATE ON campagne_reponses BEGIN DELETE FROM campagne_tranches; END',
  'CREATE TRIGGER IF NOT EXISTS campagne_tranches_serie_effacee AFTER DELETE ON campagne_series BEGIN DELETE FROM campagne_tranches; END',
]

/** Les tranches de la version du jour à partir de `debut`, dans l'ordre. */
export function lectureDesTranches(debut: number): InStatement {
  return {
    sql: 'SELECT debut, jusqua, lues, lignes FROM campagne_tranches WHERE version = ? AND debut >= ? ORDER BY debut LIMIT ?',
    args: [VERSION_DES_TRANCHES, debut, TRANCHES_PAR_LECTURE],
  }
}

/**
 * La tranche qui part de `debut`, écrite par la base elle-même : la lecture
 * du journal, rangée telle quelle sans faire le voyage — pleine seulement.
 * Rend son `jusqua`, ou rien.
 */
export function ecritureDUneTranche(debut: number, le: number): InStatement {
  return {
    sql: `INSERT OR REPLACE INTO campagne_tranches (version, debut, jusqua, lues, lignes, ecrite_le)
          SELECT ?, ?, jusqua, lues, lignes, ? FROM (${LECTURE_DU_JOURNAL}) WHERE lues = ?
          RETURNING jusqua`,
    args: [VERSION_DES_TRANCHES, debut, le, debut, REPONSES_PAR_LECTURE, REPONSES_PAR_LECTURE],
  }
}

/** Une lecture du journal, décodée : ses réponses, le plus grand `rowid` lu, et s'il en reste derrière. */
export interface LectureDuJournal {
  reponses: ReponseDuJournal[]
  jusqua: number
  /** La lecture a rendu sa limite : il en reste peut-être, la suivante les lira. */
  aSuivre: boolean
}

const texteOuNull = (v: unknown): string | null => (v === null || v === undefined ? null : String(v))
const nombreOuNull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v))

/** Ce qu'une réponse d'assaut dit de son assaut ; null hors de l'Invasion, ou illisible. */
function lireLAssaut(brut: unknown): ReponseDuJournal['invasion'] {
  if (!Array.isArray(brut) || typeof brut[0] !== 'string' || typeof brut[1] !== 'string' || typeof brut[2] !== 'string') return null
  // Une charge est l'anneau 0 (le 14 décembre 2026) : lu avec la série, le pli sait qu'elle fait la bataille.
  return { saison: brut[0], territoire: brut[1], front: brut[2], breche: Number(brut[3]) === 1, fin: nombreOuNull(brut[4]), charge: brut[5] !== null && brut[5] !== undefined && Number(brut[5]) === 0 }
}

/** La ligne que rend `lectureDuJournal`, décodée. */
export function lireLeJournal(ligne: Record<string, unknown> | undefined, limite = REPONSES_PAR_LECTURE): LectureDuJournal {
  const lues = Number(ligne?.lues ?? 0)
  const texte = ligne?.lignes
  const brutes = typeof texte === 'string' ? (JSON.parse(texte) as unknown[][]) : []
  const reponses = brutes.map(([n, qui, serie, question, juste, le, repondue, joker, forme, mode, commencee, semaine, duel, ferme, detail, compagnon, epreuve, choisie, composee, invasion]): ReponseDuJournal => {
    const [carnet, categorie, niveau, montre] = Array.isArray(detail) ? detail : [null, null, null, null]
    const montrees = Array.isArray(montre) ? montre.filter((id): id is string => typeof id === 'string') : []
    const sonJoker = texteOuNull(joker)
    const saForme = texteOuNull(forme)
    return {
      n: Number(n),
      qui: texteOuNull(qui),
      serie: String(serie),
      question: String(question),
      juste: Number(juste) === 1,
      le: Number(le),
      repondue: Number(repondue) === 1,
      aidee: sonJoker !== null || saForme !== null,
      joker: sonJoker,
      forme: saForme,
      mode: texteOuNull(mode),
      commencee: nombreOuNull(commencee),
      semaine: texteOuNull(semaine),
      duel: texteOuNull(duel),
      fermeLe: nombreOuNull(ferme),
      carnet: carnet ?? null,
      categorie: texteOuNull(categorie),
      niveau: texteOuNull(niveau),
      montre: montrees.length > 0 ? montrees : null,
      compagnon: texteOuNull(compagnon),
      epreuve: Array.isArray(epreuve) ? { palier: Number(epreuve[0]), branche: texteOuNull(epreuve[1]), rejeu: Number(epreuve[2]) === 1 } : null,
      // Un texte seulement : un chemin qui tombe sur un objet ou un nombre — une série d'une forme à elle — ne dit pas de leurre.
      choisie: typeof choisie === 'string' ? choisie : null,
      composee: typeof composee === 'string' ? composee : null,
      invasion: lireLAssaut(invasion),
    }
  })
  return { reponses, jusqua: ligne?.jusqua === null || ligne?.jusqua === undefined ? 0 : Number(ligne.jusqua), aSuivre: lues >= limite }
}

/**
 * Sa première réponse à une question, d'un nombre : `repondue_le * 4 + aidée
 * * 2 + juste`, le plus petit de ses réponses — l'instant d'abord, puis si un
 * joker ou une autre forme l'a aidée, puis si elle était juste. Une révision
 * ne pose que ce qu'il a déjà vu : sa première réponse n'y est jamais. Rend
 * sa justesse, ou null : pas nue — deux réponses effacées, deux questions au
 * choix, un vrai ou faux, un intitulé à mi-mot —, elle ne dit rien de son
 * savoir, et aucune d'après ne la remplace : il avait vu la correction.
 */
export function premiereReponse(code: number): 0 | 1 | null {
  if (!Number.isFinite(code)) return null
  return code % 4 >= 2 ? null : code % 2 === 1 ? 1 : 0
}

/** Reprise du carnet par une source de l'expédition, comme `json_extract(...) = 1` la lisait. */
const carnetUn = (carnet: unknown) => carnet === 1 || carnet === true

/**
 * Une réponse qui dit le savoir : nue — aucun joker de l'expédition ne l'a
 * aidée (`campagne_reponses.joker` : deux réponses effacées, un indice, deux
 * questions au choix), posée telle que la base l'a écrite
 * (`campagne_reponses.forme` : à six choix, en vrai ou faux tiré d'une autre,
 * dévoilée à mi-mot, une question n'a plus sa difficulté) — et qui ne reprend
 * pas le carnet (`HORS_DU_CARNET`). Les écussons, la précision et L'Érudit ne
 * lisent qu'elle ; la mesure et le modèle du savoir l'écrivent à leur façon
 * (`mesures`, `premiereReponse`).
 */
export const reponseNue = (r: Pick<ReponseDuJournal, 'aidee' | 'carnet'>): boolean => !r.aidee && r.carnet === null

const UN_TABLEAU = idDuTableau('')

/**
 * Les questions de la base qu'une pièce du Cabinet a montrées, et que sa
 * révélation a dites : les cinq d'une manche de l'Éclair et les nouveaux venus
 * d'une frise d'un sujet (`deplier`), les questions qui nomment un tableau du
 * Détail — la fiche des tableaux vit au serveur (`questionsDuTableau`),
 * `deplier` est pur. Rien d'une question de la base, ni d'un contenu neuf : un
 * lieu, une fiche, une réplique, une frise à thème.
 */
function questionsMontrees(id: string): readonly string[] {
  if (!estDuCabinet(id)) return []
  if (id.startsWith(UN_TABLEAU)) return questionsDuTableau(id.slice(UN_TABLEAU.length))
  const questions = deplier(id)
  return questions.length === 1 && questions[0] === id ? [] : questions
}

/** Ses justes et ses réponses, pour une question. */
export interface Compte {
  justes: number
  total: number
}

/**
 * Une question de la base posée en campagne, tous modes et toutes réponses
 * comprises — révisions, réponses aidées, laissées au temps : quand pour la
 * dernière fois, et dans quels modes (un bit chacun, `bitDuMode`). Ce que la
 * page des questions du QG en dit (`questionsJouees`).
 */
export interface QuestionJouee {
  derniere: number
  modes: number
}

/** Ses écussons d'une catégorie : ses questions, celles qu'il a répondues, ses justes (`savoirDesLignes`). */
interface CompteDeSavoir {
  questions: number
  repondues: number
  justes: number
}

/** Une question qu'il a vue : quand la dernière fois, sa première réponse, et la première hors révision (la mesure). */
interface Paire {
  le: number
  premiere: number
  premiereHorsRevision: number
}

/** Une réponse récente, comme les missions la jugent (`JournauxDesJours.reponses`). */
export interface ReponseRecente {
  serie: string
  mode: string
  juste: boolean
  le: number
  categorie: string | null
  commencee: number
}

/**
 * Une réponse comptée au carnet (`suivisDe`) : son instant, son jour de Paris,
 * sa justesse — fausse quand une carte du second essai l'a aidée : sa
 * première était fausse —, et ce qui la tient à l'écart tant qu'il est
 * ouvert, son défi ou son duel : ouverts, ils souffleraient leurs réponses.
 */
interface PassageAuCarnet {
  le: number
  jour: string
  juste: boolean
  /** Un défi : à l'écart tant que sa semaine n'est pas passée — sans semaine, toujours. */
  semaine?: string | null
  /** Un duel : à l'écart tant qu'il n'est pas fermé. */
  duel?: string | null
}

/**
 * Une question de son carnet : ses passages depuis sa dernière erreur qui
 * compte d'office — une erreur la remet au premier rendez-vous, quoi qu'il en
 * soit (`apresUnPassage`), et ce qui la précède ne change plus rien —, et son
 * suivi replié, gardé tant qu'aucun de ses passages n'attend son défi ou son
 * duel.
 */
interface QuestionAuCarnet {
  passages: PassageAuCarnet[]
  /** Ses passages à l'écart d'un défi ou d'un duel, peut-être encore ouverts : son suivi se replie à chaque lecture. */
  enAttente: number
  /** Son suivi replié ; undefined : à replier. */
  suivi?: SuiviDeRevision | null
}

/**
 * Les cartes qui donnaient un second essai à l'Expédition (la version 14) :
 * Parade et Second souffle jouées sur la question, Bastion et Cuirasse
 * posés. La colonne `joker` d'une réponse retrouvée au second essai porte
 * l'une d'elles, et le carnet la tient pour ratée — sa première réponse était
 * fausse, le journal des gestes l'a gardée, le carnet ne lit que les réponses
 * (le détail, v15). Figée ici, et non lue des rencontres : des réponses de la
 * production portent ces clés, et l'Expédition partie, la liste doit encore
 * les lire. Le carnet en mémoire (`ESSAIS`) et en SQL
 * (`CampagneStore.suivisDeLaBase`) la partagent ; le Cabinet n'écrit jamais
 * une clé de carte dans `joker` (`cabinet-pouvoirs.test.ts`).
 */
export const CARTES_DU_SECOND_ESSAI: readonly string[] = ['parade', 'second-souffle', 'bastion', 'cuirasse']

/** Les cartes du second essai : leur réponse juste compte pour ratée au carnet (`suivisDe`). */
const ESSAIS = new Set(CARTES_DU_SECOND_ESSAI)

const aLEcartDUnDefiOuDUnDuel = (p: PassageAuCarnet) => p.semaine !== undefined || p.duel !== undefined

/** Ce que le journal sait d'un joueur. */
class Dossier {
  readonly paires = new Map<string, Paire>()
  /** Ce que ses pièces du Cabinet ont montré de plus qu'elles (`ReponseDuJournal.montre`), et quand pour la dernière fois. */
  readonly montrees = new Map<string, number>()
  readonly justesParHeure = new Map<number, number>()
  readonly savoir = new Map<string | null, CompteDeSavoir>()
  expertes = 0
  /** Ses bonnes réponses, tous les modes, révisions comprises : ses confettis de campagne (`justesDe`). */
  justes = 0
  recentes: ReponseRecente[] = []
  /** Ses bonnes réponses données avec chaque compagnon dans sa niche, tous les modes de la campagne (`compagnonsDe`). */
  readonly compagnons = new Map<string, number>()
  /** Son carnet : les questions qu'il a ratées (`carnetDe`). */
  readonly carnet = new Map<string, QuestionAuCarnet>()
  /**
   * Une de ses réponses lue après une plus récente à la même question — une
   * réponse écrite à la main, une horloge qui recule — : les passages
   * qu'on a laissés en route ne se rattrapent pas, son carnet se relit de la
   * base (`carnetDe` rend null).
   */
  carnetIncertain = false
  /** Ce qu'il a vu, déplié pour le Cabinet (`vuesDuCabinetDe`) : null tant que le Cabinet ne l'a pas demandé, puis tenu à jour. */
  vuesDuCabinet: Map<string, number> | null = null
  /** Ses réponses lues jusqu'ici (`versionDe`) : ce qui se tire de ses réponses ne change qu'avec elles. */
  lues = 0
  /** Les questions qu'il a su placer au nouveau Filet, juste et sans aide (`placesAuFiletDe`). */
  readonly placesAuFilet = new Set<string>()
  /**
   * Ses premières réponses changées en place (`retouchesDe`) : une réponse
   * plus ancienne lue après une plus récente à la même question. Ce qui tient
   * ses premières de proche en proche (`lirePremieres`) se relit alors en
   * entier.
   */
  retouches = 0
}

/** Un joueur sans une réponse n'a rien vu : la même carte vide pour tous, que personne ne change. */
const SANS_VUES: ReadonlyMap<string, number> = new Map()
/** … ni rien placé au Filet. */
const SANS_PLACES: ReadonlySet<string> = new Set()

/**
 * Un lancer du nouveau Filet placé sans aide : son époque et son curseur, rien au bout (« 1962|1 »). Une aide prise
 * (« 1962|1|e », « 1962|1|I ») l'a aidé à le placer — même offerte par Éclairer ; une pièce du Filet d'avant
 * (« 1852|moyen ») n'a pas d'époque : elle ne disait pas qu'il savait placer l'année, mais quel filet il lançait.
 */
const placeeSansAide = (composee: string | null): boolean => composee !== null && lancerDeLaComposee(composee) !== null && composee.split('|').length === 2

/**
 * Une réponse neuve sur sa carte du Cabinet déjà lue : ce qu'elle a montré, à
 * son heure — la question, ce qu'elle déplie, ce que sa manche a montré de
 * plus — rajeunit chacune des questions que cela déplie, si c'est plus récent.
 * Chaque valeur de la carte est la plus récente des vues qui la montrent, et
 * une réponse ne fait qu'en ajouter une : la carte refaite de zéro dirait la
 * même chose (`vuesDuCabinet(vuesDe(qui).vues)`).
 */
function voirAuCabinet(carte: Map<string, number>, r: ReponseDuJournal) {
  const ids = [r.question, ...questionsMontrees(r.question)]
  for (const m of r.montre ?? []) ids.push(m, ...questionsMontrees(m))
  for (const id of ids) {
    for (const q of deplieePourLeCabinet(id)) if (r.le > (carte.get(q) ?? Number.NEGATIVE_INFINITY)) carte.set(q, r.le)
  }
}

function compter(comptes: Map<string, Compte>, question: string, juste: boolean) {
  const c = comptes.get(question)
  if (c) {
    c.total++
    if (juste) c.justes++
  } else comptes.set(question, { justes: juste ? 1 : 0, total: 1 })
}

/** Un assaut tel que le journal le tient : ce que le pli de l'Invasion relit, ses réponses ajoutées une à une. */
type AssautTenu = Omit<AssautLu, 'reponses' | 'breche' | 'fin'> & { reponses: ReponseDeLAssaut[]; breche: boolean; fin: number | null }

/** La marche qu'une série a gardée pour sa question ; une moyenne pour ce qui ne se lit pas — une série d'avant les marches. */
const niveauLu = (brut: string | null): Niveau => ((NIVEAUX as readonly string[]).includes(brut ?? '') ? (brut as Niveau) : 'moyen')

export class JournalDesReponses {
  /** Le plus grand `rowid` lu : la lecture suivante part de là. */
  jusqua = 0
  /** Lu en entier une fois : avant, rien de ce qu'il dit ne vaut. */
  charge = false
  /**
   * Le numéro de la dernière lecture complète qu'il a reçue (chaque lecture
   * en prend un en partant, `CampagneStore.lecturesDuJournal`) : tout ce qui
   * était écrit avant qu'elle parte, il le sait. Une requête qui commence
   * n'a donc rien à relire si une lecture est partie après elle.
   */
  fraisDepuis = 0
  /** Combien de réponses il a lues. */
  reponses = 0
  private readonly dossiers = new Map<string, Dossier>()
  /** Les premières réponses hors révision des réponses sans série, par série (la mesure les comptait par `COALESCE(profile_id, serie_id)`). */
  private readonly orphelines = new Map<string, Map<string, number>>()
  /** La mesure : chaque réponse nue hors révision, et chaque première réponse hors révision, question par question. */
  private readonly brutes = new Map<string, Compte>()
  private readonly premieres = new Map<string, Compte>()
  /** La fermeture de chaque duel que ses réponses ont nommé : ouvert, il tient ses réponses hors du carnet. */
  private readonly fermetures = new Map<string, number>()
  /** Les épreuves des sentiers jouées pour de bon — pas les rejeux — : leurs réponses, marche par marche (`reponsesDesEpreuves`). */
  private readonly epreuves = new Map<string, { palier: number; branche: string | null; commencee: number; niveaux: Map<string, Compte> }>()
  /** Les mauvaises réponses choisies, question par question, et combien de fois (`leurresChoisis`). */
  private readonly leurres = new Map<string, Map<string, number>>()
  /** Les bonnes réponses de tous, heure par heure : un confetti chacune (`justesDeTousDepuis`). */
  private readonly justesDeTousParHeure = new Map<number, number>()
  /** Chaque question de la base qu'une partie a posée : sa dernière fois, ses modes (`questionsJouees`). */
  private readonly jouees = new Map<string, QuestionJouee>()
  /**
   * Les assauts de l'Invasion, saison par saison, chacun ses réponses dans
   * l'ordre où elles sont venues : la carte se refait de là
   * (`assautsDeLaSaison`, `etatDeLaSaison`), sans rien relire.
   */
  private readonly assauts = new Map<string, Map<string, AssautTenu>>()
  /** Monte à chaque réponse d'assaut lue : la carte gardée d'une saison sait qu'elle est à refaire. */
  versionDesAssauts = 0

  constructor(private readonly maintenant: () => number = Date.now) {}

  /** Les assauts d'une saison de l'Invasion, chacun ses réponses dans l'ordre : ce que relit son pli (`etatDeLaSaison`). */
  assautsDeLaSaison(saison: string): readonly AssautLu[] {
    return [...(this.assauts.get(saison)?.values() ?? [])]
  }

  /**
   * Les réponses d'une lecture : celles au-delà du plus grand `rowid` déjà
   * lu, une fois chacune. Deux lectures parties du même endroit — deux
   * requêtes de front — ne comptent pas deux fois : la seconde ne prend que
   * ce que la première n'avait pas.
   */
  appliquer(lecture: Pick<LectureDuJournal, 'reponses' | 'jusqua' | 'aSuivre'>, numero = 0): void {
    const depuis = this.jusqua
    for (const r of lecture.reponses) if (r.n > depuis) this.une(r)
    if (lecture.jusqua > this.jusqua) this.jusqua = lecture.jusqua
    // Partie de ce qu'il savait déjà, elle ne laisse pas de trou : complète, elle dit tout ce qui était écrit avant elle.
    if (!lecture.aSuivre && numero > this.fraisDepuis) this.fraisDepuis = numero
  }

  private dossier(qui: string): Dossier {
    let d = this.dossiers.get(qui)
    if (!d) this.dossiers.set(qui, (d = new Dossier()))
    return d
  }

  /** Une première réponse hors révision qui change : la mesure retire l'ancienne, compte la nouvelle. */
  private nouvellePremiere(question: string, avant: number, apres: number) {
    const a = premiereReponse(avant)
    if (a !== null) {
      const c = this.premieres.get(question)!
      c.total--
      c.justes -= a
      if (c.total === 0) this.premieres.delete(question)
    }
    const b = premiereReponse(apres)
    if (b !== null) compter(this.premieres, question, b === 1)
  }

  private une(r: ReponseDuJournal) {
    this.reponses++
    if (r.duel !== null && r.fermeLe !== null) this.fermerLeDuel(r.duel, r.fermeLe)
    // La page des questions du QG : chaque question de la base posée, toute réponse comptée — une révision la pose aussi.
    if (!horsDeLaBase(r.question)) {
      const bit = bitDuMode(r.mode)
      const j = this.jouees.get(r.question)
      if (!j) this.jouees.set(r.question, { derniere: r.le, modes: bit })
      else {
        if (r.le > j.derniere) j.derniere = r.le
        j.modes |= bit
      }
    }
    // L'Invasion : chaque assaut de chaque saison, ses réponses dans l'ordre. Sa fin et sa brèche viennent avec la
    // réponse qui les lit écrites — sa dernière, lue dans le lot qui les écrit ou après lui.
    if (r.invasion !== null && r.qui !== null) {
      let saison = this.assauts.get(r.invasion.saison)
      if (!saison) this.assauts.set(r.invasion.saison, (saison = new Map()))
      let a = saison.get(r.serie)
      if (!a) {
        a = { id: r.serie, qui: r.qui, territoire: r.invasion.territoire, front: r.invasion.front, debut: r.commencee ?? r.le, reponses: [], breche: false, fin: null, ...(r.invasion.charge && { charge: true as const }) }
        saison.set(r.serie, a)
      }
      a.reponses.push({ le: r.le, juste: r.juste, niveau: niveauLu(r.niveau) })
      if (r.invasion.fin !== null) {
        a.fin = r.invasion.fin
        a.breche = r.invasion.breche
      }
      this.versionDesAssauts++
    }
    // L'administration des sentiers : chaque épreuve jouée pour de bon, ses réponses à chaque marche.
    if (r.epreuve !== null && !r.epreuve.rejeu && r.niveau !== null && r.commencee !== null) {
      let e = this.epreuves.get(r.serie)
      if (!e) this.epreuves.set(r.serie, (e = { palier: r.epreuve.palier, branche: r.epreuve.branche, commencee: r.commencee, niveaux: new Map() }))
      compter(e.niveaux, r.niveau, r.juste)
    }
    const code = r.le * 4 + (r.aidee ? 2 : 0) + (r.juste ? 1 : 0)
    // Une série disparue lisait `COALESCE(s.mode, 'serie')` : elle n'est pas une révision.
    const revision = r.mode === 'revision'
    // La mesure : les réponses nues hors révision, sans ce qu'une source de l'expédition reprend du carnet (`mesuresBrutes`).
    if (!revision && !r.aidee && !(r.mode === 'expedition' && carnetUn(r.carnet))) {
      compter(this.brutes, r.question, r.juste)
      // Ses leurres, sur les mêmes réponses : une révision repose une correction lue, un joker a effacé des leurres, une autre forme en a montré d'autres.
      if (r.choisie !== null && !horsDeLaBase(r.question)) {
        let choisies = this.leurres.get(r.question)
        if (!choisies) this.leurres.set(r.question, (choisies = new Map()))
        choisies.set(r.choisie, (choisies.get(r.choisie) ?? 0) + 1)
      }
    }
    if (r.qui === null) {
      if (revision) return
      let siennes = this.orphelines.get(r.serie)
      if (!siennes) this.orphelines.set(r.serie, (siennes = new Map()))
      const avant = siennes.get(r.question) ?? Infinity
      if (code < avant) {
        siennes.set(r.question, code)
        this.nouvellePremiere(r.question, avant, code)
      }
      return
    }
    const d = this.dossier(r.qui)
    d.lues++
    for (const id of r.montre ?? []) if (r.le > (d.montrees.get(id) ?? -Infinity)) d.montrees.set(id, r.le)
    if (r.juste && r.forme === 'filet' && placeeSansAide(r.composee)) d.placesAuFilet.add(r.question)
    let p = d.paires.get(r.question)
    // Son carnet, avant que la question ne retienne l'instant de cette réponse : il dit si elle arrive dans l'ordre.
    this.auCarnet(d, r, p?.le)
    if (!p) d.paires.set(r.question, (p = { le: r.le, premiere: code, premiereHorsRevision: Infinity }))
    else {
      if (r.le > p.le) p.le = r.le
      if (code < p.premiere) {
        p.premiere = code
        d.retouches++
      }
    }
    // Sa carte du Cabinet, si elle est déjà lue, suit : relue de zéro, elle coûtait la moitié d'une entrée d'épreuve.
    if (d.vuesDuCabinet) voirAuCabinet(d.vuesDuCabinet, r)
    if (!revision && code < p.premiereHorsRevision) {
      this.nouvellePremiere(r.question, p.premiereHorsRevision, code)
      p.premiereHorsRevision = code
    }
    // Son expérience : ses bonnes réponses, heure par heure, révisions comprises.
    if (r.juste) {
      d.justes++
      const heure = Math.floor(r.le / HEURE_MS)
      d.justesParHeure.set(heure, (d.justesParHeure.get(heure) ?? 0) + 1)
      this.justesDeTousParHeure.set(heure, (this.justesDeTousParHeure.get(heure) ?? 0) + 1)
      // Ses compagnons : chaque bonne réponse fait grandir celui de sa niche, dans tous les modes.
      if (r.compagnon !== null) d.compagnons.set(r.compagnon, (d.compagnons.get(r.compagnon) ?? 0) + 1)
    }
    // Ses écussons et L'Érudit : les réponses nues hors révision.
    if (!revision && reponseNue(r)) {
      const s = d.savoir.get(r.categorie)
      if (s) {
        s.questions++
        if (r.repondue) s.repondues++
        if (r.juste) s.justes++
      } else d.savoir.set(r.categorie, { questions: 1, repondues: r.repondue ? 1 : 0, justes: r.juste ? 1 : 0 })
      if (r.juste && r.niveau === 'expert') d.expertes++
    }
    // Ses missions : ses réponses données des derniers jours, une à une.
    if (r.repondue && r.commencee !== null && r.le >= this.maintenant() - FENETRE_DES_RECENTES_MS) {
      d.recentes.push({
        serie: r.serie,
        mode: r.mode ?? 'serie',
        juste: r.juste,
        le: r.le,
        categorie: r.carnet === null ? r.categorie : null,
        commencee: r.commencee,
      })
    }
  }

  /**
   * Une réponse de plus à son carnet, aux règles de la requête d'avant
   * (`suivisDeLaBase`) : rien qui ne soit une question de la base — un rébus,
   * une frise, un jeu du Cabinet, la même liste qu'en SQL (`horsDeLaBase`) ;
   * une bonne réponse aidée — un joker, un vrai ou faux tiré d'une autre — ne
   * prouve rien, et une carte du second essai la tient pour ratée. `avant` :
   * l'instant de sa dernière réponse lue à la même question.
   */
  private auCarnet(d: Dossier, r: ReponseDuJournal, avant: number | undefined) {
    if (horsDeLaBase(r.question)) return
    const essai = r.joker !== null && ESSAIS.has(r.joker)
    if (r.juste && !essai && (r.joker !== null || r.forme === 'vrai-faux')) return
    if (avant !== undefined && r.le < avant) d.carnetIncertain = true
    const juste = r.juste && !essai
    let q = d.carnet.get(r.question)
    if (!q) {
      // Une bonne réponse avant toute erreur ne change rien à son suivi.
      if (juste) return
      d.carnet.set(r.question, (q = { passages: [], enAttente: 0 }))
    }
    const passage: PassageAuCarnet = {
      le: r.le,
      jour: jourDe(r.le),
      juste,
      ...(r.mode === 'defi' ? { semaine: r.semaine } : r.mode === 'duel' ? { duel: r.duel } : {}),
    }
    const passages = q.passages
    let i = passages.length
    while (i > 0 && passages[i - 1].le > r.le) i--
    passages.splice(i, 0, passage)
    if (aLEcartDUnDefiOuDUnDuel(passage)) q.enAttente++
    else if (!juste) {
      // Une erreur qui compte d'office remet tout à zéro : ce qui la précède ne sert plus — deux réponses au même instant, au même jour, se replient dans n'importe quel ordre.
      for (const x of passages.splice(0, passages.findIndex(x => x.le >= r.le))) if (aLEcartDUnDefiOuDUnDuel(x)) q.enAttente--
    }
    q.suivi = undefined
  }

  /**
   * Son carnet (`suivisDe`) : le suivi de chaque question qu'il a ratée,
   * replié de ses passages dans l'ordre du temps, sans ceux d'un défi de la
   * semaine `semaine` — ou d'après —, ni d'un duel encore ouvert à
   * `maintenant`. Null : une de ses réponses est arrivée dans le désordre, la
   * base le dira (`carnetIncertain`).
   */
  /**
   * Les questions qu'il a su placer au nouveau Filet, juste — ★★ au moins — et sans aide : leurs années deviennent ses
   * repères (`RepereDuFilet.sien`, le cahier du nouveau Filet, § 3.5 : « une année qu'il a déjà su placer »). Une
   * réponse ne change jamais : l'ensemble ne fait que grandir, et relu de zéro, il dit la même chose.
   */
  placesAuFiletDe(qui: string): ReadonlySet<string> {
    return this.dossiers.get(qui)?.placesAuFilet ?? SANS_PLACES
  }

  carnetDe(qui: string, semaine: string, maintenant: number): Map<string, SuiviDeRevision> | null {
    const suivis = new Map<string, SuiviDeRevision>()
    const d = this.dossiers.get(qui)
    if (!d) return suivis
    if (d.carnetIncertain) return null
    for (const [question, q] of d.carnet) {
      let suivi = q.enAttente === 0 ? q.suivi : undefined
      if (suivi === undefined) {
        suivi = null
        for (const p of q.passages) if (!this.aLEcart(p, semaine, maintenant)) suivi = apresUnPassage(suivi, p.jour, p.juste)
        if (q.enAttente === 0) q.suivi = suivi
      }
      if (suivi) suivis.set(question, suivi)
    }
    return suivis
  }

  /** Un passage d'un défi pas encore passé, ou d'un duel encore ouvert — comme la requête d'avant, sans semaine ni duel, à l'écart. */
  private aLEcart(p: PassageAuCarnet, semaine: string, maintenant: number): boolean {
    if (p.semaine !== undefined) return p.semaine === null || p.semaine >= semaine
    if (p.duel === undefined) return false
    if (p.duel !== null) return (this.fermetures.get(p.duel) ?? -Infinity) > maintenant
    // `s.duel IN (…)` sans duel : nul, donc à l'écart, dès qu'un duel est ouvert.
    for (const f of this.fermetures.values()) if (f > maintenant) return true
    return false
  }

  /** La fermeture d'un duel, lue avec ses réponses ou avancée par l'administrateur (`annulerUnDuel`) : elle ne se repousse jamais. */
  fermerLeDuel(code: string, le: number): void {
    const avant = this.fermetures.get(code)
    if (avant === undefined || le < avant) this.fermetures.set(code, le)
  }

  /** Les duels que ses réponses disent encore ouverts à `maintenant` : lus dans des tranches gardées, ils ont pu fermer depuis. */
  duelsOuverts(maintenant: number): string[] {
    return [...this.fermetures].filter(([, le]) => le > maintenant).map(([code]) => code)
  }

  /**
   * Ce qu'il a vu, et quand pour la dernière fois — « jamais vues d'abord », la
   * fraîcheur de chaque tirage : la série, l'épreuve, le défi, le dé, le duel,
   * l'expédition, le Cabinet — ; sa première réponse à chacune, sauf aidée.
   *
   * Une pièce du Cabinet y compte aussi les questions de la base qu'elle a
   * montrées, à son heure (`questionsMontrees`). Rangées sous son seul composé,
   * elles revenaient jamais vues au reste de la campagne : une partie libre de
   * l'Éclair, illimitée, révélait quinze bonnes réponses que le duel classé
   * posait ensuite comme neuves (la tablée du 25 octobre 2026, axe 9 ;
   * l'invariant 8 : rien ne sort du Cabinet). Et ce que sa manche a montré de
   * plus qu'elle, déplié de même (`ReponseDuJournal.montre`) : les trois
   * leurres d'un Détail, montrés avec leur peintre, et ce que « Changer » a
   * remplacé — seul le tableau joué s'écrivait vu, et une partie libre du
   * Détail soufflait neuf « Qui a peint… ? » (la deuxième tablée, le 26 octobre
   * 2026). Les vues seulement : sa première réponse à une question ne vient
   * jamais d'un composé ni de ce qu'une manche a montré — une manche de
   * l'Éclair n'est la première réponse d'aucune de ses questions, et la mesure,
   * le modèle du savoir, les sentiers ne lisent que celles qu'il a données.
   */
  vuesDe(qui: string): { vues: Map<string, number>; premieres: Map<string, boolean> } {
    const vues = new Map<string, number>()
    const premieres = new Map<string, boolean>()
    const montrees: { questions: readonly string[]; le: number }[] = []
    const d = this.dossiers.get(qui)
    for (const [question, p] of d?.paires ?? []) {
      vues.set(question, p.le)
      const questions = questionsMontrees(question)
      if (questions.length > 0) montrees.push({ questions, le: p.le })
      const juste = premiereReponse(p.premiere)
      if (juste !== null) premieres.set(question, juste === 1)
    }
    // Ce que ses manches ont montré de plus : vu comme s'il l'avait joué, déplié comme ses pièces.
    for (const [id, le] of d?.montrees ?? []) montrees.push({ questions: [id, ...questionsMontrees(id)], le })
    // Après ses réponses : une question qu'il a aussi répondue, ou qu'une autre pièce a montrée, garde l'heure la plus récente.
    for (const { questions, le } of montrees) {
      for (const q of questions) {
        const avant = vues.get(q)
        if (avant === undefined || le > avant) vues.set(q, le)
      }
    }
    return { vues, premieres }
  }

  /**
   * Ce qu'il a vu, déplié pour le Cabinet (`vuesDuCabinet` sur `vuesDe`) —
   * la fraîcheur de chacun de ses tirages —, lu une fois puis tenu à jour
   * réponse par réponse (`voirAuCabinet`, dans `une`). Chaque départ et chaque
   * entrée d'épreuve refaisaient la carte de tout ce qu'il avait vu, puis la
   * redépliaient : 45 % du processeur d'une entrée pour un joueur de 9 000
   * réponses, au banc du 4 novembre 2026 (`retours/2026-11-04/`). La même que
   * la carte refaite de zéro, à chaque instant (`journal-des-reponses.test.ts`).
   * En lecture seule : un tirage qui la changerait la changerait pour tous ceux
   * qui suivent (`ContexteDuTirage.vues`).
   */
  vuesDuCabinetDe(qui: string): ReadonlyMap<string, number> {
    const d = this.dossiers.get(qui)
    if (!d) return SANS_VUES
    d.vuesDuCabinet ??= vuesDuCabinet(this.vuesDe(qui).vues)
    return d.vuesDuCabinet
  }

  /**
   * Ses pièces jugées, chacune à l'heure de la dernière : ce que ses
   * révélations ont dit, rien de ce qu'une manche a montré sans le juger. Tes
   * murs du Cabinet les lisent — une manche de l'Épingle remplacée par
   * « Changer » aurait mis sur ses murs un lieu, sa commune et ses
   * coordonnées, que rien ne lui avait révélés.
   */
  jugeesDe(qui: string): Map<string, number> {
    return new Map([...(this.dossiers.get(qui)?.paires ?? [])].map(([question, p]) => [question, p.le]))
  }

  /**
   * Les mauvaises réponses que la campagne choisit, question par question, en
   * texte, et combien de fois — sur les réponses que la mesure compte : nues,
   * hors révision. L'Éclair du Cabinet y prend le leurre de ses affirmations
   * fausses (`affirmationDe`) : celui qu'on confond, pas celui qui se voit
   * faux. Le journal tient la carte telle quelle ; qui la lit ne la change pas.
   */
  leurresChoisis(): ReadonlyMap<string, ReadonlyMap<string, number>> {
    return this.leurres
  }

  /**
   * Combien de ses réponses le journal a lues : ce qui se tire de ses réponses
   * ne change qu'avec ce nombre — sa force sur les sentiers, que la page garde
   * d'une visite à l'autre (`CampagneStore.chancesPourLui`). Une réponse ne
   * change jamais, et le journal relu de zéro (`oublierProfil`) les relit
   * toutes : le même nombre dit les mêmes réponses.
   */
  versionDe(qui: string): number {
    return this.dossiers.get(qui)?.lues ?? 0
  }

  /**
   * Combien de ses premières réponses ont changé en place : une réponse plus
   * ancienne lue après une plus récente à la même question — une réponse
   * écrite à la main, une horloge qui recule. Ce qui tient ses premières de
   * proche en proche (`lirePremieres`) se relit alors en entier.
   */
  retouchesDe(qui: string): number {
    return this.dossiers.get(qui)?.retouches ?? 0
  }

  /**
   * Ses premières réponses aux questions qu'il a vues après les `deja`
   * premières, une à une (`chacune`), dans l'ordre de `premieresDe`, et
   * combien de questions il a vues en tout : la page des sentiers tient sa
   * force à jour de ses seules réponses nouvelles (`core/forceTenue.ts`) — les
   * relire toutes, en tables neuves, à chaque retour d'une épreuve gelait la
   * production (`retours/2026-11-08/`). Une question vue ne change jamais de
   * place ; sa première, seulement par une réponse plus ancienne lue après
   * (`retouchesDe`). Rien ne s'alloue par question. Une première qui n'était
   * pas nue — un joker l'a aidée, une autre forme l'a posée — ne dit rien de
   * son savoir, et aucune d'après ne la remplace : il avait vu la correction.
   */
  lirePremieres(qui: string, deja: number, chacune: (question: string, le: number, juste: boolean) => void): number {
    const d = this.dossiers.get(qui)
    if (!d) return 0
    let i = 0
    d.paires.forEach((p, question) => {
      if (i++ < deja) return
      const juste = premiereReponse(p.premiere)
      if (juste !== null) chacune(question, Math.floor(p.premiere / 4), juste === 1)
    })
    return d.paires.size
  }

  /** Ses premières réponses, chacune avec son instant, sauf aidées : sa chance sur les sentiers (`forceTenue`). */
  premieresDe(qui: string): Map<string, { le: number; juste: boolean }> {
    const premieres = new Map<string, { le: number; juste: boolean }>()
    for (const [question, p] of this.dossiers.get(qui)?.paires ?? []) {
      const juste = premiereReponse(p.premiere)
      if (juste !== null) premieres.set(question, { le: Math.floor(p.premiere / 4), juste: juste === 1 })
    }
    return premieres
  }

  /**
   * Ses bonnes réponses de campagne, tous les modes : ce que la somme des
   * `justes` de ses séries comptait (ses confettis, Le Marathonien). Chaque
   * mode écrit la réponse et sa série dans le même lot — le 24 octobre 2026,
   * en production, 15 985 des deux côtés, sans un écart pour aucun profil ni
   * aucun mode.
   */
  justesDe(qui: string): number {
    return this.dossiers.get(qui)?.justes ?? 0
  }

  /** Ses bonnes réponses de campagne données avec chaque compagnon (`loup` → 42) : elles le font grandir (`ProfileStore.compagnonsDe`). */
  compagnonsDe(qui: string): Record<string, number> {
    return Object.fromEntries(this.dossiers.get(qui)?.compagnons ?? [])
  }

  /** Ses bonnes réponses, heure par heure : son expérience de campagne (`justesParJourDesHeures`). */
  justesParHeureDe(qui: string): ReadonlyMap<number, number> {
    return this.dossiers.get(qui)?.justesParHeure ?? new Map()
  }

  /**
   * Les bonnes réponses de tous depuis `depuis`, heure par heure, de la plus
   * ancienne à la plus récente : ce que la campagne a payé, un confetti
   * chacune (l'économie du QG, `CampagneStore.economieDepuis`) — celles d'une
   * série, tous les modes, révisions comprises, comme `justesDe` au solde de
   * chacun. Lues de la base, elles parcouraient toutes les réponses de la
   * campagne à chaque ouverture de la page. Une heure ne compte qu'entière :
   * `depuis` est un minuit de Paris, à l'heure pile — tombé au milieu d'une
   * heure, celle-ci ne compterait pas.
   */
  justesDeTousDepuis(depuis: number): [heure: number, justes: number][] {
    const premiere = Math.ceil(depuis / HEURE_MS)
    return [...this.justesDeTousParHeure].filter(([heure]) => heure >= premiere).sort((a, b) => a[0] - b[0])
  }

  /** Ses écussons, comme les lignes que `savoirDesLignes` lit. */
  savoirDe(qui: string): { categorie: string | null; questions: number; repondues: number; justes: number }[] {
    return [...(this.dossiers.get(qui)?.savoir ?? [])].map(([categorie, c]) => ({ categorie, ...c }))
  }

  /** Ses questions expertes trouvées, nues, hors révision (L'Érudit). */
  expertesDe(qui: string): number {
    return this.dossiers.get(qui)?.expertes ?? 0
  }

  /** Les plus anciennes de ses réponses récentes : on ne peut lui demander plus loin. */
  debutDesRecentes(): number {
    return this.maintenant() - FENETRE_DES_RECENTES_MS
  }

  /**
   * Ses réponses données depuis `depuis`, dans les parties commencées depuis
   * `commencees` (`activiteDepuis`). Les plus vieilles, sorties de la
   * fenêtre, s'oublient au passage.
   */
  recentesDe(qui: string, depuis: number, commencees: number): ReponseRecente[] {
    const d = this.dossiers.get(qui)
    if (!d) return []
    const debut = this.debutDesRecentes()
    if (d.recentes.length > 0 && d.recentes[0].le < debut) d.recentes = d.recentes.filter(r => r.le >= debut)
    return d.recentes.filter(r => r.le >= depuis && r.commencee >= commencees)
  }

  /**
   * Les questions de la base qu'une partie a posées, chacune sa dernière fois
   * et ses modes — la page des questions du QG (`CampagneStore.questionsAuQg`),
   * sans relire une réponse : sur toute la campagne, sa lecture aurait
   * parcouru la table entière à chaque ouverture. Le journal tient la carte
   * telle quelle ; qui la lit ne la change pas.
   */
  questionsJouees(): ReadonlyMap<string, Readonly<QuestionJouee>> {
    return this.jouees
  }

  /**
   * Les réponses d'une question que la mesure compte — nues, hors révision —,
   * à jour de la dernière lecture, sans copier la mesure entière : la page des
   * questions du QG les lit avec ses leurres choisis (`leurresChoisis`), sur
   * les mêmes réponses. La marche, elle, se juge sur la mesure gardée
   * (`CampagneStore.mesures`), celle que les tirages lisent.
   */
  compteDe(question: string): Readonly<Compte> | undefined {
    return this.brutes.get(question)
  }

  /** La mesure des difficultés, recopiée : celle qu'on garde dix minutes ne bouge pas sous ceux qui la lisent. */
  mesures(): { brutes: Map<string, Compte>; premieres: Map<string, Compte> } {
    const copie = (comptes: Map<string, Compte>) => new Map([...comptes].map(([q, c]) => [q, { justes: c.justes, total: c.total }]))
    return { brutes: copie(this.brutes), premieres: copie(this.premieres) }
  }

  /**
   * Ce que la mesure ne doit pas compter d'une question qui a des sœurs —
   * d'autres faces de son fait (`core/faces.ts`), par identifiant : la
   * première réponse hors révision de qui avait déjà répondu à l'une d'elles.
   * Il avait lu l'autre face, et souvent sa correction : comptée, sa réponse
   * ferait passer pour facile la question qu'il a trouvée pour avoir vu sa
   * sœur. Seule sa première réponse s'écarte, celle que la mesure compte en
   * brut et en première (`mesures`) — une première aidée n'y était déjà pas,
   * et les suivantes redisent la première, comme pour toute question. Joueur
   * par joueur, en tranches (`CalculEnTranches`) : chacun ne relit que ses
   * questions qui ont des sœurs, ou les questions liées s'il en a plus. La
   * mesure les retire ensuite de ce qu'elle lit (`CampagneStore.mesuresBrutes`).
   */
  *horsDeLaMesure(soeurs: ReadonlyMap<string, readonly string[]>, tranche = QUESTIONS_D_UNE_TRANCHE): CalculEnTranches<Map<string, Compte>> {
    const ecartees = new Map<string, Compte>()
    if (soeurs.size === 0) return ecartees
    const juger = (d: Dossier, question: string, p: Paire, siennes: readonly string[]) => {
      const juste = premiereReponse(p.premiereHorsRevision)
      if (juste === null) return
      // Une paire garde l'instant de sa première réponse dans son code (`premiereReponse`) : quatre fois l'instant, plus deux bits.
      const le = Math.floor(p.premiereHorsRevision / 4)
      for (const s of siennes) {
        const soeur = d.paires.get(s)
        if (soeur && Math.floor(soeur.premiere / 4) < le) {
          compter(ecartees, question, juste === 1)
          return
        }
      }
    }
    let lues = 0
    for (const d of this.dossiers.values()) {
      if (d.paires.size <= soeurs.size) {
        for (const [question, p] of d.paires) {
          if (++lues % tranche === 0) yield
          const siennes = soeurs.get(question)
          if (siennes) juger(d, question, p, siennes)
        }
      } else {
        for (const [question, siennes] of soeurs) {
          if (++lues % tranche === 0) yield
          const p = d.paires.get(question)
          if (p) juger(d, question, p, siennes)
        }
      }
    }
    return ecartees
  }

  /**
   * Les réponses des épreuves des sentiers commencées après `depuis`, d'une
   * branche ou de toutes, sans les rejeux : combien, et combien de justes,
   * palier par palier et marche par marche — ce que l'administration des
   * sentiers relisait de chaque épreuve de trois mois, son JSON déplié pour
   * ses seize réponses (`adminDesSentiers`) : 150 000 lignes au quota de
   * Turso pour une page du QG, le 24 octobre 2026.
   */
  reponsesDesEpreuves(depuis: number, branche: string | null): { palier: number; niveau: string; n: number; justes: number }[] {
    const lignes = new Map<string, { palier: number; niveau: string; n: number; justes: number }>()
    for (const e of this.epreuves.values()) {
      if (e.commencee <= depuis || (branche !== null && e.branche !== branche)) continue
      for (const [niveau, c] of e.niveaux) {
        const cle = `${e.palier}|${niveau}`
        const l = lignes.get(cle)
        if (l) {
          l.n += c.total
          l.justes += c.justes
        } else lignes.set(cle, { palier: e.palier, niveau, n: c.total, justes: c.justes })
      }
    }
    return [...lignes.values()]
  }

  /** Les joueurs, pour les premières réponses de chacun (`premieresJustesDe`, le modèle du savoir) : ceux qui en ont au moins une. */
  joueurs(): string[] {
    return [...this.dossiers.keys()]
  }

  /** Ses premières réponses non aidées, justes ou non : ce que le modèle du savoir lit de lui (`ajusterLeSavoir`). */
  premieresJustesDe(qui: string): Map<string, boolean> {
    const siennes = new Map<string, boolean>()
    for (const [question, p] of this.dossiers.get(qui)?.paires ?? []) {
      const juste = premiereReponse(p.premiere)
      if (juste !== null) siennes.set(question, juste === 1)
    }
    return siennes
  }
}
