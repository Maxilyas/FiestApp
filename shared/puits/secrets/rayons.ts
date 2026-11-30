// Les rayons, tels que le téléphone les voit : des types, et la façon de nommer
// une entrée de la chambre. Où dorment les joyaux ne vit qu'au serveur
// (`server/src/core/secretsDuPuits/rayons.ts`).
import type { Fiche } from '../socle'

/** La fiche vue : la chambre (`cote` cases de côté), combien de joyaux y dorment, et combien de rayons on a. */
export interface RayonsVue extends Fiche {
  moule: 'rayons'
  cote: number
  joyaux: number
  coupsMax: number
}

/**
 * Ce qu'un rayon a fait : absorbé par un joyau qu'il a frappé de face, revenu par où il était entré, ou ressorti
 * ailleurs — par l'entrée qu'on nomme.
 */
export type IssueDUnRayon = 'absorbe' | 'revenu' | number
export interface RayonLance {
  entree: number
  issue: IssueDUnRayon
}
/** L'état vu : les rayons lancés et ce qu'ils ont fait. `tour` compte les départs : un brouillon d'un tour d'avant n'a plus cours. */
export interface RayonsVu {
  rayons: RayonLance[]
  tour: number
}
/** Lancer un rayon par une entrée, ou dire où dorment les joyaux (leurs cases, rangée par rangée, de 0). */
export type CoupDeRayons = { rayon: number } | { conclut: number[] }

/**
 * Les entrées d'une chambre de `cote` cases, dans leur ordre : le haut de gauche à droite, la droite de haut en bas, le
 * bas de gauche à droite, la gauche de haut en bas.
 */
export const entreesDe = (cote: number): number => cote * 4
/** Où est une entrée : son bord, et son rang le long de ce bord. */
export function bordDe(cote: number, entree: number): { bord: 'haut' | 'droite' | 'bas' | 'gauche'; rang: number } {
  const bords = ['haut', 'droite', 'bas', 'gauche'] as const
  return { bord: bords[Math.floor(entree / cote)]!, rang: entree % cote }
}
/** Une entrée dite en mots : « en haut, colonne b », « à droite, rangée 3 ». */
export function entreeEnMots(cote: number, entree: number): string {
  const { bord, rang } = bordDe(cote, entree)
  const colonne = 'abcdefgh'[rang] ?? String(rang + 1)
  return bord === 'haut' ? `en haut, colonne ${colonne}` : bord === 'bas' ? `en bas, colonne ${colonne}` : bord === 'droite' ? `à droite, rangée ${rang + 1}` : `à gauche, rangée ${rang + 1}`
}
/** Une case dite comme aux échecs : « b3 ». */
export const caseEnMots = (cote: number, c: number): string => `${'abcdefgh'[c % cote] ?? ''}${Math.floor(c / cote) + 1}`
