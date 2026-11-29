// Les menteurs, côté téléphone : ce qu'il voit d'une énigme où quelqu'un a fait
// quelque chose, où chacun parle, et où une loi dit comment ils mentent. Des
// types, et de quoi mettre une parole en mots — rien du coupable : il vit au
// serveur (`server/src/core/secretsDuPuits/menteurs.ts`).
import type { Fiche } from '../socle'

/** La loi des menteurs : « chacun dit une vérité et un mensonge », « un seul dit vrai », « un seul ment ». */
export type LoiDesMenteurs = 'mixte' | 'un-vrai' | 'un-ment'

/** Ce que dit un suspect : « ce n'est pas i » (ou « pas moi »), « c'est i », ou « i ment ». Un seul des trois champs. */
export interface ParoleDeMenteur {
  nie?: number
  accuse?: number
  ment?: number
}

/** La fiche telle que le téléphone la voit : les suspects, ce qu'ils disent, la question — pas le coupable. */
export interface MenteursVue extends Fiche {
  moule: 'menteurs'
  gens: string[]
  loi: LoiDesMenteurs
  /** Pour chacun, ce qu'il dit : une phrase, ou deux sous « une vérité et un mensonge ». */
  paroles: ParoleDeMenteur[][]
  question: string
}
/** L'état tel que le téléphone le voit : qui il a accusé, une fois qu'il l'a fait. */
export interface MenteursVu { accuse: number | null }
export interface CoupDeMenteurs { accuse: number }

export const LOIS_DES_MENTEURS: Readonly<Record<LoiDesMenteurs, string>> = {
  mixte: 'Chacun dit une vérité et un mensonge.',
  'un-vrai': 'Un seul dit vrai.',
  'un-ment': 'Un seul ment.',
}

/** Une parole en mots : « Ce n’est pas moi », « C’est Ouni », « Iry ment ». */
export function paroleDeMenteur(f: Pick<MenteursVue, 'gens'>, i: number, d: ParoleDeMenteur): string {
  if (d.nie !== undefined) return d.nie === i ? 'Ce n’est pas moi.' : `Ce n’est pas ${f.gens[d.nie]}.`
  if (d.accuse !== undefined) return `C’est ${f.gens[d.accuse]}.`
  return `${f.gens[d.ment ?? 0]} ment.`
}
