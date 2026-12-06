// Les fonds de carte : ce qu'on voit derrière sa carte quand quelqu'un touche
// son nom. Rien d'autre ne change — ni l'écran commun, ni les classements :
// c'est la carte qu'on ouvre qui change d'allure.
//
// Sept, qui se gagnent sur la durée : la Nuit étoilée à trente jours de
// quiz du jour, l'Aurore boréale au niveau 20, le Kintsugi à dix victoires au
// quiz du jour, le Grand théâtre à vingt-cinq soirées (L'Habitué · Or), le
// Cabinet de curiosités au troisième palier de maître des sentiers du savoir
// (`shared/sentiers.ts` — un palier de maître ne se perd jamais), et deux
// fonds peints, le 5 octobre 2026 : le Triomphe pour un champion du mois, le
// Cadran solaire pour L'Élite · Argent (`shared/jour.ts`, `hf:elite`). Un
// cosmétique : ils ne rapportent rien, et celui qu'on ne mérite plus — une
// soirée retirée de l'historique fait redescendre sous le niveau 20 — cesse
// de se voir sans que rien ne soit réécrit, comme un titre (`fondPorte`).
//
// Et six du trésor, le 14 octobre 2026, peints (`server/scripts/anime/decors.ts`) :
// introuvables en boutique, ils ne sortent que du coffre de la semaine
// (`shared/coffre.ts`), chacun à sa rareté — tirés une fois, ils restent à
// lui (`profile_coffres`), sans règle à relire.
//
// Et ceux du puits du Sphinx : quatre le 29 novembre 2026, dessinés en CSS, puis, le 30, un par
// strate, peints (`server/scripts/anime/decors.ts`), Les Profondeurs dessinées de la profondeur
// même (`fondDesProfondeurs`) et le Sanctuaire du Sphinx, à qui referme son livre. Ils s'ouvrent à
// la profondeur (`PALIERS_DES_FONDS_DU_PUITS`) ou à l'exploit (`EXPLOIT_DU_SANCTUAIRE`), relus à
// chaque affichage comme un titre, et restent une surprise — `fondsMontres` les tait à qui le
// puits est scellé et n'a rien fait.
//
// Et douze des savoirs, le 15 octobre 2026, peints aussi : un par catégorie
// de questions, les seuls qui s'achètent (`PRIX_D_UN_FOND`) — la boutique
// n'avait rien pour la carte, et les missions du jour font entrer bien plus
// de confettis qu'avant. Achetés, ils restent à lui (`profile_fonds`) ; ni
// une piste ni le coffre ne les donnent, et le trésor ne se vend pas.
//
// Et celui de l'Invasion, le 6 décembre 2026, peint : La Terre rallumée, le
// premier butin d'une saison (`shared/invasion.ts`), à qui a mené cinq
// assauts quand le serveur reprend son septième territoire — sa ligne rangée
// (`CLE_DE_LA_TERRE`) ne se reprend jamais. Tu à qui ne l'a pas
// (`fondsMontres`) : rien de plus dans la collection.

import type { Rarete } from './badges'
import type { Categorie } from './categories'
import { titresDeChampion } from './jour'

export type CleDeFond =
  | 'nuit'
  | 'aurore'
  | 'kintsugi'
  | 'theatre'
  | 'cabinet'
  | 'triomphe'
  | 'cadran'
  | 'voie-lactee'
  | 'lanternes'
  | 'abysses'
  | 'bibliotheque'
  | 'dragon'
  | 'cite-celeste'
  | 'musee'
  | 'egypte'
  | 'navigateurs'
  | 'foudre'
  | 'savane'
  | 'salle-obscure'
  | 'jazz'
  | 'vitrail'
  | 'terre-battue'
  | 'epices'
  | 'table-de-jeux'
  | 'annees-folles'
  | 'margelle'
  | 'calcaire'
  | 'descente'
  | 'nappe'
  | 'labyrinthe'
  | 'obsidienne'
  | 'magma'
  | 'sans-fond'
  | 'profondeurs'
  | 'sanctuaire'
  | 'terre-rallumee'

export interface Fond {
  key: CleDeFond
  nom: string
  /** Ce qu'il faut, en quelques mots : « 30 jours de quiz du jour ». */
  regle: string
  /** Un fond du trésor : sa rareté au coffre de la semaine. Il ne se gagne pas autrement. */
  tresor?: Rarete
  /** Un fond des savoirs : la catégorie qu'il habille. Il s'achète en boutique (`PRIX_D_UN_FOND`), et rien d'autre ne le donne. */
  savoir?: Categorie
  /**
   * Un fond du puits du Sphinx, et ce qui l'ouvre : le palier (la profondeur, `StatsDuPuits.profondeur`) où il tombe,
   * ou l'exploit du puits qui le donne (le Sanctuaire). Il ne se gagne qu'au puits, et rien ne le nomme à qui n'y a
   * rien fait (`fondsMontres`).
   */
  puits?: { palier: number } | { exploit: string }
  /**
   * Le fond du butin de l'Invasion : il ne se gagne que par sa ligne rangée (`CLE_DE_LA_TERRE`), et rien ne le nomme
   * à qui ne l'a pas (`fondsMontres`) — ni règle à lire, ni silhouette : la saison est passée, ou se gagne ensemble.
   */
  invasion?: true
}

/**
 * La ligne que l'Invasion range au premier palier de son butin (`CLES_DU_BUTIN.fond`, `shared/invasion.ts`) :
 * recopiée ici pour ne rien importer de la carte, et comparée par `invasion-regles.test.ts`.
 */
export const CLE_DE_LA_TERRE = 'invasion:terre'

/**
 * Les paliers du puits qui ouvrent un fond de carte — un choix de produit (« plusieurs fonds de carte à différents
 * paliers », le propriétaire, le 29 novembre 2026), dans `docs/reference/baremes.md`.
 *
 * Changer l'un d'eux : un fond ne se retient pas, il se relit à chaque affichage (`fondsOuverts`, `fondPorte`) — un
 * palier relevé reprendrait donc le fond à qui le porte ou l'a déjà, et sa profondeur ne le lui rendrait plus.
 * Relever un palier demande d'abord de retenir ce que chacun avait (une entrée de plus à un registre à la manière de
 * `DURCISSEMENTS`) ; l'abaisser n'ôte rien à personne.
 *
 * Relevés le 30 novembre 2026, avant que le puits n'existe en production (`PUITS_EN_PRODUCTION`) : ils étaient à 10, 25,
 * 60 et 150, et la corde la plus dure fait descendre de trois paliers — le dernier tombait en cinquante cordes, puis
 * plus rien. Ils se posent depuis à l'entrée d'une strate (`strateDeRang`, `puits-recompenses.test.ts`) : l'Argile, le
 * Granite, la huitième ; La Margelle reste au palier 10, le premier cadeau du premier soir. Le même jour, peints, un
 * par strate (« des fonds de cartes supplémentaires et plus jolis […] en récompense pour le puits », le propriétaire) :
 * le Calcaire, la Nappe, l'Obsidienne et le Magma à l'entrée de la leur, et Les Profondeurs à la neuvième, la première
 * qui n'a plus de nom — le seul qui change encore en descendant (`fondDesProfondeurs`).
 */
export const PALIERS_DES_FONDS_DU_PUITS = {
  margelle: 10,
  calcaire: 25,
  descente: 50,
  nappe: 100,
  labyrinthe: 150,
  obsidienne: 250,
  magma: 350,
  'sans-fond': 500,
  profondeurs: 650,
} as const

/**
 * L'exploit qui ouvre le Sanctuaire du Sphinx : Le Livre refermé — toutes les énigmes écrites résolues sans avoir vu
 * leur solution (`EXPLOIT_DU_LIVRE`, `shared/puits/gains.ts` ; recopié ici pour ne rien importer du puits, et comparé
 * par `puits-fonds.test.ts`). Le but de fin des énigmes : la salle où le Sphinx les garde. Rangé, un exploit ne se
 * reprend pas : le fond reste à lui.
 */
export const EXPLOIT_DU_SANCTUAIRE = 'hf:livre-referme'

/**
 * Le prix d'un fond des savoirs, le même pour les douze : on choisit celui
 * de sa catégorie, pas une rareté. Celui d'un thème peu commun — un fond ne
 * se voit qu'à qui ouvre sa carte, un thème habille tout le téléphone.
 */
export const PRIX_D_UN_FOND = 250

/** Ce que demande un fond des savoirs, dans une phrase : « Ce fond se gagne d'abord : 250 confettis en boutique ». */
const EN_BOUTIQUE = `${PRIX_D_UN_FOND} confettis en boutique`

/** Un fond du puits qui tombe à un palier : sa règle le dit, son palier vient de `PALIERS_DES_FONDS_DU_PUITS`. */
function auPalier(key: keyof typeof PALIERS_DES_FONDS_DU_PUITS, nom: string): Fond {
  const palier = PALIERS_DES_FONDS_DU_PUITS[key]
  return { key, nom, regle: `le palier ${palier} du puits du Sphinx`, puits: { palier } }
}

export const FONDS: readonly Fond[] = [
  { key: 'nuit', nom: 'Nuit étoilée', regle: '30 jours de quiz du jour' },
  { key: 'aurore', nom: 'Aurore boréale', regle: 'le niveau 20' },
  { key: 'kintsugi', nom: 'Kintsugi', regle: '10 victoires au quiz du jour' },
  { key: 'theatre', nom: 'Grand théâtre', regle: '25 soirées (L’Habitué · Or)' },
  { key: 'cabinet', nom: 'Cabinet de curiosités', regle: '3 paliers de maître des sentiers' },
  { key: 'triomphe', nom: 'Le Triomphe', regle: 'Champion du mois au quiz du jour' },
  { key: 'cadran', nom: 'Le Cadran solaire', regle: '50 jours dans le premier quart du quiz du jour (L’Élite · Argent)' },
  // Les douze des savoirs, dans l'ordre des catégories.
  { key: 'musee', nom: 'Le Musée de nuit', regle: EN_BOUTIQUE, savoir: 'Culture générale' },
  { key: 'egypte', nom: 'Le Temple d’Égypte', regle: EN_BOUTIQUE, savoir: 'Histoire' },
  { key: 'navigateurs', nom: 'La Carte des navigateurs', regle: EN_BOUTIQUE, savoir: 'Géographie' },
  { key: 'foudre', nom: 'Le Laboratoire de la foudre', regle: EN_BOUTIQUE, savoir: 'Sciences' },
  { key: 'savane', nom: 'La Savane au crépuscule', regle: EN_BOUTIQUE, savoir: 'Nature' },
  { key: 'salle-obscure', nom: 'La Salle obscure', regle: EN_BOUTIQUE, savoir: 'Cinéma & séries' },
  { key: 'jazz', nom: 'Le Club de jazz', regle: EN_BOUTIQUE, savoir: 'Musique' },
  { key: 'vitrail', nom: 'Le Vitrail', regle: EN_BOUTIQUE, savoir: 'Arts & lettres' },
  { key: 'terre-battue', nom: 'La Terre battue', regle: EN_BOUTIQUE, savoir: 'Sport' },
  { key: 'epices', nom: 'Le Marché aux épices', regle: EN_BOUTIQUE, savoir: 'Cuisine' },
  { key: 'table-de-jeux', nom: 'La Table de jeux', regle: EN_BOUTIQUE, savoir: 'Jeux & pop culture' },
  { key: 'annees-folles', nom: 'Les Années folles', regle: EN_BOUTIQUE, savoir: 'Autour de la fête' },
  // Ceux du puits du Sphinx, du moins profond au plus profond, puis celui de son exploit.
  auPalier('margelle', 'La Margelle'),
  auPalier('calcaire', 'La Grotte calcaire'),
  auPalier('descente', 'La Descente'),
  auPalier('nappe', 'La Nappe'),
  auPalier('labyrinthe', 'Le Labyrinthe'),
  auPalier('obsidienne', 'L’Obsidienne'),
  auPalier('magma', 'Le Magma'),
  auPalier('sans-fond', 'Sans fond'),
  auPalier('profondeurs', 'Les Profondeurs'),
  { key: 'sanctuaire', nom: 'Le Sanctuaire du Sphinx', regle: 'Le Livre refermé, au puits du Sphinx', puits: { exploit: EXPLOIT_DU_SANCTUAIRE } },
  { key: 'voie-lactee', nom: 'La Voie lactée', regle: 'un coffre de la semaine', tresor: 'rare' },
  { key: 'lanternes', nom: 'Le Jardin des lanternes', regle: 'un coffre de la semaine', tresor: 'rare' },
  { key: 'abysses', nom: 'Les Abysses', regle: 'un coffre de la semaine', tresor: 'epique' },
  { key: 'bibliotheque', nom: 'La Bibliothèque enchantée', regle: 'un coffre de la semaine', tresor: 'epique' },
  { key: 'dragon', nom: 'Le Dragon d’or', regle: 'un coffre de la semaine', tresor: 'legendaire' },
  { key: 'cite-celeste', nom: 'La Cité céleste', regle: 'un coffre de la semaine', tresor: 'legendaire' },
  { key: 'terre-rallumee', nom: 'La Terre rallumée', regle: 'le premier butin de l’Invasion, pour qui a mené cinq assauts', invasion: true },
]

/** Les fonds du trésor : ceux qui ne sortent que du coffre de la semaine. */
export const FONDS_DU_TRESOR: readonly Fond[] = FONDS.filter(f => f.tresor)

/** Les fonds des savoirs : ceux que la boutique vend, un par catégorie. */
export const FONDS_EN_BOUTIQUE: readonly Fond[] = FONDS.filter(f => f.savoir)

/** Les fonds du puits : ceux que seul le puits ouvre, sa profondeur ou son exploit. */
export const FONDS_DU_PUITS: readonly Fond[] = FONDS.filter(f => f.puits !== undefined)

/**
 * Les fonds qu'un joueur peut voir nommés ou comptés : tout le catalogue, moins ceux du puits tant que le puits reste
 * une surprise pour lui (`puitsMontre` faux : scellé et jamais joué, ou absent comme en production), et moins celui
 * de l'Invasion, qu'il n'a pas (`Fond.invasion` : rien de plus dans la collection). Un fond du puits ou de l'Invasion
 * qu'il possède se montre toujours. Une seule porte pour la loge, la collection, l'album du style : la surprise ne
 * tient que si personne n'énumère `FONDS` de son côté.
 */
export function fondsMontres(possedes: readonly string[] | undefined, puitsMontre: boolean | undefined): readonly Fond[] {
  const aLui = (f: Fond) => possedes?.includes(f.key) ?? false
  return FONDS.filter(f => (!f.invasion || aLui(f)) && (puitsMontre || f.puits === undefined || aLui(f)))
}

/** Les paliers de maître qu'il faut pour le Cabinet de curiosités. */
export const MAITRES_DU_CABINET = 3

/** Ce qu'il faut savoir d'un profil pour ses fonds. */
export interface CeQuOuvreUnFond {
  niveau: number
  jour: { joues: number; victoires: number }
  /**
   * Ses récompenses rangées : le Grand théâtre suit L'Habitué · Or, le Triomphe un titre de champion du mois, le Cadran
   * solaire L'Élite · Argent, le Sanctuaire du Sphinx Le Livre refermé.
   */
  recompenses: ReadonlyMap<string, number>
  /** Les sentiers dont il est maître (`maitresDe`) : le Cabinet de curiosités. Aucun s'il n'est pas dit. */
  maitres?: number
  /** Ce que ses coffres lui ont donné (`fond:dragon`, `ProfileStore.tresorsOf`) : les fonds du trésor. Aucun s'il n'est pas dit. */
  tresors?: ReadonlySet<string>
  /** Les fonds des savoirs qu'il a achetés (`ProfileStore.fondsAchetesOf`). Aucun s'il n'est pas dit. */
  achetes?: ReadonlySet<string>
  /** Sa profondeur au puits du Sphinx (`StatsDuPuits.profondeur`) : les fonds du puits. Aucune s'il n'est pas dit. */
  puits?: number
}

/** Un fond du puits est à lui dès qu'il a descendu jusqu'à son palier. */
const auPuits = (cle: keyof typeof PALIERS_DES_FONDS_DU_PUITS) => (c: CeQuOuvreUnFond) => (c.puits ?? 0) >= PALIERS_DES_FONDS_DU_PUITS[cle]

/** Un fond du trésor est à lui quand un de ses coffres le lui a donné. */
const duTresor = (cle: CleDeFond) => (c: CeQuOuvreUnFond) => c.tresors?.has(`fond:${cle}`) ?? false

/** Un fond des savoirs est à lui quand il l'a acheté. */
const achete = (cle: CleDeFond) => (c: CeQuOuvreUnFond) => c.achetes?.has(cle) ?? false

const REGLES: Record<CleDeFond, (c: CeQuOuvreUnFond) => boolean> = {
  nuit: c => c.jour.joues >= 30,
  aurore: c => c.niveau >= 20,
  kintsugi: c => c.jour.victoires >= 10,
  theatre: c => (c.recompenses.get('hf:habitue:3') ?? 0) > 0,
  cabinet: c => (c.maitres ?? 0) >= MAITRES_DU_CABINET,
  triomphe: c => titresDeChampion(c.recompenses).length > 0,
  cadran: c => (c.recompenses.get('hf:elite:2') ?? 0) > 0,
  musee: achete('musee'),
  egypte: achete('egypte'),
  navigateurs: achete('navigateurs'),
  foudre: achete('foudre'),
  savane: achete('savane'),
  'salle-obscure': achete('salle-obscure'),
  jazz: achete('jazz'),
  vitrail: achete('vitrail'),
  'terre-battue': achete('terre-battue'),
  epices: achete('epices'),
  'table-de-jeux': achete('table-de-jeux'),
  'annees-folles': achete('annees-folles'),
  margelle: auPuits('margelle'),
  calcaire: auPuits('calcaire'),
  descente: auPuits('descente'),
  nappe: auPuits('nappe'),
  labyrinthe: auPuits('labyrinthe'),
  obsidienne: auPuits('obsidienne'),
  magma: auPuits('magma'),
  'sans-fond': auPuits('sans-fond'),
  profondeurs: auPuits('profondeurs'),
  // Un exploit rangé ne se reprend pas : le Sanctuaire reste à lui, même si une énigme de plus rouvre le livre.
  sanctuaire: c => (c.recompenses.get(EXPLOIT_DU_SANCTUAIRE) ?? 0) > 0,
  'voie-lactee': duTresor('voie-lactee'),
  lanternes: duTresor('lanternes'),
  abysses: duTresor('abysses'),
  bibliotheque: duTresor('bibliotheque'),
  dragon: duTresor('dragon'),
  'cite-celeste': duTresor('cite-celeste'),
  // Rangée, la ligne de l'Invasion ne se reprend pas : le fond reste à lui.
  'terre-rallumee': c => (c.recompenses.get(CLE_DE_LA_TERRE) ?? 0) > 0,
}

export function fond(key: unknown): Fond | undefined {
  return FONDS.find(f => f.key === key)
}

/** Les fonds qu'il peut porter, dans l'ordre du catalogue. */
export function fondsOuverts(c: CeQuOuvreUnFond): CleDeFond[] {
  return FONDS.filter(f => REGLES[f.key](c)).map(f => f.key)
}
