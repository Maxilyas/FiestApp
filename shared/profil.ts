// Le profil d'un joueur récurrent : son niveau, ses finitions d'avatar, le
// barème d'expérience d'une soirée, et les chiffres qu'elle laisse.
//
// Les hauts faits vivent dans `shared/hautsfaits.ts`, les avatars légendaires
// dans `shared/legendaires.ts`, la rareté dans `shared/badges.ts`.
//
// Tout ce qui est ici est pur et partagé : le serveur calcule, le client
// affiche, et les tests vérifient la courbe sans lancer de serveur. Rien de
// ce fichier ne touche à une base.
//
// ── La règle qui gouverne tout ────────────────────────────────────────────
//
// Un profil ne donne JAMAIS un avantage de jeu : pas de point bonus, pas de
// temps en plus, pas de question plus facile. La moitié d'une salle sera
// toujours anonyme, et une soirée où les inscrits marquent plus n'est plus
// une soirée. Un profil donne de l'expérience, un niveau, des finitions, des
// hauts faits et une mémoire — du prestige et de la durée, jamais de la
// performance.

import type { GrandPrixDAccueil } from './grandPrix'
import type { InvasionEnVue } from './invasion'
import type { QuestionAPoser } from './annonces'
import type { DefisTenus } from './cabinet/sceaux'
import type { ResumeDuCollectionneur } from './collectionneurs'
import type { CleDeJeu } from './cabinet/jeux/regle'
import type { AfficheDAccueil } from './affiches'
import type { BadgePorte } from './badges'
import type { HautFaitVu } from './hautsfaits'
import { RIEN_DU_PUITS, type StatsDuPuits } from './puits/gains'
import { divin, type DivinDescendu } from './divins'
import type { CarriereDuJour, LaurierPorte } from './jour'
import type { Ecusson } from './ecussons'
import type { BoutiqueDuProfil, RotationDuProfil } from './themes'
import type { Paliers } from './branches'
import type { SentiersDAccueil } from './sentiers'
import type { DefiDAccueil } from './campagne'
import type { BordureDeLigue, ChoixDeBordure, CleDeLigue, DuelsDAccueil } from './duels'
import type { VusDeLaLoge } from './piecesDeLaLoge'
import type { TenueGardee } from './tenues'
import type { ActiviteDUnJoueur } from './qgActivite'
import type { EtatDUnSalon } from './qgAnimateurs'
import type { TraverseeEnRouteAuQg } from './qgCabinet'
import type { CabinetDAccueil } from './cabinet/vues'
import type { PuitsDAccueil } from './puits/vues'
import type { CleDeSaison } from './saisons'
import { formeDeCompagnon, type CleDeCompagnon, type CompagnonPossede } from './compagnons'
import { matiereOuverte, type EclatPorte, type Matiere, type MatiereTaillee } from './matieres'
import { CONFETTIS_D_UNE_QUESTION_ACCEPTEE, CONFETTIS_D_UNE_QUESTION_BIEN_DOSEE, CONFETTIS_D_UNE_QUESTION_JOUEE, dosageDe, type SalleDuBonus } from './propositions'

// ── Niveaux ───────────────────────────────────────────────────────────────

/**
 * Le pas de la courbe de niveau : le niveau n demande XP_PAR_PALIER × (n−1)².
 *
 * Il était à 12, avec 50 points de présence par soirée : le niveau 10
 * tombait en huit soirées pour tout le monde. Puis à 25, sans présence
 * gratuite — mais des soirées de deux quiz de cinquante questions
 * rapportent deux à trois fois l'expérience de soirées courtes : le joueur
 * médian passait niveau 5 dès son premier soir et niveau 10 à son sixième,
 * et toutes les finitions filaient en une dizaine de soirées. On n'avait
 * plus le temps de progresser.
 *
 * À 60, mesuré par `server/scripts/calibrage.ts` : sur des soirées de deux
 * quiz de trente questions, le meilleur de la bande atteint le niveau 10
 * vers sa onzième soirée, le joueur médian vers sa dix-neuvième ; à deux
 * quiz de cinquante, vers la septième et la douzième ; sur des soirées plus
 * courtes, plus lentement. Le niveau 20 redevient une légende, et le niveau
 * 2 tombe toujours le premier soir — même d'une petite soirée de trente
 * questions sans rien d'autre (à 75, elle n'y suffisait plus). Personne n'y
 * a perdu un niveau : ceux qu'il avait atteints sur la courbe d'avant, un
 * profil les garde (`niveauDuProfil`).
 */
export const XP_PAR_PALIER = 60

/** Le niveau qu'une expérience donne sur une courbe de ce pas. */
export function niveauSurCourbe(xp: number, pas: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / pas)) + 1
}

/** Le niveau que vaut cette expérience sur la courbe du jour. Le premier niveau est 1, jamais 0. */
export function niveauPour(xp: number): number {
  return niveauSurCourbe(xp, XP_PAR_PALIER)
}

/**
 * Un niveau gardé : celui qu'un profil avait atteint sur une courbe d'avant,
 * quand elle s'est durcie (`COURBES_D_AVANT`, `auth/profiles.ts`).
 */
export interface NiveauGarde {
  /** Le pas de la courbe d'alors : son niveau n demandait `pas` × (n − 1)². */
  pas: number
  niveau: number
}

/**
 * Le niveau d'un profil : celui de la courbe du jour, ou celui qu'il avait
 * gardé d'une courbe d'avant, s'il est plus haut.
 *
 * Un niveau gardé tient tant que la courbe d'alors le donne encore : une
 * soirée retirée de l'historique l'emporte avec son expérience, comme elle
 * l'aurait fait avant. Tout ce qui montre le niveau d'un profil — le mur, sa
 * page, sa fin de soirée, ses finitions — passe par ici : un seul oubli, et
 * il lirait deux niveaux différents.
 */
export function niveauDuProfil(xp: number, gardes: readonly NiveauGarde[]): number {
  let niveau = niveauPour(xp)
  for (const g of gardes) niveau = Math.max(niveau, Math.min(g.niveau, niveauSurCourbe(xp, g.pas)))
  return niveau
}

/** L'expérience totale qu'il faut avoir atteint pour ce niveau. */
export function xpDuNiveau(niveau: number): number {
  return Math.max(0, niveau - 1) ** 2 * XP_PAR_PALIER
}

/**
 * Où en est la barre : ce qui est acquis dans le niveau courant, et ce qu'il y
 * faut.
 *
 * Sur un niveau gardé que la courbe du jour n'a pas encore rejoint, il n'y a
 * pas de « niveau courant » à remplir : la barre compte alors depuis zéro,
 * jusqu'à ce que demande le niveau suivant. Elle avance à chaque soirée et se
 * remplit pile quand il tombe — une barre vide pendant des mois, ou un « 0 /
 * 1 575 » qui en cachait 6 575, ne disaient pas la vérité.
 */
export function progression(xp: number, gardes: readonly NiveauGarde[] = []): { niveau: number; acquis: number; requis: number } {
  const niveau = niveauDuProfil(xp, gardes)
  const total = Math.max(0, xp)
  if (niveau > niveauPour(xp)) return { niveau, acquis: total, requis: xpDuNiveau(niveau + 1) }
  const bas = xpDuNiveau(niveau)
  return { niveau, acquis: total - bas, requis: xpDuNiveau(niveau + 1) - bas }
}

// ── Finitions d'avatar ────────────────────────────────────────────────────
//
// L'emoji ne change jamais : Alice reste le renard. Ce qui change, c'est sa
// finition — ce qui l'entoure. Aucun nouvel objet à dessiner, ça tient à
// l'échelle du vidéoprojecteur, et l'identité de chacun est préservée.

export const FINITIONS = ['mat', 'argent', 'or', 'holo', 'prisme', 'aurore', 'constellation', 'abysses', 'orage', 'envol', 'disco', 'singularite'] as const
export type Finition = (typeof FINITIONS)[number]

/**
 * Ce que le joueur a choisi de porter. `auto` — le choix par défaut — porte
 * toujours la plus belle finition qu'il a : personne n'allait la chercher sur
 * sa page, et un profil ressemblait à un anonyme, pastille mise à part.
 * Choisir une finition l'épingle, y compris une plus sobre.
 */
export type FinitionChoisie = Finition | 'auto'

/**
 * Le niveau à partir duquel chaque finition se choisit.
 *
 * Elles s'arrêtaient au 25 : les plus assidus de la production, bientôt au
 * niveau 30, n'avaient plus rien qui dise leur avance. Cinq de plus, au même
 * pas de cinq niveaux, choisies par le propriétaire le 1er novembre 2026 sur
 * une planche de douze, sa préférée la première, au 30 — les plus actifs
 * l'ont dans quelques soirées (`retours/2026-11-01/finitions-de-prestige/`).
 */
export const NIVEAU_FINITION: Record<Finition, number> = {
  mat: 1,
  argent: 3,
  or: 6,
  holo: 10,
  prisme: 15,
  aurore: 20,
  constellation: 25,
  abysses: 30,
  orage: 35,
  envol: 40,
  disco: 45,
  singularite: 50,
}

/**
 * Comment on annonce une finition à celui qui vient de la débloquer. Ni
 * « Séraphin » ni « Trou noir », les noms de la planche : l'un est un
 * Divin, l'autre le légendaire du Cabinet entier.
 */
export const NOM_FINITION: Record<Finition, string> = {
  mat: 'Mat',
  argent: 'Argent',
  or: 'Or',
  holo: 'Holo',
  prisme: 'Prisme',
  aurore: 'Aurore',
  constellation: 'Constellation',
  abysses: 'Abysses',
  orage: 'Orage',
  envol: 'Envol',
  disco: 'Disco',
  singularite: 'Singularité',
}

/** Celles qu'on peut porter à ce niveau. */
export function finitionsOuvertes(niveau: number): Finition[] {
  return FINITIONS.filter(f => niveau >= NIVEAU_FINITION[f])
}

/** La plus belle finition ouverte à ce niveau. */
export function meilleureFinition(niveau: number): Finition {
  const ouvertes = finitionsOuvertes(niveau)
  return ouvertes[ouvertes.length - 1] ?? 'mat'
}

/** Borne ce qui arrive du navigateur : `auto`, ou une finition qu'on a. Le reste vaut `auto`. */
export function choixDeFinition(raw: unknown, niveau: number): FinitionChoisie {
  if (raw === 'auto') return 'auto'
  const trouvee = FINITIONS.find(f => f === raw)
  return trouvee && niveau >= NIVEAU_FINITION[trouvee] ? trouvee : 'auto'
}

/**
 * La finition qu'on voit : celle qu'on a épinglée si on peut encore la porter,
 * la plus belle qu'on a sinon.
 */
export function finitionPortee(choisie: unknown, niveau: number): Finition {
  const choix = choixDeFinition(choisie, niveau)
  return choix === 'auto' ? meilleureFinition(niveau) : choix
}

/**
 * La finition qu'on voit sur lui, selon ce qu'il porte. Un Divin a sa propre
 * lumière, et la garde tant que la finition reste en `auto` : la plus belle
 * qu'il a ne s'impose pas à lui (`mat`). Seule celle qu'il a épinglée
 * lui-même l'habille — un métal teinte sa lumière, une lumière du 15 au 50
 * s'y ajoute (`Avatar.tsx` ; elle en prenait la place jusqu'au 1er décembre
 * 2026, `retours/2026-12-01/divins-et-lumieres/`). Le choix du propriétaire du 22 novembre
 * 2026, sur maquette (`retours/2026-11-22/divins-habilles/`) : jusque-là, un
 * Divin ne prenait aucune finition. La même règle au serveur (`apparenceDe`,
 * `toPublic`) et dans l'essai de la loge (`avecLEssai`).
 */
export function finitionSur(legendaire: string | null | undefined, choisie: unknown, niveau: number): Finition {
  if (divin(legendaire) && choixDeFinition(choisie, niveau) === 'auto') return 'mat'
  return finitionPortee(choisie, niveau)
}

/** Ancien nom, gardé pour les appels qui bornent une finition précise : `mat` quand on ne l'a pas. */
export function finitionValide(raw: unknown, niveau: number): Finition {
  const trouvee = FINITIONS.find(f => f === raw)
  return trouvee && niveau >= NIVEAU_FINITION[trouvee] ? trouvee : 'mat'
}

// ── L'Éclat ───────────────────────────────────────────────────────────────

/**
 * Une chance sur autant, par soirée jouée, qu'un des avatars d'un profil
 * « s'éclate » — définitivement, et pour cet emoji-là seulement.
 *
 * Les finitions se gagnent au mérite, les avatars légendaires aux hauts
 * faits ; l'Éclat, lui, ne se gagne pas. On ne peut pas l'accélérer,
 * seulement venir jouer — ou l'acheter très cher, depuis le 31 octobre 2026
 * (`PRIX_D_UN_ECLAT`), en réserve : le tirage reste la seule échelle où le
 * premier et le dernier de la salle sont à égalité.
 */
export const CHANCE_ECLAT = 40

/**
 * Le prix d'un Éclat en boutique (le souhait du propriétaire du 31 octobre
 * 2026 : « l'achat d'un éclat pour ceux qui n'ont pas de chance ») : un choix
 * de produit (`docs/reference/baremes.md`). Il arrive en réserve, et se
 * dépense comme celui qu'un tirage a fait tomber sur un avatar déjà éclaté —
 * sur l'avatar de son choix, pour toujours. Cher exprès : le tirage reste la
 * voie de tous les soirs, l'achat celle de qui n'a pas de chance.
 */
export const PRIX_D_UN_ECLAT = 3000

/**
 * L'Éclat se tire aussi hors des soirées (le choix du 5 octobre 2026) : au
 * quiz du jour, à chaque partie finie ; au défi de la semaine, à sa
 * tentative finie. Le calendrier y tient lieu de garde-fou — une partie par
 * jour, une tentative par semaine —, comme « une fois par soirée » en
 * soirée : ni la campagne ni les sentiers, qui se rejouent à volonté, n'en
 * tirent.
 */
export const CHANCE_ECLAT_DU_JOUR = 40
export const CHANCE_ECLAT_DU_DEFI = 20
/**
 * L'Éclat du puits du Sphinx : une chance sur quarante, tirée une fois par jour de Paris, à la première corde du
 * puits résolue — pas à chaque corde. Le choix du propriétaire, le 29 novembre 2026 : « une chance d'éclat pour une
 * corde résolue, c'est carrément trop — le quiz du jour est fait une seule fois par jour ». Le garde-fou est donc le
 * calendrier, comme au quiz du jour : une énigme se rejoue à volonté, un tirage par corde aurait fait de l'atelier une
 * machine à Éclats. Tiré, il ne se refait jamais.
 */
export const CHANCE_ECLAT_DU_PUITS = 40

// ── Barème d'expérience ───────────────────────────────────────────────────
//
// L'expérience se MÉRITE. Elle ne récompense plus d'être venu — cinquante
// points de présence pour une seule question jouée, c'était presque la moitié
// d'une soirée —, mais ce qu'on fait : répondre, viser juste, vite, finir
// devant. Répondre rapporte encore un peu, pour que personne ne reparte les
// mains vides ; le reste va au mérite.
//
// Ce qu'un quiz rapporte se crédite à son podium et ne bouge plus. Le podium
// de la soirée, qui changeait de mains d'un quiz à l'autre, ne se décide qu'à
// la clôture : l'expérience ne redescend jamais pendant une soirée.

export const XP = {
  /** Par question à laquelle on a répondu, juste ou non. */
  reponse: 1,
  /** Par question à choix juste. */
  juste: 3,
  /** En plus : juste, et parmi le tiers le plus rapide des bonnes réponses. */
  reflexe: 2,
  /** Estimation : la plus proche de la salle (ex æquo : tous). */
  estimationMeilleure: 5,
  /** Estimation : dans le tiers le plus proche, hors la plus proche. */
  estimationProche: 3,
  /**
   * Podium d'un quiz, rang partagé. Il a une marche de moins que la salle :
   * à deux, seul le premier y monte — le dernier n'est jamais sur le podium.
   */
  podiumQuiz: [25, 15, 10],
  /** Toutes ses questions à choix d'un quiz justes. */
  sansFaute: 15,
  /** Podium de la soirée, à la clôture — une marche de moins que la salle, lui aussi. */
  podiumSoiree: [60, 40, 25],
  /** Avoir répondu à presque toutes les questions qu'on vous a posées, à la clôture. */
  assiduite: 10,
} as const

/**
 * Les seuils sous lesquels rien ne se gagne. Sans eux, une « soirée » d'une
 * question à deux joueurs rapportait une présence, un podium et une victoire
 * de quiz — 128 points par tour, et on recommençait.
 *
 * L'expérience se gagne dès deux joueurs : un duel est une vraie partie, et
 * à trois ou quatre seuils, les petites tablées ne gagnaient rien. Ce qui
 * ferme la porte aux parties fabriquées, ce sont les questions — cinq pour
 * un podium de quiz, quinze pour la soirée — et le podium qui a toujours une
 * marche de moins que la salle. Les hauts faits, eux, gardent leur salle de
 * quatre : à deux, « la Lanterne Rouge » tomberait à chaque partie.
 */
export const SEUILS = {
  /** Une question ne rapporte que si elle a été posée à autant de joueurs. */
  salleQuestion: 2,
  /** Un quiz ne distribue son podium qu'avec autant de questions… */
  questionsQuiz: 5,
  /** …et autant de joueurs qui ont répondu. */
  salleQuiz: 2,
  /** Le sans-faute demande au moins autant de questions à choix. */
  sansFauteQcm: 5,
  /** La soirée ne distribue ses bonus qu'avec autant de questions… */
  questionsSoiree: 15,
  /** …et autant de joueurs qui ont répondu. */
  salleSoiree: 2,
  /** L'assiduité : la part des questions posées auxquelles on a répondu. */
  assiduitePart: 0.9,
  /** Le réflexe — et le plus rapide — se jugent parmi au moins autant de bonnes réponses. */
  reflexeJustes: 2,
  /** Les hauts faits ne se décernent que dans une salle d'autant de joueurs. */
  salleHautsFaits: 4,
} as const

/** Le détail d'un gain de soirée — conservé tel quel, pour qu'on puisse l'expliquer. */
export interface GainSoiree {
  /** Avoir répondu. */
  reponses: number
  /** Questions à choix justes. */
  justesse: number
  /** Réponses justes parmi les plus rapides. */
  reflexe: number
  /** Estimations proches. */
  estimation: number
  /** Podiums de quiz et sans-faute. */
  quiz: number
  /** Podium de la soirée et assiduité — à la clôture seulement. */
  soiree: number
  /** Les hauts faits de la soirée — à la clôture seulement. */
  hautsFaits: number
}

export function gainVide(): GainSoiree {
  return { reponses: 0, justesse: 0, reflexe: 0, estimation: 0, quiz: 0, soiree: 0, hautsFaits: 0 }
}

/**
 * Une soirée compte si l'on y a répondu à une question posée à deux joueurs
 * au moins — c'est ce que dit `gain.reponses`, qui ne paie que celles-là.
 * Seul devant son téléphone, on enchaînait les « soirées » d'une question :
 * chacune tirait un Éclat, et dix d'entre elles faisaient tomber L'Habitué
 * jusqu'au Renard Lunaire. La même règle ferme les deux portes.
 */
export function soireeQuiCompte(gain: GainSoiree): boolean {
  return gain.reponses > 0
}

export function totalGain(g: GainSoiree): number {
  return g.reponses + g.justesse + g.reflexe + g.estimation + g.quiz + g.soiree + g.hautsFaits
}

/**
 * Le relevé brut d'une soirée, conservé à côté du gain.
 *
 * On pourrait le redéduire du gain en divisant par le barème — mais alors,
 * retoucher le barème un jour rendrait faux tout ce qui a été écrit avant.
 * Les chiffres bruts, eux, ne périment pas : ce sont eux que la fiche de
 * carrière et les hauts faits de carrière additionnent.
 */
export interface ReleveSoiree {
  /** Questions qui lui ont été posées. */
  questions: number
  /** Réponses envoyées, questions à choix et estimations. */
  reponses: number
  /** Questions à choix auxquelles il a répondu. */
  qcm: number
  /** Questions à choix justes. */
  justes: number
  /** Somme des temps de ses bonnes réponses, en ms — la moyenne se déduit. */
  tempsJustesMs: number
  /** Sa bonne réponse la plus rapide, en ms ; null s'il n'en a pas. */
  meilleurTempsMs: number | null
  /** Justes, et parmi le tiers le plus rapide des bonnes réponses. */
  reflexes: number
  /** Le plus rapide à trouver, parmi trois bonnes réponses au moins. */
  premiers: number
  /** Plus longue série de bonnes réponses d'affilée. */
  meilleureSerie: number
  /** Estimations envoyées, exactes, dans le tiers le plus proche. */
  estimations: number
  estimationsExactes: number
  estimationsProches: number
  /** Somme des écarts relatifs de ses estimations (bornés à 10) — la moyenne se déduit. */
  ecartRelatif: number
  /** Estimations mesurées à au moins une autre proposition : celles qui ont un coup d'œil. */
  estimationsComparees: number
  /**
   * Somme de leurs coups d'œil — la part de la salle que chacune bat ou
   * égale (`coupDOeil`, `server/src/core/journal.ts`) —, la moyenne se déduit.
   * Absente des soirées rangées avant lui (`VERSION_BAREME` 6) que rien n'a
   * pu relire : elles comptent alors zéro estimation comparée.
   */
  coupDOeil: number
  /** Seul de la salle à trouver. */
  seulJuste: number
  /** Juste quand la majorité de la salle se trompait. */
  flair: number
  /** Justes dans la dernière seconde. */
  derniereSeconde: number
  /** Revirements avant la révélation. */
  revirements: number
  /** Quiz joués, gagnés, finis sur le podium (quiz de salle suffisante). */
  quizJoues: number
  quizGagnes: number
  podiumsQuiz: number
  /** Son rang sur la soirée ; 0 s'il n'a pas marqué. */
  rang: number
  /** Joueurs qui ont répondu ce soir-là. */
  joueurs: number
  /** Ses points de la soirée. */
  points: number
  /** L'emoji joué ce soir-là. */
  avatar: string
  /** Par catégorie de question : posées, justes. */
  categories: Record<string, { questions: number; justes: number }>
  /**
   * Par compagnon (`loup`) : ses bonnes réponses données avec lui — celui de
   * sa niche, celui qu'il portait avant elle —, comptées comme ses confettis
   * — un QCM juste, une estimation parmi les plus proches
   * (`confettisDeSoiree`). Elles le font grandir (`shared/compagnons.ts`).
   * Absent sans compagnon.
   */
  compagnons?: Record<string, number>
}

export function releveVide(): ReleveSoiree {
  return {
    questions: 0,
    reponses: 0,
    qcm: 0,
    justes: 0,
    tempsJustesMs: 0,
    meilleurTempsMs: null,
    reflexes: 0,
    premiers: 0,
    meilleureSerie: 0,
    estimations: 0,
    estimationsExactes: 0,
    estimationsProches: 0,
    ecartRelatif: 0,
    estimationsComparees: 0,
    coupDOeil: 0,
    seulJuste: 0,
    flair: 0,
    derniereSeconde: 0,
    revirements: 0,
    quizJoues: 0,
    quizGagnes: 0,
    podiumsQuiz: 0,
    rang: 0,
    joueurs: 0,
    points: 0,
    avatar: '',
    categories: {},
  }
}

// ── La carrière ───────────────────────────────────────────────────────────

/**
 * Ce que le quiz du jour compte pour ses paliers : les jours joués (une
 * partie commencée compte), les victoires, les jours sans une faute — la
 * médaille d'or —, les jours dans le premier quart d'une salle de huit
 * (`SALLE_DU_JOUR`), et la plus longue série de jours d'affilée, soirées et
 * sabliers compris.
 */
export interface StatsDuJour {
  joues: number
  victoires: number
  sansFautes: number
  elite: number
  serieRecord: number
  /** Ses questions du public jouées au quiz du jour : La Plume (`shared/propositions.ts`). */
  questions: number
}

/** Aucun quiz du jour : un profil qui n'y a jamais joué, ou une carrière sans lui. */
export const AUCUN_JOUR: StatsDuJour = { joues: 0, victoires: 0, sansFautes: 0, elite: 0, serieRecord: 0, questions: 0 }

/**
 * Ce que la campagne compte pour ses paliers : le record d'une série à trois
 * vies, les questions expertes trouvées et toutes les bonnes réponses —
 * épreuves des sentiers comprises pour ces deux-là —, ce qui s'est validé en
 * épreuve sur les sentiers (`statsDesSentiers`), et les salles complètes du
 * Cabinet de curiosités.
 */
/**
 * Ses épreuves menées au bout au Cabinet, jeu par jeu (`epreuves:pari`) : les dix pistes des jeux (le 4 novembre
 * 2026). Une clé par jeu, pour que chaque piste lise la sienne comme toute piste de la campagne (`deCampagne`).
 */
export type EpreuvesDesJeux = Record<`epreuves:${CleDeJeu}`, number>

export interface StatsDeCampagne extends EpreuvesDesJeux {
  record: number
  expertes: number
  justes: number
  /** Les paliers des sentiers validés en épreuve, chacun une fois. */
  paliersValides: number
  /** La meilleure note de chaque palier validé en épreuve, en étoiles, additionnées. */
  etoiles: number
  /** Les sentiers validés en épreuve jusqu'au palier du Cartographe (`PALIER_DU_CARTOGRAPHE`), ou plus haut. */
  sentiersMenes: number
  /**
   * Ce que ses parcours de thème laissent à leurs trois pistes (le 28 novembre
   * 2026, `statsDesParcours`) : ceux qu'il a accomplis — leur sixième étape
   * validée —, la meilleure note de chacune de leurs étapes validées, en
   * étoiles, additionnées, et les familles de sujets où il en a accompli un.
   */
  parcoursAccomplis: number
  etoilesDesParcours: number
  famillesDeParcours: number
  /**
   * Ses traversées gagnées au Cabinet de curiosités, que L'Explorateur compte
   * (le 1er novembre 2026). Le Cabinet les lit de ses traversées dans le lot
   * même de ces comptes (`statsEnPlus`, la porte de la campagne) ; 0 là où il
   * est fermé, qui ne le branche pas : rien n'y tombe. Il a compté le niveau
   * d'explorateur de l'Expédition, puis, du 26 octobre au 1er novembre 2026,
   * les salles complètes du musée — que la traversée a remplacé, et qui ne se
   * remplissait plus : ses paliers rangés restent.
   */
  traversees: number
  /**
   * Ce que ses traversées finies laissent aux pistes de fond du Cabinet (le 4 novembre 2026), lu comme ses traversées
   * gagnées (`statsEnPlus`) : ses épreuves menées au bout, ses gardiens vaincus et combien de différents, l'or qu'elles
   * ont rapporté, ses épreuves parfaites, et sa plus longue suite de traversées gagnées d'affilée. 0 là où le Cabinet
   * est fermé.
   */
  epreuvesAuCabinet: number
  gardiensVaincus: number
  gardiensDifferents: number
  orDuCabinet: number
  epreuvesParfaites: number
  traverseesDAffilee: number
}

/** Aucune épreuve du Cabinet, jeu par jeu. */
export const AUCUNE_EPREUVE_DES_JEUX: EpreuvesDesJeux = {
  'epreuves:epingle': 0,
  'epreuves:frise': 0,
  'epreuves:mot': 0,
  'epreuves:detail': 0,
  'epreuves:filet': 0,
  'epreuves:pari': 0,
  'epreuves:eclair': 0,
  'epreuves:indices': 0,
  'epreuves:replique': 0,
  'epreuves:quiz': 0,
}

/** Rien du Cabinet : un serveur où il est fermé, un profil qui n'y a jamais fini une traversée. */
export const RIEN_DU_CABINET = {
  ...AUCUNE_EPREUVE_DES_JEUX,
  traversees: 0,
  epreuvesAuCabinet: 0,
  gardiensVaincus: 0,
  gardiensDifferents: 0,
  orDuCabinet: 0,
  epreuvesParfaites: 0,
  traverseesDAffilee: 0,
} as const satisfies Partial<StatsDeCampagne>

/** Aucune campagne : un profil qui n'y a jamais joué, ou une carrière sans elle. */
export const AUCUNE_CAMPAGNE: StatsDeCampagne = {
  record: 0,
  expertes: 0,
  justes: 0,
  paliersValides: 0,
  etoiles: 0,
  sentiersMenes: 0,
  parcoursAccomplis: 0,
  etoilesDesParcours: 0,
  famillesDeParcours: 0,
  ...RIEN_DU_CABINET,
}

/** Ce qu'un profil a accumulé sur toutes ses soirées : la fiche, et la base des hauts faits de carrière. */
export interface Carriere {
  soirees: number
  questions: number
  reponses: number
  qcm: number
  justes: number
  tempsJustesMs: number
  meilleurTempsMs: number | null
  reflexes: number
  premiers: number
  meilleureSerie: number
  estimations: number
  estimationsExactes: number
  estimationsProches: number
  ecartRelatif: number
  estimationsComparees: number
  coupDOeil: number
  seulJuste: number
  flair: number
  derniereSeconde: number
  revirements: number
  quizJoues: number
  quizGagnes: number
  podiumsQuiz: number
  /** Soirées finies sur le podium. */
  podiumsSoiree: number
  /** Hôtes différents chez qui il a joué. */
  hotes: number
  /** Emojis différents joués. */
  avatars: number
  /** Les Éclats sur ses avatars, pour La Pluie d'Éclats : ses avatars éclatés et ses matières taillées. */
  eclats: number
  niveau: number
  categories: Record<string, { questions: number; justes: number }>
  /** Le quiz du jour, pour ses paliers (L'Assidu, Le Champion du jour, Le Sans-Faute, L'Élite, L'Infatigable). */
  jour: StatsDuJour
  /** La campagne, pour ses paliers (L'Alpiniste, L'Érudit, Le Marathonien). */
  campagne: StatsDeCampagne
  /** Le puits du Sphinx, pour ses huit pistes (`RIEN_DU_PUITS` tant qu'il n'y a rien fait, ou là où il n'existe pas). */
  puits: StatsDuPuits
}

/** Additionne des relevés en une carrière. */
export function carriereDe(
  soirees: { releve: ReleveSoiree; gain: GainSoiree; spaceId: string }[],
  extra: { eclats: number; niveau: number; jour?: StatsDuJour; campagne?: StatsDeCampagne; puits?: StatsDuPuits },
): Carriere {
  const c: Carriere = {
    soirees: 0,
    questions: 0,
    reponses: 0,
    qcm: 0,
    justes: 0,
    tempsJustesMs: 0,
    meilleurTempsMs: null,
    reflexes: 0,
    premiers: 0,
    meilleureSerie: 0,
    estimations: 0,
    estimationsExactes: 0,
    estimationsProches: 0,
    ecartRelatif: 0,
    estimationsComparees: 0,
    coupDOeil: 0,
    seulJuste: 0,
    flair: 0,
    derniereSeconde: 0,
    revirements: 0,
    quizJoues: 0,
    quizGagnes: 0,
    podiumsQuiz: 0,
    podiumsSoiree: 0,
    hotes: 0,
    avatars: 0,
    eclats: extra.eclats,
    niveau: extra.niveau,
    jour: { ...(extra.jour ?? AUCUN_JOUR) },
    campagne: { ...(extra.campagne ?? AUCUNE_CAMPAGNE) },
    puits: { ...(extra.puits ?? RIEN_DU_PUITS) },
    categories: {},
  }
  const hotes = new Set<string>()
  const avatars = new Set<string>()
  for (const { releve: r, gain, spaceId } of soirees) {
    // Une soirée jouée seul reste dans l'historique, mais ce n'est pas une
    // soirée : ni pour la fiche, ni pour L'Habitué, ni pour rien de la
    // carrière. Ses bonnes réponses faisaient un écusson que la carte
    // montrait à la salle, et ses réponses des paliers — l'animateur seul
    // devant son propre quiz, dont il avait écrit les réponses : l'arbitrage
    // du 27 septembre 2026 [recompenses-vitrine-3]. Lue à chaque lecture, la
    // carrière n'a rien à relire en base ; un palier déjà tombé reste acquis.
    if (!soireeQuiCompte(gain)) continue
    c.soirees++
    c.questions += r.questions
    c.reponses += r.reponses
    c.qcm += r.qcm
    c.justes += r.justes
    c.tempsJustesMs += r.tempsJustesMs
    if (r.meilleurTempsMs !== null && (c.meilleurTempsMs === null || r.meilleurTempsMs < c.meilleurTempsMs)) {
      c.meilleurTempsMs = r.meilleurTempsMs
    }
    c.reflexes += r.reflexes
    c.premiers += r.premiers
    c.meilleureSerie = Math.max(c.meilleureSerie, r.meilleureSerie)
    c.estimations += r.estimations
    c.estimationsExactes += r.estimationsExactes
    c.estimationsProches += r.estimationsProches
    c.ecartRelatif += r.ecartRelatif
    // Estimation par estimation, pas soirée par soirée : une soirée de deux
    // estimations ne pèse pas autant qu'une de soixante.
    c.estimationsComparees += r.estimationsComparees
    c.coupDOeil += r.coupDOeil
    c.seulJuste += r.seulJuste
    c.flair += r.flair
    c.derniereSeconde += r.derniereSeconde
    c.revirements += r.revirements
    c.quizJoues += r.quizJoues
    c.quizGagnes += r.quizGagnes
    c.podiumsQuiz += r.podiumsQuiz
    if (r.rang >= 1 && r.rang <= 3) c.podiumsSoiree++
    if (spaceId) hotes.add(spaceId)
    if (r.avatar) avatars.add(r.avatar)
    for (const [cat, v] of Object.entries(r.categories ?? {})) {
      const t = (c.categories[cat] ??= { questions: 0, justes: 0 })
      t.questions += v.questions
      t.justes += v.justes
    }
  }
  c.hotes = hotes.size
  c.avatars = avatars.size
  return c
}

/**
 * Les chiffres qu'on montre d'une carrière — dérivés, jamais rangés.
 *
 * Deux mesures de justesse, une par type de question, et chacune avec sa
 * base : la précision ne compte que les QCM — une estimation n'est ni juste
 * ni fausse —, et elle s'affichait seule, à côté de réponses qui comptaient
 * tout. « 50 % » sur deux QCM se lisait comme sur deux cents, chez qui avait
 * joué soixante-deux estimations. Les estimations ont leur chiffre, le coup
 * d'œil, et aucune des deux ne se fond dans l'autre : une précision qui les
 * mélangerait bougerait avec la part d'estimations du quiz, pas avec le
 * joueur.
 */
export interface Fiche {
  soirees: number
  reponses: number
  /** Part des questions à choix justes, tous modes de jeu ensemble ; null sans réponse. */
  precision: number | null
  /** La base de la précision : QCM répondus, et justes — en soirée, au quiz du jour, en campagne. */
  qcm: number
  justes: number
  /**
   * Le coup d'œil moyen des estimations : la part de la salle que chacune
   * bat ou égale. Null sans estimation comparée — seul, on ne se mesure à
   * personne.
   */
  coupDOeil: number | null
  /** Sa base : les estimations mesurées à au moins une autre proposition. */
  estimationsComparees: number
  /** Temps moyen des bonnes réponses, en ms. */
  reflexeMoyenMs: number | null
  meilleurTempsMs: number | null
  meilleureSerie: number
  quizGagnes: number
  podiumsQuiz: number
  estimationsExactes: number
  /** Part des bonnes réponses trouvées quand la salle se trompait. */
  flair: number | null
  hotes: number
}

/**
 * Le coup d'œil moyen d'une soirée ou d'une carrière : la part de la salle
 * que ses estimations battent ou égalent. Null sans estimation comparée —
 * « — », jamais « 0 % ».
 */
export const coupDOeilMoyen = (r: Pick<ReleveSoiree, 'coupDOeil' | 'estimationsComparees'>): number | null =>
  r.estimationsComparees > 0 ? r.coupDOeil / r.estimationsComparees : null

/**
 * La fiche de sa carrière. Sa précision compte tous ses QCM répondus : ceux
 * des soirées, et ceux qu'ajoutent les autres modes de jeu (`ailleurs` — le
 * quiz du jour, la campagne). Le réflexe et le flair gardent la base des
 * soirées : un QCM sans chronomètre, ou joué seul, n'en dit rien.
 */
export function ficheDe(c: Carriere, ailleurs: { qcm: number; justes: number } = { qcm: 0, justes: 0 }): Fiche {
  const qcm = c.qcm + ailleurs.qcm
  const justes = c.justes + ailleurs.justes
  return {
    soirees: c.soirees,
    reponses: c.reponses,
    precision: qcm > 0 ? justes / qcm : null,
    qcm,
    justes,
    coupDOeil: coupDOeilMoyen(c),
    estimationsComparees: c.estimationsComparees,
    reflexeMoyenMs: c.justes > 0 ? Math.round(c.tempsJustesMs / c.justes) : null,
    meilleurTempsMs: c.meilleurTempsMs,
    meilleureSerie: c.meilleureSerie,
    quizGagnes: c.quizGagnes,
    podiumsQuiz: c.podiumsQuiz,
    estimationsExactes: c.estimationsExactes,
    flair: c.justes > 0 ? c.flair / c.justes : null,
    hotes: c.hotes,
  }
}

// ── Ce qu'un profil ajoute à une ligne d'écran ─────────────────────────────

/**
 * Ce qu'un profil ajoute à une ligne d'écran — classement, podium, pastille.
 *
 * Les champs sont facultatifs et restent ABSENTS pour un invité anonyme :
 * ni « Niv. 0 », ni pastille grise, ni finition neutre. Une salle est
 * toujours à moitié anonyme, et elle ne doit rien lire qui ressemble à un
 * rang inférieur. L'absence, pas l'infériorité.
 */
export interface Distinctions {
  niveau?: number
  finition?: Finition
  /** L'Éclat qui brille sur ce qu'il porte : sa version rare (`true`), ou la matière qu'il en porte (`shared/matieres.ts`). */
  eclat?: false | EclatPorte
  /**
   * L'avatar dessiné qu'il porte — il remplace l'emoji à l'écran : un
   * légendaire (`lg:…`) ou un Divin (`dv:…`).
   */
  legendaire?: string
  /**
   * Le légendaire qu'il porte est scellé : il en tient la voie d'origine, pas
   * seulement le raccourci du Cabinet (`estScelle`, `shared/legendaires.ts`).
   * L'étoile du zénith au sommet de son cercle, que toute la salle voit —
   * absente s'il l'a masquée dans la loge, ou sous un emoji, un portrait, un
   * compagnon, un Divin.
   */
  sceau?: true
  /**
   * Il a gagné le quiz du jour d'hier : un laurier suit son prénom toute la
   * journée, jusque dans les soirées où il joue — et grandit avec ses
   * victoires (`niveauDuLaurier` : vert, d'or, serti, étoilé). Ou le défi
   * de la semaine passée : le laurier d'argent, toute la semaine.
   */
  laurier?: LaurierPorte
  /**
   * Il est le champion du mois dernier au quiz du jour (`2026-10`) : l'écran
   * commun le salue quand il entre dans une soirée, et sa carte le dit tout
   * le mois.
   */
  champion?: string
  /**
   * La bordure de ligue qu'il porte autour de son avatar (`shared/duels.ts`,
   * `bordurePortee`) — sous un Divin aussi, depuis le 22 novembre 2026. En
   * soirée, lue de mémoire à chaque diffusion (`ProfileStore.badgeDe`) ; sur
   * sa carte, relue avec sa cote.
   */
  bordure?: BordureDeLigue
}

/**
 * Recopie les distinctions d'un joueur sur une ligne d'affichage, en n'y
 * posant que ce qui existe — une ligne d'anonyme reste nue, et l'instantané
 * qui part à toute la salle n'en porte pas le poids.
 */
export function distinctions(source: Distinctions | undefined | null): Distinctions {
  if (!source) return {}
  return {
    ...(source.niveau !== undefined && { niveau: source.niveau }),
    ...(source.finition && { finition: source.finition }),
    // Telle quelle : `true` lui ôterait sa matière.
    ...(source.eclat && { eclat: source.eclat }),
    ...(source.legendaire && { legendaire: source.legendaire }),
    ...(source.sceau && source.legendaire && { sceau: true as const }),
    ...(source.laurier && { laurier: source.laurier }),
    ...(source.champion && { champion: source.champion }),
    ...(source.bordure && { bordure: source.bordure }),
  }
}

/** Ce que montre l'avatar d'un joueur, au-delà de son emoji : le légendaire porté, sa finition, son Éclat, son sceau. */
export type ApparenceDeLAvatar = Pick<Distinctions, 'finition' | 'eclat' | 'legendaire' | 'sceau'>

/**
 * L'avatar seul, sans le niveau ni le laurier : ce que recopient le
 * souvenir et le bilan. Ils ne montraient que l'emoji de l'inscription, et
 * celui qui portait un légendaire ne se reconnaissait pas dans son propre
 * bilan (le propriétaire du dépôt, le 4 octobre 2026). Le laurier dit
 * « hier, au quiz du jour » : relu sur une soirée d'il y a un mois, il
 * mentirait. Mat, autour d'un emoji, ne dessine rien : il ne voyage pas —
 * autour d'un médaillon, il est son cercle, et reste. Depuis qu'il part avec
 * chaque joueur nommé (les vainqueurs d'hier, la régie, l'avis « hors
 * ligne »), le 14 octobre 2026.
 */
export function apparenceDeLAvatar(source: Distinctions | undefined | null): ApparenceDeLAvatar {
  if (!source) return {}
  return {
    ...(source.finition && (source.finition !== 'mat' || source.legendaire) && { finition: source.finition }),
    ...(source.eclat && { eclat: source.eclat }),
    ...(source.legendaire && { legendaire: source.legendaire }),
    ...(source.sceau && source.legendaire && { sceau: true as const }),
  }
}

/**
 * Le profil tel que les écrans le voient. Jamais de haché, jamais de jeton.
 *
 * Volontairement léger : il voyage dans l'accusé de réception d'une
 * inscription à une soirée, donc à chaque téléphone qui arrive. L'étagère,
 * l'historique et la fiche, eux, ne partent que sur demande — voir
 * `PublicProfileDetail`.
 */
export interface PublicProfile {
  id: string
  login: string
  name: string
  avatar: string
  /** La finition qu'on voit sur lui. */
  finition: Finition
  /** Ce qu'il a choisi : `auto` porte toujours la plus belle. */
  finitionChoisie: FinitionChoisie
  /**
   * La bordure de ligue qu'il a choisie (`shared/duels.ts`) : `auto`, `aucune`
   * ou une ligue. Celle qu'on voit se lit avec ses bordures (`bordurePortee`),
   * qui viennent de ses duels. Absente d'un serveur d'avant.
   */
  bordureChoisie?: ChoixDeBordure
  /**
   * Le motif de sa bordure qu'il a choisi (`shared/motifs.ts`) ; null ou
   * absent : accordé à l'avatar qu'il porte (`motifAccorde`), d'office.
   */
  motifChoisi?: string | null
  xp: number
  niveau: number
  /** Ce qui est acquis dans le niveau courant, et ce qu'il y faut. */
  acquis: number
  requis: number
  /** Les finitions qu'il peut porter. */
  ouvertes: Finition[]
  /** Les emojis qui ont éclaté pour lui. */
  eclats: string[]
  /**
   * Ceux qu'il a éteints : il garde l'avatar éclaté, mais porte sa version
   * d'origine. Absent d'un serveur d'avant, où tout ce qui a éclaté brille.
   */
  eclatsEteints?: string[]
  /**
   * Les Éclats tombés sur un avatar qui avait déjà éclaté : en réserve, ils
   * attendent qu'il en choisisse un autre (`eclatDeReserve`). Absent d'un serveur d'avant.
   */
  eclatsEnReserve?: number
  /**
   * Les matières que ses Éclats ont taillées, avatar par avatar
   * (`shared/matieres.ts`) — l'Opale ne s'y range pas : les quatre la font.
   * Absent d'un serveur d'avant, ou sans matière.
   */
  matieres?: Record<string, MatiereTaillee[]>
  /** La matière qu'il porte de chaque avatar éclaté, quand il ne porte pas sa version rare. Absent : la version rare partout. */
  matieresPortees?: Record<string, Matiere>
  /** Combien de badges il porte — le détail se demande à part. */
  badges: number
  /** L'avatar dessiné qu'il porte, s'il en porte un : un légendaire ou un Divin. */
  legendaire: string | null
  /** Les avatars légendaires qu'il a débloqués. */
  legendaires: string[]
  /**
   * Ceux qu'il a scellés : il en tient la voie d'origine, pas seulement le
   * raccourci du Cabinet (`legendairesScelles`). Absent d'un serveur d'avant.
   */
  scelles?: string[]
  /** Il a masqué le sceau de ses légendaires dans la loge : la salle ne le voit plus. Absent : il se montre. */
  sceauMasque?: boolean
  /** Les Divins descendus sur lui, avec leur récit. Ce qui les fait descendre ne quitte jamais le serveur. */
  divins: DivinDescendu[]
  /**
   * Ses compagnons achetés en boutique (`shared/compagnons.ts`), et la plus
   * haute forme de chacun : elle et celles d'avant se portent. Absent sans
   * compagnon, et d'un serveur d'avant ; ce qui les fait grandir se lit dans
   * sa boutique (`BoutiqueDuProfil.compagnons`).
   */
  compagnons?: CompagnonPossede[]
  /**
   * Le compagnon de sa niche (`compagnonDeLaNiche`) : celui qui vit en haut de
   * chaque page de son téléphone, et que ses bonnes réponses font grandir.
   * Pour lui seul, comme le thème ; absent sans compagnon, et d'un serveur
   * d'avant.
   */
  niche?: CleDeCompagnon
  /**
   * Le titre qu'il porte sous son prénom — la clé d'un haut fait gagné, qui
   * s'écrit de son nom (`hautFait(cle).title`) —, ou rien. Absent d'un
   * serveur d'avant.
   */
  titre?: string | null
  /** Les hauts faits qu'il a choisi de montrer sur sa carte ; null : les plus durs, d'office. */
  vitrineChoisie?: string[] | null
  /** Il a gagné le quiz du jour d'hier : sa page le lui dit, comme la salle le voit — l'allure de son laurier. */
  laurier?: LaurierPorte
  /** Champion du mois dernier au quiz du jour (`2026-10`) : sa page et sa carte le disent tout le mois. */
  champion?: string
  /**
   * Le thème qui habille son téléphone (`shared/themes.ts`) ; null : Velours.
   * Pour lui seul — la salle n'en voit rien —, et absent d'un serveur d'avant.
   */
  theme?: string | null
  /**
   * Ses thèmes au fil des jours (`AU_FIL_DES_JOURS`, `shared/themes.ts`) : sa
   * sélection, et s'il la porte — `theme` dit alors celui du jour. null : il
   * n'a jamais rien coché. Toujours dit : la page fond ce profil dans celui
   * qu'elle tient. Absent d'un serveur d'avant.
   */
  rotation?: RotationDuProfil | null
  /**
   * Son camp, sous un thème qui en a deux (les Deux Bannières,
   * `Theme.camps`) : null, le premier, d'office. Toujours dit, même sous un
   * autre thème — sa plaque des Deux Bannières le porte aussi. Absent d'un
   * serveur d'avant.
   */
  camp?: string | null
  /**
   * La gerbe qui éclate sur son téléphone à une bonne réponse
   * (`shared/gerbes.ts`), s'il en porte une. Pour lui seul, comme le thème.
   */
  gerbe?: string | null
  /**
   * La plaque de son nom dans les classements (`shared/plaques.ts`) : la clé
   * du thème dont sa ligne prend les couleurs, celle que les autres voient —
   * suivie de son camp sous un thème à deux camps (`bannieres-royaume`) ;
   * null sans plaque. Absente d'un serveur d'avant.
   */
  plaque?: string | null
  /** Ce qu'il a choisi : `auto` — celle du thème qu'il porte —, `aucune`, ou la clé d'un thème à lui. */
  plaqueChoisie?: string
}

/**
 * Le profil qui tient un espace, tel que « Mon compte » le montre — et rien
 * de plus : toute session du compte lit cette page, la télé branchée chez un
 * tiers comprise, et le profil au complet y portait le récit de ses Divins
 * (invariant 21).
 */
export type ProfilDeLEspace = Pick<
  PublicProfile,
  'login' | 'name' | 'avatar' | 'finition' | 'eclats' | 'eclatsEteints' | 'matieres' | 'matieresPortees' | 'legendaire' | 'niveau' | 'scelles' | 'sceauMasque'
>

/**
 * Son sceau se voit-il sur ce qu'il porte ? Le légendaire porté est scellé et
 * il ne l'a pas masqué : la même règle que le serveur (`apparenceDe`), lue du
 * profil qu'une page tient — l'entrée, l'accueil, la loge.
 */
export function sceauVisible(p: Pick<PublicProfile, 'legendaire' | 'scelles' | 'sceauMasque'>): boolean {
  return !!p.legendaire && !p.sceauMasque && !!p.scelles?.includes(p.legendaire)
}

/**
 * Cet avatar brille-t-il sur lui ? Éclaté pour lui, et pas éteint : il peut
 * garder la version d'origine d'un avatar qui a éclaté. La même règle que le
 * serveur (`ProfileStore.brilleChez`), pour tout ce que sa page montre de
 * lui. Un compagnon brille sous toutes ses formes : l'Éclat tombé sur le
 * louveteau suit le loup qui grandit (`clesQuiBrillent`) — et il en porte la
 * version rare ou d'origine, pour toutes à la fois, depuis le 3 novembre 2026
 * (son ciel rare, `Compagnon.tsx`). Sa métamorphose, elle, n'a qu'une
 * version, déjà rare : elle brille tant qu'il a l'Éclat (`aLEclat`).
 */
export function brilleChez(profil: Pick<PublicProfile, 'eclats' | 'eclatsEteints'>, cle: string): boolean {
  const siens = clesQuiBrillent(profil.eclats, cle)
  if (formeDeCompagnon(cle)?.metamorphose) return siens.length > 0
  return siens.some(k => !(profil.eclatsEteints ?? []).includes(k))
}

/**
 * L'Éclat est-il tombé sur cet avatar — sur l'une de ses formes, pour un
 * compagnon —, qu'il en porte la version rare ou non ? C'est lui qui ouvre la
 * métamorphose d'un compagnon : la version d'origine, choisie pour ses
 * formes, ne la referme pas.
 */
export function aLEclat(profil: Pick<PublicProfile, 'eclats'>, cle: string): boolean {
  return clesQuiBrillent(profil.eclats, cle).length > 0
}

/**
 * Ce qui brille sur cet avatar, s'il brille (`brilleChez`) : la matière
 * qu'il en porte — tant qu'il l'a, l'Opale tant qu'il a les quatre —, sinon
 * sa version rare (`true`). La même règle que le serveur
 * (`ProfileStore.eclatChez`) : c'est elle qui part dans `eclat`.
 */
export function eclatChez(profil: Pick<PublicProfile, 'eclats' | 'eclatsEteints' | 'matieres' | 'matieresPortees'>, cle: string): false | EclatPorte {
  if (!brilleChez(profil, cle)) return false
  const m = profil.matieresPortees?.[cle]
  return m && matiereOuverte(profil.matieres?.[cle] ?? [], m) ? m : true
}

/**
 * Les Éclats de ses `eclats` qui font briller cet avatar : le sien, et pour
 * une forme de compagnon, celui de n'importe quelle forme du même compagnon
 * — l'Éclat tombe sur ce qu'il porte, et le compagnon grandit ensuite.
 */
export function clesQuiBrillent(eclats: Iterable<string>, cle: string): string[] {
  const forme = formeDeCompagnon(cle)
  return [...eclats].filter(k => k === cle || (!!forme && formeDeCompagnon(k)?.compagnon === forme.compagnon))
}

/** Une soirée jouée, telle que la page profil la relit. */
export interface SoireeJouee {
  soireeId: string
  /** Le nom de l'espace où elle s'est jouée (« chez Bob »), quand on le retrouve. */
  chez: string | null
  /** L'adresse de l'espace, pour relire la soirée — null si l'espace n'existe plus. */
  slug: string | null
  /**
   * Son espace a été supprimé, ses crédits gardés aux joueurs : la ligne le
   * dit, au lieu d'une date sans lieu ni lien.
   */
  espaceFerme?: true
  /**
   * Son titre, tel que l'historique de l'espace le porte aujourd'hui — un
   * renommage s'y voit. Null si la soirée n'y est plus.
   */
  titre: string | null
  /** L'invité qu'on y était : de quoi ouvrir son bilan sans « Qui es-tu ? ». */
  joueurId: string | null
  /** L'expérience de la soirée, hors paliers de carrière (ils ont leur ligne). */
  xp: number
  gain: GainSoiree
  releve: ReleveSoiree
  at: number
}

/** Le profil au complet, pour sa propre page — et pour elle seule. */
/**
 * Un profil tel que l'administrateur le cherche (`/admin`, « Les profils ») :
 * de quoi le reconnaître et savoir ce que sa suppression emporte — rien de
 * sa carrière en détail.
 */
export interface ProfilDAdministration {
  id: string
  login: string
  nom: string
  /** L'avatar enregistré, tel quel : on reconnaît quelqu'un, on ne regarde pas la salle. */
  avatar: string
  niveau: number
  /** Ses soirées dans l'historique — les lignes à part (quiz du jour, campagne) n'en sont pas. */
  soirees: number
  vuLe: number | null
  /**
   * L'espace qu'il tient, s'il en tient un : `propre`, son salon, ouvert par
   * lui sans mot de passe (« Créer un salon ») ; sinon un compte d'animateur
   * au mot de passe à lui. Supprimer le profil les détache, et ils restent.
   */
  salon: { slug: string; quiz: number; propre: boolean } | null
  /** Le profil de l'administrateur qui regarde : il ne se supprime pas d'ici. */
  toi: boolean
  /** Suspendu par l'administrateur : il ne se connecte plus, et personne ne le voit. */
  suspendu: boolean
}

/**
 * La fiche d'un joueur, au QG (`/admin#profils`) : de quoi l'aider sans lui
 * demander — où il en est dans chaque mode, ses confettis, sa connexion,
 * l'épreuve qui l'attend. Ses gestes se relisent à part, au journal
 * (`/api/admin/gestes?cible=`).
 */
export interface FicheDuJoueur extends ProfilDAdministration {
  creeLe: number
  /** Passé ces cinq dernières minutes. */
  enLigne: boolean
  /** Masqué des classements, depuis la page du quiz du jour : lui n'en sait rien. */
  masque: boolean
  /** Depuis quand il est suspendu ; null s'il ne l'est pas. */
  suspenduLe: number | null
  /** Ses quiz du jour : joués, gagnés. Null si la base s'est tue. */
  jour: { joues: number; victoires: number } | null
  campagne: { record: number; justes: number } | null
  /** Sa ligue et sa cote, dès son premier duel classé. */
  duels: { ligue: CleDeLigue; cote: number } | null
  /** Son solde, et ce que l'administrateur lui a offert en tout. */
  confettis: { solde: number; offerts: number } | null
  /** Sa connexion, fermée un quart d'heure après cinq essais manqués — par son mot de passe ou son code de secours. */
  connexion: { fermeeJusquA: number | null }
  /** L'épreuve de sentier qui l'attend : une seule à la fois, et il ne peut en commencer aucune autre. */
  epreuve: { sentier: string; palier: number; depuis: number; vieEnJeu: boolean } | null
  /**
   * Sa traversée du Cabinet en route — une seule à la fois, et il n'en commence aucune autre tant qu'elle l'est : où elle
   * en est, ses cœurs, son or, son dernier geste (`ou` null : son pli ne se relit pas sur ce code, elle bloque sûrement).
   * « Rendre la traversée » la referme (le 4 novembre 2026). Null : aucune en route, ou la base s'est tue. Absente d'un
   * serveur où le Cabinet ne s'ouvre pas.
   */
  traversee?: Omit<TraverseeEnRouteAuQg, 'profil'> | null
  /**
   * Ses trente derniers jours, mode par mode : les questions jouées, les
   * parties, les jours où il a joué (`shared/qgActivite.ts`) — sur quoi il
   * s'acharne. Null si la base s'est tue.
   */
  activite: ActiviteDUnJoueur | null
  /**
   * Le salon qu'il tient, tel que le carnet des animateurs le juge : son état
   * et sa dernière soirée (le 4 novembre 2026). Absent : il n'en tient pas,
   * l'espace est désactivé, ou la base s'est tue.
   */
  animateur?: { etat: EtatDUnSalon; derniere: number | null }
}

/** Ce qu'un don de l'administrateur offre au plus : un geste pour quelqu'un, pas une économie à côté. */
export const CONFETTIS_PAR_DON_MAX = 500
/** Le mot qui l'accompagne, au plus : il tient sur la bannière de l'accueil. */
export const MOT_D_UN_DON_MAX = 140

/**
 * Ce qu'un geste du QG a fait d'une question signalée, quand la remarque du
 * joueur a servi (`shared/qgSignalements.ts`) : « Garder » n'en est pas un.
 */
export type IssueQuiSert = 'corrigee' | 'reclassee' | 'retiree' | 'annulee'

/**
 * Ce que l'administrateur a fait pour un joueur et qu'on lui dit, une fois,
 * en tête de son accueil : des confettis offerts, son prénom changé, une
 * question qu'il a signalée et dont sa remarque a servi — et ce qu'il a dit à
 * tous, une annonce (`shared/annonces.ts`), avec les confettis qu'elle lui a
 * offerts. Retenu sur son téléphone une fois montré
 * (`AnnoncesDeLAdministrateur`). Une annonce écrite à un segment de la page
 * des joueurs du QG (`aQuelquesUns`) ne se dit pas « à tous les joueurs » — ni
 * le nom de son segment : il n'a pas à savoir qu'on le range parmi les
 * endormis.
 */
export type AnnonceDeLAdministrateur =
  | { id: string; sorte: 'confettis'; confettis: number; mot: string | null; le: number }
  /** Un légendaire offert (`Legendaire.offert`, le 26 novembre 2026) : sa clé et le mot qui l'accompagne. */
  | { id: string; sorte: 'legendaire'; legendaire: string; mot: string | null; le: number }
  | { id: string; sorte: 'prenom'; nom: string; le: number }
  | { id: string; sorte: 'merci'; mode: 'jour' | 'campagne'; issue: IssueQuiSert; question: string; le: number }
  | { id: string; sorte: 'annonce'; message: string; confettis: number; le: number; question?: QuestionAPoser; aQuelquesUns?: true }
  /**
   * La phrase d'un Divin retrouvée par tous (le Sphinx de l'accueil, le
   * 24 novembre 2026) : son Divin, ceux qui y ont trouvé un mot — les trois
   * premiers, leur prénom tel qu'il se lit (invariant 17), puis combien
   * d'autres —, jamais un mot de la phrase. Retenue par le serveur une fois
   * montrée ; elle mène à la fiche de l'album, où il choisit de la lire.
   */
  | { id: string; sorte: 'phrase'; divin: { key: string; nom: string }; grace: string[]; autres: number; le: number }
  /**
   * Un Divin descendu pour la première fois sur quelqu'un (le choix du propriétaire du 6 décembre 2026) : son nom, et chez
   * qui — son prénom tel qu'il se lit (invariant 17) et l'avatar qu'il porte ; null quand il est masqué du classement.
   * Jamais où, ni comment, ni l'heure : `le` est le jour, à minuit. Retenue par le serveur une fois montrée, jamais à son
   * porteur ; elle mène à sa fiche de l'album.
   */
  | { id: string; sorte: 'divin'; divin: { key: string; nom: string }; chez: ({ nom: string; avatar: string } & ApparenceDeLAvatar) | null; le: number }
  /**
   * Le puits du Sphinx descellé (le 29 novembre 2026) : annoncé une fois, une quinzaine de jours après l'ouverture, là où
   * le puits existe et s'ouvre à ce joueur. `par` : le prénom, tel qu'il se lit (invariant 17), de celui qui l'a descellé
   * en tenant ses douze maîtres — null quand le QG l'a ouvert à la main, ou que son profil n'est plus ; `toi` : c'est lui.
   * Le geste mène à `/puits`. Jamais un mot d'une énigme.
   */
  | { id: string; sorte: 'puits'; par: string | null; toi: boolean; le: number }
  /**
   * L'année d'un joueur est prête (le 7 décembre 2026, `shared/annee.ts`) : annoncée sur l'accueil **tant qu'il ne l'a pas
   * ouverte** — pas seulement montrée : « il faut que ce soit discret pour l'ouvrir une fois que l'utilisateur l'a vu une
   * fois », le propriétaire —, là où sa page s'ouvre à lui. Le serveur la retient quand la page lui rend son année
   * (`POST /api/joueur/annee/vue`), jamais le téléphone. Le geste mène à `/annee`.
   */
  | { id: string; sorte: 'annee'; annee: number }
  | {
      id: string
      sorte: 'proposition'
      issue: IssueDUneProposition
      question: string
      motif: string | null
      le: number
      /** Posée en question bonus, après les dix (le 8 novembre 2026). */
      bonus?: true
      /** Son bilan, le jour clos : ce que la salle en a fait — son dosage s'en lit (`dosageDe`). */
      salle?: SalleDuBonus
      /** Acceptée d'office (le 9 novembre 2026) : son auteur était de confiance, personne ne l'a relue. */
      dOffice?: true
    }

/**
 * Ce que le QG a fait d'une question qu'il a proposée au quiz du jour
 * (`shared/propositions.ts`), qu'on lui dit sur son accueil : acceptée, puis
 * posée — le jour où elle se joue — et, fausse, annulée pour tous ce jour-là ;
 * ou pas retenue, et pourquoi ; ou retirée de la file avant son jour, et
 * pourquoi (`retiree`). Posée en question bonus, le lendemain dit son bilan
 * (`bilan`) : combien l'ont trouvée, les pouces de la salle, et si elle était
 * bien dosée.
 */
export type IssueDUneProposition = 'acceptee' | 'posee' | 'annulee' | 'refusee' | 'retiree' | 'bilan'

/**
 * La carte d'une question qu'il a proposée : un titre — avec les confettis
 * que ce moment lui rapporte (`CONFETTIS_D_UNE_QUESTION_ACCEPTEE`, `…_JOUEE`)
 * —, puis la phrase. Annulée, elle dit ce qu'elle ne lui rapporte plus : ses
 * confettis avaient paru au solde le matin.
 */
export function phraseDeLaProposition(a: {
  issue: IssueDUneProposition
  question: string
  motif: string | null
  bonus?: true
  salle?: SalleDuBonus
  dOffice?: true
}): { titre: string; phrase: string } {
  if (a.issue === 'bilan') {
    const s = a.salle ?? { joueurs: 0, trouvees: 0, pour: 0, contre: 0 }
    const dosage = dosageDe(s.joueurs, s.trouvees)
    const part = s.joueurs > 0 ? Math.round((100 * s.trouvees) / s.joueurs) : 0
    const titre =
      dosage === 'bien'
        ? `Ta question était bien dosée : +${CONFETTIS_D_UNE_QUESTION_BIEN_DOSEE} confettis`
        : s.joueurs > 0
          ? `Ta question bonus : trouvée par ${part} % des joueurs`
          : 'Ta question bonus est passée'
    const trouvee = s.trouvees === 0 ? 'personne ne l’a trouvée' : `${s.trouvees} l’${s.trouvees > 1 ? 'ont' : 'a'} trouvée`
    const jouee = s.joueurs > 0 ? `${s.joueurs} joueur${s.joueurs > 1 ? 's' : ''} l’${s.joueurs > 1 ? 'ont' : 'a'} jouée, ${trouvee}` : 'personne ne l’a jouée'
    const pouces = s.pour + s.contre > 0 ? ` · 👍 ${s.pour} · 👎 ${s.contre}` : ''
    const suite =
      dosage === 'bien'
        ? 'ni évidente, ni impossible.'
        : dosage === 'facile'
          ? 'un peu facile : la prochaine, corse-la.'
          : dosage === 'dure'
            ? 'un peu dure : la prochaine, donne une piste.'
            : 'merci de l’avoir écrite.'
    return { titre, phrase: `« ${a.question} » : ${jouee}${pouces} — ${suite}` }
  }
  if (a.issue === 'posee' && a.bonus) {
    return { titre: `Ta question est la question bonus du jour : +${CONFETTIS_D_UNE_QUESTION_JOUEE} confettis`, phrase: `« ${a.question} » se joue après les dix questions, signée de ton nom.` }
  }
  if (a.issue === 'posee') return { titre: `Ta question est au quiz du jour : +${CONFETTIS_D_UNE_QUESTION_JOUEE} confettis`, phrase: `« ${a.question} » se joue, signée de ton nom.` }
  if (a.issue === 'acceptee' && a.dOffice) {
    return {
      titre: `Ta question est acceptée d’office : +${CONFETTIS_D_UNE_QUESTION_ACCEPTEE} confettis`,
      phrase: `« ${a.question} » passera à son tour en question bonus, signée de ton nom : tes questions ne passent plus par la relecture.`,
    }
  }
  if (a.issue === 'acceptee') {
    return { titre: `Ta question est acceptée : +${CONFETTIS_D_UNE_QUESTION_ACCEPTEE} confettis`, phrase: `« ${a.question} » passera bientôt au quiz du jour, signée de ton nom.` }
  }
  if (a.issue === 'annulee') {
    return {
      titre: 'Ta question a été annulée',
      // La question bonus annulée rend son auteur à la relecture (`estDeConfiance`) : il le sait avant d'écrire la suivante.
      phrase: `« ${a.question} » ne compte pour personne, ses ${CONFETTIS_D_UNE_QUESTION_JOUEE} confettis du jour non plus. ${a.bonus ? 'Ta prochaine question sera relue avant de passer.' : 'Tu peux en proposer une autre.'}`,
    }
  }
  if (a.issue === 'retiree') {
    return {
      titre: 'Ta question a été retirée avant son jour',
      phrase: `« ${a.question} »${a.motif ? ` : ${a.motif.replace(/[.!]$/, '')}` : ''}. Ses ${CONFETTIS_D_UNE_QUESTION_ACCEPTEE} confettis te restent ; ta prochaine question sera relue avant de passer.`,
    }
  }
  return { titre: 'Ta question n’a pas été retenue', phrase: `« ${a.question} »${a.motif ? ` : ${a.motif.replace(/[.!]$/, '')}` : ''}. Tu peux en proposer une autre.` }
}

/** Combien de temps une annonce attend sa prochaine visite : un mois, puis elle se tait. */
export const ANNONCE_MS = 30 * 24 * 3_600_000

/**
 * Le merci d'une question signalée, sous « Merci, Léa ! » : quelle question
 * — son début, tel qu'il l'a lu —, et ce que sa remarque a changé.
 */
export function phraseDuMerci(a: { mode: 'jour' | 'campagne'; issue: IssueQuiSert; question: string }): string {
  const ce =
    a.issue === 'corrigee'
      ? 'elle a été corrigée'
      : a.issue === 'reclassee'
        ? 'elle a été reclassée'
        : a.issue === 'annulee'
          ? 'ses points ont été annulés pour tous'
          : a.mode === 'jour'
            ? 'elle ne sera plus posée'
            : 'elle a quitté la campagne'
  return `La question ${a.mode === 'jour' ? 'du quiz du jour' : 'de la campagne'} que tu as signalée, « ${a.question} », a servi : ${ce}.`
}

export interface PublicProfileDetail extends PublicProfile {
  vitrine: BadgePorte[]
  soirees: SoireeJouee[]
  /** Les chiffres de carrière : sa précision compte tous les modes de jeu, le reste les soirées (`ficheDe`). */
  fiche: Fiche
  /**
   * Par catégorie : posées, justes — tous les modes de jeu ensemble, les
   * soirées qui comptent, le quiz du jour et la campagne
   * (`additionnerCategories`), comme la précision de la fiche.
   */
  categories: Record<string, { questions: number; justes: number }>
  /** Tous les hauts faits du catalogue, gagnés ou non, avec leur progression. */
  hautsFaits: HautFaitVu[]
  /** Son quiz du jour : médailles, série, podiums, derniers jours. Absent d'un serveur d'avant. */
  jour?: CarriereDuJour
  /**
   * Sa collection de prix de soirée, dans l'ordre du catalogue : ceux qu'il
   * a (`fois`), et ceux qui manquent encore. Absente d'un serveur d'avant.
   */
  prix?: PrixDeCollection[]
  /**
   * Ses écussons de savoir, les douze catégories dans l'ordre de la liste
   * fixe : ses bonnes réponses, dans tous les modes de jeu (`categories`), et
   * le palier qu'elles valent. Absents d'un serveur d'avant.
   */
  ecussons?: Ecusson[]
  /** Le fond de sa carte, s'il en porte un (`shared/fonds.ts`). Absent d'un serveur d'avant. */
  fond?: string | null
  /** Les fonds de carte qu'il a gagnés, dans l'ordre du catalogue. */
  fonds?: string[]
  /**
   * Le puits du Sphinx se montre-t-il à lui ? Le serveur le dit (jamais un drapeau du client : la préproduction sert le
   * même code que la production) : vrai si le puits existe et n'est plus scellé, ou s'il y a déjà joué. Faux ou absent,
   * les fonds du puits ne se nomment ni ne se comptent nulle part (`fondsMontres`, `shared/fonds.ts`) — sauf ceux qu'il a.
   */
  puitsMontre?: boolean
  /** Les gerbes qu'il peut porter, dans l'ordre du catalogue (`shared/gerbes.ts`). Absentes d'un serveur d'avant. */
  gerbes?: string[]
  /** Ses confettis et ses thèmes : la boutique de sa page. Absente d'un serveur d'avant. */
  boutique?: BoutiqueDuProfil
  /**
   * Les paliers validés de chacun de ses sentiers du savoir
   * (`shared/sentiers.ts`) : ce qui ouvre ses portraits et ses titres de
   * maître. Absents d'un serveur d'avant, ou si la base s'est tue.
   */
  sentiers?: Paliers
  /**
   * Son calendrier des Heures (`shared/calendrier.ts`) : les pages qu'il a
   * ouvertes, celles qu'il a dorées, et ses jours joués du mois en cours —
   * ce qui manque à sa page. Absent d'un serveur d'avant.
   */
  calendrier?: { pages: string[]; dorees: string[]; mois: string; joursCeMois: number }
  /**
   * Son carnet des fêtes (`shared/timbres.ts`) : ses timbres (`paques:2027`)
   * et le jour du quiz du jour, qui dit les fêtes passées, en cours et à
   * venir. Absent d'un serveur d'avant.
   */
  /** `flots` : ses flots des Grands Prix (`flotsDe`), un par Grand Prix ; absent d'un serveur d'avant. */
  carnet?: { timbres: string[]; flots?: string[]; jour: string }
  /** Ses titres de champion du mois (`mois:2026-10`), du plus récent au plus ancien : ils se portent comme un titre. */
  titresDates?: string[]
  /** Ses défis du Cabinet tenus à l'Or (`cabinet:defi:cagnotte:3`), dans l'ordre des cartes : leur nom se porte comme un titre. */
  titresDuCabinet?: string[]
  /**
   * Ce qu'il tient des défis de ses cartes et des épreuves de maître (`defisTenus`) : la page Cabinet de l'album des
   * trophées les montre. Absent là où le Cabinet est fermé, et d'un serveur d'avant : la page s'en passe.
   */
  defisDuCabinet?: DefisTenus
  /**
   * Sa place parmi les collectionneurs et ce que vaut sa collection, au
   * dernier relevé (`shared/collectionneurs.ts`) : le gros bouton de sa page
   * le dit. Absent tant que le relevé n'est pas relu, et pour qui n'a encore
   * rien à classer.
   */
  collectionneur?: ResumeDuCollectionneur
  /**
   * Les affiches des nouveautés en cours dont il n'a pas encore ouvert la page
   * (`AfficheDAccueil`, comme son accueil) : « Nouveau » sur le gros bouton de
   * leur page, sur son profil — celui des collectionneurs. Lues dans le lot de
   * sa boutique ; absentes sans affiche, et d'un serveur d'avant.
   */
  affiches?: AfficheDAccueil[]
  /**
   * Les bordures de ses ligues atteintes et leurs crans, relues dans ses
   * duels (`ReleveDesDuels.bordures`) : la loge les propose. Absentes d'un
   * serveur d'avant, ou si la base s'est tue.
   */
  bordures?: BordureDeLigue[]
  /**
   * Les motifs de bordure qu'il tient (`motifsTenus`, `shared/motifs.ts`) :
   * offerts, prêtés par ses bordures serties, gagnés en duel, achetés, tirés
   * du coffre. La loge les propose, la boutique écarte ceux qu'il a.
   */
  motifs?: string[]
  /** Ses tenues (`shared/tenues.ts`) : le look de chacune et son nom, six au plus. */
  tenues?: TenueGardee[]
  /** Ses victoires contre Automate, au dé : la loge dit où il en est des Rouages. */
  victoiresAuDe?: number
  /**
   * Ce qu'il a déjà vu dans sa loge (`profile_loge_vus`) : ce qu'il a et qui
   * n'y est pas porte la pastille rouge. null s'il n'y est jamais passé ;
   * absent d'un serveur d'avant, ou si la base s'est tue — rien n'est alors
   * nouveau.
   */
  vusDeLaLoge?: VusDeLaLoge | null
}

/**
 * Ce que l'accueil montre de soi : l'en-tête, sa carrière au quiz du jour
 * (la série, s'il a joué aujourd'hui) et son solde — sans l'historique, les
 * hauts faits ni les titres des soirées, qui coûtaient huit allers-retours
 * à la base pour une ligne. Le détail reste à la page du profil.
 */
export type ProfilDAccueil = PublicProfile &
  Pick<PublicProfileDetail, 'jour' | 'boutique'> & {
    /** Ses vies et le sentier qu'il avance, pour le bouton de la campagne ; absent si la base s'est tue. */
    campagne?: SentiersDAccueil
    /** Le défi de la semaine, pour sa ligne sous celle du quiz du jour ; absent si la base s'est tue. */
    defi?: DefiDAccueil
    /** Sa ligue, sa cote, sa semaine et les défis de ses amis, pour le bouton des duels ; absent si la base s'est tue. */
    duels?: DuelsDAccueil
    /**
     * Son musée, pour le bouton du Cabinet : ses œuvres, et une case de la
     * visite du jour qui attend. Lu en mémoire seulement : absent tant que ce
     * serveur n'a pas lu son musée depuis son réveil, et là où le Cabinet est
     * fermé — l'accueil ne paie pas un aller-retour pour lui.
     */
    cabinet?: CabinetDAccueil
    /**
     * Le puits du Sphinx, pour sa rangée : sa profondeur et l'énigme laissée en route. Présent si et seulement si le puits
     * existe sur ce serveur (`puitsIci`) — vide tant que ce serveur n'a pas lu ses lignes, de la mémoire seulement : l'accueil
     * ne paie pas un aller-retour pour lui. Absent là où il n'y a pas de puits.
     */
    puits?: Partial<PuitsDAccueil>
    /**
     * Le jour de Paris au serveur (`2026-10-11`) : l'accueil sait s'il a joué
     * aujourd'hui sans le calculer — le premier `Intl` d'une page charge les
     * données du français, 90 ms au processeur d'un téléphone moyen, avant
     * son premier écran. Absent d'un serveur d'avant.
     */
    aujourdhui?: string
    /**
     * La fête du jour (`shared/saisons.ts`), le temps qu'elle dure, et si le
     * timbre de son année est déjà à lui (`shared/timbres.ts`) : la tuile du
     * quiz du jour l'annonce. Lue en mémoire, sans un aller-retour de plus ;
     * absente hors des fêtes.
     */
    fete?: { cle: CleDeSaison; timbre: boolean }
    /** Ce que l'administrateur a fait pour lui ce dernier mois, à lui dire une fois. Absent s'il n'y a rien. */
    annonces?: AnnonceDeLAdministrateur[]
    /**
     * Les affiches en cours dont il n'a pas encore ouvert la page
     * (`shared/affiches.ts`), la plus récente d'abord : l'accueil montre en
     * grand la première qu'il n'a pas rangée, et « Nouveau » sur le bouton de
     * chaque page. Lues dans le lot de ses dons. Absentes s'il n'y en a pas.
     */
    affiches?: AfficheDAccueil[]
    /**
     * Le Grand Prix du jour (`shared/grandPrix.ts`), quand le QG en a
     * programmé un : il prend la place de l'affiche d'une nouveauté. Absent
     * les autres jours — presque tous.
     */
    grandPrix?: GrandPrixDAccueil
    /**
     * L'Invasion, de l'ouverture de sa saison à trois jours après sa fin
     * (`saisonEnVue`) : sa saison ouverte, l'accueil l'annonce tant qu'il n'a
     * pas vu son tutoriel ; la page retient que l'onglet existe. Absente les
     * autres jours — presque tous. Sans son point d'or : l'accueil ne le lit pas.
     */
    invasion?: InvasionEnVue
  }

/** Un prix de soirée dans la collection d'un profil : zéro fois, il manque encore. */
export interface PrixDeCollection {
  key: string
  emoji: string
  title: string
  rule: string
  fois: number
}

/**
 * Ce qu'un profil garde, dit pareil partout où l'on en propose un.
 *
 * Jamais « tes points » : les points se gagnent pareil avec ou sans profil
 * (invariant 8) et ne passent pas d'une soirée à l'autre. Une phrase écrite
 * pour Jeanne, qui cherchait à « retrouver ses points », les lui promettait
 * pourtant. Ce qui la suit vraiment, c'est ce qui se voit : son niveau, ses
 * prix et ses avatars.
 */
export const PITCH_PROFIL = 'Un profil garde ton niveau, tes prix et tes avatars d’une soirée à l’autre.'
