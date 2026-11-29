// Les dominos : couvrir un damier de dominos, chacun posé sur deux cases
// voisines. Le damier amputé est l'un des plus beaux casse-tête qui soient :
// Max Black le publie en 1946, et Ralph Gomory prouve en 1973 ce qu'on peut en
// tirer — ôtez deux cases de couleurs différentes, et le damier se couvre
// toujours. Ôtez-en deux de la même couleur, et il ne se couvre jamais.
//
// Une fiche donne : `cote` (le damier est carré), `trous` (les cases ôtées,
// comptées ligne après ligne), et `impossible` quand la bonne réponse est de
// le dire — ce « c'est impossible » est alors un coup comme un autre, et la
// partie est gagnée sur lui.
import { pluriel, type Fiche, type Moule, type Verdict } from '../socle'

export interface FicheDeDamier extends Fiche {
  moule: 'damier'
  cote: number
  /** Les cases ôtées, numérotées ligne après ligne. */
  trous: readonly number[]
}
/** `dom` garde l'ordre des poses : la solution se rejoue domino après domino. `renonce` : « c'est impossible », dit. */
export interface EtatDeDamier { dom: [number, number][]; renonce: boolean }
export type CoupDeDamier = { pose: [number, number] } | { ote: number } | { impossible: true }

export const sombre = (n: number, i: number): boolean => (Math.floor(i / n) + (i % n)) % 2 === 1
/** Les voisines d'une case : à gauche, à droite, au-dessus, en dessous — jamais en biais, jamais de l'autre côté du bord. */
export const voisines = (n: number, i: number): number[] =>
  ([[0, -1], [0, 1], [-1, 0], [1, 0]] as const).flatMap(([dr, dc]) => {
    const r = Math.floor(i / n) + dr
    const c = (i % n) + dc
    return r >= 0 && r < n && c >= 0 && c < n ? [r * n + c] : []
  })
export const estTrou = (f: FicheDeDamier, i: number): boolean => f.trous.includes(i)
export const dominoSur = (e: EtatDeDamier, i: number): [number, number] | undefined => e.dom.find(d => d.includes(i))
const libre = (f: FicheDeDamier, e: EtatDeDamier, i: number) => !estTrou(f, i) && !dominoSur(e, i)
const cases = (f: FicheDeDamier) => f.cote * f.cote - f.trous.length

/**
 * Le retour arrière couvre toujours la première case libre, dans l'ordre de
 * lecture : elle n'a que deux façons d'être prise — avec sa voisine de droite
 * ou celle du dessous —, puisque tout ce qui la précède est déjà couvert. Il
 * compte tous les pavages, et garde le premier.
 */
function paver(f: FicheDeDamier): { n: number; solution: [number, number][] | null } {
  const n = f.cote
  const prise = Array.from({ length: n * n }, (_, i) => estTrou(f, i))
  const chemin: [number, number][] = []
  let total = 0
  let solution: [number, number][] | null = null
  const descend = (depuis: number) => {
    let i = depuis
    while (i < n * n && prise[i]) i++
    if (i === n * n) { total++; solution = solution ?? chemin.map(d => [...d] as [number, number]); return }
    const suivantes: number[] = []
    if (i % n < n - 1) suivantes.push(i + 1)
    if (i + n < n * n) suivantes.push(i + n)
    for (const j of suivantes) {
      if (prise[j]) continue
      prise[i] = prise[j] = true
      chemin.push([i, j])
      descend(i + 1)
      chemin.pop()
      prise[i] = prise[j] = false
    }
  }
  descend(0)
  return { n: total, solution }
}

const entierDans = (x: unknown, n: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < n

export const damier: Moule<FicheDeDamier, EtatDeDamier, CoupDeDamier> = {
  cle: 'damier',
  nom: 'Les dominos',
  socle: 'pose',
  unite: ['domino', 'dominos'],
  depart: () => ({ dom: [], renonce: false }),
  jauge: (f, e) => `${e.dom.length} ${e.dom.length > 1 ? 'dominos' : 'domino'} sur ${Math.floor(cases(f) / 2)}`,
  coups(f, e) {
    const n = f.cote
    const poses: CoupDeDamier[] = []
    for (let i = 0; i < n * n; i++) if (libre(f, e, i)) for (const j of voisines(n, i)) if (j > i && libre(f, e, j)) poses.push({ pose: [i, j] })
    return [...poses, ...e.dom.map(d => ({ ote: d[0] })), ...(f.impossible ? [{ impossible: true as const }] : [])]
  },
  jouer(f, e, coup) {
    const n = f.cote
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup, ni que ses cases existent.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche une case, puis sa voisine.' }
    if ('impossible' in coup && coup.impossible === true) return f.impossible ? { etat: { ...e, renonce: true } } : { refus: 'Si, c’est possible.' }
    if ('ote' in coup) {
      if (!entierDans(coup.ote, n * n)) return { refus: 'Touche un domino pour l’ôter.' }
      if (!dominoSur(e, coup.ote)) return { refus: 'Il n’y a pas de domino ici.' }
      return { etat: { ...e, dom: e.dom.filter(d => !d.includes(coup.ote)) } }
    }
    if (!('pose' in coup) || !Array.isArray(coup.pose) || coup.pose.length !== 2) return { refus: 'Touche une case, puis sa voisine.' }
    const [a, b] = coup.pose as unknown[]
    if (!entierDans(a, n * n) || !entierDans(b, n * n)) return { refus: 'Touche deux cases du damier.' }
    if (!libre(f, e, a) || !libre(f, e, b)) return { refus: 'Une de ces cases est prise : touche son domino pour l’ôter.' }
    if (!voisines(n, a).includes(b)) return { refus: 'Un domino couvre deux cases voisines, côte à côte.' }
    return { etat: { ...e, dom: [...e.dom, [a, b]] } }
  },
  fini: (f, e) => (e.renonce || (e.dom.length * 2 === cases(f) && e.dom.length > 0) ? { gagne: true } : null),
  verifier(f): Verdict<CoupDeDamier> {
    const n = f.cote
    const vides = [...Array(n * n).keys()].filter(i => !estTrou(f, i))
    const claires = vides.filter(i => !sombre(n, i)).length
    const sombres = vides.length - claires
    if (f.impossible) {
      // Chaque domino couvre une case claire et une sombre : tant que les deux couleurs ne se valent pas, aucun pavage
      // n'existe. C'est la preuve — et si le compte tombe juste, elle ne prouve plus rien. La bonne réponse se joue
      // comme un coup, pour que le téléphone sache la montrer et le serveur la rejouer.
      if (claires === sombres) return { ok: false, note: 'les couleurs se valent : la preuve ne tient pas' }
      return { ok: true, coups: 1, solution: [{ impossible: true }], note: `impossible, prouvé par le programme : ${claires} cases d’une couleur, ${sombres} de l’autre` }
    }
    if (claires !== sombres) return { ok: false, note: `${claires} cases d’une couleur, ${sombres} de l’autre : elle ne se couvre pas` }
    const r = paver(f)
    if (!r.n || !r.solution) return { ok: false, note: 'aucun pavage' }
    return { ok: true, coups: vides.length / 2, solution: r.solution.map(d => ({ pose: d })), note: pluriel(r.n, 'pavage') }
  },
}

/* ------------------------------------------------------------------ */

export const DAMIER: readonly FicheDeDamier[] = [
  {
    id: 'damier-quatre', moule: 'damier', niveau: 1,
    titre: 'Le petit damier',
    source: 'Tradition : les dominos sur un damier, le plus vieux des pavages',
    recit: [
      'Un domino couvre deux cases voisines, ni plus ni moins.',
      'Voici un damier de quatre cases de côté, sans une case ôtée.',
      'Couvre-le tout entier, sans qu’aucun domino ne dépasse.',
    ],
    regle: 'Touche une case, puis une case voisine pour poser un domino. Touche un domino pour l’ôter.',
    cote: 4, trous: [],
  },
  {
    id: 'damier-deux-trous', moule: 'damier', niveau: 2,
    titre: 'Le damier à deux trous',
    source: 'Ralph Gomory, 1973 : son théorème dit qu’un damier privé de deux cases de couleurs différentes se couvre toujours',
    recit: [
      'J’ai creusé deux trous dans un damier de six cases de côté.',
      'L’un tombe sur une case claire, l’autre sur une case sombre.',
      'Dix-sept dominos couvrent le reste. À toi de les poser.',
    ],
    regle: 'Touche une case, puis une case voisine pour poser un domino. Touche un domino pour l’ôter.',
    cote: 6, trous: [7, 3],
  },
  {
    id: 'damier-ecorne', moule: 'damier', niveau: 4,
    titre: 'Le damier écorné',
    source: 'Max Black, Critical Thinking, 1946 : le damier dont on a scié deux coins opposés',
    recit: [
      'Un damier de huit cases de côté. J’en ai ôté deux coins, en haut à gauche et en bas à droite.',
      'Il reste soixante-deux cases : trente et un dominos devraient les couvrir.',
      'Essaie. Ou dis-moi que c’est impossible.',
    ],
    regle: 'Touche une case, puis une case voisine pour poser un domino. Touche un domino pour l’ôter.',
    cote: 8, trous: [0, 63],
    impossible: true,
    explication: [
      'Deux coins opposés ont la même couleur : il reste trente-deux cases d’une couleur et trente de l’autre.',
      'Un domino couvre toujours une case claire et une case sombre.',
      'Trente et un dominos en couvriraient trente et une de chaque : c’est impossible.',
    ],
  },
]
