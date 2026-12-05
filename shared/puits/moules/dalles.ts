// Les dalles : un duel. Une bande de dalles, des stèles de deux dalles ; chacun
// pose la sienne à son tour, et qui ne peut plus poser a perdu. Le jeu est celui
// que T. R. Dawson publie en 1934. Le Sphinx sait toujours où poser : il lit la
// valeur de chaque tronçon libre, comme au Nim (Sprague et Grundy, 1935) — un
// calcul fait une fois par longueur, puis gardé. Aux petits niveaux, depuis le
// 5 décembre 2026, il lui arrive de poser ailleurs (`riposteDuSphinx`).
//
// La règle ne connaît que de vrais coups : viser une place avant de poser est un
// choix d'écran (le plateau le tient en main). Un coup `{ pose }` fait avancer
// celui à qui c'est le tour, que l'état dit (`aMoi`) : le joueur d'abord, puis
// la riposte du Sphinx, que `rejouer` enchaîne.
//
// Le moule en tire aussi sans fin : une bande plus ou moins longue, où le Sphinx
// a souvent dressé d'avance quelques stèles. Elles coupent la bande en
// tronçons, et c'est ce qui la rend intéressante : sur une bande paire et nue, le
// miroir gagne toujours, et la stratégie se devine ; coupée, il faut compter.
import { alea, parmi, riposteDuSphinx, type Fiche, type Moule, type Niveau } from '../socle'

export interface FicheDeDalles extends Fiche {
  moule: 'dalles'
  /** Le nombre de dalles de la bande. */
  dalles: number
  /**
   * Les stèles que le Sphinx a dressées avant que tu commences, par leur première dalle. Le plateau les dessine de
   * l'état, comme celles qu'il pose en jouant : elles sont à lui.
   */
  steles?: readonly number[]
}
export interface EtatDeDalles {
  /** Chaque dalle : 0 libre, 1 sous une stèle du joueur, 2 sous une stèle du Sphinx. */
  d: number[]
  /** Chaque stèle posée, dans l'ordre : sa première dalle et son camp. Deux stèles voisines de même camp ne se liraient plus dans les seules dalles. */
  poses: [number, number][]
  /** C'est au joueur de poser (sinon au Sphinx). */
  aMoi: boolean
}
export interface CoupDeDalles { pose: number }

const REFUS = 'Pas là : il faut deux dalles voisines encore libres.'

// La valeur d'une bande libre de n dalles : nulle, celui qui doit y jouer a perdu.
const VALEUR: number[] = [0, 0]
function valeurDUneBande(n: number): number {
  for (let k = VALEUR.length; k <= n; k++) {
    const vus = new Set<number>()
    for (let a = 0; a <= k - 2; a++) vus.add(VALEUR[a]! ^ VALEUR[k - 2 - a]!)
    let m = 0
    while (vus.has(m)) m++
    VALEUR[k] = m
  }
  return VALEUR[n]!
}
const libres = (d: readonly number[]): number[] => d.flatMap((c, i) => (i < d.length - 1 && !c && !d[i + 1] ? [i] : []))
function valeur(d: readonly number[]): number {
  let v = 0
  let long = 0
  for (let i = 0; i <= d.length; i++) {
    if (i < d.length && !d[i]) long++
    else {
      v ^= valeurDUneBande(long)
      long = 0
    }
  }
  return v
}
/** Les tronçons libres où une stèle tient encore, du plus court au plus long : deux bandes qui ont les mêmes se jouent pareil. */
function troncons(d: readonly number[]): string {
  const longueurs: number[] = []
  let long = 0
  for (let i = 0; i <= d.length; i++) {
    if (i < d.length && !d[i]) long++
    else {
      if (long >= 2) longueurs.push(long)
      long = 0
    }
  }
  return longueurs.sort((a, b) => a - b).join('+')
}
/** Ce que vaut la bande une fois une stèle posée en `i` : nulle, celui qui doit y jouer ensuite a perdu. */
function valeurApres(d: readonly number[], i: number): number {
  const apres = d.slice()
  apres[i] = apres[i + 1] = 1
  return valeur(apres)
}

function depart(f: FicheDeDalles): EtatDeDalles {
  const d = new Array<number>(f.dalles).fill(0)
  for (const i of f.steles ?? []) d[i] = d[i + 1] = 2
  return { d, poses: (f.steles ?? []).map((i): [number, number] => [i, 2]), aMoi: true }
}
/** Les premières poses permises, et celles qui gagnent : c'est leur part qui dit si une bande est fade ou retorse. */
export function premieresPoses(f: FicheDeDalles): { permises: number[]; gagnantes: number[] } {
  const { d } = depart(f)
  const permises = libres(d)
  return { permises, gagnantes: permises.filter(i => valeurApres(d, i) === 0) }
}

export const dalles: Moule<FicheDeDalles, EtatDeDalles, CoupDeDalles> = {
  cle: 'dalles',
  nom: 'Les dalles',
  socle: 'duel',
  unite: ['partie', 'parties'],
  depart,
  coups: (_f, e) => libres(e.d).map(i => ({ pose: i })),
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : n'importe quoi peut arriver à la place d'un objet.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Choisis où poser ta stèle, puis pose-la.' }
    const i = coup.pose
    if (!Number.isInteger(i) || i < 0 || i > f.dalles - 2 || e.d[i] || e.d[i + 1]) return { refus: REFUS }
    const qui = e.aMoi ? 1 : 2
    const d = e.d.slice()
    d[i] = d[i + 1] = qui
    return { etat: { d, poses: [...e.poses, [i, qui]], aMoi: !e.aMoi } }
  },
  // Qui doit jouer et ne le peut plus a perdu.
  fini: (_f, e) => (libres(e.d).length ? null : e.aMoi ? { perdu: 'Perdu : plus de place pour toi. Les dalles se relèvent.' } : { gagne: true }),
  riposte(f, e, hasard) {
    const l = libres(e.d)
    return { pose: riposteDuSphinx(f, hasard, l.filter(i => valeurApres(e.d, i) === 0), l) }
  },
  // Une bande de valeur nulle : qui doit y poser a perdu, s'il a en face quelqu'un qui compte.
  peutGagner: (_f, e) => valeur(e.d) !== 0,
  // Le Sphinx souffle une pose qui gagne, s'il en reste une : d'une position perdue, il n'a rien à dire.
  indice(_f, e) {
    const bonne = libres(e.d).find(i => valeurApres(e.d, i) === 0)
    return bonne === undefined ? null : { pose: bonne }
  },
  // Un duel n'a pas de plus court chemin : ce qu'on vérifie, c'est que celui qui commence peut gagner.
  verifier: f => (valeur(depart(f).d) ? { ok: true, note: 'qui commence peut gagner' } : { ok: false, note: 'qui commence perd toujours' }),
  // Toutes les bandes du niveau, puis une au hasard de la graine : la liste se dresse une fois par niveau, puis se garde.
  tirer: (graine, niveau) => parmi(alea(graine), bandesDuNiveau(niveau)),
}

/* ------------------------------------------------------------------ */
/* Les bandes tirées                                                   */
/* ------------------------------------------------------------------ */

/**
 * Ce qu'une bande tirée demande, niveau par niveau — un choix de produit, mesuré par la valeur de Grundy : sa longueur,
 * les stèles que le Sphinx a dressées d'avance, et la part des premières poses qui gagnent, de près d'une sur deux au
 * premier niveau (0,44 en moyenne sur les bandes gardées) à moins d'une sur dix au dernier. Les longueurs ne se
 * chevauchent pas : une bande n'a qu'un niveau, comme une paire de cruches un seul nombre de gestes — et une partie
 * en route se retrouve à son nom. Elle s'arrête à vingt dalles : la bande tient alors dans un téléphone de 360 px à
 * quatorze pixels la dalle, et c'est aux flèches qu'on vise.
 */
export const BANDES_DU_NIVEAU: Record<Niveau, { dalles: readonly [number, number]; steles: readonly [number, number]; gagnantes: readonly [number, number] }> = {
  1: { dalles: [7, 11], steles: [0, 2], gagnantes: [0.25, 0.7] },
  2: { dalles: [12, 13], steles: [0, 3], gagnantes: [0.12, 0.4] },
  3: { dalles: [14, 15], steles: [0, 3], gagnantes: [0.1, 0.25] },
  4: { dalles: [16, 17], steles: [0, 4], gagnantes: [0.07, 0.15] },
  5: { dalles: [18, 20], steles: [0, 4], gagnantes: [0, 0.1] },
}

/**
 * Toutes les façons de dresser `k` stèles sur `n` dalles sans qu'elles se touchent ni touchent un bord : collées, elles
 * ne feraient que raccourcir la bande. Une dalle seule à côté d'une stèle, elle, reste : elle ne reçoit jamais rien, et
 * c'est déjà une leçon.
 */
function placements(n: number, k: number): number[][] {
  const r: number[][] = []
  const suite = (debut: number, reste: number, poses: number[]) => {
    if (!reste) {
      if (n - debut >= 1) r.push(poses)
      return
    }
    for (let i = debut + 1; i <= n - 3; i++) suite(i + 2, reste - 1, [...poses, i])
  }
  suite(0, k, [])
  return r
}

const BANDES = new Map<Niveau, FicheDeDalles[]>()
function bandesDuNiveau(niveau: Niveau): FicheDeDalles[] {
  let bandes = BANDES.get(niveau)
  if (bandes) return bandes
  const { dalles: [court, long], steles: [peu, beaucoup], gagnantes: [rares, nombreuses] } = BANDES_DU_NIVEAU[niveau]
  // Une bande écrite ne se retire pas, même déguisée : une dalle morte au bord, derrière une stèle, laisse la même bande
  // à jouer — et le puits la propose déjà sous son nom.
  const ecrites = new Set(DALLES.map(f => troncons(depart(f).d)))
  bandes = []
  for (let n = court; n <= long; n++) {
    for (let k = peu; k <= beaucoup; k++) {
      for (const steles of placements(n, k)) {
        const f = tiree(n, steles, niveau)
        if (ecrites.has(troncons(depart(f).d))) continue
        const { permises, gagnantes } = premieresPoses(f)
        const part = gagnantes.length / permises.length
        // Au moins une pose gagne — celui qui commence doit pouvoir gagner —, et pas trop : un duel où tout gagne est fade.
        if (gagnantes.length && part >= rares && part <= nombreuses) bandes.push({ ...f, explication: explicationDe(f, gagnantes) })
      }
    }
  }
  BANDES.set(niveau, bandes)
  return bandes
}

const LETTRES = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt']
const enTete = (mot: string) => mot.charAt(0).toUpperCase() + mot.slice(1)

const tiree = (n: number, steles: readonly number[], niveau: Niveau): FicheDeDalles => {
  const k = steles.length
  const lesSteles = k === 1 ? 'une stèle' : `${LETTRES[k]} stèles`
  return {
    id: ['dalles', n, ...steles].join('-'), moule: 'dalles', niveau, tiree: true,
    titre: k ? `${enTete(LETTRES[n]!)} dalles, ${lesSteles}` : `${enTete(LETTRES[n]!)} dalles`,
    source: 'Tirée par le programme, sur le modèle du jeu de T. R. Dawson (1934)',
    recit: [
      k ? `${enTete(LETTRES[n]!)} dalles, et j’y ai déjà dressé ${k === 1 ? 'une de mes stèles' : `${LETTRES[k]} de mes stèles`}.` : `${enTete(LETTRES[n]!)} dalles, et nous deux.`,
      'Chacun son tour, on pose une stèle sur deux dalles voisines encore libres.',
      'Qui ne peut plus poser a perdu. Tu commences.',
    ],
    regle: 'Une stèle sur deux dalles voisines. Qui ne peut plus poser a perdu.',
    dalles: n,
    ...(k ? { steles } : {}),
  }
}

/**
 * La stratégie en mots, pour la langue au chat : sur une bande paire et nue, le miroir des fiches écrites ; partout
 * ailleurs, la valeur des tronçons — que personne ne fait de tête au-delà de quelques dalles, d'où la première pose dite.
 */
function explicationDe(f: FicheDeDalles, gagnantes: readonly number[]): readonly string[] {
  if (!f.steles?.length && f.dalles % 2 === 0) return EXPLICATION
  const i = gagnantes[0]!
  const valeurs = Array.from({ length: 8 }, (_, k) => valeurDUneBande(k + 1)).join(', ')
  return [
    `Chaque tronçon de dalles libres vaut un nombre, qui ne tient qu’à sa longueur : d’une à huit dalles, ${valeurs}. Les suivants, je les ai tous comptés.`,
    'Ces nombres s’ajoutent comme au jeu de Nim, en binaire et sans retenue. Laisse-moi toujours un total nul : je ne pourrai que le défaire, et toi le refaire.',
    `Ici, ta première stèle allait sur les dalles ${i + 1} et ${i + 2}${gagnantes.length > 1 ? ', entre autres' : ''}. Ensuite, compte encore.`,
  ]
}

/* ------------------------------------------------------------------ */
/* Les bandes écrites                                                  */
/* ------------------------------------------------------------------ */

const EXPLICATION = [
  'Pose ta première stèle au milieu : il reste autant de dalles de chaque côté.',
  'Ensuite, imite-moi : là où je pose d’un côté, pose en face, en miroir.',
  'Tant que je peux poser, tu le peux aussi. Le dernier coup est donc pour toi.',
]
const fiche = (n: number, niveau: 2 | 3 | 4, titre: string, phrase: string): FicheDeDalles => ({
  id: 'dalles-' + n, moule: 'dalles', niveau, titre,
  source: 'Le jeu de T. R. Dawson, 1934',
  recit: [phrase, 'Chacun son tour, on pose une stèle sur deux dalles voisines encore libres.', 'Qui ne peut plus poser a perdu. Tu commences.'],
  regle: 'Une stèle sur deux dalles voisines. Qui ne peut plus poser a perdu.',
  dalles: n, explication: EXPLICATION,
})

export const DALLES: readonly FicheDeDalles[] = [
  fiche(6, 2, 'Le petit jeu des dalles', 'Six dalles, et nous deux.'),
  fiche(10, 3, 'Le jeu des dalles', 'Dix dalles, cette fois.'),
  fiche(14, 4, 'Le grand jeu des dalles', 'Quatorze dalles. Tu crois avoir compris ?'),
]
