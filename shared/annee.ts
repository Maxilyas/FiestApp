// L'année d'un joueur : la rétrospective à la façon de Spotify (le souhait du
// propriétaire du 7 décembre 2026 : « très visuel et avec pleins de métriques
// fun », la maquette `retours/2026-12-07/retrospective/`).
//
// Ce module est PUR : il ne lit rien. Le serveur lui passe ce qu'il a lu de
// l'année — d'un joueur pour ses écrans, de tous pour les parts — et la page
// reçoit le résultat tel quel. La personnalité se décide ici et nulle part
// ailleurs : le serveur la tire pour chaque joueur de l'année, et compter
// « 7 % des joueurs » n'a de sens que si tous passent par la même règle.

import type { ApparenceDeLAvatar } from './profil'

// ——— Les personnalités ———

/**
 * Ce qu'on retient d'une année pour choisir une personnalité : des comptes
 * que le serveur sait faire pour TOUS les joueurs d'un coup (quelques
 * requêtes groupées et les journaux en mémoire), jamais une archive de soirée
 * relue — sinon les parts se compteraient sur une poignée de joueurs.
 */
export interface TraitsDeLAnnee {
  /** Les soirées qui comptent (`soireeQuiCompte`), les quiz gagnés, les « seul juste ». */
  soirees: number
  quizGagnes: number
  seulJuste: number
  /** Les estimations de soirée, et la part où il a battu ou égalé la salle (le coup d'œil, 0 à 1). */
  estimations: number
  coupDOeil: number | null
  /** Les QCM de tous les modes, et ceux de chaque moitié de son année (le 1er juillet départage). */
  qcm: number
  qcmJustes: number
  moities: readonly [{ qcm: number; justes: number }, { qcm: number; justes: number }]
  /** Les bonnes réponses chronométrées (soirées, quiz du jour), et leur temps moyen. */
  reflexes: number
  reflexeMoyenMs: number | null
  /** Le quiz du jour : les jours joués, la plus longue série de l'année. */
  joursDuJour: number
  serieDuJour: number
  /** Les réponses en campagne et sur les sentiers, les duels, les traversées du Cabinet. */
  campagne: number
  duels: number
  cabinet: number
  /** Les jours où il a joué, tous modes, ceux du samedi et du dimanche. */
  joursActifs: number
  joursDuWeekEnd: number
  /**
   * L'heure de sa première partie de chaque jour actif, en vingt-quatre
   * cases (heure de Paris) : sa somme vaut ses jours actifs connus.
   */
  heures: readonly number[]
  /** Ses QCM par catégorie, tous modes. */
  categories: Readonly<Record<string, { qcm: number; justes: number }>>
  /** Les soirées passées avec l'acolyte le plus fidèle (un autre profil). */
  acolyte: number
}

export const TRAITS_VIDES: TraitsDeLAnnee = {
  soirees: 0, quizGagnes: 0, seulJuste: 0, estimations: 0, coupDOeil: null,
  qcm: 0, qcmJustes: 0, moities: [{ qcm: 0, justes: 0 }, { qcm: 0, justes: 0 }],
  reflexes: 0, reflexeMoyenMs: null, joursDuJour: 0, serieDuJour: 0,
  campagne: 0, duels: 0, cabinet: 0, joursActifs: 0, joursDuWeekEnd: 0,
  heures: Array.from({ length: 24 }, () => 0), categories: {}, acolyte: 0,
}

type Genre = 'm' | 'f'
/** Un adjectif qui s'accorde au nom de la personnalité — jamais au joueur : « La Chouette » vaut pour tout le monde. */
type Adjectif = string | { m: string; f: string }

/**
 * Une personnalité : un nom qui ne dit rien du genre de qui la porte (une
 * chose, une bête : « La Chouette », « L'Éclair »), un emoji d'avant Unicode
 * 13, une phrase qui le tutoie sans accord, le trait qu'elle donne aux
 * autres (« ⚡ Vitesse ») et l'adjectif qu'elle prête à une autre (« La
 * Chouette foudroyante ») — trente-cinq noms et leurs adjectifs : « plein de
 * genres différents » (le propriétaire, le 7 décembre 2026).
 */
export interface Personnalite {
  cle: string
  emoji: string
  nom: string
  genre: Genre
  phrase: string
  trait: string
  adjectif: Adjectif | null
}

/**
 * Comment un trait se mesure : sa valeur, le seuil où il compte (force 1) et
 * la valeur où il vaut double (force 2). Une force se compare d'un trait à
 * l'autre : « 2 » veut dire « aussi loin au-delà de son seuil » pour les
 * soirées comme pour la nuit. Sous le seuil, ou sous le nombre de parties
 * qu'il faut pour en juger (`assez`), le trait ne compte pas.
 */
interface Mesure {
  valeur: (t: TraitsDeLAnnee) => number | null
  seuil: number
  plein: number
  assez?: (t: TraitsDeLAnnee) => boolean
}

const part = (n: number, sur: number) => (sur > 0 ? n / sur : 0)
const precision = (t: TraitsDeLAnnee) => part(t.qcmJustes, t.qcm)
const heuresEntre = (t: TraitsDeLAnnee, de: number, a: number) => {
  let n = 0
  for (let h = de; h !== a; h = (h + 1) % 24) n += t.heures[h] ?? 0
  return n
}
const joursConnus = (t: TraitsDeLAnnee) => t.heures.reduce((a, b) => a + b, 0)

/** Les personnalités d'un trait, dans l'ordre où elles se départagent à force égale. */
const DES_TRAITS: ReadonlyArray<Personnalite & { mesure: Mesure }> = [
  {
    cle: 'eclair', emoji: '⚡', nom: "L'Éclair", genre: 'm', trait: 'Vitesse',
    phrase: 'Ta main part avant la fin de la question.',
    adjectif: { m: 'foudroyant', f: 'foudroyante' },
    mesure: { valeur: t => (t.reflexeMoyenMs === null ? null : -t.reflexeMoyenMs), seuil: -3000, plein: -2000, assez: t => t.reflexes >= 30 },
  },
  {
    cle: 'tortue', emoji: '🐢', nom: 'La Tortue', genre: 'f', trait: 'Patience',
    phrase: 'Tu prends ton temps, et tu as souvent raison de le prendre.',
    adjectif: { m: 'patient', f: 'patiente' },
    mesure: { valeur: t => t.reflexeMoyenMs, seuil: 7000, plein: 10000, assez: t => t.reflexes >= 30 && precision(t) >= 0.7 },
  },
  {
    cle: 'fleche', emoji: '🏹', nom: 'La Flèche', genre: 'f', trait: 'Précision',
    phrase: 'Quand tu réponds, ça tombe juste. Presque toujours.',
    adjectif: { m: 'précis', f: 'précise' },
    mesure: { valeur: precision, seuil: 0.8, plein: 0.92, assez: t => t.qcm >= 50 },
  },
  {
    cle: 'cristal', emoji: '🔮', nom: 'La Boule de cristal', genre: 'f', trait: 'Flair',
    phrase: 'Les chiffres, tu les sens venir avant tout le monde.',
    adjectif: 'visionnaire',
    mesure: { valeur: t => t.coupDOeil, seuil: 0.75, plein: 0.9, assez: t => t.estimations >= 10 },
  },
  {
    cle: 'licorne', emoji: '🦄', nom: 'La Licorne', genre: 'f', trait: 'Coups de génie',
    phrase: 'Quand toute la salle se trompe, toi, tu sais.',
    adjectif: 'imprévisible',
    mesure: { valeur: t => t.seulJuste, seuil: 3, plein: 8 },
  },
  {
    cle: 'de', emoji: '🎲', nom: 'Le Dé', genre: 'm', trait: 'Audace',
    phrase: 'Tu tentes ta chance, toujours, et tout de suite.',
    adjectif: 'intrépide',
    mesure: { valeur: t => 0.5 - precision(t), seuil: 0, plein: 0.2, assez: t => t.qcm >= 50 && t.reflexeMoyenMs !== null && t.reflexeMoyenMs <= 3500 },
  },
  {
    cle: 'chouette', emoji: '🦉', nom: 'La Chouette', genre: 'f', trait: 'Nuit',
    phrase: 'Le quiz, c\'est quand la maison dort.',
    adjectif: 'nocturne',
    mesure: { valeur: t => part(heuresEntre(t, 21, 4), joursConnus(t)), seuil: 0.4, plein: 0.8, assez: t => joursConnus(t) >= 10 },
  },
  {
    cle: 'coq', emoji: '🐓', nom: 'Le Coq', genre: 'm', trait: 'Aube',
    phrase: 'Ton café a un goût de bonne réponse.',
    adjectif: { m: 'matinal', f: 'matinale' },
    mesure: { valeur: t => part(heuresEntre(t, 4, 9), joursConnus(t)), seuil: 0.35, plein: 0.7, assez: t => joursConnus(t) >= 10 },
  },
  {
    cle: 'tasse', emoji: '☕', nom: 'La Tasse de café', genre: 'f', trait: 'Midi',
    phrase: 'La pause de midi, c\'est sacré : c\'est l\'heure du quiz.',
    adjectif: 'du midi',
    mesure: { valeur: t => part(heuresEntre(t, 12, 14), joursConnus(t)), seuil: 0.35, plein: 0.7, assez: t => joursConnus(t) >= 10 },
  },
  {
    cle: 'canape', emoji: '🛋️', nom: 'Le Canapé', genre: 'm', trait: 'Week-end',
    phrase: 'La semaine, on travaille. Le week-end, on joue.',
    adjectif: 'du dimanche',
    mesure: { valeur: t => part(t.joursDuWeekEnd, t.joursActifs), seuil: 0.55, plein: 0.85, assez: t => t.joursActifs >= 8 },
  },
  {
    cle: 'metronome', emoji: '⏱️', nom: 'Le Métronome', genre: 'm', trait: 'Régularité',
    phrase: 'Pas un jour sans ton quiz. Pas un.',
    adjectif: 'fidèle',
    mesure: { valeur: t => t.serieDuJour, seuil: 21, plein: 60 },
  },
  {
    cle: 'cotillon', emoji: '🎉', nom: 'Le Cotillon', genre: 'm', trait: 'Soirées',
    phrase: 'Ta place, c\'est au milieu de la salle, le téléphone à la main.',
    adjectif: { m: 'festif', f: 'festive' },
    mesure: { valeur: t => t.soirees, seuil: 6, plein: 15 },
  },
  {
    cle: 'epee', emoji: '⚔️', nom: "L'Épée", genre: 'f', trait: 'Duels',
    phrase: 'Un défi ? Toujours. Et tout de suite.',
    adjectif: { m: 'combatif', f: 'combative' },
    mesure: { valeur: t => t.duels, seuil: 20, plein: 60 },
  },
  {
    cle: 'sac', emoji: '🎒', nom: 'Le Sac à dos', genre: 'm', trait: 'Sentiers',
    phrase: 'Les sentiers du savoir n\'ont presque plus de secrets pour toi.',
    adjectif: { m: 'aventurier', f: 'aventurière' },
    mesure: { valeur: t => t.campagne, seuil: 400, plein: 1500 },
  },
  {
    cle: 'amphore', emoji: '🏺', nom: "L'Amphore", genre: 'f', trait: 'Cabinet',
    phrase: 'Les gardiens du Cabinet connaissent ton nom.',
    adjectif: { m: 'curieux', f: 'curieuse' },
    mesure: { valeur: t => t.cabinet, seuil: 6, plein: 20 },
  },
  {
    cle: 'boussole', emoji: '🧭', nom: 'La Boussole', genre: 'f', trait: 'Tous les modes',
    phrase: 'Tu as tout essayé, et partout tu es chez toi.',
    adjectif: 'touche-à-tout',
    mesure: { valeur: t => modesJoues(t), seuil: 5, plein: 6 },
  },
  {
    cle: 'couronne', emoji: '👑', nom: 'La Couronne', genre: 'f', trait: 'Victoires',
    phrase: 'Quand tu joues, les autres jouent pour la deuxième place.',
    adjectif: { m: 'triomphant', f: 'triomphante' },
    mesure: { valeur: t => t.quizGagnes, seuil: 3, plein: 10 },
  },
  {
    cle: 'duo', emoji: '💞', nom: 'Le Duo', genre: 'm', trait: 'Complicité',
    phrase: 'Une soirée sans ton acolyte, ça n\'existe pas.',
    adjectif: 'inséparable',
    mesure: { valeur: t => part(t.acolyte, t.soirees), seuil: 0.7, plein: 1.0, assez: t => t.soirees >= 5 },
  },
  {
    cle: 'fusee', emoji: '🚀', nom: 'La Fusée', genre: 'f', trait: 'Progrès',
    phrase: 'Tu as décollé en cours d\'année, et rien ne t\'arrête.',
    adjectif: 'en pleine ascension',
    mesure: {
      valeur: t => part(t.moities[1].justes, t.moities[1].qcm) - part(t.moities[0].justes, t.moities[0].qcm),
      seuil: 0.1, plein: 0.25, assez: t => t.moities[0].qcm >= 30 && t.moities[1].qcm >= 30,
    },
  },
  {
    cle: 'encyclopedie', emoji: '📚', nom: "L'Encyclopédie", genre: 'f', trait: 'Éventail',
    phrase: 'D\'un rayon à l\'autre, rien ne t\'échappe.',
    adjectif: { m: 'érudit', f: 'érudite' },
    mesure: { valeur: t => Object.values(t.categories).filter(c => c.qcm >= 10 && part(c.justes, c.qcm) >= 0.65).length, seuil: 8, plein: 12 },
  },
]

/**
 * Le spécialiste d'une catégorie : sa meilleure, si elle passe nettement sa
 * moyenne. Une seule par joueur — douze candidats d'un coup noieraient les
 * autres traits.
 */
const DES_CATEGORIES: Readonly<Record<string, Personnalite>> = Object.fromEntries(([
  ['Culture générale', '📖', 'Le Dictionnaire', 'm', 'Tu sais un peu de tout, et beaucoup de chaque.', 'Culture G.', { m: 'savant', f: 'savante' }],
  ['Histoire', '📜', 'Le Parchemin', 'm', 'Les siècles passés, tu les racontes comme hier.', 'Histoire', { m: 'historien', f: 'historienne' }],
  ['Géographie', '🌍', 'Le Globe', 'm', 'Une capitale, un fleuve, une frontière : tu les places les yeux fermés.', 'Géographie', { m: 'globe-trotteur', f: 'globe-trotteuse' }],
  ['Sciences', '🧪', "L'Éprouvette", 'f', 'Les atomes et les étoiles te répondent.', 'Sciences', { m: 'scientifique', f: 'scientifique' }],
  ['Nature', '🌳', 'Le Chêne', 'm', 'Les bêtes et les plantes n\'ont pas de secret pour toi.', 'Nature', 'naturaliste'],
  ['Cinéma & séries', '🎬', 'La Pellicule', 'f', 'Une réplique, une affiche : tu reconnais tout.', 'Cinéma', 'cinéphile'],
  ['Musique', '🎵', 'La Platine', 'f', 'Trois notes te suffisent.', 'Musique', 'mélomane'],
  ['Arts & lettres', '🖋️', 'La Plume', 'f', 'Les peintres et les poètes, tu les connais par cœur.', 'Arts', { m: 'lettré', f: 'lettrée' }],
  ['Sport', '⚽', 'Le Ballon', 'm', 'Les records et les champions, tu les connais tous.', 'Sport', { m: 'sportif', f: 'sportive' }],
  ['Cuisine', '🍳', 'La Toque', 'f', 'En cuisine comme au quiz, tu as du goût.', 'Cuisine', { m: 'gourmand', f: 'gourmande' }],
  ['Jeux & pop culture', '🎮', 'La Manette', 'f', 'Les jeux, les héros, les mèmes : ton terrain de jeu.', 'Jeux & pop', 'geek'],
  ['Autour de la fête', '🎊', 'Le Confetti', 'm', 'Les traditions et les fêtes, c\'est ton rayon.', 'La fête', { m: 'fêtard', f: 'fêtarde' }],
] as const).map(([categorie, emoji, nom, genre, phrase, trait, adjectif]) =>
  [categorie, { cle: `specialiste:${categorie}`, emoji, nom, genre, phrase, trait, adjectif }],
))

const COMETE: Personnalite = {
  cle: 'comete', emoji: '☄️', nom: 'La Comète', genre: 'f', trait: 'Tout à la fois',
  phrase: 'Rapide, juste, fidèle… tout à la fois. Une comète, ça ne passe pas souvent.',
  adjectif: null,
}
const CAMELEON: Personnalite = {
  cle: 'cameleon', emoji: '🦎', nom: 'Le Caméléon', genre: 'm', trait: 'Polyvalence',
  phrase: 'Un peu de tout, beaucoup de tout : impossible de te ranger dans une case.',
  adjectif: null,
}
const POUSSE: Personnalite = {
  cle: 'pousse', emoji: '🌱', nom: 'La Jeune Pousse', genre: 'f', trait: 'Découverte',
  phrase: 'Ton année ne fait que commencer. La prochaine sera la tienne.',
  adjectif: null,
}

/** Les modes où il a vraiment joué : une soirée, cinq quiz du jour, cinquante réponses de campagne, trois duels, une traversée. */
function modesJoues(t: TraitsDeLAnnee): number {
  return [t.soirees >= 1, t.joursDuJour >= 5, t.campagne >= 50, t.duels >= 3, t.cabinet >= 1].filter(Boolean).length
}

/** Toutes les personnalités qu'on peut tirer, dans l'ordre du catalogue — la page des réglages et les tests les comptent. */
export const PERSONNALITES: readonly Personnalite[] = [
  ...DES_TRAITS.map(({ mesure: _, ...p }) => p),
  ...Object.values(DES_CATEGORIES),
  COMETE, CAMELEON, POUSSE,
]

/**
 * Les seuils que la personnalité regarde, en un endroit : des choix de
 * produit, devinés avant la première année jouée (le 7 décembre 2026) — à
 * relire sur les vraies parts, au QG, une fois l'année ouverte.
 */
export const SEUILS_DES_PERSONNALITES = {
  /** La Comète : autant de traits, chacun au moins à cette force. */
  COMETE_TRAITS: 4,
  COMETE_FORCE: 1.3,
  /** Le spécialiste : des QCM dans sa meilleure catégorie, sa réussite, et son avance sur sa moyenne. */
  SPECIALISTE_QCM: 25,
  SPECIALISTE_SEUIL: 0.75,
  SPECIALISTE_PLEIN: 0.92,
  SPECIALISTE_AVANCE: 0.1,
  /** Le Caméléon plutôt que la Jeune Pousse : assez de jours joués pour qu'aucun trait ne sorte, c'est un trait. */
  CAMELEON_JOURS: 15,
} as const

export interface TraitMontre { emoji: string; label: string }

export interface PersonnaliteTiree {
  cle: string
  emoji: string
  /** Son nom entier, l'adjectif d'un second trait accordé au premier : « La Chouette foudroyante ». */
  nom: string
  phrase: string
  /** Ses traits les plus forts, quatre au plus, le premier d'abord. */
  traits: readonly TraitMontre[]
}

/** La force d'un trait, ou null s'il ne compte pas. */
function force(m: Mesure, t: TraitsDeLAnnee): number | null {
  if (m.assez && !m.assez(t)) return null
  const v = m.valeur(t)
  if (v === null || !Number.isFinite(v) || v < m.seuil) return null
  return Math.min(3, 1 + (v - m.seuil) / (m.plein - m.seuil))
}

function specialisteDe(t: TraitsDeLAnnee): { p: Personnalite; force: number } | null {
  const S = SEUILS_DES_PERSONNALITES
  const moyenne = precision(t)
  let meilleur: { p: Personnalite; force: number } | null = null
  for (const [categorie, c] of Object.entries(t.categories)) {
    const p = DES_CATEGORIES[categorie]
    if (!p || c.qcm < S.SPECIALISTE_QCM) continue
    const reussite = part(c.justes, c.qcm)
    if (reussite < S.SPECIALISTE_SEUIL || reussite - moyenne < S.SPECIALISTE_AVANCE) continue
    const f = Math.min(3, 1 + (reussite - S.SPECIALISTE_SEUIL) / (S.SPECIALISTE_PLEIN - S.SPECIALISTE_SEUIL))
    if (!meilleur || f > meilleur.force) meilleur = { p, force: f }
  }
  return meilleur
}

const accorde = (a: Adjectif, genre: Genre) => (typeof a === 'string' ? a : a[genre])

/**
 * La personnalité d'une année : le trait le plus fort donne le nom, le
 * suivant son adjectif ; quatre traits forts à la fois font une Comète ; sans
 * trait, le Caméléon pour qui a beaucoup joué, la Jeune Pousse sinon. Pure,
 * et la même pour tous : c'est elle que le serveur compte pour les parts.
 */
export function personnaliteDe(t: TraitsDeLAnnee): PersonnaliteTiree {
  const candidats: { p: Personnalite; force: number }[] = []
  for (const { mesure, ...p } of DES_TRAITS) {
    const f = force(mesure, t)
    if (f !== null) candidats.push({ p, force: f })
  }
  const specialiste = specialisteDe(t)
  if (specialiste) candidats.push(specialiste)
  // À force égale, l'ordre du catalogue : le tri de JavaScript est stable.
  candidats.sort((a, b) => b.force - a.force)

  const traits = candidats.slice(0, 4).map(c => ({ emoji: c.p.emoji, label: c.p.trait }))
  const S = SEUILS_DES_PERSONNALITES
  const forts = candidats.filter(c => c.force >= S.COMETE_FORCE)
  let tete: Personnalite
  let second: Personnalite | null
  if (forts.length >= S.COMETE_TRAITS) {
    tete = COMETE
    second = candidats[0].p
  } else if (candidats.length > 0) {
    tete = candidats[0].p
    second = candidats[1]?.p ?? null
  } else {
    tete = t.joursActifs >= S.CAMELEON_JOURS ? CAMELEON : POUSSE
    second = null
  }
  const adjectif = second?.adjectif ? accorde(second.adjectif, tete.genre) : null
  return {
    cle: tete.cle,
    emoji: tete.emoji,
    nom: adjectif ? `${tete.nom} ${adjectif}` : tete.nom,
    phrase: tete.phrase,
    traits: traits.length > 0 ? traits : [{ emoji: tete.emoji, label: tete.trait }],
  }
}

// ——— La rareté ———

export type RareteDeLAnnee = 'commune' | 'peucommune' | 'rare' | 'epique' | 'legendaire' | 'unique'

/**
 * Les paliers de rareté d'une personnalité, d'après la part des joueurs de
 * l'année qui l'ont : plus elle est rare, plus sa révélation brille (le
 * propriétaire : « plus on est unique plus c'est rare et il y a des effets
 * visuels stylés »). Les mêmes noms que les raretés de l'album, et « Unique »
 * quand il est seul à l'avoir. Un choix de produit (`docs/reference/baremes.md`).
 */
export const PALIERS_DE_RARETE: ReadonlyArray<{ rarete: Exclude<RareteDeLAnnee, 'unique'>; nom: string; sous: number }> = [
  { rarete: 'legendaire', nom: 'Légendaire', sous: 0.02 },
  { rarete: 'epique', nom: 'Épique', sous: 0.05 },
  { rarete: 'rare', nom: 'Rare', sous: 0.1 },
  { rarete: 'peucommune', nom: 'Peu commune', sous: 0.2 },
  { rarete: 'commune', nom: 'Commune', sous: Infinity },
]

/** Sous ce nombre de joueurs dans l'année, une part ne dit rien : la page ne compare pas. */
export const JOUEURS_POUR_COMPARER = 10

export const NOM_DE_LA_RARETE: Readonly<Record<RareteDeLAnnee, string>> = {
  ...Object.fromEntries(PALIERS_DE_RARETE.map(p => [p.rarete, p.nom])) as Record<Exclude<RareteDeLAnnee, 'unique'>, string>,
  unique: 'Unique',
}

/** La rareté d'une personnalité que `ont` joueurs ont parmi `sur`, ou null quand ils sont trop peu pour comparer. */
export function rareteDe(ont: number, sur: number): RareteDeLAnnee | null {
  if (sur < JOUEURS_POUR_COMPARER || ont < 1) return null
  if (ont === 1) return 'unique'
  const p = ont / sur
  return PALIERS_DE_RARETE.find(palier => p < palier.sous)!.rarete
}

/**
 * Où tombe une part sur la barre de la révélation, de 1 (tous) à 0 : une
 * échelle logarithmique, sinon 20, 10, 5 et 2 % s'entasseraient au bord
 * gauche, et la barre qui descend n'aurait de suspense que dans son dernier
 * centimètre. Une demi-part pour mille et moins, tout au bout.
 */
export function positionSurLaBarre(p: number): number {
  const PLANCHER = 0.005
  if (p >= 1) return 1
  if (p <= PLANCHER) return 0
  return Math.log(p / PLANCHER) / Math.log(1 / PLANCHER)
}

// ——— Ce que la page reçoit ———

export type ModeDeLAnnee = 'soirees' | 'jour' | 'campagne' | 'duels' | 'cabinet'

export const NOMS_DES_MODES: Readonly<Record<ModeDeLAnnee, string>> = {
  soirees: 'Les soirées',
  jour: 'Le quiz du jour',
  campagne: 'La campagne et les sentiers',
  duels: 'Les duels',
  cabinet: 'Le Cabinet',
}

/** Un joueur montré : son prénom et l'avatar qu'il porte (un seul avatar partout). */
export interface JoueurDeLAnnee extends ApparenceDeLAvatar {
  nom: string
  avatar: string
}

/** Une question retrouvée dans une soirée ou un quiz du jour. */
export interface QuestionDeLAnnee {
  texte: string
  reponse: string | null
  /** Le jour, `YYYY-MM-DD` (Paris). */
  le: string
  /** « chez Hugo » pour une soirée, null pour le quiz du jour. */
  chez: string | null
}

/**
 * L'année d'un joueur, telle que la page la montre : chaque section est null
 * quand il n'a rien à y dire — un écran n'existe que s'il a de quoi se
 * remplir, comme les faces de la carte.
 */
export interface AnneeDUnJoueur {
  annee: number
  joueur: JoueurDeLAnnee
  /** Le premier jour où il a joué dans l'année, et combien de jours en tout. */
  ouverture: { depuis: string; joursActifs: number }
  total: {
    questions: number
    parMode: ReadonlyArray<{ mode: ModeDeLAnnee; questions: number }>
    /** La part des joueurs de l'année qui en ont répondu moins (0 à 1), ou null. */
    plusQue: number | null
    /** La plus grosse borne ronde de bonnes réponses franchie (100, 500, 1 000…), et le jour. */
    jalon: { justes: number; le: string } | null
  }
  soirees: {
    nombre: number
    quizGagnes: number
    podiums: number
    /** Ses soirées, mois par mois, de janvier à décembre. */
    parMois: readonly number[]
    hotes: number
    /** L'hôte chez qui il a le plus joué, s'il y est allé au moins deux fois. */
    qg: { nom: string; soirees: number } | null
    plusGrande: { le: string; invites: number; chez: string | null } | null
  } | null
  reflexe: {
    /** Sa bonne réponse la plus rapide. */
    record: { ms: number; question: QuestionDeLAnnee | null }
    moyenMs: number
    plusVifQue: number | null
    /** Ses bonnes réponses seconde par seconde, de 0 à 19 s et plus. */
    histogramme: readonly number[]
  } | null
  categories: {
    reine: { categorie: string; qcm: number; justes: number } | null
    beteNoire: { categorie: string; qcm: number; justes: number; progres: number | null } | null
  } | null
  genie: {
    /** Sa bonne réponse quand la salle a le moins trouvé : `justes` sur `salle`, lui compris. */
    coup: (QuestionDeLAnnee & { salle: number; justes: number }) | null
    /** Sa réponse fausse quand la salle a le plus trouvé : la part de la salle qui l'avait. */
    piege: (QuestionDeLAnnee & { part: number }) | null
  } | null
  calendrier: {
    /** Les jours où il a joué le quiz du jour, `YYYY-MM-DD`. */
    jours: readonly string[]
    serie: number
    /** L'heure où il joue le plus souvent, en minutes depuis minuit (Paris), ou null. */
    heure: number | null
    /** Le jour de la semaine où il joue le plus (0 = lundi), sur combien de ces jours-là. */
    jourFetiche: { jour: number; fois: number; sur: number } | null
    champion: number
  } | null
  rival: {
    adversaire: JoueurDeLAnnee
    duels: number
    victoires: number
    defaites: number
  } | null
  duels: {
    nombre: number
    victoires: number
    /** Sa plus haute cote de l'année, et le jour. */
    coteMax: { cote: number; le: string } | null
  } | null
  acolyte: {
    ami: JoueurDeLAnnee
    soirees: number
    /** Les soirées où vous étiez tous deux sur le podium. */
    podiumsEnsemble: number
    /** Les soirées où il a fini devant son acolyte. */
    devant: number
  } | null
  collection: {
    avatars: number
    legendaires: readonly string[]
    compagnon: { nom: string | null; espece: string; depuis: string } | null
    depenses: number
    plusBelAchat: { nom: string; prix: number } | null
  } | null
  personnalite: PersonnaliteTiree & {
    /** Les joueurs de l'année qui l'ont, et combien ils sont en tout. */
    ont: number
    sur: number
    rarete: RareteDeLAnnee | null
  }
  // ——— Le deuxième lot d'écrans (le propriétaire, le 7 décembre 2026, après la première version) ———
  /**
   * « Les sous-catégories, les thèmes niche où la personne est plus forte ou plus mauvaise » : ses sous-thèmes du
   * catalogue (`SOUS_THEMES`), ses réponses de tous les modes fondues sous chacun, et parmi les plus joués seulement
   * (`seuilDesNiches`), le mieux et le moins bien réussi au regard de leur nombre (`borneDeWilson`) — deux distincts,
   * ou la forte seule. `questions` et `justes` disent la part brute.
   */
  niches: {
    forte: NicheDeLAnnee
    faible: NicheDeLAnnee | null
  } | null
  /**
   * « Le nombre total du quiz de l'appli et ton pourcentage » : la base de la campagne et ce qu'il en a vu, de
   * toujours ; toutes les réponses données sur FiestApp dans l'année, tous joueurs et tous modes, et les siennes.
   */
  base: {
    questions: number
    vues: number
    reponsesDeTous: number
    siennes: number
  } | null
  /**
   * « Ton niveau estimé, sur une échelle de personnages de Kaamelott » : son rang sur `ECHELLE_DE_KAAMELOTT`
   * (`rangDeKaamelott`), tiré de la part des joueurs de l'année qu'il dépasse au savoir (`scoreDeSavoir`) — dès
   * `KAAMELOTT_QCM_MIN` réponses dont la difficulté est connue (la campagne et les duels, le Pari et le Mot mystère du
   * Cabinet, le quiz du jour — chacune comparée à tous à la même marche de la même source), et `JOUEURS_POUR_COMPARER`
   * joueurs classés.
   */
  kaamelott: {
    rang: number
    /** La part des joueurs classés qu'il dépasse, de 0 à 1. */
    plusQue: number
  } | null
  /**
   * « Le profil le plus proche du nôtre, nos points forts et nos points faibles » : le joueur de l'année dont le savoir
   * ressemble le plus au sien (`ressemblanceDeSavoir`), leurs réussites catégorie par catégorie — celles qu'ils ont
   * tous deux à `JUMEAU_QCM_PAR_CATEGORIE` QCM au moins —, rangées de sa plus forte à sa plus faible. Ni un masqué, ni
   * un suspendu, ni un supprimé ; son prénom se lit comme partout (invariant 17).
   */
  jumeau: {
    ami: JoueurDeLAnnee
    ressemblance: number
    categories: ReadonlyArray<{ categorie: string; toi: number; lui: number }>
  } | null
  /**
   * « La personne la plus riche en confettis, la plus dépensière, celle qui a eu le plus d'Éclats » : les records du
   * serveur pour l'année, chacun son détenteur et sa valeur — le plus riche à son solde d'aujourd'hui, le plus
   * dépensier en confettis dépensés dans l'année, le plus d'Éclats tombés dans l'année (ni offerts, ni achetés) —, et
   * sa place à lui parmi tous. Ni un masqué ni un suspendu n'y paraît ; un record sans détenteur est null.
   */
  records: {
    riche: RecordDeLAnnee | null
    depensier: RecordDeLAnnee | null
    eclats: RecordDeLAnnee | null
  } | null
}

export interface NicheDeLAnnee {
  sousTheme: string
  categorie: string
  questions: number
  justes: number
}

export interface RecordDeLAnnee {
  detenteur: JoueurDeLAnnee
  valeur: number
  /** C'est lui. */
  toi: boolean
  /** Sa place à lui (1 = en tête), et parmi combien ; null s'il n'y figure pas (zéro). */
  rang: number | null
  sur: number
}

// ——— Le deuxième lot : ses règles pures ———

/**
 * Un sous-thème ne se juge qu'à ce nombre de réponses au moins, tous modes confondus. Huit d'abord, quand seule la
 * campagne comptait ; quinze depuis que ses réponses de tous les modes s'additionnent (le propriétaire, le 7 décembre
 * 2026 : « un minimum pour que ça compte ») — les comptes grandissent, et le seuil devait se sentir. C'est un plancher :
 * le vrai seuil suit son volume (`seuilDesNiches`).
 */
export const NICHE_QUESTIONS_MIN = 15

/**
 * Le seuil d'une niche, à son volume : le plus grand de `NICHE_QUESTIONS_MIN` et de la médiane de ses réponses par
 * sous-thème — tous ceux qu'il a joués, de tous les modes. Le propriétaire, le même jour : « j'ai fait 7000 questions
 * mais on me dit que je suis mauvais dans un sous-thème où j'ai répondu qu'à 15 questions, c'est pas représentatif ».
 * Un plancher fixe ne suffisait pas : seule la moitié la plus jouée de ses sous-thèmes peut être une niche. À cent
 * réponses, quinze suffisent ; à sept mille, un sous-thème de quinze n'est jamais « ton angle mort ».
 */
export function seuilDesNiches(comptes: readonly number[]): number {
  const joues = comptes.filter(n => Number.isFinite(n) && n > 0).sort((a, b) => a - b)
  if (joues.length === 0) return NICHE_QUESTIONS_MIN
  const milieu = joues.length >> 1
  const mediane = joues.length % 2 === 1 ? joues[milieu] : (joues[milieu - 1] + joues[milieu]) / 2
  // Arrondie au-dessus : on compte des réponses entières, et « au moins 17,5 » se lit « au moins 18 ».
  return Math.max(NICHE_QUESTIONS_MIN, Math.ceil(mediane))
}

/**
 * La confiance qu'on prend sur la part de bonnes réponses d'un sous-thème : 1,645, l'intervalle de Wilson à 90 %. La
 * part brute classait 100 % sur vingt devant 92 % sur trois cents, et 40 % sur vingt derrière 45 % sur quatre cents :
 * le hasard de vingt questions passait pour du savoir. Un choix de produit (`docs/reference/baremes.md`).
 */
export const Z_DES_NICHES = 1.645

/**
 * Une borne de l'intervalle de Wilson de `justes` sur `questions` : la part la plus basse (`basse`) ou la plus haute
 * (`haute`) que ces réponses laissent croire, d'autant plus serrée qu'elles sont nombreuses. La niche forte est celle
 * dont la borne basse est la plus haute — sûrement bonne —, l'angle mort celui dont la borne haute est la plus basse —
 * sûrement faible. Sans réponse, tout est possible : 0 en bas, 1 en haut.
 */
export function borneDeWilson(justes: number, questions: number, sens: 'basse' | 'haute', z: number = Z_DES_NICHES): number {
  if (!(questions > 0)) return sens === 'basse' ? 0 : 1
  const p = Math.max(0, Math.min(1, justes / questions))
  const z2 = z * z
  const centre = (p + z2 / (2 * questions)) / (1 + z2 / questions)
  const marge = (z / (1 + z2 / questions)) * Math.sqrt((p * (1 - p)) / questions + z2 / (4 * questions * questions))
  return sens === 'basse' ? Math.max(0, centre - marge) : Math.min(1, centre + marge)
}

/** Le niveau façon Kaamelott ne se dit qu'à ce nombre de réponses à difficulté connue. */
export const KAAMELOTT_QCM_MIN = 50

/**
 * L'échelle de Kaamelott, du moins savant au plus savant, dans l'ordre du propriétaire (le 7 décembre 2026 : « utilise
 * le mien, du moins intelligent au plus intelligent », treize marches, des paires de la série sur une seule) — « sans
 * que ce soit dégradant » : chacun un mot tendre, écrit avec nos mots, jamais une réplique de la série, protégée ; et
 * qui ne dit pas le genre de qui le lit (« La ruse et le sens pratique », pas « Rusé »). Un treizième des joueurs
 * classés par marche (`rangDeKaamelott`). Roparzh s'écrit comme dans la série.
 */
export const ECHELLE_DE_KAAMELOTT: ReadonlyArray<{ nom: string; phrase: string }> = [
  { nom: 'Le roi des Huns', phrase: 'La conquête d’abord, les questions ensuite : tu fonces, et tant pis pour les détails.' },
  { nom: 'Kadoc', phrase: 'Ta logique n’appartient qu’à toi, et elle a son charme.' },
  { nom: 'Roparzh et Guethenoc', phrase: 'Le bon sens des champs : tu sais ce qui pousse, le reste peut attendre.' },
  { nom: 'Yvain et Gauvain', phrase: 'L’envie d’apprendre, toujours : chaque partie t’enseigne quelque chose.' },
  { nom: 'Perceval et Karadoc', phrase: 'Le cœur avant la tête, et l’appétit avant tout : ton instinct a parfois raison.' },
  { nom: 'Merlin', phrase: 'Des connaissances bien à toi, dans des domaines où personne ne s’aventure.' },
  { nom: 'Guenièvre', phrase: 'La délicatesse avant tout : tu remarques ce que les autres ne voient pas.' },
  { nom: 'Bohort', phrase: 'Les bonnes manières, la culture, et un brin de prudence : tu en sais long.' },
  { nom: 'Le Maître d’armes', phrase: 'La rigueur de l’entraînement : tu t’exerces sans relâche, et ça se voit.' },
  { nom: 'Dame Séli', phrase: 'Un sens aigu des situations : on ne te la fait pas.' },
  { nom: 'Léodagan', phrase: 'La ruse et le sens pratique : tu vas droit à la bonne réponse.' },
  { nom: 'Lancelot', phrase: 'L’exigence et le sérieux : tu vises juste, et tu le sais.' },
  { nom: 'Arthur', phrase: 'La vue d’ensemble du roi : la bonne réponse, et le chemin pour y aller.' },
]

/** Son rang sur l'échelle (0 = le premier), de la part des joueurs qu'il dépasse : une part égale chacun. */
export function rangDeKaamelott(plusQue: number): number {
  const n = ECHELLE_DE_KAAMELOTT.length
  // Une part illisible (NaN) traversait chaque borne — `Math.min` et `Math.max` la rendent telle quelle — et donnait un
  // rang hors de l'échelle : elle se lit comme ne dépassant personne.
  const part = Number.isFinite(plusQue) ? plusQue : 0
  return Math.max(0, Math.min(n - 1, Math.floor(Math.max(0, Math.min(1, part)) * n)))
}

/**
 * Le savoir d'un joueur, au-delà de ce qu'on attendait de lui : la moyenne, sur ses réponses, de « juste » moins la
 * réussite de tous à la même difficulté (`attendu`). Une question difficile réussie vaut plus qu'une facile, et les
 * sentiers qui posent plus dur à qui monte ne le punissent pas : on le compare à ce que tous font au même niveau.
 * Une clé est une marche d'une source (`jour|difficile`, au serveur) : deux sources ne mesurent pas leurs marches de
 * la même façon, et une réponse ne se compare qu'à la sienne. Null sous `KAAMELOTT_QCM_MIN` réponses de difficulté
 * connue, toutes sources ensemble.
 */
export function scoreDeSavoir(
  parNiveau: Readonly<Record<string, { qcm: number; justes: number }>>,
  attendu: Readonly<Record<string, number>>,
): number | null {
  let qcm = 0
  let ecart = 0
  for (const [niveau, n] of Object.entries(parNiveau)) {
    const a = attendu[niveau]
    if (a === undefined || n.qcm <= 0) continue
    qcm += n.qcm
    ecart += n.justes - a * n.qcm
  }
  return qcm >= KAAMELOTT_QCM_MIN ? ecart / qcm : null
}

/** Une catégorie compte pour la ressemblance à ce nombre de QCM, chez l'un et chez l'autre. */
export const JUMEAU_QCM_PAR_CATEGORIE = 10
/** Et deux savoirs ne se comparent qu'à ce nombre de catégories en commun. */
export const JUMEAU_CATEGORIES_MIN = 5

/**
 * La ressemblance de deux savoirs, de 0 à 1 : un moins l'écart moyen de leurs réussites, catégorie par catégorie, sur
 * celles qu'ils ont tous deux à `JUMEAU_QCM_PAR_CATEGORIE` QCM — les mêmes forces et les mêmes faiblesses, au même
 * niveau. Null sous `JUMEAU_CATEGORIES_MIN` catégories communes.
 */
export function ressemblanceDeSavoir(
  a: Readonly<Record<string, { qcm: number; justes: number }>>,
  b: Readonly<Record<string, { qcm: number; justes: number }>>,
): number | null {
  let n = 0
  let ecart = 0
  for (const [categorie, x] of Object.entries(a)) {
    const y = b[categorie]
    if (!y || x.qcm < JUMEAU_QCM_PAR_CATEGORIE || y.qcm < JUMEAU_QCM_PAR_CATEGORIE) continue
    n++
    ecart += Math.abs(x.justes / x.qcm - y.justes / y.qcm)
  }
  return n >= JUMEAU_CATEGORIES_MIN ? 1 - ecart / n : null
}
