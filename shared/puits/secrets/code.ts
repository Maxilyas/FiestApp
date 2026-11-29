// Le code, tel que le téléphone le voit : des types, et deux fonctions pures qui
// ne révèlent rien. Le code caché, lui, ne vit qu'au serveur
// (`server/src/core/secretsDuPuits/code.ts`) : ni la fiche vue ni l'état vu n'en
// portent le moindre signe.
import type { Fiche } from '../socle'

/** La fiche vue : de quoi raconter l'énigme et dessiner le plateau. */
export interface CodeVue extends Fiche {
  moule: 'code'
  /** La longueur du code. */
  cases: number
  /** Parmi combien de signes. */
  glyphes: number
  /** Un signe peut-il revenir ? */
  repete: boolean
  coupsMax: number
}

/** Une proposition et la réponse du Sphinx : combien de signes à leur place, combien dans le code mais ailleurs. */
export interface EssaiDeCode {
  code: number[]
  places: number
  ailleurs: number
}
/** L'état vu : ce qu'on a proposé, ce que le Sphinx a répondu. */
export interface CodeVu {
  essais: EssaiDeCode[]
}
/** Le seul coup : une suite de signes, la longueur du code. */
export interface CoupDeCode {
  propose: number[]
}

/** Chaque signe a sa forme ET sa couleur : qui confond le rouge et le vert lit encore un losange et un triangle. */
export const SIGNES_DU_CODE: readonly { nom: string; teinte: string }[] = [
  { nom: 'soleil', teinte: '#f0c24b' },
  { nom: 'lune', teinte: '#8fb1d8' },
  { nom: 'étoile', teinte: '#f3ece2' },
  { nom: 'losange', teinte: '#e06c6c' },
  { nom: 'triangle', teinte: '#8fc48a' },
  { nom: 'anneau', teinte: '#c79be0' },
]

/** Ce que dit le Sphinx d'une proposition, en mots — pour l'oreille d'un lecteur d'écran. */
export function reponseDuCode(places: number, ailleurs: number): string {
  if (!places && !ailleurs) return 'Rien : aucun de ces signes n’est dans mon code.'
  const a = places ? (places > 1 ? `${places} à leur place` : 'Un seul à sa place') : 'Aucun à sa place'
  const b = ailleurs ? (ailleurs > 1 ? `${ailleurs} ailleurs` : 'un ailleurs') : 'aucun ailleurs'
  return `${a}, ${b}.`
}
