import type { ReactNode } from 'react'
import { ExempleDeRayons } from './Rayons'
import { SCENES_DE_RAYONS } from './rayons'

/**
 * « Montre-moi » : l'exemple joué d'un genre, pas à pas — une scène à l'écran, une réplique du Sphinx, un toucher pour
 * la suivante. Il montre **la règle en action**, jamais une énigme du puits ni sa solution : une situation fabriquée
 * pour lui, où se voit ce que le jeu cache.
 */
export interface Exemple {
  /** Ce que le Sphinx dit à chaque pas : deux lignes de sa boîte au plus. */
  pas: readonly string[]
  /** Ce qu'il dit en rendant la main, à la place de « À toi. » : ce qui change entre l'exemple et le jeu. */
  aToi: string
  Scene: (props: { pas: number }) => ReactNode
}

/**
 * L'exemple de chaque genre qui en a un, par la clé de son moule. Les rayons d'abord (le 5 décembre 2026) : le genre
 * que les joueurs ont dit ne pas comprendre. Un genre de plus y entre avec sa scène ; la page le propose alors d'elle-même
 * à la première énigme du genre, et à chaque « Relire » (`PuitsApp.tsx`).
 */
export const EXEMPLES: Readonly<Record<string, Exemple>> = {
  rayons: { pas: SCENES_DE_RAYONS.map(s => s.dit), aToi: 'À toi : ici, mes joyaux sont cachés.', Scene: ExempleDeRayons },
}
