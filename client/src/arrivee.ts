import { aLaDemande } from './aLaDemande'
import { INVASION_PEINTE } from './components/invasion-peinte'
import type { InvasionEnVue } from '../../shared/invasion'

// L'arrivée des Amnésiens, ce que l'accueil en sait sans la faire venir : si
// elle se joue, et de quoi la charger. Léger, comme `sphinx.ts` : l'accueil
// d'un profil l'importe, et l'accueil anonyme avec lui. L'animation — son code,
// sa feuille, ses dix poses peintes — ne part qu'à la demande (`lArrivee`),
// quand elle va se jouer : l'accueil ne l'attend pas et ne grossit pas.

/** Ce que l'accueil sait au moment de décider. */
export interface AvantLArrivee {
  /** L'Invasion de l'accueil (`ProfilDAccueil.invasion`) : absente hors de ses jours, et pour un invité sans profil. */
  invasion: InvasionEnVue | undefined
  /** L'épingle de l'Invasion est sur l'accueil : c'est elle qui aspire l'application ; sans elle, rien à aspirer. */
  epingle: boolean
  /** Les soirées où il joue déjà (« Revenir chez Hugo ») : on revient là pour retourner jouer. */
  soireesEnCours: number
  /** Les missions sont lues : tant qu'elles ne le sont pas, on ne sait pas si le Sphinx passe. */
  missionsLues: boolean
  /** Le Sphinx surgit sur cet accueil. */
  sphinx: boolean
  /** La carte de la fêtée d'un Grand Prix attend d'être lue. */
  fete: boolean
  /** Des annonces de l'administrateur pas encore vues sur ce téléphone — un cadeau, un merci. */
  annonces: number
  /** Une fenêtre déjà ouverte par-dessus l'accueil : sa carte, « Rejoindre une soirée ». */
  fenetre: boolean
}

/**
 * Se joue-t-elle ? Une fois par saison et par profil, à la première ouverture
 * de l'accueil pendant la saison ouverte — le serveur la retient
 * (`arriveeVue`), pas le téléphone. Jamais pour un invité sans profil ni hors
 * de la saison ; jamais par-dessus une soirée, le Sphinx, la fête d'un Grand
 * Prix, une annonce qu'il n'a pas lue ou une fenêtre ouverte : seulement sur
 * l'accueil au repos — sinon elle attend l'accueil suivant. Et seulement ses
 * poses livrées (`INVASION_PEINTE.arrivee`) : sans elles, rien à jouer.
 */
export function arriveeAJouer(a: AvantLArrivee, posesLivrees: boolean = !!INVASION_PEINTE?.arrivee): boolean {
  if (!posesLivrees || !a.invasion?.ouverte || a.invasion.arriveeVue) return false
  if (!a.epingle || !a.missionsLues) return false
  return a.soireesEnCours === 0 && !a.sphinx && !a.fete && a.annonces === 0 && !a.fenetre
}

/**
 * L'animation, à la demande : son code et sa feuille ensemble (`components/arrivee.css`). Jamais importée par un
 * composant : rendue dans Node, une feuille ferait échouer l'import. Ses images partent quand elle se monte.
 */
export const lArrivee = aLaDemande(() => Promise.all([import('./components/ArriveeDesAmnesiens'), import('./components/arrivee.css')]).then(([m]) => m))
