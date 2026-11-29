// Le sarcophage caché, tel que le téléphone le voit : des types seulement. La
// cachette et le mensonge prévu ne vivent qu'au serveur
// (`server/src/core/secretsDuPuits/sarcophage.ts`).
import type { Fiche } from '../socle'

/** La fiche vue : la grille, le nombre de touches, et si le Sphinx peut mentir (il le dit dans son récit). */
export interface SarcophageVue extends Fiche {
  moule: 'sarcophage'
  large: number
  haut: number
  menteur: boolean
  coupsMax: number
}

/** Une dalle touchée, et à combien de pas le Sphinx dit que le sarcophage se trouve (0 : c'était la bonne). */
export interface ToucheDeSarcophage {
  c: number
  d: number
}
/** L'état vu : les dalles touchées et ce qu'on en a répondu. */
export interface SarcophageVu {
  touches: ToucheDeSarcophage[]
}
/** Le seul coup : toucher la dalle `touche` (rangée par rangée, de 0). */
export interface CoupDeSarcophage {
  touche: number
}
