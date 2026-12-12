// L'énigme déchirée (le plan du 9 décembre 2026,
// `retours/2026-12-09/l-enigme-dechiree/plan.md`, ses recommandations
// acceptées) : une seule énigme à la fois, la même pour tous les habitués,
// déchirée en morceaux — chacun n'en reçoit qu'un, le groupe la rassemble.
// Les joueurs se partageaient déjà les énigmes et les mots ; le Sphinx en fait
// la règle.
//
// Ce module ne porte que des dérivations pures, comme le haut de
// `core/sphinx.ts` : la classe `Sphinx` les lit, les épreuves les jouent sans
// serveur. Rien d'une réponse ne sort d'ici : il ne connaît que les places des
// lignes de chaque morceau.

import type { Enigme } from './sphinx'
import { jourAvant, jourDe } from '../../../shared/jour'
import { minuitDe } from '../../../shared/qg'
import { JOURS_AVANT_LA_REPRISE } from '../../../shared/sphinx'

/**
 * L'énigme déchirée, allumée en ligne avec ses écrans (le lot 3 du plan, le
 * 9 décembre 2026) : le Sphinx ne pose plus de visite seul à seul — celle qui
 * reste ouverte finit sous ses règles. Le banc garde les visites seul à seul,
 * que ses épreuves jouent encore ; celles de l'énigme déchirée l'allument
 * (`enigmeDechiree`, `QuizServerOptions`). Éteinte ici, tout revient comme avant :
 * ses lignes restent en base, sans lecteur.
 */
export const ENIGME_DECHIREE_EN_LIGNE = true

/**
 * Les lignes d'une pièce, dans l'ordre où ses morceaux les découpent : les vers
 * d'une énigme ou d'une charade ; d'un problème, ses paragraphes puis sa
 * question — son titre et sa figure se montrent à tous, ils posent la scène.
 */
export function lignesDe(e: Enigme): string[] {
  if (e.probleme) return [...e.probleme.recit, e.probleme.question]
  return e.vers
}

/** Combien de morceaux pour une énigme en vers de `n` vers : trois ou quatre, jamais un vers seul plus long qu'un couplet. */
const MORCEAUX_D_UNE_ENIGME: Readonly<Record<number, number>> = { 4: 4, 5: 3, 6: 3, 7: 4, 8: 4 }

/** `n` lignes en `k` morceaux d'un seul tenant, les plus longs d'abord : [[0, 1], [2, 3], [4]]. */
export function enMorceaux(n: number, k: number): number[][] {
  const morceaux: number[][] = []
  let i = 0
  for (let m = 0; m < k; m++) {
    const taille = Math.floor(n / k) + (m < n % k ? 1 : 0)
    morceaux.push(Array.from({ length: taille }, () => i++))
  }
  return morceaux
}

/**
 * Comment une pièce se déchire — les places de ses lignes, morceau par morceau
 * (`lignesDe`) —, ou null : elle ne se pose pas en commun. Le choix du
 * propriétaire du 9 décembre 2026 : trois morceaux pour une charade et un
 * problème, trois ou quatre pour une énigme en vers selon ses vers.
 *
 * - Une pièce jugée à l'aveugle qu'un morceau seul résout ne se déchire pas
 *   (`commune: false`, `server/scripts/sphinx-morceaux.ts`) ; un découpage
 *   écrit à la main passe devant la règle (`morceaux`).
 * - Un problème à choisir ne se pose pas en commun : trois essais chacun, à
 *   plusieurs, essaieraient toutes ses propositions. Un problème à nombre se
 *   déchire en ses paragraphes et sa question — qui tient la question sait ce
 *   qu'on cherche, les autres ont les données.
 * - Une énigme de moins de quatre vers, une charade de moins de trois, ne se
 *   déchire pas : un morceau d'un vers y serait déjà presque toute l'énigme.
 */
export function morceauxDe(e: Enigme): number[][] | null {
  if (e.commune === false) return null
  if (e.morceaux) return e.morceaux
  if (e.probleme) {
    if (e.probleme.reponse.sorte !== 'nombre') return null
    const n = e.probleme.recit.length
    if (n < 2) return null
    // Les paragraphes en deux morceaux, la question à part : trois morceaux.
    return [...enMorceaux(n, 2), [n]]
  }
  const n = e.vers.length
  if (e.sorte === 'charade') return n >= 3 ? enMorceaux(n, 3) : null
  const k = MORCEAUX_D_UNE_ENIGME[Math.min(n, 8)]
  return k && n >= 4 ? enMorceaux(n, Math.min(k, n)) : null
}

/**
 * Un découpage lu de la réserve, vérifié : chaque ligne une fois et une seule,
 * dans l'ordre, deux morceaux au moins. Mal formé, il ne compte pas — la règle
 * reprend la main, plutôt qu'une pièce qui montrerait une ligne deux fois ou
 * en oublierait une.
 */
export function lireLesMorceaux(brut: unknown, lignes: number): number[][] | undefined {
  if (!Array.isArray(brut) || brut.length < 2) return undefined
  const morceaux = brut.map(m => (Array.isArray(m) ? m.filter((i): i is number => Number.isInteger(i)) : []))
  const toutes = morceaux.flat()
  if (morceaux.some(m => m.length === 0) || toutes.length !== lignes || toutes.some((i, k) => i !== k)) return undefined
  return morceaux
}

// ── L'énigme du moment ──────────────────────────────────────────────────────

/** L'énigme du moment telle que la base la garde (`sphinx_communes`) : une ligne par énigme, la dernière en cours. */
export interface CommuneLue {
  rang: number
  enigme: string
  /** Le jour de Paris où elle s'est ouverte. */
  ouverte: string
  ouverteLe: number
  closeLe: number | null
  issue: 'resolue' | 'reprise' | null
  /** Le profil qui l'a dite au Sphinx. */
  par: string | null
  /** Le Divin et la place du mot qu'elle a soufflé à tous. */
  divin: string | null
  mot: number | null
}

/** Une réponse qu'un habitué a tentée : sa lettre telle qu'il l'a tapée, et telle que le Sphinx la lit (`normaliser`). */
export interface TentativeLue {
  texte: string
  lue: string
  verdict: 'faux' | 'brulant'
  le: number
}

/** Ce qu'un habitué tient de l'énigme du moment : ses morceaux, ses essais, ce qu'il a tenté, et la dernière fois que le Sphinx lui a parlé. */
export interface PartDUnHabitue {
  profileId: string
  /** Ses morceaux : leur place (de 0), quand il les a reçus, quand le Sphinx les lui a montrés. */
  morceaux: { k: number; le: number; vuLe: number | null }[]
  essais: number
  tentatives: TentativeLue[]
  /** La dernière fois que le Sphinx lui a parlé de cette énigme : une fin plus récente reste à lui dire. */
  ecouteeLe: number | null
  /** Le mot qu'elle lui a soufflé, close et résolue. */
  mot: number | null
}

/** L'énigme du moment et tout ce que ses habitués en tiennent, en mémoire : la base le relit au plus toutes les minutes. */
export interface EtatDeLaCommune {
  commune: CommuneLue | null
  parts: ReadonlyMap<string, PartDUnHabitue>
  /** Les pièces déjà posées à quelqu'un, seule à seul ou en commun, ou comptées pour vues : jamais reposées en commun. */
  posees: ReadonlySet<string>
}

/** Minuit d'un jour de Paris. */
function minuitDuJour(jour: string): number {
  const [a, m, j] = jour.split('-').map(Number)
  return minuitDe(Date.UTC(a, m - 1, j, 12))
}

/**
 * L'instant où le Sphinx la reprend, faute qu'on l'ait résolue — le choix du
 * propriétaire du 9 décembre 2026 : sept jours. Le premier instant du septième
 * jour après son ouverture, jamais l'heure de la lecture qui s'en aperçoit :
 * deux serveurs l'écrivent pareil.
 */
export const repriseLe = (c: Pick<CommuneLue, 'ouverte'>): number => minuitDuJour(jourAvant(c.ouverte, -JOURS_AVANT_LA_REPRISE))

/** Ouverte à cet instant : ni close, ni passée son heure de reprise. */
export const estOuverte = (c: CommuneLue | null, maintenant: number): boolean => !!c && c.closeLe === null && maintenant < repriseLe(c)

/** Due à la reprise : ouverte en base, son heure passée. La lecture qui s'en aperçoit l'écrit (`aReprendre`). */
export const repriseDue = (c: CommuneLue | null, maintenant: number): c is CommuneLue => !!c && c.closeLe === null && maintenant >= repriseLe(c)

/**
 * Son instant de fin, écrit ou dû : résolue, celui de sa réponse ; passée sa
 * reprise sans être écrite, celui de sa reprise ; ouverte, null.
 */
export function finDe(c: CommuneLue, maintenant: number): number | null {
  if (c.closeLe !== null) return c.closeLe
  return maintenant >= repriseLe(c) ? repriseLe(c) : null
}

/**
 * Une neuve peut-elle s'ouvrir aujourd'hui ? Aucune encore, ou la dernière close
 * avant aujourd'hui — une énigme par jour au plus : résolue ce matin, la
 * suivante vient demain. Reprise, la suivante vient le jour même de la reprise :
 * sept jours sans rien, c'est assez.
 */
export function uneNeuvePeutSOuvrir(c: CommuneLue | null, aujourdhui: string, maintenant: number): boolean {
  if (!c) return true
  const fin = finDe(c, maintenant)
  if (fin === null) return false
  const resolue = c.closeLe !== null && c.issue === 'resolue'
  return resolue ? jourDe(fin) < aujourdhui : jourDe(fin) <= aujourdhui
}

/**
 * À plusieurs on est plus fort (le propriétaire, le 9 décembre 2026) : une
 * énigme commune se tire aussi parmi les plus dures. Une facile pèse moitié
 * moins qu'une moyenne ou une difficile.
 */
export const POIDS_EN_COMMUN = { facile: 1, moyenne: 2, difficile: 2 } as const

/**
 * La pièce de l'énigme du moment : parmi celles qui se déchirent et que
 * personne n'a déjà vues — seul à seul, en commun, ou comptées pour vues
 * (celles que le propriétaire connaissait) : qui l'a eue saurait sa réponse —,
 * tirée à leurs poids sur la graine de son rang. Deux serveurs qui lisent la
 * même base tirent la même. Plus aucune : null.
 */
export function choisirLaCommune(enigmes: readonly Enigme[], posees: ReadonlySet<string>, hasard: () => number): Enigme | null {
  const candidates = enigmes.filter(e => !posees.has(e.numero) && morceauxDe(e))
  if (candidates.length === 0) return null
  const poids = candidates.map(e => POIDS_EN_COMMUN[e.difficulte])
  let tire = hasard() * poids.reduce((a, b) => a + b, 0)
  for (let i = 0; i < candidates.length; i++) {
    tire -= poids[i]
    if (tire < 0) return candidates[i]
  }
  return candidates[candidates.length - 1]
}

/**
 * Le morceau qu'il reçoit en passant aujourd'hui, ou null : le premier qu'il
 * voit, puis un de plus chaque jour où il passe, tant qu'il en reste (le
 * filet : seul, il tient toute l'énigme en trois ou quatre jours ; à
 * plusieurs, dès le premier). Le moins tenu d'abord — chaque morceau finit
 * chez plusieurs, un absent ne bloque personne —, à égalité sur sa graine.
 */
export function morceauADonner(
  combien: number,
  parts: ReadonlyMap<string, PartDUnHabitue>,
  profileId: string,
  aujourdhui: string,
  hasard: () => number,
): number | null {
  const sienne = parts.get(profileId)
  if (sienne?.morceaux.some(m => jourDe(m.le) === aujourdhui)) return null
  const tenus = new Set(sienne?.morceaux.map(m => m.k) ?? [])
  const restants = Array.from({ length: combien }, (_, k) => k).filter(k => !tenus.has(k))
  if (restants.length === 0) return null
  const tenue = (k: number) => [...parts.values()].filter(p => p.morceaux.some(m => m.k === k)).length
  const moins = Math.min(...restants.map(tenue))
  const parmi = restants.filter(k => tenue(k) === moins)
  return parmi[Math.floor(hasard() * parmi.length)]
}

/**
 * Le mot qu'une énigme résolue souffle à tous ceux qui en tenaient un
 * morceau : un mot caché que personne n'a encore dans la phrase du Divin du
 * moment, sur la graine de l'énigme. Tous déjà trouvés : null — la phrase est
 * retrouvée, le Divin du moment a changé.
 */
export function motDeLaCommune(caches: readonly number[], deTous: ReadonlySet<number>, hasard: () => number): number | null {
  const neufs = caches.filter(i => !deTous.has(i))
  return neufs.length === 0 ? null : neufs[Math.floor(hasard() * neufs.length)]
}

/** Une réponse déjà tentée — par lui ou par un autre —, telle que le Sphinx la lit, ou undefined : redite, elle ne coûte rien. */
export const dejaTentee = (parts: ReadonlyMap<string, PartDUnHabitue>, lue: string): TentativeLue | undefined =>
  [...parts.values()].flatMap(p => p.tentatives).find(t => t.lue === lue)

/** Les tentatives lues d'une colonne : un objet par réponse, tout autre chose se tait. */
export function lireLesTentatives(brut: unknown): TentativeLue[] {
  if (!Array.isArray(brut)) return []
  return brut.flatMap(x => {
    const t = (x ?? {}) as Record<string, unknown>
    if (typeof t.texte !== 'string' || typeof t.lue !== 'string' || typeof t.le !== 'number') return []
    if (t.verdict !== 'faux' && t.verdict !== 'brulant') return []
    return [{ texte: t.texte, lue: t.lue, verdict: t.verdict, le: t.le }]
  })
}
