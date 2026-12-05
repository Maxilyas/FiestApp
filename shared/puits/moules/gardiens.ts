// Les gardiens du tombeau : traverser une salle gardée, de l'entrée jusqu'à
// l'escalier, sans se faire prendre. Chaque gardien fait sa ronde, toujours la
// même, un pas à chaque tour — on fait le sien, puis tous font le leur. Un
// gardien voit la case vers laquelle il va : y finir son tour, finir sur la
// sienne, ou le croiser, c'est être pris. Il faut attendre le bon moment, se
// glisser dans son dos. C'est la mécanique de Hitman GO (2014) et de Lara Croft
// GO (2015) — on bouge, puis tout le monde bouge — ; les salles et les rondes
// sont à nous, et tirées.
//
// Un chemin : un pas ou « Attendre » est un coup. Tout se rejoue de la seule
// liste des coups : la place de chaque gardien ne dépend que du tour.
import { alea, entier, melanger, parmi, plusCourt, type Fiche, type Moule, type Niveau } from '../socle'

/** Un pas : en haut, en bas, à gauche, à droite. */
export type Direction = 'h' | 'b' | 'g' | 'd'
export const DIRECTIONS: readonly Direction[] = ['h', 'b', 'g', 'd']

export interface GardienDuTombeau {
  /** Les cases de sa ronde, dans l'ordre : au tour t, il est sur `ronde[t % longueur]`, et regarde la suivante. */
  ronde: readonly number[]
}
export interface FicheDesGardiens extends Fiche {
  moule: 'gardiens'
  large: number
  haut: number
  /** Les piliers : des cases où personne ne passe. */
  piliers: readonly number[]
  entree: number
  /** L'escalier : y arriver, c'est sortir. */
  sortie: number
  gardiens: readonly GardienDuTombeau[]
}
export interface EtatDesGardiens {
  ici: number
  /** Les tours joués, jusqu'au cycle des rondes : il dit où est chaque gardien. */
  t: number
  /** D'où l'on venait : croiser un gardien, c'est avoir pris sa case pendant qu'il prenait la sienne. Hors de la signature. */
  avant: number
}
export interface CoupDesGardiens { va: Direction | 'reste' }

/** Où est un gardien au tour t, et la case qu'il regarde : celle de son pas suivant. */
export const placeDuGardien = (g: GardienDuTombeau, t: number): number => g.ronde[t % g.ronde.length]!
export const regardDuGardien = (g: GardienDuTombeau, t: number): number => g.ronde[(t + 1) % g.ronde.length]!

/** La case d'à côté, ou -1 : le bord de la salle, ou un pilier. */
function voisine(f: Pick<FicheDesGardiens, 'large' | 'haut' | 'piliers'>, c: number, d: Direction): number {
  const x = (c % f.large) + (d === 'g' ? -1 : d === 'd' ? 1 : 0)
  const y = Math.floor(c / f.large) + (d === 'h' ? -1 : d === 'b' ? 1 : 0)
  if (x < 0 || x >= f.large || y < 0 || y >= f.haut) return -1
  const v = y * f.large + x
  return f.piliers.includes(v) ? -1 : v
}

/** Pris, à la fin d'un tour : sur un gardien, sous son regard, ou en le croisant. */
function pris(f: FicheDesGardiens, e: EtatDesGardiens): boolean {
  return f.gardiens.some(g => {
    const la = placeDuGardien(g, e.t)
    const avant = g.ronde[(((e.t - 1) % g.ronde.length) + g.ronde.length) % g.ronde.length]!
    return la === e.ici || regardDuGardien(g, e.t) === e.ici || (e.avant !== e.ici && la === e.avant && avant === e.ici)
  })
}

const lireLeCoup = (coup: unknown): Direction | 'reste' | null => {
  // Son champ à lui seulement : un `va` hérité d'un prototype n'est pas un pas que le téléphone a envoyé.
  if (typeof coup !== 'object' || coup === null || Array.isArray(coup) || !Object.hasOwn(coup, 'va')) return null
  const va = (coup as Record<string, unknown>).va
  return va === 'reste' || (DIRECTIONS as readonly unknown[]).includes(va) ? (va as Direction | 'reste') : null
}

/** Le plus petit commun multiple des rondes : au-delà, tout recommence — c'est ce que la signature retient du tour. */
const cycleDe = (f: FicheDesGardiens) => f.gardiens.reduce((m, g) => { const n = g.ronde.length; let a = m; let b = n; while (b) [a, b] = [b, a % b]; return (m * n) / a }, 1)

export const gardiens: Moule<FicheDesGardiens, EtatDesGardiens, CoupDesGardiens> = {
  cle: 'gardiens',
  nom: 'Les gardiens',
  socle: 'chemin',
  unite: ['pas', 'pas'],
  depart: f => ({ ici: f.entree, t: 0, avant: f.entree }),
  // Deux tours au même point du cycle des rondes mènent au même avenir.
  signature: e => `${e.ici},${e.t}`,
  coups(f, e) {
    if (e.ici === f.sortie) return []
    return [...DIRECTIONS, 'reste' as const].filter(va => gardiens.jouer(f, e, { va }).etat).map(va => ({ va }))
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const va = lireLeCoup(coup)
    if (!va) return { refus: 'Un pas à la fois : touche une case voisine, une flèche, ou « Attendre ».' }
    if (e.ici === f.sortie) return { refus: 'Tu es déjà sorti.' }
    const ici = va === 'reste' ? e.ici : voisine(f, e.ici, va)
    if (ici < 0) return { refus: 'Un pilier, ou le mur : on ne passe pas.' }
    // Le tour se compte jusqu'au cycle des rondes : la partie reste rejouable, et l'état ne grandit pas sans fin.
    return { etat: { ici, t: (e.t + 1) % cycleDe(f), avant: e.ici } }
  },
  fini(f, e) {
    // L'escalier d'abord : on s'y glisse avant que la garde ne tourne.
    if (e.ici === f.sortie) return { gagne: true }
    return pris(f, e) ? { perdu: 'Un gardien t’a vu. Je te remets à l’entrée.' } : null
  },
  tirer: (graine, niveau) => tirerUneSalle(graine, niveau),
}

/* ------------------------------------------------------------------ */
/* Les salles tirées                                                   */
/* ------------------------------------------------------------------ */

/**
 * Ce que demande une salle tirée, niveau par niveau — un choix de produit : ses dimensions (six rangées au plus, pour
 * que la salle et sa croix tiennent en 360 × 640), ses gardiens, et la ruse : les pas de plus que les gardiens imposent
 * au chemin qu'on prendrait dans une salle vide — attendre compte —, de `ruse` à trois de plus. Sans ruse, il n'y a pas
 * d'énigme.
 */
export const SALLES_DES_GARDIENS: Readonly<Record<Niveau, { large: number; haut: number; piliers: readonly [number, number]; gardiens: number; ruse: number; pas: readonly [number, number] }>> = {
  1: { large: 5, haut: 5, piliers: [1, 3], gardiens: 1, ruse: 1, pas: [5, 12] },
  2: { large: 5, haut: 6, piliers: [2, 4], gardiens: 2, ruse: 2, pas: [7, 16] },
  3: { large: 6, haut: 6, piliers: [2, 5], gardiens: 2, ruse: 3, pas: [9, 20] },
  4: { large: 6, haut: 6, piliers: [3, 6], gardiens: 3, ruse: 4, pas: [10, 24] },
  5: { large: 7, haut: 6, piliers: [3, 6], gardiens: 3, ruse: 6, pas: [12, 30] },
}
const SALLES_ESSAYEES = 60

const TITRES = ['La garde d’Anubis', 'Le couloir des sentinelles', 'La salle des veilleurs', 'Les gardiens du sceau', 'La ronde de nuit', 'La chambre gardée', 'Le pas des sentinelles', 'Le trésor gardé'] as const

/** Une ronde : un aller-retour sur une ligne droite de deux à cinq cases, ou le tour d'un carré de quatre. */
function uneRonde(hasard: () => number, f: Pick<FicheDesGardiens, 'large' | 'haut' | 'piliers'>): number[] | null {
  const libre = (c: number) => c >= 0 && c < f.large * f.haut && !f.piliers.includes(c)
  const depart = entier(hasard, 0, f.large * f.haut - 1)
  if (!libre(depart)) return null
  if (hasard() < 0.7) {
    const d = parmi(hasard, DIRECTIONS)
    const ligne = [depart]
    const longueur = entier(hasard, 2, 5)
    while (ligne.length < longueur) {
      const v = voisine(f, ligne[ligne.length - 1]!, d)
      if (v < 0) break
      ligne.push(v)
    }
    if (ligne.length < 2) return null
    // L'aller, puis le retour sans repasser par les deux bouts.
    return [...ligne, ...ligne.slice(1, -1).reverse()]
  }
  const x = depart % f.large
  const y = Math.floor(depart / f.large)
  if (x + 1 >= f.large || y + 1 >= f.haut) return null
  const tour = [depart, depart + 1, depart + 1 + f.large, depart + f.large]
  if (!tour.every(libre)) return null
  return hasard() < 0.5 ? tour : [...tour].reverse()
}

/** Le plus court chemin, en pas, de la salle vide : ce que la ruse se compare. */
function seul(f: FicheDesGardiens): number {
  const dist = new Map([[f.entree, 0]])
  const file = [f.entree]
  while (file.length) {
    const c = file.shift()!
    if (c === f.sortie) return dist.get(c)!
    for (const d of DIRECTIONS) {
      const v = voisine(f, c, d)
      if (v >= 0 && !dist.has(v)) { dist.set(v, dist.get(c)! + 1); file.push(v) }
    }
  }
  return Infinity
}
/**
 * Une salle se tire : ses piliers, son entrée et son escalier sur deux bords opposés, ses gardiens et leurs rondes —
 * jamais sur l'escalier, jamais à voir l'entrée au premier tour. Le parcours sous la garde donne le plus court chemin ;
 * la salle vide, celui qu'on prendrait seul. Le juge garde la salle qui demande le plus de ruse, dans la fourchette.
 */
function tirerUneSalle(graine: number, niveau: Niveau): FicheDesGardiens {
  const hasard = alea(graine)
  const b = SALLES_DES_GARDIENS[niveau] ?? SALLES_DES_GARDIENS[3]
  let retenue: { f: Omit<FicheDesGardiens, 'id' | 'moule' | 'niveau' | 'titre' | 'source' | 'recit' | 'regle'>; rang: number } | null = null
  for (let essai = 0; essai < SALLES_ESSAYEES; essai++) {
    const { large, haut } = b
    const enLargeur = hasard() < 0.5
    const entree = enLargeur ? entier(hasard, 0, haut - 1) * large : entier(hasard, 0, large - 1)
    const sortie = enLargeur ? entier(hasard, 0, haut - 1) * large + large - 1 : (haut - 1) * large + entier(hasard, 0, large - 1)
    const piliers = melanger(hasard, Array.from({ length: large * haut }, (_, c) => c).filter(c => c !== entree && c !== sortie)).slice(0, entier(hasard, b.piliers[0], b.piliers[1])).sort((x, y) => x - y)
    const base = { large, haut, piliers, entree, sortie, gardiens: [] as GardienDuTombeau[] }
    for (let n = 0; n < 30 && base.gardiens.length < b.gardiens; n++) {
      const ronde = uneRonde(hasard, base)
      if (!ronde || ronde.includes(sortie) || ronde.includes(entree) || ronde[1] === entree) continue
      if (base.gardiens.some(g => g.ronde.some(c => ronde.includes(c)))) continue
      base.gardiens.push({ ronde })
    }
    if (base.gardiens.length < b.gardiens) continue
    const f = base as unknown as FicheDesGardiens
    if (gardiens.fini(f, gardiens.depart(f, 0))) continue
    const pas = plusCourt(gardiens, f, 60_000)?.coups ?? null
    const vide = seul(f)
    if (pas === null || !Number.isFinite(vide)) continue
    const ruse = pas - vide
    if (pas < b.pas[0] || pas > b.pas[1] || ruse < 1) continue
    // La ruse du niveau, sans plus de trois pas au-delà : la plus rusée de toutes faisait du premier niveau un casse-tête.
    const ecart = Math.max(0, b.ruse - ruse) + Math.max(0, ruse - b.ruse - 3)
    if (!retenue || ecart < retenue.rang) retenue = { f: base, rang: ecart }
    if (!ecart) break
  }
  // Le tirage n'en est jamais là, mais une énigme doit toujours sortir : un couloir et un gardien qui va et vient.
  const r = retenue?.f ?? { large: 5, haut: 3, piliers: [5, 6, 8, 9], entree: 0, sortie: 14, gardiens: [{ ronde: [2, 7, 12, 7] }] }
  return {
    id: `gardiens-${graine}-${niveau}`, moule: 'gardiens', niveau, tiree: true,
    titre: parmi(hasard, TITRES),
    source: 'Inventée par le programme, sur le modèle de Hitman GO (2014) et de Lara Croft GO (2015) : on bouge, puis tout le monde bouge',
    recit: [
      'Les gardiens d’Anubis font leur ronde dans cette salle, toujours la même, un pas à chaque tour.',
      'Un gardien voit la case où il va : n’y finis pas ton tour, ne te mets pas sur sa route, ne le croise pas.',
      'Rejoins l’escalier. Attendre est permis.',
    ],
    regle: 'Un pas ou attendre ; puis chaque gardien fait le sien. Il voit la case où il va.',
    ...r,
  }
}

/**
 * Les trois salles du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`).
 */
export const GARDIENS: readonly FicheDesGardiens[] = [
  {
    id: 'gardiens-veille-1', moule: 'gardiens', niveau: 1,
    titre: 'La première veille',
    source: 'Gardée au Livre, sur le modèle de Hitman GO (2014) et de Lara Croft GO (2015) : on bouge, puis tout le monde bouge',
    recit: [
      'Les gardiens d’Anubis font leur ronde dans cette salle, toujours la même, un pas à chaque tour.',
      'Un gardien voit la case où il va : n’y finis pas ton tour, ne te mets pas sur sa route, ne le croise pas.',
      'Rejoins l’escalier. Attendre est permis.',
    ],
    regle: 'Un pas ou attendre ; puis chaque gardien fait le sien. Il voit la case où il va.',
    large: 5, haut: 5, piliers: [9, 22], entree: 5, sortie: 24, gardiens: [{ ronde: [13, 18, 23, 18] }],
  },
  {
    id: 'gardiens-veille-2', moule: 'gardiens', niveau: 2,
    titre: 'La deuxième veille',
    source: 'Gardée au Livre, sur le modèle de Hitman GO (2014) et de Lara Croft GO (2015) : on bouge, puis tout le monde bouge',
    recit: [
      'Les gardiens d’Anubis font leur ronde dans cette salle, toujours la même, un pas à chaque tour.',
      'Un gardien voit la case où il va : n’y finis pas ton tour, ne te mets pas sur sa route, ne le croise pas.',
      'Rejoins l’escalier. Attendre est permis.',
    ],
    regle: 'Un pas ou attendre ; puis chaque gardien fait le sien. Il voit la case où il va.',
    large: 5, haut: 6, piliers: [12, 15], entree: 25, sortie: 14, gardiens: [{ ronde: [18, 13, 8, 3, 8, 13] }, { ronde: [22, 23, 24, 23] }],
  },
  {
    id: 'gardiens-veille-3', moule: 'gardiens', niveau: 3,
    titre: 'La troisième veille',
    source: 'Gardée au Livre, sur le modèle de Hitman GO (2014) et de Lara Croft GO (2015) : on bouge, puis tout le monde bouge',
    recit: [
      'Les gardiens d’Anubis font leur ronde dans cette salle, toujours la même, un pas à chaque tour.',
      'Un gardien voit la case où il va : n’y finis pas ton tour, ne te mets pas sur sa route, ne le croise pas.',
      'Rejoins l’escalier. Attendre est permis.',
    ],
    regle: 'Un pas ou attendre ; puis chaque gardien fait le sien. Il voit la case où il va.',
    large: 6, haut: 6, piliers: [5, 14, 21, 31], entree: 4, sortie: 33, gardiens: [{ ronde: [27, 26, 25, 24, 25, 26] }, { ronde: [22, 16, 10, 16] }],
  },
]
