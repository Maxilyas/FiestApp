import { PlateauDAllumettes } from './Allumettes'
import { PlateauDAriane } from './Ariane'
import { PlateauDAstres } from './Astres'
import { PlateauDeBalance } from './Balance'
import { PlateauDeBlocs } from './Blocs'
import { PlateauDeCadenas } from './Cadenas'
import { PlateauDeCailloux } from './Cailloux'
import { PlateauDeCarre } from './Carre'
import { PlateauDeChiffre } from './Chiffre'
import { PlateauDeCode } from './Code'
import { PlateauDuCompte } from './Compte'
import { PlateauDeCruches } from './Cruches'
import { PlateauDeCryptarithme } from './Cryptarithme'
import { PlateauDeDalles } from './Dalles'
import { PlateauDeDamier } from './Damier'
import { PlateauDeDessins } from './Dessins'
import { PlateauDeDevinette } from './Devinette'
import { PlateauDEchiquier } from './Echiquier'
import { PlateauDesGardiens } from './Gardiens'
import { PlateauDeGlisser } from './Glisser'
import { PlateauDeGrenouilles } from './Grenouilles'
import { PlateauDeGrille } from './Grille'
import { PlateauDeJarres } from './Jarres'
import { PlateauDeLampes } from './Lampes'
import { PlateauDeMenteurs } from './Menteurs'
import { PlateauDuMinotaure } from './Minotaure'
import { PlateauDePieges } from './Pieges'
import { PlateauDeRayons } from './Rayons'
import { PlateauDeSabliers } from './Sabliers'
import { PlateauDeSarcophage } from './Sarcophage'
import { PlateauDuScarabee } from './Scarabee'
import { PlateauDeSorite } from './Sorite'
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
  blocs: PlateauDeBlocs,
  minotaure: PlateauDuMinotaure,
  gardiens: PlateauDesGardiens,
  scarabee: PlateauDuScarabee,
  jarres: PlateauDeJarres,
  compte: PlateauDuCompte,
  echiquier: PlateauDEchiquier,
  damier: PlateauDeDamier,
  carre: PlateauDeCarre,
  trait: PlateauDeTrait,
  allumettes: PlateauDAllumettes,
  dessins: PlateauDeDessins,
  astres: PlateauDAstres,
  ariane: PlateauDAriane,
  dalles: PlateauDeDalles,
  cailloux: PlateauDeCailloux,
  tablette: PlateauDeTablette,
  code: PlateauDeCode,
  sarcophage: PlateauDeSarcophage,
  rayons: PlateauDeRayons,
  pieges: PlateauDePieges,
  menteurs: PlateauDeMenteurs,
  sorite: PlateauDeSorite,
  grille: PlateauDeGrille,
  cadenas: PlateauDeCadenas,
  balance: PlateauDeBalance,
  chiffre: PlateauDeChiffre,
  cryptarithme: PlateauDeCryptarithme,
  devinette: PlateauDeDevinette,
}

/**
 * Les catégories dont la récompense est ce que l'énigme cache — le dessin d'une grille noircie : à la fin d'une énigme
 * résolue, leur plateau figé prend la place du dessin de la catégorie. Sinon, le dessin révélé ne restait à l'écran
 * que le temps de l'envoi au serveur.
 */
export const MONTRES_A_LA_FIN: ReadonlySet<string> = new Set(['dessins'])
