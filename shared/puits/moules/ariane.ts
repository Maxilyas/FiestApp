// Le fil d'Ariane : dérouler un seul fil qui passe par toutes les cases de la
// salle, une fois chacune, et relie dans l'ordre les pierres numérotées — de la
// première, où il est noué, à la dernière, où il s'arrête. Au fond, des murs
// barrent le passage entre deux cases. C'est la mécanique de Zip, le jeu du
// jour de LinkedIn (2025), cousine des chemins numérotés du Hidato ; nos salles
// sont tirées, et le fil est celui qu'Ariane donna à Thésée pour sortir du
// labyrinthe.
//
// Une pose : on déroule le fil case à case, on le rembobine jusqu'à une case
// qu'on touche. Aucune salle n'est écrite : le programme tire un chemin qui
// couvre tout, puis retire des pierres tant qu'il n'y a qu'une façon de finir.
import { alea, entier, melanger, parmi, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

export interface PierreDAriane { case: number; n: number }
export interface FicheDAriane extends Fiche {
  moule: 'ariane'
  large: number
  haut: number
  /** Les pierres numérotées, de 1 à la dernière : le fil part de la première et s'arrête à la dernière. */
  pierres: readonly PierreDAriane[]
  /** Les murs intérieurs, par arête : `c * 2` à droite de la case `c`, `c * 2 + 1` sous elle. */
  murs: readonly number[]
}
export interface EtatDAriane { fil: number[] }
export type CoupDAriane = { va: number } | { revient: number }

/* ------------------------------------------------------------------ */
/* La salle                                                            */
/* ------------------------------------------------------------------ */

interface Plan {
  large: number
  taille: number
  /** Les voisines de chaque case, sans mur entre elles. */
  voisines: number[][]
  /** Le numéro de la pierre de chaque case, 0 sans pierre. */
  numero: Int16Array
  derniere: number
}
const PLANS = new WeakMap<object, Plan>()
function planDe(f: Pick<FicheDAriane, 'large' | 'haut' | 'murs' | 'pierres'>): Plan {
  const deja = PLANS.get(f)
  if (deja) return deja
  const p = dresser(f.large, f.haut, f.murs, f.pierres)
  PLANS.set(f, p)
  return p
}
function dresser(large: number, haut: number, murs: readonly number[], pierres: readonly PierreDAriane[]): Plan {
  const taille = large * haut
  const m = new Set(murs)
  const voisines = Array.from({ length: taille }, (_, c) => {
    const x = c % large
    const y = (c - x) / large
    const v: number[] = []
    if (y > 0 && !m.has((c - large) * 2 + 1)) v.push(c - large)
    if (y < haut - 1 && !m.has(c * 2 + 1)) v.push(c + large)
    if (x > 0 && !m.has((c - 1) * 2)) v.push(c - 1)
    if (x < large - 1 && !m.has(c * 2)) v.push(c + 1)
    return v
  })
  const numero = new Int16Array(taille)
  for (const p of pierres) numero[p.case] = p.n
  return { large, taille, voisines, numero, derniere: Math.max(0, ...pierres.map(p => p.n)) }
}

/** Un mur entre une case et sa voisine dans cette direction (le bord compte pour un mur) : le plateau les dessine par là. */
export function murDeLAriane(f: Pick<FicheDAriane, 'large' | 'haut' | 'murs' | 'pierres'>, c: number, vers: number): boolean {
  return !planDe(f).voisines[c]!.includes(vers)
}

/**
 * Les façons de finir d'une salle, jusqu'à `max` : un parcours en profondeur depuis la première pierre, qui écarte
 * d'emblée ce qui ne peut plus finir — une pierre hors de son tour, des cases qui ne se rejoignent plus, plus d'une
 * case qui n'aurait qu'une issue (seule la fin du fil peut en être une). Borné par `visites`.
 */
function chemins(p: Plan, depart: readonly number[], max: number, visites = { faites: 0, max: 200_000 }): number[][] {
  const trouves: number[][] = []
  const pris = new Uint8Array(p.taille)
  for (const c of depart) pris[c] = 1
  const fil = [...depart]
  let suivante = 1 + depart.filter(c => p.numero[c]! > 0).length
  // Les cases libres se rejoignent-elles toutes, depuis le bout du fil ?
  const jointes = (tete: number) => {
    const vu = new Uint8Array(p.taille)
    const pile = [tete]
    vu[tete] = 1
    let n = 0
    while (pile.length) {
      const c = pile.pop()!
      for (const v of p.voisines[c]!) if (!pris[v] && !vu[v]) { vu[v] = 1; n++; pile.push(v) }
    }
    return n === p.taille - fil.length
  }
  const avancer = (): void => {
    if (trouves.length >= max || ++visites.faites > visites.max) return
    const tete = fil[fil.length - 1]!
    if (fil.length === p.taille) {
      if (p.numero[tete] === p.derniere) trouves.push([...fil])
      return
    }
    if (p.numero[tete] === p.derniere) return
    if (!jointes(tete)) return
    // Une case libre qui n'a plus qu'une issue libre (hors du bout du fil) ne peut être que la fin.
    let culs = 0
    for (let c = 0; c < p.taille; c++) {
      if (pris[c]) continue
      let issues = 0
      for (const v of p.voisines[c]!) if (!pris[v] || v === tete) issues++
      if (issues === 0) return
      if (issues === 1 && ++culs > 1) return
    }
    for (const v of p.voisines[tete]!) {
      if (pris[v]) continue
      const n = p.numero[v]!
      if (n && n !== suivante) continue
      pris[v] = 1
      fil.push(v)
      if (n) suivante++
      avancer()
      if (n) suivante--
      fil.pop()
      pris[v] = 0
    }
  }
  avancer()
  return trouves
}

// La façon de finir d'une fiche se garde avec elle : `verifier` et l'indice la redemandent.
const SOLUTIONS = new WeakMap<object, number[] | null>()
function solutionDe(f: FicheDAriane): number[] | null {
  if (!SOLUTIONS.has(f)) {
    const p = planDe(f)
    const debut = f.pierres.find(x => x.n === 1)
    const s = debut ? chemins(p, [debut.case], 2) : []
    SOLUTIONS.set(f, s.length === 1 ? s[0]! : null)
  }
  return SOLUTIONS.get(f)!
}

/* ------------------------------------------------------------------ */
/* Le moule                                                            */
/* ------------------------------------------------------------------ */

const lireLaCase = (x: unknown, n: number) => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < n ? x : -1)

export const ariane: Moule<FicheDAriane, EtatDAriane, CoupDAriane> = {
  cle: 'ariane',
  nom: 'Le fil d’Ariane',
  socle: 'pose',
  unite: ['case', 'cases'],
  depart: f => ({ fil: [f.pierres.find(p => p.n === 1)?.case ?? 0] }),
  signature: e => e.fil.join(','),
  jauge: (f, e) => `${e.fil.length} sur ${f.large * f.haut}`,
  coups(f, e) {
    const p = planDe(f)
    const permis: CoupDAriane[] = e.fil.slice(0, -1).map((_, k) => ({ revient: k }))
    for (const v of p.voisines[e.fil[e.fil.length - 1]!]!) if (ariane.jouer(f, e, { va: v }).etat) permis.push({ va: v })
    return permis
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche une case voisine du bout du fil.' }
    const p = planDe(f)
    const c = coup as Record<string, unknown>
    if (Object.hasOwn(c, 'revient')) {
      const k = lireLaCase(c.revient, e.fil.length - 1)
      if (k < 0) return { refus: 'Touche une case du fil pour le rembobiner jusque-là.' }
      return { etat: { fil: e.fil.slice(0, k + 1) } }
    }
    const v = Object.hasOwn(c, 'va') ? lireLaCase(c.va, p.taille) : -1
    if (v < 0) return { refus: 'Touche une case voisine du bout du fil.' }
    const tete = e.fil[e.fil.length - 1]!
    if (e.fil.includes(v)) return { refus: 'Le fil passe déjà par là.' }
    if (!p.voisines[tete]!.includes(v)) {
      const accolee = Math.abs(v - tete) === f.large || (Math.abs(v - tete) === 1 && Math.floor(v / f.large) === Math.floor(tete / f.large))
      return { refus: accolee ? 'Un mur barre le passage.' : 'Le fil avance d’une case à la fois : touche une case voisine de son bout.' }
    }
    if (p.numero[tete] === p.derniere) return { refus: 'Le fil s’arrête à la dernière pierre : rembobine-le pour passer ailleurs.' }
    const suivante = 1 + e.fil.filter(x => p.numero[x]! > 0).length
    const n = p.numero[v]!
    if (n && n !== suivante) return { refus: `Il faut d’abord passer par la pierre ${suivante}.` }
    return { etat: { fil: [...e.fil, v] } }
  },
  fini: (f, e) => (e.fil.length === f.large * f.haut && planDe(f).numero[e.fil[e.fil.length - 1]!] === planDe(f).derniere ? { gagne: true } : null),
  verifier(f): Verdict<CoupDAriane> {
    const s = solutionDe(f)
    if (!s) return { ok: false, note: 'pas une seule façon de finir' }
    return { ok: true, coups: s.length - 1, solution: s.slice(1).map(v => ({ va: v })) }
  },
  // D'abord rembobiner jusqu'où le fil s'écarte de la seule façon de finir, sinon dérouler la case suivante.
  indice(f, e) {
    const s = solutionDe(f)
    if (!s || ariane.fini(f, e)) return null
    const k = e.fil.findIndex((c, i) => s[i] !== c)
    if (k > 0) return { revient: k - 1 }
    return e.fil.length < s.length ? { va: s[e.fil.length]! } : null
  },
  tirer: (graine, niveau) => tirerUneSalle(graine, niveau),
}

/* ------------------------------------------------------------------ */
/* Les salles tirées                                                   */
/* ------------------------------------------------------------------ */

/**
 * Ce que demande une salle tirée, niveau par niveau — un choix de produit : ses dimensions (sept au plus de côté : des
 * cases de 44 px en 328), ses murs, et combien de pierres au plus il lui reste — moins il y en a, plus le fil se cherche.
 */
export const SALLES_D_ARIANE: Readonly<Record<Niveau, { large: number; haut: number; murs: readonly [number, number]; pierres: number }>> = {
  1: { large: 4, haut: 4, murs: [0, 0], pierres: 6 },
  2: { large: 5, haut: 5, murs: [0, 2], pierres: 8 },
  3: { large: 5, haut: 6, murs: [2, 4], pierres: 8 },
  4: { large: 6, haut: 6, murs: [3, 6], pierres: 9 },
  5: { large: 6, haut: 7, murs: [4, 8], pierres: 10 },
}
const SALLES_ESSAYEES = 12

const TITRES = ['Le fil d’Ariane', 'Le peloton d’or', 'Le fil de Thésée', 'La salle des colonnes', 'Le fil et les pierres', 'Le chemin du fileur', 'La trame du tisserand', 'La salle aux pierres gravées'] as const

/** Un chemin qui passe par toutes les cases, tiré au hasard : d'abord vers la voisine qui a le moins d'issues (Warnsdorff). */
function cheminQuiCouvre(hasard: () => number, large: number, haut: number): number[] | null {
  const p = dresser(large, haut, [], [])
  for (let essai = 0; essai < 30; essai++) {
    const pris = new Uint8Array(p.taille)
    const fil = [entier(hasard, 0, p.taille - 1)]
    pris[fil[0]!] = 1
    while (fil.length < p.taille) {
      const tete = fil[fil.length - 1]!
      const libres = melanger(hasard, p.voisines[tete]!.filter(v => !pris[v]))
      if (!libres.length) break
      const issues = (v: number) => p.voisines[v]!.filter(w => !pris[w] && w !== v).length
      const v = libres.reduce((m, x) => (issues(x) < issues(m) ? x : m))
      pris[v] = 1
      fil.push(v)
    }
    if (fil.length === p.taille) return fil
  }
  return null
}

/**
 * Une salle se tire d'un chemin qui couvre tout : on pose des murs là où le chemin ne passe pas, une pierre sur
 * chaque case du chemin, puis on retire les pierres, au hasard, tant qu'il n'y a qu'une façon de finir — la première et
 * la dernière restent. Ce qui reste, renuméroté, est la salle : une seule façon de dérouler le fil.
 */
function tirerUneSalle(graine: number, niveau: Niveau): FicheDAriane {
  const hasard = alea(graine)
  const b = SALLES_D_ARIANE[niveau] ?? SALLES_D_ARIANE[3]
  interface Retenue { chemin: number[]; murs: number[]; gardees: number[] }
  let garde: Retenue | null = null
  let repli: (Retenue & { reste: number }) | null = null
  for (let essai = 0; essai < SALLES_ESSAYEES && !garde; essai++) {
    const chemin = cheminQuiCouvre(hasard, b.large, b.haut)
    if (!chemin) continue
    const suite = new Set(chemin.slice(1).map((c, i) => `${Math.min(c, chemin[i]!)}-${Math.max(c, chemin[i]!)}`))
    const aretes: number[] = []
    for (let c = 0; c < b.large * b.haut; c++) {
      if (c % b.large < b.large - 1 && !suite.has(`${c}-${c + 1}`)) aretes.push(c * 2)
      if (c + b.large < b.large * b.haut && !suite.has(`${c}-${c + b.large}`)) aretes.push(c * 2 + 1)
    }
    const murs = melanger(hasard, aretes).slice(0, entier(hasard, b.murs[0], b.murs[1])).sort((x, y) => x - y)
    // Les rangs du chemin qui gardent une pierre : tous d'abord, puis on en retire.
    let gardees = chemin.map((_, i) => i)
    const unique = (rangs: number[]) => {
      const pierres = rangs.map((r, k) => ({ case: chemin[r]!, n: k + 1 }))
      return chemins(dresser(b.large, b.haut, murs, pierres), [chemin[0]!], 2, { faites: 0, max: 40_000 }).length === 1
    }
    for (const r of melanger(hasard, gardees.slice(1, -1))) {
      const sans = gardees.filter(x => x !== r)
      if (unique(sans)) gardees = sans
    }
    if (gardees.length <= b.pierres) garde = { chemin, murs, gardees }
    else if (!repli || gardees.length < repli.reste) repli = { chemin, murs, gardees, reste: gardees.length }
  }
  const r = garde ?? repli
  // Le tirage n'en est jamais là, mais une énigme doit toujours sortir : un serpentin de quatre sur quatre.
  const chemin = r?.chemin ?? [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12]
  const gardees = r?.gardees ?? chemin.map((_, i) => i)
  return {
    id: `ariane-${graine}-${niveau}`, moule: 'ariane', niveau, tiree: true,
    titre: parmi(hasard, TITRES),
    source: 'Inventée par le programme, sur le modèle de Zip (LinkedIn, 2025) et des chemins numérotés',
    recit: [
      'Ariane a noué son fil à la première pierre. Il doit passer par toutes les cases de la salle, une seule fois chacune.',
      'Il touche les pierres gravées dans l’ordre de leurs nombres, et s’arrête à la dernière. Les murs, il ne les traverse pas.',
      'Déroule le fil.',
    ],
    regle: 'Touche une case voisine du bout du fil ; une case du fil le rembobine. Toutes les cases, les pierres dans l’ordre.',
    large: r ? b.large : 4,
    haut: r ? b.haut : 4,
    pierres: gardees.map((rang, k) => ({ case: chemin[rang]!, n: k + 1 })),
    murs: r?.murs ?? [],
  }
}

/**
 * Les trois salles du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`).
 */
export const ARIANE: readonly FicheDAriane[] = [
  {
    id: 'ariane-lin', moule: 'ariane', niveau: 1,
    titre: 'La pelote de lin',
    source: 'Gardée au Livre, sur le modèle de Zip (LinkedIn, 2025) et des chemins numérotés',
    recit: [
      'Ariane a noué son fil à la première pierre. Il doit passer par toutes les cases de la salle, une seule fois chacune.',
      'Il touche les pierres gravées dans l’ordre de leurs nombres, et s’arrête à la dernière. Les murs, il ne les traverse pas.',
      'Déroule le fil.',
    ],
    regle: 'Touche une case voisine du bout du fil ; une case du fil le rembobine. Toutes les cases, les pierres dans l’ordre.',
    large: 4, haut: 4, pierres: [{ case: 13, n: 1 }, { case: 9, n: 2 }, { case: 3, n: 3 }, { case: 11, n: 4 }], murs: [],
  },
  {
    id: 'ariane-laine', moule: 'ariane', niveau: 2,
    titre: 'La pelote de laine',
    source: 'Gardée au Livre, sur le modèle de Zip (LinkedIn, 2025) et des chemins numérotés',
    recit: [
      'Ariane a noué son fil à la première pierre. Il doit passer par toutes les cases de la salle, une seule fois chacune.',
      'Il touche les pierres gravées dans l’ordre de leurs nombres, et s’arrête à la dernière. Les murs, il ne les traverse pas.',
      'Déroule le fil.',
    ],
    regle: 'Touche une case voisine du bout du fil ; une case du fil le rembobine. Toutes les cases, les pierres dans l’ordre.',
    large: 5,
    haut: 5,
    pierres: [{ case: 6, n: 1 }, { case: 23, n: 2 }, { case: 15, n: 3 }, { case: 13, n: 4 }, { case: 12, n: 5 }, { case: 8, n: 6 }],
    murs: [13, 25],
  },
  {
    id: 'ariane-soie', moule: 'ariane', niveau: 3,
    titre: 'La pelote de soie',
    source: 'Gardée au Livre, sur le modèle de Zip (LinkedIn, 2025) et des chemins numérotés',
    recit: [
      'Ariane a noué son fil à la première pierre. Il doit passer par toutes les cases de la salle, une seule fois chacune.',
      'Il touche les pierres gravées dans l’ordre de leurs nombres, et s’arrête à la dernière. Les murs, il ne les traverse pas.',
      'Déroule le fil.',
    ],
    regle: 'Touche une case voisine du bout du fil ; une case du fil le rembobine. Toutes les cases, les pierres dans l’ordre.',
    large: 5, haut: 6, pierres: [{ case: 18, n: 1 }, { case: 21, n: 2 }, { case: 16, n: 3 }, { case: 3, n: 4 }, { case: 15, n: 5 }], murs: [4, 34, 46, 54],
  },
]
