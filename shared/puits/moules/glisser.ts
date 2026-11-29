// Les pièces qui glissent : des pièces dans une boîte, une seule case vide, et
// l'on n'y glisse jamais qu'une voisine. Le taquin fait fureur en 1880 ; Sam
// Loyd s'en attribue la gloire avec son 14-15, qui n'a pas de solution — c'est
// toute l'énigme. Dudeney, en 1917, déménage un piano de la même façon.
//
// Une fiche donne : `large` (le nombre de colonnes), `cases` (le départ, ligne
// après ligne : la clé de chaque pièce, 0 pour la case vide), `but` (ce que
// chaque case doit porter au bout, null quand peu importe), `objectif` (le but
// en une phrase), `pieces` (clé → signe, nom ; sans elles, les clés sont des
// nombres et s'affichent tels quels), `coince` (le refus, quand « elle » ne
// va pas). Une fiche `impossible` se gagne en le disant, et porte son
// `explication`.
//
// Le moule tire aussi des taquins de neuf cases, mêlés à partir du rangement :
// il sait donc qu'ils se rangent, et en combien de glissements au plus juste.
import { entier, alea, parmi, pluriel, plusCourt, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

/** La clé d'une pièce : un nombre, ou le nom d'un meuble ; 0 est la case vide. */
export type ClePiece = number | string
export interface PieceDeGlisser { signe: string; nom: string }

export interface FicheDeGlisser extends Fiche {
  moule: 'glisser'
  /** Le nombre de colonnes. */
  large: number
  /** Le départ, ligne après ligne ; 0 est la case vide. */
  cases: readonly ClePiece[]
  /** Ce que chaque case doit porter au bout ; null, peu importe. */
  but: readonly (ClePiece | null)[]
  /** Le but en une phrase, au-dessus de la boîte. */
  objectif: string
  /** Clé → signe et nom ; sans elles, les clés sont des nombres affichés tels quels. */
  pieces?: Readonly<Record<string, PieceDeGlisser>>
  /** Le refus, quand la pièce touchée n'a pas de case vide à côté. */
  coince?: string
}
export interface EtatDeGlisser {
  g: ClePiece[]
  /** Le joueur a dit « c'est impossible ». */
  renonce: boolean
}
export type CoupDeGlisser = { glisse: number } | { impossible: true }

// Les cases qui touchent chaque case par un côté. Le parcours le redemande à chaque état : on ne le calcule qu'une fois par boîte.
const BOITES = new Map<string, number[][]>()
function voisines(large: number, taille: number): number[][] {
  const cle = `${large}×${taille}`
  let v = BOITES.get(cle)
  if (!v) {
    v = Array.from({ length: taille }, (_, i) => {
      const x = i % large
      return [i - large, x > 0 ? i - 1 : -1, x < large - 1 ? i + 1 : -1, i + large].filter(j => j >= 0 && j < taille)
    })
    BOITES.set(cle, v)
  }
  return v
}

// Pourquoi le 14-15 n'a pas de solution, sans le chercher — seize cases font vingt mille milliards de rangements, le
// parcours n'en verrait pas le bout. Un glissement échange une pièce et la case vide : il change la parité du
// rangement (pair ou impair, selon le nombre d'échanges qui le défont), et il déplace la case vide d'un pas. Après k
// glissements, la parité du rangement est donc celle de k, et celle du trajet de la case vide aussi. Un but qui
// demande l'une sans l'autre est hors d'atteinte.
function pariteInterdit(f: FicheDeGlisser): boolean {
  const ou = f.but.map(v => f.cases.indexOf(v as ClePiece))
  // Un cycle de longueur paire se défait en un nombre impair d'échanges : on compte ceux-là.
  let pairs = 0
  const vu: boolean[] = []
  ou.forEach((_, i) => {
    let long = 0
    for (let k = i; !vu[k]; k = ou[k]!) { vu[k] = true; long++ }
    if (long && long % 2 === 0) pairs++
  })
  const a = f.cases.indexOf(0)
  const b = f.but.indexOf(0)
  const trajet = Math.abs((a % f.large) - (b % f.large)) + Math.abs(Math.floor(a / f.large) - Math.floor(b / f.large))
  return pairs % 2 !== trajet % 2
}

// Le taquin de neuf cases : à combien de glissements du rangement est chaque mélange. On l'apprend en partant du
// rangement, une couche à la fois, et pas plus loin que le tirage ne le demande — la boîte entière fait 181 440
// rangements, les six premières couches une centaine.
const RANGE = '123456780'
const loin = new Map<string, number>([[RANGE, 0]])
let bord: string[] = [RANGE]
let fond = 0
const AUTOUR = voisines(3, 9)
const pousser = (s: string, i: number): string => {
  const a = [...s]
  a[s.indexOf('0')] = a[i]!
  a[i] = '0'
  return a.join('')
}
function creuser(jusque: number) {
  while (fond < jusque && bord.length) {
    const suivant: string[] = []
    for (const s of bord) {
      for (const i of AUTOUR[s.indexOf('0')]!) {
        const t = pousser(s, i)
        if (!loin.has(t)) { loin.set(t, fond + 1); suivant.push(t) }
      }
    }
    bord = suivant
    fond++
  }
}

export const glisser: Moule<FicheDeGlisser, EtatDeGlisser, CoupDeGlisser> = {
  cle: 'glisser',
  nom: 'Les pièces qui glissent',
  socle: 'chemin',
  unite: ['glissement', 'glissements'],
  depart: f => ({ g: f.cases.slice(), renonce: false }),
  signature: e => e.g.join(',') + (e.renonce ? '!' : ''),
  // « C'est impossible » n'y est pas : le parcours doit dire ce que les glissements permettent, et eux seuls.
  coups: (f, e) => voisines(f.large, f.cases.length)[e.g.indexOf(0)]!.map(i => ({ glisse: i })),
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Touche une pièce voisine de la case vide.' }
    const c = coup as unknown as Record<string, unknown>
    if (c.impossible === true) return f.impossible ? { etat: { ...e, renonce: true } } : { refus: 'Si, c’est possible.' }
    const i = c.glisse
    if (typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= e.g.length) return { refus: 'Il n’y a pas de pièce là.' }
    const v = e.g.indexOf(0)
    if (i === v) return { refus: 'C’est la case vide : touche une pièce voisine.' }
    if (!voisines(f.large, f.cases.length)[v]!.includes(i)) return { refus: f.coince || 'Elle est coincée : seule une voisine de la case vide peut glisser.' }
    const g = e.g.slice()
    g[v] = g[i]!
    g[i] = 0
    return { etat: { g, renonce: false } }
  },
  fini: (f, e) => ((f.impossible && e.renonce) || f.but.every((v, i) => v === null || v === e.g[i]) ? { gagne: true } : null),
  verifier(f): Verdict<CoupDeGlisser> {
    if (!f.impossible) {
      // Une boîte de neuf cases à ranger de 1 à 8 : la carte des distances du rangement donne le plus court et sa
      // solution sans parcourir la boîte — le parcours du socle en visiterait des dizaines de milliers pour un mélange profond.
      if (f.large === 3 && f.cases.length === 9 && f.but.join('') === RANGE) {
        let s = f.cases.join('')
        while (!loin.has(s) && bord.length) creuser(fond + 1)
        const d = loin.get(s)
        if (d === undefined) return { ok: false, note: 'aucune solution' }
        const solution: CoupDeGlisser[] = []
        while (s !== RANGE) {
          const i = AUTOUR[s.indexOf('0')]!.find(j => loin.get(pousser(s, j)) === loin.get(s)! - 1)!
          solution.push({ glisse: i })
          s = pousser(s, i)
        }
        return { ok: true, coups: d, solution }
      }
      const r = plusCourt(glisser, f)
      return r ? { ok: true, coups: r.coups, solution: r.solution } : { ok: false, note: 'aucune solution' }
    }
    // Une fiche impossible se prouve. Neuf cases font 362 880 rangements : le parcours les voit tous, et son silence
    // est une preuve. Au-delà il s'arrête avant le bout, et se taire ne prouve plus rien : c'est la parité qui tranche.
    // Sa « solution » est de le dire : c'est ce que le téléphone rejoue pour la montrer.
    const dire: CoupDeGlisser[] = [{ impossible: true }]
    if (f.cases.length <= 9) {
      const r = plusCourt(glisser, f)
      return r ? { ok: false, note: `elle se résout, en ${r.coups}` } : { ok: true, solution: dire, note: 'impossible, prouvé par le parcours' }
    }
    if (f.but.includes(null)) return { ok: false, note: 'trop grande pour le parcours, et la parité veut un but complet' }
    return pariteInterdit(f) ? { ok: true, solution: dire, note: 'impossible, prouvé par la parité' } : { ok: false, note: 'la parité ne l’interdit pas' }
  },
  // On mêle en glissant, à partir du rangement : ce qu'on a défait ainsi se refait toujours, la parité ne peut pas s'y perdre.
  tirer(graine, niveau) {
    const hasard = alea(graine)
    const [a, b] = ([[6, 8], [9, 12], [13, 16], [17, 19], [20, 22]] as const)[Math.min(4, Math.max(0, niveau - 1))]!
    const voulu = entier(hasard, a, b)
    creuser(voulu)
    // La promenade s'arrête dès qu'elle est à `voulu` glissements du rangement, au plus court : elle n'a donc jamais
    // quitté ce qu'on a creusé. Si elle s'essouffle avant, on garde le plus loin qu'elle soit allée — jamais sa
    // dernière case, qui peut être le rangement lui-même.
    let s = RANGE
    let avant = -1
    let record = s
    for (let pas = 0; pas < 5000 && (loin.get(s) ?? 0) < voulu; pas++) {
      const v = s.indexOf('0')
      // Sans jamais défaire le glissement d'avant : la promenade piétinerait.
      s = pousser(s, parmi(hasard, AUTOUR[v]!.filter(i => i !== avant)))
      avant = v
      if ((loin.get(s) ?? 0) > (loin.get(record) ?? 0)) record = s
    }
    const cases = [...record].map(Number)
    const but = [...RANGE].map(Number)
    return {
      id: `glisser-3-${record}`, moule: 'glisser', niveau: niveau as Niveau, tiree: true,
      titre: `Le taquin : ${pluriel(cases.filter((c, i) => c && c !== but[i]).length, 'pièce')} à ranger`,
      source: 'Tirée par le programme, sur le modèle du taquin de Noyes Chapman (1880)',
      recit: ['Huit pièces dans une boîte de neuf cases. Je les ai mêlées, en les glissant.', 'Glisse-les à ton tour : de 1 à 8 dans l’ordre, la case vide en dernier.'],
      regle: 'Touche une pièce voisine de la case vide : elle y glisse.',
      large: 3, cases, but, objectif: 'Le but : de 1 à 8, la case vide en dernier.',
    }
  },
}

/* ------------------------------------------------------------------ */

export const GLISSER: readonly FicheDeGlisser[] = [
  {
    id: 'piano-bibliotheque', moule: 'glisser', niveau: 3,
    titre: 'Le piano et la bibliothèque',
    source: 'H. E. Dudeney, Amusements in Mathematics, n° 220, 1917',
    recit: [
      'Six petites chambres sur un palier, et cinq meubles si gros qu’aucune chambre n’en tient deux.',
      'Le locataire exige que le piano et la bibliothèque échangent leurs chambres. Les autres meubles finiront où ils pourront.',
      'Un meuble ne passe que dans la chambre vide d’à côté. Dix-sept déménagements suffisent.',
    ],
    regle: 'Touche un meuble voisin de la chambre vide : il y passe.',
    large: 3,
    cases: ['cabinet', 0, 'piano', 'commode', 'armoire', 'bibliotheque'],
    but: [null, null, 'bibliotheque', null, null, 'piano'],
    objectif: 'Le but : le piano et la bibliothèque échangent leurs chambres.',
    coince: 'Ce meuble est coincé : seul un voisin de la chambre vide peut bouger.',
    pieces: {
      cabinet: { signe: '🗄️', nom: 'Le cabinet' },
      piano: { signe: '🎹', nom: 'Le piano' },
      commode: { signe: '👕', nom: 'La commode' },
      armoire: { signe: '👗', nom: 'L’armoire' },
      bibliotheque: { signe: '📚', nom: 'La bibliothèque' },
    },
  },
  {
    id: 'quatorze-quinze', moule: 'glisser', niveau: 4,
    titre: 'Le 14-15',
    source: 'Sam Loyd, vers 1880 — Cyclopedia of Puzzles, 1914',
    recit: [
      'Quinze pièces numérotées dans une boîte de seize cases. Tout est en ordre, sauf les deux dernières : le 15 est passé devant le 14.',
      'Remets-les à leur place en les glissant, sans en sortir une seule de la boîte.',
      'On a promis mille dollars à qui y arriverait.',
    ],
    regle: 'Touche une pièce voisine de la case vide : elle y glisse.',
    large: 4,
    cases: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0],
    but: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0],
    objectif: 'Le but : de 1 à 15, la case vide en dernier.',
    impossible: true,
    explication: [
      'Chaque glissement échange une pièce avec la case vide : un échange, jamais deux.',
      'Pour que la case vide retrouve son coin, il faut autant de glissements vers le haut que vers le bas, autant vers la gauche que vers la droite : en tout, un nombre pair d’échanges.',
      'Or le 14 et le 15 ne sont qu’à un échange de leur place, et jamais un nombre pair d’échanges n’en vaut un seul. Les mille dollars de Sam Loyd n’ont jamais été payés.',
    ],
  },
]
