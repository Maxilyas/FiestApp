// Les lampes : toucher une lampe la bascule, et ses voisines du dessus, du
// dessous, de gauche et de droite avec elle ; il faut les allumer toutes. La
// mécanique est celle d'un jouet électronique de 1995 — lui les éteint, ici on
// les rallume. L'ordre des touches n'y change rien, et toucher deux fois la
// même lampe ne fait rien : une solution n'est jamais qu'un choix de lampes,
// chacune touchée une fois.
//
// Aucune fiche n'est écrite à la main : le moule les tire. Il part de tout
// allumé et touche quelques lampes — ce qu'on a défait ainsi se refait
// toujours, alors qu'une grille de seize lampes prise au hasard n'a de solution
// qu'une fois sur seize.
import { alea, melanger, pluriel, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

export interface FicheDeLampes extends Fiche {
  moule: 'lampes'
  /** Le côté de la grille. */
  cote: number
  /** La grille au départ, ligne après ligne : « 1 » allumée, « 0 » éteinte. */
  lampes: string
}
/** La grille en un masque de bits : la lampe `i` est le bit `i`. */
export interface EtatDeLampes { m: number }
export interface CoupDeLampes { touche: number }

// Ce que bascule chaque lampe d'une grille : elle-même et ses voisines, en un masque de bits.
const CROIX = new Map<number, number[]>()
function croix(n: number): number[] {
  let c = CROIX.get(n)
  if (!c) {
    c = Array.from({ length: n * n }, (_, i) => {
      const x = i % n
      return [i, i - n, i + n, x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1].reduce((m, j) => (j >= 0 && j < n * n ? m | (1 << j) : m), 0)
    })
    CROIX.set(n, c)
  }
  return c
}
const tout = (n: number) => 2 ** (n * n) - 1

// À combien de touches de « tout allumé » est chaque grille qu'on peut en tirer : un parcours en largeur parti du but,
// une fois par taille — 512 grilles pour neuf lampes, 4 096 pour seize. C'est lui qui résout : parti d'une grille, le
// parcours du socle en visiterait soixante mille pour seize lampes, et un téléphone gèlerait en montrant la solution.
const LOIN = new Map<number, Map<number, number>>()
function loin(n: number): Map<number, number> {
  let d = LOIN.get(n)
  if (d) return d
  d = new Map([[tout(n), 0]])
  for (let bord = [tout(n)], k = 1; bord.length; k++) {
    const suivant: number[] = []
    for (const m of bord) for (const c of croix(n)) if (!d.has(m ^ c)) { d.set(m ^ c, k); suivant.push(m ^ c) }
    bord = suivant
  }
  LOIN.set(n, d)
  return d
}

const NOMBRES: Record<number, string> = { 3: 'Neuf', 4: 'Seize' }
const depart = (f: FicheDeLampes): EtatDeLampes => ({ m: [...f.lampes].reduce((m, c, i) => (c === '1' ? m | (1 << i) : m), 0) })

export const lampes: Moule<FicheDeLampes, EtatDeLampes, CoupDeLampes> = {
  cle: 'lampes',
  nom: 'Les lampes',
  socle: 'chemin',
  unite: ['touche', 'touches'],
  depart,
  signature: e => String(e.m),
  coups: f => croix(f.cote).map((_, i) => ({ touche: i })),
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const c = typeof coup === 'object' && coup !== null && Number.isInteger(coup.touche) ? croix(f.cote)[coup.touche] : undefined
    return c === undefined ? { refus: 'Il n’y a pas de lampe là.' } : { etat: { m: e.m ^ c } }
  },
  fini: (f, e) => (e.m === tout(f.cote) ? { gagne: true } : null),
  // Le plus court se lit dans la carte des distances, et sa solution s'y descend : à chaque pas, une lampe qui rapproche.
  verifier(f): Verdict<CoupDeLampes> {
    const d = loin(f.cote)
    let m = depart(f).m
    const coups = d.get(m)
    if (coups === undefined) return { ok: false, note: 'aucune solution' }
    const solution: CoupDeLampes[] = []
    while (m !== tout(f.cote)) {
      const i = croix(f.cote).findIndex(c => d.get(m ^ c) === d.get(m)! - 1)
      solution.push({ touche: i })
      m ^= croix(f.cote)[i]!
    }
    return { ok: true, coups, solution }
  },
  // Neuf lampes aux trois premiers niveaux, seize ensuite ; partout, une touche de plus par niveau.
  tirer(graine, niveau) {
    const hasard = alea(graine)
    const [n, voulu] = ([[3, 2], [3, 3], [3, 4], [4, 5], [4, 6]] as const)[Math.min(4, Math.max(0, niveau - 1))]!
    const rangs = croix(n).map((_, i) => i)
    // À seize lampes, plusieurs choix de touches font la même grille : six lampes touchées n'en demandent parfois que
    // quatre. On retire tant que le plus court n'est pas celui qu'on veut — au pire, un tirage sur trois convient.
    let m: number
    do {
      m = melanger(hasard, rangs).slice(0, voulu).reduce((g, i) => g ^ croix(n)[i]!, tout(n))
    } while (loin(n).get(m) !== voulu)
    const grille = rangs.map(i => (m >> i) & 1).join('')
    return {
      id: `lampes-${n}-${grille}`, moule: 'lampes', niveau, tiree: true,
      titre: `${NOMBRES[n]} lampes, ${pluriel(grille.split('0').length - 1, 'éteinte')}`,
      source: 'Tirée par le programme, sur le modèle d’un jouet électronique de 1995',
      recit: [
        `${NOMBRES[n]} lampes dans la pierre, et quelques-unes se sont éteintes.`,
        'Touche une lampe : éteinte, elle s’allume ; allumée, elle s’éteint. Et ses voisines en font autant : celles du dessus, du dessous, de gauche et de droite.',
        'Rallume-les toutes.',
      ],
      regle: 'Toucher une lampe la bascule, et ses voisines aussi. Allume-les toutes.',
      cote: n, lampes: grille,
    }
  },
}

/* ------------------------------------------------------------------ */

// Deux tirages gardés tels quels, pour que l'atelier en montre : une grille de neuf, une de seize.
const garder = (id: string, graine: number, niveau: Niveau): FicheDeLampes => {
  const { tiree: _tiree, ...f } = lampes.tirer!(graine, niveau)
  return { ...f, id }
}
export const LAMPES: readonly FicheDeLampes[] = [garder('lampes-a', 2, 2), garder('lampes-b', 4, 4)]
