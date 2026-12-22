// L'Invasion : le mode où tout le serveur joue ensemble (le choix du
// propriétaire du 6 décembre 2026, après qu'un joueur a tenu les douze
// maîtres des sentiers : « un mode collaboratif où tout le serveur peut
// participer […] une invasion d'extraterrestres […] une map monde où il y a
// pleins de nodes avec des thèmes et des difficultés »). La maquette, les
// décisions et le plan : `retours/2026-12-06/l-invasion/`.
//
// Les Amnésiens dévorent le savoir du monde ; chaque bonne réponse lui en
// rend. La carte part de la France et gagne, territoire voisin après
// territoire voisin, jusqu'au vaisseau-mère. Chacun mène trois assauts par
// jour sur le front de son choix ; ce que la carte devient se relit des
// assauts et de leurs réponses, dans l'ordre du temps (`etatDeLaSaison`) —
// rien ne se compte à côté, et un barème changé se rejoue (invariant 14).
//
// Tout est pur : ni base, ni horloge. Le serveur l'applique, la page le
// montre. Les nombres sont des choix de produit (`docs/reference/baremes.md`) ;
// l'emprise des anneaux se règle au QG, sur le calibrage.

import { classer } from './classement'
import { jourAvant, jourDe } from './jour'
import { SUJETS, type FamilleDeSujet, type Sujet } from './sujets'
import { estUneSpecialite } from './sousThemes'
import type { Niveau, QuestionDeCampagne } from './campagne'
import type { Melange, RegleDuPalier } from './sentiers'
import type { ApparenceDeLAvatar } from './profil'

// ── La carte ──────────────────────────────────────────────────────────────

/** De l'Europe proche (1) à l'Asie et l'Océanie (4) ; le vaisseau-mère au bout (5). */
export type Anneau = 1 | 2 | 3 | 4 | 5
export const ANNEAUX: readonly Anneau[] = [1, 2, 3, 4, 5]

/** Le nom d'un anneau, tel que la page le dit : « Anneau 1 · l'Europe ». */
export const NOM_DE_L_ANNEAU: Readonly<Record<Anneau, string>> = {
  1: 'l’Europe',
  2: 'la Méditerranée et l’Est',
  3: 'les Amériques',
  4: 'l’Asie et l’Océanie',
  5: 'l’orbite',
}

export interface Territoire {
  /** La clé de son sujet de pays (`famille: 'pays'`, `shared/sujets.ts`) ; `vaisseau` pour le vaisseau-mère. */
  cle: string
  nom: string
  /** Son nom sur la carte, où la place manque. */
  court: string
  anneau: Anneau
  /**
   * Ses fronts, des sujets de la campagne, à trois places (le 13 décembre
   * 2026) : son pays, toujours, en premier ; son thème natif, seulement quand
   * le lien se comprend en une seconde ; son front de la saison, le dernier —
   * celui qu'une saison d'une autre époque de l'année changerait. Deux ou
   * trois, donc ; le vaisseau-mère garde ses trois, sans pays. Un thème peut
   * servir plusieurs territoires, si la base en tient assez pour tous
   * (`invasion-regles.test.ts`).
   */
  fronts: readonly [string, string] | readonly [string, string, string]
  /** Un bastion ne cède qu'à une escouade (`ESCOUADE`). */
  bastion: boolean
  /** Sa place sur la carte, en pourcentages de sa largeur et de sa hauteur. */
  x: number
  y: number
}

/** La base des résistants : déjà libre, jamais attaquée. */
export const BASE = { cle: 'france', nom: 'La France', court: 'France', x: 34.6, y: 35.3 } as const

export const VAISSEAU = 'vaisseau'

/** Un territoire à ses trois places : son pays, son thème natif s'il en a un, son front de la saison. */
const t = (cle: string, nom: string, court: string, anneau: Anneau, natif: string | null, deLaSaison: string, x: number, y: number, bastion = false): Territoire =>
  ({ cle, nom, court, anneau, fronts: natif ? [cle, natif, deLaSaison] : [cle, deLaSaison], bastion, x, y })

/**
 * Les vingt-cinq territoires, puis le vaisseau-mère. Les places viennent de
 * la maquette (358 × 300), en pourcentages : la carte se dessine à toutes
 * les tailles, comme le panorama des sentiers. Les bastions — la Russie, les
 * États-Unis, la Chine, l'Australie et le vaisseau — ne cèdent qu'à une
 * escouade.
 *
 * Les fronts ont trois places depuis le 13 décembre 2026, une semaine avant
 * la première saison (du 19 décembre au 3 janvier). **Le pays**, toujours,
 * en premier (« est-ce que l'on garde le thème du pays ? Je trouve ça
 * bien », le propriétaire, le 12). **Son thème natif**, seulement quand le
 * lien se comprend en une seconde — Halloween en Irlande, Harry Potter au
 * Royaume-Uni, Pokémon au Japon — : « j'aimerais que les thèmes soient bien
 * en rapport avec le pays » ; la révision de la veille avait gardé des
 * voisins sans lien (la santé aux Pays-Bas, Lost en Asie du Sud-Est), ils
 * sont partis, et un pays sans thème évident n'en a pas (les Pays-Bas,
 * l'Amérique du Sud, l'Inde). **Son front de la saison**, le dernier :
 * « Comme c'est un event de Noël, j'aimerais avoir tous les thèmes de
 * Noël » — les douze y sont, l'hiver et le Nouvel An compris, chacun là
 * où il se comprend (les chants en
 * Irlande et en Autriche, les décors en Allemagne et en Italie, la table en
 * Pologne et au Portugal, le Nouvel An en Grèce, en Chine et en Asie du
 * Sud-Est). Une saison d'été ne changerait que cette place-là.
 *
 * Un même thème sert donc plusieurs territoires (la danse en Autriche et en
 * Russie, les animaux en Afrique et en Australie, « Noël autour du monde »
 * sur quatre) : ce qui le borne est la base — sa réserve tient le mélange de
 * chacun de ses territoires, deux fois chacun (`invasion-regles.test.ts`).
 * « Noël autour du monde », le front des pays lointains (l'Afrique, le
 * Mexique, le Japon, l'Australie), n'avait que 26 difficiles pour les 36
 * que quatre territoires demandent : le Japon et l'Australie ont attendu sur
 * `noel` les 57 questions hors d'Europe rangées le même jour.
 */
export const TERRITOIRES: readonly Territoire[] = [
  t('irlande', 'L’Irlande', 'Irlande', 1, 'halloween', 'noel-chants', 27.9, 18.7),
  t('royaume-uni', 'Le Royaume-Uni', 'Royaume-Uni', 1, 'harry-potter', 'contes-hiver', 38.5, 14.7),
  t('pays-nordiques', 'Les pays nordiques', 'Nordiques', 1, 'hiver', 'pere-noel', 53.1, 7.3),
  t('pays-bas', 'Les Pays-Bas', 'Pays-Bas', 1, null, 'cadeaux', 45.3, 26.7),
  t('allemagne', 'L’Allemagne', 'Allemagne', 1, 'seconde-guerre-mondiale', 'noel-decors', 58.1, 29.3),
  t('pologne', 'La Pologne', 'Pologne', 1, 'pionnieres', 'noel-table', 68.2, 22),
  t('autriche', 'L’Autriche', 'Autriche', 1, 'danse', 'noel-chants', 59.8, 38.7),
  t('espagne', 'L’Espagne', 'Espagne', 1, 'espagnol', 'cadeaux', 29.1, 50),
  t('portugal', 'Le Portugal', 'Portugal', 1, 'mer', 'noel-table', 17.9, 55.3),
  t('italie', 'L’Italie', 'Italie', 1, 'renaissance', 'noel-decors', 49.2, 48),
  t('grece', 'La Grèce', 'Grèce', 1, 'mythes-legendes', 'nouvel-an', 62, 54),
  t('russie', 'La Russie', 'Russie', 2, 'danse', 'contes-hiver', 79.9, 15.3, true),
  t('turquie', 'La Turquie', 'Turquie', 2, 'antiquite', 'pere-noel', 73.7, 44),
  t('egypte', 'L’Égypte', 'Égypte', 2, 'mysteres', 'famille', 65.9, 68),
  t('afrique', 'L’Afrique', 'Afrique', 2, 'animaux', 'noel-monde', 49.2, 80),
  t('canada', 'Le Canada', 'Canada', 3, 'francais', 'hiver', 9.5, 20.7),
  t('etats-unis', 'Les États-Unis', 'États-Unis', 3, 'disney', 'noel-films', 10.1, 38.7, true),
  t('mexique', 'Le Mexique', 'Mexique', 3, 'terre-espace', 'noel-monde', 8.4, 62),
  t('amerique-du-sud', 'L’Amérique du Sud', 'Amérique du Sud', 3, null, 'noel', 19, 80),
  t('chine', 'La Chine', 'Chine', 4, 'inventions', 'nouvel-an', 88.8, 30.7, true),
  t('coree', 'La Corée', 'Corée', 4, 'jeux-video', 'noel', 83.8, 42.7),
  t('japon', 'Le Japon', 'Japon', 4, 'pokemon', 'noel-monde', 95, 46.7),
  t('inde', 'L’Inde', 'Inde', 4, null, 'famille', 80.4, 63.3),
  t('asie-du-sud-est', 'L’Asie du Sud-Est', 'Asie du S.-E.', 4, 'plongee', 'nouvel-an', 89.9, 75.3),
  t('australie', 'L’Australie', 'Australie', 4, 'animaux', 'noel-monde', 88.3, 89.3, true),
  // Le vaisseau-mère n'a pas de pays : ses trois fronts sont ceux de l'espace, quelle que soit la saison.
  { cle: VAISSEAU, nom: 'Le vaisseau-mère', court: 'Vaisseau-mère', anneau: 5, fronts: ['astronomie', 'star-wars', 'stargate'], bastion: true, x: 91.1, y: 6.7 },
]

const PAR_CLE: ReadonlyMap<string, Territoire> = new Map(TERRITOIRES.map(x => [x.cle, x]))
export const territoire = (cle: unknown): Territoire | null => (typeof cle === 'string' ? PAR_CLE.get(cle) ?? null : null)

/**
 * Les routes de la carte, dans les deux sens. La France touche l'Irlande, le
 * Royaume-Uni, les Pays-Bas, l'Espagne et l'Italie ; l'Atlantique mène au
 * Canada et à l'Amérique du Sud, la Méditerranée à l'Afrique et à l'Égypte.
 * Le vaisseau-mère n'a pas de voisin : il s'ouvre au nombre (`VAISSEAU_A`).
 */
const LIENS: readonly (readonly [string, string])[] = [
  ['france', 'irlande'], ['france', 'royaume-uni'], ['france', 'pays-bas'], ['france', 'espagne'], ['france', 'italie'],
  ['irlande', 'royaume-uni'], ['irlande', 'canada'],
  ['royaume-uni', 'pays-bas'], ['royaume-uni', 'pays-nordiques'],
  ['pays-nordiques', 'allemagne'], ['pays-nordiques', 'russie'],
  ['pays-bas', 'allemagne'], ['allemagne', 'pologne'], ['allemagne', 'autriche'],
  ['espagne', 'portugal'], ['espagne', 'afrique'], ['portugal', 'amerique-du-sud'],
  ['italie', 'autriche'], ['italie', 'grece'], ['pologne', 'russie'],
  ['grece', 'turquie'], ['grece', 'egypte'], ['turquie', 'russie'], ['turquie', 'inde'],
  ['egypte', 'afrique'], ['russie', 'chine'], ['chine', 'coree'], ['coree', 'japon'],
  ['chine', 'inde'], ['inde', 'asie-du-sud-est'], ['asie-du-sud-est', 'australie'],
  ['canada', 'etats-unis'], ['etats-unis', 'mexique'], ['mexique', 'amerique-du-sud'],
]

const VOISINS: ReadonlyMap<string, readonly string[]> = (() => {
  const v = new Map<string, string[]>()
  for (const [a, b] of LIENS) {
    v.set(a, [...(v.get(a) ?? []), b])
    v.set(b, [...(v.get(b) ?? []), a])
  }
  return v
})()

export const voisinsDe = (cle: string): readonly string[] => VOISINS.get(cle) ?? []
/** Les routes, pour dessiner la carte : chacune une fois. */
export const ROUTES_DE_LA_CARTE = LIENS

// ── Les assauts ───────────────────────────────────────────────────────────

/** Un assaut par repas : assez pour revenir chaque jour, pas assez pour qu'un seul fasse tout. */
export const ASSAUTS_PAR_JOUR = 3

/**
 * Le renfort (le choix du propriétaire du 12 décembre 2026 : « Le renfort
 * c'est bien », sur la conception `retours/2026-12-12/renforts-et-batailles.md`,
 * A1) : ses trois missions du jour faites — le tampon du jour —, un assaut de
 * plus ce jour de Paris-là. Il se mérite en jouant ailleurs, beaucoup : un
 * seul, perdu à minuit. Le pli ne le connaît pas, seul le quota du départ le
 * lit (`InvasionStore.commencer`) : il ne rejoue rien de la saison.
 */
export const ASSAUTS_DE_RENFORT = 1

/**
 * L'assaut acheté (le même jour : « pouvoir acheter un assaut avec des
 * confettis, mais ça doit coûter cher genre 200 confettis. Ça permettra aux
 * gens forts, si à la fin il manque, ils peuvent épuiser leur réserve pour
 * ça. ») : un choix de produit (`docs/reference/baremes.md`). Sans plafond
 * par jour — le prix est la limite —, il ne se stocke pas : il s'achète en
 * lançant l'assaut, l'achat et le départ écrits d'un même lot. Un assaut
 * rend une dizaine de confettis : on paie pour jouer, et c'est voulu.
 */
export const PRIX_D_UN_ASSAUT = 200

/**
 * Les assauts qu'un jour permet : trois, le renfort si son tampon est posé ce
 * jour-là, et ceux qu'il a achetés ce jour-là — un renfort gagné après un
 * achat reste dû.
 */
export const assautsPermis = (renfort: boolean, achetes: number): number => ASSAUTS_PAR_JOUR + (renfort ? ASSAUTS_DE_RENFORT : 0) + achetes
export const QUESTIONS_PAR_ASSAUT = 10
/** Sept sur dix, comme une étape de parcours : la même exigence que dix sur seize. */
export const SEUIL_D_UN_ASSAUT = 7

/**
 * Les mélanges des anneaux, dans la forme d'une règle de palier
 * (`RegleDuPalier`, que le tirage des épreuves lit telle quelle) : plus on va
 * loin, plus c'est dur — le souhait du propriétaire. Des faciles et des
 * moyennes en Europe, des expertes en Asie, surtout des expertes au
 * vaisseau.
 */
const MELANGES: Readonly<Record<Anneau, Melange>> = {
  1: { facile: 5, moyen: 5 },
  2: { facile: 2, moyen: 5, difficile: 3 },
  3: { moyen: 4, difficile: 5, expert: 1 },
  4: { moyen: 2, difficile: 5, expert: 3 },
  5: { difficile: 4, expert: 6 },
}

export function regleDeLAnneau(anneau: Anneau): RegleDuPalier {
  return {
    n: anneau,
    melange: MELANGES[anneau],
    seuil: SEUIL_D_UN_ASSAUT,
    avatar: null,
    maitre: false,
    // Une chance sur deux au hasard : laissée à l'Europe, comme aux premiers paliers.
    sansVraiFaux: anneau >= 2,
    // Un sujet traverse les catégories : chaque sous-thème a son tour.
    touteLaCategorie: true,
  }
}

/** Ce qu'une bonne réponse retire d'emprise : une experte pèse cinq faciles. */
export const DEGATS: Readonly<Record<Niveau, number>> = { facile: 1, moyen: 2, difficile: 3, expert: 5 }
/** Ce que rapporte de plus un assaut réussi, à sa septième bonne réponse. */
export const ASSAUT_REUSSI = 5

/**
 * L'emprise d'un territoire de chaque anneau, d'office : le QG la règle
 * avant la saison, ou pour un anneau que le front n'a pas encore atteint
 * (`EmpriseDesAnneaux`), et une saison garde celle de sa programmation. Le
 * calibrage du 6 décembre 2026 (`server/scripts/calibrage-invasion.ts`) la
 * fixe pour que le vaisseau tombe une saison sur cinq à dix joueurs par jour,
 * l'activité de la campagne en novembre 2026 : le fond vers le quatrième
 * jour, le thème vers le neuvième, le compagnon vers le treizième. Elle est
 * très sensible à l'activité — à sept joueurs par jour, personne n'atteint le
 * compagnon ; à treize, le vaisseau tombe presque toujours : le QG la règle
 * en cours de saison sur les anneaux que le front n'a pas encore atteints.
 * Relevée de 10 % le 12 décembre 2026 (200 / 320 / 400 / 480 / 1 200 avant),
 * pour le renfort : si la moitié de ceux qui mènent leurs trois le gagnent,
 * +9 % d'assauts faisaient tomber le vaisseau 45 % des saisons au lieu de 23
 * (la conception, A1, et `calibrage-invasion.ts --renfort`). Les assauts
 * achetés n'y sont pas comptés : personne ne sait d'avance combien en
 * achèteront — le QG règle encore le vaisseau sur ce qui arrive.
 * Relevée de 45 % le 14 décembre 2026, arrondie à la dizaine (220 / 352 / 440 / 528 / 1 320 avant),
 * pour la charge — confirmée par le propriétaire le 15 décembre 2026 (« 45 % », plutôt que × 1,6) : chacun en mène une par
 * jour en plus de ses assauts, douze bonnes réponses et demie en moyenne,
 * jusqu'aux expertes, en double la bataille gagnée. À l'emprise d'avant, dix
 * joueurs par jour qui la mènent sept fois sur dix faisaient tomber le
 * compagnon vers le jour 10 et le vaisseau toutes les saisons ; à celle-ci,
 * le compagnon vers le jour 13 (93 % des saisons), le vaisseau 33 %
 * (`calibrage-invasion.ts --renfort 0.5 --batailles`) — puis 95 % et 45 % le
 * lendemain, quand le lieu libéré dans la journée a cessé de perdre son coup ;
 * à 85 charges sur 100, 80 %, et 90 % si tous la mènent. Plus lourde
 * (× 1,6), elle rendait le compagnon presque hors d'atteinte à sept joueurs.
 */
export const EMPRISE_PAR_ANNEAU: Readonly<Record<Anneau, number>> = { 1: 320, 2: 510, 3: 640, 4: 770, 5: 1910 }
export type EmpriseDesAnneaux = Readonly<Partial<Record<Anneau, number>>>

export const empriseDe = (x: Territoire, reglee?: EmpriseDesAnneaux): number => reglee?.[x.anneau] ?? EMPRISE_PAR_ANNEAU[x.anneau]

// ── Les bonus ─────────────────────────────────────────────────────────────

/**
 * Le bonus d'un front : la brèche d'un assaut réussi, l'escouade complète. Ils ne
 * s'additionnent pas — le plus fort compte : un front n'a pas à empiler deux
 * bonus pour rester juste. Le tir groupé, lui, s'y ajoute : il récompense
 * d'être plusieurs, pas un geste. La réussite d'un assaut, elle, ne prend pas
 * le bonus du front.
 *
 * L'appel du Général (+50 % sur deux territoires choisis la veille par qui
 * tenait les douze maîtres des sentiers) est parti le 13 décembre 2026,
 * avant la première saison : mesuré en production, une seule personne tenait
 * les douze maîtres — l'appel aurait été la décision de la même personne
 * seize jours durant.
 */
export const BRECHE = 2
export const ESCOUADE_COMPLETE = 1.5
export const TIR_GROUPE = 1.25

/** La brèche dure un jour : ce que l'un ouvre, les autres ont le temps de s'y engouffrer. */
export const BRECHE_MS = 24 * 3_600_000
/**
 * Un assaut réussi sur trois ouvre une brèche, qui que ce soit qui l'ait mené (le choix du propriétaire du 22 décembre
 * 2026) : il fallait être maître du sentier du front, et deux joueurs sur treize en avaient ouvert trente-cinq des
 * quarante et une. Une sur trois garde à peu près leur nombre — quarante et une pour cent trente assauts réussis —, donc
 * l'allure de la carte. Tiré une fois, à la fin de l'assaut, et écrit avec elle : le pli ne tire rien.
 */
export const CHANCE_DE_BRECHE = 1 / 3
/** Trois résistants différents sur un territoire le même jour de Paris. */
export const RESISTANTS_DU_TIR_GROUPE = 3

/**
 * Un bastion garde les dégâts en attente : trois résistants différents qui
 * réussissent leur assaut en quarante-huit heures les font tomber d'un coup,
 * au bonus de l'escouade ; sinon ils tombent à l'échéance, sans lui — une
 * bonne réponse compte toujours.
 */
export const ESCOUADE = { resistants: 3, dureeMs: 48 * 3_600_000 } as const

/**
 * La riposte : à minuit (Paris), un territoire du front que personne n'a
 * touché ni ce jour-là ni la veille regagne 5 % de son emprise. Un
 * territoire libéré ne se perd jamais : une saison ne recule pas pendant
 * les vacances.
 */
export const RIPOSTE = 0.05

/** Le vaisseau-mère s'ouvre quand vingt territoires sont libérés. */
export const VAISSEAU_A = 20

// ── La bataille du jour ───────────────────────────────────────────────────
//
// Le souhait du propriétaire, le 12 décembre 2026 : « je veux mettre en jeu
// une sorte de bataille que l'on peut activer où on peut choisir un thème de
// notre choix. Je trouve dommage de ne pas avoir à disposition tout ce que
// l'application peut procurer » ; « un truc un peu épique où tout le monde
// peut rejoindre » ; « J'aimerais que l'on ait tout le 19, bataille y
// compris ». La conception : `retours/2026-12-12/renforts-et-batailles.md`,
// B1 ; les règles validées le 13 décembre 2026 s'en écartent : le thème se
// vote la veille, le lieu se fixe seul à minuit.
//
// La veille, chaque résistant qui a mené un assaut dans la saison a une voix,
// qu'il pose sur un sujet du catalogue ; à minuit, le plus rallié l'emporte,
// et la plus ancienne voix posée dessus fait le Général du jour. Le serveur
// fige ce résultat (`invasion_batailles`) ; le pli, lui, fixe le lieu — le
// bastion du front le plus tenu, sinon le territoire du front qui garde le
// plus d'emprise — et ce jour-là, tout ce qui tombe sur ce territoire, quel
// que soit le front, attend minuit : la jauge pleine et trois résistants, il
// tombe d'un coup au bonus de la bataille (`BATAILLE`), sinon tel quel.
// Aucun assaut de plus : elle se prend sur ceux du jour.

/**
 * Ce que multiplie une bataille gagnée — tout ce qui attendait minuit sur son
 * territoire : ×2 (le choix du propriétaire du 13 décembre 2026). À +50 %,
 * mesurée (`calibrage-invasion.ts --batailles`, dix joueurs par jour, la
 * moitié des assauts dans la bataille), elle n'était pas neutre : le vaisseau
 * tombait 3 % des saisons au lieu de 25 — tout attend minuit sur l'ennemi le
 * plus fort, ce qui déborde d'un territoire tombé d'un coup se perd, et son
 * front facile frappe moins qu'un front lointain. À ×2, 30 %, et elle reste
 * gagnable et perdable (73 %) ; le tableau entier est à « La bataille du
 * jour » de la règle et de `docs/reference/baremes.md`. Le plus fort bonus
 * compte : la brèche (×2) est désormais à égalité, elle ne passe
 * plus devant — sur la même réponse, l'une ou l'autre, jamais les deux.
 * Toutes les phrases de la page le lisent par `bonusDit`.
 */
export const BATAILLE = 2

/**
 * L'objectif d'une bataille, en bonnes réponses par tête, selon l'anneau de
 * son territoire : multiplié par les résistants venus la veille, trois têtes
 * au moins (`TETES_D_UNE_BATAILLE`). Figé avec la bataille à minuit : un
 * réglage de plus tard ne rejoue pas une bataille passée. Depuis la charge
 * (le 14 décembre 2026), le même à chaque anneau : l'échelle de la charge ne
 * dépend pas de l'anneau, une charge y répond aussi loin à l'Irlande qu'au
 * vaisseau — 12,7 bonnes réponses en moyenne. Mesuré ce jour-là
 * (`calibrage-invasion.ts --batailles`, dix joueurs par jour, renfort à la
 * moitié) : à huit, gagnée 71 % des jours quand chacun mène sa charge sept
 * fois sur dix, la cible ; 82 % à sept, 52 % à neuf, 40 % à dix. Avant la
 * charge, 13, 10, 7, 5,5 et 3,5 : le front de la bataille, facile à moyen,
 * se jouait en assauts de dix questions.
 *
 * Cinq depuis le 22 décembre 2026 (le propriétaire) : les vrais joueurs sont
 * moins forts que ceux du calibrage — 6,6 bonnes réponses par charge, pas
 * 12,7 — et tous ne reviennent pas le lendemain ; à huit, 54 sur 96 puis 58
 * sur 80, deux batailles tenues de suite ; à six, elles l'auraient encore
 * été.
 */
export const OBJECTIF_PAR_TETE: Readonly<Record<Anneau, number>> = { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5 }

/** Une bataille compte au moins trois têtes : à un ou deux venus la veille, l'objectif ne tombe pas à rien. */
export const TETES_D_UNE_BATAILLE = 3

/** Une bataille ne se gagne qu'à trois résistants différents : un joueur seul ne la gagne pas. */
export const RESISTANTS_D_UNE_BATAILLE = 3

/**
 * La charge (le choix du propriétaire, le 14 décembre 2026 : « le front est jouable une unique fois et ne compte pas
 * comme un assaut, et ce n'est pas un nombre fixe de réponses mais comme les séries, où le principe est d'aller le plus
 * loin possible pour infliger le plus de dégâts. On a aussi 3 vies. ») : une série dont la difficulté monte, marche par
 * marche, quel que soit l'anneau. Faciles et moyennes sans plafond, un très bon joueur répondait à soixante-dix
 * questions et faisait onze fois plus qu'un faible ; la difficulté qui monte arrête la série d'elle-même vers vingt
 * questions, et l'écart retombe à quatre (les mesures du coordinateur, aux taux du calibrage).
 */
export const ECHELLE_DE_LA_CHARGE: readonly { niveau: Niveau; questions: number }[] = [
  { niveau: 'facile', questions: 6 },
  { niveau: 'moyen', questions: 6 },
  { niveau: 'difficile', questions: 6 },
  { niveau: 'expert', questions: 6 },
]
/** Vingt-quatre questions au plus : l'échelle entière. */
export const QUESTIONS_D_UNE_CHARGE = ECHELLE_DE_LA_CHARGE.reduce((n, m) => n + m.questions, 0)
/** La troisième erreur termine la charge, comme une série de la campagne. */
export const VIES_D_UNE_CHARGE = 3

/**
 * Ce que la base doit tenir d'un sujet pour qu'il soit le thème d'une bataille : deux charges à chaque marche, une
 * seule aux expertes — douze faciles, douze moyennes, douze difficiles, six expertes.
 */
export const RESERVE_D_UNE_BATAILLE: Readonly<Record<Niveau, number>> = { facile: 12, moyen: 12, difficile: 12, expert: 6 }

/**
 * Un bonus tel que la page l'écrit : 1,5 → « +50 % », 2 → « ×2 », 2,5 → « ×2,5 ». Toutes les phrases de la bataille
 * le lisent (la pastille, son front, la fin d'un assaut, la feuille du vote, la chronique, le tutoriel) : le jour où
 * `BATAILLE` change, une seule constante bouge, et rien n'affiche « +50 % » à tort.
 */
export function bonusDit(bonus: number): string {
  if (bonus >= 2) return `×${String(Math.round(bonus * 100) / 100).replace('.', ',')}`
  return `+${Math.round((bonus - 1) * 100)} %`
}

/**
 * Le même bonus au bout d'une phrase, après « tout tombe » : 2 → « en double », 3 → « au triple », sinon « à +50 % »,
 * « à ×2,5 ». « Tout tombe ×2 » ne se dit pas ; le tutoriel et les phrases en entier le lisent d'ici.
 */
export function tombeAuBonus(bonus: number): string {
  if (bonus === 2) return 'en double'
  if (bonus === 3) return 'au triple'
  return `à ${bonusDit(bonus)}`
}

/**
 * Ce qui manque encore à une bataille pour être gagnée à minuit — des bonnes réponses, des résistants, les deux —, ou
 * null si elle l'est déjà. La jauge pleine à deux résistants n'est pas une victoire : l'écran ne passe en or, et ne
 * promet le bonus, qu'une fois les deux tenus.
 */
export function ceQuiManqueALaBataille(b: { justes: number; objectif: number; resistants: number }): string | null {
  const justes = Math.max(0, b.objectif - b.justes)
  const tetes = Math.max(0, RESISTANTS_D_UNE_BATAILLE - b.resistants)
  const manque = [
    ...(justes > 0 ? [`${justes} bonne${justes > 1 ? 's' : ''} réponse${justes > 1 ? 's' : ''}`] : []),
    ...(tetes > 0 ? [tetes === 1 ? 'un résistant' : `${tetes} résistants`] : []),
  ]
  return manque.length ? `encore ${manque.join(' et ')}` : null
}

/**
 * Les fronts de la fiche d'un territoire : celui qui se pose en grand (`tete`), puis les autres, serrés. Le front de la
 * bataille du jour, s'il se livre ici ; un assaut laissé sur le front de la bataille d'hier — qui n'est plus du
 * territoire — passe devant lui : sans cela, la fiche ne montrait pas le front de l'assaut à reprendre, verrouillait
 * tous les autres et n'en cochait aucun. Sans l'un ni l'autre, les fronts du territoire, tous à la même taille.
 */
export function frontsDeLaFiche(fronts: readonly string[], bataille: string | null, repris: string | null, surprise: string | null = null): { tete: string | null; autres: string[] } {
  // La surprise du jour en troisième, après les fronts du territoire ; le jour d'une bataille sur le même thème, elle
  // n'y paraît qu'une fois, en front de bataille — et l'assaut laissé sur la surprise d'hier passe en grand.
  const offerts = surprise && !fronts.includes(surprise) ? [...fronts, surprise] : [...fronts]
  const enPlus = repris && !offerts.includes(repris) && repris !== bataille ? repris : null
  const tete = enPlus ?? bataille
  if (!tete) return { tete: null, autres: offerts }
  return { tete, autres: [...(enPlus && bataille ? [bataille] : []), ...offerts.filter(f => f !== tete && f !== bataille)] }
}

/**
 * Les fronts qu'un territoire offre aux assauts ce jour-là : les siens, puis la surprise du jour. Le jour d'une bataille
 * sur ce territoire, son thème n'est plus un front d'assaut (le 14 décembre 2026) : il ne se joue qu'en charge, une
 * fois — même s'il est aussi un front du territoire, il n'y paraît qu'une fois, en charge. Une brèche dure vingt-quatre
 * heures, plus que le front qui l'a vue s'ouvrir : la vue ne dit que celles des fronts offerts (`territoiresVus`),
 * sans quoi la fiche choisissait d'office un front qu'elle ne montrait pas, et « Lancer l'assaut » se le voyait
 * refuser. Le pli, lui, paie la brèche d'un assaut repris sur un front parti.
 */
export function frontsOfferts(cle: string, bataille: { territoire: string | null; sujet: string } | null, surprise: string | null = null): string[] {
  const fronts = [...(territoire(cle)?.fronts ?? [])]
  if (surprise && !fronts.includes(surprise)) fronts.push(surprise)
  return bataille && bataille.territoire === cle ? fronts.filter(f => f !== bataille.sujet) : fronts
}

// ── Le thème surprise du jour ─────────────────────────────────────────────
//
// Le souhait du propriétaire, le 13 décembre 2026 : « Pour les pays qui n'ont
// pas 3 thèmes propres, peut-être mettre un thème aléatoire ? car 2 c'est un
// peu pauvre. » Les territoires sans thème natif — les Pays-Bas, l'Amérique
// du Sud, l'Inde — reçoivent un troisième front, tiré au sort parmi les
// sujets du catalogue. **Il change chaque jour à minuit de Paris, le même
// pour tous** — proposé par le coordinateur, confirmé par le propriétaire le
// même jour (« avec le tirage quotidien »). Fixé pour la saison, un thème au hasard ressemblerait au lien
// arbitraire retiré le 12 décembre (« son thème natif seulement quand le lien
// se comprend en une seconde ») ; changé chaque jour et marqué « Surprise »,
// l'absence de lien est le jeu. Rien n'est écrit : une fonction pure de la
// saison, du jour et du territoire, que le serveur lit à son horloge
// (invariant 6) et dont la vue porte le résultat. La difficulté reste celle
// de l'anneau (`regleDeLAnneau`) : aucun barème ne bouge, et le pli ne la
// connaît pas — un assaut porte son front, quel qu'il soit.

/**
 * Combien de jours dure une surprise : un, d'office. Le propriétaire peut vouloir un thème fixe pour la saison — c'est
 * cette seule constante qui change (seize, ou plus : le rang du jour reste zéro).
 */
export const JOURS_D_UNE_SURPRISE = 1

/** Les familles du catalogue où la surprise se tire : ni un pays — un autre pays sur un pays — ni une fête. */
export const FAMILLES_DE_LA_SURPRISE: readonly FamilleDeSujet[] = ['theme', 'univers', 'epoque', 'fil']

/**
 * Les sujets écartés de la surprise, chacun sa raison. Un candidat doit tenir quatre fois le mélange de chacun des
 * anneaux où elle se tire (`invasion-regles.test.ts`, sur la base livrée) : celui qui ne tient pas vient ici, il ne
 * fait pas baisser le seuil.
 */
export const ECARTES_DE_LA_SURPRISE: Readonly<Record<string, string>> = {
  // Mesurés le 13 décembre 2026 : neuf expertes chacun, pour douze à l'anneau de l'Inde (trois par assaut, quatre fois).
  friends: 'neuf expertes : ne tient pas quatre fois le mélange de l’anneau 4',
  'game-of-thrones': 'neuf expertes : ne tient pas quatre fois le mélange de l’anneau 4',
}

/** Les territoires qui ont une surprise : ceux qui n'ont que deux fronts (pas de thème natif), jamais le vaisseau. */
export const TERRITOIRES_A_SURPRISE: readonly string[] = TERRITOIRES.filter(x => x.cle !== VAISSEAU && x.fronts.length < 3).map(x => x.cle)

/**
 * Les candidats, dans l'ordre du catalogue : les familles de la surprise, moins le front fixe d'un territoire de la
 * carte — sa réserve est déjà comptée pour ses territoires (la réserve d'un front partagé), une surprise de plus la
 * partagerait sans qu'aucune épreuve ne le recompte —, moins les écartés.
 */
export const CANDIDATS_DE_LA_SURPRISE: readonly string[] = (() => {
  const fixes = new Set(TERRITOIRES.flatMap(x => x.fronts))
  return SUJETS.filter(s => FAMILLES_DE_LA_SURPRISE.includes(s.famille) && !fixes.has(s.cle) && !(s.cle in ECARTES_DE_LA_SURPRISE)).map(s => s.cle)
})()

/** Un hasard semé, le même partout : FNV-1a sur la graine, puis mulberry32. Pur, sans `Math.random`. */
function hasardSeme(graine: string): () => number {
  let h = 0x811c9dc5
  for (let i = 0; i < graine.length; i++) h = Math.imul(h ^ graine.charCodeAt(i), 0x01000193)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Le nombre de jours de Paris du premier au second (« 2026-12-19 » → « 2026-12-21 » : 2). */
const joursEntre = (de: string, a: string) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000)

/**
 * Le thème surprise d'un territoire un jour de Paris, ou null — un territoire à trois fronts, le vaisseau, un jour
 * avant la saison. Les candidats mélangés une fois par saison (semés par son identifiant), puis distribués par le rang
 * du jour et celui du territoire : trois thèmes différents chaque jour, et aucun deux fois dans la saison tant que la
 * liste le permet — seize jours, trois territoires, quarante-huit tirages ; au-delà, la liste recommence dans le même
 * ordre. **Un catalogue changé en cours de saison** (un sujet ajouté, écarté, devenu front fixe) rebat le mélange : les
 * surprises des jours à venir changent, celles du jour aussi — un assaut laissé sur l'ancienne se reprend quand même
 * (`reprise`), comme sur le front d'une bataille passée.
 */
export function surpriseDuJour(
  saison: { id: string; debut: number },
  jour: string,
  cle: string,
  candidats: readonly string[] = CANDIDATS_DE_LA_SURPRISE,
  periode: number = JOURS_D_UNE_SURPRISE,
): string | null {
  const rangDuTerritoire = TERRITOIRES_A_SURPRISE.indexOf(cle)
  const ecart = joursEntre(jourDe(saison.debut), jour)
  if (rangDuTerritoire < 0 || ecart < 0 || candidats.length === 0) return null
  const hasard = hasardSeme(`surprise|${saison.id}`)
  const melange = [...candidats]
  for (let i = melange.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1))
    ;[melange[i], melange[j]] = [melange[j], melange[i]]
  }
  const rangDuJour = Math.floor(ecart / Math.max(1, periode))
  return melange[(rangDuJour * TERRITOIRES_A_SURPRISE.length + rangDuTerritoire) % melange.length]
}

/**
 * Le thème d'une bataille tirée au sort, quand personne n'a voté la veille (le choix du propriétaire, le 13 décembre
 * 2026 : « Je veux bien une bataille tirée au sort quand personne n'a voté, sans Général ») : semé par la saison et le
 * jour, le même hasard semé que la surprise — un redémarrage tire le même —, parmi les candidats que le serveur passe
 * (`candidatsAuTirage`). Null sans candidat : pas de bataille ce jour-là. Le serveur la fige comme une bataille votée :
 * une base qui change ensuite ne la rebat pas.
 */
export function sujetTireAuSort(saison: string, jour: string, candidats: readonly string[]): string | null {
  if (candidats.length === 0) return null
  return candidats[Math.floor(hasardSeme(`bataille|${saison}|${jour}`)() * candidats.length)]
}

/**
 * Un thème de passionné : il tient une spécialité de sa catégorie (`SOUS_THEMES`, `specialite`) — celle que la campagne
 * ne sert déjà qu'une fois sur trois (`TOURS_D_UNE_SPECIALITE`).
 */
const estDePassionne = (s: Sujet): boolean => Object.entries(s.sousThemes ?? {}).some(([categorie, cles]) => (cles ?? []).some(cle => estUneSpecialite(categorie, cle)))

/**
 * Ce que le tirage ne prend jamais : les pays — celui d'un territoire est déjà son premier front — et les thèmes de
 * passionné (l'équitation, la plongée, la danse, la salsa, la santé, l'anglais, l'espagnol). Une bataille tirée, personne
 * ne l'a choisie et tout le serveur la joue : « un truc un peu épique où tout le monde peut rejoindre », pas la plongée
 * en apnée pour tous. Au vote, ils restent proposables — là, quelqu'un les a voulus.
 */
export const HORS_DU_TIRAGE: ReadonlySet<string> = new Set(SUJETS.filter(s => s.famille === 'pays' || estDePassionne(s)).map(s => s.cle))

/** Les candidats d'une bataille tirée au sort : les sujets admis à une bataille, moins ceux déjà joués dans la saison et ceux que le tirage ne prend jamais. */
export function candidatsAuTirage(admis: readonly string[], joues: ReadonlySet<string>): string[] {
  return admis.filter(c => !joues.has(c) && !HORS_DU_TIRAGE.has(c))
}

/**
 * Une bataille tirée au sort se reconnaît sans colonne : ni Général ni voix, un autre jour que le premier — l'ouverture,
 * elle aussi sans Général, se choisit au QG le premier jour, et aucun écran ne doit la dire « tirée au sort ». Une
 * bataille votée dont le Général a supprimé son profil garde ses voix.
 */
export function estTireeAuSort(b: { jour: string; general: string | null; voix: number }, debutDeLaSaison: number): boolean {
  return b.general === null && b.voix === 0 && b.jour !== jourDe(debutDeLaSaison)
}

/** La base en tient-elle assez, marche par marche, pour qu'il soit le thème d'une bataille (`RESERVE_D_UNE_BATAILLE`). */
export const tientUneBataille = (marches: Partial<Readonly<Record<Niveau, number>>>): boolean =>
  (Object.entries(RESERVE_D_UNE_BATAILLE) as [Niveau, number][]).every(([niveau, k]) => (marches[niveau] ?? 0) >= k)

/**
 * Où en est une charge, de ses réponses : la marche de la prochaine question, les vies qui restent, et si elle est
 * finie — à la troisième erreur, ou au bout de l'échelle. Une fonction pure, que le serveur et le calibrage lisent.
 */
export function etatDeLaCharge(reponses: readonly boolean[]): { vies: number; finie: boolean; prochaine: Niveau | null } {
  const vies = VIES_D_UNE_CHARGE - reponses.filter(j => !j).length
  const finie = vies <= 0 || reponses.length >= QUESTIONS_D_UNE_CHARGE
  let k = reponses.length
  let prochaine: Niveau | null = null
  for (const m of ECHELLE_DE_LA_CHARGE) {
    if (k < m.questions) {
      prochaine = m.niveau
      break
    }
    k -= m.questions
  }
  return { vies: Math.max(0, vies), finie, prochaine: finie ? null : prochaine }
}

/**
 * Les voix d'un jour départagées : le sujet le plus rallié, puis celui dont la
 * plus ancienne voix encore posée l'est le plus — son Général est le profil
 * de cette voix-là, qui l'a proposé s'il lui est resté fidèle. Sans voix, pas
 * de bataille.
 */
export function issueDuVote(voix: readonly { qui: string; sujet: string; pose: number }[]): { sujet: string; general: string; voix: number } | null {
  const parSujet = new Map<string, { voix: number; premiere: { qui: string; pose: number } }>()
  for (const v of voix) {
    const s = parSujet.get(v.sujet)
    if (!s) parSujet.set(v.sujet, { voix: 1, premiere: { qui: v.qui, pose: v.pose } })
    else {
      s.voix += 1
      if (v.pose < s.premiere.pose || (v.pose === s.premiere.pose && v.qui < s.premiere.qui)) s.premiere = { qui: v.qui, pose: v.pose }
    }
  }
  let meilleur: { sujet: string; voix: number; premiere: { qui: string; pose: number } } | null = null
  for (const [sujet, s] of parSujet) {
    const devant =
      !meilleur ||
      s.voix > meilleur.voix ||
      (s.voix === meilleur.voix && (s.premiere.pose < meilleur.premiere.pose || (s.premiere.pose === meilleur.premiere.pose && sujet < meilleur.sujet)))
    if (devant) meilleur = { sujet, ...s }
  }
  return meilleur && { sujet: meilleur.sujet, general: meilleur.premiere.qui, voix: meilleur.voix }
}

// ── Le butin ──────────────────────────────────────────────────────────────

export type ObjetDuButin = 'fond' | 'theme' | 'compagnon' | 'avatar'

/**
 * Le butin du serveur : plus le front va loin, plus il est grand (le choix
 * du propriétaire du 6 décembre 2026 : un compagnon extraterrestre, un
 * thème, un fond, et un avatar). Chaque palier revient à tous ceux qui ont
 * aidé (`ASSAUTS_POUR_AVOIR_AIDE`) ; rien n'entre ailleurs dans la collection.
 */
export const PALIERS_DU_BUTIN: readonly { objet: ObjetDuButin; liberes: number | null }[] = [
  { objet: 'fond', liberes: 7 },
  { objet: 'theme', liberes: 13 },
  { objet: 'compagnon', liberes: 19 },
  // Le vaisseau tombé, pas un nombre : il faut l'avoir abattu.
  { objet: 'avatar', liberes: null },
]

/** Assez pour avoir été de l'effort, pas assez pour qu'un retardataire s'en voie privé. */
export const ASSAUTS_POUR_AVOIR_AIDE = 5

/** Les noms du butin, ceux de la maquette (`retours/2026-12-06/l-invasion/`). */
export const NOMS_DU_BUTIN: Readonly<Record<ObjetDuButin, string>> = {
  fond: 'La Terre rallumée',
  theme: 'Le Signal',
  compagnon: 'Le Transfuge',
  avatar: 'La Mémoire du monde',
}

/**
 * La clé rangée de chaque objet : une voie, jamais un trophée (le préfixe
 * `invasion:` de `PREFIXES_DES_VOIES_RANGEES`). Chaque catalogue lit la
 * sienne pour dire qui l'a — le fond par sa règle, le thème par `gagne.par`,
 * l'avatar par sa condition —, et le compagnon se donne en plus
 * (`offrirUnCompagnon`). Une fois rangée, elle ne se reprend jamais.
 */
export const CLES_DU_BUTIN: Readonly<Record<ObjetDuButin, string>> = {
  fond: 'invasion:terre',
  theme: 'invasion:signal',
  compagnon: 'invasion:transfuge',
  avatar: 'invasion:memoire',
}

/** Ce sous quoi le butin d'une saison se range, à chacun : `#invasion:<saison>`. */
export const rangementDeLInvasion = (saison: string) => `#invasion:${saison}`

/**
 * Le nom des coups d'un profil supprimé (le 17 décembre 2026) : ses assauts restent au pli sous un nom tiré au hasard à
 * sa suppression — sans quoi la carte reculait —, jamais sous son identifiant. Aucun profil ne le porte : il se dit
 * « Un résistant », et rien ne se range chez lui.
 */
export const PREFIXE_D_UN_PARTI = 'parti:'
export const estUnParti = (qui: string): boolean => qui.startsWith(PREFIXE_D_UN_PARTI)

// ── Ce que la dérivation lit ──────────────────────────────────────────────

export interface ReponseDeLAssaut {
  le: number
  juste: boolean
  /** La marche de la question, que sa série a gardée. */
  niveau: Niveau
}

export interface AssautLu {
  id: string
  qui: string
  territoire: string
  front: string
  debut: number
  /** Ses réponses, dans l'ordre. */
  reponses: readonly ReponseDeLAssaut[]
  /** Réussi, et tiré au sort (`CHANCE_DE_BRECHE`) : il ouvre une brèche à sa fin. */
  breche: boolean
  /** Sa fin, quand elle est venue. */
  fin: number | null
  /**
   * Une charge, pas un assaut (la bataille du jour depuis le 14 décembre 2026) : sa série monte de marche en marche,
   * trois vies, hors quota, une par jour ; seules les charges font la bataille. Absent : un assaut.
   */
  charge?: true
}

export interface SaisonLue {
  debut: number
  fin: number
  emprise?: EmpriseDesAnneaux
}

/**
 * Une bataille telle que le serveur l'a figée (`invasion_batailles`) : son
 * jour de Paris, le thème voté, son Général, ses voix, et la règle du jour où
 * elle s'est figée — l'objectif par tête de chaque anneau et le bonus —, pour
 * qu'un réglage de plus tard ne la rejoue pas. Son lieu n'y est pas : le pli
 * le fixe à minuit, sauf celui de l'ouverture, que le QG peut choisir.
 */
export interface BatailleLue {
  jour: string
  sujet: string
  /** Le Général du jour ; null pour la bataille d'ouverture, choisie au QG, ou un profil supprimé depuis. */
  general: string | null
  voix: number
  objectif: Readonly<Partial<Record<Anneau, number>>>
  bonus: number
  /** Le territoire choisi au QG pour l'ouverture ; null : le pli le fixe à minuit. */
  territoire: string | null
}

// ── Ce qu'elle rend ───────────────────────────────────────────────────────

export interface EscouadeOuverte {
  debut: number
  echeance: number
  /** Ceux qui y ont réussi leur assaut, une fois chacun. */
  reussis: readonly string[]
  /** Les dégâts qui attendent qu'elle tombe. */
  enAttente: number
}

export interface Liberation {
  le: number
  /** Le dernier coup : celui qui l'a fait tomber. */
  dernier: string
  /** Tous ceux dont les dégâts y sont tombés, dans l'ordre de leur premier coup. */
  par: readonly string[]
}

export interface EtatDUnTerritoire {
  cle: string
  max: number
  emprise: number
  auFront: boolean
  libere: Liberation | null
  escouade: EscouadeOuverte | null
  /** Ceux qui y ont joué le jour de Paris de `maintenant`. */
  resistantsDuJour: readonly string[]
  /** Sa dernière réponse, pour dire qu'un front est délaissé avant la riposte. */
  toucheLe: number | null
}

export interface DetailDUnAssaut {
  /** Ses bonnes réponses au barème de leur marche. */
  base: number
  /** Ce que le plus fort bonus de son front y a ajouté, escouade comprise. */
  bonus: number
  /** `ASSAUT_REUSSI`, s'il l'a été. */
  reussi: number
  /** Ce que le tir groupé y a ajouté. */
  tirGroupe: number
  /** Ce qui attend encore dans une escouade. */
  enAttente: number
  /** L'emprise qu'il a vraiment reprise : ce qui est tombé sur un territoire encore envahi. */
  tombe: number
}

export interface BrecheOuverte {
  territoire: string
  front: string
  par: string
  depuis: number
  jusqua: number
}

/**
 * Ce qu'un résistant a fait dans la saison (le propriétaire, le 7 décembre
 * 2026 : « mettre en valeur justement les actions des gens qui aident à
 * l'effort de guerre ») : sa part, que lisent les héros de la saison et le
 * tableau d'honneur de chaque territoire. Le dernier coup seul ne disait rien
 * de qui avait usé un territoire de 100 à 5.
 */
export interface PartDUnResistant {
  /** L'emprise qu'il a vraiment reprise : ce qui est tombé de ses assauts sur un territoire encore envahi, tir groupé et escouade compris. */
  repris: number
  /** Les territoires où il a porté le dernier coup. */
  coups: number
  /** Les brèches qu'il a ouvertes. */
  breches: number
  /** Les escouades complètes où il a réussi son assaut. */
  escouades: number
  /** Les jours de Paris où il a commencé un assaut. */
  jours: number
  assauts: number
  /** Les territoires où il a repris de l'emprise, dans l'ordre où la carte les a vus tomber pour la première fois. */
  territoires: readonly string[]
}

/**
 * Ce qui s'est passé dans la saison, daté : sa chronique. Chaque libération,
 * chaque brèche, chaque escouade complète, le plus gros assaut de chaque
 * jour, l'ouverture du vaisseau-mère et chaque palier du butin — jamais une
 * réponse : la chronique dit les faits d'armes, pas le détail.
 */
export type EvenementDeLaSaison =
  | { sorte: 'liberation'; le: number; territoire: string; qui: string; par: number }
  | { sorte: 'breche'; le: number; territoire: string; front: string; qui: string }
  | { sorte: 'escouade'; le: number; territoire: string; quis: readonly string[] }
  | { sorte: 'coup-du-jour'; le: number; jour: string; territoire: string; qui: string; repris: number }
  | { sorte: 'vaisseau-ouvert'; le: number }
  | { sorte: 'butin'; le: number; objet: ObjetDuButin }
  /** La bataille du jour, à minuit : son lieu, son thème et son Général (null : l'ouverture, ou un profil parti). */
  | { sorte: 'bataille'; le: number; jour: string; territoire: string; sujet: string; general: string | null; tiree?: true }
  /** Gagnée, à minuit : ceux qui y étaient. Perdue, « Les Amnésiens ont tenu » — jamais le nom de qui l'a proposée. */
  | { sorte: 'bataille-gagnee'; le: number; jour: string; territoire: string; sujet: string; quis: readonly string[]; bonus: number; tombeSur?: string | null }
  | { sorte: 'bataille-tenue'; le: number; jour: string; territoire: string; sujet: string; tombeSur?: string | null }

/** Une bataille de la saison, telle que le pli l'a menée : son lieu, sa jauge, son issue. */
export interface BatailleMenee {
  jour: string
  sujet: string
  general: string | null
  voix: number
  /** Tirée au sort, personne n'ayant voté la veille (`estTireeAuSort`) : sans Général, et la page le dit. */
  tiree: boolean
  /** Son lieu ; null quand aucun territoire n'était au front à minuit — pas de bataille ce jour-là. */
  territoire: string | null
  /** Les bonnes réponses données ce jour-là sur son territoire, et celles qu'il fallait. */
  justes: number
  objectif: number
  /** Ceux qui y ont joué ce jour-là, dans l'ordre de leur arrivée. */
  resistants: readonly string[]
  /** Ce qui attend minuit, au barème — ce qu'une escouade gardait compris. */
  enAttente: number
  /** L'emprise que son dénouement a fait tomber d'un coup, bonus et tir groupé compris : le coup que la carte du lendemain montre. */
  tombe: number
  bonus: number
  issue: 'en-cours' | 'gagnee' | 'tenue' | 'sans-lieu'
  /**
   * Où le coup est tombé à minuit quand ce n'est pas son lieu (le 15 décembre 2026) : le lieu libéré dans la journée par
   * les assauts ordinaires, le coup va à l'ennemi le plus fort du front à cet instant ; null : plus aucun front, le coup
   * s'est perdu. Absent : sur son lieu, ou pas encore dénouée.
   */
  tombeSur?: string | null
}

export interface EtatDeLaSaison {
  territoires: ReadonlyMap<string, EtatDUnTerritoire>
  /** Les territoires libérés, sans le vaisseau-mère. */
  liberes: number
  vaisseauOuvert: boolean
  vaisseauTombe: boolean
  /** Les brèches ouvertes à `maintenant`. */
  breches: readonly BrecheOuverte[]
  /** Les paliers du butin atteints, et quand. */
  butin: readonly { objet: ObjetDuButin; le: number }[]
  /** Les assauts commencés par chacun, pour dire qui a aidé. */
  assautsDe: ReadonlyMap<string, number>
  parAssaut: ReadonlyMap<string, DetailDUnAssaut>
  /** La part de chaque résistant (`PartDUnResistant`). */
  parts: ReadonlyMap<string, PartDUnResistant>
  /** L'emprise reprise sur chaque territoire, résistant par résistant : son tableau d'honneur. */
  reprisSur: ReadonlyMap<string, ReadonlyMap<string, number>>
  /** La chronique, dans l'ordre du temps. */
  evenements: readonly EvenementDeLaSaison[]
  /** Les batailles de la saison jusqu'à `maintenant`, dans l'ordre des jours ; celle du jour en cours, `en-cours`. */
  batailles: readonly BatailleMenee[]
  /** La bataille du jour de `maintenant`, tant qu'elle n'est pas dénouée. */
  bataille: BatailleMenee | null
}

// ── La dérivation ─────────────────────────────────────────────────────────

/** Une bonne réponse comptée : ce qu'elle retire, son bonus et sa réussite à part. */
interface Contribution {
  assaut: string
  qui: string
  territoire: string
  /** Le jour de Paris de la réponse : celui de son tir groupé. */
  jour: string
  base: number
  bonus: number
  reussi: number
}

const valeurDe = (c: Contribution) => c.base + c.bonus + c.reussi

interface JourDUnTerritoire {
  resistants: string[]
  groupe: boolean
  /** Ce qui y est tombé ce jour-là avant le tir groupé, assaut par assaut : il s'y ajoute après coup. */
  tombeAvant: Map<string, number>
}

interface EtatMutable {
  cle: string
  max: number
  emprise: number
  libere: Liberation | null
  par: string[]
  escouade: { debut: number; echeance: number; reussis: string[]; contributions: Contribution[] } | null
  touches: Set<string>
  toucheLe: number | null
  jours: Map<string, JourDUnTerritoire>
}

type DetailMutable = { -readonly [K in keyof DetailDUnAssaut]: DetailDUnAssaut[K] }

/**
 * La carte telle que la saison l'a faite à `maintenant` : un pli sur toutes
 * les réponses de ses assauts, dans l'ordre du temps, et sur ses batailles.
 * Une bonne réponse retire son emprise à l'instant où elle est donnée — la
 * barre baisse pendant l'assaut —, sauf sur un bastion, où elle attend son
 * escouade, et sur le territoire d'une bataille, où elle attend minuit. Ce
 * qui tombe sur un territoire déjà libre se perd. Quelques milliers de
 * réponses par saison : le pli se refait entier quand quelque chose change.
 * Sans bataille, il se replie exactement comme avant elles
 * (`invasion-regles.test.ts` le compare au pli d'avant, gardé dans l'épreuve).
 */
export function etatDeLaSaison(saison: SaisonLue, assauts: readonly AssautLu[], maintenant: number, lesBatailles: readonly BatailleLue[] = []): EtatDeLaSaison {
  const fin = Math.min(maintenant, saison.fin)
  const etats = new Map<string, EtatMutable>()
  for (const x of TERRITOIRES) {
    const max = empriseDe(x, saison.emprise)
    etats.set(x.cle, { cle: x.cle, max, emprise: max, libere: null, par: [], escouade: null, touches: new Set(), toucheLe: null, jours: new Map() })
  }

  // Les réponses de tous, à la file : dans l'ordre du temps, puis de
  // l'assaut et de leur rang — deux réponses au même instant se rangent
  // toujours pareil.
  const pas: { le: number; assaut: AssautLu; rang: number }[] = []
  for (const a of assauts) {
    a.reponses.forEach((r, rang) => {
      if (r.le <= fin) pas.push({ le: r.le, assaut: a, rang })
    })
  }
  pas.sort((p, q) => p.le - q.le || (p.assaut.id < q.assaut.id ? -1 : p.assaut.id > q.assaut.id ? 1 : 0) || p.rang - q.rang)

  const breches: BrecheOuverte[] = []
  const butin: { objet: ObjetDuButin; le: number }[] = []
  const parAssaut = new Map<string, DetailMutable>()
  const assautsDe = new Map<string, number>()
  for (const a of assauts) if (a.debut <= fin) assautsDe.set(a.qui, (assautsDe.get(a.qui) ?? 0) + 1)
  const justesDe = new Map<string, number>()
  let liberes = 0
  let vaisseauTombe = false
  // Ce qui tombe revient à l'assaut qui l'a porté, et à son résistant : le tir groupé que le troisième fait tomber sur
  // les coups des deux premiers est à eux, pas à lui.
  const quiDe = new Map(assauts.map(a => [a.id, a.qui]))
  const reprisSur = new Map<string, Map<string, number>>()
  const evenements: EvenementDeLaSaison[] = []
  const coupsDe = new Map<string, number>()
  const brechesDe = new Map<string, number>()
  const escouadesDe = new Map<string, number>()
  const plus = (m: Map<string, number>, qui: string, n = 1) => m.set(qui, (m.get(qui) ?? 0) + n)

  // Les batailles de la saison, par leur jour — une par jour, la dernière lue si deux s'y disputaient —, celle qui se
  // livre, et ceux qui sont venus chaque jour, n'importe où : l'objectif compte ceux de la veille.
  const bataillesDuJour = new Map<string, BatailleLue>()
  for (const b of lesBatailles) bataillesDuJour.set(b.jour, b)
  const joursDeBataille = [...bataillesDuJour.keys()].sort()
  const menees: BatailleMenee[] = []
  let enBataille: EnBataille | null = null
  const venusLe = new Map<string, Set<string>>()

  const detail = (id: string): DetailMutable => {
    let d = parAssaut.get(id)
    if (!d) parAssaut.set(id, (d = { base: 0, bonus: 0, reussi: 0, tirGroupe: 0, enAttente: 0, tombe: 0 }))
    return d
  }

  const jourDu = (e: EtatMutable, jour: string): JourDUnTerritoire => {
    let j = e.jours.get(jour)
    if (!j) e.jours.set(jour, (j = { resistants: [], groupe: false, tombeAvant: new Map() }))
    return j
  }

  const auFront = (cle: string): boolean => {
    const e = etats.get(cle)
    if (!e || e.libere) return false
    if (cle === VAISSEAU) return liberes >= VAISSEAU_A
    return voisinsDe(cle).some(v => v === BASE.cle || !!etats.get(v)?.libere)
  }

  const liberer = (e: EtatMutable, qui: string, le: number) => {
    e.libere = { le, dernier: qui, par: [...e.par] }
    e.escouade = null
    if (e.cle === VAISSEAU) vaisseauTombe = true
    else liberes += 1
    evenements.push({ sorte: 'liberation', le, territoire: e.cle, qui, par: e.par.length })
    plus(coupsDe, qui)
    if (e.cle !== VAISSEAU && liberes === VAISSEAU_A) evenements.push({ sorte: 'vaisseau-ouvert', le })
    for (const p of PALIERS_DU_BUTIN) {
      if (butin.some(b => b.objet === p.objet)) continue
      if (p.liberes === null ? vaisseauTombe : liberes >= p.liberes) {
        butin.push({ objet: p.objet, le })
        evenements.push({ sorte: 'butin', le, objet: p.objet })
      }
    }
  }

  // L'emprise qu'on retire à un territoire encore envahi : à zéro, il tombe,
  // et le surplus se perd.
  const retirer = (e: EtatMutable, id: string, qui: string, valeur: number, le: number) => {
    if (e.libere || valeur <= 0) return
    const avant = e.emprise
    e.emprise = Math.max(0, e.emprise - valeur)
    detail(id).tombe += avant - e.emprise
    const sur = reprisSur.get(e.cle) ?? new Map<string, number>()
    reprisSur.set(e.cle, plus(sur, quiDe.get(id) ?? qui, avant - e.emprise))
    if (!e.par.includes(qui)) e.par.push(qui)
    if (e.emprise <= 0) liberer(e, qui, le)
  }

  // Ce qui tombe : le tir groupé du jour de la réponse s'y ajoute s'il est
  // déjà là ; sinon on le note, il s'ajoutera quand le troisième viendra.
  // `sur` : où le coup tombe, quand ce n'est pas là où il a été porté — une charge dont le lieu est tombé dans la
  // journée (`denouer`). Le tir groupé reste celui du jour où il a été porté.
  const tomber = (c: Contribution, le: number, enPlus = 0, sur = c.territoire) => {
    const e = etats.get(sur)!
    if (e.libere) return
    const d = detail(c.assaut)
    const jour = jourDu(etats.get(c.territoire)!, c.jour)
    const valeur = valeurDe(c) + enPlus
    d.bonus += enPlus
    const groupe = jour.groupe ? valeur * (TIR_GROUPE - 1) : 0
    d.tirGroupe += groupe
    if (!jour.groupe && sur === c.territoire) jour.tombeAvant.set(c.assaut, (jour.tombeAvant.get(c.assaut) ?? 0) + valeur)
    retirer(e, c.assaut, c.qui, valeur + groupe, le)
  }

  // Une escouade complète fait tomber ce qu'elle gardait, au bonus de
  // l'escouade — qui remplace un bonus plus faible, jamais un plus fort.
  const fairePasser = (e: EtatMutable, le: number, complete: boolean) => {
    const s = e.escouade
    if (!s) return
    e.escouade = null
    if (complete) {
      evenements.push({ sorte: 'escouade', le, territoire: e.cle, quis: [...s.reussis] })
      for (const qui of s.reussis) plus(escouadesDe, qui)
    }
    const enPlusDe = (c: Contribution) => (complete ? c.base * Math.max(0, ESCOUADE_COMPLETE - (1 + c.bonus / c.base)) : 0)
    const groupeDe = (c: Contribution) => (jourDu(e, c.jour).groupe ? (valeurDe(c) + enPlusDe(c)) * (TIR_GROUPE - 1) : 0)
    for (const c of s.contributions) detail(c.assaut).enAttente -= valeurDe(c)
    const total = s.contributions.reduce((n, c) => n + valeurDe(c) + enPlusDe(c) + groupeDe(c), 0)
    if (total < e.emprise) {
      for (const c of s.contributions) tomber(c, le, enPlusDe(c))
      return
    }
    // Elle libère le territoire, d'ordinaire avec du surplus (le 22 décembre 2026) : tombés l'un après l'autre, les
    // premiers coups gardés prenaient toute l'emprise, et qui l'avait complétée d'un sans-faute lisait « −0 », la
    // libération donnée à qui avait raté son assaut. Tout tombe au même instant : chacun a sa part à proportion, et le
    // dernier coup est le dernier porté — celui qui l'a complétée.
    const part = e.emprise / total
    const sur = reprisSur.get(e.cle) ?? new Map<string, number>()
    reprisSur.set(e.cle, sur)
    for (const c of s.contributions) {
      const d = detail(c.assaut)
      const [enPlus, groupe] = [enPlusDe(c), groupeDe(c)]
      d.bonus += enPlus
      d.tirGroupe += groupe
      const sienne = (valeurDe(c) + enPlus + groupe) * part
      d.tombe += sienne
      plus(sur, c.qui, sienne)
      if (!e.par.includes(c.qui)) e.par.push(c.qui)
    }
    e.emprise = 0
    liberer(e, s.contributions[s.contributions.length - 1].qui, le)
  }

  // Une escouade échue fait tomber ce qu'elle gardait, sans son bonus.
  const echoir = (jusqua: number) => {
    for (const e of etats.values()) if (e.escouade && e.escouade.echeance <= jusqua) fairePasser(e, e.escouade.echeance, false)
  }

  // La riposte de la nuit qui suit `jour` : un front que personne n'a touché
  // ni ce jour-là ni la veille regagne une part de son emprise. La première
  // nuit de la saison n'a pas de veille : elle ne riposte pas.
  const riposter = (jour: string) => {
    if (jour <= jourDe(saison.debut)) return
    const veille = jourAvant(jour)
    for (const e of etats.values()) {
      if (!auFront(e.cle) || e.touches.has(jour) || e.touches.has(veille)) continue
      e.emprise = Math.min(e.max, e.emprise + e.max * RIPOSTE)
    }
  }

  // Le lieu d'une bataille, à minuit : celui de l'ouverture, s'il est au front ; sinon un bastion du front — le plus
  // tenu —, sinon le territoire du front qui garde le plus d'emprise. À égalité, l'ordre de la carte. Le vaisseau-mère,
  // ouvert, est un bastion : les batailles de la fin s'y livrent.
  const lieuDeLaBataille = (b: Pick<BatailleLue, 'territoire'>): string | null => {
    if (b.territoire && auFront(b.territoire)) return b.territoire
    const fronts = TERRITOIRES.filter(x => auFront(x.cle))
    const bastions = fronts.filter(x => x.bastion)
    let lieu: Territoire | null = null
    for (const x of bastions.length ? bastions : fronts) if (!lieu || etats.get(x.cle)!.emprise > etats.get(lieu.cle)!.emprise) lieu = x
    return lieu?.cle ?? null
  }

  // La bataille du jour s'ouvre à son premier instant. Son objectif se fixe là, sur ceux venus la veille ; sur un
  // bastion, ce qu'une escouade gardait la rejoint — la bataille tient lieu d'escouade ce jour-là.
  const ouvrirLaBataille = (jour: string, le: number) => {
    const b = bataillesDuJour.get(jour)
    if (!b) return
    const lieu = lieuDeLaBataille(b)
    const tiree = estTireeAuSort(b, saison.debut)
    const menee: BatailleMenee = { jour, sujet: b.sujet, general: b.general, voix: b.voix, tiree, territoire: lieu, justes: 0, objectif: 0, resistants: [], enAttente: 0, tombe: 0, bonus: b.bonus, issue: lieu ? 'en-cours' : 'sans-lieu' }
    menees.push(menee)
    if (!lieu) return
    const x = territoire(lieu)!
    const tetes = Math.max(TETES_D_UNE_BATAILLE, venusLe.get(jourAvant(jour))?.size ?? 0)
    menee.objectif = Math.ceil(tetes * (b.objectif[x.anneau] ?? OBJECTIF_PAR_TETE[x.anneau]))
    // Seules les charges la font (le 14 décembre 2026) : un bastion garde son escouade, que la bataille n'absorbe plus.
    enBataille = { menee, contributions: [], chargeurs: [] }
    evenements.push({ sorte: 'bataille', le, jour, territoire: lieu, sujet: b.sujet, general: b.general, ...(tiree && { tiree: true as const }) })
  }

  // Le dénouement, à minuit : la jauge pleine et trois résistants, tout ce qui attendait tombe au bonus de la bataille
  // — qui remplace un bonus plus faible, jamais un plus fort —, le tir groupé par-dessus ; sinon tel quel. Rien ne se
  // perd, rien ne se reprend.
  const denouer = (le: number) => {
    const s = enBataille
    if (!s) return
    enBataille = null
    const m = s.menee
    const lieu = m.territoire!
    // Ceux qui y étaient sont ceux qui ont mené leur charge : un assaut ordinaire sur son lieu ne compte pas.
    m.resistants = [...s.chargeurs]
    const gagnee = m.justes >= m.objectif && m.resistants.length >= RESISTANTS_D_UNE_BATAILLE
    m.issue = gagnee ? 'gagnee' : 'tenue'
    m.enAttente = 0
    // Le lieu libéré dans la journée par les assauts ordinaires (le 15 décembre 2026) : le coup tombe sur l'ennemi le
    // plus fort du front à cet instant — la règle même du lieu, sans ouverture ; plus aucun front, il se perd. Les parts
    // de chacun vont où il tombe (`retirer`) ; la bataille garde son lieu.
    const cible = etats.get(lieu)!.libere ? lieuDeLaBataille({ territoire: null }) : lieu
    if (cible !== lieu) m.tombeSur = cible
    const ailleurs = cible !== lieu ? { tombeSur: cible } : {}
    evenements.push(gagnee ? { sorte: 'bataille-gagnee', le, jour: m.jour, territoire: lieu, sujet: m.sujet, quis: m.resistants, bonus: m.bonus, ...ailleurs } : { sorte: 'bataille-tenue', le, jour: m.jour, territoire: lieu, sujet: m.sujet, ...ailleurs })
    const avant = cible ? etats.get(cible)!.emprise : 0
    for (const c of s.contributions) {
      detail(c.assaut).enAttente -= valeurDe(c)
      if (!cible) continue
      const fort = 1 + c.bonus / c.base
      tomber(c, le, gagnee ? c.base * Math.max(0, m.bonus - fort) : 0, cible)
    }
    // Lu sur l'emprise elle-même : ce qui déborde d'un territoire tombé d'un coup ne compte pas.
    m.tombe = cible ? avant - etats.get(cible)!.emprise : 0
  }

  // Le prochain minuit où une bataille se dénoue ou s'ouvre : les escouades n'échoient pas par-dessus — sans quoi une
  // escouade échue juste après minuit tomberait avant que la bataille ne la prenne. Sans bataille, jamais : le pli
  // garde l'ordre d'avant elles.
  // Il se garde tant que ce qui le décide ne bouge pas — la bataille qui se livre, sinon le jour en cours : relu à
  // chaque réponse, il refaisait chaque fois sa recherche du minuit de Paris (`debutDuJour`, une trentaine de lectures du
  // jour) — avec `passerLesNuits`, le tiers du pli d'une saison à dix joueurs, refait à chaque réponse d'assaut (mesuré
  // le 17 décembre 2026).
  let minuitGarde: { de: string; le: number } | null = null
  const prochainMinuitDeBataille = (): number => {
    const de = enBataille ? `bataille|${enBataille.menee.jour}` : `jour|${jourEnCours}`
    if (minuitGarde?.de === de) return minuitGarde.le
    let le = Infinity
    if (enBataille) le = debutDuJour(jourAvant(enBataille.menee.jour, -1))
    else {
      const suivant = joursDeBataille.find(j => j > jourEnCours)
      if (suivant) le = debutDuJour(suivant)
    }
    minuitGarde = { de, le }
    return le
  }

  let jourEnCours = jourDe(saison.debut)
  // Le premier instant du lendemain du jour en cours : une réponse d'avant ne passe aucune nuit, et n'a rien à relire
  // du calendrier — `jourDe(jusqua) > jourEnCours` vaut `jusqua >= debutDuLendemain`, les jours de Paris se suivant.
  let debutDuLendemain = debutDuJour(jourAvant(jourEnCours, -1))
  const passerLesNuits = (jusqua: number) => {
    if (jusqua < debutDuLendemain) return
    const cible = jourDe(jusqua)
    while (jourEnCours < cible) {
      const lendemain = jourAvant(jourEnCours, -1)
      const minuit = enBataille || bataillesDuJour.has(lendemain) ? debutDuJour(lendemain) : null
      if (minuit !== null) {
        echoir(minuit)
        denouer(minuit)
      }
      riposter(jourEnCours)
      jourEnCours = lendemain
      if (minuit !== null) ouvrirLaBataille(jourEnCours, minuit)
    }
    debutDuLendemain = debutDuJour(jourAvant(jourEnCours, -1))
  }
  // La bataille du premier jour, l'ouverture, s'ouvre avec la saison.
  ouvrirLaBataille(jourEnCours, saison.debut)

  for (const p of pas) {
    echoir(Math.min(p.le, prochainMinuitDeBataille()))
    passerLesNuits(p.le)
    echoir(p.le)
    const a = p.assaut
    const r = a.reponses[p.rang]
    const e = etats.get(a.territoire)
    const x = territoire(a.territoire)
    if (!e || !x) continue
    const jour = jourDe(r.le)
    e.touches.add(jour)
    e.toucheLe = r.le
    const duJour = jourDu(e, jour)
    const venus = venusLe.get(jour) ?? new Set<string>()
    venus.add(a.qui)
    venusLe.set(jour, venus)

    if (!duJour.resistants.includes(a.qui)) {
      duJour.resistants.push(a.qui)
      // Le troisième résistant du jour : le tir groupé vaut pour tout ce qui
      // est déjà tombé ce jour-là ici, et pour ce qui suit.
      if (duJour.resistants.length === RESISTANTS_DU_TIR_GROUPE) {
        duJour.groupe = true
        for (const [id, tombe] of duJour.tombeAvant) {
          const extra = tombe * (TIR_GROUPE - 1)
          detail(id).tirGroupe += extra
          retirer(e, id, a.qui, extra, r.le)
        }
        duJour.tombeAvant.clear()
      }
    }

    // Réussi, et tiré au sort : sa brèche s'ouvre à la fin de son assaut, quelle
    // que soit sa dernière réponse.
    if (a.breche && a.fin !== null && p.rang === a.reponses.length - 1) {
      breches.push({ territoire: a.territoire, front: a.front, par: a.qui, depuis: a.fin, jusqua: a.fin + BRECHE_MS })
      evenements.push({ sorte: 'breche', le: a.fin, territoire: a.territoire, front: a.front, qui: a.qui })
      plus(brechesDe, a.qui)
    }

    // La charge de la bataille du jour, sur son lieu et son thème : celui qui la mène en est, même sans une bonne réponse.
    const b = enBataille as EnBataille | null
    const deLaBataille = !!a.charge && !!b && b.menee.territoire === a.territoire && b.menee.sujet === a.front && b.menee.jour === jour
    if (deLaBataille && !b!.chargeurs.includes(a.qui)) b!.chargeurs.push(a.qui)

    if (!r.juste) continue
    // La bataille continue jusqu'à minuit même si son lieu est tombé dans la journée sous les assauts ordinaires — qui
    // y tombent tout de suite, désormais : la jauge compte chaque bonne réponse d'une charge, et ce qu'elle reprend
    // attend minuit, qui le fera tomber sur l'ennemi le plus fort du front (`denouer`).
    if (deLaBataille) b!.menee.justes += 1
    if (!deLaBataille && !auFront(a.territoire)) continue
    const justes = (justesDe.get(a.id) ?? 0) + 1
    justesDe.set(a.id, justes)
    const base = DEGATS[r.niveau]
    // Une charge n'a ni brèche ni prime de réussite : ses bonnes réponses, au barème, et le ×2 de la bataille gagnée.
    const fort = a.charge ? 1 : bonusDuFront(a, r.le, breches)
    const c: Contribution = { assaut: a.id, qui: a.qui, territoire: a.territoire, jour, base, bonus: base * (fort - 1), reussi: !a.charge && justes === SEUIL_D_UN_ASSAUT ? ASSAUT_REUSSI : 0 }
    const d = detail(a.id)
    d.base += c.base
    d.bonus += c.bonus
    d.reussi += c.reussi

    // Seules les charges font la bataille (le 14 décembre 2026) : ce qu'elles reprennent attend minuit, la jauge compte
    // leurs bonnes réponses. Un assaut ordinaire sur son lieu tombe tout de suite, comme tout autre jour — c'est ce qui
    // retire l'aimant : le ×2 n'est plus qu'à la charge.
    if (deLaBataille) {
      b!.contributions.push(c)
      d.enAttente += valeurDe(c)
      continue
    }
    // Une charge hors de sa bataille — passé minuit, elle est finie ; un pli qui la lirait autrement — tombe tel quel.
    if (a.charge) {
      tomber(c, r.le)
      continue
    }

    if (!x.bastion) {
      tomber(c, r.le)
      continue
    }
    // L'escouade : elle s'ouvre au premier coup, garde les dégâts, et tombe
    // quand trois résistants différents y ont réussi leur assaut.
    const s = e.escouade ?? (e.escouade = { debut: r.le, echeance: r.le + ESCOUADE.dureeMs, reussis: [], contributions: [] })
    s.contributions.push(c)
    d.enAttente += valeurDe(c)
    if (c.reussi && !s.reussis.includes(a.qui)) s.reussis.push(a.qui)
    if (s.reussis.length >= ESCOUADE.resistants) fairePasser(e, r.le, true)
  }
  echoir(Math.min(fin, prochainMinuitDeBataille()))
  passerLesNuits(fin)
  echoir(fin)
  // La saison finie, la bataille de son dernier jour se dénoue à sa fin — à minuit, ou à l'instant où le QG l'arrête.
  // Ce que gardent les escouades encore ouvertes tombe juste avant, sans leur bonus, comme à leur échéance (le 22 décembre
  // 2026) : elle ne viendrait plus, et le vaisseau-mère — un bastion — ne perdait rien des assauts des deux derniers jours.
  if (maintenant >= saison.fin) {
    for (const e of etats.values()) fairePasser(e, saison.fin, false)
    denouer(saison.fin)
  }
  const enCours = enBataille as EnBataille | null
  if (enCours) {
    enCours.menee.resistants = [...enCours.chargeurs]
    enCours.menee.enAttente = enCours.contributions.reduce((n, c) => n + valeurDe(c), 0)
  }

  const jourDeMaintenant = jourDe(fin)
  const territoires = new Map<string, EtatDUnTerritoire>()
  for (const e of etats.values()) {
    const s = e.escouade
    territoires.set(e.cle, {
      cle: e.cle,
      max: e.max,
      emprise: e.emprise,
      auFront: auFront(e.cle),
      libere: e.libere,
      escouade: s ? { debut: s.debut, echeance: s.echeance, reussis: [...s.reussis], enAttente: s.contributions.reduce((n, c) => n + valeurDe(c), 0) } : null,
      resistantsDuJour: [...(e.jours.get(jourDeMaintenant)?.resistants ?? [])],
      toucheLe: e.toucheLe,
    })
  }
  // Le coup du jour : chaque jour, l'assaut fini qui a repris le plus — un seul, pour que la chronique dise les faits
  // d'armes sans se noyer dans les assauts. À égalité, le premier fini.
  const coupDuJour = new Map<string, { a: AssautLu; repris: number }>()
  for (const a of assauts) {
    if (a.fin === null || a.fin > fin) continue
    const repris = parAssaut.get(a.id)?.tombe ?? 0
    if (repris <= 0) continue
    const jour = jourDe(a.fin)
    const avant = coupDuJour.get(jour)
    if (!avant || repris > avant.repris || (repris === avant.repris && a.fin < avant.a.fin!)) coupDuJour.set(jour, { a, repris })
  }
  for (const [jour, { a, repris }] of coupDuJour) evenements.push({ sorte: 'coup-du-jour', le: a.fin!, jour, territoire: a.territoire, qui: a.qui, repris })
  evenements.sort((p, q) => p.le - q.le)

  // La part de chacun : ce qu'il a repris, partout, ses coups, ses brèches, ses escouades et ses jours.
  const parts = new Map<string, { repris: number; coups: number; breches: number; escouades: number; jours: Set<string>; assauts: number; territoires: string[] }>()
  const partDe = (qui: string) => {
    let p = parts.get(qui)
    if (!p) parts.set(qui, (p = { repris: 0, coups: 0, breches: 0, escouades: 0, jours: new Set(), assauts: 0, territoires: [] }))
    return p
  }
  for (const a of assauts) {
    if (a.debut > fin) continue
    const p = partDe(a.qui)
    p.assauts += 1
    p.jours.add(jourDe(a.debut))
  }
  for (const [cle, sur] of reprisSur) {
    for (const [qui, n] of sur) {
      const p = partDe(qui)
      p.repris += n
      if (n > 0 && !p.territoires.includes(cle)) p.territoires.push(cle)
    }
  }
  for (const [qui, n] of coupsDe) partDe(qui).coups = n
  for (const [qui, n] of brechesDe) partDe(qui).breches = n
  for (const [qui, n] of escouadesDe) partDe(qui).escouades = n

  return {
    territoires,
    liberes,
    vaisseauOuvert: liberes >= VAISSEAU_A,
    vaisseauTombe,
    breches: breches.filter(b => b.depuis <= fin && fin < b.jusqua),
    butin,
    assautsDe,
    parAssaut,
    parts: new Map([...parts].map(([qui, p]) => [qui, { ...p, jours: p.jours.size }])),
    reprisSur,
    evenements,
    batailles: menees.map(m => ({ ...m, resistants: [...m.resistants] })),
    bataille: enCours && enCours.menee.jour === jourDeMaintenant ? { ...enCours.menee, resistants: [...enCours.menee.resistants] } : null,
  }
}

/**
 * Le minuit de Paris qui suit `instant` : la page de l'Invasion s'y relit d'elle-même (le 17 décembre 2026) — la
 * bataille s'y dénoue, une autre s'y ouvre, les assauts reviennent, la surprise change. Restée ouverte d'un jour à
 * l'autre, elle montrait au matin la carte de la veille, et chaque geste se faisait refuser.
 */
export const minuitApres = (instant: number): number => debutDuJour(jourAvant(jourDe(instant), -1))

/** Le premier instant d'un jour de Paris : son minuit, cherché comme `minuitDe` (`shared/qg.ts`, que la page n'a pas à charger ici). */
function debutDuJour(jour: string): number {
  const [a, m, j] = jour.split('-').map(Number)
  // À midi de Greenwich, on est toujours ce jour-là à Paris ; vingt-six heures avant, toujours la veille.
  let apres = Date.UTC(a, m - 1, j, 12)
  let avant = apres - 26 * 3_600_000
  while (apres - avant > 1) {
    const milieu = Math.floor((avant + apres) / 2)
    if (jourDe(milieu) === jour) apres = milieu
    else avant = milieu
  }
  return apres
}

/** Le plus fort bonus du front d'un assaut à cet instant : la brèche, ou rien. */
function bonusDuFront(a: AssautLu, le: number, breches: readonly BrecheOuverte[]): number {
  let fort = 1
  if (breches.some(b => b.territoire === a.territoire && b.front === a.front && b.depuis <= le && le < b.jusqua)) fort = Math.max(fort, BRECHE)
  return fort
}

// ── Un assaut, tel que la page le reçoit ──────────────────────────────────

/**
 * Un assaut en jeu : jamais la bonne réponse de la question en cours
 * (invariant 1). Il va toujours jusqu'à sa dixième question — chaque bonne
 * réponse compte —, et il est réussi dès la septième.
 */
export interface AssautVu {
  id: string
  saison: string
  territoire: string
  front: string
  anneau: Anneau
  seuil: number
  justes: number
  fausses: number
  total: number
  reussi: boolean
  finie: boolean
  /** Fini, il a ouvert une brèche sur son front (`CHANCE_DE_BRECHE`) : sa fin le dit. */
  breche?: true
  question?: QuestionDeCampagne
  /**
   * Une charge (le 14 décembre 2026) : ses vies qui restent. Ni seuil ni brèche — `seuil` vaut 0, `reussi` est faux —,
   * et `total` est l'échelle entière (`QUESTIONS_D_UNE_CHARGE`) : elle va aussi loin qu'elle peut, la page ne dit pas
   * « sur 24 ».
   */
  charge?: { vies: number }
}

/**
 * Sa charge du jour, le jour d'une bataille : à mener, en route (l'assaut en cours la porte), ou menée — ses bonnes
 * réponses, que le front de la fiche dit une fois menée.
 */
export interface ChargeDuJour {
  etat: 'a-mener' | 'en-cours' | 'menee'
  justes: number
}

/** Ce que dit une réponse d'assaut : la bonne, l'anecdote, l'expérience, et la suite. */
export interface ReponseDAssaut {
  juste: boolean
  bonne: number
  anecdote: string | null
  xp: number
  assaut: AssautVu
}

/**
 * Ce que la route en dit de plus : le territoire tel que la réponse l'a
 * laissé — la barre baisse pendant l'assaut —, et à la fin ce que l'assaut
 * a repris, poste par poste (`DetailDUnAssaut`).
 */
export interface ReponseDAssautALaCarte extends ReponseDAssaut {
  territoire?: TerritoireVu
  detail?: DetailDUnAssaut
}

/**
 * Où en est l'assaut à l'écran quand sa réponse est refusée ou perdue en route (le 17 décembre 2026) : le serveur a pu
 * l'écrire sans que son accusé revienne — la 4G, le réveil de l'hébergeur —, et chaque nouveau toucher recevait « Cette
 * question est passée », sans autre sortie que « ← Partir ». La page relit la carte, et son assaut en route
 * (`VueDeLInvasion.enCours`) dit la suite : la question d'après, s'il a avancé ; la même, si la réponse n'est pas
 * partie — on la redonne ; rien, s'il n'est plus en route — allé au bout, ou une charge que minuit a finie.
 */
export type RecalageDeLAssaut = { e: 'suivante'; assaut: AssautVu } | { e: 'meme' } | { e: 'fini' }

export function recalageDeLAssaut(id: string, index: number, enCours: AssautVu | null): RecalageDeLAssaut {
  if (!enCours || enCours.id !== id || enCours.finie || !enCours.question) return { e: 'fini' }
  return enCours.question.index > index ? { e: 'suivante', assaut: enCours } : { e: 'meme' }
}

/**
 * La carte que la page tient, son assaut fini (le 17 décembre 2026) : il n'est plus en route — une charge finie est
 * menée —, sans attendre la carte relue. Tant qu'elle ne revenait pas, la fin de l'assaut disait « Retour à la carte »
 * sous le pouce, puis « Relancer l'assaut » sous le doigt à son arrivée — un toucher à cet instant lançait un assaut et
 * en prenait un du jour ; et relue en vain, le tableau de bord gardait « Reprendre l'assaut », qui en lançait un neuf.
 */
export function vueApresLaFin<V extends Pick<VueDeLInvasion, 'enCours' | 'charge'>>(vue: V, fini: AssautVu): V {
  if (vue.enCours?.id !== fini.id) return vue
  return { ...vue, enCours: null, ...(fini.charge && vue.charge && { charge: { etat: 'menee' as const, justes: fini.justes } }) }
}

// ── La carte, telle que la page la reçoit ─────────────────────────────────

/**
 * Un joueur nommé sur la carte : le dernier coup d'un territoire libéré, une
 * escouade, une brèche. Avec l'avatar qu'il porte, comme partout où un
 * joueur se montre (`un-seul-avatar.test.ts`).
 */
export interface ResistantVu extends ApparenceDeLAvatar {
  id: string
  prenom: string
  avatar: string
  /**
   * La plaque de son nom (`ProfileStore.plaqueDe`), absente sans plaque : aux héros de la saison, son avatar se pose
   * dans son écrin et sur la marche de sa plaque, comme dans tout classement hors d'une soirée (règle `themes.md`).
   */
  plaque?: string
}

export interface TerritoireVu {
  cle: string
  /** L'emprise qui reste, arrondie à l'unité, et celle du départ. */
  emprise: number
  max: number
  auFront: boolean
  libere: { le: number; dernier: ResistantVu | null; par: number } | null
  escouade: { echeance: number; reussis: ResistantVu[]; enAttente: number } | null
  /** Ceux qui y ont joué aujourd'hui (Paris) : trois, et c'est le tir groupé. */
  resistantsDuJour: number
  /**
   * Son tableau d'honneur : ceux qui y ont repris le plus d'emprise, à leur
   * rang partagé (`tableauDHonneur`), `HONNEURS_MONTRES` au plus — un masqué
   * n'y paraît que pour lui-même.
   */
  honneurs: { resistant: ResistantVu; repris: number; rang: number }[]
  /** Tous ceux qui y ont repris de l'emprise : « et 12 autres ». */
  contributeurs: number
  /** Sa part ici, et son rang, quand il y a repris quelque chose : sa ligne sous le tableau s'il n'y est pas. */
  sienne: { repris: number; rang: number } | null
  /**
   * Le thème surprise du jour (`surpriseDuJour`), lu à l'horloge du serveur — la page ne le tire pas à la sienne
   * (invariant 6) ; null hors des trois territoires sans thème natif, et la saison close.
   */
  surprise: string | null
  /** Les fronts où une brèche est ouverte, et jusqu'à quand — ceux offerts ce jour-là seulement (`frontsOfferts`). */
  breches: { front: string; jusqua: number; par: ResistantVu | null }[]
  /** Sa dernière réponse : un front que personne n'a touché depuis longtemps riposte (`RIPOSTE`). */
  toucheLe: number | null
}

/** Ce qui reste d'une saison close, pour tous : ce que dit sa plaque. */
export interface PlaqueDeLaSaison {
  saison: string
  liberes: number
  vaisseauTombe: boolean
  /** Le dernier territoire libéré, et celui du front qui a le moins tenu à la fin : « repoussés jusqu'au Japon ». */
  dernier: string | null
  auBord: string | null
}

/** Les héros qu'une plaque nomme dans chaque catégorie : les trois premiers, puis « et 4 autres ex æquo ». */
export const HEROS_DE_LA_PLAQUE = 3

/**
 * La plaque telle que la page la lit, ses noms posés (le propriétaire, le
 * 7 décembre 2026 : « mettre en valeur justement les actions des gens qui
 * aident à l'effort de guerre ») : les trois premiers de chaque catégorie de
 * héros, qui a ouvert le vaisseau-mère et qui l'a abattu, combien ont aidé.
 * Tirés à la lecture du pli figé à la fin de la saison, comme la carte — pas
 * écrits dans la plaque : une saison close avant eux les a aussi, et un
 * masqué ne s'y nomme qu'à lui-même.
 */
export interface PlaqueVue extends PlaqueDeLaSaison {
  heros: { cle: CategorieDeHeros; lignes: LigneDeHeros[]; exAequo: number }[]
  /** Qui a porté le vingtième coup de grâce : le vaisseau-mère s'est ouvert sous ses coups. */
  ouvertPar: ResistantVu | null
  tombePar: ResistantVu | null
  resistants: number
  /**
   * Ses batailles du jour, livrées — celles qui ont eu un lieu — et gagnées : « 5 batailles gagnées sur 8 ». Du pli figé
   * à la fin, comme les héros : rien n'en est écrit.
   */
  batailles: { gagnees: number; livrees: number }
}

/** L'Invasion pour un joueur (`GET /api/campagne/invasion`). */
export interface VueDeLInvasion {
  /**
   * L'heure du serveur à la lecture : la page dit « encore 31 h » d'une
   * escouade sans lire l'horloge du téléphone (invariant 6) — rien ne s'y
   * chronomètre.
   */
  maintenant: number
  /** Son identifiant : la page allume sa ligne dans un tableau d'honneur. */
  moi: string
  /**
   * La saison qui tourne, ou celle qui vient de finir, trois jours encore
   * (`saisonEnVue`) ; null sinon. Jamais la prochaine : elle reste une
   * surprise jusqu'à sa première minute.
   */
  saison: { id: string; debut: number; fin: number; jour: number; sur: number } | null
  ouverte: boolean
  /** A-t-il vu le tutoriel de cette saison (`POST /api/campagne/invasion/tutoriel`) : sinon, la carte l'ouvre d'abord. */
  tutorielVu: boolean
  territoires: TerritoireVu[]
  liberes: number
  vaisseauOuvert: boolean
  vaisseauTombe: boolean
  butin: { objet: ObjetDuButin; le: number | null }[]
  /** Ses assauts de la saison, et s'il en a mené assez pour le butin. */
  sesAssauts: number
  aAide: boolean
  /**
   * Ses assauts du jour : ceux qu'il a commencés, ceux que le jour permet
   * (`assautsPermis` — les achetés compris), son renfort gagné aujourd'hui
   * (le tampon de ses trois missions), ceux qu'il a achetés, et le prix d'un
   * de plus. `solde`, ses confettis, seulement quand plus aucun assaut ne
   * reste à lancer sans payer, la saison ouverte : la fiche dit alors ce qui
   * lui manque plutôt qu'un geste éteint.
   */
  assautsDuJour: { faits: number; parJour: number; renfort: boolean; achetes: number; prix: number; solde?: number }
  enCours: AssautVu | null
  /** La bataille du jour, tant qu'elle se livre ; null sans bataille aujourd'hui. */
  bataille: BatailleVue | null
  /** Sa charge du jour, tant que la bataille se livre et la saison tourne ; null sinon. */
  charge: ChargeDuJour | null
  /**
   * La bataille d'hier, dénouée à minuit : la carte la raconte à la première visite du jour (`DenouementVu`) ; null
   * sans bataille hier, ou sans lieu.
   */
  hier: DenouementVu | null
  /** Le vote pour la bataille de demain, en bref ; null quand il n'y en a pas — la saison close, ou son dernier jour. */
  demain: VoteDeDemain | null
  /** La plaque de la saison en vue, une fois close ; null tant qu'elle tourne. */
  plaque: PlaqueVue | null
}

/**
 * La bataille du jour telle que la page la lit (`BatailleMenee`) : son lieu, son thème, son Général — avec l'avatar
 * qu'il porte, « Un résistant » s'il est masqué —, sa jauge et son objectif, et combien y ont joué.
 */
export interface BatailleVue {
  jour: string
  territoire: string
  sujet: string
  general: ResistantVu | null
  /** Tirée au sort, personne n'ayant voté la veille : « tirée au sort » là où l'on nommerait le Général. */
  tiree: boolean
  voix: number
  justes: number
  objectif: number
  resistants: number
  bonus: number
}

/**
 * Le dénouement d'une bataille, tel que la carte du lendemain le raconte : gagnée ou tenue, le coup tombé à minuit
 * (`BatailleMenee.tombe`), ceux qui y étaient — dix au plus, avec l'avatar qu'ils portent, et combien d'autres — et le
 * Général du jour. Leurs noms portent la marque des homonymes de la carte (invariant 17).
 */
export interface DenouementVu {
  jour: string
  territoire: string
  sujet: string
  issue: 'gagnee' | 'tenue'
  bonus: number
  justes: number
  objectif: number
  tombe: number
  general: ResistantVu | null
  tiree: boolean
  presents: ResistantVu[]
  autres: number
  /** Son lieu tombé dans la journée : où le coup est tombé à minuit (`BatailleMenee.tombeSur`) ; null, il s'est perdu. */
  tombeSur?: string | null
}

/** Ceux qui étaient à la bataille, nommés sur la carte du dénouement ; les autres se comptent. */
export const PRESENTS_MONTRES = 10

/** Le vote de demain, en bref : le tableau de bord dit « Demain : 3 thèmes proposés », ou invite à proposer. */
export interface VoteDeDemain {
  /** Le jour de Paris de la bataille votée. */
  jour: string
  propositions: number
  voix: number
  /** Le sujet où il a posé sa voix. */
  sienne: string | null
  /** A-t-il une voix : un assaut commencé dans la saison. */
  peutVoter: boolean
}

/**
 * Lui reste-t-il à voter : il a une voix, et ne l'a pas posée. Le bouton du vote se dit alors « Voter » ; à qui n'a pas
 * encore de voix, il reste « Demain » — jamais un geste qu'il n'a pas (invariant 8).
 */
export const resteAVoter = (demain: Pick<VoteDeDemain, 'sienne' | 'peutVoter'> | null): boolean => !!demain && demain.peutVoter && demain.sienne === null

/** Le vote d'un jour (`saison|jour`) : ce que le téléphone retient d'une feuille du vote déjà ouverte. */
export const cleDuVote = (saison: string, jour: string): string => `${saison}|${jour}`

/**
 * Le vote de demain se signale-t-il encore — la pastille d'or sur son bouton, le geste à la fin d'un assaut (le souhait
 * du propriétaire, le 14 décembre 2026 : « aider les utilisateurs à voir cela sans que ça soit obligé de le faire ») :
 * à qui il reste à voter, tant qu'il n'a pas ouvert la feuille de ce vote-là. Ouverte une fois, le signal se tait
 * jusqu'au vote du lendemain : qui ne veut pas voter n'est pas relancé toute la journée.
 */
export function voteASignaler(demain: Pick<VoteDeDemain, 'jour' | 'sienne' | 'peutVoter'> | null, saison: string, vu: string | null): boolean {
  return !!demain && resteAVoter(demain) && cleDuVote(saison, demain.jour) !== vu
}

/**
 * Ce que le téléphone retient quand la feuille du vote s'ouvre : ce vote-là, s'il avait une voix à y poser — voté ou
 * non, son signal se tait. Ouverte sans voix (« Mène ta charge ou un assaut pour voter »), elle n'éteint rien : c'est la fin de son
 * premier assaut qui doit lui proposer le thème de demain, et la feuille lue par curiosité le matin l'en privait.
 */
export function voteVuApresLaFeuille(demain: Pick<VoteDeDemain, 'jour' | 'sienne' | 'peutVoter'> | null, saison: string, vu: string | null): string | null {
  return demain && resteAVoter(demain) ? cleDuVote(saison, demain.jour) : vu
}

/** Une proposition pour demain : le sujet, ses voix, qui l'a proposé — la plus ancienne voix encore posée dessus. */
export interface PropositionDeBataille {
  sujet: string
  voix: number
  par: ResistantVu
  sienne: boolean
}

/** La feuille « La bataille de demain » (`GET /api/campagne/invasion/bataille`, `POST …/voix`). */
export interface BatailleDeDemain {
  /** L'heure du serveur : « jusqu'à minuit » ne se lit pas à l'horloge du téléphone (invariant 6). */
  maintenant: number
  moi: string
  jour: string
  /** Par nombre de voix, puis par la plus ancienne voix : l'ordre même où le vote se départage. */
  propositions: PropositionDeBataille[]
  sienne: string | null
  peutVoter: boolean
  /** Les sujets qu'on peut proposer : ceux que la base tient au mélange de la bataille, hors des thèmes déjà joués dans la saison. */
  admis: string[]
}

// ── La chronique et les héros, à la demande ──────────────────────────────
//
// Deux onglets de sa page (`/invasion`), lus à leur ouverture : la carte se
// relit après chaque assaut, et la chronique d'une saison — chaque brèche,
// chaque libération — la grossirait de dizaines de lignes.

/** Un fait d'armes de la chronique (`EvenementDeLaSaison`), ses résistants nommés. */
export type EvenementVu =
  | { sorte: 'liberation'; le: number; territoire: string; qui: ResistantVu; par: number }
  | { sorte: 'breche'; le: number; territoire: string; front: string; qui: ResistantVu }
  | { sorte: 'escouade'; le: number; territoire: string; quis: ResistantVu[] }
  | { sorte: 'coup-du-jour'; le: number; jour: string; territoire: string; qui: ResistantVu; repris: number }
  | { sorte: 'vaisseau-ouvert'; le: number }
  | { sorte: 'butin'; le: number; objet: ObjetDuButin }
  | { sorte: 'bataille'; le: number; jour: string; territoire: string; sujet: string; general: ResistantVu | null; tiree?: true }
  | { sorte: 'bataille-gagnee'; le: number; jour: string; territoire: string; sujet: string; quis: ResistantVu[]; bonus: number; tombeSur?: string | null }
  | { sorte: 'bataille-tenue'; le: number; jour: string; territoire: string; sujet: string; tombeSur?: string | null }

/** La chronique de la saison en vue (`GET /api/campagne/invasion/chronique`) : ses faits d'armes, du plus récent au plus ancien. */
export interface ChroniqueDeLaSaison {
  /** L'heure du serveur : « il y a 2 h » se lit sans l'horloge du téléphone (invariant 6). */
  maintenant: number
  moi: string
  evenements: EvenementVu[]
}

/** Sa part de l'effort de guerre, telle que la page la lit : l'emprise à l'unité (`repriseMontree`). */
export interface PartVue {
  repris: number
  /** Les territoires où il a repris de l'emprise, dans l'ordre où il y a frappé pour la première fois. */
  territoires: string[]
  coups: number
  breches: number
  escouades: number
  jours: number
  assauts: number
}

export type CategorieDeHeros = 'belier' | 'liberateur' | 'eclaireur' | 'escouade' | 'fidele'

/**
 * Les héros de la saison, cinq façons d'aider (le choix du propriétaire du
 * 7 décembre 2026 : « mettre en valeur les actions des gens qui aident à
 * l'effort de guerre ») — chacune sa part du pli (`PartDUnResistant`), aucune
 * ne rapporte rien : ni trophée, ni objet de collection, ni avantage (invariant 8).
 */
export const CATEGORIES_DE_HEROS: readonly { cle: CategorieDeHeros; nom: string; ce: string }[] = [
  { cle: 'belier', nom: 'Le Bélier', ce: 'L’emprise reprise' },
  { cle: 'liberateur', nom: 'Le Libérateur', ce: 'Les coups de grâce' },
  { cle: 'eclaireur', nom: 'L’Éclaireur', ce: 'Les brèches ouvertes' },
  { cle: 'escouade', nom: 'L’Escouade', ce: 'Les escouades complètes' },
  { cle: 'fidele', nom: 'Le Fidèle', ce: 'Les jours au front' },
]

/** Ce qu'une catégorie de héros compte, sur une part du pli ou sur ce que la page en lit. */
export function valeurDuHeros(cle: CategorieDeHeros, p: Pick<PartDUnResistant, 'repris' | 'coups' | 'breches' | 'escouades' | 'jours'>): number {
  switch (cle) {
    case 'belier':
      return repriseMontree(p.repris)
    case 'liberateur':
      return p.coups
    case 'eclaireur':
      return p.breches
    case 'escouade':
      return p.escouades
    case 'fidele':
      return p.jours
  }
}

/** Les héros qu'une catégorie montre : dix, puis sa propre place. */
export const HEROS_MONTRES = 10

export interface LigneDeHeros {
  resistant: ResistantVu
  valeur: number
  rang: number
}

export interface HerosDUneCategorie {
  cle: CategorieDeHeros
  tous: LigneDeHeros[]
  /** Parmi ses amis et lui (`CampagneStore.amisDe`), à leur rang entre eux. */
  amis: LigneDeHeros[]
  /**
   * Combien la catégorie classe en tout — qui y a fait quelque chose, sans les masqués —, parmi tous et parmi ses
   * amis : la page ne montre que les dix premiers, et dit « Et 12 autres » sous eux. `derniers` : combien partagent
   * la place du dernier montré, montrés ou non — au début d'une saison, au Fidèle, vingt à un jour : la ligne des ex
   * æquo les compte tous, pas les seuls dix que la liste a reçus.
   */
  combien?: { tous: number; amis: number; derniers: { tous: number; amis: number } }
  /** Sa place, quand il y compte : parmi tous, et parmi ses amis. */
  moi: { valeur: number; rang: number; rangParmiSesAmis: number } | null
}

/** Les héros de la saison en vue (`GET /api/campagne/invasion/heros`) : sa part, puis chaque catégorie. */
export interface HerosDeLaSaison {
  moi: string
  /** Lui, tel que la page le montre : sa ligne au bout d'une catégorie où il n'est pas dans les dix, avec son avatar. */
  toi?: ResistantVu
  part: PartVue | null
  /** Ceux qui ont mené un assaut dans la saison : « Merci aux 84 résistants ». */
  resistants: number
  aDesAmis: boolean
  categories: HerosDUneCategorie[]
}

/** Une saison au QG : ce qu'elle a réglé, et où elle en est. */
export interface SaisonAuQg {
  id: string
  debut: number
  fin: number
  /** Le premier jour et le nombre de jours, comme le QG les a écrits. */
  jour: string
  jours: number
  emprise: Record<Anneau, number>
  etat: 'a-venir' | 'en-cours' | 'close'
  liberes: number
  resistants: number
  assauts: number
  plaque: PlaqueDeLaSaison | null
  /** La bataille d'ouverture choisie à la programmation ; null : pas de bataille le premier jour. */
  ouverture: OuvertureDeLaSaison | null
  /** Ses batailles, jour par jour, dans l'ordre : thème, Général, voix, lieu, jauge et objectif, issue. */
  batailles: BatailleAuQg[]
  /** Les propositions pour demain, la saison ouverte ; null sinon. */
  demain: { jour: string; propositions: { sujet: string; voix: number }[] } | null
  /** Où elle en est et le réglage proposé (`lectureDeLaSaison`), la saison en cours ; null sinon. */
  lecture?: LectureDeLaSaison | null
}

/** La bataille du premier jour, que le propriétaire choisit en programmant la saison : son thème, et peut-être son territoire. */
export interface OuvertureDeLaSaison {
  sujet: string
  /** Un voisin de la France ; null : le pli le fixe à minuit, comme les autres. */
  territoire: string | null
}

export interface BatailleAuQg {
  jour: string
  sujet: string
  /** Le prénom du Général ; null pour l'ouverture, une bataille tirée au sort, ou un profil supprimé. */
  general: string | null
  voix: number
  /** Tirée au sort, personne n'ayant voté (`estTireeAuSort`) : le QG le dit à la place du Général. */
  tiree: boolean
  territoire: string | null
  justes: number
  objectif: number
  resistants: number
  issue: BatailleMenee['issue']
}

export interface PageDeLInvasionAuQg {
  aujourdhui: string
  saisons: SaisonAuQg[]
  /** L'emprise d'office de chaque anneau, que le formulaire propose. */
  empriseDOffice: Record<Anneau, number>
  /** Les sujets qu'une bataille peut prendre — la base en tient le mélange —, pour la bataille d'ouverture. */
  sujetsDeBataille: string[]
}

/** Ce que le QG envoie pour programmer une saison, ou la régler avant son tour. */
export interface DemandeDeSaison {
  id?: string
  /** Le premier jour, au jour de Paris (« 2026-12-19 »). */
  jour: string
  jours: number
  emprise?: Partial<Record<Anneau, number>>
  /** La bataille d'ouverture : son thème, et s'il le veut un voisin de la France ; null ou absente, pas de bataille le premier jour. */
  ouverture?: { sujet: string; territoire?: string | null } | null
  /**
   * Commencer à l'instant plutôt qu'à minuit : son premier jour est
   * aujourd'hui. Pour l'essayer en préproduction sans attendre le lendemain
   * (le propriétaire, le 6 décembre 2026 : « lancer depuis le QG quand je
   * veux pour pouvoir le tester en preprod »).
   */
  maintenant?: boolean
}

/** Une saison dure d'un jour à deux mois. */
export const JOURS_D_UNE_SAISON_MAX = 60

// ── Ce que le serveur et la page en tirent ────────────────────────────────

/** Les assauts qu'il a commencés ce jour de Paris : trois au plus sans renfort ni achat (`assautsPermis`). */
export const assautsDuJour = (assauts: readonly Pick<AssautLu, 'qui' | 'debut' | 'charge'>[], qui: string, jour: string): number =>
  // Une charge est hors du quota (le 14 décembre 2026) : elle ne compte pas parmi les assauts du jour.
  assauts.filter(a => a.qui === qui && !a.charge && jourDe(a.debut) === jour).length

/** A-t-il aidé : assez d'assauts dans la saison pour recevoir le butin atteint. */
export const aAide = (etat: Pick<EtatDeLaSaison, 'assautsDe'>, qui: string): boolean => (etat.assautsDe.get(qui) ?? 0) >= ASSAUTS_POUR_AVOIR_AIDE

/** Ce qu'il reçoit : le butin atteint, s'il a aidé. */
export const butinDe = (etat: Pick<EtatDeLaSaison, 'assautsDe' | 'butin'>, qui: string): readonly ObjetDuButin[] =>
  aAide(etat, qui) ? etat.butin.map(b => b.objet) : []

/**
 * Qui a ouvert le vaisseau-mère — le vingtième coup de grâce, que le pli fait
 * suivre de son ouverture — et qui l'a abattu : la plaque les nomme.
 */
export function vaisseauDeLaSaison(etat: Pick<EtatDeLaSaison, 'evenements'>): { ouvertPar: string | null; tombePar: string | null } {
  let dernierCoup: string | null = null
  let ouvertPar: string | null = null
  let tombePar: string | null = null
  for (const e of etat.evenements) {
    if (e.sorte === 'liberation') {
      dernierCoup = e.qui
      if (e.territoire === VAISSEAU) tombePar = e.qui
    }
    if (e.sorte === 'vaisseau-ouvert') ouvertPar = dernierCoup
  }
  return { ouvertPar, tombePar }
}

/** Les noms qu'un tableau d'honneur montre : cinq, puis « et 12 autres ». */
export const HONNEURS_MONTRES = 5

/**
 * L'emprise reprise telle qu'on la lit : à l'unité, jamais zéro pour qui en
 * a repris — le tir groupé et les bonus la coupent en quarts, et « 0 » ne
 * dirait pas qu'il a aidé. Le rang se lit sur ce nombre-là : deux résistants
 * qui montrent 15 sont ex æquo (invariant 15).
 */
export const repriseMontree = (n: number): number => (n > 0 ? Math.max(1, Math.round(n)) : 0)

/**
 * Le tableau d'honneur d'un territoire — ou d'une catégorie de héros : ceux
 * qui ont le plus, à leur rang partagé (`classer`), `combien` au plus. Un
 * exclu — un masqué pour un autre que lui — n'y prend pas de place, et ne
 * repousse personne.
 */
export function tableauDHonneur(
  valeurs: ReadonlyMap<string, number>,
  nom: (id: string) => string,
  exclu: (id: string) => boolean,
  combien: number,
): { id: string; valeur: number; rang: number }[] {
  const lignes = [...valeurs].filter(([id, n]) => n > 0 && !exclu(id)).map(([id, n]) => ({ id, valeur: n }))
  return classer(lignes, l => l.valeur, l => nom(l.id), l => l.id)
    .slice(0, combien)
    .map(({ item, rang }) => ({ ...item, rang }))
}

/**
 * Combien partagent la place du dernier montré d'un tableau entier (`tableauDHonneur(…, Infinity)`), montrés ou non :
 * vingt ex æquo à un jour, dont la liste n'a reçu que dix, se comptent vingt (les héros de la saison, `combien`).
 */
export function aLaPlaceDuDernier(tableau: readonly { rang: number }[], montres: number): number {
  const rang = tableau[Math.min(montres, tableau.length) - 1]?.rang
  return rang === undefined ? 0 : tableau.filter(l => l.rang === rang).length
}

/** La saison tourne-t-elle à cet instant. */
export const saisonOuverte =(saison: Pick<SaisonLue, 'debut' | 'fin'>, maintenant: number): boolean => maintenant >= saison.debut && maintenant < saison.fin

/**
 * Les jours où l'onglet reste après la fin d'une saison : la carte figée,
 * sa plaque, ce qu'on a gagné (« laisser même 3 jours c'est bien pour la fin
 * d'une saison », le propriétaire, le 6 décembre 2026). Un choix de produit.
 */
export const JOURS_APRES_LA_SAISON = 3

/**
 * L'Invasion se montre-t-elle : de l'ouverture de la saison à trois jours
 * après sa fin. Jamais avant — c'est une surprise, « un évènement en saison
 * qui revient quand je le lance » (le propriétaire) — : une saison
 * programmée ne se dit à personne avant sa première minute.
 */
export const saisonEnVue = (saison: Pick<SaisonLue, 'debut' | 'fin'>, maintenant: number): boolean =>
  maintenant >= saison.debut && maintenant < saison.fin + JOURS_APRES_LA_SAISON * 86_400_000

/**
 * Ce que l'accueil sait de l'Invasion, quand elle se montre
 * (`ProfilDAccueil.invasion`) : son épingle, son point d'or quand un assaut
 * l'attend, et son annonce tant qu'il n'a pas vu le tutoriel de la saison.
 * Hors de ses jours, rien.
 */
export interface InvasionEnVue {
  saison: string
  ouverte: boolean
  /** Un assaut l'attend : la saison tourne, il lui en reste un du jour, ou un laissé en route. */
  point: boolean
  tutorielVu: boolean
  /**
   * A-t-il vu l'arrivée des Amnésiens de cette saison (`POST /api/campagne/invasion/arrivee`) : sinon, l'accueil au repos
   * la joue, une fois — retenu au serveur, pas sur le téléphone, pour qu'elle ne rejoue sur aucun autre appareil.
   */
  arriveeVue: boolean
  /**
   * La bataille du jour, que l'accueil annonce à la place de l'affiche d'une nouveauté (« Bataille aujourd'hui : la
   * Grèce ») — de mémoire, sans un aller-retour : figée et son lieu lu par une carte depuis minuit. Déjà mise en mots
   * (`lieu`, « la Grèce », null tant qu'aucune carte ne l'a lu ; `theme` ; `tombe`, « en double ») : le bandeau de
   * l'accueil n'importe pas la carte. Absente sans bataille figée ; l'accueil ne la dit qu'une fois le tutoriel vu —
   * l'annonce de la saison passe devant — et tant qu'un assaut l'attend (`point`).
   */
  bataille?: { lieu: string | null; theme: string; tombe: string }
}

// ── Le réglage du troisième jour, au QG ───────────────────────────────────
//
// Le souhait du propriétaire, le 13 décembre 2026 : « Je garderais aussi un
// réglage prêt pour le troisième jour : l'emprise par anneau se change au QG
// en cours de saison, si la carte avance trop lentement. » Le risque d'une
// saison est le nombre de joueurs : à dix par jour la mesure tient, à cinq la
// carte traîne. Le QG lit où elle en est et propose un facteur ; rien ne
// change tout seul — l'administrateur confirme par « Régler ».

/** Avant ce jour, le QG lit la saison mais ne propose rien : deux jours de jeu, c'est trop tôt pour juger. */
export const JOUR_DU_REGLAGE = 3
/**
 * Le réglage proposé tient un anneau entre ces bornes de son emprise d'office (`EMPRISE_PAR_ANNEAU`) : au-delà, le pli
 * d'un anneau changerait de nature. De l'emprise d'office, pas de celle du jour : comptées de l'emprise déjà réglée,
 * les bornes ne bornaient rien — un réglage appliqué, la lecture suivante proposait la moitié de la moitié.
 */
export const BORNES_DU_REGLAGE = { min: 0.5, max: 1.5 } as const
/**
 * La reprise par jour d'une saison qui tient sa mesure : dix joueurs par jour, la moitié des assidus à leur renfort,
 * une bataille par jour — la médiane lue au matin du quatrième jour par `calibrage-invasion.ts --reglage 4 --lire` (le
 * 13 décembre 2026 : 432, de 373 à 556 sur vingt saisons ; 329 à sept joueurs, 209 à cinq, 96 à trois). Remesurée le
 * 14 décembre 2026 avec la charge et l'emprise relevée de 45 %, quarante saisons, la charge menée sept fois sur dix :
 * 625, de 424 à 913 (691 le lendemain, le lieu libéré dans la journée gardant son coup : laissée à 625) — l'écart d'une saison à l'autre s'est élargi (−32 % à +46 %), plus que `MARGE_DU_REGLAGE` : la
 * participation aux charges pèse sur le rythme. À ce rythme,
 * le compagnon tombe vers le jour 13 : le réglage ramène une saison à lui, pas à une projection en ligne droite — les
 * anneaux du compagnon encore réglables au troisième jour sont peu nombreux, et une ligne droite, poussée par eux, y
 * proposait d'alourdir de moitié des saisons qui allaient bien.
 */
export const REPRISE_DE_REFERENCE_PAR_JOUR = 625
/**
 * Sous cet écart au rythme de référence, rien n'est proposé : d'une saison à l'autre, à dix joueurs, la reprise lue au
 * quatrième jour va de −14 % à +29 % — un réglage plus fin réglerait le hasard, pas la saison.
 */
export const MARGE_DU_REGLAGE = 0.25
/** Le facteur s'arrondit à ce pas : « × 0,85 », jamais « × 0,8371 ». */
export const PAS_DU_REGLAGE = 0.05

/** Ce que le QG lit d'une saison en cours (`lectureDeLaSaison`) : où elle en est, ce qu'elle promet, ce qu'il propose. */
export interface LectureDeLaSaison {
  jour: number
  sur: number
  liberes: number
  /** L'emprise reprise depuis le début, toutes les terres comprises, et par jour de jeu. */
  reprise: number
  parJour: number
  /**
   * Chaque palier du butin : le jour où il est tombé, ou celui où il tomberait à ce rythme ; null après la fin. Les
   * anneaux se prennent dans l'ordre — un palier demande l'emprise de ses territoires les moins tenus.
   */
  paliers: { objet: ObjetDuButin; atteint: boolean; jour: number | null }[]
  /**
   * Le réglage proposé : le facteur de l'emprise d'office, les anneaux qu'il change — pas encore atteints par le front
   * —, l'emprise de chaque anneau une fois réglée, et si la carte traîne ou file ; null : rien.
   */
  proposition: { facteur: number; anneaux: Anneau[]; emprise: Record<Anneau, number>; sens: 'alleger' | 'alourdir' } | null
  /**
   * Pourquoi rien n'est proposé : trop tôt, dans la marge, plus rien qui compte pour le compagnon à régler, ou déjà
   * réglé — les anneaux encore réglables sont à l'emprise que la lecture proposerait.
   */
  pourquoi: 'trop-tot' | 'dans-la-marge' | 'rien-a-regler' | 'deja-regle' | null
}

/**
 * Lit une saison en cours pour le QG, du pli seul (invariant 14) : la reprise par jour, chaque palier projeté à ce
 * rythme, et le facteur qui mettrait le compagnon au jour visé — appliqué aux seuls anneaux que le front n'a pas
 * atteints (`programmer` refuse les autres), borné, arrondi. Une projection à rythme constant : la reprise d'une
 * journée varie avec qui vient, et un anneau plus loin coûte plus cher — `calibrage-invasion.ts --reglage` mesure ce
 * que vaut cette lecture au matin du quatrième jour.
 *
 * **Le réglage vise une emprise, il ne multiplie pas celle du jour** : ce que la saison peut porter pour le compagnon
 * — le besoin d'une saison d'office, à proportion de son rythme —, moins ce que les anneaux atteints en prennent déjà,
 * réparti sur les anneaux encore réglables à proportion de leur emprise d'office. Appliqué, la lecture suivante vise
 * la même emprise et ne propose plus rien (« déjà réglé ») : calculé de l'emprise du jour, il se proposait de nouveau
 * tant que le front n'avait pas atteint l'anneau — 440, 220, 110 en trois visites au QG. Et il ne va jamais à rebours :
 * une carte qui traîne n'alourdit rien, une carte qui file n'allège rien — une saison programmée à dessein loin de
 * l'emprise d'office (allégée pour un petit serveur) n'y est pas ramenée.
 */
export function lectureDeLaSaison(saison: SaisonLue & { emprise: Record<Anneau, number> }, etat: EtatDeLaSaison, maintenant: number): LectureDeLaSaison {
  const { jour, sur } = jourDeLaSaison(saison, maintenant)
  const ecoules = Math.max(0, (Math.min(maintenant, saison.fin) - saison.debut) / 86_400_000)
  const terres = TERRITOIRES.filter(x => x.cle !== VAISSEAU)
  const reprise = [...etat.territoires.values()].reduce((n, e) => n + (e.max - e.emprise), 0)
  const parJour = ecoules > 0 ? reprise / ecoules : 0
  const atteints = new Set(ANNEAUX.filter(a => TERRITOIRES.some(x => x.anneau === a && (etat.territoires.get(x.cle)?.auFront || etat.territoires.get(x.cle)?.libere))))
  // Ce qu'il faut reprendre pour libérer `n` terres, l'anneau le plus proche d'abord, chacune à l'emprise qu'on donne
  // à son anneau — celle de la saison, d'office.
  const besoin = (n: number, de: (a: Anneau) => number = a => saison.emprise[a]) =>
    terres
      .map(x => x.anneau)
      .sort((p, q) => p - q)
      .slice(0, n)
      .reduce((s, a) => s + de(a), 0)
  const vaisseau = besoin(VAISSEAU_A) + saison.emprise[5]
  const jourPour = (il: number): number | null => {
    if (parJour <= 0) return null
    // Jamais un jour passé : un palier pas encore tombé tombe au plus tôt aujourd'hui — la reprise se disperse sur des
    // territoires pas tous libérés, et une ligne droite le daterait d'hier.
    const j = Math.max(jour, Math.floor(il / parJour) + 1)
    return j > sur ? null : j
  }
  const paliers = PALIERS_DU_BUTIN.map(p => {
    const tombe = etat.butin.find(b => b.objet === p.objet)
    if (tombe) return { objet: p.objet, atteint: true, jour: jourDeLaSaison(saison, tombe.le).jour }
    return { objet: p.objet, atteint: false, jour: jourPour(p.liberes === null ? vaisseau : besoin(p.liberes)) }
  })
  const compagnon = PALIERS_DU_BUTIN.find(p => p.objet === 'compagnon')!.liberes!
  // Les anneaux qui comptent pour le compagnon et que le front n'a pas atteints : c'est sur eux seuls que le facteur
  // agit. Tous atteints — ou le compagnon déjà tombé —, plus rien ne se règle pour lui.
  const anneauxDuCompagnon = [...new Set([...terres].sort((p, q) => p.anneau - q.anneau).slice(0, compagnon).map(x => x.anneau))]
  const reglables = ANNEAUX.filter(a => !atteints.has(a))
  const lecture = { jour, sur, liberes: etat.liberes, reprise: Math.round(reprise), parJour: Math.round(parJour), paliers }
  if (jour < JOUR_DU_REGLAGE) return { ...lecture, proposition: null, pourquoi: 'trop-tot' }
  // Pour le compagnon : ce que les anneaux atteints prennent, à l'emprise de la saison — elle ne bouge plus — ; ce que
  // les autres prendraient à l'emprise d'office ; et le besoin d'une saison tout entière d'office, la référence.
  const fixe = besoin(compagnon, a => (atteints.has(a) ? saison.emprise[a] : 0))
  const variable = besoin(compagnon, a => (atteints.has(a) ? 0 : EMPRISE_PAR_ANNEAU[a]))
  const dOffice = besoin(compagnon, a => EMPRISE_PAR_ANNEAU[a])
  if (paliers.find(p => p.objet === 'compagnon')!.atteint || variable <= 0 || !anneauxDuCompagnon.some(a => reglables.includes(a))) {
    return { ...lecture, proposition: null, pourquoi: 'rien-a-regler' }
  }
  // Le rythme de la saison rapporté à celui d'une saison qui tient sa mesure ; dans la marge, rien. Sinon, ce qu'elle
  // peut porter pour le compagnon — le besoin d'office, à proportion : à rythme moitié, moitié moins —, moins ce que
  // les anneaux atteints en prennent : le reste, rapporté à l'emprise d'office des anneaux encore réglables, borné.
  const rythme = parJour / REPRISE_DE_REFERENCE_PAR_JOUR
  if (Math.abs(rythme - 1) <= MARGE_DU_REGLAGE) return { ...lecture, proposition: null, pourquoi: 'dans-la-marge' }
  const brut = (rythme * dOffice - fixe) / variable
  const borne = Math.min(BORNES_DU_REGLAGE.max, Math.max(BORNES_DU_REGLAGE.min, brut))
  const facteur = Math.round(Math.round(borne / PAS_DU_REGLAGE) * PAS_DU_REGLAGE * 100) / 100
  const sens = rythme < 1 ? ('alleger' as const) : ('alourdir' as const)
  // Jamais à rebours : qui traîne ne s'alourdit pas, qui file ne s'allège pas — l'anneau déjà plus loin que la visée
  // garde son emprise.
  const emprise = Object.fromEntries(
    ANNEAUX.map(a => {
      if (!reglables.includes(a)) return [a, saison.emprise[a]]
      const visee = Math.max(10, Math.round((EMPRISE_PAR_ANNEAU[a] * facteur) / 10) * 10)
      return [a, sens === 'alleger' ? Math.min(saison.emprise[a], visee) : Math.max(saison.emprise[a], visee)]
    }),
  ) as Record<Anneau, number>
  const anneaux = reglables.filter(a => emprise[a] !== saison.emprise[a])
  if (anneaux.length === 0) return { ...lecture, proposition: null, pourquoi: 'deja-regle' }
  return { ...lecture, proposition: { facteur, anneaux, emprise, sens }, pourquoi: null }
}

/** Le jour de la saison, de 1 à sa durée, pour « jour 8 sur 16 ». */
export function jourDeLaSaison(saison: Pick<SaisonLue, 'debut' | 'fin'>, maintenant: number): { jour: number; sur: number } {
  const premier = jourDe(saison.debut)
  const dernier = jourDe(saison.fin - 1)
  const aujourdhui = jourDe(Math.min(Math.max(maintenant, saison.debut), saison.fin - 1))
  let sur = 1
  let jour = 1
  for (let j = premier; j < dernier; j = jourAvant(j, -1)) {
    sur += 1
    if (jourAvant(j, -1) <= aujourdhui) jour += 1
  }
  return { jour, sur }
}

/** La bataille qui se livre, dans le pli : ce qu'elle garde jusqu'à minuit, et qui y a mené sa charge, dans l'ordre. */
interface EnBataille {
  menee: BatailleMenee
  contributions: Contribution[]
  chargeurs: string[]
}
