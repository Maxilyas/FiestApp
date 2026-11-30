// Le puits du Sphinx au QG (`/admin#puits`, le 29 novembre 2026 : surveiller
// le puits depuis le QG) : son état — scellé, ouvert et par qui —, ses parties
// sur trente jours, jour par jour et genre par genre, la profondeur de tous,
// et chaque énigme écrite de tout temps, pour y repérer celle qui est trop dure
// ou cassée.
//
// Ce module part dans le paquet du navigateur : il ne porte que des comptes et
// des noms. **Jamais une solution** — ni la suite des coups, ni une réponse de
// devinette, ni rien d'une fiche à secret (`server/src/core/secretsDuPuits/`) :
// le propriétaire joue aussi. D'une énigme écrite, la page reçoit son titre, son
// genre, sa famille et son niveau, recopiés champ par champ au serveur ; pas
// même son nom de code, qui dit parfois la réponse d'une devinette. Les
// réponses contestées d'une devinette ne viennent que par leur geste, qui la
// compte d'abord pour vue sur son profil (`ReponsesContesteesAuQg`) : la page
// n'en reçoit que le compte. Les dérivations sont pures : le serveur les
// applique, la page n'en lit que le résultat.
import { jourAvant, jourDe } from './jour'
import { classer } from './classement'
import { mediane } from './qgModes'
import type { EtatDUnePage } from './maintenance'

/** Les jours que la page montre, aujourd'hui compris : ses tuiles, son jour par jour, ses genres. */
export const JOURS_DU_PUITS_AU_QG = 30

/** Les plus profonds que la page nomme : de quoi voir qui mène, pas un annuaire. */
export const PROFONDS_AU_QG = 10

/**
 * Ce que devient une partie, dans l'ordre où la page les empile, de bas en
 * haut : celui des traversées du Cabinet et des visites du Sphinx, vérifié sur
 * la console — l'ambre de la langue au chat, le rouge d'une ensablée,
 * l'ardoise de celles en route, l'ardoise claire d'une laissée, le vert d'une
 * résolue. Une issue n'est pas un mode.
 */
export const ISSUES_DU_PUITS = ['chat', 'ensablee', 'en-route', 'laissee', 'gagnee'] as const
export type IssueAuPuits = (typeof ISSUES_DU_PUITS)[number]

export const NOM_DE_L_ISSUE_DU_PUITS: Record<IssueAuPuits, string> = {
  chat: 'Langue au chat',
  ensablee: 'Ensablées',
  'en-route': 'En route',
  laissee: 'Laissées',
  gagnee: 'Résolues',
}

/**
 * L'issue d'une ligne du journal (`puits_parties.issue`) : nulle, la partie
 * est en route ; `chat`, la langue au chat — depuis le 29 novembre 2026,
 * avant quoi elle s'écrivait `ensablee`, comme les essais épuisés ; `laissee`,
 * la neuvième énigme commencée l'a fait oublier. Une valeur inconnue ne se
 * compte nulle part, plutôt que de passer pour une autre.
 */
export function issueLue(issue: unknown): IssueAuPuits | null {
  if (issue === null || issue === undefined) return 'en-route'
  return issue === 'gagnee' || issue === 'ensablee' || issue === 'chat' || issue === 'laissee' ? issue : null
}

/** Des parties comptées par leur issue, et les étoiles de leurs résolues — leur somme : la moyenne se tire à la lecture. */
export type ComptesAuPuits = Record<IssueAuPuits, number> & { etoiles: number }

export const AUCUNE_PARTIE: Readonly<ComptesAuPuits> = { chat: 0, ensablee: 0, 'en-route': 0, laissee: 0, gagnee: 0, etoiles: 0 }

/** Toutes ses parties, quelle que soit leur issue. */
export const partiesDe = (c: Readonly<ComptesAuPuits>): number => ISSUES_DU_PUITS.reduce((n, i) => n + c[i], 0)

/** Ajoute des parties d'une issue à des comptes, et les étoiles de celles résolues. */
export function compter(c: ComptesAuPuits, issue: IssueAuPuits, n: number, etoiles = 0): void {
  c[issue] += n
  if (issue === 'gagnee') c.etoiles += etoiles
}

/**
 * Sa réussite : ses résolues sur ses parties closes — résolues, ensablées, ou
 * la langue au chat. Une partie en route ou laissée n'a rien dit d'elle : elle
 * n'y compte pas, comme une visite remise du Sphinx. Null sans partie close.
 */
export function reussiteAuPuits(c: Readonly<ComptesAuPuits>): { resolues: number; sur: number } | null {
  const sur = c.gagnee + c.ensablee + c.chat
  return sur > 0 ? { resolues: c.gagnee, sur } : null
}

/** Les étoiles moyennes de ses résolues ; null sans résolue. */
export const etoilesMoyennes = (c: Readonly<ComptesAuPuits>): number | null => (c.gagnee > 0 ? c.etoiles / c.gagnee : null)

/** Les parties commencées un jour de Paris, issue par issue. */
export type PartiesDUnJour = { jour: string } & Record<IssueAuPuits, number>

/**
 * Les trente jours de la page, le plus ancien d'abord, chacun ses parties par
 * issue — un jour sans partie à zéro —, au jour où elles ont commencé. La base
 * les compte heure par heure (`commencee_le / 3 600 000`) : Paris est toujours
 * à un nombre entier d'heures du temps universel, l'heure d'été comprise, et
 * chaque heure tombe donc tout entière dans un seul jour de Paris — que la
 * base ne sait pas lire, elle.
 */
export function partiesParJour(heures: readonly { heure: number; issue: unknown; n: number }[], aujourdhui: string): PartiesDUnJour[] {
  const jours = Array.from({ length: JOURS_DU_PUITS_AU_QG }, (_, i) => jourAvant(aujourdhui, JOURS_DU_PUITS_AU_QG - 1 - i))
  const parJour = new Map(jours.map((jour): [string, PartiesDUnJour] => [jour, { jour, chat: 0, ensablee: 0, 'en-route': 0, laissee: 0, gagnee: 0 }]))
  for (const h of heures) {
    const issue = issueLue(h.issue)
    const j = parJour.get(jourDe(h.heure * 3_600_000))
    if (j && issue) j[issue] += h.n
  }
  return jours.map(j => parJour.get(j)!)
}

/**
 * Les tranches de la profondeur de tous : elles suivent les paliers qui
 * ouvrent quelque chose — les fonds de carte du puits (10, puis l'entrée de
 * chaque strate, de 25 à 650), ses thèmes (100, 250), Le Spéléologue (25, 100,
 * 350), Dédale (250) et Le Minotaure (500), recalés sur les strates le
 * 30 novembre 2026 —, pour voir
 * combien en approchent (`qg-puits.test.ts` vérifie que chacun ouvre sa
 * tranche). Rien d'un Divin ne s'y lit (invariant 21) : son seuil ne s'écrit
 * qu'au serveur.
 */
export const TRANCHES_DE_PROFONDEUR: readonly { de: number; a: number | null }[] = [
  { de: 1, a: 9 },
  { de: 10, a: 24 },
  { de: 25, a: 49 },
  { de: 50, a: 99 },
  { de: 100, a: 149 },
  { de: 150, a: 249 },
  { de: 250, a: 349 },
  { de: 350, a: 499 },
  { de: 500, a: 649 },
  { de: 650, a: null },
]

export interface TrancheDeProfondeur {
  de: number
  /** Le dernier palier de la tranche ; null : sans fond. */
  a: number | null
  joueurs: number
}

/** Combien de joueurs dans chaque tranche ; qui n'est jamais descendu n'est dans aucune. */
export function joueursParTranche(profondeurs: readonly number[]): TrancheDeProfondeur[] {
  return TRANCHES_DE_PROFONDEUR.map(t => ({ de: t.de, a: t.a, joueurs: profondeurs.filter(p => p >= t.de && (t.a === null || p <= t.a)).length }))
}

/** Ce que la page dit de la profondeur de tous, ceux qui ne sont jamais descendus écartés. */
export function profondeurDeTous(profondeurs: readonly number[]): { descendus: number; plusProfonde: number; mediane: number | null; tranches: TrancheDeProfondeur[] } {
  const descendus = profondeurs.filter(p => p > 0)
  return { descendus: descendus.length, plusProfonde: descendus.reduce((m, p) => Math.max(m, p), 0), mediane: mediane(descendus), tranches: joueursParTranche(descendus) }
}

/**
 * Les profils à nommer pour les plus profonds, avant d'en connaître les noms :
 * les `n` premiers par leur profondeur, et tous ceux à égalité avec le dernier
 * — c'est le nom qui départage l'ordre des ex æquo (`classer`), il faut donc
 * les avoir tous sous la main.
 */
export function profondsANommer(profondeurs: readonly { profileId: string; profondeur: number }[], n = PROFONDS_AU_QG): string[] {
  const descendus = profondeurs.filter(p => p.profondeur > 0).sort((a, b) => b.profondeur - a.profondeur)
  const seuil = descendus[Math.min(n, descendus.length) - 1]?.profondeur
  return seuil === undefined ? [] : descendus.filter(p => p.profondeur >= seuil).map(p => p.profileId)
}

/** Un des plus profonds : le prénom et l'identifiant de son profil, qui ouvrent sa fiche au QG, et son rang partagé. */
export interface ProfondAuQg {
  id: string
  nom: string
  login: string
  suspendu: boolean
  profondeur: number
  rang: number
}

/** Les plus profonds, par la règle de tous les classements (invariant 15) : rang partagé, ex æquo dans l'ordre de leur nom. */
export function lesPlusProfonds(profils: readonly Omit<ProfondAuQg, 'rang'>[], n = PROFONDS_AU_QG): ProfondAuQg[] {
  return classer(
    profils.filter(p => p.profondeur > 0),
    p => p.profondeur,
    p => p.nom,
    p => p.id,
  )
    .slice(0, n)
    .map(c => ({ ...c.item, rang: c.rang }))
}

/**
 * Les pouces qu'une énigme, ou un genre, a reçus de tout temps (le souhait du propriétaire du 29 novembre 2026) : levés,
 * baissés. Une voix par profil et par énigme écrite, par genre pour une énigme inventée — de quoi repérer une énigme ou
 * un générateur qui déplaît, que la réussite seule ne dit pas.
 */
export interface PoucesAuQg {
  haut: number
  bas: number
}

export const AUCUN_POUCE: Readonly<PoucesAuQg> = { haut: 0, bas: 0 }

/** La part des pouces levés ; null sans un pouce : rien à juger, au bout d'un tri dans les deux sens. */
export const partDesPoucesLeves = (p: Readonly<PoucesAuQg>): number | null => (p.haut + p.bas > 0 ? p.haut / (p.haut + p.bas) : null)

/** Une famille d'un genre (les devinettes : `FAMILLES_DES_DEVINETTES`), ses parties sur trente jours. */
export interface FamilleAuQg extends ComptesAuPuits {
  cle: string
  nom: string
}

/** Un genre — le moule de chaque partie, et le nom de sa catégorie —, ses parties sur trente jours. */
export interface GenreAuQg extends ComptesAuPuits {
  moule: string
  nom: string
  /** Le Sphinx en invente : ses énigmes ne sont pas toutes écrites. */
  tire: boolean
  /** Ses parties d'une énigme tirée, inventée par le programme — les autres, d'une énigme écrite. */
  tirees: number
  /** Ses parties jouées à l'atelier — les autres, une corde du puits. */
  atelier: number
  /** Ses familles, dans leur ordre, quand le genre en a. */
  familles?: FamilleAuQg[]
  /** Ses pouces de tout temps, énigmes écrites et inventées ensemble. */
  pouces: PoucesAuQg
  /** Ceux de ses énigmes inventées seules : son générateur, jugé à part de ce qui est écrit. */
  poucesDesInventees: PoucesAuQg
}

/**
 * Une énigme écrite telle que la page la montre, de tout temps : son rang dans
 * le catalogue (une clé, rien de plus), son titre, son genre, sa famille, son
 * niveau, et ses parties. Ni son nom de code, ni sa source, ni rien de sa
 * fiche : le titre d'une devinette ne trahit jamais sa réponse
 * (`puits-devinettes.test.ts`), son nom de code parfois.
 */
export interface EcriteAuQg extends ComptesAuPuits {
  n: number
  titre: string
  moule: string
  famille?: string
  niveau: number
  /** Ses pouces, de tout temps. */
  pouces: PoucesAuQg
}

/**
 * Une devinette dont des réponses refusées ont été contestées (« Ma réponse était juste ? »), et attendent d'être
 * relues : son titre, combien, et quand la plus récente. **Jamais une réponse** — ni celle du Sphinx, ni celles que les
 * joueurs proposent : une réponse proposée juste dirait la solution au propriétaire, qui joue aussi. Elles n'arrivent
 * que par le geste « Voir les réponses proposées », qui compte d'abord la devinette pour vue sur son profil.
 */
export interface ContesteeAuQg {
  /** La clé que le téléphone connaît à la devinette (`nomAuTelephone`), jamais son nom de code : le geste la renvoie. */
  enigme: string
  /** Son rang dans le catalogue, comme `EcriteAuQg.n`. */
  n: number
  titre: string
  famille?: string
  niveau: number
  /** Combien de réponses contestées attendent d'être relues. */
  contestations: number
  /** Quand la plus récente l'a été. */
  derniere: number
}

/**
 * Ce que rend « Voir les réponses proposées » (`POST /api/admin/puits/contestations/:enigme/reponses`), une fois la
 * devinette comptée pour vue sur le profil de l'administrateur : de quoi juger — ses vers, sa réponse, celles que le
 * Sphinx accepte et celles qui brûlent — et les réponses proposées. Le type seul part dans le paquet du navigateur.
 */
export interface ReponsesContesteesAuQg {
  enigme: string
  titre: string
  vers: string[]
  solution: string
  /** Les réponses que le Sphinx tient pour justes : celles du dépôt, puis celles que le QG a acceptées. */
  acceptees: string[]
  presque: string[]
  /** Chaque réponse proposée, telle qu'un joueur l'a tapée en dernier, combien de fois, et quand en dernier. */
  proposees: { reponse: string; fois: number; derniere: number }[]
  /** Son profil la connaissait déjà — faite, ou vue ici : la lire ne lui a rien coûté. */
  deja: boolean
}

/** Une réponse proposée, tranchée : acceptée — juste pour les parties à venir — ou refusée, et combien de contestations elle clôt. */
export interface ReponseTrancheeAuQg {
  issue: 'acceptee' | 'refusee'
  contestations: number
}

/** Le puits n'existe pas sur ce serveur (`puitsIci`) : la page le dit, et rien ne se lit. */
export interface PuitsAbsentDuQg {
  ici: false
  maintenant: number
}

/** La page du puits au QG (`GET /api/admin/puits`), là où il existe. */
export interface PuitsAuQg {
  ici: true
  maintenant: number
  aujourdhui: string
  /** L'état de sa page (`Maintenance.etatDe`) : scellé — bientôt disponible —, ouvert à tous, ou en maintenance. */
  etat: EtatDUnePage
  /** Le premier à tenir ses douze maîtres, qui l'a descellé, et quand ; son nom, null s'il n'existe plus. Null : jamais descellé ainsi. */
  ouvertPar: { id: string; nom: string | null; le: number } | null
  /** Les profils distincts qui ont commencé une partie ces trente jours. */
  joueurs: number
  /** Les trente derniers jours, le plus ancien d'abord. */
  jours: PartiesDUnJour[]
  /** La profondeur de tous, de la mémoire du serveur : ceux qui sont descendus, la plus grande, la médiane, les tranches, les plus profonds. */
  profondeur: ReturnType<typeof profondeurDeTous> & { profonds: ProfondAuQg[] }
  /** Chaque genre, sur trente jours, dans l'ordre de l'atelier. */
  genres: GenreAuQg[]
  /** Chaque énigme écrite, de tout temps, dans l'ordre du catalogue. */
  ecrites: EcriteAuQg[]
  /** Les devinettes dont des réponses contestées attendent d'être relues, la plus récente d'abord. */
  contestees: ContesteeAuQg[]
}

export type PageDuPuitsAuQg = PuitsAbsentDuQg | PuitsAuQg
