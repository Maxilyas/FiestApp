// L'échiquier : poser des pièces sur un damier, sous une seule contrainte. Deux
// familles s'y jouent. « En paix » : aucune pièce n'en menace une autre — les
// huit reines de Max Bezzel (1848), les quatorze fous de Dudeney. « En garde » :
// chaque case est occupée ou menacée — les cinq reines de Jaenisch (1862), les
// huit fous de Dudeney.
//
// Une fiche donne : `cote` (le damier), `piece` (reine ou fou), `combien` (les
// pièces du damier fini), `but` (`paix` ou `garde`), `imposees` (celles que le
// Sphinx a posées d'avance, et qui ne s'ôtent pas), et `borne` quand elle
// annonce un record : le programme vérifie alors qu'une pièce de plus (en paix)
// ou de moins (en garde) ne se peut pas.
//
// Les huit reines ou les quatorze fous ne se résolvent pas par un parcours en
// largeur du socle (des millions d'états) : le moule a son propre `verifier`, un
// retour arrière qui compte toutes les dispositions et en garde une.
//
// Le moule tire aussi ses énigmes. Huit reines en paix se posent de 92 façons,
// et le joueur qui en trouve une n'a rien eu à déduire : le Sphinx pose donc
// quelques pièces lui-même (`imposees`), juste assez pour qu'il ne reste qu'une
// façon de finir — c'est ce qui fait d'une pose une énigme, et non un essai.
import { VISITES_POUR_UN_INDICE, alea, melanger, parmi, pluriel, visiter, type Fiche, type Moule, type Niveau, type Verdict, type Visites } from '../socle'

export type PieceDEchiquier = 'reine' | 'fou'

export interface FicheDEchiquier extends Fiche {
  moule: 'echiquier'
  /** Le côté du damier (huit au plus : les cases d'un compte « en garde » tiennent en deux entiers de 32 bits). */
  cote: number
  piece: PieceDEchiquier
  /** Les pièces du damier fini, celles du Sphinx comprises. */
  combien: number
  but: 'paix' | 'garde'
  /** Un record annoncé : le programme prouve qu'on ne fait pas mieux. */
  borne?: boolean
  /** Les cases où le Sphinx a posé une pièce avant le joueur : elles comptent dans `combien`, et ne s'ôtent pas. */
  imposees?: readonly number[]
}
/** `poses` garde l'ordre des poses : la solution se rejoue pièce après pièce. */
export interface EtatDEchiquier { poses: number[] }
export type CoupDEchiquier = { pose: number } | { ote: number }

// `pas` : les directions où la pièce glisse. La première sert au programme pour ranger les cases en lignes.
export const PIECES_DEchiquier: Record<PieceDEchiquier, { nom: string; noms: string; une: string; deplacer: string; mienne: string; pas: readonly (readonly [number, number])[] }> = {
  reine: { nom: 'reine', noms: 'reines', une: 'une', deplacer: 'ôtes-en une pour la déplacer', mienne: 'Celle-là, c’est moi qui l’ai posée : elle reste.', pas: [[0, 1], [1, 0], [1, 1], [1, -1]] },
  fou: { nom: 'fou', noms: 'fous', une: 'un', deplacer: 'ôtes-en un pour le déplacer', mienne: 'Celui-là, c’est moi qui l’ai posé : il reste.', pas: [[1, 1], [1, -1]] },
}
const imposeesDe = (f: FicheDEchiquier): readonly number[] => f.imposees ?? []
/** Ce que le joueur pose lui-même : la jauge et le refus d'une pièce de trop ne comptent que les siennes. */
const aPoser = (f: FicheDEchiquier): number => f.combien - imposeesDe(f).length
// Ce qui ne change pas le long d'une direction : deux cases de même clé sont sur la même ligne.
const cle = (n: number, i: number, [dr, dc]: readonly [number, number]) => Math.floor(i / n) * dc - (i % n) * dr

/**
 * Ce que chaque case menace. Une pièce menace toute sa ligne, même derrière une
 * autre : entre pièces pareilles, celle qui fait écran menace à sa place, et le
 * compte des cases gardées est le même.
 */
const cartes = new WeakMap<FicheDEchiquier, number[][]>()
export function portees(f: FicheDEchiquier): number[][] {
  let c = cartes.get(f)
  if (!c) {
    const n = f.cote
    const cases = [...Array(n * n).keys()]
    c = cases.map(i => cases.filter(j => j !== i && PIECES_DEchiquier[f.piece].pas.some(d => cle(n, i, d) === cle(n, j, d))))
    cartes.set(f, c)
  }
  return c
}
/** Combien de pièces menacent chaque case. */
export function menaces(f: FicheDEchiquier, e: EtatDEchiquier): number[] {
  const m = new Array<number>(f.cote * f.cote).fill(0)
  const p = portees(f)
  for (const i of e.poses) for (const j of p[i]!) m[j]!++
  return m
}
const tient = (f: FicheDEchiquier, e: EtatDEchiquier, m = menaces(f, e)) => (f.but === 'garde' ? m.every((x, i) => x || e.poses.includes(i)) : e.poses.every(i => !m[i]))

interface Compte { n: number; solution: number[] | null }

/**
 * En paix : chaque pièce tient seule sa ligne. On descend donc ligne après
 * ligne — une pièce, ou rien si la fiche laisse des lignes vides — et chaque
 * disposition se compte une fois. Case par case, les quatorze fous
 * demandaient des dizaines de millions d'essais. Une pièce imposée tient déjà
 * sa ligne, et menace d'avance ce qu'elle menace : la solution ne dit que les
 * pièces du joueur, `chaque` reçoit le damier entier. `visites` borne la
 * descente (un indice, sur un téléphone) : passée sa borne, le compte est faux,
 * et c'est à qui la lui donne de le savoir.
 */
function enPaix(f: FicheDEchiquier, combien: number, fixes: readonly number[] = [], chaque?: (poses: number[]) => void, visites?: Visites): Compte {
  const n = f.cote
  const menace = portees(f)
  const rangs = new Map<number, number[]>()
  for (let i = 0; i < n * n; i++) {
    const k = cle(n, i, PIECES_DEchiquier[f.piece].pas[0]!)
    rangs.set(k, [...(rangs.get(k) ?? []), i])
  }
  const sous = new Array<number>(n * n).fill(0)
  for (const i of fixes) for (const j of menace[i]!) sous[j]!++
  // Deux pièces du Sphinx qui se menacent : rien ne se finit en paix.
  if (fixes.some(i => sous[i])) return { n: 0, solution: null }
  // Les lignes courtes d'abord : un coin n'a qu'une case, et son choix ferme aussitôt les grandes diagonales.
  const lignes = [...rangs.values()].filter(l => !l.some(i => fixes.includes(i))).sort((a, b) => a.length - b.length)
  const reste = combien - fixes.length
  if (reste < 0 || reste > lignes.length) return { n: 0, solution: null }
  const prises: number[] = []
  let total = 0
  let solution: number[] | null = null
  const descend = (l: number, vides: number) => {
    if (!visiter(visites)) return
    if (prises.length === reste) { total++; solution = solution ?? prises.slice(); chaque?.([...fixes, ...prises]); return }
    if (l >= lignes.length) return
    for (const i of lignes[l]!) {
      if (sous[i]) continue
      prises.push(i)
      for (const j of menace[i]!) sous[j]!++
      descend(l + 1, vides)
      for (const j of menace[i]!) sous[j]!--
      prises.pop()
    }
    if (vides) descend(l + 1, vides - 1)
  }
  descend(0, lignes.length - reste)
  return { n: total, solution }
}

/**
 * En garde : une case sans garde doit en recevoir une, d'une pièce posée sur
 * elle ou sur sa ligne. On essaie ces cases l'une après l'autre, et celle
 * qu'on vient d'essayer est écartée pour les suivantes : sans cela, la même
 * disposition se compterait autant de fois qu'elle a d'ordres de pose. On
 * prend la case sans garde qui a le moins de secours : une impasse se voit
 * tout de suite. Les cases tiennent dans deux entiers de 32 bits — un damier
 * de 64 cases au plus —, parce que ce compte se refait à chaque visite. Une
 * pièce imposée garde d'avance, et sa case est écartée comme une case prise.
 * Une fois tout gardé, les pièces qui restent se comptent sans se poser
 * (`choix`) ; `chaque` les pose pourtant, une à une, pour qui veut chaque façon
 * de finir — les pièces du joueur seules, comme la solution — et `visites`
 * borne alors la descente et ces poses (plus haut, `enPaix`).
 */
function enGarde(f: FicheDEchiquier, combien: number, fixes: readonly number[] = [], chaque?: (poses: number[]) => void, visites?: Visites): Compte {
  const n2 = f.cote * f.cote
  const lignes = portees(f)
  const LO = lignes.map((_, i) => (i < 32 ? 1 << i : 0))
  const HI = lignes.map((_, i) => (i < 32 ? 0 : 1 << (i - 32)))
  // Une case garde celles de ses lignes et elle-même — et ce sont aussi celles qui la gardent.
  const autour = lignes.map((l, i) => [i, ...l])
  const GLO = autour.map(l => l.reduce((m, j) => m | LO[j]!, 0))
  const GHI = autour.map(l => l.reduce((m, j) => m | HI[j]!, 0))
  const TLO = n2 >= 32 ? -1 : (1 << n2) - 1
  const THI = n2 >= 64 ? -1 : n2 > 32 ? (1 << (n2 - 32)) - 1 : 0
  const large = Math.max(...autour.map(l => l.length))
  const compte = (x: number) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24 }
  const choix = (m: number, k: number) => { if (k > m) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (m - k + i)) / i; return Math.round(r) }
  const prises: number[] = []
  let total = 0
  let solution: number[] | null = null
  // `xlo`, `xhi` : les cases où l'on ne posera plus — prises, ou écartées.
  const descend = (k: number, lo: number, hi: number, xlo: number, xhi: number) => {
    if (!visiter(visites)) return
    if (lo === TLO && hi === THI) {
      // Tout est gardé : les pièces qui restent vont n'importe où ailleurs.
      const libres = n2 - compte(xlo) - compte(xhi)
      total += choix(libres, k)
      if (!solution && libres >= k) solution = [...prises, ...autour.map(l => l[0]!).filter(i => !(xlo & LO[i]!) && !(xhi & HI[i]!)).slice(0, k)]
      if (chaque && libres >= k) {
        const ailleurs = autour.map(l => l[0]!).filter(i => !(xlo & LO[i]!) && !(xhi & HI[i]!))
        const encore: number[] = []
        const poser = (de: number) => {
          if (!visiter(visites)) return
          if (encore.length === k) return chaque([...prises, ...encore])
          for (let i = de; i <= ailleurs.length - (k - encore.length); i++) {
            encore.push(ailleurs[i]!)
            poser(i + 1)
            encore.pop()
          }
        }
        poser(0)
      }
      return
    }
    if (k <= 0) return
    if (n2 - compte(lo) - compte(hi) > k * large) return
    let s = -1
    let secours = 99
    for (let i = 0; i < n2 && secours; i++) {
      if ((lo & LO[i]!) || (hi & HI[i]!)) continue
      const c = compte(GLO[i]! & ~xlo) + compte(GHI[i]! & ~xhi)
      if (c < secours) { s = i; secours = c }
    }
    if (s < 0) return
    for (const c of autour[s]!) {
      if ((xlo & LO[c]!) || (xhi & HI[c]!)) continue
      xlo |= LO[c]!
      xhi |= HI[c]!
      prises.push(c)
      descend(k - 1, lo | GLO[c]!, hi | GHI[c]!, xlo, xhi)
      prises.pop()
    }
  }
  if (combien < fixes.length) return { n: 0, solution: null }
  descend(
    combien - fixes.length,
    fixes.reduce((m, c) => m | GLO[c]!, 0),
    fixes.reduce((m, c) => m | GHI[c]!, 0),
    fixes.reduce((m, c) => m | LO[c]!, 0),
    fixes.reduce((m, c) => m | HI[c]!, 0),
  )
  return { n: total, solution }
}

/** Les pièces du Sphinx sont sur le damier, chacune une fois, et laissent au joueur de quoi poser. */
const imposeesBonnes = (f: FicheDEchiquier): boolean => {
  const fixes = imposeesDe(f)
  return fixes.every(i => Number.isInteger(i) && i >= 0 && i < f.cote * f.cote) && new Set(fixes).size === fixes.length && fixes.length < f.combien
}

/**
 * Les façons de finir une fiche qu'un indice a vues, et ce que leur recherche a
 * visité : `toutes`, quand elle est allée au bout sans passer sa borne.
 */
export interface FaconsDeFinir { solutions: readonly (readonly number[])[]; visites: number; toutes: boolean }
const FACONS = new WeakMap<FicheDEchiquier, FaconsDeFinir | null>()
/**
 * Chaque façon de finir, les pièces du joueur seules (sans celles du Sphinx) :
 * une fiche écrite en a jusqu'à des milliers, une tirée une ou deux — c'est à
 * quoi servent les pièces que le Sphinx y pose d'avance. Cherchées une fois par
 * fiche, au premier indice, sous la borne d'un téléphone
 * (`VISITES_POUR_UN_INDICE`). Passée, la recherche garde celles qu'elle a
 * trouvées : chacune est une vraie façon de finir, et un indice qui vise la plus
 * proche d'entre elles mène encore au but — moins droit, peut-être.
 */
export function faconsDeFinirLEchiquier(f: FicheDEchiquier): FaconsDeFinir | null {
  if (FACONS.has(f)) return FACONS.get(f)!
  let r: FaconsDeFinir | null = null
  if (imposeesBonnes(f) && PIECES_DEchiquier[f.piece]) {
    const fixes = imposeesDe(f)
    const solutions: number[][] = []
    const visites: Visites = { faites: 0, max: VISITES_POUR_UN_INDICE }
    // `enPaix` rend le damier entier, `enGarde` les pièces du joueur : chacune est ramenée aux siennes.
    if (f.but === 'garde') enGarde(f, f.combien, fixes, poses => solutions.push(poses), visites)
    else enPaix(f, f.combien, fixes, poses => solutions.push(poses.filter(i => !fixes.includes(i))), visites)
    if (solutions.length) r = { solutions, visites: Math.min(visites.faites, visites.max), toutes: visites.faites <= visites.max }
  }
  FACONS.set(f, r)
  return r
}

export const echiquier: Moule<FicheDEchiquier, EtatDEchiquier, CoupDEchiquier> = {
  cle: 'echiquier',
  nom: 'L’échiquier',
  socle: 'pose',
  unite: ['pose', 'poses'],
  // Les pièces du Sphinx sont là dès le départ : la solution, rejouée, ne pose que celles du joueur.
  depart: f => ({ poses: [...imposeesDe(f)] }),
  jauge(f, e) {
    const siennes = e.poses.length - imposeesDe(f).length
    return `${siennes} ${PIECES_DEchiquier[f.piece][siennes > 1 ? 'noms' : 'nom']} sur ${aPoser(f)}`
  },
  coups(f, e) {
    const libres = e.poses.length < f.combien ? [...Array(f.cote * f.cote).keys()].filter(i => !e.poses.includes(i)) : []
    return [...libres.map(i => ({ pose: i })), ...e.poses.filter(i => !imposeesDe(f).includes(i)).map(i => ({ ote: i }))]
  },
  jouer(f, e, coup) {
    const p = PIECES_DEchiquier[f.piece]
    const n2 = f.cote * f.cote
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup, ni que sa case existe.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche une case du damier.' }
    if ('ote' in coup && Number.isInteger(coup.ote) && coup.ote >= 0 && coup.ote < n2) {
      if (!e.poses.includes(coup.ote)) return { refus: 'Il n’y a rien à ôter ici.' }
      if (imposeesDe(f).includes(coup.ote)) return { refus: p.mienne }
      return { etat: { poses: e.poses.filter(i => i !== coup.ote) } }
    }
    if (!('pose' in coup) || !Number.isInteger(coup.pose) || coup.pose < 0 || coup.pose >= n2) return { refus: 'Touche une case du damier.' }
    if (e.poses.includes(coup.pose)) return { refus: 'Cette case est prise.' }
    if (e.poses.length >= f.combien) return { refus: `Tu as posé tes ${aPoser(f)} ${p.noms} : ${p.deplacer}.` }
    return { etat: { poses: [...e.poses, coup.pose] } }
  },
  fini: (f, e) => (e.poses.length === f.combien && tient(f, e) ? { gagne: true } : null),
  verifier(f): Verdict<CoupDEchiquier> {
    const p = PIECES_DEchiquier[f.piece]
    const fixes = imposeesDe(f)
    if (!imposeesBonnes(f)) return { ok: false, note: 'des pièces imposées hors du damier, en double, ou plus rien à poser' }
    const compter = f.but === 'garde' ? enGarde : enPaix
    const r = compter(f, f.combien, fixes)
    if (!r.n || !r.solution) return { ok: false, note: 'aucune solution' }
    let note = pluriel(r.n, 'solution')
    if (f.borne) {
      // Un record annoncé se prouve : « le plus de fous possible » ne vaut que si quinze ne tiennent pas.
      if (compter(f, f.combien + (f.but === 'garde' ? -1 : 1), fixes).n) return { ok: false, note: `on fait mieux que ${f.combien} ${p.noms}` }
      note += `, et pas ${p.une} ${p.nom} de ${f.but === 'garde' ? 'moins' : 'plus'}`
    }
    return { ok: true, coups: aPoser(f), solution: r.solution.map(i => ({ pose: i })), note }
  },
  /**
   * Le pas soufflé, vers la façon de finir qui garde le plus de ce qu'il a posé
   * — la plus proche d'ici, à un geste par pièce de trop ou de moins : une fiche
   * écrite se finit souvent de bien des façons, et viser la première venue lui
   * ferait ôter des pièces bien posées. D'abord une pièce qui n'est pas de
   * celle-là — tant qu'elle reste, rien ne s'y bâtit —, sinon la suivante, dans
   * l'ordre où la recherche les pose (en paix, les lignes courtes d'abord, celles
   * qui ferment le plus). Chaque pas rapproche d'un geste : la partie soufflée de
   * bout en bout finit.
   */
  indice(f, e) {
    if (echiquier.fini(f, e)) return null
    const facons = faconsDeFinirLEchiquier(f)
    if (!facons) return null
    const fixes = imposeesDe(f)
    const siennes = e.poses.filter(i => !fixes.includes(i))
    const mienne = new Array<boolean>(f.cote * f.cote).fill(false)
    for (const i of siennes) mienne[i] = true
    let cible = facons.solutions[0]!
    let gardees = -1
    for (const s of facons.solutions) {
      const q = s.reduce((n, i) => n + (mienne[i] ? 1 : 0), 0)
      if (q > gardees) { cible = s; gardees = q }
    }
    const deTrop = siennes.find(i => !cible.includes(i))
    if (deTrop !== undefined) return { ote: deTrop }
    const suivante = cible.find(i => !e.poses.includes(i))
    return suivante === undefined ? null : { pose: suivante }
  },
  /* Un gabarit du niveau (`GABARITS_DE_L_ECHIQUIER`), puis le Sphinx pose ses
     pièces. En paix, on part d'une disposition entière, tirée parmi toutes, et
     on lui retire des pièces tant qu'elle reste la seule à les contenir : ce qui
     reste est imposé. En garde, les dispositions se comptent par milliers sur
     huit cases de côté : on tire les pièces imposées au hasard, et le programme
     compte ce qu'il reste de façons de finir — une fois sur vingt au pire, en
     moins d'une demi-milliseconde chaque fois. Le gabarit tiré s'essaie jusqu'à
     réussir : passer au suivant à chaque échec ferait de la garde, plus rare à
     réussir, une énigme qu'on ne verrait jamais. */
  tirer(graine, niveau) {
    const hasard = alea(graine * 104729 + niveau * 7919)
    const gabarits = GABARITS_DE_L_ECHIQUIER[niveau]
    for (const g of [parmi(hasard, gabarits), ...gabarits]) {
      const modele = { moule: 'echiquier', cote: g.cote, piece: g.piece, combien: g.combien, but: g.but } as FicheDEchiquier
      for (let essai = 0; essai < 300; essai++) {
        const imposees = g.but === 'paix' ? enPaixImposees(modele, g, hasard) : enGardeImposees(modele, g, hasard)
        if (imposees) return ficheTiree(g, niveau, imposees.slice().sort((a, b) => a - b))
      }
    }
    throw new Error(`Aucun échiquier de niveau ${niveau} pour la graine ${graine}.`)
  },
}

/* ------------------------------------------------------------------ */
/* Le tirage                                                           */
/* ------------------------------------------------------------------ */

export interface GabaritDEchiquier {
  piece: PieceDEchiquier
  but: 'paix' | 'garde'
  cote: number
  /** Les pièces du damier fini. */
  combien: number
  /** Celles que le joueur pose : le reste est au Sphinx. */
  poser: number
  /** Combien de façons de finir on tolère : une en paix, deux au plus en garde, où l'unicité ne laisserait qu'une pièce à poser. */
  solutions: number
}
const gabarit = (piece: PieceDEchiquier, but: 'paix' | 'garde', cote: number, combien: number, poser: number, solutions = 1): GabaritDEchiquier => ({ piece, but, cote, combien, poser, solutions })
/**
 * Le barème du tirage, un choix de produit mesuré par le programme : à chaque
 * niveau un damier plus grand et plus de pièces à poser pour une seule façon de
 * finir — de trois reines sur cinq cases de côté au niveau 1 à six sur huit au
 * niveau 5 —, les fous et la garde en variantes, les reines en paix deux fois
 * nommées pour revenir le plus souvent.
 */
export const GABARITS_DE_L_ECHIQUIER: Readonly<Record<Niveau, readonly GabaritDEchiquier[]>> = {
  1: [gabarit('reine', 'paix', 5, 5, 3), gabarit('reine', 'paix', 6, 6, 4)],
  2: [gabarit('reine', 'paix', 6, 6, 5), gabarit('reine', 'paix', 7, 7, 4), gabarit('reine', 'paix', 7, 7, 4), gabarit('fou', 'paix', 5, 8, 3)],
  3: [gabarit('reine', 'paix', 7, 7, 5), gabarit('reine', 'paix', 7, 7, 5), gabarit('reine', 'paix', 8, 8, 4), gabarit('fou', 'paix', 6, 10, 4)],
  4: [gabarit('reine', 'paix', 8, 8, 5), gabarit('reine', 'paix', 8, 8, 5), gabarit('reine', 'garde', 7, 4, 2), gabarit('fou', 'paix', 7, 12, 5)],
  5: [gabarit('reine', 'paix', 8, 8, 6), gabarit('reine', 'paix', 8, 8, 6), gabarit('reine', 'garde', 8, 5, 3, 2), gabarit('fou', 'paix', 8, 14, 6)],
}

// Toutes les dispositions en paix d'un damier : 92 pour huit reines, 256 pour quatorze fous — calculées une fois.
const EN_PAIX = new Map<string, number[][]>()
function toutesEnPaix(f: FicheDEchiquier): number[][] {
  const cle = `${f.piece}-${f.cote}-${f.combien}`
  let toutes = EN_PAIX.get(cle)
  if (!toutes) {
    const liste: number[][] = []
    enPaix(f, f.combien, [], poses => liste.push(poses))
    toutes = liste
    EN_PAIX.set(cle, toutes)
  }
  return toutes
}

/** Une disposition au hasard, et le moins de pièces qui la désignent seule — jamais moins que le gabarit n'en impose. */
function enPaixImposees(f: FicheDEchiquier, g: GabaritDEchiquier, hasard: () => number): number[] | null {
  const toutes = toutesEnPaix(f)
  if (!toutes.length) return null
  let imposees = parmi(hasard, toutes)
  const seule = (pieces: readonly number[]) => toutes.filter(d => pieces.every(i => d.includes(i))).length === 1
  for (const i of melanger(hasard, imposees)) {
    if (g.combien - imposees.length >= g.poser) break
    const moins = imposees.filter(j => j !== i)
    if (seule(moins)) imposees = moins
  }
  return g.combien - imposees.length === g.poser ? imposees : null
}

/** Des pièces au hasard, et assez peu de façons de finir : au moins une, pas plus que le gabarit n'en tolère. */
function enGardeImposees(f: FicheDEchiquier, g: GabaritDEchiquier, hasard: () => number): number[] | null {
  const n2 = g.cote * g.cote
  const imposees = melanger(hasard, [...Array(n2).keys()]).slice(0, g.combien - g.poser)
  const r = enGarde(f, g.combien, imposees)
  return r.n >= 1 && r.n <= g.solutions ? imposees : null
}

const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze']
/** Un nombre en lettres, accordé à sa pièce : « une reine », « un fou ». */
const enLettres = (n: number, piece: PieceDEchiquier): string => (n === 1 && piece === 'reine' ? 'une' : NOMBRES[n] ?? String(n))
const majuscule = (s: string): string => s[0]!.toUpperCase() + s.slice(1)

function ficheTiree(g: GabaritDEchiquier, niveau: Niveau, imposees: number[]): FicheDEchiquier {
  const p = PIECES_DEchiquier[g.piece]
  const k = imposees.length
  const mes = `${enLettres(k, g.piece)} ${k > 1 ? p.noms : p.nom}`
  const tes = enLettres(g.poser, g.piece)
  const cote = `Un damier de ${NOMBRES[g.cote]} cases de côté`
  const commun = {
    id: `echiquier-${g.piece}-${g.but}-${g.cote}-${g.combien}-${imposees.join('.')}`, moule: 'echiquier' as const, niveau, tiree: true,
    cote: g.cote, piece: g.piece, combien: g.combien, but: g.but, imposees,
  }
  const reine = g.piece === 'reine'
  if (g.but === 'garde') {
    return {
      ...commun,
      titre: `${majuscule(NOMBRES[g.combien]!)} ${p.noms} pour tout garder`,
      source: 'Tirée par le programme, sur le modèle des cinq reines de C. F. de Jaenisch, Traité des applications de l’analyse mathématique au jeu des échecs, 1862',
      recit: [
        `${cote}. J’y ai posé ${mes}, et je n’y toucherai plus.`,
        `Ajoutes-en ${tes}, pour que chaque case soit occupée ou sous la menace ${reine ? 'd’une reine' : 'd’un fou'}.`,
        `${reine ? 'Elles' : 'Ils'} peuvent se menacer entre ${reine ? 'elles' : 'eux'}, peu importe.`,
      ],
      regle: `Touche une case pour y poser ${p.une} ${p.nom}. Les cases gardées se teintent.`,
    }
  }
  return {
    ...commun,
    titre: `${majuscule(NOMBRES[g.combien]!)} ${p.noms}, dont ${enLettres(k, g.piece)} à moi`,
    source: reine
      ? 'Tirée par le programme, sur le modèle des huit reines de Max Bezzel, Schachzeitung, 1848'
      : 'Tirée par le programme, sur le modèle des fous de H. E. Dudeney, Amusements in Mathematics, n° 299, 1917',
    recit: [
      `${cote}. J’y ai posé ${mes}, et je n’y toucherai plus.`,
      reine
        ? `Poses-en ${tes} autres, sans qu’aucune n’en menace une autre : ni en ligne, ni en colonne, ni en biais.`
        : `Un fou ne va qu’en biais, aussi loin que va sa diagonale. Poses-en ${tes} autres, sans qu’aucun n’en menace un autre.`,
      'Il n’y a qu’une façon d’y arriver.',
    ],
    regle: `Touche une case pour y poser ${p.une} ${p.nom}, touche-${reine ? 'la' : 'le'} pour l’ôter. ${reine ? 'Les miennes restent.' : 'Les miens restent.'}`,
  }
}

/* ------------------------------------------------------------------ */

const BEZZEL = 'Max Bezzel, Schachzeitung, 1848'

export const ECHIQUIER: readonly FicheDEchiquier[] = [
  {
    id: 'cinq-reines', moule: 'echiquier', niveau: 1,
    titre: 'Les cinq reines',
    source: `D’après ${BEZZEL} — son problème des huit reines, sur un damier de cinq cases de côté`,
    recit: [
      'Un petit damier pour commencer : cinq cases de côté.',
      'Une reine menace sa ligne, sa colonne et ses deux diagonales, aussi loin qu’elles vont.',
      'Poses-en cinq, sans qu’aucune n’en menace une autre.',
    ],
    regle: 'Touche une case pour y poser une reine, touche la reine pour l’ôter.',
    cote: 5, piece: 'reine', combien: 5, but: 'paix',
  },
  {
    id: 'six-reines', moule: 'echiquier', niveau: 2,
    titre: 'Les six reines',
    source: `D’après ${BEZZEL} — son problème des huit reines, sur un damier de six cases de côté`,
    recit: [
      'Six cases de côté, six reines.',
      'Aucune n’en menace une autre : ni en ligne, ni en colonne, ni en biais.',
      'Il n’y a que quatre façons d’y arriver.',
    ],
    regle: 'Touche une case pour y poser une reine, touche la reine pour l’ôter.',
    cote: 6, piece: 'reine', combien: 6, but: 'paix',
  },
  {
    id: 'quatorze-fous', moule: 'echiquier', niveau: 3,
    titre: 'Les quatorze fous',
    source: 'H. E. Dudeney, Amusements in Mathematics, n° 299 (« Bishops in Convocation »), 1917',
    recit: [
      'Un fou ne va qu’en biais, aussi loin que va sa diagonale.',
      'L’échiquier en porte quatorze sans qu’aucun n’en menace un autre. Jamais quinze.',
      'Pose les quatorze.',
    ],
    regle: 'Touche une case pour y poser un fou, touche le fou pour l’ôter.',
    cote: 8, piece: 'fou', combien: 14, but: 'paix', borne: true,
  },
  {
    id: 'huit-fous-gardent', moule: 'echiquier', niveau: 3,
    titre: 'Huit fous gardent tout',
    source: 'H. E. Dudeney, Amusements in Mathematics, n° 297 (« Bishops — Unguarded »), 1917',
    recit: [
      'Cette fois, peu importe que les fous se menacent.',
      'Je veux que chaque case de l’échiquier soit occupée, ou sous la menace d’un fou.',
      'Il en faut huit, pas un de moins.',
    ],
    regle: 'Touche une case pour y poser un fou. Les cases gardées se teintent.',
    cote: 8, piece: 'fou', combien: 8, but: 'garde', borne: true,
  },
  {
    id: 'huit-reines', moule: 'echiquier', niveau: 4,
    titre: 'Les huit reines',
    source: `${BEZZEL} — repris par H. E. Dudeney, Amusements in Mathematics, n° 300, 1917`,
    recit: [
      'La reine est la pièce la plus forte de l’échiquier : du centre, elle menace vingt-sept cases.',
      'Pourtant, huit reines y tiennent sans qu’aucune n’en menace une autre.',
      'Pose-les.',
    ],
    regle: 'Touche une case pour y poser une reine, touche la reine pour l’ôter.',
    cote: 8, piece: 'reine', combien: 8, but: 'paix',
  },
  {
    id: 'cinq-reines-gardent', moule: 'echiquier', niveau: 5,
    titre: 'Cinq reines gardent tout',
    source: 'C. F. de Jaenisch, Traité des applications de l’analyse mathématique au jeu des échecs, 1862 — rappelé par H. E. Dudeney, Amusements in Mathematics, n° 311, 1917',
    recit: [
      'Huit reines tenaient en paix. Combien en faut-il pour tenir tout l’échiquier ?',
      'Cinq suffisent : chaque case est occupée, ou sous la menace d’une reine.',
      'Elles peuvent se menacer entre elles, peu importe. Pose-les.',
    ],
    regle: 'Touche une case pour y poser une reine. Les cases gardées se teintent.',
    cote: 8, piece: 'reine', combien: 5, but: 'garde', borne: true,
  },
]
