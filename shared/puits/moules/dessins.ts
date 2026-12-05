// Les dessins cachés : une grille, et pour chaque ligne et chaque colonne la
// suite des blocs de cases noires qu'elle porte, dans l'ordre — « 3 1 » : trois
// noires, au moins une blanche, puis une noire. On noircit jusqu'à ce que
// toutes disent juste, et le dessin paraît. Le genre des grilles à colorier par
// les nombres naît au Japon à la fin des années 1980 ; il a depuis cent noms,
// et aucun n'est repris ici, ni aucune de ses grilles.
//
// Le Sphinx les tire (`tirer`) d'une petite bibliothèque de dessins à lui — un
// scarabée, une croix ansée, une barque… —, retournés, décalés, semés
// d'étoiles ; trois autres, dessinés à la main hors de cette bibliothèque, sont
// au Livre (`DESSINS`, le 5 décembre 2026). Une grille n'entre que si elle se résout
// par la seule logique, une ligne à la fois (`resoudre`) : c'est la preuve
// qu'elle n'a qu'une solution, et qu'on n'y devine jamais. Une pose à livre
// ouvert : la fiche porte son dessin, le téléphone la résout aussi.
//
// La règle ne voit que des cases noircies ou blanchies. Les croix (« ici,
// c'est blanc, j'en suis sûr ») ne sont pas des coups : elles vivent dans le
// plateau, comme les puces de la grille — la partie se rejoue sans elles.
import { alea, entier, parmi, pluriel, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

export interface FicheDeDessins extends Fiche {
  moule: 'dessins'
  /** Le côté de la grille. */
  taille: number
  /** Les blocs de chaque ligne, de haut en bas, chacun lu de gauche à droite ; une ligne blanche n'en a aucun. */
  lignes: readonly (readonly number[])[]
  /** Les blocs de chaque colonne, de gauche à droite, chacun lu de haut en bas. */
  colonnes: readonly (readonly number[])[]
  /** Le dessin caché, ligne après ligne (`#` noire, `.` blanche) : `verifier` le retrouve des seuls nombres. */
  dessin: readonly string[]
  /** Ce qu'il montre, dit une fois paru (« un scarabée ») : le titre le tait, c'est la récompense. */
  montre: string
}
/** Les cases noircies, rangées, comptées ligne après ligne. */
export interface EtatDeDessins { noires: readonly number[] }
/** Toucher une case : blanche, elle noircit ; noire, elle blanchit. */
export type CoupDeDessins = { case: number }

/* ------------------------------------------------------------------ */
/* Les blocs d'une ligne                                               */
/* ------------------------------------------------------------------ */

/** Les blocs d'une rangée, dans l'ordre : « ##.#.. » donne [2, 1] ; une rangée blanche n'en a aucun. */
export function blocsDe(noire: (k: number) => boolean, n: number): number[] {
  const blocs: number[] = []
  let long = 0
  for (let k = 0; k < n; k++) {
    if (noire(k)) long++
    else if (long) {
      blocs.push(long)
      long = 0
    }
  }
  if (long) blocs.push(long)
  return blocs
}
const memes = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((x, k) => x === b[k])

/** Les blocs de chaque ligne et de chaque colonne d'un dessin : ce que la fiche donne à lire. */
export function nombresDe(dessin: readonly string[]): { lignes: number[][]; colonnes: number[][] } {
  const n = dessin.length
  return {
    lignes: dessin.map(l => blocsDe(k => l[k] === '#', n)),
    colonnes: [...Array(n).keys()].map(c => blocsDe(k => dessin[k]![c] === '#', n)),
  }
}

/** Les lignes et les colonnes qui disent juste : leurs blocs sont ceux que la fiche demande. Le plateau en éteint les nombres. */
export function justes(f: FicheDeDessins, e: EtatDeDessins): { lignes: boolean[]; colonnes: boolean[] } {
  const n = f.taille
  const noir = new Uint8Array(n * n)
  for (const i of e.noires) noir[i] = 1
  return {
    lignes: f.lignes.map((blocs, r) => memes(blocsDe(k => noir[r * n + k] === 1, n), blocs)),
    colonnes: f.colonnes.map((blocs, c) => memes(blocsDe(k => noir[k * n + c] === 1, n), blocs)),
  }
}

/* ------------------------------------------------------------------ */
/* Résoudre, une ligne à la fois                                       */
/* ------------------------------------------------------------------ */

/**
 * Toutes les façons de remplir une ligne de `n` cases, rangées par leurs blocs :
 * 256 pour huit cases, calculées une fois. Une ligne se résout alors en les
 * passant au crible de ce qu'on en sait — sans retour arrière, sans rien
 * deviner : c'est exactement ce qu'un joueur fait, une ligne sous les yeux.
 */
const FACONS = new Map<number, Map<string, number[]>>()
function faconsDe(n: number, blocs: readonly number[]): readonly number[] {
  let parBlocs = FACONS.get(n)
  if (!parBlocs) {
    parBlocs = new Map()
    for (let m = 0; m < 1 << n; m++) {
      const cle = blocsDe(k => ((m >> k) & 1) === 1, n).join(' ')
      const liste = parBlocs.get(cle)
      if (liste) liste.push(m)
      else parBlocs.set(cle, [m])
    }
    FACONS.set(n, parBlocs)
  }
  return parBlocs.get(blocs.join(' ')) ?? []
}

/** Ce qu'une ligne seule dit de ses cases : noires dans toutes les façons qui lui restent, blanches dans aucune. Null si plus rien ne lui va. */
function deduire(n: number, blocs: readonly number[], noir: number, blanc: number): { noir: number; blanc: number } | null {
  const plein = (1 << n) - 1
  let toujours = plein
  let parfois = 0
  let une = false
  for (const m of faconsDe(n, blocs)) {
    if ((m & noir) !== noir || (m & blanc) !== 0) continue
    toujours &= m
    parfois |= m
    une = true
  }
  return une ? { noir: toujours, blanc: ~parfois & plein } : null
}

/** Une case : inconnue (0), noire (1), blanche (2). */
const INCONNUE = 0
const NOIRE = 1
const BLANCHE = 2

export interface Resolution {
  /** Chaque case, ligne après ligne : 1 noire, 2 blanche, 0 là où la logique s'est arrêtée. */
  cases: Uint8Array
  /** La passe où chaque case s'est sue (0 : on la savait avant de commencer). */
  passes: Uint8Array
  /** Combien de passes il a fallu : chacune relit toutes les lignes et toutes les colonnes. */
  profondeur: number
  /** Les cases sues au bout de la première passe. */
  premiere: number
  resolue: boolean
  /** Des nombres qui se contredisent : aucune grille ne les porte. */
  contradiction: boolean
}

/**
 * Le solveur de lignes. Chaque passe relit toutes les lignes et toutes les
 * colonnes, chacune seule, avec ce que les passes d'avant ont établi — pas ce
 * que sa voisine vient d'apprendre dans la même passe : le compte des passes ne
 * dépend ainsi d'aucun ordre de lecture, et dit combien de fois il faut revenir
 * sur la grille entière. On s'arrête quand une passe n'apprend plus rien.
 * `sues` part d'un état connu (les cases déjà noircies, pour un indice).
 */
export function resoudre(n: number, lignes: readonly (readonly number[])[], colonnes: readonly (readonly number[])[], sues?: Uint8Array): Resolution {
  const cases = sues ? Uint8Array.from(sues) : new Uint8Array(n * n)
  const passes = new Uint8Array(n * n)
  let profondeur = 0
  let premiere = 0
  const fin = (contradiction: boolean): Resolution => ({ cases, passes, profondeur, premiere, resolue: !contradiction && cases.every(x => x !== INCONNUE), contradiction })
  for (let passe = 1; passe <= n * n; passe++) {
    const avant = cases.slice()
    let appris = 0
    // Une rangée : la ligne r (pas 1, depuis r·n) ou la colonne c (pas n, depuis c).
    const lire = (depuis: number, pas: number, blocs: readonly number[]): boolean => {
      let noir = 0
      let blanc = 0
      for (let k = 0; k < n; k++) {
        const x = avant[depuis + k * pas]
        if (x === NOIRE) noir |= 1 << k
        else if (x === BLANCHE) blanc |= 1 << k
      }
      const d = deduire(n, blocs, noir, blanc)
      if (!d) return false
      for (let k = 0; k < n; k++) {
        const i = depuis + k * pas
        const sait = (d.noir >> k) & 1 ? NOIRE : (d.blanc >> k) & 1 ? BLANCHE : INCONNUE
        if (sait === INCONNUE) continue
        if (cases[i] === INCONNUE) {
          cases[i] = sait
          passes[i] = passe
          appris++
        } else if (cases[i] !== sait) return false
      }
      return true
    }
    for (let r = 0; r < n; r++) if (!lire(r * n, 1, lignes[r] ?? [])) return fin(true)
    for (let c = 0; c < n; c++) if (!lire(c, n, colonnes[c] ?? [])) return fin(true)
    if (!appris) break
    profondeur = passe
    if (passe === 1) premiere = cases.reduce((s, x) => s + (x === INCONNUE ? 0 : 1), 0)
  }
  return fin(false)
}

/** Une fiche se lit avec méfiance : une taille, des nombres et un dessin qui ont la forme qu'il faut. */
function bienFormee(f: FicheDeDessins): boolean {
  const n = f.taille
  const blocsBons = (l: unknown) => Array.isArray(l) && l.length === n && l.every(b => Array.isArray(b) && b.every(x => Number.isInteger(x) && x > 0 && x <= n))
  return Number.isInteger(n) && n >= 2 && n <= TAILLE_MAX && blocsBons(f.lignes) && blocsBons(f.colonnes) && Array.isArray(f.dessin) && f.dessin.length === n && f.dessin.every(l => typeof l === 'string' && /^[.#]*$/.test(l) && l.length === n)
}
/** Au-delà, une ligne a trop de façons d'être remplie pour un téléphone ; le tirage s'arrête à huit. */
const TAILLE_MAX = 10

/** Les cases noires d'une solution, dans l'ordre où la logique les trouve : la solution rejouée se lit comme un raisonnement. */
const dansLOrdre = (r: Resolution): number[] =>
  [...r.cases.keys()].filter(i => r.cases[i] === NOIRE).sort((a, b) => r.passes[a]! - r.passes[b]! || a - b)

const caseDans = (x: unknown, n: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < n * n

export const dessins: Moule<FicheDeDessins, EtatDeDessins, CoupDeDessins> = {
  cle: 'dessins',
  nom: 'Les dessins cachés',
  socle: 'pose',
  unite: ['case', 'cases'],
  depart: () => ({ noires: [] }),
  // Le compte des noires à trouver se lit déjà dans les nombres : le dire n'apprend rien, et épargne une addition.
  jauge(f, e) {
    const toutes = f.lignes.reduce((s, blocs) => s + blocs.reduce((t, b) => t + b, 0), 0)
    return `${e.noires.length} ${e.noires.length > 1 ? 'cases' : 'case'} sur ${toutes}`
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup, ni que sa case existe.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup) || !('case' in coup)) return { refus: 'Touche une case de la grille.' }
    const i = (coup as { case: unknown }).case
    if (!caseDans(i, f.taille)) return { refus: 'Cette case n’est pas dans la grille.' }
    const noires = e.noires.includes(i) ? e.noires.filter(j => j !== i) : [...e.noires, i].sort((a, b) => a - b)
    return { etat: { noires } }
  },
  // Juste dès que chaque ligne et chaque colonne dit ses nombres : `verifier` a prouvé qu'une seule grille le fait, celle du dessin.
  fini(f, e) {
    const j = justes(f, e)
    return e.noires.length > 0 && j.lignes.every(Boolean) && j.colonnes.every(Boolean) ? { gagne: true } : null
  },
  verifier(f): Verdict<CoupDeDessins> {
    if (!bienFormee(f)) return { ok: false, note: 'une fiche mal formée' }
    const r = resoudre(f.taille, f.lignes, f.colonnes)
    if (r.contradiction) return { ok: false, note: 'des nombres qui se contredisent' }
    if (!r.resolue) return { ok: false, note: 'la logique s’arrête en route : il faudrait deviner' }
    if (f.dessin.some((l, y) => [...l].some((c, x) => (c === '#') !== (r.cases[y * f.taille + x] === NOIRE)))) return { ok: false, note: 'le dessin ne dit pas ses nombres' }
    const solution = dansLOrdre(r)
    return {
      ok: true,
      coups: solution.length,
      solution: solution.map(i => ({ case: i })),
      note: `${pluriel(r.profondeur, 'passe')}, ${Math.round((100 * r.premiere) / (f.taille * f.taille))} % des cases à la première`,
    }
  },
  /**
   * Le pas soufflé : d'abord une case noircie à tort — tant qu'elle reste, tout ce
   * qu'on bâtit dessus est faux —, sinon la case noire que la logique trouve le
   * plus tôt d'où l'on en est, les noires déjà posées tenues pour sues.
   */
  indice(f, e) {
    if (!bienFormee(f)) return null
    const n = f.taille
    const toute = resoudre(n, f.lignes, f.colonnes)
    if (!toute.resolue) return null
    const fausse = e.noires.find(i => toute.cases[i] !== NOIRE)
    if (fausse !== undefined) return { case: fausse }
    const sues = new Uint8Array(n * n)
    for (const i of e.noires) sues[i] = NOIRE
    const ici = resoudre(n, f.lignes, f.colonnes, sues)
    const suivante = dansLOrdre(ici).find(i => sues[i] !== NOIRE)
    return suivante === undefined ? null : { case: suivante }
  },
  tirer(graine, niveau) {
    const hasard = alea(graine * 92821 + niveau * 6151 + 3)
    const bareme = BAREME_DES_DESSINS[niveau]
    const n = bareme.taille
    const pool = MOTIFS_DES_DESSINS.flatMap(motif => motif.dessins.filter(d => tient(d, n)).map(dessin => ({ motif, dessin })))
    let meilleur: { tire: Tire; ecart: number } | null = null
    for (let essai = 0; essai < ESSAIS_DU_TIRAGE && pool.length; essai++) {
      const { motif, dessin } = parmi(hasard, pool)
      const grille = retoucher(varier(dessin, n, hasard), hasard, RETOUCHES_MAX)
      if (!grille) continue
      const tire = { motif, dessin: grille.dessin, resolution: grille.resolution }
      // Un dessin retouché a perdu un peu de sa forme : il ne passe qu'à défaut d'un dessin intact au barème.
      const ecart = ecartAuBareme(bareme, grille.resolution, n) + grille.retouches * PRIX_D_UNE_RETOUCHE
      if (ecart === 0) return ficheTiree(graine, niveau, tire, hasard)
      if (!meilleur || ecart < meilleur.ecart) meilleur = { tire, ecart }
    }
    if (meilleur) return ficheTiree(graine, niveau, meilleur.tire, hasard)
    // Le dernier recours : un dessin au hasard, retouché jusqu'à se résoudre — une case de plus à chaque fois, et la grille
    // pleine se résout toujours : le tirage ne lève jamais.
    const auHasard = [...Array(n)].map(() => [...Array(n)].map(() => (hasard() < 0.55 ? '#' : '.')).join(''))
    return ficheTiree(graine, niveau, { motif: AU_HASARD, ...retoucher(auHasard, hasard, n * n)! }, hasard)
  },
}

/* ------------------------------------------------------------------ */
/* Le tirage                                                           */
/* ------------------------------------------------------------------ */

/**
 * Le barème du tirage, un choix de produit mesuré par le programme : le côté de
 * la grille, et sa difficulté. Le critère retenu est le nombre de passes du
 * solveur de lignes — combien de fois il faut relire la grille entière avant
 * qu'elle soit pleine, la mesure d'une chaîne de déductions —, borné par la part
 * des cases qu'une première lecture suffit à trouver : au-delà, la grille se
 * remplit presque d'un coup, et c'est fade.
 */
export const BAREME_DES_DESSINS: Readonly<Record<Niveau, { taille: number; passes: readonly [number, number]; premiere: number }>> = {
  1: { taille: 5, passes: [2, 3], premiere: 0.8 },
  2: { taille: 6, passes: [3, 4], premiere: 0.7 },
  3: { taille: 7, passes: [4, 6], premiere: 0.6 },
  4: { taille: 8, passes: [4, 6], premiere: 0.6 },
  5: { taille: 8, passes: [6, 16], premiere: 0.5 },
}
/** Combien de dessins le Sphinx essaie avant de garder le plus proche du barème. */
const ESSAIS_DU_TIRAGE = 60
/** Combien de cases il ajoute au plus à un dessin que la logique ne finit pas : au-delà, on ne le reconnaîtrait plus. */
const RETOUCHES_MAX = 3
/** Ce qu'une case retouchée pèse contre le barème : moins qu'une passe de travers, plus que rien. */
const PRIX_D_UNE_RETOUCHE = 0.5

/** Ce qui sépare une grille du barème de son niveau : zéro, elle y est. */
function ecartAuBareme(b: (typeof BAREME_DES_DESSINS)[Niveau], r: Resolution, n: number): number {
  const [min, max] = b.passes
  const passes = r.profondeur < min ? min - r.profondeur : r.profondeur > max ? r.profondeur - max : 0
  const part = r.premiere / (n * n)
  return passes + (part > b.premiere ? 1 + (part - b.premiere) : 0)
}

/** Un dessin entre dans une grille de `n` s'il y tient, et s'il la remplit assez pour n'être pas perdu dans le vide. */
function tient(d: readonly string[], n: number): boolean {
  const h = d.length
  const l = d[0]!.length
  return h <= n && l <= n && Math.max(h, l) >= n - 2
}

/**
 * Un dessin de la bibliothèque, varié : retourné de gauche à droite une fois sur
 * deux, posé n'importe où dans la grille, et parfois semé d'une ou deux étoiles —
 * une case seule, loin du dessin et loin l'une de l'autre, la nuit au-dessus du
 * désert. Jamais retourné de haut en bas : un palmier la tête en bas ne se
 * reconnaît plus.
 */
function varier(dessin: readonly string[], n: number, hasard: () => number): string[] {
  const miroir = hasard() < 0.5
  const lignes = dessin.map(l => (miroir ? [...l].reverse().join('') : l))
  const h = lignes.length
  const l = lignes[0]!.length
  const dy = entier(hasard, 0, n - h)
  const dx = entier(hasard, 0, n - l)
  const g = [...Array(n)].map((_, y) => [...Array(n)].map((_, x) => (lignes[y - dy]?.[x - dx] === '#' ? '#' : '.')))
  // Sur une petite grille, une étoile prendrait la place du dessin : il en faut sept cases de côté, et huit pour deux.
  if (n >= 7 && hasard() < PART_ETOILEE) {
    for (let k = entier(hasard, 1, n >= 8 ? 2 : 1); k > 0; k--) {
      const loin = [...Array(n * n).keys()].filter(i => {
        const y = Math.floor(i / n)
        const x = i % n
        for (let ay = y - 1; ay <= y + 1; ay++) for (let ax = x - 1; ax <= x + 1; ax++) if (g[ay]?.[ax] === '#') return false
        return true
      })
      if (!loin.length) break
      const i = parmi(hasard, loin)
      g[Math.floor(i / n)]![i % n] = '#'
    }
  }
  return g.map(r => r.join(''))
}
/** Une grille sur trois a ses étoiles. */
const PART_ETOILEE = 1 / 3

interface Tire {
  motif: MotifDeDessin
  dessin: string[]
  resolution: Resolution
}

/**
 * Un dessin que la logique ne finit pas a plusieurs solutions : on y ajoute une
 * case noire, là où le solveur s'est arrêté, contre le dessin — il s'épaissit
 * sans se défigurer —, et l'on recommence, `max` fois au plus. Null s'il reste
 * ambigu.
 */
function retoucher(depart: readonly string[], hasard: () => number, max: number): { dessin: string[]; resolution: Resolution; retouches: number } | null {
  const n = depart.length
  const g = depart.map(l => [...l])
  for (let fois = 0; ; fois++) {
    const dessin = g.map(r => r.join(''))
    const { lignes, colonnes } = nombresDe(dessin)
    const r = resoudre(n, lignes, colonnes)
    if (r.resolue && dessin.some(l => l.includes('#'))) return { dessin, resolution: r, retouches: fois }
    if (fois >= max) return null
    const blanches = [...Array(n * n).keys()].filter(i => r.cases[i] === INCONNUE && g[Math.floor(i / n)]![i % n] === '.')
    const contre = blanches.filter(i => {
      const y = Math.floor(i / n)
      const x = i % n
      return g[y - 1]?.[x] === '#' || g[y + 1]?.[x] === '#' || g[y]?.[x - 1] === '#' || g[y]?.[x + 1] === '#'
    })
    const choix = contre.length ? contre : blanches.length ? blanches : [...Array(n * n).keys()].filter(i => g[Math.floor(i / n)]![i % n] === '.')
    if (!choix.length) return null
    const i = parmi(hasard, choix)
    g[Math.floor(i / n)]![i % n] = '#'
  }
}

const ficheTiree = (graine: number, niveau: Niveau, t: Tire, hasard: () => number): FicheDeDessins => {
  const { lignes, colonnes } = nombresDe(t.dessin)
  return {
    id: `dessins-${graine}-${niveau}`, moule: 'dessins', niveau, tiree: true,
    titre: parmi(hasard, t.motif.titres),
    source: 'Inventée par le programme, sur le modèle des grilles à colorier par les nombres',
    recit: [parmi(hasard, OUVERTURES), t.motif.souffle, parmi(hasard, CONSIGNES)],
    regle: 'Les nombres disent les blocs de cases noires de chaque ligne et colonne, dans l’ordre.',
    taille: t.dessin.length, lignes, colonnes, dessin: t.dessin, montre: t.motif.montre,
  }
}

// Le récit tient en trois phrases : celle qui ouvre, celle qui souffle ce que montre le dessin sans le nommer (`souffle`),
// celle qui dit quoi faire — une de plus, et le Sphinx parlait plus longtemps qu'on ne joue une grille de cinq.
const OUVERTURES = [
  'J’ai dessiné quelque chose dans cette grille, puis je l’ai effacé : il ne m’en reste que les nombres.',
  'Le vent a recouvert mon dessin, mais les nombres, au bord, ont tenu.',
  'Un scribe a noirci ces cases bien avant toi, et le sable a tout pris, sauf ses nombres.',
]
const CONSIGNES = [
  'Noircis les bonnes cases, et tu verras ce que cachent ces nombres.',
  'Rien ne s’y devine : tout s’y déduit, une ligne après l’autre.',
  'Chaque nombre est un bloc de cases noires : trouve-les tous, et regarde.',
]

/* ------------------------------------------------------------------ */
/* La bibliothèque                                                     */
/* ------------------------------------------------------------------ */

export interface MotifDeDessin {
  /** Ce qu'il montre, dit une fois paru : « un scarabée ». */
  montre: string
  /** Des titres qui le désignent sans le nommer : la révélation est la récompense. */
  titres: readonly string[]
  /** Ce que le Sphinx en souffle au récit, sans le nommer non plus. */
  souffle: string
  /** Ses dessins, d'une taille à l'autre : chacun tient dans un carré de cinq à huit cases. */
  dessins: readonly (readonly string[])[]
}

const AU_HASARD: MotifDeDessin = {
  montre: 'un dessin du vent',
  titres: ['Ce que le vent a laissé'],
  souffle: 'Celui-là, c’est le vent qui l’a dessiné, et je ne sais pas moi-même ce qu’il montre.',
  dessins: [],
}

/** Les dessins du Sphinx, en pixels : les siens, faits pour ce puits. */
export const MOTIFS_DES_DESSINS: readonly MotifDeDessin[] = [
  {
    montre: 'un scarabée',
    titres: ['Ce qui dort sous le sable', 'Celui qui roule le soleil'],
    souffle: 'Il pousse sa boule devant lui, comme un dieu pousse le soleil au matin.',
    dessins: [
      ['.#.#.', '..#..', '#####', '.###.', '#.#.#'],
      ['.#...#.', '..###..', '#.###.#', '.##.##.', '###.###', '.##.##.', '#..#..#'],
      ['..#..#..', '...##...', '..####..', '#.####.#', '.##..##.', '###..###', '.##..##.', '#.####.#'],
    ],
  },
  {
    montre: 'une croix ansée',
    titres: ['Ce que tiennent les dieux', 'Le signe des vivants'],
    souffle: 'Les dieux la tiennent par sa boucle, et la tendent aux vivants.',
    dessins: [
      ['.###.', '.#.#.', '#####', '..#..', '..#..'],
      ['###', '#.#', '###', '.#.', '.#.'],
      ['.###.', '##.##', '#...#', '.###.', '#####', '..#..', '..#..'],
      ['..###..', '.##.##.', '.#...#.', '.##.##.', '..###..', '#######', '...#...', '...#...'],
    ],
  },
  {
    montre: 'un œil',
    titres: ['Celui qui veille', 'Ce qui voit tout'],
    souffle: 'Il ne se ferme jamais, ni le jour ni la nuit.',
    dessins: [
      ['.###.', '#.#.#', '.###.'],
      ['..##..', '.####.', '##..##', '.####.', '..##..'],
      ['..######', '........', '..#####.', '.##.####', '###..###', '.######.', '....#..#', '...#....'],
    ],
  },
  {
    montre: 'une pyramide',
    titres: ['Le tombeau des rois', 'Ce qui pointe vers le ciel'],
    souffle: 'Des milliers d’hommes l’ont montée pierre après pierre, pour un seul roi.',
    dessins: [
      ['....#', '.....', '..#..', '.###.', '#####'],
      ['##......', '##......', '....#...', '...###..', '..#####.', '.#######'],
    ],
  },
  {
    // Une pyramide seule est faite de lignes pleines, qu'une première lecture remplit : plus grande, c'est un paysage —
    // le soleil, et deux pyramides, l'une plus loin que l'autre.
    montre: 'deux pyramides',
    titres: ['Les tombeaux des rois', 'Ce qui garde le désert'],
    souffle: 'Des milliers d’hommes les ont montées pierre après pierre, chacune pour un seul roi.',
    dessins: [
      ['##.....', '##..#..', '...###.', '..#####', '.#.....', '###....'],
      ['.##.....', '.##..#..', '....###.', '...#####', '..#.....', '.###....', '#####...'],
    ],
  },
  {
    montre: 'un chat',
    titres: ['Le gardien des greniers', 'Celui qui dort au soleil'],
    souffle: 'On l’aimait tant ici qu’on l’embaumait comme un roi.',
    dessins: [
      ['#...#', '##.##', '#.#.#', '#####', '.###.'],
      ['...#.#.', '...###.', '...#.#.', '...###.', '..###..', '.####..', '.#####.', '#.####.'],
      ['....#.#.', '....###.', '....#.#.', '....###.', '...###..', '..####..', '.#####..', '######..'],
    ],
  },
  {
    montre: 'une barque',
    titres: ['Ce qui passe le fleuve', 'Le voyage de la nuit'],
    souffle: 'Chaque soir, le soleil y monte pour traverser la nuit.',
    dessins: [
      ['..#..', '..##.', '..#..', '#####', '.###.'],
      ['..#....', '..##...', '..###..', '..####.', '..#....', '#.#...#', '.#####.'],
      ['...#....', '...##...', '...###..', '...####.', '...#....', '##.#..##', '.######.', '..####..'],
    ],
  },
  {
    montre: 'un soleil',
    titres: ['Ce qui revient chaque matin', 'Le maître du jour'],
    souffle: 'Il meurt chaque soir à l’ouest, et renaît chaque matin à l’est.',
    dessins: [
      ['#.#.#', '.###.', '#####', '.###.', '#.#.#'],
      ['..#..', '.###.', '#####', '.###.', '..#..'],
      ['...#...', '.#...#.', '..###..', '#######', '..###..', '.#...#.', '...#...'],
      ['...##...', '..####..', '##.##.##', '.######.', '#......#'],
    ],
  },
  {
    montre: 'une clé',
    titres: ['Ce qui ouvre le tombeau', 'Ce qui garde les portes'],
    souffle: 'Sans elle, la porte du tombeau reste close pour l’éternité.',
    // Une clé est mince : plus grande, elle laisse des lignes vides que la première lecture remplit d'un coup.
    dessins: [['###..', '#.###', '###.#']],
  },
  {
    montre: 'un palmier',
    titres: ['L’ombre de l’oasis', 'Ce qui pousse sans pluie'],
    souffle: 'Il boit sous le sable une eau que personne ne voit.',
    dessins: [
      ['##.##', '.###.', '#.#.#', '..#..', '..#..'],
      ['.##.##.', '#..#..#', '..###..', '.#.#.#.', '...#...', '...#...', '..###..'],
      ['.##.###.', '##.#..##', '#..##..#', '..#.#...', '...#....', '...#....', '...#....', '..###...'],
    ],
  },
  {
    montre: 'une lampe',
    titres: ['Ce qui chasse la nuit', 'La lumière du scribe'],
    souffle: 'Un peu d’huile, une mèche, et le scribe écrit jusqu’à l’aube.',
    dessins: [
      ['....#', '...##', '.###.', '#####', '.##..'],
      ['.....#', '....##', '.####.', '######', '#.###.', '..##..'],
      ['.......#', '......##', '..####..', '########', '#.#####.', '..###...', '.#####..'],
    ],
  },
  {
    montre: 'un sablier',
    titres: ['Ce qui compte le temps', 'Le temps qui coule'],
    souffle: 'Retourne-le, et le temps se remet à couler, grain après grain.',
    dessins: [
      ['#####', '.###.', '..#..', '.#.#.', '#####'],
      ['######', '#....#', '.#..#.', '..##..', '..##..', '.####.', '######'],
      ['########', '.#....#.', '..#..#..', '...##...', '...##...', '..#..#..', '.##..##.', '########'],
    ],
  },
  {
    montre: 'une cruche',
    titres: ['Ce qui remonte du puits', 'Ce que porte la porteuse'],
    souffle: 'Elle descend vide au bout de sa corde, et remonte pleine.',
    dessins: [
      ['.###.', '..#..', '.###.', '#####', '.###.'],
      ['..###..', '...#...', '.#####.', '#.###.#', '#######', '.#####.', '..###..', '...#...'],
    ],
  },
  {
    montre: 'un croissant de lune',
    titres: ['La veilleuse du désert', 'Ce qui grandit chaque nuit'],
    souffle: 'Il maigrit, il grossit, et revient toujours au même endroit du ciel.',
    dessins: [
      ['..###.', '.##...', '##....', '##....', '.##...', '..###.'],
      ['..####.', '.##....', '##.....', '##.....', '##.....', '.##....', '..####.'],
    ],
  },
  {
    montre: 'un poisson',
    titres: ['Ce qui nage dans le fleuve', 'L’enfant du Nil'],
    souffle: 'Il vit dans le fleuve qui fait vivre tout le pays.',
    dessins: [
      ['.##.#', '#####', '.##.#'],
      ['...###..', '..#####.', '##.####.', '.#####.#', '...#..##'],
    ],
  },
  {
    montre: 'un cobra',
    titres: ['Ce qui dort dans le panier', 'Celui qui garde les rois'],
    souffle: 'Il se dresse au front des rois, prêt à cracher sur leurs ennemis.',
    dessins: [
      ['.###.', '##.##', '.###.', '..#..', '.##..'],
      ['......##', '.....###', '..##..#.', '.####.#.', '##..###.', '#....#..'],
    ],
  },
  {
    montre: 'une plume',
    titres: ['Ce que pèse le cœur', 'Plus léger qu’un cœur juste'],
    souffle: 'Au jugement, on pose le cœur du mort sur une balance, et elle de l’autre côté.',
    dessins: [
      ['...##', '..###', '.####', '.###.', '####.', '###..', '##...', '#....'],
    ],
  },
  {
    montre: 'un oiseau',
    titres: ['Celui qui plane sur le Nil', 'Ce qui touche le ciel'],
    souffle: 'Il plane si haut qu’il voit tout le fleuve d’un seul regard.',
    dessins: [
      ['#...#', '##.##', '.###.', '.#.#.'],
      ['##....##', '###..###', '.######.', '..####..', '...##...', '..#..#..'],
    ],
  },
  {
    montre: 'un chameau',
    titres: ['Celui qui marche sans boire', 'Le navire du désert'],
    souffle: 'Il traverse le désert sans boire, et porte tout ce qu’on lui donne.',
    dessins: [
      ['.##.#', '#####', '.###.', '.#.#.'],
      ['.......#', '..##..##', '.####.#.', '#######.', '.#####..', '.#..#...', '.#...#..'],
    ],
  },
  {
    montre: 'mon portrait',
    titres: ['Un portrait de famille', 'Celui qui garde le puits'],
    souffle: 'Celui-là, tu le connais mieux que personne : il te regarde descendre depuis le premier palier.',
    dessins: [
      ['##...', '##...', '.####', '#####'],
      ['..#.....', '.###....', '##.#....', '.##.....', '.#######', '########', '##....##'],
    ],
  },
  {
    montre: 'une fleur de lotus',
    titres: ['Ce qui s’ouvre sur le fleuve', 'Ce qui fleurit au matin'],
    souffle: 'Elle se ferme le soir, plonge sous l’eau, et s’ouvre à nouveau au matin.',
    dessins: [['..#..', '#.#.#', '#####', '.###.', '..#..']],
  },
]

/* ------------------------------------------------------------------ */

/**
 * Les trois dessins du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). **Dessinés à la main, hors de
 * la bibliothèque du tirage** : un dessin tiré n'est jamais l'un d'eux, ni l'un d'eux retourné ou décalé — sans quoi une
 * invention, sa solution montrée après la langue au chat, aurait dit celle du Livre. Chacun se résout par la seule
 * logique, une ligne à la fois (`resoudre`, que `puits-enigmes.test.ts` relit), au barème de son niveau : cinq, six et
 * sept cases de côté, deux, trois et quatre passes. Jamais huit de côté : la salle y défile en 360 × 640 (8 px avec une
 * seule rangée de nombres au-dessus, le rendu du 5 décembre 2026). Leur nom de code ne dit pas ce qu'ils montrent :
 * c'est la récompense.
 */
export const DESSINS: readonly FicheDeDessins[] = [
  dessine('dessins-livre-a', 1, 'Ce qui perce le ciel', 'un obélisque', 'On le dresse devant les temples, et sa pointe attrape le premier rayon du matin.', ['..#..', '..#..', '.###.', '.###.', '#####']),
  dessine('dessins-livre-b', 2, 'Ce qui attend le pharaon', 'un trône', 'Un seul homme a le droit de s’y asseoir.', ['#.....', '#.....', '#####.', '#...#.', '#...#.', '#...#.']),
  dessine('dessins-livre-c', 3, 'Le maître du fleuve', 'un crocodile', 'On dirait un tronc qui flotte — jusqu’à ce qu’il ouvre la gueule.', ['.......', '....##.', '#..####', '##.####', '#######', '.#####.', '.#.#.#.']),
]
/** Une fiche écrite, de son dessin : ses nombres s'en lisent (`nombresDe`), rien ne s'en tire. */
function dessine(id: string, niveau: Niveau, titre: string, montre: string, souffle: string, dessin: readonly string[]): FicheDeDessins {
  const { lignes, colonnes } = nombresDe(dessin)
  return {
    id, moule: 'dessins', niveau, titre,
    source: 'Dessinée pour le Livre, sur le modèle des grilles à colorier par les nombres',
    recit: ['J’ai dessiné quelque chose dans cette grille, puis je l’ai effacé : il ne m’en reste que les nombres.', souffle, 'Rien ne s’y devine : tout s’y déduit, une ligne après l’autre.'],
    regle: 'Les nombres disent les blocs de cases noires de chaque ligne et colonne, dans l’ordre.',
    taille: dessin.length, lignes, colonnes, dessin, montre,
  }
}
