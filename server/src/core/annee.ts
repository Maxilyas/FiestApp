// L'année d'un joueur, au serveur (`shared/annee.ts`, le plan
// `retours/2026-12-07/retrospective/plan.md`) : ce qu'il faut lire pour
// remplir ses écrans, et rien de neuf en base — aucune table.
//
// Deux lectures, gardées à part. Le relevé de tous, pour la personnalité et
// les « plus que N % » : quelques lectures groupées, faites seulement quand
// quelqu'un ouvre sa page — jamais au démarrage —, une seule en vol, gardée
// six heures au plus. Puis l'année d'un joueur : ses traits, tirés du relevé,
// et ce que le relevé ne garde pas — ses réponses une à une, ses questions,
// ses duels, sa collection —, lu pour lui seul et gardé quelques minutes.
//
// Tout ce qui se dérive est pur (`releveDeLAnnee`, `anneeDe`, et les aides qui
// choisissent quoi relire) : les épreuves le jouent sans base. Le magasin ne
// fait que lire et passer.

import { clientDistant, type Client } from './distante'
import { sousLeNom, suivre } from './gels'
import { rendreLaMain } from './tourniquet'
import { decodeDetail, type ProfileRec, type ProfileStore } from '../auth/profiles'
import { minuitDe } from '../../../shared/qg'
import { jourDe, minutesDeParis, plusLongueSerie } from '../../../shared/jour'
import { SEUILS, apparenceDeLAvatar, soireeQuiCompte, type GainSoiree, type ReleveSoiree } from '../../../shared/profil'
import { nomsAffiches } from '../../../shared/homonymes'
import { divin } from '../../../shared/divins'
import { avatarsALui } from '../../../shared/album'
import { compagnon as compagnonDuCatalogue, compagnonDeLaNiche } from '../../../shared/compagnons'
import { theme } from '../../../shared/themes'
import { fond } from '../../../shared/fonds'
import { MOTIFS } from '../../../shared/motifs'
import { resultatDuDuel, type DuelRaconte, type ReleveDesDuels } from '../../../shared/duels'
import type { Paliers } from '../../../shared/branches'
import { SOUS_THEMES } from '../../../shared/sousThemes'
import { sqlDansLaBase } from '../../../shared/horsDeLaBase'
import { TAUX_A_PRIORI, niveauDeQuestion } from '../../../shared/campagne'
import { deplier } from '../../../shared/cabinet/pieces'
import { idDeLaBase } from './quizToutPret'
import {
  JOUEURS_POUR_COMPARER,
  TRAITS_VIDES,
  JUMEAU_QCM_PAR_CATEGORIE,
  borneDeWilson,
  personnaliteDe,
  rangDeKaamelott,
  rareteDe,
  ressemblanceDeSavoir,
  scoreDeSavoir,
  seuilDesNiches,
  type AnneeDUnJoueur,
  type NicheDeLAnnee,
  type RecordDeLAnnee,
  type JoueurDeLAnnee,
  type ModeDeLAnnee,
  type PersonnaliteTiree,
  type QuestionDeLAnnee,
  type TraitsDeLAnnee,
} from '../../../shared/annee'

const HEURE_MS = 3_600_000

/**
 * Le relevé de tous se garde six heures au plus : il relit les réponses de
 * l'année entière de tout le monde — au quota de Turso, une fois par visite, il
 * coûterait autant que la page elle-même chez chaque joueur. Six heures, ce
 * qu'une part de « 7 % des joueurs » peut attendre pour bouger d'un point.
 */
export const RELEVE_DE_L_ANNEE_GARDE_MS = 6 * HEURE_MS

/** Et l'année d'un joueur, quelques minutes : la page se rouvre, se partage, revient de l'affiche, sans tout relire. */
export const ANNEE_D_UN_JOUEUR_GARDEE_MS = 5 * 60_000

/** Les années de joueurs gardées à la fois, au plus : une visite de toute la salle ne garde pas tout le serveur en mémoire. */
const ANNEES_GARDEES_MAX = 500

/** Une catégorie se juge sur autant de QCM au moins (reine, bête noire) ; son progrès, sur autant chaque mois. */
const QCM_POUR_UNE_CATEGORIE = 20
const QCM_POUR_UN_MOIS = 10

/** Un réflexe moyen se compare à ceux qui en ont autant de bonnes réponses chronométrées : sur trois, il ne dit rien. */
const REFLEXES_POUR_COMPARER = 10

/** Un rival, c'est au moins deux duels contre lui ; un acolyte, deux soirées ensemble ; un QG, deux soirées chez lui. */
const DUELS_POUR_UN_RIVAL = 2
const SOIREES_POUR_UN_ACOLYTE = 2
const SOIREES_POUR_UN_QG = 2

/** Les candidats relus pour nommer un rival ou un acolyte : le premier peut être suspendu, masqué, ou parti. */
const CANDIDATS_RELUS = 5

/** Les bornes rondes de bonnes réponses que l'année fête — la plus haute franchie, et le jour. */
export const BORNES_DES_JALONS = [100, 500, 1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000] as const

/** Les secondes de l'histogramme du réflexe : de 0 à 19 s, la dernière case comptant tout ce qui va au-delà. */
const SECONDES_DE_L_HISTOGRAMME = 20

/** Les tables d'achats que le solde retranche (`partsDesSoldes`) : un achat par ligne, au prix payé. */
const TABLES_DES_ACHATS = ['profile_achats', 'profile_compagnons', 'profile_fonds', 'profile_motifs', 'profile_vies', 'profile_sabliers', 'profile_eclats_achetes', 'profile_assauts'] as const

/** Les candidats relus pour nommer un détenteur de record ou un jumeau : le premier peut être parti entre deux relevés. */
const DETENTEURS_RELUS = 3

// ——— Les jours et les mois de Paris ———

const minuitDuJour = (jour: string) => {
  const [a, m, j] = jour.split('-').map(Number)
  return minuitDe(Date.UTC(a, m - 1, j, 12))
}

/**
 * L'année que la page montre un jour donné : celle du calendrier, sauf en
 * janvier — l'année d'avant, qui vient de finir. Du 1er décembre au 31 janvier,
 * c'est donc celle de décembre (le plan, « l'année montrée »).
 */
export function anneeMontree(aujourdhui: string): number {
  const annee = Number(aujourdhui.slice(0, 4))
  return aujourdhui.slice(5, 7) === '01' ? annee - 1 : annee
}

/** Les bornes d'une année à Paris : ses deux jours, ses deux minuits, et le minuit du 1er de chaque mois de février à décembre. */
export function bornesDeLAnnee(annee: number) {
  const debut = `${annee}-01-01`
  const fin = `${annee + 1}-01-01`
  const mois = Array.from({ length: 11 }, (_, i) => minuitDuJour(`${annee}-${String(i + 2).padStart(2, '0')}-01`))
  return { debut, fin, debutMs: minuitDuJour(debut), finMs: minuitDuJour(fin), mois }
}

const moisDuJour = (jour: string) => Number(jour.slice(5, 7)) - 1
/** Le jour de la semaine d'un jour de Paris, du lundi (0) au dimanche (6) : lu au calendrier, sans fuseau. */
const jourDeLaSemaine = (jour: string) => {
  const [a, m, j] = jour.split('-').map(Number)
  return (new Date(Date.UTC(a, m - 1, j)).getUTCDay() + 6) % 7
}

// ——— Ce que le relevé lit ———

/** Une ligne d'expérience d'une soirée de l'année, telle que la base la garde. */
export interface SoireeLue {
  profil: string
  espace: string
  soiree: string
  creeLe: number
  detail: string
}

/** Ce que le relevé lit de tous, d'un lot — et la fiche de chaque soirée de l'année, de l'historique. */
export interface LignesDeTous {
  annee: number
  soirees: SoireeLue[]
  /** Chaque soirée rangée de l'année : quand sa première question s'est jouée, combien d'invités y ont joué. */
  fiches: { espace: string; soiree: string; quand: number; joueurs: number }[]
  /** Ses parties du quiz du jour : leur jour, et quand il les a commencées. */
  parties: { profil: string; jour: string; commenceeLe: number }[]
  /**
   * Ses réponses du quiz du jour, par catégorie, par mois et par la difficulté estimée que la réserve garde à la
   * question (de 1 à 5, null sans elle), sans les questions annulées pour tous.
   */
  duJour: { profil: string; categorie: string | null; mois: number; difficulte?: number | null; repondues: number; justes: number; chrono: number; ms: number }[]
  /**
   * Ses réponses de campagne, par mode, catégorie et mois : `repondues` et
   * `justes` toutes ensemble ; `nues`, celles qui mesurent son savoir — un QCM
   * nu, ni révision ni réponse aidée (`reponseNue`), ou du Cabinet une pièce
   * jugée juste ou fausse sur une question de la base, le Pari et le Mot
   * mystère —, la seule base de sa précision (« une précision ne compte que
   * les QCM »). Et la marche où la partie a posé la question (`niveau`,
   * `facile`… `expert`) : le niveau façon Kaamelott compare chacun à ce que
   * tous font au même niveau, dans la même source.
   */
  campagne: { profil: string; mode: string; categorie: string | null; niveau: string | null; mois: number; repondues: number; justes: number; nues: number; nuesJustes: number }[]
  /** La première réponse de campagne de chacune de ses heures : ses jours joués, et l'heure de sa première partie. */
  heures: { profil: string; premiere: number }[]
  duels: { profil: string; n: number }[]
  cabinet: { profil: string; n: number }[]
  /** La feuille de présence du QG (`qg_presences`) : un jour, un profil, la minute de sa première partie. */
  presences: { jour: string; qui: string; premiere: number }[]
  /** Les records : ses confettis dépensés dans l'année, ses Éclats tombés dans l'année (ni offerts, ni achetés). */
  depenses: { profil: string; n: number }[]
  eclats: { profil: string; n: number }[]
  /** Le solde de chaque profil aujourd'hui, à la règle de l'économie du QG (`soldeDesParts`), et s'il est suspendu. */
  soldes: { profil: string; solde: number; suspendu: boolean }[]
}

/** Une soirée d'un joueur qui compte (`soireeQuiCompte`). */
export interface SoireeDuJoueur {
  /** `espace|soirée` : deux espaces peuvent donner le même nom à deux soirées d'avant l'empreinte. */
  cle: string
  espace: string
  soiree: string
  jour: string
  releve: ReleveSoiree
}

/** Ce que le relevé garde de chaque joueur de l'année. */
export interface JoueurDuReleve {
  traits: TraitsDeLAnnee
  personnalite: PersonnaliteTiree
  /** Ses réponses envoyées, tous modes, et mode par mode. */
  questions: number
  parMode: Record<ModeDeLAnnee, number>
  /** Ses jours joués, chacun la minute (Paris) de sa première partie quand on la connaît. */
  jours: Map<string, number | null>
  soirees: SoireeDuJoueur[]
  /** Ses parties du quiz du jour. */
  parties: { jour: string; commenceeLe: number }[]
  /** Ses QCM par catégorie, mois par mois — sa bête noire dit ce qu'elle a gagné de son premier mois au dernier. */
  categoriesParMois: Map<string, { qcm: number; justes: number }[]>
  /**
   * Son savoir au-delà de ce qu'on attendait (`scoreDeSavoir`), sur ses réponses de difficulté connue — la campagne et
   * les duels, le Pari et le Mot mystère du Cabinet, le quiz du jour —, chacune à sa source et à sa marche ; null sous le seuil.
   */
  savoir: number | null
}

export interface ReleveDeLAnnee {
  annee: number
  joueurs: Map<string, JoueurDuReleve>
  /** Chaque soirée de l'année, par sa clé : son jour, ses invités, et le rang de chaque profil qui y compte. */
  soirees: Map<string, { espace: string; soiree: string; jour: string; invites: number | null; rangs: Map<string, { rang: number; joueurs: number }> }>
  /** Combien de joueurs de l'année ont chaque personnalité, par sa clé. */
  personnalites: Map<string, number>
  /** Les joueurs de l'année : ceux qui ont répondu à une question ou joué un jour. */
  sur: number
  /** Les totaux de questions de chacun, et les réflexes moyens de ceux qui en ont assez, triés : les « plus que N % ». */
  totaux: number[]
  reflexes: number[]
  /** Toutes les réponses de l'année, tous joueurs et tous modes, comptées comme le total de chacun. */
  reponsesDeTous: number
  /** Les savoirs de ceux qui en ont un (`scoreDeSavoir`), triés : le niveau façon Kaamelott. */
  savoirs: number[]
  /** Les records : le solde d'aujourd'hui, les confettis dépensés et les Éclats tombés dans l'année, au-dessus de zéro. */
  records: Record<'riche' | 'depensier' | 'eclats', Map<string, number>>
  /** Les profils suspendus, que le solde de tous dit : ils ne détiennent aucun record, ni ne comptent. */
  suspendus: Set<string>
}

const MODE_DE_LA_CAMPAGNE = (mode: string): ModeDeLAnnee => (mode === 'duel' || mode === 'rencontre' ? 'duels' : mode === 'cabinet' ? 'cabinet' : 'campagne')

const douzeMois = () => Array.from({ length: 12 }, () => ({ qcm: 0, justes: 0 }))

/**
 * D'où vient une réponse dont la difficulté est connue, pour le niveau façon Kaamelott : chaque source a ses marches,
 * et une réponse ne se compare qu'à ce que tous font à la même marche de la même source — une « difficile » du quiz du
 * jour, estimée par la réserve, n'est pas une « difficile » de la campagne, tirée sur la mesure. Les soirées n'en sont
 * pas : la marche de leurs questions ne se lit que dans leurs archives, et le relevé n'en ouvre aucune.
 */
export type SourceDuSavoir = 'campagne' | 'cabinet' | 'jour'
export const cleDuNiveau = (source: SourceDuSavoir, niveau: string) => `${source}|${niveau}`

interface Accumule {
  soirees: SoireeDuJoueur[]
  parties: { jour: string; commenceeLe: number }[]
  qcm: number
  justes: number
  moities: [{ qcm: number; justes: number }, { qcm: number; justes: number }]
  reflexes: number
  reflexesMs: number
  campagne: number
  duels: number
  cabinet: number
  jours: Map<string, number | null>
  categories: Map<string, { qcm: number; justes: number }[]>
  parMode: Record<ModeDeLAnnee, number>
  /** Ses réponses de difficulté connue par source et par marche (`cleDuNiveau` : `jour|facile`…) : le niveau façon Kaamelott. */
  parNiveau: Record<string, { qcm: number; justes: number }>
}

const accumule = (): Accumule => ({
  parNiveau: {},
  soirees: [],
  parties: [],
  qcm: 0,
  justes: 0,
  moities: [
    { qcm: 0, justes: 0 },
    { qcm: 0, justes: 0 },
  ],
  reflexes: 0,
  reflexesMs: 0,
  campagne: 0,
  duels: 0,
  cabinet: 0,
  jours: new Map(),
  categories: new Map(),
  parMode: { soirees: 0, jour: 0, campagne: 0, duels: 0, cabinet: 0 },
})

/** Un jour joué, et la minute de sa première partie s'il la sait : la plus tôt l'emporte. */
function noterUnJour(a: Accumule, jour: string, instant: number | null) {
  // Une ligne datée d'un autre jour que le sien (un crédit d'après minuit) dit le jour, pas l'heure.
  const minute = instant !== null && jourDe(instant) === jour ? minutesDeParis(instant) : null
  const deja = a.jours.get(jour)
  if (deja === undefined) a.jours.set(jour, minute)
  else if (minute !== null && (deja === null || minute < deja)) a.jours.set(jour, minute)
}

function noterUneCategorie(a: Accumule, categorie: string | null | undefined, mois: number, qcm: number, justes: number) {
  if (!categorie || qcm <= 0) return
  let c = a.categories.get(categorie)
  if (!c) a.categories.set(categorie, (c = douzeMois()))
  c[mois].qcm += qcm
  c[mois].justes += justes
}

function noterDesQcm(a: Accumule, mois: number, qcm: number, justes: number) {
  a.qcm += qcm
  a.justes += justes
  const moitie = a.moities[mois < 6 ? 0 : 1]
  moitie.qcm += qcm
  moitie.justes += justes
}

/**
 * Le relevé de l'année, de ce que la base a dit de tous : chaque joueur, ses
 * traits (`TraitsDeLAnnee`) et sa personnalité — la même règle pour tous
 * (`personnaliteDe`), sans quoi « 7 % des joueurs » ne voudrait rien dire —,
 * et ce qu'il faut pour comparer. Pur.
 */
export function releveDeLAnnee(l: LignesDeTous): ReleveDeLAnnee {
  const par = new Map<string, Accumule>()
  const de = (qui: string) => {
    let a = par.get(qui)
    if (!a) par.set(qui, (a = accumule()))
    return a
  }
  const annee = String(l.annee)
  const dansLAnnee = (jour: string) => jour.startsWith(annee)
  const fiches = new Map(l.fiches.map(f => [`${f.espace}|${f.soiree}`, f]))
  const soirees: ReleveDeLAnnee['soirees'] = new Map()

  for (const s of l.soirees) {
    const jour = s.soiree.slice(0, 10)
    if (!dansLAnnee(jour)) continue
    const { gain, releve } = decodeDetail(s.detail) as { gain: GainSoiree; releve: ReleveSoiree }
    // Une soirée jouée seul ne compte pas (invariant 19) : ni pour ses chiffres, ni pour sa personnalité.
    if (!soireeQuiCompte(gain)) continue
    const cle = `${s.espace}|${s.soiree}`
    const a = de(s.profil)
    const fiche = fiches.get(cle)
    a.soirees.push({ cle, espace: s.espace, soiree: s.soiree, jour, releve })
    noterUnJour(a, jour, fiche?.quand ?? s.creeLe)
    const mois = moisDuJour(jour)
    a.parMode.soirees += releve.reponses
    noterDesQcm(a, mois, releve.qcm, releve.justes)
    a.reflexes += releve.justes
    a.reflexesMs += releve.tempsJustesMs
    for (const [categorie, c] of Object.entries(releve.categories ?? {})) noterUneCategorie(a, categorie, mois, c.questions, c.justes)
    let soiree = soirees.get(cle)
    if (!soiree) soirees.set(cle, (soiree = { espace: s.espace, soiree: s.soiree, jour, invites: fiche ? fiche.joueurs : null, rangs: new Map() }))
    soiree.rangs.set(s.profil, { rang: releve.rang, joueurs: releve.joueurs })
  }
  for (const p of l.parties) {
    if (!dansLAnnee(p.jour)) continue
    const a = de(p.profil)
    a.parties.push({ jour: p.jour, commenceeLe: p.commenceeLe })
    noterUnJour(a, p.jour, p.commenceeLe)
  }
  // Ce que tous font à chaque marche de chaque source : le niveau façon Kaamelott compare chacun à eux, pas à zéro.
  const deTous: Record<string, { qcm: number; justes: number }> = {}
  const noterUnNiveau = (a: Accumule, cle: string, qcm: number, justes: number) => {
    if (qcm <= 0) return
    for (const n of [(a.parNiveau[cle] ??= { qcm: 0, justes: 0 }), (deTous[cle] ??= { qcm: 0, justes: 0 })]) {
      n.qcm += qcm
      n.justes += justes
    }
  }
  for (const r of l.duJour) {
    const a = de(r.profil)
    a.parMode.jour += r.repondues
    noterDesQcm(a, r.mois, r.repondues, r.justes)
    noterUneCategorie(a, r.categorie, r.mois, r.repondues, r.justes)
    a.reflexes += r.chrono
    a.reflexesMs += r.ms
    // La difficulté estimée de la réserve, ramenée aux marches de la campagne comme le QG la juge (`niveauDeQuestion`).
    if (typeof r.difficulte === 'number' && TAUX_A_PRIORI[r.difficulte] !== undefined) noterUnNiveau(a, cleDuNiveau('jour', niveauDeQuestion(r.difficulte)), r.repondues, r.justes)
  }
  for (const r of l.campagne) {
    const a = de(r.profil)
    const mode = MODE_DE_LA_CAMPAGNE(r.mode)
    a.parMode[mode] += r.repondues
    if (mode === 'campagne') a.campagne += r.repondues
    noterDesQcm(a, r.mois, r.nues, r.nuesJustes)
    noterUneCategorie(a, r.categorie, r.mois, r.nues, r.nuesJustes)
    // Une réponse nue seulement — `nues` écarte déjà les révisions, les aidées, les formes et le Filet. Le Cabinet a sa
    // source : une « difficile » posée par le Pari ne se joue pas comme une « difficile » d'une série.
    if (r.niveau) noterUnNiveau(a, cleDuNiveau(mode === 'cabinet' ? 'cabinet' : 'campagne', r.niveau), r.nues, r.nuesJustes)
  }
  const attendu = Object.fromEntries(Object.entries(deTous).map(([niveau, n]) => [niveau, n.justes / n.qcm]))
  for (const h of l.heures) noterUnJour(de(h.profil), jourDe(h.premiere), h.premiere)
  for (const d of l.duels) de(d.profil).duels += d.n
  for (const c of l.cabinet) de(c.profil).cabinet += c.n
  for (const p of l.presences) {
    if (!dansLAnnee(p.jour)) continue
    const a = de(p.qui)
    const deja = a.jours.get(p.jour)
    if (deja === undefined || deja === null || p.premiere < deja) a.jours.set(p.jour, p.premiere)
  }

  // L'acolyte de chacun : le profil avec qui il a le plus de soirées qui comptent pour l'un et l'autre.
  const ensemble = new Map<string, Map<string, number>>()
  for (const s of soirees.values()) {
    const ids = [...s.rangs.keys()]
    for (const a of ids) {
      let siens = ensemble.get(a)
      if (!siens) ensemble.set(a, (siens = new Map()))
      for (const b of ids) if (b !== a) siens.set(b, (siens.get(b) ?? 0) + 1)
    }
  }

  const joueurs = new Map<string, JoueurDuReleve>()
  const personnalites = new Map<string, number>()
  const totaux: number[] = []
  const reflexes: number[] = []
  const savoirs: number[] = []
  for (const [qui, a] of par) {
    const questions = Object.values(a.parMode).reduce((x, y) => x + y, 0)
    if (questions === 0 && a.jours.size === 0) continue
    const traits = traitsDe(a, Math.max(0, ...(ensemble.get(qui)?.values() ?? [])))
    const personnalite = personnaliteDe(traits)
    const savoir = scoreDeSavoir(a.parNiveau, attendu)
    joueurs.set(qui, {
      traits,
      personnalite,
      questions,
      parMode: a.parMode,
      jours: a.jours,
      soirees: a.soirees,
      parties: a.parties,
      categoriesParMois: a.categories,
      savoir,
    })
    personnalites.set(personnalite.cle, (personnalites.get(personnalite.cle) ?? 0) + 1)
    totaux.push(questions)
    if (traits.reflexes >= REFLEXES_POUR_COMPARER && traits.reflexeMoyenMs !== null) reflexes.push(traits.reflexeMoyenMs)
    if (savoir !== null) savoirs.push(savoir)
  }
  totaux.sort((x, y) => x - y)
  reflexes.sort((x, y) => x - y)
  savoirs.sort((x, y) => x - y)

  // Les records : au-dessus de zéro seulement — à zéro, on n'est sur aucune marche.
  const auDessusDeZero = (lignes: readonly { profil: string; n: number }[]) => new Map(lignes.filter(x => x.n > 0).map(x => [x.profil, x.n]))
  const records = {
    riche: auDessusDeZero(l.soldes.map(s => ({ profil: s.profil, n: s.solde }))),
    depensier: auDessusDeZero(l.depenses),
    eclats: auDessusDeZero(l.eclats),
  }
  const suspendus = new Set(l.soldes.filter(s => s.suspendu).map(s => s.profil))
  return {
    annee: l.annee,
    joueurs,
    soirees,
    personnalites,
    sur: joueurs.size,
    totaux,
    reflexes,
    reponsesDeTous: totaux.reduce((x, y) => x + y, 0),
    savoirs,
    records,
    suspendus,
  }
}

function traitsDe(a: Accumule, acolyte: number): TraitsDeLAnnee {
  const soirees = a.soirees.map(s => s.releve)
  const somme = (f: (r: ReleveSoiree) => number) => soirees.reduce((n, r) => n + f(r), 0)
  const estimations = somme(r => r.estimationsComparees)
  const joursDuJour = new Set(a.parties.map(p => p.jour))
  const heures = Array.from({ length: 24 }, () => 0)
  let weekEnd = 0
  for (const [jour, minute] of a.jours) {
    if (minute !== null) heures[Math.floor(minute / 60)]++
    if (jourDeLaSemaine(jour) >= 5) weekEnd++
  }
  const categories: Record<string, { qcm: number; justes: number }> = {}
  for (const [categorie, mois] of a.categories) {
    categories[categorie] = mois.reduce((t, m) => ({ qcm: t.qcm + m.qcm, justes: t.justes + m.justes }), { qcm: 0, justes: 0 })
  }
  return {
    soirees: soirees.length,
    quizGagnes: somme(r => r.quizGagnes),
    seulJuste: somme(r => r.seulJuste),
    estimations,
    coupDOeil: estimations > 0 ? somme(r => r.coupDOeil) / estimations : null,
    qcm: a.qcm,
    qcmJustes: a.justes,
    moities: [{ ...a.moities[0] }, { ...a.moities[1] }],
    reflexes: a.reflexes,
    reflexeMoyenMs: a.reflexes > 0 ? Math.round(a.reflexesMs / a.reflexes) : null,
    joursDuJour: joursDuJour.size,
    serieDuJour: plusLongueSerie(joursDuJour),
    campagne: a.campagne,
    duels: a.duels,
    cabinet: a.cabinet,
    joursActifs: a.jours.size,
    joursDuWeekEnd: weekEnd,
    heures,
    categories,
    acolyte,
  }
}

// ——— Ce que l'année d'un joueur lit de plus ———

/** Ce que la salle a fait d'un QCM d'une de ses soirées, lu dans l'archive même (`ArchiveStore`). */
export interface QuestionDeSoireeLue {
  /** `espace|soirée`. */
  cle: string
  partie: string
  q: number
  /** Sa réponse : 1 juste, 0 fausse — null, il n'a pas répondu. */
  sienne: 0 | 1 | null
  ms: number | null
  /** Les invités qui y ont répondu, et ceux qui ont trouvé — lui compris. */
  repondues: number
  justes: number
}

/** La clé d'une question à relire : une question de soirée, ou une du quiz du jour. */
export const cleDeSoiree = (q: Pick<QuestionDeSoireeLue, 'cle' | 'partie' | 'q'>) => `s|${q.cle}|${q.partie}|${q.q}`
export const cleDuJour = (jour: string, question: number) => `j|${jour}|${question}`

export interface EntreeDeLAnnee {
  aujourdhui: string
  releve: ReleveDeLAnnee
  profil: string
  moi: JoueurDeLAnnee
  /** Le jour où son profil est né : l'ouverture d'une année où il n'a encore rien joué. */
  creeLe: string
  /** Ses réponses du quiz du jour de l'année, sans les questions annulées pour tous. */
  reponsesDuJour: { jour: string; question: number; ms: number | null; juste: boolean }[]
  /** Ses bonnes réponses de campagne, heure par heure — un QCM seulement (ni le Cabinet, ni l'Expédition). */
  justesDeCampagne: { heure: number; n: number }[]
  questionsDeSoiree: QuestionDeSoireeLue[]
  /** Les questions relues, par leur clé (`cleDeSoiree`, `cleDuJour`) : leur intitulé et leur bonne réponse. */
  textes: ReadonlyMap<string, { texte: string; reponse: string | null }>
  /** Ses victoires du quiz du jour (premier du jour, `jour_podiums`). */
  champion: number
  /** Le nom de l'hôte de chaque espace où il a joué ; null, l'espace n'est plus. */
  hotes: ReadonlyMap<string, string | null>
  duels: { releve: ReleveDesDuels; racontes: readonly DuelRaconte[] } | null
  /** Les profils qu'on peut nommer — ni supprimés, ni suspendus —, tels qu'il les lit (invariant 17). */
  joueurs: ReadonlyMap<string, JoueurDeLAnnee>
  /** Ceux qu'on ne nomme pas dans un classement : masqués, ils ne sont pas un rival. */
  masques: ReadonlySet<string>
  collection: {
    avatars: number
    legendaires: readonly string[]
    compagnon: { nom: string | null; espece: string; depuis: string } | null
    achats: readonly { nom: string | null; prix: number }[]
  }
  /**
   * Ses réponses de l'année jugées juste ou fausse, de tous les modes, sous-thème par sous-thème du catalogue (son nom
   * et sa catégorie) : chacun la somme de la campagne, du Cabinet, du quiz du jour, des soirées et du Grand Prix.
   */
  sousThemes: readonly NicheDeLAnnee[]
  /** La base de la campagne jouable aujourd'hui, et ce qu'il en a vu de toujours ; null quand elle ne se lit pas. */
  base: { questions: number; vues: number } | null
  /**
   * Ceux qui ne détiennent aucun record, n'y comptent pas et ne sont le jumeau de personne : les masqués du classement
   * et les suspendus — jamais le lecteur, qui se voit lui-même, comme dans tout classement.
   */
  exclus: ReadonlySet<string>
}

/**
 * Sa niche et son angle mort, parmi ses sous-thèmes les plus joués (`seuilDesNiches` : la moitié la plus jouée, et
 * `NICHE_QUESTIONS_MIN` réponses au moins) : la forte à la plus haute borne basse de Wilson, la faible à la plus basse
 * borne haute (`borneDeWilson`) — 92 % sur trois cents passe devant 100 % sur vingt. À borne égale, le plus joué, puis
 * l'ordre des noms : deux lectures disent la même niche.
 */
export function nichesDe(sousThemes: readonly NicheDeLAnnee[]): { forte: NicheDeLAnnee; faible: NicheDeLAnnee | null } | null {
  const seuil = seuilDesNiches(sousThemes.map(n => n.questions))
  const juges = sousThemes.filter(n => n.questions >= seuil)
  if (juges.length === 0) return null
  const parNom = (a: NicheDeLAnnee, b: NicheDeLAnnee) => b.questions - a.questions || (a.sousTheme < b.sousTheme ? -1 : a.sousTheme > b.sousTheme ? 1 : a.categorie < b.categorie ? -1 : a.categorie > b.categorie ? 1 : 0)
  const basse = (n: NicheDeLAnnee) => borneDeWilson(n.justes, n.questions, 'basse')
  const haute = (n: NicheDeLAnnee) => borneDeWilson(n.justes, n.questions, 'haute')
  const [forte, ...autres] = [...juges].sort((a, b) => basse(b) - basse(a) || parNom(a, b))
  const [faible] = autres.sort((a, b) => haute(a) - haute(b) || parNom(a, b))
  // Un angle mort mieux réussi que la niche n'en est pas un : 100 % sur vingt, à côté de 92 % sur trois cents, se
  // taisait au rang de la forte, et l'écran l'aurait dit « angle mort ».
  return { forte, faible: faible && faible.justes / faible.questions < forte.justes / forte.questions ? faible : null }
}

/** Les joueurs de l'année dont le savoir ressemble le plus au sien (`ressemblanceDeSavoir`), les plus proches d'abord. */
export function jumeauxDe(releve: ReleveDeLAnnee, profil: string, exclus: ReadonlySet<string>): string[] {
  const siennes = releve.joueurs.get(profil)?.traits.categories
  if (!siennes) return []
  const communes = (autres: TraitsDeLAnnee['categories']) =>
    Object.entries(siennes).filter(([c, x]) => x.qcm >= JUMEAU_QCM_PAR_CATEGORIE && (autres[c]?.qcm ?? 0) >= JUMEAU_QCM_PAR_CATEGORIE).length
  const proches: { qui: string; ressemblance: number; communes: number }[] = []
  for (const [qui, j] of releve.joueurs) {
    if (qui === profil || exclus.has(qui)) continue
    const ressemblance = ressemblanceDeSavoir(siennes, j.traits.categories)
    if (ressemblance !== null) proches.push({ qui, ressemblance, communes: communes(j.traits.categories) })
  }
  return proches.sort((a, b) => b.ressemblance - a.ressemblance || b.communes - a.communes || (a.qui < b.qui ? -1 : 1)).map(p => p.qui)
}

export type CleDeRecord = 'riche' | 'depensier' | 'eclats'

/** Les détenteurs possibles d'un record, du plus haut au plus bas — à égalité, le lecteur d'abord : il se voit en tête. */
export function detenteursDe(releve: ReleveDeLAnnee, cle: CleDeRecord, exclus: ReadonlySet<string>, lecteur: string): [string, number][] {
  return [...releve.records[cle]]
    .filter(([qui]) => qui === lecteur || !exclus.has(qui))
    .sort((a, b) => b[1] - a[1] || (a[0] === lecteur ? -1 : b[0] === lecteur ? 1 : a[0] < b[0] ? -1 : 1))
}

/** Le meilleur de ses temps justes : d'une soirée ou du quiz du jour, et sa question, si on la connaît. */
function recordDe(e: Pick<EntreeDeLAnnee, 'reponsesDuJour' | 'questionsDeSoiree'>): { ms: number; cle: string } | null {
  let record: { ms: number; cle: string } | null = null
  for (const q of e.questionsDeSoiree) {
    if (q.sienne === 1 && q.ms !== null && (!record || q.ms < record.ms)) record = { ms: q.ms, cle: cleDeSoiree(q) }
  }
  for (const r of e.reponsesDuJour) {
    if (r.juste && r.ms !== null && (!record || r.ms < record.ms)) record = { ms: r.ms, cle: cleDuJour(r.jour, r.question) }
  }
  return record
}

/** La part de la salle qui a trouvé une question, lui compris. */
const partDeLaSalle = (q: QuestionDeSoireeLue) => q.justes / q.repondues

/**
 * Son coup de génie : sa bonne réponse quand la salle a le moins trouvé — la
 * moitié au plus, dans une salle d'au moins quatre réponses (la salle des hauts
 * faits, `SEUILS.salleHautsFaits`) —, la plus grande salle à part égale. Et le
 * piège : sa réponse fausse quand la salle a le plus trouvé, la moitié au moins.
 */
export function genieDe(questions: readonly QuestionDeSoireeLue[]): { coup: QuestionDeSoireeLue | null; piege: QuestionDeSoireeLue | null } {
  let coup: QuestionDeSoireeLue | null = null
  let piege: QuestionDeSoireeLue | null = null
  for (const q of questions) {
    if (q.repondues < SEUILS.salleHautsFaits || q.sienne === null) continue
    const part = partDeLaSalle(q)
    if (q.sienne === 1 && part <= 0.5 && (!coup || part < partDeLaSalle(coup) || (part === partDeLaSalle(coup) && q.repondues > coup.repondues))) coup = q
    if (q.sienne === 0 && part >= 0.5 && (!piege || part > partDeLaSalle(piege) || (part === partDeLaSalle(piege) && q.repondues > piege.repondues))) piege = q
  }
  return { coup, piege }
}

/** Les questions dont l'année montre l'intitulé : son record, son coup de génie, son piège. */
export function questionsARelire(e: Pick<EntreeDeLAnnee, 'reponsesDuJour' | 'questionsDeSoiree'>): string[] {
  const { coup, piege } = genieDe(e.questionsDeSoiree)
  return [...new Set([recordDe(e)?.cle, coup && cleDeSoiree(coup), piege && cleDeSoiree(piege)].filter((c): c is string => !!c))]
}

/** Ses adversaires des duels de l'année, les plus affrontés d'abord — les plus récents, à nombre égal ; jamais Automate. */
export function rivauxDe(racontes: readonly DuelRaconte[], annee: number): string[] {
  const { debutMs, finMs } = bornesDeLAnnee(annee)
  const parQui = new Map<string, { n: number; dernier: number }>()
  for (const d of racontes) {
    if (d.aVoir || !d.contre || d.finiLe < debutMs || d.finiLe >= finMs) continue
    const f = parQui.get(d.contre) ?? { n: 0, dernier: 0 }
    f.n++
    f.dernier = Math.max(f.dernier, d.finiLe)
    parQui.set(d.contre, f)
  }
  return [...parQui]
    .filter(([, f]) => f.n >= DUELS_POUR_UN_RIVAL)
    .sort((a, b) => b[1].n - a[1].n || b[1].dernier - a[1].dernier)
    .map(([qui]) => qui)
}

/** Les profils avec qui il a joué le plus de soirées de l'année, les plus fidèles d'abord. */
export function acolytesDe(releve: ReleveDeLAnnee, profil: string): string[] {
  const siennes = releve.joueurs.get(profil)?.soirees ?? []
  const parQui = new Map<string, { n: number; dernier: string }>()
  for (const s of siennes) {
    for (const qui of releve.soirees.get(s.cle)?.rangs.keys() ?? []) {
      if (qui === profil) continue
      const f = parQui.get(qui) ?? { n: 0, dernier: '' }
      f.n++
      if (s.soiree > f.dernier) f.dernier = s.soiree
      parQui.set(qui, f)
    }
  }
  return [...parQui]
    .filter(([, f]) => f.n >= SOIREES_POUR_UN_ACOLYTE)
    .sort((a, b) => b[1].n - a[1].n || (a[1].dernier < b[1].dernier ? 1 : a[1].dernier > b[1].dernier ? -1 : 0))
    .map(([qui]) => qui)
}

/** Une part de ceux qui en ont fait moins (ou plus lentement), ou null quand ils sont trop peu pour comparer. */
const partSous = (tries: readonly number[], valeur: number, plusPetitEstMieux: boolean): number | null => {
  if (tries.length < JOUEURS_POUR_COMPARER) return null
  const battus = plusPetitEstMieux ? tries.filter(v => v > valeur).length : tries.filter(v => v < valeur).length
  return battus / tries.length
}

/** Un podium de soirée a toujours une marche de moins que la salle (invariant 19). */
const surLePodium = (r: { rang: number; joueurs: number }) => r.rang >= 1 && r.rang <= 3 && r.rang < r.joueurs

/**
 * L'année d'un joueur, de ce que le relevé et ses lectures à lui ont dit :
 * chaque section est null quand il n'a rien à y dire. Pure.
 */
export function anneeDe(e: EntreeDeLAnnee): AnneeDUnJoueur {
  const r = e.releve
  const annee = r.annee
  const j = r.joueurs.get(e.profil)
  const traits = j?.traits
  const finDeLAnnee = `${annee}-12-31`
  const dernierJour = e.aujourdhui < finDeLAnnee ? e.aujourdhui : finDeLAnnee
  const textes = (cle: string): QuestionDeLAnnee | null => {
    const t = e.textes.get(cle)
    if (!t) return null
    const [sorte, ...reste] = cle.split('|')
    if (sorte === 'j') return { texte: t.texte, reponse: t.reponse, le: reste[0], chez: null }
    const espace = reste[0]
    return { texte: t.texte, reponse: t.reponse, le: reste[1].slice(0, 10), chez: e.hotes.get(espace) ?? null }
  }

  // L'ouverture : son premier jour joué de l'année, et combien.
  const jours = [...(j?.jours.keys() ?? [])].sort()
  const ouverture = { depuis: jours[0] ?? (e.creeLe > `${annee}-01-01` ? e.creeLe : `${annee}-01-01`), joursActifs: jours.length }

  // Le grand chiffre, et la plus grosse borne ronde de bonnes réponses franchie.
  const questions = j?.questions ?? 0
  const parMode = j ? (Object.entries(j.parMode) as [ModeDeLAnnee, number][]).filter(([, n]) => n > 0).map(([mode, n]) => ({ mode, questions: n })) : []
  const justesParJour = new Map<string, number>()
  const ajouter = (jour: string, n: number) => n > 0 && justesParJour.set(jour, (justesParJour.get(jour) ?? 0) + n)
  for (const s of j?.soirees ?? []) ajouter(s.jour, s.releve.justes)
  for (const rep of e.reponsesDuJour) if (rep.juste) ajouter(rep.jour, 1)
  for (const h of e.justesDeCampagne) ajouter(jourDe(h.heure * HEURE_MS), h.n)
  let jalon: { justes: number; le: string } | null = null
  let cumul = 0
  for (const jour of [...justesParJour.keys()].sort()) {
    const avant = cumul
    cumul += justesParJour.get(jour)!
    for (const borne of BORNES_DES_JALONS) if (avant < borne && cumul >= borne) jalon = { justes: borne, le: jour }
  }
  const total = { questions, parMode, plusQue: j ? partSous(r.totaux, questions, false) : null, jalon }

  // Ses soirées.
  const siennes = j?.soirees ?? []
  let soirees: AnneeDUnJoueur['soirees'] = null
  if (siennes.length > 0) {
    const parMois = Array.from({ length: 12 }, () => 0)
    const parHote = new Map<string, number>()
    let plusGrande: { le: string; invites: number; chez: string | null } | null = null
    for (const s of siennes) {
      parMois[moisDuJour(s.jour)]++
      parHote.set(s.espace, (parHote.get(s.espace) ?? 0) + 1)
      const invites = r.soirees.get(s.cle)?.invites ?? s.releve.joueurs
      if (!plusGrande || invites > plusGrande.invites) plusGrande = { le: s.jour, invites, chez: e.hotes.get(s.espace) ?? null }
    }
    const [espaceDuQg, chezLui] = [...parHote].sort((a, b) => b[1] - a[1])[0]
    const nomDuQg = e.hotes.get(espaceDuQg) ?? null
    soirees = {
      nombre: siennes.length,
      quizGagnes: siennes.reduce((n, s) => n + s.releve.quizGagnes, 0),
      podiums: siennes.reduce((n, s) => n + s.releve.podiumsQuiz, 0),
      parMois,
      hotes: parHote.size,
      qg: chezLui >= SOIREES_POUR_UN_QG && nomDuQg ? { nom: nomDuQg, soirees: chezLui } : null,
      plusGrande,
    }
  }

  // Son réflexe : son record et sa question, sa moyenne, ses bonnes réponses seconde par seconde.
  let reflexe: AnneeDUnJoueur['reflexe'] = null
  const record = recordDe(e)
  const meilleurDesSoirees = siennes.reduce<number | null>((m, s) => (s.releve.meilleurTempsMs !== null && (m === null || s.releve.meilleurTempsMs < m) ? s.releve.meilleurTempsMs : m), null)
  if (traits && traits.reflexes > 0 && traits.reflexeMoyenMs !== null) {
    const histogramme = Array.from({ length: SECONDES_DE_L_HISTOGRAMME }, () => 0)
    const compter = (ms: number) => histogramme[Math.min(SECONDES_DE_L_HISTOGRAMME - 1, Math.floor(ms / 1000))]++
    for (const q of e.questionsDeSoiree) if (q.sienne === 1 && q.ms !== null) compter(q.ms)
    for (const rep of e.reponsesDuJour) if (rep.juste && rep.ms !== null) compter(rep.ms)
    // Une archive illisible n'a pas dit ses réponses : son meilleur temps du relevé tient, sans question.
    const temps = [record?.ms, meilleurDesSoirees].filter((x): x is number => typeof x === 'number')
    const ms = temps.length > 0 ? Math.min(...temps) : null
    if (ms !== null) {
      reflexe = {
        record: { ms, question: record && record.ms === ms ? textes(record.cle) : null },
        moyenMs: traits.reflexeMoyenMs,
        plusVifQue: traits.reflexes >= REFLEXES_POUR_COMPARER ? partSous(r.reflexes, traits.reflexeMoyenMs, true) : null,
        histogramme,
      }
    }
  }

  // Sa reine et sa bête noire, sur ses QCM de tous les modes.
  let categories: AnneeDUnJoueur['categories'] = null
  if (j) {
    const jugees = [...j.categoriesParMois]
      .map(([categorie, mois]) => {
        const t = mois.reduce((a, m) => ({ qcm: a.qcm + m.qcm, justes: a.justes + m.justes }), { qcm: 0, justes: 0 })
        return { categorie, mois, ...t, part: t.qcm > 0 ? t.justes / t.qcm : 0 }
      })
      .filter(c => c.qcm >= QCM_POUR_UNE_CATEGORIE)
      // Dans l'ordre des noms à part égale : deux lectures du même relevé disent la même reine.
      .sort((a, b) => b.part - a.part || (a.categorie < b.categorie ? -1 : 1))
    if (jugees.length > 0) {
      const reine = jugees[0]
      const noire = jugees.length > 1 ? jugees[jugees.length - 1] : null
      let progres: number | null = null
      if (noire) {
        const mois = noire.mois.filter(m => m.qcm >= QCM_POUR_UN_MOIS)
        if (mois.length >= 2) progres = mois[mois.length - 1].justes / mois[mois.length - 1].qcm - mois[0].justes / mois[0].qcm
      }
      categories = {
        reine: { categorie: reine.categorie, qcm: reine.qcm, justes: reine.justes },
        beteNoire: noire && { categorie: noire.categorie, qcm: noire.qcm, justes: noire.justes, progres },
      }
    }
  }

  // Son coup de génie et son piège.
  const { coup, piege } = genieDe(e.questionsDeSoiree)
  const questionDuCoup = coup && textes(cleDeSoiree(coup))
  const questionDuPiege = piege && textes(cleDeSoiree(piege))
  const genie: AnneeDUnJoueur['genie'] =
    questionDuCoup || questionDuPiege
      ? {
          coup: questionDuCoup && coup ? { ...questionDuCoup, salle: coup.repondues, justes: coup.justes } : null,
          piege: questionDuPiege && piege ? { ...questionDuPiege, part: partDeLaSalle(piege) } : null,
        }
      : null

  // Son calendrier du quiz du jour.
  let calendrier: AnneeDUnJoueur['calendrier'] = null
  const parties = j?.parties ?? []
  if (parties.length > 0) {
    const joues = [...new Set(parties.map(p => p.jour))].sort()
    const minutes = parties.map(p => minutesDeParis(p.commenceeLe))
    const parHeure = Array.from({ length: 24 }, () => [] as number[])
    for (const m of minutes) parHeure[Math.floor(m / 60)].push(m)
    const [heureDuJour] = parHeure.map((ms, h) => [h, ms.length] as const).sort((a, b) => b[1] - a[1] || a[0] - b[0])
    const lesMinutes = parHeure[heureDuJour[0]].sort((a, b) => a - b)
    const parJour = Array.from({ length: 7 }, () => 0)
    for (const jour of joues) parJour[jourDeLaSemaine(jour)]++
    const fetiche = parJour.map((n, i) => [i, n] as const).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]
    let sur = 0
    for (let jour = joues[0]; jour <= dernierJour; jour = jourApres(jour)) if (jourDeLaSemaine(jour) === fetiche[0]) sur++
    calendrier = {
      jours: joues,
      serie: plusLongueSerie(new Set(joues)),
      heure: lesMinutes[Math.floor((lesMinutes.length - 1) / 2)],
      jourFetiche: { jour: fetiche[0], fois: fetiche[1], sur: Math.max(sur, fetiche[1]) },
      champion: e.champion,
    }
  }

  // Ses duels de l'année, et son rival.
  let duels: AnneeDUnJoueur['duels'] = null
  let rival: AnneeDUnJoueur['rival'] = null
  if (e.duels) {
    const { debutMs, finMs } = bornesDeLAnnee(annee)
    const deLAnnee = e.duels.racontes.filter(d => !d.aVoir && d.finiLe >= debutMs && d.finiLe < finMs && e.duels!.releve.ecarts.has(d.serie))
    if (deLAnnee.length > 0) {
      let coteMax: { cote: number; le: string } | null = null
      for (const d of deLAnnee) {
        const { avant, ecart } = e.duels.releve.ecarts.get(d.serie)!
        if (!coteMax || avant + ecart > coteMax.cote) coteMax = { cote: avant + ecart, le: jourDe(d.finiLe) }
      }
      duels = { nombre: deLAnnee.length, victoires: deLAnnee.filter(d => resultatDuDuel(d.justes, d.sesJustes) === 1).length, coteMax }
      const qui = rivauxDe(deLAnnee, annee).find(id => e.joueurs.has(id) && !e.masques.has(id))
      if (qui) {
        const contre = deLAnnee.filter(d => d.contre === qui)
        rival = {
          adversaire: e.joueurs.get(qui)!,
          duels: contre.length,
          victoires: contre.filter(d => resultatDuDuel(d.justes, d.sesJustes) === 1).length,
          defaites: contre.filter(d => resultatDuDuel(d.justes, d.sesJustes) === 0).length,
        }
      }
    }
  }

  // Son acolyte : le profil le plus fidèle de ses soirées.
  let acolyte: AnneeDUnJoueur['acolyte'] = null
  const ami = acolytesDe(r, e.profil).find(id => e.joueurs.has(id))
  if (ami) {
    let ensemble = 0
    let podiums = 0
    let devant = 0
    for (const s of siennes) {
      const rangs = r.soirees.get(s.cle)?.rangs
      const lui = rangs?.get(e.profil)
      const elle = rangs?.get(ami)
      if (!lui || !elle) continue
      ensemble++
      if (surLePodium(lui) && surLePodium(elle)) podiums++
      // Sans point, il n'a pas de rang : derrière quiconque en a un.
      if (lui.rang >= 1 && (elle.rang === 0 || lui.rang < elle.rang)) devant++
    }
    acolyte = { ami: e.joueurs.get(ami)!, soirees: ensemble, podiumsEnsemble: podiums, devant }
  }

  // Sa collection : ses avatars, ses légendaires — jamais un Divin (invariant 21) —, son compagnon, ses dépenses.
  const c = e.collection
  const depenses = c.achats.reduce((n, a) => n + a.prix, 0)
  const plusBelAchat = c.achats.reduce<{ nom: string; prix: number } | null>((m, a) => (a.nom && a.prix > 0 && (!m || a.prix > m.prix) ? { nom: a.nom, prix: a.prix } : m), null)
  const legendaires = c.legendaires.filter(k => !divin(k))
  const collection: AnneeDUnJoueur['collection'] =
    c.avatars > 0 || legendaires.length > 0 || c.compagnon || depenses > 0 ? { avatars: c.avatars, legendaires, compagnon: c.compagnon, depenses, plusBelAchat } : null

  // Sa personnalité, et combien la partagent.
  const tiree = j?.personnalite ?? personnaliteDe(TRAITS_VIDES)
  const ont = j ? (r.personnalites.get(tiree.cle) ?? 0) : 0
  const personnalite = { ...tiree, ont, sur: r.sur, rarete: rareteDe(ont, r.sur) }

  // ——— Le deuxième lot ———

  // Ses niches : ses sous-thèmes de la base, le mieux et le moins bien réussis.
  const niches = nichesDe(e.sousThemes)

  // La base de la campagne et ce qu'il en a vu ; les réponses de tous dans l'année, et les siennes.
  const base: AnneeDUnJoueur['base'] =
    e.base && e.base.questions > 0 ? { questions: e.base.questions, vues: Math.min(e.base.vues, e.base.questions), reponsesDeTous: r.reponsesDeTous, siennes: questions } : null

  // Son niveau façon Kaamelott : la part des joueurs classés qu'il dépasse au savoir, strictement.
  const savoir = j?.savoir ?? null
  let kaamelott: AnneeDUnJoueur['kaamelott'] = null
  if (savoir !== null && r.savoirs.length >= JOUEURS_POUR_COMPARER) {
    const plusQue = r.savoirs.filter(s => s < savoir).length / r.savoirs.length
    kaamelott = { rang: rangDeKaamelott(plusQue), plusQue }
  }

  // Son jumeau : le savoir le plus proche du sien, parmi ceux qu'on peut nommer.
  let jumeau: AnneeDUnJoueur['jumeau'] = null
  const lui = jumeauxDe(r, e.profil, e.exclus).find(id => e.joueurs.has(id))
  if (lui && j) {
    const siennes = j.traits.categories
    const lessiennes = r.joueurs.get(lui)!.traits.categories
    const communes = Object.entries(siennes)
      .flatMap(([categorie, x]) => {
        const y = lessiennes[categorie]
        return y && x.qcm >= JUMEAU_QCM_PAR_CATEGORIE && y.qcm >= JUMEAU_QCM_PAR_CATEGORIE ? [{ categorie, toi: x.justes / x.qcm, lui: y.justes / y.qcm }] : []
      })
      .sort((a, b) => b.toi - a.toi || (a.categorie < b.categorie ? -1 : 1))
    jumeau = { ami: e.joueurs.get(lui)!, ressemblance: ressemblanceDeSavoir(siennes, lessiennes)!, categories: communes }
  }

  // Les records du serveur, et sa place à lui. Ni un masqué ni un suspendu ne les tient, ni n'y compte.
  const recordDeLAnnee = (cle: CleDeRecord): RecordDeLAnnee | null => {
    const tous = detenteursDe(r, cle, e.exclus, e.profil)
    const tete = tous.find(([qui]) => qui === e.profil || e.joueurs.has(qui))
    if (!tete) return null
    const sienne = r.records[cle].get(e.profil) ?? 0
    return {
      detenteur: tete[0] === e.profil ? e.moi : e.joueurs.get(tete[0])!,
      valeur: tete[1],
      toi: tete[0] === e.profil,
      // Rang = 1 + ceux strictement devant (invariant 15) ; à zéro, il n'est sur aucune marche.
      rang: sienne > 0 ? 1 + tous.filter(([, v]) => v > sienne).length : null,
      sur: tous.length,
    }
  }
  const leurs = { riche: recordDeLAnnee('riche'), depensier: recordDeLAnnee('depensier'), eclats: recordDeLAnnee('eclats') }
  const records: AnneeDUnJoueur['records'] = leurs.riche || leurs.depensier || leurs.eclats ? leurs : null

  return {
    annee,
    joueur: e.moi,
    ouverture,
    total,
    soirees,
    reflexe,
    categories,
    genie,
    calendrier,
    rival,
    duels,
    acolyte,
    collection,
    personnalite,
    niches,
    base,
    kaamelott,
    jumeau,
    records,
  }
}

/** Le jour d'après, au calendrier. */
function jourApres(jour: string): string {
  const [a, m, j] = jour.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, j + 1)).toISOString().slice(0, 10)
}

/** Ce qu'une ligne d'achat s'appelle quand l'année dit « ton plus bel achat » : le nom du catalogue, sinon rien. */
export function nomDUnAchat(sorte: string, cle: string): string | null {
  switch (sorte) {
    case 'theme':
      return theme(cle)?.nom ?? null
    case 'compagnon':
      return compagnonDuCatalogue(cle)?.nom ?? null
    case 'fond':
      return fond(cle)?.nom ?? null
    case 'motif':
      return MOTIFS.find(m => m.key === cle)?.nom ?? null
    case 'vies':
      return 'Des vies des sentiers'
    case 'sablier':
      return 'Un sablier'
    case 'eclat':
      return 'Un Éclat'
    case 'assaut':
      return 'Un assaut de l’Invasion'
    default:
      return null
  }
}

// ——— Le magasin ———

/** Une ligne d'un `json_group_array` : le client de Turso décode chaque ligne une à une, un seul texte se décode d'un coup. */
const lignesDe = <T>(res: { rows: readonly Record<string, unknown>[] }): T[] => JSON.parse(String(res.rows[0]?.lignes ?? '[]')) as T[]

export interface DepsDeLAnnee {
  maintenant: () => number
  profils: Pick<ProfileStore, 'byIds' | 'avatarPorte' | 'apparenceDe' | 'legendairesOf' | 'niveauOf' | 'compagnonsOf'>
  /** Les fiches des soirées rangées entre deux instants (`ArchiveStore.soireesDepuis`). */
  fiches: (depuis: number, jusqua: number) => Promise<{ spaceId: string; id: string; quand: number; joueurs: number }[]>
  /** Le nom de l'hôte d'un espace (`espaceDe`, « Mes soirées ») ; null, l'espace n'est plus. */
  hote: (spaceId: string) => string | null
  /** Ses duels joués, chacun contre qui (`CampagneStore.duelsRacontesDe`). */
  duels: (profileId: string) => Promise<{ releve: ReleveDesDuels; racontes: DuelRaconte[] }>
  /** Ses paliers des sentiers : ses portraits comptent parmi ses avatars. */
  paliers: (profileId: string) => Promise<Paliers>
  /** Masqué des classements (`JourStore.estMasque`) : il n'est le rival de personne. */
  masque: (profileId: string) => boolean
  /**
   * Le solde de confettis de chaque profil aujourd'hui, et s'il est suspendu : la règle même de l'économie du QG
   * (`partsDesSoldes`, le quiz du jour et la campagne, `soldeDesParts`) — le record du plus riche.
   */
  soldes: () => Promise<ReadonlyMap<string, { solde: number; suspendu: boolean }>>
  /**
   * La base de la campagne jouable aujourd'hui, en mémoire : combien de questions, et ce que chacune dit de son
   * sous-thème — ses niches, quand la série d'avant ne le gardait pas.
   */
  base: () => Promise<{ questions: number; laQuestion: (id: string) => { categorie: string; sousTheme: string } | null }>
}

/**
 * L'année des joueurs : le relevé de tous et l'année de chacun, lus à la
 * demande et gardés en mémoire. Rien ne s'écrit.
 */
export class AnneeStore {
  private client: Client
  private releves = new Map<number, { lu: number; releve: ReleveDeLAnnee }>()
  /** Une seule lecture du relevé en vol à la fois : la salle entière qui ouvre sa page en même temps l'attend. */
  private enVol = new Map<number, Promise<ReleveDeLAnnee>>()
  private annees = new Map<string, { lu: number; releveLu: number; annee: AnneeDUnJoueur }>()
  private oublis = new Set<ReturnType<typeof setTimeout>>()

  constructor(
    url: string,
    authToken: string | undefined,
    private deps: DepsDeLAnnee,
  ) {
    this.client = clientDistant(url, authToken)
  }

  /** L'année que la page montre aujourd'hui (`anneeMontree`), à l'horloge du serveur. */
  anneeDuJour(): number {
    return anneeMontree(jourDe(this.deps.maintenant()))
  }

  /** Le relevé de tous : gardé six heures au plus, relu à la demande, une lecture à la fois. */
  async releve(annee: number): Promise<{ lu: number; releve: ReleveDeLAnnee }> {
    const garde = this.releves.get(annee)
    if (garde && this.deps.maintenant() - garde.lu < RELEVE_DE_L_ANNEE_GARDE_MS) return garde
    let lecture = this.enVol.get(annee)
    if (!lecture) {
      lecture = this.relever(annee).finally(() => this.enVol.delete(annee))
      this.enVol.set(annee, lecture)
    }
    await lecture
    return this.releves.get(annee)!
  }

  private async relever(annee: number): Promise<ReleveDeLAnnee> {
    const tache = suivre('fond · relevé de l’année')
    try {
      const lignes = await this.lireTous(annee)
      // Le calcul d'un seul tenant passe son tour : une étape de fond par tour de boucle (`core/tourniquet.ts`).
      tache.suspendre()
      await rendreLaMain()
      tache.reprendre()
      const releve = sousLeNom('fond · relevé de l’année', () => releveDeLAnnee(lignes))
      const lu = this.deps.maintenant()
      this.releves.set(annee, { lu, releve })
      // Oublié de lui-même passé son délai : le relevé d'une année entière ne reste pas dans les 512 Mo de l'hébergeur
      // jusqu'à la visite suivante. Une minuterie sans prise sur le processus.
      const oubli = setTimeout(() => {
        this.oublis.delete(oubli)
        if (this.releves.get(annee)?.lu === lu) this.releves.delete(annee)
      }, RELEVE_DE_L_ANNEE_GARDE_MS)
      oubli.unref?.()
      this.oublis.add(oubli)
      return releve
    } finally {
      tache.finir()
    }
  }

  /** Ce que le relevé lit de tous, d'un lot de lectures groupées — chacune en un seul texte JSON —, et les fiches de front. */
  private async lireTous(annee: number): Promise<LignesDeTous> {
    const b = bornesDeLAnnee(annee)
    // Le mois de Paris d'un instant, aux minuits des premiers du mois : exact, changements d'heure compris.
    const mois = (colonne: string) => `CASE ${b.mois.map((_, i) => `WHEN ${colonne} < ? THEN ${i}`).join(' ')} ELSE 11 END`
    // Les séries de l'année par leur date (`idx_campagne_series_commencee`), une veille de plus pour une série commencée le
    // 31 décembre ; leurs réponses par leur clé. Lues sans elles, toutes les réponses de la campagne passaient.
    const seriesDeLAnnee = 's.commencee_le >= ? AND s.commencee_le < ? AND r.repondue_le >= ? AND r.repondue_le < ?'
    const bornesDesSeries = [b.debutMs - 24 * HEURE_MS, b.finMs, b.debutMs, b.finMs]
    const horsDuCarnet = "json_extract(s.questions, '$[' || r.position || '].carnet') IS NULL"
    const [lots, fiches, soldes] = await Promise.all([
      this.client.batch(
        [
          // Ses soirées : le nom d'une soirée commence par sa date — il écarte aussi les lignes à part (`#jour`…).
          {
            sql: `SELECT json_group_array(json_array(profile_id, space_id, soiree_id, created_at, detail)) AS lignes
                  FROM profile_xp WHERE soiree_id >= ? AND soiree_id < ?`,
            args: [b.debut, b.fin],
          },
          { sql: 'SELECT json_group_array(json_array(profile_id, jour, commencee_le)) AS lignes FROM jour_parties WHERE jour >= ? AND jour < ?', args: [b.debut, b.fin] },
          // Le quiz du jour par catégorie, par mois et par difficulté estimée, sans les questions annulées pour tous — la
          // catégorie lue dans la sous-requête, que `LIMIT -1` garde à part (`JourStore.savoirDe`). La difficulté, celle que
          // la réserve garde à la question (le niveau façon Kaamelott) : lue une fois par question tirée de l'année, pas
          // une fois par réponse — la jointure se fait sur ce petit ensemble.
          {
            sql: `SELECT json_group_array(json_array(profile_id, categorie, mois, difficulte, repondues, justes, chrono, ms)) AS lignes FROM (
                    SELECT profile_id, categorie, mois, difficulte, COUNT(choix) AS repondues, COALESCE(SUM(juste), 0) AS justes,
                           SUM(CASE WHEN juste = 1 AND ms IS NOT NULL THEN 1 ELSE 0 END) AS chrono,
                           SUM(CASE WHEN juste = 1 AND ms IS NOT NULL THEN ms ELSE 0 END) AS ms
                    FROM (SELECT r.profile_id AS profile_id, json_extract(t.questions, '$[' || r.question || '].categorie') AS categorie,
                                 CAST(substr(r.jour, 6, 2) AS INTEGER) - 1 AS mois, r.choix AS choix, r.juste AS juste, r.ms AS ms, d.difficulte AS difficulte
                          FROM jour_reponses r JOIN jour_tirages t ON t.jour = r.jour
                          LEFT JOIN (SELECT tq.jour AS jour, CAST(q.key AS INTEGER) AS question,
                                            CASE WHEN json_valid(res.metadonnees) THEN
                                              CASE WHEN NOT COALESCE(json_extract(res.metadonnees, '$.horsBase'), 0) THEN json_extract(res.metadonnees, '$.difficulte') END
                                            END AS difficulte
                                     FROM jour_tirages tq, json_each(tq.questions) q JOIN jour_reserve res ON res.id = json_extract(q.value, '$.reserveId')
                                     WHERE tq.jour >= ? AND tq.jour < ?
                                     LIMIT -1) d ON d.jour = r.jour AND d.question = r.question
                          WHERE r.jour >= ? AND r.jour < ?
                            AND NOT EXISTS (SELECT 1 FROM json_each(t.annulees) a WHERE a.value = r.question)
                          LIMIT -1)
                    GROUP BY profile_id, categorie, mois, difficulte)`,
            args: [b.debut, b.fin, b.debut, b.fin],
          },
          // La campagne, par mode, catégorie, marche et mois — la marche, dans le même regroupement : le niveau façon
          // Kaamelott ne coûte pas une lecture de plus, seulement des groupes de plus. Ce qui mesure le savoir (`nue`) :
          // un QCM nu de la campagne — ni révision, ni aidé, ni d'une forme —, ou du Cabinet une pièce jugée juste ou
          // fausse sur une question de la base, le Pari et le Mot mystère, sans pouvoir — jamais le Filet, qui se juge à
          // l'écart, ni ce qui n'est pas de la base.
          {
            sql: `SELECT json_group_array(json_array(profile_id, mode, categorie, niveau, mois, repondues, justes, nues, nues_justes)) AS lignes FROM (
                    SELECT profile_id, mode, categorie, niveau, mois, SUM(repondue) AS repondues, SUM(juste) AS justes, SUM(nue) AS nues, SUM(nue * juste) AS nues_justes
                    FROM (SELECT s.profile_id AS profile_id, s.mode AS mode,
                                 CASE WHEN ${horsDuCarnet} THEN json_extract(s.questions, '$[' || r.position || '].categorie') END AS categorie,
                                 json_extract(s.questions, '$[' || r.position || '].niveau') AS niveau,
                                 ${mois('r.repondue_le')} AS mois,
                                 CASE WHEN r.choix IS NOT NULL THEN 1 ELSE 0 END AS repondue, r.juste AS juste,
                                 CASE WHEN r.choix IS NOT NULL AND r.joker IS NULL AND ${horsDuCarnet}
                                       AND ((s.mode NOT IN ('revision', 'cabinet', 'expedition') AND r.forme IS NULL)
                                         OR (s.mode = 'cabinet' AND json_extract(s.questions, '$[' || r.position || '].cabinet.jeu') IN ('pari', 'mot')
                                             AND ${sqlDansLaBase('r.reserve_id')}))
                                      THEN 1 ELSE 0 END AS nue
                          FROM campagne_series s JOIN campagne_reponses r ON r.serie_id = s.id
                          WHERE ${seriesDeLAnnee}
                          LIMIT -1)
                    GROUP BY profile_id, mode, categorie, niveau, mois)`,
            args: [...b.mois, ...bornesDesSeries],
          },
          {
            sql: `SELECT json_group_array(json_array(profile_id, premiere)) AS lignes FROM (
                    SELECT s.profile_id AS profile_id, MIN(r.repondue_le) AS premiere
                    FROM campagne_series s JOIN campagne_reponses r ON r.serie_id = s.id
                    WHERE ${seriesDeLAnnee}
                    GROUP BY s.profile_id, r.repondue_le / ${HEURE_MS})`,
            args: bornesDesSeries,
          },
          {
            sql: `SELECT json_group_array(json_array(profile_id, n)) AS lignes FROM (
                    SELECT profile_id, COUNT(*) AS n FROM campagne_series
                    WHERE commencee_le >= ? AND commencee_le < ? AND finie_le IS NOT NULL AND mode IN ('duel', 'rencontre')
                    GROUP BY profile_id)`,
            args: [b.debutMs, b.finMs],
          },
          {
            sql: `SELECT json_group_array(json_array(profile_id, n)) AS lignes FROM (
                    SELECT profile_id, COUNT(*) AS n FROM cabinet_traversees WHERE finie_le >= ? AND finie_le < ? GROUP BY profile_id)`,
            args: [b.debutMs, b.finMs],
          },
          {
            sql: 'SELECT json_group_array(json_array(jour, profile_id, premiere)) AS lignes FROM qg_presences WHERE jour >= ? AND jour < ?',
            args: [b.debut, b.fin],
          },
          // Le plus dépensier : les tables que le solde retranche, achats de l'année, par l'index de leur date.
          {
            sql: `SELECT json_group_array(json_array(profile_id, n)) AS lignes FROM (
                    SELECT profile_id, SUM(prix) AS n FROM (
                      ${TABLES_DES_ACHATS.map(t => `SELECT profile_id, prix FROM ${t} WHERE created_at >= ? AND created_at < ?`).join(' UNION ALL ')})
                    GROUP BY profile_id)`,
            args: TABLES_DES_ACHATS.flatMap(() => [b.debutMs, b.finMs]),
          },
          // Le plus d'Éclats tombés dans l'année, par l'index de leur date : ni offerts au QG, ni achetés. Un Éclat en réserve
          // (`reserve:`) ou taillé en matière (`matiere:`) est tombé aussi — dépensé, sa ligne change de clé, jamais de nombre.
          {
            sql: `SELECT json_group_array(json_array(profile_id, n)) AS lignes FROM (
                    SELECT profile_id, COUNT(*) AS n FROM profile_eclats
                    WHERE created_at >= ? AND created_at < ? AND soiree_id NOT LIKE '#don:%' AND soiree_id NOT LIKE '#achat:%'
                    GROUP BY profile_id)`,
            args: [b.debutMs, b.finMs],
          },
        ],
        'read',
      ),
      this.deps.fiches(b.debutMs, b.finMs),
      this.deps.soldes(),
    ])
    const [soirees, parties, duJour, campagne, heures, duels, cabinet, presences, depenses, eclats] = lots
    return {
      annee,
      soirees: lignesDe<[string, string, string, number, string]>(soirees).map(([profil, espace, soiree, creeLe, detail]) => ({ profil, espace, soiree, creeLe: Number(creeLe), detail: String(detail) })),
      fiches: fiches.map(f => ({ espace: f.spaceId, soiree: f.id, quand: f.quand, joueurs: f.joueurs })),
      parties: lignesDe<[string, string, number]>(parties).map(([profil, jour, commenceeLe]) => ({ profil, jour, commenceeLe: Number(commenceeLe) })),
      duJour: lignesDe<[string, string | null, number, number | null, number, number, number, number]>(duJour).map(([profil, categorie, mois, difficulte, repondues, justes, chrono, ms]) => ({
        profil,
        categorie,
        mois: Number(mois),
        difficulte: Number.isInteger(difficulte) ? Number(difficulte) : null,
        repondues: Number(repondues),
        justes: Number(justes),
        chrono: Number(chrono),
        ms: Number(ms),
      })),
      campagne: lignesDe<[string, string, string | null, string | null, number, number, number, number, number]>(campagne).map(([profil, mode, categorie, niveau, m, repondues, justes, nues, nuesJustes]) => ({
        profil,
        mode: String(mode),
        categorie,
        niveau: typeof niveau === 'string' ? niveau : null,
        mois: Number(m),
        repondues: Number(repondues),
        justes: Number(justes),
        nues: Number(nues),
        nuesJustes: Number(nuesJustes),
      })),
      heures: lignesDe<[string, number]>(heures).map(([profil, premiere]) => ({ profil, premiere: Number(premiere) })),
      duels: lignesDe<[string, number]>(duels).map(([profil, n]) => ({ profil, n: Number(n) })),
      cabinet: lignesDe<[string, number]>(cabinet).map(([profil, n]) => ({ profil, n: Number(n) })),
      presences: lignesDe<[string, string, number]>(presences).map(([jour, qui, premiere]) => ({ jour, qui, premiere: Number(premiere) })),
      depenses: lignesDe<[string, number]>(depenses).map(([profil, n]) => ({ profil, n: Number(n) })),
      eclats: lignesDe<[string, number]>(eclats).map(([profil, n]) => ({ profil, n: Number(n) })),
      soldes: [...soldes].map(([profil, s]) => ({ profil, solde: s.solde, suspendu: s.suspendu })),
    }
  }

  /**
   * L'année d'un joueur : le relevé de tous, puis ses lectures à lui — d'un
   * lot, ses duels et ses paliers de front —, puis les questions à montrer et
   * les profils à nommer. Gardée quelques minutes, et tant que le relevé n'a
   * pas changé.
   */
  async anneeDe(p: ProfileRec): Promise<AnneeDUnJoueur> {
    const annee = this.anneeDuJour()
    const { lu: releveLu, releve } = await this.releve(annee)
    const maintenant = this.deps.maintenant()
    const gardee = this.annees.get(p.id)
    if (gardee && gardee.releveLu === releveLu && gardee.annee.annee === annee && maintenant - gardee.lu < ANNEE_D_UN_JOUEUR_GARDEE_MS) return gardee.annee

    const b = bornesDeLAnnee(annee)
    const siennes = releve.joueurs.get(p.id)?.soirees ?? []
    const [lots, duels, paliers, laBase] = await Promise.all([
      this.client.batch(
        [
          {
            sql: `SELECT json_group_array(json_array(r.jour, r.question, r.ms, r.juste)) AS lignes
                  FROM jour_reponses r JOIN jour_tirages t ON t.jour = r.jour
                  WHERE r.profile_id = ? AND r.jour >= ? AND r.jour < ?
                    AND NOT EXISTS (SELECT 1 FROM json_each(t.annulees) a WHERE a.value = r.question)`,
            args: [p.id, b.debut, b.fin],
          },
          {
            sql: `SELECT json_group_array(json_array(h, n)) AS lignes FROM (
                    SELECT r.repondue_le / ${HEURE_MS} AS h, COUNT(*) AS n
                    FROM campagne_series s JOIN campagne_reponses r ON r.serie_id = s.id
                    WHERE s.profile_id = ? AND s.commencee_le >= ? AND s.commencee_le < ? AND r.repondue_le >= ? AND r.repondue_le < ?
                      AND r.juste = 1 AND s.mode NOT IN ('cabinet', 'expedition')
                    GROUP BY h)`,
            args: [p.id, b.debutMs - 24 * HEURE_MS, b.finMs, b.debutMs, b.finMs],
          },
          { sql: 'SELECT COUNT(*) AS n FROM jour_podiums WHERE profile_id = ? AND rang = 1 AND jour >= ? AND jour < ?', args: [p.id, b.debut, b.fin] },
          { sql: 'SELECT compagnon, nom, created_at FROM profile_compagnons WHERE profile_id = ?', args: [p.id] },
          // Ce qu'il a dépensé dans l'année, achat par achat : les tables que le solde retranche.
          {
            sql: `SELECT json_group_array(json_array(sorte, cle, prix)) AS lignes FROM (
                    SELECT 'theme' AS sorte, theme AS cle, prix FROM profile_achats WHERE profile_id = ? AND created_at >= ? AND created_at < ?
                    UNION ALL SELECT 'compagnon', compagnon, prix FROM profile_compagnons WHERE profile_id = ? AND created_at >= ? AND created_at < ?
                    UNION ALL SELECT 'fond', fond, prix FROM profile_fonds WHERE profile_id = ? AND created_at >= ? AND created_at < ?
                    UNION ALL SELECT 'motif', motif, prix FROM profile_motifs WHERE profile_id = ? AND created_at >= ? AND created_at < ?
                    UNION ALL SELECT 'vies', '', prix FROM profile_vies WHERE profile_id = ? AND created_at >= ? AND created_at < ?
                    UNION ALL SELECT 'sablier', '', prix FROM profile_sabliers WHERE profile_id = ? AND created_at >= ? AND created_at < ?
                    UNION ALL SELECT 'eclat', '', prix FROM profile_eclats_achetes WHERE profile_id = ? AND created_at >= ? AND created_at < ?
                    UNION ALL SELECT 'assaut', '', prix FROM profile_assauts WHERE profile_id = ? AND created_at >= ? AND created_at < ?)`,
            args: Array.from({ length: 8 }, () => [p.id, b.debutMs, b.finMs]).flat(),
          },
          // Ses niches, de tous les modes, fondues ensuite sous la clé du catalogue (`sousThemesDesLignes`). D'abord la
          // campagne et le Cabinet : ses réponses de l'année aux questions de la base, par sous-thème — celui que la pièce
          // a gardé, sinon la question elle-même, que la base dira (une série d'avant ne gardait pas le sous-thème). Du
          // Cabinet, les pièces jugées juste ou fausse sur une question de la base — le Pari et le Mot mystère, lus au jeu
          // que la pièce garde —, jamais le Filet, qui se juge à l'écart ; ni l'Expédition et ses formes.
          {
            sql: `SELECT json_group_array(json_array(question, sous_theme, categorie, n, justes)) AS lignes FROM (
                    SELECT CASE WHEN sous_theme IS NULL THEN question END AS question, sous_theme, categorie, COUNT(*) AS n, SUM(juste) AS justes
                    FROM (SELECT r.reserve_id AS question, r.juste AS juste, s.mode AS mode,
                                 CASE WHEN json_valid(s.questions) THEN json_extract(s.questions, '$[' || r.position || '].sousTheme') END AS sous_theme,
                                 CASE WHEN json_valid(s.questions) THEN json_extract(s.questions, '$[' || r.position || '].categorie') END AS categorie,
                                 CASE WHEN json_valid(s.questions) THEN json_extract(s.questions, '$[' || r.position || '].cabinet.jeu') END AS jeu
                          FROM campagne_series s JOIN campagne_reponses r ON r.serie_id = s.id
                          WHERE s.profile_id = ? AND s.commencee_le >= ? AND s.commencee_le < ? AND r.repondue_le >= ? AND r.repondue_le < ?
                            AND r.choix IS NOT NULL AND s.mode <> 'expedition' AND ${sqlDansLaBase('r.reserve_id')}
                          LIMIT -1)
                    WHERE mode <> 'cabinet' OR jeu IN ('pari', 'mot')
                    GROUP BY 1, sous_theme, categorie)`,
            args: [p.id, b.debutMs - 24 * HEURE_MS, b.finMs, b.debutMs, b.finMs],
          },
          // Le quiz du jour : ses QCM de l'année, sans les annulées pour tous, sous le sous-thème que la réserve garde à
          // la question — s'il est de sa catégorie, comme « Reclasser » le relit (`JourStore.reclasser`).
          {
            sql: `SELECT json_group_array(json_array(categorie, sous_theme, n, justes)) AS lignes FROM (
                    SELECT categorie, sous_theme, COUNT(*) AS n, SUM(juste) AS justes
                    FROM (SELECT q.categorie AS categorie, x.juste AS juste,
                                 CASE WHEN json_valid(q.metadonnees) THEN
                                   CASE WHEN json_extract(q.metadonnees, '$.categorie') = q.categorie AND NOT COALESCE(json_extract(q.metadonnees, '$.horsBase'), 0)
                                        THEN json_extract(q.metadonnees, '$.sousTheme') END
                                 END AS sous_theme
                          FROM (SELECT json_extract(t.questions, '$[' || r.question || '].reserveId') AS reserve, r.juste AS juste
                                FROM jour_reponses r JOIN jour_tirages t ON t.jour = r.jour
                                WHERE r.profile_id = ? AND r.jour >= ? AND r.jour < ? AND r.choix IS NOT NULL
                                  AND NOT EXISTS (SELECT 1 FROM json_each(t.annulees) a WHERE a.value = r.question)
                                LIMIT -1) x
                          JOIN jour_reserve q ON q.id = x.reserve
                          LIMIT -1)
                    WHERE sous_theme IS NOT NULL
                    GROUP BY categorie, sous_theme)`,
            args: [p.id, b.debut, b.fin],
          },
          // Le Grand Prix : ses sauts de toujours, hors des essais du QG, sur les questions de la campagne que le vivier
          // garde (`reserveId`) — la base dira leur sous-thème ; ceux de l'année à part, pour ses niches.
          {
            sql: `SELECT json_group_array(json_array(question, de_l_annee, n, justes)) AS lignes FROM (
                    SELECT CASE WHEN json_valid(q.question) THEN json_extract(q.question, '$.reserveId') END AS question,
                           CASE WHEN r.repondue_le >= ? AND r.repondue_le < ? THEN 1 ELSE 0 END AS de_l_annee, COUNT(*) AS n, SUM(r.juste) AS justes
                    FROM grand_prix_courses c
                    JOIN grand_prix_reponses r ON r.course_id = c.id
                    JOIN grand_prix_questions q ON q.grand_prix_id = c.grand_prix_id AND q.rang = r.rang
                    WHERE c.profile_id = ? AND c.essai = 0 AND r.choix IS NOT NULL AND q.source = 'campagne'
                    GROUP BY 1, 2)`,
            args: [b.debutMs, b.finMs, p.id],
          },
          // Les questions qu'il a répondues en campagne et au Cabinet, de toujours : une pièce composée du Cabinet — le
          // Quiz, l'Éclair, une frise de sujet — se déplie ensuite en ses questions (`deplier`), comme toute la campagne
          // lit ses vues ; la base que la page compare se lit en mémoire, et dit ce qui n'en est pas.
          {
            sql: `SELECT json_group_array(DISTINCT r.reserve_id) AS lignes
                  FROM campagne_series s JOIN campagne_reponses r ON r.serie_id = s.id
                  WHERE s.profile_id = ? AND r.choix IS NOT NULL`,
            args: [p.id],
          },
          // Les questions de la base de ses soirées de toujours (le quiz tout prêt), qu'il a répondues.
          lectureDeLaBaseEnSoiree(p.id),
          // Ses QCM de soirée, lus dans les archives mêmes, sans les faire voyager : sa réponse, son temps, et ce que la
          // salle en a fait — son record, son coup de génie, son piège (`ArchiveStore.joueurDuProfil` lit de même).
          ...(siennes.length > 0 ? [lectureDesQuestionsDeSoiree(p.id, siennes)] : []),
        ],
        'read',
      ),
      this.deps.duels(p.id).catch(e => {
        console.error('[année] duels illisibles :', e)
        return null
      }),
      this.deps.paliers(p.id).catch(e => {
        console.error('[année] paliers illisibles :', e)
        return {} as Paliers
      }),
      // Une base qui ne se lit pas ôte l'écran de la base, pas l'année ; ses niches gardent ce que les séries disent.
      this.deps.base().catch(e => {
        console.error('[année] base de la campagne illisible :', e)
        return null
      }),
    ])
    const [reponses, justes, podiums, compagnons, achats, sousThemesLus, duJourLus, grandPrixLus, vuesLues, baseEnSoiree, questions] = lots
    const reponsesDuJour = lignesDe<[string, number, number | null, number]>(reponses).map(([jour, question, ms, juste]) => ({
      jour,
      question: Number(question),
      ms: ms === null ? null : Number(ms),
      juste: Number(juste) === 1,
    }))
    const questionsDeSoiree = questions ? questionsDeSoireeLues(questions) : []
    const partiel = { reponsesDuJour, questionsDeSoiree }
    const grandPrixLu = lignesDe<LigneDuGrandPrix>(grandPrixLus).map(([question, deLAnnee, n, justes]): LigneDuGrandPrix => [question, Number(deLAnnee), Number(n), Number(justes)])
    const baseEnSoireeLue = lignesDe<LigneDeLaBaseEnSoiree>(baseEnSoiree).map(([cle, id, qcm, n, justes]): LigneDeLaBaseEnSoiree => [String(cle), String(id), Number(qcm), Number(n), Number(justes)])

    // Ceux qui ne tiennent aucun record et ne sont le jumeau de personne : les masqués du classement — de mémoire — et les
    // suspendus, que le solde de tous a dits. Jamais lui : il se voit lui-même, comme dans tout classement.
    const exclus = new Set<string>()
    for (const qui of new Set([...releve.joueurs.keys(), ...releve.records.riche.keys(), ...releve.records.depensier.keys(), ...releve.records.eclats.keys()])) {
      if (qui !== p.id && (releve.suspendus.has(qui) || this.deps.masque(qui))) exclus.add(qui)
    }

    // Les intitulés à montrer, et les profils à nommer : un second aller-retour, et les fiches d'un coup.
    const aRelire = questionsARelire(partiel)
    const detenteurs = (['riche', 'depensier', 'eclats'] as const).flatMap(cle =>
      detenteursDe(releve, cle, exclus, p.id)
        .slice(0, DETENTEURS_RELUS)
        .map(([qui]) => qui),
    )
    const candidats = [
      ...new Set([
        ...(duels ? rivauxDe(duels.racontes, annee).slice(0, CANDIDATS_RELUS) : []),
        ...acolytesDe(releve, p.id).slice(0, CANDIDATS_RELUS),
        ...jumeauxDe(releve, p.id, exclus).slice(0, DETENTEURS_RELUS),
        ...detenteurs,
      ]),
    ].filter(qui => qui !== p.id)
    const [textes, lus] = await Promise.all([this.lireLesTextes(aRelire), candidats.length > 0 ? this.deps.profils.byIds(candidats) : Promise.resolve([])])
    const profils = lus.filter((x): x is ProfileRec => !!x)
    const marques = nomsAffiches([p, ...profils].map(x => ({ id: x.id, name: x.name, avatar: x.avatar, legendaire: x.legendaire })))
    const montre = (x: ProfileRec): JoueurDeLAnnee => ({
      nom: marques.get(x.id) ?? x.name,
      avatar: this.deps.profils.avatarPorte(x),
      ...apparenceDeLAvatar(this.deps.profils.apparenceDe(x)),
    })

    const niche = compagnonDeLaNiche(p.niche, this.deps.profils.compagnonsOf(p.id))
    const saLigne = compagnons.rows.find(r => String(r.compagnon) === niche)
    const espece = niche ? compagnonDuCatalogue(niche) : undefined
    const legendaires = this.deps.profils.legendairesOf(p.id).filter(k => !divin(k))
    const entree: EntreeDeLAnnee = {
      aujourdhui: jourDe(maintenant),
      releve,
      profil: p.id,
      moi: montre(p),
      creeLe: jourDe(p.createdAt),
      reponsesDuJour,
      justesDeCampagne: lignesDe<[number, number]>(justes).map(([heure, n]) => ({ heure: Number(heure), n: Number(n) })),
      questionsDeSoiree,
      textes,
      champion: Number(podiums.rows[0]?.n ?? 0),
      hotes: new Map(siennes.map(s => [s.espace, this.deps.hote(s.espace)])),
      duels,
      joueurs: new Map(profils.map(x => [x.id, montre(x)])),
      masques: new Set(profils.filter(x => this.deps.masque(x.id)).map(x => x.id)),
      collection: {
        // Ses avatars à lui, jamais un Divin (invariant 21) : `divins` vide, sa collection sans eux.
        avatars: [...avatarsALui({ niveau: this.deps.profils.niveauOf(p), legendaires, divins: [], sentiers: paliers, compagnons: this.deps.profils.compagnonsOf(p.id) })].length,
        legendaires,
        compagnon:
          niche && espece && saLigne
            ? { nom: saLigne.nom == null ? null : String(saLigne.nom), espece: espece.nom, depuis: jourDe(Number(saLigne.created_at)) }
            : null,
        achats: lignesDe<[string, string, number]>(achats).map(([sorte, cle, prix]) => ({ nom: nomDUnAchat(sorte, cle), prix: Number(prix) })),
      },
      sousThemes: sousThemesDesLignes(
        [
          ...lignesDe<LigneDeNiche>(sousThemesLus),
          ...lignesDe<[string, string, number, number]>(duJourLus).map(([categorie, sousTheme, n, justes]): LigneDeNiche => [null, sousTheme, categorie, n, justes]),
          ...grandPrixLu.flatMap(([question, deLAnnee, n, justes]): LigneDeNiche[] => (deLAnnee === 1 ? [[question, null, null, n, justes]] : [])),
          ...lignesDeSoireeALaBase(baseEnSoireeLue, new Set(siennes.map(s => s.cle))),
        ],
        laBase,
      ),
      base: laBase
        ? { questions: laBase.questions, vues: vuesDeLaBase({ repondues: lignesDe<string>(vuesLues), grandPrix: grandPrixLu, soirees: baseEnSoireeLue }, laBase) }
        : null,
      exclus,
    }
    const resultat = anneeDe(entree)
    this.garder(p.id, { lu: maintenant, releveLu, annee: resultat })
    return resultat
  }

  /** Les intitulés et les bonnes réponses de quelques questions, d'un aller-retour : rien sans question à montrer. */
  private async lireLesTextes(cles: readonly string[]): Promise<Map<string, { texte: string; reponse: string | null }>> {
    const textes = new Map<string, { texte: string; reponse: string | null }>()
    if (cles.length === 0) return textes
    const lectures = cles.map(cle => {
      const [sorte, ...reste] = cle.split('|')
      // Une question du jour : son tirage figé, sa bonne réponse à son rang (`QuestionTiree`).
      // Le rang s'écrit en entier (`CAST`) : un nombre lié part en flottant, et « $[0.0] » n'est pas un chemin.
      if (sorte === 'j') return { sql: "SELECT json_extract(questions, '$[' || CAST(? AS INTEGER) || ']') AS question FROM jour_tirages WHERE jour = ?", args: [Number(reste[1]), reste[0]] }
      // Une question de soirée : la copie du quiz que la partie a jouée, cherchée par sa clé — jamais un chemin JSON écrit
      // à la main avec l'identifiant de la partie dedans.
      const [espace, soiree, partie, q] = reste
      return {
        sql: `SELECT json_extract(pk.value, '$.questions[' || CAST(? AS INTEGER) || ']') AS question
              FROM soirees s, json_each(CASE WHEN json_valid(s.data) THEN s.data ELSE '{}' END, '$.packs') pk
              WHERE s.space_id = ? AND s.id = ? AND pk.key = ?`,
        args: [Number(q), espace, soiree, partie],
      }
    })
    try {
      const lus = await this.client.batch(lectures, 'read')
      lus.forEach((res, i) => {
        const brut = res.rows[0]?.question
        if (typeof brut !== 'string') return
        const t = texteDeLaQuestion(JSON.parse(brut))
        if (t) textes.set(cles[i], t)
      })
    } catch (e) {
      // Une archive illisible ôte ses intitulés, pas l'année.
      console.error('[année] questions illisibles :', e)
    }
    return textes
  }

  private garder(id: string, gardee: { lu: number; releveLu: number; annee: AnneeDUnJoueur }) {
    if (this.annees.size >= ANNEES_GARDEES_MAX) {
      const avant = this.deps.maintenant() - ANNEE_D_UN_JOUEUR_GARDEE_MS
      for (const [qui, g] of this.annees) if (g.lu < avant) this.annees.delete(qui)
      if (this.annees.size >= ANNEES_GARDEES_MAX) this.annees.delete(this.annees.keys().next().value!)
    }
    this.annees.set(id, gardee)
  }

  /** Un profil supprimé ne laisse rien de lui ici ; le relevé, des comptes, se refait de lui-même. */
  oublierProfil(id: string) {
    this.annees.delete(id)
  }

  close() {
    for (const o of this.oublis) clearTimeout(o)
    this.oublis.clear()
    this.client.close()
  }
}

/**
 * Ses QCM de soirée, dans les archives de ses soirées de l'année, d'une
 * requête : pour chaque question qu'on lui a posée, sa réponse et son temps, et
 * ce que la salle a répondu — un texte JSON, sans rien faire voyager de
 * l'archive. Son invité se trouve par son profil (`players[].profileId`).
 */
function lectureDesQuestionsDeSoiree(profileId: string, siennes: readonly SoireeDuJoueur[]) {
  const vrai = (chemin: string) => `CASE WHEN json_extract(a.value, '${chemin}') THEN 1 ELSE 0 END`
  return {
    sql: `SELECT json_group_array(json_array(cle, partie, q, sienne, ms, repondues, justes)) AS lignes FROM (
            SELECT x.espace || '|' || x.soiree AS cle, json_extract(a.value, '$.sessionId') AS partie, json_extract(a.value, '$.qIndex') AS q,
                   MAX(CASE WHEN json_extract(a.value, '$.playerId') = x.joueur AND json_extract(a.value, '$.answered') THEN ${vrai('$.correct')} END) AS sienne,
                   MAX(CASE WHEN json_extract(a.value, '$.playerId') = x.joueur AND json_extract(a.value, '$.correct') THEN json_extract(a.value, '$.ms') END) AS ms,
                   SUM(${vrai('$.answered')}) AS repondues,
                   SUM(${vrai('$.correct')}) AS justes
            FROM (SELECT s.space_id AS espace, s.id AS soiree, s.data AS data, json_extract(p.value, '$.id') AS joueur
                  FROM soirees s, json_each(CASE WHEN json_valid(s.data) THEN s.data ELSE '{}' END, '$.players') p
                  WHERE (s.space_id, s.id) IN (VALUES ${siennes.map(() => '(?, ?)').join(', ')}) AND json_extract(p.value, '$.profileId') = ?) x,
                 json_each(x.data, '$.answers') a
            WHERE json_extract(a.value, '$.kind') = 'choice'
            GROUP BY cle, partie, q)
          WHERE sienne IS NOT NULL`,
    args: [...siennes.flatMap(s => [s.espace, s.soiree]), profileId],
  }
}

/**
 * Ses réponses aux questions de la base dans ses soirées de toujours — un quiz tout prêt les garde sous leur identifiant
 * préfixé (`idDansLeQuiz`) —, soirée par soirée et question par question, lues dans les archives mêmes sans les faire
 * voyager : chacune de ses réponses données rejoint la question de sa partie, à son rang. Les soirées de toujours, pour
 * ce qu'il a vu de la base ; l'appelant garde celles de l'année qui comptent pour ses niches, et leurs seuls QCM.
 */
function lectureDeLaBaseEnSoiree(profileId: string) {
  return {
    sql: `SELECT json_group_array(json_array(cle, id, qcm, n, justes)) AS lignes FROM (
            SELECT cle, id, qcm, COUNT(*) AS n, SUM(juste) AS justes
            FROM (SELECT x.espace || '|' || x.soiree AS cle,
                         json_extract(pk.value, '$.questions[' || CAST(json_extract(a.value, '$.qIndex') AS INTEGER) || '].id') AS id,
                         CASE WHEN json_extract(a.value, '$.kind') = 'choice' THEN 1 ELSE 0 END AS qcm,
                         CASE WHEN json_extract(a.value, '$.correct') THEN 1 ELSE 0 END AS juste
                  FROM (SELECT s.space_id AS espace, s.id AS soiree, s.data AS data, json_extract(p.value, '$.id') AS joueur
                        FROM profile_xp px JOIN soirees s ON s.space_id = px.space_id AND s.id = px.soiree_id,
                             json_each(CASE WHEN json_valid(s.data) THEN s.data ELSE '{}' END, '$.players') p
                        WHERE px.profile_id = ? AND json_extract(p.value, '$.profileId') = ?) x,
                       json_each(x.data, '$.answers') a, json_each(x.data, '$.packs') pk
                  WHERE json_extract(a.value, '$.playerId') = x.joueur AND json_extract(a.value, '$.answered')
                    AND pk.key = json_extract(a.value, '$.sessionId')
                  LIMIT -1)
            WHERE id LIKE 'base-%'
            GROUP BY cle, id, qcm)`,
    args: [profileId, profileId],
  }
}

/** Une ligne de ses niches : sa question (que la base rangera), ou son sous-thème et sa catégorie déjà dits ; ses réponses et ses justes. */
export type LigneDeNiche = [question: string | null, sousTheme: string | null, categorie: string | null, n: number, justes: number]
/** Ses sauts du Grand Prix sur une question de la campagne : de l'année (1) ou d'avant (0), combien, combien de justes. */
export type LigneDuGrandPrix = [question: string | null, deLAnnee: number, n: number, justes: number]
/** Ses réponses en soirée à une question de la base (`base-…`), soirée par soirée : un QCM (1) ou non, combien, combien de justes. */
export type LigneDeLaBaseEnSoiree = [cle: string, id: string, qcm: number, n: number, justes: number]

/**
 * Ses QCM de soirée posés d'une question de la base, dans ses soirées de l'année qui comptent (`siennes`, la règle de
 * tout le relevé : une soirée jouée seul ne compte pas) — une estimation n'en est jamais une. Une question écrite à la
 * main n'a rien à dire d'un sous-thème.
 */
export function lignesDeSoireeALaBase(lignes: readonly LigneDeLaBaseEnSoiree[], siennes: ReadonlySet<string>): LigneDeNiche[] {
  return lignes.flatMap(([cle, id, qcm, n, justes]): LigneDeNiche[] => {
    const dansLaBase = idDeLaBase(id)
    return dansLaBase && qcm === 1 && siennes.has(cle) ? [[dansLaBase, null, null, n, justes]] : []
  })
}

/**
 * Combien de questions de la base il a vues de toujours, tous modes : ses réponses de campagne et du Cabinet — une
 * pièce composée dépliée en ses questions (`deplier`, la règle de toute la campagne) —, ses sauts du Grand Prix et ses
 * réponses en soirée aux questions du quiz tout prêt, chacune une fois ; la base d'aujourd'hui dit ce qui en est.
 */
export function vuesDeLaBase(
  lu: { repondues: readonly string[]; grandPrix: readonly LigneDuGrandPrix[]; soirees: readonly LigneDeLaBaseEnSoiree[] },
  base: { laQuestion: (id: string) => unknown },
): number {
  const vues = new Set<string>()
  for (const id of lu.repondues) for (const q of deplier(String(id))) vues.add(q)
  for (const [question] of lu.grandPrix) if (question) vues.add(question)
  for (const [, id] of lu.soirees) {
    const dansLaBase = idDeLaBase(id)
    if (dansLaBase) vues.add(dansLaBase)
  }
  let n = 0
  for (const id of vues) if (base.laQuestion(id) !== null) n++
  return n
}

/**
 * Ses réponses par sous-thème, de tous les modes — une ligne sans sous-thème dit sa question, que la base en mémoire
 * range — : chaque sous-thème sous sa clé du catalogue, dans sa catégorie (« france » n'est pas le même en cuisine et
 * en géographie), où la campagne, le Cabinet, le quiz du jour, les soirées et le Grand Prix s'additionnent ; son nom,
 * celui du catalogue. Une question que la base ne connaît plus, sans sous-thème gardé, ne se range nulle part.
 */
export function sousThemesDesLignes(lignes: readonly LigneDeNiche[], base: { laQuestion: (id: string) => { categorie: string; sousTheme: string } | null } | null): NicheDeLAnnee[] {
  const par = new Map<string, NicheDeLAnnee>()
  for (const [question, sousTheme, categorie, n, justes] of lignes) {
    const lue = sousTheme && categorie ? { categorie, sousTheme } : question && base ? base.laQuestion(String(question)) : null
    if (!lue) continue
    const cle = `${lue.categorie}|${lue.sousTheme}`
    const nom = (SOUS_THEMES as Readonly<Record<string, readonly { cle: string; nom: string }[]>>)[lue.categorie]?.find(s => s.cle === lue.sousTheme)?.nom ?? lue.sousTheme
    const deja = par.get(cle) ?? { sousTheme: nom, categorie: lue.categorie, questions: 0, justes: 0 }
    deja.questions += Number(n)
    deja.justes += Number(justes)
    par.set(cle, deja)
  }
  return [...par.values()]
}

function questionsDeSoireeLues(res: { rows: readonly Record<string, unknown>[] }): QuestionDeSoireeLue[] {
  return lignesDe<[string, string, number, number, number | null, number, number]>(res).flatMap(([cle, partie, q, sienne, ms, repondues, justes]) =>
    typeof partie === 'string' && Number.isInteger(Number(q))
      ? [{ cle, partie, q: Number(q), sienne: Number(sienne) === 1 ? (1 as const) : (0 as const), ms: ms === null ? null : Number(ms), repondues: Number(repondues), justes: Number(justes) }]
      : [],
  )
}

/** L'intitulé et la bonne réponse d'une question relue : du quiz du jour (`texte`, `reponses`, `bonne`) ou d'une soirée (`text`, `answers`, `correct`). */
export function texteDeLaQuestion(q: unknown): { texte: string; reponse: string | null } | null {
  if (!q || typeof q !== 'object') return null
  const x = q as Record<string, unknown>
  const texte = typeof x.texte === 'string' ? x.texte : typeof x.text === 'string' ? x.text : null
  if (!texte) return null
  const reponses = Array.isArray(x.reponses) ? x.reponses : Array.isArray(x.answers) ? x.answers : null
  // « Plusieurs » bonnes : toutes, dans l'ordre où la question les écrit.
  if (reponses && Array.isArray(x.bonnes) && x.bonnes.length > 0) {
    const bonnes = x.bonnes.flatMap(i => (typeof reponses[i as number] === 'string' ? [reponses[i as number] as string] : []))
    return { texte, reponse: bonnes.length > 0 ? bonnes.join(', ') : null }
  }
  const bonne = typeof x.bonne === 'number' ? x.bonne : typeof x.correct === 'number' ? x.correct : null
  const reponse = reponses && bonne !== null && typeof reponses[bonne] === 'string' ? (reponses[bonne] as string) : null
  return { texte, reponse }
}
