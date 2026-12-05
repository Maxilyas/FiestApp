// Les pièges du tombeau : une sonde. Sous quelques dalles d'une salle dort un
// piège ; chaque dalle qu'on ouvre dit combien en cachent les huit qui
// l'entourent, et il faut ouvrir toutes les dalles sûres sans marcher sur un
// seul. C'est le démineur — Mined-Out d'Ian Andrew (ZX Spectrum, 1983), puis
// celui de Windows (1990) —, à une règle près : ici, on ne devine jamais. Le
// Sphinx n'arme une salle que si la logique seule, partie du coin qu'il ouvre
// lui-même, en vient à bout — comme le fait la collection de Simon Tatham.
//
// Les pièges se posent au départ d'une graine faite de la fiche et du tour, et
// ne vivent que dans l'état du serveur : le téléphone ne reçoit que les dalles
// ouvertes et leurs nombres (`voir`). Un piège pris, la partie repart, la salle
// réarmée ailleurs : trois essais pour descendre, trois étoiles sans un faux pas.
// Le Sphinx peut souffler une dalle sûre — celle que la logique ouvre ensuite.
import type { CoupDePieges, PiegesVu, PiegesVue } from '../../../../shared/puits/secrets/pieges'
import { alea, entier, graineDe, melanger, parmi, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'

export interface FicheDePieges extends PiegesVue {}
export interface EtatDePieges {
  /** Les dalles piégées, en ordre croissant : elles ne quittent jamais le serveur. */
  cachette: number[]
  /** Les dalles ouvertes, en ordre croissant : celles du coin que le Sphinx ouvre au départ, puis les tiennes. */
  ouvertes: number[]
  tour: number
  /** La dalle piégée où l'on vient de marcher : la partie repart. */
  saute: number | null
  /** Les dalles que le Sphinx a soufflées depuis le départ. */
  souffles: number
}

/** Combien de dalles sûres le Sphinx souffle au plus : au-delà, la salle se ferait sans toi. */
export const SOUFFLES_DES_PIEGES = 3
/** Les essais pour descendre : un piège pris en coûte un, et réarme la salle. */
export const ESSAIS_DES_PIEGES = 3

/* ------------------------------------------------------------------ */
/* La salle                                                            */
/* ------------------------------------------------------------------ */

// Les huit voisines de chaque dalle, par taille de salle : le juge les redemande des milliers de fois par tirage.
const VOISINES = new Map<string, number[][]>()
function voisinesDe(large: number, haut: number): number[][] {
  const cle = `${large}x${haut}`
  let v = VOISINES.get(cle)
  if (!v) {
    v = Array.from({ length: large * haut }, (_, c) => {
      const x = c % large
      const y = (c - x) / large
      const autour: number[] = []
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && x + dx >= 0 && x + dx < large && y + dy >= 0 && y + dy < haut) autour.push((y + dy) * large + x + dx)
      }
      return autour
    })
    VOISINES.set(cle, v)
  }
  return v
}

/** Le nombre de chaque dalle : les pièges de ses huit voisines ; -1 pour une dalle piégée. */
function nombresDe(v: number[][], pieges: Uint8Array): Int8Array {
  return Int8Array.from(v, (autour, c) => (pieges[c] ? -1 : autour.reduce((n, y) => n + pieges[y]!, 0)))
}

/** Ouvre une dalle sûre, et avec elle toutes celles qu'un zéro ouvre de lui-même — comme au jeu. */
function ouvrir(v: number[][], nombres: Int8Array, ouvert: Uint8Array, c: number): void {
  const pile = [c]
  while (pile.length) {
    const x = pile.pop()!
    if (ouvert[x]) continue
    ouvert[x] = 1
    if (nombres[x] === 0) for (const y of v[x]!) if (!ouvert[y]) pile.push(y)
  }
}

/**
 * Ce que la logique seule tire d'une salle, de ce qui est ouvert : elle ouvre ce qu'elle sait sûr et marque ce qu'elle
 * sait piégé, jusqu'à ne plus rien savoir. Deux règles. Une dalle seule : si son nombre est déjà fait par les pièges
 * marqués autour d'elle, ses autres voisines sont sûres ; s'il lui en manque autant qu'elle a de voisines inconnues,
 * elles sont toutes piégées. Deux dalles ensemble (`paires`) : quand l'une ne peut caser ses pièges ailleurs que dans
 * ce qu'elle partage avec l'autre, et qu'ils font tout le compte de l'autre, le reste de l'autre est sûr — et ce que la
 * première n'a pas en commun, piégé. Avec `premiere`, elle s'arrête à la première dalle sûre : celle que le Sphinx souffle.
 */
function deduire(v: number[][], nombres: Int8Array, ouvert: Uint8Array, marque: Uint8Array, paires: boolean, premiere = false): { sure: number | null; paires: number } {
  let parPaires = 0
  const inconnues = (c: number) => v[c]!.filter(y => !ouvert[y] && !marque[y])
  const reste = (c: number) => nombres[c]! - v[c]!.reduce((n, y) => n + marque[y]!, 0)
  for (;;) {
    let change = false
    for (let c = 0; c < nombres.length; c++) {
      if (!ouvert[c] || nombres[c]! <= 0) continue
      const u = inconnues(c)
      if (!u.length) continue
      const besoin = reste(c)
      if (besoin === 0) {
        if (premiere) return { sure: u[0]!, paires: parPaires }
        for (const y of u) ouvrir(v, nombres, ouvert, y)
        change = true
      } else if (besoin === u.length) {
        for (const y of u) marque[y] = 1
        change = true
      }
    }
    if (change) continue
    if (!paires) break
    const liens = []
    for (let c = 0; c < nombres.length; c++) {
      if (!ouvert[c] || nombres[c]! <= 0) continue
      const u = inconnues(c)
      if (u.length) liens.push({ u, besoin: reste(c) })
    }
    // A ne peut caser que `besoin_A - |A sans B|` pièges hors du commun ; si c'est tout le compte de B, B n'en a nulle part ailleurs.
    const essayer = (a: { u: number[]; besoin: number }, b: { u: number[]; besoin: number }): boolean => {
      const commun = a.u.filter(y => b.u.includes(y))
      if (!commun.length) return false
      const seulA = a.u.filter(y => !commun.includes(y))
      const seulB = b.u.filter(y => !commun.includes(y))
      if (a.besoin - seulA.length !== b.besoin || !(seulA.length || seulB.length)) return false
      for (const y of seulA) marque[y] = 1
      for (const y of seulB) ouvrir(v, nombres, ouvert, y)
      return true
    }
    for (let i = 0; i < liens.length && !change; i++) {
      for (let j = 0; j < liens.length && !change; j++) {
        if (i === j) continue
        const a = liens[i]!
        const b = liens[j]!
        const commun = a.u.filter(y => b.u.includes(y))
        const seulB = b.u.filter(y => !commun.includes(y))
        if (premiere && commun.length && a.besoin - (a.u.length - commun.length) === b.besoin && seulB.length) return { sure: seulB[0]!, paires: parPaires + 1 }
        if (essayer(a, b)) { change = true; parPaires++ }
      }
    }
    if (!change) break
  }
  return { sure: null, paires: parPaires }
}

/**
 * Les salles, niveau par niveau — un choix de produit : leurs dimensions (huit colonnes et huit rangées au plus, des
 * dalles de 36 px : à neuf rangées, la salle défilait de 78 px en 360 × 640 — le rendu du 30 novembre 2026), leurs
 * pièges, si la logique y a droit aux paires, et combien de fois elle doit s'en servir. Aux deux premiers niveaux, une
 * dalle seule suffit toujours ; au fond, il faut lire deux nombres ensemble, et souvent.
 */
export const SALLES_DU_NIVEAU: Readonly<Record<Niveau, { large: number; haut: number; pieges: number; paires: boolean; pairesMin: number }>> = {
  1: { large: 6, haut: 6, pieges: 5, paires: false, pairesMin: 0 },
  2: { large: 7, haut: 7, pieges: 8, paires: false, pairesMin: 0 },
  3: { large: 7, haut: 8, pieges: 11, paires: true, pairesMin: 1 },
  4: { large: 8, haut: 8, pieges: 13, paires: true, pairesMin: 2 },
  5: { large: 8, haut: 8, pieges: 15, paires: true, pairesMin: 4 },
}
/** Ce que le coin ouvert au départ prend de la salle au plus : au-delà, il ne resterait presque rien à déduire. */
const COIN_MAX = 0.4
/** Combien de salles le Sphinx arme au plus pour en trouver une que la logique résout. */
const SALLES_ARMEES = 600

interface Armee { cachette: number[]; ouvertes: number[] }
// Une salle armée se garde : le serveur rejoue la partie à chaque envoi, et la réarmer coûterait chaque fois son tirage.
const ARMEES = new Map<string, Armee>()
const ARMEES_GARDEES = 128

function niveauDe(f: FicheDePieges) {
  return SALLES_DU_NIVEAU[f.niveau] ?? SALLES_DU_NIVEAU[3]
}

/**
 * Arme une salle : un coin d'où partir, des pièges ailleurs qu'autour de lui, et la logique qui la joue de bout en bout
 * — une salle qu'elle ne finit pas, ou qu'elle finit sans les paires que le niveau demande, se réarme. À défaut (le
 * tirage n'en est jamais là), celle qui allait le plus loin.
 */
function armer(f: FicheDePieges, tour: number): Armee {
  const cle = `${f.id}|${tour}`
  const deja = ARMEES.get(cle)
  if (deja) return deja
  const { large, haut, pieges: k } = f
  const regle = niveauDe(f)
  const v = voisinesDe(large, haut)
  const n = large * haut
  const hasard = alea(graineDe(cle))
  let meilleure: { armee: Armee; ouvertes: number } | null = null
  let armee: Armee | null = null
  for (let essai = 0; essai < SALLES_ARMEES && !armee; essai++) {
    const debut = entier(hasard, 0, n - 1)
    const autour = new Set([debut, ...v[debut]!])
    const pieges = new Uint8Array(n)
    const places = melanger(hasard, Array.from({ length: n }, (_, c) => c).filter(c => !autour.has(c))).slice(0, k)
    for (const c of places) pieges[c] = 1
    const nombres = nombresDe(v, pieges)
    const ouvert = new Uint8Array(n)
    ouvrir(v, nombres, ouvert, debut)
    const coin = Array.from({ length: n }, (_, c) => c).filter(c => ouvert[c])
    if (coin.length > (n - k) * COIN_MAX) continue
    const r = deduire(v, nombres, ouvert, new Uint8Array(n), regle.paires)
    const ouvertes = ouvert.reduce((s, x) => s + x, 0)
    const candidate = { cachette: places.sort((a, b) => a - b), ouvertes: coin }
    if (ouvertes === n - k && r.paires >= regle.pairesMin) armee = candidate
    else if (!meilleure || ouvertes > meilleure.ouvertes) meilleure = { armee: candidate, ouvertes }
  }
  const retenue = armee ?? meilleure!.armee
  ARMEES.set(cle, retenue)
  if (ARMEES.size > ARMEES_GARDEES) ARMEES.delete(ARMEES.keys().next().value!)
  return retenue
}

/** Ce qu'il faut de la salle pour jouer et déduire : ses voisines, ses nombres, ce qui est ouvert. */
function salleDe(f: FicheDePieges, e: EtatDePieges) {
  const v = voisinesDe(f.large, f.haut)
  const pieges = new Uint8Array(f.large * f.haut)
  for (const c of e.cachette) pieges[c] = 1
  const nombres = nombresDe(v, pieges)
  const ouvert = new Uint8Array(f.large * f.haut)
  for (const c of e.ouvertes) ouvert[c] = 1
  return { v, nombres, ouvert }
}

const enMots = (f: FicheDePieges, c: number) => `${'abcdefgh'[c % f.large] ?? ''}${Math.floor(c / f.large) + 1}`

/* ------------------------------------------------------------------ */
/* Le moule                                                            */
/* ------------------------------------------------------------------ */

const TITRES = ['Le couloir piégé', 'La salle aux dalles creuses', 'Le tombeau du méfiant', 'Les dalles du pillard', 'La chambre aux trappes', 'Le seuil du voleur', 'La crypte aux chausse-trapes', 'L’allée des trappes'] as const

export const pieges: MouleASecret<FicheDePieges, EtatDePieges, CoupDePieges, PiegesVue, PiegesVu> = {
  cle: 'pieges',
  nom: 'Les pièges',
  socle: 'sonde',
  unite: ['dalle', 'dalles'],
  secrets: ['cachette'],
  souffle: { max: SOUFFLES_DES_PIEGES },
  depart(f, tour) {
    const a = armer(f, tour)
    return { cachette: a.cachette.slice(), ouvertes: a.ouvertes.slice(), tour, saute: null, souffles: 0 }
  },
  // Les dalles qu'il reste à ouvrir.
  coups(f, e) {
    return Array.from({ length: f.large * f.haut }, (_, c) => c).filter(c => !e.ouvertes.includes(c)).map(c => ({ ouvre: c }))
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Touche une dalle pour l’ouvrir.' }
    const c = coup as Record<string, unknown>
    const salle = salleDe(f, e)
    let dalle: number
    let souffles = e.souffles
    if (Object.hasOwn(c, 'souffle') && c.souffle === true) {
      if (e.souffles >= SOUFFLES_DES_PIEGES) return { refus: 'Je t’ai soufflé tout ce que je pouvais. La suite est à toi.' }
      const r = deduire(salle.v, salle.nombres, salle.ouvert.slice(), new Uint8Array(salle.ouvert.length), true, true)
      if (r.sure === null) return { refus: 'Il n’y a plus rien à souffler.' }
      dalle = r.sure
      souffles++
    } else if (Object.hasOwn(c, 'ouvre')) {
      const x = c.ouvre
      if (typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x >= f.large * f.haut) return { refus: 'Touche une dalle de la salle.' }
      if (salle.ouvert[x]) return { refus: 'Cette dalle est déjà ouverte.' }
      dalle = x
    } else return { refus: 'Touche une dalle pour l’ouvrir.' }
    if (e.cachette.includes(dalle)) return { etat: { ...e, saute: dalle } }
    ouvrir(salle.v, salle.nombres, salle.ouvert, dalle)
    const ouvertes = Array.from(salle.ouvert.keys()).filter(i => salle.ouvert[i])
    return { etat: { ...e, ouvertes, saute: null, souffles } }
  },
  fini(f, e) {
    if (e.saute !== null) return { perdu: `Un piège sous ${enMots(f, e.saute)} ! Le sol s’est dérobé. Je réarme la salle ailleurs.` }
    return e.ouvertes.length === f.large * f.haut - f.pieges ? { gagne: true } : null
  },
  // Rien à prouver par le calcul : chaque salle armée l'a été parce que la logique seule la finit.
  verifier(): Verdict<CoupDePieges> {
    return { ok: true, note: 'armée seulement si la logique seule en vient à bout' }
  },
  vue(f) {
    return {
      id: f.id, moule: 'pieges', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle,
      ...(f.tiree != null && { tiree: f.tiree }),
      large: f.large, haut: f.haut, pieges: f.pieges, essais: f.essais,
    }
  },
  voir(f, e) {
    const { nombres, ouvert } = salleDe(f, e)
    return { nombres: Array.from(nombres, (x, c) => (ouvert[c] ? x : null)), tour: e.tour }
  },
  reveler(f, e) {
    const dits = e.cachette.map(c => enMots(f, c))
    return [
      `Les ${f.pieges} pièges dormaient en ${dits.slice(0, -1).join(', ')} et ${dits[dits.length - 1]}.`,
      'Aucune dalle ne demandait de deviner : un nombre déjà fait par les pièges trouvés libère ses autres voisines, et deux nombres voisins se lisent ensemble.',
    ]
  },
  tirer(graine: number, niveau: Niveau): FicheDePieges {
    const b = SALLES_DU_NIVEAU[niveau] ?? SALLES_DU_NIVEAU[3]
    const hasard = alea(graine)
    return {
      id: `pieges-${b.large}x${b.haut}-${b.pieges}-${graine}`, moule: 'pieges', niveau, tiree: true,
      titre: parmi(hasard, TITRES),
      source: 'Tirée par le programme, sur le modèle du démineur (Mined-Out, 1983 ; Windows, 1990) — sans jamais avoir à deviner',
      recit: [
        `Sous ${b.pieges} des ${b.large * b.haut} dalles de cette salle, un piège attend le pied du pillard.`,
        'Chaque dalle que tu ouvres dit combien de pièges dorment dans les huit qui l’entourent. Je t’ai ouvert un coin pour commencer.',
        'Ouvre toutes les dalles sûres. Ici, on ne devine jamais : tout se déduit.',
      ],
      // Deux lignes en 360 × 640 : à trois, la salle de huit rangées défilait.
      regle: 'Ouvre les dalles sûres : chaque nombre compte les pièges des huit dalles autour.',
      large: b.large, haut: b.haut, pieges: b.pieges, essais: ESSAIS_DES_PIEGES,
    }
  },
}

/**
 * Les trois salles du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Une salle écrite est **son nom
 * et ses mesures, écrits en dur** — celles des niveaux 1, 2 et 3 le jour où elles sont entrées. Ses pièges s'arment
 * d'après son nom et le tour (`armer`) : les mêmes pour tous à la première partie, ailleurs après chaque piège. **Son
 * nom ne change donc jamais**, et ce que son niveau demande à la logique (`SALLES_DU_NIVEAU` : les paires) non plus sans
 * la réarmer autrement : une partie en route ne s'y rejouerait plus.
 */
export const PIEGES: readonly FicheDePieges[] = [
  // Des titres courts, d'une seule ligne dans l'en-tête : à côté de « 3 essais pour descendre », un titre de deux lignes
  // faisait défiler de 10 px une salle de huit rangées en 360 × 640 (le rendu du 5 décembre 2026).
  salleEcrite('pieges-sceau-1', 1, 'Le sceau d’ocre', 6, 6, 5),
  salleEcrite('pieges-sceau-2', 2, 'Le sceau d’azur', 7, 7, 8),
  salleEcrite('pieges-sceau-3', 3, 'Le sceau d’or', 7, 8, 11),
]
function salleEcrite(id: string, niveau: Niveau, titre: string, large: number, haut: number, combien: number): FicheDePieges {
  return {
    id, moule: 'pieges', niveau, titre,
    source: 'Gardée au Livre, sur le modèle du démineur (Mined-Out, 1983 ; Windows, 1990) — sans jamais avoir à deviner',
    recit: [
      `Sous ${combien} des ${large * haut} dalles de cette salle, un piège attend le pied du pillard.`,
      'Chaque dalle que tu ouvres dit combien de pièges dorment dans les huit qui l’entourent. Je t’ai ouvert un coin pour commencer.',
      'Ouvre toutes les dalles sûres. Ici, on ne devine jamais : tout se déduit.',
    ],
    regle: 'Ouvre les dalles sûres : chaque nombre compte les pièges des huit dalles autour.',
    large, haut, pieges: combien, essais: ESSAIS_DES_PIEGES,
  }
}
