// Le scarabée mécanique : un scarabée d'or que les prêtres ont fait de leurs
// mains, et qui n'obéit qu'à ce qu'on grave sur sa tablette — avancer d'une
// dalle, tourner à gauche, tourner à droite, allumer le brasero où il se tient.
// On grave, on le lance, il déroule la tablette d'un bout à l'autre ; il doit
// allumer tous les braseros de la salle sans tomber dans le vide. Plus bas dans
// le puits, la tablette a une formule : quelques instructions gravées à part,
// qu'un seul signe fait réciter d'un coup — et c'est là que tout se joue.
//
// La programmation par un petit être qu'on mène de case en case a une longue
// histoire : la tortue de Logo (Seymour Papert et les siens, au MIT, à la fin des
// années 1960), Karel le robot (Richard Pattis, 1981), puis bien des jeux. On en
// prend l'idée, avec nos salles et nos signes : le programme les tire, et trois
// d'entre elles sont gardées au Livre, écrites en dur (`SCARABEE`, le
// 5 décembre 2026) — le serveur ne tend jamais une graine qui les referait.
//
// Un chemin, mais qui se compte autrement : graver, effacer, lancer sont des
// coups — « Annuler » efface le dernier signe gravé —, et c'est la longueur du
// programme qui se compare au plus court (`mesure`, `shared/puits/socle.ts`),
// formule comprise. Un lancer qui échoue est un refus que le Sphinx dit en mots :
// il ne coûte rien, on corrige et l'on relance.
import { alea, entier, melanger, parmi, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

/** Avancer, tourner à gauche, tourner à droite, allumer, réciter la formule. */
export type Instruction = 'a' | 'g' | 'd' | 'l' | 'f'
export const INSTRUCTIONS: readonly Instruction[] = ['a', 'g', 'd', 'l', 'f']
/** Les deux listes qu'on grave : la tablette, que le scarabée déroule, et la formule, qu'un « f » lui fait réciter. */
export type Liste = 'tablette' | 'formule'
/** Où regarde le scarabée : en haut, à droite, en bas, à gauche — dans le sens des aiguilles d'une montre. */
export type Cap = 0 | 1 | 2 | 3

export interface FicheDuScarabee extends Fiche {
  moule: 'scarabee'
  large: number
  haut: number
  /** Les dalles, rangée après rangée : « . » le vide, « s » le sol, « b » un brasero. */
  sol: string
  /** La dalle où il attend, et où il regarde. */
  entree: number
  cap: Cap
  /** Les cases de la tablette, et celles de la formule (0 : pas de formule à ce niveau). */
  tablette: number
  formule: number
}
export interface EtatDuScarabee {
  tablette: Instruction[]
  formule: Instruction[]
  /** Lancé, il a allumé tous les braseros. */
  gagne: boolean
}
export type CoupDuScarabee = { grave: Instruction; dans: Liste } | { efface: number; dans: Liste } | { lance: true }

/* ------------------------------------------------------------------ */
/* La salle et ce qu'il y fait                                         */
/* ------------------------------------------------------------------ */

const VERS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]]

interface Monde {
  large: number
  haut: number
  /** Les dalles où l'on marche. */
  sol: Uint8Array
  /** Le rang de chaque brasero parmi les braseros (son bit), -1 ailleurs. */
  bit: Int8Array
  /** Tous les braseros allumés. */
  plein: number
}
// Le monde d'une fiche se garde avec elle : l'exécution, le parcours et le plateau le redemandent sans cesse.
const MONDES = new WeakMap<object, Monde>()
function mondeDe(f: Pick<FicheDuScarabee, 'large' | 'haut' | 'sol'>): Monde {
  const deja = MONDES.get(f)
  if (deja) return deja
  const sol = new Uint8Array(f.sol.length)
  const bit = new Int8Array(f.sol.length).fill(-1)
  let n = 0
  for (let c = 0; c < f.sol.length; c++) {
    sol[c] = f.sol[c] === '.' ? 0 : 1
    if (f.sol[c] === 'b') bit[c] = n++
  }
  const w = { large: f.large, haut: f.haut, sol, bit, plein: (1 << n) - 1 }
  MONDES.set(f, w)
  return w
}

/** La dalle devant lui, ou -1 : le vide, ou le bord de la salle. */
function devant(w: Monde, ici: number, cap: number): number {
  const x = (ici % w.large) + VERS[cap]![0]
  const y = Math.floor(ici / w.large) + VERS[cap]![1]
  if (x < 0 || x >= w.large || y < 0 || y >= w.haut) return -1
  const c = y * w.large + x
  return w.sol[c] ? c : -1
}

/** Une image de son trajet : où il est, où il regarde, les braseros allumés, et le signe qu'il vient de lire. */
export interface Image {
  ici: number
  cap: Cap
  allumes: number
  /** Le signe lu, et où : rien pour l'image du départ. */
  lu: { dans: Liste; rang: number } | null
}
export type IssueDuLancer = { gagne: true } | { panne: string }

/**
 * Le scarabée déroule sa tablette, et la formule à chaque « f », image par image. Il s'arrête dès que tous les
 * braseros brûlent — le reste de la tablette n'a pas à être lu —, ou devant le vide, ou au bout de ses signes.
 */
export function executer(f: FicheDuScarabee, tablette: readonly Instruction[], formule: readonly Instruction[]): { images: Image[]; issue: IssueDuLancer } {
  const w = mondeDe(f)
  let ici = f.entree
  let cap: Cap = f.cap
  let allumes = 0
  const images: Image[] = [{ ici, cap, allumes, lu: null }]
  if (!tablette.length) return { images, issue: { panne: 'Sa tablette est vide : grave-lui quelque chose.' } }
  let lus = 0
  const lire = (i: Instruction, dans: Liste, rang: number): IssueDuLancer | null => {
    lus++
    if (i === 'a') {
      const c = devant(w, ici, cap)
      if (c < 0) return { panne: `Au ${lus === 1 ? '1ᵉʳ' : `${lus}ᵉ`} signe, il tomberait dans le vide : il s’arrête net.` }
      ici = c
    } else if (i === 'g') cap = ((cap + 3) % 4) as Cap
    else if (i === 'd') cap = ((cap + 1) % 4) as Cap
    else if (i === 'l' && w.bit[ici]! >= 0) allumes |= 1 << w.bit[ici]!
    images.push({ ici, cap, allumes, lu: { dans, rang } })
    return allumes === w.plein ? { gagne: true } : null
  }
  for (const [rang, i] of tablette.entries()) {
    if (i === 'f') {
      for (const [k, j] of formule.entries()) {
        const fin = lire(j, 'formule', k)
        if (fin) return { images, issue: fin }
      }
      continue
    }
    const fin = lire(i, 'tablette', rang)
    if (fin) return { images, issue: fin }
  }
  const reste = [...w.bit].filter(b => b >= 0 && !(allumes & (1 << b))).length
  return { images, issue: { panne: reste > 1 ? `Sa tablette est finie, et ${reste} braseros sont encore éteints.` : 'Sa tablette est finie, et un brasero est encore éteint.' } }
}

/* ------------------------------------------------------------------ */
/* Le plus court programme                                             */
/* ------------------------------------------------------------------ */

const ECHEC = -1
const VICTOIRE = -2
/** Un signe lu d'un état numéroté (`(ici * 4 + cap) << braseros | allumés`) : l'état d'après, `ECHEC` ou `VICTOIRE`. */
function unSigne(w: Monde, n: number, s: number, i: Instruction): number {
  const allumes = s & ((1 << n) - 1)
  const reste = s >> n
  const cap = reste & 3
  const ici = reste >> 2
  if (i === 'a') {
    const c = devant(w, ici, cap)
    return c < 0 ? ECHEC : (((c * 4 + cap) << n) | allumes)
  }
  if (i === 'g') return (((ici * 4 + ((cap + 3) % 4)) << n) | allumes)
  if (i === 'd') return (((ici * 4 + ((cap + 1) % 4)) << n) | allumes)
  const b = w.bit[ici]!
  if (b < 0) return s
  const apres = allumes | (1 << b)
  return apres === w.plein ? VICTOIRE : (((ici * 4 + cap) << n) | apres)
}

/** Les formules qu'on essaie, des plus courtes aux plus longues : jamais un signe qui en défait un autre (« g d », « l l »), ni trois quarts de tour, et toujours un pas. */
function formules(max: number): Instruction[][] {
  const toutes: Instruction[][] = [[]]
  let bord: Instruction[][] = [[]]
  for (let n = 1; n <= max; n++) {
    const suivant: Instruction[][] = []
    for (const debut of bord) {
      for (const i of ['a', 'g', 'd', 'l'] as const) {
        const p = debut[debut.length - 1]
        if ((p === 'g' && i === 'd') || (p === 'd' && i === 'g') || (p === 'l' && i === 'l')) continue
        if (i !== 'a' && i !== 'l' && p === i && debut[debut.length - 2] === i) continue
        suivant.push([...debut, i])
      }
    }
    // Une formule d'un seul signe ne raccourcit rien : la réciter coûte autant que l'écrire.
    if (n >= 2) toutes.push(...suivant.filter(x => x.includes('a')))
    bord = suivant
  }
  return toutes
}
const FORMULES = new Map<number, Instruction[][]>()
const formulesDe = (max: number) => {
  let l = FORMULES.get(max)
  if (!l) FORMULES.set(max, (l = formules(max)))
  return l
}

/**
 * Le plus court programme d'une salle, formule comprise : pour chaque formule qu'on peut graver, le parcours en
 * largeur des états de la salle — un « f » y est un pas de plus, qui récite la formule entière — donne la plus courte
 * tablette ; la somme des deux se compare. On n'essaie une formule que si elle peut battre ce qu'on a déjà, et le
 * parcours ne va pas plus loin qu'il ne le faut pour la battre : quelques millisecondes, sur un téléphone aussi.
 */
function plusCourtProgramme(f: FicheDuScarabee, tabletteMax = f.tablette, formuleMax = f.formule): { tablette: Instruction[]; formule: Instruction[] } | null {
  const w = mondeDe(f)
  const n = Math.round(Math.log2(w.plein + 1))
  const total = (f.large * f.haut * 4) << n
  const depart = (f.entree * 4 + f.cap) << n
  let meilleur: { tablette: Instruction[]; formule: Instruction[] } | null = null
  let cout = Infinity
  const avant = new Int32Array(total)
  const par = new Int8Array(total)
  for (const formule of formulesDe(formuleMax)) {
    if (formule.length + 1 >= cout) continue
    const signes: Instruction[] = formule.length ? ['a', 'g', 'd', 'l', 'f'] : ['a', 'g', 'd', 'l']
    const limite = Math.min(tabletteMax, cout - formule.length - 1)
    avant.fill(-1)
    avant[depart] = depart
    let front = [depart]
    let trouve: { s: number; i: number; profondeur: number } | null = null
    for (let profondeur = 1; profondeur <= limite && front.length && !trouve; profondeur++) {
      const suivant: number[] = []
      for (const s of front) {
        for (let k = 0; k < signes.length && !trouve; k++) {
          let t = s
          if (signes[k] === 'f') {
            for (const j of formule) {
              t = unSigne(w, n, t, j)
              if (t < 0) break
            }
          } else t = unSigne(w, n, t, signes[k]!)
          if (t === VICTOIRE) trouve = { s, i: k, profondeur }
          else if (t >= 0 && avant[t] < 0) {
            avant[t] = s
            par[t] = k
            suivant.push(t)
          }
        }
        if (trouve) break
      }
      front = suivant
    }
    if (!trouve) continue
    const tablette: Instruction[] = [signes[trouve.i]!]
    for (let s = trouve.s; s !== depart; s = avant[s]!) tablette.unshift(signes[par[s]!]!)
    meilleur = { tablette, formule: formule.slice() }
    cout = trouve.profondeur + formule.length
  }
  return meilleur
}
// Le plus court d'une fiche se garde avec elle : `verifier` et l'indice le redemandent.
const PLUS_COURTS = new WeakMap<object, { tablette: Instruction[]; formule: Instruction[] } | null>()
function plusCourtDe(f: FicheDuScarabee) {
  if (!PLUS_COURTS.has(f)) PLUS_COURTS.set(f, plusCourtProgramme(f))
  return PLUS_COURTS.get(f)!
}

/** Le coup qui grave un programme entier, signe par signe, puis le lance : la solution qu'on rejoue. */
const coupsDe = (p: { tablette: Instruction[]; formule: Instruction[] }): CoupDuScarabee[] => [
  ...p.tablette.map(i => ({ grave: i, dans: 'tablette' as const })),
  ...p.formule.map(i => ({ grave: i, dans: 'formule' as const })),
  { lance: true },
]

/* ------------------------------------------------------------------ */
/* Le moule                                                            */
/* ------------------------------------------------------------------ */

const lireLaListe = (x: unknown): Liste | null => (x === 'tablette' || x === 'formule' ? x : null)
const PLEINE: Record<Liste, string> = { tablette: 'La tablette est pleine : efface un signe, ou grave dans la formule.', formule: 'La formule est pleine : touche une case vide de la tablette pour y graver.' }

export const scarabee: Moule<FicheDuScarabee, EtatDuScarabee, CoupDuScarabee> = {
  cle: 'scarabee',
  nom: 'Le scarabée',
  socle: 'chemin',
  unite: ['signe', 'signes'],
  depart: () => ({ tablette: [], formule: [], gagne: false }),
  signature: e => `${e.tablette.join('')}|${e.formule.join('')}|${e.gagne ? 1 : 0}`,
  mesure: (_f, e) => e.tablette.length + e.formule.length,
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Grave un signe, efface-en un, ou lance le scarabée.' }
    const c = coup as Record<string, unknown>
    if (e.gagne) return { refus: 'Il a déjà tout allumé.' }
    if (Object.hasOwn(c, 'lance') && c.lance === true) {
      const r = executer(f, e.tablette, e.formule)
      return 'gagne' in r.issue ? { etat: { ...e, gagne: true } } : { refus: r.issue.panne }
    }
    const dans = lireLaListe(c.dans)
    if (Object.hasOwn(c, 'grave')) {
      const i = c.grave
      if (!(INSTRUCTIONS as readonly unknown[]).includes(i) || !dans) return { refus: 'Ce signe-là, il ne le connaît pas.' }
      if (dans === 'formule' && !f.formule) return { refus: 'Ici, la tablette n’a pas de formule.' }
      if (i === 'f' && !f.formule) return { refus: 'Ici, la tablette n’a pas de formule.' }
      if (i === 'f' && dans === 'formule') return { refus: 'La formule ne peut pas se réciter elle-même.' }
      const liste = e[dans]
      if (liste.length >= (dans === 'tablette' ? f.tablette : f.formule)) return { refus: f.formule ? PLEINE[dans] : 'La tablette est pleine : efface un signe.' }
      return { etat: { ...e, [dans]: [...liste, i as Instruction] } }
    }
    if (Object.hasOwn(c, 'efface')) {
      const k = c.efface
      if (!dans || typeof k !== 'number' || !Number.isInteger(k) || k < 0 || k >= e[dans].length) return { refus: 'Il n’y a pas de signe là.' }
      return { etat: { ...e, [dans]: e[dans].filter((_, j) => j !== k) } }
    }
    return { refus: 'Grave un signe, efface-en un, ou lance le scarabée.' }
  },
  fini: (_f, e) => (e.gagne ? { gagne: true } : null),
  verifier(f): Verdict<CoupDuScarabee> {
    const p = plusCourtDe(f)
    if (!p) return { ok: false, note: 'aucun programme ne tient sur la tablette' }
    return { ok: true, coups: p.tablette.length + p.formule.length, solution: coupsDe(p) }
  },
  /**
   * Le pas que le Sphinx souffle : lancer, si ce qui est gravé allume déjà tout ; sinon le premier signe qui l'écarte du
   * plus court programme — effacé s'il est de trop ou faux, gravé s'il manque —, la tablette d'abord, puis la formule.
   */
  indice(f, e) {
    if (e.gagne) return null
    if ('gagne' in executer(f, e.tablette, e.formule).issue) return { lance: true }
    const p = plusCourtDe(f)
    if (!p) return null
    for (const dans of ['tablette', 'formule'] as const) {
      const voulu = p[dans]
      const grave = e[dans]
      const k = grave.findIndex((i, j) => voulu[j] !== i)
      if (k >= 0) return { efface: k, dans }
      if (grave.length < voulu.length) return { grave: voulu[grave.length]!, dans }
    }
    return { lance: true }
  },
  tirer: (graine, niveau) => tirerUneSalle(graine, niveau),
}

/* ------------------------------------------------------------------ */
/* Les salles tirées                                                   */
/* ------------------------------------------------------------------ */

/**
 * Ce que demande une salle tirée, niveau par niveau — un choix de produit, mesuré par le tirage : les cases de la
 * tablette et de la formule, la fourchette du plus court programme (en signes, formule comprise), les braseros, et ce
 * que la formule doit faire gagner au plus court programme sans elle : sans gain, elle ne serait qu'un ornement.
 */
export const SALLES_DU_NIVEAU: Readonly<Record<Niveau, { tablette: number; formule: number; signes: readonly [number, number]; braseros: readonly [number, number]; gain: number }>> = {
  1: { tablette: 8, formule: 0, signes: [4, 7], braseros: [1, 2], gain: 0 },
  2: { tablette: 12, formule: 0, signes: [7, 11], braseros: [2, 3], gain: 0 },
  3: { tablette: 8, formule: 4, signes: [6, 9], braseros: [2, 4], gain: 2 },
  4: { tablette: 8, formule: 4, signes: [8, 11], braseros: [3, 5], gain: 3 },
  5: { tablette: 8, formule: 5, signes: [9, 13], braseros: [3, 5], gain: 4 },
}
/** Six dalles de côté au plus : la salle, la tablette et ses signes tiennent ensemble en 360 × 640. */
const COTE_MAX = 6
const SALLES_ESSAYEES = 40

const TITRES = [
  'Le scarabée d’or', 'Les braseros du temple', 'La tablette du prêtre', 'Le chemin des flammes', 'La salle des offrandes',
  'Le scarabée et les lampes', 'Le couloir de feu', 'Les feux de la nuit', 'La procession', 'L’allée des braseros',
] as const

/** Un programme modèle, que le scarabée déroule sur un sol sans bord : ses pas font la salle, ses « l » les braseros. */
function modele(hasard: () => number, niveau: Niveau, formuleMax: number): { tablette: Instruction[]; formule: Instruction[] } {
  // Un bout de chemin : un à trois pas, parfois un brasero au bout, parfois un quart de tour.
  const troncon = (): Instruction[] => {
    const t: Instruction[] = Array.from({ length: entier(hasard, 1, 3) }, () => 'a')
    if (hasard() < 0.55) t.push('l')
    if (hasard() < 0.7) t.push(hasard() < 0.5 ? 'g' : 'd')
    return t
  }
  if (!formuleMax) {
    const tablette: Instruction[] = []
    const voulu = niveau === 1 ? entier(hasard, 4, 7) : entier(hasard, 7, 12)
    while (tablette.length < voulu) tablette.push(...troncon())
    if (!tablette.includes('l')) tablette.push('l')
    return { tablette, formule: [] }
  }
  // Une formule qui avance, allume et tourne, récitée trois ou quatre fois, et quelques signes pour la relier.
  const formule: Instruction[] = Array.from({ length: entier(hasard, 1, 2) }, () => 'a')
  formule.push('l')
  if (hasard() < 0.8) formule.push(hasard() < 0.5 ? 'g' : 'd')
  const longueur = Math.min(formuleMax, entier(hasard, 3, formuleMax))
  while (formule.length < longueur) formule.splice(entier(hasard, 0, formule.length - 1), 0, 'a')
  const tablette: Instruction[] = []
  const fois = entier(hasard, 3, niveau === 3 ? 3 : 4)
  for (let k = 0; k < fois; k++) {
    tablette.push('f')
    if (k < fois - 1 && hasard() < (niveau === 5 ? 0.5 : 0.3)) tablette.push(parmi(hasard, ['a', 'g', 'd'] as const))
  }
  return { tablette, formule }
}

/** Ce que le modèle laisse sur un sol sans bord : les dalles foulées, les braseros allumés, la salle recadrée. */
function salleDuModele(p: { tablette: Instruction[]; formule: Instruction[] }, cap: Cap): { large: number; haut: number; sol: string; entree: number } | null {
  let x = 0
  let y = 0
  let c: number = cap
  const foulees = new Map<string, 's' | 'b'>([['0,0', 's']])
  const lire = (i: Instruction) => {
    if (i === 'a') { x += VERS[c]![0]; y += VERS[c]![1]; if (!foulees.has(`${x},${y}`)) foulees.set(`${x},${y}`, 's') }
    else if (i === 'g') c = (c + 3) % 4
    else if (i === 'd') c = (c + 1) % 4
    else if (i === 'l') foulees.set(`${x},${y}`, 'b')
  }
  for (const i of p.tablette) if (i === 'f') p.formule.forEach(lire); else lire(i)
  const pos = [...foulees.keys()].map(k => k.split(',').map(Number) as [number, number])
  const x0 = Math.min(...pos.map(q => q[0]))
  const y0 = Math.min(...pos.map(q => q[1]))
  const large = Math.max(...pos.map(q => q[0])) - x0 + 1
  const haut = Math.max(...pos.map(q => q[1])) - y0 + 1
  if (large > COTE_MAX || haut > COTE_MAX || large * haut < 4) return null
  const sol = Array.from({ length: large * haut }, (_, k) => foulees.get(`${(k % large) + x0},${Math.floor(k / large) + y0}`) ?? '.').join('')
  return { large, haut, sol, entree: -y0 * large - x0 }
}

/**
 * Une salle se tire d'un programme modèle : le scarabée le déroule sur un sol sans bord, et ce qu'il foule devient la
 * salle, ce qu'il allume ses braseros. La salle est donc toujours faisable ; le plus court programme, lui, se cherche
 * (`plusCourtProgramme`), et c'est lui que le juge lit : dans la fourchette du niveau, et, quand la tablette a une
 * formule, plus court d'au moins `gain` signes qu'il ne le serait sans elle.
 */
function tirerUneSalle(graine: number, niveau: Niveau): FicheDuScarabee {
  const hasard = alea(graine)
  const b = SALLES_DU_NIVEAU[niveau] ?? SALLES_DU_NIVEAU[3]
  let garde: FicheDuScarabee | null = null
  let repli: { f: FicheDuScarabee; ecart: number } | null = null
  for (let essai = 0; essai < SALLES_ESSAYEES && !garde; essai++) {
    const cap = entier(hasard, 0, 3) as Cap
    const p = modele(hasard, niveau, b.formule)
    const salle = salleDuModele(p, cap)
    if (!salle) continue
    const braseros = [...salle.sol].filter(x => x === 'b').length
    if (braseros < b.braseros[0] || braseros > b.braseros[1]) continue
    const f: FicheDuScarabee = {
      id: `scarabee-${graine}-${niveau}`, moule: 'scarabee', niveau, tiree: true,
      titre: parmi(hasard, TITRES),
      source: 'Inventée par le programme, sur le modèle des jeux où l’on programme un petit être de case en case, depuis la tortue de Logo (MIT, fin des années 1960)',
      recit: b.formule
        ? [
            'Mon scarabée d’or n’obéit qu’à ce qu’on grave sur sa tablette : avancer, tourner, allumer le brasero où il se tient.',
            'Cette fois, la tablette a une formule : quelques signes gravés à part, qu’un seul signe lui fait réciter d’un coup.',
            'Allume tous les braseros. Moins tu graves de signes, plus il t’admirera.',
          ]
        : [
            'Mon scarabée d’or n’obéit qu’à ce qu’on grave sur sa tablette : avancer, tourner, allumer le brasero où il se tient.',
            'Grave, puis lance-le : il lit tout, d’un bout à l’autre, et s’arrête devant le vide.',
            'Allume tous les braseros. Moins tu graves de signes, plus il t’admirera.',
          ],
      regle: b.formule ? 'Grave la tablette et la formule, puis lance : « F » récite la formule. Allume tous les braseros.' : 'Grave des signes sur la tablette, puis lance le scarabée. Allume tous les braseros.',
      large: salle.large, haut: salle.haut, sol: salle.sol, entree: salle.entree, cap,
      tablette: b.tablette, formule: b.formule,
    }
    const court = plusCourtProgramme(f)
    if (!court) continue
    const signes = court.tablette.length + court.formule.length
    const sans = b.formule ? plusCourtProgramme(f, 30, 0) : null
    const gain = sans ? sans.tablette.length - signes : 0
    const ecart = Math.max(0, b.signes[0] - signes) + Math.max(0, signes - b.signes[1]) + Math.max(0, b.gain - gain)
    if (!ecart) garde = f
    else if (!repli || ecart < repli.ecart) repli = { f, ecart }
  }
  return garde ?? repli?.f ?? salleDeSecours(graine, niveau)
}

/** Si aucun modèle n'avait rien donné — le tirage n'en est jamais là, mais une énigme doit toujours sortir : une salle sûre. */
function salleDeSecours(graine: number, niveau: Niveau): FicheDuScarabee {
  const b = SALLES_DU_NIVEAU[niveau] ?? SALLES_DU_NIVEAU[3]
  return {
    id: `scarabee-${graine}-${niveau}`, moule: 'scarabee', niveau, tiree: true, titre: 'Le scarabée d’or',
    source: 'Inventée par le programme, sur le modèle des jeux où l’on programme un petit être de case en case',
    recit: ['Mon scarabée d’or n’obéit qu’à ce qu’on grave sur sa tablette.', 'Allume les deux braseros du couloir.'],
    regle: 'Grave des signes sur la tablette, puis lance le scarabée. Allume tous les braseros.',
    large: 4, haut: 1, sol: 'sbsb', entree: 0, cap: 1, tablette: Math.max(8, b.tablette), formule: b.formule,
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
export const SCARABEE: readonly FicheDuScarabee[] = [
  {
    id: 'scarabee-cire', moule: 'scarabee', niveau: 1,
    titre: 'La tablette de cire',
    source: 'Gardée au Livre, sur le modèle des jeux où l’on programme un petit être de case en case, depuis la tortue de Logo (MIT, fin des années 1960)',
    recit: [
      'Mon scarabée d’or n’obéit qu’à ce qu’on grave sur sa tablette : avancer, tourner, allumer le brasero où il se tient.',
      'Grave, puis lance-le : il lit tout, d’un bout à l’autre, et s’arrête devant le vide.',
      'Allume tous les braseros. Moins tu graves de signes, plus il t’admirera.',
    ],
    regle: 'Grave des signes sur la tablette, puis lance le scarabée. Allume tous les braseros.',
    large: 2, haut: 6, sol: 'sb.s.b.s.s.s', entree: 0, cap: 1, tablette: 8, formule: 0,
  },
  {
    id: 'scarabee-argile', moule: 'scarabee', niveau: 2,
    titre: 'La tablette d’argile',
    source: 'Gardée au Livre, sur le modèle des jeux où l’on programme un petit être de case en case, depuis la tortue de Logo (MIT, fin des années 1960)',
    recit: [
      'Mon scarabée d’or n’obéit qu’à ce qu’on grave sur sa tablette : avancer, tourner, allumer le brasero où il se tient.',
      'Grave, puis lance-le : il lit tout, d’un bout à l’autre, et s’arrête devant le vide.',
      'Allume tous les braseros. Moins tu graves de signes, plus il t’admirera.',
    ],
    regle: 'Grave des signes sur la tablette, puis lance le scarabée. Allume tous les braseros.',
    large: 4, haut: 3, sol: 'bbsb...s...s', entree: 11, cap: 0, tablette: 12, formule: 0,
  },
  {
    id: 'scarabee-granit', moule: 'scarabee', niveau: 3,
    titre: 'La tablette de granit',
    source: 'Gardée au Livre, sur le modèle des jeux où l’on programme un petit être de case en case, depuis la tortue de Logo (MIT, fin des années 1960)',
    recit: [
      'Mon scarabée d’or n’obéit qu’à ce qu’on grave sur sa tablette : avancer, tourner, allumer le brasero où il se tient.',
      'Cette fois, la tablette a une formule : quelques signes gravés à part, qu’un seul signe lui fait réciter d’un coup.',
      'Allume tous les braseros. Moins tu graves de signes, plus il t’admirera.',
    ],
    regle: 'Grave la tablette et la formule, puis lance : « F » récite la formule. Allume tous les braseros.',
    large: 2, haut: 3, sol: '.b.sbb', entree: 5, cap: 3, tablette: 8, formule: 4,
  },
]
