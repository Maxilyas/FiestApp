// L'exemple des rayons : une chambre aux joyaux visibles, et ce que fait un rayon dans chacune de ses cinq scènes.
//
// Les premiers retours de la production, le 5 décembre 2026 : « J'ai pas compris comment fonctionnaient les gemmes, un
// exemple concret pourrait aider. » La règle tenait en une phrase du récit — bu, détourné, renvoyé —, et rien ne la
// montrait : au jeu, les joyaux sont cachés, et l'on ne voit d'un rayon que son entrée et sa sortie.
//
// Des données, pas une règle : chaque scène écrit ses joyaux, son entrée, ce que le rayon devient et les dalles qu'il
// traverse. La règle reste au serveur (`server/src/core/secretsDuPuits/rayons.ts`), et `puits-ecran.test.ts` compare
// chaque scène à ce qu'il en dit (`suivre`, `trajetDe`) : un exemple qui montrerait autre chose que le jeu rougit.
// Cette chambre n'est celle d'aucune partie — rien d'une vraie cachette ne passe par ici.
import type { IssueDUnRayon } from '../../../../../shared/puits/secrets/rayons'

/** Le côté de la chambre de l'exemple : celui du premier niveau. */
export const COTE_DE_L_EXEMPLE = 4

export interface SceneDeRayons {
  /** Ce que le Sphinx en dit : deux lignes de sa boîte au plus. */
  dit: string
  /** Les dalles qui portent un joyau, comptées rangée par rangée, de 0 — visibles, ici. */
  joyaux: readonly number[]
  /** L'ouverture par où le rayon entre (`entreesDe`). */
  entree: number
  issue: IssueDUnRayon
  /** Les dalles qu'il traverse, dans l'ordre : celle où il rebrousse chemin y revient. */
  trajet: readonly number[]
}

export const SCENES_DE_RAYONS: readonly SceneDeRayons[] = [
  { dit: 'Rien sur sa route : le rayon traverse, et ressort en face.', joyaux: [4, 9], entree: 3, issue: 11, trajet: [3, 7, 11, 15] },
  { dit: 'Un joyau droit devant : il le *boit*. Rien ne ressort.', joyaux: [9, 15], entree: 1, issue: 'absorbe', trajet: [1, 5] },
  { dit: 'Un joyau frôlé en biais : il *tourne*, loin de lui.', joyaux: [10, 15], entree: 13, issue: 1, trajet: [4, 5, 1] },
  { dit: 'Pris entre deux joyaux, il fait demi-tour : *renvoyé*.', joyaux: [2, 10], entree: 13, issue: 'revenu', trajet: [4, 5, 4] },
  { dit: 'Un joyau tapi au bord, en biais : *renvoyé* sans entrer.', joyaux: [1, 14], entree: 0, issue: 'revenu', trajet: [] },
]
