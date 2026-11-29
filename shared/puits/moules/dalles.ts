// Les dalles : un duel. Une bande de dalles, des stèles de deux dalles ; chacun
// pose la sienne à son tour, et qui ne peut plus poser a perdu. Le jeu est celui
// que T. R. Dawson publie en 1934. Le Sphinx ne se trompe jamais : il lit la
// valeur de chaque tronçon libre, comme au Nim (Sprague et Grundy, 1935) — un
// calcul fait une fois par longueur, puis gardé.
//
// La règle ne connaît que de vrais coups : viser une place avant de poser est un
// choix d'écran (le plateau le tient en main). Un coup `{ pose }` fait avancer
// celui à qui c'est le tour, que l'état dit (`aMoi`) : le joueur d'abord, puis
// la riposte du Sphinx, que `rejouer` enchaîne.
import { parmi, type Fiche, type Moule } from '../socle'

export interface FicheDeDalles extends Fiche {
  moule: 'dalles'
  /** Le nombre de dalles de la bande. */
  dalles: number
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

export const dalles: Moule<FicheDeDalles, EtatDeDalles, CoupDeDalles> = {
  cle: 'dalles',
  nom: 'Les dalles',
  socle: 'duel',
  unite: ['partie', 'parties'],
  depart: f => ({ d: new Array<number>(f.dalles).fill(0), poses: [], aMoi: true }),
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
  fini: (_f, e) => (libres(e.d).length ? null : e.aMoi ? { perdu: 'Plus de place pour toi. Les dalles se relèvent.' } : { gagne: true }),
  riposte(_f, e, hasard) {
    const l = libres(e.d)
    const gagnants = l.filter(i => {
      const d = e.d.slice()
      d[i] = d[i + 1] = 2
      return valeur(d) === 0
    })
    return { pose: parmi(hasard, gagnants.length ? gagnants : l) }
  },
  // Un duel n'a pas de plus court chemin : ce qu'on vérifie, c'est que celui qui commence peut gagner.
  verifier: f => (valeur(new Array<number>(f.dalles).fill(0)) ? { ok: true, note: 'qui commence peut gagner' } : { ok: false, note: 'qui commence perd toujours' }),
}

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
