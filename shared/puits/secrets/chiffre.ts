// Les messages chiffrés, vus du téléphone : ce qui est chiffré, et de quoi le
// lire — jamais le clair, le dernier mot ni le cran de César (ils vivent dans
// `server/src/core/secretsDuPuits/chiffre.ts`). Les outils d'ici ne dépendent
// que du texte chiffré et d'un réglage que le joueur choisit lui-même : les
// donner au plateau ne révèle rien, c'est l'énigme qui est de s'en servir.
import type { Fiche } from '../socle'

export type ChiffreDeMessage = 'miroir' | 'nombres' | 'cesar' | 'polybe'

/** Un mot chiffré : une chaîne (miroir, César), ou la liste de ses nombres (A = 1) ou de ses paires (Polybe). L’apostrophe ne se chiffre jamais. */
export type MotChiffre = string | readonly (string | number)[]

/** La fiche telle que le téléphone la voit : le message chiffré, et la façon dont il l’est. */
export interface ChiffreVue extends Fiche {
  moule: 'chiffre'
  chiffre: ChiffreDeMessage
  mots: readonly MotChiffre[]
}
/** L’état tel qu’il le voit : la réponse qu’il vient de donner, s’il en a donné une. */
export interface ChiffreVu {
  tour: number
  propose?: string
}
/** Le seul vrai coup : le dernier mot du proverbe. Tourner la molette, retourner, parcourir ne sont que des gestes d’écran. */
export interface CoupDeChiffre {
  repond: string
}

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
/** Le carré de Polybe : vingt-cinq cases, une seule pour I et J. */
export const CARRE_DE_POLYBE: readonly string[] = ['ABCDE', 'FGHIK', 'LMNOP', 'QRSTU', 'VWXYZ']
export const APOSTROPHE = '’'

/** Une lettre avancée de `k` rangs (reculée si `k` est négatif) ; ce qui n’est pas une lettre ne bouge pas. */
export function decaler(mot: string, k: number): string {
  return [...mot].map(c => {
    const i = ALPHABET.indexOf(c)
    return i < 0 ? c : ALPHABET[(((i + k) % 26) + 26) % 26]!
  }).join('')
}

/** Les lettres d’un message en nombres ou en paires, sans les apostrophes : le curseur les parcourt une à une. */
export const lettresDuMessage = (mots: readonly MotChiffre[]): (string | number)[] => mots.flatMap(m => (typeof m === 'string' ? [] : m.filter(x => x !== APOSTROPHE)))

/** Le rang d’une lettre (A = 1), ou rien hors de 1 à 26. */
export const lettreDeRang = (rang: number | string): string | null => (Number.isInteger(rang) && (rang as number) >= 1 && (rang as number) <= 26 ? ALPHABET[(rang as number) - 1]! : null)
/** La lettre d’une paire « ligne, colonne » du carré de Polybe. */
export function lettreDePaire(paire: number | string): string | null {
  const t = String(paire)
  const ligne = Number(t[0]), colonne = Number(t[1])
  if (t.length !== 2 || !(ligne >= 1 && ligne <= 5) || !(colonne >= 1 && colonne <= 5)) return null
  return CARRE_DE_POLYBE[ligne - 1]![colonne - 1]!
}

/** Un message en nombres ou en paires, lu lettre à lettre : « ? » pour un signe qui n’en est pas un. */
export function lireLesSignes(chiffre: ChiffreDeMessage, mot: readonly (string | number)[]): string {
  return mot.map(x => (x === APOSTROPHE ? x : ((chiffre === 'polybe' ? lettreDePaire(x) : lettreDeRang(x)) ?? '?'))).join('')
}
