import type { TenueGardee } from '../../shared/tenues'
import type {
  AdminDeLaCampagne,
  AmisDeLaFeuille,
  ChoixDeLaCampagne,
  CorrectionDeCampagne,
  CorrectionDeQuestion,
  DefiDeLaSemaine,
  DuelEntreAmis,
  MesAmis,
  EtatDeCampagne,
  FinDeSerie,
  MesRencontres,
  QuestionCorrigee,
  RencontreDeCampagne,
  ReponseDeCampagne,
  ResumeDuDuel,
  SerieDeCampagne,
} from '../../shared/campagne'
import type { AdminDesSentiers, EpreuveDeSentier, EtatDesSentiers, FinDEpreuve, Melange, ReponseDEpreuve } from '../../shared/sentiers'
import type { EtatDuCarnet, FaitAppris } from '../../shared/revision'
// Des types seulement : la page du Cabinet ne télécharge ni le pli ni les règles des jeux, elle lit la vue du serveur.
import type { Cartel, MursDuCabinet, PageDeLaTraversee, PageDuCabinet, VueDeLaPartie } from '../../shared/cabinet/vues'
import type { DemandeLue } from '../../shared/cabinet/musee'
import type { GesteDuCabinet } from '../../shared/cabinet/partie'
import type { CleDeJeu } from '../../shared/cabinet/jeux/regle'
import type { EpreuveDeSujet, EtatDesSujets, ReponseDuSujet } from '../../shared/sentiersDeSujets'
import type { AssautVu, BatailleDeDemain, ChroniqueDeLaSaison, DemandeDeSaison, HerosDeLaSaison, PageDeLInvasionAuQg, ReponseDAssautALaCarte, VueDeLInvasion } from '../../shared/invasion'
import type { MemoireDuQuiz, QuizDef, QuizQuestionDef, QuizSummary } from '../../shared/library'
import type { ArchiveSummary } from '../../shared/archive'
import type { ModeleResume, PourQui } from '../../shared/modeles'
import type { ApercuDuQuiz, BaseDuQuizToutPret, ChoixDuQuiz } from '../../shared/quizToutPret'
import type { ReglagesDuQuiz } from '../../shared/hasard'
import type { EntreeDeProgramme, Programme } from '../../shared/programme'
import type { EquipePreparee } from '../../shared/teams'
import type { EntreeDuCatalogue, StatutAuCatalogue } from '../../shared/partage'
import type { EspaceDAdministration, PublicAccount, PublicSpace, SpaceSettings } from '../../shared/space'
import type { FicheDuJoueur, FinitionChoisie, ProfilDAccueil, ProfilDAdministration, ProfilDeLEspace, PublicProfile, PublicProfileDetail } from '../../shared/profil'
import { MOTIFS, echecPassager, motifEchec, motifHttp, statutPassager } from '../../shared/erreurs'
import { enAttendantLeReveil, type Attente } from '../../shared/reveil'
import type { BonusDuJour, ClassementDuJour, PartieDuJour, ReglagesDesNotifications, RevelationDuJour } from '../../shared/jour'
import type { PropositionDuJoueur, PropositionsAuQg, QuestionProposee, VoteDuBonus } from '../../shared/propositions'
import type { BoutiqueDuProfil, SoldeDeConfettis } from '../../shared/themes'
import type { Envie } from '../../shared/envie'
import type { NouveautesDeLaLoge, VusDeLaLoge } from '../../shared/piecesDeLaLoge'
import type { MissionsDuJour } from '../../shared/missions'
import type { CoffreOuvert } from '../../shared/coffre'
import type {
  GesteDuRattrapage,
  GesteDuSphinx,
  InscriptionDuSphinx,
  LeSphinx,
  PhraseAFinirDuSphinx,
  PhraseLueDuSphinx,
  QuiADesMotsDUnePhrase,
  VerdictDeLaManche,
  VerdictDuRattrapage,
  VerdictDuSphinx,
} from '../../shared/sphinx'
import type { DivinsDeTous, LegendeLue } from '../../shared/divins'
import type { PageDuSphinxAuQg, ReponseDuSphinxAuQg } from '../../shared/qgSphinx'
import type { PageDuPuitsAuQg, ReponsesContesteesAuQg, ReponseTrancheeAuQg } from '../../shared/qgPuits'
import type { ClassementDuPuits, CordeDuSphinx, EnigmeProposee, FinDUnePartie, IssueDesGestes, PageDuPuits, PartieDuPuits, Pouce, PuitsFerme, ReponseContestee } from '../../shared/puits/vues'
import type { Geste } from '../../shared/puits/socle'
import type { CompagnonAcquis } from '../../shared/compagnons'
import type { ReglageDesOrnements } from '../../shared/ornements'
import type { CadeauOuvert, CueilletteEcrite, SoinsDuProfil } from '../../shared/soins'
import type { EnjeuDuDuel, EtatDesDuels, FaceAFace, JoueurADefier, JoueurCroise, PageDHistoire } from '../../shared/duels'
import type { CategorieDeCollection, ClassementDesCollections, SuiteDuClassement, VitrineDUnCollectionneur } from '../../shared/collectionneurs'
import type { DirectDuQg, JournalDuQg, PageDesSoirees, SorteDeGeste, VueDEnsemble } from '../../shared/qg'
import type { AccuseDeReponse, PageDesAnnonces, QuestionDAnnonce } from '../../shared/annonces'
import type { DemandeDAffiche, PageDesAffiches } from '../../shared/affiches'
import type { AnneeDUnJoueur } from '../../shared/annee'
import type { ApercuDuFantome, EtatDuGrandPrix, FlotDuCarnet, PageDesGrandsPrix, RevelationDObstacle } from '../../shared/grandPrix'
import type { EffetsDesAffiches, EffetsDesAnnonces, JoursDeLAvantApres, ReperesDuQg } from '../../shared/qgEffets'
import type { BaseDuQg, PageDuServeur, PeriodeDuServeur } from '../../shared/santeDuServeur'
import type { CleDeRegle, IncidentDuQg, PageDesAlertes } from '../../shared/qgAlertes'
import type { HierDuQg } from '../../shared/pointDuMatin'
import type { EtatDUneErreur, PageDesErreurs } from '../../shared/triDesErreurs'
import type { BilanDUneAlerte } from '../../shared/pannes'
import type { EtatDUnePage, EtatDeLaMaintenance, PageEnMaintenance } from '../../shared/maintenance'
import type { SuiviDuJour } from '../../shared/qgDuJour'
import type { SuiviDeLaCampagne } from '../../shared/qgCampagne'
import type { SuiviDesDuels } from '../../shared/qgDuels'
import type { PageDeLEconomie } from '../../shared/qgEconomie'
import type { PageDuCabinetAuQg } from '../../shared/qgCabinet'
import type { PageDeLActivite } from '../../shared/qgActivite'
import type { ComptesDesSegments, PageDesJoueurs } from '../../shared/qgJoueurs'
import type { CarnetDesAnimateurs, ComptesDesAnimateurs, SegmentDesAnnonces } from '../../shared/qgAnimateurs'
import type { OrigineDUnProfil } from '../../shared/origines'
import type { Classement, PageDesSignalements } from '../../shared/qgSignalements'
import type { FiltreDesQuestions, PageDesQuestions, PageDesReserves } from '../../shared/qgContenu'
import { applySample, mesureDeLaReponse, tempsDuPrechargement } from './clock'
import { DEPART } from '../../shared/depart'

/**
 * Une erreur d'API qui porte ce que le serveur a joint au message.
 *
 * L'identifiant libre proposé quand celui qu'on voulait est pris : sans lui,
 * une invitée qui n'y connaît rien resterait devant un refus qu'elle ne sait
 * pas contourner. Et le corps entier du refus, pour une route qui y joint
 * plus qu'un motif — un geste du Cabinet passé y rend la partie d'à présent,
 * où la page se range (`api.cabinet.geste`).
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly suggestion?: string,
    /** Un échec qui passe tout seul — l'hébergeur qui se réveille : une écriture peut l'attendre (`auReveil`). */
    readonly passager = false,
    /** Le statut HTTP, quand le serveur a répondu ; rien quand la requête n'est pas revenue. */
    readonly statut?: number,
    /** Le corps du refus, tel que le serveur l'a écrit ; rien quand il n'en a pas lu. */
    readonly corps?: unknown,
  ) {
    super(message)
  }
}

/**
 * Le serveur a lu la demande et la refuse (un 4xx) : la refaire telle quelle
 * recevrait le même refus. Le contraire d'un réseau coupé ou d'un serveur qui
 * redémarre, où retoucher finit par passer.
 */
export const refusDuServeur = (e: unknown): boolean => e instanceof ApiError && e.statut !== undefined && e.statut < 500

/**
 * Session absente ou périmée — ou identifiants refusés : l'appelant renvoie
 * vers la connexion. Le message est celui du serveur, qui sait faire la
 * différence entre les deux.
 */
export class UnauthorizedError extends ApiError {}

/**
 * Le quiz a été enregistré ailleurs depuis que les modifications en cours
 * sont parties — l'autre appareil. `updatedAt` : la version qu'il a laissée,
 * d'où repartir pour garder la sienne quand même.
 */
export class ConflitError extends ApiError {
  constructor(
    message: string,
    readonly updatedAt: number,
  ) {
    super(message, undefined, false, 409)
  }
}

/**
 * Ce qu'on montre d'un échec : le motif du serveur, ou l'un des nôtres, qui
 * disent quoi faire. Jamais le texte d'une exception du navigateur — il est
 * en anglais, et il ne dit rien à un invité.
 */
export const motifDe = (e: unknown): string => (e instanceof ApiError ? e.message : MOTIFS.imprevu)

/**
 * Au-delà, la requête est abandonnée. Sans délai, un réseau qui avale les
 * paquets sans rien refuser laissait « Me connecter » grisé pendant des
 * minutes, et l'invité ne savait pas qu'il pouvait réessayer. Large quand
 * même : la 4G d'une salle bondée, et un hébergeur qui se réveille.
 */
const DELAI_REQUETE_MS = 20_000

/** Le corps lu comme du JSON — `undefined` s'il n'en est pas. */
function lireJson(texte: string): unknown {
  try {
    return JSON.parse(texte)
  } catch {
    return undefined
  }
}

/**
 * Toute requête part avec le cookie de session — le navigateur s'en charge —
 * et un en-tête maison que seule cette page peut poser : une page tierce qui
 * tenterait une écriture à notre place serait refusée avant d'être lue.
 *
 * Ce qu'elle lève se montre tel quel à l'invité : un message du serveur, ou
 * l'un des `MOTIFS` — jamais le texte anglais du navigateur.
 */
async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const abandon = new AbortController()
  const minuteur = setTimeout(() => abandon.abort(), DELAI_REQUETE_MS)
  let res: Response
  let texte: string
  try {
    res = await fetch(path, {
      ...init,
      signal: abandon.signal,
      credentials: 'same-origin',
      // Du JSON s'annonce avec un corps, et seulement avec lui : une lecture
      // qui s'annonçait en JSON invitait le serveur à lire un corps qu'elle
      // n'a pas — « Requête illisible » au QG, le 14 octobre 2026.
      headers: { ...(init?.body != null && { 'Content-Type': 'application/json' }), 'X-Requested-With': 'quizz', ...init?.headers },
    })
    // Le corps se lit sous le même délai : une réponse qui arrive au
    // compte-gouttes n'est pas une réponse.
    texte = await res.text()
  } catch (e) {
    throw new ApiError(motifEchec(e), undefined, echecPassager(e))
  } finally {
    clearTimeout(minuteur)
  }
  const corps = lireJson(texte)
  // Le motif du serveur d'abord : un mot de passe faux n'est pas une session
  // expirée, et le dire « Connexion requise » faisait chercher ailleurs.
  if (res.status === 401) throw new UnauthorizedError(motifHttp(401, corps), undefined, false, 401)
  const conflit = (corps as { conflit?: { updatedAt?: unknown } } | undefined)?.conflit
  if (res.status === 409 && typeof conflit?.updatedAt === 'number') {
    throw new ConflitError(motifHttp(409, corps), conflit.updatedAt)
  }
  if (!res.ok) {
    const suggestion = (corps as { suggestion?: unknown } | undefined)?.suggestion
    throw new ApiError(
      motifHttp(res.status, corps),
      typeof suggestion === 'string' ? suggestion : undefined,
      statutPassager(res.status),
      res.status,
      corps,
    )
  }
  if (corps === undefined) throw new ApiError(MOTIFS.illisible)
  return corps as T
}

/** Qui est connecté, son espace, et le profil joueur qu'il y a rattaché. */
export interface Me {
  account: PublicAccount
  space: PublicSpace
  /** Le profil qui tient l'espace, tel que « Mon compte » le montre. */
  profil?: ProfilDeLEspace | null
}

/** Un lien d'activation : le jeton et sa date limite. */
export interface Activation {
  token: string
  expiresAt: number
}

/** L'adresse à envoyer : le jeton voyage dans le fragment, que le navigateur garde pour lui. */
export const activationUrl = (token: string) => `${window.location.origin}/activer#t=${token}`

/** Ce qu'un geste du Cabinet rend : la partie d'après — ou, le geste passé, celle d'à présent et pourquoi. */
export interface ApresUnGesteDuCabinet {
  partie: VueDeLaPartie
  /** « Ce geste est passé : ta partie a continué sans lui », « Cette partie est finie » : rien n'a été joué. */
  passe?: string
}

/**
 * Un geste du Cabinet, au rang qu'il croit suivre (invariant 12). Passé — un
 * double toucher, l'autre onglet, la réponse perdue en route puis rejouée —,
 * le serveur répond 409 avec la partie telle qu'elle est : ce n'est pas une
 * panne, la page s'y range et dit pourquoi rien n'a bougé. Tout autre refus
 * reste un refus.
 */
async function gesteDuCabinet(id: string, rang: number, geste: GesteDuCabinet): Promise<ApresUnGesteDuCabinet> {
  let passe: string | undefined
  // Le refus porte l'heure du serveur comme une réponse : l'horloge se mesure autour de la requête entière, refus compris —
  // remesurée après coup, sur une promesse déjà tenue, elle aurait cru à un aller-retour de zéro (`bestSample`).
  const partie = await avecLHeure(async () => {
    try {
      return await req<VueDeLaPartie>(`/api/cabinet/partie/${encodeURIComponent(id)}/geste`, { method: 'POST', body: JSON.stringify({ rang, geste }) })
    } catch (e) {
      const aPresent = e instanceof ApiError && e.statut === 409 ? (e.corps as { partie?: VueDeLaPartie } | undefined)?.partie : undefined
      if (!aPresent) throw e
      passe = (e as ApiError).message
      return aPresent
    }
  })
  return passe === undefined ? { partie } : { partie, passe }
}

export interface ApresUnGesteDeTraversee {
  page: PageDeLaTraversee
  /** « Ce geste est passé : ta traversée a continué sans lui », « Cette traversée est finie » : rien n'a été joué. */
  passe?: string
}

/**
 * Un geste de la traversée, au rang qu'il croit suivre (invariant 12) : passé,
 * le serveur répond 409 avec la page d'à présent, que la page reprend — comme
 * un geste d'une partie (`gesteDuCabinet`). Aller vers une épreuve y entre : la
 * page d'après porte sa partie, et son chrono — l'heure se mesure autour.
 */
async function gesteDeTraversee(id: string, rang: number, geste: Record<string, unknown>): Promise<ApresUnGesteDeTraversee> {
  let passe: string | undefined
  const page = await avecLHeure(async () => {
    try {
      return await req<PageDeLaTraversee>(`/api/cabinet/traversee/${encodeURIComponent(id)}/geste`, { method: 'POST', body: JSON.stringify({ rang, geste }) })
    } catch (e) {
      const aPresent = e instanceof ApiError && e.statut === 409 ? (e.corps as { page?: PageDeLaTraversee } | undefined)?.page : undefined
      if (!aPresent) throw e
      passe = (e as ApiError).message
      return aPresent
    }
  })
  return passe === undefined ? { page } : { page, passe }
}

export const api = {
  list: () => req<QuizSummary[]>(DEPART.quiz),
  /** Les quiz qui contiennent ces mots — titre, intitulés, réponses. */
  chercher: (q: string) => req<QuizSummary[]>(`/api/quizzes?q=${encodeURIComponent(q)}`),
  /** Range un quiz à l'écart (hors de la liste et du choix de la soirée), ou l'en ressort. */
  archiver: (id: string, archive: boolean) =>
    req<{ ok: true }>(`/api/quizzes/${id}/archive`, { method: 'POST', body: JSON.stringify({ archive }) }),
  get: (id: string) => req<QuizDef>(`/api/quizzes/${id}`),
  /** Ce que l'historique sait du quiz et de chacune de ses questions : « réussie par 23 % le 14 mars ». */
  memoire: (id: string) => req<MemoireDuQuiz>(`/api/quizzes/${id}/memoire`),
  /** `origine` : par où il naît — l'éditeur vide, « Coller une liste », un fichier importé (le carnet des animateurs du QG). */
  create: (title: string, questions: unknown[] | undefined, reglages: ReglagesDuQuiz | undefined, origine: 'editeur' | 'liste' | 'import') =>
    req<QuizDef>('/api/quizzes', { method: 'POST', body: JSON.stringify({ title, questions, reglages, origine }) }),
  /**
   * `base` : la version d'où partent les modifications — le serveur refuse
   * (`ConflitError`) si le quiz a été enregistré ailleurs depuis. `jeton` :
   * le même pour tous les essais d'un même « Enregistrer », pour qu'un essai
   * rejoué au réveil n'entre pas en conflit avec celui qui était passé.
   * `essai` : son numéro, qui croît d'un essai à l'autre — un essai abandonné
   * qui n'arrive qu'après le suivant ne réécrit pas son ancien texte.
   */
  save: (
    id: string,
    title: string,
    questions: QuizQuestionDef[],
    base?: number,
    jeton?: string,
    essai?: number,
    reglages?: ReglagesDuQuiz,
  ) =>
    req<QuizDef>(`/api/quizzes/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, questions, base, jeton, essai, reglages }),
    }),
  remove: (id: string) => req<{ ok: true }>(`/api/quizzes/${id}`, { method: 'DELETE' }),
  duplicate: (id: string) => req<QuizDef>(`/api/quizzes/${id}/duplicate`, { method: 'POST' }),
  /** Les quiz livrés avec l'application, et la copie de l'un d'eux dans son espace. */
  modeles: () => req<ModeleResume[]>('/api/modeles'),
  /** Une copie du modèle — personnalisée, s'il le demande et qu'on a répondu à « Pour qui ? ». */
  partirDe: (modele: string, pourQui?: PourQui) =>
    req<QuizDef>(`/api/modeles/${encodeURIComponent(modele)}`, { method: 'POST', body: JSON.stringify(pourQui ?? {}) }),
  /** Un quiz tout prêt, tiré de la base de la campagne (`shared/quizToutPret.ts`) : ce qu'elle offre, puis le quiz composé. */
  quizToutPret: {
    base: () => req<BaseDuQuizToutPret>('/api/quiz-tout-pret'),
    composer: (choix: ChoixDuQuiz) => req<QuizDef>('/api/quiz-tout-pret', { method: 'POST', body: JSON.stringify(choix) }),
    /** Ce qu'un choix composerait, sans rien ranger : combien de questions, dont combien d'estimations. */
    apercu: (choix: ChoixDuQuiz) => req<ApercuDuQuiz>('/api/quiz-tout-pret/apercu', { method: 'POST', body: JSON.stringify(choix) }),
    /** « Une autre » : la voisine d'une question tirée de la base, hors du quiz tel que l'éditeur l'a (`quiz`). */
    uneAutre: (corps: { id: string; kind: QuizQuestionDef['kind']; quiz: string[] }) =>
      req<QuizQuestionDef>('/api/quiz-tout-pret/une-autre', { method: 'POST', body: JSON.stringify(corps) }),
  },
  uploadImage: (dataUrl: string) =>
    req<{ url: string }>('/api/images', { method: 'POST', body: JSON.stringify({ dataUrl }) }),
  /** Partager : un code à un animateur de ce serveur, une copie au catalogue (`shared/partage.ts`). */
  partage: {
    /** Un code neuf, valable sept jours, sur le quiz tel qu'il est maintenant. */
    creer: (quizId: string) => req<{ code: string; expiresAt: number }>(`/api/quizzes/${quizId}/partage`, { method: 'POST' }),
    revoquer: (code: string) => req<{ ok: true }>(`/api/partages/${encodeURIComponent(code)}`, { method: 'DELETE' }),
    /** La copie du quiz qu'un code désigne, rangée dans sa bibliothèque. */
    recevoir: (code: string) => req<QuizDef>('/api/partages/recevoir', { method: 'POST', body: JSON.stringify({ code }) }),
    proposer: (quizId: string, description: string) =>
      req<EntreeDuCatalogue>(`/api/quizzes/${quizId}/catalogue`, { method: 'POST', body: JSON.stringify({ description }) }),
    /** Les copies publiées au catalogue du serveur. */
    catalogue: () => req<EntreeDuCatalogue[]>('/api/catalogue'),
    partirDuCatalogue: (id: string) => req<QuizDef>(`/api/catalogue/${encodeURIComponent(id)}`, { method: 'POST' }),
  },
  /** Les programmes de soirée : les quiz de ce soir, dans l'ordre, chacun avec son multiplicateur. */
  programmes: {
    list: () => req<Programme[]>('/api/programmes'),
    /** Commence un programme, qui devient celui de ce soir. */
    creer: (titre: string, entrees: EntreeDeProgramme[] = []) =>
      req<Programme>('/api/programmes', { method: 'POST', body: JSON.stringify({ titre, entrees }) }),
    modifier: (id: string, patch: { titre?: string; entrees?: EntreeDeProgramme[] }) =>
      req<Programme>(`/api/programmes/${id}`, { method: 'PUT', body: JSON.stringify(patch) }),
    /** En fait le programme de ce soir — ou le range, avec `actif` à faux. */
    activer: (id: string, actif: boolean) =>
      req<{ ok: true }>(`/api/programmes/${id}/activer`, { method: 'POST', body: JSON.stringify({ actif }) }),
    supprimer: (id: string) => req<{ ok: true }>(`/api/programmes/${id}`, { method: 'DELETE' }),
  },
  /** L'historique des soirées : le lire est public, le retoucher demande d'être connecté. */
  archives: {
    rename: (id: string, title: string) =>
      req<ArchiveSummary>(`/api/soirees/${id}`, { method: 'PUT', body: JSON.stringify({ title }) }),
    remove: (id: string) => req<{ ok: true }>(`/api/soirees/${id}`, { method: 'DELETE' }),
  },
  /** Se connecter, activer son compte, changer de mot de passe. */
  auth: {
    me: () => req<Me>(DEPART.console),
    login: (login: string, password: string) =>
      req<Me>('/api/auth/login', { method: 'POST', body: JSON.stringify({ login, password }) }),
    logout: () => req<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
    /** Ce qu'ouvre un lien d'activation, sans le consommer. */
    lireActivation: (token: string) =>
      // Le compte ne vient qu'avec un lien encore valide.
      req<
        | { login: string; name: string; slug: string; etat: 'valide' }
        | { login?: undefined; name?: undefined; slug?: undefined; etat: 'servi' | 'perime' }
      >('/api/auth/activation', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
    activate: (token: string, password: string) =>
      req<Me>('/api/auth/activate', { method: 'POST', body: JSON.stringify({ token, password }) }),
    changePassword: (current: string, next: string) =>
      req<{ ok: true }>('/api/auth/password', { method: 'POST', body: JSON.stringify({ current, next }) }),
    /** La télé sans session demande un code à afficher, et le jeton qui l'attend. */
    appairage: () => req<{ code: string; jeton: string; expireA: number }>('/api/auth/appairage', { method: 'POST' }),
    /**
     * La télé attend : `attente` tant que personne n'a validé, `ok` quand sa
     * session est posée, `perime` quand il lui faut un code neuf.
     */
    attenteAppairage: (jeton: string) =>
      req<{ attente?: true; ok?: true; perime?: true }>('/api/auth/appairage/attente', { method: 'POST', body: JSON.stringify({ jeton }) }),
    /** Le téléphone connecté valide le code affiché par la télé. */
    validerAppairage: (code: string) =>
      req<{ ok: true }>('/api/auth/appairage/valider', { method: 'POST', body: JSON.stringify({ code }) }),
  },
  /**
   * Le profil d'un joueur récurrent. Rien ici n'est nécessaire pour jouer :
   * l'invité anonyme ne passe par aucune de ces routes et ne perd rien.
   */
  joueur: {
    /**
     * Sa propre page : le détail complet, étagère à badges et historique.
     * Sans cookie, rend `null` — ce n'est pas une erreur, c'est un invité.
     * `espace` est la soirée qu'anime ce profil, s'il en anime une ;
     * `enCours`, celles où il joue en ce moment.
     */
    moi: () =>
      req<{
        profile: PublicProfileDetail | null
        espace: PublicSpace | null
        /** Les soirées en cours où ce profil est inscrit. Absent d'un serveur d'avant. */
        enCours?: { nom: string; slug: string }[]
      }>(DEPART.moi),
    /**
     * Ce qu'une page de jeu montre de lui — prénom, niveau, thème —, sans le
     * détail : le quiz du jour et la campagne n'attendent plus son historique
     * pour ouvrir leur partie. Sans cookie, `null`.
     */
    moiLeger: () => req<{ profile: PublicProfile | null }>(DEPART.moiLeger),
    /** L'accueil : l'en-tête, sa carrière au quiz du jour et son solde — la soirée en cours et l'espace aussi, comme `moi`. */
    moiAccueil: () =>
      req<{ profile: ProfilDAccueil | null; espace: PublicSpace | null; enCours?: { nom: string; slug: string }[] }>(DEPART.moiAccueil),
    connexion: (login: string, password: string) =>
      req<{ profile: PublicProfile; espace: PublicSpace | null }>('/api/joueur/connexion', {
        method: 'POST',
        body: JSON.stringify({ login, password }),
      }),
    /** Rend le code de secours — la seule fois où il existe en clair. `origine` : l'écran où il naît, que le QG compte. */
    inscription: (input: { login: string; password: string; name: string; avatar: string; origine: OrigineDUnProfil }) =>
      req<{ profile: PublicProfile; espace: PublicSpace | null; recovery: string }>('/api/joueur/inscription', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    /** L'espace du profil (créé la première fois) et sa console ouverte ici, sans ouvrir le salon. */
    espace: () => req<{ espace: PublicSpace; nouveau: boolean }>('/api/joueur/espace', { method: 'POST' }),
    /** « Ouvrir le salon » : l'espace du profil, sa console ouverte ici, et le code du salon — avec ses équipes préparées, s'il en a. */
    salon: (corps: { equipes?: EquipePreparee[] } = {}) =>
      req<{ espace: PublicSpace; code: string | null; nouveau: boolean }>('/api/joueur/salon', { method: 'POST', body: JSON.stringify(corps) }),
    deconnexion: () => req<{ ok: true }>('/api/joueur/deconnexion', { method: 'POST' }),
    /** Ce qu'il a de neuf à porter, compté : la pastille rouge de « Profil » — rien sans profil. */
    nouveautes: () => req<NouveautesDeLaLoge>('/api/joueur/nouveautes'),
    /**
     * Le compagnon de sa niche et où il en est, tous les siens, et leurs
     * métamorphoses qu'il n'a pas encore vues (`neuves`) — sa page, et sa
     * fiche, ouverte au toucher de la niche ; null et rien sans compagnon. Un
     * serveur d'avant ne dit que le premier.
     */
    niche: () => req<{ niche: CompagnonAcquis | null; compagnons?: CompagnonAcquis[]; neuves?: string[] }>('/api/joueur/niche'),
    /**
     * Ce qu'il règle d'un de ses compagnons, depuis sa niche : son nom (vide, il n'en a plus), la forme qu'il y
     * montre (null : sa plus haute ; 4 : sa métamorphose), ses ornements (`{ guirlande: 'cache' }`, fondus dans ce qu'il avait réglé).
     */
    reglerCompagnon: (compagnon: string, reglage: { nom?: string; montree?: number | null; ornements?: ReglageDesOrnements }) =>
      req<{ profile: PublicProfile }>(`/api/joueur/compagnons/${encodeURIComponent(compagnon)}`, { method: 'PUT', body: JSON.stringify(reglage) }),
    /** Ses soins d'aujourd'hui, pour tous ses compagnons — ses envies, son cadeau, sa complicité, son record, son jardin — et ses trouvailles. */
    soins: () => req<SoinsDuProfil>('/api/joueur/soins'),
    /** Une envie du jour comblée : le goûter, le câlin. */
    combler: (compagnon: string, envie: 'gouter' | 'calin') =>
      req<SoinsDuProfil>(`/api/joueur/compagnons/${encodeURIComponent(compagnon)}/envie`, { method: 'POST', body: JSON.stringify({ envie }) }),
    /** Son cadeau du jour, ses trois envies comblées : tiré une fois ; rouvert, il redonne ce qu'il a donné. */
    ouvrirLeCadeau: (compagnon: string) => req<CadeauOuvert>(`/api/joueur/compagnons/${encodeURIComponent(compagnon)}/cadeau`, { method: 'POST', body: '{}' }),
    /** Une partie de cueillette, écrite : la première du jour comble son envie de jouer. */
    cueillir: (compagnon: string, score: number) =>
      req<CueilletteEcrite>(`/api/joueur/compagnons/${encodeURIComponent(compagnon)}/cueillette`, { method: 'POST', body: JSON.stringify({ score }) }),
    /** Son jardin aménagé, en entier : le serveur vérifie chaque place avant d'écrire. */
    amenager: (compagnon: string, jardin: Readonly<Record<string, string>>) =>
      req<SoinsDuProfil>(`/api/joueur/compagnons/${encodeURIComponent(compagnon)}/jardin`, { method: 'PUT', body: JSON.stringify({ jardin }) }),
    /** Sa réponse à la question d'une annonce : l'indice d'un choix, une note, ou quelques mots. Rend les confettis qu'elle lui rapporte. */
    repondreALAnnonce: (id: string, reponse: number | string) =>
      req<AccuseDeReponse>(`/api/joueur/annonces/${encodeURIComponent(id)}/reponse`, { method: 'POST', body: JSON.stringify({ reponse }) }),
    /**
     * Son année (`shared/annee.ts`, la page `/annee`), ou ce qui la ferme pour lui — bientôt disponible, en
     * maintenance. 401 sans profil : un anonyme n'a pas d'année (invariant 8).
     */
    annee: () => req<AnneeDUnJoueur | { fermee: 'bientot' | 'maintenance' }>('/api/joueur/annee'),
    /** Il a vu son année : l'annonce de l'accueil s'éteint, sur tous ses appareils. 423 si la page s'est fermée entre-temps. */
    anneeVue: () => req<{ accuse: true }>('/api/joueur/annee/vue', { method: 'POST', body: '{}' }),
    /** « Plus tard », sous l'affiche d'une nouveauté : rangée pour lui, sur tous ses appareils ; la pastille de son bouton reste. */
    rangerLAffiche: (id: string) => req<Record<string, never>>(`/api/joueur/affiches/${encodeURIComponent(id)}/ranger`, { method: 'POST', body: '{}' }),
    /** Ce qu'il vient de voir dans sa loge, retenu pour tous ses appareils. */
    retenirLesVus: (vus: VusDeLaLoge) => req<{ ok: true }>('/api/joueur/vus', { method: 'PUT', body: JSON.stringify({ vus }) }),
    /** Ses missions du jour : tirées à sa première visite, ce qui vient d'être fait retenu et dit (`nouvelles`). */
    missions: () => req<MissionsDuJour>(DEPART.missions),
    /**
     * Ouvrir le coffre d'une semaine passée : le tirage se fait une fois. Pas
     * de reprise au réveil du serveur : rejouée, l'ouverture redonnerait le
     * même objet — le geste se refait d'un toucher.
     */
    ouvrirLeCoffre: (semaine: string) => req<{ coffre: CoffreOuvert }>('/api/joueur/coffre', { method: 'POST', body: JSON.stringify({ semaine }) }),
    /**
     * Le Sphinx de l'accueil (`shared/sphinx.ts`) : la visite du jour, la phrase du Divin du moment telle qu'il la voit, et
     * les phrases que tous ont reconstituées — sa page fermée pour lui, `{ fermee }` et rien d'autre. Demandé par la visite
     * quand elle s'ouvre, et par l'album quand sa page des Divins s'ouvre.
     */
    // `?chercher` : cette page sait faire chercher une énigme qu'un autre membre a trouvée (le 16 décembre 2026).
    sphinx: () => req<LeSphinx>('/api/joueur/sphinx?chercher'),
    /**
     * Un geste sur la visite du jour — l'écouter, la remettre à plus tard, répondre, donner sa langue au chat — et son
     * verdict. Pas de reprise au réveil : une réponse rejouée coûterait un essai de plus ; le geste se refait d'un toucher.
     */
    gesteDuSphinx: (geste: GesteDuSphinx, reponse?: string) =>
      req<VerdictDuSphinx>('/api/joueur/sphinx', { method: 'POST', body: JSON.stringify(reponse === undefined ? { geste } : { geste, reponse }) }),
    /**
     * Un geste sur une énigme de la manche des trois énigmes (`{ geste, enigme, reponse? }`) : l'écouter — la règle, ce
     * qu'il avait à apprendre —, la remettre à plus tard, ou y répondre. Pas de reprise au réveil, comme une visite.
     */
    gesteDeLaManche: (geste: GesteDuSphinx, enigme: number, reponse?: string) =>
      req<VerdictDeLaManche>('/api/joueur/sphinx', {
        method: 'POST',
        body: JSON.stringify(reponse === undefined ? { geste, enigme, chercher: true } : { geste, enigme, reponse, chercher: true }),
      }),
    /** « La phrase est retrouvée : la lire » : la phrase entière d'un Divin que tous ont retrouvée, à lui pour de bon. */
    lirePhraseDuSphinx: (divin: string) => req<PhraseLueDuSphinx>('/api/joueur/sphinx/phrase', { method: 'POST', body: JSON.stringify({ divin }) }),
    /** « La finir avec le Sphinx » : ses prochains mots viendront de cette phrase retrouvée ; `null`, du Divin du moment. */
    finirLaPhraseDuSphinx: (divin: string | null) =>
      req<PhraseAFinirDuSphinx>('/api/joueur/sphinx/finir', { method: 'POST', body: JSON.stringify({ divin }) }),
    /** Le descellement du puits a été annoncé à ce profil : il ne se redira plus (`POST /api/puits/annonce`). */
    puitsAnnonce: () => req<{ accuse: true }>('/api/puits/annonce', { method: 'POST', body: '{}' }),
    /**
     * Il a touché l'annonce d'une phrase retrouvée — « La voir » ou sa croix : le serveur ne la redira plus, sur aucun de
     * ses appareils. `enPartant` quand la page part derrière elle (`keepalive`), sans quoi le départ l'emporterait.
     */
    phraseAnnoncee: (divin: string, enPartant = false) =>
      req<{ accuse: true }>('/api/joueur/sphinx/annonce', { method: 'POST', body: JSON.stringify({ divin }), keepalive: enPartant }),
    /**
     * Les Divins descendus sur quelqu'un (le 6 décembre 2026) : chez qui, et leur légende s'il l'a choisie. Hors de la porte
     * du Sphinx : demandé par l'album quand sa page des Divins s'ouvre, le Sphinx fermé ou non.
     */
    divinsDeTous: () => req<DivinsDeTous>('/api/joueur/divins'),
    /** « Il est descendu : lire sa légende » : à lui pour de bon, sur tous ses appareils. */
    lireLaLegende: (divin: string) => req<LegendeLue>('/api/joueur/divins/legende', { method: 'POST', body: JSON.stringify({ divin }) }),
    /** L'accueil a montré la descente d'un Divin : le serveur ne la redira plus, sur aucun de ses appareils. */
    descenteAnnoncee: (divin: string) => req<{ accuse: true }>('/api/joueur/divins/annonce', { method: 'POST', body: JSON.stringify({ divin }) }),
    /**
     * Un mot qu'on lui a dit, inscrit sur un trait de sa phrase : juste et déjà trouvé par quelqu'un, il se retourne ;
     * sinon une erreur de moins pour la journée. Pas de reprise au réveil : rejouée, une erreur compterait deux fois.
     */
    inscrireUnMotDuSphinx: (divin: string, place: number, mot: string) =>
      req<InscriptionDuSphinx>('/api/joueur/sphinx/inscrire', { method: 'POST', body: JSON.stringify({ divin, place, mot }) }),
    /** « À qui demander » : tous ceux qui ont des mots de la phrase d'un Divin, combien, et combien lui en manquent. */
    quiADesMotsDuSphinx: (divin: string) => req<QuiADesMotsDUnePhrase>(`/api/joueur/sphinx/qui?divin=${encodeURIComponent(divin)}`),
    /**
     * Le mot d'une manche qu'il a manquée, rattrapé dans l'album : ouvrir ses trois énigmes, répondre à l'une, ou voir le
     * mot tout de suite. Pas de reprise au réveil : rejouée, une réponse fausse coûterait deux essais.
     */
    rattraperLeSphinx: (corps: { manche: number; geste: GesteDuRattrapage; place?: number; reponse?: string }) =>
      req<VerdictDuRattrapage>('/api/joueur/sphinx/rattrapage', { method: 'POST', body: JSON.stringify(corps) }),
    enregistrer: (patch: {
      name?: string
      avatar?: string
      finition?: FinitionChoisie
      legendaire?: string | null
      titre?: string | null
      vitrine?: string[] | null
      fond?: string | null
      theme?: string | null
      /** Ses thèmes au fil des jours (`RotationDesThemes`), à la place d'un thème. */
      rotation?: { themes: string[]; fetes: boolean }
      gerbe?: string | null
      eclat?: { cle: string; brille: boolean }
      /** Un Éclat en réserve dépensé sur cet avatar : définitif. */
      eclatDeReserve?: string
      /** Le compagnon de sa niche, parmi ceux qu'il a adoptés ; null : la règle (`compagnonDeLaNiche`). */
      niche?: string | null
      /** La tenue qui suit ce qu'il porte : celle que la loge montrait, ou null — aucune. Absente, celle qu'il portait. */
      tenue?: string | null
    }) =>
      // Sa tenue suit ce qu'il porte, d'où qu'il le change — la loge, une fin de partie, la boutique (le 5 décembre
      // 2026) : `tenue: true`, celle qu'il portait avant, sauf si la loge en nomme une, ou aucune. Le serveur ne touche
      // à aucune tenue sans ce champ : une page d'avant ne l'envoie pas. Ses tenues reviennent avec le profil.
      req<{ profile: PublicProfile; tenues?: TenueGardee[] }>('/api/joueur/moi', { method: 'PUT', body: JSON.stringify({ ...patch, tenue: patch.tenue === undefined ? true : patch.tenue }) }),
    /**
     * Acheter un thème en confettis, et le porter aussitôt — ou le garder pour
     * plus tard (`porter: false`). Pas de reprise au réveil du serveur :
     * rejoué, un achat passé répondrait « déjà à toi ». La boutique revient
     * telle que le serveur l'a comptée.
     */
    acheterTheme: (theme: string, porter = true) =>
      req<{ profile: PublicProfile; boutique: BoutiqueDuProfil }>('/api/joueur/themes', {
        method: 'POST',
        body: JSON.stringify({ theme, porter }),
      }),
    /** Adopter un compagnon, à sa première forme : il s'installe dans sa niche, ou attend son tour (`installer: false`). Il ne se porte que dans la loge. */
    acheterCompagnon: (compagnon: string, installer = true) =>
      req<{ profile: PublicProfile; boutique: BoutiqueDuProfil }>('/api/joueur/compagnons', {
        method: 'POST',
        body: JSON.stringify({ compagnon, installer }),
      }),
    /** Acheter un fond des savoirs — le porter aussitôt, ou le garder pour plus tard. Ses fonds reviennent relus, le nouveau compris. */
    acheterFond: (fond: string, porter = true) =>
      req<{ profile: PublicProfile; boutique: BoutiqueDuProfil; fond: string | null; fonds: string[] }>('/api/joueur/fonds', {
        method: 'POST',
        body: JSON.stringify({ fond, porter }),
      }),
    /** Acheter un motif de bordure — le porter aussitôt, ou le garder pour plus tard. Ses motifs reviennent relus, le nouveau compris. */
    acheterMotif: (motif: string, porter = true) =>
      req<{ profile: PublicProfile; boutique: BoutiqueDuProfil; motifChoisi: string | null; motifs: string[] }>('/api/joueur/motifs', {
        method: 'POST',
        body: JSON.stringify({ motif, porter }),
      }),
    /** Ses tenues : une de plus, de ce qu'il porte (sous ce nom, ou celui de son avatar), renommer, retirer — la liste entière revient. */
    garderUneTenue: (nom?: string) => req<{ tenues: TenueGardee[] }>('/api/joueur/tenues', { method: 'POST', body: JSON.stringify({ nom }) }),
    renommerUneTenue: (id: string, nom: string) =>
      req<{ tenues: TenueGardee[] }>(`/api/joueur/tenues/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ nom }) }),
    retirerUneTenue: (id: string) => req<{ tenues: TenueGardee[] }>(`/api/joueur/tenues/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    /** Acheter un Éclat : il attend en réserve dans la loge. La réserve et le solde reviennent. */
    acheterUnEclat: () =>
      req<{ enReserve: number; confettis: { gagnes: number; depenses: number; solde: number } }>('/api/joueur/eclat', { method: 'POST', body: '{}' }),
    /**
     * Poser son envie — l'article de la boutique pour lequel il économise —,
     * ou la retirer (`null`). Une à la fois : la nouvelle remplace l'ancienne.
     * Le serveur refuse en clair ce qui ne se vend pas, ce qu'il a déjà, un
     * thème hors de sa saison, et rend celle qu'il a retenue.
     */
    envie: (envie: Envie | null) =>
      req<{ envie: Envie | null }>('/api/joueur/envie', { method: 'PUT', body: JSON.stringify({ envie }) }),
    /**
     * Changer son mot de passe : il faut l'actuel, ou le code de secours pour
     * qui l'a oublié. La session seule ne suffit pas — un téléphone se prête
     * en soirée. Par le code, la réponse porte le neuf : c'est la seule fois
     * où il existe en clair, et la page doit le montrer.
     */
    motDePasse: (preuve: { current?: string; code?: string; next: string }) =>
      req<{ ok: true; recovery?: string }>('/api/joueur/mot-de-passe', { method: 'POST', body: JSON.stringify(preuve) }),
    /** Le code de secours se consomme : on en rend un neuf. */
    secours: (login: string, code: string, password: string) =>
      req<{ recovery: string; profile: PublicProfile | null; espace?: PublicSpace | null }>('/api/joueur/secours', {
        method: 'POST',
        body: JSON.stringify({ login, code, password }),
      }),
  },
  /**
   * Le quiz du jour, pour les profils : une partie par jour, chronométrée
   * par le serveur. Chaque réponse du serveur remesure l'heure : le chrono
   * d'une question se lit à l'heure du serveur (invariant 6), et ce
   * téléphone-là n'a pas de liaison temps réel pour la mesurer.
   */
  /** La campagne solo : une série qui monte en difficulté, trois vies (`shared/campagne.ts`). */
  campagne: {
    etat: () => req<EtatDeCampagne>(DEPART.campagne),
    /** Ses catégories et ses sujets jouables, les mêmes pour tous : ce que la préparation d'un duel propose. */
    choix: () => req<ChoixDeLaCampagne>('/api/campagne/choix'),
    /** Une série neuve : sur ces catégories (aucune : toutes), ou sur un sujet qui les traverse (`shared/sujets.ts`). */
    commencer: (categories: string[], sujet?: string | null) =>
      req<SerieDeCampagne>('/api/campagne/serie', { method: 'POST', body: JSON.stringify({ categories, ...(sujet && { sujet }) }) }),
    repondre: (serie: string, index: number, choix: number) =>
      req<ReponseDeCampagne>(`/api/campagne/serie/${encodeURIComponent(serie)}/reponse`, { method: 'POST', body: JSON.stringify({ index, choix }) }),
    correction: (serie: string) => req<CorrectionDeCampagne[]>(`/api/campagne/serie/${encodeURIComponent(serie)}/correction`),
    /** « Recommencer » : la série finit là, comme perdue — son record et ses hauts faits lus sur ce qu'elle a joué. */
    abandonner: (serie: string) => req<FinDeSerie>(`/api/campagne/serie/${encodeURIComponent(serie)}/abandon`, { method: 'POST' }),
    /** « Signaler une erreur » sur une question déjà jouée de la série. */
    signaler: (serie: string, index: number, texte: string) =>
      req<{ ok: true }>(`/api/campagne/serie/${encodeURIComponent(serie)}/signalement`, { method: 'POST', body: JSON.stringify({ index, texte }) }),
    /**
     * Le défi de la semaine : une série d'un autre mode — ses réponses, sa
     * correction et ses signalements passent par celles de la série.
     */
    defi: () => req<DefiDeLaSemaine>('/api/campagne/defi'),
    releverLeDefi: () => req<SerieDeCampagne>('/api/campagne/defi', { method: 'POST' }),
    /** Le défi entre amis : le lancer (et jouer sa propre tentative), le relire par son code, le relever, retrouver les siens. */
    duel: {
      /**
       * Le lancer : ses catégories ou son sujet, et contre qui — un duel
       * classé, qui lui part à sa dernière réponse (`adversaire`) ; d'une page
       * d'avant, des amis choisis (`amis`).
       */
      lancer: (categories: string[], sujet?: string | null, amis: string[] = [], adversaire?: string) =>
        req<{ code: string; serie: SerieDeCampagne; enjeu?: EnjeuDuDuel }>('/api/campagne/duel', {
          method: 'POST',
          body: JSON.stringify({ categories, ...(sujet && { sujet }), ...(amis.length > 0 && { amis }), ...(adversaire && { adversaire }) }),
        }),
      lire: (code: string) => req<DuelEntreAmis>(`/api/campagne/duel/${encodeURIComponent(code)}`),
      relever: (code: string) => req<SerieDeCampagne>(`/api/campagne/duel/${encodeURIComponent(code)}`, { method: 'POST' }),
      miens: () => req<ResumeDuDuel[]>('/api/campagne/duels'),
      /** L'envoyer à des amis : il les attend dans leurs duels. */
      envoyer: (code: string, amis: string[]) =>
        req<{ envoyes: number }>(`/api/campagne/duel/${encodeURIComponent(code)}/envoi`, { method: 'POST', body: JSON.stringify({ amis }) }),
    },
    /** Ses amis — ceux avec qui il a joué un défi entre amis — et les défis qu'ils lui ont envoyés ; lus pour un de ses défis, ceux qui l'ont déjà. */
    amis: {
      lire: (duel?: string) => req<MesAmis>(`/api/campagne/amis${duel ? `?duel=${encodeURIComponent(duel)}` : ''}`),
      retirer: (id: string) => req<{ ok: true }>(`/api/campagne/amis/${encodeURIComponent(id)}/retrait`, { method: 'POST' }),
      /** L'ajouter à sa liste, trouvé par son prénom : sans demande ni attente. */
      ajouter: (id: string) => req<{ ok: true }>(`/api/campagne/amis/${encodeURIComponent(id)}/ajout`, { method: 'POST' }),
    },
    /**
     * Le dé, un duel classé contre Automate : tiré sur ses catégories ou son
     * sujet — celui laissé en route reprend, sur les siens. Une série d'un
     * autre mode : ses réponses passent par celles de la série.
     */
    rencontre: {
      commencer: (choix: { categories?: readonly string[]; sujet?: string | null } = {}) =>
        req<RencontreDeCampagne>('/api/campagne/rencontre', {
          method: 'POST',
          body: JSON.stringify({ categories: choix.sujet ? [] : (choix.categories ?? []), ...(choix.sujet && { sujet: choix.sujet }) }),
        }),
      miennes: () => req<MesRencontres>('/api/campagne/rencontres'),
    },
    /**
     * Le carnet de révision (`shared/revision.ts`) : une révision est une
     * série d'un autre mode — ses réponses et ses signalements passent par
     * celles de la série.
     */
    carnet: {
      etat: () => req<EtatDuCarnet>(DEPART.carnet),
      appris: () => req<FaitAppris[]>('/api/campagne/carnet/appris'),
      /**
       * Une révision : celle laissée en route, ou les questions dont le
       * rendez-vous est arrivé — tout le carnet (`tout`), en avance compris ;
       * `recommencer` referme celle laissée en route et en tire une neuve, sur
       * ce qu'elle visait. `categories` ou `sujet` la visent, comme une série.
       */
      reviser: (o: { tout?: boolean; recommencer?: boolean; categories?: readonly string[]; sujet?: string } = {}) =>
        req<SerieDeCampagne>('/api/campagne/revision', { method: 'POST', body: JSON.stringify(o) }),
    },
    /** Les parcours de thème — les sentiers à thème d'avant (`shared/sentiersDeSujets.ts`) : une épreuve de sujet est une série d'un autre mode — sa correction et ses signalements passent par celles de la série. */
    sujets: {
      etat: () => req<EtatDesSujets>(DEPART.sujets),
      commencer: (sujet: string, palier: number) => req<EpreuveDeSujet>('/api/campagne/sujets/epreuve', { method: 'POST', body: JSON.stringify({ sujet, palier }) }),
      repondre: (epreuve: string, index: number, choix: number) =>
        req<ReponseDuSujet>(`/api/campagne/sujets/epreuve/${encodeURIComponent(epreuve)}/reponse`, { method: 'POST', body: JSON.stringify({ index, choix }) }),
    },
    /**
     * Les sentiers du savoir (`shared/sentiers.ts`) : une épreuve est une
     * série d'un autre mode — sa correction et ses signalements passent par
     * celles de la série.
     */
    sentiers: {
      etat: () => req<EtatDesSentiers>(DEPART.sentiers),
      commencer: (branche: string, palier: number) =>
        req<EpreuveDeSentier>('/api/campagne/sentiers/epreuve', { method: 'POST', body: JSON.stringify({ branche, palier }) }),
      repondre: (epreuve: string, index: number, choix: number) =>
        req<ReponseDEpreuve>(`/api/campagne/epreuve/${encodeURIComponent(epreuve)}/reponse`, { method: 'POST', body: JSON.stringify({ index, choix }) }),
      /** L'abandonner — ou, validée, s'arrêter là : sa fin vient avec (`fin`), le portrait se révèle. */
      abandonner: (epreuve: string) =>
        req<EtatDesSentiers & { fin?: FinDEpreuve }>(`/api/campagne/epreuve/${encodeURIComponent(epreuve)}/abandon`, { method: 'POST' }),
      acheterVies: (nombre: number) => req<EtatDesSentiers>('/api/campagne/vies', { method: 'POST', body: JSON.stringify({ nombre }) }),
    },
    /**
     * L'Invasion (`shared/invasion.ts`), sa page (`/invasion`) : un assaut
     * est une série d'un autre mode — sa correction et ses signalements
     * passent par celles de la série.
     */
    invasion: {
      etat: () => req<VueDeLInvasion>(DEPART.invasion),
      // `achat` : un assaut acheté (`PRIX_D_UN_ASSAUT`), ses assauts du jour faits — le serveur écrit l'achat avec lui.
      commencer: (territoire: string, front: string, achat = false) =>
        req<AssautVu>('/api/campagne/invasion/assaut', { method: 'POST', body: JSON.stringify({ territoire, front, ...(achat && { achat: true }) }) }),
      /** La charge du jour, sur le lieu de la bataille : une par jour, hors quota ; laissée, elle se reprend jusqu'à minuit. */
      charger: (territoire: string) => req<AssautVu>('/api/campagne/invasion/charge', { method: 'POST', body: JSON.stringify({ territoire }) }),
      repondre: (assaut: string, index: number, choix: number) =>
        req<ReponseDAssautALaCarte>(`/api/campagne/invasion/assaut/${encodeURIComponent(assaut)}/reponse`, { method: 'POST', body: JSON.stringify({ index, choix }) }),
      /** Le tutoriel de la saison vu ou passé : il ne se rouvre plus de lui-même, et l'annonce de l'accueil s'efface. */
      tutoriel: () => req<{ ok: true }>('/api/campagne/invasion/tutoriel', { method: 'POST' }),
      /** L'arrivée des Amnésiens commencée : le serveur la retient, l'accueil ne la rejoue plus sur aucun appareil. */
      arrivee: () => req<{ ok: true }>('/api/campagne/invasion/arrivee', { method: 'POST' }),
      /** Ses deux onglets, lus à leur ouverture : la chronique de la saison, et ses héros. */
      chronique: () => req<ChroniqueDeLaSaison>('/api/campagne/invasion/chronique'),
      heros: () => req<HerosDeLaSaison>('/api/campagne/invasion/heros'),
      /** La bataille de demain : ses propositions, sa voix, les thèmes qu'on peut proposer — lue à l'ouverture de sa feuille. */
      bataille: () => req<BatailleDeDemain>('/api/campagne/invasion/bataille'),
      /** Sa voix pour la bataille de demain : proposer un thème, ou en rallier un ; le serveur dit quel jour. */
      voter: (sujet: string) => req<BatailleDeDemain>('/api/campagne/invasion/voix', { method: 'POST', body: JSON.stringify({ sujet }) }),
    },
  },
  /**
   * Le Cabinet de curiosités (`shared/cabinet/vues.ts`) : sa traversée,
   * préchargée avec `/cabinet` (`DEPART.cabinet`), un départ, un geste de la
   * traversée à son rang ; un geste d'une partie à son rang, une partie relue
   * (« Mes réponses ») — et, du musée d'avant la traversée, que le serveur sert
   * encore : sa page, une œuvre et son cartel, tes murs, l'achat, la dorure,
   * l'échange d'un jeu de la visite, qui rendent la page du musée d'après.
   * Chaque réponse qui porte `maintenant` remesure l'heure du serveur : ses
   * manches ont de vrais chronos (invariant 6). Un achat ou une dorure portent
   * le prix montré — un prix changé depuis se refuse plutôt que de payer ce
   * qu'il n'a pas vu — et attendent le réveil de l'hébergeur : rejoués, ils ne
   * paient pas deux fois, la base garde chaque œuvre sous sa clé. Ses
   * signalements passent par ceux de la série (`api.campagne.signaler`), à la
   * position de la pièce.
   */
  cabinet: {
    page: () => avecLHeure(() => req<PageDuCabinet>('/api/cabinet')),
    /** Ce que le serveur lit (`DemandeLue`) : une case, une chasse, un jeu libre, et « Retenter » par sa case — jamais l'œuvre. */
    commencer: (demande: DemandeLue) => avecLHeure(() => req<VueDeLaPartie>('/api/cabinet/partie', { method: 'POST', body: JSON.stringify(demande) })),
    geste: gesteDuCabinet,
    partie: (id: string) => avecLHeure(() => req<VueDeLaPartie>(`/api/cabinet/partie/${encodeURIComponent(id)}`)),
    oeuvre: (cle: string) => req<Cartel>(`/api/cabinet/oeuvre/${encodeURIComponent(cle)}`),
    acheter: (cle: string, prix: number) =>
      auReveil(() => avecLHeure(() => req<PageDuCabinet>(`/api/cabinet/oeuvre/${encodeURIComponent(cle)}/achat`, { method: 'POST', body: JSON.stringify({ prix }) }))),
    dorer: (cle: string, prix: number) =>
      auReveil(() => avecLHeure(() => req<PageDuCabinet>(`/api/cabinet/oeuvre/${encodeURIComponent(cle)}/dorure`, { method: 'POST', body: JSON.stringify({ prix }) }))),
    /**
     * Changer le jeu d'une case de la visite pas encore jouée, une fois par jour, pour le jeu que la page a nommé (`jeu`), sur la
     * visite qu'elle a lue (`jour`) : minuit passé, le serveur le refuse en mots plutôt que de changer une case qu'on ne lui a
     * pas montrée — le jeu proposé reste parfois le même quand la case change (`refusDeLEchange`).
     */
    echanger: (k: number, jeu?: CleDeJeu, jour?: string) =>
      avecLHeure(() => req<PageDuCabinet>('/api/cabinet/visite/echange', { method: 'POST', body: JSON.stringify({ case: k, jeu, jour }) })),
    /** Tes murs : les lieux épinglés et les dates rangées — rien n'y court, ils ne portent pas l'heure. */
    murs: () => req<MursDuCabinet>('/api/cabinet/murs'),
    /** La traversée : la dernière, en route ou finie, et la partie de son épreuve à reprendre — son chrono porte l'heure. */
    traversee: () => avecLHeure(() => req<PageDeLaTraversee>(DEPART.cabinet), DEPART.cabinet),
    /** Une traversée qui commence : sa carte et ses trois gardiens — ses cartes se choisissent ensuite, d'un geste. */
    partir: () => avecLHeure(() => req<PageDeLaTraversee>('/api/cabinet/traversee', { method: 'POST', body: '{}' })),
    /** Un geste de la traversée, à son rang : ses cartes, aller, améliorer, acheter, choisir son légendaire, abandonner. */
    enRoute: gesteDeTraversee,
  },
  /**
   * Le puits du Sphinx (`/puits`, `server/src/puits.ts`). Une énigme se joue
   * sur le téléphone, sans attendre le serveur ; ses gestes partent par
   * paquets, et c'est le serveur, en les rejouant, qui dit la partie finie.
   */
  puits: {
    /** La page, ou ce qui la ferme pour lui : scellée (ses maîtres, et combien il en faut) ou en maintenance. */
    page: () => req<PageDuPuits | PuitsFerme>('/api/puits'),
    /**
     * Une corde de son palier (`{ corde }`), celle que le Sphinx invente (`{ invente }`), une énigme de l'atelier (`{ enigme }`), une énigme tirée (`{ moule, niveau }`) — ou une énigme laissée en route à rouvrir (`{ partie }`).
     * `regles` : les règles que la page sait jouer (`REGLES_DU_PUITS`), que le serveur écrit dans la corde d'une partie neuve — la page les dit, ce module ne fait pas venir le catalogue.
     */
    commencer: (demande: ({ corde: number } | { invente: true } | { enigme: string } | { moule: string; niveau?: number } | { partie: string }) & { regles?: number }) =>
      req<PartieDuPuits>('/api/puits/parties', { method: 'POST', body: JSON.stringify(demande) }),
    /** Des gestes de plus, depuis le rang que le téléphone croit envoyé : le serveur dit combien il en tient, et la fin s'il y en a une. */
    jouer: (partie: string, depuis: number, gestes: readonly Geste[], enPartant = false) =>
      req<IssueDesGestes>(`/api/puits/parties/${encodeURIComponent(partie)}/gestes`, { method: 'POST', body: JSON.stringify({ depuis, gestes }), keepalive: enPartant }),
    abandonner: (partie: string) => req<FinDUnePartie>(`/api/puits/parties/${encodeURIComponent(partie)}/abandon`, { method: 'POST', body: '{}' }),
    autresCordes: () => req<{ cordes: EnigmeProposee[]; inventee: CordeDuSphinx | null }>('/api/puits/cordes', { method: 'POST', body: '{}' }),
    /** La solution d'une énigme déjà résolue vient de lui être montrée : ses gains s'arrêtent à sa note. */
    solutionVue: (enigme: string) => req<{ vue: boolean }>('/api/puits/solutions', { method: 'POST', body: JSON.stringify({ enigme }) }),
    /** Les plus profonds, ou ce qui ferme la page pour lui (comme la page elle-même). */
    classement: () => req<ClassementDuPuits | PuitsFerme>('/api/puits/classement'),
    /** « Ma réponse était juste ? » : une réponse que le Sphinx a refusée dans cette partie — le serveur la retrouve dans ses gestes. */
    contester: (partie: string, reponse: string) =>
      req<ReponseContestee>(`/api/puits/parties/${encodeURIComponent(partie)}/contestation`, { method: 'POST', body: JSON.stringify({ reponse }) }),
    /** Le pouce d'une partie finie : levé, baissé, ou retiré (`null`). */
    pouce: (partie: string, pouce: Pouce | null) =>
      req<{ pouce: Pouce | null }>(`/api/puits/parties/${encodeURIComponent(partie)}/pouce`, { method: 'POST', body: JSON.stringify({ pouce }) }),
  },
  /** Les duels classés (`shared/duels.ts`) : sa cote, sa ligue, sa semaine, le classement — leur page, `/duels`. */
  duels: {
    etat: () => req<EtatDesDuels>(DEPART.duels),
    /** La suite de son historique, au « Voir plus » : après le dernier duel qu'il a sous les yeux, sa date puis sa série. */
    historique: (apres: { le: number; cle: string }) => req<PageDHistoire>(`/api/duels/historique?le=${apres.le}&cle=${encodeURIComponent(apres.cle)}`),
    /** Quelqu'un à défier ou à ajouter, par son prénom. */
    chercher: (texte: string) => req<JoueurADefier[]>(`/api/duels/joueurs?q=${encodeURIComponent(texte)}`),
    /** Un joueur touché — sa carte, la préparation ouverte à son adresse : ce que la recherche dirait de lui, s'il est son ami, et sa propre cote. */
    joueur: (profileId: string) => req<FaceAFace>(`/api/duels/joueurs/${encodeURIComponent(profileId)}`),
    /** La feuille des amis : sa liste — qui est en ligne, entre amis réciproques —, qui l'a ajouté, et des joueurs croisés. */
    amis: () => req<AmisDeLaFeuille>('/api/duels/amis'),
    /** Des joueurs croisés — une soirée, un duel, le défi de la semaine, son niveau —, pour « Contre qui ? ». */
    croises: () => req<JoueurCroise[]>('/api/duels/croises'),
  },
  /** Le classement des collectionneurs (`shared/collectionneurs.ts`) : sa page, `/collectionneurs`. */
  collectionneurs: {
    classement: () => req<ClassementDesCollections>(DEPART.collectionneurs),
    /** La vitrine d'un joueur : sa fiche, sa place, ses pièces maîtresses. */
    vitrine: (profileId: string) => req<VitrineDUnCollectionneur>(`/api/collectionneurs/${encodeURIComponent(profileId)}`),
    /** La suite d'un classement, après ce que la page en a déjà : un paquet de places et leurs fiches. */
    suite: (categorie: CategorieDeCollection, depuis: number) => req<SuiteDuClassement>(`/api/collectionneurs/suite/${categorie}?depuis=${depuis}`),
  },
  /**
   * Le Grand Prix d'un jour (`shared/grandPrix.ts`) : chaque réponse qui sert
   * un obstacle porte l'heure du serveur, remesurée (`avecLHeure`) — le chrono
   * de l'obstacle se lit à `serverNow()` (invariant 6).
   */
  grandPrix: {
    etat: () => avecLHeure(() => req<EtatDuGrandPrix>('/api/grand-prix')),
    depart: () => avecLHeure(() => req<EtatDuGrandPrix>('/api/grand-prix/depart', { method: 'POST' })),
    suivante: (course: string) => avecLHeure(() => req<EtatDuGrandPrix>(`/api/grand-prix/course/${encodeURIComponent(course)}/suivante`, { method: 'POST' })),
    repondre: (course: string, position: number, choix: number) =>
      req<EtatDuGrandPrix & { revelation: RevelationDObstacle; tropTard: boolean }>(`/api/grand-prix/course/${encodeURIComponent(course)}/reponse`, {
        method: 'POST',
        body: JSON.stringify({ position, choix }),
      }),
    abandon: (course: string) => req<EtatDuGrandPrix>(`/api/grand-prix/course/${encodeURIComponent(course)}/abandon`, { method: 'POST' }),
    /** Ses flots, pour le carnet des fêtes de « Ma collection » (« Tes Grands Prix »). */
    carnet: () => req<{ flots: FlotDuCarnet[] }>('/api/grand-prix/carnet'),
    /** L'essai de l'administrateur, à tout jour, hors classement. */
    essai: (id: string) => avecLHeure(() => req<EtatDuGrandPrix>(`/api/admin/grand-prix/${encodeURIComponent(id)}/essai`)),
    essayer: (id: string) => avecLHeure(() => req<EtatDuGrandPrix>(`/api/admin/grand-prix/${encodeURIComponent(id)}/essai`, { method: 'POST' })),
  },
  jour: {
    etat: () => avecLHeure(() => req<PartieDuJour>(DEPART.jour), DEPART.jour),
    commencer: () => avecLHeure(() => req<PartieDuJour>('/api/jour/commencer', { method: 'POST' })),
    suivante: () => avecLHeure(() => req<PartieDuJour>('/api/jour/suivante', { method: 'POST' })),
    repondre: (jour: string, index: number, choix: number) =>
      req<RevelationDuJour>('/api/jour/repondre', { method: 'POST', body: JSON.stringify({ jour, index, choix }) }),
    classement: (periode: { jour?: string; mois?: string } = {}) =>
      req<ClassementDuJour>(
        `/api/jour/classement${periode.mois ? `?mois=${periode.mois}` : periode.jour ? `?jour=${periode.jour}` : ''}`,
      ),
    correction: (jour: string) => req<CorrectionDuJour>(`/api/jour/correction/${jour}`),
    /**
     * La question bonus, après les dix : la montrer — son chrono part au
     * serveur, d'où l'heure remesurée —, y répondre, la noter d'un pouce.
     * Chaque réponse rend la question bonus seule, pas la partie.
     */
    bonus: {
      servir: () => avecLHeure(() => req<BonusDuJour & { maintenant: number }>('/api/jour/bonus', { method: 'POST' })),
      repondre: (jour: string, choix: number) => req<BonusDuJour>('/api/jour/bonus/repondre', { method: 'POST', body: JSON.stringify({ jour, choix }) }),
      voter: (jour: string, vote: VoteDuBonus) => req<BonusDuJour>('/api/jour/bonus/vote', { method: 'POST', body: JSON.stringify({ jour, vote }) }),
    },
    signaler: (jour: string, index: number, texte: string) =>
      req<{ ok: true }>('/api/jour/signaler', { method: 'POST', body: JSON.stringify({ jour, index, texte }) }),
    /** Ses questions proposées au quiz du jour, les plus récentes d'abord : où en est chacune (« Tes questions »). */
    propositions: () => req<PropositionDuJoueur[]>('/api/jour/propositions'),
    /** Propose une question au quiz du jour, sa catégorie choisie : le QG la relira — ou, son auteur de confiance, elle passe d'office (`statut` le dit). */
    proposer: (question: QuestionProposee) => req<PropositionDuJoueur>('/api/jour/propositions', { method: 'POST', body: JSON.stringify(question) }),
    /** Des sabliers pour sa série, en confettis — deux au plus en tout : ceux qui l'attendent, et son solde. */
    sablier: (nombre = 1) => req<{ sabliers: number; confettis: SoldeDeConfettis }>('/api/jour/sablier', { method: 'POST', body: JSON.stringify({ nombre }) }),
    /**
     * Le rappel du soir de ce téléphone (`rappel.ts`) : la clé du serveur,
     * puis l'abonnement. Chaque réponse dit son réglage.
     */
    rappel: {
      cle: () => req<{ cle: string; heure: number }>('/api/jour/rappel'),
      abonner: (abonnement: PushSubscriptionJSON, activer = false) =>
        req<ReglagesDesNotifications>('/api/jour/rappel', { method: 'POST', body: JSON.stringify({ abonnement, ...(activer && { activer }) }) }),
      desabonner: (endpoint: string) => req<ReglagesDesNotifications>('/api/jour/rappel', { method: 'DELETE', body: JSON.stringify({ endpoint }) }),
    },
  },
  space: {
    saveSettings: (settings: Partial<SpaceSettings>) =>
      req<{ space: PublicSpace }>('/api/space/settings', { method: 'PUT', body: JSON.stringify(settings) }),
    /** Rattache son profil joueur à son espace : il faut prouver les deux. */
    lierProfil: (login: string, password: string) =>
      req<{ profil: ProfilDeLEspace }>('/api/space/profil', {
        method: 'POST',
        body: JSON.stringify({ login, password }),
      }),
    /** `preuve` : le mot de passe du profil rattaché, ou celui du compte. */
    detacherProfil: (preuve: string) =>
      req<{ profil: null }>('/api/space/profil', { method: 'DELETE', body: JSON.stringify({ preuve }) }),
  },
  /** Réservé à l'administrateur : les comptes des autres animateurs. */
  admin: {
    /** Le QG, ce qui se passe en ce moment : lu en mémoire, la page le redemande toutes les dix secondes. */
    qgDirect: () => req<DirectDuQg>('/api/admin/qg/direct'),
    /** Le QG, la vue d'ensemble : trente jours lus dans la base permanente, redemandés toutes les cinq minutes. */
    qg: () => req<VueDEnsemble>('/api/admin/qg'),
    /** Le journal des gestes, une page à la fois : par sorte, à partir du curseur de la page d'avant. */
    gestes: ({ sorte, cible, suite }: { sorte?: SorteDeGeste | null; cible?: string | null; suite?: string | null } = {}) => {
      const q = new URLSearchParams()
      if (sorte) q.set('sorte', sorte)
      if (cible) q.set('cible', cible)
      if (suite) q.set('suite', suite)
      // Pas `q.size` : un Safari d'avant 17 ne l'a pas, et le filtre se perdait.
      const s = q.toString()
      return req<JournalDuQg>(`/api/admin/gestes${s ? `?${s}` : ''}`)
    },
    /** Le bilan des soirées : trente jours en chiffres, quand on joue, la taille des salles, l'historique du mois. */
    soirees: () => req<PageDesSoirees>('/api/admin/soirees'),
    /** La santé du serveur sur sa période — une heure, une journée, une semaine : ses signaux, ses routes, ses gels, ses versions. */
    serveur: (periode?: PeriodeDuServeur) => req<PageDuServeur>(`/api/admin/serveur${periode ? `?periode=${periode}` : ''}`),
    /** La base et le miroir : la file du miroir de chaque salon, les dernières sauvegardes. */
    base: () => req<BaseDuQg>('/api/admin/base'),
    /** Les alertes et les incidents : chaque règle, son réglage et son état, les incidents des trente jours. */
    regles: () => req<PageDesAlertes>('/api/admin/regles'),
    reglerUneRegle: (cle: CleDeRegle, reglage: { seuil?: number; telephone?: boolean }) =>
      req<PageDesAlertes>(`/api/admin/regles/${cle}`, { method: 'PUT', body: JSON.stringify(reglage) }),
    motDUnIncident: (id: number, mot: string) => req<IncidentDuQg>(`/api/admin/incidents/${id}/mot`, { method: 'POST', body: JSON.stringify({ mot }) }),
    /** Le point du matin : son heure (en minutes depuis minuit, à Paris), sa notification ; rend la page des alertes d'après. */
    reglerLePoint: (reglage: { actif?: boolean; minutes?: number }) => req<PageDesAlertes>('/api/admin/point-du-matin', { method: 'PUT', body: JSON.stringify(reglage) }),
    /** « Hier, en bref » : la veille que la mémoire sait, gardée au serveur jusqu'à minuit. */
    hier: () => req<HierDuQg>('/api/admin/qg/hier'),
    /** L'activité : trente jours de questions jouées et de parties, mode par mode, et ce que chaque profil a joué. */
    activite: () => req<PageDeLActivite>('/api/admin/activite'),
    /** Clore une soirée laissée en plan, comme son animateur l'aurait close : rangée, ses invités crédités. */
    cloreLaSoiree: (spaceId: string) =>
      req<{ close: true; rangee: boolean }>(`/api/admin/soirees/${encodeURIComponent(spaceId)}/clore`, { method: 'POST' }),
    /** Le bandeau rouge et les pages en maintenance, tels qu'ils sont posés. */
    maintenance: () => req<EtatDeLaMaintenance>('/api/admin/maintenance'),
    /** Poser le bandeau, ou le retirer (`null`) ; rend l'état d'après. */
    poserLeBandeau: (texte: string | null) => req<EtatDeLaMaintenance>('/api/admin/maintenance/bandeau', { method: 'PUT', body: JSON.stringify({ texte }) }),
    /** Ce que devient une page : ouverte à tous, en maintenance, bientôt disponible ; rend l'état d'après. */
    changerLaPage: (page: PageEnMaintenance, etat: EtatDUnePage) =>
      req<EtatDeLaMaintenance>(`/api/admin/maintenance/pages/${page}`, { method: 'PUT', body: JSON.stringify({ etat }) }),
    /** Un testeur de plus pour une page bientôt disponible, ou de moins ; rend l'état d'après. */
    ajouterUnTesteur: (page: PageEnMaintenance, profileId: string) =>
      req<EtatDeLaMaintenance>(`/api/admin/maintenance/pages/${page}/testeurs/${encodeURIComponent(profileId)}`, { method: 'PUT' }),
    retirerUnTesteur: (page: PageEnMaintenance, profileId: string) =>
      req<EtatDeLaMaintenance>(`/api/admin/maintenance/pages/${page}/testeurs/${encodeURIComponent(profileId)}`, { method: 'DELETE' }),
    /** Les annonces à tous, et combien de profils recevraient la prochaine. */
    annonces: () => req<PageDesAnnonces>('/api/admin/annonces'),
    /**
     * Une annonce à tous — ou aux seuls profils d'un segment des joueurs —, et ses confettis pour chacun ; `id`, celui de
     * l'envoi : refait, il ne part pas deux fois. Rend la page d'après.
     */
    annoncer: (id: string, message: string, confettis: number, question?: QuestionDAnnonce, segment?: SegmentDesAnnonces | null) =>
      req<PageDesAnnonces>('/api/admin/annonces', { method: 'POST', body: JSON.stringify({ id, message, confettis, ...(question && { question }), ...(segment && { segment }) }) }),
    /** Les joueurs : combien jouent, combien reviennent, les cohortes, les segments, quand on joue, d'où viennent les profils. */
    joueurs: () => req<PageDesJoueurs>('/api/admin/joueurs'),
    /** Combien chaque segment compte de profils : ce que la page des annonces propose. */
    segmentsDesJoueurs: () => req<ComptesDesSegments>('/api/admin/joueurs/segments'),
    /** Le carnet des animateurs : chaque salon ouvert, ses soirées, son rythme, son état ; l'entonnoir d'un nouvel animateur. */
    animateurs: () => req<CarnetDesAnimateurs>('/api/admin/animateurs'),
    /** Combien chaque état du carnet toucherait de titulaires : ce que la page des annonces propose. */
    segmentsDesAnimateurs: () => req<ComptesDesAnimateurs>('/api/admin/animateurs/segments'),
    /** Clore la question d'une annonce : les joueurs ne la voient plus, les résultats restent. Rend la page d'après. */
    cloreLaQuestion: (id: string) => req<PageDesAnnonces>(`/api/admin/annonces/${encodeURIComponent(id)}/cloturer`, { method: 'POST', body: '{}' }),
    /** Retirer une annonce : l'accueil la tait, ses confettis restent offerts. Rend la page d'après. */
    retirerLAnnonce: (id: string) => req<PageDesAnnonces>(`/api/admin/annonces/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    /** Les Grands Prix programmés, ce qu'on peut y mettre en jeu ; un fantôme et de quoi il court ; programmer, retirer. */
    grandsPrix: () => req<PageDesGrandsPrix>('/api/admin/grand-prix'),
    fantome: (profileId: string) => req<ApercuDuFantome>(`/api/admin/grand-prix/fantome/${encodeURIComponent(profileId)}`),
    programmer: (demande: { id?: string; fantome: string; jour: string; titre: string; ruban: string; mot: string; prix: string | null; prixFete: string | null; terrain?: string[] }) =>
      req<PageDesGrandsPrix>('/api/admin/grand-prix', { method: 'POST', body: JSON.stringify(demande) }),
    retirerLeGrandPrix: (id: string) => req<PageDesGrandsPrix>(`/api/admin/grand-prix/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    /** Les saisons de l'Invasion ; en programmer une, la régler, la retirer avant son début. Rend la page d'après. */
    invasion: () => req<PageDeLInvasionAuQg>('/api/admin/invasion'),
    programmerLInvasion: (demande: DemandeDeSaison) => req<PageDeLInvasionAuQg>('/api/admin/invasion', { method: 'POST', body: JSON.stringify(demande) }),
    retirerLaSaison: (id: string) => req<PageDeLInvasionAuQg>(`/api/admin/invasion/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    /** Une saison en cours, fermée à l'instant. */
    arreterLaSaison: (id: string) => req<PageDeLInvasionAuQg>(`/api/admin/invasion/${encodeURIComponent(id)}/arret`, { method: 'POST' }),
    /** Les affiches des nouveautés posées, chacune avec ce qu'elle a fait. */
    affiches: () => req<PageDesAffiches>('/api/admin/affiches'),
    /** Poser une affiche ; `id`, celui de l'envoi : refait, elle ne se pose pas deux fois. Rend la page d'après. */
    mettreALAffiche: (id: string, affiche: DemandeDAffiche) => req<PageDesAffiches>('/api/admin/affiches', { method: 'POST', body: JSON.stringify({ id, ...affiche }) }),
    /** La retirer avant sa fin : l'accueil la tait à tous, sa pastille avec. Rend la page d'après. */
    retirerLAffiche: (id: string) => req<PageDesAffiches>(`/api/admin/affiches/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    /** Ce que chaque annonce a changé : ses destinataires revenus jouer dans les sept jours, face à l'habitude. Lu une fois par jour au serveur. */
    effetsDesAnnonces: () => req<EffetsDesAnnonces>('/api/admin/annonces/effets'),
    /** Ce que chaque affiche a changé : les joueurs de sa page quatorze jours avant et après, ses visiteurs revenus. */
    effetsDesAffiches: () => req<EffetsDesAffiches>('/api/admin/affiches/effets'),
    /** Les repères des courbes : mises en ligne, arrêts nets, pages fermées ou rouvertes, affiches, annonces, réglages — `jours` en arrière. */
    reperes: (jours?: number) => req<ReperesDuQg>(`/api/admin/reperes${jours ? `?jours=${jours}` : ''}`),
    /** Les jours de la mémoire autour d'un repère : quatorze de chaque côté de son jour. */
    joursAutourDUnRepere: (jour: string) => req<JoursDeLAvantApres>(`/api/admin/reperes/avant-apres?jour=${encodeURIComponent(jour)}`),
    /** Les erreurs de la semaine, chacune sous son tri, les modes en panne, et les téléphones que la panne fait sonner. */
    erreurs: () => req<PageDesErreurs>('/api/admin/erreurs'),
    /** Une erreur réglée — avec son mot —, ignorée, ou remise à regarder. Rend la page d'après. */
    trierLErreur: (cle: string, etat: EtatDUneErreur, note: string | null) =>
      req<PageDesErreurs>('/api/admin/erreurs/tri', { method: 'POST', body: JSON.stringify({ cle, etat, note }) }),
    /** Ce téléphone sonnera à la panne d'un mode : l'abonnement que son service de push lui a donné. */
    alerterCeTelephone: (abonnement: PushSubscriptionJSON) =>
      req<PageDesErreurs['alertes']>('/api/admin/alertes/telephones', { method: 'POST', body: JSON.stringify({ abonnement }) }),
    /** Un téléphone ne sonnera plus, par son empreinte — celui-ci, ou un autre de la liste. */
    plusDAlertes: (empreinte: string) => req<PageDesErreurs['alertes']>(`/api/admin/alertes/telephones/${encodeURIComponent(empreinte)}`, { method: 'DELETE' }),
    /** Fait sonner les téléphones prévenus, pour voir. */
    essaiDAlerte: () => req<BilanDUneAlerte & PageDesErreurs['alertes']>('/api/admin/alertes/essai', { method: 'POST' }),
    /** Tous les espaces, chacun avec son titulaire : les salons des profils, les comptes à mot de passe. */
    espaces: () => req<EspaceDAdministration[]>('/api/admin/espaces'),
    /** Fusionner deux identités d'avant : l'espace prend ce profil pour titulaire, ses quiz d'ailleurs le rejoignent. */
    rattacher: (id: string, login: string) =>
      req<{ ok: true; recopies: number; ancien: string | null }>(`/api/admin/espaces/${encodeURIComponent(id)}/titulaire`, {
        method: 'POST',
        body: JSON.stringify({ login }),
      }),
    activation: (id: string) =>
      req<{ activation: Activation }>(`/api/admin/accounts/${id}/activation`, { method: 'POST' }),
    disable: (id: string) => req<{ account: PublicAccount }>(`/api/admin/accounts/${id}/disable`, { method: 'POST' }),
    enable: (id: string) => req<{ account: PublicAccount }>(`/api/admin/accounts/${id}/enable`, { method: 'POST' }),
    update: (id: string, patch: { name?: string; slug?: string }) =>
      req<{ account: PublicAccount }>(`/api/admin/accounts/${id}`, { method: 'PUT', body: JSON.stringify(patch) }),
    /** Un compte désactivé seulement ; tout ce qu'il a laissé part avec lui. */
    /** `reprendre` : ce que ses soirées ont crédité aux joueurs part avec lui. */
    remove: (id: string, credits: 'garder' | 'reprendre') =>
      req<{ ok: true }>(`/api/admin/accounts/${id}?credits=${credits}`, { method: 'DELETE' }),
    /** « Les profils » : ceux qu'on cherche, ou les derniers vus. */
    profils: (cherche: string) =>
      req<{ total: number; profils: ProfilDAdministration[] }>(`/api/admin/profils?q=${encodeURIComponent(cherche)}`),
    /** Supprime un profil et ce qui n'était qu'à lui ; l'espace qu'il tenait reste, détaché. */
    supprimerProfil: (id: string) =>
      req<{ ok: true; salon: 'detache' | null }>(`/api/admin/profils/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    /** La fiche d'un joueur : où il en est dans chaque mode, ses confettis, sa connexion, l'épreuve qui l'attend. */
    fiche: (id: string) => req<FicheDuJoueur>(`/api/admin/profils/${encodeURIComponent(id)}`),
    /** Les gestes de la fiche d'un joueur, chacun noté au journal. */
    offrirDesConfettis: (id: string, confettis: number, mot: string) =>
      req<{ ok: true; confettis: number; mot: string | null }>(`/api/admin/profils/${encodeURIComponent(id)}/confettis`, {
        method: 'POST',
        body: JSON.stringify({ confettis, mot }),
      }),
    /** Un Éclat offert, en réserve : le joueur le dépense sur l'avatar de son choix. */
    offrirUnEclat: (id: string) => req<{ ok: true; enReserve: number }>(`/api/admin/profils/${encodeURIComponent(id)}/eclat`, { method: 'POST', body: '{}' }),
    offrirUnCoffre: (id: string, rang: string, mot: string) =>
      req<{ ok: true; cle: string }>(`/api/admin/profils/${encodeURIComponent(id)}/coffre`, { method: 'POST', body: JSON.stringify({ rang, mot }) }),
    /** Un légendaire offert (`Legendaire.offert`), avec son mot : un seul exemplaire chacun. */
    offrirUnLegendaire: (id: string, legendaire: string, mot: string) =>
      req<{ ok: true; legendaire: string; mot: string | null }>(`/api/admin/profils/${encodeURIComponent(id)}/legendaire`, {
        method: 'POST',
        body: JSON.stringify({ legendaire, mot }),
      }),
    codeDeSecours: (id: string) =>
      req<{ code: string; login: string }>(`/api/admin/profils/${encodeURIComponent(id)}/secours`, { method: 'POST', body: '{}' }),
    renommer: (id: string, nom: string) =>
      req<{ ok: true; nom: string }>(`/api/admin/profils/${encodeURIComponent(id)}/prenom`, { method: 'POST', body: JSON.stringify({ nom }) }),
    suspendre: (id: string) => req<{ ok: true }>(`/api/admin/profils/${encodeURIComponent(id)}/suspendre`, { method: 'POST', body: '{}' }),
    reactiver: (id: string) => req<{ ok: true }>(`/api/admin/profils/${encodeURIComponent(id)}/reactiver`, { method: 'POST', body: '{}' }),
    rouvrirLaConnexion: (id: string) => req<{ ok: true }>(`/api/admin/profils/${encodeURIComponent(id)}/connexion`, { method: 'POST', body: '{}' }),
    libererLEpreuve: (id: string) =>
      req<{ ok: true; sentier: string; palier: number }>(`/api/admin/profils/${encodeURIComponent(id)}/epreuve`, { method: 'POST', body: '{}' }),
    /** Rendre sa traversée du Cabinet bloquée — celle que la page a montrée, et pas une autre : refermée sans rien lui coûter. */
    rendreLaTraversee: (id: string, traversee: string) =>
      req<{ ok: true; id: string }>(`/api/admin/profils/${encodeURIComponent(id)}/traversee`, { method: 'POST', body: JSON.stringify({ traversee }) }),
    /** Le catalogue du serveur, toutes les copies : proposées, publiées, refusées, retirées. */
    catalogue: () => req<EntreeDuCatalogue[]>('/api/admin/catalogue'),
    /** Une copie proposée, questions comprises, pour la relire. */
    entreeDuCatalogue: (id: string) =>
      req<EntreeDuCatalogue & { questions: QuizQuestionDef[] }>(`/api/admin/catalogue/${encodeURIComponent(id)}`),
    statutAuCatalogue: (id: string, statut: StatutAuCatalogue) =>
      req<{ ok: true }>(`/api/admin/catalogue/${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ statut }) }),
    /** Le quiz du jour : la réserve, les signalements, les profils masqués. */
    jour: () => req<AdminDuJour>('/api/admin/jour'),
    /** Ce que le QG suit du quiz du jour : le tirage question par question, le classement du mois, les séries, le rappel du soir. */
    suiviDuJour: () => req<SuiviDuJour>('/api/admin/jour/suivi'),
    prochainesDuJour: () => req<{ id: string; question: QuizQuestionDef; source: string }[]>('/api/admin/jour/prochaines'),
    /** La consigne à coller dans une IA, celle que suit la routine : trente questions. */
    consigneDuJour: () => req<{ consigne: string; joursDAvance: number; aEcrire: number }>('/api/admin/jour/consigne'),
    listeDuJour: (texte: string) =>
      req<{ ajoutees: number; ecartees: { texte: string; raison: string }[]; ignores: string[] }>('/api/admin/jour/liste', {
        method: 'POST',
        body: JSON.stringify({ texte }),
      }),
    garderDuJour: (jour: string, index: number) =>
      req<{ ok: true }>('/api/admin/jour/garder', { method: 'POST', body: JSON.stringify({ jour, index }) }),
    annulerDuJour: (jour: string, index: number) =>
      req<{ ok: true }>('/api/admin/jour/annuler', { method: 'POST', body: JSON.stringify({ jour, index }) }),
    retirerDuJour: (reserveId: string, jour?: string, index?: number) =>
      req<{ ok: true }>('/api/admin/jour/retirer', { method: 'POST', body: JSON.stringify({ reserveId, jour, index }) }),
    profilsDuJour: (q: string) => req<ProfilMasquable[]>(`/api/admin/jour/profils?q=${encodeURIComponent(q)}`),
    masquerDuJour: (profileId: string, masque: boolean) =>
      req<{ ok: true }>('/api/admin/jour/masquer', { method: 'POST', body: JSON.stringify({ profileId, masque }) }),
    /** Les questions que les joueurs proposent au quiz du jour : à relire, relues ce mois-ci, et la file des acceptées. */
    propositionsDuJour: () => req<PropositionsAuQg>('/api/admin/jour/propositions'),
    /** L'accepter, telle qu'on l'a retouchée, sa catégorie et son anecdote données : elle rejoint la réserve, signée. */
    accepterLaProposition: (id: string, question: QuestionProposee & { categorie: string; anecdote: string }) =>
      req<{ ok: true }>(`/api/admin/jour/propositions/${encodeURIComponent(id)}/accepter`, { method: 'POST', body: JSON.stringify({ question }) }),
    /** La refuser, en une phrase que le joueur lira sur son accueil. */
    refuserLaProposition: (id: string, motif: string) =>
      req<{ ok: true }>(`/api/admin/jour/propositions/${encodeURIComponent(id)}/refuser`, { method: 'POST', body: JSON.stringify({ motif }) }),
    /** Lire une question de la file, passée d'office : elle se montre telle qu'elle se jouera — et la question bonus ne se jouera pas pour lui. */
    lireLaQuestionEnFile: (id: string) => req<{ question: QuestionProposee }>(`/api/admin/jour/propositions/${encodeURIComponent(id)}/lire`, { method: 'POST' }),
    /** La retirer de la file avant son jour, en une phrase que son auteur lira sur son accueil. */
    retirerDeLaFile: (id: string, motif: string) =>
      req<{ ok: true }>(`/api/admin/jour/propositions/${encodeURIComponent(id)}/retirer`, { method: 'POST', body: JSON.stringify({ motif }) }),
    /** Annuler pour tous la question bonus d'aujourd'hui : elle ne se joue plus, ce qu'elle a rapporté repart. */
    annulerLeBonus: (jour: string) => req<{ ok: true }>('/api/admin/jour/bonus/annuler', { method: 'POST', body: JSON.stringify({ jour }) }),
    /** La campagne : sa base, et les questions que les joueurs signalent. */
    campagne: () => req<AdminDeLaCampagne>('/api/admin/campagne'),
    garderDeLaCampagne: (questionId: string) => req<{ ok: true }>('/api/admin/campagne/garder', { method: 'POST', body: JSON.stringify({ questionId }) }),
    retirerDeLaCampagne: (questionId: string) => req<{ ok: true }>('/api/admin/campagne/retirer', { method: 'POST', body: JSON.stringify({ questionId }) }),
    /** Corriger une question signalée : sous le même identifiant, ou un neuf si la bonne réponse change. */
    corrigerDansLaCampagne: (questionId: string, correction: CorrectionDeQuestion) =>
      req<QuestionCorrigee>('/api/admin/campagne/corriger', { method: 'POST', body: JSON.stringify({ questionId, correction }) }),
    /** La reclasser : sa catégorie, son sous-thème, sa difficulté estimée. */
    reclasserDansLaCampagne: (questionId: string, classement: Classement) =>
      req<{ ok: true }>('/api/admin/campagne/reclasser', { method: 'POST', body: JSON.stringify({ questionId, classement }) }),
    /** Les signalements : à relire, au quiz du jour et en campagne, et ce qui a été fait des questions relues ces trente jours. */
    signalements: () => req<PageDesSignalements>('/api/admin/signalements'),
    /** Les questions jouées, de la campagne et du quiz du jour : les tuiles, et une page de celles que le filtre retient, dans son ordre. */
    questions: (f: FiltreDesQuestions) => {
      const q = new URLSearchParams()
      if (f.mode) q.set('mode', f.mode)
      if (f.etat !== 'toutes') q.set('etat', f.etat)
      if (f.mot) q.set('mot', f.mot)
      if (f.tri) {
        q.set('tri', f.tri)
        q.set('sens', f.sens)
      }
      if (f.page > 0) q.set('page', String(f.page))
      const s = q.toString()
      return req<PageDesQuestions>(`/api/admin/questions${s ? `?${s}` : ''}`)
    },
    /** La réserve du quiz du jour, la base de la campagne catégorie par marche, le contenu neuf du Cabinet. */
    reserves: () => req<PageDesReserves>('/api/admin/reserves'),
    /**
     * Corriger une question du jour signalée : sa version de la réserve, et le
     * jour qui l'a posée quand la bonne réponse ne change pas ; `annuler`
     * annule aussi ses points pour tous quand elle change.
     */
    corrigerDuJour: (jour: string, index: number, correction: CorrectionDeQuestion, annuler: boolean) =>
      req<{ jourAussi: boolean; nouvelle: boolean; annulee: boolean }>('/api/admin/jour/corriger', {
        method: 'POST',
        body: JSON.stringify({ jour, index, correction, annuler }),
      }),
    /** La reclasser pour ses prochains tirages : sa catégorie — son sous-thème et sa difficulté, si la routine l'a décrite. */
    reclasserDuJour: (jour: string, index: number, classement: Classement) =>
      req<{ ok: true }>('/api/admin/jour/reclasser', { method: 'POST', body: JSON.stringify({ jour, index, classement }) }),
    /** Les sentiers, palier par palier : toutes les branches, ou une seule. */
    sentiers: (branche?: string) => req<AdminDesSentiers>(`/api/admin/campagne/sentiers${branche ? `?branche=${encodeURIComponent(branche)}` : ''}`),
    /** Ce que le QG suit de la campagne : les paliers du jour, le défi de la semaine, les parcours de thème, les vies. */
    suiviDeLaCampagne: () => req<SuiviDeLaCampagne>('/api/admin/campagne/suivi'),
    /** Régler le mélange d'un palier pour les douze sentiers ; null le rend à celui d'origine. */
    reglerLeMelange: (palier: number, melange: Melange | null) =>
      req<{ palier: number; avant: Melange; apres: Melange; origine: boolean }>(`/api/admin/campagne/paliers/${palier}/melange`, {
        method: 'POST',
        body: JSON.stringify({ melange }),
      }),
    /** Ce que le QG suit des duels : les duels classés lancés, les ligues, le classement, ceux qui attendent leur adversaire. */
    suiviDesDuels: () => req<SuiviDesDuels>('/api/admin/duels/suivi'),
    /** Annuler un duel classé que l'adversaire n'a pas commencé : il ne compte pour personne. */
    annulerUnDuel: (code: string) => req<{ ok: true; code: string }>(`/api/admin/duels/${encodeURIComponent(code)}/annuler`, { method: 'POST', body: '{}' }),
    /** L'économie : les confettis gagnés et dépensés, ceux qui circulent, les meilleures ventes, les Éclats et les légendaires. */
    economie: () => req<PageDeLEconomie>('/api/admin/economie'),
    /** Le Cabinet de curiosités : ses traversées sur trente jours, ses jeux, ses cartes, ses gardiens, son contenu, ses joueurs. */
    cabinet: () => req<PageDuCabinetAuQg>('/api/admin/cabinet'),
    /** Le Sphinx de l'accueil : le Divin du moment, l'audience, les visites, la réussite de chaque énigme — jamais une réponse. */
    sphinx: () => req<PageDuSphinxAuQg>('/api/admin/sphinx'),
    /** La réponse d'une énigme : ce geste la range parmi celles que le profil de l'administrateur a vues. */
    reponseDuSphinx: (numero: string) =>
      req<ReponseDuSphinxAuQg>(`/api/admin/sphinx/enigmes/${encodeURIComponent(numero)}/reponse`, { method: 'POST', body: '{}' }),
    /** Le puits du Sphinx : son état, ses parties, la profondeur de tous, chaque énigme écrite — jamais une solution ; ou qu'il n'existe pas ici. */
    puits: () => req<PageDuPuitsAuQg>('/api/admin/puits'),
    /** Les réponses contestées d'une devinette : ce geste la compte d'abord pour vue sur le profil de l'administrateur. */
    reponsesContestees: (enigme: string) =>
      req<ReponsesContesteesAuQg>(`/api/admin/puits/contestations/${encodeURIComponent(enigme)}/reponses`, { method: 'POST', body: '{}' }),
    /** Une réponse proposée, tranchée : acceptée — juste pour les parties à venir — ou refusée. */
    trancherUneReponse: (enigme: string, reponse: string, issue: ReponseTrancheeAuQg['issue']) =>
      req<ReponseTrancheeAuQg>(`/api/admin/puits/contestations/${encodeURIComponent(enigme)}/${issue === 'acceptee' ? 'accepter' : 'refuser'}`, {
        method: 'POST',
        body: JSON.stringify({ reponse }),
      }),
  },
}

/** Un profil tel que l'administration du quiz du jour le trouve. */
export interface ProfilMasquable {
  id: string
  login: string
  nom: string
  avatar: string
  masque: boolean
}

/** Ce que l'administration du quiz du jour montre. */
export interface AdminDuJour {
  reserve: {
    pretes: number
    joursDAvance: number
    posees: number
    retirees: number
    apports: { quand: number; source: string; ajoutees: number; ecartees: { texte: string; raison: string }[] }[]
  }
  signalements: {
    jour: string
    index: number
    reserveId: string
    texte: string
    bonne: string
    joueurs: number
    textes: string[]
    annulee: boolean
    annulable: boolean
  }[]
  masques: ProfilMasquable[]
  /** Une routine remplit la réserve : `RESERVE_TOKEN` est posé sur le serveur. */
  remplissage: { automatique: boolean }
  aujourdhui: string
}

/** Les questions d'un jour, relues : ses réponses, ses anecdotes, et ce qu'on y a fait. */
export interface CorrectionDuJour {
  jour: string
  questions: {
    texte: string
    reponses: string[]
    bonne: number
    categorie: string | null
    anecdote: string | null
    trouveePar: number | null
    choix: number | null
    juste: boolean
    points: number
    /** En combien de temps sa réponse est partie — null sans réponse à temps. */
    ms: number | null
    /** Le chrono de la question, en secondes. */
    duree: number
    /** Ce que la rapidité a payé d'une bonne réponse : le reste de ses points est celui de la bonne réponse. */
    rapidite: number | null
    repondue: boolean
    /** Sa réponse est arrivée après l'échéance : elle n'a pas compté. */
    tropTard?: boolean
    annulee?: boolean
    /** Sa propre question, proposée par lui : il ne l'a pas jouée, elle lui a compté sa moyenne (`points`). */
    tienne?: true
  }[]
  /** La question bonus, au bout : jouée, ou connue d'avance — et à tous une fois le jour clos. */
  bonus?: BonusDuJour
}

/**
 * Une requête qui remesure l'heure du serveur : l'envoi, l'heure qu'il a
 * écrite en répondant (l'en-tête `Date` n'a que la seconde), et le retour —
 * la mesure la plus rapide l'emporte (`shared/clock.ts`). Toute réponse dont
 * la page tient un chrono passe par elle — le quiz du jour, et le Cabinet de
 * curiosités, qui mesurera chacune des siennes ici : sans mesure, le chrono
 * lirait `serverNow()` à l'heure du téléphone (invariant 6). Le QG, dont
 * les pages portent `maintenant` sans rien chronométrer, n'y passe pas.
 * Une réponse préchargée le dit (`prechargee`) : son `adresse` la fait lire
 * dans le préchargement.
 */
export async function avecLHeure<T extends { maintenant: number; prechargee?: true }>(appel: () => Promise<T>, adresse?: string): Promise<T> {
  const sentAt = Date.now()
  const reponse = await appel()
  // La première partie de la page peut être celle que le serveur a fait
  // précharger : son aller-retour se lit alors dans le préchargement.
  const mesure = mesureDeLaReponse(reponse, { sentAt, receivedAt: Date.now() }, () => (adresse ? tempsDuPrechargement(adresse) : null))
  if (mesure) applySample(mesure)
  return reponse
}

/**
 * Un appel qui attend le réveil de l'hébergeur au lieu d'échouer au bout de
 * vingt secondes — voir `shared/reveil.ts`. Seulement pour ce qu'on peut
 * rejouer sans dommage : un essai abandonné a pu arriver quand même.
 */
export function auReveil<T>(appel: () => Promise<T>, attente: Omit<Attente, 'passager'> = {}): Promise<T> {
  return enAttendantLeReveil(appel, { ...attente, passager: e => e instanceof ApiError && e.passager })
}

/**
 * Qui est connecté, demandé une seule fois par page. Les pages publiques
 * s'en servent pour reconnaître l'animateur de l'espace ; un invité reçoit
 * 401, et c'est le cas normal : null, sans bruit. Un serveur qui se réveille
 * n'est pas une console fermée : la lecture l'attend (`auReveil`), comme la
 * première lecture de l'accueil — sinon, au réveil, l'accueil d'un animateur
 * sans profil perdait sa carte « J'anime » jusqu'au rechargement.
 */
let meOnce: Promise<Me | null> | null = null
export function currentMe(): Promise<Me | null> {
  if (!meOnce) meOnce = auReveil(() => api.auth.me()).catch(() => null)
  return meOnce
}

/**
 * Ouvre la console par le profil connecté ici — son espace créé la première
 * fois (`/api/joueur/espace`). « Mes quiz » et « Compte » sont des pièces du
 * menu de tout profil : sans compte d'animateur, ils renvoyaient à une
 * connexion qu'aucun joueur n'avait. Vrai si la console est ouverte ;
 * faux sans profil — la page demande alors la connexion, comme avant.
 */
/**
 * Se connecter là où s'ouvre une console — `/connexion`, l'écran commun :
 * avec son profil d'abord (un seul profil, le choix du 3 octobre 2026), sa
 * console avec — créée s'il n'avait pas encore d'espace —, sinon avec un
 * compte d'animateur d'avant, que la migration n'a pas pu rattacher. Un refus
 * des deux portes remonte en `UnauthorizedError`.
 */
export async function seConnecter(login: string, password: string): Promise<void> {
  try {
    const { espace } = await api.joueur.connexion(login, password)
    if (!espace) await api.joueur.espace()
    return
  } catch (e) {
    if (!(e instanceof UnauthorizedError)) throw e
  }
  await api.auth.login(login, password)
}

export async function ouvrirParLeProfil(): Promise<boolean> {
  try {
    await api.joueur.espace()
    return true
  } catch (e) {
    if (e instanceof UnauthorizedError) return false
    throw e
  }
}

/**
 * Réduit et recompresse la photo dans le navigateur avant l'envoi : une photo
 * de téléphone fait 4 Mo, on n'en garde que ~100 Ko — la base reste légère et
 * l'affichage instantané sur l'écran commun.
 *
 * WebP d'abord, un quart plus léger que le JPEG à qualité égale. Un navigateur
 * qui ne sait pas l'encoder répond avec un autre format : on repasse alors en
 * JPEG plutôt que d'envoyer un PNG de plusieurs mégaoctets.
 */
export async function compressImage(file: File, maxSide = 1280, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Impossible de préparer la photo')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const webp = canvas.toDataURL('image/webp', quality)
  if (webp.startsWith('data:image/webp')) return webp
  return canvas.toDataURL('image/jpeg', quality)
}
