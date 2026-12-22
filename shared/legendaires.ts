// Les avatars légendaires : des avatars dessinés, qui ne se gagnent que par
// un haut fait précis.
//
// L'emoji d'un invité est à tout le monde : vingt-quatre animaux, choisis en
// une seconde. Un légendaire, non. Il se débloque en accomplissant quelque
// chose — un sans-faute, une remontée, trois quiz d'affilée… ou trois
// lanternes rouges : le bas du classement a les siens. On ne peut ni
// l'acheter ni l'accélérer, et la page profil montre les autres en
// silhouette, avec leur règle : on sait ce qu'on veut avant de l'avoir.
//
// Le dessin vit côté client (`client/src/components/Legendaire.tsx`) ; ici,
// le catalogue et la règle, purs et partagés — le serveur vérifie qu'on porte
// un légendaire qu'on a, la page profil montre ce qui manque.
//
// Un légendaire se mérite sur la durée. Tombés d'un seul haut fait, la
// plupart se gagnaient dès la première soirée : au format de la maison — deux
// quiz de cinquante questions, une douzaine de joueurs —, le plus rapide
// avait sa Foudre à chaque quiz, le premier son Lion au premier soir. Les
// seuils sont donc calés pour qu'il faille environ vingt quiz au premier de
// la bande qui le décroche, les autres mettant plus longtemps
// (`server/scripts/calibrage.ts` le mesure, sur le vrai code des hauts
// faits). Le Renard y était déjà, avec ses dix soirées ; le Phénix, la
// Chouette, la Licorne et le Kraken demandaient déjà davantage, et le Dragon
// ne se gagne qu'une soirée de trois quiz au moins. Ceux-là n'ont pas bougé.
// Ce qui était gagné avant reste gagné : voir `legendairesDebloques`.
//
// Le Sphinx, treizième, se gagne au quiz du jour : l'assiduité plutôt que le
// génie — le podium du jour ira toujours aux deux ou trois mêmes. Il a deux
// voies, cent jours joués ou dix sans-faute, et l'une suffit.
//
// Ceux de saison — la Citrouille, le Sapin, le Bouquet final, et depuis le
// 1er novembre 2026 la Rose, l'Œuf d'or, le Gramophone, le Coquillage et le
// Cartable — ne se gagnent qu'à leur période (`shared/saisons.ts`) : des
// jours joués au quiz du jour, ou une soirée ces jours-là. Leur condition
// porte sur une récompense de saison (`saison:halloween`), rangée comme les
// autres. Depuis le 18 octobre 2026, une expédition partie ces jours-là
// aussi, pour les trois premiers : le légendaire de la saison y garde
// l'acte 3 (`avecLExpedition`). Les cinq derniers n'ont pas de joker : ni
// l'Expédition ni le Cabinet ne les donnent.
//
// Depuis le 5 octobre 2026, le quiz du jour et la campagne ont les leurs —
// l'Aigle, l'Ouroboros, la Salamandre… —, et neuf légendaires de soirée y
// ont une seconde voie qui raconte la même histoire : la Chouette au
// sans-faute du jour, le Kraken à la lanterne du jour (`aussi`). Deux
// demandent les trois mondes à la fois, la Chimère et Janus (`toutes`).
// Ce que ces voies changent aux Divins se lit dans `server/src/core/divins.ts`,
// et nulle part ailleurs (invariant 21) : le client importe ce fichier.
//
// Depuis le 25 octobre 2026, vingt d'entre eux veillent aussi sur le Cabinet
// de curiosités (`avecLeCabinet`) — une voie de plus, rangée comme celle de
// l'Expédition, qui reste. Une salle complète, ses cadres tous dorés, le
// Cabinet entier, trente jours d'affilée les réveillaient au musée ; depuis le
// soir du 31 octobre 2026, la page n'est plus que la traversée, et l'on gagne
// l'un d'eux en le choisissant au bout, parmi ses trois gardiens vaincus — le
// musée n'a plus d'écran, son serveur range encore la même ligne.

import { clePalier } from './hautsfaits'
import { DEFAULT_AVATAR } from './avatars'
import { divin } from './divins'
import { portrait } from './branches'
import { formeDeCompagnon } from './compagnons'
import { CABINET_EN_PRODUCTION } from './cabinet/ouverture'
import type { CleDeSaison } from './saisons'
import { cleDuPrix } from './grandPrix'

/**
 * Ce qui débloque un légendaire : un haut fait qui se regagne, décroché
 * `fois` fois — autant de soirées, de jours ou de séries, puisqu'il ne tombe
 * qu'une fois par soirée, par jour ou par série —, un palier de carrière
 * atteint, ou plusieurs de ces conditions à la fois (`toutes`).
 */
export type Condition =
  | { hautFait: string; fois: number }
  | { hautFait: string; palier: number }
  | { toutes: readonly SimpleCondition[] }

/** Une condition sur un seul haut fait : de quoi composer `toutes`. */
export type SimpleCondition = Exclude<Condition, { toutes: unknown }>

export interface Legendaire {
  key: string
  nom: string
  /** Une ligne, pour la galerie : ce qu'il raconte. */
  legende: string
  condition: Condition
  /** D'autres voies : l'une ou l'autre le débloque. */
  aussi?: readonly Condition[]
  /** Le ton du haut fait qui le débloque : les légendaires de l'ombre se gagnent en jouant mal. */
  ton: 'eclat' | 'ombre'
  /** Un légendaire de saison : il ne se gagne qu'à sa période. */
  saison?: CleDeSaison
  /**
   * Un avatar en plus d'un Grand Prix (`shared/grandPrix.ts`, le 19 novembre
   * 2026) : il ne se gagne que le jour de ce Grand Prix, à qui bat le
   * fantôme — ou à la personne fêtée, pour sa version à elle. Passé ce jour,
   * personne ne peut plus le gagner : l'album, la loge et tout ce qui dit
   * « à gagner » le taisent à qui ne l'a pas (`legendairesVisibles`), comme un
   * trophée qu'on ne peut plus gagner — jamais à qui l'a.
   */
  secret?: true
  /**
   * Un cadeau de l'administrateur (le 26 novembre 2026 : « je voulais lui
   * donner uniquement un légendaire en cadeau », le propriétaire, pour un
   * anniversaire — le Grand Prix gardé pour une autre) : il ne se gagne pas,
   * il s'offre, du QG, à un seul profil (`POST /api/admin/profils/:id/legendaire`),
   * qui range sa voie (`cleDuCadeau`). Toujours `secret` aussi : personne
   * d'autre ne le voit à gagner. Jamais mis en jeu par un Grand Prix
   * (`PRIX_DES_GRANDS_PRIX` l'écarte) : il serait gagnable par toute une salle.
   */
  offert?: true
  /**
   * Un légendaire du puits du Sphinx (le 29 novembre 2026) : il se gagne en y
   * descendant (`cleDuPuits`, rangé par `accorderLesTropheesDuPuits`). Tant que
   * le puits reste une surprise pour un joueur — scellé, ou absent comme en
   * production, et rien d'y joué —, rien ne le nomme ni ne le compte : l'album,
   * la loge et leurs comptes le taisent à qui ne l'a pas, quand le serveur dit
   * que le puits ne se montre pas (`legendairesVisibles`, `puitsMontre`), comme
   * ses fonds de carte (`fondsMontres`). À qui l'a, il se montre toujours.
   */
  puits?: true
  /**
   * L'avatar du butin de l'Invasion (le 6 décembre 2026, `shared/invasion.ts`) : il se gagne à la chute du
   * vaisseau-mère, à qui a mené cinq assauts dans la saison (`ASSAUTS_POUR_AVOIR_AIDE`) — sa seule voie, la ligne
   * que l'Invasion range (`CLES_DU_BUTIN.avatar`, sous `#invasion:<saison>`). Toujours `secret` aussi : rien de
   * plus dans la collection pour qui ne l'a pas (« Je ne veux pas rajouter de drapeaux ou choses comme ça dans la
   * collection », le propriétaire). Jamais mis en jeu par un Grand Prix (`PRIX_DES_GRANDS_PRIX` l'écarte).
   */
  invasion?: true
}

/** La clé que l'Expédition range sur le profil quand il garde ce légendaire au bout de l'acte 3 : `expedition:kraken`. */
export const cleDeLExpedition = (legendaireCle: string) => `expedition:${legendaireCle.replace(/^lg:/, '')}`

/** Une voie de l'Expédition : garder ce légendaire au bout de l'acte 3, une fois. */
export const estUneVoieDExpedition = (c: Condition): boolean => !('toutes' in c) && c.hautFait.startsWith('expedition:')

/**
 * Les vingt-trois légendaires qui ont une voie d'expédition — ceux qui
 * avaient leur joker dans l'Expédition, dans l'ordre de son catalogue. Figés
 * ici, écrits en dur : une ligne `expedition:<clé>` rangée sur un profil — la
 * production en tient, `expedition:sphinx` — donne son légendaire tant que la
 * voie existe, et la liste, dérivée des jokers jusqu'au 16 novembre 2026,
 * serait partie avec eux, et le légendaire, le titre et l'avatar porté avec
 * lui (invariant 22). Elle ne se raccourcit jamais : `legendaires.test.ts` la
 * garde.
 */
export const LEGENDAIRES_DE_L_EXPEDITION: readonly string[] = [
  'lg:phenix',
  'lg:salamandre',
  'lg:scarabee',
  'lg:coq',
  'lg:ouroboros',
  'lg:chouette',
  'lg:sphinx',
  'lg:oracle',
  'lg:janus',
  'lg:serpent',
  'lg:lion',
  'lg:tigre',
  'lg:chimere',
  'lg:comete',
  'lg:renard',
  'lg:dragon',
  'lg:bouquet',
  'lg:citrouille',
  'lg:sapin',
  'lg:kraken',
  'lg:fantome',
  'lg:trou-noir',
  'lg:chauve-souris',
]

/**
 * Depuis le 17 octobre 2026, chaque légendaire qui a son joker
 * (`LEGENDAIRES_DE_L_EXPEDITION`) se gagne aussi au bout de l'Expédition — gardé parmi
 * les trois gardiens vaincus : une voie de plus (`aussi`), qui lit la ligne
 * `expedition:…` rangée sur le profil, comme une saison. Ceux de saison
 * aussi, depuis le 18 octobre 2026 : ils ne gardent l'acte 3 que d'une
 * expédition partie à leur saison (`gardiensDe`), la voie ne s'ouvre donc
 * qu'à elle. Une voie de plus ne reprend rien à personne (invariant 22) ; ce
 * qu'elle change aux Divins se lit dans `server/src/core/divins.ts`.
 * L'Expédition partie, elle ne se montre plus (`voiesMontrees`) — et compte
 * toujours, pour qui tient sa ligne.
 */
const avecLExpedition = (legendaires: Legendaire[]): Legendaire[] =>
  legendaires.map(l => (LEGENDAIRES_DE_L_EXPEDITION.includes(l.key) ? { ...l, aussi: [...(l.aussi ?? []), { hautFait: cleDeLExpedition(l.key), fois: 1 }] } : l))

/**
 * Les vingt gardiens du Cabinet qui ne sont pas de saison : les deux de chaque
 * salle, le Scarabée et le Trou noir. Écrits ici, sans lire
 * `shared/cabinet/salles.ts` : l'accueil, la soirée et la page du profil
 * lisent ce fichier sans tirer le Cabinet — l'album, lui, vient à la demande et
 * tire ses salles pour dire ce qui réveille un gardien (`shared/album.ts`,
 * `ceQueDemandeLeCabinet`) ; `cabinet-gardiens.test.ts` compare les deux
 * listes. Les trois de saison n'ont pas de voie à eux : le Cabinet range leur
 * condition principale (`saison:halloween`).
 */
export const LEGENDAIRES_DU_CABINET: readonly string[] = [
  'lg:chouette',
  'lg:lion',
  'lg:sphinx',
  'lg:oracle',
  'lg:phenix',
  'lg:ouroboros',
  'lg:tigre',
  'lg:comete',
  'lg:janus',
  'lg:serpent',
  'lg:dragon',
  'lg:renard',
  'lg:fantome',
  'lg:chauve-souris',
  'lg:salamandre',
  'lg:kraken',
  'lg:coq',
  'lg:chimere',
  'lg:scarabee',
  'lg:trou-noir',
]

/** La clé que le Cabinet range sur le profil quand ce gardien se réveille : `cabinet:phenix`. */
export const cleDuCabinet = (legendaireCle: string) => `cabinet:${legendaireCle.replace(/^lg:/, '')}`

/**
 * Le légendaire des défis de tes cartes, au Cabinet de curiosités : les dix tenus à l'Or (`shared/cabinet/sceaux.ts`,
 * le 1er novembre 2026). Pas un gardien — il ne garde aucun acte, ni n'est dans `LEGENDAIRES_DU_CABINET` : le Cabinet
 * range sa voie (`cabinet:djinn`) quand le dixième Or tombe, comme celle d'un gardien. Un griffon d'abord, écarté le
 * jour même : « Le griffon » est la forme ultime du sentier des contes (`br:griffon`), sur la même page de l'album.
 */
export const LEGENDAIRE_DES_DEFIS = 'lg:djinn'

/** Une voie du Cabinet : réveiller ce gardien dans son musée, une fois. */
export const estUneVoieDuCabinet = (c: Condition): boolean => !('toutes' in c) && c.hautFait.startsWith('cabinet:')

/**
 * Chaque gardien du Cabinet qui n'est pas de saison s'y gagne aussi (le
 * 25 octobre 2026) : une voie de plus (`aussi`), qui lit la ligne `cabinet:…`
 * — rangée au choix du légendaire qui gagne une traversée, depuis le soir du
 * 31 octobre 2026, et par la réconciliation du musée qui dort
 * (`core/cabinet/gardiens.ts`) —, comme celle de l'Expédition, qui reste, pour
 * qui l'a gardé là-bas (invariant 22). Elle se montre depuis que le Cabinet
 * est ouvert en production, le 31 octobre 2026 (`CABINET_EN_PRODUCTION`,
 * `voiesMontrees`) ; le drapeau refermé, elle se tairait.
 */
const avecLeCabinet = (legendaires: Legendaire[]): Legendaire[] =>
  legendaires.map(l => (LEGENDAIRES_DU_CABINET.includes(l.key) ? { ...l, aussi: [...(l.aussi ?? []), { hautFait: cleDuCabinet(l.key), fois: 1 }] } : l))

/**
 * Les préfixes des voies rangées — une saison, un légendaire gardé au bout de
 * l'Expédition, un gardien réveillé au Cabinet, et depuis le 1er novembre 2026
 * le timbre d'une fête (`shared/timbres.ts`), qui a son carnet : des lignes de
 * l'étagère qui ne sont pas des trophées. L'étagère et le compte des badges
 * les taisent (`ProfileStore`, `sqlHorsDesVoiesRangees`), les pistes et « le
 * plus proche » n'en font rien : on les a, ou non. Un préfixe de plus s'ajoute
 * ici, et partout il est écarté d'un coup.
 */
export const PREFIXES_DES_VOIES_RANGEES = ['saison:', 'expedition:', 'cabinet:', 'timbre:', 'flot:', 'grandprix:', 'cadeau:', 'puits:', 'invasion:'] as const

/** Le préfixe d'un légendaire du puits du Sphinx : `puits:dedale` donne `lg:dedale` (`Legendaire.puits`). */
export const PREFIXE_DU_PUITS = 'puits:'

/** La clé rangée qui donne un légendaire du puits : `lg:dedale` → `puits:dedale`. */
export const cleDuPuits = (legendaireCle: string) => `${PREFIXE_DU_PUITS}${legendaireCle.replace(/^lg:/, '')}`

/** Le préfixe d'un légendaire offert par l'administrateur : `cadeau:jormungandr` donne `lg:jormungandr` (`Legendaire.offert`). */
export const PREFIXE_D_UN_CADEAU = 'cadeau:'

/**
 * Le préfixe du butin de l'Invasion (`CLES_DU_BUTIN`, `shared/invasion.ts`) : `invasion:memoire` donne
 * `lg:memoire` (`Legendaire.invasion`). Écrit ici, pas importé : `shared/invasion.ts` porte toute la carte, et ce
 * fichier part dans chaque page qui montre un avatar (`invasion-regles.test.ts` compare les deux).
 */
export const PREFIXE_DE_L_INVASION = 'invasion:'

/** L'avatar du butin de l'Invasion, et la ligne rangée qui le donne. */
export const LEGENDAIRE_DE_L_INVASION = 'lg:memoire'
export const CLE_DE_LA_MEMOIRE = `${PREFIXE_DE_L_INVASION}memoire`

/** La clé rangée qui donne un légendaire offert : `lg:jormungandr` → `cadeau:jormungandr`. */
export const cleDuCadeau = (legendaireCle: string) => `${PREFIXE_D_UN_CADEAU}${legendaireCle.replace(/^lg:/, '')}`

/**
 * Les tombes muettes : les paliers d'un trophée parti du catalogue, dont des
 * lignes peuvent rester rangées. Le Globe-trotter (`hf:globe-trotter:<n>`, les
 * tampons du passeport de l'Expédition, du 18 octobre au 16 novembre 2026) :
 * aucun profil de la production n'en tenait un palier le jour de son retrait,
 * mais une base de préproduction ou de développement peut en garder. Sans son
 * catalogue, la ligne se lisait à moitié — sur l'étagère, dans la vitrine
 * d'office et au compte des badges, sous l'emoji et le nom qu'elle porte, mais
 * dans aucune page de l'album, sans titre à porter, sans rien rapporter
 * (`apres-l-expedition.test.ts`). Elle se tait donc partout où une voie rangée
 * se tait, comme les épreuves de maître du Cabinet (`cabinet:maitrise:`,
 * `shared/cabinet/sceaux.ts`), sans quitter la base. Un trophée de plus qui
 * part y ajoute son préfixe, deux-points compris.
 */
export const PREFIXES_DES_TROPHEES_PARTIS = ['hf:globe-trotter:'] as const

const PREFIXES_QUI_SE_TAISENT: readonly string[] = [...PREFIXES_DES_VOIES_RANGEES, ...PREFIXES_DES_TROPHEES_PARTIS]

/** Une clé rangée qui n'est pas un trophée : une saison, une voie de l'Expédition ou du Cabinet, un timbre — ou ce qui reste d'un trophée parti. */
export const estUneVoieRangee = (cle: string): boolean => PREFIXES_QUI_SE_TAISENT.some(p => cle.startsWith(p))

/** La même règle en SQL : `badge NOT LIKE 'saison:%' AND …`. */
export const sqlHorsDesVoiesRangees = (colonne: string): string => PREFIXES_QUI_SE_TAISENT.map(p => `${colonne} NOT LIKE '${p}%'`).join(' AND ')

export const LEGENDAIRES: Legendaire[] = avecLeCabinet(avecLExpedition([
  {
    key: 'lg:phenix',
    nom: 'Le Phénix',
    legende: 'Il renaît quand on le croyait fini.',
    condition: { hautFait: 'hf:phenix', fois: 1 },
    aussi: [{ hautFait: 'hf:phenix-du-jour', fois: 1 }],
    ton: 'eclat',
  },
  {
    key: 'lg:dragon',
    nom: 'Le Dragon d’Or',
    legende: 'Trois quiz dans la même soirée : il garde son trésor.',
    condition: { hautFait: 'hf:triple', fois: 1 },
    aussi: [{ hautFait: 'hf:triomphe', fois: 1 }],
    ton: 'eclat',
  },
  {
    key: 'lg:oracle',
    nom: 'L’Oracle',
    legende: 'Il voit le chiffre avant qu’on le dise.',
    condition: { hautFait: 'hf:oracle', fois: 8 },
    ton: 'eclat',
  },
  {
    key: 'lg:chouette',
    nom: 'La Chouette d’Argent',
    legende: 'Pas une erreur de tout le quiz.',
    condition: { hautFait: 'hf:grand-chelem', fois: 1 },
    aussi: [{ hautFait: 'hf:sans-faute', palier: 2 }],
    ton: 'eclat',
  },
  {
    key: 'lg:tigre',
    nom: 'Le Tigre Foudre',
    legende: 'Le plus rapide, soir après soir.',
    condition: { hautFait: 'hf:foudre', fois: 10 },
    aussi: [{ hautFait: 'hf:eclair-du-jour', fois: 10 }],
    ton: 'eclat',
  },
  {
    key: 'lg:licorne',
    nom: 'La Licorne Astrale',
    legende: 'Seul contre tous, et trois fois raison.',
    condition: { hautFait: 'hf:seul-contre-tous', fois: 3 },
    aussi: [{ hautFait: 'hf:seul-au-monde', fois: 3 }],
    ton: 'eclat',
  },
  {
    key: 'lg:lion',
    nom: 'Le Lion Couronné',
    legende: 'Huit fois premier d’une soirée d’au moins huit joueurs.',
    condition: { hautFait: 'hf:roi', fois: 8 },
    aussi: [{ hautFait: 'hf:champion-du-jour', palier: 3 }],
    ton: 'eclat',
  },
  {
    key: 'lg:renard',
    nom: 'Le Renard Lunaire',
    legende: 'Dix soirées : il connaît la maison.',
    condition: { hautFait: 'hf:habitue', palier: 2 },
    aussi: [{ hautFait: 'hf:assidu', palier: 2 }],
    ton: 'eclat',
  },
  {
    key: 'lg:comete',
    nom: 'La Comète',
    legende: 'Quatre cents fois parmi les plus rapides.',
    condition: { hautFait: 'hf:reflexe', palier: 3 },
    ton: 'eclat',
  },
  {
    key: 'lg:kraken',
    nom: 'Le Kraken',
    legende: 'Trois lanternes rouges : il remonte des abysses.',
    condition: { hautFait: 'hf:lanterne-rouge', fois: 3 },
    aussi: [{ hautFait: 'hf:lanterne-du-jour', fois: 3 }],
    ton: 'ombre',
  },
  {
    key: 'lg:fantome',
    nom: 'Le Fantôme',
    legende: 'Il passe, il repasse, il ne répond pas.',
    condition: { hautFait: 'hf:somnambule', fois: 6 },
    aussi: [{ hautFait: 'hf:courant-d-air', fois: 6 }],
    ton: 'ombre',
  },
  {
    key: 'lg:trou-noir',
    nom: 'Le Trou Noir',
    legende: 'Sept estimations perdues dans l’espace.',
    condition: { hautFait: 'hf:cosmique', fois: 7 },
    ton: 'ombre',
  },
  {
    key: 'lg:sphinx',
    nom: 'Le Sphinx',
    legende: 'Cent jours de questions, ou dix sans une faute : il a tout vu.',
    condition: { hautFait: 'hf:assidu', palier: 3 },
    aussi: [{ hautFait: 'hf:sans-faute', palier: 3 }],
    ton: 'eclat',
  },
  {
    key: 'lg:citrouille',
    nom: 'La Citrouille',
    legende: 'Creusée une nuit d’Halloween, elle n’a jamais laissé s’éteindre sa bougie.',
    condition: { hautFait: 'saison:halloween', fois: 1 },
    ton: 'eclat',
    saison: 'halloween',
  },
  {
    key: 'lg:sapin',
    nom: 'Le Sapin',
    legende: 'Il a vu passer tous les Noëls, et garde une boule pour chacun.',
    condition: { hautFait: 'saison:noel', fois: 1 },
    ton: 'eclat',
    saison: 'noel',
  },
  {
    key: 'lg:bouquet',
    nom: 'Le Bouquet final',
    legende: 'Minuit sonne, la ville lève les yeux : c’est pour lui que le ciel s’allume.',
    condition: { hautFait: 'saison:nouvel-an', fois: 1 },
    ton: 'eclat',
    saison: 'nouvel-an',
  },
  // Les cinq fêtes du 1er novembre 2026 (`shared/saisons.ts`), à partir de
  // 2027 : ni joker, ni gardien au Cabinet — le quiz du jour et la soirée les
  // ouvrent, rien d'autre.
  {
    key: 'lg:rose',
    nom: 'La Rose',
    legende: 'Offerte un 14 février, elle n’a jamais fané.',
    condition: { hautFait: 'saison:saint-valentin', fois: 1 },
    ton: 'eclat',
    saison: 'saint-valentin',
  },
  {
    key: 'lg:oeuf',
    nom: 'L’Œuf d’or',
    legende: 'Trouvé un matin de Pâques, il n’a jamais voulu éclore.',
    condition: { hautFait: 'saison:paques', fois: 1 },
    ton: 'eclat',
    saison: 'paques',
  },
  {
    key: 'lg:gramophone',
    nom: 'Le Gramophone',
    legende: 'Sorti dans la rue un 21 juin, il n’a plus jamais voulu se taire.',
    condition: { hautFait: 'saison:musique', fois: 1 },
    ton: 'eclat',
    saison: 'musique',
  },
  {
    key: 'lg:coquillage',
    nom: 'Le Coquillage',
    legende: 'Ramassé un 15 août, il chante encore la mer.',
    condition: { hautFait: 'saison:ete', fois: 1 },
    ton: 'eclat',
    saison: 'ete',
  },
  {
    key: 'lg:cartable',
    nom: 'Le Cartable',
    legende: 'Il sent encore la gomme neuve et le premier jour.',
    condition: { hautFait: 'saison:rentree', fois: 1 },
    ton: 'eclat',
    saison: 'rentree',
  },
  // ── Le quiz du jour ──
  {
    key: 'lg:aigle',
    nom: 'L’Aigle aux lauriers',
    legende: 'Trente fois couronné au quiz du jour : le laurier lui a donné des ailes.',
    condition: { hautFait: 'hf:laurier', fois: 30 },
    ton: 'eclat',
  },
  {
    key: 'lg:ouroboros',
    nom: 'L’Ouroboros',
    legende: 'Cent jours d’affilée : le cercle ne s’est jamais brisé.',
    condition: { hautFait: 'hf:infatigable', palier: 3 },
    ton: 'eclat',
  },
  {
    key: 'lg:scarabee',
    nom: 'Le Scarabée solaire',
    legende: 'Chaque matin d’un mois entier, il a poussé le soleil.',
    condition: { hautFait: 'hf:mois-complet', fois: 1 },
    ton: 'eclat',
  },
  {
    key: 'lg:coq',
    nom: 'Le Coq de l’aube',
    legende: 'Vingt fois debout avant tout le monde, le quiz déjà joué.',
    condition: { hautFait: 'hf:leve-tot', fois: 20 },
    ton: 'eclat',
  },
  {
    key: 'lg:chauve-souris',
    nom: 'La Chauve-souris',
    legende: 'Dix fois au dernier métro : elle ne joue qu’à minuit moins le quart.',
    condition: { hautFait: 'hf:dernier-metro', fois: 10 },
    ton: 'ombre',
  },
  // ── La campagne ──
  {
    key: 'lg:salamandre',
    nom: 'La Salamandre',
    legende: 'Une seule vie, et neuf bonnes réponses dans le feu.',
    condition: { hautFait: 'hf:funambule', fois: 1 },
    ton: 'eclat',
  },
  {
    key: 'lg:elephant',
    nom: 'L’Éléphant',
    legende: 'Deux mille bonnes réponses en campagne : une mémoire d’éléphant.',
    condition: { hautFait: 'hf:marathonien', palier: 3 },
    ton: 'eclat',
  },
  {
    key: 'lg:serpent',
    nom: 'Le Serpent à plumes',
    legende: 'Trente marches d’une seule série : il a gravi la pyramide.',
    condition: { hautFait: 'hf:grande-serie', fois: 1 },
    ton: 'eclat',
  },
  // ── Les trois mondes ──
  {
    key: 'lg:chimere',
    nom: 'La Chimère',
    legende: 'Lion en soirée, chèvre au quiz du jour, serpent en campagne : les trois à la fois.',
    condition: {
      toutes: [
        { hautFait: 'hf:podium', palier: 1 },
        { hautFait: 'hf:champion-du-jour', palier: 1 },
        { hautFait: 'hf:alpiniste', palier: 3 },
      ],
    },
    ton: 'eclat',
  },
  {
    key: 'lg:janus',
    nom: 'Janus',
    legende: 'Trois fois roi d’une soirée, trois fois vainqueur du jour : deux visages, une couronne.',
    condition: {
      toutes: [
        { hautFait: 'hf:roi', fois: 3 },
        { hautFait: 'hf:laurier', fois: 3 },
      ],
    },
    ton: 'eclat',
  },
  {
    // Le légendaire des défis de tes cartes (le 1er novembre 2026) : sa seule voie, le Cabinet la range au dixième Or.
    key: LEGENDAIRE_DES_DEFIS,
    nom: 'Le Djinn',
    legende: 'Enfermé sous dix sceaux d’or au Cabinet : il ne sort de sa lampe que pour qui a tenu à l’Or le défi de chacune de ses cartes.',
    condition: { hautFait: cleDuCabinet(LEGENDAIRE_DES_DEFIS), fois: 1 },
    ton: 'eclat',
  },
  {
    // L'avatar en plus du premier Grand Prix (le 19 novembre 2026) : sa seule voie, le Grand Prix la range à qui bat le
    // fantôme ce jour-là (`cleDuPrix`). Ni joker, ni gardien, ni sceau : il ne se gagne qu'une fois, et qu'un jour.
    key: 'lg:pegase',
    nom: 'Pégase',
    legende: 'Un cheval d’étoiles, pour qui a battu un fantôme au Grand Prix.',
    condition: { hautFait: cleDuPrix('lg:pegase'), fois: 1 },
    ton: 'eclat',
    secret: true,
  },
  {
    // Sa version à la personne fêtée, le jour de son Grand Prix : la même voie, rangée chez elle seule.
    key: 'lg:pegase-couronne',
    nom: 'Pégase couronné',
    legende: 'Le cheval d’étoiles de la personne fêtée, le jour de son Grand Prix.',
    condition: { hautFait: cleDuPrix('lg:pegase-couronne'), fois: 1 },
    ton: 'eclat',
    secret: true,
  },
  {
    // Le premier légendaire offert (le 26 novembre 2026), pour un anniversaire : plongée et mythologie nordique. Sa
    // seule voie, celle que le QG range en l'offrant (`cleDuCadeau`). Ni joker, ni gardien, ni sceau.
    key: 'lg:jormungandr',
    nom: 'Jörmungandr',
    legende: 'Le Serpent du monde, enroulé au fond de la mer du Nord. Il ne se gagne pas : il s’offre.',
    condition: { hautFait: cleDuCadeau('lg:jormungandr'), fois: 1 },
    ton: 'eclat',
    secret: true,
    offert: true,
  },
  {
    // Les deux autres essais du même jour, gardés aussi pour des cadeaux (le 26 novembre 2026) : la même voie, chacun la sienne.
    key: 'lg:baleine',
    nom: 'La Baleine runique',
    legende: 'Gravée de runes d’or, elle glisse sous la coque des drakkars. Elle ne se gagne pas : elle s’offre.',
    condition: { hautFait: cleDuCadeau('lg:baleine'), fois: 1 },
    ton: 'eclat',
    secret: true,
    offert: true,
  },
  {
    key: 'lg:drakkar',
    nom: 'Le Dragon du drakkar',
    legende: 'La figure de proue d’un drakkar englouti, réveillée au fond de la mer. Il ne se gagne pas : il s’offre.',
    condition: { hautFait: cleDuCadeau('lg:drakkar'), fois: 1 },
    ton: 'eclat',
    secret: true,
    offert: true,
  },
  {
    // Les légendaires du puits du Sphinx (le 29 novembre 2026) : leur seule voie, que le puits range (`cleDuPuits`) —
    // au palier 250 pour Dédale (100 jusqu'au 30 novembre 2026, avant que le puits n'existe en production), à cinquante
    // énigmes écrites à trois étoiles pour Œdipe, et depuis le 30 novembre 2026 au palier 500 pour Le Minotaure
    // (`shared/puits/gains.ts`). Ni joker, ni gardien, ni sceau ; rangés, jamais dérivés des statistiques à la lecture
    // (invariant 22) : relever un seuil ne reprend rien.
    key: 'lg:dedale',
    nom: 'Dédale',
    legende: 'Deux cent cinquante paliers sous la margelle : il connaît le labyrinthe, c’est lui qui l’a tracé.',
    condition: { hautFait: cleDuPuits('lg:dedale'), fois: 1 },
    ton: 'eclat',
    puits: true,
  },
  {
    key: 'lg:oedipe',
    nom: 'Œdipe',
    legende: 'Cinquante énigmes du puits résolues de la plus belle façon : au Sphinx, il a toujours su répondre.',
    condition: { hautFait: cleDuPuits('lg:oedipe'), fois: 1 },
    ton: 'eclat',
    puits: true,
  },
  {
    // Ce qui attend au cœur du labyrinthe que Dédale a tracé : le légendaire du fond, passé le Magma — la corde la plus
    // dure fait descendre de trois paliers, et plus rien ne se gagnait une fois au-delà du palier 150.
    key: 'lg:minotaure',
    nom: 'Le Minotaure',
    legende: 'Cinq cents paliers sous la margelle, au cœur du labyrinthe : il t’attendait.',
    condition: { hautFait: cleDuPuits('lg:minotaure'), fois: 1 },
    ton: 'eclat',
    puits: true,
  },
  {
    // L'avatar du butin de l'Invasion (le 6 décembre 2026) : la chute du vaisseau-mère, pour qui a mené cinq assauts dans
    // la saison. Sa seule voie, la ligne que l'Invasion range ; ni joker, ni gardien, ni sceau. Une raie de lumière, pas
    // une déesse : la mémoire, Mnémosyne la tient déjà parmi les Divins.
    key: LEGENDAIRE_DE_L_INVASION,
    nom: 'La Mémoire du monde',
    legende: 'Tout ce que les Amnésiens avaient dévoré, rendu au monde : elle l’emporte sur ses ailes, au-dessus de la Terre rallumée.',
    condition: { hautFait: CLE_DE_LA_MEMOIRE, fois: 1 },
    ton: 'eclat',
    secret: true,
    invasion: true,
  },
]))

/** Les légendaires du puits du Sphinx (`Legendaire.puits`), dans l'ordre du catalogue. */
export const LEGENDAIRES_DU_PUITS: readonly string[] = LEGENDAIRES.filter(l => l.puits).map(l => l.key)

/**
 * Les avatars en plus qu'un Grand Prix peut mettre en jeu : les légendaires secrets, dans l'ordre du catalogue — sauf
 * ceux qu'on offre (`offert`) et celui de l'Invasion (`invasion`), qui ne se mettent jamais en jeu.
 */
export const PRIX_DES_GRANDS_PRIX: readonly string[] = LEGENDAIRES.filter(l => l.secret && !l.offert && !l.invasion).map(l => l.key)

/** Les légendaires que l'administrateur peut offrir (`Legendaire.offert`), dans l'ordre du catalogue. */
export const LEGENDAIRES_OFFERTS: readonly string[] = LEGENDAIRES.filter(l => l.offert).map(l => l.key)

/**
 * Les légendaires qu'un profil voit dans l'album, la loge et tout ce qui dit
 * « à gagner » : tous, sauf les secrets qu'il n'a pas — un avatar de Grand
 * Prix ne se gagne plus une fois son jour passé, et ne se promet à personne —
 * et ceux du puits du Sphinx, tant que le puits ne se montre pas à lui
 * (`puitsMontre`, que le serveur dit : `ProfileStore.puitsMontreA`) : une
 * surprise, comme ses fonds de carte. Faux ou absent, il n'y en a pas ; ceux
 * qu'il a se montrent toujours.
 */
export function legendairesVisibles(siens: Iterable<string>, puitsMontre?: boolean): Legendaire[] {
  const a = new Set(siens)
  return LEGENDAIRES.filter(l => (!l.secret || a.has(l.key)) && (!l.puits || puitsMontre || a.has(l.key)))
}

const PAR_CLE = new Map(LEGENDAIRES.map(l => [l.key, l]))

/** Le légendaire derrière une clé rangée par l'Expédition (`expedition:kraken`), s'il en est une. */
export function legendaireDeLExpedition(cle: string): Legendaire | undefined {
  return cle.startsWith('expedition:') ? PAR_CLE.get(`lg:${cle.slice('expedition:'.length)}`) : undefined
}

/** Le gardien derrière une clé rangée par le Cabinet (`cabinet:phenix`), s'il en est un — jamais un de saison, qui n'en a pas. */
export function legendaireDuCabinet(cle: string): Legendaire | undefined {
  const l = cle.startsWith('cabinet:') ? PAR_CLE.get(`lg:${cle.slice('cabinet:'.length)}`) : undefined
  return l && LEGENDAIRES_DU_CABINET.includes(l.key) ? l : undefined
}

export function legendaire(key: unknown): Legendaire | undefined {
  return typeof key === 'string' ? PAR_CLE.get(key) : undefined
}

/** Toutes les voies d'un légendaire, la première d'abord. */
export function voiesDe(l: Legendaire): readonly Condition[] {
  return l.aussi ? [l.condition, ...l.aussi] : [l.condition]
}

/**
 * Les voies qu'on montre : toutes — sauf celle de l'Expédition, qui ne se
 * propose plus jamais (le mode a laissé place au Cabinet le 31 octobre 2026,
 * et son code a quitté le dépôt le 16 novembre : on ne garde plus de gardien
 * au bout d'une expédition qu'on ne peut plus commencer), et celle du Cabinet
 * quand il est fermé en production (`CABINET_EN_PRODUCTION`, ouvert depuis le
 * 31 octobre 2026 : elle se dit donc partout) : l'album mènerait à une page
 * qui n'y répond pas. Un drapeau du code ne sait pas la préproduction, qui la
 * taisait aussi jusqu'à l'ouverture. Tue, une voie compte quand même : qui a
 * gardé ou gagne un légendaire l'a (`legendairesDebloques`, invariant 22).
 * `cabinet` force son drapeau, pour lire l'album sous l'un et l'autre.
 */
export function voiesMontrees(l: Legendaire, cabinet: boolean = CABINET_EN_PRODUCTION): readonly Condition[] {
  return voiesDe(l).filter(v => !estUneVoieDExpedition(v) && (cabinet || !estUneVoieDuCabinet(v)))
}

/** Le haut fait de sa première voie, si elle n'en demande qu'un : ce qu'une ligne en dit d'un mot. Null pour la Chimère. */
export function hautFaitPrincipal(l: Legendaire): string | null {
  return 'toutes' in l.condition ? null : l.condition.hautFait
}

/** Les conditions simples d'une voie : elle-même, ou chacune de celles qu'elle demande à la fois. */
export function partiesDe(c: Condition): readonly SimpleCondition[] {
  return 'toutes' in c ? c.toutes : [c]
}

/**
 * Où en est un profil sur une condition : combien il a, combien il faut.
 * `recompenses` compte ses hauts faits rangés — une clé par haut fait qui se
 * regagne (le nombre de soirées, de jours ou de séries où il l'a décroché),
 * une par palier atteint. Une condition qui en demande plusieurs compte
 * celles qui sont tenues : « 2 sur 3 ».
 */
export function progresSur(c: Condition, recompenses: ReadonlyMap<string, number>): { acquis: number; requis: number } {
  if ('toutes' in c) {
    return { acquis: c.toutes.filter(p => conditionTenue(p, recompenses)).length, requis: c.toutes.length }
  }
  if ('fois' in c) return { acquis: Math.min(c.fois, recompenses.get(c.hautFait) ?? 0), requis: c.fois }
  let atteint = 0
  for (let p = 1; p <= 3; p++) if ((recompenses.get(clePalier(c.hautFait, p)) ?? 0) > 0) atteint = p
  return { acquis: Math.min(c.palier, atteint), requis: c.palier }
}

/**
 * Où en est un profil sur un légendaire, avec la règle du jour — sur la
 * plus avancée de ses voies, s'il en a plusieurs.
 */
export function progresVers(l: Legendaire, recompenses: ReadonlyMap<string, number>): { acquis: number; requis: number } {
  return voieLaPlusAvancee(l, recompenses).progres
}

/** Sa voie la plus avancée vers ce légendaire, et où il en est : la première, à égalité. */
export function voieLaPlusAvancee(
  l: Legendaire,
  recompenses: ReadonlyMap<string, number>,
): { voie: Condition; progres: { acquis: number; requis: number } } {
  let meilleure = { voie: l.condition, progres: progresSur(l.condition, recompenses) }
  for (const voie of l.aussi ?? []) {
    const progres = progresSur(voie, recompenses)
    if (progres.acquis / progres.requis > meilleure.progres.acquis / meilleure.progres.requis) meilleure = { voie, progres }
  }
  return meilleure
}

/** Cette condition est-elle remplie ? */
export function conditionTenue(c: Condition, recompenses: ReadonlyMap<string, number>): boolean {
  if ('toutes' in c) return c.toutes.every(p => conditionTenue(p, recompenses))
  const { acquis, requis } = progresSur(c, recompenses)
  return acquis >= requis
}

/**
 * Le nom d'une voie d'un légendaire : le haut fait qu'elle demande, ou ceux
 * qu'elle demande à la fois (`hf:roi+hf:laurier`, Janus). Aucun légendaire
 * n'a deux voies du même nom.
 */
export const cleDeLaVoie = (c: Condition): string =>
  partiesDe(c)
    .map(p => p.hautFait)
    .join('+')

/**
 * Par où il a eu ce légendaire : le nom de chaque voie qu'il tient — toutes,
 * s'il en tient plusieurs : rien ne dit laquelle est venue la première. Vide
 * pour qui l'a gardé d'une règle durcie depuis (`acquis`, invariant 22).
 * L'Expédition s'y dit aussi, que `voiesMontrees` tait.
 */
export function voiesTenues(l: Legendaire, recompenses: ReadonlyMap<string, number>): string[] {
  return voiesDe(l)
    .filter(v => conditionTenue(v, recompenses))
    .map(cleDeLaVoie)
}

/**
 * Les légendaires que ces récompenses, tout juste tombées, viennent
 * d'ouvrir : ceux qu'il a, et qu'il n'aurait pas sans elles. Le Sphinx, au
 * centième jour ou au dixième sans-faute — mais pas une seconde fois quand
 * l'autre voie l'avait déjà ouvert. La page du quiz du jour et la fin d'une
 * série le fêtent, comme la fin de soirée les siens. Une clé tombée compte
 * pour une fois : le dixième Éclair du jour ouvre le Tigre, pas le neuvième.
 */
export function legendairesOuvertsPar(
  tombes: readonly string[],
  recompenses: ReadonlyMap<string, number>,
  acquis?: ReadonlyMap<string, Condition>,
): string[] {
  if (tombes.length === 0) return []
  const avant = new Map(recompenses)
  for (const cle of tombes) {
    const n = (avant.get(cle) ?? 0) - 1
    if (n > 0) avant.set(cle, n)
    else avant.delete(cle)
  }
  const deja = new Set(legendairesDebloques(avant, acquis))
  return legendairesDebloques(recompenses, acquis).filter(cle => !deja.has(cle))
}

/**
 * Ce qui éclate quand l'Éclat tombe sur un profil : le légendaire ou le
 * portrait d'une branche qu'il porte, s'il en porte un — il prend sa version
 * rare —, ou la forme de compagnon qu'il porte — sa gemme l'annonce, à
 * toutes ses formes (`clesQuiBrillent`) —, son emoji sinon. Chaque écran
 * demande si c'est elle qui brille, et le serveur tire l'Éclat sur elle —
 * sauf quand il part en réserve d'office (`eclatEnReserveDOffice`) : sous un
 * Divin, la cible reste l'emoji pour qui regarde.
 */
export function cibleEclat(porte: string | null | undefined, emoji: string): string {
  return porte && (legendaire(porte) || portrait(porte) || formeDeCompagnon(porte)) ? porte : emoji
}

/**
 * L'Éclat tiré sur ce qu'il porte n'y éclate pas, il part en réserve, que le
 * joueur pose où il veut (le choix du propriétaire du 24 novembre 2026) :
 * sous un Divin, qui n'éclate jamais — l'emoji caché dessous brillait sans
 * que personne le voie —, et sur l'avatar par défaut, qu'il n'a pas choisi
 * (un compte d'avant, un emoji de collection redescendu ; la loge ne le
 * propose pas, et la réserve ne se dépense pas sur lui). Une seule règle : le
 * tirage (`ProfileStore.cibleEclatDe`), l'aperçu de la boutique
 * (`avatarQuiEclate`) et la carte de fin (`EclatTombe`) la lisent.
 */
export function eclatEnReserveDOffice(porte: string | null | undefined, emoji: string): boolean {
  return !!divin(porte) || cibleEclat(porte, emoji) === DEFAULT_AVATAR
}

// ── Le sceau ───────────────────────────────────────────────────────────────
//
// Le Cabinet donne un légendaire au bout de chaque traversée gagnée, choisi
// parmi les gardiens qui lui manquent : la Comète, l'Ouroboros, la Chimère s'y
// gagnaient en quelques heures, et leur voie d'origine — quatre cents réflexes,
// cent jours d'affilée — ne valait plus rien une fois le légendaire en main
// (le retour du propriétaire du 9 novembre 2026, `retours/2026-11-09/`). Le
// Cabinet garde ce qu'il promet : le légendaire, qu'on porte tel quel. Sa voie
// d'origine donne en plus son sceau, l'étoile du zénith, que toute la salle
// voit (la planche validée le même jour). Une dérivation des récompenses
// rangées, comme le légendaire lui-même : qui tenait déjà sa voie a son sceau
// dès le premier jour, et rien n'est repris à personne.

/** Une voie de raccourci : un gardien vaincu au Cabinet, ou gardé au bout de l'Expédition. */
const estUnRaccourci = (c: Condition): boolean => estUneVoieDuCabinet(c) || estUneVoieDExpedition(c)

/**
 * Un légendaire qui peut porter un sceau : un raccourci le donne aussi. Pas
 * ceux qui n'ont qu'une voie — la Licorne, l'Aigle, le Djinn : il n'y a rien à
 * distinguer — ni ceux de saison, dont le Cabinet range la condition même
 * (`saison:halloween`) : la voie d'origine et le raccourci s'y confondent.
 */
export function estScellable(l: Legendaire): boolean {
  return !l.saison && voiesDe(l).some(estUnRaccourci) && voiesDe(l).some(v => !estUnRaccourci(v))
}

/** Ses voies d'origine : toutes, sauf les raccourcis. Ce que son sceau demande — l'une d'elles suffit. */
export function voiesDuSceau(l: Legendaire): readonly Condition[] {
  return estScellable(l) ? voiesDe(l).filter(v => !estUnRaccourci(v)) : []
}

/**
 * Les légendaires scellés d'un profil : il les a, et il en tient une voie
 * d'origine — celle du jour, ou la règle sous laquelle il l'avait gagné avant
 * qu'elle se durcisse (`acquis`, invariant 22), si ce n'était pas un raccourci.
 */
export function legendairesScelles(recompenses: ReadonlyMap<string, number>, acquis?: ReadonlyMap<string, Condition>): string[] {
  return LEGENDAIRES.filter(l => estScelle(l.key, recompenses, acquis)).map(l => l.key)
}

/** Ce légendaire est-il scellé pour ce profil ? */
export function estScelle(cle: string, recompenses: ReadonlyMap<string, number>, acquis?: ReadonlyMap<string, Condition>): boolean {
  const l = legendaire(cle)
  if (!l || !estScellable(l)) return false
  if (voiesDuSceau(l).some(v => conditionTenue(v, recompenses))) return true
  const avant = acquis?.get(cle)
  return !!avant && !estUnRaccourci(avant) && conditionTenue(avant, recompenses)
}

/**
 * Un Éclat tombé sur un avatar qui avait déjà éclaté ne se perd plus : il
 * attend en réserve, et se dépense sur n'importe quel avatar qu'on a et qui
 * n'a pas éclaté. Il vit dans `profile_eclats` sous une clé à part, que la
 * dépense remplace par l'avatar choisi : il garde ainsi la soirée, le jour ou
 * la semaine où il est tombé, et suit leur sort (un essai effacé le reprend).
 */
export const PREFIXE_DE_LA_RESERVE = 'reserve:'

/** Le nom sous lequel se range un Éclat offert par l'administrateur : ni soirée, ni jour, ni semaine. */
export const PREFIXE_DES_DONS_D_ECLAT = '#don:'

/**
 * Le nom sous lequel se range un Éclat acheté en boutique
 * (`PRIX_D_UN_ECLAT`) : ni soirée, ni jour, ni semaine — rien ne le reprend
 * en passant, et le QG ne le compte pas parmi les Éclats tirés.
 */
export const PREFIXE_DES_ACHATS_D_ECLAT = '#achat:'

export function estEnReserve(cle: string): boolean {
  return cle.startsWith(PREFIXE_DE_LA_RESERVE)
}

/**
 * Les légendaires qu'un profil a débloqués : ceux dont il remplit la règle
 * du jour, et ceux qu'il avait gagnés avant qu'elle se durcisse.
 *
 * `acquis` retient, pour chacun de ceux-là, la règle sous laquelle il
 * l'avait : il le garde tant qu'elle tient. Durcir un seuil ne reprend donc
 * rien à personne — mais une soirée retirée de l'historique (essai effacé,
 * soirée supprimée) emporte encore ce qu'elle avait fait tomber, comme avant.
 */
export function legendairesDebloques(
  recompenses: ReadonlyMap<string, number>,
  acquis?: ReadonlyMap<string, Condition>,
): string[] {
  return LEGENDAIRES.filter(l => {
    if (voiesDe(l).some(v => conditionTenue(v, recompenses))) return true
    const avant = acquis?.get(l.key)
    return !!avant && conditionTenue(avant, recompenses)
  }).map(l => l.key)
}
