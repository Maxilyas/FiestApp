import { adopterLesComptes } from './auth/profilUnique'
import express, { type NextFunction, type Request, type Response } from 'express'
import compression from 'compression'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { initDb, stampLegacySpace, wipeSpace } from './core/db'
import { PartyBackup, type ReglagesMiroir } from './core/backup'
import { photosCitees, QuizStore } from './core/quizStore'
import { seedLibrary } from './core/seed'
import { INTROUVABLE, ROBOTS_TXT, decrirePage, habillerPage } from './core/apercus'
import { clearQuizLibrary, quizLibrary, setProgramme, setQuestionsPosees, setQuizLibrary } from './games/quiz'
import { dernieresFois } from './core/memoire'
import { ProgrammeStore } from './core/programmes'
import { SalonStore } from './core/salons'
import { CampagneStore } from './core/campagne'
import { Collectionneurs } from './core/collectionneurs'
import { REVEIL_DU_CABINET } from './core/cabinet/tables'
import { CabinetStore } from './core/cabinet/magasin'
import { calendrierDuCabinet } from './core/saisons'
import { FILET_EN_DEUX_TEMPS, cabinetOuvert } from '../../shared/cabinet/ouverture'
import { puitsIci } from '../../shared/puits/ouverture'
import { PuitsStore, TABLES_DU_PUITS } from './core/puits'
import { Missions, rattraperLesEtoiles } from './core/missions'
import { Sphinx, type Enigme } from './core/sphinx'
import { Soins } from './core/soins'
import type { BaseDeLaCampagne } from './core/baseCampagne'
import { Budget } from './core/budget'
import { clientIp, readPlayerToken } from './auth/http'
import { PartageStore } from './core/partages'
import { ArchiveStore, recapOfArchive, reviewOfArchive, type ApparencesDesProfils } from './core/archive'
import { JournalDesGestes } from './core/journalDesGestes'
import { SanteDuServeur } from './core/santeDuServeur'
import { veille, type EvenementDeLaVeille, type ReglagesDeLaVeille } from './core/veille'
import { AlertesDuQg } from './core/alertes'
import { messageDePanne, messageDeRetour } from '../../shared/pannes'
import { minuitsDeParis } from '../../shared/qg'
import { Maintenance } from './core/maintenance'
import { quiEstCe } from './maintenance'
import type { BadgeLookup } from './core/party'
import { recalculerHistorique } from './core/recalcul'
import { reprendreLesPortraits } from './core/repriseDesPortraits'
import { appliquerLeBaremeDuSolo } from './core/baremeDuSolo'
import { ReserveDInscriptions } from './core/inscriptions'
import { SpaceRegistry } from './core/space'
import { PagesPubliques, type DemandeDePage } from './core/pages'
import { servirPrecompresse } from './core/precompresse'
import { Charge, compteurDeConnexions, plafondsDuConteneur, pouls, ramasseMiettes, releve } from './core/pouls'
import { CHEMIN_DU_FLUX, ENVOI_DU_FLUX_MS, modeDuDirect } from '../../shared/qgDirect'
import { formatNumber } from '../../shared/typographie'
import { apparenceDeLAvatar } from '../../shared/profil'
import { FluxDuQg } from './qgFlux'
import { ReglesDuQg, heuresDeLHebergeur, lecteurDesAlertes } from './core/regles'
import { SondeDesGels, commencer } from './core/gels'
import { connexionsGardeesChaudes, entretenirLesConnexions, gardeAnnoncee, noterUneDemande, type ReglagesDeLEntretien } from './core/connexions'
import { clientDeLaBase, clientDistant, patienceDeLaBase, transportDeLaBase } from './core/distante'
import { GARDE_DE_NODE_MS, finDuGuetDAvant } from '../../shared/santeDuServeur'
import { AuthStore, type AccountRec } from './auth/store'
import { ProfileStore, cleDeSoiree } from './auth/profiles'
import { mountApi } from './api'
import { lesSoireesDepuis } from './qg'
import { audienceDuQg } from './joueursDuQg'
import { mouvementsEntre, soldesDeTous } from './economie'
import { LePointDuMatin } from './core/pointDuMatin'
import { animateursDuQg } from './animateursDuQg'
import { MemoireDuQg } from './core/memoireDuQg'
import { AnneeStore } from './core/annee'
import { EffetsDuQg } from './effetsDuQg'
import { JourStore } from './core/jour'
import { GrandPrixStore } from './core/grandPrix'
import { InvasionStore } from './core/invasion'
import { RappelStore } from './core/rappels'
import { erreurDeRequete, repondreErreur } from './core/http'
import { ecrireAttente, ecrireLeService, espaceDeLEntree, fermerLeCabinet, pageDEntree, prechargerDonnees } from './core/page'
import { parseRoute } from '../../shared/adresses'
import { donneesDeDepart, type EntreeDeDepart } from '../../shared/depart'
import { fermeePour, pageDeLAdresse } from '../../shared/maintenance'
import { pageALAfficheDeLAdresse } from '../../shared/affiches'
import { cloreLaSoiree, wireSockets } from './sockets'
import { SERVEUR } from './racine'
import type { IoServer } from './core/types'
import type { ArchiveList, DerniereSoiree, PartyArchive } from '../../shared/archive'
import { MAX_PLAYERS_CEILING } from '../../shared/space'
import { COMPAGNON_DE_L_INVASION } from '../../shared/compagnons'

/**
 * Ce que la page d'une soirée archivée attend la base permanente pour dire
 * 404 à une soirée qui n'existe pas. Au-delà, elle s'ouvre en 200 et dira
 * elle-même ce qu'elle peut lire.
 */
const DELAI_VERIFICATION_ARCHIVE_MS = 1500

export interface QuizServerOptions {
  port: number
  /** Base locale jetable : joueurs et état de la partie en cours. */
  dbPath: string
  /**
   * Le compte administrateur, créé au tout premier démarrage s'il n'y a
   * encore aucun compte. Le mot de passe ne sert qu'à cette création.
   */
  admin: { login: string; password: string; slug: string; name: string }
  /** Bibliothèque de quiz : fichier local (`file:...`) ou base Turso (`libsql://...`). */
  quizDbUrl: string
  quizDbToken?: string
  /** Le rythme du flux du QG (`ENVOI_DU_FLUX_MS`, deux secondes) : les tests le pressent. */
  fluxDuQgMs?: number
  /** Le pas des règles des alertes (`TOUR_DES_REGLES_MS`, une minute) : les tests le pressent. */
  reglesDuQgMs?: number
  /**
   * Le pas du point du matin (`TOUR_DU_POINT_MS`, une minute) ; null, il ne tourne pas : le banc ne le lance que pour
   * qui le demande — passé 8 h 40, il aurait écrit la mémoire du QG en fond au milieu des lectures qu'une épreuve compte.
   */
  pointDuMatinMs?: number | null
  /**
   * La page « Le serveur » relit la base au plus une fois la minute : les règles des alertes la lisent dès le
   * démarrage, et un rendu qui écrit sa semaine inventée ensuite la photographiait sans elle. Zéro : toujours relue.
   */
  santeGardeeMs?: number
  /** URL publique à mettre dans le QR code (prioritaire sur l'IP locale). */
  publicUrl?: string
  /**
   * Derrière le proxy d'un hébergeur : on lit l'adresse des clients dans
   * `x-forwarded-for`, et on n'accepte les connexions temps réel que depuis
   * la page servie par l'application.
   */
  online?: boolean
  /** Plafond d'invités par soirée, que même le réglage d'un espace ne dépasse pas. */
  maxPlayers?: number
  /**
   * Le nom de l'environnement quand ce n'est pas la production (« preprod »).
   * Il est posé dans la page, et le client en fait un bandeau permanent.
   * Absent en production : rien ne s'affiche, et rien ne pèse.
   */
  appEnv?: string
  /**
   * Le Cabinet de curiosités répond-il ici ? Absent : son drapeau le dit
   * (`cabinetOuvert`, `shared/cabinet/ouverture.ts`) — partout hors de la
   * production. Un test le ferme pour voir le serveur de la production : ni ses
   * routes, ni L'Explorateur, qui compte ses traversées gagnées.
   */
  cabinet?: boolean
  /**
   * Le puits du Sphinx existe-t-il ici ? Absent : sa porte de déploiement le dit (`puitsIci`, `shared/puits/ouverture.ts`) —
   * partout depuis que `PUITS_EN_PRODUCTION` est vrai (le 1er décembre 2026). Un test le ferme pour voir un serveur sans
   * puits, comme la production d'avant.
   */
  puits?: boolean
  /**
   * Le Filet du Cabinet se tire-t-il en deux temps — l'époque, puis la valeur ? Absent : son drapeau le dit
   * (`FILET_EN_DEUX_TEMPS`, `shared/cabinet/ouverture.ts`), partout pareil. Le banc le pose à faux : les fichiers qui
   * jouent le Filet d'avant par les routes tournent encore ; les épreuves du nouveau le passent à vrai.
   */
  filetEnDeuxTemps?: boolean
  /** Les délais du miroir de la soirée — les tests les resserrent, la production garde les siens. */
  miroir?: Omit<ReglagesMiroir, 'base'>
  /** Le client compilé. Les tests en donnent un de trois lignes : `client/dist` n'existe qu'après le build. */
  clientDist?: string
  /** L'heure du quiz du jour. Les tests la font passer minuit ; en ligne, celle du serveur. */
  horlogeDuJour?: () => number
  /** Le hasard du coffre de la semaine (`shared/tresor.ts`), dans [0, 1[ : les tests le fixent ; en ligne, `Math.random`. */
  hasardDuCoffre?: () => number
  /** Le hasard du cadeau de son compagnon (`shared/trouvailles.ts`), dans [0, 1[ : les tests le fixent ; en ligne, une graine par profil, compagnon et jour. */
  hasardDuCadeau?: () => number
  /** Le tirage d'une visite du Sphinx (`core/sphinx.ts`), dans [0, 1[, sur sa graine `profil|jour` : les tests le fixent ; en ligne, la graine seule. */
  tirageDuSphinx?: (graine: string) => number
  /**
   * Le rang d'un inscrit au tirage du soir des trois énigmes, le plus petit tiré d'abord (`core/sphinx.ts`,
   * `ordreDuTirage`) : les tests le fixent ; en ligne, une graine par manche, nuit et profil.
   */
  ordreDuTirageDuSphinx?: (profileId: string) => number
  /**
   * Le tirage de la difficile d'une manche neuve des trois énigmes, dans [0, 1[ (`core/sphinx.ts`,
   * `tirageDeLaDifficile`) : les tests le fixent ; en ligne, la graine du rang de la manche.
   */
  tirageDeLaDifficileDuSphinx?: (rang: number) => number
  /** La réserve des énigmes du Sphinx : les tests en posent une à eux ; en ligne, `server/content/sphinx/enigmes.json`. */
  enigmesDuSphinx?: readonly Enigme[]
  /**
   * Une phrase inventée que le Sphinx lit à la place de la légende de chaque Divin (`core/sphinx.ts`,
   * `phraseInventee`) : les épreuves et les photos des écrans (`rendu-sphinx.ts`) ne montrent jamais une vraie légende —
   * le propriétaire joue aussi. Jamais posée en ligne : `index.ts` ne la passe pas, et `sphinx-ecran.test.ts` y veille.
   */
  phraseInventeeDuSphinx?: string
  /**
   * Les trois énigmes du Sphinx (`core/troisEnigmes.ts`, le plan du 13 décembre 2026) : allumées en ligne
   * (`TROIS_ENIGMES_EN_LIGNE`) ; le banc les éteint d'office, pour les épreuves des visites seul à seul, et les
   * siennes les allument.
   */
  troisEnigmes?: boolean
  /**
   * Le jeton de la routine qui remplit la réserve du quiz du jour
   * (`RESERVE_TOKEN`, `quizDuJour.ts`). Absent : la porte n'existe pas, et
   * la réserve se remplit à la main.
   */
  jetonDeLaReserve?: string
  /**
   * La base de la campagne (`core/baseCampagne.ts`). Absente : celle du
   * dépôt, lue en fond peu après le démarrage. Les tests en donnent une
   * petite — ou de quoi la fabriquer, pour savoir quand elle se lit.
   */
  baseDeLaCampagne?: BaseDeLaCampagne | (() => BaseDeLaCampagne)
  /** Quand la base de la campagne se lit en fond, après le démarrage (`PRECHAUFFAGE_CAMPAGNE_MS`). */
  prechauffageCampagneMs?: number
  /**
   * Un profil qui ouvre son accueil ou l'expédition la fait lire tout de
   * suite, sans attendre ce délai. Le banc le ferme : ses épreuves comptent ce
   * que chaque requête lit, et un préchauffage parti en fond s'y mêlerait.
   */
  prechauffageAuProfil?: boolean
  /**
   * Combien de temps le journal des duels se croit à jour de ce qui s'écrit
   * sans ce serveur (`CampagneStore`, trente secondes d'office). Le banc le
   * met à 0 : ses épreuves écrivent des duels à la main, dans la base.
   */
  fraicheurDesDuelsMs?: number
  /**
   * Combien de temps ce qu'un accueil relit d'un joueur — ses épreuves
   * validées, ses bonnes réponses du quiz du jour — se garde entre deux
   * visites (`LECTURES_GARDEES_MS`, dix minutes d'office). Le banc le met à 0
   * : ses épreuves écrivent des séries et des réponses à la main, dans la base.
   */
  fraicheurDesLecturesMs?: number
  /**
   * Combien de temps la vue d'ensemble du QG se garde (`VUE_GARDEE_MS`, une
   * minute d'office). Le banc la met à 0 : ses épreuves jouent, puis relisent
   * la vue aussitôt.
   */
  vueDuQgGardeeMs?: number
  /**
   * Combien de temps un dépôt de la routine du matin attend le suivant avant
   * que la base qu'on joue ne le prenne (`PUBLICATION_DES_AJOUTS_MS`, dix
   * minutes d'office — tout de suite quand sa commande du jour est remplie).
   * Le banc le met à 0 : ses épreuves jouent ce qu'elles viennent de déposer.
   */
  publicationDesAjoutsMs?: number
  /**
   * Le rappel du soir du quiz du jour (`core/rappels.ts`) : les tests
   * regardent l'heure plus souvent, et ouvrent leur propre service de push,
   * sur la machine — en ligne, seuls ceux des navigateurs sont acceptés.
   */
  rappels?: { intervalleMs?: number; servicesDePush?: (url: URL) => boolean }
  /**
   * La veille des modes de jeu (`core/veille.ts`) : les tests avancent son
   * heure, et la font parler sans attendre les autres pannes. Les alertes du
   * QG prennent les services de push du rappel du soir.
   */
  veille?: ReglagesDeLaVeille
  /**
   * Le commit qui tourne, sept caractères (`RENDER_GIT_COMMIT` sur
   * l'hébergeur) : la production se promeut à la main, et rien ne disait
   * laquelle tournait.
   */
  version?: string
  /**
   * La page des mesures du service sur le tableau de bord de l'hébergeur
   * (`RENDER_SERVICE_ID`) : la page « Le serveur » du QG la propose, à côté
   * de ce que le serveur mesure de lui-même. Absente hors de l'hébergeur.
   */
  mesuresDeLHebergeur?: string
  /**
   * Garder les connexions vers la base permanente chaudes tant que des
   * joueurs jouent (`QUIZ_DB_KEEPWARM`, `core/connexions.ts`) : un `SELECT 1`
   * avant qu'une connexion ait trois secondes de calme. Une base en fichier
   * n'a rien à garder. Les tests donnent leur battement (`battre`) et
   * resserrent les délais.
   */
  connexionsChaudes?: boolean | (ReglagesDeLEntretien & { battre?: () => Promise<unknown> })
}

/** L'avance de la réserve du quiz du jour ne se relit pas plus souvent : `/healthz` se sonde toutes les quelques secondes. */
const RESERVE_RELUE_MS = 10 * 60_000

/**
 * La base de la campagne se lit en fond, ce délai après le démarrage : la
 * requête qui a réveillé l'hébergeur est servie d'abord. Lue à la première
 * série, elle faisait attendre 3,5 s le premier joueur de campagne après
 * chaque déploiement ou réveil, au dixième de cœur.
 */
const PRECHAUFFAGE_CAMPAGNE_MS = 20_000

/**
 * Le mot de passe d'amorçage quand `ADMIN_PASSWORD` n'est pas donné. Il est
 * écrit dans le dépôt : chez soi il dépanne, en ligne il ne crée rien.
 */
export const MOT_DE_PASSE_PAR_DEFAUT = 'demo'

/**
 * Un démarrage refusé pour une raison que l'hébergeur doit lire telle quelle :
 * le message dit quoi faire, la pile n'apprendrait rien de plus.
 */
export class DemarrageRefuse extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DemarrageRefuse'
  }
}

/** Première IP locale non interne — l'adresse que les téléphones doivent ouvrir. */
function lanAddress(): string | null {
  const all = Object.values(os.networkInterfaces())
    .flatMap(list => list ?? [])
    .filter(i => i.family === 'IPv4' && !i.internal)
  const score = (ip: string) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2)
  all.sort((a, b) => score(a.address) - score(b.address))
  return all[0]?.address ?? null
}

/** L'origine (schéma + hôte + port) d'une URL, ou null si elle est illisible. */
function originOf(url: string | undefined): string | null {
  if (!url) return null
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/**
 * En-têtes de durcissement. Le contenu ne vient que de l'application elle-même :
 * aucun script tiers, les deux polices et les photos sont servies ici (les
 * polices tombent sous `default-src 'self'`). Les styles en ligne sont ceux
 * que React pose sur les barres et les podiums. La politique de contenu
 * dépend de l'hôte demandé : voir `contentPolicy`.
 */
const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
}

/** Un hôte, et rien d'autre : un nom ou une IPv4, ou une IPv6 entre crochets, et un port. */
const HOST = /^(?:[a-z0-9.-]+|\[[0-9a-f:.]+\])(?::\d{1,5})?$/i

/**
 * La politique de contenu, pour l'hôte que la page a demandé.
 *
 * Le temps réel ne doit parler qu'à ce serveur-ci. `ws: wss:` l'autorisait
 * vers n'importe quel hôte : un script injecté un jour aurait pu envoyer la
 * soirée chez lui sans que la politique y trouve à redire. Mais l'adresse
 * change selon qui regarde — `localhost` pour l'écran commun, `192.168.…:3001`
 * pour les téléphones du wifi, l'adresse publique derrière le proxy de
 * l'hébergeur, en https donc en wss. On la reprend de l'en-tête `Host`, qui
 * est exactement l'hôte que la page va rappeler. `'self'` seul suffirait aux
 * navigateurs récents, qui l'étendent à ws et wss ; pas aux plus anciens, et
 * le téléphone d'un invité n'est pas toujours récent.
 *
 * `Host` vient du client : il ne décide que de la réponse faite à ce
 * client-là, et il n'entre dans la politique que s'il a la forme d'un hôte —
 * sinon `Host: x; script-src *` la réécrirait.
 *
 * `frame-ancestors 'none'` : aucune page n'a à encadrer l'application, et un
 * cadre invisible posé sur une page tierce ferait cliquer à l'insu de qui
 * regarde. Le cookie `SameSite=Lax` n'y voyagerait déjà pas, mais la page des
 * invités n'en a pas besoin.
 */
function contentPolicy(host: string | undefined): string {
  const realtime = host && HOST.test(host) ? ` ws://${host} wss://${host}` : ''
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    `connect-src 'self'${realtime}`,
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

/** Au-delà, une soirée qu'on n'a pas close n'est plus « en cours » pour `/profil`. */
const SOIREE_ACTIVE_MS = 12 * 3600_000

/** Les pages publiques d'un espace, telles que le client les route. */
const PUBLIC_PAGES = ['souvenir', 'stats', 'bilan', 'bilan/fiches']

/**
 * Des démarrages qui ne dépendent pas l'un de l'autre, menés de front. Tous
 * finissent avant qu'un échec remonte : rien n'écrit plus dans la base quand
 * le démarrage a échoué, et c'est la première panne qui se dit.
 */
async function deFront(...travaux: Promise<unknown>[]): Promise<void> {
  const issues = await Promise.allSettled(travaux)
  const panne = issues.find((i): i is PromiseRejectedResult => i.status === 'rejected')
  if (panne) throw panne.reason
}

/**
 * Une requête telle que les gels la nomment (`core/gels.ts`) : le modèle de
 * sa route, comme le relevé de l'heure (`GET /api/campagne/sentiers`) ; une
 * route d'API sans modèle, « hors route » ; une page ou un fichier sans le
 * sien, sans son adresse — elle peut porter un salon, un code.
 */
function quoiDeLaRequete(req: Request): string {
  const modele: unknown = req.route?.path
  if (typeof modele === 'string') return `${req.method} ${modele}`
  return req.path.startsWith('/api/') ? `${req.method} /api hors route` : `${req.method} page ou fichier`
}

export async function createQuizServer(opts: QuizServerOptions) {
  const debutDuDemarrage = Date.now()
  // Le relevé de l'heure part de zéro avec le serveur : un serveur d'avant,
  // dans le même processus — les tests —, n'a rien à lui léguer. Ce que le
  // démarrage coûte à Turso, en revanche, compte dans sa première heure.
  releve.remettreAZero()
  // Sa veille des modes de jeu aussi : les pannes d'avant, la base les lui rend (`AlertesDuQg.init`).
  veille.remettreAZero()
  veille.regler(opts.veille ?? {})
  const maxPlayersCeiling = opts.maxPlayers ?? MAX_PLAYERS_CEILING
  const app = express()
  const httpServer = createServer(app)
  // Les connexions ouvertes, que chaque relevé de charge lit (`Charge`).
  const connexionsOuvertes = compteurDeConnexions(httpServer)

  app.disable('x-powered-by')
  // L'analyseur de requête « étendu » d'Express repose sur `qs`, dont les
  // versions accessibles à Express 4 traînent deux failles de déni de service.
  // Aucune adresse de l'application ne lit de paramètre d'URL : l'analyseur
  // simple de Node suffit, et cette bibliothèque n'est plus jamais appelée.
  app.set('query parser', 'simple')
  // Un seul saut de proxy devant nous en ligne : c'est lui qui écrit la
  // dernière adresse de `x-forwarded-for`, celle qu'on lit.
  if (opts.online) app.set('trust proxy', 1)
  // Chaque requête servie, par la famille de son statut — les pages, les
  // fichiers, l'API —, heure par heure pour la page « Le serveur » du QG.
  // Pas `/healthz` : l'hébergeur et le réveil la sondent sans cesse, et ses
  // sondes noyaient les heures calmes.
  app.use((req, res, next) => {
    if (req.path !== '/healthz') res.on('finish', () => releve.requete(res.statusCode))
    next()
  })
  // Ce qui tourne, pour les gels (`core/gels.ts`) : chaque requête sous le
  // modèle de sa route, lu à sa fin — jamais son adresse, qui peut porter un
  // identifiant —, de son arrivée à sa réponse partie ou abandonnée.
  app.use((req, res, next) => {
    // Ni le flux du QG : ouvert des heures, il serait de chaque gel, sans y être pour rien — il n'écrit que toutes les deux secondes.
    if (req.path === '/healthz' || req.path === CHEMIN_DU_FLUX) return next()
    const fin = commencer(() => quoiDeLaRequete(req))
    res.once('finish', fin)
    res.once('close', fin)
    next()
  })
  // Le temps de chaque route d'API, sous son modèle : ce qu'un joueur attend,
  // mesuré là où Turso est vraiment loin — `/healthz` le dit (`core/pouls.ts`).
  app.use((req, res, next) => {
    if (!req.path.startsWith('/api/')) return next()
    // La mesure d'un téléphone (`POST /api/mesures`, le QG 2, lot 9) part quand sa page se cache : personne ne
    // l'attend, et elle ne lit rien de la base. Ni le ressenti des joueurs — ses quelques millisecondes y feraient
    // passer les vraies routes pour plus rapides —, ni l'entretien : chaque page quittée aurait gardé Turso chaud une minute.
    if (req.path === '/api/mesures') return next()
    // Un joueur est là : ses connexions vers la base restent chaudes une
    // minute (`core/connexions.ts`). Pas l'administrateur : un QG ouvert toute
    // la journée relit son direct toutes les dix secondes, sans Turso.
    if (!req.path.startsWith('/api/admin')) noterUneDemande()
    const debut = performance.now()
    res.on('finish', () => {
      const modele: unknown = req.route?.path
      if (typeof modele !== 'string') return
      // La veille des modes de jeu : un 5xx la fait guetter une panne, le reste — un refus compris — est une réponse (`core/veille.ts`).
      veille.noter(`${req.method} ${modele}`, res.statusCode < 500)
      // Qui joue à quoi, pour le direct du QG : un profil servi sur une route d'un mode y compte cinq minutes. Sa
      // session se lit en mémoire, sans rien glisser — la route l'a déjà fait ; seul leur nombre sort du relevé.
      const mode = res.statusCode < 400 ? modeDuDirect(`${req.method} ${modele}`) : null
      if (mode) {
        const jeton = readPlayerToken(req.header('cookie'))
        const profil = jeton ? profiles.profilDuJeton(jeton) : null
        if (profil) releve.direct.joueur(mode, profil)
      }
      // Une réponse qui s'écrit au fil du temps — le dévoilement de l'expédition, le flux du QG — dure ce qu'elle raconte : ce n'est pas une attente.
      if (res.locals.auFilDuTemps) return
      const ms = performance.now() - debut
      pouls.noterRoute(`${req.method} ${modele}`, ms)
      // Et heure par heure, pour la page « Le serveur » du QG — son statut avec : la table des routes compte leurs refus et leurs erreurs.
      releve.route(`${req.method} ${modele}`, ms, res.statusCode)
    })
    next()
  })
  // Le chemin d'un invité, du scan à la salle d'attente, pèse encore 320 Ko
  // de JS à nu, 106 Ko compressé — cinquante téléphones en 4G au moment du
  // scan font vite la différence. Les fichiers du paquet arrivent déjà
  // compressés (`core/precompresse.ts`), les pages publiques aussi
  // (`core/pages.ts`) : `compression()` ne compresse plus que le reste, et
  // laisse passer ce qui porte déjà son encodage.
  app.use(compression())
  app.use((req, res, next) => {
    res.set(SECURITY_HEADERS)
    res.set('Content-Security-Policy', contentPolicy(req.headers.host))
    next()
  })

  // Le temps réel n'accepte que les pages servies par l'application. Les
  // scripts de test et de charge n'envoient pas d'origine : ils passent. Chez
  // soi, sans URL publique, tout passe — l'écran commun peut être ouvert en
  // `localhost` pendant que les téléphones utilisent l'adresse du wifi.
  const allowedOrigin = opts.online ? originOf(opts.publicUrl) : null
  const io: IoServer = new Server(httpServer, {
    // Le battement de cœur : un ping toutes les 10 s, 8 s pour y répondre.
    // Une liaison morte se voit donc en 18 s au plus, des deux côtés — au
    // lieu de 45 s avec les réglages par défaut (25 + 20), mesurés à 43,6 s :
    // plus qu'une question entière, pendant laquelle un téléphone tombé du
    // wifi n'affichait rien et l'écran commun le comptait encore parmi les
    // présents. Huit secondes de grâce restent larges pour la 4G d'une salle
    // bondée. Le prix : un ping et un pong de quelques octets toutes les dix
    // secondes, soit ~300 octets avec les en-têtes TCP et TLS — pour 150
    // téléphones, 4,5 Ko/s côté serveur et 100 Ko par heure et par forfait.
    pingInterval: 10_000,
    pingTimeout: 8_000,
    cors: { origin: allowedOrigin ?? true },
    allowRequest: (req, callback) => {
      const origin = req.headers.origin
      const ok = !allowedOrigin || !origin || origin === allowedOrigin
      callback(ok ? null : 'origine refusée', ok)
    },
  })

  const db = initDb(opts.dbPath)

  // ── Le démarrage, dans l'ordre ──────────────────────────────────────────
  //
  // Les comptes d'abord : tout le reste est rangé par espace, et ce qui date
  // d'avant les espaces — bibliothèque, photos, archives, soirée en cours —
  // est rattaché à celui de l'administrateur, sans rien copier ni effacer.
  const auth = new AuthStore(opts.quizDbUrl, opts.quizDbToken)
  await auth.init()
  const hadAccounts = auth.count() > 0
  // Le mot de passe d'amorçage ne sert qu'à créer l'administrateur, sur une
  // base encore vide : c'est là, et seulement là, qu'il doit être un vrai.
  // Exigé à chaque démarrage, il empêchait la production de se réveiller une
  // fois la variable retirée — ce que la documentation demande de faire, et
  // sur l'offre gratuite chaque réveil est un démarrage.
  if (!hadAccounts && opts.online && (!opts.admin.password || opts.admin.password === MOT_DE_PASSE_PAR_DEFAUT)) {
    auth.close()
    db.close()
    throw new DemarrageRefuse(
      'ADMIN_PASSWORD manquant : la base n’a encore aucun compte, et en ligne l’administrateur ne se crée pas avec le mot de passe par défaut. ' +
        'Définis ADMIN_PASSWORD dans les variables du service ; une fois le compte créé, tu pourras la retirer.',
    )
  }
  const defaultSpace = await auth.ensureDefaultSpace(opts.admin)
  if (!hadAccounts) console.log(`[comptes] administrateur « ${opts.admin.login} » créé, espace « ${opts.admin.slug} »`)

  // Le disque d'un hébergeur gratuit est effacé à chaque redémarrage : les
  // soirées (invités, points, parties) sont donc recopiées dans la base
  // distante, et rechargées ici si la base locale est repartie vide. La base
  // locale fait foi : c'est d'elle qu'une resynchronisation relit un espace.
  const backup = new PartyBackup(opts.quizDbUrl, opts.quizDbToken, { ...opts.miroir, base: db })
  const restaurer = async () => {
    await backup.init(defaultSpace)
    const restored = await backup.restoreInto(db)
    if (restored.players > 0 || restored.teams > 0) {
      console.log(
        `[soirée] ${restored.players} invités, ${restored.teams} équipes, ${restored.scores} gains, ${restored.answers} réponses` +
          (restored.sessions > 0 ? ` et ${restored.sessions > 1 ? `${restored.sessions} parties` : 'la partie'} en cours` : '') +
          (restored.spaces > 1 ? ` (${restored.spaces} espaces)` : '') +
          ' rechargés après redémarrage',
      )
    }
    const stamped = stampLegacySpace(db, defaultSpace)
    if (stamped > 0) console.log(`[espaces] ${stamped} lignes d'avant les comptes rattachées à « ${opts.admin.slug} »`)
  }

  // Les profils des joueurs récurrents. Ils vivent dans la base permanente,
  // avec les comptes : un profil traverse les soirées et les animateurs, et la
  // base locale, elle, est vidée à chaque « Nouvelle soirée ».
  const profiles = new ProfileStore(opts.quizDbUrl, opts.quizDbToken)
  // Le quiz du jour, pour les profils : sa réserve, ses parties, ses nuits.
  const maintenantDuJour = opts.horlogeDuJour ?? Date.now
  const jour = new JourStore(opts.quizDbUrl, opts.quizDbToken, {
    profiles,
    maintenant: maintenantDuJour,
    ...(opts.fraicheurDesLecturesMs !== undefined && { fraicheurDesLecturesMs: opts.fraicheurDesLecturesMs }),
  })
  // Le Grand Prix (`core/grandPrix.ts`) : un jour, le fantôme d'un joueur à battre, à l'horloge du quiz du jour.
  const grandPrix = new GrandPrixStore(opts.quizDbUrl, opts.quizDbToken, { profiles, maintenant: maintenantDuJour })
  // Le bandeau rouge, les pages en maintenance et celles bientôt disponibles,
  // posés au QG : chaque page servie et chaque route qui commence une partie
  // les lisent en mémoire, testeurs compris.
  const maintenance = new Maintenance(opts.quizDbUrl, opts.quizDbToken, { maintenant: maintenantDuJour })
  // Son rappel du soir, aux téléphones qui l'ont demandé. Les services de push
  // veulent de quoi joindre qui les sollicite : l'adresse publique du serveur.
  // Le quiz du jour fermé — en maintenance, ou bientôt disponible —, il attend.
  const adressePublique = originOf(opts.publicUrl)
  const sujetDuPush = adressePublique?.startsWith('https://') ? adressePublique : 'mailto:fiestapp@example.com'
  const rappels = new RappelStore(opts.quizDbUrl, opts.quizDbToken, {
    profiles,
    jour,
    maintenant: maintenantDuJour,
    sujet: sujetDuPush,
    enPause: () => maintenance.estFermee('jour'),
    ...opts.rappels,
  })
  // Les alertes de panne sur le téléphone de l'administrateur : les clés du
  // rappel du soir, les mêmes services de push — lues à l'envoi, pas avant.
  const alertes = new AlertesDuQg(opts.quizDbUrl, opts.quizDbToken, {
    cles: () => rappels.clesDuServeur(),
    sujet: sujetDuPush,
    ...(opts.rappels?.servicesDePush && { servicesDePush: opts.rappels.servicesDePush }),
  })
  // Bibliothèque de quiz : le stockage permanent, séparé de la base jetable.
  const store = new QuizStore(opts.quizDbUrl, opts.quizDbToken)
  // Les programmes de soirée : celui de ce soir, par espace, est ce que la
  // console propose au lancement.
  const programmes = new ProgrammeStore(opts.quizDbUrl, opts.quizDbToken)
  // Les partages : les codes, et le catalogue du serveur.
  const partages = new PartageStore(opts.quizDbUrl, opts.quizDbToken)
  // Les codes des salons : six chiffres pour entrer chez quelqu'un.
  const salons = new SalonStore(opts.quizDbUrl, opts.quizDbToken)
  // La campagne solo : ses séries, tirées de sa base à elle (`core/baseCampagne.ts`),
  // loin de la réserve du quiz du jour.
  const campagne = new CampagneStore(opts.quizDbUrl, opts.quizDbToken, {
    maintenant: maintenantDuJour,
    ...(opts.baseDeLaCampagne && { base: opts.baseDeLaCampagne }),
    empreintesDuJour: () => jour.empreintes(),
    ecrireXp: (profileId, xp, jours) => profiles.ecrireXpDeCampagne(profileId, xp, jours),
    recompenses: profiles,
    ...(opts.fraicheurDesDuelsMs !== undefined && { fraicheurDesDuelsMs: opts.fraicheurDesDuelsMs }),
    ...(opts.fraicheurDesLecturesMs !== undefined && { fraicheurDesLecturesMs: opts.fraicheurDesLecturesMs }),
    ...(opts.publicationDesAjoutsMs !== undefined && { publicationDesAjoutsMs: opts.publicationDesAjoutsMs }),
  })
  // Le Cabinet de curiosités : il ne connaît la campagne que par sa porte, ses tables naissent dans son premier lot
  // (`REVEIL_DU_CABINET`) — pas d'`init` à lui —, et il lit l'heure de la campagne et le calendrier de ses fêtes.
  const cabinetEstOuvert = opts.cabinet ?? cabinetOuvert({ online: !!opts.online, env: opts.appEnv ?? 'production' })
  const cabinet = new CabinetStore(campagne.porte(), profiles, {
    maintenant: maintenantDuJour,
    calendrier: calendrierDuCabinet,
    filetEnDeuxTemps: opts.filetEnDeuxTemps ?? FILET_EN_DEUX_TEMPS,
  })
  // Ses traversées gagnées, que L'Explorateur compte, lues dans le lot des paliers de la campagne — là seulement où il
  // s'ouvre : fermé, il n'en compte aucune, sans une lecture de plus, et rien ne tombe (`montreParLeServeur`).
  // Le puits du Sphinx : ses tables naissent dans le même premier lot que celles du Cabinet (pas d'`init` à lui), et il
  // lit la base permanente par la porte de la campagne, à la même horloge que les autres magasins.
  const puitsEstIci = opts.puits ?? puitsIci({ online: !!opts.online, env: opts.appEnv ?? 'production' })
  const puits = new PuitsStore({ client: campagne.porte().client, maintenant: maintenantDuJour, profils: profiles })
  // L'Invasion : ses saisons et ses appels dans la base permanente, par la porte de la campagne ; ses assauts sont des
  // parties de la campagne, et sa carte se refait du journal des réponses en mémoire (`core/invasion.ts`).
  const invasion = new InvasionStore({
    porte: campagne.porte(),
    campagne,
    resistants: async ids =>
      new Map(
        (await profiles.byIds(ids)).flatMap(p => {
          if (!p) return []
          const plaque = profiles.plaqueDe(p)
          return [[p.id, { prenom: p.name, avatar: profiles.avatarPorte(p), ...apparenceDeLAvatar(profiles.apparenceDe(p)), ...(plaque ? { plaque } : {}) }] as const]
        }),
      ),
    butin: {
      ranger: (id, sous, cles, quand) => profiles.ranger(id, sous, cles, quand),
      deja: (id, cle) => (profiles.recompensesOf(id).get(cle) ?? 0) > 0,
      // Le Transfuge rejoint sa ligne rangée : une niche vide l'accueille, jamais à la place de celui qui y vit.
      offrirLeCompagnon: (id, quand) => profiles.offrirUnCompagnon(id, COMPAGNON_DE_L_INVASION, quand),
    },
    // Un masqué du classement ne prend pas de place dans un tableau d'honneur, comme dans toute liste de joueurs.
    masque: id => jour.estMasque(id),
    amisDe: id => campagne.amisDe(id),
    // Le renfort (le tampon des trois missions du jour) et l'assaut acheté, sous le verrou des achats des profils.
    achats: {
      assautsDuJourDe: (id, jour, depuis) => profiles.assautsDuJourDe(id, jour, depuis),
      acheterUnAssaut: (id, achat, lancer) => profiles.acheterUnAssaut(id, achat, lancer),
      soldeDe: (id, jour) => profiles.soldeDe(id, jour),
    },
  })
  if (cabinetEstOuvert) campagne.statsEnPlus = cabinet.statsEnPlus
  // La base prête — à la fin du préchauffage, après les dépôts de la routine, après une correction, un reclassement ou un
  // retrait du QG —, le Cabinet prépare ses tas en fond, avant que le premier départ ne les attende : le 5 novembre 2026,
  // 8,3 s pour le premier de la matinée ; le 6, 6,5 s pour le premier d'après la mise en ligne, et deux gels sous une
  // traversée après trois corrections du soir (`retours/2026-11-08/`). Un crochet de plus de sa porte ; ses seuls tas, la
  // campagne qui l'appelle ayant déjà refait sa base.
  if (cabinetEstOuvert) campagne.baseRenouvelee = () => cabinet.preparerSesTas()
  // Le Sphinx de l'accueil : ses visites vivent chez les profils (`profile_sphinx`) ; il lit les jours joués au quiz du
  // jour et en campagne, à l'horloge du quiz du jour.
  const sphinx = new Sphinx({
    profiles,
    jour,
    campagne,
    // Un masqué du classement ne paraît pas parmi ceux à qui demander des mots, comme dans toute liste de joueurs.
    masque: id => jour.estMasque(id),
    maintenant: maintenantDuJour,
    ...(opts.tirageDuSphinx && { tirage: opts.tirageDuSphinx }),
    ...(opts.ordreDuTirageDuSphinx && { ordreDuTirage: opts.ordreDuTirageDuSphinx }),
    ...(opts.tirageDeLaDifficileDuSphinx && { tirageDeLaDifficile: opts.tirageDeLaDifficileDuSphinx }),
    ...(opts.enigmesDuSphinx && { enigmes: opts.enigmesDuSphinx }),
    ...(opts.phraseInventeeDuSphinx && { phraseInventee: opts.phraseInventeeDuSphinx }),
    ...(opts.troisEnigmes !== undefined && { troisEnigmes: opts.troisEnigmes }),
  })
  // Le classement des collectionneurs : le relevé de tous en fond, gardé dans `meta`, et la fiche de chacun à sa visite —
  // il ne lit que ce que les trois magasins savent déjà dire, et le Cabinet par les trophées qu'il a rangés.
  const collectionneurs = new Collectionneurs({ profiles, campagne, jour }, { maintenant: maintenantDuJour })
  // Ce que vaut sa collection, sur sa carte — en soirée comme hors d'elle : de mémoire, au dernier relevé.
  profiles.resumeDuCollectionneur = id => collectionneurs.resume(id)
  // Un Divin qui descend se montre à tous (le 6 décembre 2026) : sa fiche se refait dans le relevé, la salle des Divins
  // le montre dès la visite suivante.
  profiles.divinDescendu = id => collectionneurs.refaireLaFiche(id)
  // L'historique des soirées vit avec la bibliothèque : c'est l'autre chose
  // qui doit survivre à tout.
  const archives = new ArchiveStore(opts.quizDbUrl, opts.quizDbToken)
  // Le journal des gestes de l'administrateur, que le QG relit : il raconte
  // ce qui a changé dans la base permanente, et vit avec elle.
  const gestes = new JournalDesGestes(opts.quizDbUrl, opts.quizDbToken, { maintenant: maintenantDuJour })
  // La santé du serveur sur sept jours, que la page « Le serveur » du QG relit :
  // dans la base permanente, la seule qui survive à un réveil.
  const plafonds = plafondsDuConteneur()
  const sante = new SanteDuServeur(opts.quizDbUrl, opts.quizDbToken, {
    plafonds,
    mesuresDeLHebergeur: opts.mesuresDeLHebergeur ?? null,
    ...(opts.santeGardeeMs !== undefined && { pageGardeeMs: opts.santeGardeeMs }),
  })
  // Le direct du QG, poussé toutes les deux secondes aux pages qui l'écoutent : en mémoire, rien vers Turso.
  const fluxDuQg = new FluxDuQg({ envoiMs: opts.fluxDuQgMs ?? ENVOI_DU_FLUX_MS, plafonds })
  // La mémoire du QG — la feuille de présence, les chiffres de chaque jour fini —, que la page des joueurs relit : dans
  // la base permanente, un reflet des journaux qui s'écrit une fois par jour fini. Les règles y lisent les heures
  // éveillées des jours que les démarrages gardés ne couvrent plus.
  const memoireDuQg = new MemoireDuQg(opts.quizDbUrl, opts.quizDbToken)
  // L'année des joueurs, leur rétrospective (le 7 décembre 2026) : rien en base à elle, rien au démarrage — le relevé de tous
  // ne se lit qu'à la première page ouverte, et se garde six heures au plus (`core/annee.ts`).
  let soldesGardes: { minuit: number; lus: ReturnType<typeof soldesDeTous> } | null = null
  const soldesDuJour = (): ReturnType<typeof soldesDeTous> => {
    const minuits = minuitsDeParis(maintenantDuJour(), 1)
    const minuit = minuits[minuits.length - 1]
    if (soldesGardes?.minuit === minuit) return soldesGardes.lus
    const lus = soldesDeTous({ profiles, jour, campagne })
    soldesGardes = { minuit, lus }
    // Une lecture qui tombe ne se garde pas : la suivante la refait.
    lus.catch(() => {
      if (soldesGardes?.lus === lus) soldesGardes = null
    })
    return lus
  }
  const annee = new AnneeStore(opts.quizDbUrl, opts.quizDbToken, {
    maintenant: maintenantDuJour,
    profils: profiles,
    fiches: (depuis, jusqua) => archives.soireesDepuis(depuis, { jusqua }),
    hote: spaceId => auth.byId(spaceId)?.name ?? null,
    duels: profileId => campagne.duelsRacontesDe(profileId),
    paliers: profileId => campagne.paliersDe(profileId),
    masque: profileId => jour.estMasque(profileId),
    // Le plus riche : les soldes de tous, aux règles de la circulation du QG — et comme elle, lus une fois par jour de
    // Paris (`soldesDuJour`) : c'est la lecture la plus lourde du serveur (chaque profil, toutes ses soirées, tout son quiz
    // du jour), et le relevé, refait toutes les six heures, l'aurait payée quatre fois par jour au quota de Turso.
    soldes: () => soldesDuJour(),
    base: () => campagne.baseDeLAnnee(),
  })
  // Les règles des alertes du QG (le QG 2, lot 8) : leurs réglages et leurs incidents dans la base permanente, jugées
  // chaque minute sur ce que le serveur sait déjà. Ce qu'elles lisent naît plus bas : elles ne lisent qu'une fois
  // le serveur ouvert (`regles.demarrer`). Hors de la production, la préproduction prend sa part des heures de
  // l'hébergeur d'office (`defautsDesSeuils`).
  const regles = new ReglesDuQg(opts.quizDbUrl, opts.quizDbToken, {
    tourMs: opts.reglesDuQgMs,
    production: (opts.appEnv ?? 'production') === 'production',
    // Un incident laissé ouvert par un serveur que l'hébergeur a endormi se referme à son extinction, pas au réveil.
    finDuGuetDAvant: async () => finDuGuetDAvant(await sante.demarrageDAvant(debutDuDemarrage), debutDuDemarrage),
    prevenir: m => {
      alertes.prevenir(m).catch(err => console.warn('[alertes] les téléphones du QG ne se lisent pas :', err instanceof Error ? err.message : err))
    },
    lire: lecteurDesAlertes({
      alertes: memoireMo => sante.alertes(memoireMo),
      // Les versions seules, sur la semaine gardée : elles calculaient toute la page (`retours/2026-11-04/performance-du-qg.md`).
      versions: () => sante.versions(),
      direct: releve.direct,
      miroir: () => backup.sante(),
      reserve: () => jour.avanceDeLaReserve(),
      rappel: () => rappels.bilan(),
      memoireMo: () => {
        try {
          return Math.round(process.memoryUsage().rss / 1024 / 1024)
        } catch {
          return null
        }
      },
      version: opts.version ?? null,
      demarreLe: debutDuDemarrage,
      // Une fois l'heure : la dernière sauvegarde, une ligne ; les heures de l'hébergeur, les démarrages gardés et le mois de la mémoire.
      sauvegarde: () => sante.derniereSauvegarde(),
      hebergeur: () =>
        heuresDeLHebergeur({
          demarrages: () => sante.demarragesGardes(),
          heuresDesJours: depuis => memoireDuQg.heuresDesJours(depuis),
          courant: sante.id,
          maintenant: Date.now(),
        }),
    }),
  })
  sante.reglerLesSeuils(() => regles.seuilsDuServeur())
  // L'audience qui tient la mémoire à jour, sur les mêmes journaux que la vue d'ensemble, à la même horloge — et, pour
  // chaque jour fini, ce que l'économie, l'historique et les démarrages en savent (la mémoire v2).
  const audience = audienceDuQg({
    memoire: memoireDuQg,
    profiles,
    jour,
    campagne,
    // Ses parties, là seulement où ses tables existent : ailleurs, la mémoire n'en lit rien.
    ...(puitsEstIci && { puits }),
    soireesEntre: (debut, fin, { jouees = false } = {}) => lesSoireesDepuis({ archives, db }, debut, { jusqua: fin, jouees }),
    premieresSoirees: ids => archives.premieresSoirees(ids),
    confettisEntre: async (debut, fin) => (await mouvementsEntre({ profiles, jour, campagne }, debut, fin)).mouvements,
    // Les démarrages se datent à l'horloge de la machine, celle de la santé du serveur.
    demarrages: async () => ({ demarrages: await sante.demarragesGardes(), maintenant: Date.now(), courant: sante.id }),
    maintenant: maintenantDuJour,
  })
  // Le point du matin (la revue d'expert du 4 novembre 2026, P1.4) : son passage écrit la mémoire de la veille, puis la
  // dit aux téléphones de l'administrateur, une fois par jour ; « Hier, en bref » au poste de commande la lit là.
  const pointDuMatin = new LePointDuMatin(opts.quizDbUrl, opts.quizDbToken, {
    reglage: () => regles.pointDuMatin(),
    dOffice: () => regles.pointDOffice,
    aJour: () => audience.aJour(),
    memoireAJour: () => audience.estAJour(),
    jours: async de => (await memoireDuQg.joursDepuis(de)).jours,
    incidents: (debut, fin) => regles.incidentsEntre(debut, fin),
    prevenir: m => alertes.prevenir(m),
    maintenant: maintenantDuJour,
    tourMs: opts.pointDuMatinMs,
  })

  // Le carnet des animateurs : les comptes et les quiz en mémoire, les soirées et les profils que l'audience garde.
  const animateurs = animateursDuQg({
    auth,
    audience,
    profiles,
    quizDesEspaces: () => store.quizDesEspaces(),
    quizPrets: spaceId => quizLibrary(spaceId).map(p => p.id),
    maintenant: maintenantDuJour,
  })
  // L'effet de ce que le QG envoie — une annonce, une affiche — et les repères de ses courbes : lus de la mémoire du QG,
  // du journal des gestes et des démarrages, une fois par jour pour ce qui est fini (`effetsDuQg.ts`).
  const effetsDuQg = new EffetsDuQg(opts.quizDbUrl, opts.quizDbToken, { memoire: memoireDuQg, audience, profiles, gestes, sante, maintenant: maintenantDuJour })

  /**
   * Deux écritures du même espace lancent deux relectures, qui reviennent
   * de Turso à leur rythme : la plus ancienne, arrivée la dernière, remettait
   * en mémoire la version d'avant la correction — et « Lancer » la jouait
   * jusqu'à l'écriture suivante. Chaque relecture prend un numéro, et seule
   * la dernière partie pose ce qu'elle a lu.
   */
  const derniereRelecture = () => {
    const tours = new Map<string, number>()
    return async <T>(spaceId: string, lire: () => Promise<T>, poser: (lu: T) => void) => {
      const tour = (tours.get(spaceId) ?? 0) + 1
      tours.set(spaceId, tour)
      const lu = await lire()
      if (tours.get(spaceId) === tour) poser(lu)
    }
  }
  const relireLaBibliotheque = derniereRelecture()
  /** Recharge la bibliothèque d'un espace — ou toutes, au démarrage. */
  const refreshLibrary = async (spaceId?: string) => {
    if (spaceId) return relireLaBibliotheque(spaceId, () => store.all(spaceId), quizzes => setQuizLibrary(spaceId, quizzes))
    for (const [id, quizzes] of await store.allBySpace()) setQuizLibrary(id, quizzes)
  }
  const relireLeProgramme = derniereRelecture()
  const refreshProgramme = async (spaceId?: string) => {
    if (spaceId) {
      return relireLeProgramme(spaceId, () => programmes.actif(spaceId), programme => {
        setProgramme(spaceId, programme)
        // Un quiz ajouté pendant le dernier podium : la soirée continue.
        registry.peek(spaceId)?.reconsidererCloture()
      })
    }
    for (const [id, programme] of await programmes.actifs()) setProgramme(id, programme)
  }

  // Le miroir et ces magasins ne dépendent que des comptes, pas l'un de
  // l'autre : ils s'ouvrent de front. L'un après l'autre, chaque réveil de
  // l'hébergeur attendait soixante allers-retours en série avant d'ouvrir
  // le port — trois secondes à 50 ms, pendant lesquelles le premier invité
  // qui scannait le QR regardait une page blanche.
  let imported = 0
  await deFront(
    restaurer(),
    profiles.init(),
    jour.init(),
    grandPrix.init(),
    invasion.init(),
    rappels.init(),
    (async () => {
      await store.init(defaultSpace)
      imported = await seedLibrary(store, defaultSpace)
      await refreshLibrary()
    })(),
    (async () => {
      await programmes.init()
      await refreshProgramme()
    })(),
    partages.init(),
    salons.init(),
    // Les tables du Cabinet de curiosités, sa colonne et son secret, dans le premier lot de la campagne : pas un aller-retour de plus au réveil.
    // Le puits y pose ses tables et y relit sa mémoire — ce que chacun y a gagné, qui l'a descellé, et les réponses que le QG a acceptées —,
    // sans un aller-retour de plus.
    campagne.init(
      puitsEstIci
        ? { ...REVEIL_DU_CABINET, tablesEnPlus: [...REVEIL_DU_CABINET.tablesEnPlus, ...TABLES_DU_PUITS], lecturesEnPlus: [puits.lectureDuReveil(), puits.lectureDeLOuvertureAuReveil(), puits.lectureDesAcceptees()] }
        : REVEIL_DU_CABINET,
    ),
    gestes.init(),
    sante.init(),
    memoireDuQg.init(),
    pointDuMatin.init(),
    // Les pannes qu'un serveur d'avant n'a pas vues se rétablir : la veille dira leur retour.
    alertes.init().then(heritees => veille.heriter(heritees)),
    // Les réglages des alertes et les incidents laissés ouverts par le serveur d'avant.
    regles.init(),
    maintenance.init(),
    (async () => {
      await archives.init(defaultSpace)
      // Le tirage d'un quiz choisit d'abord les questions jamais posées : il
      // lit ce que l'historique en sait, relu après chaque rangement.
      for (const [spaceId, memoire] of await archives.memoiresDeTous()) setQuestionsPosees(spaceId, dernieresFois(memoire))
    })(),
  )
  if (imported > 0) console.log(`[quiz] ${imported} quiz importés depuis server/content/quiz/`)
  // La carrière d'un profil compte son quiz du jour, pour ses paliers : le
  // quiz du jour dépend des profils, et se branche donc sur eux après coup.
  profiles.statsDuJour = id => jour.statsDuJour(id)
  // Les segments de la page des joueurs aussi : un suspendu n'en est d'aucun, une annonce ne le touche pas.
  profiles.suspensionChangee = () => {
    jour.suspensionChangee()
    audience.oublierLesProfils()
  }
  // Une soirée créditée ou retirée, un sablier acheté : sa série gardée se relit.
  profiles.serieChangee = id => jour.oublierLaSerie(id)
  // Le laurier du vainqueur d'hier, lu en mémoire à chaque diffusion — et le
  // champion du mois dernier, que l'écran commun salue à son entrée.
  profiles.laurierDe = id => jour.laureats().has(id)
  profiles.championDe = id => jour.champions(id)
  // Le laurier d'argent du défi de la semaine : ses vainqueurs, lus en
  // mémoire ; un profil masqué depuis le perd aussitôt.
  profiles.argentDe = id => campagne.vainqueursDuDefi().has(id) && !jour.estMasque(id)
  campagne.profils = profiles
  campagne.masque = id => jour.estMasque(id)
  // Ce que le quiz du jour et la campagne savent de lui : ses écussons et sa
  // précision, avec les soirées. Les catégories du quiz du jour ouvraient
  // aussi ses portraits : la reprise les relit une fois
  // (`core/repriseDesPortraits.ts`).
  profiles.savoirDuJour = id => jour.savoirDe(id)
  profiles.savoirDeCampagne = id => campagne.savoirDe(id)
  // Les mêmes, pour tous d'une lecture : la moyenne des joueurs que le radar de la carte pose à côté du sien.
  profiles.savoirsDuJourDeTous = () => jour.savoirsDeTous()
  profiles.savoirsDeCampagneDeTous = () => campagne.savoirsDeTous()
  // Les sentiers du savoir ouvrent ses portraits et ses titres de maître ;
  // ses vies achetées en confettis sont chez le profil, qui tient le solde.
  profiles.paliersDesSentiers = id => campagne.paliersDe(id)
  campagne.viesAchetees = id => profiles.viesAcheteesDe(id)
  campagne.viesAcheteesDepuis = depuis => profiles.viesAcheteesDepuis(depuis)
  campagne.achatsDeViesDepuis = depuis => profiles.achatsDeViesDepuis(depuis)
  // Ses bonnes réponses du quiz du jour lui valent des confettis, comme celles des soirées.
  profiles.justesDuJour = id => jour.justesDe(id)
  profiles.campagneDuProfil = id => campagne.duProfil(id)
  // Ce que le puits rapporte — ses confettis, sa profondeur sur sa carte, ses trophées —, lu de la mémoire du puits. Là où
  // il n'existe pas, rien n'est branché : ni un confetti, ni une page de trophées. Et tant qu'il est scellé, ses trophées
  // se taisent pour qui n'y a rien fait : il reste une surprise.
  if (puitsEstIci) {
    profiles.puitsDuProfil = id => puits.resumeDe(id)
    profiles.puitsOuvert = () => maintenance.etatDe('puits') !== 'bientot'
  }
  // Et celles qu'il donne en portant un compagnon le font grandir.
  profiles.compagnonsDuJour = id => jour.compagnonsDe(id)
  profiles.compagnonsDeCampagne = id => campagne.compagnonsDe(id)
  // Et le journal des duels dit s'il en a gagné un ce jour-là : ce que sa journée fait descendre se lit de tous ses modes.
  profiles.duelGagneLe = (id, jour) => campagne.duelGagneLe(id, jour)
  // Ses paliers de campagne, pour les jauges de sa page ; son calendrier du quiz du jour.
  profiles.statsDeCampagne = id => campagne.statsDe(id)
  // L'Explorateur ne se cite que là où le Cabinet s'ouvre, comme il ne s'y gagne que là — sauf à ses détenteurs, qui
  // l'ont gagné au niveau d'explorateur, en production aussi : ils le gardent cité partout.
  profiles.cabinet = cabinetEstOuvert
  // Sa ligue des duels, sur sa carte.
  profiles.duelsDe = id => campagne.coteDe(id)
  // Sa bordure de ligue, que la salle lit de mémoire à chaque diffusion :
  // relue en fond quand il entre dans une soirée.
  profiles.borduresDe = id => campagne.borduresEnMemoire(id)
  profiles.connaitreSesBordures = id => campagne.connaitreLesBordures(id)
  profiles.moisDuJour = () => jour.aujourdhui()
  // Le thème du jour de qui porte ses thèmes au fil des jours change au minuit de cette horloge-là.
  profiles.jourDeParis = () => jour.aujourdhui()
  profiles.joursDuMois = id => jour.joursDuMois(id)
  // Le quiz du jour ne pose rien que la campagne ait déjà, ni l'inverse : branché
  // après l'amorce de la réserve, qui n'a pas à lire la base.
  jour.dansLaCampagne = empreinte => campagne.dansLaBase(empreinte)
  // Un seul profil : chaque compte d'animateur d'avant reçoit le sien, une
  // fois (`auth/profilUnique.ts`). Une base neuve n'a rien d'avant.
  const unique = await adopterLesComptes(auth, profiles, !hadAccounts)
  if (unique.adoptes.length > 0) console.log(`[profils] ${unique.adoptes.length} compte(s) d'animateur rattaché(s) à un profil neuf`)
  if (unique.laisses.length > 0) {
    console.log(`[profils] ${unique.laisses.length} compte(s) laissé(s) sans profil — identifiant déjà pris : à rattacher dans « Les salons »`)
  }
  const relireLaMemoire = derniereRelecture()
  archives.surEcriture(spaceId => {
    relireLaMemoire(spaceId, () => archives.memoire(spaceId), memoire => setQuestionsPosees(spaceId, dernieresFois(memoire))).catch(e =>
      console.error('[historique] mémoire des quiz :', e),
    )
  })

  // L'expérience se relit avec le barème du jour : une fois, au premier
  // démarrage qui le change. Les soirées en cours — celles que le disque ou
  // le miroir viennent de rendre — n'ont pas fini de se jouer : elles se
  // recréditeront à leur prochain quiz.
  const enCours = new Set(
    (db.prepare('SELECT space_id, id FROM soiree').all() as { space_id: string; id: string }[]).map(r =>
      cleDeSoiree(r.space_id, r.id),
    ),
  )
  const debutDuRecalcul = Date.now()
  const recalcul = await recalculerHistorique({ profiles, archives, enCours })
  if (recalcul) {
    console.log(
      `[profils] expérience recalculée au barème du jour : ${recalcul.soirees} soirées relues, ` +
        `${recalcul.lignes} lignes revalorisées, ${recalcul.profils} profils, en ${Date.now() - debutDuRecalcul} ms`,
    )
  }
  // Les missions d'étoiles des jours passés, faites d'une partie finie (le 31
  // octobre 2026), puis le coffre de compensation à chacun : une fois chacun,
  // après le recalcul — la ligne `#missions` qu'ils réécrivent n'y repasse pas.
  await rattraperLesEtoiles(profiles, maintenantDuJour())
  await profiles.offrirLaCompensation(maintenantDuJour())
  // Les énigmes du Sphinx que le propriétaire a déjà vues comptent pour vues sur le profil de l'administrateur, une fois
  // (son drapeau) — sans profil tenu par le compte d'administration, rien ne se lit ni ne s'écrit.
  await sphinx.compterLesVuesDuProprietaire(auth.list().flatMap(a => (a.role === 'admin' && a.profileId ? [a.profileId] : [])))
  // Les avatars du savoir se gagnent sur les sentiers : chacun garde ce qu'il
  // avait, en paliers — une fois, après le recalcul, qui a relu les soirées
  // dont il compte les bonnes réponses.
  const reprise = await reprendreLesPortraits({ profiles, campagne }, !hadAccounts)
  if (reprise && reprise.profils > 0) {
    console.log(
      `[sentiers] ${reprise.portraits} portrait(s) de ${reprise.profils} profil(s) repris en paliers` +
        (reprise.otes > 0 ? ` ; ${reprise.otes} portrait(s) porté(s) qu'ils n'avaient plus, ôté(s)` : ''),
    )
  }

  // Le quiz du jour relit ses jours passés avec les règles du jour, une fois
  // par version : ce que la nuit, la partie et le mois auraient décerné
  // (`relireLesJours`) — les lauriers d'avant, les pages du calendrier…
  const debutDesJours = Date.now()
  const jours = await jour.relireLesJours()
  if (jours) console.log(`[jour] ${jours.jours} jour(s) relu(s), ${jours.profils} profil(s), en ${Date.now() - debutDesJours} ms`)
  // La campagne aussi : les hauts faits de ses séries passées, ses paliers.
  const series = await campagne.relireLesSeries()
  if (series) console.log(`[campagne] ${series.series} série(s) relue(s), ${series.profils} profil(s)`)
  // Et ses épreuves : les trophées des sentiers, à qui les avait déjà gagnés.
  const epreuves = await campagne.relireLesEpreuves()
  if (epreuves) console.log(`[sentiers] ${epreuves.epreuves} épreuve(s) relue(s), ${epreuves.profils} profil(s)`)
  // Et ses parcours de thème : leurs trois pistes, à qui en avait déjà accompli (le 28 novembre 2026).
  const parcours = await campagne.relireLesParcours()
  if (parcours) console.log(`[parcours] ${parcours.profils} profil(s) relu(s)`)
  // Les défis de tes cartes (le 1er novembre 2026), les exploits et les pistes du Cabinet (le 4) : ce que les traversées
  // avaient déjà tenu se range, une fois par version de leurs règles (`VERSION_DES_DEFIS`) — là où le Cabinet s'ouvre.
  if (cabinetEstOuvert) {
    const defis = await cabinet.relireLesDefis()
    if (defis) console.log(`[cabinet] défis, exploits et pistes : ${defis.traversees} traversée(s) relue(s), ${defis.profils} profil(s)`)
  }
  // Le barème du solo (le 6 octobre 2026) : ce qui s'est déjà joué au quiz
  // du jour et en campagne se recompte au barème du jour, une fois, et les
  // niveaux gelés de l'ancienne courbe se rattrapent (`core/baremeDuSolo.ts`).
  const solo = await appliquerLeBaremeDuSolo({ profiles, jour, campagne }, !hadAccounts)
  if (solo && hadAccounts) {
    console.log(
      `[profils] barème du solo : ${solo.jour} joueur(s) du quiz du jour, ${solo.campagne} de la campagne, ` +
        `${solo.paliers} ligne(s) de paliers, ${solo.rattrapes} niveau(x) gelé(s) rattrapé(s), ${solo.legendes} palier(s) de La Légende`,
    )
  }

  let boundPort = opts.port
  const wifi = process.env.WIFI_SSID
    ? { ssid: process.env.WIFI_SSID, pass: process.env.WIFI_PASS ?? '' }
    : null

  // Les espaces dont la soirée est en train de se clore : elle compte déjà
  // pour close dans les paliers des autres (`soireesEnCoursAilleurs`) — et
  // dans ceux que décernent le quiz du jour et le défi (`soireesEnCours`).
  const cloturesEnCours = new Set<string>()
  // La réserve d'inscriptions des invités, par adresse et par espace — de
  // quoi en compter les refus (`mesure()`). Avant les espaces : toute clôture
  // la mesure, celle qu'un espace lance de lui-même comprise.
  const inscriptions = new ReserveDInscriptions()
  // Une soirée par espace, réveillée à la première connexion ; celles dont
  // une partie était en cours à l'extinction repartent tout de suite.
  const registry = new SpaceRegistry({
    db,
    io,
    backup,
    archives,
    auth,
    profiles,
    wifi,
    baseUrl: () => {
      if (opts.publicUrl) return opts.publicUrl.replace(/\/+$/, '')
      const ip = lanAddress()
      return ip ? `http://${ip}:${boundPort}` : null
    },
    maxPlayersCeiling,
    cloturesEnCours,
    jour,
    salons,
    clore: rt => cloreLaSoiree(rt, { auth, inscriptions }),
  })
  // L'Éclat tiré au quiz du jour ou au défi fait tomber La Pluie d'Éclats
  // sans compter ceux des soirées qui se jouent encore : un essai effacé
  // ensuite aurait laissé le palier sans son Éclat.
  profiles.soireesEnCours = () =>
    new Set(
      (db.prepare('SELECT space_id, id FROM soiree').all() as { space_id: string; id: string }[])
        .filter(r => !cloturesEnCours.has(r.space_id))
        .map(r => cleDeSoiree(r.space_id, r.id)),
    )
  // Un laurier qui change de tête — la nuit close, un profil masqué, le
  // défi de la semaine clos — se voit dans la salle où il joue sans attendre
  // la diffusion suivante.
  const laurierChange = (profileId: string) => {
    for (const rt of registry.all()) {
      if (!rt.party.findByProfile(profileId)) continue
      rt.broadcastSnapshot()
      // Les lignes d'un podium, d'une estimation portent aussi le laurier
      // (`distinctions`) : un podium laissé à l'écran gardait ceux de la
      // veille jusqu'à la diffusion suivante de la partie.
      rt.engine.rafraichirVues()
    }
  }
  jour.laurierChange = laurierChange
  campagne.laurierChange = laurierChange
  // Sa bordure de ligue, arrivée ou sertie d'un cran de plus, se voit dans la
  // salle où il joue : par l'instantané seul, regroupé. Toute une salle qui
  // revient d'un redémarrage reçoit les siennes ensemble, et recalculer
  // toutes les vues à chacune coûterait plus que ce qu'un podium gagne à la
  // montrer avant sa phase suivante.
  campagne.bordureChange = profileId => {
    for (const rt of registry.all()) if (rt.party.findByProfile(profileId)) rt.broadcastSnapshot()
  }
  // Une question attend ses réponses, dans un espace ou un autre — son
  // chronomètre court, il ne court plus en pause : le travail de fond de la
  // campagne la laisse passer (`laisserPasserLaSalle`).
  campagne.salleEnJeu = () => registry.all().some(rt => rt.engine.phase() === 'question' && rt.engine.chronometreArme())
  // Le relevé des collectionneurs aussi : personne ne l'attend.
  collectionneurs.salleEnJeu = campagne.salleEnJeu
  const woken = registry.wakeRunning()
  if (woken > 0) console.log(`[espaces] ${woken} partie${woken > 1 ? 's' : ''} en cours reprise${woken > 1 ? 's' : ''}`)

  wireSockets(io, { registry, auth, profiles, trustProxy: !!opts.online, inscriptions })

  /**
   * Supprime un compte et tout ce qu'il a laissé. L'ordre compte : d'abord
   * ce qui vit (sessions, connexions, soirée en mémoire), puis le disque
   * local, le miroir distant, l'historique et la bibliothèque, et le compte
   * en tout dernier — si une écriture distante échoue en route, il reste un
   * compte désactivé sur lequel réessayer, pas des données sans maître.
   */
  const removeAccount = async (accountId: string, { reprendre = false }: { reprendre?: boolean } = {}) => {
    const login = auth.byId(accountId)?.login ?? accountId
    // Les écrans communs tombent avec les sessions ; les téléphones oublient
    // leur invité, puis sont coupés — ils se reconnectent et apprennent que
    // l'adresse ne mène plus nulle part.
    await auth.revokeAllSessions(accountId)
    io.to(`space:${accountId}`).emit('player:removed')
    io.in(`space:${accountId}`).disconnectSockets(true)
    registry.drop(accountId)
    clearQuizLibrary(accountId)
    wipeSpace(db, accountId)
    await backup.settle()
    await backup.forSpace(accountId).reset()
    // Avant l'historique : une panne en route laisse le compte, et un second
    // essai retrouve ce qu'il reste à reprendre dans les lignes des profils.
    const reprises = reprendre ? await profiles.retirerEspace(accountId) : 0
    const soirees = await archives.removeSpace(accountId)
    await programmes.removeSpace(accountId)
    await partages.removeSpace(accountId)
    await salons.removeSpace(accountId)
    const { quizzes, images } = await store.removeSpace(accountId)
    await auth.remove(accountId)
    // Une page publique lue pendant le ménage a pu réveiller la soirée.
    registry.drop(accountId)
    console.log(
      `[comptes] compte « ${login} » supprimé : ${quizzes} quiz, ${images} photos, ${soirees} soirées archivées` +
        (reprendre ? ` — ce que ${reprises} soirée${reprises > 1 ? 's' : ''} avai${reprises > 1 ? 'ent' : 't'} crédité, repris aux joueurs` : ''),
    )
  }

  /**
   * Supprime un profil (`/admin`, « Les profils ») — les refus sont dans la
   * route (`profilsAdmin.ts`). L'ordre compte, comme pour un compte : d'abord
   * ce qui vit (ses sessions de joueur, les consoles qu'il a ouvertes), puis
   * l'espace qu'il tenait — détaché, jamais supprimé : son salon, ses quiz et
   * les souvenirs des soirées qu'on y a jouées restent, et l'administrateur
   * le supprime à part s'il le veut —, le quiz du jour, le Cabinet de
   * curiosités, la campagne, et sa fiche en tout dernier : une écriture qui échoue en route laisse un profil
   * sur lequel réessayer, pas des lignes sans maître. Ce que ses soirées ont
   * rapporté aux autres joueurs leur reste.
   */
  const supprimerProfil = async (profileId: string): Promise<{ salon: 'detache' | null }> => {
    const login = (await profiles.byId(profileId))?.login ?? profileId
    await profiles.revokeAll(profileId)
    await auth.revokeProfileSessions(profileId)
    const salon = auth.byProfile(profileId)
    if (salon) await auth.linkProfile(salon.id, null)
    await jour.oublierProfil(profileId)
    await grandPrix.oublierProfil(profileId)
    await invasion.oublierProfil(profileId)
    await rappels.oublierProfil(profileId)
    // Le Cabinet avant la campagne : ses gestes se trouvent par les séries du profil, que la campagne efface.
    await cabinet.oublierProfil(profileId)
    // Ses parties du puits et son résumé.
    if (puitsEstIci) await puits.oublierProfil(profileId)
    await campagne.oublierProfil(profileId)
    // Les pages bientôt disponibles qu'il testait (`core/maintenance.ts`).
    await maintenance.oublierProfil(profileId)
    // Sa feuille de présence au QG (`qg_presences`) : les chiffres des jours, sans un nom, restent.
    await audience.oublierProfil(profileId)
    await profiles.supprimer(profileId)
    // Ses visites du Sphinx sont parties avec lui : les mots de tous se relisent, sans les siens.
    sphinx.oublier()
    // Son année gardée aussi : le relevé de tous, des comptes, se refait de lui-même.
    annee.oublierProfil(profileId)
    console.log(`[profils] profil « ${login} » supprimé` + (salon ? `, détaché de « ${salon.login} »` : ''))
    return { salon: salon ? 'detache' : null }
  }

  // Filet de sécurité : un client qui aurait silencieusement raté une diffusion
  // se répare tout seul. Toutes les cinq minutes suffisent — une reconnexion
  // reçoit de toute façon un classement frais, et le dédoublonnage rendait
  // l'ancien rythme de 30 secondes aussi inutile que coûteux.
  // Chaque relevé de charge porte aussi les invités connectés, les connexions
  // ouvertes et les clients du temps réel : la page « Le serveur » du QG les
  // montre à côté.
  const charge = new Charge(undefined, {
    invites: () => registry.all().reduce((n, rt) => n + rt.party.connectedPlayerIds().length, 0),
    connexions: connexionsOuvertes,
    tempsReel: () => io.engine.clientsCount,
  })
  const resync = setInterval(() => {
    for (const runtime of registry.all()) runtime.sendSnapshot(true)
  }, 300_000)

  // Point de santé : sert au service de réveil (l'hébergeur gratuit endort
  // l'application sans trafic) et aux mesures de charge. Rien par espace.
  //
  // Le miroir y dit sa santé — écritures en attente, échecs, depuis quand,
  // dernier succès —, tous espaces confondus : on jouait une soirée entière
  // avec lui en panne sans que rien ne le montre, et tout se perdait au
  // réveil. Mais `ok` reste vrai, et la réponse un 200 : Render redémarre
  // une instance dont la santé échoue, et un redémarrage, c'est le disque
  // effacé — la file et tout ce qu'elle attendait d'envoyer avec.
  //
  // Et la charge, pour savoir si le serveur tient (`core/pouls.ts`) : tout
  // agrégé, sans un nom ni une adresse — la route est publique —, et lu sans
  // parcourir aucun journal. `spaces` compte les espaces chargés depuis le
  // démarrage, `quizzes` les parties ouvertes, podium compris : gardés tels
  // quels pour qui les lit déjà ; `espacesActifs` et `quizEnCours` disent ce
  // qui vit vraiment — « puis-je déployer ? ».
  /**
   * L'avance de la réserve du quiz du jour et son dernier apport, pour un
   * coup d'œil avant une soirée : la réserve qui s'épuise, la routine qui ne
   * dépose plus. Relue en arrière-plan, au plus toutes les dix minutes —
   * `/healthz` répond avec ce qu'il a, sans attendre la base ni rien dire
   * d'une question.
   */
  const reserve: { lueLe: number; enRoute: boolean; etat: { joursDAvance: number; dernierApport: number | null } | null } = {
    lueLe: 0,
    enRoute: false,
    etat: null,
  }
  const reserveDuJour = () => {
    if (!reserve.enRoute && Date.now() - reserve.lueLe > RESERVE_RELUE_MS) {
      reserve.enRoute = true
      jour
        .etatDeLaReserve()
        .then(e => {
          reserve.etat = { joursDAvance: e.joursDAvance, dernierApport: e.apports[0]?.quand ?? null }
          reserve.lueLe = Date.now()
        })
        .catch(e => console.error('[healthz] la réserve du quiz du jour ne se lit pas :', e))
        .finally(() => {
          reserve.enRoute = false
        })
    }
    return reserve.etat
  }

  app.get('/healthz', (_req, res) => {
    // Ce qui répond toujours ; chaque mesure, ensuite, sous son propre
    // filet. Sous `ulimit -n 64`, `process.memoryUsage()` lève EMFILE : une
    // mesure qui tombe ne doit pas faire tomber la réponse, ni l'instance.
    const corps: Record<string, unknown> = {
      ok: true,
      env: opts.appEnv ?? 'production',
      version: opts.version ?? null,
      uptime: Math.round(process.uptime()),
    }
    const mesurer = (nom: string, mesure: () => Record<string, unknown>) => {
      try {
        Object.assign(corps, mesure())
      } catch (e) {
        console.error(`[healthz] la mesure « ${nom} » a échoué :`, e)
      }
    }
    mesurer('espaces', () => {
      const runtimes = registry.all()
      let joueurs = 0
      let actifs = 0
      let enCours = 0
      let podiums = 0
      for (const rt of runtimes) {
        const connectes = rt.party.connectedPlayerIds().length
        const phase = rt.engine.summary() ? rt.engine.phase() : null
        joueurs += connectes
        if (connectes > 0 || phase) actifs++
        if (phase === 'finished') podiums++
        else if (phase) enCours++
      }
      return {
        spaces: runtimes.length,
        players: joueurs,
        quizzes: runtimes.filter(rt => rt.engine.summary()).length,
        espacesActifs: actifs,
        quizEnCours: enCours,
        podiumsAffiches: podiums,
      }
    })
    // Le plafond d'invités de chaque soirée, que même le réglage d'un espace
    // ne dépasse pas (`MAX_PLAYERS`) : le seul garde-fou contre la salle de
    // 300 qui fait céder le dixième de cœur. Il borne chaque espace, pas
    // leur somme.
    corps.maxPlayers = maxPlayersCeiling
    mesurer('mémoire', () => {
      const memoire = process.memoryUsage()
      // Comment V8 ramasse ses miettes, et le tas qu'il s'accorde : la commande
      // de démarrage les règle — pour voir qu'elle a pris (`ramasseMiettes`).
      const { unFil, reducteur, tasMaxMo } = ramasseMiettes()
      return {
        rssMo: Math.round(memoire.rss / 1024 / 1024),
        memoire: { tasMo: Math.round(memoire.heapUsed / 1024 / 1024), tasMaxMo, ramasseMiettes: { unFil, reducteur }, connexions: io.engine.clientsCount },
      }
    })
    mesurer('charge', () => ({ charge: charge.lire() }))
    mesurer('pages', () => {
      const calculs = pouls.pagesCalculees.lire()
      return {
        pages: {
          calculs: pouls.calculsDePage,
          parMin: pouls.pagesServies.lire().n,
          calculsParMin: calculs.n,
          p95Ms: calculs.p95,
          maxMs: calculs.max,
          ...pages.etat(),
        },
      }
    })
    mesurer('inscriptions', () => ({ inscriptions: pouls.inscriptions() }))
    mesurer('réponses', () => ({ reponses: { tropTardParMin: pouls.tropTard.lire().n } }))
    mesurer('miroir', () => {
      const miroir = pouls.miroir.lire()
      return { miroir: { ...backup.sante(), latenceP95Ms: miroir.p95, latenceMaxMs: miroir.max, envoisParMin: miroir.n } }
    })
    mesurer('jour', () => ({ jour: reserveDuJour() }))
    // Ce que la routine du matin a déposé dans la base de la campagne : une
    // routine qui ne tourne plus se voit à sa date. Et le modèle du savoir,
    // qu'Automate lit : quand il s'est ajusté, sur combien, en combien de temps.
    mesurer('campagne', () => ({ campagne: { ...campagne.santeDeLaBase(), savoir: campagne.santeDuSavoir() } }))
    // La dernière tournée du rappel du soir : combien sont partis, combien
    // ont échoué — un service de push qui refuse tout se voit ici.
    mesurer('rappels', () => ({ rappels: rappels.bilan() }))
    mesurer('base', () => {
      const base = pouls.base.lireAvecMediane()
      return {
        base: {
          allersRetoursParMin: base.n,
          p50Ms: base.p50,
          p95Ms: base.p95,
          maxMs: base.max,
          // Ce que coûtent ses connexions (`core/connexions.ts`) : une neuve par
          // aller-retour, c'est une poignée de main à chacun ; la garde de
          // Node, et le délai que la base annonce, qu'undici lui préfère ;
          // l'entretien qui les garde chaudes, null s'il ne tourne pas — pour
          // voir que `QUIZ_DB_KEEPWARM` a pris.
          connexions: {
            ouvertesParMin: pouls.connexions.lire().n,
            refermeesParLaBaseParMin: pouls.refermeesParLaBase.lire().n,
            echecsParMin: pouls.echecsDeLaBase.lire().n,
            gardeMs: GARDE_DE_NODE_MS,
            gardeAnnonceeMs: gardeAnnoncee(),
            // Par où passent ses allers-retours (`QUIZ_DB_TRANSPORT`), et qui les parle (`QUIZ_DB_CLIENT`) : pour voir qu'ils ont pris.
            transport: transportDeLaBase(),
            client: clientDeLaBase(),
            chaudes: connexionsGardeesChaudes()
              ? {
                  battementsParMin: pouls.battements.lire().n,
                  tombesParMin: pouls.battementsTombes.lire().n,
                  ouvertesParMin: pouls.ouvertesParUnBattement.lire().n,
                }
              : null,
            // La patience (`QUIZ_DB_PATIENCE_MS`), null sans elle — le transport léger seul : les allers-retours qui ont
            // attendu une connexion gardée, et ceux que la patience passée a lassés.
            patience:
              transportDeLaBase() === 'leger' && patienceDeLaBase() > 0
                ? { ms: patienceDeLaBase(), attentesParMin: pouls.attentesDUneConnexion.lire().n, lasseesParMin: pouls.attentesLassees.lire().n }
                : null,
          },
        },
      }
    })
    mesurer('routes', () => ({ routes: pouls.lireRoutes() }))
    res.json(corps)
  })

  // ── Les pages publiques d'un espace : souvenir, bilan, historique ──
  //
  // Publiques, comme avant les comptes : ce sont des pages à partager aux
  // invités, pas des outils d'animation. L'espace est dans l'adresse ; un
  // nom inconnu vaut « introuvable », sans plus de détail.

  interface SpaceLocals {
    account: AccountRec
  }
  const withSpace = (req: Request, res: Response, next: NextFunction) => {
    const account = auth.bySlug(req.params.slug)
    if (!account) return res.status(404).json({ error: 'Soirée introuvable' })
    ;(res.locals as SpaceLocals).account = account
    next()
  }
  const spaceOf = (res: Response) => (res.locals as SpaceLocals).account

  app.get('/s/:slug/space.json', withSpace, (_req, res) => res.json(auth.publicSpace(spaceOf(res))))
  // L'entrée d'un invité, avant sa liaison temps réel : ce que `party:watch`
  // lui dirait, préchargé avec la page (`EntreeDeDepart`, `shared/depart.ts`)
  // — l'écran d'entrée paraît dès son code arrivé, la liaison s'ouvrant
  // derrière. Le profil du cookie la rend propre à chaque téléphone : rien ne
  // la garde en route. Un espace fermé n'y existe pas plus qu'à `party:watch`.
  app.get('/s/:slug/entree.json', withSpace, (req, res) => {
    res.set('Cache-Control', 'no-store')
    const account = spaceOf(res)
    if (account.disabledAt) return res.status(404).json({ error: 'Soirée introuvable' })
    const jeton = readPlayerToken(req.header('cookie'))
    ;(jeton ? profiles.bySession(jeton) : Promise.resolve(null))
      .catch(() => null)
      .then(profil => {
        const entree: EntreeDeDepart = {
          snapshot: registry.get(account.id).buildSnapshot(false),
          ...(profil && { profile: profiles.toPublic(profil) }),
        }
        res.json(entree)
      })
      .catch((e: unknown) => repondreErreur(req, res, e))
  })
  // Entre deux soirées, ces pages n'avaient plus rien à montrer : la clôture
  // efface la soirée en cours, et l'invité qui rouvrait le lendemain le
  // souvenir scanné au podium lisait « La soirée n'a pas encore commencé ».
  // Tant que la suivante n'a rien joué, elles désignent la dernière soirée
  // close (`derniere`), et la page la montre à sa place. Une base distante
  // muette ne prive que de ce lien : la soirée en cours, elle, se lit en
  // local, et s'affiche quand même.
  const avecLaDerniere = async <T extends object>(
    account: AccountRec,
    sorte: 'recap' | 'bilan',
    page: T,
    provisoire: () => void,
  ): Promise<T & { derniere?: DerniereSoiree }> => {
    const derniere = await registry.get(account.id).derniereClose().catch((e: unknown) => {
      console.error(`[soirees] la dernière soirée de « ${account.slug} » ne se lit pas :`, e)
      provisoire()
      return null
    })
    if (!derniere) return page
    // Sa page part avec : le téléphone la montre à la place de la soirée
    // vide, et la demandait aussitôt — un aller-retour de plus, à chaque
    // ouverture entre deux soirées. Gardée comme demandée seule
    // (`demandeArchivee`), et provisoire avec elle ; muette, la page de
    // l'espace part sans elle, et le téléphone la demande, comme avant.
    const archivee = await pages.lire(demandeArchivee(sorte, account, derniere.id), provisoire).catch((e: unknown) => {
      console.error(`[soirees] la dernière soirée de « ${account.slug} » ne se joint pas :`, e)
      provisoire()
      return null
    })
    return { ...page, derniere: archivee ? { ...derniere, page: archivee } : derniere }
  }

  // Le souvenir et le bilan se gardent, calculés une fois pour toute la
  // salle qui scanne le QR (`core/pages.ts`). Celles de la soirée en cours
  // se gardent tant que ses journaux ne bougent pas, une minute au plus ;
  // celles d'une soirée archivée, tant que l'historique de l'espace ne bouge
  // pas. Les réglages de l'espace sont dans l'empreinte : son nom, sa
  // couleur changent la page.
  const pages = new PagesPubliques()
  const reglagesDe = (account: AccountRec) => JSON.stringify(auth.publicSpace(account))
  const pageEnCours = (sorte: 'recap' | 'bilan') => (req: Request, res: Response) => {
    const account = spaceOf(res)
    const rt = registry.get(account.id)
    pages
      .servir(req, res, {
        place: `${account.id}|${sorte}`,
        empreinte: `${rt.empreinteDesPages()}|${reglagesDe(account)}`,
        dureeMs: 60_000,
        sorte: sorte === 'recap' ? 'souvenir en cours' : 'bilan en cours',
        calculer: provisoire =>
          avecLaDerniere(account, sorte, sorte === 'recap' ? rt.liveRecap() : rt.liveReview(), provisoire),
      })
      .catch((e: unknown) => repondreErreur(req, res, e))
  }
  app.get('/s/:slug/recap.json', withSpace, pageEnCours('recap'))
  app.get('/s/:slug/bilan.json', withSpace, pageEnCours('bilan'))

  // Ce que portent des profils, lus d'un coup, par la règle de la salle
  // (`badgeDe`) : un profil supprimé ou fermé garde son emoji.
  const apparencesDesProfils: ApparencesDesProfils = async ids => {
    const lus = await profiles.byIds(ids)
    const actifs = new Set(lus.flatMap(p => (p ? [p.id] : [])))
    return (profileId, avatar) => (actifs.has(profileId) ? profiles.badgeDe(profileId, avatar) : undefined)
  }

  // L'historique : la soirée en cours et les soirées archivées.
  //
  // Pages publiques : une panne n'y montre qu'une phrase neutre. Le message
  // d'une LibsqlError nomme les tables, celui de JSON.parse recopie le début
  // de la ligne abîmée — l'un et l'autre partent au journal, pas au visiteur.
  app.get('/s/:slug/soirees.json', withSpace, (req, res) => {
    const account = spaceOf(res)
    archives
      // Ses vainqueurs tels qu'ils se montrent aujourd'hui, un légendaire compris : la liste ne montrait que l'emoji.
      .list(account.id, apparencesDesProfils)
      .then(list => {
        const rt = registry.get(account.id)
        // La soirée en cours se range toute seule après chaque quiz : elle est
        // déjà dans la liste, mais elle se montre à part, « en cours », sous
        // le titre qu'elle y porte.
        const enCours = rt.soireeId()
        const rangee = list.find(a => a.id === enCours)
        const current = rt.currentSummary()
        const body: ArchiveList = {
          current: current && rangee ? { ...current, id: rangee.id, title: rangee.title } : current,
          archives: list.filter(a => a.id !== enCours),
          space: auth.publicSpace(account),
        }
        res.json(body)
      })
      .catch((e: unknown) => repondreErreur(req, res, e))
  })

  // La carte d'un invité de la soirée en cours : ce qu'on voit en touchant son
  // nom. Publique, comme le souvenir — et cloisonnée : l'invité d'un autre
  // espace vaut « introuvable ».
  app.get('/s/:slug/joueurs/:id.json', withSpace, (req, res) => {
    const account = spaceOf(res)
    registry
      .get(account.id)
      .carteDe(req.params.id)
      .then(carte => (carte ? res.json(carte) : res.status(404).json({ error: 'Joueur introuvable' })))
      .catch((e: unknown) => repondreErreur(req, res, e))
  })

  // Une archive ne garde que l'emoji de l'inscription : ce que les profils
  // portent — le légendaire, la finition, l'Éclat — se lit sur eux, chargés
  // d'un coup, par la règle de la salle (`badgeDe`). Le bilan montrait un
  // emoji à celui qui portait un légendaire. Un profil supprimé ou fermé
  // garde son emoji ; une base muette ne prive que de ça : la page part en
  // emojis, sans se garder.
  const apparencesDe = async (archive: PartyArchive, provisoire: () => void): Promise<BadgeLookup> => {
    const ids = [...new Set(archive.players.flatMap(p => (p.profileId ? [p.profileId] : [])))]
    return apparencesDesProfils(ids).catch((e: unknown): BadgeLookup => {
      console.error('[soirees] les profils d’une soirée archivée ne se lisent pas :', e)
      provisoire()
      return () => undefined
    })
  }

  // Une soirée archivée se relit avec les mêmes pages que celle en cours.
  // Chaque requête téléchargeait l'archive entière — 2 Mo pour 150 invités —
  // et la réanalysait : elle se garde désormais comme les autres pages, et
  // ne se relit que si l'historique de l'espace a bougé — ou au bout de dix
  // minutes, ce que les profils portent ayant pu changer.
  const PAGE_ARCHIVEE: Record<'recap' | 'bilan', (archive: PartyArchive, apparences: BadgeLookup) => object> = {
    recap: recapOfArchive,
    bilan: reviewOfArchive,
  }
  const demandeArchivee = (sorte: 'recap' | 'bilan', account: AccountRec, id: string): DemandeDePage => ({
    place: `${account.id}|${sorte}|${id}`,
    empreinte: `${archives.revision(account.id)}|${reglagesDe(account)}`,
    dureeMs: 10 * 60_000,
    sorte: sorte === 'recap' ? 'souvenir archivé' : 'bilan archivé',
    calculer: async provisoire => {
      const found = await archives.get(account.id, id)
      if (!found) return null
      const apparences = await apparencesDe(found.archive, provisoire)
      return { ...PAGE_ARCHIVEE[sorte](found.archive, apparences), archive: found.summary, space: auth.publicSpace(account) }
    },
  })
  const archived = (sorte: 'recap' | 'bilan') => (req: Request, res: Response) => {
    pages.servir(req, res, demandeArchivee(sorte, spaceOf(res), req.params.id)).catch((e: unknown) => repondreErreur(req, res, e))
  }
  app.get('/s/:slug/soirees/:id/recap.json', withSpace, archived('recap'))
  app.get('/s/:slug/soirees/:id/bilan.json', withSpace, archived('bilan'))

  // Les adresses d'avant les espaces — celles des liens déjà partagés et des
  // QR déjà imprimés — mènent à l'espace par défaut, celui de l'administrateur.
  const defaultSlug = () => auth.defaultAccount()?.slug ?? opts.admin.slug
  app.get(['/recap.json', '/bilan.json', '/soirees.json'], (req, res) => {
    res.redirect(302, `/s/${defaultSlug()}${req.path}`)
  })
  app.get(['/soirees/:id/recap.json', '/soirees/:id/bilan.json'], (req, res) => {
    res.redirect(302, `/s/${defaultSlug()}${req.path}`)
  })
  app.get(
    [
      ...PUBLIC_PAGES.map(p => `/${p}`),
      '/soirees',
      '/soirees/:id',
      ...PUBLIC_PAGES.map(p => `/soirees/:id/${p}`),
    ],
    (req, res) => {
      res.redirect(302, `/${defaultSlug()}${req.path}`)
    },
  )

  // La base de la campagne, dès qu'un profil ouvre son accueil (le 20 octobre 2026 : « gros problème de latence en
  // essayant de lancer une expédition », le propriétaire — sa page la préchauffait aussi, jusqu'à son retrait). Réveillé, le serveur ne la lisait que vingt secondes
  // après son démarrage, et le premier départ parti avant attendait sa lecture, ses sujets et ses tirages : une seconde de
  // processeur, une dizaine au dixième de cœur. Une fois la page servie, pour que la requête du réveil passe d'abord.
  // Le Cabinet de même : son premier départ tire sur toute la base, et ses propres tas avec (`CabinetStore.prechauffer`) —
  // seulement là où il répond : fermé, sa page est un 404, et rien ne se prépare pour un mode qu'on ne joue pas.
  if (opts.prechauffageAuProfil !== false) {
    // La traversée est désormais la page du Cabinet (`DEPART.cabinet`) : son préchauffage suit sa page, la page du musée aussi.
    const pagesDuCabinet = ['/api/cabinet', '/api/cabinet/traversee']
    app.get(['/api/joueur/moi', ...(cabinetEstOuvert ? pagesDuCabinet : [])], (req, res, next) => {
      const duCabinet = pagesDuCabinet.includes(req.path)
      const page = duCabinet || req.query.accueil !== undefined
      const prechauffer = duCabinet ? () => cabinet.prechauffer() : () => campagne.prechauffer()
      if (page && readPlayerToken(req.header('cookie'))) res.on('finish', prechauffer)
      next()
    })
  }

  mountApi(app, {
    store,
    archives,
    auth,
    profiles,
    jour,
    grandPrix,
    invasion,
    rappels,
    campagne,
    collectionneurs,
    // Les missions du jour et le coffre de la semaine lisent les trois magasins, à l'horloge du quiz du jour. La mission du
    // Cabinet ne se tire que là où il se joue, ce jour-là : ni fermé ici, ni en maintenance, ni bientôt disponible.
    missions: new Missions({
      profiles,
      jour,
      campagne,
      maintenant: maintenantDuJour,
      cabinetOuvert: () => cabinetEstOuvert && !maintenance.estFermee('cabinet'),
      ...(opts.hasardDuCoffre && { hasard: opts.hasardDuCoffre }),
      // Le Sphinx dit dans leur lecture s'il passe (`MissionsDuJour.sphinx`).
      sphinx,
    }),
    sphinx,
    // Les soins de son compagnon, à la même horloge : ses envies sont celles du jour de Paris.
    soins: new Soins({ profiles, maintenant: maintenantDuJour, ...(opts.hasardDuCadeau && { hasard: opts.hasardDuCadeau }) }),
    maintenant: maintenantDuJour,
    jetonDeLaReserve: opts.jetonDeLaReserve ?? null,
    cabinet: { magasin: cabinet, ouvert: cabinetEstOuvert },
    puits: { magasin: puits, ici: puitsEstIci },
    annee,
    qg: {
      db,
      registry,
      io,
      backup,
      charge,
      sante,
      env: opts.appEnv ?? 'production',
      version: opts.version ?? null,
      // Clore d'ici une soirée laissée en plan tient les mêmes comptes que son écran commun.
      clore: rt => cloreLaSoiree(rt, { auth, inscriptions }),
      flux: fluxDuQg,
      regles,
      telephonesDuQg: async () => (await alertes.telephones()).length,
      point: pointDuMatin,
      // Tout l'historique du poste de commande : les jours d'avant les trente, que la mémoire a figés.
      memoire: memoireDuQg,
      ...(opts.vueDuQgGardeeMs !== undefined && { vueGardeeMs: opts.vueDuQgGardeeMs }),
      // Pendant une question de soirée, la vue d'ensemble ne se recompte pas : elle sert celle qu'elle garde.
      salleEnJeu: () => campagne.salleEnJeu?.() ?? false,
    },
    gestes,
    maintenance,
    erreurs: { sante, alertes, rappels, veille },
    audience,
    animateurs,
    effets: effetsDuQg,
    online: !!opts.online,
    publicOrigin: allowedOrigin,
    onLibraryChanged: refreshLibrary,
    programmes,
    onProgrammeChanged: refreshProgramme,
    partages,
    // Les parties de l'espace encore sur le disque, terminées comprises :
    // c'est leur copie du quiz que l'archivage rangera, photos avec.
    photosEnJeu: spaceId =>
      (db.prepare('SELECT state FROM sessions WHERE space_id = ?').all(spaceId) as { state: string }[]).flatMap(r =>
        photosCitees(r.state),
      ),
    removeAccount,
    soireeEnCours: spaceId => registry.get(spaceId).soireeId(),
    ouvrirSalon: (spaceId, opts) => registry.get(spaceId).ouvrirSalon(opts),
    // La base locale est le registre de la soirée en cours : la clôture et
    // l'essai effacé la vident, un invité exclu en sort. Mais une soirée
    // qu'on n'a pas close reste là jusqu'à la suivante : sans son dernier
    // signe de vie (une arrivée, un quiz qui avance) de moins de douze
    // heures, « Revenir chez Nadia » renvoyait le lendemain vers une salle vide.
    // Toute soirée pas encore close, active ou laissée en plan : sa clôture
    // créditerait ce profil — d'où le refus de le supprimer avant.
    soireesPasCloses: profileId =>
      (db.prepare('SELECT DISTINCT space_id FROM players WHERE profile_id = ? AND space_id IS NOT NULL').all(profileId) as { space_id: string }[]).map(
        r => r.space_id,
      ),
    supprimerProfil,
    soireesOuJeJoue: profileId =>
      (
        db
          .prepare(
            `SELECT DISTINCT p.space_id FROM players p
             WHERE p.profile_id = ? AND p.space_id IS NOT NULL
               AND MAX(
                 (SELECT COALESCE(MAX(created_at), 0) FROM players WHERE space_id = p.space_id),
                 (SELECT COALESCE(MAX(updated_at), 0) FROM sessions WHERE space_id = p.space_id)
               ) > ?`,
          )
          .all(profileId, Date.now() - SOIREE_ACTIVE_MS) as { space_id: string }[]
      ).map(r => r.space_id),
    // Une soirée endormie n'a personne à prévenir : elle lira les réglages
    // au réveil.
    espaceChange: spaceId => registry.peek(spaceId)?.broadcastSnapshot(),
    profilChange: profileId => {
      for (const rt of registry.all()) if (rt.party.findByProfile(profileId)) rt.broadcastSnapshot()
    },
  })

  // Photos livrées avec le dépôt (les photos ajoutées depuis l'éditeur, elles,
  // vivent en base et sont servies par /media/image/:id).
  const quizMedia = path.resolve(SERVEUR, 'content/quiz/images')
  if (fs.existsSync(quizMedia)) app.use('/media/quiz', express.static(quizMedia))

  // Une adresse d'API, de photo ou de données inconnue est une erreur, pas la
  // page d'accueil : un client qui reçoit du HTML là où il attend du JSON ne
  // comprend rien à ce qui lui arrive.
  app.use(['/api', '/media', '/s'], (_req, res) => res.status(404).json({ error: 'Introuvable' }))

  app.get('/robots.txt', (_req, res) => res.type('text').send(ROBOTS_TXT))

  // En prod, le serveur sert aussi le client compilé (un seul process à héberger).
  const clientDist = opts.clientDist ?? path.resolve(SERVEUR, '../client/dist')
  if (fs.existsSync(clientDist)) {
    // Les fichiers compilés portent une empreinte dans leur nom : un an de
    // cache, sans jamais revalider. La page d'accueil, elle, doit toujours
    // être redemandée — c'est elle qui pointe vers la bonne empreinte.
    app.use('/assets', servirPrecompresse(path.join(clientDist, 'assets'), { maxAge: '1y', immutable: true }))
    app.use(
      '/assets',
      express.static(path.join(clientDist, 'assets'), { maxAge: '1y', immutable: true, fallthrough: false }),
    )
    // Les polices ne portent pas d'empreinte, mais elles ne changent pour
    // ainsi dire jamais : un mois de cache, et cinquante téléphones ne les
    // redemandent pas à chaque ouverture.
    app.use('/fonts', express.static(path.join(clientDist, 'fonts'), { maxAge: '30d', fallthrough: false }))
    // Les portraits peints des branches portent leur empreinte dans leur nom
    // (`server/scripts/anime/livrer.ts`) : un an, comme le paquet. Une salle
    // où vingt invités portent le même en fait une seule requête chacun, une
    // fois pour toutes.
    app.use('/portraits', express.static(path.join(clientDist, 'portraits'), { maxAge: '1y', immutable: true, fallthrough: false }))
    // Les légendaires et les Divins peints de même (`server/scripts/anime/legendaires.ts`).
    app.use('/medaillons', express.static(path.join(clientDist, 'medaillons'), { maxAge: '1y', immutable: true, fallthrough: false }))
    // Les compagnons de la boutique de même (`server/scripts/anime/livrer-compagnons.ts`).
    app.use('/compagnons', express.static(path.join(clientDist, 'compagnons'), { maxAge: '1y', immutable: true, fallthrough: false }))
    // Les ornements peints de leur niche de même (`server/scripts/anime/ornements.ts --livrer`).
    app.use('/ornements', express.static(path.join(clientDist, 'ornements'), { maxAge: '1y', immutable: true, fallthrough: false }))
    // Les décors peints — le calendrier, les thèmes peints, les fonds de carte — de même (`server/scripts/anime/decors.ts`).
    app.use('/decors', express.static(path.join(clientDist, 'decors'), { maxAge: '1y', immutable: true, fallthrough: false }))
    // Les cartes peintes de l'Expédition de même (`server/scripts/anime/cartes.ts`).
    app.use('/cartes', express.static(path.join(clientDist, 'cartes'), { maxAge: '1y', immutable: true, fallthrough: false }))
    // La page d'accueil est lue une fois et gardée en mémoire — elle ne change
    // pas d'un déploiement à l'autre. Hors production, on y glisse le nom de
    // l'environnement : c'est le seul endroit qui atteint TOUTES les pages,
    // y compris l'éditeur de quiz, où se tromper de base coûte le plus cher.
    // Le dossier peut exister sans la page — un build interrompu, un
    // `dist/` à moitié nettoyé. Lire sans vérifier ferait échouer le
    // DÉMARRAGE du serveur, là où l'ancien `sendFile` se contentait d'une
    // erreur par requête. Un serveur qui ne démarre pas est bien pire.
    const indexPath = path.join(clientDist, 'index.html')
    let indexHtml = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : ''
    if (opts.appEnv && indexHtml) {
      const meta = `<meta name="app-env" content="${opts.appEnv.replace(/[^\w.-]/g, '')}">`
      indexHtml = indexHtml.replace('</head>', `  ${meta}\n  </head>`)
    }
    if (!cabinetEstOuvert && indexHtml) indexHtml = fermerLeCabinet(indexHtml)
    /**
     * Les codes manqués, par adresse : vingt d'affilée, puis deux par minute.
     * Une tablée qui se trompe d'un chiffre ne s'en aperçoit pas ; un script
     * qui énumère le million de codes y mettrait un an. Un code juste ne
     * coûte rien, mais ne se cherche plus une fois la réserve épuisée.
     */
    const codesManques = new Budget(20, 2)
    // Chaque adresse porte son statut et ses balises : un aperçu de lien
    // n'exécute pas le client. Voir `core/apercus.ts`.
    const servirPage = (chemin: string, req: Request, res: Response, next: NextFunction) => {
      res.set('Cache-Control', 'no-cache')
      if (!indexHtml) return res.status(404).type('text').send('Client non compilé (npm run build)')
      const ip = clientIp(req)
      const decision = decrirePage(
        chemin,
        slug => {
          const compte = auth.bySlug(slug)
          return compte && compte.slug === slug ? auth.publicSpace(compte) : undefined
        },
        code => {
          if (!codesManques.peut(ip)) return null
          const compte = salons.espaceDuCode(code)
          const espace = compte ? auth.byId(compte) : undefined
          if (espace && !espace.disabledAt) return auth.publicSpace(espace)
          codesManques.take(ip)
          return undefined
        },
      )
      const requete = req.url.slice(req.path.length)
      if ('redirection' in decision) return res.redirect(302, decision.redirection + requete)
      const envoyer = (page: typeof decision) => {
        if (!page.indexable) res.set('X-Robots-Tag', 'noindex, nofollow')
        const base = opts.publicUrl ? opts.publicUrl.replace(/\/+$/, '') : `${req.protocol}://${req.get('host')}`
        let html = habillerPage(indexHtml, page, base, chemin)
        // Le téléphone d'un invité reçoit aussi l'en-tête de son entrée
        // (`core/page.ts`) : l'attente l'écrit avant que le script n'arrive.
        const entree = page.statut === 200 ? espaceDeLEntree(chemin) : null
        const compte = entree ? auth.bySlug(entree) : undefined
        const espace = compte && compte.slug === entree ? auth.publicSpace(compte) : undefined
        if (espace) html = pageDEntree(html, espace)
        // Le bandeau, les pages en maintenance et celles bientôt disponibles
        // (`core/maintenance.ts`), lus en mémoire, testeurs compris. Une page
        // fermée à qui la demande montre l'écran qui le dit (`main.tsx`) : elle
        // ne précharge pas ce qu'elle ne demandera jamais.
        const route = parseRoute(chemin)
        const service = maintenance.pourLaPage(route, () => quiEstCe({ auth, profiles }, req))
        const ici = pageDeLAdresse(route)
        const fermee = !!service && !!ici && fermeePour(service, ici) !== null
        // Une page ouverte à un profil : si une affiche la montre, sa nouveauté a servi — l'affiche et la pastille se
        // taisent à son prochain accueil (`noterUneVisite`, `shared/affiches.ts`). D'où qu'il vienne : le lien de
        // l'affiche, son gros bouton, un favori. Sa session se lit en mémoire, et la page n'attend rien. Lue par
        // `pageALAfficheDeLAdresse`, pas `pageDeLAdresse` : les collectionneurs, à l'affiche, ne se ferment pas.
        const affichee = pageALAfficheDeLAdresse(route)
        if (affichee && page.statut === 200 && !fermee && (affichee !== 'cabinet' || cabinetEstOuvert)) {
          const jeton = readPlayerToken(req.header('cookie'))
          const profil = jeton ? profiles.sessionProfileId(jeton) : null
          if (profil) profiles.noterUneVisite(profil, affichee)
        }
        // Ce que la page demandera dès son code arrivé part avec son script
        // (`shared/depart.ts`), et son attente est déjà écrite.
        if (page.statut === 200 && !fermee) html = prechargerDonnees(html, donneesDeDepart(route))
        if (service) html = ecrireLeService(html, service)
        res.status(page.statut).type('html').send(ecrireAttente(html, espace))
      }
      if (!decision.archive) return envoyer(decision)
      // Une soirée archivée se cherche dans la base permanente. Muette, elle
      // ne fait pas déclarer introuvable une soirée qui existe : la page
      // s'ouvre, et dira elle-même ce qu'elle peut lire.
      const compte = auth.bySlug(decision.archive.spaceSlug)
      if (!compte) return envoyer(INTROUVABLE)
      // Muette, elle ne répond qu'au bout de dix secondes (`distante.ts`) :
      // autant de page blanche avant le moindre octet. Passé ce délai, la
      // page part comme sur une panne.
      let delai: NodeJS.Timeout | undefined
      const muette = new Promise<'muette'>(r => {
        delai = setTimeout(() => r('muette'), DELAI_VERIFICATION_ARCHIVE_MS)
      })
      Promise.race([archives.existe(compte.id, decision.archive.id), muette])
        .then(existe => envoyer(existe === false ? INTROUVABLE : decision))
        .catch((e: unknown) => {
          console.error('[pages] une soirée archivée ne se vérifie pas :', e)
          envoyer(decision)
        })
        .finally(() => clearTimeout(delai))
        .catch(next)
    }
    // `/index.html` demandé tel quel partait du disque, sans le bandeau de la
    // préproduction : il passe par la même page que l'accueil.
    app.get('/index.html', (req, res, next) => servirPage('/', req, res, next))
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }))
    // Un fichier absent (une icône, `favicon.ico` d'une vieille version)
    // est un 404, pas la page d'accueil. Seulement les extensions que l'on
    // sert : « /chez.nadia », dicté au téléphone, n'est pas un fichier — il
    // ouvre l'application, qui y lit `chez-nadia`.
    app.get(/\.(?:ico|png|jpe?g|gif|svg|webp|js|mjs|css|map|json|webmanifest|txt|xml|woff2?)$/i, (_req, res) =>
      res.status(404).type('text').send('Introuvable'),
    )
    // L'Expédition, un mode d'avant (retiré du dépôt le 16 novembre 2026) : son adresse, d'un favori ou d'un vieux lien,
    // mène au Cabinet qui l'a remplacée — sans drapeau, et son nom reste réservé (`shared/space.ts`).
    app.get(/^\/expedition\/?$/, (_req, res) => res.redirect(302, '/cabinet'))
    app.get('*', (req, res, next) => servirPage(req.path, req, res, next))
  }

  // En tout dernier : ce qu'aucune route n'a su lire répond en JSON, sans pile.
  app.use(erreurDeRequete)

  // L'entretien des connexions vers la base, avant la première requête et
  // seulement si le démarrage a abouti : il vaut pour le processus, et chaque
  // serveur pose le sien — un serveur d'avant ne lègue pas plus son entretien
  // que son relevé. Ses battements passent par un client à eux : ils ne
  // comptent ni dans le temps de Turso ni dans ses échecs. Une base en
  // fichier ne passe pas par le réseau : rien à garder.
  const chaudes = opts.connexionsChaudes
  const reglagesDesChaudes: ReglagesDeLEntretien & { battre?: () => Promise<unknown> } = typeof chaudes === 'object' ? chaudes : {}
  const clientDesBattements =
    chaudes && !reglagesDesChaudes.battre && !opts.quizDbUrl.startsWith('file:') ? clientDistant(opts.quizDbUrl, opts.quizDbToken, { battement: true }) : null
  const battre = reglagesDesChaudes.battre ?? (clientDesBattements ? () => clientDesBattements.execute('SELECT 1') : null)
  const arreterLEntretien = entretenirLesConnexions(chaudes ? battre : null, reglagesDesChaudes)

  // Chaque gel de la boucle de plus d'une demi-seconde, et ce qui tournait
  // pendant (`core/gels.ts`), dès que les joueurs peuvent l'attendre : un
  // démarrage qui échoue ne laisse pas sa sonde tourner.
  const sondeDesGels = new SondeDesGels(g => releve.gel(g))
  await new Promise<void>(resolve => httpServer.listen(opts.port, resolve))
  const address = httpServer.address()
  const port = typeof address === 'object' && address ? address.port : opts.port
  boundPort = port
  // Sur l'hébergeur, le seul endroit où lire ce que vaut vraiment
  // `MAX_PLAYERS` : c'est son tableau de bord qui fait foi, pas render.yaml.
  const pretEnMs = Date.now() - debutDuDemarrage
  console.log(
    `[serveur] prêt en ${pretEnMs} ms — au plus ${maxPlayersCeiling} invités par soirée` +
      (opts.maxPlayers ? '' : ' (MAX_PLAYERS non défini : le plafond du code)') +
      (opts.version ? ` — version ${opts.version}` : ''),
  )
  // Le démarrage s'écrit une fois le port ouvert : un réveil n'attend pas un aller-retour de plus.
  sante.demarrer({ demarreLe: debutDuDemarrage, pretEnMs, version: opts.version ?? null, env: opts.appEnv ?? 'production' })
  releve.direct.evenement({ sorte: 'serveur', mode: null, texte: `Le serveur démarre${opts.version ? ` · version ${opts.version}` : ''} · prêt en ${formatNumber(Math.round(pretEnMs))} ms` })
  // La base de la campagne, en fond et par tranches qui rendent la main
  // (`lireLaBaseSansBloquer`) : personne ne l'attend plus à sa première série.
  const prechauffage = setTimeout(() => campagne.prechauffer(), opts.prechauffageCampagneMs ?? PRECHAUFFAGE_CAMPAGNE_MS)
  prechauffage.unref()
  // Le rappel du soir regarde l'heure, chaque minute.
  rappels.demarrer()
  // La veille dit ses pannes au téléphone de l'administrateur, et les garde
  // jusqu'à leur retour : la mise en ligne de la réparation est un
  // redémarrage, et la veille du serveur neuf dira « Rétabli ». Rien de tout
  // cela ne fait attendre une réponse : une base muette se dit au journal.
  const direLaVeille = (e: EvenementDeLaVeille) => {
    const message = e.sorte === 'panne' ? messageDePanne(e.pannes) : messageDeRetour(e.modes)
    console.warn(`[veille] ${message.titre} — ${message.corps}`)
    releve.direct.evenement({ sorte: 'serveur', mode: null, texte: message.titre })
    const garder = e.sorte === 'panne' ? alertes.garderLesPannes(e.pannes) : alertes.oublierLesPannes(e.modes)
    garder.catch(err => console.warn('[veille] les pannes ne se gardent pas :', err instanceof Error ? err.message : err))
    // La page des alertes peut faire taire le téléphone pour la panne d'un mode : elle reste dite au QG.
    if (!regles.sonne('panne')) return
    alertes.prevenir(message).then(
      b => {
        if (b.envoyes + b.echecs + b.retires > 0) console.log(`[alertes] ${message.titre} : ${b.envoyes} téléphone(s) prévenu(s), ${b.echecs} échec(s), ${b.retires} oublié(s)`)
      },
      err => console.warn('[alertes] les téléphones du QG ne se lisent pas :', err instanceof Error ? err.message : err),
    )
  }
  veille.demarrer(direLaVeille)
  // Chaque minute, les règles des alertes se jugent : le serveur est ouvert, tout ce qu'elles lisent est né.
  regles.demarrer()
  // Et le point du matin regarde l'heure.
  pointDuMatin.demarrer()

  return {
    httpServer,
    io,
    port,
    close: () =>
      new Promise<void>(resolve => {
        clearInterval(resync)
        clearTimeout(prechauffage)
        // Plus un battement : le serveur qui suit, dans le même processus, pose le sien.
        arreterLEntretien()
        clientDesBattements?.close()
        // L'extinction propre s'écrit tout de suite, à côté du miroir qui se
        // vide : l'hébergeur coupe net trente secondes après avoir prévenu, et
        // un démarrage sans elle passerait pour arrêté net.
        const santeArretee = sante.arreter()
        // Plus un rappel ne part : la tournée en route s'arrête au téléphone suivant.
        rappels.arreter()
        // Ni une panne : un serveur qui s'arrête fait échouer ce qui était en route.
        veille.arreter(direLaVeille)
        // Les pages du QG qui écoutent le direct : ouvertes, elles retiendraient la fermeture du serveur.
        fluxDuQg.fermer()
        // Plus une règle ne se juge : ce qui tombe pendant l'extinction n'est pas un incident. Ni un point du matin.
        regles.arreter()
        pointDuMatin.arreter()
        charge.arreter()
        sondeDesGels.arreter()
        // Un relevé des collectionneurs en route s'arrête à sa tranche suivante, sans rien écrire.
        collectionneurs.fermer()
        registry.stopAll()
        io.close(async () => {
          // La file du miroir se vide d'abord, dans le délai qu'on lui laisse :
          // la base locale doit rester ouverte d'ici là — une resynchronisation
          // en attente la relit.
          // Les passages des profils notés depuis le dernier lot, avec : « dernier passage » au QG ne recule pas d'un réveil.
          await Promise.all([backup.close(), santeArretee, profiles.ecrireLesPassages().catch(() => {})])
          db.close()
          store.close()
          programmes.close()
          partages.close()
          salons.close()
          campagne.close()
          archives.close()
          annee.close()
          auth.close()
          jour.close()
          grandPrix.close()
          rappels.close()
          alertes.close()
          regles.close()
          pointDuMatin.close()
          effetsDuQg.close()
          maintenance.close()
          // Les profils en dernier : un crédit d'expérience parti avec la fin
          // du dernier quiz garde ainsi le plus long sursis pour aboutir. On ne
          // les refermait jamais.
          profiles.close()
          resolve()
        })
      }),
  }
}
