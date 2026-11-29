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
//
// Le moule tire aussi des damiers troués. Un damier entier se couvre de trop de
// façons pour qu'on y cherche quoi que ce soit — 36 pour quatre cases de côté,
// près de treize millions pour huit — : le Sphinx y creuse des trous jusqu'à ce
// qu'il n'en reste qu'une, ou deux sur les petits. Une fois sur cinq, à partir
// du niveau 2, il en déplace un sur une case de l'autre couleur : le damier a
// la même mine, et ne se couvre plus.
import { alea, melanger, parmi, pluriel, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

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

/**
 * Combien de pavages, sans les chercher un à un : on balaie le damier case
 * après case en retenant, sur les `cote` cases qui suivent, lesquelles un
 * domino déjà posé recouvre — 256 façons au plus pour huit de côté. Le retour
 * arrière de `paver` compterait treize millions de pavages un par un sur le
 * damier entier ; le tirage, lui, en redemande le compte des centaines de fois.
 */
const TAMPONS = [new Float64Array(256), new Float64Array(256)] as const
function pavages(n: number, trou: ArrayLike<boolean | number>): number {
  const taille = 1 << n
  let dp = TAMPONS[0].fill(0, 0, taille)
  let suite = TAMPONS[1]
  dp[0] = 1
  for (let i = 0; i < n * n; i++) {
    suite.fill(0, 0, taille)
    const droite = i % n < n - 1 && !trou[i + 1]
    const dessous = i + n < n * n && !trou[i + n]
    for (let m = 0; m < taille; m++) {
      const v = dp[m]!
      if (!v) continue
      // Un trou, ou une case qu'un domino d'avant couvre déjà : on passe.
      if (trou[i] || m & 1) { suite[m >> 1]! += v; continue }
      if (droite && !(m & 2)) suite[(m >> 1) | 1]! += v
      if (dessous) suite[(m >> 1) | (1 << (n - 1))]! += v
    }
    ;[dp, suite] = [suite, dp]
  }
  return dp[0]!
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
  tirer(graine, niveau) {
    const hasard = alea(graine * 7919 + niveau * 104729)
    const { cotes, pavages: cible } = GABARITS_DU_DAMIER[niveau]
    const n = parmi(hasard, cotes)
    const impossible = niveau >= 2 && hasard() < PART_DES_IMPOSSIBLES_DU_DAMIER
    let creuse: number[] | null = null
    while (!creuse) creuse = creuser(n, cible, hasard)
    // Le damier impossible est d'abord un damier qui se couvre : il en garde la mine, le nombre de trous et leur air.
    const trous = (impossible ? deplacerUnTrou(n, creuse, hasard) : creuse).sort((a, b) => a - b)
    const reste = n * n - trous.length
    const claires = [...Array(n * n).keys()].filter(i => !trous.includes(i) && !sombre(n, i)).length
    return {
      id: `damier-${n}-${trous.join('.')}`, moule: 'damier', niveau, tiree: true,
      titre: `${majuscule(enLettres(trous.length))} ${trous.length > 1 ? 'trous' : 'trou'} dans le damier`,
      source: 'Tirée par le programme, sur le modèle du damier amputé de Max Black, Critical Thinking, 1946, et du théorème de Ralph Gomory, 1973',
      // Le même récit pour le damier qui se couvre et pour celui qui ne se couvre pas : il ne dit rien de plus de l'un que de l'autre.
      recit: [
        `J’ai creusé ${enLettres(trous.length)} ${trous.length > 1 ? 'trous' : 'trou'} dans un damier de ${enLettres(n)} cases de côté.`,
        `Il reste ${enLettres(reste)} cases : ${enLettres(reste / 2)} dominos devraient les couvrir, chacun sur deux cases voisines.`,
        'Pose-les. Ou dis-moi que c’est impossible.',
      ],
      regle: 'Touche une case, puis une case voisine pour poser un domino. Touche un domino pour l’ôter.',
      cote: n, trous,
      ...(impossible
        ? {
            impossible: true,
            explication: [
              `Compte les couleurs : il reste ${enLettres(claires)} cases claires et ${enLettres(reste - claires)} sombres.`,
              'Un domino couvre toujours une case claire et une case sombre, côte à côte.',
              `${majuscule(enLettres(reste / 2))} dominos en couvriraient ${enLettres(reste / 2)} de chaque couleur : c’est impossible.`,
            ],
          }
        : {}),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Le tirage                                                           */
/* ------------------------------------------------------------------ */

/**
 * Le barème du tirage, un choix de produit mesuré par le programme : un damier
 * qui grandit, de quatre cases de côté au niveau 1 à huit au niveau 5, et combien
 * de pavages il lui reste au plus une fois creusé — deux aux deux premiers
 * niveaux, un seul ensuite.
 */
export const GABARITS_DU_DAMIER: Readonly<Record<Niveau, { cotes: readonly number[]; pavages: number }>> = {
  1: { cotes: [4], pavages: 2 },
  2: { cotes: [5, 6], pavages: 2 },
  3: { cotes: [6], pavages: 1 },
  4: { cotes: [7], pavages: 1 },
  5: { cotes: [8], pavages: 1 },
}
/** Un damier tiré sur cinq ne se couvre pas, à partir du niveau 2 : assez pour qu'on y pense, trop peu pour qu'on le parie. */
export const PART_DES_IMPOSSIBLES_DU_DAMIER = 1 / 5

/**
 * Creuse le damier jusqu'à ce qu'il lui reste `cible` pavages au plus, jamais
 * aucun. Chaque fois, deux cases de couleurs différentes — le compte des
 * couleurs reste juste, et c'est l'agencement des trous qui fait l'énigme —, les
 * meilleures de huit paires tirées au hasard. Puis on rebouche ce qui peut
 * l'être : moins il y a de trous, moins le damier en dit. Sur un damier de côté
 * impair, une case claire de plus — les claires y sont une de trop. Rend null
 * quand le hasard s'enlise, et l'on recommence.
 */
function creuser(n: number, cible: number, hasard: () => number): number[] | null {
  const trou = new Uint8Array(n * n)
  const libres = (sombres: boolean) => [...Array(n * n).keys()].filter(i => !trou[i] && sombre(n, i) === sombres)
  const creuses = (sombres: boolean) => [...Array(n * n).keys()].filter(i => trou[i] && sombre(n, i) === sombres)
  if (n % 2) trou[parmi(hasard, libres(false))] = 1
  let compte = pavages(n, trou)
  for (let pas = 0; compte > cible; pas++) {
    if (pas > 40) return null
    let mieux: { a: number; b: number; x: number } | null = null
    for (let k = 0; k < 8; k++) {
      const a = parmi(hasard, libres(false))
      const b = parmi(hasard, libres(true))
      trou[a] = trou[b] = 1
      const x = pavages(n, trou)
      trou[a] = trou[b] = 0
      if (x >= 1 && (!mieux || x < mieux.x)) mieux = { a, b, x }
    }
    if (!mieux) continue
    trou[mieux.a] = trou[mieux.b] = 1
    compte = mieux.x
  }
  for (const a of melanger(hasard, creuses(false))) {
    for (const b of melanger(hasard, creuses(true))) {
      if (!trou[a] || !trou[b]) continue
      trou[a] = trou[b] = 0
      const x = pavages(n, trou)
      if (x < 1 || x > cible) trou[a] = trou[b] = 1
    }
  }
  return [...Array(n * n).keys()].filter(i => trou[i])
}

/** Un trou rebouché, un autre creusé sur une case de l'autre couleur : autant de trous qu'avant, et deux cases d'écart entre les couleurs. */
function deplacerUnTrou(n: number, trous: readonly number[], hasard: () => number): number[] {
  const rebouche = parmi(hasard, trous)
  const ailleurs = parmi(hasard, [...Array(n * n).keys()].filter(i => !trous.includes(i) && sombre(n, i) !== sombre(n, rebouche)))
  return [...trous.filter(i => i !== rebouche), ailleurs]
}

const UNITES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize']
const DIZAINES = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante']
/** Un nombre en lettres, jusqu'à soixante-neuf : un damier de huit cases de côté n'en compte pas plus. */
function enLettres(x: number): string {
  if (x <= 16) return UNITES[x]!
  if (x < 20) return `dix-${UNITES[x - 10]}`
  const d = Math.floor(x / 10)
  const u = x % 10
  return u === 0 ? DIZAINES[d]! : u === 1 ? `${DIZAINES[d]} et un` : `${DIZAINES[d]}-${UNITES[u]}`
}
const majuscule = (s: string): string => s[0]!.toUpperCase() + s.slice(1)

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
