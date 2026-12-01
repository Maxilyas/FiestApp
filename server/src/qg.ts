import type { Express } from 'express'
import type { DB } from './core/db'
import type { SpaceRegistry, SpaceRuntime } from './core/space'
import type { IoServer } from './core/types'
import { estUnSalon, type AuthStore } from './auth/store'
import type { ProfileStore } from './auth/profiles'
import type { JourStore } from './core/jour'
import type { CampagneStore } from './core/campagne'
import type { PuitsStore } from './core/puits'
import type { ArchiveStore } from './core/archive'
import type { PartageStore } from './core/partages'
import type { RappelStore } from './core/rappels'
import type { PartyBackup } from './core/backup'
import { pouls, type Charge } from './core/pouls'
import { noterLeGeste, type JournalDesGestes } from './core/journalDesGestes'
import type { SanteDuServeur } from './core/santeDuServeur'
import { periodeDuServeur, type BaseDuQg } from '../../shared/santeDuServeur'
import type { FluxDuQg } from './qgFlux'
import { ReglesDuQg } from './core/regles'
import type { LePointDuMatin } from './core/pointDuMatin'
import { estUneRegle } from '../../shared/qgAlertes'
import { phraseDuReglageDuPoint } from '../../shared/pointDuMatin'
import { wrap } from './core/http'
import { nomDeLEspace } from '../../shared/space'
import { tronquer } from '../../shared/avatars'
import {
  JOURS_DES_SOIREES,
  JOURS_DU_QG,
  SORTES_DE_GESTES,
  bilanDesSoirees,
  compteDuJour,
  etatDeLaSoiree,
  joursDesMinuits,
  lesChosesATraiter,
  minuitsDeParis,
  modeDeLaSerie,
  participationsParJour,
  type ATraiterDuQg,
  type DirectDuQg,
  type ModeDuQg,
  type PageDesSoirees,
  type SoireeDesParticipations,
  type SoireeDuQg,
  type SorteDeGeste,
  type VueDEnsemble,
} from '../../shared/qg'
import {
  PERIODES_DU_QG,
  activiteDeLHistorique,
  activiteDeLaPeriode,
  historiqueDeLaMemoire,
  joursDesJournaux,
  type ActiviteDUnePeriode,
  type JourDeLHistorique,
  type PeriodeDuPoste,
} from '../../shared/qgPeriodes'
import type { MemoireDuQg } from './core/memoireDuQg'
import { enTranches } from './core/tourniquet'
import type { CalculEnTranches } from '../../shared/tranches'
import { campagneDeLaVue } from '../../shared/qgCampagne'
import { duelsDeLaVue } from '../../shared/qgDuels'
import { activiteDesJoueurs, activiteParJour, joueursAMontrer, totauxDeLActivite, type PageDeLActivite, type SoireeDUnProfil } from '../../shared/qgActivite'
import { modesCoteACote, partiesDesModes, type HistoriqueDesModes, type PartieDuPuitsLue } from '../../shared/qgModes'
import { economieDuQg } from './economie'
import { jourDe } from '../../shared/jour'
import { JOURS_DES_RELUS, RELUS_MONTRES, type PageDesSignalements } from '../../shared/qgSignalements'

export interface QgDeps {
  /** La base locale : le registre des soirées pas encore closes — la clôture la vide. */
  db: DB
  registry: SpaceRegistry
  io: IoServer
  auth: AuthStore
  profiles: ProfileStore
  jour: JourStore
  campagne: CampagneStore
  archives: ArchiveStore
  partages: PartageStore
  rappels: RappelStore
  backup: PartyBackup
  charge: Charge
  /** La santé du serveur sur sept jours, dans la base permanente : la page « Le serveur » et ses alertes. */
  sante: Pick<SanteDuServeur, 'page' | 'alertes' | 'sauvegardes'>
  gestes: JournalDesGestes
  /**
   * Clôt la soirée d'un espace comme son écran commun l'aurait close, et en
   * tient les comptes (`cloreLaSoiree`, `sockets.ts`) : le geste de « Clore
   * une soirée laissée en plan ».
   */
  clore: (rt: SpaceRuntime) => ReturnType<SpaceRuntime['closeParty']>
  /** L'heure du serveur — celle du quiz du jour, que les tests avancent. */
  maintenant: () => number
  env: string
  version: string | null
  /** Le flux du direct (`GET /api/admin/flux`), que le serveur referme à sa fermeture ; sans lui, la route répond 404 et la page relit le direct. */
  flux?: FluxDuQg
  /** Les règles des alertes et leurs incidents (`core/regles.ts`) : la page des alertes, et ce qu'« À traiter » en dit. */
  regles?: ReglesDuQg
  /** Combien de téléphones les alertes font sonner. */
  telephonesDuQg?: () => Promise<number>
  /** Le point du matin (`core/pointDuMatin.ts`) : « Hier, en bref » au poste de commande, son réglage sous les alertes. */
  point?: LePointDuMatin
  /**
   * La mémoire du QG (`core/memoireDuQg.ts`) : tout l'historique du poste de
   * commande y lit les jours d'avant les trente — lue, jamais rattrapée d'ici.
   * Sans elle, tout l'historique s'arrête aux trente jours.
   */
  memoire?: Pick<MemoireDuQg, 'toutAvant' | 'revision'>
  /** Combien de temps la vue d'ensemble se garde (`VUE_GARDEE_MS` d'office ; le banc, rien : ses épreuves écrivent entre deux lectures). */
  vueGardeeMs?: number
  /** La vue d'ensemble gardée, qu'un geste du QG fait oublier (`api.ts`) ; sans elle, chaque lecture la recompte. */
  vueGardee?: Pick<VueGardee, 'lire'>
  /** Une question de soirée attend-elle ses réponses ? La vue gardée sert alors au-delà de sa minute (`VueGardee`). */
  salleEnJeu?: () => boolean
  /**
   * Le puits du Sphinx, là seulement où il existe (`puitsIci`) : « À traiter » y compte les réponses contestées, et ses
   * parties y sont un mode comme les autres (`partiesDepuis`). Ailleurs, ses tables n'existent pas, et rien ne s'y lit.
   */
  puits?: Pick<PuitsStore, 'aRelireAuQg' | 'partiesDepuis'>
}

/**
 * La vue d'ensemble se garde une minute. Elle coûtait une seconde à chaque
 * lecture en production — la moitié des 89 lectures du 15 au 23 novembre 2026
 * au-delà, la pire à 7,6 s, 2,7 % du temps du serveur, et une part d'un gel de
 * 910 ms le 20 — : relue à chaque retour au poste de commande, par chaque
 * onglet ouvert, elle recomptait trente jours de séries pour montrer la même
 * chose qu'une minute plus tôt. La page la redemande toutes les cinq minutes :
 * gardée une minute, elle n'en est jamais plus vieille pour elle, et le
 * direct, qui dit l'instant, passe par son flux.
 */
export const VUE_GARDEE_MS = 60_000

/**
 * Pendant qu'une question de soirée attend ses réponses, la vue gardée sert
 * au-delà de sa minute, jusqu'à tant (le 24 novembre 2026) : la recompter
 * coûte au dixième de cœur 0,6 à 1 s de processeur rationné — la production
 * relevait des gels de 0,5 à 0,8 s sous la seule vue d'ensemble —, et un gel
 * plus long que la marge d'une question fait recevoir « Trop tard » à une
 * réponse partie à temps (règle `exploitation.md`). L'administrateur qui anime
 * sa soirée garde le poste ouvert : il le relit toutes les cinq minutes. Il
 * lit l'instant par le direct, qui ne coûte rien ; la vue se recompte à la
 * révélation, ou au premier geste du QG.
 */
export const VUE_GARDEE_PENDANT_UNE_QUESTION_MS = 10 * 60_000

/**
 * Une lecture de la vue d'ensemble, gardée `gardeeMs` et partagée par qui la
 * demande pendant qu'elle se fait — deux onglets, le téléphone et l'ordinateur
 * ne la recomptent pas deux fois ; ratée, elle ne se garde pas. Un geste du QG
 * l'oublie, à son arrivée et à sa fin (`oublierApresUnGeste`) : la vue relue
 * après un tri d'erreur ou une question retirée dit ce qui attend encore. Ce
 * que les joueurs font pendant la minute, elle l'apprend à la suivante — ou
 * après la question de soirée qui se joue (`salleEnJeu`,
 * `VUE_GARDEE_PENDANT_UNE_QUESTION_MS`). Elle n'attend jamais la salle : elle
 * sert ce qu'elle a, ou se recompte, sans retenir la requête — retenue, la
 * route serait de chaque gel de la question. Passée sa durée, elle s'oublie
 * d'elle-même : elle ne reste pas en mémoire QG fermé.
 */
export class VueGardee {
  private garde: { a: number; lue: Promise<VueDEnsemble> } | null = null

  constructor(
    private readonly gardeeMs: number,
    private readonly maintenant: () => number,
    /** Une question de soirée attend-elle ses réponses, dans un espace ou un autre ? */
    private readonly salleEnJeu: () => boolean = () => false,
  ) {}

  oublier(): void {
    this.garde = null
  }

  lire(faire: () => Promise<VueDEnsemble>): Promise<VueDEnsemble> {
    const maintenant = this.maintenant()
    const age = this.garde ? maintenant - this.garde.a : -1
    if (this.garde && age >= 0 && (age < this.gardeeMs || (age < VUE_GARDEE_PENDANT_UNE_QUESTION_MS && this.salleEnJeu()))) return this.garde.lue
    const garde = { a: maintenant, lue: faire() }
    if (this.gardeeMs <= 0) return garde.lue
    this.garde = garde
    garde.lue.catch(() => {
      if (this.garde === garde) this.garde = null
    })
    // Une minuterie qui ne retient pas le processus : le serveur qui s'arrête ne l'attend pas. Gardée le temps d'une
    // question de plus au besoin ; passé sa minute, elle ne sert qu'à elle.
    setTimeout(
      () => {
        if (this.garde === garde) this.garde = null
      },
      Math.max(this.gardeeMs, VUE_GARDEE_PENDANT_UNE_QUESTION_MS),
    ).unref()
    return garde.lue
  }
}

/** Une soirée pas encore close, telle que la base locale la garde. */
interface LigneDeSoiree {
  space_id: string
  inscrits: number
  premier: number
  dernier: number
  /** Les parties dont une question a été jouée, séparées par des virgules. */
  parties: string | null
  /** Les invités qui ont joué au moins une question. */
  joueurs: number
  /** Les questions jouées, toutes parties confondues. */
  questions: number
  /** Les lignes du journal des réponses : une par invité et par question posée — ce que l'activité du QG compte. */
  jouees: number
  held_at: number | null
  soiree_id: string | null
}

/**
 * Les soirées pas encore closes, lues dans la base locale : la clôture et
 * l'essai effacé la vident, et une soirée qu'on n'a pas close y reste. Son
 * dernier signe de vie est la plus récente de ses arrivées, de ses réponses
 * et de ses parties qui avancent — ce que `soireesOuJeJoue` lit aussi.
 */
function lignesDesSoirees(db: DB): LigneDeSoiree[] {
  return db
    .prepare(
      `SELECT p.space_id AS space_id, COUNT(*) AS inscrits, MIN(p.created_at) AS premier,
         MAX(MAX(p.created_at),
             COALESCE((SELECT MAX(updated_at) FROM sessions s WHERE s.space_id = p.space_id), 0),
             COALESCE((SELECT MAX(created_at) FROM answer_log a WHERE a.space_id = p.space_id), 0)) AS dernier,
         (SELECT group_concat(DISTINCT session_id) FROM answer_log a WHERE a.space_id = p.space_id) AS parties,
         (SELECT COUNT(DISTINCT player_id) FROM answer_log a WHERE a.space_id = p.space_id) AS joueurs,
         (SELECT COUNT(DISTINCT session_id || '#' || q_index) FROM answer_log a WHERE a.space_id = p.space_id) AS questions,
         (SELECT COUNT(*) FROM answer_log a WHERE a.space_id = p.space_id) AS jouees,
         (SELECT held_at FROM soiree WHERE space_id = p.space_id) AS held_at,
         (SELECT id FROM soiree WHERE space_id = p.space_id) AS soiree_id
       FROM players p WHERE p.space_id IS NOT NULL GROUP BY p.space_id`,
    )
    .all() as LigneDeSoiree[]
}

/**
 * Les profils des invités qui ont joué, soirée pas encore close par soirée :
 * la vue d'ensemble compte une personne une fois par jour, d'un mode à
 * l'autre. Lus à part de `lignesDesSoirees`, que le direct relit toutes les
 * dix secondes sans en avoir besoin ; ils ne quittent pas le serveur.
 */
function profilsDesSoireesOuvertes(db: DB): Map<string, string[]> {
  const lignes = db
    .prepare(
      `SELECT a.space_id AS space_id, json_group_array(DISTINCT p.profile_id) AS profils
       FROM answer_log a JOIN players p ON p.id = a.player_id
       WHERE a.space_id IS NOT NULL AND p.profile_id IS NOT NULL GROUP BY a.space_id`,
    )
    .all() as { space_id: string; profils: string }[]
  return new Map(lignes.map(l => [l.space_id, JSON.parse(l.profils) as string[]]))
}

/**
 * Les journaux qui grossissent chaque jour, tels que la vue d'ensemble les lit :
 * qui, quand — et ce qu'il a joué, pour l'activité ; sa fin et ses bonnes
 * réponses, pour les modes côte à côte et l'entonnoir d'un mode (le QG 2,
 * lot 5) — des colonnes des mêmes lignes.
 */
export interface Journaux {
  parties: { qui: string; quand: number; questions: number; fin: number | null; justes: number; comptees: number }[]
  series: { qui: string; quand: number; mode: string | null; questions: number; fin: number | null; justes: number }[]
  /** Les parties du puits du Sphinx (le 1er décembre 2026) ; aucune là où il n'existe pas. */
  puits: PartieDuPuitsLue[]
  activite: { inscriptions: number[]; achats: number[]; soirees: SoireeDUnProfil[] }
}

/** Ce que des journaux disent d'avant un instant. */
function avant(j: Journaux, minuit: number): Journaux {
  return {
    parties: j.parties.filter(e => e.quand < minuit),
    series: j.series.filter(e => e.quand < minuit),
    puits: j.puits.filter(e => e.quand < minuit),
    activite: {
      inscriptions: j.activite.inscriptions.filter(quand => quand < minuit),
      achats: j.activite.achats.filter(quand => quand < minuit),
      soirees: j.activite.soirees.filter(e => e.quand < minuit),
    },
  }
}

function boutABout(a: Journaux, b: Journaux): Journaux {
  return {
    parties: [...a.parties, ...b.parties],
    series: [...a.series, ...b.series],
    puits: [...a.puits, ...b.puits],
    activite: {
      inscriptions: [...a.activite.inscriptions, ...b.activite.inscriptions],
      achats: [...a.activite.achats, ...b.activite.achats],
      soirees: [...a.activite.soirees, ...b.activite.soirees],
    },
  }
}

/** Ce que la vue d'ensemble compte de ses journaux et de ses soirées. */
type ChiffresDeLaVue = Pick<VueDEnsemble, 'aujourdhui' | 'participations' | 'campagne' | 'duels' | 'periodes'>

/**
 * Les chiffres de la vue d'ensemble, un compte par tranche — menés un par
 * tour de boucle (`enTranches`) : trente jours de séries, plus de trois mille
 * en production, passaient d'une traite dans chacun de ses comptes, une
 * trentaine de millisecondes à froid sur un vrai cœur, une demi-seconde de gel
 * au dixième de cœur de l'hébergeur à chaque réveil (le banc bridé du
 * 3 novembre 2026, `retours/2026-11-02/reproductions/gels-rejoues.ts`). Le
 * même calcul qu'en un bloc (`qg.test.ts`).
 */
export function* chiffresDeLaVue(
  { parties, series, puits, activite }: Journaux,
  soirees: readonly SoireeDesParticipations[],
  minuits: readonly number[],
  maintenant: number,
  /** Les jours d'avant les trente, tels que la mémoire du QG les a figés : tout l'historique les ajoute aux trente jours. */
  historique: readonly JourDeLHistorique[] = [],
): CalculEnTranches<ChiffresDeLaVue> {
  // Leur fin aussi : chaque période compte ses parties finies, l'entonnoir d'une page de mode.
  const solo: { quand: number; qui: string; mode: Exclude<ModeDuQg, 'soiree'>; fin: number | null }[] = [
    ...parties.map(p => ({ quand: p.quand, qui: p.qui, mode: 'jour' as const, fin: p.fin })),
    ...series.map(s => ({ quand: s.quand, qui: s.qui, mode: modeDeLaSerie(s.mode), fin: s.fin })),
    ...puits.map(p => ({ quand: p.quand, qui: p.qui, mode: 'puits' as const, fin: p.fin })),
  ]
  // La tuile de la campagne compte aussi le Cabinet : sa page le range parmi
  // ses sous-modes (`SOUS_MODES_DE_CAMPAGNE`), et elle y lit ses parties du
  // jour. Le graphique, lui, les sépare.
  const campagne = series.filter(s => modeDeLaSerie(s.mode) !== 'duel')
  const duels = series.filter(s => modeDeLaSerie(s.mode) === 'duel')
  yield
  const profilsActifs = compteDuJour([...solo, ...activite.soirees], minuits, maintenant, { distincts: true })
  yield
  const partiesDuJour = compteDuJour(parties, minuits, maintenant)
  const seriesDeCampagne = compteDuJour(campagne, minuits, maintenant)
  yield
  const duelsDuJour = compteDuJour(duels, minuits, maintenant)
  const nouveauxProfils = compteDuJour(activite.inscriptions.map(quand => ({ quand })), minuits, maintenant)
  const achats = compteDuJour(activite.achats.map(quand => ({ quand })), minuits, maintenant)
  yield
  const participations = participationsParJour(solo, soirees, minuits, maintenant)
  yield
  const deLaCampagne = campagneDeLaVue(series, minuits, maintenant)
  yield
  // Les quatre périodes de la barre du QG 2, une par tranche : chacune repasse les trente jours.
  const periodes = {} as Record<PeriodeDuPoste, ActiviteDUnePeriode>
  for (const periode of PERIODES_DU_QG) {
    periodes[periode] = activiteDeLaPeriode(periode, solo, soirees, activite, minuits, maintenant)
    yield
  }
  // Tout l'historique : les trente jours repassés une fois de plus, jour par jour, puis les jours de la mémoire avec eux.
  const trente = joursDesJournaux(solo, soirees, activite, minuits, maintenant)
  yield
  periodes.tout = activiteDeLHistorique([...historique, ...trente], maintenant)
  yield
  return {
    aujourdhui: { profilsActifs, partiesDuJour, seriesDeCampagne, duels: duelsDuJour, nouveauxProfils, achats },
    participations,
    campagne: deLaCampagne,
    duels: duelsDeLaVue(series, minuits, maintenant),
    periodes,
  }
}

/** Les parties d'une soirée pas encore close dont une question a été jouée. */
const partiesJouees = (l: LigneDeSoiree) => (l.parties ?? '').split(',').filter(Boolean)

/**
 * Les soirées commencées depuis un instant : celles de l'historique, et
 * celles pas encore closes. Une soirée se range après chaque quiz : celle
 * qui se joue encore a déjà sa fiche, un quiz en retard — elle compte ce
 * qu'elle a joué depuis, lu dans la base locale. `jouees` : les questions
 * que ses invités ont jouées, que seule l'activité demande — une fiche
 * d'avant les apprend alors de son archive (`ArchiveStore.soireesDepuis`).
 * `profils` : ceux de ses invités qui ont joué, que la vue d'ensemble
 * compte une fois par jour avec ceux des autres modes — la base locale les
 * sait tous, la fiche ceux du dernier rangement. `jusqua` : celles
 * commencées avant cet instant seulement — la mémoire du QG rattrape ses
 * jours finis un mois à la fois (`joueursDuQg.ts`).
 */
export async function lesSoireesDepuis(
  deps: Pick<QgDeps, 'archives' | 'db'>,
  depuis: number,
  { jouees = false, jusqua }: { jouees?: boolean; jusqua?: number } = {},
) {
  const rangees = await deps.archives.soireesDepuis(depuis, { jouees, ...(jusqua !== undefined && { jusqua }) })
  const soirees = new Map(rangees.map(r => [`${r.spaceId}|${r.id}`, { ...r, ouverte: false }]))
  const profilsOuverts = profilsDesSoireesOuvertes(deps.db)
  for (const l of lignesDesSoirees(deps.db)) {
    if (l.held_at === null || l.soiree_id === null || l.held_at < depuis || (jusqua !== undefined && l.held_at >= jusqua)) continue
    const cle = `${l.space_id}|${l.soiree_id}`
    const rangee = soirees.get(cle)
    soirees.set(cle, {
      spaceId: l.space_id,
      id: l.soiree_id,
      quand: l.held_at,
      joueurs: Math.max(rangee?.joueurs ?? 0, l.joueurs),
      quiz: Math.max(rangee?.quiz ?? 0, partiesJouees(l).length),
      questions: Math.max(rangee?.questions ?? 0, l.questions),
      jouees: Math.max(rangee?.jouees ?? 0, l.jouees),
      profils: [...new Set([...(rangee?.profils ?? []), ...(profilsOuverts.get(l.space_id) ?? [])])],
      ouverte: true,
    })
  }
  return [...soirees.values()]
}

/** La mémoire du processus, en Mo ; null si la mesure échoue. */
function memoireDuProcessus(): number | null {
  try {
    return Math.round(process.memoryUsage().rss / 1024 / 1024)
  } catch {
    // Sous `ulimit -n 64`, la mesure lève EMFILE : le QG s'en passe, comme `/healthz`.
    return null
  }
}

/** Le salon d'un espace qui n'existe plus : ses soirées se lisent encore, son nom non. */
const ESPACE_SUPPRIME: SoireeDuQg['salon'] = { nom: 'Un espace supprimé', avatar: null }

/**
 * Le QG de l'administrateur (`/admin`) : ses routes vivent sous `/api/admin`
 * — gardées d'un bloc (`api.ts`), elles entrent d'elles-mêmes dans
 * `admin-seulement.test.ts`.
 *
 * `/qg/direct` se lit en mémoire et dans la base locale, sans un aller-retour
 * vers Turso pour les soirées : la page le redemande toutes les dix secondes.
 * `/qg` lit la base permanente — trente jours de parties, de séries, de
 * soirées, et pour tout l'historique la mémoire du QG d'avant eux — : la page
 * le redemande toutes les cinq minutes, et il ne relit des jours finis que les
 * soirées (`lesTrenteJours`, `lHistorique`). `/soirees`, le bilan
 * des soirées, se lit à l'ouverture de leur page.
 *
 * Des soirées des autres, rien que des chiffres : le salon, où elle en est,
 * combien d'invités. Ni le quiz, ni la question, ni un prénom d'invité, ni le
 * titre qu'on lui a donné (le choix du 13 octobre 2026) — `qg.test.ts` et
 * `qg-soirees.test.ts` relisent les réponses entières. Et un seul geste sur
 * la soirée d'un autre : la clore quand elle est laissée en plan.
 */
export function mountQg(app: Express, deps: QgDeps) {
  /** Le nom qu'on lit de chaque espace, et l'avatar de son titulaire : un aller-retour pour tous les titulaires à charger. */
  const lesSalons = async (spaceIds: readonly string[]): Promise<Map<string, SoireeDuQg['salon']>> => {
    const ids = [...new Set(spaceIds)]
    const comptes = ids.map(id => deps.auth.byId(id))
    const titulaires = await deps.profiles.byIds(comptes.flatMap(a => (a?.profileId ? [a.profileId] : [])))
    const parId = new Map(titulaires.flatMap(p => (p ? [[p.id, p] as const] : [])))
    return new Map(
      ids.map((id, i) => {
        const compte = comptes[i]
        if (!compte) return [id, ESPACE_SUPPRIME]
        const titulaire = compte.profileId ? parId.get(compte.profileId) : undefined
        const nom = nomDeLEspace({ salon: estUnSalon(compte), titulaire: titulaire ? { nom: titulaire.name } : null, name: compte.name })
        return [id, { nom, avatar: titulaire?.avatar ?? null }]
      }),
    )
  }

  const direct = async (): Promise<DirectDuQg> => {
    const maintenant = deps.maintenant()
    const lignes = lignesDesSoirees(deps.db)
    const salons = await lesSalons(lignes.map(l => l.space_id))
    const soirees: SoireeDuQg[] = lignes.map(l => {
      const runtime = deps.registry.peek(l.space_id)
      const jouees = partiesJouees(l)
      const avancement = runtime?.engine.avancement() ?? null
      const active = runtime?.engine.activeSessionId ?? null
      return {
        spaceId: l.space_id,
        salon: salons.get(l.space_id) ?? ESPACE_SUPPRIME,
        etat: etatDeLaSoiree(l.dernier, maintenant),
        inscrits: l.inscrits,
        connectes: runtime ? runtime.party.connectedPlayerIds().length : 0,
        depuis: l.held_at ?? l.premier,
        dernierSigne: l.dernier,
        quizJoues: jouees.length,
        partie: avancement ? { ...avancement, quiz: jouees.filter(id => id !== active).length + 1 } : null,
        ecran: (deps.io.sockets.adapter.rooms.get(`hosts:${l.space_id}`)?.size ?? 0) > 0,
        sauvegardeEnRetard: deps.backup.enRetardPour(l.space_id),
      }
    })
    // Les soirées vivantes d'abord, la plus récente en tête ; celles laissées en plan derrière.
    soirees.sort((a, b) => (a.etat === b.etat ? b.dernierSigne - a.dernierSigne : a.etat === 'en-cours' ? -1 : 1))

    const memoireMo = memoireDuProcessus()
    const base = pouls.base.lireAvecMediane()
    const routes = pouls.toutesLesRoutes.lireAvecMediane()
    const sante = deps.backup.sante()
    const charge = deps.charge.lire()
    return {
      maintenant,
      soirees,
      invitesConnectes: deps.registry.all().reduce((n, rt) => n + rt.party.connectedPlayerIds().length, 0),
      profilsEnLigne: deps.profiles.combienEnLigne(),
      miroir: { enAttente: sante.enAttente, echecsConsecutifs: sante.echecsConsecutifs, enEchecDepuis: sante.enEchecDepuis, espacesEnRetard: sante.espacesEnRetard },
      serveur: {
        env: deps.env,
        version: deps.version,
        enMarcheDepuisS: Math.round(process.uptime()),
        memoireMo,
        cpuPct: charge.cpuPct,
        bouclePct: charge.boucleOccupeePct,
        baseP95Ms: base.n > 0 ? Math.round(base.p95) : null,
        routesP95Ms: routes.n > 0 ? Math.round(routes.p95) : null,
        routesParMin: routes.n,
        connexions: deps.io.engine.clientsCount,
      },
      // Les seuils réglés des alertes : le poste de commande et le direct y jugent leurs voyants et leurs compteurs.
      ...(deps.regles && { seuils: deps.regles.seuils() }),
    }
  }

  const lireLesJournaux = async (depuis: number): Promise<Journaux> => {
    const [parties, series, puits, activite] = await Promise.all([
      deps.jour.partiesDepuis(depuis),
      deps.campagne.seriesDepuis(depuis),
      deps.puits?.partiesDepuis(depuis) ?? [],
      deps.profiles.activiteDepuis(depuis),
    ])
    return { parties, series, puits, activite }
  }

  // Les jours finis ne bougent plus : lus une fois par jour, gardés jusqu'au
  // minuit suivant, et seul aujourd'hui se relit. La page redemande la vue
  // toutes les cinq minutes, et un QG reste ouvert sur un écran toute la
  // journée : trente jours de séries relus à chaque fois coûtaient au quota
  // de Turso ce qu'elle ne montrait pas de neuf. Un profil supprimé
  // aujourd'hui compte donc dans les jours d'avant jusqu'à demain. Les
  // soirées, elles, se relisent toujours : une soirée d'hier close ce matin
  // passe de la base locale aux archives, et ne doit pas disparaître.
  let gardes: { minuit: number; depuis: number; journaux: Journaux } | null = null
  const lesTrenteJours = async (minuits: readonly number[]): Promise<Journaux> => {
    const minuit = minuits[minuits.length - 1]
    const depuis = minuits[0]
    const dejaLus = gardes?.minuit === minuit && gardes.depuis === depuis ? gardes.journaux : null
    const [jusquHier, aujourdhui] = await Promise.all([
      dejaLus ??
        lireLesJournaux(depuis).then(lus => {
          const journaux = avant(lus, minuit)
          gardes = { minuit, depuis, journaux }
          return journaux
        }),
      lireLesJournaux(minuit),
    ])
    return boutABout(jusquHier, aujourdhui)
  }

  /** Ce qui attend un geste, en chiffres : la vue d'ensemble le porte, et le point du matin en compte les lignes. */
  const aTraiterDuQg = async (): Promise<ATraiterDuQg> => {
    const [reserve, signalementsDuJour, signalementsDeLaCampagne, aRelire, serveur, propositions, puits] = await Promise.all([
      deps.jour.avanceDeLaReserve(),
      deps.jour.signalementsATraiter(),
      deps.campagne.signalementsATraiter(),
      deps.partages.catalogue('propose'),
      deps.sante.alertes(memoireDuProcessus()),
      deps.jour.propositionsATraiter(),
      deps.puits?.aRelireAuQg(),
    ])
    const bilan = deps.rappels.bilan()
    return {
      reserve: { joursDAvance: reserve.joursDAvance },
      signalementsDuJour,
      signalementsDeLaCampagne,
      catalogue: aRelire.length,
      propositions,
      ...(puits && { puits }),
      rappel: bilan && { jour: bilan.jour, envoyes: bilan.envoyes, echecs: bilan.echecs },
      routine: { jour: reserve.dernierDepotIa, campagne: deps.campagne.santeDeLaBase().dernierApport },
      serveur,
      // Les règles neuves ouvertes, lues en mémoire, et le seuil de la réserve tel qu'on l'a réglé.
      ...(deps.regles && { alertes: deps.regles.aTraiter(), seuilDeLaReserve: deps.regles.seuilDeLaReserve() }),
    }
  }

  // Tout l'historique : les jours d'avant les trente, tels que la mémoire du QG les a figés — ils ne bougent plus.
  // Lus une fois par jour, au premier poste de commande, et gardés jusqu'au minuit suivant ou jusqu'à ce que ce
  // processus réécrive la mémoire (`revision` : le point du matin, une version neuve qui la refait) — quelques centaines
  // de lignes par an, en deux textes JSON. Une lecture partagée par qui la demande pendant qu'elle se fait ; échouée,
  // elle ne se garde pas. Le poste de commande ne rattrape jamais la mémoire (règle `qg.md`) : il lit ce qu'elle sait,
  // et elle sait chaque jour fini dès le point du matin — trente jours avant qu'on la lise ici. Les modes côte à côte
  // lisent la même, ses chiffres tels quels en plus (`chiffres` : leur réussite, leurs durées — la mémoire v3).
  let historique: { cle: string; promesse: Promise<HistoriqueDesModes> } | null = null
  const lHistorique = (avant: string): Promise<HistoriqueDesModes> => {
    const memoire = deps.memoire
    if (!memoire) return Promise.resolve({ jours: [], chiffres: new Map() })
    const cle = `${avant}|${memoire.revision}`
    if (historique?.cle !== cle) {
      const promesse = memoire.toutAvant(avant).then(lu => ({ jours: historiqueDeLaMemoire(lu.jours, lu.presences), chiffres: lu.jours }))
      const lecture = { cle, promesse }
      historique = lecture
      promesse.catch(() => {
        if (historique === lecture) historique = null
      })
    }
    return historique!.promesse
  }

  const vueDEnsemble = async (): Promise<VueDEnsemble> => {
    const maintenant = deps.maintenant()
    const minuits = minuitsDeParis(maintenant, JOURS_DU_QG)
    const depuis = minuits[0]
    const [journaux, soirees, aTraiter, avantLesTrente] = await Promise.all([
      lesTrenteJours(minuits),
      lesSoireesDepuis(deps, depuis),
      aTraiterDuQg(),
      lHistorique(joursDesMinuits(minuits)[0]),
    ])
    const chiffres = await enTranches(chiffresDeLaVue(journaux, soirees, minuits, maintenant, avantLesTrente.jours))
    return { maintenant, jour: jourDe(maintenant), ...chiffres, aTraiter }
  }

  // Le point du matin compte ce qui attend comme le poste de commande le liste, et nomme les salons comme lui.
  deps.point?.brancher({
    choses: async () => {
      const [aTraiter, leDirect] = await Promise.all([aTraiterDuQg(), direct()])
      return lesChosesATraiter(aTraiter, leDirect, leDirect.maintenant).length
    },
    salons: async ids => new Map([...(await lesSalons(ids))].map(([id, salon]) => [id, salon.nom])),
  })

  /**
   * La page des soirées : les trente derniers jours en chiffres, quand on joue
   * et la taille des salles sur quatre-vingt-dix, et l'historique du mois —
   * chaque soirée par son salon et ses chiffres, sans son titre : l'animateur
   * l'a écrit pour ses invités (« L'anniversaire de Léa »).
   */
  const pageDesSoirees = async (): Promise<PageDesSoirees> => {
    const maintenant = deps.maintenant()
    const minuits = minuitsDeParis(maintenant, JOURS_DES_SOIREES)
    const soirees = await lesSoireesDepuis(deps, minuits[0])
    const debutDuMois = minuits[minuits.length - JOURS_DU_QG]
    const duMois = soirees.filter(s => s.quand >= debutDuMois && s.quand <= maintenant).sort((a, b) => b.quand - a.quand)
    const salons = await lesSalons(duMois.map(s => s.spaceId))
    return {
      maintenant,
      ...bilanDesSoirees(soirees, minuits, maintenant),
      historique: duMois.map(s => ({
        id: s.id,
        spaceId: s.spaceId,
        salon: salons.get(s.spaceId) ?? ESPACE_SUPPRIME,
        quand: s.quand,
        invites: s.joueurs,
        quiz: s.quiz,
        questions: s.questions,
        ouverte: s.ouverte,
      })),
    }
  }

  /**
   * L'activité (`/admin#activite`, le souhait du propriétaire du 17 octobre
   * 2026) : les questions jouées et les parties de chaque mode, jour par
   * jour, et ce que chaque profil a joué. Les journaux sont ceux de la vue
   * d'ensemble, déjà gardés (`lesTrenteJours`) ; les soirées se relisent,
   * avec les questions de leurs invités ; seuls les profils montrés se
   * nomment. Des soirées des autres, rien que des chiffres : ni un prénom
   * d'invité, ni un titre, ni un espace.
   *
   * Et, depuis le QG 2 (lot 5), les modes côte à côte sur chaque période de
   * la barre — la réussite, la durée d'une partie — et leur retour à J+7, des
   * mêmes journaux : leur fin et leurs bonnes réponses viennent avec eux. Puis
   * sur tout l'historique (le 25 novembre 2026) : les jours d'avant les trente,
   * de la mémoire du QG — la lecture de tout l'historique du poste de commande,
   * gardée jusqu'à minuit et partagée avec lui.
   */
  const pageDeLActivite = async (): Promise<PageDeLActivite> => {
    const maintenant = deps.maintenant()
    const minuits = minuitsDeParis(maintenant, JOURS_DU_QG)
    const [{ parties, series, puits, activite }, soirees, avantLesTrente] = await Promise.all([
      lesTrenteJours(minuits),
      lesSoireesDepuis(deps, minuits[0], { jouees: true }),
      lHistorique(joursDesMinuits(minuits)[0]),
    ])
    const seules = partiesDesModes(parties, series, puits)
    const classes = activiteDesJoueurs(seules, activite.soirees, minuits, maintenant)
    const montres = joueursAMontrer(classes)
    const [profilsMontres, modes] = await Promise.all([
      deps.profiles.pourLAdministrateurDe(montres.map(a => a.qui)),
      enTranches(modesCoteACote(seules, soirees, activite.soirees, minuits, maintenant, avantLesTrente)),
    ])
    const profils = new Map(profilsMontres.map(p => [p.id, p]))
    return {
      maintenant,
      parJour: activiteParJour(seules, soirees, minuits, maintenant),
      totaux: totauxDeLActivite(seules, soirees, minuits, maintenant),
      // Un profil supprimé aujourd'hui reste dans les jours gardés jusqu'à minuit : sans nom, il ne se montre pas.
      joueurs: montres.flatMap(({ qui, ...a }) => {
        const p = profils.get(qui)
        return p ? [{ id: p.id, nom: p.name, login: p.login, suspendu: p.disabledAt !== null, ...a }] : []
      }),
      profilsActifs: classes.length,
      modes,
    }
  }

  app.get(
    '/api/admin/qg/direct',
    wrap(async (_req, res) => {
      res.json(await direct())
    }),
  )
  // Le même direct, poussé toutes les deux secondes avec les pas de dix secondes, la présence des modes et le fil
  // (`qgFlux.ts`) : la page l'écoute tant qu'elle est visible, et relit `/qg/direct` s'il se tait.
  deps.flux?.brancher(direct)
  // En toutes lettres, comme toute route : la référence de l'API les lit dans le code (`documentation.test.ts`) ;
  // `CHEMIN_DU_FLUX`, que la page ouvre, est le même (`qg-direct.test.ts`).
  app.get('/api/admin/flux', (req, res) => {
    if (deps.flux) deps.flux.ouvrir(req, res)
    else res.status(404).json({ error: 'Le direct ne passe pas par un flux ici.' })
  })

  // Les alertes et les incidents (le QG 2, lot 8) : chaque règle, son seuil et son téléphone, les incidents des trente jours —
  // et le point du matin, son heure et sa notification, à côté des téléphones.
  const pageDesAlertes = async (regles: ReglesDuQg) => {
    const [telephones, point] = await Promise.all([deps.telephonesDuQg ? deps.telephonesDuQg().catch(() => 0) : 0, deps.point?.etat()])
    return { ...(await regles.page(telephones)), ...(point && { point }) }
  }
  app.get(
    '/api/admin/regles',
    wrap(async (_req, res) => {
      if (!deps.regles) return void res.status(404).json({ error: 'Les règles des alertes ne tournent pas ici.' })
      res.json(await pageDesAlertes(deps.regles))
    }),
  )
  // Régler une règle : son seuil — un réglage d'exploitation, jamais un barème du jeu —, son téléphone. Au journal.
  app.put(
    '/api/admin/regles/:cle',
    wrap(async (req, res) => {
      const cle = req.params.cle
      if (!deps.regles || !estUneRegle(cle)) return void res.status(404).json({ error: 'Règle introuvable.' })
      const { avant, apres } = await deps.regles.regler(cle, req.body)
      noterLeGeste(res, { sorte: 'erreur', resume: ReglesDuQg.phraseDuReglage(cle, avant, apres, deps.regles.defauts), cible: cle })
      res.json(await pageDesAlertes(deps.regles))
    }),
  )
  // Régler le point du matin (la revue d'expert du 4 novembre 2026, P1.4) : son heure, sa notification — un réglage de
  // `qg_reglages`, comme un seuil. Au journal.
  app.put(
    '/api/admin/point-du-matin',
    wrap(async (req, res) => {
      if (!deps.regles || !deps.point) return void res.status(404).json({ error: 'Le point du matin ne tourne pas ici.' })
      const { avant, apres } = await deps.regles.reglerLePoint(req.body)
      noterLeGeste(res, { sorte: 'erreur', resume: phraseDuReglageDuPoint(avant, apres), cible: 'point-du-matin' })
      res.json(await pageDesAlertes(deps.regles))
    }),
  )
  // « Hier, en bref », en tête du poste de commande : la veille, lue de la mémoire une fois et gardée jusqu'à minuit.
  app.get(
    '/api/admin/qg/hier',
    wrap(async (_req, res) => {
      if (!deps.point) return void res.status(404).json({ error: 'Le point du matin ne tourne pas ici.' })
      res.json(await deps.point.hier())
    }),
  )
  // Un mot sur un incident : sa cause vue d'ici, comme le mot d'une erreur triée.
  app.post(
    '/api/admin/incidents/:id/mot',
    wrap(async (req, res) => {
      const id = Number(req.params.id)
      if (!deps.regles || !Number.isInteger(id)) return void res.status(404).json({ error: 'Incident introuvable.' })
      const incident = await deps.regles.noterUnMot(id, req.body?.mot)
      if (!incident) return void res.status(404).json({ error: 'Incident introuvable.' })
      noterLeGeste(res, { sorte: 'erreur', resume: incident.mot ? `Mot sur un incident : « ${incident.mot} »` : 'Mot d’un incident effacé', cible: String(id) })
      res.json(incident)
    }),
  )
  app.get(
    '/api/admin/activite',
    wrap(async (_req, res) => {
      res.json(await pageDeLActivite())
    }),
  )
  app.get(
    '/api/admin/qg',
    wrap(async (_req, res) => {
      res.json(await (deps.vueGardee ? deps.vueGardee.lire(vueDEnsemble) : vueDEnsemble()))
    }),
  )
  app.get(
    '/api/admin/soirees',
    wrap(async (_req, res) => {
      res.json(await pageDesSoirees())
    }),
  )

  // L'économie : ses profils actifs sont ceux de la vue d'ensemble — ils ont
  // joué ces trente jours —, lus dans les mêmes journaux, déjà gardés.
  const economie = economieDuQg({
    profiles: deps.profiles,
    jour: deps.jour,
    campagne: deps.campagne,
    maintenant: deps.maintenant,
    actifsDepuis: async minuits => {
      const { parties, series, puits, activite } = await lesTrenteJours(minuits)
      return new Set([...parties, ...series, ...puits, ...activite.soirees].map(e => e.qui))
    },
  })
  app.get(
    '/api/admin/economie',
    wrap(async (_req, res) => {
      res.json(await economie.page())
    }),
  )
  // Les signalements (`/admin#signalements`, le choix du 14 octobre 2026) :
  // ce que les joueurs signalent au quiz du jour et en campagne, à relire, et
  // ce qui a été fait des questions relues ces trente jours. Qui signale se
  // lit d'un coup, suspendus compris : un profil suspendu depuis reste nommé,
  // il n'a pas cessé d'exister.
  app.get(
    '/api/admin/signalements',
    wrap(async (_req, res) => {
      const maintenant = deps.maintenant()
      const depuis = maintenant - JOURS_DES_RELUS * 86_400_000
      const [jour, campagne, relusDuJour, relusDeLaCampagne] = await Promise.all([
        deps.jour.signalementsAuQg(),
        deps.campagne.signalements(),
        deps.jour.signalementsRelus(depuis),
        deps.campagne.relus(depuis),
      ])
      const ids = [...new Set([...jour, ...campagne].flatMap(s => s.rapports.map(r => r.profileId)))]
      await deps.profiles.byIds(ids)
      const profils = new Map(await Promise.all(ids.map(async id => [id, await deps.profiles.pourLAdministrateur(id)] as const)))
      const nomme = <R extends { profileId: string }>(r: R): R => {
        const p = profils.get(r.profileId)
        return p ? { ...r, prenom: p.name, login: p.login } : r
      }
      for (const s of jour) s.rapports = s.rapports.map(nomme)
      for (const s of campagne) s.rapports = s.rapports.map(nomme)
      const page: PageDesSignalements = {
        maintenant,
        jour,
        campagne,
        relus: [...relusDuJour, ...relusDeLaCampagne].sort((a, b) => b.quand - a.quand).slice(0, RELUS_MONTRES),
      }
      res.json(page)
    }),
  )
  // La santé du serveur sur sept jours : relue au plus une fois la minute, à l'ouverture de sa page.
  app.get(
    '/api/admin/serveur',
    wrap(async (req, res) => {
      // La période de la barre du QG : une heure, une journée, une semaine — trente jours, le relevé ne les garde pas.
      res.json(await deps.sante.page(periodeDuServeur(req.query.periode)))
    }),
  )
  // La page « Base et miroir » : la file du miroir de chaque salon — lue en mémoire —, et les dernières
  // sauvegardes de la base permanente — dix lignes. Des salons, rien que des chiffres.
  app.get(
    '/api/admin/base',
    wrap(async (_req, res) => {
      const voies = deps.backup.filesDuQg()
      const [salons, sauvegardes] = await Promise.all([lesSalons(voies.map(v => v.spaceId)), deps.sante.sauvegardes()])
      const base: BaseDuQg = {
        maintenant: deps.maintenant(),
        // Ce qui attend d'abord, puis ce qui a échoué ; les files vides et à jour, derrière.
        miroir: voies
          .map(v => ({ ...v, salon: salons.get(v.spaceId) ?? ESPACE_SUPPRIME }))
          .sort((a, b) => Number(b.enRetard) - Number(a.enRetard) || b.echecs - a.echecs || b.enAttente - a.enAttente || (b.dernierSucces ?? 0) - (a.dernierSucces ?? 0)),
        sauvegardes,
        // Le seuil de la règle « Sauvegarde ancienne », tel qu'il est réglé : la page la peint en rouge au même âge.
        ...(deps.regles && { ancienneApresMs: deps.regles.joursDUneSauvegarde() * 86_400_000 }),
      }
      res.json(base)
    }),
  )
  // Le seul geste du QG sur la soirée d'un autre (le choix du 13 octobre
  // 2026) : clore une soirée laissée en plan, comme son animateur l'aurait
  // close — rangée une dernière fois, ses invités crédités, sa fin à chaque
  // téléphone. Une soirée qui vit encore reste à son animateur.
  app.post(
    '/api/admin/soirees/:spaceId/clore',
    wrap(async (req, res) => {
      const spaceId = String(req.params.spaceId)
      const plusRien = () => void res.status(404).json({ error: 'Plus rien à clore ici — recharge la page' })
      if (!deps.auth.byId(spaceId)) return plusRien()
      // Le nom du salon d'abord, la seule attente : ce qui suit se lit et se
      // décide d'un seul tenant, sans qu'un invité revenu ou son animateur ne
      // passe entre la vérification et la clôture.
      const salon = (await lesSalons([spaceId])).get(spaceId) ?? ESPACE_SUPPRIME
      const ligne = lignesDesSoirees(deps.db).find(l => l.space_id === spaceId)
      if (!ligne) return plusRien()
      if (etatDeLaSoiree(ligne.dernier, deps.maintenant()) !== 'en-plan') {
        return void res.status(409).json({ error: 'Cette soirée vit encore : seule une soirée laissée en plan se clôt d’ici' })
      }
      const rt = deps.registry.get(spaceId)
      // Son animateur la clôt ou l'efface en ce moment : c'est son geste, pas celui du QG.
      if (rt.finEnRoute() !== null) return void res.status(409).json({ error: 'Cette soirée est déjà en train de finir — recharge la page' })
      // Lus avant : la clôture efface tout.
      const soiree = rt.currentSummary()
      // Refusée par le miroir, la clôture n'efface rien : la soirée reste entière,
      // l'échec passe par `wrap` — au journal du serveur, et rien au journal des gestes.
      const archive = await deps.clore(rt)
      const joue = soiree ? `${soiree.players} invité${soiree.players > 1 ? 's' : ''}, ${soiree.quizzes} quiz` : 'rien n’avait été joué'
      noterLeGeste(res, { sorte: 'soiree', resume: `Soirée laissée en plan close : ${salon.nom} — ${joue}`, cible: spaceId })
      res.json({ close: true, rangee: archive !== null })
    }),
  )
  // Le journal des gestes, une page à la fois : par sorte (`?sorte=profil`),
  // par ce qu'il visait (`?cible=`, la fiche d'un joueur), à partir du curseur
  // que la page d'avant a rendu (`?suite=`).
  app.get(
    '/api/admin/gestes',
    wrap(async (req, res) => {
      const { sorte, cible, suite } = req.query
      res.json(
        await deps.gestes.lire({
          sorte: typeof sorte === 'string' && (SORTES_DE_GESTES as readonly string[]).includes(sorte) ? (sorte as SorteDeGeste) : null,
          cible: typeof cible === 'string' && cible ? tronquer(cible, 80) : null,
          suite: typeof suite === 'string' ? suite : null,
        }),
      )
    }),
  )
}
