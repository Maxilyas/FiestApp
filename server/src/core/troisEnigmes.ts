// Les trois énigmes du Sphinx (le plan du 13 décembre 2026,
// `retours/2026-12-13/les-trois-enigmes/plan.md`, toutes ses recommandations
// acceptées), qui remplacent l'énigme déchirée (jamais mise en ligne) : trois
// énigmes entières à la fois pour tout le serveur — une manche —, deux
// habitués par énigme le premier jour, un de plus chaque jour, quatre au plus.
// Trois jours chacune, puis le Sphinx la change. Les trois résolues, la manche
// souffle le même mot à tous ses membres.
//
// Ce module ne porte que des dérivations pures, comme le haut de
// `core/sphinx.ts` : la classe `Sphinx` les lit, les épreuves les jouent sans
// serveur. Deux serveurs qui lisent la même base en tirent les mêmes
// écritures — les mêmes instants, les mêmes pièces : chacune ne s'écrit
// qu'une fois (`ON CONFLICT DO NOTHING`, `WHERE … IS NULL`).

import type { Difficulte, Enigme } from './sphinx'
import { jourAvant, jourDe } from '../../../shared/jour'
import { hasardDe } from '../../../shared/missions'
import { minuitDe } from '../../../shared/qg'
import { ENIGMES_PAR_MANCHE, ESSAIS_PAR_HABITUE, JOURS_D_UNE_ENIGME } from '../../../shared/sphinx'
import type { EnigmeDUneMancheAuQg, EtatDUneEnigmeDeManche, MancheAuQg } from '../../../shared/qgSphinx'

/**
 * Les trois énigmes, allumées en ligne le 13 décembre 2026, leurs écrans et l'album faits (le choix du propriétaire :
 * « Oui, allume les trois énigmes »). Le Sphinx ne pose plus de visite seul à seul : celle qui reste ouverte finit sous
 * ses règles, puis vient la manche. Le banc les éteint d'office pour les épreuves des visites (`troisEnigmes`,
 * `QuizServerOptions`) ; celles de la manche les allument. Repassé à faux, le Sphinx reprendrait ses visites, et les
 * manches s'arrêteraient où elles en sont.
 */
export const TROIS_ENIGMES_EN_LIGNE = true

/** Le premier jour d'une énigme, deux places : un binôme (le souhait du propriétaire du 12 décembre 2026). */
export const PLACES_LE_PREMIER_JOUR = 2
/** Puis une de plus chaque jour où elle n'est pas résolue, jusqu'à quatre. */
export const PLACES_AU_PLUS = 4
/**
 * Une place peut être changée deux fois ; quand sa deuxième remplaçante n'est pas trouvée non plus, la manche se clôt
 * sans mot — une manche ne s'éternise pas, neuf jours au plus par place.
 */
export const REMPLACEMENTS_AU_PLUS = 2

// ── Ce que la base garde ────────────────────────────────────────────────────

/** Une manche telle que `sphinx_manches` la garde : la dernière est celle du moment. */
export interface MancheLue {
  rang: number
  /** Le jour de Paris où elle s'est ouverte. */
  ouverte: string
  ouverteLe: number
  closeLe: number | null
  issue: 'resolue' | 'abandonnee' | null
  /** Résolue : le Divin et la place du mot qu'elle a soufflé à tous ses membres. */
  divin: string | null
  mot: number | null
}

/** Une énigme d'une manche telle que `sphinx_manche_enigmes` la garde : une ligne par pièce posée, remplaçantes comprises. */
export interface EnigmeLue {
  /** `idDeLEnigme` : sa manche, sa place, sa génération. */
  id: number
  manche: number
  /** De 0 à 2. */
  place: number
  /** 0 la première ; 1 et 2, ses remplaçantes. */
  generation: number
  /** Le numéro de la pièce dans la réserve. */
  enigme: string
  /** Le jour de Paris où son premier membre l'a reçue — d'une remplaçante, le jour où elle a pris la place ; null, personne encore. */
  recue: string | null
  recueLe: number | null
  closeLe: number | null
  issue: 'resolue' | 'changee' | null
  /** Résolue : qui l'a dite au Sphinx. Le serveur seul le sait : pas de « trouvé par » (le choix du 12 décembre 2026). */
  par: string | null
}

/** Une réponse qu'un membre a tentée : sa lettre telle qu'il l'a tapée, et telle que le Sphinx la lit (`normaliser`). */
export interface TentativeLue {
  texte: string
  lue: string
  verdict: 'faux' | 'brulant'
  le: number
}

/** Ce qu'un membre tient d'une énigme de la manche — sa ligne `part:<manche>:<id>` de `profile_sphinx`. */
export interface PartDUnMembre {
  profileId: string
  /** L'énigme (`EnigmeLue.id`). */
  enigme: number
  recueLe: number
  essais: number
  tentatives: TentativeLue[]
  /** La dernière fois que le Sphinx lui en a parlé : une fin plus récente reste à lui dire. */
  ecouteeLe: number | null
}

/** La manche du moment et tout ce que ses membres en tiennent, en mémoire : la base le relit au plus toutes les minutes. */
export interface EtatDeLaManche {
  manche: MancheLue | null
  /** Ses énigmes, toutes générations, rangées par place puis génération. */
  enigmes: readonly EnigmeLue[]
  /** Les parts de ses membres, de toutes ses énigmes. */
  parts: readonly PartDUnMembre[]
  /** Les pièces déjà posées à quelqu'un — seul à seul, dans une manche, ou comptées pour vues — : jamais reposées. */
  posees: ReadonlySet<string>
  /** Les manches résolues qui ont soufflé un mot, de la première à la dernière : ce que l'album rattrape (lu avec elle). */
  resolues?: readonly MancheResolue[]
  /** Le jour des inscrits du dernier tirage fait (`sphinx_tirages`) ; aucun encore, null (lu avec elle). */
  dernierTirage?: string | null
}

/** Une manche résolue, telle que le rattrapage la lit : son rang, et le mot qu'elle a soufflé à ses membres. */
export interface MancheResolue {
  rang: number
  divin: string
  mot: number
}

/** Le jour de sa ligne de rattrapage d'une énigme d'une manche manquée : `rattrapage:12:0`, sa place de 0 à 2. */
export const jourDuRattrapage = (rang: number, place: number) => `rattrapage:${rang}:${place}`

/**
 * Les manches dont il n'a pas le mot (le plan du 13 décembre 2026, « Dans l'album, discrètement ») : il n'en était pas,
 * ou n'était plus là — un mot qu'il connaît déjà, trouvé, appris ou lu, ne se rattrape pas. L'album le dit d'une ligne
 * sous la phrase, jamais sur un trait : quel mot tous ont trouvé ne se dit pas (invariant 21, le choix du propriétaire du
 * 13 décembre 2026).
 */
export const manchesManquees = (resolues: readonly MancheResolue[], connait: (divin: string, mot: number) => boolean): MancheResolue[] =>
  resolues.filter(m => !connait(m.divin, m.mot))

/** L'identifiant d'une énigme de manche : de quoi la retrouver sans compteur, le même sur deux serveurs. */
export const idDeLEnigme = (manche: number, place: number, generation: number) => manche * 100 + place * 10 + generation

/** Le jour de sa ligne de `profile_sphinx` : `part:12:1201`, que `part:12:` à `part:12;` retrouvent toutes. */
export const jourDeLaPart = (manche: number, id: number) => `part:${manche}:${id}`
/** Le jour de sa ligne de la manche — son mot, sa fin entendue : `manche:12`. */
export const jourDeLaManche = (rang: number) => `manche:${rang}`

// ── Le temps d'une énigme ───────────────────────────────────────────────────

/** Minuit d'un jour de Paris : midi en temps universel tombe toujours dans le même jour de Paris. */
export function minuitDuJour(jour: string): number {
  const [a, m, j] = jour.split('-').map(Number)
  return minuitDe(Date.UTC(a, m - 1, j, 12))
}

/** Combien de jours de `de` à `a` (négatif si `a` vient avant). */
export function ecartDeJours(de: string, a: string): number {
  const jour = (x: string) => {
    const [an, m, j] = x.split('-').map(Number)
    return Date.UTC(an, m - 1, j)
  }
  return Math.round((jour(a) - jour(de)) / 86_400_000)
}

/**
 * L'instant où le Sphinx la change, faute de réponse : minuit (heure de Paris) au bout de ses trois jours — reçue un
 * lundi, jeudi à minuit. Jamais l'heure de la lecture qui s'en aperçoit : deux serveurs l'écrivent pareil. Pas encore
 * reçue, aucune.
 */
export const echeanceDe = (e: Pick<EnigmeLue, 'recue'>): number | null => (e.recue === null ? null : minuitDuJour(jourAvant(e.recue, -JOURS_D_UNE_ENIGME)))

/**
 * Combien de places une énigme a ouvertes un jour donné : deux le jour où sa place s'est ouverte — le jour où son
 * premier membre l'a reçue, ou celui où la manche s'est ouverte, tant que personne ne l'a —, puis une de plus chaque
 * jour, quatre au plus ; avant, aucune. Une remplaçante garde le compte de sa place (« la place du jour s'ajoute comme
 * avant ») : `debut` est le jour de sa toute première.
 */
export function placesOuvertes(debut: string | null, ouverte: string, jour: string): number {
  const depuis = debut ?? ouverte
  if (jour < depuis) return 0
  return Math.min(PLACES_AU_PLUS, PLACES_LE_PREMIER_JOUR + ecartDeJours(depuis, jour))
}

// ── Les énigmes de la manche ────────────────────────────────────────────────

/** Les énigmes du moment, une par place : la dernière génération de chacune. */
export function courantes(enigmes: readonly EnigmeLue[]): EnigmeLue[] {
  const parPlace = new Map<number, EnigmeLue>()
  for (const e of enigmes) {
    const avant = parPlace.get(e.place)
    if (!avant || e.generation > avant.generation) parPlace.set(e.place, e)
  }
  return [...parPlace.values()].sort((a, b) => a.place - b.place)
}

/** Le premier jour de sa place : celui où la toute première de ses énigmes a été reçue ; personne encore, null. */
export function debutDeLaPlace(enigmes: readonly EnigmeLue[], place: number): string | null {
  const recues = enigmes.filter(e => e.place === place && e.recue !== null).map(e => e.recue!)
  return recues.length === 0 ? null : recues.sort()[0]
}

/** Les membres d'une énigme. */
export const membresDe = (parts: readonly PartDUnMembre[], id: number) => parts.filter(p => p.enigme === id)

/** Combien sont résolues. */
export const resoluesDe = (etat: Pick<EtatDeLaManche, 'enigmes'>) => courantes(etat.enigmes).filter(e => e.issue === 'resolue').length

/**
 * Tous ses membres ont épuisé leurs essais : elle n'attend pas ses trois jours, le Sphinx la change tout de suite (le
 * choix du 13 décembre 2026) — à l'instant de la dernière réponse fausse.
 */
export function epuiseeLe(parts: readonly PartDUnMembre[], id: number): number | null {
  const membres = membresDe(parts, id)
  if (membres.length === 0 || membres.some(p => p.essais < ESSAIS_PAR_HABITUE)) return null
  const fausses = membres.flatMap(p => p.tentatives.filter(t => t.verdict === 'faux').map(t => t.le))
  return fausses.length > 0 ? Math.max(...fausses) : Math.max(...membres.map(p => p.recueLe))
}

/** L'instant où elle doit être changée — tous ses essais épuisés, ou ses trois jours passés —, ou null. */
export function changeeLe(e: EnigmeLue, parts: readonly PartDUnMembre[], maintenant: number): number | null {
  if (e.issue !== null) return null
  const epuisee = epuiseeLe(parts, e.id)
  if (epuisee !== null) return epuisee
  const echeance = echeanceDe(e)
  return echeance !== null && maintenant >= echeance ? echeance : null
}

/** On peut encore y répondre : ni close, ni due à changer. */
export const estEnCours = (e: EnigmeLue, parts: readonly PartDUnMembre[], maintenant: number) => e.issue === null && changeeLe(e, parts, maintenant) === null

// ── Les pièces ──────────────────────────────────────────────────────────────

/** Des devinettes et des charades seulement : les problèmes quittent le Sphinx (le choix du propriétaire du 12 décembre 2026). */
export const seRepondEnManche = (e: Enigme) => !e.probleme && (e.sorte === 'enigme' || e.sorte === 'charade')

/**
 * Deux pièces dont l'une donnerait la réponse de l'autre : la même solution, ou une réponse acceptée en commun. Une
 * manche se lit de tous ses membres ; elles n'y vont jamais ensemble.
 */
export function seRessemblent(a: Enigme, b: Enigme): boolean {
  if (a.solution.trim().toLowerCase() === b.solution.trim().toLowerCase()) return true
  const deA = new Set(a.acceptees)
  return b.acceptees.some(x => deA.has(x))
}

const ORDRE: readonly Difficulte[] = ['facile', 'moyenne', 'difficile']

/**
 * Les pièces qui peuvent encore se poser : des devinettes et des charades que personne n'a vues, ni dont la réponse a
 * été dite par une pièce vue — la réserve tient deux livres depuis le 14 décembre 2026 (1858 et les devinettes de
 * Rolland, 1877), et une vingtaine de leurs pièces se répondent : qui a lu la réponse de l'une aurait celle de l'autre.
 */
function libresDe(reserve: readonly Enigme[], posees: ReadonlySet<string>): Enigme[] {
  const dites = reserve.filter(e => posees.has(e.numero))
  return reserve.filter(e => seRepondEnManche(e) && !posees.has(e.numero) && !dites.some(d => seRessemblent(d, e)))
}

/**
 * Les difficultés d'une manche neuve, place par place : deux faciles et une moyenne (le choix du propriétaire du
 * 14 décembre 2026, « Je ne suis pas sûr que l'on soit très fort » — il fallait trouver les trois pour le mot, et les
 * joueurs ne trouvaient que 45 % des moyennes, 74 % des faciles). Une facile, une moyenne, une difficile jusque-là. Une
 * difficile ne sort plus que si la réserve manque des autres. Ne vaut que pour les manches à venir.
 */
export const MELANGE_D_UNE_MANCHE: readonly Difficulte[] = ['facile', 'facile', 'moyenne']

/**
 * Une chance sur six qu'une manche neuve pose une difficile à la place de sa moyenne — jamais deux manches de suite
 * (le choix du propriétaire du 14 décembre 2026 : « Je trouve dommage de ne pas utiliser aussi les difficiles mais je
 * veux que ça soit rarement »). La moyenne plutôt qu'une facile : une facile, une moyenne et une difficile, c'était le
 * mélange qu'il trouvait trop dur. Les lendemains d'une difficile ne tirant pas, une manche sur sept à peu près.
 */
export const CHANCE_D_UNE_DIFFICILE = 1 / 6

/** Le mélange d'une manche qui a tiré sa difficile. */
export const MELANGE_AVEC_UNE_DIFFICILE: readonly Difficulte[] = ['facile', 'facile', 'difficile']

/** Le tirage de la difficile d'une manche, dans [0, 1[, sur la graine de son rang : deux serveurs tirent pareil. */
export const tirageDeLaDifficile = (rang: number): number => hasardDe(`manche|${rang}|difficile`)()

/**
 * La manche neuve pose-t-elle une difficile ? Sur son tirage, une chance sur six (`CHANCE_D_UNE_DIFFICILE`) — et jamais
 * si la précédente en posait une à son ouverture (`precedente` : les difficultés de ses pièces de départ, sans leurs
 * remplaçantes), que le tirage ou la réserve à court l'ait voulue.
 */
export function avecUneDifficile(precedente: readonly Difficulte[], tirage: number): boolean {
  return !precedente.includes('difficile') && tirage < CHANCE_D_UNE_DIFFICILE
}

/** Une pièce au hasard dans une liste, ou null. */
const uneDe = <T>(liste: readonly T[], hasard: () => number): T | null => (liste.length === 0 ? null : liste[Math.floor(hasard() * liste.length)])

/**
 * Les pièces d'une manche neuve : parmi les devinettes et les charades encore libres (`libresDe`), celles du mélange
 * (`MELANGE_D_UNE_MANCHE`, ou `MELANGE_AVEC_UNE_DIFFICILE` quand elle a tiré sa difficile) si la réserve le permet — à défaut, d'autres, les plus faciles d'abord —, jamais deux qui
 * se donnent leur réponse, puis mêlées : la première arrivée n'a pas toujours la même. Moins de trois : null, pas de
 * manche.
 */
export function choisirLesEnigmesDeLaManche(
  reserve: readonly Enigme[],
  posees: ReadonlySet<string>,
  hasard: () => number,
  difficile = false,
): Enigme[] | null {
  const libres = libresDe(reserve, posees)
  const choisies: Enigme[] = []
  const permises = () => libres.filter(e => !choisies.includes(e) && !choisies.some(c => seRessemblent(c, e)))
  // Sa difficile tirée (`avecUneDifficile`) prend la place de la moyenne ; plus une difficile à poser, le mélange de
  // toujours — pas trois faciles.
  const melange = difficile && libres.some(e => e.difficulte === 'difficile') ? MELANGE_AVEC_UNE_DIFFICILE : MELANGE_D_UNE_MANCHE
  for (const d of melange) {
    const e = uneDe(
      permises().filter(x => x.difficulte === d),
      hasard,
    )
    if (e) choisies.push(e)
  }
  // À défaut, les plus faciles qui restent : une difficile ne vient qu'à court de faciles et de moyennes.
  while (choisies.length < ENIGMES_PAR_MANCHE) {
    const restantes = permises()
    const d = ORDRE.find(x => restantes.some(e => e.difficulte === x))
    const e = uneDe(
      restantes.filter(x => x.difficulte === d),
      hasard,
    )
    if (!e) return null
    choisies.push(e)
  }
  // Mêlées d'un tirage de Fisher-Yates, sur la même graine.
  for (let i = choisies.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1))
    ;[choisies[i], choisies[j]] = [choisies[j], choisies[i]]
  }
  return choisies
}

/**
 * La remplaçante d'une énigme que personne n'a trouvée : plus facile si possible — une marche plus bas, sinon deux —,
 * sinon de la même difficulté, sinon une autre ; jamais une vue de quiconque ni une dont la réponse est dite
 * (`libresDe`), ni une qui se répondrait avec les autres énigmes de la manche. Plus aucune : null — la manche se clôt sans mot.
 */
export function choisirUneRemplacante(
  reserve: readonly Enigme[],
  posees: ReadonlySet<string>,
  difficulte: Difficulte,
  voisines: readonly Enigme[],
  hasard: () => number,
): Enigme | null {
  const libres = libresDe(reserve, posees).filter(e => !voisines.some(v => seRessemblent(v, e)))
  const rang = ORDRE.indexOf(difficulte)
  const preferees = [...ORDRE.slice(0, rang).reverse(), difficulte, ...ORDRE.slice(rang + 1)]
  for (const d of preferees) {
    const e = uneDe(
      libres.filter(x => x.difficulte === d),
      hasard,
    )
    if (e) return e
  }
  return null
}

// ── Ce que le temps fait à la manche ────────────────────────────────────────

/** Une énigme changée faute de réponse, et celle qui prend sa place — aucune quand la manche se clôt. */
export interface Changement {
  ancienne: number
  closeLe: number
  remplacante?: EnigmeLue
}

/** Ce que le temps a fait à la manche depuis la dernière lecture : ses énigmes changées, et sa fin sans mot. */
export interface Avancee {
  etat: EtatDeLaManche
  changements: Changement[]
  abandon?: { rang: number; closeLe: number }
}

/**
 * Fait passer le temps sur la manche : chaque énigme due — ses trois jours passés, ou tous ses essais épuisés — est
 * changée, dans l'ordre des instants, sa remplaçante reçue au même instant par les mêmes membres, leurs essais neufs
 * (une remplaçante oubliée six jours se change à son tour) ; la deuxième remplaçante d'une place pas trouvée, ou plus
 * aucune pièce à poser, et la manche se clôt sans mot, à cet instant. Rien n'est écrit ici : la lecture l'écrit
 * (`poserLaMancheDuSphinx`), et deux serveurs écrivent la même chose.
 */
export function avancer(etat: EtatDeLaManche, maintenant: number, remplacer: (ancienne: EnigmeLue, etat: EtatDeLaManche) => string | null): Avancee {
  const changements: Changement[] = []
  let courant = etat
  const m = etat.manche
  if (!m || m.closeLe !== null) return { etat, changements }
  for (;;) {
    const dues = courantes(courant.enigmes)
      .map(e => ({ e, le: changeeLe(e, courant.parts, maintenant) }))
      .filter((x): x is { e: EnigmeLue; le: number } => x.le !== null)
      .sort((a, b) => a.le - b.le || a.e.place - b.e.place)
    const due = dues[0]
    if (!due) return { etat: courant, changements }
    const { e, le } = due
    const changee: EnigmeLue = { ...e, closeLe: le, issue: 'changee' }
    const enigme = e.generation < REMPLACEMENTS_AU_PLUS ? remplacer(e, courant) : null
    if (enigme === null) {
      changements.push({ ancienne: e.id, closeLe: le })
      return {
        etat: { ...courant, manche: { ...m, closeLe: le, issue: 'abandonnee' }, enigmes: courant.enigmes.map(x => (x.id === e.id ? changee : x)) },
        changements,
        abandon: { rang: m.rang, closeLe: le },
      }
    }
    const remplacante: EnigmeLue = {
      id: idDeLEnigme(m.rang, e.place, e.generation + 1),
      manche: m.rang,
      place: e.place,
      generation: e.generation + 1,
      enigme,
      recue: jourDe(le),
      recueLe: le,
      closeLe: null,
      issue: null,
      par: null,
    }
    changements.push({ ancienne: e.id, closeLe: le, remplacante })
    const reprises = membresDe(courant.parts, e.id).map(p => ({ profileId: p.profileId, enigme: remplacante.id, recueLe: le, essais: 0, tentatives: [], ecouteeLe: null }))
    courant = {
      ...courant,
      enigmes: [...courant.enigmes.map(x => (x.id === e.id ? changee : x)), remplacante],
      parts: [...courant.parts, ...reprises],
      posees: new Set([...courant.posees, enigme]),
    }
  }
}

/**
 * Une manche neuve peut-elle s'ouvrir aujourd'hui ? Aucune encore, ou la dernière close avant aujourd'hui — résolue ou
 * sans mot, la suivante vient le lendemain. Le temps passé d'abord (`avancer`) : une manche close sans mot hier par la
 * lecture d'aujourd'hui l'est bien d'hier.
 */
export const uneMancheNeuvePeutSOuvrir = (derniere: MancheLue | null, aujourdhui: string): boolean =>
  !derniere || (derniere.closeLe !== null && jourDe(derniere.closeLe) < aujourdhui)

/** La manche neuve, en mémoire, telle que la base l'écrira : ses trois énigmes, personne encore. */
export function ouvrirLaManche(etat: EtatDeLaManche, rang: number, aujourdhui: string, quand: number, pieces: readonly Enigme[]): EtatDeLaManche {
  return {
    manche: { rang, ouverte: aujourdhui, ouverteLe: quand, closeLe: null, issue: null, divin: null, mot: null },
    enigmes: pieces.map((p, place) => ({
      id: idDeLEnigme(rang, place, 0),
      manche: rang,
      place,
      generation: 0,
      enigme: p.numero,
      recue: null,
      recueLe: null,
      closeLe: null,
      issue: null,
      par: null,
    })),
    parts: [],
    posees: new Set([...etat.posees, ...pieces.map(p => p.numero)]),
  }
}

// ── Le tirage du soir ───────────────────────────────────────────────────────
//
// Le choix du propriétaire du 13 décembre 2026 (« Tirage du soir ») : les places allaient aux premiers habitués qui
// ouvraient leur accueil — l'avantage du lève-tôt, qu'il n'avait déjà pas voulu pour le mot neuf le 26 novembre. Un
// habitué qui passe s'inscrit pour la nuit (`candidat:<jour>`) ; à minuit, le Sphinx tire au sort parmi les inscrits
// du jour qui reçoit les places — l'heure de passage ne compte plus. Le tirage se fait à la première lecture du
// lendemain, une fois (`sphinx_tirages`) ; le tiré découvre son énigme à sa visite suivante.

/** Le jour de sa ligne d'inscription au tirage de la nuit : `candidat:2026-09-26`. */
export const jourDuCandidat = (jour: string) => `candidat:${jour}`

/** Le tirage de la nuit d'hier est-il à faire ? Jamais fait, ou fait pour un jour d'avant. */
export const tirageDu = (dernier: string | null | undefined, aujourdhui: string): boolean => !dernier || dernier < jourAvant(aujourdhui)

/** Une place tirée : à qui, et quelle énigme. */
export interface PlaceTiree {
  profileId: string
  id: number
}

/**
 * Le tirage de la nuit : parmi les inscrits, ceux qui reçoivent une place aujourd'hui. Les nouveaux d'abord — qui n'a
 * jamais été d'aucune énigme de la manche —, puis ceux dont l'énigme est trouvée (« ceux qui ont déjà trouvé doivent
 * venir après ceux qui n'ont pas encore été tirés », le propriétaire, le 12 décembre 2026), chacun dans l'ordre que
 * tire sa graine (`ordre`) ; jamais deux à la fois — qui tient une énigme ouverte n'est pas tiré —, jamais une place
 * dont il a déjà été. Chacun prend la moins tenue des énigmes qui ont une place libre aujourd'hui (`placesOuvertes`),
 * puis la première : chacune a vite un premier membre. Une énigme due à changer ne prend personne ; une manche close
 * non plus.
 */
export function tirerLesPlaces(
  etat: EtatDeLaManche,
  inscrits: readonly string[],
  ordre: (profileId: string) => number,
  aujourdhui: string,
  maintenant: number,
): PlaceTiree[] {
  const m = etat.manche
  if (!m || m.closeLe !== null) return []
  const ouvertes = courantes(etat.enigmes).filter(e => estEnCours(e, etat.parts, maintenant))
  const membres = new Map(ouvertes.map(e => [e.id, membresDe(etat.parts, e.id).length]))
  const places = new Map(ouvertes.map(e => [e.id, placesOuvertes(debutDeLaPlace(etat.enigmes, e.place), m.ouverte, aujourdhui)]))
  const siennes = (p: string) => etat.parts.filter(x => x.profileId === p)
  const tient = (p: string) => siennes(p).some(x => ouvertes.some(e => e.id === x.enigme))
  const ancien = (p: string) => (siennes(p).length > 0 ? 1 : 0)
  const tires = [...new Set(inscrits)]
    .filter(p => !tient(p))
    .sort((a, b) => ancien(a) - ancien(b) || ordre(a) - ordre(b) || (a < b ? -1 : a > b ? 1 : 0))
  const attribuees: PlaceTiree[] = []
  for (const p of tires) {
    const deja = new Set(siennes(p).flatMap(x => etat.enigmes.filter(e => e.id === x.enigme).map(e => e.place)))
    const e = ouvertes
      .filter(x => !deja.has(x.place) && membres.get(x.id)! < places.get(x.id)!)
      .sort((a, b) => membres.get(a.id)! - membres.get(b.id)! || a.place - b.place)[0]
    if (!e) continue
    attribuees.push({ profileId: p, id: e.id })
    membres.set(e.id, membres.get(e.id)! + 1)
  }
  return attribuees
}

/**
 * Le mot qu'une manche résolue souffle à tous ses membres : un mot caché que personne n'a encore dans la phrase du
 * Divin du moment, sur la graine de la manche. Tous déjà trouvés : null — la phrase est retrouvée.
 */
export function motDeLaManche(caches: readonly number[], deTous: ReadonlySet<number>, hasard: () => number): number | null {
  const neufs = caches.filter(i => !deTous.has(i))
  return neufs.length === 0 ? null : neufs[Math.floor(hasard() * neufs.length)]
}

/** Une réponse déjà tentée sur cette énigme — par lui ou par un autre membre —, telle que le Sphinx la lit : redite, elle ne coûte rien. */
export const dejaTentee = (parts: readonly PartDUnMembre[], id: number, lue: string): TentativeLue | undefined =>
  membresDe(parts, id)
    .flatMap(p => p.tentatives)
    .find(t => t.lue === lue)

// ── Trouvée par un autre : la chercher soi-même ─────────────────────────────
//
// Le choix du propriétaire du 16 décembre 2026 : « quelqu'un qui résout une
// énigme laisse la personne avec elle sans avoir pu réfléchir. Encore plus
// accentué si c'était le matin et que l'autre n'a pas vu l'énigme. » Trouvée
// par un membre, l'énigme compte pour la manche — le mot vient quand les trois
// le sont — ; aux autres membres, sa réponse ne se dit plus d'office : ils la
// cherchent eux-mêmes, avec les essais qui leur restent, ou voient la réponse
// quand ils veulent — sans limite : le tableau tant que la manche est ouverte,
// l'album ensuite. Rien ne s'y gagne de plus.

/**
 * Ce que sa part d'une énigme trouvée par un autre devient (`profile_sphinx.etat`) : il l'a trouvée à son tour, il a
 * donné ses trois réponses, ou il a demandé la réponse. Jusque-là, elle reste `resolue`, comme celle de tous ses
 * membres à la bonne réponse (`resoudreLaMancheDuSphinx`). Des noms à eux : ni une visite, ni une ligne à part.
 */
export const APRES_UN_AUTRE = { trouvee: 'trouvee-apres', perdue: 'perdue-apres', vue: 'reponse-vue' } as const

/**
 * Où il en est d'une énigme qu'un autre membre a trouvée : à chercher — sa part encore telle que la bonne réponse l'a
 * laissée, un essai au moins —, trouvée à son tour, perdue — ses essais finis, avant ou après —, vue. Null, rien à
 * chercher : il l'a trouvée lui-même, elle est ouverte ou changée, ou ce n'est pas la sienne — sa réponse suit la règle
 * de toujours.
 */
export function saPartApresUnAutre(
  e: Pick<EnigmeLue, 'issue' | 'par'>,
  profileId: string,
  ligne: { etat: string; essais: number } | undefined,
): 'a-chercher' | 'trouvee' | 'perdue' | 'vue' | null {
  if (e.issue !== 'resolue' || !e.par || e.par === profileId || !ligne) return null
  if (ligne.etat === APRES_UN_AUTRE.trouvee) return 'trouvee'
  if (ligne.etat === APRES_UN_AUTRE.vue) return 'vue'
  if (ligne.etat === APRES_UN_AUTRE.perdue) return 'perdue'
  if (ligne.etat !== 'resolue') return null
  return ligne.essais >= ESSAIS_PAR_HABITUE ? 'perdue' : 'a-chercher'
}

/**
 * Sa réponse à une énigme qu'un autre a trouvée : juste, il l'a trouvée à son tour ; fausse, un essai de moins — la
 * dernière la perd, et sa réponse se dit — ; qui brûle, rien ne coûte. Ses tentatives se gardent, lues de tous ses
 * membres comme avant.
 */
export function chercherApresUnAutre(
  part: { essais: number; tentatives: readonly TentativeLue[] },
  verdict: 'juste' | 'faux' | 'brulant',
  tentative?: TentativeLue,
): { etat: string; essais: number; tentatives: TentativeLue[] } {
  if (verdict === 'juste') return { etat: APRES_UN_AUTRE.trouvee, essais: part.essais + 1, tentatives: [...part.tentatives] }
  const tentatives = tentative ? [...part.tentatives, tentative] : [...part.tentatives]
  if (verdict === 'brulant') return { etat: 'resolue', essais: part.essais, tentatives }
  const essais = part.essais + 1
  return { etat: essais >= ESSAIS_PAR_HABITUE ? APRES_UN_AUTRE.perdue : 'resolue', essais, tentatives }
}

// ── Au QG ───────────────────────────────────────────────────────────────────

/**
 * Les lignes des trois énigmes, comptées par la base pour le QG : un jour (`part:…`, `manche:…`, `rattrapage:…`), un
 * état, combien de lignes, leurs réponses fausses et tout ce qu'elles ont tenté. Jamais une ligne par profil.
 */
export interface LignesDesManchesAuQg {
  jour: string
  etat: string
  n: number
  essais: number
  tentatives: number
}

/**
 * Les manches telles que le QG les montre (`PageDuSphinxAuQg.manches`), la plus récente d'abord : place par place,
 * ce que chaque énigme est devenue et ses comptes — combien de membres, d'essais, de jours ; de la manche, ses membres,
 * son Divin si elle a soufflé un mot — jamais le mot (invariant 21) —, et ce que l'album en a rattrapé. Rien d'un
 * joueur : des comptes faits par la base. Une pièce que la réserve ne connaît plus se tait.
 */
export function manchesPourLeQg(
  manches: readonly MancheLue[],
  enigmes: readonly EnigmeLue[],
  lignes: readonly LignesDesManchesAuQg[],
  pieceDe: (numero: string) => Pick<Enigme, 'sorte' | 'difficulte'> | undefined,
  nomDuDivin: (cle: string) => string,
  aujourdhui: string,
): MancheAuQg[] {
  const parJour = new Map<string, { n: number; essais: number; tentatives: number; parEtat: Map<string, number> }>()
  for (const l of lignes) {
    const c = parJour.get(l.jour) ?? { n: 0, essais: 0, tentatives: 0, parEtat: new Map<string, number>() }
    c.n += l.n
    c.essais += l.essais
    c.tentatives += l.tentatives
    c.parEtat.set(l.etat, (c.parEtat.get(l.etat) ?? 0) + l.n)
    parJour.set(l.jour, c)
  }
  return [...manches]
    .sort((a, b) => b.rang - a.rang)
    .map((m): MancheAuQg => {
      const siennes = enigmes.filter(e => e.manche === m.rang).sort((a, b) => a.place - b.place || a.generation - b.generation)
      const close = m.closeLe !== null
      const decrites = siennes.flatMap((e): EnigmeDUneMancheAuQg[] => {
        const piece = pieceDe(e.enigme)
        if (!piece) return []
        const c = parJour.get(jourDeLaPart(m.rang, e.id))
        // Une énigme sans issue, la manche close : elle s'est arrêtée là — l'autre place a clos la manche sans mot.
        const etat: EtatDUneEnigmeDeManche = e.issue ?? (close ? 'close' : e.recue === null ? 'attend' : 'en-jeu')
        const echeance = echeanceDe(e)
        return [
          {
            numero: e.enigme,
            place: e.place + 1,
            remplacement: e.generation,
            sorte: piece.sorte === 'charade' ? 'charade' : 'enigme',
            difficulte: piece.difficulte,
            etat,
            membres: c?.n ?? 0,
            ...((etat === 'en-jeu' || etat === 'attend') && { places: placesOuvertes(debutDeLaPlace(siennes, e.place), m.ouverte, aujourdhui) }),
            ...(etat === 'en-jeu' && echeance !== null && { joursRestants: Math.max(1, ecartDeJours(aujourdhui, jourDe(echeance))) }),
            essais: c?.essais ?? 0,
            tentatives: c?.tentatives ?? 0,
          },
        ]
      })
      const rattrapees = { trouvees: 0, perdues: 0 }
      for (const [jour, c] of parJour) {
        if (!jour.startsWith(`rattrapage:${m.rang}:`)) continue
        rattrapees.trouvees += c.parEtat.get('resolue') ?? 0
        rattrapees.perdues += c.parEtat.get('perdue') ?? 0
      }
      return {
        rang: m.rang,
        ouverte: m.ouverte,
        close: m.closeLe,
        issue: m.issue,
        divin: m.issue === 'resolue' && m.divin ? { key: m.divin, nom: nomDuDivin(m.divin) } : null,
        membres: parJour.get(jourDeLaManche(m.rang))?.n ?? 0,
        enigmes: decrites,
        rattrapees,
      }
    })
}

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
