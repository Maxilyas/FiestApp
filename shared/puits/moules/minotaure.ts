// Le labyrinthe du Minotaure : sortir par la porte sans qu'il te touche. Il fait
// deux pas quand tu en fais un, mais il ne réfléchit pas : à chaque pas, il se
// rapproche de toi de côté s'il le peut, sinon en haut ou en bas, sinon il ne
// bouge pas. Un mur l'arrête net, et c'est toute l'énigme : on le mène contre un
// mur, et l'on passe.
//
// C'est la mécanique des « labyrinthes logiques » de Robert Abbott (Theseus and
// the Minotaur, dans Mad Mazes, 1990), que Toby Nelson a portée sur ordinateur.
// Ses labyrinthes à lui sont protégés : on n'en reprend aucun, le programme les
// tire tous (`tirer`), et `MINOTAURE` est exporté vide exprès — comme les blocs
// du tombeau.
//
// Une fiche donne `large` et `haut`, `murs` (les murs intérieurs, chacun sur une
// arête : `c * 2` à droite de la case `c`, `c * 2 + 1` sous elle ; le bord du
// labyrinthe est un mur, sauf la porte), `porte` (sa case et le côté par où l'on
// sort), et les deux cases du départ. Le Minotaure ne sort jamais : la porte
// n'est un passage que pour toi.
import { alea, entier, melanger, parmi, type Fiche, type Moule, type Niveau } from '../socle'

/** Un pas : en haut, en bas, à gauche, à droite. L'opposé de chacun est son voisin de rang (`d ^ 1`). */
export type Direction = 'h' | 'b' | 'g' | 'd'
export const DIRECTIONS: readonly Direction[] = ['h', 'b', 'g', 'd']

export interface FicheDuMinotaure extends Fiche {
  moule: 'minotaure'
  /** Les colonnes (sept au plus) et les rangées (six au plus) : la salle et sa croix tiennent ensemble en 360 × 640. */
  large: number
  haut: number
  /** Les murs intérieurs, par arête : `c * 2` à droite de la case `c`, `c * 2 + 1` sous elle. */
  murs: readonly number[]
  /** La porte : sa case, au bord, et le côté où elle s'ouvre. */
  porte: { case: number; cote: Direction }
  /** Ta case au départ, et la sienne. */
  thesee: number
  minotaure: number
}
export interface EtatDuMinotaure {
  /** Ta case ; -1, tu es sorti. */
  t: number
  /** La sienne. */
  m: number
  /** Les cases qu'il a traversées à son dernier tour, d'où il partait compris : le plateau y laisse ses traces. Hors de la signature. */
  trace: readonly number[]
}
/** Un pas, ou rester où l'on est — il bouge quand même. */
export interface CoupDuMinotaure { va: Direction | 'reste' }

/* ------------------------------------------------------------------ */
/* Le plan d'un labyrinthe                                             */
/* ------------------------------------------------------------------ */

interface Plan {
  large: number
  taille: number
  /** La case d'à côté dans chaque direction (`c * 4 + d`) ; -1 pour un mur ou le bord. La porte n'y est pas : c'est un mur pour lui. */
  voisin: Int16Array
}

function dresser(f: Pick<FicheDuMinotaure, 'large' | 'haut' | 'murs'>): Plan {
  const { large, haut } = f
  const taille = large * haut
  const murs = new Set(f.murs)
  const voisin = new Int16Array(taille * 4).fill(-1)
  for (let c = 0; c < taille; c++) {
    const x = c % large
    const y = (c - x) / large
    if (y > 0 && !murs.has((c - large) * 2 + 1)) voisin[c * 4] = c - large
    if (y < haut - 1 && !murs.has(c * 2 + 1)) voisin[c * 4 + 1] = c + large
    if (x > 0 && !murs.has((c - 1) * 2)) voisin[c * 4 + 2] = c - 1
    if (x < large - 1 && !murs.has(c * 2)) voisin[c * 4 + 3] = c + 1
  }
  return { large, taille, voisin }
}

// Le plan d'une fiche se garde avec ses murs : le rejeu, le parcours et le plateau le redemandent à chaque coup.
const PLANS = new WeakMap<readonly number[], Plan>()
function planDe(f: Pick<FicheDuMinotaure, 'large' | 'haut' | 'murs'>): Plan {
  const deja = PLANS.get(f.murs)
  if (deja && deja.large === f.large && deja.taille === f.large * f.haut) return deja
  const p = dresser(f)
  PLANS.set(f.murs, p)
  return p
}

/** Le mur qui sépare une case de sa voisine dans cette direction, ou celui du bord : le plateau les dessine par là. */
export function murEntre(f: Pick<FicheDuMinotaure, 'large' | 'haut' | 'murs'>, c: number, d: Direction): boolean {
  return planDe(f).voisin[c * 4 + DIRECTIONS.indexOf(d)]! < 0
}

/**
 * Un pas du Minotaure : de côté vers toi s'il le peut, sinon en haut ou en bas, sinon rien. Il ne cherche pas de
 * chemin — c'est sa bêtise qu'on exploite —, et un mur suffit à le retenir.
 */
function pasDuMinotaure(p: Plan, m: number, t: number): number {
  const mx = m % p.large
  const tx = t % p.large
  if (tx !== mx) {
    const v = p.voisin[m * 4 + (tx > mx ? 3 : 2)]!
    if (v >= 0) return v
  }
  const my = (m - mx) / p.large
  const ty = (t - tx) / p.large
  if (ty !== my) {
    const v = p.voisin[m * 4 + (ty > my ? 1 : 0)]!
    if (v >= 0) return v
  }
  return m
}

/** Ce qu'un coup fait d'un état : le nouvel état, ou pourquoi on ne peut pas le jouer. */
type Issue = { t: number; m: number; trace: number[] } | { refus: string }
function unTour(f: Pick<FicheDuMinotaure, 'porte'>, p: Plan, t: number, m: number, d: number): Issue {
  let ici = t
  if (d < 4) {
    // La porte : un pas de plus depuis sa case, de son côté, et tu es dehors — il ne bouge plus.
    if (t === f.porte.case && DIRECTIONS[d] === f.porte.cote) return { t: -1, m, trace: [m] }
    const v = p.voisin[t * 4 + d]!
    if (v < 0) return { refus: 'Un mur te barre le passage.' }
    if (v === m) return { refus: 'Le Minotaure est là : tu ne vas pas te jeter dans ses bras.' }
    ici = v
  }
  const trace = [m]
  let lui = m
  for (let pas = 0; pas < 2 && lui !== ici; pas++) {
    const apres = pasDuMinotaure(p, lui, ici)
    if (apres === lui) break
    lui = apres
    trace.push(lui)
  }
  return { t: ici, m: lui, trace }
}

const lireLeCoup = (coup: unknown): number => {
  // Son champ à lui seulement : un `va` hérité d'un prototype n'est pas un pas que le téléphone a envoyé.
  if (typeof coup !== 'object' || coup === null || Array.isArray(coup) || !Object.hasOwn(coup, 'va')) return -1
  const va = (coup as Record<string, unknown>).va
  return va === 'reste' ? 4 : (DIRECTIONS as readonly unknown[]).indexOf(va)
}

/* ------------------------------------------------------------------ */
/* Le moule                                                            */
/* ------------------------------------------------------------------ */

export const minotaure: Moule<FicheDuMinotaure, EtatDuMinotaure, CoupDuMinotaure> = {
  cle: 'minotaure',
  nom: 'Le labyrinthe',
  socle: 'chemin',
  unite: ['pas', 'pas'],
  depart: f => ({ t: f.thesee, m: f.minotaure, trace: [f.minotaure] }),
  // Sa trace ne compte pas : deux tours qui finissent au même endroit mènent au même avenir.
  signature: e => `${e.t},${e.m}`,
  coups(f, e) {
    if (e.t < 0 || e.t === e.m) return []
    const p = planDe(f)
    const permis: CoupDuMinotaure[] = []
    for (let d = 0; d < 5; d++) if (!('refus' in unTour(f, p, e.t, e.m, d))) permis.push({ va: d < 4 ? DIRECTIONS[d]! : 'reste' })
    return permis
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const d = lireLeCoup(coup)
    if (d < 0) return { refus: 'Un pas à la fois : touche une case voisine, une flèche, ou « Attendre ».' }
    if (e.t < 0) return { refus: 'Tu es déjà sorti.' }
    const r = unTour(f, planDe(f), e.t, e.m, d)
    return 'refus' in r ? { refus: r.refus } : { etat: r }
  },
  fini(_f, e) {
    if (e.t < 0) return { gagne: true }
    return e.t === e.m ? { perdu: 'Le Minotaure t’a attrapé. Je te remets à l’entrée.' } : null
  },
  tirer: (graine, niveau) => tirerUnLabyrinthe(graine, niveau),
}

/* ------------------------------------------------------------------ */
/* Les labyrinthes tirés                                               */
/* ------------------------------------------------------------------ */

/**
 * Ce que demande un labyrinthe tiré, niveau par niveau — un choix de produit, mesuré par le tirage lui-même : ses
 * dimensions (sept colonnes au plus, six rangées au plus : à sept, la salle défilait de 15 px en 360 × 640 et la barre des
 * outils passait sous le Sphinx — le rendu du 30 novembre 2026), la part des arêtes intérieures murées, la fourchette de son plus court chemin en pas, et la ruse : les pas
 * de plus que le Minotaure impose au plus court chemin qu'on prendrait s'il n'était pas là. Sans ruse, il n'y a pas
 * d'énigme — on file droit vers la porte.
 */
export const LABYRINTHES_DU_NIVEAU: Readonly<Record<Niveau, {
  large: readonly [number, number]
  haut: readonly [number, number]
  murs: readonly [number, number]
  pas: readonly [number, number]
  ruse: number
}>> = {
  1: { large: [4, 4], haut: [4, 4], murs: [0.25, 0.35], pas: [5, 10], ruse: 2 },
  2: { large: [4, 5], haut: [5, 5], murs: [0.25, 0.35], pas: [8, 14], ruse: 4 },
  3: { large: [5, 6], haut: [5, 6], murs: [0.25, 0.35], pas: [11, 20], ruse: 6 },
  4: { large: [6, 6], haut: [6, 6], murs: [0.25, 0.35], pas: [14, 26], ruse: 8 },
  5: { large: [7, 7], haut: [6, 6], murs: [0.25, 0.35], pas: [18, 34], ruse: 10 },
}

/**
 * Combien de labyrinthes le tirage trace au plus : neuf sur dix passent le juge du premier coup au niveau 5, et un
 * labyrinthe se trace et se juge en moins d'une milliseconde.
 */
const LABYRINTHES_ESSAYES = 40

const TITRES = [
  'Le couloir des cornes', 'La salle du taureau', 'Le détour de Dédale', 'Les murs de Cnossos', 'La galerie aux sabots',
  'L’impasse du fil', 'Le carrefour d’Ariane', 'La chambre des souffles', 'Les dalles du monstre', 'Le pas de trop',
  'La croisée sourde', 'Le labyrinthe sous le sable', 'La ronde du Minotaure', 'Le seuil d’Ariane',
] as const

/** Toutes les arêtes intérieures d'une grille : à droite de chaque case qui n'est pas au bord droit, sous chaque case qui n'est pas en bas. */
function aretes(large: number, haut: number): number[] {
  const a: number[] = []
  for (let c = 0; c < large * haut; c++) {
    if (c % large < large - 1) a.push(c * 2)
    if (Math.floor(c / large) < haut - 1) a.push(c * 2 + 1)
  }
  return a
}

/** Toutes les cases se rejoignent : sinon une part du labyrinthe ne servirait à rien, et le Minotaure y serait muré. */
function dunSeulTenant(p: Plan): boolean {
  const vu = new Uint8Array(p.taille)
  const pile = [0]
  vu[0] = 1
  let n = 1
  while (pile.length) {
    const c = pile.pop()!
    for (let d = 0; d < 4; d++) {
      const v = p.voisin[c * 4 + d]!
      if (v >= 0 && !vu[v]) { vu[v] = 1; n++; pile.push(v) }
    }
  }
  return n === p.taille
}

/** Une case du bord, et le côté de la porte : celui du bord (un coin en a deux). */
function cotesDuBord(large: number, haut: number, c: number): Direction[] {
  const x = c % large
  const y = Math.floor(c / large)
  const cotes: Direction[] = []
  if (y === 0) cotes.push('h')
  if (y === haut - 1) cotes.push('b')
  if (x === 0) cotes.push('g')
  if (x === large - 1) cotes.push('d')
  return cotes
}

interface Retenu { large: number; haut: number; murs: number[]; porte: { case: number; cote: Direction }; t: number; m: number; rang: number }

/**
 * Un labyrinthe se tire **à rebours**, depuis la porte : on dresse tous les tours possibles (ta case, la sienne, ton
 * coup), puis une marche arrière en largeur, partie de chaque état d'où l'on sort d'un pas, donne à chaque départ son
 * plus court chemin exact — sans jamais rejouer une partie. On sait aussi, pour chaque case, combien de pas la séparent
 * de la porte quand personne ne garde le labyrinthe : la différence est la ruse. Le juge garde le départ qui en demande
 * le plus, dans la fourchette du niveau.
 */
function tirerUnLabyrinthe(graine: number, niveau: Niveau): FicheDuMinotaure {
  const hasard = alea(graine)
  const bareme = LABYRINTHES_DU_NIVEAU[niveau] ?? LABYRINTHES_DU_NIVEAU[3]
  let garde: Retenu | null = null
  // À défaut d'un départ qui passe le juge : celui qui demande le plus de ruse, parmi ceux qui se résolvent.
  let repli: Retenu | null = null
  for (let essai = 0; essai < LABYRINTHES_ESSAYES && !garde; essai++) {
    const large = entier(hasard, bareme.large[0], bareme.large[1])
    const haut = entier(hasard, bareme.haut[0], bareme.haut[1])
    const toutes = aretes(large, haut)
    const part = bareme.murs[0] + hasard() * (bareme.murs[1] - bareme.murs[0])
    const murs = melanger(hasard, toutes).slice(0, Math.round(toutes.length * part)).sort((a, b) => a - b)
    const p = dresser({ large, haut, murs })
    if (!dunSeulTenant(p)) continue
    const bord = Array.from({ length: p.taille }, (_, c) => c).filter(c => cotesDuBord(large, haut, c).length)
    const caseDeLaPorte = parmi(hasard, bord)
    const porte = { case: caseDeLaPorte, cote: parmi(hasard, cotesDuBord(large, haut, caseDeLaPorte)) }
    const n = p.taille
    // Le chemin seul, sans Minotaure : de chaque case à la porte, en pas (la sortie comprise).
    const seul = new Int16Array(n).fill(-1)
    seul[porte.case] = 1
    for (let bordure = [porte.case]; bordure.length;) {
      const suivant: number[] = []
      for (const c of bordure) for (let d = 0; d < 4; d++) { const v = p.voisin[c * 4 + d]!; if (v >= 0 && seul[v] < 0) { seul[v] = seul[c]! + 1; suivant.push(v) } }
      bordure = suivant
    }
    // Les tours de chaque état (t, m), à rebours : qui mène à qui. Un état où il te tient n'en a pas.
    const avant: number[][] = Array.from({ length: n * n }, () => [])
    const dist = new Int16Array(n * n).fill(-1)
    let bordure: number[] = []
    for (let t = 0; t < n; t++) {
      for (let m = 0; m < n; m++) {
        if (t === m) continue
        for (let d = 0; d < 5; d++) {
          const r = unTour({ porte }, p, t, m, d)
          if ('refus' in r) continue
          if (r.t < 0) {
            if (dist[t * n + m] < 0) { dist[t * n + m] = 1; bordure.push(t * n + m) }
          } else if (r.t !== r.m) avant[r.t * n + r.m]!.push(t * n + m)
        }
      }
    }
    for (let k = 2; bordure.length && k <= bareme.pas[1]; k++) {
      const suivant: number[] = []
      for (const s of bordure) for (const a of avant[s]!) if (dist[a] < 0) { dist[a] = k; suivant.push(a) }
      bordure = suivant
    }
    // Le juge : un départ où vous n'êtes pas voisins (il te prendrait au premier tour, et l'on n'y verrait rien), dans la
    // fourchette du niveau, et qui demande sa ruse. Entre deux, la ruse d'abord, puis la longueur.
    for (const s of melanger(hasard, Array.from({ length: n * n }, (_, i) => i))) {
      const pas = dist[s]!
      if (pas < 2) continue
      const t = Math.floor(s / n)
      const m = s % n
      if (Math.abs((t % large) - (m % large)) + Math.abs(Math.floor(t / large) - Math.floor(m / large)) < 2) continue
      const ruse = pas - seul[t]!
      const rang = ruse * 100 + pas
      const retenu: Retenu = { large, haut, murs, porte, t, m, rang }
      if (pas >= bareme.pas[0] && ruse >= bareme.ruse) { if (!garde || rang > garde.rang) garde = retenu }
      else if (ruse > 0 && (!repli || rang > repli.rang)) repli = retenu
    }
  }
  return ficheTiree(graine, niveau, hasard, garde ?? repli ?? labyrintheDeSecours())
}

/** Si aucun tirage n'avait rien donné — il n'en est jamais là, mais une énigme doit toujours sortir : un labyrinthe sûr. */
function labyrintheDeSecours(): Retenu {
  // Quatre sur quatre, six murs : le premier tirage du niveau 1, gardé tel quel — six pas, dont deux de ruse.
  return { large: 4, haut: 4, murs: [2, 4, 16, 19, 21, 24], porte: { case: 3, cote: 'd' }, t: 5, m: 12, rang: 0 }
}

function ficheTiree(graine: number, niveau: Niveau, hasard: () => number, r: Retenu): FicheDuMinotaure {
  return {
    id: `minotaure-${graine}-${niveau}`,
    moule: 'minotaure',
    niveau,
    tiree: true,
    titre: parmi(hasard, TITRES),
    source: 'Inventée par le programme, sur le modèle des labyrinthes logiques de Robert Abbott (Mad Mazes, 1990)',
    recit: [
      'Sous le sable, un labyrinthe, et son Minotaure qui t’attend.',
      'Il fait deux pas quand tu en fais un. Mais il ne réfléchit pas : il vient vers toi de côté d’abord, puis en haut ou en bas — et un mur l’arrête net.',
      'Sors par la porte d’or sans qu’il te touche.',
    ],
    regle: 'Un pas, ou attendre : il en fait deux vers toi, de côté d’abord. Un mur l’arrête.',
    large: r.large,
    haut: r.haut,
    murs: r.murs,
    porte: r.porte,
    thesee: r.t,
    minotaure: r.m,
  }
}

/* ------------------------------------------------------------------ */

/**
 * Les trois labyrinthes du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`).
 */
export const MINOTAURE: readonly FicheDuMinotaure[] = [
  {
    id: 'minotaure-entree', moule: 'minotaure', niveau: 1,
    titre: 'L’entrée du dédale',
    source: 'Gardée au Livre, sur le modèle des labyrinthes logiques de Robert Abbott (Mad Mazes, 1990)',
    recit: [
      'Sous le sable, un labyrinthe, et son Minotaure qui t’attend.',
      'Il fait deux pas quand tu en fais un. Mais il ne réfléchit pas : il vient vers toi de côté d’abord, puis en haut ou en bas — et un mur l’arrête net.',
      'Sors par la porte d’or sans qu’il te touche.',
    ],
    regle: 'Un pas, ou attendre : il en fait deux vers toi, de côté d’abord. Un mur l’arrête.',
    large: 4, haut: 4, murs: [2, 7, 9, 12, 13, 17, 26], porte: { case: 3, cote: 'd' }, thesee: 1, minotaure: 13,
  },
  {
    id: 'minotaure-coeur', moule: 'minotaure', niveau: 2,
    titre: 'Le cœur du dédale',
    source: 'Gardée au Livre, sur le modèle des labyrinthes logiques de Robert Abbott (Mad Mazes, 1990)',
    recit: [
      'Sous le sable, un labyrinthe, et son Minotaure qui t’attend.',
      'Il fait deux pas quand tu en fais un. Mais il ne réfléchit pas : il vient vers toi de côté d’abord, puis en haut ou en bas — et un mur l’arrête net.',
      'Sors par la porte d’or sans qu’il te touche.',
    ],
    regle: 'Un pas, ou attendre : il en fait deux vers toi, de côté d’abord. Un mur l’arrête.',
    large: 4, haut: 5, murs: [4, 5, 12, 18, 21, 24, 26, 29, 31, 32], porte: { case: 16, cote: 'b' }, thesee: 17, minotaure: 1,
  },
  {
    id: 'minotaure-fond', moule: 'minotaure', niveau: 3,
    titre: 'Le fond du dédale',
    source: 'Gardée au Livre, sur le modèle des labyrinthes logiques de Robert Abbott (Mad Mazes, 1990)',
    recit: [
      'Sous le sable, un labyrinthe, et son Minotaure qui t’attend.',
      'Il fait deux pas quand tu en fais un. Mais il ne réfléchit pas : il vient vers toi de côté d’abord, puis en haut ou en bas — et un mur l’arrête net.',
      'Sors par la porte d’or sans qu’il te touche.',
    ],
    regle: 'Un pas, ou attendre : il en fait deux vers toi, de côté d’abord. Un mur l’arrête.',
    large: 6, haut: 6, murs: [0, 9, 12, 14, 15, 17, 18, 19, 21, 35, 41, 43, 44, 50, 52, 57, 60], porte: { case: 11, cote: 'd' }, thesee: 25, minotaure: 30,
  },
]
