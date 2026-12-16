// Le Sphinx de l'accueil (le plan du 24 novembre 2026,
// `retours/2026-11-24/le-sphinx/plan.md`) : parfois, sur l'accueil d'un
// habitué, il propose une énigme de 1858 ; résolue, elle dévoile un mot de la
// phrase du Divin du moment — le même pour tout le serveur.
//
// Ce module part dans le paquet du navigateur : il ne porte que des formes et
// des comptes. Ni une réponse d'énigme — elles vivent dans la réserve du
// serveur, et ne partent qu'une fois la visite close —, ni
// une légende de Divin, ni une règle (invariant 21). Le serveur décide tout
// (`server/src/core/sphinx.ts`) ; la page montre ce qu'il envoie.

import type { ApparenceDeLAvatar } from './profil'

/** Combien de jours joués, sur les derniers, font un habitué : le Sphinx ne parle qu'à eux. */
export const JOURS_DE_L_HABITUE = 4
/** Sur combien de jours, aujourd'hui compris, à l'heure de Paris. */
export const FENETRE_DE_L_HABITUE = 7
/** Les essais d'une énigme : une réponse qui brûle n'en coûte pas. */
export const ESSAIS_DU_SPHINX = 3

/**
 * Ce que devient une visite : proposée, remise à plus tard (le Sphinx
 * épinglé sur l'accueil), puis close — résolue, perdue au troisième essai, ou
 * abandonnée (« Je donne ma langue au chat »). Elle attend sa fin de jour en
 * jour (le choix du propriétaire du 25 novembre 2026) : une seule à la fois.
 */
export type EtatDeLaVisite = 'proposee' | 'plus-tard' | 'resolue' | 'perdue' | 'abandonnee'
export const VISITE_CLOSE: readonly EtatDeLaVisite[] = ['resolue', 'perdue', 'abandonnee']

/**
 * Ce qu'un joueur fait d'une visite (`POST /api/joueur/sphinx`). `surgir` est
 * l'arrivée du Sphinx sur son accueil, que la page dit d'elle-même : il ne
 * surgit qu'une fois par visite, ensuite il s'épingle (le retour du
 * propriétaire du 24 novembre 2026).
 */
export const GESTES_DU_SPHINX = ['surgir', 'ecouter', 'plus-tard', 'repondre', 'chat', 'voir'] as const
export type GesteDuSphinx = (typeof GESTES_DU_SPHINX)[number]

/**
 * Ce que l'accueil lit dans ses missions (`MissionsDuJour.sphinx`) : une visite attend son arrivée — elle surgit —,
 * ou elle est épinglée : il l'a remise à plus tard, le Sphinx lui a déjà parlé (`ecoutee_le`), ou il n'a pas joué
 * celle d'avant — elle s'épingle sans l'interpeller.
 */
export type SphinxDesMissions = 'attend' | 'epingle'

/**
 * Un mot de la phrase d'un Divin, tel qu'un profil le voit. `forme` : un
 * trait par lettre, l'apostrophe et le trait d'union montrés (« _’___ ») ;
 * `texte`, seulement s'il est offert — un petit mot, jamais un nombre —, s'il
 * l'a gagné, ou si la phrase est reconstituée.
 */
export interface MotDeLaPhrase {
  forme: string
  texte?: string
  /** Un petit mot, que tout le monde voit. */
  offert?: true
  /** Un mot que le Sphinx lui a soufflé. */
  sien?: true
  /** Un mot qu'il a inscrit lui-même, juste — qu'un autre lui a dit (`POST /api/joueur/sphinx/inscrire`). */
  appris?: true
}

/**
 * Qui a trouvé des mots de cette phrase, et combien — jamais lesquels : à qui
 * les demander (`GET /api/joueur/sphinx/qui`). Ses amis d'abord, puis les
 * plus riches en mots, puis les premiers venus ; jamais lui-même, ni un
 * masqué ou un suspendu. Le prénom tel qu'on le lit (`nomsAffiches`,
 * invariant 17), l'avatar qu'il porte. `pourToi` : combien de ses mots lui
 * manquent — ni trouvés, ni inscrits, ni lus —, un nombre, jamais lesquels
 * (le souhait du propriétaire du 6 décembre 2026 : « voir les personnes qui
 * ont des mots que l'on a pas »).
 */
export type QuiADesMots = {
  id: string
  nom: string
  avatar: string
  mots: number
  pourToi: number
  ami?: true
} & ApparenceDeLAvatar

/** `GET /api/joueur/sphinx/qui?divin=` : tous ceux qui ont des mots d'une phrase, dans l'ordre de « Tous ». */
export interface QuiADesMotsDUnePhrase {
  divin: string
  qui: QuiADesMots[]
}

/**
 * Ceux qui ont des mots d'une phrase, en un coup d'œil — la ligne de la fiche
 * dans l'album (la maquette validée le 6 décembre 2026,
 * `retours/2026-12-06/qui-a-des-mots/`) : combien en ont, combien en ont
 * qu'il n'a pas, et trois visages — ceux qui en ont pour lui d'abord
 * (`pourToiDAbord`), sinon tous. La liste entière vient à la demande : la
 * page ne grossit pas avec le nombre d'habitués.
 */
export interface ApercuDeQuiADesMots {
  combien: number
  pourToi: number
  visages: ({ id: string; avatar: string; ami?: true } & ApparenceDeLAvatar)[]
}

/** Combien de visages la ligne de la fiche montre. */
export const VISAGES_DE_L_APERCU = 3
/** À partir de combien de noms la fenêtre propose de chercher un prénom. */
export const NOMS_POUR_CHERCHER = 10

/**
 * « Pour toi » : ceux qui ont au moins un mot qu'il n'a pas, ses amis
 * d'abord, puis qui en a le plus pour lui ; à égalité, l'ordre de « Tous »
 * (le tri est stable). Une seule règle, que le serveur lit pour les visages
 * de l'aperçu et la page pour l'onglet.
 */
export function pourToiDAbord<T extends { pourToi: number; ami?: true }>(qui: readonly T[]): T[] {
  return qui.filter(q => q.pourToi > 0).sort((a, b) => Number(!!b.ami) - Number(!!a.ami) || b.pourToi - a.pourToi)
}

/** Les visages de l'aperçu, d'une liste dans l'ordre de « Tous » : ceux qui ont des mots pour lui, sinon tous. */
export function visagesDe<T extends { pourToi: number; ami?: true }>(qui: readonly T[]): T[] {
  const pourLui = pourToiDAbord(qui)
  return (pourLui.length > 0 ? pourLui : qui).slice(0, VISAGES_DE_L_APERCU)
}

/** L'aperçu d'une liste dans l'ordre de « Tous » : la page le refait de la liste qu'elle vient de lire. */
export function apercuDe<T extends { id: string; avatar: string; pourToi: number; ami?: true } & ApparenceDeLAvatar>(qui: readonly T[]): ApercuDeQuiADesMots {
  return {
    combien: qui.length,
    pourToi: pourToiDAbord(qui).length,
    visages: visagesDe(qui).map(q => ({
      id: q.id,
      avatar: q.avatar,
      ...(q.ami && { ami: true as const }),
      ...(q.finition && { finition: q.finition }),
      ...(q.eclat && { eclat: q.eclat }),
      ...(q.legendaire && { legendaire: q.legendaire }),
      ...(q.sceau && { sceau: q.sceau }),
    })),
  }
}

/** Les erreurs qu'il peut faire chaque jour en inscrivant des mots : au-delà, on demande, on ne devine pas. */
export const ERREURS_D_INSCRIPTION_PAR_JOUR = 5

/** La phrase d'un Divin, telle que ce profil la voit. */
export interface PhraseDuSphinx {
  divin: { key: string; nom: string }
  mots: MotDeLaPhrase[]
  /** Ses mots cachés, en tout. */
  aTrouver: number
  /** Combien il en a trouvé. */
  siens: number
  /** Combien il en a inscrit lui-même, juste, de ceux qu'on lui a dits. */
  appris?: number
  /** Combien tous les profils en ont trouvé ensemble — un nombre, jamais lesquels. */
  parTous: number
  /**
   * Tous ses mots trouvés, par tous — retrouvée. Elle ne s'impose plus (la
   * décision du propriétaire du 24 novembre 2026 : chacun avance à son
   * rythme) : elle ne se montre entière qu'à qui choisit de la lire.
   */
  reconstituee: boolean
  /**
   * Son Divin est descendu sur quelqu'un (le choix du propriétaire du
   * 6 décembre 2026) : sa phrase est dévoilée comme une phrase retrouvée —
   * elle se lit à sa demande —, et le Sphinx ne la cherche plus avec tous.
   */
  descendu?: true
  /**
   * Retrouvée par tous ou son Divin descendu, et pas encore lue par lui : elle
   * se dévoile à sa demande (`POST /api/joueur/sphinx/phrase`). Jusque-là, rien
   * de plus que ses mots, les petits mots offerts, la forme du reste et le
   * compte.
   */
  aDevoiler?: true
  /**
   * La phrase entière, ponctuation comprise, à qui la voit entière : il porte
   * ce Divin, il l'a choisie une fois retrouvée, ou il en a trouvé lui-même
   * chaque mot caché. Absente sinon.
   */
  legende?: string
  /** Il porte ce Divin : il en connaît la légende, elle se montre entière à lui. */
  porteur?: true
  /**
   * Qui en a trouvé des mots, en un coup d'œil — à qui les demander
   * (`GET /api/joueur/sphinx`, et l'inscription d'un mot qui le change) ;
   * absent quand personne n'en a. Un nom neuf : une page d'avant lisait
   * `quiADesMots`, une liste, et s'arrêtait sur un objet.
   */
  apercuDeQui?: ApercuDeQuiADesMots
}

/**
 * Un mot inscrit sur un trait de sa phrase (`POST /api/joueur/sphinx/inscrire`,
 * `{ divin, place, mot }`) : juste, il se retourne ; faux — ou juste mais que
 * personne n'a encore trouvé, la même réponse —, une erreur de moins pour la
 * journée.
 */
export interface InscriptionDuSphinx {
  accuse: true
  juste: boolean
  /** Ses erreurs qui restent aujourd'hui. */
  erreursRestantes: number
  phrase: PhraseDuSphinx
}

/**
 * Ce que le Sphinx pose : une énigme ou une charade de 1858, en vers, ou —
 * une visite sur cinq — un problème (le souhait du propriétaire du
 * 25 novembre 2026, sur les « Can you solve this riddle? » de TED-Ed : une
 * petite histoire, une question à réponse fermée, puis la solution pas à pas).
 */
export type SorteDePiece = 'enigme' | 'charade' | 'probleme'

/**
 * Comment un problème se répond : un nombre, tapé, en trois essais ; ou un
 * choix entre trois à cinq propositions, d'un seul toucher — à trois essais,
 * on les essaierait toutes.
 */
export type ReponseDUnProbleme = { sorte: 'nombre' } | { sorte: 'choix'; propositions: { texte: string; emoji?: string }[] }

/** Un problème, tel que la page le reçoit : son récit et sa question, jamais sa réponse ni sa solution avant la fin. */
export interface ProblemeDuSphinx {
  /** « Le passeur » : la page dit « Le problème du passeur ». */
  titre: string
  /** Quelques paragraphes courts, qui paraissent un à un. */
  recit: string[]
  question: string
  /** Une règle de comptage, en une phrase (« un aller compte pour une traversée, un retour aussi »). */
  aide?: string
  /** Une ligne d'emojis qui montre la situation — jamais la solution. */
  figure?: string
  reponse: ReponseDUnProbleme
  /** D'où il vient : un livre du domaine public, raconté avec nos mots — son lien, une fois la visite close (`EnigmeDuSphinx.source`). */
  source: { texte: string; lien?: string }
}

/** Une étape de la solution d'un problème : ce que dit le Sphinx, et ce qu'elle montre (une ligne d'emojis, des nombres). */
export interface EtapeDeLaSolution {
  dit: string
  etat?: string
}

/** Une énigme, telle que la page la reçoit : sa réponse seulement une fois la visite close. */
export interface EnigmeDuSphinx {
  /**
   * Son numéro dans le livre, une fois la visite close — avec le recueil, il menait au livre, et le livre a sa clé :
   * un morceau partagé suffisait à retrouver l'énigme entière, réponse comprise (le 9 décembre 2026).
   */
  numero?: string
  sorte: SorteDePiece
  /** Les vers d'une énigme ou d'une charade ; un problème n'en a pas. */
  vers: string[]
  /** Le livre d'où elle vient, toujours ; sa page et le lien de son fac-similé, une fois la visite close, comme son numéro. */
  source: { recueil: string; page?: string; facSimile?: string }
  /** Un problème : son récit, sa question et comment s'y répond. */
  probleme?: ProblemeDuSphinx
  /**
   * Un problème difficile — mesuré à l'aveugle : le joueur ordinaire s'y
   * trompait — : le Sphinx l'annonce redoutable, et qu'on a des jours pour y
   * réfléchir (le choix du propriétaire du 26 novembre 2026). Rien de sa
   * réponse : sa difficulté seule.
   */
  redoutable?: true
  /** La solution du livre, une fois la visite close — d'un problème, sa réponse dite en mots. */
  solution?: string
  /** Une charade : comment la clé du livre la découpe (« Cher-cher »), une fois la visite close. */
  cle?: string
  /** Un problème à choisir : la bonne proposition, une fois la visite close. */
  bonne?: number
  /** Un problème : sa solution pas à pas, une fois la visite close. */
  explication?: EtapeDeLaSolution[]
}

/** Les essais d'une pièce : trois, sauf un problème à choisir, qui se joue d'un seul toucher. */
export function essaisDe(piece: { probleme?: { reponse: ReponseDUnProbleme } }): number {
  return piece.probleme?.reponse.sorte === 'choix' ? 1 : ESSAIS_DU_SPHINX
}

/** La visite du jour. */
export interface VisiteDuSphinx {
  jour: string
  etat: EtatDeLaVisite
  divin: { key: string; nom: string }
  enigme: EnigmeDuSphinx
  essaisRestants: number
  /** Le mot gagné, une fois l'énigme résolue : sa place dans la phrase de son Divin, et son texte. */
  mot?: { index: number; texte: string }
  /** La phrase du Divin de cette visite, telle qu'il la voit. */
  phrase: PhraseDuSphinx
}

// ── Les trois énigmes ───────────────────────────────────────────────────────
//
// Le plan du 13 décembre 2026 (`retours/2026-12-13/les-trois-enigmes/plan.md`),
// qui remplace l'énigme déchirée (jamais mise en ligne) : trois énigmes
// entières à la fois pour tout le serveur — une manche —, deux habitués par
// énigme le premier jour, un de plus chaque jour, quatre au plus. Trois jours
// chacune, puis le Sphinx la change. Les trois résolues, la manche souffle le
// même mot à tous ses membres. Ce que la page reçoit : les vers de toutes,
// leurs membres, ce qu'ils ont tenté — la réponse d'une énigme seulement à ses
// membres, une fois close.

/** Les énigmes d'une manche : le mot vient quand les trois sont résolues. */
export const ENIGMES_PAR_MANCHE = 3
/** Les jours d'une énigme, du jour où son premier membre la reçoit jusqu'à minuit (heure de Paris) : puis elle est changée. */
export const JOURS_D_UNE_ENIGME = 3
/** Les essais de chacun sur son énigme de la manche : trois, comme une visite. */
export const ESSAIS_PAR_HABITUE = 3

/** Un habitué tel que la page le nomme : son prénom tel qu'on le lit (`nomsAffiches`), l'avatar qu'il porte ; lui-même, `toi`. */
export type HabitueDuSphinx = { id: string; nom: string; avatar: string; ami?: true; toi?: true } & ApparenceDeLAvatar

/** Ce qu'un membre a tenté : une réponse fausse, ou qui brûle — elles se lisent de toute la manche, avec son prénom. */
export type TentativeDuSphinx = HabitueDuSphinx & { texte: string; verdict: 'faux' | 'brulant'; le: number }

/** Une énigme de la manche, telle qu'un de ses membres la voit — la sienne, ou celle des autres, qu'il peut lire et aider. */
export interface EnigmeDeLaManche {
  /** Ce que le geste redit (`enigme`) : une page d'avant ne répond pas à celle qui l'a remplacée. */
  id: number
  /** Sa place dans la manche, de 1 à 3. */
  place: number
  /** Changée : la manche s'est close sans mot sur elle — sa deuxième remplaçante, pas trouvée non plus. */
  etat: 'ouverte' | 'resolue' | 'changee'
  sorte: 'enigme' | 'charade'
  vers: string[]
  /** Elle en remplace une que personne n'a trouvée : la première (1), ou la deuxième (2). */
  remplacement?: number
  /**
   * Une difficile : de temps en temps, une manche en pose une à la place de sa moyenne, et le Sphinx l'annonce (le choix
   * du propriétaire du 14 décembre 2026). Sa difficulté, rien de sa réponse.
   */
  redoutable?: true
  /** Ouverte et reçue : l'instant où le Sphinx la changera, faute de réponse. */
  echeance?: number
  /**
   * Ouverte et reçue : ses jours qui restent, aujourd'hui compris, à l'heure de Paris — 3, 2, puis 1, le dernier.
   * Comptés au serveur : l'horloge d'un téléphone dérive (invariant 6).
   */
  joursRestants?: number
  /** Ses membres, ses amis d'abord, nommés comme on les lit (`nomsAffiches`). */
  membres: HabitueDuSphinx[]
  /** Combien de places elle a aujourd'hui : deux, puis une de plus chaque jour, quatre au plus. */
  places: number
  /** Il en est. */
  sienne?: true
  /** Sienne, reçue et pas encore montrée par le Sphinx. */
  neuve?: true
  /** Sienne : ses essais qui restent. */
  essaisRestants?: number
  /**
   * Sienne, trouvée par un autre membre : sa réponse ne lui est pas dite — il la cherche lui-même, avec les essais qui
   * lui restent, ou la voit quand il veut (`voir`), sans limite (le choix du propriétaire du 16 décembre 2026). À la page
   * qui le dit (`chercher`) ; une page d'avant reçoit la réponse comme avant.
   */
  aChercher?: true
  /** Sienne, trouvée par un autre membre, puis par lui à son tour. */
  aSonTour?: true
  /** Ce que ses membres ont tenté, la plus récente d'abord. */
  tentatives: TentativeDuSphinx[]
  /** Le livre d'où elle vient ; sa page et son lien seulement avec sa solution. */
  source: { recueil: string; page?: string; facSimile?: string }
  /** Close — trouvée, changée, ou la manche finie —, à ses membres seulement : son numéro, sa solution, sa clé. Aux autres, dans l'album. */
  numero?: string
  solution?: string
  cle?: string
}

/** La manche telle qu'un de ses membres la voit. */
export interface MancheDuSphinx {
  /** Son rang depuis la première. */
  rang: number
  etat: 'ouverte' | 'resolue' | 'abandonnee'
  /** Combien sont résolues : « 1/3 ». */
  resolues: number
  /** Les trois, chacune telle qu'elle est aujourd'hui — une énigme changée laisse sa place à la suivante. */
  enigmes: EnigmeDeLaManche[]
  /** Le Divin dont elle soufflera le mot — celui du moment —, ou dont elle l'a soufflé. */
  divin: { key: string; nom: string }
  /** Résolue : le mot qu'elle lui a soufflé. */
  mot?: { index: number; texte: string }
  /**
   * Le Sphinx ne lui a jamais dit la règle des trois énigmes : il la dit, en colère, et l'on ne peut pas passer — le
   * choix du propriétaire du 13 décembre 2026 (« il faut que ça ne soit pas passable la première fois. Puis après […]
   * un texte plus court et le sphinx pas en colère »). Écoutée jusqu'au bout (`ecouter`), elle ne revient plus.
   */
  regle?: true
}

/** Une énigme close dont la réponse se dit à ses membres : ses vers, et ce que le livre en dit. */
export interface PieceDevoilee {
  sorte: 'enigme' | 'charade'
  vers: string[]
  numero: string
  solution: string
  cle?: string
  source: { recueil: string; page?: string; facSimile?: string }
}

/**
 * Ce que le Sphinx lui dit à l'accueil, une fois chaque nouvelle — jamais une notification du téléphone (le choix du
 * propriétaire du 13 octobre 2026, redit le 12 décembre) : son énigme trouvée par un autre membre (jamais qui), son
 * énigme changée faute de réponse — sa réponse, et la nouvelle —, la manche finie, et le mot qu'elle lui souffle.
 */
export type AnnonceDeLaManche =
  /**
   * Son énigme trouvée par un autre membre : sa réponse (`piece`) ; ou, à une page qui sait la lui faire chercher,
   * `aChercher` et rien de sa réponse — `avantToi` s'il ne l'avait jamais vue (le Sphinx ne la lui avait pas montrée).
   */
  | { sorte: 'trouvee'; manche: number; enigme: number; piece?: PieceDevoilee; resolues: number; aChercher?: true; avantToi?: true }
  | { sorte: 'changee'; manche: number; ancienne: PieceDevoilee; nouvelle?: number }
  | { sorte: 'fin'; manche: number; issue: 'resolue' | 'abandonnee'; mot?: { index: number; texte: string; divin: { key: string; nom: string } } }

/** Ce qu'un geste sur une énigme de la manche rend (`POST /api/joueur/sphinx`, `{ geste, enigme, reponse? }`). */
export interface VerdictDeLaManche {
  accuse: true
  geste: GesteDuSphinx
  verdict?: 'juste' | 'brulant' | 'faux'
  /** Une réponse déjà tentée — par lui ou par un autre membre : elle ne coûte pas d'essai. */
  dejaDite?: true
  /** Juste, mais un autre membre l'avait dite avant lui, à l'instant. */
  parUnAutre?: true
  /** Son mot était le dernier qui manquait à tous : avec lui, la phrase est retrouvée. */
  retrouvee?: true
  /** Juste, sur une énigme qu'un autre membre avait trouvée : il l'a trouvée à son tour — rien de plus ne se gagne. */
  aSonTour?: true
  /** Une énigme cherchée d'une manche close, dans l'album : telle qu'elle est après le geste, sa réponse une fois finie. */
  cherchee?: EnigmeAChercher
  /** Après un geste de l'album : ses énigmes encore à chercher des manches closes. */
  aChercher?: EnigmeAChercher[]
  /** La manche du moment, s'il en est : écouter la fin d'une manche d'avant se fait aussi sans elle. */
  manche?: MancheDuSphinx
  /** Ce qu'il reste à lui dire. */
  annonces: AnnonceDeLaManche[]
  phrase: PhraseDuSphinx | null
}

// ── Le rattrapage, dans l'album ─────────────────────────────────────────────
//
// Une manche résolue souffle son mot à ses seuls membres ; qui n'en était pas
// le rattrape dans l'album, discrètement (le choix du propriétaire du
// 13 décembre 2026 : « un truc subtil, qui se trouve par exemple dans la
// collection […] vous n'avez pas encore ce mot, il a été résolu, voulez-vous
// résoudre les énigmes ? ») — une ligne sous la phrase de son Divin, jamais
// sur un trait : lequel des mots tous ont trouvé ne se dit pas (invariant 21).

/** Une manche résolue dont il n'a pas le mot, et le Divin dont elle l'a soufflé. */
export interface RattrapageDuSphinx {
  manche: number
  divin: { key: string; nom: string }
}

/** Une énigme d'une manche qu'il rattrape, seul : sa réponse seulement une fois close — trouvée, ou ses essais finis. */
export interface EnigmeARattraper {
  /** Sa place dans la manche, de 1 à 3 : ce que le geste redit. */
  place: number
  etat: 'ouverte' | 'resolue' | 'perdue'
  sorte: 'enigme' | 'charade'
  vers: string[]
  essaisRestants: number
  /** Le livre d'où elle vient ; sa page et son lien seulement avec sa solution. */
  source: { recueil: string; page?: string; facSimile?: string }
  numero?: string
  solution?: string
  cle?: string
}

/**
 * Une énigme d'une manche close qu'un autre membre a trouvée et qu'il cherche encore (le choix du propriétaire du
 * 16 décembre 2026, « sans limite ») : l'album la garde, sous la phrase du Divin dont sa manche a soufflé le mot.
 * `ouverte` tant qu'il la cherche ; `resolue`, trouvée à son tour ; `perdue`, ses essais finis ou sa réponse demandée.
 */
export interface EnigmeAChercher extends EnigmeARattraper {
  manche: number
  /** Ce que le geste redit (`enigme`). */
  id: number
  /** Le Divin sous la phrase duquel l'album la range : celui dont sa manche a soufflé le mot, sinon celui du moment. */
  divin: { key: string; nom: string }
}

/** Les trois énigmes d'une manche qu'il rattrape, telles qu'il les a laissées. */
export interface VueDuRattrapage {
  manche: number
  divin: { key: string; nom: string }
  enigmes: EnigmeARattraper[]
}

/** Ouvrir ses énigmes, répondre à l'une d'elles, ou voir le mot tout de suite. */
export const GESTES_DU_RATTRAPAGE = ['ouvrir', 'repondre', 'voir'] as const
export type GesteDuRattrapage = (typeof GESTES_DU_RATTRAPAGE)[number]

/** Ce qu'un geste du rattrapage rend (`POST /api/joueur/sphinx/rattrapage`, `{ manche, geste, place?, reponse? }`). */
export interface VerdictDuRattrapage {
  accuse: true
  verdict?: 'juste' | 'brulant' | 'faux' | 'perdu'
  /** Une réponse qu'il avait déjà donnée à cette énigme : elle ne coûte pas un second essai. */
  dejaDite?: true
  /** Ses trois énigmes, telles qu'elles sont après le geste. */
  rattrapage: VueDuRattrapage
  /** Le mot, à lui désormais — ses trois énigmes closes, ou « Le voir tout de suite » —, sa place et son texte. */
  mot?: { index: number; texte: string }
  /** La phrase de son Divin, telle qu'il la voit après le geste. */
  phrase: PhraseDuSphinx | null
  /** Ce qu'il lui reste à rattraper. */
  rattrapages: RattrapageDuSphinx[]
}

/** Ce que `GET /api/joueur/sphinx` rend à un profil : sa page fermée pour lui, rien d'autre ne part. */
export type LeSphinx = SphinxFerme | SphinxOuvert

/** La page du Sphinx fermée pour lui : en maintenance, ou bientôt disponible et lui pas testeur. */
export interface SphinxFerme {
  fermee: 'maintenance' | 'bientot'
}

export interface SphinxOuvert {
  fermee?: undefined
  habitue: boolean
  /** Ses jours joués, sur les `FENETRE_DE_L_HABITUE` derniers. */
  joursJoues: number
  /**
   * Le Sphinx lui est déjà apparu — une de ses visites, celle-ci comprise, a
   * surgi ou s'est ouverte —, sur ce téléphone ou un autre : sa présentation
   * se passe d'un toucher (le souhait du propriétaire du 1er décembre 2026 :
   * « à partir de la seconde visite, passer rapidement le texte »).
   */
  dejaApparu?: true
  visite: VisiteDuSphinx | null
  /** La manche des trois énigmes dont il est — celle du moment —, absente s'il n'en est pas (le plan du 13 décembre 2026). */
  manche?: MancheDuSphinx
  /** Ce que le Sphinx a à lui dire de ses manches, une fois chaque nouvelle. */
  annonces?: AnnonceDeLaManche[]
  /** Les manches résolues dont il n'a pas le mot, de la plus ancienne à la dernière : l'album les rattrape. */
  rattrapages?: RattrapageDuSphinx[]
  /** Ses énigmes à chercher des manches closes — trouvées par un autre membre — : l'album les garde, sans limite. */
  aChercher?: EnigmeAChercher[]
  /** La phrase du Divin du moment ; null quand tous les Divins sont dévoilés — leur phrase reconstituée, ou descendus. */
  phrase: PhraseDuSphinx | null
  /**
   * Les phrases dévoilées — que tous ont reconstituées, ou d'un Divin
   * descendu sur quelqu'un (`descendu`) —, telles qu'il les voit : entières
   * seulement s'il les a choisies, s'il porte leur Divin ou s'il en a trouvé
   * chaque mot. Le texte d'une phrase qu'il n'a pas choisie n'arrive pas
   * jusqu'à son navigateur.
   */
  reconstituees: PhraseDuSphinx[]
  /**
   * La phrase dont le Sphinx lui souffle les mots quand ce n'est pas celle du
   * Divin du moment : une phrase dévoilée qu'il a choisi de finir à son rythme
   * (le choix du propriétaire du 26 novembre 2026) — « Revenir au Divin du
   * moment » le défait. Depuis le 6 décembre 2026, le Sphinx ne la choisit
   * plus de lui-même : les Divins encore voilés passent d'abord.
   */
  aFinir?: PhraseAFinir
}

/** La phrase dévoilée qu'il finit avec le Sphinx. `choisie` est toujours vrai depuis le 6 décembre 2026 : gardé pour les pages d'avant. */
export interface PhraseAFinir {
  divin: { key: string; nom: string }
  choisie: boolean
}

/** « La phrase est retrouvée : la lire » (`POST /api/joueur/sphinx/phrase`, `{ divin }`) : la phrase entière, à lui pour de bon. */
export interface PhraseLueDuSphinx {
  accuse: true
  phrase: PhraseDuSphinx
}

/**
 * « La finir avec le Sphinx » (`POST /api/joueur/sphinx/finir`, `{ divin }`) :
 * ses énigmes suivantes lui soufflent les mots qu'il n'a pas d'une phrase que
 * tous ont retrouvée ; `{ divin: null }`, il revient au Divin du moment. Rend
 * ce que le Sphinx lui soufflera désormais.
 */
export interface PhraseAFinirDuSphinx {
  accuse: true
  aFinir: PhraseAFinir | null
}

/** Ce qu'un geste rend : son accusé, son verdict, et la visite d'après. */
export interface VerdictDuSphinx {
  accuse: true
  geste: GesteDuSphinx
  /** Une réponse : juste, brûlante — sans coûter d'essai —, fausse, ou la dernière fausse. Le chat : abandon. */
  verdict?: 'juste' | 'brulant' | 'faux' | 'perdu' | 'abandon'
  /** Une réponse déjà donnée : elle ne coûte pas un second essai. */
  dejaDite?: true
  /** Le mot gagné n'était encore à personne. */
  motNeuf?: boolean
  /**
   * Le mot neuf n'est pas tombé sur lui : sur le Divin du moment, chaque énigme
   * résolue a la même chance de le souffler, un par jour en moyenne (le choix
   * du propriétaire du 26 novembre 2026) — il a reçu un mot que d'autres
   * avaient trouvé.
   */
  pasLeMotNeuf?: true
  /** Son mot était le dernier qui manquait à tous : avec lui, la phrase est retrouvée. */
  retrouvee?: true
  visite: VisiteDuSphinx
  phrase: PhraseDuSphinx | null
}
