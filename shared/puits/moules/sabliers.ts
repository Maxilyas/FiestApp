// Les sabliers : mesurer une durée qu'aucun sablier ne mesure, avec deux
// sabliers qui n'en mesurent pas d'autre. Les cousins des cruches — on retourne
// au lieu de verser —, posés dans les mêmes recueils depuis le XIXe siècle :
// l'œuf de quinze minutes et les sabliers de sept et de onze. Tout l'art est
// dans ce qu'on a le droit de préparer avant de dire « je commence ».
//
// Le temps n'est pas réel : on retourne, ou on laisse couler jusqu'à ce qu'un
// sablier se vide — on ne sait rien d'un sablier à mi-course. Une fiche donne
// `sabliers` (la durée de chacun, en minutes) et `cible` (la durée à mesurer).
//
// Le moule en tire aussi sans fin : deux sabliers, une durée — et il ne garde
// que celles qui demandent une idée, au nombre de gestes que la profondeur veut.
// Plus bas, la règle change (le 1er décembre 2026) : pas de préparation — le
// sable ne coule qu'après « Je commence », et l'idée qu'on avait apprise, faire
// couler un sablier avant de partir, ne sert plus.
import { alea, melanger, parmi, pluriel, type Fiche, type Moule, type Niveau } from '../socle'

export interface FicheDeSabliers extends Fiche {
  moule: 'sabliers'
  /** La durée de chaque sablier, en minutes. */
  sabliers: readonly number[]
  /** La durée à mesurer, entre « Je commence » et « C’est maintenant ». */
  cible: number
  /** Le sable ne coule qu'après « Je commence » : on retourne, mais on ne laisse pas couler avant. */
  sansPreparation?: boolean
}
export interface EtatDeSabliers {
  /** Le sable encore en haut de chaque sablier, en minutes : un sablier coule dès qu'il en a, et rien ne peut le contredire. */
  haut: number[]
  /** Les minutes écoulées depuis « Je commence ». */
  t: number
  parti: boolean
  dit: boolean
}
export type CoupDeSabliers = { retourne: number[] } | { attend: true } | { commence: true } | { maintenant: true }

export const minutes = (n: number): string => pluriel(n, 'minute')
/** Un sablier coule-t-il ? Sans sable qui coule, rien ne dit quand s'arrêter d'attendre. */
export const coule = (e: EtatDeSabliers): boolean => e.haut.some(x => x > 0)

// Toutes les façons de retourner au même instant : un sablier, l'autre, ou les deux d'un seul geste.
const LOTS = new Map<number, number[][]>()
function lots(n: number): number[][] {
  let l = LOTS.get(n)
  if (!l) {
    l = Array.from({ length: 2 ** n - 1 }, (_, k) => Array.from({ length: n }, (_, i) => i).filter(i => ((k + 1) >> i) & 1))
    LOTS.set(n, l)
  }
  return l
}

export const sabliers: Moule<FicheDeSabliers, EtatDeSabliers, CoupDeSabliers> = {
  cle: 'sabliers',
  nom: 'Les sabliers',
  socle: 'chemin',
  unite: ['geste', 'gestes'],
  depart: f => ({ haut: f.sabliers.map(() => 0), t: 0, parti: false, dit: false }),
  // Avant « je commence », le temps ne se compte pas : deux préparations qui laissent le même sable sont la même.
  signature: e => e.haut.join(',') + (e.parti ? `|${e.t}` : '') + (e.dit ? '!' : ''),
  jauge: (f, e) => (e.parti ? `${e.t} min sur ${f.cible}` : null),
  coups(f, e) {
    if (e.dit) return []
    return [
      ...lots(f.sabliers.length).map(l => ({ retourne: l })),
      ...(coule(e) && (e.parti || !f.sansPreparation) ? [{ attend: true as const }] : []),
      e.parti ? { maintenant: true as const } : { commence: true as const },
    ]
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Touche un sablier pour le retourner.' }
    if (e.dit) return { refus: 'Tu as déjà dit « maintenant ».' }
    const c = coup as unknown as Record<string, unknown>
    if ('retourne' in c) {
      const r = c.retourne
      if (!Array.isArray(r) || !r.length || r.length > f.sabliers.length || r.some(i => !Number.isInteger(i) || i < 0 || i >= f.sabliers.length)) {
        return { refus: 'Touche un sablier pour le retourner.' }
      }
      if (new Set(r).size !== r.length) return { refus: 'Un sablier ne se retourne qu’une fois à la fois.' }
      return { etat: { ...e, haut: e.haut.map((x, i) => (r.includes(i) ? f.sabliers[i]! - x : x)) } }
    }
    if (c.attend === true) {
      // Sans sable qui coule, rien ne dirait quand s'arrêter d'attendre : le temps ne se lit que sur un sablier qui se vide.
      if (!coule(e)) return { refus: 'Aucun sablier ne coule : rien ne te dirait quand t’arrêter.' }
      if (f.sansPreparation && !e.parti) return { refus: 'Pas de préparation : dis « Je commence », le sable ne coule qu’ensuite.' }
      const dt = Math.min(...e.haut.filter(x => x > 0))
      return { etat: { ...e, haut: e.haut.map(x => Math.max(0, x - dt)), t: e.t + (e.parti ? dt : 0) } }
    }
    if (c.commence === true) return e.parti ? { refus: 'Tu as déjà commencé.' } : { etat: { ...e, parti: true, t: 0 } }
    if (c.maintenant === true) return e.parti ? { etat: { ...e, dit: true } } : { refus: 'Dis d’abord « Je commence ».' }
    return { refus: 'Touche un sablier pour le retourner.' }
  },
  fini(f, e) {
    if (e.dit && e.t === f.cible) return { gagne: true }
    if (e.dit) return { perdu: e.t ? `Trop tôt : il ne s’est écoulé que ${minutes(e.t)}.` : 'Trop tôt : pas un grain n’a coulé depuis ton départ.' }
    // Passé la cible, plus rien ne rattrape le compte : autant le dire tout de suite.
    if (e.parti && e.t > f.cible) return { perdu: `Trop tard : ${minutes(e.t)} ont passé, il en fallait ${f.cible}.` }
    return null
  },
  tirer(graine, niveau) {
    const hasard = alea(graine)
    const [min, max] = GESTES_DES_SABLIERS[niveau]
    const sans = niveau >= SANS_PREPARATION_DES_LE_NIVEAU
    for (const [a, b] of melanger(hasard, PAIRES)) {
      const gestes = carte(a, b, sans)
      // Sans préparation, seulement les durées que la préparation aurait raccourcies : celles où l'idée qu'on avait
      // apprise ne sert plus, et où il en faut une autre.
      const avec = sans ? carte(a, b) : gestes
      const cibles = [...gestes.keys()]
        .filter(t => t > 0 && t < a + b && !boutABout(a, b, t) && gestes.get(t)! >= min && gestes.get(t)! <= max && !ECRITES.has(`sabliers-${a}-${b}-${t}`))
        .filter(t => !sans || (avec.get(t) ?? Infinity) < gestes.get(t)!)
        .sort((x, y) => x - y)
      if (cibles.length) return tiree(a, b, parmi(hasard, cibles), niveau, hasard, sans)
    }
    // Chaque niveau du barème a des dizaines d'énigmes (`puits-enigmes.test.ts` les tire) : ce repli ne sert qu'à ne jamais lever.
    return tiree(3, 5, 4, niveau, hasard)
  },
}

/* ------------------------------------------------------------------ */
/* Le tirage                                                           */
/* ------------------------------------------------------------------ */

/**
 * Le niveau où la règle change (le 1er décembre 2026, le choix du propriétaire : « une fois que l'on connaît la logique
 * d'une énigme, est-ce que la faire plus difficile change quelque chose ? ») : plus de préparation. On retourne, mais le
 * sable ne coule qu'après « Je commence » — l'idée des niveaux d'avant, faire couler un sablier avant de partir, ne sert
 * plus, et le tirage ne garde que les durées qu'elle aurait raccourcies.
 */
export const SANS_PREPARATION_DES_LE_NIVEAU: Niveau = 4

/** Combien de gestes demande une énigme tirée, niveau par niveau : un choix de produit, mesuré par le parcours. */
export const GESTES_DES_SABLIERS: Record<Niveau, readonly [number, number]> = { 1: [5, 7], 2: [8, 10], 3: [11, 13], 4: [14, 17], 5: [18, 27] }

// Deux sabliers, de deux à quinze minutes. Pas trois : le plateau en pose deux côte à côte sur un téléphone de 360 pixels,
// le troisième passerait à la ligne et la salle défilerait.
const PAIRES: readonly (readonly [number, number])[] = Array.from({ length: 14 }, (_, i) => i + 2).flatMap(a => Array.from({ length: 15 - a }, (_, j) => [a, a + 1 + j] as const))

/**
 * L'énigme est fade quand la durée se mesure en mettant bout à bout des sabliers pleins — trois fois le petit, puis le
 * grand — : elle se trouve sans réfléchir, le tirage l'écarte. Et la cible reste sous la somme des deux sabliers :
 * au-delà, le chemin ne s'allonge que de retournements répétés, il n'en devient pas plus fin.
 */
function boutABout(a: number, b: number, t: number): boolean {
  for (let x = 0; x * a <= t; x++) if ((t - x * a) % b === 0) return true
  return false
}

// Les gestes du plus court chemin vers chaque durée, pour une paire : un seul parcours sert toutes les cibles, parce que
// le temps ne fait que croître — un chemin vers sept minutes ne passe jamais par huit. Fait une fois par paire, avec la
// règle même du moule (`coups`, `jouer`, `signature`), pour qu'il compte comme `plusCourt` comptera.
// Une carte par paire et par règle : sans préparation, le même parcours, sous la règle qui refuse de laisser couler avant.
const CARTES = new Map<string, Map<number, number>>()
function carte(a: number, b: number, sansPreparation = false): Map<number, number> {
  let gestes = CARTES.get(`${a}-${b}-${sansPreparation}`)
  if (gestes) return gestes
  gestes = new Map()
  const borne = a + b
  const f = { ...fiche(a, b, borne, 1, '', '', []), ...(sansPreparation && { sansPreparation }) }
  const depart = sabliers.depart(f, 0)
  const vus = new Set([sabliers.signature!(depart)])
  for (let bord = [depart], d = 0; bord.length; d++) {
    const suivant: EtatDeSabliers[] = []
    for (const e of bord) {
      // Un « C’est maintenant ! » de plus, et la durée est dite.
      if (e.parti && !gestes.has(e.t)) gestes.set(e.t, d + 1)
      for (const coup of sabliers.coups!(f, e)) {
        if ('maintenant' in coup) continue
        const r = sabliers.jouer(f, e, coup).etat
        if (!r || (r.parti && r.t > borne)) continue
        const s = sabliers.signature!(r)
        if (!vus.has(s)) { vus.add(s); suivant.push(r) }
      }
    }
    bord = suivant
  }
  CARTES.set(`${a}-${b}-${sansPreparation}`, gestes)
  return gestes
}

// Ce que le Sphinx demande de mesurer, et pour quoi : une durée nue, ou un rite du temple.
const DEMANDES: readonly ((a: number, b: number, c: number) => string)[] = [
  (a, b, c) => `Deux sabliers : l’un dure ${minutes(a)}, l’autre ${minutes(b)}. Il m’en faut ${minutes(c)}, pas une de plus.`,
  (a, b, c) => `Le pain des prêtres lève en ${minutes(c)}, ni plus ni moins. Sur l’autel, deux sabliers : ${minutes(a)} et ${minutes(b)}.`,
  (a, b, c) => `L’encens doit brûler ${minutes(c)} devant ma statue. Je te prête deux sabliers, de ${minutes(a)} et de ${minutes(b)}.`,
  (a, b, c) => `Le gong du temple sonne dans ${minutes(c)} exactement, et c’est toi qui le frappes. Tu n’as que deux sabliers : ${minutes(a)} et ${minutes(b)}.`,
]
const tiree = (a: number, b: number, c: number, niveau: Niveau, hasard: () => number, sansPreparation = false): FicheDeSabliers => {
  const f = fiche(a, b, c, niveau, `${minutes(c)}, avec ${a} et ${b}`, 'Tirée par le programme, sur le modèle des problèmes de sabliers (tradition, XIXe siècle)', [parmi(hasard, DEMANDES)(a, b, c)])
  if (!sansPreparation) return { ...f, tiree: true }
  return {
    ...f,
    id: `${f.id}-sans`, tiree: true, sansPreparation: true,
    titre: `${minutes(c)}, sans préparer`,
    recit: [f.recit[0]!, 'Mais pas de préparation : tu peux les retourner avant de partir, le sable ne coulera qu’après « Je commence ».', f.recit[2]!],
    regle: 'Touche un sablier pour le retourner. Rien ne coule avant « Je commence ».',
  }
}

/* ------------------------------------------------------------------ */

const fiche = (a: number, b: number, cible: number, niveau: Niveau, titre: string, source: string, recit: readonly string[]): FicheDeSabliers => ({
  id: `sabliers-${a}-${b}-${cible}`, moule: 'sabliers', niveau, titre, source,
  recit: [...recit, 'Retourne-les quand tu veux, autant que tu veux.', 'Dis « Je commence », puis « C’est maintenant ! » : je compterai le temps passé entre les deux.'],
  regle: 'Touche un sablier pour le retourner. Le temps ne passe que lorsque tu laisses couler.',
  sabliers: [a, b], cible,
})

export const SABLIERS: readonly FicheDeSabliers[] = [
  fiche(3, 5, 7, 2, 'Les deux sabliers', 'Tradition, XIXe siècle : les problèmes de sabliers, cousins de ceux des cruches',
    ['Deux sabliers : l’un dure trois minutes, l’autre cinq. Il m’en faut sept, pas une de plus.']),
  fiche(4, 7, 9, 3, 'Neuf minutes', 'Tradition, XIXe siècle : les sabliers de quatre et de sept minutes',
    ['Un sablier de quatre minutes, un autre de sept. Mesure-m’en neuf, exactement.']),
  fiche(7, 11, 15, 4, 'L’œuf de quinze minutes', 'Tradition : l’œuf à cuire quinze minutes avec les sabliers de sept et de onze',
    ['Un œuf d’ibis doit cuire quinze minutes. Je n’ai que deux sabliers : sept minutes et onze.']),
]
// Un tirage ne refait pas une énigme écrite : sa solution, montrée après la langue au chat, dirait celle de l'atelier.
const ECRITES = new Set(SABLIERS.map(f => f.id))
