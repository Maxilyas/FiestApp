// Les lettres qui valent des chiffres, vues du téléphone : l'addition telle
// qu'elle est écrite, et ce que le joueur a proposé — jamais ce que vaut chaque
// lettre (`server/src/core/secretsDuPuits/cryptarithme.ts`). Rien d'ici ne juge
// une proposition : dire si elle tient, même dans le plateau, serait la réponse
// sans l'essai qu'elle coûte.
import type { Fiche } from '../socle'

/** La fiche telle que le téléphone la voit : les termes et la somme, en lettres. */
export interface CryptarithmeVue extends Fiche {
  moule: 'cryptarithme'
  mots: readonly string[]
  somme: string
}
/** Ce que chaque lettre vaut, selon le joueur. */
export type ValeursProposees = Readonly<Record<string, number>>
/** L'état tel qu'il le voit : la proposition qu'il vient de faire, s'il en a fait une. */
export interface CryptarithmeVu {
  tour: number
  propose?: ValeursProposees
}
/** Le seul vrai coup : une valeur pour chaque lettre, et on vérifie. Poser un chiffre, en libérer un ne sont que des gestes de brouillon. */
export interface CoupDeCryptarithme {
  valeurs: ValeursProposees
}

/** Les lettres dans l'ordre où l'œil les rencontre, de haut en bas puis de gauche à droite. */
export const lettresDe = (f: Pick<CryptarithmeVue, 'mots' | 'somme'>): string[] => [...new Set([...f.mots, f.somme].join(''))]
/** Les lettres qui commencent un nombre : aucune ne vaut zéro. */
export const tetes = (f: Pick<CryptarithmeVue, 'mots' | 'somme'>): Set<string> => new Set([...f.mots, f.somme].map(m => m[0]!))
