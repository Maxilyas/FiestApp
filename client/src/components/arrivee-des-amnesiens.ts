// L'arrivée des Amnésiens, sa trame : une fonction pure du temps (`poser`), portée de la maquette que le propriétaire a
// validée le 12 décembre 2026 (« Maquette parfaite ! » — `retours/2026-12-12/l-arrivee-des-amnesiens/maquette/`). La
// même seconde donne toujours la même pose : c'est elle qui permet de photographier n'importe quel instant
// (`rendu-invasion.ts`) et de l'éprouver sans horloge (`vortex-des-amnesiens.test.ts`). Rien ici ne touche au DOM : le
// composant (`ArriveeDesAmnesiens.tsx`) lit la pose et l'applique à ses pièces, image par image.
//
// Le repère est celui de la maquette, un téléphone de 360 × 640 : le composant le met à l'échelle de l'écran. Les
// répliques sont celles de la maquette, mot pour mot — l'épreuve les relit contre elle.

// ── La trame : chaque moment, son début (en secondes) ─────────────────────
/** La durée d'une coupe du casse : une prise. */
export const COUPE = 1.85
const T0 = { accueil: 0, brouillage: 0.6, mouahaha: 1.9, menace: 4.8, oubli: 7.7, souffle: 9.9, voila: 11.8, casse: 14.4 }
const encore = T0.casse + 3 * COUPE
const resiste = encore + 3.45
const quoi = resiste + 3.0
const ordre = quoi + 1.25
const vortex = ordre + 2.7
const carte = vortex + 3.3
const toi = carte + 0.75
/** Chaque moment de la trame et son début : 37 s en tout, comme la maquette. */
export const T = { ...T0, encore, resiste, quoi, ordre, vortex, carte, toi, fin: toi + 2.6 } as const
export const DUREE = T.fin

/** Les trois prises du casse : où, ce qu'ils emportent, ce qu'ils crient, où monte leur jauge. `ancre` : sur le monde peint, en pixels d'une carte large de 3440. */
export const PRISES = [
  { lieu: 'Grèce', ancre: [1916, 1078], zoom: 1.25, prise: 'a² + b²', bulle: 'Le théorème de Pythagore !', jauge: 34 },
  { lieu: 'Pays nordiques', ancre: [1834, 508], zoom: 1.0, prise: '🦌', bulle: 'Les rennes du père Noël !', jauge: 68 },
  { lieu: 'Chez toi', ancre: [1584, 923], zoom: 2.1, prise: '🔑', bulle: 'Et où tu as mis tes clés !', jauge: 97 },
] as const

/** La France, où la lumière tient bon : le cadrage large d'après le casse, et celui de la carte qui s'ouvre. */
export const FRANCE: readonly [number, number] = [1584, 923]
/** La largeur du monde peint dans le repère de la maquette ; sa hauteur suit son image. */
export const LARGEUR_DU_MONDE = 3440

export type Qui = 'chef' | 'second'
export interface Bulle {
  de: number
  a: number
  /** Qui parle : le lecteur d'écran le dit devant la réplique. */
  qui: Qui
  texte: string
  /** Son centre, et son haut, dans le repère de la maquette. */
  x: number
  y: number
  vers: 'bas' | 'sans'
  /** Où tombe sa pointe, de gauche à droite. */
  pointe?: string
  large?: number
}

/** Les bulles : de quand à quand, qui parle, leur texte, où elles se posent, vers qui elles pointent. */
export const BULLES: readonly Bulle[] = [
  { de: T.mouahaha + 0.6, a: T.menace, qui: 'chef', texte: 'Mouahaha ! Terriens !', x: 180, y: 104, vers: 'bas' },
  { de: T.menace + 0.15, a: T.oubli, qui: 'chef', texte: 'Nous allons voler tout votre…', x: 180, y: 86, vers: 'bas' },
  { de: T.oubli + 0.5, a: T.souffle, qui: 'chef', texte: '…votre… euh…', x: 180, y: 112, vers: 'bas' },
  { de: T.souffle + 0.4, a: T.voila, qui: 'second', texte: 'Savoir, chef.', x: 258, y: 338, vers: 'bas', pointe: '58%' },
  { de: T.voila + 0.1, a: T.casse, qui: 'chef', texte: 'Voilà ! Tout votre SAVOIR !', x: 180, y: 86, vers: 'bas' },
  ...PRISES.map((p, i): Bulle => ({ de: T.casse + i * COUPE + 0.12, a: T.casse + (i + 1) * COUPE, qui: 'second', texte: p.bulle, x: 180, y: 536, vers: 'sans' })),
  // Le clin d'œil à Astérix, dit par le second, en deux bulles (le souhait du propriétaire) : d'une traite, la phrase
  // ne tient pas sur un téléphone. Une phrase, rien d'autre d'Astérix — ni nom, ni image.
  { de: T.encore + 0.5, a: T.resiste, qui: 'second', texte: 'Chef… un village peuplé d’irréductibles Gaulois…', x: 172, y: 282, vers: 'bas', pointe: '26%', large: 290 },
  { de: T.resiste, a: T.quoi, qui: 'second', texte: '…résiste encore et toujours à l’envahisseur !', x: 172, y: 282, vers: 'bas', pointe: '26%', large: 290 },
  { de: T.quoi + 0.08, a: T.ordre, qui: 'chef', texte: 'QUOI ?!', x: 262, y: 262, vers: 'bas' },
  { de: T.ordre + 0.1, a: T.vortex, qui: 'chef', texte: 'Alors aspirez leur appli du savoir !', x: 196, y: 236, vers: 'bas', pointe: '74%', large: 250 },
]

/** La chute, sous l'avatar du joueur, et son geste. */
export const CHUTE = 'L’irréductible, c’est toi.'
export const GESTE = 'Défendre la Terre'
/** Le tampon du brouillage, et le titre de la jauge. */
export const SIGNAL = 'SIGNAL INCONNU'
export const EMPRISE = 'Emprise des Amnésiens'

// ── Les outils ────────────────────────────────────────────────────────────
const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** L'avancée de `t` entre `a` et `b`, de 0 à 1. */
const entre = (t: number, a: number, b: number) => borne((t - a) / (b - a))
const doux = (p: number) => p * p * (3 - 2 * p)
const sortie = (p: number) => 1 - Math.pow(1 - p, 3)
/** Un rebond qui dépasse un peu avant de se poser. */
const rebond = (p: number) => {
  const c = 1.9
  return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2)
}
const mix = (a: number, b: number, p: number) => a + (b - a) * p
/** Un nombre au hasard, toujours le même pour le même grain : le brouillage se rejoue à l'identique. */
const hasard = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

// ── Le vortex : l'accueil aspiré, bloc par bloc ───────────────────────────
/**
 * Un bloc de l'accueil, tel que la page l'a mesuré au début du vortex : son centre par rapport à l'épingle de
 * l'Invasion, en pixels de l'écran. Les plus proches partent les premiers.
 */
export interface Bloc {
  cx: number
  cy: number
}

export const DEPART_DES_BLOCS = 0.55
const ECART_DES_BLOCS = 0.15
const VOL_D_UN_BLOC = 0.85

/**
 * L'écart entre deux départs : celui de la maquette (treize morceaux, 0,15 s), resserré quand l'accueil en a plus —
 * le dernier doit être avalé avant que la carte ne s'ouvre.
 */
export function ecartDesBlocs(n: number): number {
  if (n <= 1) return ECART_DES_BLOCS
  const juste = (T.carte - T.vortex - 0.1 - DEPART_DES_BLOCS - VOL_D_UN_BLOC) / (n - 1)
  // Treize tombent juste — à la virgule flottante près, que l'écart de la maquette ne doit pas perdre.
  return juste >= ECART_DES_BLOCS - 1e-9 ? ECART_DES_BLOCS : juste
}

// ── La pose ───────────────────────────────────────────────────────────────
export type PoseDuChef = 'rire' | 'menace' | 'oubli' | 'stupeur'
export type PoseDuSecond = 'souffle' | 'rire'

export interface PoseDUnBloc {
  /** Son déplacement, en pixels de l'écran. */
  dx: number
  dy: number
  rotation: number
  echelle: number
  opacite: number
  /** Sa luminosité (1 : telle quelle). */
  eclat: number
  /** Son avancée vers l'épingle, de 0 à 1. */
  avance: number
}

export interface Pose {
  /** Le vrai accueil se voit : le brouillage du début, puis le vortex. Sinon la scène le couvre, sa nuit à elle. */
  accueil: boolean
  /** Le brouillage : chaque bloc saute de côté, d'un pas de 70 ms ; null hors de lui. */
  brouillage: { dx: number; opacite: number }[] | null
  teinte: number | null
  balayage: number | null
  tampon: boolean
  transmission: null | {
    opacite: number
    chef: { pose: PoseDuChef; y: number; rotation: number; echelle: number }
    second: null | { pose: PoseDuSecond; x: number; y: number }
  }
  casse: null | {
    /** Le monde peint, posé dans le repère de la maquette : `translate(x, y) scale(zoom)`. */
    monde: { x: number; y: number; zoom: number }
    lieu: string | null
    voleur: null | { x: number; y: number; retourne: boolean; prise: string; emoji: boolean }
    lumiere: number | null
    surpris: number | null
    stupeur: null | { pose: 'stupeur' | 'menace'; x: number; y: number; echelle: number }
  }
  jauge: null | { valeur: number; opacite: number }
  bulle: null | { index: number; texte: string; x: number; y: number; vers: 'bas' | 'sans'; pointe: string; large: number | null; echelle: number; opacite: number }
  vortex: null | {
    blocs: PoseDUnBloc[]
    nuit: number
    spirale: { opacite: number; rotation: number; echelle: number }
    trou: { opacite: number; echelle: number }
    epingle: number
  }
  /** Le rayon du cercle par lequel la carte s'ouvre depuis l'épingle, dans le repère de la maquette ; null avant. */
  carte: number | null
  final: null | { opacite: number; halo: number; phrase: number; bouton: { opacite: number; y: number } }
  flash: number | null
  passer: boolean
}

/** Le nombre de blocs que le brouillage fait sauter quand la page n'en a pas mesuré : les quatorze bandes de la maquette. */
const BANDES = 14

/**
 * La pose de chaque pièce à l'instant `t` (en secondes depuis le début) : la maquette, ligne pour ligne. `blocs` : les
 * morceaux de l'accueil à aspirer, mesurés par la page.
 */
export function poser(t: number, blocs: readonly Bloc[] = []): Pose {
  // L'accueil, puis le signal qui le brouille.
  const brouille = t >= T.brouillage && t < T.mouahaha + 0.25
  let brouillage: Pose['brouillage'] = null
  if (brouille) {
    const force = t < T.mouahaha ? entre(t, T.brouillage, T.brouillage + 0.9) : 1
    const pas = Math.floor(t / 0.07)
    brouillage = Array.from({ length: Math.max(blocs.length, BANDES) }, (_, i) => {
      const saute = hasard(pas * 17 + i) < 0.22 + 0.5 * force
      return { dx: saute ? (hasard(pas * 31 + i * 7) - 0.5) * 46 * force : 0, opacite: hasard(pas * 5 + i * 3) < 0.08 * force ? 0.25 : 1 }
    })
  }
  const teinte = t >= T.brouillage && t < T.mouahaha + 0.25 ? 0.75 * entre(t, T.brouillage, T.mouahaha) : null
  const balayage = t >= T.brouillage && t < T.casse ? (t < T.mouahaha ? 0.7 * entre(t, T.brouillage, T.brouillage + 0.6) : 0.5) : null
  const tampon = t >= T.brouillage + 0.3 && t < T.mouahaha && (t - T.brouillage) % 0.42 < 0.3

  // La transmission : le chef monte, rit, menace, oublie ; son second lui souffle.
  let transmission: Pose['transmission'] = null
  if (t >= T.mouahaha && t < T.casse) {
    const pose: PoseDuChef = t < T.menace ? 'rire' : t < T.oubli ? 'menace' : t < T.voila ? 'oubli' : 'rire'
    let y = 0
    let r = 0
    let s = 1
    if (t < T.menace) {
      // Il monte du bas, puis rit : tout le buste tressaute.
      y = mix(470, 0, rebond(entre(t, T.mouahaha + 0.05, T.mouahaha + 0.65)))
      const rit = entre(t, T.mouahaha + 0.6, T.mouahaha + 0.8)
      y -= rit * 9 * Math.abs(Math.sin((t - T.mouahaha) * Math.PI * 4.6))
      r = rit * 1.4 * Math.sin((t - T.mouahaha) * Math.PI * 4.6)
    } else if (t < T.oubli) {
      // Il se penche vers nous, sûr de lui.
      s = mix(1, 1.08, sortie(entre(t, T.menace, T.menace + 0.5)))
      y = 4 * Math.sin((t - T.menace) * 2.2)
    } else if (t < T.voila) {
      // Le trou : tout s'arrête une demi-seconde, puis il se gratte la tête.
      s = 1.08
      const apres = Math.max(0, t - T.oubli - 0.5)
      r = 1.6 * Math.sin(apres * 5.2) * Math.min(1, apres * 2)
    } else {
      const pop = entre(t, T.voila, T.voila + 0.35)
      s = mix(1.2, 1.04, sortie(pop))
      y = -10 * Math.abs(Math.sin((t - T.voila) * Math.PI * 4.6))
      r = 1.4 * Math.sin((t - T.voila) * Math.PI * 4.6)
    }
    // Le second glisse de la droite, souffle, puis rit avec son chef.
    let second: NonNullable<Pose['transmission']>['second'] = null
    if (t >= T.souffle) {
      const x = mix(240, 0, rebond(entre(t, T.souffle, T.souffle + 0.45)))
      const by = t >= T.voila ? -7 * Math.abs(Math.sin((t - T.voila) * Math.PI * 5.2)) : 3 * Math.sin((t - T.souffle) * 3)
      second = { pose: t < T.voila ? 'souffle' : 'rire', x, y: by }
    }
    transmission = { opacite: entre(t, T.mouahaha, T.mouahaha + 0.25), chef: { pose, y, rotation: r, echelle: s }, second }
  }

  // Le casse : trois coupes, la jauge qui monte ; puis la lumière qui reste, et l'ordre du chef.
  let casse: Pose['casse'] = null
  let jauge = 0
  if (t >= T.casse && t < T.vortex) {
    const k = Math.min(PRISES.length - 1, Math.floor((t - T.casse) / COUPE))
    const coupe = t < T.encore
    const p = coupe ? PRISES[k] : null
    const dans = coupe ? (t - T.casse - k * COUPE) / COUPE : 0
    // La carte : serrée sur le lieu de la prise, puis large sur la France.
    const large = entre(t, T.encore, T.encore + 0.5)
    const ancre = p ? p.ancre : FRANCE
    const zoom = p ? p.zoom * (1 + 0.04 * dans) : mix(1.5, 0.95, sortie(large))
    const derive = p ? (k % 2 ? 1 : -1) * 14 * dans : 0
    let voleur: NonNullable<Pose['casse']>['voleur'] = null
    if (p) {
      // Vers la gauche, il se retourne — sa prise, elle, reste à l'endroit.
      const sens = k % 2 ? -1 : 1
      const x = mix(-300, 372, dans)
      const y = 9 * Math.sin(dans * Math.PI * 6)
      voleur = { x: sens > 0 ? x : 72 - x, y, retourne: sens < 0, prise: p.prise, emoji: !/[a-z]/.test(p.prise) }
      const avant = k === 0 ? 0 : PRISES[k - 1].jauge
      jauge = mix(avant, p.jauge, doux(entre(dans, 0.25, 0.7)))
    } else {
      // Leur premier recul : un cran de moins quand le chef comprend qu'il reste quelqu'un.
      jauge = t < T.quoi ? 97 : 96
    }
    // La lumière qui reste, sur la France : le village. Le second, pris sur le fait ; le chef n'en revient pas, puis
    // donne son ordre, le doigt vers nous.
    const reste = t >= T.encore
    let stupeur: NonNullable<Pose['casse']>['stupeur'] = null
    if (t >= T.quoi) {
      const pop = rebond(entre(t, T.quoi, T.quoi + 0.32))
      const tremble = t < T.ordre ? 3 * Math.sin((t - T.quoi) * 40) * (1 - entre(t, T.quoi, T.quoi + 0.7)) : 0
      const penche = t >= T.ordre ? mix(1, 1.1, sortie(entre(t, T.ordre, T.ordre + 0.4))) : 1
      stupeur = { pose: t < T.ordre ? 'stupeur' : 'menace', x: tremble, y: mix(300, 0, pop), echelle: penche }
    }
    casse = {
      monde: { x: 180 - ancre[0] * zoom + derive, y: 300 - ancre[1] * zoom, zoom },
      lieu: p ? p.lieu : null,
      voleur,
      lumiere: reste ? 0.26 * (1 + 0.12 * Math.sin((t - T.encore) * 6.5)) : null,
      surpris: reste ? mix(260, 0, rebond(entre(t, T.encore + 0.05, T.encore + 0.45))) : null,
      stupeur,
    }
  }
  // La jauge du jeu : elle monte ici ; on la verra descendre à chaque bonne réponse.
  const avecJauge = t >= T.casse && t < T.vortex
  const laJauge = avecJauge ? { valeur: jauge, opacite: t >= T.encore && (t - T.encore) % 0.5 < 0.12 ? 0.45 : 1 } : null

  // Les bulles : entières d'un coup, avec un petit rebond.
  const index = BULLES.findIndex(x => t >= x.de && t < x.a)
  let bulle: Pose['bulle'] = null
  if (index >= 0) {
    const b = BULLES[index]
    bulle = {
      index,
      texte: b.texte,
      x: b.x,
      y: b.y,
      vers: b.vers,
      pointe: b.pointe ?? '50%',
      large: b.large ?? null,
      echelle: mix(0.6, 1, rebond(entre(t, b.de, b.de + 0.2))),
      opacite: entre(t, b.de, b.de + 0.1),
    }
  }

  // Le vortex : l'accueil revient, tremble, puis s'engouffre morceau par morceau dans l'épingle de l'Invasion — le
  // menu, les boutons, les titres : c'est l'application du savoir qu'ils aspirent.
  let leVortex: Pose['vortex'] = null
  if (t >= T.vortex) {
    const tau = t - T.vortex
    const fin = T.carte - T.vortex
    const ecart = ecartDesBlocs(blocs.length)
    // Les plus proches de l'épingle partent les premiers.
    const ordre = blocs.map((b, i) => ({ i, rayon: Math.hypot(b.cx, b.cy) })).sort((a, b) => a.rayon - b.rayon || a.i - b.i)
    const poses: PoseDUnBloc[] = blocs.map(() => ({ dx: 0, dy: 0, rotation: 0, echelle: 1, opacite: 1, eclat: 1, avance: 0 }))
    let avales = 0
    ordre.forEach(({ i: n }, rang) => {
      const bloc = blocs[n]
      const rayon = Math.hypot(bloc.cx, bloc.cy)
      const angle = Math.atan2(bloc.cy, bloc.cx)
      const q = entre(tau, DEPART_DES_BLOCS + rang * ecart, DEPART_DES_BLOCS + rang * ecart + VOL_D_UN_BLOC)
      const e = Math.pow(q, 1.7)
      // Avant de partir, tout tremble ; puis chaque morceau file en spirale vers l'épingle, en tournant et en rétrécissant.
      const frisson = q === 0 ? entre(tau, 0.1, DEPART_DES_BLOCS) * 1.4 : 0
      const r = rayon * (1 - e)
      const a = angle + 2.4 * e
      poses[n] = {
        dx: r * Math.cos(a) - bloc.cx + frisson * Math.sin(tau * 60 + rang * 2.1),
        dy: r * Math.sin(a) - bloc.cy + frisson * Math.cos(tau * 53 + rang * 1.3),
        rotation: 300 * e,
        echelle: Math.max(0, 1 - 0.98 * e),
        opacite: 1 - entre(q, 0.85, 1),
        eclat: q > 0 ? 1 + 0.5 * q : 1,
        avance: q,
      }
      if (q >= 1) avales += 1
    })
    // La nuit gagne l'écran à mesure que l'application s'en va.
    const vide = entre(tau, DEPART_DES_BLOCS, DEPART_DES_BLOCS + Math.max(1, blocs.length) * ecart + VOL_D_UN_BLOC)
    const present = Math.pow(Math.sin(Math.PI * borne(entre(tau, 0.2, fin + 0.1))), 0.55)
    // L'épingle grossit de ce qu'elle avale, bat, puis déglutit.
    const gorgee = entre(tau, fin - 0.32, fin)
    leVortex = {
      blocs: poses,
      nuit: doux(vide),
      spirale: { opacite: 0.9 * present, rotation: -300 * Math.pow(tau, 1.5), echelle: mix(1.25, 0.45, Math.pow(vide, 1.4)) },
      trou: { opacite: present, echelle: mix(0.5, 1.4, vide) },
      epingle: 1 + 0.07 * avales + 0.12 * Math.sin(tau * 15) * (1 - gorgee) + 0.9 * Math.sin(Math.PI * gorgee),
    }
  }

  // La carte s'ouvre depuis l'épingle ; puis c'est à toi.
  const laCarte = t >= T.carte ? 820 * sortie(entre(t, T.carte, T.carte + 0.8)) : null
  const final =
    t >= T.toi
      ? {
          opacite: entre(t, T.toi, T.toi + 0.35),
          halo: rebond(entre(t, T.toi + 0.05, T.toi + 0.5)),
          phrase: entre(t, T.toi + 0.35, T.toi + 0.75),
          bouton: { opacite: entre(t, T.toi + 0.9, T.toi + 1.2), y: mix(18, 0, sortie(entre(t, T.toi + 0.9, T.toi + 1.3))) },
        }
      : null

  // Les éclairs de coupe.
  const eclair = Math.max(1 - entre(t, T.casse, T.casse + 0.14), t >= T.carte - 0.06 ? 1 - entre(t, T.carte - 0.06, T.carte + 0.22) : 0)
  const flash = (t >= T.casse && t < T.casse + 0.14) || (t >= T.carte - 0.06 && t < T.carte + 0.22) ? 0.85 * eclair : null

  return {
    accueil: t < T.mouahaha + 0.2 || (t >= T.vortex && t < T.carte + 0.8),
    brouillage,
    teinte,
    balayage,
    tampon,
    transmission,
    casse,
    jauge: laJauge,
    bulle,
    vortex: leVortex,
    carte: laCarte,
    final,
    flash,
    // « Passer » n'arrive qu'avec la transmission : la première seconde doit avoir l'air d'une vraie panne. Il se tait le
    // temps du vortex, comme sur la maquette, et revient avec le bouton de la fin — sans lui, qui ne veut pas défendre la
    // Terre tout de suite n'aurait que la touche Échap pour sortir.
    passer: (t >= T.mouahaha && t < T.vortex) || t >= T.toi + 1.2,
  }
}

/** Les répliques dans l'ordre, pour le lecteur d'écran : qui parle, puis ce qu'il dit. */
export const REPLIQUES: readonly { qui: Qui; texte: string }[] = BULLES.map(b => ({ qui: b.qui, texte: b.texte }))
