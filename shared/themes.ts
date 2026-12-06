// Les thèmes : ce qui habille toutes les pages d'un profil, là où il est
// connecté — la soirée, sa page, ses quiz, son compte, le quiz du jour, le
// souvenir… —, jamais l'écran commun, que la salle regarde : l'animateur qui
// en a gagné un y anime en Velours ou en Ivoire. Le thème suit la personne
// (le choix du 4 octobre 2026), et l'invité sans profil joue en Velours.
//
// Deux sont offerts à tous ; les autres s'achètent en confettis, rangés à
// l'échelle de rareté de l'étagère (`shared/badges.ts`), du Commun au
// Légendaire — sauf huit, qu'aucune boutique ne vend : Le Signal, le butin de
// l'Invasion (`CLE_DU_SIGNAL`) ; les deux du puits du
// Sphinx, à ses paliers (plus bas, `PALIERS_DES_THEMES_DU_PUITS`) ; Babel, au douzième
// palier de maître des sentiers du savoir ; L'Horloge astronomique, à la
// cinquantième victoire au quiz du jour ; Le Ciel du jour, à trente jours
// d'affilée ; Les Très Riches Heures, aux douze pages du calendrier ; Le
// Sommet, à une série de vingt en campagne (`gagne`). Ces cinq-là sont
// peints : leur décor est une illustration, chargée avec leur feuille.
// Ici, la rareté ne se mesure pas : elle se décrète, avec le prix.
// Un cosmétique : aucun ne change un point de quiz (invariant 8). Acheté, un
// thème se garde : une soirée effacée peut faire passer le solde sous zéro,
// elle ne reprend jamais ce qu'il a payé.
//
// L'habillage vit côté client (`client/src/themes/<clé>.css`, chargée à la
// demande) ; ici, le catalogue, les prix, les saisons et la règle des
// confettis, purs et partagés.

import { NOM_RARETE, type Rarete } from './badges'
import { SAISONS, type CleDeSaison } from './saisons'
import { pagesOuvertes, PAGES } from './calendrier'
import { soireeQuiCompte, type GainSoiree, type ReleveSoiree } from './profil'
import { formatNumber } from './typographie'
import type { CompagnonAcquis } from './compagnons'
import type { Envie } from './envie'

export type RareteDeTheme = 'offert' | Rarete

/**
 * Le prix de chaque rareté, en confettis. Un habitué — une soirée par mois,
 * le quiz du jour presque chaque jour — en gagne quelque 200 par mois : le
 * premier thème en trois semaines, un Légendaire en cinq mois. Des prix à
 * mesurer sur les vraies données, comme les seuils des légendaires.
 */
export const PRIX_DES_THEMES: Record<RareteDeTheme, number> = {
  offert: 0,
  commune: 150,
  peucommune: 250,
  rare: 400,
  epique: 650,
  legendaire: 1000,
}

export const NOM_DE_RARETE: Record<RareteDeTheme, string> = { offert: 'Offert', ...NOM_RARETE }

/** Les raretés, de l'offert au Légendaire : l'ordre de la boutique. */
export const RARETES_DE_THEME: readonly RareteDeTheme[] = ['offert', 'commune', 'peucommune', 'rare', 'epique', 'legendaire']

/** La période où un thème de saison est en boutique, bornes comprises, en mois et jour de Paris. */
export interface PeriodeDeBoutique {
  debut: [number, number]
  fin: [number, number]
  /** En toutes lettres : « du 25 octobre au 1er novembre ». */
  periode: string
}

export interface Theme {
  key: string
  nom: string
  rarete: RareteDeTheme
  /** Une phrase : ce qu'on voit. */
  humeur: string
  /** Un fond clair : le téléphone l'annonce à son navigateur (`color-scheme`). */
  clair: boolean
  /** En boutique pendant sa saison seulement. Acheté, il se garde toute l'année. */
  saison?: PeriodeDeBoutique
  /**
   * Il ne se vend pas : il se gagne — ce qui l'ouvre, la règle en quelques
   * mots, et où l'on va le chercher. Un palier de maître, une victoire, un
   * palier de carrière, une page du calendrier ne se perdent jamais : gagné,
   * il reste à lui.
   */
  gagne?: { regle: string; par: CeQuiOuvreUnTheme; ou: OuSeGagne }
  /**
   * Deux camps face à face, dans un seul thème (les Deux Bannières, le choix
   * du propriétaire du 19 novembre 2026 : « Deux factions en un seul thème »,
   * puis « l'option choisir son camp ») : on en porte un, le premier d'office.
   * Il teinte sa page, et sa plaque le dit aux autres — une plaque par camp
   * (`PLAQUES`, `shared/plaques.ts`).
   */
  camps?: readonly CampDuTheme[]
  /**
   * Le thème du butin de l'Invasion : il ne se gagne que par sa ligne rangée (`CLE_DU_SIGNAL`), et rien ne le nomme à
   * qui ne l'a pas (`themesMontres`) — ni règle, ni vignette grise, ni place sur une piste : « Je ne veux pas rajouter
   * de drapeaux ou choses comme ça dans la collection », le propriétaire. Une saison se gagne ensemble, ou est passée.
   */
  invasion?: true
}

/** Un camp d'un thème qui en a deux. */
export interface CampDuTheme {
  key: string
  /** Court, sur un bouton : « Les Clans ». */
  nom: string
  /** En entier : « Les Clans de la Braise ». */
  long: string
}

/**
 * Où se gagne ce qui ne se vend pas : le nom du lieu et son adresse. Écrit
 * une fois pour chaque thème : la boutique menait les cinq aux sentiers,
 * quand quatre se gagnent au quiz du jour ou dans la série.
 */
export interface OuSeGagne {
  nom: string
  lien: string
}

const AUX_SENTIERS: OuSeGagne = { nom: 'Les sentiers', lien: '/campagne#sentiers' }
const AU_QUIZ_DU_JOUR: OuSeGagne = { nom: 'Le quiz du jour', lien: '/jour' }
const DANS_LA_SERIE: OuSeGagne = { nom: 'La série', lien: '/campagne' }
const AU_PUITS: OuSeGagne = { nom: 'Le puits du Sphinx', lien: '/puits' }
const DANS_L_INVASION: OuSeGagne = { nom: 'L’Invasion', lien: '/campagne#invasion' }

/**
 * La ligne que l'Invasion range au deuxième palier de son butin (`CLES_DU_BUTIN.theme`, `shared/invasion.ts`) :
 * recopiée ici pour ne rien importer de la carte — ce module part dans la page d'entrée —, et comparée par
 * `invasion-regles.test.ts`. Rangée, elle ne se reprend jamais : le thème reste à lui.
 */
export const CLE_DU_SIGNAL = 'invasion:signal'

/**
 * Les paliers du puits qui ouvrent un thème — un choix de produit (le propriétaire, le 29 novembre 2026), dans
 * `docs/reference/baremes.md`. Comme les fonds du puits (`PALIERS_DES_FONDS_DU_PUITS`), un thème gagné ne se retient
 * pas : il se relit à chaque lecture (`themeGagne`). Relever un palier le reprendrait donc à qui le porte ou l'a déjà,
 * et sa profondeur ne le lui rendrait plus : retiens d'abord ce que chacun avait. L'abaisser n'ôte rien à personne.
 * Relevés le 30 novembre 2026, de 40 et 80, avant que le puits n'existe en production, comme ses fonds : à l'entrée de
 * la Nappe et de l'Obsidienne.
 */
export const PALIERS_DES_THEMES_DU_PUITS = { papyrus: 100, nuitdusphinx: 250 } as const

/**
 * Ce qui ouvre un thème qui se gagne : des paliers de maître des sentiers
 * (`maitres`), un haut fait décroché tant de fois (`hautFait`, `fois`), une
 * clé rangée — un palier de carrière (`cle`) —, ou toutes les pages du
 * calendrier (`pages`).
 */
export type CeQuiOuvreUnTheme = { maitres: number } | { hautFait: string; fois: number } | { cle: string } | { puits: number } | { pages: number }

/** Ce qu'il faut savoir d'un profil pour ses thèmes gagnés. */
export interface CeQuOuvreUnTheme {
  /** Les sentiers dont il est maître (`maitresDe`). */
  maitres: number
  /** Ses récompenses rangées : victoires, paliers, pages du calendrier. */
  recompenses: ReadonlyMap<string, number>
  /** Sa profondeur au puits du Sphinx (`StatsDuPuits.profondeur`) : les thèmes du puits. Aucune s'il n'est pas dit. */
  puits?: number
}

/** Ce thème, qui se gagne, est-il à lui ? Faux pour un thème qui s'achète. */
export function themeGagne(t: Theme, c: CeQuOuvreUnTheme): boolean {
  const par = t.gagne?.par
  if (!par) return false
  if ('maitres' in par) return c.maitres >= par.maitres
  if ('hautFait' in par) return (c.recompenses.get(par.hautFait) ?? 0) >= par.fois
  if ('cle' in par) return (c.recompenses.get(par.cle) ?? 0) > 0
  if ('puits' in par) return (c.puits ?? 0) >= par.puits
  return pagesOuvertes(c.recompenses).length >= par.pages
}

/**
 * Les trois saisons des légendaires gardent leurs dates : un Noël, pas deux.
 * Une saison à dates fixes seulement — la boutique ne suit pas la lune de Pâques.
 */
function saisonDe(cle: CleDeSaison): PeriodeDeBoutique {
  const s = SAISONS.find(x => x.key === cle)!
  if (!('debut' in s)) throw new Error(`${cle} : une saison sans dates fixes ne tient pas une période de boutique`)
  return { debut: s.debut, fin: s.fin, periode: s.periode }
}

export const THEMES: readonly Theme[] = [
  { key: 'velours', nom: 'Velours', rarete: 'offert', clair: false, humeur: 'Le noir chaud, le champagne, la serif : l’habillage de toutes les soirées.' },
  { key: 'ivoire', nom: 'Ivoire', rarete: 'offert', clair: true, humeur: 'Le même, sur papier crème, pour qui joue en plein jour.' },
  // ── Commune ──
  { key: 'cahier', nom: 'Cahier d’écolier', rarete: 'commune', clair: true, humeur: 'Le Seyès, la marge rouge, le stylo quatre couleurs : la question s’écrit à la main.' },
  { key: 'carnet', nom: 'Carnet de voyage', rarete: 'commune', clair: true, humeur: 'Papier kraft, tampons, timbre et machine à écrire.' },
  { key: 'guinguette', nom: 'Guinguette', rarete: 'commune', clair: false, humeur: 'Bal du 14 Juillet : la guirlande d’ampoules et le bleu d’une nuit d’été.' },
  { key: 'pyjama', nom: 'Pyjama', rarete: 'commune', clair: false, humeur: 'Nuit douce : la lune, les étoiles, un mouton qui saute la barrière.' },
  { key: 'stade', nom: 'Stade', rarete: 'commune', clair: false, humeur: 'Match en nocturne : la pelouse rayée, les projecteurs, le tableau d’affichage.' },
  // ── Peu commune ──
  { key: 'jungle', nom: 'Jungle', rarete: 'peucommune', clair: false, humeur: 'Le feuillage aux quatre coins, des traces de pattes, la mangue et le toucan.' },
  { key: 'ocean', nom: 'Océan', rarete: 'peucommune', clair: false, humeur: 'Les abysses : les rayons de la surface, les bulles qui montent, le turquoise qui luit.' },
  { key: 'patisserie', nom: 'Pâtisserie', rarete: 'peucommune', clair: true, humeur: 'Salon de thé : crème, framboise, pistache, et des macarons en semis.' },
  { key: 'gameboy', nom: 'Game Boy', rarete: 'peucommune', clair: true, humeur: 'La console de poche : quatre verts, des pixels, rien d’autre.' },
  { key: 'foret', nom: 'Forêt rousse', rarete: 'peucommune', clair: true, humeur: 'Un après-midi d’automne : les feuilles tombent en tournoyant.' },
  {
    key: 'carnaval',
    nom: 'Carnaval',
    rarete: 'peucommune',
    clair: true,
    humeur: 'Fanions, serpentins, et une pluie de confettis.',
    saison: { debut: [2, 1], fin: [2, 29], periode: 'en février' },
  },
  {
    key: 'plage',
    nom: 'Plage',
    rarete: 'peucommune',
    clair: true,
    humeur: 'Le soleil, les vagues qui roulent, le parasol rayé.',
    saison: { debut: [7, 1], fin: [8, 31], periode: 'en juillet et en août' },
  },
  // ── Rare ──
  { key: 'licorne', nom: 'Licorne', rarete: 'rare', clair: true, humeur: 'Pastels irisés, bords holographiques, paillettes qui scintillent.' },
  { key: 'heros', nom: 'Héros', rarete: 'rare', clair: true, humeur: 'Une planche de BD : rayons, trame, cases cernées de noir, la question en bulle.' },
  { key: 'grimoire', nom: 'Grimoire', rarete: 'rare', clair: true, humeur: 'Parchemin, lettrine rouge, volutes et sceau de cire.' },
  { key: 'filmnoir', nom: 'Film noir', rarete: 'rare', clair: false, humeur: 'Noir et blanc, stores vénitiens, la pluie, et une seule couleur : le rouge.' },
  { key: 'disco', nom: 'Disco', rarete: 'rare', clair: false, humeur: 'La boule à facettes, les faisceaux qui tournent, l’or et le rose.' },
  {
    key: 'halloween',
    nom: 'Halloween',
    rarete: 'rare',
    clair: false,
    humeur: 'Un manoir hanté : la citrouille, la lune, la toile d’araignée, les chauves-souris.',
    saison: saisonDe('halloween'),
  },
  {
    key: 'neige',
    nom: 'Neige',
    rarete: 'rare',
    clair: false,
    humeur: 'Nuit d’hiver bleu nuit, la neige qui tombe, des cartes givrées.',
    saison: saisonDe('noel'),
  },
  {
    key: 'cerisiers',
    nom: 'Cerisiers',
    rarete: 'rare',
    clair: true,
    humeur: 'Hanami : la branche en fleurs, les pétales qui tombent.',
    saison: { debut: [4, 1], fin: [4, 30], periode: 'en avril' },
  },
  // ── Épique ──
  { key: 'neon', nom: 'Néon', rarete: 'epique', clair: false, humeur: 'Une borne d’arcade : magenta et cyan, le sol quadrillé, le score en pixels.' },
  { key: 'olympe', nom: 'Olympe', rarete: 'epique', clair: true, humeur: 'Marbre veiné, frise grecque, et le laurier d’or pour la bonne réponse.' },
  { key: 'braises', nom: 'Braises', rarete: 'epique', clair: false, humeur: 'Le Phénix : les étincelles montent, le feu couve au bas de l’écran.' },
  { key: 'cosmos', nom: 'Cosmos', rarete: 'epique', clair: false, humeur: 'Nébuleuses, une planète à anneaux, une étoile filante.' },
  {
    key: 'feudartifice',
    nom: 'Feu d’artifice',
    rarete: 'epique',
    clair: false,
    humeur: 'Minuit : les bouquets éclatent au-dessus de la ville.',
    saison: saisonDe('nouvel-an'),
  },
  // ── Légendaire ──
  { key: 'aurore', nom: 'Aurore boréale', rarete: 'legendaire', clair: false, humeur: 'Les voiles verts et violets ondulent au-dessus des sapins.' },
  { key: 'kintsugi', nom: 'Kintsugi', rarete: 'legendaire', clair: false, humeur: 'Céramique noire, fêlures réparées à l’or.' },
  { key: 'theatre', nom: 'Grand théâtre', rarete: 'legendaire', clair: false, humeur: 'Rideaux de velours, dorures, et le projecteur sur la question.' },
  // Le thème du jeu préféré du propriétaire (le 19 novembre 2026) : deux
  // factions d'un monde de légende, tout entières inventées — ni nom, ni
  // blason, ni race d'un jeu existant (`retours/2026-11-19/deux-bannieres/`).
  {
    key: 'bannieres',
    nom: 'Les Deux Bannières',
    rarete: 'legendaire',
    clair: false,
    humeur: 'La frontière au crépuscule : les Clans de la Braise d’un côté du gouffre, le Royaume d’Azur de l’autre. Choisis ton camp.',
    camps: [
      { key: 'clans', nom: 'Les Clans', long: 'Les Clans de la Braise' },
      { key: 'royaume', nom: 'Le Royaume', long: 'Le Royaume d’Azur' },
    ],
  },
  // La plongée, le souhait d'un joueur relayé le 1er décembre 2026 (« un thème sur la plongée, genre requin baleine ») :
  // la pleine eau en plein jour, peinte — l'Océan garde ses abysses de nuit, dessinés en CSS.
  {
    key: 'grandbleu',
    nom: 'Le Grand Bleu',
    rarete: 'legendaire',
    clair: false,
    humeur: 'La pleine eau : les rayons de la surface, une baleine et son petit, le récif de corail — et le requin-baleine qui passe.',
  },
  // Le thème qui suit le calendrier, le souhait du même joueur (« selon le mois ou la saison, avec des éléments de décor
  // selon les mois ») : une cité-jardin du futur, sa page du mois et sa fête tout le mois (`shared/almanach.ts`). Sombre
  // d'office, clair aux beaux jours, comme son tableau (`data-clair`, que `themeJoueur.ts` pose).
  {
    key: 'almanach',
    nom: 'L’Almanach',
    rarete: 'legendaire',
    clair: false,
    humeur: 'Une cité-jardin du futur, peinte pour chaque mois : sa saison, et sa fête tout le mois — Pâques, Halloween, Noël, le Nouvel An…',
  },
  // ── Gagnés, jamais vendus ── les douze sentiers gravis jusqu'au maître —
  // la tour de Babel, peinte depuis le 1er décembre 2026 (c'était la
  // bibliothèque de Borges, dessinée en CSS : le propriétaire attendait la
  // tour) ; et, depuis le 5 octobre 2026, quatre thèmes peints : le quiz du
  // jour, sa série, son calendrier, et la campagne.
  {
    key: 'babel',
    nom: 'Babel',
    rarete: 'legendaire',
    clair: false,
    humeur: 'La tour au-dessus des nuages : la ziggurat de Babylone, son feu au sommet, et les lettres de douze écritures qui montent autour d’elle.',
    gagne: { regle: 'les douze paliers de maître des sentiers du savoir', par: { maitres: 12 }, ou: AUX_SENTIERS },
  },
  {
    key: 'horloge',
    nom: 'L’Horloge astronomique',
    rarete: 'legendaire',
    clair: false,
    humeur: 'Émail lapis-lazuli, zodiaque à la feuille d’or, et des aiguilles qui marquent l’heure de Paris.',
    gagne: { regle: 'cinquante victoires au quiz du jour', par: { hautFait: 'hf:laurier', fois: 50 }, ou: AU_QUIZ_DU_JOUR },
  },
  {
    key: 'ciel',
    nom: 'Le Ciel du jour',
    rarete: 'legendaire',
    clair: false,
    humeur: 'Un même paysage peint, qui suit l’heure de Paris : l’aube, midi, le crépuscule, la nuit.',
    gagne: { regle: 'trente jours d’affilée (L’Infatigable · Argent)', par: { cle: 'hf:infatigable:2' }, ou: AU_QUIZ_DU_JOUR },
  },
  {
    key: 'heures',
    nom: 'Les Très Riches Heures',
    rarete: 'legendaire',
    clair: true,
    humeur: 'Le vélin, le bleu lapis et l’or des enlumineurs : la page du mois en cours.',
    gagne: { regle: `les ${PAGES.length} pages du calendrier du quiz du jour`, par: { pages: PAGES.length }, ou: AU_QUIZ_DU_JOUR },
  },
  {
    key: 'sommet',
    nom: 'Le Sommet',
    rarete: 'legendaire',
    clair: false,
    humeur: 'Quatre camps jusqu’au sommet : la neige, les drapeaux de prière, l’aube sur les crêtes.',
    gagne: { regle: 'une série de vingt en campagne (L’Alpiniste · Or)', par: { cle: 'hf:alpiniste:3' }, ou: DANS_LA_SERIE },
  },
  // Les deux du puits du Sphinx (le 29 novembre 2026) : une surprise tant que le puits est scellé et que rien n'y a été
  // fait — `themesMontres` les tait alors, comme les fonds du puits (`fondsMontres`).
  {
    key: 'papyrus',
    nom: 'Le Papyrus',
    rarete: 'legendaire',
    clair: true,
    humeur: 'Le rouleau du scribe : des fibres crème et ocre, l’encre brune, le lapis-lazuli et des cartouches.',
    gagne: { regle: `le palier ${PALIERS_DES_THEMES_DU_PUITS.papyrus} du puits du Sphinx`, par: { puits: PALIERS_DES_THEMES_DU_PUITS.papyrus }, ou: AU_PUITS },
  },
  {
    key: 'nuitdusphinx',
    nom: 'La Nuit du Sphinx',
    rarete: 'legendaire',
    clair: false,
    humeur: 'Le désert sous les étoiles : le bleu-noir de la nuit et l’or chaud de la scène du Sphinx.',
    gagne: { regle: `le palier ${PALIERS_DES_THEMES_DU_PUITS.nuitdusphinx} du puits du Sphinx`, par: { puits: PALIERS_DES_THEMES_DU_PUITS.nuitdusphinx }, ou: AU_PUITS },
  },
  // Le deuxième butin de l'Invasion (le 6 décembre 2026, `shared/invasion.ts`), à treize territoires repris : le signal
  // qui a rallié la résistance. Dessiné en CSS, comme ceux du puits — tu à qui ne l'a pas (`themesMontres`).
  {
    key: 'lesignal',
    nom: 'Le Signal',
    rarete: 'legendaire',
    clair: false,
    humeur: 'La console de nuit qui a rallié la résistance : la balise bat ses ondes, l’écran luit au phosphore, la ligne du signal court.',
    gagne: { regle: 'le deuxième butin de l’Invasion, pour qui a mené cinq assauts', par: { cle: CLE_DU_SIGNAL }, ou: DANS_L_INVASION },
    invasion: true,
  },
]

const PAR_CLE = new Map(THEMES.map(t => [t.key, t]))

/** Les thèmes du puits : ceux que seule la profondeur ouvre. */
export const THEMES_DU_PUITS: readonly Theme[] = THEMES.filter(t => t.gagne && 'puits' in t.gagne.par)

/**
 * Les thèmes qu'un joueur peut voir nommés ou comptés : tout le catalogue, moins ceux du puits tant que le puits reste
 * une surprise pour lui (`puitsMontre` faux : scellé et jamais joué, ou absent comme en production), et moins celui de
 * l'Invasion, qu'il n'a pas, le puits ouvert ou non (`Theme.invasion` : rien de plus dans la collection). Un thème du
 * puits ou de l'Invasion qu'il possède se montre toujours. Une seule porte pour la collection, la loge, la boutique,
 * les pistes et les collectionneurs : la surprise ne tient que si personne n'énumère `THEMES` de son côté.
 */
export function themesMontres(possedes: readonly string[] | undefined, puitsMontre: boolean | undefined): readonly Theme[] {
  const aLui = (t: Theme) => possedes?.includes(t.key) ?? false
  return THEMES.filter(t => (!t.invasion || aLui(t)) && (puitsMontre || !THEMES_DU_PUITS.includes(t) || aLui(t)))
}

export function theme(key: unknown): Theme | undefined {
  return typeof key === 'string' ? PAR_CLE.get(key) : undefined
}

/**
 * Le camp qu'il porte sous ce thème : celui qu'il a choisi, s'il en est un —
 * sinon le premier, d'office. Rien pour un thème sans camps.
 */
export function campDuTheme(t: Theme | undefined, choisi: unknown): CampDuTheme | null {
  if (!t?.camps) return null
  return t.camps.find(c => c.key === choisi) ?? t.camps[0]
}

/** Un camp que le catalogue connaît : ce que `profiles.camp` peut garder. */
export function campConnu(cle: unknown): cle is string {
  return typeof cle === 'string' && THEMES.some(t => t.camps?.some(c => c.key === cle))
}

/** Ceux que tout profil a, sans rien payer. */
export const THEMES_OFFERTS: readonly string[] = THEMES.filter(t => t.rarete === 'offert').map(t => t.key)

export function prixDe(t: Theme): number {
  return PRIX_DES_THEMES[t.rarete]
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/**
 * Quand un thème de saison revient en boutique : « dès le 25 octobre », « dès
 * le 1er février ». La période entière ne tenait pas dans une case.
 */
export function retourEnBoutique(t: Theme): string | null {
  if (!t.saison) return null
  const [mois, jour] = t.saison.debut
  return `dès le ${jour === 1 ? '1er' : jour} ${MOIS[mois - 1]}`
}

/**
 * Est-il en boutique ce jour-là (`AAAA-MM-JJ`, à Paris) ? Toute l'année, ou
 * pendant sa saison — le Nouvel An enjambe l'année : du 30 décembre au 2
 * janvier.
 */
export function enBoutique(t: Theme, jour: string): boolean {
  // Un thème qui se gagne n'est jamais en boutique.
  if (t.gagne) return false
  return !t.saison || dansSaPeriode(t.saison, jour)
}

/** Ce jour (de Paris) tombe dans la période, bornes comprises — une période peut enjamber le Nouvel An. Les motifs de saison la lisent aussi (`shared/motifs.ts`). */
export function dansSaPeriode(p: PeriodeDeBoutique, jour: string): boolean {
  const quand = Number(jour.slice(5, 7)) * 100 + Number(jour.slice(8, 10))
  const debut = p.debut[0] * 100 + p.debut[1]
  const fin = p.fin[0] * 100 + p.fin[1]
  return debut <= fin ? quand >= debut && quand <= fin : quand >= debut || quand <= fin
}

// ── Au fil des jours ──────────────────────────────────────────────────────
// Le souhait d'un joueur, relayé par le propriétaire le 1er décembre 2026 :
// « c'est dommage de devoir choisir entre tous ces thèmes trop bien, est-ce
// qu'il ne pourrait pas y avoir une fonction qui permette de faire tourner
// automatiquement entre plusieurs thèmes sélectionnés ? ». Il coche des thèmes
// qu'il a, et l'application en change chaque jour, à minuit à Paris — chaque
// jour plutôt qu'à chaque ouverture : le thème suit la personne (le choix du
// 4 octobre 2026), et un tirage à l'ouverture mettrait un thème sur son
// téléphone, un autre sur sa tablette.

/**
 * Le choix « au fil des jours » : ce que `profiles.theme` garde quand il fait
 * tourner ses thèmes, sa sélection à côté (`profiles.rotation`). Porter un
 * thème le remplace — la sélection reste, pour qu'il la retrouve.
 */
export const AU_FIL_DES_JOURS = 'au-fil-des-jours'

/**
 * Sa sélection : les thèmes qu'il a cochés, et s'il suit les fêtes — un thème
 * de saison coché ne se porte alors que pendant sa saison, et il passe devant
 * les autres ces jours-là (Neige à Noël, Halloween fin octobre…).
 */
export interface RotationDesThemes {
  themes: string[]
  fetes: boolean
}

/** Ce que le profil en dit : sa sélection, et s'il la porte. */
export interface RotationDuProfil extends RotationDesThemes {
  portee: boolean
}

/** Le numéro d'un jour (`AAAA-MM-JJ`) depuis le 1er janvier 1970 : la rotation avance d'un thème par jour. */
function numeroDuJour(jour: string): number {
  return Math.round(Date.UTC(Number(jour.slice(0, 4)), Number(jour.slice(5, 7)) - 1, Number(jour.slice(8, 10))) / 86_400_000)
}

/** Ses thèmes cochés, dans l'ordre du catalogue : l'ordre où il les a cochés ne change pas le tour. */
const themesDeLaRotation = (r: RotationDesThemes) => THEMES.filter(t => r.themes.includes(t.key))

/** Ce qui tourne hors des fêtes : tout ce qu'il a coché, ou, s'il suit les fêtes, ce qui n'est pas de saison. */
const ceQuiTourne = (r: RotationDesThemes) => themesDeLaRotation(r).filter(t => !r.fetes || !t.saison)

/**
 * Le thème du jour (`AAAA-MM-JJ`, à Paris) : un thème de saison coché, pendant
 * sa saison, s'il suit les fêtes ; sinon le suivant de ses thèmes, un par jour,
 * en boucle. null : Velours, comme partout.
 */
export function themeDuJour(r: RotationDesThemes, jour: string): string | null {
  const choisis = themesDeLaRotation(r)
  const fete = r.fetes ? choisis.find(t => t.saison && dansSaPeriode(t.saison, jour)) : undefined
  const tournent = ceQuiTourne(r)
  const t = fete ?? (tournent.length > 0 ? tournent[((numeroDuJour(jour) % tournent.length) + tournent.length) % tournent.length] : undefined)
  return !t || t.key === 'velours' ? null : t.key
}

/** Le jour d'après (`AAAA-MM-JJ`) : « demain », dans la loge. */
export function lendemain(jour: string): string {
  return new Date(Date.UTC(Number(jour.slice(0, 4)), Number(jour.slice(5, 7)) - 1, Number(jour.slice(8, 10)) + 1)).toISOString().slice(0, 10)
}

/**
 * Ce qui empêche une sélection de tourner, en clair ; null, elle tourne. Il
 * faut deux thèmes qui tournent — ou un seul, s'il suit les fêtes et en a
 * coché une : Babel toute l'année, la Neige à Noël.
 */
export function refusDeLaRotation(r: RotationDesThemes): string | null {
  const tournent = ceQuiTourne(r).length
  if (r.fetes) {
    if (tournent === 0) return 'Coche au moins un thème qui n’est pas de saison : il se porte les autres jours'
    if (tournent === 1 && !themesDeLaRotation(r).some(t => t.saison)) return 'Coche un thème de saison, ou un deuxième thème'
    return null
  }
  // Court : la barre de la loge le dit, à côté de « Porter ».
  return tournent >= 2 ? null : tournent === 1 ? 'Coche un deuxième thème' : 'Coche au moins deux thèmes'
}

/**
 * Une sélection telle qu'elle arrive — de la base ou d'un téléphone — : des
 * thèmes du catalogue, chacun une fois, et les fêtes. null si elle ne se lit
 * pas ; elle peut encore être refusée (`refusDeLaRotation`).
 */
export function lireLaRotation(brut: unknown): RotationDesThemes | null {
  let v = brut
  if (typeof v === 'string') {
    try {
      v = JSON.parse(v)
    } catch {
      return null
    }
  }
  if (!v || typeof v !== 'object') return null
  const { themes, fetes } = v as { themes?: unknown; fetes?: unknown }
  if (!Array.isArray(themes)) return null
  const connus = [...new Set(themes.filter((k): k is string => typeof k === 'string' && PAR_CLE.has(k)))]
  return { themes: THEMES.filter(t => connus.includes(t.key)).map(t => t.key), fetes: fetes === true }
}

// ── Les confettis ─────────────────────────────────────────────────────────

/**
 * Les confettis d'une soirée : une bonne réponse, un confetti. Les questions
 * à choix justes — « plusieurs » et « ordre » compris, jugées en tout ou
 * rien —, et les estimations parmi les plus proches de la salle, puisqu'une
 * estimation n'est jamais « juste ». « Qui dans la salle ? » n'entre pas au
 * journal : il ne rapporte rien.
 *
 * Seulement une soirée qui compte (`soireeQuiCompte`) : seul devant son
 * propre quiz, on connaît les réponses, et deux cents questions lancées pour
 * soi auraient rempli la tirelire. La campagne solo a la sienne : une
 * bonne réponse, un confetti (`CampagneStore.duProfil`).
 *
 * Ni la rapidité ni le multiplicateur de l'animateur n'y changent rien : une
 * finale « ×3 » payait trois fois plus de points à ceux qui étaient là ce
 * soir-là, et un téléphone lent perdait son bonus de rapidité.
 */
export function confettisDeSoiree(gain: GainSoiree, releve: ReleveSoiree): number {
  return soireeQuiCompte(gain) ? releve.justes + releve.estimationsProches : 0
}

/** Ce qu'un profil a gagné, dépensé, et ce qu'il lui reste — qui peut être négatif. */
export interface SoldeDeConfettis {
  gagnes: number
  depenses: number
  solde: number
}

/** Ce que sa boutique lui montre : son solde, ce qu'il a, ce qu'il porte. */
export interface BoutiqueDuProfil {
  confettis: SoldeDeConfettis
  /** Les thèmes qu'il a — les offerts compris —, dans l'ordre du catalogue. */
  possedes: string[]
  /**
   * Le thème qu'il portait quand la boutique a été lue ; null : Velours. La
   * page, elle, suit `PublicProfile.theme`, que chaque enregistrement rend à
   * jour : lue ici, la boutique croyait encore Velours porté après Ivoire, et
   * toucher Velours ne faisait plus rien jusqu'au rechargement.
   */
  porte: string | null
  /** Le jour de la boutique (Paris) : les thèmes de saison se lisent dessus. */
  jour: string
  /**
   * Ses compagnons, leur plus haute forme et les bonnes réponses données en
   * les portant (`ProfileStore.compagnonsDe`) : la jauge de la forme
   * suivante. Absent d'un serveur d'avant.
   */
  compagnons?: CompagnonAcquis[]
  /**
   * Les fonds des savoirs qu'il a achetés (`profile_fonds`), dans l'ordre du
   * catalogue : « À la une » ne met en avant que les autres. Absent sans
   * achat, et d'un serveur d'avant.
   */
  fondsAchetes?: string[]
  /**
   * Son envie : l'article pour lequel il économise (`shared/envie.ts`), tant
   * qu'elle tient — achetée ou sortie de sa saison, elle ne part plus. Absente
   * sans envie, et d'un serveur d'avant.
   */
  envie?: Envie
}

/**
 * Ce que ses confettis lui ouvrent ce jour-là : combien de thèmes qui lui
 * manquent sont déjà à sa portée, et le prochain qu'il vise — le moins cher
 * de ceux que son solde ne paie pas encore. Le chiffre seul ne disait pas à
 * quoi il sert.
 */
export function ceQueDonnentLesConfettis(
  possedes: readonly string[],
  solde: number,
  jour: string,
): { abordables: number; vise: { theme: string; manque: number } | null } {
  const manquants = THEMES.filter(t => t.rarete !== 'offert' && !possedes.includes(t.key) && enBoutique(t, jour))
  const audela = manquants.filter(t => prixDe(t) > solde)
  // Le moins cher d'abord ; à prix égal, l'ordre du catalogue.
  const vise = audela.reduce<Theme | null>((m, t) => (!m || prixDe(t) < prixDe(m) ? t : m), null)
  return {
    abordables: manquants.length - audela.length,
    vise: vise && { theme: vise.key, manque: prixDe(vise) - solde },
  }
}

/** « 1 confetti », « 12 confettis » — et « 0 confetti », comme on le dit. */
export const nConfettis = (n: number) => `${formatNumber(n)} confetti${Math.abs(n) >= 2 ? 's' : ''}`

/**
 * La phrase qui dit à quoi servent ses confettis, sous ceux de ce soir : son
 * solde, ce qui est déjà à sa portée, le prochain thème qu'il vise.
 */
export function phraseDesConfettis(c: Pick<ConfettisDeLaFin, 'solde' | 'abordables' | 'vise'>): string {
  const vise = c.vise && theme(c.vise.theme)
  const suite = vise ? `plus que ${formatNumber(c.vise!.manque)} pour le thème ${vise.nom}` : null
  if (c.abordables > 0) {
    const portee = `${c.abordables} thème${c.abordables > 1 ? 's' : ''} à ta portée`
    return suite ? `Tu en as ${formatNumber(c.solde)} : ${portee}, et ${suite}.` : `Tu en as ${formatNumber(c.solde)} : toute la boutique est à ta portée.`
  }
  return suite
    ? `Une bonne réponse, un confetti. Tu en as ${formatNumber(c.solde)} : ${suite}.`
    : `Une bonne réponse, un confetti. Tu en as ${formatNumber(c.solde)}.`
}

/** Ce que la fin d'une soirée dit de ses confettis. */
export interface ConfettisDeLaFin {
  /** Ceux de ce soir. */
  gagnes: number
  /** Son solde, ceux de ce soir compris. */
  solde: number
  /** Les thèmes qui lui manquent et que son solde paie déjà. */
  abordables: number
  /** Le prochain qu'il vise, et ce qu'il lui manque. */
  vise: { theme: string; manque: number } | null
}
