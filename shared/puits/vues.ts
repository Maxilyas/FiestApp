// Ce que la page du puits reçoit du serveur. Des types seulement : les lire ne
// fait venir ni le socle ni une énigme.
import type { Corde } from './catalogue'
import type { Fiche, Geste, Niveau, Socle } from './socle'

/** Une énigme telle que le puits ou l'atelier la propose : de quoi lire sa corde, pas de quoi la jouer. */
export interface EnigmeProposee {
  corde: Corde
  /** Son nom de code, qu'elle soit écrite ou tirée. */
  enigme: string
  moule: string
  titre: string
  niveau: Niveau
  source: string
  /** De combien de paliers elle fait descendre, prise au puits. */
  chute: number
}

/** Un moule, pour ranger l'atelier : sa catégorie, son socle, et s'il tire des énigmes sans fin. */
export interface MouleDuPuits {
  cle: string
  nom: string
  socle: Socle
  tire: boolean
}

/** Ce qu'il a fait d'une énigme écrite : résolue (ses meilleures étoiles) ou ensablée. */
export type EnigmeFaite = { e: 'or'; etoiles: 1 | 2 | 3 } | { e: 'sable' }

/** D'où vient une partie : une corde du puits fait descendre, l'atelier non. */
export type OrigineDUnePartie = 'puits' | 'atelier'

/**
 * Une énigme à secret telle que le téléphone la tient : ce que le serveur lui en
 * montre, et rien d'autre. Il n'en a ni la règle ni la réponse — chaque coup
 * part au serveur, qui rend cette vue refaite.
 */
export interface VueDuSecret {
  /** Sa fiche sans son secret : de quoi la raconter et dessiner son plateau. */
  fiche: Fiche
  /** L'état montré : ce qu'il a joué, ce que le Sphinx a répondu. */
  etat: unknown
  /** Ce que l'en-tête compte, dit par le serveur (`compteurDe`). */
  compteur: { nombre: string; mots: string }
}

/** Une partie en cours : son énigme, le hasard du Sphinx, et ses gestes — tout ce qu'il faut pour la rejouer. */
export interface PartieDuPuits {
  id: string
  corde: Corde
  enigme: string
  origine: OrigineDUnePartie
  graine: number
  gestes: Geste[]
  /** Une énigme à secret : sa vue, à la place de la règle que le téléphone n'a pas. */
  secret?: VueDuSecret
}

export interface PageDuPuits {
  /** Les paliers descendus : la somme des chutes de ses énigmes résolues au puits. */
  profondeur: number
  /** Les trois cordes de son palier. */
  cordes: EnigmeProposee[]
  /** Chaque énigme écrite, pour l'atelier. */
  atelier: EnigmeProposee[]
  moules: MouleDuPuits[]
  faites: Record<string, EnigmeFaite>
  /** La partie laissée en route, s'il en a une. */
  partie: PartieDuPuits | null
  /** Qui a descellé le puits en tenant ses douze maîtres, et quand ; rien s'il a été ouvert à la main. */
  ouvertPar: { nom: string | null; le: number } | null
}

/** Ce que la route de la page répond quand elle est fermée pour lui : scellée — ses maîtres, et combien il en faut — ou en maintenance. */
export interface PuitsFerme {
  fermee: 'bientot' | 'maintenance'
  maitres?: number
  pour?: number
}

/** Ce que rend un envoi de gestes : combien le serveur en a gardé, et la fin de la partie s'il y en a une. */
export interface IssueDesGestes {
  /** Les gestes que le serveur tient désormais, depuis le début de la partie. */
  gestes: number
  /** Un geste refusé : la règle dit pourquoi, et rien de ce qui le suivait n'est gardé. */
  refus?: string
  fin?: FinDUnePartie
  /** Une énigme à secret : sa vue après ces gestes. */
  secret?: VueDuSecret
  /** Une énigme à secret : la phrase d'une défaite que ces gestes viennent de coûter — l'énigme repart, ou s'ensable. */
  perdu?: string
}
export interface FinDUnePartie {
  issue: 'gagnee' | 'ensablee'
  etoiles?: 1 | 2 | 3
  /** Les paliers descendus par cette partie. */
  chute: number
  profondeur: number
  /** Une énigme à secret : la phrase de sa victoire, que le téléphone ne sait pas compter. */
  bilan?: string
  /** Une énigme à secret : ce qui se révèle une fois finie, pas à pas — sa réponse et son pourquoi. */
  revele?: readonly string[]
}

/** Ce que l'accueil dit du puits, lu en mémoire : rien tant qu'il n'a pas ouvert sa page sur ce serveur. */
export interface PuitsDAccueil {
  profondeur: number
  /** Le titre de l'énigme laissée en route. */
  enCours?: string
}

/** Ce que le serveur retient d'une partie au plus : au-delà, on recommence l'énigme. */
export const GESTES_MAX = 600
