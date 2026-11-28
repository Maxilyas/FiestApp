// Les sentiers à thème : un sujet de la campagne (`shared/sujets.ts`) — une
// époque, un fil rouge — monté en six paliers de dix questions, des plus
// faciles aux plus pointues. Le propriétaire voulait des sentiers « orientés
// sur un thème précis » sans que ce soit compliqué (le 10 octobre 2026) :
// après les chapitres des douze sentiers (`shared/chapitres.ts`), ceux-ci
// prennent les sujets que la base pose déjà — cent questions chacun au
// moins, de sept catégories —, sans une question de plus à écrire.
//
// Leur règle tient en une ligne : six paliers de dix questions, sept bonnes
// réponses pour passer, sans vies — on y apprend, on n'y perd rien. Ni
// portrait ni titre : chaque bonne réponse paie comme en série, et les
// étoiles disent la meilleure note de chaque palier.
//
// Depuis le 12 octobre 2026, la page les appelle des parcours de thème, et
// leurs paliers des étapes : ils ont quitté le dessous des douze sentiers,
// dont ils n'ont ni les vies ni les avatars, pour l'onglet « Apprendre » —
// sous le carnet d'abord, puis, le 28 novembre 2026, dans leur volet à eux
// (`client/src/views/Parcours.tsx`), avec trois pistes de trophées qui
// comptent leurs étapes validées (`statsDesParcours`). Le code et les tables
// gardent leurs noms d'avant.

import type { IssueDEpreuve, Melange, RegleDuPalier } from './sentiers'
import type { QuestionDeCampagne } from './campagne'
import type { DivinDescendu } from './divins'

export const PALIERS_D_UN_SUJET = 6
export const QUESTIONS_D_UN_PALIER_DE_SUJET = 10
/** Sept sur dix : la même exigence que dix sur seize, sur une épreuve plus courte. */
export const SEUIL_D_UN_SUJET = 7

/**
 * Sous ce nombre de questions, un sujet n'a pas de sentier : six paliers en
 * posent soixante, et une épreuve ratée se rejoue sur d'autres questions.
 */
export const QUESTIONS_POUR_UN_SENTIER_DE_SUJET = 60

/** Des faciles aux difficiles, sans experte : un sujet se monte, il ne se gagne pas à l'usure. */
const MELANGES: readonly Melange[] = [
  { facile: 10 },
  { facile: 7, moyen: 3 },
  { facile: 4, moyen: 6 },
  { moyen: 8, difficile: 2 },
  { moyen: 5, difficile: 5 },
  { moyen: 2, difficile: 8 },
]

/**
 * Les paliers d'un sentier à thème, dans la forme de ceux des sentiers :
 * le tirage d'une épreuve les lit pareil (`tirerUneEpreuve`). Chaque palier
 * pose tout le sujet — ses sous-thèmes servis à tour de rôle —, sans vrai ou
 * faux dès le troisième.
 */
export const PALIERS_DES_SUJETS: readonly RegleDuPalier[] = MELANGES.map((melange, i) => ({
  n: i + 1,
  melange,
  seuil: SEUIL_D_UN_SUJET,
  avatar: null,
  maitre: false,
  sansVraiFaux: i + 1 >= 3,
  touteLaCategorie: true,
}))

export function regleDuPalierDeSujet(n: unknown): RegleDuPalier | null {
  return typeof n === 'number' && Number.isInteger(n) ? (PALIERS_DES_SUJETS[n - 1] ?? null) : null
}

// Les épreuves des sentiers comptent sur seize questions (`issueDe`) ; celles-ci
// sur dix : la même règle, à leur mesure.

/** Où en est une épreuve de sujet : validée dès sept, ratée dès que sept ne sont plus possibles. */
export function issueDuSujet(justes: number, repondues: number, seuil = SEUIL_D_UN_SUJET): IssueDEpreuve | null {
  if (justes >= seuil) return 'validee'
  if (repondues - justes > QUESTIONS_D_UN_PALIER_DE_SUJET - seuil) return 'ratee'
  return null
}

/** Elle s'arrête à la dixième question, ou dès qu'elle est ratée ; validée, elle continue pour les étoiles. */
export function epreuveDeSujetFinie(justes: number, repondues: number, seuil = SEUIL_D_UN_SUJET): boolean {
  return repondues >= QUESTIONS_D_UN_PALIER_DE_SUJET || issueDuSujet(justes, repondues, seuil) === 'ratee'
}

/** Ses étoiles : une à sept, deux à neuf, trois sans faute. */
export function etoilesDuSujet(justes: number, seuil = SEUIL_D_UN_SUJET): 0 | 1 | 2 | 3 {
  if (justes < seuil) return 0
  if (justes >= QUESTIONS_D_UN_PALIER_DE_SUJET) return 3
  return justes >= seuil + Math.ceil((QUESTIONS_D_UN_PALIER_DE_SUJET - seuil) / 2) ? 2 : 1
}

/** Un sentier à thème, tel que sa tuile le montre. */
export interface SentierDeSujet {
  sujet: string
  /** Les paliers validés, de 0 à 6. */
  paliers: number
  /** La meilleure note de chaque palier (1 à 6), en étoiles ; 0 : jamais validé. */
  etoiles: number[]
}

/** Une étape validée, telle que le journal la garde : son sujet, son palier, sa note et le seuil de son jour. */
export interface EtapeValidee {
  sujet: string
  palier: number
  justes: number
  seuil: number
}

/**
 * Où en est chaque parcours, de ses étapes validées : la plus haute, et la
 * meilleure note de chacune. La page des parcours et ses trophées lisent les
 * mêmes lignes par la même règle — comptées deux fois, elles finissaient par
 * dire deux nombres.
 */
export function parcoursLus(validees: readonly EtapeValidee[]): Map<string, SentierDeSujet> {
  const lus = new Map<string, SentierDeSujet>()
  for (const v of validees) {
    if (!regleDuPalierDeSujet(v.palier)) continue
    let s = lus.get(v.sujet)
    if (!s) lus.set(v.sujet, (s = { sujet: v.sujet, paliers: 0, etoiles: PALIERS_DES_SUJETS.map(() => 0) }))
    s.paliers = Math.max(s.paliers, v.palier)
    s.etoiles[v.palier - 1] = Math.max(s.etoiles[v.palier - 1], etoilesDuSujet(v.justes, v.seuil))
  }
  return lus
}

/** Un parcours accompli : sa sixième étape validée. */
export const parcoursAccompli = (s: Pick<SentierDeSujet, 'paliers'>): boolean => s.paliers >= PALIERS_D_UN_SUJET

/**
 * Ce que les trophées des parcours comptent (le 28 novembre 2026 : un
 * parcours accompli ne laissait qu'une couronne sur sa ligne) : les parcours
 * accomplis, leurs étoiles — la meilleure note de chaque étape validée,
 * additionnées —, et les familles où l'un d'eux est accompli (`familleDe` :
 * le catalogue des sujets reste hors de ce fichier, que le QG lit aussi).
 */
export function statsDesParcours(
  parcours: Iterable<Pick<SentierDeSujet, 'sujet' | 'paliers' | 'etoiles'>>,
  familleDe: (sujet: string) => string | undefined,
): { parcoursAccomplis: number; etoilesDesParcours: number; famillesDeParcours: number } {
  let parcoursAccomplis = 0
  let etoilesDesParcours = 0
  const familles = new Set<string>()
  for (const s of parcours) {
    etoilesDesParcours += s.etoiles.reduce((n, e) => n + e, 0)
    if (!parcoursAccompli(s)) continue
    parcoursAccomplis++
    const famille = familleDe(s.sujet)
    if (famille) familles.add(famille)
  }
  return { parcoursAccomplis, etoilesDesParcours, famillesDeParcours: familles.size }
}

/** Pourquoi un parcours lui est proposé : il l'a commencé, son carnet en tient des questions, c'est le sujet de sa dernière série — ou, faute de mieux, un sujet d'une famille. */
export type RaisonDuParcours = 'commence' | 'carnet' | 'serie' | 'famille'

export interface ParcoursPropose {
  sujet: string
  raison: RaisonDuParcours
  /** Pour le carnet : combien de ses questions parlent de ce sujet. */
  n?: number
}

/** Deux propositions à qui a déjà une étape en route ou un parcours commencé ; trois à qui n'a rien joué. */
export const PARCOURS_PROPOSES = 2
export const PARCOURS_POUR_COMMENCER = 3

/** Un hasard rejouable d'une graine (mulberry32) : les propositions ne changent pas sous le doigt d'un rendu à l'autre. */
function hasardDe(graine: number): () => number {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Les parcours qu'on lui propose, en tête de leur volet (le 28 novembre
 * 2026 : quatre-vingt-dix-neuf lignes toutes pareilles, « à commencer ·
 * facile », et rien pour choisir) — chacun avec sa raison, que la page dit :
 * ceux qu'il a commencés, le plus avancé d'abord ; puis les sujets dont son
 * carnet tient des questions, le plus chargé d'abord ; puis celui de sa
 * dernière série. Jamais celui dont l'étape attend — son bouton est
 * au-dessus —, ni un parcours accompli. Ce qui manque se tire au hasard, une
 * famille différente à chaque fois (`familleDe`, parmi `familles`) : qui n'a
 * rien joué en reçoit trois, de trois familles. Rien de la semaine, rien à
 * faire avant une date : le choix du propriétaire, le même jour.
 */
export function parcoursPourToi(
  etat: EtatDesSujets,
  ce: {
    /** Ce que son carnet tient, sujet par sujet (`EtatDuCarnet.sujets`). */
    carnet?: readonly { sujet: string; enTout: number }[]
    /** Le sujet de sa dernière série (`sujetRetenu`). */
    retenu?: string | null
    familleDe: (sujet: string) => string | undefined
    /** Les familles où tirer ce qui manque. */
    familles: readonly string[]
    graine: number
  },
): ParcoursPropose[] {
  const enRoute = etat.epreuve?.sujet
  const libres = etat.sujets.filter(s => s.sujet !== enRoute && !parcoursAccompli(s))
  const commences = libres.filter(s => s.paliers > 0).sort((a, b) => b.paliers - a.paliers)
  const combien = enRoute || commences.length > 0 ? PARCOURS_PROPOSES : PARCOURS_POUR_COMMENCER
  const proposes: ParcoursPropose[] = []
  const pris = new Set<string>()
  const proposer = (p: ParcoursPropose) => {
    if (proposes.length >= combien || pris.has(p.sujet)) return
    pris.add(p.sujet)
    proposes.push(p)
  }
  for (const s of commences) proposer({ sujet: s.sujet, raison: 'commence' })
  const ouverts = new Set(libres.map(s => s.sujet))
  for (const c of [...(ce.carnet ?? [])].filter(c => c.enTout > 0 && ouverts.has(c.sujet)).sort((a, b) => b.enTout - a.enTout)) {
    proposer({ sujet: c.sujet, raison: 'carnet', n: c.enTout })
  }
  if (ce.retenu && ouverts.has(ce.retenu)) proposer({ sujet: ce.retenu, raison: 'serie' })
  // Le reste au hasard : les familles battues, une pas encore proposée d'abord — dans l'ordre de l'écran, un nouveau
  // venu n'aurait jamais vu ni une époque ni un fil rouge.
  const hasard = hasardDe(ce.graine)
  const familles = [...ce.familles]
  for (let i = familles.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1))
    ;[familles[i], familles[j]] = [familles[j], familles[i]]
  }
  for (let tour = 0; proposes.length < combien && tour < 2; tour++) {
    for (const famille of familles) {
      if (proposes.length >= combien) break
      if (tour === 0 && proposes.some(p => ce.familleDe(p.sujet) === famille)) continue
      const candidats = libres.filter(s => !pris.has(s.sujet) && s.paliers === 0 && ce.familleDe(s.sujet) === famille)
      if (candidats.length > 0) proposer({ sujet: candidats[Math.floor(hasard() * candidats.length)].sujet, raison: 'famille' })
    }
  }
  return proposes
}

/** Une épreuve de sujet, telle que sa page la reprend : jamais la bonne réponse de la question en cours. */
export interface EpreuveDeSujet {
  id: string
  sujet: string
  palier: number
  /** Un palier déjà validé, rejoué. */
  rejeu: boolean
  seuil: number
  justes: number
  fausses: number
  total: number
  issue: IssueDEpreuve | null
  finie: boolean
  question?: QuestionDeCampagne
}

/** Les sentiers à thème (`GET /api/campagne/sujets`) : ceux que la base sert, et l'épreuve laissée en route. */
export interface EtatDesSujets {
  sujets: SentierDeSujet[]
  epreuve: EpreuveDeSujet | null
}

/** Ce que dit une réponse d'épreuve de sujet : la bonne, l'anecdote, et la suite. */
export interface ReponseDuSujet {
  juste: boolean
  bonne: number
  anecdote: string | null
  /** L'expérience de cette réponse, celle d'une bonne réponse en série. */
  xp: number
  epreuve: EpreuveDeSujet
  /** Finie et validée : ses étoiles, et si c'est sa meilleure note sur ce palier. */
  etoiles?: number
  record?: boolean
  /** Finie : les paliers de la campagne qu'elle a fait tomber (Le Marathonien), et ce qu'ils ouvrent. */
  recompenses?: { key: string; emoji: string; title: string }[]
  legendaires?: string[]
  /** Le Divin qui est descendu sur son étape — à lui seul, avec son récit (invariant 21). */
  divins?: DivinDescendu[]
}
