import { sujetsDeLaQuestion, type CampagneStore } from './core/campagne'
import { composerUnQuizEnTranches, dejaDansLEspace, idDeLaBase, lireChoixDuQuiz, NOMBRE_MIN, titreDuQuizToutPret, uneAutreQuestion } from './core/quizToutPret'
import { enTranches } from './core/tourniquet'
import { dernieresFois } from './core/memoire'
import { mountBaseDeLaCampagne, mountCampagne, mountCampagneAdmin } from './campagne'
import { mountCollectionneurs } from './collectionneurs'
import type { Collectionneurs } from './core/collectionneurs'
import { mountCabinet } from './cabinet'
import type { CabinetStore } from './core/cabinet/magasin'
import { mountProfilsAdmin } from './profilsAdmin'
import { VUE_GARDEE_MS, VueGardee, mountQg, type QgDeps } from './qg'
import { mountCabinetDuQg } from './cabinetDuQg'
import { mountSphinxDuQg } from './sphinxDuQg'
import { mountPuitsDuQg } from './puitsDuQg'
import { ContenuDuQg, mountContenuDuQg, oublierApresUnGeste } from './qgContenu'
import { fermerLesPortes, mountMaintenance } from './maintenance'
import { mountAnnonces } from './annonces'
import { mountJoueurs, type AudienceDuQg } from './joueursDuQg'
import { mountAnimateurs, type AnimateursDuQg } from './animateursDuQg'
import { mountAffiches } from './affiches'
import { mountEffetsDuQg, type EffetsDuQg } from './effetsDuQg'
import { mountErreurs, type ErreursDeps } from './erreursDuQg'
import type { Maintenance } from './core/maintenance'
import { journaliser, type JournalDesGestes } from './core/journalDesGestes'
import express, { type Express, type Request } from 'express'
import type { QuizStore } from './core/quizStore'
import type { ProgrammeStore } from './core/programmes'
import type { PartageStore } from './core/partages'
import { mountPartages } from './partages'
import type { Programme } from '../../shared/programme'
import type { EquipePreparee } from '../../shared/teams'
import type { ApercuDuQuiz, ChoixDuQuiz } from '../../shared/quizToutPret'
import type { ArchiveStore } from './core/archive'
import type { AuthStore } from './auth/store'
import type { ProfileStore } from './auth/profiles'
import { wrap } from './core/http'
import { tronquer } from '../../shared/avatars'
import { MAX_QUESTIONS, horsBornesALEnvoi, lireLOrigineDuQuiz, normalizeQuestions, playableQuestions, titreLibre, tropDeQuestions, type MemoireDuQuiz } from '../../shared/library'
import { accountOf, csrfGuard, refuserLesTeles, requireAccount, requireAdmin } from './auth/http'
import { mountAuthApi } from './auth/routes'
import { mountAppairage } from './auth/appairage'
import { mountProfileApi } from './auth/profileRoutes'
import { mountJour, mountJourAdmin, mountReserve } from './quizDuJour'
import { mountMissions } from './missions'
import type { Missions } from './core/missions'
import { mountSphinx, sphinxFermePour } from './sphinx'
import { mountPuits, puitsFermePour } from './puits'
import { anneeFermeePour, mountAnnee } from './annee'
import type { AnneeStore } from './core/annee'
import type { PuitsStore } from './core/puits'
import { ClassementDesProfonds } from './core/puitsClassement'
import { maitresDe } from '../../shared/sentiers'
import { PAGES_FERMABLES } from '../../shared/maintenance'
import type { Sphinx } from './core/sphinx'
import { mountSoins } from './soins'
import type { Soins } from './core/soins'
import type { JourStore } from './core/jour'
import type { GrandPrixStore } from './core/grandPrix'
import { mountGrandPrix } from './grandPrix'
import type { InvasionStore } from './core/invasion'
import { mountInvasion } from './invasion'
import type { RappelStore } from './core/rappels'
import { lireModeles } from './core/seed'
import { lirePourQui, personnaliser } from '../../shared/modeles'
import { releve } from './core/pouls'
import { lireUneMesure } from '../../shared/telephones'

interface ApiDeps {
  store: QuizStore
  archives: ArchiveStore
  auth: AuthStore
  /** Les profils des joueurs récurrents — rien à voir avec les comptes d'animateur. */
  profiles: ProfileStore
  /** En ligne : cookie en HTTPS seulement, et origine des écritures contrôlée. */
  online: boolean
  /** L'origine publique de l'application, si on la connaît. */
  publicOrigin: string | null
  /** Appelé après chaque modification : recharge le cache lu par le module de jeu. */
  onLibraryChanged: (spaceId: string) => Promise<void>
  /** Les programmes de soirée, rangés avec la bibliothèque. */
  programmes: ProgrammeStore
  /** Recharge le programme de ce soir que la console lit au lancement. */
  onProgrammeChanged: (spaceId: string) => Promise<void>
  /** Les codes de partage et le catalogue du serveur : des copies, jamais un quiz public. */
  partages: PartageStore
  /**
   * Les photos que citent les parties de l'espace encore sur le disque local
   * — celle qui se joue, et celles déjà jouées que la soirée n'a pas encore
   * rangées. Le ménage des photos ne doit pas les effacer.
   */
  photosEnJeu: (spaceId: string) => Iterable<string>
  /** Supprime un compte et tout ce qu'il a laissé — composé dans `createQuizServer`, où tout est à portée. */
  removeAccount: (accountId: string, opts?: { reprendre?: boolean }) => Promise<void>
  /** L'identifiant de la soirée en cours d'un espace, s'il est tiré : elle ne se retire pas de l'historique. */
  soireeEnCours: (spaceId: string) => string | null
  /** Les espaces dont la soirée en cours compte ce profil parmi ses invités. */
  soireesOuJeJoue: (profileId: string) => string[]
  /** Les espaces dont une soirée pas encore close le compte — active ou laissée en plan. */
  soireesPasCloses: (profileId: string) => string[]
  /** Supprime un profil et ce qui n'était qu'à lui — composé dans `createQuizServer`. */
  supprimerProfil: (profileId: string) => Promise<{ salon: 'detache' | null }>
  /** Ouvre le salon d'un espace et rend son code (`SpaceRuntime.ouvrirSalon`). */
  ouvrirSalon: (spaceId: string, opts?: { auto?: boolean; commencer?: boolean; equipes?: readonly EquipePreparee[] | null }) => Promise<string | null>
  /** Rediffuse la salle d'un espace dont les réglages ont changé. */
  espaceChange: (spaceId: string) => void
  /** Rediffuse la salle des soirées où joue un profil qui a changé de parure. */
  profilChange: (profileId: string) => void
  /** Le quiz du jour : sa réserve, ses parties, ses classements. */
  jour: JourStore
  grandPrix: GrandPrixStore
  /** L'Invasion : la saison qui tourne, ses assauts, ses appels (`core/invasion.ts`). */
  invasion: InvasionStore
  /** Le rappel du soir du quiz du jour : les téléphones abonnés. */
  rappels: RappelStore
  /** La campagne solo : ses séries, pour les profils. */
  campagne: CampagneStore
  /** Le classement des collectionneurs : le relevé de tous, en fond, et la fiche de chacun à sa visite. */
  collectionneurs: Collectionneurs
  /** Le Cabinet de curiosités : son magasin, et s'il répond sur ce serveur (`cabinetOuvert`, calculé une fois au démarrage). */
  cabinet: { magasin: CabinetStore; ouvert: boolean }
  /** Le puits du Sphinx : son magasin, et s'il existe sur ce serveur (`puitsIci`, calculé une fois au démarrage). */
  puits: { magasin: PuitsStore; ici: boolean }
  /** L'année des joueurs, leur rétrospective (`core/annee.ts`) : le relevé de tous et l'année de chacun, lus à la demande. */
  annee: AnneeStore
  /** Les missions du jour et le coffre de la semaine, qui lisent les trois magasins. */
  missions: Missions
  /** Le Sphinx de l'accueil : ses visites, ses énigmes, la phrase du Divin du moment. */
  sphinx: Sphinx
  /** Les soins de son compagnon : ses envies du jour, son cadeau, la cueillette, son jardin. */
  soins: Soins
  /** L'heure du quiz du jour — celle du serveur, que les tests font passer minuit. */
  maintenant: () => number
  /** Le jeton de la routine qui remplit la réserve du quiz du jour ; null, la porte n'existe pas. */
  jetonDeLaReserve: string | null
  /** Ce que le QG lit de plus que les autres routes : la soirée de chaque espace, le miroir, la charge — et de quoi clore une soirée laissée en plan. */
  qg: Pick<QgDeps, 'db' | 'registry' | 'io' | 'backup' | 'charge' | 'sante' | 'env' | 'version' | 'clore' | 'flux' | 'regles' | 'telephonesDuQg' | 'point' | 'memoire' | 'vueGardeeMs' | 'salleEnJeu'>
  /** Le journal des gestes de l'administrateur : chaque route de `/api/admin` qui change quelque chose s'y note. */
  gestes: JournalDesGestes
  /** Le bandeau rouge et les pages en maintenance : le QG les pose, et une page fermée ferme ses portes. */
  maintenance: Maintenance
  /** La page des erreurs du QG, et les téléphones que la panne d'un mode fait sonner. */
  erreurs: ErreursDeps
  /** L'audience du QG : la page des joueurs, ses segments — et les destinataires d'une annonce écrite à l'un d'eux. */
  audience: AudienceDuQg
  /** Le carnet des animateurs : chaque salon, son rythme et son état — et les titulaires d'une annonce écrite à un état. */
  animateurs: AnimateursDuQg
  /** L'effet des annonces et des affiches, et les repères des courbes du QG. */
  effets: EffetsDuQg
}

/**
 * API de la bibliothèque de quiz, utilisée par l'espace animateur (/edit),
 * et de l'historique. Il faut être connecté — sauf pour les images, que les
 * téléphones des invités doivent pouvoir charger pendant la partie.
 *
 * L'espace n'est jamais lu dans la requête : c'est celui de la session. Un
 * identifiant de quiz ou de soirée qui n'est pas du sien vaut « introuvable ».
 */
export function mountApi(app: Express, deps: ApiDeps) {
  // Dans l'ordre : la protection contre les requêtes forgées, les deux routes
  // publiques (se connecter, activer son compte), puis la porte — vérifiée
  // AVANT de lire le corps : sinon n'importe qui pouvait faire analyser
  // quatre mégaoctets de JSON au serveur sans être connecté.
  app.use('/api', csrfGuard({ online: deps.online, publicOrigin: deps.publicOrigin }))
  // L'administration, gardée d'un bloc avant toute route : chaque route y
  // posait son `requireAdmin`, et en retirer un ne faisait rougir aucune
  // épreuve — n'importe quel animateur aurait masqué un joueur ou lu les
  // questions à venir du quiz du jour. Jamais depuis une télé branchée.
  app.use('/api/admin', requireAccount(deps.auth), requireAdmin, refuserLesTeles(deps.auth))
  // Derrière la porte, avant toute route : chaque geste qui change quelque
  // chose se note au journal du QG, celui d'une route à venir compris.
  app.use('/api/admin', journaliser(deps.gestes))
  // Les questions et les réserves du QG gardent leur lecture une minute, la vue
  // d'ensemble aussi : tout geste de l'administrateur les fait oublier — avant
  // toute route, lui aussi.
  const contenu = new ContenuDuQg({ jour: deps.jour, campagne: deps.campagne, maintenant: deps.maintenant, reserveAutomatique: deps.jetonDeLaReserve !== null })
  const vueGardee = new VueGardee(deps.qg.vueGardeeMs ?? VUE_GARDEE_MS, deps.maintenant, deps.qg.salleEnJeu)
  app.use('/api/admin', oublierApresUnGeste(contenu, vueGardee))
  // Devant les routes des joueurs : une page en maintenance, ou bientôt
  // disponible, ferme celles qui y commencent une partie, un départ, un achat
  // (`PORTES_DES_PAGES`) — à tous sauf à l'administrateur et à ses testeurs.
  app.use('/api', fermerLesPortes({ maintenance: deps.maintenance, auth: deps.auth, profiles: deps.profiles }))
  mountAuthApi(app, { auth: deps.auth, profiles: deps.profiles, online: deps.online, removeAccount: deps.removeAccount, espaceChange: deps.espaceChange })
  // La télé qu'on branche depuis son téléphone, sans rien taper à la télécommande.
  mountAppairage(app, { auth: deps.auth, online: deps.online })
  // Le Sphinx de l'accueil, sa page ouverte ou non pour qui demande : ses missions, sa route, et l'accueil qui annonce une
  // phrase retrouvée le lisent.
  const duSphinx = { sphinx: deps.sphinx, profiles: deps.profiles, auth: deps.auth, maintenance: deps.maintenance }
  // Le puits du Sphinx : ouvert à tous par le premier joueur aux douze maîtres, par le chemin que prend le QG — le même
  // changement d'état —, et noté au journal comme un geste, sans administrateur : « serveur ».
  // Les plus profonds : un seul calcul pour le serveur, qui garde les fiches lues quelques minutes (`core/puitsClassement.ts`).
  const profonds = new ClassementDesProfonds({
    profondeurs: () => deps.puits.magasin.profondeursDeTous(),
    profils: deps.profiles,
    masque: id => deps.jour.estMasque(id),
    maintenant: deps.maintenant,
  })
  const duPuits = {
    puits: deps.puits.magasin,
    classement: (profileId: string) => profonds.classement(profileId),
    profiles: deps.profiles,
    auth: deps.auth,
    maintenance: deps.maintenance,
    ici: deps.puits.ici,
    maitresDe: async (id: string) => maitresDe(await deps.campagne.paliersDe(id)).length,
    ouvrirATous: async () => {
      // Deux joueurs aux douze maîtres au même instant : le second trouve la page ouverte, rien à refaire.
      if (deps.maintenance.etatDe('puits') === 'ouverte') return
      await deps.maintenance.changerLEtat('puits', 'ouverte')
      deps.gestes.noter({
        sorte: 'maintenance',
        resume: `Page ouverte à tous : ${PAGES_FERMABLES.puits.nom} (un joueur tient ses douze maîtres)`,
        cible: 'puits',
        qui: 'serveur',
        route: 'PUT /api/admin/maintenance/pages/:page',
      })
    },
  }
  // L'année d'un joueur : sa page, sa lecture et l'annonce de l'accueil suivent la même règle de la maintenance.
  const deLAnnee = { annee: deps.annee, profiles: deps.profiles, auth: deps.auth, maintenance: deps.maintenance, maintenant: deps.maintenant }
  // Les routes du profil joueur passent AVANT la porte : un invité n'a pas
  // de compte d'animateur, et n'a pas à en avoir un pour s'inscrire.
  mountProfileApi(app, {
    annee: { anneeDuJour: () => deps.annee.anneeDuJour(), ouverte: req => anneeFermeePour(deLAnnee, req) === null },
    sphinx: { sphinx: deps.sphinx, ferme: req => sphinxFermePour(duSphinx, req) !== null },
    profiles: deps.profiles,
    auth: deps.auth,
    archives: deps.archives,
    soireesOuJeJoue: deps.soireesOuJeJoue,
    ouvrirSalon: deps.ouvrirSalon,
    online: deps.online,
    profilChange: deps.profilChange,
    jour: deps.jour,
    maintenant: deps.maintenant,
    campagne: deps.campagne,
    collectionneurs: deps.collectionneurs,
    // Le Grand Prix du jour, sur l'accueil à la place de l'affiche d'une nouveauté.
    grandPrix: deps.grandPrix,
    // L'Invasion qui commence s'annonce sur l'accueil, tant qu'il n'a pas vu son tutoriel ; l'accueil retient aussi son onglet.
    invasion: deps.invasion,
    // Le bouton du Cabinet sur l'accueil dit son musée, là où le Cabinet répond : ailleurs, l'accueil n'a pas de bouton pour lui.
    ...(deps.cabinet.ouvert && { cabinet: deps.cabinet.magasin }),
    ...(deps.puits.ici && { puits: duPuits }),
  })
  // Le quiz du jour se joue avec son profil, lui aussi, sans compte d'animateur.
  mountJour(app, { jour: deps.jour, profiles: deps.profiles, maintenant: deps.maintenant, rappels: deps.rappels })
  // La campagne aussi : seul, avec son profil.
  mountCampagne(app, { campagne: deps.campagne, profiles: deps.profiles, invasion: deps.invasion, ...(deps.puits.ici && { puits: duPuits }) })
  // Le Grand Prix d'un jour, avec son profil ; et son réglage au QG, derrière la porte de l'administration, posée plus haut.
  mountGrandPrix(app, { grandPrix: deps.grandPrix, profiles: deps.profiles })
  // L'Invasion, dans l'onglet des sentiers : tout le serveur contre une invasion ; sa saison au QG, derrière la même porte.
  mountInvasion(app, { invasion: deps.invasion, profiles: deps.profiles })
  // Le classement des collectionneurs, avec son profil aussi : la mémoire du relevé, et sa fiche de l'instant.
  mountCollectionneurs(app, { collectionneurs: deps.collectionneurs, profiles: deps.profiles })
  // L'Expédition, un mode d'avant (remplacée par le Cabinet le 31 octobre 2026, retirée du dépôt le 16 novembre) : ses
  // adresses répondent « introuvable » à tous — une page gardée en cache, un favori. Sans cela, la porte des animateurs,
  // plus bas, les prenait pour les siennes et répondait « Connexion requise » à un joueur connecté à son profil
  // (`apres-l-expedition.test.ts`).
  app.use('/api/expedition', (_req, res) => res.status(404).json({ error: 'Introuvable' }))
  // Le Cabinet de curiosités, qu'on joue seul avec son profil : en préproduction d'abord, ouvert en production depuis le
  // 31 octobre 2026 (`CABINET_EN_PRODUCTION`) — son drapeau refermé, chacune de ses routes y répondrait 404.
  mountCabinet(app, { cabinet: deps.cabinet.magasin, profiles: deps.profiles, ouvert: deps.cabinet.ouvert })
  // Ses missions du jour et le coffre de la semaine, de même — elles disent aussi si le Sphinx passe, sa page ouverte pour lui.
  mountMissions(app, {
    missions: deps.missions,
    profiles: deps.profiles,
    sphinxFerme: req => sphinxFermePour(duSphinx, req) !== null,
    // Le puits : une mission ne s'y tire que devant une porte ouverte pour lui, par la règle de la page.
    ...(deps.puits.ici && { puitsOuvert: (req: Request) => puitsFermePour(duPuits, req) === null }),
  })
  // Le Sphinx de l'accueil : sa visite et ses gestes, pour les profils aussi.
  mountSphinx(app, duSphinx)
  // Le puits du Sphinx, seul avec son profil, devant la porte des animateurs ; sans puits ici, ses routes répondent 404.
  mountPuits(app, duPuits)
  // L'année d'un joueur, avec son profil, devant la porte des animateurs.
  mountAnnee(app, deLAnnee)
  // Les soins de son compagnon aussi : un profil et son compagnon, pas un animateur.
  mountSoins(app, { soins: deps.soins, profiles: deps.profiles })
  // Sa réserve se remplit par une routine, avec son jeton — pas un animateur non plus.
  mountReserve(app, { jour: deps.jour, jeton: deps.jetonDeLaReserve })
  // La base de la campagne aussi, par la même routine et le même jeton.
  mountBaseDeLaCampagne(app, { campagne: deps.campagne, jeton: deps.jetonDeLaReserve })
  // Ce que vit le téléphone d'un joueur (le QG 2, lot 9) : une page mesurée, envoyée quand elle se cache. Sans session —
  // l'invité anonyme compte aussi, d'où sa place avant la porte —, relue et bornée (`lireUneMesure` : la page se lit au
  // serveur dans son adresse, un salon se dit « une soirée »), agrégée à l'heure en mémoire (`releve.telephone`) : pas
  // une écriture par visite. Son corps tient en quelques centaines d'octets. Ce qui ne se lit pas s'ignore, sans le
  // dire : 204 dans tous les cas.
  app.post('/api/mesures', express.json({ limit: '2kb', strict: false }), (req, res) => {
    const mesure = lireUneMesure(req.body)
    if (mesure) releve.telephone(mesure)
    res.status(204).end()
  })
  app.use('/api', requireAccount(deps.auth))

  // Les photos arrivent en dataURL dans le corps JSON. Une lecture (GET, HEAD)
  // n'a pas de corps, et ce lecteur ne lui en cherche jamais : le 14 octobre
  // 2026, « Les profils » du QG a répondu une fois « Requête illisible » à un
  // téléphone — pour une lecture, seul ce lecteur pouvait le dire, à qui la
  // requête annonçait un corps qu'il n'a pas su lire.
  const corpsJson = express.json({ limit: '4mb' })
  app.use('/api', (req, res, next) => (req.method === 'GET' || req.method === 'HEAD' ? next() : corpsJson(req, res, next)))

  /** L'espace de l'animateur connecté : celui de sa session, et pas un autre. */
  const spaceOf = (res: express.Response) => accountOf(res).id


  // Partager : un code à quelqu'un, une copie au catalogue (`partages.ts`).
  mountPartages(app, { store: deps.store, partages: deps.partages, onLibraryChanged: deps.onLibraryChanged })
  // La réserve du quiz du jour, ses signalements, ses profils masqués : l'administrateur seul.
  mountJourAdmin(app, {
    jour: deps.jour,
    profiles: deps.profiles,
    maintenant: deps.maintenant,
    reserveAutomatique: deps.jetonDeLaReserve !== null,
    rappels: deps.rappels,
  })
  // La base de la campagne et ses signalements : l'administrateur seul.
  mountCampagneAdmin(app, { campagne: deps.campagne, profiles: deps.profiles })
  // « Les profils » : les chercher, ouvrir la fiche d'un joueur et y agir — l'administrateur seul.
  mountProfilsAdmin(app, {
    profiles: deps.profiles,
    auth: deps.auth,
    store: deps.store,
    jour: deps.jour,
    campagne: deps.campagne,
    // Ses énigmes du puits parmi ses trente jours, là seulement où ses tables existent.
    ...(deps.puits.ici && { puits: deps.puits.magasin }),
    // Sa traversée en route, et « Rendre la traversée », là où le Cabinet répond : ailleurs, la fiche n'en dit rien.
    ...(deps.cabinet.ouvert && { cabinet: deps.cabinet.magasin }),
    soireesPasCloses: deps.soireesPasCloses,
    supprimerProfil: deps.supprimerProfil,
    onLibraryChanged: deps.onLibraryChanged,
    maintenant: deps.maintenant,
    // La fiche d'un joueur qui tient un salon dit son état au carnet et sa dernière soirée.
    animateurs: deps.animateurs,
  })
  // Le QG : le direct de toutes les soirées et la vue d'ensemble des modes — l'administrateur seul.
  mountQg(app, {
    ...deps.qg,
    vueGardee,
    gestes: deps.gestes,
    auth: deps.auth,
    profiles: deps.profiles,
    jour: deps.jour,
    campagne: deps.campagne,
    archives: deps.archives,
    partages: deps.partages,
    rappels: deps.rappels,
    maintenant: deps.maintenant,
    // Ses réponses contestées dans « À traiter », et ses parties parmi celles des autres modes, là seulement où ses
    // tables existent.
    ...(deps.puits.ici && { puits: deps.puits.magasin }),
  })
  // Le Cabinet de curiosités au QG : ses traversées, ses jeux, ses cartes, ses gardiens, son contenu — l'administrateur seul.
  mountCabinetDuQg(app, { cabinet: deps.cabinet.magasin, profiles: deps.profiles, maintenant: deps.maintenant })
  // Le Sphinx de l'accueil au QG : le Divin du moment, l'audience, les visites, la réussite de chaque énigme — et sa
  // réponse, sous un geste qui la range parmi celles que l'administrateur a vues : l'administrateur seul.
  mountSphinxDuQg(app, { sphinx: deps.sphinx, profiles: deps.profiles })
  // Le puits du Sphinx au QG : son état, ses parties, la profondeur de tous, chaque énigme écrite — jamais une solution ;
  // là où il n'existe pas, il le dit sans rien lire : l'administrateur seul.
  mountPuitsDuQg(app, { puits: deps.puits.magasin, profiles: deps.profiles, maintenance: deps.maintenance, ici: deps.puits.ici, maintenant: deps.maintenant })
  // Les questions jouées de la campagne et du quiz du jour, la réserve, la base et le contenu du Cabinet : l'administrateur seul.
  mountContenuDuQg(app, contenu)
  // Le bandeau rouge, les pages fermées et leurs testeurs : l'administrateur seul.
  mountMaintenance(app, { maintenance: deps.maintenance, profiles: deps.profiles })
  // Les joueurs : combien jouent, combien reviennent, qui décroche — l'administrateur seul.
  mountJoueurs(app, deps.audience)
  // Le carnet des animateurs : chaque salon, ses soirées, son rythme, son état — l'administrateur seul.
  mountAnimateurs(app, deps.animateurs)
  // Les annonces à tous — ou à un segment des joueurs, ou aux animateurs d'un état —, et les confettis qu'elles offrent : l'administrateur seul.
  mountAnnonces(app, { profiles: deps.profiles, audience: deps.audience, animateurs: deps.animateurs })
  // L'affiche d'une nouveauté, en haut de chaque accueil, et sa pastille « Nouveau » : l'administrateur seul.
  mountAffiches(app, { profiles: deps.profiles, cabinet: deps.cabinet.ouvert })
  // Ce que les annonces et les affiches ont changé, et les repères des courbes du QG : l'administrateur seul.
  mountEffetsDuQg(app, deps.effets)
  // Le tri des erreurs serveur, et les alertes de panne sur son téléphone : l'administrateur seul.
  mountErreurs(app, deps.erreurs)

  /**
   * Le ménage des photos de l'espace. Celles qu'une partie encore sur le
   * disque cite, et celles d'un partage vivant — un code valable, une copie
   * au catalogue —, que le destinataire n'a peut-être pas encore recopiées,
   * ne partent pas.
   */
  const menageDesPhotos = (spaceId: string) => {
    deps.partages
      .photosProtegees(spaceId)
      .then(protegees => deps.store.pruneImages(spaceId, undefined, [...deps.photosEnJeu(spaceId), ...protegees]))
      .catch(() => {})
  }

  app.get(
    '/api/quizzes',
    wrap(async (req, res) => {
      // `?q=` : les quiz qui contiennent ces mots — titre, intitulés, réponses.
      const q = typeof req.query.q === 'string' ? tronquer(req.query.q, 120) : undefined
      const spaceId = spaceOf(res)
      const [quizzes, memoire] = await Promise.all([deps.store.list(spaceId, q), deps.archives.memoire(spaceId)])
      // « Joué 3 fois · le 14 mars » : ce que l'historique en sait.
      res.json(quizzes.map(s => ({ ...s, ...(memoire.quiz.has(s.id) && { joue: memoire.quiz.get(s.id) }) })))
    }),
  )

  // Archiver : hors de la liste et du choix de la soirée, sans rien effacer.
  app.post(
    '/api/quizzes/:id/archive',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      const ok = await deps.store.archiver(spaceId, req.params.id, req.body?.archive !== false)
      if (!ok) return res.status(404).json({ error: 'Quiz introuvable' })
      await deps.onLibraryChanged(spaceId)
      res.json({ ok: true })
    }),
  )

  app.post(
    '/api/quizzes',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      // Un fichier importé de cent vingt questions perdait les vingt
      // dernières en silence : l'avis comptait 120, le quiz en gardait 100.
      const trop = tropDeQuestions(req.body?.questions)
      if (trop) return res.status(400).json({ error: trop })
      // D'où il vient — l'éditeur vide, une liste collée, un fichier —, que la page dit (le carnet des animateurs du QG).
      const quiz = await deps.store.create(spaceId, req.body?.title ?? 'Nouveau quiz', req.body?.questions ?? [], undefined, req.body?.reglages, lireLOrigineDuQuiz(req.body?.origine))
      await deps.onLibraryChanged(spaceId)
      res.status(201).json(quiz)
    }),
  )

  app.get(
    '/api/quizzes/:id',
    wrap(async (req, res) => {
      const quiz = await deps.store.get(spaceOf(res), req.params.id)
      if (!quiz) return res.status(404).json({ error: 'Quiz introuvable' })
      res.json(quiz)
    }),
  )

  // Ce que l'historique sait de chaque question de ce quiz : sa dernière
  // soirée, et qui y a trouvé — « réussie par 23 % le 14 mars ». Et la
  // marche de celles qu'il a tirées de la base, que le quiz ne garde pas :
  // l'ordre d'un quiz progressif est sa montée (l'expert du quiz tout prêt,
  // le 11 octobre 2026).
  app.get(
    '/api/quizzes/:id/memoire',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      const quiz = await deps.store.get(spaceId, req.params.id)
      if (!quiz) return res.status(404).json({ error: 'Quiz introuvable' })
      const tirees = quiz.questions.flatMap(q => {
        const id = idDeLaBase(q.id)
        return id ? [{ dansLeQuiz: q.id!, id }] : []
      })
      const [memoire, marches] = await Promise.all([
        deps.archives.memoire(spaceId),
        // Une base qui se tait n'ôte que les marches : les souvenirs restent.
        tirees.length > 0
          ? deps.campagne.marchesDe(tirees.map(t => t.id)).catch(e => {
              console.error('[quiz] marches illisibles :', e)
              return null
            })
          : null,
      ])
      const reponse: MemoireDuQuiz = { joue: memoire.quiz.get(quiz.id) ?? null, questions: {} }
      for (const q of quiz.questions) {
        const souvenir = q.id ? memoire.questions.get(q.id) : undefined
        if (souvenir) reponse.questions[q.id!] = souvenir
      }
      if (marches && marches.size > 0) {
        reponse.marches = {}
        for (const t of tirees) {
          const marche = marches.get(t.id)
          if (marche) reponse.marches[t.dansLeQuiz] = marche
        }
      }
      res.json(reponse)
    }),
  )

  /**
   * Le dernier enregistrement de chaque quiz, par espace : son jeton, son
   * numéro d'essai et la version qu'il a écrite. L'éditeur tire un jeton par
   * clic sur « Enregistrer », et numérote les essais que `auReveil` en fait :
   * un premier essai passé dont la réponse s'est perdue ne fait pas entrer le
   * suivant en conflit avec lui-même, et un essai abandonné par le client qui
   * n'arrive qu'après son rejeu ne réécrit pas l'ancien texte par-dessus. En
   * mémoire seulement : perdu au redémarrage, il ne coûte qu'un conflit de
   * trop — qui ne perd rien, le brouillon est là.
   */
  const derniers = new Map<string, { jeton: string; essai: number | null; version: number }>()
  /**
   * Un enregistrement à la fois par quiz. Sans ça, deux essais du même clic
   * arrivés ensemble — l'abandonné qui arrive quand même au réveil, et le
   * rejoué — lisaient tous deux `derniers` avant que l'un l'écrive : le
   * second recevait « enregistré ailleurs » pour son propre clic.
   */
  const enCours = new Map<string, Promise<unknown>>()
  const unParUn = <T,>(cle: string, fn: () => Promise<T>): Promise<T> => {
    const suite = (enCours.get(cle) ?? Promise.resolve()).then(fn, fn)
    const fin = suite.then(
      () => {},
      () => {},
    )
    enCours.set(cle, fin)
    // Le dernier de la file la range en partant : la carte ne garde pas un
    // quiz par quiz jamais enregistré depuis le démarrage.
    fin.then(() => {
      if (enCours.get(cle) === fin) enCours.delete(cle)
    })
    return suite
  }

  app.put(
    '/api/quizzes/:id',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      const id = req.params.id
      const cle = `${spaceId}:${id}`
      const jeton = typeof req.body?.jeton === 'string' ? tronquer(req.body.jeton, 64) : null
      // Sans numéro (aucune page n'envoie un jeton sans lui), l'essai n'est
      // jamais pris pour périmé : il écrit, comme avant.
      const essai = typeof req.body?.essai === 'number' && Number.isFinite(req.body.essai) ? req.body.essai : null
      // La version d'où partent les modifications : si le quiz a été
      // enregistré ailleurs depuis — l'autre appareil —, on refuse au lieu
      // d'écraser en silence. Sans `base` (une page d'avant), comme avant.
      const base = typeof req.body?.base === 'number' && Number.isFinite(req.body.base) ? req.body.base : undefined
      if (base !== undefined) {
        const horsBornes = horsBornesALEnvoi(req.body?.questions)
        if (horsBornes) return res.status(400).json({ error: horsBornes })
      }
      const quiz = await unParUn(cle, async () => {
        const d = derniers.get(cle)
        const memeClic = jeton !== null && d !== undefined && d.jeton === jeton
        // Un essai périmé de ce clic : un plus récent a déjà écrit, il ne réécrit rien.
        if (memeClic && essai !== null && d.essai !== null && essai <= d.essai) return deps.store.get(spaceId, id)
        const q = await deps.store.save(spaceId, id, req.body?.title, req.body?.questions, memeClic ? d.version : base, req.body?.reglages)
        if (q && q !== 'conflit') {
          if (jeton !== null) derniers.set(cle, { jeton, essai, version: q.updatedAt })
          else derniers.delete(cle)
        }
        return q
      })
      if (quiz === 'conflit') {
        const actuel = await deps.store.get(spaceId, req.params.id)
        return res.status(409).json({
          error: 'Ce quiz a été enregistré ailleurs pendant que tu écrivais — un autre appareil ? Choisis la version à garder.',
          conflit: { updatedAt: actuel?.updatedAt ?? null },
        })
      }
      if (!quiz) return res.status(404).json({ error: 'Quiz introuvable' })
      await deps.onLibraryChanged(spaceId)
      res.json(quiz)
      // Après coup : une photo retirée d'une question n'a plus à occuper la
      // base — sauf si la partie en cours ou une soirée archivée la montre encore.
      menageDesPhotos(spaceId)
    }),
  )

  // ── Les programmes de soirée ──
  //
  // Un programme range des quiz de l'espace, et seulement les siens : une
  // entrée qui désigne le quiz d'un autre espace n'entre pas (invariant 3).
  const garderLesSiens = async (spaceId: string, entrees: unknown) => {
    if (!Array.isArray(entrees)) return entrees
    const siens = await deps.store.ids(spaceId)
    return entrees.filter(e => siens.has((e as { quizId?: unknown } | null)?.quizId as string))
  }
  /** Ce que l'éditeur lit d'un programme : ses entrées encore dans la bibliothèque. */
  const lisible = async (spaceId: string, p: Programme) => ({ ...p, entrees: (await garderLesSiens(spaceId, p.entrees)) as Programme['entrees'] })

  app.get(
    '/api/programmes',
    wrap(async (_req, res) => {
      const spaceId = spaceOf(res)
      res.json(await Promise.all((await deps.programmes.list(spaceId)).map(p => lisible(spaceId, p))))
    }),
  )

  // Commencer un programme en fait celui de ce soir ; l'ancien reste, rangé.
  app.post(
    '/api/programmes',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      const cree = await deps.programmes.creer(spaceId, req.body?.titre, await garderLesSiens(spaceId, req.body?.entrees))
      await deps.onProgrammeChanged(spaceId)
      res.status(201).json(cree)
    }),
  )

  app.put(
    '/api/programmes/:id',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      const modifie = await deps.programmes.modifier(spaceId, req.params.id, {
        titre: req.body?.titre,
        entrees: req.body?.entrees === undefined ? undefined : await garderLesSiens(spaceId, req.body.entrees),
      })
      if (!modifie) return res.status(404).json({ error: 'Programme introuvable' })
      await deps.onProgrammeChanged(spaceId)
      res.json(await lisible(spaceId, modifie))
    }),
  )

  app.post(
    '/api/programmes/:id/activer',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      if (!(await deps.programmes.activer(spaceId, req.params.id, req.body?.actif !== false))) {
        return res.status(404).json({ error: 'Programme introuvable' })
      }
      await deps.onProgrammeChanged(spaceId)
      res.json({ ok: true })
    }),
  )

  app.delete(
    '/api/programmes/:id',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      if (!(await deps.programmes.supprimer(spaceId, req.params.id))) return res.status(404).json({ error: 'Programme introuvable' })
      await deps.onProgrammeChanged(spaceId)
      res.json({ ok: true })
    }),
  )

  app.delete(
    '/api/quizzes/:id',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      const ok = await deps.store.remove(spaceId, req.params.id)
      if (!ok) return res.status(404).json({ error: 'Quiz introuvable' })
      await deps.onLibraryChanged(spaceId)
      res.json({ ok: true })
      menageDesPhotos(spaceId)
    }),
  )

  app.post(
    '/api/quizzes/:id/duplicate',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      const quiz = await deps.store.duplicate(spaceId, req.params.id)
      if (!quiz) return res.status(404).json({ error: 'Quiz introuvable' })
      await deps.onLibraryChanged(spaceId)
      res.status(201).json(quiz)
    }),
  )

  // Les quiz livrés avec l'application, pour partir d'autre chose qu'une
  // bibliothèque vide : ils n'allaient qu'à l'espace de l'administrateur, et
  // chaque ami découvrait « Lancer un quiz » par un refus. On en copie un
  // dans son espace — une copie à soi, qu'on retouche sans rien changer
  // chez les autres.
  app.get(
    '/api/modeles',
    wrap(async (_req, res) => {
      res.json(
        lireModeles().map(m => ({
          id: m.id,
          title: m.title,
          questionCount: m.questions.length,
          // Ce qui se joue tel quel : un modèle à compléter (✏️) se prépare
          // dans « Mes quiz », il ne se lance pas d'un toucher depuis un salon.
          pretes: playableQuestions({ id: m.id, title: m.title, updatedAt: 0, questions: normalizeQuestions(m.questions) }).length,
          ...(m.personnaliser && { personnaliser: m.personnaliser }),
          ...(m.description && { description: m.description }),
          rayon: m.rayon,
        })),
      )
    }),
  )

  app.post(
    '/api/modeles/:id',
    wrap(async (req, res) => {
      const modele = lireModeles().find(m => m.id === req.params.id)
      if (!modele) return res.status(404).json({ error: 'Modèle introuvable' })
      const spaceId = spaceOf(res)
      let { title, questions } = modele
      // « Pour qui ? » : le prénom — ou les deux — remplace les trous du
      // modèle, titre compris. Sans prénom, le modèle arrive tel quel, ses
      // trous signalés sur chaque carte.
      if (modele.personnaliser && req.body?.prenoms !== undefined) {
        const pourQui = lirePourQui(req.body, modele.personnaliser.prenoms)
        if (!pourQui) {
          return res
            .status(400)
            .json({ error: modele.personnaliser.prenoms === 2 ? 'Écris les deux prénoms' : 'Écris le prénom de la personne fêtée' })
        }
        const fait = personnaliser(title, questions as Record<string, unknown>[], pourQui)
        title = fait.titre
        questions = fait.questions
      }
      // Une copie de modèle mélange ses réponses : on écrit la bonne d'abord,
      // et la salle finirait par le voir.
      const quiz = await deps.store.create(spaceId, title, questions, undefined, { melangerReponses: true }, 'modele')
      await deps.onLibraryChanged(spaceId)
      res.status(201).json(quiz)
    }),
  )

  // Un quiz tout prêt, tiré de la base de la campagne (`core/quizToutPret.ts`) :
  // ce qu'elle offre, puis le quiz composé, rangé dans la bibliothèque comme
  // une copie de modèle.
  app.get(
    '/api/quiz-tout-pret',
    wrap(async (_req, res) => {
      res.json(await deps.campagne.baseDesSoirees())
    }),
  )

  /** Ce que la base offre aux soirées, et ce que l'espace a déjà : sa bibliothèque, ce que ses soirées ont posé. */
  const contexteDeLEspace = async (spaceId: string) => {
    const [{ questions, mesures }, bibliotheque, memoire] = await Promise.all([
      deps.campagne.pourLesSoirees(),
      deps.store.all(spaceId),
      deps.archives.memoire(spaceId),
    ])
    return { questions, mesures, bibliotheque, deja: dejaDansLEspace(bibliotheque, dernieresFois(memoire)) }
  }

  /** Le tirage d'un choix dans ce que l'espace n'a pas encore — celui que « Composer » range, celui que l'aperçu compte. */
  // En tranches, une par tour de boucle : d'une traite, chaque aperçu de la feuille passait toute la base (le 7 novembre
  // 2026, un gel de 2,8 s en production).
  const tirerPourLEspace = async (spaceId: string, choix: ChoixDuQuiz) => {
    const { questions, mesures, bibliotheque, deja } = await contexteDeLEspace(spaceId)
    return { bibliotheque, tirees: await enTranches(composerUnQuizEnTranches(questions, sujetsDeLaQuestion, mesures, choix, deja)) }
  }

  // « Une autre », dans l'éditeur : la voisine d'une question tirée de la
  // base (`uneAutreQuestion`). Rien d'écrit : la carte la prend, et
  // « Enregistrer » la range avec le reste.
  app.post(
    '/api/quiz-tout-pret/une-autre',
    wrap(async (req, res) => {
      const id = typeof req.body?.id === 'string' ? req.body.id : ''
      if (!id.startsWith('base-')) return res.status(400).json({ error: 'Cette question n’est pas tirée de la base : remplace-la à la main' })
      const kind = req.body?.kind === 'number' ? 'number' : 'choice'
      const quiz = Array.isArray(req.body?.quiz) ? (req.body.quiz as unknown[]).filter((x): x is string => typeof x === 'string').slice(0, MAX_QUESTIONS) : []
      const { questions, mesures, deja } = await contexteDeLEspace(spaceOf(res))
      const autre = uneAutreQuestion(questions, sujetsDeLaQuestion, mesures, { id, kind }, quiz, deja)
      if (!autre) return res.status(404).json({ error: 'La base n’a plus rien de semblable : écris-en une toi-même' })
      res.json(autre)
    }),
  )

  // Ce qu'un choix composerait, sans rien ranger : la feuille le dit avant
  // « Composer » — dont combien d'estimations, qu'un sujet n'a pas toujours.
  app.post(
    '/api/quiz-tout-pret/apercu',
    wrap(async (req, res) => {
      const choix = lireChoixDuQuiz(req.body)
      if (!choix) return res.status(400).json({ error: 'Ce choix ne se lit pas : recharge la page' })
      const { tirees } = await tirerPourLEspace(spaceOf(res), choix)
      res.json({ questions: tirees.length, estimations: tirees.filter(q => q.kind === 'number').length } satisfies ApercuDuQuiz)
    }),
  )

  app.post(
    '/api/quiz-tout-pret',
    wrap(async (req, res) => {
      const choix = lireChoixDuQuiz(req.body)
      if (!choix) return res.status(400).json({ error: 'Ce choix ne se lit pas : recharge la page' })
      const spaceId = spaceOf(res)
      const { bibliotheque, tirees } = await tirerPourLEspace(spaceId, choix)
      if (tirees.length < NOMBRE_MIN) {
        return res.status(400).json({ error: 'Il ne reste pas assez de questions pour ce choix : ajoute une catégorie, ou change de difficulté' })
      }
      const titre = titreLibre(titreDuQuizToutPret(choix, tirees.length), bibliotheque.map(q => q.title))
      // Ses réponses se mélangent à chaque partie, comme celles d'un modèle : la base les range comme elle veut.
      const quiz = await deps.store.create(spaceId, titre, tirees, undefined, { melangerReponses: true }, 'tout-pret')
      await deps.onLibraryChanged(spaceId)
      res.status(201).json(quiz)
    }),
  )

  app.post(
    '/api/images',
    wrap(async (req, res) => {
      const id = await deps.store.saveImage(spaceOf(res), req.body?.dataUrl)
      res.status(201).json({ url: `/media/image/${id}` })
    }),
  )

  // L'historique se lit sans session (/s/<espace>/soirees.json) ; le
  // renommer ou l'élaguer, c'est l'animateur — et seulement le sien.
  app.put(
    '/api/soirees/:id',
    wrap(async (req, res) => {
      const title = String(req.body?.title ?? '').trim()
      if (!title) return res.status(400).json({ error: 'Il faut un titre' })
      const summary = await deps.archives.rename(spaceOf(res), req.params.id, title)
      if (!summary) return res.status(404).json({ error: 'Soirée introuvable' })
      res.json(summary)
    }),
  )

  // Retirer une soirée de l'historique reprend aussi ce qu'elle avait
  // crédité aux profils — expérience, prix, hauts faits, Éclats : une soirée
  // d'essai laissait sinon, pour toujours, le niveau gagné en testant. La
  // soirée en cours, elle, ne se retire pas d'ici : elle s'efface depuis
  // l'écran commun (« C'était un essai »), qui sait aussi vider la salle.
  app.delete(
    '/api/soirees/:id',
    wrap(async (req, res) => {
      const spaceId = spaceOf(res)
      if (deps.soireeEnCours(spaceId) === req.params.id) {
        return res.status(409).json({ error: 'La soirée en cours s’efface depuis l’écran commun — « C’était un essai »' })
      }
      // Les profils d'abord, l'archive en dernier : effacée en premier, une
      // panne pendant qu'on reprenait aux profils laissait la soirée hors de
      // la liste — un second essai répondait « Soirée introuvable », et ce
      // qu'elle avait crédité restait pour toujours. L'existence se lit
      // avant : un identifiant d'un autre espace vaut « introuvable », et ne
      // touche à rien (invariant 3).
      if (!(await deps.archives.existe(spaceId, req.params.id))) return res.status(404).json({ error: 'Soirée introuvable' })
      await deps.profiles.retirerSoireeEntiere(req.params.id, spaceId)
      await deps.archives.remove(spaceId, req.params.id)
      res.json({ ok: true })
    }),
  )

  // Public, et sans espace : une exception assumée au cloisonnement par
  // `space_id`. Les téléphones des invités chargent les photos sans session,
  // et exiger l'espace n'ajouterait rien — son nom est public. L'identifiant
  // est donc la permission : un UUID v4 tiré au hasard (122 bits), qui ne
  // s'énumère pas et ne se devine pas. On ne l'apprend qu'en voyant la
  // question : dans l'éditeur de son espace, à l'écran pendant la partie, ou
  // dans le bilan public une fois qu'elle est jouée. Celle d'une question pas
  // encore jouée reste introuvable, même du voisin. Formats bornés à JPEG,
  // PNG et WebP — et aux extraits sonores du blind test (`SON_MIMES`) : jamais
  // de SVG, qui porterait du script. Ce qui ferait tomber la règle : un
  // identifiant prévisible, ou une route qui les liste. L'extrait, lui, ne
  // part qu'aux écrans d'animateur : un téléphone ne l'apprend jamais.
  app.get(
    '/media/image/:id',
    wrap(async (req, res) => {
      const image = await deps.store.getImage(req.params.id)
      if (!image) return res.status(404).end()
      // L'identifiant est unique et le contenu ne change jamais : cache long.
      res.set('Content-Type', image.mime)
      res.set('Cache-Control', 'public, max-age=31536000, immutable')
      res.send(image.bytes)
    }),
  )
}
