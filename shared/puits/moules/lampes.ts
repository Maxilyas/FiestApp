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
//
// Plus bas, la règle change (le 1er décembre 2026, le choix du propriétaire :
// « une fois que l'on connaît la logique d'une énigme, est-ce que la faire plus
// difficile change quelque chose ? ») : une lampe ne bascule plus elle-même,
// seulement ses voisines ; puis ses voisines en biais ; puis tout le carré qui
// l'entoure. Ce qu'on avait compris de la croix ne vaut plus : chaque voisinage
// est un déclic à trouver.
import { alea, melanger, pluriel, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

/**
 * Ce que bascule une lampe touchée : `croix`, elle et ses quatre voisines droites (le jouet) ; `sans`, ses quatre
 * voisines droites, pas elle ; `biais`, elle et ses quatre voisines en biais ; `carre`, elle et ses huit voisines.
 */
export type Voisinage = 'croix' | 'sans' | 'biais' | 'carre'
export const VOISINAGES: readonly Voisinage[] = ['croix', 'sans', 'biais', 'carre']

export interface FicheDeLampes extends Fiche {
  moule: 'lampes'
  /** Le côté de la grille. */
  cote: number
  /** La grille au départ, ligne après ligne : « 1 » allumée, « 0 » éteinte. */
  lampes: string
  /** Ce qu'une lampe touchée bascule ; la croix, sans lui. */
  voisinage?: Voisinage
}
/** La grille en un masque de bits : la lampe `i` est le bit `i`. */
export interface EtatDeLampes { m: number }
export interface CoupDeLampes { touche: number }

/** Les cases qu'une lampe touchée bascule, en écarts de rangée et de colonne : ce que le plateau dessine aussi. */
export const ECARTS_DU_VOISINAGE: Readonly<Record<Voisinage, readonly (readonly [number, number])[]>> = {
  croix: [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]],
  sans: [[-1, 0], [1, 0], [0, -1], [0, 1]],
  biais: [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]],
  carre: [[0, 0], [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]],
}
export const voisinageDe = (f: Pick<FicheDeLampes, 'voisinage'>): Voisinage => f.voisinage ?? 'croix'

// Ce que bascule chaque lampe d'une grille, en un masque de bits, par taille et par voisinage.
const MASQUES = new Map<string, number[]>()
function masques(n: number, v: Voisinage): number[] {
  let c = MASQUES.get(`${n}-${v}`)
  if (!c) {
    c = Array.from({ length: n * n }, (_, i) => {
      const x = i % n
      const y = Math.floor(i / n)
      return ECARTS_DU_VOISINAGE[v].reduce((m, [dy, dx]) => (x + dx >= 0 && x + dx < n && y + dy >= 0 && y + dy < n ? m | (1 << ((y + dy) * n + x + dx)) : m), 0)
    })
    MASQUES.set(`${n}-${v}`, c)
  }
  return c
}
const tout = (n: number) => 2 ** (n * n) - 1

// À combien de touches de « tout allumé » est chaque grille qu'on peut en tirer : un parcours en largeur parti du but,
// une fois par taille et par voisinage — 512 grilles pour neuf lampes, 65 536 au plus pour seize (le carré). C'est lui
// qui résout : parti d'une grille, le parcours du socle en visiterait soixante mille pour seize lampes, et un téléphone
// gèlerait en montrant la solution.
const LOIN = new Map<string, Map<number, number>>()
function loin(n: number, v: Voisinage): Map<number, number> {
  let d = LOIN.get(`${n}-${v}`)
  if (d) return d
  d = new Map([[tout(n), 0]])
  for (let bord = [tout(n)], k = 1; bord.length; k++) {
    const suivant: number[] = []
    for (const m of bord) for (const c of masques(n, v)) if (!d.has(m ^ c)) { d.set(m ^ c, k); suivant.push(m ^ c) }
    bord = suivant
  }
  LOIN.set(`${n}-${v}`, d)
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
  coups: f => masques(f.cote, voisinageDe(f)).map((_, i) => ({ touche: i })),
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const c = typeof coup === 'object' && coup !== null && Number.isInteger(coup.touche) ? masques(f.cote, voisinageDe(f))[coup.touche] : undefined
    return c === undefined ? { refus: 'Il n’y a pas de lampe là.' } : { etat: { m: e.m ^ c } }
  },
  fini: (f, e) => (e.m === tout(f.cote) ? { gagne: true } : null),
  // Le plus court se lit dans la carte des distances, et sa solution s'y descend : à chaque pas, une lampe qui rapproche.
  verifier(f): Verdict<CoupDeLampes> {
    const v = voisinageDe(f)
    const d = loin(f.cote, v)
    let m = depart(f).m
    const coups = d.get(m)
    if (coups === undefined) return { ok: false, note: 'aucune solution' }
    const solution: CoupDeLampes[] = []
    while (m !== tout(f.cote)) {
      const i = masques(f.cote, v).findIndex(c => d.get(m ^ c) === d.get(m)! - 1)
      solution.push({ touche: i })
      m ^= masques(f.cote, v)[i]!
    }
    return { ok: true, coups, solution }
  },
  tirer(graine, niveau) {
    const hasard = alea(graine)
    const { cote: n, voisinage: v, touches: voulu } = LAMPES_DU_NIVEAU[niveau] ?? LAMPES_DU_NIVEAU[3]
    const rangs = masques(n, v).map((_, i) => i)
    // Plusieurs choix de touches font parfois la même grille : six lampes touchées n'en demandent parfois que quatre. On
    // retire tant que le plus court n'est pas celui qu'on veut — au pire, un tirage sur trois convient.
    let m: number
    do {
      m = melanger(hasard, rangs).slice(0, voulu).reduce((g, i) => g ^ masques(n, v)[i]!, tout(n))
    } while (loin(n, v).get(m) !== voulu)
    const grille = rangs.map(i => (m >> i) & 1).join('')
    return {
      id: `lampes-${n}-${v === 'croix' ? '' : `${v}-`}${grille}`, moule: 'lampes', niveau, tiree: true,
      titre: `${NOMBRES[n]} lampes, ${pluriel(grille.split('0').length - 1, 'éteinte')}`,
      source: 'Tirée par le programme, sur le modèle d’un jouet électronique de 1995',
      recit: [
        `${NOMBRES[n]} lampes dans la pierre, et quelques-unes se sont éteintes.`,
        `Touche une lampe : ${DIT_DU_VOISINAGE[v].recit}`,
        'Rallume-les toutes.',
      ],
      regle: `Toucher une lampe ${DIT_DU_VOISINAGE[v].regle} Allume-les toutes.`,
      cote: n, lampes: grille,
      ...(v !== 'croix' && { voisinage: v }),
    }
  },
}

/** Ce que le récit et la règle disent de chaque voisinage. */
const DIT_DU_VOISINAGE: Readonly<Record<Voisinage, { recit: string; regle: string }>> = {
  croix: {
    recit: 'éteinte, elle s’allume ; allumée, elle s’éteint. Et ses voisines en font autant : celles du dessus, du dessous, de gauche et de droite.',
    regle: 'la bascule, et ses voisines aussi.',
  },
  sans: {
    recit: 'elle ne bouge pas, mais ses voisines basculent — celles du dessus, du dessous, de gauche et de droite. Éteinte, une voisine s’allume ; allumée, elle s’éteint.',
    regle: 'bascule ses voisines droites, pas elle.',
  },
  biais: {
    recit: 'éteinte, elle s’allume ; allumée, elle s’éteint. Et ses voisines en biais en font autant, aux quatre coins — pas celles d’à côté.',
    regle: 'la bascule, et ses voisines en biais aussi.',
  },
  carre: {
    recit: 'éteinte, elle s’allume ; allumée, elle s’éteint. Et tout le carré qui l’entoure en fait autant : ses huit voisines, droites et en biais.',
    regle: 'la bascule, et ses huit voisines aussi.',
  },
}

/**
 * Ce que demandent des lampes tirées, niveau par niveau — un choix de produit : le côté de la grille, ce qu'une lampe
 * touchée bascule, et le plus court chemin en touches. Le jouet aux deux premiers niveaux ; ensuite, chaque niveau
 * change ce qu'une lampe bascule (le 1er décembre 2026) — la plus courte solution reste la mesure, une de plus par
 * niveau.
 */
export const LAMPES_DU_NIVEAU: Readonly<Record<Niveau, { cote: number; voisinage: Voisinage; touches: number }>> = {
  1: { cote: 3, voisinage: 'croix', touches: 2 },
  2: { cote: 3, voisinage: 'croix', touches: 3 },
  3: { cote: 3, voisinage: 'sans', touches: 3 },
  4: { cote: 4, voisinage: 'biais', touches: 5 },
  5: { cote: 4, voisinage: 'carre', touches: 6 },
}

/* ------------------------------------------------------------------ */

// Deux grilles gardées telles quelles, pour que l'atelier en montre : une de neuf, une de seize, au jouet. Écrites en
// dur depuis que le tirage change de voisinage : refaites de `tirer`, elles auraient changé avec lui.
export const LAMPES: readonly FicheDeLampes[] = [
  fige('lampes-a', 2, '000001101'),
  fige('lampes-b', 4, '1111100010011010'),
]
function fige(id: string, niveau: Niveau, grille: string): FicheDeLampes {
  const n = Math.round(Math.sqrt(grille.length))
  return {
    id, moule: 'lampes', niveau,
    titre: `${NOMBRES[n]} lampes, ${pluriel(grille.split('0').length - 1, 'éteinte')}`,
    source: 'Tirée par le programme, sur le modèle d’un jouet électronique de 1995',
    recit: [`${NOMBRES[n]} lampes dans la pierre, et quelques-unes se sont éteintes.`, `Touche une lampe : ${DIT_DU_VOISINAGE.croix.recit}`, 'Rallume-les toutes.'],
    regle: `Toucher une lampe ${DIT_DU_VOISINAGE.croix.regle} Allume-les toutes.`,
    cote: n, lampes: grille,
  }
}
