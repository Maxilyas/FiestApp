// Le compte est bon : des plaques numérotées, un nombre à atteindre, et les
// quatre opérations. On prend deux plaques et une opération ; le résultat devient
// une plaque, les deux s'en vont. Jamais un résultat négatif, ni une division qui
// ne tombe pas juste. C'est l'épreuve des chiffres de « Des chiffres et des
// lettres » (quotidienne depuis le 4 janvier 1972), et celle de « Countdown »
// outre-Manche ; trois étoiles en y arrivant avec le moins d'opérations.
//
// Un chemin : chaque opération est un coup, « Annuler » rend ses deux plaques. Le
// plus court se cherche par approfondissement (`plusCourtCompte`) : les plaques
// se valent dans n'importe quel ordre, et une même main ne se cherche qu'une fois
// par profondeur.
import { alea, melanger, parmi, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

export type Operation = '+' | '-' | 'x' | '/'
export const OPERATIONS: readonly Operation[] = ['+', '-', 'x', '/']
/** Comment une opération s'écrit. */
export const SIGNES: Readonly<Record<Operation, string>> = { '+': '+', '-': '−', x: '×', '/': '÷' }

export interface FicheDuCompte extends Fiche {
  moule: 'compte'
  plaques: readonly number[]
  cible: number
}
export interface EtatDuCompte {
  /** Les plaques à leur place : une plaque prise s'efface (null), le résultat prend la place de la première. */
  plaques: (number | null)[]
  /** Les opérations faites, en clair : « 75 × 4 = 300 ». */
  calculs: string[]
}
export interface CoupDuCompte { a: number; b: number; op: Operation }

/** Le résultat d'une opération permise, ou le refus en mots. */
function calculer(x: number, y: number, op: Operation): number | string {
  if (op === '+') return x + y
  if (op === 'x') return x * y
  if (op === '-') return x > y ? x - y : 'Le résultat doit rester positif : ôte la plus petite de la plus grande.'
  return y > 0 && x % y === 0 ? x / y : 'La division doit tomber juste.'
}

/** Les opérations utiles d'une main : une seule fois les commutatives, jamais ×1 ni ÷1, et la soustraction dans le bon sens. */
function operationsDe(plaques: readonly (number | null)[]): CoupDuCompte[] {
  const coups: CoupDuCompte[] = []
  for (let i = 0; i < plaques.length; i++) {
    const x = plaques[i]
    if (x == null) continue
    for (let j = i + 1; j < plaques.length; j++) {
      const y = plaques[j]
      if (y == null) continue
      const [a, b] = x >= y ? [i, j] : [j, i]
      const [g, p] = x >= y ? [x, y] : [y, x]
      coups.push({ a: i, b: j, op: '+' })
      if (p > 1) coups.push({ a: i, b: j, op: 'x' })
      if (g > p) coups.push({ a, b, op: '-' })
      if (p > 1 && g % p === 0) coups.push({ a, b, op: '/' })
    }
  }
  return coups
}
const appliquer = (plaques: readonly (number | null)[], c: CoupDuCompte): (number | null)[] => {
  const r = calculer(plaques[c.a]!, plaques[c.b]!, c.op) as number
  const apres = [...plaques]
  apres[c.a] = r
  apres[c.b] = null
  return apres
}
const cleDe = (plaques: readonly (number | null)[]) => plaques.filter((x): x is number => x != null).sort((a, b) => a - b).join(',')

/**
 * Le plus court chemin d'une main jusqu'au compte, en opérations, ou null s'il n'y en a pas en `max` au plus.
 * Approfondissement : on cherche en une opération, puis en deux… ; à chaque profondeur, une main déjà vue sans succès
 * avec autant d'opérations devant elle ne se recherche pas.
 */
export function plusCourtCompte(plaques: readonly (number | null)[], cible: number, max = 5): CoupDuCompte[] | null {
  if (plaques.includes(cible)) return []
  for (let d = 1; d <= max; d++) {
    const echecs = new Set<string>()
    const chemin: CoupDuCompte[] = []
    const chercher = (main: readonly (number | null)[], reste: number): boolean => {
      const k = `${cleDe(main)}|${reste}`
      if (echecs.has(k)) return false
      for (const c of operationsDe(main)) {
        const apres = appliquer(main, c)
        chemin.push(c)
        if (apres[c.a] === cible || (reste > 1 && chercher(apres, reste - 1))) return true
        chemin.pop()
      }
      echecs.add(k)
      return false
    }
    if (chercher(plaques, d)) return chemin
  }
  return null
}

const lireUnRang = (x: unknown, n: number) => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < n ? x : -1)

export const compte: Moule<FicheDuCompte, EtatDuCompte, CoupDuCompte> = {
  cle: 'compte',
  nom: 'Le compte est bon',
  socle: 'chemin',
  unite: ['opération', 'opérations'],
  depart: f => ({ plaques: [...f.plaques], calculs: [] }),
  // Les calculs écrits ne comptent pas : deux mains aux mêmes plaques mènent au même compte.
  signature: e => e.plaques.map(x => x ?? '_').join(','),
  coups: (_f, e) => operationsDe(e.plaques),
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche deux plaques et une opération.' }
    const c = coup as Partial<Record<keyof CoupDuCompte, unknown>>
    const a = lireUnRang(c.a, e.plaques.length)
    const b = lireUnRang(c.b, e.plaques.length)
    const op = (OPERATIONS as readonly unknown[]).includes(c.op) ? (c.op as Operation) : null
    if (a < 0 || b < 0 || !op) return { refus: 'Touche deux plaques et une opération.' }
    if (a === b) return { refus: 'Il faut deux plaques différentes.' }
    const x = e.plaques[a]
    const y = e.plaques[b]
    if (x == null || y == null) return { refus: 'Cette plaque a déjà servi.' }
    const r = calculer(x, y, op)
    if (typeof r === 'string') return { refus: r }
    const plaques = [...e.plaques]
    plaques[a] = r
    plaques[b] = null
    return { etat: { plaques, calculs: [...e.calculs, `${x} ${SIGNES[op]} ${y} = ${r}`] } }
  },
  fini: (f, e) => (e.plaques.includes(f.cible) ? { gagne: true } : null),
  verifier(f): Verdict<CoupDuCompte> {
    const chemin = plusCourtCompte(f.plaques, f.cible, f.plaques.length - 1)
    return chemin ? { ok: true, coups: chemin.length, solution: chemin } : { ok: false, note: 'le compte n’est pas bon' }
  },
  // Le pas suivant du plus court chemin d'ici : de plaques mal prises, il n'y en a parfois plus, et le Sphinx le dit.
  indice(f, e) {
    if (e.plaques.includes(f.cible)) return null
    return plusCourtCompte(e.plaques, f.cible, e.plaques.filter(x => x != null).length - 1)?.[0] ?? null
  },
  tirer: (graine, niveau) => tirerUnCompte(graine, niveau),
}

/* ------------------------------------------------------------------ */
/* Les comptes tirés                                                   */
/* ------------------------------------------------------------------ */

/** Les plaques de l'émission : deux de chaque de 1 à 10, et 25, 50, 75, 100. */
const PLAQUES_DE_L_EMISSION = [...Array.from({ length: 10 }, (_, i) => i + 1), ...Array.from({ length: 10 }, (_, i) => i + 1), 25, 50, 75, 100]
const PETITES_PLAQUES = PLAQUES_DE_L_EMISSION.filter(x => x <= 10)

/**
 * Ce que demande un compte tiré, niveau par niveau — un choix de produit : combien de plaques et lesquelles, la
 * fourchette du nombre à trouver, et le nombre exact d'opérations de son plus court chemin — jamais moins : un compte
 * qu'on finit plus vite que son niveau n'y est pas gardé.
 */
export const COMPTES_DU_NIVEAU: Readonly<Record<Niveau, { plaques: number; grandes: boolean; cible: readonly [number, number]; operations: number }>> = {
  1: { plaques: 4, grandes: false, cible: [10, 99], operations: 2 },
  2: { plaques: 5, grandes: false, cible: [20, 199], operations: 3 },
  3: { plaques: 6, grandes: true, cible: [100, 999], operations: 3 },
  4: { plaques: 6, grandes: true, cible: [100, 999], operations: 4 },
  5: { plaques: 6, grandes: false, cible: [100, 999], operations: 5 },
}
const COMPTES_ESSAYES = 200

const TITRES = ['Le compte du scribe', 'Les comptes du grenier', 'Le tribut du pharaon', 'Les jarres d’huile', 'Le compte des ouvriers', 'La part des prêtres', 'Le compte des briques', 'Le trésor du temple'] as const

/**
 * Un compte se tire d'un calcul : des plaques, puis autant d'opérations au hasard que le niveau en veut, enchaînées
 * sur les résultats ; leur dernier résultat est le nombre à trouver. Puis on vérifie que rien de plus court n'y mène.
 */
function tirerUnCompte(graine: number, niveau: Niveau): FicheDuCompte {
  const hasard = alea(graine)
  const b = COMPTES_DU_NIVEAU[niveau] ?? COMPTES_DU_NIVEAU[3]
  let garde: { plaques: number[]; cible: number } | null = null
  for (let essai = 0; essai < COMPTES_ESSAYES && !garde; essai++) {
    const reserve = b.grandes ? PLAQUES_DE_L_EMISSION : PETITES_PLAQUES
    const plaques = melanger(hasard, reserve).slice(0, b.plaques)
    // Le calcul modèle : chaque opération prend le dernier résultat (après la première) et une plaque encore là.
    let main: (number | null)[] = [...plaques]
    let dernier = -1
    for (let k = 0; k < b.operations; k++) {
      const possibles = operationsDe(main).filter(c => dernier < 0 || c.a === dernier || c.b === dernier)
      if (!possibles.length) break
      const c = parmi(hasard, possibles)
      main = appliquer(main, c)
      dernier = c.a
    }
    const cible = dernier >= 0 ? main[dernier]! : -1
    if (cible < b.cible[0] || cible > b.cible[1] || plaques.includes(cible)) continue
    // Exactement le nombre d'opérations du niveau : pas de chemin plus court.
    if (plusCourtCompte(plaques, cible, b.operations - 1)) continue
    garde = { plaques, cible }
  }
  // Le tirage n'en est jamais là, mais une énigme doit toujours sortir : (6 + 4) × 7 = 70.
  const r = garde ?? { plaques: [6, 4, 7, 2], cible: 70 }
  return {
    id: `compte-${graine}-${niveau}`, moule: 'compte', niveau, tiree: true,
    titre: parmi(hasard, TITRES),
    source: 'Inventée par le programme, sur le modèle du « Compte est bon » (Des chiffres et des lettres, 1972)',
    recit: [
      `Le scribe me doit ${r.cible} mesures, et il n’a que ces plaques.`,
      'Prends deux plaques et une opération : le résultat devient une plaque. Jamais de nombre négatif, et une division doit tomber juste.',
      `Trouve ${r.cible}, en aussi peu d’opérations que tu peux.`,
    ],
    regle: 'Touche une plaque, une opération, une autre plaque. Atteins le compte.',
    plaques: [...r.plaques].sort((x, y) => x - y),
    cible: r.cible,
  }
}

/**
 * Les trois comptes du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`).
 */
export const COMPTES: readonly FicheDuCompte[] = [
  {
    id: 'compte-berger', moule: 'compte', niveau: 1,
    titre: 'Le compte du berger',
    source: 'Gardée au Livre, sur le modèle du « Compte est bon » (Des chiffres et des lettres, 1972)',
    recit: [
      'Le scribe me doit 34 mesures, et il n’a que ces plaques.',
      'Prends deux plaques et une opération : le résultat devient une plaque. Jamais de nombre négatif, et une division doit tomber juste.',
      'Trouve 34, en aussi peu d’opérations que tu peux.',
    ],
    regle: 'Touche une plaque, une opération, une autre plaque. Atteins le compte.',
    plaques: [1, 6, 7, 8], cible: 34,
  },
  {
    id: 'compte-batelier', moule: 'compte', niveau: 2,
    titre: 'Le compte du batelier',
    source: 'Gardée au Livre, sur le modèle du « Compte est bon » (Des chiffres et des lettres, 1972)',
    recit: [
      'Le scribe me doit 37 mesures, et il n’a que ces plaques.',
      'Prends deux plaques et une opération : le résultat devient une plaque. Jamais de nombre négatif, et une division doit tomber juste.',
      'Trouve 37, en aussi peu d’opérations que tu peux.',
    ],
    regle: 'Touche une plaque, une opération, une autre plaque. Atteins le compte.',
    plaques: [1, 4, 6, 7, 8], cible: 37,
  },
  {
    id: 'compte-orfevre', moule: 'compte', niveau: 3,
    titre: 'Le compte de l’orfèvre',
    source: 'Gardée au Livre, sur le modèle du « Compte est bon » (Des chiffres et des lettres, 1972)',
    recit: [
      'Le scribe me doit 154 mesures, et il n’a que ces plaques.',
      'Prends deux plaques et une opération : le résultat devient une plaque. Jamais de nombre négatif, et une division doit tomber juste.',
      'Trouve 154, en aussi peu d’opérations que tu peux.',
    ],
    regle: 'Touche une plaque, une opération, une autre plaque. Atteins le compte.',
    plaques: [1, 2, 3, 6, 50, 75], cible: 154,
  },
]
