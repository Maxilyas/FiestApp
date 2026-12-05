// Le jour et la nuit : une grille à remplir de soleils (Rê) et de lunes
// (Khonsou). Autant de soleils que de lunes dans chaque ligne et chaque colonne,
// jamais trois pareils à la suite ; et entre deux cases voisines, un lien dit
// parfois si elles sont pareilles (« = ») ou contraires (« × »). C'est le
// Takuzu — le Binairo des Belges Peter De Schepper et Frank Coussement (2009),
// que LinkedIn fait jouer chaque jour depuis 2024 —, avec nos astres.
//
// Une pose : on pose et l'on ôte, un toucher fait tourner la case (vide,
// soleil, lune). Aucune grille n'est écrite : le programme les tire, et n'en
// garde que celles que la logique résout — jamais à deviner.
import { alea, melanger, parmi, type Fiche, type Moule, type Niveau, type Verdict, type Visites } from '../socle'

/** « S » un soleil, « L » une lune, « . » une case vide. */
export type Astre = 'S' | 'L'
export interface LienDAstres {
  /** Deux cases voisines, la plus petite d'abord. */
  a: number
  b: number
  /** Pareilles (« = »), ou contraires (« × »). */
  egal: boolean
}
export interface FicheDAstres extends Fiche {
  moule: 'astres'
  /** Le côté de la grille, pair. */
  cote: number
  /** Les cases données, ligne après ligne : « S », « L », ou « . » pour une case à remplir. */
  donnes: string
  liens: readonly LienDAstres[]
}
export interface EtatDAstres { cases: string }
export interface CoupDAstres { case: number; met: Astre | '.' }

const S = 1
const L = 2
const deLettre = (c: string) => (c === 'S' ? S : c === 'L' ? L : 0)
const enLettre = (v: number) => (v === S ? 'S' : v === L ? 'L' : '.')

/* ------------------------------------------------------------------ */
/* Ce qui ne tient pas                                                 */
/* ------------------------------------------------------------------ */

/** Les lignes puis les colonnes, chacune la liste de ses cases. */
const LIGNES = new Map<number, number[][]>()
function lignesDe(n: number): number[][] {
  let l = LIGNES.get(n)
  if (!l) {
    l = [
      ...Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => y * n + x)),
      ...Array.from({ length: n }, (_, x) => Array.from({ length: n }, (_, y) => y * n + x)),
    ]
    LIGNES.set(n, l)
  }
  return l
}

/**
 * Les cases qui ne tiennent pas, pour que le plateau les montre : une ligne qui a plus de la moitié d'un astre, trois
 * pareils à la suite, un lien que ses deux cases contredisent. Rien n'est refusé — on pose ce qu'on veut —, mais l'œil
 * voit tout de suite où ça coince.
 */
export function erreursDesAstres(f: Pick<FicheDAstres, 'cote' | 'liens'>, cases: string): Set<number> {
  const n = f.cote
  const faux = new Set<number>()
  for (const ligne of lignesDe(n)) {
    for (const a of ['S', 'L']) {
      if (ligne.filter(c => cases[c] === a).length > n / 2) ligne.forEach(c => cases[c] === a && faux.add(c))
    }
    for (let i = 0; i + 2 < n; i++) {
      const [x, y, z] = [ligne[i]!, ligne[i + 1]!, ligne[i + 2]!]
      if (cases[x] !== '.' && cases[x] === cases[y] && cases[y] === cases[z]) [x, y, z].forEach(c => faux.add(c))
    }
  }
  for (const l of f.liens) {
    const [x, y] = [cases[l.a], cases[l.b]]
    if (x !== '.' && y !== '.' && (x === y) !== l.egal) { faux.add(l.a); faux.add(l.b) }
  }
  return faux
}

/* ------------------------------------------------------------------ */
/* La logique                                                          */
/* ------------------------------------------------------------------ */

/**
 * Ce que la logique tire d'une grille, sans supposer : une ligne qui a sa moitié d'un astre se complète de l'autre ;
 * deux pareils côte à côte, ou séparés d'une case, imposent le contraire à côté ou entre eux ; un lien recopie, ou
 * retourne, ce qu'on sait d'un bout. Rend faux si la grille se contredit.
 */
function propager(n: number, liens: readonly LienDAstres[], g: Uint8Array): boolean {
  const lignes = lignesDe(n)
  for (let change = true; change;) {
    change = false
    const poser = (c: number, v: number): boolean => {
      if (g[c] === v) return true
      if (g[c]) return false
      g[c] = v
      change = true
      return true
    }
    for (const ligne of lignes) {
      let s = 0
      let l = 0
      for (const c of ligne) { if (g[c] === S) s++; else if (g[c] === L) l++ }
      if (s > n / 2 || l > n / 2) return false
      if (s === n / 2 || l === n / 2) for (const c of ligne) if (!g[c] && !poser(c, s === n / 2 ? L : S)) return false
      for (let i = 0; i + 2 < n; i++) {
        const [x, y, z] = [ligne[i]!, ligne[i + 1]!, ligne[i + 2]!]
        const vx = g[x]!
        const vy = g[y]!
        const vz = g[z]!
        if (vx && vx === vy && vy === vz) return false
        if (vx && vx === vy && !vz && !poser(z, 3 - vx)) return false
        if (vy && vy === vz && !vx && !poser(x, 3 - vy)) return false
        if (vx && vx === vz && !vy && !poser(y, 3 - vx)) return false
      }
    }
    for (const lien of liens) {
      const [va, vb] = [g[lien.a]!, g[lien.b]!]
      if (va && vb && (va === vb) !== lien.egal) return false
      if (va && !vb && !poser(lien.b, lien.egal ? va : 3 - va)) return false
      if (vb && !va && !poser(lien.a, lien.egal ? vb : 3 - vb)) return false
    }
  }
  return true
}

/**
 * La logique, et au besoin un essai : supposer un astre dans une case, propager, et s'il se contredit, c'est l'autre.
 * `essais` : combien de fois elle a dû supposer — zéro, la grille se lit d'un trait ; elle s'arrête si plus rien ne
 * avance. Rend la grille aussi remplie qu'elle a pu, et si elle tient.
 */
function deduire(n: number, liens: readonly LienDAstres[], depart: Uint8Array, essaisPermis: boolean): { g: Uint8Array; tient: boolean; essais: number } {
  const g = depart.slice()
  if (!propager(n, liens, g)) return { g, tient: false, essais: 0 }
  let essais = 0
  for (let avance = essaisPermis; avance && g.includes(0);) {
    avance = false
    for (let c = 0; c < g.length && !avance; c++) {
      if (g[c]) continue
      for (const v of [S, L]) {
        const t = g.slice()
        t[c] = v
        if (!propager(n, liens, t)) {
          g[c] = 3 - v
          if (!propager(n, liens, g)) return { g, tient: false, essais }
          essais++
          avance = true
          break
        }
      }
    }
  }
  return { g, tient: true, essais }
}

/** Combien de solutions, jusqu'à deux : de quoi dire qu'une grille n'en a qu'une. */
function solutions(n: number, liens: readonly LienDAstres[], depart: Uint8Array, visites?: Visites): Uint8Array[] {
  const trouvees: Uint8Array[] = []
  const chercher = (g: Uint8Array) => {
    if (trouvees.length >= 2 || (visites && ++visites.faites > visites.max)) return
    if (!propager(n, liens, g)) return
    const c = g.indexOf(0)
    if (c < 0) return void trouvees.push(g)
    for (const v of [S, L]) {
      const t = g.slice()
      t[c] = v
      chercher(t)
    }
  }
  chercher(depart.slice())
  return trouvees
}

const grilleDe = (s: string) => Uint8Array.from([...s], deLettre)
// La solution d'une fiche se garde avec elle : `verifier` et l'indice la redemandent.
const SOLUTIONS = new WeakMap<object, string | null>()
function solutionDe(f: FicheDAstres): string | null {
  if (!SOLUTIONS.has(f)) {
    const s = solutions(f.cote, f.liens, grilleDe(f.donnes))
    SOLUTIONS.set(f, s.length === 1 ? Array.from(s[0]!, enLettre).join('') : null)
  }
  return SOLUTIONS.get(f)!
}

/* ------------------------------------------------------------------ */
/* Le moule                                                            */
/* ------------------------------------------------------------------ */

const lireLaCase = (x: unknown, n: number) => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < n * n ? x : -1)

export const astres: Moule<FicheDAstres, EtatDAstres, CoupDAstres> = {
  cle: 'astres',
  nom: 'Le jour et la nuit',
  socle: 'pose',
  unite: ['astre', 'astres'],
  depart: f => ({ cases: f.donnes }),
  signature: e => e.cases,
  coups(f, e) {
    const permis: CoupDAstres[] = []
    for (let c = 0; c < f.donnes.length; c++) {
      if (f.donnes[c] !== '.') continue
      for (const met of ['S', 'L', '.'] as const) if (e.cases[c] !== met) permis.push({ case: c, met })
    }
    return permis
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche une case pour y poser un astre.' }
    const c = lireLaCase((coup as Partial<CoupDAstres>).case, f.cote)
    const met = (coup as Partial<CoupDAstres>).met
    if (c < 0 || (met !== 'S' && met !== 'L' && met !== '.')) return { refus: 'Touche une case pour y poser un astre.' }
    if (f.donnes[c] !== '.') return { refus: 'Cet astre est donné : il ne bouge pas.' }
    return { etat: { cases: e.cases.slice(0, c) + met + e.cases.slice(c + 1) } }
  },
  fini: (f, e) => (!e.cases.includes('.') && !erreursDesAstres(f, e.cases).size ? { gagne: true } : null),
  // L'en-tête compte les cases remplies, pas les touchers : une case se tourne trois fois avant d'être juste.
  jauge: (f, e) => `${[...e.cases].filter((a, c) => a !== '.' && f.donnes[c] === '.').length} sur ${[...f.donnes].filter(a => a === '.').length}`,
  mesure: (f, e) => [...e.cases].filter((a, c) => a !== '.' && f.donnes[c] === '.').length,
  verifier(f): Verdict<CoupDAstres> {
    const s = solutionDe(f)
    if (!s) return { ok: false, note: 'pas une seule solution' }
    const solution = [...s].flatMap((a, c) => (f.donnes[c] === '.' ? [{ case: c, met: a as Astre }] : []))
    return { ok: true, coups: solution.length, solution }
  },
  // D'abord défaire un astre qui n'est pas le bon, sinon poser le suivant : la grille n'a qu'une façon de finir.
  indice(f, e) {
    const s = solutionDe(f)
    if (!s) return null
    for (let c = 0; c < s.length; c++) if (e.cases[c] !== '.' && e.cases[c] !== s[c]) return { case: c, met: '.' }
    const c = e.cases.indexOf('.')
    return c < 0 ? null : { case: c, met: s[c] as Astre }
  },
  tirer: (graine, niveau) => tirerUneGrille(graine, niveau),
}

/* ------------------------------------------------------------------ */
/* Les grilles tirées                                                  */
/* ------------------------------------------------------------------ */

/**
 * Ce que demande une grille tirée, niveau par niveau — un choix de produit : son côté (huit au plus : huit cases de
 * 36 px tiennent en 328), ses liens, et si la logique peut supposer une case pour avancer — aux deux derniers
 * niveaux, elle le doit au moins une fois.
 */
export const GRILLES_DU_NIVEAU: Readonly<Record<Niveau, { cote: number; liens: readonly [number, number]; essais: boolean }>> = {
  1: { cote: 4, liens: [0, 0], essais: false },
  2: { cote: 6, liens: [2, 3], essais: false },
  3: { cote: 6, liens: [4, 6], essais: false },
  4: { cote: 6, liens: [4, 6], essais: true },
  5: { cote: 8, liens: [6, 9], essais: true },
}
const GRILLES_ESSAYEES = 20

const TITRES = ['Le jour et la nuit', 'Rê et Khonsou', 'Le ciel du temple', 'Les heures du jour', 'Le soleil et la lune', 'Les astres du plafond', 'Le calendrier des prêtres', 'L’aube et le crépuscule'] as const

/** Une grille pleine et juste, tirée case par case : chaque ligne et chaque colonne à moitié de soleils, jamais trois pareils. */
function grillePleine(hasard: () => number, n: number): Uint8Array | null {
  const g = new Uint8Array(n * n)
  let pas = 0
  const remplir = (c: number): boolean => {
    if (++pas > 20_000) return false
    if (c === g.length) return true
    for (const v of melanger(hasard, [S, L])) {
      g[c] = v
      const y = Math.floor(c / n)
      const x = c % n
      const ligne = Array.from({ length: x + 1 }, (_, i) => g[y * n + i]!)
      const colonne = Array.from({ length: y + 1 }, (_, i) => g[i * n + x]!)
      const tient = (l: number[]) => l.filter(w => w === v).length <= n / 2 && !(l.length >= 3 && l[l.length - 1] === l[l.length - 2] && l[l.length - 2] === l[l.length - 3])
      if (tient(ligne) && tient(colonne) && remplir(c + 1)) return true
    }
    g[c] = 0
    return false
  }
  return remplir(0) ? g : null
}

/**
 * Une grille se tire pleine, puis on y pose des liens et l'on efface ses cases une à une, au hasard, tant que la
 * logique la retrouve entière — sans supposer aux premiers niveaux, en supposant une case à la fois aux derniers. Ce
 * qui reste est une grille qui n'a qu'une solution, et qu'on finit sans jamais deviner.
 */
function tirerUneGrille(graine: number, niveau: Niveau): FicheDAstres {
  const hasard = alea(graine)
  const b = GRILLES_DU_NIVEAU[niveau] ?? GRILLES_DU_NIVEAU[3]
  const n = b.cote
  let garde: { donnes: string; liens: LienDAstres[] } | null = null
  let repli: { donnes: string; liens: LienDAstres[] } | null = null
  for (let essai = 0; essai < GRILLES_ESSAYEES && !garde; essai++) {
    const pleine = grillePleine(hasard, n)
    if (!pleine) continue
    const voisins = melanger(hasard, Array.from({ length: n * n }, (_, c) => c).flatMap(c => [c % n < n - 1 ? [c, c + 1] : null, c + n < n * n ? [c, c + n] : null].filter((x): x is number[] => !!x)))
    const nbLiens = b.liens[0] + Math.floor(hasard() * (b.liens[1] - b.liens[0] + 1))
    const liens = voisins.slice(0, nbLiens).map(([a, c]) => ({ a: a!, b: c!, egal: pleine[a!] === pleine[c!] })).sort((x, y) => x.a - y.a || x.b - y.b)
    const g = pleine.slice()
    for (const c of melanger(hasard, Array.from({ length: n * n }, (_, i) => i))) {
      const v = g[c]!
      g[c] = 0
      const r = deduire(n, liens, g, b.essais)
      if (!r.tient || r.g.includes(0)) g[c] = v
    }
    const donnes = Array.from(g, enLettre).join('')
    const fin = deduire(n, liens, g, b.essais)
    if (!fin.tient || fin.g.includes(0)) continue
    // Au fond, il faut supposer au moins une fois : sinon la grille du niveau 4 serait celle du niveau 3.
    if (b.essais && !deduire(n, liens, g, false).g.includes(0)) { repli ??= { donnes, liens }; continue }
    garde = { donnes, liens }
  }
  // Le tirage n'en est jamais là, mais une énigme doit toujours sortir : quatre sur quatre, une case vide par ligne.
  const sure = garde ?? repli
  const r = sure ?? { donnes: 'S.LSL.SLSL.LLSL.', liens: [] }
  return {
    id: `astres-${graine}-${niveau}`, moule: 'astres', niveau, tiree: true,
    titre: parmi(hasard, TITRES),
    source: 'Inventée par le programme, sur le modèle du Takuzu (Binairo, 2009)',
    recit: [
      'Au plafond du temple, les soleils de Rê et les lunes de Khonsou se partagent le ciel.',
      'Autant de soleils que de lunes dans chaque ligne et chaque colonne, et jamais trois pareils à la suite. Un « = » entre deux cases les veut pareilles, un « × » contraires.',
      'Complète le ciel.',
    ],
    regle: 'Touche une case : soleil, lune, vide. Autant de chaque par ligne et par colonne, jamais trois à la suite.',
    cote: sure ? n : 4,
    donnes: r.donnes,
    liens: r.liens,
  }
}

/**
 * Les trois grilles du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`).
 */
export const ASTRES: readonly FicheDAstres[] = [
  {
    id: 'astres-matin', moule: 'astres', niveau: 1,
    titre: 'Le ciel du matin',
    source: 'Gardée au Livre, sur le modèle du Takuzu (Binairo, 2009)',
    recit: [
      'Au plafond du temple, les soleils de Rê et les lunes de Khonsou se partagent le ciel.',
      'Autant de soleils que de lunes dans chaque ligne et chaque colonne, et jamais trois pareils à la suite. Un « = » entre deux cases les veut pareilles, un « × » contraires.',
      'Complète le ciel.',
    ],
    regle: 'Touche une case : soleil, lune, vide. Autant de chaque par ligne et par colonne, jamais trois à la suite.',
    cote: 4, donnes: 'S....L......S..S', liens: [],
  },
  {
    id: 'astres-midi', moule: 'astres', niveau: 2,
    titre: 'Le ciel de midi',
    source: 'Gardée au Livre, sur le modèle du Takuzu (Binairo, 2009)',
    recit: [
      'Au plafond du temple, les soleils de Rê et les lunes de Khonsou se partagent le ciel.',
      'Autant de soleils que de lunes dans chaque ligne et chaque colonne, et jamais trois pareils à la suite. Un « = » entre deux cases les veut pareilles, un « × » contraires.',
      'Complète le ciel.',
    ],
    regle: 'Touche une case : soleil, lune, vide. Autant de chaque par ligne et par colonne, jamais trois à la suite.',
    cote: 6,
    donnes: '...L...S.L..S...S...........S.LL....',
    liens: [{ a: 6, b: 12, egal: true }, { a: 21, b: 27, egal: false }, { a: 27, b: 33, egal: false }],
  },
  {
    id: 'astres-minuit', moule: 'astres', niveau: 3,
    titre: 'Le ciel de minuit',
    source: 'Gardée au Livre, sur le modèle du Takuzu (Binairo, 2009)',
    recit: [
      'Au plafond du temple, les soleils de Rê et les lunes de Khonsou se partagent le ciel.',
      'Autant de soleils que de lunes dans chaque ligne et chaque colonne, et jamais trois pareils à la suite. Un « = » entre deux cases les veut pareilles, un « × » contraires.',
      'Complète le ciel.',
    ],
    regle: 'Touche une case : soleil, lune, vide. Autant de chaque par ligne et par colonne, jamais trois à la suite.',
    cote: 6,
    donnes: '......S.....S.S.L......SS..........S',
    liens: [{ a: 14, b: 15, egal: false }, { a: 14, b: 20, egal: true }, { a: 20, b: 21, egal: false }, { a: 24, b: 30, egal: false }, { a: 25, b: 26, egal: false }],
  },
]
