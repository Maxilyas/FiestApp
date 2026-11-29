// L'échiquier : poser des pièces sur un damier, sous une seule contrainte. Deux
// familles s'y jouent. « En paix » : aucune pièce n'en menace une autre — les
// huit reines de Max Bezzel (1848), les quatorze fous de Dudeney. « En garde » :
// chaque case est occupée ou menacée — les cinq reines de Jaenisch (1862), les
// huit fous de Dudeney.
//
// Une fiche donne : `cote` (le damier), `piece` (reine ou fou), `combien` (les
// pièces à poser), `but` (`paix` ou `garde`), et `borne` quand elle annonce un
// record : le programme vérifie alors qu'une pièce de plus (en paix) ou de
// moins (en garde) ne se peut pas.
//
// Les huit reines ou les quatorze fous ne se résolvent pas par un parcours en
// largeur du socle (des millions d'états) : le moule a son propre `verifier`, un
// retour arrière qui compte toutes les dispositions et en garde une.
import { pluriel, type Fiche, type Moule, type Verdict } from '../socle'

export type PieceDEchiquier = 'reine' | 'fou'

export interface FicheDEchiquier extends Fiche {
  moule: 'echiquier'
  /** Le côté du damier (huit au plus : les cases d'un compte « en garde » tiennent en deux entiers de 32 bits). */
  cote: number
  piece: PieceDEchiquier
  /** Les pièces à poser. */
  combien: number
  but: 'paix' | 'garde'
  /** Un record annoncé : le programme prouve qu'on ne fait pas mieux. */
  borne?: boolean
}
/** `poses` garde l'ordre des poses : la solution se rejoue pièce après pièce. */
export interface EtatDEchiquier { poses: number[] }
export type CoupDEchiquier = { pose: number } | { ote: number }

// `pas` : les directions où la pièce glisse. La première sert au programme pour ranger les cases en lignes.
export const PIECES_DEchiquier: Record<PieceDEchiquier, { nom: string; noms: string; une: string; deplacer: string; pas: readonly (readonly [number, number])[] }> = {
  reine: { nom: 'reine', noms: 'reines', une: 'une', deplacer: 'ôtes-en une pour la déplacer', pas: [[0, 1], [1, 0], [1, 1], [1, -1]] },
  fou: { nom: 'fou', noms: 'fous', une: 'un', deplacer: 'ôtes-en un pour le déplacer', pas: [[1, 1], [1, -1]] },
}
// Ce qui ne change pas le long d'une direction : deux cases de même clé sont sur la même ligne.
const cle = (n: number, i: number, [dr, dc]: readonly [number, number]) => Math.floor(i / n) * dc - (i % n) * dr

/**
 * Ce que chaque case menace. Une pièce menace toute sa ligne, même derrière une
 * autre : entre pièces pareilles, celle qui fait écran menace à sa place, et le
 * compte des cases gardées est le même.
 */
const cartes = new WeakMap<FicheDEchiquier, number[][]>()
export function portees(f: FicheDEchiquier): number[][] {
  let c = cartes.get(f)
  if (!c) {
    const n = f.cote
    const cases = [...Array(n * n).keys()]
    c = cases.map(i => cases.filter(j => j !== i && PIECES_DEchiquier[f.piece].pas.some(d => cle(n, i, d) === cle(n, j, d))))
    cartes.set(f, c)
  }
  return c
}
/** Combien de pièces menacent chaque case. */
export function menaces(f: FicheDEchiquier, e: EtatDEchiquier): number[] {
  const m = new Array<number>(f.cote * f.cote).fill(0)
  const p = portees(f)
  for (const i of e.poses) for (const j of p[i]!) m[j]!++
  return m
}
const tient = (f: FicheDEchiquier, e: EtatDEchiquier, m = menaces(f, e)) => (f.but === 'garde' ? m.every((x, i) => x || e.poses.includes(i)) : e.poses.every(i => !m[i]))

interface Compte { n: number; solution: number[] | null }

/**
 * En paix : chaque pièce tient seule sa ligne. On descend donc ligne après
 * ligne — une pièce, ou rien si la fiche laisse des lignes vides — et chaque
 * disposition se compte une fois. Case par case, les quatorze fous
 * demandaient des dizaines de millions d'essais.
 */
function enPaix(f: FicheDEchiquier, combien: number): Compte {
  const n = f.cote
  const menace = portees(f)
  const rangs = new Map<number, number[]>()
  for (let i = 0; i < n * n; i++) {
    const k = cle(n, i, PIECES_DEchiquier[f.piece].pas[0]!)
    rangs.set(k, [...(rangs.get(k) ?? []), i])
  }
  // Les lignes courtes d'abord : un coin n'a qu'une case, et son choix ferme aussitôt les grandes diagonales.
  const lignes = [...rangs.values()].sort((a, b) => a.length - b.length)
  if (combien > lignes.length) return { n: 0, solution: null }
  const sous = new Array<number>(n * n).fill(0)
  const prises: number[] = []
  let total = 0
  let solution: number[] | null = null
  const descend = (l: number, vides: number) => {
    if (prises.length === combien) { total++; solution = solution ?? prises.slice(); return }
    if (l >= lignes.length) return
    for (const i of lignes[l]!) {
      if (sous[i]) continue
      prises.push(i)
      for (const j of menace[i]!) sous[j]!++
      descend(l + 1, vides)
      for (const j of menace[i]!) sous[j]!--
      prises.pop()
    }
    if (vides) descend(l + 1, vides - 1)
  }
  descend(0, lignes.length - combien)
  return { n: total, solution }
}

/**
 * En garde : une case sans garde doit en recevoir une, d'une pièce posée sur
 * elle ou sur sa ligne. On essaie ces cases l'une après l'autre, et celle
 * qu'on vient d'essayer est écartée pour les suivantes : sans cela, la même
 * disposition se compterait autant de fois qu'elle a d'ordres de pose. On
 * prend la case sans garde qui a le moins de secours : une impasse se voit
 * tout de suite. Les cases tiennent dans deux entiers de 32 bits — un damier
 * de 64 cases au plus —, parce que ce compte se refait à chaque visite.
 */
function enGarde(f: FicheDEchiquier, combien: number): Compte {
  const n2 = f.cote * f.cote
  const lignes = portees(f)
  const LO = lignes.map((_, i) => (i < 32 ? 1 << i : 0))
  const HI = lignes.map((_, i) => (i < 32 ? 0 : 1 << (i - 32)))
  // Une case garde celles de ses lignes et elle-même — et ce sont aussi celles qui la gardent.
  const autour = lignes.map((l, i) => [i, ...l])
  const GLO = autour.map(l => l.reduce((m, j) => m | LO[j]!, 0))
  const GHI = autour.map(l => l.reduce((m, j) => m | HI[j]!, 0))
  const TLO = n2 >= 32 ? -1 : (1 << n2) - 1
  const THI = n2 >= 64 ? -1 : n2 > 32 ? (1 << (n2 - 32)) - 1 : 0
  const large = Math.max(...autour.map(l => l.length))
  const compte = (x: number) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24 }
  const choix = (m: number, k: number) => { if (k > m) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (m - k + i)) / i; return Math.round(r) }
  const prises: number[] = []
  let total = 0
  let solution: number[] | null = null
  // `xlo`, `xhi` : les cases où l'on ne posera plus — prises, ou écartées.
  const descend = (k: number, lo: number, hi: number, xlo: number, xhi: number) => {
    if (lo === TLO && hi === THI) {
      // Tout est gardé : les pièces qui restent vont n'importe où ailleurs.
      const libres = n2 - compte(xlo) - compte(xhi)
      total += choix(libres, k)
      if (!solution && libres >= k) solution = [...prises, ...autour.map(l => l[0]!).filter(i => !(xlo & LO[i]!) && !(xhi & HI[i]!)).slice(0, k)]
      return
    }
    if (k <= 0) return
    if (n2 - compte(lo) - compte(hi) > k * large) return
    let s = -1
    let secours = 99
    for (let i = 0; i < n2 && secours; i++) {
      if ((lo & LO[i]!) || (hi & HI[i]!)) continue
      const c = compte(GLO[i]! & ~xlo) + compte(GHI[i]! & ~xhi)
      if (c < secours) { s = i; secours = c }
    }
    if (s < 0) return
    for (const c of autour[s]!) {
      if ((xlo & LO[c]!) || (xhi & HI[c]!)) continue
      xlo |= LO[c]!
      xhi |= HI[c]!
      prises.push(c)
      descend(k - 1, lo | GLO[c]!, hi | GHI[c]!, xlo, xhi)
      prises.pop()
    }
  }
  descend(combien, 0, 0, 0, 0)
  return { n: total, solution }
}

export const echiquier: Moule<FicheDEchiquier, EtatDEchiquier, CoupDEchiquier> = {
  cle: 'echiquier',
  nom: 'L’échiquier',
  socle: 'pose',
  unite: ['pose', 'poses'],
  depart: () => ({ poses: [] }),
  jauge: (f, e) => `${e.poses.length} ${PIECES_DEchiquier[f.piece][e.poses.length > 1 ? 'noms' : 'nom']} sur ${f.combien}`,
  coups(f, e) {
    const libres = e.poses.length < f.combien ? [...Array(f.cote * f.cote).keys()].filter(i => !e.poses.includes(i)) : []
    return [...libres.map(i => ({ pose: i })), ...e.poses.map(i => ({ ote: i }))]
  },
  jouer(f, e, coup) {
    const p = PIECES_DEchiquier[f.piece]
    const n2 = f.cote * f.cote
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup, ni que sa case existe.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche une case du damier.' }
    if ('ote' in coup && Number.isInteger(coup.ote) && coup.ote >= 0 && coup.ote < n2) {
      if (!e.poses.includes(coup.ote)) return { refus: 'Il n’y a rien à ôter ici.' }
      return { etat: { poses: e.poses.filter(i => i !== coup.ote) } }
    }
    if (!('pose' in coup) || !Number.isInteger(coup.pose) || coup.pose < 0 || coup.pose >= n2) return { refus: 'Touche une case du damier.' }
    if (e.poses.includes(coup.pose)) return { refus: 'Cette case est prise.' }
    if (e.poses.length >= f.combien) return { refus: `Tu as posé tes ${f.combien} ${p.noms} : ${p.deplacer}.` }
    return { etat: { poses: [...e.poses, coup.pose] } }
  },
  fini: (f, e) => (e.poses.length === f.combien && tient(f, e) ? { gagne: true } : null),
  verifier(f): Verdict<CoupDEchiquier> {
    const p = PIECES_DEchiquier[f.piece]
    const compter = f.but === 'garde' ? enGarde : enPaix
    const r = compter(f, f.combien)
    if (!r.n || !r.solution) return { ok: false, note: 'aucune solution' }
    let note = pluriel(r.n, 'solution')
    if (f.borne) {
      // Un record annoncé se prouve : « le plus de fous possible » ne vaut que si quinze ne tiennent pas.
      if (compter(f, f.combien + (f.but === 'garde' ? -1 : 1)).n) return { ok: false, note: `on fait mieux que ${f.combien} ${p.noms}` }
      note += `, et pas ${p.une} ${p.nom} de ${f.but === 'garde' ? 'moins' : 'plus'}`
    }
    return { ok: true, coups: f.combien, solution: r.solution.map(i => ({ pose: i })), note }
  },
}

/* ------------------------------------------------------------------ */

const BEZZEL = 'Max Bezzel, Schachzeitung, 1848'

export const ECHIQUIER: readonly FicheDEchiquier[] = [
  {
    id: 'cinq-reines', moule: 'echiquier', niveau: 1,
    titre: 'Les cinq reines',
    source: `D’après ${BEZZEL} — son problème des huit reines, sur un damier de cinq cases de côté`,
    recit: [
      'Un petit damier pour commencer : cinq cases de côté.',
      'Une reine menace sa ligne, sa colonne et ses deux diagonales, aussi loin qu’elles vont.',
      'Poses-en cinq, sans qu’aucune n’en menace une autre.',
    ],
    regle: 'Touche une case pour y poser une reine, touche la reine pour l’ôter.',
    cote: 5, piece: 'reine', combien: 5, but: 'paix',
  },
  {
    id: 'six-reines', moule: 'echiquier', niveau: 2,
    titre: 'Les six reines',
    source: `D’après ${BEZZEL} — son problème des huit reines, sur un damier de six cases de côté`,
    recit: [
      'Six cases de côté, six reines.',
      'Aucune n’en menace une autre : ni en ligne, ni en colonne, ni en biais.',
      'Il n’y a que quatre façons d’y arriver.',
    ],
    regle: 'Touche une case pour y poser une reine, touche la reine pour l’ôter.',
    cote: 6, piece: 'reine', combien: 6, but: 'paix',
  },
  {
    id: 'quatorze-fous', moule: 'echiquier', niveau: 3,
    titre: 'Les quatorze fous',
    source: 'H. E. Dudeney, Amusements in Mathematics, n° 299 (« Bishops in Convocation »), 1917',
    recit: [
      'Un fou ne va qu’en biais, aussi loin que va sa diagonale.',
      'L’échiquier en porte quatorze sans qu’aucun n’en menace un autre. Jamais quinze.',
      'Pose les quatorze.',
    ],
    regle: 'Touche une case pour y poser un fou, touche le fou pour l’ôter.',
    cote: 8, piece: 'fou', combien: 14, but: 'paix', borne: true,
  },
  {
    id: 'huit-fous-gardent', moule: 'echiquier', niveau: 3,
    titre: 'Huit fous gardent tout',
    source: 'H. E. Dudeney, Amusements in Mathematics, n° 297 (« Bishops — Unguarded »), 1917',
    recit: [
      'Cette fois, peu importe que les fous se menacent.',
      'Je veux que chaque case de l’échiquier soit occupée, ou sous la menace d’un fou.',
      'Il en faut huit, pas un de moins.',
    ],
    regle: 'Touche une case pour y poser un fou. Les cases gardées se teintent.',
    cote: 8, piece: 'fou', combien: 8, but: 'garde', borne: true,
  },
  {
    id: 'huit-reines', moule: 'echiquier', niveau: 4,
    titre: 'Les huit reines',
    source: `${BEZZEL} — repris par H. E. Dudeney, Amusements in Mathematics, n° 300, 1917`,
    recit: [
      'La reine est la pièce la plus forte de l’échiquier : du centre, elle menace vingt-sept cases.',
      'Pourtant, huit reines y tiennent sans qu’aucune n’en menace une autre.',
      'Pose-les.',
    ],
    regle: 'Touche une case pour y poser une reine, touche la reine pour l’ôter.',
    cote: 8, piece: 'reine', combien: 8, but: 'paix',
  },
  {
    id: 'cinq-reines-gardent', moule: 'echiquier', niveau: 5,
    titre: 'Cinq reines gardent tout',
    source: 'C. F. de Jaenisch, Traité des applications de l’analyse mathématique au jeu des échecs, 1862 — rappelé par H. E. Dudeney, Amusements in Mathematics, n° 311, 1917',
    recit: [
      'Huit reines tenaient en paix. Combien en faut-il pour tenir tout l’échiquier ?',
      'Cinq suffisent : chaque case est occupée, ou sous la menace d’une reine.',
      'Elles peuvent se menacer entre elles, peu importe. Pose-les.',
    ],
    regle: 'Touche une case pour y poser une reine. Les cases gardées se teintent.',
    cote: 8, piece: 'reine', combien: 5, but: 'garde', borne: true,
  },
]
