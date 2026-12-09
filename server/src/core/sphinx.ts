import fs from 'node:fs'
import path from 'node:path'
import { SERVEUR } from '../racine'
import { LIGNES_A_PART_DU_SPHINX, estUnePartCommune, type DescenteDUnDivin, type LigneDuSphinx, type PoseDeLaCommune, type ProfileStore, type TrouveurDuSphinx } from '../auth/profiles'
import type { CampagneStore } from './campagne'
import type { JourStore } from './jour'
import { legendeDe } from './divins'
import {
  ENIGME_DECHIREE_EN_LIGNE,
  choisirLaCommune,
  dejaTentee,
  estOuverte,
  finDe,
  lignesDe,
  lireLesMorceaux,
  morceauADonner,
  morceauxDe,
  motDeLaCommune,
  repriseDue,
  repriseLe,
  uneNeuvePeutSOuvrir,
  type CommuneLue,
  type EtatDeLaCommune,
  type PartDUnHabitue,
  type TentativeLue,
} from './enigmeDechiree'
import { tronquer } from '../../../shared/avatars'
import { DIVINS, divin as leDivin, type DivinDeTous, type DivinsDeTous, type LegendeLue } from '../../../shared/divins'
import { jourAvant, jourDe } from '../../../shared/jour'
import { activiteDesJours, hasardDe, type ActiviteDuJour } from '../../../shared/missions'
import { minuitDe } from '../../../shared/qg'
import { JOURS_DU_SPHINX_AU_QG, visitesParJour, type PageDuSphinxAuQg, type ReponseDuSphinxAuQg } from '../../../shared/qgSphinx'
import { nomsAffiches } from '../../../shared/homonymes'
import { apparenceDeLAvatar, type AnnonceDeLAdministrateur } from '../../../shared/profil'
import { lireNombre } from '../../../shared/nombres'
import {
  ERREURS_D_INSCRIPTION_PAR_JOUR,
  ESSAIS_PAR_HABITUE,
  type CommuneDuSphinx,
  type HabitueDuSphinx,
  type MorceauDuSphinx,
  type TentativeDuSphinx,
  type VerdictDeLaCommune,
  essaisDe,
  FENETRE_DE_L_HABITUE,
  GESTES_DU_SPHINX,
  JOURS_DE_L_HABITUE,
  VISITE_CLOSE,
  pourToiDAbord,
  visagesDe,
  type ApercuDeQuiADesMots,
  type EnigmeDuSphinx,
  type EtapeDeLaSolution,
  type EtatDeLaVisite,
  type GesteDuSphinx,
  type InscriptionDuSphinx,
  type QuiADesMots,
  type QuiADesMotsDUnePhrase,
  type SphinxOuvert,
  type MotDeLaPhrase,
  type PhraseAFinir,
  type PhraseAFinirDuSphinx,
  type PhraseDuSphinx,
  type PhraseLueDuSphinx,
  type ProblemeDuSphinx,
  type SorteDePiece,
  type SphinxDesMissions,
  type VerdictDuSphinx,
  type VisiteDuSphinx,
} from '../../../shared/sphinx'

// Le Sphinx de l'accueil, côté serveur (le plan du 24 novembre 2026,
// `retours/2026-11-24/le-sphinx/plan.md`, ses recommandations acceptées) :
// parfois, sur l'accueil d'un habitué, il propose une énigme de 1858 ;
// résolue, elle lui souffle un mot de la phrase du Divin du moment — sa
// légende (`core/divins.ts`). Chacun voit ses mots, et combien tous en ont
// trouvé, jamais lesquels : pour lire la phrase entière, il faut se parler.
//
// Tout se décide ici : les réponses des énigmes ne quittent pas le serveur
// avant la fin de la visite, et une légende n'en sort que mot à mot
// (invariant 21) — la page ne reçoit que des formes et des comptes
// (`shared/sphinx.ts`). Les dérivations sont pures, d'abord ; la classe
// `Sphinx` lit et écrit par le magasin des profils (`profile_sphinx`).

// ── Les barèmes ─────────────────────────────────────────────────────────────

/**
 * Une chance sur trois, chaque jour où aucune énigme ne l'attend — une seule à la fois, qui attend sa fin (le choix du
 * propriétaire du 25 novembre 2026) —, tirée de la graine du profil et du jour.
 */
export const CHANCE_D_UNE_VISITE = 1 / 3
/**
 * Les mots de trois lettres ou moins sont offerts : chaque énigme rapporte un
 * mot qui compte (la décision de la maquette, `README.md`). Sauf un nombre.
 */
export const LETTRES_D_UN_PETIT_MOT = 3
/** Ses premières visites ne posent que des énigmes faciles : on y entre sans se décourager. */
export const VISITES_FACILES = 3
/**
 * Une visite sur cinq pose un problème plutôt qu'une énigme en vers (le choix
 * du propriétaire du 25 novembre 2026 : « une bonne part, et qu'il y en ait
 * assez souvent (1/5 ça serait cool) »), tant qu'il lui en reste à voir — et
 * à défaut d'énigme, un problème toujours.
 */
export const PART_DES_PROBLEMES = 1 / 5
/**
 * Ensuite, une difficulté tirée à ces poids, parmi celles qui lui restent :
 * une difficile une fois sur cinq — le joueur ordinaire s'y trompait avec
 * assurance, au test à l'aveugle.
 */
export const POIDS_DES_DIFFICULTES = { facile: 2, moyenne: 2, difficile: 1 } as const
/**
 * Les problèmes ont les leurs : un tiers de chaque difficulté (le choix du
 * propriétaire du 26 novembre 2026, « des riddles durs », et qu'ils viennent
 * assez souvent) — un problème redoutable environ tous les quarante-cinq jours
 * chez un habitué, quand les poids des énigmes n'en posaient qu'un tous les
 * deux mois et demi. Ses premières visites restent faciles (`VISITES_FACILES`).
 */
export const POIDS_DES_PROBLEMES = { facile: 1, moyenne: 1, difficile: 1 } as const
/** Une réponse tient en une ligne : au-delà, elle se coupe (`tronquer`). */
export const REPONSE_MAX = 80
/** Un mot inscrit sur sa phrase : le plus long d'une légende tient bien en dessous. */
export const MOT_INSCRIT_MAX = 40
/** L'annonce d'une phrase retrouvée nomme les trois premiers à y avoir trouvé un mot, puis dit combien d'autres. */
export const GRACE_A = 3
/** L'énigme déchirée en mémoire se relit au plus toutes les minutes : l'autre serveur d'une mise en ligne a pu y écrire. */
export const COMMUNE_GARDEE_MS = 60_000
/** Ce que le groupe a tenté, les plus récentes d'abord : la page en montre au plus autant. */
export const TENTATIVES_MONTREES = 30
/** Qui tient un morceau : la page en nomme au plus autant, ses amis d'abord, et dit combien d'autres. */
export const TENANTS_NOMMES = 3

/**
 * Les énigmes que le propriétaire connaît déjà — les trois de la maquette,
 * cinq réponses dites dans la conversation du 24 novembre 2026 — : son profil
 * les compte pour vues, une fois au démarrage (`compterLesVuesDuProprietaire`).
 */
export const ENIGMES_DEJA_VUES_DU_PROPRIETAIRE = ['32', '211', '146', '370', '637', '349', '641', '659'] as const
/** Le drapeau, dans `meta`, qui dit qu'elles sont comptées. */
export const DRAPEAU_DES_VUES_DU_PROPRIETAIRE = 'sphinx_vues_du_proprietaire'

/**
 * L'ordre des Divins du moment (la décision 3 du plan, le 24 novembre 2026) :
 * d'abord ceux dont la règle se tente le plus facilement, pour qu'une phrase
 * dévoilée fasse vite descendre un premier Divin — c'est elle qui prouvera
 * aux habitués que le Sphinx dit vrai. Le premier se tente en une partie, à
 * volonté ; le deuxième, en deux jours ; puis ceux d'une seule partie, mais
 * difficile ; ceux de quelques jours d'affilée ; ceux d'une journée entière ;
 * et au bout ceux qui demandent des mois. Pourquoi chacun est à sa place, ce
 * commentaire ne le dit pas : ce serait dire sa règle, que seul
 * `core/divins.ts` porte (invariant 21). Un Divin de plus y prend sa place,
 * sans quoi le Sphinx ne le nommerait jamais (`sphinx-pur.test.ts`).
 */
export const ORDRE_DU_SPHINX: readonly string[] = [
  'dv:osiris',
  'dv:dechu',
  'dv:seraphin',
  'dv:ariane',
  'dv:nike',
  'dv:hecate',
  'dv:helios',
  'dv:athena',
  'dv:lotus',
  'dv:mnemosyne',
  'dv:chronos',
  'dv:demiurge',
  'dv:sisyphe',
  'dv:thot',
  'dv:pantheon',
  'dv:heracles',
  'dv:arbre',
  'dv:artemis',
  'dv:hades',
]

/** Les Divins que le catalogue nomme (`shared/divins.ts`) : un Divin dont le bijou n'est pas peint ne se tire pas. */
const CATALOGUE: ReadonlySet<string> = new Set(DIVINS.map(d => d.key))

// ── Les énigmes ─────────────────────────────────────────────────────────────

export type Difficulte = keyof typeof POIDS_DES_DIFFICULTES

/**
 * Un problème de la réserve, réponse et solution comprises (le souhait du
 * propriétaire du 25 novembre 2026, sur les « Can you solve this riddle? » de
 * TED-Ed) : tiré d'un livre du domaine public, raconté avec nos mots, une
 * réponse fermée — un nombre, ou un choix —, et sa solution pas à pas.
 */
export interface ProblemeDeLaReserve extends Omit<ProblemeDuSphinx, 'reponse'> {
  reponse: { sorte: 'nombre'; valeur: number } | { sorte: 'choix'; propositions: { texte: string; emoji?: string }[]; bonne: number }
  explication: EtapeDeLaSolution[]
}

/** Une énigme de la réserve, réponses comprises : elle ne quitte jamais le serveur telle quelle. */
export interface Enigme {
  numero: string
  sorte: SorteDePiece
  difficulte: Difficulte
  /** Ses vers ; un problème n'en a pas. */
  vers: string[]
  /** La solution de la clé du livre ; d'un problème, sa réponse dite en mots (« sept traversées »). */
  solution: string
  /** Une charade : la clé du livre qui la découpe (« Cher-cher »). */
  cle?: string
  /** Les réponses justes, sans accents ni article. */
  acceptees: string[]
  /** Les réponses qui brûlent : elles ne coûtent pas d'essai. */
  presque: string[]
  /** La page du livre, et celle du fac-similé sur Wikisource. */
  page: string
  facSimile: string
  /** Un problème : son récit, sa question, sa réponse et sa solution. */
  probleme?: ProblemeDeLaReserve
  /**
   * L'énigme déchirée (le 9 décembre 2026, `core/enigmeDechiree.ts`) : un découpage écrit à la main, qui passe devant la
   * règle (`morceauxDe`) — les places de ses lignes, morceau par morceau.
   */
  morceaux?: number[][]
  /** Jugée à l'aveugle, un morceau seul la résout : elle ne se pose pas en commun (`server/scripts/sphinx-morceaux.ts`). */
  commune?: false
}

const FICHIER_DES_ENIGMES = path.join(SERVEUR, 'content/sphinx/enigmes.json')
const FICHIER_DES_PROBLEMES = path.join(SERVEUR, 'content/sphinx/problemes.json')

let reserveLue: { recueil: string; enigmes: Enigme[] } | null = null

const texte = (x: unknown) => (typeof x === 'string' ? x : '')
const textes = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : [])

/**
 * La réserve, lue du disque la première fois. Elle vit sous
 * `server/content/sphinx/`, jamais dans `shared/` : le paquet du navigateur
 * emporterait les réponses (`divins.test.ts` y veille). Illisible, aucune
 * énigme — le Sphinx ne passe plus, et le journal le dit.
 */
function laReserve(): { recueil: string; enigmes: Enigme[] } {
  if (reserveLue) return reserveLue
  try {
    const brut = JSON.parse(fs.readFileSync(FICHIER_DES_ENIGMES, 'utf8')) as { recueil?: unknown; enigmes?: unknown[] }
    const enigmes = (brut.enigmes ?? []).flatMap((e): Enigme[] => {
      const x = e as Record<string, unknown>
      const difficulte = x.difficulte === 'facile' || x.difficulte === 'moyenne' || x.difficulte === 'difficile' ? x.difficulte : null
      if (!texte(x.numero) || !difficulte || !texte(x.solution)) return []
      const vers = textes(x.vers)
      return [
        {
          numero: texte(x.numero),
          sorte: x.sorte === 'charade' ? 'charade' : 'enigme',
          difficulte,
          vers,
          solution: texte(x.solution),
          ...(texte(x.cle) && { cle: texte(x.cle) }),
          acceptees: textes(x.acceptees),
          presque: textes(x.presque),
          page: texte(x.page),
          facSimile: texte(x.fac_simile),
          ...enCommun(x, vers.length),
        },
      ]
    })
    reserveLue = { recueil: texte(brut.recueil), enigmes: [...enigmes, ...lesProblemes()] }
  } catch (e) {
    console.error('[sphinx] la réserve des énigmes ne se lit pas :', e)
    reserveLue = { recueil: '', enigmes: lesProblemes() }
  }
  return reserveLue
}

/**
 * Les problèmes de la réserve (`problemes.json`, à côté des énigmes, serveur
 * seulement : leurs réponses et leurs solutions y sont). Un problème mal
 * formé — sans réponse lisible, une bonne proposition hors de la liste, sans
 * solution pas à pas — ne se pose pas ; un fichier absent ou illisible n'en
 * pose aucun, et les énigmes restent.
 */
function lesProblemes(): Enigme[] {
  let brut: { problemes?: unknown[] }
  try {
    if (!fs.existsSync(FICHIER_DES_PROBLEMES)) return []
    brut = JSON.parse(fs.readFileSync(FICHIER_DES_PROBLEMES, 'utf8')) as { problemes?: unknown[] }
  } catch (e) {
    console.error('[sphinx] la réserve des problèmes ne se lit pas :', e)
    return []
  }
  return (brut.problemes ?? []).flatMap((p): Enigme[] => {
    const probleme = lireUnProbleme(p)
    const x = p as Record<string, unknown>
    const difficulte = x.difficulte === 'facile' || x.difficulte === 'moyenne' || x.difficulte === 'difficile' ? x.difficulte : null
    if (!probleme || !texte(x.numero) || !difficulte || !texte(x.solution)) return []
    return [
      {
        numero: texte(x.numero),
        sorte: 'probleme',
        difficulte,
        vers: [],
        solution: texte(x.solution),
        acceptees: [],
        presque: [],
        page: '',
        facSimile: probleme.source.lien ?? '',
        probleme,
        // Ses lignes à déchirer : ses paragraphes, puis sa question (`lignesDe`).
        ...enCommun(x, probleme.recit.length + 1),
      },
    ]
  })
}

/** Ce que la réserve dit d'une pièce pour l'énigme déchirée : son découpage écrit à la main, vérifié, et son exclusion. */
function enCommun(x: Record<string, unknown>, lignes: number): Pick<Enigme, 'morceaux' | 'commune'> {
  const morceaux = lireLesMorceaux(x.morceaux, lignes)
  return { ...(morceaux && { morceaux }), ...(x.commune === false && { commune: false as const }) }
}

/** Un problème tel que le fichier le dit, vérifié champ par champ ; null s'il ne se pose pas. */
export function lireUnProbleme(brut: unknown): ProblemeDeLaReserve | null {
  const x = (brut ?? {}) as Record<string, unknown>
  const r = (x.reponse ?? {}) as Record<string, unknown>
  const source = (x.source ?? {}) as Record<string, unknown>
  let reponse: ProblemeDeLaReserve['reponse'] | null = null
  if (r.sorte === 'nombre' && typeof r.valeur === 'number' && Number.isFinite(r.valeur)) reponse = { sorte: 'nombre', valeur: r.valeur }
  if (r.sorte === 'choix' && Array.isArray(r.propositions)) {
    const propositions = r.propositions.flatMap(q => {
      const y = (q ?? {}) as Record<string, unknown>
      return texte(y.texte) ? [{ texte: texte(y.texte), ...(texte(y.emoji) && { emoji: texte(y.emoji) }) }] : []
    })
    const bonne = typeof r.bonne === 'number' ? r.bonne : -1
    if (propositions.length >= 2 && propositions.length === r.propositions.length && Number.isInteger(bonne) && bonne >= 0 && bonne < propositions.length) {
      reponse = { sorte: 'choix', propositions, bonne }
    }
  }
  const explication = (Array.isArray(x.explication) ? x.explication : []).flatMap(e => {
    const y = (e ?? {}) as Record<string, unknown>
    return texte(y.dit) ? [{ dit: texte(y.dit), ...(texte(y.etat) && { etat: texte(y.etat) }) }] : []
  })
  const recit = textes(x.recit)
  if (!reponse || !texte(x.titre) || recit.length === 0 || !texte(x.question) || explication.length === 0 || !texte(source.texte)) return null
  return {
    titre: texte(x.titre),
    recit,
    question: texte(x.question),
    ...(texte(x.aide) && { aide: texte(x.aide) }),
    ...(texte(x.figure) && { figure: texte(x.figure) }),
    reponse,
    explication,
    source: { texte: texte(source.texte), ...(texte(source.lien) && { lien: texte(source.lien) }) },
  }
}

/** L'énoncé d'un problème en lignes, tel que le joueur le lit — le QG le montre au toucher de sa ligne, comme des vers. */
function enonceDe(p: ProblemeDeLaReserve): string[] {
  return [...p.recit, p.question, ...(p.aide ? [p.aide] : []), ...(p.reponse.sorte === 'choix' ? p.reponse.propositions.map(q => `— ${q.texte}`) : [])]
}

/** Ce que « Voir la réponse » dit accepté : d'un problème, le nombre attendu ou la bonne proposition. */
function accepteesAuQg(e: Enigme): string[] {
  const r = e.probleme?.reponse
  if (!r) return e.acceptees
  return r.sorte === 'nombre' ? [String(r.valeur)] : [r.propositions[r.bonne].texte]
}

/** Ce que la page reçoit d'un problème : tout, sauf sa réponse et sa solution — elles ne partent qu'une fois la visite close. */
function problemeVu(p: ProblemeDeLaReserve): ProblemeDuSphinx {
  return {
    titre: p.titre,
    recit: p.recit,
    question: p.question,
    ...(p.aide && { aide: p.aide }),
    ...(p.figure && { figure: p.figure }),
    reponse: p.reponse.sorte === 'nombre' ? { sorte: 'nombre' } : { sorte: 'choix', propositions: p.reponse.propositions },
    // Son livre, pas son lien : le livre a sa solution. Le lien part avec elle, une fois la visite close (`visiteDe`).
    source: { texte: p.source.texte },
  }
}

/** Les énigmes de la réserve livrée. */
export const enigmesDuSphinx = (): readonly Enigme[] => laReserve().enigmes

// ── La réponse ──────────────────────────────────────────────────────────────

/**
 * Une réponse telle que le Sphinx la lit : en minuscules, sans accents ni
 * ponctuation — l'apostrophe et le trait d'union deviennent des blancs —,
 * sans « c'est » ni article devant (« le, la, les, l', un, une, des, du, de
 * la, de l' »). « L'éclair », « c'est l'éclair » et « un éclair » disent la
 * même chose. Les chiffres restent : « 0 » répond « zéro ».
 */
export function normaliser(brut: string): string {
  let t = brut
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  t = t.replace(/^c (?:est|etait) /, '')
  t = t.replace(/^(?:de la|de l|les|le|la|l|une|un|des|du) /, '')
  return t
}

/** La même, sans ses blancs : « pente-côte », « pentecôte » et « pente côte » sont une seule réponse. */
const comparable = (s: string) => normaliser(s).replace(/ /g, '')

/** Les petits nombres écrits en lettres, sans accents : « sept » répond « 7 ». Au-delà de vingt, en chiffres. */
const EN_LETTRES = ['zero', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix sept', 'dix huit', 'dix neuf', 'vingt']

/**
 * Un nombre tapé en réponse à un problème : en chiffres, comme on l'écrit en
 * France (`lireNombre` : « 1 000 », « 2,5 »), ou en lettres jusqu'à vingt,
 * avec ou sans article (« sept », « une »). Ce qui ne se lit pas : null — la
 * page le redemande sans coûter d'essai.
 */
export function nombreTape(brut: string): number | null {
  const n = lireNombre(brut.trim())
  if (n !== null && Number.isFinite(n)) return n
  const mots = normaliser(brut)
  const i = mots === 'une' ? 1 : EN_LETTRES.indexOf(mots)
  return i >= 0 ? i : null
}

/**
 * Une réponse telle que le Sphinx la garde et la compare : d'une énigme, lue
 * sans accents ni article (`normaliser`) ; d'un problème à nombre, le nombre ;
 * d'un problème à choisir, la place de la proposition touchée. Illisible, un
 * refus qui dit quoi faire, sans coûter d'essai.
 */
export function lireLaReponse(e: Enigme, brut: string): { lue: string } | { refus: string } {
  const p = e.probleme
  if (!p) {
    const lue = normaliser(brut)
    return lue ? { lue } : { refus: 'Écris ta réponse avant de l’envoyer.' }
  }
  if (p.reponse.sorte === 'choix') {
    const i = /^\d+$/.test(brut.trim()) ? Number(brut.trim()) : -1
    return i >= 0 && i < p.reponse.propositions.length ? { lue: String(i) } : { refus: 'Le Sphinx ne comprend pas ce choix : recharge la page.' }
  }
  const n = nombreTape(brut)
  return n === null ? { refus: 'Écris un nombre : en chiffres, comme 12.' } : { lue: String(n) }
}

/**
 * Le verdict d'une réponse : juste — la solution du livre, ou une réponse
 * acceptée, lue de la même façon que celle du joueur —, brûlante (elle ne
 * coûte pas d'essai), ou fausse. D'un problème, la réponse lue
 * (`lireLaReponse`) est le nombre ou la proposition attendus, ou elle est
 * fausse : rien n'y brûle.
 */
export function jugerLaReponse(e: Enigme, reponse: string): 'juste' | 'brulant' | 'faux' {
  const p = e.probleme
  if (p) return reponse === String(p.reponse.sorte === 'nombre' ? p.reponse.valeur : p.reponse.bonne) ? 'juste' : 'faux'
  const r = comparable(reponse)
  if (!r) return 'faux'
  if (r === comparable(e.solution) || e.acceptees.some(a => comparable(a) === r)) return 'juste'
  if (e.presque.some(p => comparable(p) === r)) return 'brulant'
  return 'faux'
}

// ── L'habitué et la visite ──────────────────────────────────────────────────

/** Ses jours joués sur les derniers (`FENETRE_DE_L_HABITUE`), aujourd'hui compris, à l'heure de Paris, tous modes confondus. */
export function joursJoues(activites: ReadonlyMap<string, ActiviteDuJour>, aujourdhui: string): number {
  let n = 0
  for (let i = 0; i < FENETRE_DE_L_HABITUE; i++) if (activites.get(jourAvant(aujourdhui, i))?.joue) n++
  return n
}

export const estHabitue = (jours: number) => jours >= JOURS_DE_L_HABITUE

/** Le tirage de la visite d'un jour, dans [0, 1[ : la graine `profil|jour`, comme les missions — deux serveurs tirent le même. */
export const tirageDeLaVisite = (graine: string): number => hasardDe(graine)()

/**
 * L'énigme d'une visite : jamais une qu'il a vue ; une fois sur cinq, un
 * problème plutôt qu'une énigme en vers (`PART_DES_PROBLEMES`) ; ses premières
 * visites, une facile (sinon la plus douce qui reste) ; ensuite, une
 * difficulté tirée à ses poids parmi celles qui lui restent, puis une pièce de
 * cette difficulté. Plus rien à lui poser : null, et pas de visite.
 */
export function choisirLEnigme(enigmes: readonly Enigme[], vues: ReadonlySet<string>, visitesAvant: number, hasard: () => number): Enigme | null {
  const pasVues = enigmes.filter(e => !vues.has(e.numero))
  if (pasVues.length === 0) return null
  // Un problème une fois sur cinq (`PART_DES_PROBLEMES`), tant qu'il en reste ; sans énigme, un problème toujours. Le
  // hasard ne se tire que s'il y a un choix à faire : une réserve sans problème garde ses tirages d'avant.
  const problemes = pasVues.filter(e => e.sorte === 'probleme')
  const enVers = pasVues.filter(e => e.sorte !== 'probleme')
  const restantes = problemes.length === 0 ? enVers : enVers.length === 0 ? problemes : hasard() < PART_DES_PROBLEMES ? problemes : enVers
  const par = (d: Difficulte) => restantes.filter(e => e.difficulte === d)
  const difficultes = Object.keys(POIDS_DES_DIFFICULTES) as Difficulte[]
  // Un problème se tire à ses poids à lui (`POIDS_DES_PROBLEMES`) : les redoutables y viennent plus souvent.
  const poids = restantes[0]?.sorte === 'probleme' ? POIDS_DES_PROBLEMES : POIDS_DES_DIFFICULTES
  let parmi: Enigme[]
  if (visitesAvant < VISITES_FACILES) {
    parmi = difficultes.map(par).find(es => es.length > 0)!
  } else {
    const classes = difficultes.filter(d => par(d).length > 0)
    let x = hasard() * classes.reduce((n, d) => n + poids[d], 0)
    const choisie = classes.find(d => (x -= poids[d]) < 0) ?? classes[classes.length - 1]
    parmi = par(choisie)
  }
  return parmi[Math.floor(hasard() * parmi.length)]
}

// ── La phrase d'un Divin ────────────────────────────────────────────────────

/** Un mot : il commence et finit par une lettre ou un chiffre — l'apostrophe et le trait d'union restent dedans. */
const MOT = /[\p{L}\p{N}](?:[\p{L}\p{N}’'-]*[\p{L}\p{N}])?/gu
const LETTRE = /[\p{L}\p{N}]/gu

/** Les nombres écrits en lettres — et leurs ordinaux —, sans accents. */
const NOMBRES = new Set(
  (
    'zero un une deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize vingt vingts ' +
    'trente quarante cinquante soixante septante octante huitante nonante cent cents mille milles million millions ' +
    'milliard milliards premier premiere second seconde deuxieme troisieme quatrieme cinquieme sixieme septieme ' +
    'huitieme neuvieme dixieme onzieme douzieme vingtieme centieme millieme moitie double triple quart tiers ' +
    'dizaine douzaine vingtaine centaine millier milliers'
  ).split(' '),
)

/**
 * Un nombre, en chiffres ou en lettres — un de ses morceaux suffit
 * (« vingt-cinq », « l'un ») : quatorze des petits mots des légendes en sont,
 * et offerts, ils donneraient le seuil d'une règle pour rien. Toujours caché.
 */
export function estUnNombre(mot: string): boolean {
  if (/\p{N}/u.test(mot)) return true
  return mot
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[-’' ]+/)
    .some(morceau => NOMBRES.has(morceau))
}

/** Un mot d'une légende : son texte, caché ou offert, et sa forme — un trait par lettre, l'apostrophe et le trait d'union montrés. */
export interface MotDeLegende {
  texte: string
  cache: boolean
  forme: string
}

/** Les mots d'une légende, dans l'ordre : un mot de trois lettres ou moins est offert, sauf un nombre, toujours caché. */
export function motsDeLaLegende(legende: string): MotDeLegende[] {
  return (legende.match(MOT) ?? []).map(texte => ({
    texte,
    cache: estUnNombre(texte) || (texte.match(LETTRE)?.length ?? 0) > LETTRES_D_UN_PETIT_MOT,
    forme: texte.replace(LETTRE, '_'),
  }))
}

/** Les places des mots cachés d'une légende. */
const cachesDe = (legende: string) => motsDeLaLegende(legende).flatMap((m, i) => (m.cache ? [i] : []))

/**
 * La phrase d'un Divin, telle qu'un profil la voit : la forme de chaque mot,
 * le texte des petits mots offerts et de ceux qu'il a gagnés ; combien tous en
 * ont trouvé, jamais lesquels. Entière — chaque mot, et la légende même — à
 * son porteur, qui la connaît, à qui en a trouvé chaque mot caché, et, une
 * fois dévoilée — reconstituée par tous, ou son Divin descendu sur quelqu'un
 * (`descendu`, le choix du propriétaire du 6 décembre 2026) —, à qui a choisi
 * de la lire (`lue`). Dévoilée et pas encore lue, elle ne s'impose pas (la
 * décision du 24 novembre 2026 : chacun avance à son rythme) : elle dit
 * seulement qu'elle se dévoile à sa demande (`aDevoiler`), et rien de plus ne
 * part vers lui. Un mot qu'il a inscrit lui-même, juste (`appris`,
 * `Sphinx.inscrire`), il le connaît : il se montre à lui, à part des siens, et
 * compte pour la lire entière — trouvés ou appris, tous ses mots cachés, il
 * l'a gagnée en coopérant.
 */
export function phraseVue(
  divin: { key: string; nom: string },
  legende: string,
  {
    siens,
    appris = new Set(),
    deTous,
    porteur = false,
    lue = false,
    descendu = false,
  }: { siens: ReadonlySet<number>; appris?: ReadonlySet<number>; deTous: ReadonlySet<number>; porteur?: boolean; lue?: boolean; descendu?: boolean },
): PhraseDuSphinx {
  const mots = motsDeLaLegende(legende)
  const caches = mots.flatMap((m, i) => (m.cache ? [i] : []))
  const parTous = caches.filter(i => siens.has(i) || deTous.has(i)).length
  const reconstituee = caches.length > 0 && parTous === caches.length
  const devoilee = reconstituee || descendu
  const entiere = porteur || caches.every(i => siens.has(i) || appris.has(i)) || (devoilee && lue)
  return {
    divin,
    mots: mots.map((m, i): MotDeLaPhrase => {
      if (!m.cache) return { forme: m.forme, texte: m.texte, offert: true }
      if (siens.has(i)) return { forme: m.forme, texte: m.texte, sien: true }
      if (appris.has(i)) return { forme: m.forme, texte: m.texte, appris: true }
      return entiere ? { forme: m.forme, texte: m.texte } : { forme: m.forme }
    }),
    aTrouver: caches.length,
    siens: caches.filter(i => siens.has(i)).length,
    appris: caches.filter(i => appris.has(i) && !siens.has(i)).length,
    parTous,
    reconstituee,
    ...(descendu && { descendu: true as const }),
    ...(devoilee && !entiere && { aDevoiler: true as const }),
    ...(entiere && { legende }),
    ...(porteur && { porteur: true as const }),
  }
}

/** Un mot tel qu'on le compare : sans casse, sans accents, ses seules lettres et ses chiffres. */
const lettresDuMot = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

/** Une élision en tête d'un mot (« l’heure », « jusqu’au ») : on peut la taper, ou non. */
const ELISION = /^(?:[cdjlmnst]|qu|jusqu|lorsqu|puisqu|quoiqu)['’]/i

/**
 * Un mot tapé sur un trait de sa phrase est-il ce mot-là ? Comme on le tape :
 * sans casse ni accents, l'apostrophe et le trait d'union comme on veut — et
 * une élision qu'on peut taper ou non (« heure » pour « l’heure »), la forme
 * de la phrase la montrant déjà. Rien de vide, et jamais une partie du mot.
 */
export function motsEgaux(tape: string, texte: string): boolean {
  const lu = lettresDuMot(tape)
  if (!lu) return false
  return lu === lettresDuMot(texte) || lu === lettresDuMot(texte.replace(ELISION, ''))
}

/** La fiche d'un profil telle que `byIds` la rend : l'avatar qu'il porte se lit d'elle. */
type FicheDUnTrouveur = NonNullable<Awaited<ReturnType<ProfileStore['byIds']>>[number]>

/** Un de ceux qui ont des mots d'une phrase, tel que la mémoire du Sphinx le lit : sans son avatar porté ni son nom marqué. */
export interface QuiADesMotsLu {
  id: string
  name: string
  avatar: string
  legendaire: string | null
  mots: number
  pourToi: number
  ami?: true
}

/**
 * À qui demander : ceux qui ont trouvé des mots d'une phrase, combien, et
 * combien lui en manquent — jamais lesquels (invariant 21) : `connus`, les
 * places qu'il lit sur sa phrase, restent ici, et seuls des nombres partent.
 * Dans l'ordre de « Tous » : ses amis d'abord, puis les plus riches en mots,
 * puis les premiers venus ; jamais lui-même, ni un masqué du classement
 * (`masque`), et les suspendus ne sont jamais lus (`motsDuSphinx`). Tous :
 * huit noms et « et 15 autres », qu'on ne pouvait pas ouvrir, jusqu'au
 * 6 décembre 2026 (la fenêtre « À qui demander », `GET /api/joueur/sphinx/qui`).
 */
export function quiADesMotsPour(
  trouveurs: readonly TrouveurDuSphinx[],
  moi: string,
  amis: ReadonlySet<string>,
  masque: (id: string) => boolean,
  connus: ReadonlySet<number>,
): QuiADesMotsLu[] {
  return trouveurs
    .filter(t => t.id !== moi && !masque(t.id) && t.places.length > 0)
    .sort((a, b) => Number(amis.has(b.id)) - Number(amis.has(a.id)) || b.places.length - a.places.length || a.le - b.le || a.id.localeCompare(b.id))
    .map(t => ({
      id: t.id,
      name: t.name,
      avatar: t.avatar,
      legendaire: t.legendaire,
      mots: t.places.length,
      pourToi: t.places.filter(p => !connus.has(p)).length,
      ...(amis.has(t.id) && { ami: true as const }),
    }))
}

/**
 * Combien de mots neufs — que personne n'avait — le Sphinx souffle chaque jour,
 * en moyenne, à tout le serveur (le choix du propriétaire du 25 novembre
 * 2026 : « un mot neuf par jour ») : à quinze habitués, la première phrase
 * tombait en trois jours ; ainsi, une phrase de neuf mots en prend neuf, quel
 * que soit le nombre de joueurs. Les autres énigmes résolues soufflent un mot
 * que d'autres ont déjà trouvé : personne ne repart les mains vides, et les
 * mots neufs, rares, s'échangent (les mots inscrits).
 */
export const MOTS_NEUFS_PAR_JOUR = 1
/** Au plus, un jour de chance : au-delà, plus de mot neuf avant demain — une journée heureuse ne dévoile pas une phrase. */
export const MOTS_NEUFS_PAR_JOUR_MAX = 2
/** Les jours sur lesquels se mesure le rythme des énigmes résolues, que la chance du mot neuf suit. */
export const JOURS_DU_RYTHME = 7
const JOUR_MS = 24 * 3_600_000

/**
 * La chance qu'une énigme résolue sur le Divin du moment souffle le mot neuf
 * — la même pour toutes, à toute heure (le choix du propriétaire du
 * 26 novembre 2026 : le premier résolu du jour l'emportait, et « ça tombe
 * toujours sur celui qui se lève le plus tôt »). Un mot par jour en moyenne
 * (`MOTS_NEUFS_PAR_JOUR`) sur les énigmes résolues de ses derniers jours
 * (`JOURS_DU_RYTHME`, moins s'il est plus jeune — `debut`, son premier mot) :
 * cinq par jour, une chance sur cinq chacune ; une par jour ou moins, toutes.
 * Sans rien d'écrit à côté : les énigmes résolues sont ses visites.
 */
export function chanceDuMotNeuf(resolues: readonly number[], debut: number | null, maintenant: number): number {
  if (debut === null) return 1
  const fenetre = Math.min(JOURS_DU_RYTHME * JOUR_MS, Math.max(JOUR_MS, maintenant - debut))
  const parJour = resolues.filter(t => t > maintenant - fenetre && t <= maintenant).length / (fenetre / JOUR_MS)
  return parJour <= MOTS_NEUFS_PAR_JOUR ? 1 : MOTS_NEUFS_PAR_JOUR / parJour
}

/**
 * Le mot qu'une énigme résolue lui souffle : parmi les mots cachés qu'il n'a
 * pas, d'abord un que personne n'a encore — si la chance du mot neuf est
 * tombée sur lui (`neufPermis`) —, sinon un autre, au hasard de sa graine.
 * Pas cette fois, un que d'autres ont trouvé ; et s'il les a déjà tous, un
 * neuf quand même : le plus assidu ne repart pas les mains vides. Tiré au
 * verdict, pas avant : deux joueurs qui résolvent ensemble le dernier mot
 * inconnu de tous reçoivent l'un ce mot, l'autre un mot déjà trouvé. Il les a
 * tous : null.
 */
export function choisirLeMot(
  caches: readonly number[],
  siens: ReadonlySet<number>,
  deTous: ReadonlySet<number>,
  hasard: () => number,
  { neufPermis = true }: { neufPermis?: boolean } = {},
): number | null {
  const possibles = caches.filter(i => !siens.has(i))
  if (possibles.length === 0) return null
  const neufs = possibles.filter(i => !deTous.has(i))
  const dejaTrouves = possibles.filter(i => deTous.has(i))
  const parmi = neufPermis ? (neufs.length > 0 ? neufs : possibles) : dejaTrouves.length > 0 ? dejaTrouves : neufs
  return parmi[Math.floor(hasard() * parmi.length)]
}

/** Où le Sphinx lit la légende d'un Divin : `legendeDe` en ligne, une phrase inventée au banc (`phraseInventee`). */
export type LireLaLegende = (cle: string) => string | null

/** La phrase d'un Divin, reconstituée par tous : chacun de ses mots cachés trouvé au moins une fois. */
function reconstituee(cle: string, mots: ReadonlyMap<string, ReadonlySet<number>>, legendeDuDivin: LireLaLegende): boolean {
  const legende = legendeDuDivin(cle)
  if (!legende) return false
  const caches = cachesDe(legende)
  return caches.length > 0 && caches.every(i => mots.get(cle)?.has(i))
}

/**
 * Un Divin dévoilé : sa phrase reconstituée par tous, ou lui-même descendu sur
 * quelqu'un (le choix du propriétaire du 6 décembre 2026) — sa légende se lit
 * alors à la demande de chacun, et le Sphinx ne la cherche plus avec tous.
 */
function devoile(cle: string, mots: ReadonlyMap<string, ReadonlySet<number>>, legendeDuDivin: LireLaLegende, descendus: ReadonlySet<string>): boolean {
  return descendus.has(cle) || reconstituee(cle, mots, legendeDuDivin)
}

/**
 * Le Divin du moment, le même pour tout le serveur : le premier de l'ordre
 * (`ORDRE_DU_SPHINX`), au catalogue, qui n'est pas encore dévoilé — tous les
 * profils ensemble n'ont pas trouvé chaque mot caché de sa phrase, et il n'est
 * descendu sur personne (`descendus` : « il ne faut pas avoir une énigme sur un
 * divin déjà dévoilé », le propriétaire, le 6 décembre 2026 ; sa phrase, Léa
 * qui le porte la connaissait déjà entière). Une dérivation de leurs visites
 * et de leurs récompenses, rien d'écrit à côté. Tous dévoilés : null.
 */
export function divinDuMoment(
  mots: ReadonlyMap<string, ReadonlySet<number>>,
  catalogue: ReadonlySet<string> = CATALOGUE,
  legendeDuDivin: LireLaLegende = legendeDe,
  descendus: ReadonlySet<string> = new Set(),
): string | null {
  return ORDRE_DU_SPHINX.find(cle => catalogue.has(cle) && legendeDuDivin(cle) !== null && !devoile(cle, mots, legendeDuDivin, descendus)) ?? null
}

/** Les phrases que tous ont reconstituées, dans l'ordre du Sphinx : ce que l'accueil annonce, et la page du QG. */
export function phrasesReconstituees(
  mots: ReadonlyMap<string, ReadonlySet<number>>,
  catalogue: ReadonlySet<string> = CATALOGUE,
  legendeDuDivin: LireLaLegende = legendeDe,
): { divin: { key: string; nom: string }; legende: string }[] {
  return ORDRE_DU_SPHINX.filter(cle => catalogue.has(cle) && reconstituee(cle, mots, legendeDuDivin)).map(cle => ({
    divin: { key: cle, nom: leDivin(cle)?.nom ?? '' },
    legende: legendeDuDivin(cle)!,
  }))
}

/**
 * Les phrases dévoilées, dans l'ordre du Sphinx : reconstituées par tous, ou
 * d'un Divin descendu (`descendu`) — chacun les lit à sa demande, ou les finit
 * avec le Sphinx s'il le choisit.
 */
export function phrasesDevoilees(
  mots: ReadonlyMap<string, ReadonlySet<number>>,
  catalogue: ReadonlySet<string> = CATALOGUE,
  legendeDuDivin: LireLaLegende = legendeDe,
  descendus: ReadonlySet<string> = new Set(),
): { divin: { key: string; nom: string }; legende: string; descendu: boolean }[] {
  return ORDRE_DU_SPHINX.filter(cle => catalogue.has(cle) && legendeDuDivin(cle) !== null && devoile(cle, mots, legendeDuDivin, descendus)).map(cle => ({
    divin: { key: cle, nom: leDivin(cle)?.nom ?? '' },
    legende: legendeDuDivin(cle)!,
    descendu: descendus.has(cle),
  }))
}

/** D'où le Sphinx lui souffle ses mots : la phrase du Divin du moment, ou une phrase dévoilée qu'il a choisi de finir. */
export interface Souffle {
  divin: string
  pourquoi: 'moment' | 'choisie'
}

/**
 * La phrase dont le Sphinx lui soufflera le prochain mot. D'abord celle qu'il
 * a choisi de finir (`fil` ; le choix du propriétaire du 26 novembre 2026 :
 * « que les gens puissent finir tout seuls […] avoir le choix de continuer à
 * avoir des mots sur un Divin même si ceux-ci ont déjà été découverts »),
 * dévoilée et pas encore connue de lui ; sinon celle du Divin du moment, la
 * chasse commune. Rien d'autre : jusqu'au 6 décembre 2026, quand le Divin du
 * moment n'avait rien à lui souffler, le Sphinx lui finissait de lui-même la
 * plus ancienne des phrases retrouvées — une énigme sur un Divin déjà
 * dévoilé, que le propriétaire ne veut plus (« il ne faut pas avoir une
 * énigme sur un divin déjà dévoilé ») : il ne la finit que choisie. Connaître
 * une phrase : en porter le Divin, l'avoir choisie entière (`lue`), ou en
 * savoir chaque mot caché — trouvé ou appris (`connait`). Rien à souffler :
 * null, et pas de visite.
 */
export function divinDuSouffle({
  moment,
  devoilees,
  fil,
  connait,
}: {
  moment: string | null
  devoilees: readonly string[]
  fil: string | null
  connait: (cle: string) => boolean
}): Souffle | null {
  if (fil && devoilees.includes(fil) && !connait(fil)) return { divin: fil, pourquoi: 'choisie' }
  if (moment && !connait(moment)) return { divin: moment, pourquoi: 'moment' }
  return null
}

// ── Le verdict ──────────────────────────────────────────────────────────────

/** Ce qu'une visite garde d'un geste à l'autre. */
export interface EtatDUneVisite {
  etat: EtatDeLaVisite | 'vue'
  essais: number
  reponses: readonly string[]
}

export type IssueDUnGeste =
  | { refus: string; statut: 400 | 409 }
  | { apres: { etat: EtatDeLaVisite; essais: number; reponses: string[] }; verdict?: VerdictDuSphinx['verdict']; dejaDite?: true }

/**
 * Ce qu'un geste fait d'une visite. Surgir ne la change pas. L'écouter la
 * rouvre — remise à plus tard, elle passe proposée, et reste épinglée tant
 * qu'il ne la finit pas (`Sphinx.decider`) ; une réponse juste la résout ; une qui
 * brûle ne coûte pas d'essai, ni une réponse fausse déjà dite (deux touchers
 * du même bouton) ; la troisième fausse la perd ; « Je donne ma langue au
 * chat » l'abandonne. Close, plus rien ne s'y joue.
 */
export function appliquerLeGeste(v: EtatDUneVisite, geste: GesteDuSphinx, reponse: string | undefined, e: Enigme): IssueDUnGeste {
  if (v.etat === 'vue' || (VISITE_CLOSE as readonly string[]).includes(v.etat)) {
    return { refus: 'Cette énigme est close : le Sphinx reviendra un autre jour.', statut: 409 }
  }
  const reponses = [...v.reponses]
  // Son arrivée sur l'accueil : rien ne change à la visite, seul l'instant s'écrit (`ecoutee_le`, `geste`).
  if (geste === 'surgir') return { apres: { etat: v.etat as EtatDeLaVisite, essais: v.essais, reponses } }
  if (geste === 'ecouter') return { apres: { etat: 'proposee', essais: v.essais, reponses } }
  if (geste === 'plus-tard') return { apres: { etat: 'plus-tard', essais: v.essais, reponses } }
  if (geste === 'chat') return { apres: { etat: 'abandonnee', essais: v.essais, reponses }, verdict: 'abandon' }
  const lu = lireLaReponse(e, reponse ?? '')
  if ('refus' in lu) return { refus: lu.refus, statut: 400 }
  const { lue } = lu
  const verdict = jugerLaReponse(e, lue)
  if (verdict === 'juste') return { apres: { etat: 'resolue', essais: v.essais + 1, reponses }, verdict }
  if (verdict === 'brulant') return { apres: { etat: 'proposee', essais: v.essais, reponses }, verdict }
  if (reponses.includes(lue)) return { apres: { etat: 'proposee', essais: v.essais, reponses }, verdict: 'faux', dejaDite: true }
  const essais = v.essais + 1
  // Trois essais, un seul pour un problème à choisir (`essaisDe`) : à trois, on essaierait toutes les propositions.
  return essais >= essaisDe(e)
    ? { apres: { etat: 'perdue', essais, reponses: [...reponses, lue] }, verdict: 'perdu' }
    : { apres: { etat: 'proposee', essais, reponses: [...reponses, lue] }, verdict: 'faux' }
}

// ── Le Sphinx, sur le serveur ───────────────────────────────────────────────

export interface DepsDuSphinx {
  profiles: Pick<
    ProfileStore,
    | 'lecturesDuSphinx'
    | 'visitesDuSphinx'
    | 'poserUneVisiteDuSphinx'
    | 'ecrireUnGesteDuSphinx'
    | 'motsDuSphinx'
    | 'divinsOf'
    | 'compterDesEnigmesPourVues'
    | 'lecturesDuSphinxAuQg'
    | 'compterUneEnigmePourVue'
    | 'retenirUnePhraseDuSphinx'
    | 'choisirLaPhraseAFinir'
    | 'inscrireUnMotDuSphinx'
    | 'byId'
    | 'byIds'
    | 'divinsDescendus'
    | 'descentesEnMemoire'
    | 'avatarPorte'
    | 'apparenceDe'
    | 'communeDuSphinx'
    | 'poserLaCommuneDuSphinx'
    | 'entendreLaCommuneDuSphinx'
    | 'tenterLaCommuneDuSphinx'
    | 'resoudreLaCommuneDuSphinx'
  >
  jour: Pick<JourStore, 'activiteDepuis'>
  campagne: Pick<CampagneStore, 'activiteDepuis' | 'amisDe'>
  /** Un profil masqué du classement (`JourStore.estMasque`) : il ne paraît pas parmi ceux à qui demander. */
  masque?: (profileId: string) => boolean
  /** L'horloge du quiz du jour, que les tests font passer minuit. */
  maintenant: () => number
  /** Le tirage de la visite, dans [0, 1[ : les tests le fixent (`tirageDuSphinx`). */
  tirage?: (graine: string) => number
  /** La réserve : les tests en posent une à eux (`enigmesDuSphinx`). */
  enigmes?: readonly Enigme[]
  /**
   * Une phrase inventée, que le Sphinx lit à la place de la légende de chaque
   * Divin (`phraseInventeeDuSphinx`) : pour les épreuves et les photos des
   * écrans, qui ne doivent jamais montrer une vraie légende — le propriétaire
   * joue aussi, et une forme de phrase, ses petits mots offerts, en disent
   * déjà trop. Jamais posée en ligne : `index.ts` ne la passe pas
   * (`sphinx-ecran.test.ts`). Toutes les légendes à la fois, pas celle du seul
   * Divin du moment : une phrase reconstituée fait passer au suivant, dont la
   * vraie forme se serait montrée.
   */
  phraseInventee?: string
  /**
   * L'énigme déchirée allumée (le plan du 9 décembre 2026) : les épreuves et les photos la veulent ; en ligne, elle
   * attend ses écrans (`ENIGME_DECHIREE_EN_LIGNE`).
   */
  dechiree?: boolean
}

/**
 * Ce qu'une lecture décide : ce que la ligne des missions en dit, la visite à poser si elle vient d'être tirée, et ce
 * qu'elle écrit de l'énigme déchirée — la reprendre, en ouvrir une, lui en donner un morceau.
 */
export interface DecisionDuSphinx {
  champ?: SphinxDesMissions
  aPoser?: { jour: string; enigme: string; divin: string; quand: number }
  commune?: PoseDeLaCommune
}

/**
 * Un refus qui se dit avec son statut : pas de visite (404), une visite close ou déjà changée (409), un geste illisible
 * (400), plus d'erreur permise aujourd'hui pour inscrire un mot (429).
 */
export interface RefusDuSphinx {
  refus: 400 | 404 | 409 | 429
  error: string
}

/** Le premier instant d'un jour de Paris : midi en temps universel tombe toujours dans le même jour de Paris. */
function minuitDuJour(jour: string): number {
  const [a, m, j] = jour.split('-').map(Number)
  return minuitDe(Date.UTC(a, m - 1, j, 12))
}

/**
 * Une visite, et pas une ligne à part — une énigme comptée pour vue, une
 * phrase lue ou annoncée (`LIGNES_A_PART_DU_SPHINX`) : ni ses premières
 * visites faciles, ni la visite du jour, ni les comptes du QG ne les lisent.
 */
type Visite = LigneDuSphinx & { etat: EtatDeLaVisite }
const estUneVisite = (l: LigneDuSphinx): l is Visite => !(LIGNES_A_PART_DU_SPHINX as readonly string[]).includes(l.etat) && !estUnePartCommune(l)
const estClose = (v: Visite) => (VISITE_CLOSE as readonly string[]).includes(v.etat)

/** Ses visites, de la plus ancienne à la dernière — par leur jour, que la base range déjà, sans les lignes à part. */
const sesVisites = (lignes: readonly LigneDuSphinx[]): Visite[] => lignes.filter(estUneVisite).sort((a, b) => (a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : 0))

/**
 * La visite qu'il a devant lui : sa dernière tant qu'elle n'est pas close, de
 * quelque jour qu'elle date, ou finie aujourd'hui. Une énigme attend sa fin
 * (le choix du propriétaire du 25 novembre 2026 : « garder l'énigme pas
 * uniquement la journée mais jusqu'à la résolution ») : elle mourait à minuit,
 * comptée pour vue sans avoir été jouée, et le Sphinx en reposait une autre
 * trois jours plus tard à qui n'en voulait pas. Finie aujourd'hui, c'est encore
 * la sienne du jour : aucune autre ne vient avant demain. Une visite d'avant,
 * restée ouverte sous la règle de minuit et qu'une autre a suivie, ne revient
 * pas : seule la dernière peut attendre — il n'en vient une neuve qu'une fois
 * la dernière close.
 */
export function visiteEnCours(lignes: readonly LigneDuSphinx[], aujourdhui: string): Visite | undefined {
  const derniere = sesVisites(lignes).at(-1)
  if (!derniere || !estClose(derniere)) return derniere
  return derniere.jour === aujourdhui || (derniere.closeLe !== null && jourDe(derniere.closeLe) === aujourdhui) ? derniere : undefined
}

/**
 * La visite qui suit celle-ci surgit-elle ? Seulement s'il a joué celle d'avant
 * — une réponse au moins, juste ou fausse — ; sa toute première, toujours. Qui
 * donne sa langue au chat sans rien essayer, ou laisse l'énigme sans y toucher,
 * n'en veut pas : la suivante s'épingle sans l'interpeller, et c'est à lui de
 * l'ouvrir (le choix du propriétaire du 25 novembre 2026 : « il s'en fout de
 * ça »). Une réponse qui brûle ne s'écrit pas : elle ne compte pas.
 */
export const laSuivanteSurgit = (precedente: Pick<LigneDuSphinx, 'essais'> | undefined): boolean => !precedente || precedente.essais > 0

/**
 * Le Sphinx lui est-il déjà apparu ? Une de ses visites — celle d'aujourd'hui
 * comprise — a surgi, s'est écoutée ou s'est jouée (`ecouteeLe`, ou plus
 * seulement proposée) : il a entendu sa présentation, au moins le début, sur
 * ce téléphone ou un autre, et la page la lui laisse passer. Une visite
 * épinglée sans jamais s'ouvrir n'en est pas une : il n'a rien entendu.
 */
export const dejaApparu = (lignes: readonly LigneDuSphinx[]): boolean => lignes.some(l => estUneVisite(l) && (l.ecouteeLe !== null || l.etat !== 'proposee'))

/** Les Divins dont il a choisi de lire la phrase retrouvée : pour de bon, sur tous ses appareils. */
const sesPhrasesLues = (lignes: readonly LigneDuSphinx[]) => new Set(lignes.flatMap(l => (l.etat === 'lue' ? [l.divin] : [])))

/** Ses mots d'un Divin : les places gagnées par ses visites. */
const sesMots = (lignes: readonly LigneDuSphinx[], divin: string) =>
  new Set(lignes.flatMap(l => (l.divin === divin && l.mot !== null ? [l.mot] : [])))

/**
 * Ses mots appris d'un Divin : les places qu'il a inscrites, justes — une ligne
 * à part chacune (`appris`, son jour `appris:<Divin>:<place>`), sans `mot` :
 * un mot appris n'est pas trouvé, ni les mots de tous ni les crédits ne le
 * comptent.
 */
const sesAppris = (lignes: readonly LigneDuSphinx[], divin: string) =>
  new Set(lignes.flatMap(l => (l.etat === 'appris' && l.divin === divin ? [Number(l.jour.slice(l.jour.lastIndexOf(':') + 1))] : [])))

/** Ce qu'il connaît d'un Divin : ses mots trouvés et ceux qu'il a appris — le Sphinx ne lui souffle ni les uns ni les autres. */
const cequIlSait = (lignes: readonly LigneDuSphinx[], divin: string) => new Set([...sesMots(lignes, divin), ...sesAppris(lignes, divin)])

/** La phrase retrouvée qu'il a choisi de finir avec le Sphinx (sa ligne `fil`), ou null. */
const sonFil = (lignes: readonly LigneDuSphinx[]): string | null => lignes.find(l => l.etat === 'fil')?.divin || null

/** Le jour des erreurs d'inscription d'un jour de Paris : une ligne à part, ses erreurs dans `essais`. */
const jourDesErreurs = (aujourdhui: string) => `inscrits:${aujourdhui}`

/**
 * La descente d'un Divin annoncée sur l'accueil se retient comme une phrase annoncée (`annoncee`), sous sa propre clé : la
 * phrase du même Divin, retrouvée par l'énigme, s'annonce à part.
 */
export const cleDeLaDescente = (cle: string) => `descendu:${cle}`

export class Sphinx {
  /**
   * Les mots trouvés par tous, Divin par Divin : lus une fois par processus
   * (`ProfileStore.motsDuSphinx`), tenus à jour à chaque mot gagné, oubliés
   * quand un profil s'en va (`oublier`). Deux serveurs d'une mise en ligne
   * peuvent s'écarter d'un mot le temps qu'elle dure : le Divin du moment n'en
   * dépend que pour un mot.
   */
  private mots: Map<string, Set<number>> | null = null
  /**
   * Lus avec eux, tenus de même : le premier instant où chaque mot de chaque
   * Divin a été trouvé (`divin|mot`) — le jour d'une phrase reconstituée —, et
   * ceux qui y ont trouvé un mot, du premier au dernier — les crédits de
   * l'annonce de l'accueil.
   */
  private premiers = new Map<string, number>()
  private trouveurs = new Map<string, TrouveurDuSphinx[]>()
  /**
   * Lues avec eux, tenues de même : les instants des énigmes résolues sur le
   * Divin du moment de leur temps, ces derniers jours (`JOURS_DU_RYTHME`) — le
   * rythme que suit la chance du mot neuf (`chanceDuMotNeuf`). Un mot soufflé
   * d'une phrase déjà retrouvée n'y compte pas : il ne pouvait pas être neuf.
   */
  private resolues: number[] = []
  private enLecture: Promise<void> | null = null
  /** Le tour de lecture : un oubli pendant une lecture ne laisse pas celle-ci poser des mots d'avant. */
  private tour = 0
  /** Une écriture à la fois par profil : deux touchers de « Répondre » ne coûtent pas deux essais à la même lecture. */
  private enCours = new Map<string, Promise<unknown>>()

  /**
   * Les habitués que le Sphinx a vus aujourd'hui, sur leur accueil — la ligne
   * des missions, qui juge leurs jours joués de toute façon, sa page ouverte
   * ou non — : l'audience du QG, sans rien relire ni rien écrire (la page
   * ajoute ceux qu'il a visités, lus dans leurs lignes). En mémoire, oubliée à
   * minuit et au redémarrage.
   */
  private habitues: { jour: string; ids: Set<string> } = { jour: '', ids: new Set() }

  /**
   * L'énigme déchirée du moment et ce que chacun en tient, en mémoire : lue avec les mots de tous, tenue à chaque
   * écriture — qui la relit dans son lot —, et relue au plus toutes les minutes (`COMMUNE_GARDEE_MS`) : l'autre serveur
   * d'une mise en ligne a pu y écrire. Une seule lecture à la fois.
   */
  private commune: { etat: EtatDeLaCommune; lu: number } | null = null
  private communeEnLecture: Promise<void> | null = null

  constructor(private deps: DepsDuSphinx) {}

  /** L'énigme déchirée allumée : au banc et aux photos, et en ligne quand ses écrans le seront. */
  private get dechiree(): boolean {
    return this.deps.dechiree ?? ENIGME_DECHIREE_EN_LIGNE
  }

  /** Est-il un habitué aujourd'hui ? Retenu pour le QG s'il l'est. */
  noterLHabitue(profileId: string, aujourdhui: string, activites: ReadonlyMap<string, ActiviteDuJour>): boolean {
    const habitue = estHabitue(joursJoues(activites, aujourdhui))
    if (habitue) {
      if (this.habitues.jour !== aujourdhui) this.habitues = { jour: aujourdhui, ids: new Set() }
      this.habitues.ids.add(profileId)
    }
    return habitue
  }

  private unALaFois<T>(profileId: string, travail: () => Promise<T>): Promise<T> {
    const avant = this.enCours.get(profileId) ?? Promise.resolve()
    const suite = avant.then(travail)
    const fin = suite.catch(() => {})
    this.enCours.set(profileId, fin)
    void fin.then(() => {
      if (this.enCours.get(profileId) === fin) this.enCours.delete(profileId)
    })
    return suite
  }

  private get enigmes(): readonly Enigme[] {
    return this.deps.enigmes ?? enigmesDuSphinx()
  }

  /**
   * La légende d'un Divin telle que le Sphinx la lit : la sienne, ou la phrase
   * inventée du banc — pour les seuls Divins qui ont une légende, que la
   * liste de ceux qu'il peut nommer ne change pas.
   */
  private legende: LireLaLegende = cle => {
    const vraie = legendeDe(cle)
    return vraie !== null && this.deps.phraseInventee ? this.deps.phraseInventee : vraie
  }

  private enigme(numero: string): Enigme | undefined {
    return this.enigmes.find(e => e.numero === numero)
  }

  /**
   * Les Divins descendus sur quelqu'un, de la mémoire des profils
   * (`ProfileStore.divinsDescendus`, que `pret` fait lire) : dévoilés, le
   * Sphinx ne les cherche plus avec tous. Jamais lus, aucun.
   */
  private descendus(): ReadonlySet<string> {
    return new Set(this.deps.profiles.descentesEnMemoire()?.keys() ?? [])
  }

  /** Le Divin du moment, à cet instant : ni reconstitué, ni descendu. */
  private moment(): string | null {
    return divinDuMoment(this.motsDeTous(), undefined, this.legende, this.descendus())
  }

  /**
   * Les mots de tous et les Divins descendus, lus s'ils ne le sont pas : une lecture à la fois, partagée. Les Divins
   * descendus viennent du même lot que les mots de tous (`ProfileStore.motsDuSphinx`) ; lus, leur liste se relit seule à
   * son heure (au plus toutes les dix minutes, `divinsDescendus`) — jamais un aller-retour de plus à la première lecture.
   */
  pret(): Promise<void> {
    // L'énigme déchirée de front avec les mots de tous : la ligne des missions n'attend pas un aller-retour de plus.
    return Promise.all([this.motsPrets(), this.communePrete()])
      .then(() => this.deps.profiles.divinsDescendus())
      .then(() => {})
  }

  /** L'énigme déchirée, lue si elle ne l'est pas ou plus depuis une minute ; éteinte, rien. */
  private communePrete(): Promise<void> {
    if (!this.dechiree) return Promise.resolve()
    if (this.commune && this.deps.maintenant() - this.commune.lu < COMMUNE_GARDEE_MS) return Promise.resolve()
    if (!this.communeEnLecture) {
      this.communeEnLecture = this.deps.profiles.communeDuSphinx().then(
        etat => {
          this.garderLaCommune(etat)
          this.communeEnLecture = null
        },
        e => {
          this.communeEnLecture = null
          // Relue en retard, elle reste celle d'avant ; jamais lue, l'erreur remonte : les missions taisent le Sphinx.
          if (!this.commune) throw e
        },
      )
    }
    return this.communeEnLecture
  }

  private garderLaCommune(etat: EtatDeLaCommune): void {
    this.commune = { etat, lu: this.deps.maintenant() }
  }

  /** Les mots de tous, lus s'ils ne le sont pas : une lecture à la fois, partagée. */
  private motsPrets(): Promise<void> {
    if (this.mots) return Promise.resolve()
    if (!this.enLecture) {
      const tour = this.tour
      this.enLecture = this.deps.profiles.motsDuSphinx(this.deps.maintenant() - (JOURS_DU_RYTHME + 1) * JOUR_MS).then(
        ({ mots, premiers, trouveurs, resolues }) => {
          if (tour === this.tour) {
            this.mots = mots
            this.premiers = premiers
            this.trouveurs = trouveurs
            // Une résolution compte au rythme si sa phrase n'était pas encore retrouvée : jusqu'à l'instant de son dernier mot.
            const retrouveeLe = (cle: string): number | null => {
              const caches = cachesDe(this.legende(cle) ?? '')
              if (caches.length === 0 || !caches.every(i => mots.get(cle)?.has(i))) return null
              return Math.max(...caches.map(i => premiers.get(`${cle}|${i}`) ?? 0))
            }
            this.resolues = resolues.flatMap(r => {
              const le = retrouveeLe(r.divin)
              return le === null || r.le <= le ? [r.le] : []
            })
          }
          this.enLecture = null
        },
        e => {
          this.enLecture = null
          throw e
        },
      )
    }
    return this.enLecture
  }

  private motsDeTous(): Map<string, Set<number>> {
    return this.mots ?? new Map()
  }

  /**
   * Combien de mots neufs le Sphinx a soufflés aujourd'hui, à tout le serveur :
   * le premier instant de chaque mot trouvé, en mémoire (`premiers`, relu au
   * démarrage, tenu à chaque mot gagné). Deux serveurs d'une mise en ligne
   * peuvent en souffler un de plus le temps qu'elle dure, comme deux joueurs
   * qui résolvent au même instant : un jour à un mot de plus, rien de pire.
   */
  private motsNeufsDuJour(aujourdhui: string): number {
    let n = 0
    for (const le of this.premiers.values()) if (jourDe(le) === aujourdhui) n++
    return n
  }

  /** Le premier mot jamais soufflé sur ce serveur : la chance du mot neuf ne mesure pas son rythme sur des jours d'avant lui. */
  private debut(): number | null {
    let premier: number | null = null
    for (const le of this.premiers.values()) if (premier === null || le < premier) premier = le
    return premier
  }

  /** Un profil supprimé emporte ses visites (`ProfileStore.supprimer`) : les mots de tous se relisent. */
  oublier(): void {
    this.tour++
    this.mots = null
    this.premiers = new Map()
    this.trouveurs = new Map()
    this.resolues = []
    this.enLecture = null
    // Ses lignes de l'énigme déchirée parties avec lui : ce que tous en tiennent se relit aussi.
    this.commune = null
  }

  /**
   * D'où le Sphinx lui souffle ses mots (`divinDuSouffle`), sur ses lignes :
   * la phrase dévoilée qu'il a choisi de finir, sinon celle du Divin du moment.
   */
  private souffle(lignes: readonly LigneDuSphinx[], porte: ReadonlySet<string>): Souffle | null {
    const mots = this.motsDeTous()
    const lues = sesPhrasesLues(lignes)
    return divinDuSouffle({
      moment: this.moment(),
      devoilees: phrasesDevoilees(mots, undefined, this.legende, this.descendus()).map(r => r.divin.key),
      fil: sonFil(lignes),
      connait: cle => porte.has(cle) || lues.has(cle) || cachesDe(this.legende(cle) ?? '').every(i => cequIlSait(lignes, cle).has(i)),
    })
  }

  /**
   * Ce que la lecture des missions — ou celle de sa visite — décide, sur ses
   * visites et ses jours (les mots de tous déjà lus, `pret`). Une visite en
   * cours dit ce qu'elle est, de quelque jour qu'elle date (`visiteEnCours`) ;
   * sinon, il en faut une, tirée ce jour : un habitué, sa chance, une phrase
   * dont un mot lui manque (`souffle` : celle qu'il finit, ou le Divin du
   * moment), une énigme qu'il n'a pas vue. Elle
   * surgit s'il a joué celle d'avant, sinon elle s'épingle
   * (`laSuivanteSurgit`) — rien ne l'écrit : chaque lecture le relit.
   */
  decider(profileId: string, aujourdhui: string, activites: ReadonlyMap<string, ActiviteDuJour>, lignes: readonly LigneDuSphinx[]): DecisionDuSphinx {
    const habitue = this.noterLHabitue(profileId, aujourdhui, activites)
    const visites = sesVisites(lignes)
    const enCours = visiteEnCours(visites, aujourdhui)
    // Il ne surgit qu'une fois (le retour du propriétaire du 24 novembre 2026 : « il devrait interpeller qu'une seule
    // fois, puis c'est à l'utilisateur d'ouvrir l'énigme quand il le souhaite ») : arrivé sur l'accueil ou son énigme
    // écoutée — `ecoutee_le` posé —, une visite pas encore close s'épingle. Il surgissait à chaque accueil tant qu'on
    // ne l'avait pas remise à plus tard : l'appli fermée pendant sa présentation, ou l'énigme quittée, il revenait.
    if (enCours) {
      if (estClose(enCours)) return {}
      const surgit = enCours.etat === 'proposee' && enCours.ecouteeLe === null && laSuivanteSurgit(visites[visites.indexOf(enCours) - 1])
      return { champ: surgit ? 'attend' : 'epingle' }
    }
    // L'énigme déchirée allumée, plus aucune visite seul à seul ne se tire : celle encore ouverte finit sous ses règles,
    // au-dessus, puis vient l'énigme du moment.
    if (this.dechiree) return this.deciderLaCommune(profileId, aujourdhui, habitue)
    if (!habitue) return {}
    if ((this.deps.tirage ?? tirageDeLaVisite)(`${profileId}|${aujourdhui}`) >= CHANCE_D_UNE_VISITE) return {}
    // Une phrase dont un mot lui manque — porter un Divin, c'est en connaître la légende ; rien à lui souffler, pas de visite.
    const souffle = this.souffle(lignes, new Set(this.deps.profiles.divinsOf(profileId)))
    if (!souffle) return {}
    const enigme = choisirLEnigme(this.enigmes, new Set(lignes.map(l => l.enigme)), visites.length, hasardDe(`${profileId}|${aujourdhui}|enigme`))
    if (!enigme) return {}
    return {
      champ: laSuivanteSurgit(visites.at(-1)) ? 'attend' : 'epingle',
      aPoser: { jour: aujourdhui, enigme: enigme.numero, divin: souffle.divin, quand: this.deps.maintenant() },
    }
  }

  /**
   * Le Divin dont une visite soufflera le mot : close, celui qu'elle a soufflé ;
   * ouverte, celui d'où le Sphinx lui souffle ses mots à cet instant
   * (`souffle`) — une énigme qui a attendu ne souffle pas un mot d'une phrase
   * que tous ont retrouvée entre-temps (le choix du propriétaire du 25 novembre
   * 2026), à moins qu'il ait choisi de la finir (celui du 26) ; rien à lui
   * souffler, celui de sa pose. La page le montre comme elle le soufflera.
   */
  private divinVise(ligne: Visite, lignes: readonly LigneDuSphinx[], porte: ReadonlySet<string>): string {
    if (estClose(ligne)) return ligne.divin
    return this.souffle(lignes, porte)?.divin ?? ligne.divin
  }

  /** Pose la visite tirée, une fois ; rend ses visites telles que la base les garde. */
  poser(profileId: string, v: NonNullable<DecisionDuSphinx['aPoser']>): Promise<LigneDuSphinx[]> {
    return this.deps.profiles.poserUneVisiteDuSphinx(profileId, v)
  }

  /**
   * Écrit ce qu'une lecture a décidé — la visite tirée, ou l'énigme déchirée reprise, ouverte, son morceau donné —, et
   * rend ses lignes telles que la base les garde ; rien à écrire, null. L'état de tous se relit dans le même lot.
   */
  async appliquer(profileId: string, d: DecisionDuSphinx): Promise<LigneDuSphinx[] | null> {
    if (d.aPoser) return this.poser(profileId, d.aPoser)
    if (!d.commune) return null
    const { etat, lignes } = await this.deps.profiles.poserLaCommuneDuSphinx(profileId, d.commune)
    this.garderLaCommune(etat)
    return lignes
  }

  // ── L'énigme déchirée ────────────────────────────────────────────────────
  //
  // Le plan du 9 décembre 2026 (`retours/2026-12-09/l-enigme-dechiree/`) : une
  // seule énigme à la fois, la même pour tous les habitués, déchirée en
  // morceaux — ses règles pures dans `core/enigmeDechiree.ts`. Le Sphinx ne
  // pose plus rien seul à seul : il donne un morceau, puis un de plus chaque
  // jour, et le groupe la rassemble. Résolue, elle souffle le même mot à tous.

  /** Les morceaux de la pièce d'une énigme du moment : les places de ses lignes ; une pièce sortie de la réserve, null. */
  private morceauxDeLaCommune(c: CommuneLue): number[][] | null {
    const e = this.enigme(c.enigme)
    return e ? morceauxDe({ ...e, commune: undefined }) : null
  }

  /**
   * Ce que la lecture de son accueil décide de l'énigme du moment, sur l'état de tous en mémoire (`pret`) : lui dire sa
   * fin, une fois ; lui donner son morceau — le premier, puis un par jour (`morceauADonner`) ; en ouvrir une neuve à un
   * habitué quand le jour le permet et qu'un Divin attend ses mots ; la reprendre, sept jours passés sans réponse. Il
   * surgit pour ce qui est neuf (un morceau, une fin), s'épingle sinon tant qu'il en tient un morceau.
   */
  private deciderLaCommune(profileId: string, aujourdhui: string, habitue: boolean): DecisionDuSphinx {
    const etat = this.commune?.etat
    if (!etat) return {}
    const maintenant = this.deps.maintenant()
    const c = etat.commune
    const sienne = c ? etat.parts.get(profileId) : undefined
    const pose: PoseDeLaCommune = {}
    if (repriseDue(c, maintenant)) pose.aReprendre = { rang: c.rang, closeLe: repriseLe(c) }
    const avec = (d: DecisionDuSphinx): DecisionDuSphinx => (pose.aReprendre || pose.aOuvrir || pose.aDonner ? { ...d, commune: pose } : d)
    // Sa fin pas encore dite — résolue par un autre, ou reprise : le Sphinx surgit pour la lui dire, une fois.
    const fin = c ? finDe(c, maintenant) : null
    if (c && sienne && fin !== null && (sienne.ecouteeLe ?? 0) < fin) return avec({ champ: 'attend' })
    if (c && estOuverte(c, maintenant)) {
      const morceaux = this.morceauxDeLaCommune(c)
      const moment = this.moment()
      const k = habitue && morceaux && moment ? morceauADonner(morceaux.length, etat.parts, profileId, aujourdhui, hasardDe(`${profileId}|${aujourdhui}|morceau`)) : null
      if (k !== null) {
        pose.aDonner = { rang: c.rang, enigme: c.enigme, divin: moment!, morceau: k, quand: maintenant }
        return avec({ champ: 'attend' })
      }
      if (sienne?.morceaux.some(m => m.vuLe === null)) return avec({ champ: 'attend' })
      return avec(sienne ? { champ: 'epingle' } : {})
    }
    // Aucune ouverte : une neuve, à un habitué, le jour le permettant (une par jour au plus), un Divin attendant ses mots.
    if (!habitue || !uneNeuvePeutSOuvrir(c, aujourdhui, maintenant)) return avec({})
    const moment = this.moment()
    if (!moment) return avec({})
    const rang = (c?.rang ?? 0) + 1
    const enigme = choisirLaCommune(this.enigmes, etat.posees, hasardDe(`commune|${rang}`))
    const morceaux = enigme ? morceauxDe(enigme) : null
    if (!enigme || !morceaux) return avec({})
    const k = morceauADonner(morceaux.length, new Map(), profileId, aujourdhui, hasardDe(`${profileId}|${aujourdhui}|morceau`))!
    pose.aOuvrir = { rang, enigme: enigme.numero, ouverte: aujourdhui, quand: maintenant }
    pose.aDonner = { rang, enigme: enigme.numero, divin: moment, morceau: k, quand: maintenant }
    return avec({ champ: 'attend' })
  }

  /**
   * L'énigme déchirée telle qu'il la voit, s'il en tient un morceau : ses morceaux en clair, des autres seulement qui
   * les tient — ses amis d'abord —, ce que chacun a tenté, avec son prénom (le choix du propriétaire du 9 décembre
   * 2026) ; close, tous ses morceaux, sa solution, son numéro et son livre, qui l'a dite et le mot qu'elle lui a soufflé.
   * Rien de sa réponse avant (ni solution, ni clé, ni numéro, ni lien), jamais ses réponses acceptées : comme une visite.
   * Les fiches de tous d'un aller-retour au plus (`byIds`), nommées par `nomsAffiches` (invariant 17).
   */
  private async vueDeLaCommune(profileId: string, amis: ReadonlySet<string>): Promise<CommuneDuSphinx | undefined> {
    const etat = this.commune?.etat
    const c = etat?.commune
    const sienne = c ? etat.parts.get(profileId) : undefined
    const e = c ? this.enigme(c.enigme) : undefined
    const morceaux = c ? this.morceauxDeLaCommune(c) : null
    if (!etat || !c || !sienne || !e || !morceaux) return undefined
    const maintenant = this.deps.maintenant()
    const fin = finDe(c, maintenant)
    const close = fin !== null
    const lignes = lignesDe(e)
    const autres = [...etat.parts.values()].filter(p => p.profileId !== profileId)
    const fiches = await this.fichesDe([...etat.parts.keys(), ...(c.par ? [c.par] : [])])
    const marques = nomsAffiches([...fiches.values()].map(f => ({ id: f.id, name: f.name, avatar: f.avatar, legendaire: f.legendaire ?? null })))
    const habitue = (id: string): HabitueDuSphinx | null => {
      const f = fiches.get(id)
      if (!f) return null
      return { id, nom: marques.get(id) ?? f.name, avatar: this.deps.profiles.avatarPorte(f), ...(amis.has(id) && { ami: true as const }), ...apparenceDeLAvatar(this.deps.profiles.apparenceDe(f)) }
    }
    const vus: MorceauDuSphinx[] = morceaux.map((m, k) => {
      const sien = sienne.morceaux.find(x => x.k === k)
      const quandIlLeTient = (p: PartDUnHabitue) => p.morceaux.find(x => x.k === k)?.le ?? Infinity
      const tenants = autres
        .filter(p => quandIlLeTient(p) < Infinity)
        .sort((a, b) => Number(amis.has(b.profileId)) - Number(amis.has(a.profileId)) || quandIlLeTient(a) - quandIlLeTient(b))
      return {
        rang: k + 1,
        ...((sien || close) && { lignes: m.map(i => lignes[i]) }),
        ...(sien && { sien: true as const }),
        ...(sien && sien.vuLe === null && { neuf: true as const }),
        combien: tenants.length,
        qui: tenants.slice(0, TENANTS_NOMMES).flatMap(p => habitue(p.profileId) ?? []),
      }
    })
    const tentatives: TentativeDuSphinx[] = [...etat.parts.values()]
      .flatMap(p => {
        const qui = habitue(p.profileId)
        return qui ? p.tentatives.map(t => ({ ...qui, texte: t.texte, verdict: t.verdict, le: t.le })) : []
      })
      .sort((a, b) => b.le - a.le)
      .slice(0, TENTATIVES_MONTREES)
    const cle = (close && c.divin) || this.moment() || c.divin || ''
    const p = e.probleme
    const recueil = p ? p.source.texte : laReserve().recueil
    const lien = p ? p.source.lien : e.facSimile
    const legende = c.divin ? this.legende(c.divin) : null
    const texteDuMot = sienne.mot !== null && legende ? motsDeLaLegende(legende)[sienne.mot]?.texte : undefined
    const par = c.par ? habitue(c.par) : null
    return {
      rang: c.rang,
      etat: !close ? 'ouverte' : c.closeLe !== null && c.issue === 'resolue' ? 'resolue' : 'reprise',
      sorte: e.sorte,
      ...(p && { probleme: { titre: p.titre, ...(p.figure && { figure: p.figure }), ...(p.aide && { aide: p.aide }) } }),
      morceaux: vus,
      essaisRestants: Math.max(0, ESSAIS_PAR_HABITUE - sienne.essais),
      tentatives,
      participants: etat.parts.size,
      divin: { key: cle, nom: leDivin(cle)?.nom ?? '' },
      source: { recueil, ...(close && !p && e.page && { page: e.page }), ...(close && lien && { facSimile: lien }) },
      ...(close && {
        numero: e.numero,
        solution: e.solution,
        ...(e.cle && { cle: e.cle }),
        ...(p && { explication: p.explication }),
        ...(par && { par }),
        ...(sienne.mot !== null && texteDuMot !== undefined && { mot: { index: sienne.mot, texte: texteDuMot } }),
        ...((sienne.ecouteeLe ?? 0) < fin! && { finADire: true as const }),
      }),
    }
  }

  /**
   * Un geste sur l'énigme déchirée (`{ geste, commune, reponse? }`) : l'écouter — ses morceaux montrés, sa fin dite —, la
   * remettre à plus tard, ou répondre. Trois réponses chacun ; une qui brûle ne coûte rien, ni une déjà tentée — par lui
   * ou par un autre. La bonne la clôt pour tous : un mot que personne n'a dans la phrase du Divin du moment, le même à
   * chacun. Pas de langue au chat : elle est à tous, le Sphinx la reprend de lui-même au bout de sept jours. Une écriture
   * de l'énigme à la fois (`#commune`), derrière la sienne : deux bonnes réponses au même instant n'en closent qu'une.
   */
  private gesteDeLaCommune(profileId: string, corps: { geste: GesteDuSphinx; commune: number; reponse?: string }): Promise<VerdictDeLaCommune | RefusDuSphinx> {
    return this.unALaFois(profileId, () =>
      this.unALaFois('#commune', async (): Promise<VerdictDeLaCommune | RefusDuSphinx> => {
        await this.pret()
        const etat = this.commune?.etat
        const c = etat?.commune
        if (!etat || !c || c.rang !== corps.commune) return { refus: 409, error: 'Cette énigme n’est plus celle du Sphinx : recharge la page.' }
        const sienne = etat.parts.get(profileId)
        if (!sienne) return { refus: 404, error: 'Tu n’as pas encore de morceau de cette énigme : le Sphinx passera sur ton accueil.' }
        const maintenant = this.deps.maintenant()
        const fin = (verdict: Pick<VerdictDeLaCommune, 'verdict' | 'dejaDite' | 'parUnAutre' | 'retrouvee'>) => this.verdictDeLaCommune(profileId, corps.geste, verdict)
        if (corps.geste === 'chat') return { refus: 400, error: 'Cette énigme est à vous tous : le Sphinx la reprendra de lui-même au bout de sept jours.' }
        if (corps.geste !== 'repondre') {
          await this.deps.profiles.entendreLaCommuneDuSphinx(profileId, c.rang, maintenant)
          this.retoucherSaPart(profileId, p => ({ ...p, ecouteeLe: maintenant, morceaux: p.morceaux.map(m => ({ ...m, vuLe: maintenant })) }))
          return fin({})
        }
        if (!estOuverte(c, maintenant)) return { refus: 409, error: 'Cette énigme est close : le Sphinx en posera une autre.' }
        if (sienne.essais >= ESSAIS_PAR_HABITUE) return { refus: 409, error: 'Tu as donné tes trois réponses : les autres peuvent encore la trouver.' }
        const e = this.enigme(c.enigme)
        if (!e) return { refus: 404, error: 'Cette énigme n’est plus dans le livre du Sphinx : recharge la page.' }
        const lu = lireLaReponse(e, corps.reponse ?? '')
        if ('refus' in lu) return { refus: 400, error: lu.refus }
        const verdict = jugerLaReponse(e, lu.lue)
        if (verdict === 'juste') return this.resoudreLaCommune(profileId, c, sienne, maintenant, fin)
        // Déjà tentée — par lui ou par un autre : redite, elle ne coûte rien, et le groupe le savait.
        const deja = dejaTentee(etat.parts, lu.lue)
        if (deja) return fin({ verdict: deja.verdict, dejaDite: true })
        const tentative: TentativeLue = { texte: tronquer(corps.reponse ?? '', REPONSE_MAX).trim(), lue: lu.lue, verdict, le: maintenant }
        const apres = { essais: sienne.essais + (verdict === 'faux' ? 1 : 0), tentatives: [...sienne.tentatives, tentative] }
        const ecrit = await this.deps.profiles.tenterLaCommuneDuSphinx(profileId, c.rang, { essais: sienne.essais, tentatives: sienne.tentatives.length }, apres)
        if (!ecrit) {
          // Écrite entre-temps — l'autre serveur d'une mise en ligne, l'énigme close : l'état se relit, la page aussi.
          this.garderLaCommune(await this.deps.profiles.communeDuSphinx())
          return { refus: 409, error: 'Le Sphinx a déjà entendu ce geste : recharge la page.' }
        }
        this.retoucherSaPart(profileId, p => ({ ...p, essais: apres.essais, tentatives: apres.tentatives }))
        return fin({ verdict })
      }),
    )
  }

  /** Sa part, retouchée en mémoire après une écriture qui ne relit pas l'état de tous. */
  private retoucherSaPart(profileId: string, retouche: (p: PartDUnHabitue) => PartDUnHabitue): void {
    const gardee = this.commune
    const p = gardee?.etat.parts.get(profileId)
    if (!gardee || !p) return
    const parts = new Map(gardee.etat.parts)
    parts.set(profileId, retouche(p))
    this.commune = { ...gardee, etat: { ...gardee.etat, parts } }
  }

  /**
   * La bonne réponse : l'énigme se clôt à son nom, et chacun de ceux qui en tiennent un morceau reçoit le même mot — un
   * que personne n'a dans la phrase du Divin du moment (`motDeLaCommune`, sur la graine de l'énigme). Une autre bonne
   * réponse arrivée avant elle, de l'autre serveur, l'a déjà close : la sienne est juste, sans rien écrire de plus.
   */
  private async resoudreLaCommune(
    profileId: string,
    c: CommuneLue,
    sienne: PartDUnHabitue,
    maintenant: number,
    fin: (v: Pick<VerdictDeLaCommune, 'verdict' | 'parUnAutre' | 'retrouvee'>) => Promise<VerdictDeLaCommune>,
  ): Promise<VerdictDeLaCommune> {
    const moment = this.moment()
    const legende = moment ? this.legende(moment) : null
    const caches = legende ? cachesDe(legende) : []
    const deTous = (moment && this.motsDeTous().get(moment)) || new Set<number>()
    const mot = moment && legende ? motDeLaCommune(caches, deTous, hasardDe(`commune|${c.rang}|mot`)) : null
    const { gagne, etat } = await this.deps.profiles.resoudreLaCommuneDuSphinx(profileId, {
      rang: c.rang,
      quand: maintenant,
      divin: mot !== null ? moment : null,
      mot,
      essais: sienne.essais + 1,
    })
    this.garderLaCommune(etat)
    if (!gagne || mot === null || !moment) return fin({ verdict: 'juste', ...(!gagne && { parUnAutre: true as const }) })
    await this.ajouterLeMotDeTous(moment, mot, [...etat.parts.keys()], maintenant)
    const retrouvee = caches.every(i => i === mot || deTous.has(i))
    return fin({ verdict: 'juste', ...(retrouvee && { retrouvee: true as const }) })
  }

  /**
   * Le mot d'une énigme résolue, à tous ceux qui en tenaient un morceau, dans la mémoire des mots de tous : le premier
   * instant de ce mot, ses trouveurs — l'annonce d'une phrase retrouvée et « À qui demander » les lisent —, sans relire
   * la base. Les fiches de ceux qui n'y étaient pas encore d'un aller-retour au plus.
   */
  private async ajouterLeMotDeTous(divin: string, mot: number, ids: readonly string[], maintenant: number): Promise<void> {
    if (!this.mots) return
    if (!this.mots.has(divin)) this.mots.set(divin, new Set())
    this.mots.get(divin)!.add(mot)
    const cle = `${divin}|${mot}`
    if (!this.premiers.has(cle)) this.premiers.set(cle, maintenant)
    const deCeDivin = [...(this.trouveurs.get(divin) ?? [])]
    const nouveaux = ids.filter(id => !deCeDivin.some(t => t.id === id))
    const fiches = await this.fichesDe(nouveaux).catch(() => new Map<string, FicheDUnTrouveur>())
    for (const t of deCeDivin) if (ids.includes(t.id) && !t.places.includes(mot)) t.places = [...t.places, mot]
    for (const id of nouveaux) {
      const f = fiches.get(id)
      if (f) deCeDivin.push({ id: f.id, name: f.name, avatar: f.avatar, legendaire: f.legendaire ?? null, le: maintenant, places: [mot] })
    }
    this.trouveurs.set(divin, deCeDivin)
  }

  /** Ce qu'un geste sur l'énigme déchirée rend : son verdict, l'énigme telle qu'il la voit, et la phrase de son Divin. */
  private async verdictDeLaCommune(
    profileId: string,
    geste: GesteDuSphinx,
    verdict: Pick<VerdictDeLaCommune, 'verdict' | 'dejaDite' | 'parUnAutre' | 'retrouvee'>,
  ): Promise<VerdictDeLaCommune> {
    const [lignes, amis] = await Promise.all([this.deps.profiles.visitesDuSphinx(profileId), this.deps.campagne.amisDe(profileId).catch((): string[] => [])])
    const commune = await this.vueDeLaCommune(profileId, new Set(amis))
    const porte = new Set(this.deps.profiles.divinsOf(profileId))
    const phrase = commune?.divin.key ? this.phraseDe(commune.divin.key, lignes, porte) : null
    return { accuse: true, geste, ...verdict, commune: commune!, phrase }
  }

  /**
   * `GET /api/joueur/sphinx` : la visite du jour s'il y en a une — tirée et
   * figée à cette lecture si personne ne l'a encore fait —, la phrase du Divin
   * du moment telle qu'il la voit, et les phrases reconstituées. Pour tout
   * profil, habitué ou non : l'album la montre à chacun.
   */
  lire(profileId: string): Promise<SphinxOuvert> {
    return this.unALaFois(profileId, async () => {
      const { profiles, jour, campagne } = this.deps
      const aujourdhui = jourDe(this.deps.maintenant())
      const depuis = jourAvant(aujourdhui, FENETRE_DE_L_HABITUE - 1)
      const debut = minuitDuJour(depuis)
      // Ses amis, de front avec le reste — ils passent en tête de ceux à qui demander. Une lecture qui tombe ne coûte que
      // leur ordre : la liste reste.
      const [{ lignes, soirees }, { coffresDuMois: _, ...duJour }, deCampagne, amis] = await Promise.all([
        profiles.lecturesDuSphinx(profileId, debut),
        jour.activiteDepuis(profileId, depuis),
        campagne.activiteDepuis(profileId, debut),
        campagne.amisDe(profileId).catch((): string[] => []),
        this.pret(),
      ])
      const activites = activiteDesJours({ ...duJour, ...deCampagne, soirees })
      const decision = this.decider(profileId, aujourdhui, activites, lignes)
      const siennes = (await this.appliquer(profileId, decision)) ?? lignes
      const jours = joursJoues(activites, aujourdhui)
      const vue = this.vue(profileId, aujourdhui, siennes)
      // Chaque phrase dit à qui demander ses mots, en aperçu : la page du Sphinx, que l'album lit — un verdict ne le redit pas.
      const [[phrase, ...reconstituees], commune] = await Promise.all([
        this.avecQui([vue.phrase, ...vue.reconstituees], profileId, new Set(amis)),
        this.dechiree ? this.vueDeLaCommune(profileId, new Set(amis)) : undefined,
      ])
      return {
        habitue: estHabitue(jours),
        joursJoues: jours,
        ...(dejaApparu(siennes) && { dejaApparu: true as const }),
        ...vue,
        ...(commune && { commune }),
        ...(siennes.some(l => estUnePartCommune(l) && l.ecouteeLe !== null) && { dechireeConnue: true as const }),
        phrase,
        reconstituees: reconstituees.flatMap(r => r ?? []),
      }
    })
  }

  /** La visite du jour et les phrases, telles qu'il les voit. */
  private vue(profileId: string, aujourdhui: string, lignes: readonly LigneDuSphinx[]): Pick<SphinxOuvert, 'visite' | 'phrase' | 'reconstituees' | 'aFinir'> {
    const mots = this.motsDeTous()
    const porte = new Set(this.deps.profiles.divinsOf(profileId))
    const moment = this.moment()
    const ligne = visiteEnCours(lignes, aujourdhui)
    const aFinir = this.aFinir(lignes, porte)
    return {
      visite: ligne ? this.visiteDe(ligne, lignes, porte) : null,
      phrase: moment ? this.phraseDe(moment, lignes, porte) : null,
      // Chacune telle qu'il la voit (`phraseVue`) : entière seulement s'il l'a choisie — la légende ne part plus à tous. Un
      // Divin descendu y est, sa phrase dévoilée comme une phrase reconstituée (le 6 décembre 2026).
      reconstituees: phrasesDevoilees(mots, undefined, this.legende, this.descendus()).flatMap(r => this.phraseDe(r.divin.key, lignes, porte) ?? []),
      ...(aFinir && { aFinir }),
    }
  }

  // ── À qui demander ses mots ──────────────────────────────────────────────
  //
  // La fiche du Divin, dans l'album, ne dit d'eux qu'un aperçu — combien en
  // ont, combien en ont qu'il n'a pas, trois visages —, et la liste entière
  // vient quand il ouvre la fenêtre « À qui demander » (la maquette validée
  // le 6 décembre 2026, `retours/2026-12-06/qui-a-des-mots/`). Huit noms en
  // pastilles et « et 15 autres », qu'on ne pouvait pas ouvrir, prenaient
  // 188 px en 360 × 640 jusque-là. Des nombres seulement, jamais lesquels de
  // leurs mots (invariant 21) : les places restent ici.

  /**
   * Ceux qui ont des mots de cette phrase, sans lui ni un masqué, et ce qui
   * lui manque de chacun : un mot qu'il lit sur sa phrase — trouvé, appris,
   * ou toute la phrase à qui la connaît — ne lui manque pas.
   */
  private quiLus(phrase: PhraseDuSphinx, profileId: string, amis: ReadonlySet<string>): QuiADesMotsLu[] {
    const connus = new Set(phrase.mots.flatMap((m, i) => (m.texte !== undefined ? [i] : [])))
    return quiADesMotsPour(this.trouveurs.get(phrase.divin.key) ?? [], profileId, amis, this.deps.masque ?? (() => false), connus)
  }

  /** Leurs fiches, d'un aller-retour au plus (`byIds`) : l'avatar qu'ils portent, et leur prénom du moment. */
  private async fichesDe(ids: readonly string[]): Promise<Map<string, FicheDUnTrouveur>> {
    const uniques = [...new Set(ids)]
    if (uniques.length === 0) return new Map()
    return new Map((await this.deps.profiles.byIds(uniques)).flatMap(p => (p ? [[p.id, p] as const] : [])))
  }

  /**
   * Son visage, tel qu'on le voit partout : l'avatar qu'il porte, sa finition,
   * son Éclat (la convention « un seul avatar ») — de sa fiche ; sans elle, ce
   * que la mémoire des mots en sait.
   */
  private visageDe(q: QuiADesMotsLu, fiche: FicheDUnTrouveur | undefined): ApercuDeQuiADesMots['visages'][number] {
    const apparence = fiche ? apparenceDeLAvatar(this.deps.profiles.apparenceDe(fiche)) : q.legendaire ? { legendaire: q.legendaire } : {}
    return { id: q.id, avatar: fiche ? this.deps.profiles.avatarPorte(fiche) : q.avatar, ...(q.ami && { ami: true as const }), ...apparence }
  }

  /**
   * Ses phrases avec l'aperçu de ceux à qui demander leurs mots
   * (`apercuDeQui`) — absent quand personne n'en a. Les visages de toutes ses
   * phrases d'un seul aller-retour au plus.
   */
  private async avecQui(phrases: readonly (PhraseDuSphinx | null)[], profileId: string, amis: ReadonlySet<string>): Promise<(PhraseDuSphinx | null)[]> {
    const lus = phrases.map(p => (p ? this.quiLus(p, profileId, amis) : []))
    const fiches = await this.fichesDe(lus.flatMap(l => visagesDe(l).map(q => q.id)))
    return phrases.map((p, i) => {
      if (!p || lus[i].length === 0) return p
      const apercuDeQui: ApercuDeQuiADesMots = {
        combien: lus[i].length,
        pourToi: pourToiDAbord(lus[i]).length,
        visages: visagesDe(lus[i]).map(q => this.visageDe(q, fiches.get(q.id))),
      }
      return { ...p, apercuDeQui }
    })
  }

  /**
   * `GET /api/joueur/sphinx/qui?divin=` : tous ceux qui ont des mots d'une
   * phrase qu'il voit — le Divin du moment, ou une phrase dévoilée —, dans
   * l'ordre de « Tous », chacun nommé comme on le lit sur toute la liste
   * (`nomsAffiches`, invariant 17), l'avatar qu'il porte, combien de mots et
   * combien lui en manquent. Ses lignes et ses amis de front, leurs fiches
   * d'un aller-retour au plus.
   */
  async quiADesMots(profileId: string, divin: unknown): Promise<QuiADesMotsDUnePhrase | RefusDuSphinx> {
    await this.pret()
    const cle = typeof divin === 'string' ? divin : ''
    if (!ORDRE_DU_SPHINX.includes(cle) || !CATALOGUE.has(cle)) return { refus: 400, error: 'Le Sphinx ne connaît pas ce Divin : recharge la page.' }
    if (cle !== this.moment() && !devoile(cle, this.motsDeTous(), this.legende, this.descendus())) {
      return { refus: 409, error: 'Le Sphinx ne parle pas encore de ce Divin : recharge la page.' }
    }
    const [lignes, amis] = await Promise.all([this.deps.profiles.visitesDuSphinx(profileId), this.deps.campagne.amisDe(profileId).catch((): string[] => [])])
    const phrase = this.phraseDe(cle, lignes, new Set(this.deps.profiles.divinsOf(profileId)))
    if (!phrase) return { refus: 409, error: 'Cette phrase ne se lit pas : recharge la page.' }
    const lus = this.quiLus(phrase, profileId, new Set(amis))
    const fiches = await this.fichesDe(lus.map(q => q.id))
    const marques = nomsAffiches(
      lus.map(q => {
        const f = fiches.get(q.id)
        return f ? { id: q.id, name: f.name, avatar: f.avatar, legendaire: f.legendaire ?? null } : { id: q.id, name: q.name, avatar: q.avatar, legendaire: q.legendaire }
      }),
    )
    return {
      divin: cle,
      qui: lus.map(
        (q): QuiADesMots => ({
          ...this.visageDe(q, fiches.get(q.id)),
          nom: marques.get(q.id) ?? fiches.get(q.id)?.name ?? q.name,
          mots: q.mots,
          pourToi: q.pourToi,
        }),
      ),
    }
  }

  /** La phrase retrouvée qu'il finit avec le Sphinx, telle que la page la reçoit ; null quand il lui souffle le Divin du moment. */
  private aFinir(lignes: readonly LigneDuSphinx[], porte: ReadonlySet<string>): PhraseAFinir | null {
    const souffle = this.souffle(lignes, porte)
    if (!souffle || souffle.pourquoi === 'moment') return null
    return { divin: { key: souffle.divin, nom: leDivin(souffle.divin)?.nom ?? '' }, choisie: souffle.pourquoi === 'choisie' }
  }

  private phraseDe(cle: string, lignes: readonly LigneDuSphinx[], porte: ReadonlySet<string>): PhraseDuSphinx | null {
    const legende = this.legende(cle)
    if (!legende) return null
    return phraseVue({ key: cle, nom: leDivin(cle)?.nom ?? '' }, legende, {
      siens: sesMots(lignes, cle),
      appris: sesAppris(lignes, cle),
      deTous: this.motsDeTous().get(cle) ?? new Set(),
      porteur: porte.has(cle),
      lue: sesPhrasesLues(lignes).has(cle),
      descendu: this.descendus().has(cle),
    })
  }

  /** Une visite telle que la page la reçoit : la solution seulement une fois close, la phrase du Divin qu'elle vise. */
  private visiteDe(ligne: Visite, lignes: readonly LigneDuSphinx[], porte: ReadonlySet<string>): VisiteDuSphinx | null {
    const e = this.enigme(ligne.enigme)
    const phrase = this.phraseDe(this.divinVise(ligne, lignes, porte), lignes, porte)
    if (!e || !phrase) return null
    const close = estClose(ligne)
    const p = e.probleme
    // Son numéro, sa page et le lien du fac-similé ne partent qu'avec sa solution (le 9 décembre 2026) : avec le recueil,
    // ils menaient au livre, et le livre a sa clé — un vers partagé suffisait à retrouver l'énigme entière, réponse
    // comprise. Le livre lui-même se dit toujours : il est du domaine public, et le Sphinx dit déjà « écrite en 1858 ».
    const lien = p ? p.source.lien : e.facSimile
    const enigme: EnigmeDuSphinx = {
      ...(close && { numero: e.numero }),
      sorte: e.sorte,
      vers: e.vers,
      // Un problème dit sa source à lui — un livre du domaine public, raconté avec nos mots —, pas le recueil de 1858.
      source: {
        recueil: p ? p.source.texte : laReserve().recueil,
        ...(close && !p && e.page && { page: e.page }),
        ...(close && lien && { facSimile: lien }),
      },
      ...(p && { probleme: problemeVu(p) }),
      ...(p && e.difficulte === 'difficile' && { redoutable: true as const }),
      // La réponse ne part qu'une fois la visite close — d'un problème, avec sa solution pas à pas, et la bonne proposition.
      ...(close && {
        solution: e.solution,
        ...(e.cle && { cle: e.cle }),
        ...(p && { explication: p.explication, ...(p.reponse.sorte === 'choix' && { bonne: p.reponse.bonne }) }),
      }),
    }
    const texteDuMot = ligne.mot === null ? undefined : motsDeLaLegende(this.legende(ligne.divin)!)[ligne.mot]?.texte
    return {
      jour: ligne.jour,
      etat: ligne.etat,
      divin: phrase.divin,
      enigme,
      essaisRestants: Math.max(0, essaisDe(e) - ligne.essais),
      ...(ligne.mot !== null && texteDuMot !== undefined && { mot: { index: ligne.mot, texte: texteDuMot } }),
      phrase,
    }
  }

  /**
   * `POST /api/joueur/sphinx` : un geste sur la visite en cours, de quelque
   * jour qu'elle date, et son verdict. Une écriture à la fois par profil ; la
   * visite n'est écrite que si elle est encore telle qu'il l'a lue. Le mot se
   * tire au verdict, du Divin qu'elle vise à cet instant (`divinVise`), et se
   * range sous lui.
   */
  geste(profileId: string, brut: unknown): Promise<VerdictDuSphinx | VerdictDeLaCommune | RefusDuSphinx> {
    const corps = (brut ?? {}) as { geste?: unknown; reponse?: unknown; commune?: unknown }
    if (!(GESTES_DU_SPHINX as readonly unknown[]).includes(corps.geste)) {
      return Promise.resolve({ refus: 400, error: 'Le Sphinx ne comprend pas ce geste : recharge la page.' })
    }
    const geste = corps.geste as GesteDuSphinx
    const reponse = typeof corps.reponse === 'string' ? tronquer(corps.reponse, REPONSE_MAX) : undefined
    // Un geste sur l'énigme déchirée dit laquelle (son rang) : une page d'avant, qui ne le dit pas, joue sa visite.
    if (this.dechiree && Number.isInteger(corps.commune)) return this.gesteDeLaCommune(profileId, { geste, commune: corps.commune as number, reponse })
    return this.unALaFois(profileId, async (): Promise<VerdictDuSphinx | RefusDuSphinx> => {
      const maintenant = this.deps.maintenant()
      const aujourdhui = jourDe(maintenant)
      const [lignes] = await Promise.all([this.deps.profiles.visitesDuSphinx(profileId), this.pret()])
      const ligne = visiteEnCours(lignes, aujourdhui)
      const e = ligne ? this.enigme(ligne.enigme) : undefined
      if (!ligne || !e) return { refus: 404, error: 'Le Sphinx n’a pas d’énigme pour toi en ce moment : il passera un autre jour.' }
      const issue = appliquerLeGeste(ligne, geste, reponse, e)
      if ('refus' in issue) return { refus: issue.statut, error: issue.refus }
      let mot: number | null = null
      let motNeuf: boolean | undefined
      let pasLeMotNeuf = false
      let retrouvee = false
      // Le Divin du mot : celui d'où le Sphinx souffle à cet instant — pour une énigme qui a attendu, sa phrase a pu être
      // retrouvée entre-temps, ou il a choisi d'en finir une autre.
      const divin = issue.apres.etat === 'resolue' ? this.divinVise(ligne, lignes, new Set(this.deps.profiles.divinsOf(profileId))) : ligne.divin
      const surLeMoment = divin === this.moment()
      if (issue.apres.etat === 'resolue') {
        const deTous = this.motsDeTous().get(divin) ?? new Set<number>()
        const legende = this.legende(divin)
        // Le mot neuf : la même chance pour chaque énigme résolue sur le Divin du moment, à toute heure — un par jour en
        // moyenne (`chanceDuMotNeuf`), deux au plus (`MOTS_NEUFS_PAR_JOUR_MAX`). Pas cette fois, un mot que d'autres ont
        // trouvé. Sur la graine de sa visite : deux serveurs rendent le même verdict.
        const neufPermis =
          surLeMoment &&
          this.motsNeufsDuJour(aujourdhui) < MOTS_NEUFS_PAR_JOUR_MAX &&
          hasardDe(`${profileId}|${ligne.jour}|neuf`)() < chanceDuMotNeuf(this.resolues, this.debut(), maintenant)
        // Jamais un mot qu'il a déjà appris d'un autre : le Sphinx lui en souffle un qu'il ne connaît pas.
        mot = legende ? choisirLeMot(cachesDe(legende), cequIlSait(lignes, divin), deTous, hasardDe(`${profileId}|${ligne.jour}|mot`), { neufPermis }) : null
        motNeuf = mot !== null && !deTous.has(mot)
        pasLeMotNeuf = surLeMoment && mot !== null && !motNeuf
        // Le dernier qui manquait à tous : avec lui, la phrase est retrouvée.
        retrouvee = surLeMoment && motNeuf && legende !== null && cachesDe(legende).every(i => i === mot || deTous.has(i))
      }
      const close = estClose({ ...ligne, etat: issue.apres.etat })
      const closeLe = close ? maintenant : null
      const ecrit = await this.deps.profiles.ecrireUnGesteDuSphinx(profileId, ligne.jour, ligne, {
        ...issue.apres,
        mot,
        // Rangé sous le Divin dont il vient : ses mots, ceux de tous et les crédits le lisent là.
        divin: mot !== null ? divin : null,
        ecouteeLe: geste === 'surgir' || geste === 'ecouter' || geste === 'repondre' ? maintenant : null,
        closeLe,
      })
      if (!ecrit) return { refus: 409, error: 'Le Sphinx a déjà entendu ce geste : recharge la page.' }
      if (mot !== null && this.mots) {
        if (!this.mots.has(divin)) this.mots.set(divin, new Set())
        this.mots.get(divin)!.add(mot)
        const cle = `${divin}|${mot}`
        if (!this.premiers.has(cle)) this.premiers.set(cle, maintenant)
        // Une énigme de plus au rythme du mot neuf — celles d'une phrase déjà retrouvée n'y comptent pas.
        if (surLeMoment) this.resolues = [...this.resolues.filter(t => t > maintenant - (JOURS_DU_RYTHME + 1) * JOUR_MS), maintenant]
        // Son premier mot de ce Divin : il rejoint ceux que l'annonce de la phrase retrouvée remerciera, et ceux à qui
        // demander. Un mot de plus : une place de plus à lui (un mot qu'il n'avait pas, `choisirLeMot`) — ce qu'il
        // apporte à chacun se compte sur elles (`quiADesMotsPour`).
        const deCeDivin = this.trouveurs.get(divin) ?? []
        const lui = deCeDivin.find(t => t.id === profileId)
        if (lui) {
          if (!lui.places.includes(mot)) lui.places = [...lui.places, mot]
        } else {
          const p = await this.deps.profiles.byId(profileId).catch(() => null)
          if (p) this.trouveurs.set(divin, [...deCeDivin, { id: p.id, name: p.name, avatar: p.avatar, legendaire: p.legendaire ?? null, le: maintenant, places: [mot] }])
        }
      }
      const apres = lignes.map(l =>
        l === ligne ? { ...l, ...issue.apres, mot: mot ?? l.mot, divin: mot !== null ? divin : l.divin, closeLe: l.closeLe ?? closeLe } : l,
      )
      const { visite, phrase } = this.vue(profileId, aujourdhui, apres)
      return {
        accuse: true,
        geste,
        ...(issue.verdict && { verdict: issue.verdict }),
        ...(issue.dejaDite && { dejaDite: true as const }),
        ...(motNeuf !== undefined && { motNeuf }),
        ...(pasLeMotNeuf && { pasLeMotNeuf: true as const }),
        ...(retrouvee && { retrouvee: true as const }),
        visite: visite!,
        phrase,
      }
    })
  }

  /**
   * Les énigmes que le propriétaire a déjà vues comptent pour vues sur le
   * profil de l'administrateur — celui que tient le compte d'administration —,
   * une fois, sous un drapeau. Sans ce profil, rien ne se pose, et le drapeau
   * attend le démarrage où il existera.
   */
  async compterLesVuesDuProprietaire(profileIds: readonly string[]): Promise<boolean> {
    if (profileIds.length === 0) return false
    const numeros = ENIGMES_DEJA_VUES_DU_PROPRIETAIRE.filter(n => this.enigmes.some(e => e.numero === n))
    const pose = await this.deps.profiles.compterDesEnigmesPourVues(profileIds, numeros, DRAPEAU_DES_VUES_DU_PROPRIETAIRE, this.deps.maintenant())
    if (pose) console.log(`[sphinx] ${numeros.length} énigme(s) comptée(s) pour vues sur le profil de l’administrateur`)
    return pose
  }

  // ── Une phrase retrouvée par tous : à lire, à annoncer ──────────────────

  /** Un Divin dont la phrase est retrouvée par tous, ou null : un Divin inconnu, ou une phrase qui attend encore des mots. */
  private retrouvee(brut: unknown): string | null {
    const cle = typeof brut === 'string' ? brut : ''
    if (!ORDRE_DU_SPHINX.includes(cle) || !CATALOGUE.has(cle)) return null
    return reconstituee(cle, this.motsDeTous(), this.legende) ? cle : null
  }

  /** Un Divin dévoilé — sa phrase retrouvée par tous, ou lui descendu sur quelqu'un —, ou null. */
  private devoile(brut: unknown): string | null {
    const cle = typeof brut === 'string' ? brut : ''
    if (!ORDRE_DU_SPHINX.includes(cle) || !CATALOGUE.has(cle)) return null
    return devoile(cle, this.motsDeTous(), this.legende, this.descendus()) ? cle : null
  }

  /**
   * « La phrase est retrouvée : la lire » (`POST /api/joueur/sphinx/phrase`) :
   * il choisit de voir entière la phrase d'un Divin dévoilé — que tous ont
   * retrouvée, ou descendu sur quelqu'un —, retenu par le serveur, pour tous
   * ses appareils et pour de bon ; on ne « dé-voit » pas. Rend la phrase
   * entière. Une phrase qui attend encore des mots se refuse : il la verrait
   * avant les autres.
   */
  lirePhrase(profileId: string, brut: unknown): Promise<PhraseLueDuSphinx | RefusDuSphinx> {
    const divin = (brut ?? {}) as { divin?: unknown }
    return this.unALaFois(profileId, async (): Promise<PhraseLueDuSphinx | RefusDuSphinx> => {
      await this.pret()
      if (typeof divin.divin !== 'string' || !ORDRE_DU_SPHINX.includes(divin.divin)) return { refus: 400, error: 'Le Sphinx ne connaît pas ce Divin : recharge la page.' }
      const cle = this.devoile(divin.divin)
      if (!cle) return { refus: 409, error: 'Cette phrase n’est pas encore retrouvée par tous : le Sphinx en souffle encore les mots.' }
      const lignes = await this.deps.profiles.retenirUnePhraseDuSphinx(profileId, cle, 'lue', this.deps.maintenant())
      const phrase = this.phraseDe(cle, lignes, new Set(this.deps.profiles.divinsOf(profileId)))
      return phrase ? { accuse: true, phrase } : { refus: 409, error: 'Cette phrase ne se lit pas : recharge la page.' }
    })
  }

  /**
   * « La finir avec le Sphinx » (`POST /api/joueur/sphinx/finir`, `{ divin }`) :
   * ses énigmes suivantes lui soufflent les mots qu'il n'a pas d'une phrase que
   * tous ont retrouvée, jusqu'à la dernière — celle qui attend déjà la sienne
   * comprise —, puis le Sphinx revient de lui-même au Divin du moment (le choix
   * du propriétaire du 26 novembre 2026 : « que les gens puissent finir tout
   * seuls »). `{ divin: null }` : il y revient tout de suite. Une phrase qui
   * attend encore des mots se refuse — c'est le Divin du moment, ou un suivant
   * —, comme une phrase qu'il connaît déjà : son Divin porté, lue, ou chaque mot
   * à lui. Ses mots, tous déjà trouvés, ne comptent pas au mot neuf du jour.
   */
  finir(profileId: string, brut: unknown): Promise<PhraseAFinirDuSphinx | RefusDuSphinx> {
    const corps = (brut ?? {}) as { divin?: unknown }
    return this.unALaFois(profileId, async (): Promise<PhraseAFinirDuSphinx | RefusDuSphinx> => {
      await this.pret()
      const porte = new Set(this.deps.profiles.divinsOf(profileId))
      const quand = this.deps.maintenant()
      if (corps.divin === null) {
        const lignes = await this.deps.profiles.choisirLaPhraseAFinir(profileId, null, quand)
        return { accuse: true, aFinir: this.aFinir(lignes, porte) }
      }
      if (typeof corps.divin !== 'string' || !ORDRE_DU_SPHINX.includes(corps.divin)) return { refus: 400, error: 'Le Sphinx ne connaît pas ce Divin : recharge la page.' }
      const cle = this.devoile(corps.divin)
      if (!cle) return { refus: 409, error: 'Cette phrase n’est pas encore retrouvée par tous : le Sphinx en souffle déjà les mots.' }
      // Entière pour lui — son Divin porté, choisie, ou chaque mot à lui (`phraseVue`) : rien à finir.
      const avant = await this.deps.profiles.visitesDuSphinx(profileId)
      if (this.phraseDe(cle, avant, porte)?.legende !== undefined) return { refus: 409, error: 'Cette phrase, tu la connais déjà entière.' }
      const lignes = await this.deps.profiles.choisirLaPhraseAFinir(profileId, cle, quand)
      return { accuse: true, aFinir: this.aFinir(lignes, porte) }
    })
  }

  /**
   * Il a touché l'annonce de la phrase retrouvée d'un Divin — « La voir » ou sa croix : elle ne s'y redira plus, sur aucun
   * de ses appareils. Jusque-là, l'accueil la redit (`annoncesDeLAccueil`).
   */
  async annoncerLaPhrase(profileId: string, brut: unknown): Promise<{ accuse: true } | RefusDuSphinx> {
    await this.pret()
    const cle = this.retrouvee(((brut ?? {}) as { divin?: unknown }).divin)
    if (!cle) return { refus: 400, error: 'Cette phrase n’est pas retrouvée : recharge la page.' }
    await this.deps.profiles.retenirUnePhraseDuSphinx(profileId, cle, 'annoncee', this.deps.maintenant())
    return { accuse: true }
  }

  // ── Les Divins descendus, dévoilés à tous ─────────────────────────────────
  //
  // Le choix du propriétaire du 6 décembre 2026 : « Si quelqu'un obtient un
  // divin aléatoirement, ça affiche la phrase et l'image » — son bijou peint
  // dans la collection de chacun, le premier qui l'a eu et lui seul, et sa
  // légende à la demande ; la phrase seule retrouvée par l'énigme ne dévoile
  // pas l'image.
  // Rien de sa règle, ni où, ni quand (invariant 21). Ces lectures ne passent
  // pas par la porte du Sphinx : un Divin descendu se voit dans l'album même
  // là où sa page est fermée.

  /**
   * `GET /api/joueur/divins` : les Divins descendus sur quelqu'un, dans
   * l'ordre du catalogue — le premier sur qui chacun est descendu, et leur
   * légende s'il l'a choisie ou les porte. De la mémoire des profils
   * (`divinsDescendus`), ses lignes du Sphinx lues de front, leurs porteurs
   * d'un aller-retour au plus (`byIds`).
   */
  async divinsDeTous(profileId: string): Promise<DivinsDeTous> {
    const [descentes, lignes] = await Promise.all([this.deps.profiles.divinsDescendus(), this.deps.profiles.visitesDuSphinx(profileId)])
    return { divins: await this.divinsVus(profileId, descentes, sesPhrasesLues(lignes)) }
  }

  /**
   * Les Divins descendus tels qu'il les voit : le premier sur qui chacun est
   * descendu, rien que lui (le choix du propriétaire du 6 décembre 2026 :
   * « que ce soit uniquement le premier joueur qui l'a eu qui soit affiché ») —
   * nommé comme on le lit (`nomsAffiches`, invariant 17) ; lui-même
   * (`premierCestLui`) ; ou personne, masqué du classement : nommer le suivant
   * le ferait passer pour celui qui l'a débloqué. Un supprimé, un suspendu ne
   * sont plus porteurs : le suivant devient le premier, et un Divin dont plus
   * aucun porteur n'existe n'y est pas. La légende entière à qui le porte ou
   * l'a choisie. `seul` : celui-là seulement.
   */
  private async divinsVus(
    profileId: string,
    descentes: ReadonlyMap<string, readonly DescenteDUnDivin[]>,
    lues: ReadonlySet<string>,
    seul?: string,
  ): Promise<DivinDeTous[]> {
    const cles = DIVINS.map(d => d.key).filter(cle => (!seul || cle === seul) && (descentes.get(cle)?.length ?? 0) > 0)
    const ids = [...new Set(cles.flatMap(cle => descentes.get(cle)!.map(d => d.id)))]
    const fiches = new Map((await this.deps.profiles.byIds(ids)).flatMap(p => (p ? [[p.id, p] as const] : [])))
    const masque = this.deps.masque ?? (() => false)
    // Ses porteurs qui existent encore, du premier au dernier : la liste est rangée par descente (`divinsDescendus`).
    const sesPorteurs = (cle: string) => descentes.get(cle)!.flatMap(d => fiches.get(d.id) ?? [])
    const nomme = (cle: string) => {
      const premier = sesPorteurs(cle)[0]
      return premier && premier.id !== profileId && !masque(premier.id) ? premier : undefined
    }
    const marques = nomsAffiches(
      [...new Map(cles.flatMap(cle => nomme(cle) ?? []).map(p => [p.id, p])).values()].map(p => ({ id: p.id, name: p.name, avatar: p.avatar, legendaire: p.legendaire ?? null })),
    )
    return cles.flatMap((cle): DivinDeTous[] => {
      const porteurs = sesPorteurs(cle)
      if (porteurs.length === 0) return []
      const aLui = porteurs.some(p => p.id === profileId)
      const premier = nomme(cle)
      const legende = aLui || lues.has(cle) ? this.legende(cle) : null
      return [
        {
          key: cle,
          ...(premier && {
            premier: { id: premier.id, nom: marques.get(premier.id) ?? premier.name, avatar: this.deps.profiles.avatarPorte(premier), ...apparenceDeLAvatar(this.deps.profiles.apparenceDe(premier)) },
          }),
          ...(porteurs[0].id === profileId && { premierCestLui: true as const }),
          ...(aLui && { aLui: true as const }),
          ...(legende && { legende }),
        },
      ]
    })
  }

  /**
   * « Il est descendu : lire sa légende » (`POST /api/joueur/divins/legende`,
   * `{ divin }`) : retenu comme une phrase lue (`lue`, la même ligne que la
   * phrase dévoilée du Sphinx — l'une vaut l'autre), pour de bon, sur tous ses
   * appareils. Un Divin descendu sur personne se refuse : sa légende reste
   * aux mots du Sphinx.
   */
  lireLaLegende(profileId: string, brut: unknown): Promise<LegendeLue | RefusDuSphinx> {
    const corps = (brut ?? {}) as { divin?: unknown }
    return this.unALaFois(profileId, async (): Promise<LegendeLue | RefusDuSphinx> => {
      const cle = typeof corps.divin === 'string' && leDivin(corps.divin) ? corps.divin : null
      if (!cle) return { refus: 400, error: 'Ce Divin est inconnu : recharge la page.' }
      const descentes = await this.deps.profiles.divinsDescendus()
      if (!descentes.get(cle)?.length) return { refus: 409, error: 'Ce Divin n’est encore descendu sur personne : sa légende reste voilée.' }
      const lignes = await this.deps.profiles.retenirUnePhraseDuSphinx(profileId, cle, 'lue', this.deps.maintenant())
      const [divin] = await this.divinsVus(profileId, descentes, sesPhrasesLues(lignes), cle)
      return divin?.legende ? { accuse: true, divin } : { refus: 409, error: 'Ce Divin n’est encore descendu sur personne : sa légende reste voilée.' }
    })
  }

  /**
   * Ce que l'accueil annonce des Divins descendus ce dernier mois (`fenetre`)
   * : la première descente de chacun — les suivantes ne s'annoncent ni ne se
   * nomment, sans une annonce par jour pour un Divin facile —, une fois,
   * jamais à qui le porte, celles déjà annoncées écartées (`deja`, ses lignes
   * `annoncee` sous `descendu:<Divin>`, lues dans le lot de l'accueil). Chez
   * qui, sauf un masqué du classement ; jamais où, ni comment, ni l'heure : le
   * jour seul, à minuit. De la mémoire des profils, ses porteurs d'un
   * aller-retour au plus — seulement s'il y a quelque chose à annoncer.
   */
  async annoncesDesDescentes(profileId: string, deja: ReadonlySet<string>, maintenant: number, fenetre: number): Promise<Extract<AnnonceDeLAdministrateur, { sorte: 'divin' }>[]> {
    const descentes = await this.deps.profiles.divinsDescendus()
    // Une à la fois, la plus récente d'abord : deux bandeaux l'un sur l'autre faisaient défiler l'accueil de 48 px en
    // 360 × 640 (le rendu du 6 décembre 2026). Montrée, elle est retenue : la suivante vient à l'accueil d'après.
    const aDire = DIVINS.flatMap(d => {
      const liste = descentes.get(d.key) ?? []
      const premiere = liste[0]
      if (!premiere || maintenant - premiere.le >= fenetre) return []
      if (liste.some(x => x.id === profileId) || deja.has(cleDeLaDescente(d.key))) return []
      return [{ divin: { key: d.key, nom: d.nom }, premiere }]
    })
      .sort((a, b) => b.premiere.le - a.premiere.le)
      .slice(0, 1)
    if (aDire.length === 0) return []
    const fiches = new Map((await this.deps.profiles.byIds(aDire.map(a => a.premiere.id))).flatMap(p => (p ? [[p.id, p] as const] : [])))
    const masque = this.deps.masque ?? (() => false)
    return aDire.flatMap(({ divin, premiere }) => {
      const p = fiches.get(premiere.id)
      const chez = p && !masque(p.id) ? { nom: p.name, avatar: this.deps.profiles.avatarPorte(p), ...apparenceDeLAvatar(this.deps.profiles.apparenceDe(p)) } : null
      return [{ id: `divin:${divin.key}`, sorte: 'divin' as const, divin, chez, le: minuitDe(premiere.le) }]
    })
  }

  /** L'accueil a annoncé la descente d'un Divin (`POST /api/joueur/divins/annonce`) : elle ne s'y redira plus, sur aucun de ses appareils. */
  async annoncerLaDescente(profileId: string, brut: unknown): Promise<{ accuse: true } | RefusDuSphinx> {
    const brutDuDivin = ((brut ?? {}) as { divin?: unknown }).divin
    const cle = typeof brutDuDivin === 'string' && leDivin(brutDuDivin) ? brutDuDivin : null
    if (!cle || !(await this.deps.profiles.divinsDescendus()).get(cle)?.length) return { refus: 400, error: 'Ce Divin n’est pas descendu : recharge la page.' }
    await this.deps.profiles.retenirUnePhraseDuSphinx(profileId, cleDeLaDescente(cle), 'annoncee', this.deps.maintenant())
    return { accuse: true }
  }

  // ── Un mot qu'on lui a dit ─────────────────────────────────────────────────

  /**
   * Un mot inscrit sur un trait de sa phrase (`POST /api/joueur/sphinx/inscrire`,
   * `{ divin, place, mot }` ; le premier retour de la production, le
   * 24 novembre 2026 : « Je vois nulle part où rentrer le mot des autres »).
   * Juste **et déjà trouvé par quelqu'un**, il est appris, à lui pour de bon —
   * une ligne à part (`appris`). Juste mais que personne n'a trouvé, c'est la
   * réponse d'un faux : sans quoi les petits mots et les nombres se
   * devineraient seuls, la forme de la phrase disant leur longueur, et le
   * seuil d'une règle avec eux (invariant 21). Chaque faux coûte une des
   * `ERREURS_D_INSCRIPTION_PAR_JOUR` erreurs du jour ; plus aucune, il ne
   * s'inscrit plus rien — on demande, on ne devine pas. Le Divin du moment et
   * les phrases retrouvées seulement : celles qu'il voit. Pour tout profil,
   * habitué ou non : un ami peut lui dire ses mots.
   */
  inscrire(profileId: string, brut: unknown): Promise<InscriptionDuSphinx | RefusDuSphinx> {
    const corps = (brut ?? {}) as { divin?: unknown; place?: unknown; mot?: unknown }
    return this.unALaFois(profileId, async (): Promise<InscriptionDuSphinx | RefusDuSphinx> => {
      await this.pret()
      const cle = typeof corps.divin === 'string' ? corps.divin : ''
      if (!ORDRE_DU_SPHINX.includes(cle) || !CATALOGUE.has(cle)) return { refus: 400, error: 'Le Sphinx ne connaît pas ce Divin : recharge la page.' }
      const deTous = this.motsDeTous()
      if (cle !== this.moment() && !devoile(cle, deTous, this.legende, this.descendus())) {
        return { refus: 409, error: 'Le Sphinx ne parle pas encore de ce Divin : recharge la page.' }
      }
      const legende = this.legende(cle)
      const place = corps.place
      const leMot = legende && typeof place === 'number' && Number.isInteger(place) ? motsDeLaLegende(legende)[place] : undefined
      if (!leMot || !leMot.cache) return { refus: 400, error: 'Ce mot-là se lit déjà : choisis un trait vide.' }
      const tape = typeof corps.mot === 'string' ? tronquer(corps.mot.trim(), MOT_INSCRIT_MAX) : ''
      if (!lettresDuMot(tape)) return { refus: 400, error: 'Écris le mot avant de l’inscrire.' }
      const maintenant = this.deps.maintenant()
      const aujourdhui = jourDe(maintenant)
      const lignes = await this.deps.profiles.visitesDuSphinx(profileId)
      const porte = new Set(this.deps.profiles.divinsOf(profileId))
      // Trouvé, appris, ou toute la phrase à lui (son porteur, retrouvée et choisie) : rien à inscrire.
      if (this.phraseDe(cle, lignes, porte)?.mots[place as number]?.texte !== undefined) return { refus: 409, error: 'Ce mot-là, tu le connais déjà.' }
      const erreurs = (l: readonly LigneDuSphinx[]) => l.find(x => x.jour === jourDesErreurs(aujourdhui))?.essais ?? 0
      if (erreurs(lignes) >= ERREURS_D_INSCRIPTION_PAR_JOUR) {
        return { refus: 429, error: `Tu as fait tes ${ERREURS_D_INSCRIPTION_PAR_JOUR} erreurs du jour : demande le mot à qui l’a trouvé, et reviens demain.` }
      }
      const juste = motsEgaux(tape, leMot.texte) && (deTous.get(cle)?.has(place as number) ?? false)
      // Juste, ce qui lui manque de chacun change : l'aperçu de ceux à qui demander se refait — ses amis lus de front avec
      // l'écriture, pour l'ordre des visages.
      const [apres, amis] = await Promise.all([
        this.deps.profiles.inscrireUnMotDuSphinx(profileId, {
          divin: cle,
          place: place as number,
          juste,
          jourDesErreurs: jourDesErreurs(aujourdhui),
          erreursMax: ERREURS_D_INSCRIPTION_PAR_JOUR,
          quand: maintenant,
        }),
        juste ? this.deps.campagne.amisDe(profileId).catch((): string[] => []) : Promise.resolve([] as string[]),
      ])
      const lue = this.phraseDe(cle, apres, porte)
      if (!lue) return { refus: 409, error: 'Cette phrase ne se lit pas : recharge la page.' }
      const phrase = juste ? ((await this.avecQui([lue], profileId, new Set(amis)))[0] ?? lue) : lue
      return { accuse: true, juste, erreursRestantes: Math.max(0, ERREURS_D_INSCRIPTION_PAR_JOUR - erreurs(apres)), phrase }
    })
  }

  /**
   * Ce que l'accueil annonce des phrases retrouvées par tous ce dernier mois
   * (`fenetre`) : son Divin et ceux qui y ont trouvé un mot, les trois
   * premiers nommés comme on les lit (`nomsAffiches`, invariant 17), puis
   * combien d'autres. Jamais un mot de la phrase. **Jusqu'à ce qu'il la
   * touche** — « La voir » ou sa croix écrivent sa ligne `annoncee`
   * (`annoncerLaPhrase`), et celles-là s'écartent (`deja`, lues dans le lot de
   * l'accueil) : montrée une fois, elle passait inaperçue (le retour du
   * propriétaire du 9 décembre 2026). Une à la fois, la plus récente d'abord :
   * elle reste, et deux bandeaux l'un sur l'autre feraient défiler l'accueil
   * (comme les descentes, `annoncesDesDescentes`) ; la suivante vient une fois
   * celle-ci touchée. De mémoire seulement : les mots de tous pas encore lus
   * sur ce processus — la ligne des missions les lit, partie avec
   * l'accueil —, rien ; l'accueil suivant la dira.
   */
  annoncesDeLAccueil(deja: ReadonlySet<string>, maintenant: number, fenetre: number): Extract<AnnonceDeLAdministrateur, { sorte: 'phrase' }>[] {
    if (!this.mots) return []
    return phrasesReconstituees(this.mots, undefined, this.legende)
      .flatMap(({ divin }) => {
        if (deja.has(divin.key)) return []
        const dates = cachesDe(this.legende(divin.key)!).map(i => this.premiers.get(`${divin.key}|${i}`) ?? 0)
        const le = Math.max(0, ...dates)
        if (maintenant - le >= fenetre) return []
        const qui = this.trouveurs.get(divin.key) ?? []
        const marques = nomsAffiches(qui.map(t => ({ id: t.id, name: t.name, avatar: t.avatar, legendaire: t.legendaire })))
        const grace = qui.slice(0, GRACE_A).map(t => marques.get(t.id) ?? t.name)
        return [{ id: `phrase:${divin.key}`, sorte: 'phrase' as const, divin, grace, autres: Math.max(0, qui.length - GRACE_A), le }]
      })
      .sort((a, b) => b.le - a.le)
      .slice(0, 1)
  }

  // ── Au QG ─────────────────────────────────────────────────────────────────

  /**
   * La page du Sphinx au QG (`GET /api/admin/sphinx`) : tout se dérive des
   * visites (un lot, `lecturesDuSphinxAuQg`) et de la mémoire des mots de tous.
   * Du Divin du moment, son nom et combien de ses mots cachés tous ont trouvés
   * — ni lesquels, ni la forme de sa phrase : le propriétaire la cherche aussi ;
   * d'une phrase reconstituée, son Divin et sa date, jamais son texte ; d'une
   * énigme, ses vers et ses comptes, jamais sa réponse.
   */
  async auQg(profileId: string | null): Promise<PageDuSphinxAuQg> {
    const maintenant = this.deps.maintenant()
    const aujourdhui = jourDe(maintenant)
    const [lu] = await Promise.all([
      this.deps.profiles.lecturesDuSphinxAuQg({ depuis: jourAvant(aujourdhui, JOURS_DU_SPHINX_AU_QG - 1), aujourdhui, profileId }),
      this.pret(),
    ])
    const mots = this.motsDeTous()
    // Le même que celui des joueurs : un Divin descendu n'est plus cherché (le 6 décembre 2026).
    const moment = this.moment()
    const nomme = (cle: string) => ({ key: cle, nom: leDivin(cle)?.nom ?? '' })
    // Le premier instant de chaque mot trouvé : une phrase est reconstituée le jour où son dernier mot l'a été.
    const premier = new Map(lu.premiersMots.map(p => [`${p.divin}|${p.mot}`, p.le]))
    const reconstituees = ORDRE_DU_SPHINX.filter(cle => CATALOGUE.has(cle) && reconstituee(cle, mots, this.legende)).map(cle => {
      const dates = cachesDe(this.legende(cle)!).map(i => premier.get(`${cle}|${i}`))
      return { divin: nomme(cle), le: dates.every((d): d is number => d !== undefined) ? Math.max(...dates) : null }
    })
    const parEnigme = new Map<string, Map<string, number>>()
    for (const l of lu.parEnigme) {
      if (!parEnigme.has(l.enigme)) parEnigme.set(l.enigme, new Map())
      parEnigme.get(l.enigme)!.set(l.etat, l.n)
    }
    const siennes = new Map<string, 'vue' | 'en-cours'>()
    // Celle qui l'attend, de quelque jour qu'elle date : une énigme attend sa fin.
    const enCours = visiteEnCours(lu.siennes, aujourdhui)
    for (const l of lu.siennes) {
      // Une phrase lue ou annoncée n'est pas une énigme ; une énigme comptée pour vue, si.
      if (l.etat === 'lue' || l.etat === 'annoncee') continue
      if (!siennes.has(l.enigme)) siennes.set(l.enigme, 'vue')
    }
    if (enCours && !estClose(enCours)) siennes.set(enCours.enigme, 'en-cours')
    const habitues = new Set([...(this.habitues.jour === aujourdhui ? this.habitues.ids : []), ...lu.visitesDuJour])
    return {
      maintenant,
      aujourdhui,
      moment: moment
        ? (() => {
            const caches = cachesDe(this.legende(moment)!)
            return { divin: nomme(moment), parTous: caches.filter(i => mots.get(moment)?.has(i)).length, aTrouver: caches.length }
          })()
        : null,
      reconstituees,
      habitues: habitues.size,
      jours: visitesParJour(lu.parJour, aujourdhui),
      enigmes: this.enigmes.map(e => {
        const issues = parEnigme.get(e.numero) ?? new Map<string, number>()
        return {
          numero: e.numero,
          sorte: e.sorte,
          ...(e.probleme && { titre: e.probleme.titre }),
          difficulte: e.difficulte,
          // D'un problème, ce que le joueur lit : son récit, sa question, ses propositions — jamais sa réponse.
          vers: e.probleme ? enonceDe(e.probleme) : e.vers,
          vues: [...issues.values()].reduce((n, v) => n + v, 0),
          resolues: issues.get('resolue') ?? 0,
          perdues: issues.get('perdue') ?? 0,
          chat: issues.get('abandonnee') ?? 0,
          aToi: siennes.get(e.numero) ?? null,
        }
      }),
      profil: profileId !== null,
    }
  }

  /**
   * « Voir la réponse », au QG : la réponse d'une énigme, rangée d'abord parmi
   * celles que le profil de l'administrateur a vues — le Sphinx ne la lui
   * proposera jamais (`choisirLEnigme`). Sans profil, rien où la ranger : elle
   * ne part pas. Celle que le Sphinx lui pose en ce moment, de quelque jour
   * qu'elle date, ne se lit pas ici — il y répondrait en la sachant. Une
   * écriture à la fois par profil, comme ses gestes.
   */
  reponseAuQg(numero: string, profileId: string | null): Promise<ReponseDuSphinxAuQg | RefusDuSphinx> {
    const e = this.enigme(numero)
    if (!e) return Promise.resolve({ refus: 404, error: 'Cette énigme n’est pas dans la réserve : recharge la page.' })
    if (!profileId) {
      return Promise.resolve({ refus: 409, error: 'Ton compte n’a pas de profil où ranger cette énigme : connecte-toi à ton profil, puis reviens.' })
    }
    const laPose = (lignes: readonly LigneDuSphinx[]) => {
      const enCours = visiteEnCours(lignes, jourDe(this.deps.maintenant()))
      return enCours !== undefined && !estClose(enCours) && enCours.enigme === numero
    }
    const refus: RefusDuSphinx = { refus: 409, error: 'Le Sphinx te la pose en ce moment : réponds-lui, ou donne ta langue au chat, avant de lire sa réponse ici.' }
    return this.unALaFois(profileId, async () => {
      const avant = await this.deps.profiles.visitesDuSphinx(profileId)
      if (laPose(avant)) return refus
      const { lignes } = await this.deps.profiles.compterUneEnigmePourVue(profileId, numero, this.deps.maintenant())
      // Posée entre-temps par sa ligne des missions, d'un autre onglet : elle reste à lui, sans sa réponse.
      if (laPose(lignes)) return refus
      return { numero, solution: e.solution, ...(e.cle && { cle: e.cle }), acceptees: accepteesAuQg(e), presque: e.presque, deja: avant.some(l => l.enigme === numero) }
    })
  }
}
