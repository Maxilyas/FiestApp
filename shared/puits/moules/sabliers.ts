// Les sabliers : mesurer une durée qu'aucun sablier ne mesure, avec deux
// sabliers qui n'en mesurent pas d'autre. Les cousins des cruches — on retourne
// au lieu de verser —, posés dans les mêmes recueils depuis le XIXe siècle :
// l'œuf de quinze minutes et les sabliers de sept et de onze. Tout l'art est
// dans ce qu'on a le droit de préparer avant de dire « je commence ».
//
// Le temps n'est pas réel : on retourne, ou on laisse couler jusqu'à ce qu'un
// sablier se vide — on ne sait rien d'un sablier à mi-course. Une fiche donne
// `sabliers` (la durée de chacun, en minutes) et `cible` (la durée à mesurer).
import { pluriel, type Fiche, type Moule, type Niveau } from '../socle'

export interface FicheDeSabliers extends Fiche {
  moule: 'sabliers'
  /** La durée de chaque sablier, en minutes. */
  sabliers: readonly number[]
  /** La durée à mesurer, entre « Je commence » et « C’est maintenant ». */
  cible: number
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
      ...(coule(e) ? [{ attend: true as const }] : []),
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
