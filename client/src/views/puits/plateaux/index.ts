import { PlateauDeCruches } from './Cruches'
import { PlateauDeTraversee } from './Traversee'
import type { Plateau } from './plateau'

/**
 * Le plateau de chaque moule, par sa clé. Un moule de plus entre ici avec son
 * plateau, et dans le catalogue avec sa règle (`shared/puits/catalogue.ts`) :
 * `puits-ecran.test.ts` refuse un moule du catalogue sans plateau.
 */
export const PLATEAUX: Readonly<Record<string, Plateau>> = {
  traversee: PlateauDeTraversee,
  cruches: PlateauDeCruches,
}

/** Le dessin de chaque moule, en neuf lignes de neuf points : son icône sur une corde, à l'atelier, au récit. */
export const GLYPHES: Readonly<Record<string, readonly string[]>> = {
  traversee: ['.........', '....#....', '....##...', '....###..', '....#....', '#########', '.#######.', '..#####..', '.........'],
  cruches: ['..#####..', '...###...', '..#####..', '.#######.', '.#######.', '.#######.', '.#######.', '..#####..', '.........'],
}
