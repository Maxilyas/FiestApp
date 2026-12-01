// Le catalogue des énigmes à livre ouvert : celles dont tout se voit sur le
// plateau. Leur règle est ici, dans `shared/`, parce que le téléphone les joue
// sans attendre le serveur — qui rejoue ensuite la partie pour la juger.
//
// Les énigmes à secret (une sonde, une preuve, une lettre) n'y sont pas : leur
// fiche porte la réponse, et vivra au serveur seulement.
// Un moule de plus s'ajoute en une ligne ici, son plateau et son dessin dans
// `client/src/views/puits/plateaux/` — et il passe d'abord le banc d'essai
// (`server/scripts/puits-moules.ts`).
import type { Fiche, MouleQuelconque, Niveau } from './socle'
import { allumettes, ALLUMETTES } from './moules/allumettes'
import { ariane, ARIANE } from './moules/ariane'
import { astres, ASTRES } from './moules/astres'
import { blocs, BLOCS } from './moules/blocs'
import { cailloux, CAILLOUX } from './moules/cailloux'
import { carre, CARRES } from './moules/carre'
import { compte, COMPTES } from './moules/compte'
import { cruches, CRUCHES } from './moules/cruches'
import { dalles, DALLES } from './moules/dalles'
import { damier, DAMIER } from './moules/damier'
import { dessins, DESSINS } from './moules/dessins'
import { echiquier, ECHIQUIER } from './moules/echiquier'
import { gardiens, GARDIENS } from './moules/gardiens'
import { glisser, GLISSER } from './moules/glisser'
import { grenouilles, GRENOUILLES } from './moules/grenouilles'
import { jarres, JARRES } from './moules/jarres'
import { lampes, LAMPES } from './moules/lampes'
import { minotaure, MINOTAURE } from './moules/minotaure'
import { sabliers, SABLIERS } from './moules/sabliers'
import { scarabee, SCARABEE } from './moules/scarabee'
import { tablette, TABLETTE } from './moules/tablette'
import { trait, TRAITS } from './moules/trait'
import { traversee, TRAVERSEES } from './moules/traversee'

// L'ordre est celui de l'atelier, socle par socle : les chemins, les poses, les duels.
// Les blocs du tombeau et les dessins cachés n'ont pas d'énigme écrite : le Sphinx les invente toutes (la revue du
// 29 novembre 2026) ; le labyrinthe du Minotaure et le scarabée non plus (le 30 novembre 2026), ni les gardiens, les
// jarres, le compte est bon, le jour et la nuit et le fil d'Ariane (le 1er décembre 2026).
export const MOULES_OUVERTS: Readonly<Record<string, MouleQuelconque>> = { traversee, cruches, lampes, sabliers, grenouilles, glisser, blocs, minotaure, gardiens, scarabee, jarres, compte, echiquier, damier, carre, trait, allumettes, dessins, astres, ariane, dalles, cailloux, tablette }
export const FICHES_OUVERTES: readonly Fiche[] = [...TRAVERSEES, ...CRUCHES, ...LAMPES, ...SABLIERS, ...GRENOUILLES, ...GLISSER, ...BLOCS, ...MINOTAURE, ...GARDIENS, ...SCARABEE, ...JARRES, ...COMPTES, ...ECHIQUIER, ...DAMIER, ...CARRES, ...TRAITS, ...ALLUMETTES, ...DESSINS, ...ASTRES, ...ARIANE, ...DALLES, ...CAILLOUX, ...TABLETTE]

/**
 * Ce qui refait une énigme : le nom d'une fiche écrite, ou la graine d'une
 * énigme tirée. C'est tout ce qu'une partie retient de son énigme — une énigme
 * tirée ne se garde nulle part, elle se retire à l'identique.
 */
export type Corde = { id: string } | { moule: string; graine: number; niveau: Niveau }

const PAR_ID = new Map(FICHES_OUVERTES.map(f => [f.id, f]))
/** L'énigme à livre ouvert que cette corde désigne, ou rien : le téléphone et le serveur la refont de la même façon. */
export function ficheOuverte(c: Corde): Fiche | null {
  if ('id' in c) return PAR_ID.get(c.id) ?? null
  const m = MOULES_OUVERTS[c.moule]
  return m?.tirer ? m.tirer(c.graine, c.niveau) : null
}
