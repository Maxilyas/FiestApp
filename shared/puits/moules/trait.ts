// D’un seul trait : tracer une figure sans lever le doigt et sans repasser sur
// un trait. Euler en donne la règle en 1736 : on ne traverse un point qu’en y
// usant deux traits, donc seuls le départ et l’arrivée peuvent en voir partir
// un nombre impair. Deux points impairs au plus, ou la figure ne se trace pas —
// et il lui faut alors moitié moins de traits de plume qu’elle a de points
// impairs, la règle que Dudeney rappelle à son n° 240.
//
// Le coup est un trait tracé, d’un point à un autre. Où l’on a posé le doigt
// avant de tracer vit dans le plateau : la règle déduit où est la plume du
// dernier trait, et un trait tracé quand elle est levée en commence un autre.
import { pluriel, type Fiche, type Moule, type Verdict } from '../socle'

export interface FicheDeTrait extends Fiche {
  moule: 'trait'
  /** Leurs places, en pourcentages du cadre. */
  points: readonly (readonly [number, number])[]
  /** Des paires de points. */
  traits: readonly (readonly [number, number])[]
  /** Combien de fois on peut lever le doigt (aucune, sinon). */
  levees?: number
}
export interface EtatDeTrait {
  /** Les traits déjà tracés, par leur rang dans la fiche. */
  faits: number[]
  /** Où est la plume, ou null quand le doigt est levé (au départ, ou après une impasse). */
  fin: number | null
  /** Les traits de plume entamés. */
  plume: number
  /** Le joueur a dit que c’était impossible. */
  renonce: boolean
}
export type CoupDeTrait = { trait: [number, number] } | { impossible: true }

/** Les traits qui partent encore d’un point. */
export const traitsLibres = (f: FicheDeTrait, e: EtatDeTrait, p: number): number[] => f.traits.flatMap((t, k) => (t.includes(p) && !e.faits.includes(k) ? [k] : []))
/** L’autre bout d’un trait. */
export const boutDuTrait = (f: FicheDeTrait, k: number, p: number): number => (f.traits[k]![0] === p ? f.traits[k]![1] : f.traits[k]![0])
/** Les traits de plume qu’on peut entamer : la première plus une par levée permise. */
export const plumesDe = (f: FicheDeTrait): number => (f.levees || 0) + 1

export const trait: Moule<FicheDeTrait, EtatDeTrait, CoupDeTrait> = {
  cle: 'trait',
  nom: 'D’un seul trait',
  socle: 'pose',
  unite: ['trait', 'traits'],
  depart: () => ({ faits: [], fin: null, plume: 0, renonce: false }),
  jauge: (f, e) => `${e.faits.length} ${e.faits.length > 1 ? 'traits' : 'trait'} sur ${f.traits.length}`,
  coups(f, e) {
    if (e.fin === null) {
      if (e.plume >= plumesDe(f)) return []
      return f.traits.flatMap((t, k): CoupDeTrait[] => (e.faits.includes(k) ? [] : [{ trait: [t[0], t[1]] }, { trait: [t[1], t[0]] }]))
    }
    return traitsLibres(f, e, e.fin).map(k => ({ trait: [e.fin!, boutDuTrait(f, k, e.fin!)] as [number, number] }))
  },
  jouer(f, e, coup) {
    // Le coup vient d’un téléphone : rien ne dit qu’il a la forme d’un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Trace un trait entre deux points.' }
    const c = coup as { impossible?: unknown; trait?: unknown }
    if ('impossible' in c) {
      if (c.impossible !== true) return { refus: 'Trace un trait entre deux points.' }
      return f.impossible ? { etat: { ...e, renonce: true } } : { refus: 'Si, c’est possible.' }
    }
    if (!Array.isArray(c.trait) || c.trait.length !== 2) return { refus: 'Trace un trait entre deux points.' }
    const [a, b] = c.trait as unknown[]
    const point = (p: unknown): p is number => Number.isInteger(p) && (p as number) >= 0 && (p as number) < f.points.length
    if (!point(a) || !point(b)) return { refus: 'Il n’y a pas de point là.' }
    if (e.fin !== null && a !== e.fin) return { refus: 'Ton doigt est posé ailleurs : va vers un point voisin.' }
    if (e.fin === null && e.plume >= plumesDe(f)) return { refus: 'Plus de levée : tu ne peux plus repartir.' }
    const k = f.traits.findIndex(t => t.includes(a) && t.includes(b) && a !== b)
    if (k < 0) return { refus: 'Aucun trait ne joint ces deux points.' }
    if (e.faits.includes(k)) return { refus: 'Tu es déjà passé par ce trait.' }
    const suite: EtatDeTrait = { ...e, faits: [...e.faits, k], fin: b, plume: e.fin === null ? e.plume + 1 : e.plume }
    /* Dans une impasse, le doigt se lève de lui-même s’il reste une levée. On
       ne le lève jamais avant : un trait de plume qu’on pousse jusqu’au bout
       ne coûte rien, et la règle tient en une phrase. */
    if (suite.faits.length < f.traits.length && !traitsLibres(f, suite, b).length && suite.plume < plumesDe(f)) suite.fin = null
    return { etat: suite }
  },
  fini(f, e) {
    if (e.renonce || e.faits.length === f.traits.length) return { gagne: true }
    if (e.fin !== null && !traitsLibres(f, e, e.fin).length) return { perdu: f.levees ? 'Une impasse, et plus une levée. L’encre s’efface.' : 'Une impasse, et il reste des traits. L’encre s’efface.' }
    return null
  },
  verifier(f): Verdict<CoupDeTrait> {
    const impairs = f.points.filter((_, p) => f.traits.filter(t => t.includes(p)).length % 2).length
    // D’un seul tenant : la règle des points impairs ne vaut que pour une figure dont tous les traits se rejoignent.
    const vus = new Set<number>([f.traits[0]![0]])
    for (let grandit = true; grandit;) {
      grandit = false
      for (const [a, b] of f.traits) if (vus.has(a) !== vus.has(b)) { vus.add(a); vus.add(b); grandit = true }
    }
    if (f.traits.some(([a]) => !vus.has(a))) return { ok: false, note: 'la figure est en plusieurs morceaux' }
    const faut = Math.max(1, impairs / 2)
    if (f.impossible) return faut > plumesDe(f) ? { ok: true, solution: [{ impossible: true }], note: `impossible, prouvé par le programme : ${impairs} points impairs` } : { ok: false, note: 'elle se trace' }
    if (faut !== plumesDe(f)) return { ok: false, note: `${impairs} points impairs : il faut ${pluriel(faut, 'trait de plume', 'traits de plume')}, pas ${plumesDe(f)}` }
    /* Le retour arrière joue les coups mêmes du joueur. D’un seul trait, il
       compte tous les tracés ; à plusieurs traits de plume, ils se comptent
       par millions, et le premier suffit — la règle d’Euler a déjà dit
       qu’on ne fait pas mieux. */
    let total = 0
    let solution: CoupDeTrait[] | null = null
    const chemin: CoupDeTrait[] = []
    const descend = (e: EtatDeTrait): void => {
      if (trait.fini(f, e)) { total++; solution = solution || chemin.slice(); return }
      for (const coup of trait.coups!(f, e)) {
        const suite = trait.jouer(f, e, coup).etat
        if (!suite) continue
        const fin = trait.fini(f, suite)
        if (fin && 'perdu' in fin) continue
        chemin.push(coup)
        descend(suite)
        chemin.pop()
        if (f.levees && solution) return
      }
    }
    descend(trait.depart(f, 0))
    if (!solution) return { ok: false, note: 'aucun tracé' }
    return { ok: true, coups: f.traits.length, solution, note: f.levees ? `${pluriel(faut, 'trait de plume', 'traits de plume')}, pas un de moins : ${impairs} points impairs` : pluriel(total, 'tracé') }
  },
}

/* ------------------------------------------------------------------ */

const REGLE = 'Touche un point pour partir, puis un point voisin pour tracer.'
const EULER = 'la règle est d’Euler, Solutio problematis ad geometriam situs pertinentis, 1736'

export const TRAITS: readonly FicheDeTrait[] = [
  {
    id: 'maison-nicolas', moule: 'trait', niveau: 1,
    titre: 'La maison',
    source: 'Tradition allemande : « Das ist das Haus vom Nikolaus », huit syllabes pour huit traits',
    recit: [
      'Les enfants d’Allemagne la tracent en chantant : une syllabe par trait, huit en tout.',
      'Un carré, ses deux diagonales, un toit.',
      'D’un seul trait : sans lever le doigt, sans repasser sur un trait.',
    ],
    regle: REGLE,
    points: [[27, 35], [73, 35], [73, 100], [27, 100], [50, 0]],
    traits: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [0, 4], [1, 4]],
  },
  {
    id: 'enveloppe-ouverte', moule: 'trait', niveau: 2,
    titre: 'L’enveloppe ouverte',
    source: `Tradition des cours d’école ; ${EULER}`,
    recit: [
      'Une enveloppe, le rabat relevé.',
      'Ses plis se croisent au milieu : c’est un point, on peut y tourner.',
      'D’un seul trait : sans lever le doigt, sans repasser sur un trait.',
    ],
    regle: REGLE,
    points: [[14, 40], [86, 40], [86, 100], [14, 100], [50, 70], [50, 0]],
    traits: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4], [0, 5], [1, 5]],
  },
  {
    id: 'enveloppe-fermee', moule: 'trait', niveau: 3,
    titre: 'L’enveloppe fermée',
    source: `Tradition des cours d’école ; ${EULER}`,
    recit: [
      'Le rabat est retombé : il ne reste que le rectangle et ses plis.',
      'D’un seul trait, encore : sans lever le doigt, sans repasser sur un trait.',
    ],
    regle: REGLE,
    points: [[10, 14], [90, 14], [90, 86], [10, 86], [50, 50]],
    traits: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]],
    impossible: true,
    explication: [
      'Un point qu’on traverse use deux traits : un pour arriver, un pour repartir.',
      'Seuls le départ et l’arrivée peuvent donc en voir partir un nombre impair. Ici, les quatre coins en ont trois.',
      'Quatre points impairs pour deux places : c’est impossible, Euler l’a montré en 1736.',
    ],
  },
  {
    id: 'pavillon', moule: 'trait', niveau: 4,
    titre: 'Le pavillon',
    source: 'D’après H. E. Dudeney, Amusements in Mathematics, n° 240 (« The Union Jack »), 1917 — son pavillon, réduit à des traits simples',
    recit: [
      'Un pavillon : son cadre, sa croix droite, sa croix en biais.',
      'D’un seul trait, personne ne le trace. Je t’accorde trois levées de doigt : quatre traits de plume.',
      'Chaque trait de plume va jusqu’à l’impasse. Là, ton doigt se lève, et tu repars d’où tu veux.',
    ],
    regle: 'Touche un point pour partir, puis un point voisin. Trois levées, pas une de plus.',
    points: [[2, 6], [50, 6], [98, 6], [2, 50], [50, 50], [98, 50], [2, 94], [50, 94], [98, 94]],
    traits: [[0, 1], [1, 2], [2, 5], [5, 8], [8, 7], [7, 6], [6, 3], [3, 0], [1, 4], [4, 7], [3, 4], [4, 5], [0, 4], [4, 8], [2, 4], [4, 6]],
    levees: 3,
    explication: [
      'Huit points voient partir trois traits : les quatre coins et les quatre milieux.',
      'Un trait de plume en règle deux, son départ et son arrivée : il en faut donc quatre, c’est la règle que donne Dudeney.',
      'Pars chaque fois d’un de ces huit points, et ne finis jamais au centre.',
    ],
  },
]
