// Les cailloux : un duel. Un tas impair ; chacun son tour en prend un, deux ou
// trois, et quand le tas est vide c'est celui qui en tient un nombre impair qui
// gagne — pas celui qui a pris le dernier. Dudeney y joue sur une plage
// (Amusements in Mathematics, n° 392, 1917). Le Sphinx ne compte pas mieux que
// lui : il a lu toutes les fins de partie, une fois chacune.
//
// La règle ne connaît que de vrais coups : `{ prend }` fait avancer celui à qui
// c'est le tour, que l'état dit (`aMoi`) — le joueur d'abord, puis la riposte du
// Sphinx, que `rejouer` enchaîne.
import { parmi, type Fiche, type Moule } from '../socle'

export interface FicheDeCailloux extends Fiche {
  moule: 'cailloux'
  /** Le tas du départ : impair, sinon personne ou tout le monde gagnerait. */
  cailloux: number
}
export interface EtatDeCailloux {
  reste: number
  /** Ce que tient le joueur, et ce que tient le Sphinx. */
  moi: number
  lui: number
  /** C'est au joueur de prendre (sinon au Sphinx). */
  aMoi: boolean
  /** Ce que le Sphinx vient de prendre, 0 si c'est le joueur qui vient de jouer. */
  dernier: number
}
export interface CoupDeCailloux { prend: number }

const PRISES = [1, 2, 3]

// `gagne(n, r, p)` : celui qui doit jouer, qui tient un nombre de parité p devant r cailloux
// d'un tas de n, finira-t-il impair quoi que fasse l'autre ? Ce que tient l'autre se déduit :
// tout ce qui n'est ni au tas ni chez moi est chez lui.
const FINS = new Map<string, boolean>()
function gagne(n: number, r: number, p: number): boolean {
  if (!r) return p === 1
  const cle = `${n & 1},${r},${p}`
  let v = FINS.get(cle)
  if (v === undefined) {
    const autre = (n - r - p) & 1
    v = PRISES.some(t => t <= r && !gagne(n, r - t, autre))
    FINS.set(cle, v)
  }
  return v
}
/** Les prises après lesquelles l'adversaire, quoi qu'il fasse, finira pair. */
const prisesGagnantes = (n: number, r: number, adversaire: number): number[] => PRISES.filter(t => t <= r && !gagne(n, r - t, adversaire & 1))

export const cailloux: Moule<FicheDeCailloux, EtatDeCailloux, CoupDeCailloux> = {
  cle: 'cailloux',
  nom: 'Les cailloux',
  socle: 'duel',
  unite: ['partie', 'parties'],
  depart: f => ({ reste: f.cailloux, moi: 0, lui: 0, aMoi: true, dernier: 0 }),
  coups: (_f, e) => PRISES.filter(t => t <= e.reste).map(t => ({ prend: t })),
  jouer(_f, e, coup) {
    // Le coup vient d'un téléphone : n'importe quoi peut arriver à la place d'un objet.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Un, deux ou trois cailloux : rien d’autre.' }
    const t = coup.prend
    if (!Number.isInteger(t) || !PRISES.includes(t)) return { refus: 'Un, deux ou trois cailloux : rien d’autre.' }
    if (t > e.reste) return { refus: e.reste > 1 ? `Il n’en reste que ${e.reste}.` : 'Il n’en reste qu’un.' }
    return {
      etat: {
        reste: e.reste - t,
        moi: e.moi + (e.aMoi ? t : 0),
        lui: e.lui + (e.aMoi ? 0 : t),
        aMoi: !e.aMoi,
        dernier: e.aMoi ? 0 : t,
      },
    }
  },
  fini: (_f, e) => (e.reste ? null : e.moi % 2 ? { gagne: true } : { perdu: `Tu en tiens ${e.moi} : c’est pair. L’impair est dans ma patte.` }),
  riposte(f, e, hasard) {
    const bonnes = prisesGagnantes(f.cailloux, e.reste, e.moi)
    return { prend: parmi(hasard, bonnes.length ? bonnes : PRISES.filter(t => t <= e.reste)) }
  },
  // Un duel n'a pas de plus court chemin : ce qu'on vérifie, c'est que celui qui commence peut finir impair.
  verifier(f) {
    if (f.cailloux % 2 === 0) return { ok: false, note: 'il faut un nombre impair de cailloux' }
    return gagne(f.cailloux, f.cailloux, 0) ? { ok: true, note: 'qui commence peut gagner' } : { ok: false, note: 'qui commence perd toujours' }
  },
}

const MOTS = ['', 'un seul', 'deux', 'trois']
// La règle de Dudeney, que le calcul retrouve : huit cailloux de plus ne changent rien à la partie.
const fiche = (n: number, niveau: 2 | 3 | 4, titre: string, recit: string[]): FicheDeCailloux => ({
  id: 'cailloux-' + n, moule: 'cailloux', niveau, titre,
  source: 'H. E. Dudeney, Amusements in Mathematics, n° 392, « The Pebble Game », 1917',
  recit: [...recit, 'Chacun son tour, on en prend un, deux ou trois.', 'Quand il n’en reste plus, celui qui en tient un nombre impair a gagné. Tu commences.'],
  regle: 'Un, deux ou trois par tour. À la fin, qui en tient un nombre impair gagne.',
  cailloux: n,
  explication: [
    `Commence par en prendre ${MOTS[prisesGagnantes(n, n, 0)[0]!]}. Ensuite, après chacun de tes coups, compte ce que tu tiens.`,
    'Un nombre pair ? Laisse-moi 4, 5, 12 ou 13 cailloux. Un nombre impair ? Laisse-m’en 1, 8 ou 9.',
    'Tu le peux à chaque tour — et le tas se vide en te laissant l’impair.',
  ],
})

export const CAILLOUX: readonly FicheDeCailloux[] = [
  fiche(7, 2, 'Les sept cailloux', ['Sept cailloux entre nous deux.']),
  fiche(11, 3, 'Les onze cailloux', ['Onze cailloux, cette fois.']),
  fiche(15, 4, 'Le jeu des cailloux', ['Quinze cailloux sur le sable, comme sur la plage où ce jeu s’est joué.']),
]
