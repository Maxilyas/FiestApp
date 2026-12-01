// Le QG de l'administrateur (`/admin`) : ce qu'il montre se dérive ici, à
// l'écart des magasins qui le lisent — la vue d'ensemble, le direct, ce qui
// attend un geste, le bilan des soirées, le journal des gestes. Des
// dérivations pures : le serveur les calcule, le client les écrit, les tests
// les jouent l'horloge à la main.
//
// Des chiffres, jamais un contenu : des soirées des autres, le QG ne voit ni
// les quiz, ni les questions, ni les prénoms des invités — seulement où elles
// en sont et combien elles comptent de monde (le choix du 13 octobre 2026).

import { jourAvant, jourDe, jourEnToutesLettres, minutesDeParis } from './jour'
import { espacesFines, formatNumber } from './typographie'
import { MEMOIRE_DE_L_HEBERGEUR_MO, enLignes, tempsDeReponse, type AlertesDuServeur } from './santeDuServeur'
import { lesModes } from './pannes'
import { REGLE, RANG_DE_LA_GRAVITE, graviteOuverte, rappelEnEchec, type AlerteATraiter, type Gravite, type SeuilsDesRegles } from './qgAlertes'
// Des types seulement : `qgCampagne.ts` et `qgDuels.ts` lisent leurs jours ici, et rien ne tourne en rond à l'exécution.
import type { CampagneDeLaVue } from './qgCampagne'
import type { DuelsDeLaVue } from './qgDuels'
import type { ActiviteDUnePeriode, PeriodeDuPoste } from './qgPeriodes'

/**
 * Les six modes de jeu, dans l'ordre de leur pile, du bas vers le haut :
 * l'or des soirées, le vert de la campagne, le violet du Cabinet de
 * curiosités, l'orange du quiz du jour, le bleu des duels, le pourpre du puits
 * du Sphinx. Cet ordre est celui que la vérification des couleurs a validé —
 * voisins, deux d'entre eux restent distincts aux daltonismes ; le violet loin
 * du bleu, qu'il imite aux yeux qui confondent le rouge — : il ne se change pas
 * sans la refaire (`.qg-ecran`, `styles.css`). Le Cabinet y est entré le
 * 2 novembre 2026 (« il manque le cabinet des curiosités », le propriétaire) :
 * ses parties se comptaient en campagne, sa série étant une série de campagne.
 * Le puits le 1er décembre 2026 (« avoir tous les logs du puits, comme pour
 * campagne / cabinet / quiz du jour / duels ») : ses parties vivent dans leur
 * table (`puits_parties`), qu'aucun compte du QG ne lisait — ni le poste de
 * commande, ni le direct, ni les modes côte à côte, ni la mémoire. Son
 * pourpre, cherché pour se séparer des cinq autres et pas seulement du bleu
 * qu'il touche dans la pile : la légende et l'entonnoir le posent à côté de
 * chacun.
 */
export const MODES_DU_QG = ['soiree', 'campagne', 'cabinet', 'jour', 'duel', 'puits'] as const
export type ModeDuQg = (typeof MODES_DU_QG)[number]

export const NOM_DU_MODE: Record<ModeDuQg, string> = { soiree: 'Soirées', campagne: 'Campagne', cabinet: 'Cabinet', jour: 'Quiz du jour', duel: 'Duels', puits: 'Puits' }

/**
 * Les séries de la campagne qui se jouent en duel : contre quelqu'un, ou
 * contre Automate. Une seule table les range toutes (`campagne_series`) : une
 * partie du Cabinet de curiosités (`mode = 'cabinet'`) est le Cabinet ; le
 * reste — série, sentier, parcours, révision, défi de la semaine, expédition
 * d'avant le Cabinet — est la campagne (`MODES_DE_SERIE`).
 */
const MODES_DE_DUEL: readonly string[] = ['duel', 'rencontre']

export function modeDeLaSerie(mode: string | null): 'campagne' | 'cabinet' | 'duel' {
  if (mode === 'cabinet') return 'cabinet'
  return mode !== null && MODES_DE_DUEL.includes(mode) ? 'duel' : 'campagne'
}

/**
 * Une soirée sans un geste depuis six heures est laissée en plan : finie à
 * minuit sans être close, elle paraît le lendemain matin (le choix du
 * 13 octobre 2026). Ses invités attendent leurs récompenses de soirée, et
 * leurs profils ne se suppriment pas tant qu'elle n'est pas close.
 */
export const EN_PLAN_MS = 6 * 3_600_000

/** Sous ce nombre de jours d'avance, la réserve du quiz du jour s'allume : une semaine pour coller une liste. */
export const ALERTE_JOURS_D_AVANCE = 7

/** La vue d'ensemble regarde trente jours en arrière, aujourd'hui compris. */
export const JOURS_DU_QG = 30

/** Ce que les tuiles d'aujourd'hui tracent : douze jours, aujourd'hui en dernier. */
export const JOURS_DES_TUILES = 12

/** « D'habitude » : la moyenne des sept jours d'avant, chacun arrêté à la même heure. */
export const JOURS_DE_L_HABITUDE = 7

// ── Ce que le serveur envoie ──────────────────────────────────────────────

/** Une soirée pas encore close, telle que le QG la voit : des chiffres, jamais un prénom d'invité ni un quiz. */
export interface SoireeDuQg {
  spaceId: string
  /** Le nom qu'on lit de l'espace (`nomDeLEspace`), et l'avatar de son titulaire. */
  salon: { nom: string; avatar: string | null }
  etat: 'en-cours' | 'en-plan'
  /** Les invités inscrits ce soir, et ceux dont le téléphone est là. */
  inscrits: number
  connectes: number
  /** Le début de la soirée : sa première question jouée, sinon son premier invité. */
  depuis: number
  /** Son dernier signe de vie : une arrivée, une réponse, un quiz qui avance. */
  dernierSigne: number
  /** Les quiz qu'on y a déjà joués, celui en cours compris s'il a commencé. */
  quizJoues: number
  /** La partie en cours : sa phase, son numéro dans la soirée et où elle en est. Null entre deux quiz. */
  partie: { phase: string; quiz: number; question: number | null; questions: number | null } | null
  /** Un écran d'animateur est branché — la console, la télé, la barre d'un salon. */
  ecran: boolean
  /** Le miroir de cet espace est en retard : l'écran commun le dit déjà. */
  sauvegardeEnRetard: boolean
}

export interface DirectDuQg {
  maintenant: number
  soirees: SoireeDuQg[]
  /** Les téléphones d'invités connectés, toutes soirées confondues. */
  invitesConnectes: number
  /** Les profils passés ces cinq dernières minutes. */
  profilsEnLigne: number
  miroir: { enAttente: number; echecsConsecutifs: number; enEchecDepuis: string | null; espacesEnRetard: number } | null
  serveur: {
    env: string
    version: string | null
    enMarcheDepuisS: number
    memoireMo: number | null
    /** Le processeur d'un cœur, en moyenne sur la dernière minute — l'hébergeur gratuit n'en donne qu'un dixième. */
    cpuPct: number | null
    /** La part du temps où la boucle travaille : à cent, les réponses attendent leur tour. */
    bouclePct: number | null
    baseP95Ms: number | null
    /**
     * Ce qu'un joueur attend à l'instant : le 95ᵉ centile de toutes les routes
     * d'API sur la dernière minute, et combien d'appels (`Pouls.toutesLesRoutes`)
     * — le voyant du poste de commande. Absents d'un serveur d'avant.
     */
    routesP95Ms?: number | null
    routesParMin?: number
    connexions: number | null
  }
  /**
   * Les seuils des règles des alertes, tels que l'administrateur les a réglés
   * (`core/regles.ts`) : les voyants, les compteurs du direct et « À traiter »
   * s'y jugent, comme les règles — plus un seuil écrit dans le client. Absents
   * d'un serveur sans règles : ceux d'office.
   */
  seuils?: SeuilsDesRegles
}

/** Un chiffre d'aujourd'hui, et ce qu'il valait d'habitude à la même heure. */
export interface CompteDuJour {
  aujourdhui: number
  /** La moyenne des sept jours d'avant, chacun arrêté à la même heure ; null sans jour d'avant à comparer. */
  habituel: number | null
  /** Les douze derniers jours, du plus ancien à aujourd'hui (à l'heure qu'il est). */
  parJour: number[]
}

export const TUILES_DU_QG = ['profilsActifs', 'partiesDuJour', 'seriesDeCampagne', 'duels', 'nouveauxProfils', 'achats'] as const
export type TuileDuQg = (typeof TUILES_DU_QG)[number]

/** Des noms courts : à l'ordinateur, six tuiles tiennent sur une ligne, et un nom sur deux lignes décalait son chiffre. */
export const NOM_DE_LA_TUILE: Record<TuileDuQg, string> = {
  profilsActifs: 'Profils actifs',
  partiesDuJour: 'Quiz du jour',
  seriesDeCampagne: 'Séries de campagne',
  duels: 'Duels joués',
  nouveauxProfils: 'Nouveaux profils',
  achats: 'Achats en boutique',
}

/**
 * Un jour de la vue d'ensemble, de deux façons (le souhait du propriétaire du
 * 2 novembre 2026 : « le nombre de personnes unique qui participent mais aussi
 * pouvoir switcher sur la quantité peu importe l'utilisateur ») : qui a joué,
 * et combien de fois.
 */
export interface ParticipationsDuJour {
  jour: string
  /**
   * Les personnes qui ont joué ce jour-là, tous modes confondus : un profil
   * une fois, quoi qu'il ait joué ; un invité sans profil une fois par
   * soirée — rien ne dit que c'est le même d'une soirée à l'autre.
   */
  joueurs: number
  /**
   * Les joueurs de chaque mode, comptés de même : qui joue à deux modes
   * compte dans les deux, et ces chiffres ne s'additionnent pas.
   */
  modes: Record<ModeDuQg, number>
  /**
   * Les participations, sans regarder qui : chaque partie jouée seul — du
   * jour, de campagne, du Cabinet, un duel, une énigme du puits —, et en
   * soirée chaque invité qui a joué. Trois séries de campagne le même soir en
   * font trois.
   */
  parties: Record<ModeDuQg, number>
}

/** Ce qui attend un geste, en chiffres : `lesChosesATraiter` en fait la liste. */
export interface ATraiterDuQg {
  reserve: { joursDAvance: number } | null
  signalementsDuJour: { questions: number; joueurs: number }
  signalementsDeLaCampagne: { questions: number; joueurs: number }
  /** Les copies proposées au catalogue, à relire. */
  catalogue: number
  /** Les questions que les joueurs proposent au quiz du jour, à relire (`shared/propositions.ts`) ; absent d'un serveur d'avant. */
  propositions?: number
  /**
   * Les réponses de devinettes que les joueurs contestent au puits (« Ma réponse était juste ? »), à relire : combien de
   * devinettes, combien de réponses (`PuitsStore.aRelireAuQg`). Absent là où le puits n'existe pas, et d'un serveur d'avant.
   */
  puits?: { devinettes: number; contestations: number }
  /** La dernière tournée du rappel du soir, depuis le démarrage. */
  rappel: { jour: string; envoyes: number; echecs: number } | null
  /** Le dernier dépôt de la routine du matin, dans la réserve du jour et dans la base de la campagne. */
  routine: { jour: number | null; campagne: number | null }
  /** Le serveur : un arrêt net, des erreurs, Turso lent, la mémoire près du plafond (`shared/santeDuServeur.ts`). */
  serveur: AlertesDuServeur
  /**
   * Les règles des alertes qu'« À traiter » ne disait pas encore — le ressenti,
   * le taux d'erreur, un gel long, une version qui ralentit, le silence d'un
   * soir —, ouvertes à l'instant (`ReglesDuQg`, `shared/qgAlertes.ts`). Absent
   * d'un serveur d'avant.
   */
  alertes?: AlerteATraiter[]
  /** Le seuil de la réserve du quiz du jour, tel qu'on l'a réglé ; absent, celui du code (`ALERTE_JOURS_D_AVANCE`). */
  seuilDeLaReserve?: number
}

export interface VueDEnsemble {
  maintenant: number
  /** Le jour de Paris. */
  jour: string
  aujourdhui: Record<TuileDuQg, CompteDuJour>
  participations: ParticipationsDuJour[]
  /**
   * Les périodes de la barre du QG 2 — la dernière heure, 24 heures, sept
   * jours, trente —, chacune ses seaux, ses totaux et la période d'avant
   * (`shared/qgPeriodes.ts`), tirées des mêmes journaux : la page change de
   * période sans redemander ; et tout l'historique, ses trente derniers jours
   * des mêmes journaux, ceux d'avant de la mémoire du QG
   * (`activiteDeLHistorique`). Absent d'un serveur d'avant.
   */
  periodes?: Record<PeriodeDuPoste, ActiviteDUnePeriode>
  /** La campagne sous-mode par sous-mode, tirée des mêmes séries : la page de la campagne ne les relit pas. */
  campagne: CampagneDeLaVue
  /** Les duels contre Automate et contre un joueur, jour par jour, des mêmes séries. */
  duels: DuelsDeLaVue
  aTraiter: ATraiterDuQg
}

// ── Les jours de Paris ────────────────────────────────────────────────────

/**
 * Le premier instant du jour de Paris d'un instant, à la milliseconde : lu
 * dans le jour lui-même, jamais compté en heures — le jour du passage à
 * l'heure d'été n'en a que vingt-trois, celui du retour vingt-cinq.
 */
export function minuitDe(instant: number): number {
  const jour = jourDe(instant)
  // Vingt-six heures avant, on est toujours la veille : un jour en a vingt-cinq au plus.
  let avant = instant - 26 * 3_600_000
  let apres = instant
  while (apres - avant > 1) {
    const milieu = Math.floor((avant + apres) / 2)
    if (jourDe(milieu) === jour) apres = milieu
    else avant = milieu
  }
  return apres
}

/** Les minuits de Paris des `n` derniers jours, le plus ancien d'abord, celui d'aujourd'hui en dernier. */
export function minuitsDeParis(maintenant: number, n: number): number[] {
  const minuits = [minuitDe(maintenant)]
  while (minuits.length < n) minuits.unshift(minuitDe(minuits[0] - 1))
  return minuits
}

/** L'indice du jour d'un instant parmi les minuits ; -1 avant le premier. */
export function jourDeLInstant(minuits: readonly number[], quand: number): number {
  let bas = -1
  let haut = minuits.length - 1
  while (bas < haut) {
    const milieu = Math.ceil((bas + haut) / 2)
    if (minuits[milieu] <= quand) bas = milieu
    else haut = milieu - 1
  }
  return bas
}

/** Un fait daté : une partie commencée, un achat — et qui, pour compter des personnes. */
export interface Evenement {
  quand: number
  qui?: string
}

/**
 * Un chiffre du jour : aujourd'hui jusqu'à maintenant, et ce qu'il valait
 * d'habitude à la même heure — la moyenne des sept jours d'avant, chacun
 * arrêté au même écart de son minuit. Comparé à des journées entières, un
 * soir à 21 h se lisait toujours en baisse. `distincts` compte les personnes
 * (`qui`), pas les faits. `minuits` vient de `minuitsDeParis`, aujourd'hui en
 * dernier ; ce qui tombe avant le premier ou après maintenant ne compte pas.
 */
export function compteDuJour(
  evenements: readonly Evenement[],
  minuits: readonly number[],
  maintenant: number,
  { distincts = false }: { distincts?: boolean } = {},
): CompteDuJour {
  const n = minuits.length
  const ecart = maintenant - minuits[n - 1]
  // Chaque fait sans personne à compter compte seul : un nombre de plus, pas
  // une clé fabriquée dans un ensemble — trente jours de séries en faisaient
  // trois mille, à chaque vue d'ensemble (le banc bridé du 3 novembre 2026).
  const faits = minuits.map(() => 0)
  const faitsALHeure = minuits.map(() => 0)
  const personnes = distincts ? minuits.map(() => new Set<string>()) : null
  const personnesALHeure = distincts ? minuits.map(() => new Set<string>()) : null
  for (const e of evenements) {
    if (e.quand > maintenant) continue
    const i = jourDeLInstant(minuits, e.quand)
    if (i < 0) continue
    const aLHeure = e.quand - minuits[i] <= ecart
    if (personnes && personnesALHeure && e.qui !== undefined) {
      personnes[i].add(e.qui)
      if (aLHeure) personnesALHeure[i].add(e.qui)
    } else {
      faits[i]++
      if (aLHeure) faitsALHeure[i]++
    }
  }
  const duJour = (i: number) => faits[i] + (personnes ? personnes[i].size : 0)
  const aLaMemeHeure = (i: number) => faitsALHeure[i] + (personnesALHeure ? personnesALHeure[i].size : 0)
  const avant = minuits.map((_, i) => i).slice(Math.max(0, n - 1 - JOURS_DE_L_HABITUDE), n - 1)
  return {
    aujourdhui: duJour(n - 1),
    habituel: avant.length > 0 ? Math.round(avant.reduce((s, i) => s + aLaMemeHeure(i), 0) / avant.length) : null,
    parJour: minuits.map((_, i) => duJour(i)).slice(-JOURS_DES_TUILES),
  }
}

/** Le jour de Paris de chaque minuit : lu à midi, loin des deux bords. */
export function joursDesMinuits(minuits: readonly number[]): string[] {
  return minuits.map(m => jourDe(m + 12 * 3_600_000))
}

/** Une soirée telle que la participation la compte : quand, ses invités qui ont joué, et les profils parmi eux. */
export interface SoireeDesParticipations {
  quand: number
  joueurs: number
  /**
   * Les profils de ses invités qui ont joué : le même profil, en soirée puis
   * en campagne, ne fait qu'un joueur du jour. Absent — une fiche d'avant le
   * 14 octobre 2026, qui ne les dit pas —, chaque invité compte à part.
   */
  profils?: readonly string[]
}

/** Une partie jouée seul, telle que la participation la compte : quand, qui, à quel mode. */
export interface PartieDesParticipations {
  quand: number
  qui: string
  mode: Exclude<ModeDuQg, 'soiree'>
  /**
   * Sa fin, quand le journal la date — null tant qu'elle court, ou laissée en
   * route : l'entonnoir d'un mode compte les finies (`TotauxDUnePeriode.finies`,
   * le QG 2, lot 5). La participation ne la lit pas.
   */
  fin?: number | null
}

/** Ce qu'un seau de temps a vu : qui a joué, et combien de fois, mode par mode (`participationsParSeau`). */
export interface SeauDeParticipations {
  /** Le début du seau ; il finit au début du suivant — le dernier, à maintenant. */
  debut: number
  joueurs: number
  modes: Record<ModeDuQg, number>
  parties: Record<ModeDuQg, number>
}

/**
 * Chaque seau de temps — un jour, une heure, cinq minutes —, qui a joué et
 * combien de fois, mode par mode. Un profil compte une fois par seau parmi
 * les joueurs, une fois par mode dans son mode ; un invité sans profil, une
 * fois par soirée. Chaque partie jouée seul est une participation, et en
 * soirée chaque invité qui a joué — avec ou sans profil —, au seau où sa
 * soirée a commencé. `debuts`, croissants, bornent les seaux ; ce qui tombe
 * avant le premier ou après maintenant ne compte pas.
 */
export function participationsParSeau(
  solo: readonly PartieDesParticipations[],
  soirees: readonly SoireeDesParticipations[],
  debuts: readonly number[],
  maintenant: number,
): SeauDeParticipations[] {
  const seaux = debuts.map(() => ({
    tous: new Set<string>(),
    parMode: Object.fromEntries(MODES_DU_QG.map(m => [m, new Set<string>()])) as Record<ModeDuQg, Set<string>>,
    anonymes: 0,
    parties: Object.fromEntries(MODES_DU_QG.map(m => [m, 0])) as Record<ModeDuQg, number>,
  }))
  const indice = (quand: number) => (quand <= maintenant ? jourDeLInstant(debuts, quand) : -1)
  for (const e of solo) {
    const j = seaux[indice(e.quand)]
    if (!j) continue
    j.tous.add(e.qui)
    j.parMode[e.mode].add(e.qui)
    j.parties[e.mode]++
  }
  for (const s of soirees) {
    const j = seaux[indice(s.quand)]
    if (!j) continue
    const profils = new Set(s.profils ?? [])
    for (const p of profils) {
      j.tous.add(p)
      j.parMode.soiree.add(p)
    }
    j.anonymes += Math.max(0, s.joueurs - profils.size)
    j.parties.soiree += s.joueurs
  }
  return seaux.map((j, i) => {
    const modes = Object.fromEntries(MODES_DU_QG.map(m => [m, j.parMode[m].size + (m === 'soiree' ? j.anonymes : 0)])) as Record<ModeDuQg, number>
    return { debut: debuts[i], joueurs: j.tous.size + j.anonymes, modes, parties: j.parties }
  })
}

/**
 * Chaque jour, qui a joué et combien de fois, mode par mode : les seaux d'un
 * jour de Paris (`participationsParSeau`), nommés par leur jour.
 */
export function participationsParJour(
  solo: readonly PartieDesParticipations[],
  soirees: readonly SoireeDesParticipations[],
  minuits: readonly number[],
  maintenant: number,
): ParticipationsDuJour[] {
  const jours = joursDesMinuits(minuits)
  return participationsParSeau(solo, soirees, minuits, maintenant).map((s, i) => ({ jour: jours[i], joueurs: s.joueurs, modes: s.modes, parties: s.parties }))
}

// ── Ce qu'on lit ──────────────────────────────────────────────────────────

/** Une soirée est laissée en plan quand son dernier signe de vie date de six heures ou plus. */
export function etatDeLaSoiree(dernierSigne: number, maintenant: number): SoireeDuQg['etat'] {
  return maintenant - dernierSigne >= EN_PLAN_MS ? 'en-plan' : 'en-cours'
}

/**
 * Où en est une soirée, en mots et sans rien de son contenu : « Quiz 2 ·
 * question 7 sur 15 ». La question se compte à partir de 1 ; le moteur, lui,
 * la numérote à partir de 0.
 */
export function ouEnEstLaSoiree(s: Pick<SoireeDuQg, 'partie' | 'quizJoues' | 'etat'>): string {
  const p = s.partie
  if (!p) {
    if (s.quizJoues === 0) return 'Salle d’attente'
    return `Entre deux quiz · ${s.quizJoues} joué${s.quizJoues > 1 ? 's' : ''}`
  }
  const quiz = `Quiz ${p.quiz}`
  const sur = p.question !== null && p.questions !== null ? `${p.question + 1} sur ${p.questions}` : null
  switch (p.phase) {
    case 'pickPack':
      return 'Choix du quiz'
    case 'getReady':
    case 'intertitre':
      return sur ? `${quiz} · avant la question ${sur}` : `${quiz} · ça commence`
    case 'question':
    case 'observe':
    case 'cible':
      return sur ? `${quiz} · question ${sur}` : quiz
    case 'reveal':
      return sur ? `${quiz} · réponse de la question ${sur}` : quiz
    case 'finished':
      return `${quiz} · podium`
    default:
      return quiz
  }
}

/** L'espace insécable d'une durée ou d'une heure : au téléphone, « sans un geste depuis 8 » finissait une ligne, et « h 00 » ouvrait la suivante. */
const INSECABLE = ' '

/**
 * Une durée qu'on lit d'un coup d'œil : « 18 min », « 1 h 12 », « 3 j ».
 * Arrondie vers le bas : une soirée commencée il y a cinquante-neuf minutes
 * n'a pas encore « 1 h ».
 */
export function dureeEcrite(ms: number): string {
  const minutes = Math.floor(Math.max(0, ms) / 60_000)
  if (minutes < 1) return 'moins d’une minute'
  if (minutes < 60) return `${minutes}${INSECABLE}min`
  const heures = Math.floor(minutes / 60)
  if (heures < 24) return `${heures}${INSECABLE}h${INSECABLE}${String(minutes % 60).padStart(2, '0')}`
  return `${Math.floor(heures / 24)}${INSECABLE}j`
}

/**
 * Une durée de quelques secondes : « 42 s », « 1 min 12 s » — le temps d'une manche du Cabinet, que `dureeEcrite`
 * dirait « moins d'une minute ». Arrondie à la seconde ; au-delà d'une heure, `dureeEcrite`.
 */
export function dureeCourteEcrite(ms: number): string {
  const secondes = Math.round(Math.max(0, ms) / 1000)
  if (secondes < 60) return `${secondes}${INSECABLE}s`
  if (secondes < 3600) return `${Math.floor(secondes / 60)}${INSECABLE}min${secondes % 60 ? `${INSECABLE}${secondes % 60}${INSECABLE}s` : ''}`
  return dureeEcrite(ms)
}

const MOIS_ABREGES = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

/** « 14 sept. », « 1er oct. » : sous l'axe d'un graphique, où « septembre » ne tient pas trois fois au téléphone. */
export function jourAbrege(jour: string): string {
  const [, mois, quantieme] = jour.split('-').map(Number)
  return `${quantieme === 1 ? '1er' : quantieme} ${MOIS_ABREGES[mois - 1] ?? ''}`
}

/** L'heure de Paris d'un instant, « 21 h 04 » : celle de l'administrateur, où que tourne le serveur. */
export function heureEcrite(instant: number): string {
  const minutes = minutesDeParis(instant)
  return `${Math.floor(minutes / 60)}${INSECABLE}h${INSECABLE}${String(minutes % 60).padStart(2, '0')}`
}

/** Un instant passé, au jour de Paris : « aujourd’hui à 7 h 02 », « hier à 23 h 10 », « le 9 octobre ». */
export function quandEcrit(instant: number, maintenant: number): string {
  const jour = jourDe(instant)
  const aujourdhui = jourDe(maintenant)
  if (jour === aujourdhui) return `aujourd’hui à ${heureEcrite(instant)}`
  if (jour === jourAvant(aujourdhui)) return `hier à ${heureEcrite(instant)}`
  return `le ${jourEnToutesLettres(jour, true)}`
}

/**
 * Sous vingt d'habitude, un pourcentage ment : trois parties contre deux
 * feraient « 50 % de plus ». La tuile dit alors le chiffre d'habitude.
 */
export const HABITUDE_EN_POURCENTS = 20

/**
 * En deçà, un écart se dit sans couleur : −4 % d'un jour à l'autre est le
 * bruit d'une semaine, et sa flèche rouge se lisait comme une alerte (la revue
 * d'ergonomie du 4 novembre 2026, M3). La flèche reste, grise.
 */
export const ECART_FAIBLE_EN_POURCENTS = 10

export interface EcartALHabitude {
  sens: 'plus' | 'moins' | null
  /** Ce qu'on lit sous le chiffre : « 5 % », « 7 d’habitude », « comme d’habitude ». */
  texte: string
  /** Ce que le lecteur d'écran lit après, la flèche ne se lisant pas : « de plus que d’habitude ». */
  suite: string
  /** Moins de `ECART_FAIBLE_EN_POURCENTS` dans un sens ou dans l'autre : sa flèche ne se colore pas. */
  faible?: true
}

/** Un écart en pour cent, dit : son sens, son chiffre, ce que le lecteur d'écran lit après, et s'il est faible. */
export function ecartEnPourcents(pourcents: number, deQuoi: string): EcartALHabitude {
  return {
    sens: pourcents > 0 ? 'plus' : 'moins',
    texte: `${formatNumber(Math.abs(pourcents))} %`,
    suite: pourcents > 0 ? ` de plus ${deQuoi}` : ` de moins ${deQuoi}`,
    ...(Math.abs(pourcents) < ECART_FAIBLE_EN_POURCENTS && { faible: true as const }),
  }
}

/** Aujourd'hui comparé à la même heure des sept jours d'avant ; rien sans jour d'avant à comparer. */
export function ecartALHabitude(c: CompteDuJour): EcartALHabitude | null {
  if (c.habituel === null) return null
  const pareil = { sens: null, texte: 'comme d’habitude', suite: '' }
  if (c.habituel < HABITUDE_EN_POURCENTS) return c.aujourdhui === c.habituel ? pareil : { sens: null, texte: `${formatNumber(c.habituel)} d’habitude`, suite: '' }
  const pourcents = Math.round(((c.aujourdhui - c.habituel) / c.habituel) * 100)
  if (pourcents === 0) return pareil
  return ecartEnPourcents(pourcents, 'que d’habitude')
}

/**
 * Les graduations d'un axe qui part de zéro : quelques crans ronds — 1, 2 ou
 * 5 fois une puissance de dix, jamais moins d'un : on compte des personnes —,
 * le dernier au-dessus du maximum.
 */
export function graduations(max: number): number[] {
  if (!(max > 0)) return [0]
  const brut = max / 4
  const puissance = 10 ** Math.floor(Math.log10(brut))
  const pas = Math.max(1, [1, 2, 5, 10].map(m => m * puissance).find(p => p >= brut) ?? brut)
  return Array.from({ length: Math.ceil(max / pas) + 1 }, (_, i) => i * pas)
}

/**
 * La gravité d'une chose à traiter : celle de la règle des alertes qui la juge
 * (`REGLES_DU_QG`) — la même sur la page des alertes, dans « À traiter », sur
 * le rail et dans la barre ; « à faire », une tâche qui attend sans que rien ne
 * casse — relire, clore. La revue d'ergonomie du 4 novembre 2026 : la même
 * réserve à deux jours était rouge ici, « à surveiller » sur la page des
 * alertes.
 */
export type GraviteDUneChose = Gravite | 'a-faire'

const RANG_D_UNE_CHOSE: Record<GraviteDUneChose, number> = { ...RANG_DE_LA_GRAVITE, 'a-faire': 3 }

/** Rouge : critique ou sérieuse — ce qui casse déjà. « À surveiller » est ambre, une tâche neutre. */
export const estRouge = (g: GraviteDUneChose | null | undefined): boolean => g === 'critique' || g === 'serieux'

/** La pire gravité d'une liste ; null si elle est vide. La pastille de la barre et celle d'une page en prennent la couleur. */
export function pireGravite(choses: readonly { gravite: GraviteDUneChose }[]): GraviteDUneChose | null {
  let pire: GraviteDUneChose | null = null
  for (const c of choses) if (pire === null || RANG_D_UNE_CHOSE[c.gravite] < RANG_D_UNE_CHOSE[pire]) pire = c.gravite
  return pire
}

/** Les écrans du QG qu'une chose à traiter ouvre : celui où l'on agit. */
export type EcranDUneChose = 'soirees' | 'jour' | 'signalements' | 'catalogue' | 'puits' | 'serveur' | 'erreurs' | 'alertes' | 'reserves' | 'base' | 'direct'

/** Une chose qui attend un geste : ce qu'on lit, sa gravité, et l'écran où l'on agit. */
export interface ChoseATraiter {
  cle: string
  gravite: GraviteDUneChose
  titre: string
  detail: string
  /** L'écran du QG où l'on agit ; null, rien encore à ouvrir — la ligne suffit. */
  ecran: EcranDUneChose | null
  /** L'onglet de cet écran : « Ce qui gèle », pour un gel long. */
  onglet?: string
}

const pluriel = (n: number, mot: string, motPluriel = `${mot}s`) => `${n} ${n > 1 ? motPluriel : mot}`

/**
 * La routine du matin dépose chaque jour, dans la réserve du quiz du jour et
 * dans la base de la campagne : un matin sans rien arrive — l'hébergeur
 * dormait —, deux de suite, c'est qu'elle ne passe plus.
 */
export const ROUTINE_MUETTE_MS = 2 * 24 * 3_600_000

/**
 * La liste de ce qui attend un geste, la plus pressée d'abord — critique,
 * sérieuse, à surveiller, puis ce qui est à faire, chacune dans l'ordre où
 * elle s'écrit : un mode de jeu en panne, les soirées qui ne se sauvegardent
 * plus, le serveur arrêté net ou en erreur, la réserve qui baisse… Rien qui
 * n'attende pas : une liste qui dit toujours quelque chose ne se lit plus.
 * Chaque ligne mène où l'on agit — Turso, son quota et la sauvegarde à « Base
 * et miroir », un gel long à « Ce qui gèle ». `maintenant` date un arrêt net
 * (« hier à 23 h 10 ») ; sans lui, l'heure seule. Les seuils, ceux que le
 * direct prête (`DirectDuQg.seuils`) ; sans lui, ceux d'office.
 */
export function lesChosesATraiter(vue: ATraiterDuQg | null, direct: Pick<DirectDuQg, 'soirees' | 'miroir' | 'seuils'> | null, maintenant?: number): ChoseATraiter[] {
  const choses: ChoseATraiter[] = []
  const seuils = direct?.seuils ?? {}
  // Un mode de jeu que la veille du serveur voit tomber (`core/veille.ts`) : le téléphone de l'administrateur l'a sonné, s'il l'a allumé.
  const pannes = vue?.serveur.pannes ?? []
  if (pannes.length > 0) {
    const echecs = pannes.reduce((n, p) => n + p.echecs, 0)
    const premiere = Math.min(...pannes.map(p => p.depuis))
    choses.push({
      cle: 'panne',
      gravite: REGLE.panne.gravite,
      titre: espacesFines(`Panne : ${lesModes(pannes.map(p => p.mode))}`),
      detail: `depuis ${heureEcrite(premiere)} · ${pluriel(echecs, 'échec')}, le dernier à ${heureEcrite(Math.max(...pannes.map(p => p.dernierEchec)))}`,
      ecran: 'erreurs',
    })
  }
  const miroir = direct?.miroir
  if (miroir && (miroir.enEchecDepuis !== null || miroir.espacesEnRetard > 0)) {
    choses.push({
      cle: 'miroir',
      gravite: REGLE.miroir.gravite,
      // « Le miroir » ne disait rien à qui ne l'a pas écrit : ce qui casse, ce sont les soirées qui ne se gardent plus.
      titre: 'Les soirées ne se sauvegardent plus',
      detail: `${pluriel(miroir.enAttente, 'écriture')} en attente${miroir.espacesEnRetard > 0 ? `, ${pluriel(miroir.espacesEnRetard, 'salon')} en retard` : ''}`,
      // La page qui montre la sauvegarde de chaque salon : avant elle, la ligne n'ouvrait rien.
      ecran: 'base',
    })
  }
  const serveur = vue?.serveur
  if (serveur?.arretNet) {
    const vers = serveur.arretNet.vers
    choses.push({
      cle: 'arret-net',
      gravite: REGLE['arret-net'].gravite,
      titre: 'Le serveur s’est arrêté net',
      detail: `${maintenant === undefined ? `vers ${heureEcrite(vers)}` : quandEcrit(vers, maintenant)}, sans s’éteindre proprement`,
      ecran: 'serveur',
    })
  }
  if (serveur?.erreurs) {
    const e = serveur.erreurs
    choses.push({
      cle: 'erreurs',
      gravite: REGLE.erreurs.gravite,
      // Les seules à regarder : réglées ou ignorées, elles ne sonnent plus (`/admin#erreurs`).
      titre: e.n > 1 ? `${formatNumber(e.n)} erreurs serveur à regarder` : 'Une erreur serveur à regarder',
      detail: `depuis ${heureEcrite(e.depuis)} · ${e.source}`,
      ecran: 'erreurs',
    })
  }
  if (serveur?.memoireMo) {
    choses.push({
      cle: 'memoire',
      gravite: REGLE.memoire.gravite,
      titre: 'La mémoire approche du plafond',
      detail: `${formatNumber(serveur.memoireMo)} Mo sur ${MEMOIRE_DE_L_HEBERGEUR_MO} : au-delà, l’hébergeur arrête le serveur`,
      ecran: 'serveur',
    })
  }
  // Le quota de Turso, au rythme de la semaine : un mois qui le dépasse arrête la base de tous — « Base et miroir » dit quelles requêtes le prennent.
  if (serveur?.quota) {
    choses.push({
      cle: 'quota',
      // Le serveur l'a jugé passé son seuil : la règle dit sa gravité, critique aux quatre cinquièmes du mois.
      gravite: graviteOuverte('quota', serveur.quota.part),
      titre: 'Le quota de Turso',
      detail: `${enLignes(serveur.quota.luesSurTrenteJours)} lues en trente jours à ce rythme : ${formatNumber(serveur.quota.part)} % du quota`,
      ecran: 'base',
    })
  }
  if (serveur?.tursoLent) {
    choses.push({
      cle: 'turso-lent',
      gravite: REGLE['turso-lent'].gravite,
      titre: 'Turso répond lentement',
      detail: `${tempsDeReponse(serveur.tursoLent.p95)} pour 19 allers-retours sur 20, depuis ${heureEcrite(serveur.tursoLent.depuis)}`,
      ecran: 'base',
    })
  }
  const seuilDeLaReserve = vue?.seuilDeLaReserve ?? seuils.reserve ?? ALERTE_JOURS_D_AVANCE
  if (vue?.reserve && vue.reserve.joursDAvance < seuilDeLaReserve) {
    choses.push({
      cle: 'reserve',
      gravite: REGLE.reserve.gravite,
      titre: 'La réserve du quiz du jour',
      detail: `${pluriel(vue.reserve.joursDAvance, 'jour')} d’avance, l’alerte est à ${seuilDeLaReserve}`,
      // La réserve vit sur la page « Réserves et base » depuis le QG 2, lot 7 : la page du quiz du jour n'en garde qu'une ligne qui y mène.
      ecran: 'reserves',
    })
  }
  // Les deux modes se relisent sur une seule page (le choix du 14 octobre
  // 2026) : une seule ligne, qui dit d'où viennent ses questions. Les joueurs
  // se comptent par mode — le même signale peut-être aux deux.
  const signalees = vue ? vue.signalementsDuJour.questions + vue.signalementsDeLaCampagne.questions : 0
  if (vue && signalees > 0) {
    const { signalementsDuJour: j, signalementsDeLaCampagne: c } = vue
    choses.push({
      cle: 'signalements',
      gravite: 'a-faire',
      titre: signalees > 1 ? `${signalees} questions signalées` : 'Une question signalée',
      detail: [
        j.questions > 0 && `${j.questions} au quiz du jour (${pluriel(j.joueurs, 'joueur')})`,
        c.questions > 0 && `${c.questions} en campagne (${pluriel(c.joueurs, 'joueur')})`,
      ]
        .filter(Boolean)
        .join(' · '),
      ecran: 'signalements',
    })
  }
  // Une question du public attend sa relecture sur la page du quiz du jour : son auteur attend la réponse sur son accueil.
  if (vue?.propositions) {
    choses.push({
      cle: 'propositions',
      gravite: 'a-faire',
      titre: vue.propositions > 1 ? `${vue.propositions} questions du public à relire` : 'Une question du public à relire',
      detail: 'proposée au quiz du jour',
      ecran: 'jour',
    })
  }
  // Une réponse contestée au puits : le joueur attend qu'on la juge, et ses parties à venir aussi. Elle ne se lisait que
  // sur la page du puits, qu'il fallait ouvrir pour s'en apercevoir (le choix du propriétaire du 30 novembre 2026).
  if (vue?.puits && vue.puits.devinettes > 0) {
    const { devinettes, contestations } = vue.puits
    choses.push({
      cle: 'puits',
      gravite: 'a-faire',
      titre: devinettes > 1 ? `${devinettes} devinettes contestées au puits` : 'Une devinette contestée au puits',
      detail: `${pluriel(contestations, 'réponse')} à relire`,
      ecran: 'puits',
    })
  }
  if (vue && vue.catalogue > 0) {
    choses.push({
      cle: 'catalogue',
      gravite: 'a-faire',
      titre: vue.catalogue > 1 ? `${vue.catalogue} copies à relire` : 'Une copie à relire',
      detail: vue.catalogue > 1 ? 'proposées au catalogue' : 'proposée au catalogue',
      ecran: 'catalogue',
    })
  }
  // La routine du matin qui se tait : le poste la disait dans la carte du serveur, qu'il fallait relire chaque jour pour
  // s'en apercevoir (la revue d'expert du 4 novembre 2026, section 3). Jamais venue — un serveur sans routine —, rien.
  const routine = vue?.routine
  if (routine && maintenant !== undefined) {
    const muettes = (['jour', 'campagne'] as const).flatMap(r => {
      const dernier = routine[r]
      return dernier !== null && maintenant - dernier > ROUTINE_MUETTE_MS ? [{ r, dernier }] : []
    })
    if (muettes.length > 0) {
      choses.push({
        cle: 'routine',
        gravite: 'a-faire',
        titre: 'La routine du matin se tait',
        detail: muettes.map(m => `${m.r === 'jour' ? 'quiz du jour' : 'campagne'} : dernier dépôt ${quandEcrit(m.dernier, maintenant)}`).join(' · '),
        // Ses dépôts, jour par jour, et de quoi remplir à la main.
        ecran: 'reserves',
      })
    }
  }
  for (const s of direct?.soirees ?? []) {
    if (s.etat !== 'en-plan') continue
    choses.push({
      cle: `en-plan-${s.spaceId}`,
      gravite: 'a-faire',
      titre: 'Une soirée laissée en plan',
      detail: `${s.salon.nom}, ${pluriel(s.inscrits, 'invité')}`,
      // La page des soirées la clôt.
      ecran: 'soirees',
    })
  }
  // Le rappel du soir, jugé comme sa règle — sur cinq envois au moins, une part d'échecs passé son seuil : un échec sur
  // quatre-vingt-dix n'est pas une panne, et la ligne le disait, quand la page des alertes s'en taisait.
  if (vue?.rappel && rappelEnEchec(vue.rappel, seuils)) {
    choses.push({
      cle: 'rappel',
      gravite: REGLE.rappel.gravite,
      titre: 'Le rappel du soir',
      detail: `${pluriel(vue.rappel.echecs, 'envoi')} en échec sur ${vue.rappel.envoyes + vue.rappel.echecs}`,
      // Sa page dit chaque tournée : envoyés, ouverts, échecs.
      ecran: 'jour',
    })
  }
  // Les règles venues avec la page des alertes, à leur gravité : chacune mène où l'on agit — l'onglet compris —, la page
  // des alertes ne dit que la règle et son seuil.
  for (const a of vue?.alertes ?? []) {
    const regle = REGLE[a.cle]
    choses.push({
      cle: `alerte:${a.cle}`,
      gravite: regle.gravite,
      titre: regle.nom,
      detail: `${a.cause} · depuis ${heureEcrite(a.depuis)}`,
      ecran: regle.page,
      ...(regle.onglet && { onglet: regle.onglet }),
    })
  }
  // La plus pressée d'abord, chacune à son rang dans l'ordre où elle s'est écrite.
  return choses.map((c, i) => [c, i] as const).sort(([a, i], [b, j]) => RANG_D_UNE_CHOSE[a.gravite] - RANG_D_UNE_CHOSE[b.gravite] || i - j).map(([c]) => c)
}

// ── La page des soirées ───────────────────────────────────────────────────

/** Quand on joue, et la taille des salles, se lisent sur quatre-vingt-dix jours : trente n'en disent pas assez — quatre samedis. */
export const JOURS_DES_SOIREES = 90

/** Les jours de la semaine, lundi d'abord : le nom que lit le lecteur d'écran, et celui qui tient sous une barre au téléphone. */
export const JOURS_DE_LA_SEMAINE = [
  { nom: 'lundi', court: 'lun.' },
  { nom: 'mardi', court: 'mar.' },
  { nom: 'mercredi', court: 'mer.' },
  { nom: 'jeudi', court: 'jeu.' },
  { nom: 'vendredi', court: 'ven.' },
  { nom: 'samedi', court: 'sam.' },
  { nom: 'dimanche', court: 'dim.' },
] as const

/** Le jour de la semaine d'un instant, du lundi (0) au dimanche (6) : lu dans le jour de Paris, jamais dans celui du serveur. */
export function jourDeLaSemaine(instant: number): number {
  const [annee, mois, quantieme] = jourDe(instant).split('-').map(Number)
  return (new Date(Date.UTC(annee, mois - 1, quantieme)).getUTCDay() + 6) % 7
}

/**
 * La taille d'une salle : les invités qui y ont joué, par tranches de cinq, et
 * une seule au-delà de vingt — le nom entier pour le lecteur d'écran, le court
 * sous une barre.
 */
export const TRANCHES_DE_SALLE = [
  { jusqua: 5, nom: '1 à 5 invités', court: '1 à 5' },
  { jusqua: 10, nom: '6 à 10 invités', court: '6 à 10' },
  { jusqua: 15, nom: '11 à 15 invités', court: '11 à 15' },
  { jusqua: 20, nom: '16 à 20 invités', court: '16 à 20' },
  { jusqua: Infinity, nom: '21 invités et plus', court: '21 et +' },
] as const

export function trancheDeSalle(joueurs: number): number {
  return TRANCHES_DE_SALLE.findIndex(t => joueurs <= t.jusqua)
}

/** Une soirée de l'historique, telle que le QG la voit : son salon et ses chiffres — ni son titre, ni un prénom d'invité. */
export interface SoireeRangeeDuQg {
  /** Son nom : sa date et deux empreintes, rien de ce que son animateur a écrit (`archiveIdOf`). */
  id: string
  spaceId: string
  salon: SoireeDuQg['salon']
  /** Sa première question jouée. */
  quand: number
  /** Les invités qui y ont joué. */
  invites: number
  quiz: number
  questions: number
  /** Pas encore close : elle se joue encore, ou on l'a laissée en plan. */
  ouverte: boolean
}

/** Ce que le bilan lit d'une soirée. */
export interface ChiffresDUneSoiree {
  quand: number
  /** Les invités qui y ont joué. */
  joueurs: number
  quiz: number
  questions: number
}

export interface BilanDesSoirees {
  /** Les trente derniers jours, aujourd'hui compris — et combien de soirées les trente d'avant. */
  trenteJours: { soirees: number; avant: number; invites: number; quiz: number; questions: number; invitesMediane: number | null }
  /** Les soirées des quatre-vingt-dix jours, par jour de la semaine de leur première question, lundi d'abord. */
  parJourDeLaSemaine: number[]
  /** Les mêmes, par taille de salle (`TRANCHES_DE_SALLE`). */
  parTaille: number[]
}

export interface PageDesSoirees extends BilanDesSoirees {
  maintenant: number
  /** Les soirées des trente jours, la plus récente d'abord. */
  historique: SoireeRangeeDuQg[]
}

/** La médiane : une salle de quatre-vingts ne la tire pas à elle comme une moyenne. Null sans valeur. */
function mediane(valeurs: readonly number[]): number | null {
  if (valeurs.length === 0) return null
  const triees = [...valeurs].sort((a, b) => a - b)
  const milieu = Math.floor(triees.length / 2)
  return triees.length % 2 === 1 ? triees[milieu] : (triees[milieu - 1] + triees[milieu]) / 2
}

/**
 * Ce que disent les soirées : les trente derniers jours en chiffres, puis
 * quand on joue et la taille des salles, sur quatre-vingt-dix. `minuits`
 * vient de `minuitsDeParis(maintenant, JOURS_DES_SOIREES)` ; une soirée compte
 * au jour de sa première question.
 */
export function bilanDesSoirees(soirees: readonly ChiffresDUneSoiree[], minuits: readonly number[], maintenant: number): BilanDesSoirees {
  const n = minuits.length
  const debutDuMois = minuits[Math.max(0, n - JOURS_DU_QG)]
  const debutDAvant = minuits[Math.max(0, n - 2 * JOURS_DU_QG)]
  const vues = soirees.filter(s => s.quand >= minuits[0] && s.quand <= maintenant)
  const duMois = vues.filter(s => s.quand >= debutDuMois)
  const somme = (f: (s: ChiffresDUneSoiree) => number) => duMois.reduce((t, s) => t + f(s), 0)
  const parJourDeLaSemaine = JOURS_DE_LA_SEMAINE.map(() => 0)
  const parTaille = TRANCHES_DE_SALLE.map(() => 0)
  for (const s of vues) {
    parJourDeLaSemaine[jourDeLaSemaine(s.quand)]++
    // Une fiche d'avant les fiches ne compte personne : elle n'a pas de taille.
    if (s.joueurs > 0) parTaille[trancheDeSalle(s.joueurs)]++
  }
  return {
    trenteJours: {
      soirees: duMois.length,
      avant: vues.filter(s => s.quand >= debutDAvant && s.quand < debutDuMois).length,
      invites: somme(s => s.joueurs),
      quiz: somme(s => s.quiz),
      questions: somme(s => s.questions),
      invitesMediane: mediane(duMois.filter(s => s.joueurs > 0).map(s => s.joueurs)),
    },
    parJourDeLaSemaine,
    parTaille,
  }
}

// ── Le journal des gestes ─────────────────────────────────────────────────

/**
 * Ce que l'administrateur fait d'ici se note — un profil supprimé, un salon
 * renommé, une question retirée, une soirée laissée en plan close, un bandeau
 * posé, une annonce à tous —, rangé par ce que le geste touche : la page du
 * journal filtre par là. « Autre » : une route qui n'a pas dit sa phrase
 * (`server/src/core/journalDesGestes.ts`).
 */
export const SORTES_DE_GESTES = ['soiree', 'profil', 'salon', 'catalogue', 'jour', 'campagne', 'duel', 'puits', 'maintenance', 'annonce', 'erreur', 'autre'] as const
export type SorteDeGeste = (typeof SORTES_DE_GESTES)[number]

export const NOM_DE_LA_SORTE: Record<SorteDeGeste, string> = {
  soiree: 'Soirées',
  profil: 'Profils',
  salon: 'Salons',
  catalogue: 'Catalogue',
  jour: 'Quiz du jour',
  campagne: 'Campagne',
  duel: 'Duels',
  // Une réponse contestée d'une devinette, acceptée ou refusée (le 29 novembre 2026) : le contenu du puits.
  puits: 'Puits',
  maintenance: 'Maintenance',
  annonce: 'Annonces',
  erreur: 'Erreurs',
  autre: 'Autres',
}

/** Un geste de l'administrateur, tel que le journal le rend. */
export interface GesteDuQg {
  id: string
  quand: number
  sorte: SorteDeGeste
  /** Ce qu'on lit, une phrase : « Profil supprimé : Léa (@lea) ». */
  resume: string
  /** Ce qu'il visait — un profil, un espace, une question —, pour retrouver les gestes d'un même joueur. */
  cible: string | null
}

export interface JournalDuQg {
  gestes: GesteDuQg[]
  /** De quoi demander la page d'après ; null, le journal commence là. */
  suite: string | null
}

/** Ce qu'une page du journal montre d'un coup : une soirée d'administration y tient. */
export const GESTES_PAR_PAGE = 50

/**
 * Les gestes rangés par jour de Paris, dans l'ordre où ils arrivent — le plus
 * récent d'abord : « Aujourd’hui », « Hier », « lundi 12 octobre », et
 * l'année quand ce n'est pas celle d'aujourd'hui.
 */
export function gestesParJour(gestes: readonly GesteDuQg[], maintenant: number): { jour: string; titre: string; gestes: GesteDuQg[] }[] {
  const aujourdhui = jourDe(maintenant)
  const groupes: { jour: string; titre: string; gestes: GesteDuQg[] }[] = []
  for (const g of gestes) {
    const jour = jourDe(g.quand)
    let groupe = groupes.at(-1)
    if (groupe?.jour !== jour) {
      const titre =
        jour === aujourdhui
          ? 'Aujourd’hui'
          : jour === jourAvant(aujourdhui)
            ? 'Hier'
            : `${jourEnToutesLettres(jour)}${jour.slice(0, 4) === aujourdhui.slice(0, 4) ? '' : ` ${jour.slice(0, 4)}`}`
      groupe = { jour, titre, gestes: [] }
      groupes.push(groupe)
    }
    groupe.gestes.push(g)
  }
  return groupes
}
