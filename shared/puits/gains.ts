// Ce que le puits rapporte, et comment ça se compte : des constantes — toutes
// des choix de produit (`docs/reference/baremes.md`) — et des fonctions pures.
// Le serveur seul les applique (invariant 1) ; la page ne lit ici que des types
// et de quoi dire un barème.
//
// Le barème, arrêté avec le propriétaire le 29 novembre 2026 :
//  - une énigme écrite paie une fois, à sa meilleure note — un progrès paie la
//    différence ;
//  - la profondeur paie sans fin : le niveau des énigmes plafonne, pas le puits ;
//  - une énigme tirée ne paie qu'en faisant descendre — à l'atelier, où elle ne
//    fait pas descendre, quelques-unes par jour ;
//  - l'Éclat se tire une fois par jour, à la première corde résolue : « une
//    chance d'éclat pour une corde résolue, c'est carrément trop — le quiz du
//    jour est fait une seule fois par jour » (le propriétaire).
import type { PalierTombe } from '../jour'
import type { Niveau, Socle } from './socle'
import { strateDe } from './strates'

/** L'expérience d'une énigme écrite : ce nombre × son niveau × ses étoiles — de 10 à 150. */
export const XP_PAR_ETOILE_DU_PUITS = 10
/** L'expérience de chaque palier descendu, sans plafond. */
export const XP_PAR_PALIER_DU_PUITS = 5
/** L'expérience d'une énigme tirée résolue à l'atelier, où elle ne fait pas descendre. */
export const XP_D_UNE_ENIGME_TIREE = 10
/** Combien d'énigmes tirées l'atelier paie par jour de Paris : il y en a sans fin. */
export const ENIGMES_TIREES_PAYEES_PAR_JOUR = 5
/** Les confettis d'une énigme écrite, à sa meilleure note : ceux d'un palier de sentier (`CONFETTIS_DES_ETOILES`). */
export const CONFETTIS_DES_ETOILES_DU_PUITS: Readonly<Record<0 | 1 | 2 | 3, number>> = { 0: 0, 1: 0, 2: 10, 3: 25 }
/**
 * Les catégories qui paient léger : des centaines d'énigmes écrites, vite faites — les devinettes (le choix du
 * propriétaire du 29 novembre 2026, « paie allégée »). Au barème des autres, leurs 429 auraient rapporté jusqu'à
 * 10 700 confettis — six fois les 72 énigmes du livre — et rendu Œdipe, L'Orfèvre et Le Déchiffreur triviaux. Elles
 * paient la moitié de l'expérience, des confettis à trois étoiles seulement, et ne comptent que pour leur genre.
 */
export const MOULES_A_PAIE_LEGERE: ReadonlySet<string> = new Set(['devinette'])
/** L'expérience d'une énigme qui paie léger : ce nombre × son niveau × ses étoiles — la moitié des autres. */
export const XP_PAR_ETOILE_A_PAIE_LEGERE = 5
/** Ses confettis, à trois étoiles seulement : à deux, rien. */
export const CONFETTIS_A_PAIE_LEGERE = 5
/** Tous les combien de paliers la descente paie sa prime de confettis. */
export const PALIERS_PAR_PRIME_DU_PUITS = 10
/** Les confettis de cette prime, pour toujours. */
export const CONFETTIS_D_UNE_PRIME_DU_PUITS = 30

/**
 * Le palier qui fait descendre Dédale, le légendaire de la profondeur (`lg:dedale`). Un choix de produit
 * (`docs/reference/baremes.md`) ; relevé, il ne reprend rien : la voie est rangée (`cleDuPuits`), jamais relue de la
 * profondeur à chaque lecture (invariant 22). Relevé de 100 le 30 novembre 2026, avant que le puits n'existe en
 * production : la corde la plus dure fait descendre de trois paliers, et le palier 100 tombait en trente-quatre cordes.
 * Il se pose à l'entrée de l'Obsidienne, avec La Nuit du Sphinx.
 */
export const PALIER_DE_DEDALE = 250
/**
 * Le palier qui fait descendre Le Minotaure (`lg:minotaure`, le 30 novembre 2026), à l'entrée de la huitième strate,
 * passé le Magma, avec Sans fond : le légendaire du fond du labyrinthe. Comme `PALIER_DE_DEDALE`, relevé il ne reprend rien.
 */
export const PALIER_DU_MINOTAURE = 500
/**
 * Combien d'énigmes écrites à trois étoiles ouvrent Œdipe (`lg:oedipe`) : `StatsDuPuits.trois`, celles qui paient trois
 * étoiles sans solution montrée. Un choix de produit ; relevé, il ne reprend rien — la voie est rangée.
 */
export const TROIS_ETOILES_POUR_OEDIPE = 50

/**
 * Les socles dont la réponse se sait une fois trouvée : un coupable, un code,
 * un mot. Les résoudre mieux la seconde fois ne prouve rien — leur note se fige
 * à la première résolution. Un chemin plus court, une pose, un duel mieux mené
 * restent à trouver : ceux-là paient leur progrès.
 */
export const SOCLES_A_REPONSE: ReadonlySet<Socle> = new Set<Socle>(['preuve', 'sonde', 'lettre'])

/**
 * Ce qu'il a fait d'une énigme écrite : résolue (ses meilleures étoiles) ou
 * ensablée. `gel` : la note à laquelle ses gains se sont figés, parce que sa
 * solution lui a été montrée (0 : avant qu'il ne la résolve) ou que sa réponse
 * se sait (`SOCLES_A_REPONSE`). Ses étoiles, elles, restent celles qu'il a.
 */
export type EnigmeFaite = { e: 'or'; etoiles: 1 | 2 | 3; gel?: 0 | 1 | 2 | 3 } | { e: 'sable' }

/**
 * Les étoiles qu'une énigme écrite paie. Solution vue avant de la résoudre :
 * l'expérience d'une étoile, aucun confetti ; note figée : celle d'alors ;
 * sinon ses étoiles.
 */
export function etoilesPayees(f: EnigmeFaite | undefined): { xp: 0 | 1 | 2 | 3; confettis: 0 | 1 | 2 | 3 } {
  if (!f || f.e !== 'or') return { xp: 0, confettis: 0 }
  if (f.gel === undefined) return { xp: f.etoiles, confettis: f.etoiles }
  if (f.gel === 0) return { xp: 1, confettis: 0 }
  const n = Math.min(f.etoiles, f.gel) as 1 | 2 | 3
  return { xp: n, confettis: n }
}

/**
 * Une énigme écrite après une partie : résolue, sa meilleure note — figée
 * d'emblée si sa réponse se sait, ou à une étoile sans confetti s'il en avait vu
 * la solution ; laissée (langue au chat, essais épuisés), sa solution se
 * montre : ensablée, ou sa note d'alors figée s'il l'avait déjà résolue.
 * L'or d'une énigme ne se reprend jamais.
 */
export function apresUnePartie(avant: EnigmeFaite | undefined, socle: Socle, gagnee: { etoiles: 1 | 2 | 3 } | null): EnigmeFaite {
  if (!gagnee) return avant?.e === 'or' ? { ...avant, gel: avant.gel ?? avant.etoiles } : { e: 'sable' }
  if (avant?.e === 'or') return { ...avant, etoiles: Math.max(avant.etoiles, gagnee.etoiles) as 1 | 2 | 3 }
  if (avant?.e === 'sable') return { e: 'or', etoiles: gagnee.etoiles, gel: 0 }
  return SOCLES_A_REPONSE.has(socle) ? { e: 'or', etoiles: gagnee.etoiles, gel: gagnee.etoiles } : { e: 'or', etoiles: gagnee.etoiles }
}

/** Sa solution montrée après coup (« Tu veux voir la plus courte ? ») : ses gains s'arrêtent à sa note. */
export function apresLaSolution(avant: EnigmeFaite | undefined): EnigmeFaite | undefined {
  return avant?.e === 'or' ? { ...avant, gel: avant.gel ?? avant.etoiles } : avant
}

/**
 * Ce qui se compte du puits d'un joueur : une ligne courte, écrite avec chaque
 * fin de partie et tenue en mémoire par le serveur — le solde, la carte, les
 * trophées et le classement la lisent sans aller-retour. Des comptes, jamais
 * des montants : une constante du barème changée vaut pour tous à la lecture
 * suivante.
 */
export interface ComptesDuPuits {
  /** Ses énigmes écrites résolues, toutes. Relu de ses énigmes faites à chaque fin de partie, comme les suivants. */
  resolues: number
  /** Celles qui paient trois étoiles : résolues de la plus belle façon, sans que leur solution ait été montrée — hors paie légère. */
  trois: number
  /** La somme, sur ses énigmes écrites hors paie légère, de leur niveau × leurs étoiles payées. */
  points: number
  /** Celles dont la note payée vaut deux étoiles, puis trois : ses confettis — hors paie légère. */
  deux: number
  /**
   * Ce que ses énigmes à paie légère (`MOULES_A_PAIE_LEGERE`) comptent, à part : leurs points (niveau × étoiles
   * payées) et celles qui paient trois étoiles. Absent d'une ligne écrite avant le 29 novembre 2026 au soir : rien,
   * jusqu'à sa fin de partie suivante, qui relit tout (`comptesRelus`).
   */
  legers?: { points: number; trois: number }
  /** Ses énigmes écrites résolues, moule par moule. */
  ecrites: Record<string, number>
  /**
   * Celles qu'il a trouvées lui-même — résolues sans en avoir vu la solution avant (`gel` à 0 : la langue au chat,
   * puis la réponse retapée) —, moule par moule : L'Énigmiste et Le Livre refermé. Absent d'une ligne écrite avant le
   * 30 novembre 2026 : rien, jusqu'à sa fin de partie suivante, qui relit tout.
   */
  trouvees?: Record<string, number>
  /**
   * Ses énigmes écrites du plus haut niveau (`NIVEAU_DU_VIRTUOSE`) qui paient trois étoiles, hors paie légère : Le
   * Virtuose, avec `tireesAuCinq`. Relu de ses énigmes faites, comme `trois`. Absent d'une ligne écrite avant le
   * 1er décembre 2026 : rien, jusqu'à sa fin de partie suivante.
   */
  cinq?: number
  /** Ses énigmes tirées résolues, moule par moule : elles ne se retiennent pas une à une, il y en a sans fin. */
  tirees: Record<string, number>
  /**
   * Ses énigmes tirées du plus haut niveau résolues à trois étoiles, au puits comme à l'atelier : Le Virtuose. Ne se
   * refait pas de ses énigmes — une tirée ne se retient pas — : compté à chaque fin, relu au réveil (`comptesLus`).
   * Celles résolues avant le 1er décembre 2026 ne comptent pas : personne n'y jouait que le propriétaire et ses testeurs.
   */
  tireesAuCinq?: number
  /** Les énigmes tirées que l'atelier lui a payées, en tout. */
  payees: number
  /** Le dernier jour de Paris où l'atelier en a payé, et combien ce jour-là. */
  jour?: string
  duJour?: number
  /** Le dernier jour de Paris où une corde résolue a tiré l'Éclat. */
  eclat?: string
  /**
   * Ses cordes d'affilée prises à la plus dure et trouvées dans leurs essais — trois paliers chacune : Sans filet. Toute
   * autre corde de son palier qui finit la remet à zéro ; une énigme de l'atelier, ou d'un palier d'avant, n'y touche pas.
   */
  filet?: number
  /** Ses langues au chat, partout : Le Chat du Sphinx. */
  chats?: number
  /** Ses exploits, chacun sous la partie qui l'a donné : redits à chaque fin, rangés une fois. */
  exploits?: Record<string, string>
  /**
   * Ses énigmes trouvées avec chaque compagnon dans sa niche (`loup` → 12) : elles le font grandir, comme ses bonnes
   * réponses ailleurs (`ProfileStore.compagnonsDe`, le 30 novembre 2026 : « le compagnon devrait grandir dans tous les
   * modes de jeu », le propriétaire). Ne se refait pas de ses énigmes — la niche du jour d'une énigme ne se retient
   * qu'ici : relu à chaque réveil (`comptesLus`), jamais remis à zéro.
   */
  compagnons?: Record<string, number>
  /**
   * Ses énigmes écrites trouvées avant que l'atelier ne fasse descendre (le 5 décembre 2026) lui ont rendu leur palier,
   * ou il n'en avait aucune : le rattrapage ne passe qu'une fois (`PuitsStore.crediterLAtelier`). Ne se refait pas de
   * ses énigmes : relu au réveil (`comptesLus`) — perdu, chaque visite le recréditerait.
   */
  atelierCredite?: true
}

export const AUCUN_COMPTE: ComptesDuPuits = { resolues: 0, trois: 0, points: 0, deux: 0, ecrites: {}, tirees: {}, payees: 0 }

/** Ses comptes relus de ses énigmes écrites : ce qui s'en dérive est refait, ce qui se compte à côté est gardé. */
export function comptesRelus(avant: ComptesDuPuits, faites: Readonly<Record<string, EnigmeFaite>>, ficheDe: (enigme: string) => { niveau: Niveau; moule: string } | undefined): ComptesDuPuits {
  const apres: ComptesDuPuits = { ...avant, resolues: 0, trois: 0, points: 0, deux: 0, cinq: 0, ecrites: {}, trouvees: {}, legers: { points: 0, trois: 0 } }
  for (const [enigme, faite] of Object.entries(faites)) {
    const f = ficheDe(enigme)
    // Une énigme retirée du catalogue ne compte plus : ce qu'elle payait part avec elle, comme une question retirée.
    if (!f || faite.e !== 'or') continue
    const paie = etoilesPayees(faite)
    apres.resolues++
    apres.ecrites[f.moule] = (apres.ecrites[f.moule] ?? 0) + 1
    if (faite.gel !== 0) apres.trouvees![f.moule] = (apres.trouvees![f.moule] ?? 0) + 1
    if (MOULES_A_PAIE_LEGERE.has(f.moule)) {
      apres.legers!.points += f.niveau * paie.xp
      if (paie.confettis === 3) apres.legers!.trois++
      continue
    }
    apres.points += f.niveau * paie.xp
    if (paie.xp === 3) apres.trois++
    if (paie.xp === 3 && f.niveau === NIVEAU_DU_VIRTUOSE) apres.cinq!++
    if (paie.confettis === 2) apres.deux++
  }
  return apres
}

/** L'expérience de sa ligne du puits, entière : ses énigmes écrites, sa profondeur, les énigmes tirées payées. */
export function xpDuPuits(profondeur: number, c: ComptesDuPuits): number {
  return XP_PAR_ETOILE_DU_PUITS * c.points + XP_PAR_ETOILE_A_PAIE_LEGERE * (c.legers?.points ?? 0) + XP_PAR_PALIER_DU_PUITS * profondeur + XP_D_UNE_ENIGME_TIREE * c.payees
}

/** Ses confettis du puits, relus à chaque lecture du solde : ses notes, et une prime tous les dix paliers. */
export function confettisDuPuits(profondeur: number, c: ComptesDuPuits): number {
  // Une énigme qui paie trois étoiles d'expérience paie aussi celles de confettis : vue avant d'être résolue, elle n'en paie qu'une.
  return (
    CONFETTIS_DES_ETOILES_DU_PUITS[2] * c.deux +
    CONFETTIS_DES_ETOILES_DU_PUITS[3] * c.trois +
    CONFETTIS_A_PAIE_LEGERE * (c.legers?.trois ?? 0) +
    CONFETTIS_D_UNE_PRIME_DU_PUITS * Math.floor(profondeur / PALIERS_PAR_PRIME_DU_PUITS)
  )
}

/** Ce que les pistes de trophées du puits mesurent. */
export interface StatsDuPuits {
  /** Les paliers descendus. */
  profondeur: number
  /** Ses énigmes écrites à trois étoiles, sans solution montrée, hors paie légère : L'Orfèvre et Œdipe. */
  trois: number
  /** Dans combien de genres (de moules) il a résolu une énigme, écrite ou tirée. */
  genres: number
  /** Ses énigmes résolues, écrites et tirées, socle par socle. */
  chemin: number
  pose: number
  preuve: number
  sonde: number
  duel: number
  lettre: number
  /**
   * Ses devinettes trouvées — les énigmes à paie légère, résolues sans avoir vu leur réponse : L'Énigmiste (le
   * 30 novembre 2026). Elles ne comptent pour aucune autre piste ; sans celle-ci, le plus gros du contenu du puits
   * n'en avait pas.
   */
  devinettes: number
  /**
   * Ses énigmes du plus haut niveau résolues à trois étoiles, écrites (`cinq`) et tirées (`tireesAuCinq`), de tous les
   * genres : Le Virtuose (le 1er décembre 2026, le choix du propriétaire) — une raison de prendre la corde la plus dure,
   * que les pistes de socle, qui comptent toute énigme résolue, ne donnaient pas.
   */
  virtuose: number
}

export const RIEN_DU_PUITS: StatsDuPuits = { profondeur: 0, trois: 0, genres: 0, chemin: 0, pose: 0, preuve: 0, sonde: 0, duel: 0, lettre: 0, devinettes: 0, virtuose: 0 }

/** Le niveau des énigmes que Le Virtuose compte, à trois étoiles : le plus haut. */
export const NIVEAU_DU_VIRTUOSE: Niveau = 5

/** Ses statistiques, de sa profondeur et de ses comptes ; `socleDe` dit le socle d'un moule (rien pour un moule parti du catalogue). */
export function statsDuPuits(profondeur: number, c: ComptesDuPuits, socleDe: (moule: string) => Socle | undefined): StatsDuPuits {
  const stats: StatsDuPuits = { ...RIEN_DU_PUITS, profondeur, trois: c.trois, virtuose: (c.cinq ?? 0) + (c.tireesAuCinq ?? 0) }
  for (const [moule, n] of Object.entries(c.trouvees ?? {})) if (MOULES_A_PAIE_LEGERE.has(moule) && n > 0) stats.devinettes += n
  const genres = new Set<string>()
  for (const comptes of [c.ecrites, c.tirees]) {
    for (const [moule, n] of Object.entries(comptes)) {
      const socle = socleDe(moule)
      if (!socle || n <= 0) continue
      genres.add(moule)
      // Une catégorie à paie légère compte pour son genre (Le Maître des clés), pas pour sa piste : vingt-cinq
      // devinettes faisaient Le Déchiffreur, qui veut vingt-cinq énigmes de lettres.
      if (!MOULES_A_PAIE_LEGERE.has(moule)) stats[socle] += n
    }
  }
  stats.genres = genres.size
  return stats
}

/**
 * Ce que le reste de l'application lit du puits d'un profil — son solde, sa
 * carte, ses trophées —, de la mémoire du serveur. Rien (`null`) pour qui n'y a
 * rien fait : l'absence, pas zéro.
 */
export interface ResumeDuPuits {
  stats: StatsDuPuits
  /** Ses confettis du puits, au barème du jour. */
  confettis: number
  /** Ses énigmes trouvées avec chaque compagnon (`ComptesDuPuits.compagnons`) : elles le font grandir. */
  compagnons?: Record<string, number>
}

/**
 * Ce qu'une partie finie donne à manger au compagnon de sa niche : une énigme écrite la première fois qu'il la trouve
 * lui-même (ses `trouvees` montent — relue, ou après la langue au chat, rien), une tirée chaque fois qu'il la résout au
 * puits, et à l'atelier tant qu'elle paie (`payees` monte) : le compagnon grandit des bonnes réponses qui rapportent,
 * et l'atelier en tire sans fin.
 */
export function enigmesQuiNourrissent(
  avant: Pick<ComptesDuPuits, 'trouvees' | 'payees'>,
  apres: Pick<ComptesDuPuits, 'trouvees' | 'payees'>,
  tireeResolue: { origine: 'puits' | 'atelier' } | null,
): number {
  const somme = (c: Pick<ComptesDuPuits, 'trouvees'>) => Object.values(c.trouvees ?? {}).reduce((a, n) => a + n, 0)
  const trouvee = Math.max(0, somme(apres) - somme(avant))
  const tiree = tireeResolue && (tireeResolue.origine === 'puits' || apres.payees > avant.payees) ? 1 : 0
  return trouvee + tiree
}

/** Les clés des exploits du puits, que `shared/hautsfaits.ts` décrit. */
export const EXPLOIT_DU_PREMIER_REGARD = 'hf:premier-regard'
export const EXPLOIT_DES_GENRES = 'hf:maitre-des-cles'
/** Ceux du 30 novembre 2026 (le choix du propriétaire, « fait tout ce qui te semble pertinent ») : le puits n'avait que deux exploits. */
export const EXPLOIT_DES_STRATES = 'hf:strate-de-plus'
export const EXPLOIT_SANS_FILET = 'hf:sans-filet'
export const EXPLOIT_DU_LIVRE = 'hf:livre-referme'
export const EXPLOIT_DE_L_ENTETE = 'hf:entete'
export const EXPLOIT_DU_CHAT = 'hf:chat-du-sphinx'
/** Le niveau qu'une énigme doit avoir pour « Du premier regard » : le plus haut. */
export const NIVEAU_DU_PREMIER_REGARD: Niveau = 5

/**
 * La première strate qu'« Une strate de plus » compte : la huitième, passé le Magma, au palier 500 — où tombent le
 * dernier fond et Le Minotaure. Au-delà, plus rien ne se gagne une fois : la profondeur paie sans fin (« quelque chose
 * qui récompense le fait de descendre de manière infinie », le propriétaire, le 29 novembre 2026), et chaque strate le
 * dit sur l'étagère, « × 3 ».
 */
export const PREMIERE_STRATE_QUI_SE_COMPTE = 8
/** Les strates qu'« Une strate de plus » compte à cette profondeur, de la première à la sienne : chacune se range une fois. */
export function stratesQuiSeComptent(profondeur: number): number[] {
  const rangs: number[] = []
  for (let rang = PREMIERE_STRATE_QUI_SE_COMPTE; rang <= strateDe(profondeur).rang; rang++) rangs.push(rang)
  return rangs
}

/** Sans filet : combien de cordes d'affilée, chacune prise à la plus dure et trouvée dans ses essais. */
export const CORDES_SANS_FILET = 10
/** La chute d'une corde prise à la plus dure (`chuteDe`) : Sans filet ne compte qu'elle. */
export const CHUTE_DE_LA_PLUS_DURE = 3
/** L'Entêté, un coup du sort : une énigme résolue après tant d'essais manqués — des essais sans fin depuis le 30 novembre 2026. */
export const DEFAITES_DE_L_ENTETE = 10
/** Le Chat du Sphinx, un coup du sort : tant de langues au chat. */
export const LANGUES_AU_CHAT_DU_CHAT = 10

/**
 * Sans filet après une corde de son palier qui vient de finir : une de plus si elle a fait descendre de toute la chute
 * de la plus dure, zéro sinon — une plus sage, celle du Sphinx, une langue au chat, une trouvée après ses essais.
 */
export const filetApres = (avant: number | undefined, chute: number): number => (chute === CHUTE_DE_LA_PLUS_DURE ? (avant ?? 0) + 1 : 0)

/**
 * Le Livre refermé : toutes les énigmes écrites du livre — hors paie légère — trouvées sans avoir vu leur solution.
 * `livre` dit combien il en tient, moule par moule ; une énigme de plus au catalogue ne reprend pas l'exploit, rangé.
 */
export function livreReferme(c: Pick<ComptesDuPuits, 'trouvees'>, livre: Readonly<Record<string, number>>): boolean {
  const moules = Object.entries(livre).filter(([moule, n]) => !MOULES_A_PAIE_LEGERE.has(moule) && n > 0)
  return moules.length > 0 && moules.every(([moule, n]) => (c.trouvees?.[moule] ?? 0) >= n)
}

/** Ce qu'une partie finie vient de rapporter, dit avec sa fin. */
export interface GainsDuPuits {
  /** L'expérience que cette partie ajoute à sa ligne du puits — pas celle de ses trophées, que la page compte de leurs clés. */
  xp: number
  confettis: number
  /** Les trophées qui viennent de tomber. */
  recompenses?: PalierTombe[]
  /** Les légendaires qu'ils ouvrent. */
  legendaires?: string[]
  /** L'avatar où l'Éclat du jour vient de tomber. */
  eclat?: string
}
