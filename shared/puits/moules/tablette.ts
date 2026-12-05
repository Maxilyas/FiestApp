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
//
// Le moule en tire aussi sans fin : une tablette de deux à cinq rangées, entière
// ou déjà grignotée en haut à droite par une souris. Entamée, elle perd la preuve
// du paradoxe — qui commence n'y gagne plus forcément — : le tirage ne garde que
// celles où il le peut encore.
import { alea, parmi, riposteDuSphinx, type Fiche, type Moule, type Niveau } from '../socle'

export interface FicheDeTablette extends Fiche {
  moule: 'tablette'
  rangs: number
  colonnes: number
  /**
   * La hauteur de chaque colonne au départ, de gauche à droite, quand une souris est déjà passée : ce qu'elle a mangé en
   * haut à droite, le plateau le dessine comme une bouchée d'avant. Sans elle, la tablette est entière.
   */
  forme?: readonly number[]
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
/** La tablette posée sur la table : entière, ou telle que la souris l'a laissée. */
const auDepart = (f: FicheDeTablette): number[] => (f.forme ? f.forme.slice() : pleine(f))

/** Les premières bouchées permises, et celles qui gagnent : c'est leur part qui dit si une tablette est fade ou retorse. */
export function premieresBouchees(f: FicheDeTablette): { permises: [number, number][]; gagnantes: [number, number][] } {
  const cols = auDepart(f)
  return { permises: mordables(cols), gagnantes: gagnants(cols) }
}

export const tablette: Moule<FicheDeTablette, EtatDeTablette, CoupDeTablette> = {
  cle: 'tablette',
  nom: 'La tablette empoisonnée',
  socle: 'duel',
  unite: ['partie', 'parties'],
  depart: f => ({ cols: auDepart(f), avant: null, aMoi: true }),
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
  fini: (_f, e) => (mordables(e.cols).length ? null : e.aMoi ? { perdu: 'Perdu : il te reste le carré empoisonné. Bon appétit.' } : { gagne: true }),
  riposte(f, e, hasard) {
    // Les bonnes bouchées sont prises parmi les permises, les mêmes objets : `riposteDuSphinx` les y reconnaît.
    const permises = mordables(e.cols)
    return { mange: riposteDuSphinx(f, hasard, permises.filter(m => !gagne(apres(e.cols, m))), permises) }
  },
  // Qui doit croquer peut-il laisser l'autre devant le seul carré empoisonné ?
  peutGagner: (_f, e) => gagne(e.cols),
  // Le Sphinx souffle une bouchée qui gagne, s'il en reste une : d'une position perdue, il n'a rien à dire.
  indice(_f, e) {
    const bonne = gagnants(e.cols)[0]
    return bonne ? { mange: bonne } : null
  },
  // Le vol de stratégie promet que qui commence gagne une tablette entière ; le calcul le confirme, position par position
  // — et c'est lui seul qui le dit d'une tablette entamée.
  verifier: f => (gagne(auDepart(f)) ? { ok: true, note: 'qui commence peut gagner' } : { ok: false, note: 'qui commence perd toujours' }),
  // Toutes les tablettes du niveau, puis une au hasard de la graine : la liste se dresse une fois par niveau, puis se garde.
  tirer: (graine, niveau) => parmi(alea(graine), tablettesDuNiveau(niveau)),
}

const ORDINAUX = ['', 'première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième']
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

/* ------------------------------------------------------------------ */
/* Les tablettes tirées                                                */
/* ------------------------------------------------------------------ */

/**
 * Ce qu'une tablette tirée demande, niveau par niveau — un choix de produit, mesuré position par position : ses rangées,
 * ses carrés, et la part des premières bouchées qui gagnent, plus d'une sur dix au premier niveau (jamais plus d'une sur
 * deux : un duel où presque tout gagne est fade), une sur vingt-huit ou moins au dernier. À la Chomp, une seule bouchée
 * gagne presque toujours : c'est la taille qui fait tomber la part,
 * et les parts, bornées sans se chevaucher (plus que la première borne, au plus la seconde), donnent à chaque tablette
 * un seul niveau — une partie en route se retrouve à son nom.
 */
export const TABLETTES_DU_NIVEAU: Record<Niveau, { rangs: readonly [number, number]; carres: readonly [number, number]; gagnantes: readonly [number, number] }> = {
  1: { rangs: [2, 3], carres: [5, 12], gagnantes: [1 / 10, 1 / 2] },
  2: { rangs: [2, 3], carres: [11, 20], gagnantes: [1 / 15, 1 / 10] },
  3: { rangs: [3, 4], carres: [16, 24], gagnantes: [1 / 21, 1 / 15] },
  4: { rangs: [3, 5], carres: [21, 32], gagnantes: [1 / 28, 1 / 21] },
  5: { rangs: [4, 5], carres: [28, 40], gagnantes: [0, 1 / 28] },
}

/**
 * Ce que le plateau sait dessiner dans un téléphone de 360 px : il donne aux colonnes ses 328 px (`Tablette.tsx`), et un
 * carré ne descend pas sous 36 px — huit colonnes au plus. En hauteur, 220 px au plus : mesurée en 360 × 640 le
 * 29 novembre 2026, une tablette de 240 px (quatre rangées de 56) faisait défiler la salle de 15 px, une de 208 (cinq
 * rangées de 38) y tenait avec 17 px de reste. Quatre rangées n'y entrent donc qu'à six colonnes, cinq qu'à huit, quand
 * les carrés rétrécissent.
 */
function tientDansLeTelephone(rangs: number, colonnes: number): boolean {
  const cote = Math.min(56, Math.floor((328 - 8 - 2 * (colonnes - 1)) / colonnes))
  return cote >= 36 && rangs * (cote + 2) + 8 <= 220
}

/**
 * Toutes les tablettes d'une boîte, entières ou entamées : les colonnes décroissent de gauche à droite — une souris ne
 * mange qu'en haut à droite, comme une bouchée —, la première garde toutes ses rangées et la dernière son carré du bas,
 * pour que la boîte reste la sienne, et la souris n'emporte pas plus du tiers.
 */
function formes(rangs: number, colonnes: number): number[][] {
  const r: number[][] = []
  const entamee = Math.floor((rangs * colonnes) / 3)
  const suite = (cols: number[], plafond: number, mange: number) => {
    if (mange > entamee) return
    if (cols.length === colonnes) return void r.push(cols)
    for (let h = plafond; h >= 1; h--) suite([...cols, h], h, mange + rangs - h)
  }
  suite([rangs], rangs, 0)
  return r
}

const TABLETTES = new Map<Niveau, FicheDeTablette[]>()
function tablettesDuNiveau(niveau: Niveau): FicheDeTablette[] {
  let tablettes = TABLETTES.get(niveau)
  if (tablettes) return tablettes
  const { rangs: [peu, beaucoup], carres: [moins, plus], gagnantes: [rares, nombreuses] } = TABLETTES_DU_NIVEAU[niveau]
  // Une tablette écrite ne se retire pas : elle a son nom, et le puits la propose déjà telle quelle.
  const ecrites = new Set(TABLETTE.map(f => f.id))
  tablettes = []
  for (let rangs = peu; rangs <= beaucoup; rangs++) {
    // Posée à plat, plus large que haute : c'est la hauteur qui manque le plus au téléphone.
    for (let colonnes = rangs; colonnes <= 8; colonnes++) {
      if (!tientDansLeTelephone(rangs, colonnes)) continue
      for (const cols of formes(rangs, colonnes)) {
        const carres = cols.reduce((n, x) => n + x, 0)
        if (carres < moins || carres > plus) continue
        const f = tiree(rangs, colonnes, cols, niveau)
        if (ecrites.has(f.id) || !gagne(cols)) continue
        const part = gagnants(cols).length / mordables(cols).length
        if (part > rares + 1e-9 && part <= nombreuses + 1e-9) tablettes.push({ ...f, explication: explicationDUneTiree(f, cols) })
      }
    }
  }
  TABLETTES.set(niveau, tablettes)
  return tablettes
}

const MOTS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize']
const enTete = (mot: string) => mot.charAt(0).toUpperCase() + mot.slice(1)

function tiree(rangs: number, colonnes: number, cols: readonly number[], niveau: Niveau): FicheDeTablette {
  const mange = rangs * colonnes - cols.reduce((n, x) => n + x, 0)
  const lesRangees = `${enTete(MOTS[rangs]!)} rangées de ${MOTS[colonnes]}`
  return {
    id: `tablette-${rangs}x${colonnes}${mange ? `-${cols.join('')}` : ''}`, moule: 'tablette', niveau, tiree: true,
    // Un titre court : il tient sur une ligne de l'en-tête, et une ligne de plus faisait défiler la plus haute des tablettes.
    titre: mange ? `${enTete(MOTS[rangs]!)} sur ${MOTS[colonnes]}, entamée` : lesRangees,
    source: 'Tirée par le programme, sur le modèle de David Gale (1974) : le jeu que Martin Gardner a nommé « Chomp »',
    recit: [
      mange
        ? `${lesRangees} carrés, mais une souris est passée avant nous : elle en a grignoté ${mange > 1 ? `${MOTS[mange]} carrés` : 'un carré'}, en haut à droite. Celui d’en bas à gauche, elle l’a laissé : il est empoisonné.`
        : `${lesRangees} carrés. Celui d’en bas à gauche est empoisonné.`,
      'Chacun son tour, on choisit un carré : on le croque, avec tout ce qui est au-dessus de lui et à sa droite.',
      'Qui n’a plus que le carré empoisonné a perdu. Tu commences.',
    ],
    regle: 'Un carré, et tout ce qui est au-dessus et à droite. Le carré empoisonné reste au perdant.',
    rangs, colonnes,
    ...(mange ? { forme: cols } : {}),
  }
}

/**
 * La stratégie en mots, pour la langue au chat : entière, celle des fiches écrites ; entamée à deux rangées, la même
 * recette ; entamée au-delà, plus aucune preuve — juste la bouchée que le calcul a trouvée.
 */
function explicationDUneTiree(f: FicheDeTablette, cols: readonly number[]): readonly string[] {
  if (!f.forme) return explication(f)
  const [c, r] = gagnants(cols)[0]!
  const ou = `le carré de la ${ORDINAUX[r + 1]} rangée en partant du bas, ${ORDINAUX[c + 1]} colonne`
  if (f.rangs === 2)
    return [
      'À deux rangées, la recette tient en une phrase : rends-moi toujours une case de plus en bas qu’en haut, pas davantage.',
      `La souris en a laissé trop en bas : croque d’entrée ${ou}.`,
      'De bouchée en bouchée, il ne me reste que le carré empoisonné.',
    ]
  return [
    'Entamée, la tablette perd la preuve du coin : rien ne promet plus que le premier gagne. Celle-ci, je l’ai comptée : il le peut.',
    'Aucune règle simple ne dit où mordre : il faut chercher, position par position.',
    `Ici, c’est ${ou}. Après lui, cherche encore.`,
  ]
}

/* ------------------------------------------------------------------ */
/* Les tablettes écrites                                               */
/* ------------------------------------------------------------------ */

const fiche =(rangs: number, colonnes: number, niveau: 1 | 3 | 4 | 5, titre: string, phrase: string): FicheDeTablette => ({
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
