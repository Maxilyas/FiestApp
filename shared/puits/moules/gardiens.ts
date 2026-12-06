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
// liste des coups : la place d'un rondier ne dépend que du tour.
//
// « Dans le noir » (le 6 décembre 2026) : six salles écrites où l'on ne voit plus
// ni les rondes ni ce que les gardiens voient — seulement vers où chacun regarde
// —, et deux gardiens de plus. Le propriétaire avait jugé une première maquette
// « trop prévisible » : tout y était affiché, il ne restait qu'un minutage. Ce
// que font les jeux du genre, et qu'on reprend : chaque garde a une règle simple
// qui se lit à son regard, et l'un d'eux **réagit** au joueur — se montrer
// devient un geste (`retours/2026-12-06/essai-gardiens/README.md`).
//   · le rondier, celui de toujours : sa ronde, et la case devant lui ;
//   · la girouette : sur place, un quart de tour à chaque tour vers sa droite,
//     elle voit toute sa rangée devant elle — pris ;
//   · le curieux : à son poste tant que rien ne l'intrigue ; s'il aperçoit le
//     joueur sur sa rangée, il va voir là où il l'a vu, y regarde un tour, puis
//     rentre. De près — la case devant lui —, il attrape, comme les autres.
// Un regard s'arrête à un pilier, au mur, et à un autre gardien. Une salle peut
// sceller son escalier : il faut d'abord passer sur la clé. Rien n'y est tiré au
// sort : le curieux a une mémoire, que l'état porte, et tout se rejoue encore de
// la seule liste des coups. Une fiche sans rien de cela — les trois veilles du
// Livre, toute salle inventée — se joue exactement comme avant.
import { alea, entier, melanger, parmi, plusCourt, type Fiche, type Moule, type Niveau } from '../socle'

/** Un pas : en haut, en bas, à gauche, à droite. */
export type Direction = 'h' | 'b' | 'g' | 'd'
export const DIRECTIONS: readonly Direction[] = ['h', 'b', 'g', 'd']
/** Dans le sens des aiguilles : la girouette passe de l'une à la suivante à chaque tour. */
const HORAIRE: readonly Direction[] = ['h', 'd', 'b', 'g']

export interface GardienDuTombeau {
  /** Les cases de sa ronde, dans l'ordre : au tour t, il est sur `ronde[t % longueur]`, et regarde la suivante. */
  ronde: readonly number[]
}
/** Un gardien qui tient un poste : sa case, et vers où il regarde au départ. */
export interface GardienEnPoste {
  poste: number
  regard: Direction
}
export type SorteDeGardien = 'rondier' | 'girouette' | 'curieux'
export interface FicheDesGardiens extends Fiche {
  moule: 'gardiens'
  large: number
  haut: number
  /** Les piliers : des cases où personne ne passe, et que nul regard ne traverse. */
  piliers: readonly number[]
  entree: number
  /** L'escalier : y arriver, c'est sortir. */
  sortie: number
  /** Les rondiers. */
  gardiens: readonly GardienDuTombeau[]
  /** Les girouettes : sur place, un quart de tour à chaque tour vers leur droite ; elles voient toute leur rangée. */
  girouettes?: readonly GardienEnPoste[]
  /** Les curieux : ils vont voir là où ils ont aperçu le joueur, puis rentrent à leur poste. */
  curieux?: readonly GardienEnPoste[]
  /** La case de la clé : l'escalier est scellé tant qu'on n'y est pas passé. */
  cle?: number
  /** Dans le noir : l'écran ne montre ni les rondes ni les regards — seulement vers où chacun est tourné. */
  noir?: true
}
/** Où en est un curieux : il garde son poste, il va voir, ou il rentre. */
export interface EtatDuCurieux {
  c: number
  /** Vers où il regarde : sa rangée devant lui. */
  d: Direction
  m: 'poste' | 'va' | 'rentre'
  /** Là où il a vu le joueur, quand il y va ; -1 sinon. */
  k: number
  /** D'où il vient, à ce tour : le croiser, c'est échanger sa case avec lui. Hors de la signature, comme `avant`. */
  de: number
}
export interface EtatDesGardiens {
  ici: number
  /** Les tours joués, jusqu'au cycle des rondes : il dit où est chaque rondier, et vers où chaque girouette regarde. */
  t: number
  /** D'où l'on venait : croiser un gardien, c'est avoir pris sa case pendant qu'il prenait la sienne. Hors de la signature. */
  avant: number
  /** La clé est prise. Absent d'une salle sans clé : son état reste celui de toujours. */
  cle?: boolean
  /** Chaque curieux, dans l'ordre de la fiche. Absent d'une salle sans curieux. */
  curieux?: readonly EtatDuCurieux[]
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

/** La direction de `a` vers `b`, sur une même rangée ou une même colonne ; null sinon, ou si c'est la même case. */
function vers(f: Pick<FicheDesGardiens, 'large'>, a: number, b: number): Direction | null {
  const dx = (b % f.large) - (a % f.large)
  const dy = Math.floor(b / f.large) - Math.floor(a / f.large)
  if (dx && dy) return null
  return dx > 0 ? 'd' : dx < 0 ? 'g' : dy > 0 ? 'b' : dy < 0 ? 'h' : null
}

/** Un gardien tel qu'il est à un tour : sa sorte, sa case, et vers où il regarde (null : un rondier qui marque le pas). */
export interface GardienLa {
  sorte: SorteDeGardien
  c: number
  d: Direction | null
  /** Un curieux qui a vu quelque chose, et y va. */
  alerte?: true
}
/** Tous les gardiens d'une salle à cet état : les rondiers, les girouettes, les curieux — dans cet ordre, toujours. */
export function gardiensLa(f: FicheDesGardiens, e: EtatDesGardiens): GardienLa[] {
  return [
    ...f.gardiens.map(g => {
      const c = placeDuGardien(g, e.t)
      return { sorte: 'rondier' as const, c, d: vers(f, c, regardDuGardien(g, e.t)) }
    }),
    ...(f.girouettes ?? []).map(g => ({ sorte: 'girouette' as const, c: g.poste, d: HORAIRE[(HORAIRE.indexOf(g.regard) + e.t) % 4]! })),
    ...(e.curieux ?? []).map(s => ({ sorte: 'curieux' as const, c: s.c, d: s.d, ...(s.m === 'va' && { alerte: true as const }) })),
  ]
}
/** Ce qu'un gardien voit au loin : sa rangée devant lui, jusqu'à un pilier, au mur — ou à un autre gardien, qui la cache. */
export function rangeeDevant(f: FicheDesGardiens, c: number, d: Direction, occupees: readonly number[]): number[] {
  const vues: number[] = []
  for (let v = voisine(f, c, d); v >= 0 && !occupees.includes(v); v = voisine(f, v, d)) vues.push(v)
  return vues
}

/**
 * Ce que chacun regarde à cet état : les cases où l'on serait pris (`pris` : devant chaque gardien, et toute la rangée
 * d'une girouette), et celles où un curieux apercevrait le joueur et viendrait voir (`intrigue`). Pour **l'exemple**
 * seul (« Montre-moi », `client/src/views/puits/exemples/Gardiens.tsx`) et ses épreuves : dans le noir, le plateau
 * d'une vraie salle ne le montre jamais.
 */
export function ceQuIlsVoient(f: FicheDesGardiens, e: EtatDesGardiens): { pris: number[]; intrigue: number[] } {
  const la = gardiensLa(f, e)
  const occupees = la.map(g => g.c)
  const pris: number[] = []
  const intrigue: number[] = []
  for (const g of la) {
    if (!g.d) continue
    const devant = voisine(f, g.c, g.d)
    const rangee = g.sorte === 'rondier' ? [] : rangeeDevant(f, g.c, g.d, occupees)
    // La girouette prend sur toute sa rangée, la case devant elle comprise ; les deux autres, sur celle-là seule.
    if (g.sorte === 'girouette') pris.push(...rangee)
    else if (devant >= 0) pris.push(devant)
    if (g.sorte === 'curieux') intrigue.push(...rangee.filter(c => c !== devant))
  }
  return { pris, intrigue }
}

/** Qui a pris le joueur, comment, et les cases par où il l'a vu : ce que la phrase dit, et ce que l'écran montre alors. */
export interface Prise {
  sorte: SorteDeGardien
  /** Sur sa case, en échangeant sa case avec lui, sur la case devant lui, ou plus loin sur sa rangée. */
  comment: 'contact' | 'croise' | 'devant' | 'loin'
  vues: readonly number[]
}
/**
 * Pris, à la fin d'un tour. Par un rondier, la règle de toujours : sur sa case, sur celle qu'il regarde, ou en le
 * croisant. Par une girouette ou un curieux : au contact de même, sur la case devant lui — et, pour la girouette
 * seule, n'importe où sur sa rangée devant elle. Le curieux, de loin, ne prend pas : il vient (`jouer`).
 */
export function priseDe(f: FicheDesGardiens, e: EtatDesGardiens): Prise | null {
  for (const g of f.gardiens) {
    const la = placeDuGardien(g, e.t)
    const avant = g.ronde[(((e.t - 1) % g.ronde.length) + g.ronde.length) % g.ronde.length]!
    if (la === e.ici) return { sorte: 'rondier', comment: 'contact', vues: [e.ici] }
    if (e.avant !== e.ici && la === e.avant && avant === e.ici) return { sorte: 'rondier', comment: 'croise', vues: [e.ici] }
    if (regardDuGardien(g, e.t) === e.ici) return { sorte: 'rondier', comment: 'devant', vues: [e.ici] }
  }
  if (!f.girouettes?.length && !e.curieux?.length) return null
  const la = gardiensLa(f, e)
  const occupees = la.map(g => g.c)
  for (const [i, g] of la.entries()) {
    if (g.sorte === 'rondier' || !g.d) continue
    const curieux = g.sorte === 'curieux' ? e.curieux![i - f.gardiens.length - (f.girouettes?.length ?? 0)]! : null
    if (g.c === e.ici) return { sorte: g.sorte, comment: 'contact', vues: [e.ici] }
    if (curieux && e.avant !== e.ici && g.c === e.avant && curieux.de === e.ici) return { sorte: 'curieux', comment: 'croise', vues: [e.ici] }
    if (voisine(f, g.c, g.d) === e.ici) return { sorte: g.sorte, comment: 'devant', vues: [e.ici] }
    if (g.sorte !== 'girouette') continue
    const vues = rangeeDevant(f, g.c, g.d, occupees)
    if (vues.includes(e.ici)) return { sorte: 'girouette', comment: 'loin', vues }
  }
  return null
}

/** Le nom de chaque gardien, en tête de phrase et dedans. */
export const NOMS_DES_GARDIENS: Readonly<Record<SorteDeGardien, readonly [string, string]>> = {
  rondier: ['Le rondier', 'le rondier'],
  girouette: ['La girouette', 'la girouette'],
  curieux: ['Le curieux', 'le curieux'],
}
/**
 * Ce que le Sphinx dit d'une prise. Les salles de toujours gardent leur phrase ; dans le noir, ou devant une girouette
 * ou un curieux, elle dit qui et comment — on ne voyait rien venir, il faut au moins savoir d'où c'est venu. Courte :
 * la page y ajoute, la première fois, l'étoile qu'elle coûte (deux lignes de la boîte du Sphinx en tout).
 */
function phraseDeLaPrise(f: FicheDesGardiens, p: Prise): string {
  if (!f.noir && !f.girouettes?.length && !f.curieux?.length) return 'Un gardien t’a vu. Je te remets à l’entrée.'
  const le = NOMS_DES_GARDIENS[p.sorte][1]
  return { contact: `Pris : ${le} est sur ta case.`, croise: `Pris : tu as croisé ${le}.`, devant: `Pris : juste devant ${le}.`, loin: `Pris : ${le} t’a vu de loin.` }[p.comment]
}

/** Un tour pour un curieux : il va là où il a vu quelque chose, y regarde un tour, puis rentre à son poste, tout droit. */
function tourDuCurieux(f: FicheDesGardiens, g: GardienEnPoste, s: EtatDuCurieux): EtatDuCurieux {
  let { c, d, m } = s
  if (m === 'va') {
    if (c !== s.k) {
      // Tout droit : il l'a vu sur sa rangée, rien ne s'y dresse.
      const v = voisine(f, c, d)
      return { c: v >= 0 ? v : c, d, m, k: s.k, de: c }
    }
    // Arrivé au tour d'avant, il a regardé : il fait demi-tour.
    m = 'rentre'
  }
  if (m === 'rentre') {
    const de = c
    if (c !== g.poste) {
      d = vers(f, c, g.poste) ?? d
      const v = voisine(f, c, d)
      if (v >= 0) c = v
    }
    return c === g.poste ? { c, d: g.regard, m: 'poste', k: -1, de } : { c, d, m, k: -1, de }
  }
  return { c, d, m, k: -1, de: c }
}

const lireLeCoup = (coup: unknown): Direction | 'reste' | null => {
  // Son champ à lui seulement : un `va` hérité d'un prototype n'est pas un pas que le téléphone a envoyé.
  if (typeof coup !== 'object' || coup === null || Array.isArray(coup) || !Object.hasOwn(coup, 'va')) return null
  const va = (coup as Record<string, unknown>).va
  return va === 'reste' || (DIRECTIONS as readonly unknown[]).includes(va) ? (va as Direction | 'reste') : null
}

/**
 * Le plus petit commun multiple des rondes — et des quatre quarts de tour d'une girouette : au-delà, tout recommence,
 * c'est ce que la signature retient du tour.
 */
const cycleDe = (f: FicheDesGardiens) => [...f.gardiens.map(g => g.ronde.length), ...(f.girouettes?.length ? [4] : [])].reduce((m, n) => { let a = m; let b = n; while (b) [a, b] = [b, a % b]; return (m * n) / a }, 1)

export const gardiens: Moule<FicheDesGardiens, EtatDesGardiens, CoupDesGardiens> = {
  cle: 'gardiens',
  nom: 'Les gardiens',
  socle: 'chemin',
  unite: ['pas', 'pas'],
  // Une salle sans clé ni curieux garde l'état de toujours, champ pour champ.
  depart: f => ({
    ici: f.entree,
    t: 0,
    avant: f.entree,
    ...(f.cle != null && { cle: false }),
    ...(f.curieux?.length && { curieux: f.curieux.map(g => ({ c: g.poste, d: g.regard, m: 'poste' as const, k: -1, de: g.poste })) }),
  }),
  // Deux tours au même point du cycle des rondes mènent au même avenir — la clé encore à prendre et chaque curieux
  // (sa case, son regard, ce qu'il fait, où il va) en plus, là où il y en a.
  signature: e => `${e.ici},${e.t}${e.cle === false ? 'k' : ''}${e.curieux ? e.curieux.map(s => `|${s.c}${s.d}${s.m[0]}${s.k}`).join('') : ''}`,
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
    if (ici === f.sortie && e.cle === false) return { refus: 'L’escalier est scellé : il te faut la clé.' }
    // Le tour se compte jusqu'au cycle des rondes : la partie reste rejouable, et l'état ne grandit pas sans fin.
    const suite: EtatDesGardiens = { ici, t: (e.t + 1) % cycleDe(f), avant: e.ici }
    if (e.cle !== undefined) suite.cle = e.cle || ici === f.cle
    if (e.curieux && f.curieux) {
      // Toi d'abord ; puis chaque curieux bouge selon ce qu'il savait ; puis il regarde : sa rangée devant lui, là où
      // les autres en sont après leur pas. S'il t'y voit, il ira — au tour suivant, pas avant.
      const bouges = e.curieux.map((s, j) => tourDuCurieux(f, f.curieux![j]!, s))
      const occupees = gardiensLa(f, { ...suite, curieux: bouges }).map(g => g.c)
      suite.curieux = bouges.map(s => (rangeeDevant(f, s.c, s.d, occupees).includes(ici) ? { ...s, m: 'va' as const, k: ici } : s))
    }
    return { etat: suite }
  },
  fini(f, e) {
    // L'escalier d'abord : on s'y glisse avant que la garde ne tourne.
    if (e.ici === f.sortie) return { gagne: true }
    const prise = priseDe(f, e)
    return prise ? { perdu: phraseDeLaPrise(f, prise) } : null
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

const SOURCE_DU_NOIR = 'Écrite pour le Livre, sur le modèle de Hitman GO (2014), Lara Croft GO (2015) et Deus Ex GO (2016) : des gardes qu’on lit à leur regard, et qui réagissent'
const sousLeNoir = { moule: 'gardiens', source: SOURCE_DU_NOIR, noir: true, dUneTraite: true } as const
/**
 * « Dans le noir » : six salles écrites pour le Livre (le 6 décembre 2026), à la suite des trois veilles — la suite que
 * le propriétaire a jouée en maquette et gardée (« c'est plus sympa », « c'est plus de la stratégie »). Chacune apprend
 * une chose : les rondes qu'on ne voit plus, la girouette, le curieux, la clé qu'il garde, un gardien qui en cache un
 * autre, puis tout ensemble. **Écrites, jamais tirées** : des règles qui se combinent ne sortent pas d'un tirage. Un
 * solveur les a choisies parmi des centaines de milliers — une seule plus courte façon dans chacune, et l'idée de la
 * salle nécessaire pour la résoudre (`retours/2026-12-06/essai-gardiens/README.md`). Elles se réussissent d'une traite
 * (`dUneTraite`) : pris, on repart de l'entrée et la troisième étoile s'envole. Aucune solution ici : le secret du Sphinx.
 */
const DANS_LE_NOIR: readonly FicheDesGardiens[] = [
  {
    ...sousLeNoir, id: 'gardiens-noir-1', niveau: 2,
    titre: 'Dans le noir',
    recit: [
      'Plus de traces au sol, plus de rouge : mes gardiens ne te montrent que leur nez.',
      'Chacun attrape sur la case devant lui. Regarde-les faire avant d’y aller : attendre est permis.',
      'Pris, tu repars de l’entrée — et ma troisième étoile s’envole.',
    ],
    regle: 'Tu ne vois plus leurs rondes : seulement vers où ils regardent.',
    large: 5, haut: 6, piliers: [0, 8, 17], entree: 14, sortie: 15, gardiens: [{ ronde: [11, 12, 7, 6] }, { ronde: [23, 18, 13, 18, 23, 22, 21, 20, 21, 22] }],
  },
  {
    ...sousLeNoir, id: 'gardiens-noir-2', niveau: 3,
    titre: 'La girouette',
    recit: [
      'Celle-ci ne quitte pas son poste : elle tourne, un quart de tour à chaque tour, vers sa droite.',
      'Rien ne lui échappe sur sa rangée, jusqu’à un pilier ou au mur.',
      'Passe quand elle regarde ailleurs.',
    ],
    regle: 'La girouette tourne d’un quart à chaque tour, vers sa droite. Elle voit toute sa rangée.',
    large: 6, haut: 5, piliers: [2, 16, 19, 22], entree: 5, sortie: 0, gardiens: [{ ronde: [26, 25, 26, 27, 21, 15, 9, 3, 9, 15, 21, 27] }], girouettes: [{ poste: 8, regard: 'h' }],
  },
  {
    ...sousLeNoir, id: 'gardiens-noir-3', niveau: 3,
    titre: 'Le curieux',
    recit: [
      'Celui-là ne bougera pas de son poste… sauf si quelque chose l’intrigue.',
      'S’il t’aperçoit sur sa rangée, il vient voir là où tu étais, puis il rentre.',
      'Te montrer n’est pas toujours une faute.',
    ],
    regle: 'S’il te voit de loin, le curieux vient voir, puis rentre. De près, il attrape.',
    large: 5, haut: 5, piliers: [8, 17, 22], entree: 0, sortie: 23, gardiens: [], curieux: [{ poste: 14, regard: 'g' }],
  },
  {
    ...sousLeNoir, id: 'gardiens-noir-4', niveau: 4,
    titre: 'La clé sous son nez',
    recit: [
      'L’escalier est scellé, et sa clé est juste sous le nez du curieux.',
      'Il faudra lui donner une bonne raison de s’éloigner.',
    ],
    regle: 'Prends la clé : l’escalier est scellé. Le curieux vient voir ce qu’il aperçoit.',
    large: 6, haut: 6, piliers: [2, 29, 32], entree: 33, sortie: 5, cle: 21, gardiens: [{ ronde: [17, 16, 15, 16] }], curieux: [{ poste: 27, regard: 'h' }],
  },
  {
    ...sousLeNoir, id: 'gardiens-noir-5', niveau: 4,
    titre: 'L’un cache l’autre',
    recit: [
      'La girouette voit toute sa rangée — sauf ce qu’un autre gardien lui cache.',
      'Le curieux se déplace volontiers, si on sait le lui demander.',
    ],
    regle: 'Un gardien ne voit pas à travers un autre : derrière lui, tu es caché.',
    large: 6, haut: 6, piliers: [7, 10, 19, 26, 31], entree: 35, sortie: 6, gardiens: [], girouettes: [{ poste: 23, regard: 'd' }], curieux: [{ poste: 14, regard: 'd' }],
  },
  {
    ...sousLeNoir, id: 'gardiens-noir-6', niveau: 5,
    titre: 'Le grand jeu',
    recit: [
      'Un rondier au long cours, une girouette, un curieux — et la clé derrière eux.',
      'Tout ce que tu as appris sert ici.',
    ],
    regle: 'Prends la clé. Le rondier marche, la girouette tourne, le curieux vient voir.',
    large: 7, haut: 6, piliers: [17, 20, 37], entree: 27, sortie: 28, cle: 5, gardiens: [{ ronde: [38, 39, 40, 33, 26, 19, 12, 19, 26, 33, 40, 39] }], girouettes: [{ poste: 24, regard: 'h' }], curieux: [{ poste: 4, regard: 'b' }],
  },
]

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
  ...DANS_LE_NOIR,
]
