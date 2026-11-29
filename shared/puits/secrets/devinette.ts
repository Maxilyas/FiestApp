// Les devinettes, vues du téléphone : ce que la page reçoit d'une devinette —
// ses vers, sa famille, la forme de sa réponse quand le Sphinx en a soufflé —,
// jamais sa réponse, ce qui brûle, ni son pourquoi (`server/src/core/secretsDuPuits/devinette.ts`).
// Des types et des noms seulement : rien ici ne juge une réponse.
import type { Fiche } from '../socle'

/**
 * Les familles des devinettes, dans l'ordre où l'atelier les range : toutes
 * écrites par des humains, chacune tirée d'un livre ou d'une tradition qu'elle
 * cite (le souhait du propriétaire du 29 novembre 2026 : « des centaines
 * uniquement réalisées par des humains », « catégorisées dans la catégorie »).
 */
export const FAMILLES_DES_DEVINETTES = {
  populaire: { nom: 'Les devinettes des veillées', dit: 'Notées dans les campagnes de France.' },
  monde: { nom: 'Les devinettes du monde', dit: 'D’autres langues, d’autres veillées.' },
  charade: { nom: 'Les charades', dit: 'Mon premier, mon second, mon tout.' },
  enigme: { nom: 'Les énigmes en vers', dit: 'Des poètes et des almanachs d’autrefois.' },
  antique: { nom: 'Les énigmes anciennes', dit: 'De l’Antiquité au Moyen Âge.' },
} as const
export type FamilleDeDevinette = keyof typeof FAMILLES_DES_DEVINETTES
export const ORDRE_DES_FAMILLES = Object.keys(FAMILLES_DES_DEVINETTES) as FamilleDeDevinette[]

/** Une devinette telle que le téléphone la reçoit : de quoi la lire et y répondre. */
export interface DevinetteVue extends Fiche {
  moule: 'devinette'
  famille: FamilleDeDevinette
  /** L'énigme elle-même, ligne après ligne, telle qu'on la lit. */
  vers: readonly string[]
}

/** Ce que le Sphinx a soufflé de la réponse : chaque lettre, montrée ou tue (`null`) ; une espace ou un trait d'union se montrent. */
export type FormeDeLaReponse = readonly (string | null)[]

/** L'état vu : la réponse donnée (le temps qu'on la juge), et la forme soufflée. */
export interface DevinetteVu {
  tour: number
  propose?: string
  forme?: FormeDeLaReponse
}

/** Un coup : une réponse tapée, ou un pas soufflé (`souffle`, que le serveur compte comme un indice). */
export type CoupDeDevinette = { repond: string } | { souffle: true }
