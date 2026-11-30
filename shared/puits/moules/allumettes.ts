// Les allumettes : une égalité fausse, écrite en allumettes à la façon d’un
// afficheur à sept segments — des chiffres, un « + » ou un « − », un « = » —,
// et UNE allumette à déplacer pour la rendre juste. Les jeux d’allumettes ont
// leur premier recueil avec Sophus Tromholt (Streichholzspiele, 1889), et le
// « Professor Hoffmann » leur consacre un chapitre de Puzzles Old and New (1893).
//
// Le coup est un déplacement entier : « l’allumette d’ici, posée là ». Celle
// qu’on tient en main entre deux touchers vit dans le plateau. Aucune fiche
// n’est écrite à la main : le moule les tire, et en garde quatre pour l’atelier.
import { alea, entier, parmi, pluriel, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

export interface FicheDAllumettes extends Fiche {
  moule: 'allumettes'
  /** L’égalité fausse telle qu’on la lit (« 6+4=4 ») : des chiffres, un seul signe d’opération, un seul « = ». */
  ecrit: string
}
/** Une case par place d’allumette : 1 pleine, 0 vide. */
export interface EtatDAllumettes { occ: number[] }
export interface CoupDAllumettes { deplace: [number, number] }

// Les sept segments d’un chiffre, dans l’ordre a (haut), b (haut droit), c (bas droit), d (bas), e (bas gauche), f (haut gauche), g (milieu).
const SEGMENTS = 'abcdefg'
const CHIFFRES = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
const masque = (c: number): number[] => SEGMENTS.split('').map(s => (CHIFFRES[c]!.includes(s) ? 1 : 0))
const lireChiffre = (bits: number[]): number | null => {
  const i = CHIFFRES.indexOf(SEGMENTS.split('').filter((_, k) => bits[k]).join(''))
  return i < 0 ? null : i
}
const SIGNE: Record<string, string> = { '+': '+', '-': '−', '−': '−' }

export type Genre = 'd' | 'o' | 'e'
export interface PlanDAllumettes {
  /** Le genre de chaque symbole : chiffre, opération, égal. */
  genres: Genre[]
  /** Chaque place d’allumette : son symbole, son rang dans le symbole, son genre. */
  places: { s: number; k: number; genre: Genre }[]
  /** Les places pleines au départ. */
  occ: number[]
}

// Le plan d’une égalité ne dépend que de son texte : pas de calcul à chaque dessin.
const plans = new WeakMap<object, PlanDAllumettes>()
export function planDesAllumettes(f: Pick<FicheDAllumettes, 'ecrit'>): PlanDAllumettes {
  let p = plans.get(f)
  if (!p) {
    const genres = [...f.ecrit].map((c): Genre => (c === '=' ? 'e' : SIGNE[c] ? 'o' : 'd'))
    const places: PlanDAllumettes['places'] = []
    const occ: number[] = []
    genres.forEach((genre, s) => {
      const c = f.ecrit[s]!
      const bits = genre === 'd' ? masque(+c) : genre === 'o' ? [1, SIGNE[c] === '+' ? 1 : 0] : [1, 1]
      bits.forEach((b, k) => { places.push({ s, k, genre }); occ.push(b) })
    })
    p = { genres, places, occ }
    plans.set(f, p)
  }
  return p
}

/** Ce que dit l’égalité : chaque symbole bien formé, et le compte juste. Un chiffre mal formé se lit « ? ». */
export function lireLEgalite(f: Pick<FicheDAllumettes, 'ecrit'>, occ: readonly number[]): { bien: boolean; juste: boolean; texte: string } {
  const { genres, places } = planDesAllumettes(f)
  const lus = genres.map((genre, s) => {
    const bits = places.flatMap((p, i) => (p.s === s ? [occ[i]!] : []))
    if (genre === 'd') return lireChiffre(bits)
    if (genre === 'o') return bits[0] && bits[1] ? '+' : bits[0] ? '−' : null
    return bits[0] && bits[1] ? '=' : null
  })
  const bien = lus.every(x => x !== null)
  const texte = lus.map(x => (x === null ? '?' : x)).join(' ').replace(/(\d) (?=\d)/g, '$1')
  if (!bien) return { bien, juste: false, texte }
  const o = genres.indexOf('o'), e = genres.indexOf('e')
  const nombre = (de: number, a: number) => +lus.slice(de, a).join('')
  const [x, y, z] = [nombre(0, o), nombre(o + 1, e), nombre(e + 1, lus.length)] as [number, number, number]
  return { bien, juste: (lus[o] === '+' ? x + y : x - y) === z, texte }
}
const deplacees = (f: FicheDAllumettes, occ: readonly number[]) => occ.filter((b, i) => planDesAllumettes(f).occ[i] && !b).length

/** Tous les déplacements d’une allumette qui rendent l’égalité juste, et ceux qui la laissent bien formée mais fausse (les leurres). */
function corrections(f: FicheDAllumettes): { bonnes: { prend: number; pose: number }[]; leurres: number } {
  const { occ } = planDesAllumettes(f)
  const bonnes: { prend: number; pose: number }[] = []
  let leurres = 0
  occ.forEach((pleine, s) => {
    if (!pleine) return
    occ.forEach((autre, t) => {
      if (autre) return
      const apres = occ.map((b, i) => (i === s ? 0 : i === t ? 1 : b))
      const l = lireLEgalite(f, apres)
      if (l.bien && l.juste) bonnes.push({ prend: s, pose: t })
      else if (l.bien) leurres++
    })
  })
  return { bonnes, leurres }
}

const REFUS = 'Prends une allumette, puis pose-la sur une place libre.'

export const allumettes: Moule<FicheDAllumettes, EtatDAllumettes, CoupDAllumettes> = {
  cle: 'allumettes',
  nom: 'Les allumettes',
  socle: 'pose',
  unite: ['déplacement', 'déplacements'],
  depart: f => ({ occ: planDesAllumettes(f).occ.slice() }),
  coups: (_f, e) => e.occ.flatMap((b, de) => (b ? e.occ.flatMap((v, vers): CoupDAllumettes[] => (v ? [] : [{ deplace: [de, vers] }])) : [])),
  jouer(_f, e, coup) {
    // Le coup vient d’un téléphone : rien ne dit qu’il a la forme d’un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: REFUS }
    const d = (coup as { deplace?: unknown }).deplace
    if (!Array.isArray(d) || d.length !== 2) return { refus: REFUS }
    const [de, vers] = d as unknown[]
    const place = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < e.occ.length
    if (!place(de) || !place(vers)) return { refus: 'Il n’y a pas de place là.' }
    if (de === vers) return { refus: 'Pose-la ailleurs que là où tu l’as prise.' }
    if (!e.occ[de]) return { refus: 'Il n’y a rien à prendre ici.' }
    if (e.occ[vers]) return { refus: 'Cette place est prise.' }
    return { etat: { occ: e.occ.map((b, i) => (i === de ? 0 : i === vers ? 1 : b)) } }
  },
  // Une seule allumette a bougé : en poser une autre ailleurs puis rendre la première ne compte pas pour deux.
  fini(f, e) {
    if (deplacees(f, e.occ) !== 1) return null
    const l = lireLEgalite(f, e.occ)
    return l.bien && l.juste ? { gagne: true } : null
  },
  verifier(f): Verdict<CoupDAllumettes> {
    const { bonnes } = corrections(f)
    if (lireLEgalite(f, planDesAllumettes(f).occ).juste) return { ok: false, note: 'l’égalité est déjà juste' }
    if (!bonnes.length) return { ok: false, note: 'aucune correction' }
    if (bonnes.length > 1) return { ok: false, note: `${bonnes.length} corrections : une seule est promise` }
    return { ok: true, coups: 1, solution: [{ deplace: [bonnes[0]!.prend, bonnes[0]!.pose] }], note: 'une seule correction' }
  },
  /**
   * Le pas soufflé. L'égalité juste est celle d'un seul déplacement depuis le
   * départ (`corrections`, qui les essaie tous : quelques centaines de paires de
   * places, rien à garder) ; d'ici, on compte les places pleines qui devraient
   * être vides et les vides qui devraient être pleines. D'abord une allumette
   * égarée — posée sur une place vide au départ — remise à une place qu'on a
   * vidée : c'est défaire un déplacement qui n'était pas le bon. Sinon une
   * allumette de trop vers une place qui manque. Chaque pas en ôte une à chaque
   * compte : la partie soufflée de bout en bout finit. Une fiche à plusieurs
   * corrections (le juge n'en laisse entrer aucune) viserait la plus proche.
   */
  indice(f, e) {
    if (allumettes.fini(f, e)) return null
    const depart = planDesAllumettes(f).occ
    if (e.occ.length !== depart.length) return null
    const cibles = corrections(f).bonnes.map(({ prend, pose }) => depart.map((b, i) => (i === prend ? 0 : i === pose ? 1 : b)))
    if (!cibles.length) return null
    const ecart = (c: readonly number[]) => c.reduce((n, b, i) => n + (b !== e.occ[i] ? 1 : 0), 0)
    const cible = cibles.reduce((a, b) => (ecart(b) < ecart(a) ? b : a))
    const deTrop = e.occ.flatMap((b, i) => (b && !cible[i] ? [i] : []))
    const manque = e.occ.flatMap((b, i) => (!b && cible[i] ? [i] : []))
    const egaree = deTrop.find(i => !depart[i])
    const videe = manque.find(i => depart[i])
    if (egaree !== undefined && videe !== undefined) return { deplace: [egaree, videe] }
    return deTrop.length && manque.length ? { deplace: [deTrop[0]!, manque[0]!] } : null
  },
  /* Une égalité à un chiffre par terme, fausse, qui n’a qu’UNE correction par
     déplacement d’une allumette : le programme essaie tous les déplacements
     pour le prouver. Le niveau tient à la distance que parcourt l’allumette —
     dans un seul chiffre, jusqu’au signe, d’un chiffre à l’autre — puis au
     nombre de leurres, ces déplacements qui laissent des signes bien formés
     sans rendre l’égalité juste. */
  tirer(graine, niveau) {
    const hasard = alea(graine * 7919 + niveau * 104729)
    for (let essai = 0; essai < 6000; essai++) {
      const op = parmi(hasard, ['+', '−'])
      const [a, b, c] = [entier(hasard, 0, 9), entier(hasard, 0, 9), entier(hasard, 0, 9)]
      const ecrit = `${a}${op}${b}=${c}`
      const f = { moule: 'allumettes' } as FicheDAllumettes
      f.ecrit = ecrit
      if (lireLEgalite(f, planDesAllumettes(f).occ).juste) continue
      const { bonnes, leurres } = corrections(f)
      if (bonnes.length !== 1) continue
      const { places } = planDesAllumettes(f)
      const s = places[bonnes[0]!.prend]!, t = places[bonnes[0]!.pose]!
      const classe = s.s === t.s ? 1 : s.genre === 'o' || t.genre === 'o' ? 2 : leurres <= 6 ? 3 : leurres <= 9 ? 4 : 5
      if (classe !== niveau) continue
      const dit = ecrit.replace(/([+−=])/g, ' $1 ')
      return {
        id: `allumettes-${niveau}-${graine}`, moule: 'allumettes', niveau, tiree: true,
        titre: 'Une égalité boiteuse',
        source: 'Tirée par le programme, sur le modèle des jeux d’allumettes de Sophus Tromholt, Streichholzspiele, 1889',
        recit: [
          `J’ai aligné des allumettes : « ${dit} ».`,
          'Elle est fausse. Une seule allumette à déplacer, pas une de plus, et elle devient juste.',
        ],
        regle: 'Touche une allumette pour la prendre, puis une place en pointillé pour la poser.',
        ecrit,
      }
    }
    throw new Error(`Aucune égalité de niveau ${niveau} pour la graine ${graine}.`)
  },
}

/* ------------------------------------------------------------------ */

const TROMHOLT = 'Sophus Tromholt, Streichholzspiele, 1889 ; « Professor Hoffmann », Puzzles Old and New, 1893'
const REGLE = 'Touche une allumette pour la prendre, puis une place en pointillé pour la poser.'
// Les graines sont choisies une fois pour toutes : une fiche fixe ne change jamais d’égalité, même si le tirage évolue.
const garder = (id: string, graine: number, niveau: Niveau, titre: string): FicheDAllumettes => {
  const { tiree: _tiree, ...t } = allumettes.tirer!(graine, niveau)
  return { ...t, id, titre, source: `D’après ${TROMHOLT}`, regle: REGLE }
}
export const ALLUMETTES: readonly FicheDAllumettes[] = [
  garder('allumettes-a', 4, 1, 'Un chiffre à reprendre'),
  garder('allumettes-b', 3, 2, 'Le signe à changer'),
  garder('allumettes-c', 1, 3, 'D’un chiffre à l’autre'),
  garder('allumettes-d', 2, 4, 'L’allumette bien cachée'),
]
