// Les blocs du tombeau : une petite salle vue de dessus, des blocs de pierre,
// autant de dalles marquées d'or, et l'explorateur qui les pousse. On pousse,
// on ne tire jamais ; un seul bloc à la fois, et jamais à travers un mur. Un
// bloc poussé dans un coin n'en ressort plus : toute l'énigme est là.
//
// La mécanique — pousser sans jamais tirer — fait tout un genre de casse-tête ;
// ces salles-ci sont à nous : le programme les tire (`tirer`), et le puits en
// tire sans fin. Trois d'entre elles sont gardées au Livre, écrites en dur
// (`BLOCS`, le 5 décembre 2026).
//
// Une fiche donne `large` (le nombre de colonnes), `cases` (la salle, rangée
// après rangée : mur, sol ou dalle marquée ; hors de la salle, c'est le mur du
// tombeau), `blocs` (leurs cases au départ) et `explorateur` (la sienne). Autant
// de blocs que de dalles : la salle est faite quand chacun en couvre une.
import { alea, entier, melanger, parmi, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

export type CaseDeBlocs = 'mur' | 'sol' | 'dalle'
/** Un pas : en haut, en bas, à gauche, à droite. */
export type Direction = 'h' | 'b' | 'g' | 'd'

export interface FicheDeBlocs extends Fiche {
  moule: 'blocs'
  /** Le nombre de colonnes : huit au plus, pour des cases de 36 px dans un téléphone de 360. */
  large: number
  /** La salle, rangée après rangée. Hors d'elle, le mur du tombeau. */
  cases: readonly CaseDeBlocs[]
  /** Les cases des blocs au départ. */
  blocs: readonly number[]
  /** La case de l'explorateur au départ. */
  explorateur: number
}
export interface EtatDeBlocs {
  /** La case de l'explorateur. */
  ici: number
  /** Les cases des blocs, en ordre croissant : deux blocs ne se distinguent pas, et la signature compte sur cet ordre. */
  blocs: number[]
}
export interface CoupDeBlocs { va: Direction }

/** Les quatre pas, dans l'ordre où le parcours les essaie. L'opposé de chacun est son voisin de rang (`d ^ 1`). */
export const DIRECTIONS: readonly Direction[] = ['h', 'b', 'g', 'd']

/* ------------------------------------------------------------------ */
/* Le plan d'une salle                                                 */
/* ------------------------------------------------------------------ */

/**
 * Ce qu'on lit d'une salle une fois pour toutes : le parcours redemande à chaque état qui touche qui. Le sol y est
 * numéroté à part (`rang`) : un état se compte alors en base « nombre de cases de sol », et tient dans un entier.
 */
interface Plan {
  large: number
  /** La case d'à côté dans chaque direction (`c * 4 + d`) ; -1 pour un mur ou le bord du tombeau. */
  voisin: Int16Array
  dalle: Uint8Array
  /** Un bloc posé là peut encore gagner une dalle. Ailleurs — un coin, le long d'un mur sans dalle — il est perdu. */
  vivante: Uint8Array
  /** Le rang de chaque case parmi celles du sol (-1 pour un mur), et la case de chaque rang. */
  rang: Int16Array
  caseDuRang: Int16Array
  /** Les mêmes, sur le sol seul, par rang : ce que le parcours manie. */
  sols: number
  vr: Int16Array
  dalleR: Uint8Array
  vivanteR: Uint8Array
}

function dresser(large: number, cases: readonly CaseDeBlocs[]): Plan {
  const taille = cases.length
  const libre = (c: number) => cases[c] === 'sol' || cases[c] === 'dalle'
  const voisin = new Int16Array(taille * 4).fill(-1)
  const rang = new Int16Array(taille).fill(-1)
  const dalle = new Uint8Array(taille)
  const caseDuRang: number[] = []
  for (let c = 0; c < taille; c++) {
    if (!libre(c)) continue
    rang[c] = caseDuRang.length
    caseDuRang.push(c)
    dalle[c] = cases[c] === 'dalle' ? 1 : 0
    const x = c % large
    const autour = [c - large, c + large, x > 0 ? c - 1 : -1, x < large - 1 ? c + 1 : -1]
    autour.forEach((v, d) => { if (v >= 0 && v < taille && libre(v)) voisin[c * 4 + d] = v })
  }
  // Les cases vivantes : celles d'où un bloc, seul dans la salle, gagne encore une dalle. On les trouve à rebours, en
  // tirant un bloc depuis chaque dalle — c'est le geste inverse d'une poussée : il recule d'un pas, l'explorateur avec.
  const vivante = new Uint8Array(taille)
  const file: number[] = []
  for (let c = 0; c < taille; c++) if (dalle[c]) { vivante[c] = 1; file.push(c) }
  while (file.length) {
    const x = file.pop()!
    for (let d = 0; d < 4; d++) {
      // Poussé vers d, le bloc venait de y ; l'explorateur se tenait derrière lui, en z.
      const y = voisin[x * 4 + (d ^ 1)]!
      const z = y >= 0 ? voisin[y * 4 + (d ^ 1)]! : -1
      if (z >= 0 && !vivante[y]) { vivante[y] = 1; file.push(y) }
    }
  }
  const sols = caseDuRang.length
  const vr = new Int16Array(sols * 4).fill(-1)
  const dalleR = new Uint8Array(sols)
  const vivanteR = new Uint8Array(sols)
  caseDuRang.forEach((c, r) => {
    for (let d = 0; d < 4; d++) { const v = voisin[c * 4 + d]!; if (v >= 0) vr[r * 4 + d] = rang[v]! }
    dalleR[r] = dalle[c]!
    vivanteR[r] = vivante[c]!
  })
  return { large, voisin, dalle, vivante, rang, caseDuRang: Int16Array.from(caseDuRang), sols, vr, dalleR, vivanteR }
}

// Le plan d'une fiche se garde avec ses cases : le rejeu, le parcours et le plateau le redemandent à chaque coup.
const PLANS = new WeakMap<readonly CaseDeBlocs[], Plan>()
function planDe(f: Pick<FicheDeBlocs, 'large' | 'cases'>): Plan {
  const deja = PLANS.get(f.cases)
  if (deja && deja.large === f.large) return deja
  const p = dresser(f.large, f.cases)
  PLANS.set(f.cases, p)
  return p
}

/** La case où mène un pas d'ici, ou -1 (un mur, le bord du tombeau) : le plateau y lit quelle case touchée vaut quel pas. */
export function caseVoisine(f: Pick<FicheDeBlocs, 'large' | 'cases'>, c: number, va: Direction): number {
  const d = DIRECTIONS.indexOf(va)
  return d < 0 || !Number.isInteger(c) || c < 0 || c >= f.cases.length ? -1 : planDe(f).voisin[c * 4 + d]!
}

/* ------------------------------------------------------------------ */
/* Les états d'une salle, numérotés                                    */
/* ------------------------------------------------------------------ */

/**
 * Un état est un entier : le rang de l'explorateur, puis ceux des blocs en ordre croissant, en base `sols`. Le
 * parcours du socle range ses états sous un texte, dans une `Map` : ici, une salle de trois blocs en a cent mille, et
 * un tableau d'octets indexé par l'entier les voit tous en quelques millisecondes — sur un téléphone aussi.
 */
function espaceDe(p: Plan, k: number) {
  const F = p.sols
  const r = new Int32Array(k)
  const t = new Int32Array(k)
  const cle = (e: number, b: Int32Array): number => {
    let c = e
    let m = F
    for (let j = 0; j < k; j++) { c += b[j]! * m; m *= F }
    return c
  }
  /** Lit un état dans `r` (ses blocs) et rend l'explorateur. */
  const lire = (c: number): number => {
    const e = c % F
    c = (c - e) / F
    for (let j = 0; j < k; j++) { const x = c % F; r[j] = x; c = (c - x) / F }
    return e
  }
  const bloc = (x: number): number => { for (let j = 0; j < k; j++) if (r[j] === x) return j; return -1 }
  /** Les blocs de `r`, celui de rang j posé en v, rangés à nouveau. */
  const deplace = (j: number, v: number): Int32Array => {
    t.set(r)
    t[j] = v
    while (j > 0 && t[j - 1]! > t[j]!) { const a = t[j]!; t[j] = t[j - 1]!; t[j - 1] = a; j-- }
    while (j < k - 1 && t[j]! > t[j + 1]!) { const a = t[j]!; t[j] = t[j + 1]!; t[j + 1] = a; j++ }
    return t
  }
  /** Tous ses blocs sur une dalle — sans toucher à `r`, qu'un appelant peut être en train de lire. */
  const gagne = (c: number): boolean => {
    c = (c - (c % F)) / F
    for (let j = 0; j < k; j++) { const x = c % F; if (!p.dalleR[x]) return false; c = (c - x) / F }
    return true
  }
  /**
   * Les états d'un pas plus loin. Un bloc poussé sur une case morte n'y mène nulle part : le parcours ne l'essaie pas.
   * Le rappel reçoit l'état et sa direction ; il ne relit pas d'état (il écraserait `r`).
   */
  const suivants = (c: number, rendre: (c2: number, d: number) => void): void => {
    const e = lire(c)
    for (let d = 0; d < 4; d++) {
      const v = p.vr[e * 4 + d]!
      if (v < 0) continue
      const j = bloc(v)
      if (j < 0) { rendre(cle(v, r), d); continue }
      const w = p.vr[v * 4 + d]!
      if (w < 0 || bloc(w) >= 0 || !p.vivanteR[w]) continue
      rendre(cle(v, deplace(j, w)), d)
    }
  }
  /** Les états d'un pas plus tôt : l'explorateur qui recule — en tirant le bloc qu'il vient de pousser, ou sans. */
  const precedents = (c: number, rendre: (c2: number, d: number) => void): void => {
    const e = lire(c)
    for (let d = 0; d < 4; d++) {
      const q = p.vr[e * 4 + (d ^ 1)]!
      if (q < 0 || bloc(q) >= 0) continue
      rendre(cle(q, r), d)
      const b = p.vr[e * 4 + d]!
      const j = b >= 0 ? bloc(b) : -1
      if (j >= 0) rendre(cle(q, deplace(j, e)), d)
    }
  }
  return { total: F ** (k + 1), r, cle, lire, gagne, suivants, precedents }
}

/** Au-delà, un tableau d'octets par état pèserait trop : aucune salle tirée n'en approche (huit sur six, trois blocs : 48 puissance 4, 5,3 millions au plus). */
const ETATS_NUMEROTES_MAX = 1 << 23
/** Ce que le parcours visite au plus, comme celui du socle. */
const ETATS_VISITES_MAX = 400_000

/**
 * Le plus court chemin d'un état jusqu'au but, en pas : la suite des directions, ou null s'il n'y en a pas. Le
 * parcours en largeur marque la profondeur de chaque état (`prof`, profondeur + 1) ; le chemin se relit à rebours,
 * d'un état à un précédent d'une profondeur de moins.
 */
function resoudre(p: Plan, ici: number, blocs: readonly number[]): number[] | null {
  const k = blocs.length
  const es = espaceDe(p, k)
  if (es.total > ETATS_NUMEROTES_MAX) return null
  const rangs = blocs.map(b => p.rang[b] ?? -1).sort((a, b) => a - b)
  const moi = p.rang[ici] ?? -1
  if (moi < 0 || rangs.some(x => x < 0 || x === moi) || new Set(rangs).size !== k) return null
  if (rangs.some(x => !p.vivanteR[x])) return null
  const depart = es.cle(moi, Int32Array.from(rangs))
  if (es.gagne(depart)) return []
  const prof = new Uint8Array(es.total)
  prof[depart] = 1
  let front = [depart]
  let vus = 1
  let but = -1
  for (let n = 1; front.length && n < 255 && but < 0 && vus <= ETATS_VISITES_MAX; n++) {
    const suivant: number[] = []
    for (const c of front) {
      es.suivants(c, c2 => {
        if (prof[c2]) return
        prof[c2] = n + 1
        suivant.push(c2)
        if (but < 0 && es.gagne(c2)) but = c2
      })
      if (but >= 0) break
    }
    vus += suivant.length
    front = suivant
  }
  if (but < 0) return null
  const chemin: number[] = []
  for (let c = but, n = prof[but]! - 1; n > 0; n--) {
    let avant = -1
    let par = -1
    es.precedents(c, (c2, d) => { if (avant < 0 && prof[c2] === n) { avant = c2; par = d } })
    chemin.push(par)
    c = avant
  }
  return chemin.reverse()
}

/* ------------------------------------------------------------------ */
/* Le moule                                                            */
/* ------------------------------------------------------------------ */

// Son champ à lui seulement : un `va` hérité d'un prototype n'est pas un pas que le téléphone a envoyé.
const lireLaDirection = (coup: unknown): number => {
  if (typeof coup !== 'object' || coup === null || Array.isArray(coup) || !Object.hasOwn(coup, 'va')) return -1
  return (DIRECTIONS as readonly unknown[]).indexOf((coup as Record<string, unknown>).va)
}

export const blocs: Moule<FicheDeBlocs, EtatDeBlocs, CoupDeBlocs> = {
  cle: 'blocs',
  nom: 'Les blocs du tombeau',
  socle: 'chemin',
  unite: ['pas', 'pas'],
  depart: f => ({ ici: f.explorateur, blocs: [...f.blocs].sort((a, b) => a - b) }),
  // Un caractère par case : un parcours du socle (`plusCourt`) qui passerait par ici rangerait des dizaines de milliers
  // d'états sous ce texte.
  signature: e => String.fromCharCode(48 + e.ici, ...e.blocs.map(b => 48 + b)),
  coups(f, e) {
    const p = planDe(f)
    // Un bloc déjà perdu dans un coin : d'ici, plus rien ne mène au but, et le parcours n'a pas à voir toute la salle pour
    // le comprendre. Un bloc qu'on y pousserait, de même : `jouer` l'accepte, le parcours ne l'essaie pas.
    if (e.blocs.some(b => !p.vivante[b])) return []
    const permis: CoupDeBlocs[] = []
    DIRECTIONS.forEach((va, d) => {
      const v = p.voisin[e.ici * 4 + d]!
      if (v < 0) return
      if (e.blocs.includes(v)) {
        const w = p.voisin[v * 4 + d]!
        if (w < 0 || e.blocs.includes(w) || !p.vivante[w]) return
      }
      permis.push({ va })
    })
    return permis
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const d = lireLaDirection(coup)
    if (d < 0) return { refus: 'Un pas à la fois : touche une case voisine, ou une flèche.' }
    const p = planDe(f)
    const v = p.voisin[e.ici * 4 + d]!
    if (v < 0) return { refus: 'Un mur te barre le passage.' }
    const i = e.blocs.indexOf(v)
    if (i < 0) return { etat: { ici: v, blocs: e.blocs } }
    const w = p.voisin[v * 4 + d]!
    if (w < 0) return { refus: 'Derrière ce bloc, le mur : il ne bougera pas de ce côté.' }
    if (e.blocs.includes(w)) return { refus: 'Deux blocs à la file, c’est trop lourd : on n’en pousse qu’un à la fois.' }
    const apres = e.blocs.slice()
    apres[i] = w
    return { etat: { ici: v, blocs: apres.sort((a, b) => a - b) } }
  },
  fini(f, e) {
    const p = planDe(f)
    return e.blocs.every(b => p.dalle[b]) ? { gagne: true } : null
  },
  // Le parcours du socle irait aussi, mais une salle de trois blocs lui prend plus de cent millisecondes sur un ordinateur,
  // quatre fois plus sur un téléphone — qui résout l'énigme en l'ouvrant ; celui-ci, une vingtaine au plus.
  verifier(f): Verdict<CoupDeBlocs> {
    const chemin = resoudre(planDe(f), f.explorateur, f.blocs)
    if (!chemin) return { ok: false, note: 'aucune solution' }
    return { ok: true, coups: chemin.length, solution: chemin.map(d => ({ va: DIRECTIONS[d]! })) }
  },
  // Le pas suivant du plus court chemin d'ici, par le même parcours : celui du socle, d'un état sans issue, verrait toute
  // la salle avant de se taire.
  indice(f, e) {
    if (blocs.fini(f, e)) return null
    const chemin = resoudre(planDe(f), e.ici, e.blocs)
    return chemin?.length ? { va: DIRECTIONS[chemin[0]!]! } : null
  },
  tirer: (graine, niveau) => tirerUneSalle(graine, niveau),
}

/* ------------------------------------------------------------------ */
/* Les salles tirées                                                   */
/* ------------------------------------------------------------------ */

/**
 * Ce que demande une salle tirée, niveau par niveau — un choix de produit, mesuré par le tirage lui-même : ses
 * dimensions (colonnes et rangées, sans le mur du tombeau qui l'entoure ; huit colonnes au plus pour 36 px par case
 * dans 360, six rangées au plus pour que la salle et sa croix tiennent ensemble en 360 × 640), ses murs intérieurs
 * (piliers et couloir), ses blocs, la fourchette de son plus court chemin en pas, et les détours que le juge exige.
 */
export const SALLES_DU_NIVEAU: Readonly<Record<Niveau, {
  large: readonly [number, number]
  haut: readonly [number, number]
  murs: readonly [number, number]
  blocs: number
  pas: readonly [number, number]
  detours: number
}>> = {
  1: { large: [5, 6], haut: [4, 5], murs: [2, 4], blocs: 1, pas: [8, 16], detours: 1 },
  2: { large: [6, 7], haut: [5, 5], murs: [3, 6], blocs: 2, pas: [16, 28], detours: 2 },
  3: { large: [7, 7], haut: [5, 6], murs: [5, 8], blocs: 2, pas: [24, 40], detours: 3 },
  4: { large: [7, 8], haut: [5, 6], murs: [6, 9], blocs: 3, pas: [30, 50], detours: 4 },
  5: { large: [8, 8], haut: [6, 6], murs: [7, 11], blocs: 3, pas: [40, 72], detours: 5 },
}

const TITRES = [
  'La chambre du scribe', 'Le couloir des offrandes', 'La salle des jarres', 'Le caveau du prêtre', 'La salle des canopes',
  'L’antichambre scellée', 'Le trésor du vizir', 'La crypte aux lampes', 'Le magasin du pharaon', 'La salle des barques',
  'La niche de l’embaumeur', 'Le caveau des scarabées', 'La chapelle des stèles', 'La salle des papyrus',
] as const
const NOMBRES = ['', 'un', 'deux', 'trois', 'quatre'] as const

/** Ce que le juge lit du plus court chemin d'une salle. */
interface Mesure {
  pas: number
  /** Le moins de poussées qu'ait reçu un bloc : un bloc poussé une fois était déjà presque sur sa dalle. */
  moinsPousse: number
  /** Les élans au-delà d'un par bloc : chaque fois qu'il faut le contourner pour le pousser d'un autre côté, ou y revenir. */
  tours: number
  /** Les fois où l'on revient à un bloc après en avoir poussé un autre : on en a déplacé un pour passer. */
  reprises: number
  /** Les pas avant la première poussée : une promenade, qui allonge le compte sans rien demander. */
  approche: number
}

/** La salle, tirée à la graine : ses murs, puis ses dalles. Null quand les murs ne lui laissent pas assez de sol. */
function tracer(hasard: () => number, large: number, haut: number, murs: number, k: number): CaseDeBlocs[] | null {
  const taille = large * haut
  const cases: CaseDeBlocs[] = Array.from({ length: taille }, () => 'sol')
  const sol = () => cases.reduce((n, c) => n + (c === 'mur' ? 0 : 1), 0)
  // D'un seul tenant : sinon une dalle ou un bloc tomberait hors de portée.
  const connexe = () => {
    const depart = cases.indexOf('sol')
    const vu = new Uint8Array(taille)
    const file = [depart]
    vu[depart] = 1
    let n = 1
    while (file.length) {
      const c = file.pop()!
      const x = c % large
      for (const v of [c - large, c + large, x > 0 ? c - 1 : -1, x < large - 1 ? c + 1 : -1]) {
        if (v >= 0 && v < taille && !vu[v] && cases[v] !== 'mur') { vu[v] = 1; n++; file.push(v) }
      }
    }
    return n === sol()
  }
  const poser = (c: number): boolean => {
    if (cases[c] === 'mur') return false
    cases[c] = 'mur'
    if (connexe()) return true
    cases[c] = 'sol'
    return false
  }
  let poses = 0
  // Un couloir : un pan de mur qui part du bord, sur deux à quatre cases. Il fait de la salle deux pièces qui se
  // touchent, et c'est là qu'un bloc mal poussé bouche le passage.
  if (hasard() < 0.7) {
    const enLargeur = large >= haut ? hasard() < 0.6 : hasard() < 0.4
    const long = enLargeur ? large : haut
    const travers = enLargeur ? haut : large
    const ligne = entier(hasard, 1, travers - 2)
    const longueur = entier(hasard, 2, Math.min(4, long - 2))
    const duDebut = hasard() < 0.5
    for (let i = 0; i < longueur && poses < murs; i++) {
      const le = duDebut ? i : long - 1 - i
      const c = enLargeur ? ligne * large + le : le * large + ligne
      if (poser(c)) poses++
    }
  }
  // Un coin rogné, parfois : la salle n'est plus un rectangle.
  if (hasard() < 0.5 && poses < murs) {
    const coin = parmi(hasard, [0, large - 1, taille - large, taille - 1])
    if (poser(coin)) poses++
  }
  // Des piliers, là où ils ne coupent pas la salle.
  for (let essai = 0; poses < murs && essai < 60; essai++) if (poser(entier(hasard, 0, taille - 1))) poses++
  if (sol() < k * 3 + 4) return null
  // Les dalles, au hasard du sol.
  const libres = melanger(hasard, cases.flatMap((c, i) => (c === 'sol' ? [i] : [])))
  for (const c of libres.slice(0, k)) cases[c] = 'dalle'
  return cases
}

/**
 * Le plus court chemin d'un état, lu sur la carte des distances que la marche arrière a dressée : chaque pas va à un
 * état d'un pas plus près du but — en gardant sa direction quand il le peut, pour ne pas compter un élan de trop. On y
 * suit chaque bloc, pour savoir qui a été poussé, combien, et dans quel ordre.
 */
function mesurer(es: ReturnType<typeof espaceDe>, p: Plan, prof: Uint8Array, depart: number): Mesure {
  es.lire(depart)
  // Chaque bloc garde son numéro tout le long du chemin : l'état, lui, ne les distingue pas.
  const ou = Array.from(es.r)
  const poussees = ou.map(() => 0)
  const elans = ou.map(() => 0)
  const touches = new Set<number>()
  let avant = -1
  let pousse = -1
  let dernierPousse = -1
  let reprises = 0
  let total = 0
  let approche = 0
  for (let c = depart, n = prof[depart]! - 1; n > 0; n--) {
    const choix: { c: number; d: number }[] = []
    es.suivants(c, (c2, d) => { if (prof[c2] === n) choix.push({ c: c2, d }) })
    const pris = choix.find(x => x.d === avant) ?? choix[0]!
    const v = p.vr[es.lire(c) * 4 + pris.d]!
    const i = ou.indexOf(v)
    if (i >= 0) {
      ou[i] = p.vr[v * 4 + pris.d]!
      poussees[i]!++
      total++
      // Un élan neuf : ce bloc-là n'était pas poussé au pas d'avant, ou pas dans ce sens.
      if (!(pousse === i && avant === pris.d)) {
        elans[i]!++
        if (dernierPousse !== i && touches.has(i)) reprises++
        dernierPousse = i
        touches.add(i)
      }
    } else if (!total) approche++
    pousse = i
    avant = pris.d
    c = pris.c
  }
  return {
    pas: prof[depart]! - 1,
    moinsPousse: Math.min(...poussees),
    tours: elans.reduce((a, b) => a + b, 0) - elans.filter(x => x > 0).length,
    reprises,
    approche,
  }
}

/**
 * Le juge anti-fadeur, en une phrase : une salle passe si son plus court chemin tombe dans la fourchette du niveau sans
 * qu'une promenade l'allonge (trois pas au plus avant la première poussée), si chaque bloc y est poussé deux fois au
 * moins (aucun n'était presque sur sa dalle), et si l'on doit y contourner un bloc ou revenir à un bloc après en avoir
 * déplacé un autre au moins autant de fois que le niveau l'exige (`detours`, une reprise comptant double) — jamais une
 * poussée droite par bloc ; entre deux départs qui passent, il garde celui qui en demande le plus.
 */
const noteDe = (m: Mesure): number => m.tours + 2 * m.reprises
const APPROCHE_MAX = 3
const passe = (m: Mesure, niveau: Niveau): boolean => {
  const b = SALLES_DU_NIVEAU[niveau]
  return m.pas >= b.pas[0] && m.pas <= b.pas[1] && m.approche <= APPROCHE_MAX && m.moinsPousse >= 2 && m.tours >= 1 && noteDe(m) >= b.detours
}

/** Combien de salles le tirage trace au plus, et combien de départs il juge dans chacune. */
const SALLES_ESSAYEES = 12
const DEPARTS_JUGES = 160

/** Une salle retenue par le tirage : son plan, son départ (un état numéroté), et son rang pour le juge. */
interface Retenue { cases: CaseDeBlocs[]; large: number; plan: Plan; k: number; depart: number; rang: number }

/**
 * Une salle se tire **à rebours**, depuis sa fin : les blocs posés sur leurs dalles, l'explorateur n'importe où, on les
 * tire au lieu de les pousser — le geste inverse. Une marche arrière en largeur, depuis toutes ces fins à la fois,
 * donne à chaque départ qu'elle atteint son plus court chemin exact : la salle est toujours faisable, et l'on sait en
 * combien de pas avant de la proposer. Le juge choisit ensuite le départ, parmi ceux de la fourchette du niveau.
 */
function tirerUneSalle(graine: number, niveau: Niveau): FicheDeBlocs {
  const hasard = alea(graine)
  const bareme = SALLES_DU_NIVEAU[niveau] ?? SALLES_DU_NIVEAU[3]
  const k = bareme.blocs
  let gardee: Retenue | null = null
  // À défaut d'une salle qui passe le juge : la plus riche de celles qui tombent dans la fourchette, sinon la plus longue.
  let repli: Retenue | null = null
  for (let essai = 0; essai < SALLES_ESSAYEES && !gardee; essai++) {
    const large = entier(hasard, bareme.large[0], bareme.large[1])
    const haut = entier(hasard, bareme.haut[0], bareme.haut[1])
    const cases = tracer(hasard, large, haut, entier(hasard, bareme.murs[0], bareme.murs[1]), k)
    if (!cases) continue
    const plan = dresser(large, cases)
    const es = espaceDe(plan, k)
    if (es.total > ETATS_NUMEROTES_MAX) continue
    // Les fins : les blocs sur les dalles, l'explorateur sur n'importe quelle autre case du sol.
    const dalles = Int32Array.from({ length: plan.sols }, (_, r) => r).filter(r => plan.dalleR[r] === 1)
    const prof = new Uint8Array(es.total)
    let front: number[] = []
    for (let moi = 0; moi < plan.sols; moi++) {
      if (plan.dalleR[moi]) continue
      const c = es.cle(moi, dalles)
      prof[c] = 1
      front.push(c)
    }
    // La marche arrière ne va pas plus loin que le niveau ne le demande : au-delà, rien ne serait proposé. C'est aussi ce
    // qui borne son temps, et celui du parcours qui vérifiera la salle.
    const candidats: number[] = []
    let plusLoin: number[] = []
    for (let n = 1; front.length && n <= bareme.pas[1]; n++) {
      const suivant: number[] = []
      for (const c of front) es.precedents(c, c2 => { if (!prof[c2]) { prof[c2] = n + 1; suivant.push(c2) } })
      if (suivant.length) plusLoin = suivant
      if (n >= bareme.pas[0]) candidats.push(...suivant)
      front = suivant
    }
    const retenir = (depart: number, rang: number): Retenue => ({ cases, large, plan, k, depart, rang })
    if (!candidats.length) {
      const loin = plusLoin.length ? prof[plusLoin[0]!]! - 1 : 0
      if (loin > 0 && (!repli || loin > repli.rang)) repli = retenir(plusLoin[0]!, loin)
      continue
    }
    for (const c of melanger(hasard, candidats).slice(0, DEPARTS_JUGES)) {
      const m = mesurer(es, plan, prof, c)
      const rang = noteDe(m) * 1000 + m.pas
      if (passe(m, niveau)) { if (!gardee || rang > gardee.rang) gardee = retenir(c, rang) }
      else if (!repli || 1e6 + rang > repli.rang) repli = retenir(c, 1e6 + rang)
    }
  }
  return ficheTiree(graine, niveau, hasard, gardee ?? repli ?? salleDeSecours())
}

/** Si aucune salle tracée ne donnait rien — le tirage n'en est jamais là, mais une énigme doit toujours sortir : une salle sûre. */
function salleDeSecours(): Retenue {
  const cases: CaseDeBlocs[] = Array.from({ length: 20 }, (_, i) => (i === 13 ? 'dalle' : 'sol'))
  const plan = dresser(5, cases)
  return { cases, large: 5, plan, k: 1, depart: espaceDe(plan, 1).cle(plan.rang[6]!, Int32Array.from([plan.rang[11]!])), rang: 0 }
}

function ficheTiree(graine: number, niveau: Niveau, hasard: () => number, s: Retenue): FicheDeBlocs {
  const es = espaceDe(s.plan, s.k)
  const moi = es.lire(s.depart)
  const blocsDuDepart = Array.from(es.r, r => s.plan.caseDuRang[r]!)
  const k = blocsDuDepart.length
  const n = NOMBRES[k] ?? String(k)
  const un = k === 1
  return {
    id: `blocs-${graine}-${niveau}`,
    moule: 'blocs',
    niveau,
    tiree: true,
    titre: parmi(hasard, TITRES),
    source: 'Inventée par le programme : des blocs à pousser sur les dalles du tombeau',
    recit: un
      ? ['Une salle du tombeau, un bloc de pierre, une dalle marquée d’or.', 'Le prêtre l’avait posé sur sa dalle ; je l’en ai tiré.', 'Remets-le en le poussant : tu ne sais pas tirer, toi.']
      : [
          `Une salle du tombeau, ${n} blocs de pierre, autant de dalles marquées d’or.`,
          'Les prêtres les avaient posés sur leurs dalles ; je les en ai tirés.',
          'Remets-les en les poussant : tu ne sais pas tirer, et deux blocs à la file sont trop lourds pour toi.',
        ],
    regle: 'Touche une case voisine, ou une flèche : tu pousses le bloc devant toi.',
    large: s.large,
    cases: s.cases,
    blocs: blocsDuDepart,
    explorateur: s.plan.caseDuRang[moi]!,
  }
}

/* ------------------------------------------------------------------ */

/**
 * Les trois salles du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`).
 */
export const BLOCS: readonly FicheDeBlocs[] = [
  {
    id: 'blocs-carrier', moule: 'blocs', niveau: 1,
    titre: 'Le tombeau du carrier',
    source: 'Gardée au Livre : des blocs à pousser sur les dalles du tombeau',
    recit: [
      'Une salle du tombeau, un bloc de pierre, une dalle marquée d’or.',
      'Le prêtre l’avait posé sur sa dalle ; je l’en ai tiré.',
      'Remets-le en le poussant : tu ne sais pas tirer, toi.',
    ],
    regle: 'Touche une case voisine, ou une flèche : tu pousses le bloc devant toi.',
    large: 6,
    cases: ['dalle', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'mur', 'sol', 'sol', 'sol', 'sol', 'sol', 'mur', 'sol', 'sol', 'sol'],
    blocs: [22],
    explorateur: 15,
  },
  {
    id: 'blocs-macon', moule: 'blocs', niveau: 2,
    titre: 'Le tombeau du maçon',
    source: 'Gardée au Livre : des blocs à pousser sur les dalles du tombeau',
    recit: [
      'Une salle du tombeau, deux blocs de pierre, autant de dalles marquées d’or.',
      'Les prêtres les avaient posés sur leurs dalles ; je les en ai tirés.',
      'Remets-les en les poussant : tu ne sais pas tirer, et deux blocs à la file sont trop lourds pour toi.',
    ],
    regle: 'Touche une case voisine, ou une flèche : tu pousses le bloc devant toi.',
    large: 7,
    cases: ['sol', 'dalle', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'mur', 'mur', 'mur', 'dalle', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol'],
    blocs: [11, 17],
    explorateur: 25,
  },
  {
    id: 'blocs-architecte', moule: 'blocs', niveau: 3,
    titre: 'Le tombeau de l’architecte',
    source: 'Gardée au Livre : des blocs à pousser sur les dalles du tombeau',
    recit: [
      'Une salle du tombeau, deux blocs de pierre, autant de dalles marquées d’or.',
      'Les prêtres les avaient posés sur leurs dalles ; je les en ai tirés.',
      'Remets-les en les poussant : tu ne sais pas tirer, et deux blocs à la file sont trop lourds pour toi.',
    ],
    regle: 'Touche une case voisine, ou une flèche : tu pousses le bloc devant toi.',
    large: 7,
    cases: ['mur', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'mur', 'sol', 'mur', 'mur', 'mur', 'mur', 'sol', 'sol', 'sol', 'sol', 'sol', 'dalle', 'sol', 'mur', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'sol', 'mur', 'dalle'],
    blocs: [26, 29],
    explorateur: 22,
  },
]
