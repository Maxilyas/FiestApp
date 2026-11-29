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
import { pluriel, type Fiche, type Moule, type Verdict } from '../socle'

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
 * Toutes les façons de finir la grille. Une case qui ferme un alignement n’a plus
 * le choix : c’est ce qui tient le compte court, même quand la réserve prête dix-huit
 * nombres pour huit cases.
 */
function remplir(f: FicheDeCarre, demis: boolean): { n: number; solution: CoupDeCarre[] | null; cases: number } {
  const lignes = alignements(f.cote)
  const g = grille(f)
  const reserve = [...f.nombres, ...(demis ? f.nombres.map(x => x + 0.5) : [])].filter(x => !g.includes(x))
  const vides = g.flatMap((x, i) => (x == null ? [i] : []))
  let total = 0
  let solution: CoupDeCarre[] | null = null
  const descend = (k: number): void => {
    if (k === vides.length) {
      total++
      solution = solution || vides.map(i => ({ met: [i, g[i]!] as [number, number] }))
      return
    }
    const i = vides[k]!
    let force: number | null = null
    for (const l of lignes) {
      if (!l.includes(i) || l.some(j => j !== i && g[j] == null)) continue
      const faut = f.somme - l.reduce((s, j) => s + (g[j] || 0), 0)
      if (force !== null && force !== faut) return
      force = faut
    }
    for (const x of force !== null ? [force] : reserve) {
      if (!reserve.includes(x) || g.includes(x)) continue
      g[i] = x
      descend(k + 1)
      g[i] = null
    }
  }
  descend(0)
  return { n: total, solution, cases: vides.length }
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
    const reserve = [...f.nombres, ...(f.demis ? f.nombres.map(x => x + 0.5) : [])].filter(x => offert(f, e, x))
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
