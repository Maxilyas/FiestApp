// Ce que la page du puits reçoit du serveur. Des types seulement : les lire ne
// fait venir ni le socle ni une énigme.
import type { LigneDuDefi } from '../campagne'
import type { DivinDescendu } from '../divins'
import type { Corde } from './catalogue'
import type { EnigmeFaite, GainsDuPuits } from './gains'
import type { Fiche, Geste, Niveau, Socle, SorteDeCorde } from './socle'

/** Une énigme telle que le puits ou l'atelier la propose : de quoi lire sa corde, pas de quoi la jouer. */
export interface EnigmeProposee {
  /** Sa corde ; celle d'une énigme écrite porte le même nom qu'`enigme`. */
  corde: Corde
  /**
   * Le nom sous lequel la page la connaît, qu'elle soit écrite ou tirée : son nom de code pour une énigme à livre
   * ouvert — le téléphone a sa fiche —, une clé opaque pour une énigme à secret, dont le nom ne quitte pas le serveur
   * (`nomAuTelephone`). La page ne fait que le renvoyer.
   */
  enigme: string
  moule: string
  titre: string
  niveau: Niveau
  source: string
  /**
   * De combien de paliers elle fait descendre : prise au puits, la chute de sa corde ; dans la liste de l'atelier, ce
   * qu'une énigme écrite y vaut la première fois qu'on la trouve (`CHUTE_DE_L_ATELIER`) — la page ne le montre qu'à
   * celles qu'il n'a jamais faites (`PageDuPuits.faites`).
   */
  chute: number
  /** Sa famille dans son moule, quand il en a (`MouleDuPuits.familles`). */
  famille?: string
}

/** Un moule, pour ranger l'atelier : sa catégorie, son socle, s'il tire des énigmes sans fin, et ses familles. */
export interface MouleDuPuits {
  cle: string
  nom: string
  socle: Socle
  /** Ce qu'on y fait, pour les cordes : à deviner, à déduire, à manœuvrer (`sorteDeCorde`). */
  sorte: SorteDeCorde
  tire: boolean
  /** Ses familles, dans l'ordre de l'atelier : l'atelier range ses énigmes écrites sous elles. */
  familles?: readonly { cle: string; nom: string; dit: string }[]
}

export type { EnigmeFaite } from './gains'

/**
 * D'où vient une partie : une corde du puits, ou l'atelier. Ce qu'elle ferait descendre ne se lit pas d'ici
 * (`PartieDuPuits.chute`) : depuis le 5 décembre 2026, une énigme écrite de l'atelier fait descendre aussi, une fois.
 */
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
  /** Le Sphinx y souffle (`MouleASecret.souffle`) : combien de pas au plus, et combien il en a déjà soufflé. */
  souffle?: { max: number; deja: number }
}

/** Une partie en cours : son énigme, le hasard du Sphinx, et ses gestes — tout ce qu'il faut pour la rejouer. */
export interface PartieDuPuits {
  id: string
  corde: Corde
  /** Le nom que la page connaît à son énigme (`EnigmeProposee.enigme`). */
  enigme: string
  origine: OrigineDUnePartie
  /**
   * De combien de paliers elle ferait descendre, trouvée dans ses essais : la chute d'une corde de son palier, un palier
   * pour une énigme écrite jamais faite, rien sinon. La page y lit s'il faut compter « les essais pour descendre » ;
   * absente d'un serveur d'avant le 5 décembre 2026, elle le lit de l'origine.
   */
  chute?: number
  graine: number
  /** Ses gestes, tels que le serveur les garde : l'essai en cours, sous un report en tête s'il a tassé les précédents (`tasser`). */
  gestes: Geste[]
  /** Une énigme à secret : sa vue, à la place de la règle que le téléphone n'a pas. */
  secret?: VueDuSecret
}

/**
 * Une énigme laissée en route : de quoi la nommer et la rouvrir. Ses gestes
 * restent au serveur — on quitte une énigme pour en faire une autre sans rien
 * perdre de la première, et sans que sa solution se montre (le souhait du
 * propriétaire du 29 novembre 2026).
 */
export interface EnigmeEnRoute {
  /** Sa partie : `commencer({ partie })` la rouvre où elle en était. */
  partie: string
  enigme: string
  moule: string
  titre: string
  niveau: Niveau
  /** `puits` : une corde de son palier d'aujourd'hui, qui fera descendre de toute sa chute ; sinon elle se finit comme à l'atelier. */
  origine: OrigineDUnePartie
  /** Combien de gestes elle compte déjà, depuis son départ (`compteDe`). */
  gestes: number
}

/** La corde que le Sphinx invente : une énigme tirée au niveau du palier. Son moule ne se dit pas — c'est sa surprise. */
export interface CordeDuSphinx {
  /** Le nom que la page connaît à l'énigme qu'elle ouvrirait (`EnigmeProposee.enigme`) : de quoi la reconnaître parmi celles en route. */
  enigme: string
  niveau: Niveau
  chute: number
}

export interface PageDuPuits {
  /** Les paliers descendus : la somme des chutes de ses cordes résolues, et un palier par énigme écrite trouvée à l'atelier. */
  profondeur: number
  /**
   * Les paliers que ses énigmes écrites déjà trouvées viennent de lui rendre : celles d'avant le 5 décembre 2026, quand
   * l'atelier ne faisait pas descendre, créditées une fois. Dit par la seule lecture qui les crédite — le Sphinx
   * l'annonce.
   */
  rattrape?: number
  /** Les trois cordes de son palier. */
  cordes: EnigmeProposee[]
  /** La quatrième : « Le Sphinx en invente une ». Rien si aucun moule n'en tire. */
  inventee: CordeDuSphinx | null
  /** Chaque énigme écrite, pour l'atelier. */
  atelier: EnigmeProposee[]
  moules: MouleDuPuits[]
  /** Ses énigmes écrites faites, chacune sous le nom que la page lui connaît (`EnigmeProposee.enigme`). */
  faites: Record<string, EnigmeFaite>
  /** Les énigmes laissées en route, la dernière commencée d'abord. */
  enRoute: EnigmeEnRoute[]
  /** Qui a descellé le puits en tenant ses douze maîtres, et quand ; rien s'il a été ouvert à la main. */
  ouvertPar: { nom: string | null; le: number } | null
  /** Le prochain palier qui ouvre quelque chose, et quoi (`prochainPalier`, `shared/puits/prochain.ts`) : la margelle l'annonce. */
  prochain?: ProchainPalier
}

/** Ce qu'un palier ouvre : un fond de carte, un thème, un avatar légendaire, une gerbe, ou un trophée (et son métal). */
export interface CadeauDuPalier {
  sorte: 'fond' | 'theme' | 'legendaire' | 'gerbe' | 'trophee'
  nom: string
  metal?: 1 | 2 | 3
}

/** Le prochain palier qui ouvre quelque chose, plus bas que sa profondeur, et ce qu'il ouvre. */
export interface ProchainPalier {
  palier: number
  cadeaux: CadeauDuPalier[]
}

const SORTES_COURTES: Record<CadeauDuPalier['sorte'], string> = {
  fond: 'un fond de carte',
  theme: 'un thème',
  legendaire: 'un légendaire',
  gerbe: 'une gerbe',
  trophee: 'un trophée',
}
const METAUX = ['de bronze', 'd’argent', 'd’or'] as const

/**
 * Ce que la margelle en dit, dans la ligne de sa profondeur (`Margelle`) : sa sorte s'il n'y a qu'un cadeau, leur nombre
 * sinon — « un fond de carte au palier 650 », « 3 récompenses au palier 250 ». Une ligne de 360 de large : le détail,
 * c'est le Sphinx qui le dit (`phrasesDuProchain`).
 */
export function ditLeProchain(p: ProchainPalier): string {
  const quoi = p.cadeaux.length === 1 ? SORTES_COURTES[p.cadeaux[0]!.sorte] : `${p.cadeaux.length} récompenses`
  return `${quoi} au palier ${p.palier}`
}

/** Ce que le Sphinx en dit, une réplique par cadeau — deux lignes de sa boîte au plus chacune. */
export function phrasesDuProchain(p: ProchainPalier): string[] {
  return p.cadeaux.map((c, i) => {
    const sorte = c.sorte === 'trophee' && c.metal ? `un trophée ${METAUX[c.metal - 1]}` : c.sorte === 'legendaire' ? 'un avatar légendaire' : SORTES_COURTES[c.sorte]
    return `${i === 0 ? `Au palier *${p.palier}* : ` : 'Et '}*${c.nom}*, ${sorte}.`
  })
}

/** Ce que la route de la page répond quand elle est fermée pour lui : scellée — ses maîtres, et combien il en faut — ou en maintenance. */
export interface PuitsFerme {
  fermee: 'bientot' | 'maintenance'
  maitres?: number
  pour?: number
}

/** Ce que rend un envoi de gestes : combien le serveur en a gardé, et la fin de la partie s'il y en a une. */
export interface IssueDesGestes {
  /** Les gestes que le serveur tient désormais, comptés depuis le début de la partie (`compteDe`) — ceux qu'il a tassés compris. */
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
  /**
   * Une énigme qui aurait fait descendre — une corde de son palier, une énigme écrite jamais faite —, trouvée au-delà de
   * ses essais : elle est résolue, mais on reste au palier — l'écran de fin le dit, au lieu de « Tu descends »
   * (`peutDescendre`, le 30 novembre 2026).
   */
  horsDesEssais?: true
  /**
   * La dernière énigme écrite de son genre vient d'être résolue (`genreFini`, `shared/puits/socle.ts`) : le Sphinx y
   * invente désormais à l'atelier, et la fin le dit — sans quoi le verrou s'ouvrait en silence (le 5 décembre 2026).
   */
  genreFini?: true
  /** Une énigme à secret : la phrase de sa victoire, que le téléphone ne sait pas compter. */
  bilan?: string
  /** Une énigme à secret : ce qui se révèle une fois finie, pas à pas — sa réponse et son pourquoi. */
  revele?: readonly string[]
  /** Ce que cette partie vient de rapporter ; rien quand elle ne rapporte rien. */
  gains?: GainsDuPuits
  /** Les Divins qu'elle vient de faire descendre, racontés à leur seul porteur — à part de ses trophées (invariant 21). */
  divins?: DivinDescendu[]
  /** Son pouce sur cette énigme, s'il en a déjà levé ou baissé un : l'écran de fin le montre pressé (`POST …/pouce`). */
  pouce?: Pouce
}

/**
 * Ce qu'une énigme lui a fait (le souhait du propriétaire du 29 novembre 2026) : un pouce levé, un pouce baissé. Une
 * seule voix par profil et par énigme écrite — par genre pour une énigme inventée, il y en a sans fin —, qu'il change
 * ou retire ; le QG les compte énigme par énigme et genre par genre.
 */
export type Pouce = 'haut' | 'bas'

/** Ce que rend « Ma réponse était juste ? » : la réponse que le serveur a retrouvée dans la partie, telle qu'il la garde. */
export interface ReponseContestee {
  contestee: string
}

/**
 * Combien de réponses un profil peut contester par jour de Paris : une contestation se relit à la main au QG, et un
 * joueur qui en enverrait cent la noierait. Une seule par réponse et par partie, en plus (`puits_contestations`).
 */
export const CONTESTATIONS_PAR_JOUR = 10

/** Ce que l'accueil dit du puits, lu en mémoire : rien tant qu'il n'a pas ouvert sa page sur ce serveur. */
export interface PuitsDAccueil {
  profondeur: number
  /** Le titre de la dernière énigme laissée en route. */
  enCours?: string
}

/**
 * Une ligne de « Les plus profonds » : ce qu'une ligne de classement porte
 * ailleurs (`LigneDuDefi`) — l'avatar tel qu'il le porte, sa finition, son
 * Éclat, sa bordure, sa plaque — sans le score du défi, avec la profondeur en
 * paliers (la page en fait des mètres). Jamais un identifiant de connexion.
 */
export type LigneDuClassementDuPuits = Omit<LigneDuDefi, 'justes' | 'enCours'> & { profondeur: number }

/** Les plus profonds (`GET /api/puits/classement`) : le rang est partagé (invariant 15). */
export interface ClassementDuPuits {
  /** Combien de profils sont descendus, masqués et suspendus écartés. */
  joueurs: number
  lignes: LigneDuClassementDuPuits[]
  /** Sa ligne, si elle est au-delà de celles qu'on montre. */
  moi?: LigneDuClassementDuPuits
  /** Qui regarde, s'il est classé : sa ligne se distingue. */
  sienne?: string
}

/** Combien de lignes le classement du puits montre au plus : de quoi se comparer, pas un annuaire. */
export const LIGNES_DU_CLASSEMENT_DU_PUITS = 50

/**
 * Ce que le serveur retient d'une partie au plus — de **l'essai en cours**, depuis le 5 décembre 2026 : ce qui précède
 * le dernier départ se tasse en un report (`tasser`, `shared/puits/socle.ts`), « Du début » repart donc vraiment, et
 * une énigme résolue ne se refuse jamais pour sa longueur. Jusque-là, 600 gestes pour toute la partie, « Annuler » et
 * « Du début » compris : une grille du jour et de la nuit du plus haut niveau en demande 86 au mieux, un joueur qui
 * cherche y arrivait, et plus rien ne passait — ni le coup suivant, ni la grille résolue, ni l'énigme recommencée.
 * Un choix de produit (`docs/reference/baremes.md`) : dix-sept fois ce que demande, au mieux, la plus longue énigme.
 */
export const GESTES_MAX = 1500
/** À combien de gestes de la borne le Sphinx prévient : de quoi finir, ou choisir de reprendre du début (`ditAvantLaBorne`). */
export const GESTES_AVANT_DE_PREVENIR = 100

/**
 * Combien d'énigmes peuvent attendre en route : la suivante fait oublier la
 * plus ancienne. Les énigmes tirées sont sans fin — sans borne, la page lirait
 * une ligne de plus à chaque énigme tirée puis quittée.
 */
export const ENIGMES_EN_ROUTE_MAX = 8
