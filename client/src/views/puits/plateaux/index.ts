import { PlateauDAllumettes } from './Allumettes'
import { PlateauDeCailloux } from './Cailloux'
import { PlateauDeCarre } from './Carre'
import { PlateauDeCruches } from './Cruches'
import { PlateauDeDalles } from './Dalles'
import { PlateauDeDamier } from './Damier'
import { PlateauDEchiquier } from './Echiquier'
import { PlateauDeGlisser } from './Glisser'
import { PlateauDeGrenouilles } from './Grenouilles'
import { PlateauDeLampes } from './Lampes'
import { PlateauDeSabliers } from './Sabliers'
import { PlateauDeTablette } from './Tablette'
import { PlateauDeTrait } from './Trait'
import { PlateauDeTraversee } from './Traversee'
import type { Plateau } from './plateau'

export { GLYPHES } from './glyphes'

/**
 * Le plateau de chaque moule, par sa clé. Un moule de plus entre ici avec son
 * plateau, dans `glyphes.tsx` avec son dessin, et dans le catalogue avec sa
 * règle (`shared/puits/catalogue.ts`) : `puits-ecran.test.ts` refuse un moule
 * du catalogue sans plateau ni dessin.
 */
export const PLATEAUX: Readonly<Record<string, Plateau>> = {
  traversee: PlateauDeTraversee,
  cruches: PlateauDeCruches,
  lampes: PlateauDeLampes,
  sabliers: PlateauDeSabliers,
  grenouilles: PlateauDeGrenouilles,
  glisser: PlateauDeGlisser,
  echiquier: PlateauDEchiquier,
  damier: PlateauDeDamier,
  carre: PlateauDeCarre,
  trait: PlateauDeTrait,
  allumettes: PlateauDAllumettes,
  dalles: PlateauDeDalles,
  cailloux: PlateauDeCailloux,
  tablette: PlateauDeTablette,
}
