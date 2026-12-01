// Les pièges du tombeau, tels que le téléphone les voit : des types seulement.
// Où dorment les pièges ne vit qu'au serveur (`server/src/core/secretsDuPuits/pieges.ts`).
import type { Fiche } from '../socle'

/** La fiche vue : la salle (`large` colonnes, `haut` rangées), combien de pièges y dorment, et les essais pour descendre. */
export interface PiegesVue extends Fiche {
  moule: 'pieges'
  large: number
  haut: number
  pieges: number
  essais: number
}
/**
 * L'état vu : pour chaque dalle, rangée par rangée, le nombre de pièges des huit dalles qui l'entourent si elle est
 * ouverte, `null` sinon. `tour` compte les départs : après un piège, la salle change, et les marques d'avant n'ont plus
 * cours.
 */
export interface PiegesVu {
  nombres: (number | null)[]
  tour: number
}
/** Ouvrir une dalle (rangée par rangée, de 0) — ou, soufflé par le Sphinx, l'ouvrir à ta place : une dalle sûre. */
export type CoupDePieges = { ouvre: number } | { souffle: true }
