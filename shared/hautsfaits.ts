// Les hauts faits : ce qu'on décroche en jouant — les coups d'éclat, et les
// coups de malchance.
//
// Deux familles, qui ne se gagnent pas pareil.
//
// · Les hauts faits **de soirée** se jugent sur une soirée entière, à sa
//   clôture : un sans-faute, une remontée, une série noire. Ils se regagnent
//   d'une soirée à l'autre, et l'étagère compte les fois (« ×3 »). Le quiz du
//   jour, la campagne et ses sentiers ont les leurs, de la même famille — ils
//   se regagnent aussi, un jour, une série ou une épreuve au plus chacun
//   (`origine`).
// · Les hauts faits **de carrière** additionnent toutes les soirées : trois
//   paliers — bronze, argent, or —, qui ne tombent qu'une fois chacun. Ceux
//   du quiz du jour et de la campagne comptent ce qu'on y fait (`duJour`,
//   `deCampagne` — et `surLesSentiers` pour ce qui s'y valide en épreuve).
//
// Chacun a un ton. Les **éclats** récompensent un exploit ; les **ombres**,
// un coup de malchance — un prix, pas une punition. Le bas du classement a
// ainsi quelque chose à chasser, lui aussi : trois avatars légendaires ne se
// gagnent qu'en jouant mal (`shared/legendaires.ts`).
//
// Le catalogue est ici, pur et partagé : la page profil montre les règles, le
// serveur les applique (`server/src/core/hautsfaits.ts`). Chaque haut fait
// décroché garde une copie de son emoji et de son titre : une étagère se
// relit des années plus tard, même si un titre a changé entre-temps.
//
// Comme le reste du profil, un haut fait ne donne AUCUN avantage de jeu. Il
// dit d'où l'on vient, pas ce qu'on vaut ce soir.

import type { Carriere, StatsDeCampagne, StatsDuJour } from './profil'
import type { CleDeJeu } from './cabinet/jeux/regle'
import type { Rarete } from './badges'
import type { StatsDuPuits } from './puits/gains'
import { formatNumber } from './typographie'

export type Ton = 'eclat' | 'ombre'

/** Où se gagne un haut fait, s'il ne se gagne pas en soirée (`origineDe`) — le Cabinet de curiosités depuis le 4 novembre 2026, le puits du Sphinx depuis le 29. */
export type Origine = 'jour' | 'campagne' | 'sentiers' | 'cabinet' | 'puits'

export interface HautFaitDeSoiree {
  key: string
  famille: 'soiree'
  emoji: string
  title: string
  /** La règle, telle qu'on l'annonce. */
  rule: string
  ton: Ton
  /** L'expérience qu'il rapporte, chaque fois. */
  xp: number
  /**
   * Il ne paie qu'une fois, même regagné : sa condition, une fois tenue, le
   * reste — le Tour du monde tombait à chaque série d'après.
   */
  paieUneFois?: true
  /**
   * Il se gagne au quiz du jour ou en campagne, pas en soirée : la clôture
   * d'une soirée ne le juge jamais (`core/hautsfaits.ts` ne connaît que
   * `HAUTS_FAITS_DE_SOIREE`), et aucune soirée retirée ne le reprend.
   */
  origine?: Origine
}

export interface HautFaitDeCarriere {
  key: string
  famille: 'carriere'
  emoji: string
  title: string
  /** Ce qu'on compte, tel qu'on l'écrit sous la jauge : « réponses envoyées ». */
  mesure: string
  /** La même, au singulier — « 1 réponse envoyée », et « 0 » aussi, en français. */
  mesureUne: string
  /** Bronze, argent, or. */
  paliers: readonly [number, number, number]
  valeur: (c: Carriere) => number
  /**
   * Tiré du quiz du jour, et de ce qu'il compte : il tombe à la fin d'une
   * partie ou à la nuit qui clôt un jour (`accorderPaliersDuJour`), jamais à
   * la clôture d'une soirée, qui ne sait rien du quiz du jour.
   */
  duJour?: keyof StatsDuJour
  /**
   * Tiré de la campagne, et de ce qu'elle compte : il tombe à la fin d'une
   * série ou d'une épreuve (`accorderPaliersDeCampagne`), jamais à la
   * clôture d'une soirée.
   */
  deCampagne?: keyof StatsDeCampagne
  /**
   * Ce qu'il compte se valide sur les sentiers du savoir, en épreuve : il
   * tombe avec ceux de la campagne, qui compte les épreuves (`deCampagne`),
   * et l'album le range sur la page des sentiers.
   */
  surLesSentiers?: true
  /**
   * Ce qu'il compte se fait au Cabinet de curiosités, de ses traversées : il
   * tombe avec ceux de la campagne, par sa porte (`statsEnPlus`, `deCampagne`),
   * et l'album, les lieux et la page du profil le disent « Au Cabinet »
   * (`origineDe`).
   */
  auCabinet?: true
  /**
   * Ce qu'il compte se fait au puits du Sphinx : il tombe à la fin d'une partie du puits
   * (`accorderLesTropheesDuPuits`, `paliersDuPuitsAtteints`), jamais à la clôture d'une soirée ni avec les
   * paliers de la campagne, et l'album, les lieux et la page du profil le disent « Au puits » (`origineDe`).
   * Comme L'Explorateur il se tait là où le puits n'existe pas ou reste scellé (`montreParLeServeur` ne suffit
   * pas : le serveur le cite aussi à qui y a déjà fait quelque chose, `puitsOuvert`, `puitsDuProfil`).
   */
  auPuits?: true
  /**
   * Il ne se montre que là où le serveur le cite (`PublicProfileDetail.hautsFaits`)
   * : L'Explorateur, là où le Cabinet de curiosités reste fermé — ses
   * traversées ne s'y jouent pas, et le même code sert les serveurs où il
   * s'ouvre. Le serveur le tait et ne le décerne pas —
   * sauf à qui en a déjà un palier, qu'il cite partout : un palier rangé ne se
   * cache pas ; l'album ne bâtit pas sa case sans lui.
   */
  montreParLeServeur?: true
}

export type HautFait = HautFaitDeSoiree | HautFaitDeCarriere

export const NOM_PALIER = ['Bronze', 'Argent', 'Or'] as const
/**
 * L'expérience de chaque palier de carrière, une seule fois. Elle était de
 * 10, 25 et 50 ; le propriétaire l'a voulue bien plus généreuse le 6 octobre
 * 2026, avec celle du quiz du jour et de la campagne. La ligne des paliers se
 * réécrit au démarrage qui l'apporte (`core/baremeDuSolo.ts`) : elle se lit
 * toute dans l'étagère, sans relire une soirée.
 */
export const XP_PALIER = [50, 100, 200] as const

/**
 * L'expérience d'un exploit du Cabinet, chaque fois qu'il tombe, selon sa rareté (`PART_DES_JOUEURS`, aux seuils de
 * `rareteMesuree`) : le choix du propriétaire du 4 novembre 2026 — « gagner de l'expérience + niveau de rareté », les
 * trophées du Cabinet « peu nombreux en expérience ». Un exploit qui se regagne et ne demande rien de rare ne paie
 * pas plus qu'une piste ; un légendaire paie le double d'une étape d'or. `hautsfaits.test.ts` vérifie que chacun
 * suit sa rareté : une part relevée change l'expérience à la ligne suivante qu'elle range, le passé compris (la ligne
 * des paliers se refait de l'étagère, `xpHorsDesSoirees`).
 */
export const XP_DES_EXPLOITS_DU_CABINET: Readonly<Record<Rarete, number>> = { commune: 50, peucommune: 75, rare: 100, epique: 200, legendaire: 400 }

/** La clé sous laquelle un palier de carrière se range : `hf:bavard:2` pour l'argent. */
export const clePalier = (key: string, palier: number) => `${key}:${palier}`

export const HAUTS_FAITS_DE_SOIREE: HautFaitDeSoiree[] = [
  // ── Les éclats ──
  {
    key: 'hf:grand-chelem',
    famille: 'soiree',
    emoji: '🎯',
    title: 'Grand Chelem',
    rule: 'Toutes les questions à choix d’un quiz justes, huit au moins',
    ton: 'eclat',
    xp: 40,
  },
  {
    key: 'hf:foudre',
    famille: 'soiree',
    emoji: '⚡',
    title: 'La Foudre',
    rule: 'Le plus rapide à trouver sur trois questions d’un même quiz',
    ton: 'eclat',
    xp: 25,
  },
  {
    key: 'hf:phenix',
    famille: 'soiree',
    emoji: '🔥',
    title: 'Le Phénix',
    rule: 'Gagner un quiz après avoir fini dans la moitié basse du précédent',
    ton: 'eclat',
    xp: 40,
  },
  {
    key: 'hf:seul-contre-tous',
    famille: 'soiree',
    emoji: '🦄',
    title: 'Seul contre tous',
    rule: 'Seul de la salle à trouver une question, six réponses au moins',
    ton: 'eclat',
    xp: 25,
  },
  {
    key: 'hf:oracle',
    famille: 'soiree',
    emoji: '🔮',
    title: 'L’Oracle',
    rule: 'Deux estimations au chiffre près dans la même soirée',
    ton: 'eclat',
    xp: 50,
  },
  {
    key: 'hf:double',
    famille: 'soiree',
    emoji: '🥇',
    title: 'Le Doublé',
    rule: 'Deux quiz gagnés dans la même soirée',
    ton: 'eclat',
    xp: 25,
  },
  {
    key: 'hf:triple',
    famille: 'soiree',
    emoji: '🐉',
    title: 'Le Triplé',
    rule: 'Trois quiz gagnés dans la même soirée',
    ton: 'eclat',
    xp: 60,
  },
  {
    key: 'hf:roi',
    famille: 'soiree',
    emoji: '👑',
    title: 'Le Roi de la soirée',
    rule: 'Premier de la soirée, devant sept joueurs au moins',
    ton: 'eclat',
    xp: 40,
  },
  {
    key: 'hf:increvable',
    famille: 'soiree',
    emoji: '🛡️',
    title: 'L’Increvable',
    rule: 'Dix bonnes réponses d’affilée',
    ton: 'eclat',
    xp: 30,
  },
  {
    key: 'hf:buzzer-or',
    famille: 'soiree',
    emoji: '⏰',
    title: 'Le Buzzer d’Or',
    rule: 'Trois bonnes réponses dans la dernière seconde',
    ton: 'eclat',
    xp: 20,
  },
  {
    key: 'hf:flair',
    famille: 'soiree',
    emoji: '🧭',
    title: 'Le Flair',
    rule: 'Trois fois juste quand la majorité de la salle se trompait',
    ton: 'eclat',
    xp: 25,
  },
  // ── Les ombres ──
  {
    key: 'hf:lanterne-rouge',
    famille: 'soiree',
    emoji: '🏮',
    title: 'La Lanterne Rouge',
    rule: 'Dernier d’un quiz, en ayant répondu à tout',
    ton: 'ombre',
    xp: 5,
  },
  {
    key: 'hf:ascenseur',
    famille: 'soiree',
    emoji: '🎢',
    title: 'L’Ascenseur Émotionnel',
    rule: 'Premier après un quiz, dans la moitié basse à la fin de la soirée',
    ton: 'ombre',
    xp: 5,
  },
  {
    key: 'hf:kamikaze',
    famille: 'soiree',
    emoji: '💥',
    title: 'Le Kamikaze',
    rule: 'Cinq mauvaises réponses données en moins de deux secondes',
    ton: 'ombre',
    xp: 5,
  },
  {
    key: 'hf:girouette',
    famille: 'soiree',
    emoji: '🌀',
    title: 'La Girouette',
    rule: 'Trois revirements sur une même question… pour finir faux',
    ton: 'ombre',
    xp: 5,
  },
  {
    key: 'hf:cosmique',
    famille: 'soiree',
    emoji: '🌌',
    title: 'L’Estimation Cosmique',
    rule: 'Se tromper d’un facteur dix sur une estimation',
    ton: 'ombre',
    xp: 5,
  },
  {
    key: 'hf:presque',
    famille: 'soiree',
    emoji: '🥈',
    title: 'Le Presque',
    rule: 'Deuxième d’un quiz, à moins de vingt points du premier',
    ton: 'ombre',
    xp: 10,
  },
  {
    key: 'hf:somnambule',
    famille: 'soiree',
    emoji: '😴',
    title: 'Le Somnambule',
    rule: 'Cinq questions d’affilée laissées passer',
    ton: 'ombre',
    xp: 5,
  },
  {
    key: 'hf:zero-pointe',
    famille: 'soiree',
    emoji: '🥚',
    title: 'Le Zéro Pointé',
    rule: 'Zéro point sur un quiz de cinq questions, en ayant répondu à tout',
    ton: 'ombre',
    xp: 5,
  },
  {
    key: 'hf:contre-courant',
    famille: 'soiree',
    emoji: '🐟',
    title: 'Le Contre-Courant',
    rule: 'Seul de la salle sur sa réponse… et faux, trois fois',
    ton: 'ombre',
    xp: 5,
  },
]

/**
 * La salle du quiz du jour où se juge ce qui se mesure aux autres — être
 * seul à trouver, dernier, dans le premier quart : huit joueurs ce jour-là.
 * À trois, « seul à trouver » ne disait rien, et la lanterne allait à qui
 * jouait contre deux champions.
 */
export const SALLE_DU_JOUR = 8

/**
 * Les hauts faits du quiz du jour : ils se regagnent, un jour au plus chacun
 * — l'étagère compte les jours —, et se rangent sous le jour qui les a fait
 * tomber (`#jour:2026-10-05`) : aucune soirée ne les porte. Ceux qui se
 * mesurent aux autres tombent à la nuit qui clôt le jour, quand tout le monde
 * a joué ; les autres à la fin de la partie.
 *
 * Ils rapportent de l'expérience depuis le 6 octobre 2026 — rien jusque-là :
 * le quiz du jour avait la sienne, bornée à 75 par partie —, dans la ligne
 * des paliers (`LIGNE_PALIERS`), chaque fois qu'ils tombent. Ils ouvrent un
 * titre, comme tout haut fait, et des légendaires — souvent la seconde voie
 * d'un légendaire de soirée qui raconte la même histoire
 * (`shared/legendaires.ts`).
 */
export const HAUTS_FAITS_DU_JOUR: HautFaitDeSoiree[] = [
  // ── Les éclats ──
  {
    key: 'hf:laurier',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🌿',
    title: 'Le Laurier',
    rule: 'Gagner le quiz du jour',
    ton: 'eclat',
    xp: 50,
  },
  {
    key: 'hf:triomphe',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🏛️',
    title: 'Le Triomphe',
    rule: 'Gagner le quiz du jour trois jours d’affilée',
    ton: 'eclat',
    xp: 150,
  },
  {
    key: 'hf:phenix-du-jour',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🌅',
    title: 'Le Phénix du jour',
    rule: 'Gagner le quiz du jour au lendemain d’un jour fini dans la moitié basse',
    ton: 'eclat',
    xp: 100,
  },
  {
    key: 'hf:seul-au-monde',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🏝️',
    title: 'Seul au monde',
    rule: 'Seul de tous les joueurs du jour à trouver une question',
    ton: 'eclat',
    xp: 75,
  },
  {
    key: 'hf:eclair-du-jour',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🌩️',
    title: 'L’Éclair du jour',
    rule: 'La bonne réponse la plus rapide du jour, sur trois questions de sa partie',
    ton: 'eclat',
    xp: 50,
  },
  {
    key: 'hf:leve-tot',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🐓',
    title: 'Le Lève-tôt',
    rule: 'Finir sa partie du jour avant huit heures',
    ton: 'eclat',
    xp: 25,
  },
  {
    key: 'hf:mois-complet',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🗓️',
    title: 'Le Mois complet',
    rule: 'Jouer chaque quiz du jour d’un mois, sans en manquer un',
    ton: 'eclat',
    xp: 250,
  },
  // ── Les ombres ──
  {
    key: 'hf:lanterne-du-jour',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🕯️',
    title: 'La Lanterne du jour',
    rule: 'Dernier du quiz du jour, en ayant répondu à tout',
    ton: 'ombre',
    xp: 15,
  },
  {
    key: 'hf:dernier-metro',
    famille: 'soiree',
    origine: 'jour',
    emoji: '🚇',
    title: 'Le Dernier Métro',
    rule: 'Commencer sa partie du jour dans la dernière demi-heure avant minuit',
    ton: 'ombre',
    xp: 10,
  },
  {
    key: 'hf:courant-d-air',
    famille: 'soiree',
    origine: 'jour',
    emoji: '💨',
    title: 'Le Courant d’air',
    rule: 'Commencer sa partie du jour, et la laisser avant sa dernière question',
    ton: 'ombre',
    xp: 5,
  },
]

/**
 * Les hauts faits de la campagne, la série à trois vies : ils se regagnent,
 * une série au plus chacun, et se rangent sous la série qui les a fait
 * tomber (`#campagne:<série>`). Ils rapportent de l'expérience depuis le
 * 6 octobre 2026, comme ceux du quiz du jour ; le Tour du monde, une fois.
 */
export const HAUTS_FAITS_DE_CAMPAGNE: HautFaitDeSoiree[] = [
  {
    key: 'hf:funambule',
    famille: 'soiree',
    origine: 'campagne',
    emoji: '🎪',
    title: 'Le Funambule',
    rule: 'Neuf bonnes réponses d’affilée sur sa dernière vie, dans une série',
    ton: 'eclat',
    xp: 100,
  },
  {
    key: 'hf:intact',
    famille: 'soiree',
    origine: 'campagne',
    emoji: '💠',
    title: 'Sans une égratignure',
    rule: 'Atteindre les questions expertes d’une série sans perdre une vie',
    ton: 'eclat',
    xp: 100,
  },
  {
    key: 'hf:grande-serie',
    famille: 'soiree',
    origine: 'campagne',
    emoji: '🏔️',
    title: 'La Grande Série',
    rule: 'Trente bonnes réponses dans une série de toutes les catégories',
    ton: 'eclat',
    xp: 150,
  },
  {
    key: 'hf:tour-du-monde',
    famille: 'soiree',
    origine: 'campagne',
    emoji: '🌍',
    title: 'Le Tour du monde',
    rule: 'Dix bonnes réponses dans une série de chacune des douze catégories',
    ton: 'eclat',
    xp: 250,
    paieUneFois: true,
  },
  {
    // Rangé sous sa semaine (`#defi:<lundi>`), à la clôture du défi : le
    // laurier d'argent dit « cette semaine », le haut fait garde le compte.
    key: 'hf:defi',
    famille: 'soiree',
    origine: 'campagne',
    emoji: '⚔️',
    title: 'Le Vainqueur du défi',
    rule: 'Finir en tête du défi de la semaine, à deux joueurs au moins',
    ton: 'eclat',
    xp: 150,
  },
]

/**
 * Les hauts faits des sentiers du savoir (le 15 octobre 2026 : un portrait
 * tous les deux paliers ne suffisait pas à y revenir) : ils se regagnent, une
 * épreuve au plus chacun, rangés sous elle (`#campagne:<épreuve>`) et payés
 * comme ceux de la campagne. Une épreuve en jeu seulement : un rejeu se
 * rejoue à volonté, sans rien risquer (`hautsFaitsDeLEpreuve`).
 */
export const HAUTS_FAITS_DES_SENTIERS: HautFaitDeSoiree[] = [
  {
    // Dès le palier où le vrai ou faux s'arrête (`SANS_VRAI_FAUX_DES`, que ce
    // fichier ne peut pas lire) : avant, un vrai ou faux se trouve une fois
    // sur deux au hasard. L'espace insécable garde le numéro à son palier.
    key: 'hf:impeccable',
    famille: 'soiree',
    origine: 'sentiers',
    emoji: '💎',
    title: 'L’Impeccable',
    rule: 'Seize bonnes réponses sur seize dans une épreuve en jeu, dès le palier 5',
    ton: 'eclat',
    xp: 150,
  },
  {
    // La couleur que la page des sentiers lui disait au départ, gardée avec
    // l'épreuve (`campagne_series.chance`) : moins d'une chance sur cinq.
    key: 'hf:contre-toute-attente',
    famille: 'soiree',
    origine: 'sentiers',
    emoji: '⛷️',
    title: 'Contre toute attente',
    rule: 'Valider du premier coup un palier que ta chance annonçait en piste noire',
    ton: 'eclat',
    xp: 100,
  },
]

/**
 * Les exploits du Cabinet de curiosités (le 4 novembre 2026 : « d'autres c'est des “exploits” donc challengeants », le
 * propriétaire) : ils se regagnent, une traversée au plus chacun — « à chaque fois, pour que ce soit homogène avec ce
 * qui se fait sur les autres trophées » —, rangés sous elle (`#campagne:<traversée>`, comme ses paliers) au coup qui
 * abat son dernier gardien, et payés dans la ligne des paliers chaque fois, selon leur rareté
 * (`XP_DES_EXPLOITS_DU_CABINET`). Ce qui les juge vit dans `shared/cabinet/exploits.ts`, leurs seuils au barème du
 * Cabinet (`JEUX_DU_TOUCHE_A_TOUT`, `OR_DE_CRESUS`) — leurs règles les écrivent en toutes lettres,
 * `cabinet-trophees.test.ts` les compare. Aucun ne nomme une carte, les défis de tes cartes le font déjà — mais
 * L'Implacable ne tombe qu'avec Quitte ou double ++ (son entrée, plus bas). Deux
 * idées du même jour sont devenues des pistes, trop faciles à regagner : l'épreuve parfaite — une par traversée au
 * joueur moyen du calibrage — et trois traversées gagnées d'affilée, que le fort enchaîne (Le Perfectionniste,
 * L'Invaincu).
 */
export const HAUTS_FAITS_DU_CABINET: HautFaitDeSoiree[] = [
  {
    // Au calibrage : une traversée sur cinq cents au joueur moyen, une sur neuf au fort ; la Parade compte — une manche parée ne coûte rien.
    key: 'hf:intouchable',
    famille: 'soiree',
    origine: 'cabinet',
    emoji: '❤️',
    title: 'L’Intouchable',
    rule: 'Gagner une traversée du Cabinet sans perdre un seul cœur',
    ton: 'eclat',
    xp: 400,
  },
  {
    // Lu au coup final, avant que le gardien vaincu ne rende tous les cœurs : près d'une traversée gagnée sur quatre au joueur moyen.
    key: 'hf:sur-le-fil',
    famille: 'soiree',
    origine: 'cabinet',
    emoji: '❣️',
    title: 'Sur le fil',
    rule: 'Abattre le dernier gardien d’une traversée avec un seul cœur',
    ton: 'eclat',
    xp: 200,
  },
  {
    // Une traversée sur cinquante au fort du calibrage. Il ne tombe qu'avec Quitte ou double ++ en main, que le marchand
    // seul vend : le gardien de l'acte III a 20 points de vie, un assaut sans mise en retire 9 au plus, deux mises
    // triplées 21. Le Coup de grâce aide (16 points de vie au plus bas), il ne suffit jamais — gardé tel quel, le choix du
    // propriétaire le 24 novembre 2026 : un exploit légendaire peut demander cette carte.
    key: 'hf:implacable',
    famille: 'soiree',
    origine: 'cabinet',
    emoji: '🗡️',
    title: 'L’Implacable',
    rule: 'Vaincre les trois gardiens d’une traversée, chacun dès son premier assaut',
    ton: 'eclat',
    xp: 400,
  },
  {
    // `JEUX_DU_TOUCHE_A_TOUT` : les dix. À sept, toute traversée gagnée le tenait ; à dix, une gagnée sur quatorze au joueur
    // moyen, qui va au hasard — la carte se choisit, et la Frise, qu'aucun gardien ne joue, se cherche.
    key: 'hf:touche-a-tout',
    famille: 'soiree',
    origine: 'cabinet',
    emoji: '🎭',
    title: 'Touche-à-tout',
    rule: 'Gagner une traversée en menant au bout une épreuve de chacun des dix jeux',
    ton: 'eclat',
    xp: 200,
  },
  {
    // `OR_DE_CRESUS` : ce que la traversée rapporte, jamais ce qu'il garde — Le Trésorier, au dos de la Cagnotte, compte l'or en poche.
    key: 'hf:cresus',
    famille: 'soiree',
    origine: 'cabinet',
    emoji: '💰',
    title: 'Crésus',
    rule: 'Gagner une traversée qui t’a rapporté mille pièces d’or',
    ton: 'eclat',
    xp: 200,
  },
]

/**
 * Les dix pistes des jeux du Cabinet (le 4 novembre 2026 : « le nombre de fois qu'un jeu est joué », le propriétaire) :
 * ses épreuves menées au bout dans chacun, assauts compris (`StatsDeCampagne['epreuves:pari']`). Leurs emojis sont
 * ceux de la carte de la traversée (`EMOJI_DES_JEUX`, que ce fichier ne lit pas : la soirée le télécharge —
 * `cabinet-trophees.test.ts` les compare). La Frise, qu'aucun gardien ne joue, vient deux fois moins souvent : ses
 * paliers sont à sa mesure, pour qu'elle tombe à la même traversée que les autres au joueur moyen du calibrage.
 */
const PISTES_DES_JEUX: readonly { jeu: CleDeJeu; emoji: string; title: string; au: string; paliers: readonly [number, number, number] }[] = [
  { jeu: 'pari', emoji: '🎲', title: 'Le Parieur', au: 'au Pari', paliers: [5, 25, 75] },
  { jeu: 'eclair', emoji: '⚡', title: 'Le Fulgurant', au: 'à l’Éclair', paliers: [5, 25, 75] },
  { jeu: 'mot', emoji: '🔤', title: 'Le Cruciverbiste', au: 'au Mot mystère', paliers: [5, 25, 75] },
  { jeu: 'filet', emoji: '🎯', title: 'Le Pêcheur', au: 'au Filet', paliers: [5, 25, 75] },
  { jeu: 'detail', emoji: '🖼️', title: 'L’Œil de lynx', au: 'au Détail', paliers: [5, 25, 75] },
  { jeu: 'frise', emoji: '⏳', title: 'Le Chronologiste', au: 'à la Frise', paliers: [3, 12, 35] },
  { jeu: 'epingle', emoji: '📍', title: 'Le Navigateur', au: 'à l’Épingle', paliers: [5, 25, 75] },
  { jeu: 'indices', emoji: '🕵️', title: 'Le Détective', au: 'aux Indices', paliers: [5, 25, 75] },
  { jeu: 'replique', emoji: '🎬', title: 'Le Cinéphile', au: 'à la Réplique', paliers: [5, 25, 75] },
  { jeu: 'quiz', emoji: '❓', title: 'Le Candidat', au: 'au Quiz', paliers: [5, 25, 75] },
]

/** La clé de la piste d'un jeu du Cabinet : `hf:jeu-pari`. */
export const cleDeLaPisteDuJeu = (jeu: CleDeJeu): string => `hf:jeu-${jeu}`

/** Les dix pistes des jeux, par leur clé : l'album les range dans leur section (« Les dix jeux »). */
export const CLES_DES_PISTES_DES_JEUX: ReadonlySet<string> = new Set(PISTES_DES_JEUX.map(p => cleDeLaPisteDuJeu(p.jeu)))

export const HAUTS_FAITS_DE_CARRIERE: HautFaitDeCarriere[] = [
  {
    key: 'hf:habitue',
    famille: 'carriere',
    emoji: '🎟️',
    title: 'L’Habitué',
    mesure: 'soirées jouées',
    mesureUne: 'soirée jouée',
    paliers: [3, 10, 25],
    valeur: c => c.soirees,
  },
  {
    key: 'hf:bavard',
    famille: 'carriere',
    emoji: '💬',
    title: 'Le Bavard',
    mesure: 'réponses envoyées',
    mesureUne: 'réponse envoyée',
    paliers: [100, 500, 2000],
    valeur: c => c.reponses,
  },
  {
    key: 'hf:encyclopedie',
    famille: 'carriere',
    emoji: '📚',
    title: 'L’Encyclopédie',
    mesure: 'bonnes réponses',
    mesureUne: 'bonne réponse',
    paliers: [50, 300, 1000],
    valeur: c => c.justes,
  },
  {
    key: 'hf:reflexe',
    famille: 'carriere',
    emoji: '🏎️',
    title: 'Le Réflexe',
    mesure: 'bonnes réponses parmi les plus rapides',
    mesureUne: 'bonne réponse parmi les plus rapides',
    paliers: [20, 100, 400],
    valeur: c => c.reflexes,
  },
  {
    key: 'hf:devin',
    famille: 'carriere',
    emoji: '🔮',
    title: 'Le Devin',
    mesure: 'estimations au chiffre près',
    mesureUne: 'estimation au chiffre près',
    paliers: [3, 10, 25],
    valeur: c => c.estimationsExactes,
  },
  {
    key: 'hf:globe-trotteur',
    famille: 'carriere',
    emoji: '🧳',
    title: 'Le Globe-trotteur',
    mesure: 'hôtes différents',
    mesureUne: 'hôte différent',
    paliers: [2, 4, 8],
    valeur: c => c.hotes,
  },
  {
    key: 'hf:podium',
    famille: 'carriere',
    emoji: '🥉',
    title: 'L’Habitué du Podium',
    mesure: 'podiums de quiz',
    mesureUne: 'podium de quiz',
    paliers: [3, 15, 50],
    valeur: c => c.podiumsQuiz,
  },
  {
    key: 'hf:collection',
    famille: 'carriere',
    emoji: '🎨',
    title: 'Le Collectionneur',
    mesure: 'avatars différents joués',
    mesureUne: 'avatar différent joué',
    paliers: [5, 12, 24],
    valeur: c => c.avatars,
  },
  {
    key: 'hf:eclats',
    famille: 'carriere',
    emoji: '✨',
    title: 'La Pluie d’Éclats',
    // Depuis le 3 novembre 2026, une matière taillée compte comme un avatar
    // qui éclate (le choix du propriétaire) : « avatars éclatés » mentait à
    // qui en avait taillé.
    mesure: 'Éclats sur tes avatars',
    mesureUne: 'Éclat sur tes avatars',
    paliers: [1, 3, 6],
    valeur: c => c.eclats,
  },
  {
    key: 'hf:legende',
    famille: 'carriere',
    emoji: '🎖️',
    title: 'La Légende',
    mesure: 'niveau',
    mesureUne: 'niveau',
    paliers: [10, 20, 30],
    valeur: c => c.niveau,
  },
  // Le quiz du jour a les siens : l'assiduité d'abord — le podium ira
  // toujours aux deux ou trois mêmes —, puis la victoire et le sans-faute.
  {
    key: 'hf:assidu',
    famille: 'carriere',
    emoji: '📆',
    title: 'L’Assidu',
    mesure: 'jours de quiz du jour',
    mesureUne: 'jour de quiz du jour',
    paliers: [7, 30, 100],
    valeur: c => c.jour.joues,
    duJour: 'joues',
  },
  {
    key: 'hf:champion-du-jour',
    famille: 'carriere',
    emoji: '🌞',
    title: 'Le Champion du jour',
    mesure: 'victoires au quiz du jour',
    mesureUne: 'victoire au quiz du jour',
    paliers: [1, 5, 20],
    valeur: c => c.jour.victoires,
    duJour: 'victoires',
  },
  {
    key: 'hf:sans-faute',
    famille: 'carriere',
    emoji: '💯',
    title: 'Le Sans-Faute',
    mesure: 'quiz du jour sans une faute',
    mesureUne: 'quiz du jour sans une faute',
    paliers: [1, 3, 10],
    valeur: c => c.jour.sansFautes,
    duJour: 'sansFautes',
  },
  // Pour qui joue bien sans gagner : le podium du jour ira toujours aux
  // deux ou trois mêmes, le premier quart s'atteint à vingt.
  {
    key: 'hf:elite',
    famille: 'carriere',
    emoji: '🏹',
    title: 'L’Élite',
    mesure: 'jours dans le premier quart du quiz du jour',
    mesureUne: 'jour dans le premier quart du quiz du jour',
    paliers: [10, 50, 150],
    valeur: c => c.jour.elite,
    duJour: 'elite',
  },
  // La série, qui ne faisait que s'afficher : la plus longue, soirées
  // comprises — la fête ne casse jamais une série —, sabliers compris.
  {
    key: 'hf:infatigable',
    famille: 'carriere',
    emoji: '🏃',
    title: 'L’Infatigable',
    mesure: 'jours d’affilée',
    mesureUne: 'jour d’affilée',
    paliers: [7, 30, 100],
    valeur: c => c.jour.serieRecord,
    duJour: 'serieRecord',
  },
  // Ce qu'on donne au quiz du jour, pas ce qu'on y gagne : ses questions du
  // public jouées (`shared/propositions.ts`, le 2 novembre 2026). Jouées, pas
  // acceptées : la file du public n'en pose qu'une par jour, et c'est la
  // question jouée qui a servi.
  {
    key: 'hf:plume',
    famille: 'carriere',
    emoji: '🖋️',
    title: 'La Plume',
    mesure: 'questions du public jouées au quiz du jour',
    mesureUne: 'question du public jouée au quiz du jour',
    paliers: [1, 5, 20],
    valeur: c => c.jour.questions,
    duJour: 'questions',
  },
  // La campagne, la série à trois vies : son record, ses expertes, ses
  // bonnes réponses — épreuves des sentiers comprises pour les deux derniers.
  {
    key: 'hf:alpiniste',
    famille: 'carriere',
    emoji: '🧗',
    title: 'L’Alpiniste',
    mesure: 'bonnes réponses dans une série de campagne',
    mesureUne: 'bonne réponse dans une série de campagne',
    paliers: [10, 15, 20],
    valeur: c => c.campagne.record,
    deCampagne: 'record',
  },
  {
    key: 'hf:erudit',
    famille: 'carriere',
    emoji: '🎓',
    title: 'L’Érudit',
    mesure: 'questions expertes trouvées en campagne',
    mesureUne: 'question experte trouvée en campagne',
    paliers: [25, 100, 300],
    valeur: c => c.campagne.expertes,
    deCampagne: 'expertes',
  },
  {
    key: 'hf:marathonien',
    famille: 'carriere',
    emoji: '👟',
    title: 'Le Marathonien',
    mesure: 'bonnes réponses en campagne',
    mesureUne: 'bonne réponse en campagne',
    paliers: [250, 1000, 2000],
    valeur: c => c.campagne.justes,
    deCampagne: 'justes',
  },
  // Les parcours de thème (le 28 novembre 2026 ; le propriétaire : « je veux
  // bien les trophées avec ce chantier ») : un parcours accompli ne laissait
  // qu'une couronne sur sa ligne, et rien ne donnait envie d'aller au bout du
  // sixième. Trois pistes, comptées de ses étapes validées (`statsDesParcours`)
  // et décernées avec celles de la campagne, à la fin d'une étape : ceux qu'il
  // a accomplis ; leurs étoiles, aux seuils de La Constellation ; et les
  // familles où il en a accompli un — deux d'abord : à une, elle doublait le
  // bronze de L'Incollable, et les cinq à l'or. Ni titre par parcours, ni
  // confettis pour leurs étoiles : proposés le même jour, pas retenus.
  {
    key: 'hf:incollable',
    famille: 'carriere',
    emoji: '🧠',
    title: 'L’Incollable',
    mesure: 'parcours de thème accomplis',
    mesureUne: 'parcours de thème accompli',
    paliers: [1, 5, 15],
    valeur: c => c.campagne.parcoursAccomplis,
    deCampagne: 'parcoursAccomplis',
  },
  {
    key: 'hf:firmament',
    famille: 'carriere',
    emoji: '🌠',
    title: 'Le Firmament',
    mesure: 'étoiles sur les parcours de thème',
    mesureUne: 'étoile sur les parcours de thème',
    paliers: [25, 100, 250],
    valeur: c => c.campagne.etoilesDesParcours,
    deCampagne: 'etoilesDesParcours',
  },
  {
    key: 'hf:eclectique',
    famille: 'carriere',
    emoji: '🧩',
    title: 'L’Éclectique',
    mesure: 'familles de sujets où tu as accompli un parcours',
    mesureUne: 'famille de sujets où tu as accompli un parcours',
    paliers: [2, 3, 5],
    valeur: c => c.campagne.famillesDeParcours,
    deCampagne: 'famillesDeParcours',
  },
  // Le Globe-trotter (`hf:globe-trotter`, du 18 octobre au 16 novembre 2026)
  // comptait ici les tampons du passeport de l'Expédition, dix, quarante,
  // quatre-vingt-douze. Il est parti avec elle : plus rien ne pouvait le
  // donner, et aucun profil de la production n'en tenait un palier (compté le
  // jour de son retrait). Une ligne `hf:globe-trotter:<n>` restée dans une
  // autre base se tait partout, sans la quitter (`PREFIXES_DES_TROPHEES_PARTIS`,
  // `shared/legendaires.ts` ; `apres-l-expedition.test.ts`).
  // Les traversées gagnées au Cabinet de curiosités (le 1er novembre 2026), une,
  // cinq, quinze (`StatsDeCampagne.traversees`) : « quelque chose que la
  // traversée fait vraiment » (la page Cabinet de l'album, validée le même
  // soir). Il a compté le niveau d'explorateur de l'Expédition — 4, 7, 10 —,
  // puis du 26 octobre au 1er novembre les salles complètes du musée, une,
  // trois, six sur neuf : la traversée l'a remplacé, et ses épreuves ne
  // donnent aucune œuvre — il ne montait plus pour personne. Sa clé reste, et
  // ses paliers rangés avec elle (invariant 22 — un palier validé ne se perd
  // jamais). Changer sa mesure ne durcit ni un légendaire ni la courbe, et ne
  // paie rien de soirée : `VERSION_BAREME` ne bouge pas. Réservé aux serveurs
  // où le Cabinet s'ouvre (`montreParLeServeur`) : ailleurs, il ne se compte
  // ni ne se gagne, et ne se montre qu'à qui en a déjà un palier.
  {
    key: 'hf:explorateur',
    famille: 'carriere',
    emoji: '🎒',
    title: 'L’Explorateur',
    mesure: 'traversées gagnées au Cabinet',
    mesureUne: 'traversée gagnée au Cabinet',
    paliers: [1, 5, 15],
    valeur: c => c.campagne.traversees,
    deCampagne: 'traversees',
    auCabinet: true,
    montreParLeServeur: true,
  },
  // Les pistes de fond du Cabinet (le 4 novembre 2026 : « des tâches de fond, c'est à force de jouer », le
  // propriétaire), comptées de ses traversées finies par sa porte (`statsEnPlus`) et décernées avec celles de la
  // campagne ; leurs paliers, au joueur moyen du calibrage (`calibrage-cabinet.ts --sections traversee`, sa carrière) :
  // le bronze en une dizaine de traversées, l'argent en une trentaine, l'or vers la quatre-vingtième. Réservées comme
  // L'Explorateur aux serveurs où le Cabinet s'ouvre (`montreParLeServeur`).
  ...PISTES_DES_JEUX.map(
    (p): HautFaitDeCarriere => ({
      key: cleDeLaPisteDuJeu(p.jeu),
      famille: 'carriere',
      emoji: p.emoji,
      title: p.title,
      mesure: `épreuves menées au bout ${p.au}`,
      mesureUne: `épreuve menée au bout ${p.au}`,
      paliers: p.paliers,
      valeur: c => c.campagne[`epreuves:${p.jeu}`],
      deCampagne: `epreuves:${p.jeu}`,
      auCabinet: true,
      montreParLeServeur: true,
    }),
  ),
  {
    key: 'hf:pensionnaire',
    famille: 'carriere',
    emoji: '🗝️',
    title: 'Le Pensionnaire',
    mesure: 'épreuves menées au bout au Cabinet',
    mesureUne: 'épreuve menée au bout au Cabinet',
    paliers: [100, 400, 1000],
    valeur: c => c.campagne.epreuvesAuCabinet,
    deCampagne: 'epreuvesAuCabinet',
    auCabinet: true,
    montreParLeServeur: true,
  },
  {
    key: 'hf:chasseur',
    famille: 'carriere',
    emoji: '🐾',
    title: 'Le Chasseur de gardiens',
    mesure: 'gardiens vaincus au Cabinet',
    mesureUne: 'gardien vaincu au Cabinet',
    paliers: [10, 50, 150],
    valeur: c => c.campagne.gardiensVaincus,
    deCampagne: 'gardiensVaincus',
    auCabinet: true,
    montreParLeServeur: true,
  },
  {
    // L'or : les vingt gardiens de l'année, la Citrouille à part — elle ne garde l'acte I qu'à Halloween, et compte en plus.
    key: 'hf:bestiaire',
    famille: 'carriere',
    emoji: '📖',
    title: 'Le Bestiaire',
    mesure: 'gardiens différents vaincus au Cabinet',
    mesureUne: 'gardien différent vaincu au Cabinet',
    paliers: [7, 14, 20],
    valeur: c => c.campagne.gardiensDifferents,
    deCampagne: 'gardiensDifferents',
    auCabinet: true,
    montreParLeServeur: true,
  },
  {
    key: 'hf:coffre-fort',
    famille: 'carriere',
    emoji: '🔐',
    title: 'Le Coffre-fort',
    mesure: 'pièces d’or rapportées de tes traversées',
    mesureUne: 'pièce d’or rapportée de tes traversées',
    paliers: [2500, 10000, 30000],
    valeur: c => c.campagne.orDuCabinet,
    deCampagne: 'orDuCabinet',
    auCabinet: true,
    montreParLeServeur: true,
  },
  {
    // Une épreuve par traversée au joueur moyen : trop facile pour un exploit qui se regagne, une piste.
    key: 'hf:perfectionniste',
    famille: 'carriere',
    emoji: '⭐',
    title: 'Le Perfectionniste',
    mesure: 'épreuves parfaites au Cabinet (★★★ à chaque manche)',
    mesureUne: 'épreuve parfaite au Cabinet (★★★ à chaque manche)',
    paliers: [10, 40, 100],
    valeur: c => c.campagne.epreuvesParfaites,
    deCampagne: 'epreuvesParfaites',
    auCabinet: true,
    montreParLeServeur: true,
  },
  {
    // Un record, comme L'Infatigable : trois d'affilée, le fort les enchaînait — un exploit qu'il aurait regagné sans fin.
    key: 'hf:invaincu',
    famille: 'carriere',
    emoji: '🔗',
    title: 'L’Invaincu',
    mesure: 'traversées gagnées d’affilée',
    mesureUne: 'traversée gagnée d’affilée',
    paliers: [2, 4, 7],
    valeur: c => c.campagne.traverseesDAffilee,
    deCampagne: 'traverseesDAffilee',
    auCabinet: true,
    montreParLeServeur: true,
  },
  // Les huit pistes du puits du Sphinx (le 29 novembre 2026), lues de `Carriere.puits` (`StatsDuPuits`, que le serveur
  // tient en mémoire) et décernées à la fin d'une partie du puits seulement (`paliersDuPuitsAtteints`) : jamais avec une
  // soirée (`paliersAtteints` les écarte), ni avec la campagne. Les paliers sont estimés : personne n'y a encore joué.
  // Relevés le 30 novembre 2026, avant que le puits n'existe en production : la corde la plus dure fait descendre de
  // trois paliers, et les énigmes s'inventent sans fin — les duels aussi, depuis la revue du 29 novembre. Au Spéléologue,
  // 10 · 30 · 60 tombaient en vingt cordes ; il se pose à l'entrée du Calcaire, de la Nappe et du Magma. Aux pistes de
  // genre, 3 · 10 · 25 (2 · 5 · 8 au Stratège, quand il n'existait que dix duels écrits) tombaient en une semaine.
  {
    key: 'hf:speleologue',
    famille: 'carriere',
    emoji: '🕳️',
    title: 'Le Spéléologue',
    mesure: 'paliers descendus au puits',
    mesureUne: 'palier descendu au puits',
    paliers: [25, 100, 350],
    valeur: c => c.puits.profondeur,
    auPuits: true,
  },
  {
    key: 'hf:orfevre',
    famille: 'carriere',
    emoji: '⭐',
    title: 'L’Orfèvre',
    mesure: 'énigmes écrites résolues de la plus belle façon',
    mesureUne: 'énigme écrite résolue de la plus belle façon',
    paliers: [10, 30, 60],
    valeur: c => c.puits.trois,
    auPuits: true,
  },
  {
    key: 'hf:passeur',
    famille: 'carriere',
    emoji: '🚣',
    title: 'Le Passeur',
    mesure: 'énigmes du Chemin résolues',
    mesureUne: 'énigme du Chemin résolue',
    paliers: [10, 40, 120],
    valeur: c => c.puits.chemin,
    auPuits: true,
  },
  {
    key: 'hf:geometre',
    famille: 'carriere',
    emoji: '📐',
    title: 'Le Géomètre',
    mesure: 'énigmes de la Pose résolues',
    mesureUne: 'énigme de la Pose résolue',
    paliers: [10, 40, 120],
    valeur: c => c.puits.pose,
    auPuits: true,
  },
  {
    key: 'hf:stratege',
    famille: 'carriere',
    emoji: '♟️',
    title: 'Le Stratège',
    mesure: 'duels gagnés contre le Sphinx',
    mesureUne: 'duel gagné contre le Sphinx',
    paliers: [5, 20, 60],
    valeur: c => c.puits.duel,
    auPuits: true,
  },
  {
    key: 'hf:limier',
    famille: 'carriere',
    emoji: '🔎',
    title: 'Le Limier',
    mesure: 'énigmes de la Sonde résolues',
    mesureUne: 'énigme de la Sonde résolue',
    paliers: [10, 40, 120],
    valeur: c => c.puits.sonde,
    auPuits: true,
  },
  {
    key: 'hf:logicien',
    famille: 'carriere',
    emoji: '🧩',
    title: 'Le Logicien',
    mesure: 'énigmes de la Preuve résolues',
    mesureUne: 'énigme de la Preuve résolue',
    paliers: [10, 40, 120],
    valeur: c => c.puits.preuve,
    auPuits: true,
  },
  {
    key: 'hf:dechiffreur',
    famille: 'carriere',
    emoji: '📜',
    title: 'Le Déchiffreur',
    mesure: 'énigmes de la Lettre résolues',
    mesureUne: 'énigme de la Lettre résolue',
    paliers: [10, 40, 120],
    valeur: c => c.puits.lettre,
    auPuits: true,
  },
  {
    // Le 30 novembre 2026 : les centaines de devinettes, le plus gros du contenu du puits, ne comptaient pour aucune
    // piste — elles paient léger et ne comptent pas pour Le Déchiffreur, qui veut des énigmes de lettres. Celles qu'il a
    // trouvées lui-même seulement : une réponse vue puis retapée ne prouve rien.
    key: 'hf:enigmiste',
    famille: 'carriere',
    emoji: '💭',
    title: 'L’Énigmiste',
    mesure: 'devinettes trouvées',
    mesureUne: 'devinette trouvée',
    paliers: [25, 100, 300],
    valeur: c => c.puits.devinettes,
    auPuits: true,
  },
  {
    // Le 1er décembre 2026, le choix du propriétaire : les pistes de socle comptent toute énigme résolue, et rien ne
    // donnait de raison de prendre la corde la plus dure. Celle-ci compte le plus haut niveau seulement, à trois étoiles
    // — sans pas soufflé ni solution vue —, de tous les genres à la fois, écrites et tirées, devinettes à part.
    key: 'hf:virtuose',
    famille: 'carriere',
    emoji: '🎻',
    title: 'Le Virtuose',
    mesure: 'énigmes du plus haut niveau à trois étoiles',
    mesureUne: 'énigme du plus haut niveau à trois étoiles',
    paliers: [5, 25, 75],
    valeur: c => c.puits.virtuose,
    auPuits: true,
  },
  // Les sentiers du savoir (le 15 octobre 2026) : ce qui s'y valide en
  // épreuve — un palier, ses étoiles, un sentier mené au bout de ses
  // chapitres (`statsDesSentiers`). Un palier repris des portraits d'avant
  // n'y compte qu'une fois rejoué et validé, comme son expérience.
  {
    key: 'hf:randonneur',
    famille: 'carriere',
    emoji: '🥾',
    title: 'Le Randonneur',
    mesure: 'paliers validés en épreuve',
    mesureUne: 'palier validé en épreuve',
    paliers: [12, 48, 120],
    valeur: c => c.campagne.paliersValides,
    deCampagne: 'paliersValides',
    surLesSentiers: true,
  },
  {
    key: 'hf:constellation',
    famille: 'carriere',
    emoji: '🌟',
    title: 'La Constellation',
    mesure: 'étoiles sur les sentiers',
    mesureUne: 'étoile sur les sentiers',
    paliers: [25, 100, 250],
    valeur: c => c.campagne.etoiles,
    deCampagne: 'etoiles',
    surLesSentiers: true,
  },
  {
    // « palier 8 » : `PALIER_DU_CARTOGRAPHE`, que ce fichier ne peut pas lire
    // — `shared/sentiers.ts` le lit, lui (`nomDuTitre`). L'espace insécable :
    // à la fin d'une épreuve, « 8 » passait seul à la ligne.
    key: 'hf:cartographe',
    famille: 'carriere',
    emoji: '🗺️',
    title: 'Le Cartographe',
    mesure: 'sentiers validés jusqu’au palier 8',
    mesureUne: 'sentier validé jusqu’au palier 8',
    paliers: [3, 6, 12],
    valeur: c => c.campagne.sentiersMenes,
    deCampagne: 'sentiersMenes',
    surLesSentiers: true,
  },
]

/**
 * Les exploits du puits du Sphinx : deux le 29 novembre 2026, cinq de plus le 30 — dont deux coups du sort (`ombre`).
 * Ils ne paient qu'une fois (`paieUneFois`), rangés sous le « sous » qui leur est propre (`EXPLOIT_DU_PREMIER_REGARD`…,
 * `shared/puits/gains.ts` : la partie qui les a donnés, ou le profil entier) — redits à chaque fin de partie, ils ne se
 * comptent pas deux fois. Sauf Une strate de plus, qui se regagne : rangé une fois par strate, sous elle
 * (`stratesQuiSeComptent`). Leur règle se juge au serveur, d'après le rejeu : le catalogue ne la lit pas.
 */
export const HAUTS_FAITS_DU_PUITS: HautFaitDeSoiree[] = [
  {
    key: 'hf:premier-regard',
    famille: 'soiree',
    origine: 'puits',
    emoji: '👁️',
    title: 'Du premier regard',
    rule: 'Résoudre une énigme du plus haut niveau de la plus belle façon, à ta première tentative',
    ton: 'eclat',
    xp: 200,
    paieUneFois: true,
  },
  {
    key: 'hf:maitre-des-cles',
    famille: 'soiree',
    origine: 'puits',
    emoji: '🗝️',
    title: 'Le Maître des clés',
    rule: 'Résoudre une énigme dans chacun des genres du puits',
    ton: 'eclat',
    xp: 200,
    paieUneFois: true,
  },
  {
    // Le choix du risque, récompensé : la corde la plus dure, dix fois de suite, sans en rater une.
    key: 'hf:sans-filet',
    famille: 'soiree',
    origine: 'puits',
    emoji: '🦂',
    title: 'Sans filet',
    rule: 'Prendre dix cordes d’affilée à la plus dure, et trouver chacune dans ses essais',
    ton: 'eclat',
    xp: 200,
    paieUneFois: true,
  },
  {
    // Le but de fin des énigmes écrites, qui ne s'inventent pas : les devinettes ont L'Énigmiste.
    key: 'hf:livre-referme',
    famille: 'soiree',
    origine: 'puits',
    emoji: '📕',
    title: 'Le Livre refermé',
    rule: 'Résoudre toutes les énigmes écrites du puits, devinettes à part, sans avoir vu leur solution',
    ton: 'eclat',
    xp: 300,
    paieUneFois: true,
  },
  {
    // La profondeur paie sans fin ; passé le dernier fond et Le Minotaure, chaque strate le dit sur l'étagère.
    key: 'hf:strate-de-plus',
    famille: 'soiree',
    origine: 'puits',
    emoji: '🌋',
    title: 'Une strate de plus',
    rule: 'Entrer dans une strate passé le Magma, à chaque fois',
    ton: 'eclat',
    xp: 100,
  },
  {
    // Les essais sans fin du 30 novembre 2026 en font un : chercher longtemps, et trouver quand même.
    key: 'hf:entete',
    famille: 'soiree',
    origine: 'puits',
    emoji: '🐐',
    title: 'L’Entêté',
    rule: 'Résoudre une énigme après dix essais manqués',
    ton: 'ombre',
    xp: 15,
    paieUneFois: true,
  },
  {
    key: 'hf:chat-du-sphinx',
    famille: 'soiree',
    origine: 'puits',
    emoji: '🐈',
    title: 'Le Chat du Sphinx',
    rule: 'Donner sa langue au chat dix fois',
    ton: 'ombre',
    xp: 15,
    paieUneFois: true,
  },
]

/** Tous ceux qui se regagnent : de soirée, du quiz du jour, de la campagne, des sentiers, du Cabinet, du puits. */
export const HAUTS_FAITS_REGAGNABLES: readonly HautFaitDeSoiree[] = [...HAUTS_FAITS_DE_SOIREE, ...HAUTS_FAITS_DU_JOUR, ...HAUTS_FAITS_DE_CAMPAGNE, ...HAUTS_FAITS_DES_SENTIERS, ...HAUTS_FAITS_DU_CABINET, ...HAUTS_FAITS_DU_PUITS]

/** Ceux qui se gagnent hors des soirées — au quiz du jour, en campagne, sur les sentiers, au Cabinet, au puits : leur expérience vit dans la ligne des paliers. */
export const HAUTS_FAITS_HORS_SOIREE: readonly HautFaitDeSoiree[] = [...HAUTS_FAITS_DU_JOUR, ...HAUTS_FAITS_DE_CAMPAGNE, ...HAUTS_FAITS_DES_SENTIERS, ...HAUTS_FAITS_DU_CABINET, ...HAUTS_FAITS_DU_PUITS]

const PAR_CLE = new Map<string, HautFait>([...HAUTS_FAITS_REGAGNABLES, ...HAUTS_FAITS_DE_CARRIERE].map(h => [h.key, h]))

export function hautFait(key: string): HautFait | undefined {
  return PAR_CLE.get(key)
}

/** Le haut fait de soirée derrière cette clé, s'il en est un. */
export function hautFaitDeSoiree(key: string): HautFaitDeSoiree | undefined {
  const h = PAR_CLE.get(key)
  return h?.famille === 'soiree' ? h : undefined
}

/**
 * Où se gagne un haut fait, s'il ne se gagne pas en soirée : son origine, ou,
 * pour une piste, ce qu'elle compte — le quiz du jour, la campagne, les
 * sentiers, le Cabinet. La page de l'album qui le range, le lieu d'un avatar
 * ou d'un fond qu'il ouvre, sa page du profil : une seule règle — quatre
 * fichiers la recopiaient, et les sentiers devaient s'ajouter à chacun. Une
 * piste du Cabinet tombe avec celles de la campagne (`deCampagne`), mais se
 * fait au Cabinet : son lieu passe devant.
 */
export function origineDe(h: HautFait): Origine | undefined {
  if (h.famille === 'soiree') return h.origine
  return h.duJour ? 'jour' : h.surLesSentiers ? 'sentiers' : h.auCabinet ? 'cabinet' : h.auPuits ? 'puits' : h.deCampagne ? 'campagne' : undefined
}

/** Le palier de carrière derrière une clé rangée (`hf:bavard:2`), s'il en est un. */
export function palierDe(cle: string): { hautFait: HautFaitDeCarriere; palier: number } | null {
  const m = /^(.+):([123])$/.exec(cle)
  if (!m) return null
  const h = PAR_CLE.get(m[1])
  return h?.famille === 'carriere' ? { hautFait: h, palier: Number(m[2]) } : null
}

/** Comment un palier s'écrit sur une étagère : « Le Bavard · Argent ». */
export function titreDePalier(h: HautFaitDeCarriere, palier: number): string {
  return `${h.title} · ${NOM_PALIER[palier - 1]}`
}

/**
 * L'expérience de la ligne des paliers (`LIGNE_PALIERS`), de ce que
 * l'étagère range — une entrée par ligne, doublons compris : chaque palier
 * de carrière une fois, chaque haut fait du quiz du jour et de la campagne
 * autant de fois qu'il est tombé, sauf ceux qui ne paient qu'une fois
 * (`paieUneFois`). Ceux des soirées n'y entrent pas : leur expérience vit
 * dans la ligne de leur soirée, que sa clôture écrit.
 */
export function xpHorsDesSoirees(ranges: readonly string[]): number {
  let xp = 0
  const payes = new Set<string>()
  for (const cle of ranges) {
    const p = palierDe(cle)
    const h = p ? null : hautFaitDeSoiree(cle)
    if (!p && !h?.origine) continue
    if ((p || h?.paieUneFois) && payes.has(cle)) continue
    payes.add(cle)
    xp += p ? XP_PALIER[p.palier - 1] : h!.xp
  }
  return xp
}

/** L'expérience que rapporte une clé rangée — haut fait de soirée ou palier —, 0 pour le reste. */
export function xpDe(cle: string): number {
  const soiree = hautFaitDeSoiree(cle)
  if (soiree) return soiree.xp
  const p = palierDe(cle)
  return p ? XP_PALIER[p.palier - 1] : 0
}

/**
 * Ce qu'un palier demande, tel qu'on l'écrit sous son titre : « 2000 réponses
 * envoyées », « 1 Éclat sur tes avatars », « 3 salles complètes du Cabinet » — et
 * « Niveau 20 » pour La Légende, qui ne se compte pas.
 */
export function regleDuPalier(h: HautFaitDeCarriere, palier: number): string {
  const seuil = h.paliers[palier - 1]
  if (h.key === 'hf:legende') return `Niveau ${seuil}`
  return `${formatNumber(seuil)} ${seuil < 2 ? h.mesureUne : h.mesure}`
}

/**
 * Sous le titre d'un haut fait rangé, ce qu'il a fallu faire : sa règle, ou
 * pour un palier le seuil franchi. Un titre seul (« Le Buzzer d'Or ») ne dit
 * rien à qui ne l'a jamais chassé.
 */
export function ceQuIlAFallu(cle: string): string {
  const h = hautFaitDeSoiree(cle)
  if (h) return h.rule
  const p = palierDe(cle)
  return p ? regleDuPalier(p.hautFait, p.palier) : ''
}

/** Trois hauts faits au plus sur une carte : la sienne, qu'il les choisisse ou non. */
export const VITRINE_MAX = 3

/**
 * Les hauts faits qu'il a gagnés : chaque haut fait de soirée décroché —
 * exploit ou coup du sort —, chaque haut fait de carrière à l'un de ses
 * paliers. Chacun ouvre un titre, son nom (« L'Oracle », « Le Bavard »), et
 * peut monter dans la vitrine de sa carte.
 *
 * N'importe quel palier, pas seulement le bronze : la soirée qui l'avait
 * fait tomber, retirée, emporte le bronze et laisse l'argent — le titre et la
 * vitrine tombaient avec lui, et le serveur refusait ce que la page proposait
 * (`cleRangee`, elle, lisait déjà l'argent).
 */
export function hautsFaitsGagnes(recompenses: ReadonlyMap<string, number>): string[] {
  return [
    ...HAUTS_FAITS_REGAGNABLES.filter(h => (recompenses.get(h.key) ?? 0) > 0).map(h => h.key),
    ...HAUTS_FAITS_DE_CARRIERE.filter(h => cleRangee(h.key, recompenses) !== null).map(h => h.key),
  ]
}

/**
 * La clé rangée qui représente un haut fait sur une étagère : la sienne pour
 * un haut fait de soirée, son plus haut palier atteint pour un haut fait de
 * carrière — L'Habitué choisi à l'argent se montre en or le jour où il y
 * monte. Null s'il n'est pas (ou plus) gagné.
 */
export function cleRangee(cle: string, recompenses: ReadonlyMap<string, number>): string | null {
  const h = hautFait(cle)
  if (!h) return null
  if (h.famille === 'soiree') return (recompenses.get(cle) ?? 0) > 0 ? cle : null
  const plusHaut = [3, 2, 1].find(p => (recompenses.get(clePalier(cle, p)) ?? 0) > 0)
  return plusHaut ? clePalier(cle, plusHaut) : null
}

/**
 * Les paliers de soirée qu'une carrière atteint, clés rangées comprises
 * (`hf:bavard:1`, `hf:bavard:2`…) — ceux du quiz du jour et de la campagne
 * à part : ils ont leur moment (`paliersDuJourAtteints`,
 * `paliersDeCampagneAtteints`).
 */
export function paliersAtteints(c: Carriere): string[] {
  return HAUTS_FAITS_DE_CARRIERE.flatMap(h => {
    if (h.duJour || h.deCampagne || h.auPuits) return []
    const v = h.valeur(c)
    return h.paliers.flatMap((seuil, i) => (v >= seuil ? [clePalier(h.key, i + 1)] : []))
  })
}

/** Les paliers du quiz du jour que ce qu'il compte fait atteindre. */
export function paliersDuJourAtteints(stats: StatsDuJour): string[] {
  return HAUTS_FAITS_DE_CARRIERE.flatMap(h => {
    if (!h.duJour) return []
    const v = stats[h.duJour]
    return h.paliers.flatMap((seuil, i) => (v >= seuil ? [clePalier(h.key, i + 1)] : []))
  })
}

/** Les paliers de la campagne que ce qu'elle compte fait atteindre. */
export function paliersDeCampagneAtteints(stats: StatsDeCampagne): string[] {
  return HAUTS_FAITS_DE_CARRIERE.flatMap(h => {
    if (!h.deCampagne) return []
    const v = stats[h.deCampagne]
    return h.paliers.flatMap((seuil, i) => (v >= seuil ? [clePalier(h.key, i + 1)] : []))
  })
}

/**
 * Les paliers du puits que ses statistiques font atteindre. Les pistes du puits lisent `Carriere.puits` : la
 * carrière n'est ici qu'un écrin pour ces seules statistiques, rien d'autre n'en est lu.
 */
export function paliersDuPuitsAtteints(stats: StatsDuPuits): string[] {
  const c = { puits: stats } as Carriere
  return HAUTS_FAITS_DE_CARRIERE.flatMap(h => {
    if (!h.auPuits) return []
    const v = h.valeur(c)
    return h.paliers.flatMap((seuil, i) => (v >= seuil ? [clePalier(h.key, i + 1)] : []))
  })
}

/**
 * Les paliers de La Légende qu'un niveau fait atteindre. Elle se juge aussi
 * au quiz du jour, qui compte dans le niveau : qui n'y jouait que passait le
 * niveau 10 sans son palier, sa page montrait la jauge pleine, et sa première
 * soirée le lui annonçait — l'arbitrage du 27 septembre 2026. Le niveau se lit
 * par `niveauDuProfil` (invariant 22) ; ce qui tombe se range sous le jour.
 */
export function paliersDuNiveau(niveau: number): string[] {
  const legende = HAUTS_FAITS_DE_CARRIERE.find(h => h.key === 'hf:legende')!
  return legende.paliers.flatMap((seuil, i) => (niveau >= seuil ? [clePalier(legende.key, i + 1)] : []))
}

/**
 * Les paliers de La Pluie d'Éclats qu'un compte d'Éclats sur ses avatars —
 * les avatars éclatés et les matières taillées — fait atteindre. Elle se
 * juge aussi là où l'Éclat se tire hors des soirées — le quiz du jour, le
 * défi de la semaine : qui n'y jouait qu'eux voyait sa collection éclater
 * sans jamais son palier —, et là où une réserve se dépense.
 */
export function paliersDesEclats(eclats: number): string[] {
  const pluie = HAUTS_FAITS_DE_CARRIERE.find(h => h.key === 'hf:eclats')!
  return pluie.paliers.flatMap((seuil, i) => (eclats >= seuil ? [clePalier(pluie.key, i + 1)] : []))
}

/**
 * Un haut fait tel qu'une page le montre : gagné ou non, avec sa progression.
 * La page profil montre tout le catalogue — savoir ce qui vient donne envie
 * de revenir.
 */
export interface HautFaitVu {
  key: string
  famille: 'soiree' | 'carriere'
  /** Il se gagne au quiz du jour, en campagne ou sur les sentiers (`origineDe`) : la page le range à part. */
  origine?: Origine
  emoji: string
  title: string
  /** Soirée : la règle ; carrière : ce qu'on compte. */
  rule: string
  /** Carrière : ce qu'on compte, au singulier (moins de deux). */
  ruleUne?: string
  ton: Ton
  /** Soirée : combien de fois décroché ; carrière : le palier atteint, de 0 à 3. */
  fois: number
  /** Carrière : où l'on en est, et le prochain seuil (null au sommet). */
  valeur?: number
  prochain?: number | null
  /** La rareté du plus haut palier atteint, ou du haut fait — null avec trop peu de monde. */
  rarete?: Rarete | null
  porteurs?: number
}

// ── Les plus beaux ────────────────────────────────────────────────────────

/**
 * La part des joueurs qui ont chaque haut fait — de soirée, et chaque palier
 * de carrière —, soirée après soirée, en moyenne sur leurs quarante
 * premières : plus elle est basse, plus il est beau. C'est elle qui choisit
 * « ses plus beaux hauts faits » sur la carte d'un joueur.
 *
 * Mesurée, pas décrétée : `server/scripts/calibrage.ts` fait jouer quarante
 * soirées à des bandes d'amis inventées, sur le vrai code des hauts faits,
 * à trois formats de soirée — deux quiz de cinquante
 * questions à douze, deux de trente à dix, trois de douze à huit —, et l'on
 * garde la moyenne des trois. Un seul format mentait : à deux quiz par
 * soirée, le Triplé est impossible, et le Grand Chelem tombe à trois joueurs
 * sur cent quand les quiz de douze questions le donnent à un sur deux. La
 * moyenne sur les quarante soirées, et non la part au bout de vingt : L'Habitué
 * · Or, que tout le monde a à sa vingt-cinquième, y passait pour introuvable.
 *
 * L'expérience qu'un haut fait rapporte le disait mal — L'Oracle paie 50, et
 * trois joueurs sur quatre l'ont —, et la rareté de l'étagère (`rareteDe`)
 * se tait sous dix profils : c'est là que la carte montrait six fois
 * L'Éclair.
 *
 * Quatre ne se simulent pas : les Éclats se calculent (une chance sur
 * quarante par soirée et par partie du quiz du jour, une sur vingt par défi
 * de la semaine) ; La Girouette, Le Globe-trotteur et Le
 * Collectionneur tiennent à une habitude que la bande n'a pas — changer
 * d'avis, d'hôte, d'avatar — et sont estimés. Les trois du quiz du jour
 * aussi : la bande ne joue qu'en soirée.
 */
export const PART_DES_JOUEURS: Readonly<Record<string, number>> = {
  // Les éclats — 2 × 50 · 2 × 30 · 3 × 12, en pour cent.
  'hf:grand-chelem': 0.196, // 3,1 · 7,9 · 48,0
  'hf:foudre': 0.792, // 86,2 · 82,4 · 69,0
  'hf:phenix': 0.214, // 3,4 · 12,8 · 48,0
  'hf:seul-contre-tous': 0.662, // 58,2 · 67,5 · 73,0
  'hf:oracle': 0.779, // 91,8 · 79,9 · 62,2
  'hf:double': 0.216, // 13,5 · 17,6 · 33,6
  'hf:triple': 0.043, // 0 · 0 · 12,9
  'hf:roi': 0.301, // 20,0 · 29,4 · 41,0
  'hf:increvable': 0.674, // 74,6 · 68,0 · 59,7
  'hf:buzzer-or': 0.005, // 1,0 · 0,2 · 0,2
  'hf:flair': 0.927, // 99,2 · 97,1 · 81,8
  // Les ombres.
  'hf:lanterne-rouge': 0.296, // 18,1 · 26,0 · 44,6
  'hf:ascenseur': 0.047, // 0,3 · 1,8 · 12,0
  'hf:kamikaze': 0.054, // 9,9 · 5,1 · 1,1
  'hf:girouette': 0.05, // estimée : la bande ne change jamais d'avis
  'hf:cosmique': 0.749, // 83,5 · 77,1 · 64,1
  'hf:presque': 0.189, // 7,3 · 13,3 · 36,2
  'hf:somnambule': 0.803, // 81,3 · 77,5 · 82,1
  'hf:zero-pointe': 0.001, // 0 · 0 · 0,3
  'hf:contre-courant': 0.915, // 93,8 · 92,0 · 88,7
  // Les paliers de carrière : bronze, argent, or.
  'hf:habitue:1': 0.95,
  'hf:habitue:2': 0.775,
  'hf:habitue:3': 0.4, // tous, mais à la vingt-cinquième soirée
  'hf:bavard:1': 0.964,
  'hf:bavard:2': 0.767,
  'hf:bavard:3': 0.206, // 48,8 · 12,9 · 0
  'hf:encyclopedie:1': 0.965,
  'hf:encyclopedie:2': 0.726,
  'hf:encyclopedie:3': 0.229, // 49,4 · 18,8 · 0,3
  'hf:reflexe:1': 0.941,
  'hf:reflexe:2': 0.675,
  'hf:reflexe:3': 0.205, // 36,4 · 19,2 · 5,9
  'hf:devin:1': 0.871,
  'hf:devin:2': 0.587,
  'hf:devin:3': 0.248, // 44,6 · 22,5 · 7,3
  'hf:globe-trotteur:1': 0.3, // estimées : la bande joue toujours chez le même hôte
  'hf:globe-trotteur:2': 0.05,
  'hf:globe-trotteur:3': 0.005,
  'hf:podium:1': 0.612,
  'hf:podium:2': 0.341,
  'hf:podium:3': 0.089, // 5,4 · 5,6 · 15,6
  'hf:collection:1': 0.25, // estimées : la bande garde son emoji
  'hf:collection:2': 0.05,
  'hf:collection:3': 0.005,
  // Calculées, une soirée par semaine : deux joueurs sur trois s'en tiennent
  // là (0,379 · 0,023 · 0,0001) ; un sur trois joue aussi le quiz du jour —
  // deux jours par semaine et un défi sur deux, ou, pour un sur dix, tous les
  // jours et chaque défi (le 5 octobre 2026).
  'hf:eclats:1': 0.525,
  'hf:eclats:2': 0.168,
  'hf:eclats:3': 0.054,
  'hf:legende:1': 0.53, // 70,9 · 54,1 · 34,0
  'hf:legende:2': 0.009, // 2,6 · 0,1 · 0
  'hf:legende:3': 0, // personne en quarante soirées
  // Ceux du quiz du jour, estimés : la bande ne joue qu'en soirée. Un joueur
  // sur trois s'y tient une semaine, un sur dix un mois ; le podium du jour
  // et le sans-faute vont à peu.
  'hf:assidu:1': 0.35,
  'hf:assidu:2': 0.12,
  'hf:assidu:3': 0.03,
  'hf:champion-du-jour:1': 0.12,
  'hf:champion-du-jour:2': 0.03,
  'hf:champion-du-jour:3': 0.005,
  'hf:sans-faute:1': 0.2,
  'hf:sans-faute:2': 0.06,
  'hf:sans-faute:3': 0.01,
  // Ceux d'octobre 2026, estimés pour une vingtaine de joueurs par jour —
  // la production en comptait autant — et la campagne qu'ils jouent.
  'hf:laurier': 0.12, // comme Le Champion du jour · Bronze, qu'il double
  'hf:triomphe': 0.01,
  'hf:phenix-du-jour': 0.03,
  'hf:seul-au-monde': 0.15,
  'hf:eclair-du-jour': 0.1,
  'hf:leve-tot': 0.15,
  'hf:mois-complet': 0.05,
  'hf:lanterne-du-jour': 0.1,
  'hf:dernier-metro': 0.2,
  'hf:courant-d-air': 0.3,
  'hf:funambule': 0.02,
  'hf:intact': 0.08,
  'hf:grande-serie': 0.005,
  'hf:tour-du-monde': 0.002,
  'hf:defi': 0.04,
  'hf:elite:1': 0.25,
  'hf:elite:2': 0.08,
  'hf:elite:3': 0.02,
  'hf:infatigable:1': 0.3,
  'hf:infatigable:2': 0.08,
  'hf:infatigable:3': 0.01,
  // La Plume (le 2 novembre 2026), estimée : un joueur sur vingt verra une
  // question jouée, et la file du public n'en pose qu'une par jour.
  'hf:plume:1': 0.05,
  'hf:plume:2': 0.01,
  'hf:plume:3': 0.002,
  'hf:alpiniste:1': 0.4,
  'hf:alpiniste:2': 0.12,
  'hf:alpiniste:3': 0.02,
  'hf:erudit:1': 0.3,
  'hf:erudit:2': 0.1,
  'hf:erudit:3': 0.02,
  'hf:marathonien:1': 0.35,
  'hf:marathonien:2': 0.1,
  'hf:marathonien:3': 0.03,
  // Ceux des parcours de thème (le 28 novembre 2026), estimés : rangés sous le
  // carnet, hors du premier écran, peu les jouaient — bien moins que les
  // sentiers, dont le bronze est à un joueur sur quatre. Un parcours accompli,
  // c'est six étapes validées ; vingt-cinq étoiles, une dizaine d'étapes ; deux
  // familles, deux parcours au moins. À mesurer sur la production une fois
  // leur volet ouvert.
  'hf:incollable:1': 0.08,
  'hf:incollable:2': 0.02,
  'hf:incollable:3': 0.005,
  'hf:firmament:1': 0.06,
  'hf:firmament:2': 0.015,
  'hf:firmament:3': 0.004,
  'hf:eclectique:1': 0.04,
  'hf:eclectique:2': 0.02,
  'hf:eclectique:3': 0.008,
  // Estimés le 1er novembre 2026, aux traversées gagnées : le joueur moyen du
  // calibrage en gagne une sur quatre, l'occasionnel une sur seize, le fort
  // huit sur dix (`calibrage-cabinet.ts --sections traversee`) — la première
  // tombe en quelques traversées à qui y revient, la cinquième en une
  // vingtaine chez le moyen, la quinzième en une soixantaine. Ils remplacent
  // ceux des salles complètes (0,15 · 0,1 · 0,06) et du niveau d'explorateur
  // (0,08 · 0,03 · 0,01).
  'hf:explorateur:1': 0.12,
  'hf:explorateur:2': 0.04,
  'hf:explorateur:3': 0.01,
  // Les trophées du Cabinet du 4 novembre 2026, estimés au calibrage (`calibrage-cabinet.ts --sections traversee`) sur
  // la même population que L'Explorateur : un profil sur cinq qui y joue, le bronze de L'Explorateur à 12 %. Les pistes
  // de fond, au bronze vers la dixième traversée, à l'argent vers la trentième, à l'or vers la quatre-vingtième.
  ...Object.fromEntries(PISTES_DES_JEUX.flatMap(p => [0.12, 0.04, 0.01].map((part, i) => [clePalier(cleDeLaPisteDuJeu(p.jeu), i + 1), part] as const))),
  'hf:pensionnaire:1': 0.1,
  'hf:pensionnaire:2': 0.03,
  'hf:pensionnaire:3': 0.008,
  'hf:chasseur:1': 0.12,
  'hf:chasseur:2': 0.04,
  'hf:chasseur:3': 0.01,
  'hf:bestiaire:1': 0.12,
  'hf:bestiaire:2': 0.06,
  'hf:bestiaire:3': 0.02,
  'hf:coffre-fort:1': 0.12,
  'hf:coffre-fort:2': 0.04,
  'hf:coffre-fort:3': 0.01,
  'hf:perfectionniste:1': 0.14,
  'hf:perfectionniste:2': 0.04,
  'hf:perfectionniste:3': 0.01,
  // Deux d'affilée viennent vers la quatorzième traversée au joueur moyen ; sept, presque au fort seul.
  'hf:invaincu:1': 0.08,
  'hf:invaincu:2': 0.03,
  'hf:invaincu:3': 0.008,
  // Les exploits : leur part fait leur rareté, et leur rareté leur expérience (`XP_DES_EXPLOITS_DU_CABINET`). Par
  // traversée, au joueur moyen puis au fort : L'Intouchable 0,2 et 11 %, Sur le fil 7 et 8 %, L'Implacable 0,2 et
  // 2 %, Touche-à-tout 2 et 2 %, Crésus 0,7 et 7 %.
  'hf:intouchable': 0.02,
  'hf:sur-le-fil': 0.07,
  'hf:implacable': 0.01,
  'hf:touche-a-tout': 0.04,
  'hf:cresus': 0.04,
  // Ceux des sentiers (le 15 octobre 2026), mesurés sur la production — seize
  // joueurs de campagne, dix sur les sentiers en trois semaines : quatre
  // auraient Le Randonneur et La Constellation au bronze, un à l'argent ;
  // deux Le Cartographe, un à l'argent. Contre toute attente serait tombé
  // une fois — un premier essai en piste noire validé sur huit, à un joueur
  // sur neuf de ceux à qui la page dit leur chance —, et personne n'a encore
  // fait seize sur seize : leurs parts sont estimées.
  'hf:randonneur:1': 0.25,
  'hf:randonneur:2': 0.06,
  'hf:randonneur:3': 0.01,
  'hf:constellation:1': 0.25,
  'hf:constellation:2': 0.06,
  'hf:constellation:3': 0.01,
  'hf:cartographe:1': 0.12,
  'hf:cartographe:2': 0.05,
  'hf:cartographe:3': 0.01,
  'hf:impeccable': 0.005,
  'hf:contre-toute-attente': 0.06,
  // Ceux du puits du Sphinx (le 29 novembre 2026) : personne n'y a joué, leurs parts sont estimées et modestes — le
  // bronze à un joueur sur dix, l'argent à un sur vingt-cinq, l'or à un sur cent ; les deux exploits à un sur cinquante.
  'hf:speleologue:1': 0.1,
  'hf:speleologue:2': 0.04,
  'hf:speleologue:3': 0.01,
  'hf:orfevre:1': 0.1,
  'hf:orfevre:2': 0.04,
  'hf:orfevre:3': 0.01,
  'hf:passeur:1': 0.1,
  'hf:passeur:2': 0.04,
  'hf:passeur:3': 0.01,
  'hf:geometre:1': 0.1,
  'hf:geometre:2': 0.04,
  'hf:geometre:3': 0.01,
  'hf:stratege:1': 0.1,
  'hf:stratege:2': 0.04,
  'hf:stratege:3': 0.01,
  'hf:limier:1': 0.1,
  'hf:limier:2': 0.04,
  'hf:limier:3': 0.01,
  'hf:logicien:1': 0.1,
  'hf:logicien:2': 0.04,
  'hf:logicien:3': 0.01,
  'hf:dechiffreur:1': 0.1,
  'hf:dechiffreur:2': 0.04,
  'hf:dechiffreur:3': 0.01,
  'hf:premier-regard': 0.02,
  'hf:maitre-des-cles': 0.02,
  // Ceux du 30 novembre 2026, estimés comme les autres : L'Énigmiste au pas des pistes du puits ; Une strate de plus
  // au-delà de l'or du Spéléologue ; Le Livre refermé, les soixante-douze énigmes écrites ; les deux coups du sort
  // viennent à qui s'entête ou abandonne souvent, un joueur du puits sur quatre.
  'hf:enigmiste:1': 0.1,
  'hf:enigmiste:2': 0.04,
  'hf:enigmiste:3': 0.01,
  // Le Virtuose (le 1er décembre 2026), estimé : le plus haut niveau à trois étoiles, plus rare que les pistes de socle.
  'hf:virtuose:1': 0.05,
  'hf:virtuose:2': 0.02,
  'hf:virtuose:3': 0.005,
  'hf:sans-filet': 0.02,
  'hf:livre-referme': 0.005,
  'hf:strate-de-plus': 0.005,
  'hf:entete': 0.03,
  'hf:chat-du-sphinx': 0.03,
}

/**
 * Ses plus beaux hauts faits : les exploits et les paliers de carrière, les
 * plus rares d'abord (`PART_DES_JOUEURS`), un seul palier par haut fait — le
 * plus haut. Les coups du sort n'y sont pas : la carte se montre à la salle,
 * et un Zéro Pointé n'est pas ce qu'on y met en avant — ils restent sur
 * l'étagère de leur porteur, qui en rit le premier. Les prix du palmarès non
 * plus : ils tombent à chaque soirée, c'est leur nombre qui se montre. À
 * rareté égale, le mieux payé, puis le plus souvent décroché, puis le plus
 * récent.
 */
export function plusBeaux<T extends { key: string; fois: number; dernier: number }>(recompenses: readonly T[], n: number): T[] {
  const plusHaut = new Map<string, number>()
  for (const r of recompenses) {
    const p = palierDe(r.key)
    if (p) plusHaut.set(p.hautFait.key, Math.max(plusHaut.get(p.hautFait.key) ?? 0, p.palier))
  }
  const retenus = recompenses.filter(r => {
    const p = palierDe(r.key)
    if (p) return plusHaut.get(p.hautFait.key) === p.palier
    return hautFaitDeSoiree(r.key)?.ton === 'eclat'
  })
  const part = (r: T) => PART_DES_JOUEURS[r.key] ?? 1
  return retenus
    .sort((a, b) => part(a) - part(b) || xpDe(b.key) - xpDe(a.key) || b.fois - a.fois || b.dernier - a.dernier)
    .slice(0, n)
}
