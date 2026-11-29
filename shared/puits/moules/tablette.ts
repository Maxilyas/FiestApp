// La tablette empoisonnée : un duel. Une tablette de chocolat, dont le carré
// d'en bas à gauche est empoisonné ; on croque un carré, et tout ce qui est
// au-dessus de lui et à sa droite part avec. Fred Schuh le joue en 1952 avec des
// diviseurs, David Gale lui donne sa tablette en 1974, et Martin Gardner son
// nom : « Chomp ». Qui n'a plus que le carré empoisonné a perdu.
//
// Son paradoxe : on sait prouver que celui qui commence gagne, sans que personne
// sache dire quel coup. Le Sphinx, lui, a compté — chaque position une fois.
//
// La règle ne connaît que de vrais coups : viser un carré avant de croquer est
// un choix d'écran. `{ mange }` fait avancer celui à qui c'est le tour, que
// l'état dit (`aMoi`) : le joueur d'abord, puis la riposte du Sphinx.
import { parmi, type Fiche, type Moule } from '../socle'

export interface FicheDeTablette extends Fiche {
  moule: 'tablette'
  rangs: number
  colonnes: number
}
export interface EtatDeTablette {
  /** La hauteur qui reste à chaque colonne, de gauche à droite : croquer ne fait que raboter vers la droite. */
  cols: number[]
  /** La tablette d'avant la dernière bouchée du Sphinx, pour voir ce qu'il vient de croquer ; null si c'est le joueur qui vient de jouer. */
  avant: number[] | null
  /** C'est au joueur de croquer (sinon au Sphinx). */
  aMoi: boolean
}
/** Un carré : sa colonne puis son rang, le rang 0 étant celui d'en bas. */
export interface CoupDeTablette { mange: [number, number] }

const apres = (cols: readonly number[], [c, r]: readonly [number, number]): number[] => cols.map((x, i) => (i >= c ? Math.min(x, r) : x))
const mordables = (cols: readonly number[]): [number, number][] =>
  cols.flatMap((x, c) => Array.from({ length: x }, (_, r): [number, number] => [c, r])).filter(([c, r]) => c || r)

// Qui doit jouer devant le seul carré empoisonné a perdu ; toutes les autres positions s'en déduisent, une fois chacune.
const ISSUES = new Map<string, boolean>()
function gagne(cols: readonly number[]): boolean {
  const cle = cols.join(',')
  let v = ISSUES.get(cle)
  if (v === undefined) {
    v = mordables(cols).some(m => !gagne(apres(cols, m)))
    ISSUES.set(cle, v)
  }
  return v
}
const gagnants = (cols: readonly number[]) => mordables(cols).filter(m => !gagne(apres(cols, m)))
const pleine = (f: FicheDeTablette): number[] => new Array<number>(f.colonnes).fill(f.rangs)

export const tablette: Moule<FicheDeTablette, EtatDeTablette, CoupDeTablette> = {
  cle: 'tablette',
  nom: 'La tablette empoisonnée',
  socle: 'duel',
  unite: ['partie', 'parties'],
  depart: f => ({ cols: pleine(f), avant: null, aMoi: true }),
  coups: (_f, e) => mordables(e.cols).map(m => ({ mange: m })),
  jouer(_f, e, coup) {
    // Le coup vient d'un téléphone : n'importe quoi peut arriver à la place d'un carré.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche un carré, puis croque-le.' }
    const m = coup.mange
    if (!Array.isArray(m) || m.length !== 2 || !Number.isInteger(m[0]) || !Number.isInteger(m[1]) || m[0] < 0 || m[1] < 0) return { refus: 'Touche un carré, puis croque-le.' }
    if (!(e.cols[m[0]]! > m[1])) return { refus: 'Ce carré est déjà mangé.' }
    // Le carré empoisonné ne se croque pas par mégarde : la partie s'arrête quand il reste seul.
    if (!m[0] && !m[1]) return { refus: 'Celui-là est empoisonné : qui n’a plus que lui a perdu.' }
    return { etat: { cols: apres(e.cols, m), avant: e.aMoi ? null : e.cols, aMoi: !e.aMoi } }
  },
  fini: (_f, e) => (mordables(e.cols).length ? null : e.aMoi ? { perdu: 'Il ne te reste que le carré empoisonné. Bon appétit.' } : { gagne: true }),
  riposte(_f, e, hasard) {
    const bons = gagnants(e.cols)
    return { mange: parmi(hasard, bons.length ? bons : mordables(e.cols)) }
  },
  // Le vol de stratégie promet que qui commence gagne ; le calcul le confirme, position par position.
  verifier: f => (gagne(pleine(f)) ? { ok: true, note: 'qui commence peut gagner' } : { ok: false, note: 'qui commence perd toujours' }),
}

const ORDINAUX = ['', 'première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième']
// À deux rangées, la recette tient en une phrase ; au-delà, on sait qu'un coup gagne sans savoir le dire — la fiche donne alors celui que le calcul trouve.
function explication(f: { rangs: number; colonnes: number }): string[] {
  if (f.rangs === 2)
    return [
      'Croque d’abord le carré du coin, en haut à droite : il reste une case de plus en bas qu’en haut.',
      'Ensuite, après chacune de mes bouchées, rends-moi cette forme : en bas, une case de plus qu’en haut, pas davantage.',
      'De bouchée en bouchée, il ne me reste que le carré empoisonné.',
    ]
  const [c, r] = gagnants(new Array<number>(f.colonnes).fill(f.rangs))[0]!
  return [
    'On sait qu’un premier coup gagne : si croquer le coin d’en haut à droite perdait, ma bonne réponse, tu aurais pu la jouer avant moi.',
    'Mais aucune règle simple ne dit lequel : passé deux rangées, il faut chercher.',
    `Ici, c’est le carré de la ${ORDINAUX[r + 1]} rangée en partant du bas, ${ORDINAUX[c + 1]} colonne. Après lui, cherche encore.`,
  ]
}
const fiche = (rangs: number, colonnes: number, niveau: 1 | 3 | 4 | 5, titre: string, phrase: string): FicheDeTablette => ({
  id: `tablette-${rangs}x${colonnes}`, moule: 'tablette', niveau, titre, rangs, colonnes,
  source: 'Fred Schuh, 1952, et David Gale, 1974 : le jeu que Martin Gardner a nommé « Chomp »',
  recit: [phrase, 'Chacun son tour, on choisit un carré : on le croque, avec tout ce qui est au-dessus de lui et à sa droite.', 'Qui n’a plus que le carré empoisonné a perdu. Tu commences.'],
  regle: 'Un carré, et tout ce qui est au-dessus et à droite. Le carré empoisonné reste au perdant.',
  explication: explication({ rangs, colonnes }),
})

export const TABLETTE: readonly FicheDeTablette[] = [
  fiche(2, 4, 1, 'La petite tablette', 'Une tablette de deux rangées. Le carré d’en bas à gauche est empoisonné.'),
  fiche(3, 4, 3, 'La tablette empoisonnée', 'Trois rangées de quatre carrés. Celui d’en bas à gauche est empoisonné.'),
  fiche(4, 5, 4, 'La grande tablette', 'Vingt carrés de chocolat, dont un empoisonné : celui d’en bas à gauche.'),
  fiche(4, 7, 5, 'La tablette du pharaon', 'Quatre rangées de sept carrés. Celui d’en bas à gauche est empoisonné, et je ne te dirai pas où mordre.'),
]
