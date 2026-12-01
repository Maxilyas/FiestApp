// Les cadenas, tels que le téléphone les voit : les indices et de quoi les dire.
// La combinaison ne vit qu'au serveur (`server/src/core/secretsDuPuits/cadenas.ts`).
import type { Fiche } from '../socle'

/** Un indice : une combinaison essayée, et ce que le cadenas en dit — combien de chiffres justes à leur place, et ailleurs. */
export interface IndiceDeCadenas {
  tente: number[]
  places: number
  ailleurs: number
}
export interface CadenasVue extends Fiche {
  moule: 'cadenas'
  /** Combien de molettes : trois ou quatre. */
  chiffres: number
  indices: IndiceDeCadenas[]
  essais: number
}
/** La combinaison qu'il a essayée, une fois qu'il l'a fait. */
export interface CadenasVu { propose: number[] | null }
export interface CoupDeCadenas { ouvre: number[] }

const EN_LETTRES = ['Aucun', 'Un', 'Deux', 'Trois', 'Quatre']

/**
 * Ce que dit un indice, comme sur le papier qu'on se passe : « Un chiffre juste et bien placé », « Deux chiffres justes,
 * mais mal placés », « Rien de juste ». Les deux à la fois se disent l'un après l'autre.
 */
export function texteDIndice(i: Pick<IndiceDeCadenas, 'places' | 'ailleurs'>): string {
  if (!i.places && !i.ailleurs) return 'Rien de juste.'
  const juste = (n: number) => `${EN_LETTRES[n] ?? n} chiffre${n > 1 ? 's' : ''} juste${n > 1 ? 's' : ''}`
  if (!i.ailleurs) return `${juste(i.places)} et bien placé${i.places > 1 ? 's' : ''}.`
  if (!i.places) return `${juste(i.ailleurs)}, mais mal placé${i.ailleurs > 1 ? 's' : ''}.`
  return `${juste(i.places)} et bien placé${i.places > 1 ? 's' : ''} ; ${(EN_LETTRES[i.ailleurs] ?? String(i.ailleurs)).toLowerCase()} autre${i.ailleurs > 1 ? 's' : ''} juste${i.ailleurs > 1 ? 's' : ''}, mais mal placé${i.ailleurs > 1 ? 's' : ''}.`
}
