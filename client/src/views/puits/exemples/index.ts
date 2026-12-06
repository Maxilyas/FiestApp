import { createElement, type ReactNode } from 'react'
import type { Fiche } from '../../../../../shared/puits/socle'
import type { FicheDesGardiens } from '../../../../../shared/puits/moules/gardiens'
import { ExempleDesGardiens } from './Gardiens'
import { ORDRE_DES_SCENES, SCENES_DES_GARDIENS, scenesDeLaSalle, type SceneDesGardiens } from './gardiens'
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
  /** Ce qu'il demande avant de montrer, quand « Je te montre sur un exemple ? » ne dit pas ce qu'on va voir. */
  question?: string
  Scene: (props: { pas: number }) => ReactNode
}

/** L'exemple des gardiens, pour ces scènes-là : une salle n'en montre que les siennes. */
const exempleDesGardiens = (scenes: readonly SceneDesGardiens[]): Exemple => ({
  pas: scenes.map(s => SCENES_DES_GARDIENS[s].dit),
  aToi: 'À toi : ici, tu ne vois que leur nez.',
  question: 'Je te montre qui garde cette salle ?',
  Scene: ({ pas }) => createElement(ExempleDesGardiens, { scene: scenes[Math.min(pas, scenes.length - 1)]! }),
})

/**
 * L'exemple de chaque genre qui en a un, par la clé de son moule — en entier. Les rayons d'abord (le 5 décembre 2026) :
 * le genre que les joueurs ont dit ne pas comprendre ; les gardiens du noir ensuite (le 6), une scène par gardien. Un
 * genre de plus y entre avec sa scène ; ce que la page en propose pour une énigme se demande à `exempleDe`.
 */
export const EXEMPLES: Readonly<Record<string, Exemple>> = {
  rayons: { pas: SCENES_DE_RAYONS.map(s => s.dit), aToi: 'À toi : ici, mes joyaux sont cachés.', Scene: ExempleDeRayons },
  gardiens: exempleDesGardiens(ORDRE_DES_SCENES),
}

/** Sous quel nom un téléphone retient qu'une scène des gardiens lui a été proposée. */
const cleDeLaScene = (s: SceneDesGardiens): string => `gardiens:${s}`

/**
 * L'exemple à proposer pour cette énigme, et sous quelles clés le retenir (`quizz.puits.exemples`) — ou null s'il n'y
 * a rien à montrer. Un genre le propose **une fois**, à sa première énigme sur ce téléphone, puis à qui relit le récit
 * (`relu`). Les gardiens, eux, se proposent **gardien par gardien** : seulement dans le noir — une salle de toujours
 * dit tout à l'écran —, et seulement ceux que la salle montre et que ce téléphone n'a pas encore vus ; « Relire » les
 * ramène tous. Une salle qui amène la girouette n'a pas à remontrer le rondier.
 */
export function exempleDe(cle: string, fiche: Fiche, offerts: readonly string[], relu: boolean): { exemple: Exemple; cles: readonly string[] } | null {
  const entier = EXEMPLES[cle]
  if (!entier) return null
  if (cle !== 'gardiens') return relu || !offerts.includes(cle) ? { exemple: entier, cles: [cle] } : null
  const scenes = scenesDeLaSalle(fiche as FicheDesGardiens)
  const aMontrer = relu ? scenes : scenes.filter(s => !offerts.includes(cleDeLaScene(s)))
  return aMontrer.length ? { exemple: exempleDesGardiens(aMontrer), cles: aMontrer.map(cleDeLaScene) } : null
}
