// Les carrés magiques : ranger des nombres dans une grille pour que chaque
// ligne, chaque colonne et les deux diagonales fassent la même somme. Le plus
// vieux a plus de deux mille ans — le Lo Shu, que la légende chinoise grave sur
// une tortue —, Dürer en glisse un dans sa Melencolia en 1514, et Dudeney leur
// consacre un chapitre entier.
//
// Une pose : on place les nombres de la réserve, un à un, dans les cases libres.
// Ce qu'on tient en main (le nombre pris, la réserve qui montre ses moitiés)
// vit dans le plateau ; la règle ne voit que « ce nombre dans cette case » et
// « cette case vidée ». Le doute (« c’est impossible ») n’est pas un coup : il
// ne l’est jamais ici, et le plateau fait dire au Sphinx qu’il se trompe.
//
// Le moule tire aussi ses carrés : il en range un au hasard, puis en efface les
// nombres un à un, tant qu'il ne reste qu'une façon de le finir. Un carré à
// demi effacé qui se finit de plusieurs façons ne se résout pas, il se devine.
import { VISITES_POUR_UN_INDICE, alea, entier, melanger, parmi, pluriel, visiter, type Fiche, type Moule, type Niveau, type Verdict, type Visites } from '../socle'

export interface FicheDeCarre extends Fiche {
  moule: 'carre'
  /** Le côté de la grille. */
  cote: number
  /** Ce que chaque alignement doit faire. */
  somme: number
  /** La réserve. */
  nombres: readonly number[]
  /** Les cases déjà posées par le Sphinx : la case (comptée ligne après ligne) et son nombre. */
  donnes?: Readonly<Record<number, number>>
  /** La réserve prête aussi chaque nombre augmenté d’une moitié. */
  demis?: boolean
  /** Le plateau offre « C’est impossible » — qui ne l’est jamais ici. */
  doute?: boolean
  /** Ce que le Sphinx répond à qui doute. */
  pourtant?: string
}
/** La grille, ligne après ligne : un nombre, ou null pour une case vide. */
export interface EtatDeCarre { g: (number | null)[] }
export type CoupDeCarre = { met: [number, number] } | { vide: number }

/** Un nombre écrit comme on le lit : « 4½ », « ½ », « 8 ». */
export const ecritNombre = (x: number): string => (Number.isInteger(x) ? String(x) : (Math.floor(x) || '') + '½')

/** Lignes, colonnes, puis les deux diagonales : celle qui descend, celle qui monte. */
export function alignements(n: number): number[][] {
  const k = [...Array(n).keys()]
  return [...k.map(r => k.map(c => r * n + c)), ...k.map(c => k.map(r => r * n + c)), k.map(i => i * n + i), k.map(i => (n - 1 - i) * n + i)]
}
export const estDonnee = (f: FicheDeCarre, i: number): boolean => f.donnes != null && f.donnes[i] != null
const grille = (f: FicheDeCarre): (number | null)[] => [...Array(f.cote * f.cote).keys()].map(i => (estDonnee(f, i) ? f.donnes![i]! : null))

/** Un nombre s’offre s’il est de la réserve — entier, ou avec sa moitié quand la fiche en prête — et pas déjà dans la grille. */
const offert = (f: FicheDeCarre, e: EtatDeCarre, x: number): boolean =>
  (Number.isInteger(x) ? f.nombres.includes(x) : !!f.demis && f.nombres.includes(x - 0.5)) && !e.g.includes(x)

/**
 * Toutes les façons de finir une grille. Un alignement à une seule case vide la
 * force : on la remplit d'abord. Sinon on prend une case de l'alignement le plus
 * plein, et l'on essaie chaque nombre de la réserve. Un alignement plein qui ne
 * fait pas la somme, ou qui ne peut plus la faire, coupe la branche. Case après
 * case dans l'ordre de lecture, un carré de seize à trois nombres donnés
 * demandait cinquante millisecondes ; le tirage, lui, en redemande le compte à
 * chaque nombre qu'il efface. `ordre` mêle la réserve pour tirer une grille au
 * hasard ; `max` arrête le compte. `chaque` reçoit chaque grille finie, et
 * `visites` borne la descente (un indice, sur un téléphone) : passée sa borne,
 * le compte est faux, et c'est à qui la lui donne de le savoir. `chaque` reçoit
 * une copie, à garder : la descente continue de remplir et vider la sienne.
 */
function finir(
  cote: number,
  somme: number,
  reserve: readonly number[],
  g: (number | null)[],
  ordre: readonly number[] = reserve,
  max = Infinity,
  chaque?: (grille: readonly number[]) => void,
  visites?: Visites,
): { n: number; grille: number[] | null } {
  const lignes = alignements(cote)
  const par = g.map((_, i) => lignes.filter(l => l.includes(i)))
  const libre = new Map(reserve.map(x => [x, !g.includes(x)]))
  const plus = Math.max(...reserve)
  const moins = Math.min(...reserve)
  let total = 0
  let premiere: number[] | null = null
  const descend = (reste: number): void => {
    if (total >= max || !visiter(visites)) return
    if (!reste) { total++; premiere = premiere ?? (g.slice() as number[]); chaque?.(g.slice() as number[]); return }
    let ici = -1
    let vides = Infinity
    let force: number | null = null
    for (const l of lignes) {
      let v = 0
      let s = 0
      let ou = -1
      for (const j of l) if (g[j] == null) { v++; ou = j } else s += g[j]!
      if (v === 1) { ici = ou; force = somme - s; break }
      if (v && v < vides) { vides = v; ici = ou }
    }
    for (const x of force !== null ? [force] : ordre) {
      if (!libre.get(x)) continue
      g[ici] = x
      libre.set(x, false)
      const tient = par[ici]!.every(l => {
        let v = 0
        let s = 0
        for (const j of l) if (g[j] == null) v++; else s += g[j]!
        return s + v * moins <= somme && s + v * plus >= somme
      })
      if (tient) descend(reste - 1)
      g[ici] = null
      libre.set(x, true)
    }
  }
  descend(g.filter(x => x == null).length)
  return { n: total, grille: premiere }
}

/** La réserve qu'une fiche prête : ses nombres, et leurs moitiés quand elle en prête. */
const reserveDe = (f: FicheDeCarre, demis: boolean): number[] => [...f.nombres, ...(demis ? f.nombres.map(x => x + 0.5) : [])]

/**
 * Les grilles finies d'une fiche qu'un indice a vues, et ce que leur recherche a
 * visité : `toutes`, quand elle est allée au bout sans passer sa borne.
 */
export interface GrillesFinies { grilles: readonly (readonly number[])[]; visites: number; toutes: boolean }
const GRILLES = new WeakMap<FicheDeCarre, GrillesFinies | null>()
/**
 * Chaque façon de finir un carré, ses nombres donnés compris : un carré écrit
 * peut en avoir plusieurs (ses reflets), un carré tiré une seule. Cherchées une
 * fois par fiche, au premier indice, sous la borne d'un téléphone
 * (`VISITES_POUR_UN_INDICE`) ; passée, la recherche garde celles qu'elle a
 * trouvées, de vraies grilles finies vers lesquelles un indice mène encore.
 */
export function grillesFiniesDuCarre(f: FicheDeCarre): GrillesFinies | null {
  if (GRILLES.has(f)) return GRILLES.get(f)!
  const grilles: (readonly number[])[] = []
  const visites: Visites = { faites: 0, max: VISITES_POUR_UN_INDICE }
  const reserve = reserveDe(f, !!f.demis)
  finir(f.cote, f.somme, reserve, grille(f), reserve, Infinity, g => grilles.push(g), visites)
  const r = grilles.length ? { grilles, visites: Math.min(visites.faites, visites.max), toutes: visites.faites <= visites.max } : null
  GRILLES.set(f, r)
  return r
}

function remplir(f: FicheDeCarre, demis: boolean): { n: number; solution: CoupDeCarre[] | null; cases: number } {
  const g = grille(f)
  const vides = g.flatMap((x, i) => (x == null ? [i] : []))
  const r = finir(f.cote, f.somme, reserveDe(f, demis), g)
  const fin = r.grille
  return { n: r.n, solution: fin && vides.map(i => ({ met: [i, fin[i]!] as [number, number] })), cases: vides.length }
}

export const carre: Moule<FicheDeCarre, EtatDeCarre, CoupDeCarre> = {
  cle: 'carre',
  nom: 'Les carrés magiques',
  socle: 'pose',
  unite: ['pose', 'poses'],
  depart: f => ({ g: grille(f) }),
  jauge(f, e) {
    const libres = e.g.filter((_, i) => !estDonnee(f, i)).length
    const poses = e.g.filter((x, i) => x != null && !estDonnee(f, i)).length
    return `${poses} ${poses > 1 ? 'nombres' : 'nombre'} sur ${libres}`
  },
  coups(f, e) {
    const reserve = reserveDe(f, !!f.demis).filter(x => offert(f, e, x))
    return e.g.flatMap((x, i): CoupDeCarre[] => (x == null ? reserve.map(v => ({ met: [i, v] as [number, number] })) : estDonnee(f, i) ? [] : [{ vide: i }]))
  },
  jouer(f, e, coup) {
    // Le coup vient d’un téléphone : rien ne dit qu’il a la forme d’un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Touche un nombre, puis une case.' }
    const c = coup as { met?: unknown; vide?: unknown }
    const cases = f.cote * f.cote
    const case_ = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < cases
    if ('vide' in c) {
      if (!case_(c.vide)) return { refus: 'Il n’y a pas de case là.' }
      if (estDonnee(f, c.vide)) return { refus: 'Celui-là, c’est moi qui l’ai posé.' }
      if (e.g[c.vide] == null) return { refus: 'Cette case est déjà vide.' }
      const ou = c.vide
      return { etat: { g: e.g.map((x, i) => (i === ou ? null : x)) } }
    }
    if ('met' in c) {
      if (!Array.isArray(c.met) || c.met.length !== 2 || !case_(c.met[0]) || typeof c.met[1] !== 'number' || !Number.isFinite(c.met[1])) return { refus: 'Touche un nombre, puis une case.' }
      const [ou, x] = c.met as [number, number]
      if (e.g[ou] != null) return { refus: 'Cette case est prise : touche-la pour la vider.' }
      if (!offert(f, e, x)) return { refus: 'Ce nombre n’est plus dans la réserve.' }
      return { etat: { g: e.g.map((v, i) => (i === ou ? x : v)) } }
    }
    return { refus: 'Touche un nombre, puis une case.' }
  },
  fini: (f, e) => (e.g.every(x => x != null) && alignements(f.cote).every(l => l.reduce((s, i) => s + e.g[i]!, 0) === f.somme) ? { gagne: true } : null),
  verifier(f): Verdict<CoupDeCarre> {
    const r = remplir(f, !!f.demis)
    if (!r.n || !r.solution) return { ok: false, note: 'aucune solution' }
    // Une fiche à moitiés tient par son astuce : si des entiers suffisaient, elle n’aurait plus de secret.
    if (f.demis && remplir(f, false).n) return { ok: false, note: 'elle se résout sans une seule moitié' }
    return { ok: true, coups: r.cases, solution: r.solution, note: pluriel(r.n, 'solution') + (f.demis ? ', aucune sans moitié' : '') }
  },
  /**
   * Le pas soufflé, vers la grille finie qui garde le plus de ce qu'il a posé :
   * un carré écrit se finit parfois de plusieurs façons, et viser la première
   * venue lui ferait vider des cases bien remplies. D'abord une case remplie
   * d'un nombre qui n'est pas le sien — tant qu'il reste, aucune somme ne tombe
   * juste —, sinon la première case vide, dans l'ordre de lecture, et son
   * nombre. Chaque pas rapproche d'un geste : la partie soufflée de bout en bout
   * finit.
   */
  indice(f, e) {
    if (carre.fini(f, e)) return null
    const finies = grillesFiniesDuCarre(f)
    if (!finies || e.g.length !== f.cote * f.cote) return null
    const siennes = e.g.flatMap((x, i) => (x != null && !estDonnee(f, i) ? [i] : []))
    let cible = finies.grilles[0]!
    let justes = -1
    for (const s of finies.grilles) {
      const q = siennes.reduce((n, i) => n + (s[i] === e.g[i] ? 1 : 0), 0)
      if (q > justes) { cible = s; justes = q }
    }
    const fausse = siennes.find(i => cible[i] !== e.g[i])
    if (fausse !== undefined) return { vide: fausse }
    const vide = e.g.findIndex(x => x == null)
    return vide < 0 ? null : { met: [vide, cible[vide]!] }
  },
  tirer(graine, niveau) {
    const hasard = alea(graine * 6151 + niveau * 7919)
    const g = parmi(hasard, GABARITS_DU_CARRE[niveau])
    const n = g.cote
    for (let essai = 0; essai < 60; essai++) {
      const nombres = suiteDe(g.suite, n, hasard)
      const somme = nombres.reduce((s, x) => s + x, 0) / n
      // Les nombres dans un ordre tiré : le premier carré que le retour arrière trouve est un carré au hasard.
      const plein = finir(n, somme, nombres, new Array<number | null>(n * n).fill(null), melanger(hasard, nombres), 1).grille
      if (!plein) continue
      const gardes = new Set(plein.keys())
      for (const i of melanger(hasard, [...plein.keys()])) {
        if (gardes.size <= g.donnes) break
        gardes.delete(i)
        // Deux façons de finir suffisent à savoir qu'il y en a plus d'une : le compte s'arrête là.
        if (finir(n, somme, nombres, plein.map((x, j) => (gardes.has(j) ? x : null)), nombres, 2).n !== 1) gardes.add(i)
      }
      if (gardes.size !== g.donnes) continue
      const donnes = Object.fromEntries([...gardes].sort((a, b) => a - b).map(i => [i, plein[i]!]))
      const [min, max] = [Math.min(...nombres), Math.max(...nombres)]
      const pas = (max - min) / (n * n - 1)
      const suivis = nombres.every((x, k) => x === min + k * pas)
      const effaces = n * n - g.donnes
      return {
        id: `carre-${n}-${suivis ? `${min}a${max}` : nombres.join('.')}-${Object.entries(donnes).map(([i, x]) => `${i}x${x}`).join('.')}`,
        moule: 'carre', niveau, tiree: true,
        titre: `Le carré de ${somme}, ${pluriel(effaces, 'case')} à remplir`,
        source: n === 3
          ? 'Tirée par le programme, sur le modèle du Lo Shu, le carré de la rivière Lo (Chine, avant notre ère)'
          : 'Tirée par le programme, sur le modèle du carré d’Albrecht Dürer, Melencolia I, 1514',
        recit: [
          `${suivis ? (pas === 1 ? `Les nombres de ${min} à ${max}` : `${n === 3 ? 'Neuf' : 'Seize'} nombres, de ${min} à ${max}, de ${pas} en ${pas}`) : `Neuf nombres, de ${min} à ${max}`}, rangés en carré : chaque ligne, chaque colonne, chaque diagonale y faisait ${somme}.`,
          `Le vent en a effacé ${EN_LETTRES[effaces]}. Remets-les : il n’y a qu’une façon de finir.`,
        ],
        regle: `Touche un nombre, puis une case. Tout doit faire ${somme} : lignes, colonnes, diagonales.`,
        cote: n, somme, nombres, donnes,
      }
    }
    throw new Error(`Aucun carré de niveau ${niveau} pour la graine ${graine}.`)
  },
}

/* ------------------------------------------------------------------ */
/* Le tirage                                                           */
/* ------------------------------------------------------------------ */

/**
 * La réserve d'un carré tiré. `lo-shu` et `durer` : de 1 à 9, de 1 à 16 — les
 * carrés des légendes. `pas` : une suite qui ne part pas de 1, ou qui saute des
 * nombres ; tout carré de 1 à 9 (ou de 1 à 16) s'y transpose, et la mémoire du
 * Lo Shu ne suffit plus. `quelconque` : neuf nombres qui ne se suivent pas — tout
 * carré de trois s'écrit c ± a, c ± b, c ± (a + b), c ± (a − b) autour de son
 * centre c ; aucun ordre n'y aide, il faut compter.
 */
export type SuiteDuCarre = 'lo-shu' | 'durer' | 'pas' | 'quelconque'
export interface GabaritDeCarre { cote: 3 | 4; suite: SuiteDuCarre; donnes: number }
/**
 * Le barème du tirage, un choix de produit mesuré par le programme : le côté du
 * carré, sa réserve, et combien de nombres le Sphinx laisse — toujours assez pour
 * une seule façon de finir, trois sur neuf au niveau 1, cinq sur seize au niveau 5.
 */
export const GABARITS_DU_CARRE: Readonly<Record<Niveau, readonly GabaritDeCarre[]>> = {
  1: [{ cote: 3, suite: 'lo-shu', donnes: 3 }],
  2: [{ cote: 3, suite: 'lo-shu', donnes: 2 }, { cote: 3, suite: 'pas', donnes: 3 }],
  3: [{ cote: 3, suite: 'pas', donnes: 2 }, { cote: 3, suite: 'quelconque', donnes: 3 }, { cote: 4, suite: 'durer', donnes: 9 }],
  4: [{ cote: 3, suite: 'quelconque', donnes: 2 }, { cote: 4, suite: 'durer', donnes: 7 }, { cote: 4, suite: 'pas', donnes: 8 }],
  5: [{ cote: 4, suite: 'durer', donnes: 5 }, { cote: 4, suite: 'durer', donnes: 6 }, { cote: 4, suite: 'pas', donnes: 6 }],
}

// Les suites `pas` : d'où elles partent, de combien elles sautent. Un pas de 1 qui part de 1 serait le carré des
// légendes : on part plus loin, ou l'on saute. Seize nombres restent petits : une ligne de quatre se compte encore de tête.
const SUITES_DE_TROIS: readonly (readonly [number, number])[] = [[2, 1], [3, 1], [5, 1], [10, 1], [1, 2], [2, 2], [3, 2], [5, 5], [2, 3]]
const SUITES_DE_QUATRE: readonly (readonly [number, number])[] = [[2, 1], [3, 1], [4, 1], [5, 1], [1, 2], [2, 2]]

const EN_LETTRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize']

function suiteDe(suite: SuiteDuCarre, n: number, hasard: () => number): number[] {
  if (suite === 'lo-shu') return [1, 2, 3, 4, 5, 6, 7, 8, 9]
  if (suite === 'durer') return [...Array(16).keys()].map(i => i + 1)
  if (suite === 'pas') {
    const [de, pas] = parmi(hasard, n === 3 ? SUITES_DE_TROIS : SUITES_DE_QUATRE)
    return [...Array(n * n).keys()].map(i => de + i * pas)
  }
  // c ± a, c ± b, c ± (a + b), c ± (a − b), avec a > b : neuf nombres distincts tant que a − b n'est pas b. Avec a = 3b,
  // ils se suivent de b en b — le Lo Shu, à un pas près : on l'écarte aussi.
  for (;;) {
    const b = entier(hasard, 1, 4)
    const a = entier(hasard, b + 1, b + 6)
    if (a === 2 * b || a === 3 * b) continue
    const c = entier(hasard, a + b + 1, a + b + 8)
    return [c - a - b, c - a, c - b, c - a + b, c, c + a - b, c + b, c + a, c + a + b].sort((x, y) => x - y)
  }
}

/* ------------------------------------------------------------------ */

export const CARRES: readonly FicheDeCarre[] = [
  {
    id: 'carre-tortue', moule: 'carre', niveau: 2,
    titre: 'Le carré de la tortue',
    source: 'Le Lo Shu, Chine, avant notre ère : le carré de la rivière Lo, que la légende dit gravé sur le dos d’une tortue',
    recit: [
      'La légende chinoise dit qu’une tortue sortit un jour de la rivière Lo.',
      'Son dos portait les nombres de 1 à 9, rangés en carré : chaque ligne, chaque colonne, chaque diagonale y faisait 15.',
      'Le 5 est au centre. Retrouve la place des huit autres.',
    ],
    regle: 'Touche un nombre, puis une case. Tout doit faire 15 : lignes, colonnes, diagonales.',
    cote: 3, somme: 15, nombres: [1, 2, 3, 4, 5, 6, 7, 8, 9], donnes: { 4: 5 },
  },
  {
    id: 'huit-obstine', moule: 'carre', niveau: 3,
    titre: 'Le huit obstiné',
    source: 'H. E. Dudeney, Amusements in Mathematics, n° 399 (« The Troublesome Eight »), 1917',
    recit: [
      'Mettre un nombre différent dans chacune des neuf cases, pour que tout fasse 15 : tu sais faire.',
      'Mais au premier essai, le 8 tombe toujours dans un coin.',
      'Cette fois, je le pose moi-même : en haut, au milieu. À toi les huit autres.',
    ],
    regle: 'Un nombre différent par case. Tout doit faire 15 : lignes, colonnes, diagonales.',
    cote: 3, somme: 15, nombres: [1, 2, 3, 4, 5, 6, 7, 8, 9], donnes: { 1: 8 },
    // Le doute est le piège de Dudeney : qui s’en tient aux entiers croit l’énigme impossible.
    demis: true, doute: true, pourtant: 'Si, c’est possible. Relis bien ce que j’ai demandé.',
    explication: [
      'Avec les entiers de 1 à 9, le 8 ne tient que dans un coin.',
      'Mais j’ai dit « un nombre différent », jamais « un nombre entier » : un nombre peut porter une moitié.',
      'Dudeney écrit 4½, 8, 2½ en haut, puis 3, 5, 7, puis 7½, 2, 5½.',
    ],
  },
  {
    id: 'carre-durer', moule: 'carre', niveau: 4,
    titre: 'Le carré de Dürer',
    source: 'Albrecht Dürer, Melencolia I, gravure, 1514',
    recit: [
      'En 1514, Albrecht Dürer grave un carré de nombres dans un coin de sa Melencolia : les nombres de 1 à 16.',
      'Lignes, colonnes, diagonales : tout y fait 34.',
      'Il y a caché l’année : 15 et 14 se suivent au milieu de la dernière ligne.',
      'J’ai effacé la moitié des cases. Remets-les.',
    ],
    regle: 'Touche un nombre, puis une case. Tout doit faire 34 : lignes, colonnes, diagonales.',
    // Huit cases données, dont la ligne de la date : le programme compte une seule façon de finir.
    cote: 4, somme: 34, nombres: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    donnes: { 0: 16, 3: 13, 9: 6, 10: 7, 12: 4, 13: 15, 14: 14, 15: 1 },
  },
]
