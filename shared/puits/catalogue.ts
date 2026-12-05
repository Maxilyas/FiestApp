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
// Chaque genre a ses énigmes écrites depuis le 5 décembre 2026 : les neuf que le Sphinx inventait seul — les blocs du
// tombeau et les dessins cachés (la revue du 29 novembre 2026), le labyrinthe du Minotaure et le scarabée (le 30), les
// gardiens, les jarres, le compte est bon, le jour et la nuit et le fil d'Ariane (le 1er décembre) — en gardent trois
// chacun au Livre, écrites en dur.
export const MOULES_OUVERTS: Readonly<Record<string, MouleQuelconque>> = { traversee, cruches, lampes, sabliers, grenouilles, glisser, blocs, minotaure, gardiens, scarabee, jarres, compte, echiquier, damier, carre, trait, allumettes, dessins, astres, ariane, dalles, cailloux, tablette }
export const FICHES_OUVERTES: readonly Fiche[] = [...TRAVERSEES, ...CRUCHES, ...LAMPES, ...SABLIERS, ...GRENOUILLES, ...GLISSER, ...BLOCS, ...MINOTAURE, ...GARDIENS, ...SCARABEE, ...JARRES, ...COMPTES, ...ECHIQUIER, ...DAMIER, ...CARRES, ...TRAITS, ...ALLUMETTES, ...DESSINS, ...ASTRES, ...ARIANE, ...DALLES, ...CAILLOUX, ...TABLETTE]

/**
 * Ce qui refait une énigme : le nom d'une fiche écrite, ou la graine d'une
 * énigme tirée. C'est tout ce qu'une partie retient de son énigme — une énigme
 * tirée ne se garde nulle part, elle se retire à l'identique.
 */
export type Corde = ({ id: string } | { moule: string; graine: number; niveau: Niveau }) & {
  /**
   * Les règles sous lesquelles la partie a commencé (`REGLES_DU_PUITS`) : celles que sa page savait jouer. Sans elles,
   * les règles d'avant — une partie en route, ou commencée par une page ouverte avant la mise en ligne, se rejoue comme
   * elle a commencé, au téléphone comme au serveur.
   */
  regles?: number
}

/**
 * Les règles que ce code sait jouer, qu'une page dit en commençant une partie (`POST /api/puits/parties`, `regles`) et
 * que le serveur écrit dans sa corde. Une règle qui change ce qu'un rejeu conclut — la riposte du Sphinx, un départ, un
 * tirage — prend un numéro de plus, et se lit de la corde : changée en place, une partie en route ne se rejouait plus
 * (« Le puits ne compte pas comme toi »), et une page ouverte avant la mise en ligne jouait une autre partie que le
 * serveur. 2, le 5 décembre 2026 : le Sphinx d'un duel peut se tromper (`REGLES_DU_SPHINX_FAILLIBLE`).
 */
export const REGLES_DU_PUITS = 2
/** Depuis ces règles, le Sphinx d'un duel peut se tromper aux petits niveaux (`riposteDuSphinx`, `shared/puits/socle.ts`). */
export const REGLES_DU_SPHINX_FAILLIBLE = 2

const PAR_ID = new Map(FICHES_OUVERTES.map(f => [f.id, f]))
// Un duel sous les règles du Sphinx faillible : une copie de sa fiche, une seule par fiche — elle garde ses caches
// (un verdict, une solution se retrouvent par la fiche même), et la fiche écrite ne change jamais.
const FAILLIBLES = new WeakMap<Fiche, Fiche>()
/** La fiche telle que la partie la joue, sous les règles de sa corde : aujourd'hui, un duel où le Sphinx peut se tromper. */
function sousSesRegles(f: Fiche, regles: number | undefined): Fiche {
  if ((regles ?? 1) < REGLES_DU_SPHINX_FAILLIBLE || !MOULES_OUVERTS[f.moule]?.riposte) return f
  let copie = FAILLIBLES.get(f)
  if (!copie) FAILLIBLES.set(f, (copie = { ...f, faillible: true }))
  return copie
}
/** L'énigme à livre ouvert que cette corde désigne, ou rien : le téléphone et le serveur la refont de la même façon, sous les mêmes règles. */
export function ficheOuverte(c: Corde): Fiche | null {
  const m = 'id' in c ? null : MOULES_OUVERTS[c.moule]
  const f = 'id' in c ? PAR_ID.get(c.id) ?? null : m?.tirer ? m.tirer(c.graine, c.niveau) : null
  return f && sousSesRegles(f, c.regles)
}
