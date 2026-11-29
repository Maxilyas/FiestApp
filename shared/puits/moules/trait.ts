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
//
// Le moule tire aussi ses figures, sur un treillis de points : des traits droits,
// en biais, et un point là où deux biais se croisent. Une figure tirée a deux
// points impairs, et deux seulement : elle se trace d’un trait, mais pas depuis
// n’importe où — c’est l’énigme. Une fois sur cinq à partir du niveau 2, un trait
// de plus ou de moins lui en donne quatre : elle a la même mine, et ne se trace
// plus.
import { alea, entier, melanger, parmi, pluriel, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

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
    // D’un seul trait, les tracés se comptent sans se suivre un à un (`tracesDe`) : une figure tirée de vingt traits en
    // a des dizaines de milliers, et le retour arrière d’en dessous mettait deux secondes à les compter.
    if (!f.levees && f.traits.length <= 30) {
      const r = tracesDe(f)
      return r.solution ? { ok: true, coups: f.traits.length, solution: r.solution, note: pluriel(r.total, 'tracé') } : { ok: false, note: 'aucun tracé' }
    }
    /* Le retour arrière joue les coups mêmes du joueur, levées comprises — elles
       se déduisent de l’impasse, et un compte ne les verrait pas. À plusieurs
       traits de plume, les tracés se comptent par millions, et le premier
       suffit — la règle d’Euler a déjà dit qu’on ne fait pas mieux. */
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
  /* Une figure au hasard sur le treillis du niveau, réparée jusqu’à n’avoir que
     deux points impairs, puis jugée à la chance d’un doigt qui part du bon point
     et prend chaque fois un trait au hasard (`GABARITS_DU_TRAIT`) : c’est elle
     qui dit si la figure tend des pièges — un pont qu’on brûle trop tôt, un
     croisement qui ferme une boucle —, bien plus que son nombre de traits. */
  tirer(graine, niveau) {
    const hasard = alea(graine * 5381 + niveau * 7919)
    const g = GABARITS_DU_TRAIT[niveau]
    const impossible = niveau >= 2 && hasard() < PART_DES_IMPOSSIBLES_DU_TRAIT
    for (let essai = 0; essai < 3000; essai++) {
      const [colonnes, lignes] = parmi(hasard, g.treillis)
      const dessin = dessinAuHasard(colonnes, lignes, entier(hasard, g.traits[0], g.traits[1]), hasard)
      if (!dessin) continue
      const f = enFigure(dessin)
      if (f.traits.length < g.traits[0] || f.traits.length > g.traits[1]) continue
      const chance = chanceDe(f)
      if (chance < g.chance[0] || chance > g.chance[1]) continue
      // L’impossible part d’une figure qui se trace, à sa mesure : il en garde la taille et l’air.
      const juge = impossible ? rendreImpossible(dessin, hasard) : dessin
      if (!juge) continue
      return ficheTiree(juge, niveau)
    }
    throw new Error(`Aucune figure de niveau ${niveau} pour la graine ${graine}.`)
  },
}

/* ------------------------------------------------------------------ */
/* Compter les tracés                                                  */
/* ------------------------------------------------------------------ */

/** Les traits de chaque point : le trait, et le point où il mène. */
const autourDe = (f: Pick<FicheDeTrait, 'points' | 'traits'>): [number, number][][] => {
  const autour: [number, number][][] = f.points.map(() => [])
  f.traits.forEach(([a, b], k) => { autour[a]!.push([k, b]); autour[b]!.push([k, a]) })
  return autour
}

/**
 * Les tracés d’un seul trait, comme le joueur les joue : un point de départ, puis
 * un trait libre après l’autre. Ce qui reste à faire ne dépend que d’où est la
 * plume et des traits déjà tracés — on le compte donc une fois par paire, jamais
 * par chemin : quelques milliers de paires là où vingt traits font des dizaines
 * de milliers de tracés. Trente traits au plus : un trait par bit.
 */
function tracesDe(f: FicheDeTrait): { total: number; solution: CoupDeTrait[] | null } {
  const n = f.points.length
  const autour = autourDe(f)
  const plein = 2 ** f.traits.length - 1
  const memo = new Map<number, number>()
  const reste = (p: number, faits: number): number => {
    if (faits === plein) return 1
    const cle = faits * n + p
    let r = memo.get(cle)
    if (r === undefined) {
      r = 0
      for (const [k, q] of autour[p]!) if (!(faits & (1 << k))) r += reste(q, faits | (1 << k))
      memo.set(cle, r)
    }
    return r
  }
  let total = 0
  for (let p = 0; p < n; p++) if (autour[p]!.length) total += reste(p, 0)
  // La solution : du premier point qui part, chaque fois le premier trait d’où l’on finit encore.
  const depart = autour.findIndex((l, p) => l.length && reste(p, 0) > 0)
  if (depart < 0) return { total, solution: null }
  const solution: CoupDeTrait[] = []
  for (let p = depart, faits = 0; faits !== plein;) {
    const [k, q] = autour[p]!.find(([k, q]) => !(faits & (1 << k)) && reste(q, faits | (1 << k)) > 0)!
    solution.push({ trait: [p, q] })
    faits |= 1 << k
    p = q
  }
  return { total, solution }
}

/** La chance d’un doigt qui part d’un bon point — un impair, pris au hasard —, puis prend chaque fois un trait libre au hasard. */
function chanceDe(f: FicheDeTrait): number {
  const n = f.points.length
  const autour = autourDe(f)
  const plein = 2 ** f.traits.length - 1
  const memo = new Map<number, number>()
  const chance = (p: number, faits: number): number => {
    if (faits === plein) return 1
    const cle = faits * n + p
    let r = memo.get(cle)
    if (r === undefined) {
      const libres = autour[p]!.filter(([k]) => !(faits & (1 << k)))
      r = libres.reduce((s, [k, q]) => s + chance(q, faits | (1 << k)), 0) / (libres.length || 1)
      memo.set(cle, r)
    }
    return r
  }
  const bons = autour.flatMap((l, p) => (l.length % 2 ? [p] : []))
  return bons.reduce((s, p) => s + chance(p, 0), 0) / (bons.length || 1)
}

/* ------------------------------------------------------------------ */
/* Le tirage                                                           */
/* ------------------------------------------------------------------ */

/**
 * Le barème du tirage, un choix de produit mesuré par le programme : le treillis
 * (colonnes × lignes de points), le nombre de traits, et la chance qu’a un doigt
 * parti du bon point d’aller au bout en choisissant au hasard — d’un peu plus
 * d’une fois sur trois au niveau 1 (jamais à coup sûr : un trait sans détour à
 * choisir n’est pas une énigme) à moins d’une fois sur quatre au niveau 5.
 */
export const GABARITS_DU_TRAIT: Readonly<Record<Niveau, { treillis: readonly (readonly [number, number])[]; traits: readonly [number, number]; chance: readonly [number, number] }>> = {
  1: { treillis: [[3, 3]], traits: [7, 9], chance: [0.35, 0.85] },
  2: { treillis: [[3, 3], [4, 3]], traits: [9, 12], chance: [0.25, 0.7] },
  3: { treillis: [[4, 3]], traits: [11, 14], chance: [0.15, 0.5] },
  4: { treillis: [[4, 3], [4, 4]], traits: [13, 16], chance: [0.1, 0.35] },
  5: { treillis: [[4, 4], [5, 3]], traits: [15, 19], chance: [0, 0.25] },
}
/** Une figure tirée sur cinq ne se trace pas, à partir du niveau 2 : assez pour qu’on y pense, trop peu pour qu’on le parie. */
export const PART_DES_IMPOSSIBLES_DU_TRAIT = 1 / 5

/** Un segment du treillis : deux points voisins, de côté, de haut en bas ou en biais. Un biais dit sa case, pour se croiser. */
interface Segment { a: number; b: number; caseDe?: number }
const TREILLIS = new Map<string, Segment[]>()
function segmentsDe(colonnes: number, lignes: number): Segment[] {
  const cle = `${colonnes}x${lignes}`
  let s = TREILLIS.get(cle)
  if (!s) {
    s = []
    const id = (r: number, c: number) => r * colonnes + c
    for (let r = 0; r < lignes; r++) {
      for (let c = 0; c < colonnes; c++) {
        if (c < colonnes - 1) s.push({ a: id(r, c), b: id(r, c + 1) })
        if (r < lignes - 1) s.push({ a: id(r, c), b: id(r + 1, c) })
        if (r < lignes - 1 && c < colonnes - 1) {
          s.push({ a: id(r, c), b: id(r + 1, c + 1), caseDe: r * (colonnes - 1) + c })
          s.push({ a: id(r, c + 1), b: id(r + 1, c), caseDe: r * (colonnes - 1) + c })
        }
      }
    }
    TREILLIS.set(cle, s)
  }
  return s
}

/** Une figure en segments du treillis : ce que le tirage fait pousser et répare, avant d’en faire des points et des traits. */
interface Dessin { colonnes: number; lignes: number; pris: Set<number> }

const degres = (d: Dessin): number[] => {
  const deg = new Array<number>(d.colonnes * d.lignes).fill(0)
  const s = segmentsDe(d.colonnes, d.lignes)
  for (const k of d.pris) { deg[s[k]!.a]!++; deg[s[k]!.b]!++ }
  return deg
}
const impairsDe = (d: Dessin): number[] => degres(d).flatMap((x, i) => (x % 2 ? [i] : []))
function dUnTenant(d: Dessin): boolean {
  const s = segmentsDe(d.colonnes, d.lignes)
  const ks = [...d.pris]
  if (!ks.length) return false
  const vus = new Set([s[ks[0]!]!.a])
  for (let grandit = true; grandit;) {
    grandit = false
    for (const k of ks) if (vus.has(s[k]!.a) !== vus.has(s[k]!.b)) { vus.add(s[k]!.a); vus.add(s[k]!.b); grandit = true }
  }
  return ks.every(k => vus.has(s[k]!.a))
}
/** Deux biais dans la même case se croisent : chacun s’y coupe en deux, autour d’un point, et compte pour deux traits. */
const croisees = (d: Dessin): Set<number> => {
  const s = segmentsDe(d.colonnes, d.lignes)
  const vues = new Map<number, number>()
  for (const k of d.pris) if (s[k]!.caseDe != null) vues.set(s[k]!.caseDe!, (vues.get(s[k]!.caseDe!) ?? 0) + 1)
  return new Set([...vues].flatMap(([c, x]) => (x === 2 ? [c] : [])))
}
const traitsDu = (d: Dessin): number => d.pris.size + 2 * croisees(d).size

/**
 * Une figure d’un seul tenant qui pousse segment après segment depuis un premier,
 * jusqu’à `voulus` traits ; puis on la répare. Un segment entre deux points
 * impairs les rend pairs tous deux — on l’ajoute, ou on l’ôte s’il y est et que
 * la figure tient sans lui. Deux impairs loin l’un de l’autre : un segment de
 * plus en déplace un vers ses voisins, jusqu’à ce qu’ils se touchent.
 */
function dessinAuHasard(colonnes: number, lignes: number, voulus: number, hasard: () => number): Dessin | null {
  const s = segmentsDe(colonnes, lignes)
  const d: Dessin = { colonnes, lignes, pris: new Set([Math.floor(hasard() * s.length)]) }
  while (traitsDu(d) < voulus) {
    const deg = degres(d)
    const voisins = s.flatMap((x, k) => (!d.pris.has(k) && (deg[x.a]! > 0 || deg[x.b]! > 0) ? [k] : []))
    if (!voisins.length) return null
    d.pris.add(parmi(hasard, voisins))
  }
  for (let pas = 0; pas < 24; pas++) {
    const impairs = impairsDe(d)
    if (impairs.length === 2) return d
    const deg = degres(d)
    if (!impairs.length) {
      // Toute la figure est paire : elle se tracerait de partout. Un segment de plus entre deux de ses points en fait deux impairs.
      const entre = s.flatMap((x, k) => (!d.pris.has(k) && deg[x.a]! > 0 && deg[x.b]! > 0 ? [k] : []))
      if (!entre.length) return null
      d.pris.add(parmi(hasard, entre))
      continue
    }
    const entreImpairs = melanger(hasard, s.flatMap((x, k) => (deg[x.a]! % 2 && deg[x.b]! % 2 ? [k] : [])))
    let fait = false
    for (const k of entreImpairs) {
      if (!d.pris.has(k)) { d.pris.add(k); fait = true; break }
      d.pris.delete(k)
      if (dUnTenant(d)) { fait = true; break }
      d.pris.add(k)
    }
    if (fait) continue
    const u = parmi(hasard, impairs)
    const vers = s.flatMap((x, k) => (!d.pris.has(k) && (x.a === u || x.b === u) ? [k] : []))
    if (!vers.length) return null
    d.pris.add(parmi(hasard, vers))
  }
  return null
}

/** Deux impairs de plus : un segment ajouté ou ôté entre deux points pairs de la figure, qui reste d’un tenant. */
function rendreImpossible(d: Dessin, hasard: () => number): Dessin | null {
  const s = segmentsDe(d.colonnes, d.lignes)
  const deg = degres(d)
  for (const k of melanger(hasard, s.flatMap((x, k) => (deg[x.a]! > 0 && deg[x.b]! > 0 && deg[x.a]! % 2 === 0 && deg[x.b]! % 2 === 0 ? [k] : [])))) {
    const autre: Dessin = { ...d, pris: new Set(d.pris) }
    if (autre.pris.has(k)) autre.pris.delete(k)
    else autre.pris.add(k)
    if (dUnTenant(autre) && impairsDe(autre).length === 4) return autre
  }
  return null
}

/**
 * Les points et les traits d’un dessin. Le treillis se met à l’échelle de la
 * figure, des cases carrées sur le cadre du plateau d’un téléphone (272 × 192
 * pixels entre ses marges, en 360 de large) : jamais deux points à moins de
 * 44 pixels, même le croisement d’une case et ses quatre coins sur un treillis
 * de quatre lignes. Les points se rangent dans l’ordre de lecture, que le
 * lecteur d’écran suit.
 */
function enFigure(d: Dessin): FicheDeTrait {
  const s = segmentsDe(d.colonnes, d.lignes)
  const x = new Map<string, [number, number]>()
  const lieu = (c: number, r: number) => { const k = `${c},${r}`; if (!x.has(k)) x.set(k, [c, r]); return k }
  const brut: [string, string][] = []
  const croix = croisees(d)
  for (const k of [...d.pris].sort((a, b) => a - b)) {
    const { a, b, caseDe } = s[k]!
    const pa = [a % d.colonnes, Math.floor(a / d.colonnes)] as const
    const pb = [b % d.colonnes, Math.floor(b / d.colonnes)] as const
    if (caseDe != null && croix.has(caseDe)) {
      const m = lieu((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2)
      brut.push([lieu(...pa), m], [m, lieu(...pb)])
    } else brut.push([lieu(...pa), lieu(...pb)])
  }
  const lieux = [...x.values()]
  const [cmin, cmax] = [Math.min(...lieux.map(p => p[0])), Math.max(...lieux.map(p => p[0]))]
  const [rmin, rmax] = [Math.min(...lieux.map(p => p[1])), Math.max(...lieux.map(p => p[1]))]
  const pas = Math.min(cmax > cmin ? 272 / (cmax - cmin) : Infinity, rmax > rmin ? 192 / (rmax - rmin) : Infinity)
  const ordre = [...x.keys()].sort((u, v) => x.get(u)![1] - x.get(v)![1] || x.get(u)![0] - x.get(v)![0])
  const rang = new Map(ordre.map((k, i) => [k, i]))
  const points = ordre.map(k => {
    const [c, r] = x.get(k)!
    return [Math.round(50 + ((c - (cmin + cmax) / 2) * pas * 100) / 272), Math.round(50 + ((r - (rmin + rmax) / 2) * pas * 100) / 192)] as const
  })
  const traits = brut.map(([u, v]) => [rang.get(u)!, rang.get(v)!] as const)
  return { id: '', moule: 'trait', niveau: 1, titre: '', source: '', recit: [], regle: '', points, traits }
}

const UNITES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt', 'vingt et un', 'vingt-deux', 'vingt-trois']
const majuscule = (s: string): string => s[0]!.toUpperCase() + s.slice(1)

function ficheTiree(d: Dessin, niveau: Niveau): FicheDeTrait {
  const { points, traits } = enFigure(d)
  const impairs = points.filter((_, p) => traits.filter(t => t.includes(p)).length % 2).length
  const impossible = impairs > 2
  const nombre = UNITES[traits.length] ?? String(traits.length)
  // Le même récit pour la figure qui se trace et pour celle qui ne se trace pas : il ne dit rien de plus de l’une que de l’autre.
  return {
    id: `trait-${d.colonnes}x${d.lignes}-${[...d.pris].sort((a, b) => a - b).join('.')}`, moule: 'trait', niveau, tiree: true,
    titre: `Une figure de ${nombre} traits`,
    source: `Tirée par le programme, sur le modèle des figures d’un seul trait ; ${EULER}`,
    recit: [
      `J’ai tracé dans le sable une figure de ${nombre} traits${croisees(d).size ? ', et marqué d’un point chaque croisement : on peut y tourner' : ''}.`,
      'Refais-la d’un seul trait : sans lever le doigt, sans repasser sur un trait. Ou dis-moi que c’est impossible.',
    ],
    regle: REGLE,
    points, traits,
    ...(impossible
      ? {
          impossible: true,
          explication: [
            'Un point qu’on traverse use deux traits : un pour arriver, un pour repartir.',
            `Seuls le départ et l’arrivée peuvent donc en voir partir un nombre impair. Ici, ${UNITES[impairs]} points en ont un nombre impair.`,
            `${majuscule(UNITES[impairs]!)} points impairs pour deux places : c’est impossible, Euler l’a montré en 1736.`,
          ],
        }
      : {}),
  }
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
